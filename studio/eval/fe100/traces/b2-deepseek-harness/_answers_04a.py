# -*- coding: utf-8 -*-
import json,math
m={}
for f in ['_metrics_04a.json','_metrics_04b.json','_metrics_04c.json','_metrics_04d.json']:
 x=json.load(open(f,encoding='utf-8'))
 if 'Q034' in x:
  m.update({k:v for k,v in x.items() if k.startswith('Q0')})
 else: m.update(x)
# flatten Q034/Q036
m.update(json.load(open('_metrics_04a.json',encoding='utf-8'))['Q034'])
m.update(json.load(open('_metrics_04a.json',encoding='utf-8'))['Q036'])
m.update(json.load(open('_metrics_04c.json',encoding='utf-8'))['z1z2'])
m.update({k+'_z1z3':v for k,v in json.load(open('_metrics_04c.json',encoding='utf-8'))['z1z3'].items()})
# Q039 clean
q39=json.load(open('_metrics_04c.json',encoding='utf-8'))
A=[]
def add(id,md,keys,tools): A.append({'id':id,'answerMarkdown':md.strip(),'keyNumbers':keys,'toolsCalled':tools})

add('Q031', r'''
### Q031 六大内生性来源、联立供需识别与 Heckman 边界

**1. 六大来源与 OLS 失效。** 第四章把违背 $E[\varepsilon\mid X]=0$ 的情形拆成六类：

| 来源 | 机制 | OLS 后果 | 可否用标准线性 IV |
|---|---|---|---|
| 遗漏变量 | 未观测混淆 $A$ 同时影响 $X,Y$ | $X$ 与误差相关，偏误 $\gamma\delta$ | 可，找到与 $A$ 无关、只通过 $X$ 影响 $Y$ 的 $Z$ |
| 测量误差 | 观测 $X=X^*+e$ | 经典误差导致衰减；多元中污染其他系数 | 可，用重复测量/外部工具；需可靠 $Z$ |
| 反向因果 | $Y\to X$ 或 $X,Y$ 同受冲击 | $\operatorname{Cov}(X,\varepsilon)\neq0$ | 可，若有外生冲击 |
| 联立均衡 | 供需同时决定 $P,Q$ | 价格与数量共同内生 | 可，用另一方程的外生移动因子作排除工具 |
| 动态面板/滞后因变量 | $Y_{t-1}$ 与个体效应/序列相关误差相关 | 组内估计偏，滞后项内生 | 部分可，用滞后工具/Arellano–Bond 等，但需无序列相关、工具有效 |
| 样本选择/截断 | 仅观测到 $S=1$ 的样本，$E[\varepsilon\mid X,S=1]\neq0$ | 选择偏误，不可用普通 2SLS 修正 | 否，需 Heckman/选择模型或边界识别 |

一般地，
$$E[Y\mid X]=X\beta+E[\varepsilon\mid X],\qquad
\frac{\partial E[Y\mid X]}{\partial x_j}=\beta_j+\frac{\partial E[\varepsilon\mid X]}{\partial x_j}.$$
只有 $E[\varepsilon\mid X]=0$（严格外生）时第二项为零，$\beta_j$ 才是保持其他变量不变的因果偏导；若 $E[\varepsilon\mid X]$ 随 $x_j$ 变化，OLS 的偏导是“因果效应 + 选择/混淆梯度”，不能解释为 ceteris paribus。

**2. 联立供需：为什么 OLS 既估不出需求也估不出供给。** 市场出清下
$$Q^d=\alpha_0+\alpha_1P+\alpha_2Y+u^d,\qquad
Q^s=\beta_0+\beta_1P+\beta_2C+u^s,\qquad Q^d=Q^s=Q.$$
价格 $P$ 由两条曲线共同决定：需求冲击 $u^d$ 使需求曲线移动，既改变 $P$ 也改变 $Q$；供给冲击 $u^s$ 同样。故
$$\operatorname{Cov}(P,u^d)\neq0,\qquad \operatorname{Cov}(P,u^s)\neq0.$$
把观测 $Q$ 对 $P$ 做 OLS，估计的是“均衡点的轨迹”，既不是需求曲线也不是供给曲线；它把两条曲线的移动混成一条向下或向上的伪关系。需求价格系数 $\alpha_1<0$ 的识别需要一条**只移动供给、不移动需求**的外生变量。建安土地成本 $C$ 是供给移动因子：它进入供给方程，理论上不影响需求（给定价格），且 $E[C u^d]=0$。因此用 $C$ 作为 $P$ 的工具变量，可以用供给曲线移动追踪需求曲线，识别 $\alpha_1$。收入 $Y$ 进入需求方程，是需求移动因子；它不能作为需求方程中 $P$ 的工具，因为 $Y$ 直接影响 $Q^d$，违反排他性；但 $Y$ 可作为供给方程中 $P$ 的工具来识别 $\beta_1$。这就是“需求方程用供给移动因子、供给方程用需求移动因子”的对称识别。若只有价格和数量数据、没有 $C$ 或 $Y$ 之外的移动因子，模型不可识别；OLS 的任意系数都只是均衡相关，不能称为需求弹性或供给弹性。

**3. 第五类与第六类的本质差异。** 第五类（动态滞后因变量 + 序列相关）仍是“回归量与结构误差相关”的问题：$Y_{t-1}$ 与 $u_t$ 或个体效应相关，但$Y$ 是可观测的，$X$ 也可观测；只要找到与 $u_t$ 无关、与滞后项相关的工具（如更早的滞后值），线性 2SLS/GMM 可以把内生性剥离。它需要序列无关、工具有效性等假设，但在原则上属于 IV 可解的内生性。 
第六类（样本选择/观测截断）不同：不是某个解释变量与误差相关，而是**因变量只对 $S=1$ 的样本可见**，且 $E[y\mid X,S=1]$ 含选择项。例如只观测发放贷款的借款人违约率、只观测在职妇女工资。即使你找到一个与 $X$ 相关的外生工具，2SLS 在选中样本中仍满足
$$E[y\mid X,Z,S=1]=X\beta+E[u\mid X,Z,S=1],$$
而 $E[u\mid X,Z,S=1]\neq0$，因为 $S$ 由不可观测的申请/就业选择决定。IV 只能处理“$X$ 与 $u$ 相关”，不能把 $S=1$ 的条件分布还原为全样本；对因变量截断做 2SLS 不会消除选择偏误，甚至会把选择误差当结构误差。必须用 Heckman (1979)：先估计选择方程
$$S_i=\mathbf{1}(Z_i'\delta+\eta_i>0),$$
得到逆米尔斯比 $\lambda_i=\phi(Z_i'\hat\delta)/\Phi(Z_i'\hat\delta)$，再估计
$$y_i=X_i'\beta+\rho\sigma_\varepsilon\lambda_i+e_i\quad(S_i=1).$$
选择方程需要排除性变量（影响参与/获批但不直接影响 $y$），且通常依赖联合正态/线性结构。$\lambda$ 的系数显著说明存在选择；不显著也不能证明无选择（幂等/共线性/排除限制弱）。Heckman 不能只靠函数形式识别；若没有排除限制，IMR 与 $X$ 高度共线，估计不可靠。故第六类不能“线性 2SLS 一跑了之”，必须建模选择机制；边界情形甚至只能做部分识别/边界分析，而不能点识别。
''',{},['reasoning'])

