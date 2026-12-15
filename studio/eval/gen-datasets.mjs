#!/usr/bin/env node
/**
 * Reproducible synthetic dataset generator for Findex Wave 2 Full-Spectrum
 * Financial & Financial Econometrics Self-Evaluation Benchmark.
 * Zero external dependencies (Node.js >= 20 ESM).
 *
 * Generates:
 *   - studio/eval/datasets/e01_firms_raw.csv
 *   - studio/eval/datasets/e01_city_policy.csv
 *   - studio/eval/datasets/e02_credit_iv.csv
 *   - studio/eval/datasets/e03_ff3_returns.csv
 *   - studio/eval/datasets/e12_corp_fin.csv
 *   - studio/eval/datasets/e12_green_policy.csv
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, "datasets");

function makeRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state + 0.5) / 4294967296;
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
    v = rng();
    const r = Math.sqrt(-2 * Math.log(u));
    spare = r * Math.sin(2 * Math.PI * v);
    return r * Math.cos(2 * Math.PI * v);
  };
}

function toCsv(columns, rows) {
  const esc = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.join(","), ...rows.map((r) => columns.map((c) => esc(r[c])).join(","))].join("\n") + "\n";
}

/* ==================== E01: Panel DID Multi-Table (Firms + City Policy) ==================== */
function generateE01() {
  const rng = makeRng(20261201);
  const randn = makeNormal(rng);
  const years = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023];
  const nCities = 16;
  const nFirms = 80;
  const industries = ["智能装备", "数字软件", "新能源材", "医药生物"];

  // City-year policy table (m:1 target, integer city_id 1..16)
  const cityCols = ["city_id", "year", "policy_active", "city_gdp_growth"];
  const cityRows = [];
  const cityPolicyMap = new Map();
  const cityGdpMap = new Map();
  const cityFe = new Map();

  for (let c = 1; c <= nCities; c++) {
    const treatedCity = c <= 8 ? 1 : 0;
    cityFe.set(c, randn() * 0.25);
    for (const yr of years) {
      const policy = treatedCity && yr >= 2020 ? 1 : 0;
      const gdp = Number((5.2 + 0.15 * (yr - 2016) - (yr === 2020 ? 2.1 : 0) + 0.35 * treatedCity + randn() * 0.65).toFixed(3));
      cityPolicyMap.set(`${c}-${yr}`, policy);
      cityGdpMap.set(`${c}-${yr}`, gdp);
      cityRows.push({
        city_id: c,
        year: yr,
        policy_active: policy,
        city_gdp_growth: gdp,
      });
    }
  }

  // Firm-year raw table (dirty city_code " 01 ", duplicate rows, empty/constant columns, extreme outliers)
  const firmCols = ["firm_id", "year", "city_code", "industry", "size", "lev", "cashflow", "tfp", "temp_note", "const_flag"];
  const firmRows = [];
  const yearFx = { 2016: -0.22, 2017: -0.10, 2018: 0.02, 2019: 0.14, 2020: -0.35, 2021: 0.18, 2022: 0.28, 2023: 0.36 };

  for (let f = 1; f <= nFirms; f++) {
    const firmId = String(f).padStart(6, "0");
    const cityNum = ((f - 1) % nCities) + 1;
    const cityCodeDirty = ` ${String(cityNum).padStart(2, "0")} `;
    const industry = industries[(f - 1) % industries.length];
    const firmFe = randn() * 0.85;
    const baseSize = 21.5 + randn() * 0.9;
    const baseLev = 0.42 + randn() * 0.09;

    for (const yr of years) {
      const t = yr - 2016;
      const policy = cityPolicyMap.get(`${cityNum}-${yr}`);
      const gdp = cityGdpMap.get(`${cityNum}-${yr}`);
      const size = baseSize + 0.08 * t + randn() * 0.18;
      const lev = Math.max(0.10, Math.min(0.85, baseLev + 0.015 * (size - 21.5) + randn() * 0.04));
      const cashflow = 0.065 + 0.012 * (size - 21.5) - 0.045 * lev + randn() * 0.022;
      // Sharp parallel pre-trend (zero pre-shock differential), clean +0.48 causal DID effect (ramping slightly over post)
      const dynLift = policy ? (yr === 2020 ? 0.38 : yr === 2021 ? 0.48 : yr === 2022 ? 0.54 : 0.56) : 0;
      const tfp =
        5.20 +
        dynLift +
        0.28 * (size - 21.5) -
        0.95 * lev +
        2.10 * cashflow +
        0.045 * gdp +
        firmFe +
        cityFe.get(cityNum) +
        yearFx[yr] +
        randn() * 0.24;

      firmRows.push({
        firm_id: firmId,
        year: yr,
        city_code: cityCodeDirty,
        industry,
        size: size.toFixed(4),
        lev: lev.toFixed(4),
        cashflow: cashflow.toFixed(4),
        tfp: tfp.toFixed(4),
        temp_note: "",
        const_flag: "RAW_V1",
      });
    }
  }

  // Inject 4 extreme outliers (tests 1%/99% winsorization) & 4 missing cells
  firmRows[19].tfp = (Number(firmRows[19].tfp) + 19.5).toFixed(4);
  firmRows[173].tfp = (Number(firmRows[173].tfp) - 16.8).toFixed(4);
  firmRows[388].tfp = (Number(firmRows[388].tfp) + 21.2).toFixed(4);
  firmRows[512].size = (Number(firmRows[512].size) + 14.0).toFixed(4);
  firmRows[64].cashflow = "";
  firmRows[245].tfp = "";
  firmRows[411].lev = "";

  // Inject 4 exact duplicate (firm_id, year) rows (tests deduplication)
  firmRows.push({ ...firmRows[12] }, { ...firmRows[125] }, { ...firmRows[305] }, { ...firmRows[490] });

  return {
    firmsCsv: toCsv(firmCols, firmRows),
    cityCsv: toCsv(cityCols, cityRows),
  };
}

