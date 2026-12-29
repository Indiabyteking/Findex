import pandas as pd,numpy as np,json
from linearmodels.panel import PanelOLS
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
pre=[0,1,2]; chi=float(b[pre]@np.linalg.inv(V[np.ix_(pre,pre)])@b[pre]); F=chi/3
out={'did_att':float(st.params['D']),'did_cluster_se':float(st.std_errors['D']),'pre_wald_f':F,'pre_wald_chi2':chi,'pre_wald_p':float(stats.f.sf(F,3,119)),'pre_wald_p_chi':float(stats.chi2.sf(chi,3)),'es_t0_coef':float(ev.params['e0']),'pre_coef':b[:3].tolist(),'pre_se':np.sqrt(np.diag(V[:3,:3])).tolist(),'post_coef':b[3:].tolist(),'post_se':np.sqrt(np.diag(V[3:,3:])).tolist()}
json.dump(out,open('_metrics_06a_base.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))
