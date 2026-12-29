# -*- coding: utf-8 -*-
import json
m={}
for f in ['_metrics_09a.json','_metrics_09b.json','_metrics_09c.json','_metrics_09d.json','_metrics_09e.json','_metrics_09f.json']:
 m.update(json.load(open(f,encoding='utf-8')))
A=[]
def add(id,md,keys,tools): A.append({'id':id,'answerMarkdown':md.strip(),'keyNumbers':keys,'toolsCalled':tools})

add('Q081', r'''
### Q081 MLE 三检验的有限样本不等式与非线性重参数化

**1. 三检验的有限样本排序。** 正态线性回归 $y=X\beta+u$，$u\sim N(0,\sigma^2I_T)$，MLE 的方差估计分母为 $T$。检验 $q$ 个线性约束 $R\beta=r$，受限与无约束残差平方和分别为 $SSR_R,SSR_U$，且 $SSR_R\ge SSR_U$。令
$$x=\frac{SSR_R-SSR_U}{SSR_U}\ge0.$$
则
$$W=T\frac{SSR_R-SSR_U}{SSR_U}=Tx,$$
$$LR=T\ln\frac{SSR_R}{SSR_U}=T\ln(1+x),$$
$$LM=T\frac{SSR_R-SSR_U}{SSR_R}=T\frac{x}{1+x}.$$
对数不等式 $x\ge\ln(1+x)\ge \frac{x}{1+x}$ 对 $x\ge0$ 成立（等号仅在 $x=0$，即 $SSR_R=SSR_U$、$\hat\theta_U=\tilde\theta_R$ 时）。因此
$$W\ge LR\ge LM.$$
$W$ 与 $LM$ 分别是 $x$ 和 $x/(1+x)$ 的线性函数，$LR$ 是对数压缩；$SSR_R/SSR_U$ 越大，三者差距越小，小样本差距越大。三者在 $H_0$ 下均渐近 $\chi^2(q)$，但有限样本排序严格。

数值：$T=50,SSR_R=132,SSR_U=100$，
$$W=50\times\frac{32}{100}=16.0000,$$
$$LR=50\ln(1.32)=50\times0.277632=13.8816,$$
$$LM=50\times\frac{32}{132}=12.1212.$$
$\chi^2(2)$ 在 0.1% 临界值 13.8155：$W=16$ 拒绝，$LR=13.88$ 刚过临界，$LM=12.12$ 不拒绝，三者结论冲突。有限样本中不应把三者当等价；$W$ 最激进、$LM$ 最保守，$LR$ 居中。小样本应报告三者/自助法，不能只挑显著的一个。 
**核心指标。** `mle_wald` = **16.0000**；`mle_lr` = **13.8816**；`mle_lm` = **12.1212**。

**2. 重参数化导致的 Wald 漂移。** 原假设 $H_0:\theta=0.5$，$\hat\theta=0.8,SE=0.1$：
$$W_\theta=\left(\frac{0.8-0.5}{0.1}\right)^2=9.0000.$$
若改写为 $H_0':\theta^3=0.125$，由 Delta 方法
$$g(\hat\theta)=\hat\theta^3=0.512,\qquad SE(g(\hat\theta))\approx |g'(\theta)|SE(\hat\theta)=3\theta^2 SE=3(0.8)^2(0.1)=0.192.$$
则
$$W_{\theta^3}=\left(\frac{0.512-0.125}{0.192}\right)^2=\left(\frac{0.387}{0.192}\right)^2=4.0627.$$
从 9 降到 4.06，从 1% 显著（$\chi^2_1$ 临界 6.63）退化为不显著。原因：Wald 不是重参数化不变的；它用估计点的线性化 $g'(\hat\theta)$，而 $g(\theta)=\theta^3$ 是非线性，有限样本下 $g(\hat\theta)\ne g(\theta)$ 的分布偏斜、Delta 标准误在远离 0 时不准。LR 则比较同一似然的最大值与受约束值，任意一对一单调变换下 $\sup L$ 与约束下的 supremum 不变，故 LR 严格不变。检验应优先用 LR/score，或在 Wald 中用重参数化不变的置信集；不能因为换了等价写法就改结论。

**结论。** 有限样本 $W\ge LR\ge LM$ 是代数恒等；小样本可能给出冲突结论。非线性重参数化会把 Wald 从 9 改到 4.06，而 LR 不变。报告应说明检验类型、约束形式与重参数化，不能把 Wald 的数值当作唯一证据。
''',{'mle_wald':16.0,'mle_lr':13.8815868299,'mle_lm':12.1212121212,'wald_theta':9.0,'wald_cubic':4.0627441406},['reasoning'])

