#!/usr/bin/env node
/**
 * Findex Wave 10 Full-Spectrum Zero-Cost E2E Stress QA Suite (Harness v3.3)
 * Zero external dependencies (Node.js >= 20 ESM), 0 paid LLM API cost.
 *
 * Executes 4 comprehensive end-to-end verification suites across ALL Wave 10 capabilities:
 *   - Suite 1 (Crown-Jewel Econometrics Pipeline):
 *       FinDeskAgent.run -> skill("econ-rdd-synth") -> robustness(rdd: Sharp + Fuzzy + McCrary clean & bunched)
 *       -> robustness(synth: simplex sum=1 + pre/post RMSPE + In-Space Placebo)
 *       -> estimate(model: "logit" | "probit" | "ppml" + AME/MEM + Pseudo-R2 + ROC-AUC)
 *       -> reg_table (Markdown + booktabs LaTeX) -> write_file (.md)
 *       -> verifies FactLedger v3.3, ledgerStats, 12-row engineReport, persona="academic_referee", 12-Engine Audit PASS!
 *   - Suite 2 (Quant Simulation & Live-Formula IB Excel Pipeline):
 *       FinDeskAgent.run -> skill("quant-montecarlo-excel") -> finance(threeStatement / dcf / capitalBudgeting)
 *       -> finance(monteCarlo: option vs BS <=2.5xSE, snowball 100% prob sum + CVaR95, dcf, portfolio)
 *       -> write_file(format:"xlsx", modelWorkbook) + multi-sheet DCF/CapBud live formulas
 *       -> raw OOXML ZIP inspection (<f>, Income_Statement!, SUM, IRR/NPV/PMT, numFmt, frozen pane, fullCalcOnLoad="1")
 *       -> FinData.parseXLSX round-trip + 12-Engine Audit PASS!
 *   - Suite 3 (Live Zero-Key Global Data & Literature Check):
 *       Live papers (OpenAlex+Crossref verified DOI + citation count >1000),
 *       live financials (300750 confirming BOTH 2026三季报 & 2025年报),
 *       live quote + market_intel + FactLedger v3.3 reconciliation + 12-Engine Audit PASS!
 *   - Suite 4 (Full Chaos Regression Re-Run):
 *       Executes studio/eval/harness-v32-chaos-replay.mjs confirming 5/5 Chaos Replay Suites (30/30 checks)
 *       STILL 100% PASS on Harness v3.3!
 *
 * Outputs:
 *   - studio/eval/full-spectrum-v33.md
 *   - studio/eval/full-spectrum-v33.json
 *
 * Usage:
 *   node studio/eval/harness-v33-full-spectrum-qa.mjs
 *   node studio/eval/harness-v33-full-spectrum-qa.mjs --only=S1,S2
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
  let mainTurn = 0;
  let criticTurn = 0;
  return {
    ready: Promise.resolve(),
    getStatus: () => ({ enabled: true, configured: true, label: "v33-qa-mock", contextWindow: "128k", contextPreset: FinAPI.getContextPreset("128k") }),
    getContextPreset: id => FinAPI.getContextPreset(id || "128k"),
    estimateTokens: s => FinAPI.estimateTokens(s),
    parseLooseJSON: raw => FinAPI.parseLooseJSON(raw),
    async chat(messages, options = {}) {
      const sys = String(options?.system || "");
      const isCritic = options?.domain === "critic" || /Adversarial Financial Critic|独立高级买方风控与财务审计复核官/.test(sys);
      if (isCritic) {
        criticTurn += 1;
        const out = criticHandler ? await criticHandler({ turn: criticTurn, messages, options }) : { passed: true, criticalIssues: [] };
        return { text: typeof out === "string" ? out : JSON.stringify(out), model: "v33-qa-critic" };
      }
      mainTurn += 1;
      const out = await handler({ turn: mainTurn, messages, options });
      return { text: typeof out === "string" ? out : JSON.stringify(out), model: "v33-qa-mock" };
    },
  };
}

async function runAgentTurn({ prompt, tables = new Map(), filesStore = new Map(), api }) {
  const toolCalls = [];
  const capturedFiles = new Map();
  const controller = new AbortController();

  const result = await FinDeskAgent.run({
    messages: [{ role: "user", text: prompt }],
    tables,
    files: new Map(filesStore),
    signal: controller.signal,
    contextWindow: "128k",
    api,
    onArtifact(item, payload) {
      filesStore.set(item.id, { meta: item, payload });
      capturedFiles.set(item.id, {
        id: item.id,
        name: item.name,
        format: item.format,
        chars: item.chars || String(payload?.content || "").length,
        content: String(payload?.content || ""),
        payload,
      });
    },
    async execute(name, args, ctx) {
      const t0 = Date.now();
      const rec = { name, args, state: "running", durationMs: 0, error: null, rawResult: null };
      toolCalls.push(rec);
      try {
        const val = await FinDeskTools.execute(name, args, ctx);
        rec.state = "done";
        rec.durationMs = Date.now() - t0;
        rec.rawResult = val;
        return val;
      } catch (err) {
        rec.state = "error";
        rec.durationMs = Date.now() - t0;
        rec.error = String(err?.message || err);
        throw err;
      }
    },
  });

  return { result, toolCalls, capturedFiles, filesStore };
}

/* ==================== SEEDED PRNG & DGP BUILDERS ==================== */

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

function buildRddCsv({ bunched = false } = {}) {
  const rng = mulberry32(bunched ? 20261012 : 20261011);
  const randn = makeNormal(rng);
  const headers = ["id", "score", "y_sharp", "d_fuzzy", "y_fuzzy"];
  const rows = [];
  for (let i = 0; i < 1200; i++) {
    let score = -3 + 6 * rng();
    if (bunched && score > -0.35 && score < 0 && rng() < 0.72) {
      score = 0.02 + 0.30 * rng(); // Deliberate bunching just above cutoff!
    }
    const above = score >= 0 ? 1 : 0;
    const u = randn();
    const ySharp = 2.0 + 3.0 * above + 0.8 * score - 0.15 * score * score + 0.65 * u;
    const pTreat = above ? 0.80 : 0.20;
    const dFuzzy = rng() < pTreat ? 1 : 0;
    const yFuzzy = 1.5 + 3.0 * dFuzzy + 0.6 * score + 0.55 * randn();
    rows.push({ id: i + 1, score: f4(score), y_sharp: f4(ySharp), d_fuzzy: dFuzzy, y_fuzzy: f4(yFuzzy) });
  }
  return toCsv(headers, rows);
}

