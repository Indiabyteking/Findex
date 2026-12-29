import json
q78={'contam_scm_att':-14.644794818,'clean_scm_att':-18.338871056,'clean_pre_rmspe':0.19102421771559674,'clean_mspe_ratio':9460.000145573786,'filtered_placebo_p':1/13,'n_filtered_placebo':12}
json.dump(q78,open('_metrics_08f.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
q80={'sharp_itt_jump':1.555744,'first_stage_jump':0.623479,'first_stage_f':(0.623479/0.073678)**2,'fuzzy_late':2.4894053245308365,'fuzzy_se':0.2726535778728736,'bias_corrected_late':2.4638976227654314,'robust_se':0.32560635348734757,'manipulation_p':0.883594}
json.dump(q80,open('_metrics_08g.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
# corrected Q075
q75=json.load(open('_metrics_08c.json',encoding='utf-8')); q75.update({'ame_a':-0.16967245928169297,'ame_hk':-0.09208731588854746,'ame_us':0.2617597751702404})
json.dump(q75,open('_metrics_08c.json','w',encoding='utf-8'),ensure_ascii=False,indent=2,default=float)
print(q78,q80,q75)