add('Q082', r'''
### Q082 PCA 门禁：Bartlett 显著但 KMO<0.50 的拒用陷阱

两表各 180 家、4 个指标，基于标准化相关系数矩阵。

| 表 | Bartett $\chi^2$ | KMO | 特征值 | 前 2 累计 |
|---|---:|---:|---|---:|
| 噪声 `m1–m4` | 600.5364 | 0.2814 | 2.0677, 1.0671, 0.8473, 0.0179 | 78.37% |
| 有效数字化 | 466.6461 | 0.7990 | 2.9908, 0.6119, 0.2195, 0.1779 | 90.07% |

**核心指标。** `noise_bartlett_chi2` = **600.536446**；`noise_kmo` = **0.281426**；`valid_kmo` = **0.799027**；`valid_bartlett_chi2` = **466.646122**；`valid_eig1` = **2.990770**；`valid_eig2` = **0.611892**；`valid_cum2_pct` = **90.066529**；`comp_w1` = **0.830156**；`comp_w2` = **0.169844**。

**Bartlett 与 KMO 的分工。** Bartlett 球形检验 $H_0:R=I$，统计量
$$\chi^2=-\left(n-1-\frac{2p+5}{6}\right)\ln|\det R|\sim\chi^2_{p(p-1)/2}.$$
噪声表 $\chi^2=600.54$、$p<10^{-100}$，强烈拒绝“无相关”。但 Bartlett 只检验“是否存在任何非零相关”，$n=180$ 时哪怕很弱的相关也会显著；它不评价这些相关是否“共同”到值得做 PCA。KMO 比较变量间简单相关平方和与偏相关平方和：
$$KMO=\frac{\sum_{i\ne j}r_{ij}^2}{\sum_{i\ne j}r_{ij}^2+\sum_{i\ne j}p_{ij}^2},$$
其中 $p_{ij}$ 是控制其余变量后的偏相关。噪声表 KMO=0.281<0.50，说明变量间的共同变异少、偏相关大，不适合做 PCA；强行提取主成分会把噪声当因子，综合指数不可解释。因此按 Kaiser 门禁，噪声表必须拒用 PCA，不能因为 Bartlett 显著就“硬做”。有效表 KMO=0.799>0.70，Bartlett 显著，适合 PCA。

**有效表主成分。** 相关矩阵特征值 2.9908、0.6119、0.2195、0.1779；前两个累计 $90.0665\%$，满足 $\ge80\%$，保留 2 个主成分。按方差贡献归一化：
$$w_1=\frac{2.99077}{2.99077+0.61189}=0.830156,\qquad
w_2=\frac{0.61189}{3.60266}=0.169844.$$
综合指数 $I_i=0.8302F_{1i}+0.1698F_{2i}$。第一主成分占 74.8%，是主导的“数字化综合因子”；第二主成分 15.3%。注意 PCA 权重是统计方差贡献，不是经济重要性；若指标量纲/方向不同，必须标准化并在解释前检查载荷符号；综合指数应报告 KMO/Bartlett、载荷、累计方差、权重与敏感性（是否只取 1 个 PC）。 
**结论。** 噪声表 Bartlett 显著但 KMO=0.281<0.50，按门禁拒用；有效表 KMO=0.799、前两 PC 累计 90.07%，权重 0.8302/0.1698。PCA 适用性必须双门禁：Bartlett 看相关性是否存在，KMO 看共同变异是否足够；二者缺一不可。
''',{k:m[k] for k in ['noise_bartlett_chi2','noise_kmo','valid_kmo','valid_bartlett_chi2','valid_eig1','valid_eig2','valid_cum2_pct','comp_w1','comp_w2']},['read_file','python'])

