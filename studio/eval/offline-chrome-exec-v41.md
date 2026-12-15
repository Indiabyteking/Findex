# Findex Wave 16 — Offline Chromium `file://` Execution Proof (Harness v4.1)

- **Generated**: 2026-12-13T02:48:40.332Z
- **Target Origin**: `file:///C:/WORK/Findex/Findex.html` (ZERO Node server, ZERO internet)
- **Phases Passed**: **5 / 5**
- **In-Browser Assertions Passed**: **48 / 48**
- **LingeringTestChrome**: `0`
- **Total Runtime**: 2.03s

## Summary Table

| Phase | Scope | Status | Checks | Runtime |
|---|---|---|---:|---:|
| P1 | All 13+ Institutional Corporate Finance Engines Inside Offline Chromium | PASS | 15/15 | 0.06s |
| P2 | All 15 Crown-Jewel Econometrics & Quant Engines Inside Offline Chromium | PASS | 15/15 | 0.31s |
| P3 | All 8 Live-Formula Wall Street .xlsx Workbooks Inside Offline Chromium | PASS | 8/8 | 0.01s |
| P4 | All 6 Academic & Deal-Room Export Formats Inside Offline Chromium | PASS | 6/6 | 0.01s |
| P5 | Bit-for-Bit Cross-Runtime Determinism (Chromium file:// === Node.js) & Zero Errors | PASS | 4/4 | 0.02s |

## P1 — All 13+ Institutional Corporate Finance Engines Inside Offline Chromium (PASS)

- [x] **P1_pure_browser_file_origin_no_node_globals**: protocol=file:, Buffer=false, require=false, process=false
- [x] **P1_chrome_threeStatement**: {"ok":true,"gap":0,"ms":10.8}
- [x] **P1_chrome_capitalStructure**: {"ok":true,"targetWacc":0.0852614,"ms":0.2}
- [x] **P1_chrome_capitalBudgeting**: {"ok":true,"mirr":0.089428,"irrs":[10,20],"ms":1.2}
- [x] **P1_chrome_realOptions**: {"ok":true,"realOptVal":16.1589,"expandedNpv":16.1589,"ms":1.3}
- [x] **P1_chrome_forensic**: {"ok":true,"mScore":-0.33853,"ms":0.7}
- [x] **P1_chrome_snowball**: {"ok":true,"fairPrice":98.6351,"cvar95Pct":35.32,"ms":38.1}
- [x] **P1_chrome_comps**: {"ok":true,"med":13.22,"ms":0.7}
- [x] **P1_chrome_convertible**: {"ok":true,"fv":1062.71,"diluted":59.0588,"ms":1.8}
- [x] **P1_chrome_debtSizing**: {"ok":true,"cap":900,"ms":0.1}
- [x] **P1_chrome_footballField**: {"ok":true,"overlap":{"low":48,"high":58,"mid":53,"spread":10,"minMethodCount":3,"maxMethodCount":4,"majorityThreshold":3,"totalMethods":4,"coveredMethods":["DCF","Comps","LBO","Precedent"]},"ms":0.4}
- [x] **P1_chrome_sotp**: {"ok":true,"pps":27.2,"ms":0.2}
- [x] **P1_chrome_eva**: {"ok":true,"eva":96,"dupontErr":2.7755575615628914e-17,"ms":0.1}
- [x] **P1_chrome_workingCapital**: {"ok":true,"ccc":85.931,"runway":35.2,"ms":0.2}
- [x] **P1_chrome_lboMaDcf**: {"ok":true,"dcfPps":23.071,"lboIrr":27.39,"maGoodwill":750}

## P2 — All 15 Crown-Jewel Econometrics & Quant Engines Inside Offline Chromium (PASS)

- [x] **P2_chrome_twfe**: {"ok":true,"coef":1.4981426668371558,"ms":5.5}
- [x] **P2_chrome_csdid**: {"ok":true,"att":1.6516124633511906,"ms":6.4}
- [x] **P2_chrome_rdd**: {"ok":true,"tau":3.0733463299966974,"ms":9.4}
- [x] **P2_chrome_synth**: {"ok":true,"att":3.9977031751255834,"ms":8.2}
- [x] **P2_chrome_glmLogitPpml**: {"ok":true,"auc":0.8266414784556725,"ms":10.5}
- [x] **P2_chrome_systemGMM**: {"ok":true,"gamma":0.68375375049598,"ar2P":0.8969158783739539,"hansenP":0.35164190087494684,"ms":5.3}
- [x] **P2_chrome_varIrfFevd**: {"ok":true,"maxEig":0.5388295223135515,"ms":11.7}
- [x] **P2_chrome_quantile**: {"ok":true,"slopes":[1.109,2.049,2.903],"ms":62.1}
- [x] **P2_chrome_coxPH**: {"ok":true,"hr":2.202571732033645,"cIndex":0.7012989298789073,"ms":6.9}
- [x] **P2_chrome_randomizationInference**: {"ok":true,"riP":0.0033222591362126247,"obsCoef":1.4981426668371558,"ms":8.8}
- [x] **P2_chrome_powerMDE**: {"ok":true,"deff":1.9500000000000002,"power":0.7999744291611336,"ms":0.4}
- [x] **P2_chrome_portfolioOpt**: {"ok":true,"rpDiff":3.3306690738754696e-16,"ms":71.6}
- [x] **P2_chrome_blackLitterman**: {"ok":true,"shift0":0.13965521733784098,"ms":75}
- [x] **P2_chrome_yieldCurve**: {"ok":true,"zSpreadBp":23.055773121263314,"nsRmseBp":1.7038277656249587,"ms":2.6}
- [x] **P2_chrome_factorAttribution**: {"ok":true,"brinsonErr":0,"alphaAnn":0.047580575252238695,"ms":1.1}

## P3 — All 8 Live-Formula Wall Street .xlsx Workbooks Inside Offline Chromium (PASS)

- [x] **P3_chrome_xlsx_threeStatement**: {"ok":true,"sheets":["Income_Statement","Balance_Sheet","Cash_Flow"],"bytes":21083,"pkZip":true,"parsedCols":4,"parsedRows":15,"ms":4.2}
- [x] **P3_chrome_xlsx_dcf**: {"ok":true,"sheets":["DCF_Valuation","Sensitivity"],"bytes":12670,"pkZip":true,"parsedCols":4,"parsedRows":19,"ms":0.8}
- [x] **P3_chrome_xlsx_capitalBudgeting**: {"ok":true,"sheets":["Capital_Budgeting","Comparison"],"bytes":13422,"pkZip":true,"parsedCols":6,"parsedRows":16,"ms":0.5}
- [x] **P3_chrome_xlsx_lbo**: {"ok":true,"sheets":["Sources_Uses_Returns","Debt_Waterfall"],"bytes":15940,"pkZip":true,"parsedCols":3,"parsedRows":14,"ms":0.5}
- [x] **P3_chrome_xlsx_ma**: {"ok":true,"sheets":["Deal_Assumptions_EPS","PPA_Goodwill_Schedule"],"bytes":15085,"pkZip":true,"parsedCols":3,"parsedRows":14,"ms":0.3}
- [x] **P3_chrome_xlsx_footballField**: {"ok":true,"sheets":["Football_Field"],"bytes":9841,"pkZip":true,"parsedCols":6,"parsedRows":7,"ms":0.4}
- [x] **P3_chrome_xlsx_comps**: {"ok":true,"sheets":["Trading_Comps","Implied_Valuation"],"bytes":22205,"pkZip":true,"parsedCols":14,"parsedRows":9,"ms":0.9}
- [x] **P3_chrome_xlsx_sotp**: {"ok":true,"sheets":["SOTP_Valuation","Bridge_Sensitivity"],"bytes":18040,"pkZip":true,"parsedCols":7,"parsedRows":14,"ms":0.7}

## P4 — All 6 Academic & Deal-Room Export Formats Inside Offline Chromium (PASS)

- [x] **P4_chrome_export_tex**: {"ok":true,"chars":861}
- [x] **P4_chrome_export_docx**: {"ok":true,"bytes":9511}
- [x] **P4_chrome_export_stataDo**: {"ok":true,"chars":1749}
- [x] **P4_chrome_export_rScript**: {"ok":true,"chars":1680}
- [x] **P4_chrome_export_pythonScript**: {"ok":true,"chars":1595}
- [x] **P4_chrome_export_auditMarkdown**: {"ok":true,"fp":"31bf6c23b3f64ac5","chars":1568}

## P5 — Bit-for-Bit Cross-Runtime Determinism (Chromium file:// === Node.js) & Zero Errors (PASS)

- [x] **P5_bit_for_bit_certificate_fingerprint_match**: chromiumFP=b6c400af560b6fd6 === nodeFP=b6c400af560b6fd6
- [x] **P5_identical_22skills_routing_and_14engine_audit**: skills=24, engines=14, VAR=["econ-var-quantile-cox"] vs VaR=["fixed-income-derivatives"]
- [x] **P5_zero_browser_console_and_page_errors**: consoleErr=0, pageEx=0, logErr=0
- [x] **P5_zero_lingering_test_chrome**: LingeringTestChrome=0
