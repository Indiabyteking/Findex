# Findex Wave 8 Revolutionary Frontend Layout & Derivative Studio Strategy

> **User Mandate**: *"我的意思是全部的前端，你的页面布局完全没有改啊，可以添加一些衍生的实用功能，不重要的可以折叠。制定详细的修改策略后执行修改，要有创意，你原来的修改完全不具备革命性。"*
> **Design Thesis**: **Spatial Liberation × Progressive Disclosure × Living 2D Paper-Cut Atelier**
> Keep Wave 7's Warm Archival Cotton (`#FAF8F2`) / Deep Obsidian Cedar (`#111613`) palette and high-display typography (`Fraunces` / `Noto Serif SC` / `Plus Jakarta Sans` / `JetBrains Mono`), while **re-architecting EVERY single screen's spatial topology** — collapsing permanent chrome into whisper-thin collapsible surfaces (+182px horizontal canvas gain!) and adding high-craft, zero-dependency derivative financial tools that appear ONLY when summoned.

---

## 1. Core Spatial Principles (Why Wave 8 Feels Revolutionary)

1. **Collapse the Unimportant by Default (Progressive Disclosure)**:
   - Permanent 238px sidebar → **56px Ultra-Minimalist Collapsible Icon Rail** (default collapsed on desktop, expands smoothly to 252px on click or `Ctrl+B`/`⌘B`).
   - Heavy boxed full-width top bar → **Borderless Floating Corner HUD** (no horizontal rule cutting the page in half; content floats up into pure gallery air).
   - Static clutter of starter prompt rows & always-on market strips → **`/` Slash-Workflow Popover** inside the composer + **Collapsible Bottom Studio Dock** (default collapsed to a sleek 38px two-tab pill bar).
   - Blocking modal file previews → **In-Pane Split Preview** inside the right Workspace Files pane (`文件目录 | 分屏预览`, smoothly widening to 460px side-by-side with the conversation).
   - Long-report navigation friction → **Zen Focus Reading Mode (`专注阅读`)** + **Collapsible Floating Section TOC Rail** (auto-mounted for reports with ≥3 headings).
2. **Every Utility Is Real, Local, and Zero-Latency**:
   - No decorative fake widgets! The collapsible **Financial Micro-Calculator** delegates directly to Findex's deterministic `FinDeskTools.execute("finance", ...)` engine; `#market` runs live `FinMarket` search + multi-range SVG charts; every AI Markdown table gets hover **Sort / Copy Excel TSV / Export CSV**; every SVG chart gets hover **SVG / 2x PNG / Zoom**; `Ctrl+K` / `⌘K` launches an instant Raycast/Linear-style Command Palette across every view, thread, setting, and workflow!
3. **2D Vector Art Reacts to Human Intent**:
   - Homepage origami wren transitions organically through `idle` → `.is-typing` (attentive forward lean + gentle orbital acceleration + ink-dot ripples while user types) → `.is-sending` (upward swoop on submit) + `.is-boop` (playful spring click flutter).
   - Dragging any `.csv/.xlsx/.dta/.md/.docx` over the browser window unveils a full-viewport frosted **2D Origami Envelope Drop Overlay (`FinArt.dropScene()`)**.

---

## 2. Screen-by-Screen Spatial Re-Architecture

### 2.1 Global Shell: 56px Collapsible Icon Rail + Floating Corner HUD

```text
[56px Rail]   Floating HUD Left: [☰] Context Title          Floating HUD Right: [⌘K] [专注] [文件 2] [Model]
┌────────┐   ┌───────────────────────────────────────────────────────────────────────────────────────────────┐
│  [🐦]  │   │                                                                                               │
│  ────  │   │                                                                                               │
│  [+]   │   │                        SERENE GALLERY CANVAS (+182px wider!)                                  │
│  [⌂]   │   │                                                                                               │
│  [📈]  │   │                                                                                               │
│  [◫]   │   │                                                                                               │
│  [◷]   │   │                                                                                               │
│  [✦]   │   │                                                                                               │
│        │   │                                                                                               │
│  [Aa]  │   │                                                                                               │
│  [☾]   │   │                                                                                               │
│  [⚙]   │   │                                                                                               │
└────────┘   └───────────────────────────────────────────────────────────────────────────────────────────────┘
```