add('Q083', r'''
### Q083 时间序列 LRV 膨胀、NW 带宽与季节虚拟变量陷阱

**1. 长程方差膨胀。** 设 $x_t=\rho_m x_{t-1}+v_t$，$u_t=\rho_u u_{t-1}+\varepsilon_t$，两过程独立，$v\perp\varepsilon$。令 $z_t=x_tu_t$。则
$$\operatorname{Cov}(z_t,z_{t-k})=E[x_tx_{t-k}]E[u_tu_{t-k}]
=\sigma_x^2\rho_m^{|k|}\sigma_u^2\rho_u^{|k|}
=\gamma_0(\rho_m\rho_u)^{|k|},$$
其中 $\gamma_0=\sigma_x^2\sigma_u^2$。长程方差
$$\text{LRV}(z)=\sum_{k=-\infty}^{\infty}\operatorname{Cov}(z_t,z_{t-k})
=\gamma_0\left[1+2\sum_{k=1}^{\infty}(\rho_m\rho_u)^k\right]
=\gamma_0\frac{1+\rho_m\rho_u}{1-\rho_m\rho_u}.$$
而经典同方差/独立 OLS 方差公式只用 $\gamma_0$，故低估倍数
$$\text{VIF}_{LRV}=\frac{1+\rho_m\rho_u}{1-\rho_m\rho_u}.$$
代入 $.75,.80$：$\rho_m\rho_u=.60$，
$$\text{VIF}=\frac{1.6}{0.4}=4.0000,\qquad SE\text{ 低估倍数}=\sqrt4=2.0000.$$
名义 5% 双侧朴素 OLS 用 1.96 临界，真实 $t$ 的方差是 4 倍，等价于统计量被放大 2 倍；真实拒绝率为
$$P(|Z|>1.96/2)=P(|Z|>.98)=0.327086,$$
即 32.71%，远高于 5%。这就是忽略序列相关的过度拒绝。 
Newey–West 带宽 $L=\lfloor4(T/100)^{2/9}\rfloor$，$T=400$：
$$L=\lfloor4(4)^{2/9}\rfloor=\lfloor5.443\rfloor=5.$$
**核心指标。** `lrv_vif` = **4.0000**；`se_mult` = **2.0000**；`true_type1_pct` = **32.7086**；`nw_bandwidth_l` = **5**。

**$\rho_m=0$ 特例。** 若 $x_t$ 白噪声（$\rho_m=0$），则 $\operatorname{Cov}(z_t,z_{t-k})=0$（$k\ne0$），即使 $u_t$ 有强 AR（$\rho_u=.95$），$x_tu_t$ 仍无序列相关，LRV=$\gamma_0$，$\text{VIF}=1.0000$。直觉：$x_t$ 每期独立，$u_t$ 的持久性不会让 $x_tu_t$ 在不同期共同移动；OLS 的渐近方差不需要因 $u$ 的 AR 而膨胀。但有限样本中若 $x_t$ 与 $u_t$ 的分布/条件异方差有关，仍可能有偏；渐近 LRV 特例成立。这也说明“残差有 AR 就一定需要用 HAC”不准确：关键看回归元×误差的序列相关。 
**核心指标。** `vif_when_rhom_zero` = **1.0000**。

**2. 季节虚拟变量陷阱。** 月度回归含截距 $\beta_0$ 和全部 12 个月份虚拟变量 $M_1,\dots,M_{12}$，则
$$M_1+M_2+\cdots+M_{12}=\mathbf 1,$$
与截距列完全共线，$\operatorname{rank}(X)<K$，$X'X$ 奇异。必须省略一个基准月。若省略 1 月，$\hat\beta_0=50$ 是 1 月均值，$\hat\gamma_{12}=+18$ 是 12 月相对 1 月的差，故 12 月均值 68。改以 12 月为基准，截距变为 12 月均值：
$$\tilde\beta_0=50+18=68.0.$$
重新参数化只改变截距与基准对比，$X$ 的列空间不变，全样本拟合值 $\hat y_t$ 与 $R^2$ 严格不变；各月预测值 $68+\tilde\gamma_m$ 与原来一一对应。 
**核心指标。** `new_intercept_m12` = **68.0000**。

**结论。** LRV 膨胀由 $\rho_m\rho_u$ 驱动，本例 4 倍方差、2 倍 SE、真实第一类错误 32.7%；$x$ 白噪声时即使 $u$ 极持久，LRV 不膨胀。NW 带宽 5。季节哑变量必须 drop 一个基准，改基准只改截距、不改拟合与 $R^2$。
''',{'lrv_vif':4.0,'se_mult':2.0,'true_type1_pct':32.7086118655,'nw_bandwidth_l':5,'vif_when_rhom_zero':1.0,'new_intercept_m12':68.0},['reasoning'])

