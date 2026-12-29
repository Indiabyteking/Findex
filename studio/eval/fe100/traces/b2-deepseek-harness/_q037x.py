import pandas as pd,numpy as np
from scipy import stats
d=pd.read_csv('datasets/Q037_weak_iv_cluster.csv')
# residualize x,y on [1,w] OLS
import statsmodels.api as sm
C=sm.add_constant(d[['w']]); rx=sm.OLS(d.x,C).fit().resid.values; ry=sm.OLS(d.y,C).fit().resid.values; z=d.z.values; cl=d.cluster_id.values
# cluster groups
groups=np.unique(cl)
def ar(beta):
 u=ry-beta*rx
 gsum_a=np.zeros(len(groups)); gsum_b=np.zeros(len(groups))
 # moment z*u, cluster sums
 m=z*u
 vals=np.array([m[cl==g].sum() for g in groups])
 # var of sum: mean? use sqrt sum vals^2 * factor? AR F = (sum m)^2 / sum_g (sum_g m)^2 * (G-1)/G?
 num=(vals.sum())**2
 den=np.sum(vals**2)
 return (num/den)*(len(groups)-1)/len(groups)  # F(1,G-1) approx
# inspect Fcrit
crit=stats.f.ppf(.95,1,39); print('crit',crit)
for b in [-20,-10,-5,-2,0,1,1.265,2,5,10,20,50,100]: print(b,ar(b))
# find all on grid
bg=np.linspace(-1000,1000,200000); vals=np.array([ar(b) for b in bg])
print(vals.min(),bg[np.argmin(vals)])
