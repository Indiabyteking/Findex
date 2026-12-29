import pandas as pd,numpy as np,statsmodels.api as sm
d=pd.read_csv('datasets/Q069_event_nonparam.csv')
# compute AR for all days per firm, estimation market model
rows=[]
for fid,g in d.groupby('firm_id'):
 e=g[(g.rel_day>=-130)&(g.rel_day<=-15)]; m=sm.OLS(e.ret,sm.add_constant(e[['mkt_rf']])).fit()
 g=g.copy(); g['ar']=g.ret-m.predict(sm.add_constant(g[['mkt_rf']])).values
 rows.append(g)
a=pd.concat(rows)
# ranks per firm over full 136 days
a['rank']=a.groupby('firm_id').ar.rank(method='average')
L=a.groupby('firm_id').size().iloc[0]
print('L',L,'meanrank',(L+1)/2)
# daily mean rank deviation
dmd=a.groupby('rel_day')['rank'].mean()-(L+1)/2
# check all days vs estimation only
print(dmd.loc[-5:5])
# S_K as std of daily mean deviations over estimation days? or all days
for desc,series in [('all',dmd),('est',dmd.loc[-130:-15])]:
 S=series.std(ddof=0)
 print(desc,'S',S,'SK ddof1',series.std(ddof=1))
 # window avg
 avg=dmd.loc[-1:1].mean(); z=np.sqrt(a.firm_id.nunique())*avg/S
 print('avg',avg,'z',z,'sumvariant',np.sqrt(a.firm_id.nunique())*dmd.loc[-1:1].sum()/(np.sqrt(3)*S))
# Cowan daily signs
a['pos']=a.ar>0
print('event positive daily',a[a.rel_day.between(-1,1)].pos.mean(),'est',a[a.rel_day.between(-130,-15)].pos.mean())
# CAR positive 17/45; daily pooled positive
print('daily pooled',a[a.rel_day.between(-1,1)].pos.sum(),len(a[a.rel_day.between(-1,1)]))
