import json
p='B1_answers.json'; o=json.load(open(p,encoding='utf-8'))
for a in o['answers']:
 if a['id']=='Q020': a['answerMarkdown']=a['answerMarkdown'].replace('| `s2` 标准化权重 | −0.424421 | 同上 |','| `s2` 标准化权重 | −0.424421 | s1 末端窗口 |')
json.dump(o,open(p,'w',encoding='utf-8'),ensure_ascii=False,indent=2)
print('ok')
