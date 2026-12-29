import pandas as pd,numpy as np,json,statsmodels.api as sm
d=pd.read_csv('datasets/Q065_fm_shanken.csv')
ports=sorted(d.port_id.unique())
betas={}
for p in ports:
 g=d[d.port_id==p]; X=sm.add_constant(g[['mkt_rf','macro_liq']]); m=sm.OLS(g.ret_ex,X).fit(); betas[p]=m.params[['mkt_rf','macro_liq']].values
B=pd.DataFrame(betas,index=['mkt','liq']).T
# second stage each month
lams=[]
for m,g in d.groupby('month'):
 gg=g.merge(B,left_on='port_id',right_index=True)
 X=sm.add_constant(gg[['mkt','liq']]); mm=sm.OLS(gg.ret_ex,X).fit(); lams.append({'month':m,'l0':mm.params['const'],'mkt':mm.params['mkt'],'liq':mm.params['liq']})
L=pd.DataFrame(lams)
means=L[['mkt','liq']].mean(); ses=L[['mkt','liq']].std(ddof=1)/np.sqrt(len(L))
# factor covariance MLE
F=d.groupby('month')[['mkt_rf','macro_liq']].first(); Sig=np.cov(F.values,rowvar=False,bias=True); lamb=means.values; factor=1+lamb@np.linalg.inv(Sig)@lamb
se_sh=ses*np.sqrt(factor)
out={'lambda_liq':means['liq'],'lambda_mkt':means['mkt'],'se_fm_liq':ses['liq'],'se_shanken_liq':se_sh['liq'],'t_shanken_liq':means['liq']/se_sh['liq'],'shanken_se_ratio':se_sh['liq']/ses['liq'],'factor':factor,'lambda0':L.l0.mean(),'se_fm_mkt':ses['mkt'],'se_sh_mkt':se_sh['mkt']}
json.dump(out,open('_metrics_07d.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
