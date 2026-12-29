import pandas as pd,numpy as np,json,statsmodels.api as sm
from scipy import stats
# reuse generic from 04a but import? define
def iv_manual(y,X,Z,cluster=None):
 X=np.asarray(X,float); Z=np.asarray(Z,float); y=np.asarray(y,float); n,k=X.shape; q=Z.shape[1]
 ZZinv=np.linalg.pinv(Z.T@Z); A=X.T@Z@ZZinv@Z.T@X; beta=np.linalg.solve(A,X.T@Z@ZZinv@Z.T@y); u=y-X@beta; B=np.linalg.inv(A)
 if cluster is None: S=(Z*u[:,None]).T@(Z*u[:,None]); fac=n/(n-k)
 else:
  cl=np.asarray(cluster); G=len(np.unique(cl)); S=np.zeros((q,q))
  for g in np.unique(cl):
   idx=cl==g; sg=(Z[idx]*u[idx,None]).sum(0); S+=np.outer(sg,sg)
  fac=G/(G-1)*(n-1)/(n-k)
 V=B@(X.T@Z@ZZinv@S@ZZinv@Z.T@X)@B*fac
 return beta,u,V
d=pd.read_csv('datasets/Q037_weak_iv_cluster.csv'); cl=d.cluster_id
X=sm.add_constant(d[['x','w']]); Z=sm.add_constant(d[['z','w']])
b,u,V=iv_manual(d.y,X,Z,cl)
fs=sm.OLS(d.x,sm.add_constant(d[['z','w']])).fit(cov_type='cluster',cov_kwds={'groups':cl})
fs_class=sm.OLS(d.x,sm.add_constant(d[['z','w']])).fit()
arp=sm.OLS(d.y,sm.add_constant(d[['z','w']])).fit(cov_type='cluster',cov_kwds={'groups':cl})
F_ar=arp.tvalues['z']**2; p_ar=2*stats.t.sf(np.sqrt(F_ar),len(np.unique(cl))-1) # for t with G-1
p_ar_f=stats.f.sf(F_ar,1,len(np.unique(cl))-1)
out={'f_stage1_classical':fs_class.tvalues['z']**2,'beta_2sls':b[0],'se_2sls_cluster':np.sqrt(V[0,0]),'effective_f_cluster':fs.tvalues['z']**2,'ar_f_at_zero':F_ar,'ar_p_at_zero':p_ar,'ar_p_f':p_ar_f,'G':len(np.unique(cl)),'classical_f_p':fs_class.f_pvalue,'cluster_first_stage_p':fs.pvalues['z']}
json.dump(out,open('_metrics_04b.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))
