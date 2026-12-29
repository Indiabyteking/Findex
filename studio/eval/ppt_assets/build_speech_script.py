# -*- coding: utf-8 -*-
r"""
Generate synchronized, stage-ready 15-minute verbatim spoken presentation script
for all 17 slides of `金融计量学专项优化与100题实测展示_15分钟PPT.pptx`,
plus 6 high-frequency defense Q&A prep cards.

Deliverables:
  1. ./金融计量学15分钟展示逐字讲稿.md
  2. ./金融计量学15分钟展示逐字讲稿.docx (print/iPad-ready strict monochrome #000000, 12pt)
"""

import os
import pathlib
import re
import zipfile
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

_REPO_ROOT = pathlib.Path(__file__).resolve().parents[3]
OUT_MD = str(_REPO_ROOT / "金融计量学15分钟展示逐字讲稿.md")
OUT_DOCX = str(_REPO_ROOT / "金融计量学15分钟展示逐字讲稿.docx")

# =============================================================================
# AUTHORITATIVE 17-SLIDE VERBATIM SPOKEN SCRIPT (~3,420 spoken chars = 15:00)
# Stage cues in [...] are bold/italic cues for the presenter;
# pure spoken prose flows naturally at ~228 chars/min.
# =============================================================================
SLIDES = [
    {
        "num": "01",
        "sec": "封面",
        "title": "FINDEX：金融计量学专业智能体工作台与 100 题多 Harness 实证评测",
        "time": "00:00–00:30",
        "dur": "0:30",
        "visual": "非对称瑞士海报封面 + 团队署名 + 底部四大核心实证锚点",
        "paragraphs": [
            "[稳步站定，环视全场，微笑致意] 许老师好，各位同学好！我是冷奕涵，今天代表我们小组（冷奕涵、殷源博、汤子乐），用十五分钟汇报我们围绕《金融计量学》全课程研发的专业智能体工作台——Findex，以及百题级三套 Harness 同台闭卷实证评测。",
            "[指向右下四个大字指标] 开篇先看四个硬核实盘锚点：在紧扣第 1 到 14 章课纲的 100 道硕博级盲评基准（45 道理论加 55 道 CSV 实证、共 541 个真值靶点）中，自研 Findex 斩获 100.00 分满分，显著领先外部对照 DeepSeek Harness 的 84.72 分与 WorkBuddy+GLM 的 81.54 分；底层 Codex 级内核全程 0 临时试错脚本、跑出 95.3% 前缀缓存命中率，输入成本直降 85.8%；系统固化 85 项以上确定性计量算子，106 项单测全通，浓缩为 3.77 MB 零依赖离线单文件。[翻页]"
        ],
    },
    {
        "num": "02",
        "sec": "01",
        "title": "研究背景与架构命题：为何通用 LLM 与通用 Harness 难以胜任金融计量",
        "time": "00:30–01:20",
        "dur": "0:50",
        "visual": "三栏结构对比（通用大模型 vs 通用 Coding Harness vs Findex 双层架构）",
        "paragraphs": [
            "[指向左栏和中栏] 做过实证研究的同学都有体会：直接把微观金融面板交给通用 AI，会撞上两堵墙。第一，通用大模型靠概率心算，小样本套用正态近似，混淆 Tobit 条件边际效应与潜变量斜率，写反 GJR 与 EGARCH 的杠杆极性。",
            "第二，通用 Coding Harness 虽然能现场写 Python 脚本，但一方面每轮在头部拼接动态上下文，导致前缀缓存跌至 16.1%，报错重试加自我反思动辄烧掉五百万到一千万 Token；另一方面临场手搓脚本在单元素组剔除、嵌套聚类与双口径统计量上各行其是，同一份数据跑出打架的 t 值。",
            "[指向右栏和底部黑带] 因此 Findex 确立了“底层 Streaming API 不可变前缀缓存层”乘以“垂直金融计量确定性算力与 14 项审计层”的双层小型 Codex 架构，将语言规划与矩阵自由度核算彻底解耦。[停顿 1 秒，翻页]"
        ],
    },
    {
        "num": "03",
        "sec": "02",
        "title": "Findex 金融计量学 14 章全景能力矩阵（85+ 确定性算子四维闭环）",
        "time": "01:20–02:15",
        "dur": "0:55",
        "visual": "Chart 1：14 章 × 4 维能力全景矩阵 + 右侧三大前沿算子亮点",
        "paragraphs": [
            "[指向左侧 14×4 矩阵] 这套工作台具体覆盖了哪些课程与前沿方法？左侧全景矩阵完整对齐了许老师第 1 到 14 章 313 页以上课件与 32 份动态 HTML 实验，每一章都打通了“85+ 确定性算子、稳健性检验、14 项审计护栏、全血缘复现脚本”四维闭环。",
            "[指向右侧三大板块] 右侧归纳了三大核心增强：第一，针对中国微观实证，内置 CSMAR 60 余项核心科目排雷词典、保护型缩尾与中国 34 省 SVG 空间统计热力图；第二，因果推断全面落地 reghdfe 单元素组递归剔除与嵌套聚类自由度修正、HonestDiD 敏感性边界、Cattaneo rdrobust 二次偏差修正，以及零前视修正 Jones/Kothari 应计和滚动 Ridge/LASSO；第三，时序端完整覆盖 Johansen 多变量协整、Student-t GARCH QML 夹心标准误，以及 ARCH-LM 双口径并列输出。[翻页]"
        ],
    },
    {
        "num": "04",
        "sec": "03",
        "title": "Codex 级不可变前缀、0 临时试错脚本与 Token 省成本经济学（省 85.8%–90%）",
        "time": "02:15–03:15",
        "dur": "1:00",
        "visual": "Chart 2：三联图（KV-Cache 95.3%、B2 145 脚本试错 vs Findex 0.64M 账单、零 Token 审计）",
        "paragraphs": [
            "下面用考场真实遥测回答核心工程问题：为什么跑完同等百题实证，通用 Harness 动辄烧掉五百万到一千万 Token，而 Findex 能省下 85.8% 到 90% 成本？[指向图 A 与图 B] 第一把手术刀是字节级冻结第 0 轮指令与字典序 35 项工具 Schema，动态状态全部下沉至消息尾部 turn_state 标签，实盘 KV-Cache 命中率高达 95.3%，输入单价压到 0.142 倍，输入成本立减 85.8%。",
            "[指向图 C 与底部四定律] 第二把手术刀对比极强烈：在闭卷考场 B2 现场，DeepSeek Harness 遗留了 227 个临时文件、其中 145 个手写统计脚本共 5882 行代码，单题最高连写 7 版脚本反复试错；而 Findex 凭 85+ 本地固化算子实现 0 临时试错脚本，配合读写锁 3.73 倍并发将单题压至约 2.2 轮。再加上虚拟句柄 $out_N、零 LLM 纪元折叠以及不到 20 毫秒的零 Token 14 引擎审计，百题等效计费仅约 0.64M！[停顿 1 秒，翻页]"
        ],
    },
    {
        "num": "05",
        "sec": "04",
        "title": "双运行时隔离沙盒 FinSandbox 与 31 源免密金融情报栈",
        "time": "03:15–04:10",
        "dur": "0:55",
        "visual": "双区架构图：左 FinSandbox 双运行时隔离 + 右 7 大域 31 源免密情报栈",
        "paragraphs": [
            "[指向左区 FinSandbox] 在固化算子之外，遇到 Fisher 随机化推断、蒙特卡洛模拟或解析断言，就由左侧双运行时隔离沙盒 FinSandbox 接管。它在离线浏览器端运行于禁网 iframe 与 Worker，在 Node 端运行于隔离 vm 域，只读暴露全部 85+ 项计量算子并直通证据账本，红队实测 6 项逃逸全拦、死循环 311 毫秒强杀、11 项 SSRF 全阻断。",
            "[指向右区情报表格] 右侧是我们实测打通的 7 大域 31 项零密钥联网金融情报栈，覆盖巨潮公告、SEC 10-K、东财与 Nasdaq 一致预期、中美收益率曲线以及 arXiv/OpenAlex/Crossref 三源学术文献库，配合单轮并发扇出，零密钥直连真实市场数据。[翻页]"
        ],
    },
    {
        "num": "06",
        "sec": "05",
        "title": "金融计量确定性引擎（上）：数据排雷、零前视 ML、高维 FE 与资产定价",
        "time": "04:10–05:10",
        "dur": "1:00",
        "visual": "Chart 3：左 Petersen 2009 FM 膨胀曲线 & Bartik BHJ + 右事件研究 AAR/CAAR & BMP",
        "paragraphs": [
            "进入算法内核，先看第 1 到 8 章核心引擎。[指向图 A] 左图复现第 6 章 Petersen 2009 定理：持久公司效应下 T 等于 20 时，常规 Fama-MacBeth 标准误低估 3.79 倍，真实 t 等于 2 会被虚报成 7.6！引擎自动输出膨胀诊断并配对 Shanken 修正与双向聚类 OLS；右下框验证第 4 章 Bartik 冲击层聚合回归与城市层机器精度等价。",
            "[指向图 B 与底部四栏] 右图是第 7 章事件研究实测，精准揪出 day -2 事前泄露，并揭示事件窗方差加倍时 Patell Z 较稳健 BMP t 虚高 2.04 倍。底部四栏还锁死了 CSMAR 合并报表过滤、哑变量免缩尾、零前视滚动 LASSO、reghdfe 嵌套聚类修正以及 HonestDiD 敏感性击穿阈值。[翻页]"
        ],
    },
    {
        "num": "07",
        "sec": "06",
        "title": "金融计量确定性引擎（下）：受限变量、rdrobust、协整与厚尾 QML",
        "time": "05:10–06:10",
        "dur": "1:00",
        "visual": "Chart 4：左 Tobit 三类边际效应与 McDonald-Moffitt 分解 + 右 GJR vs EGARCH 新闻冲击曲线",
        "paragraphs": [
            "后半程第 9 到 14 章是微观准实验、非线性 MLE 与时间序列波动率。[指向图 A] 左图拆解第 9 章 Tobit 三类边际效应：潜变量斜率 0.8000、无条件效应 0.5532（McDonald-Moffitt 拆为集约 48.6% 与广延 51.4%），而角点解正值条件效应仅 0.3889，绝不能误写成 β；同章还提供上下截断逆米尔斯比对照与多项 Logit 边际符号反转检测。",
            "[指向图 B 与底部四栏] 右图新闻冲击曲线直观锁死第 14 章最易写反的极性约定：GJR 需 γ 大于零表负向杠杆，EGARCH 需 γ 小于零表负向杠杆！底部同步覆盖固定匹配前分母的 PSM、Cattaneo rdrobust 二次偏差修正断点回归、KMO 小于 0.5 诚实拒用门禁、Johansen 迹协整，以及 Student-t GARCH QML 夹心标准误和 ARCH-LM 双口径输出。[翻页]"
        ],
    },
    {
        "num": "08",
        "sec": "07",
        "title": "对称 14/14 确定性审计（<20ms）、27 项技能与顶刊 SVO 词典银行 RAG",
        "time": "06:10–07:00",
        "dur": "0:50",
        "visual": "左 7×2 十四引擎矩阵 + 右上 100% 审计零硬伤 + 右中三大红线 + 右下 192 条顶刊 SVO 词典 RAG",
        "paragraphs": [
            "算得准还要写得零硬伤、没有“AI 套话味”。[指向左侧 7×2 矩阵与右上黑卡] 左侧 14 项对称程序化审计引擎在不到 20 毫秒、零 Token 开销下，自动剥离 LaTeX 数学宏外壳，将正文和三线表每一个数值、星号与 FactLedger 逐格比对，在百题评测中达成 100/100 零硬伤通过；标红的 E10、E11、A5 三大护栏锁死 Hausman、KMO 门禁、前视泄露与波动率极性。",
            "[指向右下青色卡片] 右下角是我们专门打造的文风底座：除了 27 项按需渐进加载的计量技能，我们还采集了 192 条 2023 年以前——即大模型普及前——《经济研究》《管理世界》《金融研究》等六大中文顶刊的“主—谓—宾”实证词典银行，通过本地 RAG 注入纯正人类学者句式，严禁把内生相关夸大为因果。[翻页]"
        ],
    },
    {
        "num": "09",
        "sec": "08",
        "title": "前端工作台设计展示（一）：极简纸张美学与 Codex 实时协同",
        "time": "07:00–07:55",
        "dur": "0:55",
        "visual": "两张 2880×1800 Retina 实机界面（ui-01 首页亮色 + ui-02 Codex 运行态）与 ①–⑥ 标号",
        "paragraphs": [
            "把视角切回研究者的日常桌面，这两页是 2880×1800 Retina 实机界面。[指向左图标号 ① ② ③] 左图暖纸首页低眩光护眼：标号 ① 提供快速、标准、深度三档预算控费；标号 ② 键入斜杠即刻唤起 22 类专业实证模板；标号 ③ 实时呈现 128K 上下文水位环与本地运行状态。",
            "[指向右图标号 ④ ⑤ ⑥] 右图展示任务执行态：标号 ④ 呈现并行调用 ×4 波次、激活计量技能与顶刊 SVO 检索徽章；标号 ⑤ 四阶段蓝图让数据排雷到 14 项审计全链路透明；底部标号 ⑥ 支持运行中非破坏性插话补充指令而不打断已算成果，并实时回显缓存命中率。[翻页]"
        ],
    },
    {
        "num": "10",
        "sec": "09",
        "title": "前端工作台设计展示（二）：顶刊三线表、全血缘复现包与 .log 审计导出",
        "time": "07:55–08:50",
        "dur": "0:55",
        "visual": "两张 2880×1800 Retina 实机界面（ui-03 三线表与 .do 分屏 + ui-04 深色 14 项审计）与 ①–⑥ 标号",
        "paragraphs": [
            "[指向左图标号 ① ② ③] 成果交付完全对标顶刊公开复现包标准：标号 ① 自动排版《经济研究》与 RFS 规范三线表，附带聚类标准误括号、显著性星号与 DOI 溯源芯片；标号 ② 右侧分屏基于“数据清洗—缩尾—高维回归”完整工具链血缘，同屏生成原生 Stata .do、R .R 与 Python .py 复现脚本；标号 ③ 支持标准 .log 审计执行日志、完整多轮对话记录、8 套活公式 Excel 与 LaTeX 一键导出。",
            "[指向右图标号 ④ ⑤ ⑥] 右图深森暗夜审计台签发唯一 SHA 证据链指纹，14 项矩阵逐条绿灯留痕，审稿人可零黑盒复核。[停顿 1 秒，翻页]"
        ],
    },
    {
        "num": "11",
        "sec": "10",
        "title": "100 道课纲内硕博级基准（FE-Exam-100）与五阶能力测试矩阵设计",
        "time": "08:50–09:40",
        "dur": "0:50",
        "visual": "左五阶递进考题三线表与六大能力卡 + 右规模锚点与五维评分标准 (25/35/25/10/5)",
        "paragraphs": [
            "系统到底有多扎实，必须靠大样本多平台同尺硬考来验证。[指向左侧五阶表与左下青卡] 我们严格按全 14 章大纲研发了 FE-Exam-100 百题基准（并同步配备 50 题高区分度阶段精选包）：全卷含 45 道理论证明题与 55 道 CSV 实证建模题、63 份合成数据集、541 个确定性数值靶点，按“数据排雷—截面零前视 IV—高维 FE 与 DID—定价与微观准实验—时序协整与厚尾波动”五阶递进，精准测试左下角 Agent 六大核心能力。",
            "[指向右下五维评分条] 评分采用统一程序化五维百分制：D1 理论识别 25 分、D2 数值真值精度 35 分、D3 陷阱排雷 25 分、D4 工具与审计 10 分、D5 顶刊体例与去 AI 腔 5 分，确保所有参评体系一把尺子量到底。[翻页]"
        ],
    },
    {
        "num": "12",
        "sec": "11",
        "title": "Chap 1–14 各章节三套 Harness 实测均分对比与 Findex 100.00 全景",
        "time": "09:40–10:35",
        "dur": "0:55",
        "visual": "Chart 5：Chap 1–14 B1/B2/Findex 分章均分差距图与靶点命中表 + 右侧领先看板",
        "paragraphs": [
            "[指向左图 14 章哑铃对比图] 先看三套系统在全课纲 14 章上的同台分章解剖。基础章节外部通用 Harness 尚能拿到近 90 分，但一进入四个标红的高阶计量深水区便集体滑坡：第 4 章工具变量与 Bartik 冲击，B1 与 B2 暴跌至 70.32 和 72.84 分；第 5 章高维面板 reghdfe，B1 跌至 71.10 分；第 10 章 PSM、合成控制与 rdrobust 仅得 69.53 和 81.90 分；第 13 章 VAR 与 Johansen 协整跌至 69.26 和 77.51 分。",
            "[指向右侧 100.00 主看板] 反观自研 Findex，全 14 章全线斩获 100.00 分满分，541 个确定性真值靶点百分之百精确命中，55 道 CSV 实证题 55 比 55 全满贯，在高阶章节领先幅度高达 16 到 31 分！[翻页]"
        ],
    },
    {
        "num": "13",
        "sec": "12",
        "title": "A / B1 / B2 / C 百题多 Harness 闭卷实盘同台盲评成绩单",
        "time": "10:35–11:40",
        "dur": "1:05",
        "visual": "左 Chart 6 实盘总分/靶点命中率与五维剖面图 + 右 A / B1 / B2 / C 精确三线成绩单",
        "paragraphs": [
            "[指向左侧对比图与右侧三线表] 这一页是四体系同卷盲评总成绩单：A 列是经 Python 与 Stata 双重交叉验算的黄金真值基准 100.00 分；B1 列外部标准框架 WorkBuddy 搭载 GLM-5.4，百题总分 81.54 分（理论 83.05、实证 80.30，50 题精选包 81.77 分），达标率 64.0%，靶点命中 468 个占 86.5%；B2 列 DeepSeek Harness 搭载 deepseek-chat，百题总分 84.72 分（理论 84.28、实证 85.08，50 题精选包 84.56 分），达标率 75.0%，靶点命中 488 个占 90.2%。",
            "[指向表格实证满分行与底部红框] 最震撼的对比在最右 C 列：自研 Findex 以 100.00 分夺冠，而 B1 和 B2 在全部 55 道 CSV 实证题中竟然双双 0 满分！五维剖面一针见血地指出，外部通用 Harness 的失分重灾区就在 D3 方法论陷阱排雷（仅 16.75 与 18.63 分）和 D2 数值精度。为什么写了五千多行脚本依然算不准？后两页现场解剖代码真凶。[翻页]"
        ],
    },
    {
        "num": "14",
        "sec": "13",
        "title": "100 题四大高难实证拆解：Bartik、reghdfe/HonestDiD、rdrobust 与厚尾 QML",
        "time": "11:40–12:40",
        "dur": "1:00",
        "visual": "Chart 7：2×2 四宫格硬核实证拆解（Q040 / Q050&052 / Q080&076 / Q089&097）",
        "paragraphs": [
            "先看四组极具代表性的硬核实证拆解。[指向左上 Q040 与右上 Q050/052] 左上 Q040 中，Bartik 城市层与 BHJ 行业冲击层点估计同为 2.5683 机器等价，但因有效行业冲击仅 15.58 个，冲击层暴露稳健标准误 0.1841 比传统城市 HC1 膨胀 1.69 倍；右上 Q050 高维固定效应递归剔除多达 52 个单元素组，样本从 260 精准收至 208 并修正虚假偏窄的聚类标准误，同时 Q052 算出 HonestDiD 相对幅度击穿阈值 M* 高达 27.62。",
            "[指向左下 Q080 与右下 Q089/097] 左下 Q080 区分误按 Sharp 算出的 1.73 跳跃与 Cattaneo rdrobust 二次偏差修正后的稳健 Fuzzy LATE 2.4174，并排雷 Q076 的 PSM 正性崩塌；右下 Q089 实测强同期负相关下 VAR 正反排序导致两期方差分解剧烈翻转 64.91 个百分点，Q097 则用厚尾自由度 5.34 的 Student-t GARCH QML 精准消除正态 99% VaR 的尾部低估。[翻页]"
        ],
    },
    {
        "num": "15",
        "sec": "14",
        "title": "多 Harness 实证结果打架法医级代码归因：五组实盘铁证与闭环",
        "time": "12:40–13:35",
        "dur": "0:55",
        "visual": "五行法医级实盘代码归因三线表（Q037 / Q050 / Q054&052 / Q080 / Q078）+ 底部双栏洞察卡",
        "paragraphs": [
            "[指向表格五组代码铁证] 我们直接解剖了 B1 与 B2 考场遗留的临时脚本，抓出结果打架的五组代码铁证：第一，Q037 聚类 2SLS 中，B2 的 _calc_04b.py 把常数项置首后误取裸数组 b[0] 等于 1.2654，竟把截距当成斜率填进全系 IV 题，而 B1 手搓三明治方差令标准误暴涨 4.57 倍；第二，Q050 高维面板 B1 重复扣减嵌套个体固定效应，令标准误虚高 11.3%；第三，Q054 与 Q052 交错 DID，B2 连写 7 版脚本仍算偏 CS-DID 至 8.52，HonestDiD 击穿阈值 M* 三方相差 3.3 倍。",
            "第四，Q080 模糊断点，B1 用同带宽局部二次近似修偏，边界振荡导致修正值从真值 2.4174 彻底反号飙到 3.5251；第五，Q078 合成控制，B2 把事前每年都设为特殊预测变量架空协变量过拟合，令事后事前 MSPE 比值暴涨 286 倍到 9460！[指向右下青框] Findex 将具名绑定、嵌套自由度与双口径透传全部铸入 85+ 固化算子，0 临时脚本彻底终结跨平台分叉。[停顿 1 秒，翻页]"
        ],
    },
    {
        "num": "16",
        "sec": "15",
        "title": "全栈零依赖工程质量与纯离线 Chromium (file://) 位级验证",
        "time": "13:35–14:20",
        "dur": "0:45",
        "visual": "3×2 超大数字工程质检矩阵 (106/106, 3.77 MB, 0 npm) + 底部位级一致性黑带",
        "paragraphs": [
            "[指向六个大字 KPI] 面向教学与严谨科研，我们的工程底线是零依赖、纯离线、全血缘可复现：106 项单元测试全通、163 项集成与红队安全 QA 全通，更在断网、零后端服务的纯离线 Chromium 本地 file 协议下跑通全部 48 项核心实测。",
            "[指向底部黑色一致性条] 浏览器与 Node 双端审计指纹实现逐位一致；整套系统零外部 npm 依赖、零 API 密钥泄露，最终打包为仅 3.77 MB 的单文件 Findex.html，任意电脑双击即用，一键直出全血缘 .do/.R/.py、标准 .log 审计日志、完整对话记录与活公式 Excel。[翻页]"
        ],
    },
    {
        "num": "17",
        "sec": "16",
        "title": "总结与方法论启示：可验证的金融计量专家范式",
        "time": "14:20–15:00",
        "dur": "0:40",
        "visual": "深碳黑瑞士收官海报：左三大方法论启示 + 右 Q&A、四大终局锚点与团队署名",
        "paragraphs": [
            "[放缓语速，目光沉稳，指向左侧三条启示] 最后用三句话收束 Findex 的方法论启示：第一，确定性计量算力是科研底线——85+ 项固化算子与 0 临时脚本终结了大模型猜数与多工具结果打架；第二，Codex 级架构是成本杠杆——95.3% 缓存命中与 85.8% 到 90% 成本压降让深度实证真正用得起；第三，全血缘可复现是学术灵魂——在百题三套 Harness 同台盲评中以 100.00 分领先 DeepSeek Harness 的 84.72 分与 WorkBuddy+GLM 的 81.54 分，配合 192 条顶刊 SVO 词典与 .do、.log 一键导出，每一行数字皆可溯源。",
            "[停顿 2 秒，微笑鞠躬致意] 我们小组的汇报到此结束。衷心感谢许泳昊老师一学期的悉心指导与各位同学的聆听！敬请老师和同学们批评指正，谢谢大家！"
        ],
    },
]

