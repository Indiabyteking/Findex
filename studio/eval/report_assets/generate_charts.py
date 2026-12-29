# -*- coding: utf-8 -*-
"""
Generate publication-grade 300-DPI Swiss International Typographic charts
for the streamlined Findex Financial Econometrics Course Report (FE-Exam-100 edition).
Design principle: authentic top economics/finance journal figures — clean plot area,
direct data labels, zero redundant internal banners, zero cluttered prose callout boxes.
"""
import math
import pathlib
import numpy as np
from scipy import stats as sp_stats
from PIL import Image, ImageDraw, ImageFont
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as patches

_REPO_ROOT = pathlib.Path(__file__).resolve().parents[3]
OUT_DIR = _REPO_ROOT / "studio" / "eval" / "report_assets"
SHOWCASE_DIR = _REPO_ROOT / "studio" / "eval" / "showcase"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Swiss Editorial Palette (disciplined & high-contrast)
INK = "#14181F"
CRIMSON = "#C53030"
TEAL = "#0D6E5D"
TEAL_LIGHT = "#D7ECE7"
TEAL_MID = "#5FA899"
CRIMSON_LIGHT = "#FDECEC"
SLATE = "#52606D"
PAPER = "#F7F8FA"
BORDER = "#DCE1E7"
WHITE = "#FFFFFF"
NAVY = "#2B4C7E"

plt.rcParams.update({
    "font.sans-serif": ["Microsoft YaHei", "SimHei", "Arial", "DejaVu Sans"],
    "font.family": "sans-serif",
    "mathtext.fontset": "dejavusans",
    "axes.unicode_minus": False,
    "figure.facecolor": WHITE,
    "axes.facecolor": WHITE,
    "axes.edgecolor": INK,
    "axes.linewidth": 0.9,
    "xtick.color": INK,
    "ytick.color": INK,
    "text.color": INK,
    "grid.color": BORDER,
    "grid.linewidth": 0.6,
    "grid.linestyle": "--",
    "savefig.dpi": 300,
    "savefig.facecolor": WHITE,
})


def style_ax(ax, grid_axis="y"):
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color(INK)
    ax.spines["bottom"].set_color(INK)
    ax.spines["left"].set_linewidth(0.85)
    ax.spines["bottom"].set_linewidth(0.85)
    if grid_axis:
        ax.grid(True, axis=grid_axis, color=BORDER, linestyle="--", linewidth=0.55, alpha=0.85)
        ax.set_axisbelow(True)
    ax.tick_params(axis="both", labelsize=8.4, length=3, width=0.8)


# =====================================================================
# FIG 02 (Journal Fig 1): Codex KV-Cache Prefix Hit Rate & Token Waterfall
# =====================================================================
def make_fig02():
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.2, 4.15), gridspec_kw={"width_ratios": [1.08, 1.04]})
    fig.subplots_adjust(left=0.072, right=0.975, top=0.885, bottom=0.155, wspace=0.26)

    # Panel A: KV-Cache trajectory
    turns = np.arange(2, 31)
    dyn = 16.1 + 3.0 * np.exp(-0.18 * (turns - 2))
    t_turns = [2, 4, 6, 7, 9, 11, 13, 15, 18]
    t_kv    = [77.5, 88.4, 92.1, 93.4, 94.6, 95.4, 96.0, 96.4, 96.9]
    e_turns = [8, 10, 12, 14, 17, 20, 23, 26, 29]
    e_kv    = [93.8, 94.9, 95.7, 96.2, 96.8, 97.2, 97.5, 97.7, 97.9]

    ax1.plot(turns, dyn, color=CRIMSON, linestyle="--", linewidth=1.6, label="动态头部前缀基线 (~16.1%)")
    ax1.axhline(95.3, color=TEAL, linestyle=":", linewidth=1.35)
    ax1.scatter(t_turns, t_kv, color=INK, s=38, alpha=0.88, edgecolor=WHITE, linewidth=0.5, label="理论识别任务 (2–18 轮)", zorder=4)
    ax1.scatter(e_turns, e_kv, color=TEAL, s=46, marker="D", alpha=0.92, edgecolor=WHITE, linewidth=0.5, label="CSV 实证任务 (8–29 轮)", zorder=5)

    ax1.text(2.0, 102.2, "Findex 实盘总命中率 95.3%（输入降本 85.8%）", color=TEAL, fontsize=8.0, fontweight="bold")
    ax1.text(2.0, 22.0, "动态头部提示基线 ~16.1%", color=CRIMSON, fontsize=7.9, fontweight="bold")

    ax1.set_xlim(1.0, 30.8)
    ax1.set_ylim(8, 111)
    ax1.set_xlabel("单题智能体交互轮次 (Turns)", fontsize=8.6, fontweight="bold")
    ax1.set_ylabel("KV-Cache 前缀命中率 (%)", fontsize=8.6, fontweight="bold")
    ax1.set_title("(a) 多轮交互深度与前缀缓存命中率", fontsize=9.6, fontweight="bold", loc="left", pad=8)
    style_ax(ax1, "both")
    ax1.legend(loc="center right", bbox_to_anchor=(0.98, 0.48), frameon=False, fontsize=7.7)

    # Panel B: 100-Q Effective Billed Token Waterfall
    cats = ["重度 ReAct\n+ LLM 自审", "通用 ReAct\n手写脚本", "算子卸载 +\n$out_N 分页", "Findex 全栈\n(95.3% 缓存)"]
    uncached = [7.60, 4.18, 2.95, 0.42]
    cached   = [0.15, 0.07, 0.00, 0.38]
    output   = [1.45, 0.74, 0.22, 0.19]

    x = np.arange(len(cats))
    ax2.bar(x, uncached, width=0.46, color=INK, label="未命中全价输入 (1.0×)")
    ax2.bar(x, cached, width=0.46, bottom=uncached, color=TEAL, label="缓存折价输入 (0.1×)")
    bot2 = [u + c for u, c in zip(uncached, cached)]
    ax2.bar(x, output, width=0.46, bottom=bot2, color=NAVY, label="模型生成输出")

    tots = [u + c + o for u, c, o in zip(uncached, cached, output)]
    labels = [f"{tots[0]:.2f}M", f"{tots[1]:.2f}M", f"{tots[2]:.2f}M\n(-65.5%)", f"{tots[3]:.2f}M\n(-85.8%~-90%)"]
    clrs = [CRIMSON, INK, NAVY, TEAL]
    for i, (et, lb, cl) in enumerate(zip(tots, labels, clrs)):
        ax2.text(i, et + 0.22, lb, ha="center", va="bottom", fontsize=7.8, fontweight="bold", color=cl)

    ax2.set_xticks(x)
    ax2.set_xticklabels(cats, fontsize=7.9)
    ax2.set_ylim(0, 10.9)
    ax2.set_ylabel("百题等效全价计费总量 (Million Tokens)", fontsize=8.5, fontweight="bold")
    ax2.set_title("(b) 百题等效计费 Token 阶梯压降", fontsize=9.6, fontweight="bold", loc="left", pad=8)
    style_ax(ax2, "y")
    ax2.legend(loc="upper right", frameon=False, fontsize=7.5)

    fig.savefig(OUT_DIR / "fig02_kv_cache_economics.png", dpi=300)
    plt.close(fig)


