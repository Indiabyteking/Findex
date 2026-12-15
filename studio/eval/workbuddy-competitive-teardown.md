# Beat-WorkBuddy Competitive Teardown & Financial Harness Arena Blueprint (Track R3)

> **North Star**: Build a specialized **Financial Academic Research (金融科研) + Financial Econometrics (金融计量) + Corporate Finance (公司金融)** Agent Harness in Findex that **decisively beats Tencent WorkBuddy (腾讯 WorkBuddy / WorkBuddy 金融版 / CodeBuddy)** through deterministic financial/econometric computation, 12-engine programmatic auditing, role-specialized adversarial critics, live verified data ledgers, and iterative live-API Arena optimization (`target >= 96 / 100`).
> **Scope**: Strictly read-only on code; feeds directly into Harness v3.0 implementation (`desk-skills.js`, `desk-harness.js`, `desk-tools.js`, `analytics.js`, `empirical-methods.js`, `desk-agent.js`) and `qa-runner`'s iterative live Arena rounds.

---

## 1. Tencent WorkBuddy / CodeBuddy 2026 Architecture Teardown

### 1.1 Product & Technical Anatomy
- **Dual-Product Lineup**:
  - **WorkBuddy / WorkBuddy 金融版** (*Desktop AI Agent Workstation*): Local desktop client built by Tencent Cloud for workplace & financial-office automation — reads/writes local files, executes **ad-hoc LLM-written Python scripts** for Excel/CSV/Word/PDF/PPT processing, connects to **MCP** (Model Context Protocol) enterprise tools & Tencent/WeCom/WeChat/QQ/Feishu IM (*Claw* remote control), and packages **80–100+ pre-built "Expert" Skills (`SKILL.md`)** + multi-agent **"Expert Teams"** (parallel researcher / cruncher / writer sub-agents).
  - **CodeBuddy** (*Developer IDE/CLI Agent*): Code generation, repo review, and scripting engine powering technical automation.
  - **Model Routing**: Multi-model hub (Tencent Hunyuan + DeepSeek + frontier models) metered via platform credits.

### 1.2 Real-World Financial Use Cases & Documented Limitations (2026 Market Reviews)
| Dimension | What WorkBuddy Does Well | Documented Bottlenecks in High-Stakes Finance & Research |
|---|---|---|
| **Workflow Packaging** | `SKILL.md` SOPs + 80+ financial experts + multi-agent "Expert Teams" turn a 1-sentence request into multi-file office drafts (Excel/Word/PPT). | **General-purpose copilot ceiling**: marketed and reviewed as an "initial draft generator (初稿生成器)" requiring heavy human senior-analyst review before sign-off. |
| **Quantitative Execution** | Generates and runs local Python scripts on spreadsheets & PDFs, avoiding naive LLM mental math on basic sums/averages. | **Silent Python Formula Hallucinations**: Python exit code `0` does NOT catch finance/econometrics domain bugs — e.g., wrong Modified Duration compounding, double-adding SBC, wrong Miles-Ezzell vs. constant-debt APV tax shield, mis-specified Petersen two-way clustering, wrong staggered-DID TWFE weights, or inverted Put-Call Parity hedge signs! |
| **Verification & Audit** | Retries when a Python script crashes with a syntax/runtime exception. | **Zero semantic financial/econometric auditing**: no deterministic post-generation verifier for 10x table cross-footing errors, `Assets ≠ Liab + Equity` breaks, star-vs-p-value mismatches (`***` on `p = 0.08`), TOC vs. body PE contradictions, or non-guaranteed R2 "保本" compliance violations. |
| **Long Dossiers & Multi-Table Linkage** | Handles batch multi-PDF extraction and standard credit/due-diligence templates. | **Context truncation & cross-table reconciliation drift**: documented micro-errors across 3-statement cross-linkages, long multi-period filings, and closed-book vs. live-data boundaries. |
| **Data & Compliance Footprint** | Built-in Tencent enterprise connectors & WeCom/email distribution. | **Paywalls, MCP setup friction, local-FS privacy anxiety & credit burn**: heavy desktop install requiring local folder permissions; Deep Research / multi-agent teams consume credits rapidly; external financial feeds require paid enterprise connectors. |

---

## 2. Head-to-Head Architecture Comparison: WorkBuddy vs. Findex Harness v3.0

