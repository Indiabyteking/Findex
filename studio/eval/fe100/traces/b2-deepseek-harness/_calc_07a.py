import pandas as pd,numpy as np,json,statsmodels.api as sm
d=pd.read_csv('datasets/Q061_decile_sort.csv')
# sort each month into deciles on anom_score (1 lowest)
rows=[]
for m,g in d.groupby('month'):
 g=g.dropna(subset=['anom_score','ret_ex','me']).copy()
 # rank method; qcut
 g['dec']=pd.qcut(g.anom_score,10,labels=False,duplicates='drop')+1
 # EW/VW
 for dec,gg in g.groupby('dec'):
  w=gg.me/gg.me.sum()
  rows.append({'month':m,'dec':dec,'ew':gg.ret_ex.mean(),'vw':np.sum(w*gg.ret_ex)})
p=pd.DataFrame(rows)
ew=p.pivot(index='month',columns='dec',values='ew'); vw=p.pivot(index='month',columns='dec',values='vw')
ewhl=ew[10]-ew[1]; vwhl=vw[10]-vw[1]
# factors
f=d.groupby('month')[['mkt_rf','smb','hml']].first()
def reg(y,lags):
 X=sm.add_constant(f.loc[y.index])
 r=sm.OLS(y,X).fit(cov_type='HAC',cov_kwds={'maxlags':lags})
 return r.params['const'],r.tvalues['const'],r
res={}
for lags in [1,2,3,4,6,8,12]:
 a,t,_=reg(ewhl,lags); b,t2,_=reg(vwhl,lags)
 res[lags]=(a,t,b,t2)
print('means',ewhl.mean(),vwhl.mean(),'n',len(ewhl))
for l,val in res.items(): print('lags',l,val)
# use lags 4
a,t,_,_=res[4]; b,t2,_,_=res[4]
out={'ew_hl_ret':ewhl.mean(),'ew_hl_alpha':a,'ew_hl_alpha_t':t,'vw_hl_ret':vwhl.mean(),'vw_hl_alpha':b,'vw_hl_alpha_t':t2,'n':len(ewhl),'n_per_month':p.groupby('month').size().min()}
json.dump(out,open('_metrics_07a.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