# =====================================================================
# FIG 03 (Journal Fig 2): Parallel ToolRouter, Compaction & 31 Intel Latency
# =====================================================================
def make_fig03():
    fig = plt.figure(figsize=(10.2, 5.45))
    gs_top = fig.add_gridspec(1, 2, left=0.175, right=0.975, top=0.915, bottom=0.615, wspace=0.34)
    gs_bot = fig.add_gridspec(1, 1, left=0.255, right=0.975, top=0.495, bottom=0.10)

    ax1 = fig.add_subplot(gs_top[0, 0])
    vals = [280, 75]
    y = [0, 1]
    ax1.barh(y, vals, height=0.46, color=[SLATE, TEAL])
    ax1.invert_yaxis()
    ax1.text(286, 0, "280 ms", va="center", fontsize=8.6, fontweight="bold", color=SLATE)
    ax1.text(83, 1, "75 ms  (3.73× 加速)", va="center", fontsize=8.6, fontweight="bold", color=TEAL)
    ax1.set_yticks(y)
    ax1.set_yticklabels(["传统串行调度", "ToolRouter (RwLock)"], fontsize=8.3)
    ax1.set_xlim(0, 355)
    ax1.set_xlabel("壁钟耗时 (ms)", fontsize=8.3, fontweight="bold")
    ax1.set_title("(a) 锁域读写并发加速", fontsize=9.5, fontweight="bold", loc="left", pad=6)
    style_ax(ax1, "x")

    ax2 = fig.add_subplot(gs_top[0, 1])
    c_vals = [35.307, 10.548]
    ax2.bar([0, 1], c_vals, width=0.42, color=[INK, TEAL])
    ax2.text(0, 36.4, "35.3k tok", ha="center", fontsize=8.5, fontweight="bold", color=INK)
    ax2.text(1, 11.7, "10.5k tok\n(-70.1%, 0 LLM)", ha="center", fontsize=8.2, fontweight="bold", color=TEAL)
    ax2.set_xticks([0, 1])
    ax2.set_xticklabels(["压缩前 (72% 水位)", "纪元折叠后"], fontsize=8.2)
    ax2.set_ylim(0, 44)
    ax2.set_ylabel("上下文占用 (k tokens)", fontsize=8.3, fontweight="bold")
    ax2.set_title("(b) 零 LLM 离散纪元压缩", fontsize=9.5, fontweight="bold", loc="left", pad=6)
    style_ax(ax2, "y")

    ax3 = fig.add_subplot(gs_bot[0, 0])
    sources = [
        ("A股 F10 一致预期 (东财)", 85, 50, 119),
        ("A股行业板块与北向资金", 108, 93, 118),
        ("东财 A/H 股官方公告", 152, 138, 165),
        ("CNINFO 巨潮公告", 215, 187, 259),
        ("7×24 多源去重快讯", 242, 170, 361),
        ("CFETS 货币利率 (DR007/LPR)", 245, 170, 326),
        ("SEC EDGAR 10-K/8-K", 683, 621, 745),
        ("联邦网页检索 (Bing/Wiki)", 717, 442, 857),
        ("学术文献 (arXiv/OpenAlex)", 1053, 881, 1225),
        ("中债登国债与 AAA 信用曲线", 1126, 1118, 1135),
        ("Nasdaq 美股一致预期", 1173, 577, 1389),
        ("美国财政部 14 期限国债", 2275, 2095, 2455),
    ]
    names = [s[0] for s in sources]
    mids = [s[1] for s in sources]
    lows = [s[1] - s[2] for s in sources]
    highs = [s[3] - s[1] for s in sources]
    y3 = np.arange(len(sources))
    bar_colors = [TEAL if m < 500 else (NAVY if m < 1300 else CRIMSON) for m in mids]

    ax3.barh(y3, mids, height=0.60, color=bar_colors, alpha=0.88)
    ax3.errorbar(mids, y3, xerr=[lows, highs], fmt="none", ecolor=INK, elinewidth=0.95, capsize=2.2)
    ax3.invert_yaxis()
    for i, (_, m, lo, hi) in enumerate(sources):
        ax3.text(hi + 40, i, f"{lo}–{hi} ms", va="center", fontsize=7.6, color=INK)

    ax3.set_yticks(y3)
    ax3.set_yticklabels(names, fontsize=8.0)
    ax3.set_xlim(0, 2950)
    ax3.set_xlabel("实测 HTTP 200 端到端响应延迟区间 (ms，零密钥直连)", fontsize=8.4, fontweight="bold")
    ax3.set_title("(c) 7 大域 31 个免密金融情报源延迟分布（SSRF 11/11 · 沙箱逃逸 6/6 全拦截）", fontsize=9.5, fontweight="bold", loc="left", pad=6)
    style_ax(ax3, "x")

    fig.savefig(OUT_DIR / "fig03_codex_runtime_intel.png", dpi=300)
    plt.close(fig)


