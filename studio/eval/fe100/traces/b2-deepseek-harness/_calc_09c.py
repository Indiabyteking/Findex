import pandas as pd,numpy as np,json,statsmodels.api as sm
from statsmodels.tsa.stattools import adfuller
d=pd.read_csv('datasets/Q087_adf_spurious_coint.csv')
# ADF rate
for lag in [0,1,2,None]:
 try:
  r=adfuller(d.rate_near_ur,regression='c',maxlag=lag,autolag=None if lag is not None else 'AIC')
  print('rate lag',lag,r[0],r[1],r[2])
 except Exception as e: print(e)
# spurious
X=sm.add_constant(d.rw_spurious_x); m=sm.OLS(d.rw_y,X).fit(); u=m.resid; dw=sm.stats.durbin_watson(u)
for lag in [0,1]:
 r=adfuller(u,regression='n',maxlag=lag,autolag=None); print('spur eg',lag,r[0],r[1])
print('ols t',m.tvalues['rw_spurious_x'],'R2',m.rsquared,'dw',dw)
# coint
X=sm.add_constant(d.rw_coint_x); mc=sm.OLS(d.rw_y,X).fit(); uc=mc.resid; beta=mc.params['rw_coint_x']
r=adfuller(uc,regression='n',maxlag=1,autolag=None); print('true eg',r[0],r[1],'beta',beta,'R2',mc.rsquared,'dw',sm.stats.durbin_watson(uc))
# ECM
diff_y=d.rw_y.diff(); diff_x=d.rw_coint_x.diff(); ect=uc
e=pd.DataFrame({'dy':diff_y,'dx':diff_x,'ect':ect.shift(1)}).dropna()
me=sm.OLS(e.dy,sm.add_constant(e[['dx','ect']])).fit(); print(me.params,me.tvalues)
out={'adf_rate_stat':adfuller(d.rate_near_ur,regression='c',maxlag=1,autolag=None)[0],'adf_rate_stat_auto':adfuller(d.rate_near_ur,regression='c')[0],'spurious_ols_t':m.tvalues['rw_spurious_x'],'spurious_dw':dw,'spurious_eg_tau':adfuller(u,regression='n',maxlag=1,autolag=None)[0],'coint_longrun_beta':beta,'true_eg_tau':adfuller(uc,regression='n',maxlag=1,autolag=None)[0],'ecm_adj_speed':me.params['ect']}
json.dump(out,open('_metrics_09c.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
