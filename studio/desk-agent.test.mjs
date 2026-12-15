import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtemp, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import "./dist/parsers.js";
import "./dist/analytics.js";
import "./dist/stocks-catalog.js";
import "./dist/stocks.js";
import "./dist/market.js";
import "./dist/empirical-methods.js";
import "./dist/desk-tools.js";
import "./dist/desk-skills.js";
import "./dist/desk-harness.js";
import "./dist/desk-agent.js";

const signal=()=>new AbortController().signal;
const ask=text=>({role:"user",text});
function model(respond) {
  return {ready:Promise.resolve(),getStatus:()=>({enabled:true,label:"fixture"}),
    parseLooseJSON:JSON.parse,chat:async messages=>({text:JSON.stringify(respond(messages))})};
}
const store={async *blocks(t){yield t.data;}};

test("算式保留百分数、指数结合方向和一元负号的优先级",()=>{
  assert.equal(FinDeskTools.calc("10000 × (1 + 5%) ^ 3"),11576.25);
  assert.equal(FinDeskTools.calc("-2^3^2"),-512);
  assert.equal(FinDeskTools.calc("2^-2"),0.25);
  assert.throws(()=>FinDeskTools.calc("1/0"));
});

test("直接改稿可以读取上一轮交付的完整短文",async()=>{
  const messages=[ask("写一份通知"),{role:"assistant",text:"见文稿。",document:{name:"通知.md",body:"周四下午在三楼集合。"}},ask("把地点改到五楼")];
  const api=model(history=>{
    assert.match(history.at(-2).content,/周四下午在三楼集合/);
    return {type:"answer",text:"已修改地点。",document:{name:"通知.md",body:"周四下午在五楼集合。"}};
  });
  const r=await FinDeskAgent.run({messages,api,tables:new Map(),signal:signal()});
  assert.equal(r.document.body,"周四下午在五楼集合。");
  assert.equal(r.trace.length,0);
});

test("出错的工具调用可以修正参数，答复使用真实观察值",async()=>{
  const api=model(history=>{
    const last=history.at(-1).content;
    if(last.startsWith("tool_error"))return {type:"tool",name:"calculate",args:{expression:"120/4"}};
    if(last.startsWith("observation")){
      assert.match(last,/"value":30/);
      return {type:"answer",text:"每份 30 元。"};
    }
    return {type:"tool",name:"calculate",args:{expression:"120/0"}};
  });
  const r=await FinDeskAgent.run({messages:[ask("把预算分成四份")],api,tables:new Map(),signal:signal()});
  assert.deepEqual(r.trace.map(s=>s.state),["error","done"]);
  assert.equal(r.text,"每份 30 元。");
});

test("用户停止后无需继续执行模型给出的工具",async()=>{
  const controller=new AbortController();
  const api=model(()=>{controller.abort();return {type:"tool",name:"calculate",args:{expression:"1+1"}};});
  await assert.rejects(FinDeskAgent.run({messages:[ask("替我计算")],api,signal:controller.signal,tables:new Map(),execute:()=>assert.fail("已取消")}),{name:"AbortError"});
});

test("宽表按页列出后部字段，工具拒绝对话外的资料",async()=>{
  globalThis.FinStore=store;
  const columns=Array.from({length:130},(_,i)=>"指标"+(i+1));
  const table={columns,rowCount:2,name:"宽表",data:[columns.map((_,i)=>i),columns.map(()=>null)]};
  const ctx={signal:signal(),tables:new Map([["T1",table]])};
  const result=await FinDeskTools.execute("inspect",{table:"T1",offset:120},ctx);
  assert.deepEqual(result.fields.map(f=>f.field),columns.slice(120));
  assert.equal(result.fields.at(-1).missing,1);
  assert.equal(result.nextOffset,null);
  await assert.rejects(FinDeskTools.execute("inspect",{table:"T2"},ctx),/本对话/);
});

test("识别多个处理批次、逆转、缺失和重复键",async()=>{
  globalThis.FinStore=store;
  const data=[[1,0,0],[1,1,1],[1,2,1],[2,0,0],[2,2,1],[3,0,1],[3,1,0],[4,0,null]];
  const table={columns:["firm","year","d"],rowCount:data.length,name:"面板",data};
  const a={id:"firm",time:"year",treatment:"d"};
  const p=await FinEmpirical.panel(table,a,signal());
  assert.deepEqual(p.observedOnsets,{1:1,2:1});assert.equal(p.reversingEntities,1);
  assert.equal(p.entitiesWithMissingTreatment,1);assert.equal(p.balanced,false);
  const duplicate=await FinEmpirical.panel({...table,data:[...data,data[0]],rowCount:data.length+1},a,signal());
  assert.equal(duplicate.duplicateKeys,1);assert.equal(duplicate.observedOnsets,undefined);
});

test("共同样本估计可从导出文件复算，输入变动会使复核失败",async()=>{
  globalThis.FinStore=store;
  const data=[];
  for(let i=0;i<8;i++)for(let t=0;t<6;t++){
    const d=Number(i<5 && t>=2+i%3),size=(i+2)*(t+3)%11;
    data.push([i+1,2010+t,3+d*2+.45*size+i*.7+t*.4+(i+t)%3/20,d,size]);
  }
  data[0][4]=null;
  const table={columns:["firm","year","y","d","size"],rowCount:data.length,name:"teaching.csv",data};
  const ctx={signal:signal(),tables:new Map([["T1",table]]),recipes:[]};
  const r=await FinDeskTools.execute("compare",{table:"T1",y:"y",x:"d",controls:["size"],entity:"firm",time:"year",cluster:"firm"},ctx);
  assert.deepEqual(r.models.map(m=>m.n),[47,47,47]);assert.ok(Math.abs(r.models.at(-1).coefficient-2)<.1);
  const tmp=await mkdtemp(path.join(tmpdir(),"findex-replay-"));
  try{
    const input=path.join(tmp,table.name),recipe=path.join(tmp,"recipe.json");
    await writeFile(input,[table.columns,...data].map(row=>row.join(",")).join("\n"));
    const replay=fileURLToPath(new URL("./replay-desk.mjs",import.meta.url));
    const run=()=>execFileSync(process.execPath,[replay,recipe,input],{stdio:"pipe",encoding:"utf8"});
    await writeFile(recipe,JSON.stringify({version:1,recipes:ctx.recipes}));
    assert.match(run(),/主规格 N=47/);
    data[1][2]+=100;
    await writeFile(input,[table.columns,...data].map(row=>row.join(",")).join("\n"));
    assert.throws(run,/与保存值不同/);
  }finally{await rm(tmp,{recursive:true,force:true});}
});
