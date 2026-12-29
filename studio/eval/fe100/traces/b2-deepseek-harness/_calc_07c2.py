import pandas as pd,numpy as np,json,statsmodels.api as sm
from scipy import stats
t=pd.read_csv('datasets/Q063_test_portfolios.csv').set_index('month')
ports=['P1','P2','P3','P4','P5','P6']; factors=['mkt','smb','hml']
T=len(t); N=len(ports); K=len(factors)
alphas=[]; resid=[]
X=sm.add_constant(t[factors])
for p in ports:
 m=sm.OLS(t[p],X).fit(); alphas.append(m.params['const']); resid.append(m.resid.values)
alphas=np.array(alphas); E=np.column_stack(resid); Sigma=E.T@E/T
f=t[factors].values; fbar=f.mean(0); Omega=(f-fbar).T@(f-fbar)/T
quad=float(alphas@np.linalg.inv(Sigma)@alphas)
sharpe=float(fbar@np.linalg.inv(Omega)@fbar)
grs=(T-N-K)/N*quad/(1+sharpe)
pval=stats.f.sf(grs,N,T-N-K)
out={'smb_mean':json.load(open('_metrics_07c1.json',encoding='utf-8'))['smb_mean'],'hml_mean':json.load(open('_metrics_07c1.json',encoding='utf-8'))['hml_mean'],'grs_f':grs,'grs_df2':T-N-K,'grs_p':pval,'mean_abs_alpha':np.mean(np.abs(alphas)),'factor_max_sharpe_sq':sharpe,'alphas':alphas.tolist(),'quad':quad}
json.dump(out,open('_metrics_07c.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
