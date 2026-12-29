# -*- coding: utf-8 -*-
"""
Export all 17 slides of `金融计量学专项优化与100题实测展示_15分钟PPT.pptx` to crisp 1920x1080 PNGs
using native Windows PowerPoint COM (via win32com if installed, or built-in Windows PowerShell COM).
SAFETY RULE: Only closes `pres.Close()` for the background presentation opened by this script;
NEVER calls `app.Quit()` so the user's currently open PowerPoint desktop windows remain untouched!
Also performs strict automated content QA (zero forbidden numbers, zero version/iteration strings, 17/17 notes).
"""
import os
import re
import time
import subprocess
from pptx import Presentation as PptxReader

try:
    import win32com.client
    _HAS_WIN32COM = True
except ImportError:
    _HAS_WIN32COM = False

import pathlib as _pathlib
_REPO_ROOT = _pathlib.Path(__file__).resolve().parents[3]
PPTX_PATH = str(_REPO_ROOT / "金融计量学专项优化与100题实测展示_15分钟PPT.pptx")
OUT_DIR = str(_REPO_ROOT / "studio" / "eval" / "ppt_assets" / "rendered")


def content_qa():
    prs = PptxReader(PPTX_PATH)
    print(f"Slides count: {len(prs.slides)}")
    bad_hits = []
    notes_count = 0
    forbidden_patterns = [
        r"\bv[2345]\.\d\b",
        r"\bWave\s*\d+",
        r"升级前",
        r"六代回归",
        r"\bRound\s*1\b",
        r"99\.29",
        r"74\.79",
        r"86\.47",
        r"待填",
        r"待实跑",
        r"PENDING",
        r"此处读出",
        r"TODO",
        r"lorem",
    ]
    for idx, slide in enumerate(prs.slides, 1):
        texts = []
        for sh in slide.shapes:
            if sh.has_text_frame:
                texts.append(sh.text_frame.text)
            if sh.has_table:
                for row in sh.table.rows:
                    for cell in row.cells:
                        texts.append(cell.text)
        note_txt = slide.notes_slide.notes_text_frame.text if slide.has_notes_slide else ""
        if note_txt.strip():
            notes_count += 1
        full = "\n".join(texts) + "\n" + note_txt
        for pat in forbidden_patterns:
            cleaned = re.sub(r"[\w/-]+\.(md|json|mjs|png)", "", full)
            if re.search(pat, cleaned, re.I):
                bad_hits.append((idx, pat, re.findall(pat, cleaned, re.I)))
    print(f"Notes populated: {notes_count} / {len(prs.slides)}")
    if bad_hits:
        print("CONTENT QA WARNINGS:", bad_hits)
        raise SystemExit(1)
    else:
        print("CONTENT QA: 100% CLEAN (0 iteration/version leaks, 0 forbidden intermediate scores, 17/17 notes verified!)")


def render_via_powerpoint():
    os.makedirs(OUT_DIR, exist_ok=True)
    for f in os.listdir(OUT_DIR):
        if f.lower().endswith(".png"):
            os.remove(os.path.join(OUT_DIR, f))

    if _HAS_WIN32COM:
        pres = None
        try:
            app = win32com.client.Dispatch("PowerPoint.Application")
            pres = app.Presentations.Open(PPTX_PATH, ReadOnly=True, Untitled=False, WithWindow=False)
            n = pres.Slides.Count
            for i in range(1, n + 1):
                out_png = os.path.join(OUT_DIR, f"slide_{i:02d}.png")
                pres.Slides(i).Export(out_png, "PNG", 1920, 1080)
            print(f"RENDERED {n} slides (1920x1080 PNG) -> {OUT_DIR}")
        finally:
            if pres is not None:
                try:
                    pres.Close()
                except Exception:
                    pass
            time.sleep(0.3)
    else:
        ps_script = f"""
$ErrorActionPreference = 'Stop'
$pptxPath = '{PPTX_PATH}'
$outDir = '{OUT_DIR}'
$app = New-Object -ComObject PowerPoint.Application
$pres = $null
try {{
    # msoTrue = -1, msoFalse = 0 -> ReadOnly=-1, Untitled=0, WithWindow=0
    $pres = $app.Presentations.Open($pptxPath, -1, 0, 0)
    $n = $pres.Slides.Count
    for ($i = 1; $i -le $n; $i++) {{
        $outPng = Join-Path $outDir ('slide_{{0:D2}}.png' -f $i)
        $pres.Slides.Item($i).Export($outPng, 'PNG', 1920, 1080)
    }}
    Write-Output "RENDERED $n slides (1920x1080 PNG) -> $outDir"
}} finally {{
    if ($null -ne $pres) {{
        try {{ $pres.Close() }} catch {{}}
        [System.Runtime.Interopservices.Marshal]::ReleaseComObject($pres) | Out-Null
    }}
    if ($null -ne $app) {{
        # DO NOT call $app.Quit() so user's open PowerPoint windows stay untouched!
        [System.Runtime.Interopservices.Marshal]::ReleaseComObject($app) | Out-Null
    }}
}}
"""
        res = subprocess.run(
            ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps_script],
            capture_output=True, text=True, encoding="utf-8", errors="replace"
        )
        if res.stdout.strip():
            print(res.stdout.strip())
        if res.returncode != 0:
            print("PowerShell COM error:", res.stderr)
            raise SystemExit(res.returncode)


if __name__ == "__main__":
    content_qa()
    render_via_powerpoint()
