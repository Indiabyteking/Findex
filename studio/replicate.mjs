import { readFile } from "node:fs/promises";
import "./dist/analytics.js";

const file = process.argv[2];
if (!file) throw Error("用法：node studio/replicate.mjs Findex-study.json");
const {version, data, design, checks} = JSON.parse(await readFile(file, "utf8"));
if (version !== 1 || !Array.isArray(checks)) throw Error("无法识别复现数据格式。");
const A = globalThis.FinAnalytics;
const audit = A.auditDataset(data, design);
const suite = A.runBaselineSuite(data, design);
const extras = Object.fromEntries(checks.map(key => [key, A.runResearchCheck(key, data, design)]));
console.log(JSON.stringify({audit, baseline: suite.columns.map(({label,model}) => ({
  label, n:model.n, seType:model.seType, adjustedR2:model.adjustedR2, terms:model.terms
})), extras}, null, 2));
