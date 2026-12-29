import pandas as pd
for f in ['Q061_decile_sort.csv','Q062_double_sort.csv','Q063_stocks_2x3.csv','Q063_test_portfolios.csv','Q065_fm_shanken.csv','Q067_event_models.csv','Q069_event_nonparam.csv']:
 d=pd.read_csv('datasets/'+f)
 print('\n###',f,d.shape); print(d.head(3).to_string()); print(list(d.columns)); print(d.nunique().to_dict())
