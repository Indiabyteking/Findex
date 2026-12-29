import numpy as np
rng=np.random.default_rng(1)
n=3000000
for rho in [.6,-.6,0]:
 x1s=rng.normal(size=n); x2=rho*x1s+np.sqrt(1-rho**2)*rng.normal(size=n); e=.6*rng.normal(size=n); x1=x1s+e; u=rng.normal(size=n)
 y=2*x1s+1*x2+u
 X=np.column_stack([np.ones(n),x1,x2]); b=np.linalg.lstsq(X,y,rcond=None)[0]
 print(rho,b)
print('f',1/(1.36),(1-.36)/(1.36))
