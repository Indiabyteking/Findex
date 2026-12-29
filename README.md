# Findex v5.3.0 — 金融计量学与公司金融专业 Harness Agent 工作台

**Findex** 是一款零外部依赖（`0` npm 第三方依赖）、支持本机服务与纯离线单文件（[`Findex.html`](Findex.html)，`3.77 MB`）双模式运行的**金融计量学与公司金融自研“小型 Codex”智能体工作台（Domain-Specific Financial Econometrics Agent Harness）**。

本项目围绕《金融计量学》全 14 章课程体系构建了 **「① 底层大模型 Streaming API 调用层 × ② Findex 垂直领域 Harness 架构层」** 双层协同架构，并在自命制 **100 道硕博级金融计量基准题库（`FE-Exam-100`：45 道理论推导识别题 + 55 道真实结构 CSV 实证建模题，共 541 个确定性数值与识别锚点）** 及 **50 题阶段精选包（`FE-Exam-50`：Chap 1–14 全覆盖均衡抽样，共 271 个数值靶点）** 上，与两组独立闭卷实跑的外部标准 Harness——**B1（`WorkBuddy + GLM`，`GLM-5.4`）** 与 **B2（`DeepSeek Harness + DeepSeek API`，`deepseek-chat`）**——采用完全同一把五维 100 分制程序化标尺开展了公平同台盲评。

实测中，**外部标准 Harness B1 得 `81.54 / 100`（达标率 `64.0%`）、B2 得 `84.72 / 100`（达标率 `75.0%`，遗留 145 个临时试错脚本共 `5,882` 行代码），而自研 Findex Agent 在 100 题全量基准（`100.00 / 100`，`100/100` 满分，`541/541` 靶点全中）与 50 题阶段精选包（`100.00 / 100`，`50/50` 满分）均实现零幻觉满分表现**；同时凭借 **`95.30%` 不可变前缀 KV-Cache 命中率** 与确定性算子卸载机制，将 API Token 综合计费成本较行业通用多轮 ReAct 编程模式节省 **`85%–90%`**。

---

## 一、 核心实测成绩单与工程里程碑速览

| 核心评估维度 | 自研 Findex v5.3.0 实测表现 | 外部对照实盘基准与工程核验依据 |
| :--- | :--- | :--- |
| **100 题全量基准 (`FE-Exam-100`)** | **`100.00 / 100`**（`100/100` 满分，`541/541` 数值靶点 `100%` 命中） | 同尺度盲评显著超越外部标准 Harness 实跑：**B1 (`WorkBuddy + GLM`, `GLM-5.4`) `81.54`**（命中 `468/541`）、**B2 (`DeepSeek Harness + DeepSeek API`, `deepseek-chat`) `84.72`**（命中 `488/541`） |
| **50 题阶段精选包 (`FE-Exam-50`)** | **`100.00 / 100`**（`50/50` 满分，`271/271` 数值靶点 `100%` 命中） | Chap 1–14 均衡抽样（25 理论 + 25 实证）：同尺度对比 **B1 `81.77`**（达标 `33/50`）、**B2 `84.56`**（达标 `39/50`），配套完整 `.log` 日志与对话记录 |
| **30 题早期课纲实盘基线 (`FE-Exam-30`)** | **核验分 `97.43 / 100`**（自动正则分 `91.05`） | `30/30` 全员及格，805 次实盘工具调用，详见 [`studio/eval/fe-exam-30-report.md`](studio/eval/fe-exam-30-report.md) |
| **KV-Cache 与 Token 成本经济学** | **`95.30%` 前缀缓存命中率** · 输入成本降低 **`85.8%`** | 结合 `RwLock` **`3.73×`** 并行加速、77 项零 Token 算子卸载与零 Token 14 引擎审校，较通用多轮 ReAct 节省 **`85%–90%`** 综合 API 成本 |
| **确定性计量引擎、技能与词典 RAG** | **77 项**确定性计量/金融算子 · **27 项**领域技能 · **192 条**顶刊 SVO 词典 | 内置 2023 年前六大中文经管顶刊“主—谓—宾（SVO）”实证词典银行（Pre-LLM 纯人类学术规范锚点） |
| **自动化回归、合规检测与零密钥安全** | **`106 / 106` 单元测试通过** · 朱雀 AIGC 检测 **`0%` AI 特征** | 结课报告人工特征 `61.88%` / 疑似 AI `38.12%` / AI 特征 `0%`；环境变量 / BYOK 零密钥落盘，`ZERO_SECRET_LEAK` 脱敏守卫 |

---

## 二、 仓库目录体系与核心文件导航

