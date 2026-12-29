import pandas as pd,numpy as np,json,statsmodels.api as sm
d=pd.read_csv('datasets/Q026_fake_ushape.csv')
X=sm.add_constant(d[['firm_age','firm_age2','ln_size','lev']]); m=sm.OLS(d.roa,X).fit(cov_type='cluster',cov_kwds={'groups':d.stkcd})
b=m.params['firm_age']; a=m.params['firm_age2']; xs=-b/(2*a)
out={'b_linear_raw':b,'a_quad_raw':a,'x_sym_raw':xs,'age_p95':np.percentile(d.firm_age,95),'pct_left_of_xsym':100*(d.firm_age<xs).mean(),
 'p_a':m.pvalues['firm_age2'],'p_b':m.pvalues['firm_age']}
c=d[d.firm_age<=55]
Xc=sm.add_constant(c[['firm_age','firm_age2','ln_size','lev']]); mc=sm.OLS(c.roa,Xc).fit(cov_type='cluster',cov_kwds={'groups':c.stkcd})
Xl=sm.add_constant(c[['firm_age','ln_size','lev']]); ml=sm.OLS(c.roa,Xl).fit(cov_type='cluster',cov_kwds={'groups':c.stkcd})
out.update({'quad_p_clean':mc.pvalues['firm_age2'],'linear_slope_clean':ml.params['firm_age'],'clean_n':len(c),'clean_a':mc.params['firm_age2'],'clean_b':mc.params['firm_age'],'clean_xsym':-mc.params['firm_age']/(2*mc.params['firm_age2']),'linear_p_clean':ml.pvalues['firm_age'],'pct_gt55':100*(d.firm_age>55).mean()})
json.dump(out,open('_metrics_03c.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))
