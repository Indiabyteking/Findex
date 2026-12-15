# Findex — 金融计量学与公司金融专业智能体工作台

**Findex** 是一款零外部依赖（`0` npm 第三方依赖）、支持本机服务与纯离线单文件（[`Findex.html`](Findex.html)，`3.49 MB`）双模式运行的金融计量学与公司金融专业智能体工作台。系统采用「**模型推理 × 确定性本地计量/估值引擎 × 14 项程序化审校审计**」三层架构，原生覆盖中南财经政法大学《金融计量学》全部 14 章课程体系及机构级投研估值建模，并一键导出顶刊三线表、实时公式 Excel 工作簿、Overleaf LaTeX 手稿以及 Stata (`.do`) / R (`.R`) / Python (`.py`) 复现脚本。

---

## 核心实测指标

| 评估维度 | 实测表现 | 验证依据 |
| --- | --- | --- |
| **30 道课纲内硕博级金融计量实盘评测** | **97.43 / 100**（核验分） / **91.05 / 100**（自动正则分） | `30 / 30` 全员及格，`19 / 30` 满分（理论 `97.06` · 实证 `97.79`） |
| **真实实盘 KV-Cache 前缀命中率** | **95.3%**（`16.26M / 17.06M` prompt tokens） | 10 轮不可变系统前缀，输入成本实测降低 **85.8%** |
| **RwLock 并行工具路由加速** | **3.73×** 并发吞吐提升 | 35 项字典序工具声明，805 次实盘工具调用零竞态 |
| **确定性计量与估值算力引擎** | **77** 项 `FinAnalytics` 导出 + 金融估值工具族 | 完整覆盖 Chap 1–14 计量方法与公司金融/衍生品/固收建模 |
| **程序化审校与渐进式技能体系** | 对称 **14 / 14** 审计矩阵 · **27** 项领域技能 | 实盘触发通过率 **96.0%**（`24 / 25`），`0` 幻觉放行 |
| **工程回归与纯离线验证** | **96 / 96** 单元测试通过 · **0** 外部 npm 依赖 | `24 / 24` 单文件内联脚本编译通过，离线 `file://` 双端一致 |

---

## 工作台界面预览

### 极简纸张美学首页、22 项分类模板与快捷微计算台
![Findex 首页与 22 项分类模板](studio/eval/showcase/ui-01-home-light.png)

### 顶刊三线回归表、KPI 结论卡片与 472px Stata 复现脚本分屏预览
![Findex 三线回归表与 Stata 复现脚本分屏预览](studio/eval/showcase/ui-03-econometrics-table-code.png)

<details>
<summary>展开更多界面预览（Codex 实时并行执行 / 深色模式 14/14 审校证据链报告）</summary>

#### Codex 级并行调用、执行蓝图、实时计划与中途无损插话引导
![Codex 实时工作卡片](studio/eval/showcase/ui-02-codex-working.png)

#### 深色模式对称 14/14 审校矩阵与 FactLedger 证据链报告
![深色模式 14/14 审校报告](studio/eval/showcase/ui-04-dossier14-dark.png)

</details>

---

## 核心架构特性

### 1. Codex 级运行时与高命中 KV-Cache 编排
- **严格不可变前缀（Immutable Prefix）**：静态系统提示、字典序规范化的 35 项工具协议与工作区声明固定于消息头部，动态步数与上下文状态统一置于尾部 `<turn_state>`，在 30 道多轮复杂任务实盘中实现 **95.3%** 的真实 DeepSeek KV-Cache 命中率。
- **读写锁并行路由（Lock-Domain `RwLock` ToolRouter）**：自动将无冲突只读/独立域工具合并为并发波次（实测 **3.73×** 加速），同时对同表/同文件写入严格串行化。
- **大结果虚拟存储（`$out_N`）与零 LLM 纪元压缩**：超长工具输出自动落入 `$out_N` 虚拟句柄并支持 `excerpt({ output: "$out_N" })` 分页回查；上下文临近阈值时执行零额外模型调用的确定性纪元压缩，完整保留 `FactLedger`、执行计划与交付产物索引。
- **中途无损插话（Steering）与推理深度档位**：任务执行期间输入框保持解锁，支持随时排队补充指引并于轮次边界无缝注入；提供 `快速 / 标准 / 深度` 三档推理预算切换。

### 2. 双运行时隔离金融脚本沙盒（`FinSandbox`）
- **Node.js `node:vm` 与浏览器离线 `Worker` 双端隔离**：Node 侧采用禁用动态代码生成的独立上下文与硬 CPU 超时终止；浏览器及纯离线 `Findex.html` 采用不透明源 `<iframe sandbox="allow-scripts">` + `connect-src 'none'` CSP + 临时 `Blob Worker`，彻底屏蔽网络与宿主全局对象并强制终止死循环。
- **内置纯 JS 计量与金融标准库**：预置 `df`、`stats`（含 OLS/分位数/假设检验）、`fin`（NPV/IRR/XIRR/BS/债券定价）、`mat` 矩阵运算、`rng` 确定性伪随机数与 `emitTable` / `emitChart` / `emitFact` 证据回传接口，支持蒙特卡洛模拟与自定义实证流程。

