# -*- coding: utf-8 -*-
import json
m={}
for f in ['_metrics_05a.json','_metrics_05b.json','_metrics_05c.json','_metrics_05d.json','_metrics_05e.json','_metrics_05f.json','_metrics_05g.json']:
 m.update(json.load(open(f,encoding='utf-8')))
A=[]
def add(id,md,keys,tools): A.append({'id':id,'answerMarkdown':md.strip(),'keyNumbers':keys,'toolsCalled':tools})

add('Q041', r'''
### Q041 混合横截面 DoD 的样本构成漂移 vs 追踪面板 DID

T1 是独立混合横截面：1978 年 160 套与 1981 年 160 套是**不同房屋**；T2 是同一批 140 套住宅的两期追踪。T1 的朴素 DoD 为
$$\text{rprice}=\alpha+\beta(\text{y81}\times\text{nearinc})+\gamma\text{y81}+\delta\text{nearinc}+e,$$
交互项 $\beta$ 是“邻近组房价变化 − 远隔组房价变化”。但独立样本下，两期房屋的 `area`、`house_age` 分布不同，$\beta$ 混入了构成变化。

| 模型 | 交互项系数 | 标准误/备注 |
|---|---:|---|
| 混合截面朴素 DoD（无面积/房龄） | 2.883178 | HC1 $p=0.111660$ |
| 混合截面控制 area、house_age | −18.767842 | HC1 $p<10^{-26}$ |
| 追踪面板 TWFE（房屋 FE + 年份 FE） | −19.397525 | 聚类 SE 0.701826 |
| 追踪面板一阶差分（带截距） | −19.397525 | 与 TWFE 完全相等 |

**核心指标。** `beta_dod_naive` = **2.883178**；`p_dod_naive` = **0.111660**；`beta_dod_controlled` = **−18.767842**；`beta_panel_did` = **−19.397525**；`se_panel_did` = **0.701826**；`beta_panel_fd` = **−19.397525**。

**为什么朴素 DoD 几乎消失。** 1978 年邻近组均价 71.58、远隔组 90.58，差距 −19.0；1981 年邻近组 85.09、远隔组 101.21，差距 −16.1；差值只有 +2.88，且 $p=0.112$。但 1981 年邻近组样本的平均面积 238.1、房龄 5.26，而 1978 年邻近组面积 175.4、房龄 15.94；1981 年成交的邻近住宅更大、更新，房价被构成优势抬高。垃圾焚烧炉的负向邻避效应（约 −19 千元）被“1981 年邻近组房屋更好”这一样本构成漂移抵消。控制 `area`、`house_age` 后，系数跳到 −18.77，接近面板的 −19.40；说明朴素 DoD 的 +2.88 不是“无效应”，而是“负效应 + 正构成偏误”的净和。

**为什么追踪面板不需要面积/地段变量。** T2 中每套房屋在 1978 与 1981 年被重复观测，房屋固定效应 $\alpha_i$ 吸收所有不随时间变化的面积、地段、结构、邻里品质（无论是否观测）；年份固定效应吸收全市场房价变化。估计只利用同一房屋“前后之差”：
$$\Delta \text{rprice}_i=\alpha_1+\alpha_2\Delta(\text{y81}_i\times\text{nearinc}_i)+\Delta u_i.$$
由于 `nearinc` 不随时间变化，$\Delta(\text{y81}\times\text{nearinc})=\text{nearinc}$，$\alpha_2$ 就是“邻近房屋前后变化 − 远隔房屋前后变化”。面积、房龄、地段若不变，全部被差分掉；即使它们与 `nearinc` 相关，也不会污染 $\alpha_2$。因此 TWFE 与 FD 都得到 −19.40，且 T=2 时二者代数恒等。面板的代价是只能识别随时间变化的处理，无法识别“永远邻近”的水平效应；但本题的 DID 交互项正是时变处理，所以面板更干净。

**结论。** 独立混合横截面的 DoD 只有在两期样本构成相同（或控制所有构成差异）时才等于 DID；否则构成漂移可以完全抵消真实效应。追踪面板用房屋 FE 自动控制所有时不变异质性，是识别邻避效应的首选；混合截面必须先做构成平衡/加权，并报告控制变量前后的系数路径。
''',{k:m[k] for k in ['beta_dod_naive','p_dod_naive','beta_dod_controlled','beta_panel_did','se_panel_did','beta_panel_fd']},['read_file','python'])