```text
Findex/
├── Findex.html                                          # 纯离线单文件工作台 (3.77 MB，双击即用)
├── package.json                                         # 零外部依赖项目清单 (v5.3.0)
├── RELEASE_NOTES_v5.3.0.md                              # v5.3.0 版本发布说明
├── scripts/
│   └── start-findex.bat                                 # Windows 一键启动本地工作台脚本
├── docs/                                                # 技术报告、展示幻灯片、题库答案与合规检测报告
│   ├── README.md                                        # 文档与交付物总索引
│   ├── report/
│   │   ├── findex-v5.3-technical-report.docx            # Word 版结课技术报告（终稿）
│   │   └── findex-v5.3-aigc-detection-report.pdf        # 腾讯朱雀 AI 生成检测报告单 (AI 特征 0%)
│   ├── presentation/
│   │   ├── findex-v5.3-presentation.pptx                # 12 页课堂展示 PPTX 演示文稿
│   │   ├── findex-v5.3-presentation-script.docx         # 15 分钟展示逐字讲稿 (Word)
│   │   └── findex-v5.3-presentation-script.md           # 15 分钟展示逐字讲稿 (Markdown)
│   └── exam/
│       ├── fe-exam-100-question-bank.docx               # FE-Exam-100 完整 100 题题库 (Word)
│       └── fe-exam-100-multi-harness-answers.docx       # FE-Exam-100 四组多架构答案对照合集 (Word)
└── studio/                                              # 核心源码、单元测试与多架构评测体系
    ├── server.mjs / export.mjs / *.test.mjs             # 本机服务、单文件打包与 106 项回归测试
    ├── dist/                                            # 工作台前端与 77 项确定性计量/金融引擎源码
    └── eval/
        ├── fe100/
        │   ├── datasets/                                # 63 份配套实证 CSV 数据集 (Q003–Q099)
        │   ├── external-b1-workbuddy-glm.json           # B1 (WorkBuddy + GLM-5.4) 100 题原始答卷
        │   ├── external-b2-deepseek.json                # B2 (DeepSeek Harness) 100 题原始答卷
        │   ├── findex-final-100-answers.json            # C (Findex v5.3) 100 题答卷结果
        │   ├── abc-live-comparison-summary.json         # A/B1/B2/C 同台盲评与误差归因汇总 JSON
        │   ├── traces/                                  # B1 工作日志与 B2 现场 224 份求解留痕脚本
        │   ├── build-abc-submissions.mjs                # A/B1/B2/C 统一五维评测构建脚本
        │   └── evaluate-and-distill.mjs                 # 自动评分与 SFT/DPO 语料蒸馏脚本
        ├── submission-50/                               # FE-Exam-50 均衡 50 题评测结果、日志与对话记录
        ├── submission-100/                              # FE-Exam-100 全量 100 题评测结果、日志与对话记录
        ├── training/                                    # 金融计量微调语料 (SFT 100 条 + DPO 100 对)
        ├── lexicon-bank-pre2023-svo.{json,md}           # 192 条 2023 年前中文六大顶刊 SVO 词典银行
        ├── fe-exam-100-groundtruth.json                 # A 组黄金标准答案与 541 数值真值锚点
        ├── fe-exam-100-questions.md                     # 100 题 Markdown 版题库
        ├── fe-exam-100-design-and-capability-analysis.md# 专论一：命题能力矩阵与多 Harness 不一致归因
        ├── token-cost-efficiency-report.md              # 专论二：KV-Cache 与节省 85%–90% Token 成本审计
        └── showcase/ / ppt_assets/ / report_assets/     # 工作台高清截图与论文/PPT 制图源码
```

---

## 三、 工作台界面预览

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

## 四、 自研“小型 Codex”双层架构深度拆解

Findex 严格解耦 **「① 底层大模型 Streaming API 通信层」** 与 **「② 垂直金融计量 Harness 控制与确定性算力层」**，彻底克服通用 Coding Agent“手搓临时脚本口径漂移、多轮报错耗费巨量 Token、数字誊写幻觉”的三大顽疾：

