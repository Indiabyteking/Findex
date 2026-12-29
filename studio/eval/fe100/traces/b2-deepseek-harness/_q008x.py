import pandas as pd,numpy as np
d=pd.read_csv('datasets/Q008_sanity_benchmark.csv')
print(d.is_st.value_counts())
print('st lev>1',((d.is_st==1)&(d.lev>1)).sum(), 'nonst lev>1',((d.is_st==0)&(d.lev>1)).sum())
print(d[d.is_st==1][['roa','lev','size']].describe())
print('clean range',d[d.is_st==0][['roa','lev','size']].describe())
print('roa pct?',d.roa.quantile([.01,.5,.99]))
