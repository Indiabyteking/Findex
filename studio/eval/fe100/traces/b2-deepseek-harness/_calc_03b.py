import pandas as pd,numpy as np,json,statsmodels.api as sm
d=pd.read_csv('datasets/Q024_gkx_oos_vi.csv')
tr=d[d.sample_split=='train']; te=d[d.sample_split=='test']
X=sm.add_constant(tr[['x1','x2','x3']]); m=sm.OLS(tr.ret_ex,X).fit()
Xt=sm.add_constant(te[['x1','x2','x3']],has_constant='add'); yhat=m.predict(Xt); y=te.ret_ex.values
# careful sm.add_constant column order
print(m.params, yhat.head())
def r2z(y,yhat): return 1-np.sum((y-yhat)**2)/np.sum(y**2)
r2zfull=r2z(y,yhat)
rtm=1-np.sum((y-yhat)**2)/np.sum((y-y.mean())**2)
rtrainmean=1-np.sum((y-yhat)**2)/np.sum((y-tr.ret_ex.mean())**2)
# VI: set x to 0 in design matrix (not drop column, just zero)
vis={}
for f in ['x1','x2','x3']:
    Xt2=Xt.copy(); Xt2[f]=0
    yhat2=m.predict(Xt2)
    vis[f]=r2zfull-r2z(y,yhat2)
# refit drop x1
m2=sm.OLS(tr.ret_ex,sm.add_constant(tr[['x2','x3']])).fit()
yhat2=m2.predict(sm.add_constant(te[['x2','x3']]))
r2drop=r2z(y,yhat2)
out={'r2_oos_zero':r2zfull,'r2_oos_testmean':rtm,'r2_oos_histmean':rtrainmean,'vi_x1':vis['x1'],'vi_x2':vis['x2'],'vi_x3':vis['x3'],'vi_sum':sum(vis.values()),'refit_drop_x1':r2zfull-r2drop,
 'params':m.params.to_dict(),'r2_full_refit':r2drop,'train_mean':tr.ret_ex.mean(),'test_mean':y.mean()}
json.dump(out,open('_metrics_03b.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))
