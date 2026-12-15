# Findex Harness v3.0 & Corporate Finance Deep Research Blueprint (Track R1)

> **Scope**: Implementation-ready architectural blueprint synthesizing frontier 2025–2026 GitHub financial AI skills, agent harness engineering patterns, and institutional Corporate Finance (公司金融) engines for Findex (`studio/dist/desk-skills.js`, `studio/dist/desk-harness.js`, `studio/dist/desk-tools.js`, `studio/dist/desk-agent.js`).
> **Companion Spec**: Pairs cleanly with Track R2 (`studio/eval/harness-v3-econometrics-research.md` by `@econ-researcher`) for Financial Academic Research & Econometrics.
> **Hard Constraints**: Zero external npm dependencies, pure vanilla JS/ESM-safe IIFE, browser + Node.js `>= 20` + standalone offline `Findex.html`.

---

## 1. Frontier GitHub Financial Skills & Agent Harness Matrix (Steal, Don't Reinvent)

| Source / Repo (2025–2026) | Core Mechanism Proven in Production | Concrete Gap in Findex v2.0 (`desk-agent.js` / `desk-harness.js`) | Direct Adaptation into Findex Harness v3.0 |
|---|---|---|---|
| **`anthropics/financial-services`** (Core Financial Analysis + IB / ER / PE / WM plugins) | **Core + Vertical Skill Hierarchy** (`SKILL.md` procedural checklists for 3-Statement, DCF, Comps, LBO, M&A, Credit Memo, Tearsheet, Earnings Update, Deal Screening, `/debug-model`) + strict human-reviewable work product & source provenance. | `desk-tools.js` has only 7 flat `methods` paragraphs; `desk-agent.js:484-502` eagerly dumps multiple guides into Turn 0 context; lacks 3-Statement, APV/Hamada, Capital Budgeting, Real Options, and Beneish M-Score engines. | Build **`desk-skills.js`** (3-Tier Progressive Disclosure catalog) + 4 new Corporate Finance deterministic engines + `/debug-model`-inspired Accounting Identity & Valuation Invariant auditors. |
| **Anthropic Agent Engineering** (*Building Effective Agents*, *Effective Context Engineering*, *Effective Harnesses for Long-Running Agents*) | **Progressive Disclosure** (TOC → on-demand skill body → deep reference), **Initializer/Ledger state separation** (combatting premature completion & context rot), and **Verifier-Generator Asymmetry** (external code verification beats LLM self-grading). | `sys` in `desk-agent.js:40-59` is `~12.6k` chars every turn (single giant `finance` spec string `~3.2k` chars); guards (`calcGuardUsed`, `marketGuardUsed`, `planGuardUsed`) are scattered booleans without typed domain contracts. | Trim static `sys` by splitting Tier-0 Skill Index + Tier-1 Procedural Skill + Tier-2 Tool Schema Reference; formalize **Domain Execution Contracts**; preserve `verifiedFactLedger` across context compactions. |
| **OpenAI Codex / Harness Engineering** (`AGENTS.md`, Guides + Sensors) | **Agent = Model + Harness**: Pre-action **Guides** (domain rules, schemas) + Post-action **Sensors** (deterministic linters/tests/auditors) + structured patch-feedback loops. | `desk-harness.js` has 8 sensors (strong on Q01–Q10 table cross-foot, weighted returns, draft bleed, option floor, compliance, scope), but lacks **accounting identity**, **corporate finance mathematical invariants**, **evidence-to-ledger numeric grounding**, and **econometric rigor** sensors. | Expand `FinHarness.auditDocument` from **8 → 12 deterministic sensors** (`< 20ms`, 0 LLM calls when clean) with exact patch tickets (`write_file(mode:"patch")`). |
| **SWE-agent (ACI) & Aider** | **Agent-Computer Interface (ACI)** ergonomics: compact tool responses, atomic surgical edits (search/replace patches instead of full rewrites), and automatic post-edit verification before returning. | `write_file(mode:"patch")` and `replace_section` exist, and `write_file` runs embedded audit, but `finance` parameter validation errors still burn turns when models guess param aliases on newly added models. | Enforce strict ACI ergonomics on all new Corporate Finance engines (`makeRateParser`, forgiving standard aliases, explicit formula breakdown strings, and self-verifying balance-check fields). |
| **LangGraph / Deep Agents** | **Stateful Checkpointed Graph + Context Isolation**: Orchestrator holds minimal state; sub-agents (critics/verifiers) run in isolated fresh contexts returning strict typed JSON. | `desk-harness.js:997` runs only ONE monolithic `CRITIC_SYSTEM` prompt for every task regardless of whether it is an IB DCF, an academic DID paper, or a C2 wealth plan. | Replace single critic with **4 Role-Specialized Fresh-Context Critic Personas** (`ib_md`, `academic_referee`, `chief_compliance`, `quant_risk`) routed by the Domain Execution Contract. |
| **`virattt/dexter`** | **Task Planner + Non-Lossy Financial Scratchpad + Self-Verification Pass** reconciling every final reported number against tool observations. | `FactLedger` (`desk-harness.js:183-381`) records 8 finance kinds, but ignores `lbo`, `forensic`, `credit`, `yieldCurve`, `fx`, `peWaterfall`, `brinson`, `accounting`, `estimate`/`compare`/`robustness`, and `verifiedUrls`. | Upgrade to **FactLedger v3**: capture ALL financial + econometric outputs + `verifiedUrls` set; power **Engine 11 (`evidence_grounding`)** to catch numeric drift & fabricated URLs automatically. |
| **BlackRock `AlphaAgents` & `TauricResearch/TradingAgents` & `virattt/ai-hedge-fund`** | Role-specialized multi-perspective lenses (Fundamental, Valuation, Sentiment/Technical, Risk Manager) with structured Bull vs. Bear adversarial debate and risk-profile-conditioned verdicts. | `methods.committee` + `output.debate` landed in Wave 4; needs tighter integration with Corporate Finance sensitivity ranges and IB Investment Committee memos. | Connect `ib-tearsheet` & `ic-macro-committee` skills cleanly to `output.debate`, `brief.triggers`, and `ib_md` / `quant_risk` Critic personas. |
| **`AI4Finance-Foundation/FinRobot` & `OpenBB` & `ValueCell` & `Fin-R1` / `FinanceBench`** | *"Models reason, deterministic engines compute, systems verify"*; standardized multi-market schemas; verifiable chain-of-thought math trajectories grounded in primary filings (10-K/10-Q/NBS). | `FinDeskTools.finance` already covers 27 kinds, but corporate finance modeling (`threeStatement`, `capitalStructure`, `capitalBudgeting`, `realOptions`, `beneishMScore`) had to fall back to ad-hoc `calculate` chains (error-prone on circular debt/interest & binomial trees!). | Ship deterministic zero-dependency pure-JS engines for all 5 Corporate Finance gaps so every complex multi-period/iterative model executes in `< 5ms` with exact mathematical precision. |

