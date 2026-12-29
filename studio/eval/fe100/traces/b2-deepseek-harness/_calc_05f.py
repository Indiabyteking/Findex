import pandas as pd,numpy as np,json,pyhdfe
d=pd.read_csv('datasets/Q050_reghdfe_singletons.csv')
# drop singletons
a=pyhdfe.create(d[['stkcd','ind_year']].values,drop_singletons=True,compute_degrees=True)
keep=~a.singleton_indices
print('kept',keep.sum(),'dropped',a.singletons,'deg',a.degrees)
X=d[['x','w']].values; y=d.y.values
# residualize on kept sample
a2=pyhdfe.create(d.loc[keep,['stkcd','ind_year']].values,drop_singletons=True,compute_degrees=True)
Xr=a2.residualize(X[keep]); yr=a2.residualize(y[keep,None]).ravel()
b=np.linalg.lstsq(Xr,yr,rcond=None)[0]; u=yr-Xr@b
# cluster
for label,inds in [('drop',keep)]:
 Xr2=X[inds]; # use existing
 cl=d.loc[inds,'city_id'].values; G=len(np.unique(cl)); N=len(cl); k=2
 # CR1 various K
 for K in [2,2+a2.degrees,2+a2.degrees+20,2+a2.degrees+1]:
  S=np.zeros((2,2))
  for g in np.unique(cl):
   idx=cl==g; z=Xr[idx]*u[idx,None]; sg=z.sum(0); S+=np.outer(sg,sg)
  B=np.linalg.inv(Xr.T@Xr); V=B@S@B*G/(G-1)*(N-1)/(N-K)
  print(label,'K',K,'b',b,'se',np.sqrt(np.diag(V)))
# keep model no singleton drop
b_alg=pyhdfe.create(d[['stkcd','ind_year']].values,drop_singletons=False,compute_degrees=True)
print('keep deg',b_alg.degrees,'singletons',b_alg.singletons)
Xr=b_alg.residualize(X); yr=b_alg.residualize(y[:,None]).ravel(); bb=np.linalg.lstsq(Xr,yr,rcond=None)[0]; uu=yr-Xr@bb
N=len(d); G=d.city_id.nunique(); cl=d.city_id.values
for K in [2,2+b_alg.degrees,2,2+b_alg.degrees+1]:
 S=np.zeros((2,2))
 for g in np.unique(cl):
  idx=cl==g; sg=(Xr[idx]*uu[idx,None]).sum(0); S+=np.outer(sg,sg)
 B=np.linalg.inv(Xr.T@Xr); V=B@S@B*G/(G-1)*(N-1)/(N-K)
 print('keep K',K,'b',bb,'se',np.sqrt(np.diag(V)))

