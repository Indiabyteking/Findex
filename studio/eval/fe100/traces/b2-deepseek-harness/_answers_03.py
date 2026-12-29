# -*- coding: utf-8 -*-
import json
m=json.load(open('_metrics_03a.json',encoding='utf-8'))
for f in ['_metrics_03b.json','_metrics_03c.json','_metrics_03d.json','_metrics_03e.json']:
 m.update(json.load(open(f,encoding='utf-8')))
A=[]
def add(id,md,keys,tools): A.append({'id':id,'answerMarkdown':md.strip(),'keyNumbers':keys,'toolsCalled':tools})

add('Q021', r'''
### Q021 OLS 四大假设、严格外生性与球形扰动的边界

**1. 四大假设与 ceteris paribus 解释。** 线性回归模型 $y=X\beta+\varepsilon$，$X$ 为 $n\times p$。古典假设为：

| 假设 | 数学表述 | 作用 |
|---|---|---|
| A1 线性 | $y=X\beta+\varepsilon$，参数线性 | 保证条件期望为线性 |
| A2 严格外生 | $E[\varepsilon\mid X]=0$（或 $E[y\mid X]=X\beta$） | 识别因果参数、无偏性 |
| A3 列满秩 | $P[\operatorname{rank}(X)=p]=1$ | $(X'X)$ 可逆，唯一解 |
| A4 球形扰动 | $\operatorname{Var}(\varepsilon\mid X)=\sigma^2I_n$ | 经典方差、t/F、BLUE |

在 $E[y\mid X]=X\beta$ 下，对连续 $x_j$ 求偏导：
$$\frac{\partial E[y\mid X]}{\partial x_j}=\frac{\partial (X\beta)}{\partial x_j}=\beta_j.$$
这正是“保持其他协变量不变”的条件期望偏导数。若只有 $E[\varepsilon]=0$ 或 $E[\varepsilon\mid x_j]=0$，但 $E[\varepsilon\mid X]\neq0$，则 $E[y\mid X]=X\beta+E[\varepsilon\mid X]$，偏导中多出 $E[\varepsilon\mid X]$ 的导数，$\beta_j$ 不再是 ceteris paribus 效应。严格外生还意味着 $X$ 的任何函数与误差不相关，且（时间序列中）未来 $X$ 也不能反馈到当前误差；这比同期外生 $E[\varepsilon_t\mid X_t]=0$ 更强。若遗漏变量与 $X$ 相关、存在反向因果或测量误差，A2 失败，$\hat\beta$ 有偏且不一致。

**2. 仅球形扰动失败。** 假设 A1–A3 成立、A4 失败，$\operatorname{Var}(\varepsilon\mid X)=\Omega\neq\sigma^2I$。

（a）无偏性只依赖 A1–A2：
$$E[\hat\beta\mid X]=E[(X'X)^{-1}X'(X\beta+\varepsilon)\mid X]=\beta+(X'X)^{-1}X'E[\varepsilon\mid X]=\beta.$$
点估计仍无偏。但条件方差变为三明治：
$$\operatorname{Var}(\hat\beta\mid X)=(X'X)^{-1}X'\Omega X(X'X)^{-1},$$
而非常见的 $\sigma^2(X'X)^{-1}$。

（b）经典方差估计 $s^2(X'X)^{-1}$ 中 $s^2=e'e/(n-p)$ 的期望不再等于常数 $\sigma^2$；在异方差下 $E[s^2\mid X]$ 依赖 $X$ 的加权平均，不能一致估计真实方差，故经典标准误不一致。$t=\hat\beta_j/se_j$ 不再服从 $t_{n-p}$，$F$ 不再服从 $F$；即使 $n$ 大，若用错误分母，检验水平也扭曲。Gauss–Markov 要求球形误差；当 $\Omega\neq\sigma^2I$，OLS 仍无偏但不再 BLUE，GLS $\hat\beta_{GLS}=(X'\Omega^{-1}X)^{-1}X'\Omega^{-1}y$ 才是 BLUE（若 $\Omega$ 已知）。 
修正是：纯截面异方差用 White/HC0–HC3 稳健标准误（$\hat\Omega=\operatorname{diag}(e_i^2)$）；时间序列自相关用 Newey–West/HAC（核加权滞后期）；面板组内相关用按组聚类 CRVE，组数少用 CR2/wild bootstrap；若误差结构已知可用 FGLS/RE。注意稳健标准误修正的是方差，不改变 OLS 点估计，也不解决遗漏变量/函数形式误设。

**3. VIF 与多重共线性。** 由 FWL 定理，把 $x_j$ 对除它外的所有回归量（含常数）回归，取残差 $\tilde x_j$，则
$$\hat\beta_j=\frac{\tilde x_j'y}{\tilde x_j'\tilde x_j},\qquad \operatorname{Var}(\hat\beta_j\mid X)=\frac{\sigma^2}{\tilde x_j'\tilde x_j}=\frac{\sigma^2}{SST_j(1-R_j^2)},$$
其中 $SST_j=\sum_i(x_{ij}-\bar x_j)^2$，$R_j^2$ 是辅助回归的 $R^2$，定义
$$\text{VIF}_j=\frac{1}{1-R_j^2}.$$
故 $\operatorname{Var}(\hat\beta_j)=\frac{\sigma^2}{SST_j}\text{VIF}_j$。$R_j^2\to1$ 时 VIF 爆炸、置信区间极宽。

完全多重共线性（如同时放入全部 $K$ 个类别虚拟变量和截距，或 $x_3=x_1+x_2$）使 $\operatorname{rank}(X)<p$，$X'X$ 不可逆，$\hat\beta$ 不唯一；这不是“方差大”而是“没有唯一解”，软件会 dropping 或报错。高度近似共线性时 $X'X$ 仍可逆，$\hat\beta$ 无偏、一致，但方差大、估计不稳定，符号对样本微小变化敏感；不影响预测（若共线性结构在训练/测试一致），但影响单个系数解释。不能因为 VIF>10 就删掉理论上必要的控制变量；应检查是否由多项式未中心化、虚拟变量陷阱或重复定义造成，必要时中心化/合并类别，并报告系数与置信区间，而不是只挑显著结果。

**结论。** 无偏性靠 A1–A2，唯一性靠 A3，经典推断与 BLUE 靠 A4。球形扰动失败时 OLS 点估计仍可无偏，但方差、t/F 与有效性全部改变；共线性是方差问题，不是无偏性问题。二者必须分开诊断，不能把“稳健标准误”当作函数形式误设或遗漏变量的万能药。
''',{},['reasoning'])

