import pandas as pd,numpy as np,json
from arch import arch_model
from scipy.optimize import minimize
from scipy.stats import norm,chi2
d=pd.read_csv('datasets/Q099_dcc_var_backtest.csv')
# univariate GARCH normal
m1=arch_model(d.r_eq,mean='Constant',vol='GARCH',p=1,q=1,dist='normal').fit(disp='off')
m2=arch_model(d.r_bond,mean='Constant',vol='GARCH',p=1,q=1,dist='normal').fit(disp='off')
z=np.column_stack([m1.std_resid.values,m2.std_resid.values]); sig=np.column_stack([m1.conditional_volatility.values,m2.conditional_volatility.values])
T=len(z); Qbar=np.cov(z.T,bias=True)
def dcc_nll(par):
 a,b=par
 if a<0 or b<0 or a+b>=.99: return 1e10
 Q=Qbar.copy(); ll=0
 for t in range(1,T):
  zz=z[t-1][:,None]@z[t-1][None,:]
  Q=(1-a-b)*Qbar+a*zz+b*Q
  R=Q/np.sqrt(np.outer(np.diag(Q),np.diag(Q)))
  try:
   sign,logdet=np.linalg.slogdet(R)
   if sign<=0: return 1e10
   ll += -0.5*(logdet + z[t]@np.linalg.solve(R,z[t]) - z[t]@z[t])
  except: return 1e10
 return -ll
res=minimize(dcc_nll,[0.05,0.90],method='Nelder-Mead',options={'maxiter':2000,'xatol':1e-9,'fatol':1e-9})
a,b=res.x
print('dcc',a,b,res.fun,res.success)
# compute R_t for each t (using z_{t-1}); also t=0 use Qbar corr
Q=Qbar.copy(); Rh=[]
for t in range(T):
 if t>0:
  zz=z[t-1][:,None]@z[t-1][None,:]; Q=(1-a-b)*Qbar+a*zz+b*Q
 R=Q/np.sqrt(np.outer(np.diag(Q),np.diag(Q)))
 Rh.append(R)
Rh=np.array(Rh)
w=np.array([.6,.4])
# portfolio conditional var
port_var=w[0]**2*sig[:,0]**2+w[1]**2*sig[:,1]**2+2*w[0]*w[1]*sig[:,0]*sig[:,1]*Rh[:,0,1]
mu_p=m1.params['mu']*w[0]+m2.params['mu']*w[1]
vaR95=mu_p+norm.ppf(.05)*np.sqrt(port_var)
ret_p=w[0]*d.r_eq.values+w[1]*d.r_bond.values
breach=(ret_p<vaR95); rate=breach.mean()*100
x=breach.sum(); n=len(ret_p); p0=.05
# kupiec
lr=-2*(np.log((1-p0)**(n-x)*p0**x)-np.log((1-x/n)**(n-x)*(x/n)**x))
pv=chi2.sf(lr,1)
# static 99
mu0=ret_p.mean(); sd0=ret_p.std(ddof=1); var99=mu0+norm.ppf(.01)*sd0; breach99=(ret_p<var99).mean()*100
out={'calm_sample_corr':d[d.regime=='calm'][['r_eq','r_bond']].corr().iloc[0,1],'crisis_sample_corr':d[d.regime=='crisis'][['r_eq','r_bond']].corr().iloc[0,1],'dcc_a':a,'dcc_b':b,'dcc95_breach_pct':rate,'dcc95_kupiec_p':pv,'static99_breach_pct':breach99,'n_breach':int(x),'n':n}
json.dump(out,open('_metrics_10d.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
