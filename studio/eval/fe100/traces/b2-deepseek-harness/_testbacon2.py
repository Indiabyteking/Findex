import pandas as pd,numpy as np
from linearmodels.panel import PanelOLS
d=pd.read_csv('datasets/Q054_staggered_did.csv')
# TWFE
dd=d.set_index(['firm_id','year']); c=pd.DataFrame({'firm_id':dd.index.get_level_values(0)},index=dd.index)
tw=PanelOLS(dd.y,dd[['D']],entity_effects=True,time_effects=True).fit(cov_type='clustered',clusters=c,debiased=True)
print('twfe',tw.params['D'],tw.std_errors['D'])
def did2(sample,groups,ta,tb,treated,control):
 s=sample[sample.first_treat.isin(groups)&sample.year.isin([ta,tb])]
 means=s.groupby(['first_treat','year']).y.mean()
 return (means.loc[(treated,tb)]-means.loc[(treated,ta)])-(means.loc[(control,tb)]-means.loc[(control,ta)])
def wfor(sample,groups,years):
 s=sample[sample.first_treat.isin(groups)&sample.year.isin(years)]
 return len(s)*s.D.var(ddof=0), s.D.var(ddof=0), len(s)
comps=[]
# E vs U all
for g,lab in [(2020,'E'),(2024,'L')]:
 s=d[d.first_treat.isin([g,0])]; comps.append((f'{lab}U',s,did2(d,[g,0],2018,2025,g,0),*wfor(d,[g,0],range(2018,2026))))
# E vs L early 2018-2023; late 2023-2025
comps.append(('EL_early',d[d.first_treat.isin([2020,2024])],did2(d,[2020,2024],2018,2023,2020,2024),*wfor(d,[2020,2024],range(2018,2024))))
comps.append(('LE_late',d[d.first_treat.isin([2020,2024])],did2(d,[2020,2024],2023,2025,2024,2020),*wfor(d,[2020,2024],[2023,2024,2025])))
for x in comps: print(x)
tot=sum(x[-2] for x in comps); print('sum nvar',tot,'weights',[x[-2]/tot for x in comps])
print('weighted beta',sum(x[2]*x[-2] for x in comps)/tot)
