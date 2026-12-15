#!/usr/bin/env node
/**
 * Findex Wave 16 — Ultimate Zero-Server Offline Chromium `file://` Execution Proof (Harness v4.1)
 * Zero external dependencies (Node.js >= 24 ESM + built-in WebSocket CDP + local Chrome/Edge).
 *
 * Launches real headless Chrome directly against `file:///C:/WORK/Findex/Findex.html`
 * (ZERO Node server, ZERO internet) and executes via CDP Runtime.evaluate INSIDE Chromium:
 *   1. All 13+ Institutional Corporate Finance Engines (incl. Snowball 5000x252 in-browser V8 timing!)
 *   2. All 15 Crown-Jewel Econometrics & Quant Engines (incl. Young 2019 ritest 300-perm V8 timing!)
 *   3. All 8 Live-Formula Wall Street `.xlsx` Workbooks (`buildModelSheets` + `exportXlsx` PK ZIP + `FinData.parseXLSX` round-trip!)
 *   4. All 6 Academic & Deal-Room Export Formats (`.tex`, `.docx` PK ZIP, `.do`, `.R`, `.py`, `exportAuditMarkdown`)
 *   5. Bit-for-Bit Cross-Runtime Determinism Proof:
 *      Identical 22-skill routing + FactLedger v4.1 + 14-engine audit + exportCertificate
 *      executed in BOTH offline Chromium `file://` AND Node.js -> exact 16-char hex hash equality!
 *      Plus 0 console errors, 0 page errors, and LingeringTestChrome = 0!
 *
 * Outputs:
 *   - studio/eval/offline-chrome-exec-v41.md
 *   - studio/eval/offline-chrome-exec-v41.json
 *
 * Usage:
 *   node studio/eval/harness-v41-offline-chrome-exec.mjs
 */

import path from "node:path";
import net from "node:net";
import os from "node:os";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";

const execFileAsync = promisify(execFile);

// Load Node-side Findex modules ONLY for Phase 5 cross-runtime determinism hash comparison!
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
const FINDEX_HTML = path.join(REPO_ROOT, "Findex.html");
const FINDEX_FILE_URL = pathToFileURL(FINDEX_HTML).href;

/* ==================== CHROME BINARY & MINIMAL ZERO-DEP CDP CLIENT ==================== */

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter(Boolean);
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  throw new Error("No Chrome/Edge executable found on this machine.");
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const port = srv.address()?.port || 9229;
      srv.close(() => resolve(port));
    });
  });
}