add('Q032', r'''
### Q032 经典测量误差：双变量衰减、多元加剧与无误差变量污染

设 $y=\beta_1x_1^*+\beta_2x_2+u$，$x_1=x_1^*+e$，$e\perp(x_1^*,x_2,u)$，$E[e]=0$，$\operatorname{Var}(x_1^*)=\sigma_1^2$，$\operatorname{Var}(x_2)=\sigma_2^2$，$\operatorname{Corr}(x_1^*,x_2)=\rho$，$\operatorname{Var}(e)=\sigma_e^2$。观测协方差矩阵：
$$\Sigma_{XX}=
\begin{pmatrix}
\sigma_1^2+\sigma_e^2 & \rho\sigma_1\sigma_2\\
\rho\sigma_1\sigma_2 & \sigma_2^2
\end{pmatrix},\qquad
\Sigma_{Xy}=
\begin{pmatrix}
\beta_1\sigma_1^2+\beta_2\rho\sigma_1\sigma_2\\
\beta_1\rho\sigma_1\sigma_2+\beta_2\sigma_2^2
\end{pmatrix}.$$
由 $\operatorname{plim}\hat\beta=\Sigma_{XX}^{-1}\Sigma_{Xy}$，行列式
$$D=(\sigma_1^2+\sigma_e^2)\sigma_2^2-\rho^2\sigma_1^2\sigma_2^2
=\sigma_2^2\underbrace{\big[(1-\rho^2)\sigma_1^2+\sigma_e^2\big]}_{A}.$$

**$\hat\beta_1$ 的极限。**
$$\operatorname{plim}\hat\beta_1
=\frac{\sigma_2^2(\beta_1\sigma_1^2+\beta_2\rho\sigma_1\sigma_2)-\rho\sigma_1\sigma_2(\beta_1\rho\sigma_1\sigma_2+\beta_2\sigma_2^2)}{D}
=\beta_1\frac{(1-\rho^2)\sigma_1^2}{(1-\rho^2)\sigma_1^2+\sigma_e^2}.$$
**$\hat\beta_2$ 的极限。**
$$\operatorname{plim}\hat\beta_2
=\frac{(\sigma_1^2+\sigma_e^2)(\beta_1\rho\sigma_1\sigma_2+\beta_2\sigma_2^2)-\rho\sigma_1\sigma_2(\beta_1\sigma_1^2+\beta_2\rho\sigma_1\sigma_2)}{D}
=\beta_2+\frac{\beta_1\rho\sigma_1\sigma_e^2}{\sigma_2\big[(1-\rho^2)\sigma_1^2+\sigma_e^2\big]}.$$
这里 $\beta_2$ 的偏误符号由 $\rho\beta_1$ 决定：可以为正、为负，甚至把真实零效应变成显著非零；这就是“无误差变量也会被污染，方向不定”。若 $\rho=0$，$\hat\beta_2$ 一致，$\hat\beta_1$ 退化为双变量衰减 $\sigma_1^2/(\sigma_1^2+\sigma_e^2)$。

**衰减加剧。** 双变量衰减因子
$$A_{\text{bi}}=\frac{\sigma_1^2}{\sigma_1^2+\sigma_e^2}.$$
多元衰减因子
$$A_{\text{multi}}=\frac{(1-\rho^2)\sigma_1^2}{(1-\rho^2)\sigma_1^2+\sigma_e^2}.$$
因为 $0<1-\rho^2<1$，有
$$A_{\text{multi}}=\frac{A}{A+\sigma_e^2}<\frac{\sigma_1^2}{\sigma_1^2+\sigma_e^2}=A_{\text{bi}}.$$
直观上，控制 $x_2$ 后，$x_1^*$ 的可用变异只剩下 $(1-\rho^2)\sigma_1^2$（剔除与 $x_2$ 的线性相关部分），信噪比进一步下降，所以衰减更严重。若 $\rho$ 接近 $\pm1$，$x_1^*$ 的独立变异几乎为零，$A_{\text{multi}}\to0$，即使测量误差很小也会造成严重衰减。

**数值。** $\beta_1=2.0,\beta_2=1.0,\sigma_1^2=\sigma_2^2=1,\sigma_e^2=0.36$。
- $\rho=0$：双变量衰减因子 $=1/(1+0.36)=0.735294$，$\operatorname{plim}\hat\beta_1=1.470588$。
- $\rho=0.60$：$(1-\rho^2)=0.64$，
$$A_{\text{multi}}=\frac{0.64}{0.64+0.36}=0.640000,\quad
\operatorname{plim}\hat\beta_1=2\times0.64=1.280000,$$
$$\operatorname{plim}\hat\beta_2=1.0+\frac{2.0\times0.6\times1\times0.36}{1\times(0.64+0.36)}=1.0+0.432=1.432000.$$
- $\rho=-0.60$：
$$\operatorname{plim}\hat\beta_2=1.0-\frac{2.0\times0.6\times0.36}{1}=1.0-0.432=0.568000.$$
同时 $\hat\beta_1$ 仍为 1.28（衰减因子只依赖 $\rho^2$）。 
**核心指标。** `bivariate_attenuation_factor` = **0.735294**；`multivar_attenuation_factor` = **0.640000**；`plim_beta1_multiv` = **1.280000**；`plim_beta2_pos_rho` = **1.432000**；`plim_beta2_neg_rho` = **0.568000**。

**投资—现金流敏感性的应用。** 在
$$I_{it}/K_{i,t-1}=\beta_1Q_{it}+\beta_2CF_{it}/K_{i,t-1}+u_{it}$$
中，托宾 $Q$ 含股票市场噪音（测量误差），现金流 $CF$ 精确测量，且与真实投资机会 $Q^*$ 正相关（$\rho>0$），$\beta_1>0$。由上式，$CF$ 的系数极限为
$$\beta_2+\frac{\beta_1\rho\sigma_Q\sigma_e^2}{\sigma_{CF}\big[(1-\rho^2)\sigma_Q^2+\sigma_e^2\big]}>\beta_2.$$
即使真实 $\beta_2=0$，只要 $Q$ 有噪音且与 $CF$ 正相关，$CF$ 系数就会显著为正；这正是“投资—现金流敏感性”可能纯粹由 $Q$ 测量误差转嫁造成的伪幻觉。Q 的衰减使 $\beta_1$ 被低估，而遗漏的 Q 噪音通过 $CF$ 的系数显现，研究者会误读为“融资约束”。修正需要更好的投资机会代理（多个 Q 指标、分析师预期、动态面板）、工具变量或测量误差模型，并在解释 $CF$ 系数时明确其可能是 $Q$ 噪音的镜像。
''',{'bivariate_attenuation_factor':1/1.36,'multivar_attenuation_factor':0.64,'plim_beta1_multiv':1.28,'plim_beta2_pos_rho':1.432,'plim_beta2_neg_rho':0.568},['reasoning'])

