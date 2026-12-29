import pandas as pd,numpy as np
from pysyncon import Dataprep,Synth
d=pd.read_csv('datasets/Q078_scm_policy.csv')
d['gdp_z']=(d.gdp_pc-d.gdp_pc.mean())/d.gdp_pc.std(ddof=1); d['ind_z']=(d.ind_share-d.ind_share.mean())/d.ind_share.std(ddof=1)
def fit(treat,donors):
 dp=Dataprep(foo=d,predictors=['gdp_z','ind_z'],predictors_op='mean',dependent='carbon_int',unit_variable='region_id',time_variable='year',treatment_identifier=treat,controls_identifier=donors,time_predictors_prior=range(2014,2021),time_optimize_ssr=range(2014,2021),special_predictors=[('carbon_int',[t],'mean') for t in range(2014,2021)])
 s=Synth(); s.fit(dp); w=s.weights(); piv=d[d.region_id.isin(donors)].pivot(index='year',columns='region_id',values='carbon_int'); act=d[d.region_id==treat].set_index('year').carbon_int; syn=pd.Series(piv.values@w.values,index=piv.index); gap=act-syn; return gap, w
for name,don in [('full',[f'R{i:02d}' for i in range(2,19)]),('clean',[f'R{i:02d}' for i in range(3,19)])]:
 gap,w=fit('R01',don); print(name,gap.loc[2021:2025].mean(),np.sqrt(np.mean(gap.loc[2014:2020]**2)),w.get('R02',0))
