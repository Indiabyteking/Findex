import pandas as pd
for f in ['Q072_logit_probit.csv','Q074_censor_tobit.csv','Q074_upper_trunc.csv','Q075_mlogit_venue.csv','Q077_psm_matching.csv','Q078_scm_policy.csv','Q080_fuzzy_rdd.csv']:
 d=pd.read_csv('datasets/'+f)
 print('\n###',f,d.shape); print(d.head(3).to_string()); print(list(d.columns)); print(d.nunique().to_dict())
