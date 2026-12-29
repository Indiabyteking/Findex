import numpy as np
for lo,hi in [(10,20),(10,30),(10,40),(10,50),(20,50),(30,50)]:
 x=np.linspace(lo,hi,1000); y=np.log(x); X=np.column_stack([x,x**2]); b=np.linalg.lstsq(X,y,rcond=None)[0]
 print(lo,hi,b,-b[0]/(2*b[1]))
