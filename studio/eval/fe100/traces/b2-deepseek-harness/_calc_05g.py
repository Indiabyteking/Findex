import pandas as pd,numpy as np
from linearmodels.panel import PanelOLS
d=pd.read_csv('datasets/Q050_reghdfe_singletons.csv')
# unique firm-year? check
print('dup firm-year',d.duplicated(['stkcd','year']).sum())
d=d.set_index(['stkcd','year'])
cl=pd.DataFrame({'city_id':d.city_id},index=d.index)
for sing in [True,False]:
 m=PanelOLS(d.y,d[['x','w']],entity_effects=True,other_effects=d[['ind_year']],singletons=sing,drop_absorbed=True,check_rank=True)
 r=m.fit(cov_type='clustered',clusters=cl,debiased=True)
 print('sing',sing,'n',r.nobs,'params',r.params.to_dict(),'se',r.std_errors.to_dict(),'df',r.df_resid,'debiased',r._debiased if hasattr(r,'_debiased') else None)
 print('extra',[a for a in dir(r) if 'df' in a.lower() or 'effect' in a.lower() or 'nobs' in a.lower()])
