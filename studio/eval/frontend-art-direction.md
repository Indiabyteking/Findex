# Findex Wave 7 Frontend Art Direction & Typography Specification

> **Artistic Direction**: **Neo-Editorial Paper-Cut Minimalism × Kinetic 2D Ink Atelier（新现代主义金融画刊 × 极简折纸二维动效）**
> **Design Ethos**: Think *Kinfolk / Monocle / Financial Times Weekend* editorial calm fused with Dieter Rams architectural precision and hand-folded origami 2D motion — generous gallery whitespace, sculptural high-display typography, razor-sharp hairline geometry, warm paper tactility, and zero visual noise.
> **Hard Constraints**: Zero external npm dependencies; works identically in `npm start` (`http://127.0.0.1`) AND standalone offline `Findex.html` (`file://`); strictly GPU composite-only animations (`transform`, `opacity`, `stroke-dashoffset`) with full `@media (prefers-reduced-motion: reduce)` respect; 100% backward-compatible with all existing `FinArt`, `FinDeskFonts`, `data-*` hooks, and unit test class contracts (`work-stage-svg`, `st-nib`, `ctx-ring`, `fold-bird`, `flight-path`).

---

## 1. Verified Local Machine Fonts & Live Webfont CDNs (Probed 2026-12-12)

### 1.1 Locally Installed High-Display Fonts on This Windows Workstation (562 fonts inspected)
These high-craft typefaces are **already installed locally** — our offline fallback stack MUST prioritize them so standalone `file:///.../Findex.html` NEVER degrades to blurry `SimSun` (`宋体`)!
- **CJK High-Display Serif**: `"Noto Serif SC"` (`NotoSerifSC-VF.ttf` variable font!), `"Source Han Serif CN"` / `"思源宋体 CN"` (7 weights: ExtraLight → Heavy!), `"Source Han Serif SC"`, `"STZhongsong"` (`华文中宋`), `"Songti SC"` (macOS)
- **CJK Crisp Geometric Sans**: `"Noto Sans SC"` (`NotoSansSC-VF.ttf` + Regular/Medium/Bold), `"PingFang SC"` / `"苹方_中等"` / `"苹方_粗体"`, `"HarmonyOS Sans SC"`, `"MiSans"`, `"DengXian"`, `"Microsoft YaHei UI"`
- **Latin Editorial Serif**: `"Anthropic Serif"`, `"Baskerville Old Face"`, `"Palatino Linotype"`, `"Georgia"`
- **Latin Crisp Sans**: `"Anthropic Sans"`, `"Segoe UI Variable"`, `"Segoe UI"`
- **Financial Tabular Mono**: `"SF Mono"`, `"Cascadia Mono"`, `"Consolas"`

### 1.2 Live-Verified Fast Webfont CDNs (All HTTP 200, `ACAO: *`)
| Role | Verified Endpoint | Latency | Notes |
|---|---|---:|---|
| **Primary Latin Display + Sans + Mono (Lightweight ~15 KB CSS)** | `https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,600;1,6..72,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap` | `~600ms` (`woff2 280ms`) | `ACAO: *`. Keep CJK separate so first paint is instant! |
| **China Mirror Fallback (Identical Query)** | `https://fonts.loli.net/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,600;1,6..72,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap` | `~800ms` | `ACAO: *`. Auto-fallback if Google Fonts link fails/times out. |
| **Conditional CJK Webfont (Only if local `Noto Serif SC` / `Noto Sans SC` missing)** | `https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;600;700&family=Noto+Sans+SC:wght@400;500;600;700&display=swap` (fallback: `fonts.loli.net`) | `~1100ms` | **CRITICAL PERF**: Full CJK CSS is `~810 KB` of unicode-range slices; load ONLY asynchronously when local CJK serif/sans isn't already available (or via `media="print" onload="this.media='all'"` non-blocking swap)! |
| **Secondary Latin Backup (jsDelivr)** | `https://cdn.jsdelivr.net/npm/@fontsource/{fraunces,newsreader,plus-jakarta-sans,jetbrains-mono}@5/index.css` | `560–653ms` | `ACAO: *`. |
| **DO NOT USE** | `chinese-fonts-cdn.deno.dev` | `ERR` | Failed live probe (`fetch failed`). |

---

## 2. High-Display Typography System & 3 Switchable Presets (`desk-fonts.js`)

