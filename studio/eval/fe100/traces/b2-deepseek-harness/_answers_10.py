# -*- coding: utf-8 -*-
import json
m={}
for f in ['_metrics_10a.json','_metrics_10b.json','_metrics_10c.json','_metrics_10d.json','_metrics_1091.json','_metrics_1093.json','_metrics_1094.json','_metrics_1095.json','_metrics_1098.json','_metrics_10100.json']:
 try: m.update(json.load(open(f,encoding='utf-8')))
 except FileNotFoundError: pass
# actual filenames for theory
import glob
for f in glob.glob('_metrics_10*.json'):
 try:m.update(json.load(open(f,encoding='utf-8')))
 except:pass
A=[]
def add(id,md,keys,tools): A.append({'id':id,'answerMarkdown':md.strip(),'keyNumbers':keys,'toolsCalled':tools})

add('Q091', r'''
### Q091 波动率三元组：Vol2 为何恒大于 Vol3

**1. 方差分解。** 设 $r_{i,t}=\alpha_i+\beta_i r_{m,t}+\varepsilon_{i,t}$，$\operatorname{Cov}(r_m,\varepsilon)=0$，$\operatorname{Var}(r_m)=\sigma_m^2$，$\operatorname{Var}(\varepsilon)=\sigma_{\varepsilon}^2$。则
- $Vol1^2=\operatorname{Var}(r_i)=\beta_i^2\sigma_m^2+\sigma_{\varepsilon}^2$；
- $Vol3^2=\operatorname{Var}(\varepsilon)=\sigma_{\varepsilon}^2$；
- $Vol2^2=\operatorname{Var}(r_i-r_m)=\operatorname{Var}((\beta_i-1)r_m+\varepsilon)
=(\beta_i-1)^2\sigma_m^2+\sigma_{\varepsilon}^2$。

故
$$Vol2^2-Vol3^2=(\beta_i-1)^2\sigma_m^2.$$
只要 $\beta_i\neq1$，右边严格为正，$Vol2>Vol3$。这不仅对高 Beta（β>1）成立，对**低 Beta 防御股（β<1）同样成立**：市场调整收益率减去的是 $r_m$，而该股只暴露 $\beta_i r_m$；两者之差 $(\beta_i-1)r_m$ 仍含市场波动，等于把“未暴露的那部分市场方差”$(1-\beta)^2\sigma_m^2$ 人为注入 Vol2。低 Beta 股本应比市场更稳，用 $r_i-r_m$ 反而把它与市场的差异当成风险，导致 Vol2 高于真正特质 Vol3。只有 β=1 时，市场调整才恰好等于特质残差，二者相等。

**2. 数值。** $\beta=.6,\sigma_m=1.5\%$，$Vol1=1.8\%$。系统方差 $\beta^2\sigma_m^2=.36\times2.25=.81$，总方差 $1.8^2=3.24$，故特质方差 $\sigma_\varepsilon^2=3.24-.81=2.43$，$Vol3=\sqrt{2.43}=1.5588\%$。系统日波动 $\beta\sigma_m=.6\times1.5=.9\%$；CAPM $R^2=.81/3.24=25\%$。泄漏进 Vol2 的系统方差 $(\beta-1)^2\sigma_m^2=(-.4)^2\times2.25=.36$，故 $Vol2=\sqrt{2.43+.36}=\sqrt{2.79}=1.6703\%$。 
**核心指标。** `sys_vol_pct` = **0.9000**；`capm_r2_pct` = **25.0000**；`vol3_pct` = **1.5588**；`leaked_sys_var` = **0.3600**；`vol2_pct` = **1.6703**。

**3. 三种波动率的信息集。** `Vol1` 是历史已实现总波动，测度 $\mathbb{P}$ 下可观测收益的总体风险；`Vol3` 是 CAPM 残差的历史特质波动，去除了市场因子，仍是 $\mathbb{P}$ 下的事后/已实现量。期权隐含波动率（如 VIX）是风险中性测度 $\mathbb{Q}$ 下、由期权价格反推的市场预期未来波动，包含方差风险溢价（VRP）：$IV^2=E^{\mathbb{P}}[\text{未来方差}]+\text{VRP}$。因此 IV 可能高于历史 Vol1/Vol3，尤其在危机时；它前瞻、可交易、受风险厌恶/尾部对冲需求影响。`Vol1`/`Vol3` 是回顾型、受已实现路径与样本窗口影响；IV 是前瞻型、受 $\mathbb{Q}$ 与期权市场供需影响。三者不能互换：用历史 Vol3 预测 IV 会忽略 VRP，用 IV 当“真实”波动会混入风险溢价。 
**结论。** $Vol2^2=Vol3^2+(\beta-1)^2\sigma_m^2$，β≠1 时 Vol2>Vol3；低 Beta 股被注入未暴露市场方差。数值：系统 .9%、R² 25%、Vol3 1.5588%、泄漏 .36、Vol2 1.6703%。历史/特质/隐含波动分属 $\mathbb{P}$ 已实现与 $\mathbb{Q}$ 预期，不可混用。
''',{'sys_vol_pct':0.9,'capm_r2_pct':25.0,'vol3_pct':1.5588457268,'leaked_sys_var':0.36,'vol2_pct':1.6703293088},['reasoning'])

