import pandas as pd,numpy as np,json
d=pd.read_csv('datasets/Q063_stocks_2x3.csv')
rows=[]
for m,g in d.groupby('month'):
 g=g.copy(); g['size']=np.where(g.me<=g.me.median(),'S','B')
 q30,q70=g.bm.quantile(.3),g.bm.quantile(.7)
 g['bm3']=np.where(g.bm<=q30,'L',np.where(g.bm<=q70,'M','H'))
 # value weighted portfolio return
 vals={}
 for s in ['S','B']:
  for b in ['L','M','H']:
   gg=g[(g['size']==s)&(g.bm3==b)]
   vals[s+b]=np.average(gg.ret_ex,weights=gg.me) if len(gg)>0 else np.nan
 smb=(vals['SL']+vals['SM']+vals['SH'])/3-(vals['BL']+vals['BM']+vals['BH'])/3
 hml=(vals['SH']+vals['BH'])/2-(vals['SL']+vals['BL'])/2
 rows.append({'month':m,'smb':smb,'hml':hml,**vals})
p=pd.DataFrame(rows).set_index('month')
print(p[['smb','hml']].mean())
t=pd.read_csv('datasets/Q063_test_portfolios.csv').set_index('month')
print('test means',t[['smb','hml']].mean())
print('corr with test',p['smb'].corr(t['smb']),p['hml'].corr(t['hml']))
out={'smb_mean':p.smb.mean(),'hml_mean':p.hml.mean(),'smb_test_mean':t.smb.mean(),'hml_test_mean':t.hml.mean(),'smb_corr':p.smb.corr(t.smb),'hml_corr':p.hml.corr(t.hml)}
json.dump(out,open('_metrics_07c1.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
