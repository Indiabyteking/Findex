import pandas as pd,numpy as np,statsmodels.api as sm
d=pd.read_csv('datasets/Q075_mlogit_venue.csv'); X=sm.add_constant(d[['global_rd']]); m=sm.MNLogit(d.venue,X).fit(disp=False)
b=np.r_[0.0,m.params.loc['global_rd'].values]; P=m.predict(X).values
ame=[]
for j in range(3): ame.append(np.mean(P[:,j]*(b[j]-(P@b))))
print(b,P.mean(0),ame,sum(ame))