add('Q092', r'''
### Q092 巴黎泛欧 RM 废除：三重偏误对比与 Amihud 流动性 DID

80 只股票×8 个月，4 个前、4 个后；RM 标的为处理组，现货为对照。`vol3_pct` 为特质波动（百分数），`amihud_illiq` 为 Amihud 非流动性。

| 估计 | `vol3_pct` 效应 | 说明 |
|---|---:|---|
| 改革后横截面 RM−现货 | +0.421244 | 朴素 CS，混入组间差异 |
| RM 组改革后−改革前 | −0.410419 | 朴素 BA，混入时间趋势 |
| TWFE DID（股票+月份 FE，聚类股票） | −0.223339 | SE 0.016294 |
| 朴素 BA 相对 DID 高估 | 83.7653% | 绝对幅度高估 |
| `amihud_illiq` 的 DID | −0.207133 | SE 0.011468 |

**核心指标。** `naive_post_cs_diff` = **0.421244**；`naive_rm_ba_diff` = **−0.410419**；`did_vol3_att` = **−0.223339**；`did_vol3_se` = **0.016294**；`ba_overstate_pct` = **83.765287**；`did_amihud_att` = **−0.207133**。

**两种朴素估计的偏误。** 改革后横截面 RM−现货为 +0.421，方向为正，完全由组间水平差异（RM 标的本身更高波动）驱动；它没有控制改革前差异。RM 组前后差为 −0.410，看似“废除 RM 使波动下降 0.41”，但其中包含全市场同期时间趋势/宏观变化；TWFE DID 用现货组作对照、控制股票与月份 FE，净效应为 −0.223。朴素 BA 的绝对幅度 0.410 是 DID 0.223 的约 1.84 倍，高估 83.8%。这正说明“前后比较”会把时间趋势当政策效应，“横截面比较”会把组间差异当政策效应；只有 DID 去掉两者。 

**Amihud 的 DID 为负（流动性改善）。** Amihud (2002) 指标
$$\text{ILLIQ}_{i,m}=\frac{1}{D_m}\sum_{d=1}^{D_m}\frac{|R_{i,d}|}{VOL_{i,d}},$$
即单位成交额造成的价格冲击；数值越大越不流动。改革后 RM 组 ILLIQ 相对对照组下降 0.207（约 18% 的样本均值 1.156），说明流动性改善，而非恶化。机制：RM（月末延期交割市场）原为散户投机/杠杆交易提供通道，噪声交易增加做市商逆向选择、放大价格冲击与特质波动；废除后噪声交易退出，知情交易占比上升、订单流毒性下降，做市商愿意提供更窄价差/更深流动性，Amihud 价格冲击下降。Foucault, Sraer & Thesmar (2011) 的核心发现正是：RM 制度吸引散户投机、抬高波动与流动性成本；废除后波动下降、流动性改善，而非“投机提供流动性”的简单叙事。 
**审稿建议。** 报告 naive CS/BA 与 DID 三列，明确偏误来源；DID 需检查平行趋势（事件研究）、处理组/对照组可比、月份 FE、股票 FE、聚类；Amihud 需控制成交量/市值、做对数/缩尾、检查零成交。结果支持“噪声交易减少→流动性改善”，与“散户提供流动性”假说相反；应进一步区分知情交易/逆向选择机制。 
**结论。** 朴素横截面 +0.421、朴素前后 −0.410 都不是因果；TWFE DID −0.223（SE 0.016）表明废除 RM 显著降低特质波动，Amihud −0.207 表明流动性改善。前后比较高估 83.8%，必须用 DID/平行趋势。
''',{k:m[k] for k in ['naive_post_cs_diff','naive_rm_ba_diff','did_vol3_att','did_vol3_se','ba_overstate_pct','did_amihud_att']},['read_file','python'])

