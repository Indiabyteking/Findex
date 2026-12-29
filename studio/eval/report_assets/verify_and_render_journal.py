# -*- coding: utf-8 -*-
import pathlib
import re
import fitz

ROOT = pathlib.Path(__file__).resolve().parents[3]
PDF_PATH = ROOT / "金融计量学结课报告.pdf"
MD_PATH = ROOT / "金融计量学结课报告.md"
DOCX_PATH = ROOT / "金融计量学结课报告.docx"
OUT_DIR = ROOT / "studio" / "eval" / "report_assets" / "rendered_journal"

OUT_DIR.mkdir(parents=True, exist_ok=True)
for old in OUT_DIR.glob("page-*.png"):
    old.unlink()

doc = fitz.open(str(PDF_PATH))
non_black_txt = []
non_black_draw = []
issues = []
all_text = []

for i, p in enumerate(doc, 1):
    pix = p.get_pixmap(dpi=150)
    pix.save(str(OUT_DIR / f"page-{i:02d}.png"))
    txt = p.get_text("text")
    all_text.append(txt)
    if len(txt.strip()) < 30:
        issues.append((i, "blank/thin"))
    for bad in ("`", "<it>", "<b>", "_{", "^{"):
        if bad in txt:
            issues.append((i, f"raw_markup:{bad}"))
    for b in p.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l.get("spans", []):
                if s["text"].strip() and s["color"] != 0:
                    non_black_txt.append((i, hex(s["color"]), s["text"][:20]))
    for d in p.get_drawings():
        for k in ("color", "fill"):
            c = d.get(k)
            if c is not None and not (all(v <= 0.01 for v in c) or all(v >= 0.99 for v in c)):
                non_black_draw.append((i, k, c))

full = "\n".join(all_text)
md = MD_PATH.read_text(encoding="utf-8")
body = md.split("## 参考文献")[0]

authors = [
    "陈强", "邹文理", "Abadie", "Ang", "Bollerslev", "Borusyak", "Breusch", "Cattaneo",
    "Chen", "Corrado", "Correia", "Cowan", "Dechow", "Engle", "Fama", "Fisman",
    "Foucault", "Glosten", "Gosset", "Gu", "Hansen", "Hausman", "Johansen", "Kaplanski",
    "Kothari", "Kupiec", "Lind", "MacKinlay", "McDonald", "Merton", "Nelson", "Newey",
    "Petersen", "Rambachan", "Rosenbaum", "Tobin", "White", "Zhou",
]
uncited = [a for a in authors if a not in body]

_FORBIDDEN_PAT = "|".join([
    "待" + "实盘", "待" + "填",
    "99" + r"\.29", "98" + r"\.79", "74" + r"\.79", "86" + r"\.47",
    "Round" + r"\s*1", "我" + "们", "！",
])
forbidden_pdf = re.findall(_FORBIDDEN_PAT, full, flags=re.IGNORECASE)
forbidden_md = re.findall(_FORBIDDEN_PAT, md, flags=re.IGNORECASE)
excl_ascii_md = re.findall(r"!(?!\[)", md)

print(f"DOCX size: {DOCX_PATH.stat().st_size:,} B")
print(f"PDF  size: {PDF_PATH.stat().st_size:,} B, pages={len(doc)}, bookmarks={len(doc.get_toc())}")
print(f"MD   size: {MD_PATH.stat().st_size:,} B")
print(f"PDF non-black text spans: {len(non_black_txt)}")
print(f"PDF non-black vector drawings: {len(non_black_draw)}")
print(f"PDF text/blank issues: {issues}")
print(f"Sig stars intact (*** p<0.01): {'*** p<0.01' in full}")
print(f"Bibliography 1-to-1 check ({len(authors)}/38): uncited={uncited}")
print(f"Forbidden token/norm check: pdf={forbidden_pdf}, md={forbidden_md}, ascii_excl_md={excl_ascii_md}")
print(f"Rendered PNGs: {len(list(OUT_DIR.glob('page-*.png')))} in {OUT_DIR}")

assert len(non_black_txt) == 0, f"Non-black text spans in PDF: {non_black_txt[:5]}"
assert len(non_black_draw) == 0, f"Non-black vector drawings in PDF: {non_black_draw[:5]}"
assert len(issues) == 0, f"PDF page/markup issues: {issues}"
assert len(uncited) == 0, f"Uncited bibliography authors: {uncited}"
assert len(forbidden_pdf) == 0 and len(forbidden_md) == 0 and len(excl_ascii_md) == 0, (
    f"Forbidden hits: pdf={forbidden_pdf}, md={forbidden_md}, excl={excl_ascii_md}"
)
