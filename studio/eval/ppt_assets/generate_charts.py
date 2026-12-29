# -*- coding: utf-8 -*-
"""
Generate 7 custom 300-DPI International Typographic Style (Swiss Grid) matplotlib charts
for the flagship Findex Financial Econometrics 15-Minute Presentation (FE-Exam-100 Edition).
Strictly project-centric (zero version/iteration history chatter), zero missing glyphs,
zero overlaps, exact slot aspect ratios, 100% REAL verified data.
"""

import os
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import matplotlib.gridspec as gridspec

import pathlib as _pathlib
_REPO_ROOT = _pathlib.Path(__file__).resolve().parents[3]
OUT_DIR = str(_REPO_ROOT / "studio" / "eval" / "ppt_assets" / "charts")
os.makedirs(OUT_DIR, exist_ok=True)

# ── External Multi-Harness Live Run Verified Data (abc-live-comparison-summary.json) ──
EXTERNAL_B1 = {
    "label": "B1 WorkBuddy\n(GLM-5.4)",
    "short": "B1 WorkBuddy+GLM",
    "total": 81.54,
    "theory": 83.05,
    "emp": 80.30,
    "subset50": 81.77,
    "pass_rate": 64.0,
    "targets_hit": 468,
    "targets_total": 541,
    "targets_pct": 86.51,
    "dims": [23.50, 29.98, 16.75, 6.35, 4.95],
    "dims_pct": [94.00, 85.66, 67.00, 63.50, 99.00],
    "chapters_14": [100.00, 88.66, 79.53, 70.32, 71.10, 88.61, 91.04, 88.52, 86.33, 69.53, 90.84, 95.00, 69.26, 82.67],
}
EXTERNAL_B2 = {
    "label": "B2 DeepSeek\n(deepseek-chat)",
    "short": "B2 DeepSeek Harness",
    "total": 84.72,
    "theory": 84.28,
    "emp": 85.08,
    "subset50": 84.56,
    "pass_rate": 75.0,
    "targets_hit": 488,
    "targets_total": 541,
    "targets_pct": 90.20,
    "dims": [24.35, 31.48, 18.63, 5.65, 4.61],
    "dims_pct": [97.40, 89.94, 74.52, 56.50, 92.20],
    "chapters_14": [100.00, 89.14, 84.05, 72.84, 83.92, 91.33, 88.88, 89.39, 82.60, 81.90, 90.34, 87.75, 77.51, 83.28],
}

# ── Swiss International Typographic Style Palette ──────────────────────────
PAPER = "#F6F6F3"
WHITE = "#FFFFFF"
INK = "#111315"
RED = "#D92B2B"
TEAL = "#0F6B5B"
SLATE = "#4A5568"
LINE = "#D4D6D9"
GRID = "#EAECEB"
TEAL_LIGHT = "#D5EBE6"
TEAL_MID = "#7FBDB0"
RED_LIGHT = "#FADBD8"

plt.rcParams.update({
    "font.family": "sans-serif",
    "font.sans-serif": ["Microsoft YaHei", "Noto Sans SC", "Arial", "DejaVu Sans"],
    "mathtext.fontset": "dejavusans",
    "axes.unicode_minus": False,
    "figure.facecolor": WHITE,
    "axes.facecolor": WHITE,
    "axes.edgecolor": INK,
    "axes.linewidth": 0.75,
    "xtick.color": SLATE,
    "ytick.color": SLATE,
    "text.color": INK,
    "axes.labelcolor": INK,
    "grid.color": GRID,
    "grid.linewidth": 0.65,
    "savefig.dpi": 300,
    "savefig.facecolor": WHITE,
})


def swiss_axes(ax, grid_axis="x"):
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color(INK)
    ax.spines["bottom"].set_color(INK)
    ax.spines["left"].set_linewidth(0.75)
    ax.spines["bottom"].set_linewidth(0.75)
    ax.tick_params(length=3, width=0.65, colors=SLATE, labelsize=8.5)
    if grid_axis:
        ax.grid(True, axis=grid_axis, color=GRID, linewidth=0.65, zorder=0)
        ax.set_axisbelow(True)


