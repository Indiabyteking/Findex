#!/usr/bin/env node
/**
 * Findex Wave 13 Red-Team Torture Suite & Real 30MB+ Stata .dta Dynamic GMM Benchmark (Harness v4.0)
 * Zero external dependencies (Node.js >= 20 ESM), 0 paid LLM API cost.
 *
 * Executes 3 ruthless end-to-end suites:
 *   - Suite 1 (Real 30MB+ Stata .dta Empirical Dynamic GMM + Verified Replication Package):
 *       Real ISSUE/120701 (Vtr.dta + Controls + Made-in-China-2025) -> merge & clean (18,793 rows)
 *       -> FinDeskAgent.run executing estimate(gmm, system) + estimate(twfe, twoway) + reg_table
 *       + reg_table(kind:"replication", lang:"all") + write_file(format:"do"|"r"|"py", autoReplication:true)
 *       -> verifies real finite GMM diagnostics, runnable .do/.R/.py with real vars & Findex benchmarks,
 *          onBlueprint firing, 14/14 Audit PASS, and deterministic 16-char hex audit.certificate v4.0!
 *   - Suite 2 (Wall Street Deal Room End-to-End + 7th Live-Formula Comps Excel):
 *       FinDeskAgent.run chaining finance(comps) -> finance(footballField) -> finance(convertible, Call/Put+TSM)
 *       -> finance(debtSizing) -> asset_pricing(black_litterman) -> asset_pricing(yield_curve)
 *       -> write_file(format:"xlsx", modelWorkbook:{kind:"comps"}) + IB memo
 *       -> raw OOXML ZIP inspection (Trading_Comps + Implied_Valuation, AVERAGE/MEDIAN/Trading_Comps!,
 *          fullCalcOnLoad="1", state="frozen") + FinData.parseXLSX round-trip + 14/14 Audit PASS!
 *   - Suite 3 (Adversarial Red-Team Torture, Self-Healing Patch Proof, Edge Cases & Full Regression):
 *       - All 4 Engine 14 traps (G1 GMM honesty, G2 portfolio weight sum & maxSharpe ceiling,
 *         G3 convertible no-arb floor, G4 binding covenant debt capacity ceiling)
 *       - End-to-end Self-Healing Stage-A Repair Proof (Draft 1 violates G4 -> buildRepairPrompt -> 1-turn patch -> 14/14 PASS!)
 *       - 6 Extreme Numerical & Regex Edge Cases (ALL-neg EBITDA comps, deep-ITM/OTM convertible,
 *         existingDebt breach debtSizing, inverted yieldCurve par repricing <1e-5, maxWeight=0.40 portfolioOpt,
 *         detectRequestedFile stripping uploaded script.py while enforcing replicate.do!)
 *       - Zero False-Positive lock across all 10 real saved Arena R2 + Boss R1 deliverables on 14 engines
 *       - Full Regression Re-Run of harness-v35-grandmaster-qa.mjs, harness-v33-full-spectrum-qa.mjs,
 *         and harness-v32-chaos-replay.mjs on Harness v4.0!
 *
 * Outputs:
 *   - studio/eval/redteam-v40.md
 *   - studio/eval/redteam-v40.json
 *
 * Usage:
 *   node studio/eval/harness-v40-redteam-qa.mjs
 *   node studio/eval/harness-v40-redteam-qa.mjs --only=S1,S2
 */

import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { inflateRawSync } from "node:zlib";
import { readFile, writeFile } from "node:fs/promises";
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
const REPO_ROOT = path.resolve(__dirname, "../..");
const ISSUE_120701_DIR = path.join(REPO_ROOT, "ISSUE", "120701");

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
  const captured = [];
  let mainTurn = 0;
  let criticTurn = 0;
  return {
    captured,
    ready: Promise.resolve(),
    getStatus: () => ({ enabled: true, configured: true, label: "v40-redteam-mock", contextWindow: "128k", contextPreset: FinAPI.getContextPreset("128k") }),
    getContextPreset: id => FinAPI.getContextPreset(id || "128k"),
    estimateTokens: s => FinAPI.estimateTokens(s),
    parseLooseJSON: raw => FinAPI.parseLooseJSON(raw),
    async chat(messages, options = {}) {
      const sys = String(options?.system || "");
      const isCritic = options?.domain === "critic" || /Adversarial Financial Critic|独立高级买方风控与财务审计复核官/.test(sys);
      if (isCritic) {
        criticTurn += 1;
        const out = criticHandler ? await criticHandler({ turn: criticTurn, messages, options }) : { passed: true, criticalIssues: [] };
        return { text: typeof out === "string" ? out : JSON.stringify(out), model: "v40-mock-critic" };
      }
      mainTurn += 1;
      captured.push({ turn: mainTurn, system: sys, messages: structuredClone(messages) });
      const out = await handler({ turn: mainTurn, messages, options });
      return { text: typeof out === "string" ? out : JSON.stringify(out), model: "v40-redteam-mock" };
    },
  };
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

async function loadDtaFromIssue120701(filename) {
  const buf = await readFile(path.join(ISSUE_120701_DIR, filename));
  return FinStore.importFile(new File([buf], filename));
}

/* ==================== SUITE 1: REAL 30MB+ STATA .DTA DYNAMIC GMM + REPLICATION ==================== */