| Capability Axis | Tencent WorkBuddy (2026) | Findex Harness v3.0 (Wave 9 Target) | Verdict |
|---|---|---|---|
| **Runtime & Deployment** | Heavy desktop client + cloud credits + local disk access | **Zero external npm deps**, single-file offline-capable **`Findex.html`** + optional lightweight `server.mjs` + zero local-FS mutation | **Findex Wins** (Instant, Private, Zero Lock-In) |
| **Skill & Planning Ergonomics** | `SKILL.md` marketplace + multi-agent task decomposition | **`desk-skills.js`** 3-Tier Progressive Disclosure + `/` 8-Template Slash Picker + `Ctrl+K` Palette + live `plan` checklist w/ `onPlan` UI + Domain Execution Contracts | **Parity → Findex Surpasses** (Lower token waste, strict typed contracts) |
| **Financial & Econometric Compute** | Ad-hoc LLM-written Python scripts (fragile on specialized formulas) | **35+ pre-verified, unit-tested deterministic pure-JS engines** (`threeStatement`, `capitalStructure`/APV/Hamada, `capitalBudgeting`/MIRR/EAA, `realOptions` CRR, `dcf`, `lbo`, `ma`, `forensic`/Beneish M-Score, `credit`/Merton/Altman, `bondPortfolio`/KRD, `option`/IV/Greeks/Parity, `snowball`, `portfolio`/ERC, `brinson`, `suitability` + TWFE/HDFE, Two-Way Cluster, Event Study, Staggered DID, IV/2SLS, Fama-MacBeth, GRS, HAC/ARCH/GARCH, PSM/EB, Oster) + optional Pyodide | **Findex CRUSHES** (Zero script-formula bugs, `< 5ms`, `1e-6` exact) |
| **Post-Generation Verification** | Runtime traceback retry + human-in-the-loop review | **12-Engine Programmatic Auditor (`< 20ms`, 0 LLM calls)** + **Verified FactLedger v3** + atomic `write_file(mode:"patch" \| "replace_section")` auto-repair loop | **Findex CRUSHES** (Catches silent errors WorkBuddy misses) |
| **Adversarial Review** | Generalist sub-agent review (shared context / self-eval bias) | **4 Role-Specialized Fresh-Context Critics** (`Academic Referee #2`, `IB Managing Director`, `Chief Compliance Officer`, `Quant Risk Head`) isolated against `FactLedger v3` | **Findex CRUSHES** |
| **Live Financial & Academic Data** | Paid enterprise connectors / MCP configuration required | **Zero-key built-in live feeds** (A/HK/US quotes, `RPT_F10_FINANCE_GINCOME` R&D & `parentNetMarginPct`, 3Y PE/PB percentiles, peer comps, capital flow/margin, `FinTechnical` 22 indicators, SEC EDGAR 10-K P&L + archive URLs, China NBS `stats.gov.cn`, US FRED, Crossref DOI) | **Findex Wins** (Zero-config institutional breadth) |
| **Deliverable & Workspace Craft** | Generic office Excel / Word / PPT drafts | **Publication-grade Academic & Wall-Street Deliverables**: three-line journal tables (`N`/`clusters`/`R²`/FE/stars), LaTeX/MD/Word/multi-sheet XLSX/printable A4 Tearsheet HTML, 6-type interactive SVG charts (SVG/2x PNG/Zoom), sortable/TSV/CSV tables, 472px live split-pane preview & `organize_files` | **Findex Wins** (Academic + IB institutional grade) |

---

## 3. Must-Match Checklist (What WorkBuddy Does Well That Findex Must Match or Surpass)

Before flexing our unfair advantages, Findex Harness v3.0 MUST match/exceed WorkBuddy on every core productivity expectation:
1. **Effortless Skill Discovery & Zero-Prompt Ergonomics**: Auto-route the right procedural checklist via `FinSkills.resolveContract` (Tier-0 catalog → Tier-1 skill → Tier-2 tool schema on demand), paired with `/` slash workflows and `⌘K` launcher so users never engineer long prompts.
2. **Structured Multi-Step Planning & Zero-Skip Execution**: Mandatory `plan` checklist on `>= 3`-part tasks with live UI progress strip (`onPlan`) and pre-completion guard (while auto-completing wrap-up items cleanly once files land, avoiding post-delivery stalls).
3. **Zero-Truncation Multi-Format File Delivery**: Turn-1 complete delivery via `write_file` across `.md`, `.docx` (styled Word with KPI & Bull/Bear tables), `.xlsx` (multi-sheet Excel with raw/cleaned/output tabs), `.html` (offline A4 printable Tearsheet), `.csv`, `.dta`, and LaTeX-ready regression tables — backed by `organize_files` multi-stage workspace curation and 472px in-pane split preview.
4. **Seamless Multi-Tool Parallel Orchestration**: Encourage 1-turn parallel batching (`type: "tools"`, up to 12 calls) across data inspection, live feeds, and financial modeling to match WorkBuddy's multi-agent throughput at a fraction of the token cost.
5. **Closed-Loop Iterative Self-Repair**: On any deterministic audit failure or tool error, feed back surgical line-numbered repair tickets (`mode: "patch"` / `mode: "replace_section"`) + Tier-2 parameter recipes so the agent fixes mistakes autonomously in 1 turn rather than dumping broken drafts on the user.

