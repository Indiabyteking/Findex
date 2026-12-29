import pandas as pd,numpy as np,json
from sklearn.linear_model import Lasso
# Q019
d=pd.read_csv('datasets/Q019_ml_ridge_expanding.csv')
feats=[f'f{i}' for i in range(1,11)]
years=sorted(d.year.unique())
def ridge_fit(X,y,lam):
    # X already standardized, y centered; objective 1/n SSE + lam||w||2^2
    n=len(y); Xc=X-X.mean(0); yc=y-y.mean()
    w=np.linalg.solve(Xc.T@Xc/n+lam*np.eye(X.shape[1]), Xc.T@yc/n)
    return w,y.mean(),X.mean(0),X.std(0,ddof=1)
def std_xy(df,tr_idx,use_cols,ddof=1):
    mu=df.loc[tr_idx,use_cols].mean(); sd=df.loc[tr_idx,use_cols].std(ddof=ddof)
    return mu,sd
preds=[]; chosen=[]; final_info={}
for t in years:
    hist=d[d.year<t]
    if hist.year.nunique()<3: continue
    # validation last historical year
    vy=hist.year.max(); v=hist[hist.year==vy]; tr=hist[hist.year<vy]
    mu=tr[feats].mean(); sd=tr[feats].std(ddof=1)
    Xtr=((tr[feats]-mu)/sd).values; ytr=tr.target_y.values
    Xv=((v[feats]-mu)/sd).values; yv=v.target_y.values
    best=None
    for lam in [0.02,0.1,0.5,2.0,8.0]:
        w,ybar,xbar,xsd=ridge_fit(Xtr,ytr,lam)
        yp=ybar+Xv@w
        mse=np.mean((yv-yp)**2)
        if best is None or mse<best[0]: best=(mse,lam)
    lam=best[1]
    # final fit all history and predict t
    mu=hist[feats].mean(); sd=hist[feats].std(ddof=1)
    Xh=((hist[feats]-mu)/sd).values; yh=hist.target_y.values
    w,ybar,xbar,xsd=ridge_fit(Xh,yh,lam)
    test=d[d.year==t]
    yt=test.target_y.values
    yp=ybar+((test[feats]-mu)/sd).values@w
    for stk,y,yhat in zip(test.stkcd,yt,yp):
        preds.append({'stkcd':stk,'year':t,'y':y,'yhat':yhat,'lam':lam})
    chosen.append((t,lam))
    if t==years[-1]:
        final_info={'year':t,'lam':lam,'weights':dict(zip(feats,w)),'top1':feats[int(np.argmax(np.abs(w)))],'top1_weight':float(w[np.argmax(np.abs(w))])}
P=pd.DataFrame(preds); n=len(d)
warm=n-len(P)
sse=np.sum((P.y-P.yhat)**2)
r2d=1-sse/np.sum((P.y-P.y.mean())**2)
r2z=1-sse/np.sum(P.y**2)
# naive full
mu=d[feats].mean(); sd=d[feats].std(ddof=1)
X=((d[feats]-mu)/sd).values; y=d.target_y.values
w,ybar,xbar,xsd=ridge_fit(X,y,0.02)
pred=ybar+X@w
r2_naive=1-np.sum((y-pred)**2)/np.sum((y-y.mean())**2)
out={'warmup_na_rows':int(warm),'oos_predicted_rows':int(len(P)),'oos_r2_demean':r2d,'oos_r2_zero':r2z,'naive_fl_r2':r2_naive,'top1_std_weight':final_info['top1_weight'],
 'top1_feature':final_info['top1'],'chosen_lams':chosen,'final_lam':final_info['lam'],'final_weights':final_info['weights'],'n':n}
json.dump(out,open('_metrics_02d.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))