- **Icon Rail (`studio.js` + `desk.css`)**:
  - Default collapsed (`56px`, persisted in `localStorage["findex.railExpanded"] = "0"`). Hovering any icon shows a crisp minimalist tooltip pill (`data-tip`).
  - Expanded state (`252px`, toggled by rail button or `Ctrl+B` / `⌘B`): reveals brand wordmark, nav labels, collapsible "近期研究" recent threads list, and full font/theme/settings footer.
  - Mobile (`<= 900px`): rail hidden off-canvas, opens cleanly as slide-over drawer via HUD left button.
- **Floating Corner HUD (`studio.js` + `desk.css`)**:
  - Replaces opaque full-width `.desk-top` bar with two floating glass/paper corner clusters (`pointer-events: none` on wrapper, `pointer-events: auto` on pills):
    - **Left Cluster**: Compact Rail Expand/Collapse toggle (`icon("railRight"|"railLeft")`) + subtle route/thread title pill (only when scrolled or on subpages/threads).
    - **Right Cluster**:
      1. **`⌘K` Pill** (`Ctrl+K` / `⌘K` Command Palette trigger, `font-mono` keycap badge)
      2. **Focus Mode Pill (`专注`)** (visible on `#thread/...`, toggles Zen Focus Reading Mode!)
      3. **Files Pane Pill** (`工作区文件 · N`, visible on `#thread/...`, toggles right pane)
      4. **Model Status Pill** (existing click-to-open Model/API settings, keeping green live indicator dot)

### 2.2 Homepage Canvas (`#home`): Living Origami Atelier + Slash Composer + Collapsible Studio Dock

```text
                           ╭─────────────────────────────────────────╮
                           │   [ Living 2D Origami Hero Scene ]      │  <- reacts: idle / .is-typing / .is-sending / .is-boop
                           ╰─────────────────────────────────────────╯
                                 "此刻，你想洞察哪一份资产？"            <- Fraunces + Noto Serif SC display (clamp 34-54px)

                    ┌──────────────────────────────────────────────────────┐
                    │ 输入研究问题，或键入 / 唤起机构研报、DCF、实证模板…      │
                    │                                                      │
                    │  [📎 上传]  [/ 模板]  [128K ○]              [↑ 发送]  │
                    └──────────────────────────────────────────────────────┘
                    ┌──────────────────────────────────────────────────────┐  <- Default COLLAPSED (38px whisper bar)
                    │  ⌄ 展开工作台拓展坞  ·  [ 📈 实盘行情画廊 ]  [ ⊞ 金融微计算台 ]  │
                    └──────────────────────────────────────────────────────┘
                    (Expands smoothly below on click into Sparkline Gallery OR Instant 4-Tab Finance Micro-Calculator!)
```

- **Typing-Reactive 2D Hero**:
  - Binding `input` event on `[data-input]` toggles `.is-typing` on `.hero-scene-wrap` (debounced 1400ms idle reset); clicking hero triggers `.is-boop`; submitting triggers `.is-sending` (380ms glide before routing to `#thread/...`).
- **`/` Slash-Workflow Picker (`WORKFLOW_TEMPLATES`)**:
  - Typing `/` as the first character in `[data-input]` OR clicking the subtle `/` trigger button opens a crisp floating popover above the composer listing 8 curated institutional workflows (`深度研报 Tearsheet`, `两阶段 DCF 估值`, `多表面板实证`, `固收久期与期货套保`, `期权保护与雪球测算`, `财富适当性体检`, `财报排雷审计`, `宏观多空配置辩论`) with arrow-key + Enter selection!
- **Collapsible Bottom Studio Dock (Default Collapsed!)**:
  - Persisted in `localStorage["findex.homeDock"]` (`"closed"` default, `"market"`, or `"calc"`).
  - **Collapsed**: A single architectural hairline pill bar at the bottom of the hero — keeps the homepage 100% calm and minimal!
  - **Expanded → Tab 1 (`实盘行情画廊`)**: Compact horizontal grid of live market cards with inline **SVG Sparklines**, current price, daily % badge, and click-to-inspect / click-to-analyze.
  - **Expanded → Tab 2 (`金融微计算台`)**: Instant 4-tab local calculator (`DCF/WACC`, `复利/CAGR`, `债券久期/YTM`, `BS期权定价`) powered by `FinDeskTools.execute("finance", ...)` with live recalculation and 1-click **"带入对话深度分析 ↗"**!

