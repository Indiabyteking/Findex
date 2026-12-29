import pandas as pd,numpy as np
from linearmodels.panel import PanelOLS
# Q053 analytic
rows=[]
for grp,D in [('E',[0,1,1]),('L',[0,0,1])]:
 for t,d in enumerate(D,1): rows.append({'i':grp,'t':t,'D':d,'y':0})
 df=pd.DataFrame(rows); df=df.set_index(['i','t']); 
# set y = tau*D: tauE2=2,tauE3=10,tauL3=2
tau={('E',2):2,('E',3):10,('L',3):2}
df['y']=[tau.get((i,t),0)*d for (i,t),d in df.D.items()]
r=PanelOLS(df.y,df[['D']],entity_effects=True,time_effects=True).fit()
print('twfe',r.params['D'])
# var weights
# E vs L early periods 1,2
def did(a,b,ta,tb):
 # a treated? compute means
 m=df.loc[(slice(None),[ta,tb]),:]
 def mean(grp,t): return m.loc[(grp,t),'y'].mean()
 return (mean(a,tb)-mean(a,ta))-(mean(b,tb)-mean(b,ta))
d_early=did('E','L',1,2); d_late=did('L','E',2,3)
# var D subsamples
d1=df.loc[(slice(None),[1,2]),:].D.var(ddof=0); n1=4
d2=df.loc[(slice(None),[2,3]),:].D.var(ddof=0); n2=4
w1=n1*d1/(n1*d1+n2*d2); w2=n2*d2/(n1*d1+n2*d2)
print(d_early,d_late,w1,w2,w1*d_early+w2*d_late, 'Dvar',df.D.var(ddof=0))
