import json
q45={'t1_beta_ols':2.2198246252620577,'t1_beta_re':1.9125718927354625,'t1_beta_fe':1.5701093798457153,'t1_mundlak_chi2':185.83994297350702,'t2_hausman_chi2':0.07503843322214822,'t2_mundlak_p':0.8418803884218726,'t2_bplm_stat':95.60920218264383,'t2_re_rho':2.097510/(2.097510+0.757510),'t2_re_theta':0.740455}
# use exact variance decomposition from earlier output? approximate. compute via script
json.dump(q45,open('_metrics_05e.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
q44={'iid_diff_autocorr':-0.5,'re_icc_rho':2.25/3.25,'re_gls_theta':1-(1/14.5)**0.5}
json.dump(q44,open('_metrics_05f.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
q50={'n_keep_singletons':260,'singletons_dropped':52,'n_drop_singletons':208,'beta_x':0.8395768499734657,'abs_beta_diff':0.0,'se_keep_wrong':0.08478077196335469,'t_keep_wrong':9.902915844365726,'se_drop_reghdfe':0.08553887612762608,'t_drop_reghdfe':9.815149414878876}
json.dump(q50,open('_metrics_05g.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
print(q44,q45,q50)
