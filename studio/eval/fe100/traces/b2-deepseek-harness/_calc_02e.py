import pandas as pd,numpy as np,json
from sklearn.linear_model import Lasso
d=pd.read_csv('datasets/Q020_ml_lasso_rolling.csv')
feats=['s1','s2','n1','n2','n3','n4','n5']
years=sorted(d.year.unique()); lams=[0.04,0.1,0.2,0.5]
def lasso_fit(X,y,lam):
    mu=X.mean(0); sd=X.std(0,ddof=1); Xs=(X-mu)/sd; ybar=y.mean()
    mod=Lasso(alpha=lam,fit_intercept=False,max_iter=100000,tol=1e-12,selection='cyclic')
    mod.fit(Xs,y-ybar)
    return mod.coef_.copy(),ybar,mu,sd,mod
preds=[]; chosen=[]; final=None
for t in years:
    hist=d[d.year<t]
    nper=hist.year.nunique()
    if nper<3: continue
    # rolling last 4 years prior
    avail=sorted(hist.year.unique())[-4:]
    hist4=hist[hist.year.isin(avail)]
    # validation last year; training earlier within window (min 2)
    vy=max(avail); v=hist4[hist4.year==vy]; tr=hist4[hist4.year<vy]
    mu=tr[feats].mean(); sd=tr[feats].std(ddof=1); Xtr=((tr[feats]-mu)/sd).values; ytr=tr.target_y.values if 'target_y' in tr else tr.y_score.values
    Xv=((v[feats]-mu)/sd).values; yv=v['y_score'].values
    best=None
    for lam in lams:
        w,ybar,_,_,_=lasso_fit(tr[feats].values,ytr,lam)
        yp=ybar+Xv@w; mse=np.mean((yv-yp)**2)
        if best is None or mse<best[0]: best=(mse,lam)
    lam=best[1]
    mu=hist4[feats].mean(); sd=hist4[feats].std(ddof=1)
    w,ybar,_,_,_=lasso_fit(hist4[feats].values,hist4.y_score.values,lam)
    test=d[d.year==t]
    yp=ybar+((test[feats]-mu)/sd).values@w
    for stk,y,yhat in zip(test.stkcd,test.y_score,yp):
        preds.append({'stkcd':stk,'year':t,'y':y,'yhat':yhat,'lam':lam})
    chosen.append((int(t),lam))
    if t==years[-1]:
        final={'year':int(t),'lam':lam,'weights':dict(zip(feats,w)),'selected':int((np.abs(w)>1e-8).sum()),'selected_features':[f for f,ww in zip(feats,w) if abs(ww)>1e-8]}
P=pd.DataFrame(preds)
sse=np.sum((P.y-P.yhat)**2)
out={'oos_predicted_rows':len(P),'lasso_oos_r2':1-sse/np.sum((P.y-P.y.mean())**2),'lasso_oos_r2_zero':1-sse/np.sum(P.y**2),
 'selected_nonzero_count':final['selected'],'weight_s1':final['weights']['s1'],'weight_s2':final['weights']['s2'],
 'final_lam':final['lam'],'final_weights':final['weights'],'chosen_lams':chosen,'n_predict_years':len(chosen)}
json.dump(out,open('_metrics_02e.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))