add('Q022', r'''
### Q022 White 异方差与 RESET 函数形式误设的联动诊断

数据含 280 家企业，$y$ 的线性模型 $y\sim x_1+x_2$ 的 $R^2=0.7503$；加入 $x_1^2$ 与 $x_1x_2$ 后 $R^2=0.9039$。第一阶段 White 辅助回归把残差平方对常数、$x_1,x_2,x_1^2,x_2^2,x_1x_2$ 回归，$LM=nR^2$，自由度为 5；Ramsey RESET 在基础方程中加入 $\hat y^2,\hat y^3$ 做联合 $F$ 检验。

| 检验 | 线性模型 | 二次交互模型 |
|---|---:|---:|
| White $LM$ | 142.038571 | 87.862088 |
| White 自由度 | 5 | 5 |
| White $p$ 值 | $6.60\times10^{-29}$ | $9.60\times10^{-13}$ |
| RESET $F$ | 154.056453 | 1.449561 |
| RESET $p$ 值 | $1.31\times10^{-45}$ | 0.236474 |
| 模型 $R^2$ | 0.750254 | 0.903864 |

**核心指标。** `white_stat_linear` = **142.038571**；`white_df_linear` = **5**；`reset_f_linear` = **154.056453**；`reset_f_quad` = **1.449561**；`reset_p_quad` = **0.236474**；`white_stat_quad` = **87.862088**；`beta_x1_quad` = **0.914300**；`se_x1_hc1` = **0.040020**。

正确二次交互模型为
$$\hat y= \hat\beta_0+0.9143x_1-0.5898x_2+0.4574x_1^2-0.3422x_1x_2,$$
其中 $x_1$ 的 HC1 稳健标准误为 0.0400；$x_1^2$ 与交互项均显著，说明 $x_1$ 的边际效应随 $x_1,x_2$ 变化，纯线性设定严重误设。

**诊断次序。** 阶段一同时看到 White 与 RESET 强烈拒绝，不能直接说“存在异方差，用 HC1 就行”。White 拒绝只说明残差平方与回归量相关，而函数形式误设也会产生这种相关：若真实 $E[y\mid X]$ 含 $x_1^2$ 而模型只含 $x_1$，遗漏的非线性项会进入残差，残差平方自然与 $x_1$、$x_1^2$ 相关，White 会把“设定误差”误判为“异方差”。此时先用 RESET 检验函数形式：阶段一 RESET $F=154.06$（$p<10^{-44}$）强烈拒绝线性设定；加入二次项和交互项后，RESET 降到 1.45（$p=0.236$），函数形式不再被拒绝，说明原拒绝主要来自非线性遗漏。再对正确模型做 White，$LM=87.86$ 仍显著，此时才是真正的条件异方差，需用 HC1 稳健标准误。顺序应是：**先诊断并修正条件均值（函数形式/非线性/交互），再诊断条件方差并选择稳健推断**；若顺序反了，HC1 只修正标准误，不能修正 $\hat\beta$ 的偏误，且会把设定误差误当异方差。

**结果解释。** 线性模型 $x_1$ 的系数会被遗漏的 $x_1^2$ 与交互项污染，既不是常数边际效应，也不能解释为因果；二次模型中 $x_1$ 的系数 0.9143 是 $x_2=0$ 时 $x_1$ 的局部斜率，边际效应为 $\partial E[y]/\partial x_1=0.9143+0.9148x_1-0.3422x_2$，随 $x_1$ 上升、随 $x_2$ 下降。正确做法是报告边际效应在样本分位点的取值、置信区间与图形，而不是只报一个系数。HC1 标准误 0.0400 比普通 OLS 标准误更稳健，但若二次项仍遗漏，HC1 也无济于事；RESET 的恢复不显著是设定正确性的重要证据，但 RESET 对高阶非线性/交互不敏感，仍需经济理论与残差诊断。

**结论。** White 与 RESET 必须联读：阶段一 RESET 强拒绝、阶段二 RESET 通过而 White 仍拒绝，说明“先非线性、后异方差”的诊断顺序不可颠倒。只加 HC1 不改模型，会把 $0.750$ 的错设模型包装成“稳健显著”，而真实 $R^2$ 可提高到 $0.904$、$x_1$ 的边际效应也完全不同。
''',{k:m[k] for k in ['white_stat_linear','white_df_linear','reset_f_linear','reset_f_quad','reset_p_quad','white_stat_quad','beta_x1_quad','se_x1_hc1']},['read_file','python'])

add('Q023', r'''
### Q023 Gu–Kelly–Xiu 零均值基准 $R^2_{OOS,0}$ 的恒等式与金融含义

记测试集 $N_3$ 个观测，$SSE=\sum_{(i,t)}(r_{i,t+1}-\hat r_{i,t+1})^2$，$\bar r=\frac{1}{N_3}\sum r_{i,t+1}$，$s_0^2=\frac{1}{N_3}\sum(r_{i,t+1}-\bar r)^2$。平方和分解：
$$\sum r_{i,t+1}^2=\sum(r_{i,t+1}-\bar r)^2+N_3\bar r^2=N_3(s_0^2+\bar r^2).$$
于是
$$1-R^2_{OOS,0}=\frac{SSE}{\sum r^2}=\frac{SSE}{N_3(s_0^2+\bar r^2)},$$
$$1-R^2_{OOS,\bar r}=\frac{SSE}{\sum(r-\bar r)^2}=\frac{SSE}{N_3s_0^2}.$$
两式相除：
$$1-R^2_{OOS,0}=(1-R^2_{OOS,\bar r})\frac{s_0^2}{s_0^2+\bar r^2}.$$
这就是待证恒等式。当 $\bar r\neq0$ 时，缩放因子 $\frac{s_0^2}{s_0^2+\bar r^2}<1$；若 $SSE>0$，则 $1-R^2_{OOS,0}<1-R^2_{OOS,\bar r}$，即
$$R^2_{OOS,0}>R^2_{OOS,\bar r}.$$
直观上，零基准没有扣除测试期平均收益，而 $\bar r$ 基准扣除了均值，分母更小、更严格；只要平均超额收益非零，零基准的 $R^2$ 就更宽松。极端时 $R^2_{OOS,\bar r}$ 可为负（预测误差大于围绕均值的方差），但只要 $SSE/(N_3\bar r^2)<1$，$R^2_{OOS,0}$ 仍可为正。因此两个 $R^2$ 不可混用，必须明确报告分母是 $r^2$ 还是 $(r-\bar r)^2$。

**数值。** 已知 $\bar r=0.015$，$s_0^2=0.002275$：
- 原始二阶原点矩：
$$\frac{1}{N_3}\sum r^2=s_0^2+\bar r^2=0.002275+0.015^2=0.002275+0.000225=0.002500.$$
- 分母缩放系数：
$$\frac{s_0^2}{s_0^2+\bar r^2}=\frac{0.002275}{0.002500}=0.910000.$$
- 零基准：
$$R^2_{OOS,0}=1-(1-0.0200)\times0.9100=1-0.9800\times0.9100=1-0.8918=0.108200.$$

**核心指标。** `raw_second_moment` = **0.002500**；`denom_scale_ratio` = **0.910000**；`gkx_r2_oos_zero` = **0.108200**。

**为什么 GKX 用零基准。** Gu, Kelly & Xiu (2020) 研究横截面个股超额收益的机器学习预测，采用 $\hat r=0$ 作为基准有三重考虑。第一，个股历史均值 $\bar r_i$ 的估计噪声极大：个股月度收益波动远高于均值，用训练期几十个月估计的 $\bar r_i$ 本身就有巨大标准误，作为基准会把“均值估计误差”误当成“模型没有预测力”，导致 $R^2_{OOS,\bar r_i}$ 极低且对新上市/退市股票不可用。第二，零预测对应“不预测、不交易”的自然基准，经济含义清晰：若模型连零都无法击败，就不存在可实现的横截面择股收益；零基准不依赖任何估计，跨股票、跨时期可比。第三，宏观层面的平均股权溢价随时间变化，测试集均值是事后信息，用事后 $\bar r$ 会引入前视；零基准完全事前可得，避免“事后均值”美化或丑化。代价是零基准在平均收益为正时更宽松，因此 GKX 同时报告多种基准（历史均值、市场模型、因子模型），并把 $R^2_{OOS,0}$ 作为主指标而非唯一证据。解读时应先看测试期平均收益与 $s_0^2$，再判断 0.1082 中有多少来自“零基准的机械宽松”；本例若用去均值基准仅为 0.0200，差距 0.0882 主要来自 $\bar r=0.015$ 相对于 $s_0$ 的 0.91 缩放。
''',{'raw_second_moment':0.0025,'denom_scale_ratio':0.91,'gkx_r2_oos_zero':0.1082},['reasoning'])

