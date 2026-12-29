import pandas as pd,numpy as np,json
d=pd.read_csv('datasets/Q017_rolling_vs_pooled.csv')
# pooled
X=pd.DataFrame({'const':1.0,'rev_growth':d.rev_growth})
b=np.linalg.lstsq(X.values,d.cost_ratio.values,rcond=None)[0]
d['abn_pool']=d.cost_ratio-d.rev_growth*b[1]-b[0]
rows=[]
for stk,g in d.groupby('stkcd'):
 g=g.sort_values('q_num')
 for idx in range(6,len(g)):
  hist=g.iloc[idx-6:idx]
  Xi=np.column_stack([np.ones(len(hist)),hist.rev_growth.values])
  bi=np.linalg.lstsq(Xi,hist.cost_ratio.values,rcond=None)[0]
  row=g.iloc[idx]
  pred=bi[0]+bi[1]*row.rev_growth
  rows.append({'stkcd':stk,'q_num':row.q_num,'abn_roll':row.cost_ratio-pred})
r=pd.DataFrame(rows).merge(d[['stkcd','q_num','abn_pool']],on=['stkcd','q_num'])
out={'rolling_est_rows':len(r),'rolling_all_mean':r.abn_roll.mean(),'rolling_abs_mean':r.abn_roll.abs().mean(),'pooled_est_rows':len(d),'pooled_abs_mean':d.abn_pool.abs().mean(),
 'pre_shift_rolling_mean':r.loc[r.q_num.between(7,10),'abn_roll'].mean(),'pre_shift_pooled_mean':r.loc[r.q_num.between(7,10),'abn_pool'].mean()}
out['fl_bias_gap']=abs(out['pre_shift_rolling_mean']-out['pre_shift_pooled_mean'])
out['pooled_intercept']=b[0];out['pooled_slope']=b[1]
json.dump(out,open('_metrics_02c.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))
