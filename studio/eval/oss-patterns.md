# Open-Source Financial AI Agent Patterns & Findex Upgrade Blueprint

> Scope: Reusable architectural patterns, deterministic calculators, zero-key public data endpoints, prompt/skill modules, and self-verification checks distilled from open-source GitHub financial AI repositories and benchmarks — mapped directly to Findex's zero-dependency (`HTML/CSS/JS + Node >=20`) codebase.

---

## 1. Repository & Benchmark Synthesis

| Source | Core Reusable Mechanism | What Findex Already Has | Concrete Gap / Reusable Upgrade |
| :--- | :--- | :--- | :--- |
| **[AI4Finance-Foundation/FinRobot](https://github.com/AI4Finance-Foundation/FinRobot)** | *"Models reason, software computes, agents orchestrate, systems verify."* Pure-code calculators for DCF/WACC/Comps/LBO + Data-CoT / Concept-CoT / Thesis-CoT separation + Bull/Bear/Judge verification. | `FinDeskTools.finance` (`dcf`, `wacc`, `bond`, `bondPortfolio`, `option`, `strategy`, `snowball`, `ma`, `suitability`, `risk`, `dupont`). | Missing deterministic **financial statement forensic / earnings quality** calculator (`forensic` / `quality`), **valuation multiples fallback** (`multiples`: P/S, EV/EBITDA, peer median), and **implied cross-check outputs** inside `dcf` (implied exit multiple from Gordon TV & implied perpetuity `g` from exit multiple). |
| **[virattt/dexter](https://github.com/virattt/dexter)** | TypeScript autonomous research loop: *Planner → Parallel Tool Executor → Reflection/Validation Layer → Cited Synthesis*, backed by an append-only **JSONL scratchpad** keeping raw tool values intact across turns so reflection catches cross-step conflicts. | `desk-agent.js` `ledger` (`completedSteps`), parallel read-only tool batches, `marketGuardUsed` & `fileGuardUsed`. | `ledgerNote()` in `desk-agent.js:92-149` drops critical numbers when observations fold (e.g., `dcf` omits `pvCashflows`, `pvTerminalValue`, `exitMultipleCrossCheck`; `bondPortfolio` omits scenario PnLs; `financials` omits HK/US cash flows). Also lacks a **pre-answer reflection check** for scope fidelity, placeholder tables, and weight-sum=100%. |
| **[anthropics/financial-services](https://github.com/anthropics/financial-services)** | Modular vertical `SKILL.md` playbooks (`financial-analysis`: `dcf`, `comps`, `3-statement-model`, `audit-xls`; `equity-research`; `investment-banking`; `wealth-management`) enforcing non-binding compliance framing, explicit formula auditing, and unit/period locks. | `FinDeskTools.methods` (`markets`, `modeling`, `evidence`, `compliance`, `data`, `writing`) auto-loaded by regex in `desk-agent.js:335-344`. | Method auto-loader misses forensic/accounting keywords (`应收`, `现金流`, `SBC`, `回购`, `商誉`, `自由现金流`, `存货`) and option/strategy keywords (`领口`, `保护性看跌`, `平价`, `套利`). Wealth/audit playbooks can encode structured 4-point audit & suitability checklists directly. |
| **[TauricResearch/TradingAgents](https://github.com/TauricResearch/TradingAgents)** | Clean split between **Data Tools** (prices, fundamentals, macro) and **Compute Tools** (risk, portfolio metrics), plus adversarial Bull/Bear debate + dedicated Risk Manager gate before final positioning. | `quote` / `financials` separated from `finance` / `calculate`. | Macro & multi-asset prompts benefit from explicit **Bull/Bear invalidation criteria** (quantified reversal triggers separating *"defensive add-on"* vs *"thesis invalidated → reverse allocation"*) and **live macro rate grounding** (US 10Y / TIPS real yield via FRED). |
| **[Bigdata-com/bigdata-plugins-marketplace](https://github.com/Bigdata-com/bigdata-plugins-marketplace)** *(successor to `skills-financial-research-analyst`)* | Institutional tearsheet & earnings-digest schema: strict period alignment (`FY` vs `Q3` vs `TTM`), currency disambiguation (`CNY` / `HKD` / `USD`), segment mix (product + geography), and inline source provenance on every metric. | A-share `financials` already returns `reportPeriod`, `revenueBreakdown`, `brokerReports`, `latestAnnouncements`. | HK (`market.js:693-721`) and US (`market.js:722-750`) `loadFinancials` **lack** cash flow statements (`OCF`, `CapEx`, `FCF`), balance sheet cash/debt, announcements/filings, and human-readable period labels (`FY2026` vs `Q1 FY27`), causing cross-market tables to have blanks or mismatched fiscal periods. |
| **[himself65/finance-skills](https://github.com/himself65/finance-skills)** | Valuation triangulation (DCF + Exit Multiple + Peer Comps), options payoff payoff-diagram tables, and inline visual chart cards. | `desk-agent.js` supports top-level `charts` + `kpis` + `brief`. | `finance.strategy` has a unit-parsing bug on `premiumPct` (`desk-tools.js:664`: `pp > 1 ? pp/100 : pp` turns `premiumPct: 0.8` [0.8%] into **80% of spot**!). Fixing `premiumPct` + returning `% of notional` PnL columns eliminates common option-collar arithmetic slips. |
| **[OpenBB](https://github.com/OpenBB-finance/OpenBB)** | Vendor-agnostic provider abstraction with automatic fallback chain (primary vendor → secondary free official source) and standardized canonical schemas across equities & macro series. | `market.js` has multi-source fallback for **quotes** (Eastmoney → Tencent → Sina → Yahoo), but **single-source only** for `loadFinancials` (no fallback, no macro series). | Adopt OpenBB's **canonical schema + fallback** pattern for `financials` (HK: add `RPT_HKF10_FN_CASHFLOW_PC` + `RPT_HKF10_FN_BALANCE` + HK announcements; US: add `RPT_USF10_FN_BALANCE` + **SEC EDGAR XBRL `companyfacts`** fallback for OCF/CapEx/FCF/SBC/Cash/Debt) and optional **FRED CSV** live macro series. |
| **[Vals Finance Agent](https://github.com/vals-ai/finance-agent) / [BizFinBench](https://github.com/HiThink-Research/BizFinBench) / FinAgent-Bench** | Evaluation best practices: deterministic numeric tolerance bands (±0.5%–1%), negative-premise / adversarial sentinels (`INCORRECT_PREMISE` / unverified policy detection), tool-trace provenance audit (penalizing uncited or fabricated tool numbers), and bilingual real-world tasks. | Existing `studio/desk-pipeline.test.mjs` covers deterministic unit tests, no live end-to-end financial eval suite. | Encoded into `studio/eval/financial-self-eval.json` (10 multi-domain tasks with deterministic ground truths, adversarial traps, live multi-market check, and Turn-1 `.md` file delivery check). |

---

## 2. Live-Verified Zero-API-Key Public Endpoints (No External Dependencies)

All endpoints below were probed live in Node.js (HTTP 200, zero API key, pure `fetch`):

### A. Hong Kong Stocks — Cash Flow, Balance Sheet & Announcements (fills `market.js:693-721` gap)
1. **HK Cash Flow Statement** (`RPT_HKF10_FN_CASHFLOW_PC` — long format `REPORT_DATE`, `STD_ITEM_NAME`, `AMOUNT`):
   ```
   https://datacenter.eastmoney.com/securities/api/data/v1/get?reportName=RPT_HKF10_FN_CASHFLOW_PC&columns=REPORT_DATE,STD_ITEM_NAME,AMOUNT&filter=(SECUCODE%3D%2200700.HK%22)&pageNumber=1&pageSize=80&sortTypes=-1&sortColumns=REPORT_DATE
   ```
   - Key `STD_ITEM_NAME` values verified live: `经营业务现金净额` (OCF), `投资业务现金净额`, `融资业务现金净额`, `购建固定资产` / `添置物业、厂房及设备` (CapEx), `期末现金`.
2. **HK Balance Sheet** (`RPT_HKF10_FN_BALANCE` — long format `REPORT_DATE`, `ITEM_NAME`, `AMOUNT`):
   ```
   https://datacenter.eastmoney.com/securities/api/data/v1/get?reportName=RPT_HKF10_FN_BALANCE&columns=REPORT_DATE,ITEM_NAME,AMOUNT&filter=(SECUCODE%3D%2200700.HK%22)&pageNumber=1&pageSize=80&sortTypes=-1&sortColumns=REPORT_DATE
   ```
3. **HK Exchange Announcements** (`ann_type=H`):
   ```
   https://np-anotice-stock.eastmoney.com/api/security/ann?sr=-1&page_size=5&page_index=1&ann_type=H&stock_list=00700&f_node=0
   ```

### B. US Stocks — Official SEC EDGAR XBRL + Eastmoney Balance/Income (fills `market.js:722-750` gap)
1. **SEC Ticker → CIK Map** (free, requires polite `User-Agent: FindexResearch contact@findex.local`, cache in memory):
   ```
   https://www.sec.gov/files/company_tickers.json
   ```
2. **SEC XBRL `companyfacts`** (official audited 10-K / 10-Q cash flow, CapEx, SBC, cash, debt, shares — Node/server side; note browser CORS blocks `sec.gov`, so wire via `server.mjs` `/api/financials` proxy and direct in Node!):
   ```
   https://data.sec.gov/api/xbrl/companyfacts/CIK{10-digit-zero-padded}.json
   ```
   - High-value US-GAAP XBRL tags:
     - OCF: `NetCashProvidedByUsedInOperatingActivities`
     - CapEx: `PaymentsToAcquirePropertyPlantAndEquipment`
     - SBC: `ShareBasedCompensation`
     - Buybacks: `PaymentsForRepurchaseOfCommonStock`
     - Revenue: `RevenueFromContractWithCustomerExcludingAssessedTax` / `Revenues`
     - Net Income: `NetIncomeLoss`
     - Cash: `CashAndCashEquivalentsAtCarryingValue`
     - Long-Term Debt: `LongTermDebtNoncurrent` / `LongTermDebt`
     - Accounts Receivable: `AccountsReceivableNetCurrent`
3. **SEC Submissions (Latest 10-K / 10-Q / 8-K Filings)**:
   ```
   https://data.sec.gov/submissions/CIK{10-digit-zero-padded}.json
   ```
4. **Eastmoney US Balance Sheet & Income Statement** (works in both browser & Node):
   - `RPT_USF10_FN_BALANCE` (`filter=(SECUCODE="NVDA.O")`) — returns `总资产`, `总负债`, `存货`, `商誉`, `短期债务`, `流动负债合计`, `留存收益`
   - `RPT_USF10_FN_INCOME` (`filter=(SECUCODE="NVDA.O")`) — returns `营业收入`, `营业利润`, `归属于母公司股东净利润`, `摊薄加权平均股数-普通股`

### C. Live Macro Yields & FX (FRED CSV — Zero API Key)
```
https://fred.stlouisfed.org/graph/fredgraph.csv?id={SERIES_ID}
```
- Verified live: `DGS10` (US 10Y Treasury yield), `DFII10` (US 10Y TIPS real yield), `FEDFUNDS` (Effective Fed Funds), `T10Y2Y` (10Y-2Y curve slope), `BAMLH0A0HYM2` (US HY OAS). Useful for macro asset-allocation grounding in `server.mjs` / `market.js`.

---

## 3. High-Leverage Universal Upgrades Recommended for `@optimizer`

Prioritized by impact-to-complexity ratio (all strictly universal, zero benchmark hardcoding, zero npm deps):

### P0 — Deterministic Calculator Completeness & Bug Fixes (`studio/dist/desk-tools.js`)
1. **Fix `finance.strategy` `premiumPct` discontinuity bug (`desk-tools.js:662-665`)**:
   - Currently `pp > 1 ? pp / 100 : pp` misparses `premiumPct: 0.8` (meaning 0.8%) as **80% of spot**!
   - Fix: `premiumPct` is explicitly a **percentage** (`%`), so always divide by 100 (`baseSpot * (pp / 100)`) — or support explicit `premiumRate` (decimal) while keeping `premiumPct` unambiguously in percentage points (and guard `pp <= 0.25` vs `> 0.25` only if needed, better: document and treat `premiumPct` strictly as `%`, e.g. `1.8` → `1.8%`, `0.8` → `0.8%`, and add `returnOnNotionalPct` to each payoff row and summary!).
2. **Add `finance.forensic` (or `finance.quality`) deterministic accounting & earnings-quality module**:
   - Inputs: multi-year array `years: [{ year, revenue, netIncome, ocf, capex, sbc?, buybacks?, dividends?, ar?, inventory?, totalAssets?, totalLiabilities?, totalEquity?, ebit?, interestExpense?, totalDebt?, cash? }]`.
   - Deterministically outputs:
     - Balance sheet identity check per year (`assets - (liabilities + equity)` gap detection!).
     - Cash-flow quality: `OCF / NetIncome`, `FCF = OCF - CapEx`, `FCF / NetIncome`, `SBC-adjusted FCF = FCF - SBC` (explicitly noting SBC is non-cash economic cost and **separating** `buybacks` / `dividends` as CFF capital allocation — preventing the classic LLM mistake of mixing buybacks into FCF!).
     - Working-capital / accrual red flags: `DSO = AR / Revenue * 365`, `AR YoY vs Revenue YoY spread`, `Sloan Accrual Ratio = (NI - OCF) / AvgTotalAssets`, `Net Debt = Debt - Cash`, `Interest Coverage = EBIT / Interest`.
3. **Enhance `finance.dcf` cross-check (`desk-tools.js:474-499`)**:
   - When `exitMultiple` and `terminalMetric` are provided, also compute:
     - **Implied Exit Multiple** of the Gordon Growth TV (`base.tv / terminalMetric`)
     - **Implied Perpetuity Growth Rate `g`** of the Exit Multiple TV (`(tvExit * r - lastCF) / (tvExit + lastCF)`)
     - Valuation delta (`%` difference between Gordon Growth and Exit Multiple EV / Price per Share).
4. **Enhance `finance.option` Put-Call Parity (`desk-tools.js:933-952`)**:
   - Add optional `compounding: "continuous" | "discrete"` (default `"continuous"`, `K * exp(-rT)` vs `K / (1+r)^T`), plus optional `divPv` (present value of discrete dividends `S - divPv - PV(K)`), returning exact arbitrage leg table and both `t=0` PV and `t=T` FV profit.
5. **Enhance `finance.snowball` (`desk-tools.js:791-850`)**:
   - Support optional `lockInMonths` (e.g., first 3 months no KO observation) and optional `monthlyPrices` / `observationPcts` array so the tool itself deterministically checks whether KO or KI occurred instead of relying on LLM path classification.
   - Support `stepDownRate` (step-down knock-out barrier) and `annualizedReturnPct` alongside absolute `returnPct` and `pnl`.
6. **Add `finance.multiples` (P/S, P/E, EV/EBITDA fallback valuation)**:
   - Useful whenever DCF inputs are incomplete or earnings are negative: computes implied EV, implied Equity Value (`EV - NetDebt`), implied Share Price, and peer min/median/mean range.

### P1 — Cross-Market Live Data Completeness (`studio/dist/market.js` & `studio/server.mjs`)
1. **Upgrade HK `loadFinancials` (`market.js:693-721`)**:
   - Fetch `RPT_HKF10_FN_CASHFLOW_PC` and `RPT_HKF10_FN_BALANCE` in parallel with `RPT_HKF10_FN_MAININDICATOR` (plus `ann_type=H` announcements) to populate `operatingCashFlowYi`, `capexYi`, `freeCashFlowYi`, `cashYi`, `totalAssetsYi`, `totalLiabilitiesYi`, `reportPeriod` label (derived from month `03/06/09/12`), and `latestAnnouncements`.
2. **Upgrade US `loadFinancials` (`market.js:722-750`)**:
   - Fetch `RPT_USF10_FN_BALANCE` alongside `RPT_USF10_FN_GMAININDICATOR`, and on server/Node (`typeof window === "undefined"` or via `/api/financials`) enrich with **SEC EDGAR `companyfacts`** (cached ticker→CIK map) to populate `operatingCashFlowBillion`, `capexBillion`, `freeCashFlowBillion`, `sbcBillion`, `cashBillion`, `totalDebtBillion`, and `reportPeriod` (clearly distinguishing FY vs Q1/Q2/Q3 so cross-market tables never silently compare an annual US figure with a 9M A-share figure!).
3. **Resilient Quote Valuation Metadata**:
   - Normalize currency display explicitly in `quote` and `financials` tool outputs (`CNY`/`HKD`/`USD` + `marketCapUnit`) and warn in the returned payload when two compared companies use different fiscal reporting periods (`fiscalPeriodNote`).

### P2 — Non-Lossy Scratchpad Ledger & Pre-Answer Reflection (`studio/dist/desk-agent.js`)
1. **Richer `ledgerNote()` (`desk-agent.js:92-149`)**:
   - Preserve `pvCashflows`, `pvTerminalValue`, `tvSharePct`, `exitMultipleCrossCheck.pricePerShare` in `dcf` ledger entries; preserve every scenario's `totalPnl` & `pctChange` in `bondPortfolio`; preserve `ocf`/`capex`/`fcf` and `reportPeriod` (including `Billion` for US) in `financials`; preserve `parity.pvStrike` and `maturityArbitrageValue` in `option`.
2. **Expand Method Auto-Loading Regex (`desk-agent.js:335-344`)**:
   - Add accounting/forensic triggers (`应收|存货|现金流|OCF|FCF|SBC|股权激励|回购|商誉|坏账|造假`) → `evidence` + `modeling`.
   - Add option/collar/arbitrage triggers (`领口|保护性|看涨|看跌|套利|平价|敲入|敲出`) → `modeling` + `evidence`.
3. **Pre-Answer Structured Self-Audit Guardrail (Dexter + FinRobot pattern)**:
   - Extend `hasLazyMarketPlaceholder` (`desk-agent.js:509-512`) to catch broader placeholder cells in markdown tables (`|\s*(?:待查|待补充|待核实|需查询|暂未查询|见接口|N\/A\s*[（(]需联网)\s*|`).
   - Add a **lightweight zero-extra-turn check** in system/method guidance requiring a final mental verification before returning `answer`: (1) every user-specified ticker/asset is present in the output (100% scope fidelity), (2) portfolio weights sum to 100.0%, (3) every numeric figure matches the `finance`/`calculate`/`quote`/`financials` tool output with consistent units (`元`/`万元`/`亿元`), and (4) any requested deliverable file (`.md`/`.docx`/`.xlsx`) has been written via `write_file`.
   - In `detectRequestedFile` (`desk-agent.js:354-372`), ensure requests like `"保存为 .md"`, `"以 Markdown 文件交付"`, `"生成 XXX.md"` always trigger `write_file` enforcement if `producedFiles.length === 0` (even if `finalText` is long, or cleanly confirm `auto-materialize` writes full report without omitting sections).