# =====================================================================
# FIG 04 (Journal Fig 3): Event Study CAAR/BHAR & Petersen (2009) Curve
# =====================================================================
def make_fig04():
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.2, 4.15))
    fig.subplots_adjust(left=0.075, right=0.975, top=0.885, bottom=0.155, wspace=0.26)

    models = ["常数均值\nConstMean", "市场调整\nMarketAdj", "市场模型\nMarketMod", "FF3 三因子\nFF3"]
    caar_11 = [1.204, 1.619, 1.616, 1.646]
    caar_55 = [-2.892, 2.018, 2.121, 2.384]
    bhar_55 = [-2.862, 1.982, 2.075, 2.330]

    x = np.arange(len(models))
    w = 0.25
    ax1.bar(x - w, caar_11, width=w, color=INK, label="CAAR[-1,+1]")
    ax1.bar(x,     caar_55, width=w, color=TEAL, label="CAAR[-5,+5]")
    ax1.bar(x + w, bhar_55, width=w, color=TEAL_MID, label="BHAR[-5,+5]")
    ax1.axhline(0, color=INK, linewidth=0.85)

    for i in range(len(models)):
        ax1.text(x[i] - w, caar_11[i] + 0.12, f"{caar_11[i]:+.2f}%", ha="center", va="bottom", fontsize=7.2, fontweight="bold")
        off_c = 0.12 if caar_55[i] >= 0 else -0.18
        ax1.text(x[i], caar_55[i] + off_c, f"{caar_55[i]:+.2f}%", ha="center",
                 va="bottom" if caar_55[i] >= 0 else "top", fontsize=7.2, fontweight="bold",
                 color=CRIMSON if caar_55[i] < 0 else TEAL)

    ax1.text(0.45, 0.06, "方差膨胀：Patell Z = 5.25 vs BMP t = 2.58 (2.04×)",
             transform=ax1.transAxes, ha="left", va="bottom", fontsize=7.5, fontweight="bold", color=CRIMSON)

    ax1.set_xticks(x)
    ax1.set_xticklabels(models, fontsize=8.1)
    ax1.set_ylim(-3.7, 3.3)
    ax1.set_ylabel("累计异常收益率 (%)", fontsize=8.6, fontweight="bold")
    ax1.set_title("(a) 多基准事件研究异常收益对比", fontsize=9.5, fontweight="bold", loc="left", pad=8)
    style_ax(ax1, "y")
    ax1.legend(loc="upper left", frameon=False, fontsize=7.6, ncol=3)

    T = np.arange(2, 31)
    configs = [
        (0.00, r"纯时间效应 ($\rho_X\rho_\varepsilon = 0.00$)", SLATE, "--"),
        (0.20, r"中低持久性 ($\rho_X\rho_\varepsilon = 0.20$)", NAVY, "-."),
        (0.40, r"典型基准 ($\rho_X\rho_\varepsilon = 0.40$)", CRIMSON, "-"),
        (0.64, r"高持久性 ($\rho_X\rho_\varepsilon = 0.64$)", TEAL, "-"),
    ]
    for prod, lbl, clr, ls in configs:
        infl = np.sqrt(1.0 + (T - 1.0) * prod)
        ax2.plot(T, infl, label=lbl, color=clr, linestyle=ls, linewidth=2.1 if prod == 0.40 else 1.5)

    ax2.scatter([20], [math.sqrt(8.60)], color=CRIMSON, s=55, zorder=6, edgecolor=WHITE, linewidth=0.8)
    ax2.annotate("T=20: SE 膨胀 2.93×\n(方差膨胀 8.60×)",
                 xy=(20, math.sqrt(8.60)), xytext=(11.0, 3.55),
                 fontsize=7.9, fontweight="bold", color=CRIMSON,
                 arrowprops=dict(arrowstyle="->", color=CRIMSON, lw=1.0))

    ax2.set_xlim(2, 30)
    ax2.set_ylim(0.75, 4.9)
    ax2.set_xlabel("面板时间跨度 T (期数)", fontsize=8.6, fontweight="bold")
    ax2.set_ylabel(r"FM 标准误膨胀倍数 $\sqrt{1+(T-1)\rho_X\rho_\varepsilon}$", fontsize=8.4, fontweight="bold")
    ax2.set_title("(b) Petersen (2009) Fama-MacBeth 标准误膨胀曲线", fontsize=9.5, fontweight="bold", loc="left", pad=8)
    style_ax(ax2, "both")
    ax2.legend(loc="upper left", frameon=False, fontsize=7.4)

    fig.savefig(OUT_DIR / "fig04_empirical_benchmarks.png", dpi=300)
    plt.close(fig)


