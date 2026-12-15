/* Findex Quant Strategy Lab: Multi-Strategy Builder, Live Sliders, 2D Clickable Heatmap, OOS Audit & AI Diagnosis */
(() => {
  "use strict";
  const U = FinUI;
  const A = FinAnalytics;
  const API = FinAPI;
  const { icon, esc, num, pct, read, write } = U;

  const STORE_KEY = "quant-v2";
  const DEFAULTS = {
    kind: "ma",
    maType: "ema",
    fast: 10,
    slow: 40,
    lookback: 20,
    threshold: 0,
    bbWindow: 20,
    bbStd: 2.0,
    rsiPeriod: 14,
    rsiLow: 30,
    rsiHigh: 70,
    entryWindow: 20,
    exitWindow: 10,
    stopLoss: 0,
    trailingStop: 0,
    volTarget: 0,
    allowShort: false,
    feeBps: 5,
    slippageBps: 2,
  };

  const KIND_META = {
    ma: { short: "均线", name: "双均线趋势", rule: "快线上穿慢线做多，下穿平仓/反手" },
    momentum: { short: "动量", name: "时间序列动量", rule: "回看期收益突破阈值时顺势持仓" },
    bollinger: { short: "布林", name: "布林带均值回归", rule: "跌破下轨超卖介入，回归中轨/上轨止盈" },
    rsi: { short: "RSI", name: "RSI 超买超卖", rule: "RSI 低于超卖线建仓，高于超买线离场" },
    donchian: { short: "海龟", name: "海龟通道突破", rule: "突破 N 日新高入场，跌破 M 日新低离场" },
  };

  let memory = null;

  function specSummary(p) {
    if (p.kind === "rules") return p.rules.name;
    const k = KIND_META[p.kind]?.short || p.kind;
    let core = "";
    if (p.kind === "ma") core = `${p.maType.toUpperCase()} ${p.fast}/${p.slow}`;
    else if (p.kind === "momentum") core = `${p.lookback}D >${p.threshold}%`;
    else if (p.kind === "bollinger") core = `${p.bbWindow}D ±${p.bbStd}σ`;
    else if (p.kind === "rsi") core = `RSI(${p.rsiPeriod}) ${p.rsiLow}/${p.rsiHigh}`;
    else core = `${p.entryWindow}/${p.exitWindow}D`;
    const risk = [
      p.stopLoss > 0 ? `SL ${p.stopLoss}%` : "",
      p.trailingStop > 0 ? `TS ${p.trailingStop}%` : "",
      p.volTarget > 0 ? `VT ${p.volTarget}%` : "",
      p.allowShort ? "多空" : "",
    ]
      .filter(Boolean)
      .join(" · ");
    return `${k} ${core}` + (risk ? ` · ${risk}` : "");
  }

  function applyNaturalPrompt(text, base) {
    const q = String(text || "").normalize("NFKC");
    const p = { ...base };
    let wantOpt = /优化|寻优|热力|最佳|最优/.test(q);
    let presetHint = null;
    if (/震荡|均值回归/.test(q)) presetHint = "meanrev";
    else if (/宏观|周期/.test(q)) presetHint = "macro";

    if (/布林|bollinger|通道回归/i.test(q)) p.kind = "bollinger";
    else if (/rsi|超买|超卖/i.test(q)) p.kind = "rsi";
    else if (/海龟|唐奇安|donchian|突破/i.test(q)) p.kind = "donchian";
    else if (/动量|momentum|tsmom/i.test(q)) p.kind = "momentum";
    else if (/均线|双线|金叉|死叉|\bema\b|\bsma\b|\bma\s*\d*/i.test(q)) {
      p.kind = "ma";
      if (/ema|指数/i.test(q)) p.maType = "ema";
      else if (/sma|简单/i.test(q)) p.maType = "sma";
    }

    const nums = [...q.matchAll(/(\d+(?:\.\d+)?)\s*(?:日|天|期|%|倍|bp|bps)?/gi)].map((m) => Number(m[1]));
    const pair = /(\d{1,3})\s*[/、和与\-]\s*(\d{1,3})/.exec(q);
    if (p.kind === "ma" && pair) {
      const a = Number(pair[1]),
        b = Number(pair[2]);
      if (a !== b && a >= 2 && b <= 300) [p.fast, p.slow] = [Math.min(a, b), Math.max(a, b)];
    } else if (p.kind === "donchian" && pair) {
      p.entryWindow = Math.max(3, Math.min(200, Number(pair[1])));
      p.exitWindow = Math.max(2, Math.min(200, Number(pair[2])));
    } else if (p.kind === "rsi" && pair) {
      p.rsiLow = Math.max(10, Math.min(45, Number(pair[1])));
      p.rsiHigh = Math.max(55, Math.min(90, Number(pair[2])));
    } else if (p.kind === "bollinger") {
      const w = /(\d{1,3})\s*(?:日|天|期)/.exec(q);
      const sd = /(\d+(?:\.\d+)?)\s*(?:倍|σ|sigma|标准差)/i.exec(q);
      if (w) p.bbWindow = Math.max(5, Math.min(200, Number(w[1])));
      if (sd) p.bbStd = Math.max(0.5, Math.min(4, Number(sd[1])));
    } else if (p.kind === "momentum" && nums.length) {
      const w = /(\d{1,3})\s*(?:日|天|期)/.exec(q);
      if (w) p.lookback = Math.max(2, Math.min(250, Number(w[1])));
    }

    const sl = /(?<!跟踪|移动)止损[^\d]{0,4}(\d+(?:\.\d+)?)\s*%?/.exec(q);
    if (sl) p.stopLoss = Math.min(40, Number(sl[1]));
    const ts = /(?:移动止盈|跟踪止损)[^\d]{0,4}(\d+(?:\.\d+)?)\s*%?/.exec(q);
    if (ts) p.trailingStop = Math.min(40, Number(ts[1]));
    const vt = /波动率目标[^\d]{0,4}(\d+(?:\.\d+)?)\s*%?/.exec(q);
    if (vt) p.volTarget = Math.min(40, Number(vt[1]));
    if (/仅做多|不做空|禁止做空|只做多/.test(q)) p.allowShort = false;
    else if (/做空|多空/.test(q)) p.allowShort = true;
    const fee = /(\d+(?:\.\d+)?)\s*(?:bp|bps|基点)/i.exec(q);
    if (fee) p.feeBps = Math.min(300, Number(fee[1]));

    return { params: p, wantOpt, presetHint };
  }

  function localDiagnosis(res, opt) {
    const m = res.metrics;
    const notes = [];
    if (m.sharpe >= 1.2) notes.push(`**风险调整收益优良**：年化夏普 ${num(m.sharpe, 2)}，卡玛比率 ${num(m.calmar, 2)}，收益质量高于基准。`);
    else if (m.sharpe >= 0.5) notes.push(`**表现中性偏正**：年化夏普 ${num(m.sharpe, 2)}，可尝试启用「波动率目标仓位（如 12%）」或优化窗口以改善回撤。`);
    else notes.push(`**当前参数信号偏弱**：夏普 ${num(m.sharpe, 2)}，可能是策略风格与标的节奏错配（趋势型标的宜用均线/海龟，震荡标的宜用布林/RSI）。`);

    if (m.maxDrawdown > 0.2 && res.params.stopLoss === 0) {
      notes.push(`**尾部回撤偏深（${pct(m.maxDrawdown)}）**：当前未开启止损保护，建议测试 6%–10% 单笔止损或移动止盈。`);
    } else if (m.maxDrawdown < m.benchmarkMDD * 0.75) {
      notes.push(`**风控显著有效**：策略最大回撤 ${pct(m.maxDrawdown)} 明显低于买入持有基准（${pct(m.benchmarkMDD)}），最长水下周期 ${m.maxDrawdownDays} 交易日。`);
    }

    if (m.trades > 80) {
      notes.push(`**换手频率较高（${m.trades} 次）**：双边费率+滑点累计侵蚀明显，建议适度拉长窗口或增加阈值过滤。`);
    }
    if (opt) {
      const dec = opt.oosDecay;
      if (dec > 0.45) {
        notes.push(`**⚠ 过拟合警示**：样本内夏普 ${num(opt.train.metrics.sharpe, 2)} 降至样本外 ${num(opt.test.metrics.sharpe, 2)}（衰减 ${pct(dec)}），建议选取热力图中的「参数高原区」而非孤立尖峰。`);
      } else {
        notes.push(`**样本外泛化良好**：留出期夏普 ${num(opt.test.metrics.sharpe, 2)}（原参数 ${num(opt.baselineTest.metrics.sharpe, 2)}），参数结构较为稳健。`);
      }
    }
    return notes.join("\n\n");
  }

  function renderSingle(frame, ctx, openPortfolio) {
    const modes = {agent:"AI 策略",python:"Python 回测",guided:"新手引导"};
    let mode = "agent", pythonMounted = false;
    frame.innerHTML = `<nav class="q-modes" aria-label="策略制作方式">${Object.entries(modes).map(([key,label]) => `<button type="button" data-quant-mode="${key}" aria-pressed="${key === mode}">${label}</button>`).join("")}</nav><div class="q-pane" data-q-lab></div><div class="q-pane" data-q-python hidden></div>`;
    const container = frame.querySelector("[data-q-lab]");
    const pythonPane = frame.querySelector("[data-q-python]");
    const saved = memory || read(STORE_KEY, {});
    let marketPreset = FinMarket.resolve(saved.marketPreset)?.id || "csi300";
    let custom = Boolean(saved.custom && Array.isArray(saved.prices) && saved.prices.length);
    let allPrices = custom ? saved.prices : [], prices = allPrices;
    let range = [1,3,6,12,36,60,120,240,"custom","all"].includes(saved.range) ? saved.range : custom ? "all" : 60;
    let from = saved.from || "", to = saved.to || "", completedOnly = Boolean(saved.completedOnly);
    let provisionalDate = custom ? saved.provisionalDate : null;
    let loadedMonths = 0;
    const today = () => new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).format(Date.now());
    let source = custom
      ? String(saved.source || "导入行情")
      : FinMarket.label(FinMarket.resolve(marketPreset));
    let params = { ...DEFAULTS, ...(saved.params || {}) };
    let splitRatio = Number(saved.splitRatio) || 0.7;
    let libraryOpen=false, libraryGroup="趋势", libraryId="macd", libraryLine="DIF", libraryN=9, libraryStyle="macd";
    let activeTab = saved.activeTab || "equity"; // equity | dd | monthly | opt | trades
    let heatMetric = "sharpe"; // sharpe | totalReturn
    let showSignals = true;
    let pinned = Array.isArray(saved.pinned) ? saved.pinned.slice(0, 3) : [];
    let pendingCsv = null;
    let error = "";
    let result = null;
    let optimized = null;
    let diagnosis = "";
    let diagTelemetry = null;
    let diagLoading = false;

    let marketVersion = 0, planning = false, marketBusy = false;
    let plan = null, turns = [], planMessage = "", inputText = "";
    let indicator = saved.indicator || null;
    let guideStep = 0, guideAnswers = {}, guideDone = false, guideGenerated = false;
    let splitResult = null, splitError = "", proposalSource = "";
    const modeDrafts = new Map();
    const initialPrompt = ctx.prompt;
    if (initialPrompt) ctx.consumePrompt?.();

    function monthsNeeded() {
      if (typeof range === "number") return range;
      if (!from) return 240;
      return [1,3,6,12,36,60,120,240].find(m => FinMarket.startDate(m) <= from) || 240;
    }

    function selectPeriod() {
      const end = range === "custom" && to ? to : allPrices.at(-1)?.date || today();
      const start = range === "custom" ? from : range === "all" ? "" : FinMarket.startDate(range, end);
      prices = allPrices.filter(p => (!start || p.date >= start) && p.date <= end && (!completedOnly || p.date !== provisionalDate));
      optimized = null; splitResult = null; diagnosis = "";
      if (start && start > end) { prices = []; result = null; error = "开始日期须早于或等于结束日期。"; }
      else if (prices.length < 15) { result = null; error = "该区间不足 15 条日线，请调整日期。"; }
      else computeBacktest();
    }

    function changePeriod() {
      clearPlan(); pinned = [];
      if (!custom && (marketBusy || monthsNeeded() > loadedMonths)) loadPrices();
      else { selectPeriod(); persist(); paint(); }
    }

    async function loadPrices() {
      const version = ++marketVersion;
      source = FinMarket.label(FinMarket.resolve(marketPreset));
      allPrices = []; prices = []; result = optimized = null; loadedMonths = 0; error = ""; marketBusy = true; paint();
      const months = monthsNeeded();
      let d;
      try { d = await FinMarket.get(marketPreset, months, true); } catch {}
      if (version !== marketVersion || custom || !container.isConnected) return;
      marketBusy = false;
      if (d?.dates?.length >= 15) {
        allPrices = d.candles || d.dates.map((date,i) => ({ date, close:d.values[i] }));
        provisionalDate = d.provisionalDate; loadedMonths = months;
        source = FinMarket.label(d) + " · " + d.source + (d.stale ? " · 上次同步" : "");
        selectPeriod();
      } else error = "历史日线不足。可刷新行情、更换标的或导入数据。";
      persist(); paint();
    }

    async function refreshLatest() {
      if (!container.isConnected) { clearInterval(refreshTimer); return; }
      if (mode === "python" || document.hidden || custom || marketBusy || planning || plan || turns.length || inputText || optimized || !allPrices.length ||
          (range === "custom" && to && to < today()) || container.contains(document.activeElement)) return;
      const version = marketVersion;
      try {
        const d = await FinMarket.get(marketPreset,1,true);
        if (!d || d.stale || !container.isConnected || version !== marketVersion || custom || planning || plan || turns.length ||
            container.contains(document.activeElement) || !d.dates.length || d.dates.at(-1) < allPrices.at(-1).date) return;
        const dates = new Map(allPrices.map(p=>[p.date,p]));
        d.dates.forEach((date,i)=>dates.set(date,d.candles?.[i] || {date,close:d.values[i]}));
        allPrices = [...dates.values()].sort((a,b)=>a.date.localeCompare(b.date));
        provisionalDate = d.provisionalDate;
        source = FinMarket.label(d) + " · " + d.source;
        selectPeriod(); paint();
      } catch { /* Keep the last dated history on a failed refresh. */ }
    }

    function persist() {
      memory = {
        marketPreset,
        indicator,
        custom,
        prices: custom ? allPrices : null,
        range, from, to, completedOnly, provisionalDate,
        source,
        params,
        splitRatio,
        activeTab,
        pinned,
      };
      write(STORE_KEY, memory);
    }

    function computeBacktest() {
      error = ""; splitResult = null; splitError = "";
      try {
        result = A.backtest(prices, params);
        if (params.kind === "rules") checkSplit();
      } catch (e) {
        error = e.message;
        result = null;
      }
    }

    function checkSplit() {
      try { splitResult = A.verifySplit(prices,params,splitRatio); splitError = ""; }
      catch(e) { splitResult = null; splitError = e.message; }
    }

    function computeOptimize() {
      if (params.kind === "rules") { checkSplit(); activeTab = "opt"; persist(); return; }
      error = "";
      try {
        result = A.backtest(prices, params);
        optimized = A.optimize(prices, params, splitRatio);
        activeTab = "opt";
        persist();
        const m = result.metrics;
        ctx.record?.(
          "quant",
          `${KIND_META[params.kind].name} · 参数优化`,
          `${source} · OOS 夏普 ${num(optimized.test.metrics.sharpe, 2)}`,
          "已完成",
          `当前参数: ${specSummary(params)}\n全样本收益: ${pct(m.totalReturn)} | 夏普: ${num(m.sharpe, 2)} | 回撤: ${pct(m.maxDrawdown)}\n训练最优: ${specSummary(optimized.params)} (样本外夏普 ${num(optimized.test.metrics.sharpe, 2)})`
        );
      } catch (e) {
        error = e.message;
      }
    }

    const chooseColumns = (entry) => {
      const { columns, numericColumns = [] } = entry.data;
      if (columns.length < 2) throw new Error("行情数据至少需要日期列与收盘价列。");
      const sem = globalThis.FinData?.semanticAnalyze?.(entry.data);
      const date =
        sem?.roles?.dateCol ||
        columns.find((c) => /date|trddt|日期|交易日|时间/i.test(c)) ||
        columns[0];
      const price =
        (sem?.roles?.priceCol && sem.roles.priceCol !== date ? sem.roles.priceCol : "") ||
        columns.find((c) => c !== date && /adj.?close|clsprc|复权收盘/i.test(c)) ||
        columns.find((c) => c !== date && /close|收盘|价格/i.test(c)) ||
        numericColumns.find((c) => c !== date) ||
        columns.find((c) => c !== date);
      return { ...entry, date, price };
    };

    if (ctx.dataset) {
      try {
        const mapped = chooseColumns(ctx.dataset);
        if (ctx.dataset.marketId) {
          marketPreset = ctx.dataset.marketId; range = ctx.dataset.months || 60;
          custom = false; allPrices = prices = []; from = to = ""; loadedMonths = 0;
        } else if (ctx.dataset.autoApply) {
          allPrices = prices = A.pricesFromCSV(mapped.data, mapped.date, mapped.price);
          range = "all"; provisionalDate = null;
          source = mapped.name;
          custom = true;
          optimized = null;
          persist();
        } else {
          pendingCsv = mapped;
        }
      } catch (e) {
        error = e.message;
      }
      ctx.consumeDataset?.();
    }

    if (prices.length) selectPeriod();

    function sliderHtml(key, label, min, max, step, unit = "") {
      return `<div class="slider-item">
        <div class="slider-top"><span>${label}</span><b>${params[key]}${unit}</b></div>
        <input type="range" data-param="${key}" min="${min}" max="${max}" step="${step}" value="${params[key]}">
      </div>`;
    }

    function renderParamControls() {
      const k = params.kind;
      let specific = "";
      if (k === "ma") {
        specific = `<div class="row between"><span class="small-text">均线类型</span><div class="segmented">${["ema", "sma"]
          .map((t) => `<button type="button" data-matype="${t}" class="${params.maType === t ? "on" : ""}">${t.toUpperCase()}</button>`)
          .join("")}</div></div>
          ${sliderHtml("fast", "快线窗口", 2, 60, 1, "日")}
          ${sliderHtml("slow", "慢线窗口", Math.max(5, params.fast + 2), 180, 1, "日")}`;
      } else if (k === "momentum") {
        specific = `${sliderHtml("lookback", "动量回看期", 3, 120, 1, "日")}
          ${sliderHtml("threshold", "开仓收益阈值", -2, 10, 0.5, "%")}`;
      } else if (k === "bollinger") {
        specific = `${sliderHtml("bbWindow", "布林中轨窗口", 8, 80, 1, "日")}
          ${sliderHtml("bbStd", "通道宽度倍数", 1.0, 3.5, 0.1, "σ")}`;
      } else if (k === "rsi") {
        specific = `${sliderHtml("rsiPeriod", "RSI 计算周期", 4, 40, 1, "日")}
          ${sliderHtml("rsiLow", "超卖买入阈值", 15, 45, 1, "")}
          ${sliderHtml("rsiHigh", "超买卖出阈值", 55, 85, 1, "")}`;
      } else if (k === "rules") {
        specific = FinStrategyAgent.describe(params.rules).map(line => `<p class="q-rule-line">${esc(line)}</p>`).join("");
      } else {
        specific = `${sliderHtml("entryWindow", "突破入场高点", 5, 80, 1, "日")}
          ${sliderHtml("exitWindow", "离场低点周期", 3, 60, 1, "日")}`;
      }

      return `<aside class="panel q-rail">
        <div class="stack" style="gap:8px">
          <div class="q-strategy-tabs">
            ${Object.entries(KIND_META)
              .map(([id, m]) => `<button type="button" data-kind="${id}" class="${k === id ? "on" : ""}" data-tip="${m.name}">${m.short}</button>`)
              .join("")}
          </div>
          <p class="small-text" style="font-size:11.5px">${k === "rules" ? esc(params.rules.name) : KIND_META[k].rule}</p>
          ${specific}
        </div>

        <div class="q-param-group">
          <div class="q-sec-title"><span>风控与仓位叠加</span><span class="mono">${params.allowShort ? "多空" : "仅做多"}</span></div>
          ${sliderHtml("stopLoss", "单笔止损 (0关)", 0, 25, 1, "%")}
          ${sliderHtml("trailingStop", "移动止盈 (0关)", 0, 25, 1, "%")}
          ${sliderHtml("volTarget", "目标波动率 (0关)", 0, 30, 2, "%")}
          <label class="q-toggle-row"><span>允许反向做空</span><input type="checkbox" data-check="allowShort" ${k === "rules" && !params.rules.shortEntry ? "disabled" : ""} ${params.allowShort ? "checked" : ""}></label>
        </div>

        <div class="q-param-group">
          <div class="q-sec-title"><span>摩擦成本</span><span class="mono">${params.feeBps + params.slippageBps} bp</span></div>
          <div class="formgrid">
            ${sliderHtml("feeBps", "佣金", 0, 30, 1, "bp")}
            ${sliderHtml("slippageBps", "滑点", 0, 20, 1, "bp")}
          </div>
        </div>

        <div class="q-param-group">
          <div class="q-sec-title"><span>回测数据</span><span class="mono">${prices.length}D</span></div>
          <div class="input-with-btn">
            <select id="q-market-sel" aria-label="选择行情标的" style="padding:5px 8px;font-size:12px">
              ${custom ? `<option value="__custom__" selected>${esc(source)}</option>` : ""}
              ${!custom && FinStocks.resolve(marketPreset) ? `<option value="${marketPreset}" selected>${esc(FinMarket.label(FinStocks.resolve(marketPreset)))}</option>` : ""}
              ${FinMarket.assets.map((m) => `<option value="${m.id}" ${!custom && marketPreset === m.id ? "selected" : ""}>${esc(m.name)}</option>`).join("")}
              <option value="__stocks__">搜索沪深北个股…</option>
            </select>
            <button type="button" class="icon-btn" data-q="upload" aria-label="导入行情数据（Stata/Excel/CSV/JSON）" data-tip="导入 Stata/Excel/CSV/JSON">${icon("upload", 15)}</button>
            ${!custom ? '<button type="button" class="icon-btn" data-q="refresh-market" aria-label="刷新日线">' + icon("refresh",14) + "</button>" : ""}
            <input type="file" hidden accept="${globalThis.FinData ? FinData.ACCEPT_STRING : ".csv,.dta,.xlsx,.tsv,.json,.xpt"}" data-q-file>
          </div>
          <label class="field">回测区间<select id="q-range">
            ${[...(custom ? [["all","全部记录"]] : []),[1,"近 1 个月"],[3,"近 3 个月"],[6,"近半年"],[12,"近 1 年"],[36,"近 3 年"],[60,"近 5 年"],[120,"近 10 年"],[240,"近 20 年"],["custom","自定义日期"]].map(([v,l])=>`<option value="${v}" ${range === v ? "selected" : ""}>${l}</option>`).join("")}
          </select></label>
          ${range === "custom" ? `<label class="field">开始日期<input type="date" id="q-from" max="${today()}" value="${esc(from)}"></label>
            <label class="field">截至日期（留空取最新）<input type="date" id="q-to" max="${today()}" value="${esc(to)}"></label>` : ""}
          ${!custom ? `<label class="q-toggle-row"><span>仅用已收盘日线</span><input type="checkbox" id="q-closed" ${completedOnly ? "checked" : ""}></label>` : ""}
          ${prices.length ? `<p class="small-text" id="q-coverage">${prices[0].date} — ${prices.at(-1).date} · ${prices.length} 日${prices.at(-1).date === provisionalDate ? " · 末日暂估" : ""}<br>${esc(source)}</p>` : ""}
        </div>
      </aside>`;
    }

    function renderEquityOrDD(mode) {
      const curve = result.curve;
      const step = Math.max(1, Math.ceil(curve.length / 650));
      const idxList = [];
      for (let i = 0; i < curve.length; i += step) idxList.push(i);
      if (idxList.at(-1) !== curve.length - 1) idxList.push(curve.length - 1);

      let hiS = 1,
        hiB = 1;
      const sVals = [],
        bVals = [];
      curve.forEach((pt) => {
        hiS = Math.max(hiS, pt.equity);
        hiB = Math.max(hiB, pt.benchmark);
        sVals.push(mode === "dd" ? (pt.equity / hiS - 1) * 100 : pt.equity);
        bVals.push(mode === "dd" ? (pt.benchmark / hiB - 1) * 100 : pt.benchmark);
      });

      const plotLabels = idxList.map((i) => curve[i].date);
      const series = [
        { name: "当前策略", values: idxList.map((i) => sVals[i]), color: "#2563EB" },
        { name: "买入持有", values: idxList.map((i) => bVals[i]), color: "#94A3B8", dashed: true },
      ];

      // Overlay pinned comparison strategies on equity curve!
      if (mode === "equity" && pinned.length) {
        const pinColors = ["#0F766E", "#D97706", "#7C3AED"];
        pinned.forEach((pin, idx) => {
          try {
            const pr = A.backtest(prices, pin.params);
            if (pr.curve.length === curve.length) {
              series.push({
                name: pin.label,
                values: idxList.map((i) => pr.curve[i].equity),
                color: pinColors[idx % pinColors.length],
              });
            }
          } catch {}
        });
      }

      let mappedSignals = null;
      if (mode === "equity" && showSignals && result.signals?.length) {
        mappedSignals = result.signals.map((sig) => ({
          ...sig,
          plotIdx: Math.min(idxList.length - 1, Math.round(sig.idx / step)),
        }));
      }

      const splitIdx = optimized
        ? Math.min(idxList.length - 1, Math.round(optimized.splitIndex / step))
        : null;

      return `<div class="q-plot-box plot-wrap" id="q-main-plot">${U.plot(series, plotLabels, {
        w: 760,
        h: 235,
        digits: mode === "dd" ? 1 : 2,
        unit: mode === "dd" ? "%" : "",
        area: mode === "dd" || series.length <= 2,
        splitIndex: splitIdx,
        splitLabel: "样本外 OOS",
        signals: mappedSignals,
      })}</div>
      <div class="row between" style="margin-top:8px">
        <div class="q-legend-row">
          ${series.map((s) => `<span class="q-leg"><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join("")}
          ${mode === "equity" && showSignals ? '<span class="q-leg"><i style="background:#0F766E;width:6px;height:6px;border-radius:50%"></i>入场</span><span class="q-leg"><i style="background:#C83E4D;width:6px;height:6px;border-radius:50%"></i>离场</span>' : ""}
        </div>
        ${mode === "equity" ? `<button type="button" class="btn small ghost" data-q="toggle-sig">${icon("target", 12)}${showSignals ? "隐藏信号点" : "显示信号点"}</button>` : ""}
      </div>`;
    }

    function renderMonthly() {
      const m = result.monthly;
      if (!m?.years?.length) return '<p class="small-text">暂无月度收益数据</p>';
      const months = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
      const bg = (v) => {
        if (v == null) return "var(--bg-subtle)";
        const a = Math.min(0.45, Math.abs(v) * 4.5 + 0.06);
        return v >= 0 ? `rgba(15, 118, 110, ${a.toFixed(2)})` : `rgba(200, 62, 77, ${a.toFixed(2)})`;
      };
      return `<div class="table-scroll" style="margin-top:10px"><table class="month-table"><thead><tr><th>年份</th>${months.map((x) => `<th>${x}</th>`).join("")}<th>年度</th></tr></thead><tbody>${m.years
        .map(
          (yr) =>
            `<tr><th>${yr}</th>${m.grid[yr].months
              .map((v) => `<td style="background:${bg(v)}">${v == null ? "—" : (v >= 0 ? "+" : "") + (v * 100).toFixed(1) + "%"}</td>`)
              .join("")}<td class="ytd" style="background:${bg(m.grid[yr].ytd)}">${(m.grid[yr].ytd >= 0 ? "+" : "") + (m.grid[yr].ytd * 100).toFixed(1)}%</td></tr>`
        )
        .join("")}</tbody></table></div>`;
    }

    function renderOptTab() {
      if (params.kind === "rules") {
        if (!splitResult) return `<p class="notice">${esc(splitError || "等待足够日线后验证。")}</p>`;
        const rows = [["前段",splitResult.train],["后段（样本外）",splitResult.test]];
        return `<div class="stack"><p class="small-text">参数固定。样本外区间自 ${esc(splitResult.splitDate)} 开始，初始空仓。</p>
          <div class="table-scroll"><table class="results"><thead><tr><th>区间</th><th>累计收益</th><th>最大回撤</th><th>夏普</th><th>交易次数</th></tr></thead><tbody>
          ${rows.map(([label,m])=>`<tr><td>${label}</td><td>${pct(m.totalReturn)}</td><td>${pct(m.maxDrawdown)}</td><td>${num(m.sharpe,2)}</td><td>${m.trades}</td></tr>`).join("")}</tbody></table></div></div>`;
      }
      if (!optimized) {
        return `<div class="stack" style="padding:20px 8px;text-align:center">
          <p class="small-text">点击下方按钮扫描当前策略二维参数空间，生成可点击热力图与样本外（OOS）防过拟合检验。</p>
          <div><button type="button" class="btn primary" data-q="optimize">${icon("bolt", 14)}开始参数网格优化</button></div>
        </div>`;
      }
      const o = optimized;
      const curX =
        params.kind === "ma" ? params.fast : params.kind === "bollinger" ? params.bbWindow : params.kind === "rsi" ? params.rsiLow : params.kind === "donchian" ? params.entryWindow : params.lookback;
      const curY =
        params.kind === "ma" ? params.slow : params.kind === "bollinger" ? params.bbStd : params.kind === "rsi" ? params.rsiHigh : params.kind === "donchian" ? params.exitWindow : params.threshold;
      const decayCls = o.oosDecay > 0.45 ? "neg" : o.oosDecay > 0.2 ? "warn" : "pos";

      return `<div class="stack" style="gap:12px;margin-top:10px">
        <div class="row between">
          <div class="row" style="gap:6px">
            <span class="pill accent">训练 ${Math.round(o.splitRatio * 100)}% / OOS ${Math.round((1 - o.splitRatio) * 100)}%（切分日 ${esc(o.splitDate)}）</span>
            <span class="pill ${decayCls}">IS→OOS 夏普衰减 ${pct(o.oosDecay, 0)}</span>
          </div>
          <div class="row" style="gap:6px">
            <div class="segmented">
              <button type="button" data-hmetric="sharpe" class="${heatMetric === "sharpe" ? "on" : ""}">夏普</button>
              <button type="button" data-hmetric="totalReturn" class="${heatMetric === "totalReturn" ? "on" : ""}">收益</button>
            </div>
            <button type="button" class="btn small primary" data-q="apply-best">${icon("check", 13)}采用最优</button>
          </div>
        </div>

        <div class="slider-item" style="max-width:340px">
          <div class="slider-top"><span>样本内训练占比（拖动即时重算 OOS）</span><b>${Math.round(splitRatio * 100)}%</b></div>
          <input type="range" id="q-split-slider" min="0.55" max="0.85" step="0.05" value="${splitRatio}">
        </div>

        <div>
          <p class="small-text" style="margin-bottom:6px">点击热力图任意参数格即可立即应用并联动全样本回测（共 ${o.candidates} 组候选）：</p>
          ${U.renderHeatmap(o.grid, {
            valueKey: heatMetric,
            format: heatMetric === "sharpe" ? (v) => num(v, 2) : (v) => pct(v, 1),
            activeX: curX,
            activeY: curY,
            clickable: true,
            dataAttr: "data-heat",
          })}
        </div>

        <div class="table-scroll">
          <table class="results dense">
            <thead><tr><th>样本外对照 (${esc(o.splitDate)} 起)</th><th>参数组合</th><th class="num">OOS 收益</th><th class="num">OOS 回撤</th><th class="num">OOS 夏普</th><th class="num">OOS 卡玛</th></tr></thead>
            <tbody>
              <tr><td>原设定参数</td><td class="mono">${esc(specSummary(params))}</td><td class="num">${pct(o.baselineTest.metrics.totalReturn)}</td><td class="num">${pct(o.baselineTest.metrics.maxDrawdown)}</td><td class="num">${num(o.baselineTest.metrics.sharpe, 2)}</td><td class="num">${num(o.baselineTest.metrics.calmar, 2)}</td></tr>
              <tr><td><strong>训练最优参数</strong></td><td class="mono"><strong>${esc(specSummary(o.params))}</strong></td><td class="num"><strong>${pct(o.test.metrics.totalReturn)}</strong></td><td class="num">${pct(o.test.metrics.maxDrawdown)}</td><td class="num"><strong>${num(o.test.metrics.sharpe, 2)}</strong></td><td class="num">${num(o.test.metrics.calmar, 2)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>`;
    }

    function renderTradesTab() {
      const pinTable = pinned.length
        ? `<div class="stack" style="gap:6px;margin-bottom:14px">
            <div class="row between"><strong style="font-size:12.5px">${icon("pin", 13)} 锁定对比策略（已叠加在净值曲线中）</strong><button type="button" class="btn small ghost" data-q="clear-pins">清空</button></div>
            <div class="table-scroll"><table class="results dense"><thead><tr><th>策略配置</th><th class="num">累计收益</th><th class="num">年化</th><th class="num">夏普</th><th class="num">回撤</th><th class="num">交易</th></tr></thead><tbody>${pinned
              .map((p) => {
                let m = p.metrics;
                try { m = A.backtest(prices, p.params).metrics; } catch {}
                return `<tr><td>${esc(p.label)}</td><td class="num">${pct(m.totalReturn)}</td><td class="num">${pct(m.annualReturn)}</td><td class="num">${num(m.sharpe, 2)}</td><td class="num">${pct(m.maxDrawdown)}</td><td class="num">${m.trades}</td></tr>`;
              })
              .join("")}</tbody></table></div>
          </div>`
        : "";

      const list = (result.tradeList || []).slice().reverse().slice(0, 40);
      const reasonMap = { signal: "信号", stopLoss: "止损", trailingStop: "移盈", end: "期末" };
      return `${pinTable}<div class="table-scroll"><table class="results dense"><thead><tr><th>方向</th><th>入场日期</th><th>离场日期</th><th class="num">持有(日)</th><th class="num">净收益</th><th>离场触发</th></tr></thead><tbody>${
        list.length
          ? list
              .map(
                (tr) =>
                  `<tr><td><span class="pill ${tr.side === "多" ? "pos" : "neg"}">${tr.side}</span></td><td class="mono">${tr.entryDate}</td><td class="mono">${tr.exitDate}</td><td class="num">${tr.days}</td><td class="num" style="color:${tr.ret >= 0 ? "var(--pos)" : "var(--neg)"}">${tr.ret >= 0 ? "+" : ""}${pct(tr.ret)}</td><td><span class="pill ${tr.reason !== "signal" && tr.reason !== "end" ? "warn" : ""}">${reasonMap[tr.reason] || tr.reason}</span></td></tr>`
              )
              .join("")
          : '<tr><td colspan="6" class="small-text">当前参数在区间内未触发完整开平仓记录。</td></tr>'
      }</tbody></table></div>`;
    }

    function paint() {
      if (!container.isConnected || mode === "python") return;
      const extra = document.getElementById("top-extra");
      if (extra && mode !== "python") {
        extra.innerHTML = `<span class="pill mono">${esc(specSummary(params))}</span>`;
      }

      const mapper = pendingCsv
        ? `<section class="panel"><div class="panel-head"><h3>${icon("layers", 15)}映射导入行情字段 <span class="pill">${esc(pendingCsv.data.format || "数据")}</span></h3><div class="row" style="gap:4px"><button type="button" class="btn small accent" data-q="ai-map">${icon("stars", 12)}AI 识别字段</button><button class="icon-btn" data-q="cancel-csv" aria-label="取消">${icon("close", 15)}</button></div></div>
            <div class="formgrid" style="margin:10px 0">
              <label class="field">交易日期列<select data-map="date">${pendingCsv.data.columns.map((c) => `<option value="${esc(c)}" ${c === pendingCsv.date ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
              <label class="field">收盘价列<select data-map="price">${pendingCsv.data.columns.map((c) => `<option value="${esc(c)}" ${c === pendingCsv.price ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
            </div>
            <button type="button" class="btn primary small" data-q="apply-csv">${icon("check", 13)}加载行情</button>
          </section>`
        : "";

      let mainHtml = "";
      if (result) {
        const m = result.metrics;
        const tabBody =
          activeTab === "equity"
            ? renderEquityOrDD("equity")
            : activeTab === "dd"
              ? renderEquityOrDD("dd")
              : activeTab === "monthly"
                ? renderMonthly()
                : activeTab === "opt"
                  ? renderOptTab()
                  : renderTradesTab();

        mainHtml = `
          <div class="q-kpi-grid">
            <div class="kpi-box"><small>策略累计收益</small><strong class="${m.totalReturn >= 0 ? "pos" : "neg"}">${m.totalReturn >= 0 ? "+" : ""}${pct(m.totalReturn, 1)}</strong></div>
            <div class="kpi-box"><small>超额收益</small><strong class="${m.excessReturn >= 0 ? "pos" : "neg"}">${m.excessReturn >= 0 ? "+" : ""}${pct(m.excessReturn, 1)}</strong></div>
            <div class="kpi-box"><small>夏普 Sharpe</small><strong class="${m.sharpe >= 1 ? "pos" : m.sharpe < 0 ? "neg" : "accent"}">${num(m.sharpe, 2)}</strong></div>
            <div class="kpi-box"><small>最大回撤 MDD</small><strong class="neg">-${pct(m.maxDrawdown, 1)}</strong></div>
            <div class="kpi-box"><small>卡玛 Calmar</small><strong>${num(m.calmar, 2)}</strong></div>
            <div class="kpi-box"><small>胜率 / 盈亏比</small><strong>${pct(m.winRate, 0)} / ${num(m.profitFactor, 1)}</strong></div>
          </div>

          ${params.kind === "rules" && splitResult ? `<section class="notice q-feedback"><strong>固定规则验证</strong>
            <span>从 ${esc(splitResult.splitDate)} 起，策略收益 ${pct(splitResult.test.totalReturn)}，买入持有 ${pct(splitResult.test.benchmarkReturn)}，最大回撤 ${pct(splitResult.test.maxDrawdown)}。</span>
            <button type="button" class="btn small ghost" data-q="diagnose">分析表现</button></section>` : ""}
          <section class="panel">
            <div class="row between" style="gap:8px">
              <div class="segmented">
                ${[
                  ["equity", "chartLine", "净值"],
                  ["dd", "activity", "回撤"],
                  ["monthly", "table", "月度"],
                  ["opt", "chartHeat", params.kind === "rules" ? "样本外验证" : "热力优化"],
                  ["trades", "layers", `明细(${result.tradeList.length})`],
                ]
                  .map(([k, ic, lb]) => `<button type="button" data-qtab="${k}" class="${activeTab === k ? "on" : ""}">${icon(ic, 13)}${lb}</button>`)
                  .join("")}
              </div>
              <div class="row" style="gap:3px">
                ${params.kind !== "rules" ? `<button type="button" class="btn small primary" data-q="optimize">${icon("bolt", 13)}优化</button>` : ""}
                <button type="button" class="icon-btn" data-q="pin" aria-label="锁定对比" data-tip="锁定当前策略加入曲线对比">${icon("pin", 15)}</button>
                <button type="button" class="icon-btn" data-q="diagnose" aria-label="策略体检" data-tip="AI / 专家策略体检">${icon("stars", 15)}</button>
                <button type="button" class="icon-btn" data-q="code" aria-label="导出策略" data-tip="${params.kind === 'rules' ? '导出交易规则 JSON' : '导出 Python 策略代码'}">${icon("code", 15)}</button>
                <button type="button" class="icon-btn" data-q="export" aria-label="导出明细 CSV" data-tip="导出净值明细 CSV">${icon("download", 15)}</button>
              </div>
            </div>

            ${tabBody}

            <div class="q-submetrics">
              <span>年化 CAGR<b>${pct(m.annualReturn)}</b></span>
              <span>基准年化<b>${pct(m.benchmarkAnnualReturn)}</b></span>
              <span>索提诺<b>${num(m.sortino, 2)}</b></span>
              <span>年化波动<b>${pct(m.annualVol)}</b></span>
              <span>仓位暴露<b>${pct(m.exposure, 0)}</b></span>
              <span>交易<b>${m.trades} 次</b></span>
              <span>最长水下<b>${m.maxDrawdownDays} 日</b></span>
            </div>
          </section>

          ${
            diagnosis || diagLoading
              ? `<section class="panel q-ai-box">
                  <div class="row between" style="margin-bottom:6px">
                    <div class="row" style="gap:6px">
                      <strong style="display:flex;align-items:center;gap:6px;font-size:13px">${icon("stars", 14)}策略量化体检与改进建议</strong>
                      ${diagTelemetry ? `<span class="pill pos mono">${icon("bolt", 11)} ${diagTelemetry.tokPerSec.toFixed(1)} t/s · ${diagTelemetry.totalTokens} tok</span>` : ""}
                    </div>
                    <button type="button" class="icon-btn" data-q="close-diag" aria-label="关闭体检">${icon("close", 14)}</button>
                  </div>
                  <div class="chat-prose">${diagLoading ? "<p>正在结合回测与样本外数据生成深度诊断…</p>" : U.renderProse(diagnosis)}</div>
                </section>`
              : ""
          }`;
      }

      container.innerHTML = `<div class="q-root">
        ${mode === "guided" ? guideHtml() : `<div class="row"><button type="button" class="btn small" data-stock-pick="market">${icon("search",14)} 选择个股</button><span class="small-text">${esc(custom ? source : FinMarket.label(FinMarket.resolve(marketPreset)))}</span></div>`}
        <form class="q-cmd" id="q-cmd-form" ${mode === "guided" && !guideDone ? "hidden" : ""}>
          ${icon("terminal", 15)}
          <input id="q-cmd-input" maxlength="1500" aria-label="量化指令" value="${esc(inputText)}" placeholder="${plan ? "想调整哪一条规则？" : "例如，上涨趋势中等回落再买，帮我设计买卖规则"}" autocomplete="off">
          <button type="submit" class="btn small primary" ${planning ? "disabled" : ""}>${planning ? "解析中…" : plan || turns.length ? "修改方案" : "生成方案"}</button>
        </form>
        ${(mode !== "guided" || guideDone) && (turns.length || planMessage) ? `<section class="panel stack" aria-live="polite">
          ${turns.slice(-4).map(t => `<div class="small-text"><b>${t.role === "user" ? "你" : "助手"}</b>　${esc(t.content)}</div>`).join("")}
          ${planMessage ? `<p>${esc(planMessage)}</p>` : ""}
          ${plan ? renderProposal(plan) : ""}
          <div class="row">${plan ? `<button type="button" class="btn small primary" data-q="confirm-plan" ${(!prices.length && !plan.data?.asset) || planning ? "disabled" : ""}>确认${plan.action === "indicator" ? "计算" : "回测"}</button>` : ""}
          <button type="button" class="btn small ghost" data-q="cancel-plan" ${planning ? "disabled" : ""}>取消</button></div>
        </section>` : ""}
        ${mode==="agent" ? indicatorLibrary() : ""}
        ${renderIndicator()}
        ${marketBusy ? '<div class="notice" role="status">正在获取日线…</div>' : ""}
        ${mapper}
        ${error ? `<div class="notice error" role="alert">${esc(error)}</div>` : ""}
        <div class="q-grid" ${mode === "guided" && !guideGenerated ? "hidden" : ""}>
          ${renderParamControls()}
          <div class="q-main">${mainHtml}</div>
        </div>
      </div>`;

      // Bind interactive hover tooltip on Equity / DD SVG
      const plotBox = container.querySelector("#q-main-plot");
      if (plotBox && result && (activeTab === "equity" || activeTab === "dd")) {
        const curve = result.curve;
        const step = Math.max(1, Math.ceil(curve.length / 650));
        const idxList = [];
        for (let i = 0; i < curve.length; i += step) idxList.push(i);
        if (idxList.at(-1) !== curve.length - 1) idxList.push(curve.length - 1);
        let hiS = 1,
          hiB = 1;
        const sArr = [],
          bArr = [];
        curve.forEach((pt) => {
          hiS = Math.max(hiS, pt.equity);
          hiB = Math.max(hiB, pt.benchmark);
          sArr.push(activeTab === "dd" ? (pt.equity / hiS - 1) * 100 : pt.equity);
          bArr.push(activeTab === "dd" ? (pt.benchmark / hiB - 1) * 100 : pt.benchmark);
        });
        U.bindChartHover(
          plotBox,
          idxList.map((i) => curve[i].date),
          [
            { name: "策略", values: idxList.map((i) => sArr[i]) },
            { name: "基准", values: idxList.map((i) => bArr[i]) },
          ],
          { digits: activeTab === "dd" ? 1 : 3, unit: activeTab === "dd" ? "%" : "" }
        );
      }

      bindEvents();
    }

    let planVersion = 0;
    function setMode(next) {
      if (!Object.hasOwn(modes,next) || next === mode) return;
      if (mode !== "python") {
        modeDrafts.set(mode,{plan,turns:turns.slice(),planMessage,inputText:planning ? turns.at(-1)?.content || inputText : inputText,proposalSource});
        clearPlan();
      }
      mode = next;
      container.hidden = mode === "python";
      pythonPane.hidden = mode !== "python";
      frame.querySelectorAll("[data-quant-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.quantMode === mode)));
      if (mode === "python") {
        const extra = document.getElementById("top-extra");
        if (extra) extra.textContent = "";
        if (!pythonMounted) {
          if (!globalThis.FinPython?.render) { pythonPane.textContent = "Python 回测模块未加载，请刷新工作台。"; return; }
          FinPython.render(pythonPane,ctx,()=>({asset:custom ? null : marketPreset,prices,source,provisionalDate,range}));
          pythonMounted = true;
        }
      } else {
        const savedDraft = modeDrafts.get(mode);
        if (savedDraft) ({plan,turns,planMessage,inputText,proposalSource} = savedDraft);
        paint();
      }
    }

    function studyNote(style) {
      const notes=FinStrategyAgent.studyNotes[style];
      if(!notes)return "";
      return '<dl class="q-study-notes">' + ["适用行情","容易失效时","回测时检查"].map((title,i)=>`<div><dt>${title}</dt><dd>${esc(notes[i])}</dd></div>`).join("") + "</dl>";
    }
    function guideHtml() {
      const steps = FinStrategyAgent.guideSteps(source,guideAnswers.asset);
      if (guideGenerated) return `<div class="row between"><strong>我的策略回测</strong><button type="button" class="btn small ghost" data-guide="reset">重新选择偏好</button></div>`;
      if (guideDone) {
        return `<section class="panel stack"><strong>我的策略偏好</strong>
          <div class="q-guide-summary">${steps.map(s=>`<span>${esc(s.options.find(([key])=>key===guideAnswers[s.key])?.[1] || "")}</span>`).join("")}</div>
          <div class="row"><button type="button" class="btn small ghost" data-guide="back" ${planning?"disabled":""}>修改选择</button>
          ${!plan && !planning ? '<button type="button" class="btn small primary" data-guide="generate">生成策略</button>' : ""}</div></section>`;
      }
      const step = steps[guideStep];
      return `<section class="panel q-guide" aria-live="polite"><div class="row between"><h3>${esc(step.title)}</h3><span>${guideStep+1} / ${steps.length}</span></div>
        <div class="q-guide-options">${step.options.map(([value,title,hint])=>`<button type="button" data-guide-choice="${value}" aria-pressed="${guideAnswers[step.key] === value}"><strong>${esc(title)}</strong><small>${esc(hint)}</small></button>`).join("")}</div>
        ${step.key==="asset" ? '<button type="button" class="btn small" data-stock-pick="guide">搜索沪深北个股…</button>' : ""}
        ${step.key==="style" ? studyNote(guideAnswers.style) : ""}
        <div class="row between"><button type="button" class="btn small ghost" data-guide="back" ${guideStep===0?"disabled":""}>上一步</button>
        <button type="button" class="btn small primary" data-guide="next" ${!guideAnswers[step.key]?"disabled":""}>${guideStep===steps.length-1?"生成我的策略":"下一步"}</button></div>
      </section>`;
    }

    function renderProposal(p) {
      const s = p.params;
      const content = p.action === "strategy" && s.kind === "rules"
        ? `<strong>${esc(s.rules.name)}</strong>${FinStrategyAgent.describe(s.rules).map(line=>`<p class="q-rule-line">${esc(line)}</p>`).join("")}
           <span class="small-text">单边佣金 ${s.feeBps} bp · 滑点 ${s.slippageBps} bp · ${s.allowShort?"允许多空":"仅做多"}${s.stopLoss ? " · 止损 "+s.stopLoss+"%" : ""}${s.trailingStop ? " · 跟踪止损 "+s.trailingStop+"%" : ""}${s.volTarget ? " · 目标波动率 "+s.volTarget+"%" : ""}</span>`
        : `<strong>${esc(planSummary(p))}</strong>`;
      return `<div class="q-proposal">${p.hypothesis ? `<p><b>策略假设</b>　${esc(p.hypothesis)}</p>` : ""}
        ${content}<span class="small-text">${esc(dataLabel(p))} · ${esc(proposalSource)}</span>
        ${p.assumptions ? `<p class="small-text">${esc(p.assumptions)}</p>` : ""}</div>`;
    }

    async function generateGuided() {
      const steps = FinStrategyAgent.guideSteps(source,guideAnswers.asset);
      const fallback = FinStrategyAgent.guidedPlan(guideAnswers);
      const labels = steps.map(s=>s.options.find(([key])=>key === guideAnswers[s.key])?.[1]);
      guideDone = true;
      await propose("按我的选择设计第一套策略：" + labels.join("，") + "。请说明入场、离场和假设。",fallback);
    }

    function clearPlan() {
      ++planVersion; plan = null; turns = []; planMessage = ""; inputText = ""; planning = false; proposalSource = "";
    }

    function planSummary(p) {
      if (p.action === "indicator") return p.name + " = " + FinIndicators.describe(p.expr);
      const s = p.params;
      return [specSummary(s), ...(s.kind === "rules" ? FinStrategyAgent.describe(s.rules) : [KIND_META[s.kind].rule]), s.allowShort ? "可做空" : "仅做多",
        "单边佣金 " + s.feeBps + " bp，滑点 " + s.slippageBps + " bp",
        p.optimize ? "回测并寻优" : "回测"].join(" · ");
    }

    function indicatorLibrary() {
      const all=FinTechnical.catalog, spec=all.find(s=>s.id===libraryId);
      const fields=spec.fields.map(k=>({high:"最高价",low:"最低价",volume:"成交量"})[k]);
      return `<details class="panel q-library" ${libraryOpen?"open":""}><summary>指标与策略库 <small>${all.length} 项指标 · ${FinStrategyAgent.styleOptions.length} 种思路</small></summary>
        <div class="stack"><div class="row"><label class="field">分类<select data-lib="group">${[...new Set(all.map(s=>s.group))].map(g=>`<option ${g===libraryGroup?"selected":""}>${esc(g)}</option>`).join("")}</select></label>
        <label class="field">指标<select data-lib="id">${all.filter(s=>s.group===libraryGroup).map(s=>`<option value="${s.id}" ${s.id===spec.id?"selected":""}>${esc(s.name)}</option>`).join("")}</select></label>
        <label class="field">输出线<select data-lib="line">${spec.lines.map(l=>`<option ${l===libraryLine?"selected":""}>${esc(l)}</option>`).join("")}</select></label>
        ${spec.n?`<label class="field">${spec.id==="macd"?"信号周期":"周期"}<input type="number" min="2" max="500" data-lib="n" value="${libraryN}"></label>`:""}</div>
        <p>${esc(spec.formula)} ${esc(spec.guide)}</p><div class="row between"><small>所需日线：收盘价${fields.length?"、"+fields.join("、"):""}</small>
        <button type="button" class="btn small" data-lib-action="indicator">生成指标方案</button></div>
        <div class="row"><label class="field">策略思路<select data-lib="style">${FinStrategyAgent.styleOptions.map(([id,name])=>`<option value="${id}" ${libraryStyle===id?"selected":""}>${esc(name)}</option>`).join("")}</select></label>
        <button type="button" class="btn small" data-lib-action="strategy">查看买卖规则</button></div>
        <p class="small-text">${esc(FinStrategyAgent.styleOptions.find(([id])=>id===libraryStyle)[2])}</p>${studyNote(libraryStyle)}</div></details>`;
    }

    function renderIndicator() {
      if (!indicator || !prices.length) return "";
      let values;
      try { values = FinIndicators.calculate(indicator.expr, prices); } catch { return ""; }
      const series = [], dates = [];
      for (let i=0;i<values.length;i++) {
        if (Number.isFinite(values[i])) { series.push(values[i]); dates.push(prices[i].date); }
      }
      return `<section class="panel"><div class="panel-head"><h3>${esc(indicator.name)}</h3>
        <button type="button" class="icon-btn" data-q="clear-indicator" aria-label="移除指标">${icon("close",14)}</button></div>
        <p class="small-text">${esc(FinIndicators.describe(indicator.expr))} · ${esc(source)}</p>
        ${series.length ? "<strong>" + esc(dates.at(-1)) + "　" + num(series.at(-1),4) + "</strong>" + U.plot([{name:indicator.name,values:series}],dates,{h:145}) : "当前区间没有可计算的指标值。"}
      </section>`;
    }

    function planData(raw) {
      if (!raw) return null;
      if (typeof raw !== "object" || Array.isArray(raw) || Object.keys(raw).some(k => !["asset","months","start","end","closed"].includes(k))) throw Error("行情区间格式无效。");
      const asset = FinMarket.resolve(raw.asset);
      if (raw.asset && !asset) throw Error("该标的不在行情目录中。");
      if (raw.months != null && ![1,3,6,12,36,60,120,240].includes(raw.months)) throw Error("请选择支持的回测区间。");
      for (const date of [raw.start,raw.end].filter(Boolean)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date || date>today()) throw Error("回测日期无效。");
      }
      if (raw.start && raw.end && raw.start>raw.end) throw Error("回测开始日期晚于结束日期。");
      if (raw.closed != null && typeof raw.closed !== "boolean") throw Error("收盘口径无效。");
      return {...raw,...(asset ? {asset:asset.id} : {})};
    }

    function dataLabel(p) {
      const d = p.data;
      if (!d) return source + " · " + prices.length + " 日";
      const name = FinMarket.label(FinMarket.resolve(d.asset)) || source;
      const period = d.start || d.end ? (d.start || "最早可用") + " — " + (d.end || "最新") : d.months ? "近 "+d.months+" 个月" : "当前区间";
      return name+" · "+period+(d.closed ? " · 仅收盘" : "");
    }

    function normalizePlan(raw) {
      if (!raw || typeof raw.reply !== "string" || !raw.reply.trim()) throw Error("方案缺少说明，请再试一次。");
      const reply = raw.reply.slice(0,500);
      const note = value => (Array.isArray(value) ? value.filter(v=>typeof v === "string").join(" ") : typeof value === "string" ? value : "").slice(0,550);
      if (raw.action === "clarify") return { action:"clarify", reply };
      const data = planData(raw.data ?? plan?.data);
      if (raw.action === "indicator") {
        FinIndicators.describe(raw.expr);
        return { action:"indicator", reply, data, name:String(raw.name || "自定义指标").slice(0,60), expr:raw.expr };
      }
      if (raw.action !== "strategy" || !raw.params || Array.isArray(raw.params) || typeof raw.params !== "object" || !Object.keys(raw.params).length) throw Error("模型未给出可执行的策略。");
      for (const [key,value] of Object.entries(raw.params)) {
        if (key === "rules") { FinStrategyAgent.validate(value); continue; }
        if (!Object.hasOwn(DEFAULTS,key) || typeof value !== typeof DEFAULTS[key]) throw Error("不支持的策略参数：" + key);
      }
      if (raw.params.maType && !["ema","sma"].includes(raw.params.maType)) throw Error("均线类型无效。");
      if (raw.optimize != null && typeof raw.optimize !== "boolean") throw Error("寻优选项无效。");
      const merged = {...(plan?.params || params),...raw.params};
      if (raw.params.rules && merged.kind !== "rules") throw Error("自定义规则需要 kind=rules。");
      return { action:"strategy",reply,data,params:A.normalizeParams(merged),optimize:raw.optimize === true && merged.kind !== "rules",
        hypothesis:note(raw.hypothesis || plan?.hypothesis),assumptions:note(raw.assumptions) };
    }

    function localPlan(text) {
      const n = Number(text.match(/(\d+)\s*(?:天|日|期)/)?.[1]);
      const op = /RSI/i.test(text) ? "rsi" : /EMA|指数均线/i.test(text) ? "ema" : /均线|SMA/i.test(text) ? "sma" : /收益率|动量/.test(text) ? "roc" : null;
      if (op && n && !/策略|回测|买入|卖出|止损|上穿|金叉|下穿/.test(text)) {
        const basis = {op,n,x:"close"};
        const bias = /偏离|乖离/.test(text) && op === "sma";
        const expr = bias ? {op:"mul",a:{op:"sub",a:{op:"div",a:"close",b:basis},b:1},b:100} : basis;
        return {action:"indicator",reply:"本地解析，将按每日收盘价计算。",name:bias ? "均线乖离率（%）" : op.toUpperCase()+"("+n+")",expr};
      }
      if (/且|同时|并且|并满足|另外要求|成交量|分钟线|基本面/i.test(text) && !plan?.params?.rules) {
        return {action:"clarify",reply:"组合条件需要连接 AI 才能从自由文本解析。也可在新手引导里用选择题生成组合规则。"};
      }
      if (!/布林|均线|动量|海龟|RSI|止损|手续费|做空|寻优/i.test(text)) {
        if (/策略|趋势|稳健|保守|回落|突破/.test(text)) {
          const style = /回落|震荡/.test(text) ? "revert" : /突破/.test(text) ? "breakout" : "trend";
          const suggested = FinStrategyAgent.guidedPlan({asset:"current", style, pace:"medium",risk:/稳健|保守/.test(text) ? "tight" : "medium"});
          return {...suggested,reply:"本地草案假设使用中等窗口、仅做多。请核对买卖条件和费用。"};
        }
        return {action:"clarify",reply:"想研究趋势、回落还是突破？也可连接 AI 自由描述交易思路。"};
      }
      const parsed = applyNaturalPrompt(text,plan?.params || params);
      if (parsed.params.kind !== "rules") delete parsed.params.rules;
      return {action:"strategy",reply:"本地解析，请核对窗口、费用和交易方向。",params:parsed.params,optimize:parsed.wantOpt};
    }

    async function propose(text, guidedFallback = null) {
      if (planning || !text.trim()) return;
      const version = ++planVersion;
      planning = true; inputText = ""; planMessage = "";
      turns.push({role:"user",content:text.slice(0,1500)});
      paint();
      try {
        const refs = guidedFallback ? {stocks:[],unknown:[]} : FinStocks.references(text);
        if (refs.unknown.length) throw Error("名录未识别 "+refs.unknown.join("、")+"。请用“选择个股”核对代码。");
        if (refs.stocks.length>1) {openPortfolio(text);return;}
        const requested = refs.stocks[0];
        await API.ready;
        let raw, repair;
        if (API.getStatus().enabled) {
          const system = FinStrategyAgent.prompt + "\n还支持命名指标：{op:'ta',id,line,n}。可用指标与输出线：" + FinTechnical.catalog.map(s=>s.id+"="+s.name+"["+s.lines.join(",")+"]").join("；") + "。只有当前数据提供相应字段时才使用价量指标。";

          const targets=[...FinMarket.assets,...[custom ? null : FinStocks.resolve(marketPreset),requested,FinStocks.resolve(guidedFallback?.data?.asset)].filter(Boolean)];
          const context = {today:today(),catalog:targets.map(a=>[a.id,a.name]),currentAsset:custom ? null : marketPreset,requestedAsset:requested?.id,fields:["close",...["high","low","volume"].filter(k=>prices.some(p=>Number.isFinite(p[k])))],source,start:prices[0]?.date,end:prices.at(-1)?.date,active:params,pending:plan,latestResult:result ? {return:result.metrics.totalReturn,drawdown:result.metrics.maxDrawdown,trades:result.metrics.trades,outOfSample:splitResult?.test?.totalReturn} : null,
            ...(guidedFallback ? {偏好示例:guidedFallback,要求:"保留示例的标的、区间、止损和风格，可细化买卖条件，向新手解释理由。"} : {})};
          const history = turns.slice(-7);
          const messages = [{role:"user",content:"工作台设定 "+JSON.stringify(context)},...history];
          const request = async additional => {
            const res = await API.chat([...messages,...additional],{domain:"quant",system,stream:false,temperature:0.15,maxTokens:3000});
            if (version === planVersion) proposalSource = res.model || API.getStatus().label;
            return res.text;
          };
          let output;
          repair = async reason => API.parseLooseJSON(await request([
            {role:"assistant",content:(output || "").slice(0,8000)},
            {role:"user",content:"规则校验反馈："+reason+"。保持用户的金融逻辑，修正结构后重新提交完整 JSON。"}
          ]));
          try {
            output = await request([]);
            try { raw = API.parseLooseJSON(output); }
            catch (e) { raw = await repair(e.message); repair = null; }
          } catch(e) {
            if (!guidedFallback) throw e;
            raw = guidedFallback; proposalSource = "本地偏好规则"; planMessage = "模型暂不可用，已按所选偏好生成本地方案。";
          }
        } else {
          raw = guidedFallback || localPlan(text);
          proposalSource = guidedFallback ? "本地偏好规则" : "本地规则";
        }
        if (version !== planVersion || !container.isConnected) return;
        let next;
        try { next = normalizePlan(raw); }
        catch(e) {
          try { if (!repair) throw e; next = normalizePlan(await repair(e.message)); }
          catch(last) { if (!guidedFallback) throw last; next = normalizePlan(guidedFallback); proposalSource = "本地偏好规则"; planMessage = "模型方案未通过规则校验，已按所选偏好生成本地方案。"; }
        }
        if (version !== planVersion || !container.isConnected) return;
        if (guidedFallback) {
          const expected = guidedFallback.params;
          if (next.action !== "strategy" || next.params.kind !== "rules" || next.params.stopLoss !== expected.stopLoss || next.params.allowShort) {
            next = normalizePlan(guidedFallback); proposalSource = "本地偏好规则"; planMessage = "已按所选止损和交易方向生成组合规则。";
          }
          next.data = guidedFallback.data || null;
        }
        if (requested && next.action!=="clarify") next.data={...next.data,asset:requested.id};
        turns.push({role:"assistant",content:next.reply});
        turns = turns.slice(-10);
        plan = next.action === "clarify" ? null : next;
      } catch (e) {
        if (version !== planVersion) return;
        plan = null; planMessage = e.message; inputText = text;
      } finally {
        if (version === planVersion) { planning = false; paint(); }
      }
    }

    async function executePlan() {
      if (!plan || planning) return;
      const version = ++planVersion, requested = plan.data;
      planning = true; paint();
      try {
        let rows = allPrices, chosen = prices, data = null;
        let newRange = range, newFrom = from, newTo = to;
        const closeOnly = requested?.closed ?? completedOnly;
        if (requested) {
          newRange = requested.start || requested.end ? "custom" : requested.months || range;
          newFrom = requested.start || (newRange === "custom" && !requested.end ? from : "");
          newTo = requested.end || (newRange === "custom" && !requested.start ? to : "");
          if (requested.asset || !custom) {
            const asset = requested.asset || marketPreset;
            const months = typeof newRange === "number" ? newRange : [1,3,6,12,36,60,120,240].find(m => newFrom && FinMarket.startDate(m) <= newFrom) || 240;
            data = await FinMarket.get(asset,months,true);
            if (version !== planVersion || !container.isConnected) return;
            if (!data?.dates.length) throw Error("未取得该标的日线，原方案仍可修改。");
            rows = data.candles || data.dates.map((date,i)=>({date,close:data.values[i]}));
          }
          const end = newTo || rows.at(-1)?.date || today();
          const start = newFrom || (typeof newRange === "number" ? FinMarket.startDate(newRange,end) : "");
          chosen = rows.filter(p=>(!start || p.date>=start) && p.date<=end && (!closeOnly || p.date !== (data ? data.provisionalDate : provisionalDate)));
        }
        if (!chosen.length) throw Error("所选区间没有日线。");
        let nextResult = null, opt = null;
        if (plan.action === "strategy") {
          nextResult = A.backtest(chosen,plan.params);
          if (plan.optimize) opt = A.optimize(chosen,plan.params,splitRatio);
        } else if (!FinIndicators.calculate(plan.expr,chosen).some(Number.isFinite)) throw Error("样本不足以计算指标，请缩短窗口。");
        if (requested) {
          ++marketVersion; marketBusy = false; allPrices = rows; prices = chosen;
          range = newRange; from = newFrom; to = newTo; completedOnly = closeOnly;
          pinned = []; optimized = null; diagnosis = "";
          if (data) { custom = false; source = FinMarket.label(data) + " · " + data.source; marketPreset = data.id; provisionalDate = data.provisionalDate; loadedMonths = 0; }
          if (plan.action === "indicator") computeBacktest();
        }
        if (plan.action === "indicator") {
          indicator = {name:plan.name,expr:plan.expr};
        } else {
          params = plan.params; result = nextResult; optimized = opt;
          activeTab = opt ? "opt" : "equity"; diagnosis = ""; splitResult = null; splitError = "";
          if (params.kind === "rules") checkSplit();
          if (mode === "guided") guideGenerated = true;
        }
        ctx.record?.("quant",plan.action === "indicator" ? plan.name : specSummary(params),source,"已完成",planSummary(plan));
        clearPlan(); error = ""; persist(); paint(); ctx.notify("计算完成");
      } catch(e) { if (version === planVersion) { planning = false; planMessage = e.message; paint(); } }
    }

    async function runDiagnosis() {
      if (!result) return;
      const st = API.getStatus();
      if (!st.enabled) {
        diagnosis = localDiagnosis(result, optimized);
        diagTelemetry = null;
        paint();
        return;
      }
      diagLoading = true;
      diagnosis = "";
      diagTelemetry = null;
      paint();
      try {
        const m = result.metrics;
        const prompt =
          `请用简明中文解读实际回测。比较基准及可用的样本外表现，指出假设在哪些情境可能失效，给一个可检验的修订建议（250 字内）。\n` +
          (params.kind === "rules" ? "交易规则：" + FinStrategyAgent.describe(params.rules).join("；") + "\n" : "") +
          (splitResult ? "固定参数样本外：" + JSON.stringify({start:splitResult.splitDate,return:splitResult.test.totalReturn,benchmark:splitResult.test.benchmarkReturn,drawdown:splitResult.test.maxDrawdown,trades:splitResult.test.trades}) + "\n" : "") +
          `标的：${source}（${prices.length} 交易日）\n策略：${specSummary(params)}\n` +
          `累计收益：${pct(m.totalReturn)}（基准 ${pct(m.benchmarkReturn)}），年化：${pct(m.annualReturn)}，夏普：${num(m.sharpe, 2)}，索提诺：${num(m.sortino, 2)}，卡玛：${num(m.calmar, 2)}，最大回撤：${pct(m.maxDrawdown)}（最长水下 ${m.maxDrawdownDays} 日），交易 ${m.trades} 次，胜率 ${pct(m.winRate)}，盈亏比 ${num(m.profitFactor, 2)}。` +
          (optimized
            ? `\n样本外验证（切分 ${optimized.splitDate}）：训练最优 ${specSummary(optimized.params)}，训练夏普 ${num(optimized.train.metrics.sharpe, 2)} → 样本外夏普 ${num(optimized.test.metrics.sharpe, 2)}（衰减 ${pct(optimized.oosDecay)}）。`
            : "");
        const res = await API.chat([{ role: "user", content: prompt }], { domain: "quant", stream: false });
        diagnosis = res.text;
        diagTelemetry = res.telemetry || null;
      } catch (e) {
        diagnosis = localDiagnosis(result, optimized) + `\n\n> 注：API 调用失败（${e.message}），已自动回退至本机规则诊断。`;
      }
      diagLoading = false;
      paint();
    }

    function bindEvents() {
      const library=container.querySelector(".q-library");
      if(library) {
        library.ontoggle=()=>{if(library.isConnected)libraryOpen=library.open;};
        library.onchange=e=>{
          const k=e.target.dataset.lib,v=e.target.value; libraryOpen=true;
          if(k==="group" || k==="id") {
            const spec=k==="group"?FinTechnical.catalog.find(s=>s.group===v):FinTechnical.catalog.find(s=>s.id===v);
            libraryGroup=spec.group;libraryId=spec.id;libraryLine=spec.lines[0];libraryN=spec.n;
          } else if(k==="line")libraryLine=v;
          else if(k==="n") {if(!e.target.reportValidity())return;libraryN=Number(v);}
          else if(k==="style")libraryStyle=v;
          paint();
        };
        library.querySelectorAll("[data-lib-action]").forEach(b=>b.onclick=()=>{
          if(planning)return;
          try{
            const spec=FinTechnical.catalog.find(s=>s.id===libraryId);
            const raw=b.dataset.libAction==="indicator"?{action:"indicator",reply:spec.guide,name:spec.name+" · "+libraryLine,expr:FinTechnical.expr(libraryId,libraryLine,libraryN)}:
              FinStrategyAgent.guidedPlan({asset:"current",pace:"medium",risk:"medium",style:libraryStyle});
            clearPlan();plan=normalizePlan(raw);proposalSource="指标与策略库";planMessage=raw.reply;libraryOpen=false;paint();
          }catch(err){error=err.message;paint();}
        });
      }
      const steps = FinStrategyAgent.guideSteps(source,guideAnswers.asset);
      container.querySelectorAll("[data-guide-choice]").forEach(b=>b.onclick=()=>{ guideAnswers[steps[guideStep].key] = b.dataset.guideChoice; paint(); });
      container.querySelectorAll("[data-guide]").forEach(b=>b.onclick=()=>{
        if (planning) return;
        switch(b.dataset.guide) {
          case "next": if (!guideAnswers[steps[guideStep].key]) return; if (guideStep < steps.length-1) { guideStep++; paint(); } else generateGuided(); break;
          case "back": if (guideDone) { guideDone = false; clearPlan(); } else guideStep = Math.max(0,guideStep-1); paint(); break;
          case "generate": generateGuided(); break;
          case "reset": guideStep=0; guideAnswers={}; guideDone=false; guideGenerated=false; clearPlan(); paint(); break;
        }
      });
      container.querySelector("#q-cmd-form").onsubmit = async (e) => {
        e.preventDefault();
        const text = container.querySelector("#q-cmd-input").value.trim();
        if (!text) return;
        if (/^(确认|确认执行|确认回测|确认计算|执行)[。！!]?$/u.test(text) && plan) { executePlan(); return; }
        if (/^(取消|取消方案)[。！!]?$/u.test(text)) { clearPlan(); paint(); return; }
        await propose(text);
      };
      container.querySelector("#q-cmd-input").oninput = e => { inputText = e.target.value; };

      // Live real-time slider updates!
      container.querySelectorAll("[data-param]").forEach((slider) => {
        slider.oninput = () => {
          const key = slider.dataset.param;
          params[key] = Number(slider.value);
          if (key === "fast" && params.fast >= params.slow) params.slow = params.fast + 2;
          if (key === "rsiLow" && params.rsiLow >= params.rsiHigh - 5) params.rsiHigh = params.rsiLow + 10;
          computeBacktest();
          persist();
          paint();
          container.querySelector(`[data-param="${key}"]`)?.focus({ preventScroll: true });
        };
      });

      container.querySelectorAll("[data-check]").forEach((chk) => {
        chk.onchange = () => {
          params[chk.dataset.check] = chk.checked;
          optimized = null;
          computeBacktest();
          persist();
          paint();
        };
      });

      container.querySelectorAll("[data-kind]").forEach((b) => {
        b.onclick = () => {
          params.kind = b.dataset.kind;
          optimized = null;
          computeBacktest();
          persist();
          paint();
        };
      });

      container.querySelectorAll("[data-matype]").forEach((b) => {
        b.onclick = () => {
          params.maType = b.dataset.matype;
          optimized = null;
          computeBacktest();
          persist();
          paint();
        };
      });

      container.querySelectorAll("[data-qtab]").forEach((b) => {
        b.onclick = () => {
          activeTab = b.dataset.qtab;
          if (activeTab === "opt" && !optimized) computeOptimize();
          persist();
          paint();
        };
      });

      container.querySelectorAll("[data-hmetric]").forEach((b) => {
        b.onclick = () => {
          heatMetric = b.dataset.hmetric;
          paint();
        };
      });

      // Clickable 2D Heatmap Cell!
      container.querySelectorAll("[data-heat]").forEach((b) => {
        b.onclick = () => {
          const cell = optimized?.grid?.cells?.[Number(b.dataset.heat)];
          if (!cell) return;
          params = { ...cell.params };
          computeBacktest();
          persist();
          paint();
          ctx.notify("已应用热力图参数：" + specSummary(params));
        };
      });

      const splitSlider = container.querySelector("#q-split-slider");
      if (splitSlider) {
        splitSlider.onchange = () => {
          splitRatio = Number(splitSlider.value);
          computeOptimize();
          paint();
        };
      }

      container.querySelector("#q-range").onchange = e => {
        range = ["all","custom"].includes(e.target.value) ? e.target.value : Number(e.target.value);
        if (range === "custom" && !from) from = prices[0]?.date || FinMarket.startDate(60);
        changePeriod();
      };
      for (const field of ["from","to"]) {
        const input = container.querySelector("#q-"+field);
        if (input) input.onchange = () => {
          if (!input.validity.valid) { input.reportValidity(); return; }
          if (field === "from") from = input.value; else to = input.value;
          changePeriod();
        };
      }
      const closed = container.querySelector("#q-closed");
      if (closed) closed.onchange = () => { completedOnly = closed.checked; changePeriod(); };
      const mktSel = container.querySelector("#q-market-sel");
      const chooseMarket=id=>{
        marketPreset=id;
        if(range==="all") range=60;
        custom=false; pinned=[]; splitResult=null; diagnosis=""; provisionalDate=null;
        clearPlan(); loadPrices();
      };
      for (const button of container.querySelectorAll("[data-stock-pick]")) button.onclick=()=>FinStockPicker.open(stock=>{
        if(button.dataset.stockPick==="guide") {guideAnswers.asset=stock.id;paint();}
        else chooseMarket(stock.id);
      });
      if (mktSel) {
        mktSel.onchange = () => {
          if (mktSel.value === "__custom__") return;
          if (mktSel.value==="__stocks__") {
            mktSel.value=custom ? "__custom__" : marketPreset;
            FinStockPicker.open(stock=>chooseMarket(stock.id));
          } else chooseMarket(mktSel.value);
        };
      }

      const fileInput = container.querySelector("[data-q-file]");
      if (fileInput) {
        fileInput.onchange = async () => {
          const f = fileInput.files[0];
          if (!f) return;
          try {
            const ds = globalThis.FinData ? await FinData.parseFile(f) : A.parseCSV(await f.text());
            pendingCsv = chooseColumns({ name: f.name, data: ds });
            error = "";
            paint();
            ctx.notify(`已解析 ${f.name}（${ds.format || "CSV"} · ${ds.rows.length} 行）`);
          } catch (e) {
            error = e.message;
            paint();
          }
        };
      }

      container.querySelectorAll("[data-map]").forEach((sel) => {
        sel.onchange = () => {
          if (pendingCsv) pendingCsv[sel.dataset.map] = sel.value;
        };
      });

      container.querySelectorAll("[data-q]").forEach((btn) => {
        btn.onclick = () => {
          switch (btn.dataset.q) {
            case "refresh-market": loadPrices(); break;
            case "cancel-plan": clearPlan(); paint(); break;
            case "confirm-plan": executePlan(); break;
            case "clear-indicator": indicator = null; persist(); paint(); break;
            case "optimize":
              computeOptimize();
              paint();
              ctx.notify("参数网格与样本外验证已完成");
              break;
            case "apply-best":
              if (optimized) {
                params = { ...optimized.params };
                computeBacktest();
                activeTab = "equity";
                persist();
                paint();
                ctx.notify("已采纳训练最优参数：" + specSummary(params));
              }
              break;
            case "pin":
              if (result) {
                const label = specSummary(params);
                pinned = [{ label, params: { ...params }, metrics: result.metrics }, ...pinned.filter((x) => x.label !== label)].slice(0, 3);
                persist();
                paint();
                ctx.notify("已锁定至对比组（可在净值图叠看）");
              }
              break;
            case "clear-pins":
              pinned = [];
              persist();
              paint();
              break;
            case "toggle-sig":
              showSignals = !showSignals;
              paint();
              break;
            case "diagnose":
              runDiagnosis();
              break;
            case "close-diag":
              diagnosis = "";
              paint();
              break;
            case "code":
              if (params.kind === "rules") {
                U.download("Findex-策略规则.json",JSON.stringify({version:1,params,source},null,2),"application/json");
                ctx.notify("已导出交易规则"); break;
              }
              U.download("Findex-strategy.py", A.generateQuantCode(params, source), "text/x-python;charset=utf-8");
              ctx.notify("已导出 Python 策略复现脚本");
              break;
            case "export":
              if (result) {
                U.download(
                  "Findex-回测明细.csv",
                  "\uFEFF日期,策略净值,买入持有,仓位,日收益\n" +
                    result.curve.map((p) => [p.date, p.equity.toFixed(6), p.benchmark.toFixed(6), p.position.toFixed(3), p.ret.toFixed(6)].join(",")).join("\n"),
                  "text/csv;charset=utf-8"
                );
                ctx.notify("已导出回测明细 CSV");
              }
              break;
            case "upload":
              fileInput?.click();
              break;
            case "ai-map":
              if (pendingCsv) {
                const st = API.getStatus();
                if (!st.enabled) {
                  pendingCsv = chooseColumns(pendingCsv);
                  paint();
                  ctx.notify("已按内置金融词典识别日期与收盘价（接入 API 可启用大模型识别）");
                  break;
                }
                const profs = pendingCsv.data.columns.map((c) => FinData.buildColumnProfile(pendingCsv.data, c));
                API.recognizeSchemaAI(profs, { mode: "quant" })
                  .then((res) => {
                    if (res.roles.dateCol && pendingCsv.data.columns.includes(res.roles.dateCol)) pendingCsv.date = res.roles.dateCol;
                    if (res.roles.priceCol && pendingCsv.data.columns.includes(res.roles.priceCol)) pendingCsv.price = res.roles.priceCol;
                    paint();
                    ctx.notify(`AI 已识别字段：${pendingCsv.date} / ${pendingCsv.price}`);
                  })
                  .catch((err) => ctx.notify("AI 识别失败：" + err.message));
              }
              break;
            case "apply-csv":
              if (pendingCsv) {
                try {
                  allPrices = prices = A.pricesFromCSV(pendingCsv.data, pendingCsv.date, pendingCsv.price);
                  range = "all"; from = to = ""; provisionalDate = null;
                  ++marketVersion; marketBusy = false; clearPlan();
                  source = pendingCsv.name;
                  custom = true;
                  pendingCsv = null;
                  optimized = null;
                  computeBacktest();
                  persist();
                  paint();
                  ctx.notify("行情导入成功：" + source);
                } catch (e) {
                  error = e.message;
                  paint();
                }
              }
              break;
            case "cancel-csv":
              pendingCsv = null;
              paint();
              break;
          }
        };
      });
    }

    frame.querySelectorAll("[data-quant-mode]").forEach(b=>b.onclick=()=>setMode(b.dataset.quantMode));
    FinStocks.sync();
    paint();
    if (!custom) loadPrices();
    if (initialPrompt) propose(initialPrompt);
    const refreshTimer = setInterval(refreshLatest,60000);
  }

  function render(frame,ctx) {
    const initial=ctx.prompt || "";
    const single=ctx.dataset || (initial && /计算指标|画出|绘制|单标的/.test(initial)) || (!initial && read("quant-scope","portfolio")==="single");
    frame.innerHTML='<nav class="q-modes" aria-label="回测范围"><button type="button" data-scope="portfolio">组合回测</button><button type="button" data-scope="single">单标的指标与回测</button></nav><div data-quant-body></div>';
    const body=frame.querySelector("[data-quant-body]");
    function show(scope,prompt="") {
      const pane=document.createElement("div");body.replaceChildren(pane);
      for(const b of frame.querySelectorAll("[data-scope]")) b.setAttribute("aria-pressed",String(scope===b.dataset.scope));
      if(scope==="single") renderSingle(pane,ctx,text=>{write("quant-scope","portfolio");show("portfolio",text);});
      else {
        if(ctx.prompt) ctx.consumePrompt?.();
        const extra=document.getElementById("top-extra");if(extra)extra.textContent="";
        FinPortfolio.render(pane,ctx,prompt);
      }
    }
    for(const b of frame.querySelectorAll("[data-scope]")) b.onclick=()=>{write("quant-scope",b.dataset.scope);show(b.dataset.scope);};
    show(single?"single":"portfolio",initial);
  }
  globalThis.FinQuant = { render };
})();