/* ==================== E02: Instrumental Variables (2SLS / Endogeneity) ==================== */
function generateE02() {
  const rng = makeRng(20261202);
  const randn = makeNormal(rng);
  const cols = ["firm_id", "year", "fintech_credit", "branch_distance_iv", "size", "lev", "age", "invest_eff"];
  const rows = [];
  const years = [2018, 2019, 2020, 2021, 2022, 2023];
  const nFirms = 80;
  const yearFx = { 2018: -0.15, 2019: -0.05, 2020: -0.30, 2021: 0.12, 2022: 0.16, 2023: 0.22 };

  for (let f = 1; f <= nFirms; f++) {
    const firmId = `C${String(f).padStart(3, "0")}`;
    const firmFe = randn() * 0.70;
    const baseSize = 21.0 + randn() * 0.85;
    const baseAge = 5 + Math.floor(rng() * 14);
    for (const yr of years) {
      const t = yr - 2018;
      const size = baseSize + 0.07 * t + randn() * 0.20;
      const lev = Math.max(0.10, Math.min(0.85, 0.44 + 0.02 * (size - 21) + randn() * 0.08));
      const age = Math.log(baseAge + t + 1);
      // Exogenous instrument Z (strong first-stage relevance, zero direct effect on Y)
      const z = 1.5 + 0.22 * t + randn() * 0.95;
      // Unobserved firm-year omitted shock u_it driving BOTH fintech_credit AND invest_eff (severe positive OLS bias!)
      const u = randn() * 0.85;
      const x = 1.20 + 0.62 * z + 0.18 * (size - 21) - 0.50 * lev + 0.30 * firmFe + 0.75 * u + randn() * 0.45;
      // True causal slope on fintech_credit = 0.35; OLS will be biased upward to ~0.72!
      const y =
        2.40 +
        0.35 * x +
        0.24 * (size - 21) -
        0.80 * lev +
        0.15 * age +
        firmFe +
        yearFx[yr] +
        0.85 * u +
        randn() * 0.38;

      rows.push({
        firm_id: firmId,
        year: yr,
        fintech_credit: x.toFixed(4),
        branch_distance_iv: z.toFixed(4),
        size: size.toFixed(4),
        lev: lev.toFixed(4),
        age: age.toFixed(4),
        invest_eff: y.toFixed(4),
      });
    }
  }
  return toCsv(cols, rows);
}

/* ==================== E03: Time-Series Fama-French 3-Factor + AR(1)/GARCH(1,1) ==================== */
function generateE03() {
  const rng = makeRng(20261203);
  const randn = makeNormal(rng);
  const cols = ["month", "port_ret", "rf", "port_excess", "mkt_rf", "smb", "hml"];
  const rows = [];
  const T = 180; // 15 years monthly: 2011-01 to 2025-12

  // AR(1) + GARCH(1,1) residual process so both Ljung-Box and ARCH-LM reject cleanly
  // and Newey-West HAC SE clearly exceeds classical/HC1 SE!
  let sigma2 = 0.00020;
  let prevE = 0;
  const omega = 0.000018;
  const archA = 0.28;
  const garchB = 0.60;
  const phi = 0.50;

  for (let i = 0; i < T; i++) {
    const yr = 2011 + Math.floor(i / 12);
    const mo = (i % 12) + 1;
    const month = `${yr}-${String(mo).padStart(2, "0")}`;
    const rf = 0.0020; // 2.40% annual
    const mktRf = 0.0065 + randn() * 0.044;
    const smb = 0.0018 + randn() * 0.026;
    const hml = 0.0012 + randn() * 0.028;

    const z = randn();
    const innov = Math.sqrt(sigma2) * z;
    // Inject 2 realistic volatility episodes (months 48-54 and 110-116) to accentuate volatility clustering
    const shockBoost = (i >= 48 && i <= 54) || (i >= 110 && i <= 116) ? 1.85 : 1.0;
    const e = phi * prevE + innov * shockBoost;
    sigma2 = omega + archA * (innov * shockBoost) ** 2 + garchB * sigma2;
    prevE = e;

    const portExcess = 0.0092 + 1.15 * mktRf + 0.45 * smb - 0.30 * hml + e;
    const portRet = portExcess + rf;

    rows.push({
      month,
      port_ret: portRet.toFixed(6),
      rf: rf.toFixed(6),
      port_excess: portExcess.toFixed(6),
      mkt_rf: mktRf.toFixed(6),
      smb: smb.toFixed(6),
      hml: hml.toFixed(6),
    });
  }
  return toCsv(cols, rows);
}

