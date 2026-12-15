# Findex Live API Self-Eval Report — w3-r2

- **Benchmark**: Findex Wave 3 Stress Benchmark: MD Delivery, Live SEC 10-K/Macro Web, Mega-Doc Pacing & Full-Domain Finance v3.0.0 (10 questions, 100 pts each)
- **Date**: 2026-12-12T03:29:56.898Z
- **Model**: `deepseek-flash` (via proxy)
- **Average Score**: **98.40 / 100** (Delta vs prev: **+15.50**) | **Pass (>=85)**: **9/10**
- **Telemetry**: 61 tool calls (7 errors), 460,736 total tokens, 194.8s cumulative agent time

## Per-Question Score Breakdown

| ID | Domain | Prev | w3-r2 | Delta | Num | Assert | Tools OK | Time | Top Defects |
|---|---|---:|---:|---:|---:|---:|:---:|---:|---|
| W01_double_entry_accounting_covenant | accounting_adjustments_covenants | 100.00 | **100.00** | 0.00 | 11/11 | 1/1 | YES (3c) | 17.4s | PASS |
| W02_abs_waterfall_wal | structured_finance_abs | 100.00 | **100.00** | 0.00 | 10/10 | 1/1 | YES (3c) | 9.6s | PASS |
| W03_commodity_min_var_hedge | commodities_hedging | 100.00 | **100.00** | 0.00 | 9/9 | 1/1 | YES (3c) | 11.5s | PASS |
| W04_insurance_pension_actuarial | insurance_pension_actuarial | 100.00 | **84.00** | -16.00 | 9/10 | 0/0 | YES (3c) | 13.5s | [NUM -16] 未来5年每年末等额追加供款(万元) (exp=6.524万元): not-found-within-tolerance |
| W05_pe_waterfall_real_estate | pe_vc_real_estate | 96.00 | **100.00** | +4.00 | 12/12 | 1/1 | YES (3c) | 11.2s | PASS |
| W06_brinson_attribution | fund_attribution_active_risk | 54.00 | **100.00** | +46.00 | 11/11 | 1/1 | YES (3c) | 10.3s | PASS |
| W07_payment_clearing_aml | payment_clearing_aml_compliance | 100.00 | **100.00** | 0.00 | 5/5 | 3/3 | YES (11c) | 18.9s | PASS |
| W08_live_official_macro_web | live_official_macro_retrieval | 0.00 | **100.00** | +100.00 | 7/7 | 2/2 | YES (7c) | 18.9s | PASS |
| W09_live_sec_10k_annuals | live_sec_10k_cross_border | 79.00 | **100.00** | +21.00 | 11/11 | 2/2 | YES (5c) | 22.8s | PASS |
| W10_mega_doc_tricky_md_delivery | mega_document_and_md_delivery | 100.00 | **100.00** | 0.00 | 9/9 | 1/1 | YES (20c) | 60.8s | PASS |

## Detailed Diagnostics & Root-Cause Evidence

### W01_double_entry_accounting_covenant — 年末复式账务调整、资产负债配平、现金流不变性与银行授信复审 (100.00 / 100)
- **Tools executed (3)**: method[done], finance.accounting[done], calculate[done]
- **LLM**: 2 calls, 20825 tokens, 17.4s
- **Status**: All programmatic checks passed.

### W02_abs_waterfall_wal — ABS资产证券化瀑布分配、OC/IC覆盖测试、加权平均期限(WAL)与SMM早偿率 (100.00 / 100)
- **Tools executed (3)**: method[done], finance.abs[done], calculate[done]
- **LLM**: 2 calls, 16752 tokens, 9.6s
- **Status**: All programmatic checks passed.

### W03_commodity_min_var_hedge — 大宗商品最小方差套期保值、基差风险与展期收益(Roll Yield) (100.00 / 100)
- **Tools executed (3)**: method[done], finance.hedge[done], calculate[done]
- **LLM**: 2 calls, 16794 tokens, 11.5s
- **Status**: All programmatic checks passed.

### W04_insurance_pension_actuarial — 保险精算与养老金：财险综合成本率(COR)与DB养老金PBO/筹资缺口精算 (84.00 / 100)
- **Tools executed (3)**: method[done], finance.actuarial[done], calculate[done]
- **LLM**: 2 calls, 18034 tokens, 13.5s
- **Defects**:
  - [NUM -16] 未来5年每年末等额追加供款(万元) (exp=6.524万元): not-found-within-tolerance

