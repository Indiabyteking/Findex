"""Daily, shared-cash paper backtest. Orders fill on the instrument's next traded bar."""
import json
import math
import random
import sys
from bisect import bisect_right
from functools import lru_cache
from collections import defaultdict
from contextlib import redirect_stdout
from datetime import date, datetime, time
from types import ModuleType, SimpleNamespace


class Log:
    def __init__(self):
        self.lines = []
        self.prefix = ""
        self.skipped = 0

    def write(self, value):
        for line in str(value).splitlines():
            if line.strip():
                if len(self.lines) < 150:
                    self.lines.append((self.prefix + " " + line).strip()[:500])
                else:
                    self.skipped += 1
        return len(value)

    def info(self, *args):
        self.write(" ".join(map(str, args)))

    warn = warning = error = debug = info

    def flush(self):
        pass


@lru_cache(maxsize=32768)
def trading_date(epoch_day):
    return date.fromordinal(719163+int(epoch_day))


class PackedBars:
    fields=("close","open","high","low","volume")
    def __init__(self, values):
        self.values=values
        self.dates=[trading_date(values[i]) for i in range(0,len(values),6)]
    def __len__(self):
        return len(self.dates)
    def __getitem__(self, i):
        if isinstance(i,slice): return [self[j] for j in range(*i.indices(len(self)))]
        row={"date":self.dates[i].isoformat()}
        for j,key in enumerate(self.fields,1):
            value=self.values[i*6+j]
            if math.isfinite(value): row[key]=value
        return row


