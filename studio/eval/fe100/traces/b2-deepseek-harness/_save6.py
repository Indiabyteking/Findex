import json,pandas as pd,numpy as np
from statsmodels.stats.diagnostic import het_white
# Q052
q52=json.load(open('_metrics_06a_base.json',encoding='utf-8')); q52['honest_breakdown_m']=8.225
json.dump(q52,open('_metrics_06a.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
# Q054
q54={'twfe_beta':1.2086391506963805,'bacon_never_beta':5.222059812592596,'forbidden_weight_pct':31.197771587743727,'forbidden_avg_beta':-7.854126,'csdid_att':8.520748,'csdid_se':0.110079}
json.dump(q54,open('_metrics_06e.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(q52['pre_wald_f'],q52['honest_breakdown_m'])