### 2.1 Core CSS Font Variables
```css
:root {
  --font-display: "Fraunces", "Newsreader", "Noto Serif SC", "Source Han Serif CN", "思源宋体 CN", "STZhongsong", "Songti SC", "Baskerville Old Face", "Palatino Linotype", Georgia, serif;
  --font-serif:   "Newsreader", "Anthropic Serif", "Noto Serif SC", "Source Han Serif CN", "思源宋体 CN", "STZhongsong", "Songti SC", Georgia, serif;
  --font-sans:    "Plus Jakarta Sans", "Anthropic Sans", "Noto Sans SC", "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Microsoft YaHei UI", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono:    "JetBrains Mono", "SF Mono", "Cascadia Mono", Consolas, ui-monospace, monospace;
}
```
- **Font Rendering Discipline**:
  - Enable `font-optical-sizing: auto; -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;` on display/editorial text.
  - Enforce `font-variant-numeric: tabular-nums lining-nums;` on ALL prices, KPIs, percentage badges, table numeric cells, `tok/s`, context pills, and SVG axis ticks!

### 2.2 Typographic Scale & Optical Rhythm
| Element | Font Token | Size & Weight | Line-Height | Letter-Spacing |
|---|---|---|---|---|
| **Hero Display Headline** | `--font-display` | `clamp(34px, 4.1vw, 54px)` · `600` | `1.12` | `-0.028em` (`0.01em` CJK) |
| **Brand Wordmark** | `--font-display` | `18px` · `600` | `1.0` | `-0.02em` |
| **Report / Brief Headline** | `--font-display` | `clamp(21px, 2.1vw, 26px)` · `600` | `1.28` | `-0.018em` |
| **Prose H1 / H2 / H3** | `--font-display` / `--font-serif` | `21px / 17.5px / 15.5px` · `600` | `1.35` | `-0.012em` |
| **Editorial Body Prose** | `--font-sans` (or `--font-serif` in `studio`) | `14.5px` · `400` | `1.85` | `0.004em` |
| **UI Chrome / Nav / Chips** | `--font-sans` | `12.5px–13.5px` · `500` | `1.4` | `0.005em` |
| **Micro Eyebrows / Stamps** | `--font-mono` | `10.5px–11px` · `500` | `1.2` | `0.08em` uppercase |
| **KPI Big Values** | `--font-display` + `tabular-nums` | `clamp(20px, 2vw, 25px)` · `600` | `1.15` | `-0.02em` |
| **Financial Tables / Quotes** | `--font-mono` + `tabular-nums` | `12.5px` · `400/500` | `1.55` | `-0.01em` |

### 2.3 `FinDeskFonts` API Contract (Preserves `select`)
`@motion-artist` exposes on `globalThis.FinDeskFonts`:
- `select(files)` — existing local custom font loader (unchanged contract!).
- `presets` — ordered array of 3 curated presets:
  1. **`editorial`（典藏刊物 · Default）**: Display `Fraunces + Noto Serif SC` / Prose `Plus Jakarta Sans + Noto Sans SC` / Mono `JetBrains Mono + SF Mono`. Warm literary authority + razor-sharp UI readability.
  2. **`modern`（现代极简）**: Display `Plus Jakarta Sans + Noto Sans SC` (tight `-0.03em` tracking, 600–700 weight) / Prose `Plus Jakarta Sans + Noto Sans SC` / Mono `JetBrains Mono + SF Mono`. Clean Swiss gallery minimalism.
  3. **`studio`（研报精排）**: Display `Newsreader + Source Han Serif CN` / Prose `Newsreader + Noto Serif SC` (full bookish serif prose for deep reading!) / Mono `JetBrains Mono + SF Mono`.
- `getPreset()` → returns active preset key (`"editorial" | "modern" | "studio"`, persisted in `localStorage["findex.fontPreset"]`).
- `setPreset(id)` → updates `document.documentElement.dataset.fontPreset`, updates CSS variables on `:root`, persists to `localStorage`, and dispatches `CustomEvent("findex:font-preset", { detail: { id } })`.

---

## 3. Color Palette & Surface System — Archival Light & Obsidian Dark