### 3. 全覆盖金融计量学 14 章专精引擎（77 项 `FinAnalytics` 导出）
- **统计基础、OLS 与工具变量（Chap 1–4）**：精确 `studentTail` Welch / 等方差两样本与单样本 $t$ 检验、Jarque-Bera 正态性检验；White (1980) 异方差、Ramsey RESET、U 型拐点 $X_{\text{sym}}=-b/(2a)$ + Lind-Mehlum U 检验 + 中心化 VIF、Gu-Kelly-Xiu (2020) 样本外 $R^2_{\text{OOS}}$（零基准与均值基准）与变量重要性 $VI_j$；2SLS（聚类/HC1 稳健 Hansen $J$ 与弱工具变量检验）以及 **Bartik / Shift-Share IV** 与 **BHJ (2021) `ssaggregate` 冲击层等价估计**（数值误差 $<10^{-15}$）。
- **面板数据、资产定价与事件研究（Chap 5–7）**：Swamy-Arora 随机效应 GLS（`panelRE`）、Hausman (1978) + 聚类稳健 Mundlak CRE 检验、Breusch-Pagan LM（`bpLmTest`）、一阶差分（`panelFD`，满足 $T=2$ 时 $\text{FE}\equiv\text{FD}$ 及 Wooldridge AR(1) 检验）、`xtsum` 组内/组间方差分解与 Zhou (2001) 衰减警示、组间/总体 $R^2$；Fama-MacBeth 回归（含 Petersen 2009 公司效应标准误膨胀诊断与双向聚类对照）、Fama-French $2\times 3$ 因子构建（`SMB`/`HML`/`UMD`）；市场事件研究支持常数均值/市场/因子模型、Patell / BMP / Kolari-Pynnonen / 修正 Corrado / Cowan 广义符号检验、事前泄露与事后漂移诊断及逐事件 CAR 导出。
- **受限因变量、因果匹配、PCA 与 MLE（Chap 9–11）**：Tobit Type-I 极大似然（同时输出潜变量、无条件与条件正值三类边际效应及 McDonald-Moffitt 精确分解）、截断回归（`truncReg` + IMR）、多项 Logit（`mlogit` + RRR + 系数与 AME 符号反转检测）、Logit/Probit 似然比与分类混淆矩阵；PSM（含 ROC-AUC 重叠度悖论警示、ATT/ATE 与马氏距离匹配）与合成控制法（标准化预测变量、事前 RMSPE 过滤与单侧安慰剂 $p$ 值）；PCA（Bartlett 球形度、KMO、Kaiser 与 80% 准则及综合指数）与 MLE Wald / LR / LM 三重检验对比。
- **时间序列、VAR 与非对称波动率族（Chap 12–14）**：单变量 ACF / Durbin-Levinson PACF / Ljung-Box $Q$；AR / MA / ARMA / ARIMA 估计（复特征根商业周期求解、MA 可逆性检验、过度差分 $\hat\rho_1\approx-0.5$ 预警、80/20 样本外 RMSE 与多步预测扇形）；VAR（HQIC、累积 IRF、多步预测与 Cholesky 排序敏感性检验）；**GARCH 家族**（GJR-GARCH / T-ARCH $\gamma>0$ 与 EGARCH $\gamma<0$ 相反杠杆符号约定、新闻冲击曲线 NIC、GARCH-M、IGARCH）、2 步 Engle **DCC-GARCH(1,1)** 动态相关与 Kupiec POF VaR 回测，以及 `Vol1/Vol2/Vol3` + Amihud 非流动性指标。

### 4. 零密钥实时金融情报、对称 14/14 审校与学术/机构多格式交付
- **31 项零密钥联网金融情报源**：聚合巨潮资讯公告、SEC EDGAR 10-K/10-Q、东方财富 F10/研报一致预期、Nasdaq 美股一致目标价、美债/中债收益率曲线、7×24 财经快讯、arXiv / OpenAlex / Crossref 学术文献与 BibTeX（含工作论文自动升级至已发表顶刊 DOI）、SSRF 11/11 防护网页抓取与 HTML 表格自动注册、多通道 `research_fanout` 权威排序；同时在设置中提供折叠式可选 BYOK 搜索密钥配置（Tavily / Brave / Serper / Bocha / Jina）。
- **对称 14 引擎确定性审校与 27 项领域技能**：`FactLedger` 溯源账本配合 14 项程序化规则引擎（含表格加总、会计恒等式、公司金融不变量、事实链接核验、计量显著性与因果规范、Hausman/Tobit 纪律、PCA/过度差分校验及 GJR vs EGARCH 杠杆符号极性守卫），输出带 64 位指纹的审计证书。
- **一键多格式专业交付**：支持 8 套带实时 Excel 公式的工作簿（`.xlsx`）、学术三线表 Word（`.docx`）、Overleaf 编译级 LaTeX（`.tex`）、机构打印研报（`.html`）以及可复现 **Stata (`.do`) / R (`.R`) / Python (`.py`)** 脚本导出。