function buildSynthCsv() {
  const rng = mulberry32(20261013);
  const randn = makeNormal(rng);
  const headers = ["unit", "year", "y", "cov1", "cov2"];
  const rows = [];
  // 12 donors + 1 treated unit = 13 units x 20 years (2005..2024), treatment starts 2015
  const years = Array.from({ length: 20 }, (_, i) => 2005 + i);
  const f1 = years.map((_, t) => 10 + 0.45 * t + 0.7 * Math.sin(t / 2.5));
  const f2 = years.map((_, t) => 5 + 0.20 * t + 0.9 * Math.cos(t / 3.0));

  const donorLoadings = [];
  for (let d = 0; d < 12; d++) {
    const l1 = 0.6 + 1.2 * rng();
    const l2 = 0.4 + 1.1 * rng();
    donorLoadings.push({ unit: `D${String(d + 1).padStart(2, "0")}`, l1, l2, base: 4 + 3 * rng() });
  }
  // Treated unit is an exact convex combination of donors D01 (0.45), D02 (0.35), D03 (0.20) + ATT=4.0 post-2015
  const trueW = [0.45, 0.35, 0.20];
  const tL1 = trueW[0] * donorLoadings[0].l1 + trueW[1] * donorLoadings[1].l1 + trueW[2] * donorLoadings[2].l1;
  const tL2 = trueW[0] * donorLoadings[0].l2 + trueW[1] * donorLoadings[1].l2 + trueW[2] * donorLoadings[2].l2;
  const tBase = trueW[0] * donorLoadings[0].base + trueW[1] * donorLoadings[1].base + trueW[2] * donorLoadings[2].base;

  for (let ti = 0; ti < years.length; ti++) {
    const yr = years[ti];
    const post = yr >= 2015 ? 1 : 0;
    const yTreated = tBase + tL1 * f1[ti] + tL2 * f2[ti] + 4.0 * post + 0.06 * randn();
    rows.push({ unit: "TreatedCity", year: yr, y: f4(yTreated), cov1: f4(tL1 * 10), cov2: f4(tL2 * 10) });
    for (const dn of donorLoadings) {
      const yD = dn.base + dn.l1 * f1[ti] + dn.l2 * f2[ti] + 0.08 * randn();
      rows.push({ unit: dn.unit, year: yr, y: f4(yD), cov1: f4(dn.l1 * 10), cov2: f4(dn.l2 * 10) });
    }
  }
  return toCsv(headers, rows);
}

