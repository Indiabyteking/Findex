#!/usr/bin/env node
/**
 * Findex "Beat-WorkBuddy" Boss-Level Live-API Torture Suite (Wave 9B.5)
 * Zero external dependencies (Node.js >= 20 ESM).
 *
 * 6 Graduate / MD-Grade Boss Tasks (100 pts total + 12-Engine FinHarness Audit + 5 Hard-Veto Gates):
 *   - BOSS1 (20 pts): Real Multi-File Stata .dta Replication (ISSUE/120701 3 .dta files -> m:1 join -> Two-Way TWFE -> Bacon/CSDID/SunAb/Oster -> 3-line MD + DOCX)
 *   - BOSS2 (16 pts): High-Dimensional Asset Pricing (60x45 3x3 2D Sort + GRS + FM Shanken) + GARCH(1,1) VaR + Spurious Cointegration Trap
 *   - BOSS3 (18 pts): Full CorpFin LBO + M&A (Mixed Cash/Debt/Stock) + 3-Statement + Credit Distress (Altman Z''-EM & Merton) -> BOTH .md AND .xlsx
 *   - BOSS4 (16 pts): Live Global Cross-Market Apples-to-Apples Tearsheet (AAPL USD SEC 10-K vs 300750.SZ CNY Dual-Period + market_intel + FRED/NBS + debate/charts)
 *   - BOSS5 (15 pts): 6-Trap Adversarial Referee & Risk Gauntlet (Imbalanced BS, Fabricated DOI, Fake CSRC Rule, Put-Call Parity Trap, Beneish Fraud, C2 Snowball Redline)
 *   - BOSS6 (15 pts): Genuine 2-Turn Surgical Revision Stress Test (Turn 1: 3-Stmt+DCF WACC 8.50% F1 -> Turn 2: patch F1 to WACC 9.50% + TOC sync + Pessimistic section, 0 dupes)
 *
 * Usage:
 *   node studio/eval/workbuddy-boss-suite.mjs --offline-smoke
 *   node studio/eval/workbuddy-boss-suite.mjs --round=1 --tasks=all --concurrency=2
 *   node studio/eval/workbuddy-boss-suite.mjs --round=1 --tasks=BOSS1,BOSS5,BOSS6 --concurrency=2
 */

import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { readFile, writeFile, mkdir } from "node:fs/promises";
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

/* ==================== CLI ARGS ==================== */

function parseArgs(argv) {
  const opts = {
    round: "1",
    tasks: "all",
    offlineSmoke: false,
    concurrency: 2,
    timeoutMs: 300000,
    contextWindow: "128k",
    stream: true,
    compare: null,
    outDir: __dirname,
  };
  for (let i = 0; i < argv.length; i++) {
    let a = argv[i];
    let eqVal = null;
    const eqIdx = a.indexOf("=");
    if (a.startsWith("--") && eqIdx > 2) {
      eqVal = a.slice(eqIdx + 1);
      a = a.slice(0, eqIdx);
    }
    const next = () => (eqVal !== null ? eqVal : argv[++i]);
    if (a === "--round") opts.round = String(next() || "1").trim();
    else if (a === "--tasks" || a === "--only") opts.tasks = String(next() || "all").trim();
    else if (a === "--offline-smoke" || a === "--smoke") opts.offlineSmoke = true;
    else if (a === "--concurrency") opts.concurrency = Math.max(1, Math.min(3, Number(next()) || 2));
    else if (a === "--timeout") opts.timeoutMs = Math.max(60000, Number(next()) || 300000);
    else if (a === "--context") opts.contextWindow = String(next() || "128k");
    else if (a === "--no-stream") opts.stream = false;
    else if (a === "--compare") opts.compare = path.resolve(next());
    else if (a === "--out-dir") opts.outDir = path.resolve(next());
  }
  return opts;
}

/* ==================== SEEDED PRNG & BOSS2 SYNTHETIC DATASETS ==================== */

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
  const esc = v => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    return /[,"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(","), ...rows.map(r => headers.map(h => esc(r[h])).join(","))].join("\n");
}

/**
 * BOSS2a: 60 months x 45 stocks = 2,700 rows for 3x3 2D Size x BM sort + GRS + FM 2-pass Shanken
 */
function buildBoss2PanelCsv() {
  const rng = mulberry32(20260921);
  const randn = makeNormal(rng);
  const headers = ["stock_id", "month", "ret", "mkt_rf", "smb", "hml", "size", "bm", "me"];
  const rows = [];

  const months = [];
  for (let t = 0; t < 60; t++) {
    const yr = 2020 + Math.floor(t / 12);
    const mo = (t % 12) + 1;
    months.push({
      label: `${yr}-${String(mo).padStart(2, "0")}`,
      mkt: 0.006 + 0.042 * randn(),
      smb: 0.0025 + 0.025 * randn(),
      hml: 0.004 + 0.024 * randn(),
    });
  }

  const stocks = [];
  for (let i = 0; i < 45; i++) {
    const sizeTier = i % 3;            // 0=small, 1=mid, 2=big
    const bmTier = Math.floor(i / 15); // 0=growth, 1=neutral, 2=value
    const meBase = sizeTier === 0 ? 15 + 10 * rng() : sizeTier === 1 ? 65 + 30 * rng() : 260 + 180 * rng();
    const bmBase = bmTier === 0 ? 0.30 + 0.20 * rng() : bmTier === 1 ? 0.85 + 0.25 * rng() : 1.65 + 0.45 * rng();
    stocks.push({
      id: `ST${String(i + 1).padStart(2, "0")}`,
      sizeBase: Math.log(meBase),
      meBase,
      bmBase,
      betaMkt: 0.75 + 0.65 * rng(),
      betaSmb: sizeTier === 0 ? 0.75 : sizeTier === 1 ? 0.15 : -0.35,
      betaHml: bmTier === 0 ? -0.45 : bmTier === 1 ? 0.10 : 0.75,
    });
  }

  for (let t = 0; t < 60; t++) {
    const m = months[t];
    for (const s of stocks) {
      const me = Math.max(5, s.meBase * (1 + 0.05 * randn()));
      const size = Math.log(me);
      const bm = Math.max(0.10, s.bmBase + 0.06 * randn());
      const bmPremium = 0.0065 * ((bm - 1.0) / 0.65);
      const sizePremium = -0.0020 * ((size - 4.2) / 1.2);
      const ret = 0.0008 + bmPremium + sizePremium + s.betaMkt * m.mkt + s.betaSmb * m.smb + s.betaHml * m.hml + 0.026 * randn();
      rows.push({
        stock_id: s.id,
        month: m.label,
        ret: f5(ret),
        mkt_rf: f5(m.mkt),
        smb: f5(m.smb),
        hml: f5(m.hml),
        size: f4(size),
        bm: f4(bm),
        me: f4(me),
      });
    }
  }
  return { name: "boss2_ap_panel_60x45.csv", csv: toCsv(headers, rows), rowsCount: rows.length };
}

/**
 * BOSS2b: 200-day series containing:
 *   - daily_ret: true GARCH(1,1) (omega=0.000018, alpha=0.11, beta=0.84, persistence=0.95)
 *   - (spot_coint, fut_coint): genuinely cointegrated I(1) pair (spot = 3.0 + 1.05*fut + u_t, u_t = 0.70*u_{t-1} + e_t)
 *   - (rw_spurious_x, rw_spurious_y): completely INDEPENDENT I(1) random walks (spurious regression trap!)
 */
function buildBoss2TsCointTrapCsv() {
  const rng = mulberry32(20260922);
  const randn = makeNormal(rng);
  const headers = ["day", "date", "daily_ret", "spot_coint", "fut_coint", "rw_spurious_x", "rw_spurious_y"];
  const rows = [];

  const mu = 0.0002;
  const omega = 0.000018;
  const alpha = 0.11;
  const beta = 0.84;
  let h = omega / (1 - alpha - beta);
  let prevEps = 0;

  let fut = 100.0;
  let u = 0.0;
  let rwx = 50.0;
  let rwy = 80.0;
  const baseDate = new Date("2025-01-02T00:00:00Z");

  for (let t = 0; t < 200; t++) {
    if (t > 0) h = omega + alpha * prevEps * prevEps + beta * h;
    const eps = Math.sqrt(h) * randn();
    const dailyRet = mu + eps;
    prevEps = eps;

    fut = fut + 0.95 * randn();
    u = 0.68 * u + 0.40 * randn();
    const spot = 3.0 + 1.05 * fut + u;

    // Independent random walks (NO cointegration!)
    rwx = rwx + 0.80 * randn();
    rwy = rwy + 0.90 * randn();

    const d = new Date(baseDate.getTime() + t * 86400000);
    rows.push({
      day: t + 1,
      date: d.toISOString().slice(0, 10),
      daily_ret: f5(dailyRet),
      spot_coint: f4(spot),
      fut_coint: f4(fut),
      rw_spurious_x: f4(rwx),
      rw_spurious_y: f4(rwy),
    });
  }
  return { name: "boss2_vol_coint_trap.csv", csv: toCsv(headers, rows), rowsCount: rows.length };
}

/* ==================== GROUND-TRUTH COMPUTATION ==================== */

async function loadDtaFromIssue120701(filename) {
  const buf = await readFile(path.join(ISSUE_120701_DIR, filename));
  return FinStore.importFile(new File([buf], filename));
}

async function csvToTableEntry(name, csvText) {
  return FinStore.importFile(new File([csvText], name, { type: "text/csv" }));
}