async function waitForDevToolsTarget(port, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find(t => t.type === "page" && t.webSocketDebuggerUrl);
        if (page) return page;
      }
    } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for Chrome CDP on port ${port}`);
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.consoleErrors = [];
    this.pageExceptions = [];
    this.logErrors = [];
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("WebSocket connect timeout")), 10000);
      this.ws.addEventListener("open", () => { clearTimeout(t); resolve(); });
      this.ws.addEventListener("error", err => { clearTimeout(t); reject(new Error(`WebSocket error: ${err?.message || "failed"}`)); });
    });
    this.ws.addEventListener("message", ev => {
      let msg;
      try { msg = JSON.parse(String(ev.data)); } catch { return; }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`CDP ${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
        return;
      }
      if (msg.method === "Runtime.exceptionThrown") {
        const d = msg.params?.exceptionDetails || {};
        this.pageExceptions.push(d.exception?.description || d.text || JSON.stringify(d));
      } else if (msg.method === "Runtime.consoleAPICalled" && msg.params?.type === "error") {
        const txt = (msg.params.args || []).map(a => a.description || a.value || "").join(" ");
        this.consoleErrors.push(txt);
      } else if (msg.method === "Log.entryAdded" && msg.params?.entry?.level === "error") {
        this.logErrors.push(msg.params.entry.text || JSON.stringify(msg.params.entry));
      }
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout on ${method}`));
        }
      }, 60000);
      this.pending.set(id, {
        resolve: val => { clearTimeout(timer); resolve(val); },
        reject: err => { clearTimeout(timer); reject(err); },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (res?.exceptionDetails) {
      const d = res.exceptionDetails;
      throw new Error(`Browser Runtime Exception: ${d.exception?.description || d.text || JSON.stringify(d)}`);
    }
    return res?.result?.value;
  }

  close() {
    try { this.ws?.close(); } catch {}
  }
}

/* ==================== SUITE RECORDER ==================== */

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

/* ==================== SHARED CROSS-RUNTIME DETERMINISM WORKLOAD ==================== */

// This exact self-contained function executes identically inside Chromium file:// AND inside Node.js!
function runCrossRuntimeDeterminismWorkload() {
  const skillsCount = FinSkills.CATALOG.length;
  const routes = {
    varExact: FinSkills.routeSkills("请估计三变量 VAR(2) 脉冲响应与方差分解").activeIds,
    varRisk: FinSkills.routeSkills("请计算 99% VaR 与 CVaR 风险价值").activeIds,
    sotpEva: FinSkills.routeSkills("请完成集团 SOTP 分部加总估值与 EVA 五因素杜邦分析").activeIds,
    gmmRi: FinSkills.routeSkills("请运行 Blundell-Bond System GMM 与随机化推断 ritest 复现代码").activeIds,
  };

  const ledger = FinHarness.createFactLedger();
  ledger.record("finance", { kind: "sotp" }, {
    kind: "sotp", grossSegmentEV: 8000, corpOverheadDrag: 800, nonOperatingAssets: 500,
    totalEV: 7700, preDiscountEquity: 6400, holdcoDiscountPct: 15, postDiscountEquity: 5440,
    impliedSharePrice: { low: 22.313, mid: 27.2, high: 32.087 },
  });
  ledger.record("finance", { kind: "eva" }, {
    kind: "eva", nopat: 240, investedCapital: 1600, roic: 0.15, wacc: 0.09, valueSpread: 0.06, eva: 96, valueCreator: true,
  });
  ledger.record("finance", { kind: "debtSizing" }, {
    kind: "debtSizing", inputs: { ebitda: 200 }, bindingCovenant: "maxTotalLeverage",
    maxTotalDebtCapacity: 900, maxSeniorDebtCapacity: 600, incrementalDebtHeadroom: 500,
    covenantCapacities: { byTotalLeverage: 900, bySeniorLeverage: 600, byInterestCoverage: 1025.64, byFccr: 1043.48, byDscr: 1086.96 },
  });
  ledger.record("estimate", { model: "gmm", variant: "system" }, {
    model: "gmm", variant: "system", nObs: 800, groupCount: 100, instrumentCount: 12,
    gamma: 0.651, adjustmentSpeed: 0.349, ar1P: 0.0002, ar2P: 0.612, hansenP: 0.345,
  });
  ledger.record("robustness", { kind: "ri" }, {
    kind: "ri", observedCoef: 1.42, convP: 0.004, riPValue: 0.0067, nPerms: 300, clusterLevel: true, divergenceFlag: false,
  });

  const cleanDoc = [
    "# 跨运行时确定性审计与证书核验报告",
    "",
    "> [!SUMMARY] 核心数值与诊断",
    "> 集团 SOTP 净企业价值 Total EV = 7,700 百万美元，按 15% 集团折价后股权价值 5,440 百万美元（每股 27.20 美元）；公司 ROIC 15.0% 高于 WACC 9.0%，创造正向 EVA = 96 百万美元；绑定契约下最大总债务容量 900 百万美元；System GMM（AR2 p = 0.612，Hansen J p = 0.345）与随机化推断（RI p = 0.0067）均稳健有效。",
    "",
    "> [!RISK] 风险提示",
    "> 估值结果对集团折价率与杠杆契约敏感。",
  ].join("\n");

  const audit = FinHarness.auditDocument(cleanDoc, {
    factLedger: ledger,
    toolsUsed: ["finance", "estimate", "robustness"],
  });
  const cert = ledger.exportCertificate(audit, {
    persona: "composite",
    timestamp: "2026-12-13T00:00:00.000Z",
  });
  return {
    skillsCount,
    routes,
    auditPassed: audit.passed,
    auditErrors: (audit.errors || []).length,
    engineCount: (audit.engineReport || []).length,
    certVersion: cert.version,
    fingerprint: cert.fingerprint,
    ledgerStats: ledger.stats(),
  };
}

/* ==================== MAIN EXECUTOR ==================== */

async function main() {
  const startedAt = Date.now();
  const chromeBin = findChromeBinary();
  const cdpPort = await getFreePort();
  const userDataDir = await mkdtemp(path.join(os.tmpdir(), "findex-offline-cdp-"));

  console.log(`[offline-chrome] Launching Chromium against ${FINDEX_FILE_URL}`);
  console.log(`[offline-chrome] Binary: ${chromeBin} | CDP port: ${cdpPort} | Zero server, zero internet!`);

  const chromeProc = spawn(chromeBin, [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--disable-background-networking",
    "--disable-sync",
    "--allow-file-access-from-files",
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${userDataDir}`,
    "--window-size=1440,900",
    FINDEX_FILE_URL,
  ], { stdio: ["ignore", "pipe", "pipe"] });

  let cdp = null;
  const suites = [];

  try {
    const target = await waitForDevToolsTarget(cdpPort, 15000);
    cdp = new CDPClient(target.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Log.enable");

    // Wait for Findex.html globals to be fully loaded & initialized inside file:// origin
    const bootState = await cdp.evaluate(`(async () => {
      const t0 = performance.now();
      while (performance.now() - t0 < 10000) {
        if (window.FinAnalytics && window.FinDeskTools && window.FinFiles && window.FinData && window.FinSkills && window.FinHarness) {
          break;
        }
        await new Promise(r => setTimeout(r, 50));
      }
      return {
        protocol: location.protocol,
        href: location.href,
        hasBufferGlobal: typeof window.Buffer !== "undefined",
        hasRequireGlobal: typeof window.require !== "undefined",
        hasProcessGlobal: typeof window.process !== "undefined",
        globals: {
          FinAnalytics: Boolean(window.FinAnalytics),
          FinDeskTools: Boolean(window.FinDeskTools),
          FinFiles: Boolean(window.FinFiles),
          FinData: Boolean(window.FinData),
          FinSkills: Boolean(window.FinSkills),
          FinHarness: Boolean(window.FinHarness),
          FinDeskAgent: Boolean(window.FinDeskAgent),
        },
        skillsCount: window.FinSkills?.CATALOG?.length || 0,
        engineCount: Object.keys(window.FinHarness?.ENGINE_LABELS || {}).length,
      };
    })()`);

    console.log(`[offline-chrome] Booted in real Chromium: protocol=${bootState.protocol}, Buffer=${bootState.hasBufferGlobal}, require=${bootState.hasRequireGlobal}, process=${bootState.hasProcessGlobal}, skills=${bootState.skillsCount}, engines=${bootState.engineCount}`);

    /* ==================== PHASE 1: ALL CORPORATE FINANCE ENGINES INSIDE CHROMIUM ==================== */
    console.log("\n=== PHASE 1: All 13+ Corporate Finance Engines INSIDE Offline Chromium file:// ===");
    const rec1 = makeSuiteRecorder("P1", "All 13+ Institutional Corporate Finance Engines Inside Offline Chromium");

    const corpfinOut = await cdp.evaluate(`(async () => {
      const ctx = { tables: new Map(), recipes: [], signal: new AbortController().signal, files: new Map(), modelRegistry: new Map() };
      const run = async (name, fn) => {
        const t0 = performance.now();
        const val = await fn();
        return { ms: Number((performance.now() - t0).toFixed(2)), val };
      };

      const stmt = await run("threeStatement", () => FinDeskTools.execute("finance", {
        kind: "threeStatement", years: 3,
        base: { revenue: 1000, cash: 80, receivables: 140, inventory: 90, ppe: 500, otherAssets: 40, payables: 95, debt: 260, otherLiabilities: 45, equity: 450 },
        assumptions: { revenueGrowth: [0.12, 0.10, 0.08], cogsPct: 0.58, sgaPct: 0.15, rdPct: 0.04, daPctOfRev: 0.05, capexPctOfRev: [0.08, 0.07, 0.06], dsoDays: 50, dioDays: 55, dpoDays: 50, taxRate: 0.25, interestRate: 0.05, cashYield: 0.015, useAvgBalanceInterest: true, dividendPayoutPct: 0.20, mandatoryDebtRepayment: [20, 20, 20], minCash: 60, revolverRate: 0.06, autoSweepRevolver: true },
      }, ctx));

      const dcf = await run("dcf", () => FinDeskTools.execute("finance", {
        kind: "dcf", cashflows: [105, 120, 138, 155, 172], rate: 0.085, terminalGrowth: 0.025, debt: 260, cash: 80, shares: 100,
      }, ctx));

      const capStruct = await run("capitalStructure", () => FinDeskTools.execute("finance", {
        kind: "capitalStructure",
        leveredBeta: 1.30, currentDE: 0.50, targetDE: 1.00, taxRate: 0.25, rf: 0.03, erp: 0.06, costOfDebt: 0.055,
        unleveredValue: 1200, debt: 400, taxShieldConvention: "constant_leverage", pvDistressCost: 18, issuanceCost: 6,
      }, ctx));

      const capBud = await run("capitalBudgeting", () => FinDeskTools.execute("finance", {
        kind: "capitalBudgeting", discountRate: 0.10, financeRate: 0.08, reinvestRate: 0.10,
        projects: [{ name: "A_3Y", cashflows: [-1000, 500, 500, 500] }, { name: "B_5Y", cashflows: [-1000, 340, 340, 340, 340, 340] }],
      }, ctx));
      const capBudMulti = await run("capitalBudgeting_multiIrr", () => FinDeskTools.execute("finance", {
        kind: "capitalBudgeting", cashflows: [-100, 230, -132], discountRate: 0.10, financeRate: 0.08, reinvestRate: 0.10,
      }, ctx));

      const realOpt = await run("realOptions", () => FinDeskTools.execute("finance", {
        kind: "realOptions", optionType: "defer", projectPv: 100, capex: 110, vol: 0.30, rate: 0.04, divYield: 0, years: 2, steps: 100, american: true,
      }, ctx));

      const forensic = await run("forensic", () => FinDeskTools.execute("finance", {
        kind: "forensic",
        periods: [
          { period: "2024", revenue: 500, cogs: 300, sga: 65, depreciation: 28, netIncome: 55, ocf: 60, capex: 20, ar: 65, inventory: 50, ap: 48, currentAssets: 210, ppe: 220, totalAssets: 490, currentLiabilities: 110, longTermDebt: 100 },
          { period: "2025", revenue: 720, cogs: 490, sga: 82, depreciation: 24, netIncome: 82, ocf: 14, capex: 30, ar: 185, inventory: 95, ap: 52, currentAssets: 340, ppe: 235, totalAssets: 740, currentLiabilities: 195, longTermDebt: 210 },
        ],
      }, ctx));

      const snowball = await run("monteCarlo_snowball", () => FinDeskTools.execute("finance", {
        kind: "monteCarlo", mode: "snowball", spot: 100, knockOutPct: 1.03, knockInPct: 0.80, couponRate: 0.15, rate: 0.025, vol: 0.22, years: 1, steps: 252, paths: 5000, seed: 42,
      }, ctx));

      const lbo = await run("lbo", () => FinDeskTools.execute("finance", {
        kind: "lbo", entryEbitda: 150, entryMultiple: 8.0, exitMultiple: 8.5, debtPct: 0.60, debtRate: 0.075, taxRate: 0.25, years: 5, ebitdaGrowth: 0.07, daPctOfEbitda: 0.20, capexPctOfEbitda: 0.18, cashSweepPct: 1.0,
      }, ctx));

      const ma = await run("ma", () => FinDeskTools.execute("finance", {
        kind: "ma", acquirerNetIncome: 600, acquirerShares: 200, acquirerPrice: 45, targetNetIncome: 120, offerValue: 2400,
        cashPct: 0.25, debtPct: 0.35, stockPct: 0.40, cashYield: 0.025, debtRate: 0.055, taxRate: 0.25, synergyPreTax: 80,
        targetBookEquity: 1200, intangibleWriteUp: 400, ppeWriteUp: 200, intangibleLife: 10, ppeLife: 5, includePpaAmort: true,
        acquirerRevenue: 4000, targetRevenue: 1000, acquirerEbitda: 1200, targetEbitda: 400, synergyPhaseIn: [0.5, 0.85, 1.0],
      }, ctx));

      const comps = await run("comps", () => FinDeskTools.execute("finance", {
        kind: "comps",
        target: { name: "Apex", revenue: 300, ebitda: 90, ebit: 72, netIncome: 52, netDebt: 120, dilutedShares: 50, ebitdaMargin: 0.30, revenueGrowth: 0.22 },
        peers: [
          { name: "P1", marketCap: 1200, totalDebt: 200, cash: 100, revenue: 320, ebitda: 100, ebit: 82, netIncome: 60, ebitdaMargin: 0.3125, revenueGrowth: 0.20 },
          { name: "P2", marketCap: 1800, totalDebt: 300, cash: 150, revenue: 450, ebitda: 145, ebit: 120, netIncome: 88, ebitdaMargin: 0.322, revenueGrowth: 0.24 },
          { name: "P3", marketCap: 900, totalDebt: 150, cash: 80, revenue: 260, ebitda: 76, ebit: 60, netIncome: 44, ebitdaMargin: 0.292, revenueGrowth: 0.16 },
          { name: "P4", marketCap: 2200, totalDebt: 400, cash: 200, revenue: 520, ebitda: 175, ebit: 145, netIncome: 105, ebitdaMargin: 0.336, revenueGrowth: 0.28 },
        ],
      }, ctx));

      const convertible = await run("convertible", () => FinDeskTools.execute("finance", {
        kind: "convertible", faceValue: 1000, couponRate: 0.025, maturity: 5, freq: 2,
        conversionPrice: 40, spotPrice: 34, volatility: 0.32, rf: 0.03, creditSpread: 0.03,
        steps: 80, callPrice: 1250, putPrice: 950, basicShares: 50, options: [{ shares: 5, strike: 20 }], rsus: 2, convertiblePrincipal: 200,
      }, ctx));

      const debtSizing = await run("debtSizing", () => FinDeskTools.execute("finance", {
        kind: "debtSizing", ebitda: 200, capex: 30, cashTaxes: 20, interestRate: 0.065, amortRate: 0.05, existingDebt: 400,
        covenants: { maxTotalLeverage: 4.5, maxSeniorLeverage: 3.0, minInterestCoverage: 3.0, minFccr: 1.25, minDscr: 1.20 },
      }, ctx));

      const footballField = await run("footballField", () => FinDeskTools.execute("finance", {
        kind: "footballField", currentPrice: 50,
        methods: [
          { name: "DCF", low: 48, high: 66, type: "dcf" },
          { name: "Comps", low: 44, high: 58, type: "comps" },
          { name: "Precedent", low: 52, high: 68, type: "precedent" },
          { name: "LBO", low: 42, high: 54, type: "lbo" },
        ],
      }, ctx));

      const sotp = await run("sotp", () => FinDeskTools.execute("finance", {
        kind: "sotp",
        segments: [
          { name: "Cloud", method: "evEbitda", metric: 300, multiple: 15, lowMultiple: 13, highMultiple: 17 },
          { name: "Fintech", method: "evEbitda", metric: 200, multiple: 12, lowMultiple: 10, highMultiple: 14 },
          { name: "Media", method: "direct", directValue: 1100, lowValue: 950, highValue: 1250 },
        ],
        corpOverhead: 80, corpOverheadMultiple: 10, netDebt: 1000, minorityInterest: 200, preferredStock: 100, nonOperatingAssets: 500, holdcoDiscountPct: 15, dilutedShares: 200,
      }, ctx));

      const eva = await run("eva", () => FinDeskTools.execute("finance", {
        kind: "eva", revenue: 2000, ebit: 320, ebt: 280, netIncome: 210, totalAssets: 2500, totalEquity: 1000, totalDebt: 700, cash: 100, taxRate: 0.25, wacc: 0.09, growthRate: 0.03, marketCap: 2200,
      }, ctx));

      const wc = await run("workingCapital", () => FinDeskTools.execute("finance", {
        kind: "workingCapital",
        periods: [
          { label: "FY23", revenue: 1000, cogs: 600, ar: 120, inventory: 90, ap: 70, cash: 80, capex: 50, ebitda: 180 },
          { label: "FY24", revenue: 1100, cogs: 680, ar: 170, inventory: 130, ap: 75, cash: 60, capex: 90, ebitda: 100 },
        ],
        arAdvanceRate: 0.85, invAdvanceRate: 0.50, revolverCommitment: 200, revolverDrawn: 40, minCashRequired: 30,
      }, ctx));

      // Cache all 8 workbook inputs on window for Phase 3!
      window.__v41Workbooks = {
        threeStatement: stmt.val,
        dcf: dcf.val,
        capitalBudgeting: capBud.val,
        lbo: lbo.val,
        ma: ma.val,
        footballField: footballField.val,
        comps: comps.val,
        sotp: sotp.val,
      };

      const beneishM = forensic.val?.periods?.[1]?.beneish?.mScore ?? forensic.val?.periods?.[1]?.beneishMScore;
      return {
        threeStatement: { ok: stmt.val.allYearsBalanced && stmt.val.maxBalanceGap < 1e-6, gap: stmt.val.maxBalanceGap, ms: stmt.ms },
        capitalStructure: { ok: Number.isFinite(capStruct.val?.hamada?.targetWacc) && Boolean(capStruct.val?.apv), targetWacc: capStruct.val?.hamada?.targetWacc, apv: capStruct.val?.apv?.apv ?? capStruct.val?.apv?.apvValue ?? capStruct.val?.apv?.adjustedPresentValue, ms: capStruct.ms },
        capitalBudgeting: { ok: Boolean(capBud.val && (capBud.val.comparison || capBud.val.projects || capBud.val.npv != null)) && capBudMulti.val?.allIrrsPct?.length === 2 && Number.isFinite(capBudMulti.val?.mirr), mirr: capBudMulti.val?.mirr, irrs: capBudMulti.val?.allIrrsPct, ms: capBud.ms },
        realOptions: { ok: Number(realOpt.val?.realOptionValue) > 10 && Number(realOpt.val?.expandedNpv) > 10, realOptVal: realOpt.val?.realOptionValue, expandedNpv: realOpt.val?.expandedNpv, ms: realOpt.ms },
        forensic: { ok: Number(beneishM) > -1.78, mScore: beneishM, ms: forensic.ms },
        snowball: { ok: Math.abs(Number(snowball.val?.probabilitySumPct) - 100) < 0.05 && Number.isFinite(snowball.val?.cvar95Pct), fairPrice: snowball.val?.fairPrice, cvar95Pct: snowball.val?.cvar95Pct, ms: snowball.ms },
        comps: { ok: Number(comps.val?.summary?.evEbitda?.median) > 0 && comps.val?.footballFieldRanges?.length >= 3, med: comps.val?.summary?.evEbitda?.median, ms: comps.ms },
        convertible: { ok: convertible.val?.arbitrageCheck?.ok === true && Number(convertible.val?.dilutedShares) > 50, fv: convertible.val?.fairValue, diluted: convertible.val?.dilutedShares, ms: convertible.ms },
        debtSizing: { ok: debtSizing.val?.maxTotalDebtCapacity === 900 && debtSizing.val?.bindingCovenant === "maxTotalLeverage", cap: debtSizing.val?.maxTotalDebtCapacity, ms: debtSizing.ms },
        footballField: { ok: footballField.val?.coreOverlapRange?.low === 48 && footballField.val?.chartSpec?.type === "forest", overlap: footballField.val?.coreOverlapRange, ms: footballField.ms },
        sotp: { ok: sotp.val?.totalEV === 7700 && sotp.val?.postDiscountEquity === 5440 && sotp.val?.bridgeIdentityErr < 1e-6, pps: sotp.val?.impliedSharePrice?.mid, ms: sotp.ms },
        eva: { ok: eva.val?.eva === 96 && eva.val?.evaIdentityErr < 1e-8 && eva.val?.dupontIdentityErr < 1e-10, eva: eva.val?.eva, dupontErr: eva.val?.dupontIdentityErr, ms: eva.ms },
        workingCapital: { ok: wc.val?.latest?.borrowingBase === 209.5 && wc.val?.latest?.totalLiquidity === 220 && Number(wc.val?.latest?.cashBurnRunwayMonths) > 30, ccc: wc.val?.latest?.ccc, runway: wc.val?.latest?.cashBurnRunwayMonths, ms: wc.ms },
        lboMaDcf: { ok: Number.isFinite(dcf.val?.pricePerShare) && Number.isFinite(lbo.val?.irrPct ?? lbo.val?.equityIrrPct) && ma.val?.ppa?.goodwill === 750, dcfPps: dcf.val?.pricePerShare, lboIrr: lbo.val?.irrPct ?? lbo.val?.equityIrrPct, maGoodwill: ma.val?.ppa?.goodwill },
      };
    })()`);

    rec1.check("P1_pure_browser_file_origin_no_node_globals", bootState.protocol === "file:" && !bootState.hasBufferGlobal && !bootState.hasRequireGlobal && !bootState.hasProcessGlobal, `protocol=${bootState.protocol}, Buffer=${bootState.hasBufferGlobal}, require=${bootState.hasRequireGlobal}, process=${bootState.hasProcessGlobal}`);
    for (const [k, v] of Object.entries(corpfinOut)) {
      rec1.check(`P1_chrome_${k}`, Boolean(v?.ok), JSON.stringify(v));
    }
    suites.push(rec1.finish({ snowballBrowserMs: corpfinOut.snowball.ms }));

    /* ==================== PHASE 2: ALL 15 ECONOMETRICS & QUANT ENGINES INSIDE CHROMIUM ==================== */
    console.log("\n=== PHASE 2: All 15 Crown-Jewel Econometrics & Quant Engines INSIDE Offline Chromium file:// ===");
    const rec2 = makeSuiteRecorder("P2", "All 15 Crown-Jewel Econometrics & Quant Engines Inside Offline Chromium");

    const econOut = await cdp.evaluate(`(async () => {
      function mulberry32(seed) {
        let a = seed >>> 0;
        return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      }
      function makeNormal(rng) {
        let sp = null;
        return () => {
          if (sp !== null) { const v = sp; sp = null; return v; }
          let u = 0, v = 0; while (u <= 1e-12) u = rng(); while (v <= 1e-12) v = rng();
          const m = Math.sqrt(-2 * Math.log(u)); sp = m * Math.sin(2 * Math.PI * v); return m * Math.cos(2 * Math.PI * v);
        };
      }
      const timed = (fn) => { const t0 = performance.now(); const val = fn(); return { ms: Number((performance.now() - t0).toFixed(2)), val }; };
      const dsOf = (rows) => ({ columns: Object.keys(rows[0] || {}), rows });

      // 1 & 2: Staggered panel for TWFE (2-way cluster) + CSDID + RI (ritest)
      const rng1 = mulberry32(1601), n1 = makeNormal(rng1);
      const panelRows = [];
      for (let i = 1; i <= 40; i++) {
        const g = i <= 15 ? 2018 : i <= 28 ? 2020 : 0;
        const ai = n1();
        for (let yr = 2015; yr <= 2023; yr++) {
          const d = g > 0 && yr >= g ? 1 : 0;
          const x = n1();
          const y = 2 + ai + 0.2 * (yr - 2015) + 1.5 * d + 0.7 * x + 0.5 * n1();
          panelRows.push({ id: "F" + i, year: yr, y, d, x, g });
        }
      }
      const panelDs = dsOf(panelRows);
      const twfe = timed(() => FinAnalytics.regress(panelDs, { y: "y", x: "d", controls: ["x"], idCol: "id", timeCol: "year", entityFE: true, timeFE: true, clusterCol: ["id", "year"], seType: "twoway" }));
      const csdid = timed(() => FinAnalytics.staggeredDid(panelDs, { y: "y", idCol: "id", timeCol: "year", treatmentCol: "d", estimator: "csdid" }));
      const ri = timed(() => FinAnalytics.randomizationInference(panelDs, { y: "y", treat: "d", x: ["x"], fe: ["id", "year"], clusterCol: "id", nPerms: 300, seed: 42 }));

      // 3: Sharp RDD + McCrary
      const rng3 = mulberry32(1603), n3 = makeNormal(rng3);
      const rddRows = [];
      for (let i = 0; i < 800; i++) {
        const s = -3 + 6 * rng3();
        const y = 1 + 3.0 * (s >= 0 ? 1 : 0) + 0.7 * s + 0.5 * n3();
        rddRows.push({ s, y });
      }
      const rdd = timed(() => FinAnalytics.rddEstimate(dsOf(rddRows), { y: "y", x: "s", cutoff: 0 }));

      // 4: Synthetic Control
      const rng4 = mulberry32(1604), n4 = makeNormal(rng4);
      const synthRows = [];
      const yrs = Array.from({ length: 18 }, (_, i) => 2006 + i);
      const f1 = yrs.map((_, t) => 10 + 0.4 * t + Math.sin(t / 2));
      const f2 = yrs.map((_, t) => 5 + 0.2 * t + Math.cos(t / 3));
      const dl = Array.from({ length: 10 }, (_, j) => ({ unit: "D" + (j + 1), l1: 0.6 + 1.1 * rng4(), l2: 0.5 + 1.0 * rng4(), b: 3 + 2 * rng4() }));
      const tl1 = 0.5 * dl[0].l1 + 0.5 * dl[1].l1, tl2 = 0.5 * dl[0].l2 + 0.5 * dl[1].l2, tb = 0.5 * dl[0].b + 0.5 * dl[1].b;
      for (let ti = 0; ti < yrs.length; ti++) {
        const yr = yrs[ti];
        synthRows.push({ unit: "T0", year: yr, y: tb + tl1 * f1[ti] + tl2 * f2[ti] + (yr >= 2016 ? 4.0 : 0) + 0.05 * n4() });
        for (const dn of dl) synthRows.push({ unit: dn.unit, year: yr, y: dn.b + dn.l1 * f1[ti] + dn.l2 * f2[ti] + 0.06 * n4() });
      }
      const synth = timed(() => FinAnalytics.synthControl(dsOf(synthRows), { y: "y", idCol: "unit", timeCol: "year", treatedUnit: "T0", treatmentTime: 2016 }));

      // 5: Logit + PPML GLM
      const rng5 = mulberry32(1605), n5 = makeNormal(rng5);
      const glmRows = [];
      for (let i = 0; i < 900; i++) {
        const x1 = n5(), x2 = n5();
        const p = 1 / (1 + Math.exp(-(-0.2 + 1.5 * x1 - 0.8 * x2)));
        const yb = rng5() < p ? 1 : 0;
        const mu = Math.exp(0.4 + 0.8 * x1 - 0.4 * x2);
        const yp = rng5() < 0.25 ? 0 : Math.max(0, (mu / 0.75) * Math.exp(0.2 * n5() - 0.02));
        glmRows.push({ x1, x2, yb, yp });
      }
      const glmDs = dsOf(glmRows);
      const logit = timed(() => FinAnalytics.fitGLM(glmDs, { y: "yb", x: ["x1", "x2"], model: "logit" }));
      const ppml = timed(() => FinAnalytics.fitGLM(glmDs, { y: "yp", x: ["x1", "x2"], model: "ppml" }));

      // 6: Blundell-Bond System GMM
      const rng6 = mulberry32(1606), n6 = makeNormal(rng6);
      const gmmRows = [];
      for (let i = 1; i <= 80; i++) {
        const ai = 0.8 * n6();
        let yPrev = ai / 0.35 + n6();
        for (let t = 1; t <= 8; t++) {
          const x = 0.4 * ai + n6();
          const y = 0.65 * yPrev + 1.2 * x + ai + 0.6 * n6();
          gmmRows.push({ id: "G" + i, year: 2015 + t, y, x });
          yPrev = y;
        }
      }
      const gmm = timed(() => FinAnalytics.panelDynamicGMM(dsOf(gmmRows), { y: "y", x: ["x"], entityCol: "id", timeCol: "year", variant: "system", lags: 1, collapse: true, twoStep: true }));

      // 7: VAR(p) + IRF/FEVD
      const rng7 = mulberry32(1607), n7 = makeNormal(rng7);
      const varRows = [];
      let v1 = 0, v2 = 0;
      for (let t = 1; t <= 180; t++) {
        const e1 = n7(), e2 = 0.2 * e1 + 0.9 * n7();
        const nv1 = 0.55 * v1 + e1, nv2 = 0.45 * v1 + 0.35 * v2 + e2;
        v1 = nv1; v2 = nv2;
        varRows.push({ t, y1: v1, y2: v2 });
      }
      const varRes = timed(() => FinAnalytics.varAnalysis(dsOf(varRows), { vars: ["y1", "y2"], timeCol: "t", lags: "auto", horizon: 8, bootstrapRuns: 60 }));

      // 8: Quantile Regression
      const rng8 = mulberry32(1608), n8 = makeNormal(rng8);
      const qRows = [];
      for (let i = 0; i < 900; i++) {
        const x = 0.5 + 3.0 * rng8();
        qRows.push({ x, y: 1 + 2 * x + (1 + 0.8 * x) * n8() });
      }
      const qreg = timed(() => FinAnalytics.quantileRegression(dsOf(qRows), { y: "y", x: ["x"], taus: [0.1, 0.5, 0.9], bootRuns: 60 }));

      // 9: Cox PH
      const rng9 = mulberry32(1609), n9 = makeNormal(rng9);
      const coxRows = [];
      for (let i = 0; i < 800; i++) {
        const x1 = n9(), x2 = n9();
        const tEv = -Math.log(Math.max(1e-9, rng9())) / (0.12 * Math.exp(0.8 * x1 - 0.5 * x2));
        const tCen = -Math.log(Math.max(1e-9, rng9())) / 0.055;
        coxRows.push({ dur: Math.max(0.01, Math.min(tEv, tCen)), ev: tEv <= tCen ? 1 : 0, x1, x2 });
      }
      const cox = timed(() => FinAnalytics.coxPH(dsOf(coxRows), { duration: "dur", event: "ev", x: ["x1", "x2"] }));

      // 11-15: Power/MDE, PortfolioOpt, Black-Litterman, YieldCurve, FactorAttribution (Brinson & FF3)
      const pwr = timed(() => FinAnalytics.powerMDE({ clusters: 50, clusterSize: 20, icc: 0.05, r2: 0.20, outcomeSd: 2.0, mde: 0.4426 }));
      const cov = [[0.032, 0.015, 0.002, -0.002], [0.015, 0.050, 0.003, 0.001], [0.002, 0.003, 0.004, 0.001], [-0.002, 0.001, 0.001, 0.022]];
      const portOpt = timed(() => FinAnalytics.portfolioOpt({ assets: ["EQ", "EM", "IG", "GOLD"], expectedReturns: [0.10, 0.12, 0.045, 0.055], covMatrix: cov, rf: 0.03, longOnly: true, maxWeight: 0.5, frontierPoints: 9 }));
      const bl = timed(() => FinAnalytics.blackLitterman({ assets: ["EQ", "EM", "IG", "GOLD"], marketWeights: [0.45, 0.20, 0.25, 0.10], covMatrix: cov, riskAversion: 2.5, tau: 0.05, rf: 0.03, views: [{ long: "EQ", short: "EM", spread: 0.03, confidence: 0.7 }], longOnly: true }));
      const yc = timed(() => FinAnalytics.yieldCurve({
        instruments: [
          { maturity: 0.5, couponRate: 0, price: 98.2, type: "zero" },
          { maturity: 1, couponRate: 0.038, price: 100, freq: 2, type: "par" },
          { maturity: 2, couponRate: 0.041, price: 100, freq: 2, type: "par" },
          { maturity: 5, couponRate: 0.045, price: 100, freq: 2, type: "par" },
          { maturity: 10, couponRate: 0.048, price: 100, freq: 2, type: "par" },
        ],
        targetBond: { maturity: 5, couponRate: 0.05, marketPrice: 101.2, freq: 2 },
      }));
      const brinson = timed(() => FinAnalytics.factorAttribution({
        sectors: [
          { name: "Tech", portWeight: 0.45, benchWeight: 0.30, portReturn: 0.14, benchReturn: 0.10 },
          { name: "Fin", portWeight: 0.25, benchWeight: 0.35, portReturn: 0.06, benchReturn: 0.05 },
          { name: "Health", portWeight: 0.30, benchWeight: 0.35, portReturn: 0.09, benchReturn: 0.07 },
        ],
      }));
      const rngF = mulberry32(1615), nF = makeNormal(rngF);
      const rArr = [], bArr = [], rfArr = [], mArr = [], sArr = [], hArr = [];
      for (let t = 0; t < 60; t++) {
        const rf = 0.002, m = 0.007 + 0.04 * nF(), s = 0.002 + 0.02 * nF(), h = 0.003 + 0.02 * nF();
        rfArr.push(rf); mArr.push(m); sArr.push(s); hArr.push(h); bArr.push(rf + m);
        rArr.push(rf + 0.0045 + 1.05 * m + 0.3 * s - 0.2 * h + 0.006 * nF());
      }
      const ffAttr = timed(() => FinAnalytics.factorAttribution({ returns: rArr, benchmarkReturns: bArr, rf: rfArr, factors: { MKT: mArr, SMB: sArr, HML: hArr } }));

      // Save executed models for Phase 4 replication code export!
      window.__v41Models = [twfe.val, gmm.val, ri.val];

      const synthWSum = (synth.val.weights || []).reduce((s, x) => s + Number(x.weight), 0);
      const fevdLast = Object.values(varRes.val.fevd?.at(-1)?.sharesPct || {}).map(o => Object.values(o).reduce((a, b) => a + b, 0));
      const qSlopes = (qreg.val.models || []).map(m => Number(m.coefficient));
      const blSum = (bl.val.posteriorWeights || []).reduce((a, b) => a + b, 0);

      return {
        twfe: { ok: Math.abs(twfe.val?.xTerm?.coef - 1.5) < 0.25, coef: twfe.val?.xTerm?.coef, ms: twfe.ms },
        csdid: { ok: Math.abs((csdid.val?.overallAtt?.coef ?? csdid.val?.overallAtt ?? csdid.val?.att) - 1.5) < 0.30, att: csdid.val?.overallAtt?.coef ?? csdid.val?.overallAtt ?? csdid.val?.att, ms: csdid.ms },
        rdd: { ok: Math.abs(rdd.val?.tau - 3.0) < 0.40 && rdd.val?.manipulationTest?.passesNoManipulation === true, tau: rdd.val?.tau, ms: rdd.ms },
        synth: { ok: Math.abs(synth.val?.att - 4.0) < 0.35 && Math.abs(synthWSum - 1) < 1e-6 && synth.val?.placeboTest?.rank === 1, att: synth.val?.att, ms: synth.ms },
        glmLogitPpml: { ok: Number(logit.val?.rocAuc) > 0.80 && Math.abs(Number(ppml.val?.xTerm?.coef ?? ppml.val?.coefficients?.[1]) - 0.8) < 0.25, auc: logit.val?.rocAuc, ms: Number((logit.ms + ppml.ms).toFixed(2)) },
        systemGMM: { ok: Math.abs(gmm.val?.gamma - 0.65) < 0.15 && gmm.val?.ar2P > 0.10 && gmm.val?.hansenP > 0.10, gamma: gmm.val?.gamma, ar2P: gmm.val?.ar2P, hansenP: gmm.val?.hansenP, ms: gmm.ms },
        varIrfFevd: { ok: varRes.val?.isStable === true && fevdLast.every(s => Math.abs(s - 100) < 0.05), maxEig: varRes.val?.maxEigenModulus, ms: varRes.ms },
        quantile: { ok: qSlopes.length === 3 && qSlopes[0] < qSlopes[1] && qSlopes[1] < qSlopes[2], slopes: qSlopes.map(x => Number(x.toFixed(3))), ms: qreg.ms },
        coxPH: { ok: Math.abs(cox.val?.xTerm?.coef - 0.8) < 0.25 && Math.abs(cox.val?.hazardRatio - Math.exp(cox.val?.xTerm?.coef)) < 1e-3 && cox.val?.cIndex > 0.65, hr: cox.val?.hazardRatio, cIndex: cox.val?.cIndex, ms: cox.ms },
        randomizationInference: { ok: ri.val?.clusterLevel === true && ri.val?.nPerms === 300 && ri.val?.riPValue < 0.05, riP: ri.val?.riPValue, obsCoef: ri.val?.observedCoef, ms: ri.ms },
        powerMDE: { ok: Math.abs(pwr.val?.deff - 1.95) < 1e-6 && Math.abs(pwr.val?.exPostPower - 0.80) < 1e-3, deff: pwr.val?.deff, power: pwr.val?.exPostPower, ms: pwr.ms },
        portfolioOpt: { ok: Number(portOpt.val?.riskParity?.maxRcDiff) < 1e-4 && Math.abs(portOpt.val?.maxSharpe?.weights?.reduce((a, b) => a + b, 0) - 1) < 1e-6, rpDiff: portOpt.val?.riskParity?.maxRcDiff, ms: portOpt.ms },
        blackLitterman: { ok: Math.abs(blSum - 1) < 1e-6 && Number(bl.val?.weightShifts?.[0]) > 0, shift0: bl.val?.weightShifts?.[0], ms: bl.ms },
        yieldCurve: { ok: Number.isFinite(yc.val?.zSpreadBp) && Number(yc.val?.nelsonSiegel?.rmseBp) < 10 && Array.isArray(yc.val?.keyRateDurations), zSpreadBp: yc.val?.zSpreadBp, nsRmseBp: yc.val?.nelsonSiegel?.rmseBp, ms: yc.ms },
        factorAttribution: { ok: brinson.val?.identityError < 1e-10 && Number(ffAttr.val?.alphaAnnual) > 0.02 && Number(ffAttr.val?.alphaT) > 2.0, brinsonErr: brinson.val?.identityError, alphaAnn: ffAttr.val?.alphaAnnual, ms: Number((brinson.ms + ffAttr.ms).toFixed(2)) },
      };
    })()`);

    for (const [k, v] of Object.entries(econOut)) {
      rec2.check(`P2_chrome_${k}`, Boolean(v?.ok), JSON.stringify(v));
    }
    suites.push(rec2.finish({ ritestBrowserMs: econOut.randomizationInference.ms }));

    /* ==================== PHASE 3: ALL 8 LIVE-FORMULA .XLSX WORKBOOKS INSIDE CHROMIUM ==================== */
    console.log("\n=== PHASE 3: All 8 Live-Formula Wall Street .xlsx Workbooks + parseXLSX Round-Trip INSIDE Offline Chromium ===");
    const rec3 = makeSuiteRecorder("P3", "All 8 Live-Formula Wall Street .xlsx Workbooks Inside Offline Chromium");

    const xlsxOut = await cdp.evaluate(`(async () => {
      const kinds = ["threeStatement", "dcf", "capitalBudgeting", "lbo", "ma", "footballField", "comps", "sotp"];
      const out = {};
      for (const kind of kinds) {
        const t0 = performance.now();
        const sheets = FinFiles.buildModelSheets(kind, window.__v41Workbooks[kind]);
        const bytes = FinFiles.exportXlsx(sheets);
        const isUint8 = bytes instanceof Uint8Array;
        const isPkZip = isUint8 && bytes[0] === 0x50 && bytes[1] === 0x4B;
        const parsed = await FinData.parseXLSX(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
        out[kind] = {
          ok: isPkZip && bytes.length > 3500 && sheets.length >= 1 && (parsed?.columns?.length || 0) >= 2 && (parsed?.rows?.length || 0) >= 4,
          sheets: sheets.map(s => s.name),
          bytes: bytes.length,
          pkZip: isPkZip,
          parsedCols: parsed?.columns?.length || 0,
          parsedRows: parsed?.rows?.length || 0,
          ms: Number((performance.now() - t0).toFixed(2)),
        };
      }
      return out;
    })()`);

    for (const [kind, info] of Object.entries(xlsxOut)) {
      rec3.check(`P3_chrome_xlsx_${kind}`, Boolean(info?.ok), JSON.stringify(info));
    }
    suites.push(rec3.finish());

    /* ==================== PHASE 4: ALL 6 ACADEMIC & DEAL-ROOM EXPORTS INSIDE CHROMIUM ==================== */
    console.log("\n=== PHASE 4: All 6 Academic & Deal-Room Export Formats INSIDE Offline Chromium ===");
    const rec4 = makeSuiteRecorder("P4", "All 6 Academic & Deal-Room Export Formats Inside Offline Chromium");

    const exportOut = await cdp.evaluate(`(async () => {
      const sampleMd = [
        "# 离线浏览器导出核验报告",
        "",
        "| 变量 | (1) TWFE | (2) System GMM |",
        "|---|---:|---:|",
        "| did | 1.5012*** | 1.4820*** |",
        "| Observations | 360 | 640 |",
        "",
        "注：括号内为标准误；*** p<0.01, ** p<0.05, * p<0.1。",
      ].join("\\n");

      const tex = FinFiles.exportLatex(sampleMd, { title: "Offline Check" });
      const docxBytes = FinFiles.exportDocx(sampleMd, { title: "Offline Check", tableStyle: "academic" });
      const repStata = FinFiles.exportReplicationCode({ lang: "stata", datasetName: "panel.dta", models: window.__v41Models });
      const repR = FinFiles.exportReplicationCode({ lang: "r", datasetName: "panel.dta", models: window.__v41Models });
      const repPy = FinFiles.exportReplicationCode({ lang: "python", datasetName: "panel.dta", models: window.__v41Models });

      const repStataStr = typeof repStata === "string" ? repStata : (repStata?.stata || repStata?.code || "");
      const repRStr = typeof repR === "string" ? repR : (repR?.r || repR?.code || "");
      const repPyStr = typeof repPy === "string" ? repPy : (repPy?.python || repPy?.code || "");

      const l = FinHarness.createFactLedger();
      l.record("estimate", { model: "gmm", variant: "system" }, { model: "gmm", variant: "system", nObs: 640, groupCount: 80, instrumentCount: 10, gamma: 0.65, ar2P: 0.55, hansenP: 0.30 });
      const a = FinHarness.auditDocument(sampleMd, { factLedger: l, toolsUsed: ["estimate"] });
      const cert = l.exportCertificate(a, { persona: "academic_referee", timestamp: "2026-12-13T00:00:00.000Z" });
      const auditMd = FinFiles.exportAuditMarkdown(cert);

      return {
        tex: { ok: /\\\\documentclass/.test(tex) && /booktabs/.test(tex) && /\\\\toprule/.test(tex) && /\\\\bottomrule/.test(tex) && !/\\\\textbf\\{\\s*p\\s*</.test(tex), chars: tex.length },
        docx: { ok: docxBytes instanceof Uint8Array && docxBytes[0] === 0x50 && docxBytes[1] === 0x4B && docxBytes.length > 4000, bytes: docxBytes.length },
        stataDo: { ok: /reghdfe|xtabond2|ritest/.test(repStataStr) && repStataStr.length > 200, chars: repStataStr.length },
        rScript: { ok: /feols|pgmm|ri2/.test(repRStr) && repRStr.length > 200, chars: repRStr.length },
        pythonScript: { ok: /assert|statsmodels|pyfixest|default_rng/i.test(repPyStr) && repPyStr.length > 200, chars: repPyStr.length },
        auditMarkdown: { ok: auditMd.includes(cert.fingerprint) && /14/.test(auditMd) && auditMd.length > 500, fp: cert.fingerprint, chars: auditMd.length },
      };
    })()`);

    for (const [k, v] of Object.entries(exportOut)) {
      rec4.check(`P4_chrome_export_${k}`, Boolean(v?.ok), JSON.stringify(v));
    }
    suites.push(rec4.finish());

    /* ==================== PHASE 5: BIT-FOR-BIT CROSS-RUNTIME DETERMINISM (CHROMIUM vs NODE) ==================== */
    console.log("\n=== PHASE 5: Bit-for-Bit Cross-Runtime Determinism (Offline Chromium file:// vs Node.js) + Hygiene ===");
    const rec5 = makeSuiteRecorder("P5", "Bit-for-Bit Cross-Runtime Determinism (Chromium file:// === Node.js) & Zero Errors");

    const nodeDet = runCrossRuntimeDeterminismWorkload();
    const chromeDet = await cdp.evaluate(`(${runCrossRuntimeDeterminismWorkload.toString()})()`);

    rec5.check(
      "P5_bit_for_bit_certificate_fingerprint_match",
      chromeDet.fingerprint === nodeDet.fingerprint && /^[0-9a-f]{16}$/i.test(chromeDet.fingerprint),
      `chromiumFP=${chromeDet.fingerprint} === nodeFP=${nodeDet.fingerprint}`
    );
    rec5.check(
      "P5_identical_22skills_routing_and_14engine_audit",
      chromeDet.skillsCount >= 22 && chromeDet.skillsCount === nodeDet.skillsCount &&
        chromeDet.engineCount === 14 && nodeDet.engineCount === 14 &&
        chromeDet.auditPassed === true && nodeDet.auditPassed === true &&
        JSON.stringify(chromeDet.routes) === JSON.stringify(nodeDet.routes) &&
        JSON.stringify(chromeDet.ledgerStats) === JSON.stringify(nodeDet.ledgerStats),
      `skills=${chromeDet.skillsCount}, engines=${chromeDet.engineCount}, VAR=${JSON.stringify(chromeDet.routes.varExact)} vs VaR=${JSON.stringify(chromeDet.routes.varRisk)}`
    );
    rec5.check(
      "P5_zero_browser_console_and_page_errors",
      cdp.consoleErrors.length === 0 && cdp.pageExceptions.length === 0 && cdp.logErrors.length === 0,
      `consoleErr=${cdp.consoleErrors.length}, pageEx=${cdp.pageExceptions.length}, logErr=${cdp.logErrors.length}${cdp.consoleErrors[0] ? ` (${cdp.consoleErrors[0]})` : ""}${cdp.pageExceptions[0] ? ` (${cdp.pageExceptions[0]})` : ""}`
    );

    suites.push(rec5.finish({ chromiumFingerprint: chromeDet.fingerprint, nodeFingerprint: nodeDet.fingerprint }));

    // Graceful browser close before teardown check
    try { await cdp.send("Browser.close"); } catch {}
  } finally {
    try { cdp?.close(); } catch {}
    if (chromeProc.exitCode === null) {
      await new Promise(resolve => {
        const t = setTimeout(resolve, 1500);
        chromeProc.once("exit", () => { clearTimeout(t); resolve(); });
      });
    }
    if (chromeProc.exitCode === null && chromeProc.pid) {
      try { await execFileAsync("taskkill", ["/PID", String(chromeProc.pid), "/T", "/F"]); } catch { try { chromeProc.kill(); } catch {} }
    }
    await new Promise(r => setTimeout(r, 400));
    try { await rm(userDataDir, { recursive: true, force: true }); } catch {}
  }

  // Verify zero lingering test Chrome/Edge processes using our temp user-data-dir!
  let lingeringTestChrome = 0;
  try {
    const { stdout } = await execFileAsync("powershell.exe", [
      "-NoProfile", "-Command",
      `@(Get-CimInstance Win32_Process -Filter "Name='chrome.exe' OR Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*findex-offline-cdp-*' }).Count`,
    ]);
    lingeringTestChrome = Number(stdout.trim()) || 0;
  } catch {}

  const cleanupRec = suites.at(-1);
  if (cleanupRec) {
    const passed = lingeringTestChrome === 0;
    cleanupRec.checks.push({ name: "P5_zero_lingering_test_chrome", passed, detail: `LingeringTestChrome=${lingeringTestChrome}` });
    cleanupRec.totalCount += 1;
    if (passed) cleanupRec.passedCount += 1;
    cleanupRec.passed = cleanupRec.passedCount === cleanupRec.totalCount;
    console.log(`  [${passed ? "PASS" : "FAIL"}] P5_zero_lingering_test_chrome — LingeringTestChrome=${lingeringTestChrome}`);
  }

  const totalDurationMs = Date.now() - startedAt;
  const passedSuites = suites.filter(s => s.passed).length;
  const passedChecks = suites.reduce((s, r) => s + r.passedCount, 0);
  const totalChecks = suites.reduce((s, r) => s + r.totalCount, 0);

  const mdLines = [
    "# Findex Wave 16 — Offline Chromium `file://` Execution Proof (Harness v4.1)",
    "",
    `- **Generated**: ${new Date().toISOString()}`,
    `- **Target Origin**: \`${FINDEX_FILE_URL}\` (ZERO Node server, ZERO internet)`,
    `- **Phases Passed**: **${passedSuites} / ${suites.length}**`,
    `- **In-Browser Assertions Passed**: **${passedChecks} / ${totalChecks}**`,
    `- **LingeringTestChrome**: \`${lingeringTestChrome}\``,
    `- **Total Runtime**: ${(totalDurationMs / 1000).toFixed(2)}s`,
    "",
    "## Summary Table",
    "",
    "| Phase | Scope | Status | Checks | Runtime |",
    "|---|---|---|---:|---:|",
  ];
  for (const s of suites) {
    mdLines.push(`| ${s.id} | ${s.title} | ${s.passed ? "PASS" : "FAIL"} | ${s.passedCount}/${s.totalCount} | ${(s.durationMs / 1000).toFixed(2)}s |`);
  }
  for (const s of suites) {
    mdLines.push("", `## ${s.id} — ${s.title} (${s.passed ? "PASS" : "FAIL"})`, "");
    for (const c of s.checks) mdLines.push(`- [${c.passed ? "x" : " "}] **${c.name}**: ${c.detail}`);
  }

  const mdPath = path.join(__dirname, "offline-chrome-exec-v41.md");
  const jsonPath = path.join(__dirname, "offline-chrome-exec-v41.json");
  await writeFile(mdPath, mdLines.join("\n") + "\n", "utf8");
  await writeFile(jsonPath, JSON.stringify({ generatedAt: new Date().toISOString(), fileUrl: FINDEX_FILE_URL, totalDurationMs, lingeringTestChrome, suites }, null, 2), "utf8");

  console.log(`\n========================================`);
  console.log(`OFFLINE CHROMIUM FILE:// PROOF (v4.1): ${passedSuites}/${suites.length} phases PASS | ${passedChecks}/${totalChecks} checks PASS (${(totalDurationMs / 1000).toFixed(2)}s)`);
  console.log(`Saved: ${mdPath}`);
  console.log(`========================================`);
  if (passedSuites !== suites.length) process.exitCode = 1;
}

main().catch(err => {
  console.error("[offline-chrome] FATAL:", err);
  process.exit(1);
});