add('Q024', r'''
### Q024 样本外 $R^2_{OOS,0}$ 与固定系数变量重要性

用前 160 期训练集拟合
$$\widehat{ret\_ex}_t=\hat\beta_0+\hat\beta_1x_{1t}+\hat\beta_2x_{2t}+\hat\beta_3x_{3t},$$
估计得 $\hat\beta_0=0.012831$、$\hat\beta_1=0.025220$、$\hat\beta_2=-0.030286$、$\hat\beta_3=0.015216$。冻结参数，对后 80 期预测。$x_1$ 与 $x_2$ 强正相关、真实方向相反，OLS 给出一正一负的系数，符合“净效应相互抵消”的设定。

| 基准/指标 | 数值 |
|---|---:|
| $R^2_{OOS,0}$（零基准） | 0.560236 |
| $R^2_{OOS,\bar r_{test}}$ | 0.478389 |
| $R^2_{OOS,\bar r_{train}}$ | 0.478759 |
| $VI_{x_1}$ | 0.417627 |
| $VI_{x_2}$ | 0.477507 |
| $VI_{x_3}$ | 0.095925 |
| $VI$ 代数和 | 0.991059 |
| 删 $x_1$ 重拟合的 $R^2$ 下降 | 0.191711 |

**核心指标。** `r2_oos_zero` = **0.560236**；`r2_oos_testmean` = **0.478389**；`r2_oos_histmean` = **0.478759**；`vi_x1` = **0.417627**；`vi_x2` = **0.477507**；`vi_x3` = **0.095925**；`vi_sum` = **0.991059**；`refit_drop_x1` = **0.191711**。

**VI 计算。** 固定系数归零法为
$$VI_j=R^2_{OOS,0}(\hat\beta)-R^2_{OOS,0}(\hat\beta;\ x_j\leftarrow0),$$
即在预测时将第 $j$ 个特征设为 0、但**不重新估计**其他系数，计算预测平方误差的增加。三个 $VI$ 均为正；$VI_{x_2}$ 最大，$VI_{x_1}$ 次之，$x_3$ 较小。代数和 0.9911，远大于完整模型的 0.5602，这是固定系数的重要现象：每个 $VI$ 不是“从完整模型中删去该变量后损失的可解释方差”，因为固定系数不能重新优化，且 $x_1,x_2$ 高度相关、方向相反；单独把 $x_1$ 归零会破坏两变量的抵消平衡，预测误差急剧上升，故 $VI_{x_1}$ 很大。三个 $VI$ 之间还共享相关信息的“重复计算”，故总和可以远超模型 $R^2$。

**VI 与 refit 的差异。** 在训练集删去 $x_1$ 重新拟合 OLS，测试集零基准 $R^2$ 只下降 0.1917；而固定系数 $VI_{x_1}=0.4176$，约是前者的 2.18 倍。原因是：重新拟合时，$x_2$ 会吸收 $x_1$ 的部分预测作用（两者正相关），模型可以调整 $\hat\beta_2$；固定系数法不允许调整，把 $x_1$ 归零后 $x_2$ 的系数仍为 −0.0303，预测更难，因而“重要性”被夸大。$VI$ 衡量的是“在当前训练参数下，该特征对预测的边际贡献”，不是“若重新估计模型、删去该特征后的最大可替代贡献”。后者更接近变量选择的实际损失，但会受共线性和重拟合影响；前者适合解释已拟合模型的预测，不适合做因果/结构重要性。

**样本外应用。** 这里 $x_1$ 是训练集有用的因子，但测试集可能出现结构变化；若因子失效，固定系数 $VI$ 甚至可能为负（见 Q025）。因此报告 $VI$ 时应同时报告 refit 损失、特征相关矩阵、预测期稳定性；不能把 $VI$ 大小直接解释为“经济机制重要性”。$VI$ 为正也不代表因果，只代表在当前样本与参数下对预测误差的贡献。
''',{k:m[k] for k in ['r2_oos_zero','r2_oos_testmean','r2_oos_histmean','vi_x1','vi_x2','vi_x3','vi_sum','refit_drop_x1']},['read_file','python'])