---

## 2. Current Codebase Audit & Exact Gaps (`studio/dist/`)

### 2.1 Existing Strengths to Preserve (Do NOT Break)
- **`desk-tools.js`**: 22 tools, 27 `finance.kind` engines (`dcf`, `wacc`, `lbo`, `accounting`, `forensic`, `multiples`, `portfolio`, `brinson`, `credit`, `bond`, `bondPortfolio`, `yieldCurve`, `convertible`, `abs`, `option`, `greeksHedge`, `hedge`, `strategy`, `snowball`, `ma`, `fx`, `bank`, `reit`, `realEstate`, `peWaterfall`, `actuarial`/`pension`, `suitability`, `risk`, `dupont`), plus `write_file` (`create`/`append`/`patch`/`replace_section`/`replace`).
- **`desk-harness.js` (v2.0)**: `createFactLedger`, `extractMarkdownTables`, `splitSections`, `detectClosedSections`, 8-engine `auditDocument`, `formatAuditFeedback`, `buildCriticMessages`, `parseCriticResponse`.
- **`desk-agent.js`**: Streaming JSON action parser, auto-continuation, `plan` + `onPlan` + wrap-up auto-completion, `audit_document` auto-repair loop (max 2), and 1-pass fresh-context Critic.

### 2.2 Concrete Gaps Identified for Wave 9 (Harness v3.0)
1. **Prompt & Method Bloat**: `desk-agent.js:40-59` injects a monolithic system prompt + all 22 verbose tool specs every turn; `desk-agent.js:484-502` eagerly injects up to 8 flat `methods` strings with no separation between concise index, procedural checklist, and tool-schema reference.
2. **Missing Corporate Finance Engines**:
   - No linked **3-Statement Model** (`IS → CF → BS` with circular interest + automatic Revolver/Cash plug + balance-sheet check).
   - No **Capital Structure & Payout Engine** (Hamada unlever/relever $\beta$, optimal leverage WACC curve, APV with Miles-Ezzell vs. constant-debt tax shield, buyback vs. dividend EPS accretion, sustainable growth $g^*$).
   - No **Capital Budgeting Engine** (NPV, IRR + multiple-IRR warning, MIRR, Payback, Discounted Payback, PI, EAA for unequal project lives, Crossover Rate).
   - No **Real Options CRR Binomial Lattice** (Defer, Abandon, Expand, Contract managerial flexibility).
   - `forensic` lacks **Beneish 8-Factor M-Score** and **DPO / Cash Conversion Cycle (CCC)**; `credit` Altman `nonmanufacturing`/`emerging` omits the `+3.25` constant in the classic emerging-market Z'' bond-rating variant (`desk-tools.js:1689`).
3. **Harness v2.0 Blind Spots**:
   - `FactLedger.record()` drops `forensic`, `lbo`, `credit`, `yieldCurve`, `accounting`, `estimate`/`compare`/`robustness`, and all verified URLs — making programmatic numeric-grounding and URL-hallucination checks impossible.
   - `auditDocument()` does not check **accounting identities** (`A = L + E`, `EndCash = BegCash + OCF + ICF + CFF`, `Eq = EV - NetDebt`), **corporate finance invariants** (`WACC > g`, `Kd(1-T) < WACC < Ke`, sensitivity monotonicity, Hamada $\beta_L \ge \beta_U$), **FactLedger-to-prose numeric drift**, or **econometric star/p-value rigor**.
   - `CRITIC_SYSTEM` is a single generalist prompt — it misses IB-specific traps (e.g. EV/EBITDA vs Equity Value mismatch, mid-year vs end-of-year convention inconsistency, unlevered vs levered FCF WACC mismatch) and Academic Referee #2 rigor (addressed in Track R2).

---

## 3. Zero-Dependency Pure-JS Corporate Finance Engine Specs (`studio/dist/desk-tools.js`)

All new `financeCalc` kinds MUST use existing `parseNum`, `parseRate`, `makeRateParser`, `roundSig`, `solveIRR`, `finite`, and `normCdf` helpers — zero external dependencies, deterministic, `< 5ms` runtime.

### 3.1 `kind: "threeStatement"` (Aliases: `"three_statement"`, `"3statement"`, `"fsm"`)
**Purpose**: Build a fully integrated $N$-year ($1 \le N \le 10$) Income Statement, Cash Flow Statement, and Balance Sheet with automatic **Revolver / Cash Plug**, **fixed-point circular interest convergence**, and **guaranteed $A = L + E$ reconciliation**.