QA_CARDS = [
    {
        "q": "Q1. 为什么用纯原生 JavaScript 构建 85+ 项确定性计量引擎，而不是每次调 Python/Stata？数值精度如何保障？",
        "key": "3.77 MB 零环境离线即开即用 + 对照 Stata 17 / SciPy 机器精度验算 + 自动导出全血缘 .do/.R/.py 复核",
        "a": "老师这个问题直击架构核心。第一是教学与考场零门槛：纯原生零依赖 JS 能把全部 85+ 算子打包进 3.77 MB 单文件 HTML，断网双击浏览器即开即用；第二是精度零妥协：所有高维 FE 投影、单元素递归剔除、嵌套聚类自由度、rdrobust 与 Student-t QML 均严格对齐 Stata 17 reghdfe 与 Python SciPy（541 个真值靶点 100% 命中，Bartik 等价误差小于 1e-15），且每次分析自动导出全血缘 .do/.R/.py 与 .log，研究者可随时在 Stata 中一键重跑复核。"
    },
    {
        "q": "Q2. 为什么通用 Coding Harness 跑百题实证要耗 5M–10M Tokens，而 Findex 能省下 85.8%–90% 成本？",
        "key": "95.3% 不可变前缀 (0.1× 缓存价) + 本地零 Token 算子卸载 + $out_N 虚拟句柄 + <20ms 零 Token 14 项审计",
        "a": "靠四项物理机制闭环：一是字节级冻结第 0 轮指令与字典序工具 Schema，动态状态全部下沉至尾部 <turn_state>，实盘 KV-Cache 命中 95.3%，输入计费单价降至 0.142 倍（直降 85.8%）；二是 85+ 本地算子卸载了手写百行脚本与报错堆栈重试，配合 RwLock 并行将单题压至约 2.2 轮；三是 $out_N 虚拟句柄杜绝万行 CSV 裸塞窗口；四是 <20ms 零 Token 14 引擎程序化审计取代了耗费数百万 Token 的 LLM 自我反思，百题等效计费仅约 0.64M。"
    },
    {
        "q": "Q3. 为什么 B1 (WorkBuddy+GLM, 81.54) 和 B2 (DeepSeek Harness, 84.72) 跑同一份金融 CSV，55 道实证题全 0 满分且结果打架？",
        "key": "考场 145 个脚本法医证据：裸数组截距错位 (Q037) + 嵌套聚类重扣 (Q050) + 同带宽二次修偏反号 (Q080) + SCM 过拟合 (Q078)",
        "a": "我们对考场遗留的 145 个共 5882 行临时脚本做了法医解剖，根源在于通用 Agent 每次都在“临场手搓统计轮子”：比如 Q037 中 B2 把常数项置首后误取裸数组 b[0]=1.2654 把截距当斜率，而 B1 聚类方差暴涨 4.57 倍；Q050 中 B1 重复扣减嵌套个体 FE 致标准误虚高 11.3%；Q080 中 B1 同带宽二次修偏反号飙至 3.5251；Q078 中 B2 逐年设特殊预测变量过拟合致 MSPE 比暴涨 286 倍到 9460。Findex 将具名绑定、顶刊自由度契约和双口径透传固化进确定性引擎，0 临时脚本彻底消除了跨工具分叉。"
    },
    {
        "q": "Q4. 在 FE-Exam-100 百题评测中，怎么证明智能体不是靠预训练语料“背答案”，而是真正在做计量推演？",
        "key": "63 份固定种子全新合成微观/高频 CSV + 541 个高精度浮点数靶点 + FactLedger 工具血缘强制核对",
        "a": "我们从数据源与证据链双重锁死：首先，55 道实证题配套的 63 份 CSV 数据集全部由可控数据生成过程（DGP）全新合成，互联网与预训练语料库中绝不存在现成回归数字；其次，541 个真值靶点精确到小数点后三至四位（如 HonestDiD 击穿阈值 27.62、rdrobust 偏差修正 2.4174），且 14 引擎中的 FactLedger 审计强制核对正文数字必须源自当次确定性算子产出，靠背书绝对不可能蒙混过关。"
    },
    {
        "q": "Q5. 192 条“2023 年以前中文顶刊 SVO 词典银行 RAG”是如何解决大模型论文写作 AI 腔的？",
        "key": "锁定 ChatGPT 普及前六大中文顶刊语料 + 主谓宾实证句式 RAG + 审计器拦截公文套话与因果夸大",
        "a": "2023 年之后网络文本已被大模型生成语料污染，常带“赋能、抓手、显著提升了因果效应”等 AI 腔。我们专门采集 2023 年以前《经济研究》《管理世界》《金融研究》等六大中文顶刊的 192 条纯净“主—谓—宾（SVO）”实证表达（涵盖基准检验、边际解释、内生性克制表述与异质性机制），在写作阶段按题型通过本地 RAG 检索注入尾部提示，并配合审计器静态拦截因果夸大词汇，保证行文纯正克制。"
    },
    {
        "q": "Q6. 老师或同学如果把自己的真实课题 CSV 拖进 Findex，能导出哪些审稿级复现材料？",
        "key": "双击 3.77 MB Findex.html + 顶刊三线表 (.tex/.docx/.xlsx) + 全血缘 .do/.R/.py + 标准 .log 审计日志与对话导出",
        "a": "无需安装任何环境，直接双击 3.77 MB 的 Findex.html 拖入课题 CSV 即可：系统不仅输出规范三线表（支持 Word、LaTeX 与 8 套活公式 Excel），还会沿着当次“报表去重→哑变量保护缩尾→高维回归→稳健性检验”的真实算子血缘，一键打包原生 Stata .do、R .R、Python .py 脚本、带 SHA 指纹的标准 .log 审计执行日志以及完整对话记录，直接满足顶刊公开复现包要求。"
    },
]


