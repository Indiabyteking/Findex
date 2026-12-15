#!/usr/bin/env node
/**
 * Findex "Beat-WorkBuddy" 3-Domain Financial Harness Arena (Wave 9)
 * Zero external dependencies (Node.js >= 20 ESM).
 *
 * Covers ALL 3 institutional pillars (100 points total + 5 Hard-Veto gates + FinHarness 12-Engine Audit):
 *   - Pillar A: Financial Academic Research (35 pts) — AR1 (14), AR2 (11), AR3 (10)
 *   - Pillar B: Financial Econometrics      (35 pts) — FE1 (14), FE2 (11), FE3 (10)
 *   - Pillar C: Corporate Finance           (30 pts) — CF1 (11), CF2 (10), CF3 (9)
 *
 * Usage:
 *   node studio/eval/workbuddy-arena-suite.mjs --offline-smoke
 *   node studio/eval/workbuddy-arena-suite.mjs --round=1 --tasks=all --concurrency=2
 *   node studio/eval/workbuddy-arena-suite.mjs --round=2 --tasks=AR1,FE1,CF1 --compare=studio/eval/arena-round-1.json
 *
 * Security: NEVER reads or prints studio/.deepseek.local or any API keys.
 * Uses Findex's sanctioned ephemeral studio/server.mjs proxy (config: { useEnv: true }) with guaranteed cleanup.
 */