### 2.3 Thread Workspace (`#thread/:id`): Zen Reading + Split Preview + Floating TOC + Interactive Tables/Charts

```text
[56px]  ┌──────────────────────────────────────────────┬────────────────────────────────────────┐
│Rail│  │ [TOC ▾]                                      │  [ 文件目录 ]  [ 分屏预览 ✓ ]     [✕]  │
│    │  │   ┌─ Executive Brief Masthead ────────────┐  │  ────────────────────────────────────  │
│    │  │   │ Stance · KPIs (tabular) · Triggers    │  │  # 宁德时代 (300750.SZ) 深度简报        │
│    │  │   └───────────────────────────────────────┘  │  [复制 MD] [下载 Word] [打印 Tearsheet] │
│    │  │   ┌─ Bull ─────────┐ ┌─ Bear ─────────────┐  │                                        │
│    │  │   └────────────────┘ └────────────────────┘  │  Full rendered Markdown / CSV Data     │
│    │  │   Prose + Interactive Table [排序|Excel|CSV] │  side-by-side — zero blocking modal!   │
│    │  │   Interactive Chart [SVG|PNG|放大]           │                                        │
│    │  │   ┌─ Composer ────────────────────────────┐  │                                        │
└────┘  └──────────────────────────────────────────────┴────────────────────────────────────────┘
```

- **Zen Focus Reading Mode (`body.is-focus-mode` / `.desk-shell.is-focus`)**:
  - 1-click HUD toggle (or `Ctrl+Shift+F` / via `⌘K`): smoothly collapses icon rail and right workspace pane, widens center editorial reading column to a serene `760px` Monocle magazine spread, dims non-essential chrome, and shows a single floating `"退出专注"` exit pill.
- **Floating Collapsible Section TOC Rail (`FinStudioTools.extractToc`)**:
  - On any rendered AI answer with `>= 3` `h2`/`h3` headings, shows a subtle right-edge / top-right collapsible outline button (`目录 · N 节`) that unfolds a smooth jump-link card (`scrollIntoView({ behavior: "smooth" })`) — lifesaver on 10-question reports and 8-part mega-docs!
- **Split-Pane Live Artifact Preview (Right Workspace Pane)**:
  - Right pane gains a clean segmented header when a file is previewed: **`文件列表`** | **`分屏预览`** (and widens smoothly from `316px` to `460px` in preview mode, collapsible anytime).
  - Clicking "预览" on any delivered `F1 (.md/.docx/.html)` or attached/cleaned `T1 (.csv/.xlsx)` opens it RIGHT INSIDE the split pane (formatted Markdown via `FinUI.renderProse` or clean sortable data preview table for CSV/tables, with instant `下载 MD / Word / HTML / 打印` buttons) instead of hijacking the screen with a modal!
- **Interactive Tables & Charts (`FinStudioTools.enhanceAnswerEl`)**:
  - Every `.table-scroll` gets a subtle hover toolbar (`opacity: 0 → 1` on hover/focus-within): **表头点击排序** (numeric-aware asc/desc with subtle `↑/↓` indicator), **复制 Excel (TSV)**, **导出 CSV**.
  - Every `.fin-chart-card` gets a subtle hover toolbar: **下载 SVG**, **导出 2x 高清 PNG** (canvas rasterization of serialized inline SVG with theme background!), **全屏放大** (clean `<dialog>` lightbox).

### 2.4 Re-Architected Sub-Pages (`#market`, `#data`, `#history`) + `⌘K` Command Palette

1. **`#market` — Interactive Global Market Terminal (`FinStudioTools.renderMarketTerminal`)**:
   - Top **Global Symbol Search Bar** (`A股 / 港股 / 美股`, e.g., `宁德时代`, `300750`, `00700`, `NVDA`, `MSFT`) backed by `FinMarket.searchSecurities` / `FinMarket.resolveAny`.
   - Asset category tabs + **Sparkline Asset Cards** (each showing symbol, live price, % change pill, and crisp 24-point inline SVG sparkline!).
   - **Expandable Interactive Chart & Valuation Inspector**: clicking ANY card or searched stock smoothly unfolds a studio inspector panel above/beside the grid showing:
     - Multi-range interactive SVG price chart (`1M` / `3M` / `6M` / `1Y` / `3Y`, fetched on demand via `FinMarket.get(asset, months)`) with hover crosshair/readout + high/low/period-change stats,
     - Valuation chips (`PE-TTM`, `PB`, `总市值`, `行业`) when available,
     - 1-click **"发起机构深度研报 ↗"** button that routes directly to a new thread with a rich Tearsheet prompt!
