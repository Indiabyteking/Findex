import pandas as pd,numpy as np,json
from linearmodels.panel import PanelOLS
import statsmodels.api as sm
d=pd.read_csv('datasets/Q052_did_honest.csv')
d['rel']=d.year-2022
def relbin(r):
 if r<=-4: return -4
 if r>=3: return 3
 return int(r)
d['relb']=d.rel.map(relbin)
for k in [-4,-3,-2,0,1,2,3]: d[f'e{k}']= ((d.relb==k)&(d.treat==1)).astype(float)
dd=d.set_index(['firm_id','year']); cl=pd.DataFrame({'firm_id':dd.index.get_level_values(0)},index=dd.index)
st=PanelOLS(dd.y,dd[['D','x1']],entity_effects=True,time_effects=True).fit(cov_type='clustered',clusters=cl,debiased=True)
cols=[f'e{k}' for k in [-4,-3,-2,0,1,2,3]]+['x1']
ev=PanelOLS(dd.y,dd[cols],entity_effects=True,time_effects=True).fit(cov_type='clustered',clusters=cl,debiased=True)
print('event coefs'); print(ev.params[cols[:-1]]); print(ev.std_errors[cols[:-1]])
R=np.zeros((3,len(ev.params))); names=list(ev.params.index)
for i,c in enumerate(['e-4','e-3','e-2']): R[i,names.index(c)]=1
w=ev.wald_test(R)
print('Wald',w)
out={'did_att':st.params['D'],'did_cluster_se':st.std_errors['D'],'pre_wald_f':float(w.statistic),'pre_wald_p':float(w.pvalue),'es_t0_coef':ev.params['e0'],'pre_coefs':{c:ev.params[c] for c in ['e-4','e-3','e-2']},'pre_se':{c:ev.std_errors[c] for c in ['e-4','e-3','e-2']},'post_coefs':{c:ev.params[c] for c in ['e0','e1','e2','e3']}}
json.dump(out,open('_metrics_06a.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))


