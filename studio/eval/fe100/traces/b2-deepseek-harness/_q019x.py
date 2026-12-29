import pandas as pd,numpy as np
from sklearn.linear_model import Ridge
d=pd.read_csv('datasets/Q019_ml_ridge_expanding.csv'); fs=[f'f{i}' for i in range(1,11)]
for lam in [0.02,0.1,.5,2,8]:
 X=d[fs].values; y=d.target_y.values
 mu=X.mean(0); sd=X.std(0,ddof=1); Xs=(X-mu)/sd; yc=y-y.mean()
 w=np.linalg.solve(Xs.T@Xs/len(y)+lam*np.eye(10),Xs.T@yc/len(y))
 r2=1-np.sum((yc-Xs@w)**2)/np.sum(yc**2)
 print(lam,r2,w[:3])
# correlation y with f
print(d[fs+['target_y']].corr()['target_y'])
