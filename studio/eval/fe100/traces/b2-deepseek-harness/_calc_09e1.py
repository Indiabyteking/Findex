import pandas as pd,numpy as np,json
from statsmodels.tsa.api import VAR
d=pd.read_csv('datasets/Q089_var_cholesky.csv')
print(d.head()); print(d.describe())
res=VAR(d[['fin_stress','ind_growth']]).fit(1)
print(res.params); print(res.roots); print('resid corr',res.resid_corr)
print('a1',res.params.values[:2,:2])
# companion eigenvalues
A=res.params.values[:2,:2]; print('eig A',np.linalg.eigvals(A))