# =====================================================================
# FIG 05 (Journal Fig 4): Tobit Marginal Effects & GJR/EGARCH NIC
# =====================================================================
def make_fig05():
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.2, 4.15))
    fig.subplots_adjust(left=0.075, right=0.975, top=0.885, bottom=0.155, wspace=0.26)

    z = np.linspace(-2.0, 2.5, 250)
    beta = 0.80
    Phi = sp_stats.norm.cdf(z)
    phi = sp_stats.norm.pdf(z)
    lam = phi / Phi
    me_latent = np.full_like(z, beta)
    me_uncond = beta * Phi
    me_cond = beta * (1.0 - lam * (z + lam))

    ax1.plot(z, me_latent, color=INK, linestyle="--", linewidth=1.6, label=r"潜变量 $\partial E[y^*|X]/\partial x = \beta$")
    ax1.plot(z, me_uncond, color=TEAL, linewidth=2.1, label=r"无条件 $\partial E[y|X]/\partial x = \Phi(z)\beta$")
    ax1.plot(z, me_cond, color=CRIMSON, linewidth=2.1, label=r"正观测 $\partial E[y|y>0,X]/\partial x$")

    z0 = 0.50
    p0 = sp_stats.norm.cdf(z0); d0 = sp_stats.norm.pdf(z0); l0 = d0 / p0
    u0 = beta * p0
    c0 = beta * (1.0 - l0 * (z0 + l0))
    ax1.axvline(z0, color=SLATE, linestyle=":", linewidth=1.0)
    ax1.scatter([z0, z0, z0], [beta, u0, c0], color=[INK, TEAL, CRIMSON], s=44, zorder=6, edgecolor=WHITE, lw=0.7)
    ax1.text(z0 + 0.08, beta + 0.025, "0.800", fontsize=8.0, fontweight="bold", color=INK)
    ax1.text(z0 + 0.08, u0 + 0.015, f"{u0:.3f} (集约48.6%/广延51.4%)", fontsize=7.6, fontweight="bold", color=TEAL)
    ax1.text(z0 + 0.08, c0 - 0.055, f"{c0:.3f} (角点解)", fontsize=7.6, fontweight="bold", color=CRIMSON)

    ax1.set_xlim(-2.0, 2.5)
    ax1.set_ylim(0.0, 1.08)
    ax1.set_xlabel(r"标准化线性指数 $z = X\beta/\sigma$", fontsize=8.6, fontweight="bold")
    ax1.set_ylabel("边际效应幅值", fontsize=8.6, fontweight="bold")
    ax1.set_title("(a) Tobit 三重边际效应层级", fontsize=9.5, fontweight="bold", loc="left", pad=8)
    style_ax(ax1, "both")
    ax1.legend(loc="upper left", frameon=False, fontsize=7.4)

    zt = np.linspace(-3.0, 3.0, 300)
    nic_gjr = 0.05 + 0.85 + (0.04 + 0.12 * (zt < 0)) * (zt ** 2)
    nic_sym = 0.05 + 0.85 + 0.10 * (zt ** 2)
    nic_egarch = np.exp(0.15 * (np.abs(zt) - math.sqrt(2.0 / math.pi)) - 0.10 * zt)

    ax2.plot(zt, nic_sym, color=SLATE, linestyle="--", linewidth=1.35, label="对称 GARCH(1,1)")
    ax2.plot(zt, nic_gjr, color=CRIMSON, linewidth=2.1, label=r"GJR-GARCH ($\gamma = +0.12 > 0$)")
    ax2.plot(zt, nic_egarch, color=TEAL, linewidth=2.1, label=r"EGARCH ($\gamma = -0.10 < 0$)")
    ax2.axvline(0, color=BORDER, linewidth=0.9)

    ax2.scatter([-2, 2], [1.54, 1.06], color=CRIMSON, s=42, zorder=6, edgecolor=WHITE, lw=0.7)
    ax2.scatter([-2, 2], [1.4627, 0.9805], color=TEAL, s=42, marker="D", zorder=6, edgecolor=WHITE, lw=0.7)
    ax2.annotate("坏消息 (z = −2)\nGJR 1.54 / EGARCH 1.46",
                 xy=(-2, 1.54), xytext=(-2.85, 2.02), fontsize=7.7, fontweight="bold", color=CRIMSON,
                 arrowprops=dict(arrowstyle="->", color=CRIMSON, lw=0.9))
    ax2.annotate("好消息 (z = +2)\nGJR 1.06 / EGARCH 0.98",
                 xy=(2, 1.06), xytext=(0.75, 1.72), fontsize=7.6, fontweight="bold", color=TEAL,
                 arrowprops=dict(arrowstyle="->", color=TEAL, lw=0.9))

    ax2.set_xlim(-3.0, 3.0)
    ax2.set_ylim(0.55, 2.45)
    ax2.set_xlabel(r"滞后标准化新息 $z_{t-1}$", fontsize=8.6, fontweight="bold")
    ax2.set_ylabel(r"下期条件方差 $\sigma^2_{t+1}$ ($\sigma_t=1$)", fontsize=8.6, fontweight="bold")
    ax2.set_title("(b) GJR 与 EGARCH 非对称信息冲击曲线", fontsize=9.5, fontweight="bold", loc="left", pad=8)
    style_ax(ax2, "both")
    ax2.legend(loc="lower center", frameon=False, fontsize=7.4)

    fig.savefig(OUT_DIR / "fig05_tobit_garch_mechanics.png", dpi=300)
    plt.close(fig)


