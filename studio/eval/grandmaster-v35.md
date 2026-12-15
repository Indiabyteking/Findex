# Findex Wave 11 Grandmaster E2E Stress QA Report (Harness v3.5)

- **Generated**: 2026-12-13T02:48:36.334Z
- **Paid LLM API Cost**: `0` (100% deterministic mock LLM + free public data/literature APIs)
- **Suites Passed**: **3 / 3**
- **Assertions Passed**: **16 / 16**
- **Total Runtime**: 14.96s

## Summary Table

| Suite | Scope | Status | Checks | Runtime |
|---|---|---|---:|---:|
| S1 | Grandmaster Macro/Survival Econometrics + Overleaf .tex + 13-Engine Audit | PASS | 7/7 | 0.33s |
| S2 | Wall Street Football Field + M&A PPA/3Y + Live-Formula lbo/ma/footballField .xlsx | PASS | 7/7 | 0.03s |
| S3 | Full Regression Re-Run Across Prior QA Suites on Harness v3.5 | PASS | 2/2 | 14.60s |

## S1 — Grandmaster Macro/Survival Econometrics + Overleaf .tex + 13-Engine Audit (PASS)

- [x] **S1_skill_econ_var_quantile_cox_loaded_and_workflowPhase_active**: skills=["econ-var-quantile-cox","econ-asset-pricing"], phaseCheckpointsSeen=7/8
- [x] **S1_var_stable_irf_fevd_granger_and_unstable_unitroot_detection**: stableEig=0.5509, fevdSums=100.00/100.00, irf1=0.0124 CI95=[-0.072,0.093], grangerP=2.91e-11 | unstableEig=1.0668(stable=false)
- [x] **S1_quantile_multi_tau_increasing_slopes_no_crossing**: slopes(0.1/0.5/0.9)=[1.0010, 2.0643, 3.1662], crossingWarning=false
- [x] **S1_cox_ph_breslow_hr_exp_beta_and_cindex**: b1=0.7537, HR=2.1248 (exp=2.1248), cIndex=0.7255
- [x] **S1_overleaf_tex_export_compilable_booktabs_clean_stars**: texChars=2214, packages=true, booktabs=true, cleanStars=true
- [x] **S1_harness_v35_13engine_audit_PASS_and_factledger_v34**: passed=true, errors=0, engines=14, persona=academic_referee, ledgerEmp=3
- [x] **S1_engine13_advanced_model_invariants_catches_A1_A2_A3_traps**: advErrors=3 (A1_VAR=true, A2_CoxHR=true, A3_FFRange=true)

## S2 — Wall Street Football Field + M&A PPA/3Y + Live-Formula lbo/ma/footballField .xlsx (PASS)

- [x] **S2_skill_ib_football_field_excel_loaded**: skills=["corpfin-ma-lbo","ib-football-field-excel"]
- [x] **S2_footballField_coreOverlap_and_forest_chartSpec**: coreOverlap=[48, 58], chartType=forest, medianMid=54
- [x] **S2_ma_upgraded_ppa_goodwill_contribution_and_3y_phasein**: goodwill=750, DTL=150, flag=favors_acquirer, scheduleYears=3
- [x] **S2_xlsx_lbo_live_formulas_and_roundtrip**: formulas=37, expectedRx=true, styles/frozen/calcPr=true, parsedRows=14
- [x] **S2_xlsx_ma_ppa_live_formulas_and_roundtrip**: formulas=8, expectedRx=true, styles/frozen/calcPr=true, parsedRows=14
- [x] **S2_xlsx_footballField_live_formulas_and_roundtrip**: formulas=17, expectedRx=true, styles/frozen/calcPr=true, parsedRows=7
- [x] **S2_harness_v35_13engine_audit_PASS_and_ib_md_persona**: passed=true, errors=0, engines=14, persona=ib_md, computations=3

## S3 — Full Regression Re-Run Across Prior QA Suites on Harness v3.5 (PASS)

- [x] **S3_v33_full_spectrum_4of4_suites_19of19_checks_PASS_on_v35**: suites=4/4, checks=19/19
- [x] **S3_v32_chaos_replay_5of5_suites_30of30_checks_PASS_on_v35**: suites=5/5, checks=30/30
