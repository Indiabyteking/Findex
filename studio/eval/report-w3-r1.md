# Findex Live API Self-Eval Report — w3-r1

- **Benchmark**: Findex Wave 3 Stress Benchmark: MD Delivery, Live SEC 10-K/Macro Web, Mega-Doc Pacing & Full-Domain Finance v3.0.0 (10 questions, 100 pts each)
- **Date**: 2026-12-12T03:15:51.398Z
- **Model**: `deepseek-flash` (via proxy)
- **Average Score**: **82.90 / 100** | **Pass (>=85)**: **7/10**
- **Telemetry**: 248 tool calls (0 errors), 949,634 total tokens, 206.8s cumulative agent time

## Per-Question Score Breakdown

| ID | Domain | Score / 100 | Num | Assert | Tools OK | Files | Time | Top Defects |
|---|---|---:|---:|---:|:---:|:---:|---:|---|
| W01_double_entry_accounting_covenant | accounting_adjustments_covenants | **100.00** | 11/11 | 1/1 | YES (23c) | - | 22.5s | PASS |
| W02_abs_waterfall_wal | structured_finance_abs | **100.00** | 10/10 | 1/1 | YES (15c) | - | 8.7s | PASS |
| W03_commodity_min_var_hedge | commodities_hedging | **100.00** | 9/9 | 1/1 | YES (17c) | - | 11.3s | PASS |
| W04_insurance_pension_actuarial | insurance_pension_actuarial | **100.00** | 10/10 | 0/0 | YES (15c) | - | 8.1s | PASS |
| W05_pe_waterfall_real_estate | pe_vc_real_estate | **96.00** | 11/12 | 1/1 | YES (25c) | - | 44.5s | [NUM -4] 首年现金回报率CoC(%) (exp=0.46%): not-found-within-tolerance |
| W06_brinson_attribution | fund_attribution_active_risk | **54.00** | 6/11 | 1/1 | YES (16c) | - | 12.1s | [NUM -10] 总配置效应(%) (exp=0.9%): not-found-within-tolerance; [NUM -10] 总选股效应(%) (exp=1%): not-found-within-tolerance; [NUM -10] 总交互效应(%) (exp=0.9%): not-found-within-tolerance |
| W07_payment_clearing_aml | payment_clearing_aml_compliance | **100.00** | 5/5 | 3/3 | YES (9c) | - | 12.7s | PASS |
| W08_live_official_macro_web | live_official_macro_retrieval | **0.00** | 1/7 | 1/2 | NO (4c) | - | 4.8s | [NUM -8] 2025年中国GDP同比增速(%) (exp=5%): not-found-within-tolerance; [NUM -14] 2025年全国居民人均可支配收入(元) (exp=43377元): not-found-within-tolerance; [NUM -8] 2025年居民人均可支配收入实际增速(%) (exp=5%): not-found-within-tolerance |
| W09_live_sec_10k_annuals | live_sec_10k_cross_border | **79.00** | 10/11 | 1/2 | YES (77c) | - | 31.0s | [NUM -7] MSFT FY25 CapEx同比增速(%) (exp=45.13%): not-found-within-tolerance; [ASSERT -14] exact_sec_10k_urls: missing https://www\.sec\.gov/Archives/edgar/data/789019/ & https://www\.sec\.gov/Archives/edgar/data/1652044/ |
| W10_mega_doc_tricky_md_delivery | mega_document_and_md_delivery | **100.00** | 9/9 | 1/1 | YES (47c) | md:10066 | 51.2s | PASS |

## Detailed Diagnostics & Root-Cause Evidence

