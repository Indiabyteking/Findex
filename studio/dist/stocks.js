(() => {
  "use strict";
  const suffixes = {sh:"SH",ss:"SH",xshg:"SH",sz:"SZ",xshe:"SZ",bj:"BJ",xbse:"BJ"};
  const jq = {SH:"XSHG",SZ:"XSHE",BJ:"XBSE"};
  let catalog, byCode, byName, stocks;
  const norm = s=>String(s ?? "").trim().toLowerCase();

  function install(next) {
    if (!Array.isArray(next?.rows) || !next.rows.length || !/^\d{4}-\d\d-\d\d$/.test(next.date)) throw Error("股票名录无效");
    const codes=new Map(), names=new Map();
    const funds=next.funds || globalThis.FinStockCatalog.funds || [];
    const list=[...next.rows,...funds].map(([ticker,name,pinyin,old])=>{
      const fund=/^[15]/.test(ticker);
      const exchange=/^(6[08]\d{4}|5\d{5})$/.test(ticker) ? "SH" : /^(00\d{4}|30\d{4}|1\d{5})$/.test(ticker) ? "SZ" : /^920\d{3}$/.test(ticker) ? "BJ" : "";
      if (!exchange || !name || codes.has(ticker)) throw Error("股票代码无效");
      const board = fund ? "场内ETF" : exchange==="BJ" ? "北交所" : ticker.startsWith("68") ? "科创板" : ticker.startsWith("30") ? "创业板" : exchange==="SH" ? "沪市主板" : "深市主板";
      const id=exchange.toLowerCase()+ticker, code=ticker+"."+exchange;
      const aliases=[ticker,code,ticker+"."+jq[exchange]];
      if (old) aliases.push(old,old+".BJ",old+".XBSE","bj"+old);
      const stock={id,ticker,code,name,short:name,cat:fund?"etf":"stock",board,exchange,pinyin:norm(pinyin),old,aliases,
        digits:fund?3:2,prefix:"¥",em:(exchange==="SH"?"1":"0")+"."+ticker};
      codes.set(ticker, stock);
      if (old) codes.set(old,stock);
      const key=norm(name);
      names.set(key,names.has(key)?null:stock);
      return stock;
    });
    stocks=list; byCode=codes; byName=names; catalog=next;
  }
  function resolve(input) {
    const value=norm(input);
    if (byName.has(value)) return byName.get(value);
    const m=/^(?:(sh|ss|sz|bj)\.?)?(\d{6})(?:\.(sh|ss|sz|bj|xshg|xshe|xbse))?$/.exec(value);
    if (!m || (m[1] && m[3])) return null;
    const stock=byCode.get(m[2]);
    return stock && (!(m[1] || m[3]) || suffixes[m[1] || m[3]]===stock.exchange) ? stock : null;
  }
  function search(query, board="", limit=60, allowed=null) {
    const q=norm(query);
    const exact=resolve(q);
    const matches=stocks.filter(s=>(!allowed || allowed.has(s.id)) && (!board || s.board===board) && (!q || s===exact || norm(s.name).includes(q) ||
      s.ticker.startsWith(q) || s.pinyin.startsWith(q) || s.id.startsWith(q) || s.old?.startsWith(q)));
    if (exact && matches.includes(exact)) {matches.splice(matches.indexOf(exact),1); matches.unshift(exact);}
    return {total:matches.length,items:matches.slice(0,limit)};
  }

  const ranges=[
    ["hs","沪深 A 股全部",s=>s.cat==="stock" && (s.exchange==="SH" || s.exchange==="SZ")],
    ["sh","沪市 A 股",s=>s.cat==="stock" && s.exchange==="SH"],["sz","深市 A 股",s=>s.cat==="stock" && s.exchange==="SZ"],
    ["star","科创板",s=>s.board==="科创板"],["growth","创业板",s=>s.board==="创业板"],["bj","北交所",s=>s.board==="北交所"],
    ["etf","场内 ETF 全部",s=>s.cat==="etf"],["treasury","国债 ETF",s=>s.cat==="etf" && /国债/.test(s.name)]
  ];
  function universe(key) {
    const rule=ranges.find(r=>r[0]===key);
    return rule ? stocks.filter(rule[2]).map(s=>s.id) : [];
  }
  function references(text) {
    const s=norm(text), matches=new Set(), unknown=[];
    for (const m of s.matchAll(/(?<![a-z0-9.])(?:(?:sh|sz|bj)\.?)?\d{6}(?:\.[a-z]{2,5})?(?![a-z0-9.])/g)) {
      if (/^\s*(?:元|块|万|股(?!票|价)|手(?!续费)|美元|人民币)/.test(s.slice(m.index+m[0].length)) ||
          /(?:资金|本金|资本)\s*[为是=：:]?\s*$/.test(s.slice(0,m.index))) continue;
      const stock=globalThis.FinMarket?.resolve(m[0]) || resolve(m[0]);
      if (stock) matches.add(stock);
      else unknown.push(m[0]);
    }
    for (const stock of stocks) if (s.includes(norm(stock.name))) matches.add(stock);
    return {stocks:[...matches],unknown};
  }
  install(globalThis.FinStockCatalog);
  if (typeof window!=="undefined") {
    try {const saved=JSON.parse(localStorage.getItem("findex-stock-directory")); if(saved?.date>catalog.date) install(saved);} catch {}
  }
  let updating;
  async function sync() {
    if (catalog.date>=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Shanghai"}).format(Date.now())) return;
    if (updating) return updating;
    const base=location.protocol==="file:" ? globalThis.FinMarket.localService : "";
    updating=fetch(base+"/api/stocks",{signal:AbortSignal.timeout(45000)}).then(async r=>{
      if (r.ok) {
        const next=await r.json();
        if (next.date>catalog.date) {
          install(next);
          try {localStorage.setItem("findex-stock-directory",JSON.stringify(next));} catch {}
        }
      }
    }).catch(()=>{}).finally(()=>{updating=null;});
    return updating;
  }
  globalThis.FinStocks=Object.freeze({resolve,search,references,install,sync,universe,ranges:ranges.map(([key,label])=>[key,label]),get catalog(){return catalog;}});
})();