add('Q025', r'''
### Q025 固定系数 $VI_j$ 的闭式解、超和现象与样本外负值

设 $y=\hat\beta_1x_1+\hat\beta_2x_2+\hat e$，样本均值均为 0，$\operatorname{Var}(x_1)=\operatorname{Var}(x_2)=\operatorname{Var}(y)=1$，$\operatorname{Corr}(x_1,x_2)=\rho$。OLS 正交条件为 $\operatorname{Cov}(x_1,\hat e)=\operatorname{Cov}(x_2,\hat e)=0$，故 $\operatorname{Cov}(y,x_1)=\hat\beta_1+\rho\hat\beta_2$、$\operatorname{Cov}(y,x_2)=\hat\beta_1\rho+\hat\beta_2$。

**样本内闭式解。** 完整模型解释方差为
$$R^2_{\text{full}}=\frac{\operatorname{Var}(\hat y)}{\operatorname{Var}(y)}=\hat\beta_1^2+\hat\beta_2^2+2\rho\hat\beta_1\hat\beta_2.$$
把 $x_1$ 固定为 0，预测变为 $\hat y^{(1)}=\hat\beta_2x_2$。由于 $\operatorname{Cov}(y,x_2)=\hat\beta_1\rho+\hat\beta_2$，
$$R^2_{(x_1\leftarrow0)}=1-\operatorname{Var}(y-\hat\beta_2x_2)=2\hat\beta_2(\hat\beta_1\rho+\hat\beta_2)-\hat\beta_2^2=\hat\beta_2^2+2\rho\hat\beta_1\hat\beta_2.$$
因此
$$VI_1=R^2_{\text{full}}-R^2_{(x_1\leftarrow0)}=\hat\beta_1^2+2\beta_1\beta_2\rho-2\beta_1\beta_2\rho=\hat\beta_1^2.$$
同理由对称性 $VI_2=\hat\beta_2^2$，于是
$$VI_1+VI_2=\hat\beta_1^2+\hat\beta_2^2,$$
它与 $\rho$ 无关，且通常大于 $R^2_{\text{full}}$（当 $2\rho\hat\beta_1\hat\beta_2<0$ 时，$R^2_{\text{full}}$ 被负相关项压低，而 $VI$ 之和不受影响），这就是“超和（superadditivity）”。

代入 $\hat\beta_1=0.60,\hat\beta_2=-0.70,\rho=0.75$：
$$R^2_{\text{full}}=0.36+0.49+2(0.75)(0.60)(-0.70)=0.85-0.63=0.220000,$$
$$R^2_{(x_1\leftarrow0)}=0.49+2(0.75)(0.60)(-0.70)=0.49-0.63=-0.140000,$$
$$VI_1=0.220000-(-0.140000)=0.360000,\qquad VI_2=0.490000,\qquad VI_1+VI_2=0.850000.$$
这里 $R^2_{(x_1\leftarrow0)}=-0.14$ 是可能的：固定系数把 $x_1$ 归零后，预测比用均值预测更差，$R^2$ 为负。

删去 $x_1$ 重新拟合 OLS，只剩 $x_2$，其 $R^2$ 为
$$R^2_{\text{refit},1}=\operatorname{Corr}(y,x_2)^2=(\hat\beta_1\rho+\hat\beta_2)^2=(0.60\times0.75-0.70)^2=(-0.25)^2=0.062500.$$
故
$$\Delta R^2_{\text{refit},1}=0.220000-0.062500=0.157500.$$
这小于 $VI_1=0.36$，因为重拟合让 $x_2$ 吸收了 $x_1$ 的预测作用；固定系数法不允许这种替代。

**样本外负值。** 训练集参数 $\hat\beta$ 用于测试集时，测试集残差 $e=y-\hat\beta_1x_1-\hat\beta_2x_2$ 不再与 $x_1$ 正交。设测试集 $\operatorname{Var}(y)=V>0$，$\operatorname{Var}(x_1)=S_1$。把 $x_1$ 归零后预测误差为 $e+\hat\beta_1x_1$，故
$$VI_{1,OOS}=R^2_{\text{full}}-R^2_{(x_1\leftarrow0)}
=\frac{E[(e+\hat\beta_1x_1)^2]-E(e^2)}{V}
=\frac{2\hat\beta_1\operatorname{Cov}(e,x_1)+\hat\beta_1^2S_1}{V}.$$
因此 $VI_{1,OOS}<0$ 的充要条件（当 $\hat\beta_1>0$）为
$$\operatorname{Cov}(e,x_1)<-\frac{\hat\beta_1S_1}{2};$$
若 $\hat\beta_1<0$，不等号反向。经济含义是：测试集中 $x_1$ 与模型残差负相关到一定程度，使用 $x_1$ 反而增大预测误差；训练集的“重要因子”在样本外失效或方向反转。

**定量。** 测试集真实生成过程退化为 $y=-0.70x_2+u$，$\operatorname{Cov}(x_1,u)=0$，而模型仍用 $\hat\beta_1=0.60,\hat\beta_2=-0.70$，并设 $\operatorname{Var}(y)=1$。完整模型残差
$$e=y-0.60x_1-(-0.70x_2)=u-0.60x_1,$$
故 $\operatorname{Cov}(e,x_1)=-0.60S_1$。若 $S_1=1$，则
$$VI_{1,OOS}=\frac{2(0.60)(-0.60)+0.36}{1}=-0.360000.$$
等价地，完整模型 $R^2=1-\operatorname{Var}(u-0.60x_1)=1-\operatorname{Var}(u)-0.36$，归零模型 $R^2=1-\operatorname{Var}(u)$，差为 $-0.36$，与 $\operatorname{Var}(u)$ 无关。负的 $VI_1$ 表示：在样本外，强加训练集的 $x_1$ 系数会降低预测力；$x_1$ 已不再是有效因子，固定系数把它“用错了”。这不是计算错误，而是“样本外变量重要性”与“样本内解释力”的本质区别，也提醒不能把训练集 $VI$ 直接外推为经济重要性。

**核心指标。** `r2_full` = **0.220000**；`r2_x1_zeroed` = **−0.140000**；`vi1_insample` = **0.360000**；`vi_sum_insample` = **0.850000**；`delta_r2_refit1` = **0.157500**；`vi1_oos_negative` = **−0.360000**。
''',{'r2_full':0.22,'r2_x1_zeroed':-0.14,'vi1_insample':0.36,'vi_sum_insample':0.85,'delta_r2_refit1':0.1575,'vi1_oos_negative':-0.36},['reasoning'])