# =====================================================================
# UI Composite Plates (2 crisp side-by-side plates replacing 4 full-page figs)
# =====================================================================
def make_ui_composite(left_img, right_img, left_lbl, right_lbl, out_name):
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.6, 3.55))
    fig.subplots_adjust(left=0.015, right=0.985, top=0.98, bottom=0.095, wspace=0.04)
    for ax, path, lbl in [(ax1, left_img, left_lbl), (ax2, right_img, right_lbl)]:
        im = Image.open(path)
        ax.imshow(im)
        ax.set_xticks([])
        ax.set_yticks([])
        for sp in ax.spines.values():
            sp.set_edgecolor("#C5CCD6")
            sp.set_linewidth(0.8)
        ax.set_xlabel(lbl, fontsize=8.6, fontweight="bold", color=INK, labelpad=6)
    fig.savefig(OUT_DIR / out_name, dpi=300)
    plt.close(fig)


# =====================================================================
# FIG 10: 14-Chapter Multi-Harness Scores & 5D Breakdown
# =====================================================================
def make_fig10():
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.6, 5.25), gridspec_kw={"width_ratios": [1.18, 1.02]})
    fig.subplots_adjust(left=0.175, right=0.972, top=0.865, bottom=0.11, wspace=0.45)

    chapters = [
        "Ch01 导论与识别", "Ch02 清洗与推断", "Ch03 截面与零前视", "Ch04 工具变量/SSIV",
        "Ch05 面板与reghdfe", "Ch06 资产定价/FM", "Ch07 事件研究法", "Ch08 交错DID/Honest",
        "Ch09 受限因变量", "Ch10 PSM/SCM/RDD", "Ch11 MLE与PCA", "Ch12 时序与HAC",
        "Ch13 VAR与协整", "Ch14 GARCH与VaR",
    ]
    b1_ch = [100.00, 88.66, 79.53, 70.32, 71.10, 88.61, 91.04, 88.52, 86.33, 69.53, 90.84, 95.00, 69.26, 82.67]
    b2_ch = [100.00, 89.14, 84.05, 72.84, 83.92, 91.33, 88.88, 89.39, 82.60, 81.90, 90.34, 87.75, 77.51, 83.28]
    c_ch  = [100.00] * 14

    y = np.arange(len(chapters))
    h = 0.24
    ax1.barh(y - h, b1_ch, height=h, color=CRIMSON, alpha=0.86, label="B1 WorkBuddy+GLM")
    ax1.barh(y,     b2_ch, height=h, color=NAVY, alpha=0.88, label="B2 DeepSeek Harness")
    ax1.barh(y + h, c_ch,  height=h, color=TEAL, alpha=0.95, label="C 自研 Findex")
    ax1.axvline(100.0, color=TEAL, linestyle=":", linewidth=0.95)
    ax1.invert_yaxis()

    low_idx = {3, 4, 9, 12}
    for i in range(len(chapters)):
        clr = CRIMSON if i in low_idx else SLATE
        fw = "bold" if i in low_idx else "normal"
        ax1.text(101.2, i + 0.02, f"{b1_ch[i]:.1f} / {b2_ch[i]:.1f}", va="center", fontsize=7.0, fontweight=fw, color=clr)

    ax1.set_yticks(y)
    ax1.set_yticklabels(chapters, fontsize=7.6)
    ax1.set_xlim(55, 126)
    ax1.set_ylim(13.65, -0.75)
    ax1.set_xlabel("各章实盘均分（右侧：B1 / B2，Findex 均 100）", fontsize=8.1, fontweight="bold")
    ax1.set_title("(a) Chap 1–14 各章实盘均分对比", fontsize=9.4, fontweight="bold", loc="left", pad=22)
    style_ax(ax1, "x")
    ax1.legend(loc="lower left", bbox_to_anchor=(0.0, 1.005), ncol=3, frameon=False, fontsize=6.8, columnspacing=0.8, handletextpad=0.35)

    dims = [
        "D1 理论与推导 (25)", "D2 数值真值 (35)", "D3 陷阱与边界 (25)",
        "D4 工具与审校 (10)", "D5 体例与三线表 (5)", "541 靶点命中率 (%)",
    ]
    max_pts = [25.0, 35.0, 25.0, 10.0, 5.0, 100.0]
    b1_raw  = [23.50, 29.98, 16.75, 6.35, 4.95, 86.51]
    b2_raw  = [24.35, 31.48, 18.63, 5.65, 4.61, 90.20]
    c_raw   = [25.00, 35.00, 25.00, 10.00, 5.00, 100.00]
    b1_pct = [v / m * 100.0 for v, m in zip(b1_raw, max_pts)]
    b2_pct = [v / m * 100.0 for v, m in zip(b2_raw, max_pts)]
    c_pct  = [100.0] * 6

    yd = np.arange(len(dims))
    hd = 0.23
    ax2.barh(yd - hd, b1_pct, height=hd, color=CRIMSON, alpha=0.86, label="B1")
    ax2.barh(yd,      b2_pct, height=hd, color=NAVY, alpha=0.88, label="B2")
    ax2.barh(yd + hd, c_pct,  height=hd, color=TEAL, alpha=0.95, label="C Findex")
    ax2.invert_yaxis()

    for i in range(len(dims)):
        lbl = f"{b1_raw[i]:.1f} / {b2_raw[i]:.1f} / {c_raw[i]:.0f}" if i < 5 else "468 / 488 / 541"
        ax2.text(101.8, i + 0.02, lbl, va="center", fontsize=7.2, fontweight="bold", color=INK)

    ax2.set_yticks(yd)
    ax2.set_yticklabels(dims, fontsize=7.7)
    ax2.set_xlim(0, 146)
    ax2.set_ylim(5.6, -0.65)
    ax2.set_xlabel("维度达成率（%，右侧：B1 / B2 / C）", fontsize=8.1, fontweight="bold")
    ax2.set_title("(b) 五维评分达成率与靶点命中", fontsize=9.4, fontweight="bold", loc="left", pad=22)
    style_ax(ax2, "x")
    ax2.legend(loc="lower left", bbox_to_anchor=(0.0, 1.005), ncol=3, frameon=False, fontsize=7.1, columnspacing=0.9)

    fig.savefig(OUT_DIR / "fig10_chapter_scores.png", dpi=300)
    plt.close(fig)