add('Q042', r'''
### Q042 两期面板 FE ≡ FD 的代数恒等与 T≥3 分化

**1. 单向 FE 与无截距 FD 恒等。** 对每个 $i$，$T=2$，令 $\bar x_i=(x_{i1}+x_{i2})/2$，$\Delta x_i=x_{i2}-x_{i1}$。则
$$\ddot x_{i1}=x_{i1}-\bar x_i=\frac{x_{i1}-x_{i2}}{2}=-\frac12\Delta x_i,\qquad
\ddot x_{i2}=x_{i2}-\bar x_i=\frac{x_{i2}-x_{i1}}{2}=\frac12\Delta x_i.$$
对 $y$ 同理。于是
$$\sum_{t=1}^2\ddot x_{it}\ddot x_{it}'=\frac14\Delta x_i\Delta x_i'+\frac14\Delta x_i\Delta x_i'=\frac12\Delta x_i\Delta x_i',$$
$$\sum_{t=1}^2\ddot x_{it}\ddot y_{it}=\frac12\Delta x_i\Delta y_i.$$
代入 FE：
$$\hat\beta_{FE}=\left(\sum_i\frac12\Delta x_i\Delta x_i'\right)^{-1}
\left(\sum_i\frac12\Delta x_i\Delta y_i\right)
=\left(\sum_i\Delta x_i\Delta x_i'\right)^{-1}\left(\sum_i\Delta x_i\Delta y_i\right)=\hat\beta_{FD}.$$
常数 1/2 在分子分母抵消，故严格恒等，与 $N,K$ 无关。

**标准误也相等。** FE 残差满足 $\ddot e_{i1}=-\Delta e_i/2$、$\ddot e_{i2}=\Delta e_i/2$，故
$$SSE_{FE}=\sum_i\left[\left(\frac{\Delta e_i}{2}\right)^2+\left(\frac{\Delta e_i}{2}\right)^2\right]=\frac12\sum_i\Delta e_i^2=\frac12SSE_{FD}.$$
FE 的自由度为 $2N-N-K=N-K$，FD 的残差自由度也是 $N-K$。FE 的误差方差估计 $\hat\sigma^2_{FE}=SSE_{FE}/(N-K)=\frac12SSE_{FD}/(N-K)$；但 FE 的自变量平方和为 $\frac12\sum\Delta x_i\Delta x_i'$，即 $(\frac12 X_{\Delta}'X_{\Delta})^{-1}=2(X_{\Delta}'X_{\Delta})^{-1}$。两者相乘：
$$\widehat{\operatorname{Var}}(\hat\beta_{FE})
=\frac{\frac12SSE_{FD}/(N-K)}{1}\cdot 2(X_\Delta'X_\Delta)^{-1}
=\frac{SSE_{FD}}{N-K}(X_\Delta'X_\Delta)^{-1}
=\widehat{\operatorname{Var}}(\hat\beta_{FD}).$$
所以点估计、残差平方和（差 2 倍）、自由度与经典同方差标准误全部严格一致。聚类/稳健标准误若使用相同聚类与相同小样本因子，也相等。

**2. 含时期虚拟变量的 TWFE。** 若
$$y_{it}=\alpha_i+\delta_2\mathbf{1}(t=2)+x_{it}'\beta+u_{it},$$
差分后
$$\Delta y_i=\delta_2+\Delta x_i'\beta+\Delta u_i.$$
因此 FD 必须**包含常数截距** $\alpha_1=\delta_2$。若 FD 漏掉截距（强行令 $\alpha_1=0$），等于假设两期时间效应相等 $\delta_2=0$，会把时间趋势错误归入斜率；除非真实 $\delta_2=0$ 或你已用其他方式吸收时间效应，否则有偏。TWFE（entity FE + time FE）与“带截距 FD”在 $T=2$ 时恒等：FD 的截距就是时间 FE，二者识别同一个 $\delta_2$。

**3. T≥3 与权重/非平衡。** 当 $T=3$ 时，令 $d_1=x_2-x_1,d_2=x_3-x_2$。组内偏差：
$$\ddot x_1=-\frac{2d_1+d_2}{3},\quad
\ddot x_2=\frac{d_1-d_2}{3},\quad
\ddot x_3=\frac{d_1+2d_2}{3}.$$
平方和为
$$\sum_t\ddot x_t^2=\frac{(2d_1+d_2)^2+(d_1-d_2)^2+(d_1+2d_2)^2}{9}
=\frac23(d_1^2+d_1d_2+d_2^2),$$
而相邻 FD 的平方和是 $d_1^2+d_2^2$。FE 还给 $d_1,d_2$ 的交叉项加权，等价于使用所有 $T(T-1)/2$ 个两两差分并按特定权重组合；FD 只用相邻的 $T-1$ 个差分。二者线性权矩阵不同，因此 $T\ge3$ 不再相等；非平衡面板、样本权重、时间间隔不等、缺失、不同聚类都会进一步打破恒等。 

**一致性。** 在严格外生 $E[u_{it}\mid X_i,\alpha_i]=0$ 下，FE 与 FD 都一致（FE 对 $T$ 固定、$N\to\infty$ 一致；FD 在差分误差与 $\Delta x$ 同期外生下一致）。若 $T\ge3$ 两者点估计差很多甚至符号相反，不能仅用“效率不同”解释；应检查：(i) 严格外生性是否违背（反馈、遗漏时变混淆、政策内生）；(ii) 测量误差（FD 放大测量误差，FE 也衰减但不同）；(iii) 序列相关/单位根（随机游走时 FD 更有效，FE 可能过度差分）；(iv) 非平衡/权重/时间间隔；(v) 弱工具/弱组内变异。二者不一致是对识别假设的警示，不是“选一个显著的”问题。
''',{},['reasoning'])

add('Q043', r'''
### Q043 T=2 的 FE≡FD 核验与 T=6 随机游走下的 FD 效率反超

数据为 120 家企业 6 年平衡面板。先取 2019–2020 两年（240 行）核验 T=2 恒等，再用全样本估计并在 FD 残差上做 Wooldridge 序列相关检验。

| 样本/模型 | 系数 | 聚类标准误 | 备注 |
|---|---:|---:|---|
| T=2 FE（企业 FE） | 1.724936 | — | 与 FD 完全相同 |
| T=2 FD（无截距） | 1.724936 | — | 绝对差 0.000000 |
| T=6 FE（企业 FE） | 1.816297 | 0.044263 |  |
| T=6 FD（无截距） | 1.820446 | 0.027049 | SE 更小 |
| FD 残差自相关 $\hat\rho_{\Delta e}$ | −0.069884 | — | 远离 −0.5 |
| Wooldridge $F$（$H_0:\rho=-0.5$） | 76.721329 | — | 强烈拒绝 |

**核心指标。** `beta_fe_t2` = **1.724936**；`beta_fd_t2` = **1.724936**；`abs_diff_t2` = **0.000000**；`beta_fe_t6` = **1.816297**；`se_fe_t6` = **0.044263**；`beta_fd_t6` = **1.820446**；`se_fd_t6` = **0.027049**；`wooldridge_rho_de` = **−0.069884**；`wooldridge_f_stat` = **76.721329**。

**T=2 恒等。** 与 Q042 证明一致：两期组内去均值残差是 $\pm\Delta x_i/2$，FE 与 FD 的分子分母同时乘 1/2，估计完全相同；残差平方和差 2 倍、自由度同为 $N-K$，标准误也相等。数据核验绝对差为 0（机器精度），验证了代码与代数。

**T=6 的效率反转。** T=6 时 FE 与 FD 不再恒等（1.8163 vs 1.8204），但二者都接近。关键在残差结构：若原误差 $u_{it}$ 为随机游走（$u_{it}=u_{i,t-1}+\epsilon_{it}$），则一阶差分 $\Delta u_{it}=\epsilon_{it}$ 是 i.i.d. 白噪声，FD 误差无序列相关、满足球形；而 FE 的组内残差是 $\epsilon$ 的累积和，存在强序列相关，FE 的有效信息少、方差大。Wooldridge 检验针对 i.i.d. 原误差下 $\Delta e$ 的理论自相关 $-0.5$；本数据 $\hat\rho_{\Delta e}=-0.0699$，远高于 −0.5，$F=76.72$ 强烈拒绝“原误差 i.i.d.”，说明原误差含单位根/高度持久成分，差分后序列相关大幅减弱。因此 FD 的标准误 0.0270 小于 FE 的 0.0443，FD 更有效。这不是“FD 永远优于 FE”，而是误差结构的函数：若原误差 i.i.d.，则 $\Delta e$ 的 $\rho=-0.5$，FD 反而低效；若原误差随机游走，FD 近似白噪声，FD 更有效。规范做法是先检验原误差的序列相关/单位根，再选 FE 或 FD；不能只看系数显著性。

**Wooldridge 检验。** 先估计 FD 模型，取 $\Delta\hat e_{it}$，回归 $\Delta\hat e_{it}$ 对其滞后一期 $\Delta\hat e_{i,t-1}$（本表含常数、按企业聚类），检验 $H_0:\rho=-0.5$，$F=((\hat\rho+0.5)/se)^2$。$\hat\rho=-0.0699$ 与 −0.5 相差 0.43，$se\approx0.0491$，$t\approx8.76$，$F\approx76.7$，拒绝原假设。结论是原误差并非 i.i.d.，存在强持久性；这也解释了为何 FD 的 SE 比 FE 小。若 $\hat\rho$ 接近 −0.5，才支持“原误差 i.i.d.、FE 更有效”的经典结论。 
**审稿建议。** 同时报告 FE 与 FD 的点估计、标准误、残差自相关与 Wooldridge 检验，说明效率选择依据；若二者符号/大小差异大，进一步检查单位根、弱工具与测量误差。T=2 恒等只是代数事实，不能推广到 T≥3。
''',{k:m[k] for k in ['beta_fe_t2','beta_fd_t2','abs_diff_t2','beta_fe_t6','se_fe_t6','beta_fd_t6','se_fd_t6','wooldridge_rho_de','wooldridge_f_stat']},['read_file','python'])

