import test from "node:test";
import assert from "node:assert/strict";
import "./dist/market.js";
import "./dist/indicators.js";
import "./dist/analytics.js";

test("指标复合算式保留预热期并只使用当时可见收盘价", () => {
  const prices = [100,120,132,110].map(close => ({close}));
  const expr = {op:"mul",a:100,b:{op:"sub",a:{op:"div",a:"close",b:{op:"sma",n:2,x:"close"}},b:1}};
  const values = FinIndicators.calculate(expr,prices);
  assert.equal(values[0],null);
  assert.ok(Math.abs(values[1] - (120/110-1)*100)<1e-10);
  assert.deepEqual(values.slice(0,3),FinIndicators.calculate(expr,prices.slice(0,3)));
  assert.deepEqual(FinIndicators.calculate({op:"div",a:1,b:0},prices),[null,null,null,null]);
  assert.throws(() => FinIndicators.describe({op:"unknown"}));
});

test("日历区间按年回溯并处理闰日", () => {
  assert.equal(FinMarket.startDate(120,"2026-11-25"),"2016-11-25");
  assert.equal(FinMarket.startDate(12,"2024-02-29"),"2023-02-28");
});

test("缺报价与过期时间戳不会显示实时", () => {
  assert.equal(FinMarket.status(null),"暂无报价");
  const old = {live:true,marketState:"live",quoteTime:Date.now()-600000};
  assert.equal(FinMarket.status(old),"延迟");
  assert.equal(FinMarket.status({...old,stale:true}),"上次报价");
});

test("没有 ticker 时保留日线日期，刷新失败标识上次报价", async t => {
  const asset = FinMarket.assets.find(a=>a.id==="btc");
  const day = Date.UTC(2024,0,1);
  let fail = false;
  t.mock.method(globalThis,"fetch",async url => {
    if (fail) throw Error("offline");
    const data = url.includes("/candles?") ? [[day+86400000,0,0,0,"12",0,0,0,"1"],[day,0,0,0,"10",0,0,0,"1"]] : [];
    return Response.json({data});
  });
  const history = await FinMarket.load(asset,1,true);
  assert.equal(history.marketState,"daily");
  assert.equal(history.quoteTime,null);
  assert.deepEqual(history.values,[10,12]);
  fail = true;
  const cached = await FinMarket.load(asset,1,true);
  assert.equal(cached.stale,true);
  assert.deepEqual(cached.dates,history.dates);
});

test("面板跨缺口的记录不能用作滞后一期", () => {
  const data = FinAnalytics.sampleResearch();
  const config = {y:"roa",x:"rd_intensity",idCol:"firm_id",timeCol:"year",controls:[]};
  const missingYear = {...data,rows:data.rows.filter(r=>Number(r.year)!==2020)};
  const lag = FinAnalytics.regressLagged(missingYear,config);
  const n = data.rows.filter(r=>[2019,2022,2023].includes(Number(r.year))).filter(r=>{
    const previous=data.rows.find(p=>p.firm_id===r.firm_id && Number(p.year)===Number(r.year)-1);
    return Number.isFinite(FinAnalytics.asNumber(r.roa)) && Number.isFinite(FinAnalytics.asNumber(previous?.rd_intensity));
  }).length;
  assert.equal(lag.n,n);
});

test("日经晚发的收盘报价匹配日线后，纳入当日已收盘区间", async t => {
  const day = "2026-11-25";
  const now = Date.parse(day + "T19:00:00+09:00");
  t.mock.method(Date, "now", () => now);
  let time = Date.parse(day + "T15:20:00+09:00") / 1000;
  t.mock.method(globalThis, "fetch", async url => {
    if (!url.includes("finance.yahoo.com")) return new Response("", {status:503});
    return Response.json({chart:{result:[{
      meta:{symbol:"^N225", exchangeTimezoneName:"Asia/Tokyo", regularMarketPrice:57011.62, regularMarketTime:time},
      timestamp:[time-86400,time], indicators:{quote:[{close:[58644.63,57011.62]}]}
    }]}});
  });
  const asset = FinMarket.assets.find(a => a.id === "n225");
  const early = await FinMarket.load(asset, 1, true);
  assert.equal(early.marketState,"delayed");
  assert.equal(early.provisionalDate,day);
  time = Date.parse(day + "T15:45:03+09:00") / 1000;
  const close = await FinMarket.load(asset, 1, true);
  assert.equal(close.marketState,"close");
  assert.equal(close.provisionalDate,null);
});