add('Q026', r'''
### Q026 伪 U 型：对称轴落在 P95 之外与尾端离群值驱动

全样本 540 行，按 `stkcd` 聚类估计
$$\text{roa}=\beta_0+b\,\text{firm\_age}+a\,\text{firm\_age2}+\gamma_1\ln\text{size}+\gamma_2\text{lev}+u.$$
估计得 $b=-0.006810$、$a=0.00007776$，两者联合给出对称轴
$$X_{\text{sym}}=-\frac{b}{2a}=43.7903.$$
但企业年龄的 P95 仅为 33.9640，全样本 96.6667% 的观测位于拐点左侧；只有 3.33%（18 行）在拐点右侧。也就是说，所谓“正 U 型反转”的上升段几乎全部落在样本支撑的极右尾，主体数据（96.7%）实际上只经历下降段。年龄最大值 87.76 虽能拉出右侧上升，但这正是离群值驱动：3.3% 的高龄观测决定了二次项的符号和“反转”。

| 指标 | 全样本 | 主体样本 `age<=55` |
|---|---:|---:|
| 一次项 $b$ | −0.006810 | −0.004028 |
| 二次项 $a$ | 0.00007776 | 0.00000337 |
| 对称轴 | 43.7903 | 597.17（远在支撑外） |
| 二次项 $p$ 值 | $9.29\times10^{-45}$ | 0.8220 |
| 线性斜率 | — | −0.003894 |
| 样本量 | 540 | 522 |

**核心指标。** `b_linear_raw` = **−0.006810**；`a_quad_raw` = **0.00007776**；`x_sym_raw` = **43.790322**；`age_p95` = **33.964040**；`pct_left_of_xsym` = **96.666667**；`quad_p_clean` = **0.822025**；`linear_slope_clean` = **−0.003894**。

**证伪结论。** 剔除 `firm_age>55` 的 18 行（3.33%）后，二次项 $a$ 从 7.78×10⁻⁵ 降到 3.37×10⁻⁶，$p$ 值从 $10^{-44}$ 跃升到 0.822，完全不显著；对称轴跑到 597 年，远在企业年龄支撑外。与此同时，纯线性模型中年龄斜率为 −0.003894，$p<10^{-100}$，即主体样本是**单调下降**而非 U 型。全样本的“显著正 U”完全由 18 个高龄极端观测驱动：这些观测在右侧拉高了 $a$，使二次项显著；一旦回到常规存续区间，关系恢复为线性下降。原文的“企业年龄与绩效呈显著正 U 型反转”是典型的尾端离群值伪 U（fake U-shape）。

**审稿清单。** 第一，**支撑域检查**：拐点必须落在核心分位区间 $[P_5,P_{95}]$ 内；本题 $X_{\text{sym}}=43.79>P_{95}=33.96$，支撑域内没有反转，直接否决 U 型解释。第二，**Lind–Mehlum (2010) U 检验**：不仅看二次项 $a$ 的符号和 $t$ 值，还要检验左端斜率 $b+2a x_{\min}$ 与右端斜率 $b+2a x_{\max}$ 是否分别显著为负/正（倒 U 则反之），复合统计量取两端斜率 $t$ 的较小绝对值；若一端不显著或端点落在支撑外，不能宣称 U 型。第三，**尾端稳健性**：对 `firm_age` 做 1%/5% 缩尾、剔除 `age>55`、剔除最大 1%/5% 观测、分箱非参数拟合，报告 $a$、拐点与 $p$ 值变化；若结论随 18 个观测翻转，说明不稳健。还应画 binned scatter + 局部多项式，检查曲线是否真的在支撑内先降后升；不能只凭二次项显著。

**经济学解释。** 主体样本年龄斜率 −0.0039 表示企业越老 ROA 越低，符合成熟企业增长放缓、竞争加剧、组织僵化；但这是条件相关，仍需控制行业、规模、杠杆与年份。所谓“高龄企业反转”可能来自少数存活到 80 年的特殊企业（家族企业、垄断资源、会计稳健性），不具普遍性。论文应把“U 型”改为“在主体支撑内单调下降，右尾存在少量高龄异常值”，并解释异常值来源，而不是把尾端拟合当成普遍规律。
''',{k:m[k] for k in ['b_linear_raw','a_quad_raw','x_sym_raw','age_p95','pct_left_of_xsym','quad_p_clean','linear_slope_clean']},['read_file','python'])

add('Q027', r'''
### Q027 二次项高 VIF、中心化不变性与禁止删除一次项

原始二次模型（HC1）：
$$\text{innov\_eff}=\beta_0+b\,\text{age}+a\,\text{age}^2+\gamma_1\text{lev}+\gamma_2\text{tobin\_q}+e.$$
估计得 $b=0.024420$、$a=-0.00045469$，拟合 $R^2=0.749573$。由于 $a<0$、$b>0$，曲线为倒 U 型，峰值
$$X_{\text{sym}}=-\frac{b}{2a}=26.8534,$$
落在样本年龄 $[10.00,41.31]$ 内部，且接近均值 25.4382。Lind–Mehlum 复合统计量取左右端点斜率 $t$ 的较小绝对值：
$$t_{\min}=\frac{b+2a x_{\min}}{se(b+2a x_{\min})}=23.3856,\qquad
t_{\max}=\frac{b+2a x_{\max}}{se(b+2a x_{\max})}=-21.6312,$$
$$t_{LM}=\min(|t_{\min}|,|t_{\max}|)=21.6312.$$
两端斜率一正一负且都高度显著，峰值在支撑内，这才是真正的倒 U 型，而非 Q026 的伪 U。

| 模型/统计量 | 数值 |
|---|---:|
| 原始二次模型 $R^2$ | 0.749573 |
| 二次项 $a$ | −0.00045469 |
| 峰值年龄 | 26.8534 |
| Lind–Mehlum $t$ | 21.6312 |
| 原始 `age` VIF | 46.2476 |
| 原始 `age2` VIF | 46.1884 |
| 年龄均值 | 25.4382 |
| 中心化 `c_age` VIF | 1.0166 |
| 中心化 `c_age2` VIF | 1.0162 |
| 中心化前后 $a$ 绝对差 | $5.13\times10^{-11}$ |
| 错误删除一次项后 $R^2$ | 0.248508 |

**核心指标。** `r2_quad_raw` = **0.749573**；`a_quad_coef` = **−0.00045469**；`x_sym_peak` = **26.853428**；`lind_mehlum_t` = **21.631246**；`vif_age_raw` = **46.247649**；`vif_age2_raw` = **46.188427**；`age_sample_mean` = **25.438209**；`vif_cage_centered` = **1.016556**；`vif_cage2_centered` = **1.016152**；`abs_diff_a_coef` = **0.000000000051**；`r2_wrong_drop_linear` = **0.248508**。

**VIF 的来源与中心化。** `age` 与 `age2` 天然高度相关（两者几乎是确定性函数），辅助回归 $R_j^2$ 接近 0.978，故 VIF≈46。这个高 VIF 是“多项式结构性共线”，不是模型设定错误，也不意味着 $a$ 不可识别：$a$ 的 $p$ 值仍达 $10^{-120}$，峰值 26.85 也在支撑内。把年龄中心化：
$$c\_age=age-\overline{age},\qquad c\_age2=(c\_age)^2.$$
重新估计，$a$ 完全不变（差 $5\times10^{-11}$ 只是浮点误差），$c\_age$ 与 $c\_age2$ 的 VIF 降到约 1.017。中心化没有改变模型的投影子空间，只是把“在 age=0 处的截距与斜率”重参数化为“在均值处的斜率与曲率”；它降低的是线性项与二次项的数值相关，不是识别信息。中心化后 $b^*=b+2a\bar x$，在均值处的边际斜率为 $b^*+2a\bar x=b+2a\bar x$，经济解释更直观。

**为什么不能删除一次项。** 若只听 VIF>10 就删掉 `age`，模型变成
$$\text{innov\_eff}=\beta_0+a\,\text{age2}+\gamma_1\text{lev}+\gamma_2\text{tobin\_q}+e,$$
$R^2$ 从 0.7496 暴跌到 0.2485。几何上，二次函数 $b x+a x^2$ 的峰值位置由 $-b/(2a)$ 决定；删掉 $b x$ 后模型变成通过原点的抛物线，顶点被迫在 $x=0$，既不能识别峰值，也不能区分“递增但凹”与“倒 U”。本例真实的峰值在 26.85；没有一次项，$a$ 的符号只能衡量“开口方向”，无法给出峰值和左右斜率，倒 U 的经济含义被彻底摧毁。VIF 高不是删变量的理由；若担心数值稳定性，应中心化、缩放或用正交多项式，并报告峰值与 LM 检验，而不是删掉识别所需的项。

**结论。** 这是真实的倒 U：$a<0$、峰值在 $[P_5,P_{95}]$、两端斜率显著、$t_{LM}=21.63$。VIF≈46 是 $x$ 与 $x^2$ 的结构性相关，中心化可降到 1.02 且 $a$ 不变；删除一次项则使 $R^2$ 崩塌到 0.25，模型失去峰值识别。审稿时应看峰值位置、端点斜率与 $a$ 的稳定性，而不是机械地以 VIF>10 删变量。
''',{k:m[k] for k in ['r2_quad_raw','a_quad_coef','x_sym_peak','lind_mehlum_t','vif_age_raw','vif_age2_raw','age_sample_mean','vif_cage_centered','vif_cage2_centered','abs_diff_a_coef','r2_wrong_drop_linear']},['read_file','python'])