add('Q044', r'''
### Q044 差分误差的 −0.5 自相关、RE 组内相关与 GLS 准去均值

**1. i.i.d. 原误差下一阶差分误差的自相关。** 设 $e_{it}\stackrel{i.i.d.}{\sim}(0,\sigma_e^2)$，$\Delta e_{it}=e_{it}-e_{i,t-1}$。则
$$\operatorname{Var}(\Delta e_{it})=\operatorname{Var}(e_{it})+\operatorname{Var}(e_{i,t-1})=2\sigma_e^2,$$
$$\operatorname{Cov}(\Delta e_{it},\Delta e_{i,t-1})
=\operatorname{Cov}(e_{it}-e_{i,t-1},e_{i,t-1}-e_{i,t-2})
=-\operatorname{Var}(e_{i,t-1})=-\sigma_e^2,$$
因为其他项协方差为零（$e_{it}$ 与过去独立，$e_{i,t-2}$ 与 $e_{it},e_{i,t-1}$ 独立）。故
$$\operatorname{Corr}(\Delta e_{it},\Delta e_{i,t-1})
=\frac{-\sigma_e^2}{2\sigma_e^2}=-\frac12.$$
即差分误差是 MA(1)，一阶自相关 −0.5，高阶为零。$T\ge3$ 时 FD 的误差协方差矩阵不是 $\sigma^2 I$，OLS 虽无偏/一致，但不再 BLUE；GLS（对 MA(1) 结构变换）才有效。若原误差是随机游走，差分误差变为白噪声，结论反转。这解释了 Q043 中 $\hat\rho_{\Delta e}$ 远离 −0.5 时 FD 反而更有效。

**2. RE 复合误差的组内相关。** $y_{it}=\beta_0+\beta_1x_{it}+u_i+e_{it}$，$u_i\perp e_{it}$，$\operatorname{Var}(u_i)=\sigma_u^2$，$\operatorname{Var}(e_{it})=\sigma_e^2$。复合误差 $\varepsilon_{it}=u_i+e_{it}$：
$$\operatorname{Var}(\varepsilon_{it})=\sigma_u^2+\sigma_e^2,$$
$$\operatorname{Cov}(\varepsilon_{it},\varepsilon_{is})=\operatorname{Cov}(u_i+e_{it},u_i+e_{is})
=\operatorname{Var}(u_i)=\sigma_u^2\quad(t\neq s),$$
因为 $e_{it}$ 与 $e_{is}$ 独立、$u_i$ 与 $e$ 独立。故同一企业任意两期相关系数
$$\rho=\operatorname{Corr}(\varepsilon_{it},\varepsilon_{is})
=\frac{\sigma_u^2}{\sigma_u^2+\sigma_e^2},$$
与 $t,s$ 无关，误差矩阵为等相关的“复合对称”结构。$\rho>0$ 时混合 OLS 的标准误被低估、GLS 更有效；$\rho$ 越大，个体效应越重要。 

**3. 准去均值与边界极限。** RE-GLS 对平衡面板做
$$y_{it}^*=y_{it}-\theta\bar y_i,\qquad x_{it}^*=x_{it}-\theta\bar x_i,$$
其中
$$\theta=1-\sqrt{\frac{\sigma_e^2}{\sigma_e^2+T\sigma_u^2}}
=1-\sqrt{\frac{1}{1+T(\sigma_u^2/\sigma_e^2)}}.$$
边界：
- $\sigma_u^2=0$：$\theta=1-\sqrt{1}=0$，$y^*=y$，RE 退化为**混合 OLS**（无 individual effect，直接池化）。
- $T\to\infty$ 或 $\sigma_u^2/\sigma_e^2\to\infty$：$\theta\to1$，$y^*\to y_{it}-\bar y_i$，RE 收敛于**固定效应/组内估计**（个体效应被完全去除）。 
- $\sigma_u^2\to\infty$ 且 $T$ 固定：$\theta\to1$，同样趋近 FE。 
- $\sigma_e^2\to0$：$\theta\to1$，FE。 
$\theta\in[0,1]$，介于 OLS（0）与 FE（1）之间；$\rho$ 越大、$T$ 越大，$\theta$ 越接近 1。

**数值。** $\sigma_u=1.5\Rightarrow\sigma_u^2=2.25$，$\sigma_e^2=1$，$T=6$：
$$\rho=\frac{2.25}{2.25+1}=\frac{2.25}{3.25}=0.692308,$$
$$\theta=1-\sqrt{\frac{1}{1+6\times2.25}}
=1-\sqrt{\frac{1}{14.5}}
=1-0.262613=0.737387.$$
**核心指标。** `iid_diff_autocorr` = **−0.500000**；`re_icc_rho` = **0.692308**；`re_gls_theta` = **0.737387**。

**含义。** 本例组内相关系数 0.692、$\theta=0.737$，随机效应很重要：混合 OLS 会严重低估标准误，FE 则去掉过多横截面信息；RE-GLS 在“保留组间信息”和“扣除个体效应”之间取折中。若 $\rho$ 接近 1 或 $T$ 很大，RE 几乎等于 FE；若 $\rho$ 接近 0，RE 几乎等于 OLS。选择时需做 Hausman/Mundlak 检验，并报告 $\rho,\theta$ 与方差分解。
''',{k:m[k] for k in ['iid_diff_autocorr','re_icc_rho','re_gls_theta']},['reasoning'])

