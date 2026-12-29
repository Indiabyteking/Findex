import json
out={'noise_bartlett_chi2':600.5364457572405,'noise_kmo':0.2814259608377625,'valid_kmo':0.7990267337805327,'valid_bartlett_chi2':466.6461224473287,'valid_eig1':2.9907696,'valid_eig2':0.61189155,'valid_cum2_pct':90.06652895960444,'comp_w1':2.9907696/(2.9907696+0.61189155),'comp_w2':0.61189155/(2.9907696+0.61189155)}
json.dump(out,open('_metrics_09a.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(out)