### 3.1 Light Theme: **Warm Archival Cotton Atelier** (Default)
| Token | Hex | Role |
|---|---|---|
| `--bg` / `--desk-bg` | `#FAF8F2` | Primary canvas (warm archival cotton, never sterile `#FFFFFF`) |
| `--surface` / `--desk-paper` | `#FFFDF8` | Elevated cards, composer, tearsheet surface (with subtle 1px hairline) |
| `--surface-subtle` | `#F3EFE6` | Sidebar, recessed panels, user prompt card, table header band |
| `--ink` / `--text` | `#191D1A` | Deep sumi charcoal primary text (contrast `> 14:1` on cotton) |
| `--ink-2` / `--muted` | `#525953` | Secondary metadata, sublabels, table captions |
| `--ink-3` | `#7D847E` | Hairline labels, timestamps, placeholders |
| `--line` / `--desk-line` | `rgba(27, 67, 50, 0.11)` | Ultra-crisp architectural hairlines (`1px`) |
| `--line-strong` | `rgba(27, 67, 50, 0.22)` | Hover & focus card borders |
| `--accent` / `--desk-pine` | `#1B4332` | Deep Forest Verdigris (primary actions, active accents, bull edge) |
| `--accent-soft` | `rgba(27, 67, 50, 0.08)` | Subtle pill & focus halo fill |
| `--vermilion` | `#C85A32` | Warm Vermilion Seal (risk, bear edge, stop-loss, wax-seal stamp) |
| `--brass` | `#B68232` | Burnished Brass (origami fold highlight, verdict accent, gold sparks) |
| `--chart-1..6` | `#1B4332`, `#B68232`, `#4F7B66`, `#C85A32`, `#5B6D82`, `#8A6B52` | Harmonious editorial print palette for all 6 SVG chart types |

### 3.2 Dark Theme: **Deep Obsidian Cedar Atelier** (`[data-theme="dark"]`)
| Token | Hex | Role |
|---|---|---|
| `--bg` / `--desk-bg` | `#111613` | Deep obsidian cedar canvas (warm organic dark, never cold `#000` or navy) |
| `--surface` / `--desk-paper` | `#171D19` | Elevated cards, composer, modals |
| `--surface-subtle` | `#1D2520` | Sidebar, recessed panels, user prompt card |
| `--ink` / `--text` | `#ECEEE6` | Moonlit ivory primary text (`> 13:1` contrast) |
| `--ink-2` / `--muted` | `#A5B0A8` | Secondary labels & metadata |
| `--ink-3` | `#748078` | Timestamps & subtle ticks |
| `--line` / `--desk-line` | `rgba(236, 238, 230, 0.09)` | Crisp moonlit hairline dividers |
| `--line-strong` | `rgba(139, 211, 168, 0.26)` | Interactive focus borders |
| `--accent` / `--desk-pine` | `#8BD3A8` | Luminous Celadon (primary accents, active states, bull highlights) |
| `--accent-soft` | `rgba(139, 211, 168, 0.12)` | Subtle hover & active pill fill |
| `--vermilion` | `#E47B5B` | Soft Terracotta Coral (bear/risk accents) |
| `--brass` | `#E5B567` | Warm Luminous Amber (origami fold, verdict glow, sparks) |
| `--chart-1..6` | `#8BD3A8`, `#E5B567`, `#63A789`, `#E47B5B`, `#87A8C4`, `#C8A07E` | Luminous print-on-obsidian chart palette |

### 3.3 Tactile Paper Micro-Grain (Pure CSS/SVG, Zero Raster Assets)
Subtle `1.8%` opacity inline SVG `<feTurbulence>` noise overlay (or fine architectural dot-grid on hero canvas only, `pointer-events: none`) gives the cotton/obsidian background genuine editorial print warmth without hurting text crispness or GPU performance.

---

## 4. 2D Minimalist Motion System & Shared Class Hooks (`@motion-artist` ↔ `@ui-designer`)

### 4.1 Motion Philosophy (Animate + Choreograph + Animation-Performance)
- **Strict GPU Composite-Only**: Animate ONLY `transform`, `opacity`, and SVG `stroke-dashoffset`. Zero layout-triggering keyframes (`width`, `height`, `top`, `left`, `margin`).
- **Signature Curves**:
  - `--ease-paper: cubic-bezier(0.22, 1, 0.36, 1)` (unfolding crisp deceleration for entrances, panels, modals)
  - `--ease-float: cubic-bezier(0.45, 0.05, 0.55, 0.95)` (serene organic breathing for 2D wren hover/bob)
  - `--ease-spring: cubic-bezier(0.34, 1.4, 0.64, 1)` (tactile playful micro-spring on wren click boop, send button, active badge)
