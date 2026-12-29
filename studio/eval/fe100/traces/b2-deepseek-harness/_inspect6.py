import pandas as pd
for f in ['Q052_did_honest.csv','Q054_staggered_did.csv','Q056_iv_did.csv','Q058_ritest_did.csv','Q060_ddd_spillover.csv']:
 d=pd.read_csv('datasets/'+f)
 print('\n###',f,d.shape); print(d.head(4).to_string()); print(list(d.columns)); print(d.nunique().to_dict())