- **Input Schema**:
  ```js
  {
    kind: "threeStatement",
    years: 3, // default 3, max 10 (or inferred from revenueGrowth array length)
    base: {
      revenue: 1000,
      cash: 120, receivables: 150, inventory: 100, ppe: 500, otherAssets: 80, // totalAssets = 950
      payables: 110, debt: 300, otherLiabilities: 40, // totalLiab = 450
      equity: 500 // commonStock + retainedEarnings; verify base balance!
    },
    assumptions: {
      revenueGrowth: 0.10,       // number or array[years] (parsed via makeRateParser)
      cogsPct: 0.60,             // OR grossMarginPct: 0.40 (number or array)
      sgaPct: 0.15,              // SG&A % of revenue
      rdPct: 0.05,               // optional R&D % of revenue (default 0)
      daPctOfRev: 0.05,          // OR daPctOfPpe (default daPctOfRev = 0.05)
      capexPctOfRev: 0.07,       // CapEx % of revenue (positive outflow magnitude)
      dsoDays: 55, dioDays: 60, dpoDays: 65, // working capital drivers (daysInYear = 365)
      taxRate: 0.25,
      interestRate: 0.05,        // debt interest rate
      cashYield: 0.015,          // optional interest earned on cash (default 0)
      useAvgBalanceInterest: false, // true -> solves circularity via 12-iter fixed point (<1e-10)
      dividendPayoutPct: 0.20,   // % of positive Net Income
      mandatoryDebtRepayment: 0, // number or array[years]
      minCash: 50,               // minimum operating cash floor; triggers automatic Revolver draw!
      revolverRate: 0.06,        // optional; defaults to interestRate
      autoSweepRevolver: true    // excess cash above minCash pays down revolver balance first
    }
  }
  ```
- **Exact Accounting Equations (for each year $t = 1 \dots N$)**:
  1. **Base Validation**: Verify `baseAssets = cash + ar + inv + ppe + otherAssets`, `baseLiab = ap + debt + otherLiab`, `baseBalanceGap = baseAssets - (baseLiab + equity)`. If `|baseBalanceGap| > 1e-4`, record `baseBalanced: false` warning (and optionally report exact gap) without silently corrupting inputs.
  2. **Operating Block**:
     - $\text{Rev}_t = \text{Rev}_{t-1}(1 + g_t)$
     - $\text{COGS}_t = \text{Rev}_t \cdot c_t$ (or $\text{Rev}_t(1 - GM_t)$); $\text{GP}_t = \text{Rev}_t - \text{COGS}_t$
     - $\text{OpEx}_t = \text{Rev}_t(\text{sga}_t + \text{rd}_t)$; $\text{D\&A}_t = \text{Rev}_t \cdot da_t$ (or $\text{PPE}_{t-1} \cdot da_{ppe}$)
     - $\text{EBIT}_t = \text{GP}_t - \text{OpEx}_t - \text{D\&A}_t$; $\text{EBITDA}_t = \text{EBIT}_t + \text{D\&A}_t$
  3. **Working Capital & PPE**:
     - $\text{AR}_t = \text{Rev}_t \cdot \frac{\text{DSO}_t}{365}$, $\text{Inv}_t = \text{COGS}_t \cdot \frac{\text{DIO}_t}{365}$, $\text{AP}_t = \text{COGS}_t \cdot \frac{\text{DPO}_t}{365}$
     - $\Delta\text{NWC}_t = (\text{AR}_t - \text{AR}_{t-1}) + (\text{Inv}_t - \text{Inv}_{t-1}) - (\text{AP}_t - \text{AP}_{t-1})$
     - $\text{CapEx}_t = \text{Rev}_t \cdot \text{capexPct}_t$; $\text{PPE}_t = \text{PPE}_{t-1} + \text{CapEx}_t - \text{D\&A}_t$
  4. **Circular Interest & Cash/Revolver Plug (Fixed-Point Loop, up to 20 iters, tol `1e-10`)**:
     - Start with `endDebt = termDebt_t + rev_t`, `endCash = begCash`.
     - $\text{IntExp}_t = \text{termAvg} \cdot r_d + \text{revAvg} \cdot r_{rev}$ (`beg` if `!useAvgBalanceInterest`, `(beg+end)/2` if `true`).
     - $\text{IntInc}_t = \text{cashAvg} \cdot r_c$; $\text{EBT}_t = \text{EBIT}_t - \text{IntExp}_t + \text{IntInc}_t$; $\text{Tax}_t = \max(0, \text{EBT}_t \cdot T)$; $\text{NI}_t = \text{EBT}_t - \text{Tax}_t$.
     - $\text{OCF}_t = \text{NI}_t + \text{D\&A}_t - \Delta\text{NWC}_t$; $\text{ICF}_t = -\text{CapEx}_t$; $\text{FCF}_t = \text{OCF}_t - \text{CapEx}_t$.
     - $\text{Div}_t = \max(0, \text{NI}_t) \cdot \text{payout}_t$; $\text{termRepay}_t = \min(\text{begTermDebt}, \text{mandatory}_t)$.
     - Pre-revolver ending cash: $\text{Cash}_{pre} = \text{begCash} + \text{OCF}_t + \text{ICF}_t - \text{Div}_t - \text{termRepay}_t$.
     - Revolver plug: if $\text{Cash}_{pre} < \text{minCash}$, $\Delta\text{Rev}_t = \text{minCash} - \text{Cash}_{pre}$ (draw); else if `autoSweepRevolver` and $\text{begRev} > 0$, $\Delta\text{Rev}_t = -\min(\text{begRev}, \text{Cash}_{pre} - \text{minCash})$ (paydown); else $0$.
     - $\text{CFF}_t = -\text{Div}_t - \text{termRepay}_t + \Delta\text{Rev}_t$; $\text{EndCash}_t = \text{begCash} + \text{OCF}_t + \text{ICF}_t + \text{CFF}_t$; $\text{EndEq}_t = \text{begEq} + \text{NI}_t - \text{Div}_t$.
  5. **Hard Balance Verification**:
     - $\text{Assets}_t = \text{EndCash}_t + \text{AR}_t + \text{Inv}_t + \text{PPE}_t + \text{OtherA}$; $\text{L+E}_t = \text{AP}_t + \text{EndTermDebt}_t + \text{EndRev}_t + \text{OtherL} + \text{EndEq}_t$; `balanceGap = Assets_t - (L+E)_t` (guaranteed `< 1e-8` when base is balanced!).
- **Output Schema**: `{ kind: "threeStatement", baseBalanced, baseBalanceGap, allYearsBalanced, maxBalanceGap, years: [{ year, incomeStatement, cashFlowStatement, balanceSheet, ratios: { grossMarginPct, ebitMarginPct, netMarginPct, roePct, roicPct, netDebt, netDebtToEbitda, interestCoverage, fcf, nwc, deltaNwc, cccDays }, balanceCheck: { assets, liabPlusEquity, gap, balanced } }] }`.