function buildGlmCsv() {
  const rng = mulberry32(20261014);
  const randn = makeNormal(rng);
  const headers = ["firm_id", "x1", "x2", "y_bin", "y_ppml"];
  const rows = [];
  for (let i = 0; i < 1200; i++) {
    const firmId = `F${String((i % 80) + 1).padStart(2, "0")}`;
    const x1 = randn();
    const x2 = randn();
    // Logit true b0=-0.2, b1=1.6, b2=-0.9
    const lin = -0.2 + 1.6 * x1 - 0.9 * x2;
    const p = 1 / (1 + Math.exp(-lin));
    const yBin = rng() < p ? 1 : 0;
    // PPML true b0=0.4, b1=0.8, b2=-0.4 with ~25% structural zeros + multiplicative noise
    const mu = Math.exp(0.4 + 0.8 * x1 - 0.4 * x2);
    const yPpml = rng() < 0.25 ? 0 : Math.max(0, (mu / 0.75) * Math.exp(0.25 * randn() - 0.03125));
    rows.push({ firm_id: firmId, x1: f4(x1), x2: f4(x2), y_bin: yBin, y_ppml: f4(yPpml) });
  }
  return toCsv(headers, rows);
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

/* ==================== SUITE 1: CROWN-JEWEL ECONOMETRICS PIPELINE ==================== */

async function runSuite1Econometrics() {
  console.log("\n=== SUITE 1: Crown-Jewel Econometrics Pipeline (RDD + Synth + Logit/Probit/PPML + FactLedger v3.3) ===");
  const rec = makeSuiteRecorder("S1", "Crown-Jewel Econometrics Pipeline (RDD/Synth/GLM + Harness v3.3)");

  const t1Rdd = await importCsvEntry("rdd_sharp_fuzzy.csv", buildRddCsv({ bunched: false }));
  const t1Bunched = await importCsvEntry("rdd_bunched.csv", buildRddCsv({ bunched: true }));
  const t2Synth = await importCsvEntry("synth_panel.csv", buildSynthCsv());
  const t3Glm = await importCsvEntry("glm_panel.csv", buildGlmCsv());

  const obs = {};
  const modelIds = [];
  const api = createScriptedAgentApi(({ turn, messages }) => {
    const last = String(messages.at(-1)?.content || "");
    if (last.startsWith("observation")) {
      const idx = last.indexOf("{");
      if (idx >= 0) {
        try {
          const parsed = JSON.parse(last.slice(idx));
          obs[`t${turn - 1}`] = parsed;
          if (parsed?.modelId) modelIds.push(parsed.modelId);
        } catch {}
      }
    }

    if (turn === 1) return { type: "tool", name: "skill", args: { id: "econ-rdd-synth" } };
    if (turn === 2) return { type: "tool", name: "robustness", args: { table: "T1", kind: "rdd", y: "y_sharp", x: "score", cutoff: 0, poly: 1, kernel: "triangular" } };
    if (turn === 3) return { type: "tool", name: "robustness", args: { table: "T1", kind: "rdd", y: "y_fuzzy", x: "score", treatment: "d_fuzzy", cutoff: 0, poly: 1, kernel: "triangular" } };
    if (turn === 4) return { type: "tool", name: "robustness", args: { table: "T2", kind: "synth", y: "y", entity: "unit", time: "year", treatedUnit: "TreatedCity", treatmentTime: 2015 } };
    if (turn === 5) return { type: "tool", name: "estimate", args: { table: "T3", y: "y_bin", x: "x1", controls: ["x2"], cluster: "firm_id", model: "logit" } };
    if (turn === 6) return { type: "tool", name: "estimate", args: { table: "T3", y: "y_bin", x: "x1", controls: ["x2"], cluster: "firm_id", model: "probit" } };
    if (turn === 7) return { type: "tool", name: "estimate", args: { table: "T3", y: "y_ppml", x: "x1", controls: ["x2"], cluster: "firm_id", model: "ppml" } };
    if (turn === 8) {
      const glmIds = modelIds.slice(-3);
      return { type: "tool", name: "reg_table", args: { models: glmIds.length === 3 ? glmIds : ["M4", "M5", "M6"], title: "表1 广义线性模型估计（Logit / Probit / PPML）", output: "both", style: "academic", digits: 4 } };
    }
    if (turn === 9) {
      const sharp = obs.t2 || {};
      const fuzzy = obs.t3 || {};
      const synth = obs.t4 || {};
      const logit = obs.t5?.models?.[0] || obs.t5 || {};
      const probit = obs.t6?.models?.[0] || obs.t6 || {};
      const ppml = obs.t7?.models?.[0] || obs.t7 || {};
      const rtab = obs.t8 || {};
      const fmt = (v, d = 4) => (Number.isFinite(Number(v)) ? Number(v).toFixed(d) : "N/A");
      const md = [
        "# Wave 10 现代因果识别与广义线性模型实证研究报告",
        "",
        "> [!SUMMARY] 核心实证发现",
        `> Sharp RDD 断点跃升 $\\hat{\\tau} = ${fmt(sharp.tau)}$（SE = ${fmt(sharp.se)}，自动带宽 h = ${fmt(sharp.bandwidth, 3)}，McCrary 操控检验 p = ${fmt(sharp.manipulationTest?.pValue ?? sharp.manipulationP, 4)}）；Fuzzy RDD 局部平均处理效应 $\\hat{\\tau}_{FRD} = ${fmt(fuzzy.tau)}$；合成控制法处理后 ATT = ${fmt(synth.att)}（MSPE 比值 = ${fmt(synth.mspeRatio, 2)}，空间安慰剂 p = ${fmt(synth.placeboTest?.pValue ?? synth.placeboP, 4)}）。`,
        "",
        "## 一、断点回归设计（Sharp & Fuzzy RDD）",
        `- Sharp RDD: $\\hat{\\tau}$ = ${fmt(sharp.tau)}, SE = ${fmt(sharp.se)}, 带宽敏感性覆盖 0.5h–1.5h 共 ${(sharp.bandwidthSensitivity || []).length} 档。`,
        `- Fuzzy RDD: $\\hat{\\tau}_{FRD}$ = ${fmt(fuzzy.tau)}, 第一阶段跃升 = ${fmt(fuzzy.firstStageJump)}, 第一阶段 F = ${fmt(fuzzy.firstStageF, 2)}。`,
        "",
        "## 二、合成控制法（Synthetic Control）",
        `- 政策前 RMSPE = ${fmt(synth.preRmspe)}, 政策后 RMSPE = ${fmt(synth.postRmspe)}, MSPE Ratio = ${fmt(synth.mspeRatio, 2)}, 空间安慰剂排名 = ${synth.placeboTest?.rank ?? 1}/${synth.placeboTest?.totalUnits ?? 13}。`,
        "",
        "## 三、广义线性模型对比（Logit / Probit / PPML）",
        "",
        rtab.markdown || `| 变量 | (1) Logit | (2) Probit | (3) PPML |\n|---|---:|---:|---:|\n| x1 | ${fmt(logit.xTerm?.coef ?? logit.coefficient)} | ${fmt(probit.xTerm?.coef ?? probit.coefficient)} | ${fmt(ppml.xTerm?.coef ?? ppml.coefficient)} |`,
        "",
        "```latex",
        rtab.latex || "\\begin{tabular}{lccc}\\toprule\\midrule\\bottomrule\\end{tabular}",
        "```",
        "",
        `- Logit Pseudo-$R^2$ = ${fmt(logit.pseudoR2)}，ROC-AUC = ${fmt(logit.rocAuc)}；Probit ROC-AUC = ${fmt(probit.rocAuc)}；PPML Pseudo-$R^2$ = ${fmt(ppml.pseudoR2)}。`,
        "",
        "> [!RISK] 识别假设与边界",
        "> 断点回归仅识别局部处理效应（LATE），合成控制依赖充足的政策前拟合期，非线性 GLM 应结合平均边际效应（AME）解释经济显著性。",
      ].join("\n");
      return { type: "tool", name: "write_file", args: { name: "Wave10_Econometrics_Report.md", format: "md", mode: "create", content: md } };
    }
    return { type: "answer", text: "已完成 Sharp/Fuzzy RDD、合成控制法及 Logit/Probit/PPML 全套实证估计并交付 Wave10_Econometrics_Report.md。" };
  });

  const run = await runAgentTurn({
    prompt: "请加载 econ-rdd-synth 技能，对 T1 执行 Sharp 与 Fuzzy RDD（含 McCrary 密度操控检验与多带宽敏感性），对 T2 执行合成控制法与空间安慰剂检验，对 T3 估计 Logit/Probit/PPML 并输出三线表与 booktabs LaTeX，交付 Wave10_Econometrics_Report.md。",
    tables: new Map([["T1", t1Rdd], ["T2", t2Synth], ["T3", t3Glm]]),
    api,
  });

  const skillCall = run.toolCalls.find(t => t.name === "skill");
  const rddSharp = run.toolCalls.filter(t => t.name === "robustness" && t.args?.kind === "rdd")[0]?.rawResult;
  const rddFuzzy = run.toolCalls.filter(t => t.name === "robustness" && t.args?.kind === "rdd")[1]?.rawResult;
  const synthRes = run.toolCalls.find(t => t.name === "robustness" && t.args?.kind === "synth")?.rawResult;
  const logitRes = run.toolCalls.find(t => t.name === "estimate" && t.args?.model === "logit")?.rawResult;
  const probitRes = run.toolCalls.find(t => t.name === "estimate" && t.args?.model === "probit")?.rawResult;
  const ppmlRes = run.toolCalls.find(t => t.name === "estimate" && t.args?.model === "ppml")?.rawResult;
  const regTab = run.toolCalls.find(t => t.name === "reg_table")?.rawResult;

  // Also test McCrary manipulation detection on bunched DGP directly
  const bunchedDs = await FinStore.read(t1Bunched);
  const bunchedRdd = FinAnalytics.rddEstimate(bunchedDs, { y: "y_sharp", x: "score", cutoff: 0 });

  rec.check(
    "S1_skill_econ_rdd_synth_loaded",
    skillCall?.state === "done" && (run.result.skills || []).some(s => (s?.id || s) === "econ-rdd-synth"),
    `skills=${JSON.stringify((run.result.skills || []).map(s => s?.id || s))}`
  );
  rec.check(
    "S1_rdd_sharp_recovery_bandwidth_and_mccrary",
    Math.abs(Number(rddSharp?.tau) - 3.0) < 0.35 &&
      Array.isArray(rddSharp?.bandwidthSensitivity) && rddSharp.bandwidthSensitivity.length >= 5 &&
      rddSharp?.manipulationTest?.passesNoManipulation === true &&
      bunchedRdd?.manipulationTest?.passesNoManipulation === false,
    `sharpTau=${rddSharp?.tau?.toFixed(4)}, bwCount=${rddSharp?.bandwidthSensitivity?.length}, cleanMcCraryP=${rddSharp?.manipulationTest?.pValue?.toFixed(4)}, bunchedMcCraryP=${bunchedRdd?.manipulationTest?.pValue?.toExponential(2)}`
  );
  rec.check(
    "S1_rdd_fuzzy_wald_2sls_recovery",
    Math.abs(Number(rddFuzzy?.tau) - 3.0) < 0.65 && Number(rddFuzzy?.firstStageF) > 15,
    `fuzzyTau=${rddFuzzy?.tau?.toFixed(4)}, firstStageJump=${rddFuzzy?.firstStageJump?.toFixed(4)}, F=${rddFuzzy?.firstStageF?.toFixed(2)}`
  );

  const wArr = Array.isArray(synthRes?.weights)
    ? synthRes.weights.map(x => Number(x?.weight))
    : Object.values(synthRes?.weights || {}).map(Number);
  const wSum = wArr.reduce((s, v) => s + v, 0);
  const wAllNonNeg = wArr.length > 0 && wArr.every(v => Number.isFinite(v) && v >= -1e-9);
  rec.check(
    "S1_synth_control_simplex_att_and_placebo",
    Math.abs(Number(synthRes?.att) - 4.0) < 0.35 &&
      Math.abs(wSum - 1.0) < 1e-6 && wAllNonNeg &&
      Number(synthRes?.mspeRatio) > 10 &&
      synthRes?.placeboTest?.rank === 1,
    `att=${synthRes?.att?.toFixed(4)}, wSum=${wSum.toFixed(6)}, mspeRatio=${synthRes?.mspeRatio?.toFixed(2)}, placeboRank=${synthRes?.placeboTest?.rank}/${synthRes?.placeboTest?.totalUnits} (p=${synthRes?.placeboTest?.pValue?.toFixed(4)})`
  );

  const logitM = logitRes?.models?.[0] || logitRes || {};
  const probitM = probitRes?.models?.[0] || probitRes || {};
  const ppmlM = ppmlRes?.models?.[0] || ppmlRes || {};
  const logitCoef = logitM?.xTerm?.coef ?? logitM?.coefficient;
  const probitCoef = probitM?.xTerm?.coef ?? probitM?.coefficient;
  const ppmlCoef = ppmlM?.xTerm?.coef ?? ppmlM?.coefficient;
  rec.check(
    "S1_glm_logit_probit_ppml_ame_and_rocauc",
    Math.abs(Number(logitCoef) - 1.6) < 0.30 && Number(logitM?.rocAuc) > 0.80 && Number(logitM?.pseudoR2) > 0.15 &&
      Number.isFinite(Number(logitM?.ame)) && Number.isFinite(Number(logitM?.mem)) &&
      Number(probitCoef) > 0.6 && Number(probitM?.rocAuc) > 0.80 &&
      Math.abs(Number(ppmlCoef) - 0.8) < 0.25,
    `logit(b1=${Number(logitCoef).toFixed(4)}, AME=${Number(logitM?.ame).toFixed(4)}, AUC=${Number(logitM?.rocAuc).toFixed(4)}, R2=${Number(logitM?.pseudoR2).toFixed(4)}) | probit(b1=${Number(probitCoef).toFixed(4)}, AUC=${Number(probitM?.rocAuc).toFixed(4)}) | ppml(b1=${Number(ppmlCoef).toFixed(4)})`
  );

  const rtMd = String(regTab?.markdown || "");
  const rtTex = String(regTab?.latex || "");
  rec.check(
    "S1_reg_table_glm_pseudoR2_rocAuc_and_booktabs",
    /Pseudo|伪\s*R/i.test(rtMd) && /ROC[- ]?AUC/i.test(rtMd) && /\\toprule/.test(rtTex) && /\\bottomrule/.test(rtTex),
    `hasPseudoR2=${/Pseudo|伪\s*R/i.test(rtMd)}, hasRocAuc=${/ROC[- ]?AUC/i.test(rtMd)}, hasBooktabs=${/\\toprule/.test(rtTex)}`
  );

  const audit = run.result.audit || {};
  const personaId = typeof audit.persona === "string" ? audit.persona : audit.persona?.id;
  rec.check(
    "S1_harness_v33_dossier_telemetry_and_audit_PASS",
    audit.passed === true && (audit.errors || 0) === 0 &&
      Array.isArray(audit.engineReport) && audit.engineReport.length >= 12 &&
      personaId === "academic_referee" &&
      Number(audit.ledgerStats?.empiricalModels) >= 5,
    `passed=${audit.passed}, errors=${audit.errors}, engines=${audit.engineReport?.length}, persona=${personaId}, ledgerEmp=${audit.ledgerStats?.empiricalModels}`
  );

  return rec.finish({ audit });
}

/* ==================== SUITE 2: QUANT SIMULATION & LIVE-FORMULA IB EXCEL ==================== */

async function runSuite2QuantAndExcel() {
  console.log("\n=== SUITE 2: Quant Simulation (Monte Carlo 4 Modes) & Live-Formula IB Excel (.xlsx) Pipeline ===");
  const rec = makeSuiteRecorder("S2", "Quant Monte Carlo (4 Modes) + Live-Formula IB Excel (.xlsx) OOXML Pipeline");

  const stmtArgs = {
    kind: "threeStatement", years: 3,
    base: { revenue: 1000, cash: 80, receivables: 140, inventory: 90, ppe: 500, otherAssets: 40, payables: 95, debt: 260, otherLiabilities: 45, equity: 450 },
    assumptions: {
      revenueGrowth: [0.12, 0.10, 0.08], cogsPct: 0.58, sgaPct: 0.15, rdPct: 0.04, daPctOfRev: 0.05,
      capexPctOfRev: [0.08, 0.07, 0.06], dsoDays: 50, dioDays: 55, dpoDays: 50, taxRate: 0.25,
      interestRate: 0.05, cashYield: 0.015, useAvgBalanceInterest: true, dividendPayoutPct: 0.20,
      mandatoryDebtRepayment: [20, 20, 20], minCash: 60, revolverRate: 0.06, autoSweepRevolver: true,
    },
  };
  const dcfArgs = { kind: "dcf", cashflows: [105, 120, 138, 155, 172], rate: 0.085, terminalGrowth: 0.025, debt: 260, cash: 80, shares: 100 };
  const capBudArgs = {
    kind: "capitalBudgeting",
    projects: [
      { name: "Alpha_3Y", cashflows: [-1000, 500, 500, 500] },
      { name: "Beta_5Y", cashflows: [-1000, 340, 340, 340, 340, 340] },
    ],
    discountRate: 0.10,
  };

  let rawStmt = null, rawDcf = null, rawCb = null, rawBs = null, rawMcOpt = null, rawMcSnow = null, rawMcDcf = null, rawMcPort = null;

  const api = createScriptedAgentApi(({ turn }) => {
    if (turn === 1) return { type: "tool", name: "skill", args: { id: "quant-montecarlo-excel" } };
    if (turn === 2) return { type: "tool", name: "finance", args: stmtArgs };
    if (turn === 3) return { type: "tool", name: "finance", args: dcfArgs };
    if (turn === 4) return { type: "tool", name: "finance", args: capBudArgs };
    if (turn === 5) return { type: "tool", name: "finance", args: { kind: "option", type: "call", spot: 100, strike: 100, rate: 0.03, vol: 0.20, years: 1 } };
    if (turn === 6) return { type: "tool", name: "finance", args: { kind: "monteCarlo", mode: "option", payoff: "european_call", spot: 100, strike: 100, rate: 0.03, vol: 0.20, years: 1, paths: 8000, seed: 42 } };
    if (turn === 7) return { type: "tool", name: "finance", args: { kind: "monteCarlo", mode: "snowball", spot: 100, knockOutPct: 1.03, knockInPct: 0.80, couponRate: 0.15, rate: 0.025, vol: 0.22, years: 1, steps: 252, paths: 5000, seed: 42 } };
    if (turn === 8) return {
      type: "tool", name: "finance",
      args: {
        kind: "monteCarlo", mode: "dcf", baseRevenue: 1000, years: 5,
        growthMean: 0.10, growthStd: 0.03, ebitMarginMean: 0.22, ebitMarginStd: 0.02,
        taxRate: 0.25, daPct: 0.05, capexPct: 0.07, nwcPct: 0.02,
        waccMean: 0.09, waccStd: 0.01, terminalGrowthMean: 0.025, terminalGrowthStd: 0.005,
        netDebt: 180, shares: 100, currentPrice: 28, paths: 4000, seed: 42,
      },
    };
    if (turn === 9) return {
      type: "tool", name: "finance",
      args: {
        kind: "monteCarlo", mode: "portfolio", initialValue: 1000000,
        weights: [0.5, 0.3, 0.2], expectedReturns: [0.10, 0.06, 0.04], volatilities: [0.22, 0.12, 0.06],
        corrMatrix: [[1, 0.4, -0.1], [0.4, 1, 0.2], [-0.1, 0.2, 1]],
        years: 3, steps: 36, paths: 4000, seed: 42,
      },
    };
    if (turn === 10) {
      return { type: "tool", name: "write_file", args: { name: "IB_3Statement_LiveFormulas.xlsx", format: "xlsx", mode: "create", modelWorkbook: { kind: "threeStatement", data: rawStmt } } };
    }
    if (turn === 11) {
      return {
        type: "tool", name: "write_file",
        args: {
          name: "IB_DCF_CapBud_LiveFormulas.xlsx", format: "xlsx", mode: "create",
          sheets: [
            ...FinFiles.buildModelSheets("dcf", rawDcf),
            ...FinFiles.buildModelSheets("capitalBudgeting", rawCb),
          ],
        },
      };
    }
    if (turn === 12) {
      const md = [
        "# Wave 10 量化蒙特卡洛模拟与投行实算公式工作簿交付报告",
        "",
        "> [!SUMMARY] 模拟与建模核心结论",
        `> 欧式看涨期权蒙特卡洛定价 ${Number(rawMcOpt?.fairPrice).toFixed(4)}（BS 解析解 ${Number(rawBs?.price ?? rawBs?.callPrice).toFixed(4)}，SE = ${Number(rawMcOpt?.mcSe ?? rawMcOpt?.standardError).toFixed(4)}）；雪球结构公允价值 ${Number(rawMcSnow?.fairPrice).toFixed(4)}，CVaR95 = ${Number(rawMcSnow?.cvar95Pct).toFixed(2)}%；随机 DCF 每股中位数 ${Number(rawMcDcf?.pricePerShare?.median).toFixed(2)} 元；三资产组合预期终值 ${Number(rawMcPort?.mean).toFixed(0)} 元。`,
        "",
        "## 一、蒙特卡洛四模式汇总",
        `- 期权定价：MC = ${Number(rawMcOpt?.fairPrice).toFixed(4)} vs BS = ${Number(rawBs?.price ?? rawBs?.callPrice).toFixed(4)}。`,
        `- 雪球风险：敲出概率 ${Number(rawMcSnow?.probKnockOutPct ?? (rawMcSnow?.probKnockOut * 100)).toFixed(2)}%，亏损概率 ${Number(rawMcSnow?.probLossPct ?? (rawMcSnow?.probLoss * 100)).toFixed(2)}%。`,
        `- 概率 DCF：P10 = ${Number(rawMcDcf?.pricePerShare?.p10).toFixed(2)}，Median = ${Number(rawMcDcf?.pricePerShare?.median).toFixed(2)}，P90 = ${Number(rawMcDcf?.pricePerShare?.p90).toFixed(2)}。`,
        `- 组合 VaR95 = ${Number(rawMcPort?.var95).toFixed(2)}，CVaR95 = ${Number(rawMcPort?.cvar95).toFixed(2)}。`,
        "",
        "## 二、带实算公式的投行 `.xlsx` 工作簿交付",
        "- 已生成 `IB_3Statement_LiveFormulas.xlsx`（三表跨表联动公式）与 `IB_DCF_CapBud_LiveFormulas.xlsx`（DCF + 资本预算实算公式）。",
        "",
        "> [!RISK] 风险提示",
        "> 蒙特卡洛模拟结果依赖波动率、相关性矩阵及折现率分布假设；极端尾部风险应结合压力情景交叉检验。",
      ].join("\n");
      return { type: "tool", name: "write_file", args: { name: "Quant_Sim_IB_Summary.md", format: "md", mode: "create", content: md } };
    }
    return { type: "answer", text: "已完成四模式蒙特卡洛模拟及两份实算公式投行 `.xlsx` 工作簿与摘要报告交付。" };
  });

  // Intercept tool results via custom execute wrapper inside runAgentTurn? Instead read from toolCalls via a tiny local hook:
  const toolCalls = [];
  const capturedFiles = new Map();
  const filesStore = new Map();
  const controller = new AbortController();
  const result = await FinDeskAgent.run({
    messages: [{ role: "user", text: "请加载 quant-montecarlo-excel 技能，完成三表联动、DCF、资本预算、四模式蒙特卡洛（option/snowball/dcf/portfolio）模拟，并交付带实时Excel公式的 .xlsx 工作簿与汇总 .md 报告。" }],
    tables: new Map(),
    files: new Map(),
    signal: controller.signal,
    contextWindow: "128k",
    api,
    onArtifact(item, payload) {
      filesStore.set(item.id, { meta: item, payload });
      capturedFiles.set(item.id, { id: item.id, name: item.name, format: item.format, chars: item.chars, payload });
    },
    async execute(name, args, ctx) {
      const recCall = { name, args, state: "running", rawResult: null, error: null };
      toolCalls.push(recCall);
      try {
        const val = await FinDeskTools.execute(name, args, ctx);
        recCall.state = "done";
        recCall.rawResult = val;
        if (name === "finance") {
          if (args.kind === "threeStatement") rawStmt = val;
          else if (args.kind === "dcf") rawDcf = val;
          else if (args.kind === "capitalBudgeting") rawCb = val;
          else if (args.kind === "option") rawBs = val;
          else if (args.kind === "monteCarlo") {
            if (args.mode === "option") rawMcOpt = val;
            else if (args.mode === "snowball") rawMcSnow = val;
            else if (args.mode === "dcf") rawMcDcf = val;
            else if (args.mode === "portfolio") rawMcPort = val;
          }
        }
        return val;
      } catch (err) {
        recCall.state = "error";
        recCall.error = String(err?.message || err);
        throw err;
      }
    },
  });

  rec.check(
    "S2_skill_quant_montecarlo_excel_loaded",
    (result.skills || []).some(s => (s?.id || s) === "quant-montecarlo-excel"),
    `skills=${JSON.stringify((result.skills || []).map(s => s?.id || s))}`
  );

  // Monte Carlo option vs Black-Scholes within 2.5 * SE
  const bsPrice = Number(rawBs?.price ?? rawBs?.callPrice);
  const mcPrice = Number(rawMcOpt?.fairPrice);
  const mcSe = Number(rawMcOpt?.mcStandardError ?? rawMcOpt?.mcSe ?? rawMcOpt?.standardError);
  const zDiff = Math.abs(mcPrice - bsPrice) / (mcSe || 1e-9);
  rec.check(
    "S2_montecarlo_option_converges_to_bs_within_2_5_SE",
    Number.isFinite(zDiff) && zDiff <= 2.5,
    `MC=${mcPrice.toFixed(4)}, BS=${bsPrice.toFixed(4)}, SE=${mcSe.toFixed(4)}, |MC-BS|/SE=${zDiff.toFixed(2)}`
  );

  // Snowball probabilities sum = 100% + CVaR95 finite
  const snowSum = Number(rawMcSnow?.probabilitySumPct ?? ((Number(rawMcSnow?.probKnockOut || 0) + Number(rawMcSnow?.probFullCoupon || 0) + Number(rawMcSnow?.probKnockInNoOut || 0)) * 100));
  rec.check(
    "S2_montecarlo_snowball_prob_sum_100_and_cvar95",
    Math.abs(snowSum - 100) < 0.05 && Number.isFinite(Number(rawMcSnow?.cvar95Pct)) && Number(rawMcSnow?.fairPrice) > 0,
    `fairPrice=${rawMcSnow?.fairPrice}, probSum=${snowSum}%, CVaR95=${rawMcSnow?.cvar95Pct}%`
  );

  rec.check(
    "S2_montecarlo_dcf_and_portfolio_distributions",
    Number(rawMcDcf?.pricePerShare?.p10) < Number(rawMcDcf?.pricePerShare?.median) &&
      Number(rawMcDcf?.pricePerShare?.median) < Number(rawMcDcf?.pricePerShare?.p90) &&
      Number(rawMcPort?.cvar95) >= Number(rawMcPort?.var95) &&
      Array.isArray(rawMcPort?.histogram) && rawMcPort.histogram.length === 10,
    `dcfPPS(p10=${rawMcDcf?.pricePerShare?.p10}, med=${rawMcDcf?.pricePerShare?.median}, p90=${rawMcDcf?.pricePerShare?.p90}) | port(VaR95=${rawMcPort?.var95}, CVaR95=${rawMcPort?.cvar95}, bins=${rawMcPort?.histogram?.length})`
  );

  // Inspect raw OOXML ZIP XML of BOTH produced .xlsx files + round-trip via FinData.parseXLSX!
  const xlsx3Stmt = [...capturedFiles.values()].find(f => f.name === "IB_3Statement_LiveFormulas.xlsx");
  const xlsxDcfCb = [...capturedFiles.values()].find(f => f.name === "IB_DCF_CapBud_LiveFormulas.xlsx");
  const dl1 = xlsx3Stmt ? FinFiles.buildDownload({ format: "xlsx", name: xlsx3Stmt.name, ...xlsx3Stmt.payload }) : null;
  const dl2 = xlsxDcfCb ? FinFiles.buildDownload({ format: "xlsx", name: xlsxDcfCb.name, ...xlsxDcfCb.payload }) : null;
  const zip1 = dl1?.data ? unzipTextEntries(dl1.data) : {};
  const zip2 = dl2?.data ? unzipTextEntries(dl2.data) : {};
  const allXml1 = Object.values(zip1).join("\n");
  const allXml2 = Object.values(zip2).join("\n");

  const hasIncomeLink = /<f>[^<]*Income_Statement!/.test(allXml1);
  const hasSumFormula = /<f>[^<]*SUM\(/.test(allXml1) || /<f>[^<]*SUM\(/.test(allXml2);
  const hasCapBudFormulas = /<f>[^<]*(?:IRR|NPV|MIRR|PMT)\(/.test(allXml2);
  const hasNumFmt = /<numFmt\b/.test(zip1["xl/styles.xml"] || "") && /1B4332/i.test(zip1["xl/styles.xml"] || "") && /0033CC/i.test(zip1["xl/styles.xml"] || "");
  const hasFrozenPane = /<pane[^>]*state="frozen"/.test(zip1["xl/worksheets/sheet1.xml"] || "");
  const hasFullCalcOnLoad = /<calcPr[^>]*fullCalcOnLoad="1"/.test(zip1["xl/workbook.xml"] || "");

  rec.check(
    "S2_xlsx_ooxml_live_formulas_styles_frozen_pane_calcPr",
    hasIncomeLink && hasSumFormula && hasCapBudFormulas && hasNumFmt && hasFrozenPane && hasFullCalcOnLoad,
    `IncomeLink=${hasIncomeLink}, SUM=${hasSumFormula}, IRR/NPV/PMT=${hasCapBudFormulas}, numFmt+IBColors=${hasNumFmt}, frozenPane=${hasFrozenPane}, fullCalcOnLoad=${hasFullCalcOnLoad}`
  );

  const parsed1 = dl1?.data ? await FinData.parseXLSX(dl1.data.buffer) : null;
  const parsed2 = dl2?.data ? await FinData.parseXLSX(dl2.data.buffer) : null;
  rec.check(
    "S2_xlsx_parseXLSX_round_trip",
    Boolean(parsed1?.rows?.length >= 10 && parsed2?.rows?.length >= 5),
    `3StmtRows=${parsed1?.rows?.length}, DcfCbRows=${parsed2?.rows?.length}`
  );

  const audit = result.audit || {};
  rec.check(
    "S2_harness_v33_audit_and_ledgerStats_PASS",
    audit.passed === true && (audit.errors || 0) === 0 &&
      Array.isArray(audit.engineReport) && audit.engineReport.length >= 12 &&
      Number(audit.ledgerStats?.computations) >= 6,
    `passed=${audit.passed}, errors=${audit.errors}, engines=${audit.engineReport?.length}, computations=${audit.ledgerStats?.computations}`
  );

  return rec.finish({ audit, zDiff });
}

/* ==================== SUITE 3: LIVE ZERO-KEY GLOBAL DATA & LITERATURE ==================== */

async function runSuite3LiveZeroKeyData() {
  console.log("\n=== SUITE 3: Live Zero-Key Global Data & Literature (OpenAlex/Crossref + CATL Dual-Period + Quote/Intel + FactLedger) ===");
  const rec = makeSuiteRecorder("S3", "Live Zero-Key Global Data & Literature + FactLedger v3.3 Reconciliation");

  const ctx = { tables: new Map(), recipes: [], signal: new AbortController().signal };
  const ledger = FinHarness.createFactLedger();

  // 1. Live papers (OpenAlex + Crossref dual source with graceful fallback)
  const papersRes = await FinDeskTools.execute("papers", { query: "Petersen 2009 Estimating Standard Errors in Finance Panel Data Sets", count: 3 }, ctx);
  ledger.record("papers", { query: "Petersen 2009" }, papersRes);
  const topPaper = (papersRes?.items || []).find(p => /10\.1093\/rfs\/hhn053/i.test(String(p.doi || ""))) || papersRes?.items?.[0];
  rec.check(
    "S3_live_papers_verified_doi_and_citation_count",
    Boolean(topPaper && /10\.1093\/rfs\/hhn053/i.test(String(topPaper.doi || "")) && Number(topPaper.citedByCount) > 1000),
    `doi=${topPaper?.doi}, citedBy=${topPaper?.citedByCount}, sources=${JSON.stringify(topPaper?.sources || papersRes?.sources)}`
  );

  // 2. Live financials for CATL (300750) confirming BOTH 2026三季报 AND 2025年报
  const finRes = await FinDeskTools.execute("financials", { symbols: ["300750"], periods: 6 }, ctx);
  ledger.record("financials", { symbols: ["300750"] }, finRes);
  const finStr = JSON.stringify(finRes);
  const fin0 = finRes?.items?.[0] || finRes || {};
  const finPeriods = Array.isArray(fin0.reports) ? fin0.reports : Array.isArray(fin0.periods) ? fin0.periods : Array.isArray(fin0.income) ? fin0.income : [];
  const periodLabels = finPeriods.slice(0, 6).map(p => p?.period || p?.reportName || p?.reportDate || p?.date || String(p));
  const has2026Q3 = /2026[-./]?09|2026三季报|2026Q3/i.test(finStr);
  const has2025Annual = /2025[-./]?12|2025年报|2025FY/i.test(finStr);
  rec.check(
    "S3_live_financials_300750_dual_periods_2026Q3_and_2025FY",
    has2026Q3 && has2025Annual,
    `has2026Q3=${has2026Q3}, has2025Annual=${has2025Annual}, periods=${JSON.stringify(periodLabels)}`
  );

  // 3. Live quote + market_intel for 300750.SZ
  const quoteRes = await FinDeskTools.execute("quote", { symbols: ["300750.SZ"], months: 3 }, ctx);
  ledger.record("quote", { symbols: ["300750.SZ"] }, quoteRes);
  const q0 = quoteRes?.items?.[0] || {};

  const intelRes = await FinDeskTools.execute("market_intel", { symbol: "300750.SZ" }, ctx);
  ledger.record("market_intel", { symbol: "300750.SZ" }, intelRes);
  const intel0 = intelRes?.items?.[0] || intelRes || {};

  const livePrice = Number(q0.price ?? q0.latestPrice ?? q0.close ?? q0.last);
  const livePe = Number(q0.fundamentals?.peTtm ?? q0.pe ?? q0.peTtm ?? intel0?.valuationPercentiles?.peTtm?.current);
  const pe3yPct = Number(intel0?.valuationPercentiles?.peTtm?.win3Y?.percentilePct);
  rec.check(
    "S3_live_quote_and_market_intel_300750",
    Number.isFinite(livePrice) && livePrice > 50 && Number.isFinite(livePe) && livePe > 5 && Number.isFinite(pe3yPct) && Boolean(intel0 && !intel0.error),
    `price=${livePrice}, PE-TTM=${livePe}, mcapYi=${q0.fundamentals?.totalMarketCapYi}, PE3Y_pct=${pe3yPct}%`
  );

  // 4. Reconcile real live document against FactLedger v3.3 + check ledger.stats()
  const stats = ledger.stats();
  const catlDoc = [
    "# 宁德时代（300750.SZ）实时估值与文献核验简报",
    "",
    "> [!SUMMARY] 实时对标摘要",
    `> 宁德时代（300750.SZ）最新股价 ${livePrice.toFixed(2)} 元，统一口径 PE-TTM 为 ${livePe.toFixed(2)} 倍；已核验 2025年报 与 2026三季报 两期核心财务数据。`,
    "",
    "## 一、方法论文献溯源",
    `- 面板标准误聚类参考 Petersen (2009), Review of Financial Studies, DOI: ${topPaper?.doi || "10.1093/rfs/hhn053"}（实时被引次数 ${topPaper?.citedByCount ?? "N/A"} 次）。`,
    "",
    "## 二、实时行情与财报口径",
    `- 最新收盘/实时价：${livePrice.toFixed(2)} 元；PE-TTM：${livePe.toFixed(2)} 倍；已覆盖 2025年报 与 2026三季报。`,
    "",
    "> [!RISK] 风险提示",
    "> 实时行情随交易时段波动，历史估值分位不构成未来收益保证。",
  ].join("\n");

  const audit = FinHarness.auditDocument(catlDoc, {
    factLedger: ledger,
    toolsUsed: ["papers", "financials", "quote", "market_intel"],
  });
  rec.check(
    "S3_factledger_v33_stats_and_12engine_reconciliation_PASS",
    audit.passed === true && (audit.errors || []).length === 0 &&
      Array.isArray(audit.engineReport) && audit.engineReport.length >= 12 &&
      Number(stats?.quotes) >= 1 && Number(stats?.financials) >= 1 && Number(stats?.intel) >= 1 && Number(stats?.verifiedDois) >= 1,
    `auditPass=${audit.passed}, errors=${(audit.errors || []).length}, stats=${JSON.stringify(stats)}`
  );

  return rec.finish({ stats, livePrice, livePe, topDoi: topPaper?.doi, citedByCount: topPaper?.citedByCount });
}

/* ==================== SUITE 4: FULL CHAOS REGRESSION RE-RUN ==================== */

async function runSuite4ChaosRegression() {
  console.log("\n=== SUITE 4: Full Harness v3.2 Chaos Replay Regression Re-Run on Harness v3.3 ===");
  const rec = makeSuiteRecorder("S4", "Full Chaos Replay Regression Re-Run (5/5 Suites, 30/30 Checks)");

  const scriptPath = path.join(__dirname, "harness-v32-chaos-replay.mjs");
  const { stdout, stderr } = await execFileAsync(process.execPath, [scriptPath], { cwd: path.resolve(__dirname, "../.."), timeout: 60000 });
  const m = /HARNESS v3\.2 CHAOS REPLAY:\s*(\d+)\/(\d+)\s*suites PASS\s*\|\s*(\d+)\/(\d+)\s*checks PASS/.exec(stdout);
  const suitesOk = m ? Number(m[1]) : 0;
  const suitesTot = m ? Number(m[2]) : 0;
  const checksOk = m ? Number(m[3]) : 0;
  const checksTot = m ? Number(m[4]) : 0;

  rec.check(
    "S4_chaos_replay_v32_5of5_suites_30of30_checks_PASS_on_v33",
    suitesOk === 5 && suitesTot === 5 && checksOk === checksTot && checksTot >= 30,
    `suites=${suitesOk}/${suitesTot}, checks=${checksOk}/${checksTot}${stderr ? `, stderr=${stderr.slice(0, 120)}` : ""}`
  );

  return rec.finish({ suitesOk, suitesTot, checksOk, checksTot });
}

/* ==================== MARKDOWN REPORT WRITER ==================== */

function renderReport(results, totalDurationMs) {
  const allChecks = results.flatMap(r => r.checks);
  const passedChecks = allChecks.filter(c => c.passed).length;
  const passedSuites = results.filter(r => r.passed).length;
  const lines = [
    "# Findex Wave 10 Full-Spectrum Zero-Cost E2E QA Report (Harness v3.3)",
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
    ["S1", runSuite1Econometrics],
    ["S2", runSuite2QuantAndExcel],
    ["S3", runSuite3LiveZeroKeyData],
    ["S4", runSuite4ChaosRegression],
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
  const mdPath = path.join(opts.outDir, "full-spectrum-v33.md");
  const jsonPath = path.join(opts.outDir, "full-spectrum-v33.json");
  await writeFile(mdPath, renderReport(results, totalDurationMs), "utf8");
  await writeFile(jsonPath, JSON.stringify({ generatedAt: new Date().toISOString(), totalDurationMs, results }, null, 2), "utf8");

  const passedSuites = results.filter(r => r.passed).length;
  const passedChecks = results.reduce((s, r) => s + r.passedCount, 0);
  const totalChecks = results.reduce((s, r) => s + r.totalCount, 0);
  console.log(`\n========================================`);
  console.log(`WAVE 10 FULL-SPECTRUM QA (v3.3): ${passedSuites}/${results.length} suites PASS | ${passedChecks}/${totalChecks} checks PASS (${(totalDurationMs / 1000).toFixed(2)}s)`);
  console.log(`Saved: ${mdPath}`);
  console.log(`========================================`);
  if (passedSuites !== results.length) process.exitCode = 1;
}

main().catch(err => {
  console.error("[v33-qa] FATAL:", err);
  process.exit(1);
});