add('Q093', r'''
### Q093 超额波动率、IVOL 三派与 Merton 欠分散溢价

**1. 超额波动率之谜。** Shiller (1981)、LeRoy & Porter (1981) 发现：股价的已实现波动远高于“未来股利现值”在理性预期下的波动上界（$Var(P)\le Var(P^*)$ 之类），即价格波动不能由未来现金流基本面解释。Campbell–Shiller (1988) 用对数线性化把价格分解为未来股利与**时变折现率**：即使股利平稳，折现率/风险溢价的时变也会放大价格波动，故“超额波动”可能是理性时变风险溢价，而非泡沫。Wachter (2013) 进一步提出时变罕见宏观灾难概率：投资者对灾难概率的预期随时间变化，小幅概率上升即可大幅提高风险溢价、压低价格，从而产生高波动；灾难实现/概率更新会带来大幅价格波动，模型可同时解释股权溢价、波动率与尾部风险。两者都把“波动”从“非理性”部分拉回理性风险/灾难概率，但对折现率来源（风险溢价 vs 灾难概率）解释不同。 

**2. IVOL 三派。** (i) **Merton (1987)**：不完全信息/有限投资者认知下，投资者只持有已知股票，欠分散；特质风险不能完全分散，均衡要求额外溢价 $ \gamma x_i(1-q_i)\sigma_{\varepsilon,i}^2$，故高 IVOL 应获得**正**溢价，且与投资者认知/持股广度有关。(ii) **Ang, Hodrick, Xing & Zhang (2006)** 实证发现：高特质波动股票组合的后续收益**显著低于**低 IVOL 组合（IVOL 之谜），与 Merton 正溢价相反；他们用 Fama–French 三因子/四因子调整后仍显著，认为高 IVOL 是“彩票型”/套利限制定价。(iii) **Bali & Cakici (2008)** 质疑稳健性：IVOL 之谜对组合加权、断点、微盘股、NYSE/AMEX/NASDAQ 分样本、月内最低/最高 IVOL 定义敏感；在控制微盘、流动性、极端值后，负溢价可能消失/减弱，提示微结构/套利限制/构造方式驱动。三派结论差异的核心是：理论正溢价 vs 实证负溢价 vs 稳健性质疑；需要区分“特质波动率”定义、样本、加权与交易成本。 

**3. 数值。** Merton 预期超额：
$$E[R_i]-R_f=\beta_i(E[R_m]-R_f)+\gamma x_i(1-q_i)\sigma_{\varepsilon,i}^2.$$
完全分散 CAPM 基准：$1.10\times6\%=6.6000\%$。欠分散溢价：
$$3.0\times0.04\times(1-0.15)\times(0.50)^2
=3\times.04\times.85\times.25=2.5500\%.$$
总均衡：$6.6000+2.5500=9.1500\%$。 
Ang 等的高−低 IVOL 月度利差 −1.06%，简单年化 $-12.7200\%$。理论正溢价与实证负溢价的背离，可用**彩票型偏好**（Barberis & Huang 2001：投资者偏好正偏、低概率高收益的“彩票”股，愿意支付过高价格，导致高 IVOL 未来低收益）与**套利限制/卖空约束**（高 IVOL 股票难套利、卖空成本高、缺乏套利者纠错）解释；也可能是微结构/流动性/极端值。不能简单把负溢价说成“风险补偿为负”，而是偏好+约束导致的价格偏离。 
**核心指标。** `capm_excess_pct` = **6.6000**；`merton_ivol_prem_pct` = **2.5500**；`merton_total_excess_pct` = **9.1500**；`ang_annualized_spread_pct` = **−12.7200**。

**结论。** 超额波动可由时变折现率/时变灾难概率在理性框架解释；IVOL 三派从 Merton 正溢价、Ang 负溢价到 Bali & Cakici 稳健性质疑，核心是欠分散/彩票偏好/套利限制/微结构。Merton 模型给出正溢价 2.55%、总 9.15%，而 Ang 实证年化 −12.72%，说明实证 IVOL 之谜不是 Merton 风险的简单定价。
''',{'capm_excess_pct':6.6,'merton_ivol_prem_pct':2.55,'merton_total_excess_pct':9.15,'ang_annualized_spread_pct':-12.72},['reasoning'])