### 3.2 `kind: "capitalStructure"` (Aliases: `"capital_structure"`, `"apv"`, `"hamada"`, `"buyback"`)
**Purpose**: Unified Corporate Finance capital structure, tax shield, leverage optimization, and payout/buyback decision engine.

- **Sub-Module A — Hamada Levered/Unlevered Beta & Target WACC**:
  - Given `leveredBeta` (or `unleveredBeta`), `currentDebt`, `currentEquity` (or `currentDE`), `taxRate`, `rf`, `erp`, and `targetDE` (or `targetDebtWeight`):
  - $\beta_U = \frac{\beta_L}{1 + (1 - T)(D/E)_{\text{cur}}}$
  - $\beta_{L,\text{target}} = \beta_U \cdot \left[1 + (1 - T)(D/E)_{\text{target}}\right]$
  - $K_e = R_f + \beta_{L,\text{target}} \cdot ERP$, $\text{WACC} = w_E K_e + w_D K_d(1 - T)$.
  - Optional **`leverageGrid`**: array of `{ debtWeightPct, costOfDebt, distressCostPv? }` (or default grid `[0, 10, 20, 30, 40, 50, 60]` with synthetic credit spread schedule if provided) → computes $\beta_L$, $K_e$, `WACC`, and implied firm value `FCFF_1 / (WACC - g)` at each rung, returning `optimalCapitalStructure` (min WACC / max Value)!
- **Sub-Module B — Adjusted Present Value (APV)**:
  - Inputs: `unleveredCashflows` (or `unleveredValue`), `unleveredCostOfEquity` ($r_U = R_f + \beta_U \cdot ERP$), `terminalGrowth?`, `debtSchedule` (array of beginning debt per year or constant `debt`), `costOfDebt` ($r_D$), `taxRate`, `taxShieldConvention?: "constant_debt" | "constant_leverage"` (default `"constant_debt"` → discounts annual $D_t r_D T$ at $r_D$; `"constant_leverage"` → Miles-Ezzell/Harris-Pringle discounts at $r_U$), `terminalDebt?`, `distressProbability?`, `distressLossPct?`, `pvDistressCost?`, `issuanceCost?`.
  - Formula:
    $$V_U = \sum_{t=1}^{N}\frac{\text{FCFF}_t}{(1+r_U)^t} + \frac{\text{TV}_U}{(1+r_U)^N}, \quad PV(\text{TS}) = \sum_{t=1}^{N}\frac{D_{t-1} r_D T}{(1+r_{TS})^t} + \frac{\text{TV}_{TS}}{(1+r_{TS})^N}$$
    $$V_{\text{APV}} = V_U + PV(\text{TS}) - PV(\text{Distress}) - \text{IssuanceCost}, \quad E_{\text{APV}} = V_{\text{APV}} - D_0 + \text{Cash}_0$$
- **Sub-Module C — Share Buyback vs. Dividend & Sustainable Growth**:
  - Inputs: `netIncome`, `shares`, `sharePrice`, `buybackAmount` (or `dividendAmount`), `fundingSource?: "cash" | "debt"`, `fundingRate` (pre-tax cash yield or debt interest rate), `taxRate`, `bookEquity?`.
  - Exact formulas:
    - $\text{EPS}_0 = \text{NI} / N_0$, $\text{P/E}_0 = P / \text{EPS}_0$, $\text{EarningsYield} = \text{EPS}_0 / P = 1 / (\text{P/E}_0)$
    - $\text{AfterTaxFundingCost} = r_{\text{fund}}(1 - T)$, $\text{BreakevenPE} = 1 / \text{AfterTaxFundingCost}$
    - $\text{SharesRepurchased} = \text{Buyback} / P$, $N_1 = N_0 - \text{SharesRepurchased}$
    - $\text{NI}_1 = \text{NI} - \text{Buyback} \cdot r_{\text{fund}}(1 - T)$, $\text{EPS}_1 = \text{NI}_1 / N_1$
    - Accretion invariant: `EPS_1 > EPS_0` iff `EarningsYield > AfterTaxFundingCost` (equivalently `P/E_0 < 1 / [r_fund*(1-T)]`)!
    - Sustainable growth: if `bookEquity` and `dividendPayoutPct` provided, `ROE = NI / bookEquity`, `retentionRatio = 1 - payout`, `sustainableGrowthPct = ROE * retentionRatio * 100`.
- **Edge Cases**: Reject `sharesRepurchased >= shares` (100% equity retired); handle `taxRate` in decimal or `%` via `makeRateParser`; verify `unleveredCostOfEquity > terminalGrowth`.

### 3.3 `kind: "capitalBudgeting"` (Aliases: `"capital_budgeting"`, `"npv"`, `"mirr"`, `"project"`)
**Purpose**: Complete institutional project evaluation & mutually exclusive project ranking.

- **Input Schema**:
  ```js
  {
    kind: "capitalBudgeting",
    cashflows: [-1000, 350, 400, 450, 300], // t=0..N
    discountRate: 0.10,                     // WACC / hurdle rate
    financeRate: 0.08,                      // optional MIRR financing rate (default = discountRate)
    reinvestRate: 0.10,                     // optional MIRR reinvestment rate (default = discountRate)
    compareProject?: { name: "方案B", cashflows: [-1000, 500, 450, 350] } // optional unequal-life comparison!
  }
  ```
