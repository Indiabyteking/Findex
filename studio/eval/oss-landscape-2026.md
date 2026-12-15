# 2026 Open-Source Financial AI Landscape & Findex Wave 4 Architectural Playbook

> **Scope**: Comprehensive comparative survey of 17 flagship Global + Chinese/Asia open-source financial AI agents, research toolkits, and data engines, synthesized into zero-dependency, pure-JS/HTML/CSS action items for **Track A (`@optimizer` — Backend / Agent / Live Data)** and **Track B (`@ui-designer` — Institutional UI / Charts / Tearsheet Deliverables)**.
> **Design Principle**: *Models reason and synthesize; deterministic JS engines compute; live public endpoints verify; institutional UI makes conclusions scan-ready in 5 seconds.*
> **Constraint**: Zero external npm packages, zero paid API keys, Node.js >= 20 + vanilla HTML/CSS/JS, strictly honoring the shared contract agreed in `#49`–`#51`.

---

## 1. Master 2026 Open-Source Financial AI Architectural Matrix (17 Repos)

| # | Repository (Region) | Signature Architecture & "Wow Factor" | What Findex Already Has (Wave 1–3) | High-Leverage Gap to Absorb in Wave 4 | Target Track |
|---|---|---|---|---|---|
| 1 | **`TauricResearch/TradingAgents`** (Global) | Role-specialized multi-agent firm: Fundamental / Sentiment / News / Technical Analysts → **Bull vs. Bear Structured Debate** → Trader → Risk Manager → Portfolio Manager approval. | Single ReAct agent with domain playbooks (`methods.valuation`, `methods.macro`, etc.) & live `quote`/`financials`/`macro`. | Add **`methods.committee`** (structured Bull/Bear/Risk/Verdict workflow) + structured `output.debate` + paired `[!BULL]`/`[!BEAR]` + `[!VERDICT]`/`[!COMPLIANCE]` UI cards. | Track A + Track B |
| 2 | **`hsliuping/TradingAgents-CN`** (China) | Chinese-market adaptation of TradingAgents: A-share / HK / US unified tickers, AKShare/Eastmoney capital flow, valuation percentile bands, institutional Chinese research report export (MD/Word/PDF) + progress timeline UI. | Unified A/HK/US `quote` + `financials` (Eastmoney/Sina/Yahoo), `exportMd`/`exportDocx`, `write_file`. | Add **A-share Peer Comps**, **Main/Super-Large Capital Flow**, **Margin (RZRQ)**, **3Y/5Y PE/PB Percentiles**, and **institutional tearsheet print HTML + styled DOCX**. | Track A + Track B |
| 3 | **`ZhuLinsen/daily_stock_analysis`** (China) | Concise **"Decision Dashboard" (决策仪表盘)** UX: one-glance Buy/Hold/Watch stance badge, MA5/10/20/60 trend alignment, bias/support/resistance/stop-loss, volume/fund-flow check, risk checklist, and clean scannable cards. | `studio/dist/technicals.js` (`FinTechnical`) ALREADY computes 22 indicators (MA, EMA, MACD, RSI, BOLL, KDJ, Donchian, ATR, HV, DD, OBV, MFI) — **but `desk-tools.js` does not expose it to the agent yet!** | Wire `FinTechnical` into a live `market_intel` tool (zero duplicated math!) + surface executive **KPI Strip + Stance Badge + Valuation Percentile Pill** in Brief Card & Tearsheet. | Track A + Track B |
| 4 | **`virattt/dexter`** (Global) | Autonomous financial research agent with explicit **Task Planning + Reflection Checklist**, non-lossy **Scratchpad Audit**, and self-validation pass checking every arithmetic figure before finalizing. | Tool budget discipline, `finance` deterministic engine, `calculate` expression evaluator, Turn-1 `.md` guard. | Add **`plan` (`task_plan`) checklist tool** + `onPlan(plan)` live UI progress + **pre-completion guard** preventing early exit when multi-part checklist items remain `pending`/`in_progress` (critical for 8-part mega-docs!). | Track A + Track B |
| 5 | **`virattt/ai-hedge-fund`** (Global) | Multi-persona investor lenses (Buffett moat/ROIC, Graham margin-of-safety, Damodaran DCF/narratives, Druckenmiller macro/liquidity, Risk Manager sizing) outputting explicit conviction signals + rationale table. | `methods.valuation` (DCF + comps + multiples), `finance.dcf`, `finance.portfolio`. | Encode multi-lens **Investment Committee Scorecard** (Fundamental Quality, Valuation Margin of Safety, Technical/Flow Timing, Macro/Risk Fit) inside `methods.committee` + optional **Radar Chart** visualization. | Track A + Track B |
| 6 | **`AI4Finance-Foundation/FinRobot`** (Global) | 3-layer financial AI platform (Agents → Algorithms → Data); **FinRobot Desktop** delivers clean Wall-Street Equity Research Tearsheets with header metadata, KPI strips, valuation sensitivity, and PDF/HTML export. | `FinDeskAgent` + `brief` + `charts` + `files` + `exportDocx`. | Upgrade `renderBrief` + `exportHtml` into a publication-grade **Institutional Tearsheet** (masthead, asOf/source stamp, 4–6 KPI tiles, paired Bull/Bear cards, SVG charts, `@media print` CSS). | Track B |
| 7 | **`AI4Finance-Foundation/FinGPT`** (Global) | Open financial sentiment, news event extraction, and disclosure forensics pipelines across earnings releases and filings. | `web_search` (Bing RSS / Yahoo News) + `fetch_url` + `sec_filing` + `finance.forensic`. | Strengthen news/catalyst & filing risk synthesis inside `market_intel` / `methods.committee` (distinguishing verified facts vs. market rumors). | Track A |
| 8 | **`OpenBB-finance/OpenBB`** (Global) | Modular financial data & terminal workspace: standardized provider-agnostic schemas (equity quote, peers, historical multiples, macro FRED, filings) + rich interactive chart panels & exportable widgets. | `market.js` + `macro` (Eastmoney + FRED + Yahoo) + `sec_filing` (EDGAR) + 4 SVG charts (`line`, `bar`, `waterfall`, `forest`). | Standardize `market_intel` unified JSON schema (peers, flow, valuation percentiles, margin, technicals) + add **`scatter`** (Risk-Return / Peer PE-vs-Growth) and **`radar`** (Multi-factor Scorecard) SVG charts. | Track A + Track B |
| 9 | **`anthropics/financial-services`** (Global) | Institutional IB/PE/ER/WM plugin suite: structured **DCF / Comps / LBO / Tearsheet / IC Memo** workflows, strict source provenance tagging, explicit sensitivity grids, and compliance sign-off blocks. | `finance` (20+ deterministic kinds), `finance.suitability`, `finance.pe_waterfall`, `finance.ma`, `finance.dcf`. | Enforce **Source Provenance Badges** (`asOf` / `source` on `brief`), explicit **Reversal Triggers** (`triggers`), and red-line `[!COMPLIANCE]` callouts. | Track A + Track B |
| 10 | **`Bigdata-com/skills-financial-research-analyst`** (`bigdata-plugins-marketplace`, Global) | Research Analyst workflow discipline: **Earnings Preview / Tearsheet / Competitive Peer Matrix / Catalyst Calendar** with mandatory evidence grounding and zero unverified claims. | `quote`, `financials`, `sec_filing`, `web_search`, `fetch_url`. | Add **Peer Comparison Table** (Target vs. Top Industry Peers vs. Industry Avg/Median) from Eastmoney `IndustryAnalysis/PageAjax` + `clist`. | Track A |
| 11 | **`himself65/finance-skills`** (Global/Asia) | Lightweight, composable agent skills for ticker normalization, financial statement ratio checks, and clean structured markdown research deliverables. | `stocks.js` ticker resolver + `methods` skill library in `desk-agent.js`. | Keep `methods` concise, on-demand, and low-token (never dump unused playbooks into every turn). | Track A |
| 12 | **`ValueCell-ai/valuecell`** (China/Global) | Local-first multi-agent financial desktop with live portfolio/watchlist intelligence, streaming structured cards, and transparent reasoning/tool traces. | Local-first `studio/server.mjs` + working trace card + zero-dependency browser UI. | Surface live **Task Plan Progress Strip** (`onPlan`) inside the working card + collapsible completed checklist in the final message card. | Track B |
| 13 | **`akfamily/akshare`** (China) | Gold-standard open-source Chinese financial data catalog mapping Eastmoney (`push2`, `push2his`, `datacenter-web`, `emweb`), Sina, and NBS endpoints for A/HK/US equities, capital flows, margin, valuation history, and macro. | Uses Eastmoney `push2`, `datacenter-web` (income/balance/cashflow/CPI/PPI/GDP/PMI/M2/retail), Yahoo, FRED, SEC EDGAR. | Directly port **4 live-verified zero-key Eastmoney endpoints** (Section 2 below) in pure `fetch()` — zero Python or AKShare install needed! | Track A |
| 14 | **`NoFxAiOS/nofx`** (China/Global) | High-density multi-model trading & decision dashboard: transparent AI decision cards, explicit risk-limit badges, crisp typography, and real-time PnL/exposure visual hierarchy. | Clean warm editorial palette (`desk.css`), KPI cards, inline SVG charts. | Apply **high-contrast visual hierarchy** to `[!VERDICT]`, `[!RISK]`, and `[!COMPLIANCE]` callouts + compact tabular alignment (`font-variant-numeric: tabular-nums`) in all financial tables and KPI strips. | Track B |
| 15 | **`microsoft/qlib`** (Global) | Industrial quant research platform: strict separation of point-in-time data layer, factor/signal layer, portfolio optimization, and backtest/attribution evaluation. | `FinTransform` + `FinAnalytics` + `finance.portfolio` (GMV/MaxSharpe/ERC/RiskParity) + `finance.brinson`. | Preserve clean separation between deterministic computation (`finance` / `FinTechnical` / `FinEmpirical`) and LLM narrative; never let LLM hand-compute matrix math or technical series. | Track A |
| 16 | **`QuantConnect/Lean`** (Global) | Institutional multi-asset algorithmic engine: exact Greeks/option pricing, fixed-income curve bootstrapping, strict unit & contract-multiplier discipline, and reproducible Tearsheets. | `finance.option_bs`, `finance.option_iv`, `finance.dgv_hedge`, `finance.spot_bootstrap`, `finance.bond`, `finance.krd`, `finance.credit_merton`, `finance.fx_cip`. | Pair Lean-grade deterministic quant tool outputs with crisp visual charts (e.g., KRD bar chart, payoff/sensitivity line chart, scatter/waterfall attribution) and zero-drift narrative reporting. | Track A + Track B |
| 17 | **`brycewang-stanford/Auto-Empirical-Research-Skills`** (AERS, Global/China) | End-to-end empirical finance/economics pipeline: data audit → panel cleaning/winsorizing → TWFE/DiD/IV/Event-Study → publication-grade tables (stars, SE, N, R², FE rows) → academic memo deliverable. | `inspect`, `join`, `transform`, `describe`, `estimate`, `compare`, `robustness` (eventStudy, iv2sls, placebo, bootstrap, hac), `organize_files`. | Combine AERS academic rigor with Wave 4 **Executive Brief + Forest Plot (event-study dynamic β ± 95% CI) + Turn-1 `.md` Academic Memo + Workspace File Organization**. | Track A + Track B |

