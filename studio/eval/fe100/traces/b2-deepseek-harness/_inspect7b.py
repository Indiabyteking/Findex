import pandas as pd,numpy as np,json,statsmodels.api as sm
d=pd.read_csv('datasets/Q067_event_models.csv')
print(d.isna().sum().to_dict()); print(d.groupby('firm_id').size().describe()); print(d.groupby('rel_day').size().describe())