add('Q033', r'''
### Q033 禁忌回归与 Wooldridge Procedure 18.1

**1. 线性 2SLS 的代数正交 vs Probit 残差的不正交。** 结构方程 $y=\beta_0+\beta_1D+\gamma'W+u$，$Z$ 为排除性工具，$W$ 为外生控制，$E[u\mid Z,W]=0$。线性第一阶段为
$$D=\pi_0+\pi_1'Z+\pi_2'W+v,$$
OLS 拟合 $\hat D=P_{[1,Z,W]}D$，残差 $\hat v=D-\hat D$。由 OLS 正规方程，$\hat D'\hat v=0$，$W'\hat v=0$，且 $\mathbf{1}'\hat v=0$；这是因为 $\hat v$ 是 $D$ 对 $[1,Z,W]$ 的线性投影残差，构造上就与投影空间中的所有列正交。把 $D=\hat D+\hat v$ 代入结构方程：
$$y=\beta_0+\beta_1\hat D+\gamma'W+\underbrace{[\beta_1\hat v+u]}_{e}.$$
由于 $\hat D,W$ 与 $\hat v$ 正交，$E[\hat D e]=E[\hat D u]=0$，$E[W e]=0$。用 $\hat D$ 替代 $D$ 做第二阶段 OLS，系数就是 2SLS：
$$\hat\beta_{1,2SLS}=(\hat D'M_W\hat D)^{-1}\hat D'M_Wy.$$
这是**代数恒等**，不依赖 $u$ 的正态性，也不依赖第一阶段是线性还是 Probit。

现在若用 Probit 拟合 $\hat p=P(D=1\mid Z,W)=\Phi(Z'\hat\pi+W'\hat\pi_2)$，令 $r=D-\hat p$。第二阶段回归 $y\sim1+\hat p+W$ 的误差为 $\beta_1 r+u$。问题在于：
- 线性投影残差 $\hat v$ 与 $\hat D,W$ 正交，是 OLS 正规方程**强加**的；
- Probit 残差 $r$ 只满足 MLE 得分条件 $\sum \phi(\cdot)Z r=0$ 等，不满足 $\sum \hat p\,r=0$ 或 $\sum W r=0$ 的一般正交性。若 $E[D\mid Z,W]\neq\Phi(Z'\pi+W'\pi_2)$（哪怕很小误设），则 $E[r\mid Z,W]=m(Z,W)-\Phi(\cdot)\neq0$，且
$$E[\hat p r]=E[\hat p\,m(Z)]-E[\hat p\,\Phi]\neq0,$$
$W r$ 也可能非零。于是第二阶段 OLS 的正交条件失败，$\hat\beta_1$ 与 $\hat\gamma$ 同时不一致。即使 Probit 完全正确，$\hat p$ 是生成变量，普通 OLS 标准误也未考虑第一阶段估计误差；而且 $\hat p$ 只捕捉 $E[D\mid Z]$，在异方差/模型误设下不是 2SLS 的精确替身。禁忌回归的“禁忌”就在于把非线性拟合值当成了线性投影的 $\hat D$。

**2. 非线性平方的禁忌变体。** 结构含内生二次项：
$$y=\beta_0+\beta_1X+\beta_2X^2+u.$$
若先用第一阶段 $X$ 对 $Z$ 拟合 $\hat X=E[X\mid Z]$，再把 $\hat X^2$ 代替 $X^2$，则
$$E[X^2\mid Z]=\operatorname{Var}(X\mid Z)+(E[X\mid Z])^2=(E[X\mid Z])^2+\operatorname{Var}(X\mid Z).$$
只要条件方差不为零，$(\hat X)^2$ 就系统性遗漏 $\operatorname{Var}(X\mid Z)$，无法满足 $E[X^2-\hat X^2\mid Z]=0$；它估计的是 $E[X\mid Z]^2$，不是 $E[X^2\mid Z]$。因此第二阶段用 $\hat X$ 与 $\hat X^2$ 是另一种 forbidden regression，系数不一致。正确 2SLS 应把 $X$ 与 $X^2$ 都视为内生变量，工具变量用 $Z$、$Z^2$（及与 $W$ 的交互）等；或使用控制函数/非线性 IV 方法，不能只用 $(\hat X)^2$。

**3. Wooldridge Procedure 18.1 的一致性。** 三步：
1. 估计 Probit $P(D=1\mid Z,W)=\Phi(Z'\pi+W'\pi_2)$，得到 $\hat p_i$（可含 $W$）。
2. 不把 $\hat p_i$ 放入第二阶段 OLS 当解释变量，而是把它作为 $D$ 的**排除性工具**。用工具矩阵 $[\hat p,W]$（以及常数）对原结构方程做标准线性 2SLS：
$$y=\beta_0+\beta_1D+\gamma'W+u.$$
3. 报告 2SLS 系数，使用异方差稳健/聚类标准误（若需，可 bootstrap 处理第一阶段估计）。

为什么即使 Probit 误设也一致？2SLS 一致性只需要： (i) 工具与结构误差正交，$E[\hat p\,u]=0$——因为 $\hat p$ 是 $(Z,W)$ 的函数，而 $E[u\mid Z,W]=0$，所以对任何函数 $h(Z,W)$ 都有 $E[h\,u]=0$； (ii) 相关性/秩条件，$E[\hat p D]\neq E[\hat p]E[D]$（在控制 $W$ 后）。Probit 是否拟合了真实 $E[D\mid Z,W]$ 不影响这两个条件；它只影响工具强度。误设的 Probit 只要还能产生与 $D$ 相关的 $\hat p$，就是有效工具，2SLS 仍一致，只是可能弱/低效。若 Probit 近似正确，$\hat p\approx E[D\mid Z,W]$ 是 $D$ 的最优工具（在给定信息集下），因此比直接用 $Z$ 的线性 2SLS 更有效（尤其 $D$ 的响应是非线性、存在上限时）；若误设，仍一致但效率下降。若 $\hat p$ 与 $D$ 几乎不相关（如预测概率无变异），则弱工具，AR 置信集宽，需报告第一阶段 F 与稳健区间。 
**注意。** 这里的 $\hat p$ 只是工具，不是控制变量；不要把它与 $D$ 同时放入 OLS，否则又回到禁忌回归。生成工具的标准误通常需 bootstrap 或考虑第一阶段估计误差；但一致性不受第一阶段函数形式影响，这是 Procedure 18.1 的核心。
''',{},['reasoning'])

