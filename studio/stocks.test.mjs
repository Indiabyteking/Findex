import test from "node:test";
import assert from "node:assert/strict";
import "./dist/stocks-catalog.js";
import "./dist/stocks.js";
import "./dist/market.js";
import "./dist/strategy-agent.js";
import "./dist/portfolio.js";

test("沪深北个股目录包含五个板块，支持简称、拼音、旧代码与聚宽代码",()=>{
  assert.ok(FinStocks.catalog.rows.length>5000);
  assert.equal(FinStocks.search("").items.length,60);
  for (const [board,name] of [["沪市主板","贵州茅台"],["深市主板","平安银行"],["创业板","宁德时代"],["科创板","中芯国际"],["北交所","锦波生物"]]) {
    assert.equal(FinStocks.search(name,board).items[0].name,name);
  }
  assert.equal(FinStocks.search("gzmt").items[0].id,"sh600519");
  assert.equal(FinStocks.search("832982").items[0].id,"bj920982");
  for (const q of ["920982.XBSE","bj832982","832982.BJ","锦波生物"]) assert.equal(FinStocks.resolve(q).id,"bj920982");
  assert.equal(FinMarket.resolve("000001.XSHG").id,"sse");
  for (const q of ["000001","000001.XSHE","sz000001","000001.SZ"]) assert.equal(FinMarket.resolve(q).id,"sz000001");
  assert.equal(FinMarket.resolve("600519.SZ"),null);
  assert.equal(FinMarket.assets.some(a=>a.cat==="stock"),false);
});

test("单标的指令区分股票代码、金额和跨标的条件，偏好方案保存股票",()=>{
  const refs=text=>FinStocks.references(text).stocks.map(s=>s.id);
  assert.deepEqual(refs("用600519股票做20日均线，初始资金600000元"),["sh600519"]);
  assert.deepEqual(refs("为平安银行（000001.XSHE）设计策略"),["sz000001"]);
  assert.deepEqual(refs("贵州茅台和宁德时代均线比较").sort(),["sh600519","sz300750"]);
  assert.deepEqual(refs("对000001.XSHG计算20日均线"),["sse"]);
  assert.deepEqual(FinStocks.references("回测600519.SZ").unknown,["600519.sz"]);
  const guide=FinStrategyAgent.guideSteps("沪深300","bj920982");
  assert.ok(guide[0].options.find(([id,name])=>id==="bj920982" && name.includes("锦波生物")));
  assert.equal(FinStrategyAgent.guidedPlan({asset:"bj920982",style:"trend",pace:"medium",risk:"tight"}).data.asset,"bj920982");
});

test("个股回测只采纳一致的不复权代码与交易所，北交所收盘日有完整量价",async t=>{
  const stamp=Date.parse("2026-11-27T15:32:31+08:00");
  t.mock.method(Date,"now",()=>stamp+120000);
  const urls=[];
  t.mock.method(globalThis,"fetch",async url=>{
    url=String(url);urls.push(url);
    if(url.includes("/stock/get?")) return Response.json({data:{f57:"920982",f107:0,f43:12418,f59:2,f60:11375,f86:stamp/1000,f292:5}});
    if(url.includes("/kline/get?")) return Response.json({data:{code:"920982",market:0,klines:["2026-11-26,112,113.75,116,110,8949","2026-11-27,114.39,124.18,124.24,111.82,16173"]}});
    if(url.includes("fqkline")) return Response.json({data:{bj920982:{qfqday:[["2026-11-27","1","1","1","1","2"]]}}});
    return new Response("");
  });
  const data=await FinMarket.load(FinStocks.resolve("bj920982"),1,true);
  assert.deepEqual(data.candles.at(-1),{date:"2026-11-27",close:124.18,open:114.39,high:124.24,low:111.82,volume:16173});
  assert.equal(data.provisionalDate,null);assert.equal(data.marketState,"close");
  assert.ok(urls.some(u=>u.includes("fqt=0")));
  assert.ok(urls.some(u=>u.includes("bj920982,day,,,24,")));
  assert.equal(await FinMarket.load(FinStocks.resolve("sh600519"),1,true),null);
});
test("债券、黄金、宽基和跨境 ETF 与股票共用行情代码，首页概览独立",()=>{
  for(const id of ["511010","511260","511130","518880","510300","513100"]){
    const a=FinMarket.resolve(id+".XSHG");
    assert.equal(a.cat,"etf");assert.equal(a.em,"1."+id);
  }
  assert.ok(FinStocks.search("国债","场内ETF").items.some(a=>a.ticker==="511010"));
  assert.equal(FinMarket.assets.some(a=>a.cat==="etf"),false);
});

test("组合离线指令保留证券、权重和调仓频率，遇到未解析的条件须澄清",()=>{
  const settings={pool:["sz000001","sh511010"],cash:100000,fee:5,slip:2,months:12,window:20,request:"国债ETF 40%，平安银行 60%，每5个交易日再平衡"};
  const ids=FinPortfolio.candidates(settings.request,settings.pool);
  const plan=FinPortfolio.localAllocation(settings,ids);
  assert.deepEqual(plan.ids,["sh511010","sz000001"]);
  assert.match(plan.code,/"511010.XSHG":0.4/);
  assert.match(plan.code,/% 5/);
  assert.equal(FinPortfolio.localAllocation({...settings,request:settings.request+"，回撤超过10%清仓"},ids),null);
});

test("沪深全部范围恰为沪深个股的并集，其他快捷范围按实际证券名录分类",()=>{
  const hs=FinStocks.universe("hs");
  assert.deepEqual(new Set(hs),new Set([...FinStocks.universe("sh"),...FinStocks.universe("sz")]));
  assert.ok(hs.length>5000 && hs.every(id=>FinStocks.resolve(id).cat==="stock" && !id.startsWith("bj")));
  assert.ok(FinStocks.universe("star").every(id=>FinStocks.resolve(id).board==="科创板"));
  assert.ok(FinStocks.universe("treasury").includes("sh511010"));
  assert.equal(FinStocks.search("国债","",100,new Set(hs)).total,0);
  const s={cash:100000,fee:5,slip:2,months:12,pool:hs,weights:hs.map(()=>100/hs.length),rangeKey:"hs",style:"fixed",pace:20,window:20};
  const plan=FinPortfolio.guided(s);
  assert.deepEqual(plan.ids,hs);assert.ok(plan.code.length<1000);assert.match(plan.code,/1 \/ len\(ctx.securities\)/);
});
