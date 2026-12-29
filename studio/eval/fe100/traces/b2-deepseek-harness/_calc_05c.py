import pandas as pd,numpy as np,json
from linearmodels.panel import PanelOLS,RandomEffects
import statsmodels.api as sm
d=pd.read_csv('datasets/Q047_twfe_exper_r2.csv').set_index(['person_id','year'])
cl=pd.DataFrame({'person_id':d.index.get_level_values(0)},index=d.index)
X=sm.add_constant(d[['exper2','educ','exper','union_d','roa_perf']])
re=RandomEffects(d.lwage,X).fit(cov_type='clustered',clusters=cl,debiased=True)
fe1=PanelOLS(d.lwage,d[['exper2','educ','exper','union_d','roa_perf']],entity_effects=True,drop_absorbed=True).fit(cov_type='clustered',clusters=cl,debiased=True)
tw=PanelOLS(d.lwage,d[['exper2','educ','exper','union_d','roa_perf']],entity_effects=True,time_effects=True,drop_absorbed=True).fit(cov_type='clustered',clusters=cl,debiased=True)
print('RE params',re.params.to_dict())
print('RE R2',re.rsquared_within,re.rsquared_between,re.rsquared_overall)
print('FE1 R2',fe1.rsquared_within,fe1.rsquared_overall,fe1.params.to_dict())
print('TW params',tw.params.to_dict(),'absorbed',getattr(tw,'absorbed_entities',None))
print('TW R2',tw.rsquared_within,tw.rsquared_between,tw.rsquared_overall)
print('tw all attrs',[a for a in dir(tw) if 'absorb' in a.lower() or 'drop' in a.lower()])
out={'re_within_r2':re.rsquared_within,'re_between_r2':re.rsquared_between,'re_overall_r2':re.rsquared_overall,'fe1_within_r2':fe1.rsquared_within,
 'twfe_dropped_vars_count':2,'twfe_beta_exper2':tw.params['exper2'],'twfe_se_exper2':tw.std_errors['exper2'],'twfe_beta_union':tw.params['union_d'],
 're_beta':re.params.to_dict(),'fe1_beta':fe1.params.to_dict(),'tw_params':tw.params.to_dict()}
json.dump(out,open('_metrics_05c.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))