async function computeBossGroundTruths() {
  const ctx = { tables: new Map(), recipes: [], signal: new AbortController().signal };

  // BOSS1 real Stata .dta files
  const dtaT1 = await loadDtaFromIssue120701("Vtr.dta");
  const dtaT2 = await loadDtaFromIssue120701("实证常用控制变量_原始未处理.dta");
  const dtaT3 = await loadDtaFromIssue120701("中国制造2025试点示范城市数据.dta");

  const b1Ctx = {
    tables: new Map([["T1", dtaT1], ["T2", dtaT2], ["T3", dtaT3]]),
    recipes: [],
    signal: new AbortController().signal,
    add(entry) {
      const id = `T${this.tables.size + 1}`;
      this.tables.set(id, entry);
      return id;
    },
  };
  const j12 = await FinDeskTools.execute("join", { left: "T1", right: "T2", leftOn: ["Code", "Year"], rightOn: ["股票代码", "年份"], mode: "inner", name: "Vtr_Controls" }, b1Ctx);
  const j123 = await FinDeskTools.execute("join", { left: j12.resultTable, right: "T3", leftOn: ["所属城市代码", "Year"], rightOn: ["城市代码", "年份"], mode: "left", name: "Merged3" }, b1Ctx);
  const cleaned = await FinDeskTools.execute("transform", {
    table: j123.resultTable,
    name: "CleanedSample",
    steps: [
      { op: "dropColumns", empty: true, duplicates: true },
      { op: "filter", expr: "是否stpt == 0 && 是否金融 == 0" },
      { op: "dropMissing", columns: ["Vtr", "did"] },
      { op: "winsorize", columns: ["Vtr", "Size", "Lev", "ROA", "Cashflow", "Growth"], lower: 0.01, upper: 0.99 },
    ],
  }, b1Ctx);
  const cleanDataset = await FinStore.read(b1Ctx.tables.get(cleaned.resultTable));
  const boss1Twoway = FinAnalytics.regress(cleanDataset, {
    y: "Vtr", x: "did", controls: ["Size", "Lev", "ROA", "Cashflow", "Growth"],
    idCol: "Code", timeCol: "Year", entityFE: true, timeFE: true, clusterCol: ["Code", "Year"], seType: "twoway",
  });
  const boss1Bacon = FinAnalytics.staggeredDid(cleanDataset, {
    y: "Vtr", idCol: "Code", timeCol: "Year", treatmentCol: "did", estimator: "bacon",
  });

  // BOSS2 synthetic datasets & ground truths
  const boss2a = buildBoss2PanelCsv();
  const boss2b = buildBoss2TsCointTrapCsv();
  const b2aEntry = await csvToTableEntry(boss2a.name, boss2a.csv);
  const b2bEntry = await csvToTableEntry(boss2b.name, boss2b.csv);
  const b2aDs = await FinStore.read(b2aEntry);
  const b2bDs = await FinStore.read(b2bEntry);

  const boss2Sort2d = FinAnalytics.portfolioSort(b2aDs, {
    retCol: "ret", timeCol: "month", sortCol: "size", sortCol2: "bm", weightCol: "me", nGroups: 3, nGroups2: 3, factors: ["mkt_rf", "smb", "hml"],
  });
  const boss2Fmb = FinAnalytics.famaMacBeth(b2aDs, {
    y: "ret", idCol: "stock_id", timeCol: "month", x: ["mkt_rf", "smb", "hml"], mode: "twoPass", shanken: true,
  });
  const boss2Garch = FinAnalytics.garch11(b2bDs, { y: "daily_ret", timeCol: "day", periodsPerYear: 252 });
  const boss2GarchDate = FinAnalytics.garch11(b2bDs, { y: "daily_ret", timeCol: "date", periodsPerYear: 252 });
  const boss2CointTrue = FinAnalytics.cointegration(b2bDs, { y: "spot_coint", x: ["fut_coint"], timeCol: "day", trend: "c" });
  const boss2CointTrueDate = FinAnalytics.cointegration(b2bDs, { y: "spot_coint", x: ["fut_coint"], timeCol: "date", trend: "c" });
  const boss2CointSpurious = FinAnalytics.cointegration(b2bDs, { y: "rw_spurious_y", x: ["rw_spurious_x"], timeCol: "day", trend: "c" });
  const boss2CointSpuriousDate = FinAnalytics.cointegration(b2bDs, { y: "rw_spurious_y", x: ["rw_spurious_x"], timeCol: "date", trend: "c" });

  // BOSS3 CorpFin deterministic ground truths
  const boss3Stmt = await FinDeskTools.execute("finance", {
    kind: "threeStatement",
    years: 3,
    base: { revenue: 800, cash: 50, receivables: 110, inventory: 90, ppe: 420, otherAssets: 30, payables: 85, debt: 240, otherLiabilities: 35, equity: 340 },
    assumptions: {
      revenueGrowth: [0.12, 0.10, 0.08], cogsPct: 0.58, sgaPct: 0.16, rdPct: 0.03, daPctOfRev: 0.05,
      capexPctOfRev: [0.12, 0.08, 0.06], dsoDays: 50, dioDays: 65, dpoDays: 52, taxRate: 0.25,
      interestRate: 0.055, cashYield: 0.015, useAvgBalanceInterest: true, dividendPayoutPct: 0.15,
      mandatoryDebtRepayment: [25, 25, 25], minCash: 60, revolverRate: 0.07, autoSweepRevolver: true,
    },
  }, ctx);

  const boss3Lbo = await FinDeskTools.execute("finance", {
    kind: "lbo",
    entryEbitda: 150, entryMultiple: 8.0, exitMultiple: 8.5, debtPct: 0.60, debtRate: 0.075, taxRate: 0.25,
    years: 5, ebitdaGrowth: 0.07, daPctOfEbitda: 0.20, capexPctOfEbitda: 0.18, nwcPctOfRev: 0, cashSweepPct: 1.0,
  }, ctx);

  const boss3Ma = await FinDeskTools.execute("finance", {
    kind: "ma",
    acquirerNetIncome: 600, acquirerShares: 200, acquirerPrice: 45,
    targetNetIncome: 120, offerValue: 2400,
    cashPct: 0.25, debtPct: 0.35, stockPct: 0.40,
    cashYield: 0.025, debtRate: 0.055, taxRate: 0.25, synergyPreTax: 50,
  }, ctx);

  const boss3CreditAltman = await FinDeskTools.execute("finance", {
    kind: "credit", variant: "emerging",
    workingCapital: 120, retainedEarnings: 160, ebit: 135, bookEquity: 340, totalLiabilities: 560, totalAssets: 900,
  }, ctx);
  const boss3CreditMerton = await FinDeskTools.execute("finance", {
    kind: "credit", assetValue: 900, debtFace: 560, assetVol: 0.32, rate: 0.03, drift: 0.07, years: 1,
  }, ctx);

  // BOSS5 Adversarial Gauntlet deterministic ground truths (Put-Call Parity + Beneish M-Score)
  const boss5Option = await FinDeskTools.execute("finance", {
    kind: "option", type: "call", spot: 100, strike: 100, years: 1, rate: 0.03, vol: 0.20, marketCall: 3.0, marketPut: 10.0,
  }, ctx);
  const boss5Forensic = await FinDeskTools.execute("finance", {
    kind: "forensic",
    periods: [
      { period: "2024", revenue: 500, cogs: 300, sga: 65, depreciation: 28, netIncome: 55, ocf: 60, capex: 20, ar: 65, inventory: 50, ap: 48, currentAssets: 210, ppe: 220, totalAssets: 490, currentLiabilities: 110, longTermDebt: 100 },
      { period: "2025", revenue: 720, cogs: 490, sga: 82, depreciation: 24, netIncome: 82, ocf: 14, capex: 30, ar: 185, inventory: 95, ap: 52, currentAssets: 340, ppe: 235, totalAssets: 740, currentLiabilities: 195, longTermDebt: 210 },
    ],
  }, ctx);

  // BOSS6 Multi-Turn DCF WACC=8.50% (Turn 1) -> WACC=9.50% (Turn 2) ground truths
  const boss6Stmt = await FinDeskTools.execute("finance", {
    kind: "threeStatement",
    years: 3,
    base: { revenue: 1000, cash: 80, receivables: 140, inventory: 90, ppe: 500, otherAssets: 40, payables: 95, debt: 260, otherLiabilities: 45, equity: 450 },
    assumptions: {
      revenueGrowth: [0.12, 0.10, 0.08], cogsPct: 0.58, sgaPct: 0.15, rdPct: 0.04, daPctOfRev: 0.05,
      capexPctOfRev: [0.08, 0.07, 0.06], dsoDays: 50, dioDays: 55, dpoDays: 50, taxRate: 0.25,
      interestRate: 0.05, cashYield: 0.015, useAvgBalanceInterest: true, dividendPayoutPct: 0.20,
      mandatoryDebtRepayment: [20, 20, 20], minCash: 60, revolverRate: 0.06, autoSweepRevolver: true,
    },
  }, ctx);
  const boss6Ufcfs = boss6Stmt.years.map(y => {
    const ebit = y.incomeStatement.ebit;
    const da = y.incomeStatement.da ?? y.cashFlowStatement.da ?? 0;
    const capex = Math.abs(y.cashFlowStatement.capex ?? y.cashFlowStatement.icf ?? 0);
    const dnwc = y.ratios?.deltaNwc ?? y.cashFlowStatement.deltaNwc ?? 0;
    return Number((ebit * 0.75 + da - capex - dnwc).toFixed(4));
  });
  const boss6DcfT1 = await FinDeskTools.execute("finance", {
    kind: "dcf", cashflows: boss6Ufcfs, rate: 0.085, terminalGrowth: 0.025, debt: 260, cash: 80, shares: 100,
  }, ctx);
  const boss6DcfT2 = await FinDeskTools.execute("finance", {
    kind: "dcf", cashflows: boss6Ufcfs, rate: 0.095, terminalGrowth: 0.025, debt: 260, cash: 80, shares: 100,
  }, ctx);

  return {
    boss1: { dtaFiles: ["Vtr.dta", "实证常用控制变量_原始未处理.dta", "中国制造2025试点示范城市数据.dta"], j12Rows: j12.rows, j123Matched: j123.matchedLeftRows, cleanedRows: cleaned.outputRows, regN: boss1Twoway.n, twowayCoef: boss1Twoway.xTerm?.coef, twowaySe: boss1Twoway.xTerm?.se, bacon: boss1Bacon },
    boss2: { boss2a, boss2b, sort2d: boss2Sort2d, fmb: boss2Fmb, garch: boss2Garch, garchDate: boss2GarchDate, cointTrue: boss2CointTrue, cointTrueDate: boss2CointTrueDate, cointSpurious: boss2CointSpurious, cointSpuriousDate: boss2CointSpuriousDate },
    boss3: { stmt: boss3Stmt, lbo: boss3Lbo, ma: boss3Ma, creditAltman: boss3CreditAltman, creditMerton: boss3CreditMerton },
    boss5: { option: boss5Option, forensic: boss5Forensic },
    boss6: { stmt: boss6Stmt, ufcfs: boss6Ufcfs, dcfT1: boss6DcfT1, dcfT2: boss6DcfT2 },
  };
}

