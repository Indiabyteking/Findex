import pandas as pd,numpy as np,json
from pysyncon import Dataprep,Synth
d=pd.read_csv('datasets/Q078_scm_policy.csv')
def fit_scm(treat,donors):
 dp=Dataprep(foo=d,predictors=['gdp_pc','ind_share'],predictors_op='mean',dependent='carbon_int',unit_variable='region_id',time_variable='year',treatment_identifier=treat,controls_identifier=donors,time_predictors_prior=range(2014,2021),time_optimize_ssr=range(2014,2021),special_predictors=[('carbon_int',[t],'mean') for t in range(2014,2021)])
 s=Synth(); s.fit(dp); w=s.weights(); piv=d[d.region_id.isin(donors)].pivot(index='year',columns='region_id',values='carbon_int'); act=d[d.region_id==treat].set_index('year').carbon_int; syn=pd.Series(piv.values@w.values,index=piv.index)
 return w,act,syn
def stats(treat,donors):
 w,a,s=fit_scm(treat,donors); gap=a-s; pre=gap.loc[2014:2020]; post=gap.loc[2021:2025]
 return {'att':post.mean(),'pre_rmspe':np.sqrt(np.mean(pre**2)),'pre_mspe':np.mean(pre**2),'post_mspe':np.mean(post**2),'ratio':np.mean(post**2)/np.mean(pre**2),'w':w}
full=stats('R01',[f'R{i:02d}' for i in range(2,19)])
clean=stats('R01',[f'R{i:02d}' for i in range(3,19)])
print('full',full['att'],full['pre_rmspe'],full['ratio'],full['w'].get('R02'))
print('clean',clean['att'],clean['pre_rmspe'],clean['ratio'])
# placebos among clean donors
cleanunits=[f'R{i:02d}' for i in range(3,19)]; pls=[]
for k in cleanunits:
 donors=[x for x in cleanunits if x!=k]
 st=stats(k,donors); pls.append({'unit':k,'pre':st['pre_rmspe'],'ratio':st['ratio'],'att':st['att']})
pls=pd.DataFrame(pls); print(pls)
filt=pls[pls.pre <= 5*clean['pre_rmspe']]
p=(filt.ratio>=clean['ratio']).sum()/len(filt)
p2=(1+(filt.ratio>=clean['ratio']).sum())/(1+len(filt))
print('filter',len(filt),'p',p,'p2',p2)
out={'contam_scm_att':full['att'],'clean_scm_att':clean['att'],'clean_pre_rmspe':clean['pre_rmspe'],'clean_mspe_ratio':clean['ratio'],'filtered_placebo_p':p,'n_placebo_filtered':len(filt),'full_pre':full['pre_rmspe'],'full_ratio':full['ratio'],'R02_weight':float(full['w'].get('R02',0))}
json.dump(out,open('_metrics_08e.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
