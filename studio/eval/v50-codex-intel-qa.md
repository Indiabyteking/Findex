# Findex v5.0 Codex Runtime & Live Financial Intelligence QA Report

- **Generated**: 2026-12-13T02:48:40.900Z
- **Paid LLM API Cost**: `0` (100% deterministic mock LLM + free zero-key public financial/web endpoints + offline Chromium)
- **v5.0 Suites Passed**: **3 / 3**
- **v5.0 Assertions Passed**: **16 / 16**
- **Process Hygiene**: `LingeringFindexServers=0`, `LingeringTestChrome=0`
- **Total Runtime**: 40.78s

## Summary Table

| Suite | Scope | Status | Checks | Runtime |
|---|---|---|---:|---:|
| S1 | Real Zero-Key Live Financial Intelligence E2E + Parallel ToolRouter + Sandbox + apply_patch | PASS | 5/5 | 8.81s |
| S2 | Codex Runtime (Prefix/RwLock/$out_N/Compact/Steering/Effort/Usage) + Sandbox & SSRF Security | PASS | 8/8 | 0.64s |
| S3 | All Prior Zero-Cost Suites Regression + Offline Chromium file:// FinSandbox browser_worker Proof | PASS | 3/3 | 30.78s |

## S1 — Real Zero-Key Live Financial Intelligence E2E + Parallel ToolRouter + Sandbox + apply_patch (PASS)

- [x] **S1_ephemeral_server_v50_live_endpoints_ok**: status=200, usTenors=14, cnTenors=8, cons600519_ok=true
- [x] **S1_wave1_parallel_toolrouter_and_live_data_arrived**: maxWave=6, plans=1, web=4, news=6, cnFilings=4, usCurve=14, papers=4
- [x] **S1_wave2_research_fanout_fetch_url_table_and_sec_filings**: fanoutUnique=14, rawHandle=$out_4, fetchTables=[{"id":"T1","name":"Table 1","rows":18,"columns":4},{"id":"T2","name":"Table 2","rows":7,"columns":2},{"id":"T3","name":"Table 3","rows":5,"columns":2}], secOk=true
- [x] **S1_wave3_live_yield_curve_bootstrap_and_run_script_sandbox**: zSpread=-11.69bp, spreadBp=-336.27, emittedTables=[{"id":"T4","name":"US10Y_Bond_Stress","rows":5,"columns":3}], emittedFacts=2
- [x] **S1_wave4_apply_patch_and_14engine_audit_PASS_zero_url_fp**: passed=true, errors=0, engines=14, verifiedUrls=43, certFP=4b23c77359265f54

## S2 — Codex Runtime (Prefix/RwLock/$out_N/Compact/Steering/Effort/Usage) + Sandbox & SSRF Security (PASS)

- [x] **S2A_10turn_byte_identical_prefix_stability_gt85pct_kv_cache**: turns=10, uniquePrefixHashes=1(98e4d8a538cd25cd), unbrokenTurns=9/9, simKvHitRate=89.4%
- [x] **S2B_toolrouter_rwlock_parallel_speedup_and_write_serialization**: wave1Ms=75ms vs 280ms seq (speedup=3.73x), strictSerialWrites=true
- [x] **S2C_virtual_output_store_eviction_and_excerpt_recovery**: evictedChars=1739 (from >25KB), pointer+head+tail=true, middleRecovered=true
- [x] **S2D_epoch_compaction_zero_llm_preserves_state_and_new_stable_prefix**: compactions=1, beforeTok=35307, afterTok=10548, saved=24759, preservedState=true, postStableTurns=4(unique=1)
- [x] **S2E_midrun_pollSteering_boundary_A_and_B_non_destructive**: sawA=true, sawB=true, applied=2, prefixUnbroken=true
- [x] **S2F_effort_tiers_and_3provider_cache_normalization**: effortMaxTurns=10/28/56, DS=88%, OAI=90%(reas=300), ANT=85%(tot=10000)
- [x] **S2G_sandbox_security_all_escapes_blocked_and_infinite_loop_killed**: escapesBlocked=6/6, infiniteLoopKilled=true (311ms)
- [x] **S2H_ssrf_guard_blocks_11of11_private_loopback_metadata_hex_ipv6**: blocked=11/11

## S3 — All Prior Zero-Cost Suites Regression + Offline Chromium file:// FinSandbox browser_worker Proof (PASS)

- [x] **S3A_all_5_prior_qa_generations_18of18_suites_99of99_checks_PASS_on_v50**: v4.1=3/3(14/14) -> v4.0(20/20) -> v3.5(16/16) -> v3.3(19/19) -> v3.2(30/30) [Total Prior: 18/18 suites, 99/99 checks PASS]
- [x] **S3B_offline_chromium_file_FinSandbox_browser_worker_custom_and_security**: hasFinSandbox=true, runtime=browser_worker, skills=24, npv10=189.4816, irr=18.01%, fetchBlocked=FETCH_UNDEFINED, loopKilled=true(352.8ms), consoleErr=0, pageEx=0
- [x] **S3B_offline_chromium_48of48_engines_PASS_on_v50_Findex_html**: phases=5/5, checks=48/48
