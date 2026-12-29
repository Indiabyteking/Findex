import pandas as pd,numpy as np,json
import stataflow
d=pd.read_csv('datasets/Q054_staggered_did.csv')
print(d.head())
for method in ['dripw','drimp','reg']:
 try:
  est=stataflow.CSDID(d,'y','firm_id','year','first_treat')
  r=est.fit(method=method,vce='cluster',cluster='firm_id',notyet=False)
  print(method,type(r)); print(r.summary() if hasattr(r,'summary') else r)
  print(dir(r))
 except Exception as e: print('ERR',method,e)