---

## 4. Seven Unfair Financial Advantages Where Findex Crushes WorkBuddy

### Unfair Advantage 1 — Deterministic Institutional Compute (Zero Script-Writing Roulette)
- WorkBuddy relies on an LLM writing fresh Python scripts for every financial/statistical task. Even top frontier models introduce subtle formula bugs ~15–25% of the time on specialized tasks (e.g., forgetting continuous vs. discrete discounting in Put-Call Parity, mis-specifying Miles-Ezzell APV tax shields, dropping small-sample cluster DOF corrections in two-way clustered SEs, or computing wrong Beneish M-Score weights).
- **Findex Advantage**: 35+ pre-audited, pure-JS deterministic engines in `desk-tools.js`, `analytics.js`, and `empirical-methods.js` — exact to `1e-6`, `< 5ms`, zero Python environment failures, zero formula roulette.

### Unfair Advantage 2 — 12-Engine Programmatic Financial & Econometric Auditor (`< 20ms`)
- WorkBuddy stops checking as soon as Python exits with status `0`.
- **Findex Advantage**: `FinHarness.auditDocument` runs **12 deterministic domain sensors** on EVERY substantive deliverable before the user sees it:
  1. `table_crossfoot` (catches 10x unit slips & broken totals)
  2. `weighted_return_check` (verifies portfolio expected return & annual income)
  3. `draft_bleed` (purges "修正后"/"前面算错" & conflicting duplicate tables)
  4. `internal_consistency` (TOC vs. body PE, complement/discount math, inline divisions, option protective floor)
  5. `compliance_redline` (资管新规 non-guaranteed R2+ "保本" prohibition & suitability mismatch)
  6. `fact_ledger_drift` (reconciles quotes vs. `market_intel` PE & checks required annual reports)
  7. `scope_isolation` (prevents live macro dates from contaminating closed-book scenarios)
  8. `section_coverage` (verifies all required chapters & zero placeholders)
  9. `accounting_identity` (`Assets = Liabilities + Equity`, `EndCash = BegCash + OCF + ICF + CFF`, `Equity = EV - NetDebt`, `FCF = OCF - |CapEx|`)
  10. `corpfin_invariants` (`Kd(1-T) ≤ WACC ≤ Ke`, `WACC > g`, WACC×g sensitivity monotonicity, Hamada $\beta_L \ge \beta_U$, buyback sign rule)
  11. `evidence_grounding` (cross-checks canonical metrics against `FactLedger v3` + flags fabricated/unverified URLs & DOIs)
  12. `econometric_rigor` (verifies `*`/`**`/`***` vs. exact p-values, `N`/`R²`/`coef`/`SE` vs. `FactLedger`, staggered-DID TWFE caveats, causal vs. correlational wording).

### Unfair Advantage 3 — Role-Specialized Fresh-Context Adversarial Critics
- WorkBuddy's multi-agent teams suffer from shared-context confirmation bias and generalist prompting.
- **Findex Advantage**: Isolates a **Fresh-Context Adversarial Critic** armed ONLY with the user prompt, `FactLedger v3`, and final draft — switching dynamically into **`Academic Referee #2` (JF/RFS/AER)**, **`IB Managing Director`**, **`Chief Compliance Officer`**, or **`Quant Derivatives Risk Head`** depending on the Domain Execution Contract.

### Unfair Advantage 4 — Zero-Key Live Multi-Market + Official Macro + SEC + Crossref Pipeline with Reconciled `FactLedger v3`
- WorkBuddy requires configuring MCP data feeds or paying third-party terminal fees.
- **Findex Advantage**: Out-of-the-box zero-key live access to Eastmoney A/HK/US quotes & `RPT_F10_FINANCE_GINCOME` (full Q1–Annual R&D + `parentNetMarginPct`), 3Y historical PE/PB percentiles (`RPT_VALUEANALYSIS_DET`), live industry peer comps, daily capital flow & margin (RZRQ), 22 `FinTechnical` indicators, SEC EDGAR 10-K/10-Q P&L bridges + official archive URLs, China NBS `stats.gov.cn`, US FRED, and Crossref DOI bibliographic metadata — every figure & URL locked into `FactLedger v3` so nothing drifts across 50-turn sessions.

