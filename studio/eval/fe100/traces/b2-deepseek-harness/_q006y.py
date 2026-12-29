import pandas as pd
from scipy import stats
d=pd.read_csv('datasets/Q006_multigroup_region.csv')
for c in ['roa','rd_ratio']:
 g=[x[c].values for _,x in d.groupby('region')]
 print(c,'levene',stats.levene(*g),'welch',stats.f_oneway(*g,equal_var=False))
 print('kruskal p',stats.kruskal(*g))