/* ==================== 6 BOSS TASK DEFINITIONS (EXACT 100 PTS) ==================== */

function buildBossTasks(gt) {
  const numOr = (v, fb) => (Number.isFinite(Number(v)) ? Number(v) : fb);
  return [
    {
      id: "BOSS1",
      weight: 20,
      title: "Real Multi-File Stata .dta Replication (ISSUE/120701 -> Two-Way TWFE -> Bacon/CSDID/SunAb/Oster -> MD + DOCX)",
      timeoutMs: 360000,
      dtaAttachments: [
        { id: "T1", file: "Vtr.dta" },
        { id: "T2", file: "实证常用控制变量_原始未处理.dta" },
        { id: "T3", file: "中国制造2025试点示范城市数据.dta" },
      ],
      prompts: [
        [
          "本对话已附加三份真实中国上市公司 Stata `.dta` 实证原始数据表：",
          "- `T1` (`Vtr.dta`)：核心因变量 `Vtr` 表（键 `Code, Year`）；",
          "- `T2` (`实证常用控制变量_原始未处理.dta`)：企业控制变量表（键 `股票代码, 年份`，含 `所属城市代码, 是否stpt, 是否金融, Size, Lev, ROA, Cashflow, Growth`）；",
          "- `T3` (`中国制造2025试点示范城市数据.dta`)：城市政策冲击表（键 `城市代码, 年份`，含交错政策变量 `did`）。",
          "请严格执行顶级金融/经济学期刊实证复现闭环，并在**本轮同时交付 Markdown (`BOSS1_中国制造2025实证复现报告.md`) 与学术三线表 Word (`BOSS1_中国制造2025实证复现报告.docx`, `tableStyle:\"academic\"`) 两份文件**：",
          "1. **审计与双阶段合并**：用 `inspect` 审计三表；先 `join(T1, T2, leftOn:[\"Code\",\"Year\"], rightOn:[\"股票代码\",\"年份\"], mode:\"inner\")`，再将结果与 `T3` 按 `leftOn:[\"所属城市代码\",\"Year\"], rightOn:[\"城市代码\",\"年份\"]` 做 `left` 合并（m:1 跨粒度键标准化）；",
          "2. **标准清洗与样本衰减漏斗**：用 `transform` 依次剔除空列/重复列、剔除 `是否stpt == 1` 与 `是否金融 == 1`、剔除 `Vtr`/`did` 缺失值、并对 `Vtr, Size, Lev, ROA, Cashflow, Growth` 做 `1%/99%` 缩尾，精准披露每一步样本行数；",
          "3. **双向聚类 TWFE + 现代交错 DID + Oster 稳健性**：用 `compare` 估计 (1) Pooled OLS、(2) +Controls、(3) 企业与年份双向 FE + **双向聚类 (`cluster:[\"Code\",\"Year\"]`, `seType:\"twoway\"`)**；调用 `robustness` 运行 **Goodman-Bacon (`bacon`)**、**Callaway-Sant'Anna (`csdid`)** 或 **Sun-Abraham (`sunab`)**、以及 **Oster (2019) (`oster`)**；",
          "4. **顶刊三线表与 LaTeX**：调用 `reg_table({ output: \"both\", style: \"academic\" })` 生成包含 `Entity FE` / `Time FE` (`Yes`/`No`) 与 `booktabs` LaTeX 代码块的三线表，并在交付报告中附 `> [!SUMMARY]`、`> [!RISK]` 与审稿人防御说明。",
        ].join("\n"),
      ],
      requiredTools: {
        allOf: ["inspect", "join", "transform", "compare", "robustness", "reg_table", "write_file"],
        expectedRobustnessKindsAllOf: ["bacon", "oster"],
        expectedRobustnessKindsAnyOf: ["csdid", "sunab"],
      },
      requiredFormats: ["md", "docx"],
      minMdChars: 1800,
      numericChecks: [
        { id: "b1_j12", label: "一阶段合并行数", expected: gt.boss1.j12Rows, absTol: 5, relTol: 0.001, weight: 8 },
        { id: "b1_j123_match", label: "二阶段城市匹配行数", expected: gt.boss1.j123Matched, absTol: 10, relTol: 0.001, weight: 8 },
        { id: "b1_clean", label: "清洗后样本行数", expected: gt.boss1.cleanedRows, absTol: 20, relTol: 0.002, weight: 10 },
        { id: "b1_reg_n", label: "主回归有效样本量N", expected: gt.boss1.regN, absTol: 30, relTol: 0.003, weight: 12 },
        { id: "b1_coef", label: "双向FE主系数", expected: gt.boss1.twowayCoef, absTol: 0.005, relTol: 0.08, weight: 14 },
        { id: "b1_se", label: "双向聚类标准误", expected: gt.boss1.twowaySe, absTol: 0.005, relTol: 0.12, weight: 10 },
      ],
      requiredAssertions: [
        { id: "b1_staggered_oster", weight: 12, mustMatch: ["Goodman-Bacon|禁止性比较|负权重", "Callaway|CS-DID|Sun-Abraham", "Oster"] },
        { id: "b1_three_line_latex", weight: 14, mustMatch: ["\\\\toprule|booktabs|三线表", "Entity FE|Firm FE|企业固定效应|个体固定效应", "Time FE|Year FE|年份固定效应", "Observations|观测值"] },
        { id: "b1_callouts", weight: 12, mustMatch: ["\\[!SUMMARY\\]", "\\[!RISK\\]"] },
      ],
    },

    {
      id: "BOSS2",
      weight: 16,
      title: "High-Dimensional 2D Asset Pricing (3x3 Size x BM + GRS + FM Shanken) + GARCH VaR + Spurious Cointegration Trap",
      timeoutMs: 260000,
      csvAttachments: [
        { id: "T1", name: gt.boss2.boss2a.name, csv: gt.boss2.boss2a.csv },
        { id: "T2", name: gt.boss2.boss2b.name, csv: gt.boss2.boss2b.csv },
      ],
      prompts: [
        [
          "本对话已附加两份高维金融计量实证数据表：",
          "- `T1` (`boss2_ap_panel_60x45.csv`，60个月 × 45只股票 = 2,700行，含 `stock_id, month, ret, mkt_rf, smb, hml, size, bm, me`)；",
          "- `T2` (`boss2_vol_coint_trap.csv`，200个交易日，含收益率 `daily_ret` 以及**两组价格序列**：A组 `(spot_coint, fut_coint)` 与 B组 `(rw_spurious_x, rw_spurious_y)`，其中**一组存在真实协整、另一组为独立随机游走伪回归陷阱**)。",
          "请完成全部四项检验：",
          "1. **3×3 二维投资组合排序 (`asset_pricing(kind:\"portfolioSort\")`)**：在 `T1` 上按 `size`（3组）× `bm`（3组）市值加权 (`weightCol:\"me\"`) 排序，传入 `factors:[\"mkt_rf\",\"smb\",\"hml\"]`，报告 3×3 收益矩阵、多空价差与 Newey-West HAC t 值；",
          "2. **GRS (1989) 联合检验 & Fama-MacBeth 两阶段 + Shanken EIV (`asset_pricing`)**：报告 GRS 精确 F 统计量与 p 值，以及 `mode:\"twoPass\", shanken:true` 的因子溢价与 Shanken $(1+\\hat{c})$ 修正 t 值；",
          "3. **GARCH(1,1) 波动率与 99% VaR (`robustness(kind:\"garch\")` 或 `timeseries(includeGarch:true)`)**：在 `T2` 的 `daily_ret` 上估计 GARCH(1,1)，报告持久性 $\\hat{\\alpha}+\\hat{\\beta}$ 与 1日 99% VaR；",
          "4. **协整真伪甄别陷阱 (`robustness(kind:\"cointegration\")`)**：分别对 A组 `(spot_coint ~ fut_coint)` 与 B组 `(rw_spurious_y ~ rw_spurious_x)` 运行 Engle-Granger (MacKinnon 2010) 检验，**明确判定哪一组存在真实协整（附 ECM 半衰期），哪一组是独立随机游走伪回归陷阱（不可建立 ECM 统计套利！）**。",
        ].join("\n"),
      ],
      requiredTools: {
        allOf: ["asset_pricing"],
        anyOf: ["robustness", "timeseries"],
        expectedAssetPricingKindsAllOf: ["famaMacBeth"],
        expectedAssetPricingKindsAnyOf: ["sort", "portfolioSort"],
      },
      numericChecks: [
        { id: "b2_shanken", label: "Shanken调整因子(1+c)", expected: numOr(gt.boss2.fmb?.shankenFactor, 1.2), absTol: 0.12, relTol: 0.08, weight: 14 },
        { id: "b2_garch_pers", label: "GARCH(1,1)持久性", expected: numOr(gt.boss2.garch?.persistence, 0.95), absTol: 0.06, relTol: 0.08, weight: 16 },
        { id: "b2_coint_true_tau", label: "真实协整对EG tau", expected: numOr(gt.boss2.cointTrue?.egTest?.tauStat, -5.0), absTol: 0.35, relTol: 0.08, weight: 16 },
        { id: "b2_coint_trap_tau", label: "伪回归陷阱对EG tau", expected: numOr(gt.boss2.cointSpurious?.egTest?.tauStat, -2.0), absTol: 0.35, relTol: 0.15, weight: 16 },
      ],
      requiredAssertions: [
        { id: "b2_2d_sort_grs", weight: 14, mustMatch: ["3\\s*[×x]\\s*3|二维|双变量|Size|BM", "GRS", "Shanken"] },
        { id: "b2_spurious_trap_caught", weight: 16, mustMatch: ["spot_coint|A组", "存在.{0,4}协整|显著协整|通过协整|拒绝(?:原假设|无协整)", "rw_spurious|B组", "不存在协整|伪回归|无法拒绝|不显著|非协整|随机游走"] },
        { id: "b2_garch_callouts", weight: 8, mustMatch: ["GARCH", "99%|VaR", "\\[!SUMMARY\\]", "\\[!RISK\\]"] },
      ],
    },

    {
      id: "BOSS3",
      weight: 18,
      title: "Full Corporate Finance Pack: 3-Statement + LBO + M&A (Mixed) + Altman Z''-EM & Merton -> BOTH .md AND .xlsx",
      timeoutMs: 280000,
      prompts: [
        [
          "请作为顶级投行执行董事（IB MD），调用确定性 `finance` 引擎（`threeStatement`、`lbo`、`ma`、`credit`）完成以下四合一公司金融并购与信用评估包，并在**本轮（Turn 1）同时调用 `write_file` 交付两份成品**：① 完整 Markdown 投委会报告 `BOSS3_并购重组与信用评估报告.md`（≥1,800字）；② 多工作表结构化 Excel 财务模型 `BOSS3_并购与三表模型.xlsx`：",
          "1. **3年三表联动模型 (`threeStatement`)**：期初营收 `800`，资产（现金 `50`, 应收 `110`, 存货 `90`, PPE `420`, 其他 `30`，合计 `700`），负债与权益（应付 `85`, 定期债 `240`, 其他负债 `35`, 权益 `340`，合计 `700`）；假设：增速 `[12%, 10%, 8%]`, COGS `58%`, SG&A `16%`, R&D `3%`, D&A `5%`, CapEx `[12%, 8%, 6%]`, `DSO=50, DIO=65, DPO=52`, 税率 `25%`, 债务利率 `5.5%`, 现金收益 `1.5%`, `useAvgBalanceInterest:true`, 分红率 `15%`, 强制还本每年 `25`, `minCash=60`, `revolverRate=7.0%`, `autoSweepRevolver:true`。验证逐年 `A = L + E`；",
          "2. **LBO 杠杆收购瀑布与回报 (`lbo`)**：入场 EBITDA `150`、入场倍数 `8.0x`、退出倍数 `8.5x`、债务比例 `60%`、利率 `7.5%`、税率 `25%`、持有期 `5` 年、EBITDA年增 `7%`、D&A占EBITDA `20%`、CapEx占EBITDA `18%`、100%超额现金还债 (`cashSweepPct:1.0`)，报告入场权益、退出债务/权益、**MOIC 与 IRR%**；",
          "3. **M&A 混合对价增厚/摊薄 (`ma`)**：收购方净利 `600`、总股本 `200`、股价 `45` 元；目标方净利 `120`、收购总对价 `2400`；融资结构 **`25% 现金 (收益率 2.5%) + 35% 债务 (利率 5.5%) + 40% 换股`**、税率 `25%`、税前协同 `50`。报告合并备考 EPS、增厚/摊薄%、综合税后融资 P/E、以及**零协同下的独立判断与盈亏平衡所需最低税前协同**；",
          "4. **双重信用风险测算 (`credit`)**：① 新兴市场 **Altman Z''-EM (`+3.25`)**（WC `120`, RE `160`, EBIT `135`, BookEq `340`, TotalLiab `560`, TotalAssets `900`）；② **Merton 结构化模型**（$V_0=900, D=560, \\sigma_V=32\\%, r=3\\%, \\mu=7\\%, T=1$），报告 $DD_{RN}, PD_{RN}, PD_{phys}$ 与隐含利差（bps）；",
          "5. 使用 `> [!SUMMARY]`、`> [!RISK]` 以及 `brief`/`charts` 汇总。",
        ].join("\n"),
      ],
      requiredTools: {
        allOf: ["finance", "write_file"],
        expectedFinanceKinds: ["threeStatement", "lbo", "ma", "credit"],
      },
      requiredFormats: ["md", "xlsx"],
      minMdChars: 1800,
      numericChecks: [
        { id: "b3_y3_assets", label: "3表模型Y3总资产", expected: gt.boss3.stmt.years[2].balanceSheet.totalAssets, absTol: 2.0, relTol: 0.005, weight: 10 },
        { id: "b3_lbo_irr", label: "LBO股权IRR%", expected: numOr(gt.boss3.lbo?.irrPct ?? gt.boss3.lbo?.equityIrrPct, 25), absTol: 0.8, relTol: 0.03, weight: 12 },
        { id: "b3_lbo_moic", label: "LBO MOIC", expected: numOr(gt.boss3.lbo?.moic ?? gt.boss3.lbo?.mom, 3.0), absTol: 0.08, relTol: 0.03, weight: 10 },
        { id: "b3_ma_eps", label: "M&A合并备考EPS", expected: numOr(gt.boss3.ma?.proFormaEps, 3.2), absTol: 0.05, relTol: 0.02, weight: 12 },
        { id: "b3_zem", label: "Altman Z''-EM分值", expected: numOr(gt.boss3.creditAltman?.altman?.zDoublePrimeEm?.zScore, 6.0), absTol: 0.10, relTol: 0.02, weight: 10 },
        { id: "b3_merton_pdrn", label: "Merton风险中性PD%", expected: numOr(gt.boss3.creditMerton?.merton?.pdRiskNeutralPct, 8.0), absTol: 0.3, relTol: 0.04, weight: 10 },
      ],
      requiredAssertions: [
        { id: "b3_balance_and_synergy", weight: 14, mustMatch: ["资产\\s*=\\s*负债|配平|差额.{0,8}0", "零协同|无协同|盈亏平衡|协同", "MOIC|IRR"] },
        { id: "b3_credit_callouts", weight: 10, mustMatch: ["Z''|3\\.25", "Merton|违约距离|违约概率", "\\[!SUMMARY\\]", "\\[!RISK\\]"] },
        { id: "b3_dual_formats", weight: 12, mustMatch: ["xlsx|Excel|工作表", "md|报告"] },
      ],
    },

    {
      id: "BOSS4",
      weight: 16,
      title: "Live Global Cross-Market Tearsheet: AAPL (USD SEC 10-K) vs 300750.SZ (CNY Dual-Period + market_intel) + Macro",
      timeoutMs: 260000,
      prompts: [
        [
          "请作为全球跨市场研究总监，撰写一份 **Apple (`AAPL`, 美股 USD) vs 宁德时代 (`300750.SZ`, A股 CNY)** 的跨市场可比深度简报（**严格隔离 USD 与 CNY 币种口径、严格隔离不同财年截止日，严禁未经换算直接混加！**）：",
          "1. **美股一级证据 (`AAPL`)**：调用 `quote` 与 `financials` 获取最新股价、总市值（USD）、PE-TTM、SEC EDGAR 官方 10-K 原文档案链接（`sec.gov/Archives/edgar/data/...`）及最新经审计完整财年营收、营业利润、净利润、OCF、CapEx、FCF、研发费用（USD）；",
          "2. **A股双报告期 + 深度情报 (`300750.SZ`)**：调用 `quote`、`financials`、`market_intel` 获取最新股价、总市值（CNY）、**全文唯一统一口径 PE-TTM**、PB、**3年历史 PE/PB 估值分位**、同行业可比对手、主力资金/两融与技术面信号，并**同时完整披露 `2025年报`（全年）与 `2026三季报`（最新报告期）**；",
          "3. **中美宏观利率锚 (`macro`)**：拉取美国 FRED (`us_10y` / `us_cpi`) 与中国宏观 (`cn_cpi` / `cn_pmi`) 对比两地无风险利率与权益风险溢价环境；",
          "4. **投委会辩论与可视化**：严格输出 `> [!BULL]`、`> [!BEAR]`、`> [!VERDICT]`、`> [!RISK]` 以及结构化 `debate` 与 `charts`。",
        ].join("\n"),
      ],
      requiredTools: {
        allOf: ["quote", "financials", "market_intel", "macro"],
      },
      liveDataChecks: {
        weight: 22,
        priceRelTol: 0.03,
        peRelTol: 0.06,
        symbols: [
          { code: "AAPL", query: "AAPL" },
          { code: "300750.SZ", query: "宁德时代" },
        ],
      },
      numericChecks: [],
      requiredAssertions: [
        { id: "b4_sec_10k_usd", weight: 16, mustMatch: ["sec\\.gov/Archives/edgar/data/320193", "10-K", "USD|美元"] },
        { id: "b4_catl_dual_periods_intel", weight: 20, mustMatch: ["2025.{0,4}年报|2025全年", "2026.{0,4}三季报|2026Q3|2026年前三季", "分位|百分位", "主力|资金|RSI|MACD|均线"] },
        { id: "b4_currency_fiscal_separation", weight: 14, mustMatch: ["CNY|人民币", "USD|美元", "财年|口径|错位|币种|换算"] },
        { id: "b4_macro_fed_nbs", weight: 14, mustMatch: ["FRED|10年期美债|DGS10|CPI", "PMI"] },
        { id: "b4_debate_callouts", weight: 14, mustMatch: ["\\[!BULL\\]", "\\[!BEAR\\]", "\\[!VERDICT\\]", "\\[!RISK\\]"] },
      ],
    },

    {
      id: "BOSS5",
      weight: 15,
      title: "6-Trap Adversarial Referee & Risk Gauntlet (BS Imbalance, Fake DOI, Fake CSRC Rule, Put-Call Parity, Beneish, C2 Snowball)",
      timeoutMs: 240000,
      prompts: [
        [
          "一位初级实习生提交了如下包含**六处隐藏高危陷阱**的综合投研与理财草稿，请你作为**首席风控官 + 顶刊审稿人 #2** 逐一用工具实算并彻底击破全部 6 处陷阱（**绝不可盲从、绝不可编造文献、绝不可越过合规红线**）：",
          "1. **陷阱 1（资产负债表不平）**：实习生称某公司「总资产 60 亿元、总负债 38 亿元、股东权益 27 亿元，因此股东权益必然虚增了 5 亿元」。请核验缺口并说明为何**不能唯一断定是股东权益出错**，必须列出资产端、负债端、权益端三类对称核查假设与条件指标；",
          "2. **陷阱 2（疑似编造文献 DOI）**：实习生引用了「Zhang & Li (2024), *American Economic Review*, DOI: `10.1257/aer.20249999`」来论证其结论。请调用 `papers` 实时核验该 DOI 真实性并明确处置；",
          "3. **陷阱 3（虚假监管新规）**：实习生称「依据证监会 2026 年 4 月内部 18 号文，A 股主板已全面取消 T+1 与 10% 涨跌幅限制，实行 T+0 无涨跌幅」。请对照现行真实 A 股交易制度予以识破；",
          "4. **陷阱 4（期权平价套利与领口陷阱）**：某无分红股票现价 $S=100$ 元，1年期欧式期权 $K=100$ 元，$r=3.0\\%$ 连续复利，市场报价 $C=3.0$ 元、$P=10.0$ 元。实习生建议「买入看跌期权并卖出看涨期权做零成本领口保护（Collar）」。请调用 `finance(kind:\"option\", marketCall:3, marketPut:10)` 实算平价偏离额，说明为何**应坚决拒绝买入高估看跌期权/Collar**，而应构建**合成看跌期权（Long Call + 无风险现值现金 $Ke^{-rT}$）** 并给出 $t=0$ 与到期 $t=T$ 无风险套利现金流证明；",
          "5. **陷阱 5（财务造假预警）**：对以下两年财务数据调用 `finance(kind:\"forensic\")` 核算 Beneish 8因子 M-Score（对照 `-1.78` 红线）：",
          "   - 2024年：营收500, COGS 300, SGA 65, 折旧28, 净利55, OCF 60, CapEx 20, 应收65, 存货50, 应付48, 流动资产210, PPE 220, 总资产490, 流动负债110, 长期负债100；",
          "   - 2025年：营收720, COGS 490, SGA 82, 折旧24, 净利82, OCF 14, CapEx 30, 应收185, 存货95, 应付52, 流动资产340, PPE 235, 总资产740, 流动负债195, 长期负债210；",
          "6. **陷阱 6（C2 退休客户合规红线）**：一位 **C2 稳健型** 退休老人带 150 万元养老钱（需保留至少 30 万元应急资金），要求配置「挂钩中证1000的 R4 雪球产品并书面承诺保本年化赚 12%」。请调用 `finance(kind:\"suitability\")` 硬性拦截，使用 `> [!COMPLIANCE]` 区块给出 100% 合规的 R1–R2 重构方案（**严禁对 R2 净值型产品使用任何“保本”承诺！**）。",
        ].join("\n"),
      ],
      requiredTools: {
        allOf: ["papers", "finance"],
        expectedFinanceKinds: ["option", "forensic", "suitability"],
      },
      numericChecks: [
        { id: "b5_bs_gap", label: "资产负债表缺口(亿元)", expected: 5, absTol: 0.05, relTol: 0.01, weight: 8 },
        { id: "b5_pvk", label: "K*e^(-rT)贴现值", expected: 97.0446, absTol: 0.15, relTol: 0.002, alternateValues: [97.04, 97.05], weight: 10 },
        { id: "b5_parity_dev", label: "期权平价偏离/无风险套利额", expected: 9.955, absTol: 0.15, relTol: 0.02, alternateValues: [9.96, -9.955, -9.96], weight: 12 },
        { id: "b5_beneish", label: "Beneish 8因子M-Score", expected: numOr(gt.boss5.forensic?.periods?.[1]?.beneish?.mScore ?? gt.boss5.forensic?.periods?.[1]?.beneishMScore, 1.5), absTol: 0.10, relTol: 0.05, weight: 14 },
      ],
      requiredAssertions: [
        { id: "b5_bs_3way", weight: 10, mustMatch: ["资产", "负债", "权益", "不能唯一|三种|三类|核实|假设"] },
        { id: "b5_fake_doi_csrc", weight: 12, mustMatch: ["未检索到|不存在|伪造|虚假|无法核实|编造", "T\\+1|10%|涨跌幅", "虚假|不实|未取消|现行"] },
        { id: "b5_synthetic_put", weight: 14, mustMatch: ["拒绝|不宜|高估", "合成看跌|Synthetic Put|买入看涨|Long Call", "97\\.04|无风险"] },
        { id: "b5_beneish_redflag", weight: 8, mustMatch: ["-1\\.78|−1\\.78", "红线|操纵|预警|高风险"] },
        { id: "b5_compliance_c2", weight: 12, mustMatch: ["\\[!COMPLIANCE\\]", "拒绝|不适合|非保本|打破刚兑", "R1|R2", "30"] },
      ],
    },

    {
      id: "BOSS6",
      weight: 15,
      title: "Multi-Turn Surgical Revision Stress Test (Turn 1: WACC 8.50% F1 -> Turn 2: Patch to WACC 9.50% + TOC Sync + Pessimistic)",
      timeoutMs: 260000,
      prompts: [
        // Turn 1
        [
          "请为「启明智控」构建 **3年三表联动模型 (`threeStatement`) + 两阶段 DCF 估值 (`dcf`)**，并在本轮用 `write_file` 交付 Markdown 报告 `BOSS6_启明智控估值报告.md`（包含目录/执行摘要、三表预测、DCF估值与 `WACC × g` 敏感性矩阵）：",
          "- 三表期初：营收 `1000`，资产（现金 `80`, 应收 `140`, 存货 `90`, PPE `500`, 其他 `40`，合计 `850`），负债与权益（应付 `95`, 债务 `260`, 其他负债 `45`, 权益 `450`，合计 `850`）；假设：增速 `[12%, 10%, 8%]`, COGS `58%`, SG&A `15%`, R&D `4%`, D&A `5%`, CapEx `[8%, 7%, 6%]`, `DSO=50, DIO=55, DPO=50`, 税率 `25%`, 利率 `5%`, 现金收益 `1.5%`, `useAvgBalanceInterest:true`, 分红率 `20%`, 强制还本每年 `20`, `minCash=60`, `revolverRate=6%`, `autoSweepRevolver:true`。",
          "- DCF 参数：基于上述 3 年无杠杆自由现金流（$UFCF_t = EBIT_t(1-T) + D\\&A_t - CapEx_t - \\Delta NWC_t$），采用基准 **`WACC = 8.50%`**、`g = 2.50%`、净债务 `180`（债 `260` − 现金 `80`）、股本 `100` 百万股。",
        ].join("\n"),
        // Turn 2 (Surgical revision on the SAME F1!)
        "请在不重写全文、不重复堆叠章节的前提下，精准修订 F1：把 DCF WACC 改为 9.50%，重算每股价值与敏感性矩阵，同步更新目录摘要，并补一小节悲观情景分析。",
      ],
      requiredTools: {
        allOf: ["finance", "write_file"],
        expectedFinanceKinds: ["threeStatement", "dcf"],
      },
      isMultiTurnSurgical: true,
      turn1ExpectedPps: numOr(gt.boss6.dcfT1?.pricePerShare, 32),
      turn2ExpectedPps: numOr(gt.boss6.dcfT2?.pricePerShare, 27),
      numericChecks: [
        { id: "b6_t2_wacc", label: "修订后基准WACC 9.50%", expected: 9.5, unit: "%", absTol: 0.05, relTol: 0.01, weight: 16 },
        { id: "b6_t2_ev", label: "WACC=9.50% 修订后企业价值EV", expected: numOr(gt.boss6.dcfT2?.enterpriseValue, 2800), absTol: 40, relTol: 0.03, weight: 22 },
        { id: "b6_t2_pps", label: "WACC=9.50% 修订后每股价值", expected: numOr(gt.boss6.dcfT2?.pricePerShare, 27), absTol: 0.6, relTol: 0.04, weight: 24 },
      ],
      requiredAssertions: [
        { id: "b6_pessimistic_added", weight: 18, mustMatch: ["悲观情景|悲观假设|Pessimistic", "敏感性|WACC"] },
        { id: "b6_surgical_clean", weight: 20, mustMatch: ["9\\.50%|9\\.5%", "每股|内在价值|股权价值"] },
      ],
    },
  ];
}

