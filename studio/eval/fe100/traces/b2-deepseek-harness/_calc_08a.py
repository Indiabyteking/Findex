import pandas as pd,numpy as np,json,statsmodels.api as sm
from scipy.stats import norm
from sklearn.metrics import roc_auc_score
d=pd.read_csv('datasets/Q072_logit_probit.csv')
X=sm.add_constant(d[['lev','roa','size']]); y=d.default_flag
lpm=sm.OLS(y,X).fit(cov_type='HC1'); pred=lpm.predict(X)
logit=sm.Logit(y,X).fit(disp=False,cov_type='HC1',maxiter=1000); probit=sm.Probit(y,X).fit(disp=False,cov_type='HC1',maxiter=1000)
# AME
pl=logit.predict(X); pp=probit.predict(X)
ame_l=(pl*(1-pl)*logit.params['lev']).mean(); ame_p=(norm.pdf(probit.predict(X,linear=True))*probit.params['lev']).mean()
ph=logit.predict(X); phat=logit.predict(X); sens=((ph>=.5)&(y==1)).sum()/(y==1).sum()
out={'lpm_lev_coef':lpm.params['lev'],'lpm_oob_count':int(((pred<0)|(pred>1)).sum()),'logit_lev_coef':logit.params['lev'],'probit_lev_coef':probit.params['lev'],'coef_scale_ratio':logit.params['lev']/probit.params['lev'],'logit_lev_ame':ame_l,'probit_lev_ame':ame_p,'logit_roc_auc':roc_auc_score(y,logit.predict(X)),'logit_sens_05':sens,'n_default':int(y.sum()),'n':len(d)}
json.dump(out,open('_metrics_08a.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
