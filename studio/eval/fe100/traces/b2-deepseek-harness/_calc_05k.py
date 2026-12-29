import pandas as pd
import stataflow
d=pd.read_csv('datasets/Q050_reghdfe_singletons.csv')
for keep in [False,True]:
 r=stataflow.reghdfe(d,'y',['x','w'],absorb=['stkcd','ind_year'],vce='cluster',cluster='city_id',keepsingletons=keep)
 print('KEEP',keep); print(r.display if hasattr(r,'display') else r)
 print('dict',r.to_dict())
