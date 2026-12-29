import pandas as pd,numpy as np
from linearmodels.panel import PanelOLS
d=pd.read_csv('datasets/Q054_staggered_did.csv')
def tw2(sample,groups,years):
 s=sample[sample.first_treat.isin(groups)&sample.year.isin(years)].set_index(['firm_id','year'])
 cl=pd.DataFrame({'firm_id':s.index.get_level_values(0)},index=s.index)
 r=PanelOLS(s.y,s[['D']],entity_effects=True,time_effects=True).fit(cov_type='clustered',clusters=cl,debiased=True)
 return r.params['D'], len(s), s.D.var(ddof=0)
comps=[]
for g,lab in [(2020,'E'),(2024,'L')]: comps.append((f'{lab}U',*tw2(d,[g,0],range(2018,2026))))
comps.append(('EL_early',*tw2(d,[2020,2024],range(2018,2024))))
comps.append(('LE_late',*tw2(d,[2020,2024],[2023,2024,2025])))
for x in comps: print(x)
tot=sum(x[3] for x in comps); print('weights',[x[3]/tot for x in comps], 'sum',tot)
print('weighted',sum(x[1]*x[3] for x in comps)/tot)
