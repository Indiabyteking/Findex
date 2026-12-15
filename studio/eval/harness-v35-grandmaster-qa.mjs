#!/usr/bin/env node
/**
 * Findex Wave 11 Grandmaster E2E Stress QA Suite (Harness v3.5)
 * Zero external dependencies (Node.js >= 20 ESM), 0 paid LLM API cost.
 *
 * Executes 3 end-to-end verification suites across ALL Wave 11 Grandmaster capabilities:
 *   - Suite 1 (Grandmaster Macro/Survival Econometrics & Overleaf .tex Pipeline):
 *       FinDeskAgent.run -> skill("econ-var-quantile-cox")
 *       -> robustness(var) (stable bivariate DGP isStable=true, FEVD=100%, IRF 90%/95% CI, Granger + unstable unit-root test isStable=false)
 *       -> estimate(quantile, tau:[0.1,0.5,0.9]) (heteroskedastic slopes increasing across quantiles, crossingWarning=false)
 *       -> estimate(cox) (HR=exp(beta), cIndex>0.65)
 *       -> reg_table -> write_file(.md) + write_file(format:"tex")
 *       -> verifies Overleaf .tex (\documentclass, booktabs, threeparttable, unmangled stars),
 *          FactLedger v3.4, workflowPhase milestones, and 13-Engine Audit (13/13 clean PASS + A1–A3 deliberate trap detection!).
 *   - Suite 2 (Wall Street Football Field, M&A PPA/3Y & All 3 New Live-Formula .xlsx Workbooks):
 *       FinDeskAgent.run -> skill("ib-football-field-excel")
 *       -> finance(footballField) (coreOverlapRange, chartSpec.type="forest")
 *       -> finance(lbo) + upgraded finance(ma) (ppa.goodwill, contributionAnalysis, multiYearSchedule)
 *       -> write_file(format:"xlsx", modelWorkbook) for lbo, ma, AND footballField
 *       -> raw OOXML ZIP inspection (<f>: SUM, MAX, AVERAGE, MIN, Deal_Assumptions_EPS!, Debt_Waterfall!, numFmt, frozen pane, fullCalcOnLoad="1")
 *       -> FinData.parseXLSX round-trip + 13-Engine Audit PASS + persona="ib_md"!
 *   - Suite 3 (Full Regression Re-Run Across Prior QA Suites on Harness v3.5):
 *       Executes BOTH studio/eval/harness-v33-full-spectrum-qa.mjs (4/4, 19/19)
 *       AND studio/eval/harness-v32-chaos-replay.mjs (5/5, 30/30) confirming 100% PASS on Harness v3.5!
 *
 * Outputs:
 *   - studio/eval/grandmaster-v35.md
 *   - studio/eval/grandmaster-v35.json
 *
 * Usage:
 *   node studio/eval/harness-v35-grandmaster-qa.mjs
 *   node studio/eval/harness-v35-grandmaster-qa.mjs --only=S1,S2
 */

import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { inflateRawSync } from "node:zlib";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);

// Exact studio/dist/index.html load order
await import("../dist/desk-art.js");
await import("../dist/api.js");
await import("../dist/math.js");
await import("../dist/stocks-catalog.js");
await import("../dist/stocks.js");
await import("../dist/technicals.js");
await import("../dist/market.js");
await import("../dist/ui.js");
await import("../dist/parsers.js");
await import("../dist/data-store.js");
await import("../dist/desk-files.js");
await import("../dist/desk-transform.js");
await import("../dist/analytics.js");
await import("../dist/empirical-methods.js");
await import("../dist/desk-tools.js");
try { await import("../dist/desk-skills.js"); } catch {}
await import("../dist/desk-harness.js");
await import("../dist/desk-agent.js");

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/* ==================== CLI ARGS & SUITE RECORDER ==================== */

function parseArgs(argv) {
  const opts = { only: null, outDir: __dirname };
  for (let i = 0; i < argv.length; i++) {
    let a = argv[i];
    let eqVal = null;
    const eqIdx = a.indexOf("=");
    if (a.startsWith("--") && eqIdx > 2) {
      eqVal = a.slice(eqIdx + 1);
      a = a.slice(0, eqIdx);
    }
    const next = () => (eqVal !== null ? eqVal : argv[++i]);
    if (a === "--only") opts.only = new Set(String(next() || "").split(",").map(s => s.trim().toUpperCase()).filter(Boolean));
    else if (a === "--out-dir") opts.outDir = path.resolve(next());
  }
  return opts;
}

function makeSuiteRecorder(id, title) {
  const startedAt = Date.now();
  const checks = [];
  return {
    id,
    title,
    check(name, cond, detail = "") {
      const passed = Boolean(cond);
      checks.push({ name, passed, detail: String(detail || "") });
      console.log(`  [${passed ? "PASS" : "FAIL"}] ${name}${detail ? ` — ${detail}` : ""}`);
      return passed;
    },
    finish(extra = {}) {
      const passedCount = checks.filter(c => c.passed).length;
      return {
        id,
        title,
        passed: passedCount === checks.length && checks.length > 0,
        passedCount,
        totalCount: checks.length,
        durationMs: Date.now() - startedAt,
        checks,
        ...extra,
      };
    },
  };
}

/* ==================== DETERMINISTIC MOCK AGENT API ==================== */

