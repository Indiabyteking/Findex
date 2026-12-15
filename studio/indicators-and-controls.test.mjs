import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {existsSync} from "node:fs";
import {createHash} from "node:crypto";
import "./dist/parsers.js";
import "./dist/data-store.js";
import "./dist/technicals.js";
import "./dist/indicators.js";
import "./dist/strategy-agent.js";
import "./dist/control-papers.js";

test("三份样本的原名与独立 StataReader 字段序列完全一致，各主表顺序均识别双键",async(t)=>{
  const samples=[
    ["上市公司-专精特新、小巨人、中小企业认定和DID（2000-2024年）.dta",68852,24,"75767c06a9a61a7bc3e253b3f670ba2a121711da407baff6bff8b36eefeaabfc","股票代码","年份"],
    ["专精特新_CScore_原始合并数据.dta",47721,31,"e1c626df800d99447976b0a767989b7752da949ab769fd7cc2d5df3158dfade7","code","year"],
    ["常用控制变量-未剔除未缩尾.dta",59300,104,"e766518c4b809c00ce2415bbeec9748f794e47dabbbde198f7cc40ba7b7947df","Stkcd","year"]
  ];
  if(!samples.every(([file])=>existsSync(new URL("../样本/"+file,import.meta.url)))){
    t.skip("Optional gitignored 样本/*.dta fixture not present");
    return;
  }
  const entries=[];
  for(const [file,n,k,hash,id] of samples){
    const b=await readFile(new URL("../样本/"+file,import.meta.url));
    const table=FinData.stataTable(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
    assert.equal(table.rowCount,n); assert.equal(table.columns.length,k);
    assert.equal(createHash("sha256").update(table.columns.join("\0")).digest("hex"),hash);
    const rows=table.readRows(0,24);
    if(file.includes("CScore")) {
      // Independent pandas.read_stata values, including a binary32 promoted to binary64.
      for(const [i,field,value] of [[17,"Growth",0.6903552412986755],[0,"CashFlow",0.04836786538362503],[7,"Inst",0.6872849999999999]])
        assert.equal(Number(rows[i][table.columns.indexOf(field)]),value);
    }
    assert.equal(rows[0][table.columns.indexOf(id)],"000001");
    assert.equal(table.readRows(n-1,10).length,1);
    entries.push({name:file,columns:table.columns,meta:table.meta,sample:rows,
      numericColumns:table.columns.filter(c=>table.meta.storageTypes[c]>=65526)});
  }
  assert.equal(entries[2].meta.labels.Stkcd,"企业代码");
  for(let i=0;i<3;i++){
    for(const rest of [[(i+1)%3,(i+2)%3],[(i+2)%3,(i+1)%3]]){
      const {keys,mappings}=FinStore.recommend([entries[i],...rest.map(j=>entries[j])]);
      assert.deepEqual(keys,samples[i].slice(4));
      assert.ok(mappings.every(row=>row.length===new Set(row).size));
    }
  }
});

const prices=Array.from({length:150},(_,i)=>({close:100+0.1*i+Math.sin(i/3),high:103+0.1*i,low:97+0.1*i,volume:1000+i}));
test("指标库每条输出线经过预热有值，截断未来数据不改变历史",()=>{
  for(const spec of FinTechnical.catalog) for(const line of spec.lines){
    const e=FinTechnical.expr(spec.id,line);
    const values=FinIndicators.calculate(e,prices);
    assert.equal(values.length,prices.length);
    assert.ok(values.some(Number.isFinite),spec.id+" "+line);
    assert.deepEqual(values.slice(0,80),FinIndicators.calculate(e,prices.slice(0,80)));
  }
  for(const [style] of FinStrategyAgent.styleOptions){
    const plan=FinStrategyAgent.guidedPlan({style,pace:"medium",asset:"current",risk:"medium"});
    assert.ok(FinStrategyAgent.validate(plan.params.rules));
    const signal=FinStrategyAgent.compile(plan.params.rules,prices);
    assert.ok([0,1].includes(signal(100,0,false)));
  }
});
test("KDJ 与真实波幅使用高低价，量价指标不会从收盘价伪造量",()=>{
  const flat=Array.from({length:36},()=>({close:10,high:11,low:9,volume:100}));
  assert.equal(FinTechnical.series({id:"kdj",line:"J"},flat).at(-1),50);
  assert.equal(FinTechnical.series({id:"atr"},flat).at(-1),2);
  assert.equal(FinTechnical.series({id:"macd",line:"柱"},flat).at(-1),0);
  assert.throws(()=>FinTechnical.series({id:"mfi"},[{close:10}]),/最高价/);
});
test("推荐限制在论文和现有字段的交集，同时保护结局、处理及构造项",async()=>{
  const ds={numericColumns:["CScore","DID","Size","Lev","Growth","CashFlow","Inst","dummy"],meta:{labels:{Inst:"机构投资者持股比例"}}};
  const d={x:"DID",y:"CScore",question:"会计稳健性与政策认定",tests:{}};
  const base=FinControlPapers.suggest(ds,d);
  assert.deepEqual(base.items.map(i=>i.field),["Growth","CashFlow","Inst"]);
  const api={getStatus:()=>({enabled:true}),parseLooseJSON:JSON.parse,chat:async()=>({text:JSON.stringify({items:[
    {field:"dummy",reason:"错误依据",quote:"absent"},{field:"Inst",reason:"研究设定中控制机构持股",quote:"institutional ownership"}
  ]})})};
  const out=await FinControlPapers.recommend(ds,{...d,controlDoi:"10.1016/j.jacceco.2007.01.005",controlExcerpt:"The specification controls for institutional ownership."},api);
  assert.deepEqual(out.items.map(i=>i.field),["Inst"]);
});