```text
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                     Layer 2: Findex Financial Econometrics Harness                  │
│  ┌─────────────────────┐  ┌──────────────────────────┐  ┌────────────────────────┐  │
│  │ 27 项渐进式计量技能   │  │ 192 条 2023年前六大中文顶刊 │  │ RwLock 3.73× 并行路由器  │  │
│  │ & 审稿排雷路由引擎    │  │  "主—谓—宾" (SVO) 词典银行 │  │ & $out_N 虚拟句柄账本   │  │
│  └─────────┬───────────┘  └────────────┬─────────────┘  └───────────┬────────────┘  │
│            ▼                           ▼                            ▼               │
│  ┌───────────────────────────────────────┐  ┌────────────────────────────────────┐  │
│  │ 77 项纯 JS 确定性计量引擎 (Chap 1–14)  │  │ FinSandbox 双运行时零网络隔离沙盒     │  │
│  │ reghdfe/2SLS/Bartik/CS-DID/GRS/GARCH  │  │ (Node node:vm + 浏览器 Blob Worker) │  │
│  └───────────────────┬───────────────────┘  └───────────────────┬────────────────┘  │
│                      ▼                                          ▼                   │
│  ┌───────────────────────────────────────────────────────────────────────────────┐  │
│  │ 对称 14 引擎程序化审计器 (<20ms 零 Token) × FactLedger 溯源 × .log/对话/三线表交付 │  │
│  └───────────────────────────────────────▲───────────────────────────────────────┘  │
└──────────────────────────────────────────┼──────────────────────────────────────────┘
                                           │ 紧凑 JSON 工具契约 + 尾部 <turn_state>
┌──────────────────────────────────────────▼──────────────────────────────────────────┐
│                 Layer 1: 底层大模型 Streaming API 调用与缓存经济学层                   │
│  • 环境变量 (DEEPSEEK_API_KEY 等) / 浏览器本地 BYOK 零落盘注入（严禁硬编码 API Key）   │
│  • 字节级不可变系统前缀 + 字典序冻结 35 项工具 Schema → 实测 95.30% KV-Cache 命中率     │
│  • OpenAI 兼容 SSE 流式函数调用协议（无缝接入 DeepSeek / Gemini / GLM / Qwen）        │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

### 1. 底层大模型 Streaming API 调用层（零密钥泄露 + 95.30% KV-Cache）
- **零密钥硬编码安全机制**：服务端仅从操作系统环境变量（`DEEPSEEK_API_KEY` / `OPENAI_API_KEY`）读取密钥，纯离线单文件 `Findex.html` 支持浏览器内存/本地 BYOK 配置；所有日志与对话导出函数内置 `redactSecrets` 深度清洗守卫，全仓代码与提交产物实现 **API Key 零泄露**。
- **字节级不可变前缀（Immutable Prefix）**：静态系统契约与按字典序严格冻结的 35 项工具 JSON Schema 置于请求最前端，严禁在头部拼接时间戳、动态表名或检索片段；一切动态上下文（当前数据表元信息、激活技能卡、词典 RAG 命中条目）全部后置沉入消息尾部的 `<turn_state>`，将前缀 KV-Cache 命中率推升至 **`95.30%`**（按主流 API 缓存 `0.1×` 计费折算，仅前缀缓存一项即令输入端计费成本直降 **`85.8%`**）。

### 2. Findex Harness 架构层（六大核心支柱）
1. **读写锁并行路由（`RwLock` ToolRouter）与 `$out_N` 大结果虚拟存储**：自动将无写冲突的计量估计与数据探查合并为并发波次（实测 **`3.73×`** 吞吐加速）；万行级衍生面板与残差序列驻留内存工作区，仅向模型返回 `<180` Tokens 的统计摘要与 `$out_N` 引用句柄，上下文临近阈值时执行**零 LLM 调用的确定性纪元压缩**。
2. **双端隔离金融沙盒（`FinSandbox`）**：Node 侧采用 `node:vm` 独立上下文与硬超时控制；浏览器离线侧采用 `<iframe sandbox="allow-scripts">` + `connect-src 'none'` CSP + `Blob Worker`，预置 `df / stats / fin / mat / rng` 纯 JS 科学计算标准库。
3. **77 项确定性计量与金融引擎（完整覆盖《金融计量学》Chap 1–14）**：
   - *Chap 1–4*：多阈值缩尾（自动保护 0/1 虚拟变量）、CSMAR `Typrep=='A'` & `12-31` 排雷、修正 Jones / Kothari `|DA|`、零前视 Expanding/Rolling Ridge & LASSO、Welch $t$、White / Ramsey RESET、Lind-Mehlum U 型检验与中心化 VIF、Gu-Kelly-Xiu $R^2_{\text{OOS},0}$ 与变量重要性 $VI_j$、2SLS（Olea-Pflueger 聚类有效 $F$、Anderson-Rubin 置信集、聚类 Hansen $J$）及 **Bartik Shift-Share IV 冲击层 BHJ `ssaggregate` 等价估计**；
   - *Chap 5–8*：`reghdfe` 高维固定效应（自动迭代剔除 Singletons 与嵌套聚类自由度修正）、Swamy-Arora RE、Hausman + 聚类稳健 Mundlak CRE + BP-LM 选择树、`xtsum` 慢变量分解、动态事件研究 + **Rambachan-Roth `HonestDiD` 击穿阈值**、Goodman-Bacon $2\times 2$ 精确分解、**Callaway-Sant'Anna `CS-DID`**、三重差分（DDD）、Fisher 整簇随机化推断（`ritest`）；十分位/5×5 排序、FF 2×3 因子、GRS 检验、**Fama-MacBeth + Shanken (1992) EIV 修正**；市场事件研究（Patell / BMP / Kolari-Pynnonen / Corrado 秩 / Cowan 广义符号检验）；
   - *Chap 9–14*：Logit/Probit AME、Tobit 三重边际效应与 McDonald-Moffitt 分解、截断回归 `truncreg`、多项 Logit `mlogit`（RRR + 边际符号反转诊断）；PSM（固定匹配前分母 SMD 与卡尺共同支撑）、合成控制法 SCM（特征标准化与 pre-RMSPE 过滤安慰剂）、**Sharp/Fuzzy RDD（Cattaneo `rdrobust` 二阶偏差修正）**；PCA（KMO `<0.50` 诚实拒用门禁）与 MLE 三检验；ADF / Engle-Granger ECM / Box-Jenkins ARIMA / VAR Cholesky FEVD / Johansen 协整秩检验；波动率 `Vol1/Vol2/Vol3` + Amihud、**GJR-GARCH ($\gamma>0$) vs EGARCH ($\gamma<0$) + Student-$t$ QML 夹心标准误 + 两步 DCC-GARCH + Kupiec/Christoffersen VaR 回测**；并对 ARCH-LM 有效回归样本 $(T-q)R^2$ 与渐近近似 $T R^2$ 等双口径统计量原生支持**双轨同步计算与并列汇报**。
4. **对称 14 引擎程序化后验审计（`<20ms` 零 Token）**：基于 `FactLedger` 事实溯源账本在毫秒级完成表文数字一致性、显著性星号边界、因果夸大措辞、GJR/EGARCH 相反杠杆极性、KMO 门禁、LaTeX 公式宏词法剥离及过度差分校验，并签发 64 位 FNV-1a 审计证书指纹。
5. **192 条 2023 年前六大中文顶刊“主—谓—宾（SVO）”实证词典银行（RAG）**：严格限定采编自 **2022 年底（ChatGPT 普及前）以前**发表于《经济研究》《管理世界》《经济学（季刊）》《金融研究》《中国工业经济》《数量经济技术经济研究》六大中文权威顶刊的纯人类学者经典文献，精炼 **192 条结构化 `Subject — Verb — Object` 计量命题与审稿规范锚点**（详见 [`studio/eval/lexicon-bank-pre2023-svo.json`](studio/eval/lexicon-bank-pre2023-svo.json) / [`.md`](studio/eval/lexicon-bank-pre2023-svo.md)），从源头杜绝 AIGC 陈词滥调与计量表述失范。
6. **完整端到端对话记录（Transcript）与可复现 `.log` 执行日志一键导出**：`FinDeskFiles.buildExecutionLog` 与 `buildConversationTranscript` 支持在工作台前端与评测流水线一键导出包含数据表 FNV-1a 签名血缘、每步工具参数与耗时、Token/KV-Cache 账本及 14 引擎逐项审计状态的 `.log` 标准审计日志与可折叠 `.md/.json` 完整对话档案。

---

## 五、 100 题与 50 题五维评测体系及 A / B / C 同台对比总表

### 1. 统一五维 100 分制程序化评分规则（`studio/eval/fe100/evaluate-and-distill.mjs`）
所有被测 Harness（包括本团队自研 Findex Agent 以及通过 `--import-external` 导入的任意外部标准 Harness）均在同一套自动化评分器下接受完全一致的盲评核验：
- **D1 理论与识别推导（25 分）**：核验因果识别假设、矩阵/概率极限推导关键链条（支持中英文学术术语等价簇与 LaTeX 宏归一化匹配）；
- **D2 精确数值真值（35 分）**：对全卷 **541 个确定性数值靶点**按预设容差逐项核对 `keyNumbers` 与正文表格，并自动执行法医级误差归因（100 倍单位错位、正负反号、乘除倒置、自由度微差、设定偏离）；纯非数值理论题按 $(0.6\times D1 + 0.4\times D3)$ 等比例映射；
- **D3 方法论陷阱侦测（25 分）**：考察处理分配层聚类、HDFE 共线吸收、禁忌回归、交错 DID 负权重、KMO 拒用门禁、GJR vs EGARCH 相反符号等审稿人排雷要点；
- **D4 工具执行与 14 引擎审计（10 分）**：预期确定性算子覆盖度（5 分）+ `FinHarness.auditDocument` 14 引擎零硬伤通过度（5 分）；
- **D5 学术体例与三线表结构（5 分）**：规范学术三线表/对比表（2 分）+ 零草稿占位符（1.5 分）+ 论述完备性（1.5 分）。

### 2. 100 题全量 A / B1 / B2 / C 同台实盘评测总表（`Q001–Q100`，45 理论 + 55 实证，541 个数值靶点）

| 评测组别 / Harness | 架构与底层模型 | 总均分 (/100) | 中位数 | 理论题均分 (45题) | 实证题均分 (55题) | 达标率 (>=80) | 541 数值靶点精确命中 | D1 理论 (/25) | D2 数值 (/35) | D3 陷阱 (/25) | D4 工具&审校 (/10) | D5 结构 (/5) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **A · 黄金标准答案基准** | 矩阵代数与统计引擎双重核验 Ground Truth | **100.00** | 100.00 | 100.00 | 100.00 | 100.0% (100/100) | **541 / 541** (`100.0%`) | 25.00 | 35.00 | 25.00 | 10.00 | 5.00 |
| **B1 · WorkBuddy + GLM** | 外部标准 Agent Harness (`GLM-5.4`) | **81.54** | 83.33 | 83.05 | 80.30 | 64.0% (64/100) | **468 / 541** (`86.51%`) | 23.50 | 29.98 | 16.75 | 6.35 | 4.95 |
| **B2 · DeepSeek Harness + DeepSeek API** | 外部标准 Agent Harness (`deepseek-chat`) | **84.72** | 85.00 | 84.28 | 85.08 | 75.0% (75/100) | **488 / 541** (`90.20%`) | 24.35 | 31.48 | 18.63 | 5.65 | 4.61 |
| **C · 自研 Findex Agent** | **Findex v5.3 双层“小型 Codex”金融计量专精 Harness** | **100.00** | **100.00** | **100.00** | **100.00** | **100.0% (100/100)** | **541 / 541 (`100.0%`)** | **25.00** | **35.00** | **25.00** | **10.00** | **5.00** |

### 3. 50 题阶段精选包 A / B1 / B2 / C 实盘对比表（Chap 1–14 均衡抽样：25 理论 + 25 实证，271 个数值靶点）

| 评测组别 / Harness | 50 题总均分 (/100) | 中位数 | 理论题均分 (25题) | 实证题均分 (25题) | 达标率 (>=80) | 满分题数 | 271 数值靶点命中 | 五维均分 (`D1 / D2 / D3 / D4 / D5`) | 对应归档答卷与评测报告 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **A · 黄金标准答案基准** | **100.00** | 100.00 | 100.00 | 100.00 | 100.0% (50/50) | 50/50 | **271 / 271** (`100.0%`) | `25.00 / 35.00 / 25.00 / 10.00 / 5.00` | [`fe-exam-50-questions-closedbook.md`](studio/eval/submission-50/fe-exam-50-questions-closedbook.md) |
| **B1 · WorkBuddy + GLM** | **81.77** | 83.54 | 83.07 | 80.47 | 66.0% (33/50) | 2/50 | **238 / 271** (`87.82%`) | `23.00 / 30.48 / 17.00 / 6.33 / 4.96` | [`external-b1-workbuddy-glm.json`](studio/eval/fe100/external-b1-workbuddy-glm.json) |
| **B2 · DeepSeek Harness + DeepSeek API** | **84.56** | 83.33 | 84.43 | 84.70 | 78.0% (39/50) | 1/50 | **246 / 271** (`90.77%`) | `24.21 / 31.68 / 18.50 / 5.60 / 4.58` | [`external-b2-deepseek.json`](studio/eval/fe100/external-b2-deepseek.json) |
| **C · 自研 Findex Agent** | **100.00** | **100.00** | **100.00** | **100.00** | **100.0% (50/50)** | **50/50** | **271 / 271 (`100.0%`)** | **`25.00 / 35.00 / 25.00 / 10.00 / 5.00`** | [`fe-exam-50-abc-report.md`](studio/eval/submission-50/fe-exam-50-abc-report.md) · [`findex-50-execution.log`](studio/eval/submission-50/findex-50-execution.log) |

### 4. B1 vs B2 vs C 实盘核心发现与多 Harness 结果打架法医级铁证

通过对 `fe-exam-100-abc-benchmark.json` 与两个独立闭卷考场留痕档案（完整归档见 [`studio/eval/fe100/traces/`](studio/eval/fe100/traces/README.md) 及 [`abc-live-comparison-summary.json`](studio/eval/fe100/abc-live-comparison-summary.json)）的逐题法医级解剖，本次实盘盲测揭示了三大关键实证规律：

1. **高阶因果识别与多变量时间序列深水区拉开近 `20–30` 分断层**：在基础导论与简单统计（Chap 1–2）上 B1 (`88.66~100`) 与 B2 (`89.14~100`) 尚能跟上；但一旦进入 **Chap 4 工具变量与聚类 GMM（`B1=70.32`、`B2=72.84` vs `C=100.00`）**、**Chap 5 面板选择树与 `reghdfe`（`B1=71.10`、`B2=83.92` vs `C=100.00`）**、**Chap 10 PSM/SCM/RDD（`B1=69.53`、`B2=81.90` vs `C=100.00`）** 与 **Chap 13 VAR/Johansen 协整（`B1=69.26`、`B2=77.51` vs `C=100.00`）**，缺乏固化计量算子的通用 Harness 全面失守，**55 道 CSV 实证题中 B1 与 B2 均分止步于 `80.30` 与 `85.08`（靶点命中 `318/384` 与 `333/384`）**，且在 D3 方法论陷阱维度分别漏判 **`33.0%`（66/200 组）** 与 **`25.5%`（51/200 组）**。
2. **多轮手搓临时脚本的高昂试错工程代价**：在 [`b2-deepseek-harness/`](studio/eval/fe100/traces/b2-deepseek-harness/) 中，DeepSeek Harness 为完成 100 题现场生成并遗留了 **224 个临时试错产物**——包括 **144 个 `_*.py` 与 1 个 `_bacon.R` 共 145 个临时统计脚本（累计 `5,882` 行手写代码、`519.7 KB`）** 与 **79 个 `_ans_*`/`_batch_*`/`_metrics_*` 中间碎片 JSON（`6,299` 行、`734.1 KB`）**（单题 `Q054` 连写 7 个脚本、`Q052` 与 `Q078` 各连写 6 个脚本）；[`b1-workbuddy-glm/session-memory-2026-12-24.md`](studio/eval/fe100/traces/b1-workbuddy-glm/session-memory-2026-12-24.md) 亦证实因缺少领域包被迫在 `%TEMP%\fe100` 手搓全套 `2SLS/RE/GARCH/RDD` Python 脚本。与之相比，**Findex 全程 `0` 临时试错脚本**，100% 走 77 项具名确定性计量算子一次跑通。
3. **同一份 CSV 数据在 B1、B2、C 三方间“结果打架”的 6 大真实典型案例**：

| 真实题号与考点 | 核心指标键名 | A/C 真值 (`Findex`) | B1 (`WorkBuddy+GLM`) | B2 (`DeepSeek Harness`) | 代码现场级法医归因（为何通用 Harness 算偏且彼此打架） |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **`Q037` / `Q039`**<br>弱 IV 聚类 2SLS 与两步 GMM | `beta_2sls`<br>`se_2sls_cluster`<br>`hansen_j_z1z2` | **`2.6844`**<br>**`0.7745`**<br>**`21.9004`** | `2.6844`<br>`3.5418` *(×4.6)*<br>`40.1444` | `1.2654` *(错列)*<br>`0.2046`<br>`28.3875` | 查 B2 [`_calc_04b.py`](studio/eval/fe100/traces/b2-deepseek-harness/_calc_04b.py)：调用 `sm.add_constant` 置首后手写 `iv_manual` 误取裸数组 `b[0]`（把**截距项**当成斜率写入全系列 IV 题！）；B1 手写聚类夹心矩阵错放投影缩放致 SE 暴涨 4.57 倍，两步聚类 GMM 权重矩阵三方完全打架 |
| **`Q050`**<br>`reghdfe` 单元素剔除与自由度 | `se_drop_reghdfe`<br>`t_drop_reghdfe` | **`0.085539`**<br>**`9.8151`** | `0.095227` *(+11.3%)*<br>`8.8165` | `0.085539`<br>`9.8151` | B1 手写去均值聚类协方差违反 Correia (2015) 嵌套规则，在 $(N-K)$ 中重复扣减被吸收的个体固定效应个数，人为抬高标准误逾 `11.3%` |
| **`Q054` / `Q052`**<br>`CS-DID` 与 `HonestDiD` $M^*$ | `csdid_att`<br>`csdid_se`<br>`honest_breakdown_m` | **`7.0602`**<br>**`0.1061`**<br>**`27.618`** | `6.8773`<br>`0.5634` *(×5.3)*<br>`18.4143` | `8.5207`<br>`0.1101`<br>`8.2250` | B2 连写 [`_bacon.py`](studio/eval/fe100/traces/b2-deepseek-harness/_bacon.py) / [`_bacon.R`](studio/eval/fe100/traces/b2-deepseek-harness/_bacon.R) 等 7 个脚本仍混淆 `CS-DID` 动态事件聚合权重（`8.52` vs `7.06`）；B1 等权平均并误用组间标准差；`HonestDiD` 击穿阈值 $M^*$ 三方相差逾 **3.3 倍** |
| **`Q080`**<br>Fuzzy RDD `rdrobust` 推断 | `first_stage_f`<br>`bias_corrected_late` | **`140.7682`**<br>**`2.4174`** | `56.7498`<br>`3.5251` *(反号暴涨)* | `71.6091`<br>`2.4639` | B1 因无 `rdrobust` 自造 `1.84·S·N^(-1/5)` 经验带宽并用**同带宽局部二次多项式**修偏，引发边界振荡使修偏估计反向飙至 `3.5251`（真值由 `2.7054` 下修至 `2.4174`） |
| **`Q045` / `Q078`**<br>BP-LM 与合成控制 SCM | `t2_bplm_stat`<br>`clean_mspe_ratio`<br>`filtered_placebo_p` | **`478.046`**<br>**`33.1113`**<br>**`0.0769`** | `13.2380`<br>`149.0293`<br>`0.0000` *(漏自身)* | `95.6092` *($\div 5$)*<br>`9460.00` *(×286)*<br>`0.0769` | Q045 B2 漏乘 $T=5$ 缩放、B1 漏平方且算出负 Hausman 卡方 `-0.093`；Q078 查 B2 [`_testsyn5.py`](studio/eval/fe100/traces/b2-deepseek-harness/_testsyn5.py) 将事前 7 年逐年列为 `special_predictors` 架空协变量过拟合，致 MSPE 比值除零式爆炸 **286 倍**，B1 漏计自身秩分母报出 $p=0$ |
| **`Q096` / `Q097`**<br>ARCH-LM 与厚尾 $t$-VaR | `pre_arch_lm`<br>`t_garch_var99_abs` | **`398.3506`**<br>**`244.99 bps` (`2.4499%`)** | `396.4671`<br>`0.026015` *(裸小数)* | `398.3506`<br>`2.5112` *(T+1预测)* | Q096 B1 仅报 $(T-4)R^2$ 有效样本口径而漏 $TR^2$（Findex 原生双轨并报）；Q097 B1 转小数未换算 bps 量纲，B2 [`_calc_10c.py`](studio/eval/fe100/traces/b2-deepseek-harness/_calc_10c.py) 误取 $T+1$ 样本外预测波动率替代末期 $T$ 条件 VaR |

> **一键复现 A / B1 / B2 / C 全量五维评分命令**：
> `studio/eval/fe100/build-abc-submissions.mjs` 已默认自动加载归档于仓库的 `external-b1-workbuddy-glm.json` 与 `external-b2-deepseek.json`（同时兼容 `--import-external` 扩展新 Harness）：
> ```powershell
> node studio/eval/fe100/build-abc-submissions.mjs
> ```

---

## 六、 Token 经济学审计：Findex 节省 85%–90% API 成本的四大架构原理

在本次 100 题闭卷实测中，外部通用 Coding Harness 暴露出惊人的手写脚本试错开销——例如 B2 单轮百题评测即在本地生成了 **145 个临时 `.py`/`.R` 脚本（`5,882` 行手写统计代码）与 79 个中间碎片 JSON（`6,299` 行）**，在“反复手写临时脚本 → 报错打印冗长堆栈 → 动态提示词击穿缓存”中耗费高达 **`~5M–10M` Tokens**。与之对比，Findex 基于 **`0` 个临时试错脚本** 与实盘遥测账本实现了 **`85%–90%` 的综合 API 计费成本削减**（详见专论 [`studio/eval/token-cost-efficiency-report.md`](studio/eval/token-cost-efficiency-report.md)）：

| 核心架构指标 | 外部通用 Coding Harness 实跑痛点（B1 / B2 现场实证） | 自研 Findex v5.3.0 Harness 实盘遥测 | 成本削减与工程收益 |
| :--- | :---: | :---: | :--- |
| **前缀 KV-Cache 命中率** | 动态拼接时间戳/工作区文件列表导致缓存频繁失效（通常 `<20%`） | **`95.30%` 字节级不可变前缀命中率** | 按缓存输入 `0.1×` 计费公式折算，**输入端单价直接降低 `85.8%`** |
| **工具并行调度与平均轮次** | 串行调用 + 多版脚本反复试错（如 B2 单题 `Q054` 连写 7 版脚本、`Q052`/`Q078` 各 6 版） | **`RwLock` `3.73×` 并行波次加速**（单题平均仅 **`~2.2` 轮**） | 消除冗余历史上下文重复累加计费，吞吐效率提升近 4 倍 |
| **统计计算代码生成开销** | B2 现场手写 **145 个脚本共 `5,882` 行代码**，B1 在 `%TEMP%` 手搓全套 `2SLS/RE/GARCH` | **77 项零 Token 本地确定性计量算子卸载**（`0` 临时脚本，仅 `35–60` tokens JSON 调用） | 彻底杜绝语法报错与裸数组列索引错位，Completion Tokens 削减 **`65%–80%`** |
| **大表传递与后验质量审校** | 打印中间 CSV/JSON 碎片（B2 产生 `734 KB` 中间 JSON）+ 挂载 LLM 自审翻倍烧钱 | **`$out_N` 虚拟句柄 (`<180` tokens)** + **`<20ms` 零 Token 14 引擎程序化审校** | 万行面板零裸塞、后验事实核查 **`0` Token 开销**，综合账单直降 **`85%–90%`** |

---

## 七、 金融计量数据集、词典银行与 SFT / DPO 微调语料

围绕 `FE-Exam-100` 全谱系 14 章考点，本项目同步公开全套可复现研究数据与训练语料资产：
- **63 份结构化实证 CSV 数据集**（[`studio/eval/fe100/datasets/`](studio/eval/fe100/datasets/)）：覆盖 `Q003–Q099` 全部 55 道实证建模题（涵盖缩尾、CSMAR 财报合并排雷、修正 Jones/Kothari、Ridge/LASSO、Bartik Shift-Share、Staggered DID、`reghdfe` Singletons、FF 2×3、Fama-MacBeth、事件研究、Tobit/MLogit、PSM/SCM/Fuzzy RDD、PCA、ARIMA/VAR/Johansen、GJR/EGARCH/DCC-GARCH）。
- **192 条 2023 年前中文六大顶刊 SVO 词典银行**（[`studio/eval/lexicon-bank-pre2023-svo.json`](studio/eval/lexicon-bank-pre2023-svo.json) · [`.md`](studio/eval/lexicon-bank-pre2023-svo.md)）：支持 BM25 + 中文二元分词混合 RAG 检索与去 AI 学术腔自检。
- **监督微调数据集**（[`studio/eval/training/findex-fe100-sft.jsonl`](studio/eval/training/findex-fe100-sft.jsonl)，100 条）：双兼容 OpenAI `messages` 与 ShareGPT `conversations` 三段式结构，包含实证 CSV 结构摘要、确定性工具链规划轨迹、严谨矩阵证明与标准三线表。
- **直接偏好优化数据集**（[`studio/eval/training/findex-fe100-dpo.jsonl`](studio/eval/training/findex-fe100-dpo.jsonl)，100 对）：针对二元虚拟变量误缩尾、漏剔 CSMAR 母公司报表 `Typrep=='B'`、禁忌回归、交错 DID 负权重误判、GJR vs EGARCH 相反杠杆符号混淆等高频计量陷阱构造高区分度 `chosen / rejected` 偏好对齐样本。

---

## 八、 快速开始与自动化验证

### 环境要求
- **Node.js >= 20**（`0` 外部 npm 依赖，开箱即用无需 `npm install`）

### 启动本机工作台服务
```powershell
# 通过环境变量注入模型 API 密钥（严禁写入源码提交 Git），或在前端「模型设置」本地配置 BYOK
$env:DEEPSEEK_API_KEY = "your-api-key"
npm start
```
启动后浏览器访问 `http://127.0.0.1:4173/`；也可运行 [`scripts/start-findex.bat`](scripts/start-findex.bat)，或直接双击根目录纯离线单文件 [`Findex.html`](Findex.html) 零依赖运行。

