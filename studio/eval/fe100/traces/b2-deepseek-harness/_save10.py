import json
q91={'sys_vol_pct':0.9,'capm_r2_pct':25.0,'vol3_pct':1.5588457268,'leaked_sys_var':0.36,'vol2_pct':1.6703293088}
q93={'capm_excess_pct':6.6,'merton_ivol_prem_pct':2.55,'merton_total_excess_pct':9.15,'ang_annualized_spread_pct':-12.72}
q94={'arch_lm_stat':27.0,'arch_inf_lag4_w':0.05103,'garch_persistence':0.97,'uncond_ann_vol_pct':28.9827534924,'vol_half_life_days':6.5788134790,'var_forecast_h15':0.000899124774,'ann_vol_forecast_h15_pct':47.6003616580}
q95={'gjr_true_persistence':0.97,'gjr_uncond_var':2.0,'gjr_nic_pos2':1.1,'gjr_nic_neg2':1.74,'gjr_nic_ratio':1.5818181818,'egarch_nic_ratio':1.6160744022}
q98={'raw_t5_var':5/3,'std_t5_scale':0.7745966692,'std_t5_q99':2.6064635702,'var99_uplift_over_norm_pct':12.0410003246,'kurtosis_t5':9.0,'qml_var_inflation':4.0,'qml_se_inflation':2.0}
q100={'emp_breach_rate':0.032,'kupiec_lr_pof':7.7335507245,'kupiec_p_val':0.0054204052,'cond_prob_pi11':0.8,'christoffersen_lr_ind':47.2036681929}
for name,obj in [('91',q91),('93',q93),('94',q94),('95',q95),('98',q98),('100',q100)]: json.dump(obj,open(f'_metrics_10{name}.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(q91,q93,q94,q95,q98,q100)
