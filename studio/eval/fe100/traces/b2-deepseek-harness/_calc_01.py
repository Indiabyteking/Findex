import pandas as pd, numpy as np, json
from scipy import stats
out={}
# Q003
d=pd.read_csv('datasets/Q003_winsor_exec.csv')
r=d['ret'].astype(float); s=d['SharEnd'].astype(float)
def win(x,p):
    lo,hi=x.quantile(p),x.quantile(1-p)
    return x.clip(lo,hi)
out['Q003']={
 'ret_mean_raw':r.mean(),'ret_sd_raw':r.std(ddof=1),
 'ret_mean_w005':win(r,.005).mean(),'ret_mean_w01':win(r,.01).mean(),'ret_sd_w01':win(r,.01).std(ddof=1),
 'ret_mean_w02':win(r,.02).mean(),'ret_mean_w05':win(r,.05).mean(),
 'female_mean_w05':d['Female'].mean()}
# Q004
d=pd.read_csv('datasets/Q004_small_sample_ttest.csv')
x1=d.loc[d.PhD_CEO==1,'alpha_ret'].astype(float); x0=d.loc[d.PhD_CEO==0,'alpha_ret'].astype(float)
n1,n0=len(x1),len(x0); v1,v0=x1.var(ddof=1),x0.var(ddof=1)
sp=np.sqrt(((n1-1)*v1+(n0-1)*v0)/(n1+n0-2)); tp=(x1.mean()-x0.mean())/(sp*np.sqrt(1/n1+1/n0))
dfw=(v1/n1+v0/n0)**2/((v1/n1)**2/(n1-1)+(v0/n0)**2/(n0-1))
tw=(x1.mean()-x0.mean())/np.sqrt(v1/n1+v0/n0)
out['Q004']={'mean_diff':x1.mean()-x0.mean(),'var_ratio_f':v1/v0,'t_pooled':tp,'p_pooled':2*stats.t.sf(abs(tp),n1+n0-2),'t_welch':tw,'df_welch':dfw,'p_welch':2*stats.t.sf(abs(tw),dfw),'n1':n1,'n0':n0,'m1':x1.mean(),'m0':x0.mean(),'sd1':x1.std(ddof=1),'sd0':x0.std(ddof=1)}
# Q006
d=pd.read_csv('datasets/Q006_multigroup_region.csv')
roa=d['roa'].astype(float); rd=d['rd_ratio'].astype(float)
groups=[grp['roa'].astype(float).values for _,grp in d.groupby('region')]
groupsrd=[grp['rd_ratio'].astype(float).values for _,grp in d.groupby('region')]
means=d.groupby('region')['roa'].mean()
out['Q006']={'roa_onesample_t':stats.ttest_1samp(roa,0.04).statistic,'roa_region_spread':means.max()-means.min(),
 'roa_anova_f':stats.f_oneway(*groups).statistic,'roa_kw_h':stats.kruskal(*groups).statistic,
 'rd_jb_stat':stats.jarque_bera(rd).statistic,'rd_anova_f':stats.f_oneway(*groupsrd).statistic,'rd_anova_p':stats.f_oneway(*groupsrd).pvalue,
 'rd_kw_h':stats.kruskal(*groupsrd).statistic,
 'roa_means':means.to_dict(),'rd_means':d.groupby('region')['rd_ratio'].mean().to_dict(),
 'rd_jb_p':stats.jarque_bera(rd).pvalue,'rd_kw_p':stats.kruskal(*groupsrd).pvalue,'roa_anova_p':stats.f_oneway(*groups).pvalue}
# Q008
d=pd.read_csv('datasets/Q008_sanity_benchmark.csv')
out['Q008']={'raw_roa_mean':d.roa.astype(float).mean(),'raw_lev_max':d.lev.astype(float).max(),'lev_gt1_count':int((d.lev>1).sum()),
 'clean_n':int((d.is_st==0).sum())}
c=d[d.is_st==0].copy(); c['roa2']=c.roa/100; c['lnsize']=np.log(c['size'])
out['Q008'].update({'clean_roa_mean':c.roa2.mean(),'clean_lev_mean':c.lev.mean(),'clean_lev_max':c.lev.max(),'clean_lnsize_mean':c.lnsize.mean(),
 'raw_roa_max':d.roa.max(),'raw_lev_mean':d.lev.mean(),'raw_size_mean':d['size'].mean(),'clean_n_after_lev':int((c.lev<=1).sum())})
# Q009
d=pd.read_csv('datasets/Q009_china_prov_map.csv')
pat=d.patent_per10k.astype(float); w=d.gdp_weight.astype(float)
out['Q009']={'patent_ew_mean':pat.mean(),'patent_vw_mean':np.average(pat,weights=w),'patent_cv':pat.std(ddof=1)/pat.mean(),
 'east_west_difi_gap':d.loc[d.macro_zone=='East','difi_index'].mean()-d.loc[d.macro_zone=='West','difi_index'].mean(),
 'difi_anova_f':stats.f_oneway(*[g['difi_index'].values for _,g in d.groupby('macro_zone')]).statistic}
mn,mx=pat.min(),pat.max(); wbin=(mx-mn)/5
out['Q009']['equal_bin_low2_count']=int((pat<=mn+2*wbin).sum())
out['Q009'].update({'zones':d.macro_zone.value_counts().to_dict(),'patent_min':mn,'patent_max':mx,'bin_width':wbin,'difi_means':d.groupby('macro_zone')['difi_index'].mean().to_dict(),'low2_threshold':mn+2*wbin})
json.dump(out,open('_metrics_01.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,ensure_ascii=False,indent=2,default=float))