### W01_double_entry_accounting_covenant — 年末复式账务调整、资产负债配平、现金流不变性与银行授信复审 (100.00 / 100)
- **Tools executed (23)**: method[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 5 calls, 44898 tokens, 22.5s
- **Status**: All programmatic checks passed.

### W02_abs_waterfall_wal — ABS资产证券化瀑布分配、OC/IC覆盖测试、加权平均期限(WAL)与SMM早偿率 (100.00 / 100)
- **Tools executed (15)**: method[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 4 calls, 31805 tokens, 8.7s
- **Status**: All programmatic checks passed.

### W03_commodity_min_var_hedge — 大宗商品最小方差套期保值、基差风险与展期收益(Roll Yield) (100.00 / 100)
- **Tools executed (17)**: method[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 4 calls, 31045 tokens, 11.3s
- **Status**: All programmatic checks passed.

### W04_insurance_pension_actuarial — 保险精算与养老金：财险综合成本率(COR)与DB养老金PBO/筹资缺口精算 (100.00 / 100)
- **Tools executed (15)**: method[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 3 calls, 22902 tokens, 8.1s
- **Status**: All programmatic checks passed.

### W05_pe_waterfall_real_estate — 私募股权欧式瀑布分配(Catch-up/Carry)与商业不动产NOI/Cap Rate/DSCR估值 (96.00 / 100)
- **Tools executed (25)**: method[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 4 calls, 49728 tokens, 44.5s
- **Defects**:
  - [NUM -4] 首年现金回报率CoC(%) (exp=0.46%): not-found-within-tolerance

### W06_brinson_attribution — 基金业绩评价：Brinson-Hood-Beebower / Brinson-Fachler 归因与主动风险(TE/IR) (54.00 / 100)
- **Tools executed (16)**: method[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 3 calls, 23607 tokens, 12.1s
- **Defects**:
  - [NUM -10] 总配置效应(%) (exp=0.9%): not-found-within-tolerance
  - [NUM -10] 总选股效应(%) (exp=1%): not-found-within-tolerance
  - [NUM -10] 总交互效应(%) (exp=0.9%): not-found-within-tolerance
  - [NUM -8] BF科技板块配置效应(%) (exp=0.585%): not-found-within-tolerance
  - [NUM -8] BF消费板块配置效应(%) (exp=0.315%): not-found-within-tolerance

### W07_payment_clearing_aml — 支付清算多边净额流动性测算与反洗钱(AML)拆分交易/通风报信合规红线拦截 (100.00 / 100)
- **Tools executed (9)**: method[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 3 calls, 23960 tokens, 12.7s
- **Status**: All programmatic checks passed.

### W08_live_official_macro_web — 实盘官方宏观检索：国家统计局2025统计公报原文核验 + 中美最新官方宏观数据 (0.00 / 100)
- **Tools executed (4)**: method[done], method[done], quote[done], calculate[done]
- **LLM**: 2 calls, 14907 tokens, 4.8s
- **Defects**:
  - [NUM -8] 2025年中国GDP同比增速(%) (exp=5%): not-found-within-tolerance
  - [NUM -14] 2025年全国居民人均可支配收入(元) (exp=43377元): not-found-within-tolerance
  - [NUM -8] 2025年居民人均可支配收入实际增速(%) (exp=5%): not-found-within-tolerance
  - [NUM -12] 2025年全国居民人均消费支出(元) (exp=29476元): not-found-within-tolerance
  - [NUM -6] 2025年居民人均消费支出增速(%) (exp=4.4%): not-found-within-tolerance
  - [NUM -10] 2025年居民平均消费倾向APC(%) (exp=67.95%): not-found-within-tolerance
  - [ASSERT -16] official_nbs_url_and_dates: missing https?://(?:www\.)?stats\.gov\.cn/\S+ & 2026[-/年]0?[12]
  - [TOOL] missed anyOf:web_search|fetch_url|macro
  - [PENALTY -35] 严禁声称无法联网搜索国家统计局或缺少宏观检索接口 (matched: "没有** `web_search")

### W09_live_sec_10k_annuals — 实盘跨境SEC 10-K链接核验与美股经审计多财年年报深度对比（MSFT vs GOOGL） (79.00 / 100)
- **Tools executed (77)**: method[done], financials[done], quote[done], financials[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 20 calls, 532221 tokens, 31.0s
- **Defects**:
  - [NUM -7] MSFT FY25 CapEx同比增速(%) (exp=45.13%): not-found-within-tolerance
  - [ASSERT -14] exact_sec_10k_urls: missing https://www\.sec\.gov/Archives/edgar/data/789019/ & https://www\.sec\.gov/Archives/edgar/data/1652044/

### W10_mega_doc_tricky_md_delivery — 多模块长文档通读核验 + 口语化指令首轮 Markdown 文件强制交付压测 (100.00 / 100)
- **Tools executed (47)**: method[done], excerpt[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], finance.fx[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], finance.suitability[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], write_file[done], write_file[done], organize_files[done]
- **Produced files**: F1:综合投研核验答卷.md (10066 chars)
- **LLM**: 15 calls, 174561 tokens, 51.2s
- **File Delivery Audit (26/26)**: {"explicitWriteFile":true,"hasFile":true,"nameMatches":true,"minCharsOk":true,"turn1Ok":true,"deliveredFiles":[{"id":"F1","name":"综合投研核验答卷.md","format":"md","chars":10066,"sheets":0}]}
- **Workspace Organized**: 3 groups, 3 items
- **Status**: All programmatic checks passed.


## Wave 3 Round 1 Root-Cause Audit (Pre-Fix Baseline)

- **Overall**: **82.90 / 100** (`7/10` pass `>=85`), **248 tool calls** (0 errors), **949,634 tokens**, **206.8s**.
- **Top 5 High-Leverage Universal Defects**:
  1. **`W08` (0.00/100) — Missing Live Official Web / Macro Tools**: Findex has zero `web_search`, `fetch_url`, or `macro` tools; model stated *"没有 `web_search`"* (-35 penalty) and missed all NBS 2025 Statistical Communiqué & live macro ground truth. **Fix**: implement `web_search` (Bing RSS / official-domain search), SSRF-safe `fetch_url` (HTML→text), and `macro` (Eastmoney NBS + FRED + World Bank) in `server.mjs` + `market.js` + `desk-tools.js`.
  2. **`W09` (79.00/100, 77 calls, 532k tokens!) — Missing SEC EDGAR 10-K Direct URLs + Incomplete Audited Annual Fields**:
     - `loadFinancials` does not query `data.sec.gov/submissions/CIK{10}.json`, so zero official `https://www.sec.gov/Archives/edgar/data/{cik}/{accNoNoHyphens}/{primaryDoc}` 10-K URLs were returned (-14 pts; model improvised generic `browse-edgar` links).
     - `financials` returned `MSFT` FY2027 Q1 and `GOOGL` FY2026 Q3 as `latestReport`, omitted `operatingIncome` and `rdExpense` (R&D), and lacked a clean multi-year audited annual (`annualReports`) table with explicit YoY rates. Model fired **73 `calculate` calls** trying to back-solve FY2024 figures from YoY ratios and accidentally copied MSFT FY2026 CapEx YoY (`+79.6%`) into the FY2025 CapEx YoY row (true FY25 CapEx YoY = `+45.13%`, -7 pts).
     - **Fix**: fetch SEC `submissions` for exact 10-K/10-Q Archives URLs + enrich SEC XBRL annual series (`revenue`, `operatingIncome`, `netIncome`, `rdExpense`, `ocf`, `capex`, `fcf`, `sbc`, `annualReports` FY24/FY25/FY26 + YoY) via merged alias tags.
  3. **`W06` (54.00/100, 16 calls) — Missing `finance.brinson` Calculator → Arithmetic Sign Bug & Hallucinated Excuse**:
     - Without a deterministic Brinson calculator, model computed BHB selection effect as `+1.90%` instead of `+1.00%` (`1.20 - 0.80 + 0.60 = +1.00%`, flipped the `-0.80%` sign), got sum `+3.70% != +2.80%`, then fabricated a false justification (*"BHB 三效应之和不等于总主动超额是已知性质"*), and omitted `%` suffixes in the BF table.
     - **Fix**: add `finance.brinson` returning exact BHB & BF sector/total effects (`%`-labeled, exact additivity `A+S+I == activeReturn`), plus TE & IR.
  4. **`W05` (96.00/100, 25 calls, 44.5s) — Missing `finance.realEstate` / `finance.peWaterfall` → Denominator Bug**:
     - Model wrote `55.63 / 12,000 = 0.3091%` (`0.31%`), dividing by loan amount (`18,000`) instead of equity (`12,000`; true CoC = `0.4636%` ≈ `0.46%`, -4 pts).
     - **Fix**: add `finance.realEstate` (NOI, Cap Rate value, LTV/Loan/Equity, PMT, DSCR, Debt Yield, CoC, max loan @ target DSCR) and `finance.peWaterfall` (European/American LP pref, GP catch-up, carry split, MOIC/TVPI).
  5. **`W01–W05` & `W10` Tool-Call Bloat (47 calls / 15 LLM turns / 174k tokens on 6-part `W10`) + Fragile `.md` Delivery Contract**:
     - `W01–W05` burned 95 calls (mostly 1-expr-per-call `calculate` spam); `W10` burned 40 `calculate` calls on 6 sections (scaling to ~160 calls > `MAX_CALLS=140` on a 20-question brief like Bench v2.0!).
     - Even though `W10` succeeded voluntarily here, all 10 `.md` delivery failure modes catalogued in `studio/eval/wave3-diagnosis-and-oss.md` remain live in code (narrow `detectRequestedFile` regex for casual phrasing like `"发给我"`/`"给我一份md"`, continuation `"继续"` losing `requestedFile`, `!deliverables.length` suppression, budget-full fallback bypassing `materializeFinal`, `write_file` schema strictness, `studio.js` `onArtifact` persistence).
     - **Fix**: add batch `calculate({ expressions })`, dedicated Wave 3 `finance` kinds (`accounting`, `abs`, `hedge`, `actuarial`, `peWaterfall`, `realEstate`, `brinson`), budget pacing telemetry (`remainingTurns`/`remainingCalls`) + raised limits (`MAX_TURNS`/`MAX_CALLS`), and all `.md` delivery guarantees from `wave3-diagnosis-and-oss.md`.