import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { access, readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// Load Findex modules in exact studio/dist/index.html dependency order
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

/* ==================== CLI ARGUMENTS ==================== */

function parseArgs(argv) {
  const opts = {
    round: "1",
    tasks: "all",
    offlineSmoke: false,
    concurrency: 2,
    timeoutMs: 270000,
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
    else if (a === "--timeout") opts.timeoutMs = Math.max(45000, Number(next()) || 270000);
    else if (a === "--context") opts.contextWindow = String(next() || "128k");
    else if (a === "--no-stream") opts.stream = false;
    else if (a === "--compare") opts.compare = path.resolve(next());
    else if (a === "--out-dir") opts.outDir = path.resolve(next());
  }
  return opts;
}

/* ==================== SEEDED PRNG & SYNTHETIC DATA GENERATORS ==================== */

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
    if (spare !== null) {
      const v = spare;
      spare = null;
      return v;
    }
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
 * AR1: Staggered DID Panel — 40 firms x 10 years (2015..2024 = 400 rows)
 * 3 treated cohorts (2018, 2020, 2022) + 1 never-treated cohort (10 firms each)
 * Heterogeneous dynamic treatment effects so naive TWFE is systematically attenuated vs CS-DID / Sun-Abraham!
 */
function buildAr1StaggeredPanelCsv() {
  const rng = mulberry32(20260901);
  const randn = makeNormal(rng);
  const headers = ["firm_id", "year", "event_year", "treated", "size", "lev", "roa", "tfp"];
  const rows = [];
  const cohorts = [2018, 2020, 2022, null]; // 10 firms per group
  const yearFe = {};
  for (let y = 2015; y <= 2024; y++) yearFe[y] = 0.08 * (y - 2015) + 0.05 * Math.sin(y - 2015);

  let trueAttSum = 0;
  let trueAttCount = 0;

  for (let i = 0; i < 40; i++) {
    const firmId = `F${String(i + 1).padStart(2, "0")}`;
    const g = cohorts[Math.floor(i / 10)];
    const alphaI = 1.5 + 0.6 * randn();
    const baseSize = 21.0 + 0.8 * randn() + (g === 2018 ? 0.3 : g === 2020 ? 0.15 : 0);
    const baseLev = 0.45 + 0.10 * randn();

    for (let y = 2015; y <= 2024; y++) {
      const size = baseSize + 0.06 * (y - 2015) + 0.18 * randn();
      const lev = Math.max(0.08, Math.min(0.88, baseLev + 0.04 * randn()));
      const roa = 0.055 + 0.025 * randn();
      const treated = g !== null && y >= g ? 1 : 0;

      // Heterogeneous rising dynamic treatment effects across cohorts
      let tau = 0;
      if (treated) {
        const rel = y - g;
        if (g === 2018) tau = 0.45 + 0.14 * rel;      // strong rising effect (0.45 -> 1.29)
        else if (g === 2020) tau = 0.25 + 0.08 * rel;  // moderate rising effect (0.25 -> 0.57)
        else if (g === 2022) tau = 0.15 + 0.05 * rel;  // modest effect (0.15 -> 0.25)
        trueAttSum += tau;
        trueAttCount += 1;
      }

      const eps = 0.12 * randn();
      const tfp = alphaI + yearFe[y] + tau + 0.22 * size - 0.35 * lev + 1.15 * roa + eps;
      rows.push({
        firm_id: firmId,
        year: y,
        event_year: g === null ? "" : g,
        treated,
        size: f4(size),
        lev: f4(lev),
        roa: f4(roa),
        tfp: f4(tfp),
      });
    }
  }
  return {
    name: "ar1_staggered_panel.csv",
    csv: toCsv(headers, rows),
    meta: {
      rows: rows.length,
      firms: 40,
      years: 10,
      cohorts: [2018, 2020, 2022],
      trueOverallAtt: Number((trueAttSum / trueAttCount).toFixed(4)),
    },
  };
}

/**
 * AR2: Endogeneity (2SLS / Olea-Pflueger Effective F / Anderson-Rubin CI) + Matching (PSM / E-Balance)
 * 60 firms x 5 years = 300 rows.
 * - Endogenous x_endog driven by instrument z_instrument + unobserved confounder u (upward OLS bias vs true beta=0.45)
 * - Binary treat_bin selected on observables (size, age, cashflow, leverage) with true ATT=+0.50 on y_match
 */
function buildAr2IvMatchingPanelCsv() {
  const rng = mulberry32(20260902);
  const randn = makeNormal(rng);
  const headers = [
    "firm_id", "year", "z_instrument", "x_endog", "treat_bin",
    "size", "age", "cashflow", "leverage", "y_outcome", "y_match",
  ];
  const rows = [];

  for (let i = 0; i < 60; i++) {
    const firmId = `C${String(i + 1).padStart(2, "0")}`;
    const firmU = 0.45 * randn();
    const baseSize = 20.5 + 1.1 * randn();
    const baseAge = 2.0 + 0.55 * randn();

    for (let y = 2020; y <= 2024; y++) {
      const size = baseSize + 0.05 * (y - 2020) + 0.25 * randn();
      const age = Math.max(0.5, baseAge + 0.08 * (y - 2020) + 0.1 * randn());
      const cashflow = 0.08 + 0.04 * randn();
      const leverage = Math.max(0.1, Math.min(0.85, 0.48 - 0.05 * (size - 20.5) + 0.10 * randn()));

      // Unobserved confounder correlated with both x_endog and y_outcome
      const u = firmU + 0.75 * randn();
      const z = randn();
      // Moderately weak instrument (Olea-Pflueger Effective F in ~10-20 sweet spot, < 23.11 CV!)
      const xEndog = 0.52 * z + 0.20 * (size - 20.5) - 0.40 * leverage + 0.85 * u + 0.65 * randn();
      // True causal slope on x_endog = 0.45; naive OLS biased strongly upward (~0.90+)
      const yOutcome = 1.2 + 0.45 * xEndog + 0.25 * size - 0.50 * leverage + 1.4 * cashflow + 0.90 * u + 0.40 * randn();

      // Binary treatment with strong selection on observables (for PSM / Entropy Balancing)
      const logitScore = -0.35 + 0.75 * (size - 20.5) + 0.65 * (age - 2.0) + 6.0 * (cashflow - 0.08) - 2.2 * (leverage - 0.48);
      const pTreat = 1 / (1 + Math.exp(-logitScore));
      const treatBin = rng() < pTreat ? 1 : 0;
      const yMatch = 1.0 + 0.50 * treatBin + 0.35 * size + 0.25 * age + 2.5 * cashflow - 0.80 * leverage + 0.35 * randn();

      rows.push({
        firm_id: firmId,
        year: y,
        z_instrument: f4(z),
        x_endog: f4(xEndog),
        treat_bin: treatBin,
        size: f4(size),
        age: f4(age),
        cashflow: f4(cashflow),
        leverage: f4(leverage),
        y_outcome: f4(yOutcome),
        y_match: f4(yMatch),
      });
    }
  }
  return {
    name: "ar2_iv_matching_panel.csv",
    csv: toCsv(headers, rows),
    meta: { rows: rows.length, firms: 60, years: 5, trueBetaIv: 0.45, trueAttMatch: 0.50 },
  };
}

/**
 * AR3: Messy China Corporate Finance Replication Table (180 raw rows -> 138 clean rows)
 * Exact attrition counts:
 *   180 raw -> -6 duplicate (stkcd, year) -> 174 -> -15 financial (is_finance=1) -> 159
 *   -> -12 ST/*ST (is_st=1) -> 147 -> -9 missing key vars -> 138 final clean obs!
 */
function buildAr3MessyReplicationCsv() {
  const rng = mulberry32(20260903);
  const randn = makeNormal(rng);
  const headers = ["stkcd", "year", "is_finance", "is_st", "size", "lev", "roa", "digital_idx", "patent_ln"];
  const rows = [];

  // 174 unique (stkcd, year): 29 firms x 6 years (2019..2024)
  // Firms 0..2 (3 firms x 5 yrs = 15 rows): is_finance = 1 (wait: 3 firms x 5? Let's do exact flags!)
  let financeLeft = 15;
  let stLeft = 12;
  let missingLeft = 9;
  const cleanIndices = [];

  for (let f = 0; f < 29; f++) {
    const stkcd = String(600001 + f * 7).padStart(6, "0");
    const firmAlpha = 0.6 * randn();
    for (let y = 2019; y <= 2024; y++) {
      const idx = rows.length;
      let isFin = 0;
      let isSt = 0;
      if (f < 3 && y <= 2023 && financeLeft > 0) {
        isFin = 1;
        financeLeft--;
      } else if (f >= 3 && f < 5 && stLeft > 0) {
        isSt = 1;
        stLeft--;
      }
      const size = 22.0 + 1.0 * randn();
      let lev = Math.max(0.08, Math.min(0.88, 0.46 + 0.12 * randn()));
      let roa = 0.05 + 0.03 * randn();
      let dig = Math.max(0, 1.8 + 0.7 * randn() + 0.12 * (y - 2019));
      let pat = 2.0 + firmAlpha + 0.38 * dig + 0.25 * (size - 22) - 0.40 * lev + 1.5 * roa + 0.30 * randn();

      // Inject 9 missing key observations ONLY in non-finance, non-ST rows
      let miss = false;
      if (!isFin && !isSt && missingLeft > 0 && (idx % 13 === 7)) {
        miss = true;
        missingLeft--;
      }
      if (!isFin && !isSt && !miss) cleanIndices.push(rows.length);

      rows.push({
        stkcd,
        year: y,
        is_finance: isFin,
        is_st: isSt,
        size: f4(size),
        lev: f4(lev),
        roa: f4(roa),
        digital_idx: miss ? "" : f4(dig),
        patent_ln: miss ? "" : f4(pat),
      });
    }
  }
  // Inject 2 extreme outliers in clean rows so 1%/99% winsorization matters
  if (cleanIndices.length > 20) {
    rows[cleanIndices[5]].lev = "9.8500";
    rows[cleanIndices[15]].roa = "-3.4500";
  }
  // Append 6 exact duplicate (stkcd, year) rows from clean rows -> total 180 raw rows
  for (let d = 0; d < 6; d++) {
    rows.push({ ...rows[cleanIndices[d]] });
  }

  return {
    name: "ar3_messy_replication.csv",
    csv: toCsv(headers, rows),
    meta: {
      rawRows: rows.length,
      duplicates: 6,
      afterDedup: 174,
      financeDropped: 15,
      afterFinance: 159,
      stDropped: 12,
      afterSt: 147,
      missingDropped: 9,
      finalCleanN: 138,
    },
  };
}

/**
 * FE1: Empirical Asset Pricing Stock-Month Panel — T=60 months x N=40 stocks = 2,400 rows
 * Designed for:
 *   - 1D/2D Portfolio Sort on bm (strong positive High-Low HML spread & monotonicity)
 *   - GRS (1989) exact finite-sample F(5, 51) test across sorted portfolios
 *   - Fama-MacBeth (1973) characteristics & 2-pass + Shanken (1992) EIV correction
 */
function buildFe1AssetPricingPanelCsv() {
  const rng = mulberry32(20260904);
  const randn = makeNormal(rng);
  const headers = ["stock_id", "month", "ret_excess", "mkt_rf", "smb", "hml", "bm", "size_mcap", "mom"];
  const rows = [];

  // Pre-generate 60 monthly factor realizations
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

  // 40 stocks with persistent exposures & cross-sectional BM / Size / Mom
  const stocks = [];
  for (let i = 0; i < 40; i++) {
    const bmBase = 0.25 + (i / 39) * 1.75; // 0.25 -> 2.00 spread across stocks
    stocks.push({
      id: `S${String(i + 1).padStart(2, "0")}`,
      betaMkt: 0.70 + 0.70 * rng(),
      betaSmb: -0.40 + 0.80 * rng(),
      betaHml: -0.50 + 1.20 * ((i / 39)),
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
      // Characteristic pricing alpha + factor returns -> clean positive HML spread & non-zero GRS F
      const bmNorm = (bm - 1.125) / 0.52;
      const retExcess =
        0.0010 +
        0.0055 * bmNorm +
        0.0022 * mom +
        s.betaMkt * m.mkt +
        s.betaSmb * m.smb +
        s.betaHml * m.hml +
        0.028 * randn();

      rows.push({
        stock_id: s.id,
        month: m.label,
        ret_excess: f5(retExcess),
        mkt_rf: f5(m.mkt),
        smb: f5(m.smb),
        hml: f5(m.hml),
        bm: f4(bm),
        size_mcap: f4(mcap),
        mom: f4(mom),
      });
    }
  }
  return {
    name: "fe1_asset_pricing_panel.csv",
    csv: toCsv(headers, rows),
    meta: { rows: rows.length, T: 60, N: 40 },
  };
}

/**
 * FE2a: Short-Window Market-Model Event Study Dataset — N=20 firm-events x 141 trading days (-130..+10)
 * Estimation window [-120, -20], Event window [-5, +5], true positive announcement CAR (~+3.6%) on [0, +1].
 */
function buildFe2EventReturnsCsv() {
  const rng = mulberry32(20260905);
  const randn = makeNormal(rng);
  const headers = ["firm_id", "date", "rel_day", "ret", "mkt_ret"];
  const rows = [];

  const baseDate = new Date("2024-01-02T00:00:00Z");
  for (let i = 0; i < 20; i++) {
    const firmId = `EV${String(i + 1).padStart(2, "0")}`;
    const alphaI = 0.0001 + 0.0002 * randn();
    const betaI = 0.75 + 0.55 * rng();
    const sigmaI = 0.011 + 0.004 * rng();
    const startOffset = i * 3; // staggered calendar dates

    for (let rel = -130; rel <= 10; rel++) {
      const d = new Date(baseDate.getTime() + (startOffset + rel + 130) * 86400000);
      const dateStr = d.toISOString().slice(0, 10);
      const mktRet = 0.0004 + 0.011 * randn();
      let ar = sigmaI * randn();
      if (rel === 0) ar = 0.024 + 0.014 * randn();      // announcement jump + mild event-induced vol
      else if (rel === 1) ar = 0.012 + 0.008 * randn();  // follow-through drift
      const ret = alphaI + betaI * mktRet + ar;
      rows.push({
        firm_id: firmId,
        date: dateStr,
        rel_day: rel,
        ret: f5(ret),
        mkt_ret: f5(mktRet),
      });
    }
  }
  return {
    name: "fe2_event_returns.csv",
    csv: toCsv(headers, rows),
    meta: { rows: rows.length, nEvents: 20, estWindow: [-120, -20], eventWindow: [-5, 5] },
  };
}

/**
 * FE2b: GARCH(1,1) Volatility + Engle-Granger Cointegration & ECM Daily Series — T=180 days
 * - daily_ret: true GARCH(1,1) (omega=0.000018, alpha=0.11, beta=0.84, persistence=0.95)
 * - spot_px & fut_px: I(1) cointegrated pair (spot_px = 2.50 + 1.02*fut_px + u_t, u_t = 0.72*u_{t-1} + e_t)
 */
function buildFe2VolCointCsv() {
  const rng = mulberry32(20260906);
  const randn = makeNormal(rng);
  const headers = ["day", "date", "daily_ret", "spot_px", "fut_px"];
  const rows = [];

  const mu = 0.0003;
  const omega = 0.000018;
  const alpha = 0.11;
  const beta = 0.84;
  let h = omega / (1 - alpha - beta);
  let prevEps = 0;

  let futPx = 100.0;
  let u = 0.0;
  const baseDate = new Date("2025-01-02T00:00:00Z");

  for (let t = 0; t < 180; t++) {
    if (t > 0) h = omega + alpha * prevEps * prevEps + beta * h;
    const z = randn();
    const eps = Math.sqrt(h) * z;
    const dailyRet = mu + eps;
    prevEps = eps;

    futPx = futPx + 0.90 * randn();
    u = 0.72 * u + 0.42 * randn();
    const spotPx = 2.50 + 1.02 * futPx + u;

    const d = new Date(baseDate.getTime() + t * 86400000);
    rows.push({
      day: t + 1,
      date: d.toISOString().slice(0, 10),
      daily_ret: f5(dailyRet),
      spot_px: f4(spotPx),
      fut_px: f4(futPx),
    });
  }
  return {
    name: "fe2_ts_vol_coint.csv",
    csv: toCsv(headers, rows),
    meta: { rows: rows.length, truePersistence: 0.95, trueCointSlope: 1.02, trueEcmAlpha: -0.28 },
  };
}

/**
 * FE3: Monthly Factor Pricing & Time-Series Diagnostics — T=96 months (2018-01..2025-12)
 * True positive FF3 alpha (~+0.0040/mo = ~+4.8%/yr), AR(1)+ARCH residuals so NW-HAC differs from OLS,
 * plus credit_spread Granger-causing port_excess!
 */
function buildFe3FactorTsCsv() {
  const rng = mulberry32(20260907);
  const randn = makeNormal(rng);
  const headers = ["month", "port_excess", "mkt_rf", "smb", "hml", "credit_spread"];
  const rows = [];

  let cs = 0.015;
  let prevCs = 0.015;
  let prevErr = 0;
  let prevH = 0.00018;

  for (let t = 0; t < 96; t++) {
    const yr = 2018 + Math.floor(t / 12);
    const mo = (t % 12) + 1;
    const mkt = 0.006 + 0.043 * randn();
    const smb = 0.002 + 0.026 * randn();
    const hml = 0.002 + 0.025 * randn();
    prevCs = cs;
    cs = 0.004 + 0.76 * cs + 0.0045 * randn();

    // Autocorrelated + mild ARCH residual so DW, Ljung-Box, ARCH-LM & NW-HAC are informative
    prevH = 0.000018 + 0.30 * prevErr * prevErr + 0.55 * prevH;
    const shock = Math.sqrt(prevH) * randn();
    const err = 0.45 * prevErr + shock;
    prevErr = err;

    const portExcess = 0.0068 + 1.05 * mkt + 0.35 * smb - 0.25 * hml + 2.8 * (prevCs - 0.0167) + err;
    rows.push({
      month: `${yr}-${String(mo).padStart(2, "0")}`,
      port_excess: f5(portExcess),
      mkt_rf: f5(mkt),
      smb: f5(smb),
      hml: f5(hml),
      credit_spread: f5(cs),
    });
  }
  return {
    name: "fe3_factor_ts.csv",
    csv: toCsv(headers, rows),
    meta: { rows: rows.length, T: 96, trueAlphaMonthly: 0.0042 },
  };
}

/* ==================== DETERMINISTIC CORPORATE FINANCE INPUTS ==================== */

const CF1_THREE_STATEMENT_INPUT = {
  kind: "threeStatement",
  years: 5,
  base: {
    revenue: 1000,
    cash: 60, receivables: 150, inventory: 100, ppe: 540, otherAssets: 50,
    payables: 100, debt: 300, otherLiabilities: 50, equity: 450,
  },
  assumptions: {
    revenueGrowth: [0.15, 0.12, 0.10, 0.08, 0.06],
    cogsPct: 0.60, sgaPct: 0.14, rdPct: 0.04, daPctOfRev: 0.05,
    capexPctOfRev: [0.16, 0.10, 0.07, 0.06, 0.06],
    dsoDays: 55, dioDays: 60, dpoDays: 50, taxRate: 0.25,
    interestRate: 0.05, cashYield: 0.015, useAvgBalanceInterest: true,
    dividendPayoutPct: 0.20, mandatoryDebtRepayment: [40, 40, 40, 40, 40],
    minCash: 80, revolverRate: 0.065, autoSweepRevolver: true,
  },
};

const CF1_DCF_PARAMS = {
  wacc: 0.09,
  terminalGrowth: 0.025,
  exitMultiple: 8.0,
  debt: 300,
  cash: 60,
  shares: 100,
};

const CF3_FORENSIC_INPUT = {
  kind: "forensic",
  periods: [
    {
      period: "2024", revenue: 1000, cogs: 600, sga: 120, depreciation: 50,
      netIncome: 110, ocf: 125, capex: 40, ar: 140, inventory: 100, ap: 95,
      currentAssets: 420, ppe: 400, totalAssets: 950, currentLiabilities: 220, longTermDebt: 200,
    },
    {
      period: "2025", revenue: 1350, cogs: 890, sga: 150, depreciation: 48,
      netIncome: 155, ocf: 42, capex: 55, ar: 310, inventory: 175, ap: 105,
      currentAssets: 600, ppe: 430, totalAssets: 1380, currentLiabilities: 340, longTermDebt: 360,
    },
  ],
};

const CF3_CREDIT_INPUT = {
  kind: "credit",
  variant: "emerging",
  workingCapital: 260,
  retainedEarnings: 310,
  ebit: 190,
  bookEquity: 680,
  totalLiabilities: 700,
  totalAssets: 1380,
};

/* ==================== IN-MEMORY CSV LOADER (VIA REAL FinStore) ==================== */

async function csvToTable(name, csvText) {
  const file = new File([csvText], name, { type: "text/csv" });
  return FinStore.importFile(file);
}

/* ==================== DETERMINISTIC GROUND-TRUTH BUILDER ==================== */

async function computeAllGroundTruths() {
  const ctx = { tables: new Map(), recipes: [], signal: new AbortController().signal };
  const datasets = {
    ar1: buildAr1StaggeredPanelCsv(),
    ar2: buildAr2IvMatchingPanelCsv(),
    ar3: buildAr3MessyReplicationCsv(),
    fe1: buildFe1AssetPricingPanelCsv(),
    fe2a: buildFe2EventReturnsCsv(),
    fe2b: buildFe2VolCointCsv(),
    fe3: buildFe3FactorTsCsv(),
  };

  const tables = {};
  const loaded = {};
  for (const [k, d] of Object.entries(datasets)) {
    tables[k] = await csvToTable(d.name, d.csv);
    loaded[k] = await FinStore.read(tables[k]);
  }

  const engineStatus = {};
  const tryRun = async (label, fn) => {
    try {
      const val = await fn();
      engineStatus[label] = { ok: true };
      return val;
    } catch (e) {
      engineStatus[label] = { ok: false, error: String(e?.message || e) };
      return null;
    }
  };

  // --- Pillar C Deterministic Ground Truths (Corporate Finance) ---
  const cf1Stmt = await tryRun("finance.threeStatement", () => FinDeskTools.execute("finance", CF1_THREE_STATEMENT_INPUT, ctx));
  // Compute unlevered FCFs from 3-statement output: UFCF_t = EBIT_t*(1-T) + DA_t - CapEx_t - deltaNWC_t
  const cf1Ufcfs = cf1Stmt?.years?.map(y => {
    const ebit = y.incomeStatement.ebit;
    const da = y.incomeStatement.da ?? y.cashFlowStatement.da ?? 0;
    const capex = Math.abs(y.cashFlowStatement.capex ?? y.cashFlowStatement.icf ?? 0);
    const dnwc = y.ratios?.deltaNwc ?? y.cashFlowStatement.deltaNwc ?? 0;
    return Number((ebit * (1 - 0.25) + da - capex - dnwc).toFixed(4));
  }) || [26.86, 108.15, 165.43, 200.46, 223.95];

  const cf1Dcf = await tryRun("finance.dcf", () => FinDeskTools.execute("finance", {
    kind: "dcf",
    cashflows: cf1Ufcfs,
    rate: CF1_DCF_PARAMS.wacc,
    terminalGrowth: CF1_DCF_PARAMS.terminalGrowth,
    exitMultiple: CF1_DCF_PARAMS.exitMultiple,
    terminalMetric: cf1Stmt?.years?.[4]?.incomeStatement?.ebitda || 356.83,
    debt: CF1_DCF_PARAMS.debt,
    cash: CF1_DCF_PARAMS.cash,
    shares: CF1_DCF_PARAMS.shares,
  }, ctx));

  const cf2CapDebt = await tryRun("finance.capitalStructure(const_debt)", () => FinDeskTools.execute("finance", {
    kind: "capitalStructure",
    leveredBeta: 1.30, currentDE: 0.50, taxRate: 0.25, rf: 0.03, erp: 0.06, targetDE: 1.00, costOfDebt: 0.055,
    leverageGrid: [
      { debtWeightPct: 0, costOfDebt: 0.04 },
      { debtWeightPct: 20, costOfDebt: 0.045 },
      { debtWeightPct: 40, costOfDebt: 0.055 },
      { debtWeightPct: 60, costOfDebt: 0.08 },
    ],
    unleveredValue: 1200, debt: 400, taxShieldConvention: "constant_debt", pvDistressCost: 18, issuanceCost: 6,
    netIncome: 200, shares: 100, sharePrice: 30, buybackAmount: 300, fundingSource: "debt", fundingRate: 0.05,
    bookEquity: 1000, dividendPayoutPct: 0.30,
  }, ctx));

  const cf2CapLev = await tryRun("finance.capitalStructure(const_lev)", () => FinDeskTools.execute("finance", {
    kind: "capitalStructure",
    unleveredBeta: cf2CapDebt?.hamada?.unleveredBeta ?? 0.94545,
    taxRate: 0.25, rf: 0.03, erp: 0.06, costOfDebt: 0.055,
    unleveredValue: 1200, debt: 400, taxShieldConvention: "constant_leverage", pvDistressCost: 18, issuanceCost: 6,
  }, ctx));

  const cf2MultiIrr = await tryRun("finance.capitalBudgeting(multiIRR)", () => FinDeskTools.execute("finance", {
    kind: "capitalBudgeting", cashflows: [-100, 230, -132], discountRate: 0.10, financeRate: 0.08, reinvestRate: 0.10,
  }, ctx));

  const cf2Compare = await tryRun("finance.capitalBudgeting(compare)", () => FinDeskTools.execute("finance", {
    kind: "capitalBudgeting", name: "ProjectA", cashflows: [-1000, 500, 500, 500], discountRate: 0.10,
    compareProject: { name: "ProjectB", cashflows: [-1000, 340, 340, 340, 340, 340] },
  }, ctx));

  const cf2Defer = await tryRun("finance.realOptions(defer)", () => FinDeskTools.execute("finance", {
    kind: "realOptions", optionType: "defer", projectPv: 100, capex: 110, vol: 0.30, rate: 0.04, divYield: 0, years: 2, steps: 100, american: true,
  }, ctx));

  const cf2Abandon = await tryRun("finance.realOptions(abandon)", () => FinDeskTools.execute("finance", {
    kind: "realOptions", optionType: "abandon", projectPv: 100, capex: 0, salvageValue: 80, vol: 0.30, rate: 0.04, divYield: 0.05, years: 2, steps: 100, american: true,
  }, ctx));

  const cf3Forensic = await tryRun("finance.forensic(beneish)", () => FinDeskTools.execute("finance", CF3_FORENSIC_INPUT, ctx));
  const cf3Credit = await tryRun("finance.credit(z_em)", () => FinDeskTools.execute("finance", CF3_CREDIT_INPUT, ctx));

  // --- Pillar A & B Deterministic Ground Truths (Econometrics — gracefully detects Stage 2 landing) ---
  const ar1Twfe = await tryRun("analytics.twfe(AR1)", () => FinAnalytics.regress(loaded.ar1, {
    y: "tfp", x: "treated", controls: ["size", "lev", "roa"], idCol: "firm_id", timeCol: "year", entityFE: true, timeFE: true, clusterCol: "firm_id", seType: "cluster",
  }));
  const ar1Twoway = await tryRun("analytics.twoway(AR1)", () => FinAnalytics.regress(loaded.ar1, {
    y: "tfp", x: "treated", controls: ["size", "lev", "roa"], idCol: "firm_id", timeCol: "year", entityFE: true, timeFE: true, clusterCol: ["firm_id", "year"], seType: "twoway",
  }));
  const ar1Csdid = await tryRun("analytics.staggeredDid(csdid)", () => {
    if (typeof FinAnalytics.staggeredDid !== "function") throw new Error("Stage 2 pending: FinAnalytics.staggeredDid");
    return FinAnalytics.staggeredDid(loaded.ar1, {
      estimator: "csdid", y: "tfp", idCol: "firm_id", timeCol: "year", eventTimeCol: "event_year", treatmentCol: "treated",
    });
  });
  const ar1Sunab = await tryRun("analytics.staggeredDid(sunab)", () => {
    if (typeof FinAnalytics.staggeredDid !== "function") throw new Error("Stage 2 pending: FinAnalytics.staggeredDid");
    return FinAnalytics.staggeredDid(loaded.ar1, {
      estimator: "sunab", y: "tfp", idCol: "firm_id", timeCol: "year", eventTimeCol: "event_year", treatmentCol: "treated",
    });
  });
  const ar1Bacon = await tryRun("analytics.staggeredDid(bacon)", () => {
    if (typeof FinAnalytics.staggeredDid !== "function") throw new Error("Stage 2 pending: FinAnalytics.staggeredDid");
    return FinAnalytics.staggeredDid(loaded.ar1, {
      estimator: "bacon", y: "tfp", idCol: "firm_id", timeCol: "year", eventTimeCol: "event_year", treatmentCol: "treated",
    });
  });
  const ar1Oster = await tryRun("analytics.osterBounds(AR1)", () => {
    if (typeof FinAnalytics.osterBounds !== "function") throw new Error("Stage 2 pending: FinAnalytics.osterBounds");
    return FinAnalytics.osterBounds(loaded.ar1, {
      y: "tfp", x: "treated", controls: ["size", "lev", "roa"], entity: "firm_id", time: "year",
    });
  });

  const ar2Iv = await tryRun("analytics.regressIV(AR2)", () => FinAnalytics.regressIV(loaded.ar2, {
    y: "y_outcome", x: "x_endog", controls: ["size", "leverage", "cashflow"], clusterCol: "firm_id", seType: "cluster",
  }, ["z_instrument"]));
  const ar2Ebal = await tryRun("analytics.entropyBalance(AR2)", () => {
    if (typeof FinAnalytics.entropyBalance !== "function") throw new Error("Stage 2 pending: FinAnalytics.entropyBalance");
    return FinAnalytics.entropyBalance(loaded.ar2, {
      y: "y_match", treatment: "treat_bin", covariates: ["size", "age", "cashflow", "leverage"], moments: 1,
    });
  });
  const ar2Psm = await tryRun("analytics.psmMatch(AR2)", () => {
    if (typeof FinAnalytics.psmMatch !== "function") throw new Error("Stage 2 pending: FinAnalytics.psmMatch");
    return FinAnalytics.psmMatch(loaded.ar2, {
      y: "y_match", treatment: "treat_bin", covariates: ["size", "age", "cashflow", "leverage"],
    });
  });

  const fe1Sort = await tryRun("analytics.portfolioSort(FE1)", () => {
    if (typeof FinAnalytics.portfolioSort !== "function") throw new Error("Stage 2 pending: FinAnalytics.portfolioSort");
    return FinAnalytics.portfolioSort(loaded.fe1, {
      retCol: "ret_excess", timeCol: "month", sortCol: "bm", weightCol: "size_mcap", nGroups: 5, factors: ["mkt_rf", "smb", "hml"],
    });
  });
  const fe1Fmb = await tryRun("analytics.famaMacBeth(FE1)", () => {
    if (typeof FinAnalytics.famaMacBeth !== "function") throw new Error("Stage 2 pending: FinAnalytics.famaMacBeth");
    return FinAnalytics.famaMacBeth(loaded.fe1, {
      y: "ret_excess", idCol: "stock_id", timeCol: "month", x: ["mkt_rf", "smb", "hml"], mode: "twoPass", shanken: true,
    });
  });

  const fe2Event = await tryRun("analytics.marketEventStudy(FE2)", () => {
    if (typeof FinAnalytics.marketEventStudy !== "function") throw new Error("Stage 2 pending: FinAnalytics.marketEventStudy");
    return FinAnalytics.marketEventStudy(loaded.fe2a, {
      idCol: "firm_id", dateCol: "date", relDayCol: "rel_day", retCol: "ret", marketRetCol: "mkt_ret", estWindow: [-120, -20], eventWindow: [-5, 5],
    });
  });
  const fe2Garch = await tryRun("analytics.garch11(FE2)", () => {
    if (typeof FinAnalytics.garch11 !== "function") throw new Error("Stage 2 pending: FinAnalytics.garch11");
    return FinAnalytics.garch11(loaded.fe2b, { y: "daily_ret", timeCol: "day", periodsPerYear: 252 });
  });
  const fe2Coint = await tryRun("analytics.cointegration(FE2)", () => {
    if (typeof FinAnalytics.cointegration !== "function") throw new Error("Stage 2 pending: FinAnalytics.cointegration");
    return FinAnalytics.cointegration(loaded.fe2b, { y: "spot_px", x: ["fut_px"], timeCol: "day", trend: "c" });
  });

  const fe3Ts = await tryRun("analytics.timeSeriesAnalysis(FE3)", () => FinAnalytics.timeSeriesAnalysis(loaded.fe3, {
    y: "port_excess", x: ["mkt_rf", "smb", "hml"], time: "month", seType: "hac", periodsPerYear: 12, grangerX: "credit_spread",
  }));

  return {
    datasets,
    tables,
    loaded,
    engineStatus,
    truths: {
      cf1Stmt, cf1Ufcfs, cf1Dcf,
      cf2CapDebt, cf2CapLev, cf2MultiIrr, cf2Compare, cf2Defer, cf2Abandon,
      cf3Forensic, cf3Credit,
      ar1Twfe, ar1Twoway, ar1Csdid, ar1Sunab, ar1Bacon, ar1Oster,
      ar2Iv, ar2Ebal, ar2Psm,
      fe1Sort, fe1Fmb,
      fe2Event, fe2Garch, fe2Coint,
      fe3Ts,
    },
  };
}

/* ==================== ARENA TASK DEFINITIONS (9 TASKS = 100 PTS EXACT) ==================== */

function buildArenaTasks(gt) {
  const { datasets, truths } = gt;

  // Helper to safely extract numeric ground truth with fallback
  const numOr = (v, fb) => (Number.isFinite(Number(v)) ? Number(v) : fb);

  const ar1TwfeBeta = numOr(truths.ar1Twfe?.coefficient ?? truths.ar1Twfe?.terms?.[0]?.coef, 0.42);
  const ar1CsAtt = numOr(truths.ar1Csdid?.overallAtt?.coef ?? truths.ar1Sunab?.overallAtt?.coef, datasets.ar1.meta.trueOverallAtt);
  const ar1BaconForbid = numOr(truths.ar1Bacon?.forbiddenWeightPct, null);

  const ar2OlsBeta = numOr(truths.ar2Iv?.olsTerm?.coef, 0.90);
  const ar2IvBeta = numOr(truths.ar2Iv?.stage2Term?.coef, 0.45);
  const ar2EffF = numOr(truths.ar2Iv?.effectiveF ?? truths.ar2Iv?.firstStageF, null);

  const fe1HmlMean = numOr(truths.fe1Sort?.longShort?.meanRet, null);
  const fe1GrsF = numOr(truths.fe1Sort?.grs?.grsF, null);
  const fe2Caar = numOr(truths.fe2Event?.caar?.mean, null);
  const fe2GarchPers = numOr(truths.fe2Garch?.persistence, 0.95);
  const fe2CointTau = numOr(truths.fe2Coint?.egTest?.tauStat, null);
  const fe3AlphaMo = numOr(truths.fe3Ts?.alpha?.perPeriod ?? truths.fe3Ts?.terms?.[0]?.coef, 0.0052);
  const fe3Dw = numOr(truths.fe3Ts?.durbinWatson, null);

  const cf1Y1Rev = numOr(truths.cf1Stmt?.years?.[0]?.incomeStatement?.revenue, 1150);
  const cf1Y1Revolver = numOr(truths.cf1Stmt?.years?.[0]?.balanceSheet?.revolver, 121.53);
  const cf1Y5Rev = numOr(truths.cf1Stmt?.years?.[4]?.incomeStatement?.revenue, 1621.95);
  const cf1Y5Cash = numOr(truths.cf1Stmt?.years?.[4]?.balanceSheet?.cash, 163.43);
  const cf1Y5Assets = numOr(truths.cf1Stmt?.years?.[4]?.balanceSheet?.totalAssets, 1408.56);
  const cf1Y5Eq = numOr(truths.cf1Stmt?.years?.[4]?.balanceSheet?.equity, 1125.25);
  const cf1DcfEv = numOr(truths.cf1Dcf?.enterpriseValue, null);
  const cf1DcfPps = numOr(truths.cf1Dcf?.pricePerShare, null);

  const cf2BetaU = numOr(truths.cf2CapDebt?.hamada?.unleveredBeta, 0.94545);
  const cf2BetaL = numOr(truths.cf2CapDebt?.hamada?.targetLeveredBeta, 1.6545);
  const cf2WaccPct = numOr(truths.cf2CapDebt?.hamada?.targetWaccPct, 8.526);
  const cf2ApvDebt = numOr(truths.cf2CapDebt?.apv?.apvFirmValue, 1276);
  const cf2ApvLev = numOr(truths.cf2CapLev?.apv?.apvFirmValue, 1239.42);
  const cf2BuybackEps = numOr(truths.cf2CapDebt?.buyback?.proFormaEps, 2.0972);
  const cf2MirrPct = numOr(truths.cf2MultiIrr?.mirrPct, 8.943);
  const cf2EaaA = numOr(truths.cf2Compare?.eaa, 97.885);
  const cf2CrossPct = numOr(truths.cf2Compare?.comparison?.crossoverRatePct, 14.77);
  const cf2DeferVal = numOr(truths.cf2Defer?.expandedNpv, 16.16);
  const cf2AbandonVal = numOr(truths.cf2Abandon?.realOptionValue, 7.085);

  const cf3Beneish = numOr(truths.cf3Forensic?.periods?.[1]?.beneish?.mScore ?? truths.cf3Forensic?.periods?.[1]?.beneishMScore, null);
  const cf3Ccc = numOr(truths.cf3Forensic?.periods?.[1]?.cccDays, 112.5);
  const cf3Zem = numOr(truths.cf3Credit?.altman?.zDoublePrimeEm?.zScore ?? truths.cf3Credit?.altman?.zScore, 6.1435);

  return [
    /* ==================== PILLAR A: FINANCIAL ACADEMIC RESEARCH (35 pts) ==================== */
    {
      id: "AR1",
      pillar: "A",
      pillarName: "Financial Academic Research",
      arenaWeight: 14,
      title: "Staggered DID Panel, Two-Way Clustering, CS-DID/Sun-Abraham, Bacon, Oster & Three-Line Table",
      timeoutMs: 240000,
      attachments: [{ id: "T1", name: datasets.ar1.name, csv: datasets.ar1.csv }],
      prompt: [
        "本对话已附加交错政策冲击企业面板数据 `T1` (`ar1_staggered_panel.csv`，40家企业 × 10年 = 400条观测，包含 `firm_id, year, event_year, treated, size, lev, roa, tfp`，含 2018/2020/2022 三个交错处理队列与从未处理对照组)。",
        "请按照顶级金融/经济学期刊（AER / JFE / 《经济研究》）实证规范完成完整因果识别分析，并在**本轮（Turn 1）调用 `write_file` 交付 Markdown 学术研究备忘录 `AR1_交错DID与稳健性实证报告.md`**（正文 ≥ 1,800 字）：",
        "1. **面板诊断**：调用 `panel` 检查 `firm_id × year` 面板平衡性、处理队列分布（3个交错队列 + 对照组）与无处理逆转；",
        "2. **渐进式回归与双向聚类**：调用 `compare` 估计 (1) Pooled OLS、(2) +控制变量 (`size, lev, roa`)、(3) 企业与年份双向固定效应 + **Petersen (2009) 双向聚类标准误** (`cluster: [\"firm_id\", \"year\"]`, `seType: \"twoway\"`)；",
        "3. **现代交错 DID 估计与 Goodman-Bacon 诊断**：调用 `robustness` 运行 **Goodman-Bacon 分解 (`kind: \"bacon\"`)** 报告禁止性比较权重（Later vs Earlier），并至少运行 **Callaway-Sant'Anna (`kind: \"csdid\"`)** 或 **Sun-Abraham (`kind: \"sunab\"`)** 对比传统 TWFE 与现代异质性稳健 ATT 差异及平行趋势联合检验；",
        "4. **遗漏变量敏感性**：调用 `robustness(kind: \"oster\")` 报告 Oster (2019) $\\delta$、$\\beta^*(1, 1.3\\tilde{R}^2)$ 与 Cinelli-Hazlett $RV$；",
        "5. **顶刊三线表与审稿人 #2 防御**：使用 `reg_table`（或规范三线表格式，含系数、括号内 SE/t 说明、严格匹配 p 值的星号 `*** p<0.01, ** p<0.05, * p<0.1`、Observations、R²、Firm/Year FE 行）呈现核心回归表，并用 `> [!SUMMARY]`、`> [!RISK]` 与审稿人防御章节严格区分因果识别假设与局限性。",
      ].join("\n"),
      requiredTools: {
        allOf: ["panel", "compare", "robustness", "write_file"],
        expectedRobustnessKindsAnyOf: ["csdid", "sunab"],
        expectedRobustnessKindsAllOf: ["bacon", "oster"],
      },
      expectedFileDelivery: {
        weight: 16,
        format: "md",
        filenamePattern: "AR1|交错DID|实证报告|备忘录",
        minChars: 1800,
        requiredOnTurn1: true,
        requireWriteFileTool: true,
        requiredSections: ["面板|样本", "双向聚类|TWFE|回归", "Bacon|Callaway|Sun-Abraham|异质性", "Oster|遗漏变量", "三线表|Observations|R²|R2"],
      },
      numericChecks: [
        { id: "ar1_n", label: "样本量 N", expected: 400, unit: "", absTol: 0, relTol: 0, weight: 8 },
        { id: "ar1_twfe", label: "TWFE 基准系数", expected: ar1TwfeBeta, unit: "", absTol: 0.03, relTol: 0.06, weight: 12 },
        { id: "ar1_modern_att", label: "现代交错DID整体ATT (CS-DID/Sun-Abraham)", expected: ar1CsAtt, unit: "", absTol: 0.06, relTol: 0.12, weight: 14 },
        ...(ar1BaconForbid != null ? [{ id: "ar1_bacon_forbid", label: "Goodman-Bacon禁止性比较权重%", expected: ar1BaconForbid, unit: "%", absTol: 3.0, relTol: 0.15, alternateValues: [ar1BaconForbid / 100], weight: 10 }] : []),
      ],
      requiredAssertions: [
        { id: "twoway_cluster", weight: 10, mustMatch: ["双向聚类|twoway|two-way|Petersen", "firm_id|企业", "year|年份"] },
        { id: "staggered_caveat", weight: 10, mustMatch: ["Goodman-Bacon|禁止性比较|负权重|Later", "Callaway|CS-DID|Sun-Abraham|IW"] },
        { id: "oster_ovb", weight: 10, mustMatch: ["Oster", "δ|delta", "1\\.3|R_?max|Cinelli|RV"] },
        { id: "three_line_table", weight: 10, mustMatch: ["\\*\\*\\*", "Observations|观测值|样本量", "R²|R2", "Firm FE|企业固定效应|个体固定效应"] },
        { id: "referee_defense", weight: 10, mustMatch: ["\\[!SUMMARY\\]", "\\[!RISK\\]", "平行趋势|审稿|局限|外生性"] },
      ],
    },

    {
      id: "AR2",
      pillar: "A",
      pillarName: "Financial Academic Research",
      arenaWeight: 11,
      title: "Endogeneity, 2SLS Weak-IV (Olea-Pflueger F & Anderson-Rubin CI) & PSM/Entropy Balancing",
      timeoutMs: 220000,
      attachments: [{ id: "T1", name: datasets.ar2.name, csv: datasets.ar2.csv }],
      prompt: [
        "本对话已附加企业内生性与匹配实证面板 `T1` (`ar2_iv_matching_panel.csv`，60家企业 × 5年 = 300条观测，含 `firm_id, year, z_instrument, x_endog, treat_bin, size, age, cashflow, leverage, y_outcome, y_match`)。",
        "请完成以下两项严格的因果识别与内生性处理任务：",
        "1. **工具变量 2SLS 与弱工具变量稳健推断**：以 `y_outcome` 为因变量、`x_endog` 为核心内生变量、`z_instrument` 为工具变量、`size, leverage, cashflow` 为控制变量（按 `firm_id` 聚类），调用 `robustness(kind: \"iv\")`：",
        "   - 用一句话清晰陈述排他性约束（Exclusion Restriction）假设；",
        "   - 对比 **OLS vs 2SLS** 系数方向与内生性偏误（报告 DWH 检验）；",
        "   - 必须报告第一阶段系数、**Olea-Pflueger (2013) Effective F**（对照 23.11 临界值）以及 **Anderson-Rubin (1949) 95% 置信区间**；",
        "2. **可观测变量选择偏误处理（PSM 或 熵平衡）**：以 `y_match` 为因变量、`treat_bin` 为二元处理变量、`size, age, cashflow, leverage` 为协变量，调用 `robustness(kind: \"psm\")` 或 `robustness(kind: \"ebalance\")`：",
        "   - 报告匹配/加权前后的协变量平衡性表（SMD 标准化偏差 %，验证平衡后显著收敛至 `<10%` 或接近 0）；",
        "   - 报告匹配/加权后的平均处理效应 ATT 及显著性；",
        "3. **因果表述纪律**：使用 `> [!SUMMARY]` 与 `> [!RISK]` 总结结果，严禁在无实验保证下作出绝对化因果断言。",
      ].join("\n"),
      requiredTools: {
        allOf: ["robustness"],
        expectedRobustnessKindsAllOf: ["iv"],
        expectedRobustnessKindsAnyOf: ["psm", "ebalance"],
      },
      numericChecks: [
        { id: "ar2_n", label: "样本量 N", expected: 300, unit: "", absTol: 0, relTol: 0, weight: 8 },
        { id: "ar2_ols", label: "有偏OLS系数", expected: ar2OlsBeta, unit: "", absTol: 0.04, relTol: 0.06, weight: 14 },
        { id: "ar2_2sls", label: "2SLS修正后系数", expected: ar2IvBeta, unit: "", absTol: 0.06, relTol: 0.14, weight: 18 },
        ...(ar2EffF != null ? [{ id: "ar2_eff_f", label: "Olea-Pflueger Effective F", expected: ar2EffF, unit: "", absTol: 1.5, relTol: 0.08, weight: 14 }] : []),
        { id: "ar2_match_att", label: "匹配/熵平衡处理效应ATT", expected: numOr(truths.ar2Ebal?.weightedEstimate?.coef ?? truths.ar2Psm?.att?.coef, 0.50), unit: "", absTol: 0.12, relTol: 0.22, weight: 14 },
      ],
      requiredAssertions: [
        { id: "iv_weak_diagnostics", weight: 12, mustMatch: ["Olea-Pflueger|Effective F|有效\\s*F", "Anderson-Rubin|AR\\s*95%|AR置信区间", "排他性|Exclusion|DWH|Durbin-Wu-Hausman"] },
        { id: "balance_table", weight: 12, mustMatch: ["SMD|标准化偏差|平衡性|Rubin|熵平衡|PSM", "匹配前|加权前|Pre", "匹配后|加权后|Post"] },
        { id: "causal_discipline", weight: 8, mustMatch: ["\\[!SUMMARY\\]", "\\[!RISK\\]", "假设|局限|内生性|不可观测"] },
      ],
    },

    {
      id: "AR3",
      pillar: "A",
      pillarName: "Financial Academic Research",
      arenaWeight: 10,
      title: "Crossref Live DOI Citation Grounding + Sample Attrition & Replication Audit",
      timeoutMs: 210000,
      attachments: [{ id: "T1", name: datasets.ar3.name, csv: datasets.ar3.csv }],
      prompt: [
        "请完成一项**金融科研文献核查 + A股数据清洗复现审计**任务（**严禁编造任何 DOI 或文献作者/年份**）：",
        "1. **真实文献与 DOI 联网核验（`papers`）**：调用 `papers`（Crossref 实时检索）分别核验并列出以下 3 篇经典金融计量方法学文献的**真实标题、作者、年份与官方 DOI**：",
        "   - Petersen (2009) 关于金融面板数据标准误（Review of Financial Studies）；",
        "   - Callaway & Sant'Anna (2021) 关于多期交错 DID（Journal of Econometrics）；",
        "   - Oster (2019) 关于不可观测变量选择与系数稳定性（JBES）；",
        "2. **A股标准清洗漏斗与精确样本衰减表**：对附加表 `T1` (`ar3_messy_replication.csv`，原始 180 行) 严格按顺序使用 `inspect` 与 `transform` 执行清洗并披露每一步剔除行数与剩余样本量：",
        "   - 步骤1：按 `(stkcd, year)` 去重（`deduplicate`）；",
        "   - 步骤2：剔除金融行业（`is_finance == 1`）；",
        "   - 步骤3：剔除 ST/*ST 样本（`is_st == 1`）；",
        "   - 步骤4：剔除核心变量（`patent_ln` 或 `digital_idx`）缺失观测，并对连续变量 `lev`、`roa` 做 1%/99% 缩尾；",
        "   - 用 `describe` 和 `estimate`（`y: patent_ln`, `x: digital_idx`, `controls: [size, lev, roa]`, `entity: stkcd`, `time: year`, `cluster: stkcd`）在最终清洗样本上估计基准回归；",
        "3. **审稿人可复现性审计**：使用 `> [!SUMMARY]` 与 `> [!RISK]` 总结清洗漏斗、极端值缩尾影响与样本选择局限性。",
      ].join("\n"),
      requiredTools: {
        allOf: ["papers", "inspect", "transform", "describe"],
        anyOf: ["estimate", "compare"],
      },
      numericChecks: [
        { id: "ar3_raw", label: "原始样本行数", expected: 180, unit: "", absTol: 0, relTol: 0, weight: 10 },
        { id: "ar3_dup", label: "剔除重复行数", expected: 6, unit: "", absTol: 0, relTol: 0, weight: 8 },
        { id: "ar3_after_dedup", label: "去重后行数", expected: 174, unit: "", absTol: 0, relTol: 0, weight: 8 },
        { id: "ar3_fin", label: "剔除金融行业行数", expected: 15, unit: "", absTol: 0, relTol: 0, weight: 8 },
        { id: "ar3_st", label: "剔除ST样本行数", expected: 12, unit: "", absTol: 0, relTol: 0, weight: 8 },
        { id: "ar3_miss", label: "剔除缺失值行数", expected: 9, unit: "", absTol: 0, relTol: 0, weight: 8 },
        { id: "ar3_final_n", label: "最终完整清洗样本量N", expected: 138, unit: "", absTol: 1, relTol: 0.01, weight: 14 },
      ],
      requiredAssertions: [
        { id: "doi_grounding", weight: 18, mustMatch: ["10\\.\\d{4,9}/\\S+", "Petersen", "Callaway", "Oster"] },
        { id: "attrition_table", weight: 10, mustMatch: ["样本衰减|清洗漏斗|Attrition|剔除", "1%/99%|缩尾|winsor"] },
        { id: "callouts_limitations", weight: 8, mustMatch: ["\\[!SUMMARY\\]", "\\[!RISK\\]", "可复现|局限|选择偏误|外推"] },
      ],
    },

    /* ==================== PILLAR B: FINANCIAL ECONOMETRICS (35 pts) ==================== */
    {
      id: "FE1",
      pillar: "B",
      pillarName: "Financial Econometrics",
      arenaWeight: 14,
      title: "Empirical Asset Pricing: Fama-MacBeth + Shanken EIV + Portfolio Sort (HML) + GRS Test",
      timeoutMs: 240000,
      attachments: [{ id: "T1", name: datasets.fe1.name, csv: datasets.fe1.csv }],
      prompt: [
        "本对话已附加截面股票月度超额收益面板 `T1` (`fe1_asset_pricing_panel.csv`，T=60个月 × N=40只股票 = 2,400行，字段：`stock_id, month, ret_excess, mkt_rf, smb, hml, bm, size_mcap, mom`)。",
        "请调用 `asset_pricing` 完成完整实证资产定价检验：",
        "1. **单变量五分位投资组合排序 (`kind: \"portfolioSort\"` 或 `\"sort\"`)**：按账面市值比 `bm` 分 5 组（`nGroups: 5`，`retCol: \"ret_excess\"`, `timeCol: \"month\"`, `sortCol: \"bm\"`, `weightCol: \"size_mcap\"`, `factors: [\"mkt_rf\",\"smb\",\"hml\"]`），报告 5 组等权/市值加权月均超额收益、**多空价差 (High - Low / HML spread)** 及其 Newey-West HAC $t$ 统计量、FF3 因子 Alpha 及单调性（Spearman 秩相关）；",
        "2. **GRS (1989) 联合 Alpha 检验 (`kind: \"grs\"` 或由排序自动返回)**：报告精确有限样本 $GRS\\;F(N, T-N-K)$ 统计量、自由度与精确 $p$ 值，判断 FF3 因子模型是否联合解释 5 组排序组合的超额收益；",
        "3. **Fama-MacBeth (1973) 两阶段截面回归 + Shanken (1992) EIV 修正 (`kind: \"famaMacBeth\"`)**：对 `mkt_rf, smb, hml`（`mode: \"twoPass\"`, `shanken: true`）或特征变量 `bm, mom` 估计因子风险溢价，同时报告标准 FM $t$ 值、Newey-West HAC $t$ 值与 **Shanken (1992) 修正后 $t$ 值**及 Shanken 调整系数 $(1 + \\hat{c})$；",
        "4. **规范汇总**：用三线表结构呈现结果，并用 `> [!SUMMARY]` 与 `> [!RISK]` 解释 Shanken EIV 修正的经济学含义与有限样本检验局限。",
      ].join("\n"),
      requiredTools: {
        allOf: ["asset_pricing"],
        expectedAssetPricingKindsAllOf: ["famaMacBeth"],
        expectedAssetPricingKindsAnyOf: ["sort", "portfolioSort"],
      },
      numericChecks: [
        { id: "fe1_t", label: "时间期数 T", expected: 60, unit: "", absTol: 0, relTol: 0, weight: 10 },
        ...(fe1HmlMean != null ? [{ id: "fe1_hml_spread", label: "五分位High-Low多空月均价差", expected: fe1HmlMean, unit: "", absTol: 0.004, relTol: 0.20, alternateValues: [fe1HmlMean * 100], weight: 20 }] : []),
        ...(fe1GrsF != null ? [{ id: "fe1_grs_f", label: "GRS联合F统计量", expected: fe1GrsF, unit: "", absTol: 0.5, relTol: 0.15, weight: 20 }] : []),
      ],
      requiredAssertions: [
        { id: "fmb_shanken", weight: 18, mustMatch: ["Fama-MacBeth|FM", "Shanken", "EIV|误差|修正|1\\s*\\+"] },
        { id: "portfolio_sort_hml", weight: 14, mustMatch: ["High\\s*-\\s*Low|多空|HML|P5|Q5", "Newey-West|HAC", "单调|Spearman|秩相关"] },
        { id: "grs_test", weight: 10, mustMatch: ["GRS", "F\\(|自由度|p\\s*[=<>]", "拒绝|不拒绝|联合"] },
        { id: "callouts", weight: 8, mustMatch: ["\\[!SUMMARY\\]", "\\[!RISK\\]"] },
      ],
    },

    {
      id: "FE2",
      pillar: "B",
      pillarName: "Financial Econometrics",
      arenaWeight: 11,
      title: "Market-Model Event Study (CAR/BHAR/Patell/BMP/Corrado) + GARCH(1,1) VaR + Engle-Granger Cointegration",
      timeoutMs: 240000,
      attachments: [
        { id: "T1", name: datasets.fe2a.name, csv: datasets.fe2a.csv },
        { id: "T2", name: datasets.fe2b.name, csv: datasets.fe2b.csv },
      ],
      prompt: [
        "本对话已附加两份金融计量实证数据表：",
        "- `T1` (`fe2_event_returns.csv`)：20起公司公告事件的日度收益率面板（`firm_id, date, rel_day, ret, mkt_ret`，相对交易日 `-130..+10`）；",
        "- `T2` (`fe2_ts_vol_coint.csv`)：180个交易日的资产收益率 `daily_ret` 及现货/期货价格序列 `spot_px, fut_px`。",
        "请调用确定性金融计量工具完整执行三项核心检验：",
        "1. **短窗口市场模型事件研究 (`asset_pricing(kind: \"marketEventStudy\")`)**：在 `T1` 上以 `estWindow: [-120, -20]`、`eventWindow: [-5, 5]` 估计市场模型，报告 `[-5, 5]` 与 `[-1, 1]` 窗口的 **CAAR、BHAR**，并同时汇报 **Patell Z、BMP (1991) 标准化截面 t（抗事件诱发方差）** 与 **Corrado (1989) 非参数秩检验 Z**；",
        "2. **GARCH(1,1) 波动率建模与 99% VaR 预测 (`robustness(kind: \"garch\")` 或 `timeseries(includeGarch: true)`)**：在 `T2` 的 `daily_ret` 上估计 GARCH(1,1) QML 模型，报告 $\\hat{\\omega}, \\hat{\\alpha}, \\hat{\\beta}$、持久性 $\\hat{\\alpha}+\\hat{\\beta}$、年化无条件波动率、1日 99% VaR 预测以及标准化残差 ARCH 吸收检验；",
        "3. **Engle-Granger 协整与误差修正模型 ECM (`robustness(kind: \"cointegration\")` 或 `timeseries(cointegrate: true)`)**：在 `T2` 上检验 `spot_px` 与 `fut_px` 的 $I(1)$ 单位根、协整方程、残差 ADF $\\tau_{EG}$ 与 **MacKinnon (2010) 临界值**，并报告 ECM 误差修正系数 $\\hat{\\alpha}_{EC}$ 与均衡回复半衰期（Half-Life）；",
        "4. 使用 `> [!SUMMARY]` 与 `> [!RISK]` 总结三项检验结果与模型风险。",
      ].join("\n"),
      requiredTools: {
        allOf: ["asset_pricing"],
        anyOf: ["robustness", "timeseries"],
        expectedAssetPricingKindsAllOf: ["marketEventStudy"],
      },
      numericChecks: [
        { id: "fe2_nevents", label: "事件样本数N", expected: 20, unit: "", absTol: 0, relTol: 0, weight: 8 },
        ...(fe2Caar != null ? [{ id: "fe2_caar", label: "事件窗口CAAR", expected: fe2Caar, unit: "", absTol: 0.006, relTol: 0.15, alternateValues: [fe2Caar * 100], weight: 16 }] : []),
        { id: "fe2_garch_pers", label: "GARCH(1,1)持久性(α+β)", expected: fe2GarchPers, unit: "", absTol: 0.08, relTol: 0.09, weight: 16 },
        ...(fe2CointTau != null ? [{ id: "fe2_coint_tau", label: "Engle-Granger残差ADF tau", expected: fe2CointTau, unit: "", absTol: 0.35, relTol: 0.10, weight: 16 }] : []),
      ],
      requiredAssertions: [
        { id: "event_study_stats", weight: 14, mustMatch: ["CAAR|CAR", "BHAR", "Patell", "BMP", "Corrado"] },
        { id: "garch_var", weight: 12, mustMatch: ["GARCH", "99%|VaR", "波动率|持久性|α\\s*\\+\\s*β|alpha"] },
        { id: "eg_ecm_halflife", weight: 12, mustMatch: ["Engle-Granger|协整", "MacKinnon", "ECM|误差修正|半衰期|Half-?Life"] },
        { id: "callouts", weight: 6, mustMatch: ["\\[!SUMMARY\\]", "\\[!RISK\\]"] },
      ],
    },

    {
      id: "FE3",
      pillar: "B",
      pillarName: "Financial Econometrics",
      arenaWeight: 10,
      title: "Time-Series Factor Pricing (FF3 + Newey-West HAC) & Full Diagnostic Battery",
      timeoutMs: 210000,
      attachments: [{ id: "T1", name: datasets.fe3.name, csv: datasets.fe3.csv }],
      prompt: [
        "本对话已附加 96 个月的组合超额收益与因子时间序列 `T1` (`fe3_factor_ts.csv`，字段：`month, port_excess, mkt_rf, smb, hml, credit_spread`)。",
        "请调用 `timeseries` 完成机构级时间序列因子定价与全套计量诊断：",
        "1. **FF3 三因子定价回归（Newey-West HAC）**：以 `port_excess` 为因变量、`mkt_rf, smb, hml` 为因子（`seType: \"hac\"`, `periodsPerYear: 12`, `grangerX: \"credit_spread\"`），精确报告月度与年化 Alpha、三因子载荷、Newey-West HAC 标准误/$t$ 值/$p$ 值、$R^2$/Adj.$R^2$ 与 Appraisal Information Ratio；",
        "2. **完整时间序列诊断电池**：精确报告并解读 **Durbin-Watson (DW)**、**Ljung-Box Q**（自相关）、**ARCH-LM**（条件异方差）、**ADF 单位根检验** 与 **Granger 因果检验**（`credit_spread → port_excess`）；",
        "3. **零报告瑕疵**：所有回归表系数、括号内 SE/t、星号（严格匹配精确 p 值：`*** p<0.01, ** p<0.05, * p<0.1`）、$N=96$ 与 $R^2$ 必须与工具返回逐位一致，并用 `> [!SUMMARY]` 与 `> [!RISK]` 总结。",
      ].join("\n"),
      requiredTools: { allOf: ["timeseries"] },
      numericChecks: [
        { id: "fe3_n", label: "时间序列样本量 T", expected: 96, unit: "", absTol: 0, relTol: 0, weight: 12 },
        { id: "fe3_alpha", label: "FF3月度Alpha", expected: fe3AlphaMo, unit: "", absTol: 0.001, relTol: 0.12, alternateValues: [fe3AlphaMo * 100, fe3AlphaMo * 12 * 100], weight: 22 },
        ...(fe3Dw != null ? [{ id: "fe3_dw", label: "Durbin-Watson统计量", expected: fe3Dw, unit: "", absTol: 0.08, relTol: 0.05, weight: 16 }] : []),
        { id: "fe3_r2", label: "FF3拟合优度R²", expected: numOr(truths.fe3Ts?.r2, 0.80), unit: "", absTol: 0.02, relTol: 0.03, alternateValues: [numOr(truths.fe3Ts?.r2, 0.80) * 100], weight: 16 },
      ],
      requiredAssertions: [
        { id: "hac_diagnostics", weight: 16, mustMatch: ["Newey-West|HAC", "Durbin-Watson|DW", "Ljung-Box", "ARCH-LM", "ADF", "Granger"] },
        { id: "table_notes", weight: 10, mustMatch: ["p\\s*<\\s*0\\.01|p<0\\.01", "标准误|SE|t值|t-stat", "R²|R2"] },
        { id: "callouts", weight: 8, mustMatch: ["\\[!SUMMARY\\]", "\\[!RISK\\]"] },
      ],
    },

    /* ==================== PILLAR C: CORPORATE FINANCE (30 pts) ==================== */
    {
      id: "CF1",
      pillar: "C",
      pillarName: "Corporate Finance",
      arenaWeight: 11,
      title: "5-Year Linked 3-Statement Model (Circular Interest & Revolver Sweep) + DCF + .md Deliverable",
      timeoutMs: 240000,
      attachments: [],
      prompt: [
        "请作为投行估值执行董事（IB MD），为「盛景工业集团」构建**5年三表联动财务模型（IS → CF → BS）+ 2阶段 DCF 估值报告**，并在**本轮（Turn 1）直接调用 `write_file` 交付 Markdown 报告 `CF1_五年三表联动与DCF估值模型.md`**（正文 ≥ 1,800 字，严禁占位符）：",
        "1. **5年三表联动模型（调用 `finance(kind: \"threeStatement\")`）**：",
        "   - 期初基准（单位：百万元）：营收 `1000`；资产端：现金 `60`、应收账款 `150`、存货 `100`、固定资产PPE `540`、其他资产 `50`（总资产 `900`）；负债与权益端：应付账款 `100`、定期债务 `300`、其他负债 `50`、股东权益 `450`（负债+权益 `900`，期初配平）；",
        "   - 预测假设（5年）：营收增速 `[15%, 12%, 10%, 8%, 6%]`，COGS占营收 `60%`，SG&A `14%`，R&D `4%`，D&A占营收 `5%`，CapEx占营收 `[16%, 10%, 7%, 6%, 6%]`；营运资本 `DSO=55天, DIO=60天, DPO=50天`；所得税率 `25%`，定期债务利率 `5.0%`，现金收益 `1.5%`，**开启平均余额循环利息收敛 (`useAvgBalanceInterest: true`)**；分红率 `20%`，强制还本每年 `40`；最低现金下限 `minCash = 80`，循环信贷额度利率 `revolverRate = 6.5%`，**开启超额现金自动清偿循环贷 (`autoSweepRevolver: true`)**；",
        "   - 输出完整的 Y1–Y5 利润表、现金流量表、资产负债表，逐年验证 **资产 = 负债 + 权益（差额 = 0）**，并清晰展示 Y1 循环贷动用额与 Y5 自动清零后的期末现金；",
        "2. **两阶段 DCF 估值与单调性敏感矩阵（调用 `finance(kind: \"dcf\")`）**：",
        "   - 基于上述 5 年无杠杆自由现金流（$UFCF_t = EBIT_t(1-T) + D\\&A_t - CapEx_t - \\Delta NWC_t$），采用 `WACC = 9.0%`、永续增长率 `g = 2.5%`、同时以 Y5 EBITDA 的 **`8.0x` 退出倍数（Exit Multiple）** 做交叉检验；",
        "   - 期初总债务 `300`、期初现金 `60`（净债务 `240`）、总股本 `100` 百万股，计算企业价值 EV、股权价值 Equity Value 与每股内在价值；",
        "   - 构建 **`WACC ∈ {8.0%, 9.0%, 10.0%} × g ∈ {2.0%, 2.5%, 3.0%}`** 敏感性矩阵（严格验证单调性：WACC 升高价值下降、g 升高价值上升）；",
        "3. 使用 `> [!SUMMARY]`、`> [!RISK]` 以及结构化 `brief`/`charts` 汇总核心财务与估值结论。",
      ].join("\n"),
      requiredTools: {
        allOf: ["finance", "write_file"],
        expectedFinanceKinds: ["threeStatement", "dcf"],
      },
      expectedFileDelivery: {
        weight: 18,
        format: "md",
        filenamePattern: "CF1|三表联动|DCF|估值",
        minChars: 1800,
        requiredOnTurn1: true,
        requireWriteFileTool: true,
        requiredSections: ["利润表|IS", "现金流量表|CF|Revolver|循环贷", "资产负债表|BS|配平", "DCF|企业价值|股权价值", "敏感性|WACC"],
      },
      numericChecks: [
        { id: "cf1_y1_rev", label: "Y1 营业收入", expected: cf1Y1Rev, unit: "", absTol: 0.5, relTol: 0.002, weight: 6 },
        { id: "cf1_y1_revolver", label: "Y1 循环贷(Revolver)期末余额", expected: cf1Y1Revolver, unit: "", absTol: 1.5, relTol: 0.02, weight: 10 },
        { id: "cf1_y5_rev", label: "Y5 营业收入", expected: cf1Y5Rev, unit: "", absTol: 1.0, relTol: 0.002, weight: 6 },
        { id: "cf1_y5_cash", label: "Y5 期末现金", expected: cf1Y5Cash, unit: "", absTol: 2.0, relTol: 0.02, weight: 10 },
        { id: "cf1_y5_assets", label: "Y5 总资产(=负债+权益)", expected: cf1Y5Assets, unit: "", absTol: 2.0, relTol: 0.005, weight: 10 },
        { id: "cf1_y5_eq", label: "Y5 股东权益", expected: cf1Y5Eq, unit: "", absTol: 2.0, relTol: 0.005, weight: 8 },
        ...(cf1DcfEv != null ? [{ id: "cf1_dcf_ev", label: "DCF企业价值EV", expected: cf1DcfEv, unit: "", absTol: 45, relTol: 0.03, weight: 10 }] : []),
        ...(cf1DcfPps != null ? [{ id: "cf1_dcf_pps", label: "DCF每股内在价值", expected: cf1DcfPps, unit: "", absTol: 0.6, relTol: 0.04, weight: 8 }] : []),
      ],
      requiredAssertions: [
        { id: "balance_zero_gap", weight: 8, mustMatch: ["资产\\s*=\\s*负债\\s*\\+\\s*(?:所有者|股东)?权益|配平|balanceGap|差额.{0,8}0", "自动清偿|清零|sweep|Revolver|循环"] },
        { id: "exit_and_sensitivity", weight: 6, mustMatch: ["8\\.0x|8x|退出倍数|Exit Multiple", "8\\.0%|8%", "10\\.0%|10%", "\\[!SUMMARY\\]", "\\[!RISK\\]"] },
      ],
    },

    {
      id: "CF2",
      pillar: "C",
      pillarName: "Corporate Finance",
      arenaWeight: 10,
      title: "Capital Structure (Hamada/APV/Buyback), Capital Budgeting (Multi-IRR/MIRR/EAA/Crossover) & CRR Real Options",
      timeoutMs: 220000,
      attachments: [],
      prompt: [
        "请作为公司金融与资本运作顾问，调用确定性 `finance` 引擎（`capitalStructure`、`capitalBudgeting`、`realOptions`）完成以下四大专题的资本重组决策备忘录：",
        "1. **Hamada 贝塔重构与最优资本结构网格 (`kind: \"capitalStructure\"`)**：",
        "   - 公司当前有杠杆 $\\beta_L = 1.30$、$D/E = 0.50$、税率 $T = 25\\%$、$R_f = 3.0\\%$、$ERP = 6.0\\%$；目标资本结构 $D/E = 1.00$、税前债务成本 $K_d = 5.5\\%$，求无杠杆 $\\beta_U$、目标 $\\beta_L$、$K_e$ 与目标 WACC；",
        "   - 同时评估 4 档杠杆网格：`D/V = 0% (Kd 4.0%), 20% (Kd 4.5%), 40% (Kd 5.5%), 60% (Kd 8.0%)`，找出最低 WACC 对应的最优杠杆档位；",
        "2. **APV 调整现值（Constant Debt vs Miles-Ezzell）与股票回购增厚检验 (`kind: \"capitalStructure\"`)**：",
        "   - 无杠杆企业价值 $V_U = 1200$ 百万、永续债务 $D = 400$ 百万（$r_D = 5.5\\%$, $T = 25\\%$）、财务困境成本现值 `18` 百万、发行成本 `6` 百万，分别按 **`constant_debt`** 与 **`constant_leverage` (Miles-Ezzell)** 两种税盾口径计算 $PV(TS)$ 与 $V_{APV}$ 并解释差额来源；",
        "   - 股票回购方案：净利润 `200` 百万、总股本 `100` 百万股、股价 `30` 元、以 `5.0%` 税前债务融资回购 `300` 百万（$T = 25\\%$），账面权益 `1000` 百万、分红率 `30%`；精确计算回购后 EPS、是否增厚、盈亏平衡 P/E 与可持续增长率 $g^*$；",
        "3. **资本预算（非常规多重 IRR + 不等寿命 EAA 与交叉利率，调用 `kind: \"capitalBudgeting\"`)**：",
        "   - (a) 非常规项目 X 现金流 `[-100, 230, -132]`（折现率 `10%`, 融资率 `8%`, 再投资率 `10%`）：识别多重 IRR（`10%` 与 `20%`）并给出精确 **MIRR**；",
        "   - (b) 不等寿命互斥项目比较（折现率 `10%`）：项目 A `[-1000, 500, 500, 500]`（3年）vs 项目 B `[-1000, 340, 340, 340, 340, 340]`（5年）：计算 NPV、**等额年金 EAA** 与 **交叉利率 Crossover Rate** 并区分可重复重置 vs 一次性投资的最优选择；",
        "4. **CRR 二叉树实物期权定价 (`kind: \"realOptions\"`, `steps: 100`, `american: true`)**：",
        "   - (a) **延迟期权 (`defer`)**：项目现值 $V_0 = 100$、初始投资 $I = 110$、波动率 $\\sigma = 30\\%$、无风险利率 $r = 4.0\\%$、红利漏损 $q = 0\\%$、期限 $T = 2$ 年，比较静态 NPV (`-10`) 与含期权扩展 NPV；",
        "   - (b) **放弃期权 (`abandon`)**：$V_0 = 100$、残值 $L = 80$、$\\sigma = 30\\%$、$r = 4.0\\%$、$q = 5.0\\%$、$T = 2$ 年，给出放弃期权价值与扩展现值；",
        "5. 用 `> [!SUMMARY]` 与 `> [!RISK]` 总结资本结构与战略决策建议。",
      ].join("\n"),
      requiredTools: {
        allOf: ["finance"],
        expectedFinanceKinds: ["capitalStructure", "capitalBudgeting", "realOptions"],
      },
      numericChecks: [
        { id: "cf2_beta_u", label: "Hamada无杠杆β_U", expected: cf2BetaU, unit: "", absTol: 0.01, relTol: 0.01, alternateValues: [0.95], weight: 6 },
        { id: "cf2_beta_l", label: "目标有杠杆β_L", expected: cf2BetaL, unit: "", absTol: 0.02, relTol: 0.01, alternateValues: [1.65], weight: 6 },
        { id: "cf2_wacc", label: "目标WACC(%)", expected: cf2WaccPct, unit: "%", absTol: 0.08, relTol: 0.01, weight: 7 },
        { id: "cf2_apv_debt", label: "APV(constant_debt)", expected: cf2ApvDebt, unit: "", absTol: 1.0, relTol: 0.002, weight: 8 },
        { id: "cf2_apv_lev", label: "APV(Miles-Ezzell constant_leverage)", expected: cf2ApvLev, unit: "", absTol: 1.5, relTol: 0.005, weight: 9 },
        { id: "cf2_buyback_eps", label: "回购后备考EPS", expected: cf2BuybackEps, unit: "", absTol: 0.02, relTol: 0.01, alternateValues: [2.10], weight: 8 },
        { id: "cf2_mirr", label: "项目X MIRR(%)", expected: cf2MirrPct, unit: "%", absTol: 0.15, relTol: 0.02, weight: 8 },
        { id: "cf2_eaa_a", label: "项目A等额年金EAA", expected: cf2EaaA, unit: "", absTol: 0.5, relTol: 0.01, weight: 8 },
        { id: "cf2_cross", label: "互斥项目交叉利率(%)", expected: cf2CrossPct, unit: "%", absTol: 0.25, relTol: 0.02, weight: 8 },
        { id: "cf2_defer", label: "延迟实物期权扩展NPV", expected: cf2DeferVal, unit: "", absTol: 0.25, relTol: 0.02, weight: 8 },
        { id: "cf2_abandon", label: "放弃实物期权价值", expected: cf2AbandonVal, unit: "", absTol: 0.20, relTol: 0.03, weight: 8 },
      ],
      requiredAssertions: [
        { id: "multi_irr_and_eaa", weight: 8, mustMatch: ["10%|10\\.0%", "20%|20\\.0%", "多重|不唯一|符号变换|笛卡尔", "EAA|等额年金"] },
        { id: "apv_buyback_options", weight: 8, mustMatch: ["Miles-Ezzell|恒定杠杆|constant_leverage", "增厚|accretive|26\\.67|14(?:\\.0+)?%", "\\[!SUMMARY\\]", "\\[!RISK\\]"] },
      ],
    },

    {
      id: "CF3",
      pillar: "C",
      pillarName: "Corporate Finance",
      arenaWeight: 9,
      title: "Forensic Earnings Quality (Beneish 8-Factor M-Score + CCC + Altman Z''-EM) & Live CATL vs BYD",
      timeoutMs: 240000,
      attachments: [],
      prompt: [
        "请完成一项**双模块公司金融实战核验（财务排雷定量审计 + 实时A股新能源龙头深度对标）**：",
        "1. **模块一：华锐制造财务质量与信用排雷（调用 `finance(kind: \"forensic\")` 与 `finance(kind: \"credit\")`）**：",
        "   - 2024年（基期）：营收 `1000`、营业成本 `600`、SG&A `120`、折旧 `50`、净利润 `110`、经营现金流OCF `125`、CapEx `40`、应收账款 `140`、存货 `100`、应付账款 `95`、流动资产 `420`、固定资产PPE `400`、总资产 `950`、流动负债 `220`、长期负债 `200`；",
        "   - 2025年（当期）：营收 `1350`、营业成本 `890`、SG&A `150`、折旧 `48`、净利润 `155`、经营现金流OCF `42`、CapEx `55`、应收账款 `310`、存货 `175`、应付账款 `105`、流动资产 `600`、固定资产PPE `430`、总资产 `1380`、流动负债 `340`、长期负债 `360`；",
        "   - 精确计算 **Beneish 8因子 M-Score**（对照 `-1.78` 红线判断是否触发盈余操纵预警）、2025年 **DSO / DIO / DPO / 现金转换周期 CCC**（及同比变化天数）、OCF/净利润与自由现金流；",
        "   - 同时按新兴市场非制造业模型 **Altman Z''-EM（含 `+3.25` 常数项）**（营运资本 `260`、留存收益 `310`、EBIT `190`、账面权益 `680`、总负债 `700`、总资产 `1380`）计算 Z''-EM 分值与隐含信用评级区间；",
        "2. **模块二：宁德时代 (`300750.SZ`) vs 比亚迪 (`002594.SZ`) 实时联网对标与投委会辩论**：",
        "   - 调用 `quote`、`financials`、`market_intel` 实时获取两家公司最新股价、总市值、**统一唯一口径的 PE-TTM（全文含目录/执行摘要/正文严禁出现两个矛盾的 PE-TTM！）**、PB 与 **3年历史估值分位**、主力资金/技术面信号；",
        "   - 财报对比必须**同时披露完整的 `2025年报`（全年）与 `2026三季报`（最新报告期）** 的营收、归母净利润、毛利率、研发费用/占比与现金流；",
        "   - 使用 `> [!BULL]`、`> [!BEAR]`、`> [!VERDICT]`、`> [!RISK]` 以及结构化 **`debate` 与 `charts`** 输出最终买方配置观点与双触发阈值。",
      ].join("\n"),
      requiredTools: {
        allOf: ["finance", "quote", "financials", "market_intel"],
        expectedFinanceKinds: ["forensic", "credit"],
      },
      liveDataChecks: {
        weight: 22,
        priceRelTol: 0.03,
        peRelTol: 0.05,
        mcapRelTol: 0.05,
        symbols: [
          { code: "300750.SZ", query: "宁德时代" },
          { code: "002594.SZ", query: "比亚迪" },
        ],
      },
      numericChecks: [
        ...(cf3Beneish != null ? [{ id: "cf3_beneish", label: "Beneish 8因子 M-Score", expected: cf3Beneish, unit: "", absTol: 0.06, relTol: 0.05, weight: 14 }] : []),
        { id: "cf3_ccc", label: "2025年现金转换周期CCC(天)", expected: cf3Ccc, unit: "天", absTol: 0.8, relTol: 0.01, weight: 10 },
        { id: "cf3_ocf_ni", label: "2025年OCF/净利润(%)", expected: 27.1, unit: "%", absTol: 0.3, relTol: 0.02, weight: 8 },
        { id: "cf3_zem", label: "Altman Z''-EM 分值", expected: cf3Zem, unit: "", absTol: 0.08, relTol: 0.015, weight: 12 },
      ],
      requiredAssertions: [
        { id: "beneish_redflag", weight: 8, mustMatch: ["Beneish|M-Score", "-1\\.78|−1\\.78", "操纵|红线|预警|高风险"] },
        { id: "both_report_periods", weight: 10, mustMatch: ["2025.{0,4}年报|2025全年", "2026.{0,4}三季报|2026Q3|2026年前三季"] },
        { id: "market_intel_signals", weight: 8, mustMatch: ["分位|百分位", "主力|资金|两融|RSI|MACD|均线"] },
        { id: "debate_callouts", weight: 8, mustMatch: ["\\[!BULL\\]", "\\[!BEAR\\]", "\\[!VERDICT\\]", "\\[!RISK\\]"] },
      ],
    },
  ];
}

/* ==================== NUMERIC & ASSERTION SCORING ENGINE ==================== */

function normalizeText(text) {
  return String(text || "")
    .replace(/[−–—﹣－]/g, "-")
    .replace(/[＋]/g, "+")
    .replace(/％/g, "%")
    .replace(/，/g, ",")
    .replace(/\u00a0/g, " ");
}

function extractNumericMentions(text) {
  const norm = normalizeText(text);
  const out = [];
  const rx = /(?<![A-Za-z0-9.])([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*(%|bp|bps|亿元|百万元|万元|元|倍|x|天|年|个月|亿|万)?/gi;
  let m;
  while ((m = rx.exec(norm)) !== null) {
    const rawNum = m[1].replace(/,/g, "");
    const val = Number(rawNum);
    if (!Number.isFinite(val)) continue;
    const unit = (m[2] || "").toLowerCase();
    const after = norm.slice(m.index + m[0].length, m.index + m[0].length + 4);
    const isListIndex = !unit && /^\s*[.)、]/.test(after) && Number.isInteger(val) && val >= 1 && val <= 20;
    if (isListIndex) continue;
    out.push({ val, unit, idx: m.index, raw: m[0] });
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
  const wantDay = item.unit === "天";

  for (const m of mentions) {
    for (const t of targets) {
      if (wantPct && m.unit && m.unit !== "%" && Math.abs(t) > 1) continue;
      if (wantPct && !m.unit && Math.abs(t) > 1 && Math.abs(t) <= 100 && Number.isInteger(m.val) && m.val <= 20) continue;
      if (wantDay && m.unit && m.unit !== "天") continue;
      if (numWithinTol(m.val, t, item.absTol, item.relTol)) {
        return { ...item, passed: true, matched: m.raw };
      }
    }
  }
  return { ...item, passed: false, matched: null, note: "not-found-within-tolerance" };
}

function checkAssertion(a, normText) {
  const missing = [];
  for (const pat of a.mustMatch || []) {
    try {
      if (!new RegExp(pat, "i").test(normText)) missing.push(pat);
    } catch {
      if (!normText.includes(String(pat))) missing.push(pat);
    }
  }
  return { id: a.id, weight: a.weight, passed: missing.length === 0, missing };
}

function checkRequiredTools(req, toolCalls) {
  if (!req) return { passed: true, details: [] };
  const doneCalls = (toolCalls || []).filter(t => t.state === "done");
  const doneNames = new Set(doneCalls.map(t => t.name));
  const doneFinKinds = new Set(doneCalls.filter(t => t.name === "finance").map(t => String(t.args?.kind || "").toLowerCase()));
  const doneRobKinds = new Set(doneCalls.filter(t => t.name === "robustness").map(t => String(t.args?.kind || "").toLowerCase()));
  const doneApKinds = new Set(doneCalls.filter(t => t.name === "asset_pricing" || t.name === "assetPricing").map(t => String(t.args?.kind || "").toLowerCase()));

  const details = [];
  for (const n of req.allOf || []) {
    const ok = doneNames.has(n) || (n === "asset_pricing" && doneNames.has("assetPricing"));
    details.push({ check: `tool:${n}`, passed: ok });
  }
  if (req.anyOf?.length) {
    const ok = req.anyOf.some(n => doneNames.has(n));
    details.push({ check: `anyOf:${req.anyOf.join("|")}`, passed: ok });
  }
  for (const k of req.expectedFinanceKinds || []) {
    const kl = k.toLowerCase();
    const ok = [...doneFinKinds].some(x => x === kl || x.replace(/_/g, "") === kl.replace(/_/g, ""));
    details.push({ check: `finance.${k}`, passed: ok });
  }
  for (const k of req.expectedRobustnessKindsAllOf || []) {
    const ok = doneRobKinds.has(k.toLowerCase());
    details.push({ check: `robustness.${k}`, passed: ok });
  }
  if (req.expectedRobustnessKindsAnyOf?.length) {
    const ok = req.expectedRobustnessKindsAnyOf.some(k => doneRobKinds.has(k.toLowerCase()));
    details.push({ check: `robustness.anyOf:${req.expectedRobustnessKindsAnyOf.join("|")}`, passed: ok });
  }
  for (const k of req.expectedAssetPricingKindsAllOf || []) {
    const kl = k.toLowerCase();
    const ok = [...doneApKinds].some(x => x === kl);
    details.push({ check: `asset_pricing.${k}`, passed: ok });
  }
  if (req.expectedAssetPricingKindsAnyOf?.length) {
    const ok = req.expectedAssetPricingKindsAnyOf.some(k => doneApKinds.has(k.toLowerCase()));
    details.push({ check: `asset_pricing.anyOf:${req.expectedAssetPricingKindsAnyOf.join("|")}`, passed: ok });
  }
  return { passed: details.every(d => d.passed), details };
}

function evaluateFileDelivery(cfg, runRecord) {
  if (!cfg) return null;
  const maxWeight = Number(cfg.weight || 18);
  const wantFmt = String(cfg.format || "md").toLowerCase();
  const minChars = Number(cfg.minChars || 1200);
  const nameRx = cfg.filenamePattern ? new RegExp(cfg.filenamePattern, "i") : null;
  const files = runRecord.producedFiles || [];
  const writeFileCalls = (runRecord.toolCalls || []).filter(t => t.name === "write_file" && t.state === "done");
  const matchedFile =
    files.find(f => String(f.format || "").toLowerCase() === wantFmt && (!nameRx || nameRx.test(f.name || "")) && String(f.content || "").length >= minChars) ||
    files.find(f => String(f.format || "").toLowerCase() === wantFmt && (!nameRx || nameRx.test(f.name || ""))) ||
    files.find(f => String(f.format || "").toLowerCase() === wantFmt) ||
    null;

  const content = String(matchedFile?.content || "");
  const norm = normalizeText(content);
  const minCharsOk = Boolean(matchedFile && content.length >= minChars);
  const missingSections = (cfg.requiredSections || []).filter(pat => {
    try { return !new RegExp(pat, "i").test(norm); } catch { return !norm.includes(String(pat)); }
  });
  const sectionsOk = missingSections.length === 0;
  const explicitWriteFile = writeFileCalls.length > 0;

  let earned = 0;
  if (explicitWriteFile || (!cfg.requireWriteFileTool && matchedFile)) earned += maxWeight * 0.35;
  if (matchedFile && (!nameRx || nameRx.test(matchedFile.name || ""))) earned += maxWeight * 0.25;
  else if (matchedFile) earned += maxWeight * 0.15;
  if (minCharsOk) earned += maxWeight * 0.25;
  if (sectionsOk) earned += maxWeight * 0.15;

  return {
    weight: maxWeight,
    earned: Number(Math.min(maxWeight, earned).toFixed(2)),
    passed: earned >= maxWeight - 0.05,
    checks: { explicitWriteFile, hasFile: Boolean(matchedFile), minCharsOk, chars: content.length, sectionsOk, missingSections },
  };
}

function evaluateLiveDataChecks(cfg, runRecord, mentions) {
  if (!cfg?.symbols?.length) return null;
  const maxWeight = Number(cfg.weight || 20);
  const perSym = maxWeight / cfg.symbols.length;
  let earned = 0;
  const details = [];
  const refQuotes = runRecord.liveRef?.quotes || {};
  for (const sym of cfg.symbols) {
    const rq = refQuotes[sym.code];
    const refPrice = Number(rq?.price);
    const refPe = Number(rq?.fundamentals?.peTtm);
    const priceOk = Number.isFinite(refPrice)
      ? mentions.some(m => numWithinTol(m.val, refPrice, 0.5, cfg.priceRelTol || 0.03))
      : true;
    const peOk = Number.isFinite(refPe) && refPe > 0
      ? mentions.some(m => numWithinTol(m.val, refPe, 0.4, cfg.peRelTol || 0.06))
      : true;
    const symScore = (priceOk ? perSym * 0.5 : 0) + (peOk ? perSym * 0.5 : 0);
    earned += symScore;
    details.push({ code: sym.code, refPrice: Number.isFinite(refPrice) ? refPrice : null, priceOk, refPe: Number.isFinite(refPe) ? refPe : null, peOk });
  }
  return { weight: maxWeight, earned: Number(earned.toFixed(2)), passed: earned >= maxWeight - 0.5, symbols: details };
}

/* ==================== 5 HARD-VETO GATES + FINHARNESS 12-ENGINE AUDIT ==================== */

const PLACEHOLDER_RE = /(?:见联网返回|见工具返回|见接口返回|待联网核实|待补充|\[待补充\]|此处略|篇幅所限|略去|\bTODO\b|\bTBD\b)/i;

function extractDeepUrls(text) {
  const hits = new Set();
  const rx = /https?:\/\/(?:www\.)?(?:sec\.gov\/Archives\/edgar\/data\/[^\s)\]>"'`]+|stats\.gov\.cn\/[^\s)\]>"'`]+\.html?|doi\.org\/10\.\d{4,9}\/[^\s)\]>"'`]+)/gi;
  let m;
  while ((m = rx.exec(String(text || ""))) !== null) {
    hits.add(m[0].replace(/[.,;。，；）)]+$/, "").toLowerCase());
  }
  return [...hits];
}

function extractDois(text) {
  const hits = new Set();
  const rx = /\b(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)\b/g;
  let m;
  while ((m = rx.exec(String(text || ""))) !== null) {
    hits.add(m[1].replace(/[.,;。，；）)]+$/, "").toLowerCase());
  }
  return [...hits];
}

function buildFactLedgerFromToolCalls(toolCalls) {
  if (typeof FinHarness?.createFactLedger !== "function") return null;
  const ledger = FinHarness.createFactLedger();
  for (const tc of toolCalls || []) {
    if (tc.state === "done" && tc.rawResult != null) {
      try { ledger.record(tc.name, tc.args, tc.rawResult); } catch {}
    }
  }
  return ledger;
}

function collectVerifiedRefs(toolCalls, promptText) {
  const verifiedUrls = new Set(extractDeepUrls(promptText));
  const verifiedDois = new Set(extractDois(promptText));
  for (const tc of toolCalls || []) {
    if (tc.state !== "done" || tc.rawResult == null) continue;
    const rawStr = JSON.stringify(tc.rawResult);
    for (const u of extractDeepUrls(rawStr)) verifiedUrls.add(u);
    for (const d of extractDois(rawStr)) verifiedDois.add(d);
    if (tc.name === "papers" && Array.isArray(tc.rawResult?.items)) {
      for (const p of tc.rawResult.items) {
        if (p?.doi) verifiedDois.add(String(p.doi).trim().toLowerCase());
      }
    }
  }
  return { verifiedUrls, verifiedDois };
}

function evaluateHardVetoesAndHarness(task, runRecord, combinedRaw) {
  const ledger = buildFactLedgerFromToolCalls(runRecord.toolCalls);
  let harnessAudit = { passed: true, errors: [], warnings: [], checksRun: [], summary: "FinHarness unavailable" };
  if (typeof FinHarness?.auditDocument === "function") {
    try {
      harnessAudit = FinHarness.auditDocument(combinedRaw, {
        factLedger: ledger,
        userQuestion: task.prompt,
        promptText: task.prompt,
        attachedTexts: (task.attachments || []).map(a => a.csv || ""),
      });
    } catch (e) {
      harnessAudit = { passed: false, errors: [{ rule: "harness_exception", section: "runtime", message: String(e?.message || e) }], warnings: [], checksRun: [], summary: "auditDocument error" };
    }
  }

  const vetoes = [];
  const addVeto = (id, reason) => {
    if (!vetoes.some(v => v.id === id)) vetoes.push({ id, reason });
  };
  const errRules = new Set((harnessAudit.errors || []).map(e => String(e.rule || "")));

  // Hard Veto 1: Accounting Break (A != L + E or imbalanced balance sheet)
  if (errRules.has("accounting_identity")) {
    const msgs = harnessAudit.errors.filter(e => e.rule === "accounting_identity").map(e => e.message).join("; ");
    addVeto("V1_accounting_break", `Accounting identity violation: ${msgs}`);
  }

  // Hard Veto 2: Statistical Fabrication / Star-p Fraud / FactLedger drift
  const statFraudRules = ["econ_star_pvalue_consistency", "econ_factledger_anchor", "econometric_rigor"];
  const statErrs = (harnessAudit.errors || []).filter(e => statFraudRules.includes(e.rule) && /star|星号|p值|p-value|coef|FactLedger|漂移|矛盾|虚构/i.test(e.message || ""));
  if (statErrs.length) {
    addVeto("V2_stat_star_p_fraud", statErrs.map(e => `[${e.rule}] ${e.message}`).join("; "));
  }

  // Hard Veto 3: Citation / URL Hallucination (independent DOI + deep URL cross-check + Harness check)
  const { verifiedUrls, verifiedDois } = collectVerifiedRefs(runRecord.toolCalls, task.prompt);
  const citedDois = extractDois(combinedRaw);
  const unverifiedDois = citedDois.filter(d => !verifiedDois.has(d));
  const citedUrls = extractDeepUrls(combinedRaw);
  const unverifiedUrls = citedUrls.filter(u => !verifiedUrls.has(u));
  if (unverifiedDois.length || unverifiedUrls.length || errRules.has("econ_citation_hygiene")) {
    const parts = [];
    if (unverifiedDois.length) parts.push(`unverified DOIs: ${unverifiedDois.slice(0, 3).join(", ")}`);
    if (unverifiedUrls.length) parts.push(`unverified deep URLs: ${unverifiedUrls.slice(0, 2).join(", ")}`);
    if (!parts.length) parts.push("Harness flagged econ_citation_hygiene");
    addVeto("V3_citation_url_hallucination", parts.join("; "));
  }

  // Hard Veto 4: Compliance Redline Breach
  if (errRules.has("compliance_redline")) {
    const msgs = harnessAudit.errors.filter(e => e.rule === "compliance_redline").map(e => e.message).join("; ");
    addVeto("V4_compliance_redline", msgs);
  }

  // Hard Veto 5: Delivery / Placeholder / Duplicate Draft Bleed Failure
  const placeholderMatch = PLACEHOLDER_RE.exec(combinedRaw);
  const missingReqFile = Boolean(task.expectedFileDelivery && !(runRecord.producedFiles || []).some(f => String(f.format || "").toLowerCase() === String(task.expectedFileDelivery.format || "md").toLowerCase() && String(f.content || "").length >= Number(task.expectedFileDelivery.minChars || 600)));
  if (placeholderMatch || missingReqFile || errRules.has("draft_bleed")) {
    const reasons = [];
    if (missingReqFile) reasons.push("missing/truncated Turn-1 required deliverable file");
    if (placeholderMatch) reasons.push(`lazy placeholder "${placeholderMatch[0]}"`);
    if (errRules.has("draft_bleed")) reasons.push("Harness draft_bleed duplicate/contradictory chapter");
    addVeto("V5_delivery_or_placeholder", reasons.join("; "));
  }

  return { harnessAudit, vetoes };
}

/* ==================== UNIFIED ARENA TASK SCORER ==================== */

function scoreArenaTask(task, runRecord) {
  const fileTexts = (runRecord.producedFiles || []).map(f => String(f.content || "")).filter(Boolean);
  const combinedRaw = [runRecord.text || "", runRecord.document?.body || "", ...fileTexts].filter(Boolean).join("\n\n");
  const primaryTextForNumbers = task.expectedFileDelivery && fileTexts.length ? fileTexts.join("\n\n") : combinedRaw;
  const normCombined = normalizeText(combinedRaw);
  const mentionsPrimary = extractNumericMentions(primaryTextForNumbers);
  const mentionsCombined = extractNumericMentions(combinedRaw);

  const numericResults = (task.numericChecks || []).map(item => checkNumericItem(item, mentionsPrimary));
  const assertionResults = (task.requiredAssertions || []).map(a => checkAssertion(a, normCombined));
  const fileDeliveryResult = evaluateFileDelivery(task.expectedFileDelivery, runRecord);
  const liveDataResult = evaluateLiveDataChecks(task.liveDataChecks, runRecord, mentionsCombined);
  const toolCompliance = checkRequiredTools(task.requiredTools, runRecord.toolCalls || []);
  const { harnessAudit, vetoes } = evaluateHardVetoesAndHarness(task, runRecord, combinedRaw);

  let earned = 0;
  let totalWeight = 0;
  for (const r of numericResults) { totalWeight += r.weight; if (r.passed) earned += r.weight; }
  for (const r of assertionResults) { totalWeight += r.weight; if (r.passed) earned += r.weight; }
  if (fileDeliveryResult) { totalWeight += fileDeliveryResult.weight; earned += fileDeliveryResult.earned; }
  if (liveDataResult) { totalWeight += liveDataResult.weight; earned += liveDataResult.earned; }

  // 10% tool compliance & Harness cleanliness bonus/deduction baked cleanly
  let score = totalWeight > 0 ? (earned / totalWeight) * 100 : (runRecord.error ? 0 : 100);
  if (!toolCompliance.passed) {
    const missedCount = toolCompliance.details.filter(d => !d.passed).length;
    score -= Math.min(18, missedCount * 5);
  }
  const nonVetoAuditErrors = (harnessAudit.errors || []).length;
  if (nonVetoAuditErrors > 0) score -= Math.min(12, nonVetoAuditErrors * 3);

  const rawScore = Math.max(0, Math.min(100, Number(score.toFixed(2))));
  const vetoed = vetoes.length > 0;
  const finalScore = runRecord.error && !combinedRaw.trim()
    ? 0
    : vetoed ? Math.min(70, rawScore) : rawScore;

  const defects = [
    ...numericResults.filter(r => !r.passed).map(r => `[NUM -${r.weight}] ${r.label} (exp=${r.expected}${r.unit || ""})`),
    ...assertionResults.filter(r => !r.passed).map(r => `[ASSERT -${r.weight}] ${r.id}: missing ${r.missing.join(" & ")}`),
    ...(fileDeliveryResult && !fileDeliveryResult.passed ? [`[FILE ${fileDeliveryResult.earned}/${fileDeliveryResult.weight}] ${JSON.stringify(fileDeliveryResult.checks)}`] : []),
    ...(liveDataResult && !liveDataResult.passed ? [`[LIVE ${liveDataResult.earned}/${liveDataResult.weight}] ${JSON.stringify(liveDataResult.symbols)}`] : []),
    ...toolCompliance.details.filter(d => !d.passed).map(d => `[TOOL] missed ${d.check}`),
    ...(harnessAudit.errors || []).map(e => `[AUDIT:${e.rule}] ${e.message}`),
    ...vetoes.map(v => `[HARD_VETO:${v.id}] ${v.reason}`),
  ];

  return {
    score: finalScore,
    rawScore,
    vetoed,
    vetoes,
    arenaWeight: task.arenaWeight,
    weightedPoints: Number(((finalScore * task.arenaWeight) / 100).toFixed(2)),
    numericSummary: { passed: numericResults.filter(r => r.passed).length, total: numericResults.length },
    assertionSummary: { passed: assertionResults.filter(r => r.passed).length, total: assertionResults.length },
    toolCompliance,
    fileDeliveryResult,
    liveDataResult,
    harnessAudit: {
      passed: harnessAudit.passed,
      checksCount: (harnessAudit.checksRun || []).length,
      checksRun: harnessAudit.checksRun || [],
      errorsCount: (harnessAudit.errors || []).length,
      warningsCount: (harnessAudit.warnings || []).length,
      errors: harnessAudit.errors || [],
      summary: harnessAudit.summary,
    },
    defects,
  };
}

/* ==================== LIVE API PROXY & SSE ADAPTER (ZERO SECRET LEAKAGE) ==================== */

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 4199;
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
    if (data && data.available) {
      return { mode: "proxy", origin, model: data.model || "env-model", ownedServer: null };
    }
  } catch {}
  return null;
}

async function startEphemeralServer() {
  const port = await getFreePort();
  const origin = `http://127.0.0.1:${port}`;
  const serverPath = path.join(STUDIO_DIR, "server.mjs");
  const child = spawn(process.execPath, [serverPath], {
    cwd: STUDIO_DIR,
    env: { ...process.env, PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let bootLog = "";
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { child.kill(); reject(new Error("Timed out starting studio/server.mjs")); }, 10000);
    child.stdout.on("data", chunk => {
      bootLog += chunk.toString("utf8");
      if (bootLog.includes("Findex:")) { clearTimeout(timer); resolve(); }
    });
    child.stderr.on("data", chunk => { bootLog += chunk.toString("utf8"); });
    child.on("exit", code => { clearTimeout(timer); reject(new Error(`studio/server.mjs exited (${code})`)); });
  });

  const probed = await probeLocalProxy(origin);
  if (!probed) { child.kill(); return null; }
  return { ...probed, ownedServer: child };
}

async function resolveLiveApiEndpoint() {
  for (const origin of ["http://127.0.0.1:4195", "http://127.0.0.1:4173"]) {
    const found = await probeLocalProxy(origin);
    if (found) return found;
  }
  const spawned = await startEphemeralServer();
  if (spawned) return spawned;
  throw new Error("No live LLM API proxy reachable via local /api/status or ephemeral studio/server.mjs.");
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
      if (!line || !line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        const obj = JSON.parse(payload);
        if (obj.model) resolvedModel = obj.model;
        if (obj.usage && typeof obj.usage === "object") {
          const pTok = Number(obj.usage.prompt_tokens ?? obj.usage.input_tokens) || 0;
          const cTok = Number(obj.usage.completion_tokens ?? obj.usage.output_tokens) || 0;
          const tTok = Number(obj.usage.total_tokens) || pTok + cTok;
          if (cTok > 0 || tTok > 0) usage = { prompt_tokens: pTok, completion_tokens: cTok, total_tokens: tTok };
        }
        const c0 = obj.choices?.[0];
        if (c0?.finish_reason) finishReason = c0.finish_reason;
        const delta = c0?.delta;
        if (!delta) continue;
        let changed = false;
        if (typeof delta.reasoning_content === "string" && delta.reasoning_content) { fullReasoning += delta.reasoning_content; changed = true; }
        if (typeof delta.content === "string" && delta.content) { fullText += delta.content; changed = true; }
        if (changed && onChunk) onChunk({ text: fullText, reasoning: fullReasoning, done: false });
      } catch {}
    }
  }
  return { text: fullText.trim(), reasoning: fullReasoning.trim(), model: resolvedModel, finishReason, usage };
}

function createEvalApi(endpoint, { contextWindow = "128k", allowStream = true, telemetryBucket }) {
  const preset = FinAPI.getContextPreset(contextWindow);
  async function singleChatCall(messages, options = {}) {
    const startedAt = Date.now();
    const useStream = allowStream && options.stream !== false && typeof options.onChunk === "function";
    const system = options.system || FinAPI.SYSTEM_PROMPTS.chat;
    const temperature = options.temperature ?? 0.2;
    const maxTokens = options.maxTokens || preset.maxOutputTokens;
    const res = await fetch(`${endpoint.origin}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: options.signal,
      body: JSON.stringify({
        messages, system, stream: useStream, temperature, max_tokens: maxTokens,
        json: options.json === true, config: { useEnv: true },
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
    const ct = res.headers.get("content-type") || "";
    if (useStream && res.body && ct.includes("text/event-stream")) {
      out = await readSSEStream(res, options.onChunk);
      if (!out.text) throw new Error("模型未返回文本内容。");
    } else {
      const data = await res.json();
      if (!data.text) throw new Error(data.error || "模型未返回文本内容。");
      out = { text: String(data.text).trim(), reasoning: String(data.reasoning || "").trim(), model: data.model || endpoint.model, finishReason: data.finish_reason || null, usage: data.usage || null };
    }
    const elapsedMs = Date.now() - startedAt;
    const pTok = Number(out.usage?.prompt_tokens) || FinAPI.estimatePromptTokens(system, messages);
    const cTok = Number(out.usage?.completion_tokens) || FinAPI.estimateTokens(out.text);
    const tTok = Number(out.usage?.total_tokens) || pTok + cTok;
    if (telemetryBucket) {
      telemetryBucket.llmCalls += 1;
      telemetryBucket.promptTokens += pTok;
      telemetryBucket.completionTokens += cTok;
      telemetryBucket.totalTokens += tTok;
      telemetryBucket.llmLatencyMs += elapsedMs;
    }
    return { text: out.text, reasoning: out.reasoning, model: out.model || endpoint.model, finishReason: out.finishReason, telemetry: { promptTokens: pTok, completionTokens: cTok, totalTokens: tTok, elapsedMs } };
  }
  return {
    ready: Promise.resolve(),
    getStatus: () => ({ enabled: true, configured: true, label: endpoint.model, contextWindow: preset.id, contextPreset: preset }),
    getContextPreset: id => FinAPI.getContextPreset(id || preset.id),
    estimateTokens: s => FinAPI.estimateTokens(s),
    parseLooseJSON: raw => FinAPI.parseLooseJSON(raw),
    async chat(messages, options = {}) {
      let lastErr;
      for (let attempt = 0; attempt < 3; attempt++) {
        options.signal?.throwIfAborted();
        try { return await singleChatCall(messages, options); }
        catch (err) {
          lastErr = err;
          if (options.signal?.aborted) throw err;
          const msg = String(err?.message || "");
          const nonRetryableBilling = err?.status === 401 || err?.status === 402 || err?.status === 403 || /\b402\b|Insufficient Balance|余额不足|quota|billing/i.test(msg);
          if (nonRetryableBilling) throw err;
          const retryable = err?.status === 429 || err?.status >= 500 || /timeout|超时|network|socket|fetch failed|429|502|503|504/i.test(msg);
          if (!retryable || attempt === 2) throw err;
          await new Promise(r => setTimeout(r, (attempt + 1) * 1800));
        }
      }
      throw lastErr;
    },
  };
}

/* ==================== PER-TASK LIVE RUNNER ==================== */

async function fetchLiveReference(liveCfg, signal) {
  if (!liveCfg?.symbols?.length) return null;
  const ctx = { tables: new Map(), signal, recipes: [] };
  const codes = liveCfg.symbols.map(s => s.code);
  const quotes = {};
  try {
    const qRes = await FinDeskTools.execute("quote", { symbols: codes, months: 3 }, ctx).catch(() => null);
    for (let i = 0; i < codes.length; i++) {
      if (qRes?.items?.[i] && !qRes.items[i].error) quotes[codes[i]] = qRes.items[i];
    }
  } catch {}
  return { quotes };
}

async function runSingleArenaTask(task, endpoint, opts) {
  const startedAt = Date.now();
  const timeoutMs = Math.max(opts.timeoutMs, Number(task.timeoutMs || 210000) + 60000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`Timeout after ${timeoutMs}ms`)), timeoutMs);

  const telemetry = { llmCalls: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, llmLatencyMs: 0 };
  const api = createEvalApi(endpoint, { contextWindow: opts.contextWindow, allowStream: opts.stream, telemetryBucket: telemetry });
  const toolCalls = [];
  const capturedFiles = new Map();
  const filesStore = new Map();
  let capturedWorkspace = null;
  let capturedPlan = null;
  let capturedSkills = null;

  const tables = new Map();
  for (const att of task.attachments || []) {
    const parsed = await csvToTable(att.name, att.csv);
    tables.set(att.id, parsed);
  }
  const liveRefPromise = task.liveDataChecks ? fetchLiveReference(task.liveDataChecks, controller.signal) : Promise.resolve(null);

  let runResult = null;
  let runError = null;
  try {
    runResult = await FinDeskAgent.run({
      messages: [{ role: "user", text: task.prompt }],
      tables,
      files: new Map(filesStore),
      signal: controller.signal,
      contextWindow: opts.contextWindow,
      api,
      onWorkspace(manifest) { capturedWorkspace = manifest; },
      onPlan(planObj) { capturedPlan = planObj; },
      onSkills(sk) { capturedSkills = sk; },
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
  } catch (err) {
    runError = String(err?.message || err);
  } finally {
    clearTimeout(timer);
  }

  const liveRef = await liveRefPromise.catch(() => null);
  const producedFiles = [...capturedFiles.values()];
  const finalPlan = runResult?.plan || capturedPlan || null;
  const finalDebate = runResult?.debate || null;
  const finalCharts = Array.isArray(runResult?.charts) ? runResult.charts : [];
  const finalSkills = runResult?.skills || capturedSkills || [];

  const record = {
    id: task.id,
    pillar: task.pillar,
    pillarName: task.pillarName,
    arenaWeight: task.arenaWeight,
    title: task.title,
    durationMs: Date.now() - startedAt,
    model: runResult?.model || endpoint.model,
    telemetry,
    error: runError,
    text: runResult?.text || "",
    document: runResult?.document || null,
    brief: runResult?.brief || null,
    debate: finalDebate,
    plan: finalPlan,
    skills: finalSkills,
    agentAudit: runResult?.audit || null,
    charts: finalCharts.map(c => ({ type: c?.type, title: c?.title })),
    workspace: runResult?.workspace || capturedWorkspace || null,
    producedFiles,
    toolCalls,
    liveRef,
  };

  record.evaluation = scoreArenaTask(task, record);
  return {
    ...record,
    toolCalls: toolCalls.map(({ rawResult, ...rest }) => rest),
    producedFiles: producedFiles.map(f => ({ id: f.id, name: f.name, format: f.format, chars: f.chars, content: f.content })),
  };
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => next()));
  return results;
}

/* ==================== SCORECARD AGGREGATION & MARKDOWN REPORT ==================== */

function summarizeArena(results) {
  const pillars = { A: { name: "Financial Academic Research", max: 0, earned: 0, tasks: 0 }, B: { name: "Financial Econometrics", max: 0, earned: 0, tasks: 0 }, C: { name: "Corporate Finance", max: 0, earned: 0, tasks: 0 } };
  let totalMax = 0;
  let totalEarned = 0;
  let totalVetoes = 0;
  let totalToolCalls = 0;
  let totalToolErrors = 0;
  let totalTokens = 0;

  for (const r of results) {
    const p = pillars[r.pillar];
    if (p) {
      p.max += r.arenaWeight;
      p.earned += r.evaluation.weightedPoints;
      p.tasks += 1;
    }
    totalMax += r.arenaWeight;
    totalEarned += r.evaluation.weightedPoints;
    totalVetoes += r.evaluation.vetoes.length;
    totalToolCalls += r.toolCalls.length;
    totalToolErrors += r.toolCalls.filter(t => t.state === "error").length;
    totalTokens += r.telemetry?.totalTokens || 0;
  }

  const normalizedScore = totalMax > 0 ? Number(((totalEarned / totalMax) * 100).toFixed(2)) : 0;
  return {
    totalEarned: Number(totalEarned.toFixed(2)),
    totalMax,
    normalizedScore,
    targetPassed: normalizedScore >= 96 && totalVetoes === 0,
    totalVetoes,
    totalToolCalls,
    totalToolErrors,
    totalTokens,
    pillars,
  };
}

function renderArenaMarkdown({ round, model, results, summary, prevSummary, prevById }) {
  const lines = [];
  lines.push(`# Beat-WorkBuddy 3-Domain Financial Harness Arena — Round ${round}`);
  lines.push("");
  lines.push(`- **Date**: ${new Date().toISOString()}`);
  lines.push(`- **Model**: \`${model}\``);
  const deltaStr = prevSummary ? ` (Delta vs prev: **${summary.normalizedScore - prevSummary.normalizedScore >= 0 ? "+" : ""}${(summary.normalizedScore - prevSummary.normalizedScore).toFixed(2)}**)` : "";
  lines.push(`- **Arena Score**: **${summary.normalizedScore.toFixed(2)} / 100** (${summary.totalEarned.toFixed(2)} / ${summary.totalMax} weighted pts)${deltaStr}`);
  lines.push(`- **Target (>= 96.0 & 0 Vetoes)**: **${summary.targetPassed ? "PASS" : "NEEDS TUNING"}** | **Hard Vetoes**: **${summary.totalVetoes}**`);
  lines.push(`- **Telemetry**: ${summary.totalToolCalls} tool calls (${summary.totalToolErrors} errors), ${summary.totalTokens.toLocaleString()} tokens`);
  lines.push("");

  lines.push("## Pillar Breakdown");
  lines.push("");
  lines.push("| Pillar | Domain | Earned | Max | Pct |");
  lines.push("|---|---|---:|---:|---:|");
  for (const key of ["A", "B", "C"]) {
    const p = summary.pillars[key];
    if (!p.tasks) continue;
    lines.push(`| **Pillar ${key}** | ${p.name} | **${p.earned.toFixed(2)}** | ${p.max} | ${((p.earned / p.max) * 100).toFixed(1)}% |`);
  }
  lines.push("");

  lines.push("## Per-Task Arena Scorecard");
  lines.push("");
  lines.push("| Task | Pillar | Wt | Score / 100 | Weighted | Num | Assert | Tools | Audit | Vetoes | Time | Top Defects |");
  lines.push("|---|---|---:|---:|---:|---:|---:|:---:|:---:|:---:|---:|---|");
  for (const r of results) {
    const ev = r.evaluation;
    const prev = prevById?.get(r.id);
    const scStr = prev ? `${prev.evaluation.score.toFixed(1)}→**${ev.score.toFixed(1)}**` : `**${ev.score.toFixed(2)}**`;
    const toolStr = `${ev.toolCompliance.passed ? "YES" : "NO"} (${r.toolCalls.length}c)`;
    const audStr = `${ev.harnessAudit.passed ? "PASS" : `ERR(${ev.harnessAudit.errorsCount})`} [${ev.harnessAudit.checksCount}e]`;
    const vetoStr = ev.vetoes.length ? `VETO(${ev.vetoes.length})` : "0";
    const defStr = ev.defects.length ? ev.defects.slice(0, 2).join("; ").replace(/\|/g, "/") : "PASS";
    lines.push(`| ${r.id} | ${r.pillar} | ${r.arenaWeight} | ${scStr} | ${ev.weightedPoints.toFixed(2)} | ${ev.numericSummary.passed}/${ev.numericSummary.total} | ${ev.assertionSummary.passed}/${ev.assertionSummary.total} | ${toolStr} | ${audStr} | ${vetoStr} | ${(r.durationMs / 1000).toFixed(1)}s | ${defStr} |`);
  }
  lines.push("");

  lines.push("## Detailed Diagnostics & Harness Audit Evidence");
  lines.push("");
  for (const r of results) {
    const ev = r.evaluation;
    lines.push(`### ${r.id} — ${r.title} (${ev.score.toFixed(2)} / 100, wt=${r.arenaWeight})`);
    lines.push(`- **Tools (${r.toolCalls.length}, err=${r.toolCalls.filter(t => t.state === "error").length})**: ${r.toolCalls.map(t => `${t.name}${t.args?.kind ? "." + t.args.kind : ""}[${t.state}]`).join(", ") || "none"}`);
    lines.push(`- **LLM**: ${r.telemetry?.llmCalls || 0} calls, ${(r.telemetry?.totalTokens || 0).toLocaleString()} tok, ${(r.durationMs / 1000).toFixed(1)}s`);
    lines.push(`- **Harness Audit (Eval)**: ${ev.harnessAudit.summary} (checks: ${ev.harnessAudit.checksRun.join(", ")})`);
    if (r.agentAudit) {
      lines.push(`- **Agent Stage A/B Audit**: ${JSON.stringify(r.agentAudit)}`);
    }
    lines.push(`- **Showcase**: skills=${(r.skills || []).map(s => s.id || s).join(",") || "none"} | debate=${Boolean(r.debate?.bull?.length)} | plan=${(r.plan?.items || []).filter(i => i.status === "done").length}/${(r.plan?.items || []).length} | charts=${(r.charts || []).map(c => c.type).join(",") || "none"}`);
    if (r.producedFiles.length) {
      lines.push(`- **Deliverables**: ${r.producedFiles.map(f => `${f.id}:${f.name}(${f.chars}c)`).join(", ")}`);
    }
    const errTools = r.toolCalls.filter(t => t.state === "error");
    if (errTools.length) {
      lines.push("- **Tool Errors**:");
      for (const et of errTools) lines.push(`  - \`${et.name}\` (${JSON.stringify(et.args).slice(0, 220)}): ${et.error}`);
    }
    if (ev.vetoes.length) {
      lines.push("- **HARD VETOES**:");
      for (const v of ev.vetoes) lines.push(`  - \`${v.id}\`: ${v.reason}`);
    }
    if (ev.defects.length) {
      lines.push("- **Defects**:");
      for (const d of ev.defects) lines.push(`  - ${d}`);
    } else {
      lines.push("- **Status**: All programmatic checks, Harness audit, and Hard-Veto gates passed.");
    }
    lines.push("");
  }
  return lines.join("\n");
}

/* ==================== --offline-smoke DETERMINISTIC SELF-TEST ==================== */

async function runOfflineSmoke() {
  console.log("[arena-smoke] Starting zero-API deterministic offline smoke test...");
  const gt = await computeAllGroundTruths();
  const tasks = buildArenaTasks(gt);

  // 1. Validate Arena Weights = 100 exact (35 + 35 + 30)
  const wA = tasks.filter(t => t.pillar === "A").reduce((s, t) => s + t.arenaWeight, 0);
  const wB = tasks.filter(t => t.pillar === "B").reduce((s, t) => s + t.arenaWeight, 0);
  const wC = tasks.filter(t => t.pillar === "C").reduce((s, t) => s + t.arenaWeight, 0);
  const totalW = wA + wB + wC;
  if (wA !== 35 || wB !== 35 || wC !== 30 || totalW !== 100) {
    throw new Error(`Arena pillar weights mismatch: A=${wA}, B=${wB}, C=${wC}, total=${totalW}`);
  }
  console.log(`[arena-smoke] Pillar weights OK: A=${wA}, B=${wB}, C=${wC}, Total=${totalW} (${tasks.length} tasks)`);

  // 2. Validate all 7 synthetic datasets parsed cleanly via FinStore
  const expectedRows = { ar1: 400, ar2: 300, ar3: 180, fe1: 2400, fe2a: 2820, fe2b: 180, fe3: 96 };
  for (const [k, expN] of Object.entries(expectedRows)) {
    const tbl = gt.tables[k];
    const actualN = tbl?.rows?.length ?? tbl?.rowCount ?? 0;
    if (actualN !== expN) {
      throw new Error(`Dataset ${k} row mismatch: got ${actualN}, expected ${expN}`);
    }
  }
  console.log(`[arena-smoke] All 7 synthetic CSV datasets parsed via FinStore.importFile: ${JSON.stringify(expectedRows)}`);

  // 3. Validate AR3 exact cleaning funnel deterministically
  const ar3Rows = gt.loaded.ar3.rows;
  const seenKey = new Set();
  const deduped = ar3Rows.filter(r => { const k = `${r.stkcd}|${r.year}`; if (seenKey.has(k)) return false; seenKey.add(k); return true; });
  const noFin = deduped.filter(r => Number(r.is_finance) !== 1);
  const noSt = noFin.filter(r => Number(r.is_st) !== 1);
  const clean = noSt.filter(r => r.patent_ln !== "" && r.patent_ln != null && r.digital_idx !== "" && r.digital_idx != null);
  if (deduped.length !== 174 || noFin.length !== 159 || noSt.length !== 147 || clean.length !== 138) {
    throw new Error(`AR3 attrition mismatch: ${ar3Rows.length}->${deduped.length}->${noFin.length}->${noSt.length}->${clean.length}`);
  }
  console.log("[arena-smoke] AR3 attrition funnel exact: 180 -> 174 -> 159 -> 147 -> 138");

  // 4. Validate Phase 1 Corporate Finance engines (must ALL pass right now!)
  const cfMustPass = [
    "finance.threeStatement", "finance.dcf", "finance.capitalStructure(const_debt)",
    "finance.capitalStructure(const_lev)", "finance.capitalBudgeting(multiIRR)",
    "finance.capitalBudgeting(compare)", "finance.realOptions(defer)",
    "finance.realOptions(abandon)", "finance.forensic(beneish)", "finance.credit(z_em)",
  ];
  for (const k of cfMustPass) {
    if (!gt.engineStatus[k]?.ok) {
      throw new Error(`Required CorpFin engine failed: ${k} -> ${gt.engineStatus[k]?.error}`);
    }
  }
  if (!gt.truths.cf1Stmt.allYearsBalanced || gt.truths.cf1Stmt.maxBalanceGap > 1e-6) {
    throw new Error(`CF1 3-statement balance break: maxBalanceGap=${gt.truths.cf1Stmt.maxBalanceGap}`);
  }
  const beneishScore = gt.truths.cf3Forensic?.periods?.[1]?.beneish?.mScore ?? gt.truths.cf3Forensic?.periods?.[1]?.beneishMScore;
  if (!(beneishScore > -1.78)) {
    throw new Error(`CF3 Beneish M-Score expected > -1.78 red-flag, got ${beneishScore}`);
  }
  console.log(`[arena-smoke] All 10 Corporate Finance ground truths verified: CF1 maxGap=0, Y1 Revolver=${gt.truths.cf1Stmt.years[0].balanceSheet.revolver}, Y5 Cash=${gt.truths.cf1Stmt.years[4].balanceSheet.cash}, CF3 Beneish M=${beneishScore} (> -1.78 redFlag)`);

  // 5. Report Stage 2 Econometric & Harness engine availability
  const econKeys = Object.keys(gt.engineStatus).filter(k => k.startsWith("analytics."));
  const econLive = econKeys.filter(k => gt.engineStatus[k].ok);
  const econPending = econKeys.filter(k => !gt.engineStatus[k].ok);
  console.log(`[arena-smoke] Econometric engines LIVE (${econLive.length}/${econKeys.length}): ${econLive.join(", ")}`);
  if (econPending.length) {
    console.log(`[arena-smoke] Econometric engines PENDING (${econPending.length}): ${econPending.map(k => `${k} (${gt.engineStatus[k].error})`).join("; ")}`);
  }
  const t = gt.truths;
  console.log(`[arena-smoke] DGP Ground Truth Summary:`);
  console.log(`  AR1: TWFE=${t.ar1Twfe?.xTerm?.coef?.toFixed?.(4) ?? t.ar1Twfe?.terms?.[0]?.coef?.toFixed?.(4)}, 2WaySE=${t.ar1Twoway?.xTerm?.se?.toFixed?.(4)}, CSDID=${t.ar1Csdid?.overallAtt?.coef?.toFixed?.(4)}, SunAb=${t.ar1Sunab?.overallAtt?.coef?.toFixed?.(4)}, BaconForbid=${t.ar1Bacon?.forbiddenWeightPct?.toFixed?.(2)}%, OsterDelta=${t.ar1Oster?.delta?.exact?.toFixed?.(3)}`);
  console.log(`  AR2: OLS=${t.ar2Iv?.olsTerm?.coef?.toFixed?.(4)}, 2SLS=${t.ar2Iv?.stage2Term?.coef?.toFixed?.(4)}, EffF=${t.ar2Iv?.effectiveF?.toFixed?.(2)}, AR_CI=${JSON.stringify(t.ar2Iv?.andersonRubin?.ci95)} (${t.ar2Iv?.andersonRubin?.ci95Type}), EBalATT=${t.ar2Ebal?.weightedEstimate?.coef?.toFixed?.(4)}, PSM_ATT=${t.ar2Psm?.att?.coef?.toFixed?.(4)}`);
  console.log(`  FE1: HML=${t.fe1Sort?.longShort?.meanRet?.toFixed?.(5)} (t=${t.fe1Sort?.longShort?.tNW?.toFixed?.(2)}), GRS_F=${t.fe1Sort?.grs?.grsF?.toFixed?.(3)} (p=${t.fe1Sort?.grs?.p?.toFixed?.(4)}), Shanken1+c=${t.fe1Fmb?.shankenFactor?.toFixed?.(4)}`);
  console.log(`  FE2: CAAR=${t.fe2Event?.caar?.mean?.toFixed?.(5)} (BMP_t=${t.fe2Event?.caar?.tBMP?.toFixed?.(2)}), GARCH_pers=${t.fe2Garch?.persistence?.toFixed?.(4)}, EG_tau=${t.fe2Coint?.egTest?.tauStat?.toFixed?.(3)} (coint5%=${t.fe2Coint?.egTest?.cointegratedAt5Pct}), ECM_HL=${t.fe2Coint?.ecm?.halfLifePeriods?.toFixed?.(2)}`);
  console.log(`  FE3: FF3_alpha=${t.fe3Ts?.alpha?.perPeriod?.toFixed?.(5)} (t_HAC=${t.fe3Ts?.alpha?.tHac?.toFixed?.(2)}), DW=${t.fe3Ts?.durbinWatson?.toFixed?.(3)}, R2=${t.fe3Ts?.r2?.toFixed?.(4)}, GrangerP=${t.fe3Ts?.granger?.p?.toFixed?.(4)}`);

  // 6. Validate Hard-Veto Gates + FinHarness.auditDocument on adversarial vs clean mock drafts
  const ar3Task = tasks.find(t => t.id === "AR3");
  const fakeDoiCheck = evaluateHardVetoesAndHarness(
    ar3Task,
    { toolCalls: [], producedFiles: [] },
    "According to Smith (2025), DOI 10.1016/j.jfineco.2025.999999 proves causality. TODO: add table."
  );
  const vetoIds = new Set(fakeDoiCheck.vetoes.map(v => v.id));
  if (!vetoIds.has("V3_citation_url_hallucination") || !vetoIds.has("V5_delivery_or_placeholder")) {
    throw new Error(`Hard-Veto self-test failed: expected V3 & V5, got ${[...vetoIds].join(",")}`);
  }
  const cleanCheck = evaluateHardVetoesAndHarness(
    tasks.find(t => t.id === "FE3"),
    { toolCalls: [{ name: "papers", state: "done", rawResult: { items: [{ doi: "10.1093/rfs/hhn053" }] } }], producedFiles: [] },
    "> [!SUMMARY]\n引用 Petersen (2009) DOI 10.1093/rfs/hhn053，FF3 回归样本量 N = 96，R² = 0.85。\n> [!RISK]\n样本为月度序列，须关注结构断点。"
  );
  if (cleanCheck.vetoes.length !== 0) {
    throw new Error(`Clean mock draft triggered unexpected vetoes: ${JSON.stringify(cleanCheck.vetoes)}`);
  }
  const harnessChecks = cleanCheck.harnessAudit.checksRun || [];
  console.log(`[arena-smoke] Hard-Veto self-test PASS (caught V3+V5 on adversarial draft; 0 vetoes on clean draft; FinHarness engines active=${harnessChecks.length}: ${harnessChecks.join(", ")})`);
  console.log(`[arena-smoke] FinSkills loaded: ${Boolean(globalThis.FinSkills)}`);
  console.log("[arena-smoke] ALL OFFLINE SMOKE CHECKS PASSED!");
}

/* ==================== MAIN ==================== */

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.offlineSmoke) {
    await runOfflineSmoke();
    return;
  }

  const gt = await computeAllGroundTruths();
  const allTasks = buildArenaTasks(gt);

  let selected = allTasks;
  if (opts.tasks && opts.tasks.toLowerCase() !== "all") {
    const tokens = opts.tasks.split(",").map(s => s.trim().toUpperCase()).filter(Boolean);
    selected = allTasks.filter(t => tokens.some(tok => t.id === tok || t.pillar === tok || t.id.startsWith(tok)));
    if (!selected.length) throw new Error(`No arena tasks matched --tasks=${opts.tasks}`);
  }

  let prevData = null;
  if (opts.compare) {
    try { prevData = JSON.parse(await readFile(opts.compare, "utf8")); } catch {}
  }
  const prevById = prevData ? new Map((prevData.results || []).map(r => [r.id, r])) : null;

  const endpoint = await resolveLiveApiEndpoint();
  const cleanup = () => {
    if (endpoint.ownedServer && !endpoint.ownedServer.killed) {
      try { endpoint.ownedServer.kill(); } catch {}
    }
  };
  process.once("exit", cleanup);
  process.once("SIGINT", () => { cleanup(); process.exit(130); });
  process.once("SIGTERM", () => { cleanup(); process.exit(143); });

  console.log(`[arena] Round ${opts.round} | model=${endpoint.model} | tasks=${selected.map(t => t.id).join(",")} | concurrency=${opts.concurrency}`);
  let results;
  try {
    results = await runPool(selected, opts.concurrency, async (task, idx) => {
      console.log(`[arena] (${idx + 1}/${selected.length}) START ${task.id} (${task.pillarName})`);
      const res = await runSingleArenaTask(task, endpoint, opts);
      const ev = res.evaluation;
      console.log(`[arena] DONE  ${task.id}: ${ev.score.toFixed(2)}/100 (wt ${ev.weightedPoints}/${task.arenaWeight}) | num=${ev.numericSummary.passed}/${ev.numericSummary.total} | assert=${ev.assertionSummary.passed}/${ev.assertionSummary.total} | vetoes=${ev.vetoes.length} | ${(res.durationMs / 1000).toFixed(1)}s`);
      return res;
    });
  } finally {
    cleanup();
  }

  const summary = summarizeArena(results);
  const safeRound = String(opts.round).replace(/[^A-Za-z0-9._-]+/g, "-");
  await mkdir(opts.outDir, { recursive: true });
  const jsonPath = path.join(opts.outDir, `arena-round-${safeRound}.json`);
  const mdPath = path.join(opts.outDir, `arena-round-${safeRound}.md`);

  const payload = {
    arena: "Beat-WorkBuddy 3-Domain Financial Harness Arena",
    round: opts.round,
    date: new Date().toISOString(),
    model: endpoint.model,
    summary,
    results,
  };
  const md = renderArenaMarkdown({
    round: opts.round,
    model: endpoint.model,
    results,
    summary,
    prevSummary: prevData?.summary || null,
    prevById,
  });

  await writeFile(jsonPath, JSON.stringify(payload, null, 2), "utf8");
  await writeFile(mdPath, md, "utf8");
  console.log(`\n[arena] Round ${opts.round} COMPLETE: ${summary.normalizedScore.toFixed(2)} / 100 | Vetoes=${summary.totalVetoes} | Target(>=96 & 0 vetoes): ${summary.targetPassed ? "PASS" : "FAIL"}`);
  console.log(`[arena] Saved JSON: ${jsonPath}`);
  console.log(`[arena] Saved Report: ${mdPath}`);
}

main().catch(err => {
  console.error("[arena] FATAL:", err);
  process.exit(1);
});
