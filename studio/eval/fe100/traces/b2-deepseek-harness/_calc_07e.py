import pandas as pd,numpy as np,json,statsmodels.api as sm
d=pd.read_csv('datasets/Q067_event_models.csv')
est=d[(d.rel_day>=-140)&(d.rel_day<=-20)]
# constant mean
cm=est.groupby('firm_id').ret.mean()
# market and ff3 estimate per firm and event AR
res_cm=[]; res_mm=[]; res_ff3=[]; bars={}; ff3_sar={}; ff3_ar={}
for fid,g in d.groupby('firm_id'):
 e=est[est.firm_id==fid]
 # constant
 ar_cm=g.ret-cm[fid]
 res_cm.append(ar_cm)
 # market
 Xe=sm.add_constant(e[['mkt_rf']]); mm=sm.OLS(e.ret,Xe).fit(); Xg=sm.add_constant(g[['mkt_rf']])
 ar_mm=g.ret.values-mm.predict(Xg).values
 res_mm.append(pd.Series(ar_mm,index=g.index))
 # ff3
 Xe=sm.add_constant(e[['mkt_rf','smb','hml']]); fm=sm.OLS(e.ret,Xe).fit(); Xg=sm.add_constant(g[['mkt_rf','smb','hml']])
 pred=fm.predict(Xg).values; ar=g.ret.values-pred
 ars=pd.Series(ar,index=g.rel_day.values)
 ff3_ar[fid]=ars
 sigma=np.sqrt(np.sum(fm.resid**2)/(len(e)-4))
 ff3_sar[fid]=ars/sigma
 # bhar -5..5
 win=g[(g.rel_day>=-5)&(g.rel_day<=5)].sort_values('rel_day')
 actual=np.prod(1+win.ret.values)-1
 expected=np.prod(1+fm.predict(sm.add_constant(win[['mkt_rf','smb','hml']])).values)-1
 bars[fid]=actual-expected
# assemble
ar_cm=pd.concat(res_cm,axis=1); ar_mm=pd.concat(res_mm,axis=1)
# align indices? d has MultiIndex order; use groupby
def mean_by_day(df):
 return df.groupby(df['rel_day'] if 'rel_day' in df else None).mean()
# easier build arrays
ar_cm_df=d[['firm_id','rel_day']].copy(); ar_cm_df['ar']=pd.concat(res_cm).values
ar_mm_df=d[['firm_id','rel_day']].copy(); ar_mm_df['ar']=pd.concat(res_mm).values
# CAAR -1,1
caar_cm=ar_cm_df[ar_cm_df.rel_day.between(-1,1)].groupby('firm_id').ar.sum().mean()
caar_mm=ar_mm_df[ar_mm_df.rel_day.between(-1,1)].groupby('firm_id').ar.sum().mean()
# ff3 event
ff3=pd.DataFrame({fid:s for fid,s in ff3_ar.items()})
# rows index rel_day, but each series index rel_day; DataFrame alignment
ff3=ff3.reindex(sorted(d.rel_day.unique()))
aar_m2=ff3.loc[-2].mean()
sar_m2=np.array([ff3_sar[fid].loc[-2] for fid in ff3_sar])
bmp_t=sar_m2.mean()/(sar_m2.std(ddof=1)/np.sqrt(len(sar_m2)))
caar11=ff3.loc[-5:5].sum(axis=0).mean()
bhar11=np.mean(list(bars.values()))
out={'caar3_const_mean':caar_cm,'caar3_market':caar_mm,'ff3_aar_m2':aar_m2,'ff3_aar_m2_t':bmp_t,'ff3_caar11':caar11,'ff3_bhar11':bhar11,'n':36,'sigma_m2':np.std(sar_m2,ddof=1)}
json.dump(out,open('_metrics_07e.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)