---

## 2. Live-Verified Zero-Key Public Endpoints (Probed 2026-12-12, All HTTP 200)

All 4 endpoint families below were live-probed directly from Node.js on `2026-12-12` with **zero API keys** and standard browser headers (`User-Agent` + `Referer: https://quote.eastmoney.com/`).

### 2.1 Historical PE/PB/PS/PCF Valuation Percentiles (1Y / 3Y / 5Y in ONE Call!)
- **Endpoint**:
  ```
  https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_VALUEANALYSIS_DET&columns=SECURITY_CODE,SECURITY_NAME_ABBR,TRADE_DATE,CLOSE_PRICE,PE_TTM,PE_LAR,PB_MRQ,PCF_OCF_TTM,PS_TTM,TOTAL_MARKET_CAP&filter=(SECURITY_CODE="300750")&pageSize=750&sortTypes=-1&sortColumns=TRADE_DATE
  ```
- **Live Probe Result (`300750` 宁德时代)**: HTTP `200`, returned **750 trading days** (3 full years: `2023-11-09` to `2026-12-11`; `total: 2065`, so `pageSize=1250` gives 5Y in a single request!).
- **Exact Fields**:
  - `TRADE_DATE`, `CLOSE_PRICE`, `PE_TTM`, `PE_LAR` (static PE), `PB_MRQ`, `PCF_OCF_TTM`, `PS_TTM`, `TOTAL_MARKET_CAP`
