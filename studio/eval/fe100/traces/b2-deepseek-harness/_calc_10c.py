import pandas as pd,numpy as np,json
from arch import arch_model
from scipy.stats import norm,t
d=pd.read_csv('datasets/Q097_t_garch_qml.csv'); y=d.ret_heavy
# normal GARCH, robust
mn=arch_model(y,mean='Constant',vol='GARCH',p=1,q=1,dist='normal').fit(disp='off',cov_type='robust')
# alternative default
mn2=arch_model(y,mean='Constant',vol='GARCH',p=1,q=1,dist='normal').fit(disp='off')
mt=arch_model(y,mean='Constant',vol='GARCH',p=1,q=1,dist='t').fit(disp='off')
print('normal',mn.params, mn.std_err); print('default se',mn2.std_err)
print('t params',mt.params,mt.std_err)
# forecasts next day
fn=mn.forecast(horizon=1,reindex=False); ft=mt.forecast(horizon=1,reindex=False)
var_n=fn.variance.values[-1,0]; var_t=ft.variance.values[-1,0]
print('vars',var_n,var_t,'vol',np.sqrt(var_n),np.sqrt(var_t))
nu=mt.params['nu']; print('nu',nu,'q99 std',t.ppf(.01,nu)*np.sqrt((nu-2)/nu))
q99=t.ppf(.01,nu)*np.sqrt((nu-2)/nu)
var99_t=-np.sqrt(var_t)*q99
var99_n_bench=-np.sqrt(var_t)*norm.ppf(.01)
# breaches: use conditional volatility, mean constant
sig_n=mn.conditional_volatility; mu_n=mn.params['mu']; breach_n=(y.values < mu_n + sig_n.values*norm.ppf(.01)).mean()*100
sig_t=mt.conditional_volatility; mu_t=mt.params['mu']; breach_t=(y.values < mu_t + sig_t.values*q99).mean()*100
out={'qml_alpha':mn.params['alpha[1]'],'qml_alpha_se':mn.std_err['alpha[1]'],'student_df_nu':nu,'t_garch_var99_abs':var99_t,'normal_bench_var99_abs':var99_n_bench,'normal_garch99_breach_pct':breach_n,'t_garch99_breach_pct':breach_t,'normal_sigma':np.sqrt(var_n),'t_sigma':np.sqrt(var_t),'q99':q99}
json.dump(out,open('_metrics_10c.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
