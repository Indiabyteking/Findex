import pandas as pd,numpy as np
d=pd.read_csv('datasets/Q003_winsor_exec.csv')
def win(x,p):
    return x.clip(x.quantile(p),x.quantile(1-p))
for col in ['ret','SharEnd']:
    print(col)
    for p in [0,.005,.01,.02,.05]:
        z=d[col] if p==0 else win(d[col],p)
        print(p,len(z),z.mean(),z.std(ddof=1),z.min(),z.max())
print('female q',d.Female.quantile([.025,.05,.95,.975]), d.Female.sum())
print(d.Female.value_counts())
print('isdual',d.IsDuality.mean())
print(d[['ret','SharEnd','Female','IsDuality']].describe().T)