add('Q094', r'''
### Q094 ARCH-LM、GARCH(1,1)=ARCH(∞) 与多步预测的 $h-1$ 幂次

**1. ARCH-LM。** 将 $\hat u_t^2$ 对自身 4 阶滞后回归，$R^2=.045$，$T=600$。Engle LM
$$LM=T R^2=600\times.045=27.0000\sim\chi^2(4).$$
$p<0.0001$，强烈拒绝“无 ARCH”。高阶纯 ARCH(q) 的三大缺陷： (i) 参数多（q+1 个），需要长滞后才能捕捉持久波动，估计不稳定/样本量大； (ii) 严格的正参数约束（$\omega>0,\alpha_j\ge0$）且高阶 ARCH 可能违反； (iii) 无法用少量参数刻画长期持续性/半衰期，脉冲衰减形状受 q 限制。GARCH(1,1) 用 β 递归以 3 个参数捕捉无限 ARCH 权重，更简约。 
**核心指标。** `arch_lm_stat` = **27.0000**。

**2. ARCH(∞) 与多步预测。** GARCH：$\sigma_t^2=\omega+\alpha u_{t-1}^2+\beta\sigma_{t-1}^2$。递归展开
$$\sigma_t^2=\frac{\omega}{1-\beta}+\alpha\sum_{j=0}^{\infty}\beta^j u_{t-1-j}^2
=c_0+\sum_{j=1}^{\infty}\theta_j u_{t-j}^2,\qquad \theta_j=\alpha\beta^{j-1}.$$
故 $\theta_4=\alpha\beta^3=.07\times.9^3=.07\times.729=.051030$。持续性 $\alpha+\beta=.97$，长期无条件方差
$$\bar\sigma^2=\frac{\omega}{1-\alpha-\beta}=\frac{0.000010}{0.03}=0.0003333333.$$
年化波动 $\sqrt{252\bar\sigma^2}\times100=\sqrt{.084}\times100=28.9828\%$。方差冲击半衰期 $\ln(.5)/\ln(.97)=6.5788$ 天。 
给定 $\hat\sigma_{T+1}^2=.001200$，对 $h\ge1$：
$$\hat\sigma_{T+h}^2-\bar\sigma^2=(\alpha+\beta)^{h-1}(\hat\sigma_{T+1}^2-\bar\sigma^2),$$
因为从 $T+1$ 到 $T+h$ 要迭代 $h-1$ 次（$h=1$ 时幂为 0，起点已知）。所以 $h=15$ 用 $14$ 次幂，不是 $15$：
$$\hat\sigma_{T+15}^2=.0003333333+.97^{14}(.0012-.0003333333)
=.0008991248.$$
年化 $\sqrt{252\times.0008991248}\times100=47.6004\%$。 
**核心指标。** `arch_inf_lag4_w` = **0.051030**；`garch_persistence` = **0.9700**；`uncond_ann_vol_pct` = **28.9828**；`vol_half_life_days` = **6.5788**；`var_forecast_h15` = **0.000899**；`ann_vol_forecast_h15_pct` = **47.6004**。

**3. 结论。** ARCH-LM=27 拒绝无 ARCH；GARCH 以 3 参数等价 ARCH(∞)，$\theta_4=.05103$、持续性 .97、无条件年化 28.98%、半衰期 6.58 天。多步预测衰减幂是 $h-1$：h=15 用 .97^14，得到 .000899、年化 47.60%。不要误用 $h$ 次幂造成低估。
''',{'arch_lm_stat':27.0,'arch_inf_lag4_w':0.05103,'garch_persistence':0.97,'uncond_ann_vol_pct':28.9827534924,'vol_half_life_days':6.578813479,'var_forecast_h15':0.000899124774,'ann_vol_forecast_h15_pct':47.600361658},['reasoning'])

