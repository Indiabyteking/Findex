import pandas as pd,numpy as np,json
d=pd.read_csv('datasets/Q015_jones_kothari_panel.csv')
d['industry']=np.where(d.nnindcd.str[0]=='C',d.nnindcd.str[:2],d.nnindcd.str[0])
d['TA']=d.B002000000-d.C001000000
d=d.sort_values(['stkcd','year']).copy()
for c in ['A001000000','B001100000','A001111000','roa']:
 d['lag_'+c]=d.groupby('stkcd')[c].shift(1)
d['dREV']=d.B001100000-d.lag_B001100000
d['dREC']=d.A001111000-d.lag_A001111000
d['lagA']=d['lag_A001000000']
est=[]; skipped=[]; skipped_small=[]; attempted=0
# 2022 cannot form lag; define eligible base df
elig=d.dropna(subset=['lagA','dREV','dREC','lag_roa','TA'])
print('elig rows',len(elig),'years',elig.year.unique())
for (ind,yr),g in elig.groupby(['industry','year']):
 attempted+=1
 if len(g)<10:
  skipped.append((ind,yr,len(g))); skipped_small.append((ind,yr,len(g))); continue
 X=pd.DataFrame({'invA':1/g.lagA,'dREV':g.dREV/g.lagA,'PPE':g.A001212000/g.lagA})
 Xm=np.column_stack([np.ones(len(g)),X.values])
 y=g.TA/g.lagA
 bm=np.linalg.lstsq(Xm,y,rcond=None)[0]
 # NDA uses dREV-dREC
 Xnda=np.column_stack([np.ones(len(g)),1/g.lagA,(g.dREV-g.dREC)/g.lagA,g.A001212000/g.lagA])
 nda=Xnda@bm
 # Kothari adds lag roa in estimation and NDA
 XK=np.column_stack([Xm,g.lag_roa.values])
 XKnda=np.column_stack([Xnda,g.lag_roa.values])
 bk=np.linalg.lstsq(XK,y,rcond=None)[0]
 ndak=XKnda@bk
 est.append(pd.DataFrame({'stkcd':g.stkcd.values,'year':yr,'DA':y.values-nda,'DAK':y.values-ndak,'high_perf':g.high_perf.values}))
z=pd.concat(est)
print('attempted groups',attempted,'skipped',skipped)
for c in ['DA','DAK']:
 print(c,len(z),z[c].abs().mean(),z[z.high_perf==1][c].abs().mean())
print('groups',z.groupby('year').size().to_dict(),'rows',len(z))
print('skipped all',skipped)
print('est all',list(z.groupby(['stkcd']).size()[:2]))
# highperf count
print('highperf rows',z.high_perf.sum())
# save
out={'groups_estimated':len(est),'groups_skipped':len(skipped),'estimated_rows':len(z),'mod_jones_abs_mean':z.DA.abs().mean(),'kothari_abs_mean':z.DAK.abs().mean(),'highperf_mod_abs_mean':z[z.high_perf==1].DA.abs().mean(),'highperf_kot_abs_mean':z[z.high_perf==1].DAK.abs().mean(),'skipped_detail':skipped,'attempted_groups':attempted}
json.dump(out,open('_metrics_02b.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)