2. **`#data` — Visual Dataset Vault**:
   - Clean 2-column / responsive editorial card grid for uploaded & saved datasets (`T1`, `T2`, ...): row × column counters (`tabular-nums`), top column-name tag pills (`+N` overflow), collapsible inline **前 5 行样本快览** accordion right inside the card, checkbox multi-select, and 1-click **"携所选表开启实证研究 ↗"**!
   - When empty, renders `@motion-artist`'s `FinArt.emptyScene("data")`.
3. **`#history` — Chronological Editorial Timeline**:
   - Replaces flat list with clean date-grouped editorial timeline (**今天 / 昨天 / 近 7 天 / 更早**) featuring instant live keyword filter bar, delivered-file count badges, message count, and clean 1-click delete with confirmation.
   - When empty, renders `FinArt.emptyScene("history")`.
4. **`Ctrl+K` / `⌘K` Global Command Palette (`FinStudioTools.openCommandPalette`)**:
   - Raycast/Linear-style centered frosted dialog with instant fuzzy filter and `↑ / ↓ / Enter / Esc` navigation across:
     - **快捷动作** (`新建对话`, `切换专注阅读`, `展开/收起侧边栏`, `切换亮/暗主题`, `切换字体风格`, `打开金融微计算台`, `配置模型与上下文`)
     - **页面跳转** (`首页画布`, `行情终端`, `资料金库`, `工作方法`, `对话时间轴`)
     - **8 套机构研究模板** (`/tearsheet`, `/dcf`, `/empirical`, `/bond`, `/options`, `/wealth`, `/forensic`, `/macro`)
     - **最近对话** (jump straight to any `#thread/:id`).

---

## 3. Exact Shared Interface Contract (Zero Conflicts Across All 3 Builders)

### 3.1 `@motion-artist` (`studio/dist/index.html`, `studio/dist/desk-art.js`, `studio/dist/desk-fonts.js`)
1. **`index.html`**: Add `<script src="desk-studio-tools.js"></script>` immediately before `<script src="studio.js"></script>`.
2. **`FinArt` additions (all existing methods & `.work-stage-svg` / `.st-nib` / `.ctx-ring` / `.hero-scene-svg` / `.empty-scene-svg` classes 100% preserved!)**:
   - `heroScene()` CSS state hooks: `.is-typing` (attentive lean + brisker brass orbit + ink-dot pulse), `.is-sending` (upward swoop glide), `.is-boop` (existing spring flutter).
   - `dropScene()` → `<svg class="drop-scene-svg" viewBox="0 0 180 120">...</svg>` (2D origami unfolding envelope + gliding wren for global drag-drop overlay).
   - `miniCalcScene()` → `<svg class="mini-calc-svg" viewBox="0 0 88 64">...</svg>` (whisper-minimal geometric compass/abacus accent for Quick Calc header).
   - `icon(name, size)` additions: `"railLeft"`, `"railRight"`, `"command"`, `"focus"`, `"expand"`, `"collapse"`, `"tableSort"`, `"image"`, `"split"`, `"slash"`, `"chevronRight"` (keeping `"calc"`, `"trash"`, `"type"`, `"eyeOff"`, and all prior icons intact!).

### 3.2 `@widget-architect` (`studio/dist/desk-studio-tools.js` → `globalThis.FinStudioTools`)
Must be **pure vanilla IIFE**, **zero external dependencies**, **XSS-safe** (escape every untrusted string via internal `esc()`), and **Node.js-import safe** (no top-level `document`/`window` assumption!).

