import pandas as pd,numpy as np,json
from sklearn.metrics import roc_auc_score
from sklearn.neighbors import NearestNeighbors
import statsmodels.api as sm
d=pd.read_csv('datasets/Q077_psm_matching.csv')
X=sm.add_constant(d[['risk_index','lev','size']]); logit=sm.Logit(d.green_cert,X).fit(disp=False); d['ps']=logit.predict(X)
# common support
cmin,cmax=d.loc[d.green_cert==0,'ps'].min(),d.loc[d.green_cert==0,'ps'].max(); tmin,tmax=d.loc[d.green_cert==1,'ps'].min(),d.loc[d.green_cert==1,'ps'].max()
print('ranges',cmin,cmax,tmin,tmax)
treated=d[(d.green_cert==1)&(d.ps>=cmin)&(d.ps<=cmax)].copy(); control=d[(d.green_cert==0)&(d.ps>=tmin)&(d.ps<=tmax)].copy()
print('n treated after CS',len(treated),'controls',len(control))
# nearest 2 controls
nn=NearestNeighbors(n_neighbors=2,algorithm='auto').fit(control[['ps']])
dist,idx=nn.kneighbors(treated[['ps']])
matches=[]; dropped=0
for k,(ds,ii) in enumerate(zip(dist,idx)):
 ok=ds<=.05
 if not ok.any(): dropped+=1; continue
 for j,good in enumerate(ok):
  if good: matches.append((treated.iloc[k].firm_id,control.iloc[ii[j]].firm_id,ds[j]))
M=pd.DataFrame(matches,columns=['t','c','dist']); print('matches',len(M),'unique treated',M.t.nunique(),'dropped',dropped)
# control counts
cc=M.c.value_counts(); ctrl=control.set_index('firm_id').loc[cc.index].copy(); ctrl['w']=cc.values
treat=treated.set_index('firm_id').loc[M.t.unique()]
# ATT weighted
att=treat.cost_spread.mean()-(ctrl.cost_spread*ctrl.w).sum()/ctrl.w.sum()
# SE via weighted regression on unique matched pairs
rows=[]
for fid in treat.index: rows.append({'y':treat.loc[fid,'cost_spread'],'D':1,'w':1})
for fid in ctrl.index: rows.append({'y':ctrl.loc[fid,'cost_spread'],'D':0,'w':ctrl.loc[fid,'w']})
reg=pd.DataFrame(rows); mm=sm.WLS(reg.y,sm.add_constant(reg[['D']]),weights=reg.w).fit(cov_type='HC1')
# SMD risk before
def smd(mt,mc,var_den):
 return (mt-mc)/np.sqrt(var_den)*100
sT=d.loc[d.green_cert==1,'risk_index'].var(ddof=1); sC=d.loc[d.green_cert==0,'risk_index'].var(ddof=1); den=(sT+sC)/2
smd_before=smd(d.loc[d.green_cert==1,'risk_index'].mean(),d.loc[d.green_cert==0,'risk_index'].mean(),den)
# after weighted means; use fixed pre denom
mean_t=treat.risk_index.mean(); mean_c=(ctrl.risk_index*ctrl.w).sum()/ctrl.w.sum(); smd_after=(mean_t-mean_c)/np.sqrt(den)*100
# Rubin B: standardized difference in PS / linear index? use propensity score means with pooled sd (maybe after)
ps_t=treat.ps.mean(); ps_c=(ctrl.ps*ctrl.w).sum()/ctrl.w.sum(); var_ps_t=treat.ps.var(ddof=1); var_ps_c=ctrl.ps.var(ddof=1)
B=100*abs(ps_t-ps_c)/np.sqrt((var_ps_t+var_ps_c)/2)
out={'naive_spread_diff':d.loc[d.green_cert==1,'cost_spread'].mean()-d.loc[d.green_cert==0,'cost_spread'].mean(),'ps_roc_auc':roc_auc_score(d.green_cert,d.ps),'smd_risk_before_pct':smd_before,'smd_risk_after_pct':smd_after,'rubin_b':B,'psm_att':att,'psm_att_se':mm.bse['D'],'n_treated_cs':len(treated),'n_matches':len(M),'n_unique_control':len(ctrl)}
json.dump(out,open('_metrics_08d.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
