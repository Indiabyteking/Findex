import pandas as pd,numpy as np
from scipy import stats
import statsmodels.api as sm
d=pd.read_csv('datasets/Q037_weak_iv_cluster.csv')
C=sm.add_constant(d[['w']]); rx=sm.OLS(d.x,C).fit().resid.values; ry=sm.OLS(d.y,C).fit().resid.values; z=d.z.values; cl=d.cluster_id.values
groups=np.unique(cl); G=len(groups)
A=np.zeros((G,len(d)))
for i,g in enumerate(groups): A[i,cl==g]=1
v0=A@(z*ry); v1=A@(z*rx)
# AR F over beta: sums; (sum(v0-b v1))^2 / sum(v0-bv1)^2 * (G-1)/G
crit=stats.f.ppf(.95,1,G-1); print('crit',crit)
for b in [-20,-10,-5,-2,0,1,1.265,2,5,10,20,50,100]:
 v=v0-b*v1; F=(v.sum()**2)/(v@v)*(G-1)/G; print(b,F)
bg=np.linspace(-200,200,20001); v=v0[None,:]-bg[:,None]*v1[None,:]; F=(v.sum(1)**2)/(np.sum(v*v,1))*(G-1)/G
mask=F<=crit
print('any',mask.any(),'min',F.min(),'argmin',bg[F.argmin()])
# summarize intervals
idx=np.where(mask)[0]; print('count',len(idx),'range',bg[idx].min(),bg[idx].max())
# find contiguous runs
if len(idx):
 breaks=np.where(np.diff(idx)>1)[0]; starts=np.r_[0,breaks+1]; ends=np.r_[breaks,len(idx)-1]
 for s,e in zip(starts,ends): print('interval',bg[idx[s]],bg[idx[e]])
# asymptotic chi2 crit check
crit2=stats.chi2.ppf(.95,1); print('chi2crit',crit2)
