# 《金融计量学》100 题高阶基准全集（Q001–Q100） — 纯净闭卷测试卷（供外部对照 Harness 实跑专用）

> **闭卷零泄露声明**：本考卷专为团队成员在外部标准 Harness（如 **B1: Trae + DeepSeek API**、**B2: WorkBuddy + GLM / Codex**）上开展公平盲测而生成，**已彻底剥离一切标准答案、数值真值与关键词评分锚点**。
> - **总题量**：**100 题**（理论推导与识别排雷题 **45 题** + 真实 CSV 实证建模题 **55 题**）
> - **配套数据集目录**：实证题所需 CSV 文件统一位于配套 `datasets/` 目录（或仓库内 `studio/eval/fe100/datasets/`）
> - **答卷回填与一键评分**：请按 `external-harness-answer-template.json` 格式保存外部 Harness 输出，随后执行：
>   `node studio/eval/fe100/build-abc-submissions.mjs --import-external=studio/eval/fe100/external-b1-workbuddy-glm.json --import-external=studio/eval/fe100/external-b2-deepseek.json`

---

## Q001 · 因果识别审稿、处理分配聚类层级与高维固定效应共线吸收

- **所属章节**：Chap 1 导论与因果识别设计 | **题型**：`理论推导与识别排雷题`

【金融计量学审稿诊断题 · Chap 1】某实证论文研究地方最低工资标准上调对制造业企业工业机器人渗透率的影响，设定如下双向固定效应模型：
$$\text{Robot}_{f,t} = \beta_0 + \beta_1 \ln(\text{Miniwage}_{c,t}) + \gamma' X_{f,t} + \delta_f + \sigma_t + \varepsilon_{c,f,t}$$
其中 $f$ 表示企业，$c$ 表示企业所在地级市，$t$ 表示年份（2012–2022），作者将 2017 年统一设为全国单一政策冲击时点，并仅在企业层面（firm level $f$）聚类标准误。请以《经济研究》与 *AER* 审稿人标准回答以下四个问题：
1. 为什么该研究仅在企业层面 $f$ 聚类标准误存在严重推断缺陷？正确的聚类层级应当是什么，计量依据何在？
2. 若审稿人要求进一步加入「城市×年份」交互固定效应 $\eta_{c,t}$ 以控制所有地级市时变宏观冲击，请从代数上证明核心参数 $\beta_1$ 会发生什么，并设计既能控制地区/行业时变混淆又能保留 $\beta_1$ 识别的可行高维固定效应（HDFE）设定。
3. 当各城市最低工资在不同年份交错调整时，强行采用 2017 年单一政策截断点会引发什么识别偏误？若自动化繁荣地区本身倾向于上调最低工资，该反向因果会使 $\hat{\beta}_1$ 向哪个方向偏误？
4. 按照第一章实证研究提案规范，设计完整的四步稳健性与因果证伪方案（事前平行趋势检验、随机安慰剂检验、遗漏变量敏感性检验及满足排他性约束的工具变量构造思路）。

---

## Q002 · 顶刊三大因果识别设计对比（本命年周期、RDD 断点回归与田野随机激励实验）

- **所属章节**：Chap 1 导论与因果识别设计 | **题型**：`理论推导与识别排雷题`

【因果识别范式对比题 · Chap 1】结合第一章精讲的三篇顶级期刊代表作，系统剖析各自的识别核心、混淆陷阱与必做证伪检验：
1. Fisman et al. (2023 *Management Science*) 利用董事长「本命年」$\text{ZodiacYear}_{i,t} = \mathbf{1}[(\text{Year}_t - \text{BirthYear}_i) \bmod 12 = 0]$ 识别文化迷信对企业风险承担（研发/并购）的影响。证明为何模型若遗漏董事长年龄的非线性项（$\text{Age}, \text{Age}^2$）及企业/年份固定效应会导致严重混淆偏误？请设计两项高区分度的安慰剂证伪检验。
2. *REStat* (2024) 利用高校课程考试「50% 及格率」政策门槛采用断点回归（RDD）识别助学贷款资格对学业与就业的影响。说明为何直接全局比较及格率 $>50\%$ 与 $<50\%$ 的样本完全无效？写出截断点 $c=0.50$ 处的局部连续性识别假设，并指出两项强制性 RDD 有效性诊断检验。
3. Chen & Yang (2019 *AER*) 在媒体信息获取田野实验中，发现仅免费提供翻墙浏览工具时受访者实际使用率（依从率）极低，因此引入随机货币阅读激励（Encouragement Design）。请用工具变量与潜在结果框架证明随机激励如何识别依从者的局部平均处理效应（LATE = ITT / First-Stage），并指出所需的排他性与单调性假设。

---

## Q003 · 多阈值双侧缩尾（0.5%/1%/2%/5%）敏感性与二元虚拟变量免缩尾规则

- **所属章节**：Chap 2 金融数据清洗、缩尾与统计推断 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q003_winsor_exec.csv` (`datasets/Q003_winsor_exec.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`ret_mean_raw`（未缩尾收益率均值）、`ret_sd_raw`（未缩尾收益率标准差）、`ret_mean_w005`（0.5%缩尾收益率均值）、`ret_mean_w01`（1%缩尾收益率均值）、`ret_sd_w01`（1%缩尾收益率标准差）、`ret_mean_w02`（2%缩尾收益率均值）、`ret_mean_w05`（5%缩尾收益率均值）、`female_mean_w05`（5%缩尾设定下Female正确均值）

【统计基础与异常值处理实证题 · Chap 2】请读取数据集 `studio/eval/fe100/datasets/Q003_winsor_exec.csv`（共 240 家上市公司截面记录，字段包括：`stkcd` 证券代码、`ret` 年度股票收益率、`SharEnd` 高管年末持股数、`Female` 女性 CEO 虚拟变量 0/1、`IsDuality` 两职合一虚拟变量 0/1）。请完成以下计算与方法论诊断：
1. 对连续变量 `ret` 与 `SharEnd` 分别执行未缩尾（0%）以及双侧 0.5%、1%、2%、5% 四个分位阈值的缩尾处理（采用线性插值分位数），并严格保护 0/1 二元虚拟变量 `Female` 与 `IsDuality` 不被缩尾。
2. 明确报告以下核心数值指标（括号内为标准键名 key）：未缩尾收益率均值（`ret_mean_raw`）与标准差（`ret_sd_raw`）、0.5% 缩尾收益率均值（`ret_mean_w005`）、1% 缩尾收益率均值（`ret_mean_w01`）与标准差（`ret_sd_w01`）、2% 缩尾收益率均值（`ret_mean_w02`）、5% 缩尾收益率均值（`ret_mean_w05`），以及在 5% 缩尾设定下 `Female` 的正确样本均值（`female_mean_w05`）。
3. 结合样本中女性 CEO 占比不足 5%（仅 3.75%）的事实，证明若错误地对二元虚拟变量 `Female` 一并执行双侧 5% 缩尾会发生什么灾难性后果，并说明缩尾（Winsorization）与截尾（Trimming/Truncation）在样本量变化上的本质区别。

---

## Q004 · 小样本 Student-t (Gosset 1908) vs 异方差 Welch t 检验反保守偏误

- **所属章节**：Chap 2 金融数据清洗、缩尾与统计推断 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q004_small_sample_ttest.csv` (`datasets/Q004_small_sample_ttest.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`mean_diff`（组间均值差(PhD=1减PhD=0)）、`var_ratio_f`（方差齐性检验F统计量）、`t_pooled`（等方差合并Student-t统计量）、`p_pooled`（等方差合并t双侧p值）、`t_welch`（异方差Welch-t统计量）、`df_welch`（Welch-Satterthwaite自由度）、`p_welch`（异方差Welch-t双侧p值）

【小样本双组均值检验陷阱实证题 · Chap 2】请读取数据集 `studio/eval/fe100/datasets/Q004_small_sample_ttest.csv`（共 180 家高科技上市公司，字段包括：`stkcd` 证券代码、`PhD_CEO` 董事长是否拥有博士学位 1/0、`alpha_ret` 年度风险调整超额收益率）。请检验原假设 $H_0: \mu_{\text{PhD}=1} = \mu_{\text{PhD}=0}$：
1. 分别采用「等方差合并方差 Student-t 检验」（自由度 $df = n_1 + n_0 - 2$）与「异方差 Welch-Satterthwaite t 检验」（使用精确 Student-t 分布尾概率，严禁用标准正态临界值 1.96 近似）进行双侧检验，并执行方差齐性 $F$ 检验。
2. 明确报告以下核心数值指标（括号内为标准键名 key）：博士组与非博士组均值差（`mean_diff` = $\bar{X}_1 - \bar{X}_0$）、方差比 $F$ 统计量（`var_ratio_f`）、等方差合并 $t$ 统计量（`t_pooled`）及其双侧 $p$ 值（`p_pooled`）、异方差 Welch $t$ 统计量（`t_welch`）、精确 Welch-Satterthwaite 自由度（`df_welch`）及其双侧 $p$ 值（`p_welch`）。
3. 解释为何在同一份数据上，等方差合并 $t$ 检验给出了 1% 水平高度显著的假象，而异方差 Welch $t$ 检验在 10% 水平下均不显著？阐明 Gosset (1908) 在小样本（$n < 30$）下必须采用精确 $t$ 分布而非正态近似的核心统计原理。

---

## Q005 · 大数定律与中心极限定理矩条件边界、非负右偏缩尾偏误与异方差合并方差极限

- **所属章节**：Chap 2 金融数据清洗、缩尾与统计推断 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`pareto_mean`（Pareto(α=1.5,xm=2)理论均值）、`limit_var_ratio`（合并方差与真实方差极限比）、`limit_t_inflation`（等方差t统计量渐近膨胀倍数）

【统计基础理论推导与解析计算题 · Chap 2】严格证明以下三个金融计量统计基础命题，并给出精确解析数值：
1. 写出辛钦大数定律（LLN）与林德伯格-莱维中心极限定理（Lindeberg-Lévy CLT）的精确矩存在条件。设上市公司高管股权市值 $X$ 服从尾部指数 $\alpha = 1.5$、下界 $x_m = 2.0$（亿元）的帕累托（Pareto）分布，密度函数为 $f(x) = \alpha x_m^{\alpha} x^{-(\alpha+1)}$（$x \ge x_m$）。通过反常积分严格判定：（a）一阶矩 $E[X]$ 是否有限并求出其精确理论均值（键名 `pareto_mean`），说明 LLN 是否成立；（b）二阶矩 $E[X^2]$ 与方差 $\text{Var}(X)$ 是否有限，经典 $\sqrt{n}(\bar{X}-\mu)$ 正态 CLT 是否成立？
2. 设非负右偏变量 $Y \ge 0$ 在零点有超过 5% 的观测堆积（即第 1 百分位数 $q_{0.01} = 0$，第 99 百分位数 $q_{0.99} > 0$ 且无界右尾满足 $\Pr(Y > q_{0.99}) = 0.01$）。严格证明双侧对称 1%/99% 缩尾后的总体期望必满足严格负向偏误 $E[Y^{\text{win}}] < E[Y]$。
3. 设两独立样本满足小样本组 $n_1$ 固定、方差 $\sigma_1^2$，大样本组 $n_2 \to \infty$、方差 $\sigma_2^2$。证明等方差合并方差估计量与真实均值差方差之比依概率收敛于 $\sigma_2^2 / \sigma_1^2$；并代入 $\sigma_1 = 0.30, \sigma_2 = 0.10$ 计算极限方差比（键名 `limit_var_ratio`）与等方差 $t$ 统计量的渐近膨胀倍数（键名 `limit_t_inflation`）。

---

## Q006 · 多样本(K=3东中西区域)单因素 ANOVA F 检验与非参数 Kruskal-Wallis 秩检验对照

- **所属章节**：Chap 2 金融数据清洗、缩尾与统计推断 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q006_multigroup_region.csv` (`datasets/Q006_multigroup_region.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`roa_onesample_t`（ROA对0.040的单样本t统计量）、`roa_region_spread`（ROA东中西部组均值极差）、`roa_anova_f`（ROA单因素ANOVA F统计量）、`roa_kw_h`（ROA的Kruskal-Wallis H统计量）、`rd_jb_stat`（研发强度Jarque-Bera正态检验统计量）、`rd_anova_f`（研发强度ANOVA F统计量）、`rd_anova_p`（研发强度ANOVA p值）、`rd_kw_h`（研发强度Kruskal-Wallis H统计量）

【多样本并列统计与参数/非参数检验实证题 · Chap 2 & 提纲 1-3】请读取数据集 `studio/eval/fe100/datasets/Q006_multigroup_region.csv`（共 210 家制造业上市公司，按 `region` 划分为 `East` 东部 90 家、`Central` 中部 65 家、`West` 西部 55 家三组，数值字段为总资产净利率 `roa` 与研发强度 `rd_ratio`）。请完成以下多样本统计检验与方法论对比：
1. 对全样本 `roa` 执行基准均值为 $\mu_0 = 0.040$ 的单样本 Student-$t$ 检验，并对全样本 `rd_ratio` 执行 Jarque-Bera 正态性检验。
2. 按 `region`（$K = 3$）分组，同时计算 `roa` 与 `rd_ratio` 的三区域组间极差（Max-Min Spread）、单因素方差分析 ANOVA $F$ 统计量（自由度 $df_1 = 2, df_2 = 207$）及非参数 Kruskal-Wallis $H$ 秩和检验统计量。
3. 明确报告以下核心数值指标（括号内为标准键名 key）：全样本 `roa` 对 $\mu_0=0.040$ 的单样本 $t$ 值（`roa_onesample_t`）、`roa` 区域均值极差（`roa_region_spread`）、`roa` 的 ANOVA $F$ 值（`roa_anova_f`）与 Kruskal-Wallis $H$ 值（`roa_kw_h`）、全样本 `rd_ratio` 的 Jarque-Bera 统计量（`rd_jb_stat`）、`rd_ratio` 的 ANOVA $F$ 值（`rd_anova_f`）及其 $p$ 值（`rd_anova_p`）、以及 `rd_ratio` 的 Kruskal-Wallis $H$ 值（`rd_kw_h`）。
4. 解释为何在 `rd_ratio` 上单因素参数 ANOVA $F$ 检验未能检出区域差异（$p > 0.05$），而非参数 Kruskal-Wallis 秩检验却在 0.1% 水平上高度显著？

---

## Q007 · 多样本(K≥3)多重两两 t 检验第一类错误膨胀定理、ANOVA 正交分解与 Kruskal-Wallis 渐近效率

- **所属章节**：Chap 2 金融数据清洗、缩尾与统计推断 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`num_pairs`（K=5两两比较总次数）、`fwer_k5`（K=5独立两两检验家族第一类错误率）、`bonferroni_alpha`（Bonferroni修正单次显著性水平）、`kw_are_normal`（正态分布下KW相对ANOVA的渐近相对效率）

【多样本比较统计理论推导题 · Chap 2 & 提纲 1-3】在实证金融分组描述统计（如按产权性质分为央企、地方国企、民营、外资、集体 $K=5$ 类，或按行业/五分位组对比）中，研究者常犯「不做联合检验而直接做全部两两 $t$ 检验挑选显著组对」的错误。请完成以下严格证明与解析计算：
1. 设共有 $K$ 个独立总体且全局原假设 $H_0: \mu_1 = \mu_2 = \dots = \mu_K$ 为真。若对全部 $M = \binom{K}{2}$ 个组对在名义水平 $\alpha = 0.05$ 下执行独立两两检验，写出家族第一类错误率（Family-Wise Error Rate, FWER，即至少出现一次假阳性的概率）公式，并精确计算 $K = 5, \alpha = 0.05$ 时的比较次数（键名 `num_pairs`）、独立检验近似 FWER（键名 `fwer_k5`）以及控制 FWER $\le 0.05$ 所需的 Bonferroni 单次修正临界显著性水平（键名 `bonferroni_alpha`）。
2. 严格证明单因素方差分析（One-Way ANOVA）的总离差平方和正交分解恒等式 $SST = SSB + SSW$，写出在正态同方差 $H_0$ 下 $F = \frac{SSB/(K-1)}{SSW/(N-K)}$ 的精确抽样分布及自由度。
3. 对比非参数 Kruskal-Wallis $H$ 检验与参数 ANOVA $F$ 检验：写出 $H$ 统计量的渐近分布，给出在严格正态总体下 Kruskal-Wallis 相对于 ANOVA $F$ 的 Pitman 渐近相对效率 $ARE = 3/\pi$ 的精确数值（键名 `kw_are_normal`），并说明为何在金融财务重尾偏态数据中 $ARE$ 反而常常远大于 1。

---

## Q008 · 对照文献基准排查百分数vs小数100倍错位、未取对数规模与 Lev>1 ST资不抵债异常值

- **所属章节**：Chap 2 金融数据清洗、缩尾与统计推断 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q008_sanity_benchmark.csv` (`datasets/Q008_sanity_benchmark.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`raw_roa_mean`（原始未清洗ROA均值(百分数口径)）、`raw_lev_max`（原始资产负债率最大值）、`lev_gt1_count`（原始样本Lev>1企业家数）、`clean_n`（剔除ST后有效样本量）、`clean_roa_mean`（清洗后小数口径ROA均值）、`clean_lev_mean`（清洗后资产负债率均值）、`clean_lev_max`（清洗后资产负债率最大值）、`clean_lnsize_mean`（清洗后ln(size)均值）