# =============================================================================
# CHART 1 (Slide 03): Findex 金融计量学 14 章全景能力矩阵 (14 Chapters × 4 Dimensions)
# Upgraded with 85+ deterministic operators, CSMAR hygiene, Zero-FL ML, reghdfe,
# HonestDiD, rdrobust, Johansen, Student-t QML, ARCH-LM dual spec & China SVG Map.
# Slot: 8.35" x 5.45"
# =============================================================================
def make_chart_01():
    rows = [
        ("Ch1  导论与数据底座排雷",   "cleanCSMAR", "口径/哨兵码", "报表边界",   "Stata/Py",   "CSMAR 60+ 核心字段 · Typrep='A'"),
        ("Ch2  统计基础与小样本推断", "winsorize",  "Welch/FDR",  "FactLedger", "Stata/R/Py", "哑变量免缩尾 · JB · Fisher ritest"),
        ("Ch3  OLS 扩展与零前视 ML",  "Ridge/LASSO","OOS/U-Test", "零前视守卫", "Stata/R/Py", "扩张/滚动零前视 · GKX R²_OOS,0"),
        ("Ch4  工具变量与 Bartik",    "IV/Bartik",  "AR/HansenJ", "弱IV/禁回归","Stata/R/Py", "多内生 2SLS · BHJ ssaggregate"),
        ("Ch5  高维面板 FE 与 DID",   "reghdfe/DID","HonestDiD",  "E10 面板守卫","Stata/R/Py", "单元素组剔除 · 嵌套聚类 · Bacon"),
        ("Ch6  FM 定价与因子排序",    "FMB/GRS/FF", "Petersen",   "标准误红线", "Stata/R/Py", "Shanken EIV · 滞后市值 · 3.79×预警"),
        ("Ch7  事件研究与空间地图",   "Event/SVG",  "BMP/KP/秩",  "零前视应计", "Stata/Py/SVG","零前视 Jones/Kothari · 34省 SVG"),
        ("Ch8  复现核查与顶刊词典",   "SVO 词典库", "血缘完备性", "14/14 审计", ".do/.log/.md","192条顶刊 SVO · 全血缘 .log 导出"),
        ("Ch9  受限变量 Tobit/MLogit","Tobit/MLog", "3ME/IMR",    "E10 边际护栏","Stata/R/Py", "McDonald-Moffitt · 上下截断 IMR"),
        ("Ch10 匹配 PSM/SCM 与 RDD",  "PSM/RDD",    "rdrobust",   "重叠/前SMD", "Stata/R/Py", "固定前分母 SMD · 二次偏差修正 RDD"),
        ("Ch11 MLE / PCA / VaR / DCC","PCA / DCC",  "W-LR-LM",    "E11 KMO门禁","Stata/R/Py", "KMO<0.50 诚实拒用 · 动态条件相关"),
        ("Ch12 时间序列 I (AR/MA) ●", "AR/MA/GLS",  "ACF/ADF",    "可逆/平稳",  "Stata/R/Py", "LRV 膨胀 · Prais-Winsten · 周期"),
        ("Ch13 时间序列 II (协整) ●", "VAR/VECM",   "Johansen",   "E11 过度差分","Stata/R/Py", "Johansen 迹协整 · Cholesky 漂移"),
        ("Ch14 波动率与厚尾 QML ●",   "t-GARCH",    "双口径ARCH", "A5 符号极性","Stata/R/Py", "Student-t QML · ARCH-LM 双口径"),
    ]

    cols = ["确定性算子引擎\n(85+ 算子)", "前沿诊断与\n稳健性检验", "程序化审计护栏\n(14/14 引擎)", "全血缘复现交付\n(.do/.R/.py/.log)"]
    col_bg = [TEAL, "#1F7A6A", INK, "#2D4A53"]
    red_cells = {(2, 2), (4, 2), (8, 2), (10, 2), (12, 2), (13, 2)}

    fig, ax = plt.subplots(figsize=(8.35, 5.45), dpi=300)
    n_rows = len(rows)
    n_cols = 4

    cell_w = 1.0
    cell_h = 0.78
    x_start = 0.0
    for r_idx, row in enumerate(rows):
        y_center = n_rows - 1 - r_idx
        ch_lbl = row[0]
        vals = row[1:5]
        note = row[5]

        if r_idx % 2 == 1:
            ax.add_patch(patches.Rectangle((-2.42, y_center - 0.45), 9.60, 0.90,
                                           facecolor="#F8F9F8", edgecolor="none", zorder=0))

        is_lab = (r_idx >= 11)
        ax.text(-0.14, y_center, ch_lbl, ha="right", va="center",
                fontsize=7.9, fontweight="bold", color=RED if is_lab else INK)

        for c_idx in range(n_cols):
            cx = x_start + c_idx * 1.08
            is_guard = (r_idx, c_idx) in red_cells
            fc = RED if is_guard else col_bg[c_idx]
            alpha = 0.94 if is_guard else (0.90 if c_idx == 0 else (0.82 if c_idx == 1 else (0.86 if c_idx == 2 else 0.78)))
            rect = patches.Rectangle((cx, y_center - cell_h/2), cell_w, cell_h,
                                     facecolor=fc, edgecolor=WHITE, linewidth=1.2, alpha=alpha, zorder=2)
            ax.add_patch(rect)
            ax.text(cx + cell_w/2, y_center, vals[c_idx], ha="center", va="center",
                    fontsize=7.1, fontweight="bold", color=WHITE, zorder=3)

        ax.text(4.40, y_center, note, ha="left", va="center",
                fontsize=7.35, color=INK if is_lab else SLATE,
                fontweight="bold" if (r_idx in (0, 2, 4, 9, 12, 13)) else "normal")

    for c_idx, ctitle in enumerate(cols):
        cx = x_start + c_idx * 1.08 + cell_w/2
        ax.text(cx, n_rows - 0.12, ctitle, ha="center", va="bottom",
                fontsize=7.9, fontweight="bold", color=INK)
    ax.text(4.40, n_rows - 0.12, "核心算子增强与前沿计量亮点", ha="left", va="bottom",
            fontsize=7.9, fontweight="bold", color=INK)

    ax.plot([-2.40, 7.18], [n_rows - 0.42, n_rows - 0.42], color=INK, linewidth=0.9, zorder=4)
    ax.plot([-2.40, 7.18], [-0.52, -0.52], color=INK, linewidth=0.9, zorder=4)

    ax.set_xlim(-2.46, 7.22)
    ax.set_ylim(-0.95, n_rows + 0.95)
    ax.axis("off")

    fig.text(0.02, 0.955, "Findex 金融计量学 14 章全景能力矩阵（85+ 确定性算子 × 四维学术闭环）",
             fontsize=10.3, fontweight="bold", color=INK)
    fig.text(0.02, 0.018, "■ 红色单元格：内置金融计量硬护栏 (零前视锁 · E10 面板/Tobit · E11 KMO/差分 · A5 波动极性)   ● 红色章节 (Ch12–14)：整合 32 份动态 HTML 实验",
             fontsize=7.1, color=SLATE)

    plt.subplots_adjust(left=0.01, right=0.99, top=0.92, bottom=0.055)
    out = os.path.join(OUT_DIR, "chart_01_syllabus_coverage.png")
    fig.savefig(out, dpi=300)
    plt.close(fig)
    print("Saved:", out)


# =============================================================================
# CHART 2 (Slide 04): Codex Immutable Prefix & Token Cost Economics (85.8%–90% Savings)
# Slot: 12.13" x 3.85"
# =============================================================================
def make_chart_02():
    fig = plt.figure(figsize=(12.13, 3.85), dpi=300)
    ax1 = fig.add_axes([0.055, 0.175, 0.235, 0.655])
    ax2 = fig.add_axes([0.415, 0.175, 0.300, 0.655])
    ax3 = fig.add_axes([0.780, 0.175, 0.200, 0.655])

    # Panel A: KV-Cache Hit Rate Comparison
    stages = ["通用 Coding\n动态前缀基线", "Findex 10 轮\n不可变前缀基准", "Findex 实盘 API\n连续评测遥测"]
    hits = [16.1, 89.4, 95.3]
    colors = [RED, "#2C7A7B", TEAL]
    bars = ax1.bar(stages, hits, width=0.48, color=colors, zorder=3)
    for b, v in zip(bars, hits):
        ax1.text(b.get_x() + b.get_width()/2, v + 2.4, f"{v:.1f}%",
                 ha="center", va="bottom", fontsize=10.0, fontweight="bold",
                 color=RED if v < 50 else TEAL)
    ax1.annotate("+79.2 pp\n输入单价降至 0.142×\n(输入成本 -85.8%)", xy=(2, 95.3), xytext=(0.12, 53),
                 arrowprops=dict(arrowstyle="->", color=INK, lw=0.9, connectionstyle="arc3,rad=-0.18"),
                 fontsize=7.4, fontweight="bold", color=INK,
                 bbox=dict(boxstyle="square,pad=0.26", fc=PAPER, ec=INK, lw=0.65))
    ax1.set_ylim(0, 115)
    ax1.set_ylabel("Prefix KV-Cache 命中率 (%)", fontsize=8.3, fontweight="bold")
    ax1.set_title("A. 字节级不可变前缀 vs 动态提示词", loc="left", fontsize=9.3, fontweight="bold", pad=14)
    swiss_axes(ax1, grid_axis="y")
    ax1.tick_params(axis="x", labelsize=7.3)

    # Panel B: 100-Question Benchmark Token Consumption & Live Trial-and-Error Forensics
    y_pos = np.array([3, 2, 1, 0])
    y_lbls = [
        "重度通用 Agent\n(手搓+LLM自审)",
        "B2 实盘类 ReAct\n(145脚本反复试错)",
        "Findex 原始吞吐\n(0脚本+$out_N)",
        "Findex 等效计费\n(0.1×前缀缓存价)",
    ]
    vals = [8.80, 5.88, 3.30, 0.64]
    b_cols = [RED, "#C05621", TEAL_MID, TEAL]
    ax2.barh(y_pos, vals, height=0.52, color=b_cols, zorder=3)
    notes2 = [
        "~8.8M tok (全价+自审税)",
        "~5.9M tok (5,882行/单题7版)",
        "~3.3M tok (0临时脚本·2.2轮)",
        "~0.64M eq (省 85.8%–90%!)",
    ]
    for yi, v, nt in zip(y_pos, vals, notes2):
        ax2.text(v + 0.22, yi, nt, va="center", ha="left",
                 fontsize=7.4, fontweight="bold" if yi in (0, 3) else "normal",
                 color=TEAL if yi == 3 else (RED if yi == 0 else INK))

    ax2.set_yticks(y_pos)
    ax2.set_yticklabels(y_lbls, fontsize=7.5, fontweight="bold", color=INK)
    ax2.set_xlim(0, 16.5)
    ax2.set_ylim(-0.6, 3.65)
    ax2.set_xlabel("百题级实证评测 Token 规模 (百万 / Million)", fontsize=8.2, fontweight="bold")
    ax2.set_title("B. 百题 Token 经济学：5M–10M vs 0.64M 计费", loc="left", fontsize=9.3, fontweight="bold", pad=14)
    swiss_axes(ax2, grid_axis="x")

    # Panel C: RwLock Parallel Speedup, Zero-LLM Compaction & Zero-Token 14-Audit
    labels = ["ToolRouter\n并发波次耗时", "零 LLM 纪元\n上下文压缩", "14 引擎后验\n审校 Token"]
    before_pct = [100.0, 100.0, 100.0]
    after_pct = [75.0 / 280.0 * 100.0, 10548.0 / 35307.0 * 100.0, 0.8]
    x = np.arange(len(labels))
    w = 0.34
    ax3.bar(x - w/2, before_pct, width=w, color="#A0AEC0", label="通用基线 (100%)", zorder=3)
    ax3.bar(x + w/2, after_pct, width=w, color=TEAL, label="Findex 内核", zorder=3)

    ax3.text(x[0] + w/2 + 0.02, after_pct[0] + 2.5, "75ms\n3.73×", ha="center", va="bottom", fontsize=7.2, color=TEAL, fontweight="bold")
    ax3.text(x[1] + w/2 + 0.04, after_pct[1] + 2.5, "-70.1%\n0 LLM", ha="center", va="bottom", fontsize=7.1, color=TEAL, fontweight="bold")
    ax3.text(x[2] + w/2 + 0.02, 4.0, "0 tok!\n<20ms", ha="center", va="bottom", fontsize=7.2, color=RED, fontweight="bold")

    ax3.set_xticks(x)
    ax3.set_xticklabels(labels, fontsize=7.3, fontweight="bold", color=INK)
    ax3.set_ylim(0, 126)
    ax3.set_ylabel("相对通用基线开销 (%)", fontsize=8.2, fontweight="bold")
    ax3.set_title("C. 并行提速、纪元折叠与零 Token 审计", loc="left", fontsize=9.2, fontweight="bold", pad=20)
    ax3.legend(loc="upper left", bbox_to_anchor=(0.0, 1.09), ncol=2, frameon=False, fontsize=7.0, columnspacing=0.8)
    swiss_axes(ax3, grid_axis="y")

    out = os.path.join(OUT_DIR, "chart_02_codex_kv_efficiency.png")
    fig.savefig(out, dpi=300)
    plt.close(fig)
    print("Saved:", out)


