import json
x=json.load(open('B1_answers.json',encoding='utf-8'))
print(len(x['answers']), x['answers'][-1]['id'])
print('min chars',min(len(a['answerMarkdown']) for a in x['answers']))
