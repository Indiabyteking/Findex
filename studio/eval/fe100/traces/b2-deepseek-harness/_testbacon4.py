import pandas as pd,numpy as np
from linearmodels.panel import PanelOLS
d=pd.read_csv('datasets/Q054_staggered_did.csv')
# total variance of double-demeaned D on full sample (entity+time)
def dm(s):
 # s has firm_id, year, D
 p=s.groupby('firm_id').D.transform('mean'); q=s.groupby('year').D.transform('mean'); g=s.D.mean()
 return s.D-p-q+g
s=d.copy(); s['dt']=dm(s); vtot=s.dt.var(ddof=0); print('vtot',vtot,'sumsq', (s.dt**2).sum())
def weight(sample,groups,years,kind):
 x=sample[sample.first_treat.isin(groups)&sample.year.isin(years)].copy(); x['dt']=dm(x)
 return x.dt.var(ddof=0),len(x),x
# E-U all
for g,lab in [(2020,'E'),(2024,'L')]:
 v,n,x=weight(d,[g,0],range(2018,2026),'U')
 ng=d[d.first_treat==g].firm_id.nunique()/90; nu=15/90
 s_kU=(ng+nu)**2*v/vtot
 print(lab,'v',v,'n',n,'nshare',ng,nu,'skU',s_kU)
# E-L early
v,n,x=weight(d,[2020,2024],range(2018,2024),'early')
print('early v',v,'s',((40/90+35/90)*(1-2/8))**2*v/vtot)
# L-E late
v,n,x=weight(d,[2020,2024],[2023,2024,2025],'late')
print('late v',v,'s',((40/90+35/90)*(6/8))**2*v/vtot)