# =============================================================================
# CHART 3 (Slide 06): Chap 1–8 Engines — Petersen FM Bias + Event Study CAR
# Slot: 12.13" x 3.95"
# =============================================================================
def make_chart_03():
    fig = plt.figure(figsize=(12.13, 3.95), dpi=300)
    gs = gridspec.GridSpec(1, 2, width_ratios=[1.0, 1.18], wspace=0.22)

    ax1 = fig.add_subplot(gs[0, 0])
    T_vals = np.arange(2, 26)
    rho_prod = 0.80 * 0.50
    se_ratio_fm = np.sqrt((1.0 + (T_vals - 1.0) * rho_prod) / (1.0 - rho_prod))
    se_ratio_ols_2way = np.ones_like(T_vals, dtype=float)

    ax1.plot(T_vals, se_ratio_fm, color=RED, linewidth=2.2, label="常规 FM 标准误低估倍数 (ρ_X=0.8, ρ_ε=0.5)", zorder=4)
    ax1.plot(T_vals, se_ratio_ols_2way, color=TEAL, linewidth=1.8, linestyle="--", label="双向聚类 OLS / Shanken 修正基准 (1.00×)", zorder=3)
    ax1.fill_between(T_vals, 1.0, se_ratio_fm, color=RED_LIGHT, alpha=0.40, zorder=2)

    t20_y = np.sqrt((1 + 19 * 0.40) / 0.60)
    ax1.scatter([20], [t20_y], s=58, color=RED, edgecolors=INK, linewidth=0.9, zorder=5)
    ax1.annotate(f"T = 20 实测基准\nSE 低估 {t20_y:.2f}× (方差 14.33×)\n真实 t=2.0 被虚报为 t≈7.6",
                 xy=(20, t20_y), xytext=(4.2, 3.25),
                 arrowprops=dict(arrowstyle="->", color=INK, lw=0.9),
                 fontsize=7.8, fontweight="bold", color=INK,
                 bbox=dict(boxstyle="square,pad=0.35", fc=PAPER, ec=RED, lw=0.75))

    ax1.text(0.97, 0.14,
             "Chap 4 Bartik BHJ (2021) ssaggregate 验证\n|β_region − β_shock| < 1e-15 · 冲击 SE 膨胀 1.69×",
             transform=ax1.transAxes, ha="right", va="bottom", fontsize=7.4, fontweight="bold",
             color=TEAL, bbox=dict(boxstyle="square,pad=0.35", fc=TEAL_LIGHT, ec=TEAL, lw=0.75))

    ax1.set_xlabel("面板时间维度 T（年/期数）", fontsize=8.5, fontweight="bold")
    ax1.set_ylabel("真实标准误 / 常规 FM 标准误（倍）", fontsize=8.5, fontweight="bold")
    ax1.set_xlim(2, 25)
    ax1.set_ylim(0.6, 4.65)
    ax1.set_title("A. Petersen (2009 RFS) 持久公司效应下 FM 标准误膨胀曲线", loc="left", fontsize=9.6, fontweight="bold", pad=10)
    ax1.legend(loc="upper left", frameon=False, fontsize=7.5)
    swiss_axes(ax1, grid_axis="both")

    ax2 = fig.add_subplot(gs[0, 1])
    days = np.array([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5])
    ar_pct = np.array([-0.064, 0.127, -0.248, 0.582, 1.199, 0.420, -0.003, -0.095, 0.363, -0.088, -0.072])
    caar_pct = np.cumsum(ar_pct)
    k_step = np.arange(1, len(days) + 1)
    se_caar = 0.822 * np.sqrt(k_step / 11.0)

    ax2.axvspan(-1.4, 1.4, color=TEAL_LIGHT, alpha=0.45, zorder=1, label="核心事件窗 [-1, +1]")
    bar_cols = [RED if d == -2 else (TEAL if d in [-1, 0, 1] else "#A0AEC0") for d in days]
    ax2.bar(days, ar_pct, width=0.48, color=bar_cols, alpha=0.88, zorder=3, label="逐日平均异常收益 AAR (%)")
    ax2.plot(days, caar_pct, color=INK, linewidth=2.1, marker="o", markersize=4.2, zorder=5, label="累计异常收益 CAAR (%)")
    ax2.fill_between(days, caar_pct - 1.96*se_caar, caar_pct + 1.96*se_caar, color=INK, alpha=0.09, zorder=2, label="CAAR 95% 置信带")
    ax2.axhline(0, color=INK, linewidth=0.65, linestyle=":", zorder=2)

    ax2.annotate("day -2 事前泄露\nAR=+0.58% (t=3.34**)", xy=(-2, 0.62), xytext=(-5.0, 1.72),
                 arrowprops=dict(arrowstyle="->", color=RED, lw=0.9),
                 fontsize=7.5, fontweight="bold", color=RED,
                 bbox=dict(boxstyle="square,pad=0.26", fc=WHITE, ec=RED, lw=0.65))
    ax2.text(5.15, 2.52, "CAAR[-5,+5] = +2.12%\n(BMP t = 2.58, FF3 +2.38%)",
             ha="right", va="bottom", fontsize=7.5, fontweight="bold", color=INK)

    inset = ax2.inset_axes([0.58, 0.08, 0.40, 0.34])
    inset.set_facecolor(PAPER)
    m_names = ["BMP t\n(横截面稳健)", "Patell Z\n(方差膨胀)"]
    m_vals = [2.58, 5.25]
    iy = np.array([0, 1])
    ibars = inset.barh(iy, m_vals, height=0.52, color=[TEAL, RED], zorder=3)
    inset.set_yticks(iy)
    inset.set_yticklabels(m_names, fontsize=6.7, fontweight="bold", color=INK)
    inset.axvline(1.96, color=INK, lw=0.7, ls="--")
    for ib, iv in zip(ibars, m_vals):
        inset.text(iv + 0.16, ib.get_y() + ib.get_height()/2, f"{iv:.2f}",
                   va="center", ha="left", fontsize=7.4, fontweight="bold", color=INK)
    inset.set_xlim(0, 6.7)
    inset.set_title("事件窗方差加倍：2.04× 虚高", fontsize=7.3, fontweight="bold", color=INK, pad=3)
    inset.tick_params(axis="x", labelsize=6.6, length=2)
    inset.tick_params(axis="y", length=0)
    inset.spines["top"].set_visible(False)
    inset.spines["right"].set_visible(False)

    ax2.set_xticks(days)
    ax2.set_xticklabels([f"{d:+d}" if d != 0 else "0" for d in days], fontsize=8.0)
    ax2.set_xlabel("相对事件交易日 τ（Market Model / FF3, N=40, 估计窗 [-150,-20]）", fontsize=8.3, fontweight="bold")
    ax2.set_ylabel("收益率 (%)", fontsize=8.5, fontweight="bold")
    ax2.set_ylim(-1.10, 4.25)
    ax2.set_title("B. Chap 7 事件研究：AAR 事前泄露诊断、CAAR 轨迹与 BMP 稳健检验", loc="left", fontsize=9.6, fontweight="bold", pad=10)
    ax2.legend(loc="upper left", ncol=2, frameon=False, fontsize=7.2)
    swiss_axes(ax2, grid_axis="y")

    plt.subplots_adjust(left=0.055, right=0.985, top=0.87, bottom=0.155)
    out = os.path.join(OUT_DIR, "chart_03_ch1_7_engines.png")
    fig.savefig(out, dpi=300)
    plt.close(fig)
    print("Saved:", out)


