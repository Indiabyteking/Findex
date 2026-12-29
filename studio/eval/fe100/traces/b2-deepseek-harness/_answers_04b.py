# -*- coding: utf-8 -*-
import json
A=[]
def add(id,md,keys,tools): A.append({'id':id,'answerMarkdown':md.strip(),'keyNumbers':keys,'toolsCalled':tools})
add('Q039', r'''
### Q039 过度识别：同方差 Sargan 与聚类稳健 Hansen J

数据 1000 家、50 个行业-地区聚类。分别用 $(z_1,z_2)$ 与 $(z_1,z_3)$ 工具化内生 $x$，控制 $w$ 与常数；$m=2$、$r=1$，过度识别自由度 $2-1=1$。

| 工具组 | 2SLS 系数 | Sargan $nR^2$ | Sargan $p$ | Hansen $J$ | Hansen $p$ |
|---|---:|---:|---:|---:|---:|
| $(z_1,z_2)$ | 0.869907 | 153.479851 | $3.01\times10^{-35}$ | 28.387503 | $9.93\times10^{-8}$ |
| $(z_1,z_3)$ | 0.878644 | 31.483396 | $2.01\times10^{-8}$ | 1.114585 | 0.291088 |

**核心指标。** `beta_iv_z1z2` = **0.869907**；`sargan_z1z2` = **153.479851**；`hansen_j_z1z2` = **28.387503**；`beta_iv_z1z3` = **0.878644**；`sargan_z1z3` = **31.483396**；`sargan_p_z1z3` = **0.00000002**；`hansen_j_z1z3` = **1.114585**；`hansen_p_z1z3` = **0.291088**。

**工具组 A 的结论。** $(z_1,z_2)$ 下 Sargan 与 Hansen 均在 0.1% 水平强烈拒绝，说明“两个工具同时有效”的联合零假设被拒绝。但过度识别检验只能拒绝整个工具集，**不能指认究竟是 $z_1$ 无效、$z_2$ 无效，还是两者都无效**。因为 $J$（或 Sargan）比较的是两个工具对同一结构参数的隐含估计是否一致；若 $z_1$ 有效、$z_2$ 无效，或反过来，联合检验都会拒绝。仅靠一个过度识别检验无法区分这些情形，必须结合经济理论、单工具估计、工具间差异、Hansen $J$ 对子集的稳健性、以及排他性论证。不能因为“$J$ 拒绝”就随意删掉一个工具再宣称剩下的有效；那是数据挖掘。

**工具组 B 的分叉。** $(z_1,z_3)$ 下，经典同方差 Sargan $nR^2=31.48$（$p=2\times10^{-8}$）强烈拒绝，而聚类稳健 Hansen $J=1.1146$（$p=0.291$）完全不拒绝。为什么？Sargan 的 $nR^2$ 是在“误差独立同方差”下推导的：它把每个企业当作独立观测，用 $n$ 乘辅助回归 $R^2$，没有考虑同一 cluster 内误差相关。本数据按行业-地区聚类，同一 cluster 的残差高度相关；即使工具有效，Sargan 也会因聚类相关而把残差平方和/拟合优度放大，产生伪拒绝。Hansen $J$ 使用聚类稳健的矩协方差矩阵 $S=\sum_g (\sum_{i\in g}z_i u_i)(\cdot)'$，允许组内任意相关，因而在 $G=50$ 下得到 $J=1.11$，不拒绝。两者差异不是“哪个统计量偶然显著”，而是**推断单位不同**：Sargan 把 1000 个企业当独立信息，Hansen 只把 50 个 cluster 当独立信息。面板/群组聚类实证必须使用聚类稳健 Hansen $J$（或按聚类调整的过度识别检验），绝不能以同方差 Sargan 代替；否则会把有效工具误判为无效，或反之（若聚类使方差被低估，Sargan 可能不拒绝而 Hansen 拒绝）。$G=50$ 不算大，Hansen $J$ 的小样本性质也需谨慎，可报告 wild cluster bootstrap 或 AR 区间。

**为什么工具组 B 的 2SLS 系数与 A 不同。** $(z_1,z_2)$ 的 2SLS 为 0.8699，$(z_1,z_3)$ 为 0.8786，差异来自工具组合不同；在工具有效时，二者都应一致于同一结构参数，差异应在抽样误差内。A 的 Hansen 拒绝说明至少一个工具无效，0.8699 不可信；B 的 Hansen 不拒绝，0.8786 更可信，但仍需证明 $z_1,z_3$ 的外生性。不能因为 B 的 $J$ 不拒绝就自动接受，因为过度识别检验的功效对“两个工具同向偏”很低。应报告单工具估计：用 $z_1$ 与用 $z_3$ 分别估计，若接近则支持；若差异大，需解释。

**结论。** 工具组 A 同时拒绝 Sargan/Hansen，不能指认具体无效工具；工具组 B 的 Sargan 拒绝而 Hansen 不拒绝，说明同方差 Sargan 在聚类下严重过度拒绝，应以 Hansen $J$ 为准。最终结论应基于经济理论、单工具/子集估计、聚类稳健推断三者一致，而不是“挑一个不拒绝的检验”。
''',{k:json.load(open('_metrics_04c.json',encoding='utf-8'))['z1z2'][kk] for k,kk in [('beta_iv_z1z2','beta'),('sargan_z1z2','sargan'),('hansen_j_z1z2','hansen_j')] } | {'beta_iv_z1z3':json.load(open('_metrics_04c.json',encoding='utf-8'))['z1z3']['beta'],'sargan_z1z3':json.load(open('_metrics_04c.json',encoding='utf-8'))['z1z3']['sargan'],'sargan_p_z1z3':json.load(open('_metrics_04c.json',encoding='utf-8'))['z1z3']['sargan_p'],'hansen_j_z1z3':json.load(open('_metrics_04c.json',encoding='utf-8'))['z1z3']['hansen_j'],'hansen_p_z1z3':json.load(open('_metrics_04c.json',encoding='utf-8'))['z1z3']['hansen_p']},['read_file','python'])

