import pandas as pd
d=pd.read_csv('datasets/Q015_jones_kothari_panel.csv')
print(d.groupby(['nnindcd','year']).size())
print(d.high_perf.sum(), d.groupby('nnindcd').high_perf.mean())
print(d.nnindcd.value_counts())
for f in ['Q011_csmar_wide41.csv']:
 d=pd.read_csv('datasets/'+f)
 print(d[['A001000000','A002000000','A003000000','B001100000','B002000000','C001000000','A001111000','A001212000']].describe().T)