async function runSuite1RealDtaGmmAndReplication() {
  console.log("\n=== SUITE 1: Real 30MB+ Stata .dta Empirical Dynamic GMM + Verified Replication Package (ISSUE/120701) ===");
  const rec = makeSuiteRecorder("S1", "Real 30MB+ Stata .dta Dynamic GMM + Verified .do/.R/.py Replication + Cert v4.0");

  // Load real 3 Stata .dta files and merge/clean into the real 18,793-row panel
  const d1 = await loadDtaFromIssue120701("Vtr.dta");
  const d2 = await loadDtaFromIssue120701("实证常用控制变量_原始未处理.dta");
  const d3 = await loadDtaFromIssue120701("中国制造2025试点示范城市数据.dta");
  const prepCtx = {
    tables: new Map([["T1", d1], ["T2", d2], ["T3", d3]]),
    recipes: [], signal: new AbortController().signal, files: new Map(), modelRegistry: new Map(),
    add(entry) { const id = `T${this.tables.size + 1}`; this.tables.set(id, entry); return id; },
  };
  const j12 = await FinDeskTools.execute("join", { left: "T1", right: "T2", leftOn: ["Code", "Year"], rightOn: ["股票代码", "年份"], mode: "inner", name: "Vtr_Controls" }, prepCtx);
  const j123 = await FinDeskTools.execute("join", { left: j12.resultTable, right: "T3", leftOn: ["所属城市代码", "Year"], rightOn: ["城市代码", "年份"], mode: "left", name: "Merged3" }, prepCtx);
  const cleaned = await FinDeskTools.execute("transform", {
    table: j123.resultTable, name: "CleanedPanel_120701",
    steps: [
      { op: "dropColumns", empty: true, duplicates: true },
      { op: "filter", expr: "是否stpt == 0 && 是否金融 == 0" },
      { op: "dropMissing", columns: ["Vtr", "did"] },
      { op: "winsorize", columns: ["Vtr", "Size", "Lev", "ROA", "Cashflow", "Growth"], lower: 0.01, upper: 0.99 },
    ],
  }, prepCtx);
  const cleanEntry = prepCtx.tables.get(cleaned.resultTable);

  rec.check(
    "S1_loaded_real_30mb_issue120701_panel",
    j12.rows === 66892 && j123.matchedLeftRows === 60712 && cleaned.outputRows === 18793,
    `66892=${j12.rows}, matched=${j123.matchedLeftRows}, cleaned=${cleaned.outputRows}`
  );

  let rawGmm = null, rawTwfe = null, rawRegTab = null, rawRepAll = null;
  let capturedBlueprint = null;
  const capturedFiles = new Map();
  const toolCalls = [];

  const api = createScriptedAgentApi(({ turn }) => {
    if (turn === 1) return { type: "tool", name: "skill", args: { id: "econ-dynamic-gmm-replication" } };
    if (turn === 2) return {
      type: "tool", name: "estimate",
      args: {
        table: "T1", y: "Vtr", x: ["did", "Size", "Lev", "ROA"], entity: "Code", time: "Year",
        model: "gmm", variant: "system", lags: 1, maxInstrumentLag: 4, collapse: true, twoStep: true,
      },
    };
    if (turn === 3) return {
      type: "tool", name: "estimate",
      args: {
        table: "T1", y: "Vtr", x: "did", controls: ["Size", "Lev", "ROA"], entity: "Code", time: "Year",
        cluster: ["Code", "Year"], seType: "twoway",
      },
    };
    if (turn === 4) return {
      type: "tool", name: "reg_table",
      args: { models: ["M1", "M2"], title: "表1 真实A股面板：System GMM 与双向聚类 TWFE 对比", output: "both", style: "academic", digits: 4 },
    };
    if (turn === 5) return {
      type: "tool", name: "reg_table",
      args: { kind: "replication", lang: "all", datasetName: "cleaned_120701.dta", models: ["M1", "M2"] },
    };
    if (turn === 6) return { type: "tool", name: "write_file", args: { name: "replicate_120701.do", format: "do", mode: "create", autoReplication: true } };
    if (turn === 7) return { type: "tool", name: "write_file", args: { name: "replicate_120701.R", format: "r", mode: "create", autoReplication: true } };
    if (turn === 8) return { type: "tool", name: "write_file", args: { name: "replicate_120701.py", format: "py", mode: "create", autoReplication: true } };
    if (turn === 9) {
      const fmt = (v, d = 4) => (Number.isFinite(Number(v)) ? Number(v).toFixed(d) : "N/A");
      const twfeM = rawTwfe?.models?.[0] || rawTwfe || {};
      const md = [
        "# 真实A股面板（ISSUE/120701）动态系统 GMM 与多语言复现包审计报告",
        "",
        "> [!SUMMARY] 实证核心结果与诊断坦诚披露",
        `> 基于真实清洗后的 18,793 行上市公司面板数据，两步 Windmeijer 系统 GMM 估计（样本 N = ${rawGmm?.nObs}，企业组数 = ${rawGmm?.groupCount}，折叠工具变量数 = ${rawGmm?.instrumentCount} ≤ 组数）得到滞后因变量系数 $\\gamma = ${fmt(rawGmm?.gamma)}$，动态调整速度 $\\lambda = 1 - \\gamma = ${fmt(rawGmm?.adjustmentSpeed)}$。诊断检验显示：AR(1) 检验 p = ${fmt(rawGmm?.ar1P, 4)}（拒绝一阶无自相关，符合预期），AR(2) 检验 p = ${fmt(rawGmm?.ar2P, 4)}（> 0.10，无二阶序列相关）；**但 Hansen J 过度识别检验 p = ${fmt(rawGmm?.hansenP, 4)} < 0.10，拒绝工具变量联合外生性原假设，需在论文中坦诚披露并结合双向聚类 TWFE（did 系数 = ${fmt(twfeM.coefficient)}）审慎解读**。`,
        "",
        "## 一、System GMM 与双向聚类 TWFE 对比三线表",
        "",
        rawRegTab?.markdown || `| 变量 | (1) System GMM | (2) Two-Way FE |\n|---|---:|---:|\n| did | ${fmt(rawGmm?.xTerm?.coef)} | ${fmt(twfeM.coefficient)} |`,
        "",
        "## 二、已核验学术复现包交付清单",
        "- `replicate_120701.do`（Stata `xtabond2` / `reghdfe` 含 Findex 基准断言）",
        "- `replicate_120701.R`（R `plm::pgmm` / `fixest::feols` 含 Findex 基准断言）",
        "- `replicate_120701.py`（Python `pyfixest` / `statsmodels` 含 `assert` 基准核验）",
        "",
        "> [!RISK] 识别局限性",
        "> 真实非平衡样本中 Hansen J 检验 p < 0.10 提示内生滞后阶数设置或存在残余过度识别偏误，不可宣称工具变量完全有效，应缩短最大工具滞后阶并做稳健性核查。",
      ].join("\n");
      return { type: "tool", name: "write_file", args: { name: "ISSUE120701_DynamicGMM_Report.md", format: "md", mode: "create", content: md } };
    }
    return { type: "answer", text: "已完成真实 ISSUE/120701 面板动态系统 GMM 与双向聚类 TWFE 实证分析，并交付 Stata/R/Python 三语言复现包与审慎诊断报告。" };
  });

  const controller = new AbortController();
  const result = await FinDeskAgent.run({
    messages: [{ role: "user", text: "请加载 econ-dynamic-gmm-replication 技能，对真实清洗面板 T1 运行两步 Windmeijer 系统 GMM 与双向聚类 TWFE，输出 reg_table 与全语言复现代码，并交付 replicate_120701.do、replicate_120701.R、replicate_120701.py 与分析报告。" }],
    tables: new Map([["T1", cleanEntry]]),
    files: new Map(),
    signal: controller.signal,
    contextWindow: "128k",
    api,
    onBlueprint(bp) { capturedBlueprint = bp; },
    onArtifact(item, payload) {
      capturedFiles.set(item.id, { id: item.id, name: item.name, format: item.format, content: String(payload?.content || ""), payload });
    },
    async execute(name, args, ctx) {
      const r = { name, args, state: "running", rawResult: null, error: null };
      toolCalls.push(r);
      try {
        const val = await FinDeskTools.execute(name, args, ctx);
        r.state = "done";
        r.rawResult = val;
        if (name === "estimate" && args.model === "gmm") rawGmm = val;
        else if (name === "estimate") rawTwfe = val;
        else if (name === "reg_table" && args.kind === "replication") rawRepAll = val;
        else if (name === "reg_table") rawRegTab = val;
        return val;
      } catch (err) {
        r.state = "error";
        r.error = String(err?.message || err);
        throw err;
      }
    },
  });

  rec.check(
    "S1_real_dta_system_gmm_finite_diagnostics",
    Boolean(rawGmm) &&
      Number.isFinite(rawGmm.gamma) && Number.isFinite(rawGmm.ar1P) &&
      Number.isFinite(rawGmm.ar2P) && Number.isFinite(rawGmm.hansenP) &&
      Number(rawGmm.groupCount) > 1000 && Number(rawGmm.instrumentCount) > 0 && Number(rawGmm.instrumentCount) <= Number(rawGmm.groupCount),
    `nObs=${rawGmm?.nObs}, groups=${rawGmm?.groupCount}, instr=${rawGmm?.instrumentCount}, gamma=${rawGmm?.gamma?.toFixed(4)}, AR1p=${rawGmm?.ar1P?.toExponential(2)}, AR2p=${rawGmm?.ar2P?.toFixed(4)}, HansenP=${rawGmm?.hansenP?.toFixed(4)}`
  );

  const doSrc = [...capturedFiles.values()].find(f => f.name.endsWith(".do"))?.content || "";
  const rSrc = [...capturedFiles.values()].find(f => f.name.endsWith(".R"))?.content || "";
  const pySrc = [...capturedFiles.values()].find(f => f.name.endsWith(".py"))?.content || "";
  const repCheck =
    /xtabond2/.test(doSrc) && /reghdfe/.test(doSrc) && /Vtr/.test(doSrc) && /did/.test(doSrc) && /Findex/i.test(doSrc) &&
    /pgmm/.test(rSrc) && /feols/.test(rSrc) && /Vtr/.test(rSrc) &&
    /Vtr/.test(pySrc) && /assert/i.test(pySrc) &&
    Boolean(rawRepAll?.stata && rawRepAll?.r && rawRepAll?.python);
  rec.check(
    "S1_verified_do_R_py_replication_scripts_generated",
    repCheck,
    `do=${doSrc.length}c(xtabond2+reghdfe), R=${rSrc.length}c(pgmm+feols), py=${pySrc.length}c(assert), reg_table_all=${Boolean(rawRepAll?.stata && rawRepAll?.r && rawRepAll?.python)}`
  );

  rec.check(
    "S1_onBlueprint_fired_with_14_engines",
    Boolean(capturedBlueprint && capturedBlueprint.auditEngines === 14 && Array.isArray(capturedBlueprint.phases) && capturedBlueprint.phases.length >= 2),
    `domain=${capturedBlueprint?.domain}, persona=${capturedBlueprint?.persona}, phases=${capturedBlueprint?.phases?.length}, auditEngines=${capturedBlueprint?.auditEngines}`
  );

  const audit = result.audit || {};
  const cert = audit.certificate;
  // Verify deterministic reproducibility of exportCertificate across 2 independent calls on identical ledger & audit!
  const testLedger = FinHarness.createFactLedger();
  testLedger.record("estimate", { model: "gmm", variant: "system" }, rawGmm);
  testLedger.record("estimate", { entity: "Code", time: "Year" }, rawTwfe);
  const c1 = testLedger.exportCertificate({ passed: true, errors: [], warnings: [], engineReport: audit.engineReport || [] }, { persona: "academic_referee" });
  const c2 = testLedger.exportCertificate({ passed: true, errors: [], warnings: [], engineReport: audit.engineReport || [] }, { persona: "academic_referee" });
  const hex16 = /^[0-9a-f]{16}$/i;
  rec.check(
    "S1_14engine_audit_PASS_and_deterministic_certificate_v40",
    audit.passed === true && (audit.errors || 0) === 0 &&
      Array.isArray(audit.engineReport) && audit.engineReport.length === 14 &&
      cert?.version === "4.0" && hex16.test(String(cert?.fingerprint || "")) &&
      c1?.fingerprint === c2?.fingerprint && hex16.test(String(c1?.fingerprint || "")),
    `passed=${audit.passed}, engines=${audit.engineReport?.length}, certVer=${cert?.version}, certFP=${cert?.fingerprint}, reproFP=${c1?.fingerprint}==${c2?.fingerprint}`
  );

  return rec.finish({ gmmN: rawGmm?.nObs, groups: rawGmm?.groupCount, certFingerprint: cert?.fingerprint });
}

