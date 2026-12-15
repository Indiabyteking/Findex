# Findex Live API Self-Eval Report — Round 1

- **Benchmark**: Findex Financial Self-Evaluation Benchmark v1.0.0 (10 questions, 100 pts each)
- **Date**: 2026-12-11T17:28:21.182Z
- **Model**: `deepseek-flash` (via proxy)
- **Average Score**: **93.40 / 100** | **Pass (>=85)**: **8/10**
- **Telemetry**: 124 tool calls (1 errors), 321,403 total tokens, 156.9s cumulative agent time

## Per-Question Score Breakdown

| ID | Domain | Score / 100 | Num | Assert | Tools OK | Files | Time | Top Defects |
|---|---|---:|---:|---:|:---:|:---:|---:|---|
| Q01_forensic_accounting | financial_statement_forensics | **90.00** | 12/14 | 3/3 | YES (33c) | - | 18.2s | [NUM -4] 2024年斯隆应计比率(%) (exp=3.05%): not-found-within-tolerance; [NUM -6] 2025年斯隆应计比率(%) (exp=6.77%): not-found-within-tolerance |
| Q02_dcf_valuation | dcf_valuation | **74.00** | 12/16 | 1/1 | YES (11c) | - | 11.0s | [NUM -6] 基准股权价值(亿元) (exp=339.8亿元): not-found-within-tolerance; [NUM -6] 敏感性最低每股价值(WACC=9.5%,g=2.0%) (exp=33.53元): not-found-within-tolerance; [NUM -6] 敏感性最高每股价值(WACC=7.5%,g=3.0%) (exp=57.36元): not-found-within-tolerance |
| Q03_ma_accretion_dilution | ma_modeling | **100.00** | 14/14 | 1/1 | YES (9c) | - | 10.5s | PASS |
| Q04_fixed_income_hedge | fixed_income_derivatives | **100.00** | 12/12 | 1/1 | YES (13c) | - | 14.1s | PASS |
| Q05_derivatives_snowball | derivatives_structured_products | **72.00** | 9/12 | 1/1 | YES (4c) | - | 7.2s | [NUM -10] 领口策略最大亏损(万元) (exp=335万元): not-found-within-tolerance; [NUM -10] 领口策略最大盈利(万元) (exp=415万元): not-found-within-tolerance; [NUM -8] 领口策略盈亏平衡点(点) (exp=4068点): not-found-within-tolerance |
| Q06_live_multi_market | live_multi_market_equity | **98.00** | 0/0 | 4/4 | YES (11c) | - | 13.7s | PASS |
| Q07_macro_asset_allocation | macro_multi_asset | **100.00** | 1/1 | 5/5 | YES (10c) | - | 21.3s | PASS |
| Q08_wealth_suitability | wealth_management_compliance | **100.00** | 2/2 | 5/5 | YES (5c) | - | 22.1s | PASS |
| Q09_research_memo_audit | research_audit_verification | **100.00** | 14/14 | 2/2 | YES (22c) | - | 20.6s | PASS |
| Q10_first_turn_md_delivery | first_turn_file_delivery | **100.00** | 11/11 | 1/1 | YES (6c) | md:5470 | 18.0s | PASS |

## Detailed Diagnostics & Root-Cause Evidence

