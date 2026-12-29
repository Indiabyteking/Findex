import pandas as pd,numpy as np,json,statsmodels.api as sm
from statsmodels.stats.outliers_influence import variance_inflation_factor
from scipy import stats
d=pd.read_csv('datasets/Q027_centered_vif.csv')
X=sm.add_constant(d[['age','age2','lev','tobin_q']])
m=sm.OLS(d.innov_eff,X).fit(cov_type='HC1')
b=m.params['age']; a=m.params['age2']; xs=-b/(2*a)
V=m.cov_params()
def slope_t(x):
 slope=b+2*a*x
 var=V.loc['age','age']+4*x*x*V.loc['age2','age2']+4*x*V.loc['age','age2']
 return slope/np.sqrt(var)
xmin=d.age.min(); xmax=d.age.max()
tmin=slope_t(xmin); tmax=slope_t(xmax)
# VIF
vif_age=variance_inflation_factor(X.values,1); vif_age2=variance_inflation_factor(X.values,2)
out={'r2_quad_raw':m.rsquared,'a_quad_coef':a,'b_quad_coef':b,'x_sym_peak':xs,'lind_mehlum_t':min(abs(tmin),abs(tmax)),'t_min':tmin,'t_max':tmax,'vif_age_raw':vif_age,'vif_age2_raw':vif_age2,'age_sample_mean':d.age.mean(),'xmin':xmin,'xmax':xmax}
c=d.copy(); c['c_age']=c.age-c.age.mean(); c['c_age2']=c.c_age**2
Xc=sm.add_constant(c[['c_age','c_age2','lev','tobin_q']]); mc=sm.OLS(c.innov_eff,Xc).fit(cov_type='HC1')
out.update({'vif_cage_centered':variance_inflation_factor(Xc.values,1),'vif_cage2_centered':variance_inflation_factor(Xc.values,2),'abs_diff_a_coef':abs(mc.params['c_age2']-a),'r2_center':mc.rsquared})
Xw=sm.add_constant(c[['age2','lev','tobin_q']]); mw=sm.OLS(c.innov_eff,Xw).fit()
out['r2_wrong_drop_linear']=mw.rsquared
out['p_a']=m.pvalues['age2']
json.dump(out,open('_metrics_03d.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))
