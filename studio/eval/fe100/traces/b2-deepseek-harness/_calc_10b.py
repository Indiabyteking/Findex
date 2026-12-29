import pandas as pd,numpy as np,json,statsmodels.api as sm
from arch import arch_model
from statsmodels.stats.diagnostic import het_arch
d=pd.read_csv('datasets/Q096_gjr_egarch.csv'); y=d.ret_pct
# mean residual constant
m=sm.OLS(y,sm.add_constant(np.ones(len(y)))).fit(); pre_lm=het_arch(m.resid,nlags=4)
print('pre',pre_lm[0],pre_lm[1])
g=arch_model(y,mean='Constant',vol='GARCH',p=1,o=1,q=1,dist='normal').fit(disp='off')
e=arch_model(y,mean='Constant',vol='EGARCH',p=1,o=1,q=1,dist='normal').fit(disp='off')
print('GJR params',g.params); print('EG params',e.params)
print('gjr std',g.std_resid.head()); post=het_arch(g.std_resid.values,nlags=4); print('post',post)
# NIC
om=g.params['omega']; al=g.params['alpha[1]']; ga=g.params['gamma[1]']; be=g.params['beta[1]']
pos=om+4*al+be; neg=om+4*al+4*ga+be
# EGARCH ratio: exp(gamma*(-2) + ...?) log var diff for z=-2 vs +2: alpha terms same, beta*log(1)=0, gamma*(-2-2)= -4 gamma
# if gamma negative, exp(-4 gamma)>1
ratio_e=np.exp(-4*e.params['gamma[1]'])
out={'pre_arch_lm':pre_lm[0],'gjr_gamma':ga,'gjr_persistence':al+.5*ga+be,'gjr_nic_ratio':neg/pos,'egarch_gamma':e.params['gamma[1]'],'egarch_nic_ratio':ratio_e,'post_arch_lm_p':post[1]}
json.dump(out,open('_metrics_10b.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
