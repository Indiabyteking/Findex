import pandas as pd,numpy as np,json,pyhdfe
from scipy import stats
d=pd.read_csv('datasets/Q058_ritest_did.csv'); ids=d[['firm_id','year']].values; a=pyhdfe.create(ids)
post=(d.year>=2024).astype(float).values; provs=d.prov_id.unique()
# y residual
yr=a.residualize(d.y.values[:,None])[:,0]
# base residualized vectors for each province*post
base=[]
for p in provs:
 v=((d.prov_id==p).values.astype(float)*post)[:,None]
 base.append(a.residualize(v)[:,0])
base=np.array(base)
# observed D uses 3 treated provinces; infer from D in data
obsprov=sorted(d.loc[d.D==1,'prov_id'].unique()); print('obsprov',obsprov)
Dr=base[[list(provs).index(p) for p in obsprov]].sum(0)
beta=Dr@yr/(Dr@Dr); u=yr-beta*Dr
# HC1
B=1/(Dr@Dr); S=(Dr*u)**2; Vh=B*S.sum()*B*len(d)/(len(d)-1)
# cluster
cl=d.prov_id.values; G=len(np.unique(cl)); Scl=0
for g in np.unique(cl):
 idx=cl==g; sg=(Dr[idx]*u[idx]).sum(); Scl+=sg*sg
Vcl=B*Scl*B*G/(G-1)*(len(d)-1)/(len(d)-1)
# RI exactly 3 provinces, seed
rng=np.random.default_rng(202604); Bcnt=500; betas=[]
for b in range(Bcnt):
 tr=rng.choice(len(provs),size=3,replace=False)
 Dp=base[tr].sum(0); betas.append(Dp@yr/(Dp@Dp))
betas=np.array(betas)
p_abs=(1+np.sum(np.abs(betas)>=abs(beta)))/(Bcnt+1)
p_greater=(1+np.sum(betas>=beta))/(Bcnt+1)
print('beta',beta,'se_hc1',np.sqrt(Vh),'p_hc1',2*(1-stats.norm.cdf(abs(beta/np.sqrt(Vh)))),'se_cl',np.sqrt(Vcl),'ri',p_abs,'greater',p_greater,'range',betas.min(),betas.max())
out={'did_coef':beta,'hc1_se':np.sqrt(Vh),'hc1_p':2*(1-stats.norm.cdf(abs(beta/np.sqrt(Vh)))),'prov_cluster_se':np.sqrt(Vcl),'ri_two_sided_p':p_abs}
json.dump(out,open('_metrics_06c.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