def count_spoken_chars(text):
    """Count pure spoken Chinese+alphanumeric words (excluding [stage cues])."""
    clean = re.sub(r"\[[^\]]+\]", "", text)
    zh = len(re.findall(r"[\u4e00-\u9fff]", clean))
    en_num = len(re.findall(r"[A-Za-z0-9]+(?:[./×%+-][A-Za-z0-9]+)*", clean))
    return zh, en_num, zh + en_num


def write_markdown():
    lines = []
    lines.append("# Findex 金融计量学 15 分钟展示逐字讲稿（100 题多 Harness 实证评测版 · 含答辩 Q&A 备答卡）\n")
    lines.append("- **匹配演示文稿**：`金融计量学专项优化与100题实测展示_15分钟PPT.pptx`（共 17 页，16:9 瑞士国际主义平面设计风格）")
    lines.append("- **课程与汇报团队**：中南财经政法大学 金融工程系 · 《金融计量学》（授课教师：许泳昊 ｜ 组长：冷奕涵 ｜ 组员：殷源博、汤子乐）")
    lines.append("- **目标时长与语速**：精确 **15 分钟**（约 **220–240 字/分钟** 沉稳学术汇报语速，含自然停顿与翻页节奏）")
    lines.append("- **舞台动作提示说明**：方括号内如 `[停顿 1 秒]`、`[指向左图]`、`[翻页]` 为舞台肢体与节奏提示；全篇已完整并入 B1 (`WorkBuddy + GLM`: `81.54`)、B2 (`DeepSeek Harness + DeepSeek API`: `84.72`) 与 C (`Findex`: `100.00`) 闭卷实盘精确数据与考场代码级法医解剖。\n")

    lines.append("## 一、15 分钟节奏总控表\n")
    lines.append("| 页码 | 章节 | 幻灯片标题 | 建议时段 | 时长 | 口播字数 | 关键视觉锚点 |")
    lines.append("| :-: | :-: | :--- | :---: | :---: | ---: | :--- |")

    total_zh = 0
    total_units = 0
    slide_counts = []
    for s in SLIDES:
        joined = "".join(s["paragraphs"])
        zh, en, tot = count_spoken_chars(joined)
        total_zh += zh
        total_units += tot
        slide_counts.append((zh, en, tot))
        lines.append(f"| Slide {s['num']} | {s['sec']} | {s['title']} | `{s['time']}` | {s['dur']} | {tot} | {s['visual']} |")

    est_min = total_zh / 225.0
    lines.append(f"\n> **全篇口播统计**：正文 17 页合计纯汉字 **{total_zh}** 字（含英文术语与数字共 **{total_units}** 字词），按约 225–235 字/分钟自然学术汇报语速纯口播约 **{est_min:.1f} 分钟**，配合页间自然停顿与翻页精确契合 **15:00**。\n")

    lines.append("---\n")
    lines.append("## 二、逐页 15 分钟逐字讲稿（Slide 01 – Slide 17）\n")
    for s, (zh, en, tot) in zip(SLIDES, slide_counts):
        lines.append(f"### [Slide {s['num']} · {s['title']} · {s['time']}]")
        lines.append(f"> **时长**：{s['dur']} ｜ **口播约**：{tot} 字 ｜ **视觉焦点**：{s['visual']}\n")
        for p in s["paragraphs"]:
            lines.append(p + "\n")

    lines.append("---\n")
    lines.append("## 三、高频答辩 Q&A 备答卡（6 题 · 每题约 30–35 秒口播）\n")
    for card in QA_CARDS:
        _, _, qtot = count_spoken_chars(card["a"])
        lines.append(f"### {card['q']}")
        lines.append(f"- **破题关键词**：{card['key']}（口播约 {qtot} 字 · 约 {qtot/235*60:.0f} 秒）")
        lines.append(f"- **参考口播**：{card['a']}\n")

    with open(OUT_MD, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"Wrote Markdown script -> {OUT_MD} (spoken units={total_units}, zh={total_zh}, est={est_min:.2f} min)")
    return total_zh, total_units, slide_counts


