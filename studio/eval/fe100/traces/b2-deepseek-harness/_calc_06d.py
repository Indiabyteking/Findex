import pandas as pd,numpy as np,json
from linearmodels.panel import PanelOLS
d=pd.read_csv('datasets/Q060_ddd_spillover.csv')
out={}
def run(df,cols):
 s=df.set_index(['unit_id','year']); cl=pd.DataFrame({'region_id':s.index.get_level_values(0)},index=s.index) # wrong region
 # use region id mapping
 cl=pd.DataFrame({'region_id':df.set_index(['unit_id','year']).region_id},index=s.index)
 return PanelOLS(s.y,s[cols],entity_effects=True,time_effects=True).fit(cov_type='clustered',clusters=cl,debiased=True)
r1=run(d[d.elig==1],['zone_post']); r2=run(d[d.zone==1],['elig_post']); r3=run(d,['zone_post','elig_post','ddd'])
print(r1.params,r1.std_errors); print(r2.params,r2.std_errors); print(r3.params,r3.std_errors)
out={'did_cross_region':r1.params['zone_post'],'did_within_zone':r2.params['elig_post'],'ddd_att':r3.params['ddd'],'ddd_se':r3.std_errors['ddd'],'zone_shock_coef':r3.params['zone_post'],'se_cross':r1.std_errors['zone_post'],'se_within':r2.std_errors['elig_post'],'n':len(d)}
json.dump(out,open('_metrics_06d.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