add('Q045', r'''
### Q045 面板模型选择树：OLS → RE → FE、Mundlak、Hausman 与 BP-LM

两张面板均为 90 家×5 年=450 行。面板 A 的 $x$ 与个体效应相关（内生），面板 B 的 $x,w$ 与个体效应不相关。

| 面板 A（T1） | 混合 OLS | RE | FE |
|---|---:|---:|---:|
| $x$ 系数 | 2.219825 | 1.912572 | 1.570109 |

**核心指标 A。** `t1_beta_ols` = **2.219825**；`t1_beta_re` = **1.912572**；`t1_beta_fe` = **1.570109**；`t1_mundlak_chi2` = **185.839943**。三者严格满足 $\hat\beta_{OLS}>\hat\beta_{RE}>\hat\beta_{FE}$：混合 OLS 把个体效应与 $x$ 的相关全部归给 $x$；RE 部分扣除；FE 完全扣除，得到 1.570。按 `firm_id` 聚类的 Mundlak CRE 检验对 `mean(x), mean(w)` 联合 Wald $\chi^2=185.84$（$p<10^{-40}$），强烈拒绝“个体效应与解释变量不相关”，故面板 A 应选 **FE**，RE/OLS 不一致。

| 面板 B（T2） | 估计值 |
|---|---:|
| 混合 OLS | 1.712993 |
| RE | 1.681624 |
| FE | 1.678841 |
| Hausman $\chi^2(2)$ | 0.075038 |
| Mundlak 聚类 $p$ | 0.841880 |
| BP-LM 随机效应统计量 | 95.609202 |
| RE 组内相关 $\hat\rho$ | 0.734674 |
| RE 准去均值 $\hat\theta$ | 0.740455 |

**核心指标 B。** `t2_hausman_chi2` = **0.075038**；`t2_mundlak_p` = **0.841880**；`t2_bplm_stat` = **95.609202**；`t2_re_rho` = **0.734674**；`t2_re_theta` = **0.740455**。

**面板 B 的检验顺序。** 先做 Hausman：$\chi^2(2)=0.075$，远小于临界值，不能拒绝 RE；聚类稳健 Mundlak 检验 $p=0.842$，同样不拒绝“均值与个体效应无关”。二者一致支持 RE。但“不能拒绝 RE”不等于“没有个体效应”：继续做 Breusch–Pagan (1980) LM，检验 $H_0:\sigma_u^2=0$（混合 OLS）对 $H_1:\sigma_u^2>0$：
$$LM=\frac{NT}{2(T-1)}\left[\frac{\sum_i(\sum_t e_{it})^2}{\sum_i\sum_t e_{it}^2}-1\right]^2=95.609,$$
在单侧混合分布下高度显著，拒绝“无个体效应”，故不能退回混合 OLS。最终选择 **RE**：$\hat\rho=0.735$、$\hat\theta=0.740$ 说明个体效应占复合误差方差约 73.5%，RE 通过准去均值保留了组间变异，同时允许个体效应随机；FE 虽一致但会丢弃 $x,w$ 的组间信息，标准误更大、无法估计不随时间变化的变量，因此在面板 B 上 RE 优于 FE。RE 的 $\theta$ 接近 0.74，说明它已接近 FE，但仍保留约 26% 的组间信息。

**模型选择树的一般逻辑。** 由一般到特殊：先比较 RE 与 FE（Hausman/Mundlak）判断个体效应是否与解释变量相关：若拒绝，选 FE；若不拒绝，再检验个体效应是否存在（BP-LM）：若拒绝，选 RE；若不拒绝，选混合 OLS。Mundlak 的优点是： (i) 可在聚类稳健下做 Wald，不依赖 Hausman 的协方差差矩阵正定； (ii) 能分别检验每个时变变量的相关性； (iii) 对非平衡/异方差更稳健； (iv) 同时给出“相关随机效应”的显式参数与经济解释。经典 Hausman 在有限样本、异方差/聚类下可能出现负卡方或非正定，需用 Mundlak/CRE 或稳健 Hausman 修正。面板 A 的 Hausman 若算也可能负/不稳定，Mundlak 的 185.8 给出明确拒绝。

**结论。** 面板 A 个体效应与 $x$ 强相关，Mundlak 拒绝，必须 FE；面板 B Hausman、Mundlak 均不拒绝，BP-LM 拒绝无个体效应，最终 RE。RE 在面板 B 的效率优势来自利用组间信息、减少待估个体参数；若使用 FE，仍一致但损失约 $N$ 个自由度，且无法识别时不变变量。
''',{k:m[k] for k in ['t1_beta_ols','t1_beta_re','t1_beta_fe','t1_mundlak_chi2','t2_hausman_chi2','t2_mundlak_p','t2_bplm_stat','t2_re_rho','t2_re_theta']},['read_file','python'])