- **Exact Formulas**:
  - $\text{NPV} = \sum_{t=0}^{N} \frac{CF_t}{(1+r)^t}$
  - $\text{IRR}$ via `solveIRR(cashflows)` + **Sign-Change Check**: count sign flips in `cashflows`; if `signChanges > 1`, set `nonConventionalCashflows: true` and warn *"存在多次符号变换，IRR 可能不唯一，请以 NPV 与 MIRR 为准"*.
  - $\text{MIRR} = \left(\frac{\sum_{CF_t > 0} CF_t (1+r_{\text{reinv}})^{N-t}}{\sum_{CF_t < 0} |CF_t| / (1+r_{\text{fin}})^t}\right)^{1/N} - 1$
  - **Payback Period**: exact linear interpolation of cumulative undiscounted cash flow crossing `0`.
  - **Discounted Payback Period**: exact linear interpolation of cumulative discounted cash flow crossing `0`.
  - **Profitability Index (PI)**: $\frac{\sum_{t=1}^{N} CF_t/(1+r)^t}{|CF_0|}$ (or $1 + \text{NPV}/PV(\text{outflows})$).
  - **Equivalent Annual Annuity (EAA)**: $\text{EAA} = \text{NPV} \cdot \frac{r}{1 - (1+r)^{-N}}$ (essential when comparing unequal-life repeatable projects!).
  - **Crossover Rate** (when `compareProject` supplied): solve `IRR` of incremental cashflow stream `[CF_A[t] - CF_B[t]]` (padded to max length) and report `npvWinner` vs `irrWinner` vs `eaaWinner`!

### 3.4 `kind: "realOptions"` (Aliases: `"real_options"`, `"binomial"`, `"crr"`)
**Purpose**: Cox-Ross-Rubinstein (CRR) $N$-step binomial lattice for real options (Defer, Abandon, Expand, Contract) & American equity options.

- **Input Schema**:
  ```js
  {
    kind: "realOptions",
    optionType: "defer" | "abandon" | "expand" | "contract", // default "defer"
    projectPv: 100,        // V0: PV of expected operating cash flows
    capex: 110,            // I: initial investment (for defer)
    vol: 0.30,             // sigma: annualized volatility of project value
    rate: 0.04,            // r: continuous risk-free rate
    divYield: 0,           // q: cashflow leakage / opportunity cost of waiting (default 0)
    years: 2,              // T: option maturity
    steps: 50,             // N: lattice steps (default 50, clamped 4..400; O(N^2) < 1ms!)
    american: true,        // default true for real options
    salvageValue?: 75,     // for "abandon"
    expandFactor?: 1.5,    // for "expand" (e.g. +50% scale -> multiplier 0.5 incremental PV)
    expandCost?: 45,       // additional CapEx to expand
    contractFactor?: 0.5,  // for "contract" (shrinks scale by 50%, saves contractSavings)
    contractSavings?: 55
  }
  ```
- **Exact CRR Lattice Math**:
  - $\Delta t = T/N$, $u = e^{\sigma\sqrt{\Delta t}}$, $d = 1/u$, $p = \frac{e^{(r-q)\Delta t} - d}{u - d}$. Guard $0 < p < 1$ (if violated, raise clear arbitrage/step error suggesting larger `steps`).
  - Terminal node values $V_{N,j} = V_0 u^j d^{N-j}$ ($j = 0 \dots N$):
    - `defer`: $\max(0, V_{N,j} - I)$
    - `abandon`: $\max(V_{N,j}, L)$
    - `expand`: $\max(V_{N,j}, e \cdot V_{N,j} - I_{\text{exp}})$
    - `contract`: $\max(V_{N,j}, (1 - c) V_{N,j} + S_{\text{con}})$
  - Backward induction ($i = N-1 \dots 0$): $C_{i,j} = e^{-r\Delta t}[p C_{i+1,j+1} + (1-p) C_{i+1,j}]$; if `american`, apply `Math.max(C_{i,j}, intrinsic(V_{i,j}))`.
  - **Value Decomposition**:
    - For `defer`: `staticNpv = projectPv - capex`, `expandedNpv = C_{0,0}`, `realOptionValue = expandedNpv - Math.max(0, staticNpv)`, `decision = (expandedNpv > Math.max(0, staticNpv) + 1e-6) ? "延迟等待更优（保留期权价值）" : (staticNpv > 0 ? "立即投资" : "放弃项目")`.
    - For `abandon` / `expand` / `contract`: `staticNpv = projectPv - (capex || 0)`, `expandedNpv = C_{0,0} - (capex || 0)`, `realOptionValue = C_{0,0} - projectPv`.

### 3.5 Precision Additions to Existing `finance.forensic` & `finance.credit`
1. **Beneish 8-Factor M-Score (in `finance.forensic`)**:
   - When a period `p` and prior period `prev` provide (`revenue`, `ar`, `cogs`, `sga`, `depreciation`, `ppe`, `currentAssets`, `totalAssets`, `totalDebt`/`longTermDebt`, `currentLiabilities`, `netIncome`, `ocf`):
   - Compute exact 8 ratios:
     - $\text{DSRI} = \frac{\text{AR}_t / \text{Rev}_t}{\text{AR}_{t-1} / \text{Rev}_{t-1}}$, $\text{GMI} = \frac{\text{GM}_{t-1}}{\text{GM}_t}$, $\text{AQI} = \frac{1 - (\text{CA}_t + \text{PPE}_t)/\text{TA}_t}{1 - (\text{CA}_{t-1} + \text{PPE}_{t-1})/\text{TA}_{t-1}}$
     - $\text{SGI} = \frac{\text{Rev}_t}{\text{Rev}_{t-1}}$, $\text{DEPI} = \frac{\text{DepRate}_{t-1}}{\text{DepRate}_t}$ where $\text{DepRate} = \frac{\text{Dep}}{\text{Dep} + \text{PPE}}$, $\text{SGAI} = \frac{\text{SGA}_t/\text{Rev}_t}{\text{SGA}_{t-1}/\text{Rev}_{t-1}}$
     - $\text{LVGI} = \frac{(\text{CL}_t + \text{LTD}_t)/\text{TA}_t}{(\text{CL}_{t-1} + \text{LTD}_{t-1})/\text{TA}_{t-1}}$, $\text{TATA} = \frac{\text{NI}_t - \text{OCF}_t}{\text{TA}_t}$
     - $M = -4.84 + 0.92\,\text{DSRI} + 0.528\,\text{GMI} + 0.404\,\text{AQI} + 0.892\,\text{SGI} + 0.115\,\text{DEPI} - 0.172\,\text{SGAI} + 4.679\,\text{TATA} - 0.327\,\text{LVGI}$
     - Auto-flag redFlag when $M > -1.78$ (*"Beneish M-Score > -1.78，盈余操纵统计风险偏高"*); gracefully compute when all 8 terms exist (or 5-factor M-Score if `sga`/`depreciation` omitted).
