// The quote universe supplies the current codes. CNInfo also contains retired codes.
const cninfo = "https://www.cninfo.com.cn/new/data/szse_stock.json";
const marketFilter = "m:1+t:2,m:1+t:23,m:0+t:6,m:0+t:80,m:0+t:81+s:2048";
async function readJson(url) {
  const r = await fetch(url, { signal:AbortSignal.timeout(12000) });
  if (!r.ok) throw Error("股票目录数据源返回 " + r.status);
  return r.json();
}

async function page(n,filter) {
  const params = new URLSearchParams({fs:filter,fields:"f12,f13,f14",fid:"f12",po:"1",np:"1",pn:String(n),pz:"100"});
  const res = await readJson("https://push2.eastmoney.com/api/qt/clist/get?" + params);
  if (!Array.isArray(res.data?.diff)) throw Error("股票清单暂不可用");
  return res.data;
}

async function list(filter, minimum) {
  const first=await page(1,filter);
  const pages = [first];
  if (!Number.isInteger(first.total) || first.total < minimum || first.total > 15000 || first.diff.length !== 100) throw Error("证券清单不完整");
  for (let n=2; n<=Math.ceil(first.total/100); n+=4) {
    const size = Math.min(4,Math.ceil(first.total/100)-n+1);
    pages.push(...await Promise.all(Array.from({length:size},(_,i)=>page(n+i,filter))));
  }
  const stocks = pages.flatMap(p=>p.diff);
  if (stocks.length !== first.total || new Set(stocks.map(s=>s.f12)).size !== first.total) throw Error("目录分页不完整，请稍后重试");
  return stocks;
}

export async function fetchDirectory() {
  const fundNames=async()=>{
    const r=await fetch("https://fund.eastmoney.com/js/fundcode_search.js",{signal:AbortSignal.timeout(12000)});
    if(!r.ok) throw Error("基金名录不可用");
    const text=await r.text();
    return JSON.parse(text.slice(text.indexOf("["),text.lastIndexOf("]")+1));
  };
  const [stocks,etfs,names,fundRows]=await Promise.all([list(marketFilter,5000),list("b:MK0021,b:MK0022,b:MK0023,b:MK0024",900),readJson(cninfo),fundNames()]);
  if(!Array.isArray(names.stockList)) throw Error("巨潮目录不完整");
  const byFund=new Map(fundRows.map(r=>[r[0],r]));
  const fundMap=new Map();
  for(const s of etfs) if (s.f13===1 && /^5\d{5}$/.test(s.f12) || s.f13===0 && /^15\d{4}$/.test(s.f12))
    fundMap.set(s.f12,[s.f12,s.f14,byFund.get(s.f12)?.[1] || ""]);
  for(const [id,pinyin,name,type] of fundRows) {
    if (/^(511\d{3}|15\d{4})$/.test(id) && type==="指数型-固收" && /ETF/i.test(name) && !/联接|场外/.test(name))
      fundMap.set(id,[id,name,pinyin]);
  }
  const funds=[...fundMap.values()].sort(([a],[b])=>a.localeCompare(b));
  if(!["511010","511260","510300","518880"].every(id=>funds.some(f=>f[0]===id))) throw Error("ETF 清单不完整");
  const byCode = new Map(names.stockList.map(s=>[s.code,s]));
  const former = new Map(names.stockList.filter(s=>/^(43|83|87)\d{4}$/.test(s.code)).map(s=>[s.orgId,s]));
  const rows = [];
  for (const {f12:code,f13:market,f14:name} of stocks) {
    const exchange = market===1 && /^6[08]\d{4}$/.test(code) ? "sh" : market===0 && /^(00|30)\d{4}$/.test(code) ? "sz" :
      market===0 && /^920\d{3}$/.test(code) ? "bj" : "";
    if (!exchange || !name || name==="-") continue;
    const info=byCode.get(code);
    const old=exchange==="bj" && info && former.get(info.orgId);
    const row=[code,name,info?.pinyin || ""];
    if (old) row.push(old.code);
    rows.push(row);
  }
  for (const [prefix,min] of [[/^6/,1800],[/^(00|30)/,2400],[/^920/,200]]) {
    if (rows.filter(r=>prefix.test(r[0])).length < min) throw Error("交易所目录不完整");
  }
  rows.sort(([a],[b])=>a.localeCompare(b));
  return {date:new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Shanghai"}).format(Date.now()),rows,funds};
}
