import pandas as pd,numpy as np,json,statsmodels.api as sm
from linearmodels.panel import PanelOLS
d=pd.read_csv('datasets/Q043_fe_fd_wooldridge.csv').sort_values(['firm_id','year'])
# T2
d2=d[d.year<=2020].set_index(['firm_id','year']); cl2=pd.DataFrame({'firm_id':d2.index.get_level_values(0)},index=d2.index)
fe2=PanelOLS(d2.y,d2[['x']],entity_effects=True).fit(cov_type='clustered',clusters=cl2,debiased=True)
# FD T2
def fd_data(df):
 w=df.sort_values(['firm_id','year']); out=[]
 for fid,g in w.groupby('firm_id'):
  g=g.sort_values('year')
  for i in range(1,len(g)):
   out.append({'firm_id':fid,'year':g.year.iloc[i],'dy':g.y.iloc[i]-g.y.iloc[i-1],'dx':g.x.iloc[i]-g.x.iloc[i-1]})
 return pd.DataFrame(out)
fd2=fd_data(d[d.year<=2020])
fd2m=sm.OLS(fd2.dy,fd2[['dx']]).fit(cov_type='cluster',cov_kwds={'groups':fd2.firm_id})
# T6
d6=d.set_index(['firm_id','year']); cl6=pd.DataFrame({'firm_id':d6.index.get_level_values(0)},index=d6.index)
fe6=PanelOLS(d6.y,d6[['x']],entity_effects=True).fit(cov_type='clustered',clusters=cl6,debiased=True)
fd6=fd_data(d)
fd6m=sm.OLS(fd6.dy,fd6[['dx']]).fit(cov_type='cluster',cov_kwds={'groups':fd6.firm_id})
# residuals FD from no intercept
fd6['resid']=fd6m.resid
# lag residual within firm
fd6['lagresid']=fd6.groupby('firm_id').resid.shift(1)
r=fd6.dropna(subset=['lagresid'])
mm=sm.OLS(r.resid,r[['lagresid']]).fit() # no intercept
mmc=sm.OLS(r.resid,sm.add_constant(r[['lagresid']])).fit()
# cluster robust variants
mm_cl=sm.OLS(r.resid,r[['lagresid']]).fit(cov_type='cluster',cov_kwds={'groups':r.firm_id})
mmc_cl=sm.OLS(r.resid,sm.add_constant(r[['lagresid']])).fit(cov_type='cluster',cov_kwds={'groups':r.firm_id})
for name,mod in [('noint',mm_cl),('const',mmc_cl)]:
 rho=mod.params['lagresid']; se=mod.bse['lagresid']; t=(rho+0.5)/se
 print(name,'rho',rho,'se',se,'t',t,'F',t*t,'p',2*((1-__import__('scipy').stats.t.cdf(abs(t),r.firm_id.nunique()-1)) if False else 0))
out={'beta_fe_t2':fe2.params['x'],'beta_fd_t2':fd2m.params['dx'],'abs_diff_t2':abs(fe2.params['x']-fd2m.params['dx']),
 'beta_fe_t6':fe6.params['x'],'se_fe_t6':fe6.std_errors['x'],'beta_fd_t6':fd6m.params['dx'],'se_fd_t6':fd6m.bse['dx'],
 'wooldridge_rho_de':mmc_cl.params['lagresid'],'wooldridge_f_stat':((mmc_cl.params['lagresid']+0.5)/mmc_cl.bse['lagresid'])**2,
 'wooldridge_rho_de_noint':mm_cl.params['lagresid'],'wooldridge_f_noint':((mm_cl.params['lagresid']+0.5)/mm_cl.bse['lagresid'])**2}
json.dump(out,open('_metrics_05b.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))
