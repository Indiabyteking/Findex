import pandas as pd,numpy as np,pyhdfe
d=pd.read_csv('datasets/Q050_reghdfe_singletons.csv'); X=d[['x','w']].values; y=d.y.values
for drop in [False,True]:
 a=pyhdfe.create(d[['stkcd','ind_year']].values,drop_singletons=drop,compute_degrees=True)
 mask=~a.singleton_indices if drop else np.ones(len(d),bool)
 print('drop',drop,'nobs',mask.sum(),'absorbed',a.degrees,'sing',a.singletons)
 # residualize full then subset? algorithm from full with drop drops internally; use its residualize matrix full
 Xr=a.residualize(X); yr=a.residualize(y[:,None]).ravel()
 if drop: Xr=Xr[mask];yr=yr[mask]
 b=np.linalg.lstsq(Xr,yr,rcond=None)[0];u=yr-Xr@b
 cl=d.loc[mask,'city_id'].values;N=len(cl);G=len(np.unique(cl));K=2+a.degrees
 S=np.zeros((2,2))
 for g in np.unique(cl):
  idx=cl==g; sg=(Xr[idx]*u[idx,None]).sum(0); S+=np.outer(sg,sg)
 B=np.linalg.inv(Xr.T@Xr);V=B@S@B*G/(G-1)*(N-1)/(N-K)
 print('K',K,'se',np.sqrt(np.diag(V)),'t',b/np.sqrt(np.diag(V)),'df',N-K)