【描述统计量级排雷与文献基准体检实证题 · Chap 2 & 提纲 1-3】请读取数据集 `studio/eval/fe100/datasets/Q008_sanity_benchmark.csv`（共 220 家 A 股上市公司原始导出表，字段包括：`stkcd` 证券代码、`is_st` 是否 ST/*ST 特殊处理标记 1/0、`roa` 总资产净利率、`lev` 资产负债率、`size` 企业总资产规模）。已知《经济研究》A 股非金融上市公司常规基准为：`roa`（小数口径）均值约 $0.045$，`lev`（小数口径）均值约 $0.43$ 且正常持续经营企业满足 $0 < \text{lev} < 1$，`size`（总资产取自然对数）均值约 $22.2$。请完成以下排雷与修正计算：
1. 对原始表 `roa`、`lev`、`size` 进行描述性统计与文献基准对照体检，逐一指出三个变量各自存在的数据口径或样本清洗硬伤，并统计原始表中资不抵债（$\text{lev} > 1$）的企业家数。
2. 执行标准清洗流程：（a）剔除 `is_st == 1` 的特殊处理财务困境企业；（b）将百分数口径 `roa` 除以 100 统一转换为小数口径；（c）对原始金额 `size` 取自然对数 $\ln(\text{size})$。
3. 明确报告以下核心数值指标（括号内为标准键名 key）：原始未清洗 `roa` 均值（`raw_roa_mean`）、原始 `lev` 最大值（`raw_lev_max`）、原始样本中 $\text{lev} > 1$ 的企业家数（`lev_gt1_count`）、剔除 ST 后有效样本量（`clean_n`）、清洗后小数口径 `roa` 均值（`clean_roa_mean`）、清洗后 `lev` 均值（`clean_lev_mean`）与最大值（`clean_lev_max`）、以及清洗后对数规模 $\ln(\text{size})$ 均值（`clean_lnsize_mean`）。

---

## Q009 · 中国31省金融发展与创新描述统计地图解读：等权vs经济加权、变异系数与等距色阶塌缩

- **所属章节**：Chap 2 金融数据清洗、缩尾与统计推断 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q009_china_prov_map.csv` (`datasets/Q009_china_prov_map.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`patent_ew_mean`（31省每万人专利等权均值）、`patent_vw_mean`（31省每万人专利GDP加权均值）、`patent_cv`（31省每万人专利变异系数CV）、`east_west_difi_gap`（东部减西部数字普惠金融均值差）、`difi_anova_f`（四大板块数字普惠金融ANOVA F值）、`equal_bin_low2_count`（线性等距5档中落入最低两档的省份数）

【中国省域空间描述统计与地图可视化诊断题 · Chap 2 & 提纲 1-3】请读取数据集 `studio/eval/fe100/datasets/Q009_china_prov_map.csv`（中国大陆 31 个省级行政区截面聚合指标：`province` 省份名称、`macro_zone` 四大经济板块 `East/Central/West/Northeast`、`difi_index` 数字普惠金融指数、`patent_per10k` 每万人发明专利授权量、`gdp_weight` 省域 GDP 权重万亿元）。请完成空间统计核算与统计地图方法论诊断：
1. 计算全国 31 省 `patent_per10k` 的省级等权算术均值（`patent_ew_mean`）、以 `gdp_weight` 为权重的全国经济加权均值（`patent_vw_mean`）以及省级变异系数 $CV = s / \bar{x}$（`patent_cv`），解释为何经济加权均值显著高于省级等权均值。
2. 按 `macro_zone`（四大板块，$K=4$）分组，计算东部与西部 `difi_index` 的组均值之差（`east_west_difi_gap` = $\bar{X}_{\text{East}} - \bar{X}_{\text{West}}$）及四大板块 `difi_index` 的单因素 ANOVA $F$ 统计量（`difi_anova_f`）。
3. 若在绘制中国省级 `patent_per10k` 分级设色统计地图（Choropleth Map）时，机械采用「线性等距 5 档分箱」（区间宽度 $w = (\max - \min)/5$），请精确计算全国 31 个省份中有多少个省份会挤在最低两档 $[\min,\; \min + 2w]$ 内（键名 `equal_bin_low2_count`），并据此阐明右偏空间数据绘制统计地图时应改用分位数分箱（Quantile Binning）或自然间断点（Jenks Natural Breaks）的理由。

---

## Q010 · 世界区域与跨国金融描述统计地图解读：离岸注册地错位、PPP量纲、法系异质性与生态谬误

- **所属章节**：Chap 1 导论与因果识别设计 | **题型**：`理论推导与识别排雷题`

【跨国金融描述统计地图与样本选择审稿题 · Chap 1–2 & 提纲 1-3】某跨国公司金融研究基于全球上市公司数据库绘制「世界各国/地区上市公司研发投入强度、总市值/GDP 与投资者保护水平」的世界分级设色地图（World Choropleth Map），直接按公司法定注册地（Country of Incorporation）汇总并以期末市场汇率折算美元后采用线性等距色阶作图。请从顶刊实证数据审计视角剖析该世界统计地图与跨国面板描述统计中的四大方法论陷阱及修正准则：
1. 法定注册地（Incorporation）vs 实际主要运营地（Headquarters / Operations）错位陷阱（以开曼群岛、百慕大、英属维尔京群岛及中概股/跨国避税架构为例）。
2. 市场名义汇率 vs 购买力平价（PPP）转换及本币通胀平减在跨国水平量与比率指标中的不可比陷阱。
3. 跨国会计准则异质性（IFRS vs US GAAP 对研发支出资本化 vs 费用化的不同处理）与数据库小市值覆盖幸存者偏差对跨国均值比较的扭曲。
4. 空间地图解读中的「生态谬误（Ecological Fallacy）」与「可塑性面积单元问题（MAUP）」：为何国家加总地图上的正相关不能直接推断企业微观层面的因果或同号相关？

---

## Q011 · CSMAR 宽表自然语言检索核心会计科目（A001/B001/C001代码体系）与应计指标构造

- **所属章节**：Chap 2 金融数据清洗、缩尾与统计推断 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q011_csmar_wide41.csv` (`datasets/Q011_csmar_wide41.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`acct_identity_max_gap`（会计恒等式最大绝对误差）、`mean_roa`（ROA全样本均值）、`mean_lev`（资产负债率全样本均值）、`mean_turnover`（总资产周转率全样本均值）、`mean_ocf_ta`（经营现金流资产比全样本均值）、`mean_accruals`（总应计项目资产比全样本均值）

【CSMAR 宽表变量检索与财务比率构造实证题 · 提纲 1-2】请读取数据集 `studio/eval/fe100/datasets/Q011_csmar_wide41.csv`（共 150 家上市公司 2024 年合并年报宽表，含 41 个采用国泰安 CSMAR 标准字母数字编码的原始字段，无中文表头）。请利用 CSMAR 资产负债表（`A` 开头）、利润表（`B` 开头）与现金流量表（`C` 开头）编码规范完成以下任务：
1. 在 41 列宽表中精准检索并指认以下七个核心科目的精确字段代码：资产总计、负债合计、所有者权益合计、营业总收入、净利润、经营活动产生的现金流量净额、以及应收账款净额与固定资产净额，并核验会计恒等式「资产总计 = 负债合计 + 所有者权益合计」的最大绝对残差（键名 `acct_identity_max_gap`）。
2. 逐家公司构造五个标准实证财务指标并计算全样本算术均值（括号内为标准键名 key）：
   - 总资产净利润率 $\text{ROA} = \text{净利润} / \text{资产总计}$（均值键名 `mean_roa`）；
   - 资产负债率 $\text{Lev} = \text{负债合计} / \text{资产总计}$（均值键名 `mean_lev`）；
   - 总资产周转率 $\text{Turnover} = \text{营业总收入} / \text{资产总计}$（均值键名 `mean_turnover`）；
   - 经营现金流资产比 $\text{OCF\_TA} = \text{经营现金流净额} / \text{资产总计}$（均值键名 `mean_ocf_ta`）；
   - 总应计项目资产比 $\text{Accruals} = (\text{净利润} - \text{经营现金流净额}) / \text{资产总计}$（均值键名 `mean_accruals`）。
3. 说明 CSMAR 编码体系中 `B001100000`（营业总收入）与 `B001201000`（营业成本）、`C001000000`（经营现金流净额）与 `C002006000`（购建固定资产无形资产支付的现金 CapEx）的区分要点，解释为何实证公司金融中总应计项目均值通常为负值。

---

## Q012 · CSMAR 财务报表 Typrep=='A' 合并报表与 Accper 年报('12-31')双重排雷

- **所属章节**：Chap 2 金融数据清洗、缩尾与统计推断 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q012_csmar_typrep_accper.csv` (`datasets/Q012_csmar_typrep_accper.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`raw_n`（排雷前原始总行数）、`dropped_parent_b`（剔除母公司报表(Typrep=B)行数）、`dropped_interim_a`（剔除合并中报季报行数）、`clean_n`（合并年报干净样本量）、`raw_turnover_mean`（排雷前混算总资产周转率均值）、`clean_turnover_mean`（排雷后合并年报总资产周转率均值）、`raw_lev_mean`（排雷前混算资产负债率均值）、`clean_lev_mean`（排雷后合并年报资产负债率均值）

【CSMAR 财务报表重码排雷与流量折算偏误实证题 · 提纲 1-2】请读取数据集 `studio/eval/fe100/datasets/Q012_csmar_typrep_accper.csv`（某初学者从国泰安 CSMAR 直接全选导出的 2023–2024 年企业财务表，字段含：`Stkcd` 证券代码、`Accper` 会计期间、`Typrep` 报表类型、`A001000000` 资产总计、`A002000000` 负债合计、`B001100000` 营业总收入）。请完成以下数据排雷与偏差量化：
1. 检查原始表的总行数（`raw_n`），统计其中因混入母公司报表（`Typrep == 'B'`）需剔除的行数（`dropped_parent_b`）以及在合并报表（`Typrep == 'A'`）中因属于半年报/三季报（非 `12-31` 结尾）需剔除的行数（`dropped_interim_a`），确认严格保留「合并年报（`Typrep == 'A'` 且 `Accper` 以 `12-31` 结尾）」后的干净企业-年面板观测数（`clean_n`）且验证主键 `(Stkcd, Year)` 是否唯一。
2. 对比排雷前（全表混算）与排雷后（仅合并年报）两个核心比率的算术均值：总资产周转率 $\text{Turnover} = \text{B001100000} / \text{A001000000}$（排雷前键名 `raw_turnover_mean`、排雷后键名 `clean_turnover_mean`）以及资产负债率 $\text{Lev} = \text{A002000000} / \text{A001000000}$（排雷前键名 `raw_lev_mean`、排雷后键名 `clean_lev_mean`）。
3. 从集团控股架构与利润表流量期初累计制度两方面，阐明未过滤 `Typrep == 'B'` 与非 `12-31` 期间为何会同时导致「同一年份同一公司重复入样（伪造自由度）」与「资产周转率/杠杆率严重向下低估」。

---

## Q013 · 异构股票代码 stock6 归一化、重复披露去重与企业-城市跨粒度(1:1 + m:1)分步合并

- **所属章节**：Chap 2 金融数据清洗、缩尾与统计推断 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q013_firm_fin.csv` (`datasets/Q013_firm_fin.csv`)、`Q013_gov_info.csv` (`datasets/Q013_gov_info.csv`)、`Q013_city_macro.csv` (`datasets/Q013_city_macro.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`naive_exact_matched`（未归一化直接字符串匹配行数）、`step1_firm_matched`（stock6归一化去重后1:1内连接行数）、`final_panel_n`（跨粒度m:1合并城市表后有效样本量）、`beta_indep_ratio`（最终面板OLS独董比例系数）、`se_indep_ratio`（最终面板OLS独董比例HC1标准误）

【多源异构金融表清洗与跨粒度合并实证题 · 提纲 1-2】请读取三张异构数据表：
- 主表 T1 `studio/eval/fe100/datasets/Q013_firm_fin.csv`（160 行企业-年财务数据：`raw_code` 含前导零丢失整数、`.SZ/.SH` 后缀与 `SH/SZ` 前缀混排的股票代码，`year`，`city`，`roa`，`ln_assets`）；
- 治理表 T2 `studio/eval/fe100/datasets/Q013_gov_info.csv`（162 行董事会治理表：`sec_id` 异构证券代码，`fiscal_year`，`indep_ratio` 独董比例，`version` 披露版本，其中部分企业 2024 年含更正前旧记录排在前、最新记录 `latest` 排在后）；
- 城市宏观表 T3 `studio/eval/fe100/datasets/Q013_city_macro.csv`（20 行城市-年宏观表：`city_name`，`year`，`ln_city_gdp`）。
请严格执行多表合并规范并报告精确指标（括号内为标准键名 key）：
1. 若不对股票代码做 6 位标准数字串（`stock6`）归一化而直接按原始字符串精确内连接 T1 与 T2，匹配行数为多少（`naive_exact_matched`）？
2. 将股票代码统一归一化为 6 位数字代码（如 `2` $\to$ `000002`、`SH600060` $\to$ `600060`），对 T2 按 `(stock6, fiscal_year)` 保留最后一条最新记录（`duplicate: 'last'`）后与 T1 做 `1:1` 内连接，报告匹配后的样本行数（`step1_firm_matched`）。
3. 将上一步结果再与城市宏观表 T3 按 `(city, year)` 执行跨粒度 `m:1` 内连接，报告最终进入回归的有效样本行数（`final_panel_n`），以及在该最终样本上以 HC1 稳健标准误估计 OLS 回归 $\text{roa} = \beta_0 + \beta_1 \text{indep\_ratio} + \beta_2 \ln\_\text{assets} + \beta_3 \ln\_\text{city\_gdp} + u$ 中 `indep_ratio` 的回归系数（`beta_indep_ratio`）与标准误（`se_indep_ratio`）。
4. 说明深交所股票（`000xxx/002xxx`）经 Excel 保存 CSV 丢失前导零的危害，以及为何企业面板合并城市宏观表时若遗漏年份键仅按 `city` 连接会引发致命的 `m:m` 笛卡尔积爆炸。

---

## Q014 · 应计盈余管理模型计量演进：基本 Jones、修正 Jones (Dechow 1995) 与业绩匹配 Kothari (2005)

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`理论推导与识别排雷题`

【盈余管理指标构建计量理论题 · Chap 3 & 提纲 1-2】在公司金融与会计实证研究中，操控性应计项目（Discretionary Accruals, $DA_{i,t}$）是最核心的盈余管理代理指标。请从计量经济学设定与识别角度严谨回答以下四个问题：
1. 完整写出基本 Jones (1991) 模型与修正 Jones 模型（Dechow, Sloan & Sweeney, 1995）在「参数估计阶段」与「正常应计（$NDA_{i,t}$）拟合阶段」的精确方程。为什么修正 Jones 模型在分行业-年截面 OLS 拟合参数 $(\hat{\alpha}_1, \hat{\alpha}_2, \hat{\alpha}_3)$ 时仍使用 $\Delta \text{REV}_{i,t} / A_{i,t-1}$，而在计算正常应计时却必须替换为 $(\Delta \text{REV}_{i,t} - \Delta \text{REC}_{i,t}) / A_{i,t-1}$？
2. 在标准 Jones 截面回归 $\frac{TA_{i,t}}{A_{i,t-1}} = \alpha_1 \frac{1}{A_{i,t-1}} + \alpha_2 \frac{\Delta \text{REV}_{i,t}}{A_{i,t-1}} + \alpha_3 \frac{\text{PPE}_{i,t}}{A_{i,t-1}} + \varepsilon_{i,t}$ 中，全部变量均除以期初总资产 $A_{i,t-1}$ 且不包含常规常数截距项的计量经济学依据是什么（与加权最小二乘法 WLS 处理规模异方差有何等价关系）？
3. Kothari, Leone & Wasley (2005 *JAE*) 指出修正 Jones 模型在极端盈利或高成长公司中存在严重第一类错误膨胀，其改进方程加入了哪一项关键变量（或匹配机制），消除了什么混淆偏误？
4. 阐明中国 A 股分年度-分行业估计时的证监会（CSRC 2012）行业分类铁律（制造业 vs 非制造业代码位数）及每个「行业-年度」最小样本门槛（如剔除 $<10$ 或 $<15$ 家）的自由度依据，并区分有符号 $DA$ 与绝对值 $|DA|$ 适用的不同研究假说。

---

## Q015 · 修正 Jones (Dechow 1995) vs 业绩匹配 Kothari (2005) 分行业-年操控性应计 |DA| 实算

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q015_jones_kothari_panel.csv` (`datasets/Q015_jones_kothari_panel.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`groups_estimated`（有效估计行业-年组数）、`groups_skipped`（小样本跳过行业-年组数）、`estimated_rows`（有效DA估计企业-年行数）、`mod_jones_abs_mean`（修正Jones全样本|DA|均值）、`kothari_abs_mean`（Kothari模型全样本|DA|均值）、`highperf_mod_abs_mean`（高盈利组修正Jones的|DA|均值）、`highperf_kot_abs_mean`（高盈利组Kothari的|DA|均值）

【分行业-年度盈余管理 |DA| 测算与业绩混淆纠偏实证题 · Chap 3 & 提纲 1-2】请读取数据集 `studio/eval/fe100/datasets/Q015_jones_kothari_panel.csv`（62 家上市公司 2022–2024 年平衡面板共 186 行，字段含：`stkcd`、`year`、`nnindcd` 证监会 2012 行业代码 `C261/C392/F510/M740`、`high_perf` 高盈利零操纵成长企业标记 1/0，以及标准 CSMAR 财务列 `A001000000` 总资产、`B001100000` 营业收入、`A001111000` 应收账款、`A001212000` 固定资产、`B002000000` 净利润、`C001000000` 经营现金流、`roa`）。严格按 CSRC 行业分类规则（制造业门类 `C` 取前 2 位二级大类，非制造业取第 1 位门类字母）及单行业-年度最小有效样本数 `minGroupObs = 10` 的标准，分别估计无截距「修正 Jones 模型（Dechow et al. 1995）」与加入滞后一期 `roa` 的「业绩匹配 Kothari (2005) 模型」：
1. 报告成功完成截面回归的行业-年度组数（`groups_estimated`）、因样本量不足 10 家被剔除的小行业-年度组数（`groups_skipped`）以及最终获得有效操控性应计估计值的企业-年观测数（`estimated_rows`）。
2. 报告全样本有效观测下修正 Jones 模型 `|DA|` 均值（`mod_jones_abs_mean`）与 Kothari 模型 `|DA|` 均值（`kothari_abs_mean`）。
3. 聚焦真实无盈余操纵的高盈利成长企业子样本（`high_perf == 1`），分别计算其在修正 Jones 模型下的 `|DA|` 均值（`highperf_mod_abs_mean`）与在 Kothari 模型下的 `|DA|` 均值（`highperf_kot_abs_mean`），据此论证 Kothari (2005) 如何纠正高盈利企业的虚假盈余管理误判。

---

## Q016 · 金融多表工程三大陷阱：m:m笛卡尔积膨胀核算、年报4月披露日历对齐（防前视偏差）与退市幸存者偏差

- **所属章节**：Chap 2 金融数据清洗、缩尾与统计推断 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`correct_m1_rows`（双键(city,year)正确m:1合并行数）、`cartesian_mm_rows`（漏写year单键m:m笛卡尔积总行数）、`spurious_mismatch_rows`（年份错配虚假膨胀记录数）

【金融实证数据工程三大铁律推导题 · Chap 2 & 提纲 1-2】在整合 CSMAR 财务报表、月度股票收益与城市宏观面板构建实证主表时，必须严防三类破坏因果与样本有效性的底层工程错误。请完成以下推导与定量核算：
1. **跨粒度合并漏键导致 `m:m` 笛卡尔积爆炸**：设某城市 $c$ 拥有 $M = 25$ 家持续经营上市公司，观测跨度均为 $T = 8$ 年（即企业-年主表在该城市有 $M \times T$ 行，城市-年宏观表在该城市有 $T$ 行）。若研究者正确按双键 `(city, year)` 执行 `m:1` 合并，该城市产出多少行（键名 `correct_m1_rows`）？若粗心漏写 `year` 仅按单键 `city` 合并，会产生多少行（键名 `cartesian_mm_rows`），其中混入了多少条年份错配的虚假记录（键名 `spurious_mismatch_rows`）？这会对回归标准误造成什么后果？
2. **财报会计期末日 vs 法定实际披露日的前视偏差（Look-Ahead Bias in Return Alignment）**：中国 A 股上市公司 $t-1$ 财年年报（会计期末为 $t-1$ 年 12 月 31 日）法定最晚披露截止日为 $t$ 年 4 月 30 日。证明为何在资产定价（如 Fama-French 账面市值比 BM 分组或基本面因子回测）中，用 $t-1$ 年年报财务指标预测 $t$ 年 1–4 月股票收益率构成致命前视偏差？写出 Fama & French (1992) 及 A 股标准的月度收益滞后对齐窗口。
3. **在市样本筛选与幸存者偏差（Survivorship Bias）**：说明为何在下载 2010–2024 年 A 股面板时，若仅勾选「当前在市正常交易股票」而排除「已退市与历史曾 ST 股票」，会系统性扭曲哪些实证结论？

---

## Q017 · 个股向后固定历史窗口滚动 Abnormal 估计 vs 全样本混合回归前视偏差（FL）解剖

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q017_rolling_vs_pooled.csv` (`datasets/Q017_rolling_vs_pooled.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`rolling_est_rows`（向后滚动窗口有效估计行数）、`rolling_all_mean`（向后滚动全样本异常值均值）、`rolling_abs_mean`（向后滚动全样本|Abn|均值）、`pooled_est_rows`（全样本混合回归估计行数）、`pooled_abs_mean`（全样本混合回归|Abn|均值）、`pre_shift_rolling_mean`（突变前(7-10季)向后滚动异常均值）、`pre_shift_pooled_mean`（突变前(7-10季)全样本混合异常均值）、`fl_bias_gap`（突变前前视偏差绝对扭曲幅度）

【向后历史滚动窗口 vs 全样本混合回归前视偏差实证题 · Chap 3 & 提纲 1-2】请读取数据集 `studio/eval/fe100/datasets/Q017_rolling_vs_pooled.csv`（20 家企业 2021Q1–2024Q4 共 16 个季度平衡面板 320 行，字段含：`stkcd` 企业代码、`quarter` 季度编码、`q_num` 季度序号 1–16、`cost_ratio` 营业费用率、`rev_growth` 营收增速，其中行业自第 11 季度 `2023Q3` 起发生结构性成本关系跃迁）。我们需要构造异常费用率指标 $\text{AbnCost}_{i,t} = \text{cost\_ratio}_{i,t} - \widehat{\text{cost\_ratio}}_{i,t}$，请对比两种估计方案：
1. **严格零前视个股向后历史滚动窗口方案（`entity_rolling`）**：对每家企业预测第 $t$ 季正常值时，**仅使用严格过去 6 个季度 $[t-6,\; t-1]$**（`window = 6, minWindowObs = 6, strictPastWindow = true`，绝不含当期 $t$ 及任何未来期）拟合带截距个股 OLS；
2. **错误的全样本混合回归方案（`pooled`）**：直接用全部 320 行全时段样本一次性拟合全局带截距 OLS 取残差。
请计算并明确报告以下核心数值指标（括号内为标准键名 key）：
- 向后滚动方案全表有效产出观测数（`rolling_est_rows`）及其全样本异常值均值（`rolling_all_mean`）与绝对值均值（`rolling_abs_mean`）；
- 全样本混合回归方案有效观测数（`pooled_est_rows`）及其全样本异常值绝对值均值（`pooled_abs_mean`）；
- 聚焦结构突变发生前的第 7–10 季度（`7 <= q_num <= 10`，当时未来第 11 季度的结构跃迁尚未发生！），分别计算向后滚动方案的异常值均值（`pre_shift_rolling_mean`）与全样本混合方案的异常值均值（`pre_shift_pooled_mean`），并量化两者之间的前视偏差绝对扭曲幅度（`fl_bias_gap` = $|\text{pre\_shift\_rolling\_mean} - \text{pre\_shift\_pooled\_mean}|$）。

---

## Q018 · 面板机器学习指标构建中的三大前视泄露（FL）陷阱与零前视 Expanding/Rolling 防线

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`理论推导与识别排雷题`

【机器学习实证指标构建防前视偏差理论题 · Chap 3 & 提纲 1-2】近年来顶刊广泛使用正则化机器学习（如 Ridge 岭回归、LASSO 与 Elastic-Net）在企业-年或股票-月度面板中融合高维财务/文本特征，构建「企业违约风险预期指数」「管理层语调预期收益指标」或「AI 预测投资效率指标」作为第二阶段计量回归的核心变量。请从审稿人视角严密剖析初学者最易犯的**三大隐蔽前视泄露（Forward-Looking Leakage, FL）错误**，并给出严格零前视的数学构造流程：
1. 为什么在面板数据上使用 `sklearn` 默认的「全样本随机 K 折交叉验证（Random K-Fold CV）」挑选惩罚超参数 $\lambda$ 并输出交叉验证预测值会造成严重跨期前视泄露？
2. 为什么即使按时间切分了训练期与预测期，若在切分前先对全表特征执行了一次全局 `StandardScaler().fit_transform(X)` 标准化、全局缩尾（Whole-Sample Winsorization）或全表均值缺失插补，依然构成前视偏差？
3. 写出预测第 $t$ 期指标 $\hat{y}_{i,t}$（预测步长滞后 $h \ge 1$）时，同时满足「严格历史训练窗（Expanding vs Rolling）」「仅训练集内标准化变换」与「历史末端步进验证（Walk-Forward Validation）优选 $\lambda_t$」的三步数学公式，并说明初始预热训练期（$t < T_{\text{init}}$）为何必须留空（`NA`）而严禁回填样本内拟合值，以及对比 Expanding 扩展窗口与 Rolling 固定滚动窗口各自的适用场景。

---

## Q019 · 零前视扩展窗口 (Expanding Window) Ridge 岭回归指标构建与前视泄露 R² 膨胀实测

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q019_ml_ridge_expanding.csv` (`datasets/Q019_ml_ridge_expanding.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`warmup_na_rows`（初始预热期严格留空行数）、`oos_predicted_rows`（无前视样本外有效预测行数）、`oos_r2_demean`（零前视样本外去均值R2）、`oos_r2_zero`（零前视样本外零基准R2）、`naive_fl_r2`（含前视泄露全样本朴素R2）、`top1_std_weight`（末端窗口首要特征标准化权重）

【零前视扩展窗口 Ridge 机器学习指标构建实证题 · Chap 3 & 提纲 1-2】请读取数据集 `studio/eval/fe100/datasets/Q019_ml_ridge_expanding.csv`（45 家企业 2017–2024 年共 8 期平衡面板 360 行，字段含：`stkcd` 企业代码、`year` 年份、`target_y` 待拟合基本面效率目标、以及 10 个高共线特征 `f1`–`f10`）。请严格遵循零前视偏差（No-FL）规程调用 `ml_indicator`（或等价严格因果步进算法）构建扩展窗口 Ridge 预测指标，参数设定为：`method = 'ridge'`、`windowScheme = 'expanding'`、`minTrainPeriods = 3`、`forecastLag = 1`、候选惩罚网格 `lambdas = [0.02, 0.1, 0.5, 2.0, 8.0]`（每个滚动步仅在历史训练窗内部用末端历史期做 Walk-Forward 验证选优 $\lambda$，且仅用历史训练集均值/样本标准差做 Z-score 标准化，对 $\frac{1}{n}\|y - \beta_0 - X_{\text{std}} w\|_2^2 + \lambda \|w\|_2^2$ 求解）。请明确报告以下核心数值指标（括号内为标准键名 key）：
1. 初始训练预热期严格留空（不回填）的行数（`warmup_na_rows`）与真实无前视样本外预测产出行数（`oos_predicted_rows`）；
2. 严格无前视样本外去均值拟合优度 $R^2_{\text{OOS}}$（`oos_r2_demean`）与零基准样本外 $R^2_{\text{OOS},0}$（`oos_r2_zero`）；
3. 全样本带前视泄露（使用全表 360 行标准化并在首档 $\lambda=0.02$ 下全样本拟合）的朴素样本内 $R^2$（`naive_fl_r2`），以及末端期绝对权重排名第一的特征标准化权重（`top1_std_weight`）。
4. 对比 `naive_fl_r2` 与 `oos_r2_demean` 的差距，说明全样本混合拟合在存在宏观年份漂移与多特征共线时如何夸大指标预测力。

---

## Q020 · 零前视固定滚动窗口 (Rolling Window) LASSO 软阈值稀疏特征筛选与样本外评估

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q020_ml_lasso_rolling.csv` (`datasets/Q020_ml_lasso_rolling.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`oos_predicted_rows`（滚动窗口LASSO有效样本外预测行数）、`lasso_oos_r2`（LASSO零前视样本外去均值R2）、`lasso_oos_r2_zero`（LASSO零前视样本外零基准R2）、`selected_nonzero_count`（末端窗口非零选中特征数）、`weight_s1`（末端窗口s1标准化权重）、`weight_s2`（末端窗口s2标准化权重）

【零前视固定滚动窗口 LASSO 稀疏指标构建实证题 · Chap 3 & 提纲 1-2】请读取数据集 `studio/eval/fe100/datasets/Q020_ml_lasso_rolling.csv`（50 家企业 2016–2024 年共 9 期平衡面板 450 行，字段含：`stkcd`、`year`、目标变量 `y_score` 及 7 个候选特征 `s1, s2, n1, n2, n3, n4, n5`）。请采用严格零前视固定滚动窗口 LASSO 算法（参数：`method = 'lasso'`、`windowScheme = 'rolling'`、定长滚动历史期 `rollingPeriods = 4`、最小起始训练期 `minTrainPeriods = 3`、预测滞后 `forecastLag = 1`、候选 L1 惩罚网格 `lambdas = [0.04, 0.10, 0.20, 0.50]`，目标函数 $\frac{1}{2n}\|y_c - X_{\text{std}} w\|_2^2 + \lambda \|w\|_1$ 软阈值坐标下降求解）完成指标构造并报告（括号内为标准键名 key）：
1. 样本外有效预测总行数（`oos_predicted_rows`）、零前视样本外去均值 $R^2_{\text{OOS}}$（`lasso_oos_r2`）及零基准 $R^2_{\text{OOS},0}$（`lasso_oos_r2_zero`）；
2. 末端滚动窗口（利用 2020–2023 共 4 年历史预测 2024 年）中被 LASSO 选中的非零特征个数（`selected_nonzero_count`），以及特征 `s1` 的末端标准化权重（`weight_s1`）与 `s2` 的末端标准化权重（`weight_s2`）；
3. 从几何棱角与软阈值算子 $S(z, \lambda) = \text{sign}(z)\max(|z|-\lambda, 0)$ 角度，解释为何 LASSO（L1 正则化）能将纯噪声特征 `n1`–`n5` 的系数精确压缩至 $0$ 实现自动变量选择，而 Ridge（L2 正则化）只能将系数渐近收缩却不会精确等于 $0$。

---

## Q021 · OLS 四大古典假设、严格外生性与球形扰动项违背的边界及多重共线性方差膨胀公式

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`理论推导与识别排雷题`

【OLS 古典假设体系与推断边界理论题 · Chap 3】依据第三章 OLS 矩阵推导体系（$y = X\beta + \varepsilon$，$\hat{\beta} = (X'X)^{-1}X'y$），严谨证明并辨析以下四个核心命题：
1. 完整列出第三章的四大古典假设（线性函数形式、严格外生性 $E[\varepsilon|X]=0$、列满秩 $\Pr[\text{rank}(X)=p]=1$、球形扰动项 $\text{Var}(\varepsilon|X)=\sigma^2 I_n$），并证明为何在条件期望线性模型下，唯有严格外生性 $E[\varepsilon|X]=0$ 成立时，$\beta_j$ 才能被解释为保持其他因素不变（ceteris paribus）的条件期望偏导数 $\frac{\partial E(y|X)}{\partial x_j}$。
2. 假设前三条假设严格成立，仅第四条球形扰动项假设被打破（即 $\text{Var}(\varepsilon|X) = \Omega \neq \sigma^2 I_n$，存在条件异方差或序列自相关）。严格证明：（a）OLS 点估计量 $\hat{\beta}$ 是否仍然无偏？写出其真实条件方差矩阵 $\text{Var}(\hat{\beta}|X)$；（b）为何经典 OLS 方差公式 $s^2 (X'X)^{-1}$ 不再一致、常规 $t/F$ 检验失效，以及 Gauss-Markov 定理（BLUE）为何不再成立？分别指出纯截面异方差、时间序列自相关与面板组内相关下的正确修正方案。
3. 推导多元 OLS 中单个回归系数方差膨胀因子公式 $\text{Var}(\hat{\beta}_j | X) = \frac{\sigma^2}{SST_j} \cdot \frac{1}{1 - R_j^2} = \frac{\sigma^2}{SST_j} \cdot \text{VIF}_j$，严格区分「完全多重共线性（虚拟变量陷阱）」与「高度近似多重共线性」对无偏性、可逆性及置信区间宽度的截然不同影响。

---

## Q022 · White (1980) 广义异方差检验与 Ramsey RESET 函数形式误设检验联动诊断

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q022_white_reset.csv` (`datasets/Q022_white_reset.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`white_stat_linear`（纯线性模型White异方差统计量）、`white_df_linear`（纯线性模型White检验自由度）、`reset_f_linear`（纯线性模型Ramsey RESET F统计量）、`reset_f_quad`（二次交互修正后RESET F统计量）、`reset_p_quad`（二次交互修正后RESET p值）、`white_stat_quad`（二次交互修正后White统计量）、`beta_x1_quad`（正确模型x1回归系数）、`se_x1_hc1`（正确模型x1的HC1标准误）

【OLS 异方差与函数形式误设双重诊断实证题 · Chap 3】请读取数据集 `studio/eval/fe100/datasets/Q022_white_reset.csv`（$N = 280$ 家企业截面数据，字段含：因变量 `y`、基础解释变量 `x1, x2` 以及二次与交叉项 `x1_sq, x1_x2`）。请完成两阶段设定诊断并报告精确指标（括号内为标准键名 key）：
1. **阶段一（纯线性基准模型 $\text{y} \sim \text{x1} + \text{x2}$）**：执行 White (1980) 广义异方差检验（辅助回归包含一次项、平方项与交叉项，$LM = n R^2$）与 Ramsey (1969) RESET 函数形式误设检验（在原方程中加入拟合值幂次 $\hat{y}^2, \hat{y}^3$ 做联合 $F$ 检验）。报告纯线性模型的 White 统计量（`white_stat_linear`）、White 检验自由度（`white_df_linear`）及 Ramsey RESET $F$ 统计量（`reset_f_linear`）。
2. **阶段二（补齐非线性设定模型 $\text{y} \sim \text{x1} + \text{x2} + \text{x1\_sq} + \text{x1\_x2}$）**：重新执行 Ramsey RESET 检验与 White 检验，并用 HC1 异方差稳健标准误估计该正确设定模型。报告非线性修正后的 Ramsey RESET $F$ 统计量（`reset_f_quad`）及其 $p$ 值（`reset_p_quad`）、非线性修正后的 White 统计量（`white_stat_quad`），以及正确模型中 `x1` 的回归系数（`beta_x1_quad`）与 HC1 稳健标准误（`se_x1_hc1`）。
3. 为什么在阶段一中不能一看到 White 检验显著就直接用「线性模型 + White HC1 标准误」结题？结合阶段二 `reset_p_quad` 恢复不显著而 `white_stat_quad` 依然显著的结果，阐明函数形式误设与真实条件异方差的诊断先后次序。

---

## Q023 · Gu, Kelly & Xiu (2020 RFS) 零均值基准样本外 R²_{OOS,0} 恒等式推导与金融动因

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`raw_second_moment`（测试集原始二阶原点矩）、`denom_scale_ratio`（分母方差缩放比例）、`gkx_r2_oos_zero`（Gu-Kelly-Xiu零基准样本外R2）

【资产定价样本外预测评价理论题 · Chap 3】第三章扩展专题引入了 Gu, Kelly & Xiu (2020 *Review of Financial Studies*, Eq. 19) 的零均值基准样本外拟合优度：
$$R^2_{\text{OOS},0} = 1 - \frac{\sum_{(i,t)\in\mathcal{T}_3} (r_{i,t+1} - \hat{r}_{i,t+1})^2}{\sum_{(i,t)\in\mathcal{T}_3} r_{i,t+1}^2}$$
而传统教科书去均值样本外拟合优度定义为 $R^2_{\text{OOS},\bar{r}} = 1 - \frac{\sum_{(i,t)\in\mathcal{T}_3} (r_{i,t+1} - \hat{r}_{i,t+1})^2}{\sum_{(i,t)\in\mathcal{T}_3} (r_{i,t+1} - \bar{r})^2}$，其中 $\bar{r} = \frac{1}{N_3}\sum_{(i,t)\in\mathcal{T}_3} r_{i,t+1}$ 为测试集均值，记测试集二阶中心矩（总体口径方差）为 $s_0^2 = \frac{1}{N_3}\sum_{(i,t)\in\mathcal{T}_3} (r_{i,t+1} - \bar{r})^2$。请完成以下严格证明与计算：
1. 从平方和分解 $\sum r_{i,t+1}^2 = \sum (r_{i,t+1} - \bar{r})^2 + N_3 \bar{r}^2$ 出发，严格证明两者满足精确代数恒等式：
$$1 - R^2_{\text{OOS},0} = (1 - R^2_{\text{OOS},\bar{r}}) \cdot \frac{s_0^2}{s_0^2 + \bar{r}^2}$$
并据此证明只要测试集平均超额收益 $\bar{r} \neq 0$（且预测误差平方和非零），必有严格不等式 $R^2_{\text{OOS},0} > R^2_{\text{OOS},\bar{r}}$（甚至可能出现 $R^2_{\text{OOS},\bar{r}} < 0$ 而 $R^2_{\text{OOS},0} > 0$！）。
2. 设某股票样本外测试集满足月均收益 $\bar{r} = 0.015$、测试集二阶中心矩 $s_0^2 = 0.002275$、去均值样本外拟合优度 $R^2_{\text{OOS},\bar{r}} = 0.0200$。请精确计算测试集原始二阶原点矩 $\frac{1}{N_3}\sum r^2$（键名 `raw_second_moment`）、分母缩放系数 $\frac{s_0^2}{s_0^2 + \bar{r}^2}$（键名 `denom_scale_ratio`）以及对应的零基准 $R^2_{\text{OOS},0}$（键名 `gkx_r2_oos_zero`）。
3. 为什么 Gu, Kelly & Xiu (2020) 在横截面个股超额收益机器学习预测中刻意采用「零预测基准（$\hat{r}=0$）」而非「个股历史样本均值 $\bar{r}_i$」作为分母基准？

---

## Q024 · Gu-Kelly-Xiu 样本外 R²_{OOS,0} 与固定 β̂ 归零法变量重要性 VI_j 实证计算

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q024_gkx_oos_vi.csv` (`datasets/Q024_gkx_oos_vi.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`r2_oos_zero`（零均值基准样本外R2）、`r2_oos_testmean`（测试集均值基准样本外R2）、`r2_oos_histmean`（训练集历史均值基准样本外R2）、`vi_x1`（x1固定系数归零变量重要性）、`vi_x2`（x2固定系数归零变量重要性）、`vi_x3`（x3固定系数归零变量重要性）、`vi_sum`（三因子VI之和）、`refit_drop_x1`（删x1重拟合后OOS-R2下降量）

【样本外预测拟合优度与变量重要性 VI_j 实证题 · Chap 3】请读取数据集 `studio/eval/fe100/datasets/Q024_gkx_oos_vi.csv`（共 240 期超额收益与三因子序列：`period` 1–160 为训练集 `train`，161–240 为样本外测试集 `test`；因变量为 `ret_ex`，预测变量为 `x1, x2, x3`，其中 `x1` 与 `x2` 强正相关且真实预测方向相反）。请严格执行以下计算并报告核心数值（括号内为标准键名 key）：
1. 仅使用前 160 期训练集（`sample_split == 'train'`）拟合带截距线性 OLS 模型 $\text{ret\_ex} = \beta_0 + \beta_1 x_1 + \beta_2 x_2 + \beta_3 x_3 + e$，冻结估计参数 $(\hat{\beta}_0, \hat{\beta}_1, \hat{\beta}_2, \hat{\beta}_3)$ 对后 80 期测试集（`sample_split == 'test'`）生成样本外预测值 $\hat{r}_t$。
2. 在后 80 期测试集上分别计算三种分母基准下的样本外 $R^2$：
   - Gu-Kelly-Xiu 零均值基准 $R^2_{\text{OOS},0} = 1 - \frac{\sum (r_t - \hat{r}_t)^2}{\sum r_t^2}$（键名 `r2_oos_zero`）；
   - 测试集事后均值基准 $R^2_{\text{OOS},\bar{r}_{\text{test}}} = 1 - \frac{\sum (r_t - \hat{r}_t)^2}{\sum (r_t - \bar{r}_{\text{test}})^2}$（键名 `r2_oos_testmean`）；
   - Campbell-Thompson 训练集历史均值基准 $R^2_{\text{OOS},\bar{r}_{\text{train}}} = 1 - \frac{\sum (r_t - \hat{r}_t)^2}{\sum (r_t - \bar{r}_{\text{train}})^2}$（键名 `r2_oos_histmean`）。
3. 按照 Kelly et al. (2017) / 第三章 P21–23 的「固定 $\hat{\beta}$ 特征归零法」$VI_j = R^2_{\text{OOS},0} - R^2_{\text{OOS},0}(x_j \leftarrow 0,\; \hat{\beta}\text{ 固定})$，在测试集上精确计算三个预测因子的零基准变量重要性：`vi_x1`、`vi_x2`、`vi_x3` 及其代数和 `vi_sum`，并对比在训练集删去 `x1` 重新拟合 OLS 后测试集零基准 $R^2$ 的下降量（`refit_drop_x1`）。解释为何 `vi_x1` 显著大于 `refit_drop_x1` 且 `vi_sum` 远超完整模型的 `r2_oos_zero`！

---

## Q025 · Kelly et al. (2017) 固定 β̂ 变量重要性 VI_j 闭式推导、超和现象与样本外负值 VI_j 陷阱

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`r2_full`（样本内完整模型R2）、`r2_x1_zeroed`（固定系数将x1归零后的R2）、`vi1_insample`（样本内x1固定系数变量重要性VI_1）、`vi_sum_insample`（样本内VI_1+VI_2之和）、`delta_r2_refit1`（删x1重拟合OLS的R2下降量）、`vi1_oos_negative`（因子样本外失效时的负值VI_1,OOS）

【变量重要性 VI_j 数学推导与负值陷阱理论题 · Chap 3】第三章 P21–23 定义第 $j$ 个预测变量的固定参数归零变量重要性为 $VI_j = R^2_{\text{full}} - R^2_{(x_j \leftarrow 0,\; \hat{\beta}\text{ 固定})}$。设零均值标准化二元线性模型 $y = \hat{\beta}_1 x_1 + \hat{\beta}_2 x_2 + \hat{e}$，满足样本矩 $\widehat{\text{Var}}(x_1) = \widehat{\text{Var}}(x_2) = \widehat{\text{Var}}(y) = 1$，$\widehat{\text{Corr}}(x_1, x_2) = \rho$。请完成以下严格推导与精确计算：
1. **样本内 OLS 正交条件下的闭式解**：当 $(\hat{\beta}_1, \hat{\beta}_2)$ 为该样本自身拟合的 OLS 系数（满足正交条件 $\widehat{\text{Cov}}(x_1, \hat{e}) = \widehat{\text{Cov}}(x_2, \hat{e}) = 0$）时，严格推导 $R^2_{\text{full}}$、归零后拟合优度 $R^2_{(x_1 \leftarrow 0)}$、固定系数重要性 $VI_1$ 以及删去 $x_1$ 重拟合 OLS 后的下降量 $\Delta R^2_{\text{refit},1}$ 的解析公式。代入 $\hat{\beta}_1 = 0.60,\; \hat{\beta}_2 = -0.70,\; \rho = 0.75$，精确计算：`r2_full`、`r2_x1_zeroed`、`vi1_insample`、`vi_sum_insample`（$= VI_1 + VI_2$）以及 `delta_r2_refit1`。
2. **样本外（Out-of-Sample）$VI_j < 0$ 负值陷阱的一般充要条件与定量验证**：在真正的样本外测试集上，由于 $(\hat{\beta}_1, \hat{\beta}_2)$ 来自历史训练集，测试集残差 $\tilde{e} = y - \hat{\beta}_1 x_1 - \hat{\beta}_2 x_2$ 不再与测试集 $x_1$ 严格正交！请推导出一般测试集上 $VI_{1,\text{OOS}}$ 的精确展开式，给出 $VI_{1,\text{OOS}} < 0$ 的充要不等式条件；并计算当测试集仍满足 $\text{Var}_{\text{test}}(x_1)=\text{Var}_{\text{test}}(y)=1$，但因子 $x_1$ 在测试集失效（真实测试集生成过程退化为 $y = -0.70 x_2 + u,\; \text{Cov}_{\text{test}}(x_1, u)=0$）而模型仍沿用训练集参数 $\hat{\beta}_1 = 0.60, \hat{\beta}_2 = -0.70$ 时，测试集上的精确 `vi1_oos_negative` 数值，解释负值 $VI_j$ 的经济学含义。

---

## Q026 · 伪 U 型离群值拐点陷阱（对称轴超 P95 支撑域）与 Lind-Mehlum (2010) U 检验实证诊断

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q026_fake_ushape.csv` (`datasets/Q026_fake_ushape.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`b_linear_raw`（全样本一次项系数b）、`a_quad_raw`（全样本二次项系数a）、`x_sym_raw`（全样本对称轴拐点X_sym）、`age_p95`（全样本企业年龄P95分位数）、`pct_left_of_xsym`（位于拐点左侧样本百分比）、`quad_p_clean`（剔除高龄离群点后二次项p值）、`linear_slope_clean`（主体样本纯线性年龄斜率）

【非线性 U 型关系证伪与拐点支撑域诊断实证题 · Chap 3】请读取数据集 `studio/eval/fe100/datasets/Q026_fake_ushape.csv`（180 家企业 2022–2024 年共 540 行面板，字段含：`stkcd`、`year`、`roa`、企业年龄一次项 `firm_age`、年龄平方项 `firm_age2`、`ln_size`、`lev`）。某论文在该全样本上以 `stkcd` 企业聚类标准误估计二次模型 $\text{roa} = \beta_0 + b \cdot \text{firm\_age} + a \cdot \text{firm\_age2} + \gamma_1 \ln\_\text{size} + \gamma_2 \text{lev} + u$，发现二次项系数 $a > 0$ 且在 0.1% 水平下显著，遂宣称发现「企业年龄与绩效呈显著正 U 型反转关系」。请以第三章 P37–38 及 Lind & Mehlum (2010) 审稿标准完成法医级证伪并报告（括号内为标准键名 key）：
1. 在全样本（$N = 540$，按 `stkcd` 聚类）下，报告一次项系数 $b$（`b_linear_raw`）、二次项系数 $a$（`a_quad_raw`）、精确对称轴拐点 $X_{\text{sym}} = -b / (2a)$（`x_sym_raw`）、全样本 `firm_age` 的第 95 百分位数（`age_p95`）以及严格位于拐点左侧（$\text{firm\_age} < X_{\text{sym}}$）的样本百分比（`pct_left_of_xsym`，以 0–100 百分数数值表示，如 `85.00`）。
2. 剔除右尾极端高龄离群观测（仅保留常规存续区间 `firm_age <= 55` 的主体样本）后，重新按 `stkcd` 聚类估计上述二次模型与纯线性模型（删去 `firm_age2`），报告主体样本中二次项系数 $a$ 的双侧 $p$ 值（`quad_p_clean`）以及纯线性模型中 `firm_age` 的真实斜率系数（`linear_slope_clean`）。
3. 总结顶刊审阅 U 型 / 倒 U 型实证主张时的三项强制检验清单（拐点落于核心分位支撑域 $[P_5, P_{95}]$、左右两侧充足样本密度与端点异号斜率联合显著的 Lind-Mehlum U 检验、以及对尾端离群值缩尾/剔尾稳健性）。

---

## Q027 · 二次多项式结构性高 VIF、均值中心化不变性实证核验与严禁删除一次项铁律

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q027_centered_vif.csv` (`datasets/Q027_centered_vif.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`r2_quad_raw`（原始二次模型R2）、`a_quad_coef`（二次项系数a）、`x_sym_peak`（倒U型峰值拐点年龄）、`lind_mehlum_t`（Lind-Mehlum复合U检验t统计量）、`vif_age_raw`（未中心化age的VIF）、`vif_age2_raw`（未中心化age2的VIF）、`age_sample_mean`（样本年龄均值）、`vif_cage_centered`（均值中心化后c_age的VIF）、`vif_cage2_centered`（均值中心化后c_age2的VIF）、`abs_diff_a_coef`（中心化前后二次项系数绝对差）、`r2_wrong_drop_linear`（错误删除一次项后的R2）

【多项式结构性高 VIF 中心化解法与真实倒 U 型检验实证题 · Chap 3】请读取数据集 `studio/eval/fe100/datasets/Q027_centered_vif.csv`（$N = 250$ 家企业截面数据，字段含：创新效率 `innov_eff`、企业年龄 `age`、年龄平方 `age2`、资产负债率 `lev`、托宾 Q 值 `tobin_q`）。在估计二次回归 $\text{innov\_eff} = \beta_0 + b \cdot \text{age} + a \cdot \text{age2} + \gamma_1 \text{lev} + \gamma_2 \text{tobin\_q} + e$（HC1 稳健标准误）后，某学生运行 `estat vif` 发现 `age` 与 `age2` 的 VIF 均超过 20（$>10$），惊慌失措欲删掉一次项 `age` 只留 `age2`。请通过精确计算予以纠正并报告以下指标（括号内为标准键名 key）：
1. 原始未中心化二次模型的拟合优度 $R^2$（`r2_quad_raw`）、二次项系数 $a$（`a_quad_coef`）、倒 U 型拐点 $X_{\text{sym}} = -b/(2a)$（`x_sym_peak`）、Lind-Mehlum 复合 U 检验统计量 $t_{\text{LM}} = \min(|t_{\min}|, |t_{\max}|)$（`lind_mehlum_t`），以及原始 `age` 的 VIF（`vif_age_raw`）和 `age2` 的 VIF（`vif_age2_raw`）。
2. 计算样本年龄均值 $\overline{\text{age}}$（`age_sample_mean`），构造均值中心化变量 $c\_\text{age} = \text{age} - \overline{\text{age}}$ 与 $c\_\text{age2} = (c\_\text{age})^2$ 重新估计该回归：报告中心化后 $c\_\text{age}$ 的 VIF（`vif_cage_centered`）、$c\_\text{age2}$ 的 VIF（`vif_cage2_centered`），并验证中心化前后二次项系数 $a$ 的绝对差值（`abs_diff_a_coef`）。
3. 若听信错误做法直接删除一次项 `age` 仅回归 $\text{innov\_eff} \sim \text{age2} + \text{lev} + \text{tobin\_q}$，模型 $R^2$ 会暴跌至多少（`r2_wrong_drop_linear`）？为什么删除一次项在几何上彻底摧毁了倒 U 型峰值识别？

---

## Q028 · 二次多项式回归均值中心化等价定理严格证明、一次项不可省略性与单调凹函数伪倒U辨析

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`理论推导与识别排雷题`

【多项式回归代数变换与非线性识别理论题 · Chap 3】围绕第三章 P37–44 的非线性二次项设定与 VIF 常见问题，完成以下三项严格数学证明：
1. **均值中心化精确重参数化与拐点不变性证明**：设原始二次回归模型为 $y_i = \beta_0 + b x_i + a x_i^2 + \gamma' w_i + e_i$，记样本均值为 $\bar{x}$，构造中心化模型 $y_i = \beta_0^* + b^* (x_i - \bar{x}) + a^* (x_i - \bar{x})^2 + \gamma^{*\prime} w_i + e_i^*$。请通过多项式恒等展开与 OLS 投影子空间唯一性严格证明：
   （a）两组 OLS 估计量满足精确一一映射 $a^* \equiv a$、$b^* \equiv b + 2a\bar{x}$、$\beta_0^* \equiv \beta_0 + b\bar{x} + a\bar{x}^2$、$\gamma^* \equiv \gamma$，且每一点残差 $e_i^* \equiv e_i$ 与 $R^2$ 恒等；
   （b）中心化参数计算的还原拐点 $X_{\text{sym}}^* = \bar{x} - \frac{b^*}{2a^*}$ 与原始拐点 $X_{\text{sym}} = -\frac{b}{2a}$ 恒等，并解释 $b^*$ 的直观经济学含义（即曲线在何处的边际斜率？）。
2. **尺度变换/单位变换不改变一次项与二次项共线性？错或对的精确边界**：若仅对正变量做比例单位缩放 $\tilde{x}_i = c \cdot x_i$（$c > 0$，例如把年龄从年换算为月，未减去均值），$\text{VIF}(\tilde{x})$ 与 $\text{VIF}(\tilde{x}^2)$ 会下降吗？请给出严格证明。
3. **严格单调凹函数产生显著负二次项的反例证明**：设真实经济关系在定义域 $x \in [10, 50]$ 上为严格单调递增的对数生产函数 $y = \ln(x)$（无任何倒 U 型下降段！）。用泰勒二阶展开证明在 $[10, 50]$ 上用二次多项式 $b x + a x^2$ 逼近 $\ln(x)$ 时必然得到显著的 $a < 0$ 与 $b > 0$，证明为何此时对称轴 $-b/(2a)$ 必落在右端点附近或外部，从而说明 Lind-Mehlum 检验的不可或缺性。

---

## Q029 · 顶刊控制变量选取法则（Kitchen-Sink P1–P5）与坏控制（Bad Control：中介阻断与对撞偏误）证明

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`理论推导与识别排雷题`

【控制变量选取纪律与坏控制因果偏误理论题 · Chap 3】第三章 P31–34 系统阐述了「大杂烩回归困境（Kitchen-Sink Dilemma）」与控制变量选取的五条优先级法则（Rules P1–P5），同时现代实证金融审稿严厉打击「坏控制（Bad Control，Angrist & Pischke 2009）」。请完成以下严谨论述与代数证明：
1. **遗漏变量去偏 vs 方差膨胀的权衡与法则 P1–P5**：写出加入与核心解释变量 $X$ 相关的控制变量 $W$ 对 $\hat{\beta}_X$ 的双重影响（消除遗漏变量偏误 OVB vs 推高 $\text{VIF}_X = 1/(1-R_X^2)$ 放大方差）。依据第三章 P1–P5 说明：（a）若某前定控制变量在经济理论上同时影响 $X$ 与 $Y$，但放入回归后其自身 $t$ 值不显著，能否将其删去以美化主结果？（b）何为 P5「Testing down 优于 Testing up，而在期刊三线表中反向由简到繁列示」？
2. **坏控制类型一（结果后中介渠道阻断 Overcontrol Bias）代数证明**：设研究「高管海外经历 $X_i$ 对企业市场估值 $\text{TobinQ}_i$ ($Y_i$) 的总因果效应」。真实结构方程为：海外经历促进企业跨境研发与专利质量 $M_i = \pi X_i + u_i$（$\pi > 0$），进而提升估值 $Y_i = \beta_{\text{direct}} X_i + \theta M_i + \varepsilon_i$（$\theta > 0$，$u_i \perp X_i, \varepsilon_i \perp (X_i, u_i)$）。写出 $X$ 对 $Y$ 的真实总因果效应 $\beta_{\text{total}}$；证明若研究者把当期事后结果变量 $M_i$ 作为“控制变量”放入回归 $Y_i \sim X_i + M_i$，估计出的 $X_i$ 系数是什么，为何严重低估总因果效应？
3. **坏控制类型二（带未观测混淆的事后结果/对撞偏误 Collider Bias）代数证明**：在上述结构中，假设海外经历对估值真实无直接也无间接效应（$\beta_{\text{direct}} = 0$，但 $M_i = \pi X_i + \delta A_i + u_i$，$Y_i = \lambda A_i + \varepsilon_i$，其中 $A_i$ 为不可观测的企业内生战略雄心，$A_i \perp X_i$，$\pi > 0, \delta > 0, \lambda > 0$）。证明：不控制 $M_i$ 时 OLS($Y \sim X$) 严格无偏（$\text{plim}\,\hat{\beta}_X = 0$）；一旦错误控制事后对撞变量 $M_i$ 做 OLS($Y \sim X + M$)，反而凭空制造出显著为负的伪因果偏误 $\text{plim}\,\hat{\beta}_{X|M} < 0$！

---

## Q030 · 遗漏变量偏误样本恒等式（β_short ≡ β_long + γ·δ）精确核验与坏控制扭曲实算

- **所属章节**：Chap 3 线性回归进阶、OOS预测与U型检验 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q030_ovb_bad_control.csv` (`datasets/Q030_ovb_bad_control.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`beta_short`（遗漏前定规模的短回归系数）、`beta_clean`（控制前定规模的正确基准系数）、`gamma_presize`（基准回归中pre_size系数γ）、`delta_aux`（辅助回归pre_size对overseas_exp斜率δ）、`ovb_product`（遗漏变量偏误乘积γ*δ）、`beta_bad_control`（错误加入事后坏控制后的系数）

【遗漏变量偏误恒等式与坏控制陷阱实证题 · Chap 3】请读取数据集 `studio/eval/fe100/datasets/Q030_ovb_bad_control.csv`（$N = 400$ 家制造业企业观测，字段含：企业全要素生产率 `tfp`、高管海外经历指数 `overseas_exp`、高管上任前一年企业前定规模 `pre_size`、以及高管上任后企业当期产出的专利数量 `post_patent`）。我们要识别 `overseas_exp` 对 `tfp` 的总因果效应，请估计四个回归（HC1 稳健标准误）并精确报告核心指标（括号内为标准键名 key）：
1. **短回归（遗漏前定混淆变量 `pre_size`）**：估计 $\text{tfp} \sim \text{overseas\_exp}$，报告 `overseas_exp` 的短回归系数（`beta_short`）。
2. **正确基准回归（仅控制前定好控制 `pre_size`）**：估计 $\text{tfp} \sim \text{overseas\_exp} + \text{pre\_size}$，报告 `overseas_exp` 的基准总效应系数（`beta_clean`）与 `pre_size` 的系数 $\hat{\gamma}$（`gamma_presize`）。
3. **辅助回归与精确 OVB 公式验证**：将遗漏变量对核心解释变量做辅助回归 $\text{pre\_size} \sim \text{overseas\_exp}$，报告辅助回归斜率 $\hat{\delta}$（`delta_aux`）以及遗漏变量偏误乘积项 $\hat{\gamma} \times \hat{\delta}$（`ovb_product`），在样本层面核验 $\hat{\beta}_{\text{short}} - (\hat{\beta}_{\text{clean}} + \hat{\gamma}\hat{\delta})$ 是否恒等于 0。
4. **坏控制误设回归（错误加入事后结果变量 `post_patent`）**：估计 $\text{tfp} \sim \text{overseas\_exp} + \text{pre\_size} + \text{post\_patent}$，报告此时 `overseas_exp` 的系数（`beta_bad_control`），并从「中介阻断 + 潜在禀赋对撞偏误」双重机制解释为何错误控制事后专利产出将显著为正的总因果效应彻底扭曲甚至翻转为负值！

---

## Q031 · 六大内生性来源全景剖析、联立供需结构识别（邹至庄2010）与样本选择 Heckman 边界

- **所属章节**：Chap 4 内生性、工具变量与Bartik Shift-Share | **题型**：`理论推导与识别排雷题`

【六大内生性来源与工具变量可解边界理论题 · Chap 4】第四章 P3–15 系统归纳了违背严格外生性假设 $E[\varepsilon \mid X] = 0$ 的六大内生性来源。请完成以下深度辨析与推导：
1. 完整列出第四章讲授的**六大内生性来源**，并证明一般内生性下 OLS 边际期望导数为何失效（$\frac{\partial E(Y|X)}{\partial X} = \beta + \frac{\partial E(\varepsilon|X)}{\partial X} \neq \beta$）。
2. 区分「普通单方程反向因果」与「联立方程均衡（Simultaneous Equations，以第四章 P8–10 邹至庄、牛霖琳 2010《金融研究》中国城市住房供需模型为例）」：在需求方程 $Q_t^d = \alpha_0 + \alpha_1 P_t + \alpha_2 Y_t + u_t^d$（$\alpha_1 < 0$）与供给方程 $Q_t^s = \beta_0 + \beta_1 P_t + \beta_2 C_t + u_t^s$（$\beta_1 > 0$，其中 $Y_t$ 为外生居民收入，$C_t$ 为外生建安土地成本）市场出清 $Q_t^d = Q_t^s = Q_t$ 下，为什么直接将观测成交量 $Q_t$ 对成交价 $P_t$ 做 OLS 既估不出需求弹性也估不出供给弹性？若要一致识别**需求价格系数 $\alpha_1$**，应选用 $Y_t$ 还是 $C_t$ 作为 $P_t$ 的工具变量？请给出严格排他性解释。
3. 为什么对于第五类（含序列自相关误差项的动态滞后因变量 $Y_{t-1}$）与第六类（非随机样本选择 / 幸存者截断偏误，如仅观测到发放贷款的违约率或仅观测到在职妇女工资）存在本质差异：标准外生线性 IV 能够解决哪几类内生性，而为何面对因变量观测截断（第六类）必须采用 **Heckman (1979) 两步样本选择模型（引入逆米尔斯比率 IMR）**而非直接对原解释变量做线性 2SLS？

---

## Q032 · 双变量经典测量误差衰减 vs 多元回归测量误差衰减加剧与无误差变量污染方向不定定理

- **所属章节**：Chap 4 内生性、工具变量与Bartik Shift-Share | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`bivariate_attenuation_factor`（双变量信噪衰减比例因子）、`multivar_attenuation_factor`（ρ=0.6时多元衰减比例因子）、`plim_beta1_multiv`（多元OLS的β1概率极限）、`plim_beta2_pos_rho`（ρ=+0.6时无误差变量β2概率极限）、`plim_beta2_neg_rho`（ρ=-0.6时无误差变量β2概率极限）

【经典测量误差衰减与多元跨变量污染严格证明题 · Chap 4】第四章 P11–13 强调了一个极易被实证研究者误解的定理：「双变量回归中经典测量误差必然导致斜率向零衰减，但在多元回归中不仅衰减程度加剧，连精确测量无误差的控制变量也会被污染且偏误方向不定！」设总体零均值多元线性模型为：
$$y = \beta_1 x_1^* + \beta_2 x_2 + u$$
其中真实变量 $x_1^*$ 无法直接观测，仅能观测到含经典测量误差的代理变量 $x_1 = x_1^* + e$（满足 $E[e]=0, \text{Var}(e)=\sigma_e^2$，且 $e$ 与 $(x_1^*, x_2, u)$ 全部相互独立），而 $x_2$ 观测完全精确无任何误差，满足 $\text{Var}(x_1^*)=\sigma_1^2,\; \text{Var}(x_2)=\sigma_2^2,\; \text{Corr}(x_1^*, x_2)=\rho \neq 0$，$E[u \mid x_1^*, x_2]=0$。请完成以下严格推导与精确计算：
1. 利用矩阵求逆公式 $\operatorname{plim}\begin{pmatrix}\hat{\beta}_1 \\ \hat{\beta}_2\end{pmatrix} = [\Sigma_{XX}]^{-1} \Sigma_{Xy}$ 严格推导出多元 OLS 估计量 $\operatorname{plim}\,\hat{\beta}_1$ 与 $\operatorname{plim}\,\hat{\beta}_2$ 的闭式表达式；证明为何只要 $\rho \neq 0$，多元回归中 $x_1$ 的衰减因子 $\frac{(1-\rho^2)\sigma_1^2}{(1-\rho^2)\sigma_1^2 + \sigma_e^2}$ 严格小于无相关双变量衰减因子 $\frac{\sigma_1^2}{\sigma_1^2 + \sigma_e^2}$，并指出无误差变量系数 $\hat{\beta}_2$ 渐近偏误的符号由什么决定。
2. 代入参数真值 $\beta_1 = 2.0,\; \beta_2 = 1.0,\; \sigma_1^2 = 1.0,\; \sigma_2^2 = 1.0,\; \sigma_e^2 = 0.36$：精确计算（a）当 $\rho = 0$ 时的双变量信噪衰减因子（键名 `bivariate_attenuation_factor`）；（b）当 $\rho = +0.60$ 时多元回归的衰减因子（键名 `multivar_attenuation_factor`）、$\operatorname{plim}\,\hat{\beta}_1$（键名 `plim_beta1_multiv`）以及精确无误变量 $x_2$ 的概率极限 $\operatorname{plim}\,\hat{\beta}_2$（键名 `plim_beta2_pos_rho`）；（c）若其他参数不变仅相关性反号为 $\rho = -0.60$，此时 $\operatorname{plim}\,\hat{\beta}_2$ 变为多少（键名 `plim_beta2_neg_rho`）？
3. 在企业投资回归 $I_{it}/K_{it-1} = \beta_1 Q_{it} + \beta_2 \text{CF}_{it}/K_{it-1} + u_{it}$ 中（托宾 $Q$ 存在严重股票市场噪音测量误差，而经营现金流 $\text{CF}$ 精确测量且与真实投资机会 $Q^*$ 正相关 $\rho > 0, \beta_1 > 0$），运用上述定理说明经典「投资-现金流敏感性（$\hat{\beta}_2 > 0$）」为何可能纯粹是托宾 $Q$ 测量误差转嫁造成的虚假显著幻觉！

---

## Q033 · 禁忌回归（The Forbidden Regression）非一致性证明与 Wooldridge 非线性拟合值作工具变量一致性定理

- **所属章节**：Chap 4 内生性、工具变量与Bartik Shift-Share | **题型**：`理论推导与识别排雷题`

【工具变量禁忌回归与二元内生处理识别理论题 · Chap 4】在公司金融实证中（如谢红军、吕雪 2022《经济研究》或研究企业「是否设立数字化委员会 / 是否聘请四大审计」二元内生决策 $D_i \in \{0, 1\}$ 对绩效 $y_i$ 的影响）：结构方程为 $y_i = \beta_0 + \beta_1 D_i + \gamma' W_i + u_i$，其中 $W_i$ 为外生控制变量，$Z_i$ 为满足 $E[u_i \mid Z_i, W_i] = 0$ 的有效外生工具变量。由于 $D_i$ 是 $0/1$ 二元变量，许多初学者认为第一阶段不能用线性回归，于是先用 Probit（或 Logit）估计 $\hat{p}_i = \Phi(Z_i'\hat{\pi}_1 + W_i'\hat{\pi}_2)$，然后将非线性拟合概率 $\hat{p}_i$ **直接替代 $D_i$ 放入第二阶段做普通 OLS 回归** $y_i \sim 1 + \hat{p}_i + W_i$（即第四章 P27 严厉警示的 **The Forbidden Regression，禁忌回归**）。请给出严格数学证明：
1. 将结构方程改写为 $y_i = \beta_0 + \beta_1 \hat{p}_i + \gamma' W_i + \bigl[u_i + \beta_1 (D_i - \hat{p}_i)\bigr]$。严格证明：在标准线性 2SLS 中，为何第一阶段线性投影残差 $\hat{v}_i = D_i - \hat{D}_{i,\text{OLS}}$ 与 $(\hat{D}_{i,\text{OLS}}, W_i)$ 在代数上严格正交，而第一阶段 Probit 非线性残差 $(D_i - \hat{p}_i)$ 在 Probit 分布假设存在任何微小函数形式误设（$E[D_i \mid Z_i, W_i] \neq \Phi(Z_i'\pi_1 + W_i'\pi_2)$）时，与 $\hat{p}_i$ 及外生控制变量 $W_i$ **均不正交**，从而导致禁忌回归的 $\hat{\beta}_1$ 与 $\hat{\gamma}$ 同时不一致！
2. 证明另外一种常见禁忌变体——在结构方程含内生二次项 $y_i = \beta_0 + \beta_1 X_i + \beta_2 X_i^2 + u_i$ 时，仅对 $X_i$ 做第一阶段拟合得 $\hat{X}_i$，然后把平方 $(\hat{X}_i)^2$ 直接代入第二阶段 OLS——为何同样是严重不一致的禁忌回归（对比 $E[X_i^2 \mid Z_i]$ 与 $(E[X_i \mid Z_i])^2$）？正确的 2SLS 做法是什么？
3. 严格证明 **Wooldridge (2010) Procedure 18.1 三步工具法**（第一步跑 Probit 得到 $\hat{p}_i$；第二步**不是把 $\hat{p}_i$ 直接当解释变量做 OLS，而是将 $\hat{p}_i$ 作为 $D_i$ 的排除性工具变量，对原始 $D_i$ 执行标准线性 2SLS**）：为什么即使第一步 Probit 模型完全误设，该估计量依然 **100% 渐近一致**，且在 Probit 近似正确时渐近效率优于直接用 $Z_i$ 做线性 2SLS？

---

## Q034 · 禁忌回归（Probit 拟合概率直代 OLS）偏误 vs 标准线性 2SLS 与 Wooldridge 18.1 工具法实算对比

- **所属章节**：Chap 4 内生性、工具变量与Bartik Shift-Share | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q034_forbidden_reg.csv` (`datasets/Q034_forbidden_reg.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`beta_ols`（有偏OLS中D的系数）、`beta_forbidden`（禁忌回归中p_hat_probit的OLS系数）、`gamma_w_forbidden`（禁忌回归中被污染的w系数）、`beta_2sls_linear`（标准线性2SLS(IV=z)系数）、`se_2sls_linear`（标准线性2SLS的HC1标准误）、`beta_wooldridge_iv`（Wooldridge法2SLS(IV=p_hat)系数）、`se_wooldridge_iv`（Wooldridge法2SLS的HC1标准误）

【二元内生变量禁忌回归 vs Wooldridge 工具法实证对比题 · Chap 4】请读取数据集 `studio/eval/fe100/datasets/Q034_forbidden_reg.csv`（$N = 900$ 家企业截面数据，字段含：企业绩效 `y`、二元内生数字化转型决策 `D` 0/1、外生工具变量 `z`、外生控制变量 `w`，以及第一阶段由非线性 `Probit(D ~ z)` 算出的拟合概率 `p_hat_probit`）。请依次估计以下四种模型（统一使用 HC1 异方差稳健标准误）并报告精确指标（括号内为标准键名 key）：
1. **有偏基准 OLS**：直接回归 $\text{y} \sim \text{D} + \text{w}$，报告 `D` 的 OLS 系数（`beta_ols`）。
2. **禁忌回归（The Forbidden Regression）**：错误地将第一阶段非线性 Probit 拟合概率 `p_hat_probit` 直接替代 `D` 放入第二阶段做普通 OLS $\text{y} \sim \text{p\_hat\_probit} + \text{w}$，报告 `p_hat_probit` 的系数（`beta_forbidden`）及此时控制变量 `w` 的系数（`gamma_w_forbidden`）。
3. **标准线性 2SLS**：以 `z` 作为 `D` 的排除性工具变量，对原始 `D`（控制 `w`）执行线性 2SLS，报告 `D` 的 2SLS 系数（`beta_2sls_linear`）及其 HC1 标准误（`se_2sls_linear`）。
4. **Wooldridge Procedure 18.1 两阶段工具法**：将同一个存在设定遗漏/非线性误设的 `p_hat_probit` 改为 `D` 的排除性工具变量，对原始 `D`（控制 `w`）执行标准线性 2SLS，报告 `D` 的系数（`beta_wooldridge_iv`）及其 HC1 标准误（`se_wooldridge_iv`）。
5. 对比四种估计结果说明：为何同样面对存在第一阶段误设（仅对 `z` 做 Probit 且真实响应含依从上限）的 `p_hat_probit`，将其直接代入第二阶段 OLS 的禁忌回归使 `D` 与外生控制变量 `w` 双双严重偏误，而将其作为排除性工具变量跑线性 2SLS（Wooldridge 法）却能完全免疫第一阶段误设并保持渐近一致？

---

## Q035 · IV 有限样本有偏性定理、DWH 控制函数内生性检验等价性及无效工具变量下的假阴性反例

- **所属章节**：Chap 4 内生性、工具变量与Bartik Shift-Share | **题型**：`理论推导与识别排雷题`

【工具变量有限样本性质与 DWH 内生性检验失灵理论题 · Chap 4】围绕第四章 P18、P28–31 关于 IV 估计量性质与内生性检验（Hausman / Durbin-Wu-Hausman 控制函数法）的核心警示，完成以下严格数学证明：
1. **外生工具变量下 IV 在有限样本中依然有偏（Finite-Sample Bias of IV）**：设简单模型 $y_i = \beta x_i + u_i$，工具变量 $z_i$ 满足严格外生 $E[u \mid Z] = 0$，但解释变量存在内生性 $E[u_i \mid x_i] \neq 0$（即第一阶段 $x_i = \pi z_i + v_i$ 中 $\operatorname{Cov}(u_i, v_i) = \sigma_{uv} \neq 0$）。写出 $\hat{\beta}_{\text{IV}} - \beta = \frac{\sum z_i u_i}{\sum z_i x_i}$，严格证明为何尽管分子条件期望 $E[\sum z_i u_i \mid Z] = 0$，但比率的有限样本期望 $E[\hat{\beta}_{\text{IV}} - \beta \mid Z] \neq 0$（不能将期望算子直接拆进分子分母！），并说明大样本下为何又能保证一致性 $\operatorname{plim}\,\hat{\beta}_{\text{IV}} = \beta$。
2. **Wooldridge DWH 控制函数回归原理**：写出第一阶段残差代入法 $y_i = \beta_0 + \beta_1 x_i + \gamma' w_i + \delta \hat{v}_i + e_i$ 的操作步骤，通过 Frisch-Waugh-Lovell 定理证明该辅助回归中 $x_i$ 的 OLS 估计系数为何在数值上**恒等于 2SLS 估计量 $\hat{\beta}_{1,\text{2SLS}}$**，且检验 $H_0: \delta = 0$ 等价于检验 $\operatorname{plim}(\hat{\beta}_{\text{2SLS}} - \hat{\beta}_{\text{OLS}}) = 0$。
3. **无效工具变量下 DWH 检验彻底失灵的精确代数反例（Ch4 P29 警示）**：设真实存在严重内生性 $\operatorname{Cov}(x, u) \neq 0$，但研究者选用的工具变量 $z$ 本身也违背排他性约束（$\operatorname{Cov}(z, u) \neq 0$）。推导 $\operatorname{plim}(\hat{\beta}_{\text{IV}} - \hat{\beta}_{\text{OLS}}) = 0$ 的精确充要条件，构造一组具体协方差数值反例使 OLS 与 IV 同时严重有偏却令 DWH 检验统计量渐近收敛于 0（严重假阴性），并同时指出另一种情况（真实 $x$ 完全外生但 $z$ 内生）下 DWH 如何产生假阳性！

---

## Q036 · DWH 内生性检验在有效 IV vs 同源污染强相关无效 IV 下的假阴性失灵实证验证

- **所属章节**：Chap 4 内生性、工具变量与Bartik Shift-Share | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q036_dwh_trap.csv` (`datasets/Q036_dwh_trap.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`beta_ols`（基准OLS中x的系数）、`beta_2sls_valid`（有效工具z_valid的2SLS系数）、`f_stage1_valid`（z_valid第一阶段F统计量）、`dwh_f_valid`（z_valid下DWH内生性检验F值）、`beta_2sls_bad`（污染工具z_contaminated的2SLS系数）、`f_stage1_bad`（z_contaminated第一阶段F统计量）、`dwh_f_bad`（z_contaminated下DWH检验F值）、`dwh_p_bad`（z_contaminated下DWH检验p值）

【DWH 内生性检验失灵陷阱实证题 · Chap 4】请读取数据集 `studio/eval/fe100/datasets/Q036_dwh_trap.csv`（$N = 800$ 家企业截面数据，字段含：因变量 `y`、内生解释变量 `x`、外生控制变量 `w`，以及两个备选工具变量 `z_valid` 与 `z_contaminated`）。请统一采用 HC1 稳健标准误执行以下估计与检验，并报告精确指标（括号内为标准键名 key）：
1. 估计基准 OLS 模型 $\text{y} \sim \text{x} + \text{w}$，报告 `x` 的 OLS 系数（`beta_ols`）。
2. 以 `z_valid` 作为排除性工具变量执行 2SLS（控制 `w`）及 Durbin-Wu-Hausman（DWH）控制函数内生性检验：报告 `x` 的 2SLS 系数（`beta_2sls_valid`）、第一阶段 $F$ 统计量（`f_stage1_valid`）以及 DWH 内生性检验 $F$ 统计量（`dwh_f_valid`）。
3. 改以 `z_contaminated` 作为排除性工具变量执行 2SLS（控制 `w`）及 DWH 内生性检验：报告 `x` 的 2SLS 系数（`beta_2sls_bad`）、第一阶段 $F$ 统计量（`f_stage1_bad`）、DWH 内生性检验 $F$ 统计量（`dwh_f_bad`）及其 $p$ 值（`dwh_p_bad`）。
4. 剖析一个极具迷惑性的审稿现象：使用 `z_contaminated` 时第一阶段 $F$ 统计量极高（远超 100，绝非弱工具变量！），且 DWH 检验给出 $p > 0.25$ 无法拒绝外生性原假设。如果某作者据此声称「DWH 检验不显著证明 `x` 不存在内生性，OLS 估计结果无偏可靠」，错在哪里？

---

## Q037 · 异方差聚类下的伪强工具陷阱：古典 F vs Olea-Pflueger 有效 F 与 Anderson-Rubin 弱工具稳健置信集

- **所属章节**：Chap 4 内生性、工具变量与Bartik Shift-Share | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q037_weak_iv_cluster.csv` (`datasets/Q037_weak_iv_cluster.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`f_stage1_classical`（错误同方差第一阶段F统计量）、`beta_2sls`（2SLS点估计系数）、`se_2sls_cluster`（2SLS聚类稳健标准误）、`effective_f_cluster`（Olea-Pflueger聚类稳健有效F统计量）、`ar_f_at_zero`（Anderson-Rubin在β=0处的F统计量）、`ar_p_at_zero`（Anderson-Rubin在β=0处的p值）

【弱工具变量 Olea-Pflueger 有效 F 与 Anderson-Rubin 稳健推断实证题 · Chap 4】请读取数据集 `studio/eval/fe100/datasets/Q037_weak_iv_cluster.csv`（$N = 800$ 家企业嵌套于 $G = 40$ 个地区聚类 `cluster_id`，字段含：因变量 `y`、内生变量 `x`、地区主导工具变量 `z`、外生控制变量 `w`）。某作者忽略地区聚类结构，仅查看普通同方差第一阶段 $F$ 统计量发现 $F > 12 > 10$，便宣称「通过 Stock-Yogo 弱工具变量检验，属于强工具变量」。请执行聚类稳健弱 IV 诊断予以驳斥，并报告以下精确数值（括号内为标准键名 key）：
1. 在未聚类的经典同方差设定（`seType = 'classical'`）下，第一阶段 $F$ 统计量为多少（`f_stage1_classical`）？
2. 在正确的按 `cluster_id`（$G = 40$ 个聚类，自由度 $df = 39$）聚类稳健设定下，报告 `x` 的 2SLS 点估计系数（`beta_2sls`）、聚类稳健标准误（`se_2sls_cluster`）、**Olea & Pflueger (2013) 聚类稳健有效 $F$ 统计量**（`effective_f_cluster`），以及检验 $H_0: \beta_x = 0$ 的 **Anderson-Rubin (1949) 弱工具稳健 $F$ 统计量**（`ar_f_at_zero`）及其 $p$ 值（`ar_p_at_zero`）。
3. 对照 Stock-Yogo 同方差临界值（$16.38$）与 Olea-Pflueger 有效 $F$ 临界值（$23.11$）及经验红线 $10$，如实判定该模型是否存在严重弱工具变量问题；计算并说明此时聚类稳健 **Anderson-Rubin 95% 置信集**的几何形态（为何不再是常规有界闭区间，或与常规 Wald 区间 $\hat{\beta} \pm t_{0.025,39} \cdot SE$ 有何本质差异）。

---

## Q038 · Bound-Jaeger-Baker (1995) 多弱工具过拟合偏误与 Anderson-Rubin 置信集无界 vs 空集(∅)几何定理

- **所属章节**：Chap 4 内生性、工具变量与Bartik Shift-Share | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`many_weak_rel_bias`（Kz=22,μ²=10时2SLS相对OLS偏误比）、`ar_quad_a2_coef`（B=1.5时AR不等式二次项系数a2）、`chi2_df2_crit95`（自由度为2的95%卡方临界值）

【多弱工具过拟合偏误与 Anderson-Rubin 无界/空集置信集证明题 · Chap 4】结合第四章 P33 引用的 Bound, Jaeger & Baker (1995 *JASA*) 经典文献与弱工具稳健 Anderson-Rubin (AR) 置信集理论，完成以下严格推导与解析计算：
1. **多弱工具第一阶段过拟合偏误（Many Weak Instruments Bias）**：为什么在第一阶段拼凑大量微弱工具变量（如用地区虚拟变量与各种滞后项交乘凑出几十个弱 IV，令表面第一阶段 $R^2$ 上升），不仅不能改善识别，反而会把 2SLS 点估计严重拉向有偏的 OLS？在正态同方差多工具（工具个数 $K_z \ge 3$，总集中参数 $\mu^2 = \Pi' Z'Z \Pi / \sigma_v^2$）渐近框架下，已知 2SLS 相对 OLS 的有限样本相对偏误近似为 $\frac{\text{Bias}(\hat{\beta}_{\text{2SLS}})}{\text{Bias}(\hat{\beta}_{\text{OLS}})} \approx \frac{K_z - 2}{\mu^2 + K_z - 2}$。请精确计算当 $K_z = 22,\; \mu^2 = 10$ 时 2SLS 继承 OLS 偏误的比例（键名 `many_weak_rel_bias`）。
2. **单工具（$K_z = 1$）AR 95% 置信集化为无界集合的充要条件**：设单位正交化单工具 $z$（$z'z = 1$）同方差误差方差已知为 $s^2 = 1.0$，记 $A = z'y,\; B = z'x$，则检验 $H_0: \beta = \beta_0$ 的 AR 统计量满足 $AR(\beta_0) = \frac{(A - \beta_0 B)^2}{s^2} \le c_{0.95}$（其中 $c_{0.95} = \chi^2_{0.95}(1) = 3.841459$）。将其整理为关于 $\beta_0$ 的二次不等式 $a_2 \beta_0^2 - 2 a_1 \beta_0 + a_0 \le 0$，写出二次项系数 $a_2$ 的表达式，证明 **AR 置信集无界当且仅当第一阶段 $F = B^2/s^2 \le c_{0.95}$**，并代入 $B = 1.5, s^2 = 1.0$ 计算精确的 $a_2$ 值（键名 `ar_quad_a2_coef`）。
3. **过度识别（$K_z \ge 2$）下 AR 95% 置信集退化为「空集（$\emptyset$）」的充要条件与审稿诊断**：当工具变量个数 $K_z = 2 > 1$ 时（$\chi^2_{0.95}(2) = 5.991465$，键名 `chi2_df2_crit95`），证明 $\min_{\beta_0 \in \mathbb{R}} AR(\beta_0)$ 恰好与连续更新 GMM（LIML/CUE）过度识别 $J$ 统计量等价；当两个工具变量排他性严重冲突导致 $\min_{\beta_0} AR(\beta_0) = 9.50 > 5.991465$ 时，AR 95% 置信集是什么？初学者若把空集或极窄假象错当成“参数估计极其精确”，错在哪里？

---

## Q039 · 聚类稳健两步 GMM Hansen J 检验 vs 经典同方差 Sargan nR² 检验及过度识别非唯一指认铁律

- **所属章节**：Chap 4 内生性、工具变量与Bartik Shift-Share | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q039_sargan_vs_hansenj.csv` (`datasets/Q039_sargan_vs_hansenj.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`beta_iv_z1z2`（工具组(z1,z2)的2SLS系数）、`sargan_z1z2`（工具组(z1,z2)同方差Sargan统计量）、`hansen_j_z1z2`（工具组(z1,z2)聚类稳健Hansen J统计量）、`beta_iv_z1z3`（工具组(z1,z3)的2SLS系数）、`sargan_z1z3`（工具组(z1,z3)同方差Sargan统计量）、`sargan_p_z1z3`（工具组(z1,z3)同方差Sargan p值）、`hansen_j_z1z3`（工具组(z1,z3)聚类稳健Hansen J统计量）、`hansen_p_z1z3`（工具组(z1,z3)聚类稳健Hansen J p值）

【过度识别检验 Sargan vs 聚类稳健 Hansen J 实证对比题 · Chap 4】请读取数据集 `studio/eval/fe100/datasets/Q039_sargan_vs_hansenj.csv`（$N = 1000$ 家企业分布于 $G = 50$ 个行业-地区聚类 `cluster_id`，字段含：因变量 `y`、内生解释变量 `x`、外生控制变量 `w` 以及三个候选工具变量 `z1, z2, z3`）。请按 `cluster_id` 聚类分别估计两组过度识别 2SLS 模型（$m = 2$ 个工具变量、$r = 1$ 个内生变量，过度识别自由度 $m - r = 1$），同时对比经典同方差 **Sargan (1958) $nR^2$ 统计量**与**聚类稳健两步最优 GMM Hansen (1982) $J$ 统计量**，报告以下精确指标（括号内为标准键名 key）：
1. **工具组 A `(z1, z2)`**：报告 `x` 的 2SLS 估计系数（`beta_iv_z1z2`）、经典同方差 Sargan 统计量（`sargan_z1z2`）以及聚类稳健 Hansen $J$ 统计量（`hansen_j_z1z2`）。当两者均在 0.1% 水平强烈拒绝原假设时，能否仅凭统计检验断定「究竟是 `z1` 无效、`z2` 无效，还是两者都无效」？
2. **工具组 B `(z1, z3)`**：报告 `x` 的 2SLS 估计系数（`beta_iv_z1z3`）、经典同方差 Sargan 统计量（`sargan_z1z3`）及其 $p$ 值（`sargan_p_z1z3`）、以及聚类稳健 Hansen $J$ 统计量（`hansen_j_z1z3`）及其 $p$ 值（`hansen_p_z1z3`）。
3. 解释为何在工具组 B `(z1, z3)` 上，经典同方差 Sargan $nR^2$ 给出了 $p < 0.005$ 的显著拒绝警报，而聚类稳健 Hansen $J$ 却给出 $p > 0.20$ 完全不拒绝？阐明面板/群组聚类实证中严禁使用同方差 Sargan 替代聚类稳健 Hansen $J$ 的计量原理。

---

## Q040 · Bartik Shift-Share IV 与 Borusyak-Hull-Jaravel (2021) ssaggregate 冲击层机器精度等价实算

- **所属章节**：Chap 4 内生性、工具变量与Bartik Shift-Share | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q040_bartik_cities.csv` (`datasets/Q040_bartik_cities.csv`)、`Q040_bartik_shocks.csv` (`datasets/Q040_bartik_shocks.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`beta_location`（城市层面加权2SLS点估计）、`beta_shock`（BHJ行业冲击层加权IV点估计）、`abs_equiv_diff`（城市层与冲击层点估计绝对差）、`se_location_hc1`（传统城市层HC1标准误）、`se_bhj_shock`（BHJ冲击层暴露稳健标准误）、`se_inflation_ratio`（BHJ标准误相对城市HC1膨胀比）、`effective_shocks`（逆HHI有效行业冲击数）

【Bartik 份额转移工具变量与 BHJ (2021) 冲击层等价定理实证题 · Chap 4】请读取两张关联数据表：
- T1 `studio/eval/fe100/datasets/Q040_bartik_cities.csv`（$L = 100$ 个地级市截面数据：`city_id` 城市代码、`emp_weight` 基期就业权重 $e_\ell$、因变量 `y`、内生变量 `x`、城市控制变量 `w_ctrl`，以及基期 16 个行业的就业份额列 `ind_01`–`ind_16`，满足 $\sum_{n=1}^{16} s_{\ell n} = 1$）；
- T2 `studio/eval/fe100/datasets/Q040_bartik_shocks.csv`（$K = 16$ 个行业的全国外生增长冲击 `industry`, `g_shock` $g_n$）。
请严格按照第四章 P35–38 讲授的 Bartik (1991) 构造与 **Borusyak, Hull & Jaravel (2021 *ReStud*) `ssaggregate` 行业冲击层等价定理**完成双重估计并报告精确数值（括号内为标准键名 key）：
1. **城市层面加权 2SLS**：构造城市 Bartik 工具变量 $Z_\ell = \sum_{n=1}^{16} s_{\ell n} g_n$，以 `emp_weight` ($e_\ell$) 为回归权重、控制 `w_ctrl`，用 $Z_\ell$ 工具化 `x` 估计城市层面加权 2SLS，报告点估计系数 $\hat{\beta}_{\text{location}}$（`beta_location`）与传统城市层面异方差稳健标准误（`se_location_hc1`）。
2. **BHJ (2021) 行业冲击层聚合 IV 回归**：先对城市层 `y` 与 `x` 关于 `[1, w_ctrl]` 做权重为 $e_\ell$ 的 Frisch-Waugh-Lovell 加权正交残差化得 $(y_\ell^\perp, x_\ell^\perp)$，再按公式 $\bar{v}_n = \frac{\sum_{\ell=1}^{100} e_\ell s_{\ell n} v_\ell^\perp}{s_n}$ 与行业总暴露权重 $s_n = \sum_{\ell=1}^{100} e_\ell s_{\ell n}$ 聚合至 $K = 16$ 个行业样本，在行业层以 $s_n$ 为权重用 $g_n$ 工具化 $\bar{x}_n$ 回归 $\bar{y}_n$。报告冲击层点估计系数 $\hat{\beta}_{\text{shock}}$（`beta_shock`）、两层面点估计绝对差 $|`beta_location` - `beta_shock`|$（`abs_equiv_diff`）、暴露稳健冲击层 BHJ 标准误（`se_bhj_shock`）、标准误膨胀倍数 `se_bhj_shock / se_location_hc1`（`se_inflation_ratio`）以及基于行业权重赫芬达尔指数倒数 $1 / \sum (s_n / \sum s_m)^2$ 计算的有效行业冲击数（`effective_shocks`）。
3. 解释为何两个不同观测维度（$L=100$ 个城市 vs $K=16$ 个行业）的点估计能达到 $10^{-12}$ 机器精度恒等，以及为何传统城市层面 HC1 标准误在 $K \ll L$ 时严重低估真实不确定性！

---

## Q041 · 独立混合横截面 DoD（Kiel & McClain 垃圾焚烧炉样本构成漂移偏误）vs 追踪面板 DID 实算对比

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q041_pooled_dod.csv` (`datasets/Q041_pooled_dod.csv`)、`Q041_panel_did.csv` (`datasets/Q041_panel_did.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`beta_dod_naive`（混合截面未控制特征朴素DoD系数）、`p_dod_naive`（混合截面朴素DoD的p值）、`beta_dod_controlled`（混合截面控制面积房龄后DoD系数）、`beta_panel_did`（追踪面板TWFE的DID系数）、`se_panel_did`（追踪面板TWFE聚类标准误）、`beta_panel_fd`（追踪面板带截距一阶差分系数）

【混合横截面 DoD 样本构成偏误 vs 追踪面板 DID 实证题 · Chap 5】对应第五章 S8–19 精讲的 Kiel & McClain (1995) 垃圾焚烧炉选址与周边房价（千元）案例，请读取两套数据结构截然不同的数据表：
- T1 `studio/eval/fe100/datasets/Q041_pooled_dod.csv`（**独立混合横截面 Pooled Cross-Section**，$N = 320$ 套不同成交房屋：1978 年动工前 160 套 + 1981 年运营后另一批成交的 160 套，字段含 `year, y81, nearinc, y81_nearinc, rprice, area, house_age`）；
- T2 `studio/eval/fe100/datasets/Q041_panel_did.csv`（**平衡追踪面板 Panel Data**，同一批 140 套住宅在 1978 与 1981 年的重复观测共 $N = 280$ 行，字段含 `house_id, year, y81, nearinc, y81_nearinc, rprice`）。
请执行以下回归并报告核心数值（括号内为标准键名 key）：
1. 在混合横截面 T1 上，先估计未控制房屋特征的朴素双重差分 $\text{rprice} \sim \text{y81\_nearinc} + \text{y81} + \text{nearinc}$（HC1 标准误），报告交互项 `y81_nearinc` 的系数（`beta_dod_naive`）及其双侧 $p$ 值（`p_dod_naive`）；随后加入房屋面积 `area` 与房龄 `house_age` 重估，报告控制样本构成差异后的 `y81_nearinc` 系数（`beta_dod_controlled`）。
2. 在追踪面板 T2 上，估计双向固定效应面板 DID（控制房屋固定效应 `house_id` 与年份固定效应 `year`，按 `house_id` 聚类标准误），报告 `y81_nearinc` 的净因果效应系数（`beta_panel_did`）与聚类标准误（`se_panel_did`）；再对 T2 做带常数截距的一阶差分回归 $\Delta \text{rprice}_i = \alpha_1 + \alpha_2 \Delta(\text{y81\_nearinc}_i) + \Delta u_i$，报告一阶差分估计系数 $\hat{\alpha}_2$（`beta_panel_fd`）。
3. 为什么在独立混合横截面 T1 中，不控制 `area` 与 `house_age` 会导致垃圾焚烧炉的负向邻避效应几乎消失（样本构成漂移 Composition Shift），而在追踪面板 T2 中即便完全没有面积和地段变量也能精准识别真实负效应？

---

## Q042 · 两期平衡面板 (T=2) 固定效应与一阶差分严格代数恒等定理（β̂_FE ≡ β̂_FD）及 T≥3 分化机理

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`理论推导与识别排雷题`

【面板数据 T=2 时 FE ≡ FD 严格恒等证明题 · Chap 5】第五章 S25 核心定理指出：「在两期（$T = 2$）平衡面板中，组内固定效应（Within FE）估计量与一阶差分（First-Difference, FD）估计量在数值上严格恒等！」请给出完整的代数证明与边界辨析：
1. **单向个体固定效应 vs 无截距一阶差分的代数恒等证明**：设 $T = 2$ 面板模型为 $y_{it} = \alpha_i + x_{it}'\beta + u_{it}$（$i = 1, \dots, N;\; t = 1, 2$，$x_{it}$ 为 $K \times 1$ 时变解释变量向量）。写出每个个体两期的组内去均值向量 $\ddot{x}_{i1} = x_{i1} - \bar{x}_i$ 与 $\ddot{x}_{i2} = x_{i2} - \bar{x}_i$（其中 $\bar{x}_i = \frac{x_{i1}+x_{i2}}{2}$）关于一阶差分向量 $\Delta x_{i2} = x_{i2} - x_{i1}$ 的精确表达式，代入多变量矩阵公式 $\hat{\beta}_{\text{FE}} = \left(\sum_{i=1}^N \sum_{t=1}^2 \ddot{x}_{it}\ddot{x}_{it}'\right)^{-1} \left(\sum_{i=1}^N \sum_{t=1}^2 \ddot{x}_{it}\ddot{y}_{it}\right)$，逐步推导出 $\hat{\beta}_{\text{FE}} \equiv \hat{\beta}_{\text{FD}}$，并同时核对两者的经典同方差标准误（注意 FE 残差自由度 $2N - N - K = N - K$ 与 FD 残差自由度 $N - K$）是否也严格相等！
2. **含时期虚拟变量的双向固定效应（TWFE）对应法则**：若原方程包含第二期时间固定效应 $y_{it} = \alpha_i + \delta_2 \cdot \mathbf{1}(t=2) + x_{it}'\beta + u_{it}$，在 $T=2$ 时一阶差分回归必须如何设定才能与双向固定效应（Entity + Time FE）保持严格恒等？若一阶差分漏加常数截距项会导致什么错误？
3. **当 $T \ge 3$ 或存在样本权重/非平衡缺失时恒等性为何打破**：证明当 $T = 3$ 时 $\hat{\beta}_{\text{FE}}$ 与 $\hat{\beta}_{\text{FD}}$ 对各期观测赋予了不同的线性权矩阵，不再相等；但在严格外生性 $E[u_{it} \mid X_i, \alpha_i] = 0$ 下两者是否依然同时一致？若发现 $T \ge 3$ 时 $\hat{\beta}_{\text{FE}}$ 与 $\hat{\beta}_{\text{FD}}$ 点估计相差悬殊甚至符号相反，提示违背了哪条核心假设？

---

## Q043 · T=2 机器精度 FE≡FD 验证与 T=6 随机游走扰动下 Wooldridge 自相关检验及 FD 效率反超实测

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q043_fe_fd_wooldridge.csv` (`datasets/Q043_fe_fd_wooldridge.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`beta_fe_t2`（T=2子样本FE估计系数）、`beta_fd_t2`（T=2子样本无截距FD估计系数）、`abs_diff_t2`（T=2时FE与FD系数绝对差）、`beta_fe_t6`（T=6全样本FE估计系数）、`se_fe_t6`（T=6全样本FE聚类标准误）、`beta_fd_t6`（T=6全样本FD估计系数）、`se_fd_t6`（T=6全样本FD聚类标准误）、`wooldridge_rho_de`（一阶差分残差自相关系数）、`wooldridge_f_stat`（Wooldridge检验H0:ρ=-0.5的F值）

【FE vs FD 恒等定理与多期随机游走效率反转实证题 · Chap 5】请读取数据集 `studio/eval/fe100/datasets/Q043_fe_fd_wooldridge.csv`（$N = 120$ 家企业 2019–2024 年共 $T = 6$ 期平衡面板 720 行，字段含：`firm_id`, `year`, `y`, `x`）。请分两步执行精确面板估计并报告指标（括号内为标准键名 key）：
1. **两期子样本（仅截取 `year <= 2020`，$T = 2$，共 240 行）恒等核验**：分别估计单向企业固定效应模型（控制 `firm_id` FE，按 `firm_id` 聚类标准误）与无截距一阶差分模型（`model = 'fd'`, `includeIntercept = false`，按 `firm_id` 聚类）。报告 $T=2$ 时 FE 估计系数（`beta_fe_t2`）、FD 估计系数（`beta_fd_t2`）以及两者绝对差值（`abs_diff_t2`）。
2. **全样本六期面板（2019–2024，$T = 6$，共 720 行）效率反转与 Wooldridge (2002) 检验**：在全样本上重新估计单向企业固定效应模型与无截距一阶差分模型（均按 `firm_id` 聚类），并对一阶差分残差 $\Delta \hat{e}_{it}$ 对其滞后一期 $\Delta \hat{e}_{i,t-1}$ 回归执行 **Wooldridge (2002) 面板序列相关检验**（检验原误差 i.i.d. 对应的原假设 $H_0: \rho_{\Delta e} = -0.5$）。报告 $T=6$ 时 FE 系数（`beta_fe_t6`）及其企业聚类标准误（`se_fe_t6`）、FD 系数（`beta_fd_t6`）及其企业聚类标准误（`se_fd_t6`）、一阶差分残差自相关系数 $\hat{\rho}_{\Delta e}$（`wooldridge_rho_de`）以及检验 $H_0: \rho_{\Delta e} = -0.5$ 的 Wooldridge $F$ 统计量（`wooldridge_f_stat`）。
3. 结合实算的 `wooldridge_rho_de` 接近 $0$（强烈拒绝 $-0.5$）以及 `se_fd_t6 < se_fe_t6` 的实证事实，阐述为何在此数据生成机制下一阶差分（FD）严格比组内固定效应（FE）更有效！

---

## Q044 · T>2 差分误差 -0.5 自相关证明与随机效应（RE）复合误差等相关性及 GLS 准去均值因子 θ 极限推导

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`iid_diff_autocorr`（i.i.d.原误差下一阶差分误差自相关系数）、`re_icc_rho`（随机效应复合误差组内相关系数ρ）、`re_gls_theta`（RE-GLS准去均值权重θ）

【面板 FE/FD 效率边界与随机效应 GLS 准去均值推导题 · Chap 5】围绕第五章 S25 与 S31–34 的随机效应（Random Effects, RE）GLS 矩阵原理，完成以下严格数学证明与解析计算：
1. 设面板模型 $y_{it} = \alpha_i + \beta x_{it} + e_{it}$（$T \ge 3$），假设特质误差满足球形独立同分布 $e_{it} \stackrel{\text{i.i.d.}}{\sim} (0, \sigma_e^2)$。严格推导相邻两期一阶差分误差 $\Delta e_{it} = e_{it} - e_{i,t-1}$ 与 $\Delta e_{i,t-1} = e_{i,t-1} - e_{i,t-2}$ 的方差、协方差及一阶自相关系数 $\operatorname{Corr}(\Delta e_{it}, \Delta e_{i,t-1})$（报告精确数值，键名 `iid_diff_autocorr`），解释为何这导致 $T \ge 3$ 时 FD 丧失 BLUE 性质。
2. 在随机效应模型 $y_{it} = \beta_0 + \beta_1 x_{it} + u_i + e_{it}$ 中（假设 $u_i \perp X_i,\; u_i \sim \text{IID}(0, \sigma_u^2),\; e_{it} \sim \text{IID}(0, \sigma_e^2)$ 且 $u_i \perp e_{it}$），记复合误差为 $\varepsilon_{it} = u_i + e_{it}$。严格证明为何混合 OLS 不再有效：推导同一企业不同年份 $t \neq s$ 的复合误差协方差 $\operatorname{Cov}(\varepsilon_{it}, \varepsilon_{is})$ 与组内相关系数（Intraclass Correlation, $\rho = \operatorname{Corr}(\varepsilon_{it}, \varepsilon_{is})$）。
3. 写出平衡面板（期数 $T$）消除上述组内等相关的 GLS **准去均值（Quasi-Demeaning）变换** $y_{it}^* = y_{it} - \theta \bar{y}_i,\; x_{it}^* = x_{it} - \theta \bar{x}_i$ 中权重因子 $\theta = 1 - \sqrt{\frac{\sigma_e^2}{\sigma_e^2 + T\sigma_u^2}}$ 的三个边界极限：（i）$\sigma_u^2 = 0$ 时 $\theta$ 取何值、RE 退化为什么估计量？（ii）$T \to \infty$ 或 $\sigma_u^2 / \sigma_e^2 \to \infty$ 时 $\theta$ 趋于何值、RE 收敛于什么估计量？最后代入 $\sigma_u = 1.5,\; \sigma_e = 1.0,\; T = 6$，精确计算组内相关系数 $\rho$（键名 `re_icc_rho`）与准去均值因子 $\theta$（键名 `re_gls_theta`）。

---

## Q045 · 面板模型由一般到特殊顺序决策树（Hausman → 聚类稳健 Mundlak CRE → Breusch-Pagan LM）双表实战

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q045_panel_endog_fe.csv` (`datasets/Q045_panel_endog_fe.csv`)、`Q045_panel_exog_re.csv` (`datasets/Q045_panel_exog_re.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`t1_beta_ols`（面板A混合OLS的x系数）、`t1_beta_re`（面板A随机效应RE的x系数）、`t1_beta_fe`（面板A固定效应FE的x系数）、`t1_mundlak_chi2`（面板A聚类稳健Mundlak卡方值）、`t2_hausman_chi2`（面板B经典Hausman卡方值）、`t2_mundlak_p`（面板B聚类稳健Mundlak p值）、`t2_bplm_stat`（面板B的Breusch-Pagan LM统计量）、`t2_re_rho`（面板B随机效应组内相关系数ρ）、`t2_re_theta`（面板B随机效应准去均值权重θ）

【面板模型一般到特殊顺序选择树实证题 · Chap 5】请读取两张平衡企业面板数据（均为 $N = 90$ 家企业 $\times T = 5$ 年 $= 450$ 行，字段均为 `firm_id, year, y, x, w`）：
- 面板 A（T1）：`studio/eval/fe100/datasets/Q045_panel_endog_fe.csv`；
- 面板 B（T2）：`studio/eval/fe100/datasets/Q045_panel_exog_re.csv`。
请严格执行第五章 S36「由一般到特殊（General-to-Restricted）」面板模型顺序选择树，并报告精确指标（括号内为标准键名 key）：
1. **在面板 A（T1）上**：依次估计混合 OLS、Swamy-Arora 随机效应 GLS（`model = 're'`）与个体固定效应 FE，报告 `x` 在三个模型中的估计系数：`t1_beta_ols`、`t1_beta_re`、`t1_beta_fe`，验证三者由混合偏误向真实值递进的夹逼排序（$\hat{\beta}_{\text{OLS}} > \hat{\beta}_{\text{RE}} > \hat{\beta}_{\text{FE}}$）；同时对 `(x, w)` 执行按 `firm_id` 聚类的 **Mundlak (1978) 相关随机效应（CRE）Wald $\chi^2$ 检验**，报告统计量（`t1_mundlak_chi2`）并给出面板 A 的模型选择结论。
2. **在面板 B（T2）上**：先对 `(x, w)` 执行经典 Hausman $\chi^2(2)$ 检验与聚类稳健 Mundlak CRE 检验，报告经典 Hausman $\chi^2$ 统计量（`t2_hausman_chi2`）与 Mundlak 检验 $p$ 值（`t2_mundlak_p`）；在未能拒绝随机效应原假设后，继续执行 **Breusch-Pagan (1980) LM 随机效应检验**（Stata `xttest0` 单侧 `chibar2(01)` 统计量，检验 $H_0: \sigma_u^2 = 0$），报告 BP-LM 统计量（`t2_bplm_stat`），以及面板 B 的 Swamy-Arora 随机效应组内相关系数 $\hat{\rho}$（`t2_re_rho`）与 GLS 准去均值权重 $\hat{\theta}$（`t2_re_theta`），给出面板 B 的最终模型选择结论并对比说明在面板 B 上 RE 相比 FE 的效率优势。

---

## Q046 · Wooldridge Table 14.2 双向固定效应下工龄/年龄一次项精确共线吸收而二次项留存识别定理证明

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`理论推导与识别排雷题`

【双向固定效应年龄/工龄一次项共线吸收与二次项识别证明题 · Chap 5】第五章 S35 专门剖析了 Wooldridge 经典教材 Table 14.2（年轻男性对数工资面板回归：对比 Pooled OLS、RE 与 FE，包含受教育年限 `educ`、种族虚拟变量 `black`/`hispan`、工作经验一次项 `exper`、经验二次项 `exper^2`、工会状态 `union`、婚姻状态 `married` 及年份虚拟变量 `d81`–`d87`）。在同时控制个体固定效应 $\alpha_i$ 与年份固定效应 $\lambda_t$ 的双向固定效应（TWFE）回归中，软件自动剔除了 `educ`、`black`、`hispan` **以及随时间变化的经验一次项 `exper`**，**却完整保留并精确估出了经验二次项 `exper^2` 的系数与标准误**！许多初学者对此深感困惑：（a）`exper` 明明每年加 1 随时间变化，为什么会被固定效应剔除？（b）一次项 `exper` 都被共线剔除了，留着二次项 `exper^2` 难道不是违反了第三章“二次回归不可缺一次项”的铁律吗？请给出严格代数证明：
1. 对样本期内无间断持续就业的个体（$\text{exper}_{i,t} = e_{i,0} + (t - t_0)$，其中 $e_{i,0}$ 为个体在起始基期 $t_0$ 的初始工龄，或上市公司持续存续年限 $\text{Age}_{i,t} = t - \text{IPOYear}_i$），从线性子空间张成角度严格证明为何一次项 $\text{exper}_{i,t}$ 与 $\{\alpha_i\} \cup \{\lambda_t\}$ 发生 **100% 精确多重共线性**！
2. 展开二次项 $\text{exper}_{i,t}^2 = [e_{i,0} + (t - t_0)]^2$（或计算一阶差分 $\Delta \text{exper}_{i,t}^2$ 再减去同年份均值），严格证明**哪一个交叉项提供了既不随个体恒定、也不随年份同幅移动的二维交互变异**，从而令二次项系数 $a$ 在 TWFE 下完全可识别！
3. 证明保留 $\alpha_i + \lambda_t + a \cdot \text{exper}_{i,t}^2$ **并未违背**第三章“不可人为约束一次项为 0”的原则（提示：真实一次项系数 $b$ 去了哪里？在此模型下能否单独解出工龄在某一具体资历点 $e^*$ 处的边际回报率 $b + 2a e^*$？为什么？）。

---

## Q047 · Wooldridge Table 14.2 双向固定效应一次项共线吸收实证核验与 Within/Between/Overall 三类面板 R²

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q047_twfe_exper_r2.csv` (`datasets/Q047_twfe_exper_r2.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`re_within_r2`（RE模型的Within R2）、`re_between_r2`（RE模型的Between R2）、`re_overall_r2`（RE模型的Overall R2）、`fe1way_within_r2`（单向个体FE的Within R2）、`twfe_dropped_vars_count`（双向FE自动共线剔除变量个数）、`twfe_beta_exper2`（双向FE中exper2精确识别系数）、`twfe_se_exper2`（双向FE中exper2聚类标准误）、`twfe_beta_union`（双向FE中union_d系数）

【TWFE 共线吸收核验与 Within/Between/Overall 三类面板 R² 实证题 · Chap 5】请读取数据集 `studio/eval/fe100/datasets/Q047_twfe_exper_r2.csv`（仿照第五章 S35 Wooldridge Table 14.2 结构的 $N = 100$ 名经理人 2019–2024 年共 $T = 6$ 期持续追踪薪酬面板 600 行，字段含：`person_id`、`year`、对数薪酬 `lwage`、受教育年限 `educ`、工作资历一次项 `exper`、资历平方项 `exper2`、工会/协会虚拟变量 `union_d`、部门业绩 `roa_perf`）。请依次估计三种面板设定（均按 `person_id` 聚类标准误）并精确报告核心指标（括号内为标准键名 key）：
1. **Swamy-Arora 随机效应 GLS 模型（`model = 're'`，含全部五个解释变量 `exper2, educ, exper, union_d, roa_perf`）**：验证不随时间变化的 `educ` 在 RE 中可被识别，并完整报告第五章 S26 & S38 定义的三类面板拟合优度：**Within $R^2$**（`re_within_r2`）、**Between $R^2$**（`re_between_r2`）与 **Overall $R^2$**（`re_overall_r2`）。
2. **单向个体固定效应模型（仅控制 `person_id` FE，不控制年份 FE）**：报告该单向个体 FE 模型的组内拟合优度 Within $R^2$（`fe1way_within_r2`），并观察此时一次项 `exper` 是否被剔除、为什么？
3. **双向固定效应模型（TWFE，同时控制 `person_id` FE 与 `year` FE）**：报告在 5 个原始解释变量（`educ, exper, exper2, union_d, roa_perf`）中因严格多重共线性被自动吸收剔除的变量个数（`twfe_dropped_vars_count`），以及留存可识别的二次项 `exper2` 回归系数（`twfe_beta_exper2`）、聚类标准误（`twfe_se_exper2`）和 `union_d` 系数（`twfe_beta_union`）。

---

## Q048 · xtsum 组内/组间方差分解与 Zhou (2001 JFE) 慢变量企业固定效应功效丧失与衰减放大实测

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q048_xtsum_zhou2001.csv` (`datasets/Q048_xtsum_zhou2001.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`sd_overall`（mng_own总标准差）、`sd_between`（mng_own组间标准差）、`sd_within`（mng_own组内标准差）、`within_var_share`（mng_own组内方差占比(小数)）、`beta_pooled_ols`（混合OLS中mng_own系数）、`beta_re`（随机效应RE中mng_own系数）、`beta_firm_fe`（企业固定效应FE中mng_own系数）、`p_firm_fe`（企业固定效应FE中mng_own双侧p值）

【xtsum 方差分解与 Zhou (2001 JFE) 慢变量固定效应陷阱实证题 · Chap 5】第五章 S37 重点引介了 Zhou (2001 *Journal of Financial Economics*) 对公司金融盲目滥用企业固定效应（Firm FE）的著名批判。请读取数据集 `studio/eval/fe100/datasets/Q048_xtsum_zhou2001.csv`（$N = 120$ 家上市公司 2019–2024 年共 $T = 6$ 期治理面板 720 行，字段含：`stkcd`、`year`、企业价值 `tobin_q`、管理层持股比例 `mng_own`、控制变量 `roa_ctrl`）。请完成方差分解与三模型对比（均按 `stkcd` 企业聚类标准误），明确报告以下核心数值指标（括号内为标准键名 key）：
1. 对管理层持股比例 `mng_own` 执行面板 `xtsum` 方差分解：报告全样本总标准差（`sd_overall`）、个体均值组间标准差（`sd_between`）、去均值组内标准差（`sd_within`）以及组内方差占总方差的比例 $\text{sd\_within}^2 / \text{sd\_overall}^2$（`within_var_share`，以 0–1 小数口径表示）。
2. 分别采用混合 OLS、随机效应 RE GLS 与企业固定效应 Firm FE 估计 $\text{tobin\_q} \sim \text{mng\_own} + \text{roa\_ctrl}$：报告混合 OLS 中 `mng_own` 的系数（`beta_pooled_ols`）、RE GLS 中 `mng_own` 的系数（`beta_re`）、以及企业固定效应 FE 中 `mng_own` 的系数（`beta_firm_fe`）及其双侧 $p$ 值（`p_firm_fe`）。
3. 为什么在此数据中混合 OLS 与 RE 均高度显著地识别出 $>1.10$ 的正向激励效应，而一旦加入企业固定效应，系数立刻暴跌逾 75% 且统计不再显著？结合 `within_var_share < 0.15` 的事实，深入阐释 Zhou (2001 *JFE*) 指出的「抽干横截面信号 + 极剧放大测量误差衰减偏误」双重机制（不能简单武断地把 FE 不显著一概解释为“原正向关系完全是遗漏企业固定效应造成的伪相关”！）。

---

## Q049 · Zhou (2001) 任意有限 T 下 FE vs OLS 衰减比严格推导、Hausman 非正定崩溃与 Mundlak (1978) CRE 定理

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`ols_retention_ratio`（OLS信号保留比例plim(β_OLS/β)）、`fe_retention_ratio`（FE信号保留比例plim(β_FE/β)）、`fe_attenuation_pct`（FE相对衰减偏误比例）

【慢变量固定效应衰减放大定理与 Hausman 非正定 / Mundlak CRE 理论题 · Chap 5】结合第五章 S36–37 的面板模型选择与固定效应局限，完成以下三项严格数学证明与解析计算：
1. **任意有限期 $T \ge 2$ 下慢变量 FE 衰减偏误放大定理（Zhou 2001 *JFE*）**：设真实模型为 $y_{it} = \alpha + \beta x_{it}^* + v_{it}$（假设无个体效应内生混淆 $v_{it} \perp x_{is}^*$），真实变量分解为持久组间成分与纯随机组内成分 $x_{it}^* = \mu_i + \xi_{it}$，其中 $\mu_i \stackrel{\text{i.i.d.}}{\sim} (0, \sigma_\mu^2)$，$\xi_{it} \stackrel{\text{i.i.d.}}{\sim} (0, \sigma_\xi^2)$；观测变量含独立白噪声测量误差 $x_{it} = x_{it}^* + e_{it}$，$e_{it} \stackrel{\text{i.i.d.}}{\sim} (0, \sigma_e^2)$。利用对任意有限 $T \ge 2$ 恒成立的组内期望 $E[(\xi_{it}-\bar{\xi}_i)^2] = \frac{T-1}{T}\sigma_\xi^2$ 与 $E[(e_{it}-\bar{e}_i)^2] = \frac{T-1}{T}\sigma_e^2$，在 $N \to \infty$（$T$ 固定）下严格推导出 $\operatorname{plim}\,\hat{\beta}_{\text{OLS}}$ 与 $\operatorname{plim}\,\hat{\beta}_{\text{FE}}$ 的精确闭式表达式！代入 $\sigma_\mu^2 = 0.90,\; \sigma_\xi^2 = 0.10,\; \sigma_e^2 = 0.10$，精确计算混合 OLS 的信号保留比例 $\operatorname{plim}(\hat{\beta}_{\text{OLS}}/\beta)$（键名 `ols_retention_ratio`）、固定效应 FE 的信号保留比例 $\operatorname{plim}(\hat{\beta}_{\text{FE}}/\beta)$（键名 `fe_retention_ratio`）以及 FE 的相对衰减偏误比例 $1 - \operatorname{plim}(\hat{\beta}_{\text{FE}}/\beta)$（键名 `fe_attenuation_pct`）。
2. **经典 Hausman (1978) 协方差差矩阵 $\hat{V}_{\text{FE}} - \hat{V}_{\text{RE}}$ 出现非半正定（负卡方统计量）的两大成因**：证明经典公式 $\operatorname{Var}(\hat{\beta}_{\text{FE}} - \hat{\beta}_{\text{RE}}) = \operatorname{Var}(\hat{\beta}_{\text{FE}}) - \operatorname{Var}(\hat{\beta}_{\text{RE}})$ 依赖哪一条核心渐近有效性前提？在有限样本或存在条件异方差/组内序列相关时为何该等式破裂并导致负卡方值？
3. **Mundlak (1978) / Wooldridge 相关随机效应（CRE）辅助回归定理**：在线性设定 $u_i = \psi + \bar{x}_i'\gamma + r_i$ 下将个体均值 $\bar{x}_i$ 加入随机效应/混合回归 $y_{it} = \beta_0 + x_{it}'\beta + \bar{x}_i'\gamma + r_i + e_{it}$，用 Frisch-Waugh-Lovell 定理严格证明该回归中时变变量 $x_{it}$ 的 GLS/OLS 估计量**恒等于组内固定效应估计量 $\hat{\beta}_{\text{FE}}$**，并说明检验 $H_0: \gamma = 0$ 相比经典 Hausman 检验的三大实证优势。

---

## Q050 · 高维固定效应（reghdfe）单元素组（Singletons）迭代剔除、点估计不变性与嵌套聚类标准误自由度修正

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q050_reghdfe_singletons.csv` (`datasets/Q050_reghdfe_singletons.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`n_keep_singletons`（保留单元素组时的表面观测数）、`singletons_dropped`（剔除的单元素组观测数）、`n_drop_singletons`（剔除单元素组后有效样本量）、`beta_x`（高维FE下x的回归系数）、`abs_beta_diff`（剔除前后点估计系数绝对差）、`se_keep_wrong`（错误保留单元素组的聚类标准误）、`t_keep_wrong`（错误保留单元素组的t统计量）、`se_drop_reghdfe`（剔除单元素组后的正确聚类标准误）、`t_drop_reghdfe`（剔除单元素组后的正确t统计量）

【高维固定效应 reghdfe 单元素组剔除与聚类标准误自由度实证题 · Chap 5】在现代顶刊 Stata `reghdfe`（Correia, 2015）高维固定效应面板回归中，「自动迭代剔除单元素组（Singleton Groups，即在某一维固定效应类别下仅含唯一 1 条观测的样本）」与「嵌套聚类自由度修正」是保证标准误不被人为低估的关键规范。请读取数据集 `studio/eval/fe100/datasets/Q050_reghdfe_singletons.csv`（共 260 行企业面板观测，企业 `stkcd` 嵌套于 $G = 18$ 个城市聚类 `city_id`，含企业固定效应 `stkcd` 与行业×年份交互高维固定效应 `ind_year`，其中包含 52 家在样本末年新 IPO 仅出现 1 期的新上市企业）。请对模型 $\text{y} \sim \text{x} + \text{w} + \text{FE}(\text{stkcd}) + \text{FE}(\text{ind\_year})$（按 `city_id` 城市层面聚类标准误）对比「保留单元素组（`dropSingletons = false`）」与「严格剔除单元素组（`dropSingletons = true`）」两种设定，明确报告以下核心数值指标（括号内为标准键名 key）：
1. 未剔除单元素组时的表面总观测数（`n_keep_singletons`）、被识别并剔除的单元素组观测数（`singletons_dropped`）以及严格对齐 `reghdfe` 后的真实有效识别样本量（`n_drop_singletons`）。
2. 对比两种设定下 `x` 的回归点估计系数（`beta_x`）及其绝对差值（`abs_beta_diff`），从组内去均值代数原理解释为何那 52 家新企业哪怕拥有截然不同的数据，对点估计的贡献也严格恒等于 0！
3. 报告错误保留单元素组时的城市聚类标准误（`se_keep_wrong`）与 $t$ 统计量（`t_keep_wrong`），以及严格剔除单元素组后的正确城市聚类标准误（`se_drop_reghdfe`）与 $t$ 统计量（`t_drop_reghdfe`）。从聚类夹心矩阵小样本自由度修正因子 $\frac{G}{G-1}\frac{N-1}{N - K_{\text{eff}}}$ 及嵌套固定效应吸收角度，阐明为何不剔除单元素组会虚增报告样本量并系统性低估聚类标准误（制造过度拒绝风险）！

---

## Q051 · 经典 DID 反事实潜在结果分解、非平行趋势偏误与重复截面构成变化陷阱

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`yt_pre`（试点区事前均值）、`yt_post`（试点区事后均值）、`composition_bias`（构成变化偏误）、`naive_did`（朴素DID估计值）、`bias_pct`（总偏误百分比(%)）

【经典 DID 反事实分解与重复截面构成陷阱 · Chap 5】设二期双重差分框架 $t \in \{0,1\}$，$D_i \in \{0,1\}$ 为处理组指示变量，个体潜在结果为 $(Y_{it}(1), Y_{it}(0))$。
1. 从观测期望算子出发，严格将总体样本双重差分算子 $\Delta_{\text{DID}} = (E[Y_{i1}|D_i=1] - E[Y_{i0}|D_i=1]) - (E[Y_{i1}|D_i=0] - E[Y_{i0}|D_i=0])$ 分解为「处理组平均处理效应 $\text{ATT} = E[Y_{i1}(1)-Y_{i1}(0)|D_i=1]$」与「平行趋势违背偏误项」之和；并指出当数据为**重复横截面（Repeated Cross-Sections）**而非追踪平衡面板时，组内样本构成变化（Compositional Shift）为何即使个体层面平行趋势成立也会污染 $\Delta_{\text{DID}}$。
2. 精确解析算例：某城市绿色信贷补贴于 $t=1$ 在试点区（$D=1$）实施，非试点区（$D=0$）未实施。区内企业分为高技术与传统两类，无政策时传统企业产出均值由 $t=0$ 的 $10.0$ 升至 $t=1$ 的 $12.0$，高技术企业在任一时期无政策产出均比同区传统企业恒高 $8.0$。已知：$t=0$ 时两区高技术企业占比均为 $40\%$；$t=1$ 时非试点区高技术占比仍为 $40\%$，但试点区因补贴吸引新企业迁入使高技术占比升至 $65\%$；此外试点区原有企业还受到独立基建配套拉动产生 $+1.20$ 的额外非平行趋势增长，补贴对试点区企业的真实 $\text{ATT} = 3.50$。请精确计算（保留 4 位小数，括号内为标准指标 key）：
   - 试点区事前均值（`yt_pre`）与事后观测均值（`yt_post`）；
   - 重复截面构成变化偏误（`composition_bias`）；
   - 朴素重复截面 DID 估计值（`naive_did`）及其相对真实 ATT 的总偏误百分比（`bias_pct`，按百分数数值报告，如 50.0000 表示 50%）；
3. 说明追踪平衡面板个体固定效应（Firm FE）与事前安慰剂时期检验（In-time Placebo）分别能消除或诊断上述哪一类偏误。

---

## Q052 · 双向固定效应 DID、动态事件研究联合平行趋势 Wald F 检验与 HonestDiD 敏感性击穿阈值

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q052_did_honest.csv` (`datasets/Q052_did_honest.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`did_att`（静态TWFE DID处理效应）、`did_cluster_se`（DID企业聚类标准误）、`pre_wald_f`（事前平行趋势联合Wald F）、`pre_wald_p`（事前平行趋势联合检验p值）、`es_t0_coef`（事件当期(t=0)动态效应）、`honest_breakdown_m`（HonestDiD相对幅度击穿阈值M*）

【动态事件研究联合平行趋势检验与 HonestDiD 敏感性分析 · Chap 5】数据集 `studio/eval/fe100/datasets/Q052_did_honest.csv` 记录了 120 家上市企业 2017–2025 年平衡面板（共 1080 行），字段包括：`firm_id`（企业编码）、`year`（年份）、`treat`（试点组静态哑变量，不随时间变化）、`post`（2022 年及以后为 1）、`D`（时变政策处理变量 `treat × post`）、`x1`（控制变量）与 `y`（企业全要素生产率）。请完成以下实证分析：
1. 估计控制 `x1`、企业固定效应与年份固定效应、标准误聚类到 `firm_id` 的静态双向固定效应 DID 模型，报告 `D` 的回归系数（`did_att`）与聚类稳健标准误（`did_cluster_se`）。
2. 以相对事件期 `ref = -1`（2021 年）为基期，设定窗口 `pre = 4, post = 3` 且端点归并（`binEndpoints = true`），控制 `x1` 与双向固定效应（聚类到 `firm_id`）运行动态事件研究：
   - **关键参数陷阱辨析**：说明为何调用事件研究工具时，处理指示列严禁误传静态分组列 `treat`，而必须传入时变处理状态列 `D`！
   - 报告处理前各期系数联合为零的平行趋势联合 Wald F 统计量（`pre_wald_f`）、对应 p 值（`pre_wald_p`）以及当期（`relTime = 0`）动态效应系数（`es_t0_coef`）。
3. 基于 Rambachan & Roth (2023) HonestDiD 相对幅度（Relative Magnitudes $\Delta^{RM}(\bar{M})$）敏感性分析，报告使目标期正效应置信区间首次包含 0 的击穿阈值 $M^*$（`honest_breakdown_m`），并解释经济学稳健性含义。

---

## Q053 · 交错 DID 异质性/动态处理效应负权重定理与 Goodman-Bacon 禁用对照符号反转证明

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`weight_e3`（早处理组第3期TWFE权重）、`true_att`（真实处理单元平均ATT）、`forbidden_2x2_did`（禁用对照2x2子估计值）、`forbidden_bacon_weight`（禁用对照Bacon权重）、`twfe_beta`（静态TWFE偏误估计值）

【交错 DID 负权重与 TWFE 符号反转精确证明 · Chap 5】考虑三期平衡面板 $t \in \{1,2,3\}$，包含两个规模相等的个体队列：早处理组 $E$（于 $t=2$ 进入政策，$D_{E} = (0,1,1)$）与晚处理组 $L$（于 $t=3$ 进入政策，$D_{L} = (0,0,1)$）。无干扰项且无政策潜在结果严格满足平行趋势 $Y_{it}(0) = \alpha_i + \lambda_t$，观测结果 $Y_{it} = Y_{it}(0) + \tau_{it} D_{it}$。
1. 对静态双向固定效应回归 $Y_{it} = \alpha_i + \lambda_t + \beta_{\text{TWFE}} D_{it} + e_{it}$，利用 Frisch-Waugh-Lovell 双重去均值公式 $\tilde{D}_{it} = D_{it} - \bar{D}_i - \bar{D}_t + \bar{D}$ 精确求出早处理组在第 3 期的处理效应 $\tau_{E,3}$ 所获得的线性权重 $w_{E,3} = \tilde{D}_{E,3} / \sum_{i,t}\tilde{D}_{it}^2$（`weight_e3`），证明所有处理单元权重之和为 1 但 $w_{E,3} < 0$。
2. 设政策效应随持续时间单调递增且**每一期每一组真实效应均严格为正**：首期冲击效应 $\tau_{E,2} = \tau_{L,3} = +2.0$，早处理组第 2 年累积斜坡效应 $\tau_{E,3} = +10.0$。请精确计算（保留 4 位小数）：
   - 所有已处理个体-时期单元的真实简单平均处理效应 $\text{ATT}_{\text{true}}$（`true_att`）；
   - Goodman-Bacon (2021) 分解中「晚处理组 $L$ 以已处理组 $E$ 为禁用对照（$t \in \{2,3\}$ 子窗口）」的 $2\times 2$ DID 估计值（`forbidden_2x2_did`）及其 Bacon 权重（`forbidden_bacon_weight`）；
   - 静态双向固定效应估计值 $\hat{\beta}_{\text{TWFE}}$（`twfe_beta`），解释为何所有个体真实处理效应恒正，TWFE 却给出严格负值！
3. 说明 Callaway & Sant'Anna (2021) 组别-时期平均处理效应 $ATT(g,t)$ 如何从对照组构造源头彻底根除该负权重污染。

---

## Q054 · 交错政策冲击 Goodman-Bacon 精确分解与 Callaway-Sant'Anna 异质性稳健估计实战

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q054_staggered_did.csv` (`datasets/Q054_staggered_did.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`twfe_beta`（静态TWFE估计系数）、`bacon_never_beta`（处理vs从未处理组平均效应）、`forbidden_weight_pct`（禁用对照权重占比(%)）、`forbidden_avg_beta`（禁用对照2x2平均估计值）、`csdid_att`（CS-DID稳健总体ATT）、`csdid_se`（CS-DID标准误）

【交错 DID 负权重诊断与 CS-DID 稳健修复实战 · Chap 5】数据集 `studio/eval/fe100/datasets/Q054_staggered_did.csv` 包含 90 家企业在 2018–2025 年间的平衡面板（720 行）：早试点批次于 2020 年进入政策（`first_treat = 2020`），晚试点批次于 2024 年进入（`first_treat = 2024`），从未试点企业 `first_treat = 0`，`D` 为 0/1 处理状态，`y` 为企业绿色专利产出指数。所有受处理企业的真实效应均严格为正，且早试点组随时间推移呈现强劲动态递增效应。请调用交错 DID 工具完成：
1. 执行静态双向固定效应回归与 Goodman-Bacon (2021) $2\times 2$ 精确分解：报告静态 TWFE 系数（`twfe_beta`）、「处理组 vs 从未处理组」子实验加权平均效应（`bacon_never_beta`）、「晚处理 vs 已处理（禁用对照）」子实验权重占比百分数（`forbidden_weight_pct`，如 25.12 表示 25.12%）及其对应的禁用子实验平均估计值（`forbidden_avg_beta`）。
2. 采用 Callaway & Sant'Anna (2021) 双重稳健估计器（以从未受处理组 `nevertreated` 为干净对照，聚类到 `firm_id`）估计总体平均处理效应（`csdid_att`）及其标准误（`csdid_se`）。
3. 量化对比 `twfe_beta` 与 `csdid_att`，从动态处理效应爬坡机制解释为何静态 TWFE 严重向下低估甚至扭曲真实政策效应。

---

## Q055 · Sun & Abraham (2021) 动态事件研究跨期污染定理与虚假事前趋势拒绝陷阱

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`twfe_pre_bias`（传统TWFE事前先导项偏误期望）、`twfe_pre_abs_t`（传统TWFE事前虚假绝对t值）、`iw_weight_e1`（Sun-Abraham早队列份额权重）、`iw_pre_m2`（Sun-Abraham事前l=-2期估计值）、`iw_att_l0`（Sun-Abraham当期l=0聚合效应）

【交错事件研究跨期污染与虚假事前趋势陷阱 · Chap 5】在多批次交错政策面板中，研究者常直接运行传统动态双向固定效应（TWFE）事件研究回归：
$$Y_{it} = \alpha_i + \lambda_t + \sum_{\ell \neq -1} \mu_\ell D_{it}^\ell + \varepsilon_{it}$$
其中 $D_{it}^\ell = \mathbf{1}[t - E_i = \ell]$ 为相对事件期哑变量（端点做归并处理）。
1. 依据 Sun & Abraham (2021 *Journal of Econometrics*) 定理，从代数机理上阐明为何即使所有队列事前严格满足平行趋势且无预期效应（$\forall e,\ \ell < 0: CATT_{e,\ell} = 0$），传统动态 TWFE 的事前先导项系数 $\hat{\mu}_{-2}$ 仍可能显著异于零（即**事后异质性处理效应跨期泄漏污染事前检验**）！
2. 精确解析核算：设面板含早试点队列 $e_1$（$n_1 = 120$ 家）、晚试点队列 $e_2$（$n_2 = 80$ 家）及充足的从未试点队列 $U$，真实事前效应恒为 $CATT_{e,-2} = 0$。受事后端点归并与跨批次动态异质性影响，传统 TWFE 对先导项 $\mu_{-2}$ 的期望值满足 $E[\hat{\mu}_{-2}^{\text{TWFE}}] = \sum_{e,\ell < -1} \omega_{e,\ell}^{-2} CATT_{e,\ell} - 0.25\,(CATT_{e_1,+2} - CATT_{e_1,+1})$。已知早队列事后第 1 期效应 $CATT_{e_1,+1} = 2.0$、第 2 期跃升至 $CATT_{e_1,+2} = 8.0$，两队列当期（$\ell = 0$）真实效应分别为 $CATT_{e_1,0} = 2.0$ 与 $CATT_{e_2,0} = 4.5$，且 $\hat{\mu}_{-2}^{\text{TWFE}}$ 的标准误为 $0.45$。请精确计算（保留 4 位小数）：
   - 传统动态 TWFE 事前先导项系数期望值（`twfe_pre_bias`）及其绝对 $t$ 统计量（`twfe_pre_abs_t`）；
   - Sun & Abraham 交互加权（Interaction-Weighted, IW）估计器赋予早队列 $e_1$ 的队列份额权重（`iw_weight_e1`）、IW 事前 $\ell=-2$ 期估计值（`iw_pre_m2`）以及 IW 当期 $\ell=0$ 聚合处理效应（`iw_att_l0`）。
3. 若审稿人仅凭传统 TWFE 的 `twfe_pre_abs_t > 1.96` 就判定“该研究违背平行趋势假设并拒稿”，请给出严谨的方法论反驳与标准三步稳健实证流程。

---

## Q056 · 内生政策试点 IV+DID 联合识别：静态工具变量吸收陷阱与时变交互 2SLS 实证

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q056_iv_did.csv` (`datasets/Q056_iv_did.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`naive_twfe_coef`（普通TWFE有偏系数）、`first_stage_f`（第一阶段F统计量）、`reduced_form_coef`（约简型回归系数）、`iv_did_coef`（IV-DID第二阶段系数）、`iv_did_se`（IV-DID聚类标准误）、`dwh_p`（DWH内生性检验p值）

【内生政策试点 IV+DID 联合识别实战 · Chap 4 & Chap 5】在地方金融改革试点评估中，中央往往挑选潜在增长动能更强的城市优先试点（内生试点选择违背普通 DID 平行趋势）。数据集 `studio/eval/fe100/datasets/Q056_iv_did.csv` 包含 150 个城市 2020–2025 年面板（900 行）：`city_id`、`year`、`post`（2023 年起为 1）、`z_static`（不随时间变化的历史地理外生适宜度指标 $Z_i$）、`z_post`（交互项 $Z_i \times \text{Post}_t$）、`D`（时变试点处理状态）、`x_ctrl`（时变控制变量）与 `y`（城市数字金融指数）。所有模型均控制 `x_ctrl`、城市固定效应（`city_id`）与年份固定效应（`year`），并将标准误聚类在 `city_id` 层面。请完成：
1. **识别陷阱剖析**：从矩阵秩角度严格解释，为何在控制城市固定效应的面板 2SLS 中，直接把历史外生变量 `z_static`（$Z_i$）作为 `D` 的排除性工具变量会导致第一阶段完全失效？必须如何构造合法工具变量及其核心排他性假设是什么？
2. 估计普通双向固定效应 DID 模型，报告存在内生试点选择时的 `D` 系数（`naive_twfe_coef`）。
3. 以时变交互项 `z_post` 为排除性工具变量执行双向固定效应聚类 2SLS（IV-DID），精确报告：
   - 第一阶段排除性工具变量 F 统计量（`first_stage_f`）；
   - 约简型（Reduced-Form，`y` 对 `z_post`）回归系数（`reduced_form_coef`）；
   - 第二阶段 IV-DID 处理效应估计值（`iv_did_coef`）及其聚类标准误（`iv_did_se`）；
   - Durbin-Wu-Hausman（DWH）内生性检验 p 值（`dwh_p`），判断普通 TWFE 是否存在显著正向自选择偏误。

---

## Q057 · 模糊双重差分（Fuzzy DID / Wald-DID）局部平均处理效应识别与存量处理效应时变陷阱

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`did_d`（第一阶段处理率双差分DID_D）、`did_y`（约简型结果双差分DID_Y）、`wald_did`（朴素Wald-DID估计值）、`wald_did_bias`（Wald-DID精确偏误）

【Fuzzy DID（Wald-DID）识别边界与时变处理效应偏误证明 · Chap 4 & Chap 5】在许多金融准自然实验中，政策仅使重点组（$G=1$）的处理覆盖率上升幅度显著大于非重点组（$G=0$），即两组在政策前后均存在部分受处理个体（Fuzzy DID，de Chaisemartin & D'Haultfœuille 2018 *ReStud*）。研究者常构造 Wald-DID 估计量：
$$W_{\text{DID}} = \frac{(E[Y_{1}|G=1] - E[Y_{0}|G=1]) - (E[Y_{1}|G=0] - E[Y_{0}|G=0])}{(E[D_{1}|G=1] - E[D_{0}|G=1]) - (E[D_{1}|G=0] - E[D_{0}|G=0])} = \frac{DID_Y}{DID_D}$$
1. 推导当两组事前均已有部分存量受处理个体（$P(D_0=1|G=g) > 0$）且**处理效应随时间演化**（存量个体在 $t=0$ 的效应为 $\tau_0$，在 $t=1$ 变为 $\tau_1 \neq \tau_0$）时，为何即使无处理潜结果 $Y_t(0)$ 与有处理潜结果满足单调性，$W_{\text{DID}}$ 仍会偏离新转化依从者（Switchers）的真实局部平均处理效应 $\text{LATE}$？指出保证 $W_{\text{DID}}$ 无偏所需的「处理效应时间平稳假设（Time-Invariance）」或「对照组处理率不变假设」。
2. 精确解析算例：设 $Y_t(0)$ 在两组间的共同时间增幅均为 $+1.50$；重点组（$G=1$）处理率由 $t=0$ 的 $20\%$ 升至 $t=1$ 的 $70\%$，非重点组（$G=0$）处理率由 $t=0$ 的 $10\%$ 升至 $t=1$ 的 $30\%$（两组均无退出处理的逆向个体）。新转化个体在 $t=1$ 的真实 $\text{LATE} = 4.0000$，但两组在 $t=0$ 已受处理的存量个体其处理效应从 $t=0$ 的 $\tau_0 = 2.0$ 增长至 $t=1$ 的 $\tau_1 = 5.0$。请精确计算（保留 4 位小数）：
   - 第一阶段处理率双差分分母 $DID_D$（`did_d`）；
   - 结果变量约简型双差分分子 $DID_Y$（`did_y`）；
   - 朴素 Wald-DID 估计值 $W_{\text{DID}}$（`wald_did`）及其偏离真实新转化者 $\text{LATE}$ 的精确偏误（`wald_did_bias`）。

---

## Q058 · 少聚簇政策评估（Few-Cluster Trap）假阳性与 Fisher 整簇随机化置换推断（ritest）实战

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q058_ritest_did.csv` (`datasets/Q058_ritest_did.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`did_coef`（双向FE点估计值）、`hc1_se`（未聚类HC1标准误）、`hc1_p`（未聚类HC1检验p值）、`prov_cluster_se`（省级聚类标准误）、`ri_two_sided_p`（Fisher整簇置换双侧p值）

【少聚簇政策冲击假阳性与 Fisher 整簇置换推断实战 · Chap 5】省级试点政策在 `prov_id` 层级整省分配（共 12 个省份聚簇，其中仅 3 个试点省自 2024 年起 `D = 1`），数据集 `studio/eval/fe100/datasets/Q058_ritest_did.csv` 记录了 12 省 × 15 家企业 × 4 年（2022–2025，共 720 行）面板：`prov_id`、`firm_id`、`year`、`D` 与 `y`。在控制企业固定效应（`firm_id`）与年份固定效应（`year`）的双向固定效应回归下完成以下推断对比：
1. 报告 `D` 的点估计值（`did_coef`）、未聚类的个体异方差稳健 White HC1 标准误（`hc1_se`）及其对应 p 值（`hc1_p`），以及按政策分配层级 `prov_id` 聚类的标准误（`prov_cluster_se`）。
2. 执行按 `prov_id` 整簇置换（500 次随机重排，种子 `seed = 202604`）的 Fisher 随机化推断（`ritest`），报告精确双侧置换 p 值（`ri_two_sided_p`）。
3. **推断陷阱诊断**：解释为何当政策在省级分配且总省数仅 $G=12$（处理省 $G_1=3$）时，既不能使用个体/企业级 HC1 标准误（Moulton 簇内共同冲击膨胀），也不能盲目信赖大样本渐近聚类标准误，而必须以整簇层级的 Fisher 随机化推断（或 Wild Cluster Bootstrap）作为核心判据！

---

## Q059 · 聚簇政策设计统计功效、设计效应（DEFF）、最小可检测效应（MDE）与簇内扩容瓶颈证明

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`deff`（聚簇设计效应DEFF）、`n_effective`（有效独立样本量N_eff）、`cluster_se`（聚簇标准误SE）、`mde_80`（80%功效最小可检测效应MDE）、`se_asymptotic_floor`（m趋于无穷时的SE渐近下界）

【聚簇实验统计功效 MDE 与簇内样本扩容渐近下界证明 · Chap 5】某普惠金融政策评估在 $G = 40$ 个县域（聚簇）层面平衡随机分配（20 个试点县、20 个对照县，处理占比 $P = 0.50$），每个县抽样调查 $m = 25$ 家小微企业（总样本 $N = G m = 1000$）。结果变量标准差 $\sigma_Y = 2.0$，县域簇内相关系数 $\text{ICC} = \rho = 0.15$，引入基线协变量后可吸收残差方差比例 $R^2 = 0.36$。设定双侧显著性水平 $\alpha = 0.05$、目标统计功效 $1 - \beta = 0.80$。
1. 推导聚簇分配下的方差膨胀设计效应 $\text{DEFF} = 1 + (m - 1)\rho$（`deff`）、总体有效独立样本量 $N_{\text{eff}} = N / \text{DEFF}$（`n_effective`），以及处理效应估计量的标准误 $\text{SE}(\hat{\tau}) = \sqrt{\frac{\sigma_Y^2 (1 - R^2) \cdot \text{DEFF}}{N \cdot P(1-P)}}$（`cluster_se`）与 80% 功效下的最小可检测效应 $\text{MDE}$（`mde_80`）。
2. **研究设计致命误区证明**：某团队发现目标真实政策效应仅为 $\tau^* = 0.35 < \text{MDE}$，决定保持试点与对照共 $G = 40$ 个县不变，但耗巨资把每县抽样企业数从 $m = 25$ 扩充至无穷大（$m \to \infty$）。请严格证明当 $G$ 固定而 $m \to \infty$ 时，$\text{SE}(\hat{\tau})$ 收敛于一个严格大于零的渐近下界 $\text{SE}_{\min}$（`se_asymptotic_floor`），并判断仅靠增加每县企业数能否将 MDE 压低至 $0.35$ 以下（给出唯一正确的扩容方向）。

---

## Q060 · 地区宏观共同冲击与行业周期混淆下的双重 DID 失效及三重差分（DDD）饱和识别

- **所属章节**：Chap 5 面板数据模型与双向固定效应选择树 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q060_ddd_spillover.csv` (`datasets/Q060_ddd_spillover.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`did_cross_region`（跨地区同行业DID系数）、`did_within_zone`（试点区内跨行业DID系数）、`ddd_att`（三重差分DDD净效应）、`ddd_se`（DDD地区聚类标准误）、`zone_shock_coef`（试点区共同冲击zone_post系数）

【双重混淆击穿普通 DID 与三重差分（DDD）识别实战 · Chap 5】某科技金融专项政策于 2024 年起（`post = 1`）仅针对试点地区（`zone = 1`）内的特定高技术行业（`elig = 1`）发放贴息。数据集 `studio/eval/fe100/datasets/Q060_ddd_spillover.csv` 包含 80 个地区 × 2 类行业单元（`unit_id`）× 4 年（2022–2025，共 640 行），字段为：`region_id`、`unit_id`、`year`、`zone`、`elig`、`post`、`zone_post`（`zone × post`）、`elig_post`（`elig × post`）、`ddd`（`zone × elig × post`）与研发投资 `y`。所有回归均将标准误聚类到地区层面 `region_id`。请完成：
1. **跨地区同行业 DID（仅保留 `elig = 1` 子样本）**：控制 `unit_id` 与 `year` 双向固定效应，估计 `zone_post` 的系数（`did_cross_region`），诊断为何当试点地区同期还配套了普惠型地区基建刺激时该 DID 严重有偏。
2. **试点区内跨行业 DID（仅保留 `zone = 1` 子样本）**：控制 `unit_id` 与 `year` 双向固定效应，估计 `elig_post` 的系数（`did_within_zone`），诊断为何当全国高技术行业同期遭遇宏观周期下行时该 DID 同样有偏。
3. **全样本三重差分（DDD）**：在全样本控制 `unit_id` 固定效应、`year` 固定效应及全部可识别二阶交互项（`zone_post`、`elig_post`），估计 `ddd` 的净因果效应（`ddd_att`）、地区聚类标准误（`ddd_se`）以及回归中捕获的地区特定时变冲击 `zone_post` 系数（`zone_shock_coef`）；并解释为何静态二阶项 `zone × elig` 在该模型中无需显式纳入（若强行纳入会发生什么）。

---

## Q061 · 单变量十分位组合排序（等权 EW vs 市值加权 VW）与微盘股摩擦驱动伪异象诊断

- **所属章节**：Chap 6 实证资产定价、投资组合排序与Fama-MacBeth | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q061_decile_sort.csv` (`datasets/Q061_decile_sort.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`ew_hl_ret`（等权P10-P1月均超额收益）、`ew_hl_alpha`（等权P10-P1三因子Alpha）、`ew_hl_alpha_t`（等权三因子Alpha的HAC t值）、`vw_hl_ret`（市值加权P10-P1月均超额收益）、`vw_hl_alpha`（市值加权P10-P1三因子Alpha）、`vw_hl_alpha_t`（市值加权三因子Alpha的HAC t值）

【单变量十分位排序：等权 vs 市值加权微盘股异象陷阱 · Chap 6】数据集 `studio/eval/fe100/datasets/Q061_decile_sort.csv` 包含 100 只股票在 60 个月（共 6000 行）的月度超额收益面板：`asset_id`、`month`、`ret_ex`（月超额收益，小数口径）、`me`（滞后流通市值）、`anom_score`（异象特征得分）以及三因子 `mkt_rf`、`smb`、`hml`。请调用资产定价组合排序工具按 `anom_score` 执行单变量 10 分位排序（P1 最低，P10 最高），对比等权（EW）与市值加权（VW，以 `me` 加权）并结合 Newey-West HAC 标准误与 FF3 三因子回归完成：
1. 报告等权（EW）十分位多空组合（P10 - P1）的月均超额收益（`ew_hl_ret`）、FF3 三因子 Alpha（`ew_hl_alpha`）及其 HAC $t$ 统计量（`ew_hl_alpha_t`）。
2. 报告市值加权（VW）十分位多空组合（P10 - P1）的月均超额收益（`vw_hl_ret`）、FF3 三因子 Alpha（`vw_hl_alpha`）及其 HAC $t$ 统计量（`vw_hl_alpha_t`）。
3. **资产定价审稿诊断**：解释为何某一横截面因子在等权（EW）组合中呈现极高显著超额 Alpha，一旦切换为市值加权（VW）便急剧衰减并失去 5% 统计显著性？从微盘股权重垄断、市场微结构噪音/交易冲击成本及套利限制角度评述该异象的可投资性。

---

## Q062 · 双变量 5×5 顺序分组（Sequential）vs 独立交叉分组（Independent）与强相关特征对角格稀疏陷阱

- **所属章节**：Chap 6 实证资产定价、投资组合排序与Fama-MacBeth | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q062_double_sort.csv` (`datasets/Q062_double_sort.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`corr_size_inst`（对数市值与机构持股相关系数）、`uni_hl_ret`（单变量五分位P5-P1超额收益）、`seq_hl_ret`（5x5顺序分组平均条件H-L收益）、`seq_hl_alpha`（5x5顺序分组平均条件CAPM Alpha）、`ind_hl_ret`（5x5独立交叉分组条件H-L收益）、`corner_cell_avg_n`（独立5x5小盘高持股角格月均股票数）

【双变量 5×5 顺序排序 vs 独立交叉排序实战 · Chap 6】数据集 `studio/eval/fe100/datasets/Q062_double_sort.csv` 包含 100 只股票 × 48 个月（4800 行）面板：`asset_id`、`month`、`ret_ex`、`me`、`log_me`（对数市值）、`inst_hold`（机构持股特征）与市场超额收益 `mkt_rf`。请完成以下分析（组合收益均采用等权 EW 口径，以 `mkt_rf` 调整 CAPM Alpha）：
1. 计算全样本 `log_me` 与 `inst_hold` 的皮尔逊相关系数（`corr_size_inst`），并运行未控制市值的 `inst_hold` 单变量五分位（5 组）排序，报告多空组合（P5 - P1）月均超额收益（`uni_hl_ret`），揭示遗漏负向市值效应如何扭曲单变量排序结论。
2. 执行「先按 `log_me` 分 5 组、再在每组内按 `inst_hold` 分 5 组」的 **5×5 顺序分组（Dependent/Sequential Sort）**，报告跨市值组平均的条件多空组合（H - L）月均超额收益（`seq_hl_ret`）与 CAPM Alpha（`seq_hl_alpha`）。
3. 执行 `log_me` 与 `inst_hold` 的 **5×5 独立交叉分组（Independent Sort）**，报告平均条件多空月均超额收益（`ind_hl_ret`），并统计反方向极端角落单元格「最小市值五分位（`log_me` 最低 20%）$\cap$ 最高机构持股五分位（`inst_hold` 最高 20%）」平均每月的股票只数（`corner_cell_avg_n`，对比均衡情形每格 $100/25 = 4$ 只），说明两排序变量高度相关时顺序分组与独立分组的权衡准则。

---

## Q063 · Fama-French (1993) 2×3 市值加权因子构建（SMB/HML）与多资产联合 GRS 定价检验

- **所属章节**：Chap 6 实证资产定价、投资组合排序与Fama-MacBeth | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q063_stocks_2x3.csv` (`datasets/Q063_stocks_2x3.csv`)、`Q063_test_portfolios.csv` (`datasets/Q063_test_portfolios.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`smb_mean`（SMB因子月均收益率）、`hml_mean`（HML因子月均收益率）、`grs_f`（GRS联合F统计量）、`grs_df2`（GRS分母自由度T-N-K）、`grs_p`（GRS检验p值）、`mean_abs_alpha`（平均绝对定价误差）、`factor_max_sharpe_sq`（因子最大夏普比率平方）

【Fama-French 2×3 因子构建与 GRS 联合定价检验实战 · Chap 6】本题提供两张关联表：
- 个股月度表 `studio/eval/fe100/datasets/Q063_stocks_2x3.csv`（90 只股票 × 72 个月 = 6480 行：`asset_id`、`month`、`ret_ex`、`me`、`bm`）；
- 测试组合表 `studio/eval/fe100/datasets/Q063_test_portfolios.csv`（72 个月：`month`、6 个异象测试组合超额收益 `P1`–`P6` 以及同步构建的三因子 `mkt`、`smb`、`hml`）。
请完成以下两步资产定价核心实证：
1. 在 `Q063_stocks_2x3.csv` 上严格按 Fama & French (1993) **2×3 独立双重排序（市值中位数 50% 分 2 组 × 账面市值比 30%/70% 分位点分 3 组，组内按 `me` 市值加权）** 构建三因子，报告 `smb` 的月均收益率（`smb_mean`）与 `hml` 的月均收益率（`hml_mean`），并说明为何 Fama-French 用 $\frac{1}{3}(SH+SM+SL)-\frac{1}{3}(BH+BM+BL)$ 构建 SMB、用 $\frac{1}{2}(SH+BH)-\frac{1}{2}(SL+BL)$ 构建 HML。
2. 在 `Q063_test_portfolios.csv` 上以 `mkt, smb, hml`（$K=3$）对 6 个测试组合 `P1`–`P6`（$N=6$，$T=72$）执行 Gibbons-Ross-Shanken (1989) 联合定价检验（GRS Test），精确报告：
   - GRS $F$ 统计量（`grs_f`）、分母自由度 $T - N - K$（`grs_df2`）与对应 p 值（`grs_p`）；
   - 6 个测试组合平均绝对定价误差 $\frac{1}{N}\sum_{i=1}^N |\hat{\alpha}_i|$（`mean_abs_alpha`）以及三因子最大切线组合平方夏普比率 $\hat{\theta}_f^2$（`factor_max_sharpe_sq`）。

---

## Q064 · GRS 统计量的均值-方差前沿几何推导与小样本高维测试资产（N 逼近 T-K）失效陷阱

- **所属章节**：Chap 6 实证资产定价、投资组合排序与Fama-MacBeth | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`alpha_quad`（二次型定价误差项）、`total_sharpe`（全资产切线组合月夏普比）、`grs_t120`（T=120期GRS统计量）、`grs_t30`（T=30期GRS统计量）、`grs_t30_p`（T=30期GRS检验p值）

【GRS 几何夏普比率恒等式与高维测试资产自由度陷阱 · Chap 6】设对 $N$ 个测试资产超额收益在 $T$ 期样本上回归于 $K$ 个可交易资产定价因子：$R_{it}^e = \alpha_i + \beta_i' f_t + \varepsilon_{it}$，$\varepsilon_t \sim \text{i.i.d. } N(0, \Sigma)$。Gibbons, Ross & Shanken (1989 *Econometrica*) 导出精确有限样本 $F$ 检验：
$$GRS = \frac{T - N - K}{N} \cdot \frac{\hat{\alpha}' \hat{\Sigma}^{-1} \hat{\alpha}}{1 + \bar{f}' \hat{\Omega}_f^{-1} \bar{f}} \sim F(N,\ T - N - K)$$
（此处 $\hat{\Sigma} = \frac{1}{T}\sum_t \hat{\varepsilon}_t \hat{\varepsilon}_t'$ 与 $\hat{\Omega}_f = \frac{1}{T}\sum_t (f_t - \bar{f})(f_t - \bar{f})'$ 均为 MLE 分母 $T$ 口径协方差阵）。
1. 从投资组合均值-方差有效前沿的几何视角，严格解释分子二次型 $\hat{\alpha}' \hat{\Sigma}^{-1} \hat{\alpha}$ 与「纳入测试资产后的全资产最大切线夏普比率平方 $\hat{\theta}_{\text{total}}^2$」及「仅由 $K$ 个因子张成的最大切线夏普比率平方 $\hat{\theta}_f^2 = \bar{f}' \hat{\Omega}_f^{-1} \bar{f}$」之间的精确代数关系，并阐明 $H_0: \alpha = 0$ 的投资学等价命题。
2. 精确解析核算：设 $K = 3$ 个因子的样本最大月度平方夏普比率 $\hat{\theta}_f^2 = 0.0800$，将 $N = 25$ 个测试组合（5×5 组合）并入因子池后，全切线组合最大月度平方夏普比率跃升至 $\hat{\theta}_{\text{total}}^2 = 1.9700$。请精确计算（保留 4 位小数）：
   - 二次型定价偏误项 $\hat{\alpha}' \hat{\Sigma}^{-1} \hat{\alpha}$（`alpha_quad`）及全切线组合月度夏普比率 $\hat{\theta}_{\text{total}}$（`total_sharpe`）；
   - 当样本长度 $T = 120$ 个月时的精确 GRS 统计量（`grs_t120`）；
   - 当样本长度缩短为 $T = 30$ 个月（保持上述样本夏普比率读数不变）时的 GRS 统计量（`grs_t30`）及 $F(25, 2)$ 下的 p 值（`grs_t30_p`）。
3. **高维检验陷阱**：解释为何当测试组合数 $N$ 逼近或超过 $T - K$（例如在 5 年共 60 个月数据上对 100 只个股直接跑 GRS 检验）时，GRS 检验在数学与统计功效上彻底崩溃？

---

## Q065 · 两阶段因子 Fama-MacBeth 风险溢价估计与 Shanken (1992) 变量含误差（EIV）标准误修正实战

- **所属章节**：Chap 6 实证资产定价、投资组合排序与Fama-MacBeth | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q065_fm_shanken.csv` (`datasets/Q065_fm_shanken.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`lambda_liq`（流动性因子风险价格）、`lambda_mkt`（市场因子风险价格）、`se_fm_liq`（常规FM标准误(macro_liq)）、`se_shanken_liq`（Shanken修正标准误(macro_liq)）、`t_shanken_liq`（Shanken修正t统计量）、`shanken_se_ratio`（Shanken相对FM标准误膨胀比）

【两阶段 Fama-MacBeth 因子定价与 Shanken (1992) EIV 修正实战 · Chap 6】数据集 `studio/eval/fe100/datasets/Q065_fm_shanken.csv` 记录了 25 个特征测试组合在 84 个月（共 2100 行）的超额收益面板：`port_id`、`month`、`ret_ex`、市场超额因子 `mkt_rf` 以及宏观流动性非交易因子 `macro_liq`。请调用两阶段 Fama-MacBeth（`twoPass` 全样本时间序列估计第一阶段因子暴露 $\hat{\beta}_i$，第二阶段逐月横截面回归 $R_{it}^e = \lambda_{0t} + \hat{\beta}_i' \lambda_t + \alpha_{it}$）并开启 Shanken (1992) 修正，完成以下分析：
1. 报告宏观流动性因子 `macro_liq` 的风险价格估计值 $\hat{\lambda}_{\text{liq}}$（`lambda_liq`）以及市场因子风险价格 $\hat{\lambda}_{\text{mkt}}$（`lambda_mkt`）。
2. 对比 `macro_liq` 风险价格的常规 Fama-MacBeth 标准误（`se_fm_liq`）与经 Shanken (1992) EIV 修正后的标准误（`se_shanken_liq`）、Shanken 修正后的 $t$ 统计量（`t_shanken_liq`）以及标准误膨胀比值 $\text{SE}_{\text{Shanken}} / \text{SE}_{\text{FM}}$（`shanken_se_ratio`）。
3. **计量机理解析**：为什么当第二阶段解释变量是**公司可观测账面特征**（如对数市值、B/M）时无需做 Shanken 修正，而当第二阶段解释变量是**第一阶段时间序列回归估出的因子载荷 $\hat{\beta}_i$**（尤其是高风险溢价波动比的非交易宏观因子）时，常规 FM 标准误会系统性低估真实抽样方差？

---

## Q066 · Petersen (2009 RFS) 持久公司效应 vs 时间效应下 Fama-MacBeth 方差偏误解析推导与双向聚类对比

- **所属章节**：Chap 6 实证资产定价、投资组合排序与Fama-MacBeth | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`avar_inflation`（真实渐近方差膨胀因子）、`asym_se_mult`（渐近标准误膨胀倍数）、`finite_t_mult`（有限样本FM的t值虚高倍数）、`corrected_true_t`（修正公司效应后的真实t值）

【Petersen (2009) Fama-MacBeth 标准误低估倍数解析证明 · Chap 6】设平衡公司金融/资产定价面板包含 $N$ 家企业与 $T$ 期，零均值单变量线性模型 $Y_{it} = \beta X_{it} + \varepsilon_{it}$。Fama-MacBeth 估计量为 $\hat{\beta}_{\text{FM}} = \frac{1}{T}\sum_{t=1}^T \hat{\beta}_t$，常规 FM 方差估计量为 $S^2(\hat{\beta}_{\text{FM}}) = \frac{1}{T(T-1)}\sum_{t=1}^T (\hat{\beta}_t - \hat{\beta}_{\text{FM}})^2$。
1. 严格对比证明：（a）在**纯时间效应**（$\varepsilon_{it} = \gamma_t + \eta_{it}$，跨期相互独立）下，为何 $\text{Cov}(\hat{\beta}_t, \hat{\beta}_s) = 0\ (t \neq s)$ 且常规 FM 标准误对任意截面相关完全无偏；（b）在**纯持久公司效应**（$\forall t \neq s: \text{Corr}(X_{it}, X_{is}) = \rho_X,\ \text{Corr}(\varepsilon_{it}, \varepsilon_{is}) = \rho_\varepsilon$）下，推导 Petersen (2009 *RFS* Eq. 10–12) 的真实渐近方差 $\text{AVar}(\hat{\beta}_{\text{FM}}) = \frac{\sigma_\varepsilon^2}{NT\sigma_X^2}[1 + (T-1)\rho_X\rho_\varepsilon]$，并证明 $E[S^2(\hat{\beta}_{\text{FM}})] \approx \frac{\sigma_\varepsilon^2}{NT\sigma_X^2}(1 - \rho_X\rho_\varepsilon)$ 不仅遗漏了正跨期协方差，反而被反向压缩！
2. 精确解析核算：代入 $T = 25$ 年、解释变量持久度 $\rho_X = 0.80$、残差持久度 $\rho_\varepsilon = 0.60$，计算（保留 4 位小数）：
   - 真实方差膨胀因子 $1 + (T-1)\rho_X\rho_\varepsilon$（`avar_inflation`）与渐近标准误膨胀倍数（`asym_se_mult`）；
   - 常规 FM 方差估计量相对真实方差的有限样本 $t$ 统计量虚高倍数 $\sqrt{\frac{1+(T-1)\rho_X\rho_\varepsilon}{1-\rho_X\rho_\varepsilon}}$（`finite_t_mult`）；
   - 若某研究报告常规 FM $t$ 统计量为 $t_{\text{FM}} = 2.80$（表面在 1% 水平显著），求修正持久公司效应后的真实 $t$ 统计量（`corrected_true_t`）。
3. 说明为何对时间序列 $\{\hat{\beta}_t\}$ 做常规短滞后（如 3–4 阶）Newey-West HAC 调整无法根治永久公司效应，并给出 Petersen 推荐的聚簇标准误准则。

---

## Q067 · 多正常收益模型事件研究（常数均值/市场模型/FF3）、事前信息泄露与 CAR vs BHAR 复利差异

- **所属章节**：Chap 7 市场事件研究法与截面相关稳健检验 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q067_event_models.csv` (`datasets/Q067_event_models.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`caar3_const_mean`（常数均值模型CAAR[-1,+1]）、`caar3_market`（市场模型CAAR[-1,+1]）、`ff3_aar_m2`（FF3模型day -2单日AAR）、`ff3_aar_m2_t`（FF3模型day -2的BMP t值）、`ff3_caar11`（FF3模型CAAR[-5,+5]）、`ff3_bhar11`（FF3模型BHAR[-5,+5]）

【多基准模型市场事件研究、事前泄露与复利 BHAR 实战 · Chap 7】数据集 `studio/eval/fe100/datasets/Q067_event_models.csv` 包含 36 家并购标的公司围绕公告日（`rel_day = 0`）在 `[-140, +10]` 共 151 个交易日的日度收益面板（5436 行）：`firm_id`、`rel_day`、`ret`（个股日超额收益，小数口径）、`mkt_rf`、`smb`、`hml`。请严格设定**非重叠事前估计窗口 `[-140, -20]`**（留出 `-19` 至 `-6` 隔离缓冲期），调用事件研究工具完成：
1. 在短窗口 `[-1, +1]` 上对比**常数均值模型（`constantMean`）**与**市场模型（`market`）**的平均累计异常收益：报告常数均值模型 `CAAR[-1,+1]`（`caar3_const_mean`）与市场模型 `CAAR[-1,+1]`（`caar3_market`），解释为何当事件期恰逢大盘整体上涨时常数均值模型会严重虚增并购异常收益；同时说明为何估计窗口绝不可与事件窗口重叠。
2. 在宽窗口 `[-5, +5]` 上运行 **Fama-French 三因子模型（`mkt_rf, smb, hml`）** 事件研究：
   - 报告 `rel_day = -2` 单日平均异常收益 `AAR(-2)`（`ff3_aar_m2`）及其标准化截面 BMP $t$ 统计量（`ff3_aar_m2_t`），诊断是否存在事前内幕信息泄露；
   - 报告 11 日窗口算术累加 `CAAR[-5,+5]`（`ff3_caar11`）与几何复利买入持有异常收益均值 `BHAR[-5,+5]`（`ff3_bhar11`），解释持续正向漂移下 BHAR 与 CAR 的复利偏离方向。

---

## Q068 · 共同事件日截面相关与事件诱发方差膨胀双重偏误证明：Patell Z vs BMP t vs Kolari-Pynnonen 修正

- **所属章节**：Chap 7 市场事件研究法与截面相关稳健检验 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`patell_true_var`（Patell统计量真实方差）、`patell_sd_mult`（Patell标准差虚高倍数）、`kp_multiplier`（Kolari-Pynnonen修正乘数）、`kp_adj_bmp_t`（KP修正后Adj-BMP统计量）

【事件研究双重推断陷阱：事件期方差跃升与共同事件日截面相关解析证明 · Chap 7】某突发行业监管新规在同一交易日 $\tau = 0$ 同时冲击行业内 $N = 81$ 家上市公司。设第 $i$ 只股票经事前估计窗残差标准差标准化后的异常收益为 $SAR_{i,0} = AR_{i,0} / \hat{\sigma}_i$（大估计窗下自由度近似无穷）。在原假设 $E[SAR_{i,0}] = 0$ 下，事件当日同时发生两类违背经典假设的现象：（i）**事件诱发方差跃升**：$\text{Var}(SAR_{i,0}) = c^2 = 2.25$（即事件日真实波动率为事前估计窗的 $1.50$ 倍）；（ii）**共同事件日横截面相关**：任意两股标准化异常收益相关系数 $\text{Corr}(SAR_{i,0}, SAR_{j,0}) = \bar{r} = 0.0625\ (i \neq j)$。
1. 严格证明在这两重因素共同作用下，传统 Patell (1976) 统计量 $Z_{\text{Patell}} = \frac{1}{\sqrt{N}}\sum_{i=1}^N SAR_{i,0}$ 的真实方差为 $\text{Var}(Z_{\text{Patell}}) = c^2 [1 + (N-1)\bar{r}]$，计算其精确真实方差（`patell_true_var`）与统计量标准差虚高倍数（`patell_sd_mult`）。
2. 考察 Boehmer, Musumeci & Poulsen (1991) 标准化横截面统计量 $t_{\text{BMP}} = \frac{\overline{SAR}}{S_{SAR}/\sqrt{N}}$（其中 $S_{SAR}^2 = \frac{1}{N-1}\sum_{i=1}^N (SAR_{i,0} - \overline{SAR})^2$）：
   - 从代数上证明为何 $t_{\text{BMP}}$ 能**完全抵消**事件诱发方差倍数 $c^2 = 2.25$，却**无法消除**共同事件日横截面正相关 $\bar{r} > 0$（提示：求期望 $E[S_{SAR}^2] = c^2(1 - \bar{r})$）！
   - 写出 Kolari & Pynnonen (2010 *RFS*) 修正乘数 $\kappa_{\text{KP}} = \sqrt{\frac{1 - \bar{r}}{1 + (N-1)\bar{r}}}$（`kp_multiplier`）；若实算得 $t_{\text{BMP}} = 3.20$，求精确的 KP Adj-BMP 统计量（`kp_adj_bmp_t`）并判定 5% 水平显著性。

---

## Q069 · 离群值扭曲与事件期方差跃升下的参数检验失效 vs Corrado 秩检验与 Cowan 广义符号检验实战

- **所属章节**：Chap 7 市场事件研究法与截面相关稳健检验 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q069_event_nonparam.csv` (`datasets/Q069_event_nonparam.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`caar_mean`（事件窗平均CAAR[-1,+1]）、`caar_median`（事件窗中位数CAR[-1,+1]）、`patell_z`（Patell Z统计量）、`bmp_t`（BMP t统计量）、`corrado_z`（Corrado秩检验Z值）、`cowan_z`（Cowan广义符号检验Z值）、`cowan_expected_pct`（Cowan估计窗基准正比例(%)）

【事件研究参数 vs 非参数检验冲突解剖实战 · Chap 7】数据集 `studio/eval/fe100/datasets/Q069_event_nonparam.csv` 包含 45 家企业围绕某行业政策公告日在 `[-130, +5]` 交易日的面板（6120 行）：`firm_id`、`rel_day`、`ret`、`mkt_rf`。请以非重叠估计窗口 `[-130, -15]`、事件窗口 `[-1, +1]` 运行市场模型（`market`）事件研究，全面对比参数与非参数检验并报告：
1. 事件窗口 `[-1, +1]` 的算术平均累计异常收益 `CAAR`（`caar_mean`）与中位数累计异常收益（`caar_median`），以及正 CAR 样本占比百分数（`pct_positive`）。
2. 参数检验统计量：Patell $Z$（`patell_z`）与修正事件诱发方差的 BMP $t$（`bmp_t`）。
3. 非参数检验统计量：经多日窗口方差归一化的 Corrado (1989) 秩检验 $Z$（`corrado_z`）、Cowan (1992) 广义符号检验 $Z$（`cowan_z`）及估计窗口基准正异常收益期望占比百分数 $\hat{p}\times 100$（`cowan_expected_pct`）。
4. **冲突法医诊断**：解释为何本例中 `patell_z` 显著为**正**，而 `corrado_z` 与 `cowan_z` 却显著为**负**（统计结论方向完全相反！），同时阐明 Cowan 广义符号检验以估计窗实测比例 $\hat{p}$ 替代传统符号检验 $0.50$ 的计量动机。

---

## Q070 · Kaplanski-Levy (2010) 情绪反转时间序列回归、Nguyen-Nielsen (2010) 猝死对照组识别与事件日错选陷阱

- **所属章节**：Chap 7 市场事件研究法与截面相关稳健检验 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`immediate_loss_bn`（首日全市场市值蒸发(亿美元)）、`loss_amplification_ratio`（市值损失相对直接损失倍数）、`reversal_share_pct`（后两日情绪反转修复占比(%)）、`net_indep_caar_pct`（独立董事独立性净额外CAAR(%)）

【第七章顶刊事件研究三大识别范式与事件日错选陷阱 · Chap 7】结合第七章三篇核心文献完成计量机制剖析与精确核算：
1. **Kaplanski & Levy (2010 *JFE*) 全市场时间序列事件回归**：
$$R_t = \gamma_0 + \sum_{i=1}^5 \gamma_{1i} R_{t-i} + \sum_{i=1}^4 \gamma_{2i} D_{it} + \gamma_3 H_t + \gamma_4 T_t + \sum_{k=1}^3 \gamma_{5k} E_{kt} + \varepsilon_t$$
   - 逐项说明控制 5 阶滞后收益 $R_{t-i}$、星期哑变量 $D_{it}$、节假日前夕 $H_t$、税年首周 $T_t$ 的计量目的，以及如何利用事件哑变量 $(E_{1t}, E_{2t}, E_{3t})$ 严格区分「理性基本面现金流冲击」与「投资者焦虑情绪过度反应（Sentiment Overreaction）」。
   - 精确核算：设全市场总市值 $12,000$ 亿美元，某类突发灾难平均每次直接经济损失仅 $1.2$ 亿美元，但估得事件首日效应 $\hat{\gamma}_{51} = -0.0085$，次日与第三日反转哑变量分别为 $\hat{\gamma}_{52} = +0.0010$、$\hat{\gamma}_{53} = +0.0055$。计算首日全市场市值蒸发金额（亿美元，`immediate_loss_bn`）、相对真实直接经济损失的放大倍数（`loss_amplification_ratio`）以及后两日累计反转修复占首日跌幅的百分比（`reversal_share_pct`）。
2. **Nguyen & Nielsen (2010 *JFE*) 外生猝死对照组事件研究**：为什么评估独立董事价值不能用常规「独董辞职或新聘公告」做事件研究？若独立董事突发猝死的平均 `CAAR` 为 $-1.15\%$，而同期内部/关联董事突发猝死的平均 `CAAR` 为 $-0.30\%$，计算剥离「高管岗位空缺与搜寻干扰共同损失」后独立性监督的净边际损失百分点（`net_indep_caar_pct`，带负号表示独董去世造成的净额外损失）。
3. **中国市场事件日错选陷阱（Chap 7 P5）**：阐明将并购重组的「董事会预案首次停牌/披露日」错选为数月后的「股东大会决议通过公告日」会导致怎样的双重置换假象。

---

## Q071 · LPM 三大缺陷、5% 罕见违约 95% 准确率零召回悖论与 Logit/Probit π/√3 尺度尾差证明

- **所属章节**：Chap 9 受限因变量(Logit/Probit/Tobit/截断/多项选择) | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`mcfadden_r2`（McFadden伪R方）、`lr_chi2`（整体似然比统计量LR）、`logit_probit_scale`（Logit与Probit理论尺度比π/√3）、`logit_p_m3`（Logit在-3处的预测概率）、`raw_tail_ratio`（z=-3处未缩放尾部概率比）、`me_lev_m3`（Xβ=-3处lev的Logit边际效应）、`trivial_pcp_pct`（全零预测总准确率(%)）、`trivial_tpr_pct`（全零预测违约召回率(%)）、`trivial_auc`（全零预测ROC-AUC）

【二元选择模型三大理论陷阱与精确核算 · Chap 9】某信用风险研究在 $N = 4000$ 只企业债样本（实际违约占比恰好 $5.0\%$，即 200 只违约、3800 只正常兑付）上建模违约概率 $P(Y_i = 1 | X_i)$，纳入资产负债率（`lev`）、利息保障倍数与 ROA 三个解释变量（$k = 3$）。已知仅含截距的受限 Logit 对数似然 $\ell_r = -800.0000$，无约束 Logit 对数似然 $\ell_{ur} = -640.0000$，且 `lev` 的 Logit 系数 $\hat{\beta}_{\text{lev}} = 0.6000$。
1. 从数学上列出线性概率模型（LPM）的三大结构性缺陷，解释为何 White HC1 异方差稳健标准误无法修复 LPM 的函数形式硬伤。
2. 精确计算该 Logit 模型的 McFadden Pseudo-$R^2$（`mcfadden_r2`）与整体似然比检验统计量 $LR \sim \chi^2(3)$（`lr_chi2`）。
3. **尺度换算与深尾发散证明**：写出标准 Logistic 分布与标准正态分布潜变量标准差理论缩放比 $\sigma_{\text{Logistic}} / \sigma_{\text{Normal}} = \pi / \sqrt{3}$（`logit_probit_scale`）；在未缩放指数 $z = -3.0$ 处分别计算 $\Lambda(-3.0)$（`logit_p_m3`）、$\Phi(-3.0)$ 以及两者的尾部概率倍数比 $\Lambda(-3.0) / \Phi(-3.0)$（`raw_tail_ratio`），并计算 `lev` 在 $X\hat{\beta} = -3.0$ 处的精确 Logit 边际效应（`me_lev_m3`）。
4. **罕见违约分类悖论**：若某“风控模型”将全部 4000 只债券一律预测为不违约（$\hat{Y}_i \equiv 0$），求其 `estat classification` 总预测准确率百分数（`trivial_pcp_pct`）、真实违约召回率/敏感度百分数（`trivial_tpr_pct`）与 ROC-AUC（`trivial_auc`），指出类别严重失衡下的正确评估体系。

---

## Q072 · 罕见违约样本下 LPM 概率越界实测、Logit vs Probit 系数尺度差与平均边际效应（AME）收敛实战

- **所属章节**：Chap 9 受限因变量(Logit/Probit/Tobit/截断/多项选择) | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q072_logit_probit.csv` (`datasets/Q072_logit_probit.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`lpm_lev_coef`（LPM模型lev斜率）、`lpm_oob_count`（LPM拟合概率越界样本户数）、`logit_lev_coef`（Logit模型lev原始系数）、`probit_lev_coef`（Probit模型lev原始系数）、`coef_scale_ratio`（Logit与Probit系数比值）、`logit_lev_ame`（Logit模型lev平均边际效应AME）、`probit_lev_ame`（Probit模型lev平均边际效应AME）、`logit_roc_auc`（Logit模型ROC-AUC）、`logit_sens_05`（0.5阈值违约召回率）

【LPM 概率越界、Logit vs Probit 尺度差与 AME 收敛实战 · Chap 9】数据集 `studio/eval/fe100/datasets/Q072_logit_probit.csv` 包含 1000 家发债企业信用违约横截面数据：`firm_id`、`default_flag`（1=违约，0=正常，属罕见违约低基础率样本）、`lev`（资产负债率）、`roa`（总资产收益率）与 `size`（对数总资产）。以 `default_flag` 为因变量、`lev` 为核心解释变量、`roa` 与 `size` 为控制变量（均采用异方差稳健 HC1 标准误），完成以下实证核验：
1. 估计线性概率模型（LPM / OLS）：报告 `lev` 的斜率系数（`lpm_lev_coef`），并逐行核对全样本 1000 家企业中 LPM 拟合违约概率越出 $[0, 1]$ 区间（$\hat{p}_i < 0$ 或 $\hat{p}_i > 1$）的精确企业户数（`lpm_oob_count`）。
2. 分别估计 Logit 与 Probit 模型：
   - 报告 Logit 模型 `lev` 原始系数（`logit_lev_coef`）、Probit 模型 `lev` 原始系数（`probit_lev_coef`）以及两者的系数比值 $\hat{\beta}_{\text{Logit}} / \hat{\beta}_{\text{Probit}}$（`coef_scale_ratio`）；
   - 报告 Logit 模型 `lev` 的样本平均边际效应 AME（`logit_lev_ame`）与 Probit 模型 `lev` 的样本平均边际效应 AME（`probit_lev_ame`），验证尽管原始系数相差近 2 倍，两模型的 AME 与 LPM 平均斜率却高度收敛！
3. 报告 Logit 模型的 ROC-AUC（`logit_roc_auc`）以及在默认截断阈值 `cutoff = 0.50` 下的敏感度/违约召回率（`logit_sens_05`，按小数或与分类表一致口径报告，如 0.1852），诊断为何高 ROC-AUC 模型在 `0.50` 默认阈值下仍会漏报绝大多数违约企业。

---

## Q073 · Tobit 角点解 vs 数据删失三重边际效应严格递减不等式与 McDonald-Moffitt 集约/广延分解证明

- **所属章节**：Chap 9 受限因变量(Logit/Probit/Tobit/截断/多项选择) | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`imr_lambda`（逆米尔斯比λ(0.8)）、`me_latent`（潜变量边际效应）、`me_unconditional`（无条件观测边际效应）、`me_conditional_pos`（正观测条件边际效应）、`intensive_share_pct`（集约边际贡献占比(%)）、`extensive_share_pct`（广延边际贡献占比(%)）

【Tobit 三重边际效应严格递减层级与 McDonald-Moffitt 分解 · Chap 9】设左侧零点堆积 Tobit 模型 $y_i^* = X_i\beta + e_i,\ e_i \sim N(0, \sigma^2),\ y_i = \max(0, y_i^*)$。极大似然估计得现金流系数 $\hat{\beta}_{\text{cf}} = 1.2000$，扰动标准差 $\hat{\sigma} = 1.5000$。考察线性预测指数 $X_0\hat{\beta} = 1.2000$ 的代表性企业：
1. 写出标准化阈值 $z = X_0\hat{\beta}/\hat{\sigma}$ 与逆米尔斯比 $\lambda(z) = \phi(z)/\Phi(z)$（`imr_lambda`），精确计算全部三重边际效应（保留 4 位小数）：
   - 潜变量边际效应 $\partial E[y^*|X]/\partial x$（`me_latent`）；
   - 无条件观测边际效应 $\partial E[y|X]/\partial x$（`me_unconditional`）；
   - 正观测条件边际效应 $\partial E[y|y>0, X]/\partial x$（`me_conditional_pos`）。
   验证严格递减层级 $|\beta| > |\partial E[y|X]/\partial x| > |\partial E[y|y>0,X]/\partial x|$（注：对 $z>0$ 恒有 $\Phi(z) > 1 - \lambda(z)(z+\lambda(z))$），并从数学上批驳「既然在 $y>0$ 子样本上有 $y=y^*$，那么 $\partial E[y|y>0,X]/\partial x$ 就等于 $\beta = 1.2000$」的典型错误！
2. 执行 McDonald & Moffitt (1980) 精确分解，计算无条件边际效应中由**存量正支出企业追加投入（集约边际 Intensive Margin）**贡献的百分比份额（`intensive_share_pct`）与由**零支出企业跨越门槛新进入研发（广延边际 Extensive Margin）**贡献的百分比份额（`extensive_share_pct`）。
3. 明确指出在（i）**企业最优研发/分红零支出角点解（Corner Solution）** 与（ii）**高管财富调查顶码/底码纯数据删失（Pure Data Censoring）** 两种截然不同的经济场景下，研究者各应汇报哪一种边际效应作为核心政策结论。

---

## Q074 · 右删失 Tobit vs 上截断 truncreg 逆米尔斯比符号方向、极大似然信息增益与截断 OLS 衰减偏误实战

- **所属章节**：Chap 9 受限因变量(Logit/Probit/Tobit/截断/多项选择) | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q074_censor_tobit.csv` (`datasets/Q074_censor_tobit.csv`)、`Q074_upper_trunc.csv` (`datasets/Q074_upper_trunc.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`tobit_roe_coef`（右删失Tobit的roe系数）、`tobit_roe_se`（右删失Tobit标准误）、`trunc_n`（上截断子样本观测数）、`ols_trunc_coef`（截断样本朴素OLS斜率）、`truncreg_roe_coef`（上截断truncreg斜率）、`truncreg_roe_se`（上截断truncreg标准误）、`ols_bias_pct`（截断OLS相对衰减百分比(%)）

【上截断 truncreg vs 右删失 Tobit 与逆米尔斯比符号方向实战 · Chap 9】高管薪酬受限披露研究面临两种不同的数据库缺陷（真实薪酬上限阈值均为 `ul = 1500` 万元）：
- 表 1 `studio/eval/fe100/datasets/Q074_censor_tobit.csv`（右删失样本，750 行）：所有真实薪酬 $\ge 1500$ 的高管仍保留在表中（`roe` 可精确观测），但 `salary_cens` 被封顶记为 `1500`；
- 表 2 `studio/eval/fe100/datasets/Q074_upper_trunc.csv`（上截断样本）：所有薪酬 $\ge 1500$ 的高管记录被数据库**彻底删除**（连人数与 `roe` 均缺失，仅余 `salary_trunc < 1500` 子样本）。
请调用受限因变量与回归工具完成：
1. **逆米尔斯比符号方向辨析**：对比下截断 $E[y|y > a, X] = X\beta + \sigma\lambda_L$ 与上截断 $E[y|y < c, X] = X\beta - \sigma\lambda_U$ 的逆米尔斯比符号差异，证明为何**无论是上截断还是下截断，在截断子样本上直接跑朴素 OLS 都会使斜率估计值相对真实 $\beta$ 严格向零衰减**（而非一个高估一个低估！），并说明为何无法在 OLS 中直接加入 $\lambda$ 两步求解。
2. 在表 1 上运行右侧删失 Tobit MLE（`lower = null, upper = 1500`），报告 `roe` 的潜变量系数（`tobit_roe_coef`）及其标准误（`tobit_roe_se`）。
3. 在表 2 上对比截断样本朴素 OLS 与上截断正态 MLE `truncreg`（`lower = null, upper = 1500`）：报告观测样本数（`trunc_n`）、朴素截断 OLS 斜率（`ols_trunc_coef`）、`truncreg` 恢复的斜率（`truncreg_roe_coef`）及其标准误（`truncreg_roe_se`），以及朴素截断 OLS 相对 `truncreg` 的向下衰减百分比（`ols_bias_pct`，带负号如 -45.12），并对比 `tobit_roe_se` 与 `truncreg_roe_se` 说明保留封顶样本 `roe` 带来的 Fisher 信息效率增益。

---

## Q075 · 多项 Logit（Multinomial Logit）相对风险比 RRR 与中间选项边际效应符号反转悖论实战

- **所属章节**：Chap 9 受限因变量(Logit/Probit/Tobit/截断/多项选择) | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q075_mlogit_venue.csv` (`datasets/Q075_mlogit_venue.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`beta_hk`（港股相对A股回归系数）、`rrr_hk`（港股相对A股相对风险比RRR）、`beta_us`（美股相对A股回归系数）、`rrr_us`（美股相对A股相对风险比RRR）、`ame_a`（A股平均边际效应AME）、`ame_hk`（港股平均边际效应AME(负值)）、`ame_us`（美股平均边际效应AME）

【多项 Logit 相对风险比 RRR 与边际效应符号反转悖论实战 · Chap 9】数据集 `studio/eval/fe100/datasets/Q075_mlogit_venue.csv` 包含 1200 家科技拟上市企业的上市地选择数据：`firm_id`、`venue`（`0` = A 股主板，`1` = 香港联交所，`2` = 纳斯达克）与全球化研发强度指标 `global_rd`。以 A 股（`baseCategory = 0`）为基准类别估计多项 Logit（`mlogit`）模型：
1. 报告港股（类别 `1` 相对基准 `0`）关于 `global_rd` 的回归系数 $\hat{\beta}_{1}$（`beta_hk`）与相对风险比 $\text{RRR}_1 = \exp(\hat{\beta}_1)$（`rrr_hk`），以及纳斯达克（类别 `2` 相对基准 `0`）的回归系数 $\hat{\beta}_2$（`beta_us`）与相对风险比 $\text{RRR}_2$（`rrr_us`）。
2. 报告三类上市地关于 `global_rd` 的样本平均边际效应（AME）：基准类 A 股 `ame_a`、港股 `ame_hk`、纳斯达克 `ame_us`（验证三者之和严格等于 0）。
3. **符号反转悖论证明与 IIA 边界**：从多项 Logit 边际效应公式 $\frac{\partial P_j}{\partial x} = P_j(\beta_j - \sum_{m=0}^{J-1} P_m \beta_m)$ 严格解释，为何港股方程的斜率 $\hat{\beta}_1 > 0$（$\text{RRR}_1 > 1$），但 `global_rd` 提高却使企业赴港上市的绝对概率显著**下降**（`ame_hk < 0`）！并简述多项 Logit 依赖的无关备选方案独立性（IIA）假设及其红蓝巴士失效场景。

---

## Q076 · 倾向得分匹配（PSM）选择偏误分解、Rosenbaum-Rubin 固定匹配前分母 SMD 口径与 AUC=0.99 正性崩塌悖论

- **所属章节**：Chap 10 倾向得分匹配(PSM)、合成控制(SCM)与断点回归(RDD) | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`naive_diff`（全样本朴素均值差）、`matched_att`（匹配后精确ATT）、`selection_bias`（消除的选择偏误）、`smd_pre_pct`（匹配前标准化偏差SMD(%)）、`smd_post_pct`（匹配后标准化偏差SMD(%)）

【PSM 偏误精确分解、SMD 固定分母口径与 AUC=0.99 正性崩塌悖论 · Chap 10】某科创贴息效应评估包含 $N = 500$ 家企业（高技术组 $H=1$ 与传统组 $H=0$ 各 250 家）：
- 高技术组（$H=1, n=250$）：200 家获贴息（结果均值 $\bar{Y}_1 = 15.0$），50 家未获贴息（结果均值 $\bar{Y}_0 = 11.5$）；
- 传统组（$H=0, n=250$）：50 家获贴息（结果均值 $\bar{Y}_1 = 8.0$），200 家未获贴息（结果均值 $\bar{Y}_0 = 5.5$）。
1. 精确计算全样本朴素均值差 $\bar{Y}_{T} - \bar{Y}_{C}$（`naive_diff`）、基于倾向得分 $e(H)$ 的 1:1 有放回精确匹配处理组平均处理效应 $\widehat{\text{ATT}}$（`matched_att`）以及匹配消除的选择偏误（`selection_bias`）。
2. **SMD 标准化偏差分母口径陷阱**：设连续协变量「对数资产规模」在匹配前的处理组与对照组均值分别为 $\bar{X}_{T,\text{pre}} = 10.60,\ \bar{X}_{C,\text{pre}} = 9.10$，匹配前组内样本方差分别为 $s_{T,\text{pre}}^2 = 1.48,\ s_{C,\text{pre}}^2 = 1.02$；匹配后配对样本均值变为 $\bar{X}_{T,\text{post}} = 10.45,\ \bar{X}_{C,\text{post}} = 10.36$，而匹配后少量对照样本被高频重复使用导致配对组样本标准差扩大至 $1.50$。严格按 Rosenbaum & Rubin (1985) 标准公式（分母固定采用**匹配前组内合并标准差** $\sqrt{(s_{T,\text{pre}}^2 + s_{C,\text{pre}}^2)/2}$）计算匹配前 SMD 百分数（`smd_pre_pct`）与匹配后 SMD 百分数（`smd_post_pct`），并解释为何匹配后严禁改用匹配后样本标准差作分母，以及为何平衡性检验不能用配对 $t$ 检验 p 值替代 SMD！
3. **第一阶段 AUC = 0.99 悖论**：严格论证为何将只强预测政策分配 $D$ 但不影响潜在结果 $Y(0)$ 的工具型变量塞入倾向得分 Logit 模型、把第一阶段 ROC-AUC 刷到 $0.99$ 反而会彻底摧毁 PSM 因果推断（从共同支撑/正性假设崩溃、对照权重方差爆炸与 Z-bias 三个维度阐述）。

---

## Q077 · 倾向得分匹配（PSM）剥离逆向风险自选择、ROC-AUC 诊断、协变量 SMD 平衡与卡尺 ATT 实战

- **所属章节**：Chap 10 倾向得分匹配(PSM)、合成控制(SCM)与断点回归(RDD) | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q077_psm_matching.csv` (`datasets/Q077_psm_matching.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`naive_spread_diff`（未匹配朴素利差均值差）、`ps_roc_auc`（第一阶段倾向得分ROC-AUC）、`smd_risk_before_pct`（risk_index匹配前SMD(%)）、`smd_risk_after_pct`（risk_index匹配后SMD(%)）、`rubin_b`（匹配后Rubin's B）、`psm_att`（PSM匹配后ATT）、`psm_att_se`（PSM匹配ATT标准误）

【倾向得分匹配（PSM）剥离逆向自选择偏误实战 · Chap 10】数据集 `studio/eval/fe100/datasets/Q077_psm_matching.csv` 包含 500 家发债企业横截面数据：`firm_id`、`green_cert`（1=申请获得绿色第三方认证，0=未认证）、`cost_spread`（发债信用利差，百分点）、`risk_index`（事前信用风险评分）、`lev`（资产负债率）与 `size`（对数资产规模）。由于自身信用风险偏高、杠杆较高的企业更有动机花钱购买第三方认证增信，简单比较会产生严重逆向选择假象。请完成以下分析：
1. 计算未匹配全样本中认证组与未认证组的 `cost_spread` 朴素均值差（`naive_spread_diff`），解释为何其符号为正。
2. 以 `["risk_index", "lev", "size"]` 为混杂协变量执行倾向得分匹配（设定 1:2 有放回最近邻匹配 `k = 2`、概率卡尺 `caliper = 0.05`、开启共同支撑约束 `commonSupport = true`）：
   - 报告第一阶段倾向得分 Logit 模型的 ROC-AUC（`ps_roc_auc`）；
   - 报告核心混杂变量 `risk_index` 匹配前的标准化均值差百分数（`smd_risk_before_pct`）与匹配后的标准化均值差百分数（`smd_risk_after_pct`），以及匹配后整体 Rubin's B 指标（`rubin_b`）；
   - 报告匹配后 `green_cert` 对信用利差的因果处理效应 ATT（`psm_att`）及其标准误（`psm_att_se`）。
3. 说明卡尺约束 `caliper = 0.05` 与共同支撑裁剪如何权衡内部效度（降低坏匹配偏误）与外部效度（丢弃极端高倾向得分处理样本）。

---

## Q078 · 合成控制法（SCM）受污染供体剔除、多量纲特征标准化与前 RMSPE 过滤空间安慰剂检验实战

- **所属章节**：Chap 10 倾向得分匹配(PSM)、合成控制(SCM)与断点回归(RDD) | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q078_scm_policy.csv` (`datasets/Q078_scm_policy.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`contam_scm_att`（未剔除污染供体的有偏ATT）、`clean_scm_att`（干净供体池合成控制ATT）、`clean_pre_rmspe`（干净SCM事前pre-RMSPE）、`clean_mspe_ratio`（干净SCM事后/事前MSPE比值）、`filtered_placebo_p`（过滤后空间安慰剂p值）

【合成控制法（SCM）供体池清洗与空间安慰剂过滤实战 · Chap 10】数据集 `studio/eval/fe100/datasets/Q078_scm_policy.csv` 包含 18 个地区（`R01`–`R18`）2014–2025 年平衡面板（216 行）：处理地区 `R01` 于 `2021` 年实施碳税试点，`is_contaminated_donor` 标记了 `R02` 是否在 2021 年同期自行出台了同类地方碳减排政策（`1` = 受污染供体，`0` = 干净地区），结果变量为碳排放强度 `carbon_int`，预测协变量包含万元级人均 GDP `gdp_pc` 与小数级工业占比 `ind_share`。请调用合成控制工具（协变量纳入 `["gdp_pc", "ind_share"]`，开启预测变量标准化 `standardizePredictors = true`，安慰剂事前误差过滤倍数 `preRmspeFilterRatio = 5`）完成：
1. **供体污染灾难验证**：对比未剔除 `R02` 全样本合成控制估出的事后平均处理效应（`contam_scm_att`）与严格剔除 `is_contaminated_donor = 1` 后在干净供体池（`R03`–`R18`）上估出的平均处理效应（`clean_scm_att`），参照 Abadie et al. (2010) 加州 99 号控烟法案清洗原则阐明为何保留 `R02` 会彻底掩盖政策效应。
2. 在干净供体池合成控制模型中，报告事前均方根预测误差（`clean_pre_rmspe`）、事后/事前均方预测误差比 MSPE Ratio（`clean_mspe_ratio`）以及按事前 RMSPE 5 倍阈值过滤极差拟合地区后的精确空间安慰剂置换 p 值（`filtered_placebo_p`）。
3. 说明：（a）为何 `gdp_pc`（数万量级）与 `ind_share`（0.3–0.6 小数量级）并存时必须执行特征标准化；（b）为何凸组合单纯形权重约束（$w_j \ge 0, \sum w_j = 1$）能防止线性外推偏误，但也决定了处理单元若处于全体供体凸包边界之外将无法获得良好事前拟合（故空间安慰剂检验需过滤高 pre-RMSPE 边界供体）。

---

## Q079 · Sharp/Fuzzy RDD 局部识别、Calonico-Cattaneo-Titiunik (rdrobust) 偏差修正稳健区间与全局多项式/操纵陷阱

- **所属章节**：Chap 10 倾向得分匹配(PSM)、合成控制(SCM)与断点回归(RDD) | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`first_stage_jump`（第一阶段处理率跳跃）、`tau_conventional`（常规Fuzzy RDD点估计）、`tau_bias_corrected`（偏差修正后点估计）、`rb_ci95_low`（rdrobust稳健95%区间下界）、`rb_ci95_high`（rdrobust稳健95%区间上界）

【断点回归 Cattaneo `rdrobust` 偏差修正稳健推断与三大识别陷阱 · Chap 8 & Chap 10】设运行变量 $X_i$ 在政策阈值 $c$ 处触发资格跳跃。
1. 写出模糊断点回归（Fuzzy RDD）识别断点处依从者局部平均处理效应（LATE）的连续性假设与单调性假设；解释为何在均方误差最优带宽 $h_{\text{MSE}} \propto n^{-1/5}$ 下，传统局部线性估计量 $\hat{\tau}_{\text{conv}}(h_{\text{MSE}})$ 的常规 95% 置信区间 $\hat{\tau}_{\text{conv}} \pm 1.96\,\text{SE}_{\text{conv}}$ 渐近覆盖率**严格低于 95%**，必须采用 Calonico, Cattaneo & Titiunik (2014 *Econometrica*, `rdrobust`) 的偏差修正稳健置信区间！
2. 精确解析核算：在阈值 $c$ 处，局部线性三角核（$h_{\text{MSE}}$）估得结果变量右左极限跳跃 $\Delta Y = +1.8900$，实际受处理概率从左侧极限 $0.1500$ 跃升至右侧极限 $0.7800$，常规标准误 $\text{SE}_{\text{conv}} = 0.4000$。进一步通过局部二次拟合估得 $h_{\text{MSE}}$ 下的平滑曲率渐近偏误 $\hat{B}_n = +0.4800$，计入估计偏误项带来的额外方差后，稳健标准误扩大为 $\text{SE}_{\text{rb}} = 0.5200$。按 $z_{0.975} = 1.9600$ 精确计算（保留 4 位小数）：
   - 第一阶段依从率跳跃（`first_stage_jump`）与常规 Fuzzy RDD 点估计（`tau_conventional`）；
   - 偏差修正后的点估计 $\hat{\tau}_{\text{BC}} = \hat{\tau}_{\text{conv}} - \hat{B}_n$（`tau_bias_corrected`）；
   - `rdrobust` 95% 偏差修正稳健置信区间下界（`rb_ci95_low`）与上界（`rb_ci95_high`）。
3. 简述实务中另外两大经典死穴：（a）为何 Gelman & Imbens (2019 *JBES*) 严厉反对在全样本拟合 4–5 阶全局高阶多项式？（b）当 McCrary (2008) / Cattaneo 密度连续性检验在阈值右侧检出显著密度堆积跳跃（$p < 0.001$）时意味着什么？

---

## Q080 · 模糊断点回归（Fuzzy RDD）局部线性三角核估计、rdrobust 偏差修正推断与驱动变量密度操纵检验实战

- **所属章节**：Chap 10 倾向得分匹配(PSM)、合成控制(SCM)与断点回归(RDD) | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q080_fuzzy_rdd.csv` (`datasets/Q080_fuzzy_rdd.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`sharp_itt_jump`（误按Sharp估计的ITT跳跃）、`first_stage_jump`（第一阶段处理率跳跃）、`first_stage_f`（第一阶段F统计量）、`fuzzy_late`（Fuzzy RDD局部平均处理效应）、`fuzzy_se`（Fuzzy RDD常规标准误）、`bias_corrected_late`（rdrobust偏差修正点估计）、`robust_se`（rdrobust稳健标准误）、`manipulation_p`（断点密度操纵检验p值）

【模糊断点回归（Fuzzy RDD）与密度连续性检验实战 · Chap 8 & Chap 10】某指数成分股调整规则以综合市值流动性得分 `score = 0` 为准入门槛，但因存在老成分股缓冲区与委员会豁免条款，门槛两侧均存在不完全依从（`included_d` 为实际是否纳入指数的 0/1 变量）。数据集 `studio/eval/fe100/datasets/Q080_fuzzy_rdd.csv` 记录了门槛附近 1200 只候选股票的 `firm_id`、`score`（运行变量，断点 `cutoff = 0`）、`included_d`（实际处理变量）与机构流动性指标 `inst_liq`。请采用局部线性（`poly = 1`）、三角核（`kernel = "triangular"`）默认最优带宽调用断点回归工具完成：
1. **误把 Fuzzy 当 Sharp 的衰减陷阱**：若忽略实际入选状态 `included_d`，直接按清晰断点（Sharp RDD）估计 `inst_liq` 在 `score = 0` 处的跳跃，报告该约简型意向处理效应（`sharp_itt_jump`），说明为何它严重低估指数纳入的真实因果效应。
2. 执行指定 `treatCol = "included_d"` 的 **模糊断点回归（Fuzzy RDD）**，精确报告：
   - 第一阶段入选概率在断点处的跳跃幅度（`first_stage_jump`）与第一阶段 $F$ 统计量（`first_stage_f`）；
   - 模糊断点局部平均处理效应常规估计值（`fuzzy_late`）及其标准误（`fuzzy_se`）；
   - `rdrobust` 二阶曲率偏差修正后的点估计（`bias_corrected_late`）与稳健标准误（`robust_se`）。
3. 报告运行变量 `score` 在断点 `0` 处的密度连续性（操纵）检验 p 值（`manipulation_p`），判断候选企业是否存在人为操纵得分跨过门槛的行为。

---

## Q081 · MLE 三大检验有限样本严格不等式 Wald ≥ LR ≥ LM 证明与非线性重参数化 Wald 漂移陷阱

- **所属章节**：Chap 11 极大似然估计(MLE)三检验与主成分分析(PCA) | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`mle_wald`（正态MLE的Wald统计量）、`mle_lr`（正态MLE的LR统计量）、`mle_lm`（正态MLE的LM统计量）、`wald_theta`（原始线性参数化Wald值）、`wald_cubic`（三次重参数化后Wald值）

【MLE 三大检验有限样本不等式 $W \ge LR \ge LM$ 与非线性重参数化陷阱 · Chap 11】完成以下两部分理论证明与精确计算：
1. **有限样本严格不等式证明与计算**：在正态线性回归模型 $y = X\beta + u,\ u \sim N(0, \sigma^2 I_T)$ 中用极大似然法（MLE 方差估计分母为 $T$）检验 $q = 2$ 个线性约束 $H_0: R\beta = r$。已知样本量 $T = 50$，受限模型残差平方和 $SSR_R = 132.0$，无约束模型残差平方和 $SSR_U = 100.0$。
   - 利用 $W = T\frac{SSR_R - SSR_U}{SSR_U}$、$LR = T\ln\left(\frac{SSR_R}{SSR_U}\right)$ 与 $LM = T\frac{SSR_R - SSR_U}{SSR_R}$，结合对数不等式 $x \ge \ln(1+x) \ge \frac{x}{1+x}\ (x \ge 0)$ 严格证明有限样本下恒有 $W \ge LR \ge LM$（仅当 $\hat{\theta}_U = \tilde{\theta}_R$ 时取等号）；
   - 精确计算本例的 MLE Wald 统计量（`mle_wald`）、似然比统计量（`mle_lr`）与拉格朗日乘数统计量（`mle_lm`），并对照 $\chi^2(2)$ 在 $\alpha = 0.001$ 水平的临界值 $13.8155$ 指出三者在小样本下的结论冲突。
2. **非线性重参数化漂移证明**：设单参数极大似然估计得 $\hat{\theta} = 0.80$，渐近标准误 $\text{SE}(\hat{\theta}) = 0.10$。检验经济原假设 $H_0: \theta = 0.50$：
   - 计算原始参数化下的 Wald 统计量 $W_\theta$（`wald_theta`）；
   - 若另一位研究者将完全等价的原假设改写为三次方形式 $H_0': g(\theta) = \theta^3 = 0.125$，利用 Delta 方法求变换后的 Wald 统计量 $W_{\theta^3}$（`wald_cubic`），解释为何代数等价改写竟令 Wald 统计量腰斩（从 1% 显著退化为不满足 1% 显著），而似然比统计量 $LR$ 却对任意一对一单调重参数化严格不变！

---

## Q082 · 主成分分析（PCA）Bartlett 球形检验、KMO < 0.50 诚实拒用门禁与方差贡献归一化综合指数实战

- **所属章节**：Chap 11 极大似然估计(MLE)三检验与主成分分析(PCA) | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q082_pca_valid.csv` (`datasets/Q082_pca_valid.csv`)、`Q082_pca_noise.csv` (`datasets/Q082_pca_noise.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`noise_bartlett_chi2`（表2的Bartlett球形卡方）、`noise_kmo`（表2的整体KMO(低于0.5)）、`valid_kmo`（表1的整体KMO）、`valid_bartlett_chi2`（表1的Bartlett球形卡方）、`valid_eig1`（表1第一特征值λ1）、`valid_eig2`（表1第二特征值λ2）、`valid_cum2_pct`（表1前2主成分累计方差(%)）、`comp_w1`（综合指数PC1归一化权重）、`comp_w2`（综合指数PC2归一化权重）

【PCA 适用性双重门禁（KMO < 0.50 拒用陷阱）与综合指数权重实战 · Chap 11】工作区提供两份待构建综合指标的企业特征表（各 180 家上市公司）：
- 表 1 `studio/eval/fe100/datasets/Q082_pca_valid.csv`：企业数字化转型四指标 `cloud_inv`、`ai_staff`、`data_patents`、`fintech_rev`（量纲差异巨大）；
- 表 2 `studio/eval/fe100/datasets/Q082_pca_noise.csv`：某学生拼凑的四项财务比率 `m1, m2, m3, m4`。
请基于**标准化相关系数矩阵（`standardize = true`）**分别对两表执行 PCA 适用性检验与特征分解：
1. **表 2 的 KMO 门禁拦截陷阱**：报告表 2 的 Bartlett 球形度检验卡方统计量（`noise_bartlett_chi2`）与整体 KMO 统计量（`noise_kmo`）。解释为何表 2 的 Bartlett 检验在 1% 水平极度显著拒绝单位阵原假设，但 KMO 却严格低于 `0.50`？按第十一章 Kaiser 门禁规范，此时能否强行提取主成分构建综合指数？
2. **表 1 的主成分提取与综合指数构建**：
   - 报告表 1 的整体 KMO 统计量（`valid_kmo`）与 Bartlett 球形度卡方统计量（`valid_bartlett_chi2`）；
   - 报告表 1 的第一主成分特征值 $\lambda_1$（`valid_eig1`）、第二主成分特征值 $\lambda_2$（`valid_eig2`）以及前两个主成分的累计方差贡献率百分数（`valid_cum2_pct`）；
   - 按「累计方差贡献率 $\ge 80\%$」准则保留前 2 个主成分构造企业数字化综合指数 $I_i = w_1 F_{1i} + w_2 F_{2i}$，计算归一化方差贡献权重 $w_1 = \lambda_1 / (\lambda_1 + \lambda_2)$（`comp_w1`）与 $w_2 = \lambda_2 / (\lambda_1 + \lambda_2)$（`comp_w2`）。

---

## Q083 · 时间序列 OLS 长程方差膨胀因子、ρ_m=0 零膨胀特例、Newey-West 带宽与季节虚拟变量完全共线陷阱

- **所属章节**：Chap 12 时间序列基础、ARIMA、趋势诊断与单位根 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`lrv_vif`（长程方差膨胀因子）、`se_mult`（真实标准误膨胀倍数）、`true_type1_pct`（名义5%检验真实第一类错误率(%)）、`nw_bandwidth_l`（Newey-West带宽L(T=400)）、`vif_when_rhom_zero`（ρ_m=0时的方差膨胀因子）、`new_intercept_m12`（改以12月为基准的新截距）

【时间序列 OLS 长程方差膨胀证明、$\rho_m=0$ 特例与季节哑变量陷阱 · Chap 12】完成两部分理论证明与精确核算：
1. **长程方差膨胀与 Newey-West HAC**：在时间序列回归 $y_t = \alpha + \beta x_t + u_t$（样本长度 $T = 400$）中，设零均值回归元 $x_t = \rho_m x_{t-1} + v_t$（$\rho_m = 0.75$）与扰动项 $u_t = \rho_u u_{t-1} + \varepsilon_t$（$\rho_u = 0.80$）均为独立平稳一阶自回归过程（$v_t \perp \varepsilon_s$）。
   - 从夹心渐近方差分子 $\text{LRV}(x_t u_t) = \sum_{k=-\infty}^{\infty} \text{Cov}(x_t u_t, x_{t-k} u_{t-k})$ 出发，推导经典同方差独立 OLS 方差公式低估真实渐近方差的精确膨胀倍数 $\text{VIF}_{\text{LRV}} = \frac{1 + \rho_m \rho_u}{1 - \rho_m \rho_u}$；
   - 代入 $\rho_m = 0.75,\ \rho_u = 0.80,\ T = 400$，精确计算：长程方差膨胀因子（`lrv_vif`）、标准误低估倍数（`se_mult`）、名义 5% 双侧朴素 OLS $t$ 检验（按渐近临界值 $1.9600$）的**真实第一类错误率百分数**（`true_type1_pct`），以及 Newey-West 经验截断带宽 $L = \lfloor 4(T/100)^{2/9} \rfloor$（`nw_bandwidth_l`）；
   - **关键特例**：当残差存在极强序列相关 $\rho_u = 0.95$，但解释变量本身是白噪声（$\rho_m = 0$）时，渐近方差膨胀因子等于多少（`vif_when_rhom_zero`）？解释为何此时普通 OLS 标准误渐近不发生低估。
2. **季节虚拟变量陷阱（Chap 12 S19–20）**：在含截距项 $\beta_0$ 的月度销售额回归中，若同时放入全部 12 个月份虚拟变量 $M_1, \dots, M_{12}$ 为何导致设计矩阵 $X'X$ 严格奇异？若省略 1 月（$M_1$）估得 $\hat{\beta}_0 = 50.0,\ \hat{\gamma}_{12} = +18.0$，现改以 12 月（$M_{12}$）为省略基准组重新回归，求新模型的截距项 $\tilde{\beta}_0$（`new_intercept_m12`），并证明全样本拟合值 $\hat{y}_t$ 与 $R^2$ 严格不变。

---

## Q084 · AR(3) 共轭复根内生周期 2π/|arg(λ)| 反推与 MA(1) θ vs 1/θ 可逆性对偶等价证明

- **所属章节**：Chap 12 时间序列基础、ARIMA、趋势诊断与单位根 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`cycle_period_qtrs`（AR(3)内生商业周期(季度)）、`amp_half_life`（复根振幅衰减半衰期(季度)）、`ar3_phi1`（AR(3)一阶系数φ1）、`ar3_phi2`（AR(3)二阶系数φ2）、`ar3_phi3`（AR(3)三阶系数φ3）、`ma1_rho1`（MA(1)一阶自相关ρ1）、`dual_sigma2`（对偶不可逆新息方差）

【AR(3) 共轭复根内生商业周期与 MA(1) 可逆性对偶证明 · Chap 12】完成以下两部分精确推导：
1. **AR(3) 共轭复根与内生周期（Chap 12 S41）**：某季度信贷增速过程 $y_t = \phi_1 y_{t-1} + \phi_2 y_{t-2} + \phi_3 y_{t-3} + \varepsilon_t$ 的算子因式分解 $(1 - \phi_1 L - \phi_2 L^2 - \phi_3 L^3) = (1 - \lambda_1 L)(1 - \lambda_2 L)(1 - \lambda_3 L)$ 具有一个负实特征根 $\lambda_1 = -0.40$ 与一对共轭复根 $\lambda_{2,3} = r e^{\pm i\omega}$，其中模长 $r = 0.80$、辐角 $\omega = \pi / 6$ 弧度。
   - 验证平稳性条件，精确计算共轭复根诱发的内生商业周期长度 $P = 2\pi / |\omega|$（季度，`cycle_period_qtrs`）以及周期振幅衰减半衰期 $\ln(0.5)/\ln(r)$（季度，`amp_half_life`）；
   - 展开因式分解精确反推三个自回归系数 $\phi_1$（`ar3_phi1`）、$\phi_2$（`ar3_phi2`）与 $\phi_3$（`ar3_phi3`）。
2. **MA(1) 可逆性对偶与观测等价性**：考虑可逆一阶移动平均过程 $y_t = \varepsilon_t - 0.40\,\varepsilon_{t-1}$，$\varepsilon_t \sim \text{WN}(0, \sigma^2 = 2.50)$（即 $\theta = -0.40$）。
   - 计算该过程的一阶自相关系数 $\rho_1$（`ma1_rho1`）；
   - 构造其不可逆对偶 MA(1) 过程 $y_t = \tilde{\varepsilon}_t + \tilde{\theta}\,\tilde{\varepsilon}_{t-1}$（其中 $\tilde{\theta} = 1/\theta = -2.50$），求使该对偶过程与原过程拥有**完全相同的无条件方差 $\gamma_0$ 及全部阶自相关函数**的对偶新息方差 $\tilde{\sigma}^2$（`dual_sigma2`）；并从 AR($\infty$) 逆展开式收敛性严格证明为何计量估计必须施加可逆性约束 $|\theta| < 1$。

---

## Q085 · ARMA(1,1) Yule-Walker 递推在 k≤q 处的断裂证明、Wold 多步预测误差方差与 Box-Jenkins 阶数识别

- **所属章节**：Chap 13 向量自回归(VAR)、脉冲响应、方差分解与协整 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`arma_mean`（ARMA(1,1)无条件均值μ）、`psi_1`（一阶Wold冲击权重ψ1）、`gamma_0`（无条件方差γ0）、`fev_3`（3步预测误差方差FEV_3）、`arma_rho1`（一阶自相关系数ρ1）、`arma_rho2`（二阶自相关系数ρ2）

【ARMA(1,1) Yule-Walker 断裂定理、Wold 权重与 Box-Jenkins 选模准则 · Chap 13】设平稳且可逆的 ARMA(1,1) 过程为：
$$y_t = 0.60 + 0.80\,y_{t-1} + \varepsilon_t - 0.30\,\varepsilon_{t-1}, \qquad \varepsilon_t \sim \text{WN}(0,\ \sigma^2 = 1.0)$$
1. 求出该过程的无条件均值 $\mu$（`arma_mean`）、Wold 无穷阶移动平均表示 $y_t - \mu = \sum_{j=0}^\infty \psi_j \varepsilon_{t-j}$ 的一阶与二阶冲击乘数 $\psi_1$（`psi_1`）、$\psi_2$（`psi_2`），以及无条件方差 $\gamma_0$（`gamma_0`）和 3 步向前预测误差方差 $\text{FEV}_3 = \text{Var}(y_{T+3} - \hat{y}_{T+3|T})$（`fev_3`）。
2. **Yule-Walker 断裂严格证明**：通过对中心化方程两边同乘 $(y_{t-k} - \mu)$ 取期望，精确推导一阶自相关系数 $\rho_1$（`arma_rho1`）与二阶自相关系数 $\rho_2$（`arma_rho2`），证明为何纯自回归模型的 Yule-Walker 递推式 $\rho_k = \phi \rho_{k-1}$ 在 $k = 1 \le q$ 处**严格失效**（$\rho_1 \neq 0.80$），而对一切 $k > q$ 恢复成立！同时指出若某同学直接用样本一阶自相关 $\hat{\rho}_1$ 当作 ARMA(1,1) 中 $\phi$ 的矩估计，将产生怎样的方向偏误。
3. 归纳 Box-Jenkins 方法下 `AR(p)`、`MA(q)`、`ARMA(p,q)` 的 ACF/PACF 截尾与拖尾判别准则，并证明为何样本量 $T \ge 8$ 时 BIC 对冗余参数的惩罚严格重于 AIC（以及 ARMA($p+1, q+1$) 共根不可识别陷阱）。

---

## Q086 · 不可逆两步趋势诊断顺序（分段均值-标准差相关→对数→去趋势 vs 差分）与过度差分注入 MA 单位根实战

- **所属章节**：Chap 13 向量自回归(VAR)、脉冲响应、方差分解与协整 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q086_trend_overdiff.csv` (`datasets/Q086_trend_overdiff.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`raw_mean_sd_corr`（原始序列8段均值与标准差相关系数）、`log_trend_slope`（对数序列确定性时间趋势斜率）、`overdiff_var_ratio`（过度差分与原序列方差比）、`overdiff_rho1`（过度差分一阶自相关ρ1）、`overdiff_rho2`（过度差分二阶自相关ρ2）

【两步趋势不可逆诊断顺序与白噪声过度差分陷阱实战 · Chap 13】数据集 `studio/eval/fe100/datasets/Q086_trend_overdiff.csv` 包含 $T = 320$ 期宏观金融月度序列：`t`（$1\dots 320$）、`nominal_rev`（名义跨境结算额）、`log_rev`（自然对数 $\ln(\text{nominal\_rev})$）、`stationary_spread`（原本已平稳的零均值白噪声利差冲击 $x_t$）以及某分析师盲目一阶差分生成的 `overdiff_spread`（$w_t = \Delta x_t$）。请结合第十三章两步诊断法与时间序列工具完成：
1. **不可逆两步趋势诊断核验**：
   - 将 `nominal_rev` 按时间顺序等分为 8 段（每段 40 期），计算 8 段「组样本均值」与「组样本标准差（$n-1$ 分母）」之间的皮尔逊相关系数（`raw_mean_sd_corr`）；解释为何若颠倒顺序、在未取对数前直接观察波动幅度随时间扩大，会将对数线性确定性趋势误判为随机游走！
   - 对取对数后的 `log_rev` 关于时间趋势 `t` 做线性 OLS 去趋势回归 `log_rev = a + b * t + u_t`，报告确定性趋势斜率 $b$（`log_trend_slope`）。
2. **过度差分（Over-Differencing）理论与实测**：
   - 报告 `overdiff_spread` 与原始平稳序列 `stationary_spread` 的样本方差比值 $\text{Var}(w_t)/\text{Var}(x_t)$（`overdiff_var_ratio`）以及 `overdiff_spread` 的样本一阶自相关系数 $\hat{\rho}_1$（`overdiff_rho1`）与二阶自相关系数 $\hat{\rho}_2$（`overdiff_rho2`）；
   - 对比理论真值（方差比 $2.0000$、$\rho_1 = -0.5000$、$\rho_2 = 0.0000$），说明为何过度差分向模型人为注入了不可逆的 MA(1) 单位根（$\theta = -1$），导致自回归近似彻底发散。

---

## Q087 · ADF 近单位根（φ=0.96）低功效误读陷阱、Granger-Newbold 伪回归判伪与 Engle-Granger 协整 ECM 实战

- **所属章节**：Chap 13 向量自回归(VAR)、脉冲响应、方差分解与协整 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q087_adf_spurious_coint.csv` (`datasets/Q087_adf_spurious_coint.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`adf_rate_stat`（高持续利率ADF统计量）、`spurious_ols_t`（伪回归朴素OLS的t值）、`spurious_dw`（伪回归Durbin-Watson值）、`spurious_eg_tau`（伪回归残差EG协整τ统计量）、`coint_longrun_beta`（真实协整长期均衡斜率）、`true_eg_tau`（真实协整残差EG统计量）、`ecm_adj_speed`（ECM误差修正调整速度系数）

【ADF 近单位根低功效、伪回归判伪与 Engle-Granger 误差修正模型实战 · Chap 12 & Chap 13】数据集 `studio/eval/fe100/datasets/Q087_adf_spurious_coint.csv` 包含 $T = 140$ 期时间序列：`t`、高持续性均值回复利率 `rate_near_ur`（真实生成过程 $\phi = 0.96 < 1$）、一阶单整序列 `rw_y`、与 `rw_y` 完全独立的随机游走 `rw_spurious_x`，以及与 `rw_y` 共享共同随机趋势的 `rw_coint_x`。请调用时间序列与协整工具完成：
1. **ADF 原假设方向与近单位根低功效陷阱**：对 `rate_near_ur` 执行含常数项 ADF 单位根检验，报告 ADF $t$ 统计量（`adf_rate_stat`）。批驳「因为 ADF 未拒绝原假设（$p > 0.05$），所以严格证明了利率服从随机游走」这一审稿高频错误。
2. **Granger-Newbold 伪回归判伪**：将 `rw_y` 对独立随机游走 `rw_spurious_x` 运行普通水平 OLS 回归并执行 Engle-Granger 残差协整检验（`ecmLags = 1`），报告水平回归朴素 $t$ 统计量（`spurious_ols_t`）、Durbin-Watson 统计量（`spurious_dw`）以及残差 Engle-Granger 协整检验 $\tau$ 统计量（`spurious_eg_tau`），指出满足「高 $R^2$ / 极显著 $t$ 但 $R^2 > DW$ 且残差非平稳」的伪回归特征。
3. **真实协整与误差修正模型（ECM）**：对 `rw_y` 与 `rw_coint_x` 执行 Engle-Granger 两步协整检验与 ECM（`ecmLags = 1`），报告长期超一致均衡斜率（`coint_longrun_beta`）、残差协整检验 $\tau$ 统计量（`true_eg_tau`，注意临界值须用更严苛的 MacKinnon 协整临界值而非标准 ADF $-2.86$！）以及短期误差修正调整速度系数（`ecm_adj_speed`，验证其显著为负以保证均值拉回均衡）。

---

## Q088 · Box-Jenkins ARIMA 五步法建模、残差 Ljung-Box 白噪声诊断与 80/20 样本外 RMSE 选模实战

- **所属章节**：Chap 13 向量自回归(VAR)、脉冲响应、方差分解与协整 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q088_arima_oos.csv` (`datasets/Q088_arima_oos.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`ma1_resid_lb_q`（MA(1)残差Ljung-Box Q统计量）、`ma1_resid_lb_p`（MA(1)残差Ljung-Box p值）、`ar1_phi`（AR(1)自回归系数φ1）、`ar1_bic`（AR(1)模型BIC）、`ar1_insample_rmse`（AR(1)样本内RMSE）、`ar1_oos_rmse`（AR(1)的80/20样本外RMSE）、`over_bic`（ARIMA(3,0,2)过拟合模型BIC）、`over_insample_rmse`（ARIMA(3,0,2)样本内RMSE）

【Box-Jenkins 五步法建模、残差白噪声诊断与样本外 RMSE 否决过拟合实战 · Chap 13】数据集 `studio/eval/fe100/datasets/Q088_arima_oos.csv` 包含 $T = 250$ 期平稳信用利差序列 `spread_y`（时间索引 `t`）。请遵循第十三章 Box-Jenkins 五步闭环流程（设定 80/20 样本外验证切分 `oosFrac = 0.2`），对比欠拟合模型 `ARIMA(0,0,1)`、简约基准模型 `ARIMA(1,0,0)` 与高阶复杂模型 `ARIMA(3,0,2)`：
1. **欠拟合残差检验**：拟合 `ARIMA(0,0,1)`（即 MA(1)），报告其残差 Ljung-Box 白噪声检验 Q 统计量（`ma1_resid_lb_q`）与对应 p 值（`ma1_resid_lb_p`），判断 MA(1) 是否充分提取了序列动态信息。
2. **简约模型 vs 高阶过拟合模型对比**：分别拟合 `ARIMA(1,0,0)` 与 `ARIMA(3,0,2)`，精确报告：
   - `ARIMA(1,0,0)` 的一阶自回归系数估计值（`ar1_phi`）、BIC 信息准则（`ar1_bic`）、样本内 RMSE（`ar1_insample_rmse`）与后 20% 样本外预测 RMSE（`ar1_oos_rmse`）；
   - `ARIMA(3,0,2)` 的 BIC 信息准则（`over_bic`）与样本内 RMSE（`over_insample_rmse`）。
3. 结合实算数据说明为何**绝不能以最小化样本内 RMSE 作为时间序列选模标准**，以及 BIC 简约原则与第 5 步样本外（80/20 OOS）验证在防范过拟合中的协同作用。

---

## Q089 · VAR(1) 伴随矩阵谱半径平稳性、强同期负相关下 Cholesky 正反排序 FEVD 剧烈漂移与 Granger 因果检验实战

- **所属章节**：Chap 13 向量自回归(VAR)、脉冲响应、方差分解与协整 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q089_var_cholesky.csv` (`datasets/Q089_var_cholesky.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`companion_max_eig`（伴随矩阵最大特征值模长）、`resid_contemp_corr`（约简型残差同期相关系数）、`fevd_order_a_h2_pct`（排序A下h=2的FEVD占比(%)）、`fevd_order_b_h2_pct`（排序B下h=2的FEVD占比(%)）、`fevd_swing_pp`（正反排序FEVD漂移幅度(百分点)）、`granger_f_stress_to_ind`（fin_stress对ind_growth的Granger F值）

【VAR 稳定性、Cholesky 变量排序敏感性与 Granger 检验实战 · Chap 13】数据集 `studio/eval/fe100/datasets/Q089_var_cholesky.csv` 包含 $T = 220$ 期金融压力指数 `fin_stress` 与工业出口增速 `ind_growth` 月度序列（时间列 `t`）。请固定滞后阶数 `lags = 1`（即 `VAR(1)`）调用向量自回归工具完成以下分析：
1. **系统稳定性与同期相关性诊断**：估计 `VAR(1)`，报告伴随矩阵最大特征值模长/谱半径（`companion_max_eig`）以及两方程约简型残差的同期相关系数 $\hat{\rho}_{12}$（`resid_contemp_corr`），说明谱半径满足什么条件才能保证 VMA($\infty$) 脉冲响应收敛。
2. **Cholesky 正交化排序敏感性实测**：
   - 在**排序 A `["fin_stress", "ind_growth"]`**（假定金融压力同期外生冲击工业增速）下，报告第 $h = 2$ 步预测视野（`horizon = 2`）处 `fin_stress` 冲击对 `ind_growth` 预测误差方差分解（FEVD）的贡献百分比（`fevd_order_a_h2_pct`，按百分数数值如 55.12 报告）；
   - 在**反转排序 B `["ind_growth", "fin_stress"]`**（假定工业增速同期不受金融压力冲击）下，报告同一 $h = 2$ 步视野处 `fin_stress` 冲击对 `ind_growth` 的 FEVD 贡献百分比（`fevd_order_b_h2_pct`）以及正反排序造成的绝对百分点漂移幅度（`fevd_swing_pp`）；解释为何残差同期相关 $|\hat{\rho}_{12}|$ 越高，Cholesky 递归三角识别对变量顺序越极度敏感！
3. 报告 `fin_stress` 对 `ind_growth` 的 Granger 因果检验 $F$ 统计量（`granger_f_stress_to_ind`），并严格区分「Granger 预测领先性」与「结构性经济因果效应」。

---

## Q090 · Johansen 多变量协整迹统计量（Trace）与最大特征根（Max-Eigen）序贯秩检验及差分 VAR 误设陷阱实战

- **所属章节**：Chap 13 向量自回归(VAR)、脉冲响应、方差分解与协整 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q090_johansen_vecm.csv` (`datasets/Q090_johansen_vecm.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`joh_lambda1`（第一最大特征值λ1）、`trace_stat_r0`（H0:r=0迹检验统计量）、`max_eig_r0`（H0:r=0最大特征根统计量）、`trace_stat_r1`（H0:r<=1迹检验统计量）、`coint_rank`（5%水平判定协整秩r）

【多变量 Johansen 协整秩序贯检验与 VECM 设定边界实战 · Chap 13】数据集 `studio/eval/fe100/datasets/Q090_johansen_vecm.csv` 记录了三期限国债收益率序列（$T = 240$ 期）：中期利率 `y_mid`、短期利率 `y_short` 与长期利率 `y_long`（均为 $I(1)$ 非平稳序列，时间列 `t`）。请设定 `vars = ["y_mid", "y_short", "y_long"]`、`lags = 2`、确定性趋势项 `detTrend = "constant"` 执行 Johansen 多变量极大似然协整检验：
1. 报告最大典型相关特征根 $\hat{\lambda}_1$（`joh_lambda1`）、检验 $H_0: r = 0$（零协整关系）的迹统计量 $\lambda_{\text{trace}}(0)$（`trace_stat_r0`）与最大特征根统计量 $\lambda_{\max}(0, 1)$（`max_eig_r0`），以及下一步检验 $H_0: r \le 1$ 的迹统计量 $\lambda_{\text{trace}}(1)$（`trace_stat_r1`）。
2. 按 5% 显著性水平序贯判定系统的精确协整秩 $r$（`coint_rank`），并说明这意味着该三维利率系统背后由多少个独立的共同随机趋势（$K - r$ 个单位根因子）驱动！
3. **模型误设陷阱辨析**：（a）在 $K = 3$ 个多变量系统中，为何 Engle-Granger 单方程 OLS 残差法无法识别多个线性无关协整向量且结果依赖被解释变量选取？（b）既然确认 $0 < r < K$，若某研究者为了“消除单位根”直接对一阶差分序列 $(\Delta y_{\text{mid}}, \Delta y_{\text{short}}, \Delta y_{\text{long}})$ 建立纯一阶差分 VAR 模型（不加误差修正项 $ECT_{t-1}$），为何会产生严重的**遗漏变量模型误设**？

---

## Q091 · Foucault et al. (2011) 波动率三元组（Vol1/Vol2/Vol3）精确解析与 β≠1 时 Vol2 > Vol3 严格证明

- **所属章节**：Chap 14 波动率三口径、非对称GARCH族与风险VaR回测 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`sys_vol_pct`（系统性日波动率(%)）、`capm_r2_pct`（CAPM拟合优度R²(%)）、`vol3_pct`（真实特质波动率Vol3(%)）、`leaked_sys_var`（泄漏进Vol2的系统方差(%²)）、`vol2_pct`（市场调整波动率Vol2(%)）

【波动率三元组（`Vol1/Vol2/Vol3`）代数证明与低 Beta 股过度对冲陷阱 · Chap 14】参照第十四章 Foucault, Sraer & Thesmar (2011 *Journal of Finance*) 的三种日度收益波动率度量：`Vol1` 为个股原始日收益率标准差，`Vol2` 为市场调整日收益率 $(r_{i,t} - r_{m,t})$ 的标准差，`Vol3` 为 CAPM 回归残差 $\varepsilon_{i,t}$ 的标准差（真实特质波动率 IVOL）。设股票 $i$ 严格服从单因子市场模型 $r_{i,t} = \alpha_i + \beta_i r_{m,t} + \varepsilon_{i,t}$（$\text{Cov}(r_{m,t}, \varepsilon_{i,t}) = 0$）。
1. 从方差正交分解严格导出 $\text{Vol2}^2 - \text{Vol3}^2$ 的精确闭式表达式，证明对**任意 $\beta_i \neq 1$（不仅限于高 Beta 股 $\beta_i > 1$，对防御型低 Beta 股 $\beta_i < 1$ 同样成立！）**恒有严格不等式 $\text{Vol2} > \text{Vol3}$，并解释低 Beta 股为何在扣除市场收益率 $r_{m,t}$ 后波动率反而被人为注入了系统性市场方差！
2. 精确解析核算：设某公用事业防御股的 $\beta_i = 0.60$，市场指数日波动率 $\sigma_m = 1.50\%$，该股总日波动率 $\text{Vol1} = 1.80\%$。请按百分数数值口径（如 `1.5000` 表示 `1.50%`，平方项按百分数平方口径）精确计算（保留 4 位小数）：
   - 系统性风险日波动率（`sys_vol_pct`）与 CAPM 拟合优度 $R^2$ 百分数（`capm_r2_pct`）；
   - 真实特质波动率 `Vol3` 百分数（`vol3_pct`）；
   - 市场调整波动率 `Vol2` 中泄漏混入的系统性方差项 $(\beta_i - 1)^2 \sigma_m^2$（`leaked_sys_var`）以及 `Vol2` 百分数（`vol2_pct`）。
3. 从测度信息集与风险中性定价测度（$\mathbb{Q}$ vs $\mathbb{P}$）角度，辨析历史已实现波动率（`Vol1`）、特质波动率（`Vol3`）与期权隐含波动率（Implied Volatility，如 VIX）的本质区别。

---

## Q092 · 巴黎泛欧交易所 RM 制度废除准自然实验（Foucault et al. 2011）三重偏误对比与 Amihud 非流动性 DID 实战

- **所属章节**：Chap 14 波动率三口径、非对称GARCH族与风险VaR回测 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q092_euronext_rm_did.csv` (`datasets/Q092_euronext_rm_did.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`naive_post_cs_diff`（改革后朴素截面均值差）、`naive_rm_ba_diff`（RM组朴素前后均值差）、`did_vol3_att`（特质波动率Vol3的DID效应）、`did_vol3_se`（Vol3的DID股票聚类标准误）、`ba_overstate_pct`（朴素前后差相对DID高估幅度(%)）、`did_amihud_att`（Amihud非流动性DID效应）

【Foucault, Sraer & Thesmar (2011 JF) 散户投机与波动率准自然实验实战 · Chap 14】为识别散户噪声交易对个股特质波动率与流动性的因果冲击，数据集 `studio/eval/fe100/datasets/Q092_euronext_rm_did.csv` 模拟复现了巴黎泛欧交易所废除月末延期交割市场（RM 制度，外生抬高 RM 标的散户投机交易成本）的月度面板（80 只股票 × 8 个月 = 640 行）：`stock_id`、`month`（`1..4` 为改革前，`5..8` 为改革后）、`is_rm`（1=原 RM 标的，0=现货对照标的）、`post`、`rm_post`（`is_rm × post`）、`vol3_pct`（月内日度 CAPM 特质波动率 `Vol3`，百分数数值口径如 2.15 表示 2.15%）与 `amihud_illiq`（Amihud 2002 非流动性价格冲击比率）。请完成：
1. **两种朴素估计的致命偏误实算**：
   - 计算改革后子样本（`post = 1`）中 RM 组与现货对照组的 `vol3_pct` 朴素横截面均值差（`naive_post_cs_diff`）；
   - 计算仅在 RM 处理组（`is_rm = 1`）内部的改革后减改革前 `vol3_pct` 朴素前后均值差（`naive_rm_ba_diff`）。
2. **双向固定效应精确 DID 识别**：控制股票固定效应（`stock_id`）与月份固定效应（`month`），标准误聚类在 `stock_id` 层面：
   - 估计 `rm_post` 对特质波动率 `vol3_pct` 的净因果效应（`did_vol3_att`）及其聚类标准误（`did_vol3_se`），计算朴素前后差绝对幅度相对精确 DID 绝对幅度的高估百分比（`ba_overstate_pct`）；
   - 估计 `rm_post` 对 `amihud_illiq` 的 DID 效应（`did_amihud_att`）。
3. **经济学机制闭环**：为什么散户噪声交易撤出后，Amihud 非流动性价格冲击比率反而显著**下降**（即市场流动性改善而非恶化）？写出 Amihud (2002) 指标定义并从知情/噪声交易逆向选择模型或流动性提供视角阐释 Foucault et al. (2011) 的核心发现。

---

## Q093 · 超额波动率之谜（Shiller/Wachter）与特质波动率之谜（IVOL Puzzle）三派文献对决及 Merton 欠分散溢价计算

- **所属章节**：Chap 14 波动率三口径、非对称GARCH族与风险VaR回测 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`capm_excess_pct`（完全分散CAPM年化超额收益(%)）、`merton_ivol_prem_pct`（Merton欠分散特质风险溢价(%)）、`merton_total_excess_pct`（Merton总均衡年化超额收益(%)）、`ang_annualized_spread_pct`（Ang等(2006)年化高减低IVOL利差(%)）

【第十四章两大波动率资产定价之谜：理论对决与 Merton (1987) 欠分散溢价精确核算 · Chap 14】结合第十四章课件文献体系完成深度理论剖析与定量核算：
1. **超额波动率之谜（Excess Volatility Puzzle）**：阐述 Shiller (1981) 与 LeRoy & Porter (1981) 提出的核心实证矛盾（现实股价波动率远超未来股利现值理性边界），并对比 Campbell-Shiller (1988) 时变折现率分解与 Wachter (2013 *JF*) 时变罕见宏观灾难概率（Time-Varying Rare Disaster Probability）如何解释该异象。
2. **特质波动率之谜（Idiosyncratic Volatility Puzzle）三派文献精准对决**：
   - 系统归纳并对比三派里程碑文献的核心结论与成因解释：（i）**Merton (1987 *JF*)** 不完全信息/欠分散均衡理论；（ii）**Ang, Hodrick, Xing & Zhang (2006 *JF*)** 实证异象发现；（iii）**Bali & Cakici (2008 *JFQA*)** 稳健性质疑与微结构消解。
3. **定量对比核算**：
   - 在 Merton (1987) 受限投资者认知度（Investor Recognition）均衡中，个股预期超额收益满足 $E[R_i] - R_f = \beta_i (E[R_m]-R_f) + \gamma x_i (1 - q_i) \sigma_{\varepsilon,i}^2$。设市场风险厌恶系数 $\gamma = 3.0$，股票 $i$ 的市场权重 $x_i = 0.04$，投资者知晓并持有比例仅 $q_i = 0.15$，年化特质波动率 $\sigma_{\varepsilon,i} = 50\%$（即 $\sigma_{\varepsilon,i} = 0.50$），$\beta_i = 1.10$，年化市场风险溢价 $6.00\%$。按百分数数值口径（如 `6.6000` 表示 `6.60%`）计算完全分散 CAPM 基准年化超额收益（`capm_excess_pct`）、Merton 特质波动率正风险补偿（`merton_ivol_prem_pct`）及总均衡年化超额收益（`merton_total_excess_pct`）；
   - 若实证观测到如 Ang et al. (2006) 市值加权最高与最低 IVOL 五分位组合月度超额收益差为 $-1.06\%$/月，计算其简单年化（$\times 12$）利差百分数（`ang_annualized_spread_pct`），并解释彩票型偏好（Barberis & Huang 2001）/ 套利限制卖空约束如何造成理论正溢价与实证负溢价的剧烈背离。

---

## Q094 · Engle ARCH-LM 检验、GARCH(1,1)=ARCH(∞) 无穷展开与多步方差预测 h-1 幂次陷阱证明

- **所属章节**：Chap 14 波动率三口径、非对称GARCH族与风险VaR回测 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`arch_lm_stat`（Engle ARCH-LM(4)统计量）、`arch_inf_lag4_w`（ARCH(∞)第4阶冲击权重αβ³）、`garch_persistence`（GARCH波动持续性α+β）、`uncond_ann_vol_pct`（长期无条件年化波动率(%)）、`vol_half_life_days`（波动冲击半衰期(交易日)）、`var_forecast_h15`（第15步日条件方差预测）、`ann_vol_forecast_h15_pct`（第15步年化波动率预测(%)）

【ARCH-LM 检验、GARCH(1,1)=ARCH($\infty$) 展开与多步预测 $h-1$ 幂次陷阱 · Chap 14】完成以下推导与精确计算：
1. 在 $T = 600$ 个交易日的均值方程残差序列 $\{\hat{u}_t\}$ 上，将 $\hat{u}_t^2$ 对自身 $q = 4$ 阶滞后项做辅助 OLS 回归得到拟合优度 $R^2 = 0.0450$。计算 Engle (1982) ARCH-LM 检验统计量（`arch_lm_stat`），并归纳高阶纯 $\text{ARCH}(q)$ 模型的三大结构性缺陷。
2. 设 $\text{GARCH}(1,1)$ 方差方程为 $\sigma_t^2 = \omega + \alpha u_{t-1}^2 + \beta \sigma_{t-1}^2$，估得 $\hat{\omega} = 0.000010$（日收益小数平方口径）、$\hat{\alpha} = 0.0700$、$\hat{\beta} = 0.9000$，且已知基于 $T$ 期信息集的 **1 步向前**条件方差精确值 $\hat{\sigma}_{T+1}^2 = 0.001200$。请精确推导并计算：
   - 将 $\sigma_t^2$ 迭代展开为等价的 $\text{ARCH}(\infty)$ 表示 $\sigma_t^2 = c_0 + \sum_{j=1}^\infty \theta_j u_{t-j}^2$，求第 4 阶历史平方冲击 $u_{t-4}^2$ 的权重系数 $\theta_4$（`arch_inf_lag4_w`，保留 6 位小数）；
   - 波动率持续性参数（`garch_persistence`）、长期无条件年化波动率百分数 $\sqrt{252\,\bar{\sigma}^2}\times 100$（`uncond_ann_vol_pct`，保留 4 位小数）以及方差冲击衰减半衰期天数（`vol_half_life_days`）；
   - **多步预测幂次陷阱**：严格从 $\hat{\sigma}_{T+h}^2 - \bar{\sigma}^2 = (\alpha+\beta)(\hat{\sigma}_{T+h-1}^2 - \bar{\sigma}^2)$ 递推证明第 $h$ 步（$h \ge 1$）方差预测相对于已知起点 $\hat{\sigma}_{T+1}^2$ 的衰减幂次是 $h - 1$ 而非 $h$！据此精确计算 **第 $h = 15$ 个交易日**的条件方差预测值 $\hat{\sigma}_{T+15}^2$（`var_forecast_h15`，保留 6 位小数）及其对应年化波动率百分数（`ann_vol_forecast_h15_pct`，保留 4 位小数）。

---

## Q095 · GJR-GARCH（γ>0，平稳条件 α+0.5γ+β<1）vs EGARCH（γ<0）相反杠杆符号约定与新闻冲击曲线 NIC 证明

- **所属章节**：Chap 14 波动率三口径、非对称GARCH族与风险VaR回测 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`gjr_true_persistence`（GJR真实持续性α+0.5γ+β）、`gjr_uncond_var`（GJR长期无条件方差）、`gjr_nic_pos2`（GJR在z=+2处条件方差）、`gjr_nic_neg2`（GJR在z=-2处条件方差）、`gjr_nic_ratio`（GJR新闻冲击曲线非对称比）、`egarch_nic_ratio`（EGARCH新闻冲击曲线非对称比）

【非对称波动率模型双重核心陷阱：GJR 平稳性边界与 GJR vs EGARCH 相反杠杆符号约定 · Chap 14】设标准化新息 $z_t = u_t / \sigma_t$ 服从关于零对称的独立同分布（$E[z_t]=0,\ E[z_t^2]=1,\ P(z_t<0)=0.5$）。对比以下两个已估计的非对称波动率模型：
- **GJR-GARCH(1,1)**：$\sigma_{t+1}^2 = 0.06 + 0.05\,u_t^2 + 0.16\,u_t^2 \mathbf{1}[u_t < 0] + 0.84\,\sigma_t^2$；
- **EGARCH(1,1)**：$\ln(\sigma_{t+1}^2) = -0.02 + 0.18\big(|z_t| - \sqrt{2/\pi}\big) - 0.12\,z_t + 0.92\,\ln(\sigma_t^2)$。
请完成严格数学证明与精确核算（保留 4 位小数）：
1. **GJR 协方差平稳性陷阱**：某审稿意见声称「GJR 模型的参数和 $0.05 + 0.16 + 0.84 = 1.05 > 1$，因此方差发散非平稳」。请通过对 GJR 方程两边取无条件期望（利用 $u_t = \sigma_t z_t$ 及 $z_t$ 的独立对称性 $E[z_t^2 \mathbf{1}[z_t<0]] = 1/2$）严格证明该判断错误！计算 GJR 真实的方差持续性系数（`gjr_true_persistence`）及长期无条件方差 $\bar{\sigma}^2$（`gjr_uncond_var`）。
2. **相反杠杆效应符号约定与参数正定性对比**：明确指出股票市场「坏消息（负收益）比等幅好消息引发更高未来波动率」的金融学杠杆效应（Black 1976）在 GJR-GARCH 与 Nelson (1991) EGARCH 中对非对称参数 $\gamma$ 的**截然相反符号要求**，并解释为何 EGARCH 无需对任何回归系数施加非负不等式约束。
3. **新闻冲击曲线（News Impact Curve, NIC）非对称比值计算**：固定当期条件波动率 $\sigma_t = 1.0$，分别计算 GJR 模型在好消息 $z_t = +2$ 处的下期方差（`gjr_nic_pos2`）、坏消息 $z_t = -2$ 处的下期方差（`gjr_nic_neg2`）、GJR 的坏好消息方差比 $\sigma_{t+1}^2(-2)/\sigma_{t+1}^2(+2)$（`gjr_nic_ratio`），以及 EGARCH 模型在 $\sigma_t = 1.0$ 处的坏好消息方差比 $\sigma_{t+1}^2(-2)/\sigma_{t+1}^2(+2)$（`egarch_nic_ratio`）。

---

## Q096 · GJR-GARCH 与 EGARCH 实证拟合、相反杠杆参数符号核验、NIC 比值与事后标准化残差诊断实战

- **所属章节**：Chap 14 波动率三口径、非对称GARCH族与风险VaR回测 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q096_gjr_egarch.csv` (`datasets/Q096_gjr_egarch.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`pre_arch_lm`（事前ARCH-LM(4)统计量）、`gjr_gamma`（GJR杠杆参数γ(>0)）、`gjr_persistence`（GJR持续性系数）、`gjr_nic_ratio`（GJR新闻冲击曲线比(-2/+2)）、`egarch_gamma`（EGARCH杠杆参数γ(<0)）、`egarch_nic_ratio`（EGARCH新闻冲击曲线比(-2/+2)）、`post_arch_lm_p`（事后标准化残差ARCH-LM p值）

【GJR-GARCH vs EGARCH 实证拟合与相反杠杆符号核验实战 · Chap 14】数据集 `studio/eval/fe100/datasets/Q096_gjr_egarch.csv` 记录了某股指 $T = 850$ 个交易日的日收益率 `ret_pct`（时间列 `day`）。请调用非对称 GARCH 族估计工具（高斯分布正态 QML，`dist = "normal"`）完成以下实证核验：
1. 报告事前原始均值残差平方的 Engle ARCH-LM(4) 统计量（`pre_arch_lm`），验证是否存在显著波动聚集。
2. 分别在同一序列上拟合 **GJR-GARCH**（`variant = "gjr"`）与 **EGARCH**（`variant = "egarch"`）：
   - 报告 GJR-GARCH 的非对称杠杆参数估计值 $\hat{\gamma}_{\text{GJR}}$（`gjr_gamma`）、波动率持续性 $\hat{\alpha} + 0.5\hat{\gamma} + \hat{\beta}$（`gjr_persistence`）以及 $z = -2$ 相对 $z = +2$ 的新闻冲击曲线方差比（`gjr_nic_ratio`）；
   - 报告 EGARCH 的非对称杠杆参数估计值 $\hat{\gamma}_{\text{EGARCH}}$（`egarch_gamma`）及其新闻冲击曲线方差比（`egarch_nic_ratio`）；
   - 报告 GJR 拟合后**标准化残差** $\hat{z}_t = \hat{u}_t / \hat{\sigma}_t$ 的事后 ARCH-LM(4) p 值（`post_arch_lm_p`）。
3. 对照实算结果解释为何同一条存在负收益波动放大效应的收益率序列，GJR 估出的 $\hat{\gamma} > 0$ 而 EGARCH 估出的 $\hat{\gamma} < 0$，以及事后标准化残差 ARCH-LM 不显著代表了什么模型充分性结论。

---

## Q097 · Student-t 厚尾 GARCH 自由度估计、99% 条件 VaR 对比高斯低估与 Bollerslev-Wooldridge QML 稳健标准误实战

- **所属章节**：Chap 14 波动率三口径、非对称GARCH族与风险VaR回测 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q097_t_garch_qml.csv` (`datasets/Q097_t_garch_qml.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`qml_alpha`（正态QML的α估计值）、`qml_alpha_se`（Bollerslev-Wooldridge QML标准误）、`student_df_nu`（Student-t估计自由度ν）、`t_garch_var99_abs`（Student-t GARCH末期99% VaR幅度）、`normal_bench_var99_abs`（同波动率正态基准99% VaR幅度）、`normal_garch99_breach_pct`（正态GARCH 99% VaR实际穿透率(%)）、`t_garch99_breach_pct`（Student-t GARCH 99% VaR实际穿透率(%)）

【Student-$t$ 厚尾 GARCH 自由度估计、99% VaR 正态低估与 QML 夹心标准误实战 · Chap 11 & Chap 14】数据集 `studio/eval/fe100/datasets/Q097_t_garch_qml.csv` 记录了具有显著尖峰厚尾特征的资产日收益率序列 `ret_heavy`（$T = 900$ 期，时间列 `day`）。请分别拟合**高斯正态 GARCH(1,1)**（`variant = "garch", dist = "normal"`）与**标准化 Student-$t$ GARCH(1,1)**（`variant = "garch", dist = "t"`）完成对比：
1. 报告正态 QML GARCH(1,1) 的 $\hat{\alpha}$ 参数估计值（`qml_alpha`）及其 Bollerslev-Wooldridge (1992) 夹心稳健标准误（`qml_alpha_se`），说明当真实新息厚尾非正态时为何普通逆海森矩阵标准误失效而必须采用 QML 三明治标准误。
2. 报告标准化 Student-$t$ GARCH(1,1) 极大似然估计出的尾部自由度 $\hat{\nu}$（`student_df_nu`）、末期 1 日向前 99% Student-$t$ 条件风险价值绝对幅度（`t_garch_var99_abs`）以及同一点波动率下按标准正态 $2.3263$ 分位数测算的基准 99% VaR 绝对幅度（`normal_bench_var99_abs`）。
3. 对比全样本回测中「正态 GARCH 99% VaR」的实际穿透率百分数（`normal_garch99_breach_pct`）与「Student-$t$ GARCH 99% VaR」的实际穿透率百分数（`t_garch99_breach_pct`，名义目标为 `1.00%`），解释为何即使采用了时变 GARCH 波动率，沿用正态分位数仍会系统性低估 99% 极端尾部风险导致穿透超标。

---

## Q098 · 标准化 Student-t GARCH 方差归一化因子 √((ν-2)/ν) 似然陷阱、99% VaR 分位数修正与 QML 方差膨胀证明

- **所属章节**：Chap 14 波动率三口径、非对称GARCH族与风险VaR回测 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`raw_t5_var`（原始T_5分布方差）、`std_t5_scale`（单位方差缩放因子√(3/5)）、`std_t5_q99`（标准化t(5)的99%分位数）、`var99_uplift_over_norm_pct`（99% VaR相对正态上浮比例(%)）、`kurtosis_t5`（标准化t(5)四阶峰度）、`qml_var_inflation`（QML渐近方差膨胀倍数）、`qml_se_inflation`（QML渐近标准误膨胀倍数）

【厚尾 Student-$t$ GARCH 标准化缩放陷阱与 Bollerslev-Wooldridge QML 方差膨胀证明 · Chap 11 & Chap 14】在金融厚尾波动率建模 $u_t = \sigma_t z_t$ 中，为使 $\sigma_t^2 = \text{Var}(u_t \mid \mathcal{F}_{t-1})$ 严格代表条件方差，新息 $z_t$ 必须满足 $E[z_t] = 0,\ \text{Var}(z_t) = 1$。设自由度 $\nu = 5$ 的原始学生 $t$ 随机变量为 $T_5$（已知单侧 1% 分位数 $P(T_5 > 3.364930) = 0.01$，标准正态单侧 1% 分位数 $z_{0.99} = 2.326348$）。
1. **未缩放 $T_\nu$ 标定陷阱**：求原始 $T_5$ 分布的方差 $\text{Var}(T_5) = \frac{\nu}{\nu - 2}$（`raw_t5_var`）以及构造单位方差标准化新息 $z_t = s_\nu T_5$ 所需的精确缩放乘数 $s_5 = \sqrt{(\nu-2)/\nu}$（`std_t5_scale`）。说明若某程序员在计算 99% VaR 时忘记乘 $s_5$、直接用 $\hat{\sigma}_{t+1} \times t_{5, 0.99}$ 会产生怎样的系统性误标定。
2. 精确计算单位方差标准化 Student-$t(5)$ 的 99% 分位数 $q_{\text{std-}t_5, 0.99}$（`std_t5_q99`），以及在**完全相同的真实条件标准差 $\sigma_{t+1}$** 下，标准化 $t(5)$ 的 99% VaR 相对高斯正态 99% VaR 的精确上浮百分比（`var99_uplift_over_norm_pct`）。
3. **QML 三明治标准误膨胀倍数严格证明**：求标准化 $t(5)$ 分布的四阶矩峰度 $\kappa_z = E[z_t^4] = 3 + \frac{6}{\nu - 4}$（`kurtosis_t5`）。在正态拟极大似然（Gaussian QML）估计下，方差方程参数的得分贡献正比于 $(z_t^2 - 1)$：利用 $\text{Var}(z_t^2 - 1) = \kappa_z - 1$（对比正态下 $\kappa = 3 \implies \text{Var}(z_t^2 - 1) = 2$），严格证明当真实新息服从标准化 $t(5)$ 时，真实 QML 渐近方差相对朴素正态逆海森方差阵的膨胀倍数 $\frac{\kappa_z - 1}{2}$（`qml_var_inflation`）与标准误膨胀倍数（`qml_se_inflation`），并指出若真实分布自由度 $\nu \le 4$ 时正态 QML 渐近正态性会发生什么。

---

## Q099 · Engle (2002) 两步 DCC-GARCH 动态条件相关危机传染估计与 60/40 组合 VaR 穿透回测实战

- **所属章节**：Chap 14 波动率三口径、非对称GARCH族与风险VaR回测 | **题型**：`实证计算题 (需读取配套 CSV)`
- **配套 CSV 数据文件**：`Q099_dcc_var_backtest.csv` (`datasets/Q099_dcc_var_backtest.csv`)
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`calm_sample_corr`（平稳期样本相关系数）、`crisis_sample_corr`（危机期样本相关系数）、`dcc_a`（DCC新息冲击系数a）、`dcc_b`（DCC持续性系数b）、`dcc95_breach_pct`（DCC动态95% VaR穿透率(%)）、`dcc95_kupiec_p`（DCC动态95% VaR的Kupiec p值）、`static99_breach_pct`（静态99% VaR实际穿透率(%)）

【两步 DCC-GARCH 动态相关危机传染与组合 VaR 回测实战 · Chap 11 & Chap 14】数据集 `studio/eval/fe100/datasets/Q099_dcc_var_backtest.csv` 记录了股票与信用债双资产在 $T = 500$ 个交易日（第 `1..360` 日为 `calm` 平稳期，第 `361..500` 日为 `crisis` 流动性危机传染期）的日收益率 `r_eq` 与 `r_bond`。构建权重固定为 `[0.60, 0.40]` 的股债组合，请完成：
1. 分别计算 `calm` 平稳期（前 360 日）与 `crisis` 危机期（后 140 日）两资产原始收益率的样本皮尔逊相关系数（`calm_sample_corr` 与 `crisis_sample_corr`），量化危机相关性跃升如何瓦解传统静态分散化效应。
2. 在全样本上以 `vars = ["r_eq", "r_bond"]`、`weights = [0.6, 0.4]` 调用 Engle (2002) 两步 **DCC(1,1)-GARCH** 模型：
   - 报告动态相关递归方程 $Q_t = (1 - a - b)\bar{Q} + a(z_{t-1}z_{t-1}') + b Q_{t-1}$ 的参数估计值 $a$（`dcc_a`）与 $b$（`dcc_b`）；
   - 报告全样本组合的「DCC-GARCH 95% 动态 VaR」实际穿透率百分数（`dcc95_breach_pct`，名义目标 `5.00%`）及其 Kupiec POF 检验 p 值（`dcc95_kupiec_p`），以及「静态无条件 99% VaR」的实际穿透率百分数（`static99_breach_pct`，名义目标 `1.00%`）。
3. 简述 Engle (2002) 两步 DCC-GARCH 如何克服传统全参数 VECH 多元 GARCH 的「维数灾难」并保证条件相关矩阵 $R_t = \text{diag}(Q_t)^{-1/2} Q_t \text{diag}(Q_t)^{-1/2}$ 处处正定且对角元严格为 1。

---

## Q100 · Kupiec (1995) POF 失败频率回测、巴塞尔三色区与 Christoffersen (1998) 连续穿透聚集独立性检验推导

- **所属章节**：Chap 14 波动率三口径、非对称GARCH族与风险VaR回测 | **题型**：`理论推导与识别排雷题`
- **建议汇总汇报指标键名（填入 `keyNumbers` 或正文表格）**：`emp_breach_rate`（250日8次穿透样本穿透率）、`kupiec_lr_pof`（Kupiec POF似然比统计量）、`kupiec_p_val`（Kupiec POF检验p值）、`cond_prob_pi11`（穿透后次日连续穿透条件概率）、`christoffersen_lr_ind`（Christoffersen独立性LR统计量）

【VaR 风险模型回测终极判据：Kupiec POF 盲区与 Christoffersen 连续穿透独立性检验 · Chap 11 & Chap 14】设令穿透指示序列 $I_t = \mathbf{1}[r_t < -\text{VaR}_{t|t-1}(p)]$。理想的条件风险价值模型不仅要求平均穿透率等于名义水平 $p$，更要求 $I_t \stackrel{\text{i.i.d.}}{\sim} \text{Bernoulli}(p)$ 彼此序列独立（无波动率漏检聚集）。
1. **Kupiec (1995) POF 无条件覆盖似然比检验**：在巴塞尔协议标准 1 年回测窗口 $T = 250$ 个交易日、名义水平 $p = 0.01$（99% VaR）下，某风控模型共发生 $x = 8$ 次穿透。
   - 计算样本实际穿透率 $\hat{\pi} = x / T$（小数口径，`emp_breach_rate`）、精确 Kupiec 似然比统计量 $LR_{\text{POF}} = -2\ln\left[\frac{(1-p)^{T-x}p^x}{(1-\hat{\pi})^{T-x}\hat{\pi}^x}\right]$（`kupiec_lr_pof`）及其在 $\chi^2(1)$ 下的 p 值（`kupiec_p_val`），结合巴塞尔协议 250 日 99% VaR 绿区（$0\text{–}4$ 次）、黄区（$5\text{–}9$ 次）、红区（$\ge 10$ 次）规则评判该模型。
2. **Kupiec 盲区陷阱与 Christoffersen (1998) 独立性检验严格证明**：
   - 某静态历史模拟 95% VaR 模型（$p = 0.05$）在 200 对相邻交易日转移样本中恰好发生 10 次穿透（总穿透率完美等于 $10/200 = 5.00\%$，故 $LR_{\text{POF}} = 0.0000$！），但这 10 次穿透高度集中在同一场市场暴跌周内连续爆发，一阶马尔可夫转移频数矩阵为：$n_{00} = 188$（未穿$\to$未穿）、$n_{01} = 2$（未穿$\to$穿透）、$n_{10} = 2$（穿透$\to$未穿）、$n_{11} = 8$（穿透$\to$次日继续穿透！）。
   - 计算在今日已发生穿透条件下明日继续穿透的条件概率 $\hat{\pi}_{11} = n_{11}/(n_{10}+n_{11})$（`cond_prob_pi11`），以及 Christoffersen 一阶马尔可夫独立性似然比统计量 $LR_{\text{ind}} = 2(\ell_{\text{Markov}} - \ell_{\text{indep}})$（`christoffersen_lr_ind`），阐明为何仅做 Kupiec POF 回测会放过引发机构连续爆仓的静态波动率模型，以及 GARCH 动态波动率调整如何消除穿透聚集！

---
