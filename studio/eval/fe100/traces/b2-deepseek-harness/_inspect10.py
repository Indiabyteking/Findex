import pandas as pd
for f in ['Q092_euronext_rm_did.csv','Q096_gjr_egarch.csv','Q097_t_garch_qml.csv','Q099_dcc_var_backtest.csv']:
 d=pd.read_csv('datasets/'+f)
 print('\n###',f,d.shape); print(d.head(3).to_string()); print(list(d.columns)); print(d.describe().T.to_string())