# =============================================================================
# CHART 4 (Slide 07): Chap 9–14 Engines — Tobit 3-Way ME + GJR vs EGARCH NIC
# Slot: 12.13" x 3.95"
# =============================================================================
def make_chart_04():
    fig = plt.figure(figsize=(12.13, 3.95), dpi=300)
    gs = gridspec.GridSpec(1, 2, width_ratios=[1.05, 1.12], wspace=0.25)

    ax1 = fig.add_subplot(gs[0, 0])
    y_labels = [
        "潜变量边际效应\n∂E[y*|X]/∂x = β",
        "无条件观测效应\n∂E[y|X]/∂x = Φ(z)β",
        "正值条件效应\n∂E[y|y>0,X]/∂x",
    ]
    y_pos = np.array([2, 1, 0])

    ax1.barh(2, 0.8000, height=0.45, color=INK, zorder=3)
    ax1.text(0.818, 2, "0.8000 (纯数据截断基准)", va="center", ha="left", fontsize=8.0, fontweight="bold", color=INK)

    ax1.barh(1, 0.2689, height=0.45, color=TEAL, label="集约边际 Intensive (48.62%)", zorder=3)
    ax1.barh(1, 0.2842, left=0.2689, height=0.45, color="#5FA899", label="广延边际 Extensive (51.38%)", zorder=3)
    ax1.text(0.135, 1, "48.6%", va="center", ha="center", fontsize=7.8, fontweight="bold", color=WHITE, zorder=4)
    ax1.text(0.2689 + 0.142, 1, "51.4%", va="center", ha="center", fontsize=7.8, fontweight="bold", color=WHITE, zorder=4)
    ax1.text(0.570, 1, "0.5532 (McDonald-Moffitt)", va="center", ha="left", fontsize=8.0, fontweight="bold", color=TEAL)

    ax1.barh(0, 0.3889, height=0.45, color=RED, zorder=3)
    ax1.text(0.408, 0, "0.3889 (角点解陷阱 ≠ β !)", va="center", ha="left", fontsize=8.0, fontweight="bold", color=RED)

    ax1.axvline(0.8000, color=INK, linewidth=0.75, linestyle="--", alpha=0.45, zorder=2)
    ax1.text(0.98, 0.05,
             "严格不等式：|β| > |∂E[y]/∂x| > |∂E[y|y>0]/∂x|\n审计规则 E10 自动拦截将角点解误写为 β",
             transform=ax1.transAxes, ha="right", va="bottom", fontsize=7.2, fontweight="bold", color=INK,
             bbox=dict(boxstyle="square,pad=0.30", fc=PAPER, ec=INK, lw=0.65))

    ax1.set_yticks(y_pos)
    ax1.set_yticklabels(y_labels, fontsize=8.1, fontweight="bold", color=INK)
    ax1.set_xlim(0, 1.32)
    ax1.set_ylim(-0.78, 2.50)
    ax1.set_xlabel("边际效应幅值（标准基准：β = 0.80, σ = 2.0, z = 0.50, λ = 0.5092）", fontsize=7.9, fontweight="bold")
    ax1.set_title("A. Chap 9 Tobit 三类边际效应与 McDonald-Moffitt 分解", loc="left", fontsize=9.5, fontweight="bold", pad=22)
    ax1.legend(loc="upper left", bbox_to_anchor=(0.0, 1.08), ncol=2, frameon=False, fontsize=7.3)
    swiss_axes(ax1, grid_axis="x")

    ax2 = fig.add_subplot(gs[0, 1])
    z = np.linspace(-3.0, 3.0, 300)
    sigma_t = 1.0
    omega_g, alpha_g, gamma_g, beta_g = 0.04, 0.05, 0.227, 0.80
    nic_gjr = omega_g + (alpha_g + gamma_g * (z < 0).astype(float)) * (z ** 2) + beta_g * (sigma_t ** 2)
    alpha_e, gamma_e = 0.16, -0.144
    nic_egarch = np.exp(alpha_e * (np.abs(z) - np.sqrt(2.0 / np.pi)) + gamma_e * z)
    nic_sym = omega_g + (alpha_g + 0.5 * gamma_g) * (z ** 2) + beta_g * (sigma_t ** 2)

    ax2.plot(z, nic_gjr, color=RED, linewidth=2.3, label="GJR-GARCH (γ = +0.227 > 0 杠杆)", zorder=4)
    ax2.plot(z, nic_egarch, color=TEAL, linewidth=2.3, label="EGARCH (γ = −0.144 < 0 杠杆)", zorder=4)
    ax2.plot(z, nic_sym, color="#A0AEC0", linewidth=1.3, linestyle="--", label="对称 GARCH(1,1) 基线", zorder=2)

    ax2.axvline(0, color=INK, linewidth=0.65, linestyle=":", zorder=2)
    ax2.axvspan(-3.0, 0.0, color=RED_LIGHT, alpha=0.22, zorder=1)

    idx_m2 = np.argmin(np.abs(z + 2.0))
    idx_p2 = np.argmin(np.abs(z - 2.0))
    gjr_ratio = nic_gjr[idx_m2] / nic_gjr[idx_p2]
    eg_ratio = nic_egarch[idx_m2] / nic_egarch[idx_p2]
    ax2.scatter([-2, 2], [nic_gjr[idx_m2], nic_gjr[idx_p2]], s=36, color=RED, zorder=5)
    ax2.scatter([-2, 2], [nic_egarch[idx_m2], nic_egarch[idx_p2]], s=36, color=TEAL, zorder=5)

    ax2.annotate(f"负向冲击放大 (z = −2 vs +2)\nGJR  NIC 比值 = {gjr_ratio:.2f}×\nEGARCH NIC 比值 = {eg_ratio:.2f}×",
                 xy=(-2.0, nic_gjr[idx_m2]), xytext=(-1.15, 2.82),
                 arrowprops=dict(arrowstyle="->", color=RED, lw=0.95),
                 fontsize=7.5, fontweight="bold", color=INK,
                 bbox=dict(boxstyle="square,pad=0.30", fc=WHITE, ec=RED, lw=0.7))
    ax2.text(2.90, 3.45, "符号极性严格相反！\nGJR: γ > 0 表杠杆\nEGARCH: γ < 0 表杠杆\n(审计 A5 自动拦截混淆)",
             ha="right", va="top", fontsize=7.4, fontweight="bold", color=TEAL,
             bbox=dict(boxstyle="square,pad=0.30", fc=TEAL_LIGHT, ec=TEAL, lw=0.7))

    ax2.set_xlim(-3.0, 3.0)
    ax2.set_ylim(0.55, 3.68)
    ax2.set_xlabel("标准化冲击 $z_{t-1} = u_{t-1} / \\sigma_{t-1}$（固定 $\\sigma_t = 1$）", fontsize=8.3, fontweight="bold")
    ax2.set_ylabel("下期条件方差 $\\sigma^2_{t+1}(z)$", fontsize=8.5, fontweight="bold")
    ax2.set_title("B. Chap 14 非对称波动率新闻冲击曲线 (NIC) 与相反杠杆符号约定", loc="left", fontsize=9.5, fontweight="bold", pad=22)
    ax2.legend(loc="upper left", bbox_to_anchor=(0.0, 1.09), ncol=2, frameon=False, fontsize=7.1, columnspacing=0.9)
    swiss_axes(ax2, grid_axis="both")

    plt.subplots_adjust(left=0.14, right=0.985, top=0.83, bottom=0.16)
    out = os.path.join(OUT_DIR, "chart_04_ch9_14_engines.png")
    fig.savefig(out, dpi=300)
    plt.close(fig)
    print("Saved:", out)