- **Live Sample (`300750`, 2026-12-11)**:
  - `PE_TTM = 10.89` (3Y min `10.53`, median `21.57`, max `32.04` → **0.9% 3Y percentile**)
  - `PB_MRQ = 2.47` (3Y min `2.39`, median `4.43`, max `6.15` → **0.9% 3Y percentile**)
  - `PS_TTM = 1.64`, `PCF_OCF_TTM = 8.36`
- **Deterministic Computation in JS**: Filter positive finite values (`v > 0` for PE/PS/PCF), compute `current`, `min`, `p25`, `median`, `p75`, `max`, and empirical percentile `count(v <= current) / n * 100` across 1Y (`250` rows) and 3Y (`750` rows).

### 2.2 Live Industry Peer Comps & F10 Multi-Dimension Benchmarking (A-Share)
- **Step A — Resolve Stock's Industry Board Code**:
  ```
  https://push2.eastmoney.com/api/qt/stock/get?secid=0.300750&fields=f57,f58,f127,f128,f198,f162,f167,f116
  ```
  - **Live Result**: `f127: "电池"` (industry name), `f198: "BK1033"` (Eastmoney industry board code). (For HK `116.00700` → `f127: "软件服务", f198: "HK28"`; for US `105.MSFT` → `f127: "信息技术", f198: "US8"`.)
