import pandas as pd,numpy as np
from honestdid import createSensitivityResults_relativeMagnitudes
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
for M in [7.5,8.0,8.3,8.5,8.8,9.0]:
 r=createSensitivityResults_relativeMagnitudes(b,V,3,4,Mbarvec=np.array([M]),l_vec=np.array([1.,0,0,0]),method='C-LF',gridPoints=300)
 print(M,float(r['lb'].iloc[0]),float(r['ub'].iloc[0]))
