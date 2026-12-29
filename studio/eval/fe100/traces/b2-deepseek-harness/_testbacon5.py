import pandas as pd,numpy as np
d=pd.read_csv('datasets/Q054_staggered_did.csv')
for g,lab in [(2020,'E'),(2024,'L')]:
 s=d[d.first_treat.isin([g,0])]
 pre=s[s.year<(2020 if g==2020 else 2024)]; post=s[s.year>=(2020 if g==2020 else 2024)]
 # group means
 means=s.groupby(['first_treat','year']).y.mean().unstack()
 premean=means.loc[:, [c for c in means.columns if c<g]].mean(1) if False else None
 # simple equal pre/post years
 pre0=s[s.year<g].groupby('first_treat').y.mean(); post0=s[s.year>=g].groupby('first_treat').y.mean()
 print(lab,'pre',pre0.to_dict(),'post',post0.to_dict(),'did',(post0[g]-pre0[g])-(post0[0]-pre0[0]))
# E-L early (2018-23) with groups E,L; pre E 2018-19, post E 2020-23; L pre all 2018-23? If all periods, L no treatment; DID of E post/pre vs L post/pre with same calendar periods
s=d[d.first_treat.isin([2020,2024])]
pre0=s[s.year<2020].groupby('first_treat').y.mean(); post0=s[s.year>=2020].groupby('first_treat').y.mean(); print('early',pre0.to_dict(),post0.to_dict(),(post0[2020]-pre0[2020])-(post0[2024]-pre0[2024]))
# L-E late 2023-25: pre L 2023, post L 2024-25, E control
s=d[d.first_treat.isin([2020,2024])]
pre0=s[s.year<=2023].groupby('first_treat').y.mean(); post0=s[s.year>=2024].groupby('first_treat').y.mean(); print('late',pre0.to_dict(),post0.to_dict(),(post0[2024]-pre0[2024])-(post0[2020]-pre0[2020]))
