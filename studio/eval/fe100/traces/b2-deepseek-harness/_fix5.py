import json
A=json.load(open('_ans_05.json',encoding='utf-8'))
for a in A:
 if a['id']=='Q047':
  a['keyNumbers']['fe1way_within_r2']=a['keyNumbers'].pop('fe1_within_r2')
json.dump(A,open('_ans_05.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
print([x for x in A if x['id']=='Q047'][0]['keyNumbers'])
