import pandas as pd,numpy as np
from statsmodels.tsa.vector_ar.vecm import coint_johansen
d=pd.read_csv('datasets/Q090_johansen_vecm.csv')
for k in [1,2]:
 r=coint_johansen(d[['y_mid','y_short','y_long']].values,det_order=0,k_ar_diff=k)
 print('k_ar_diff',k,'eig',r.eig,'trace',r.lr1,'cvt',r.cvt[:,1],'maxeig',r.lr2,'cvm',r.cvm[:,1])