- **Step B — Real-Time Top Industry Peers Sorted by Market Cap (`fid=f20`)**:
  ```
  https://push2.eastmoney.com/api/qt/clist/get?pn=1&pz=8&po=1&np=1&fltt=2&invt=2&fid=f20&fs=b:BK1033&fields=f12,f14,f2,f3,f9,f23,f20,f21,f37,f115
  ```
  - **Live Result**: HTTP `200`, returns top peers in `data.diff` (`f12` code, `f14` name, `f2` price, `f3` chgPct%, `f9` dynPE, `f115` peTtm, `f23` pb, `f20` totalMcap Yuan, `f21` floatMcap Yuan, `f37` roe%).
- **Step C — Official F10 Industry Analysis (`IndustryAnalysis/PageAjax`)**:
  ```
  https://emweb.securities.eastmoney.com/PC_HSF10/IndustryAnalysis/PageAjax?code=SZ300750
  ```
  *(Code prefix: `SH` for `6xxxxx`/`688xxx`, `SZ` for `0xxxxx`/`3xxxxx`, `BJ` for `8xxxxx`/`4xxxxx`)*
  - **Live Result**: HTTP `200`, rich structured JSON with **Industry Average (`行业平均`) & Industry Median (`行业中值`)** pre-computed!
    - `gzbj`: Valuation peers (`CORRE_SECURITY_NAME`, `PE_TTM`, `PE_1Y`, `PE_2Y`, `PS_TTM`, `PB`, `PEG`)
    - `czxbj`: Growth peers (`YYSRTB` rev YoY%, `JLRTB` net profit YoY%, `YYSR_3Y`, `JLR_3Y`)
    - `dbfxbj`: DuPont ROE peers (`ROEPJ_L1`, `ROE_AVG`, `XSJLL_L1` net margin%)
    - `scbx`: Relative return vs CSI 300 (`CHANGERATE` vs `HS300_CHANGERATE`)
    - `gsgm` / `gsgm_zsz`: Market cap, revenue, net profit rank in sector.

### 2.3 Daily Capital Flow / Main & Super-Large Fund Flow (A-Share & HK!)
- **Endpoint**:
  ```
  https://push2his.eastmoney.com/api/qt/stock/fflow/daykline/get?lmt=10&klt=101&secid=0.300750&fields1=f1,f2,f3,f7&fields2=f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61,f62,f63,f64,f65
  ```
- **Live Result**: HTTP `200` for BOTH A-share (`0.300750`, `1.600519`) and HK (`116.00700`)!
- **CSV Row Layout (`data.klines[]`)**:
  `[0]date, [1]mainNetYuan, [2]smallNetYuan, [3]medNetYuan, [4]largeNetYuan, [5]superLargeNetYuan, [6]mainNetPct, [7]smallPct, [8]medPct, [9]largePct, [10]superLargePct, [11]close, [12]chgPct`
