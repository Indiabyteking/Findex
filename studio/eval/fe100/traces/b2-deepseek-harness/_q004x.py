import pandas as pd,numpy as np
from scipy import stats
d=pd.read_csv('datasets/Q004_small_sample_ttest.csv')
x1=d.loc[d.PhD_CEO==1,'alpha_ret']; x0=d.loc[d.PhD_CEO==0,'alpha_ret']
F=x1.var(ddof=1)/x0.var(ddof=1); df1=len(x1)-1; df0=len(x0)-1
print('F',F,'df',df1,df0,'p',2*min(stats.f.cdf(F,df1,df0),stats.f.sf(F,df1,df0)))
print('group',x1.mean(),x1.std(ddof=1),len(x1),x0.mean(),x0.std(ddof=1),len(x0))
# 95 CI Welch/pooled
for name,x,y in [('pooled',x1,x0)]:
    pass
diff=x1.mean()-x0.mean(); v1=x1.var(ddof=1); v0=x0.var(ddof=1); n1=len(x1);n0=len(x0)
sew=np.sqrt(v1/n1+v0/n0); dfw=(v1/n1+v0/n0)**2/((v1/n1)**2/(n1-1)+(v0/n0)**2/(n0-1))
print('sew',sew,'CI',diff-stats.t.ppf(.975,dfw)*sew,diff+stats.t.ppf(.975,dfw)*sew)
sp=np.sqrt(((n1-1)*v1+(n0-1)*v0)/(n1+n0-2)); sep=sp*np.sqrt(1/n1+1/n0)
print('sep',sep,'CI',diff-stats.t.ppf(.975,n1+n0-2)*sep,diff+stats.t.ppf(.975,n1+n0-2)*sep, 'tcrit', stats.t.ppf(.975,n1+n0-2))
