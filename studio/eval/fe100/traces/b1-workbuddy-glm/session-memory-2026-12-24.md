# 2026-12-24 工作日志

- FE100 闭卷考试（B1_answers.json，harness=WorkBuddy + GLM / GLM-5.4）：本会话开始时文件已有 Q001–Q020（上次会话留存，格式校验通过，未重算）；本会话完成 Q021–Q100 的实算与撰写，合并脚本按题号覆盖、排序后写回。
- 运行环境：系统 Python `py`（D:\python3.13.1）含 numpy/pandas/scipy/statsmodels/sklearn；WorkBuddy 托管 Python 无这些包。无 arch/linearmodels，2SLS、RE、GARCH 等均手写实现。
- 中间脚本与结果放在 %TEMP%\fe100（fe.py 工具函数、bNN.py 计算、aNN.py 撰写、merge.py 合并），不属于交付物。
- 教训：bash heredoc 里的反斜杠会被吞（LaTeX 出现 \b \f 控制字符），含 LaTeX 的脚本一律用 Write 工具落盘再运行；fmt() 的 kwargs 不要与展开的 dict 重名。
- 与题干描述不一致、已如实写进答案的几处：Q039 Hansen J 的 p=0.17（题干称 >0.20）；Q045 面板 A 的 Swamy–Arora 组间方差为负，RE 系数按组间均方口径报告；Q048 混合 OLS 系数 1.04（题干称 >1.10）；Q069 Cowan Z 为负但不显著。

- 02:19 全部 100 题完成并通过校验脚本：JSON 可解析、100 个 id 无重复无遗漏、541 个 expectedMetricKeys 全部为有限数值、理论题 ≥250 字、实证题 ≥300 字且含表格；Q001–Q020 中 Q012/Q014/Q015 的"同上"占位已替换。答卷正文平均约 1550 字/题，比 Q001–Q020（约 2500–3900 字）简略。
- 与题干不一致处（续）：Q069 Cowan Z 为负但不显著；Q078 安慰剂置换 p=0（保留的 12 个安慰剂均未超过处理地区）；Q080 带宽用 1.84·S·N^(-1/5) 经验法则，偏差修正用同带宽局部二次近似，非 rdrobust 原算法；Q088 BIC 用 statsmodels 口径；Q065 Shanken 修正用 (1+θ²)·V_FM 的常用形式；Q037 AR 置信集为整个实数轴。
- 仍在内存中的教训：合并脚本 merge.py 只保留 expectedMetricKeys 中的键；fmt() 展开字典前先把额外键改名。
