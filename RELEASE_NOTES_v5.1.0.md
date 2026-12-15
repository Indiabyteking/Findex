# Findex v5.1.0 Release Notes

**Findex v5.1.0** 是面向金融计量学实证研究与公司金融投研场景的零依赖专业智能体工作台正式发布版本，集成了 **Codex 级高缓存多工具运行时**、**双运行时隔离脚本沙盒（`FinSandbox`）**、**31 项零密钥实时金融情报源**、**完整覆盖 14 章金融计量学课程体系的 77 项确定性引擎**、**对称 14/14 程序化审校矩阵**，并附带完整的 **30 道硕博级实盘评测体系与结课学术交付物**。

---

## 核心亮点（Highlights）

### 1. Codex 级智能体运行时与实盘 95.3% KV-Cache 命中率
- **不可变前缀架构**：将系统规范与 35 项字典序工具声明锁定于提示前缀，动态轮次状态注入尾部 `<turn_state>`，在 30 道复杂多轮金融计量实盘评测中实现 **95.3%** 真实 KV-Cache 命中率（`16.26M / 17.06M` prompt tokens），降低输入成本 **85.8%**。
- **Lock-Domain `RwLock` 并行路由**：无冲突工具自动并发执行（实测 **3.73×** 加速），同表/同文件写入严格串行；配合 `$out_N` 大结果虚拟存储、零 LLM 纪元压缩、中途无损插话（Steering）与 `快速 / 标准 / 深度` 三档推理预算控制。
- **双运行时隔离沙盒（`FinSandbox`）**：Node.js `node:vm` 与纯离线浏览器不透明源 `iframe + Blob Worker`（`connect-src 'none'`）双端隔离，内置 `df` / `stats` / `fin` / `mat` / `rng` 标准库并阻断全部网络与逃逸路径。

### 2. 金融计量学 14 章全覆盖专精引擎（77 项 `FinAnalytics` 导出）
- **Chap 1–4（统计基础、OLS 与 IV）**：精确 `studentTail` Welch/等方差 $t$ 检验、Jarque-Bera；White (1980)、Ramsey RESET、U 型拐点 $X_{\text{sym}}$ + Lind-Mehlum + 中心化 VIF、Gu-Kelly-Xiu 样本外 $R^2_{\text{OOS}}$ 与 $VI_j$；集群稳健 Hansen $J$ 与 **Bartik Shift-Share IV（BHJ `ssaggregate` 冲击层误差 $<10^{-15}$）**。
- **Chap 5–7（面板、资产定价与事件研究）**：Swamy-Arora 随机效应 GLS（`panelRE`）、Hausman + 聚类稳健 Mundlak CRE、BP-LM、`panelFD`（$T=2$ $\text{FE}\equiv\text{FD}$ + Wooldridge AR(1)）、`xtsum`（Zhou 2001 衰减警示）、`betweenR2`/`overallR2`；Fama-MacBeth Petersen (2009) 偏误诊断与 FF $2\times 3$ 因子构建；常数均值事件研究、修正 Corrado、Cowan 广义符号检验与逐事件 CAR 导出。
- **Chap 9–11（受限因变量、匹配、PCA 与 MLE）**：Tobit（潜变量/无条件/条件正值三类边际效应 + McDonald-Moffitt 分解）、`truncReg`（IMR）、`mlogit`（RRR + AME 符号反转检测）、`fitGLM` LR 检验与分类表；PSM（ROC-AUC 重叠度警示、ATT/ATE、马氏距离）与合成控制（标准化、事前 RMSPE 过滤、单侧 $p$ 值）；PCA（Bartlett、KMO、Kaiser/80% 准则）与 MLE Wald/LR/LM 三重检验。
- **Chap 12–14（时间序列、VAR 与非对称波动率）**：单变量 ACF/PACF/Ljung-Box；AR/MA/ARMA/ARIMA（复特征根周期求解、可逆性、过度差分 $\hat\rho_1\approx-0.5$ 预警、80/20 OOS RMSE）；VAR（HQIC、累积 IRF、排序敏感性）；GJR-GARCH（$\gamma>0$）vs EGARCH（$\gamma<0$）相反杠杆约定与新闻冲击曲线、GARCH-M、IGARCH、2 步 **DCC-GARCH(1,1)** + Kupiec POF VaR 回测及 `Vol1/Vol2/Vol3` + Amihud 非流动性指标。

### 3. 对称 14/14 审校矩阵、27 项技能与零密钥实时情报
- **27 项渐进式领域技能**（新增 `econ-ols-iv-panel-mastery`、`econ-ldv-matching-pca-mle`、`econ-ts-arma-var-garch-family`），保持 `VAR` / `VaR` 大小写精确消歧。
- **对称 14/14 程序化审计与 `FactLedger v5.1`**：新增 `E10`（Hausman/Tobit ME 纪律）、`E11`（PCA 适用性与过度差分守卫）与 `A5`（GJR vs EGARCH 相反杠杆符号极性与平稳性守卫），30 题实盘触发通过率 **96.0%**（`24 / 25`）。
- **31 项零密钥联网金融情报源**：涵盖巨潮公告、SEC EDGAR、东财 F10/一致预期、Nasdaq 一致预期、美债/中债收益率曲线、7×24 快讯、arXiv/OpenAlex/Crossref + BibTeX（含工作论文升级至顶刊 DOI）与 SSRF 11/11 防护抓取。

---

## 核心验证指标（Verified Metrics）

| 验证项目 | 结果 |
| --- | --- |
| **自动化单元测试（`npm test`）** | **96 / 96 PASS**（`0` 失败，覆盖全部 7 个测试套件，零外部依赖） |
| **30 道硕博级金融计量实盘评测** | **97.43 / 100**（核验均分，中位数 `100.0`，`30 / 30` 及格） / **91.05 / 100**（原始正则分） |
| **实盘 KV-Cache 命中率 & 成本节约** | **95.3%**（`16.26M / 17.06M` prompt tokens，输入成本降低 **85.8%**） |
| **单文件离线 `Findex.html` 验证** | **`3.49 MB`**（`3,488,330` 字节），`24 / 24` 内联脚本 `vm.Script` 零错误，离线 Chromium `file://` 全绿 |
| **安全与合规审计** | `SecretHits = 0` · `LocalFsHits = 0` · `pkgDeps = 0` · SSRF `11 / 11` 拦截 · 沙盒 `6 / 6` 逃逸阻断 |

---

## 本版本发布附件（Release Asset）

- **`Findex.html`**（`3.49 MB`，`3,488,330` 字节）— 零外部依赖单文件离线金融计量与公司金融智能体工作台。下载后直接在任意现代浏览器双击打开即可运行全部 77 项确定性计量引擎、`FinSandbox` 浏览器隔离沙盒、14 项程序化审计与多格式导出（Stata `.do` / R `.R` / Python `.py` / Overleaf `.tex` / Word `.docx` / 活公式 Excel `.xlsx`）；如需联网实时行情、公告与大模型推理，可在界面右上角配置模型密钥或运行源码根目录 `npm start`。

> 完整源码、自动化测试套件及课程展示文档（PPT、期刊格式结课报告、15 分钟逐字讲稿）均已收录于仓库源码树中。