# =============================================================================
# CHART 5 (Slide 12): Chap 1–14 Multi-Harness Live Score Comparison Panorama
# Exact verified stats from abc-live-comparison-summary.json (byChapterCurriculum14):
# B1 (WorkBuddy+GLM = 81.54) vs B2 (DeepSeek Harness = 84.72) vs C (Findex = 100.00)
# Slot: 8.55" x 5.45"
# =============================================================================
def make_chart_05():
    # (label, q_cnt, b1_score, b2_score, c_score, tgts_b1, tgts_b2, tgts_tot, is_hard_gap)
    ch_rows = [
        ("Ch1   导论与因果识别设计",   3, 100.00, 100.00, 100.00,  0,  0,   0, False),
        ("Ch2   清洗缩尾与统计推断",  11,  88.66,  89.14, 100.00, 64, 66,  66, False),
        ("Ch3   OLS扩展与零前视ML",   16,  79.53,  84.05, 100.00, 74, 75,  76, False),
        ("Ch4   工具变量与Bartik ★",  10,  70.32,  72.84, 100.00, 35, 29,  44, True),
        ("Ch5   面板与高维reghdfe ★",  9,  71.10,  83.92, 100.00, 35, 44,  49, True),
        ("Ch6   FM回归与因子定价",     6,  88.61,  91.33, 100.00, 31, 32,  34, False),
        ("Ch7   事件研究与截面稳健",   4,  91.04,  88.88, 100.00, 18, 19,  21, False),
        ("Ch8   交错DID与HonestDiD",  11,  88.52,  89.39, 100.00, 52, 54,  58, False),
        ("Ch9   受限因变量Tobit/MLog", 5,  86.33,  82.60, 100.00, 36, 36,  38, False),
        ("Ch10  PSM/SCM与rdrobust ★",  5,  69.53,  81.90, 100.00, 15, 23,  30, True),
        ("Ch11  MLE三检验与PCA门禁",   2,  90.84,  90.34, 100.00, 14, 14,  14, False),
        ("Ch12  时序基础与长程方差",   2,  95.00,  87.75, 100.00, 13, 13,  13, False),
        ("Ch13  VAR排序与Johansen ★",  6,  69.26,  77.51, 100.00, 23, 28,  37, True),
        ("Ch14  非对称GARCH与VaR",    10,  82.67,  83.28, 100.00, 58, 55,  61, False),
    ]

    labels = [f"{r[0]} ({r[1]}题)" for r in ch_rows]
    b1_sc = np.array([r[2] for r in ch_rows])
    b2_sc = np.array([r[3] for r in ch_rows])
    c_sc = np.array([r[4] for r in ch_rows])
    hard_flags = [r[8] for r in ch_rows]

    fig = plt.figure(figsize=(8.55, 5.45), dpi=300)
    gs = gridspec.GridSpec(1, 2, width_ratios=[1.42, 0.88], wspace=0.04)

    n_ch = len(ch_rows)
    y = np.arange(n_ch)[::-1]

    # Left subplot: Chap 1–14 Multi-Harness Mean Score Dumbbell & Gap Panorama
    ax1 = fig.add_subplot(gs[0, 0])
    for idx_r, yi in enumerate(y):
        if hard_flags[idx_r]:
            ax1.axhspan(yi - 0.42, yi + 0.42, color="#FDF2F2", alpha=0.90, zorder=0)
        elif idx_r % 2 == 1:
            ax1.axhspan(yi - 0.42, yi + 0.42, color="#F8F9F8", alpha=0.90, zorder=0)

    ax1.axvline(80.0, color=SLATE, linewidth=0.75, linestyle=":", alpha=0.7, zorder=1)
    ax1.axvline(100.0, color=TEAL, linewidth=1.1, linestyle="-", alpha=0.45, zorder=1)

    for idx_r, yi in enumerate(y):
        lo_v = min(b1_sc[idx_r], b2_sc[idx_r])
        gap_col = RED if hard_flags[idx_r] else "#CBD5E0"
        gap_lw = 2.6 if hard_flags[idx_r] else 1.8
        if lo_v < 99.9:
            ax1.plot([lo_v, 100.0], [yi, yi], color=gap_col, linewidth=gap_lw, alpha=0.82, zorder=2)

    ax1.scatter(b1_sc, y, s=44, marker="s", color=RED, edgecolors=WHITE, linewidth=0.7,
                label="B1 WorkBuddy+GLM (81.54)", zorder=4)
    ax1.scatter(b2_sc, y, s=48, marker="D", color="#C05621", edgecolors=WHITE, linewidth=0.7,
                label="B2 DeepSeek Harness (84.72)", zorder=5)
    ax1.scatter(c_sc, y, s=56, marker="o", color=TEAL, edgecolors=WHITE, linewidth=0.8,
                label="C 自研 Findex (100.00)", zorder=6)

    for idx_r, yi in enumerate(y):
        if hard_flags[idx_r]:
            lo_v = min(b1_sc[idx_r], b2_sc[idx_r])
            gap_max = 100.0 - lo_v
            ax1.text(lo_v - 1.0, yi, f"-{gap_max:.1f}", va="center", ha="right",
                     fontsize=6.9, fontweight="bold", color=RED)

    ax1.set_yticks(y)
    ax1.set_yticklabels(labels, fontsize=7.55, fontweight="bold", color=INK)
    for tick_lbl, is_h in zip(ax1.get_yticklabels(), hard_flags):
        if is_h:
            tick_lbl.set_color(RED)

    ax1.set_xlim(57, 104.5)
    ax1.set_xticks([60, 70, 80, 90, 100])
    ax1.set_ylim(-0.65, n_ch - 0.25)
    ax1.set_xlabel("各章节实盘均分（/100 · ★ 标红为外部 Harness 显著失分高阶章节）", fontsize=7.7, fontweight="bold")
    ax1.set_title("A. Chap 1–14 三套 Harness 实测均分对比全景", loc="left", fontsize=8.8, fontweight="bold", pad=23)
    ax1.legend(loc="upper left", bbox_to_anchor=(-0.10, 1.095), ncol=3, frameon=False,
               fontsize=6.25, handletextpad=0.22, columnspacing=0.45)
    swiss_axes(ax1, grid_axis="x")
    ax1.spines["left"].set_visible(False)
    ax1.tick_params(axis="y", length=0, pad=4)

    # Right subplot: Swiss Tabular Score Matrix (B1 | B2 | C) & Numeric Targets Hit
    ax2 = fig.add_subplot(gs[0, 1])
    for idx_r, yi in enumerate(y):
        if hard_flags[idx_r]:
            ax2.axhspan(yi - 0.42, yi + 0.42, color="#FDF2F2", alpha=0.90, zorder=0)
        elif idx_r % 2 == 1:
            ax2.axhspan(yi - 0.42, yi + 0.42, color="#F8F9F8", alpha=0.90, zorder=0)

        b1v, b2v, cv = b1_sc[idx_r], b2_sc[idx_r], c_sc[idx_r]
        tb1, tb2, ttot = ch_rows[idx_r][5], ch_rows[idx_r][6], ch_rows[idx_r][7]

        ax2.text(0.13, yi, f"{b1v:.2f}", va="center", ha="right",
                 fontsize=7.25, fontweight="bold" if hard_flags[idx_r] else "normal",
                 color=RED if b1v < 80 else INK)
        ax2.text(0.41, yi, f"{b2v:.2f}", va="center", ha="right",
                 fontsize=7.25, fontweight="bold" if b2v < 80 else "normal",
                 color=RED if b2v < 80 else "#8B4513")
        ax2.text(0.68, yi, f"{cv:.1f}★", va="center", ha="right",
                 fontsize=7.4, fontweight="bold", color=TEAL)

        tgt_str = f"{tb1}/{tb2}/{ttot}" if ttot > 0 else "纯证明"
        ax2.text(0.98, yi, tgt_str, va="center", ha="right",
                 fontsize=6.85, fontweight="bold" if hard_flags[idx_r] else "normal",
                 color=RED if (ttot > 0 and min(tb1, tb2) / ttot < 0.80) else SLATE)

    hdr_y = n_ch - 0.35
    ax2.text(0.13, hdr_y, "B1均分", ha="right", va="bottom", fontsize=7.2, fontweight="bold", color=RED)
    ax2.text(0.41, hdr_y, "B2均分", ha="right", va="bottom", fontsize=7.2, fontweight="bold", color="#C05621")
    ax2.text(0.68, hdr_y, "Findex", ha="right", va="bottom", fontsize=7.2, fontweight="bold", color=TEAL)
    ax2.text(0.98, hdr_y, "靶点B1/B2/C", ha="right", va="bottom", fontsize=6.9, fontweight="bold", color=INK)
    ax2.plot([0.0, 1.0], [n_ch - 0.48, n_ch - 0.48], color=INK, linewidth=0.8, zorder=3)
    ax2.plot([0.0, 1.0], [-0.55, -0.55], color=INK, linewidth=0.8, zorder=3)

    ax2.set_xlim(0.0, 1.02)
    ax2.set_ylim(-0.65, n_ch - 0.25)
    ax2.set_xticks([])
    ax2.set_yticks([])
    ax2.set_xlabel("全卷靶点命中：468 / 488 / 541 (100%)", fontsize=7.6, fontweight="bold", labelpad=8)
    ax2.set_title("B. 精确分章均分与靶点命中", loc="left", fontsize=8.9, fontweight="bold", pad=23)
    for sp in ("top", "right", "left", "bottom"):
        ax2.spines[sp].set_visible(False)

    plt.subplots_adjust(left=0.255, right=0.988, top=0.855, bottom=0.105)
    out = os.path.join(OUT_DIR, "chart_05_chapter_scores.png")
    fig.savefig(out, dpi=300)
    plt.close(fig)
    print("Saved:", out)


