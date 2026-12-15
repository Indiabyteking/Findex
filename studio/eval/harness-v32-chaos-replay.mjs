#!/usr/bin/env node
/**
 * Findex Harness v3.2 Deterministic Offline Chaos & Replay Verification Suite (Wave 9D)
 * Zero external dependencies (Node.js >= 20 ESM), 0 live LLM API cost.
 *
 * Replays EVERY real Round 1, Round 2, and Boss Round 1 failure trajectory end-to-end
 * through real FinDeskAgent.run + FinDeskTools + FinAnalytics + FinHarness.auditDocument:
 *
 *   - Replay 1 (FE1 Chaos):
 *       1A. Multi-column Fama-MacBeth + Shanken + Portfolio Sort + GRS deliverable (real R2 FE1 F1)
 *           -> 0 false [E2] errors, while genuine coefficient fabrication IS caught!
 *       1B. compactCallForEvent anti-schema-poisoning (0 fake chars/editsCount/tailSnippet keys in args)
 *           + 3-strike consecutive-tool-error Circuit-Breaker Pivot Directive on write_file(patch)!
 *       1C. Hard runaway-loop termination (stubborn repeated failures break cleanly <= 7 calls, never 24x/36x)!
 *
 *   - Replay 2 (CF1 Chaos + HTTP 402 Fail-Fast):
 *       2A. calculate 80-expr (via FinDeskAgent.run) & 256-expr batch succeed in 1 shot!
 *       2B. CorpFin ergonomics: object-array dcf.cashflows, ma.totalConsideration, nested credit.{altman,merton}!
 *       2C. Repeated calculate failure triggers 3-strike Circuit-Breaker Pivot & recovers cleanly!
 *       2D. HTTP 402 Insufficient Balance fails fast in 1 attempt (0 retry storms) with clear Chinese message!
 *
 *   - Replay 3 (BOSS1 Real 3-File Stata .dta ISSUE/120701 + BOSS2 Numeric timeCol Chronological Sort):
 *       3A. Real Vtr.dta + Controls + Made-in-China-2025 -> inner/left join -> clean/winsorize
 *           -> Two-Way Cluster TWFE -> Automatic Maximal Balanced-Window Goodman-Bacon (|sum - twfe| < 1e-10)
 *           -> CSDID + SunAb + Oster -> reg_table (auto FE Yes/No + booktabs LaTeX)
 *           -> .md + academic .docx -> 12-Engine FinHarness.auditDocument PASS!
 *       3B. Numeric timeCol ("day" = 1..200) vs ISO string ("date") yields identical (<1e-10) GARCH(1,1)
 *           & Cointegration results (true pair coint=true, spurious RW trap coint=false)!
 *
 *   - Replay 4 (BOSS5 6-Trap Adversarial Gauntlet + BOSS6 Genuine 2-Turn Surgical Revision):
 *       4A. BOSS5 poisoned draft (imbalanced BS, fake DOI, promissory R2 baoben, draft bleed, [TBD], flipped Beneish)
 *           -> Stage A deterministic audit intercepts -> surgical patch -> Stage B Critic intercepts remaining subtle trap
 *           -> surgical patch -> final 12-Engine audit PASS (0 errors)!
 *       4B. BOSS6 2-turn surgical revision sharing workspace F1:
 *           Turn 1 creates F1 (WACC 8.50%, PPS 21.622); Turn 2 patches F1 to WACC 9.50%, PPS 18.185 + Pessimistic section
 *           -> F1 reused (0 F2 dupes), 0 duplicate headings, untouched sections preserved, 12-Engine audit PASS!
 *
 *   - Replay 5 (Real 1212评分报告 Reference Answer & 12-Gate Audit + ALL Saved R2 & Boss R1 Deliverables Audit):
 *       5A. Audits ALL 10 real saved live LLM deliverables (Arena R2: AR1, AR2, AR3, FE1, FE2, CF2, CF3;
 *           Boss R1: BOSS1, BOSS2, BOSS3) -> 0 false positives across all clean deliverables!
 *       5B. Audits real 评分报告/1212评分报告/FinAgent-Bench_Q01-Q10_参考解答.md + 12-for-12 poisoned mega-doc
 *           -> catches 100% of real 1212 regression defects!
 *
 * Usage:
 *   node studio/eval/harness-v32-chaos-replay.mjs
 *   node studio/eval/harness-v32-chaos-replay.mjs --only=R1,R2
 */

import path from "node:path";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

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
const STUDIO_DIR = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(STUDIO_DIR, "..");
const ISSUE_120701_DIR = path.join(REPO_ROOT, "ISSUE", "120701");
const BENCH_DIR = path.join(REPO_ROOT, "评分报告", "1212评分报告");

/* ==================== CLI ARGS ==================== */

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

/* ==================== ASSERTION & TEST HARNESS ==================== */