add('Q095', r'''
### Q095 GJR 持续性、EGARCH 符号约定与 NIC

**1. GJR 平稳性。** GJR：$\sigma_{t+1}^2=\omega+\alpha u_t^2+\gamma u_t^2\mathbf 1[u_t<0]+\beta\sigma_t^2$。令 $u_t=\sigma_t z_t$，$z_t$ 对称独立，$E[z_t^2]=1$，$E[z_t^2\mathbf1(z_t<0)]=1/2$。两边取无条件期望：
$$\bar\sigma^2=\omega+\alpha\bar\sigma^2+\gamma\bar\sigma^2/2+\beta\bar\sigma^2$$
$$\implies \bar\sigma^2=\frac{\omega}{1-\alpha-\frac12\gamma-\beta}.$$
持续性应为 $\alpha+\frac12\gamma+\beta$，不是 $\alpha+\gamma+\beta$。本例 $.05+.5(.16)+.84=.97<1$，平稳；审稿人算的 1.05 是错误地把负冲击项全算进去。长期无条件方差 $=.06/(1-.97)=2.0000$。 
**核心指标。** `gjr_true_persistence` = **0.9700**；`gjr_uncond_var` = **2.0000**。

**杠杆符号。** 股票市场坏消息（$z<0$）提高未来波动，即“杠杆效应”。GJR 用 $\gamma u_t^2\mathbf1[u_t<0]$，负冲击时多一项 $\gamma u_t^2>0$，故要求 **$\gamma>0$**。EGARCH
$$\ln\sigma_{t+1}^2=\omega+\alpha(|z_t|-\sqrt{2/\pi})+\gamma z_t+\beta\ln\sigma_t^2,$$
负 $z_t$ 时 $\gamma z_t$ 为正需要 **$\gamma<0$**。两者符号相反，源于 GJR 用“负冲击哑变量×u²”，EGARCH 用“水平 z_t”线性项；不能把两者的 $\gamma$ 直接比较。EGARCH 对 $\ln\sigma^2$ 建模，$\sigma^2=e^{\ln\sigma^2}>0$ 自动成立，故无需对 $\alpha,\beta,\gamma$ 施加非负约束；GJR 需 $\omega>0,\alpha\ge0,\beta\ge0,\alpha+\gamma\ge0$ 等保证方差非负。 

**2. NIC 计算。** 固定 $\sigma_t=1$：
- GJR 好消息 $z=+2$：$\sigma_{t+1}^2=.06+.05(4)+.84=.06+.2+.84=1.1000$。
- 坏消息 $z=-2$：$u^2=4$，$u^2 I(u<0)=4$：$.06+.05(4)+.16(4)+.84=.06+.2+.64+.84=1.7400$。
- GJR 比 $1.74/1.10=1.5818$。
- EGARCH：$\sigma_t=1\Rightarrow\ln\sigma_t^2=0$。$z=+2$：$-0.02+.18(2-.797885)-.12(2)=-.043618$；$z=-2$：$-0.02+.18(1.202115)+.24=.436381$；比 $e^{.436381-(-.043618)}=e^{.48}=1.6161$（也等于 $e^{-4\gamma}=e^{.48}$）。 
**核心指标。** `gjr_nic_pos2` = **1.1000**；`gjr_nic_neg2` = **1.7400**；`gjr_nic_ratio` = **1.5818**；`egarch_nic_ratio` = **1.6161**。

**结论。** GJR 真正持续性为 $\alpha+\frac12\gamma+\beta=.97$，长期方差 2.0；GJR 的杠杆 $\gamma>0$、EGARCH 的 $\gamma<0$，符号相反不可直接比；NIC 坏/好方差比 1.58（GJR）与 1.62（EGARCH），均显示坏消息波动更大。EGARCH 自动正定，无需参数非负约束。
''',{'gjr_true_persistence':0.97,'gjr_uncond_var':2.0,'gjr_nic_pos2':1.1,'gjr_nic_neg2':1.74,'gjr_nic_ratio':1.5818181818,'egarch_nic_ratio':1.6160744022},['reasoning'])

add('Q096', r'''
### Q096 GJR 与 EGARCH 实证：相反杠杆符号与事后诊断

数据 850 天。原始均值残差平方的 ARCH-LM(4)=398.35，强烈波动聚集。拟合正态 QML 的 GJR-GARCH 与 EGARCH。

| 模型 | 非对称参数 | 持续性/NIC | 诊断 |
|---|---:|---:|---|
| GJR | $\hat\gamma=.224267$ | persistence .971207；NIC 比 1.805956 |  |
| EGARCH | $\hat\gamma=-.127804$ | NIC 比 1.667319 |  |
| 事前 ARCH-LM(4) | 398.3506 | — |  |
| GJR 标准化残差 ARCH-LM(4) $p$ | 0.733322 | — | 通过 |

**核心指标。** `pre_arch_lm` = **398.350584**；`gjr_gamma` = **0.224267**；`gjr_persistence` = **0.971207**；`gjr_nic_ratio` = **1.805956**；`egarch_gamma` = **−0.127804**；`egarch_nic_ratio` = **1.667319**；`post_arch_lm_p` = **0.733322**。

**符号核验。** 同一序列的负收益波动放大，GJR 估 $\hat\gamma>0$（.224），EGARCH 估 $\hat\gamma<0$（−.128），符合 Q095 的约定：GJR 的 $\gamma$ 乘 $u^2\mathbf1[u<0]$，坏消息需要正；EGARCH 的 $\gamma$ 乘 $z$，坏消息（$z<0$）需要负 $\gamma$ 才能提高 $\ln\sigma^2$。两模型的 NIC 比（坏/好）都 >1：GJR 1.806、EGARCH 1.667，均显示杠杆效应，数值差异来自函数形式与拟合。GJR 持续性 .971，接近 1，波动冲击持久；EGARCH 的 $\beta=.961$、$\alpha=.283$、$\gamma=-.128$。 

**事后诊断。** GJR 标准化残差 $\hat z_t=\hat u_t/\hat\sigma_t$ 的 ARCH-LM(4) $p=.733$，不拒绝“无剩余 ARCH”，说明 GJR 已吸收主要波动聚集；但这不等于模型完全正确：仍需检查标准化残差的均值/方差、偏度/峰度、Ljung–Box、符号偏误、参数稳定性、新闻冲击曲线与 VaR 回测。正态 QML 在厚尾下标准误需 Bollerslev–Wooldridge 修正；GJR/EGARCH 的 QML 估计一致但效率/推断需稳健。 
**结论。** 原始 ARCH-LM 398 拒绝；GJR $\gamma=.224>0$、EGARCH $\gamma=-.128<0$，符号相反但都表示坏消息放大波动；NIC 比 1.806/1.667。GJR 残差 ARCH-LM p=.733，模型在二阶矩上充分。
''',{k:m[k] for k in ['pre_arch_lm','gjr_gamma','gjr_persistence','gjr_nic_ratio','egarch_gamma','egarch_nic_ratio','post_arch_lm_p']},['read_file','python'])

