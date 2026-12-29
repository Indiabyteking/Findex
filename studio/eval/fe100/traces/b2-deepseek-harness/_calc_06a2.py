import pandas as pd,numpy as np,json
from linearmodels.panel import PanelOLS
import statsmodels.api as sm
from scipy import stats
d=pd.read_csv('datasets/Q052_did_honest.csv'); d['rel']=d.year-2022
def relbin(r):
 if r<=-4: return -4
 if r>=3: return 3
 return int(r)
d['relb']=d.rel.map(relbin)
for k in [-4,-3,-2,0,1,2,3]: d[f'e{k}']=((d.relb==k)&(d.treat==1)).astype(float)
dd=d.set_index(['firm_id','year']); cl=pd.DataFrame({'firm_id':dd.index.get_level_values(0)},index=dd.index)
st=PanelOLS(dd.y,dd[['D','x1']],entity_effects=True,time_effects=True).fit(cov_type='clustered',clusters=cl,debiased=True)
cols=[f'e{k}' for k in [-4,-3,-2,0,1,2,3]]
ev=PanelOLS(dd.y,dd[cols+['x1']],entity_effects=True,time_effects=True).fit(cov_type='clustered',clusters=cl,debiased=True)
b=ev.params[cols].values; V=ev.cov.loc[cols,cols].values
prepick=[0,1,2]; chi=float(b[prepick]@np.linalg.inv(V[np.ix_(prepick,prepick)])@b[prepick]); F=chi/3; pF=stats.f.sf(F,3,119); pchi=stats.chi2.sf(chi,3)
out={'did_att':float(st.params['D']),'did_cluster_se':float(st.std_errors['D']),'pre_wald_f':F,'pre_wald_chi2':chi,'pre_wald_p':pF,'es_t0_coef':float(ev.params['e0']),'pre_coef':b[:3].tolist(),'pre_se':np.sqrt(np.diag(V[:3,:3])).tolist(),'post_coef':b[3:].tolist(),'post_se':np.sqrt(np.diag(V[3:,3:])).tolist()}
print(json.dumps(out,indent=2,default=float))
# HonestDiD
from honestdid import createSensitivityResults_relativeMagnitudes
# betahat = pre -4,-3,-2 then post 0..3; sigma 7x7
Mgrid=np.concatenate([np.linspace(0,10,201),np.linspace(10.1,200,1900)])
res=createSensitivityResults_relativeMagnitudes(b,V,3,4,Mbarvec=Mgrid,l_vec=np.array([1.0,0,0,0]),method='C-LF',gridPoints=1000)
print(res.head()); print(res.tail())
neg=res[res['lb']<=0]
print('first',neg.head())
if len(neg): print('Mstar',neg['Mbar'].iloc[0])
out['honest_breakdown_m']=float(neg['Mbar'].iloc[0]) if len(neg) else None
out['honest_last_lb']=float(res['lb'].iloc[-1]); out['honest_first_ub']=float(res['ub'].iloc[0])
json.dump(out,open('_metrics_06a.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