2. **Full Cash Conversion Cycle (`dpoDays`, `cccDays`) in `finance.forensic`**:
   - Add `ap` (`payables`, `accountsPayable`) extraction; compute `dpoDays = (ap / cogs) * daysInPeriod` and `cccDays = dsoDays + dioDays - dpoDays`, plus YoY `cccChangeDays`.
3. **Altman Z''-Score Emerging Market Variant (in `finance.credit`)**:
   - Keep `nonmanufacturing` ($Z'' = 6.56 X_1 + 3.26 X_2 + 6.72 X_3 + 1.05 X_4$, safe `> 2.60`, distress `< 1.10`) and add `emerging` / `em` with Altman (1995) constant $+3.25$ ($Z''_{EM} = 3.25 + 6.56 X_1 + 3.26 X_2 + 6.72 X_3 + 1.05 X_4$, safe `> 5.85`, distress `< 4.35`, with bond-rating equivalent note) so both academic conventions are exact!

---

## 4. Progressive-Disclosure Skill Architecture (`studio/dist/desk-skills.js`)

Model directly after **Anthropic Agent Skills (`SKILL.md` 3-tier disclosure)** and **`anthropics/financial-services`** core + vertical plugins, eliminating Turn-0 prompt bloat while boosting specialized precision.

### 4.1 3-Tier Loading Architecture
- **Tier 0 — Always-On Compact Skill Index (~380 tokens injected into `sys` or `env.skillCatalog`)**:
  - Array of `{ id, domain, title, triggers, tools }` — 1 line per skill, NEVER full guidelines!
- **Tier 1 — On-Demand Procedural Skill Playbook (Auto-route top 1–2 matching skills OR load via `method({ names: [...] })`)**:
  - Structured object `{ id, domain, name, source, contract, checklist: [...], mandatoryTools: [...], antiPatterns: [...], outputContract: {...} }`.
- **Tier 2 — Deep Tool Parameter Reference (`method({ names: [...], detail: "full" })` OR auto-injected on first tool-parameter error)**:
  - Compact JSON parameter recipes for complex models (`threeStatement`, `capitalStructure`, `realOptions`, `bondPortfolio`, `accounting`, `robustness`) — keeps Turn 0 ultra-lean while eliminating retry loops!

### 4.2 Complete Financial Skill Registry (`globalThis.FinSkills`)

| Skill ID | Domain Contract | Adapted From | Mandatory Tools & Key Procedural Checkpoints |
|---|---|---|---|
| `corpfin-3stmt-valuation` | `corporate_finance` | `anthropics/financial-services` (Financial Analysis) | `threeStatement`, `wacc`, `dcf`, `multiples`. Enforce: base BS check → 3-statement cash plug ($A=L+E$) → WACC ($K_d(1-T) < \text{WACC} < K_e$) → 2-stage DCF + equity bridge + WACC×g grid + exit-multiple cross-check! |
| `corpfin-capital-ma-lbo` | `corporate_finance` | `anthropics/financial-services` (IB + PE) | `capitalStructure`, `capitalBudgeting`, `realOptions`, `ma`, `lbo`, `peWaterfall`. Enforce: Hamada $\beta_U \leftrightarrow \beta_L$, APV additivity, buyback P/E threshold, M&A pre/after-tax tranche costs + zero-synergy caveat, LBO cash sweep & 3-driver value bridge, MIRR/EAA for unequal lives. |
| `er-tearsheet-comps` | `equity_research` | `anthropics/financial-services` (ER) + `TradingAgents` + `FinRobot` | `quote`, `financials`, `market_intel`. Enforce: live price/PE/PB + 3Y valuation percentile + live peer comps + capital flow/margin + `FinTechnical` signals + `parentNetMarginPct` vs `netMarginPct` + overseas revenue ≠ volume rule + paired `[!BULL]`/`[!BEAR]`/`[!VERDICT]` + dual triggers. |
| `forensic-audit` | `forensic_audit` | `virattt/dexter` + `anthropics/financial-services` (`/debug-model`) | `forensic`, `dupont`, `accounting`, `multiples`, `option`. Enforce: OCF/NI, FCF, `FCF_ex_SBC` (no SBC double-add or GAAP NI double-subtract!), Beneish M-Score, Sloan accruals (avg assets), CCC (DSO+DIO-DPO), BS non-balance multi-hypothesis conditional ROE, fake policy detection, Put-Call Parity `cashflowProof`. |
| `fi-derivs-quant` | `fixed_income_derivatives` | `QuantConnect/Lean` + `FinRobot` | `bond`, `bondPortfolio`, `yieldCurve`, `convertible`, `abs`, `option`, `greeksHedge`, `strategy`, `snowball`, `hedge`, `credit`, `fx`. Enforce: DV01 unit discipline, non-parallel KRD twist, Protective Put floor invariant, Snowball Down-and-In Put decomposition, Merton RN vs Physical PD, DGV zero-residual check. |
| `ic-macro-portfolio` | `equity_research` | `AlphaAgents` + `TradingAgents` + `ai-hedge-fund` | `macro`, `quote`, `portfolio`, `brinson`. Enforce: strict user asset-universe fidelity (zero unauthorized substitutions), closed-book vs live isolation, GMV/MaxSharpe/ERC exact simplex weights, BHB/BF additivity, dual defensive vs thesis-falsification triggers. |
| `wealth-compliance` | `wealth_compliance` | `anthropics/financial-services` (WM) | `suitability`. Enforce: C1–C5 vs R1–R5 hard cap, official prospectus rating disclosure, emergency cash floor, weighted return/income range, ZERO promissory "保本" wording on R2+ NAV products, contract-dependent margin liquidation notice, AML CTR/STR (5万/20万/50万/200万) & Anti-Tipping-Off. |
| `econ-empirical-did` / `econ-asset-pricing` / `econ-academic-memo` | `empirical_academic` | `Auto-Empirical-Research-Skills` (AERS) | *Defined in detail by Track R2 (`harness-v3-econometrics-research.md`)* — registered cleanly in the exact same `FinSkills` API (`listCatalog`, `route`, `get`, `getContract`)! |

