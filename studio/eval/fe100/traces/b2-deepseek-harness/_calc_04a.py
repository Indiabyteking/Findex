import pandas as pd,numpy as np,json,statsmodels.api as sm
from scipy import stats

def iv_manual(y,X,Z,cluster=None,scale='HC1'):
    X=np.asarray(X,float); Z=np.asarray(Z,float); y=np.asarray(y,float)
    n,k=X.shape; q=Z.shape[1]
    ZZinv=np.linalg.pinv(Z.T@Z); PZX=Z@ZZinv@Z.T@X
    A=X.T@PZX
    beta=np.linalg.solve(A,X.T@Z@ZZinv@Z.T@y)
    u=y-X@beta
    B=np.linalg.inv(A)
    if cluster is None:
        Gmat=Z*u[:,None]
        S=Gmat.T@Gmat
        fac=n/(n-k)
    else:
        cl=np.asarray(cluster)
        G=len(np.unique(cl)); S=np.zeros((q,q))
        for g in np.unique(cl):
            idx=cl==g; sg=(Z[idx]*u[idx,None]).sum(0); S+=np.outer(sg,sg)
        fac=G/(G-1)*(n-1)/(n-k)
    V=B@(X.T@Z@ZZinv@S@ZZinv@Z.T@X)@B*fac
    return beta,u,V

def first_stage_robust(y,x,Z,cluster=None,HC1=True):
    # y first stage variable, x regressors matrix incl const
    m=sm.OLS(y,x).fit(cov_type='cluster' if cluster is not None else 'HC1',cov_kwds={'groups':cluster} if cluster is not None else None)
    return m
# Q034
d=pd.read_csv('datasets/Q034_forbidden_reg.csv')
ols=sm.OLS(d.y,sm.add_constant(d[['D','w']])).fit(cov_type='HC1')
forb=sm.OLS(d.y,sm.add_constant(d[['p_hat_probit','w']])).fit(cov_type='HC1')
# 2sls z
Xz=sm.add_constant(d[['D','w']]); Zz=sm.add_constant(d[['z','w']])
bz,uz,Vz=iv_manual(d.y,Xz,Zz)
# 2sls p_hat instrument
Xp=sm.add_constant(d[['D','w']]); Zp=sm.add_constant(d[['p_hat_probit','w']])
bp,up,Vp=iv_manual(d.y,Xp,Zp)
fsz=sm.OLS(d.D,sm.add_constant(d[['z','w']])).fit(cov_type='HC1')
fsp=sm.OLS(d.D,sm.add_constant(d[['p_hat_probit','w']])).fit(cov_type='HC1')
out={'Q034':{'beta_ols':ols.params['D'],'beta_forbidden':forb.params['p_hat_probit'],'gamma_w_forbidden':forb.params['w'],'beta_2sls_linear':bz[0],'se_2sls_linear':np.sqrt(Vz[0,0]),'beta_wooldridge_iv':bp[0],'se_wooldridge_iv':np.sqrt(Vp[0,0]),'f_z':fsz.tvalues['z']**2,'f_p':fsp.tvalues['p_hat_probit']**2}}
# Q036
d=pd.read_csv('datasets/Q036_dwh_trap.csv')
ols=sm.OLS(d.y,sm.add_constant(d[['x','w']])).fit(cov_type='HC1')
def dwh(z):
    X=sm.add_constant(d[['x','w']]); Z=sm.add_constant(d[[z,'w']])
    b,u,V=iv_manual(d.y,X,Z)
    fs=sm.OLS(d.x,sm.add_constant(d[[z,'w']])).fit(cov_type='HC1')
    vhat=fs.resid
    aux=sm.OLS(d.y,sm.add_constant(pd.DataFrame({'x':d.x,'w':d.w,'vhat':vhat}))).fit(cov_type='HC1')
    return b[0],fs.tvalues[z]**2,aux.tvalues['vhat']**2,aux.pvalues['vhat'],np.sqrt(V[0,0])
b_valid,f_valid,dwh_valid,pvvalid,se_valid=dwh('z_valid')
b_bad,f_bad,dwh_bad,pbad,se_bad=dwh('z_contaminated')
out['Q036']={'beta_ols':ols.params['x'],'beta_2sls_valid':b_valid,'f_stage1_valid':f_valid,'dwh_f_valid':dwh_valid,'beta_2sls_bad':b_bad,'f_stage1_bad':f_bad,'dwh_f_bad':dwh_bad,'dwh_p_bad':pbad,'se_valid':se_valid,'se_bad':se_bad}
print(json.dumps(out,indent=2,default=float))
json.dump(out,open('_metrics_04a.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)