add('Q084', r'''
### Q084 AR(3) 复根周期与 MA(1) 可逆性对偶

**1. AR(3) 特征根与周期。** 给定负实根 $\lambda_1=-0.4$，共轭复根 $\lambda_{2,3}=0.8e^{\pm i\pi/6}$。平稳性要求所有特征根 $|\lambda_j|<1$：$|-.4|=.4<1$，$|.8e^{\pm i\pi/6}|=.8<1$，故平稳。复根诱发的内生周期
$$P=\frac{2\pi}{|\omega|}=\frac{2\pi}{\pi/6}=12.0000\text{ 季度}.$$
振幅按 $r^n$ 衰减，半衰期
$$h=\frac{\ln(0.5)}{\ln(r)}=\frac{-0.693147}{\ln(0.8)}=3.1063\text{ 季度}.$$
展开
$$(1-\lambda_1L)(1-\lambda_2L)(1-\lambda_3L)
=1-(\lambda_1+\lambda_2+\lambda_3)L+(\lambda_1\lambda_2+\lambda_1\lambda_3+\lambda_2\lambda_3)L^2-\lambda_1\lambda_2\lambda_3L^3.$$
与 $1-\phi_1L-\phi_2L^2-\phi_3L^3$ 比较：
$$\phi_1=\sum\lambda_j=-0.4+2(0.8)\cos(\pi/6)=0.9856406,$$
$$\phi_2=-(\lambda_1\lambda_2+\lambda_1\lambda_3+\lambda_2\lambda_3)
=-\left[0.64+(-0.4)(1.6\cos\pi/6)\right]=-0.0857437,$$
$$\phi_3=\lambda_1\lambda_2\lambda_3=-0.4\times0.64=-0.2560000.$$
**核心指标。** `cycle_period_qtrs` = **12.0000**；`amp_half_life` = **3.106284**；`ar3_phi1` = **0.985641**；`ar3_phi2` = **−0.085744**；`ar3_phi3` = **−0.256000**。

**2. MA(1) 与不可逆对偶。** 原过程 $y_t=\varepsilon_t-0.4\varepsilon_{t-1}$（$\theta=-0.4$），$\sigma^2=2.5$。$\gamma_0=\sigma^2(1+\theta^2)=2.5(1.16)=2.9$，$\gamma_1=\theta\sigma^2=-1.0$，故
$$\rho_1=\frac{\gamma_1}{\gamma_0}=\frac{\theta}{1+\theta^2}=\frac{-0.4}{1.16}=-0.344828.$$
对偶 $\tilde y_t=\tilde\varepsilon_t+\tilde\theta\tilde\varepsilon_{t-1}$，$\tilde\theta=1/\theta=-2.5$。要使方差相同：
$$\tilde\sigma^2(1+\tilde\theta^2)=\sigma^2(1+\theta^2)
\implies \tilde\sigma^2=\sigma^2\frac{1+\theta^2}{1+1/\theta^2}=\sigma^2\theta^2=2.5\times0.16=0.4000.$$
此时 $\tilde\gamma_0=.4(1+6.25)=2.9$，$\tilde\gamma_1=\tilde\theta\tilde\sigma^2=-1.0$，全部自相关 $\rho_1=-.3448$、$\rho_k=0$（$k\ge2$）相同，故两过程观测等价。 
**核心指标。** `ma1_rho1` = **−0.344828**；`dual_sigma2` = **0.400000**。

**可逆性。** MA(1) 的 AR($\infty$) 逆展开为
$$y_t=\varepsilon_t+\theta\varepsilon_{t-1}\implies
\varepsilon_t=y_t-\theta y_{t-1}+\theta^2 y_{t-2}-\cdots=\sum_{k=0}^{\infty}(-\theta)^k y_{t-k}.$$
收敛当且仅当 $|\theta|<1$。原 $\theta=-.4$ 满足，对偶 $\tilde\theta=-2.5$ 不满足；尽管观测上等价，对偶的 AR($\infty$) 系数 $\theta^k$ 发散，不能用无限过去稳定表示，且预测/脉冲解释不稳定。估计时必须施加 $|\theta|<1$ 的可逆性约束，把观测等价的两个解选到可逆的绿色/黄色解；否则样本自相关可由 $\theta$ 或 $1/\theta$ 生成，系数不可识别，预测会发散。 
**结论。** AR 复根周期 12 季度、半衰期 3.11 季度，系数由根展开精确得到；MA 对偶方差 $\sigma^2\theta^2=.4$，与 $\theta=1/\theta$ 观测等价，但只有 $|\theta|<1$ 可逆，故计量估计必须施加可逆约束。
''',{'cycle_period_qtrs':12.0,'amp_half_life':3.1062837195,'ar3_phi1':0.9856406461,'ar3_phi2':-0.0857437416,'ar3_phi3':-0.256,'ma1_rho1':-0.3448275862,'dual_sigma2':0.4},['reasoning'])

