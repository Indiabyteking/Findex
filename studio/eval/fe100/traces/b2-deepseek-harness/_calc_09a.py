import pandas as pd,numpy as np,json
from scipy import stats
def pca_stats(file,cols):
 d=pd.read_csv('datasets/'+file)[cols].dropna(); R=np.corrcoef(d.values,rowvar=False); p=len(cols); n=len(d)
 # KMO
 Rinv=np.linalg.inv(R); P=-Rinv/np.sqrt(np.outer(np.diag(Rinv),np.diag(Rinv))); np.fill_diagonal(P,0); np.fill_diagonal(R,1)
 sR=np.sum(R**2)-p; sP=np.sum(P**2); kmo=sR/(sR+sP)
 bart=-(n-1-(2*p+5)/6)*np.log(np.linalg.det(R)); df=p*(p-1)/2
 eig=np.linalg.eigvalsh(R)[::-1]
 return {'n':n,'kmo':kmo,'bartlett':bart,'df':df,'p':stats.chi2.sf(bart,df),'eigs':eig,'cum2':eig[:2].sum()/p*100}
out={}
out['noise']=pca_stats('Q082_pca_noise.csv',['m1','m2','m3','m4'])
out['valid']=pca_stats('Q082_pca_valid.csv',['cloud_inv','ai_staff','data_patents','fintech_rev'])
print(out)
e=out['valid']['eigs']; out['valid']['w1']=e[0]/(e[0]+e[1]); out['valid']['w2']=e[1]/(e[0]+e[1])
out2={'noise_bartlett_chi2':out['noise']['bartlett'],'noise_kmo':out['noise']['kmo'],'valid_kmo':out['valid']['kmo'],'valid_bartlett_chi2':out['valid']['bartlett'],'valid_eig1':e[0],'valid_eig2':e[1],'valid_cum2_pct':out['valid']['cum2'],'comp_w1':out['valid']['w1'],'comp_w2':out['valid']['w2'],'valid':out['valid'],'noise':out['noise']}
json.dump(out2,open('_metrics_09a.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out2,indent=2,default=float))
