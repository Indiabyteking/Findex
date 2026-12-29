import pandas as pd, numpy as np
import stataflow
from rddensity import rddensity
d=pd.read_csv('datasets/Q080_fuzzy_rdd.csv')
r=stataflow.rdrobust(d,'inst_liq','score',c=0.0,p=1,kernel='triangular',fuzzy='included_d',sharpbw=True)
print(r.display() if hasattr(r,'display') else r)
print(r.to_dict())
rr=rddensity.rddensity(d.score, c=0.0)
print(type(rr),dir(rr)); print(rr)