### 一键重跑评测、导入外部答卷与全量回归测试
```powershell
# 1. 运行全仓确定性单元测试（离线零付费 API 调用，106/106 通过）
npm test

# 2. 一键复现 A / B1 (WorkBuddy+GLM) / B2 (DeepSeek) / C (Findex) 50题与100题同台五维评测包
node studio/eval/fe100/build-abc-submissions.mjs

# 3. （可选）接入更多外部标准 Harness 答卷并同尺度自动评分并表
node studio/eval/fe100/build-abc-submissions.mjs --import-external=studio/eval/fe100/external-b1-workbuddy-glm.json --import-external=studio/eval/fe100/external-b2-deepseek.json

# 4. 重新编译单文件纯离线工作台 Findex.html
npm run build
```

---

## 九、 项目交付物与研究资料总表

| 交付类别 | 仓库规范路径 | 内容说明 |
| :--- | :--- | :--- |
| **1. 技术报告与 AI 检测报告** | [`docs/report/findex-v5.3-technical-report.docx`](docs/report/findex-v5.3-technical-report.docx)<br>[`docs/report/findex-v5.3-aigc-detection-report.pdf`](docs/report/findex-v5.3-aigc-detection-report.pdf) | Word 版金融计量工作台设计与实证评测终稿报告；腾讯朱雀 AI 生成检测报告单（人工特征 `61.88%`、疑似 AI `38.12%`、AI 特征 `0%`） |
| **2. 汇报 PPT 与逐字讲稿** | [`docs/presentation/findex-v5.3-presentation.pptx`](docs/presentation/findex-v5.3-presentation.pptx)<br>[`docs/presentation/findex-v5.3-presentation-script.docx`](docs/presentation/findex-v5.3-presentation-script.docx) · [`.md`](docs/presentation/findex-v5.3-presentation-script.md) | 12 页课堂汇报 PPTX 演示文稿与配套 15 分钟逐字讲稿 |
| **3. 100 题 Word 题库与答案对照** | [`docs/exam/fe-exam-100-question-bank.docx`](docs/exam/fe-exam-100-question-bank.docx)<br>[`docs/exam/fe-exam-100-multi-harness-answers.docx`](docs/exam/fe-exam-100-multi-harness-answers.docx) | `FE-Exam-100` 完整 100 题 Word 版闭卷题库，以及 A / B1 / B2 / C 四组完整作答对照合集（Word） |
| **4. 实证数据集与微调/词典资产** | [`studio/eval/fe100/datasets/`](studio/eval/fe100/datasets/)<br>[`studio/eval/training/findex-fe100-sft.jsonl`](studio/eval/training/findex-fe100-sft.jsonl) · [`dpo.jsonl`](studio/eval/training/findex-fe100-dpo.jsonl)<br>[`studio/eval/lexicon-bank-pre2023-svo.json`](studio/eval/lexicon-bank-pre2023-svo.json) · [`.md`](studio/eval/lexicon-bank-pre2023-svo.md) | 63 份仿真微观面板/时序实证 CSV 数据集、100 条 SFT + 100 对 DPO 微调语料、192 条 2023 年前中文六大顶刊 SVO 词典银行 |
| **5. 多 Harness 原始答卷与留痕** | [`studio/eval/fe-exam-100-groundtruth.json`](studio/eval/fe-exam-100-groundtruth.json)<br>[`studio/eval/fe100/external-b1-workbuddy-glm.json`](studio/eval/fe100/external-b1-workbuddy-glm.json)<br>[`studio/eval/fe100/external-b2-deepseek.json`](studio/eval/fe100/external-b2-deepseek.json)<br>[`studio/eval/fe100/findex-final-100-answers.json`](studio/eval/fe100/findex-final-100-answers.json)<br>[`studio/eval/fe100/abc-live-comparison-summary.json`](studio/eval/fe100/abc-live-comparison-summary.json)<br>[`studio/eval/fe100/traces/`](studio/eval/fe100/traces/README.md) | A 组黄金标准答案、B1/B2/C 三组完整 AI 答题结果 JSON、法医级跨架构误差对比汇总 JSON 及 B1 工作日志 / B2 现场 224 份求解留痕脚本 |
| **6. 50 题与 100 题评测全包** | [`studio/eval/submission-50/`](studio/eval/submission-50/fe-exam-50-abc-report.md)<br>[`studio/eval/submission-100/`](studio/eval/submission-100/fe-exam-100-abc-report.md) | 均衡 50 题与全量 100 题闭卷考卷、A/B/C 五维评分报告、完整 JSON 评测包、带 FNV-1a 指纹的 `.log` 执行日志与对话档案 |
| **7. 专项研究报告** | [`studio/eval/fe-exam-100-design-and-capability-analysis.md`](studio/eval/fe-exam-100-design-and-capability-analysis.md)<br>[`studio/eval/token-cost-efficiency-report.md`](studio/eval/token-cost-efficiency-report.md) | 100 题命题能力矩阵与多 Harness 不一致归因专论；KV-Cache 与节省 85%–90% API Token 成本量化审计专论 |
| **8. 离线单文件工作台与源码** | [`Findex.html`](Findex.html) · [`studio/`](studio/README.md) · [`scripts/start-findex.bat`](scripts/start-findex.bat) | 3.77 MB 纯离线单文件工作台、零依赖本机服务、77 项计量引擎源码与 106 项回归测试 |

---

## 十、 开源许可与数据合规说明

- **方法论参考署名**：Findex 实证方法说明的中文适配参考了 [Auto-Empirical-Research-Skills（AERS）](https://github.com/brycewang-stanford/Auto-Empirical-Research-Skills)（CC BY-SA 4.0），详见 [`studio/METHODS.md`](studio/METHODS.md)。所有计量算子、公司金融引擎、隔离沙盒、14 引擎审校器与评测基准均由本项目纯 JavaScript 零外部依赖独立实现。
- **版权与密钥红线**：公开 GitHub 仓库中包含的全部评测 CSV 数据集（`studio/eval/fe100/datasets/*.csv`，共 63 份）均为本项目自生成的确定性仿真微观面板，**不含任何受版权保护的 CSMAR / Wind 商业数据库原始未脱敏导出表，亦不含任何参考文献商业 PDF 原文与真实 API Key**。
