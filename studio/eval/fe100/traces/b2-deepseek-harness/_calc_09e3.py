import pandas as pd,numpy as np,json
from statsmodels.tsa.api import VAR
d=pd.read_csv('datasets/Q089_var_cholesky.csv'); r=VAR(d[['fin_stress','ind_growth']]).fit(1)
A=r.params.values[1:3,:].T; Sigma=r.sigma_u.values
print('A',A,'Sigma',Sigma)
def fevd(order,h=2):
 # order cols list indices; reorder A,Sigma
 idx=[{'fin_stress':0,'ind_growth':1}[x] for x in order]
 Ao=A[np.ix_(idx,idx)]; So=Sigma[np.ix_(idx,idx)]; P=np.linalg.cholesky(So)
 # target: fin shock to ind; loc
 target=order.index('ind_growth'); shock=order.index('fin_stress')
 total=0; contrib=0; Apows=[np.eye(2)]
 for j in range(1,h): Apows.append(Apows[-1]@Ao)
 Theta=[Ap@P for Ap in Apows]
 for j in range(h):
  total+= (Theta[j]@Theta[j].T)[target,target]
  contrib+= Theta[j][target,shock]**2
 return contrib/total*100
print('A',fevd(['fin_stress','ind_growth']))
print('B',fevd(['ind_growth','fin_stress']))
