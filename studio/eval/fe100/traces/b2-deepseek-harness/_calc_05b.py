import pandas as pd,numpy as np,json,statsmodels.api as sm
# Q041
p=pd.read_csv('datasets/Q041_pooled_dod.csv'); q=pd.read_csv('datasets/Q041_panel_did.csv')
m=sm.OLS(p.rprice,sm.add_constant(p[['y81_nearinc','y81','nearinc']])).fit(cov_type='HC1')
mc=sm.OLS(p.rprice,sm.add_constant(p[['y81_nearinc','y81','nearinc','area','house_age']])).fit(cov_type='HC1')
# panel TWFE via within + time dummy
# use linearmodels
from linearmodels.panel import PanelOLS
qq=q.set_index(['house_id','year']); cl=pd.DataFrame({'house_id':qq.index.get_level_values(0)},index=qq.index)
tw=PanelOLS(qq.rprice,qq[['y81_nearinc','y81']],entity_effects=True).fit(cov_type='clustered',clusters=cl,debiased=True)
# FD
w=q.pivot(index='house_id',columns='year',values='rprice'); near=q.groupby('house_id').nearinc.first(); y81int=q.groupby('house_id').y81_nearinc.max()
fd=w[1981]-w[1978]; delta_int=y81int
fdm=sm.OLS(fd,sm.add_constant(delta_int)).fit(cov_type='HC1')
out={'beta_dod_naive':m.params['y81_nearinc'],'p_dod_naive':m.pvalues['y81_nearinc'],'beta_dod_controlled':mc.params['y81_nearinc'],'p_dod_controlled':mc.pvalues['y81_nearinc'],'beta_panel_did':tw.params['y81_nearinc'],'se_panel_did':tw.std_errors['y81_nearinc'],'beta_panel_fd':fdm.params['y81_nearinc'],'se_panel_fd':fdm.bse['y81_nearinc'],'n_control':mc.nobs,'n_naive':m.nobs,'beta_y81':tw.params['y81']}
json.dump(out,open('_metrics_05a.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))
