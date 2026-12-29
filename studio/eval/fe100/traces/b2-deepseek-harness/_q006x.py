import pandas as pd,numpy as np
d=pd.read_csv('datasets/Q006_multigroup_region.csv')
for c in ['roa','rd_ratio']:
 print('\n',c)
 print(d.groupby('region')[c].agg(['count','mean','std','median','min','max','skew']))
 print('overall',d[c].mean(),d[c].std(),d[c].median(),d[c].skew(),d[c].kurt())
 print(d[c].quantile([.01,.05,.25,.5,.75,.95,.99]).to_dict())
