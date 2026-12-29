import pandas as pd,numpy as np
from pysyncon import Dataprep, Synth
d=pd.read_csv('datasets/Q078_scm_policy.csv')
print(d.year.unique(), d.groupby('region_id').size().head())
# try Dataprep with predictors covariates, pre 2014-2020
def fit(donors):
 dp=Dataprep(foo=d,predictors=['gdp_pc','ind_share'],predictors_op='mean',dependent='carbon_int',unit_variable='region_id',time_variable='year',treatment_identifier='R01',controls_identifier=donors,time_predictors_prior=range(2014,2021),time_optimize_ssr=range(2014,2021))
 syn=Synth(); syn.fit(dp); return syn
try:
 s=fit([f'R{i:02d}' for i in range(2,19)])
 print(s.weights()); print('att',s.att()); print('mspe',s.mspe()); print('summary',s.summary())
except Exception as e: print('ERR',e)