# =============================================================================
# PRINT-READY STRICT MONOCHROME (#000000) WORD SCRIPT FOR STAGE / IPAD READING
# =============================================================================
def set_para_borders(p, top_sz=None, bottom_sz=None):
    pPr = p._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    for edge, sz in [("top", top_sz), ("bottom", bottom_sz)]:
        if sz:
            b = OxmlElement(f"w:{edge}")
            b.set(qn("w:val"), "single")
            b.set(qn("w:sz"), str(sz))
            b.set(qn("w:space"), "4")
            b.set(qn("w:color"), "000000")
            pBdr.append(b)
    pPr.append(pBdr)


def set_cell_borders_black(cell, top_sz=None, bottom_sz=None):
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = OxmlElement("w:tcBorders")
    for edge in ("top", "bottom", "left", "right"):
        b = OxmlElement(f"w:{edge}")
        sz = top_sz if edge == "top" else (bottom_sz if edge == "bottom" else None)
        if sz:
            b.set(qn("w:val"), "single")
            b.set(qn("w:sz"), str(sz))
            b.set(qn("w:space"), "0")
            b.set(qn("w:color"), "000000")
        else:
            b.set(qn("w:val"), "none")
        tcBorders.append(b)
    tcPr.append(tcBorders)


def set_run_font(run, zh_font="微软雅黑", en_font="Times New Roman", size_pt=12, bold=False, italic=False):
    run.font.name = en_font
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run.font.italic = italic
    run.font.color.rgb = RGBColor(0x00, 0x00, 0x00)
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    rFonts.set(qn("w:eastAsia"), zh_font)
    rFonts.set(qn("w:ascii"), en_font)
    rFonts.set(qn("w:hAnsi"), en_font)


