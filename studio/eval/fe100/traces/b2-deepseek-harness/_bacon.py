import pandas as pd,numpy as np
d=pd.read_csv('datasets/Q054_staggered_did.csv')
# group labels as first_treat, never use 'never'
d['group']=d.first_treat.replace(0,'never')
# We'll treat never as Inf, but easier custom.
def subset(tg,ug):
 s=d[d.group.isin([tg,ug])].copy()
 if ug=='never': return s
 if tg<ug: s=s[s.year<ug]
 elif tg>ug: s=s[s.year>=ug]
 return s
def twfe(s):
 # quick within: demean by firm and year for D, y; then beta
 # use linearmodels
 from linearmodels.panel import PanelOLS
 ss=s.set_index(['firm_id','year']); cl=pd.DataFrame({'firm_id':ss.index.get_level_values(0)},index=ss.index)
 r=PanelOLS(ss.y,ss[['D']],entity_effects=True,time_effects=True).fit(cov_type='clustered',clusters=cl,debiased=True)
 return r.params['D']
def weight(tg,ug):
 s=subset(tg,ug)
 if ug=='never':
  n_u=(s.group=='never').sum(); n_k=(s.group==tg).sum(); n_ku=n_k/(n_k+n_u); Dk=s.loc[s.group==tg,'D'].mean()
  return (n_k+n_u)**2 * n_ku*(1-n_ku)*Dk*(1-Dk)
 elif tg<ug:
  n_k=(s.group==tg).sum(); n_l=(s.group==ug).sum(); nkl=n_k/(n_k+n_l); Dk=s.loc[s.group==tg,'D'].mean(); Dl=s.loc[s.group==ug,'D'].mean()
  return ((n_k+n_l)*(1-Dl))**2 * nkl*(1-nkl)*(Dk-Dl)/(1-Dl)*(1-Dk)/(1-Dl)
 else:
  ne=(s.group==ug).sum(); nl=(s.group==tg).sum(); nkl=ne/(ne+nl); De=s.loc[s.group==ug,'D'].mean(); Dl=s.loc[s.group==tg,'D'].mean()
  return ((ne+nl)*De)**2 * nkl*(1-nkl)*(Dl/De)*(De-Dl)/De
rows=[]
for tg in [2020,2024]:
 for ug in [2020,2024,'never']:
  if tg==ug: continue
  s=subset(tg,ug); rows.append({'treated':tg,'untreated':ug,'estimate':twfe(s),'weight_raw':weight(tg,ug),'n':len(s)})
r=pd.DataFrame(rows); r['weight']=r.weight_raw/r.weight_raw.sum()
print(r.to_string()); print('sum',r.weight.sum(),'weighted',np.sum(r.weight*r.estimate))
print('never avg',np.sum(r[r.untreated=='never'].weight*r[r.untreated=='never'].estimate)/r[r.untreated=='never'].weight.sum())
print('forbidden',r[(r.treated==2024)&(r.untreated==2020)])