add('Q097', r'''
### Q097 厚尾 Student-$t$ GARCH、99% VaR 与 QML 稳健标准误

900 天厚尾收益。正态 GARCH(1,1) 与标准化 Student-$t$ GARCH(1,1)。

| 指标 | 数值 |
|---|---:|
| 正态 QML $\hat\alpha$ | 0.104476 |
| Bollerslev–Wooldridge QML SE | 0.034741 |
| Student-$t$ 自由度 $\hat\nu$ | 5.250060 |
| 末期 Student-$t$ 99% VaR 幅度 | 2.511152 |
| 同波动率正态 99% VaR 幅度 | 2.250657 |
| 正态 GARCH 99% 实际穿透率 | 1.111111% |
| Student-$t$ GARCH 99% 穿透率 | 1.000000% |

**核心指标。** `qml_alpha` = **0.104476**；`qml_alpha_se` = **0.034741**；`student_df_nu` = **5.250060**；`t_garch_var99_abs` = **2.511152**；`normal_bench_var99_abs` = **2.250657**；`normal_garch99_breach_pct` = **1.111111**；`t_garch99_breach_pct` = **1.000000**。

**QML 标准误。** 真实新息厚尾非正态时，高斯 QML 的得分/信息矩阵不成立；普通逆海森标准误（假设正态）低估方差。Bollerslev–Wooldridge (1992) 三明治用 $\hat A^{-1}\hat B\hat A^{-1}$，其中 $\hat B$ 是得分外积，允许厚尾/条件异方差；本例 $\hat\alpha=.1045$、稳健 SE .0347。 
**VaR 与穿透。** Student-$t$ 自由度 5.25，标准化 99% 分位数约 2.5956（$3.36493\times\sqrt{3/5}$ 对 ν=5；ν=5.25 略小），末期 99% VaR 幅度 2.511；同波动率正态 2.3263 给出 2.251，低估约 10.4%。全样本正态 GARCH 99% 穿透率 1.111%（10/900？），超过 1%；Student-$t$ 穿透率 1.000%，接近名义。即使 GARCH 时变波动率正确，正态分位数仍无法覆盖极端尾部：厚尾下 $q_{0.99}$ 更大，必须用 t/偏 t/EVT 分布。 
**结论。** $\hat\alpha=.1045$（QML SE .0347）；t 自由度 5.25；t VaR 2.511 vs 正态 2.251；正态 99% 穿透 1.11% 超出目标，t 1.00%。厚尾必须用 t 分位数与 QML 稳健推断。
''',{k:m[k] for k in ['qml_alpha','qml_alpha_se','student_df_nu','t_garch_var99_abs','normal_bench_var99_abs','normal_garch99_breach_pct','t_garch99_breach_pct']},['read_file','python'])

