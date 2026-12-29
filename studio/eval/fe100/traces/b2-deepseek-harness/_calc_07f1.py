import pandas as pd,numpy as np,json,statsmodels.api as sm
from scipy import stats
d=pd.read_csv('datasets/Q069_event_nonparam.csv')
est=d[(d.rel_day>=-130)&(d.rel_day<=-15)]
event=d[(d.rel_day>=-1)&(d.rel_day<=1)]
cars=[]; scars=[]; signs=[]; ranks=[]; phats=[]
for fid,g in d.groupby('firm_id'):
 e=est[est.firm_id==fid]; ev=event[event.firm_id==fid]
 m=sm.OLS(e.ret,sm.add_constant(e[['mkt_rf']])).fit(); s=np.sqrt(m.mse_resid)
 ar=ev.ret.values-m.predict(sm.add_constant(ev[['mkt_rf']])).values
 car=ar.sum(); cars.append(car); scars.append(car/(s*np.sqrt(3))); signs.append(car>0)
 # estimation sign fraction
 arest=e.ret.values-m.predict(sm.add_constant(e[['mkt_rf']])).values
 phats.append((arest>0).mean())
cars=np.array(cars); scars=np.array(scars); N=len(cars)
caar=cars.mean(); med=np.median(cars); pctpos=100*(cars>0).mean()
patell=1/np.sqrt(N)*np.sum(scars)
bmp=scars.mean()/(scars.std(ddof=1)/np.sqrt(N))
cowan_p=np.mean(phats); cowan_z=((cars>0).mean()-cowan_p)/np.sqrt(cowan_p*(1-cowan_p)/N)
print('N',N,'caar',caar,'median',med,'pctpos',pctpos,'patell',patell,'bmp',bmp,'phat',cowan_p,'cowan',cowan_z,'minmax',cars.min(),cars.max())
print('cars',cars[:5], 'scars',scars[:5])
