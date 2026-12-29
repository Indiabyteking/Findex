import json
q86={'raw_mean_sd_corr':0.9929600463338534,'log_trend_slope':0.011930463909193445,'overdiff_var_ratio':1.9950841352190403,'overdiff_rho1':-0.49786253844203127,'overdiff_rho2':0.016115034376081725}
json.dump(q86,open('_metrics_09b.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
# Q087 saved already
q88={'ma1_resid_lb_q':111.614017,'ma1_resid_lb_p':2.52084774e-19,'ar1_phi':0.73225104,'ar1_bic':495.93379760359903,'ar1_insample_rmse':0.6306690824715301,'ar1_oos_rmse':0.8071814055375834,'over_bic':511.4824785354533,'over_insample_rmse':0.6224334515860557}
json.dump(q88,open('_metrics_09d.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
q89={'companion_max_eig':0.88291728,'resid_contemp_corr':-0.72676032,'fevd_order_a_h2_pct':67.38193132077586,'fevd_order_b_h2_pct':5.327737437055944,'fevd_swing_pp':62.05419388371992,'granger_f_stress_to_ind':23.287}
json.dump(q89,open('_metrics_09e.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
q90={'joh_lambda1':0.35781379,'trace_stat_r0':117.35128178,'max_eig_r0':105.40472042,'trace_stat_r1':11.94656136,'coint_rank':1}
json.dump(q90,open('_metrics_09f.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(q86,q88,q89,q90)
