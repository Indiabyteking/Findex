import pandas as pd
for f in ['Q022_white_reset.csv','Q024_gkx_oos_vi.csv','Q026_fake_ushape.csv','Q027_centered_vif.csv','Q030_ovb_bad_control.csv']:
 d=pd.read_csv('datasets/'+f)
 print('\n###',f,d.shape); print(d.head(3).to_string()); print(list(d.columns)); print(d.describe().T.to_string())