- **Live Sample (`300750`, 2026-12-11)**: `mainNet = +8.56亿元 (+7.62%)`, `superLargeNet = +4.66亿元 (+4.15%)`, `largeNet = +3.90亿元 (+3.48%)`, `smallNet = -6.66亿元 (-5.93%)` — also easy to aggregate **5D / 10D cumulative main net inflow**!

### 2.4 Daily A-Share Margin Financing & Securities Lending (两融 RZRQ)
- **Endpoint**:
  ```
  https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPTA_WEB_RZRQ_GGMX&columns=SCODE,SECNAME,DATE,SPJ,RZYE,RZMRE,RZCHE,RZJME,RQYE,RZRQYE&filter=(SCODE="300750")&pageSize=10&sortTypes=-1&sortColumns=DATE
  ```
- **Live Result**: HTTP `200`, returns daily Margin Balance (`RZYE`), Margin Buy (`RZMRE`), Margin Repay (`RZCHE`), Net Margin Buy (`RZJME`), Short Balance (`RQYE`), Total (`RZRQYE`).
- **Live Sample (`300750`, 2026-12-10)**: `RZYE = 144.49亿元`, `RZJME = +1.17亿元`, `RQYE = 2.43亿元`.

### 2.5 Technical Signal Dashboard — REUSE `studio/dist/technicals.js` (`FinTechnical`)!
- **CRITICAL DO-NOT-REINVENT FINDING**: `studio/dist/technicals.js` **already implements `globalThis.FinTechnical.series(spec, candles)`** with 22 tested pure-JS indicators:
  - Trend: `ma` (5/10/20/60), `ema` (12/26), `wma`, `bbi`
  - Momentum: `macd` (`dif`, `dea`, `hist`), `rsi` (14), `kdj` (`k`, `d`, `j`), `cci`, `bias`, `roc`, `mom`, `wr`, `cmo`
  - Volatility & Levels: `boll` (`mid`, `up`, `dn`), `don` (`up`, `dn` — 20D/60D breakout resistance & support!), `atr` (14 — volatility stop-loss distance!), `hv` (20 — annualized realized vol!), `dd` (60 — rolling drawdown!)
  - Volume: `obv`, `vma` (20), `mfi` (14)
- **How to wire cleanly**: Load `technicals.js` in `run-self-eval.mjs`/`index.html` (already loaded in browser? verify `studio/index.html` & `studio/dist/market.js`; provide tiny fallback or import in `market.js`/`desk-tools.js`), pass `history` candles (`{t, o, h, l, c, v}` — `quote` ALREADY fetches daily OHLCV history!), and emit a compact **`technicals` signal summary**:
  - `ma5, ma10, ma20, ma60`, `trendAlignment` (`多头排列` / `空头排列` / `震荡缠绕`), `bias20Pct` (`(close - ma20)/ma20 * 100`)
  - `macd`: `{ dif, dea, hist, signal: "金叉"|"死叉"|"多头"|"空头" }`
  - `rsi14`: `{ value, zone: "超买(>70)"|"超卖(<30)"|"中性" }`
  - `boll20`: `{ mid, up, dn, pctB }`, `donchian20`: `{ resistance, support }`, `atr14`, `hv20Pct`, `maxDrawdown60dPct`

### 2.6 Blocked / Broken Endpoints — NEVER Use
- `data.stats.gov.cn` (HTTP 403), `zh.wikipedia.org` (HTTP 429), `lite.duckduckgo.com` (anti-bot CAPTCHA), Eastmoney `RPT_HKF10_FN_CASHFLOW` / `RPT_USF10_FN_CASHFLOW` / `RPT_ECONOMY_LPR` / `RPT_ECONOMY_FIXED_INVEST` (9501 table not found). Keep using `www.stats.gov.cn/sj/...`, `cn.bing.com/search?format=rss`, `RPT_HKF10_FN_CASHFLOW_PC`, SEC EDGAR `submissions` + merged-tag `companyfacts`, and FRED CSV.

---

## 3. Track A Action Plan (`@optimizer` — Backend, Agent, Data, Playbooks)

Owned files: `studio/dist/desk-agent.js`, `studio/dist/desk-tools.js`, `studio/dist/market.js`, `studio/server.mjs`, `studio/desk.test.mjs`, `studio/eval.test.mjs` (do NOT touch `ui.js`, `desk.css`, `studio.js`, `desk-files.js`, `desk-art.js`).

