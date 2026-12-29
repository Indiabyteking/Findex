import pandas as pd,numpy as np,json
from honestdid import createSensitivityResults_relativeMagnitudes
d=json.load(open('_metrics_06a_base.json',encoding='utf-8'))
# reconstruct V from event study? saved only se, need full covariance; recompute
from linearmodels.panel import PanelOLS
raw=pd.read_csv('datasets/Q052_did_honest.csv'); raw['rel']=raw.year-2022
def relbin(r):
 if r<=-4: return -4
 if r>=3: return 3
 return int(r)
raw['relb']=raw.rel.map(relbin)
for k in [-4,-3,-2,0,1,2,3]: raw[f'e{k}']=((raw.relb==k)&(raw.treat==1)).astype(float)
dd=raw.set_index(['firm_id','year']); cl=pd.DataFrame({'firm_id':dd.index.get_level_values(0)},index=dd.index)
cols=[f'e{k}' for k in [-4,-3,-2,0,1,2,3]]
ev=PanelOLS(dd.y,dd[cols+['x1']],entity_effects=True,time_effects=True).fit(cov_type='clustered',clusters=cl,debiased=True)
b=ev.params[cols].values; V=ev.cov.loc[cols,cols].values
for M in [0,1,2,5,10,20,50,100]:
 r=createSensitivityResults_relativeMagnitudes(b,V,3,4,Mbarvec=np.array([M]),l_vec=np.array([1.,0,0,0]),method='C-LF',gridPoints=200)
 print(M,r[['lb','ub','Mbar']].to_dict('records'))
