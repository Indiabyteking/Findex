import pandas as pd,numpy as np,json
from linearmodels.panel import PanelOLS,RandomEffects
import statsmodels.api as sm
d=pd.read_csv('datasets/Q048_xtsum_zhou2001.csv')
x=d.mng_own.values; N=len(x); n=d.stkcd.nunique(); T=N/n
overall_sd=x.std(ddof=1)
xbar_i=d.groupby('stkcd').mng_own.mean(); xbar=x.mean()
between_sd=xbar_i.std(ddof=1)
within_vals=(d.mng_own-d.groupby('stkcd').mng_own.transform('mean')).values
# xtsum within center adds overall mean
within_sd_center=(within_vals+xbar).std(ddof=1)
within_sd=within_vals.std(ddof=1)
# ANOVA
SS_between=((xbar_i-xbar)**2*T).sum(); SS_within=(within_vals**2).sum(); SS_total=((x-xbar)**2).sum()
print('sd',overall_sd,between_sd,within_sd,within_sd_center,'addmean',np.sqrt(SS_within/(N-1)), 'share sv',within_sd**2/overall_sd**2)
print('SS shares',SS_between/SS_total,SS_within/SS_total)
print('var comps with denom',SS_between/(n-1),SS_within/(N-n))
# models
dd=d.set_index(['stkcd','year']); cl=pd.DataFrame({'stkcd':dd.index.get_level_values(0)},index=dd.index)
X=sm.add_constant(dd[['mng_own','roa_ctrl']])
pool=sm.OLS(dd.tobin_q.reset_index(drop=True),X.reset_index(drop=True)).fit(cov_type='cluster',cov_kwds={'groups':dd.reset_index()['stkcd']})
re=RandomEffects(dd.tobin_q,X).fit(cov_type='clustered',clusters=cl,debiased=True)
fe=PanelOLS(dd.tobin_q,dd[['mng_own','roa_ctrl']],entity_effects=True).fit(cov_type='clustered',clusters=cl,debiased=True)
out={'sd_overall':overall_sd,'sd_between':between_sd,'sd_within':within_sd,'within_var_share':within_sd**2/overall_sd**2,'beta_pooled_ols':pool.params['mng_own'],'beta_re':re.params['mng_own'],'beta_firm_fe':fe.params['mng_own'],'p_firm_fe':fe.pvalues['mng_own'],'se_fe':fe.std_errors['mng_own'],'se_re':re.std_errors['mng_own'],'se_pool':pool.bse['mng_own'],'SS_share':SS_within/SS_total,'within_sd_addmean':np.sqrt(SS_within/(N-1)),'n':N,'T':T}
json.dump(out,open('_metrics_05d.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))

