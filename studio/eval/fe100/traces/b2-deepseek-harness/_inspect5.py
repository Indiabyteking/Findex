import pandas as pd
for f in ['Q041_pooled_dod.csv','Q041_panel_did.csv','Q043_fe_fd_wooldridge.csv','Q045_panel_endog_fe.csv','Q045_panel_exog_re.csv','Q047_twfe_exper_r2.csv','Q048_xtsum_zhou2001.csv','Q050_reghdfe_singletons.csv']:
 d=pd.read_csv('datasets/'+f)
 print('\n###',f,d.shape); print(d.head(3).to_string()); print(list(d.columns)); print(d.nunique().to_dict())