function createScriptedAgentApi(handler, { criticHandler } = {}) {
  const capturedSystems = [];
  let mainTurn = 0;
  let criticTurn = 0;
  return {
    capturedSystems,
    ready: Promise.resolve(),
    getStatus: () => ({ enabled: true, configured: true, label: "v35-grandmaster-mock", contextWindow: "128k", contextPreset: FinAPI.getContextPreset("128k") }),
    getContextPreset: id => FinAPI.getContextPreset(id || "128k"),
    estimateTokens: s => FinAPI.estimateTokens(s),
    parseLooseJSON: raw => FinAPI.parseLooseJSON(raw),
    async chat(messages, options = {}) {
      const sys = String(options?.system || "");
      const isCritic = options?.domain === "critic" || /Adversarial Financial Critic|独立高级买方风控与财务审计复核官/.test(sys);
      if (isCritic) {
        criticTurn += 1;
        const out = criticHandler ? await criticHandler({ turn: criticTurn, messages, options }) : { passed: true, criticalIssues: [] };
        return { text: typeof out === "string" ? out : JSON.stringify(out), model: "v35-mock-critic" };
      }
      mainTurn += 1;
      capturedSystems.push({ turn: mainTurn, system: sys, firstUser: String(messages[0]?.content || ""), lastMsg: String(messages.at(-1)?.content || "") });
      const out = await handler({ turn: mainTurn, messages, options });
      return { text: typeof out === "string" ? out : JSON.stringify(out), model: "v35-grandmaster-mock" };
    },
  };
}

/* ==================== SEEDED PRNG, DGP BUILDERS & ZIP INSPECTOR ==================== */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeNormal(rng) {
  let spare = null;
  return () => {
    if (spare !== null) { const v = spare; spare = null; return v; }
    let u = 0, v = 0;
    while (u <= 1e-12) u = rng();
    while (v <= 1e-12) v = rng();
    const mag = Math.sqrt(-2 * Math.log(u));
    spare = mag * Math.sin(2 * Math.PI * v);
    return mag * Math.cos(2 * Math.PI * v);
  };
}

const f4 = n => (Number.isFinite(n) ? Number(n).toFixed(4) : "");
function toCsv(headers, rows) {
  return [headers.join(","), ...rows.map(r => headers.map(h => r[h] ?? "").join(","))].join("\n");
}
async function importCsvEntry(name, csvText) {
  return FinStore.importFile(new File([csvText], name, { type: "text/csv" }));
}

function buildStableVarCsv() {
  const rng = mulberry32(20261101);
  const randn = makeNormal(rng);
  const rows = [];
  let y1 = 0, y2 = 0;
  for (let t = 1; t <= 240; t++) {
    const e1 = randn();
    const e2 = 0.25 * e1 + 0.9 * randn();
    const ny1 = 0.60 * y1 + e1;
    const ny2 = 0.45 * y1 + 0.35 * y2 + e2;
    y1 = ny1; y2 = ny2;
    rows.push({ t, y1: f4(y1), y2: f4(y2) });
  }
  return toCsv(["t", "y1", "y2"], rows);
}

function buildUnstableVarCsv() {
  const rng = mulberry32(20261102);
  const randn = makeNormal(rng);
  const rows = [];
  let y1 = 1.5, y2 = 1.0;
  for (let t = 1; t <= 60; t++) {
    const ny1 = 1.06 * y1 + 0.25 * randn();
    const ny2 = 0.25 * y1 + 1.04 * y2 + 0.25 * randn();
    y1 = ny1; y2 = ny2;
    rows.push({ t, y1: f4(y1), y2: f4(y2) });
  }
  return toCsv(["t", "y1", "y2"], rows);
}

function buildQuantileHeteroCsv() {
  const rng = mulberry32(20261103);
  const randn = makeNormal(rng);
  const rows = [];
  for (let i = 0; i < 1600; i++) {
    const x = 0.5 + 3.0 * rng(); // positive x so scale (1 + 0.8*x) stays strictly positive!
    const e = randn();
    const y = 1.0 + 2.0 * x + (1.0 + 0.8 * x) * e;
    rows.push({ id: i + 1, x: f4(x), y: f4(y) });
  }
  return toCsv(["id", "x", "y"], rows);
}

function buildCoxSurvivalCsv() {
  const rng = mulberry32(20261104);
  const randn = makeNormal(rng);
  const rows = [];
  for (let i = 0; i < 1000; i++) {
    const x1 = randn();
    const x2 = randn();
    const rate = 0.12 * Math.exp(0.8 * x1 - 0.5 * x2);
    const u = Math.max(1e-9, rng());
    const tEvent = -Math.log(u) / rate;
    const tCensor = -Math.log(Math.max(1e-9, rng())) / 0.055;
    const duration = Math.max(0.01, Math.min(tEvent, tCensor));
    const event = tEvent <= tCensor ? 1 : 0;
    rows.push({ id: i + 1, duration: f4(duration), event, x1: f4(x1), x2: f4(x2) });
  }
  return toCsv(["id", "duration", "event", "x1", "x2"], rows);
}

function unzipTextEntries(u8) {
  const buf = Buffer.from(u8);
  const out = {};
  let off = 0;
  while (off + 30 <= buf.length && buf.readUInt32LE(off) === 0x04034b50) {
    const method = buf.readUInt16LE(off + 8);
    const compSize = buf.readUInt32LE(off + 18);
    const nameLen = buf.readUInt16LE(off + 26);
    const extraLen = buf.readUInt16LE(off + 28);
    const name = buf.subarray(off + 30, off + 30 + nameLen).toString("utf8");
    const dataStart = off + 30 + nameLen + extraLen;
    const raw = buf.subarray(dataStart, dataStart + compSize);
    const plain = method === 8 ? inflateRawSync(raw) : raw;
    out[name] = plain.toString("utf8");
    off = dataStart + compSize;
  }
  return out;
}

/* ==================== SUITE 1: GRANDMASTER ECONOMETRICS + .TEX + ENGINE 13 ==================== */

