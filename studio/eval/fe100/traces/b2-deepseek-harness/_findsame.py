import json
o=json.load(open('B1_answers.json',encoding='utf-8'))
for a in o['answers']:
 if '同上' in a['answerMarkdown']:
  i=a['answerMarkdown'].find('同上'); print(a['id'],repr(a['answerMarkdown'][i-80:i+80]))