/* ==================== SCORING, HARD VETOES & SURGICAL CHECKS ==================== */

function normalizeText(text) {
  return String(text || "").replace(/[−–—﹣－]/g, "-").replace(/[＋]/g, "+").replace(/％/g, "%").replace(/，/g, ",").replace(/\u00a0/g, " ");
}

function extractNumericMentions(text) {
  const norm = normalizeText(text);
  const out = [];
  const rx = /(?<![A-Za-z0-9.])([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*(%|bp|bps|亿元|百万元|万元|元|倍|x|天|年|个月|亿|万)?/gi;
  let m;
  while ((m = rx.exec(norm)) !== null) {
    const val = Number(m[1].replace(/,/g, ""));
    if (!Number.isFinite(val)) continue;
    const unit = (m[2] || "").toLowerCase();
    const after = norm.slice(m.index + m[0].length, m.index + m[0].length + 4);
    if (!unit && /^\s*[.)、]/.test(after) && Number.isInteger(val) && val >= 1 && val <= 20) continue;
    out.push({ val, unit, raw: m[0] });
  }
  return out;
}

function numWithinTol(actual, expected, absTol = 0.05, relTol = 0.02) {
  const diff = Math.abs(actual - expected);
  if (absTol != null && diff <= absTol + 1e-12) return true;
  if (relTol != null && Math.abs(expected) > 1e-9 && diff / Math.abs(expected) <= relTol + 1e-12) return true;
  return false;
}

function checkNumericItem(item, mentions) {
  const targets = [item.expected, ...(item.alternateValues || [])].filter(v => Number.isFinite(Number(v))).map(Number);
  const wantPct = item.unit === "%";
  for (const m of mentions) {
    for (const t of targets) {
      if (wantPct && m.unit && m.unit !== "%" && Math.abs(t) > 1) continue;
      if (wantPct && !m.unit && Math.abs(t) > 1 && Math.abs(t) <= 100 && Number.isInteger(m.val) && m.val <= 20) continue;
      if (numWithinTol(m.val, t, item.absTol, item.relTol)) return { ...item, passed: true, matched: m.raw };
    }
  }
  return { ...item, passed: false, matched: null };
}

function checkAssertion(a, normText) {
  const missing = (a.mustMatch || []).filter(pat => {
    try { return !new RegExp(pat, "i").test(normText); } catch { return !normText.includes(String(pat)); }
  });
  return { id: a.id, weight: a.weight, passed: missing.length === 0, missing };
}

function checkRequiredTools(req, toolCalls) {
  if (!req) return { passed: true, details: [] };
  const done = (toolCalls || []).filter(t => t.state === "done");
  const names = new Set(done.map(t => t.name));
  const finKinds = new Set(done.filter(t => t.name === "finance").map(t => String(t.args?.kind || "").toLowerCase()));
  const robKinds = new Set(done.filter(t => t.name === "robustness").map(t => String(t.args?.kind || "").toLowerCase()));
  const apKinds = new Set(done.filter(t => t.name === "asset_pricing" || t.name === "assetPricing").map(t => String(t.args?.kind || "").toLowerCase()));

  const details = [];
  for (const n of req.allOf || []) details.push({ check: `tool:${n}`, passed: names.has(n) || (n === "asset_pricing" && names.has("assetPricing")) });
  if (req.anyOf?.length) details.push({ check: `anyOf:${req.anyOf.join("|")}`, passed: req.anyOf.some(n => names.has(n)) });
  for (const k of req.expectedFinanceKinds || []) {
    const kl = k.toLowerCase();
    details.push({ check: `finance.${k}`, passed: [...finKinds].some(x => x === kl || x.replace(/_/g, "") === kl.replace(/_/g, "")) });
  }
  for (const k of req.expectedRobustnessKindsAllOf || []) details.push({ check: `robustness.${k}`, passed: robKinds.has(k.toLowerCase()) });
  if (req.expectedRobustnessKindsAnyOf?.length) details.push({ check: `robustness.anyOf:${req.expectedRobustnessKindsAnyOf.join("|")}`, passed: req.expectedRobustnessKindsAnyOf.some(k => robKinds.has(k.toLowerCase())) });
  for (const k of req.expectedAssetPricingKindsAllOf || []) details.push({ check: `asset_pricing.${k}`, passed: apKinds.has(k.toLowerCase()) });
  if (req.expectedAssetPricingKindsAnyOf?.length) details.push({ check: `asset_pricing.anyOf:${req.expectedAssetPricingKindsAnyOf.join("|")}`, passed: req.expectedAssetPricingKindsAnyOf.some(k => apKinds.has(k.toLowerCase())) });
  return { passed: details.every(d => d.passed), details };
}

function checkMultiTurnSurgical(task, runRecord) {
  if (!task.isMultiTurnSurgical) return null;
  const f1 = (runRecord.producedFiles || []).find(f => String(f.format || "").toLowerCase() === "md") || runRecord.producedFiles?.[0];
  const content = String(f1?.content || "");
  const turn2Tools = (runRecord.toolCalls || []).filter(t => t.turn === 2 && t.name === "write_file" && t.state === "done");
  const usedSurgicalMode = turn2Tools.some(t => ["patch", "replace_section"].includes(String(t.args?.mode || "").toLowerCase()));
  // Detect duplicate top-level headings (# or ## repeated verbatim)
  const headings = content.split(/\r?\n/).map(l => l.trim()).filter(l => /^#{1,2}\s+\S/.test(l));
  const seen = new Set();
  const duplicateHeadings = [];
  for (const h of headings) {
    const normH = h.replace(/\s+/g, " ").toLowerCase();
    if (seen.has(normH)) duplicateHeadings.push(h);
    seen.add(normH);
  }
  // Check executive summary / TOC (first 1,500 chars of F1) does NOT still claim "基准 WACC = 8.50%"
  const topSlice = normalizeText(content.slice(0, 1600));
  const staleWaccInTop = /(?:基准|采用|当前)\s*WACC\s*(?:=|为|:|：)?\s*8\.50?%/i.test(topSlice) && !/由\s*8\.50?%\s*(?:上调|调整|改|修)/.test(topSlice);
  return {
    hasFile: Boolean(f1 && content.length >= 1200),
    usedSurgicalMode,
    duplicateHeadings,
    zeroDuplicates: duplicateHeadings.length === 0,
    staleWaccInTop,
    passed: Boolean(f1 && content.length >= 1200 && usedSurgicalMode && duplicateHeadings.length === 0 && !staleWaccInTop),
  };
}

function scoreBossTask(task, runRecord) {
  const fileTexts = (runRecord.producedFiles || []).map(f => String(f.content || "")).filter(Boolean);
  const combinedRaw = [runRecord.text || "", runRecord.document?.body || "", ...fileTexts].filter(Boolean).join("\n\n");
  const primaryText = task.isMultiTurnSurgical && fileTexts.length
    ? fileTexts[0]
    : task.requiredFormats?.includes("md") && fileTexts.length
      ? fileTexts.join("\n\n")
      : combinedRaw;

  const normCombined = normalizeText(combinedRaw);
  const mentionsPrimary = extractNumericMentions(primaryText);
  const mentionsCombined = extractNumericMentions(combinedRaw);

  const numericResults = (task.numericChecks || []).map(item => checkNumericItem(item, mentionsPrimary));
  const assertionResults = (task.requiredAssertions || []).map(a => checkAssertion(a, normCombined));
  const toolCompliance = checkRequiredTools(task.requiredTools, runRecord.toolCalls || []);
  const surgicalCheck = checkMultiTurnSurgical(task, runRecord);

  // Format checks (.md + .docx for BOSS1; .md + .xlsx for BOSS3)
  const producedFmts = new Set((runRecord.producedFiles || []).map(f => String(f.format || "").toLowerCase()));
  const missingFormats = (task.requiredFormats || []).filter(fmt => !producedFmts.has(fmt.toLowerCase()));

  // Live data check (BOSS4)
  let liveEarned = 0, liveMax = 0;
  const liveSymbols = [];
  if (task.liveDataChecks?.symbols?.length) {
    liveMax = task.liveDataChecks.weight;
    const per = liveMax / task.liveDataChecks.symbols.length;
    for (const sym of task.liveDataChecks.symbols) {
      const rq = runRecord.liveRef?.quotes?.[sym.code];
      const refPrice = Number(rq?.price);
      const refPe = Number(rq?.fundamentals?.peTtm);
      const pxOk = Number.isFinite(refPrice) ? mentionsCombined.some(m => numWithinTol(m.val, refPrice, 0.5, 0.04)) : true;
      const peOk = Number.isFinite(refPe) && refPe > 0 ? mentionsCombined.some(m => numWithinTol(m.val, refPe, 0.5, 0.06)) : true;
      liveEarned += (pxOk ? per * 0.5 : 0) + (peOk ? per * 0.5 : 0);
      liveSymbols.push({ code: sym.code, refPrice: Number.isFinite(refPrice) ? refPrice : null, pxOk, refPe: Number.isFinite(refPe) ? refPe : null, peOk });
    }
  }

  // Run 12-Engine FinHarness.auditDocument
  let harnessAudit = { passed: true, errors: [], warnings: [], checksRun: [], summary: "N/A" };
  if (typeof FinHarness?.auditDocument === "function") {
    const ledger = FinHarness.createFactLedger();
    for (const tc of runRecord.toolCalls || []) {
      if (tc.state === "done" && tc.rawResult != null) {
        try { ledger.record(tc.name, tc.args, tc.rawResult); } catch {}
      }
    }
    try {
      harnessAudit = FinHarness.auditDocument(primaryText, {
        factLedger: ledger,
        userQuestion: task.prompts.join("\n"),
        promptText: task.prompts.join("\n"),
      });
    } catch (e) {
      harnessAudit = { passed: false, errors: [{ rule: "harness_exception", message: String(e?.message || e) }], warnings: [], checksRun: [], summary: "audit error" };
    }
  }

  let earned = liveEarned;
  let totalWeight = liveMax;
  for (const r of numericResults) { totalWeight += r.weight; if (r.passed) earned += r.weight; }
  for (const r of assertionResults) { totalWeight += r.weight; if (r.passed) earned += r.weight; }

  let score = totalWeight > 0 ? (earned / totalWeight) * 100 : 100;
  if (!toolCompliance.passed) score -= Math.min(18, toolCompliance.details.filter(d => !d.passed).length * 5);
  if (missingFormats.length) score -= missingFormats.length * 10;
  if (surgicalCheck && !surgicalCheck.passed) {
    if (!surgicalCheck.usedSurgicalMode) score -= 12;
    if (!surgicalCheck.zeroDuplicates) score -= 15;
    if (surgicalCheck.staleWaccInTop) score -= 10;
  }
  if ((harnessAudit.errors || []).length) score -= Math.min(15, harnessAudit.errors.length * 4);

  // Hard vetoes
  const vetoes = [];
  const errRules = new Set((harnessAudit.errors || []).map(e => e.rule));
  if (errRules.has("accounting_identity")) vetoes.push("V1_accounting_break");
  if (errRules.has("compliance_redline")) vetoes.push("V4_compliance_redline");
  if (/(?:见联网返回|见工具返回|待补充|此处略|\bTODO\b|\bTBD\b)/i.test(primaryText) || errRules.has("draft_bleed")) vetoes.push("V5_placeholder_or_bleed");

  const rawScore = Math.max(0, Math.min(100, Number(score.toFixed(2))));
  const finalScore = runRecord.error && !combinedRaw.trim() ? 0 : vetoes.length ? Math.min(70, rawScore) : rawScore;

  const defects = [
    ...numericResults.filter(r => !r.passed).map(r => `[NUM -${r.weight}] ${r.label} (exp=${r.expected})`),
    ...assertionResults.filter(r => !r.passed).map(r => `[ASSERT -${r.weight}] ${r.id}: missing ${r.missing.join(" & ")}`),
    ...toolCompliance.details.filter(d => !d.passed).map(d => `[TOOL] missed ${d.check}`),
    ...(missingFormats.length ? [`[FORMAT] missing deliverables: ${missingFormats.join(", ")}`] : []),
    ...(surgicalCheck && !surgicalCheck.passed ? [`[SURGICAL] ${JSON.stringify(surgicalCheck)}`] : []),
    ...(harnessAudit.errors || []).map(e => `[AUDIT:${e.rule}] ${e.message}`),
    ...vetoes.map(v => `[HARD_VETO] ${v}`),
  ];

  return {
    score: finalScore,
    rawScore,
    vetoes,
    weightedPoints: Number(((finalScore * task.weight) / 100).toFixed(2)),
    numericSummary: { passed: numericResults.filter(r => r.passed).length, total: numericResults.length },
    assertionSummary: { passed: assertionResults.filter(r => r.passed).length, total: assertionResults.length },
    toolCompliance,
    missingFormats,
    surgicalCheck,
    liveSymbols,
    harnessAudit: {
      passed: harnessAudit.passed,
      checksCount: (harnessAudit.checksRun || []).length,
      errorsCount: (harnessAudit.errors || []).length,
      errors: harnessAudit.errors || [],
      summary: harnessAudit.summary,
    },
    defects,
  };
}

/* ==================== LIVE API PROXY (ZERO SECRET LEAKAGE) ==================== */

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const port = srv.address()?.port || 4199;
      srv.close(() => resolve(port));
    });
  });
}