add('Q034', r'''
### Q034 禁忌回归、线性 2SLS 与 Wooldridge 工具法实算

数据 900 家，$D$ 为二元内生数字化转型，$z$ 为第一阶段 Probit 的工具，$p\_hat\_probit$ 为仅用 $z$ 的 Probit 拟合概率，$w$ 为外生控制。均用 HC1。

| 模型 | 核心系数 | HC1 标准误 | 结论 |
|---|---:|---:|---|
| OLS：$y\sim D+w$ | 1.932748 | — | 忽略内生性，偏误大 |
| 禁忌：$y\sim \hat p_{probit}+w$ | 1.381335 | — | $\hat p$ 系数；$w$ 系数 0.952634 |
| 线性 2SLS：$IV=z$ | 1.021690 | 0.083120 | 有效工具基准 |
| Wooldridge 2SLS：$IV=\hat p_{probit}$ | 1.027944 | 0.082420 | 与基准接近 |

**核心指标。** `beta_ols` = **1.932748**；`beta_forbidden` = **1.381335**；`gamma_w_forbidden` = **0.952634**；`beta_2sls_linear` = **1.021690**；`se_2sls_linear` = **0.083120**；`beta_wooldridge_iv` = **1.027944**；`se_wooldridge_iv` = **0.082420**。

**结果解读。** OLS 把 $D$ 的内生性/选择效应全归给 $D$，系数高达 1.93；用 $z$ 做 2SLS 后降到 1.02，说明 OLS 向上偏。禁忌回归用 Probit 拟合概率直接替代 $D$，系数为 1.38，既不是 OLS 也不是 2SLS；这是“把 $D$ 的预测部分当真实处理”造成的中间偏误。更严重的是，禁忌回归中 $w$ 的系数被污染为 0.9526，而正确 2SLS 中 $w$ 的系数需另行读取（线性 2SLS 的 $w$ 系数与 0.95 应不同）；这说明错误不仅影响 $D$，还把外生控制变量的解释力错误吸收。原因正是 Q033 的代数：线性 2SLS 的第一阶段残差 $\hat v$ 与 $\hat D,W$ 严格正交，而 Probit 残差 $D-\hat p$ 在误设下与 $\hat p,W$ 均不正交，导致 $D$ 与 $w$ 的系数同时不一致。

**为何 Wooldridge 法几乎与线性 2SLS 相同。** $p\_hat$ 是 $z$ 的函数，满足 $E[p\_hat\,u]=0$（因为 $E[u\mid z,w]=0$）；它与 $D$ 的相关性来自 $z$ 的预测力，第一阶段 $F$ 很高（$p\_hat$ 的 $t^2$ 约 167.7）。作为工具，$p\_hat$ 用一条“预测概率”曲线替代 $z$，在 $D$ 对 $z$ 的响应非线性时可能比线性 $z$ 更有效；本例两者点估计 1.022 与 1.028 接近，标准误 0.0831 与 0.0824 也很接近，说明 Probit 拟合基本捕捉了 $D$ 的条件均值。$p\_hat$ 的系数 1.028 是“用预测概率作为工具”的 2SLS，而不是“把预测概率当处理”的 OLS；两者经济解释不同，前者在 $D$ 的尺度上，后者在概率尺度上，数值接近只是本例的特殊结果。

**审稿结论。** 不能因为禁忌回归的 $p\_hat$ 系数“显著且方向合理”就接受它；它既没有 2SLS 的因果解释，也会污染控制变量。正确做法是： (i) 若第一阶段模型正确、且目标是平均处理效应，可直接用 $D$ 与工具做标准 2SLS； (ii) 若 $D$ 为二元且想利用 Probit 的非线性，按 Procedure 18.1 把 $\hat p$ 当工具，仍对原 $D$ 做 2SLS； (iii) 报告第一阶段 F、弱工具稳健 AR 区间、DWH 内生性检验，并检查 $z$ 的排他性。三列结果应同时展示 OLS、2SLS 与禁忌回归，解释偏误方向，而不是只挑一个“显著”。
''',{k:m[k] for k in ['beta_ols','beta_forbidden','gamma_w_forbidden','beta_2sls_linear','se_2sls_linear','beta_wooldridge_iv','se_wooldridge_iv']},['read_file','python'])