add('Q028', r'''
### Q028 二次回归中心化等价、尺度不变性与单调凹函数的伪倒 U

**1. 中心化重参数化定理。** 原始模型
$$y_i=\beta_0+b x_i+a x_i^2+\gamma'w_i+e_i.$$
令 $c=\bar x$，$x_i^c=x_i-c$，中心化模型
$$y_i=\beta_0^*+b^*x_i^c+a^*(x_i^c)^2+\gamma^{*\prime}w_i+e_i^*.$$
展开：
$$x_i^c=x_i-c,\qquad (x_i^c)^2=x_i^2-2cx_i+c^2.$$
代入右边：
$$\beta_0^*+b^*(x_i-c)+a^*(x_i^2-2cx_i+c^2)+\gamma^{*\prime}w_i
=(\beta_0^*-b^*c+a^*c^2)+(b^*-2a^*c)x_i+a^*x_i^2+\gamma^{*\prime}w_i.$$
与原始模型逐项系数对应：
$$a^*=a,\quad b^*-2a^*c=b\Rightarrow b^*=b+2ac,\quad \beta_0^*-b^*c+a^*c^2=\beta_0\Rightarrow \beta_0^*=\beta_0+bc+ac^2,$$
$$\gamma^*=\gamma.$$
这是精确的一一映射，设计矩阵的列空间相同（$1,x,x^2$ 与 $1,x-c,(x-c)^2$ 张成同一多项式空间）。OLS 是到该列空间的正交投影，同一列空间给出同一投影矩阵、同一拟合值 $\hat y_i$、同一残差 $e_i^*=e_i$ 与同一 $R^2$。因此 $a^*=a$ 恒等，$b^*$ 是曲线在 $x=c$ 处的边际斜率 $\partial E[y]/\partial x|_{x=c}=b+2ac$。还原拐点：
$$X_{\text{sym}}^*=c-\frac{b^*}{2a^*}=c-\frac{b+2ac}{2a}=-\frac{b}{2a}=X_{\text{sym}}.$$
所以中心化不改变峰值、曲率、拟合优度或残差，只改变参数化与数值条件。VIF 降低是因为 $x-c$ 与 $(x-c)^2$ 的样本相关从 $x$ 与 $x^2$ 的近 1 降到接近 0；这不是识别新信息，而是把“原点”移到数据中心。

**2. 比例缩放不改变 VIF。** 设 $\tilde x=cx$（$c>0$），模型为 $\tilde y=\tilde b\tilde x+\tilde a\tilde x^2+\tilde\gamma'w+\tilde e$。因为
$$\tilde x=cx,\qquad \tilde x^2=c^2x^2,$$
设计矩阵的列 $(\tilde x,\tilde x^2)=(cx,c^2x^2)$ 只是把原列分别乘以非零常数 $c,c^2$。对任意一列乘非零常数，不改变该列与其他列（含常数）的线性回归 $R_j^2$：$\operatorname{Corr}(cx,x^2)=\operatorname{Corr}(x,x^2)$，$\operatorname{Corr}(x,c^2x^2)=\operatorname{Corr}(x,x^2)$；辅助回归的拟合空间也因列缩放而不变。因此
$$\text{VIF}(\tilde x)=\text{VIF}(x),\qquad \text{VIF}(\tilde x^2)=\text{VIF}(x^2).$$
单位从“年”换成“月”（乘 12）只会把 $b,a$ 按 $1/c,1/c^2$ 重标度，不会降低共线性。VIF 不变的原因是缩放是线性变换，不改变列之间的夹角；只有中心化（平移）会改变 $x$ 与 $x^2$ 的相关，因为它把 $x^2$ 中的线性项部分转移走。实践中要区分“缩放”与“中心化”：前者解决量级/数值溢出，后者解决多项式共线；两者都不改变模型拟合与拐点。

**3. 单调凹函数为何也能给出显著 $a<0$。** 设真实关系 $y=\ln x$，$x\in[10,50]$，它严格递增（$1/x>0$）且严格凹（$-1/x^2<0$），没有下降段。在 $x_0$ 处二阶泰勒展开：
$$\ln x=\ln x_0+\frac{x-x_0}{x_0}-\frac{(x-x_0)^2}{2x_0^2}+O((x-x_0)^3).$$
因此局部二次逼近的二次项系数 $a=-\frac{1}{2x_0^2}<0$，一次项系数 $b=\frac{1}{x_0}>0$；二次项显著为负是“凹性”的直接结果，不是“倒 U”。其顶点（导数零点）在 $x_0$，即
$$X_{\text{sym}}=-\frac{b}{2a}=x_0.$$
若在样本上做全局二次 OLS，$a$ 仍为负、$b$ 为正；对 $[10,50]$ 的 $\ln x$ 拟合，顶点约在 38.8（靠近右端、但不是真实峰值），因为对数曲率在低 $x$ 处更强、样本拟合由两端共同决定。无论顶点具体位置，$a<0$ 只证明“凹”，$b>0$ 只证明“在原点附近上升”；要证明“先升后降”的倒 U，必须证明顶点在支撑内、左侧斜率显著为正、右侧斜率显著为负，即 Lind–Mehlum 检验。若只报告 $a<0$ 显著，就会把任何递增凹函数（$\ln x$、$x^{0.3}$、饱和需求曲线）误读为倒 U，进而虚构“最优点”或“过度增长有害”的政策结论。

**反例的识别含义。** $\ln x$ 在整个 $[10,50]$ 上真实斜率始终为正；若二次拟合顶点在 38.8，它会预测 $x>38.8$ 后下降，而真实仍上升。此时 Lind–Mehlum 的右端点斜率检验会拒绝“右端下降”，或显示不显著；支撑域检查也会发现顶点太靠近右端。审稿人应看：(i) $a$ 的符号是否只是凹性；(ii) 顶点是否在 $[P_5,P_{95}]$；(iii) 两端斜率是否异号且显著；(iv) 非参数/线性拟合是否支持单调性。仅凭二次项显著，无法区分“倒 U”和“单调凹”。
''',{},['reasoning'])

