(() => {
  "use strict";
  const defaults={pool:["sz000001","sh511010"],weights:[50,50],months:60,from:"",to:"",closed:true,
    cash:100000,fee:5,slip:2,style:"fixed",pace:20,window:20,defense:"sh511010",mode:"agent",request:"",code:""};
  const styles={fixed:"按目标权重调仓",trend:"跌破均线转入防守资产",rotate:"相对强势轮动"};
  const modes={agent:"AI 策略",python:"Python 回测",guided:"新手引导"};
  const example=[
    "from jqdata import *","","def initialize(ctx):","    g.step = 0","","def handle_data(ctx, data):",
    "    g.step += 1","    if (g.step - 1) % 20 != 0:","        return",
    "    for security in ctx.securities:","        order_target_percent(security, 1 / len(ctx.securities))"
  ].join("\n");
  const jq=a=>a.ticker+"."+({SH:"XSHG",SZ:"XSHE",BJ:"XBSE"}[a.exchange]);
  const asset=id=>FinStocks.resolve(id);
  const display=id=>{const a=asset(id);return a ? a.name+" · "+a.code : String(id);};
  const asOf=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Shanghai"}).format(Date.now());
  const pageSize=32;
  const rangeLabel=key=>FinStocks.ranges.find(r=>r[0]===key)?.[1] || "自选范围";
  const poolSummary=ids=>ids.length>pageSize ? ids.length.toLocaleString()+" 只证券" : ids.map(display).join(" / ");

  function validateSettings(s) {
    if(!s.pool.length || s.pool.some(id=>!asset(id)) || new Set(s.pool).size!==s.pool.length) throw Error("请在证券池中选择不同的股票或 ETF。");
    if(!(Number.isFinite(s.cash) && s.cash>0) || ![s.fee,s.slip].every(x=>Number.isFinite(x)&&x>=0&&x<=1000)) throw Error("请核对本金、佣金和滑点。");
    if(!s.months && (!s.from || s.from>(s.to||asOf()) || s.from>asOf() || s.to>asOf())) throw Error("请核对起止日期，截至日可留空。");
  }

  function guided(s) {
    validateSettings(s);
    if(!Object.hasOwn(styles,s.style) || !Number.isInteger(s.pace) || s.pace<1 || !Number.isInteger(s.window) || s.window<2) throw Error("请核对调仓频率和观察窗口。");
    if(!s.weights.every(v=>Number.isFinite(v)&&v>=0&&v<=100) || s.weights.length!==s.pool.length ||
       s.weights.reduce((a,b)=>a+b,0)>100.00001 || !s.weights.some(v=>v>0)) throw Error("各项权重需在 0–100% 之间，且合计大于 0、不超过 100%。");
    if(s.style!=="fixed" && s.defense && (!s.pool.includes(s.defense) || !s.pool.some(id=>id!==s.defense))) throw Error("请加入风险资产，或将防守配置切换为现金。");
    const broad=Boolean(s.rangeKey || s.pool.length>pageSize);
    const dynamic=broad && s.weights.every(v=>Math.abs(v-100/s.pool.length)<1e-8);
    const weights=dynamic ? null : Object.fromEntries(s.pool.map((id,i)=>[jq(asset(id)),s.weights[i]/100]));
    const defense=s.defense ? jq(asset(s.defense)) : "";
    const lines=["from jqdata import *","","def initialize(ctx):","    g.step = 0",...(dynamic?[]:["    g.weights = "+JSON.stringify(weights)]),"",
      "def handle_data(ctx, data):","    g.step += 1","    if (g.step - 1) % "+s.pace+" != 0 or not ctx.securities:","        return",dynamic?"    targets = dict.fromkeys(ctx.securities, 1 / len(ctx.securities))":broad?"    targets = {s:g.weights[s] for s in ctx.securities}":"    targets = g.weights.copy()"];
    if(s.style!=="fixed") {
      lines.push("    reserve = "+JSON.stringify(defense),"    scores = {}","    for s in targets:","        if s == reserve:","            continue",
        "        history = attribute_history(s, "+s.window+", fields=['close'], df=False)['close']",
        "        if s not in data or data[s].paused or len(history) < "+s.window+":",...(broad?["            targets[s] = 0.0","            continue"]:["            return"]));
      if(broad) lines.splice(lines.indexOf("    scores = {}"),0,"    if reserve not in targets: reserve = ''","    risk_budget = sum(w for s,w in targets.items() if s != reserve)");
      if(s.style==="trend") lines.push("        if history[-1] < sum(history) / len(history):","            if reserve:","                targets[reserve] += targets[s]","            targets[s] = 0.0");
      else lines.push("        scores[s] = history[-1] / history[0] - 1.0","    winner = max(scores, key=scores.get) if scores else None",
        broad?"    risk = risk_budget":"    risk = sum(w for s,w in g.weights.items() if s != reserve)","    for s in scores:","        targets[s] = risk if s == winner and scores[s] > 0 else 0.0",
        "    if reserve and (winner is None or scores[winner] <= 0):","        targets[reserve] += risk");
    }
    lines.push("    for s, weight in targets.items():","        order_target_percent(s, weight)");
    const detail=s.pool.length>pageSize ? poolSummary(s.pool)+(dynamic?"，可交易证券等权":"，按所设权重") : s.pool.map((id,i)=>display(id)+" "+Number(s.weights[i].toFixed(4))+"%").join("，");
    const logic=s.style==="fixed" ? "" : "；观察 "+s.window+" 日，防守配置为"+(s.defense?display(s.defense):"现金");
    return {ids:s.pool.slice(),rangeKey:s.rangeKey,code:lines.join("\n"),description:styles[s.style]+"，每 "+s.pace+" 个组合交易日检查。基础权重为 "+detail+logic+"。",source:"偏好规则"};
  }

  function packBars(rows) {
    const values=new Float64Array(rows.length*6);
    rows.forEach((b,i)=>values.set([Date.parse(b.date)/86400000,b.close,b.open??NaN,b.high??NaN,b.low??NaN,b.volume??NaN],i*6));
    return values;
  }
  async function loadInputs(s,signal,progress=()=>{}) {
    validateSettings(s);
    const months=s.months || ([1,3,6,12,36,60,120,240].find(m=>FinMarket.startDate(m)<=s.from) || 240);
    const today=asOf(),end=s.months?today:s.to||today;
    const since=s.months?FinMarket.startDate(s.months,today):s.from;
    const bulk=Boolean(s.rangeKey || s.pool.length>pageSize);
    const list=[],sources=[],skipped=[];
    let next=0,done=0;
    async function readNext(){
      while(next<s.pool.length){
        const i=next++,id=s.pool[i],a=asset(id);
        signal.throwIfAborted();
        let data;
        try {data=await FinMarket.get(id,months,!bulk);}catch(e){if(!bulk || signal.aborted)throw e;}
        signal.throwIfAborted();
        const prices=(data?.candles || []).filter(b=>b.date>=since && b.date<=end && (!s.closed || b.date!==data.provisionalDate));
        if(prices.length<2){
          const reason=display(id)+(data?" · 区间内少于两根可用日线":" · 行情源未返回数据");
          if(!bulk)throw Error(reason);
          skipped.push(reason);
        }else{
          list[i]={asset:jq(a),aliases:[a.id,...a.aliases],rawStock:true,...(bulk?{packed:packBars(prices)}:{prices})};
          sources[i]=a.name+" "+prices[0].date+" — "+prices.at(-1).date+" · "+data.source+(data.stale?" · 上次同步":"")+(prices.at(-1).date===data.provisionalDate?" · 末日暂估":"");
        }
        done++;if(done%8===0 || done===s.pool.length)progress("已获取 "+done+" / "+s.pool.length+" 只 · 缺少日线 "+skipped.length+" 只");
      }
    }
    await Promise.all(Array.from({length:Math.min(bulk?8:4,s.pool.length)},readNext));
    const instruments=list.filter(Boolean);
    if(!instruments.length) throw Error("所选区间没有可回测的证券，行情不足或暂时不可用。");
    return {inputs:{instruments,universe:bulk,cash:s.cash,feeBps:s.fee,slippageBps:s.slip},sources:[...sources.filter(Boolean),...skipped],skipped:skipped.length};
  }

  function candidates(text,pool) {
    const refs=FinStocks.references(text);
    if(refs.unknown.length) throw Error("未识别证券代码 "+refs.unknown.join("、")+"，请在证券池中核对。");
    const ids=new Set(pool);
    refs.stocks.forEach(a=>{if(a.cat==="stock" || a.cat==="etf") ids.add(a.id);});
    for(const [word,id] of [["国债ETF","sh511010"],["十年国债","sh511260"],["30年国债","sh511130"],["黄金ETF","sh518880"],["沪深300ETF","sh510300"],["纳指ETF","sh513100"]])
      if(text.toUpperCase().replace(/\s+/g,"").includes(word) && asset(id)) ids.add(id);
    return [...ids];
  }
  async function aiPlan(s,previous,signal) {
    const requestedRange=FinStocks.ranges.find(([k,label])=>s.request.replace(/\s+/g,"").toUpperCase().includes(label.replace(/\s+/g,"").toUpperCase()) && /全部|所有|全市场/.test(s.request))?.[0] ||
      (/全部沪深\s*A股|沪深(?:两市)?全部\s*A股|所有沪深\s*A股/i.test(s.request)?"hs":null);
    if(requestedRange)s={...s,pool:FinStocks.universe(requestedRange),rangeKey:requestedRange};
    const ids=candidates(s.request,s.pool);
    const broad=s.pool.length>pageSize;
    await FinAPI.ready;
    if(!FinAPI.getStatus().enabled) {
      const local=localAllocation(requestedRange?{...s,request:s.request.replace(/(?:沪深\s*A\s*股全部|全部沪深\s*A股|沪深(?:两市)?全部\s*A股|所有沪深\s*A股)/ig,"当前证券池")}:s,ids);
      if(local) return local;
      throw Error("自由指令需要连接 AI。新手引导可离线生成组合策略。");
    }
    const symbols=(broad?candidates(s.request,[]):ids).map(id=>{const a=asset(id);return {id,name:a.name,code:jq(a)};});
    const system="你是中文量化策略研究员。把指令写成可执行、可审查的人民币现货组合 Python，返回 JSON {ids:[行情id],description:中文买卖规则（写明币种、资产、窗口、比例、调仓条件）,code:纯Python源码}。有实质歧义或不支持的需求返回 {question:具体澄清问题}。仅从提供的证券选用实际需要的标的，可同时持有多只。不要替换用户点名的证券或套用示例权重。给出的期限或成本须与回测设置一致，有冲突时要求用户调整界面。只允许聚宽风格 initialize(ctx),handle_data(ctx,data)，ctx.securities，ctx.current_dt，ctx.portfolio.cash/total_value/positions，data[代码].close、paused，attribute_history(代码,count,fields=['close'],df=False)['close']，order_target_percent(代码,0到1)，order_target_value、order_value、order、record，indicator('macd',line='DIF',security=代码)。代码用证券的完整聚宽代码，from jqdata import *，不用文件、网络、jqdata其他接口。持仓变化使用下一可交易日收盘价，先卖后买。";
    const prompt={当前证券池:broad?{范围:rangeLabel(s.rangeKey),证券数:s.pool.length,返回规则:"整池策略和动态选股返回 ids:[\"@pool\"]。在 handle_data 内遍历 ctx.securities，按当日历史筛选。单独点名的交易可返回列出的具体代码。"}:s.pool,候选证券:symbols,本金:s.cash,单边佣金bp:s.fee,滑点bp:s.slip,
      区间:s.months ? "近"+s.months+"个月":[s.from,s.to||asOf()],原方案:previous?{描述:previous.description,代码:previous.code}:null,指令:s.request};
    const ans=await FinAPI.chat([{role:"user",content:JSON.stringify(prompt)}],{domain:"quant",system,stream:false,json:true,signal,temperature:0.1,maxTokens:4200});
    const out=FinAPI.parseLooseJSON(ans.text);
    if(out.question) throw Error(String(out.question));
    if(broad && Array.isArray(out.ids) && out.ids.includes("@pool")) {
      const extra=out.ids.filter(id=>id!=="@pool");
      if(extra.some(id=>!ids.includes(id))) throw Error("模型给出的证券代码不在候选范围。");
      out.ids=[...new Set([...s.pool,...extra])];
    }
    if(!Array.isArray(out.ids) || !out.ids.length || !out.ids.every(id=>ids.includes(id)) ||
       new Set(out.ids).size!==out.ids.length || typeof out.code!=="string" || !out.code.trim() || !out.description) throw Error("模型返回的组合方案不完整，请核对证券代码后重试。");
    return {ids:out.ids,rangeKey:out.ids.length===s.pool.length?s.rangeKey:"",description:String(out.description),code:out.code,source:ans.model||"AI"};
  }
  function localAllocation(s,ids) {
    // Recognize only explicit fixed weights. An unparsed condition must never disappear from a proposal.
    let text=s.request.trim().toUpperCase().replace(/[（）()]/g," ");
    const mentions=[];
    const symbols=ids.map(id=>{
      const a=asset(id), names=[a.name,a.code,jq(a),a.id,a.ticker];
      if(id==="sh511010") names.push("国债ETF");
      if(id==="sh518880") names.push("黄金ETF");
      return {id,names:names.map(n=>n.toUpperCase()).sort((a,b)=>b.length-a.length)};
    });
    for(const {id,names} of symbols) {
      const index=Math.min(...names.map(n=>text.indexOf(n)).filter(i=>i>=0));
      if(Number.isFinite(index)) mentions.push({id,index});
    }
    const selected=mentions.length ? mentions.sort((a,b)=>a.index-b.index).map(m=>m.id) : s.pool;
    for(const {names} of symbols) for(const n of names) text=text.replaceAll(n," ");
    const paceMatch=/每\s*(\d+)\s*(?:个)?\s*(?:交易日|日|天)/.exec(text);
    const pace=paceMatch?Number(paceMatch[1]):20;
    if(paceMatch) text=text.replace(paceMatch[0],"");
    const equal=text.includes("等权"),weights=[...text.matchAll(/(\d+(?:\.\d+)?)\s*[%％]/g)].map(m=>Number(m[1]));
    if(!selected.length || (equal?weights.length>0:weights.length!==selected.length)) return null;
    text=text.replace(/\d+(?:\.\d+)?\s*[%％]/g,"").replace(/等权|分别|股票|资金|证券池|持仓|权重|组合|配置|调仓|再平衡|买入|目标|固定|定期|当前|所选|回测|分配|请|按|将|与|和|及|给|把|用|为|各|，|。|、|,|；|：|:|\s/g,"");
    if(text) return null;
    return {...guided({...s,pool:selected,weights:equal?equalWeights(selected.length):weights,style:"fixed",pace}),source:"本地固定权重规则"};
  }
  function equalWeights(n) {
    if(!n) return [];
    return Array(n).fill(100/n);
  }

  function render(container,ctx,initialPrompt="") {
    const U=FinUI,{esc}=U, saved=U.read("quant-portfolio-v1",{});
    const s={...defaults,...saved};
    s.pool=(Array.isArray(s.pool)?s.pool:defaults.pool).filter(id=>asset(id));
    if(!Array.isArray(s.weights) || s.weights.length!==s.pool.length) s.weights=equalWeights(s.pool.length);
    if(!s.pool.includes(s.defense)) s.defense="";
    if(!Object.hasOwn(modes,s.mode)) s.mode="agent";
    if(initialPrompt) {s.request=initialPrompt;s.mode="agent";}
    let memberPage=0,memberQuery="",addRange=false;
    let step=0,plan=null,previous=null,controller=null,version=0,working=false,feedback="",result=null,resultSources=[];
    const persist=()=>U.write("quant-portfolio-v1",s);
    const sel=q=>container.querySelector(q);
    const opts=(list,value)=>list.map(([k,v])=>'<option value="'+esc(k)+'" '+(String(k)===String(value)?"selected":"")+'>'+esc(v)+'</option>').join("");
    const button=(action,label,primary=false)=>'<button type="button" class="btn small '+(primary?"primary":"")+'" data-port="'+action+'">'+label+'</button>';
    function clear(keepPrevious=false) {
      ++version;controller?.abort();controller=null;working=false;plan=null;result=null;feedback="";
      if(!keepPrevious) previous=null;
    }
    const textField=(key,label,type="number",attrs="")=>'<label class="field">'+label+'<input data-pf="'+key+'" type="'+type+'" value="'+esc(s[key])+'" '+attrs+'></label>';
    function settings() {
      return '<details class="panel" data-settings><summary>资金与回测区间 · ¥'+U.num(s.cash,0)+' · '+(s.months?'近 '+s.months+' 个月':esc(s.from)+' — '+esc(s.to||"最新"))+'</summary><div class="formgrid">'+
        textField("cash","本金（元）","number",'min="1"')+textField("fee","单边佣金（bp）","number",'min="0" step="any"')+textField("slip","滑点（bp）","number",'min="0" step="any"')+
        '<label class="field">区间<select data-pf="months">'+opts([[1,"近 1 个月"],[3,"近 3 个月"],[12,"近 1 年"],[36,"近 3 年"],[60,"近 5 年"],[120,"近 10 年"],[240,"近 20 年"],[0,"自定义日期"]],s.months)+'</select></label>'+
        (!s.months?textField("from","起始日","date")+textField("to","截至日（留空取最新）","date"):"")+
        '<label><input data-pf="closed" type="checkbox" '+(s.closed?'checked':'')+'> 仅已收盘日线</label></div></details>';
    }
    function poolHtml() {
      const {items,count,pages}=members();
      const shortcuts=FinStocks.ranges.map(([key,label])=>'<button type="button" class="btn small" data-range-key="'+key+'" aria-pressed="'+(s.rangeKey===key)+'">'+esc(label)+'</button>').join("");
      return '<section class="panel stack"><div class="row between"><h3>证券池 · '+(s.rangeKey?esc(rangeLabel(s.rangeKey))+' · ':'')+s.pool.length.toLocaleString()+' 只</h3>'+button("add","添加股票 / ETF")+'</div><div class="row">'+shortcuts+'</div><label class="small-text"><input type="checkbox" data-range-add '+(addRange?'checked':'')+'> 将快捷范围追加到当前池（默认替换并均分权重） · 名录含历史证券</label>'+
        (s.pool.length>pageSize?'<div class="row"><input type="search" data-member-search placeholder="查找池内证券" aria-label="查找池内证券" value="'+esc(memberQuery)+'">'+button("prev-page","上一页")+ '<span>'+ (memberPage+1)+' / '+pages+' 页 · '+count.toLocaleString()+' 只</span>'+button("next-page","下一页")+'</div>':'')+
        '<div class="row port-pool">'+items.map(id=>'<div class="port-chip"><strong>'+esc(asset(id).name)+'</strong><small>'+asset(id).code+'</small><button type="button" aria-label="移除'+esc(asset(id).name)+'" data-remove="'+id+'">×</button></div>').join("")+'</div></section>';
    }
    function members() {
      const q=memberQuery.trim().toLowerCase();
      const ids=q?s.pool.filter(id=>{const a=asset(id);return [a.name,a.code,a.pinyin,id,...a.aliases].some(v=>v.toLowerCase().includes(q));}):s.pool;
      const pages=Math.max(1,Math.ceil(ids.length/pageSize));memberPage=Math.max(0,Math.min(memberPage,pages-1));
      return {items:ids.slice(memberPage*pageSize,(memberPage+1)*pageSize),count:ids.length,pages};
    }
    function guide() {
      const tabs=["选择证券","配置权重","调仓规则"];
      const nav='<div class="row">'+tabs.map((t,i)=>'<button class="btn small '+(i===step?'primary':'')+'" type="button" data-step="'+i+'">'+(i+1)+' '+t+'</button>').join("")+'</div>';
      let body="";
      if(step===0) body='<p>从上方证券池添加股票或 ETF，组合共用一个现金账户。</p>'+button("next","下一步",true);
      if(step===1) body='<div class="formgrid">'+members().items.map(id=>{const i=s.pool.indexOf(id);return '<label class="field">'+esc(asset(id).name)+'（%）<input data-weight="'+i+'" type="number" min="0" max="100" step="any" value="'+Number(s.weights[i].toFixed(6))+'"></label>';}).join("")+'</div><div class="row">'+button("equal","全池均分权重")+button("next","下一步",true)+'</div>';
      if(step===2) body='<div class="formgrid"><label class="field">配置方法<select data-pf="style">'+opts(Object.entries(styles),s.style)+'</select></label><label class="field">多久检查一次<select data-pf="pace">'+opts([[1,"每日"],[5,"每 5 个交易日"],[20,"每 20 个交易日"],[60,"每 60 个交易日"]],s.pace)+'</select></label>'+
        (s.style==="fixed"?"":'<label class="field">观察窗口<select data-pf="window">'+opts([[5,"5 日"],[20,"20 日"],[60,"60 日"],[120,"120 日"]],s.window)+'</select></label>'+(s.pool.length>pageSize?'<div>防守资产 · '+esc(s.defense?display(s.defense):"现金")+' '+button("pick-defense","从池内选择")+button("cash-defense","使用现金")+'</div>':'<label class="field">防守资产<select data-pf="defense">'+opts([["","现金"],...s.pool.map(id=>[id,display(id)])],s.defense)+'</select></label>'))+
        '</div>'+button("guide-plan","生成组合方案",true);
      return '<section class="panel stack">'+nav+body+'</section>';
    }
    function paint() {
      const settingsOpen=sel("[data-settings]")?.open;
      container.innerHTML='<div class="q-root port-root"><nav class="q-modes" aria-label="组合策略制作方式">'+Object.entries(modes).map(([k,v])=>'<button type="button" data-pmode-key="'+k+'" aria-pressed="'+(k===s.mode)+'">'+v+'</button>').join("")+'</nav>'+poolHtml()+settings()+
        (s.mode==="guided"?guide():s.mode==="python"?'<section class="panel stack"><div class="row between"><h3>组合 Python 策略</h3><div class="row">'+button("example","载入等权示例")+button("open-py","打开 .py")+button("save-py","保存 .py")+'</div></div><input type="file" accept=".py" hidden data-py-file><textarea class="py-code" data-pf="code" aria-label="组合 Python 源码" spellcheck="false"></textarea>'+button("run","运行回测",true)+'</section>':
        '<section class="panel stack"><label class="field">组合策略指令<textarea data-pf="request" rows="2" placeholder="例如：平安银行高于 20 日均线时持仓 60%，其余资金买国债 ETF；跌破均线后全部转到国债 ETF。"></textarea></label><div class="row">'+button("ai",previous?"修改方案":"生成方案",true)+'</div></section>')+
        (plan && s.mode!=="python"?'<section class="panel stack" data-port-plan><h3>待确认方案</h3><p>'+esc(plan.description)+'</p><div>'+esc(poolSummary(plan.ids))+'</div><details><summary>查看 Python 规则 · '+esc(plan.source)+'</summary><pre class="py-log">'+esc(plan.code)+'</pre></details><div class="row">'+button("confirm","确认回测",true)+button("edit","在 Python 中修改")+'</div></section>':"")+
        '<div role="status" aria-live="polite" data-port-status>'+esc(feedback)+'</div>'+
        (working?button("cancel","停止"):"")+'<div class="stack" data-port-result></div>'+
        '<details class="panel"><summary>组合成交与收益口径</summary><p>人民币现货模拟账户。按整股或整份成交，收盘发出指令，下一根可交易日线收盘撮合。先卖后买，资金不足时按比例缩减买单。缺少日线或零成交量时挂单等待，休市期间按最近价格估值。</p><p>自选小组合使用共同覆盖区间。快捷范围和超过 32 只的证券池按各券实际日线逐日纳入；缺行情的证券单列。缺少后续报价的持仓按最后可见收盘价估值。股票和 ETF 均取不复权日线；收益仅计价格变动、设定的佣金和滑点。交易所最小申报量、涨跌停、税费、现金分红和份额调整未建模。</p></details></div>';
      if(settingsOpen) sel("[data-settings]").open=true;
      if(sel('[data-pf="request"]')) sel('[data-pf="request"]').value=s.request;
      if(sel('[data-pf="code"]')) sel('[data-pf="code"]').value=s.code;
      if(working) for(const b of container.querySelectorAll("button,input,textarea,select")) if(b.dataset.port!=="cancel") b.disabled=true;
      if(result){
        const out=sel("[data-port-result]");FinPython.showResults(out,result,true);
        const details=document.createElement("details"),title=document.createElement("summary");
        title.textContent="逐标的日线来源";details.className="panel";details.append(title);
        const report=document.createElement("pre");report.className="py-log";report.textContent=resultSources.join("\n");details.append(report);out.append(details);
      }
    }
    function adjustPool(ids,rangeKey="") {
      memberPage=0;memberQuery="";s.rangeKey=rangeKey;s.pool=ids;s.weights=equalWeights(ids.length);
      if(!ids.includes(s.defense)) s.defense="";
      clear();persist();paint();
    }
    async function propose() {
      if(!s.request.trim()) throw Error("请输入组合策略指令。");
      const v=++version;controller=new AbortController();working=true;feedback="正在解析组合规则…";result=null;plan=null;paint();
      try {
        const p=await aiPlan(s,previous,controller.signal);
        if(version!==v||!container.isConnected) return;
        plan=previous=p;feedback="";
      } catch(e){if(version===v) feedback=e.message;}
      finally {if(version===v){working=false;controller=null;paint();}}
    }
    async function simulate() {
      const code=s.mode==="python"?s.code:plan?.code;
      if(!code?.trim()) throw Error("请先填写 Python 代码或生成组合方案。");
      const cfg={...s,pool:(s.mode==="python"?s.pool:plan.ids).slice(),rangeKey:s.mode==="python"?s.rangeKey:plan.rangeKey};
      validateSettings(cfg);
      const v=++version;controller=new AbortController();const signal=controller.signal;
      working=true;result=null;feedback="正在读取组合日线…";paint();
      try {
        const showProgress=msg=>{if(v===version && sel("[data-port-status]"))sel("[data-port-status]").textContent=msg;};
        const {inputs,sources,skipped}=await loadInputs(cfg,signal,showProgress);
        signal.throwIfAborted();
        const r=await FinPython.runWorker(code,inputs,signal,msg=>{if(v===version && sel("[data-port-status]")) sel("[data-port-status]").textContent=msg;});
        if(v!==version || !container.isConnected) return;
        result=r;resultSources=sources;feedback="实际回测 "+r.curve[0][0]+" — "+r.curve.at(-1)[0]+" · "+r.curve.length+" 个交易日"+(inputs.universe?" · 日线覆盖 "+inputs.instruments.length+" / "+cfg.pool.length+" 只，未纳入 "+skipped+" 只":"");
        if(s.mode!=="python"){
          if(s.pool.join(",")!==cfg.pool.join(",")){s.pool=cfg.pool;s.rangeKey=cfg.rangeKey || "";s.weights=equalWeights(s.pool.length);}
          if(!s.pool.includes(s.defense)) s.defense="";
          plan=null;
        }
        ctx.record?.("quant","组合回测",poolSummary(cfg.pool),"已完成",feedback+" · "+r.trades.length+" 笔成交");
        persist();
      } catch(e){if(v===version) feedback=(e.line?"strategy.py 第 "+e.line+" 行 · ":"")+e.message;}
      finally{if(v===version){working=false;controller=null;paint();}}
    }
    container.oninput=e=>{
      if(e.target.hasAttribute("data-member-search")){memberQuery=e.target.value;memberPage=0;paint();sel("[data-member-search]")?.focus();return;}
      const key=e.target.dataset.pf;
      if(key==="code" || key==="request"){
        s[key]=e.target.value;const stale=plan || result;
        plan=null;result=null;feedback="";persist();
        if(stale){sel("[data-port-plan]")?.remove();sel("[data-port-result]")?.replaceChildren();sel("[data-port-status]").textContent="";}
      }
    };
    container.onchange=async e=>{
      const el=e.target,key=el.dataset.pf;
      if(el.hasAttribute("data-range-add")){addRange=el.checked;return;}
      if(el.hasAttribute("data-py-file") && el.files?.[0]){
        clear();s.code=await el.files[0].text();persist();paint();return;
      }
      if(key && !["code","request"].includes(key)){
        s[key]=key==="closed"?el.checked:["cash","fee","slip","months","pace","window"].includes(key)?Number(el.value):el.value;
      } else if(el.dataset.weight!==undefined) s.weights[Number(el.dataset.weight)]=Number(el.value);
      else return;
      clear();persist();paint();
    };
    container.onclick=async e=>{
      const b=e.target.closest("button");if(!b) return;
      try {
        if(b.dataset.rangeKey){const key=b.dataset.rangeKey,ids=FinStocks.universe(key);adjustPool(addRange?[...new Set([...s.pool,...ids])]:ids,addRange?"":key);return;}
        if(b.dataset.pmodeKey){clear();s.mode=b.dataset.pmodeKey;persist();paint();return;}
        if(b.dataset.step!==undefined){clear();step=Number(b.dataset.step);paint();return;}
        if(b.dataset.remove){adjustPool(s.pool.filter(id=>id!==b.dataset.remove));return;}
        switch(b.dataset.port){
          case "prev-page":memberPage--;paint();break;
          case "next-page":memberPage++;paint();break;
          case "add":FinStockPicker.open(a=>{if(!s.pool.includes(a.id))adjustPool([...s.pool,a.id]);});break;
          case "pick-defense":FinStockPicker.open(a=>{s.defense=a.id;clear();persist();paint();},new Set(s.pool));break;
          case "cash-defense":s.defense="";clear();persist();paint();break;
          case "next":validateSettings(s);step=Math.min(step+1,2);paint();break;
          case "equal":s.weights=equalWeights(s.pool.length);clear();persist();paint();break;
          case "guide-plan":plan=guided(s);feedback="";result=null;paint();break;
          case "example":s.code=example;clear();persist();paint();break;
          case "open-py":sel("[data-py-file]").click();break;
          case "save-py":U.download("portfolio.py",s.code,"text/x-python;charset=utf-8");break;
          case "edit":s.code=plan.code;s.pool=plan.ids.slice();s.rangeKey=plan.rangeKey || "";s.weights=equalWeights(s.pool.length);if(!s.pool.includes(s.defense))s.defense="";s.mode="python";clear();persist();paint();break;
          case "ai":await propose();break;
          case "run":case "confirm":await simulate();break;
          case "cancel":clear(true);feedback="已停止";paint();break;
        }
      }catch(err){feedback=err.message;paint();}
    };
    if(!s.code) s.code=example;
    const removal=new MutationObserver(()=>{if(!container.isConnected){clear();removal.disconnect();}});
    removal.observe(document.getElementById("app")||document.body,{subtree:true,childList:true});
    FinStocks.sync();paint();
    if(initialPrompt) propose();
  }
  globalThis.FinPortfolio=Object.freeze({render,guided,loadInputs,candidates,localAllocation});
})();
