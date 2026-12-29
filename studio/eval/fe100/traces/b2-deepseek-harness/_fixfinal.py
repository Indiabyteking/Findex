import json,math
exam=json.load(open('fe-exam-100-questions-closedbook.json',encoding='utf-8'))['questions']
obj=json.load(open('B1_answers.json',encoding='utf-8'))
req={q['id']:[k['key'] for k in q['expectedMetricKeys']] for q in exam}
for a in obj['answers']:
    a['keyNumbers']={k:a['keyNumbers'][k] for k in req[a['id']] if k in a['keyNumbers']}
    if a['id']=='Q086':
        a['answerMarkdown'] += "\n\n| 诊断指标 | 实算值 | 理论/参照 |\n|---|---:|---:|\n| 8 段均值—标准差相关 | 0.992960 | 正相关，水平越高波动越大 |\n| 对数趋势斜率 | 0.011930 | 月度约 1.19% |\n| 过度差分方差比 | 1.995084 | 2.0000 |\n| 过度差分 $\\rho_1$ | −0.497863 | −0.5000 |\n| 过度差分 $\\rho_2$ | 0.016115 | 0.0000 |"
    if a['id']=='Q087':
        a['answerMarkdown'] += "\n\n| 检验/估计 | 实算值 | 判读 |\n|---|---:|---|\n| ADF（near-UR，常数，1 阶） | −2.706572 | p≈0.073，不拒绝单位根 |\n| 伪回归 OLS $t$ | 25.787194 | 表面极显著 |\n| 伪回归 DW | 0.140351 | 远低于 2，强正相关 |\n| 伪回归 EG $\\tau$ | −2.027871 | 未达协整临界 |\n| 真实长期斜率 $\\beta$ | 1.808280 | 协整均衡 |\n| 真实 EG $\\tau$ | −8.347503 | 强烈拒绝无协整 |\n| ECM 调整速度 | −0.700682 | 显著为负，向均衡修正 |"
    if a['id']=='Q088':
        pass
json.dump(obj,open('B1_answers.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
print('done')
