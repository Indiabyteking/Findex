import pandas as pd,numpy as np,json
from linearmodels.panel import PanelOLS,RandomEffects
import statsmodels.api as sm
from scipy import stats
out={}
for tag,file in [('t1','Q045_panel_endog_fe.csv'),('t2','Q045_panel_exog_re.csv')]:
 d=pd.read_csv('datasets/'+file).set_index(['firm_id','year'])
 X=sm.add_constant(d[['x','w']])
 pooled=sm.OLS(d.y.reset_index(drop=True),X.reset_index(drop=True)).fit(cov_type='cluster',cov_kwds={'groups':d.reset_index()['firm_id']})
 re=RandomEffects(d.y,X).fit(cov_type='clustered',clusters=pd.DataFrame({'firm_id':d.index.get_level_values(0)},index=d.index),debiased=True)
 fe=PanelOLS(d.y,d[['x','w']],entity_effects=True).fit(cov_type='clustered',clusters=pd.DataFrame({'firm_id':d.index.get_level_values(0)},index=d.index),debiased=True)
 out[tag+'_beta_ols']=pooled.params['x']; out[tag+'_beta_re']=re.params['x']; out[tag+'_beta_fe']=fe.params['x']
 # names
 print('\n',tag,'pooled',pooled.params.to_dict(),'re',re.params.to_dict(),'fe',fe.params.to_dict())
 # Mundlak aux: group means
 dd=d.reset_index(); dd['mx']=dd.groupby('firm_id').x.transform('mean'); dd['mw']=dd.groupby('firm_id').w.transform('mean')
 Xm=sm.add_constant(dd[['x','w','mx','mw']])
 mm=sm.OLS(dd.y,Xm).fit(cov_type='cluster',cov_kwds={'groups':dd.firm_id})
 # wald means
 R=np.zeros((2,len(mm.params))); R[0,mm.params.index.get_loc('mx')]=1; R[1,mm.params.index.get_loc('mw')]=1
 w=mm.wald_test(R,scalar=True,use_f=False)
 out[tag+'_mundlak_chi2']=float(w.statistic); out[tag+'_mundlak_p']=float(w.pvalue)
 print('mundlak',w)
 # Hausman
 if tag=='t2':
  bfe=fe.params[['x','w']]; bre=re.params[['x','w']]
  Vfe=fe.cov.loc[['x','w'],['x','w']]; Vre=re.cov.loc[['x','w'],['x','w']]
  diff=(bfe-bre).values; Vd=(Vfe-Vre).values
  try:
   chi=float(diff@np.linalg.inv(Vd)@diff)
  except Exception as e:
   chi=np.nan
  out['t2_hausman_chi2']=chi
  # variance components from RE maybe attributes
  print('RE attrs',[a for a in dir(re) if 'var' in a.lower() or 'theta' in a.lower()])
  for a in ['variance_decomposition','theta']:
   try: print(a,getattr(re,a))
   except Exception as e: print(a,e)
  # BP LM using pooled residuals
  e=pooled.resid.values; n=len(dd); T=d.groupby('firm_id').size().iloc[0]
  # cluster sums
  sums=dd.assign(e=e).groupby('firm_id').e.sum().values
  LM=(n/(2*T*(T-1)))*((np.sum(sums**2)/np.sum(e**2))-1)**2
  out['t2_bplm_stat']=LM
  # sigma components manual
  # within residual from fe (not cluster) -> use PanelOLS unadjusted? fe.resids
  # use RE: sigma_u/e from linearmodels? calculate from variance_decomposition
print(out)
# use res var decomposition
re=RandomEffects(pd.read_csv('datasets/Q045_panel_exog_re.csv').set_index(['firm_id','year']).y, sm.add_constant(pd.read_csv('datasets/Q045_panel_exog_re.csv').set_index(['firm_id','year'])[['x','w']])).fit()
print(re.variance_decomposition)
print(type(re.variance_decomposition))