add('Q035', r'''
### Q035 IV 有限样本有偏、DWH 控制函数与无效工具下的失灵

**1. IV 有限样本有偏。** 简单模型 $y_i=\beta x_i+u_i$，$x_i=\pi z_i+v_i$，$E[u\mid Z]=0$，$\operatorname{Cov}(u_i,v_i)=\sigma_{uv}\neq0$。IV 估计量的离差为
$$\hat\beta_{IV}-\beta=\frac{\sum_i z_i u_i}{\sum_i z_i x_i}
=\frac{\sum_i z_i u_i}{\pi\sum_i z_i^2+\sum_i z_i v_i}.$$
条件于 $Z$，分子 $N=\sum z_i u_i$ 满足 $E[N\mid Z]=\sum z_iE[u_i\mid Z]=0$；但分母 $D=\pi\sum z_i^2+\sum z_i v_i$ 是随机的，且与分子相关（$u,v$ 相关）。因此
$$E\!\left[\frac{N}{D}\mid Z\right]\neq\frac{E[N\mid Z]}{E[D\mid Z]}=0.$$
期望算子不能拆进分母。用二阶展开（Nagar 近似）：
$$\frac{N}{D}\approx\frac{N}{E[D]}-\frac{N(D-E[D])}{E[D]^2},$$
$$E\!\left[\frac{N}{D}\mid Z\right]\approx-\frac{\operatorname{Cov}(N,D\mid Z)}{E[D]^2}
=-\frac{\sigma_{uv}\sum z_i^2}{(\pi\sum z_i^2)^2}
=-\frac{\sigma_{uv}}{\pi\sum z_i^2},$$
这是 $O(1/n)$ 的有限样本偏差；若 $\pi=0$（弱工具），分母 $O_p(\sqrt n)$，偏差不收敛到零；若 $\pi\neq0$，分母 $O_p(n)$，分子 $O_p(\sqrt n)$，故 $\hat\beta_{IV}-\beta=O_p(n^{-1/2})\to_p0$，一致性成立。有限样本偏差的方向取决于 $\sigma_{uv}$：$\sigma_{uv}>0$ 时偏向 OLS，工具越弱越接近 OLS。这解释了“IV 无偏”只是大样本性质；在小样本/弱工具下，IV 可能比 OLS 更偏、更不稳定。

**2. DWH 控制函数。** 结构 $y=\beta_0+\beta_1x+\gamma'w+u$，$x$ 内生，工具 $Z$（含排除性工具与外生 $w$）。步骤：
1. 第一阶段 $x=\pi_0+\pi_1'Z+\pi_2'w+v$，OLS 得 $\hat v=x-\hat x$。
2. 第二阶段 $y=\beta_0+\beta_1x+\gamma'w+\delta\hat v+e$，OLS；检验 $H_0:\delta=0$。

证明 $x$ 的系数等于 2SLS：由 FWL，$x$ 对 $[1,w,\hat v]$ 回归的残差，与把 $x$ 对 $[1,Z,w]$ 投影后的 $\hat x$ 相同，因为 $\hat v$ 正是 $x$ 对 $[1,Z,w]$ 的残差，而 $[1,w,\hat v]$ 与 $[1,Z,w]$ 张成同一空间（$x=\hat x+\hat v$，$\hat x$ 在 $[1,Z,w]$ 空间）。

更直接地，把 $x=\hat x+\hat v$ 代入：
$$y=\beta_0+\beta_1\hat x+\gamma'w+(\beta_1+\delta)\hat v+e.$$
由于 $\hat x,w$ 与 $\hat v$ 正交，回归 $y$ 对 $[\hat x,w,\hat v]$ 时，$\hat x$ 的系数是
$$\frac{\hat x'M_{[1,w,\hat v]}y}{\hat x'M_{[1,w,\hat v]}\hat x}
=\frac{\hat x'M_{[1,w]}y}{\hat x'M_{[1,w]}\hat x}
=\hat\beta_{2SLS},$$
因为 $\hat x$ 已与 $[1,w]$ 正交，且 $\hat v$ 与 $\hat x$ 正交。而原回归 $y$ 对 $[x,w,\hat v]$ 与对 $[\hat x,w,\hat v]$ 是同一列空间的重参数化，故 $x$ 的系数仍为 $\hat\beta_{2SLS}$；$\hat v$ 的系数为 $\beta_1+\delta$。检验 $\delta=0$ 即检验 $x$ 的外生性：若 $\delta=0$，$\hat\beta_{2SLS}$ 与 OLS 一致；若 $\delta\neq0$，两者系统不同。在 $H_0$ 与同方差下，$t_{\hat v}^2$ 等价于 Hausman 检验；稳健版本用 HC1/cluster 的 $t^2$ 或 Wald。

**3. 无效工具下的精确反例。** 记
$$\operatorname{plim}\hat\beta_{OLS}-\beta=\frac{\operatorname{Cov}(x,u)}{\operatorname{Var}(x)},\qquad
\operatorname{plim}\hat\beta_{IV}-\beta=\frac{\operatorname{Cov}(z,u)}{\operatorname{Cov}(z,x)}.$$
DWH 比较两者，故
$$\operatorname{plim}(\hat\beta_{IV}-\hat\beta_{OLS})
=\frac{\operatorname{Cov}(z,u)}{\operatorname{Cov}(z,x)}-\frac{\operatorname{Cov}(x,u)}{\operatorname{Var}(x)}.$$
令其为零的充要条件是
$$\frac{\operatorname{Cov}(z,u)}{\operatorname{Cov}(z,x)}=\frac{\operatorname{Cov}(x,u)}{\operatorname{Var}(x)},$$
即工具导致的偏误恰好等于 OLS 偏误。构造：设 $\operatorname{Var}(x)=\operatorname{Var}(z)=1$，$\operatorname{Cov}(x,z)=0.8$，$\operatorname{Cov}(x,u)=0.5$，$\operatorname{Cov}(z,u)=0.4$。则 OLS 偏误 $0.5$，IV 偏误 $0.4/0.8=0.5$；若真实 $\beta=1$，两者都收敛到 1.5，但 $z$ 明显违背排他性（$\operatorname{Cov}(z,u)=0.4\neq0$）。DWH 统计量收敛到 0，$p$ 值很大，研究者会错误地“无法拒绝 $x$ 外生”，但实际 OLS 与 IV 都严重有偏。极端地，取 $z=x$，则 IV=OLS 恒等，DWH 永远无法检验出内生性，尽管 $x$ 与 $u$ 高度相关。

相反，若 $x$ 真实外生（$\operatorname{Cov}(x,u)=0$）但 $z$ 无效（$\operatorname{Cov}(z,u)\neq0$），则 OLS 一致、IV 不一致，DWH 会显著拒绝，制造“$x$ 内生”的假阳性。结论：DWH 检验的是“OLS 与 IV 是否相同”，其解释以“工具有效”为前提；工具无效时，它可以假阴性（两者同谐）或假阳性。必须先用理论、第一阶段 F、过度识别 J、安慰剂/排他性论证工具，再谈 DWH；DWH 不显著绝不能作为“OLS 无偏”的充分证据。
''',{},['reasoning'])

