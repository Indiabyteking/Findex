# Findex Wave 10 Full-Spectrum Zero-Cost E2E QA Report (Harness v3.3)

- **Generated**: 2026-12-13T02:48:31.093Z
- **Paid LLM API Cost**: `0` (100% deterministic mock LLM + free public data/literature APIs)
- **Suites Passed**: **4 / 4**
- **Assertions Passed**: **19 / 19**
- **Total Runtime**: 9.23s

## Summary Table

| Suite | Scope | Status | Checks | Runtime |
|---|---|---|---:|---:|
| S1 | Crown-Jewel Econometrics Pipeline (RDD/Synth/GLM + Harness v3.3) | PASS | 7/7 | 0.16s |
| S2 | Quant Monte Carlo (4 Modes) + Live-Formula IB Excel (.xlsx) OOXML Pipeline | PASS | 7/7 | 0.09s |
| S3 | Live Zero-Key Global Data & Literature + FactLedger v3.3 Reconciliation | PASS | 4/4 | 3.65s |
| S4 | Full Chaos Replay Regression Re-Run (5/5 Suites, 30/30 Checks) | PASS | 1/1 | 5.33s |

## S1 — Crown-Jewel Econometrics Pipeline (RDD/Synth/GLM + Harness v3.3) (PASS)

- [x] **S1_skill_econ_rdd_synth_loaded**: skills=["econ-rdd-synth","econ-manuscript-tables"]
- [x] **S1_rdd_sharp_recovery_bandwidth_and_mccrary**: sharpTau=2.9939, bwCount=5, cleanMcCraryP=0.3227, bunchedMcCraryP=6.97e-9
- [x] **S1_rdd_fuzzy_wald_2sls_recovery**: fuzzyTau=2.8737, firstStageJump=0.7880, F=100.99
- [x] **S1_synth_control_simplex_att_and_placebo**: att=3.7442, wSum=1.000000, mspeRatio=51.56, placeboRank=1/13 (p=0.0769)
- [x] **S1_glm_logit_probit_ppml_ame_and_rocauc**: logit(b1=1.5569, AME=0.2487, AUC=0.8479, R2=0.3003) | probit(b1=0.8976, AUC=0.8479) | ppml(b1=0.8095)
- [x] **S1_reg_table_glm_pseudoR2_rocAuc_and_booktabs**: hasPseudoR2=true, hasRocAuc=true, hasBooktabs=true
- [x] **S1_harness_v33_dossier_telemetry_and_audit_PASS**: passed=true, errors=0, engines=14, persona=academic_referee, ledgerEmp=6

## S2 — Quant Monte Carlo (4 Modes) + Live-Formula IB Excel (.xlsx) OOXML Pipeline (PASS)

- [x] **S2_skill_quant_montecarlo_excel_loaded**: skills=["quant-montecarlo-excel","corpfin-dcf-comps"]
- [x] **S2_montecarlo_option_converges_to_bs_within_2_5_SE**: MC=9.4431, BS=9.4134, SE=0.1566, |MC-BS|/SE=0.19
- [x] **S2_montecarlo_snowball_prob_sum_100_and_cvar95**: fairPrice=98.6351, probSum=100%, CVaR95=35.32%
- [x] **S2_montecarlo_dcf_and_portfolio_distributions**: dcfPPS(p10=22.3918, med=29.0066, p90=38.9868) | port(VaR95=149254, CVaR95=208708, bins=10)
- [x] **S2_xlsx_ooxml_live_formulas_styles_frozen_pane_calcPr**: IncomeLink=true, SUM=true, IRR/NPV/PMT=true, numFmt+IBColors=true, frozenPane=true, fullCalcOnLoad=true
- [x] **S2_xlsx_parseXLSX_round_trip**: 3StmtRows=15, DcfCbRows=19
- [x] **S2_harness_v33_audit_and_ledgerStats_PASS**: passed=true, errors=0, engines=14, computations=8

## S3 — Live Zero-Key Global Data & Literature + FactLedger v3.3 Reconciliation (PASS)

- [x] **S3_live_papers_verified_doi_and_citation_count**: doi=10.1093/rfs/hhn053, citedBy=9966, sources=["Crossref"]
- [x] **S3_live_financials_300750_dual_periods_2026Q3_and_2025FY**: has2026Q3=true, has2025Annual=true, periods=["2026-09-30","2026-06-30","2026-03-31","2025-12-31","2025-09-30","2025-06-30"]
- [x] **S3_live_quote_and_market_intel_300750**: price=206.34, PE-TTM=11.1, mcapYi=9547.87, PE3Y_pct=0.9%
- [x] **S3_factledger_v33_stats_and_12engine_reconciliation_PASS**: auditPass=true, errors=0, stats={"quotes":1,"intel":1,"financials":1,"macro":0,"filings":0,"consensus":0,"yieldCurves":0,"scriptRuns":0,"fanouts":0,"computations":0,"empiricalModels":0,"panels":0,"papers":3,"verifiedUrls":10,"verifiedDois":3}

## S4 — Full Chaos Replay Regression Re-Run (5/5 Suites, 30/30 Checks) (PASS)

- [x] **S4_chaos_replay_v32_5of5_suites_30of30_checks_PASS_on_v33**: suites=5/5, checks=30/30