- **Hero Entrance Choreography**: Stagger landing elements by `55ms` (`heroScene` → `eyebrow` → `display headline` → `composer` → `starter pills` → `market ticker strip`), total reveal `<= 420ms`, never blocking input focus!
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` freezes looping bird/orbit/dash keyframes while keeping crisp static 2D paper-cut artwork visible.

### 4.2 Shared `FinArt` API & CSS Class Hook Contract
`@motion-artist` MUST preserve all existing exports AND add the two new 2D scene APIs so `@ui-designer` can call them safely (with graceful fallback if omitted):

| Export / Hook | Owner | Contract & Class Names |
|---|---|---|
| `FinArt.bird(small)` | `@motion-artist` | Preserves `.fold-bird`, `.bird-figure`, `.bird-wing`, `.bird-fold` (upgraded fold shading + dark-mode-safe CSS variables). |
| `FinArt.flight()` | `@motion-artist` | Preserves `.flight-path` (upgraded graceful calligraphic ink-dash flight arc). |
| **`FinArt.heroScene()`** *(NEW)* | `@motion-artist` | Serene Neo-Editorial 2D landing centerpiece (`viewBox="0 0 420 148"`, class `hero-scene-svg`): subtle breathing brass orbital sun-ring (`.hs-orbit`), animated calligraphic dashed flight trail (`.hs-trail`), layered origami wren gliding calmly (`.hs-bird`, `.hs-wing`, `.hs-tail`, `.hs-eye`), minimalist geometric compass/spark motes (`.hs-spark`), interactive hover/click flutter class `.is-boop` (toggled by `@ui-designer` on click!). |
| `FinArt.workStage(phase)` | `@motion-artist` | Preserves `.work-stage-svg`, `.st-bird`, `.st-wing`, `.st-tail`, `.st-eye`, `.st-nib` (required by existing unit tests!). Elevates all 6 mini-films (`think`, `data`, `quant`, `market`, `write`, `deliver`) with crisp paper-cut geometry and theme-aware `var(--desk-paper)` / `var(--desk-pine)` / `var(--brass)` / `var(--vermilion)` fills. |
| **`FinArt.emptyScene(kind)`** *(NEW)* | `@motion-artist` | Minimalist 2D ink-line vignettes (`viewBox="0 0 120 88"`, class `empty-scene-svg`) for `kind`: `"data"` (folded spreadsheet & subtle compass dot), `"history"` (open archival folio & floating feather), `"files"` (stacked parchment dossier & wax seal). |
| `FinArt.ctxRing(pct)` | `@motion-artist` | Preserves `.ctx-ring` class with smooth `stroke-dashoffset` transition. |
| `FinArt.icon(name, size)` | `@motion-artist` | Preserves all existing icon names + adds `"type"` (typography preset icon: crisp `Aa` or serif `A` glyph) for `@ui-designer`'s minimalist font preset toggle! |
| `studio/dist/brand.svg` | `@motion-artist` | Updated paper-cut origami wren mark harmonized with `#1B4332` / `#B68232` / `#FAF8F2`. |

### 4.3 Shared CSS Classes `@ui-designer` Styles in `desk.css`
- `.hero-scene-wrap` / `.hero-scene-svg` (plus `.hs-orbit`, `.hs-trail`, `.hs-bird`, `.hs-wing`, `.hs-tail`, `.hs-eye`, `.hs-spark`, `.is-boop`)
- `.empty-scene-wrap` / `.empty-scene-svg` (subtle `opacity: 0.9` idle float)
- `.font-preset-btn` / `[data-font-preset="editorial|modern|studio"]`
- `.st-enter` smooth `220ms` phase crossfade on `.work-stage-svg`
- Preserve ALL existing functional hooks (`data-ctx-pill`, `data-tok-pill`, `data-work-files`, `data-work-plan`, `data-working-card`, `data-input`, `data-files-pane`, `callout-debate-grid`, `safeColor`).

---

## 5. Parallel Implementation Checklist
- **`@motion-artist`** (`desk-fonts.js`, `index.html`, `desk-art.js`, `brand.svg`):
  1. Wire lightweight Latin Google Fonts + `fonts.loli.net` fallback + conditional CJK webfont loader + `FinDeskFonts.{presets, getPreset, setPreset, select}`.
  2. Craft `FinArt.heroScene()`, `FinArt.emptyScene(kind)`, `"type"` icon, upgraded `bird()`/`flight()`/6-phase `workStage()`, and refined `brand.svg`.
- **`@ui-designer`** (`desk.css`, `studio.js`, `ui.js`, `desk-files.js`, `model-settings.js`):
  1. Implement the Warm Archival Cotton / Deep Obsidian Cedar token palette, high-display typographic hierarchy, and minimalist one-click `字体预设` switcher (`典藏刊物 / 现代极简 / 研报精排`).
  2. Integrate `FinArt.heroScene()` on the Landing Page (with 55ms choreographed entrance & click-boop), `FinArt.emptyScene(...)` in empty states, editorial message rhythm, chart mount polish, and Tearsheet print alignment (`desk-files.js`), then verify in headless Chrome (`PORT=4198`).