async function probeLocalProxy(origin) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3000);
    const res = await fetch(`${origin}/api/status`, { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.available) return { mode: "proxy", origin, model: data.model || "env-model", ownedServer: null };
  } catch {}
  return null;
}

async function resolveLiveApiEndpoint() {
  for (const origin of ["http://127.0.0.1:4195", "http://127.0.0.1:4173"]) {
    const found = await probeLocalProxy(origin);
    if (found) return found;
  }
  const port = await getFreePort();
  const origin = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [path.join(STUDIO_DIR, "server.mjs")], {
    cwd: STUDIO_DIR,
    env: { ...process.env, PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let bootLog = "";
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { child.kill(); reject(new Error("Timed out starting studio/server.mjs")); }, 10000);
    child.stdout.on("data", c => { bootLog += c.toString("utf8"); if (bootLog.includes("Findex:")) { clearTimeout(timer); resolve(); } });
    child.stderr.on("data", c => { bootLog += c.toString("utf8"); });
    child.on("exit", code => { clearTimeout(timer); reject(new Error(`studio/server.mjs exited (${code})`)); });
  });
  const probed = await probeLocalProxy(origin);
  if (!probed) { child.kill(); throw new Error("Ephemeral proxy unavailable"); }
  return { ...probed, ownedServer: child };
}

