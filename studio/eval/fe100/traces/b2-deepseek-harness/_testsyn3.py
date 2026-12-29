import pandas as pd,numpy as np
from pysyncon import Dataprep,Synth
d=pd.read_csv('datasets/Q078_scm_policy.csv')
def fit(donors):
 dp=Dataprep(foo=d,predictors=['gdp_pc','ind_share'],predictors_op='mean',dependent='carbon_int',unit_variable='region_id',time_variable='year',treatment_identifier='R01',controls_identifier=donors,time_predictors_prior=range(2014,2021),time_optimize_ssr=range(2014,2021))
 syn=Synth(); syn.fit(dp); return dp,syn
for name,donors in [('full',[f'R{i:02d}' for i in range(2,19)]),('clean',[f'R{i:02d}' for i in range(3,19)])]:
 dp,s=fit(donors); w=s.weights()
 # get donor outcome pivot
 piv=d[d.region_id.isin(donors)].pivot(index='year',columns='region_id',values='carbon_int')
 act=d[d.region_id=='R01'].set_index('year').carbon_int
 syn=pd.Series(piv.values@w.values,index=piv.index)
 pre_gap=(act-syn).loc[2014:2020]; post_gap=(act-syn).loc[2021:2025]
 pre_rmspe=np.sqrt(np.mean(pre_gap**2)); post_mspe=np.mean(post_gap**2); pre_mspe=np.mean(pre_gap**2)
 print(name,'att',post_gap.mean(),'pre_rmspe',pre_rmspe,'ratio',post_mspe/pre_mspe,'weights',w.to_dict())
