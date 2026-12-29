import json
qs=json.load(open('fe-exam-100-questions-closedbook.json',encoding='utf-8'))['questions']
for id in ['Q019','Q020','Q023','Q024','Q025']:
 q=[x for x in qs if x['id']==id][0]
 print('\n###',id); print(q['prompt'][:3000])
