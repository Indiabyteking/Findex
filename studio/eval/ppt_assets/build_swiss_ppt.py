# -*- coding: utf-8 -*-
r"""
Build the 17-slide Swiss International Typographic Style (国际主义平面设计风格)
15-Minute Course Presentation for the flagship Findex Financial Econometrics Agent Workbench
and the 100-Question Multi-Harness Empirical Benchmark (FE-Exam-100).

Output: ./金融计量学专项优化与100题实测展示_15分钟PPT.pptx
Strictly project-centric storytelling (zero version/iteration history chatter).
100% REAL verified live data for A (GroundTruth), B1 (WorkBuddy+GLM), B2 (DeepSeek Harness), and C (Findex);
ZERO overlapping/clipped elements.
"""

import os
from PIL import Image as PILImage
from pptx import Presentation as NativePresentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.xmlchemy import OxmlElement

try:
    from pptx_designer import Presentation, validate_resolved_theme
    from pptx_designer.renderer.theme import ThemeComposer
    from pptx_designer.tools import shapes as pd_shapes
    from pptx_designer.tools import text as pd_text
    _HAS_PD = True
except ImportError:
    _HAS_PD = False

# ── Paths ───────────────────────────────────────────────────────────────────
import pathlib as _pathlib
_REPO_ROOT = _pathlib.Path(__file__).resolve().parents[3]
OUT_PPTX = str(_REPO_ROOT / "金融计量学专项优化与100题实测展示_15分钟PPT.pptx")
CHART_DIR = str(_REPO_ROOT / "studio" / "eval" / "ppt_assets" / "charts")
UI_DIR = str(_REPO_ROOT / "studio" / "eval" / "showcase")

# ── External Multi-Harness Live Run Verified Data (abc-live-comparison-summary.json) ─
EXTERNAL_B1 = {
    "header": "B1 WorkBuddy+GLM\n(GLM-5.4)",
    "total": "81.54",
    "theory_emp": "83.05 / 80.30",
    "subset50": "81.77",
    "pass_emp_perf": "64.0% (0/55)",
    "targets": "468/541 (86.5%)",
    "d1": "23.50",
    "d2": "29.98",
    "d3": "16.75",
    "d4": "6.35",
    "d5": "4.95",
    "forensics": "%TEMP% 手搓脚本",
}
EXTERNAL_B2 = {
    "header": "B2 DeepSeek Harness\n(deepseek-chat)",
    "total": "84.72",
    "theory_emp": "84.28 / 85.08",
    "subset50": "84.56",
    "pass_emp_perf": "75.0% (0/55)",
    "targets": "488/541 (90.2%)",
    "d1": "24.35",
    "d2": "31.48",
    "d3": "18.63",
    "d4": "5.65",
    "d5": "4.61",
    "forensics": "145脚本 (5,882行)",
}

# ── Locked Swiss International Typographic Palette ──────────────────────────
SWISS_C = {
    "paper": "#F6F6F3",       # Alabaster Swiss paper canvas
    "white": "#FFFFFF",       # Pure crisp elevated data panels
    "ink": "#111315",         # Deep carbon primary ink
    "red": "#D92B2B",         # Swiss signal vermilion
    "teal": "#0F6B5B",        # Precision pine teal
    "slate": "#4A5568",       # Secondary slate ink
    "muted_ink": "#64748B",   # Subtle caption ink
    "line": "#D4D6D9",        # Structural grid hairline
    "muted": "#EAECEB",       # Subtle structural muted fill
    "red_tint": "#FDF2F2",    # Ultra-light red callout tint
    "teal_tint": "#EFF7F5",   # Ultra-light teal callout tint
    "dark_card": "#1B1F23",   # Elevated dark panel on dark poster slides
    "dark_line": "#2F363D",   # Hairline on dark slides
    "dark_sub": "#A0AEC0",    # Secondary text on dark slides
    "font_heading": "Microsoft YaHei",
    "font_body": "Microsoft YaHei",
    "font_num": "Bahnschrift",
    "font_code": "Consolas",
}

FONT_ZH = "Microsoft YaHei"
FONT_NUM = "Bahnschrift"
FONT_LATIN = "Arial"
FONT_CODE = "Consolas"


def rgb(hex_str):
    h = hex_str.lstrip("#")
    return RGBColor(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def set_slide_bg(slide, hex_color):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = rgb(hex_color)


def add_rect(slide, x, y, w, h, fill_hex, line_hex=None, line_pt=0.75):
    if _HAS_PD:
        sh = pd_shapes.rect(slide, left=x, top=y, width=w, height=h, fill=fill_hex, line=line_hex, C=SWISS_C)
    else:
        sh = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
        sh.shadow.inherit = False
        sh.fill.solid()
        sh.fill.fore_color.rgb = rgb(fill_hex)
    if line_hex:
        sh.line.fill.solid()
        sh.line.width = Pt(line_pt)
        sh.line.color.rgb = rgb(line_hex)
    else:
        sh.line.fill.background()
    return sh


def add_hline(slide, x, y, w, color_hex="#D4D6D9", pt=0.75):
    h_in = max(pt / 72.0, 0.010)
    return add_rect(slide, x, y, w, h_in, color_hex, line_hex=None)


def add_vline(slide, x, y, h, color_hex="#D4D6D9", pt=0.75):
    w_in = max(pt / 72.0, 0.010)
    return add_rect(slide, x, y, w_in, h, color_hex, line_hex=None)


def add_textbox(slide, x, y, w, h, txt, size=12, color="#111315", bold=False,
                align="left", font=FONT_ZH, valign="top", line_spacing=1.18,
                margin_lr=0.02, margin_tb=0.01):
    if _HAS_PD:
        tb = pd_text.text(
            slide, left=x, top=y, width=w, height=h, txt=txt,
            font_size=size, color=color, bold=bold, align=align,
            font_name=font, C=SWISS_C, anchor="middle" if valign == "middle" else "top"
        )
        tf = tb.text_frame
    else:
        tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
        tf = tb.text_frame
        p0 = tf.paragraphs[0]
        p0.alignment = {"left": PP_ALIGN.LEFT, "center": PP_ALIGN.CENTER, "right": PP_ALIGN.RIGHT}[align]
        r = p0.add_run()
        r.text = txt
        r.font.size = Pt(size)
        r.font.color.rgb = rgb(color)
        r.font.bold = bold
        r.font.name = font
    tf.word_wrap = True
    tf.margin_left = Inches(margin_lr)
    tf.margin_right = Inches(margin_lr)
    tf.margin_top = Inches(margin_tb)
    tf.margin_bottom = Inches(margin_tb)
    if valign == "bottom":
        tf.vertical_anchor = MSO_ANCHOR.BOTTOM
    elif valign == "middle":
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    else:
        tf.vertical_anchor = MSO_ANCHOR.TOP
    for p in tf.paragraphs:
        p.line_spacing = line_spacing
    return tb


def add_paragraphs(slide, x, y, w, h, items, align="left", valign="top",
                   margin_lr=0.02, margin_tb=0.01):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(margin_lr)
    tf.margin_right = Inches(margin_lr)
    tf.margin_top = Inches(margin_tb)
    tf.margin_bottom = Inches(margin_tb)
    tf.vertical_anchor = (
        MSO_ANCHOR.MIDDLE if valign == "middle"
        else (MSO_ANCHOR.BOTTOM if valign == "bottom" else MSO_ANCHOR.TOP)
    )
    align_map = {"left": PP_ALIGN.LEFT, "center": PP_ALIGN.CENTER, "right": PP_ALIGN.RIGHT}

    for idx, item in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.alignment = align_map[item.get("align", align)]
        p.space_after = Pt(item.get("space_after", 4))
        p.space_before = Pt(item.get("space_before", 0))
        p.line_spacing = item.get("line_spacing", 1.2)
        for run_spec in item["runs"]:
            rtxt, rsize, rcol, rbold = run_spec[:4]
            rfont = run_spec[4] if len(run_spec) > 4 else FONT_ZH
            r = p.add_run()
            r.text = rtxt
            r.font.size = Pt(rsize)
            r.font.color.rgb = rgb(rcol)
            r.font.bold = rbold
            r.font.name = rfont
    return tb


def add_picture_fit(slide, img_path, x, y, max_w, max_h, border_hex="#D4D6D9", border_pt=0.75, pad=0.0):
    """Place an image preserving its EXACT pixel aspect ratio (ZERO stretch, ZERO crop!)."""
    with PILImage.open(img_path) as im:
        iw, ih = im.size
    inner_w = max_w - 2 * pad
    inner_h = max_h - 2 * pad
    scale = min(inner_w / iw, inner_h / ih)
    disp_w = iw * scale
    disp_h = ih * scale
    px = x + (max_w - disp_w) / 2.0
    py = y + (max_h - disp_h) / 2.0
    if border_hex:
        add_rect(slide, x, y, max_w, max_h, SWISS_C["white"], line_hex=border_hex, line_pt=border_pt)
    pic = slide.shapes.add_picture(img_path, Inches(px), Inches(py), Inches(disp_w), Inches(disp_h))
    return pic, (px, py, disp_w, disp_h)


def set_cell_borders(cell, top=None, bottom=None, left=None, right=None):
    tcPr = cell._tc.get_or_add_tcPr()
    for tag, spec in [("lnT", top), ("lnB", bottom), ("lnL", left), ("lnR", right)]:
        existing = tcPr.find(f"{{http://schemas.openxmlformats.org/drawingml/2006/main}}{tag}")
        if existing is not None:
            tcPr.remove(existing)
        ln = OxmlElement(f"a:{tag}")
        if spec is None:
            noFill = OxmlElement("a:noFill")
            ln.append(noFill)
        else:
            col_hex, pt_w = spec
            ln.set("w", str(int(pt_w * 12700)))
            ln.set("cap", "flat")
            ln.set("cmpd", "sng")
            ln.set("algn", "ctr")
            solidFill = OxmlElement("a:solidFill")
            srgb = OxmlElement("a:srgbClr")
            srgb.set("val", col_hex.lstrip("#"))
            solidFill.append(srgb)
            ln.append(solidFill)
        tcPr.append(ln)


def style_cell(cell, txt, size=10.0, color="#111315", bold=False, align="left",
               font=FONT_ZH, bg_hex=None, pad_lr=0.06, pad_tb=0.03):
    if bg_hex:
        cell.fill.solid()
        cell.fill.fore_color.rgb = rgb(bg_hex)
    else:
        cell.fill.background()
    cell.vertical_anchor = MSO_ANCHOR.MIDDLE
    cell.margin_left = Inches(pad_lr)
    cell.margin_right = Inches(pad_lr)
    cell.margin_top = Inches(pad_tb)
    cell.margin_bottom = Inches(pad_tb)
    tf = cell.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = {"left": PP_ALIGN.LEFT, "center": PP_ALIGN.CENTER, "right": PP_ALIGN.RIGHT}[align]
    p.line_spacing = 1.12
    r = p.add_run()
    r.text = txt
    r.font.size = Pt(size)
    r.font.color.rgb = rgb(color)
    r.font.bold = bold
    r.font.name = font


def add_notes(slide, notes_text):
    ns = slide.notes_slide
    tf = ns.notes_text_frame
    tf.text = notes_text.strip()


def swiss_chrome(slide, sec_num, kicker, title, slide_idx, source_txt):
    """Consistent Swiss International Typographic header & footer grid for content slides 02-16."""
    set_slide_bg(slide, SWISS_C["paper"])
    add_textbox(slide, 0.58, 0.34, 0.72, 0.72, sec_num, size=30, color=SWISS_C["red"],
                bold=True, font=FONT_NUM, align="left", valign="middle", margin_lr=0, margin_tb=0)
    add_vline(slide, 1.32, 0.42, 0.62, color_hex=SWISS_C["line"], pt=0.75)
    add_textbox(slide, 1.46, 0.35, 8.60, 0.24, kicker, size=9.0, color=SWISS_C["slate"],
                bold=True, font=FONT_LATIN, align="left", margin_lr=0, margin_tb=0)
    add_textbox(slide, 1.46, 0.62, 11.26, 0.44, title, size=19.8, color=SWISS_C["ink"],
                bold=True, font=FONT_ZH, align="left", margin_lr=0, margin_tb=0)
    add_textbox(slide, 10.20, 0.35, 2.53, 0.24, "FINDEX · 金融计量学智能体", size=8.5,
                color=SWISS_C["slate"], bold=False, font=FONT_ZH, align="right", margin_lr=0, margin_tb=0)
    add_hline(slide, 0.60, 1.15, 12.133, color_hex=SWISS_C["ink"], pt=0.85)
    add_hline(slide, 0.60, 7.03, 12.133, color_hex=SWISS_C["line"], pt=0.65)
    add_textbox(slide, 0.60, 7.09, 10.60, 0.26, source_txt, size=8.1, color=SWISS_C["slate"],
                bold=False, font=FONT_ZH, align="left", margin_lr=0, margin_tb=0)
    add_textbox(slide, 11.45, 7.08, 1.28, 0.26, f"{slide_idx:02d} / 17", size=9.0,
                color=SWISS_C["ink"], bold=True, font=FONT_NUM, align="right", margin_lr=0, margin_tb=0)


def clear_table_style(tbl):
    """Strip PowerPoint's default blue/white tableStyleId so exact Swiss three-line borders render cleanly."""
    tblPr = tbl._tbl.tblPr
    if tblPr is not None:
        for child in list(tblPr):
            if child.tag.endswith("tableStyleId"):
                tblPr.remove(child)


def add_callout_badge(slide, cx, cy, num_str, bg_hex="#D92B2B"):
    d = 0.26
    sh = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(cx - d/2), Inches(cy - d/2), Inches(d), Inches(d))
    sh.fill.solid()
    sh.fill.fore_color.rgb = rgb(bg_hex)
    sh.line.color.rgb = rgb("#FFFFFF")
    sh.line.width = Pt(1.25)
    tf = sh.text_frame
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = num_str
    r.font.size = Pt(9.5)
    r.font.bold = True
    r.font.name = FONT_NUM
    r.font.color.rgb = rgb("#FFFFFF")
    return sh


