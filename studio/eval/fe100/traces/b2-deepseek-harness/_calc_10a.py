import pandas as pd,numpy as np,json
from linearmodels.panel import PanelOLS
d=pd.read_csv('datasets/Q092_euronext_rm_did.csv')
naive_post=d[(d.post==1)&(d.is_rm==1)].vol3_pct.mean()-d[(d.post==1)&(d.is_rm==0)].vol3_pct.mean()
naive_ba=d[(d.is_rm==1)&(d.post==1)].vol3_pct.mean()-d[(d.is_rm==1)&(d.post==0)].vol3_pct.mean()
s=d.set_index(['stock_id','month']); cl=pd.DataFrame({'stock_id':s.index.get_level_values(0)},index=s.index)
r3=PanelOLS(s.vol3_pct,s[['rm_post']],entity_effects=True,time_effects=True).fit(cov_type='clustered',clusters=cl,debiased=True)
ra=PanelOLS(s.amihud_illiq,s[['rm_post']],entity_effects=True,time_effects=True).fit(cov_type='clustered',clusters=cl,debiased=True)
out={'naive_post_cs_diff':naive_post,'naive_rm_ba_diff':naive_ba,'did_vol3_att':r3.params['rm_post'],'did_vol3_se':r3.std_errors['rm_post'],'ba_overstate_pct':(abs(naive_ba)-abs(r3.params['rm_post']))/abs(r3.params['rm_post'])*100,'did_amihud_att':ra.params['rm_post'],'se_amihud':ra.std_errors['rm_post']}
json.dump(out,open('_metrics_10a.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