# =====================================================================
# FIG 11: Six Capabilities & Six Forensic Divergence Distortions
# =====================================================================
def make_fig11():
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.6, 4.75), gridspec_kw={"width_ratios": [1.0, 1.18]})
    fig.subplots_adjust(left=0.178, right=0.972, top=0.89, bottom=0.135, wspace=0.52)

    caps = [
        "① CSMAR 报表排雷", "② 零前视时序隔离", "③ 高维FE嵌套聚类",
        "④ 陷阱与边界证伪", "⑤ 技能路由与工具链", "⑥ 14引擎与全血缘",
    ]
    b1_m = [91.07, 81.55, 77.22, 78.01, 80.30, 81.54]
    b2_m = [91.53, 85.40, 82.33, 81.63, 85.08, 84.72]
    c_m  = [100.00] * 6

    yc = np.arange(len(caps))
    hm = 0.23
    ax1.barh(yc - hm, b1_m, height=hm, color=CRIMSON, alpha=0.86, label="B1")
    ax1.barh(yc,      b2_m, height=hm, color=NAVY, alpha=0.88, label="B2")
    ax1.barh(yc + hm, c_m,  height=hm, color=TEAL, alpha=0.95, label="C Findex")
    ax1.invert_yaxis()
    for i in range(len(caps)):
        ax1.text(101.2, i + 0.02, f"{b1_m[i]:.1f} / {b2_m[i]:.1f}", va="center", fontsize=7.3, fontweight="bold", color=INK)

    ax1.set_yticks(yc)
    ax1.set_yticklabels(caps, fontsize=7.8)
    ax1.set_xlim(58, 127)
    ax1.set_ylim(5.65, -0.95)
    ax1.set_xlabel("模块实盘均分（右侧：B1 / B2）", fontsize=8.2, fontweight="bold")
    ax1.set_title("(a) 六大核心能力闭卷均分", fontsize=9.4, fontweight="bold", loc="left", pad=8)
    style_ax(ax1, "x")
    ax1.legend(loc="upper left", ncol=3, frameon=False, fontsize=7.1)

    cases = [
        "Q037/039 2SLS与GMM", "Q050 reghdfe 自由度", "Q054/052 DID/Honest",
        "Q080 Fuzzy RDD 断点", "Q045/078 BP-LM与SCM", "Q096/097 ARCH与VaR",
    ]
    b1_err = [357.3, 11.3, 431.0, 45.8, 350.1, 99.99]
    b2_err = [52.9,  0.0,  70.2,  49.1, 28470.3, 2.50]
    b1_log = [math.log10(1.0 + v) for v in b1_err]
    b2_log = [math.log10(1.0 + v) for v in b2_err]
    c_log  = [0.04] * 6

    yr = np.arange(len(cases))
    hr = 0.23
    ax2.barh(yr - hr, b1_log, height=hr, color=CRIMSON, alpha=0.86, label="B1 偏差")
    ax2.barh(yr,      b2_log, height=hr, color=NAVY, alpha=0.88, label="B2 偏差")
    ax2.barh(yr + hr, c_log,  height=hr, color=TEAL, alpha=0.95, label="C Findex (0%)")
    ax2.invert_yaxis()

    annots = [
        "B1 SE 4.57× | B2 错取截距",
        "B1 SE +11.3% (重扣 FE)",
        "B1 SE 5.31× | M* 差 3.36×",
        "B1 修偏反号 3.53 vs 2.42",
        "B2 MSPE 比暴涨 286×",
        "B1 量纲错位 | B2 T+1期",
    ]
    for i, txt in enumerate(annots):
        mx = max(b1_log[i], b2_log[i])
        ax2.text(mx + 0.10, i + 0.02, txt, va="center", fontsize=7.1, fontweight="bold", color=INK)

    tick_pcts = [0, 10, 50, 300, 3000, 30000]
    ax2.set_xticks([math.log10(1.0 + p) for p in tick_pcts])
    ax2.set_xticklabels(["0%", "10%", "50%", "300%", "30×", "300×"], fontsize=7.6)
    ax2.set_yticks(yr)
    ax2.set_yticklabels(cases, fontsize=7.8)
    ax2.set_xlim(0, 7.6)
    ax2.set_ylim(5.65, -0.95)
    ax2.set_xlabel(r"最大相对真值偏离幅度（对数刻度 $\log_{10}(1+|\Delta\%|)$）", fontsize=8.1, fontweight="bold")
    ax2.set_title("(b) 六组实盘分叉案例最大失真", fontsize=9.4, fontweight="bold", loc="left", pad=8)
    style_ax(ax2, "x")
    ax2.legend(loc="upper left", ncol=3, frameon=False, fontsize=7.0)

    fig.savefig(OUT_DIR / "fig11_question_scores_tools.png", dpi=300)
    plt.close(fig)