add('Q085', r'''
### Q085 ARMA(1,1) 的 Wold 表示、Yule–Walker 断裂与 Box–Jenkins 准则

模型 $y_t=0.6+0.8y_{t-1}+\varepsilon_t-0.3\varepsilon_{t-1}$，$\sigma^2=1$。平稳性 $|\phi|=.8<1$，可逆性 $|\theta|=.3<1$。

**1. 均值、Wold、方差与预测。** 无条件均值
$$\mu=\frac{0.6}{1-0.8}=3.0000.$$
中心化 $y_t-\mu=0.8(y_{t-1}-\mu)+\varepsilon_t-0.3\varepsilon_{t-1}$。Wold 权重 $\psi_0=1$，比较系数：
$$\psi_1=\phi+\theta=0.8-0.3=0.5000,\qquad \psi_2=\phi\psi_1=0.8000\times0.5=0.4000,$$
一般 $\psi_j=\phi^{j-1}\psi_1$（$j\ge1$）。无条件方差
$$\gamma_0=\sigma^2\sum_{j=0}^{\infty}\psi_j^2
=1\left[1+0.25+\sum_{j=2}^{\infty}(0.4)^2(0.8)^{2(j-2)}\right]
=1.25+\frac{0.16}{1-0.64}=1.694444.$$
3 步预测误差 $y_{T+3}-\hat y_{T+3|T}=\varepsilon_{T+3}+\psi_1\varepsilon_{T+2}+\psi_2\varepsilon_{T+1}$，
$$FEV_3=\sigma^2(1+\psi_1^2+\psi_2^2)=1(1+0.25+0.16)=1.4100.$$
**核心指标。** `arma_mean` = **3.0000**；`psi_1` = **0.5000**；`gamma_0` = **1.694444**；`fev_3` = **1.4100**。

**2. Yule–Walker 断裂。** ARMA(1,1) 的 $\gamma_1=\phi\gamma_0+\theta\sigma^2$（乘 $y_{t-1}$ 取期望）：
$$\gamma_1=0.8(1.694444)-0.3=1.055556,\qquad \rho_1=\frac{\gamma_1}{\gamma_0}=0.622951.$$
对 $k\ge2$，$\gamma_k=\phi\gamma_{k-1}$，故
$$\rho_2=0.8\times0.622951=0.498361,$$
一般 $\rho_k=\phi\rho_{k-1}$（$k\ge2$）。但 $k=1$ 处，因为 $y_{t-1}$ 与 $\varepsilon_{t-1}$ 相关，Yule–Walker 纯 AR 递推 $\rho_1=\phi\rho_0=\phi=0.8$ **不成立**；实际 $\rho_1=.623$。只有 $k>q=1$（即 $k\ge2$）才恢复 $\rho_k=\phi\rho_{k-1}$。若直接用样本 $\hat\rho_1$ 当 $\phi$ 的矩估计，会低估 $\phi$（.623 vs .8），且忽略了 $\theta$；方向是向下偏，因为 MA 项的负 $\theta$ 降低了一阶自相关。 
**核心指标。** `arma_rho1` = **0.622951**；`arma_rho2` = **0.498361**。

**3. Box–Jenkins 判别。** AR($p$)：ACF 拖尾、PACF 在 $p$ 阶后截尾；MA($q$)：ACF 在 $q$ 阶后截尾、PACF 拖尾；ARMA($p,q$)：ACF 与 PACF 都拖尾（在 $p,q$ 后按指数衰减），需用信息准则选阶。$T\ge8$ 时
$$BIC=k\ln T-2\ell,\qquad AIC=2k-2\ell,$$
BIC 的惩罚 $\ln T$ 严格大于 AIC 的 2（因为 $T\ge8\Rightarrow\ln T>2$），故 BIC 更倾向简约模型、惩罚冗余参数更重。ARMA($p+1,q+1$) 若出现公共因子 $(1-\phi L)$ 与 $1+\theta L$ 相消，则分子分母同根，模型不可识别；不同 $(p,q)$ 可能给出相同似然，软件会收敛到边界/奇异信息矩阵，BIC 也可能误导。应先检查根是否在单位圆内、是否有近共根，避免“高阶过拟合”。 
**结论。** 均值 3，ψ1=.5，γ0=1.6944，FEV3=1.41；ρ1=.623（不等于 φ=.8），ρ2=.498；Yule–Walker 在 $k\le q$ 断裂。Box–Jenkins 用 ACF/PACF 初判、BIC/AIC 选阶、残差白噪声与 OOS 验证，并警惕共根不可识别。
''',{'arma_mean':3.0,'psi_1':0.5,'psi_2':0.4,'gamma_0':1.6944444444,'fev_3':1.41,'arma_rho1':0.6229508197,'arma_rho2':0.4983606557},['reasoning'])

add('Q086', r'''
### Q086 趋势诊断顺序与过差分 MA 单位根

**1. 均值—标准差相关。** 将 `nominal_rev` 按时间等分 8 段，段均值从 43.99 升到 1230.21、段标准差从 8.33 升到 181.22，均值与标准差相关系数 **0.992960**。这是典型的“水平越高、波动越大”的正相关：若先看波动扩大就判定随机游走/异方差，会把**对数线性确定性增长**误判为随机趋势。正确顺序是：先做对数变换 $y=\ln(\text{nominal})$，再对时间趋势回归/去趋势，最后看残差是否平稳；不能先对原始水平序列差分或看波动。`log_rev` 对 `t` 的线性回归斜率 **0.011930**，即每月约 1.19% 的确定性增长；残差应在零附近平稳。 
**核心指标。** `raw_mean_sd_corr` = **0.992960**；`log_trend_slope` = **0.011930**。

**2. 过度差分。** `stationary_spread` 本来已经是白噪声；若盲目一阶差分，得到 $w_t=\Delta x_t=x_t-x_{t-1}$。理论：$x_t$ i.i.d. $(\mu,\sigma_x^2)$，则 $\operatorname{Var}(w)=\sigma_x^2+\sigma_x^2=2\sigma_x^2$，方差比 2.0；$\operatorname{Cov}(w_t,w_{t-1})=-\sigma_x^2$，$\rho_1=-0.5$；$\rho_2=0$。实测：
$$\frac{\operatorname{Var}(w)}{\operatorname{Var}(x)}=1.995084,\quad \hat\rho_1=-0.497863,\quad \hat\rho_2=0.016115,$$
与理论 2、−0.5、0 高度一致。过度差分把原始白噪声变成 MA(1) 过程 $w_t=x_t-x_{t-1}=(1-L)x_t$，其 MA 多项式 $1-L$ 在 $L=1$ 处有单位根（$\theta=-1$），**不可逆**；AR($\infty$) 展开 $(1-L)^{-1}$ 发散，自回归近似无法稳定表示。后果：人为制造 −0.5 自相关、方差翻倍，后续 ARMA 模型会误选 MA(1)、预测区间失真；若再差分，会注入更多单位根，信息进一步损失。 
**核心指标。** `overdiff_var_ratio` = **1.995084**；`overdiff_rho1` = **−0.497863**；`overdiff_rho2` = **0.016115**。

**结论。** 正确顺序是对数→去趋势→检验残差；原始序列均值—标准差相关 0.993 是水平趋势的假象，不能据此判随机游走。平稳序列再差分会把方差约 2 倍、ρ1≈−0.5、MA 单位根 θ=−1 注入模型，造成不可逆与预测失效。应先用 ADF/PP/KPSS、趋势图与 logs 判断，不要盲目 differencing。
''',{k:m[k] for k in ['raw_mean_sd_corr','log_trend_slope','overdiff_var_ratio','overdiff_rho1','overdiff_rho2']},['read_file','python'])