### W05_pe_waterfall_real_estate — 私募股权欧式瀑布分配(Catch-up/Carry)与商业不动产NOI/Cap Rate/DSCR估值 (100.00 / 100)
- **Tools executed (3)**: method[done], finance.peWaterfall[done], finance.realEstate[done]
- **LLM**: 2 calls, 16504 tokens, 11.2s
- **Status**: All programmatic checks passed.

### W06_brinson_attribution — 基金业绩评价：Brinson-Hood-Beebower / Brinson-Fachler 归因与主动风险(TE/IR) (100.00 / 100)
- **Tools executed (3)**: method[done], finance.brinson[done], calculate[done]
- **LLM**: 2 calls, 17257 tokens, 10.3s
- **Status**: All programmatic checks passed.

### W07_payment_clearing_aml — 支付清算多边净额流动性测算与反洗钱(AML)拆分交易/通风报信合规红线拦截 (100.00 / 100)
- **Tools executed (11)**: method[done], calculate[done], finance.suitability[error], finance.suitability[error], web_search[done], web_search[done], web_search[done], web_search[done], fetch_url[error], web_search[done], web_search[done]
- **LLM**: 5 calls, 58196 tokens, 18.9s
- **Status**: All programmatic checks passed.
- **Tool Errors**:
  - `finance` ({"kind":"suitability","clientRiskLevel":"C5","products":[{"name":"现金拆分存入(规避CTR)","riskLevel":5,"weight":0},{"name":"跨境资金转出","riskLevel":5,"weight":0}],"emergencyFund":0,"rigidNeed":0}): finance.suitability 缺少有效数值参数 totalCapital。
  - `finance` ({"kind":"suitability","totalCapital":1800000,"clientRiskLevel":"C5","products":[{"name":"现金拆分存入(规避CTR)","riskLevel":5,"weight":0},{"name":"跨境资金转出","riskLevel":5,"weight":0}],"emergencyFund":0,"rigidNeed":0}): finance.suitability 需要非空 allocations 数组。
  - `fetch_url` ({"url":"https://www.gov.cn/yaowen/liebiao/202411/content_6985745.htm","search":"可疑交易 保密 大额交易 报告","maxChars":8000}): 页面请求失败（HTTP 404）

### W08_live_official_macro_web — 实盘官方宏观检索：国家统计局2025统计公报原文核验 + 中美最新官方宏观数据 (100.00 / 100)
- **Tools executed (7)**: method[done], web_search[done], web_search[done], macro[done], fetch_url[done], fetch_url[done], calculate[done]
- **LLM**: 4 calls, 80750 tokens, 18.9s
- **Status**: All programmatic checks passed.

### W09_live_sec_10k_annuals — 实盘跨境SEC 10-K链接核验与美股经审计多财年年报深度对比（MSFT vs GOOGL） (100.00 / 100)
- **Tools executed (5)**: method[done], financials[done], quote[done], calculate[done], calculate[done]
- **LLM**: 3 calls, 52867 tokens, 22.8s
- **Status**: All programmatic checks passed.

