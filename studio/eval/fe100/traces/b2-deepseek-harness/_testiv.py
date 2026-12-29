import statsmodels.api as sm
from statsmodels.sandbox.regression.gmm import IV2SLS
import pandas as pd
d=pd.read_csv('datasets/Q036_dwh_trap.csv')
X=sm.add_constant(d[['x','w']]); Z=sm.add_constant(d[['z_valid','w']])
m=IV2SLS(d.y,X,Z).fit()
print(m.params, m.bse, m.cov_type, m.cov_kwds)
try:
 m2=IV2SLS(d.y,X,Z).fit(cov_type='HC1')
 print('HC1',m2.bse,m2.cov_type)
except Exception as e: print('err',e)
