import pandas as pd,numpy as np,json,statsmodels.api as sm
from scipy import stats

def cluster_S(Z,u,cl,q):
    S=np.zeros((q,q)); G=len(np.unique(cl)); n=len(u)
    for g in np.unique(cl):
        idx=cl==g; sg=(Z[idx]*u[idx,None]).sum(0); S+=np.outer(sg,sg)
    return S
def betas(X,Z,y,W=None):
    if W is None: W=np.linalg.pinv(Z.T@Z)
    XZ=X.T@Z
    A=XZ@W@Z.T@X
    b=np.linalg.solve(A,XZ@W@Z.T@y)
    return b
d=pd.read_csv('datasets/Q039_sargan_vs_hansenj.csv'); cl=d.cluster_id; n=len(d)
out={}
for name,zs in [('z1z2',['z1','z2']),('z1z3',['z1','z3'])]:
    X=sm.add_constant(d[['x','w']]); Z=sm.add_constant(d[zs+['w']]); Zv=Z.values; Xv=X.values; y=d.y.values
    b=betas(Xv,Zv,y); u=y-Xv@b
    # sargan
    aux=sm.OLS(u,Z).fit(); sar=n*aux.rsquared
    # cluster S at b, two step
    S1=cluster_S(Zv,u,cl,Zv.shape[1])
    # finite sample maybe
    S1f=S1*(len(np.unique(cl))/(len(np.unique(cl))-1))*(len(y)-1)/(len(y)-Xv.shape[1])
    b2=betas(Xv,Zv,y,np.linalg.inv(S1f)); u2=y-Xv@b2
    S2=cluster_S(Zv,u2,cl,Zv.shape[1]); S2f=S2*(len(np.unique(cl))/(len(np.unique(cl))-1))*(len(y)-1)/(len(y)-Xv.shape[1])
    gsum=Zv.T@u2
    J=gsum@np.linalg.inv(S2f)@gsum
    J_nofac=gsum@np.linalg.inv(S2)@gsum
    out[name]={'beta':b[0],'sargan':sar,'sargan_p':stats.chi2.sf(sar,1),'hansen_j':J,'hansen_p':stats.chi2.sf(J,1),'hansen_j_nofac':J_nofac,'beta2':b2[0],'J_df':Z.shape[1]-X.shape[1]}
print(json.dumps(out,indent=2,default=float))
json.dump(out,open('_metrics_04c.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)

