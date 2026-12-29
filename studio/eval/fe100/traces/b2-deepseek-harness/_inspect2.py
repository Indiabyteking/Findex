import pandas as pd
for f in ['Q011_csmar_wide41.csv','Q012_csmar_typrep_accper.csv','Q013_firm_fin.csv','Q013_gov_info.csv','Q013_city_macro.csv','Q015_jones_kothari_panel.csv','Q017_rolling_vs_pooled.csv','Q019_ml_ridge_expanding.csv','Q020_ml_lasso_rolling.csv']:
 d=pd.read_csv('datasets/'+f)
 print('\n###',f,d.shape)
 print(d.head(4).to_string())
 print('cols',list(d.columns))
