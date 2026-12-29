import pandas as pd,numpy as np,json,statsmodels.api as sm
d=pd.read_csv('datasets/Q030_ovb_bad_control.csv')
def fit(y,cols):
 X=sm.add_constant(d[cols]); return sm.OLS(d[y],X).fit(cov_type='HC1')
ms=fit('tfp',['overseas_exp']); mc=fit('tfp',['overseas_exp','pre_size']); ma=fit('pre_size',['overseas_exp']); mb=fit('tfp',['overseas_exp','pre_size','post_patent'])
out={'beta_short':ms.params['overseas_exp'],'beta_clean':mc.params['overseas_exp'],'gamma_presize':mc.params['pre_size'],'delta_aux':ma.params['overseas_exp'],'beta_bad_control':mb.params['overseas_exp'],
 'se_short':ms.bse['overseas_exp'],'se_clean':mc.bse['overseas_exp'],'se_bad':mb.bse['overseas_exp'],'p_short':ms.pvalues['overseas_exp'],'p_clean':mc.pvalues['overseas_exp'],'p_bad':mb.pvalues['overseas_exp']}
out['ovb_product']=out['gamma_presize']*out['delta_aux']
out['identity_gap']=out['beta_short']-(out['beta_clean']+out['ovb_product'])
json.dump(out,open('_metrics_03e.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))
