import pandas as pd,re
f=pd.read_csv('datasets/Q013_firm_fin.csv'); g=pd.read_csv('datasets/Q013_gov_info.csv'); m=pd.read_csv('datasets/Q013_city_macro.csv')
def stock6(x):
 s=str(x).strip().upper().replace('.SZ','').replace('.SH','').replace('SZ','').replace('SH',''); s=re.sub(r'\D','',s); return s.zfill(6)
f['stock6']=f.raw_code.map(stock6); g['stock6']=g.sec_id.map(stock6)
g2=g.sort_values(['stock6','fiscal_year']).groupby(['stock6','fiscal_year'],as_index=False).last()
s1=pd.merge(f,g2,left_on=['stock6','year'],right_on=['stock6','fiscal_year'],how='inner')
print('T1 codes',f.stock6.nunique(),'T2 dedup codes',g2.stock6.nunique())
print('missing gov',set(f.stock6)-set(g2.stock6))
print('missing t1',set(g2.stock6)-set(f.stock6))
# city-year missing
mm=set(zip(m.city_name,m.year)); s1['cityyear']=list(zip(s1.city,s1.year))
print('city-year missing',s1[~s1.apply(lambda r:(r.city,r.year) in mm,axis=1)][['stock6','city','year']].to_string())
print('cities',m.city_name.unique(), m.groupby('city_name').size().to_dict())