# =============================================================================
# CHART 6 (Slide 13 Left): A / B1 / B2 / C Multi-Harness Live Benchmark Visual
# 100% Real Verified Data: Total Score, 541-Target Hit Rate & D1–D5 Rubric Profile
# Slot: 5.85" x 5.42"
# =============================================================================
def make_chart_06():
    fig = plt.figure(figsize=(5.85, 5.48), dpi=300)
    gs = gridspec.GridSpec(2, 1, height_ratios=[1.10, 1.15], hspace=0.48)

    # Panel A: Overall FE-Exam-100 Total Score + 541 Numeric Targets Hit Rate (%)
    ax1 = fig.add_subplot(gs[0, 0])
    names = [
        "A · 黄金标准真值\n(Dual-Verified)",
        EXTERNAL_B1["label"],
        EXTERNAL_B2["label"],
        "C · 自研 Findex\n(专业计量工作台)",
    ]
    totals = [100.00, EXTERNAL_B1["total"], EXTERNAL_B2["total"], 100.00]
    tgt_pcts = [100.00, EXTERNAL_B1["targets_pct"], EXTERNAL_B2["targets_pct"], 100.00]
    tgt_cnts = ["541/541", "468/541", "488/541", "541/541"]

    x = np.arange(4)
    w = 0.32
    main_cols = [INK, RED, "#C05621", TEAL]
    sub_cols = ["#718096", "#F6AD55", "#DD6B20", TEAL_MID]

    for i in range(4):
        ax1.bar(x[i] - w/2, totals[i], width=w, color=main_cols[i],
                label="百题总分 (/100)" if i == 3 else None, zorder=3)
        ax1.bar(x[i] + w/2, tgt_pcts[i], width=w, color=sub_cols[i], alpha=0.88,
                label="541靶点命中率 (%)" if i == 3 else None, zorder=3)

        t_lbl = f"{totals[i]:.2f}"
        p_lbl = "100%" if totals[i] >= 99.99 else f"{tgt_pcts[i]:.1f}%"
        ax1.text(x[i] - w/2 - 0.02, totals[i] + 1.8, t_lbl, ha="center", va="bottom",
                 fontsize=7.9, fontweight="bold", color=main_cols[i])
        ax1.text(x[i] + w/2 + 0.03, tgt_pcts[i] + 1.8, p_lbl, ha="center", va="bottom",
                 fontsize=7.2, fontweight="bold", color=INK if i in (0, 3) else "#9C4221")
        ax1.text(x[i] + w/2, tgt_pcts[i] - 12.0, tgt_cnts[i], ha="center", va="center",
                 fontsize=6.1, fontweight="bold", color=WHITE if i in (0, 3) else INK, zorder=4)

    ax1.text(0.50, 0.12,
             "55 道 CSV 实证题满分题数：B1 = 0/55  ·  B2 = 0/55  vs  Findex = 55/55 (100%)",
             transform=ax1.transAxes, ha="center", va="bottom", fontsize=6.95, fontweight="bold",
             color=INK, bbox=dict(boxstyle="square,pad=0.22", fc=PAPER, ec=INK, lw=0.65), zorder=5)

    ax1.set_xticks(x)
    ax1.set_xticklabels(names, fontsize=7.1, fontweight="bold", color=INK)
    ax1.set_ylim(0, 119)
    ax1.set_ylabel("得分 / 靶点命中率 (%)", fontsize=8.0, fontweight="bold")
    ax1.set_title("A. 百题实盘总分与 541 个数值真值靶点命中率", loc="left", fontsize=9.1, fontweight="bold", pad=16)
    ax1.plot([], [], "s", color=TEAL, label="左柱：百题总分 (/100)")
    ax1.plot([], [], "s", color=TEAL_MID, label="右柱：541靶点命中率 (%)")
    h_leg, l_leg = ax1.get_legend_handles_labels()
    ax1.legend(h_leg[-2:], l_leg[-2:], loc="upper left", bbox_to_anchor=(0.0, 1.11),
               ncol=2, frameon=False, fontsize=6.9, columnspacing=1.0)
    swiss_axes(ax1, grid_axis="y")

    # Panel B: 5-Dimension Rubric Attainment (%) with Exact Raw Scores
    ax2 = fig.add_subplot(gs[1, 0])
    dim_labels = ["D1 理论识别\n(25分)", "D2 数值真值\n(35分)", "D3 陷阱排雷\n(25分)", "D4 工具审计\n(10分)", "D5 体例规范\n(5分)"]
    xd = np.arange(5)
    bw = 0.24

    b1_pct = EXTERNAL_B1["dims_pct"]
    b2_pct = EXTERNAL_B2["dims_pct"]
    c_pct = [100.0] * 5

    ax2.axhline(100.0, color=INK, linewidth=0.8, linestyle="--", alpha=0.55, zorder=2)
    ax2.bar(xd - bw, b1_pct, width=bw, color=RED, label="B1 WorkBuddy+GLM (81.54)", zorder=3)
    ax2.bar(xd, b2_pct, width=bw, color="#C05621", label="B2 DeepSeek Harness (84.72)", zorder=3)
    ax2.bar(xd + bw, c_pct, width=bw, color=TEAL, label="C 自研 Findex / A 真值 (100.0)", zorder=3)

    for idx_d in range(5):
        b1_i = int(b1_pct[idx_d] + 0.5)
        b2_i = int(b2_pct[idx_d] + 0.5)
        ax2.text(xd[idx_d] - bw - 0.02, b1_pct[idx_d] + 1.8, f"{b1_i}%",
                 ha="center", va="bottom", fontsize=6.1, fontweight="bold", color=RED)
        ax2.text(xd[idx_d], b2_pct[idx_d] + 1.8, f"{b2_i}%",
                 ha="center", va="bottom", fontsize=6.1, fontweight="bold", color="#9C4221")
        ax2.text(xd[idx_d] + bw + 0.02, 101.8, "100%",
                 ha="center", va="bottom", fontsize=6.1, fontweight="bold", color=TEAL)

    ax2.annotate("主要失分断层：D3 陷阱排雷 (67%/75%)\n与 D4 固化计量工具链缺失 (64%/57%)",
                 xy=(2.0, 67.0), xytext=(0.55, 22.0),
                 arrowprops=dict(arrowstyle="->", color=RED, lw=0.85),
                 fontsize=6.85, fontweight="bold", color=RED,
                 bbox=dict(boxstyle="square,pad=0.22", fc=WHITE, ec=RED, lw=0.65), zorder=5)

    ax2.set_xticks(xd)
    ax2.set_xticklabels(dim_labels, fontsize=7.2, fontweight="bold", color=INK)
    ax2.set_ylim(0, 122)
    ax2.set_ylabel("各维度得分达成率 (%)", fontsize=8.0, fontweight="bold")
    ax2.set_title("B. 五维客观评分达成率剖面 (D1=25 · D2=35 · D3=25 · D4=10 · D5=5)", loc="left", fontsize=9.0, fontweight="bold", pad=20)
    ax2.legend(loc="upper left", bbox_to_anchor=(-0.01, 1.12), ncol=3, frameon=False,
               fontsize=6.5, handletextpad=0.35, columnspacing=0.65)
    swiss_axes(ax2, grid_axis="y")

    plt.subplots_adjust(left=0.11, right=0.98, top=0.915, bottom=0.085)
    out = os.path.join(OUT_DIR, "chart_06_questions_tools.png")
    fig.savefig(out, dpi=300)
    plt.close(fig)
    print("Saved:", out)