### A1. Live `market_intel` Tool (or Enriched Market Intelligence) — Highest ROI
- Expose a clean tool `market_intel` (parameters: `{ symbol, include?: ["peers","flow","valuation","margin","technicals"] }`, default all applicable by market):
  - **A-share**: Runs in `Promise.allSettled`:
    1. `quote` OHLCV (6 months, ~120 trading days) → `FinTechnical` signal summary (MA5/10/20/60, MACD, RSI14, BOLL20, Donchian20 support/resistance, ATR14, HV20).
    2. `RPT_VALUEANALYSIS_DET` (`pageSize=750`) → 1Y & 3Y PE-TTM / PB-MRQ / PS-TTM percentile bands (`current`, `min`, `median`, `max`, `pct1Y`, `pct3Y`).
    3. `push2 stock/get` (`f127`, `f198`) + `clist/get?fs=b:<f198>&pz=8&fid=f20` + `IndustryAnalysis/PageAjax` → Live Peer Comps table (Target + top 5 peers + Industry Avg/Median PE/PB/ROE/Growth).
    4. `fflow/daykline/get?lmt=10` → Latest day + 5D + 10D Main / Super-Large / Large / Small net flow (亿元 & %).
    5. `RPTA_WEB_RZRQ_GGMX?pageSize=5` → Latest Margin Balance (`RZYE`), 5D Margin Change, Net Margin Buy (`RZJME`).
  - **HK-share**: Technicals (from OHLCV) + Daily Capital Flow (`fflow/daykline/get?secid=116.<code>`) + Industry label (`f127`).
  - **US-share**: Technicals (from OHLCV) + Industry label (`f127`) + graceful note that A-share RZRQ/Eastmoney 3Y percentile are A-share specific (no silent failures, no fabricated numbers).
- **Proxy Support (`studio/server.mjs`)**: Add/verify `/api/market-intel` or generic allowed Eastmoney proxy paths so browser UI AND Node.js eval harness both work identically with zero CORS issues.

### A2. Dexter-Style `plan` Checklist Tool + Live `onPlan` Callback + Completion Guard
- Add a lightweight tool `plan` (`{ title?, items: [{ id, title, status: "pending"|"in_progress"|"done", note? }] }`) or `update_plan`:
  - Emits `onPlan(normalizedPlan)` on every update and attaches `plan` to `FinDeskAgent.run(...)`'s returned result object (matching `#49` / `#51` contract!).
  - **When to use**: Multi-part briefs (>= 3 sections/modules, e.g., S02 8-part mega-doc), full tearsheets (S01), or multi-step empirical workflows (S06). Single-step simple queries do NOT need to waste a turn calling `plan`.
  - **Pre-Completion Guard**: If a `plan` is active and the model attempts to emit its final answer while items remain `pending` or `in_progress` (and rounds remain), inject a crisp nudge listing the unfinished item IDs/titles so **0 of 8 parts are ever silently skipped**!
  - **Token Discipline**: Keep `plan` updates compact (update multiple completed items in a single call alongside the next tool call — batching prevents round bloat!).

### A3. TradingAgents + AI-Hedge-Fund `methods.committee` Playbook & `output.debate`
- Add `methods.committee` (and refine `materializeFinal` in `desk-agent.js`) so institutional equity / macro / strategy tasks produce:
  1. **Multi-Perspective Structured Debate**:
     - Markdown callouts: `> [!BULL]`, `> [!BEAR]`, `> [!VERDICT]`, `> [!RISK]`, `> [!COMPLIANCE]` (auto-rendered into institutional cards by `@ui-designer`).
     - Structured JSON `debate`: `{ title?, bull: [{ title?, point, evidence? }], bear: [...], verdict?, triggers?: [...], compliance? }` preserved & sanitized by `materializeFinal`.
  2. **Executive Brief Upgrade**:
     - Preserve optional `brief.asOf`, `brief.source`, `brief.triggers` alongside `{ headline, stance, kpis, risks }`.
  3. **Chart Upgrade**:
     - Sanitize up to 3 structured `charts` supporting all 6 types (`bar`, `line`, `waterfall`, `forest`, `scatter`, `radar`), validating numeric values so malformed LLM arrays never break SVG rendering.
  4. **Quantified Reversal Triggers**:
     - Always pair macro/equity recommendations with **two distinct quantified trigger types**: (a) Defensive Stop-Loss / Position-Reduction Trigger, and (b) Thesis-Falsification / Reversal Trigger (exact numeric thresholds).

