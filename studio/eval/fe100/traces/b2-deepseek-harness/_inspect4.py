import pandas as pd
for f in ['Q034_forbidden_reg.csv','Q036_dwh_trap.csv','Q037_weak_iv_cluster.csv','Q039_sargan_vs_hansenj.csv','Q040_bartik_cities.csv','Q040_bartik_shocks.csv']:
 d=pd.read_csv('datasets/'+f)
 print('\n###',f,d.shape); print(d.head(4).to_string()); print('cols',list(d.columns))
