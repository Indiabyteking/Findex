import json
qs=json.load(open('fe-exam-100-questions-closedbook.json',encoding='utf-8'))['questions']
for b in range(10):
    chunk=qs[b*10:(b+1)*10]
    json.dump(chunk,open(f'_batch_{b+1:02d}.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
print('done')
