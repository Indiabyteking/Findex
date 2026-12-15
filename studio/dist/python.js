/* Python strategy editor, runtime isolation, and backtest results. */
(() => {
  "use strict";
  const U = FinUI;
  const {esc,icon,num,pct} = U;
  const files = new Map();
  const sample = `from jqdata import *

def initialize(context):
    g.window = 20

def handle_data(context, data):
    bars = attribute_history(context.security, g.window, '1d', ['close'])
    if len(bars) < g.window:
        return

    average = bars['close'].mean()
    price = data[context.security].close
    order_target_percent(context.security, 1.0 if price > average else 0.0)
    record(mean_close=average)
`;

  async function resource(name) {
    if (files.has(name)) return files.get(name);
    const task = (async () => {
      if (location.protocol === "file:" && document.readyState === "loading") {
        await new Promise(resolve => document.addEventListener("DOMContentLoaded",resolve,{once:true}));
      }
      const embedded = document.getElementById("findex-python-"+name);
      if (embedded) {
        const s = atob(embedded.textContent.trim());
        return Uint8Array.from(s, c => c.charCodeAt(0)).buffer;
      }
      const res = await fetch("python/"+name).catch(() => { throw Error("无法读取 Python 组件 " + name + "，请打开项目根目录的 Findex.html 或本机工作台。"); });
      if (!res.ok) throw Error("无法加载 Python 组件：" + name);
      return res.arrayBuffer();
    })();
    files.set(name,task);
    try { return await task; } catch (error) { files.delete(name); throw error; }
  }

  function runWorker(code,inputs,signal,onStage) {
    return new Promise((resolve,reject) => {
      const frame = document.createElement("iframe");
      frame.hidden = true;
      frame.setAttribute("sandbox","allow-scripts");
      const channel = new MessageChannel();
      let settled = false;
      function finish(error, value) {
        if (settled) return;
        settled=true; clearTimeout(timer); channel.port1.close(); frame.remove();
        signal.removeEventListener("abort",cancel);
        if (error) reject(error); else resolve(value);
      }
      const cancel = () => finish(new Error("已停止回测。"));
      const bars=inputs.instruments?.reduce((n,s)=>n+(s.packed?.length/6 || s.prices?.length || 0),0) || 0;
      const timer = setTimeout(()=>finish(new Error("回测已超时，可缩短样本或减少逐日重复计算。")),120000+(inputs.universe?Math.min(7200000,bars*0.5):0));
      signal.addEventListener("abort",cancel,{once:true});
      channel.port1.onmessage = ({data}) => {
        if (data.error) finish(Object.assign(new Error(data.error),{line:data.line}));
        else if (data.result) finish(null,data.result);
      };
      frame.onload = async () => {
        try {
          const [core,science,worker,engine] = await Promise.all(["core.gz","science.gz","worker.js","backtest.py"].map(resource));
          if (settled) return;
          const decoder = new TextDecoder();
          const archives = [core.slice(0),science.slice(0)];
          frame.contentWindow.postMessage({script:decoder.decode(worker),payload:{archives,engine:decoder.decode(engine),technical:FinTechnical.workerSource,code,inputs}},
            "*",[channel.port2,...archives,...(inputs.instruments || []).filter(s=>s.packed).map(s=>s.packed.buffer)]);
          onStage?.("正在运行 Python…");
        } catch(e) { finish(e); }
      };
      // An opaque origin and a no-network CSP keep user code away from the workbench's origin and API.
      frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; connect-src 'none'"><script>
        addEventListener('message',function boot(event){
          if(event.source!==parent || !event.ports[0])return;
          removeEventListener('message',boot);
          const port=event.ports[0];
          try {
            const url=URL.createObjectURL(new Blob([event.data.script],{type:'text/javascript'}));
            const w=new Worker(url);
            w.onmessage=e=>{port.postMessage(e.data);w.terminate();URL.revokeObjectURL(url)};
            w.onerror=e=>{port.postMessage({error:e.message || 'Python 线程未能启动'});w.terminate()};
            const payload=event.data.payload;
            w.postMessage(payload,[...payload.archives,...(payload.inputs.instruments || []).filter(s=>s.packed).map(s=>s.packed.buffer)]);
          } catch(e){port.postMessage({error:e.message})}
        });
      <\/script>`;
      if (signal.aborted) cancel(); else document.body.append(frame);
    });
  }

  function render(container,ctx,workspaceSource={}) {
    const currentWorkspace=typeof workspaceSource==="function" ? workspaceSource : ()=>workspaceSource;
    const workspace=currentWorkspace();
    const saved = U.read("python-strategy-v1", {});
    const draft = { code:typeof saved.code==="string" ? saved.code : sample, asset:saved.asset || workspace.asset || "csi300",
      months:[0,12,36,60,120,240].includes(saved.months) ? saved.months : 60, cash:saved.cash??100000, fee:saved.fee??5, slip:saved.slip??2,
      closed:saved.closed === true, from:saved.from||"", to:saved.to||"" };
    const inherited = workspace.prices?.length > 1;
    if (inherited && !saved.asset) draft.asset="__workspace__";
    if (!inherited && draft.asset==="__workspace__") draft.asset=workspace.asset || "csi300";
    if (draft.asset!=="__workspace__") draft.asset=FinMarket.resolve(draft.asset)?.id || workspace.asset || "csi300";
    let controller=null;
    const savedraft = () => U.write("python-strategy-v1",draft);
    container.innerHTML = `<div class="py-lab">
      <section class="panel py-editor">
        <div class="panel-head"><h3>${icon("code",16)} Python 策略</h3>
          <div class="row"><button class="btn small" data-py="import" type="button">打开 .py</button>
          <button class="btn small" data-py="download" type="button">保存 .py</button></div></div>
        <input type="file" hidden id="py-file" accept=".py,text/x-python,text/plain">
        <label for="py-code" class="sr-only">策略 Python 源码</label>
        <textarea id="py-code" class="py-code" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea>
        <details><summary>可用接口与成交口径</summary><p>单标的日线。handle_data 读取当日收盘价，委托在下一根日线收盘按滑点和佣金成交。按可分割份额模拟。A 股使用不复权价格，成交量单位为手，收益未计分红和送转。</p>
        <p><code>initialize</code>、<code>handle_data</code>、<code>run_daily(..., time='close')</code>、<code>attribute_history</code>、<code>order_target_percent</code>、<code>order_target_value</code>、<code>order_target</code>、<code>order_value</code>、<code>order</code>、<code>record</code>、<code>log.info</code>。支持 Python 标准库、NumPy 与 pandas。<code>indicator("macd", line="DIF")</code> 读取指标库的当日值。<code>attribute_history</code> 还可读取行情中实际提供的 open、high、low、volume。</p></details>
        <div class="py-settings">
          <div class="field"><label for="py-asset">行情标的</label><div class="row"><select id="py-asset"><option value="__workspace__">当前回测数据</option>
            ${FinStocks.resolve(draft.asset) ? `<option value="${draft.asset}" data-individual>${esc(FinMarket.label(FinStocks.resolve(draft.asset)))}</option>` : ""}
            ${FinMarket.assets.map(a=>`<option value="${esc(a.id)}">${esc(a.name)}</option>`).join("")}</select>
            <button class="btn small" type="button" data-py="stock">选个股</button></div></div>
          <label class="field">回测区间<select id="py-range">${[[12,"近 1 年"],[36,"近 3 年"],[60,"近 5 年"],[120,"近 10 年"],[240,"近 20 年"],[0,"自定义日期"]].map(([v,s])=>`<option value="${v}">${s}</option>`).join("")}</select></label>
          <label class="field">初始资金<input id="py-cash" type="number" min="1" step="any" value="${esc(draft.cash)}"></label>
          <label class="field">单边佣金（bp）<input id="py-fee" type="number" min="0" max="1000" step="any" value="${esc(draft.fee)}"></label>
          <label class="field">单边滑点（bp）<input id="py-slip" type="number" min="0" max="1000" step="any" value="${esc(draft.slip)}"></label>
        </div>
        <div id="py-dates" class="row"><label class="field">从<input type="date" id="py-from" value="${esc(draft.from)}"></label>
          <label class="field">至（留空取最新）<input type="date" id="py-to" value="${esc(draft.to)}"></label></div>
        <div class="row between"><label><input id="py-closed" type="checkbox" ${draft.closed ? "checked" : ""}> 仅已收盘日线</label>
          <div class="row"><button type="button" class="btn small" data-py="stop" hidden>停止</button>
          <button type="button" class="btn primary" data-py="run">${icon("play",14)}运行回测</button></div></div>
        <div id="py-status" role="status" aria-live="polite"></div>
      </section><section id="py-results" class="stack"></section></div>`;
    const sel=s=>container.querySelector(s), input=sel("#py-code"), status=sel("#py-status"), out=sel("#py-results");
    const runBtn=sel("[data-py=run]"), stopBtn=sel("[data-py=stop]");
    input.value=draft.code; sel("#py-asset").value=draft.asset; sel("#py-range").value=String(draft.months);
    const datesVisibility=()=>{sel("#py-dates").hidden=draft.months!==0;};
    datesVisibility();
    function readForm() {
      draft.asset=sel("#py-asset").value; draft.months=Number(sel("#py-range").value);
      draft.cash=Number(sel("#py-cash").value); draft.fee=Number(sel("#py-fee").value); draft.slip=Number(sel("#py-slip").value);
      draft.closed=sel("#py-closed").checked; draft.code=input.value;
      draft.from=sel("#py-from").value; draft.to=sel("#py-to").value;
      savedraft(); datesVisibility();
    }
    container.addEventListener("change",readForm);
    sel("[data-py=stock]").onclick=()=>FinStockPicker.open(stock=>{
      const select=sel("#py-asset");
      select.querySelector("[data-individual]")?.remove();
      const option=new Option(FinMarket.label(stock),stock.id);
      option.dataset.individual=""; select.add(option,1); select.value=stock.id; readForm();
    });
    input.oninput=()=>{draft.code=input.value;savedraft();};
    input.onkeydown=e=>{
      if (e.key==="Enter" && (e.ctrlKey||e.metaKey)) {e.preventDefault();runBtn.click();}
      if(e.key==="Tab"){e.preventDefault();input.setRangeText("    ",input.selectionStart,input.selectionEnd,"end");input.oninput();}
    };
    sel("[data-py=import]").onclick=()=>sel("#py-file").click();
    sel("#py-file").onchange=async e=>{ const f=e.target.files[0];if(!f)return;try{input.value=await f.text();input.oninput();}catch(err){status.textContent=err.message;}e.target.value="";};
    sel("[data-py=download]").onclick=()=>U.download("strategy.py",input.value,"text/x-python;charset=utf-8");
    stopBtn.onclick=()=>controller?.abort();
    const abortRemoved=new MutationObserver(()=>{
      if (!container.isConnected || !container.contains(input)) {controller?.abort();abortRemoved.disconnect();}
    });
    abortRemoved.observe(document.getElementById("app")||document.body,{subtree:true,childList:true});
    runBtn.onclick=async()=>{
      if (controller) return;
      readForm();
      const settings={...draft}, asset=FinMarket.resolve(settings.asset), workspace=currentWorkspace();
      controller=new AbortController();
      const signal=controller.signal;
      runBtn.disabled=true;stopBtn.hidden=false;out.replaceChildren();
      status.className="small-text";status.textContent="正在获取日线…";
      try {
        if(!settings.code.trim())throw Error("请填写策略代码。");
        if(!(settings.cash>0)||![settings.fee,settings.slip].every(v=>Number.isFinite(v)&&v>=0&&v<=1000))throw Error("请检查初始资金、佣金和滑点。");
        if(!settings.months && settings.from && settings.to && settings.from>settings.to)throw Error("起始日期晚于截止日期。");
        let prices,source,provisional,id;
        if(settings.asset==="__workspace__"){
          if (!workspace.prices?.length) throw Error("工作台日线尚未就绪，请选择个股或稍后重试。");
          prices=workspace.prices;source=workspace.source;provisional=workspace.provisionalDate;id=workspace.asset || "portfolio";
        } else {
          if(!asset)throw Error("请选择行情标的。");
          const months=settings.months || ([12,36,60,120,240].find(m=>settings.from && FinMarket.startDate(m)<=settings.from) || 240);
          const data=await FinMarket.get(asset.id,months,true);
          if(!data?.dates?.length)throw Error("未取得日线。请刷新行情后重试。");
          source=FinMarket.label(asset)+" · "+data.source+(data.stale?" · 上次同步":"");id=asset.id;provisional=data.provisionalDate;
          prices=data.candles || data.dates.map((date,i)=>({date,close:data.values[i]}));
        }
        if(signal.aborted)throw Error("已停止回测。");
        const end=settings.months ? prices.at(-1).date : (settings.to||prices.at(-1).date);
        const start=settings.months ? FinMarket.startDate(settings.months,end) : settings.from;
        prices=prices.filter(p=>(!start||p.date>=start) && p.date<=end && (!settings.closed||p.date!==provisional));
        if(prices.length<2)throw Error("所选区间不足两根日线。");
        const instrument=asset || FinMarket.resolve(id);
        const jqCodes={csi300:"000300.XSHG",sse:"000001.XSHG",szcomponent:"399001.XSHE",csi500:"000905.XSHG",chinext:"399006.XSHE"};
        status.textContent="正在启动 Python…";
        const r=await runWorker(settings.code,{asset:id,aliases:instrument?.aliases || [instrument?.code,jqCodes[id]].filter(Boolean),rawStock:instrument?.cat==="stock",prices,cash:settings.cash,feeBps:settings.fee,slippageBps:settings.slip},signal,m=>{status.textContent=m;});
        if(signal.aborted)return;
        status.textContent=source+" · "+prices[0].date+" — "+prices.at(-1).date+" · "+prices.length+" 日"+(prices.at(-1).date===provisional?" · 末日暂估":"");
        showResults(out,r);
        ctx.record?.("quant","Python 策略回测",source,"已完成",status.textContent+" · 累计收益 "+pct(r.metrics.totalReturn));
      } catch (e) {
        status.className="notice error";
        status.textContent=(e.line ? "strategy.py 第 "+e.line+" 行　" : "")+e.message;
      } finally {controller=null;runBtn.disabled=false;stopBtn.hidden=true;}
    };
  }

  function showResults(out,r,portfolio=false) {
    const m=r.metrics, labels=r.curve.map(v=>v[0]);
    const indexes=r.curve.map((_,i)=>i).filter(i=>i%Math.max(1,Math.ceil(r.curve.length/700))===0 || i===r.curve.length-1);
    const compact=field=>indexes.map(i=>r.curve[i][field]);
    const benchmark=r.benchmark || "买入持有";
    const plot=U.plot([{name:"策略",values:compact(1)},{name:benchmark,values:compact(2)}],indexes.map(i=>labels[i]),{h:185});
    const caption=id=>{const a=FinMarket.resolve(id);return a ? a.name+" "+a.code : id || "";};
    out.innerHTML=`<section class="panel"><div class="kpi-strip">${[
      ["累计收益",pct(m.totalReturn)],[benchmark,pct(m.benchmarkReturn)],["最大回撤",pct(m.maxDrawdown)],["成交笔数",r.trades.length],["累计佣金",num(m.totalFees,2)]
    ].map(([k,v])=>`<div class="kpi-box"><small>${k}</small><strong>${esc(v)}</strong></div>`).join("")}</div>
    <h3>净值</h3>${plot}</section>
    ${portfolio ? `<section class="panel stack"><div class="row between"><h3>期末持仓</h3><span>现金 ¥${num(r.cash,2)} · 总资产 ¥${num(m.finalValue,2)}</span></div><div class="table-scroll"><table class="results"><thead><tr><th>证券</th><th>数量</th><th>收盘价</th><th>市值</th><th>占比</th></tr></thead><tbody>${r.holdings.map(h=>`<tr><td>${esc(caption(h.security))}</td><td>${num(h.quantity,0)}</td><td>${num(h.price,3)}</td><td>${num(h.value,2)}</td><td>${pct(h.value/m.finalValue)}</td></tr>`).join("") || "<tr><td colspan='5'>全部为现金</td></tr>"}</tbody></table></div></section>` : ""}
    ${Object.entries(r.records).map(([name,points])=>{
      const sampled=points.filter((_,i)=>i%Math.max(1,Math.ceil(points.length/700))===0||i===points.length-1);
      return `<details class="panel"><summary>${esc(name)}</summary>${U.plot([{name,values:sampled.map(p=>p[1])}],sampled.map(p=>labels[p[0]]),{h:145})}</details>`;
    }).join("")}
    <details class="panel"><summary>成交明细（${r.trades.length}）</summary><div class="table-scroll"><table class="results"><thead>
    <tr><th>信号日</th><th>成交日</th><th>证券</th><th>方向</th><th>数量</th><th>成交价</th><th>佣金</th></tr></thead><tbody>
    ${r.trades.slice(-100).reverse().map(t=>`<tr><td>${esc(t.signal)}</td><td>${esc(t.date)}</td><td>${esc(caption(t.security))}</td><td>${t.quantity>0?"买入":"卖出"}</td><td>${num(Math.abs(t.quantity),portfolio?0:4)}</td><td>${num(t.price,4)}</td><td>${num(t.fee,2)}</td></tr>`).join("")}
    </tbody></table></div><button type="button" class="btn small" data-py-csv>导出全部成交</button></details>
    ${r.logs.length?`<details class="panel"><summary>运行日志</summary><pre class="py-log">${esc(r.logs.join("\n"))}</pre></details>`:""}`;
    out.querySelector("[data-py-csv]").onclick=()=>U.download("python-trades.csv","\uFEFF信号日,成交日,证券,数量,成交价,佣金\n"+r.trades.map(t=>[t.signal,t.date,t.security,t.quantity,t.price,t.fee].join(",")).join("\n"),"text/csv;charset=utf-8");
  }
  globalThis.FinPython=Object.freeze({render,runWorker,showResults});
})();
