import json,glob,os
files=sorted([f for f in glob.glob('_ans_*.json') if 'partial' not in f])
answers=[]
for f in files:
    answers+=json.load(open(f,encoding='utf-8'))
obj={
 'harnessId':'B2',
 'harnessName':'DeepSeek Harness + DeepSeek API',
 'architecture':'External Standard Agent Harness',
 'model':'deepseek-chat',
 'answers':answers
}
json.dump(obj,open('B1_answers.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
print('files',files,'answers',len(answers))
