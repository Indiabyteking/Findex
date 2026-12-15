import test from "node:test";
import assert from "node:assert/strict";
import "./dist/parsers.js";
import "./dist/data-store.js";
import "./dist/analytics.js";

function entry(columns) {
  return {columns, numericColumns:[], sample:[], meta:{}};
}

test("异名关联映射优先匹配精确含义，区分金额、比率和行业", () => {
  const left=entry(["firm_id","year","roa","roe","rd_intensity","volume"]);
  const right=entry(["证券代码","行业代码","年份","净资产收益率","研发费用","成交额"]);
  const {mappings,keys}=FinStore.recommend([left,right]);
  assert.deepEqual(keys,["firm_id","year"]);
  assert.deepEqual(mappings[1],["firm_id","行业代码","year","roe","研发费用","成交额"]);
});

test("多个字段同属一个概念时保留原名供用户选择", () => {
  const set=FinStore.recommend([entry(["roe","roe_a"]),entry(["净资产收益率"])]);
  assert.deepEqual(set.mappings[1],["净资产收益率"]);
});

test("不同标识体系、复权口径和资产单位保留独立的输出字段", () => {
  const left=entry(["gvkey","close","size"]);
  const right=entry(["permno","复权收盘价","A001000000"]);
  assert.deepEqual(FinStore.recommend([left,right]).mappings[1],right.columns);
});

test("复合键查找和重复检测采用同一千分位及缺失清洗口径", () => {
  const names=["企业代码","序号"], cols=[0,1];
  const clean={trim:true,missing:true,numbers:["序号"]};
  const raw=FinStore.joinKey([" 000001 "," 1,000 "],cols,names,clean);
  assert.equal(raw,FinStore.joinKey(["000001","1000"],cols));
  assert.equal(raw,FinStore.joinKey(["000001","1000"],cols,names,clean));
  assert.notEqual(raw,FinStore.joinKey(["1","1000"],cols));
  assert.equal(FinStore.joinKey(["000001","."],cols,names,clean),null);
  assert.equal(FinStore.joinKey(["001","2021.00"],cols,["school_id","year"]),FinStore.joinKey(["001","2021"],cols,["school_id","year"]));
  assert.notEqual(FinStore.joinKey(["001","2021"],cols,["school_id","year"]),FinStore.joinKey(["1","2021"],cols,["school_id","year"]));
});

const batchReader=async function*(e){yield e.observations;};
function table(name,columns,observations){
  return {...entry(columns),name,observations,sample:observations.slice(0,2)};
}
async function advice(tables) {
  const {mappings,keys}=FinStore.recommend(tables);
  return {...await FinStore.mergeAdvice(tables,mappings,keys,batchReader),keys};
}
test("不同领域的互补表按真实键值匹配，支持晚于预览样本才出现的交集",async()=>{
  const a=table("成绩",["school_id","year","score"],[["001","2020","6"],["002","2020","8"],["003","2020","5"]]);
  const b=table("经费",["school_id","年度","funds"],[["004","2021","6"],["005","2021","2"],["003","2020","9"]]);
  const result=await advice([a,b]);assert.equal(result.mode,"left");assert.deepEqual(result.keys,["school_id","year"]);
  assert.equal((await advice([b,a])).mode,"left");
});
test("同结构不同期追加，重叠批次、重复右键、无键、无交集都等待明确选择",async()=>{
  const a=table("第一批",["firm_id","year","score"],[["001","2020","8"]]);
  const other=(columns,rows)=>table("第二批",columns,rows);
  assert.equal((await advice([a,other(["score","year","firm_id"],[["9","2021","001"]])])).mode,"append");
  assert.equal((await advice([a,other(a.columns,[["001","2020","9"]])])).mode,"choose");
  const cols=["company_id","年度","funding"];
  assert.equal((await advice([a,other(cols,[["001","2020","1"],["001","2020","2"]])])).mode,"choose");
  assert.equal((await advice([a,other(cols,[["1","2020","1"]])])).mode,"choose");
  assert.equal((await advice([a,other(["region","revenue"],[["north","10"]])])).mode,"choose");
  const both=table("主表",a.columns,[["001","2020","8"],["002","2020","5"]]);
  assert.equal((await advice([both,other(cols,[["001","2020","1"]]),other(["firm_id","year","age"],[["002","2020","9"]])])).mode,"choose");
});
test("完整样本逐列定位分表缺失、文本数值和固定效应空键，与实际回归样本一致",()=>{
  const d={y:"score",x:"policy",controls:["funds"],idCol:"county",timeCol:"year",entityFE:true,timeFE:true,seType:"cluster",clusterCol:"county"};
  const columns=["county","year","policy","score","funds"];
  const ds={columns,rows:[{county:"1",year:2020,score:0,policy:1,funds:""},{county:"1",year:2020,funds:0},{county:"2",year:2021,score:"bad",policy:1}]};
  const c=FinAnalytics.modelCoverage(ds,d);
  assert.equal(c.complete,0);
  assert.deepEqual(c.fields.slice(0,3).map(f=>[f.name,f.valid,f.remaining,f.nonNumeric]),[["score",1,1,1],["policy",2,1,0],["funds",1,0,0]]);
  const rows=Array.from({length:30},(_,i)=>({county:String(i%5),year:2000+Math.floor(i/5),policy:(i*i)%7,score:3+i%13,funds:i%9}));
  rows.push({...rows[0],county:".a"},{...rows[1],year:"NA"});
  const joined={columns,rows};
  assert.equal(FinAnalytics.modelCoverage(joined,d).complete,30);
  assert.equal(FinAnalytics.auditDataset(joined,d).complete,30);
  assert.equal(FinAnalytics.regress(joined,d).n,30);
});