add('Q040', r'''
### Q040 Bartik 城市层与 BHJ 行业冲击层等价定理

100 个城市、16 个行业。城市工具 $Z_\ell=\sum_{n=1}^{16}s_{\ell n}g_n$。以 $e_\ell$ 加权、控制 $w$，城市层 2SLS 得 $\hat\beta_{\text{location}}=2.568286$，HC1 标准误 0.109072。BHJ 先对 $y,x$ 关于 $[1,w]$ 做权重 $e_\ell$ 的 FWL 残差化，再按
$$\bar v_n=\frac{\sum_{\ell=1}^{100}e_\ell s_{\ell n}v_\ell^{\perp}}{s_n},\qquad
s_n=\sum_{\ell=1}^{100}e_\ell s_{\ell n}$$
聚合到 16 个行业，以 $s_n$ 加权、$g_n$ 为工具回归，得 $\hat\beta_{\text{shock}}=2.568286$，与城市层差 $6.2\times10^{-15}$，达到机器精度。

| 指标 | 数值 |
|---|---:|
| 城市层加权 2SLS | 2.568286 |
| BHJ 行业冲击层 IV | 2.568286 |
| 绝对差 | $6.22\times10^{-15}$ |
| 城市层 HC1 标准误 | 0.109072 |
| BHJ 冲击层标准误 | 0.221162 |
| 标准误膨胀比 | 2.027672 |
| 有效行业冲击数 | 15.576883 |

**核心指标。** `beta_location` = **2.568286**；`beta_shock` = **2.568286**；`abs_equiv_diff` = **0.000000**；`se_location_hc1` = **0.109072**；`se_bhj_shock` = **0.221162**；`se_inflation_ratio` = **2.027672**；`effective_shocks` = **15.576883**。

**为什么点估计机器精度等价。** 加权 2SLS 的估计量是
$$\hat\beta=\frac{\sum_\ell e_\ell \tilde Z_\ell\tilde y_\ell}{\sum_\ell e_\ell \tilde Z_\ell\tilde x_\ell},$$
其中 $\tilde{\cdot}$ 是控制 $w$ 后的加权残差。把 $\tilde Z_\ell=\sum_n s_{\ell n}g_n$ 代入分子：
$$\sum_\ell e_\ell \tilde y_\ell\sum_n s_{\ell n}g_n
=\sum_n g_n\sum_\ell e_\ell s_{\ell n}\tilde y_\ell
=\sum_n g_n s_n\bar y_n.$$
分母同理为 $\sum_n g_n s_n\bar x_n$。因此城市层的比率在代数上等于行业层的加权 IV 比率
$$\hat\beta=\frac{\sum_n s_n g_n\bar y_n}{\sum_n s_n g_n\bar x_n}
=\frac{\sum_n s_n g_n\bar y_n}{\sum_n s_n g_n^2\hat\pi_n},$$
只要 $s_n>0$。这不是数值巧合，而是“份额×冲击”线性结构的可聚合性：行业冲击是共同因子，城市只是按份额暴露；聚合不改变 IV 的矩条件。正因如此，BHJ 的 `ssaggregate` 能在冲击层复现城市层点估计，且避免了估计 100 个城市固定效应/暴露权重的自由度问题。

**为什么城市 HC1 低估不确定性。** 城市层有 $L=100$ 个观测，但工具变异只来自 $K=16$ 个行业冲击 $g_n$；同一行业的城市共享同一个 $g_n$，其残差在行业冲击层面相关。城市层 HC1 假设城市间独立，把 100 个城市当作 100 个独立工具变异，低估了真实抽样不确定性；实际有效独立冲击数只有
$$\text{Effective shocks}=\frac{1}{\sum_n (s_n/\sum_m s_m)^2}=15.576883,$$
接近 16 而不是 100。BHJ 标准误在冲击层计算，使用 16 个（有效 15.6 个）独立冲击，得到 0.2212，是城市 HC1 的 2.03 倍。即使冲击层 $K=16$，若行业权重高度集中，有效数还会更小；应报告有效冲击数、行业层聚类/稳健 SE、以及暴露权重敏感性。BHJ 的“暴露稳健”标准误还应考虑份额估计误差与冲击层异方差；本例冲击层 HC1 已显示约 2 倍膨胀，说明传统城市层推断严重过度自信。

**审稿结论。** 点估计可以用城市层或冲击层报告，但推断必须按冲击层/有效冲击数，不能把城市数当独立样本。若只有 16 个冲击，且有效数 15.6，应使用 $t$ 分布小样本修正（$K-1$ 自由度）、wild bootstrap 或 AR 区间，而不是依赖大样本正态近似。BHJ 聚合还要求份额 $s_{\ell n}$ 外生（或至少与冲击正交）、冲击对城市的影响线性；若份额本身受未来冲击影响或存在地区一般均衡效应，仍需额外假设。本例的 $2.568$ 在两层一致，但 SE 翻倍，说明“点估计稳健”不等于“推断精确”。
''',{k:json.load(open('_metrics_04d.json',encoding='utf-8'))[k] for k in ['beta_location','beta_shock','abs_equiv_diff','se_location_hc1','se_bhj_shock','se_inflation_ratio','effective_shocks']},['read_file','python'])

# combine partial (Q031-Q038) + these
old=json.load(open('_ans_04_partial.json',encoding='utf-8'))
json.dump(old+A,open('_ans_04.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
print('wrote',len(old+A),'ids',[x['id'] for x in old+A])