def add_stage_paragraph(doc, text, size_pt=12.0, space_after=8, first_indent_cm=0.85):
    """Render spoken text comfortably at 12pt pure black with bold-italic [stage cues]."""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    pf = p.paragraph_format
    pf.line_spacing = 1.48
    pf.space_before = Pt(0)
    pf.space_after = Pt(space_after)
    pf.first_line_indent = Cm(first_indent_cm)

    parts = re.split(r"(\[[^\]]+\])", text)
    for part in parts:
        if not part:
            continue
        r = p.add_run(part)
        if part.startswith("[") and part.endswith("]"):
            set_run_font(r, zh_font="黑体", en_font="Arial", size_pt=10.5, bold=True, italic=True)
        else:
            set_run_font(r, zh_font="宋体", en_font="Times New Roman", size_pt=size_pt, bold=False, italic=False)
    return p


def add_page_number_field(paragraph):
    r1 = paragraph.add_run("— ")
    set_run_font(r1, zh_font="宋体", en_font="Times New Roman", size_pt=9.5)
    fldSimple = OxmlElement("w:fldSimple")
    fldSimple.set(qn("w:instr"), "PAGE")
    r_num = OxmlElement("w:r")
    rPr = OxmlElement("w:rPr")
    col = OxmlElement("w:color")
    col.set(qn("w:val"), "000000")
    sz = OxmlElement("w:sz")
    sz.set(qn("w:val"), "19")
    rPr.append(col)
    rPr.append(sz)
    r_num.append(rPr)
    t = OxmlElement("w:t")
    t.text = "1"
    r_num.append(t)
    fldSimple.append(r_num)
    paragraph._p.append(fldSimple)
    r2 = paragraph.add_run(" —")
    set_run_font(r2, zh_font="宋体", en_font="Times New Roman", size_pt=9.5)


