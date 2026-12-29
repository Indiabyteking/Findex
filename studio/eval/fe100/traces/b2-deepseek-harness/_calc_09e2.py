import pandas as pd,numpy as np
from statsmodels.tsa.api import VAR
d=pd.read_csv('datasets/Q089_var_cholesky.csv'); res=VAR(d[['fin_stress','ind_growth']]).fit(1)
A=res.params.values[:,1:3]; print(A,np.linalg.eigvals(A),np.max(np.abs(np.linalg.eigvals(A))))
print(res.test_causality('ind_growth','fin_stress',kind='f'))
