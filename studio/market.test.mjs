import test from "node:test";
import assert from "node:assert/strict";
import "./dist/market.js";

test("五个商品及汇率的即时报价共享一次查询，不等历史数据", async t => {
  const stamp = Date.parse("2026-11-26T02:30:00+08:00");
  t.mock.method(Date, "now", () => stamp);
  const calls = [];
  const futures = ["OIL", "CL", "GC", "SI"].map((code, i) =>
    'var hq_str_hf_' + code + '="' + [80+i,"","","","","","02:29:59",79+i,"","","","","2026-11-26"].join(",") + '";'
  );
  const fx = 'var hq_str_fx_susdcnh="02:29:59,6.61,6.62,6.60,,,,,6.615,,,,,,,,,2026-11-26";';
  t.mock.method(globalThis, "fetch", async url => {
    calls.push(String(url));
    return new Response([...futures, fx].join("\n"));
  });
  const assets = FinMarket.assets.filter(a => a.cat === "comm");
  const data = await Promise.all(assets.map(asset => FinMarket.load(asset, 1, true, true)));
  assert.equal(calls.length, 1);
  assert.match(calls[0], /^https:\/\/hq\.sinajs\.cn\//);
  assert.deepEqual(data.map(d => d.price), [80,81,82,83,6.615]);
  for (const d of data) {
    assert.equal(d.quoteTime,stamp - 1000);
    assert.equal(FinMarket.status(d),"实时");
    assert.deepEqual(d.dates,[]);
  }
  assert.equal(data[0].quoteKind,"CFD");
  assert.equal(data.at(-1).quoteKind,"离岸汇率");
});

test("单文件优先使用本机的只读行情端点", async t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "location");
  Object.defineProperty(globalThis,"location",{configurable:true,value:new URL("file:///D:/Findex.html")});
  t.after(() => {
    if (original) Object.defineProperty(globalThis,"location",original);
    else delete globalThis.location;
  });
  const calls = [];
  t.mock.method(globalThis, "fetch", async url => {
    calls.push(String(url));
    return Response.json({id:"usdcny", price:6.615});
  });
  assert.equal((await FinMarket.get("usdcny",3,true,true)).price,6.615);
  const url = new URL(calls[0]);
  assert.equal(url.origin,"http://127.0.0.1:4173");
  assert.equal(url.pathname,"/api/market");
  assert.equal(url.searchParams.get("quote"),"1");
  assert.equal(calls.length,1);
});

test("后到达的旧报价保留新时标；报价更新保留所选区间的日线来源", () => {
  const bars = {values:[70,71], dates:["2026-11-24","2026-11-25"], quoteTime:1000, price:71, historySource:"日线源"};
  const tick = {values:[], quoteTime:2000, price:72, quoteSource:"报价源", quoteKind:"CFD"};
  const merged = FinMarket.withLatestQuote(bars,tick);
  assert.equal(merged.price,72);
  assert.equal(merged.quoteTime,2000);
  assert.deepEqual(merged.dates,bars.dates);
  assert.equal(merged.source,"报价源 / 日线 日线源");
  assert.equal(FinMarket.withLatestQuote(merged,{...tick,quoteTime:1999,price:68}),merged);
});
test("首页默认行情包含三个地区股指、油金和离岸人民币，旧首页偏好可以迁移",()=>{
  assert.deepEqual(FinMarket.homeAssets.filter(a=>a.core).map(a=>a.id),["sse","hsi","spx","brent","gold","usdcny"]);
  assert.equal(FinMarket.homeAsset("csi300").id,"sse");
  assert.equal(FinMarket.homeAsset("removed").id,"sse");
  assert.equal(FinMarket.homeAsset("dax").code,"DAX");
  assert.equal(FinMarket.homeAssets.some(a=>a.id==="csi300"),false);
  assert.equal(FinMarket.resolve("csi300").code,"000300.SH");
  assert.equal(FinMarket.resolve("399001.XSHE").id,"szcomponent");
});
