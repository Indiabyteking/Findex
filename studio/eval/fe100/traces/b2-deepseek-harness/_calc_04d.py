import pandas as pd,numpy as np,json,statsmodels.api as sm
from scipy import stats
d=pd.read_csv('datasets/Q040_bartik_cities.csv'); g=pd.read_csv('datasets/Q040_bartik_shocks.csv')
inds=[f'ind_{i:02d}' for i in range(1,17)]
gvec=g.set_index('industry').loc[inds,'g_shock'].values
S=d[inds].values; e=d.emp_weight.values
Zloc=S@gvec
# weighted 2SLS function
def wiv(y,X,Z,w):
    sw=np.sqrt(w); yw=yw0=y*sw; Xw=X*sw[:,None]; Zw=Z*sw[:,None]
    # 2sls
    n,k=Xw.shape; ZZinv=np.linalg.pinv(Zw.T@Zw); A=Xw.T@Zw@ZZinv@Zw.T@Xw; b=np.linalg.solve(A,Xw.T@Zw@ZZinv@Zw.T@yw)
    u=yw-Xw@b; B=np.linalg.inv(A); G=(Zw*u[:,None]); S2=G.T@G; V=B@(Xw.T@Zw@ZZinv@S2@ZZinv@Zw.T@Xw)@B*n/(n-k)
    return b,V
y=d.y.values; x=d.x.values; w=d.w_ctrl.values
Xloc=sm.add_constant(np.column_stack([x,w])); Zlocm=sm.add_constant(np.column_stack([Zloc,w]))
bloc,Vloc=wiv(y,Xloc,Zlocm,e)
# FWL residualization weighted
sw=np.sqrt(e); C=sm.add_constant(w); Cw=C*sw[:,None]; yw=y*sw; xw=x*sw
by=np.linalg.lstsq(Cw,yw,rcond=None)[0]; bx=np.linalg.lstsq(Cw,xw,rcond=None)[0]
yperp=y-C@by; xperp=x-C@bx
sn=(S*e[:,None]).sum(0); ybar=(S*e[:,None]*yperp[:,None]).sum(0)/sn; xbar=(S*e[:,None]*xperp[:,None]).sum(0)/sn
# industry weighted IV no intercept; weights sn
def wiv_no(y,X,Z,w):
    sw=np.sqrt(w); yw=y*sw; Xw=X*sw[:,None]; Zw=Z*sw[:,None]
    n,k=Xw.shape; ZZinv=np.linalg.pinv(Zw.T@Zw); A=Xw.T@Zw@ZZinv@Zw.T@Xw; b=np.linalg.solve(A,Xw.T@Zw@ZZinv@Zw.T@yw)
    u=yw-Xw@b; B=np.linalg.inv(A); meat=(Zw*u[:,None]).T@(Zw*u[:,None]); V=B@(Xw.T@Zw@ZZinv@meat@ZZinv@Zw.T@Xw)@B*n/(n-k)
    return b,V,u
bsh,Vsh,ush=wiv_no(ybar,xbar[:,None],gvec[:,None],sn)
out={'beta_location':bloc[1],'se_location_hc1':np.sqrt(Vloc[1,1]),'beta_shock':bsh[0],'abs_equiv_diff':abs(bloc[1]-bsh[0]),'se_bhj_shock':np.sqrt(Vsh[0,0]),'se_inflation_ratio':np.sqrt(Vsh[0,0])/np.sqrt(Vloc[1,1]),'effective_shocks':1/np.sum((sn/sn.sum())**2),'sum_shares':(S.sum(1).min(),S.sum(1).max()),'K':len(sn),'L':len(d)}
json.dump(out,open('_metrics_04d.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(json.dumps(out,indent=2,default=float))
