import inspect,honestdid.core as c
src=inspect.getsource(c)
for i,line in enumerate(src.splitlines(),1):
 if 'numPrePeriods' in line or 'betahat' in line and i<150: print(i,line)