add('Q087', r'''
### Q087 近单位根 ADF、伪回归与真实协整 ECM

**1. 近单位根低功效。** `rate_near_ur` 真实 $\phi=.96<1$，但 ADF（含常数、1 阶滞后）$t=-2.706572$，$p=0.0729$，10% 边缘、5% 不拒绝。不能因此说“利率严格服从随机游走”：ADF 的原假设是“有单位根”，不拒绝只是证据不足；$\phi=.96$ 的均值回复半衰期约 17 期，在 T=140 的样本里 ADF 功效很低（近单位根偏差）。应报告 $\phi$ 的估计/置信区间、半衰期、KPSS（原假设平稳）交叉检验、长样本/面板单位根；若 KPSS 拒绝平稳而 ADF 不拒绝，仍可能是近单位根。ADF 的 p 值不应被解读为“接受 $H_0$”。 
**核心指标。** `adf_rate_stat` = **−2.706572**。

**2. 伪回归。** $rw_y$ 对独立随机游走 $rw_spurious_x$ 的水平 OLS：$R^2=0.828$、$t=25.787$、DW=0.140。高 $R^2$、极显著 $t$，但 DW 远低于 2（残差强正相关）、$R^2>DW$，是 Granger–Newbold 伪回归的典型特征。Engle–Granger 残差检验（无常数、1 阶滞后）$\tau=-2.0279$，远未达到协整临界（约 −3.4），不能拒绝“残差有单位根”，即两序列不协整；水平回归的显著性是伪的。 
**核心指标。** `spurious_ols_t` = **25.787194**；`spurious_dw` = **0.140351**；`spurious_eg_tau` = **−2.027871**。

**3. 真实协整与 ECM。** $rw_y$ 与 $rw_coint_x$ 水平回归长期斜率 **1.808280**；残差 ADF（无常数、1 阶滞后）$\tau=-8.347503$，远低于 MacKinnon 协整临界（1%约 −3.9，5%约 −3.4），强烈拒绝“无协整”，支持 $r=1$。ECM（1 阶滞后）：
$$\Delta y_t=0.000383+1.819560\Delta x_t-0.700682\,ECT_{t-1}+\varepsilon_t,$$
误差修正系数 **−0.700682**、$t=-8.50$，显著为负，表示偏离长期均衡后每期约 70% 被修正回均衡，均值拉回。 
**核心指标。** `coint_longrun_beta` = **1.808280**；`true_eg_tau` = **−8.347503**；`ecm_adj_speed` = **−0.700682**。

**注意。** EG 两步法用单方程残差，临界值必须用 MacKinnon 协整临界（不是标准 ADF −2.86）；小样本/多协整向量时 EG 可能失效，应改用 Johansen。ECM 的调整速度应为负且显著；若为正/不显著，协整/设定可疑。 
**结论。** 近单位根 ADF 不拒绝 ≠ 随机游走；伪回归 $t=25.8$、DW=0.14、EG τ=−2.03 拒绝协整；真实协整 β=1.81、EG τ=−8.35、ECM 调整 −0.70，支持长期均衡与短期修正。
''',{k:m[k] for k in ['adf_rate_stat','spurious_ols_t','spurious_dw','spurious_eg_tau','coint_longrun_beta','true_eg_tau','ecm_adj_speed']},['read_file','python'])

