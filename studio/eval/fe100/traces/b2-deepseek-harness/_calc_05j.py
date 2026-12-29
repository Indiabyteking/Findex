import pandas as pd,json
import stataflow
d=pd.read_csv('datasets/Q050_reghdfe_singletons.csv')
r=stataflow.reghdfe(d,'y',['x','w'],absorb=['stkcd','ind_year'],vce='cluster',cluster='city_id',keepsingletons=False)
rk=stataflow.reghdfe(d,'y',['x','w'],absorb=['stkcd','ind_year'],vce='cluster',cluster='city_id',keepsingletons=True)
print(r)
print(type(r),dir(r))
print('params',r.params,'bse',r.bse,'t',r.tstat if hasattr(r,'tstat') else '')
print('R',r)
print('KEEP')
print(rk)
