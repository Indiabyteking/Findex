# Findex 工作方法与来源

工作台以对话为入口。模型逐步决定是否核对行情、检查资料、组合工具或直接交付文字。每个工具把实际结果或错误交还给模型。方法按本轮问题加载，读者可以在答复的执行记录中查看。编排方式参考 [Building effective agents](https://www.anthropic.com/research/building-effective-agents)。

## AERS

本地方法说明的主要参考是 CoPaper.AI 维护的 [Auto-Empirical-Research-Skills](https://github.com/brycewang-stanford/Auto-Empirical-Research-Skills/tree/13131594972d767e25a9d5bc716be76742206beb)。选用版本为 `13131594972d767e25a9d5bc716be76742206beb`。本次适配重写了中文指引，将适合在浏览器内完成的步骤接到了本地数据引擎。

| 工作方法 | 上游材料 | 本地可核验的操作 |
| --- | --- | --- |
| 按需路由 | [AERS 根技能](https://github.com/brycewang-stanford/Auto-Empirical-Research-Skills/blob/13131594972d767e25a9d5bc716be76742206beb/SKILL.md) | 按意图载入相关方法，随后由模型依据工具结果决定下一步 |
| 识别设计、同样本规格 | [旗舰实证分析 Python 版](https://github.com/brycewang-stanford/Auto-Empirical-Research-Skills/blob/13131594972d767e25a9d5bc716be76742206beb/skills/00.1-Full-empirical-analysis-skill_Python/SKILL.md) | 全面字段/分位数/重复列检查，显式多粒度按键合并，组合清洗/缩尾/公式与面板变量构造，描述性统计与分组平衡检验，同样本 OLS/控制项/高维交互固定效应回归，以及事件研究、滞后项、异质性、中介、IV-2SLS 与置换安慰剂检验 |
| 文献筛选与综合 | [taoyunudt 文献综述技能](https://github.com/brycewang-stanford/Auto-Empirical-Research-Skills/blob/13131594972d767e25a9d5bc716be76742206beb/skills/36-taoyunudt-literature-review-skill/SKILL.md) | 用 Crossref 查题名、作者、年份和 DOI。综述内容可以进一步核对已附文本的段落 |
| 结果复核 | [STICERD 复现包审计](https://github.com/brycewang-stanford/Auto-Empirical-Research-Skills/blob/13131594972d767e25a9d5bc716be76742206beb/skills/41-sticerd-eee-sewage-econometrics-check/skills/audit-replication/SKILL.md) | 保存输入、规格、样本量、系数和标准误，可用原表运行复核命令 |

AERS 根库版权 © 2026 CoPaper.AI，[许可证](https://github.com/brycewang-stanford/Auto-Empirical-Research-Skills/blob/13131594972d767e25a9d5bc716be76742206beb/LICENSE) 为 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。本项目中对其改写的中文方法说明按相同许可提供。社区技能的原作者和上游路径列在表中。浏览器估计使用 Findex 的数值实现（含 TWFE 事件研究、IV-2SLS、滞后项、异质性、中介与置换安慰剂）。StatsPAI、Stata、RD 与交错 DID 异质性稳健估计器（如 Callaway-Sant'Anna / Sun-Abraham）并未随此版本安装。

## 金融分析和证据审阅

金融分析参考 Anthropic 金融服务仓库中 LSEG 伙伴的 [Equity Research](https://github.com/anthropics/financial-services/blob/main/plugins/partner-built/lseg/skills/equity-research/SKILL.md)，用来源、时间与单位约束比较。Findex 使用自己的公开行情适配器，财务报表和一致预期由用户提供。

证据审阅参考 K-Dense 的 [Scientific Critical Thinking](https://github.com/K-Dense-AI/scientific-agent-skills/blob/main/skills/scientific-critical-thinking/SKILL.md)，分别判断研究设计、数字依据与外推限制。书目检索使用 [Crossref 公开元数据接口](https://www.crossref.org/documentation/retrieve-metadata/rest-api/)。