---

## 30 题金融计量学实盘评测摘要

基于《金融计量学》全 14 章课件命制 **30 道硕博级课纲内考题**（15 道理论推导与识别陷阱 + 15 道附带 22 份确定性 CSV / 21,174 行数据的实证建模题），在真实 DeepSeek API 下端到端实测：

- **总体成绩**：核验均分 **97.43 / 100**（中位数 `100.0`，`30 / 30` 全部 $\ge 80$，`28 / 30 \ge 90`，`19 / 30` 满分）；原始自动化正则评分 **91.05 / 100**（中位数 `94.5`）。
- **题型均衡**：理论推导与识别陷阱（15 题）**97.06 / 100**；实证估计与 CSV 建模（15 题）**97.79 / 100**；第 1–4 章均分 **100.0**。
- **工具与缓存实证**：30 题累计触发 **805 次**工具调用（均 `26.8` 次/题，`run_script` 310 次居首，包括 Q26 现场 500 次蒙特卡洛 ADF 功效模拟）；实盘 **KV-Cache 命中率 95.3%**；14 引擎审校触发通过率 **96.0%**（`24 / 25`）。
- **诚实失分归因**：完整保留并剖析了 3 处真实大模型推导笔误（`Q24` 88.0 分 LRV 临界值乘除方向笔误、`Q17` 86.7 分手算截断 IMR 上下侧混淆、`Q18` 94.0 分 SMD 分母口径差异）以及 1 处审校正则误报，详见 [`studio/eval/fe-exam-30-report.md`](studio/eval/fe-exam-30-report.md)。

---

## 快速开始

### 环境要求
- **Node.js >= 20**（零外部 npm 依赖，无需 `npm install`）

### 启动本机服务
```powershell
# 可选：通过环境变量配置默认模型密钥，或在界面「模型设置」中配置
$env:DEEPSEEK_API_KEY = "your-api-key"
npm start
```
启动后访问 `http://127.0.0.1:4173/`。

### 纯离线单文件运行
直接双击或在浏览器打开根目录的 [`Findex.html`](Findex.html)，即可离线使用全部本地计量计算、金融微计算台、隔离浏览器沙盒（`browser_worker`）与数据解析能力；联网调用模型时在页面内配置浏览器端 API 参数即可。

### 构建与自动化测试
```powershell
# 运行全部回归测试（96/96 PASS，离线确定性验证，零付费 API 调用）
npm test

# 重新打包单文件离线工作台 Findex.html
npm run build
```

---

## 课程成果与评测文档导航

| 成果文档 | 说明 |
| --- | --- |
| [`Findex.html`](Findex.html) | 单文件纯离线金融计量智能体工作台（`3.49 MB`，24 段内联脚本编译验证） |
| [`金融计量学专项优化与30题实测展示_15分钟PPT.pptx`](金融计量学专项优化与30题实测展示_15分钟PPT.pptx) | 17 页瑞士国际主义风格 15 分钟课堂展示 PPT（含 7 张 300-DPI 实测图表与 4 张 Retina 前端图） |
| [`金融计量学结课报告.pdf`](金融计量学结课报告.pdf) / [`.docx`](金融计量学结课报告.docx) / [`.md`](金融计量学结课报告.md) | 中文经济金融顶刊规范版结课学术论文（PDF / 可编辑 Word / Markdown） |
| [`金融计量学15分钟展示逐字讲稿.docx`](金融计量学15分钟展示逐字讲稿.docx) / [`.md`](金融计量学15分钟展示逐字讲稿.md) | 精准 15:00 舞台逐字讲稿（含翻页/指图 cues 与 6 题高频答辩 Q&A 备答卡） |
| [`studio/eval/fe-exam-30-questions.md`](studio/eval/fe-exam-30-questions.md) | 30 道课纲内硕博级金融计量考题与 Python/SciPy 核验标准答案库 |
| [`studio/eval/fe-exam-30-report.md`](studio/eval/fe-exam-30-report.md) | 30 题实盘评测双口径成绩单、章节分解、KV-Cache 遥测与法医失分报告 |
| [`studio/eval/courseware-ch1-8-audit.md`](studio/eval/courseware-ch1-8-audit.md) & [`courseware-ch9-14-audit.md`](studio/eval/courseware-ch9-14-audit.md) | 《金融计量学》Chap 1–14 课件深度解构与系统能力差距审计 |

---

## 开源参考与许可说明

Findex 的实证研究方法说明中文适配参考了 [Auto-Empirical-Research-Skills（AERS）](https://github.com/brycewang-stanford/Auto-Empirical-Research-Skills)（CC BY-SA 4.0），完整来源与署名见 [`studio/METHODS.md`](studio/METHODS.md)。所有计量估计、公司金融模型、隔离沙盒、审校引擎与文件编解码均由本项目以零外部依赖纯 JavaScript 独立实现。