### A4. Dexter Arithmetic & Cross-Tool Verification Guard
- Remind the agent in core system prompt (concisely, ~2 lines): when a prompt asks for multi-step calculations, ALWAYS verify via `finance` / `calculate` before writing `write_file` / final answer, and reconcile the summary KPI strip (`brief.kpis`) against the body table so there is **zero numeric drift** between KPI tiles, charts, prose, and `.md` deliverable.

---

## 4. Track B Action Plan (`@ui-designer` — Institutional UI, Charts, Tearsheets)

Owned files: `studio/dist/ui.js`, `studio/dist/desk.css`, `studio/dist/studio.js`, `studio/dist/desk-files.js`, `studio/dist/desk-art.js` (confirmed in `#50`).

### B1. Institutional Callouts & Paired Bull/Bear Debate Grid (`ui.js` + `desk.css`)
- Extend `FinUI.renderProse` blockquote parser to support 6 semantic callouts:
  - `> [!SUMMARY]` (editorial amber/gold executive summary)
  - `> [!RISK]` (terracotta/red risk warning)
  - `> [!BULL]` (forest/emerald bullish thesis — inspired by `TradingAgents-CN` / `NoFx`)
  - `> [!BEAR]` (crimson/rose bearish thesis)
  - `> [!VERDICT]` (ink/navy investment committee decision & conviction)
  - `> [!COMPLIANCE]` (slate/burgundy regulatory suitability & red-line banner)
- **Consecutive `BULL` + `BEAR` Auto-Pairing**: When a `[!BULL]` callout is immediately followed by a `[!BEAR]` callout (or vice versa), wrap them into a **2-column responsive CSS Grid (`.callout-debate-grid`)** so the reader compares bull vs. bear arguments side-by-side at a glance (stacks cleanly on narrow viewports).
- **Structured `output.debate` Renderer (`renderDebate(debate)`)**: When the agent emits `output.debate`, render a dedicated **Investment Committee Debate Panel** directly below the Brief Card: 2-column Bull vs. Bear bullets (supporting both string items and `{ title, point, evidence }` objects with subtle evidence chips), followed by Verdict strip, Quantified Triggers chips, and Compliance footer if present.

### B2. Executive Brief Card & Tearsheet Masthead (`ui.js` + `desk.css` + `studio.js`)
- Upgrade `renderBrief(brief)` (inspired by `FinRobot Desktop` + `daily_stock_analysis`):
  - **Masthead metadata strip**: Display `brief.stance` pill (color-coded for `看多/超配/买入`, `中性/标配/观望`, `谨慎/低配/回避`) + optional `brief.asOf` timestamp pill + `brief.source` provenance tag.
  - **High-density KPI Grid**: Enforce `font-variant-numeric: tabular-nums`, clean delta badges (`positive`/`negative`/`neutral`), and optional valuation percentile visual indicator when a KPI sublabel cites percentile/range.
  - **Risks & Reversal Triggers Footer**: Render `brief.risks` and optional `brief.triggers` as crisp scannable pills/rows rather than dense walls of text.

### B3. Live Multi-Step Task Plan Progress Strip (`studio.js` + `desk.css`)
- Wire `onPlan(plan)` into the live working card (`studio.js`):
  - Show a compact **Plan Progress Bar + Step Checklist** (`done` ✓ green, `in_progress` animated dot, `pending` hollow circle + optional short `note`, e.g. `"3/8 完成"`).
  - Once the turn completes, retain the finished `output.plan` as a clean **collapsible pill** (`研究执行清单 · 8/8 已完成`) in the message card header/footer so the user sees auditability without visual clutter (inspired by `ValueCell` + `TradingAgents-CN`).

