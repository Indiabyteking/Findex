import pandas as pd,numpy as np,json,statsmodels.api as sm
d=pd.read_csv('datasets/Q062_double_sort.csv')
print('corr',d[['log_me','inst_hold']].corr().iloc[0,1])
rows=[]; seq=[]; ind=[]; corner=[]
for m,g in d.groupby('month'):
 g=g.copy()
 # univariate inst
 g['inst_q']=pd.qcut(g.inst_hold,5,labels=False,duplicates='drop')+1
 uni=g.groupby('inst_q').ret_ex.mean(); rows.append({'month':m,'uni':uni[5]-uni[1]})
 # sequential: size then inst within
 g['size_q']=pd.qcut(g.log_me,5,labels=False,duplicates='drop')+1
 hl=[]
 for sq,gg in g.groupby('size_q'):
  gg=gg.copy(); gg['iq']=pd.qcut(gg.inst_hold,5,labels=False,duplicates='drop')+1
  mm=gg.groupby('iq').ret_ex.mean()
  if 5 in mm and 1 in mm: hl.append(mm[5]-mm[1])
 seq.append({'month':m,'seq':np.mean(hl)})
 # independent
 g['inst_ind']=pd.qcut(g.inst_hold,5,labels=False,duplicates='drop')+1
 g['size_ind']=pd.qcut(g.log_me,5,labels=False,duplicates='drop')+1
 hl2=[]
 for sq,gg in g.groupby('size_ind'):
  mm=gg.groupby('inst_ind').ret_ex.mean()
  if 5 in mm and 1 in mm: hl2.append(mm[5]-mm[1])
 ind.append({'month':m,'ind':np.mean(hl2)})
 corner.append(((g.size_ind==1)&(g.inst_ind==5)).sum())
U=pd.DataFrame(rows); S=pd.DataFrame(seq); I=pd.DataFrame(ind)
print(U.uni.mean(),S.seq.mean(),I['ind'].mean(),np.mean(corner))
f=d.groupby('month').mkt_rf.first(); X=sm.add_constant(f.loc[S.month])
cap=sm.OLS(S.seq.values,X).fit(cov_type='HAC',cov_kwds={'maxlags':4})
out={'corr_size_inst':d[['log_me','inst_hold']].corr().iloc[0,1],'uni_hl_ret':U.uni.mean(),'seq_hl_ret':S.seq.mean(),'seq_hl_alpha':cap.params['const'],'seq_hl_alpha_t':cap.tvalues['const'],'ind_hl_ret':I['ind'].mean(),'corner_cell_avg_n':np.mean(corner)}
json.dump(out,open('_metrics_07b.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
