import pandas as pd,numpy as np,json,pyhdfe,statsmodels.api as sm
d=pd.read_csv('datasets/Q058_ritest_did.csv')
# FE residualize D,y by firm,year
ids=d[['firm_id','year']].values
a=pyhdfe.create(ids); Rt=a.residualize(d[['y','D']].values); yr=Rt[:,0]; Dr=Rt[:,1]
beta=Dr@yr/(Dr@Dr)
# HC1 and cluster SE
X=Dr[:,None]; u=yr-X*beta; n=len(d); k=1
B=np.linalg.inv(X.T@X); S=(X*u[:,None]).T@(X*u[:,None]); Vh=B@S@B*n/(n-k)
# cluster
cl=d.prov_id.values; G=len(np.unique(cl)); Scl=np.zeros((1,1))
for g in np.unique(cl):
 idx=cl==g; sg=(X[idx]*u[idx]).sum(0); Scl+=np.outer(sg,sg)
Vcl=B@Scl@B*G/(G-1)*(n-1)/(n-k)
# randomization: provinces treat exactly 3, assign D years>=2024
provs=d.prov_id.unique(); rng=np.random.default_rng(202604)
Bcnt=500; betas=[]
# precompute D0 for year>=2024 and province indicators; residualize each
post=(d.year>=2024).astype(float).values
for b in range(Bcnt):
 tr=rng.choice(provs,size=3,replace=False)
 Dperm=(d.prov_id.isin(tr).values.astype(float))*post
 # residualize with pyhdfe
 # need use same ids
 Rp=a.residualize(np.column_stack([Dperm]))
 bp=Rp[:,0]@yr/(Rp[:,0]@Rp[:,0])
 betas.append(bp)
betas=np.array(betas)
# p two-sided using absolute; include observed
p_abs=(1+np.sum(np.abs(betas)>=abs(beta)))/(Bcnt+1)
p_greater=(1+np.sum(betas>=beta))/(Bcnt+1)
print('beta',beta,'HC1',np.sqrt(Vh[0,0]),'p',2*statsmodels_p if False else '', 'cl',np.sqrt(Vcl[0,0]),'RI abs',p_abs,'greater',p_greater,'mean',betas.mean(),'minmax',betas.min(),betas.max())
out={'did_coef':beta,'hc1_se':np.sqrt(Vh[0,0]),'hc1_p':2*np.sqrt(0) if False else None,'prov_cluster_se':np.sqrt(Vcl[0,0]),'ri_two_sided_p':p_abs}
# HC1 p using t/normal
out['hc1_p']=2*(1-__import__('scipy').stats.norm.cdf(abs(beta/np.sqrt(Vh[0,0]))))
json.dump(out,open('_metrics_06c.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