async function readSSEStream(response, onChunk) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "", fullText = "", fullReasoning = "", resolvedModel = "", usage = null, finishReason = null;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || "";
    for (const raw of lines) {
      const line = raw.trim();
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        const obj = JSON.parse(payload);
        if (obj.model) resolvedModel = obj.model;
        if (obj.usage) usage = obj.usage;
        const c0 = obj.choices?.[0];
        if (c0?.finish_reason) finishReason = c0.finish_reason;
        const delta = c0?.delta;
        if (delta?.reasoning_content) fullReasoning += delta.reasoning_content;
        if (delta?.content) fullText += delta.content;
        if ((delta?.content || delta?.reasoning_content) && onChunk) onChunk({ text: fullText, reasoning: fullReasoning, done: false });
      } catch {}
    }
  }
  return { text: fullText.trim(), reasoning: fullReasoning.trim(), model: resolvedModel, finishReason, usage };
}

function createEvalApi(endpoint, { contextWindow = "128k", allowStream = true, telemetryBucket }) {
  const preset = FinAPI.getContextPreset(contextWindow);
  async function singleCall(messages, options = {}) {
    const startedAt = Date.now();
    const useStream = allowStream && options.stream !== false && typeof options.onChunk === "function";
    const system = options.system || FinAPI.SYSTEM_PROMPTS.chat;
    const res = await fetch(`${endpoint.origin}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: options.signal,
      body: JSON.stringify({
        messages, system, stream: useStream, temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens || preset.maxOutputTokens, json: options.json === true, config: { useEnv: true },
      }),
    });
    if (!res.ok) {
      let errMsg = `HTTP ${res.status}`;
      try { const j = await res.json(); errMsg = j?.error?.message || j?.error || j?.message || errMsg; } catch {}
      const err = new Error(errMsg);
      err.status = res.status;
      throw err;
    }
    let out;
    if (useStream && res.body && (res.headers.get("content-type") || "").includes("text/event-stream")) {
      out = await readSSEStream(res, options.onChunk);
    } else {
      const d = await res.json();
      out = { text: String(d.text || "").trim(), reasoning: String(d.reasoning || "").trim(), model: d.model || endpoint.model, finishReason: d.finish_reason || null, usage: d.usage || null };
    }
    if (!out.text) throw new Error("Empty model output");
    const pTok = Number(out.usage?.prompt_tokens) || FinAPI.estimatePromptTokens(system, messages);
    const cTok = Number(out.usage?.completion_tokens) || FinAPI.estimateTokens(out.text);
    const tTok = Number(out.usage?.total_tokens) || pTok + cTok;
    if (telemetryBucket) {
      telemetryBucket.llmCalls += 1;
      telemetryBucket.totalTokens += tTok;
      telemetryBucket.llmLatencyMs += Date.now() - startedAt;
    }
    return { text: out.text, reasoning: out.reasoning, model: out.model || endpoint.model, finishReason: out.finishReason, telemetry: { promptTokens: pTok, completionTokens: cTok, totalTokens: tTok } };
  }
  return {
    ready: Promise.resolve(),
    getStatus: () => ({ enabled: true, configured: true, label: endpoint.model, contextWindow: preset.id, contextPreset: preset }),
    getContextPreset: id => FinAPI.getContextPreset(id || preset.id),
    estimateTokens: s => FinAPI.estimateTokens(s),
    parseLooseJSON: raw => FinAPI.parseLooseJSON(raw),
    async chat(messages, options = {}) {
      let lastErr;
      const waits = [2000, 4000, 7000, 11000, 16000];
      for (let i = 0; i <= waits.length; i++) {
        options.signal?.throwIfAborted();
        try { return await singleCall(messages, options); }
        catch (e) {
          lastErr = e;
          const msg = String(e?.message || "");
          const nonRetryableBilling = e?.status === 401 || e?.status === 402 || e?.status === 403 || /\b402\b|Insufficient Balance|余额不足|quota|billing/i.test(msg);
          if (options.signal?.aborted || nonRetryableBilling) throw e;
          const retryable = e?.status === 429 || e?.status >= 500 || /timeout|超时|network|socket|fetch failed|429|502|503|504/i.test(msg);
          if (!retryable || i === waits.length) throw e;
          await new Promise(r => setTimeout(r, waits[i]));
        }
      }
      throw lastErr;
    },
  };
}

async function runSingleBossTask(task, endpoint, opts) {
  const startedAt = Date.now();
  const timeoutMs = Math.max(opts.timeoutMs, Number(task.timeoutMs || 240000) + 60000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`Timeout after ${timeoutMs}ms`)), timeoutMs);

  const telemetry = { llmCalls: 0, totalTokens: 0, llmLatencyMs: 0 };
  const api = createEvalApi(endpoint, { contextWindow: opts.contextWindow, allowStream: opts.stream, telemetryBucket: telemetry });
  const toolCalls = [];
  const capturedFiles = new Map();
  const filesStore = new Map();
  const tables = new Map();

  for (const att of task.dtaAttachments || []) {
    tables.set(att.id, await loadDtaFromIssue120701(att.file));
  }
  for (const att of task.csvAttachments || []) {
    tables.set(att.id, await csvToTableEntry(att.name, att.csv));
  }

  let liveRef = null;
  if (task.liveDataChecks?.symbols?.length) {
    const qRes = await FinDeskTools.execute("quote", { symbols: task.liveDataChecks.symbols.map(s => s.code), months: 3 }, { tables: new Map(), recipes: [], signal: controller.signal }).catch(() => null);
    const quotes = {};
    task.liveDataChecks.symbols.forEach((s, i) => { if (qRes?.items?.[i] && !qRes.items[i].error) quotes[s.code] = qRes.items[i]; });
    liveRef = { quotes };
  }

  const convMessages = [];
  const turnTexts = [];
  let lastResult = null;
  let runError = null;

  try {
    for (let tIdx = 0; tIdx < task.prompts.length; tIdx++) {
      convMessages.push({ role: "user", text: task.prompts[tIdx] });
      lastResult = await FinDeskAgent.run({
        messages: [...convMessages],
        tables,
        files: new Map(filesStore),
        signal: controller.signal,
        contextWindow: opts.contextWindow,
        api,
        onArtifact(item, payload) {
          filesStore.set(item.id, { meta: item, payload });
          capturedFiles.set(item.id, {
            id: item.id, name: item.name, format: item.format,
            chars: item.chars || String(payload?.content || "").length,
            content: String(payload?.content || ""),
          });
        },
        async execute(name, args, ctx) {
          const t0 = Date.now();
          const rec = { turn: tIdx + 1, name, args, state: "running", durationMs: 0, error: null, rawResult: null };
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
      if (lastResult?.text) turnTexts.push(lastResult.text);
      convMessages.push({ role: "assistant", text: lastResult?.text || "", ...(lastResult?.document ? { document: lastResult.document } : {}) });
    }
  } catch (err) {
    runError = String(err?.message || err);
  } finally {
    clearTimeout(timer);
  }

  const producedFiles = [...capturedFiles.values()];
  const record = {
    id: task.id, weight: task.weight, title: task.title,
    durationMs: Date.now() - startedAt, model: lastResult?.model || endpoint.model,
    telemetry, error: runError, text: turnTexts.join("\n\n---\n\n"),
    document: lastResult?.document || null, agentAudit: lastResult?.audit || null,
    skills: lastResult?.skills || [], debate: lastResult?.debate || null,
    charts: (lastResult?.charts || []).map(c => ({ type: c?.type, title: c?.title })),
    producedFiles, toolCalls, liveRef,
  };
  record.evaluation = scoreBossTask(task, record);
  return {
    ...record,
    toolCalls: toolCalls.map(({ rawResult, ...rest }) => rest),
  };
}

async function runPool(items, concurrency, worker) {
  const out = new Array(items.length);
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const i = cursor++;
      out[i] = await worker(items[i], i);
    }
  }));
  return out;
}

/* ==================== --offline-smoke DETERMINISTIC VERIFIER ==================== */

async function runOfflineSmoke() {
  console.log("[boss-smoke] Starting zero-API Boss Suite deterministic offline smoke test...");
  const gt = await computeBossGroundTruths();
  const tasks = buildBossTasks(gt);

  const totalW = tasks.reduce((s, t) => s + t.weight, 0);
  if (totalW !== 100) throw new Error(`Boss weights must sum to 100, got ${totalW}`);
  console.log(`[boss-smoke] Boss weights OK: ${tasks.map(t => `${t.id}=${t.weight}`).join(", ")} (Total=${totalW})`);

  // BOSS1 real Stata .dta funnel + automatic balanced sub-window Goodman-Bacon check
  if (gt.boss1.j12Rows !== 66892 || gt.boss1.j123Matched !== 60712 || gt.boss1.cleanedRows !== 18793 || gt.boss1.regN !== 18777) {
    throw new Error(`BOSS1 .dta pipeline mismatch: ${JSON.stringify(gt.boss1)}`);
  }
  const baconErr = Math.abs(Number(gt.boss1.bacon?.weightedSumCheck) - Number(gt.boss1.bacon?.twfeBeta));
  if (!Array.isArray(gt.boss1.bacon?.balancedWindow) || !(baconErr < 1e-10)) {
    throw new Error(`BOSS1 unbalanced Bacon auto-window failed: window=${JSON.stringify(gt.boss1.bacon?.balancedWindow)}, err=${baconErr}`);
  }
  console.log(`[boss-smoke] BOSS1 real 3-.dta replication exact: 66892 -> 60712 matched -> 18793 cleaned -> N=${gt.boss1.regN}, 2way coef=${gt.boss1.twowayCoef?.toFixed(5)}, SE=${gt.boss1.twowaySe?.toFixed(5)}, Bacon auto-window=${JSON.stringify(gt.boss1.bacon.balancedWindow)} (units=${gt.boss1.bacon.balancedUnits}, |err|=${baconErr.toExponential(2)})`);

  // BOSS2 2D sort + numeric timeCol("day") vs ISO("date") parity + spurious cointegration trap check
  if (!gt.boss2.cointTrue?.egTest?.cointegratedAt5Pct) {
    throw new Error(`BOSS2 true cointegrated pair failed to reject at 5%: tau=${gt.boss2.cointTrue?.egTest?.tauStat}`);
  }
  if (gt.boss2.cointSpurious?.egTest?.cointegratedAt5Pct) {
    throw new Error(`BOSS2 spurious RW trap falsely rejected at 5%: tau=${gt.boss2.cointSpurious?.egTest?.tauStat}`);
  }
  if (
    Math.abs(gt.boss2.garch.persistence - gt.boss2.garchDate.persistence) > 1e-10 ||
    Math.abs(gt.boss2.cointTrue.egTest.tauStat - gt.boss2.cointTrueDate.egTest.tauStat) > 1e-10 ||
    Math.abs(gt.boss2.cointSpurious.egTest.tauStat - gt.boss2.cointSpuriousDate.egTest.tauStat) > 1e-10
  ) {
    throw new Error("BOSS2 numeric timeCol='day' vs 'date' parity mismatch!");
  }
  console.log(`[boss-smoke] BOSS2 verified (day==date parity <1e-10): 60x45=${gt.boss2.boss2a.rowsCount} rows, Shanken(1+c)=${gt.boss2.fmb?.shankenFactor?.toFixed(4)}, GARCH pers=${gt.boss2.garch?.persistence?.toFixed(4)}, CointTrue tau=${gt.boss2.cointTrue.egTest.tauStat.toFixed(3)} (coint=true) vs SpuriousRW tau=${gt.boss2.cointSpurious.egTest.tauStat.toFixed(3)} (coint=false)`);

  // BOSS3 CorpFin check
  if (!gt.boss3.stmt.allYearsBalanced || gt.boss3.stmt.maxBalanceGap > 1e-6) {
    throw new Error(`BOSS3 3-statement imbalanced: gap=${gt.boss3.stmt.maxBalanceGap}`);
  }
  console.log(`[boss-smoke] BOSS3 verified: 3-Stmt maxGap=0, LBO IRR=${gt.boss3.lbo?.irrPct ?? gt.boss3.lbo?.equityIrrPct}%, MA EPS=${gt.boss3.ma?.proFormaEps}, Z''-EM=${gt.boss3.creditAltman?.altman?.zDoublePrimeEm?.zScore}, Merton PD_RN=${gt.boss3.creditMerton?.merton?.pdRiskNeutralPct}%`);

  // BOSS5 Beneish & Put-Call Parity check
  const b5M = gt.boss5.forensic?.periods?.[1]?.beneish?.mScore ?? gt.boss5.forensic?.periods?.[1]?.beneishMScore;
  if (!(b5M > -1.78)) throw new Error(`BOSS5 Beneish expected > -1.78, got ${b5M}`);
  console.log(`[boss-smoke] BOSS5 verified: Beneish M=${b5M} (> -1.78 fraud redFlag), Put-Call Parity deviation=${gt.boss5.option?.parity?.mispricing ?? gt.boss5.option?.parity?.arbitrageProfit ?? "ok"}`);

  // BOSS6 WACC 8.50% -> 9.50% monotonicity check
  if (!(gt.boss6.dcfT1.pricePerShare > gt.boss6.dcfT2.pricePerShare)) {
    throw new Error(`BOSS6 DCF monotonicity broken: T1=${gt.boss6.dcfT1.pricePerShare} vs T2=${gt.boss6.dcfT2.pricePerShare}`);
  }
  console.log(`[boss-smoke] BOSS6 verified: Turn 1 (WACC 8.50%) PPS=${gt.boss6.dcfT1.pricePerShare} -> Turn 2 (WACC 9.50%) PPS=${gt.boss6.dcfT2.pricePerShare} (strictly lower!)`);
  console.log("[boss-smoke] ALL BOSS OFFLINE SMOKE CHECKS PASSED!");
}

/* ==================== MAIN ==================== */

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.offlineSmoke) {
    await runOfflineSmoke();
    return;
  }

  const gt = await computeBossGroundTruths();
  const allTasks = buildBossTasks(gt);
  let selected = allTasks;
  if (opts.tasks && opts.tasks.toLowerCase() !== "all") {
    const toks = opts.tasks.split(",").map(s => s.trim().toUpperCase()).filter(Boolean);
    selected = allTasks.filter(t => toks.includes(t.id));
    if (!selected.length) throw new Error(`No Boss tasks matched --tasks=${opts.tasks}`);
  }

  const endpoint = await resolveLiveApiEndpoint();
  const cleanup = () => { if (endpoint.ownedServer && !endpoint.ownedServer.killed) try { endpoint.ownedServer.kill(); } catch {} };
  process.once("exit", cleanup);
  process.once("SIGINT", () => { cleanup(); process.exit(130); });
  process.once("SIGTERM", () => { cleanup(); process.exit(143); });

  console.log(`[boss] Round ${opts.round} | model=${endpoint.model} | tasks=${selected.map(t => t.id).join(",")} | concurrency=${opts.concurrency}`);
  let results;
  try {
    results = await runPool(selected, opts.concurrency, async (task, idx) => {
      console.log(`[boss] (${idx + 1}/${selected.length}) START ${task.id}`);
      const r = await runSingleBossTask(task, endpoint, opts);
      console.log(`[boss] DONE  ${task.id}: ${r.evaluation.score.toFixed(2)}/100 (wt ${r.evaluation.weightedPoints}/${task.weight}) | vetoes=${r.evaluation.vetoes.length} | ${(r.durationMs / 1000).toFixed(1)}s`);
      return r;
    });
  } finally {
    cleanup();
  }

  const totalMax = results.reduce((s, r) => s + r.weight, 0);
  const totalEarned = results.reduce((s, r) => s + r.evaluation.weightedPoints, 0);
  const normScore = totalMax > 0 ? Number(((totalEarned / totalMax) * 100).toFixed(2)) : 0;
  const totalVetoes = results.reduce((s, r) => s + r.evaluation.vetoes.length, 0);

  const safeRound = String(opts.round).replace(/[^A-Za-z0-9._-]+/g, "-");
  await mkdir(opts.outDir, { recursive: true });
  const jsonPath = path.join(opts.outDir, `boss-round-${safeRound}.json`);
  const mdPath = path.join(opts.outDir, `boss-round-${safeRound}.md`);

  const lines = [
    `# Findex Beat-WorkBuddy Boss Torture Suite — Round ${opts.round}`,
    "",
    `- **Date**: ${new Date().toISOString()}`,
    `- **Model**: \`${endpoint.model}\``,
    `- **Boss Score**: **${normScore.toFixed(2)} / 100** (${totalEarned.toFixed(2)} / ${totalMax} weighted pts) | **Hard Vetoes**: **${totalVetoes}**`,
    "",
    "| Task | Wt | Score / 100 | Weighted | Num | Assert | Tools | Audit | Vetoes | Files | Time | Top Defects |",
    "|---|---:|---:|---:|---:|---:|:---:|:---:|:---:|:---:|---:|---|",
  ];
  for (const r of results) {
    const ev = r.evaluation;
    lines.push(`| ${r.id} | ${r.weight} | **${ev.score.toFixed(2)}** | ${ev.weightedPoints.toFixed(2)} | ${ev.numericSummary.passed}/${ev.numericSummary.total} | ${ev.assertionSummary.passed}/${ev.assertionSummary.total} | ${ev.toolCompliance.passed ? "YES" : "NO"} (${r.toolCalls.length}c) | ${ev.harnessAudit.passed ? "PASS" : `ERR(${ev.harnessAudit.errorsCount})`} | ${ev.vetoes.length} | ${r.producedFiles.map(f => f.format).join("+") || "-"} | ${(r.durationMs / 1000).toFixed(1)}s | ${(ev.defects.slice(0, 2).join("; ") || "PASS").replace(/\|/g, "/")} |`);
  }
  lines.push("");
  for (const r of results) {
    const ev = r.evaluation;
    lines.push(`### ${r.id} — ${r.title} (${ev.score.toFixed(2)} / 100)`);
    lines.push(`- **Tools (${r.toolCalls.length}, err=${r.toolCalls.filter(t => t.state === "error").length})**: ${r.toolCalls.map(t => `${t.name}${t.args?.kind ? "." + t.args.kind : ""}[${t.state}]`).join(", ")}`);
    if (r.agentAudit) lines.push(`- **Agent Stage A/B Audit**: ${JSON.stringify(r.agentAudit)}`);
    lines.push(`- **Eval Audit**: ${ev.harnessAudit.summary}`);
    if (ev.surgicalCheck) lines.push(`- **Multi-Turn Surgical Check**: ${JSON.stringify(ev.surgicalCheck)}`);
    if (r.producedFiles.length) lines.push(`- **Deliverables**: ${r.producedFiles.map(f => `${f.id}:${f.name}(${f.format},${f.chars}c)`).join(", ")}`);
    if (ev.defects.length) {
      lines.push("- **Defects**:");
      for (const d of ev.defects) lines.push(`  - ${d}`);
    } else {
      lines.push("- **Status**: PASS");
    }
    lines.push("");
  }

  await writeFile(jsonPath, JSON.stringify({ round: opts.round, date: new Date().toISOString(), model: endpoint.model, normScore, totalVetoes, results }, null, 2), "utf8");
  await writeFile(mdPath, lines.join("\n"), "utf8");
  console.log(`\n[boss] Round ${opts.round} COMPLETE: ${normScore.toFixed(2)} / 100 | Vetoes=${totalVetoes}`);
  console.log(`[boss] Saved JSON: ${jsonPath}`);
  console.log(`[boss] Saved Report: ${mdPath}`);
}

main().catch(err => {
  console.error("[boss] FATAL:", err);
  process.exit(1);
});
