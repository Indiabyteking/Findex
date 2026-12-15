# Findex Wave 13 Red-Team Torture & Real 30MB+ Stata .dta Benchmark Report (Harness v4.0)

- **Generated**: 2026-12-13T02:48:36.345Z
- **Paid LLM API Cost**: `0` (100% deterministic mock LLM + real 30MB+ Stata .dta + free public APIs)
- **Suites Passed**: **3 / 3**
- **Assertions Passed**: **20 / 20**
- **Total Runtime**: 19.08s

## Summary Table

| Suite | Scope | Status | Checks | Runtime |
|---|---|---|---:|---:|
| S1 | Real 30MB+ Stata .dta Dynamic GMM + Verified .do/.R/.py Replication + Cert v4.0 | PASS | 5/5 | 3.70s |
| S2 | Wall Street Deal Room Full Chain + 7th Live-Formula Comps Excel (.xlsx) | PASS | 5/5 | 0.12s |
| S3 | Red-Team Engine 14 G1–G4 + Self-Healing Patch + 6 Edge Cases + 0 FP + Full Regression | PASS | 10/10 | 15.26s |

## S1 — Real 30MB+ Stata .dta Dynamic GMM + Verified .do/.R/.py Replication + Cert v4.0 (PASS)

- [x] **S1_loaded_real_30mb_issue120701_panel**: 66892=66892, matched=60712, cleaned=18793
- [x] **S1_real_dta_system_gmm_finite_diagnostics**: nObs=3566, groups=1737, instr=9, gamma=-0.0503, AR1p=1.28e-21, AR2p=0.8963, HansenP=0.0059
- [x] **S1_verified_do_R_py_replication_scripts_generated**: do=1595c(xtabond2+reghdfe), R=1491c(pgmm+feols), py=1407c(assert), reg_table_all=true
- [x] **S1_onBlueprint_fired_with_14_engines**: domain=empirical_academic, persona=academic_referee, phases=4, auditEngines=14
- [x] **S1_14engine_audit_PASS_and_deterministic_certificate_v40**: passed=true, engines=14, certVer=4.0, certFP=2cccd0f23ddfba7c, reproFP=31a1f2b4c3a86f57==31a1f2b4c3a86f57

## S2 — Wall Street Deal Room Full Chain + 7th Live-Formula Comps Excel (.xlsx) (PASS)

- [x] **S2_comps_piped_to_footballField_and_regression_multiples**: evEbitdaMed=13.22x, ffMethods=4, overlap=[undefined,undefined]
- [x] **S2_convertible_lattice_tsm_and_debtSizing_binding**: convFV=1062.71, floor=847.199, dilutedSh=59.0588, debtCap=900(maxTotalLeverage)
- [x] **S2_black_litterman_and_yield_curve_zspread**: blSum=1.000000, shiftUS=0.1783, zSpread=23.06bp, nsRMSE=1.70bp
- [x] **S2_wallstreet_comps_xlsx_ooxml_live_formulas_and_roundtrip**: formulas=112, AVG=true, MED=true, Trading_Comps!=true, meta=true, parsedRows=9
- [x] **S2_14engine_audit_PASS_and_ib_persona**: passed=true, errors=0, engines=14, persona=composite, certFP=7e570687081150f6

## S3 — Red-Team Engine 14 G1–G4 + Self-Healing Patch + 6 Edge Cases + 0 FP + Full Regression (PASS)

- [x] **S3A_engine14_catches_all_4_traps_G1_G2_G3_G4**: e14Errors=5 (G1=true, G2=true, G3=true, G4=true)
- [x] **S3B_stageA_self_healing_repair_prompt_and_1turn_patch_to_14of14_PASS**: repairPromptSeen=true, patched=true, finalPass=true, engines=14, sample="【Harness 自动化财务审计与独立质检拦截：共发现 1 处须修补的实质性瑕疵】 一、程序化硬核审计（确定性代码校验 · 行级精准修补清单）： 1. [L4 | fixed_in"
- [x] **S3C_edge1_comps_all_negative_ebitda_graceful_no_NaN**: evEbitdaCount=0, excluded=6, evRevMed=3.667
- [x] **S3C_edge2_convertible_deep_ITM_and_OTM_no_arb_floor**: ITM(fv=4079.65 >= max(825.923,4000)) | OTM(fv=825.968 >= max(825.923,100))
- [x] **S3C_edge3_debtSizing_existing_debt_breach_negative_headroom**: breach=true, cap=900, headroom=-300
- [x] **S3C_edge4_inverted_yield_curve_exact_par_repricing**: spot0.5y=5.339% > spot10y=3.846%, maxRepriceErr=1.56e-13
- [x] **S3C_edge5_portfolioOpt_maxWeight_040_and_simplex_sum**: checked=11 portfolios, maxSharpeMaxW=0.4000, minVarMaxW=0.4000
- [x] **S3C_edge6_detectRequestedFile_strips_uploaded_py_enforces_do**: enforcesDo=true, blueprintDeliverables=["replicate.do"]
- [x] **S3D_zero_false_positives_on_10_real_live_deliverables_14_engines**: docs=10, engines=14, fpCount=0
- [x] **S3E_prior_v35_grandmaster_plus_v33_and_v32_100pct_PASS_on_v40**: v3.5=3/3(16/16) [includes v3.3 4/4(19/19) & v3.2 5/5(30/30)]
