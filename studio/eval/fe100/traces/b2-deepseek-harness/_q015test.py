import pandas as pd,numpy as np
d=pd.read_csv('datasets/Q015_jones_kothari_panel.csv')
d['industry']=np.where(d.nnindcd.str[0]=='C',d.nnindcd.str[:2],d.nnindcd.str[0])
d['TA']=d.B002000000-d.C001000000
# sort, lag
d=d.sort_values(['stkcd','year']).copy()
d['lagA']=d.groupby('stkcd').A001000000.shift(1)
d['lagREV']=d.groupby('stkcd').B001100000.shift(1)
d['lagREC']=d.groupby('stkcd').A001111000.shift(1)
d['lagROA']=d.groupby('stkcd').roa.shift(1)
d['dREV']=d.B001100000-d.lagREV
d['dREC']=d.A001111000-d.lagREC
# regression per ind-year, no intercept
def run(df,model,roacol=None):
 res=[]
 for (ind,yr),g in df.groupby(['industry','year']):
  g=g.dropna(subset=['lagA','dREV','TA','lagREC']+( [roacol] if roacol else []))
  if len(g)<10: continue
  y=g.TA/g.lagA
  X=pd.DataFrame({'invA':1/g.lagA,'dREV':g.dREV/g.lagA,'PPE':g.A001212000/g.lagA})
  if model=='mod': X['exREC']=g.dREC/g.lagA
  if model=='koth': X['ROA']=g[roacol]
  Xv=np.column_stack([np.ones(len(g)),X.values])
  b=np.linalg.lstsq(Xv,y.values,rcond=None)[0]
  nda=Xv@b
  res.append(pd.DataFrame({'stkcd':g.stkcd.values,'year':yr,'DA':y.values-nda,'high_perf':g.high_perf.values}))
 return pd.concat(res)
# mod jones with dREV-dREC in estimation (standard modified)
mj=run(d,'mod'); kj=run(d,'koth','roa'); kl=run(d,'koth','lagROA'); bj=run(d,'jones')
for name,z in [('mod',mj),('koth_current',kj),('koth_lag',kl),('basic',bj)]:
 print(name,'rows',len(z),'abs',z.DA.abs().mean(),'high perf',z[z.high_perf==1].DA.abs().mean(),'signed',z.DA.mean())
# groups
print('mj groups',mj.groupby('year').size())
print('kl groups',kl.groupby('year').size())