add('Q088', r'''
### Q088 Box–Jenkins ARIMA、Ljung–Box 与 80/20 样本外选模

数据 250 期。80/20 切分：前 200 训练、后 50 测试。

| 模型 | 参数/诊断 | 样本内 | 样本外 |
|---|---|---:|---:|
| MA(1) | 残差 LB(10) $Q=111.614$，$p=2.5\times10^{-19}$ | RMSE 0.7387 | 0.8397 |
| AR(1) | $\phi=.732251$，BIC 495.934 | RMSE 0.6307 | 0.8072 |
| ARIMA(3,0,2) | BIC 511.482 | RMSE 0.6224 | 0.7926 |

**核心指标。** `ma1_resid_lb_q` = **111.614017**；`ma1_resid_lb_p` = **0.000000000000000000252**；`ar1_phi` = **0.732251**；`ar1_bic` = **495.933798**；`ar1_insample_rmse` = **0.630669**；`ar1_oos_rmse` = **0.807181**；`over_bic` = **511.482479**；`over_insample_rmse` = **0.622433**。

**MA(1) 欠拟合。** MA(1) 残差 Ljung–Box Q=111.61（10 阶）、$p<10^{-18}$，强烈拒绝白噪声，说明 MA(1) 没有提取序列的动态；残差仍有强自相关，模型欠拟合。AR(1) 的 BIC 495.93，明显低于 MA(1) 的 574.81 和 ARIMA(3,0,2) 的 511.48；AR(1) 的样本内 RMSE .6307，ARIMA(3,0,2) 略低 .6224，但 BIC 更高（惩罚 5 个额外参数），且样本外 AR(1) .8072 优于 MA(1) .8397、也优于过拟合模型 .7926？这里 ARIMA(3,0,2) 的 OOS .7926 反而略好，但 BIC 明确惩罚其复杂度；不能用样本内 RMSE 选模。 
**为什么不能只看样本内 RMSE。** 增加参数会机械降低样本内残差（ARIMA(3,0,2) 的 .6224 < AR(1) .6307），但样本内拟合不是预测；高阶模型可能拟合噪声、参数不稳定、预测方差大。BIC 用 $k\ln T$ 惩罚复杂度，偏好简约；样本外 80/20 用未参与估计的 50 期检验，直接评估泛化。两者应结合：BIC 选简约候选，OOS 验证；若 BIC 与 OOS 冲突，需检查参数显著性、残差白噪声、滚动 OOS 稳定性，而不是选样本内最低。 
**残差诊断。** AR(1) 残差 LB(10) Q=15.14、$p=.127$，不拒绝白噪声；ARIMA(3,0,2) LB(10) Q=6.74、$p=.75$，也白噪声，但 BIC 更差。AR(1) 残差可接受，参数 .732 显著，模型简约。最终建议 AR(1)（或 ARMA(1,1) 若残差仍有结构），并报告 OOS RMSE、BIC、LB、参数稳定性与滚动预测误差。 
**结论。** MA(1) 残差强自相关（Q=111.6，p≈0），欠拟合；AR(1) BIC 最低 495.93、样本外 .8072；ARIMA(3,0,2) 样本内略低但 BIC 511.48，过拟合。选模应 BIC + OOS + 残差白噪声，而非样本内 RMSE。
''',{k:m[k] for k in ['ma1_resid_lb_q','ma1_resid_lb_p','ar1_phi','ar1_bic','ar1_insample_rmse','ar1_oos_rmse','over_bic','over_insample_rmse']},['read_file','python'])

