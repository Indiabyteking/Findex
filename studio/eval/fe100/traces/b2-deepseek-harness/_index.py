import json, os
q=json.load(open('fe-exam-100-questions-closedbook.json',encoding='utf-8'))['questions']
for x in q:
    ds=','.join(d['name'] for d in x['datasets'])
    keys=','.join(k['key'] for k in x['expectedMetricKeys'])
    print(f"{x['id']}|{x['type']}|{x['topic']}|DS:{ds}|KEYS:{keys}")