add('Q046', r'''
### Q046 TWFE 下经验一次项被吸收、二次项仍可识别的代数证明

**1. 一次项与个体 FE、年份 FE 精确共线。** 对样本期内无间断就业的个体，工龄
$$\text{exper}_{it}=e_{i0}+(t-t_0).$$
右边第一项 $e_{i0}$ 只随个体变化（个体固定效应），第二项 $t-t_0$ 只随时间变化（年份固定效应，且是线性趋势，年份虚拟变量张成它）。因此
$$\text{exper}_{it}=e_{i0}\cdot1+\mathbf{1}\cdot(t-t_0)\in\operatorname{span}\{\{\alpha_i\},\{\lambda_t\}\}.$$
在控制个体 FE 与年份 FE 后，$\text{exper}_{it}$ 的组内/双向去均值残差恒为零，设计矩阵列线性相关，系数不可识别，软件必须剔除。这也解释了 `educ`、`black`、`hispan` 等不随时间变化的变量被吸收；`exper` 虽随时间变化，但它是“个体截距 + 共同时间趋势”的精确和，同样被吸收。若样本有中断、兼职、不同起始年龄，`exper` 不再是个体常数加共同趋势，可能保留部分变异；本题持续就业设定下是 100% 共线。

**2. 二次项的交互变异。** 展开
$$\text{exper}_{it}^2=[e_{i0}+(t-t_0)]^2
=e_{i0}^2+2e_{i0}(t-t_0)+(t-t_0)^2.$$
三项中：
- $e_{i0}^2$ 只随个体变化，被个体 FE 吸收；
- $(t-t_0)^2$ 只随年份变化，被年份 FE 吸收；
- $2e_{i0}(t-t_0)$ 是**初始工龄与时间的交互**，既随个体变化（$e_{i0}$），又随年份变化（$t-t_0$，且斜率随个体不同）。它不属于个体 FE 的列空间（因为随时间变化），也不属于年份 FE 的列空间（因为随个体不同），因此提供了二维交互变异，使二次项系数 $a$ 可识别。等价地，一阶差分
$$\Delta\text{exper}_{it}^2=2e_{i0}+2(t-t_0)-1,$$
再减去同年份均值后，$2e_{i0}$ 被年份均值吸收，剩下的 $2e_{i0}$ 与时间趋势的交互仍随个体—年份变化；双向去均值后并不为零。交叉项 $2e_{i0}(t-t_0)$ 就是识别来源：它衡量“初始资历越高的个体，其资历平方随时间增长更快/更慢”，从而识别曲率。

**3. 是否违背“不可缺一次项”。** 没有。原模型
$$y_{it}=\alpha_i+\lambda_t+b\,\text{exper}_{it}+a\,\text{exper}_{it}^2+\gamma'W_{it}+u_{it}.$$
由于 $b\,\text{exper}_{it}=b e_{i0}+b(t-t_0)$，它完全被 $\alpha_i$ 与 $\lambda_t$ 吸收；因此估计时报告
$$y_{it}=\tilde\alpha_i+\tilde\lambda_t+a\,\text{exper}_{it}^2+\gamma'W_{it}+u_{it}$$
并不等于“人为令 $b=0$”，而是把 $b$ 重新分配到个体截距与年份效应中。对任意 $b$，$\tilde\alpha_i=\alpha_i+b e_{i0}$、$\tilde\lambda_t=\lambda_t+b(t-t_0)$，拟合值与 $a$ 完全不变。因此保留 $a$ 并不违反“二次回归不可缺一次项”：一次项没有在经济模型中被删掉，而是与 FE 完全共线、被重参数化吸收了。

**但边际回报不可单独识别。** 由于 $b$ 不可识别，工龄在某一具体资历点 $e^*$ 处的边际回报
$$\frac{\partial E[y]}{\partial \text{exper}}=b+2a e^*$$
也不能单独识别：改变 $b$、同时调整 $\alpha_i,\lambda_t$，拟合值不变。能被识别的是曲率 $a$、不同资历点之间边际回报的差异 $2a(e_1^*-e_2^*)$，以及二次项对工资的贡献 $a(\text{exper}^2)$。因此论文不能报告“某工龄点的边际回报水平”，只能报告曲率/不同点的斜率差异，或明确用额外假设（如某点基准斜率=0）做规范化。Wooldridge Table 14.2 保留 `exper²` 是因为它提供了 $b$ 无法提供的交互信息；一次项被吸收不是模型错误，而是 FE 与二次项共同识别的结果。
''',{},['reasoning'])