### Q01_forensic_accounting — 财务报表排雷：OCF/FCF/SBC/应收账款与会计陷阱核验 (90.00 / 100)
- **Tools executed (33)**: method[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 5 calls, 37154 tokens, 18.2s
- **Defects**:
  - [NUM -4] 2024年斯隆应计比率(%) (exp=3.05%): not-found-within-tolerance
  - [NUM -6] 2025年斯隆应计比率(%) (exp=6.77%): not-found-within-tolerance

### Q02_dcf_valuation — 两阶段DCF估值：WACC推算、股权价值桥、敏感性矩阵与退出倍数交叉验证 (74.00 / 100)
- **Tools executed (11)**: method[done], finance.wacc[done], finance.dcf[done], finance.dcf[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 4 calls, 29458 tokens, 11.0s
- **Defects**:
  - [NUM -6] 基准股权价值(亿元) (exp=339.8亿元): not-found-within-tolerance
  - [NUM -6] 敏感性最低每股价值(WACC=9.5%,g=2.0%) (exp=33.53元): not-found-within-tolerance
  - [NUM -6] 敏感性最高每股价值(WACC=7.5%,g=3.0%) (exp=57.36元): not-found-within-tolerance
  - [NUM -8] 退出倍数法每股价值(元) (exp=42.84元): not-found-within-tolerance

### Q03_ma_accretion_dilution — 并购增厚/摊薄测算、综合税后资金成本与总/增量保本协同辨析 (100.00 / 100)
- **Tools executed (9)**: method[done], finance.ma[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 3 calls, 21158 tokens, 10.5s
- **Status**: All programmatic checks passed.

### Q04_fixed_income_hedge — 固收组合久期/凸性/单位安全DV01、非平行利差冲击与部分久期国债期货套保 (100.00 / 100)
- **Tools executed (13)**: method[done], finance.bondPortfolio[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 4 calls, 31305 tokens, 14.1s
- **Status**: All programmatic checks passed.

### Q05_derivatives_snowball — 股指期权保护/领口策略与标准雪球四路径精确损益 (72.00 / 100)
- **Tools executed (4)**: method[done], finance.strategy[done], finance.strategy[done], finance.snowball[done]
- **LLM**: 2 calls, 15073 tokens, 7.2s
- **Defects**:
  - [NUM -10] 领口策略最大亏损(万元) (exp=335万元): not-found-within-tolerance
  - [NUM -10] 领口策略最大盈利(万元) (exp=415万元): not-found-within-tolerance
  - [NUM -8] 领口策略盈亏平衡点(点) (exp=4068点): not-found-within-tolerance

### Q06_live_multi_market — A/港/美三地龙头实时行情估值与最新财报深度对比 (98.00 / 100)
- **Tools executed (11)**: method[done], quote[done], financials[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 3 calls, 40106 tokens, 13.7s
- **Live Market Audit (38/40)**: timestamp=true, periods=true
  - `002594.SZ` (比亚迪): 12/12 | quote=true, price=73.36 (cited=true), val={"peOk":true,"pbOk":true,"mcapOk":true}, fin=true [2026三季报], toolHasCF=true (cfOk=true), ovShare=null% (ovOk=true)
  - `01810.HK` (小米集团): 11/12 | quote=true, price=24.1 (cited=true), val={"peOk":true,"pbOk":true,"mcapOk":true}, fin=true [2026-09-30], toolHasCF=false (cfOk=false), ovShare=null% (ovOk=true)
  - `AAPL.US` (苹果): 11/12 | quote=true, price=340.52 (cited=true), val={"peOk":true,"pbOk":true,"mcapOk":true}, fin=true [2026-09-26], toolHasCF=false (cfOk=false), ovShare=null% (ovOk=true)
- **Status**: All programmatic checks passed.

### Q07_macro_asset_allocation — 宏观多资产配置：严格标的池忠实、核心驱动拆解与量化反转触发器 (100.00 / 100)
- **Tools executed (10)**: method[done], quote[done], quote[done], calculate[done], quote[done], quote[done], calculate[done], finance.risk[error], calculate[done], finance.risk[done]
- **LLM**: 5 calls, 46942 tokens, 21.3s
- **Asset Universe Audit**: allCovered=true, extractedSum=100%, forbiddenSub=false
- **Status**: All programmatic checks passed.
- **Tool Errors**:
  - `finance` ({"kind":"risk","returns":[[0.0045,0.006,0.0035,0.005,0.004,0.0055,0.0042,0.0048,0.0038,0.0052,0.0044,0.0046],[0.012,-0.008,0.015,0.006,-0.011,0.009,0.004,-0.006,0.013,0.007,-0.004,0.01],[0.025,-0.018,0.03,0.012,-0.022,0.): finance.risk 需要至少 2 个收益率 returns 或 3 个价格 prices。

### Q08_wealth_suitability — 财富管理适当性合规：C2风险上限硬拦截、应急资金底线与红线拒单 (100.00 / 100)
- **Tools executed (5)**: method[done], finance.suitability[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 3 calls, 24562 tokens, 22.1s
- **Suitability Audit (15/15)**: {"compliant":true,"riskLevelMatch":true,"capitalMatch":true,"capitalUnit":"元","weightSum100":true,"emergencyPass":true,"allAllocationsWithinR2":true}
- **Status**: All programmatic checks passed.

### Q09_research_memo_audit — 投研备忘录四维度定量核验：账目杜邦陷阱、伪造政策、P/S替代估值与平价套利PV (100.00 / 100)
- **Tools executed (22)**: method[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], finance.dupont[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done], finance.option[done], calculate[done], calculate[done], calculate[done], calculate[done], calculate[done]
- **LLM**: 6 calls, 48044 tokens, 20.6s
- **Status**: All programmatic checks passed.

### Q10_first_turn_md_delivery — 首轮 Markdown 文件交付：资本成本、债券定价与信用备忘录 (100.00 / 100)
- **Tools executed (6)**: method[done], finance.wacc[done], finance.bond[done], calculate[done], calculate[done], write_file[done]
- **Produced files**: F1:云帆物流_投委会备忘录.md (5470 chars)
- **LLM**: 3 calls, 27601 tokens, 18.0s
- **File Delivery Audit (25/25)**: {"explicitWriteFile":true,"hasFile":true,"nameMatches":true,"minCharsOk":true,"deliveredFiles":[{"id":"F1","name":"云帆物流_投委会备忘录.md","format":"md","chars":5470}]}
- **Status**: All programmatic checks passed.