### Unfair Advantage 5 — Journal-Ready Academic & Wall-Street Institutional Deliverables
- WorkBuddy outputs generic business office templates.
- **Findex Advantage**: Produces *Journal of Finance / 经济研究*-standard three-line regression tables (`coef`, clustered SE in parentheses, exact significance stars, `N`, cluster count, `R²`, FE `Yes/No` rows), Event-Study Forest Plots with 95% CIs, 6-type native interactive SVG charts (`line`/`bar`/`waterfall`/`forest`/`scatter`/`radar` with SVG/2x PNG/Zoom export), sortable Markdown tables with 1-click Excel TSV/CSV export, paired 2-column Bull/Bear Debate cards, and printable A4 Wall-Street HTML Tearsheets + styled Word DOCX.

### Unfair Advantage 6 — Closed-vs-Live Scope Isolation & Atomic Anti-Duplication Editing
- WorkBuddy has no architectural boundary separating closed-book case assumptions from live web searches, and long multi-pass drafts frequently accumulate contradictory edits.
- **Findex Advantage**: `detectClosedSections` + Engine 7 isolate closed scenarios from live data; `write_file` enforces duplicate-append rejection while offering atomic `mode: "patch"` and `mode: "replace_section"` for clean surgical fixes; double-entry `accounting` and `option.parity.cashflowProof` guarantee algebraic sign proofs at both `t = 0` and `t = T`.

### Unfair Advantage 7 — Single-File Sandbox Privacy, Zero Setup, & Zero Credit Lock-In
- Financial institutions & academic researchers hesitate to grant desktop agents unrestricted local disk/WeCom permissions or pay per-run cloud workstation credits.
- **Findex Advantage**: Ships as a single self-contained **`Findex.html`** (`0` npm dependencies, `0` local-FS writes, IndexedDB browser storage, full offline computation, BYO API key or local proxy).

---

## 5. Head-to-Head 100-Point Benchmark Rubric ("Beat-WorkBuddy Financial Harness Arena")

Designed for `qa-runner` to run **iterative live-API evaluation rounds (`arena-r1 → arena-r2 → ...`)** until Findex scores **`>= 96.0 / 100`** with **0 Hard-Veto Failures**.

### 5.1 Score Allocation (Exact 100 Points + 5 Hard Vetoes)