### B4. Expanded Native SVG Chart Engine — 6 Institutional Chart Types (`ui.js`)
Keep pure zero-dependency inline SVG with clean warm editorial styling, responsive `viewBox`, hover/value labels, legend, and zero text overlap:
1. `line` (existing — polish gridlines, axis number formatting, zero-line, legend)
2. `bar` (existing — ensure both single-series and grouped multi-series work seamlessly for KRD / Peer Comps / Factor Attribution)
3. `waterfall` (existing — bridge charts for Revenue→EBIT→NI→OCF→FCF or PE Waterfall)
4. `forest` (existing — Event Study dynamic β ± 95% CI with dashed zero reference line)
5. **`scatter` (NEW — OpenBB/Quant style)**: Accepts `{ type: "scatter", title, xLabel, yLabel, points: [{ x, y, label, group?, highlight? }] }` OR `{ series: [{ name, color?, points: [{ x, y, label? }] }] }`. Draws gridlines, labeled dots (e.g., Peer PE-TTM vs. Revenue Growth, or Portfolio Risk-Return Frontier with GMV/MaxSharpe/ERC markers), smart label offset to minimize collisions, optional dashed quadrant medians!
6. **`radar` (NEW — AI-Hedge-Fund / daily_stock_analysis style)**: Accepts `{ type: "radar", title, axes: [...] | labels: [...], max?, series: [{ name, values: [...] }] }`. Draws concentric polygon rings (20%/40%/60%/80%/100%), radial spokes, axis labels, semi-transparent filled polygons + vertices + legend (ideal for 5–6 dimension Fundamental/Valuation/Growth/Flow/Technical/Risk scorecards!).

### B5. Publication-Grade Tearsheet HTML & Styled DOCX Export (`desk-files.js`)
- **`exportHtml` Tearsheet Template**: Upgrade standalone HTML export into a Wall-Street Equity/Strategy Research Tearsheet:
  - Institutional header banner (Findex brand wordmark, report title, date, stance badge, source provenance).
  - Embedded Executive Brief KPI strip + Debate Panel + inline SVG Charts (serialized directly so exported HTML works 100% offline!).
  - Clean `@media print` stylesheet (`@page { size: A4; margin: 14mm; }`, `break-inside: avoid` on tables/charts/callouts, clean monochrome-safe borders) so "Print → Save as PDF" produces a boardroom-ready PDF!
- **`exportDocx` Polish**: Map `[!BULL]`/`[!BEAR]`/`[!VERDICT]`/`[!RISK]`/`[!COMPLIANCE]` callouts into clean left-accented shaded Word paragraphs, ensure crisp tabular borders/header shading (`#F4EFE6` / `#1E293B`), and inject brief KPI summary table at the top of the document when available.

---

## 5. Wave 4 Showcase Verification Plan (Connected to `financial-wave4-showcase-eval.json`)

The 6 flagship showcase tasks (`S01`–`S06`) in `studio/eval/financial-wave4-showcase-eval.json` directly exercise both Track A and Track B capabilities:
- **S01 (Full Institutional Equity Research Tearsheet — 宁德时代 `300750.SZ`)**: Live `quote` + `financials` + `market_intel` (Peer Comps, 3Y PE/PB Percentile, Capital Flow, Margin, `FinTechnical` Signals) + Bull/Bear/Verdict Debate + Charts + Turn-1 `.md` Tearsheet.
- **S02 (8-Part Mega-Document Stress Test)**: Attached `s02_8part_mega_doc.md` across 8 distinct institutional finance modules — directly tests `plan` checklist execution, zero skipped parts, deterministic `finance` verification, and complete Turn-1 `.md` delivery.
- **S03 (Multi-Persona Investment Committee Macro & Cross-Asset Strategy)**: Live CN/US `macro` + live `quote` + `finance.portfolio` (GMV/MaxSharpe/ERC exact weights) + `[!BULL]`/`[!BEAR]`/`[!VERDICT]` + quantified defensive & reversal triggers + charts.
- **S04 (Cross-Border SEC 10-K + Official NBS Macro Deep Dive)**: Live SEC EDGAR 10-K comparison (`MSFT` FY26 vs `GOOGL` FY25 AI CapEx & FCF conversion) + `finance.forensic` quality check + live `stats.gov.cn` China 2025 official macro verification.
- **S05 (Institutional Derivatives, Fixed-Income & Credit Risk Desk Pack)**: Multi-tool `finance` orchestration (`credit_merton` + `option_iv` + `dgv_hedge` + `spot_bootstrap` + `krd`) with zero numeric drift + risk dashboard charts.
- **S06 (End-to-End Financial Econometrics + Academic Memo Deliverable)**: Attached panel datasets (`e12_corp_fin.csv` + `e12_green_policy.csv`), full AERS pipeline (`inspect` → `join` → `transform` → `describe` → `compare` → `robustness(eventStudy)` → `organize_files` → Turn-1 `.md` Academic Memo with Forest Plot & publication-grade regression table).