```js
globalThis.FinStudioTools = {
  // 1. Curated 8 institutional slash workflows
  WORKFLOW_TEMPLATES: [
    // { id, cmd, title, tag, icon, prompt }  (cmd e.g. "/tearsheet", "/dcf", "/did", "/bond", "/options", "/wealth", "/forensic", "/macro")
  ],

  // 2. Collapsible 4-Tab Local Financial Micro-Calculator (uses FinDeskTools.execute("finance", ...))
  CALC_TABS: [
    // { id: "dcf" | "cagr" | "bond" | "option", label }
  ],
  computeQuickCalc(tab, inputs), // Pure deterministic async helper (testable directly in Node.js!)
  renderQuickCalc(tab, state),   // Returns clean HTML string (.qcalc-root)
  bindQuickCalc(root, { onSendToChat, notify, onTabChange }),

  // 3. Interactive Market Terminal (#market) & Compact Sparkline Strip (Home Dock)
  sparklineSvg(values, { width, height, up }), // Pure inline SVG sparkline (safe, zero deps)
  renderMarketTerminal(state),                 // Global search + sparkline grid + inspector host (.mterm-root)
  bindMarketTerminal(root, { onAnalyzeSymbol, notify, quotes }),

  // 4. Post-render Answer Enhancers (Interactive Tables + Chart SVG/PNG/Zoom + TOC)
  extractToc(articleEl),                       // Returns [{ id, level, text }] when >=3 headings (assigns stable ids)
  enhanceAnswerEl(articleEl, { notify }),      // Idempotent (`data-enhanced="1"`): adds table sort/TSV/CSV + chart SVG/PNG/zoom

  // 5. Global Ctrl+K / ⌘K Command Palette
  openCommandPalette({
    sessions, activeId, view, dark, focusMode, railExpanded, fontPreset, contextWindow,
    onAction // receives { type: "nav"|"new"|"thread"|"template"|"toggleFocus"|"toggleRail"|"toggleTheme"|"cycleFont"|"openSettings"|"openCalc", payload? }
  })
};
```

### 3.3 `@ui-designer` (`studio/dist/desk.css`, `studio/dist/studio.js`, `studio/dist/ui.js`, `studio/dist/desk-files.js`, `studio/dist/model-settings.js`)
- **All existing test/functional selectors preserved 100%**: `data-ctx-pill`, `data-tok-pill`, `data-work-files`, `data-work-plan`, `data-working-card`, `data-input`, `data-files-pane`, `callout-debate-grid`, `safeColor`, `answer`/`render` error boundaries, `compactSessionsForStorage`.
- **Keyboard Shortcuts Wired in `studio.js`**:
  - `Ctrl+K` / `⌘K` → `FinStudioTools.openCommandPalette(...)`
  - `Ctrl+B` / `⌘B` → Toggle 56px Icon Rail ↔ 252px Drawer
  - `Ctrl+Shift+F` → Toggle Zen Focus Reading Mode (on thread view)
  - `Esc` → Close Slash Popover / Focus Mode / Split Preview cleanly
- **CSS Architecture Prefix Convention** (avoiding selector collisions with `@widget-architect`):
  - Rail & HUD: `.desk-shell.rail-collapsed`, `.desk-rail`, `.desk-hud`, `.hud-pill`
  - Home Dock & Slash Menu: `.home-dock`, `.home-dock.is-open`, `.slash-menu`, `.drop-overlay`
  - Thread Focus, TOC & Split Preview: `.desk-shell.is-focus`, `.toc-rail`, `.files-pane.is-preview`, `.split-preview-body`
  - Widgets styled cohesively in `desk.css`: `.qcalc-*`, `.mterm-*`, `.cmdk-*`, `.tbl-tools`, `.chart-tools`

---

## 4. Verification & Acceptance Criteria (`@ui-designer` + `@verifier`)
- **Build & Offline**: `npm run build` bundles `desk-studio-tools.js` cleanly into standalone `Findex.html` (0 `vm.Script` errors; works identically over `http://127.0.0.1` and `file:///.../Findex.html`).
- **Tests**: All existing `73/73` tests + new Wave 8 regression tests (`FinStudioTools.WORKFLOW_TEMPLATES`, `computeQuickCalc` deterministic DCF/Bond/Option/CAGR, `extractToc`, `sparklineSvg`, `FinArt.dropScene`/`miniCalcScene` + new icons, XSS escaping) pass 100%.
- **Real Browser Visual Inspection**: Dramatic, unmistakable spatial reinvention verified in headless Chrome across Collapsed 56px Rail Landing (Light & Dark), Expanded Bottom Dock (Quick Calc + Sparklines), `⌘K` Command Palette, Split-Pane Preview + Floating TOC + Focus Mode on 81k `.md` thread, Interactive `#market` Terminal, `#data` Vault, `#history` Timeline, and Mobile `390x844` — **0 console errors, 0 page errors, 0 overflow**.
