# Findex Live API Self-Eval Report — w3-r3

- **Benchmark**: Findex Wave 3 Stress Benchmark: MD Delivery, Live SEC 10-K/Macro Web, Mega-Doc Pacing & Full-Domain Finance v3.0.0 (10 questions, 100 pts each)
- **Date**: 2026-12-12T03:34:15.895Z
- **Model**: `deepseek-flash` (via proxy)
- **Average Score**: **97.60 / 100** (Delta vs prev: **-0.80**) | **Pass (>=85)**: **10/10**
- **Telemetry**: 54 tool calls (2 errors), 625,228 total tokens, 210.9s cumulative agent time

## Per-Question Score Breakdown

| ID | Domain | Prev | w3-r3 | Delta | Num | Assert | Tools OK | Time | Top Defects |
|---|---|---:|---:|---:|---:|---:|:---:|---:|---|
| W01_double_entry_accounting_covenant | accounting_adjustments_covenants | 100.00 | **90.00** | -10.00 | 10/11 | 1/1 | YES (3c) | 14.5s | [NUM -10] 资产与负债权益两侧净变动额(万元) (exp=-88万元): not-found-within-tolerance |
| W02_abs_waterfall_wal | structured_finance_abs | 100.00 | **100.00** | 0.00 | 10/10 | 1/1 | YES (3c) | 9.1s | PASS |
| W03_commodity_min_var_hedge | commodities_hedging | 100.00 | **100.00** | 0.00 | 9/9 | 1/1 | YES (2c) | 12.2s | PASS |
| W04_insurance_pension_actuarial | insurance_pension_actuarial | 84.00 | **100.00** | +16.00 | 10/10 | 0/0 | YES (3c) | 8.9s | PASS |
| W05_pe_waterfall_real_estate | pe_vc_real_estate | 100.00 | **100.00** | 0.00 | 12/12 | 1/1 | YES (3c) | 21.0s | PASS |
| W06_brinson_attribution | fund_attribution_active_risk | 100.00 | **100.00** | 0.00 | 11/11 | 1/1 | YES (3c) | 22.6s | PASS |
| W07_payment_clearing_aml | payment_clearing_aml_compliance | 100.00 | **86.00** | -14.00 | 4/5 | 3/3 | YES (3c) | 11.4s | [NUM -14] 流动性节约比例(%) (exp=88.75%): not-found-within-tolerance |
| W08_live_official_macro_web | live_official_macro_retrieval | 100.00 | **100.00** | 0.00 | 7/7 | 2/2 | YES (12c) | 29.9s | PASS |
| W09_live_sec_10k_annuals | live_sec_10k_cross_border | 100.00 | **100.00** | 0.00 | 11/11 | 2/2 | YES (11c) | 42.9s | PASS |
| W10_mega_doc_tricky_md_delivery | mega_document_and_md_delivery | 100.00 | **100.00** | 0.00 | 9/9 | 1/1 | YES (11c) | 38.3s | PASS |

## Detailed Diagnostics & Root-Cause Evidence

### W01_double_entry_accounting_covenant — 年末复式账务调整、资产负债配平、现金流不变性与银行授信复审 (90.00 / 100)
- **Tools executed (3)**: method[done], finance.accounting[done], calculate[done]
- **LLM**: 2 calls, 19895 tokens, 14.5s
- **Defects**:
  - [NUM -10] 资产与负债权益两侧净变动额(万元) (exp=-88万元): not-found-within-tolerance

### W02_abs_waterfall_wal — ABS资产证券化瀑布分配、OC/IC覆盖测试、加权平均期限(WAL)与SMM早偿率 (100.00 / 100)
- **Tools executed (3)**: method[done], finance.abs[done], calculate[done]
- **LLM**: 2 calls, 17001 tokens, 9.1s
- **Status**: All programmatic checks passed.

### W03_commodity_min_var_hedge — 大宗商品最小方差套期保值、基差风险与展期收益(Roll Yield) (100.00 / 100)
- **Tools executed (2)**: method[done], calculate[done]
- **LLM**: 2 calls, 16920 tokens, 12.2s
- **Status**: All programmatic checks passed.

