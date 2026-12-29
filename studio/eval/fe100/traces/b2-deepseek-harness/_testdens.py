import pandas as pd
from rddensity import rddensity
d=pd.read_csv('datasets/Q080_fuzzy_rdd.csv')
r=rddensity(d.score.values,c=0.0)
print(r)
print(type(r)); print(dir(r))