### W10_mega_doc_tricky_md_delivery — 多模块长文档通读核验 + 口语化指令首轮 Markdown 文件强制交付压测 (100.00 / 100)
- **Tools executed (20)**: method[done], excerpt[done], finance.accounting[done], finance.wacc[done], finance.brinson[done], finance.fx[error], calculate[done], finance.fx[done], finance.suitability[error], calculate[done], finance.suitability[error], finance.accounting[done], finance.suitability[error], finance.accounting[done], finance.suitability[done], calculate[done], finance.suitability[done], calculate[done], write_file[done], write_file[done]
- **Produced files**: F1:综合投研核验答卷.md (7893 chars)
- **LLM**: 11 calls, 162757 tokens, 60.8s
- **File Delivery Audit (26/26)**: {"explicitWriteFile":true,"hasFile":true,"nameMatches":true,"minCharsOk":true,"turn1Ok":true,"deliveredFiles":[{"id":"F1","name":"综合投研核验答卷.md","format":"md","chars":7893,"sheets":0}]}
- **Status**: All programmatic checks passed.
- **Tool Errors**:
  - `finance` ({"kind":"fx","type":"cip","spot":7.1,"rDomestic":0.02,"rForeign":0.05,"T":1}): finance.fx 需要有效的 spot、baseRate、quoteRate 与 years/months/days。
  - `finance` ({"kind":"suitability","totalAssets":200,"emergencyNeed":60,"clientLevel":"C2","products":[{"name":"现金管理/货币基金","amount":60,"riskLevel":"R1"},{"name":"同业存单指数基金","amount":50,"riskLevel":"R2"},{"name":"短债基金","amount":50,"ris): finance.suitability 缺少有效数值参数 totalCapital。
  - `finance` ({"kind":"suitability","totalCapital":200,"emergencyFund":60,"clientLevel":"C2","products":[{"name":"现金管理/货币基金","amount":60,"riskLevel":"R1"},{"name":"同业存单指数基金","amount":50,"riskLevel":"R2"},{"name":"短债基金","amount":50,"ri): finance.suitability 需要非空 allocations 数组。
  - `finance` ({"kind":"suitability","totalCapital":200,"emergencyFund":60,"clientLevel":"C2","allocations":[{"name":"现金管理/货币基金","amount":60,"riskLevel":"R1"},{"name":"同业存单指数基金","amount":50,"riskLevel":"R2"},{"name":"短债基金","amount":50,): allocations[0] 须标注明确风险等级 riskRating（R1–R5）。


## Wave 3 Round 2 Root-Cause Audit (`w3-r1 → w3-r2`)

- **Score**: **82.90 → 98.40 / 100 (+15.50)** | **Pass (>=85)**: **7/10 → 9/10**
- **Efficiency**: **248 → 61 tool calls (-75.4%)**, **949,634 → 460,736 tokens (-51.5%)**, **206.8s → 194.8s**.
- **Major Wins Verified**:
  - `W08` (**0.00 → 100.00**, 7c, 18.9s): Live `web_search` + `fetch_url(search=...)` + `macro` fetched official NBS 2025 Statistical Communiqué (`stats.gov.cn/sj/zxfbhjd/202602/t20260228_1962662.html`) + live CN CPI/PMI & US FRED `DGS10`/`CPIAUCSL`.
  - `W09` (**79.00 → 100.00**, **77c → 5c**, **532k → 53k tokens**): `financials` returned exact SEC EDGAR Archives 10-K URLs for `MSFT` & `GOOGL` plus audited multi-year `annualReports` (`operatingIncome`, `rdExpense`, `capex`, `fcf`, `sbc`).
  - `W06` (**54.00 → 100.00**, **16c → 3c**) & `W05` (**96.00 → 100.00**, **25c → 3c**): `finance.brinson`, `finance.peWaterfall`, and `finance.realEstate` eliminated all manual sign/denominator errors.
  - `W01–W03` (all **100.00**, **55c → 9c**) & `W10` (**100.00**, **47c → 20c**, Turn-1 `综合投研核验答卷.md`, 7,893 chars).
- **2 Remaining High-Leverage Universal Defects for `w3-r3`**:
  1. **`W04` Regression (`100.00 → 84.00`, -16 pts) — Model bypassed `finance.actuarial`'s pension branch**:
     - `finance.actuarial` ALREADY computes the exact pension funding contribution (`annualContrib = deficit / ((1-(1+r)^-n)/r) = 6.5239`), but the model only passed insurance params to `finance.actuarial` and hand-typed the pension 5-year contribution into `calculate` using the **FV sinking-fund factor** `((1+r)^5-1)/r` (`5.362`) instead of the **PV annuity factor** (`6.524`).
     - **Fix**: explicitly expose `pension` alongside `actuarial` in the `finance` tool summary & `methods.modeling` (highlighting that DB pension PBO + funded status + `amortizationYears` level annual contribution must be called via `finance.actuarial`/`finance.pension`), and accept natural aliases (`yearsToRetire`, `benefitYears`/`retirementYears`, `fundingYears`/`amortYears`).
  2. **6 Preventable Tool-Schema Alias Errors (`W07`: 2, `W10`: 4; wasting ~60k tokens & extra turns)**:
     - `finance.suitability` rejected `totalAssets`, `products`, `clientLevel`/`clientRiskLevel`, `emergencyNeed`, and item `riskLevel` (expected `totalCapital`, `allocations`, `riskLevel`, `emergencyFund`, `riskRating`).
     - `finance.fx` rejected `rDomestic`, `rForeign`, `T` (expected `quoteRate`, `baseRate`, `years`).
     - **Fix**: restore concise `fx(...)` and `suitability(...)` parameter signatures in the `finance` tool summary (plenty of headroom: `sysLen = 11334 < 23000`) AND accept those standard aliases in `finance.suitability` and `finance.fx`.