add('Q029', r'''
### Q029 控制变量纪律：Kitchen-Sink 与坏控制的代数证明

**1. 去偏 vs 方差膨胀。** 设真实模型 $y=\beta X+\gamma W+\varepsilon$。短回归遗漏 $W$ 时
$$\operatorname{plim}\hat\beta_{\text{short}}=\beta+\gamma\frac{\operatorname{Cov}(X,W)}{\operatorname{Var}(X)},$$
加入 $W$ 可消除这一 OVB；但 $W$ 与 $X$ 相关会降低 $X$ 的残差变异，方差变为
$$\operatorname{Var}(\hat\beta_X\mid X,W)=\frac{\sigma^2}{SST_X(1-R_X^2)}=\frac{\sigma^2}{SST_X}\text{VIF}_X,$$
其中 $R_X^2$ 是 $X$ 对 $W$ 的辅助回归 $R^2$。因此控制变量是“偏差—方差”权衡：若 $W$ 是强混淆变量，即使使标准误变大也必须控制；若 $W$ 与 $Y$ 无关（$\gamma=0$）且与 $X$ 高度相关，控制只会放大方差、降低功效，此时可考虑不放。判断标准是经济理论，而非“放进后 $t$ 值是否显著”。

**P1–P5 的纪律。** 本章的五条优先级可概括为： (P1) 先列出所有**前定**于处理、理论上影响 $Y$ 且与 $X$ 相关的混淆变量，优先控制； (P2) 不控制受 $X$ 影响的事后变量/中介（bad control）； (P3) 不控制对撞变量（同时受 $X$ 与未观测因素影响的变量）； (P4) 避免 Kitchen-Sink，不以“多加变量”代替理论，报告系数路径、VIF、样本变化与敏感性； (P5) 模型搜索上“Testing down”优于“Testing up”：从一般模型出发，依据理论/联合 $F$ 检验剔除无关项，避免逐步加变量直到显著；但期刊三线表按由简到繁列示（列 1 无控制、列 2 加前定控制、列 3 加固定效应），让读者看到系数稳定性。Testing down 降低数据挖掘/选择偏误，Testing up 容易用显著性或 $t$ 值筛选变量；二者都不应成为 p-hacking，应预先说明变量集、报告全部结果、对模型选择做稳健性/多重检验修正。

（a）若前定控制 $W$ 理论上同时影响 $X$ 与 $Y$，但放入后自身 $t$ 值不显著，**不能**仅因此删除。$t$ 不显著可能来自共线性、样本小或 $\gamma$ 的估计噪声；删除会把 $\gamma\operatorname{Cov}(X,W)/\operatorname{Var}(X)$ 的 OVB 重新引入。正确做法是报告“有/无 $W$”的系数对比，说明 $W$ 的理论角色；若 $W$ 是强混淆变量，即使不显著也保留；若理论无关，可删但需说明。 
（b）Testing down 与表格顺序：先用一般模型（含理论上可能的控制、固定效应），用联合 $F$/信息准则剔除明显无关项，再报告最终模型；但三线表应从简单到复杂排列，让读者观察加入控制后核心系数是否稳定。不要把“列 3 显著、列 2 不显著”当作选择依据；显著性变化本身可能是共线性或样本变化。

**2. 坏控制一：中介阻断。** 结构：
$$M=\pi X+u,\qquad Y=\beta_d X+\theta M+\varepsilon,\quad \pi>0,\theta>0,$$
$u\perp X,\varepsilon\perp(X,u)$。总效应为
$$\beta_{\text{total}}=\frac{dE[Y]}{dX}=\beta_d+\theta\pi.$$
若回归 $Y\sim X+M$，在控制 $M$ 后 $X$ 的系数是 $\beta_d$（直接效应），因为 $M$ 被固定，$\theta\pi$ 的间接渠道被阻断。估计量：
$$\operatorname{plim}\hat\beta_{X|M}=\beta_d.$$
若 $\beta_d=0$（纯中介），总效应 $\theta\pi>0$，但控制 $M$ 后 $X$ 系数为 0；研究者会错误得出“海外经历无效应”。这就是 overcontrol bias/mediator blocking：控制了一个位于 $X\to M\to Y$ 路径上的变量。只有当研究问题明确是“直接效应”时才可控制 $M$，且要用中介分析/结构方程分解；要估计总效应，绝不能控制 $M$。

**3. 坏控制二：对撞偏误。** 结构：
$$M=\pi X+\delta A+u,\qquad Y=\lambda A+\varepsilon,\quad \beta_d=0,$$
$A\perp X$，$A$ 为不可观测的企业战略雄心，$\pi,\delta,\lambda>0$，$u,\varepsilon$ 独立。无控制时 $Y=\lambda A+\varepsilon$，$A\perp X$，故 $\operatorname{Cov}(X,Y)=0$，OLS $Y\sim X$ 的 $\operatorname{plim}\hat\beta_X=0$，正确。控制 $M$ 后，$M$ 是 $X$ 与 $A$ 的共同结果（对撞变量）：$X$ 与 $A$ 本来独立，但给定 $M$ 后，$X$ 高则 $A$ 必须低（保持 $M$ 不变），产生负相关；而 $Y$ 随 $A$ 上升，于是 $X$ 与 $Y$ 在条件 $M$ 下负相关。代数上，假设方差 $\sigma_X^2,\sigma_A^2,\sigma_u^2$：
$$\operatorname{Var}(M)=\pi^2\sigma_X^2+\delta^2\sigma_A^2+\sigma_u^2,\quad
\operatorname{Cov}(X,M)=\pi\sigma_X^2,\quad
\operatorname{Cov}(Y,M)=\lambda\delta\sigma_A^2.$$
由 FWL，控制 $M$ 后 $X$ 的系数
$$\operatorname{plim}\hat\beta_{X|M}
=\frac{\operatorname{Cov}(X,Y)-\operatorname{Cov}(X,M)\operatorname{Cov}(Y,M)/\operatorname{Var}(M)}
{\operatorname{Var}(X)-\operatorname{Cov}(X,M)^2/\operatorname{Var}(M)}
=\frac{0-(\pi\sigma_X^2)(\lambda\delta\sigma_A^2)/\operatorname{Var}(M)}
{\sigma_X^2-(\pi^2\sigma_X^4)/\operatorname{Var}(M)}
=-\frac{\pi\lambda\delta\sigma_A^2}{\delta^2\sigma_A^2+\sigma_u^2}<0.$$
（若 $\beta_d\neq0$，在上式分子加 $\beta_d\sigma_X^2$，仍可能被负项抵消甚至翻转。）因此，原本 $X$ 对 $Y$ 真实无效应，控制事后 $M$ 反而给出显著负系数。$M$ 是“对撞/中介”，控制它会把 $X$ 与未观测 $A$ 的负相关人为制造出来。

**结论。** 控制变量的唯一正当理由是“它在处理前、理论上影响 $Y$、且不是处理的结果”。中介、结果变量、对撞变量即使显著也不能作为控制；前定混淆变量即使自身 $t$ 不显著也不能为美观删除。Q030 的实证正好展示：控制前定 `pre_size` 后核心系数从 0.901 降到 0.541（去掉 OVB），再错误控制事后 `post_patent` 则翻转为 −0.196（中介/对撞偏误）。
''',{},['reasoning'])

