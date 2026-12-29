import pandas as pd
import stataflow
d=pd.read_csv('datasets/Q056_iv_did.csv')
r=stataflow.ivreghdfe(d,'y',['x_ctrl'],['D'],['z_post'],absorb=['city_id','year'],vce='cluster',cluster='city_id',first=True)
print(r.display() if hasattr(r,'display') else r)
print(r.to_dict().get('iv'))