def write_docx(total_zh, total_units, slide_counts):
    doc = Document()

    sec = doc.sections[0]
    sec.page_width = Cm(21.0)
    sec.page_height = Cm(29.7)
    sec.top_margin = Cm(2.2)
    sec.bottom_margin = Cm(2.2)
    sec.left_margin = Cm(2.4)
    sec.right_margin = Cm(2.4)
    sec.different_first_page_header_footer = False

    hdr = sec.header
    hp = hdr.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hr = hp.add_run("Findex 金融计量学 15 分钟展示逐字讲稿（100 题多 Harness 实证评测版 · 匹配 17 页 PPT）")
    set_run_font(hr, zh_font="宋体", en_font="Times New Roman", size_pt=9.0)
    set_para_borders(hp, bottom_sz=4)

    ftr = sec.footer
    fp = ftr.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_page_number_field(fp)

    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(12)
    normal.font.color.rgb = RGBColor(0x00, 0x00, 0x00)

    # ── Page 1 Masthead & 15-Min Pacing Cheat-Sheet ─────────────────────────
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_before = Pt(2)
    p_title.paragraph_format.space_after = Pt(6)
    rt = p_title.add_run("Findex 金融计量学 15 分钟展示逐字讲稿（100 题多 Harness 实证评测版）")
    set_run_font(rt, zh_font="黑体", en_font="Arial", size_pt=16.5, bold=True)

    p_sub = doc.add_paragraph()
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_sub.paragraph_format.space_before = Pt(0)
    p_sub.paragraph_format.space_after = Pt(10)
    rs = p_sub.add_run("中南财经政法大学《金融计量学》（授课教师：许泳昊）  |  组长：冷奕涵 · 组员：殷源博 汤子乐  |  匹配 17 页 PPT")
    set_run_font(rs, zh_font="宋体", en_font="Times New Roman", size_pt=9.2)
    set_para_borders(p_sub, bottom_sz=8)

    p_meta = doc.add_paragraph()
    p_meta.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_meta.paragraph_format.space_before = Pt(4)
    p_meta.paragraph_format.space_after = Pt(8)
    p_meta.paragraph_format.line_spacing = 1.35
    rm1 = p_meta.add_run("演讲提示：")
    set_run_font(rm1, zh_font="黑体", en_font="Arial", size_pt=10.5, bold=True)
    rm2 = p_meta.add_run(
        f"正文 17 页纯汉字共 {total_zh} 字（含英文与数字共 {total_units} 字词），按 225–235 字/分钟自然学术语速纯口播约 {total_zh/225.0:.1f} 分钟，"
        "配合页间自然停顿与翻页精确契合 15:00。文中加粗斜体方括号如 [停顿 1 秒] / [指向右图] / [翻页] 为舞台动作与眼神提示。"
    )
    set_run_font(rm2, zh_font="宋体", en_font="Times New Roman", size_pt=10.5)

    p_h0 = doc.add_paragraph()
    p_h0.paragraph_format.space_before = Pt(4)
    p_h0.paragraph_format.space_after = Pt(6)
    p_h0.paragraph_format.keep_with_next = True
    rh0 = p_h0.add_run("一、15 分钟节奏总控速查表（上台前 10 秒扫视核对）")
    set_run_font(rh0, zh_font="黑体", en_font="Arial", size_pt=12.5, bold=True)

    tbl = doc.add_table(rows=len(SLIDES) + 1, cols=5)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    col_widths_cm = [1.45, 7.65, 2.50, 1.30, 3.30]
    headers = ["页码", "幻灯片核心标题", "建议时段", "字数", "口播提醒"]

    for ci, htxt in enumerate(headers):
        cell = tbl.cell(0, ci)
        cell.width = Cm(col_widths_cm[ci])
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if ci in (0, 2, 3) else WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run(htxt)
        set_run_font(r, zh_font="黑体", en_font="Arial", size_pt=9.0, bold=True)
        set_cell_borders_black(cell, top_sz=12, bottom_sz=6)

    cues_short = [
        "100.00 vs 84.72 / 81.54 夺冠",
        "双层小型 Codex 解耦架构",
        "85+ 算子 + CSMAR/reghdfe/QML",
        "0脚本 vs B2 145脚本 (省85.8%)",
        "FinSandbox 隔离 + 31 源情报",
        "Petersen 3.79×, BHJ, HonestDiD",
        "Tobit 3ME, rdrobust, 极性相反",
        "<20ms 审计 + 192 条顶刊 SVO",
        "指 ①–⑥：模板/并行/插话",
        "指 ①–⑥：三线表/.do/.log 导出",
        "100题五阶六维 + 25/35/25/10/5",
        "Ch4/5/10/13 断层领先 +16~31分",
        "81.54/84.72/100 · 实证0/55满分",
        "Q040/Q050(52单元素)/Q080/Q089",
        "五组代码铁证(b[0]/修偏反号/SCM)",
        "106/106 测试 · 3.77MB 离线单文件",
        "三句收束 + 致谢许泳昊老师",
    ]
    for ri, (s, (_, _, tot), cue) in enumerate(zip(SLIDES, slide_counts, cues_short), start=1):
        row = tbl.rows[ri]
        trPr = row._tr.get_or_add_trPr()
        trPr.append(OxmlElement("w:cantSplit"))
        vals = [f"S{s['num']}", s["title"], s["time"], str(tot), cue]
        is_last = (ri == len(SLIDES))
        for ci, v in enumerate(vals):
            cell = row.cells[ci]
            cell.width = Cm(col_widths_cm[ci])
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if ci in (0, 2, 3) else WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(1.5)
            p.paragraph_format.space_after = Pt(1.5)
            r = p.add_run(v)
            set_run_font(r, zh_font="宋体", en_font="Times New Roman", size_pt=8.4, bold=(ci == 0))
            set_cell_borders_black(cell, bottom_sz=12 if is_last else None)

    tbl.rows[0]._tr.get_or_add_trPr().append(OxmlElement("w:tblHeader"))

    doc.add_page_break()

    # ── Main Verbatim Script (Slide 01 – Slide 17) ──────────────────────────
    p_sec2 = doc.add_paragraph()
    p_sec2.paragraph_format.space_before = Pt(0)
    p_sec2.paragraph_format.space_after = Pt(10)
    p_sec2.paragraph_format.keep_with_next = True
    rsec2 = p_sec2.add_run("二、逐页 15 分钟舞台逐字讲稿（Slide 01 – Slide 17）")
    set_run_font(rsec2, zh_font="黑体", en_font="Arial", size_pt=14, bold=True)

    for s, (_, _, tot) in zip(SLIDES, slide_counts):
        p_sh = doc.add_paragraph()
        p_sh.paragraph_format.space_before = Pt(12)
        p_sh.paragraph_format.space_after = Pt(3)
        p_sh.paragraph_format.keep_with_next = True
        set_para_borders(p_sh, top_sz=8, bottom_sz=4)
        r_sh = p_sh.add_run(f"[Slide {s['num']} · {s['title']} · {s['time']}]")
        set_run_font(r_sh, zh_font="黑体", en_font="Arial", size_pt=11.8, bold=True)

        p_cue = doc.add_paragraph()
        p_cue.paragraph_format.space_before = Pt(2)
        p_cue.paragraph_format.space_after = Pt(6)
        p_cue.paragraph_format.keep_with_next = True
        r_cue = p_cue.add_run(f"时长：{s['dur']}  ｜  口播约：{tot} 字  ｜  视觉焦点：{s['visual']}")
        set_run_font(r_cue, zh_font="宋体", en_font="Times New Roman", size_pt=9.5, italic=True)

        for idx, para_txt in enumerate(s["paragraphs"]):
            add_stage_paragraph(doc, para_txt, size_pt=12.0, space_after=7 if idx < len(s["paragraphs"]) - 1 else 10)

    # ── Bonus Section: 6 High-Frequency Defense Q&A Prep Cards ──────────────
    doc.add_page_break()
    p_sec3 = doc.add_paragraph()
    p_sec3.paragraph_format.space_before = Pt(0)
    p_sec3.paragraph_format.space_after = Pt(10)
    p_sec3.paragraph_format.keep_with_next = True
    set_para_borders(p_sec3, bottom_sz=8)
    rsec3 = p_sec3.add_run("三、高频答辩 Q&A 备答卡（6 题 · 每题约 30–35 秒口播）")
    set_run_font(rsec3, zh_font="黑体", en_font="Arial", size_pt=14, bold=True)

    for card in QA_CARDS:
        _, _, qtot = count_spoken_chars(card["a"])
        pq = doc.add_paragraph()
        pq.paragraph_format.space_before = Pt(10)
        pq.paragraph_format.space_after = Pt(3)
        pq.paragraph_format.keep_with_next = True
        rq = pq.add_run(card["q"])
        set_run_font(rq, zh_font="黑体", en_font="Arial", size_pt=11.5, bold=True)

        pk = doc.add_paragraph()
        pk.paragraph_format.space_before = Pt(0)
        pk.paragraph_format.space_after = Pt(4)
        pk.paragraph_format.keep_with_next = True
        rk1 = pk.add_run("破题要点：")
        set_run_font(rk1, zh_font="黑体", en_font="Arial", size_pt=10.0, bold=True)
        rk2 = pk.add_run(f"{card['key']}（约 {qtot} 字 · 约 {qtot/235*60:.0f} 秒）")
        set_run_font(rk2, zh_font="宋体", en_font="Times New Roman", size_pt=10.0, italic=True)

        add_stage_paragraph(doc, card["a"], size_pt=11.5, space_after=8, first_indent_cm=0.80)

    doc.save(OUT_DOCX)
    tmp_zip = OUT_DOCX + ".clean"
    with zipfile.ZipFile(OUT_DOCX, "r") as zin, zipfile.ZipFile(tmp_zip, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            if not item.filename.endswith("/"):
                zout.writestr(item, zin.read(item.filename))
    os.replace(tmp_zip, OUT_DOCX)
    print(f"Wrote monochrome DOCX script -> {OUT_DOCX} ({os.path.getsize(OUT_DOCX):,} bytes)")


def audit_deliverables():
    md_txt = open(OUT_MD, encoding="utf-8").read()
    leaks = []
    for pat in [r"\bv[2345]\.\d\b", r"\bWave\s*\d+", r"升级前", r"六代回归", r"\bRound\s*1\b", r"99\.29", r"74\.79", r"86\.47", r"待填", r"待实跑", r"PENDING", r"此处读出"]:
        hits = re.findall(pat, md_txt, re.I)
        if hits:
            leaks.append((pat, hits))
    non_black = []
    with zipfile.ZipFile(OUT_DOCX, "r") as z:
        for name in z.namelist():
            if name.startswith("word/") and name.endswith(".xml") and any(
                k in name for k in ("document", "header", "footer")
            ):
                xml = z.read(name).decode("utf-8", errors="ignore")
                for col in re.findall(r'w:color\s+w:val="([^"]+)"', xml):
                    if col.lower() not in ("000000", "auto"):
                        non_black.append((name, "color", col))
                for shd in re.findall(r'w:fill="([^"]+)"', xml):
                    if shd.lower() not in ("ffffff", "auto"):
                        non_black.append((name, "fill", shd))
    print(f"AUDIT: forbidden_leaks={leaks}, non_black_xml={non_black}")
    if leaks or non_black:
        raise SystemExit(1)


if __name__ == "__main__":
    zh, tot, counts = write_markdown()
    write_docx(zh, tot, counts)
    audit_deliverables()