add('Q047', r'''
### Q047 TWFE 共线吸收与 Within/Between/Overall 三类 R²

数据 100 名经理人 6 年平衡面板。RE 含全部五个解释变量，`educ` 可识别；FE 与 TWFE 则分别吸收不随时间变化/与年份共线的变量。

| 模型/统计量 | 数值 |
|---|---:|
| RE Within $R^2$ | 0.796391 |
| RE Between $R^2$ | 0.457712 |
| RE Overall $R^2$ | 0.499721 |
| 单向个体 FE Within $R^2$ | 0.808652 |
| TWFE 被剔除变量数 | 2 |
| TWFE `exper2` 系数 | −0.001192 |
| TWFE `exper2` 聚类 SE | 0.000162 |
| TWFE `union_d` 系数 | 0.103275 |

**核心指标。** `re_within_r2` = **0.796391**；`re_between_r2` = **0.457712**；`re_overall_r2` = **0.499720**；`fe1way_within_r2` = **0.808652**；`twfe_dropped_vars_count` = **2**；`twfe_beta_exper2` = **−0.001192**；`twfe_se_exper2` = **0.000162**；`twfe_beta_union` = **0.103275**。

**三类 R² 的含义。** RE 的 Within $R^2$ 衡量解释变量对“去个体均值”后工资变动的解释力；Between 衡量个体均值层面的解释力；Overall 衡量原始水平（混合）层面的解释力。本例 Within 0.796 很高，说明资历、工会、业绩等时变变量解释了大部分工资增长；Between 0.458，主要由不随时间变化的 `educ` 与个体均值差异贡献；Overall 0.500，介于两者之间。单向 FE 的 Within $R^2=0.8087$，略高于 RE 的 Within，因为 FE 用个体虚拟变量吸收了更多组间水平，且只用组内变异拟合。TWFE 同时控制个体与年份 FE，额外吸收共同时间趋势，Within 可能进一步变化；但 TWFE 的 R² 定义与单/双向有关，不能直接与 RE 的 Overall 比较。

**共线吸收。** 单向 FE 中，`educ` 不随时间变化，被个体 FE 完全吸收；`exper` 仍随时间增长，且没有年份 FE，故保留。TWFE 中：`educ` 被个体 FE 吸收；`exper=e_i0+(t-t0)` 被个体 FE 与年份 FE 的线性组合吸收（Q046 证明）；因此 5 个解释变量中 2 个被剔除，保留 `exper2, union_d, roa_perf`。`exper2` 的交互项 $2e_{i0}(t-t_0)$ 未被吸收，系数 −0.001192、聚类 SE 0.000162，高度显著：资历回报呈凹形，新增一年资历的工资回报随资历下降。`union_d` 系数 0.1033，表示工会/协会溢价约 10.3%。 

**为什么 RE 能识别 educ 而 FE 不能。** RE 把个体效应 $u_i$ 当作随机误差，允许 `educ` 与 `lwage` 的组间相关进入识别；`educ` 的变化只来自个体间，系数由组间变异估计。FE 的个体虚拟变量与 `educ` 完全共线，无法分离“教育回报”与“个体不可观测能力”。因此若研究教育回报，FE 不是合适工具；若研究时变变量（工会、业绩、资历曲率），FE 更干净。TWFE 的 `exper2` 识别依赖初始资历×时间的交互，需样本中存在不同初始工龄；若所有个体同一年入职、初始工龄相同，交互也退化，二次项将被吸收。本例 `exper` 从 17 到 27、个体初始工龄不同，故可识别。

**结论。** 三类 R² 不可混用：RE 的 Within 与 FE 的 Within 可比，RE 的 Between/Overall 描述组间与整体拟合，FE 无法报告有意义的 Between。TWFE 剔除 2 个变量（educ、exper）是代数共线，不是模型设定错误；`exper2` 的显著系数来自交互变异，不代表“缺少一次项”。论文应解释被吸收变量、报告 Within/Overall 的定义与比较边界，并避免用 Overall R² 比较 FE 与 RE。
''',{k:m[k] for k in ['re_within_r2','re_between_r2','re_overall_r2','fe1_within_r2','twfe_dropped_vars_count','twfe_beta_exper2','twfe_se_exper2','twfe_beta_union']},['read_file','python'])

add('Q048', r'''
### Q048 xtsum 方差分解与 Zhou (2001) 慢变量固定效应陷阱

数据为 120 家公司 6 年治理面板。`mng_own` 的组间标准差 0.1547、组内标准差 0.0329、总标准差 0.1576，组内方差仅占总方差 4.36%。这说明管理层持股绝大部分变异是“公司之间”的持久差异，而非“同一公司内部的年度调整”。

| 统计量 | 数值 |
|---|---:|
| 总标准差 | 0.157640 |
| 组间标准差 | 0.154705 |
| 组内标准差 | 0.032911 |
| 组内方差占比 | 0.043588 |
| 混合 OLS `mng_own` | 1.039082 |
| RE `mng_own` | 0.898401 |
| Firm FE `mng_own` | 0.285709 |
| FE $p$ 值 | 0.094672 |

**核心指标。** `sd_overall` = **0.157640**；`sd_between` = **0.154705**；`sd_within` = **0.043588**；`within_var_share` = **0.043588**；`beta_pooled_ols` = **1.039082**；`beta_re` = **0.898401**；`beta_firm_fe` = **0.285709**；`p_firm_fe` = **0.094672**。

**系数变化。** 混合 OLS 中 `mng_own` 系数 1.039（聚类 SE 0.097，高度显著），RE 为 0.898，Firm FE 降到 0.286（聚类 SE 0.171，$p=0.095$，10% 水平边缘）。FE 相对 OLS 下降约 72.5%，与题干的“暴跌逾 75%”方向一致（具体数值随数据）。从“统计显著”到“边缘不显著”并非因为 FE 更“正确”，而是因为 FE 抽走了 95.6% 的横截面信号，只剩 4.36% 的组内变异来识别；在如此小的组内变异下，标准误必然放大，点估计对测量误差也极其敏感。

**Zhou (2001) 的双重机制。** 第一，**抽干横截面信号**：企业治理变量（管理层持股、董事会结构、股权集中度）通常是慢变量，组间差异大、组内变化小。企业 FE 只使用同一公司内部的时间变化；当组内变异占比极低时，FE 的识别变异接近零，标准误按 $1/\sqrt{\text{组内变异}}$ 放大，功效急剧下降。第二，**放大测量误差衰减**：FE 去均值同时去掉了慢变量的持久成分，留下的组内变异中测量误差占比更高；经典测量误差的衰减因子 $\frac{\sigma_{\text{true,within}}^2}{\sigma_{\text{true,within}}^2+\sigma_e^2}$ 随真实组内方差缩小而更接近 0。若 `mng_own` 的组内真实变异只有 0.0436，而测量误差方差占一定比例，FE 系数会被严重衰减，甚至趋于零。Zhou 批评的不是“FE 控制不可观测企业效应”这一逻辑，而是“所有公司金融研究都盲目加企业 FE”的做法：对慢变量，FE 可能把真实激励效应衰减掉，导致“加 FE 后不显著”被误读为“原效应是伪相关”。

**不能武断解读。** FE 系数下降也可能确实来自未观测企业效应：例如业绩好的公司更容易授予股权、或 CEO 能力同时影响持股与 Tobin Q。FE 不显著不能证明“横截面正相关全是遗漏企业效应”，也不能证明“FE 正确所以效应为零”。正确解读需结合： (i) 组内变异是否足够（xtsum、within share）； (ii) 测量误差（重复测量、工具变量、衰减修正）； (iii) 组间与组内估计的经济含义（长期水平效应 vs 短期冲击）； (iv) 是否有外生治理冲击提供组内变异； (v) 同时报告 Pooled/RE/FE 与 Mundlak CRE。若研究问题是“连续持股水平的长期激励效应”，组间变异有意义，RE/OLS 可能更合适；若研究“同一公司增减持股的短期效应”，FE 更可信，但需处理测量误差与功效。 

**规范建议。** 对慢变量，应报告 xtsum 方差分解、组内变异占比、测量误差诊断和 FE 的功效/MDE；若组内变异 <15%，不要仅凭 FE 不显著就否定假设，也不要仅凭 Pooled 显著就接受因果。可用长期差分、工具变量、外生政策冲击或重复测量误差模型补充；并在论文中明确“FE 估计的是组内效应”，其经济含义与横截面效应不同。Zhou (2001) 的核心警示是：固定效应不是万能解药，对慢变量它可能抽走识别信息、放大衰减，必须与测量误差和功效分析一起讨论。
''',{k:m[k] for k in ['sd_overall','sd_between','sd_within','within_var_share','beta_pooled_ols','beta_re','beta_firm_fe','p_firm_fe']},['read_file','python'])

