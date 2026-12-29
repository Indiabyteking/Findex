import pandas as pd,numpy as np,pyhdfe
d=pd.read_csv('datasets/Q050_reghdfe_singletons.csv'); X=d[['x','w']].values; y=d.y.values
for drop in [False,True]:
 a=pyhdfe.create(d[['stkcd','ind_year']].values,drop_singletons=drop,compute_degrees=True)
 Xr=a.residualize(X); yr=a.residualize(y[:,None]).ravel()
 b=np.linalg.lstsq(Xr,yr,rcond=None)[0];u=yr-Xr@b
 cl=d.city_id.values
 if drop:
  # need map clusters for kept; row subset? Determine kept indices
  kept=~a.singleton_indices; cl=cl[kept]
 N=len(u);G=len(np.unique(cl));K=2+a.degrees
 S=np.zeros((2,2))
 for g in np.unique(cl):
  idx=cl==g; sg=(Xr[idx]*u[idx,None]).sum(0); S+=np.outer(sg,sg)
 B=np.linalg.inv(Xr.T@Xr);V=B@S@B*G/(G-1)*(N-1)/(N-K)
 print('drop',drop,'n',N,'K',K,'absorbed',a.degrees,'se',np.sqrt(np.diag(V)),'t',b/np.sqrt(np.diag(V)),'df',N-K)
