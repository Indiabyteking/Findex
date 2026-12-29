import pandas as pd, numpy as np, json, re
from scipy import stats
import statsmodels.api as sm
out={}
# Q011
d=pd.read_csv('datasets/Q011_csmar_wide41.csv')
gap=(d.A001000000-d.A002000000-d.A003000000).abs()
out['Q011']={'acct_identity_max_gap':gap.max(),'mean_roa':(d.B002000000/d.A001000000).mean(),'mean_lev':(d.A002000000/d.A001000000).mean(),'mean_turnover':(d.B001100000/d.A001000000).mean(),'mean_ocf_ta':(d.C001000000/d.A001000000).mean(),'mean_accruals':((d.B002000000-d.C001000000)/d.A001000000).mean(),'n':len(d),'max_accrual':((d.B002000000-d.C001000000)/d.A001000000).max()}
# Q012
d=pd.read_csv('datasets/Q012_csmar_typrep_accper.csv')
d['Year']=d.Accper.str[:4].astype(int)
raw_t=d.B001100000/d.A001000000; raw_l=d.A002000000/d.A001000000
clean=d[(d.Typrep=='A')&(d.Accper.str.endswith('12-31'))].copy()
out['Q012']={'raw_n':len(d),'dropped_parent_b':int((d.Typrep=='B').sum()),'dropped_interim_a':int(((d.Typrep=='A')&(~d.Accper.str.endswith('12-31'))).sum()),'clean_n':len(clean),'raw_turnover_mean':raw_t.mean(),'clean_turnover_mean':(clean.B001100000/clean.A001000000).mean(),'raw_lev_mean':raw_l.mean(),'clean_lev_mean':(clean.A002000000/clean.A001000000).mean(),
 'typrep_counts':d.Typrep.value_counts().to_dict(),'dup_clean':int(clean.duplicated(['Stkcd','Year']).sum()),'raw_unique':d[['Stkcd','Year']].drop_duplicates().shape[0]}
# Q013
f=pd.read_csv('datasets/Q013_firm_fin.csv'); g=pd.read_csv('datasets/Q013_gov_info.csv'); m=pd.read_csv('datasets/Q013_city_macro.csv')
def stock6(x):
    s=str(x).strip().upper()
    s=s.replace('.SZ','').replace('.SH','').replace('SZ','').replace('SH','')
    s=re.sub(r'\D','',s)
    return s.zfill(6)
f['raw_code_str']=f.raw_code.astype(str)
g['sec_id_str']=g.sec_id.astype(str)
naive=pd.merge(f,g,left_on=['raw_code_str','year'],right_on=['sec_id_str','fiscal_year'],how='inner')
f['stock6']=f.raw_code.map(stock6); g['stock6']=g.sec_id.map(stock6)
g2=g.sort_values(['stock6','fiscal_year']).groupby(['stock6','fiscal_year'],as_index=False).last()
step1=pd.merge(f,g2,left_on=['stock6','year'],right_on=['stock6','fiscal_year'],how='inner',suffixes=('','_gov'))
final=pd.merge(step1,m,left_on=['city','year'],right_on=['city_name','year'],how='inner')
X=sm.add_constant(final[['indep_ratio','ln_assets','ln_city_gdp']])
res=sm.OLS(final.roa,X).fit(cov_type='HC1')
out['Q013']={'naive_exact_matched':len(naive),'step1_firm_matched':len(step1),'final_panel_n':len(final),'beta_indep_ratio':res.params['indep_ratio'],'se_indep_ratio':res.bse['indep_ratio'],
 'raw_n':len(f),'gov_n':len(g),'gov_dedup':len(g2),'city_n':len(m),'naive_unique_codes':naive.stkcd.nunique() if 'stkcd' in naive else None,
 'raw_examples':f.raw_code.astype(str).unique()[:20].tolist(),'gov_examples':g.sec_id.astype(str).unique()[:20].tolist()}
json.dump(out,open('_metrics_02a.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,ensure_ascii=False,indent=2,default=float))