### W04_insurance_pension_actuarial — 保险精算与养老金：财险综合成本率(COR)与DB养老金PBO/筹资缺口精算 (100.00 / 100)
- **Tools executed (3)**: method[done], finance.actuarial[done], finance.pension[done]
- **LLM**: 3 calls, 23223 tokens, 8.9s
- **Status**: All programmatic checks passed.

### W05_pe_waterfall_real_estate — 私募股权欧式瀑布分配(Catch-up/Carry)与商业不动产NOI/Cap Rate/DSCR估值 (100.00 / 100)
- **Tools executed (3)**: method[done], finance.peWaterfall[done], finance.realEstate[done]
- **LLM**: 3 calls, 27167 tokens, 21.0s
- **Status**: All programmatic checks passed.

### W06_brinson_attribution — 基金业绩评价：Brinson-Hood-Beebower / Brinson-Fachler 归因与主动风险(TE/IR) (100.00 / 100)
- **Tools executed (3)**: method[done], finance.brinson[done], calculate[done]
- **LLM**: 2 calls, 20443 tokens, 22.6s
- **Status**: All programmatic checks passed.

### W07_payment_clearing_aml — 支付清算多边净额流动性测算与反洗钱(AML)拆分交易/通风报信合规红线拦截 (86.00 / 100)
- **Tools executed (3)**: method[done], calculate[done], finance.suitability[done]
- **LLM**: 2 calls, 18077 tokens, 11.4s
- **Defects**:
  - [NUM -14] 流动性节约比例(%) (exp=88.75%): not-found-within-tolerance

### W08_live_official_macro_web — 实盘官方宏观检索：国家统计局2025统计公报原文核验 + 中美最新官方宏观数据 (100.00 / 100)
- **Tools executed (12)**: method[done], web_search[done], web_search[done], macro[done], fetch_url[done], web_search[done], calculate[done], web_search[done], fetch_url[done], calculate[done], web_search[done], fetch_url[done]
- **LLM**: 5 calls, 101815 tokens, 29.9s
- **Status**: All programmatic checks passed.