add('Q098', r'''
### Q098 标准化 Student-$t$ 缩放陷阱与 QML 方差膨胀

**1. 未缩放 $T_5$。** 原始 $T_\nu$ 方差为 $\nu/(\nu-2)$；$\nu=5$ 时 $=5/3=1.6667$。若直接 $u_t=\sigma_t T_{5,t}$，则 $u_t$ 的条件方差是 $1.667\sigma_t^2$，$\sigma_t$ 不再是条件标准差；99% VaR 会用 $\sigma_t\times3.36493$，相对标准化分位数被高估 $\sqrt{5/3}=1.291$，即大幅高估风险/错误标定波动。标准化新息 $z_t=s_\nu T_{5,t}$，$s_5=\sqrt{(\nu-2)/\nu}=\sqrt{3/5}=0.7745967$，使 $Var(z)=1$。 
**核心指标。** `raw_t5_var` = **1.6667**；`std_t5_scale` = **0.774597**。

**2. 标准化分位数与 VaR 上浮。** 标准化 $t(5)$ 的 99% 分位数
$$q^{std}_{.99}=3.364930\times\sqrt{3/5}=2.606464.$$
与正态 $z_{.99}=2.326348$ 比，相同真实 $\sigma$ 下 VaR 上浮
$$\frac{2.606464}{2.326348}-1=12.0410\%.$$
**核心指标。** `std_t5_q99` = **2.606464**；`var99_uplift_over_norm_pct` = **12.041000**。

**3. QML 方差膨胀。** 标准化 $t(5)$ 峰度
$$\kappa_z=3+\frac{6}{\nu-4}=3+\frac{6}{1}=9.0000.$$
高斯 QML 下方差方程得分贡献 $\propto(z_t^2-1)$，正态时 $Var(z^2-1)=2$；真实为 $t(5)$ 时 $Var(z^2-1)=\kappa_z-1=8$。故 QML 渐近方差相对朴素逆海森放大
$$\frac{\kappa_z-1}{2}=\frac{8}{2}=4.0000,$$
标准误放大 $\sqrt4=2.0000$。若仍用正态逆海森标准误，SE 被低估 2 倍、$t$ 虚高 2 倍。$\nu\le4$ 时四阶矩 $E[z^4]$ 无限（$\kappa$ 不存在），QML 渐近正态/方差公式失效；$\nu>4$ 才可用有限峰度修正；$\nu\le4$ 需更稳健/重尾推断或不同估计。 
**核心指标。** `kurtosis_t5` = **9.0000**；`qml_var_inflation` = **4.0000**；`qml_se_inflation` = **2.0000**。

**结论。** $T_5$ 原始方差 5/3，必须乘 .7746 才能单位方差；标准化 99% 分位 2.6065，比正态高 12.04%；t(5) 峰度 9，QML 方差膨胀 4 倍、SE 2 倍。忘记缩放会系统性误标定 VaR；忘记 QML 修正会把 SE 低估一半。
''',{'raw_t5_var':1.6666666667,'std_t5_scale':0.7745966692,'std_t5_q99':2.6064635702,'var99_uplift_over_norm_pct':12.0410003246,'kurtosis_t5':9.0,'qml_var_inflation':4.0,'qml_se_inflation':2.0},['reasoning'])

add('Q099', r'''
### Q099 两步 DCC-GARCH 与 60/40 组合 VaR 回测

数据 500 天：前 360 平静、后 140 危机；股债权重 0.6/0.4。

| 指标 | 数值 |
|---|---:|
| 平静期样本相关 | 0.183971 |
| 危机期样本相关 | 0.831439 |
| DCC $a$ | 0.056551 |
| DCC $b$ | 0.933449 |
| DCC 95% VaR 穿透率 | 6.4000% |
| Kupiec POF $p$ | 0.167775 |
| 静态无条件 99% VaR 穿透率 | 3.0000% |

**核心指标。** `calm_sample_corr` = **0.183971**；`crisis_sample_corr` = **0.831439**；`dcc_a` = **0.056551**；`dcc_b` = **0.933449**；`dcc95_breach_pct` = **6.400000**；`dcc95_kupiec_p` = **0.167775**；`static99_breach_pct` = **3.000000**。

**相关性跃升。** 平静期股债相关仅 0.184，股债组合分散化良好；危机期升至 0.831，股票与债券同跌，传统 60/40 分散化几乎失效。危机时相关性上升是 DCC 模型的核心动机；若仍用静态相关/静态 VaR，会严重低估组合风险。

**DCC 估计。** 两步法：先对每个资产拟合 GARCH(1,1)，得到标准化残差 $z_t$；再估计
$$Q_t=(1-a-b)\bar Q+a z_{t-1}z_{t-1}'+bQ_{t-1},\qquad R_t=\operatorname{diag}(Q_t)^{-1/2}Q_t\operatorname{diag}(Q_t)^{-1/2}.$$
得 $a=.0566,b=.9334$，$a+b=.9900$，相关过程高度持续。第一步 GARCH 捕捉时变波动，第二步 DCC 捕捉时变相关；条件协方差 $H_t=D_tR_tD_t$，组合方差 $w'H_tw$。DCC 95% VaR 实际穿透 6.4%（32/500），高于 5%，但 Kupiec p=.168，不能拒绝（样本/穿透数下检验功效有限）；静态无条件 99% VaR 穿透 3.0%（15/500），远高于 1%，严重低估尾部风险。 
**注意。** 穿透率高于 5% 不代表模型一定失败，需结合 Kupiec/Christoffersen、动态相关是否及时上升、参数 $a+b$ 是否接近 1、VaR 是否用 t/EVT 分布；静态 99% 的 3% 穿透说明无条件 VaR 完全无法覆盖危机期。DCC 的优势是 $R_t$ 由 Q_t 归一化而来，自动对角为 1、正定（若 Q_t 正定），避免了 VECH 的维数灾难与正定性问题；两步估计计算可行、可扩展到高维，但第一步 GARCH 误设会影响 DCC，且 DCC 仍依赖相关过程 $a+b<1$。 
**结论。** 平静/危机相关 .184→.831，DCC $a=.0566,b=.9334$；95% DCC VaR 穿透 6.4%、Kupiec p=.168；静态 99% 穿透 3.0%，危机下严重失效。
''',{k:m[k] for k in ['calm_sample_corr','crisis_sample_corr','dcc_a','dcc_b','dcc95_breach_pct','dcc95_kupiec_p','static99_breach_pct']},['read_file','python'])

