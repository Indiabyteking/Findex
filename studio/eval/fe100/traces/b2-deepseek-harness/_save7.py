import json
q61=json.load(open('_metrics_07a.json',encoding='utf-8')); q61['vw_hl_alpha']=0.001001913011300074; q61['vw_hl_alpha_t']=0.49393321473088236
json.dump(q61,open('_metrics_07a.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
# Q069
q69={'caar_mean':0.01405398809625246,'caar_median':-0.004057359412141656,'patell_z':7.057685276274418,'bmp_t':0.9633437249682327,'corrado_z':-5.817505794566394,'cowan_z':-0.7111831553538253,'cowan_expected_pct':43.026819923371656,'pct_positive':37.77777777777778}
json.dump(q69,open('_metrics_07f.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(q61,q69)