- **Backward Compatibility**: `FinDeskTools.methods` remains intact as a thin projection over `FinSkills` so all existing tests (`method({ names: ["markets", "modeling", ...] })`) pass with zero breaking changes!

---

## 5. Harness v3.0 Architecture (`studio/dist/desk-harness.js` + `desk-agent.js`)

### 5.1 Domain-Typed Execution Contracts (`FinHarness.resolveContract`)
Replace scattered turn-loop booleans with a single declarative contract computed once at Turn 0 (and refined if new tools run):
```js
{
  primaryDomain: "corporate_finance" | "equity_research" | "fixed_income_derivatives" | "forensic_audit" | "wealth_compliance" | "empirical_academic" | "multi_domain",
  activeDomains: [...],
  skillIds: [...],            // max 2 auto-loaded Tier-1 skills (or 3 for multi_domain mega-docs)
  requireCompute: true|false, // replaces ad-hoc expectsCompute
  requireLiveData: true|false,
  deliverableMode: "prose" | "file" | "mega_file",
  auditEngines: ["table_crossfoot", ..., "accounting_identity", "corpfin_invariants", "evidence_grounding", ...],
  criticPersona: "ib_md" | "academic_referee" | "chief_compliance" | "quant_risk" | "composite",
  maxAutoRepairs: 2
}
```

### 5.2 FactLedger v3 Upgrades (`createFactLedger`)
Extend `record(name, args, val)` in `desk-harness.js` to store:
1. **`computations`** — add structured extractors for:
   - `threeStatement`: `{ allYearsBalanced, maxBalanceGap, finalYear: { revenue, ebit, netIncome, ocf, fcf, endingCash, totalAssets, totalDebt, equity } }`
   - `capitalStructure`: `{ unleveredBeta, targetLeveredBeta, targetWaccPct, apvFirmValue, apvEquityValue, buybackProFormaEps, buybackAccretive, sustainableGrowthPct }`
   - `capitalBudgeting`: `{ npv, irrPct, mirrPct, pi, eaa, paybackYears, discountedPaybackYears, nonConventionalCashflows }`
   - `realOptions`: `{ optionType, staticNpv, expandedNpv, realOptionValue, decision }`
   - `forensic`: `{ periods: [{ period, fcf, sbcAdjustedFcf, ocfToNetIncomePct, dsoDays, dpoDays, cccDays, sloanAccrualPct, beneishMScore }] }`
   - `lbo`, `credit` (Altman Z/Z'' + Merton DD/PD/spread), `yieldCurve`, `accounting`, `fx`, `peWaterfall`, `brinson`, `portfolio`
   - `estimations` (from `estimate`, `compare`, `timeseries`, `robustness` — feeding Engine 12!)
2. **`verifiedUrls` (`Set`)**: Automatically record every URL returned by `web_search`, `fetch_url`, `financials` (`secFilings[].url`, `latestAnnouncements[].url`), `macro` (`url`), and `papers` (`url`).
3. **Compaction Pinning**: `verifiedFactLedger` stays pinned in `buildContext()` BEFORE `events` compaction so even on 50-turn mega-docs, verified numbers NEVER evaporate!

### 5.3 12-Engine Deterministic Programmatic Auditor (`auditDocument` v3.0, `< 20ms`)
Keep all existing **Engines 1–8** intact (`table_crossfoot`, `weighted_return_check`, `draft_bleed`, `internal_consistency`, `compliance_redline`, `fact_ledger_drift`, `scope_isolation`, `section_coverage`) and add **Engines 9–12**:

| # | Engine ID | Exact Deterministic Invariants Checked (Zero False Positives) |
|---|---|---|
| **9** | **`accounting_identity`** | **(a) Balance Sheet Identity**: In any Markdown table with rows matching `总资产` / `资产总计`, `总负债` / `负债合计`, and `股东权益` / `所有者权益` (excluding forensic audit sections explicitly testing an imbalanced source table!), verify `|Assets - (Liabilities + Equity)| <= max(0.05, 0.002 * Assets)` across EVERY forecast column! **(b) Equity Bridge Identity**: If prose/table states `EV`, `净债务` (`Net Debt`), and `股权价值` (`Equity Value`) with no MI/Pref/NonOpAssets mentioned, check `|Equity - (EV - NetDebt)| <= max(0.1, 0.01 * EV)`. **(c) FCF Identity**: Where `OCF`, `CapEx`, and `标准FCF` appear in the same table column, verify `|FCF - (OCF - |CapEx|)| <= max(0.05, 0.01 * |OCF|)`. |
| **10** | **`corpfin_invariants`** | **(a) WACC Bracket Rule**: If a section cites `Ke` (权益成本), tax-adjusted `Kd*(1-T)` (税后债务成本), and `WACC` with `0 < D/V < 1` and `Ke > Kd*(1-T)`, assert strictly `Kd*(1-T) <= WACC <= Ke`! **(b) Gordon Growth Domain & TV Warning**: Assert `WACC > g` strictly; emit warning if `终值占比 > 85%` without an exit-multiple cross-check. **(c) DCF Sensitivity Monotonicity**: In any WACC × g Markdown sensitivity matrix (`rows = WACC ascending`, `cols = g ascending`), verify values decrease down each column (higher WACC → lower value) and increase across each row (higher `g` → higher value)! **(d) Hamada & Buyback Sign Rules**: If `β_U`, `β_L`, and `D/E > 0` appear together, assert `β_L >= β_U`; if `capitalStructure` computed `buybackAccretive: true/false`, verify prose conclusion matches! |
| **11** | **`evidence_grounding`** | **(a) Key Numeric Grounding vs. FactLedger**: For high-stakes canonical numbers in `factLedger.computations` (DCF `enterpriseValue`/`pricePerShare`, M&A `proFormaEps`/`totalBreakevenPreTaxSynergy`, LBO `irrPct`/`mom`, APV `apvFirmValue`, Capital Budgeting `npv`/`mirrPct`, 3-Statement `endingCash`), if the document cites the same labeled metric (e.g., `每股内在价值` / `备考 EPS` / `净现值 NPV`) with a value deviating `> 1.5%` from the tool's verified output, flag an exact drift error! **(b) URL Fabrication Guard**: Extract all `https?://...` URLs in the deliverable (excluding example placeholders); if `factLedger.verifiedUrls.size > 0` and a deep document URL (e.g., `sec.gov/Archives/edgar/...` or `stats.gov.cn/.../*.html` or `doi.org/10....`) was NOT returned by any tool call AND was not present in the user prompt/attachments, flag an unverified/potentially fabricated URL error! |
| **12** | **`econometric_rigor`** | Pluggable deterministic validator for Track R2 (`harness-v3-econometrics-research.md`): star-vs-p-value mismatch (`*`/`**`/`***` vs printed `p`), `N`/`R²`/`coef`/`SE` drift vs `factLedger.estimations`, staggered-DID TWFE caveat check, and causal-claim vs. correlational wording check (auto-activated whenever `empirical_academic` contract is active or regression tables are detected). |