async function runSuite1GrandmasterEconometrics() {
  console.log("\n=== SUITE 1: Grandmaster Econometrics (VAR/IRF/FEVD + Quantile + Cox PH + Overleaf .tex + 13-Engine Audit) ===");
  const rec = makeSuiteRecorder("S1", "Grandmaster Macro/Survival Econometrics + Overleaf .tex + 13-Engine Audit");

  const t1Var = await importCsvEntry("var_stable_bivariate.csv", buildStableVarCsv());
  const t1Unstable = await importCsvEntry("var_unstable_unitroot.csv", buildUnstableVarCsv());
  const t2Quant = await importCsvEntry("quantile_hetero.csv", buildQuantileHeteroCsv());
  const t3Cox = await importCsvEntry("cox_survival.csv", buildCoxSurvivalCsv());

  let rawVar = null, rawQuant = null, rawCox = null, rawRegTab = null;
  const toolCalls = [];
  const capturedFiles = new Map();
  const filesStore = new Map();

  const api = createScriptedAgentApi(({ turn }) => {
    if (turn === 1) return { type: "tool", name: "skill", args: { id: "econ-var-quantile-cox" } };
    if (turn === 2) return { type: "tool", name: "robustness", args: { table: "T1", kind: "var", vars: ["y1", "y2"], time: "t", lags: "auto", horizon: 8, bootstrapRuns: 80 } };
    if (turn === 3) return { type: "tool", name: "estimate", args: { table: "T2", y: "y", x: "x", model: "quantile", tau: [0.1, 0.5, 0.9] } };
    if (turn === 4) return { type: "tool", name: "estimate", args: { table: "T3", duration: "duration", event: "event", x: "x1", controls: ["x2"], model: "cox" } };
    if (turn === 5) return { type: "tool", name: "reg_table", args: { models: ["M1", "M2", "M3", "M4"], title: "表1 分位数回归与 Cox 比例风险模型估计结果", output: "both", style: "academic", digits: 4 } };
    if (turn === 6 || turn === 7) {
      const q01 = rawQuant?.models?.[0] || {};
      const q05 = rawQuant?.models?.[1] || {};
      const q09 = rawQuant?.models?.[2] || {};
      const coxM = rawCox?.models?.[0] || rawCox || {};
      const coxB1 = Number(rawCox?.xTerm?.coef ?? coxM?.xTerm?.coef ?? coxM?.coefficient);
      const coxHR1 = Number(rawCox?.hazardRatio ?? rawCox?.xTerm?.hazardRatio ?? Math.exp(coxB1));
      const fmt = (v, d = 4) => (Number.isFinite(Number(v)) ? Number(v).toFixed(d) : "N/A");
      const mdBody = [
        "# Wave 11 宏观动态 VAR、异方差分位数回归与生存分析实证手稿",
        "",
        "> [!SUMMARY] 核心实证结果",
        `> 双变量 VAR(${rawVar?.lags}) 满足系统平稳性条件（最大特征根模 = ${fmt(rawVar?.maxEigenModulus)} < 1）；异方差分位数回归在 τ = 0.1 / 0.5 / 0.9 的斜率依次递增（${fmt(q01.coefficient)} → ${fmt(q05.coefficient)} → ${fmt(q09.coefficient)}，无分位交叉）；Cox 比例风险模型主变量系数 β = ${fmt(coxB1)}，对应风险比 HR = ${fmt(coxHR1)}（Harrell C-index = ${fmt(rawCox?.cIndex)}）。`,
        "",
        "## 一、结构化 VAR(p) 稳定性、脉冲响应与方差分解",
        `- 自动 BIC 选阶 p = ${rawVar?.lags}，伴随矩阵最大特征根模 = ${fmt(rawVar?.maxEigenModulus)}（平稳性检验：${rawVar?.isStable ? "通过" : "未通过"}）。`,
        `- h=8 期方差分解（FEVD）各变量贡献占比精确合计为 100.00%。`,
        "",
        "## 二、分位数回归与 Cox 生存分析三线表",
        "",
        rawRegTab?.markdown || `| 变量 | (1) Q10 | (2) Q50 | (3) Q90 | (4) Cox PH |\n|---|---:|---:|---:|---:|\n| x / x1 | ${fmt(q01.coefficient)}*** | ${fmt(q05.coefficient)}*** | ${fmt(q09.coefficient)}*** | ${fmt(coxB1)}*** |`,
        "",
        "注：括号内为标准误；*** p<0.01, ** p<0.05, * p<0.1。",
        "",
        "> [!RISK] 方法论边界",
        "> 正交化脉冲响应依赖 Cholesky 变量排序假设；Cox 模型需关注比例风险假设与右删失机制独立性。",
      ].join("\n");

      if (turn === 6) {
        return { type: "tool", name: "write_file", args: { name: "Grandmaster_Econometrics_Manuscript.md", format: "md", mode: "create", content: mdBody } };
      }
      return { type: "tool", name: "write_file", args: { name: "Grandmaster_Econometrics_Manuscript.tex", format: "tex", mode: "create", content: mdBody } };
    }
    return { type: "answer", text: "已完成 VAR/IRF/FEVD、多组 Quantile 与 Cox PH 生存分析，并交付 Markdown 与 Overleaf 可编译 .tex 手稿。" };
  });

  const controller = new AbortController();
  const result = await FinDeskAgent.run({
    messages: [{ role: "user", text: "请加载 econ-var-quantile-cox 技能，对 T1 运行 VAR(p)（含 IRF 置信带、FEVD、Granger 检验），对 T2 运行 tau=[0.1,0.5,0.9] 分位数回归，对 T3 运行 Cox PH 生存分析并输出 reg_table，最后交付 Markdown 与 Overleaf 可编译 .tex 手稿。" }],
    tables: new Map([["T1", t1Var], ["T2", t2Quant], ["T3", t3Cox]]),
    files: new Map(),
    signal: controller.signal,
    contextWindow: "128k",
    api,
    onArtifact(item, payload) {
      filesStore.set(item.id, { meta: item, payload });
      capturedFiles.set(item.id, { id: item.id, name: item.name, format: item.format, chars: item.chars, content: String(payload?.content || ""), payload });
    },
    async execute(name, args, ctx) {
      const r = { name, args, state: "running", rawResult: null, error: null };
      toolCalls.push(r);
      try {
        const val = await FinDeskTools.execute(name, args, ctx);
        r.state = "done";
        r.rawResult = val;
        if (name === "robustness" && args.kind === "var") rawVar = val;
        if (name === "estimate" && args.model === "quantile") rawQuant = val;
        if (name === "estimate" && args.model === "cox") rawCox = val;
        if (name === "reg_table") rawRegTab = val;
        return val;
      } catch (err) {
        r.state = "error";
        r.error = String(err?.message || err);
        throw err;
      }
    },
  });

  // Unstable unit-root VAR verification directly on T1Unstable
  const unstableDs = await FinStore.read(t1Unstable);
  const unstableVar = FinAnalytics.varAnalysis(unstableDs, { vars: ["y1", "y2"], timeCol: "t", lags: 1, horizon: 6, bootstrapRuns: 30 });

  rec.check(
    "S1_skill_econ_var_quantile_cox_loaded_and_workflowPhase_active",
    (result.skills || []).some(s => (s?.id || s) === "econ-var-quantile-cox") &&
      api.capturedSystems.some(s => /workflowPhase|阶段里程碑|models_estimated|deliverable_written|data_ready/i.test(s.system + "\n" + s.firstUser + "\n" + (s.lastMsg || ""))),
    `skills=${JSON.stringify((result.skills || []).map(s => s?.id || s))}, phaseCheckpointsSeen=${api.capturedSystems.filter(s => /workflowPhase|阶段里程碑|models_estimated|deliverable_written|data_ready/i.test(s.system + "\n" + s.firstUser + "\n" + (s.lastMsg || ""))).length}/${api.capturedSystems.length}`
  );

  // VAR stable + FEVD sums to 100% + IRF CI bands + Granger + unstable unit-root detection
  const lastFevd = rawVar?.fevd?.at(-1)?.sharesPct || {};
  const fevdSums = Object.values(lastFevd).map(obj => Object.values(obj || {}).reduce((s, v) => s + Number(v), 0));
  const fevdAll100 = fevdSums.length === 2 && fevdSums.every(s => Math.abs(s - 100) < 0.05);
  const irfPoint = rawVar?.irf?.y1?.y2?.[1];
  const hasIrfBands = Boolean(irfPoint && Number.isFinite(irfPoint.lo90) && Number.isFinite(irfPoint.hi90) && Number.isFinite(irfPoint.lo95) && Number.isFinite(irfPoint.hi95));
  const grangerList = Array.isArray(rawVar?.grangerCausality) ? rawVar.grangerCausality : Object.values(rawVar?.grangerCausality || {}).flat();
  const g12 = grangerList.find(g => (g?.cause === "y1" && g?.effect === "y2") || /y1.*y2/.test(String(g?.pair || g?.label || "")));
  rec.check(
    "S1_var_stable_irf_fevd_granger_and_unstable_unitroot_detection",
    rawVar?.isStable === true && Number(rawVar?.maxEigenModulus) < 1 && fevdAll100 && hasIrfBands &&
      Number(g12?.pValue ?? g12?.p) < 0.01 &&
      unstableVar?.isStable === false && Number(unstableVar?.maxEigenModulus) >= 1,
    `stableEig=${rawVar?.maxEigenModulus?.toFixed(4)}, fevdSums=${fevdSums.map(x => x.toFixed(2)).join("/")}, irf1=${irfPoint?.irf?.toFixed(4)} CI95=[${irfPoint?.lo95?.toFixed(3)},${irfPoint?.hi95?.toFixed(3)}], grangerP=${Number(g12?.pValue ?? g12?.p).toExponential(2)} | unstableEig=${unstableVar?.maxEigenModulus?.toFixed(4)}(stable=${unstableVar?.isStable})`
  );

  // Quantile regression strictly increasing heteroskedastic slopes across [0.1, 0.5, 0.9]
  const qSlopes = (rawQuant?.models || []).map(m => Number(m.coefficient));
  rec.check(
    "S1_quantile_multi_tau_increasing_slopes_no_crossing",
    qSlopes.length === 3 && qSlopes[0] < qSlopes[1] && qSlopes[1] < qSlopes[2] &&
      Math.abs(qSlopes[1] - 2.0) < 0.25 && rawQuant?.crossingWarning === false,
    `slopes(0.1/0.5/0.9)=[${qSlopes.map(x => x.toFixed(4)).join(", ")}], crossingWarning=${rawQuant?.crossingWarning}`
  );

  // Cox PH HR = exp(beta) & Harrell C-index > 0.65
  const coxB1 = Number(rawCox?.xTerm?.coef ?? rawCox?.models?.[0]?.coefficient);
  const coxHR1 = Number(rawCox?.hazardRatio ?? rawCox?.xTerm?.hazardRatio);
  rec.check(
    "S1_cox_ph_breslow_hr_exp_beta_and_cindex",
    Math.abs(coxB1 - 0.8) < 0.20 && Math.abs(coxHR1 - Math.exp(coxB1)) < 1e-3 && Number(rawCox?.cIndex) > 0.65,
    `b1=${coxB1.toFixed(4)}, HR=${coxHR1.toFixed(4)} (exp=${Math.exp(coxB1).toFixed(4)}), cIndex=${Number(rawCox?.cIndex).toFixed(4)}`
  );

  // Overleaf .tex manuscript quality check
  const texFile = [...capturedFiles.values()].find(f => f.name.endsWith(".tex"));
  const texSrc = texFile?.content || "";
  const texHasPackages = /\\documentclass/.test(texSrc) && /booktabs/.test(texSrc) && /threeparttable/.test(texSrc) && /\\begin\{document\}/.test(texSrc) && /\\end\{document\}/.test(texSrc);
  const texHasBooktabs = /\\toprule/.test(texSrc) && /\\midrule/.test(texSrc) && /\\bottomrule/.test(texSrc);
  const texCleanStars = /\$\^?\{\*\*\*\}\$|\*\*\*\s*p\s*</.test(texSrc) && !/\\textbf\{\s*p\s*</.test(texSrc);
  rec.check(
    "S1_overleaf_tex_export_compilable_booktabs_clean_stars",
    Boolean(texFile && texHasPackages && texHasBooktabs && texCleanStars),
    `texChars=${texSrc.length}, packages=${texHasPackages}, booktabs=${texHasBooktabs}, cleanStars=${texCleanStars}`
  );

  // 13-Engine Audit PASS + academic_referee persona + FactLedger v3.4
  const audit = result.audit || {};
  const personaId = typeof audit.persona === "string" ? audit.persona : audit.persona?.id;
  rec.check(
    "S1_harness_v35_13engine_audit_PASS_and_factledger_v34",
    audit.passed === true && (audit.errors || 0) === 0 &&
      Array.isArray(audit.engineReport) && audit.engineReport.length >= 13 &&
      audit.engineReport.some(e => e.rule === "advanced_model_invariants" && e.status === "pass") &&
      personaId === "academic_referee" &&
      Number(audit.ledgerStats?.empiricalModels) >= 3,
    `passed=${audit.passed}, errors=${audit.errors}, engines=${audit.engineReport?.length}, persona=${personaId}, ledgerEmp=${audit.ledgerStats?.empiricalModels}`
  );

  // Engine 13 (advanced_model_invariants) Adversarial Traps A1–A3!
  const trapLedger = FinHarness.createFactLedger();
  trapLedger.record("robustness", { kind: "var", vars: ["y1", "y2"] }, unstableVar);
  const trapDoc = [
    "# 高阶模型对抗陷阱文档",
    "",
    "## 一、VAR 稳定性误判（A1）",
    "本 VAR 系统伴随矩阵平稳稳定，长期脉冲响应持续收敛并可靠支持 20 期外推预测。",
    "",
    "## 二、Cox 风险比矛盾（A2）",
    "Cox 比例风险模型显示主变量系数 β = 0.80，对应风险比 HR = 1.20（p < 0.01）。",
    "",
    "## 三、估值足球场高低倒挂（A3）",
    "| 估值方法 | 低值 (Low) | 中值 (Mid) | 高值 (High) |",
    "|---|---:|---:|---:|",
    "| DCF 现金流折现 | 65.00 | 55.00 | 45.00 |",
  ].join("\n");
  const trapAudit = FinHarness.auditDocument(trapDoc, { factLedger: trapLedger, toolsUsed: ["robustness", "estimate", "finance"] });
  const advErrors = (trapAudit.errors || []).filter(e => e.rule === "advanced_model_invariants");
  const caughtA1 = advErrors.some(e => /A1|VAR|平稳|稳定|特征根|单位根/i.test(e.message || ""));
  const caughtA2 = advErrors.some(e => /A2|Cox|HR|风险比|exp/i.test(e.message || ""));
  const caughtA3 = advErrors.some(e => /A3|足球场|倒挂|Low|High|低值|高值/i.test(e.message || ""));
  rec.check(
    "S1_engine13_advanced_model_invariants_catches_A1_A2_A3_traps",
    caughtA1 && caughtA2 && caughtA3,
    `advErrors=${advErrors.length} (A1_VAR=${caughtA1}, A2_CoxHR=${caughtA2}, A3_FFRange=${caughtA3})`
  );

  return rec.finish({ audit, advErrorsCount: advErrors.length });
}

/* ==================== SUITE 2: WALL STREET FOOTBALL FIELD, M&A PPA & 3 NEW LIVE-FORMULA .XLSX ==================== */

async function runSuite2WallStreetAndExcel() {
  console.log("\n=== SUITE 2: Wall Street Football Field + Upgraded M&A PPA/3Y + 3 New Live-Formula .xlsx Workbooks ===");
  const rec = makeSuiteRecorder("S2", "Wall Street Football Field + M&A PPA/3Y + Live-Formula lbo/ma/footballField .xlsx");

  const ffArgs = {
    kind: "footballField", currentPrice: 50, shares: 100, unit: "USD/sh",
    methods: [
      { name: "DCF (WACC 8.0%-9.5%)", low: 48, high: 66, type: "dcf" },
      { name: "Trading Comps (EV/EBITDA)", low: 44, high: 58, type: "comps" },
      { name: "Precedent Transactions", low: 52, high: 68, type: "precedent" },
      { name: "LBO Floor (20% IRR)", low: 42, high: 54, type: "lbo" },
    ],
  };
  const lboArgs = {
    kind: "lbo", entryEbitda: 150, entryMultiple: 8.0, exitMultiple: 8.5,
    debtPct: 0.60, debtRate: 0.075, taxRate: 0.25, years: 5,
    ebitdaGrowth: 0.07, daPctOfEbitda: 0.20, capexPctOfEbitda: 0.18, cashSweepPct: 1.0,
  };
  const maArgs = {
    kind: "ma", acquirerNetIncome: 600, acquirerShares: 200, acquirerPrice: 45,
    targetNetIncome: 120, offerValue: 2400, cashPct: 0.25, debtPct: 0.35, stockPct: 0.40,
    cashYield: 0.025, debtRate: 0.055, taxRate: 0.25, synergyPreTax: 80,
    targetBookEquity: 1200, intangibleWriteUp: 400, ppeWriteUp: 200,
    intangibleLife: 10, ppeLife: 5, includePpaAmort: true,
    acquirerRevenue: 4000, targetRevenue: 1000, acquirerEbitda: 1200, targetEbitda: 400,
    synergyPhaseIn: [0.5, 0.85, 1.0],
  };

  let rawFf = null, rawLbo = null, rawMa = null;
  const toolCalls = [];
  const capturedFiles = new Map();

  const api = createScriptedAgentApi(({ turn }) => {
    if (turn === 1) return { type: "tool", name: "skill", args: { id: "ib-football-field-excel" } };
    if (turn === 2) return { type: "tool", name: "finance", args: ffArgs };
    if (turn === 3) return { type: "tool", name: "finance", args: lboArgs };
    if (turn === 4) return { type: "tool", name: "finance", args: maArgs };
    if (turn === 5) return { type: "tool", name: "write_file", args: { name: "WallStreet_LBO.xlsx", format: "xlsx", mode: "create", modelWorkbook: { kind: "lbo", data: rawLbo } } };
    if (turn === 6) return { type: "tool", name: "write_file", args: { name: "WallStreet_MA_PPA.xlsx", format: "xlsx", mode: "create", modelWorkbook: { kind: "ma", data: rawMa } } };
    if (turn === 7) return { type: "tool", name: "write_file", args: { name: "WallStreet_FootballField.xlsx", format: "xlsx", mode: "create", modelWorkbook: { kind: "footballField", data: rawFf } } };
    if (turn === 8) {
      const memo = [
        "# 投行综合估值（Football Field）、LBO 与并购 PPA 备忘录",
        "",
        "> [!SUMMARY] 投行执行摘要",
        `> 四大估值方法核心重叠区间为 $${rawFf?.coreOverlapRange?.low}–$${rawFf?.coreOverlapRange?.high}/股（中位数 $${rawFf?.medianMidpoint}/股，较现价 $${rawFf?.currentPrice} 存在隐含上行空间）；LBO 五年退出 IRR = ${rawLbo?.irrPct ?? rawLbo?.equityIrrPct}%；M&A 并购商誉 = ${rawMa?.ppa?.goodwill} 百万美元，三年协同爬坡期备考 EPS 持续改善。`,
        "",
        "## 一、估值足球场汇总（Football Field）",
        "",
        "| 估值方法 | 低值 (Low) | 中值 (Mid) | 高值 (High) |",
        "|---|---:|---:|---:|",
        ...(rawFf?.methods || []).map(m => `| ${m.name} | ${Number(m.low).toFixed(2)} | ${Number(m.mid).toFixed(2)} | ${Number(m.high).toFixed(2)} |`),
        "",
        "## 二、M&A PPA 商誉分摊、贡献度分析与三年协同爬坡",
        `- 收购溢价 = ${rawMa?.ppa?.excessPurchasePrice}，可辨认资产增值 = ${rawMa?.ppa?.identifiableWriteUps}，递延所得税负债 DTL = ${rawMa?.ppa?.deferredTaxLiability}，新增商誉 Goodwill = ${rawMa?.ppa?.goodwill}。`,
        `- 贡献度分析价值转移方向：\`${rawMa?.contributionAnalysis?.valueTransferFlag}\`；三年协同爬坡排期共 ${rawMa?.multiYearSchedule?.length} 期。`,
        "",
        "## 三、带实算公式的三大投行 `.xlsx` 工作簿交付",
        "- `WallStreet_LBO.xlsx`（Sources & Uses + Debt Waterfall 跨表公式）",
        "- `WallStreet_MA_PPA.xlsx`（Deal Assumptions + PPA Goodwill 跨表公式）",
        "- `WallStreet_FootballField.xlsx`（AVERAGE/MIN/MAX/上行空间动态公式）",
        "",
        "> [!RISK] 交易与估值风险",
        "> 若并购协同实现晚于三年爬坡假设或退出倍数压缩，LBO 权益 IRR 与 M&A 备考 EPS 增厚幅度将承压。",
      ].join("\n");
      return { type: "tool", name: "write_file", args: { name: "IB_Advisory_Memo.md", format: "md", mode: "create", content: memo } };
    }
    return { type: "answer", text: "已完成投行足球场估值、LBO、升级版 M&A PPA/贡献度/三年爬坡建模，并交付全部三份实算公式 `.xlsx` 工作簿与备忘录。", charts: rawFf?.chartSpec ? [rawFf.chartSpec] : [] };
  });

  const controller = new AbortController();
  const result = await FinDeskAgent.run({
    messages: [{ role: "user", text: "请加载 ib-football-field-excel 技能，完成 Football Field 综合估值、LBO 杠杆收购与含 PPA 商誉分摊/贡献度/三年协同爬坡的 M&A 并购测算，并交付三份实算公式 .xlsx 工作簿与投行备忘录。" }],
    tables: new Map(),
    files: new Map(),
    signal: controller.signal,
    contextWindow: "128k",
    api,
    onArtifact(item, payload) {
      capturedFiles.set(item.id, { id: item.id, name: item.name, format: item.format, chars: item.chars, payload });
    },
    async execute(name, args, ctx) {
      const r = { name, args, state: "running", rawResult: null, error: null };
      toolCalls.push(r);
      try {
        const val = await FinDeskTools.execute(name, args, ctx);
        r.state = "done";
        r.rawResult = val;
        if (name === "finance") {
          if (args.kind === "footballField") rawFf = val;
          else if (args.kind === "lbo") rawLbo = val;
          else if (args.kind === "ma") rawMa = val;
        }
        return val;
      } catch (err) {
        r.state = "error";
        r.error = String(err?.message || err);
        throw err;
      }
    },
  });

  rec.check(
    "S2_skill_ib_football_field_excel_loaded",
    (result.skills || []).some(s => (s?.id || s) === "ib-football-field-excel"),
    `skills=${JSON.stringify((result.skills || []).map(s => s?.id || s))}`
  );
  rec.check(
    "S2_footballField_coreOverlap_and_forest_chartSpec",
    rawFf?.coreOverlapRange?.low === 48 && rawFf?.coreOverlapRange?.high === 58 && rawFf?.chartSpec?.type === "forest" &&
      (result.charts || []).some(c => c?.type === "forest"),
    `coreOverlap=[${rawFf?.coreOverlapRange?.low}, ${rawFf?.coreOverlapRange?.high}], chartType=${rawFf?.chartSpec?.type}, medianMid=${rawFf?.medianMidpoint}`
  );
  rec.check(
    "S2_ma_upgraded_ppa_goodwill_contribution_and_3y_phasein",
    rawMa?.ppa?.goodwill === 750 && rawMa?.ppa?.deferredTaxLiability === 150 &&
      rawMa?.contributionAnalysis?.valueTransferFlag === "favors_acquirer" &&
      Array.isArray(rawMa?.multiYearSchedule) && rawMa.multiYearSchedule.length === 3,
    `goodwill=${rawMa?.ppa?.goodwill}, DTL=${rawMa?.ppa?.deferredTaxLiability}, flag=${rawMa?.contributionAnalysis?.valueTransferFlag}, scheduleYears=${rawMa?.multiYearSchedule?.length}`
  );

  // Inspect ALL 3 new live-formula .xlsx workbooks via raw OOXML ZIP XML + FinData.parseXLSX round-trip!
  async function inspectWorkbook(fileName, expectedFormulaRegexes) {
    const f = [...capturedFiles.values()].find(x => x.name === fileName);
    if (!f) return { ok: false, detail: `missing ${fileName}` };
    const dl = FinFiles.buildDownload({ format: "xlsx", name: f.name, ...f.payload });
    const z = unzipTextEntries(dl.data);
    const xmlAll = Object.values(z).join("\n");
    const formulas = xmlAll.match(/<f>[^<]+<\/f>/g) || [];
    const matched = expectedFormulaRegexes.every(rx => rx.test(xmlAll));
    const hasMeta = /<numFmt\b/.test(z["xl/styles.xml"] || "") &&
      /<pane[^>]*state="frozen"/.test(z["xl/worksheets/sheet1.xml"] || "") &&
      /<calcPr[^>]*fullCalcOnLoad="1"/.test(z["xl/workbook.xml"] || "");
    const parsed = await FinData.parseXLSX(dl.data.buffer);
    return {
      ok: formulas.length >= 6 && matched && hasMeta && (parsed?.rows?.length || 0) >= 4,
      detail: `formulas=${formulas.length}, expectedRx=${matched}, styles/frozen/calcPr=${hasMeta}, parsedRows=${parsed?.rows?.length}`,
    };
  }

  const chkLbo = await inspectWorkbook("WallStreet_LBO.xlsx", [/<f>[^<]*Debt_Waterfall!/, /<f>[^<]*SUM\(/, /<f>[^<]*MAX\(/]);
  const chkMa = await inspectWorkbook("WallStreet_MA_PPA.xlsx", [/<f>[^<]*Deal_Assumptions_EPS!/, /<f>[^<]*IF\(/]);
  const chkFf = await inspectWorkbook("WallStreet_FootballField.xlsx", [/<f>[^<]*AVERAGE\(/, /<f>[^<]*MIN\(/, /<f>[^<]*MAX\(/]);

  rec.check("S2_xlsx_lbo_live_formulas_and_roundtrip", chkLbo.ok, chkLbo.detail);
  rec.check("S2_xlsx_ma_ppa_live_formulas_and_roundtrip", chkMa.ok, chkMa.detail);
  rec.check("S2_xlsx_footballField_live_formulas_and_roundtrip", chkFf.ok, chkFf.detail);

  const audit = result.audit || {};
  const personaId = typeof audit.persona === "string" ? audit.persona : audit.persona?.id;
  rec.check(
    "S2_harness_v35_13engine_audit_PASS_and_ib_md_persona",
    audit.passed === true && (audit.errors || 0) === 0 &&
      Array.isArray(audit.engineReport) && audit.engineReport.length >= 13 &&
      personaId === "ib_md" &&
      Number(audit.ledgerStats?.computations) >= 3,
    `passed=${audit.passed}, errors=${audit.errors}, engines=${audit.engineReport?.length}, persona=${personaId}, computations=${audit.ledgerStats?.computations}`
  );

  return rec.finish({ audit });
}

/* ==================== SUITE 3: FULL REGRESSION RE-RUN ACROSS PRIOR QA SUITES ==================== */

async function runSuite3PriorSuitesRegression() {
  console.log("\n=== SUITE 3: Full Regression Re-Run (harness-v33-full-spectrum-qa.mjs + harness-v32-chaos-replay.mjs on v3.5) ===");
  const rec = makeSuiteRecorder("S3", "Full Regression Re-Run Across Prior QA Suites on Harness v3.5");
  const cwd = path.resolve(__dirname, "../..");

  const v33 = await execFileAsync(process.execPath, [path.join(__dirname, "harness-v33-full-spectrum-qa.mjs")], { cwd, timeout: 90000 });
  const m33 = /WAVE 10 FULL-SPECTRUM QA \(v3\.3\):\s*(\d+)\/(\d+)\s*suites PASS\s*\|\s*(\d+)\/(\d+)\s*checks PASS/.exec(v33.stdout);
  rec.check(
    "S3_v33_full_spectrum_4of4_suites_19of19_checks_PASS_on_v35",
    Boolean(m33 && Number(m33[1]) === Number(m33[2]) && Number(m33[1]) === 4 && Number(m33[3]) === Number(m33[4]) && Number(m33[3]) >= 19),
    m33 ? `suites=${m33[1]}/${m33[2]}, checks=${m33[3]}/${m33[4]}` : `unparsed stdout`
  );

  const v32 = await execFileAsync(process.execPath, [path.join(__dirname, "harness-v32-chaos-replay.mjs")], { cwd, timeout: 60000 });
  const m32 = /HARNESS v3\.2 CHAOS REPLAY:\s*(\d+)\/(\d+)\s*suites PASS\s*\|\s*(\d+)\/(\d+)\s*checks PASS/.exec(v32.stdout);
  rec.check(
    "S3_v32_chaos_replay_5of5_suites_30of30_checks_PASS_on_v35",
    Boolean(m32 && Number(m32[1]) === Number(m32[2]) && Number(m32[1]) === 5 && Number(m32[3]) === Number(m32[4]) && Number(m32[3]) >= 30),
    m32 ? `suites=${m32[1]}/${m32[2]}, checks=${m32[3]}/${m32[4]}` : `unparsed stdout`
  );

  return rec.finish({ v33: m33 ? `${m33[1]}/${m33[2]} (${m33[3]}/${m33[4]})` : null, v32: m32 ? `${m32[1]}/${m32[2]} (${m32[3]}/${m32[4]})` : null });
}

/* ==================== MARKDOWN REPORT WRITER ==================== */

function renderReport(results, totalDurationMs) {
  const allChecks = results.flatMap(r => r.checks);
  const passedChecks = allChecks.filter(c => c.passed).length;
  const passedSuites = results.filter(r => r.passed).length;
  const lines = [
    "# Findex Wave 11 Grandmaster E2E Stress QA Report (Harness v3.5)",
    "",
    `- **Generated**: ${new Date().toISOString()}`,
    `- **Paid LLM API Cost**: \`0\` (100% deterministic mock LLM + free public data/literature APIs)`,
    `- **Suites Passed**: **${passedSuites} / ${results.length}**`,
    `- **Assertions Passed**: **${passedChecks} / ${allChecks.length}**`,
    `- **Total Runtime**: ${(totalDurationMs / 1000).toFixed(2)}s`,
    "",
    "## Summary Table",
    "",
    "| Suite | Scope | Status | Checks | Runtime |",
    "|---|---|---|---:|---:|",
  ];
  for (const r of results) {
    lines.push(`| ${r.id} | ${r.title} | ${r.passed ? "PASS" : "FAIL"} | ${r.passedCount}/${r.totalCount} | ${(r.durationMs / 1000).toFixed(2)}s |`);
  }
  for (const r of results) {
    lines.push("", `## ${r.id} — ${r.title} (${r.passed ? "PASS" : "FAIL"})`, "");
    for (const c of r.checks) {
      lines.push(`- [${c.passed ? "x" : " "}] **${c.name}**: ${c.detail}`);
    }
  }
  return lines.join("\n") + "\n";
}

/* ==================== MAIN ==================== */

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const startedAt = Date.now();
  const runners = [
    ["S1", runSuite1GrandmasterEconometrics],
    ["S2", runSuite2WallStreetAndExcel],
    ["S3", runSuite3PriorSuitesRegression],
  ].filter(([id]) => !opts.only || opts.only.has(id));

  const results = [];
  for (const [id, fn] of runners) {
    try {
      results.push(await fn());
    } catch (err) {
      console.error(`  [CRASH] ${id}:`, err);
      results.push({
        id, title: `${id} crashed`, passed: false, passedCount: 0, totalCount: 1, durationMs: 0,
        checks: [{ name: `${id}_unhandled_exception`, passed: false, detail: String(err?.stack || err) }],
      });
    }
  }

  const totalDurationMs = Date.now() - startedAt;
  const mdPath = path.join(opts.outDir, "grandmaster-v35.md");
  const jsonPath = path.join(opts.outDir, "grandmaster-v35.json");
  await writeFile(mdPath, renderReport(results, totalDurationMs), "utf8");
  await writeFile(jsonPath, JSON.stringify({ generatedAt: new Date().toISOString(), totalDurationMs, results }, null, 2), "utf8");

  const passedSuites = results.filter(r => r.passed).length;
  const passedChecks = results.reduce((s, r) => s + r.passedCount, 0);
  const totalChecks = results.reduce((s, r) => s + r.totalCount, 0);
  console.log(`\n========================================`);
  console.log(`WAVE 11 GRANDMASTER QA (v3.5): ${passedSuites}/${results.length} suites PASS | ${passedChecks}/${totalChecks} checks PASS (${(totalDurationMs / 1000).toFixed(2)}s)`);
  console.log(`Saved: ${mdPath}`);
  console.log(`========================================`);
  if (passedSuites !== results.length) process.exitCode = 1;
}

main().catch(err => {
  console.error("[v35-qa] FATAL:", err);
  process.exit(1);
});