add('Q030', r'''
### Q030 遗漏变量偏误恒等式与坏控制的实算

数据含 400 家制造业企业。以 `tfp` 为被解释变量，核心解释变量 `overseas_exp`，前定好控制 `pre_size`，事后结果 `post_patent`。四个回归均用 HC1 稳健标准误。

| 回归 | `overseas_exp` 系数 | HC1 标准误 | $p$ 值 | 说明 |
|---|---:|---:|---:|---|
| 短回归：仅 `overseas_exp` | 0.901342 | 0.057245 | $7.38\times10^{-56}$ | 遗漏 `pre_size` |
| 基准：加 `pre_size` | 0.540840 | 0.057423 | $4.57\times10^{-21}$ | 正确总效应 |
| 辅助：`pre_size` 对 `overseas_exp` | 0.506033 | — | — | 斜率 $\hat\delta$ |
| 坏控制：再加 `post_patent` | −0.196477 | 0.027994 | $2.24\times10^{-12}$ | 事后中介/对撞 |
| 基准中 `pre_size` 系数 | 0.712409 | — | — | $\hat\gamma$ |

**核心指标。** `beta_short` = **0.901342**；`beta_clean` = **0.540840**；`gamma_presize` = **0.712409**；`delta_aux` = **0.506033**；`ovb_product` = **0.360503**；`beta_bad_control` = **−0.196477**。

**遗漏变量偏误恒等式。** 短回归系数、长回归系数与辅助回归满足样本恒等式
$$\hat\beta_{\text{short}}=\hat\beta_{\text{clean}}+\hat\gamma\hat\delta.$$
本例：
$$0.540840+0.712409\times0.506033=0.540840+0.360503=0.901342,$$
与短回归 0.901342 的差异仅 $4.4\times10^{-16}$（机器精度），恒等式精确成立。经济上，`pre_size` 越大，企业越可能聘用有海外经历的高管（$\hat\delta>0$），且规模本身提高 TFP（$\hat\gamma>0$）；遗漏 `pre_size` 会把“规模效应”误归给海外经历，向上偏误 0.3605，使总效应从 0.5408 虚增到 0.9013。控制前定规模后，海外经历仍有 0.5408 的正效应，才是较干净的总效应估计（仍需进一步处理选择/内生性）。

**坏控制为何翻转。** `post_patent` 是高管上任后的专利产出，位于“海外经历→专利→TFP”的中介路径上，同时可能受未观测的企业战略雄心（对撞）影响。把它放入回归，等于固定了中介/对撞变量：海外经历通过专利提升 TFP 的间接渠道被阻断；更严重的是，给定专利产出后，海外经历与企业不可观测雄心呈负相关（高海外经历但专利低的企业，可能雄心较低），而雄心又提高 TFP，于是产生负的对撞偏误。结果核心系数从 +0.5408 翻转为 −0.1965，且 $p<10^{-11}$。这不能解释为“海外经历有害”，而是控制了事后变量导致的 overcontrol/collider bias。

**规范。** 应控制 `pre_size` 这类上任前决定、理论上影响 TFP 的混淆变量；绝不能控制 `post_patent` 这类上任后结果。若研究问题是“海外经历的直接效应 vs 经专利的间接效应”，应使用中介分析/结构方程，明确总效应、直接效应与间接效应，而不是把中介当普通控制。若担心 `post_patent` 是“机制”，可以把它作为结果变量单独回归（海外经历→专利），而不是放进 TFP 方程。论文应报告短回归、基准、坏控制三列，说明系数变化来自 OVB 还是 bad control；本例的 0.3605 是遗漏前定规模的可解释 OVB，−0.1965 是控制事后变量的偏误，二者性质完全不同。
''',{k:m[k] for k in ['beta_short','beta_clean','gamma_presize','delta_aux','ovb_product','beta_bad_control']},['read_file','python'])

json.dump(A,open('_ans_03.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
print('wrote',len(A),[x['id'] for x in A])
