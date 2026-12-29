import pandas as pd
for f in ['Q043_fe_fd_wooldridge.csv','Q045_panel_endog_fe.csv','Q045_panel_exog_re.csv','Q047_twfe_exper_r2.csv','Q048_xtsum_zhou2001.csv','Q050_reghdfe_singletons.csv','Q041_pooled_dod.csv']:
 d=pd.read_csv('datasets/'+f)
 print('\n',f,'missing',d.isna().sum().to_dict())
 if 'x' in d and d.x.isna().any(): print(d[d.x.isna()].to_string())
