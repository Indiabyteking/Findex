import pandas as pd
d=pd.read_csv('datasets/Q019_ml_ridge_expanding.csv')
print(d.target_y.describe()); print(d.groupby('year').target_y.mean()); print(d.groupby('year').target_y.std())
print(d[['f1','f2','f3','f4','f5','f6','f7','f8','f9','f10']].corr().round(2))
d2=pd.read_csv('datasets/Q020_ml_lasso_rolling.csv'); print(d2.y_score.describe()); print(d2.groupby('year').y_score.mean())