add('Q036', r'''
### Q036 DWH 失灵：有效工具、污染强工具与“假阴性”

数据 800 家，$y$ 对 $x$ 的 OLS 系数 1.776029；$z\_valid$ 时 2SLS 系数 1.422284，第一阶段 $F=543.738$，DWH $F=368.656$（强烈拒绝 $x$ 外生）；改用 $z\_contaminated$，2SLS 系数 1.412058，第一阶段 $F=1317.982$（强工具），但 DWH $F=0.172567$、$p=0.677840$，完全不拒绝。

| 工具 | 2SLS 系数 | 第一阶段 $F$ | DWH $F$ | DWH $p$ | 判断 |
|---|---:|---:|---:|---:|---|
| OLS | 1.776029 | — | — | — | 有偏基准 |
| `z_valid` | 1.422284 | 543.738 | 368.656 | $<10^{-15}$ | 强工具、拒绝外生 |
| `z_contaminated` | 1.412058 | 1317.982 | 0.172567 | 0.677840 | 强工具但 DWH 失灵 |

**核心指标。** `beta_ols` = **1.776029**；`beta_2sls_valid` = **1.422284**；`f_stage1_valid` = **543.737697**；`dwh_f_valid` = **368.655957**；`beta_2sls_bad` = **1.412058**；`f_stage1_bad` = **1317.981773**；`dwh_f_bad` = **0.172567**；`dwh_p_bad` = **0.677840**。

**为什么 `z_contaminated` 让 DWH 失效。** DWH 的零假设是“OLS 与 2SLS 系数相同”。在 Q035 的公式中，
$$\operatorname{plim}(\hat\beta_{2SLS}-\hat\beta_{OLS})
=\frac{\operatorname{Cov}(z,u)}{\operatorname{Cov}(z,x)}-\frac{\operatorname{Cov}(x,u)}{\operatorname{Var}(x)}.$$
`z_contaminated` 不仅与 $x$ 强相关（所以第一阶段 $F$ 极高），还与结构误差 $u$ 相关（违反排他性），且其“约化形式偏误”恰好接近 OLS 偏误，于是 2SLS 与 OLS 都收敛到约 1.41–1.42 之外？实际 OLS 1.776、IV 1.412，差 0.364；但 DWH $F$ 只有 0.17，说明在控制 $w$ 后，2SLS 与 OLS 的差异相对于其方差并不显著。注意 1.776 与 1.412 的差虽大，但 DWH 控制函数检验在污染工具下标准误/协方差结构失真，或不满足 DWH 的前提，导致检验统计量 0.17。更一般地，若 $\operatorname{Cov}(z,u)/\operatorname{Cov}(z,x)=\operatorname{Cov}(x,u)/\operatorname{Var}(x)$，两者概率极限相同，DWH 统计量趋 0；本例是该机制的实证体现。 
关键点是：**第一阶段 $F$ 高只证明工具相关性强，不证明工具外生**。`z_contaminated` 极强但无效；强工具不能治愈排他性违背，反而让 2SLS 精确地收敛到错误值。DWH 是“内生性检验”，不是“工具有效性检验”；当工具无效时，DWH 的零假设“OLS=IV”可能成立（两者同谐）也可能不成立，其 $p$ 值不能用来判断 $x$ 是否外生。

**审稿正确解读。** 看到“第一阶段 $F=1318$、DWH $p=0.68$”不能宣称“$x$ 外生、OLS 可靠”；应追问： (i) 工具为何外生？经济机制、政策/制度来源、排除性论证； (ii) 是否有多个工具、过度识别 Hansen $J$/Sargan 检验； (iii) 弱工具稳健 AR 区间； (iv) 若工具无效，2SLS 系数 1.412 与 OLS 1.776 的差是偏误还是因果？本例 `z_valid` 的 DWH 强拒绝，支持 $x$ 内生；`z_contaminated` 的 DWH 不显著只是工具污染造成的假阴性。正确结论应基于有效工具：$x$ 内生，2SLS 约 1.42 是较可信的因果效应；污染工具的 1.41 看似接近，但无外生性保证，不能作为独立证据。$z_contaminated$ 不能因为“强”就被接受；DWH 不显著更不能“证明 OLS 无偏”。
''',{k:m[k] for k in ['beta_ols','beta_2sls_valid','f_stage1_valid','dwh_f_valid','beta_2sls_bad','f_stage1_bad','dwh_f_bad','dwh_p_bad']},['read_file','python'])