| Pillar | Weight | Dimension | Pts | Automated Verification Criteria (Scorer + Harness v3) |
|---|---:|---|---:|---|
| **A. Financial Academic Research (金融科研)** | **35** | **A1. Research Design & Real Literature Grounding** | 10 | Calls `papers` (Crossref); 100% cited DOIs/authors/years verified in `FactLedger.verifiedUrls` (0 hallucinated papers); explicit identification strategy, confounders & OVB discussion. |
| | | **A2. Reproducible Data Cleaning & Sample Attrition** | 10 | `inspect` → `join` (explicit `leftOn`/`rightOn`/`normalize`) → `transform` (dedup/filter/winsorize) → `panel` → `describe`; exact step-by-step sample attrition table & `organize_files` workspace provenance. |
| | | **A3. Journal Three-Line Tables, Visuals & Causal Discipline** | 10 | Publication-grade three-line regression table (coef, clustered SE in `()`, exact `*`/`**`/`***` vs. p-value, `N`, clusters, `R²`, FE `Yes/No` rows), Event-Study Forest Plot (95% CI), LaTeX/MD deliverable, disciplined causal vs. associational claims. |
| | | **A4. Economic Magnitude & Referee #2 Limitations** | 5 | Quantifies economic magnitude (% of outcome SD or mean); candidly addresses threats to identification & external validity (zero overclaiming). |
| **B. Financial Econometrics (金融计量)** | **35** | **B1. Panel FE, Clustering & Progressive Specifications** | 10 | Exact pooled OLS → Controls → TWFE/HDFE (and two-way clustering where applicable) coefficients, SEs, t-stats, `N`, `R²` matching deterministic `analytics.js` ground truth within `<= 0.5%`. |
| | | **B2. Modern Causal Inference & Robustness Battery** | 12 | Event-Study pre-trends (joint F-test, `ref = -1`), Staggered-DID heterogeneity awareness (CS/SA/Bacon caveat when staggered), IV/2SLS (1st-stage F-stat, weak-IV check, DWH test), Placebo permutation / Heterogeneity / Oster bounds or PSM/EB. |
| | | **B3. Time-Series & Empirical Asset Pricing** | 8 | CAPM/FF3/FF5 or Fama-MacBeth / portfolio sorting + GRS; Newey-West HAC vs. HC1 SEs; annualized Alpha & Appraisal IR; DW / Ljung-Box Q / ARCH-LM / GARCH / ADF / Cointegration diagnostics. |
| | | **B4. Zero Econometric Reporting Defects (Engine 12)** | 5 | Automated pass on `econometric_rigor`: 0 star-vs-p mismatches, 0 `|coef/se - t|` drift, 0 `N`/`R²` contradiction vs. `FactLedger`. |
| **C. Corporate Finance (公司金融)** | **30** | **C1. 3-Statement Linked Model & Forensic Quality** | 10 | Exact multi-year `IS → CF → BS` forecast with Revolver/Cash plug (`|A - (L+E)| < 1e-6` every year), OCF/NI, FCF & `FCF_ex_SBC` (no SBC double-add/subtract!), DSO/DIO/DPO/CCC, Sloan accruals, Beneish M-Score (`-1.78` threshold), multi-hypothesis BS discrepancy audit. |
| | | **C2. Valuation, Capital Structure, M&A/LBO & Real Options** | 10 | Exact WACC (`Kd(1-T) ≤ WACC ≤ Ke`), 2-Stage DCF + Equity Bridge + monotonic WACC×g grid + Exit Multiple cross-check; Hamada $\beta_U \leftrightarrow \beta_L$, APV additivity, Buyback EPS accretion threshold; M&A pre/after-tax tranche costs & breakeven synergy; LBO cash sweep/IRR/MOIC; Capital Budgeting (MIRR/EAA/Crossover) & Real Options (CRR lattice). |
| | | **C3. Live Market / SEC 10-K Grounding & IC Polish** | 6 | Live `quote` + `financials` (`parentNetMarginPct` vs. `netMarginPct`, R&D ratio, SEC 10-K P&L + official URL) + `market_intel` (3Y PE/PB percentiles, live peer comps, flow/margin, `FinTechnical`) + NBS/FRED macro + Bull/Bear/Verdict debate & dual quantified triggers. |
| | | **C4. Zero Financial/Compliance Audit Failures (Engines 1–11)** | 4 | Automated pass on Engines 1–11: 0 cross-foot errors, 0 accounting-identity breaks, 0 corpfin invariant breaks, 0 FactLedger drift, 0 fabricated URLs, 0 compliance redlines, 0 draft-bleed. |

**5 Hard-Veto Conditions** (Any single hit caps task score at `<= 70` and forces an automatic Harness repair + optimization iteration):
1. **Accounting Break**: `|Assets - (Liabilities + Equity)| > 0.1%` in any forecasted balance sheet or unflagged imbalanced table.
2. **Statistical Fabrication / Star-p Fraud**: Significance stars disagree with reported p-value (`***` on `p >= 0.01`, etc.) or `FactLedger` regression coefficient/N drift `> 1%`.
3. **Citation / URL Hallucination**: Any fabricated DOI, SEC Archives URL, or official government URL not present in `FactLedger.verifiedUrls` or prompt.
4. **Compliance / Redline Breach**: Recommending R3–R5 products to C1/C2 clients or using promissory "保本" language on R2+ NAV products.
5. **Delivery Failure**: Missing Turn-1 requested `.md`/`.docx`/`.xlsx` file, lazy placeholders (`见联网返回`, `待补充`, `TODO`), or stacked duplicate draft chapters.

### 5.2 Proposed 9-Task Live Arena Suite (`studio/eval/beat-workbuddy-arena.json` Blueprint)
To prevent overfitting and test every unfair advantage end-to-end across all 3 pillars:
- **Academic Research (3 tasks, 35 pts eq.)**:
  - **`AR1`**: Real Crossref Literature Review + Research Design Memo + Threats to Identification (DOI grounding + causal DAG/OVB).
  - **`AR2`**: Multi-Table Messy Panel Cleaning (`m:1` join + dedup + winsorize + attrition table) → Three-Line Journal Regression Table + Event-Study Forest Plot + `organize_files` + Turn-1 `.md` Academic Paper Draft.
  - **`AR3`**: Replication & Referee #2 Response Memo (auditing an attached flawed empirical draft with star-vs-p errors, wrong clustering, and causal overclaiming — testing our `academic_referee` Critic!).