add('Q049', r'''
### Q049 慢变量 FE 衰减放大、Hausman 非正定与 Mundlak CRE

**1. 任意有限 $T$ 的 OLS/FE 衰减。** 真实模型 $y_{it}=\alpha+\beta x_{it}^*+v_{it}$，$v_{it}\perp x_{is}^*$，$x_{it}^*=\mu_i+\xi_{it}$，$\mu_i\sim(0,\sigma_\mu^2)$，$\xi_{it}\sim(0,\sigma_\xi^2)$，观测 $x_{it}=x_{it}^*+e_{it}$，$e_{it}\sim(0,\sigma_e^2)$。定义 $x^*_{it}=\mu_i+\xi_{it}$，$\operatorname{Var}(x^*)=\sigma_\mu^2+\sigma_\xi^2$。混合 OLS 的分子为 $\operatorname{Cov}(x,x^*)=\sigma_\mu^2+\sigma_\xi^2$，分母为 $\operatorname{Var}(x)=\sigma_\mu^2+\sigma_\xi^2+\sigma_e^2$，故
$$\operatorname{plim}\hat\beta_{OLS}
=\beta\frac{\sigma_\mu^2+\sigma_\xi^2}{\sigma_\mu^2+\sigma_\xi^2+\sigma_e^2}.$$
对任意 $T\ge2$，组内去均值：
$$x_{it}-\bar x_i=(\xi_{it}-\bar\xi_i)+(e_{it}-\bar e_i),$$
因为 $\mu_i$ 被去除。且 $E[(\xi_{it}-\bar\xi_i)^2]=\frac{T-1}{T}\sigma_\xi^2$，$E[(e_{it}-\bar e_i)^2]=\frac{T-1}{T}\sigma_e^2$、交叉协方差为零，故
$$\operatorname{plim}\hat\beta_{FE}
=\beta\frac{\frac{T-1}{T}\sigma_\xi^2}{\frac{T-1}{T}\sigma_\xi^2+\frac{T-1}{T}\sigma_e^2}
=\beta\frac{\sigma_\xi^2}{\sigma_\xi^2+\sigma_e^2}.$$
$T$ 在分子分母抵消，故 FE 的保留比例与 $T$ 无关（$T\ge2$）；OLS 的保留比例也与 $T$ 无关。两者之差在于 OLS 的“信号”包含持久组间 $\sigma_\mu^2$，而 FE 只剩组内 $\sigma_\xi^2$。当 $\sigma_\mu^2$ 大（慢变量）、$\sigma_\xi^2$ 小、$\sigma_e^2$ 不小，FE 保留比例很低，衰减远大于 OLS。 

代入 $\sigma_\mu^2=0.90,\sigma_\xi^2=0.10,\sigma_e^2=0.10$：
$$\frac{\operatorname{plim}\hat\beta_{OLS}}{\beta}
=\frac{0.90+0.10}{0.90+0.10+0.10}=\frac{1.00}{1.10}=0.909091,$$
$$\frac{\operatorname{plim}\hat\beta_{FE}}{\beta}
=\frac{0.10}{0.10+0.10}=0.500000,$$
FE 的相对衰减偏误为 $1-0.5=0.500000$。也就是说，FE 虽然消除了个体效应混淆，却把真实斜率衰减一半；OLS 只衰减 9.1%。这不是说 FE 有偏于“因果”（在无个体效应混淆、仅测量误差下，FE 与 OLS 都有衰减，FE 更严重），而是说慢变量加测量误差时 FE 的信号损失更大。若存在个体效应与 $x$ 相关，OLS 还有 OVB，需比较偏差方向；不能仅看衰减。 
**核心指标。** `ols_retention_ratio` = **0.909091**；`fe_retention_ratio` = **0.500000**；`fe_attenuation_pct` = **0.500000**。

**2. Hausman 协方差差非正定。** 经典 Hausman 统计量 $H=(\hat\beta_{FE}-\hat\beta_{RE})'[\hat V_{FE}-\hat V_{RE}]^{-1}(\hat\beta_{FE}-\hat\beta_{RE})$ 依赖
$$\operatorname{Var}(\hat\beta_{FE}-\hat\beta_{RE})=\operatorname{Var}(\hat\beta_{FE})-\operatorname{Var}(\hat\beta_{RE}),$$
该等式成立需要： (i) 在 $H_0$ 下 RE 是**渐近有效**的（同方差、无序列相关、个体效应与 $X$ 不相关）； (ii) $\operatorname{Cov}(\hat\beta_{FE},\hat\beta_{RE})=\operatorname{Var}(\hat\beta_{RE})$（RE 有效意味着其方差达到下界）； (iii) 两个估计量的协方差矩阵可一致估计。有限样本、异方差、组内序列相关、聚类、非平衡面板下，RE 不再有效，或 $\hat V_{FE}-\hat V_{RE}$ 的差不是半正定；样本实现中可能出现负特征值，导致 $H<0$ 或“负卡方”。此时不应硬算，应改用聚类稳健 Mundlak CRE 或稳健 Hausman（如 Wooldridge 的辅助回归），后者只需对均值项做 Wald 检验，不依赖协方差差正定。 

**3. Mundlak CRE 与 FE 等价。** 设 $u_i=\psi+\bar x_i'\gamma+r_i$，则
$$y_{it}=\beta_0+x_{it}'\beta+\bar x_i'\gamma+r_i+e_{it}.$$
用 FWL 对 $\bar x_i$（组均值）和常数做残差化：$x_{it}$ 减去其个体均值 $\bar x_i$，得到 $\ddot x_{it}$；$y_{it}$ 同样减去 $\bar y_i$。由于 $\bar x_i$ 在个体内不随时间变化，它与 $\ddot x_{it}$ 正交；GLS/OLS 对 $x_{it}$ 的系数只由组内变异识别，正是 FE：
$$\hat\beta_{CRE}
=\left(\sum_{i,t}\ddot x_{it}\ddot x_{it}'\right)^{-1}
\left(\sum_{i,t}\ddot x_{it}\ddot y_{it}\right)
=\hat\beta_{FE}.$$
（在平衡面板、RE-GLS 权重下，准去均值后的 $\bar x_i$ 仍只影响组间方程；时变 $x$ 的系数等价于组内估计。）检验 $H_0:\gamma=0$ 即检验“个体效应与解释变量不相关”，这就是 Mundlak 检验。相比经典 Hausman，CRE 的三大优势： (i) 可用聚类稳健 Wald，不依赖 $\hat V_{FE}-\hat V_{RE}$ 正定； (ii) 能分别检验每个变量的相关性，并估计 $\gamma$ 的大小/方向； (iii) 对非平衡面板、异方差、序列相关更稳健，且可同时保留时不变变量（其系数由组间识别）。 

**结论。** 慢变量 + 测量误差时，FE 的衰减可能远大于 OLS（本例 0.5 vs 0.909），且组内变异占比低会放大这一衰减。Hausman 协方差差在有限样本/异方差下可能非正定，不能机械使用；Mundlak CRE 提供稳健的等价检验，并在随机效应框架下保留组间信息。选择 FE 还是 RE 不能只看 Hausman 的 $p$ 值，还要看组内变异、测量误差、研究问题的时间维度与估计目标的解释。
''',{'ols_retention_ratio':0.9090909091,'fe_retention_ratio':0.5,'fe_attenuation_pct':0.5},['reasoning'])

