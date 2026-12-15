import {readFile} from "node:fs/promises";
import path from "node:path";
import "./dist/parsers.js";
import "./dist/analytics.js";
import "./dist/empirical-methods.js";

const [spec,...files]=process.argv.slice(2);
if(!spec||!files.length) throw Error("用法：node studio/replay-desk.mjs 模型复核.json 回归输入表.csv [其他输入表.dta]");
const task=JSON.parse((await readFile(spec,"utf8")).replace(/^\uFEFF/,""));
if(task.version!==1||!Array.isArray(task.recipes)||!task.recipes.length)throw Error("无法识别模型复核文件。");
const data=new Map();
const sameInput=new Set(task.recipes.map(r=>r.input)).size===1;
for(const recipe of task.recipes){
  if(recipe.version!==1||!["estimate","compare"].includes(recipe.operation)||!Array.isArray(recipe.expected))throw Error("模型规格无效。");
  const file=files.find(f=>[recipe.input,recipe.input+".csv"].includes(path.basename(f)))||(sameInput&&files.length===1?files[0]:null);
  if(!file)throw Error("需要提供回归输入表："+recipe.input);
  if(!data.has(file)){
    const raw=await readFile(file);
    data.set(file,await FinData.parseFile(new File([raw],path.basename(file))));
  }
  const result=FinEmpirical.fit(data.get(file),recipe.parameters,recipe.operation==="compare");
  if(!result.estimable||result.complete!==recipe.complete||result.models.length!==recipe.expected.length)throw Error(recipe.input+" 样本或规格数与记录不同。");
  for(const [i,m] of result.models.entries()){
    const exp=recipe.expected[i],near=(v,w)=>Number.isFinite(v)&&Number.isFinite(w)&&Math.abs(v-w)<=1e-8*Math.max(1,Math.abs(w));
    if(m.label!==exp.label||m.n!==exp.n||!near(m.coefficient,exp.coefficient)||!near(m.se,exp.se))throw Error(recipe.input+" 的 "+m.label+" 与保存值不同。");
    console.log(recipe.input,m.label,"N="+m.n,"beta="+m.coefficient,"SE="+m.se);
  }
}
