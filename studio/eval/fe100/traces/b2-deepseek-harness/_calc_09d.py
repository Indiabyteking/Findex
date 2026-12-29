import pandas as pd,numpy as np,json
from statsmodels.tsa.arima.model import ARIMA
from statsmodels.stats.diagnostic import acorr_ljungbox
d=pd.read_csv('datasets/Q088_arima_oos.csv'); y=d.spread_y.values
mods={}
for name,order in [('ma1',(0,0,1)),('ar1',(1,0,0)),('over',(3,0,2))]:
 m=ARIMA(y,order=order,trend='c').fit()
 print(name,m.params,'bic',m.bic,'rmse',np.sqrt(np.mean(m.resid**2)))
 for lags in [10,15,20]:
  lb=acorr_ljungbox(m.resid,lags=[lags],return_df=True); print(' lb',lags,lb.iloc[0].values)
# train test
train=y[:200]; test=y[200:]
for name,order in [('ma1',(0,0,1)),('ar1',(1,0,0)),('over',(3,0,2))]:
 m=ARIMA(train,order=order,trend='c').fit(); fc=m.forecast(50); rmse=np.sqrt(np.mean((test-fc)**2))
 print('oos',name,rmse,'bic_train',m.bic)