add('Q050', r'''
### Q050 高维固定效应：单元素组剔除、点估计不变与嵌套聚类自由度

数据 260 行、104 家企业、18 个城市聚类。模型中 52 家新上市企业仅出现 1 期，形成单元素组（singleton groups）。用 `reghdfe`（企业 FE + 行业×年份 FE，城市聚类）对比 `keepsingletons` 与严格剔除：

| 设定 | 样本量 | 吸收自由度 | `x` 系数 | 聚类 SE | $t$ |
|---|---:|---:|---:|---:|---:|
| 保留单元素组（错误） | 260 | 15 | 0.839577 | 0.084781 | 9.902916 |
| 剔除单元素组（正确） | 208 | 15 | 0.839577 | 0.085539 | 9.815149 |

**核心指标。** `n_keep_singletons` = **260**；`singletons_dropped` = **52**；`n_drop_singletons` = **208**；`beta_x` = **0.839577**；`abs_beta_diff` = **0.000000**；`se_keep_wrong` = **0.084781**；`t_keep_wrong` = **9.902916**；`se_drop_reghdfe` = **0.085539**；`t_drop_reghdfe` = **9.815149**。

**点估计为何严格不变。** 单元素组指在某一固定效应维度下只出现一次的观测。对这家新企业，企业 FE 可以完美拟合其唯一观测，组内去均值后 $x$、$y$ 的残差都为零：
$$\tilde x_{it}=x_{it}-\bar x_i=0,\qquad \tilde y_{it}=y_{it}-\bar y_i=0.$$
因此它对 $\sum\tilde x\tilde x'$ 和 $\sum\tilde x\tilde y$ 的贡献都是零，不会改变 $\hat\beta$；但它会被计入样本量 $N$，从而影响标准误。剔除 52 个 singleton 后，$N$ 从 260 降到 208，点估计 0.839577 完全不变（差 0），但聚类 SE 从 0.084781 升到 0.085539，$t$ 从 9.903 降到 9.815。注意这里的 52 家新企业即使 $x,y$ 数值截然不同，也无法影响斜率，因为其组内变异为零。

**为什么保留会低估标准误。** 聚类稳健方差为 $V=q\cdot(X'X)^{-1}S(X'X)^{-1}$，其中 $q=\frac{G}{G-1}\frac{N-1}{N-K_{eff}}$。本题企业 FE 嵌套在城市聚类内（每家企业只属于一个城市），嵌套固定效应的自由度不进入分母；保留 52 个 singleton 使 $N$ 增加 52，但 $K_{eff}$ 不增加（它们的 FE 被嵌套吸收/不提供独立信息），于是 $q$ 变小、SE 被低估。`reghdfe` 报告吸收自由度 15（行业×年份等非嵌套部分），保留与剔除时相同，进一步说明 singleton 只改变 $N$ 与 $q$，不改变点估计。若不剔除，报告样本量虚增 25%，聚类标准误被压低约 0.9%，$t$ 值虚增；在更极端（如大量 singleton、少量非 singleton）情形下，$q\to1$，SE 会被严重低估，导致过度拒绝。

**规范处理。** 高维 FE 回归应默认剔除 singleton（`reghdfe` 默认 `drop singletons`）；若要保留，必须报告有效 cluster 数、被 singleton 占据的 cluster 数、$N$ 与 $K_{eff}$ 的变化、以及按嵌套结构修正的 $q$。更稳健的做法是用 wild cluster bootstrap、CR2 或设计效应调整；若 singleton 数量大，应检查它们是否代表特殊样本（新上市、并购、短暂存续），并分别报告全样本与剔除后的结果。不能因为点估计不变就认为“保留无所谓”：推断完全依赖 $N$ 与 $q$，singleton 正是通过 $q$ 影响显著性。
''',{k:m[k] for k in ['n_keep_singletons','singletons_dropped','n_drop_singletons','beta_x','abs_beta_diff','se_keep_wrong','t_keep_wrong','se_drop_reghdfe','t_drop_reghdfe']},['read_file','python'])

json.dump(A,open('_ans_05.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
print('wrote',len(A),[x['id'] for x in A])

