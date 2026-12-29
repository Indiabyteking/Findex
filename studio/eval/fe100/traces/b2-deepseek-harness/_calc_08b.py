import pandas as pd,numpy as np,json
from scipy.stats import norm
from scipy.optimize import minimize
import statsmodels.api as sm
# custom
class CensoredModel:
 def __init__(self,y,X,censored,c,trunc=False): self.y=y; self.X=X; self.cens=censored; self.c=c; self.trunc=trunc
 def nll(self,par):
  b=par[:-1]; s=np.exp(par[-1]); mu=self.X@b
  if self.trunc:
   ll=-np.log(s)+norm.logpdf((self.y-mu)/s)-norm.logcdf((self.c-mu)/s)
  else:
   ll=np.where(self.cens, norm.logcdf((self.c-mu)/s), -np.log(s)+norm.logpdf((self.y-mu)/s))
  return -np.sum(ll)
 def fit(self):
  b0=np.linalg.lstsq(self.X,self.y,rcond=None)[0]; p0=np.r_[b0,np.log(np.std(self.y-self.X@b0))]
  r=minimize(self.nll,p0,method='BFGS',options={'maxiter':2000,'gtol':1e-8})
  # numerical Hessian
  n=len(r.x); H=np.zeros((n,n)); eps=1e-4
  for i in range(n):
   for j in range(n):
    ei=np.zeros(n);ej=np.zeros(n);ei[i]=eps;ej[j]=eps
    H[i,j]=(self.nll(r.x+ei+ej)-self.nll(r.x+ei-ej)-self.nll(r.x-ei+ej)+self.nll(r.x-ei-ej))/(4*eps*eps)
  V=np.linalg.inv(H)
  return r.x,np.sqrt(np.diag(V)),r
# Tobit
d=pd.read_csv('datasets/Q074_censor_tobit.csv'); X=sm.add_constant(d[['roe']]); y=d.salary_cens.values; cens=(y>=1500).astype(bool)
m=CensoredModel(y,X.values,cens,1500); par,se,r=m.fit(); print('tobit',par[:-1],se[:-1],'sigma',np.exp(par[-1]),'n',len(d),'cens',cens.sum())
# trunc
d2=pd.read_csv('datasets/Q074_upper_trunc.csv'); X2=sm.add_constant(d2[['roe']]); y2=d2.salary_trunc.values
ols=sm.OLS(y2,X2).fit(); print('ols',ols.params['roe'],ols.bse['roe'],'n',len(d2))
m2=CensoredModel(y2,X2.values,np.zeros(len(d2),bool),1500,trunc=True); par2,se2,r2=m2.fit(); print('trunc',par2[:-1],se2[:-1],'sigma',np.exp(par2[-1]))
out={'tobit_roe_coef':par[1],'tobit_roe_se':se[1],'trunc_n':len(d2),'ols_trunc_coef':ols.params['roe'],'truncreg_roe_coef':par2[1],'truncreg_roe_se':se2[1],'ols_bias_pct':(ols.params['roe']-par2[1])/par2[1]*100,'tobit_sigma':np.exp(par[-1]),'trunc_sigma':np.exp(par2[-1]),'n_cens':int(cens.sum())}
json.dump(out,open('_metrics_08b.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
