import pandas as pd,numpy as np
from pysyncon import Dataprep,Synth
d=pd.read_csv('datasets/Q078_scm_policy.csv')
def fit(donors,special):
 dp=Dataprep(foo=d,predictors=['gdp_pc','ind_share'],predictors_op='mean',dependent='carbon_int',unit_variable='region_id',time_variable='year',treatment_identifier='R01',controls_identifier=donors,time_predictors_prior=range(2014,2021),time_optimize_ssr=range(2014,2021),special_predictors=special)
 syn=Synth(); syn.fit(dp); return syn
special=[('carbon_int',[t],'mean') for t in range(2014,2021)]
for name,donors in [('full',[f'R{i:02d}' for i in range(2,19)]),('clean',[f'R{i:02d}' for i in range(3,19)])]:
 try:
  s=fit(donors,special); w=s.weights(); piv=d[d.region_id.isin(donors)].pivot(index='year',columns='region_id',values='carbon_int'); act=d[d.region_id=='R01'].set_index('year').carbon_int; syn=pd.Series(piv.values@w.values,index=piv.index); print(name,'att', (act-syn).loc[2021:2025].mean(),'pre',np.sqrt(np.mean((act-syn).loc[2014:2020]**2)),'R02',w.get('R02',0))
 except Exception as e: print('err',e)