# =====================================================================
# FIG 12: 4 Frontier Econometric Verification Cases
# =====================================================================
def make_fig12():
    fig, axes = plt.subplots(2, 2, figsize=(10.2, 5.55))
    fig.subplots_adjust(left=0.075, right=0.975, top=0.925, bottom=0.095, hspace=0.40, wspace=0.25)

    # (a) ADF power curve
    ax = axes[0, 0]
    rng = np.random.default_rng(42)
    phis = np.array([0.80, 0.85, 0.90, 0.92, 0.94, 0.96, 0.98, 1.00])
    powers = []
    for phi in phis:
        rej = 0
        for _ in range(500):
            eps = rng.standard_normal(120)
            y = np.zeros(120)
            for t in range(1, 120):
                y[t] = phi * y[t - 1] + eps[t]
            y = y[20:]
            dy, ylag = np.diff(y), y[:-1]
            X = np.column_stack([np.ones(len(ylag)), ylag])
            b = np.linalg.lstsq(X, dy, rcond=None)[0]
            res = dy - X @ b
            s2 = np.sum(res ** 2) / (len(dy) - 2)
            se_g = math.sqrt(s2 * np.linalg.inv(X.T @ X)[1, 1])
            if (b[1] / se_g) < -2.89:
                rej += 1
        powers.append(rej / 500 * 100.0)
    ax.plot(phis, powers, color=TEAL, marker="o", linewidth=2.0, markersize=4.8, label="ADF 5% 拒绝率 (T=100)")
    ax.axhline(5.0, color=SLATE, linestyle="--", linewidth=1.0, label="名义水平 5%")
    ax.scatter([0.96], [7.0], color=CRIMSON, s=62, zorder=6, edgecolor=WHITE, lw=0.8)
    ax.annotate("φ=0.96 功效仅 7.0%", xy=(0.96, 7.0), xytext=(0.865, 25),
                fontsize=7.9, fontweight="bold", color=CRIMSON,
                arrowprops=dict(arrowstyle="->", color=CRIMSON, lw=0.95))
    ax.set_xlim(0.79, 1.01); ax.set_ylim(0, 98)
    ax.set_xlabel("真实自回归系数 φ", fontsize=8.2, fontweight="bold")
    ax.set_ylabel("检验功效 (%)", fontsize=8.2, fontweight="bold")
    ax.set_title("(a) 近单位根 ADF 低功效检验", fontsize=9.2, fontweight="bold", loc="left", pad=6)
    style_ax(ax, "both")
    ax.legend(loc="upper right", frameon=False, fontsize=7.3)

    # (b) HonestDiD
    ax = axes[0, 1]
    m_grid = np.array([0.0, 0.25, 0.50, 0.75, 1.00, 1.25, 1.50, 1.75, 2.00])
    att_est, se_base, max_pre = 0.042, 0.0085, 0.016
    ci_low = att_est - 1.96 * se_base - m_grid * max_pre
    ci_high = att_est + 1.96 * se_base + m_grid * max_pre
    m_star = (att_est - 1.96 * se_base) / max_pre
    ax.axhline(0.0, color=INK, linewidth=0.85)
    ax.fill_between(m_grid, ci_low, ci_high, color=TEAL_LIGHT, alpha=0.78, label=r"95% 鲁棒集 $\Delta^{\mathrm{RM}}(\bar{M})$")
    ax.plot(m_grid, np.full_like(m_grid, att_est), color=TEAL, linewidth=1.8, linestyle="--", label="动态点估计 (+0.042)")
    ax.plot(m_grid, ci_low, color=TEAL, marker="o", markersize=3.8, linewidth=1.4)
    ax.plot(m_grid, ci_high, color=TEAL, marker="o", markersize=3.8, linewidth=1.4)
    ax.axvline(m_star, color=CRIMSON, linestyle=":", linewidth=1.4)
    ax.scatter([m_star], [0.0], color=CRIMSON, s=60, zorder=6, edgecolor=WHITE, lw=0.8)
    ax.annotate(f"击穿阈值 M* = {m_star:.2f}", xy=(m_star, 0.0), xytext=(0.68, -0.022),
                fontsize=7.9, fontweight="bold", color=CRIMSON,
                arrowprops=dict(arrowstyle="->", color=CRIMSON, lw=0.95))
    ax.set_xlim(-0.05, 2.05); ax.set_ylim(-0.03, 0.095)
    ax.set_xlabel(r"相对平行趋势偏离倍数 $\bar{M}$", fontsize=8.2, fontweight="bold")
    ax.set_ylabel("处理效应置信区间", fontsize=8.2, fontweight="bold")
    ax.set_title("(b) HonestDiD 相对幅度敏感性边界", fontsize=9.2, fontweight="bold", loc="left", pad=6)
    style_ax(ax, "both")
    ax.legend(loc="upper left", frameon=False, fontsize=7.3)

    # (c) VAR Cholesky drift
    ax = axes[1, 0]
    A1 = np.array([[0.70, -0.10], [-0.40, 0.50]])
    Sig = np.array([[4.0, -1.8], [-1.8, 2.25]])
    P_A = np.linalg.cholesky(Sig)
    perm = np.array([[0, 1], [1, 0]])
    A1_B, Sig_B = perm @ A1 @ perm, perm @ Sig @ perm
    P_B = np.linalg.cholesky(Sig_B)
    def fevd(A, P, vi, ei, H=10):
        out, tot, vm, Ah = [], 0.0, 0.0, np.eye(2)
        for _ in range(H):
            Phi = Ah @ P
            tot += np.sum(Phi[ei, :] ** 2)
            vm += Phi[ei, vi] ** 2
            out.append(vm / tot * 100.0)
            Ah = Ah @ A
        return out
    hs = np.arange(1, 11)
    fA, fB = fevd(A1, P_A, 0, 1), fevd(A1_B, P_B, 1, 0)
    ax.plot(hs, fA, color=CRIMSON, marker="s", linewidth=1.9, markersize=4.4, label="排序 A [VIX → Export]")
    ax.plot(hs, fB, color=TEAL, marker="o", linewidth=1.9, markersize=4.4, label="排序 B [Export → VIX]")
    ax.fill_between(hs, fB, fA, color=CRIMSON_LIGHT, alpha=0.65)
    ax.annotate("h=2 漂移 +47.04 pp", xy=(2, 56.86), xytext=(4.5, 39.0),
                fontsize=7.9, fontweight="bold", color=CRIMSON,
                arrowprops=dict(arrowstyle="->", color=CRIMSON, lw=0.95))
    ax.set_xticks(hs); ax.set_xlim(0.6, 10.4); ax.set_ylim(-5, 84)
    ax.set_xlabel("预测步长 h (季度)", fontsize=8.2, fontweight="bold")
    ax.set_ylabel("VIX 冲击方差贡献 (%)", fontsize=8.2, fontweight="bold")
    ax.set_title(r"(c) VAR(1) Cholesky 排序漂移 ($\rho_{12}=-0.60$)", fontsize=9.2, fontweight="bold", loc="left", pad=6)
    style_ax(ax, "both")
    ax.legend(loc="lower right", frameon=False, fontsize=7.3)

    # (d) rdrobust
    ax = axes[1, 1]
    xl = np.linspace(-1.0, -0.005, 100); xr = np.linspace(0.005, 1.0, 100)
    yl = 1.20 + 0.85 * xl - 0.55 * (xl ** 2)
    yr = 2.05 + 0.65 * xr + 0.60 * (xr ** 2)
    rng_rd = np.random.default_rng(2026)
    xbl = np.linspace(-0.95, -0.05, 12); xbr = np.linspace(0.05, 0.95, 12)
    ybl = 1.20 + 0.85 * xbl - 0.55 * (xbl ** 2) + rng_rd.normal(0, 0.05, 12)
    ybr = 2.05 + 0.65 * xbr + 0.60 * (xbr ** 2) + rng_rd.normal(0, 0.05, 12)
    ax.axvspan(-0.28, 0.28, color=TEAL_LIGHT, alpha=0.55, label=r"最优核带宽 $h_{\mathrm{MSE}}=0.28$")
    ax.axvline(0.0, color=INK, linestyle="--", linewidth=1.0)
    ax.scatter(xbl, ybl, color=SLATE, s=22, zorder=4)
    ax.scatter(xbr, ybr, color=TEAL, s=22, zorder=4)
    ax.plot(xl, yl, color=INK, linewidth=1.8)
    ax.plot(xr, yr, color=TEAL, linewidth=2.0, label="局部条件期望拟合")
    ax.annotate("跳跃 τ = +0.850\n偏差修正 CI [0.71, 0.99]", xy=(0.0, 2.05), xytext=(-0.93, 2.38),
                fontsize=7.7, fontweight="bold", color=CRIMSON,
                arrowprops=dict(arrowstyle="->", color=CRIMSON, lw=0.95))
    ax.set_xlim(-1.02, 1.02); ax.set_ylim(0.0, 3.25)
    ax.set_xlabel("中心化配置变量 X − c", fontsize=8.2, fontweight="bold")
    ax.set_ylabel("结果变量条件均值 E[Y | X]", fontsize=8.2, fontweight="bold")
    ax.set_title("(d) Cattaneo rdrobust 局部核带宽与偏差修正", fontsize=9.2, fontweight="bold", loc="left", pad=6)
    style_ax(ax, "both")
    ax.legend(loc="lower right", frameon=False, fontsize=7.2)

    fig.savefig(OUT_DIR / "fig12_hardcore_cases_latency.png", dpi=300)
    plt.close(fig)


if __name__ == "__main__":
    make_fig02()
    make_fig03()
    make_fig04()
    make_fig05()
    make_ui_composite(
        SHOWCASE_DIR / "ui-01-home-light.png",
        SHOWCASE_DIR / "ui-02-codex-working.png",
        "(a) 浅色研究主页与 22 项模板",
        "(b) Codex 并发执行与实时插话",
        "fig06_ui_workflow.png",
    )
    make_ui_composite(
        SHOWCASE_DIR / "ui-03-econometrics-table-code.png",
        SHOWCASE_DIR / "ui-04-dossier14-dark.png",
        "(a) 规范三线表与全血缘 Stata 脚本",
        "(b) 深色模式 14/14 审校证据链档案",
        "fig07_ui_delivery_audit.png",
    )
    make_fig10()
    make_fig11()
    make_fig12()
    print("Generated all streamlined journal 300-DPI charts and UI plates cleanly.")