### 5.4 Role-Specialized Fresh-Context Critic Personas (`FinHarness.CRITIC_PERSONAS`)
Select via `contract.criticPersona` in `desk-agent.js` (still strictly isolated fresh context, `temperature: 0.1`, returns exact JSON `{ passed, criticalIssues }`):

1. **`ib_md` (IB Managing Director / Investment Committee Chair)**:
   - Focuses on: 3-Statement linkage & circularity; Unlevered FCF vs. WACC consistency (never mix Levered FCF with WACC!); Equity Bridge sign errors (`- Net Debt`, `- MI`, `- Pref`, `+ NonOp`); M&A zero-synergy caveat & blended cost of funds; LBO cash sweep & IRR/MOIC; Peer Comps EV vs. Equity multiple consistency; Tearsheet valuation percentile / `parentNetMarginPct` vs. `netMarginPct` / overseas revenue ≠ volume.
2. **`academic_referee` (Top-Journal Referee #2 — JF / JFE / RFS / AER)**:
   - Focuses on: Identification & omitted variable bias; Staggered-DID negative weighting caveat; Parallel-trend pre-period test honesty; IV exclusion restriction & first-stage weak-IV F-stat (`< 10`); Clustering level matching treatment assignment; Star-vs-p-value & three-line table completeness; Causal overclaiming on observational correlations.
3. **`chief_compliance` (Chief Compliance Officer & Fiduciary Risk Counsel)**:
   - Focuses on: C1–C5 vs. R1–R5 hard suitability cap (no arbitrary product risk downgrades); Zero promissory "保本" language on R2+ NAV products; Emergency liquidity floor; Weighted portfolio expected return & income arithmetic; Contract-dependent margin liquidation caveat; AML CTR/STR thresholds & Anti-Tipping-Off; Closed-book vs. live-data isolation.
4. **`quant_risk` (Derivatives, Fixed Income & Credit Risk Head)**:
   - Focuses on: Put-Call Parity arbitrage cashflow proof & hedging direction; Protective Put / Collar downside floor invariant; Snowball Down-and-In Put + autocall decomposition; DV01/KRD unit & contract-multiplier precision; Merton RN vs. Physical PD explanation; Portfolio optimization simplex constraints & asset-universe fidelity; Real options static vs. expanded NPV.
5. **`composite` (Multi-Domain Senior Reviewer — for 6–10 question multi-domain dossiers)**:
   - Automatically composes a concise bullet list combining ONLY the checklists of the active domains detected in `contract.activeDomains` — never wasting tokens on irrelevant domains!

---

## 6. Clean Implementation Roadmap (Zero-Conflict Module Split)

1. **`studio/dist/desk-skills.js` *(NEW, loaded before `desk-tools.js` & bundled via `index.html` + `export.mjs`)***:
   - Exports `globalThis.FinSkills` (`CATALOG`, `SKILLS`, `listCatalog()`, `route(intentText, opts)`, `get(names, detail)`, `resolveContract(intentText, opts)`), integrating both Track R1 Corporate Finance/Markets/Compliance skills and Track R2 Academic/Econometrics skills.
2. **`studio/dist/desk-tools.js`**:
   - Add `threeStatement`, `capitalStructure`, `capitalBudgeting`, `realOptions` to `financeCalc`; add Beneish M-Score & DPO/CCC to `forensic`; add EM Z'' (`+3.25`) option to `credit`.
   - Keep `FinDeskTools.methods` backed by `FinSkills` (100% backward compatible); support `method({ names, detail?: "summary"|"full" })`.
3. **`studio/dist/desk-harness.js`**:
   - Upgrade `createFactLedger` (capture all new Corporate Finance & Econometric outputs + `verifiedUrls`).
   - Expand `auditDocument` from 8 → 12 engines (`accounting_identity`, `corpfin_invariants`, `evidence_grounding`, `econometric_rigor`).
   - Replace monolithic `CRITIC_SYSTEM` with `CRITIC_PERSONAS` (`ib_md`, `academic_referee`, `chief_compliance`, `quant_risk`, `composite`) + `getCriticSystem(persona, activeDomains)` (preserving `CRITIC_SYSTEM` alias for backward compatibility!).
4. **`studio/dist/desk-agent.js`**:
   - Wire `FinSkills.resolveContract` into Turn 0 (inject compact Tier-0 Skill Catalog + max 1–2 auto-routed Tier-1 skills; auto-inject Tier-2 parameter recipe on tool error).
   - Route `FinHarness.auditDocument` with active `contract.auditEngines` and select `FinHarness.getCriticSystem(contract.criticPersona, contract.activeDomains)` for fresh-context adversarial review.
5. **Verification**:
   - Add deterministic offline unit tests covering all 4 new Corporate Finance engines (exact math + $A=L+E$ check + Hamada/APV/Buyback + MIRR/EAA + CRR real options + Beneish M-Score), `FinSkills` 3-tier disclosure, all 4 new Harness v3.0 auditor engines (`9`–`12`), and role-specialized Critic persona routing.
   - Rebuild `Findex.html` (`npm run build`) and verify `100%` pass across all test suites + offline `file://` compilation.
