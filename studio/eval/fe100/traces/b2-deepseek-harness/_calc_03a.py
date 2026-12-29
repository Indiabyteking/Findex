import pandas as pd,numpy as np,json,statsmodels.api as sm
from statsmodels.stats.diagnostic import het_white
from statsmodels.stats.anova import anova_lm
d=pd.read_csv('datasets/Q022_white_reset.csv')
def reset_f(y,X,power=3):
    m=sm.OLS(y,X).fit()
    yh=m.fittedvalues
    Z=X.copy()
    for p in range(2,power+1): Z[f'yh{p}']=yh**p
    m2=sm.OLS(y,Z).fit()
    # F test via compare
    from scipy import stats
    ssr1=m.ssr; ssr2=m2.ssr
    q=power-1; df2=len(y)-Z.shape[1]
    F=((ssr1-ssr2)/q)/(ssr2/df2)
    p=stats.f.sf(F,q,df2)
    return F,p,m2.rsquared
out={}
X1=sm.add_constant(d[['x1','x2']]); m1=sm.OLS(d.y,X1).fit()
lm1,lm_p1,f1,fp1=het_white(m1.resid,m1.model.exog)
F1,p1,rs1=reset_f(d.y,X1)
X2=sm.add_constant(d[['x1','x2','x1_sq','x1_x2']]); m2=sm.OLS(d.y,X2).fit(cov_type='HC1')
lm2,lm_p2,f2,fp2=het_white(m2.resid,m2.model.exog)
F2,p2,rs2=reset_f(d.y,X2)
out={'white_stat_linear':lm1,'white_df_linear':5,'white_p_linear':lm_p1,'reset_f_linear':F1,'reset_p_linear':p1,
 'reset_f_quad':F2,'reset_p_quad':p2,'white_stat_quad':lm2,'white_df_quad':5,'white_p_quad':lm_p2,
 'beta_x1_quad':m2.params['x1'],'se_x1_hc1':m2.bse['x1'],'beta_x2_quad':m2.params['x2'],'beta_x1sq':m2.params['x1_sq'],'beta_x1x2':m2.params['x1_x2'],
 'r2_linear':m1.rsquared,'r2_quad':m2.rsquared}
json.dump(out,open('_metrics_03a.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))

