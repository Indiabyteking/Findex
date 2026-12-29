import pandas as pd
d=pd.read_csv('datasets/Q015_jones_kothari_panel.csv')
print(d.groupby(['year','high_perf']).size())
print(d.groupby(['nnindcd','year'])['high_perf'].sum())
