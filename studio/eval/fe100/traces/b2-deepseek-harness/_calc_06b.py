import pandas as pd,numpy as np,pyhdfe,statsmodels.api as sm,json
d=pd.read_csv('datasets/Q056_iv_did.csv')
ids=d[['city_id','year']].values
a=pyhdfe.create(ids); cols=['y','D','x_ctrl','z_post']; R=a.residualize(d[cols].values)
dr=pd.DataFrame(R,columns=cols)
cl=d.city_id
ols=sm.OLS(dr.y,sm.add_constant(dr[['D','x_ctrl']])).fit(cov_type='cluster',cov_kwds={'groups':cl})
# first stage
fs=sm.OLS(dr.D,sm.add_constant(dr[['z_post','x_ctrl']])).fit(cov_type='cluster',cov_kwds={'groups':cl})
# reduced form
rf=sm.OLS(dr.y,sm.add_constant(dr[['z_post','x_ctrl']])).fit(cov_type='cluster',cov_kwds={'groups':cl})
# 2sls manual
X=sm.add_constant(dr[['D','x_ctrl']]); Z=sm.add_constant(dr[['z_post','x_ctrl']])
# just-identified 2sls
import statsmodels.api as sm
Xv=X.values; Zv=Z.values; y=dr.y.values
b=np.linalg.solve(Xv.T@Zv@np.linalg.inv(Zv.T@Zv)@Zv.T@Xv, Xv.T@Zv@np.linalg.inv(Zv.T@Zv)@Zv.T@y)
u=y-Xv@b
# cluster V for 2sls
n,k=Xv.shape; B=np.linalg.inv(Xv.T@Zv@np.linalg.inv(Zv.T@Zv)@Zv.T@Xv); S=np.zeros((Zv.shape[1],Zv.shape[1]))
for g in np.unique(cl):
 idx=cl==g; sg=(Zv[idx]*u[idx,None]).sum(0); S+=np.outer(sg,sg)
V=B@(Xv.T@Zv@np.linalg.inv(Zv.T@Zv)@S@np.linalg.inv(Zv.T@Zv)@Zv.T@Xv)@B*len(np.unique(cl))/(len(np.unique(cl))-1)*(n-1)/(n-k)
# DWH control function
v=fs.resid
aux=sm.OLS(dr.y,sm.add_constant(pd.DataFrame({'D':dr.D,'x':dr.x_ctrl,'v':v}))).fit(cov_type='cluster',cov_kwds={'groups':cl})
out={'naive_twfe_coef':ols.params['D'],'first_stage_f':fs.tvalues['z_post']**2,'reduced_form_coef':rf.params['z_post'],'iv_did_coef':b[1],'iv_did_se':np.sqrt(V[1,1]),'dwh_p':aux.pvalues['v'],'iv_first_f':fs.tvalues['z_post']**2,'dwh_t':aux.tvalues['v'],'naive_se':ols.bse['D']}
json.dump(out,open('_metrics_06b.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))
