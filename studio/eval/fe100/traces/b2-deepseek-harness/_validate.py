import json,math
exam=json.load(open('fe-exam-100-questions-closedbook.json',encoding='utf-8'))['questions']
ans=json.load(open('B1_answers.json',encoding='utf-8'))
by={a['id']:a for a in ans['answers']}
errs=[]
for q in exam:
 i=q['id']; a=by.get(i)
 if not a: errs.append((i,'missing')); continue
 md=a['answerMarkdown']; n=len(md)
 minlen=300 if q['type']=='empirical' else 250
 if n<minlen: errs.append((i,'short',n,minlen))
 if q['type']=='empirical' and '|' not in md: errs.append((i,'no table'))
 for ek in q['expectedMetricKeys']:
  k=ek['key']
  if k not in a['keyNumbers']: errs.append((i,'missingkey',k))
  else:
   v=a['keyNumbers'][k]
   if not isinstance(v,(int,float)) or not math.isfinite(v): errs.append((i,'badnum',k,v))
 extra=set(a['keyNumbers'])-{ek['key'] for ek in q['expectedMetricKeys']}
 if extra: errs.append((i,'extrakeys',extra))
print('n',len(ans['answers']),'unique',len(by))
print('errors',len(errs)); print(errs[:50])
# list missing/extra summary
print('ids coverage',set(by)=={q['id'] for q in exam})
