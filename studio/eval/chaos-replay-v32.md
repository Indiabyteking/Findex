# Findex Harness v3.2 Offline Chaos & Replay Verification Report (Wave 9D)

- **Generated**: 2026-12-13T02:48:36.279Z
- **API Cost**: `0` live LLM calls (100% deterministic offline replay)
- **Suites Passed**: **5 / 5**
- **Assertions Passed**: **30 / 30**
- **Total Runtime**: 5.04s

## Summary Table

| Replay | Scope | Status | Checks | Runtime |
|---|---|---|---:|---:|
| R1 | FE1 Chaos: [E2] Multi-Column + Anti-Schema-Poisoning + Circuit Breaker | PASS | 7/7 | 0.14s |
| R2 | CF1 Chaos: 256-Expr calculate + DCF/MA/Credit Ergonomics + 3-Strike + HTTP 402 | PASS | 7/7 | 0.03s |
| R3 | BOSS1 Real 3-.dta Pipeline (incl. Unbalanced Bacon) + BOSS2 Numeric timeCol | PASS | 7/7 | 4.75s |
| R4 | BOSS5 Stage A+B Critic Intercept & Patch + BOSS6 2-Turn Surgical Revision | PASS | 5/5 | 0.02s |
| R5 | Zero False Positives on 10 Real Live Deliverables + 100% 1212 Defect Detection | PASS | 4/4 | 0.09s |

## R1 — FE1 Chaos: [E2] Multi-Column + Anti-Schema-Poisoning + Circuit Breaker (PASS)

- [x] **R1A_loaded_real_R2_FE1**: chars=6867
- [x] **R1A_zero_false_E2_on_real_FE1**: E2_errors=0 (was 49 in v3.1!), total_errors=0
- [x] **R1A_genuine_coef_fabrication_still_caught**: caught=1 ([E2] 第 62 行回归表核心变量「mkt_rf」列 系数（月） 系数 0.5432100 与 FactLedger 工具实算结果不符！)
- [x] **R1B_zero_schema_poisoning_keys**: poisonedArgsDetected=false, totalTurns=8
- [x] **R1B_3strike_pivot_directive_injected**: pivotDetectedAtTurn=6
- [x] **R1B_clean_recovery_after_pivot**: tools=8, errCount=3
- [x] **R1C_hard_circuit_breaker_stops_runaway_loop**: stubbornAttempts=7, patchErrors=6, err=none (clean exit)

## R2 — CF1 Chaos: 256-Expr calculate + DCF/MA/Credit Ergonomics + 3-Strike + HTTP 402 (PASS)

- [x] **R2A_calculate_256_batch_1shot**: count=256, last=512.5, latency=1ms
- [x] **R2A_agent_80expr_and_obj_dcf_1shot**: calls=method:done, calculate:done, finance:done
- [x] **R2B_dcf_object_array_parity**: flatPPS=25.214, objPPS=25.214
- [x] **R2B_ma_totalConsideration_alias**: baseEPS=3.0965, aliasEPS=3.0965
- [x] **R2B_credit_nested_altman_merton**: Z''-EM=6.3497, MertonDD_P=1.5414, DD_RN=1.4164, PD_RN=7.832%
- [x] **R2C_calculate_3strike_breaker_and_recovery**: breakerSeen=true, doneCalls=1
- [x] **R2D_http_402_fail_fast_zero_retries**: fetchAttempts=1, status=402, msg="API 账户余额不足 (HTTP 402)，请检查模型服务商账单或切换模型后重试（Insufficient Balance）"

## R3 — BOSS1 Real 3-.dta Pipeline (incl. Unbalanced Bacon) + BOSS2 Numeric timeCol (PASS)

- [x] **R3A_real_3dta_exact_sample_funnel**: 66892=66892, matched=60712, cleaned=18793, regN=18777
- [x] **R3A_unbalanced_real_panel_bacon_auto_subwindow**: window=[2015,2018], units=98, periods=4, obs=392, gap=1.22e-15
- [x] **R3A_csdid_sunab_oster_all_done**: csdid=done, sunab=done, oster=done
- [x] **R3A_reg_table_auto_FE_and_booktabs_latex**: hasYesNo=true, hasBooktabs=true
- [x] **R3A_dual_md_docx_and_12engine_audit_PASS**: md=1204c, docx=1204c, auditPass=true, errors=0
- [x] **R3B_numeric_timeCol_garch_chronological_parity**: dayPers=0.979209, datePers=0.979209, diff=0.00e+0
- [x] **R3B_numeric_timeCol_cointegration_and_spurious_trap**: trueTau(day=-6.146, date=-6.146, coint=true) | spurTau(day=-1.937, date=-1.937, coint=false)

## R4 — BOSS5 Stage A+B Critic Intercept & Patch + BOSS6 2-Turn Surgical Revision (PASS)

- [x] **R4A_stageA_deterministic_audit_intercepted_poisoned_draft**: stageAIntercepted=true, feedbackSample="observation write_file {"file":"F1","name":"BOSS5_gauntlet.md","format":"md","mode":"creat"
- [x] **R4A_stageB_critic_intercepted_subtle_trap**: stageBIntercepted=true, criticCalls=1
- [x] **R4A_final_patched_doc_passes_12engine_audit**: auditPass=true, errors=0, checks=14
- [x] **R4B_boss6_F1_reused_zero_F2_and_zero_dup_headings**: filesCount=1 (F1), dupHeadings=0
- [x] **R4B_boss6_updated_wacc_preserved_sections_and_audit_PASS**: t1PPS=21.622 -> t2PPS=18.185, auditPass=true, errors=0

## R5 — Zero False Positives on 10 Real Live Deliverables + 100% 1212 Defect Detection (PASS)

- [x] **R5A_loaded_10_real_saved_live_deliverables**: count=10 (ArenaR2:AR1, ArenaR2:AR2, ArenaR2:AR3, ArenaR2:FE1, ArenaR2:FE2, ArenaR2:CF2, ArenaR2:CF3, BossR1:BOSS1, BossR1:BOSS2, BossR1:BOSS3)
- [x] **R5A_zero_false_positives_across_all_10_real_live_deliverables**: ArenaR2:AR1=0err | ArenaR2:AR2=0err | ArenaR2:AR3=0err | ArenaR2:FE1=0err | ArenaR2:FE2=0err | ArenaR2:CF2=0err | ArenaR2:CF3=0err | BossR1:BOSS1=0err | BossR1:BOSS2=0err | BossR1:BOSS3=0err
- [x] **R5B_real_1212_reference_answer_catches_all_5_historical_defect_classes**: refChars=32161, checksRun=14, refErrors=12, caughtRefRules=[table_crossfoot,weighted_return_check,draft_bleed,internal_consistency,compliance_redline], missing=[]
- [x] **R5B_poisoned_1212_catches_all_critical_harness_engines**: totalPoisonErrors=4, caughtRules=[table_crossfoot,draft_bleed,compliance_redline,econometric_rigor], missing=[]