add('Q089', r'''
### Q089 VAR(1) 稳定性、Cholesky 排序敏感性与 Granger 因果

数据 220 期。VAR(1) 的系数矩阵（行方程、列滞后变量）
$$\hat A=\begin{pmatrix}0.616885&-0.214920\\-0.411898&0.550156\end{pmatrix}.$$
伴随矩阵（VAR(1) 即 A）特征值 $0.882917$ 与 $0.284124$，谱半径 **0.882917<1**，系统平稳，VMA($\infty$) 收敛。残差同期相关 **−0.726760**，强负相关，说明同期冲击高度替代/冲突。

| 排序 | h=2 的 FEVD（金融压力冲击→工业增速） |
|---|---:|
| A `[fin_stress, ind_growth]` | 67.3819% |
| B `[ind_growth, fin_stress]` | 5.3277% |
| 漂移 | 62.0542 个百分点 |

**核心指标。** `companion_max_eig` = **0.882917**；`resid_contemp_corr` = **−0.726760**；`fevd_order_a_h2_pct` = **67.381931**；`fevd_order_b_h2_pct` = **5.327737**；`fevd_swing_pp` = **62.054194**；`granger_f_stress_to_ind` = **23.287000**。

**为什么排序敏感。** Cholesky 分解 $\Sigma=PP'$ 假定冲击按变量顺序递归：排序 A 中，`fin_stress` 的同期冲击可立即影响 `ind_growth`，而 `ind_growth` 的同期冲击不影响 `fin_stress`；排序 B 相反。当 $\rho=-0.727$ 时，残差协方差的两个冲击几乎一条直线，哪一个被归为“金融压力”/“工业增速”的同期新息取决于三角分解顺序；因此同一数据、同一 VAR，FEVD 可从 67.4% 变成 5.3%。这不是数据变，而是识别假设强。应报告排序敏感性、广义脉冲响应/FEVD（Pesaran–Shin，排序不变）或结构 VAR 理论约束；不能把 Cholesky 结果当作唯一结构解释。 

**Granger 检验。** `fin_stress` 对 `ind_growth` 的 Granger $F=23.287$，$p<0.001$，拒绝“金融压力不 Granger 导致工业增速”。但 Granger 因果是“预测领先性/时序相关”，不是结构经济因果：它可能由共同冲击、遗漏变量、反向因果或同期相关驱动。要识别结构因果，需要外生冲击/政策实验、符号约束、工具变量或 DSGE；不能把 $F$ 显著写成“金融压力导致工业放缓”的因果结论。 
**结论。** VAR(1) 平稳（谱半径 .883），残差同期相关 −.727，FEVD 对 Cholesky 顺序极度敏感（67.4% vs 5.3%，漂移 62.1 个百分点）；Granger F=23.29 仅说明预测领先。应报告广义 FEVD/结构识别与排序稳健性，避免单一 Cholesky 结论。
''',{k:m[k] for k in ['companion_max_eig','resid_contemp_corr','fevd_order_a_h2_pct','fevd_order_b_h2_pct','fevd_swing_pp','granger_f_stress_to_ind']},['read_file','python'])

add('Q090', r'''
### Q090 Johansen 协整秩检验与差分 VAR 误设

三变量（mid/short/long）T=240，VAR lags=2（VECM 滞后差分 1），含常数。

| 检验 | 统计量 | 5% 临界 | 结论 |
|---|---:|---:|---|
| $\hat\lambda_1$ | 0.357814 | — | 第一典型相关 |
| Trace $H_0:r=0$ | 117.351282 | 29.7961 | 拒绝 |
| Max-Eigen $H_0:r=0$ | 105.404720 | 21.1314 | 拒绝 |
| Trace $H_0:r\le1$ | 11.946561 | 15.4943 | 不拒绝 |
| 结论 | — | — | $r=1$ |

**核心指标。** `joh_lambda1` = **0.357814**；`trace_stat_r0` = **117.351282**；`max_eig_r0` = **105.404720**；`trace_stat_r1` = **11.946561**；`coint_rank` = **1**。

**秩与经济含义。** 序贯检验：$r=0$ 被 Trace/Max-Eigen 强烈拒绝；$r\le1$ 不被拒绝，故协整秩 $r=1$。三变量系统由 $K-r=3-1=2$ 个独立的共同随机趋势（单位根因子）驱动，存在 1 个线性协整关系（一个长期均衡组合）。收益率曲线通常有 1 个长期共同趋势/1 个协整关系（水平、斜率等），$K-r=2$ 表示两个永久冲击，符合多因子利率结构。 

**EG 与差分 VAR 的边界。** (a) Engle–Granger 单方程残差法只能找**一个**协整向量，且结果依赖被解释变量/变量顺序；当 $r\ge2$ 或有多个线性组合时，单方程 OLS 无法识别全部协整空间，也容易把不同归一化混在一起。Johansen 用向量误差修正的降秩回归同时估计 $r$ 个协整向量，并能检验秩、做约束检验，是多变量协整的标准。 (b) 确认 $0<r<K$ 后，若直接对 $\Delta y$ 建纯 VAR（不加 ECT），会遗漏误差修正项。真实 VECM 为
$$\Delta y_t=\alpha\beta'y_{t-1}+\Gamma_1\Delta y_{t-1}+\cdots+u_t.$$
差分 VAR 把 $\alpha\beta'y_{t-1}$ 丢进误差，而该 ECT 在水平上提供长期拉回；遗漏它会使差分 VAR 的残差含水平信息、参数不一致、脉冲响应不收敛/长期效应错误，且无法识别协整关系。差分 VAR 只能描述短期动态，不能替代 VECM；若只要短期脉冲，可对 $\Delta y$ 建 VAR，但必须明确忽略长期均衡且不能做水平预测/协整解释。 
**结论。** $r=1$、$\lambda_1=.3578$、Trace(0)=117.35、MaxEigen(0)=105.40、Trace(1)=11.95，系统由 2 个共同随机趋势驱动；EG 无法识别多个协整向量，差分 VAR 遗漏 ECT，必须用 VECM。
''',{k:m[k] for k in ['joh_lambda1','trace_stat_r0','max_eig_r0','trace_stat_r1','coint_rank']},['read_file','python'])

json.dump(A,open('_ans_09.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
print('wrote',len(A),[x['id'] for x in A])