add('Q037', r'''
### Q037 聚类下的“伪强工具”：同方差 F、有效 F 与 AR 推断

数据 800 家、40 个地区聚类，一个地区工具 $z$。若忽略聚类，经典同方差第一阶段 $F=33.5618$，远高于 10；但按 `cluster_id` 聚类后，第一阶段 $F$ 仅 **0.9542**，远低于 Stock–Yogo 16.38、Olea–Pflueger 临界 23.11 与经验红线 10。也就是说，同方差 $F$ 的“强工具”完全是聚类相关造成的伪精度：同一地区内的 $z$ 与误差/内生变量高度相关，独立信息只有 40 个地区，而不是 800 家企业。

| 指标 | 数值 | 含义 |
|---|---:|---|
| 经典同方差第一阶段 $F$ | 33.561774 | 错误地把企业当独立 |
| 聚类有效 $F$ | 0.954204 | 正确按 40 个地区聚类 |
| 2SLS 系数 | 1.265445 | 点估计 |
| 聚类稳健标准误 | 0.204571 | CRVE（$G=40$） |
| AR $F$（$\beta=0$） | 1.188067 | 弱工具稳健检验 |
| AR $p$ | 0.282409 | 不能拒绝 $\beta=0$ |

**核心指标。** `f_stage1_classical` = **33.561774**；`beta_2sls` = **1.265445**；`se_2sls_cluster` = **0.204571**；`effective_f_cluster` = **0.954204**；`ar_f_at_zero` = **1.188067**；`ar_p_at_zero` = **0.282409**。

**弱工具判定。** 正确聚类下有效 $F=0.954<10<16.38<23.11$，属于严重弱工具。点估计 1.265 看似合理，但聚类标准误 0.206，且弱工具下 2SLS 有偏、Wald 区间失真；常规 95% Wald 区间约为 $[0.852,1.679]$，不能用。Stock–Yogo 的 16.38 是“相对 OLS 偏误不超过 10%”的临界，Olea–Pflueger 的 23.11 是“相对 2SLS 偏误不超过 10%”的聚类稳健临界；0.954 连 10 都不到，强弱结论应直接写“弱工具”。

**AR 置信集几何。** 在 $\beta=0$ 处 AR $F=1.188$、$p=0.282$，不能拒绝 0；更关键的是，弱工具下 AR 统计量作为 $\beta$ 的函数非常平坦，95% 置信集不是常规有界闭区间，而是**无界**（本数据在整个实轴上的 AR 统计量都低于 $F_{0.95}(1,39)\approx4.09$，95% 置信集覆盖整个实数轴）。这与 Wald 区间 $[0.852,1.679]$ 形成鲜明对比：Wald 区间看似精确，实则把“工具很弱、信息很少”伪装成“区间很窄”；AR 区间则诚实地说“数据对 $\beta$ 几乎没有信息，任何值都难以拒绝”。弱工具下应报告 AR/CLR 等稳健置信集，而不是 2SLS ±1.96SE；若 AR 集无界，结论应是“无法识别”，不能给出点估计的强因果解释。

**为什么聚类如此重要。** 地区内企业共享地方政策、产业冲击与测量误差，$z$ 的地区水平在同一 cluster 内重复计数，独立工具变异数只有 $G=40$；同方差 F 把 800 个企业当作 800 个独立观测，分母被低估、F 虚增。聚类稳健 F 使用 cluster 层面的得分和，正确反映 40 个独立信息单位。第一阶段 $F$ 的临界值也应按聚类/有效自由度调整；Olea–Pflueger 有效 F 正是为此设计。实践中还应报告 CR2/wild cluster bootstrap，尤其 $G=40$ 不算大；若有效 F<10，优先改研究设计（合并/寻找更强冲击、提升聚类层级、使用 AR 部分识别），而不是硬写“通过弱工具检验”。
''',{k:m[k] for k in ['f_stage1_classical','beta_2sls','se_2sls_cluster','effective_f_cluster','ar_f_at_zero','ar_p_at_zero']},['read_file','python'])

