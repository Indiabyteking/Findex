import pandas as pd,numpy as np,json,statsmodels.api as sm
d=pd.read_csv('datasets/Q086_trend_overdiff.csv')
d['seg']=pd.qcut(d.index,8,labels=False)
g=d.groupby('seg').agg(mean=('nominal_rev','mean'),sd=('nominal_rev','std'))
corr=np.corrcoef(g['mean'],g['sd'])[0,1]
X=sm.add_constant(d[['t']]); m=sm.OLS(d.log_rev,X).fit(); slope=m.params['t']
w=d.overdiff_spread; x=d.stationary_spread
out={'raw_mean_sd_corr':corr,'log_trend_slope':slope,'overdiff_var_ratio':w.var(ddof=1)/x.var(ddof=1),'overdiff_rho1':w.autocorr(1),'overdiff_rho2':w.autocorr(2)}
json.dump(out,open('_metrics_09b.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(g); print(out)