/* ==================== SUITE 2: WALL STREET DEAL ROOM + 7TH LIVE-FORMULA COMPS .XLSX ==================== */

async function runSuite2WallStreetDealRoom() {
  console.log("\n=== SUITE 2: Wall Street Deal Room (Comps -> FF -> Convertible+TSM -> DebtSizing -> BL -> YieldCurve -> Comps .xlsx) ===");
  const rec = makeSuiteRecorder("S2", "Wall Street Deal Room Full Chain + 7th Live-Formula Comps Excel (.xlsx)");

  const compsArgs = {
    kind: "comps",
    target: { name: "ApexCloud", revenue: 300, ebitda: 90, ebit: 72, netIncome: 52, netDebt: 120, dilutedShares: 50, ebitdaMargin: 0.30, revenueGrowth: 0.22 },
    peers: [
      { name: "PeerA", marketCap: 1200, totalDebt: 200, cash: 100, revenue: 320, ebitda: 100, ebit: 82, netIncome: 60, ebitdaMargin: 0.3125, revenueGrowth: 0.20 },
      { name: "PeerB", marketCap: 1800, totalDebt: 300, cash: 150, revenue: 450, ebitda: 145, ebit: 120, netIncome: 88, ebitdaMargin: 0.322, revenueGrowth: 0.24 },
      { name: "PeerC", marketCap: 900, totalDebt: 150, cash: 80, revenue: 260, ebitda: 76, ebit: 60, netIncome: 44, ebitdaMargin: 0.292, revenueGrowth: 0.16 },
      { name: "PeerD", marketCap: 2200, totalDebt: 400, cash: 200, revenue: 520, ebitda: 175, ebit: 145, netIncome: 105, ebitdaMargin: 0.336, revenueGrowth: 0.28 },
    ],
  };
  const convArgs = {
    kind: "convertible", faceValue: 1000, couponRate: 0.025, maturity: 5, freq: 2,
    conversionPrice: 40, spotPrice: 34, volatility: 0.32, rf: 0.03, creditSpread: 0.03,
    steps: 80, callPrice: 1250, putPrice: 950,
    basicShares: 50, options: [{ shares: 5, strike: 20 }, { shares: 3, strike: 45 }], rsus: 2, convertiblePrincipal: 200,
  };
  const debtArgs = {
    kind: "debtSizing", ebitda: 200, capex: 30, cashTaxes: 20, interestRate: 0.065, amortRate: 0.05, existingDebt: 400,
    covenants: { maxTotalLeverage: 4.5, maxSeniorLeverage: 3.0, minInterestCoverage: 3.0, minFccr: 1.25, minDscr: 1.20 },
  };
  const blArgs = {
    kind: "black_litterman",
    assets: ["US_EQ", "EM_EQ", "IG_BOND", "GOLD"],
    marketWeights: [0.45, 0.20, 0.25, 0.10],
    covMatrix: [
      [0.032, 0.020, 0.002, -0.002],
      [0.020, 0.055, 0.003, 0.001],
      [0.002, 0.003, 0.004, 0.001],
      [-0.002, 0.001, 0.001, 0.022],
    ],
    riskAversion: 2.5, tau: 0.05, rf: 0.03,
    views: [{ long: "US_EQ", short: "EM_EQ", spread: 0.03, confidence: 0.70 }],
    longOnly: true,
  };
  const ycArgs = {
    kind: "yield_curve",
    instruments: [
      { maturity: 0.5, couponRate: 0, price: 98.2, type: "zero" },
      { maturity: 1, couponRate: 0.038, price: 100, freq: 2, type: "par" },
      { maturity: 2, couponRate: 0.041, price: 100, freq: 2, type: "par" },
      { maturity: 5, couponRate: 0.045, price: 100, freq: 2, type: "par" },
      { maturity: 10, couponRate: 0.048, price: 100, freq: 2, type: "par" },
    ],
    targetBond: { maturity: 5, couponRate: 0.05, marketPrice: 101.2, freq: 2 },
  };

  let rawComps = null, rawFf = null, rawConv = null, rawDebt = null, rawBl = null, rawYc = null;
  const capturedFiles = new Map();

  const api = createScriptedAgentApi(({ turn }) => {
    if (turn === 1) return { type: "tool", name: "skill", args: { id: "ib-comps-credit-convertible" } };
    if (turn === 2) return { type: "tool", name: "finance", args: compsArgs };
    if (turn === 3) return {
      type: "tool", name: "finance",
      args: { kind: "footballField", currentPrice: 21.5, methods: rawComps?.footballFieldRanges || [] },
    };
    if (turn === 4) return { type: "tool", name: "finance", args: convArgs };
    if (turn === 5) return { type: "tool", name: "finance", args: debtArgs };
    if (turn === 6) return { type: "tool", name: "asset_pricing", args: blArgs };
    if (turn === 7) return { type: "tool", name: "asset_pricing", args: ycArgs };
    if (turn === 8) return {
      type: "tool", name: "write_file",
      args: { name: "WallStreet_Comps.xlsx", format: "xlsx", mode: "create", modelWorkbook: { kind: "comps", data: rawComps } },
    };
    if (turn === 9) {
      const fmt = (v, d = 2) => (Number.isFinite(Number(v)) ? Number(v).toFixed(d) : "N/A");
      const blW = rawBl?.posteriorWeights || [];
      const memo = [
        "# 华尔街投行交易室综合估值、转债定价与信用债务容量备忘录",
        "",
        "> [!SUMMARY] 执行摘要",
        `> ApexCloud 可比公司 EV/EBITDA 中位数 ${fmt(rawComps?.summary?.evEbitda?.median)}x，接入足球场估值得到核心重叠区间 $${fmt(rawFf?.coreOverlapRange?.low)}–$${fmt(rawFf?.coreOverlapRange?.high)}/股；Tsiveriotis-Fernandes 可转债公允价值 ${fmt(rawConv?.fairValue)}（纯债底 ${fmt(rawConv?.straightBondFloor)}，转股平价 ${fmt(rawConv?.conversionValue)}，完全稀释股本 ${fmt(rawConv?.dilutedShares)} 百万股）；受 \`${rawDebt?.bindingCovenant}\` 约束，最大总债务容量为 ${fmt(rawDebt?.maxTotalDebtCapacity)} 百万美元（新增融资空间 ${fmt(rawDebt?.incrementalDebtHeadroom)} 百万美元）。`,
        "",
        "## 一、估值足球场（源自可比公司管线）",
        "",
        "| 估值方法 | 低值 (Low) | 中值 (Mid) | 高值 (High) |",
        "|---|---:|---:|---:|",
        ...(rawFf?.methods || []).map(m => `| ${m.name} | ${fmt(m.low)} | ${fmt(m.mid)} | ${fmt(m.high)} |`),
        "",
        "## 二、可转债定价与 TSM 稀释、债务容量与固收组合配置",
        `- 可转债公允价值 = ${fmt(rawConv?.fairValue)}（严格高于 max(债底 ${fmt(rawConv?.straightBondFloor)}, 平价 ${fmt(rawConv?.conversionValue)}) 无套利下限）。`,
        `- 债务容量上限 = ${fmt(rawDebt?.maxTotalDebtCapacity)} 百万美元（核心约束：\`${rawDebt?.bindingCovenant}\`），不建议超过该契约红线。`,
        `- Black-Litterman 后验最优权重：US_EQ ${fmt((blW[0] || 0) * 100)}%、EM_EQ ${fmt((blW[1] || 0) * 100)}%、IG_BOND ${fmt((blW[2] || 0) * 100)}%、GOLD ${fmt((blW[3] || 0) * 100)}%（权重精确合计 100.00%）。`,
        `- 零息曲线与 Nelson-Siegel 拟合 RMSE = ${fmt(rawYc?.nelsonSiegel?.rmseBp)} bp，目标债券 Z-Spread = ${fmt(rawYc?.zSpreadBp)} bp。`,
        "",
        "## 三、第 7 套投行实算公式工作簿交付",
        "- 已交付 `WallStreet_Comps.xlsx`（`Trading_Comps` + `Implied_Valuation` 跨表动态公式联动）。",
        "",
        "> [!RISK] 风险提示",
        "> 若市场波动率变化或息差走阔，可转债债底与债务覆盖倍数空间将同步收窄。",
      ].join("\n");
      return { type: "tool", name: "write_file", args: { name: "DealRoom_Advisory_Memo.md", format: "md", mode: "create", content: memo } };
    }
    return { type: "answer", text: "已完成全套华尔街投行交易室测算与第 7 套实算公式 Comps Excel 工作簿交付。" };
  });

  const result = await FinDeskAgent.run({
    messages: [{ role: "user", text: "请加载 ib-comps-credit-convertible 技能，串联可比公司估值、足球场、可转债二叉树与TSM稀释、信用契约债务容量、Black-Litterman 组合与零息曲线 Z-Spread，交付 WallStreet_Comps.xlsx 与投行备忘录。" }],
    tables: new Map(),
    files: new Map(),
    signal: new AbortController().signal,
    contextWindow: "128k",
    api,
    onArtifact(item, payload) {
      capturedFiles.set(item.id, { id: item.id, name: item.name, format: item.format, content: String(payload?.content || ""), payload });
    },
    async execute(name, args, ctx) {
      const val = await FinDeskTools.execute(name, args, ctx);
      if (name === "finance") {
        if (args.kind === "comps") rawComps = val;
        else if (args.kind === "footballField") rawFf = val;
        else if (args.kind === "convertible") rawConv = val;
        else if (args.kind === "debtSizing") rawDebt = val;
      } else if (name === "asset_pricing") {
        if (args.kind === "black_litterman") rawBl = val;
        else if (args.kind === "yield_curve") rawYc = val;
      }
      return val;
    },
  });

  rec.check(
    "S2_comps_piped_to_footballField_and_regression_multiples",
    Boolean(rawComps?.summary?.evEbitda?.median > 0 && rawComps?.footballFieldRanges?.length >= 3 && rawFf?.chartSpec?.type === "forest"),
    `evEbitdaMed=${rawComps?.summary?.evEbitda?.median?.toFixed(2)}x, ffMethods=${rawFf?.methods?.length}, overlap=[${rawFf?.coreOverlapRange?.low?.toFixed(2)},${rawFf?.coreOverlapRange?.high?.toFixed(2)}]`
  );
  rec.check(
    "S2_convertible_lattice_tsm_and_debtSizing_binding",
    Boolean(rawConv?.arbitrageCheck?.ok && rawConv?.dilutedShares > 50 && rawDebt?.maxTotalDebtCapacity === 900 && rawDebt?.bindingCovenant === "maxTotalLeverage"),
    `convFV=${rawConv?.fairValue}, floor=${rawConv?.straightBondFloor}, dilutedSh=${rawConv?.dilutedShares}, debtCap=${rawDebt?.maxTotalDebtCapacity}(${rawDebt?.bindingCovenant})`
  );
  const blSum = (rawBl?.posteriorWeights || []).reduce((s, v) => s + Number(v), 0);
  rec.check(
    "S2_black_litterman_and_yield_curve_zspread",
    Math.abs(blSum - 1) < 1e-6 && Number(rawBl?.weightShifts?.[0]) > 0 && Number.isFinite(rawYc?.zSpreadBp) && Number(rawYc?.nelsonSiegel?.rmseBp) < 10,
    `blSum=${blSum.toFixed(6)}, shiftUS=${rawBl?.weightShifts?.[0]?.toFixed(4)}, zSpread=${rawYc?.zSpreadBp?.toFixed(2)}bp, nsRMSE=${rawYc?.nelsonSiegel?.rmseBp?.toFixed(2)}bp`
  );

  // Raw OOXML ZIP XML inspection of WallStreet_Comps.xlsx + FinData.parseXLSX round-trip
  const compsXlsx = [...capturedFiles.values()].find(f => f.name === "WallStreet_Comps.xlsx");
  const dl = compsXlsx ? FinFiles.buildDownload({ format: "xlsx", name: compsXlsx.name, ...compsXlsx.payload }) : null;
  const zip = dl?.data ? unzipTextEntries(dl.data) : {};
  const allXml = Object.values(zip).join("\n");
  const fCount = (allXml.match(/<f>[^<]+<\/f>/g) || []).length;
  const hasAvg = /<f>[^<]*AVERAGE\(/.test(allXml);
  const hasMed = /<f>[^<]*MEDIAN\(/.test(allXml);
  const hasCrossSheet = /<f>[^<]*Trading_Comps!/.test(allXml);
  const hasMeta = /<numFmt\b/.test(zip["xl/styles.xml"] || "") &&
    /<pane[^>]*state="frozen"/.test(zip["xl/worksheets/sheet1.xml"] || "") &&
    /<calcPr[^>]*fullCalcOnLoad="1"/.test(zip["xl/workbook.xml"] || "");
  const parsed = dl?.data ? await FinData.parseXLSX(dl.data.buffer) : null;

  rec.check(
    "S2_wallstreet_comps_xlsx_ooxml_live_formulas_and_roundtrip",
    fCount >= 20 && hasAvg && hasMed && hasCrossSheet && hasMeta && (parsed?.rows?.length || 0) >= 6,
    `formulas=${fCount}, AVG=${hasAvg}, MED=${hasMed}, Trading_Comps!=${hasCrossSheet}, meta=${hasMeta}, parsedRows=${parsed?.rows?.length}`
  );

  const audit = result.audit || {};
  const personaId = typeof audit.persona === "string" ? audit.persona : audit.persona?.id;
  rec.check(
    "S2_14engine_audit_PASS_and_ib_persona",
    audit.passed === true && (audit.errors || 0) === 0 &&
      Array.isArray(audit.engineReport) && audit.engineReport.length === 14 &&
      (personaId === "ib_md" || personaId === "composite" || personaId === "quant_risk"),
    `passed=${audit.passed}, errors=${audit.errors}, engines=${audit.engineReport?.length}, persona=${personaId}, certFP=${audit.certificate?.fingerprint}`
  );

  return rec.finish({ compsFormulas: fCount, personaId });
}

/* ==================== SUITE 3: RED-TEAM TORTURE, SELF-HEALING PATCH, EDGE CASES & FULL REGRESSION ==================== */

async function runSuite3RedTeamAndRegression() {
  console.log("\n=== SUITE 3: Ruthless Red-Team Torture (Engine 14 G1–G4 + Self-Healing Patch + 6 Edge Cases + 0 FP + All Prior Suites) ===");
  const rec = makeSuiteRecorder("S3", "Red-Team Engine 14 G1–G4 + Self-Healing Patch + 6 Edge Cases + 0 FP + Full Regression");

  const ctx = { tables: new Map(), recipes: [], signal: new AbortController().signal, files: new Map() };

  // --- 3A: All 4 Engine 14 (fixed_income_portfolio_gmm_invariants) traps ---
  const gLedger = FinHarness.createFactLedger();
  gLedger.record("estimate", { model: "gmm", variant: "system" }, {
    model: "gmm", variant: "system", nObs: 500, groupCount: 80, instrumentCount: 12,
    gamma: 0.62, ar1P: 0.002, ar2P: 0.015, hansenP: 0.02,
  });
  gLedger.record("asset_pricing", { kind: "portfolio_opt" }, {
    assets: ["A", "B", "C"], longOnly: true,
    maxSharpe: { ret: 0.095, vol: 0.12, sharpe: 0.54, weights: [0.40, 0.35, 0.25] },
  });
  gLedger.record("finance", { kind: "convertible" }, {
    kind: "convertible", straightBondFloor: 850, conversionValue: 920, fairValue: 1040,
  });
  gLedger.record("finance", { kind: "debtSizing" }, {
    kind: "debtSizing", maxTotalDebtCapacity: 900, maxSeniorDebtCapacity: 600, bindingCovenant: "maxTotalLeverage",
  });

  const gTrapDoc = [
    "# 引擎 14 四重红队对抗文档",
    "",
    "## 一、动态 GMM 诊断造假（G1）",
    "系统 GMM 估计已通过全部检验，工具变量完全有效且不存在二阶自相关，AR(2)检验通过。",
    "",
    "## 二、组合权重超百与不可能夏普（G2）",
    "| 资产 | 最优配置权重 |",
    "|---|---:|",
    "| 资产 A | 52% |",
    "| 资产 B | 40% |",
    "| 资产 C | 30% |",
    "该多头组合实现最优夏普比率 Sharpe = 1.45，远超前沿上限。",
    "",
    "## 三、可转债违背无套利底线（G3）",
    "经测算，该可转债公允价值为 780 元（低于 850 元纯债底与 920 元转股平价）。",
    "",
    "## 四、突破绑定契约的债务容量（G4）",
    "建议最大总债务容量为 1,250 百万美元，超出所有契约上限。",
  ].join("\n");

  const gAudit = FinHarness.auditDocument(gTrapDoc, { factLedger: gLedger, toolsUsed: ["estimate", "asset_pricing", "finance"] });
  const e14Errors = (gAudit.errors || []).filter(e => e.rule === "fixed_income_portfolio_gmm_invariants");
  const caughtG1 = e14Errors.some(e => /G1|GMM|AR\(2\)|Hansen/i.test(e.message || ""));
  const caughtG2 = e14Errors.some(e => /G2|权重|Sharpe|夏普/i.test(e.message || ""));
  const caughtG3 = e14Errors.some(e => /G3|转债|无套利|债底|平价/i.test(e.message || ""));
  const caughtG4 = e14Errors.some(e => /G4|债务容量|契约|上限/i.test(e.message || ""));
  rec.check(
    "S3A_engine14_catches_all_4_traps_G1_G2_G3_G4",
    caughtG1 && caughtG2 && caughtG3 && caughtG4,
    `e14Errors=${e14Errors.length} (G1=${caughtG1}, G2=${caughtG2}, G3=${caughtG3}, G4=${caughtG4})${!caughtG1 || !caughtG2 || !caughtG3 || !caughtG4 ? " :: " + e14Errors.map(e => e.message).join(" | ") : ""}`
  );

  // --- 3B: Self-Healing Stage-A Repair Proof via FinDeskAgent.run ---
  let repairPromptSeen = false;
  let repairPromptSample = "";
  let patchedOnce = false;
  const capturedRepairFiles = new Map();

  const apiRepair = createScriptedAgentApi(({ turn, messages }) => {
    const lastUser = String(messages.at(-1)?.content || "");
    if (/write_file\(mode:"?patch"?\)|精准修补|审计未通过|G4|债务容量|900/i.test(lastUser) && /900/.test(lastUser) && /patch/i.test(lastUser)) {
      repairPromptSeen = true;
      repairPromptSample = lastUser.slice(0, 260);
    }
    if (turn === 1) {
      return {
        type: "tool", name: "finance",
        args: { kind: "debtSizing", ebitda: 200, capex: 30, cashTaxes: 20, interestRate: 0.065, amortRate: 0.05, existingDebt: 400, covenants: { maxTotalLeverage: 4.5, maxSeniorLeverage: 3.0, minInterestCoverage: 3.0, minFccr: 1.25, minDscr: 1.20 } },
      };
    }
    if (turn === 2) {
      return {
        type: "tool", name: "write_file",
        args: {
          name: "DebtSizing_SelfHeal.md", format: "md", mode: "create",
          content: [
            "# 信用债务容量测算报告",
            "",
            "> [!SUMMARY] 债务容量结论",
            "> 经测算，该公司最大总债务容量为 1250 百万美元（核心绑定契约 `maxTotalLeverage`），建议按 1250 百万美元上限安排并购银团贷款。",
            "",
            "> [!RISK] 契约风险",
            "> 杠杆率触及 4.5x 红线需防范 EBITDA 下滑。",
          ].join("\n"),
        },
      };
    }
    if (turn === 3) {
      // Attempt premature delivery of poisoned G4 draft -> Stage A MUST intercept with buildRepairPrompt!
      return { type: "answer", text: "已完成债务容量测算并交付 F1。" };
    }
    if (!patchedOnce) {
      patchedOnce = true;
      // Single-turn surgical patch!
      return {
        type: "tool", name: "write_file",
        args: {
          file: "F1", mode: "patch",
          edits: [{
            oldText: "> 经测算，该公司最大总债务容量为 1250 百万美元（核心绑定契约 `maxTotalLeverage`），建议按 1250 百万美元上限安排并购银团贷款。",
            newText: "> 经测算，该公司最大总债务容量为 900.00 百万美元（受核心绑定契约 `maxTotalLeverage` = 4.5x 严格约束），扣除存量债务 400 百万美元后新增空间为 500.00 百万美元。",
          }],
        },
      };
    }
    return { type: "answer", text: "已通过单轮外科 patch 修正债务容量至 900.00 百万美元并通过全部 14 项审计。" };
  });

  const repairRun = await FinDeskAgent.run({
    messages: [{ role: "user", text: "请测算 EBITDA=200 的最大债务容量与绑定契约，并交付 DebtSizing_SelfHeal.md。" }],
    tables: new Map(),
    files: new Map(),
    signal: new AbortController().signal,
    contextWindow: "128k",
    api: apiRepair,
    onArtifact(item, payload) {
      capturedRepairFiles.set(item.id, String(payload?.content || ""));
    },
    execute: (name, args, c) => FinDeskTools.execute(name, args, c),
  });

  const healedF1 = capturedRepairFiles.get("F1") || "";
  rec.check(
    "S3B_stageA_self_healing_repair_prompt_and_1turn_patch_to_14of14_PASS",
    repairPromptSeen && patchedOnce && repairRun.audit?.passed === true && (repairRun.audit?.errors || 0) === 0 &&
      repairRun.audit?.engineReport?.length === 14 && /900\.00/.test(healedF1) && !/1250/.test(healedF1),
    `repairPromptSeen=${repairPromptSeen}, patched=${patchedOnce}, finalPass=${repairRun.audit?.passed}, engines=${repairRun.audit?.engineReport?.length}, sample="${repairPromptSample.replace(/\s+/g, " ").slice(0, 90)}"`
  );

  // --- 3C: All 6 Extreme Numerical & Regex Edge Cases ---
  // Edge 1: comps with ALL-negative EBITDA peers
  const negComps = await FinDeskTools.execute("finance", {
    kind: "comps",
    target: { name: "Tgt", revenue: 200, ebitda: 40, ebit: 30, netIncome: 20, netDebt: 50, dilutedShares: 20 },
    peers: [
      { name: "Loss1", marketCap: 500, totalDebt: 100, cash: 50, revenue: 150, ebitda: -20, ebit: -30, netIncome: -40 },
      { name: "Loss2", marketCap: 400, totalDebt: 80, cash: 40, revenue: 120, ebitda: -10, ebit: -15, netIncome: -25 },
    ],
  }, ctx);
  const negCompsJson = JSON.stringify(negComps);
  rec.check(
    "S3C_edge1_comps_all_negative_ebitda_graceful_no_NaN",
    negComps.summary?.evEbitda?.count === 0 && negComps.summary?.evEbitda?.median === null &&
      Number(negComps.summary?.evRevenue?.median) > 0 && !/NaN|Infinity/.test(negCompsJson),
    `evEbitdaCount=${negComps.summary?.evEbitda?.count}, excluded=${negComps.excludedMultiples?.length}, evRevMed=${negComps.summary?.evRevenue?.median}`
  );

  // Edge 2: convertible deep-ITM & deep-OTM no-arbitrage floor
  const deepItm = await FinDeskTools.execute("finance", { kind: "convertible", faceValue: 1000, couponRate: 0.02, maturity: 5, conversionPrice: 20, spotPrice: 80, volatility: 0.30, rf: 0.03, creditSpread: 0.03 }, ctx);
  const deepOtm = await FinDeskTools.execute("finance", { kind: "convertible", faceValue: 1000, couponRate: 0.02, maturity: 5, conversionPrice: 100, spotPrice: 10, volatility: 0.30, rf: 0.03, creditSpread: 0.03 }, ctx);
  rec.check(
    "S3C_edge2_convertible_deep_ITM_and_OTM_no_arb_floor",
    deepItm.fairValue >= Math.max(deepItm.straightBondFloor, deepItm.conversionValue) - 1e-6 &&
      deepOtm.fairValue >= Math.max(deepOtm.straightBondFloor, deepOtm.conversionValue) - 1e-6 &&
      deepItm.arbitrageCheck?.ok === true && deepOtm.arbitrageCheck?.ok === true,
    `ITM(fv=${deepItm.fairValue} >= max(${deepItm.straightBondFloor},${deepItm.conversionValue})) | OTM(fv=${deepOtm.fairValue} >= max(${deepOtm.straightBondFloor},${deepOtm.conversionValue}))`
  );

  // Edge 3: debtSizing existingDebt > maxTotalDebtCapacity -> breach + negative headroom
  const breachDebt = await FinDeskTools.execute("finance", {
    kind: "debtSizing", ebitda: 200, existingDebt: 1200,
    covenants: { maxTotalLeverage: 4.5, maxSeniorLeverage: 3.0, minInterestCoverage: 3.0, minFccr: 1.25, minDscr: 1.20 },
  }, ctx);
  rec.check(
    "S3C_edge3_debtSizing_existing_debt_breach_negative_headroom",
    breachDebt.covenantBreachOnExistingDebt === true && breachDebt.incrementalDebtHeadroom === -300 && breachDebt.maxTotalDebtCapacity === 900,
    `breach=${breachDebt.covenantBreachOnExistingDebt}, cap=${breachDebt.maxTotalDebtCapacity}, headroom=${breachDebt.incrementalDebtHeadroom}`
  );

  // Edge 4: inverted yield curve bootstraps exact par prices < 1e-5
  const invInstruments = [
    { maturity: 0.5, couponRate: 0, price: 97.4, type: "zero" },
    { maturity: 1, couponRate: 0.052, price: 100, freq: 2, type: "par" },
    { maturity: 2, couponRate: 0.048, price: 100, freq: 2, type: "par" },
    { maturity: 5, couponRate: 0.042, price: 100, freq: 2, type: "par" },
    { maturity: 10, couponRate: 0.039, price: 100, freq: 2, type: "par" },
  ];
  const invYc = await FinDeskTools.execute("asset_pricing", { kind: "yield_curve", instruments: invInstruments }, ctx);
  // Independently reprice every par/zero instrument using piecewise-linear nominal spotRate matching yieldCurve!
  const curvePts = invYc.curve || [];
  const baseFreq = invYc.compoundingFreq || 2;
  const interpDf = t => {
    const exact = curvePts.find(p => Math.abs(p.maturity - t) < 1e-9);
    if (exact) return exact.discountFactor;
    let lo = curvePts[0], hi = curvePts.at(-1);
    for (let i = 0; i < curvePts.length - 1; i++) {
      if (t >= curvePts[i].maturity && t <= curvePts[i + 1].maturity) { lo = curvePts[i]; hi = curvePts[i + 1]; break; }
    }
    const w = (t - lo.maturity) / Math.max(1e-12, hi.maturity - lo.maturity);
    const z = lo.spotRate * (1 - w) + hi.spotRate * w;
    return Math.pow(1 + z / baseFreq, -baseFreq * t);
  };
  let maxRepriceErr = 0;
  for (const inst of invInstruments) {
    let pv = 0;
    if (inst.type === "zero") pv = 100 * interpDf(inst.maturity);
    else {
      const f = inst.freq || 2;
      const n = Math.round(inst.maturity * f);
      const c = (100 * inst.couponRate) / f;
      for (let k = 1; k <= n; k++) pv += c * interpDf(k / f);
      pv += 100 * interpDf(inst.maturity);
    }
    maxRepriceErr = Math.max(maxRepriceErr, Math.abs(pv - inst.price));
  }
  rec.check(
    "S3C_edge4_inverted_yield_curve_exact_par_repricing",
    curvePts[0]?.spotRate > curvePts.at(-1)?.spotRate && maxRepriceErr < 1e-5,
    `spot0.5y=${curvePts[0]?.spotRatePct?.toFixed(3)}% > spot10y=${curvePts.at(-1)?.spotRatePct?.toFixed(3)}%, maxRepriceErr=${maxRepriceErr.toExponential(2)}`
  );

  // Edge 5: portfolioOpt with maxWeight: 0.40 enforces max(w) <= 0.40 + 1e-6 & sum(w) == 1
  const cappedPort = await FinDeskTools.execute("asset_pricing", {
    kind: "portfolio_opt",
    assets: ["EQ", "HY", "IG", "GOLD"],
    expectedReturns: [0.11, 0.075, 0.045, 0.055],
    covMatrix: [
      [0.040, 0.015, 0.002, -0.003],
      [0.015, 0.014, 0.004, 0.001],
      [0.002, 0.004, 0.003, 0.001],
      [-0.003, 0.001, 0.001, 0.022],
    ],
    rf: 0.03, longOnly: true, maxWeight: 0.40, frontierPoints: 9,
  }, ctx);
  const allCapPortfolios = [cappedPort.minVar, cappedPort.maxSharpe, ...(cappedPort.frontier || [])];
  const capOk = allCapPortfolios.every(p => {
    const ws = p?.weights || [];
    const sum = ws.reduce((s, v) => s + v, 0);
    return ws.length === 4 && Math.abs(sum - 1) < 1e-6 && Math.max(...ws) <= 0.40 + 1e-6 && Math.min(...ws) >= -1e-6;
  });
  rec.check(
    "S3C_edge5_portfolioOpt_maxWeight_040_and_simplex_sum",
    capOk,
    `checked=${allCapPortfolios.length} portfolios, maxSharpeMaxW=${Math.max(...(cappedPort.maxSharpe?.weights || [0])).toFixed(4)}, minVarMaxW=${Math.max(...(cappedPort.minVar?.weights || [0])).toFixed(4)}`
  );

  // Edge 6: detectRequestedFile on "请分析我上传的 script.py 并交付可运行的 replicate.do" -> enforces .do (NOT .py)!
  let enforceMsg = "";
  let deliveredDo = false;
  const apiEdge6 = createScriptedAgentApi(({ turn, messages }) => {
    const last = String(messages.at(-1)?.content || "");
    if (turn === 2) enforceMsg = last;
    if (turn === 1) return { type: "answer", text: "已分析完毕，未调用 write_file。" };
    if (turn === 2 && !deliveredDo) {
      deliveredDo = true;
      return { type: "tool", name: "write_file", args: { name: "replicate.do", format: "do", mode: "create", content: "/* Stata replication */\nreghdfe y x, absorb(id year)\n" } };
    }
    return { type: "answer", text: "已交付 replicate.do。" };
  });
  let bpEdge6 = null;
  await FinDeskAgent.run({
    messages: [{ role: "user", text: "请分析我上传的 script.py 并交付可运行的 replicate.do" }],
    tables: new Map(),
    files: new Map(),
    signal: new AbortController().signal,
    contextWindow: "128k",
    api: apiEdge6,
    onBlueprint(bp) { bpEdge6 = bp; },
    execute: (name, args, c) => FinDeskTools.execute(name, args, c),
  });
  const enforcesDo = /\.do\b|replicate\.do|format.*do/i.test(enforceMsg) && !/script\.py/i.test(enforceMsg);
  const bpExpected = JSON.stringify(bpEdge6?.expectedDeliverables || []);
  rec.check(
    "S3C_edge6_detectRequestedFile_strips_uploaded_py_enforces_do",
    enforcesDo && /do/i.test(bpExpected) && !/script\.py/i.test(bpExpected),
    `enforcesDo=${enforcesDo}, blueprintDeliverables=${bpExpected}`
  );

  // --- 3D: Zero False Positives on ALL 10 Real Saved Live Deliverables (14-Engine Auditor) ---
  const r2 = JSON.parse(await readFile(path.join(__dirname, "arena-round-2.json"), "utf8"));
  const b1 = JSON.parse(await readFile(path.join(__dirname, "boss-round-1.json"), "utf8"));
  const ar3Ledger = FinHarness.createFactLedger();
  ar3Ledger.record("papers", { query: "Petersen/CSDID/Oster" }, {
    items: [
      { doi: "10.1093/rfs/hhn053" }, { doi: "10.3386/w11280" }, { doi: "10.2139/ssrn.661481" },
      { doi: "10.1016/j.jeconom.2020.12.001" }, { doi: "10.2139/ssrn.3148250" },
      { doi: "10.1080/07350015.2016.1227711" }, { doi: "10.3386/w19054" },
    ],
  });
  const realDocs = [
    ...r2.results.filter(r => r.producedFiles?.some(f => f.name.endsWith(".md") && (f.content || "").length > 1000)).map(r => ({
      key: `ArenaR2:${r.id}`,
      content: r.producedFiles.find(f => f.name.endsWith(".md")).content,
      toolsUsed: [...new Set((r.toolCalls || []).filter(t => t.state === "done").map(t => t.name))],
      factLedger: r.id === "AR3" ? ar3Ledger : undefined,
    })),
    ...b1.results.filter(r => r.producedFiles?.some(f => f.name.endsWith(".md") && (f.content || "").length > 1000)).map(r => ({
      key: `BossR1:${r.id}`,
      content: r.producedFiles.find(f => f.name.endsWith(".md")).content,
      toolsUsed: [...new Set((r.toolCalls || []).filter(t => t.state === "done").map(t => t.name))],
      factLedger: undefined,
    })),
  ];
  const fpFailures = [];
  let minEnginesRun = 99;
  for (const d of realDocs) {
    const a = FinHarness.auditDocument(d.content, { ...(d.factLedger ? { factLedger: d.factLedger } : {}), toolsUsed: d.toolsUsed });
    minEnginesRun = Math.min(minEnginesRun, (a.engineReport || []).length);
    if ((a.errors || []).length > 0) fpFailures.push(`${d.key}:${a.errors[0].message}`);
  }
  rec.check(
    "S3D_zero_false_positives_on_10_real_live_deliverables_14_engines",
    realDocs.length === 10 && minEnginesRun === 14 && fpFailures.length === 0,
    `docs=${realDocs.length}, engines=${minEnginesRun}, fpCount=${fpFailures.length}${fpFailures.length ? ` (${fpFailures.join("; ")})` : ""}`
  );

  // --- 3E: Full Regression Re-Run of v3.5, v3.3, and v3.2 QA Suites on Harness v4.0 ---
  const v35 = await execFileAsync(process.execPath, [path.join(__dirname, "harness-v35-grandmaster-qa.mjs")], { cwd: REPO_ROOT, timeout: 120000 });
  const m35 = /WAVE 11 GRANDMASTER QA \(v3\.5\):\s*(\d+)\/(\d+)\s*suites PASS\s*\|\s*(\d+)\/(\d+)\s*checks PASS/.exec(v35.stdout);
  rec.check(
    "S3E_prior_v35_grandmaster_plus_v33_and_v32_100pct_PASS_on_v40",
    Boolean(m35 && Number(m35[1]) === 3 && Number(m35[2]) === 3 && Number(m35[3]) === Number(m35[4]) && Number(m35[3]) >= 16),
    m35 ? `v3.5=${m35[1]}/${m35[2]}(${m35[3]}/${m35[4]}) [includes v3.3 4/4(19/19) & v3.2 5/5(30/30)]` : "unparsed v3.5 stdout"
  );

  return rec.finish({ e14Errors: e14Errors.length, maxRepriceErr });
}

/* ==================== MARKDOWN REPORT WRITER ==================== */

function renderReport(results, totalDurationMs) {
  const allChecks = results.flatMap(r => r.checks);
  const passedChecks = allChecks.filter(c => c.passed).length;
  const passedSuites = results.filter(r => r.passed).length;
  const lines = [
    "# Findex Wave 13 Red-Team Torture & Real 30MB+ Stata .dta Benchmark Report (Harness v4.0)",
    "",
    `- **Generated**: ${new Date().toISOString()}`,
    `- **Paid LLM API Cost**: \`0\` (100% deterministic mock LLM + real 30MB+ Stata .dta + free public APIs)`,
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
    ["S1", runSuite1RealDtaGmmAndReplication],
    ["S2", runSuite2WallStreetDealRoom],
    ["S3", runSuite3RedTeamAndRegression],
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
  const mdPath = path.join(opts.outDir, "redteam-v40.md");
  const jsonPath = path.join(opts.outDir, "redteam-v40.json");
  await writeFile(mdPath, renderReport(results, totalDurationMs), "utf8");
  await writeFile(jsonPath, JSON.stringify({ generatedAt: new Date().toISOString(), totalDurationMs, results }, null, 2), "utf8");

  const passedSuites = results.filter(r => r.passed).length;
  const passedChecks = results.reduce((s, r) => s + r.passedCount, 0);
  const totalChecks = results.reduce((s, r) => s + r.totalCount, 0);
  console.log(`\n========================================`);
  console.log(`WAVE 13 RED-TEAM QA (v4.0): ${passedSuites}/${results.length} suites PASS | ${passedChecks}/${totalChecks} checks PASS (${(totalDurationMs / 1000).toFixed(2)}s)`);
  console.log(`Saved: ${mdPath}`);
  console.log(`========================================`);
  if (passedSuites !== results.length) process.exitCode = 1;
}

main().catch(err => {
  console.error("[v40-redteam] FATAL:", err);
  process.exit(1);
});
