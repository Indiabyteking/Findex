import pandas as pd,numpy as np,json,statsmodels.api as sm
d=pd.read_csv('datasets/Q075_mlogit_venue.csv'); X=sm.add_constant(d[['global_rd']]); y=d.venue
m=sm.MNLogit(y,X).fit(disp=False,maxiter=1000)
print(m.params)
print(m.params.index)
b0=np.array([0.0,0,0]) if False else None
# params rows: const, global_rd; columns outcome 1,2
b=m.params.loc['global_rd'].values
# probabilities
P=m.predict(X)
# AME for categories: b_j vector with b0=0
B=np.vstack([np.zeros(2), b]) # shape 3x2
Bfull=np.zeros((3,2)); Bfull[1:,:]=b
# AME_j = mean P_j * (beta_j - sum_m P_m beta_m)
avgP=P.mean(0)
g=P@Bfull # n x 2
ame=[]
for j in range(3):
 if j==0: beta=np.zeros(2)
 else: beta=Bfull[j]
 ame.append(np.mean(P.iloc[:,j]*(beta-g).sum(1)))
# alternative beta as 3x2 with row0 zeros
print('b',b,'Pmean',avgP,'ame',ame)
out={'beta_hk':b[0],'rrr_hk':np.exp(b[0]),'beta_us':b[1],'rrr_us':np.exp(b[1]),'ame_a':ame[0],'ame_hk':ame[1],'ame_us':ame[2],'Pmean':avgP.tolist()}
json.dump(out,open('_metrics_08c.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
