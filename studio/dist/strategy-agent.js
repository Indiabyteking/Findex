/* Validated trading rules shared by strategy proposals, guided research and backtests. */
(() => {
  "use strict";
  const ops = {gt:"高于",gte:"不低于",lt:"低于",lte:"不高于",crossAbove:"上穿",crossBelow:"下穿"};
  const fields = [["entry","买入"],["exit","平多"],["shortEntry","做空"],["shortExit","平空"]];

  function inspect(rule, depth = 0) {
    if (!rule || typeof rule !== "object" || depth > 3) throw Error("请简化条件层数或补全交易规则。");
    if (rule.op === "all" || rule.op === "any") {
      if (!Array.isArray(rule.items) || rule.items.length < 2 || rule.items.length > 4) throw Error("组合条件需要 2 至 4 个子条件。");
      const terms = rule.items.map(item => inspect(item,depth+1));
      return "(" + terms.join(rule.op === "all" ? " 且 " : " 或 ") + ")";
    }
    if (!Object.hasOwn(ops,rule.op)) throw Error("未知的比较条件：" + String(rule.op));
    if (Object.hasOwn(rule,"items")) throw Error("比较条件使用 a 和 b，组合条件使用 all 或 any。");
    return FinIndicators.describe(rule.a) + " " + ops[rule.op] + " " + FinIndicators.describe(rule.b);
  }

  function validate(rules) {
    if (!rules || typeof rules !== "object" || typeof rules.name !== "string" ||
        !rules.name.trim() || rules.name.length > 80 || !rules.entry || !rules.exit) {
      throw Error("策略需要名称、买入条件和退出条件。");
    }
    if (Boolean(rules.shortEntry) !== Boolean(rules.shortExit)) throw Error("做空和平空条件必须同时提供。");
    if (JSON.stringify(rules).length > 12000) throw Error("规则过长，请减少重复条件。");
    for (const [key] of fields) if (rules[key]) inspect(rules[key]);
    return rules;
  }

  function describe(rules) {
    return fields.filter(([key]) => rules[key]).map(([key,label]) => label + "　" + inspect(rules[key]));
  }

  function expressionBars(e) {
    if (typeof e !== "object") return 1;
    if(e.op==="ta")return FinTechnical.bars(e);
    if (Object.hasOwn(e,"x")) {
      return expressionBars(e.x) + e.n - (["lag","rsi","roc"].includes(e.op) ? 0 : 1);
    }
    return Math.max(expressionBars(e.a),expressionBars(e.b));
  }

  function conditionBars(r) {
    if (r.op === "all" || r.op === "any") return Math.max(...r.items.map(conditionBars));
    return Math.max(expressionBars(r.a),expressionBars(r.b)) + (r.op.startsWith("cross") ? 1 : 0);
  }

  function requiredBars(rules) {
    return Math.max(...fields.filter(([k]) => rules[k]).map(([k])=>conditionBars(rules[k])));
  }

  function compile(rules, prices) {
    validate(rules);
    const series = new Map();
    function values(expr) {
      const key = JSON.stringify(expr);
      if (!series.has(key)) series.set(key,FinIndicators.calculate(expr,prices));
      return series.get(key);
    }
    function compileCondition(r) {
      if (r.op === "all" || r.op === "any") {
        const children = r.items.map(compileCondition);
        return r.op === "all" ? i => children.every(fn=>fn(i)) : i => children.some(fn=>fn(i));
      }
      const a = values(r.a), b = values(r.b);
      return i => {
        if (!Number.isFinite(a[i]) || !Number.isFinite(b[i])) return false;
        switch (r.op) {
          case "gt": return a[i] > b[i];
          case "lt": return a[i] < b[i];
          case "gte": return a[i] >= b[i];
          case "lte": return a[i] <= b[i];
          case "crossAbove": return i > 0 && Number.isFinite(a[i-1]) && Number.isFinite(b[i-1]) && a[i-1] <= b[i-1] && a[i] > b[i];
          case "crossBelow": return i > 0 && Number.isFinite(a[i-1]) && Number.isFinite(b[i-1]) && a[i-1] >= b[i-1] && a[i] < b[i];
        }
      };
    }
    const signals = Object.fromEntries(fields.filter(([k])=>rules[k]).map(([k])=>[k,compileCondition(rules[k])]));
    return (i, direction, allowShort) => {
      if (direction === 1) return signals.exit(i) ? 0 : 1;
      if (direction === -1) return signals.shortExit(i) ? 0 : -1;
      const long = signals.entry(i), short = allowShort && Boolean(signals.shortEntry?.(i));
      if (long && !short) return 1;
      if (short && !long) return -1;
      return 0;
    };
  }

  const styleOptions = [
    ["trend","跟随上涨趋势","价格持续走强时买入，走弱时退出。"],
    ["revert","等价格回落再买","在较长期的上涨趋势里，寻找短期回落。"],
    ["breakout","等价格突破区间","站上前期高点时买入，跌破支撑时退出。"],
    ["macd","跟随动量转折","用 MACD 快慢线交叉寻找趋势变化。"],
    ["boll","布林带回归","价格跌破下轨后回到带内时买入，走到中轨离场。"],
    ["strength","相对强弱回升","RSI 从低位回升时介入，强势区回落时离开。"],
    ["risk","低波动趋势","只在方向向上且历史波动较低时持有。"],
    ["kdj","区间低位反弹","KDJ 低位金叉入场，需要日内最高、最低价。"],
    ["volume","放量确认趋势","收盘走强且成交量放大时入场，需要真实成交量。"],
  ];
  const studyNotes = {
    trend:["持续单边走势","横盘来回穿线会累积佣金和滑点。","对比快慢两档，检查新增换手是否换来更多样本外收益。"],
    revert:["长趋势上行、短期回落","长期趋势已经反转时，所谓低价可能继续下跌。","按趋势方向分组，比较反弹成功率和最差单笔损失。"],
    breakout:["持续扩张的价格区间","只有一天创新高时容易在假突破后离场。","用昨日以前的数据定通道，再比较不同窗口和突破次数。"],
    macd:["动量由弱转强","窄幅震荡会产生密集交叉。","比较短、长信号线，核对成本后净值和交叉次数。"],
    boll:["区间震荡、价格重新回到带内","单边下跌时下轨会随价格下移。","分别看震荡期和下跌期的回撤与持有天数。"],
    strength:["超卖后的价格修复","持续走弱时 RSI 可以长期停在低位。","比较首次触及阈值与回穿阈值后的表现。"],
    risk:["缓慢上涨、希望减少高波动暴露","波动突然放大时可能错过反弹。","在同一留出期比较有无波动过滤的暴露时间和回撤。"],
    kdj:["收盘位置从近期区间底部回升","平坦区间或快速下跌会让交叉失去方向性。","检查缺失高低价的日期，并对比低位金叉与所有金叉。"],
    volume:["放量上行且成交量口径稳定","合约换月、复牌或尚未收盘的成交量会扰动阈值。","使用完整日线，对比量比 1.2、1.5、2.0 时的交易样本数。"]
  };
  const paceOptions = [
    ["fast","反应快","用较短的窗口，允许信号更频繁。"],
    ["medium","适中","用约一个月的窗口识别价格变化。"],
    ["slow","少做交易","看较长的走势，忽略部分日常波动。"],
  ];
  const riskOptions = [
    ["tight","较早退出","单笔浮亏达到 5% 后发出离场信号。"],
    ["medium","适中","单笔浮亏达到 8% 后发出离场信号。"],
    ["wide","容许较大波动","单笔浮亏达到 12% 后发出离场信号。"],
  ];

  function guideSteps(current,selected) {
    const assets = [["current",current || "工作台当前数据","沿用当前的回测区间。"]];
    for (const [id,name] of [["csi300","沪深 300"],["spx","标普 500"],["gold","黄金"]]) assets.push([id,name,"近 5 年日线，使用已收盘价格。"]);
    const stock=globalThis.FinStocks?.resolve(selected);
    if (stock) assets.push([stock.id,stock.name+" · "+stock.code,stock.board+" · 近 5 年已收盘日线"]);
    return [
      {key:"asset",title:"想先研究哪个市场？",options:assets},
      {key:"style",title:"哪种买入思路最接近你的想法？",options:styleOptions},
      {key:"pace",title:"希望信号多快作出反应？",options:paceOptions},
      {key:"risk",title:"买入后，能容忍多大幅度的回落？",options:riskOptions},
    ];
  }

  function guidedPlan(choices) {
    const {style,pace,risk,asset} = choices;
    const window = {fast:10,medium:20,slow:50}[pace];
    const loss = {tight:5,medium:8,wide:12}[risk];
    if (!window || !loss || !styleOptions.some(([s])=>s===style) || (!["current","csi300","spx","gold"].includes(asset) && !globalThis.FinStocks?.resolve(asset))) throw Error("请完成四项偏好选择。");
    const ma = {op:"sma",n:window,x:"close"}, longMa = {op:"sma",n:window*3,x:"close"};
    const gt = (a,b)=>({op:"gt",a,b}), lt=(a,b)=>({op:"lt",a,b});
    const rsi = {op:"rsi",n:Math.max(5,Math.round(window/2)),x:"close"};
    let entry, exit, hypothesis;
    if (style === "trend") {
      entry = {op:"all",items:[gt("close",ma),gt(ma,longMa)]};
      exit = lt("close",ma);
      hypothesis = "如果上涨趋势有延续性，短期与长期趋势同向时持仓可能捕捉到后续涨幅。";
    } else if (style === "revert") {
      entry = {op:"all",items:[gt("close",longMa),lt(rsi,30)]};
      exit = {op:"any",items:[gt(rsi,55),lt("close",longMa)]};
      hypothesis = "如果长期趋势仍向上，短期超跌后可能出现反弹。";
    } else if (style==="breakout") {
      const prior = (op,n)=>({op:"lag",n:1,x:{op,n,x:"close"}});
      entry = gt("close",prior("max",window));
      exit = lt("close",prior("min",Math.max(3,Math.round(window/2))));
      hypothesis = "如果突破后仍有买盘，价格越过此前区间高点后可能继续上行。";
    }
    if (!entry) {
      const ta=FinTechnical.expr, cross=(op,a,b)=>({op,a,b}), all=(...items)=>({op:"all",items});
      const signal=Math.max(3,Math.round(window/2)),dif=ta("macd","DIF",signal),dea=ta("macd","DEA",signal);
      const cfg={
        macd:[cross("crossAbove",dif,dea),cross("crossBelow",dif,dea),"若动量转向具有延续性，DIF 上穿信号线后可能获得正收益。"],
        boll:[cross("crossAbove","close",ta("boll","下轨",window)),gt("close",ta("boll","中轨",window)),"价格重新进入布林带后，测试其是否向中轨回归。"],
        strength:[cross("crossAbove",rsi,30),cross("crossBelow",rsi,70),"超卖之后的强弱反转可能领先短期价格修复。"],
        risk:[all(gt("close",ma),lt(ta("hv","HV%",window),25)),{op:"any",items:[lt("close",ma),gt(ta("hv","HV%",window),35)]},"趋势向上且年化波动低于 25% 时入场，检验减少高波动暴露的作用。"],
        kdj:[all(cross("crossAbove",ta("kdj","K",window),ta("kdj","D",window)),lt(ta("kdj","D",window),30)),cross("crossBelow",ta("kdj","K",window),ta("kdj","D",window)),"低位 K 线上穿 D 线可能预示收盘位置从区间底部回升。"],
        volume:[all(gt("close",ma),gt(ta("vma","量比",window),1.5)),lt("close",ma),"超过此前均量 1.5 倍的上涨趋势可能有更强的后续买需。"]
      };
      [entry,exit,hypothesis]=cfg[style];
    }
    const name = styleOptions.find(([s])=>s===style)[1] + " · " + window + " 日";
    return {action:"strategy",reply:"按你的偏好整理了买卖条件。可修改窗口或止损，再确认回测。",hypothesis,
      assumptions:"按日收盘判断，下一交易日收盘成交。止损是离场信号，实际亏损可能更大。",
      params:{kind:"rules",rules:{name,entry,exit},allowShort:false,stopLoss:loss,trailingStop:0,volTarget:0,feeBps:5,slippageBps:2},
      ...(asset === "current" ? {} : {data:{asset,months:60,closed:true}})};
  }

  const prompt = [
    "你是帮助研究者编写并检验交易策略的助手。只输出一个合法 JSON 对象。先提出可执行方案，确认和回测由工作台负责。",
    "用户只说大致目标时，主动选一种可解释的思路和合理参数，把默认假设放进 assumptions。仅当所需数据不存在或要求冲突时用 {action:'clarify',reply:'一个具体问题'}。答复使用自然中文。",
    "开发顺序：说明可证伪的市场假设 → 定义买卖条件与风险 → 提交可复算规则。把已完成回测的样本外表现、成本等当作修订依据，保留用户明确指定的条件。不得承诺收益。",
    "策略格式 {action:'strategy',reply,hypothesis,assumptions,params:{kind:'rules',rules:{name,entry,exit,shortEntry?,shortExit?},allowShort,stopLoss,trailingStop,volTarget,feeBps,slippageBps}}。优先使用组合规则。entry/exit 为做多的进场/离场，做空需两条独立规则。出场优先，平仓后再等待入场。单标的日线，按工作台的 fields 选择可计算的指标。",
    "数值表达式可以是字符串 'close'、数值、{op:'add|sub|mul|div',a,b} 或 {op:'sma|ema|rsi|roc|std|max|min|lag',n,x}；n 是正整数，滚动周期 2..500，lag 1..500。ROC 为百分数，STD 为总体标准差。比较条件为 {op:'gt|gte|lt|lte|crossAbove|crossBelow',a:数值表达式,b:数值表达式}。组合为 {op:'all|any',items:[条件,条件]}，最多四层。判断突破过去的极值须先 lag 1。T 日收盘判断，T+1 收盘成交。",
    "例如价格高于 20 日均线且 10 日收益为正时买入，跌破 20 日均线卖出：entry={op:'all',items:[{op:'gt',a:'close',b:{op:'sma',n:20,x:'close'}},{op:'gt',a:{op:'roc',n:10,x:'close'},b:0}]},exit={op:'lt',a:'close',b:{op:'sma',n:20,x:'close'}}。",
    "strategy 如需明确的模板网格寻优可用 ma、momentum、bollinger、rsi、donchian 和现有字段，附 optimize:true。rules 按原规则执行时间切分验证。费用以单边基点、止损和波动目标以百分数填写。要画指标时用 {action:'indicator',name,reply,expr:数值表达式}。",
    "更换标的或区间可加 data:{asset:工作台目录的id,months:1|3|6|12|36|60|120|240,start?:日期,end?:日期,closed?:布尔值}。未指定时沿用当前数据。不支持的数据、分钟级、多资产或基本面策略请说明缺少的条件。"
  ].join("\n");
  globalThis.FinStrategyAgent = Object.freeze({styleOptions,studyNotes,validate,describe,requiredBars,compile,guideSteps,guidedPlan,prompt});
})();