add('Q100', r'''
### Q100 Kupiec POF、Basel 三色区与 Christoffersen 独立性

**1. Kupiec POF。** $T=250$、$p=.01$、$x=8$，实际穿透率
$$\hat\pi=8/250=0.0320.$$
Kupiec (1995) 无条件覆盖似然比
$$LR_{POF}=-2\ln\frac{(1-p)^{T-x}p^x}{(1-\hat\pi)^{T-x}\hat\pi^x}
=-2\left[(242)\ln\frac{.99}{.968}+8\ln\frac{.01}{.032}\right]
=7.733551,$$
$\chi^2(1)$ 下 $p=0.005420$，拒绝“真实穿透率=1%”。按巴塞尔 250 日 99% VaR 三色区：0–4 次绿区、5–9 次黄区、≥10 次红区。8 次落在**黄区**（不是红区），但统计上已拒绝 1% 覆盖；监管上会要求解释/加强模型，尚未触发红区资本惩罚。 
**核心指标。** `emp_breach_rate` = **0.032000**；`kupiec_lr_pof` = **7.733551**；`kupiec_p_val` = **0.005420**。

**2. Christoffersen 独立性。** 200 对相邻转移：$n_{00}=188,n_{01}=2,n_{10}=2,n_{11}=8$。穿透后次日继续穿透条件概率
$$\hat\pi_{11}=\frac{n_{11}}{n_{10}+n_{11}}=\frac{8}{10}=0.8000,$$
而 $\hat\pi_{01}=2/190=.0105$，转移概率差异极大，穿透高度聚集。一阶马尔可夫似然为
$$\ell_{Markov}=n_{00}\ln(1-\hat\pi_{01})+n_{01}\ln\hat\pi_{01}
+n_{10}\ln(1-\hat\pi_{11})+n_{11}\ln\hat\pi_{11},$$
独立伯努利似然为 $\ell_{ind}=(n_{00}+n_{10})\ln(1-\hat\pi)+(n_{01}+n_{11})\ln\hat\pi$，$\hat\pi=10/200=.05$。则
$$LR_{ind}=2(\ell_{Markov}-\ell_{ind})=47.203668,$$
$\chi^2(1)$ 下 $p\ll0.001$，强烈拒绝独立性。 
**核心指标。** `cond_prob_pi11` = **0.8000**；`christoffersen_lr_ind` = **47.203668**。

**为什么 Kupiec 会放过。** 该静态模型总穿透率恰好 5%、$LR_{POF}=0$，无条件覆盖完美；但 10 次穿透中 8 次集中在同一暴跌周、连续发生。Kupiec 只检验“平均次数”，不检验“是否聚集”；独立模型会把连续穿透概率低估为 $p^2=.0025$，而实际 $\pi_{11}=.8$。一旦爆发危机，静态 VaR 连续被击穿，机构会连续爆仓/追加保证金；动态 GARCH 通过提高危机期波动率，使 VaR 及时上升，可减轻聚集。Christoffersen 独立性检验正是补 Kupiec 的盲区；完整回测应同时报告 POF、独立性、条件覆盖（Christoffersen CC）、动态分位数与 Basel 三色区。 
**结论。** 8 次穿透在 Basel 黄区，Kupiec LR 7.73（p=.0054）拒绝 1%；但真正致命的是聚集：$\pi_{11}=.8$、独立性 LR 47.20，远超 Kupiec。VaR 回测必须同时检验无条件覆盖与独立性/条件覆盖，否则会放过“平均正确、危机连续失效”的静态模型。
''',{'emp_breach_rate':0.032,'kupiec_lr_pof':7.7335507245,'kupiec_p_val':0.0054204052,'cond_prob_pi11':0.8,'christoffersen_lr_ind':47.2036681929},['reasoning'])

json.dump(A,open('_ans_10.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
print('wrote',len(A),[x['id'] for x in A])