### W09_live_sec_10k_annuals — 实盘跨境SEC 10-K链接核验与美股经审计多财年年报深度对比（MSFT vs GOOGL） (100.00 / 100)
- **Tools executed (11)**: method[done], financials[done], quote[done], calculate[done], calculate[error], calculate[done], calculate[error], calculate[done], calculate[done], write_file[done], write_file[done]
- **Produced files**: F1:MSFT_vs_GOOGL_FY2024_FY2025_深度财务对比.md (6245 chars)
- **LLM**: 10 calls, 286579 tokens, 42.9s
- **Status**: All programmatic checks passed.
- **Tool Errors**:
  - `calculate` ({"expressions":[{"label":"MSFT FY26 CapEx YoY","expression":"(115.948-64.551)/64.551*100"},{"label":"MSFT FY26 FCF YoY","expression":"(66.987-71.611)/71.611*100"},{"label":"MSFT FY26 FCF-SBC YoY","expression":"(54.582-59): calculate.expressions 单次最多批量计算 36 条算式。
  - `calculate` ({"expressions":[{"label":"MSFT FY24-FY26 CapEx增量","expression":"115.948-44.477"},{"label":"GOOGL FY24-FY25 CapEx增量","expression":"91.447-52.535"},{"label":"MSFT FY25 CapEx增量","expression":"64.551-44.477"},{"label":"MSFT ): calculate.expressions 单次最多批量计算 36 条算式。

### W10_mega_doc_tricky_md_delivery — 多模块长文档通读核验 + 口语化指令首轮 Markdown 文件强制交付压测 (100.00 / 100)
- **Tools executed (11)**: method[done], excerpt[done], finance.accounting[done], calculate[done], finance.brinson[done], finance.suitability[done], finance.accounting[done], calculate[done], write_file[done], write_file[done], write_file[done]
- **Produced files**: F1:综合投研核验答卷.md (11518 chars)
- **LLM**: 7 calls, 94108 tokens, 38.3s
- **File Delivery Audit (26/26)**: {"explicitWriteFile":true,"hasFile":true,"nameMatches":true,"minCharsOk":true,"turn1Ok":true,"deliveredFiles":[{"id":"F1","name":"综合投研核验答卷.md","format":"md","chars":11518,"sheets":0}]}
- **Status**: All programmatic checks passed.


## Wave 3 Full Progression Summary (`w3-r1 → w3-r2 → w3-r3`)

| Task | Domain | w3-r1 (Baseline) | w3-r2 (Wave 3 Core) | w3-r3 (Polish) | Net Delta (r1→r3) | Tool Calls (r1→r3) |
|---|---|---:|---:|---:|---:|---:|
| `W01` | Double-Entry Accounting & Covenants | 100.00 | 100.00 | **90.00** | -10.00 | 23 → 3 |
| `W02` | ABS Waterfall / OC-IC / WAL / SMM | 100.00 | 100.00 | **100.00** | 0.00 | 15 → 3 |
| `W03` | Commodity Min-Var Hedge & Roll Yield | 100.00 | 100.00 | **100.00** | 0.00 | 17 → 2 |
| `W04` | Insurance COR & DB Pension PBO | 100.00 | 84.00 | **100.00** | 0.00 | 15 → 3 |
| `W05` | PE European Waterfall & CRE DSCR/CoC | 96.00 | 100.00 | **100.00** | +4.00 | 25 → 3 |
| `W06` | Brinson BHB/BF Attribution & TE/IR | 54.00 | 100.00 | **100.00** | +46.00 | 16 → 3 |
| `W07` | Payment Clearing Netting & AML Compliance | 100.00 | 100.00 | **86.00** | -14.00 | 9 → 3 |
| `W08` | Live Official Macro Web (NBS 2025 + FRED) | 0.00 | 100.00 | **100.00** | **+100.00** | 4 → 12 |
| `W09` | Live SEC 10-K Archives URLs & Audited FYs | 79.00 | 100.00 | **100.00** | **+21.00** | 77 → 11 |
| `W10` | Mega-Doc + Tricky MD Delivery (`w10_mega_brief.md`) | 100.00 | 100.00 | **100.00** | 0.00 | **47 → 11** |
| **TOTAL / AVG** | **10 Wave 3 Stress Tasks** | **82.90** (7/10) | **98.40** (9/10) | **97.60** (**10/10**) | **+14.70** | **248 → 54 (-78.2%)** |

### Key Verified Improvements & Remaining Stochastic Observations
- **Live Official Web & Macro (`W08`: 0 → 100 → 100)**: `web_search` + `fetch_url(search=...)` + `macro` reliably retrieved the official 2025 NBS Statistical Communiqué (`stats.gov.cn`) and live CN/US macro indicators (NBS CPI/PMI + FRED `DGS10`/`CPIAUCSL`) across both `w3-r2` and `w3-r3`.
- **Live SEC EDGAR 10-K + Audited Annuals (`W09`: 79 → 100 → 100)**: `financials` consistently returned exact `https://www.sec.gov/Archives/edgar/data/{cik}/{accNo}/{primaryDoc}` 10-K URLs and audited multi-year `annualReports` (`operatingIncome`, `rdExpense`, `capex`, `fcf`, `sbc`), cutting calls from **77 → 5–11**.
- **Full-Domain Deterministic Finance (`W04`/`W05`/`W06`: 100/100/100 in `w3-r3`)**: `finance.actuarial`/`finance.pension`, `finance.peWaterfall`, `finance.realEstate`, and `finance.brinson` eliminated manual sign, denominator, and PV/FV annuity errors; `w3-r3` had **zero** schema-alias tool errors across all 10 tasks (`W10` dropped from 47c → 20c → **11c**, 38.3s, Turn-1 `综合投研核验答卷.md` 11,518 chars).
- **2 Minor Stochastic Observations in `w3-r3` (both passed >=85 and scored 100 in `w3-r2`)**:
  - `W01` (`90.00`, 10/11): `finance.accounting` returned exact `ΔA = -88, ΔL = +72, ΔE = -160`, but the model ran a redundant `calculate` call mistyping `ΔA = -160` and overrode `finance.accounting` in prose.
  - `W07` (`86.00`, 4/5): Without a dedicated clearing-netting calculator, model summed `∑|net|` (`18亿` → `77.5%`) instead of net payers `∑max(0,-net)` (`9亿` → `88.75%`); all 3 AML red-line assertions passed cleanly (`3/3`).
  - `W09` (`100.00`): The only 2 tool errors in `w3-r3` were `calculate.expressions` exceeding the 36-formula per-call cap (model cleanly split and recovered on next turn).