/* ==================== E12: End-to-End Multi-Table Empirical + Organize + Turn-1 Delivery ==================== */
function generateE12() {
  const rng = makeRng(20261212);
  const randn = makeNormal(rng);
  const years = [2019, 2020, 2021, 2022, 2023, 2024];
  const nFirms = 60;
  const yearFx = { 2019: 0.05, 2020: -0.25, 2021: -0.10, 2022: -0.18, 2023: -0.32, 2024: -0.45 };

  const finCols = ["stkcd", "year", "polluting", "soe", "size", "lev", "roa", "debt_cost"];
  const polCols = ["stock_code", "year", "green_credit_did", "esg_score"];
  const finRows = [];
  const polRows = [];

  for (let f = 1; f <= nFirms; f++) {
    const codeInt = 600000 + f;
    const stkcd = String(codeInt); // 6-digit string
    const polluting = f <= 30 ? 1 : 0;
    const soe = f % 2 === 0 ? 1 : 0;
    const firmFe = randn() * 0.55;
    const baseSize = 22.0 + randn() * 0.90;

    for (const yr of years) {
      const t = yr - 2019;
      const did = polluting && yr >= 2022 ? 1 : 0;
      const size = baseSize + 0.06 * t + randn() * 0.16;
      const lev = Math.max(0.15, Math.min(0.85, 0.46 + 0.04 * soe + 0.02 * (size - 22) + randn() * 0.06));
      const roa = 0.052 - 0.03 * lev + 0.008 * (size - 22) + randn() * 0.016;
      const esg = Math.max(20, Math.min(95, 58 - 8 * polluting + 4.5 * did + 1.8 * t + randn() * 5.0));
      // Heterogeneity: non-SOE polluting firms face +0.95pp debt cost rise vs +0.35pp for SOEs (avg ~+0.65pp)
      const effect = did ? (soe ? 0.35 : 0.95) : 0;
      const debtCost =
        4.60 +
        effect -
        0.22 * (size - 22) +
        2.40 * lev -
        6.50 * roa +
        firmFe +
        yearFx[yr] +
        randn() * 0.22;

      finRows.push({
        stkcd,
        year: yr,
        polluting,
        soe,
        size: size.toFixed(4),
        lev: lev.toFixed(4),
        roa: roa.toFixed(4),
        debt_cost: debtCost.toFixed(4),
      });
      polRows.push({
        stock_code: `SH${codeInt}`, // Intentionally prefixed so stock6/digits normalization is tested!
        year: yr,
        green_credit_did: did,
        esg_score: esg.toFixed(2),
      });
    }
  }

  // Inject 2 extreme outliers in debt_cost to exercise 1%/99% winsorization cleanly
  finRows[21].debt_cost = "24.8000";
  finRows[215].debt_cost = "0.1200";

  return {
    corpFinCsv: toCsv(finCols, finRows),
    greenPolCsv: toCsv(polCols, polRows),
  };
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const e01 = generateE01();
  const e02 = generateE02();
  const e03 = generateE03();
  const e12 = generateE12();

  const files = [
    ["e01_firms_raw.csv", e01.firmsCsv],
    ["e01_city_policy.csv", e01.cityCsv],
    ["e02_credit_iv.csv", e02],
    ["e03_ff3_returns.csv", e03],
    ["e12_corp_fin.csv", e12.corpFinCsv],
    ["e12_green_policy.csv", e12.greenPolCsv],
  ];

  for (const [name, content] of files) {
    const full = path.join(OUT_DIR, name);
    await writeFile(full, content, "utf8");
    const lines = content.trim().split("\n").length - 1;
    console.log(`Generated ${name} (${lines} rows, ${content.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
