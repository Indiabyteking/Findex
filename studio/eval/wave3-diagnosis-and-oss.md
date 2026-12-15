# Wave 3 Diagnosis: `.md` Delivery Reliability, Mega-Document Pacing, Live SEC/Macro Web APIs & OSS Finance Patterns

> Prepared from: `评分报告/Findex_评分报告 2.0.md`, full code audit of `studio/dist/{desk-agent,desk-tools,desk-files,studio,market}.js`, live Node.js endpoint probes, and GitHub OSS financial engineering patterns.

---

## 1. Root-Cause Audit: Every Failure Mode Where `.md` File Delivery Still Fails

Auditing `desk-agent.js`, `desk-tools.js`, `desk-files.js`, and `studio.js` reveals **10 distinct failure modes** explaining why a user requesting an `.md` file can still fail to receive a complete, downloadable `.md` file:

| # | Exact Location | Failure Mode | Universal Root-Cause Fix |
|---|---|---|---|
| 1 | `desk-agent.js:396-414` (`detectRequestedFile`) | `hasVerb` misses common natural Chinese requests (`发我`, `汇总为`, `转成`, `存为`, `存成`, `打包`, `形成`, `编制`, `撰写`, `整理为`, `以...格式返回/回复`, `出个md`, `md版`, `markdown版本`, `放到md里`). | Broaden `hasVerb` to cover all delivery/formatting/writing phrasings, and detect explicit file extension patterns (e.g. `xxx.md`, `.md 文件/文档/格式/版`, `Markdown 文件/文档/报告`) even without a rigid verb list! |
| 2 | `desk-agent.js:414, 426` | **Follow-up turns (`"继续"` / `"补完"` / `"把剩下的写完"`) lose `requestedFile`!** `detectRequestedFile(question)` only scans `messages.at(-1)`. Also line 426 checks `requestedFile && !deliverables.length` — if the thread already has ANY prior file `F1`, `requiredDeliverable` is suppressed! | When the latest user message is a short continuation (`继续|补完|接着写|补齐|剩余|未完成|继续生成`) or references an existing file, inherit `requestedFile` from the most recent prior user turn that requested a file! Replace `!deliverables.length` with `!producedFiles.length` (files created/updated **in this turn**) so prior-turn files never suppress current-turn delivery! |
| 3 | `desk-agent.js:702-714` (`materializeFinal`) | Auto-materialization skips whenever `producedFiles.length > 0` (even if `F1` is a tiny partial draft/stub while the actual 8,000-char answer landed in `answer.text`!) OR whenever `finalText.length < 200` OR whenever `action.type !== "answer"`. | If `requestedFile` is active: (a) if `!producedFiles.length && !doc`, auto-create `F1` whenever `finalText.length >= 40` (not `>= 200`); (b) if `producedFiles.length === 1` and its written `chars < finalText.length * 0.45` and `finalText.length > 600` (model left a stub in `F1` and dumped the real body into `answer.text`), auto-append/sync `finalText` into `F1` or create a full deliverable so the downloadable `.md` is never an empty stub! |
| 4 | `desk-agent.js:909-919` (Budget-Exhausted Fallback) | When `MAX_TURNS` or `MAX_CALLS` is reached, line 911 asks for `{"type":"answer"}`, and if the model outputs raw non-JSON text, line 917 does `return finish(res.text.trim(), {model})` — **completely bypassing `materializeFinal()` and creating ZERO `.md` file!** If the final call fails (line 919), again ZERO file is created. | Route raw fallback text on line 917 through `materializeFinal({ type: "answer", text: res.text.trim() }, ...)` so `requestedFile` ALWAYS materializes into a downloadable `.md` artifact even on budget exhaustion or non-JSON final output! |
| 5 | `desk-agent.js:815, 865` (Error / Malformed Exit) | If `callModel` fails or `malformed > 2` on the final turn after tool calls succeeded, the agent exits with plain text without saving any partial work or surfacing existing files cleanly. | If `requestedFile` is set and partial work exists (or a prior partial `F1` exists), ensure `producedFiles` is preserved and clearly linked in the error recovery message. |
| 6 | `desk-agent.js:579-607` (`parseAction` truncated `write_file`) | Truncated `write_file` recovery ONLY checks `s.slice(0, 260)` (fails if `write_file` is the 2nd item in a `tools` batch) and ONLY extracts `"content"` (fails if the LLM uses `"body"`, `"text"`, or `"markdown"`!). | Extract `"content|body|text|markdown"` in `parseAction` fallback, and scan full string for `"write_file"` if top-level `calls` failed JSON parsing. |
| 7 | `desk-tools.js:1017-1114` (`write_file` ergonomics) | (a) Rejects aliases `body`/`text`/`markdown` when `content` is omitted; (b) rejects `mode: "overwrite" | "write" | "update"`; (c) when LLM passes `mode: "append"` + `name: "报告.md"` without `file: "F1"`, throws error instead of looking up existing file by `name` (or creating it if absent!). | Accept `content ?? body ?? text ?? markdown`; normalize `overwrite`/`update`→`replace`, `write`/`new`→`create`; on `append`/`replace` without `file`, match `ctx.files` by `name` (or the latest matching-format file), and if still none exists, gracefully fall back to `create`! |
| 8 | `desk-agent.js:249-252` (Duplicate Call Guard Poisoning) | `calls.set(key, true)` is recorded **BEFORE** `await execute(...)`! If a `write_file` (or any tool) errors on attempt 1 (e.g. missing handle), retrying the same call after fixing the state is permanently blocked by `"这一调用已执行且结果已返回"`! | Only record `calls.set(key, true)` **after** `execute` succeeds (or delete `key` inside `catch` — AND never block `write_file` `append` calls even if two chunks share metadata!). |
| 9 | `studio.js:171-175, 762-769` (UI Pane & Persistence) | (a) If user previously closed the right files pane (`filesPane === false`), `onArtifact` does not auto-open or toast-notify when a new deliverable arrives; (b) `save(s)` is not called inside `onArtifact`, so a refresh/crash mid-generation drops `s.files` metadata from `localStorage`. | Call `save(s)` inside `onArtifact` when a deliverable is created/updated, show a subtle toast (`已生成可下载文件 xxx.md`), and render inline download buttons for ALL delivered files in `answer()` (not only `primaryFile`). |
| 10 | `desk-agent.js:844-856` (`fileGuardUsed`) | If `turn >= MAX_TURNS - 2`, `fileGuardUsed` is skipped — fine IF `materializeFinal` guarantees auto-creation (Fix #3 & #4), and when `fileGuardUsed` DOES fire, ensure it reminds the model it can call `write_file` in 1–2 chunks without exceeding output tokens. | Pair `fileGuardUsed` with guaranteed `materializeFinal` fallback so `.md` delivery is **mathematically guaranteed** whenever `requestedFile.format` is text-based (`md`/`txt`/`html`/`docx`). |

---

## 2. Post-Mortem of `Findex_评分报告 2.0.md` (`1.00 / 100`) & Universal Fixes

### A. Mega-Document Tool-Budget Exhaustion (`Q02–Q19` unattempted)
- **Root Cause**:
  1. `calculate` only accepts **1 single expression per tool call** — a 20-question exam with ~100 calculations consumes 100+ calls on `calculate` alone, blowing `MAX_TURNS = 44` / `MAX_CALLS = 140` while still on Q01–Q02!
  2. `buildContext()` injects **ZERO budget/pacing telemetry** (`turn`, `maxTurns`, `remainingTurns`, `remainingCalls`). The agent only receives a single warning at `turn === MAX_TURNS - 2`, far too late to pace 20 sections!
  3. `excerpt` defaults to `maxChars = 14000`, so a 35k-char document requires 3+ sequential `excerpt` turns instead of reading up to `32000` chars or batching all slices in Turn 1!
- **Universal Fixes**:
  1. **Batch `calculate` (`expressions: [{ label?, expr }]` or `string[]`)**: Allow evaluating up to **32 expressions in ONE single `calculate` call** (and keep backward-compatible single `expression`), slashing arithmetic tool calls by **10×**!
  2. **Budget-Pacing Telemetry in `buildContext()`**: Expose `budget: { turn, maxTurns, remainingTurns, usedCalls, maxCalls, remainingCalls }` on every turn, and inject a structured pacing nudge at 50% and 75% budget (e.g. `"已使用超过 65% 工具轮次，请批量并行合并剩余计算并尽快分段 write_file 写入交付文件"`).
  3. **Smart Budget Scaling**: Raise `MAX_TURNS` from `44` to `64` and `MAX_CALLS` from `140` to `220` (still bounded, prevents premature exhaustion on 10–20 part attached briefs/questionnaires), and allow batch `calls` up to `12` read-only tools per turn!
  4. **One-Shot Mega-Text Preload Hint**: In `buildContext()`, when an attached `deskText` document has `totalChars <= 48000` and `sections.length >= 4`, instruct the agent to batch all `excerpt` ranges (`maxChars: 30000`) in Turn 1 so it reads the entire document in 1 turn instead of 5!

### B. Double-Entry Accounting Sign-Flip (`Q01`: `-45` on Revenue vs `+45` on Gross Profit)
- **Root Cause**: No deterministic accounting adjustment calculator (`finance.accounting`) exists, so the LLM manually tracked signs across revenue, COGS, gross profit, pre-tax profit, balance sheet accounts, and cash flow — flipping the sign of deferred revenue on profit (`+45` instead of `-45`, creating a `90万元` swing and inverting the credit covenant verdict!).
- **Universal Fix**: Add **`finance.accounting`** deterministic double-entry period-end adjustment engine:
  - Inputs: `baseline: { revenue, cogs?, grossProfit?, preTaxIncome, cash?, receivables?, inventory?, otherAssets?, contractLiabilities?, payables?, otherLiabilities?, equity? }`, `adjustments: [{ name, type: "revenue_reversal" | "revenue_deferral" | "cost_reversal" | "expense_accrual" | "impairment" | "custom", revenueDelta?, cogsDelta?, opexDelta?, receivablesDelta?, inventoryDelta?, cashDelta?, contractLiabilitiesDelta?, payablesDelta?, otherAssetsDelta?, otherLiabilitiesDelta? }]`, `covenants?: [{ metric, min?|max? }]`.
  - Automatically derives:
    - Exact `grossProfitDelta = revenueDelta - cogsDelta` (impossible to flip sign!), `preTaxIncomeDelta = grossProfitDelta - opexDelta`, `equityDelta = preTaxIncomeDelta * (1 - taxRate)` (default `taxRate = 0` when pre-tax or explicit `taxRate`).
    - Exact **Balance Sheet Identity Check**: `totalAssetsDelta === totalLiabilitiesDelta + equityDelta` (throws/flags immediately if any custom adjustment is out of balance!).
    - Explicit **Cash-Flow Invariance Audit**: `cashDelta` (e.g., `0` for pure accrual/cut-off/deferral corrections!).
    - Covenant pass/fail check with exact headroom/shortfall (`adjusted - threshold`).

### C. Live Official Macro Web Search & Direct Page Fetch (`Q19`) — Live-Verified Zero-Key Endpoints!
Live Node.js probes from this host verified the exact working vs blocked endpoints:

| Endpoint | Live Probe Result | Actionable Integration |
|---|---|---|
| `https://cn.bing.com/search?format=rss&q={query}` (fallback: `https://www.bing.com/search?format=rss&q={query}`) | **HTTP 200 · Clean XML RSS!** Returned exact official `stats.gov.cn` URLs (`t20260119_1962321.html`, `t20260228_1962662.html`) + verbatim snippets! | Primary backend for new **`web_search`** tool (via Node direct + `server.mjs` `/api/web/search` proxy for browser!). Parse `<item><title>`, `<link>`, `<description>`, `<pubDate>` with pure regex — zero deps! |
| Direct HTML fetch of `https://www.stats.gov.cn/sj/...` | **HTTP 200 · Full official NBS press release text!** Verified `2025年统计公报` (`GDP 1401879亿元, +5.0%`) & `2025年居民收入和消费支出情况` (`43377元, +5.0%`). | Power new **`fetch_url`** tool (via Node direct + `server.mjs` `/api/web/fetch` proxy) with strict SSRF protection (HTTPS/HTTP public domains only; block localhost, RFC1918 `10/172.16-31/192.168`, `169.254` metadata, non-standard ports), strip `<script>/<style>/HTML tags`, return clean text + title + published date + URL! |
| Eastmoney Official China Macro API (`https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=...`) | **HTTP 200** for `RPT_ECONOMY_CPI`, `RPT_ECONOMY_PPI`, `RPT_ECONOMY_GDP`, `RPT_ECONOMY_PMI`, `RPT_ECONOMY_CURRENCY_SUPPLY`, `RPT_ECONOMY_TOTAL_RETAIL`! | Power optional **`macro`** helper (or `web_search` supplement) returning structured official China CPI/PPI/GDP/PMI/M2/Retail series! |
| FRED CSV (`https://fred.stlouisfed.org/graph/fredgraph.csv?id={SERIES}`) | **HTTP 200** (`CPIAUCSL`, `DGS10`, `DFII10`, `FEDFUNDS`, `UNRATE`, `GDP`). | Structured US official macro time series (zero API key!). |
| World Bank API (`https://api.worldbank.org/v2/country/{ISO3}/indicator/{IND}?format=json`) | **HTTP 200** (official multi-country annual macro series). | Reliable international macro fallback! |
| *Blocked / Avoid*: `data.stats.gov.cn` (HTTP 403), `zh.wikipedia.org` (HTTP 429), `lite.duckduckgo.com` (bot/anomaly challenge) | **BLOCKED / UNRELIABLE** | Do NOT use as primary providers! |

### D. Cross-Border SEC 10-K Filing Links & Audited Multi-Year FY Annuals (`Q20`) — Live-Verified Fixes!
Live Node.js probes of `MSFT` (`0000789019`), `GOOGL` (`0001652044`), `META` (`0001326801`), and `NVDA` (`0001045810`) uncovered **3 critical XBRL defects** in typical SEC implementations:
1. **Exact Official 10-K / 10-Q Filing Links (`data.sec.gov/submissions/CIK{10}.json`)**:
   - Build exact canonical SEC Archives URLs from `filings.recent`:
     `https://www.sec.gov/Archives/edgar/data/${Number(cik10)}/${accessionNumber.replace(/-/g, "")}/${primaryDocument}`
   - Return `secFilings: [{ form, filingDate, reportDate, accessionNumber, url }]` (latest 4 `10-K`s + latest 4 `10-Q`s) directly inside `financials` for EVERY US stock!
2. **Merge Across XBRL Tag Aliases by `end` Date (NEVER stop at first tag!)**:
   - **GOOGL** switched Revenue XBRL tag from `RevenueFromContractWithCustomerExcludingAssessedTax` (through FY24) to `Revenues` (FY25 `$402.836B`).
   - **NVDA** stopped using `PaymentsToAcquirePropertyPlantAndEquipment` in 2012 and switched to `PaymentsToAcquirePropertyPlantAndEquipmentAndIntangibleAssets` / `PaymentsToAcquireProductiveAssets`!
   - **Fix**: For every metric (Revenue, OpInc, NetIncome, OCF, CapEx, SBC, R&D, Buybacks, Cash, Debt, Shares), **merge all records across ALL alias tags** for `form === "10-K"` with duration `330–385 days` (or instant balance-sheet `10-K` facts), deduplicating by `end` date and preferring the latest `filed` date!
3. **Audited Multi-Year `annualReports` + Non-GAAP CapEx / Finance-Lease Reconciliation**:
   - Return `annualReports: [{ fiscalYear, periodEnd, filingDate, revenueBillion, operatingIncomeBillion, netIncomeBillion, operatingMarginPct, netMarginPct, operatingCashFlowBillion, capexBillion, financeLeasePrincipalPaymentsBillion?, totalCapexInclLeasesBillion?, freeCashFlowBillion, fcfMarginPct, sbcBillion, fcfExSbcBillion, rdBillion, buybacksBillion }]` covering the latest **3–5 audited fiscal years** alongside quarterly `reports`!
   - Including `financeLeasePrincipalPaymentsBillion` (`RepaymentsOfLongTermCapitalLeaseObligations` / `FinanceLeasePrincipalPayments`) automatically solves Meta-style CapEx/FCF reconciliation discrepancies!
   - Ensure browser & `server.mjs` `/api/financials` both surface `secFilings` and `annualReports` cleanly!

---

## 3. GitHub OSS Patterns for Remaining Finance Domains (Zero External Deps)

Distilled from `yellowbean/AbsBox`, `karlpolen/Brinson-attribution`, `diaabraham/QuantFAA`, `FinancePy`, `FinRobot`, and `anthropics/financial-services`:

1. **`finance.accounting`** (Double-Entry Adjustments & Credit Covenant Engine):
   - Verifies `ΔAssets = ΔLiabilities + ΔEquity`, tracks `ΔCash` explicitly, computes before/after gross margin, pre-tax margin, and covenant pass/fail gaps.
2. **`finance.abs`** (ABS / MBS Securitization Waterfall — inspired by `AbsBox`):
   - Models multi-period or single-period pool cash flows (principal + interest + prepayment CPR/SMM - defaults/losses), sequential-pay Senior / Mezzanine / Equity tranches, interest & principal waterfall, **Overcollateralization (OC) Ratio**, **Interest Coverage (IC) Ratio**, OC/IC trigger breach redirection, tranche yield, and **Weighted Average Life (WAL)** `= Σ (t × Principal_t) / TotalPrincipal`.
3. **`finance.hedge`** (Minimum-Variance Commodity / FX Hedging — inspired by `FinancePy` / Hull):
   - Computes optimal hedge ratio $h^* = \rho \frac{\sigma_S}{\sigma_F}$, hedge effectiveness $R^2 = \rho^2$, optimal contracts $N^* = h^* \frac{Q_A}{Q_F}$ (plus tailing-the-hedge adjustment $N^*_{\text{tail}} = h^* \frac{V_A}{V_F}$), basis $b_t = S_t - F_t$, realized hedged effective price $S_2 + h(F_1 - F_2) = F_1 + b_2$, annualized roll yield, and unhedged vs hedged variance reduction!
4. **`finance.actuarial`** (Insurance Combined Ratio & Defined-Benefit Pension Funding):
   - Insurance: `LossRatio = IncurredLosses / EarnedPremium`, `ExpenseRatio = UnderwritingExpenses / WrittenOrEarnedPremium`, `CombinedRatio = LossRatio + ExpenseRatio`, `UnderwritingProfit`, `OperatingRatio = CombinedRatio - InvestmentIncomeRatio`, Reserve Adequacy.
   - Pension / Annuity: Present value of deferred or immediate life/certain annuity (`PBO`), funded status `PlanAssets - PBO`, funded ratio `PlanAssets / PBO`, annual service cost + interest cost - expected return on assets = net periodic pension cost, and amortized annual required contribution to close deficit over $K$ years!
5. **`finance.peWaterfall` & `finance.realEstate`** (PE/VC European Distribution Waterfall & Commercial Property):
   - European whole-fund 4-tier waterfall: Tier 1 Return of Capital (100% LP), Tier 2 Preferred Return / Hurdle (`committed * ((1+hurdle)^years - 1)` or simple, 100% LP), Tier 3 **GP Catch-Up** (e.g., 100% GP until GP receives `carry/(1-carry)` of Tier 2 preferred return, i.e. `20/80 = 25%` of preferred return!), Tier 4 Residual Split (`80% LP / 20% GP`), outputting exact LP/GP distributions, **LP DPI / TVPI**, **LP Net IRR**, and **GP Carry**!
   - Commercial Real Estate: `Gross Potential Rent` → `- Vacancy` → `EGI` → `- OpEx` → **`NOI`**, Property Value `NOI / CapRate`, Loan Amount `LTV × Value`, Annual Debt Service (PMT), **`DSCR = NOI / DebtService`**, Debt Yield `NOI / Loan`, Cash-on-Cash Return `(NOI - DebtService) / Equity`!
6. **`finance.brinson`** (Brinson-Hood-Beebower & Brinson-Fachler Portfolio Attribution — inspired by `Brinson-attribution` / `QuantFAA`):
   - Per-sector:
     - **BHB**: Allocation $A_i = (w_{p,i} - w_{b,i}) R_{b,i}$, Selection $S_i = w_{b,i} (R_{p,i} - R_{b,i})$, Interaction $I_i = (w_{p,i} - w_{b,i})(R_{p,i} - R_{b,i})$.
     - **Brinson-Fachler (BF)**: Allocation $A_i^{\text{BF}} = (w_{p,i} - w_{b,i})(R_{b,i} - R_B)$ (same Selection & Interaction; sums identically to total Active Return $R_P - R_B$!).
   - Also supports active return series → Tracking Error (`sd(Rp - Rb) * sqrt(ppy)`) & Information Ratio (`ActiveReturn / TE`).
7. **AML / Payment Clearing Compliance Playbook (`methods.compliance` upgrade)**:
   - Encode China PBOC & FATF AML hard rules: large-value transaction reporting (**CTR**: natural person cash `≥ 5万元` / cross-border transfer `≥ 20万元` / domestic non-cash `≥ 50万元` or corporate non-cash `≥ 200万元`), suspicious transaction reporting (**STR** within 5 working days, **strict prohibition on tipping-off the client / 严禁通风报信**), structuring/smurfing detection (splitting transfers just below `5万`/`50万` thresholds), and multilateral vs bilateral clearing net liquidity savings (`1 - NetFlow / GrossFlow`).

---

## 4. Prioritized Implementation Roadmap for `@optimizer`

1. **P0 — Guaranteed `.md` Delivery & Mega-Task Budget Pacing (`desk-agent.js`, `desk-tools.js`, `studio.js`)**:
   - Fix all 10 `.md` delivery failure modes (broader `detectRequestedFile`, continuation-turn inheritance, `!producedFiles.length` per-turn scoping, stub-vs-fullText reconciliation, budget-full `materializeFinal` routing, `write_file` aliases & name fallback, un-poisoned `calls` on error, `save(s)` inside `onArtifact` + inline download buttons for all delivered files).
   - Add batch `calculate({ expressions })`, budget-pacing telemetry in `buildContext()`, and raise `MAX_TURNS` (64) / `MAX_CALLS` (220) / batch size (12 read-only).
2. **P0 — Live Official Web Search + Fetch + SEC 10-K Annuals (`server.mjs`, `market.js`, `desk-tools.js`, `desk-agent.js`)**:
   - Add `web_search` (Bing RSS zero-key) + SSRF-safe `fetch_url` (HTML-to-text) + `macro` (Eastmoney China NBS CPI/PPI/GDP/PMI/M2/Retail + FRED CSV) tools, proxied cleanly via `server.mjs` for browser and direct in Node.
   - Upgrade US `financials` (`market.js`) to return `secFilings` (exact `10-K`/`10-Q` URLs from `data.sec.gov/submissions`) + merged-alias-tag `annualReports` (audited multi-year FY Revenue/OpInc/NI/OCF/CapEx/FinanceLeases/FCF/SBC/R&D/Buybacks).
3. **P1 — Remaining Institutional Calculators (`desk-tools.js`)**:
   - Add `finance.accounting`, `finance.abs`, `finance.hedge`, `finance.actuarial`, `finance.peWaterfall`, `finance.realEstate`, and `finance.brinson` + expand `methods.compliance` with AML/clearing rules.
