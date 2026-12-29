import pandas as pd,json,stataflow
d=pd.read_csv('datasets/Q080_fuzzy_rdd.csv')
rs=stataflow.rdrobust(d,'inst_liq','score',c=0.0,p=1,kernel='triangular')
r1=stataflow.rdrobust(d,'included_d','score',c=0.0,p=1,kernel='triangular')
print('sharp',rs)
print('first',r1)
# fuzzy output
rf=stataflow.rdrobust(d,'inst_liq','score',c=0.0,p=1,kernel='triangular',fuzzy='included_d',sharpbw=True)
print('fuzzy',rf)