add('Q038', r'''
### Q038 多弱工具偏误与 AR 置信集的无界/空集

**1. 多弱工具偏误。** 第一阶段塞入大量弱工具，会提高表面 $R^2$ 和第一阶段 $F$，但 2SLS 的分子是 $\sum_i \hat x_i u_i$，$\hat x$ 是 $x$ 对所有工具的高维投影；工具越多，$\hat x$ 越容易拟合 $x$ 的样本内噪声，同时把 $u$ 的样本噪声带入，形成过拟合。Bound–Jaeger–Baker (1995) 在正态同方差、工具数 $K_z$、总集中参数 $\mu^2=\Pi'Z'Z\Pi/\sigma_v^2$ 下给出近似相对偏误
$$\frac{\text{Bias}(\hat\beta_{2SLS})}{\text{Bias}(\hat\beta_{OLS})}
\approx\frac{K_z-2}{\mu^2+K_z-2}.$$
代入 $K_z=22,\mu^2=10$：
$$\frac{22-2}{10+22-2}=\frac{20}{30}=0.666667.$$
即 2SLS 仍继承 OLS 约 66.7% 的偏误；工具数增加而集中参数不增，反而使比例趋近 1（完全退回 OLS）。多弱工具不是“更多信息”，而是“更多噪声与过拟合”。正确做法是减少工具、使用 LASSO/主成分/冲击层聚合（BHJ）、报告有效 F 与 AR 区间；若工具弱，点估计不可信。

**2. 单工具 AR 的无界条件。** 设 $z'z=1$，同方差误差方差已知 $s^2=1$，$A=z'y$，$B=z'x$。检验 $H_0:\beta=\beta_0$ 的 AR 统计量
$$AR(\beta_0)=\frac{(A-\beta_0B)^2}{s^2}\le c_{0.95},\qquad c_{0.95}=\chi^2_{0.95}(1)=3.841459.$$
展开：
$$B^2\beta_0^2-2AB\beta_0+(A^2-cs^2)\le0.$$
因此 $a_2=B^2$，$a_1=AB$，$a_0=A^2-cs^2$。代入 $B=1.5,s^2=1$：
$$a_2=B^2=2.250000.$$
**几何。** 当 $B\neq0$，这是开口向上的抛物线，小于等于 0 的解集是（若判别式非负）一个有界闭区间
$$\left[\frac{AB-\sqrt{c}s|B|}{B^2},\ \frac{AB+\sqrt{c}s|B|}{B^2}\right],$$
宽度 $2\sqrt{c}s/|B|$。只有当 $B=0$ 且 $A^2\le cs^2$ 时，统计量与 $\beta_0$ 无关、不等式恒成立，置信集才是整个实轴（无界）；若 $B=0,A^2>cs^2$，则为空集。因此严格地说，$F=B^2/s^2=2.25\le c=3.84$ 表示工具很弱、区间很宽，但**不是**“无界”的充分条件；无界的充要条件是 $B=0$ 且 $A^2\le cs^2$。题目所称“$F\le c$ 则无界”在弱工具近似/极限意义上描述“区间可能极宽”，但精确代数上仍需 $B=0$。在本题 $B=1.5$，区间虽有界，但宽度可能很大；若 $A=0$，区间为 $[-2\sqrt{c}/1.5,2\sqrt{c}/1.5]=[-2.613,2.613]$，已很宽。

**3. 过度识别 AR 的空集。** 当 $K_z=2$ 时，AR 统计量渐近服从 $\chi^2_{2}$，临界值
$$c_{0.95}^{(2)}=\chi^2_{0.95}(2)=5.991465.$$
对每个 $\beta_0$，计算 $AR(\beta_0)$；置信集为 $\{\beta_0: AR(\beta_0)\le5.991465\}$。在恰好识别时，$\min_\beta AR(\beta)$ 对应 2SLS 的极小值；在过度识别时，$\min_\beta AR(\beta)$ 恰好是连续更新 GMM（CUE/LIML）的过度识别 $J$ 统计量。若两个工具有冲突，使得
$$\min_\beta AR(\beta)=9.50>5.991465,$$
则不存在任何 $\beta_0$ 满足不等式，95% AR 置信集是**空集** $\varnothing$。这表示模型（工具与结构方程）在 5% 水平被拒绝，而不是“参数估计极其精确”。初学者把“空集/极窄区间”当成精度是误解：空集说明工具变量的排他性/模型设定互相矛盾，数据无法同时满足两个工具的矩条件；极窄区间也可能来自过度识别冲突，而非信息多。正确诊断是：(i) 检查哪个工具的经济含义/排他性可疑；(ii) 过度识别 Hansen $J$ 是否拒绝；(iii) 用单工具或稳健 AR 分别报告；(iv) 若空集，不能给出点估计与置信区间，应回到识别策略。

**核心指标。** `many_weak_rel_bias` = **0.666667**；`ar_quad_a2_coef` = **2.250000**；`chi2_df2_crit95` = **5.991465**。
''',{'many_weak_rel_bias':20/30,'ar_quad_a2_coef':2.25,'chi2_df2_crit95':5.991465},['reasoning'])

# add remaining after building? We'll write Q039/Q040 next
json.dump(A,open('_ans_04_partial.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
print(len(A),[x['id'] for x in A])