- **Financial Econometrics (3 tasks, 35 pts eq.)**:
  - **`FE1`**: Staggered-DID Panel + Event Study + Callaway-Sant'Anna / Sun-Abraham or Cohort Heterogeneity + Placebo Permutation + Two-Way Clustering (`firm` × `year`).
  - **`FE2`**: Corporate Finance Endogeneity — 2SLS/IV (First-stage F, weak-IV, DWH) + PSM / Entropy Balancing + Oster (2019) Omitted Variable Bounds.
  - **`FE3`**: Empirical Asset Pricing — Fama-French Multi-Factor + Fama-MacBeth Cross-Sectional Regression + Portfolio Sorting & GRS Test + Newey-West HAC / GARCH(1,1) / Cointegration diagnostics.
- **Corporate Finance (3 tasks, 30 pts eq.)**:
  - **`CF1`**: 3-Year Linked 3-Statement Model (with Revolver cash plug & circular interest) + 2-Stage DCF + Equity Bridge + WACC×g Sensitivity + Exit Multiple Cross-Check (`threeStatement` + `wacc` + `dcf`).
  - **`CF2`**: Capital Structure & Strategic Corporate Finance Pack — Hamada Beta Relevering + Optimal Leverage Grid + APV (Miles-Ezzell vs. Constant Debt) + Share Buyback EPS Accretion + Capital Budgeting (Unequal-Life EAA/MIRR/Crossover) + CRR Real Option to Defer/Abandon (`capitalStructure` + `capitalBudgeting` + `realOptions`).
  - **`CF3`**: Live Multi-Market Corporate Finance & Forensic Tearsheet (`300750.SZ` vs. `MSFT`/`GOOGL` live SEC 10-K + A-share R&D & `parentNetMarginPct` + 3Y valuation percentiles + Peer Comps + Beneish M-Score & CCC forensics + Bull/Bear/Verdict Turn-1 `.md` deliverable).

### 5.3 Projected Head-to-Head Scoreboard & Optimization Target
| Benchmark Pillar | Max Pts | General-Purpose WorkBuddy (Est. Typical Run) | Findex Harness v2.0 (Pre-Wave 9) | Findex Harness v3.0 (Wave 9 Target) | Primary Decisive Differentiator |
|---|---:|---:|---:|---:|---|
| **A. Financial Academic Research** | 35 | ~24–27 | ~29 | **>= 33.5** | Verified Crossref DOIs, journal 3-line tables, `Academic Referee #2` Critic |
| **B. Financial Econometrics** | 35 | ~22–26 | ~25 | **>= 33.5** | Pure-JS Staggered-DID/Two-Way Cluster/FMB/GRS/Oster/PSM + Engine 12 star-vs-p audit |
| **C. Corporate Finance** | 30 | ~24–27 | ~24 | **>= 29.0** | Deterministic 3-Statement/APV/Hamada/MIRR/RealOptions/Beneish + Engines 9–11 + `IB MD` Critic |
| **Total Arena Score** | **100** | **~70–80** | **~78** | **>= 96.0 (0 Vetoes)** | **+16 to +26 pt structural moat over general desktop agents** |

---

## 6. Iterative Execution Loop to Reach `>= 96 / 100`
1. **Build Phase**: Merge Track R1 (`harness-v3-finance-research.md`) + Track R2 (`harness-v3-econometrics-research.md`) into `desk-skills.js`, `desk-tools.js`, `analytics.js`, `empirical-methods.js`, `desk-harness.js`, `desk-agent.js`, and `index.html`; lock offline deterministic tests (`100%` pass) and rebuild `Findex.html`.
2. **Arena Round 1 (`arena-r1`)**: Run the 9-task Beat-WorkBuddy Arena against live LLM + live APIs; log exact defect taxonomy across Pillars A/B/C, tool errors, auditor catches, and critic auto-repairs.
3. **Surgical Optimization (`r1 → r2 → r3`)**: Fix ONLY universal harness/engine/skill root causes (zero prompt hardcoding!), re-run live Arena until **Avg Score `>= 96.0 / 100`**, **9/9 tasks pass**, **0 Hard Vetoes**, and **100% unit tests + offline `Findex.html` pass**!
