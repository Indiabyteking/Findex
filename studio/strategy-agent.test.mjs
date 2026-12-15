import test from "node:test";
import assert from "node:assert/strict";
import "./dist/indicators.js";
import "./dist/strategy-agent.js";
import "./dist/analytics.js";

const Agent = globalThis.FinStrategyAgent;
const A = globalThis.FinAnalytics;
const priceRows = prices => prices.map((close,i)=>({date:new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10),close}));
const gt = (a,b)=>({op:"gt",a,b});
const lt = (a,b)=>({op:"lt",a,b});

test("组合条件、交叉和滞后不引用未来行情", () => {
  const prices = priceRows([100,101,103,99,110,103,106,107]);
  const previousHigh = {op:"lag",n:1,x:{op:"max",n:3,x:"close"}};
  const rules = {name:"突破",entry:{op:"all",items:[gt("close",previousHigh),{op:"crossAbove",a:"close",b:105}]},exit:lt("close",101)};
  const all = Agent.compile(rules,prices);
  assert.equal(Agent.requiredBars(rules),4);
  assert.equal(all(4,0,false),1);
  assert.equal(all(6,0,false),0);
  for (let end=2;end<=prices.length;end++) {
    const prefix=Agent.compile(rules,prices.slice(0,end));
    assert.equal(prefix(end-1,0,false),all(end-1,0,false));
  }
});

test("收盘后形成的信号在下日收盘成交，下日跳涨不能计入收益", () => {
  const prices = priceRows([100,100,102,200,220,220,220,220,220,220,220,220,220,220,220,220]);
  const rules={name:"过线",entry:gt("close",101),exit:lt("close",99)};
  const run=A.backtest(prices,{kind:"rules",rules,feeBps:0,slippageBps:0});
  assert.equal(run.signals[0].date,prices[3].date);
  assert.ok(Math.abs(run.metrics.totalReturn-0.1)<1e-9);
});

test("倒数第二日的信号于末日成交，费用进入成交日净值；持仓不会被虚构为平仓", () => {
  const prices = priceRows([...Array(18).fill(100),110,100]);
  const rules={name:"末日进场",entry:gt("close",105),exit:lt("close",0)};
  const run=A.backtest(prices,{kind:"rules",rules,feeBps:100,slippageBps:0});
  assert.deepEqual(run.signals.map(s=>s.date),[prices.at(-1).date]);
  assert.equal(run.metrics.trades,1);
  assert.equal(run.curve.at(-2).equity,1);
  assert.ok(Math.abs(run.curve.at(-1).equity-0.99)<1e-12);
  assert.equal(run.curve.at(-1).position,1);
  assert.deepEqual(run.tradeList,[]);
});

test("无效模型结构在计算前拒绝，互相冲突的双向入场保持空仓", () => {
  assert.throws(()=>Agent.validate({name:"坏规则",entry:{op:"future"},exit:lt("close",1)}));
  assert.throws(()=>Agent.validate({name:"歧义规则",entry:{...gt("close",1),items:[lt("close",1)]},exit:lt("close",1)}));
  assert.throws(()=>A.normalizeParams({kind:"rules",rules:{name:"只有多头",entry:gt("close",1),exit:lt("close",1)},allowShort:true}));
  const rules={name:"冲突",entry:gt("close",1),exit:lt("close",1),shortEntry:gt("close",1),shortExit:lt("close",1)};
  assert.equal(Agent.compile(rules,priceRows([100]))(0,0,true),0);
});

test("新手各项偏好产生可执行、可按时间验证的本地草案", () => {
  const prices = A.samplePrices("trend");
  for (const style of ["trend","revert","breakout"]) {
    const p=Agent.guidedPlan({asset:"gold",style,pace:"medium",risk:"tight"});
    assert.equal(p.data.asset,"gold");
    assert.equal(p.params.stopLoss,5);
    assert.equal(A.backtest(prices,p.params).curve.length,prices.length);
    assert.ok(Number.isFinite(A.verifySplit(prices,p.params).test.totalReturn));
  }
});
