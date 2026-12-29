import pandas as pd,numpy as np
from sklearn.metrics import roc_auc_score
import statsmodels.api as sm
d=pd.read_csv('datasets/Q077_psm_matching.csv'); print(d.green_cert.value_counts().to_dict()); print(d.groupby('green_cert').agg({'cost_spread':'mean','risk_index':'mean','lev':'mean','size':'mean'}))
X=sm.add_constant(d[['risk_index','lev','size']]); m=sm.Logit(d.green_cert,X).fit(disp=False)
d['ps']=m.predict(X); print('auc',roc_auc_score(d.green_cert,d.ps)); print(d.groupby('green_cert').ps.describe())