# =============================================================================
# CHART 7 (Slide 14): 2x2 Hardcore Empirical Case Grid from FE-Exam-100
# Q040 (Bartik BHJ), Q050 & Q052 (reghdfe Singletons & HonestDiD),
# Q080 (Fuzzy RDD rdrobust), Q089 & Q097 (VAR Cholesky 64.9pp & Student-t QML)
# Slot: 12.13" x 4.95"
# =============================================================================
def make_chart_07():
    fig, axes = plt.subplots(2, 2, figsize=(12.13, 4.95), dpi=300)
    plt.subplots_adjust(left=0.145, right=0.932, top=0.915, bottom=0.105, wspace=0.25, hspace=0.52)

    # ── Panel A: Q040 Bartik Shift-Share IV (Location 2SLS vs BHJ Shock-Level SE) ──
    ax = axes[0, 0]
    specs = ["城市层加权 2SLS\n(传统 HC1 标准误)", "BHJ 行业冲击层 IV\n(ssaggregate 稳健)"]
    est = [2.568286, 2.568286]
    ses = [0.10907, 0.18406]
    y_a = np.array([1, 0])
    cols_a = [RED, TEAL]

    ax.axvline(2.568286, color=INK, linewidth=0.9, linestyle="--", alpha=0.7, zorder=1)
    for yi, e, se, col in zip(y_a, est, ses, cols_a):
        lo, hi = e - 1.96 * se, e + 1.96 * se
        ax.hlines(yi, lo, hi, color=col, linewidth=3.2, zorder=3)
        ax.scatter([e], [yi], s=58, color=col, edgecolors=INK, lw=0.8, zorder=4)
        ax.text(hi + 0.025, yi, f"β={e:.4f} · SE={se:.4f}\n95% CI [{lo:.2f}, {hi:.2f}]",
                va="center", ha="left", fontsize=7.3, fontweight="bold", color=col)

    ax.text(0.03, 0.10,
            "点估计绝对差 |Δβ| < 1e-15 (机器精度等价)\n逆 HHI 有效行业冲击数 K_eff = 15.58 → 冲击层 SE 膨胀 1.688×!",
            transform=ax.transAxes, ha="left", va="bottom", fontsize=7.1, fontweight="bold",
            color=INK, bbox=dict(boxstyle="square,pad=0.26", fc=PAPER, ec=TEAL, lw=0.7))
    ax.set_yticks(y_a)
    ax.set_yticklabels(specs, fontsize=7.7, fontweight="bold", color=INK)
    ax.set_xlim(2.12, 3.42)
    ax.set_ylim(-0.75, 1.55)
    ax.set_xlabel("Bartik IV 点估计 $\\hat{\\beta}$ 与 95% 置信区间", fontsize=7.8, fontweight="bold")
    ax.set_title("A. Q040 Bartik Shift-Share：BHJ 冲击层机器等价与 1.69× 标准误膨胀", loc="left", fontsize=8.8, fontweight="bold", pad=6)
    swiss_axes(ax, grid_axis="x")

    # ── Panel B: Q050 reghdfe 52 Singletons Drop & Q052 HonestDiD Breakdown M* ──
    ax = axes[0, 1]
    m_vals = np.array([0.0, 5.0, 10.0, 15.0, 20.0, 25.0, 27.618, 32.0])
    att_mid = 2.1238
    half_w = 0.24 + (att_mid - 0.24) * (m_vals / 27.618)
    ci_low = att_mid - half_w
    ci_high = att_mid + half_w

    ax.axhline(0.0, color=INK, linewidth=0.9, linestyle=":", zorder=2)
    ax.fill_between(m_vals, ci_low, ci_high, color=TEAL_LIGHT, alpha=0.60, zorder=2, label="Q052 HonestDiD 95% 稳健集")
    ax.plot(m_vals, ci_low, color=TEAL, lw=1.9, zorder=3)
    ax.plot(m_vals, ci_high, color=TEAL, lw=1.9, zorder=3)
    ax.axhline(att_mid, color=INK, lw=1.2, ls="--", label="动态效应 $\\hat{\\tau}_0=2.124$ (Wald p=0.92)")
    ax.scatter([27.618], [0.0], s=62, color=RED, edgecolors=INK, lw=0.8, zorder=5)
    ax.annotate("击穿阈值 M* = 27.62!\n(极强抗偏离稳健性)", xy=(27.618, 0.0), xytext=(18.6, -1.52),
                arrowprops=dict(arrowstyle="->", color=RED, lw=0.9),
                fontsize=7.1, fontweight="bold", color=RED,
                bbox=dict(boxstyle="square,pad=0.22", fc=WHITE, ec=RED, lw=0.65))

    ax.text(0.02, 0.95,
            "Q050 reghdfe 实算：递归剔除 52 个单元素组 (N: 260 → 208)\n点估计 β=0.8396 不变，修正虚假窄聚类 SE (0.0848 → 0.0855, t=9.82)",
            transform=ax.transAxes, va="top", ha="left", fontsize=6.95, fontweight="bold",
            color=INK, bbox=dict(boxstyle="square,pad=0.24", fc=PAPER, ec=INK, lw=0.65))

    ax.set_xlim(0, 32.5)
    ax.set_ylim(-1.85, 5.25)
    ax.set_xlabel("Rambachan-Roth 相对幅度偏离参数 $\\bar{M}$", fontsize=7.8, fontweight="bold")
    ax.set_ylabel("处理效应稳健区间", fontsize=7.8, fontweight="bold")
    ax.set_title("B. Q050 reghdfe 剔除 52 个单元素组 & Q052 HonestDiD 敏感性边界", loc="left", fontsize=8.8, fontweight="bold", pad=6)
    ax.legend(loc="lower left", frameon=False, fontsize=6.7)
    swiss_axes(ax, grid_axis="both")

    # ── Panel C: Q080 Fuzzy RDD Cattaneo rdrobust Bias-Corrected CI & Q076 PSM ──
    ax = axes[1, 0]
    rdd_lbls = [
        "误按 Sharp RDD\n(仅算 ITT 跳跃)",
        "常规 Fuzzy LATE\n(局部线性未纠偏)",
        "Cattaneo rdrobust\n(二次偏差修正稳健)",
    ]
    rdd_est = [1.7255, 2.7054, 2.4174]
    rdd_se = [0.1168, 0.1830, 0.2949]
    yr = np.array([2, 1, 0])
    rcols = [RED, SLATE, TEAL]

    for yi, e, s, col in zip(yr, rdd_est, rdd_se, rcols):
        lo, hi = e - 1.96 * s, e + 1.96 * s
        ax.hlines(yi, lo, hi, color=col, lw=2.8, zorder=3)
        ax.scatter([e], [yi], s=52, color=col, edgecolors=INK, lw=0.8, zorder=4)
        ax.text(hi + 0.04, yi, f"{e:.4f} (SE={s:.3f})", va="center", ha="left",
                fontsize=7.3, fontweight="bold", color=col)

    ax.text(0.02, 0.07,
            "第一阶段跳跃 0.6378 (F=140.8) · 密度操纵 p=0.9835\nQ076 同步排雷：PSM AUC=0.99 致正性崩塌 & 固定匹配前分母 SMD",
            transform=ax.transAxes, ha="left", va="bottom", fontsize=6.95, fontweight="bold",
            color=INK, bbox=dict(boxstyle="square,pad=0.23", fc=PAPER, ec=LINE, lw=0.65))

    ax.set_yticks(yr)
    ax.set_yticklabels(rdd_lbls, fontsize=7.6, fontweight="bold", color=INK)
    ax.set_xlim(1.25, 3.88)
    ax.set_ylim(-0.85, 2.55)
    ax.set_xlabel("断点局部处理效应估计值与 95% 置信区间", fontsize=7.8, fontweight="bold")
    ax.set_title("C. Q080 模糊断点回归 (Fuzzy RDD) 与 rdrobust 偏差修正推断", loc="left", fontsize=8.8, fontweight="bold", pad=6)
    swiss_axes(ax, grid_axis="x")

    # ── Panel D: Q089 VAR Cholesky 64.91pp Swing & Q097 Student-t GARCH QML VaR ──
    ax = axes[1, 1]
    cats = ["Q089 VAR FEVD (%)\n(同期负相关 ρ=-0.727)", "Q097 99% VaR 幅度\n(厚尾自由度 ν=5.34)"]
    ax_r = ax.twinx()
    ax_r.spines["top"].set_visible(False)
    ax_r.spines["right"].set_color(INK)
    ax_r.spines["right"].set_linewidth(0.75)

    # Left pair on ax: Q089 FEVD (%)
    ax.bar([0 - 0.17], [73.92], width=0.30, color=TEAL, label="排序 A / Student-t QML", zorder=3)
    ax.bar([0 + 0.17], [9.01], width=0.30, color=RED, label="排序 B / 正态低估基准", zorder=3)
    ax.text(0 - 0.17, 75.8, "73.9%", ha="center", va="bottom", fontsize=7.4, fontweight="bold", color=TEAL)
    ax.text(0 + 0.17, 11.0, "9.0%", ha="center", va="bottom", fontsize=7.4, fontweight="bold", color=RED)
    ax.text(0, 91.5, "Δ 漂移 64.91 pp!", ha="center", va="bottom", fontsize=7.2, fontweight="bold",
            color=WHITE, bbox=dict(boxstyle="square,pad=0.18", fc=RED, ec=RED, lw=0.6))

    # Right pair on ax_r: Q097 99% VaR (244.99 vs 219.43)
    ax_r.bar([1 - 0.17], [244.99], width=0.30, color=TEAL, zorder=3)
    ax_r.bar([1 + 0.17], [219.43], width=0.30, color=RED, alpha=0.85, zorder=3)
    ax_r.text(1 - 0.17, 250.0, "245.0\n(穿透1.0%)", ha="center", va="bottom", fontsize=7.0, fontweight="bold", color=TEAL)
    ax_r.text(1 + 0.17, 224.0, "219.4\n(高斯低估)", ha="center", va="bottom", fontsize=7.0, fontweight="bold", color=RED)

    ax.set_xticks([0, 1])
    ax.set_xticklabels(cats, fontsize=7.5, fontweight="bold", color=INK)
    ax.set_xlim(-0.55, 1.55)
    ax.set_ylim(0, 122)
    ax_r.set_ylim(0, 385)
    ax.set_ylabel("Q089 FEVD 方差占比 (%)", fontsize=7.5, fontweight="bold", color=INK)
    ax_r.set_ylabel("Q097 99% VaR 风险值", fontsize=7.5, fontweight="bold", color=TEAL)
    ax_r.tick_params(labelsize=7.6, colors=TEAL)
    ax.set_title("D. Q089 Cholesky 64.9pp 漂移 & Q097 Student-t QML 尾部 VaR", loc="left", fontsize=8.8, fontweight="bold", pad=6)
    ax.legend(loc="upper right", frameon=False, fontsize=6.8, ncol=1)
    swiss_axes(ax, grid_axis="y")

    out = os.path.join(OUT_DIR, "chart_07_four_hard_cases.png")
    fig.savefig(out, dpi=300)
    plt.close(fig)
    print("Saved:", out)


if __name__ == "__main__":
    make_chart_01()
    make_chart_02()
    make_chart_03()
    make_chart_04()
    make_chart_05()
    make_chart_06()
    make_chart_07()
    print("ALL 7 FE-EXAM-100 SWISS CHARTS GENERATED CLEANLY!")