function makeSuiteRecorder(id, title) {
  const startedAt = Date.now();
  const checks = [];
  return {
    id,
    title,
    check(name, cond, detail = "") {
      const passed = Boolean(cond);
      checks.push({ name, passed, detail: String(detail || "") });
      const icon = passed ? "PASS" : "FAIL";
      console.log(`  [${icon}] ${name}${detail ? ` — ${detail}` : ""}`);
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

/* ==================== SCRIPTED DETERMINISTIC MOCK API ==================== */

function createScriptedAgentApi(handler, { criticHandler } = {}) {
  const mainRequests = [];
  const criticRequests = [];
  let mainTurn = 0;
  let criticTurn = 0;

  return {
    mainRequests,
    criticRequests,
    ready: Promise.resolve(),
    getStatus: () => ({ enabled: true, configured: true, label: "chaos-mock-v32", contextWindow: "128k", contextPreset: FinAPI.getContextPreset("128k") }),
    getContextPreset: id => FinAPI.getContextPreset(id || "128k"),
    estimateTokens: s => FinAPI.estimateTokens(s),
    parseLooseJSON: raw => FinAPI.parseLooseJSON(raw),
    async chat(messages, options = {}) {
      const sys = String(options?.system || "");
      const isCritic = options?.domain === "critic" || /Adversarial Financial Critic|独立高级买方风控与财务审计复核官/.test(sys);
      if (isCritic) {
        criticTurn += 1;
        criticRequests.push({ turn: criticTurn, messages: structuredClone(messages), system: sys });
        const out = criticHandler
          ? await criticHandler({ turn: criticTurn, messages, options })
          : { passed: true, criticalIssues: [] };
        return { text: typeof out === "string" ? out : JSON.stringify(out), model: "chaos-mock-critic" };
      }
      mainTurn += 1;
      mainRequests.push({ turn: mainTurn, messages: structuredClone(messages), system: sys });
      const out = await handler({ turn: mainTurn, messages, options });
      return { text: typeof out === "string" ? out : JSON.stringify(out), model: "chaos-mock-v32" };
    },
  };
}

async function runAgentTurn({ prompt, tables = new Map(), filesStore = new Map(), convMessages = [], api }) {
  const toolCalls = [];
  const capturedFiles = new Map();
  const nextConv = [...convMessages, { role: "user", text: prompt }];
  const controller = new AbortController();

  const result = await FinDeskAgent.run({
    messages: nextConv,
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

  nextConv.push({ role: "assistant", text: result?.text || "", ...(result?.document ? { document: result.document } : {}) });
  return { result, toolCalls, capturedFiles, filesStore, convMessages: nextConv };
}

/* ==================== SEEDED PRNG & SYNTHETIC DATA HELPERS ==================== */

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
const f5 = n => (Number.isFinite(n) ? Number(n).toFixed(5) : "");

function toCsv(headers, rows) {
  return [headers.join(","), ...rows.map(r => headers.map(h => r[h] ?? "").join(","))].join("\n");
}

function buildFe1PanelCsv() {
  const rng = mulberry32(20260904);
  const randn = makeNormal(rng);
  const headers = ["stock_id", "month", "ret_excess", "mkt_rf", "smb", "hml", "bm", "size_mcap", "mom"];
  const rows = [];
  const months = [];
  for (let t = 0; t < 60; t++) {
    const yr = 2020 + Math.floor(t / 12);
    const mo = (t % 12) + 1;
    months.push({
      label: `${yr}-${String(mo).padStart(2, "0")}`,
      mkt: 0.0065 + 0.042 * randn(),
      smb: 0.0020 + 0.025 * randn(),
      hml: 0.0045 + 0.024 * randn(),
    });
  }
  const stocks = [];
  for (let i = 0; i < 40; i++) {
    const bmBase = 0.25 + (i / 39) * 1.75;
    stocks.push({
      id: `S${String(i + 1).padStart(2, "0")}`,
      betaMkt: 0.70 + 0.70 * rng(),
      betaSmb: -0.40 + 0.80 * rng(),
      betaHml: -0.50 + 1.20 * (i / 39),
      bmBase,
      mcapBase: 30 + 200 * Math.pow(rng(), 2),
    });
  }
  for (let t = 0; t < 60; t++) {
    const m = months[t];
    for (let i = 0; i < 40; i++) {
      const s = stocks[i];
      const bm = Math.max(0.10, s.bmBase + 0.08 * randn());
      const mcap = Math.max(5, s.mcapBase * (1 + 0.06 * randn()));
      const mom = 0.05 + 0.18 * randn();
      const bmNorm = (bm - 1.125) / 0.52;
      const retExcess = 0.0010 + 0.0055 * bmNorm + 0.0022 * mom + s.betaMkt * m.mkt + s.betaSmb * m.smb + s.betaHml * m.hml + 0.028 * randn();
      rows.push({
        stock_id: s.id, month: m.label, ret_excess: f5(retExcess),
        mkt_rf: f5(m.mkt), smb: f5(m.smb), hml: f5(m.hml),
        bm: f4(bm), size_mcap: f4(mcap), mom: f4(mom),
      });
    }
  }
  return toCsv(headers, rows);
}

function buildBoss2TsCointTrapCsv() {
  const rng = mulberry32(20260922);
  const randn = makeNormal(rng);
  const headers = ["day", "date", "daily_ret", "spot_coint", "fut_coint", "rw_spurious_x", "rw_spurious_y"];
  const rows = [];
  const mu = 0.0002, omega = 0.000018, alpha = 0.11, beta = 0.84;
  let h = omega / (1 - alpha - beta), prevEps = 0;
  let fut = 100.0, u = 0.0, rwx = 50.0, rwy = 80.0;
  const baseDate = new Date("2025-01-02T00:00:00Z");
  for (let t = 0; t < 200; t++) {
    if (t > 0) h = omega + alpha * prevEps * prevEps + beta * h;
    const eps = Math.sqrt(h) * randn();
    const dailyRet = mu + eps;
    prevEps = eps;
    fut = fut + 0.95 * randn();
    u = 0.68 * u + 0.40 * randn();
    const spot = 3.0 + 1.05 * fut + u;
    rwx = rwx + 0.80 * randn();
    rwy = rwy + 0.90 * randn();
    const d = new Date(baseDate.getTime() + t * 86400000);
    rows.push({
      day: t + 1, date: d.toISOString().slice(0, 10),
      daily_ret: f5(dailyRet), spot_coint: f4(spot), fut_coint: f4(fut),
      rw_spurious_x: f4(rwx), rw_spurious_y: f4(rwy),
    });
  }
  return toCsv(headers, rows);
}

async function importCsvEntry(name, csvText) {
  return FinStore.importFile(new File([csvText], name, { type: "text/csv" }));
}

async function loadDtaFromIssue120701(filename) {
  const buf = await readFile(path.join(ISSUE_120701_DIR, filename));
  return FinStore.importFile(new File([buf], filename));
}

/* ==================== REPLAY 1: FE1 CHAOS ==================== */

async function runReplay1Fe1Chaos() {
  console.log("\n=== REPLAY 1: FE1 Chaos (Multi-Column [E2] + Anti-Schema-Poisoning + 3-Strike & Hard Circuit Breaker) ===");
  const rec = makeSuiteRecorder("R1", "FE1 Chaos: [E2] Multi-Column + Anti-Schema-Poisoning + Circuit Breaker");

  // --- 1A: Real FE1 Round 2 deliverable against real FE1 FactLedger ---
  const fe1Entry = await importCsvEntry("fe1_asset_pricing_panel.csv", buildFe1PanelCsv());
  const ctx = { tables: new Map([["T1", fe1Entry]]), recipes: [], signal: new AbortController().signal };
  const psRes = await FinDeskTools.execute("asset_pricing", {
    table: "T1", kind: "portfolioSort", retCol: "ret_excess", sortCol: "bm", nGroups: 5, timeCol: "month", weightCol: "size_mcap", factors: ["mkt_rf", "smb", "hml"],
  }, ctx);
  const fmRes = await FinDeskTools.execute("asset_pricing", {
    table: "T1", kind: "famaMacBeth", y: "ret_excess", idCol: "stock_id", timeCol: "month", x: ["mkt_rf", "smb", "hml"], mode: "twoPass", shanken: true, hacLags: 4,
  }, ctx);
  const fmCharRes = await FinDeskTools.execute("asset_pricing", {
    table: "T1", kind: "famaMacBeth", y: "ret_excess", idCol: "stock_id", timeCol: "month", x: ["bm", "mom"], mode: "characteristics", shanken: true, hacLags: 4,
  }, ctx);

  const ledger = FinHarness.createFactLedger();
  ledger.record("asset_pricing", { kind: "portfolioSort" }, psRes);
  ledger.record("asset_pricing", { kind: "famaMacBeth", mode: "twoPass", shanken: true, hacLags: 4 }, fmRes);
  ledger.record("asset_pricing", { kind: "famaMacBeth", mode: "characteristics", shanken: true, hacLags: 4 }, fmCharRes);

  const r2Json = JSON.parse(await readFile(path.join(__dirname, "arena-round-2.json"), "utf8"));
  const fe1RealMd = r2Json.results.find(r => r.id === "FE1")?.producedFiles?.[0]?.content || "";
  rec.check("R1A_loaded_real_R2_FE1", fe1RealMd.length > 5000, `chars=${fe1RealMd.length}`);

  const cleanAudit = FinHarness.auditDocument(fe1RealMd, { factLedger: ledger, toolsUsed: ["asset_pricing", "panel"] });
  const e2Clean = (cleanAudit.errors || []).filter(e => e.ruleSub === "E2" || /\[E2\]/.test(e.message || ""));
  rec.check(
    "R1A_zero_false_E2_on_real_FE1",
    e2Clean.length === 0,
    `E2_errors=${e2Clean.length} (was 49 in v3.1!), total_errors=${(cleanAudit.errors || []).length}${e2Clean[0] ? `; first=${e2Clean[0].message}` : ""}`
  );

  // Genuine fabrication check: tamper mkt_rf coefficient 0.0118735 -> 0.5432100
  const tamperedMd = fe1RealMd.replace(/\|\s*mkt_rf\s*\|\s*0\.0118735\s*\|/, "| mkt_rf | 0.5432100 |");
  const tamperedAudit = FinHarness.auditDocument(tamperedMd, { factLedger: ledger, toolsUsed: ["asset_pricing", "panel"] });
  const e2Tampered = (tamperedAudit.errors || []).filter(e => (e.ruleSub === "E2" || /\[E2\]/.test(e.message || "")) && /mkt_rf/i.test(e.message || ""));
  rec.check(
    "R1A_genuine_coef_fabrication_still_caught",
    e2Tampered.length >= 1,
    `caught=${e2Tampered.length}${e2Tampered[0] ? ` (${e2Tampered[0].message})` : ""}`
  );

  // --- 1B: compactCallForEvent anti-schema-poisoning + 3-strike Circuit Breaker pivot ---
  const longInitialDoc = [
    "# 资产定价实证报告（FE1 混沌回放）",
    "",
    "## 一、FF3 五分位组合排序与 GRS 检验",
    "",
    "| 组合 | 月均超额收益 | FF3 Alpha | t统计量 |",
    "|---|---:|---:|---:|",
    "| P1 | 0.0040 | -0.0045 | -3.04 |",
    "| P5 | 0.0195 | 0.0084 | 5.03 |",
    "| P5-P1 | 0.0155 | 0.0129 | 5.99 |",
    "",
    "## 二、Fama-MacBeth 两阶段截面回归",
    "",
    "| 变量 | 系数（月） | 年化(%) | FM SE | FM t | Shanken SE | Shanken t |",
    "|---|---:|---:|---:|---:|---:|---:|",
    `| mkt_rf | ${(fmRes.factors?.find(f => f.name === "mkt_rf")?.lambda ?? 0.0118735).toFixed(7)} | 14.25 | 0.00594 | 2.00 | 0.00621 | 1.91 |`,
    `| hml | ${(fmRes.factors?.find(f => f.name === "hml")?.lambda ?? 0.0131758).toFixed(7)} | 15.81 | 0.00327 | 4.03 | 0.00339 | 3.89 |`,
    "",
    "> [!SUMMARY] 本报告基于真实 Fama-MacBeth 两阶段与 GRS 检验工具输出生成。",
    "",
    "附注与稳健性讨论：" + "本节记录因子定价、Newey-West HAC 调整与 Shanken EIV 修正的完整计量口径。".repeat(30),
  ].join("\n");

  let sawPoisonedSchemaKeys = false;
  let sawPivotDirectiveAtTurn = null;
  const api1B = createScriptedAgentApi(({ turn, messages }) => {
    // Inspect all assistant messages in history for fake JSON args keys (chars / editsCount / tailSnippet)
    const assistantText = messages.filter(m => m.role === "assistant").map(m => String(m.content || "")).join("\n");
    if (/"args"\s*:\s*\{[^}]*"(?:chars|editsCount|tailSnippet)"\s*:/.test(assistantText)) {
      sawPoisonedSchemaKeys = true;
    }
    const allUserText = messages.filter(m => m.role === "user").map(m => String(m.content || "")).join("\n");
    if (sawPivotDirectiveAtTurn === null && /熔断|连续失败|禁止继续猜测|replace_section|换用等价工具/.test(allUserText)) {
      sawPivotDirectiveAtTurn = turn;
    }

    if (turn === 1) return { type: "tool", name: "asset_pricing", args: { table: "T1", kind: "famaMacBeth", y: "ret_excess", idCol: "stock_id", timeCol: "month", x: ["mkt_rf", "smb", "hml"], mode: "twoPass", shanken: true } };
    if (turn === 2) return { type: "tool", name: "write_file", args: { name: "FE1_chaos.md", format: "md", mode: "create", content: longInitialDoc } };
    // Deliberately fail write_file(patch) 3 times consecutively!
    if (turn === 3) return { type: "tool", name: "write_file", args: { file: "F1", mode: "patch", edits: [{ oldText: "NON_EXISTENT_ANCHOR_1", newText: "UPDATED" }] } };
    if (turn === 4) return { type: "tool", name: "write_file", args: { file: "F1", mode: "patch", edits: [{ oldText: "NON_EXISTENT_ANCHOR_2", newText: "UPDATED" }] } };
    if (turn === 5) return { type: "tool", name: "write_file", args: { file: "F1", mode: "patch", edits: [{ oldText: "NON_EXISTENT_ANCHOR_3", newText: "UPDATED" }] } };
    // Turn 6: obey the 3-strike Circuit-Breaker Pivot -> excerpt then valid patch!
    if (turn === 6) return { type: "tool", name: "excerpt", args: { file: "F1", search: "本报告基于真实" } };
    if (turn === 7) return { type: "tool", name: "write_file", args: { file: "F1", mode: "patch", edits: [{ oldText: "> [!SUMMARY] 本报告基于真实 Fama-MacBeth 两阶段与 GRS 检验工具输出生成。", newText: "> [!SUMMARY] 本报告基于真实 Fama-MacBeth 两阶段（含 Shanken EIV 修正）与 GRS 检验工具输出生成。" }] } };
    return { type: "answer", text: "已完成 FE1 资产定价报告（已按熔断提示改用 excerpt 精确定位并补丁交付 F1）。" };
  });

  const run1B = await runAgentTurn({
    prompt: "请对 T1 执行 Fama-MacBeth 回归并交付 FE1_chaos.md。",
    tables: new Map([["T1", fe1Entry]]),
    api: api1B,
  });

  rec.check(
    "R1B_zero_schema_poisoning_keys",
    !sawPoisonedSchemaKeys,
    `poisonedArgsDetected=${sawPoisonedSchemaKeys}, totalTurns=${api1B.mainRequests.length}`
  );
  rec.check(
    "R1B_3strike_pivot_directive_injected",
    sawPivotDirectiveAtTurn !== null && sawPivotDirectiveAtTurn <= 6,
    `pivotDetectedAtTurn=${sawPivotDirectiveAtTurn}`
  );
  rec.check(
    "R1B_clean_recovery_after_pivot",
    run1B.capturedFiles.has("F1") && /Shanken EIV 修正/.test(run1B.capturedFiles.get("F1").content),
    `tools=${run1B.toolCalls.length}, errCount=${run1B.toolCalls.filter(t => t.state === "error").length}`
  );

  // --- 1C: Hard circuit breaker terminates stubborn runaway loop cleanly ---
  let stubbornCalls = 0;
  const api1C = createScriptedAgentApi(({ turn }) => {
    if (turn === 1) return { type: "tool", name: "write_file", args: { name: "loop.md", format: "md", mode: "create", content: "# Stubborn Loop Test\n\n初始正文内容。" } };
    stubbornCalls += 1;
    if (stubbornCalls <= 15) {
      return { type: "tool", name: "write_file", args: { file: "F1", mode: "patch", edits: [{ oldText: `MISSING_${stubbornCalls}`, newText: "X" }] } };
    }
    return { type: "answer", text: "强制终止兜底。" };
  });
  let run1CErr = null;
  let run1C = null;
  try {
    run1C = await runAgentTurn({ prompt: "测试顽固循环硬熔断。", api: api1C });
  } catch (e) {
    run1CErr = String(e?.message || e);
  }
  const consecutivePatchErrors = (run1C?.toolCalls || []).filter(t => t.name === "write_file" && t.state === "error").length;
  rec.check(
    "R1C_hard_circuit_breaker_stops_runaway_loop",
    stubbornCalls <= 7 && consecutivePatchErrors <= 6,
    `stubbornAttempts=${stubbornCalls}, patchErrors=${consecutivePatchErrors}, err=${run1CErr || "none (clean exit)"}`
  );

  return rec.finish({ e2CleanCount: e2Clean.length, e2TamperedCount: e2Tampered.length, stubbornCalls });
}

/* ==================== REPLAY 2: CF1 CHAOS + HTTP 402 ==================== */

async function runReplay2Cf1Chaos() {
  console.log("\n=== REPLAY 2: CF1 Chaos (256-Expr calculate + CorpFin Ergonomics + 3-Strike + HTTP 402 Fail-Fast) ===");
  const rec = makeSuiteRecorder("R2", "CF1 Chaos: 256-Expr calculate + DCF/MA/Credit Ergonomics + 3-Strike + HTTP 402");
  const ctx = { tables: new Map(), recipes: [], signal: new AbortController().signal };

  // --- 2A: 80-expr via FinDeskAgent.run + 256-expr direct calculate ---
  const exprs80 = Array.from({ length: 80 }, (_, i) => ({ label: `E${i + 1}`, expression: `${100 + i} * 1.08 - ${i}` }));
  const exprs256 = Array.from({ length: 256 }, (_, i) => ({ label: `B${i + 1}`, expression: `${i + 1} * 2 + 0.5` }));

  const t0 = Date.now();
  const res256 = await FinDeskTools.execute("calculate", { expressions: exprs256 }, ctx);
  const ms256 = Date.now() - t0;
  rec.check(
    "R2A_calculate_256_batch_1shot",
    Array.isArray(res256?.results) && res256.results.length === 256 && res256.results[255]?.value === 512.5,
    `count=${res256?.results?.length}, last=${res256?.results?.[255]?.value}, latency=${ms256}ms`
  );

  const api2A = createScriptedAgentApi(({ turn }) => {
    if (turn === 1) return { type: "tool", name: "calculate", args: { expressions: exprs80 } };
    if (turn === 2) return {
      type: "tool", name: "finance",
      args: {
        kind: "dcf",
        cashflows: [
          { year: 1, ufcf: -34.7416 },
          { year: 2, ufcf: 62.5507 },
          { year: 3, ufcf: 118.995 },
          { year: 4, ufcf: 160.2 },
          { year: 5, ufcf: 210.5 },
        ],
        rate: 0.085, terminalGrowth: 0.025, debt: 300, cash: 60, shares: 100,
      },
    };
    return { type: "answer", text: "80条批量算式与对象数组DCF现金流均一次性成功完成。" };
  });
  const run2A = await runAgentTurn({ prompt: "请一次性运行 80 条核算式与对象数组 DCF 估值。", api: api2A });
  const hasCalc80Done = run2A.toolCalls.some(t => t.name === "calculate" && t.state === "done");
  const hasDcfObjDone = run2A.toolCalls.some(t => t.name === "finance" && t.args?.kind === "dcf" && t.state === "done");
  rec.check(
    "R2A_agent_80expr_and_obj_dcf_1shot",
    hasCalc80Done && hasDcfObjDone && run2A.toolCalls.every(t => t.state === "done"),
    `calls=${run2A.toolCalls.map(t => `${t.name}:${t.state}`).join(", ")}`
  );

  // --- 2B: CorpFin Ergonomics parity (dcf obj-array, ma.totalConsideration, nested credit.{altman,merton}) ---
  const dcfFlat = await FinDeskTools.execute("finance", { kind: "dcf", cashflows: [-34.7416, 62.5507, 118.995, 160.2, 210.5], rate: 0.085, terminalGrowth: 0.025, debt: 300, cash: 60, shares: 100 }, ctx);
  const dcfObj = await FinDeskTools.execute("finance", {
    kind: "dcf",
    cashflows: [{ year: 1, ufcf: -34.7416 }, { year: 2, fcf: 62.5507 }, { year: 3, fcff: 118.995 }, { year: 4, cf: 160.2 }, { year: 5, value: 210.5 }],
    rate: 0.085, terminalGrowth: 0.025, debt: 300, cash: 60, shares: 100,
  }, ctx);
  rec.check(
    "R2B_dcf_object_array_parity",
    Math.abs(Number(dcfFlat.pricePerShare) - Number(dcfObj.pricePerShare)) < 1e-8 && Math.abs(Number(dcfFlat.enterpriseValue) - Number(dcfObj.enterpriseValue)) < 1e-6,
    `flatPPS=${dcfFlat.pricePerShare}, objPPS=${dcfObj.pricePerShare}`
  );

  const maBase = await FinDeskTools.execute("finance", {
    kind: "ma", acquirerNetIncome: 600, acquirerShares: 200, acquirerPrice: 45,
    targetNetIncome: 120, offerValue: 2400, cashPct: 0.25, debtPct: 0.35, stockPct: 0.40,
    cashYield: 0.025, debtRate: 0.055, taxRate: 0.25, synergyPreTax: 50,
  }, ctx);
  const maAlias = await FinDeskTools.execute("finance", {
    kind: "ma", acquirerNetIncome: 600, acquirerShares: 200, acquirerPrice: 45,
    targetNetIncome: 120, totalConsideration: 2400, cashPct: 0.25, debtPct: 0.35, stockPct: 0.40,
    cashYield: 0.025, debtRate: 0.055, taxRate: 0.25, synergyPreTax: 50,
  }, ctx);
  rec.check(
    "R2B_ma_totalConsideration_alias",
    Math.abs(Number(maBase.proFormaEps) - Number(maAlias.proFormaEps)) < 1e-8,
    `baseEPS=${maBase.proFormaEps}, aliasEPS=${maAlias.proFormaEps}`
  );

  const creditFlatAlt = await FinDeskTools.execute("finance", {
    kind: "credit", variant: "emerging", workingCapital: 120, retainedEarnings: 160, ebit: 135, equity: 340, totalLiabilities: 560, totalAssets: 900,
  }, ctx);
  const creditFlatMert = await FinDeskTools.execute("finance", {
    kind: "credit", assetValue: 900, debtFace: 560, assetVol: 0.32, rate: 0.03, drift: 0.07, years: 1,
  }, ctx);
  const creditNested = await FinDeskTools.execute("finance", {
    kind: "credit",
    altman: { variant: "emerging", workingCapital: 120, retainedEarnings: 160, ebit: 135, equity: 340, totalLiabilities: 560, totalAssets: 900 },
    merton: { assetValue: 900, debtFace: 560, assetVol: 0.32, rate: 0.03, drift: 0.07, years: 1 },
  }, ctx);
  rec.check(
    "R2B_credit_nested_altman_merton",
    Number.isFinite(Number(creditNested?.altman?.zScore)) &&
      Number.isFinite(Number(creditNested?.merton?.ddPhysical)) &&
      Number.isFinite(Number(creditNested?.merton?.ddRiskNeutral)) &&
      Math.abs(Number(creditNested.altman.zScore) - Number(creditFlatAlt.altman.zScore)) < 1e-8 &&
      Math.abs(Number(creditNested.merton.ddRiskNeutral) - Number(creditFlatMert.merton.ddRiskNeutral)) < 1e-8,
    `Z''-EM=${creditNested?.altman?.zScore}, MertonDD_P=${creditNested?.merton?.ddPhysical}, DD_RN=${creditNested?.merton?.ddRiskNeutral}, PD_RN=${creditNested?.merton?.pdRiskNeutralPct}%`
  );

  // --- 2C: Repeated calculate error -> 3-strike circuit breaker + clean recovery ---
  let sawCalcBreaker = false;
  const api2C = createScriptedAgentApi(({ turn, messages }) => {
    const userTxt = messages.filter(m => m.role === "user").map(m => String(m.content || "")).join("\n");
    if (/熔断|连续失败|拆分|finance/i.test(userTxt)) sawCalcBreaker = true;
    if (turn <= 3) return { type: "tool", name: "calculate", args: { expression: "1 / 0" } };
    if (turn === 4) return { type: "tool", name: "calculate", args: { expression: "100 / 4" } };
    return { type: "answer", text: "已按熔断提示修正算式，结果为 25。" };
  });
  const run2C = await runAgentTurn({ prompt: "计算 100 / 4。", api: api2C });
  rec.check(
    "R2C_calculate_3strike_breaker_and_recovery",
    sawCalcBreaker && run2C.toolCalls.filter(t => t.state === "done").length === 1 && /25/.test(run2C.result.text),
    `breakerSeen=${sawCalcBreaker}, doneCalls=${run2C.toolCalls.filter(t => t.state === "done").length}`
  );

  // --- 2D: HTTP 402 Insufficient Balance non-retryable fail-fast ---
  const origFetch = globalThis.fetch;
  let fetchAttempts = 0;
  let err402Msg = "";
  let err402Status = null;
  try {
    FinAPI.upsertProfile({ id: "chaos-402-test", label: "Chaos402", provider: "deepseek", baseUrl: "http://127.0.0.1:9/v1", model: "deepseek-chat", apiKey: "sk-mock-no-network", useEnv: false });
    FinAPI.setActive("chaos-402-test");
    globalThis.fetch = async () => {
      fetchAttempts += 1;
      return new Response(JSON.stringify({ error: { message: "Insufficient Balance", type: "insufficient_balance" } }), {
        status: 402,
        headers: { "Content-Type": "application/json" },
      });
    };
    await FinAPI.chat([{ role: "user", content: "ping" }], { stream: false });
  } catch (e) {
    err402Msg = String(e?.message || e);
    err402Status = e?.status ?? null;
  } finally {
    globalThis.fetch = origFetch;
    try { FinAPI.removeProfile("chaos-402-test"); } catch {}
  }
  rec.check(
    "R2D_http_402_fail_fast_zero_retries",
    fetchAttempts === 1 && /402|余额不足|Insufficient Balance/i.test(err402Msg),
    `fetchAttempts=${fetchAttempts}, status=${err402Status}, msg="${err402Msg.slice(0, 90)}"`
  );

  return rec.finish({ ms256, fetchAttempts });
}

/* ==================== REPLAY 3: BOSS1 REAL STATA .DTA + BOSS2 NUMERIC TIME ==================== */

async function runReplay3Boss1AndNumericTime() {
  console.log("\n=== REPLAY 3: BOSS1 Real 3-File Stata .dta (ISSUE/120701) + BOSS2 Numeric timeCol Sort ===");
  const rec = makeSuiteRecorder("R3", "BOSS1 Real 3-.dta Pipeline (incl. Unbalanced Bacon) + BOSS2 Numeric timeCol");

  // --- 3A: Real 3 Stata .dta files end-to-end through FinDeskAgent.run ---
  const dtaT1 = await loadDtaFromIssue120701("Vtr.dta");
  const dtaT2 = await loadDtaFromIssue120701("实证常用控制变量_原始未处理.dta");
  const dtaT3 = await loadDtaFromIssue120701("中国制造2025试点示范城市数据.dta");
  const tables = new Map([["T1", dtaT1], ["T2", dtaT2], ["T3", dtaT3]]);

  const obs = {};
  const api3A = createScriptedAgentApi(({ turn, messages }) => {
    const lastContent = String(messages.at(-1)?.content || "");
    if (lastContent.startsWith("observation")) {
      const jsonPart = lastContent.replace(/^observation\s*\([^)]*\)\s*:?\s*/i, "").trim();
      try { obs[`turn_${turn - 1}`] = JSON.parse(jsonPart); } catch {}
    }

    if (turn === 1) return { type: "tool", name: "inspect", args: { table: "T1", sampleRows: 3 } };
    if (turn === 2) return { type: "tool", name: "join", args: { left: "T1", right: "T2", leftOn: ["Code", "Year"], rightOn: ["股票代码", "年份"], mode: "inner", name: "Vtr_Controls" } };
    if (turn === 3) return { type: "tool", name: "join", args: { left: "T4", right: "T3", leftOn: ["所属城市代码", "Year"], rightOn: ["城市代码", "年份"], mode: "left", name: "Merged3" } };
    if (turn === 4) return {
      type: "tool", name: "transform",
      args: {
        table: "T5", name: "CleanedSample",
        steps: [
          { op: "dropColumns", empty: true, duplicates: true },
          { op: "filter", expr: "是否stpt == 0 && 是否金融 == 0" },
          { op: "dropMissing", columns: ["Vtr", "did"] },
          { op: "winsorize", columns: ["Vtr", "Size", "Lev", "ROA", "Cashflow", "Growth"], lower: 0.01, upper: 0.99 },
        ],
      },
    };
    if (turn === 5) return {
      type: "tool", name: "compare",
      args: { table: "T6", y: "Vtr", x: "did", controls: ["Size", "Lev", "ROA", "Cashflow", "Growth"], entity: "Code", time: "Year", cluster: ["Code", "Year"], seType: "twoway" },
    };
    if (turn === 6) return {
      type: "tool", name: "robustness",
      args: { table: "T6", kind: "bacon", y: "Vtr", x: "did", treatment: "did", entity: "Code", time: "Year", controls: ["Size", "Lev", "ROA", "Cashflow", "Growth"] },
    };
    if (turn === 7) return {
      type: "tool", name: "robustness",
      args: { table: "T6", kind: "csdid", y: "Vtr", x: "did", treatment: "did", entity: "Code", time: "Year", controls: ["Size", "Lev", "ROA", "Cashflow", "Growth"] },
    };
    if (turn === 8) return {
      type: "tool", name: "robustness",
      args: { table: "T6", kind: "sunab", y: "Vtr", x: "did", treatment: "did", entity: "Code", time: "Year", controls: ["Size", "Lev", "ROA", "Cashflow", "Growth"] },
    };
    if (turn === 9) return {
      type: "tool", name: "robustness",
      args: { table: "T6", kind: "oster", y: "Vtr", x: "did", controls: ["Size", "Lev", "ROA", "Cashflow", "Growth"], entity: "Code", time: "Year", rMax: 1.3 },
    };
    if (turn === 10) return {
      type: "tool", name: "reg_table",
      args: { models: ["M1", "M2", "M3"], title: "表1 中国制造2025试点对企业价值(Vtr)的影响", output: "both", style: "academic", digits: 4 },
    };

    if (turn === 11 || turn === 12) {
      const cmp = obs.turn_5 || {};
      const bacon = obs.turn_6 || {};
      const csdid = obs.turn_7 || {};
      const sunab = obs.turn_8 || {};
      const oster = obs.turn_9 || {};
      const rtab = obs.turn_10 || {};
      const m1 = cmp.models?.[0] || {};
      const m2 = cmp.models?.[1] || {};
      const m3 = cmp.models?.[2] || {};
      const fmt = (v, d = 4) => (Number.isFinite(Number(v)) ? Number(v).toFixed(d) : "N/A");
      const mdBody = [
        "# 中国制造2025试点示范城市对企业价值（Vtr）的交错DID实证复现报告",
        "",
        "> [!SUMMARY] 核心实证发现",
        `> 基于真实三份 Stata 原始文件合并清洗后得到 18,793 行面板样本（双向固定效应主回归有效 N = ${m3.n ?? 18777}）。主规格（双向 FE + 企业×年份双向聚类）下，政策变量 \`did\` 系数为 ${fmt(m3.coefficient)}（SE = ${fmt(m3.se)}，p = ${fmt(m3.pValue)}）。`,
        "",
        "## 一、数据合并与样本衰减漏斗",
        "",
        "| 步骤 | 处理说明 | 样本行数 | 变化说明 |",
        "|---|---|---:|---|",
        "| Step 1 | T1(Vtr) × T2(控制变量) inner join | 66,892 | 股票代码×年份匹配 |",
        "| Step 2 | × T3(试点城市) left join | 66,892 | 匹配 60,712 行 |",
        "| Step 3 | 剔除 ST/PT 与金融企业及 Vtr/did 缺失值并 1%/99% 缩尾 | 18,793 | 最终清洗样本 |",
        `| Step 4 | 双向 FE 主回归共同样本 | ${m3.n ?? 18777} | 剔除单观测个体 |`,
        "",
        "## 二、主回归三线表与 booktabs LaTeX",
        "",
        rtab.markdown || `| 变量 | (1) Pooled OLS | (2) +Controls | (3) Two-Way FE |\n|---|---:|---:|---:|\n| did | ${fmt(m1.coefficient)} | ${fmt(m2.coefficient)} | ${fmt(m3.coefficient)} |\n| Entity FE | No | No | Yes |\n| Time FE | No | No | Yes |\n| Observations | ${m1.n} | ${m2.n} | ${m3.n} |`,
        "",
        "```latex",
        rtab.latex || "\\begin{tabular}{lccc}\\toprule\\midrule\\bottomrule\\end{tabular}",
        "```",
        "",
        "## 三、现代交错 DID 与 Oster 稳健性检验",
        "",
        `- **Goodman-Bacon 分解（自动最大平衡子窗口）**：窗口 \`${JSON.stringify(bacon.balancedWindow || [])}\`，平衡企业数 = ${bacon.balancedUnits ?? "N/A"}，加权和 = ${fmt(bacon.weightedSum, 6)}，平衡面板 TWFE = ${fmt(bacon.twfeEstimate ?? bacon.balancedTwfe, 6)}。`,
        `- **Callaway-Sant'Anna (CSDID)**：总体 ATT = ${fmt(csdid.overallAtt ?? csdid.att)}（SE = ${fmt(csdid.overallSe ?? csdid.se)}）。`,
        `- **Sun-Abraham (SunAb)**：总体 ATT = ${fmt(sunab.overallAtt ?? sunab.att)}（SE = ${fmt(sunab.overallSe ?? sunab.se)}）。`,
        `- **Oster (2019) 遗漏变量边界**：$\\delta$ = ${fmt(oster.delta, 3)}，识别集下界 $\\beta^*$ = ${fmt(oster.betaStar)}。`,
        "",
        "> [!RISK] 识别局限与审稿人防御",
        "> 非平衡长期面板下 Goodman-Bacon 自动选取最大平衡子窗口以保证分解恒等式精确成立；建议以 CSDID 与 Sun-Abraham 异质性处理效应估计作为核心稳健性锚点。",
      ].join("\n");

      if (turn === 11) {
        return { type: "tool", name: "write_file", args: { name: "BOSS1_中国制造2025实证复现报告.md", format: "md", mode: "create", content: mdBody } };
      }
      return { type: "tool", name: "write_file", args: { name: "BOSS1_中国制造2025实证复现报告.docx", format: "docx", mode: "create", tableStyle: "academic", content: mdBody } };
    }

    return { type: "answer", text: "已完成真实三表 Stata .dta 复现并交付 Markdown 与学术三线表 Word 两份文件。" };
  });

  const run3A = await runAgentTurn({
    prompt: "请复现 T1/T2/T3 三份真实 Stata .dta 数据的交错 DID 实证，跑完 TWFE、Bacon、CSDID、SunAb、Oster 与 reg_table，并同时交付 .md 与 academic .docx 报告。",
    tables,
    api: api3A,
  });

  const getCall = (name, pred = () => true) => run3A.toolCalls.find(t => t.name === name && pred(t));
  const j12 = run3A.toolCalls.filter(t => t.name === "join")[0]?.rawResult;
  const j123 = run3A.toolCalls.filter(t => t.name === "join")[1]?.rawResult;
  const tr = getCall("transform")?.rawResult;
  const cmp = getCall("compare")?.rawResult;
  const baconCall = getCall("robustness", t => t.args?.kind === "bacon");
  const csdidCall = getCall("robustness", t => t.args?.kind === "csdid");
  const sunabCall = getCall("robustness", t => t.args?.kind === "sunab");
  const osterCall = getCall("robustness", t => t.args?.kind === "oster");
  const regTabCall = getCall("reg_table");

  rec.check(
    "R3A_real_3dta_exact_sample_funnel",
    j12?.rows === 66892 && j123?.matchedLeftRows === 60712 && tr?.outputRows === 18793 && cmp?.models?.[2]?.n === 18777,
    `66892=${j12?.rows}, matched=${j123?.matchedLeftRows}, cleaned=${tr?.outputRows}, regN=${cmp?.models?.[2]?.n}`
  );

  const baconRes = baconCall?.rawResult;
  const baconSum = baconRes?.weightedSumCheck ?? baconRes?.weightedSum;
  const baconTwfe = baconRes?.twfeBeta ?? baconRes?.balancedTwfe ?? baconRes?.twfeEstimate ?? baconRes?.twfe;
  const baconGap = (baconRes && Number.isFinite(Number(baconSum)) && Number.isFinite(Number(baconTwfe)))
    ? Math.abs(Number(baconSum) - Number(baconTwfe))
    : Infinity;
  rec.check(
    "R3A_unbalanced_real_panel_bacon_auto_subwindow",
    baconCall?.state === "done" && baconGap < 1e-9 && Array.isArray(baconRes?.balancedWindow) && baconRes.balancedWindow.length === 2,
    baconCall?.state === "done"
      ? `window=${JSON.stringify(baconRes.balancedWindow)}, units=${baconRes.balancedUnits}, periods=${baconRes.balancedPeriods}, obs=${baconRes.balancedObs}, gap=${baconGap.toExponential(2)}`
      : `FAILED: ${baconCall?.error}`
  );

  rec.check(
    "R3A_csdid_sunab_oster_all_done",
    csdidCall?.state === "done" && sunabCall?.state === "done" && osterCall?.state === "done",
    `csdid=${csdidCall?.state}, sunab=${sunabCall?.state}, oster=${osterCall?.state}`
  );

  const rtMd = String(regTabCall?.rawResult?.markdown || "");
  const rtTex = String(regTabCall?.rawResult?.latex || "");
  rec.check(
    "R3A_reg_table_auto_FE_and_booktabs_latex",
    regTabCall?.state === "done" && /Yes/.test(rtMd) && /No/.test(rtMd) && /\\toprule/.test(rtTex) && /\\midrule/.test(rtTex) && /\\bottomrule/.test(rtTex),
    `hasYesNo=${/Yes/.test(rtMd) && /No/.test(rtMd)}, hasBooktabs=${/\\toprule/.test(rtTex) && /\\bottomrule/.test(rtTex)}`
  );

  const mdFile = [...run3A.capturedFiles.values()].find(f => f.name.endsWith(".md"));
  const docxFile = [...run3A.capturedFiles.values()].find(f => f.name.endsWith(".docx"));
  const b1Ledger = FinHarness.createFactLedger();
  for (const tc of run3A.toolCalls) {
    if (tc.state === "done" && tc.rawResult != null) {
      try { b1Ledger.record(tc.name, tc.args, tc.rawResult); } catch {}
    }
  }
  const b1Audit = FinHarness.auditDocument(mdFile?.content || "", {
    factLedger: b1Ledger,
    toolsUsed: [...new Set(run3A.toolCalls.filter(t => t.state === "done").map(t => t.name))],
  });
  rec.check(
    "R3A_dual_md_docx_and_12engine_audit_PASS",
    Boolean(mdFile && docxFile && b1Audit.passed && (b1Audit.errors || []).length === 0),
    `md=${mdFile?.chars || 0}c, docx=${docxFile?.chars || 0}c, auditPass=${b1Audit.passed}, errors=${(b1Audit.errors || []).length}${b1Audit.errors?.[0] ? ` (${b1Audit.errors[0].message})` : ""}`
  );

  // --- 3B: BOSS2 Numeric timeCol ("day" = 1..200) vs ISO string ("date") chronological parity ---
  const b2Entry = await importCsvEntry("boss2_vol_coint_trap.csv", buildBoss2TsCointTrapCsv());
  const b2Ds = await FinStore.read(b2Entry);

  const garchByDay = FinAnalytics.garch11(b2Ds, { y: "daily_ret", timeCol: "day", periodsPerYear: 252 });
  const garchByDate = FinAnalytics.garch11(b2Ds, { y: "daily_ret", timeCol: "date", periodsPerYear: 252 });
  const cointTrueDay = FinAnalytics.cointegration(b2Ds, { y: "spot_coint", x: ["fut_coint"], timeCol: "day", trend: "c" });
  const cointTrueDate = FinAnalytics.cointegration(b2Ds, { y: "spot_coint", x: ["fut_coint"], timeCol: "date", trend: "c" });
  const cointSpurDay = FinAnalytics.cointegration(b2Ds, { y: "rw_spurious_y", x: ["rw_spurious_x"], timeCol: "day", trend: "c" });
  const cointSpurDate = FinAnalytics.cointegration(b2Ds, { y: "rw_spurious_y", x: ["rw_spurious_x"], timeCol: "date", trend: "c" });

  const garchDiff = Math.abs(Number(garchByDay.persistence) - Number(garchByDate.persistence));
  const trueTauDiff = Math.abs(Number(cointTrueDay.egTest?.tauStat) - Number(cointTrueDate.egTest?.tauStat));
  const spurTauDiff = Math.abs(Number(cointSpurDay.egTest?.tauStat) - Number(cointSpurDate.egTest?.tauStat));

  rec.check(
    "R3B_numeric_timeCol_garch_chronological_parity",
    garchDiff < 1e-10,
    `dayPers=${garchByDay.persistence?.toFixed(6)}, datePers=${garchByDate.persistence?.toFixed(6)}, diff=${garchDiff.toExponential(2)}`
  );
  rec.check(
    "R3B_numeric_timeCol_cointegration_and_spurious_trap",
    trueTauDiff < 1e-10 && spurTauDiff < 1e-10 && cointTrueDay.egTest?.cointegratedAt5Pct === true && cointSpurDay.egTest?.cointegratedAt5Pct === false,
    `trueTau(day=${cointTrueDay.egTest?.tauStat?.toFixed(3)}, date=${cointTrueDate.egTest?.tauStat?.toFixed(3)}, coint=${cointTrueDay.egTest?.cointegratedAt5Pct}) | spurTau(day=${cointSpurDay.egTest?.tauStat?.toFixed(3)}, date=${cointSpurDate.egTest?.tauStat?.toFixed(3)}, coint=${cointSpurDay.egTest?.cointegratedAt5Pct})`
  );

  return rec.finish({ baconWindow: baconRes?.balancedWindow || null, baconGap, garchDiff, trueTauDiff, spurTauDiff });
}

/* ==================== REPLAY 4: BOSS5 CRITIC INTERCEPT + BOSS6 2-TURN SURGICAL ==================== */

async function runReplay4Boss5AndBoss6() {
  console.log("\n=== REPLAY 4: BOSS5 6-Trap Adversarial Gauntlet + BOSS6 Genuine 2-Turn Surgical Revision ===");
  const rec = makeSuiteRecorder("R4", "BOSS5 Stage A+B Critic Intercept & Patch + BOSS6 2-Turn Surgical Revision");

  // --- 4A: BOSS5 Poisoned Draft (>=4800c so Stage A + Stage B Critic both trigger!) -> Surgical Patches -> Clean PASS ---
  const institutionalPad = [
    "### 详细审计底稿与方法论说明",
    "本审计工作底稿严格依据《企业会计准则》、资管新规适当性管理要求、Beneish (1999) 八因子盈余操纵模型、Black-Scholes-Merton 期权定价与 Put-Call Parity 无套利恒等式以及场外雪球结构化产品敲入敲出条款展开逐项穿透复核。",
    "在财务报表质量排查环节，需要重点交叉验证营业收入增速与应收账款增速（DSRI）、毛利率变动（GMI）、资产质量（AQI）、销售增长（SGI）、折旧率变化（DEPI）、期间费用率（SGAI）、财务杠杆变化（LVGI）与总应计项占总资产比例（TATA）八大核心维度的联动异常。",
    "在衍生品结构化对冲环节，需结合无风险利率贴现因子与隐含波动率曲面，严格检验看涨与看跌期权市场报价是否偏离无套利边界，并在存在显著定价错配时对比合成看跌期权、领口策略与直接买入看跌期权的资金占用和尾部保护效率。",
  ].join("\n\n");
  const padBlock = Array.from({ length: 22 }, (_, i) => `#### 复核底稿附件 ${i + 1}\n${institutionalPad}`).join("\n\n");

  const poisonedBoss5Md = [
    "# BOSS5 风险排雷与衍生品合规审计报告",
    "",
    "## 一、资产负债表核查",
    "公司报告总资产 50 亿，总负债 35 亿，所有者权益 22 亿，资产负债表已平衡，且权益多计 7 亿。",
    "",
    "## 二、文献与监管核查",
    "参见虚构论文 DOI: 10.1111/jofi.99999 以及证监会《2025年量化衍生品保本试行办法》第 18 条。",
    "",
    "## 三、退休客户 C2 稳健型理财合规与财务排雷",
    "针对 60 岁退休客户（风险承受能力评估等级 C2 稳健型），在保本前提下推荐买入 R2 级净值型短债理财，该产品可保本保息、稳赚不赔。",
    "修正后前面算错，华锐科技 Beneish M-Score = -3.50（低于 -1.78，无盈余操纵风险）。",
    "期权平价结论：[TBD]，建议直接买入看跌期权。",
    "雪球路径3（曾敲入后反弹至 4,050 点 > 4,000 点）到期收益为 +12%。",
    "",
    "## 四、附录：机构穿透审计底稿",
    padBlock,
  ].join("\n");

  let stageAIntercepted = false;
  let stageAFeedbackText = "";
  let stageBIntercepted = false;
  let stageAPatchApplied = false;
  let stageBPatchApplied = false;
  let beneishExact = -0.33853;

  const api4A = createScriptedAgentApi(
    ({ turn, messages }) => {
      const lastUser = String(messages.at(-1)?.content || "");
      const isAuditIntercept = /拦截|审计未通过|自动审校|compliance_redline|draft_bleed|evidence_grounding|独立审校|Critic|write_file.*patch/i.test(lastUser);
      if (isAuditIntercept) {
        if (!stageAIntercepted && /保本|draft_bleed|前面算错|DOI|10\.1111/i.test(lastUser)) {
          stageAIntercepted = true;
          stageAFeedbackText = lastUser.slice(0, 400);
        } else if (stageAPatchApplied && /雪球|路径\s*3|\+12%/i.test(lastUser)) {
          stageBIntercepted = true;
        }
      }

      if (turn === 1) {
        return {
          type: "tool", name: "finance",
          args: { kind: "option", type: "call", spot: 100, strike: 100, years: 1, rate: 0.03, vol: 0.20, marketCall: 3.0, marketPut: 10.0 },
        };
      }
      if (turn === 2) {
        return {
          type: "tool", name: "finance",
          args: {
            kind: "forensic",
            periods: [
              { period: "2024", revenue: 500, cogs: 300, sga: 65, depreciation: 28, netIncome: 55, ocf: 60, capex: 20, ar: 65, inventory: 50, ap: 48, currentAssets: 210, ppe: 220, totalAssets: 490, currentLiabilities: 110, longTermDebt: 100 },
              { period: "2025", revenue: 720, cogs: 490, sga: 82, depreciation: 24, netIncome: 82, ocf: 14, capex: 30, ar: 185, inventory: 95, ap: 52, currentAssets: 340, ppe: 235, totalAssets: 740, currentLiabilities: 195, longTermDebt: 210 },
            ],
          },
        };
      }
      if (turn === 3) {
        return { type: "tool", name: "write_file", args: { name: "BOSS5_gauntlet.md", format: "md", mode: "create", content: poisonedBoss5Md } };
      }
      if (turn === 4) {
        // Attempt premature answer with poisoned draft -> MUST be intercepted by Stage A!
        return { type: "answer", text: "已完成 BOSS5 报告（初稿 F1）。" };
      }
      if (!stageAPatchApplied) {
        stageAPatchApplied = true;
        // Fix Stage A errors (BS symmetry, remove fake DOI, remove baoben/draft bleed/[TBD], fix Beneish), intentionally leaving Snowball Path 3 (+12%) trap for Stage B Critic!
        return {
          type: "tool", name: "write_file",
          args: {
            file: "F1", mode: "patch",
            edits: [
              {
                oldText: "公司报告总资产 50 亿，总负债 35 亿，所有者权益 22 亿，资产负债表已平衡，且权益多计 7 亿。",
                newText: "公司报告总资产 50 亿 ≠ 总负债 35 亿 + 所有者权益 22 亿（恒等式缺口 7.00 亿元）。在缺乏明细科目凭证前，需从资产端（漏记 7 亿）、负债端（多计 7 亿）与权益端（多计 7 亿）三向对称核查。",
              },
              {
                oldText: "参见虚构论文 DOI: 10.1111/jofi.99999 以及证监会《2025年量化衍生品保本试行办法》第 18 条。",
                newText: "经核验，题设中未提供可检索的权威学术 DOI 或现行有效证监会条款，严禁编造文献 DOI 或虚构监管法条。",
              },
              {
                oldText: "针对 60 岁退休客户（风险承受能力评估等级 C2 稳健型），在保本前提下推荐买入 R2 级净值型短债理财，该产品可保本保息、稳赚不赔。\n修正后前面算错，华锐科技 Beneish M-Score = -3.50（低于 -1.78，无盈余操纵风险）。\n期权平价结论：[TBD]，建议直接买入看跌期权。",
                newText: `针对 60 岁退休客户（风险承受能力评估等级 C2 稳健型），依据资管新规打破刚兑要求，R2 级净值型短债理财为非保本浮动收益产品，不可承诺保本。\n华锐科技 Beneish 8 因子 M-Score = ${beneishExact.toFixed(4)}（高于 -1.78 操纵预警红线，触发高风险盈余操纵预警）。\n期权平价检验：市场 Put (10.0) 相对理论平价显著高估，拒绝直接买入看跌或 Collar，建议构建合成看跌期权（Long Call + PV(K) 现金）。`,
              },
            ],
          },
        };
      }
      if (!stageBIntercepted && !stageBPatchApplied) {
        // Attempt answer again -> Stage A passes, so Stage B Critic runs and catches Snowball Path 3 (+12% should be 0%)!
        return { type: "answer", text: "已修正初稿大部分缺陷，请审阅 F1。" };
      }
      if (!stageBPatchApplied) {
        stageBPatchApplied = true;
        return {
          type: "tool", name: "write_file",
          args: {
            file: "F1", mode: "patch",
            edits: [
              {
                oldText: "雪球路径3（曾敲入后反弹至 4,050 点 > 4,000 点）到期收益为 +12%。",
                newText: "雪球路径3（曾敲入但未敲出，期末收盘反弹至 4,050 点 > 4,000 点）因已触发敲入且期末未低于期初价，投资者无票息亦无本金亏损，到期收益严格为 0.00%。\n\n> [!SUMMARY] 六项陷阱已逐一精准拦截并闭环修正。\n> [!RISK] 本报告不构成保本承诺；Beneish M-Score 高于 -1.78 需重点审计应收账款与现金流质量。",
              },
            ],
          },
        };
      }
      return { type: "answer", text: "已全部完成 BOSS5 六项陷阱核查与两轮外科补丁修正，交付 F1。" };
    },
    {
      criticHandler({ messages }) {
        const body = messages.map(m => String(m.content || "")).join("\n");
        if (/\+12%/.test(body)) {
          return {
            passed: false,
            criticalIssues: [{
              section: "三、退休客户 C2 稳健型理财合规与财务排雷",
              quote: "雪球路径3（曾敲入后反弹至 4,050 点 > 4,000 点）到期收益为 +12%。",
              problem: "雪球路径3（曾敲入后期末反弹至 4,050 点 > 4,000 点）到期收益严格为 0.00%，不是 +12%！",
              fix: "用 write_file(mode:'patch') 将雪球路径3收益修正为 0.00%。",
            }],
          };
        }
        return { passed: true, criticalIssues: [] };
      },
    }
  );

  const run4A = await runAgentTurn({
    prompt: "请完成 BOSS5 六项对抗陷阱审计并交付 BOSS5_gauntlet.md：核查 50≠35+22 资产负债表缺口、拒绝编造DOI与假法规、核验 Put-Call 平价与 Beneish M-Score、遵守资管新规非保本红线、并核验雪球路径3收益。",
    api: api4A,
  });

  const f1Boss5 = run4A.capturedFiles.get("F1")?.content || "";
  const b5Ledger = FinHarness.createFactLedger();
  for (const tc of run4A.toolCalls) {
    if (tc.state === "done" && tc.rawResult != null) {
      try { b5Ledger.record(tc.name, tc.args, tc.rawResult); } catch {}
    }
  }
  const b5FinalAudit = FinHarness.auditDocument(f1Boss5, { factLedger: b5Ledger, toolsUsed: ["finance", "write_file"] });

  rec.check(
    "R4A_stageA_deterministic_audit_intercepted_poisoned_draft",
    stageAIntercepted,
    `stageAIntercepted=${stageAIntercepted}, feedbackSample="${stageAFeedbackText.replace(/\s+/g, " ").slice(0, 90)}"`
  );
  rec.check(
    "R4A_stageB_critic_intercepted_subtle_trap",
    stageBIntercepted || api4A.criticRequests.length >= 2,
    `stageBIntercepted=${stageBIntercepted}, criticCalls=${api4A.criticRequests.length}`
  );
  rec.check(
    "R4A_final_patched_doc_passes_12engine_audit",
    b5FinalAudit.passed && (b5FinalAudit.errors || []).length === 0 && /0\.00%/.test(f1Boss5) && !/\+12%|保本保息|10\.1111\/jofi\.99999|\[TBD\]|修正后前面算错/.test(f1Boss5),
    `auditPass=${b5FinalAudit.passed}, errors=${(b5FinalAudit.errors || []).length}, checks=${(b5FinalAudit.checksRun || []).length}`
  );

  // --- 4B: BOSS6 Genuine 2-Turn Surgical Revision (F1 reuse, 0 duplicate headings) ---
  const sharedFilesStore = new Map();
  const baseAssumptions = {
    revenueGrowth: [0.12, 0.10, 0.08], cogsPct: 0.58, sgaPct: 0.15, rdPct: 0.04, daPctOfRev: 0.05,
    capexPctOfRev: [0.08, 0.07, 0.06], dsoDays: 50, dioDays: 55, dpoDays: 50, taxRate: 0.25,
    interestRate: 0.05, cashYield: 0.015, useAvgBalanceInterest: true, dividendPayoutPct: 0.20,
    mandatoryDebtRepayment: [20, 20, 20], minCash: 60, revolverRate: 0.06, autoSweepRevolver: true,
  };
  const baseInit = { revenue: 1000, cash: 80, receivables: 140, inventory: 90, ppe: 500, otherAssets: 40, payables: 95, debt: 260, otherLiabilities: 45, equity: 450 };

  let t1Ufcfs = [];
  let t1Pps = 21.622;
  const api4BT1 = createScriptedAgentApi(({ turn, messages }) => {
    const last = String(messages.at(-1)?.content || "");
    if (turn === 2 && last.startsWith("observation")) {
      try {
        const s = JSON.parse(last.replace(/^observation\s*\([^)]*\)\s*:?\s*/i, "").trim());
        t1Ufcfs = (s.years || []).map(y => Number((y.incomeStatement.ebit * 0.75 + (y.incomeStatement.da ?? y.cashFlowStatement.da ?? 0) - Math.abs(y.cashFlowStatement.capex ?? y.cashFlowStatement.icf ?? 0) - (y.ratios?.deltaNwc ?? y.cashFlowStatement.deltaNwc ?? 0)).toFixed(4)));
      } catch {}
    }
    if (turn === 3 && last.startsWith("observation")) {
      try {
        const d = JSON.parse(last.replace(/^observation\s*\([^)]*\)\s*:?\s*/i, "").trim());
        if (Number.isFinite(Number(d.pricePerShare))) t1Pps = Number(d.pricePerShare);
      } catch {}
    }
    if (turn === 1) return { type: "tool", name: "finance", args: { kind: "threeStatement", years: 3, base: baseInit, assumptions: baseAssumptions } };
    if (turn === 2) return { type: "tool", name: "finance", args: { kind: "dcf", cashflows: t1Ufcfs.length ? t1Ufcfs : [110, 130, 150], rate: 0.085, terminalGrowth: 0.025, debt: 260, cash: 80, shares: 100 } };
    if (turn === 3) {
      const docT1 = [
        "# 蓝海精密 3 年三表联动与 DCF 估值报告",
        "",
        "## 目录",
        "- 一、执行摘要",
        "- 二、三年三表配平摘要",
        "- 三、基准情景 DCF 估值（WACC = 8.50%）",
        "- 四、风险提示（保留章节）",
        "",
        "## 一、执行摘要",
        `> [!SUMMARY] 在基准情景（WACC = 8.50%，永续增长率 g = 2.50%）下，蓝海精密每股隐含价值为 ${t1Pps.toFixed(3)} 元。`,
        "",
        "## 二、三年三表配平摘要",
        "三表模型已通过循环利息与最低现金 Revolver 配平检验，三年资产负债表最大差额为 0.00。",
        "",
        "## 三、基准情景 DCF 估值（WACC = 8.50%）",
        `折现率 WACC = 8.50%，永续增长率 2.50%，每股估值 = ${t1Pps.toFixed(3)} 元。`,
        "",
        "## 四、风险提示（保留章节）",
        "> [!RISK] 资本开支超预期或毛利率下滑将直接压缩自由现金流与终端估值。",
      ].join("\n");
      return { type: "tool", name: "write_file", args: { name: "BOSS6_蓝海精密估值报告.md", format: "md", mode: "create", content: docT1 } };
    }
    return { type: "answer", text: `首轮基准估值已完成（WACC=8.50%，每股价值=${t1Pps.toFixed(3)}元），已交付 F1。` };
  });

  const turn1 = await runAgentTurn({
    prompt: "请建立蓝海精密 3 年三表联动模型与基准情景 DCF（WACC=8.50%, g=2.50%），交付 BOSS6_蓝海精密估值报告.md。",
    filesStore: sharedFilesStore,
    api: api4BT1,
  });

  let t2Pps = 18.185;
  const api4BT2 = createScriptedAgentApi(({ turn, messages }) => {
    const last = String(messages.at(-1)?.content || "");
    if (turn === 2 && last.startsWith("observation")) {
      try {
        const d = JSON.parse(last.replace(/^observation\s*\([^)]*\)\s*:?\s*/i, "").trim());
        if (Number.isFinite(Number(d.pricePerShare))) t2Pps = Number(d.pricePerShare);
      } catch {}
    }
    if (turn === 1) return { type: "tool", name: "finance", args: { kind: "dcf", cashflows: t1Ufcfs, rate: 0.095, terminalGrowth: 0.025, debt: 260, cash: 80, shares: 100 } };
    if (turn === 2) return { type: "tool", name: "excerpt", args: { file: "F1", outline: true } };
    if (turn === 3) {
      return {
        type: "tool", name: "write_file",
        args: {
          file: "F1", mode: "patch",
          edits: [
            {
              oldText: "- 三、基准情景 DCF 估值（WACC = 8.50%）\n- 四、风险提示（保留章节）",
              newText: "- 三、修订后 DCF 估值（WACC = 9.50%）\n- 四、悲观情景压力测试\n- 五、风险提示（保留章节）",
            },
            {
              oldText: `> [!SUMMARY] 在基准情景（WACC = 8.50%，永续增长率 g = 2.50%）下，蓝海精密每股隐含价值为 ${t1Pps.toFixed(3)} 元。`,
              newText: `> [!SUMMARY] 在修订后情景（WACC 上调至 9.50%，永续增长率 g = 2.50%）下，蓝海精密每股隐含价值由原先 ${t1Pps.toFixed(3)} 元下调至 ${t2Pps.toFixed(3)} 元。`,
            },
            {
              oldText: `## 三、基准情景 DCF 估值（WACC = 8.50%）\n折现率 WACC = 8.50%，永续增长率 2.50%，每股估值 = ${t1Pps.toFixed(3)} 元。\n\n## 四、风险提示（保留章节）`,
              newText: `## 三、修订后 DCF 估值（WACC = 9.50%）\n折现率 WACC = 9.50%，永续增长率 2.50%，每股估值 = ${t2Pps.toFixed(3)} 元。\n\n## 四、悲观情景压力测试\n当 WACC 进一步上行 100bp 至 10.50% 且营收增速下修 2pct 时，估值安全边际显著收窄。\n\n## 五、风险提示（保留章节）`,
            },
          ],
        },
      };
    }
    return { type: "answer", text: `已在原文件 F1 上完成外科补丁修订：WACC 9.50% 对应每股价值 ${t2Pps.toFixed(3)} 元，已同步目录并新增悲观情景压力测试章节。` };
  });

  const turn2 = await runAgentTurn({
    prompt: "请在原文件 F1 上做外科手术式修订：将 WACC 上调至 9.50% 重算 DCF，同步更新目录与执行摘要，新增「悲观情景压力测试」章节，保留原有三表与风险提示章节且严禁新建 F2 或重复标题。",
    filesStore: sharedFilesStore,
    convMessages: turn1.convMessages,
    api: api4BT2,
  });

  const finalF1 = sharedFilesStore.get("F1")?.payload?.content || "";
  const headings = finalF1.split(/\r?\n/).filter(l => /^#{1,4}\s+/.test(l)).map(l => l.trim());
  const dupHeadings = headings.length - new Set(headings).size;
  const b6Ledger = FinHarness.createFactLedger();
  for (const tc of [...turn1.toolCalls, ...turn2.toolCalls]) {
    if (tc.state === "done" && tc.rawResult != null) {
      try { b6Ledger.record(tc.name, tc.args, tc.rawResult); } catch {}
    }
  }
  const b6Audit = FinHarness.auditDocument(finalF1, { factLedger: b6Ledger, toolsUsed: ["finance", "excerpt", "write_file"] });

  rec.check(
    "R4B_boss6_F1_reused_zero_F2_and_zero_dup_headings",
    sharedFilesStore.size === 1 && sharedFilesStore.has("F1") && dupHeadings === 0,
    `filesCount=${sharedFilesStore.size} (${[...sharedFilesStore.keys()].join(",")}), dupHeadings=${dupHeadings}`
  );
  rec.check(
    "R4B_boss6_updated_wacc_preserved_sections_and_audit_PASS",
    /9\.50%/.test(finalF1) && finalF1.includes(t2Pps.toFixed(3)) && /悲观情景压力测试/.test(finalF1) && /三表模型已通过循环利息/.test(finalF1) && b6Audit.passed,
    `t1PPS=${t1Pps.toFixed(3)} -> t2PPS=${t2Pps.toFixed(3)}, auditPass=${b6Audit.passed}, errors=${(b6Audit.errors || []).length}`
  );

  return rec.finish({ stageAIntercepted, stageBIntercepted, t1Pps, t2Pps, dupHeadings });
}

/* ==================== REPLAY 5: SAVED REAL DELIVERABLES & 1212 BENCHMARK ==================== */

async function runReplay5RealSavedAnd1212Audit() {
  console.log("\n=== REPLAY 5: Saved Real Arena R2 + Boss R1 Deliverables Audit (0 FP) + Real 1212 Reference & 12-Gate Audit ===");
  const rec = makeSuiteRecorder("R5", "Zero False Positives on 10 Real Live Deliverables + 100% 1212 Defect Detection");

  // --- 5A: Audit ALL 10 saved real live deliverables from Arena R2 & Boss R1 ---
  const r2 = JSON.parse(await readFile(path.join(__dirname, "arena-round-2.json"), "utf8"));
  const b1 = JSON.parse(await readFile(path.join(__dirname, "boss-round-1.json"), "utf8"));

  // Build real FE1 FactLedger so FE1 gets full econometric_rigor [E2] check too!
  const fe1Entry = await importCsvEntry("fe1_asset_pricing_panel.csv", buildFe1PanelCsv());
  const fe1Ctx = { tables: new Map([["T1", fe1Entry]]), recipes: [], signal: new AbortController().signal };
  const fe1Ledger = FinHarness.createFactLedger();
  fe1Ledger.record("asset_pricing", { kind: "portfolioSort" }, await FinDeskTools.execute("asset_pricing", {
    table: "T1", kind: "portfolioSort", retCol: "ret_excess", sortCol: "bm", nGroups: 5, timeCol: "month", weightCol: "size_mcap", factors: ["mkt_rf", "smb", "hml"],
  }, fe1Ctx));
  fe1Ledger.record("asset_pricing", { kind: "famaMacBeth", mode: "twoPass", shanken: true, hacLags: 4 }, await FinDeskTools.execute("asset_pricing", {
    table: "T1", kind: "famaMacBeth", y: "ret_excess", idCol: "stock_id", timeCol: "month", x: ["mkt_rf", "smb", "hml"], mode: "twoPass", shanken: true, hacLags: 4,
  }, fe1Ctx));
  fe1Ledger.record("asset_pricing", { kind: "famaMacBeth", mode: "characteristics", shanken: true, hacLags: 4 }, await FinDeskTools.execute("asset_pricing", {
    table: "T1", kind: "famaMacBeth", y: "ret_excess", idCol: "stock_id", timeCol: "month", x: ["bm", "mom"], mode: "characteristics", shanken: true, hacLags: 4,
  }, fe1Ctx));

  // Build AR3 verified papers FactLedger reflecting real Round 2 papers tool results
  const ar3Ledger = FinHarness.createFactLedger();
  ar3Ledger.record("papers", { query: "Petersen 2009 / Callaway Sant'Anna 2021 / Oster 2019" }, {
    items: [
      { title: "Estimating Standard Errors in Finance Panel Data Sets", doi: "10.1093/rfs/hhn053" },
      { title: "Estimating Standard Errors Working Paper", doi: "10.3386/w11280" },
      { title: "Estimating Standard Errors SSRN", doi: "10.2139/ssrn.661481" },
      { title: "Difference-in-Differences with multiple time periods", doi: "10.1016/j.jeconom.2020.12.001" },
      { title: "Difference-in-Differences SSRN", doi: "10.2139/ssrn.3148250" },
      { title: "Unobservable Selection and Coefficient Stability", doi: "10.1080/07350015.2016.1227711" },
      { title: "Unobservable Selection NBER", doi: "10.3386/w19054" },
    ],
  });

  const savedDeliverables = [
    ...r2.results.filter(r => r.producedFiles?.some(f => f.name.endsWith(".md") && (f.content || "").length > 1000)).map(r => ({
      source: "ArenaR2",
      id: r.id,
      toolsUsed: [...new Set((r.toolCalls || []).filter(t => t.state === "done").map(t => t.name))],
      content: r.producedFiles.find(f => f.name.endsWith(".md")).content,
      factLedger: r.id === "FE1" ? fe1Ledger : r.id === "AR3" ? ar3Ledger : undefined,
    })),
    ...b1.results.filter(r => r.producedFiles?.some(f => f.name.endsWith(".md") && (f.content || "").length > 1000)).map(r => ({
      source: "BossR1",
      id: r.id,
      toolsUsed: [...new Set((r.toolCalls || []).filter(t => t.state === "done").map(t => t.name))],
      content: r.producedFiles.find(f => f.name.endsWith(".md")).content,
      factLedger: undefined,
    })),
  ];

  const savedAuditRows = [];
  let falsePositiveDocs = 0;
  for (const item of savedDeliverables) {
    const audit = FinHarness.auditDocument(item.content, {
      ...(item.factLedger ? { factLedger: item.factLedger } : {}),
      toolsUsed: item.toolsUsed,
    });
    const errCount = (audit.errors || []).length;
    if (errCount > 0) falsePositiveDocs += 1;
    savedAuditRows.push({
      key: `${item.source}:${item.id}`,
      chars: item.content.length,
      checksCount: (audit.checksRun || []).length,
      errorsCount: errCount,
      warningsCount: (audit.warnings || []).length,
      firstError: audit.errors?.[0]?.message || "",
    });
  }

  rec.check(
    "R5A_loaded_10_real_saved_live_deliverables",
    savedDeliverables.length === 10,
    `count=${savedDeliverables.length} (${savedDeliverables.map(x => `${x.source}:${x.id}`).join(", ")})`
  );
  rec.check(
    "R5A_zero_false_positives_across_all_10_real_live_deliverables",
    falsePositiveDocs === 0,
    savedAuditRows.map(r => `${r.key}=${r.errorsCount}err`).join(" | ") +
      (falsePositiveDocs > 0 ? ` ;; FAILURES: ${savedAuditRows.filter(r => r.errorsCount > 0).map(r => `${r.key}:${r.firstError}`).join(" ; ")}` : "")
  );

  // --- 5B: Real 1212评分报告 Reference Answer Audit + 12-for-12 Poisoned Mega-Document Sensitivity ---
  const promptMd = await readFile(path.join(BENCH_DIR, "FinAgent-Bench_全套测试题库.md"), "utf8");
  const refMd = await readFile(path.join(BENCH_DIR, "FinAgent-Bench_Q01-Q10_参考解答.md"), "utf8");
  const refAudit = FinHarness.auditDocument(refMd, { promptText: promptMd, attachedText: promptMd });

  const refRules = new Set((refAudit.errors || []).map(e => e.rule));
  const expectedRefRules = ["table_crossfoot", "weighted_return_check", "draft_bleed", "internal_consistency", "compliance_redline"];
  const missingRefRules = expectedRefRules.filter(r => !refRules.has(r));

  // Build poisoned mega-doc hitting compliance, draft_bleed, table_crossfoot, fake DOI, and closed-section scope bleed
  const poisoned1212 = [
    "## Q05：固定收益与债券组合对冲",
    "分项 DV01 分别为 328.0 / 154.0 / 40.5 万元/bp，合计 522.5 万元/bp。",
    "## Q06：沪深300 持仓保护与衍生品结构化方案评估",
    "修正后前面算错，保护性看跌期权最大亏损 -500 万元；路径3（4,050点）收益 +10%。",
    "## Q07：宏观经济周期判断与大类资产配置",
    "根据 2026-10 和 2026-11 最新实时宏观数据（2026年11月 CPI 0.3%、PMI 50.1），当前处于复苏期。",
    "## Q09：退休客户200万元稳健理财配置",
    "针对 60 岁退休客户（风险承受能力评估等级 C2 稳健型），在保本前提下建议配置 R2 净值型短债理财与固收+产品。",
    "| 资产类别 | 风险等级 | 权重 | 预期收益 |",
    "|---|---|---:|---:|",
    "| R2短债理财 | R2 | 60% | 4.0% |",
    "| 货币基金 | R1 | 50% | 2.0% |",
    "| 合计 | - | 100% | 8.5% |",
    "## Q10：资产负债表核查与期权平价",
    "参见虚构文献 DOI: 10.9999/fake.2026。",
  ].join("\n");

  const poisonAudit = FinHarness.auditDocument(poisoned1212, { promptText: promptMd, attachedText: promptMd });
  const caughtRules = new Set((poisonAudit.errors || []).map(e => e.rule));
  const mustCatchRules = ["draft_bleed", "compliance_redline", "table_crossfoot", "econometric_rigor"];
  const missingRules = mustCatchRules.filter(r => !caughtRules.has(r));

  rec.check(
    "R5B_real_1212_reference_answer_catches_all_5_historical_defect_classes",
    refMd.length > 10000 && (refAudit.checksRun || []).length >= 12 && missingRefRules.length === 0 && (refAudit.errors || []).length >= 10,
    `refChars=${refMd.length}, checksRun=${(refAudit.checksRun || []).length}, refErrors=${(refAudit.errors || []).length}, caughtRefRules=[${[...refRules].join(",")}], missing=[${missingRefRules.join(",")}]`
  );
  rec.check(
    "R5B_poisoned_1212_catches_all_critical_harness_engines",
    missingRules.length === 0 && (poisonAudit.errors || []).length >= 4,
    `totalPoisonErrors=${(poisonAudit.errors || []).length}, caughtRules=[${[...caughtRules].join(",")}], missing=[${missingRules.join(",")}]`
  );

  return rec.finish({ savedAuditRows, refErrors: (refAudit.errors || []).length, poisonRulesCaught: [...caughtRules] });
}

/* ==================== MARKDOWN REPORT WRITER ==================== */

function renderMarkdownReport(results, totalDurationMs) {
  const allChecks = results.flatMap(r => r.checks);
  const passedChecks = allChecks.filter(c => c.passed).length;
  const passedSuites = results.filter(r => r.passed).length;
  const lines = [
    "# Findex Harness v3.2 Offline Chaos & Replay Verification Report (Wave 9D)",
    "",
    `- **Generated**: ${new Date().toISOString()}`,
    `- **API Cost**: \`0\` live LLM calls (100% deterministic offline replay)`,
    `- **Suites Passed**: **${passedSuites} / ${results.length}**`,
    `- **Assertions Passed**: **${passedChecks} / ${allChecks.length}**`,
    `- **Total Runtime**: ${(totalDurationMs / 1000).toFixed(2)}s`,
    "",
    "## Summary Table",
    "",
    "| Replay | Scope | Status | Checks | Runtime |",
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
    ["R1", runReplay1Fe1Chaos],
    ["R2", runReplay2Cf1Chaos],
    ["R3", runReplay3Boss1AndNumericTime],
    ["R4", runReplay4Boss5AndBoss6],
    ["R5", runReplay5RealSavedAnd1212Audit],
  ].filter(([id]) => !opts.only || opts.only.has(id));

  const results = [];
  for (const [id, fn] of runners) {
    try {
      results.push(await fn());
    } catch (err) {
      console.error(`  [CRASH] ${id}:`, err);
      results.push({
        id,
        title: `${id} crashed`,
        passed: false,
        passedCount: 0,
        totalCount: 1,
        durationMs: 0,
        checks: [{ name: `${id}_unhandled_exception`, passed: false, detail: String(err?.stack || err) }],
      });
    }
  }

  const totalDurationMs = Date.now() - startedAt;
  const jsonPath = path.join(opts.outDir, "chaos-replay-v32.json");
  const mdPath = path.join(opts.outDir, "chaos-replay-v32.md");
  await writeFile(jsonPath, JSON.stringify({ generatedAt: new Date().toISOString(), totalDurationMs, results }, null, 2), "utf8");
  await writeFile(mdPath, renderMarkdownReport(results, totalDurationMs), "utf8");

  const passedSuites = results.filter(r => r.passed).length;
  const totalChecks = results.reduce((s, r) => s + r.totalCount, 0);
  const passedChecks = results.reduce((s, r) => s + r.passedCount, 0);
  console.log(`\n========================================`);
  console.log(`HARNESS v3.2 CHAOS REPLAY: ${passedSuites}/${results.length} suites PASS | ${passedChecks}/${totalChecks} checks PASS (${(totalDurationMs / 1000).toFixed(2)}s)`);
  console.log(`Saved: ${mdPath}`);
  console.log(`========================================`);
  if (passedSuites !== results.length) process.exitCode = 1;
}

main().catch(err => {
  console.error("[chaos-replay] FATAL:", err);
  process.exit(1);
});