def simulate(source, inputs):
    multiple = "instruments" in inputs
    instruments = inputs["instruments"] if multiple else [inputs]
    if not instruments:
        raise ValueError("请选择证券。")
    series, dates, aliases, raw = {}, {}, {}, set()
    universe=bool(inputs.get("universe"))
    for instrument in instruments:
        symbol=instrument["asset"]
        if "packed" in instrument:
            values=instrument["packed"]
            if values is True: values=_findex_bulk(symbol).to_py()
            bars=PackedBars(values)
            ts=bars.dates
        else:
            bars=instrument["prices"]
            ts=[date.fromisoformat(b["date"]) for b in bars]
        if symbol in series or not 2 <= len(bars) <= 100_000:
            raise ValueError(f"{symbol} 重复或可用日线不足。")
        closes=(values[i] for i in range(1,len(values),6)) if isinstance(bars,PackedBars) else (b["close"] for b in bars)
        if any(a >= b for a,b in zip(ts,ts[1:])) or any(not math.isfinite(c) or c<=0 for c in closes):
            raise ValueError(f"{symbol} 日线价格或日期无效。")
        series[symbol], dates[symbol] = bars, ts
        if instrument.get("rawStock"):
            raw.add(symbol)
        for alias in [symbol, *instrument.get("aliases", [])]:
            if alias and aliases.setdefault(str(alias).upper(),symbol)!=symbol:
                raise ValueError(f"证券代码有歧义：{alias}")
    security = next(iter(series))
    start=(min if universe else max)(t[0] for t in dates.values())
    end=(max if universe else min)(t[-1] for t in dates.values())
    days = sorted({d for ts in dates.values() for d in ts if start<=d<=end})
    if len(days)<2:
        raise ValueError("证券没有足够的共同覆盖区间。")
    def check_security(value):
        symbol=aliases.get(str(value).upper())
        if symbol is None:
            raise ValueError(f"证券池中没有 {value}。请先加入该标的。")
        return symbol

    class Positions(dict):
        def _key(self, symbol):
            return aliases.get(str(symbol).upper(),symbol)

        def __getitem__(self, symbol):
            return super().__getitem__(self._key(symbol))

        def __contains__(self, symbol):
            return super().__contains__(self._key(symbol))

        def get(self, symbol, default=None):
            return super().get(self._key(symbol), default)
    capital = float(inputs["cash"])
    fee = float(inputs["feeBps"]) / 10000
    slip = float(inputs["slippageBps"]) / 10000
    if not (math.isfinite(capital) and capital > 0 and 0 <= fee <= 0.1 and 0 <= slip <= 0.1):
        raise ValueError("初始资金或交易成本超出范围。")

    log = Log()
    cash, total_fees, peak, max_dd = capital, 0.0, capital, 0.0
    shares = dict.fromkeys(series,0.0)
    marks, initial, cursor = {}, {}, {}
    benchmark = None
    portfolio = SimpleNamespace(available_cash=cash, cash=cash, total_value=capital, positions_value=0.0,
                                starting_cash=capital, positions=Positions())
    ctx = SimpleNamespace(security=security, securities=list(series), portfolio=portfolio, current_dt=datetime.combine(days[0], time()), previous_date=None)
    g = SimpleNamespace()
    i = -1
    pending, trades, curve, scheduled = [], [], [], []
    records = defaultdict(list)
    order_count = 0

    def attribute_history(security, count, unit="1d", fields=("close",), skip_paused=True, df=True, fq=None):
        symbol=check_security(security)
        if symbol in raw and fq not in (None, "none"):
            raise ValueError("当前日线为不复权价格。请使用 fq=None。")
        if unit != "1d" or not isinstance(count, int) or count < 1:
            raise ValueError("attribute_history 需要正整数窗口与 1d 日线。")
        fields = [fields] if isinstance(fields, str) else list(fields)
        if not fields or any(f not in ("price", "close", "open", "high", "low", "volume") for f in fields):
            raise ValueError("未知日线字段。")
        end=cursor.get(symbol,-1)+1
        rows=series[symbol][max(0,end-count):end]
        if multiple and skip_paused and any(b.get("volume")==0 for b in rows):
            rows=[b for b in series[symbol][:end] if b.get("volume")!=0][-count:]
        values={f:[b.get("close" if f=="price" else f) for b in rows] for f in fields}
        if rows and any(all(x is None for x in vals) for vals in values.values()):
            raise ValueError("当前窗口缺少所请求的行情字段。")
        if not df:
            return values
        import pandas as pd
        return pd.DataFrame(values, index=pd.DatetimeIndex([b["date"] for b in rows]))

    def submit(symbol, amount, kind):
        nonlocal order_count
        symbol=check_security(symbol)
        value = float(amount)
        if i < 0 or not math.isfinite(value):
            raise ValueError("请在日线回调内用有限数值下单。")
        if kind.startswith("target") and value < 0 or kind == "target_pct" and value > 1:
            raise ValueError("目标持仓为非负，目标比例须在 0 到 1 之间。")
        order_count += 1
        if len(pending)>=max(100,len(series)*4) or order_count>max(50_000,len(series)*len(days)*4):
            raise ValueError("委托过多，请降低交易频率。")
        pending.append((symbol,kind,value,days[i].isoformat()))
        return SimpleNamespace(order_id=order_count, status="pending", security=symbol, amount=value)

    def run_daily(func, time="close", reference_security=None):
        if time not in ("close", "after_close", "every_bar"):
            raise ValueError("日线使用 run_daily(..., time='close')。")
        if reference_security:
            check_security(reference_security)
        if not callable(func):
            raise TypeError("run_daily 需要策略回调。")
        scheduled.append((func,check_security(reference_security) if reference_security else None))

    def record(**kwargs):
        if i < 0:
            return
        for key, value in kwargs.items():
            if key not in records and len(records) >= 10:
                raise ValueError("每个策略最多记录 10 项指标。")
            v = float(value)
            if math.isfinite(v):
                if records[key] and records[key][-1][0] == i:
                    records[key][-1][1] = v
                else:
                    records[key].append([i, v])

    def set_option(option, value):
        if option not in ("use_real_price", "avoid_future_data") or value is not True:
            raise ValueError(f"当前日线引擎不支持选项 {option}={value}。")

    def indicator(name, period=None, line=None, security=None):
        if i < 0:
            return None
        symbol=check_security(security or ctx.security)
        if cursor.get(symbol,-1)<0: return None
        return _findex_ta(str(name).lower(), period, line, cursor[symbol],symbol)

    def set_benchmark(value):
        nonlocal benchmark
        benchmark=check_security(value)

    api = dict(indicator=indicator, g=g, log=log, run_daily=run_daily, record=record, set_option=set_option,
               attribute_history=attribute_history, set_benchmark=set_benchmark,
               order_target_percent=lambda security, percent: submit(security, percent, "target_pct"),
               order_target_value=lambda security, value: submit(security, value, "target_value"),
               order_target=lambda security, amount: submit(security, amount, "target_qty"),
               order_value=lambda security, value: submit(security, value, "delta_value"),
               order=lambda security, amount: submit(security, amount, "delta_qty"))
    jq = ModuleType("jqdata")
    jq.__dict__.update(api)
    sys.modules["jqdata"] = jq
    env = {"__name__": "__strategy__", **api}
    random.seed(0)
    if "numpy" in sys.modules:
        sys.modules["numpy"].random.seed(0)

    def fill(tradable):
        nonlocal cash,total_fees
        equity=cash+sum(shares[s]*v for s,v in marks.items())
        goals,signals,waiting={},{},[]
        def execute(symbol,quantity):
            nonlocal cash,total_fees
            price=marks[symbol]*(1+slip if quantity>0 else 1-slip)
            if abs(quantity*price)<max(1e-9,equity*1e-12): return
            commission=abs(quantity)*price*fee
            cash-=quantity*price+commission
            shares[symbol]+=quantity
            total_fees+=commission
            trades.append(dict(security=symbol,signal=signals[symbol],date=days[i].isoformat(),
                               quantity=quantity,price=price,fee=commission))
        for order in pending:
            symbol,kind,value,stamp=order
            if symbol not in tradable:
                waiting.append(order)
                continue
            price=marks[symbol]
            target=goals.get(symbol,shares[symbol])
            if kind=="target_pct": target=equity*value/price
            elif kind=="target_value": target=value/price
            elif kind=="target_qty": target=value
            elif kind=="delta_value": target+=value/price
            else: target+=value
            signals[symbol]=stamp
            if multiple:
                goals[symbol]=max(0,target)
            else:
                quantity=max(0,target)-shares[symbol]
                affordable=max(0,cash)/(price*(1+slip)*(1+fee))
                execute(symbol,min(quantity,affordable))
                equity=cash+shares[symbol]*price
        pending[:]=waiting
        delta={s:math.floor(q+1e-10)-shares[s] for s,q in goals.items()}
        for s,q in delta.items():
            if q<0: execute(s,q)
        cost=sum(q*marks[s]*(1+slip)*(1+fee) for s,q in delta.items() if q>0)
        fraction=min(1,max(0,cash)/cost) if cost else 0
        for s,q in delta.items():
            if q>0:
                quantity=q*fraction
                execute(s,math.floor(quantity+1e-12) if multiple else quantity)

    with redirect_stdout(log):
        exec(compile(source, "strategy.py", "exec"), env)
        if callable(env.get("initialize")):
            env["initialize"](ctx)
        handler = env.get("handle_data")
        if not callable(handler) and not scheduled:
            raise ValueError("请定义 handle_data(context, data)，或在 initialize 内注册 run_daily。")
        for i, day in enumerate(days):
            stamp=day.isoformat()
            log.prefix=stamp
            ctx.current_dt=datetime.combine(day,time(15))
            ctx.previous_date=days[i-1] if i else None
            data=Positions()
            tradable=set()
            for s,ts in dates.items():
                cursor[s]=bisect_right(ts,day)-1
                if cursor[s]<0: continue
                b=series[s][cursor[s]]
                marks[s]=b["close"]
                initial.setdefault(s,marks[s])
                if ts[cursor[s]]==day:
                    paused=multiple and b.get("volume")==0
                    data[s]=SimpleNamespace(price=b["close"],datetime=ctx.current_dt,paused=paused,**b)
                    if not paused: tradable.add(s)
            if universe: ctx.securities=[s for s in data if s in tradable]
            fill(tradable)
            positions=Positions({s:SimpleNamespace(total_amount=q,closeable_amount=q,price=marks[s],value=q*marks[s])
                                 for s,q in shares.items() if q>0})
            portfolio.positions=positions
            portfolio.positions_value=sum(p.value for p in positions.values())
            equity=cash+portfolio.positions_value
            portfolio.cash=portfolio.available_cash=cash
            portfolio.total_value=equity
            peak=max(peak,equity)
            max_dd=max(max_dd,1-equity/peak)
            for func,ref in scheduled:
                if not ref or ref in tradable: func(ctx)
            if callable(handler): handler(ctx,data)
            reference=(marks.get(benchmark,1)/initial.get(benchmark,1)) if benchmark else (len(series)-len(marks)+sum(v/initial[s] for s,v in marks.items()))/len(series)
            curve.append([stamp,equity/capital,reference])
    if pending:
        log.info(f"区间结束时有 {len(pending)} 笔委托仍无下一根可交易日线，未成交。")
    if log.skipped:
        log.lines.append(f"另有 {log.skipped} 条日志已折叠。")
    holdings=[dict(security=s,quantity=q,price=marks[s],value=q*marks[s]) for s,q in shares.items() if q>0]
    return dict(curve=curve, trades=trades, logs=log.lines, records=dict(records),holdings=holdings,cash=cash,
                benchmark=benchmark or ("等额预留 · 首次有价持有" if universe else "期初等权持有" if multiple else "买入持有"),
                metrics=dict(totalReturn=curve[-1][1]-1, benchmarkReturn=curve[-1][2]-1,
                             maxDrawdown=max_dd, totalFees=total_fees, finalValue=capital*curve[-1][1]))


def run_job(source, payload):
    import traceback
    try:
        return json.dumps({"result": simulate(source, json.loads(payload))}, ensure_ascii=False, allow_nan=False)
    except Exception as exc:
        loc = next((frame for frame in reversed(traceback.extract_tb(exc.__traceback__)) if frame.filename == "strategy.py"), None)
        line = exc.lineno if isinstance(exc, SyntaxError) else loc.lineno if loc else None
        return json.dumps({"error": f"{type(exc).__name__}: {str(exc)[:400]}", "line": line}, ensure_ascii=False)

