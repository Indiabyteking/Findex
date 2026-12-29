import numpy as np
x=np.linspace(10,50,100); y=np.log(x)
X=np.column_stack([x,x**2]); b=np.linalg.lstsq(X,y,rcond=None)[0]
print(b, -b[0]/(2*b[1]))
