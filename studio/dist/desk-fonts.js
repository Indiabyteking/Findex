(() => {
  "use strict";

  const STORAGE_KEY = "findex.fontPreset";
  const DEFAULT_PRESET_ID = "editorial";

  // Verified local Windows/macOS high-display stacks (never degrades to blurry SimSun offline)
  const CJK_SERIF =
    '"Noto Serif SC", "Source Han Serif CN", "思源宋体 CN", "Source Han Serif SC", "STZhongsong", "Songti SC", "Baskerville Old Face", "Palatino Linotype", Georgia, serif';
  const CJK_SANS =
    '"Noto Sans SC", "PingFang SC", "HarmonyOS Sans SC", "MiSans", "DengXian", "Microsoft YaHei UI", -apple-system, BlinkMacSystemFont, sans-serif';
  const MONO_STACK =
    '"JetBrains Mono", "SF Mono", "Cascadia Mono", Consolas, ui-monospace, monospace';

  const PRESETS = Object.freeze([
    Object.freeze({
      id: "editorial",
      name: "典藏刊物",
      en: "Editorial",
      desc: "雕塑感衬线标题 · 几何无衬线正文 · 等宽金融数字",
      display: '"Fraunces", "Newsreader", ' + CJK_SERIF,
      serif: '"Newsreader", "Anthropic Serif", ' + CJK_SERIF,
      sans: '"Plus Jakarta Sans", "Anthropic Sans", ' + CJK_SANS,
      mono: MONO_STACK,
      prose: '"Plus Jakarta Sans", "Anthropic Sans", ' + CJK_SANS,
    }),
    Object.freeze({
      id: "modern",
      name: "现代极简",
      en: "Minimal Sans",
      desc: "画廊级几何无衬线标题与正文 · 等宽金融数字",
      display: '"Plus Jakarta Sans", "Anthropic Sans", ' + CJK_SANS,
      serif: '"Newsreader", "Anthropic Serif", ' + CJK_SERIF,
      sans: '"Plus Jakarta Sans", "Anthropic Sans", ' + CJK_SANS,
      mono: MONO_STACK,
      prose: '"Plus Jakarta Sans", "Anthropic Sans", ' + CJK_SANS,
    }),
    Object.freeze({
      id: "studio",
      name: "研报精排",
      en: "Research Folio",
      desc: "报刊衬线标题与长文精排 · 等宽表格与行情数据",
      display: '"Newsreader", "Fraunces", ' + CJK_SERIF,
      serif: '"Newsreader", "Anthropic Serif", ' + CJK_SERIF,
      sans: '"Plus Jakarta Sans", "Anthropic Sans", ' + CJK_SANS,
      mono: MONO_STACK,
      prose: '"Newsreader", "Anthropic Serif", ' + CJK_SERIF,
    }),
  ]);

  const PRESET_MAP = new Map(PRESETS.map((p) => [p.id, p]));

  const LATIN_QUERY =
    "family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700" +
    "&family=Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,600;1,6..72,400" +
    "&family=Plus+Jakarta+Sans:wght@400;500;600;700" +
    "&family=JetBrains+Mono:wght@400;500;600&display=swap";

  const CDN_BASES = [
    "https://fonts.googleapis.com/css2?",
    "https://fonts.loli.net/css2?",
  ];

  function readSavedPreset() {
    try {
      const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_PRESET_ID;
      const cleaned = raw.startsWith('"') ? JSON.parse(raw) : raw;
      return PRESET_MAP.has(cleaned) ? cleaned : DEFAULT_PRESET_ID;
    } catch {
      return DEFAULT_PRESET_ID;
    }
  }

  let activePresetId = readSavedPreset();

  function getPresetInfo(id) {
    return PRESET_MAP.get(id) || PRESET_MAP.get(activePresetId) || PRESETS[0];
  }

  function applyPresetToDom(preset) {
    if (typeof document === "undefined" || !document.documentElement) return;
    const root = document.documentElement;
    root.dataset.fontPreset = preset.id;
    const s = root.style;
    s.setProperty("--font-display", preset.display);
    s.setProperty("--font-serif", preset.serif);
    s.setProperty("--font-sans", preset.sans);
    s.setProperty("--font-mono", preset.mono);
    s.setProperty("--font-prose", preset.prose);
  }

  function getPreset() {
    return activePresetId;
  }

  function setPreset(id) {
    const preset = PRESET_MAP.get(String(id || "").trim()) || PRESETS[0];
    activePresetId = preset.id;
    applyPresetToDom(preset);
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, preset.id);
    } catch {
      /* ignore storage errors in restricted contexts */
    }
    if (typeof globalThis.dispatchEvent === "function" && typeof CustomEvent === "function") {
      try {
        globalThis.dispatchEvent(
          new CustomEvent("findex:font-preset", { detail: { id: preset.id, preset } })
        );
      } catch {
        /* ignore event errors */
      }
    }
    return preset;
  }

  function cyclePreset() {
    const idx = PRESETS.findIndex((p) => p.id === activePresetId);
    const next = PRESETS[(idx + 1) % PRESETS.length];
    return setPreset(next.id);
  }

  // Apply saved/default preset synchronously in <head> before first paint (zero FOUC)
  applyPresetToDom(getPresetInfo(activePresetId));

  // Preserve local Anthropic variable font registration on localhost HTTP
  const families = { sans: "Anthropic Sans", serif: "Anthropic Serif" };
  const styles = { regular: "normal", italic: "italic" };

  if (
    typeof FontFace !== "undefined" &&
    typeof document !== "undefined" &&
    typeof location !== "undefined" &&
    location.protocol === "http:" &&
    ["127.0.0.1", "localhost"].includes(location.hostname)
  ) {
    for (const [kind, family] of Object.entries(families)) {
      for (const [variant, style] of Object.entries(styles)) {
        const fullName = family + " Text Light" + (variant === "italic" ? " Italic" : "");
        const postScript =
          family.replace(" ", "") + "Variable-TextLight" + (variant === "italic" ? "Italic" : "");
        const url = "/api/local-font/" + kind + "-" + variant;
        const source =
          'local("' + postScript + '"), local("' + fullName + '"), url("' + url + '") format("truetype")';
        try {
          document.fonts.add(new FontFace(family, source, { style, weight: "100 900", display: "swap" }));
        } catch {
          /* ignore */
        }
      }
    }
  }

  // Load lightweight webfont CSS with automatic Google -> Loli mirror fallback; skip if offline.
  function injectWebfont(id, query) {
    if (typeof document === "undefined" || !document.head) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    if (document.getElementById(id)) return;
    let attempt = 0;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = CDN_BASES[attempt] + query;
    link.onerror = () => {
      attempt++;
      if (attempt < CDN_BASES.length) {
        link.href = CDN_BASES[attempt] + query;
      } else {
        link.remove();
      }
    };
    document.head.appendChild(link);
  }

  // Fast offscreen canvas check for locally installed high-display CJK fonts
  function hasAnyLocalFont(candidates, sampleText) {
    try {
      if (typeof document === "undefined") return true;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return true;
      const measure = (fontSpec) => {
        ctx.font = fontSpec;
        const m = ctx.measureText(sampleText);
        const box = (m.actualBoundingBoxRight || 0) - (m.actualBoundingBoxLeft || 0);
        return Math.round(m.width * 10) + ":" + Math.round(box * 10);
      };
      const baseMono = measure("64px monospace");
      const baseSerif = measure("64px serif");
      const baseSans = measure("64px sans-serif");
      for (const name of candidates) {
        const mMono = measure('64px "' + name + '", monospace');
        const mSerif = measure('64px "' + name + '", serif');
        const mSans = measure('64px "' + name + '", sans-serif');
        if (mMono !== baseMono || (mSerif !== baseSerif && mSans !== baseSans)) {
          return true;
        }
      }
      return false;
    } catch {
      return true;
    }
  }

  function loadWebfonts() {
    if (typeof document === "undefined" || !document.head) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;

    // 1. Always load lightweight (~15 KB) Latin high-display editorial & tabular mono bundle
    injectWebfont("findex-fonts-latin", LATIN_QUERY);

    // 2. Only load heavy CJK unicode-range stylesheet asynchronously if no local high-display CJK font exists
    const checkCjk = () => {
      const sample = "永金融研报壹貳參国MWii";
      const hasCjkSerif = hasAnyLocalFont(
        ["Noto Serif SC", "Source Han Serif CN", "思源宋体 CN", "Source Han Serif SC", "STZhongsong", "Songti SC"],
        sample
      );
      const hasCjkSans = hasAnyLocalFont(
        ["Noto Sans SC", "PingFang SC", "HarmonyOS Sans SC", "MiSans"],
        sample
      );
      const needed = [];
      if (!hasCjkSerif) needed.push("family=Noto+Serif+SC:wght@500;600;700");
      if (!hasCjkSans) needed.push("family=Noto+Sans+SC:wght@400;500;600;700");
      if (needed.length) {
        injectWebfont("findex-fonts-cjk", needed.join("&") + "&display=swap");
      }
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => setTimeout(checkCjk, 40), { once: true });
    } else {
      setTimeout(checkCjk, 40);
    }
  }

  loadWebfonts();

  // Explicitly selected local font files remain in this document's memory (offline file:// picker).
  async function select(files) {
    if (typeof FontFace === "undefined" || typeof document === "undefined") return 0;
    let applied = 0;
    for (const file of files || []) {
      const match =
        /^Anthropic[ -]?(Sans|Serif)[-_ ](Romans?|Regular|Italics?)(?:[-_ ].*)?\.(?:ttf|otf|woff2?)$/i.exec(
          file.name
        );
      if (!match) continue;
      const face = new FontFace(families[match[1].toLowerCase()], await file.arrayBuffer(), {
        style: /^italic/i.test(match[2]) ? "italic" : "normal",
        weight: "100 900",
        display: "swap",
      });
      document.fonts.add(await face.load());
      applied++;
    }
    return applied;
  }

  globalThis.FinDeskFonts = Object.freeze({
    select,
    presets: PRESETS,
    getPreset,
    setPreset,
    cyclePreset,
    getPresetInfo,
  });
})();