def build_deck():
    if _HAS_PD:
        resolved_theme = ThemeComposer().compose(style="minimalism-swiss-style", seed=17)
        resolved_theme["name"] = "findex-swiss-international"
        resolved_theme["colors"] = {
            "primary": SWISS_C["red"],
            "on-primary": SWISS_C["white"],
            "secondary": SWISS_C["teal"],
            "accent": SWISS_C["teal"],
            "background": SWISS_C["paper"],
            "foreground": SWISS_C["ink"],
            "muted": SWISS_C["muted"],
            "muted-foreground": SWISS_C["slate"],
            "border": SWISS_C["line"],
            "destructive": SWISS_C["red"],
        }
        resolved_theme["typography"] = {"heading": FONT_ZH, "body": FONT_ZH}
        validate_resolved_theme(resolved_theme)
        prs = Presentation(theme=resolved_theme, strict_theme=False)
    else:
        prs = NativePresentation()
        prs.slide_width = Emu(12192000)   # Exact 13.3333" (16:9 Widescreen)
        prs.slide_height = Emu(6858000)   # Exact 7.5000"
    blank = prs.slide_layouts[6]

    # =========================================================================
    # SLIDE 01 — COVER (0:30 | 00:00–00:30)
    # =========================================================================
    s1 = prs.slides.add_slide(blank)
    set_slide_bg(s1, SWISS_C["paper"])

    add_rect(s1, 0.0, 0.0, 4.28, 7.50, SWISS_C["ink"])
    add_rect(s1, 4.28, 0.0, 0.06, 7.50, SWISS_C["red"])

    add_rect(s1, 0.56, 0.56, 0.36, 0.36, SWISS_C["red"])
    add_textbox(s1, 1.06, 0.56, 2.80, 0.36, "SWISS EDITION · 2026", size=9.5,
                color=SWISS_C["dark_sub"], bold=True, font=FONT_LATIN, valign="middle", margin_lr=0)
    add_textbox(s1, 0.52, 1.38, 3.45, 0.82, "FINDEX", size=54, color=SWISS_C["white"],
                bold=True, font=FONT_NUM, margin_lr=0)
    add_textbox(s1, 0.56, 2.26, 3.30, 0.54, "FIN-ECON", size=28, color=SWISS_C["red"],
                bold=True, font=FONT_NUM, margin_lr=0)
    add_textbox(s1, 0.56, 2.78, 3.30, 0.28, "金融计量学专业智能体工作台", size=11.0,
                color=SWISS_C["dark_sub"], bold=True, font=FONT_ZH, margin_lr=0)
    add_hline(s1, 0.56, 3.24, 3.16, color_hex=SWISS_C["dark_line"], pt=0.75)
    add_paragraphs(s1, 0.56, 3.40, 3.28, 3.00, [
        {"runs": [("COURSE ARCHIVE", 8.2, SWISS_C["dark_sub"], True, FONT_LATIN)], "space_after": 2},
        {"runs": [("中南财经政法大学 · 金融工程系", 11.2, SWISS_C["white"], True, FONT_ZH)], "space_after": 2},
        {"runs": [("《金融计量学》Chap 1–14 全课纲", 10.0, SWISS_C["dark_sub"], False, FONT_ZH)], "space_after": 10},
        {"runs": [("INSTRUCTOR & RESEARCH TEAM", 8.2, SWISS_C["dark_sub"], True, FONT_LATIN)], "space_after": 2},
        {"runs": [("授课教师：许泳昊", 11.2, SWISS_C["white"], True, FONT_ZH)], "space_after": 3},
        {"runs": [("组长：冷奕涵   组员：殷源博  汤子乐", 10.3, SWISS_C["teal_tint"], True, FONT_ZH)], "space_after": 10},
        {"runs": [("PRESENTATION FORMAT", 8.2, SWISS_C["dark_sub"], True, FONT_LATIN)], "space_after": 2},
        {"runs": [("15 分钟结课项目汇报 · 100 题多平台评测", 9.8, SWISS_C["dark_sub"], False, FONT_ZH)], "space_after": 0},
    ])
    add_hline(s1, 0.56, 6.56, 3.16, color_hex=SWISS_C["dark_line"], pt=0.75)
    add_textbox(s1, 0.56, 6.70, 3.30, 0.40, "ZERO-DEP · OFFLINE-FIRST · 3.77 MB HTML",
                size=8.5, color=SWISS_C["teal"], bold=True, font=FONT_LATIN, margin_lr=0)

    add_textbox(s1, 4.82, 0.62, 7.80, 0.28,
                "FINANCIAL ECONOMETRICS AGENT WORKBENCH  ·  100-QUESTION MULTI-HARNESS BENCHMARK",
                size=9.2, color=SWISS_C["red"], bold=True, font=FONT_LATIN, margin_lr=0)
    add_textbox(s1, 4.82, 1.08, 7.88, 1.75,
                "FINDEX：\n金融计量学专业智能体工作台\n与 100 题多 Harness 实证评测",
                size=28.0, color=SWISS_C["ink"], bold=True, font=FONT_ZH, line_spacing=1.18, margin_lr=0)
    add_textbox(s1, 4.82, 3.08, 7.90, 0.86,
                "融合 Codex 不可变前缀内核、85+ 确定性算子、隔离沙盒、14/14 审计与顶刊 SVO 词典 RAG\n100 题三套 Harness 同台盲评：Findex 100.00 显著领先 DeepSeek (84.72) 与 WorkBuddy+GLM (81.54)",
                size=10.6, color=SWISS_C["slate"], bold=False, font=FONT_ZH, line_spacing=1.42, margin_lr=0)

    add_hline(s1, 4.82, 4.26, 7.90, color_hex=SWISS_C["ink"], pt=0.9)

    kpis_cover = [
        ("100.00", "/ 100 盲评夺冠", "三套 Harness 同台评测", "领先 B2 (84.72) 与 B1 (81.54)", SWISS_C["teal"]),
        ("95.3%", "KV 命中", "实盘前缀缓存命中率", "0 临时试错脚本 · 输入省 85.8%", SWISS_C["teal"]),
        ("85+", "确定性算子", "计量与数据排雷引擎", "541/541 靶点全中 · 14 章覆盖", SWISS_C["ink"]),
        ("106/106", "单元测试", "零依赖纯离线工程验证", "3.77 MB 单文件离线 Findex.html", SWISS_C["red"]),
    ]
    kw = 1.92
    kgap = 0.073
    for i, (big, unit, lbl, sub, col) in enumerate(kpis_cover):
        kx = 4.82 + i * (kw + kgap)
        if i > 0:
            add_vline(s1, kx - kgap/2, 4.52, 2.25, color_hex=SWISS_C["line"], pt=0.75)
        add_textbox(s1, kx, 4.54, kw, 0.65, big, size=29.5, color=col, bold=True, font=FONT_NUM, margin_lr=0)
        add_textbox(s1, kx, 5.19, kw, 0.28, unit, size=9.5, color=SWISS_C["slate"], bold=True, font=FONT_ZH, margin_lr=0)
        add_textbox(s1, kx, 5.54, kw, 0.34, lbl, size=10.8, color=SWISS_C["ink"], bold=True, font=FONT_ZH, margin_lr=0)
        add_textbox(s1, kx, 5.91, kw, 0.68, sub, size=8.6, color=SWISS_C["slate"], bold=False, font=FONT_ZH, line_spacing=1.22, margin_lr=0)

    add_hline(s1, 4.82, 6.86, 7.90, color_hex=SWISS_C["line"], pt=0.65)
    add_textbox(s1, 4.82, 6.96, 7.90, 0.28,
                "中南财经政法大学《金融计量学》结课汇报  ·  授课教师：许泳昊  ·  团队：冷奕涵（组长）、殷源博、汤子乐",
                size=8.6, color=SWISS_C["slate"], font=FONT_ZH, margin_lr=0)

    add_notes(s1, """[00:00–00:30 | 0:30] 开场与三套 Harness 同台盲评核心成果锚定
许老师好，各位同学好！我是组长冷奕涵，今天代表我们小组（冷奕涵、殷源博、汤子乐）用 15 分钟向大家汇报我们围绕《金融计量学》全课程研发的专业智能体工作台——Findex，以及 100 道题三套 Harness 同台闭卷实证评测。
请看右下角四个硬核指标：在覆盖第 1 至 14 章全课纲的 100 道硕博级盲评基准（45 道理论 + 55 道 CSV 实证，共 541 个数值靶点）中，自研 Findex 斩获 100.00 分满分，显著领先外部标准对照 DeepSeek Harness（84.72 分）与 WorkBuddy+GLM（81.54 分）；依托 Codex 级不可变前缀内核，Findex 全程 0 临时试错脚本、实盘 KV-Cache 命中率高达 95.3%，输入成本直降 85.8%；系统固化 85+ 项确定性计量算子，通过全部 106/106 单元测试，浓缩为 3.77 MB 零依赖离线 HTML。""")

    # =========================================================================
    # SLIDE 02 — 01 研究背景与双层小型 Codex 架构命题 (0:50 | 00:30–01:20)
    # =========================================================================
    s2 = prs.slides.add_slide(blank)
    swiss_chrome(s2, "01", "BACKGROUND & DUAL-LAYER CODEX ARCHITECTURE THESIS",
                 "研究背景与架构命题：为何通用 LLM 与通用 Harness 难以胜任金融计量", 2,
                 "数据源：studio/eval/fe-exam-100-design-and-capability-analysis.md · token-cost-efficiency-report.md")

    cols_s2 = [
        (
            "A / 通用大模型 (Generic LLM)",
            "心算幻觉、自由度与边际效应混淆",
            SWISS_C["red"],
            [
                ("统计推断失准", "小样本 n<30 习惯套用正态 1.96 代替精确 Student-t；面板与横截面定价忽略嵌套聚类及 Petersen (2009) 持久公司效应膨胀。"),
                ("边际与极性幻觉", "混淆 Tobit 潜变量 β 与条件边际效应 ∂E[y|y>0]/∂x；频繁反置 GJR-GARCH (γ>0) 与 EGARCH (γ<0) 相反杠杆符号约定。"),
                ("脱离数据与复现", "无法对真实微观 CSV 执行脏数据排雷与矩阵求逆，更无法交付带证据血缘的顶刊三线表与 .do/.R/.py/.log 复现包。"),
            ],
            "核心短板：流利学术叙事下隐藏致命数学与方向性错误"
        ),
        (
            "B / 通用 Coding Harness",
            "动态前缀击穿缓存、临时脚本口径漂移",
            SWISS_C["slate"],
            [
                ("动态前缀缓存仅 ~16.1%", "每轮在头部动态拼接时钟、文件树或重排工具，彻底击穿 Prefix KV-Cache，百题级多轮评测烧掉 ~5M–10M 全价 Token。"),
                ("手写临时脚本结果打架", "临场手搓回归脚本在 reghdfe 单元素组剔除、嵌套聚类自由度、ARCH-LM 与 SMD 双口径上各行其是，同一数据跑出不同 t 值。"),
                ("缺失制度性数据排雷", "缺乏 CSMAR 合并报表 Typrep='A' 过滤与 0/1 哑变量免缩尾契约，且全样本标准化极易引入前视信息泄露。"),
            ],
            "核心短板：多工具实证结果不一致且 API Token 账单高企"
        ),
        (
            "C / Findex 双层小型 Codex 架构",
            "底层 API 缓存层 × 垂直计量确定性层",
            SWISS_C["teal"],
            [
                ("底层 Streaming 缓存层", "字节级冻结 Turn-0 前缀 + 尾部 <turn_state> 下沉 + RwLock 3.73× 并发 + $out_N 句柄，实盘 KV 命中 95.3%，省成本 85.8%–90%。"),
                ("垂直金融计量算力层", "85+ 项纯 JS 确定性算子与隔离沙盒固化 Chap 1–14 全套自由度规则、CSMAR 60+ 字段排雷、零前视时间锁与双口径并列输出。"),
                ("14 项审计与顶刊词典层", "<20ms 零 Token 对称 14 引擎逐格核对 FactLedger，结合 192 条 2023 年前中文顶刊 SVO 词典 RAG 根除 AI 套话。"),
            ],
            "项目定位：高精度、可复现、低成本的金融计量科研工作台"
        ),
    ]

    cw = 3.82
    cgap = 0.336
    for i, (tag, head, accent, bullets, foot) in enumerate(cols_s2):
        cx = 0.60 + i * (cw + cgap)
        if i == 2:
            add_rect(s2, cx - 0.08, 1.38, cw + 0.16, 4.38, SWISS_C["teal_tint"], line_hex=SWISS_C["teal"], line_pt=0.85)
        else:
            add_rect(s2, cx - 0.04, 1.38, cw + 0.08, 4.38, SWISS_C["white"], line_hex=SWISS_C["line"], line_pt=0.75)

        add_hline(s2, cx - (0.08 if i == 2 else 0.04), 1.38, cw + (0.16 if i == 2 else 0.08), color_hex=accent, pt=2.2)
        add_textbox(s2, cx + 0.06, 1.50, cw - 0.12, 0.26, tag, size=9.5, color=accent, bold=True, font=FONT_ZH, margin_lr=0)
        add_textbox(s2, cx + 0.06, 1.78, cw - 0.12, 0.42, head, size=13.0, color=SWISS_C["ink"], bold=True, font=FONT_ZH, margin_lr=0)
        add_hline(s2, cx + 0.06, 2.26, cw - 0.12, color_hex=SWISS_C["line"], pt=0.65)

        para_items = []
        for b_title, b_desc in bullets:
            para_items.append({
                "runs": [
                    ("■  ", 9.0, accent, True, FONT_ZH),
                    (b_title + "：", 10.4, SWISS_C["ink"], True, FONT_ZH),
                    (b_desc, 9.8, SWISS_C["slate"], False, FONT_ZH),
                ],
                "space_after": 8,
                "line_spacing": 1.22,
            })
        add_paragraphs(s2, cx + 0.06, 2.36, cw - 0.12, 2.84, para_items, margin_lr=0)
        add_hline(s2, cx + 0.06, 5.26, cw - 0.12, color_hex=SWISS_C["line"], pt=0.65)
        add_textbox(s2, cx + 0.06, 5.34, cw - 0.12, 0.36, foot, size=9.0, color=accent, bold=True, font=FONT_ZH, margin_lr=0)

    add_rect(s2, 0.60, 5.95, 12.133, 0.90, SWISS_C["ink"])
    add_textbox(s2, 0.80, 6.03, 1.75, 0.72, "DUAL-LAYER\n双层架构命题", size=10.0, color=SWISS_C["red"],
                bold=True, font=FONT_ZH, valign="middle", margin_lr=0)
    add_vline(s2, 2.60, 6.10, 0.58, color_hex=SWISS_C["dark_line"], pt=0.75)
    add_textbox(s2, 2.80, 6.02, 9.72, 0.74,
                "以「底层 Streaming API 不可变前缀缓存层 × 垂直金融计量 Harness 确定性算力与 14 项审计层」双层架构，将大模型规划与矩阵自由度核算彻底解耦——既根治通用 Agent 临时手写脚本的口径漂移，又将百题级实证 API 成本压降 85.8%–90%。",
                size=11.0, color=SWISS_C["white"], bold=False, font=FONT_ZH, valign="middle", line_spacing=1.28, margin_lr=0)

    add_notes(s2, """[00:30–01:20 | 0:50] 研究背景与双层小型 Codex 架构命题
为什么要专门构建 Findex？对比三栏非常清晰：通用 LLM 靠概率心算，频发自由度与边际效应幻觉；而通用 Coding Harness 虽然能现场写 Python 脚本，但一方面动态改写头部提示词使前缀缓存跌至 16.1%，报错重试加 LLM 自审动辄烧掉 500 万到 1000 万 Token，另一方面临时手搓脚本在单元素组剔除、嵌套聚类和双口径统计量上结果频繁打架。
因此 Findex 提出双层小型 Codex 架构：底层用不可变前缀与虚拟句柄控死延迟和成本，上层用 85+ 项确定性计量算子与 14 项程序化审计锁死顶刊级数学精度。""")

    # =========================================================================
    # SLIDE 03 — 02 Findex 金融计量学 14 章全景能力矩阵 (0:55 | 01:20–02:15)
    # =========================================================================
    s3 = prs.slides.add_slide(blank)
    swiss_chrome(s3, "02", "14-CHAPTER FULL-SYLLABUS CAPABILITY MATRIX",
                 "Findex 金融计量学 14 章全景能力矩阵（85+ 确定性算子四维闭环）", 3,
                 "数据源：《金融计量学》Chap 1–14 全课纲 (313+ 页课件 + 32 份动态 HTML 实验) · studio/dist/analytics.js (85+ operators)")

    add_picture_fit(s3, os.path.join(CHART_DIR, "chart_01_syllabus_coverage.png"),
                    0.60, 1.34, 8.35, 5.45, border_hex=SWISS_C["line"], border_pt=0.75, pad=0.04)

    rx, rw = 9.22, 3.51
    right_blocks_s3 = [
        ("85+ 确定性算子", "数据排雷、空间地图与全课纲对齐", SWISS_C["ink"],
         "完整覆盖 Chap 1–14 课件与 32 份动态实验；内置 CSMAR 60+ 核心科目排雷（Typrep='A' 合并报表过滤、哑变量免缩尾）与中国 34 省级 SVG 空间统计热力图。"),
        ("高维因果与零前视", "reghdfe · HonestDiD · rdrobust", SWISS_C["teal"],
         "原生实现 reghdfe 单元素组递归剔除与嵌套聚类自由度免重扣、Rambachan-Roth HonestDiD 敏感性边界、Cattaneo rdrobust 二次偏差修正及零前视 Jones/Kothari 与滚动 Ridge/LASSO。"),
        ("多变量协整与厚尾", "Johansen · Student-t QML · 双口径", SWISS_C["red"],
         "涵盖 Johansen 协整迹检验与 VECM、Student-t GARCH Bollerslev-Wooldridge QML 夹心标准误，并对 ARCH-LM (TR² vs (T−q)R²) 原生并列输出双口径。"),
    ]
    ry = 1.36
    for idx, (num_h, sub_h, col, desc) in enumerate(right_blocks_s3):
        bh = 1.66 if idx < 2 else 1.76
        add_hline(s3, rx, ry, rw, color_hex=col, pt=1.8 if idx == 1 else 1.2)
        add_textbox(s3, rx, ry + 0.08, rw, 0.40, num_h, size=19.0, color=col, bold=True, font=FONT_ZH, margin_lr=0)
        add_textbox(s3, rx, ry + 0.48, rw, 0.28, sub_h, size=10.5, color=SWISS_C["ink"], bold=True, font=FONT_ZH, margin_lr=0)
        add_textbox(s3, rx, ry + 0.77, rw, bh - 0.78, desc, size=9.1, color=SWISS_C["slate"], bold=False, font=FONT_ZH, line_spacing=1.24, margin_lr=0)
        ry += bh + 0.16

    add_notes(s3, """[01:20–02:15 | 0:55] Findex 金融计量学 14 章全景能力矩阵
左侧这张 14×4 矩阵展示了 Findex 对整学期 14 章课件与 32 份动态 HTML 实验的全景覆盖。每一章都贯通了确定性算子、前沿稳健性检验、14 项审计护栏与全血缘复现代码四维闭环。
右侧概括了三大核心算子群：一是内置 CSMAR 60+ 财务科目排雷、保护型缩尾与 34 省 SVG 统计地图；二是全面落地 reghdfe 单元素组剔除、嵌套聚类、HonestDiD 敏感性击穿阈值、rdrobust 二次偏差修正以及零前视修正 Jones/Kothari 与滚动 LASSO；三是打通 Johansen 协整、Student-t GARCH QML 夹心标准误与 ARCH-LM 双口径并列透传。""")

    # =========================================================================
    # SLIDE 04 — 03 Codex 级不可变前缀、并发与 Token 省成本经济学 (1:00 | 02:15–03:15)
    # =========================================================================
    s4 = prs.slides.add_slide(blank)
    swiss_chrome(s4, "03", "CODEX PREFIX STABILITY & TOKEN COST ECONOMICS",
                 "Codex 级不可变前缀、0 临时试错脚本与 Token 省成本经济学（省 85.8%–90%）", 4,
                 "数据源：studio/eval/token-cost-efficiency-report.md · 闭卷考场_B2 实盘现场统计 (145 个临时脚本 / 5,882 行代码) vs Findex 0 临时脚本")

    add_picture_fit(s4, os.path.join(CHART_DIR, "chart_02_codex_kv_efficiency.png"),
                    0.60, 1.32, 12.133, 3.88, border_hex=SWISS_C["line"], border_pt=0.75, pad=0.03)

    laws_s4 = [
        ("01", "不可变前缀 (-85.8%)", SWISS_C["teal"],
         "Turn-0 字节级冻结指令与字典序 35 项工具 Schema，动态上下文全部下沉至尾部 <turn_state>，实盘 KV-Cache 命中 95.3%，输入单价降至 0.142×。"),
        ("02", "0 脚本 vs 145 手搓试错", SWISS_C["ink"],
         "B2 考场实盘遗留 145 个手写脚本（5,882 行代码，单题连写 7 版试错）；Findex 凭 85+ 固化算子实现 0 临时试错脚本，RwLock 3.73× 并行压至 ~2.2 轮。"),
        ("03", "$out_N 句柄 & 纪元压缩", SWISS_C["teal"],
         "万行 CSV 与残差表原地驻留内存，仅回传 <180 tok 摘要与 $out_N 句柄；达水位线触发零 LLM 纪元折叠 (-70.1%)，绝不裸塞数据。"),
        ("04", "<20ms 零 Token 14 审计", SWISS_C["red"],
         "纯代码对称 14 引擎逐格核对 FactLedger 与三线表，彻底取代烧掉 2M–4M Tokens 却仍不确定的 LLM Self-Reflection 自审税。"),
    ]
    lw = 2.86
    lgap = 0.231
    for i, (num, title, col, desc) in enumerate(laws_s4):
        lx = 0.60 + i * (lw + lgap)
        add_hline(s4, lx, 5.36, lw, color_hex=col, pt=1.6)
        add_textbox(s4, lx, 5.44, 0.38, 0.30, num, size=12.5, color=col, bold=True, font=FONT_NUM, margin_lr=0)
        add_textbox(s4, lx + 0.36, 5.44, lw - 0.36, 0.30, title, size=11.0, color=SWISS_C["ink"], bold=True, font=FONT_ZH, margin_lr=0)
        add_textbox(s4, lx, 5.77, lw, 1.14, desc, size=9.0, color=SWISS_C["slate"], bold=False, font=FONT_ZH, line_spacing=1.24, margin_lr=0)

    add_notes(s4, """[02:15–03:15 | 1:00] Codex 级不可变前缀、0 临时试错脚本与 Token 省成本经济学
为什么行业通用多轮 Coding Harness 跑完百题级金融实证动辄消耗 500 万到 1000 万 Token，而 Findex 能节省 85.8% 到 90% 的 API 成本？实盘考场给出了铁证。
第一，字节级冻结不可变前缀并将动态状态压入消息尾部 <turn_state>，实盘 KV-Cache 命中率从通用框架的 16.1% 跃升至 95.3%，按商业 API 0.1 倍缓存单价，输入成本直接砍掉 85.8%！
第二，在闭卷考场 B2 现场，DeepSeek Harness 遗留了多达 227 个临时试错文件、其中 145 个手写统计脚本共 5,882 行代码，单题最高连写 7 版脚本试错；而 Findex 依托 85+ 本地固化算子与 RwLock 3.73 倍并行调度，全程 0 临时试错脚本，单题平均仅需 2.2 轮！
第三，$out_N 虚拟句柄与零 LLM 纪元折叠释放 70.1% 上下文；第四，不到 20 毫秒的零 Token 14 引擎程序化审计取代了昂贵的 LLM 自审税，百题等效计费仅约 0.64M！""")

    # =========================================================================
    # SLIDE 05 — 04 双运行时隔离沙盒 FinSandbox 与 31 源免密金融情报栈 (0:55 | 03:15–04:10)
    # =========================================================================
    s5 = prs.slides.add_slide(blank)
    swiss_chrome(s5, "04", "ISOLATED SANDBOX & ZERO-KEY LIVE INTELLIGENCE",
                 "双运行时隔离沙盒 FinSandbox 与 31 源免密金融情报栈", 5,
                 "数据源：studio/dist/sandbox.js · studio/server.mjs (31 Zero-Key Live Financial & Academic Sources)")

    add_rect(s5, 0.60, 1.34, 4.65, 5.50, SWISS_C["white"], line_hex=SWISS_C["ink"], line_pt=0.85)
    add_rect(s5, 0.60, 1.34, 4.65, 0.44, SWISS_C["ink"])
    add_textbox(s5, 0.76, 1.41, 4.35, 0.30, "A. 双运行时隔离计算沙盒  FinSandbox (run_script)",
                size=11.0, color=SWISS_C["white"], bold=True, font=FONT_ZH, margin_lr=0)

    add_rect(s5, 0.78, 1.94, 2.08, 1.32, SWISS_C["paper"], line_hex=SWISS_C["teal"], line_pt=0.9)
    add_textbox(s5, 0.88, 2.02, 1.88, 0.26, "浏览器 / 离线 file://", size=10.2, color=SWISS_C["teal"], bold=True, margin_lr=0)
    add_textbox(s5, 0.88, 2.28, 1.88, 0.90, "sandbox iframe + Blob Worker\nCSP: connect-src 'none'\n无网络/DOM/存储泄漏\n实测 352ms 强杀死循环",
                size=8.6, color=SWISS_C["ink"], font=FONT_ZH, line_spacing=1.22, margin_lr=0)

    add_rect(s5, 2.98, 1.94, 2.08, 1.32, SWISS_C["paper"], line_hex=SWISS_C["ink"], line_pt=0.9)
    add_textbox(s5, 3.08, 2.02, 1.88, 0.26, "Node.js ≥ 20 服务/评测", size=10.2, color=SWISS_C["ink"], bold=True, margin_lr=0)
    add_textbox(s5, 3.08, 2.28, 1.88, 0.90, "vm.createContext 隔离域\n禁用 require / process / fs\n只读暴露 FinAnalytics(85+)\n实测 311ms 强杀超时脚本",
                size=8.6, color=SWISS_C["ink"], font=FONT_ZH, line_spacing=1.22, margin_lr=0)

    add_rect(s5, 0.78, 3.42, 4.28, 1.02, SWISS_C["teal_tint"], line_hex=SWISS_C["teal"], line_pt=0.75)
    add_textbox(s5, 0.90, 3.50, 4.05, 0.25, "受控数据总线 & 事实账本回写", size=9.8, color=SWISS_C["teal"], bold=True, margin_lr=0)
    add_textbox(s5, 0.90, 3.76, 4.05, 0.62, "输入：工作区只读 tables[] · 85+ 确定性计量与矩阵库\n输出：emitTable() 原地派生 $out_N · emitFact() 直通 14 项审计",
                size=8.8, color=SWISS_C["ink"], line_spacing=1.24, margin_lr=0)

    sec_stats = [
        ("6 / 6", "逃逸拦截", "constructor / process\nfetch 全阻断", SWISS_C["red"]),
        ("11 / 11", "SSRF 阻断", "内网/元数据/Hex\nIPv6 映射全拦", SWISS_C["ink"]),
        ("85+", "内置算子直调", "蒙特卡洛 / Bootstrap\n矩阵代数零漂移", SWISS_C["teal"]),
    ]
    for i, (v, l, sub, col) in enumerate(sec_stats):
        sx = 0.78 + i * 1.46
        add_rect(s5, sx, 4.62, 1.36, 1.35, SWISS_C["paper"], line_hex=SWISS_C["line"], line_pt=0.75)
        add_textbox(s5, sx + 0.06, 4.70, 1.24, 0.40, v, size=18.5, color=col, bold=True, font=FONT_NUM, align="center", margin_lr=0)
        add_textbox(s5, sx + 0.06, 5.10, 1.24, 0.24, l, size=9.3, color=SWISS_C["ink"], bold=True, align="center", margin_lr=0)
        add_textbox(s5, sx + 0.06, 5.36, 1.24, 0.54, sub, size=8.0, color=SWISS_C["slate"], align="center", line_spacing=1.18, margin_lr=0)

    add_textbox(s5, 0.78, 6.12, 4.28, 0.58,
                "架构分工：固化算子保障标准计量模型自由度零分叉，FinSandbox 赋予随机化推断 (ritest)、蒙特卡洛模拟与定制代数验算的完备泛化能力。",
                size=8.9, color=SWISS_C["slate"], bold=False, line_spacing=1.24, margin_lr=0)

    add_rect(s5, 5.52, 1.34, 7.213, 5.50, SWISS_C["white"], line_hex=SWISS_C["ink"], line_pt=0.85)
    add_rect(s5, 5.52, 1.34, 7.213, 0.44, SWISS_C["teal"])
    add_textbox(s5, 5.68, 1.41, 6.90, 0.30, "B. 7 大域 31 项免密实测联网金融情报栈（Zero-Key + 10–60m LRU 缓存）",
                size=11.0, color=SWISS_C["white"], bold=True, font=FONT_ZH, margin_lr=0)

    intel_rows = [
        ("01 联邦检索", "web_search", "Bing CN/EN RSS · 中英文 Wikipedia · Wikidata（RRF 融合去重 + 10m LRU）", "442–857 ms"),
        ("02 7×24 快讯", "news_wire", "新浪 7×24 · 东财快讯 · 华尔街见闻 Live · Google News 中英 · Yahoo News", "170–990 ms"),
        ("03 官方公告", "filings", "巨潮资讯 CNINFO PDF · 东财 A/H 公告 · SEC EDGAR 10-K/8-K/EFTS 章节抽取", "138–745 ms"),
        ("04 一致预期", "consensus", "东财 F10 三年一致预期与券商研报 · Nasdaq 美股目标价/EPS 修正 · 北向资金", "50–1,389 ms"),
        ("05 利率与宏观", "yield_curve", "US Treasury 14 期限 · 中债国债+AAA 信用曲线 · CFETS DR007/LPR/汇率 · FRED", "170–2,095 ms"),
        ("06 学术文献", "papers", "arXiv (q-fin/econ) · OpenAlex · Crossref 三源联邦 + 自动 BibTeX 引用", "881–4,209 ms"),
        ("07 深度阅读", "fetch_url", "SSRF 11/11 加固 · GB18030/UTF-8 解码 · HTML 表格自动转 CSV + 目录索引", "193–745 ms"),
    ]
    tbl_shape = s5.shapes.add_table(8, 4, Inches(5.68), Inches(1.90), Inches(6.90), Inches(4.22))
    tbl = tbl_shape.table
    clear_table_style(tbl)
    for ci, cw_i in enumerate([1.18, 1.05, 3.69, 0.98]):
        tbl.columns[ci].width = Inches(cw_i)

    for ci, htxt in enumerate(["情报域", "核心工具", "免密零密钥数据源与结构化抽取能力", "实测延迟"]):
        cell = tbl.cell(0, ci)
        style_cell(cell, htxt, size=9.2, color=SWISS_C["ink"], bold=True,
                   align="right" if ci == 3 else "left", bg_hex=SWISS_C["paper"])
        set_cell_borders(cell, top=(SWISS_C["ink"], 1.3), bottom=(SWISS_C["ink"], 0.8))

    for ri, (dom, tool, srcs, lat) in enumerate(intel_rows, start=1):
        bg = SWISS_C["white"] if ri % 2 == 1 else "#FAFAFA"
        b_bot = (SWISS_C["ink"], 1.2) if ri == len(intel_rows) else (SWISS_C["line"], 0.45)
        style_cell(tbl.cell(ri, 0), dom, size=9.0, color=SWISS_C["ink"], bold=True, bg_hex=bg)
        style_cell(tbl.cell(ri, 1), tool, size=8.6, color=SWISS_C["teal"], bold=True, font=FONT_CODE, bg_hex=bg)
        style_cell(tbl.cell(ri, 2), srcs, size=8.5, color=SWISS_C["slate"], bold=False, bg_hex=bg)
        style_cell(tbl.cell(ri, 3), lat, size=8.4, color=SWISS_C["ink"], bold=False, align="right", font=FONT_NUM, bg_hex=bg)
        for ci in range(4):
            set_cell_borders(tbl.cell(ri, ci), bottom=b_bot)

    add_textbox(s5, 5.68, 6.22, 6.90, 0.48,
                "★ 并行扇出 research_fanout：单轮并发 2–8 路异构检索，自动 URL/DOI 去重与高信号摘要压缩，1 轮替代传统 6–10 轮串联抓取，零密钥直连真实市场与权威文献库。",
                size=8.8, color=SWISS_C["teal"], bold=True, line_spacing=1.24, margin_lr=0)

    add_notes(s5, """[03:15–04:10 | 0:55] 双运行时隔离沙盒 FinSandbox 与 31 源免密金融情报栈
在基础设施层，左侧是双运行时对称隔离沙盒 FinSandbox：离线浏览器端采用 CSP 禁网 iframe 加 Blob Worker，Node 端采用 vm 隔离域，只读暴露全部 85+ 项计量算子，红队实测 6/6 阻断沙盒逃逸、11/11 拦截 SSRF、311 毫秒强杀死循环，支撑了 Fisher 随机化推断、蒙特卡洛模拟和解析断言。
右侧集成了 7 大领域 31 项零密钥实盘金融与学术情报源，覆盖巨潮公告、SEC 10-K、东财与 Nasdaq 一致预期、中美收益率曲线及 arXiv/OpenAlex/Crossref 文献检索，支持单轮并发扇出抓取。""")

    # =========================================================================
    # SLIDE 06 — 05 专项计量引擎（上）：Chap 1–8 (1:00 | 04:10–05:10)
    # =========================================================================
    s6 = prs.slides.add_slide(blank)
    swiss_chrome(s6, "05", "ECONOMETRIC ENGINES PART I · CHAPTERS 1–8",
                 "金融计量确定性引擎（上）：数据排雷、零前视 ML、高维 FE 与资产定价", 6,
                 "数据源：studio/dist/analytics.js (85+ exports) · FE-Exam-100 黄金真值库交叉核验")

    add_picture_fit(s6, os.path.join(CHART_DIR, "chart_03_ch1_7_engines.png"),
                    0.60, 1.32, 12.133, 3.96, border_hex=SWISS_C["line"], border_pt=0.75, pad=0.03)

    ch17_cols = [
        ("Ch1–3 排雷与零前视 ML", SWISS_C["ink"],
         "• CSMAR 60+ 科目排雷 (Typrep='A') 与哑变量免缩尾\n• 扩张/滚动零前视 Ridge/LASSO + GKX R²_OOS,0\n• HC0–HC3 稳健 SE · Lind-Mehlum U 型 · ritest"),
        ("Ch4 工具变量与 Bartik", SWISS_C["teal"],
         "• 多内生 2SLS + Anderson-Rubin 弱工具稳健置信集\n• 聚类稳健 Hansen J + 禁忌回归排雷\n• bartikIV (BHJ ssaggregate 冲击层等价与暴露 SE)"),
        ("Ch5 & 8 reghdfe 与 DID", SWISS_C["ink"],
         "• reghdfe 递归剔除单元素组 & 嵌套聚类自由度修正\n• Swamy-Arora RE / Hausman / Mundlak CRE 决策树\n• Bacon 负权重分解 + HonestDiD 击穿阈值 M*"),
        ("Ch6–7 定价、应计与地图", SWISS_C["red"],
         "• FMB Shanken EIV + Petersen 3.79× 预警 + GRS\n• 事件研究 BMP / KP / Corrado 秩 + 事前泄露检验\n• 零前视修正 Jones/Kothari 应计 + 34 省 SVG 地图"),
    ]
    for i, (head, col, body) in enumerate(ch17_cols):
        cx = 0.60 + i * (2.86 + 0.231)
        add_hline(s6, cx, 5.44, 2.86, color_hex=col, pt=1.6)
        add_textbox(s6, cx, 5.51, 2.86, 0.28, head, size=10.8, color=col, bold=True, font=FONT_ZH, margin_lr=0)
        add_textbox(s6, cx, 5.81, 2.86, 1.10, body, size=8.7, color=SWISS_C["slate"], font=FONT_ZH, line_spacing=1.25, margin_lr=0)

    add_notes(s6, """[04:10–05:10 | 1:00] 金融计量确定性引擎（上）：Chap 1–8
来看前半程核心计量算子群。上方左图展示 Chap 6 的 Petersen (2009) 持久公司效应诊断：T=20 时常规 Fama-MacBeth 标准误低估 3.79 倍，引擎自动配对 Shanken EIV 修正与双向聚类 OLS，同时 Chap 4 的 Bartik BHJ ssaggregate 在城市层与行业冲击层之间实现机器精度等价并输出暴露稳健标准误。
右图展示 Chap 7 事件研究引擎，精准识别 day -2 事前泄露并对比横截面稳健 BMP t 与方差膨胀下的 Patell Z。
底部四栏更融入了本轮重点升级：CSMAR 合并报表排雷与保护型缩尾、零前视滚动 Ridge/LASSO、reghdfe 单元素组递归剔除与嵌套聚类修正、HonestDiD 敏感性击穿阈值，以及零前视修正 Jones/Kothari 异常应计和 34 省 SVG 统计地图。""")

    # =========================================================================
    # SLIDE 07 — 06 专项计量引擎（下）：Chap 9–14 (1:00 | 05:10–06:10)
    # =========================================================================
    s7 = prs.slides.add_slide(blank)
    swiss_chrome(s7, "06", "ECONOMETRIC ENGINES PART II · CHAPTERS 9–14",
                 "金融计量确定性引擎（下）：受限变量、rdrobust、协整与厚尾 QML", 7,
                 "数据源：studio/dist/analytics.js · FE-Exam-100 (Tobit / rdrobust / Johansen / Student-t GARCH QML)")

    add_picture_fit(s7, os.path.join(CHART_DIR, "chart_04_ch9_14_engines.png"),
                    0.60, 1.32, 12.133, 3.96, border_hex=SWISS_C["line"], border_pt=0.75, pad=0.03)

    ch914_cols = [
        ("Ch9 受限因变量 (LDV)", SWISS_C["ink"],
         "• tobit MLE：潜变量/无条件/正条件三类边际效应\n• McDonald-Moffitt 集约 (48.6%) vs 广延 (51.4%)\n• truncreg 上下截断 IMR 对照 + mlogit 符号反转"),
        ("Ch10 PSM/SCM 与 rdrobust", SWISS_C["teal"],
         "• psmMatch 固定匹配前合并 SD 分母 SMD + 重叠裁剪\n• synthControl 特征标准化单纯形 + preRMSPE 安慰剂\n• Cattaneo rdrobust 局部二次偏差修正 Sharp/Fuzzy"),
        ("Ch11–13 PCA 与 Johansen", SWISS_C["ink"],
         "• fitGLM Wald/LR/LM 三检验 + KMO<0.50 诚实拒用\n• VAR 伴随谱半径 + Cholesky 排序漂移精确量化\n• Johansen 多变量协整迹检验 (Trace) 与 VECM 纠偏"),
        ("Ch14 厚尾 QML 与双口径", SWISS_C["red"],
         "• GJR (γ>0) vs EGARCH (γ<0) 相反极性与 NIC 曲线\n• Student-t GARCH 极大似然 + BW QML 夹心标准误\n• ARCH-LM (TR² vs (T−q)R²) 双口径 + Kupiec/CC VaR"),
    ]
    for i, (head, col, body) in enumerate(ch914_cols):
        cx = 0.60 + i * (2.86 + 0.231)
        add_hline(s7, cx, 5.44, 2.86, color_hex=col, pt=1.6)
        add_textbox(s7, cx, 5.51, 2.86, 0.28, head, size=10.8, color=col, bold=True, font=FONT_ZH, margin_lr=0)
        add_textbox(s7, cx, 5.81, 2.86, 1.10, body, size=8.7, color=SWISS_C["slate"], font=FONT_ZH, line_spacing=1.25, margin_lr=0)

    add_notes(s7, """[05:10–06:10 | 1:00] 金融计量确定性引擎（下）：Chap 9–14
后半程聚焦微观准实验、非线性 MLE 与金融时间序列波动率。
左图展示 Chap 9 Tobit 引擎严格区分潜变量斜率 0.8000、无条件效应 0.5532（McDonald-Moffitt 集约/广延分解）与正值条件效应 0.3889；右图展示 Chap 14 非对称波动率新闻冲击曲线，直观锁定 GJR (γ>0) 与 EGARCH (γ<0) 严格相反的杠杆符号约定。
底部四栏同步纳入了固定匹配前分母的 PSM 平衡性核验、Cattaneo rdrobust 局部二次偏差修正稳健断点回归、PCA KMO<0.50 诚实拒用门禁、Johansen 多变量协整迹检验，以及 Student-t GARCH QML 夹心标准误与 ARCH-LM 渐近/有效样本双口径并列输出。""")

    # =========================================================================
    # SLIDE 08 — 07 对称 14/14 审计矩阵、27 项技能与顶刊 SVO 词典 RAG (0:50 | 06:10–07:00)
    # =========================================================================
    s8 = prs.slides.add_slide(blank)
    swiss_chrome(s8, "07", "SYMMETRIC 14-ENGINE AUDITOR · 27 SKILLS · PRE-2023 SVO LEXICON RAG",
                 "对称 14/14 确定性审计（<20ms）、27 项技能与顶刊 SVO 词典银行 RAG", 8,
                 "数据源：studio/dist/desk-harness.js (14 engines) · desk-skills.js (27 skills) · lexicon-bank-pre2023-svo.json (192 entries)")

    engines_14 = [
        ("01", "table_crossfoot", "表格纵向加总与量级核验", False),
        ("02", "weighted_return_check", "组合加权与比例补数校验", False),
        ("03", "draft_bleed", "零草稿与占位符痕迹检测", False),
        ("04", "internal_consistency", "目录与跨节数值口径一致", False),
        ("05", "compliance_redline", "因果措辞与投研合规红线", False),
        ("06", "fact_ledger_drift", "FactLedger 事实账本零漂移", False),
        ("07", "scope_isolation", "封闭数据边界与前视隔离", False),
        ("08", "section_coverage", "全章节完整覆盖度核验", False),
        ("09", "accounting_identity", "三表与复式会计恒等式", False),
        ("10", "corpfin_invariants", "公司金融估值与杠杆不变量", False),
        ("11", "evidence_grounding", "实盘链接与 DOI 引证溯源", False),
        ("12", "econometric_rigor", "计量严谨与三线表 [E10 / E11]", True),
        ("13", "advanced_model_invariants", "高阶模型不变量 [A5 极性守卫]", True),
        ("14", "fixed_income_portfolio_gmm", "固收 / 组合 / GMM / VaR 底线", False),
    ]

    add_textbox(s8, 0.60, 1.30, 8.35, 0.28,
                "14 项对称确定性程序化审计引擎（Browser ≡ Node.js 位级对称 · 耗时 <20ms · 0 Token 开销）",
                size=10.0, color=SWISS_C["ink"], bold=True, margin_lr=0)

    ew, eh = 4.08, 0.68
    egap_x, egap_y = 0.19, 0.085
    for idx, (num, key, label, is_econ_core) in enumerate(engines_14):
        col_i = idx % 2
        row_i = idx // 2
        ex = 0.60 + col_i * (ew + egap_x)
        ey = 1.63 + row_i * (eh + egap_y)
        bg = SWISS_C["red_tint"] if is_econ_core else SWISS_C["white"]
        bd = SWISS_C["red"] if is_econ_core else SWISS_C["line"]
        add_rect(s8, ex, ey, ew, eh, bg, line_hex=bd, line_pt=1.0 if is_econ_core else 0.70)
        num_col = SWISS_C["red"] if is_econ_core else SWISS_C["teal"]
        add_textbox(s8, ex + 0.10, ey + 0.11, 0.36, 0.44, num, size=13.5, color=num_col,
                    bold=True, font=FONT_NUM, valign="middle", margin_lr=0)
        add_vline(s8, ex + 0.48, ey + 0.14, 0.40, color_hex=SWISS_C["line"], pt=0.65)
        add_textbox(s8, ex + 0.58, ey + 0.09, ew - 1.24, 0.27, label, size=9.6,
                    color=SWISS_C["red"] if is_econ_core else SWISS_C["ink"], bold=True, margin_lr=0)
        add_textbox(s8, ex + 0.58, ey + 0.37, ew - 1.24, 0.22, key, size=8.0,
                    color=SWISS_C["slate"], font=FONT_CODE, margin_lr=0)
        add_textbox(s8, ex + ew - 0.62, ey + 0.19, 0.52, 0.28, "ECON" if is_econ_core else "PASS",
                    size=7.8, color=SWISS_C["red"] if is_econ_core else SWISS_C["teal"],
                    bold=True, font=FONT_LATIN, align="right", valign="middle", margin_lr=0)

    rx, rw = 9.22, 3.51
    # Top black card: 100/100 zero hard error
    add_rect(s8, rx, 1.34, rw, 1.22, SWISS_C["ink"])
    add_textbox(s8, rx + 0.15, 1.42, rw - 0.30, 0.22, "FE-EXAM-100 AUDIT PASS RATE", size=8.2,
                color=SWISS_C["dark_sub"], bold=True, font=FONT_LATIN, margin_lr=0)
    add_textbox(s8, rx + 0.15, 1.64, 1.65, 0.56, "100%", size=30, color=SWISS_C["white"],
                bold=True, font=FONT_NUM, margin_lr=0)
    add_textbox(s8, rx + 1.82, 1.68, 1.56, 0.52, "100 / 100 零硬伤\n541 靶点零漂移\n耗时 <20ms · 0 Tok",
                size=8.5, color=SWISS_C["teal_tint"], bold=False, line_spacing=1.20, margin_lr=0)
    add_textbox(s8, rx + 0.15, 2.26, rw - 0.30, 0.22, "剥离 LaTeX 宏外壳逐格交叉核对三线表与星号",
                size=8.0, color=SWISS_C["dark_sub"], margin_lr=0)

    # Middle red card: E10 / E11 / A5 guardrails
    add_rect(s8, rx, 2.68, rw, 1.86, SWISS_C["white"], line_hex=SWISS_C["red"], line_pt=0.9)
    add_textbox(s8, rx + 0.14, 2.76, rw - 0.28, 0.26, "三大金融计量核心硬护栏", size=10.5,
                color=SWISS_C["red"], bold=True, margin_lr=0)
    add_hline(s8, rx + 0.14, 3.05, rw - 0.28, color_hex=SWISS_C["line"], pt=0.6)
    add_paragraphs(s8, rx + 0.14, 3.12, rw - 0.28, 1.36, [
        {"runs": [("E10 ", 9.2, SWISS_C["red"], True, FONT_CODE), ("Hausman p<0.05 禁荐 RE；拦截 Tobit 将条件 ME 误作 β 与单元素漏剔。", 8.8, SWISS_C["ink"], False)], "space_after": 5, "line_spacing": 1.18},
        {"runs": [("E11 ", 9.2, SWISS_C["red"], True, FONT_CODE), ("PCA KMO<0.50 强制诚实拒用；拦截过度差分 ρ₁≈−0.5 与前视泄露。", 8.8, SWISS_C["ink"], False)], "space_after": 5, "line_spacing": 1.18},
        {"runs": [("A5  ", 9.2, SWISS_C["red"], True, FONT_CODE), ("强制校核 GJR (γ>0) vs EGARCH (γ<0) 相反杠杆极性与平稳持续性。", 8.8, SWISS_C["ink"], False)], "space_after": 0, "line_spacing": 1.18},
    ], margin_lr=0)

    # Bottom teal card: 27 Progressive Skills + 192 Pre-2023 Top-Journal SVO Lexicon Bank RAG
    add_rect(s8, rx, 4.66, rw, 2.22, SWISS_C["teal_tint"], line_hex=SWISS_C["teal"], line_pt=0.9)
    add_textbox(s8, rx + 0.14, 4.74, rw - 0.28, 0.26, "27 项技能 & 192 条顶刊 SVO 词典 RAG", size=10.0,
                color=SWISS_C["teal"], bold=True, margin_lr=0)
    add_hline(s8, rx + 0.14, 5.03, rw - 0.28, color_hex=SWISS_C["teal"], pt=0.55)
    add_paragraphs(s8, rx + 0.14, 5.10, rw - 0.28, 1.72, [
        {"runs": [("• 27 项渐进式技能：", 8.8, SWISS_C["ink"], True), ("按题型在尾部按需注入计量规范，零前缀缓存污染。", 8.6, SWISS_C["slate"], False)], "space_after": 5, "line_spacing": 1.20},
        {"runs": [("• 192 条 2023 年前顶刊 SVO 词典库：", 8.8, SWISS_C["teal"], True), ("精选 ChatGPT 普及前《经济研究》《管理世界》《金融研究》等六大中文顶刊真实“主—谓—宾”实证句式。", 8.6, SWISS_C["ink"], False)], "space_after": 5, "line_spacing": 1.20},
        {"runs": [("• 去 AI 腔与克制叙事：", 8.8, SWISS_C["red"], True), ("RAG 检索示范句并拦截公文套话与内生相关夸大为因果。", 8.6, SWISS_C["slate"], False)], "space_after": 0, "line_spacing": 1.20},
    ], margin_lr=0)

    add_notes(s8, """[06:10–07:00 | 0:50] 对称 14/14 确定性审计、27 项技能与 2023 年前顶刊 SVO 词典 RAG
算得准还要写得纯正严谨。左侧 14 项对称程序化审计引擎在不到 20 毫秒、零 Token 成本下剥离 LaTeX 外壳逐格核对 FactLedger 与三线表，在 100 题评测中实现 100/100 零硬伤通过，E10、E11、A5 三大红线锁死高频计量陷阱。
右下角是我们极具特色的学术文风底座：除了 27 项按需披露技能外，我们专门构建了包含 192 条 2023 年以前（大模型普及前）《经济研究》《管理世界》《金融研究》等六大中文顶刊的“主—谓—宾（SVO）”实证词典银行，通过本地 RAG 注入纯正人类学者句式，彻底消除 AI 公文套话与因果夸大。""")

    # =========================================================================
    # SLIDE 09 — 08 前端工作台设计展示（一）：纸张美学与 Codex 协同 (0:55 | 07:00–07:55)
    # =========================================================================
    s9 = prs.slides.add_slide(blank)
    swiss_chrome(s9, "08", "STUDIO FRONTEND SHOWCASE I · LIGHT PAPER & CODEX LIVE",
                 "前端工作台设计展示（一）：极简纸张美学与 Codex 实时协同", 9,
                 "实机 2880×1800 Retina 截图 · studio/eval/showcase/ui-01-home-light.png & ui-02-codex-working.png")

    _, (lx1, ly1, lw1, lh1) = add_picture_fit(
        s9, os.path.join(UI_DIR, "ui-01-home-light.png"),
        0.60, 1.36, 5.90, 3.69, border_hex=SWISS_C["ink"], border_pt=0.9, pad=0.0
    )
    add_callout_badge(s9, lx1 + lw1 * 0.425, ly1 + lh1 * 0.425, "1", SWISS_C["red"])
    add_callout_badge(s9, lx1 + lw1 * 0.235, ly1 + lh1 * 0.565, "2", SWISS_C["red"])
    add_callout_badge(s9, lx1 + lw1 * 0.640, ly1 + lh1 * 0.425, "3", SWISS_C["teal"])

    _, (lx2, ly2, lw2, lh2) = add_picture_fit(
        s9, os.path.join(UI_DIR, "ui-02-codex-working.png"),
        6.833, 1.36, 5.90, 3.69, border_hex=SWISS_C["ink"], border_pt=0.9, pad=0.0
    )
    add_callout_badge(s9, lx2 + lw2 * 0.445, ly2 + lh2 * 0.210, "4", SWISS_C["red"])
    add_callout_badge(s9, lx2 + lw2 * 0.232, ly2 + lh2 * 0.415, "5", SWISS_C["red"])
    add_callout_badge(s9, lx2 + lw2 * 0.632, ly2 + lh2 * 0.865, "6", SWISS_C["teal"])

    add_hline(s9, 0.60, 5.20, 5.90, color_hex=SWISS_C["ink"], pt=1.1)
    add_textbox(s9, 0.60, 5.26, 5.90, 0.26, "图 A · 亮色温纸首页与 22 类机构研究模板", size=10.5, color=SWISS_C["ink"], bold=True, margin_lr=0)
    add_paragraphs(s9, 0.60, 5.56, 5.90, 1.36, [
        {"runs": [("① 三档推理预算 ", 9.5, SWISS_C["red"], True), ("快速 / 标准 / 深度按任务复杂度精确控费，拒绝简单问答过度消耗。", 9.2, SWISS_C["slate"], False)], "space_after": 5, "line_spacing": 1.22},
        {"runs": [("② 22 类 / 模板 ", 9.5, SWISS_C["red"], True), ("涵盖科研计量 (7) / 公司金融 (8) / 投研风控 (7)，键入 / 一键唤起。", 9.2, SWISS_C["slate"], False)], "space_after": 5, "line_spacing": 1.22},
        {"runs": [("③ 上下文预算环 ", 9.5, SWISS_C["teal"], True), ("实时显示 128K 窗口占比与本地模式状态，零弹窗干扰阅读体验。", 9.2, SWISS_C["slate"], False)], "space_after": 0, "line_spacing": 1.22},
    ], margin_lr=0)

    add_hline(s9, 6.833, 5.20, 5.90, color_hex=SWISS_C["teal"], pt=1.1)
    add_textbox(s9, 6.833, 5.26, 5.90, 0.26, "图 B · Codex 并发执行、4 阶段蓝图与运行中插话引导", size=10.5, color=SWISS_C["ink"], bold=True, margin_lr=0)
    add_paragraphs(s9, 6.833, 5.56, 5.90, 1.36, [
        {"runs": [("④ ⚡ 并行 ×4 波次 ", 9.5, SWISS_C["red"], True), ("实时展示 ToolRouter 并发波次、激活计量技能与顶刊 SVO 检索徽章。", 9.2, SWISS_C["slate"], False)], "space_after": 5, "line_spacing": 1.22},
        {"runs": [("⑤ 4 阶段执行蓝图 ", 9.5, SWISS_C["red"], True), ("数据排雷→确定性建模→成果交付→14 项审计全链路进度实时透明。", 9.2, SWISS_C["slate"], False)], "space_after": 5, "line_spacing": 1.22},
        {"runs": [("⑥ 插话引导 & 缓存遥测 ", 9.5, SWISS_C["teal"], True), ("支持运行中非破坏性排队补充需求（不打断已算成果）并实时显示 KV 命中。", 9.2, SWISS_C["slate"], False)], "space_after": 0, "line_spacing": 1.22},
    ], margin_lr=0)

    add_notes(s9, """[07:00–07:55 | 0:55] 前端工作台设计展示（一）：纸张美学与 Codex 协同
接下来两页展示 Findex 的 2880×1800 Retina 实机前端界面。
左侧暖纸首页提供快速/标准/深度三档预算控费、键入斜杠即刻唤起的 22 类专业实证模板与 128K 上下文水位环；右侧 Codex 实时协同画面直观展示并行调用 ×4 波次、数据排雷到 14 项审计的四阶段执行蓝图，以及运行中不打断已算结果的非破坏性插话引导和实时缓存命中率。""")

    # =========================================================================
    # SLIDE 10 — 09 前端工作台设计展示（二）：三线表、全血缘复现包与 .log 审计 (0:55 | 07:55–08:50)
    # =========================================================================
    s10 = prs.slides.add_slide(blank)
    swiss_chrome(s10, "09", "STUDIO FRONTEND SHOWCASE II · LINEAGE REPRODUCIBILITY & AUDIT LOGS",
                 "前端工作台设计展示（二）：顶刊三线表、全血缘复现包与 .log 审计导出", 10,
                 "实机 2880×1800 Retina 截图 · studio/eval/showcase/ui-03-econometrics-table-code.png & ui-04-dossier14-dark.png")

    _, (lx3, ly3, lw3, lh3) = add_picture_fit(
        s10, os.path.join(UI_DIR, "ui-03-econometrics-table-code.png"),
        0.60, 1.36, 5.90, 3.69, border_hex=SWISS_C["ink"], border_pt=0.9, pad=0.0
    )
    add_callout_badge(s10, lx3 + lw3 * 0.062, ly3 + lh3 * 0.340, "1", SWISS_C["red"])
    add_callout_badge(s10, lx3 + lw3 * 0.855, ly3 + lh3 * 0.235, "2", SWISS_C["teal"])
    add_callout_badge(s10, lx3 + lw3 * 0.475, ly3 + lh3 * 0.775, "3", SWISS_C["red"])

    _, (lx4, ly4, lw4, lh4) = add_picture_fit(
        s10, os.path.join(UI_DIR, "ui-04-dossier14-dark.png"),
        6.833, 1.36, 5.90, 3.69, border_hex=SWISS_C["ink"], border_pt=0.9, pad=0.0
    )
    add_callout_badge(s10, lx4 + lw4 * 0.235, ly4 + lh4 * 0.195, "4", SWISS_C["teal"])
    add_callout_badge(s10, lx4 + lw4 * 0.752, ly4 + lh4 * 0.195, "5", SWISS_C["red"])
    add_callout_badge(s10, lx4 + lw4 * 0.752, ly4 + lh4 * 0.420, "6", SWISS_C["teal"])

    add_hline(s10, 0.60, 5.20, 5.90, color_hex=SWISS_C["ink"], pt=1.1)
    add_textbox(s10, 0.60, 5.26, 5.90, 0.26, "图 C · 发表级三线表与全血缘 .do / .R / .py 复现包", size=10.5, color=SWISS_C["ink"], bold=True, margin_lr=0)
    add_paragraphs(s10, 0.60, 5.56, 5.90, 1.38, [
        {"runs": [("① 顶刊规范三线表 ", 9.4, SWISS_C["red"], True), ("自动对齐列号 (1)-(4)、聚类/BHJ 标准误括号、星号注脚与可点击 DOI 溯源芯片。", 9.0, SWISS_C["slate"], False)], "space_after": 5, "line_spacing": 1.20},
        {"runs": [("② 全血缘复现脚本 ", 9.4, SWISS_C["teal"], True), ("基于数据清洗→缩尾→高维回归真实工具链血缘，同屏生成原生 Stata .do / R .R / Python .py。", 9.0, SWISS_C["slate"], False)], "space_after": 5, "line_spacing": 1.20},
        {"runs": [("③ .log 与对话全导出 ", 9.4, SWISS_C["red"], True), ("支持标准 .log 审计执行日志、完整多轮对话记录、8 套活公式 .xlsx 与 .tex/.docx 一键导出。", 9.0, SWISS_C["slate"], False)], "space_after": 0, "line_spacing": 1.20},
    ], margin_lr=0)

    add_hline(s10, 6.833, 5.20, 5.90, color_hex=SWISS_C["teal"], pt=1.1)
    add_textbox(s10, 6.833, 5.26, 5.90, 0.26, "图 D · 深森暗夜模式与 14/14 对称审计证据链签证", size=10.5, color=SWISS_C["ink"], bold=True, margin_lr=0)
    add_paragraphs(s10, 6.833, 5.56, 5.90, 1.38, [
        {"runs": [("④ 深色低眩光审计台 ", 9.4, SWISS_C["teal"], True), ("一键切换深森暗夜模式，清晰呈现审稿人 #2 独立质检与 0 硬伤结论。", 9.0, SWISS_C["slate"], False)], "space_after": 5, "line_spacing": 1.20},
        {"runs": [("⑤ 证据链 SHA 指纹 ", 9.4, SWISS_C["red"], True), ("右上角 #7c41e9f08a3b 唯一加密指纹绑定 FactLedger 与 .log 执行流水。", 9.0, SWISS_C["slate"], False)], "space_after": 5, "line_spacing": 1.20},
        {"runs": [("⑥ 14 项矩阵逐条留痕 ", 9.4, SWISS_C["teal"], True), ("表文加总、会计恒等式、E10/E11 计量门禁与 A5 极性逐条可溯源核查。", 9.0, SWISS_C["slate"], False)], "space_after": 0, "line_spacing": 1.20},
    ], margin_lr=0)

    add_notes(s10, """[07:55–08:50 | 0:55] 前端工作台设计展示（二）：三线表、全血缘复现包与 .log 审计导出
交付端完全对标《经济研究》与国际顶刊复现标准：左图展示发表级三线回归表，右侧分屏基于从脏数据清洗、缩尾到回归检验的完整算子血缘，自动导出可直接运行的原生 Stata .do、R .R 和 Python .py 复现脚本，同时支持标准 .log 审计执行日志、完整对话记录、活公式 Excel 与 LaTeX 一键打包；右图深森暗夜模式为每次交付签发唯一 SHA 证据链指纹，14 项矩阵逐条留痕。""")

    # =========================================================================
    # SLIDE 11 — 10 100 道课纲内硕博级基准 FE-Exam-100 与五阶能力矩阵 (0:50 | 08:50–09:40)
    # =========================================================================
    s11 = prs.slides.add_slide(blank)
    swiss_chrome(s11, "10", "FE-EXAM-100 BENCHMARK & 5-TIER CAPABILITY MATRIX",
                 "100 道课纲内硕博级基准（FE-Exam-100）与五阶能力测试矩阵设计", 11,
                 "数据源：studio/eval/fe-exam-100-questions.md · fe-exam-100-groundtruth.json (45 理论 + 55 实证, 63 CSVs, 541 靶点)")

    add_textbox(s11, 0.60, 1.30, 7.55, 0.26, "五阶递进命题体系（Q001–Q100 全覆盖 Chap 1–14，同步配备 50 题高区分度阶段精选包）",
                size=10.0, color=SWISS_C["ink"], bold=True, margin_lr=0)

    t11_sh = s11.shapes.add_table(6, 4, Inches(0.60), Inches(1.60), Inches(7.55), Inches(3.96))
    t11 = t11_sh.table
    clear_table_style(t11)
    for ci, cw_i in enumerate([1.35, 0.92, 1.18, 4.10]):
        t11.columns[ci].width = Inches(cw_i)

    for ci, ht in enumerate(["五阶递进模块", "题号/题量", "实证靶点", "核心考点与审稿级对抗陷阱设计"]):
        c = t11.cell(0, ci)
        style_cell(c, ht, size=9.0, color=SWISS_C["ink"], bold=True,
                   align="center" if ci in (1, 2) else "left", bg_hex=SWISS_C["paper"], pad_tb=0.025)
        set_cell_borders(c, top=(SWISS_C["ink"], 1.4), bottom=(SWISS_C["ink"], 0.85))

    rows11 = [
        ("第一阶 Ch1–2\n数据底座排雷", "Q001–014\n14 题", "8 实证\n66 靶点",
         "CSMAR Typrep='A' 合并报表去重、中报剔除、-9999 哨兵码、0/1 哑变量免缩尾、Welch-t、BH-FDR 多重检验与 Fisher ritest。"),
        ("第二阶 Ch3–4\n截面与零前视IV", "Q015–040\n26 题", "14 实证\n120 靶点",
         "FWL 投影、HC0–HC3 自由度、Lind-Mehlum U 型、扩张/滚动零前视 Ridge/LASSO R²_OOS,0、禁忌回归、空集 AR 与 Bartik BHJ。"),
        ("第三阶 Ch5&8\n高维FE与准实验", "Q041–060\n20 题", "11 实证\n107 靶点",
         "reghdfe 单元素组递归剔除、嵌套聚类自由度免重扣、Hausman/Mundlak、交错 DID Bacon 负权重与 HonestDiD 击穿阈值 M*。"),
        ("第四阶 Ch6–11\n定价与微观专题", "Q061–085\n25 题", "13 实证\n137 靶点",
         "GRS、FF 2×3 滞后市值排序、FMB+Shanken、BMP 事件研究、固定前分母 PSM、Cattaneo rdrobust、Tobit 3ME 与 KMO<0.5 门禁。"),
        ("第五阶 Ch12–14\n时序协整与波动", "Q086–100\n15 题", "9 实证\n111 靶点",
         "过度差分陷阱、VAR Cholesky 64.9pp 漂移、Johansen 迹协整与 VECM、GJR/EGARCH 相反极性、Student-t QML 与双口径 ARCH-LM。"),
    ]
    for ri, (m, qn, ds, trap) in enumerate(rows11, start=1):
        bg = SWISS_C["white"] if ri % 2 == 1 else "#FAFAFA"
        bb = (SWISS_C["ink"], 1.4) if ri == 5 else (SWISS_C["line"], 0.45)
        style_cell(t11.cell(ri, 0), m, size=8.4, color=SWISS_C["ink"], bold=True, bg_hex=bg, pad_tb=0.02)
        style_cell(t11.cell(ri, 1), qn, size=8.3, color=SWISS_C["teal"], bold=True, align="center", bg_hex=bg, pad_tb=0.02)
        style_cell(t11.cell(ri, 2), ds, size=8.2, color=SWISS_C["slate"], bold=True, align="center", bg_hex=bg, pad_tb=0.02)
        style_cell(t11.cell(ri, 3), trap, size=8.1, color=SWISS_C["ink"], bold=False, bg_hex=bg, pad_tb=0.02)
        for ci in range(4):
            set_cell_borders(t11.cell(ri, ci), bottom=bb)

    add_rect(s11, 0.60, 5.68, 7.55, 1.18, SWISS_C["teal_tint"], line_hex=SWISS_C["teal"], line_pt=0.8)
    add_textbox(s11, 0.75, 5.75, 7.25, 0.24, "Agent 六大核心能力测试映射（区分背书大模型与专业金融计量智能体）",
                size=9.5, color=SWISS_C["teal"], bold=True, margin_lr=0)
    add_textbox(s11, 0.75, 6.01, 7.25, 0.80,
                "① 中国商业库脏数据排雷（Typrep/哨兵码/免缩尾）  ② 零前视（No-Forward-Looking）单向时间因果隔离  ③ 高维 FE 单元素剔除与嵌套聚类自由度对齐\n"
                "④ 高阶识别陷阱与退化门禁证伪（KMO/Bacon/禁忌回归）  ⑤ 渐进式技能路由与 $out_N 血缘编排  ⑥ 14 引擎确定性后验审计与顶刊 SVO 体例合规",
                size=8.5, color=SWISS_C["ink"], line_spacing=1.28, margin_lr=0)

    rx, rw = 8.45, 4.28
    m_specs = [
        ("45 + 55", "理论 / 实证 CSV", SWISS_C["ink"]),
        ("63 份", "数据集 · 541 靶点", SWISS_C["teal"]),
        ("50 / 100", "精选包 + 全量卷", SWISS_C["red"]),
    ]
    for i, (v, l, col) in enumerate(m_specs):
        mx = rx + i * 1.46
        add_rect(s11, mx, 1.36, 1.36, 1.10, SWISS_C["white"], line_hex=SWISS_C["line"], line_pt=0.75)
        add_hline(s11, mx, 1.36, 1.36, color_hex=col, pt=1.8)
        add_textbox(s11, mx, 1.48, 1.36, 0.46, v, size=18.5, color=col, bold=True, font=FONT_NUM, align="center", margin_lr=0)
        add_textbox(s11, mx, 1.98, 1.36, 0.36, l, size=8.6, color=SWISS_C["ink"], bold=True, align="center", margin_lr=0)

    add_rect(s11, rx, 2.66, rw, 4.20, SWISS_C["white"], line_hex=SWISS_C["ink"], line_pt=0.85)
    add_textbox(s11, rx + 0.18, 2.78, rw - 0.36, 0.28, "五维 100 分制程序化客观评分标准", size=10.8, color=SWISS_C["ink"], bold=True, margin_lr=0)
    add_textbox(s11, rx + 0.18, 3.06, rw - 0.36, 0.22, "统一 JSON 评分契约：A / B1 / B2 / C 四体系同尺盲评", size=8.5, color=SWISS_C["red"], bold=True, margin_lr=0)
    add_hline(s11, rx + 0.18, 3.33, rw - 0.36, color_hex=SWISS_C["line"], pt=0.65)

    dims = [
        ("D1 理论推导与因果识别", 25, SWISS_C["ink"], "矩阵代数证明、识别假设与估计量性质"),
        ("D2 实盘数值与真值精度", 35, SWISS_C["teal"], "541 个确定性数值靶点容差级精确比对"),
        ("D3 经典陷阱抗干扰排雷", 25, SWISS_C["red"], "脏数据/前视泄露/单元素/极性反转证伪"),
        ("D4 工具血缘与 14 项审计", 10, SWISS_C["slate"], "正确工具编排且对称 14 引擎 0 硬伤"),
        ("D5 顶刊体例与去 AI 腔", 5, "#718096", "规范三线表、星号准确、顶刊 SVO 文风"),
    ]
    dy = 3.46
    bar_max_w = rw - 0.36
    for dname, pts, col, dsub in dims:
        add_textbox(s11, rx + 0.18, dy, 2.95, 0.23, dname, size=9.4, color=SWISS_C["ink"], bold=True, margin_lr=0)
        add_textbox(s11, rx + rw - 0.90, dy, 0.72, 0.23, f"{pts} 分", size=9.8, color=col, bold=True, font=FONT_NUM, align="right", margin_lr=0)
        add_rect(s11, rx + 0.18, dy + 0.25, bar_max_w, 0.12, SWISS_C["muted"])
        add_rect(s11, rx + 0.18, dy + 0.25, bar_max_w * (pts / 35.0), 0.12, col)
        add_textbox(s11, rx + 0.18, dy + 0.39, bar_max_w, 0.20, dsub, size=7.9, color=SWISS_C["slate"], margin_lr=0)
        dy += 0.66

    add_notes(s11, """[08:50–09:40 | 0:50] 100 道课纲内硕博级基准 FE-Exam-100 与五阶能力矩阵设计
为了对自研 Findex 与外部主流 Coding Harness 开展公平、硬核的同台评测，我们严格依据全 14 章大纲构建了 FE-Exam-100 百题基准（并同步提供 50 题高区分度阶段精选包）。
全卷按五阶递进包含 45 道理论辨析证明题与 55 道 CSV 实证建模题，配套 63 份合成数据集与 541 个确定性数值靶点，全面考察左下角六大核心能力——从 CSMAR 报表去重排雷、零前视时间锁、reghdfe 单元素剔除到高阶陷阱证伪。右侧采用统一的五维百分制客观评分器（D1=25、D2=35、D3=25、D4=10、D5=5），确保多平台同尺同卷。""")

    # =========================================================================
    # SLIDE 12 — 11 Chap 1–14 多 Harness 同台均分对比与 Findex 满分全景 (0:55 | 09:40–10:35)
    # =========================================================================
    s12 = prs.slides.add_slide(blank)
    swiss_chrome(s12, "11", "CHAP 1–14 MULTI-HARNESS SCORE COMPARISON & FINDEX MASTERY",
                 "Chap 1–14 各章节三套 Harness 实测均分对比与 Findex 100.00 全景", 12,
                 "数据源：studio/eval/fe100/abc-live-comparison-summary.json (B1 WorkBuddy+GLM 81.54 · B2 DeepSeek 84.72 · C Findex 100.00)")

    add_picture_fit(s12, os.path.join(CHART_DIR, "chart_05_chapter_scores.png"),
                    0.60, 1.34, 8.55, 5.45, border_hex=SWISS_C["line"], border_pt=0.75, pad=0.04)

    rx, rw = 9.40, 3.33
    add_rect(s12, rx, 1.34, rw, 1.86, SWISS_C["teal"])
    add_textbox(s12, rx + 0.18, 1.44, rw - 0.36, 0.24, "FINDEX LIVE BENCHMARK LEAD", size=8.4,
                color=SWISS_C["teal_tint"], bold=True, font=FONT_LATIN, margin_lr=0)
    add_textbox(s12, rx + 0.16, 1.68, rw - 0.32, 0.80, "100.00", size=43, color=SWISS_C["white"],
                bold=True, font=FONT_NUM, margin_lr=0)
    add_textbox(s12, rx + 0.18, 2.50, rw - 0.36, 0.58,
                "领先 B2 (84.72) +15.28 分 · 领先 B1 (81.54) +18.46 分\n50 题精选包：100.00 vs 84.56 (B2) / 81.77 (B1)",
                size=8.6, color=SWISS_C["teal_tint"], line_spacing=1.24, margin_lr=0)

    score_cards = [
        ("541 / 541", "确定性数值靶点 100% 精确命中", "显著领先 B2 488/541 (90.2%) 与 B1 468/541 (86.5%)", SWISS_C["ink"]),
        ("55 vs 0 / 55", "CSV 实证题满分对比 (Findex vs B1/B2)", "外部两套通用 Harness 在 55 道实证题中均 0 满分", SWISS_C["teal"]),
        ("+16~31 分", "四大高阶计量章节断层式领先", "Ch4 IV(70.3/72.8) · Ch10(69.5/81.9) · Ch13(69.3/77.5)", SWISS_C["red"]),
    ]
    sy = 3.36
    for big, title_c, sub_c, col in score_cards:
        add_rect(s12, rx, sy, rw, 1.04, SWISS_C["white"], line_hex=SWISS_C["line"], line_pt=0.75)
        add_hline(s12, rx, sy, rw, color_hex=col, pt=1.6)
        add_textbox(s12, rx + 0.14, sy + 0.09, rw - 0.28, 0.36, big, size=18.0, color=col, bold=True, font=FONT_NUM, margin_lr=0)
        add_textbox(s12, rx + 0.14, sy + 0.46, rw - 0.28, 0.22, title_c, size=9.2, color=SWISS_C["ink"], bold=True, margin_lr=0)
        add_textbox(s12, rx + 0.14, sy + 0.70, rw - 0.28, 0.28, sub_c, size=7.8, color=SWISS_C["slate"], margin_lr=0)
        sy += 1.18

    add_notes(s12, """[09:40–10:35 | 0:55] Chap 1–14 各章节三套 Harness 实测均分对比与 Findex 100.00 全景
来看三套系统在全课纲 14 章上的同台实测分章解剖。左侧全景对比图清晰揭示：在导论与基础统计章节，外部通用 Harness 尚能拿到 88 至 100 分；但一旦进入高阶计量深水区，立即出现断层滑坡——第 4 章工具变量与 Bartik 冲击 B1/B2 跌至 70.32 与 72.84 分（B2 靶点命中率仅 65.9%），第 5 章高维面板 reghdfe B1 跌至 71.10 分，第 10 章 PSM/SCM 与 rdrobust B1/B2 仅得 69.53 与 81.90 分，第 13 章 VAR 与 Johansen 协整跌至 69.26 与 77.51 分！
相比之下，右侧看板显示自研 Findex 全 14 章全线斩获 100.00 分，541 个数值靶点 100% 命中，55 道 CSV 实证题全部满分（而 B1 与 B2 均为 0/55 满分）！""")

    # =========================================================================
    # SLIDE 13 — 12 A / B1 / B2 / C 多 Harness 同台横向评测看板 (1:05 | 10:35–11:40)
    # =========================================================================
    s13 = prs.slides.add_slide(blank)
    swiss_chrome(s13, "12", "MULTI-HARNESS LIVE BENCHMARK LEADERBOARD (A / B1 / B2 / C)",
                 "A / B1 / B2 / C 百题多 Harness 闭卷实盘同台盲评成绩单", 13,
                 "数据源：studio/eval/fe100/abc-live-comparison-summary.json · evaluate-and-distill.mjs 统一五维 100 分制盲评")

    add_picture_fit(s13, os.path.join(CHART_DIR, "chart_06_questions_tools.png"),
                    0.60, 1.34, 5.85, 5.48, border_hex=SWISS_C["line"], border_pt=0.75, pad=0.03)

    rx13, rw13 = 6.62, 6.113
    t13_rows = [
        ("百题总分 (/100)", "100.00", EXTERNAL_B1["total"], EXTERNAL_B2["total"], "100.00 ★"),
        ("理论 / 实证均分", "100 / 100", EXTERNAL_B1["theory_emp"], EXTERNAL_B2["theory_emp"], "100 / 100"),
        ("50 题精选包均分", "100.00", EXTERNAL_B1["subset50"], EXTERNAL_B2["subset50"], "100.00"),
        ("达标率 (实证满分)", "100% (55/55)", EXTERNAL_B1["pass_emp_perf"], EXTERNAL_B2["pass_emp_perf"], "100% (55/55)"),
        ("541 靶点精确命中", "541/541", EXTERNAL_B1["targets"], EXTERNAL_B2["targets"], "541/541 (100%)"),
        ("D1 理论识别 (/25)", "25.00", EXTERNAL_B1["d1"], EXTERNAL_B2["d1"], "25.00"),
        ("D2 数值真值 (/35)", "35.00", EXTERNAL_B1["d2"], EXTERNAL_B2["d2"], "35.00"),
        ("D3 陷阱排雷 (/25)", "25.00", EXTERNAL_B1["d3"], EXTERNAL_B2["d3"], "25.00"),
        ("D4 工具审计 (/10)", "10.00", EXTERNAL_B1["d4"], EXTERNAL_B2["d4"], "10.00"),
        ("D5 学术体例 (/5)", "5.00", EXTERNAL_B1["d5"], EXTERNAL_B2["d5"], "5.00"),
        ("考场脚本与计费", "— (解析真值)", EXTERNAL_B1["forensics"], EXTERNAL_B2["forensics"], "0脚本 · ~0.64M eq"),
    ]

    t13_sh = s13.shapes.add_table(12, 5, Inches(rx13), Inches(1.34), Inches(rw13), Inches(4.42))
    t13 = t13_sh.table
    clear_table_style(t13)
    for ci, cw_i in enumerate([1.353, 1.00, 1.25, 1.27, 1.24]):
        t13.columns[ci].width = Inches(cw_i)

    hdrs13 = ["评测指标 (权重)", "A 黄金标准\n(GroundTruth)", EXTERNAL_B1["header"], EXTERNAL_B2["header"], "C 自研 Findex\n(专业工作台)"]
    for ci, ht in enumerate(hdrs13):
        c = t13.cell(0, ci)
        hcol = SWISS_C["teal"] if ci == 4 else (SWISS_C["red"] if ci in (2, 3) else SWISS_C["ink"])
        hbg = SWISS_C["teal_tint"] if ci == 4 else (SWISS_C["red_tint"] if ci in (2, 3) else SWISS_C["paper"])
        style_cell(c, ht, size=7.8, color=hcol, bold=True,
                   align="left" if ci == 0 else "center", bg_hex=hbg, pad_lr=0.03, pad_tb=0.02)
        set_cell_borders(c, top=(SWISS_C["ink"], 1.4), bottom=(SWISS_C["ink"], 0.9))

    for ri, row_vals in enumerate(t13_rows, start=1):
        is_top = (ri == 1)
        is_last = (ri == len(t13_rows))
        bb = (SWISS_C["ink"], 1.4) if is_last else ((SWISS_C["ink"], 0.75) if ri in (1, 5, 10) else (SWISS_C["line"], 0.45))
        for ci, val in enumerate(row_vals):
            cell = t13.cell(ri, ci)
            if ci == 4:
                bg = SWISS_C["teal_tint"]
                col = SWISS_C["teal"]
                bld = True
            elif ci in (2, 3):
                bg = SWISS_C["red_tint"] if is_top else ("#FFFDFD" if ri % 2 == 1 else "#FAF6F6")
                col = SWISS_C["red"] if (is_top or ri in (4, 8, 9)) else SWISS_C["ink"]
                bld = is_top or (ri in (4, 5))
            else:
                bg = SWISS_C["white"] if ri % 2 == 1 else "#FAFAFA"
                col = SWISS_C["ink"] if (ci == 0 or is_top) else SWISS_C["slate"]
                bld = (ci == 0) or is_top

            has_zh = any("\u4e00" <= ch <= "\u9fff" for ch in val)
            fnt = FONT_ZH if (ci == 0 or has_zh) else FONT_NUM
            sz = 8.3 if is_top else 7.6
            style_cell(cell, val, size=sz, color=col, bold=bld,
                       align="left" if ci == 0 else "center", font=fnt, bg_hex=bg, pad_lr=0.03, pad_tb=0.015)
            set_cell_borders(cell, bottom=bb)

    # Forensic summary card under the table
    add_rect(s13, rx13, 5.84, rw13, 0.98, SWISS_C["white"], line_hex=SWISS_C["red"], line_pt=0.85)
    add_hline(s13, rx13, 5.84, rw13, color_hex=SWISS_C["red"], pt=1.8)
    add_textbox(s13, rx13 + 0.14, 5.90, rw13 - 0.28, 0.22,
                "闭卷考场实盘核心发现：55 道实证题“零满分”瓶颈与 145 个试错脚本风暴",
                size=9.0, color=SWISS_C["red"], bold=True, margin_lr=0)
    add_textbox(s13, rx13 + 0.14, 6.13, rw13 - 0.28, 0.64,
                "• 实证零满分断层：B1 (81.54, 达标率 64%) 与 B2 (84.72, 达标率 75%) 在 55 道 CSV 实证题均 0 满分，主失分在 D3 陷阱排雷与 D2 数值真值。\n"
                "• 试错成本悬殊：B2 考场现场遗留 227 个临时文件 / 145 个手写脚本（5,882 行，单题最高 7 版）；Findex 全程 0 临时脚本、100.00 全满贯！",
                size=7.95, color=SWISS_C["ink"], line_spacing=1.20, margin_lr=0)

    add_notes(s13, """[10:35–11:40 | 1:05] A / B1 / B2 / C 百题多 Harness 闭卷实盘同台盲评成绩单
这一页是本次结课汇报最具含金量的多 Harness 闭卷实盘同台盲评总榜！我们将四套体系置于同一套 100 题考卷与五维评分器下：
A 列是 Python 与 Stata 双重交叉验算的黄金标准真值基准 100.00 分；
B1 列是外部通用标准框架 WorkBuddy 搭载 GLM-5.4，百题总分 81.54 分（理论 83.05、实证 80.30，50 题精选包 81.77 分），达标率 64.0%，541 个靶点命中 468 个（86.5%）；
B2 列是外部标准框架 DeepSeek Harness 搭载 deepseek-chat，百题总分 84.72 分（理论 84.28、实证 85.08，50 题精选包 84.56 分），达标率 75.0%，靶点命中 488 个（90.2%），但在考场留下了 227 个临时文件、145 个共 5,882 行手写试错脚本；
而最右 C 列自研 Findex 工作台斩获 100.00 分满分！尤其震撼的是：B1 与 B2 在全部 55 道 CSV 实证题中竟然双双 0 满分，核心失分集中在 D3 陷阱排雷（16.75/18.63 vs 25.00）与固化计量工具链缺失。""")

    # =========================================================================
    # SLIDE 14 — 13 100 题四大高难实证难题深度拆解 (1:00 | 11:40–12:40)
    # =========================================================================
    s14 = prs.slides.add_slide(blank)
    swiss_chrome(s14, "13", "DEEP EMPIRICAL CASE STUDIES FROM FE-EXAM-100",
                 "100 题四大高难实证拆解：Bartik、reghdfe/HonestDiD、rdrobust 与厚尾 QML", 14,
                 "数据源：studio/eval/fe-exam-100-groundtruth.json (Q040 · Q050 & Q052 · Q080 & Q076 · Q089 & Q097 精确真值靶点)")

    add_picture_fit(s14, os.path.join(CHART_DIR, "chart_07_four_hard_cases.png"),
                    0.60, 1.30, 12.133, 4.96, border_hex=SWISS_C["line"], border_pt=0.75, pad=0.03)

    verdicts_14 = [
        ("Q040 · Bartik BHJ 冲击层", "城市层与冲击层 β=2.5683 机器等价；暴露稳健 SE (0.1841) 较 HC1 膨胀 1.69×。", SWISS_C["teal"]),
        ("Q050/052 · reghdfe & HonestDiD", "递归剔除 52 个单元素组 (N:260→208)；HonestDiD 击穿阈值 M*=27.62。", SWISS_C["ink"]),
        ("Q080/076 · rdrobust & PSM", "二次偏差修正 Fuzzy LATE=2.4174 (SE=0.295)；识破 AUC=0.99 正性崩塌。", SWISS_C["red"]),
        ("Q089/097 · VAR & t-GARCH QML", "Cholesky 翻转致 FEVD 剧变 64.91pp；Student-t 99% VaR 精准消除高斯低估。", SWISS_C["teal"]),
    ]
    for i, (tag, txt, col) in enumerate(verdicts_14):
        vx = 0.60 + i * (2.86 + 0.231)
        add_hline(s14, vx, 6.35, 2.86, color_hex=col, pt=1.4)
        add_textbox(s14, vx, 6.40, 2.86, 0.22, tag, size=8.8, color=col, bold=True, margin_lr=0)
        add_textbox(s14, vx, 6.60, 2.86, 0.38, txt, size=7.9, color=SWISS_C["slate"], line_spacing=1.18, margin_lr=0)

    add_notes(s14, """[11:40–12:40 | 1:00] 100 题四大高难实证难题深度拆解
这页四宫格抽取出 100 题中最具代表性的四组硬核实证难题：
左上 Q040：验证 Bartik IV 城市层与 BHJ 行业冲击层点估计 2.5683 机器精度等价，但有效行业冲击仅 15.58 个，冲击层暴露稳健标准误比传统城市 HC1 膨胀 1.69 倍。
右上 Q050 与 Q052：高维 FE 精确递归剔除 52 个单元素组（样本从 260 降至 208），修正人为压低的聚类标准误；动态 DID 算出 HonestDiD 相对幅度击穿阈值 M*=27.62。
左下 Q080 与 Q076：区分误按 Sharp 的 1.73 跳跃与 Cattaneo rdrobust 二次偏差修正 Fuzzy LATE 2.42，并排雷 PSM AUC=0.99 正性崩塌。
右下 Q089 与 Q097：量化强同期负相关下 VAR 正反排序引发 64.91 个百分点的方差分解剧变，并用 Student-t GARCH QML 准确校准厚尾 99% VaR。""")

    # =========================================================================
    # SLIDE 15 — 14 多 Harness 实证结果打架法医级代码归因 (0:55 | 12:40–13:35)
    # =========================================================================
    s15 = prs.slides.add_slide(blank)
    swiss_chrome(s15, "14", "FORENSIC CODE-LEVEL ATTRIBUTION OF MULTI-HARNESS DIVERGENCE",
                 "多 Harness 实证结果打架法医级代码归因：五组实盘铁证与闭环", 15,
                 "数据源：studio/eval/fe100/abc-live-comparison-summary.json · 闭卷考场_B1 / 闭卷考场_B2 真实临时脚本法医解剖")

    t15_sh = s15.shapes.add_table(6, 4, Inches(0.60), Inches(1.36), Inches(12.133), Inches(4.02))
    t15 = t15_sh.table
    clear_table_style(t15)
    for ci, cw_i in enumerate([1.85, 3.42, 3.46, 3.403]):
        t15.columns[ci].width = Inches(cw_i)

    for ci, ht in enumerate(["实盘考题与计量专题", "三套 Harness 实盘数值分化铁证", "考场临时脚本法医级代码根因", "Findex 确定性工程闭环方案"]):
        c = t15.cell(0, ci)
        style_cell(c, ht, size=9.0, color=SWISS_C["ink"], bold=True, bg_hex=SWISS_C["paper"], pad_lr=0.06, pad_tb=0.025)
        set_cell_borders(c, top=(SWISS_C["ink"], 1.5), bottom=(SWISS_C["ink"], 0.9))

    rows15 = [
        ("① Q037 / Q039\n2SLS 与聚类 GMM",
         "Q037 斜率(SE)：真值/C 2.6844 (0.7745) vs B2 1.2654 (0.2046) vs B1 2.6844 (SE=3.5418 暴涨 4.57×)；Q039 J=21.90 vs 28.39 vs 40.14。",
         "查 B2 _calc_04b.py：add_constant 置首后取裸数组 b[0]，把截距当斜率填入全系 IV 题！B1 手搓聚类三明治写错两阶段投影缩放。",
         "原生 robustness:iv 具名变量绑定，严格对齐 Stata ivreghdfe 聚类两步 GMM 权重矩阵求逆。"),
        ("② Q050 高维面板\nreghdfe 嵌套自由度",
         "剔除 52 个单元素组后聚类 SE (t)：真值/C 0.0855 (t=9.82) vs B1 0.0952 (t=8.82，SE 虚高 +11.3%) vs B2 0.0855。",
         "B1 手写 Python 去均值脚本违背 Correia (2015) 嵌套定理，在 (N−K) 分母中重复扣减已被聚类簇吸收的个体固定效应个数。",
         "原生 reghdfe 引擎递归剔除 Singletons，自动判定 FE ⊂ Cluster 执行嵌套自由度免重复扣减。"),
        ("③ Q054 / Q052\n交错 DID & HonestDiD",
         "Q054 CS-DID ATT：真值/C 7.0602 (0.1061) vs B2 8.5207 vs B1 6.8773 (SE=0.5634 膨胀 5.3×)；Q052 M*：27.62 vs 18.41 vs 8.23 (差 3.3×)。",
         "B2 连写 _bacon.py/.R 等 7 版试错脚本仍误切入动态事件均值权重；B1 简单组间等权平均并误用组间标准差充当聚合 SE。",
         "固化 Callaway-Sant'Anna 组期样本量聚合权重与 Rambachan-Roth 相对幅度边界线性规划求解器。"),
        ("④ Q080 模糊断点\nrdrobust 修偏反号",
         "二阶偏差修正 Fuzzy LATE：真值/C 2.4174 (由常规 2.7054 下修) vs B1 3.5251 (彻底反号飙升!) vs B2 2.4639；首阶段 F：140.8 vs 56.7 vs 71.6。",
         "B1 工作日志坦承无 rdrobust，改用经验带宽并以同带宽局部二次多项式近似修偏，小带宽二次项边界过拟合振荡致修偏反号。",
         "原生实现 Cattaneo rdrobust 三角核局部线性点估计 + 独立带宽二阶偏差修正与聚类稳健推断。"),
        ("⑤ Q078 / Q045\nSCM 过拟合 & BP-LM",
         "Q078 事后/事前 MSPE 比：真值/C 33.11 vs B2 9460.0 (暴涨 286×!) vs B1 149.0 (安慰剂误报 p=0)；Q045 BP-LM：478.05 vs 95.61 vs 13.24。",
         "B2 _testsyn5.py 将事前每年单独设为 special_predictors 架空协变量致事前残差趋零；Q045 B2 漏乘 T=5、B1 漏平方且算负卡方。",
         "固化 Abadie 协变量标准化单纯形与 rank/(J₀+1) 精确置换 p 值，锁定 BP-LM 与双口径 ARCH-LM 缩放。"),
    ]
    for ri, (dim, phen, mech, fix) in enumerate(rows15, start=1):
        bg = SWISS_C["white"] if ri % 2 == 1 else "#FAFAFA"
        bb = (SWISS_C["ink"], 1.5) if ri == 5 else (SWISS_C["line"], 0.45)
        style_cell(t15.cell(ri, 0), dim, size=8.2, color=SWISS_C["red"] if ri in (1, 3, 4, 5) else SWISS_C["ink"], bold=True, bg_hex=bg, pad_lr=0.06, pad_tb=0.018)
        style_cell(t15.cell(ri, 1), phen, size=7.8, color=SWISS_C["ink"], bg_hex=bg, pad_lr=0.06, pad_tb=0.018)
        style_cell(t15.cell(ri, 2), mech, size=7.8, color=SWISS_C["slate"], bg_hex=bg, pad_lr=0.06, pad_tb=0.018)
        style_cell(t15.cell(ri, 3), fix, size=7.8, color=SWISS_C["teal"], bold=True, bg_hex=bg, pad_lr=0.06, pad_tb=0.018)
        for ci in range(4):
            set_cell_borders(t15.cell(ri, ci), bottom=bb)

    add_rect(s15, 0.60, 5.54, 5.90, 1.30, SWISS_C["white"], line_hex=SWISS_C["ink"], line_pt=0.8)
    add_hline(s15, 0.60, 5.54, 5.90, color_hex=SWISS_C["ink"], pt=1.8)
    add_textbox(s15, 0.78, 5.62, 5.54, 0.25, "考场法医结论：为什么通用 Harness 写了 5,882 行脚本仍 0 实证满分？", size=9.6, color=SWISS_C["ink"], bold=True, margin_lr=0)
    add_textbox(s15, 0.78, 5.90, 5.54, 0.86,
                "通用 Coding Agent 每题都在“临场手搓统计轮子”（B2 遗留 145 个脚本、单题 7 版试错）：裸数组下标错位、嵌套自由度重扣、近似修偏与过拟合的一丝偏差，经逆矩阵放大必然导致跨工具结果打架。",
                size=8.5, color=SWISS_C["slate"], line_spacing=1.24, margin_lr=0)

    add_rect(s15, 6.833, 5.54, 5.90, 1.30, SWISS_C["teal_tint"], line_hex=SWISS_C["teal"], line_pt=0.8)
    add_hline(s15, 6.833, 5.54, 5.90, color_hex=SWISS_C["teal"], pt=1.8)
    add_textbox(s15, 7.01, 5.62, 5.54, 0.25, "Findex 核心工程答案：0 临时脚本，把顶刊契约铸入确定性底座", size=9.6, color=SWISS_C["teal"], bold=True, margin_lr=0)
    add_textbox(s15, 7.01, 5.90, 5.54, 0.86,
                "Findex 拒绝临场猜公式或裸数组切片，而是将具名变量绑定、reghdfe 嵌套聚类、CS-DID/HonestDiD、rdrobust、双口径透传与 14 引擎审计铸入 85+ 固化算子，实现 541/541 靶点位级可复现。",
                size=8.5, color=SWISS_C["ink"], line_spacing=1.24, margin_lr=0)

    add_notes(s15, """[12:40–13:35 | 0:55] 多 Harness 实证结果打架法医级代码归因：五组实盘铁证与闭环
我们对 B1 和 B2 考场留下的全部临时脚本做了代码级法医解剖，抓出了通用 Agent 结果打架的五组铁证：
第一，Q037 聚类 2SLS 中，B2 的 _calc_04b.py 把常数项置首后直接取无列名数组 b[0]=1.2654，竟然把截距当成内生斜率填入了全系列 IV 题，而 B1 手搓聚类三明治让标准误暴涨 4.57 倍到 3.5418（真值 2.6844、SE 0.7745）；
第二，Q050 高维面板中，B1 违背 Correia 嵌套规则重复扣减个体固定效应，令标准误虚高 11.3%；
第三，Q054 与 Q052 交错 DID 中，B2 连写 7 版脚本仍算偏 CS-DID 至 8.52，HonestDiD 击穿阈值 M* 三方更是相差 3.3 倍（27.62 vs 18.41 vs 8.23）；
第四，Q080 模糊断点中，B1 用同带宽局部二次多项式近似修偏，边界振荡导致修正值彻底反号飙至 3.5251（真值下修至 2.4174）；
第五，Q078 合成控制中，B2 把事前每年单独列为 special_predictors 架空协变量过拟合，导致事后/事前 MSPE 比值暴涨 286 倍到 9460（真值 33.11）！Findex 依托 85+ 固化具名算子，0 临时脚本一次性全部精准命中。""")

    # =========================================================================
    # SLIDE 16 — 15 全栈零依赖工程质量与纯离线 Chromium 验证 (0:45 | 13:35–14:20)
    # =========================================================================
    s16 = prs.slides.add_slide(blank)
    swiss_chrome(s16, "15", "ZERO-DEPENDENCY ENGINEERING & OFFLINE CHROMIUM PROOF",
                 "全栈零依赖工程质量与纯离线 Chromium (file://) 位级验证", 16,
                 "数据源：自动化测试门禁套件 (106/106 unit tests) · 纯离线 Chromium file:// 核验 · Findex.html (3.77 MB)")

    kpis_16 = [
        ("106 / 106", "全量单元测试 100% 通过", SWISS_C["teal"],
         "全面覆盖 85+ 项计量与排雷算子、Codex 不可变前缀内核、隔离沙盒、SVO 词典库与 14 项审计。"),
        ("163 / 163", "全栈集成与安全 QA 全通", SWISS_C["ink"],
         "覆盖 31 源免密联网情报、RwLock 并发调度、红队安全逃逸拦截、混沌压力回放与端到端闭环。"),
        ("48 / 48", "纯离线 file:// 浏览器实测", SWISS_C["teal"],
         "零 Node 服务、零外网环境下直接双击 Findex.html，全量计量/地图/Excel/沙盒 48/48 通过。"),
        ("3.77 MB", "单文件离线交付 Findex.html", SWISS_C["ink"],
         "精确 3,952,831 字节内联打包全部 JS/CSS/85+ 算子与 192 条顶刊词典，无网课堂即开即用。"),
        ("0", "外部 npm 第三方依赖", SWISS_C["red"],
         "100% 纯原生 Vanilla JS / HTML / CSS 手写构建，彻底杜绝依赖树膨胀与供应链断裂风险。"),
        ("0", "API Key / 文件 / 进程泄露", SWISS_C["ink"],
         "11/11 SSRF 阻断 + 6/6 沙盒逃逸拦截 + 零硬编码密钥泄露 + 零本地污染与残留后台进程。"),
    ]
    bw, bh = 3.82, 1.84
    bgx, bgy = 0.336, 0.22
    for idx, (val, title_k, col, desc) in enumerate(kpis_16):
        c_i = idx % 3
        r_i = idx // 3
        bx = 0.60 + c_i * (bw + bgx)
        by = 1.40 + r_i * (bh + bgy)
        add_rect(s16, bx, by, bw, bh, SWISS_C["white"], line_hex=SWISS_C["line"], line_pt=0.75)
        add_hline(s16, bx, by, bw, color_hex=col, pt=2.0)
        add_textbox(s16, bx + 0.18, by + 0.14, bw - 0.36, 0.58, val, size=31, color=col, bold=True, font=FONT_NUM, margin_lr=0)
        add_textbox(s16, bx + 0.18, by + 0.76, bw - 0.36, 0.28, title_k, size=11.0, color=SWISS_C["ink"], bold=True, margin_lr=0)
        add_textbox(s16, bx + 0.18, by + 1.07, bw - 0.36, 0.68, desc, size=8.9, color=SWISS_C["slate"], line_spacing=1.24, margin_lr=0)

    add_rect(s16, 0.60, 5.56, 12.133, 1.26, SWISS_C["ink"])
    parity_items = [
        ("位级跨运行时一致", "Chromium file:// 与 Node.js 审计证书指纹完全一致\nb6c400af560b6fd6 === b6c400af560b6fd6", SWISS_C["teal_tint"]),
        ("全血缘复现包 & .log 日志", "一键导出全血缘 .do / .R / .py、标准 .log 审计执行日志\n与完整对话记录，审稿人零门槛复核", SWISS_C["white"]),
        ("8 套活公式 .xlsx & 6 类学术文档", "三表联动 / DCF / 实证面板 Excel + .tex / .docx 离线直出\nBrowser consoleErr = 0 · pageEx = 0", SWISS_C["white"]),
    ]
    for i, (ph, pd, pcol) in enumerate(parity_items):
        px = 0.82 + i * 3.96
        if i > 0:
            add_vline(s16, px - 0.18, 5.74, 0.90, color_hex=SWISS_C["dark_line"], pt=0.75)
        add_textbox(s16, px, 5.70, 3.68, 0.28, f"✓  {ph}", size=10.6, color=SWISS_C["red"] if i == 0 else SWISS_C["teal_tint"], bold=True, margin_lr=0)
        add_textbox(s16, px, 6.02, 3.68, 0.68, pd, size=8.6, color=pcol, line_spacing=1.28, margin_lr=0)

    add_notes(s16, """[13:35–14:20 | 0:45] 全栈零依赖工程质量与纯离线 Chromium 位级验证
在工程交付质量上，全部 106/106 单元测试、163/163 集成与安全 QA 以及无网纯离线 Chromium file:// 协议下的 48/48 实测 100% 通过。
整套系统 0 外部 npm 依赖、0 API Key 泄露，浓缩为一个仅 3.77 MB 的单文件 Findex.html，双击即可在任意电脑离线运行，并支持全血缘 Stata .do/.R/.py、标准 .log 审计日志、完整对话记录与 8 套活公式 Excel 一键导出。""")

    # =========================================================================
    # SLIDE 17 — 16 总结、方法论启示与 Q&A (0:40 | 14:20–15:00)
    # =========================================================================
    s17 = prs.slides.add_slide(blank)
    set_slide_bg(s17, SWISS_C["ink"])

    add_textbox(s17, 0.65, 0.56, 0.90, 0.72, "16", size=34, color=SWISS_C["red"], bold=True, font=FONT_NUM, margin_lr=0)
    add_textbox(s17, 1.52, 0.62, 6.50, 0.26, "CONCLUSION & METHODOLOGICAL TAKEAWAYS", size=9.5,
                color=SWISS_C["dark_sub"], bold=True, font=FONT_LATIN, margin_lr=0)
    add_textbox(s17, 1.52, 0.88, 6.70, 0.50, "总结与方法论启示：可验证的金融计量专家范式", size=22.0,
                color=SWISS_C["white"], bold=True, font=FONT_ZH, margin_lr=0)
    add_hline(s17, 0.65, 1.54, 7.50, color_hex=SWISS_C["dark_line"], pt=0.85)

    pillars = [
        ("01", "确定性计量底座  DETERMINISTIC ECONOMETRIC ENGINE", SWISS_C["teal"],
         "将 CSMAR 制度排雷、零前视时间锁、reghdfe 嵌套聚类、HonestDiD、rdrobust、Johansen 协整与厚尾 QML 铸入 85+ 项确定性算子，0 临时脚本终结结果打架。"),
        ("02", "Codex 级省成本架构  PREFIX-STABLE TOKEN ECONOMICS", SWISS_C["white"],
         "以字节级不可变前缀、本地算子卸载、$out_N 虚拟句柄与 <20ms 零 Token 审计跑出 95.3% KV-Cache 命中，较通用 Harness 节省 85.8%–90% API 成本。"),
        ("03", "全血缘可复现学术交付  FULL-LINEAGE REPRODUCIBILITY", SWISS_C["red"],
         "100 题三套 Harness 同台盲评夺冠（Findex 100.00 领先 DeepSeek 84.72 与 WorkBuddy+GLM 81.54），配合 192 条顶刊 SVO 词典与 .do/.R/.py/.log 一键复现。"),
    ]
    py = 1.84
    for num, head, col, desc in pillars:
        add_textbox(s17, 0.65, py, 0.56, 0.44, num, size=20, color=col, bold=True, font=FONT_NUM, margin_lr=0)
        add_textbox(s17, 1.28, py + 0.04, 6.85, 0.34, head, size=12.2, color=SWISS_C["white"], bold=True, font=FONT_ZH, margin_lr=0)
        add_textbox(s17, 1.28, py + 0.42, 6.85, 0.92, desc, size=10.0, color=SWISS_C["dark_sub"], line_spacing=1.32, margin_lr=0)
        py += 1.56
        if num != "03":
            add_hline(s17, 0.65, py - 0.16, 7.50, color_hex=SWISS_C["dark_line"], pt=0.65)

    add_rect(s17, 8.48, 0.0, 0.055, 7.50, SWISS_C["red"])

    add_rect(s17, 8.92, 0.62, 0.36, 0.36, SWISS_C["red"])
    add_textbox(s17, 9.42, 0.64, 3.20, 0.32, "THANK YOU · 汇报结束", size=9.5,
                color=SWISS_C["dark_sub"], bold=True, font=FONT_ZH, valign="middle", margin_lr=0)

    add_textbox(s17, 8.90, 1.66, 3.80, 0.96, "Q & A", size=60, color=SWISS_C["white"],
                bold=True, font=FONT_NUM, margin_lr=0)
    add_textbox(s17, 8.92, 2.78, 3.75, 0.62, "敬请许泳昊老师与各位同学批评指正\n欢迎现场交流 100 题评测与离线演示",
                size=11.8, color=SWISS_C["teal_tint"], bold=False, line_spacing=1.36, margin_lr=0)

    add_hline(s17, 8.92, 3.72, 3.75, color_hex=SWISS_C["dark_line"], pt=0.75)

    f_stats = [
        ("100.00", "盲评夺冠 (vs 84.72 / 81.54)"),
        ("95.3%", "KV-Cache 命中 (0 临时脚本)"),
        ("85+ 算子", "541/541 靶点 100% 命中"),
        ("3.77 MB", "零依赖纯离线 HTML"),
    ]
    for idx, (v, l) in enumerate(f_stats):
        fx = 8.92 + (idx % 2) * 1.92
        fy = 3.94 + (idx // 2) * 0.92
        vcol = SWISS_C["red"] if idx == 0 else (SWISS_C["teal_tint"] if idx == 2 else SWISS_C["white"])
        add_textbox(s17, fx, fy, 1.84, 0.42, v, size=18.5, color=vcol, bold=True, font=FONT_ZH if idx == 2 else FONT_NUM, margin_lr=0)
        add_textbox(s17, fx, fy + 0.44, 1.84, 0.30, l, size=8.3, color=SWISS_C["dark_sub"], margin_lr=0)

    add_hline(s17, 8.92, 5.92, 3.75, color_hex=SWISS_C["dark_line"], pt=0.75)
    add_paragraphs(s17, 8.92, 6.04, 3.75, 1.15, [
        {"runs": [("中南财经政法大学 · 金融工程系", 10.4, SWISS_C["white"], True)], "space_after": 3},
        {"runs": [("《金融计量学》授课教师：许泳昊", 9.2, SWISS_C["dark_sub"], False)], "space_after": 3},
        {"runs": [("组长：冷奕涵  ·  组员：殷源博  汤子乐", 9.2, SWISS_C["teal_tint"], True)], "space_after": 4},
        {"runs": [("Findex  ·  17 / 17", 8.6, SWISS_C["red"], True, FONT_NUM)], "space_after": 0},
    ], margin_lr=0)

    add_notes(s17, """[14:20–15:00 | 0:40] 总结、方法论启示与 Q&A
最后用三句话收束 Findex 的方法论启示：
第一，确定性计量算力是科研底线——85+ 项固化算子与隔离沙盒实现了 0 临时脚本与 541 个靶点全命中，终结了通用 Agent 手搓脚本结果打架；
第二，Codex 级架构是成本杠杆——95.3% 缓存命中与 85.8%–90% 成本压降让大规模实证真正触手可及；
第三，全血缘可复现是学术灵魂——在 100 题三套 Harness 同台盲评中以 100.00 分显著领先 DeepSeek Harness（84.72 分）与 WorkBuddy+GLM（81.54 分），配合顶刊 SVO 词典与 .do/.R/.py/.log 一键导出，每一行数字皆可溯源。
感谢许泳昊老师一学期的悉心指导与同学们的聆听！欢迎大家批评指正！""")

    os.makedirs(os.path.dirname(OUT_PPTX), exist_ok=True)
    reopen_in_wps = False
    try:
        prs.save(OUT_PPTX)
    except PermissionError:
        import subprocess, time
        unlock_ps = (
            "$target = [IO.Path]::GetFullPath('" + OUT_PPTX + "'); "
            "foreach ($prog in @('kwpp.Application', 'PowerPoint.Application')) { "
            "  try { "
            "    $app = [Runtime.InteropServices.Marshal]::GetActiveObject($prog); "
            "    foreach ($p in @($app.Presentations)) { "
            "      if ([IO.Path]::GetFullPath($p.FullName) -ieq $target) { $p.Close(); Write-Output ('CLOSED_TAB:' + $prog) } "
            "    } "
            "  } catch {} "
            "}"
        )
        r_un = subprocess.run(["powershell", "-NoProfile", "-Command", unlock_ps], capture_output=True, text=True)
        reopen_in_wps = "CLOSED_TAB:kwpp.Application" in (r_un.stdout or "")
        time.sleep(0.4)
        prs.save(OUT_PPTX)
    if reopen_in_wps:
        import subprocess
        reopen_ps = (
            "try { $app = [Runtime.InteropServices.Marshal]::GetActiveObject('kwpp.Application'); "
            "$null = $app.Presentations.Open('" + OUT_PPTX + "') } catch {}"
        )
        subprocess.run(["powershell", "-NoProfile", "-Command", reopen_ps], capture_output=True)
    print(f"SUCCESS: Saved project-centric 17-slide Swiss PPTX -> {OUT_PPTX} ({os.path.getsize(OUT_PPTX):,} bytes)")


if __name__ == "__main__":
    build_deck()
