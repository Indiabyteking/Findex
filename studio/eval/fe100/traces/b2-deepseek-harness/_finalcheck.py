import json,math,re,os
p='B1_answers.json'; obj=json.load(open(p,encoding='utf-8'))
print('size',os.path.getsize(p),'topkeys',list(obj.keys()))
print('meta',{k:obj[k] for k in ['harnessId','harnessName','architecture','model']})
print('answers',len(obj['answers']))
print('min/max chars',min(len(a['answerMarkdown']) for a in obj['answers']),max(len(a['answerMarkdown']) for a in obj['answers']))
# check placeholders and NaN/null in file
text=open(p,encoding='utf-8').read()
for w in ['同上','TBD','待计算','此处省略','NaN','null']:
 print(w, text.count(w))
# tables empirical count
exam=json.load(open('fe-exam-100-questions-closedbook.json',encoding='utf-8'))['questions']
by={a['id']:a for a in obj['answers']}
print('empirical tables',sum(1 for q in exam if q['type']=='empirical' and '|' in by[q['id']]['answerMarkdown']))
print('empirical count',sum(1 for q in exam if q['type']=='empirical'))
print('theory count',sum(1 for q in exam if q['type']=='theory'))
