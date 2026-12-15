/* Findex Wave 8 — Derivative Financial Studio Widgets & Interactive Enhancers */
(() => {
  "use strict";

  const esc = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
    );

  const icon = (name, size = 15) => {
    if (globalThis.FinArt?.icon) return globalThis.FinArt.icon(name, size);
    if (globalThis.FinIcon) return globalThis.FinIcon(name, size);
    return "";
  };

  const finite = (v) => Number.isFinite(Number(v)) && v !== "" && v !== null && v !== undefined;

  const fmtNum = (n, d = 2) => {
    const v = Number(n);
    if (!Number.isFinite(v)) return "—";
    const clean = Math.abs(v) < 1e-10 ? 0 : v;
    return clean.toLocaleString("en-US", {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
  };

  const fmtSmart = (n, maxD = 2) => {
    const v = Number(n);
    if (!Number.isFinite(v)) return "—";
    const abs = Math.abs(v);
    const d = abs >= 1000 ? Math.min(maxD, 2) : abs >= 10 ? Math.min(maxD, 2) : abs >= 1 ? Math.min(maxD, 3) : Math.min(Math.max(maxD, 3), 4);
    return fmtNum(v, d);
  };

  const fmtPct = (v, d = 2, signed = false) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return "—";
    const clean = Math.abs(n) < 1e-10 ? 0 : n;
    const prefix = signed && clean > 0 ? "+" : "";
    return `${prefix}${clean.toFixed(d)}%`;
  };

  const dummyCtx = () => ({ signal: { aborted: false, throwIfAborted() {} } });

  const slugFilename = (name, ext) => {
    const base = String(name || "findex-export")
      .trim()
      .replace(/[\\/:*?"<>|\r\n]+/g, "_")
      .slice(0, 64) || "findex-export";
    return base.endsWith("." + ext) ? base : `${base}.${ext}`;
  };

  async function copyClipboard(text) {
    if (globalThis.FinUI?.copyText) return globalThis.FinUI.copyText(text);
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {}
    }
    if (typeof document !== "undefined") {
      const ta = document.createElement("textarea");
      ta.value = String(text ?? "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand?.("copy") || false;
      ta.remove();
      return ok;
    }
    return false;
  }

  function triggerDownload(filename, contentOrBlob, mime = "text/plain;charset=utf-8") {
    if (typeof document === "undefined") return false;
    if (globalThis.FinUI?.download && !(contentOrBlob instanceof Blob)) {
      globalThis.FinUI.download(filename, contentOrBlob, mime);
      return true;
    }
    const blob = contentOrBlob instanceof Blob ? contentOrBlob : new Blob([contentOrBlob], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1800);
    return true;
  }

  /* ---------- Zero-Specificity Fallback Styles (Overridable by desk.css) ---------- */
  const WIDGET_CSS = `
:where(.qcalc-root){display:flex;flex-direction:column;gap:14px;font-family:var(--font-sans);color:var(--desk-ink)}
:where(.qcalc-head){display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
:where(.qcalc-tabs){display:inline-flex;align-items:center;gap:3px;padding:3px;border-radius:10px;background:var(--desk-sidebar);border:1px solid var(--desk-line);flex-wrap:wrap}
:where(.qcalc-tab){padding:5.5px 11px;border-radius:7px;font-size:12px;font-weight:500;color:var(--desk-dim);background:transparent;border:0;cursor:pointer;transition:background-color 150ms var(--ease-out,ease-out),color 150ms var(--ease-out,ease-out),transform 120ms var(--ease-out,ease-out)}
:where(.qcalc-tab:active){transform:scale(.97)}
:where(.qcalc-tab.is-active){background:var(--desk-field);color:var(--desk-pine);font-weight:600;box-shadow:0 1px 2px rgba(25,29,26,.06)}
:where(.qcalc-art){display:flex;align-items:center;gap:8px;color:var(--ink-3);font-size:11.5px}
:where(.qcalc-grid){display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:14px;align-items:start}
:where(.qcalc-form){display:flex;flex-direction:column;gap:10px}
:where(.qcalc-mode-seg){display:inline-flex;gap:2px;padding:2px;border-radius:8px;background:var(--desk-sidebar);border:1px solid var(--desk-line);align-self:flex-start}
:where(.qcalc-mode-btn){padding:4px 9px;border-radius:6px;font-size:11.5px;font-weight:500;color:var(--desk-dim);background:transparent;border:0;cursor:pointer;transition:background-color 140ms var(--ease-out,ease-out),color 140ms var(--ease-out,ease-out)}
:where(.qcalc-mode-btn.is-active){background:var(--desk-field);color:var(--desk-pine);font-weight:600}
:where(.qcalc-fields){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
:where(.qcalc-field){display:flex;flex-direction:column;gap:4px;min-width:0}
:where(.qcalc-field.is-wide){grid-column:1/-1}
:where(.qcalc-field label){font-size:11.5px;font-weight:500;color:var(--desk-dim);display:flex;justify-content:space-between;gap:6px}
:where(.qcalc-field label small){color:var(--ink-3);font-family:var(--font-mono);font-size:10.5px}
:where(.qcalc-field input,.qcalc-field select){width:100%;height:34px;padding:0 10px;border-radius:8px;border:1px solid var(--desk-line);background:var(--desk-field);color:var(--desk-ink);font-family:var(--font-mono);font-size:13px;font-variant-numeric:tabular-nums lining-nums;transition:border-color 150ms var(--ease-out,ease-out),box-shadow 150ms var(--ease-out,ease-out)}
:where(.qcalc-field input:focus,.qcalc-field select:focus){outline:none;border-color:var(--desk-pine);box-shadow:0 0 0 2.5px var(--accent-soft)}
:where(.qcalc-capm){border-top:1px dashed var(--desk-line);padding-top:8px;margin-top:2px}
:where(.qcalc-capm summary){cursor:pointer;font-size:12px;font-weight:550;color:var(--desk-pine);list-style:none;display:flex;align-items:center;gap:6px;user-select:none}
:where(.qcalc-capm summary::-webkit-details-marker){display:none}
:where(.qcalc-capm-fields){margin-top:8px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
:where(.qcalc-out){background:var(--desk-sidebar);border:1px solid var(--desk-line);border-radius:12px;padding:13px 14px;display:flex;flex-direction:column;gap:11px;min-width:0}
:where(.qcalc-kpis){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
:where(.qcalc-kpi){background:var(--desk-field);border:1px solid var(--desk-line);border-radius:9px;padding:8.5px 10px;display:flex;flex-direction:column;gap:2px;min-width:0}
:where(.qcalc-kpi.is-primary){grid-column:1/-1;border-color:var(--line-strong)}
:where(.qcalc-kpi small){font-size:11px;color:var(--desk-dim)}
:where(.qcalc-kpi strong){font-family:var(--font-mono);font-size:16px;font-weight:650;font-variant-numeric:tabular-nums lining-nums;color:var(--desk-ink);letter-spacing:-0.02em}
:where(.qcalc-kpi.is-primary strong){font-size:21px;color:var(--desk-pine)}
:where(.qcalc-kpi span){font-family:var(--font-mono);font-size:10.5px;color:var(--ink-3);font-variant-numeric:tabular-nums}
:where(.qcalc-kpi.is-pos strong){color:var(--bull-ink,#164D36)}
:where(.qcalc-kpi.is-neg strong){color:var(--bear-ink,#9D3F1E)}
:where(.qcalc-err){font-size:12px;color:var(--bear-ink,#9D3F1E);background:var(--bear-bg,#FBF1EC);border:1px solid var(--bear-border);border-radius:8px;padding:8px 10px}
:where(.qcalc-foot){display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:4px;border-top:1px solid var(--desk-line)}
:where(.qcalc-engine-note){font-size:11px;color:var(--ink-3);font-family:var(--font-mono)}
:where(.qcalc-send){display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:9px;border:0;background:var(--desk-pine);color:var(--desk-field);font-size:12px;font-weight:600;cursor:pointer;transition:transform 140ms var(--ease-out,ease-out),opacity 140ms var(--ease-out,ease-out)}
:where(.qcalc-send:active:not(:disabled)){transform:scale(.97)}
:where(.qcalc-send:disabled){opacity:.45;cursor:not-allowed}

:where(.mterm-root){display:flex;flex-direction:column;gap:16px;font-family:var(--font-sans)}
:where(.mterm-toolbar){display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
:where(.mterm-search-wrap){position:relative;flex:1;min-width:240px;max-width:460px}
:where(.mterm-search-box){display:flex;align-items:center;gap:8px;height:38px;padding:0 12px;border-radius:11px;border:1px solid var(--line-strong);background:var(--desk-field);transition:border-color 150ms var(--ease-out,ease-out),box-shadow 150ms var(--ease-out,ease-out)}
:where(.mterm-search-box:focus-within){border-color:var(--desk-pine);box-shadow:0 0 0 3px var(--accent-soft)}
:where(.mterm-search-box .fi){color:var(--ink-3);flex:none}
:where(.mterm-search-input){flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--desk-ink);font-size:13.5px}
:where(.mterm-search-clear){display:inline-grid;place-items:center;width:22px;height:22px;border-radius:6px;border:0;background:transparent;color:var(--ink-3);cursor:pointer}
:where(.mterm-search-clear:hover){background:var(--desk-tint);color:var(--desk-pine)}
:where(.mterm-suggest){position:absolute;top:calc(100% + 6px);left:0;right:0;z-index:20;background:var(--desk-field);border:1px solid var(--line-strong);border-radius:12px;box-shadow:var(--shadow-paper);padding:5px;max-height:310px;overflow-y:auto;transform-origin:top center}
:where(.mterm-suggest[hidden]){display:none}
:where(.mterm-sug-item){width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:8px;border:0;background:transparent;color:var(--desk-ink);text-align:left;cursor:pointer;font-size:13px;transition:background-color 120ms var(--ease-out,ease-out)}
:where(.mterm-sug-item:hover,.mterm-sug-item.is-active){background:var(--desk-tint);color:var(--desk-pine)}
:where(.mterm-sug-left){display:flex;align-items:baseline;gap:8px;min-width:0}
:where(.mterm-sug-left strong){font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
:where(.mterm-sug-left code){font-family:var(--font-mono);font-size:11.5px;color:var(--ink-3)}
:where(.mterm-sug-cat){font-size:11px;color:var(--desk-dim);flex:none}
:where(.mterm-tabs){display:inline-flex;align-items:center;gap:3px;padding:3px;border-radius:10px;background:var(--desk-sidebar);border:1px solid var(--desk-line);flex-wrap:wrap}
:where(.mterm-tab){padding:5.5px 11px;border-radius:7px;border:0;background:transparent;color:var(--desk-dim);font-size:12.5px;font-weight:500;cursor:pointer;transition:background-color 140ms var(--ease-out,ease-out),color 140ms var(--ease-out,ease-out)}
:where(.mterm-tab[aria-pressed="true"]){background:var(--desk-field);color:var(--desk-pine);font-weight:600;box-shadow:0 1px 2px rgba(25,29,26,.06)}
:where(.mterm-inspector){border:1px solid var(--line-strong);border-radius:15px;background:var(--desk-field);padding:16px 18px;display:flex;flex-direction:column;gap:13px;box-shadow:var(--shadow-paper)}
:where(.mterm-inspector[hidden]){display:none}
:where(.mterm-ins-head){display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
:where(.mterm-ins-title){display:flex;flex-direction:column;gap:4px;min-width:0}
:where(.mterm-ins-name){display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
:where(.mterm-ins-name h2){margin:0;font-family:var(--font-display);font-size:21px;font-weight:600;letter-spacing:-0.02em;color:var(--desk-ink)}
:where(.mterm-ins-code){font-family:var(--font-mono);font-size:12px;color:var(--ink-3)}
:where(.mterm-ins-price-row){display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
:where(.mterm-ins-price){font-family:var(--font-mono);font-size:25px;font-weight:650;font-variant-numeric:tabular-nums lining-nums;letter-spacing:-0.03em;color:var(--desk-ink)}
:where(.mterm-ins-chg){font-family:var(--font-mono);font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}
:where(.mterm-ins-meta){font-size:11.5px;color:var(--ink-3);font-family:var(--font-mono)}
:where(.mterm-ins-actions){display:flex;align-items:center;gap:8px;flex-wrap:wrap}
:where(.mterm-ranges){display:inline-flex;align-items:center;gap:2px;padding:2.5px;border-radius:9px;background:var(--desk-sidebar);border:1px solid var(--desk-line)}
:where(.mterm-range-btn){padding:4.5px 9px;border-radius:6.5px;border:0;background:transparent;color:var(--desk-dim);font-family:var(--font-mono);font-size:11.5px;font-weight:500;cursor:pointer;transition:background-color 140ms var(--ease-out,ease-out),color 140ms var(--ease-out,ease-out)}
:where(.mterm-range-btn[aria-pressed="true"]){background:var(--desk-field);color:var(--desk-pine);font-weight:650}
:where(.mterm-analyze-btn){display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:9px;border:0;background:var(--desk-pine);color:var(--desk-field);font-size:12.5px;font-weight:600;cursor:pointer;transition:transform 140ms var(--ease-out,ease-out),opacity 140ms var(--ease-out,ease-out)}
:where(.mterm-analyze-btn:active){transform:scale(.97)}
:where(.mterm-close-btn){display:inline-grid;place-items:center;width:30px;height:30px;border-radius:8px;border:1px solid var(--desk-line);background:transparent;color:var(--desk-dim);cursor:pointer}
:where(.mterm-close-btn:hover){background:var(--desk-tint);color:var(--desk-pine)}
:where(.mterm-chart-wrap){position:relative;width:100%;min-height:190px;border-radius:10px;background:color-mix(in srgb,var(--desk-sidebar) 45%,var(--desk-field));border:1px solid var(--desk-line);padding:8px 8px 4px;overflow:hidden}
:where(.mterm-chart-svg){display:block;width:100%;height:auto}
:where(.mterm-crosshair-tip){position:absolute;top:8px;left:12px;pointer-events:none;padding:4px 9px;border-radius:7px;background:var(--desk-ink);color:var(--desk-paper);font-family:var(--font-mono);font-size:11px;font-variant-numeric:tabular-nums;opacity:0;transition:opacity 110ms var(--ease-out,ease-out);white-space:nowrap}
:where(.mterm-crosshair-tip.is-show){opacity:.94}
:where(.mterm-stats){display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:8px;padding-top:4px;border-top:1px solid var(--desk-line)}
:where(.mterm-stat){display:flex;flex-direction:column;gap:2px}
:where(.mterm-stat small){font-size:11px;color:var(--ink-3)}
:where(.mterm-stat strong){font-family:var(--font-mono);font-size:13px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--desk-ink)}
:where(.mterm-grid){display:grid;grid-template-columns:repeat(auto-fill,minmax(226px,1fr));gap:10px}
:where(.mterm-card){display:flex;flex-direction:column;gap:10px;padding:13px 14px;border-radius:12px;border:1px solid var(--desk-line);background:var(--desk-field);text-align:left;cursor:pointer;transition:border-color 160ms var(--ease-out,ease-out),background-color 160ms var(--ease-out,ease-out),transform 160ms var(--ease-out,ease-out)}
@media(hover:hover) and (pointer:fine){:where(.mterm-card:hover){border-color:var(--line-strong);transform:translateY(-1px)}}
:where(.mterm-card:active){transform:scale(.985)}
:where(.mterm-card.is-selected){border-color:var(--desk-pine);box-shadow:0 0 0 2px var(--accent-soft)}
:where(.mterm-card-top){display:flex;align-items:baseline;justify-content:space-between;gap:8px}
:where(.mterm-card-top b){font-size:13.5px;font-weight:600;color:var(--desk-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
:where(.mterm-card-top code){font-family:var(--font-mono);font-size:10.5px;color:var(--ink-3);flex:none}
:where(.mterm-card-mid){display:flex;align-items:flex-end;justify-content:space-between;gap:10px}
:where(.mterm-card-val){display:flex;flex-direction:column;gap:3px;min-width:0}
:where(.mterm-card-val strong){font-family:var(--font-mono);font-size:17px;font-weight:650;font-variant-numeric:tabular-nums lining-nums;letter-spacing:-0.02em;color:var(--desk-ink)}
:where(.mterm-card-val span){font-family:var(--font-mono);font-size:11.5px;font-weight:600;font-variant-numeric:tabular-nums}
:where(.mterm-card-foot){display:flex;align-items:center;justify-content:space-between;font-size:10.5px;color:var(--ink-3);font-family:var(--font-mono)}
:where(.mterm-spark){display:block;flex:none;overflow:visible}

:where(.tbl-shell){position:relative;margin:12px 0}
:where(.tbl-shell>.table-scroll){margin:0}
:where(.tbl-tools){position:absolute;top:6px;right:8px;z-index:3;display:inline-flex;align-items:center;gap:4px;padding:3px;border-radius:8px;background:color-mix(in srgb,var(--desk-field) 92%,transparent);border:1px solid var(--line-strong);box-shadow:0 4px 12px -6px rgba(25,29,26,.18);opacity:0;pointer-events:none;transition:opacity 150ms var(--ease-out,ease-out)}
:where(.tbl-shell:hover .tbl-tools,.tbl-shell:focus-within .tbl-tools){opacity:1;pointer-events:auto}
@media(hover:none){:where(.tbl-tools){opacity:.92;pointer-events:auto}}
:where(.tbl-tool-btn,.chart-tool-btn){display:inline-flex;align-items:center;gap:3.5px;padding:3.5px 7.5px;border-radius:6px;border:0;background:transparent;color:var(--desk-dim);font-family:var(--font-sans);font-size:11px;font-weight:550;cursor:pointer;white-space:nowrap;transition:background-color 130ms var(--ease-out,ease-out),color 130ms var(--ease-out,ease-out),transform 110ms var(--ease-out,ease-out)}
:where(.tbl-tool-btn:hover,.chart-tool-btn:hover){background:var(--desk-tint);color:var(--desk-pine)}
:where(.tbl-tool-btn:active,.chart-tool-btn:active){transform:scale(.96)}
:where(.tbl-shell th[data-sortable="1"]){cursor:pointer;user-select:none;transition:background-color 130ms var(--ease-out,ease-out)}
:where(.tbl-shell th[data-sortable="1"]:hover){background:var(--desk-tint)}
:where(.tbl-sort-ind){display:inline-block;margin-left:4px;font-family:var(--font-mono);font-size:10px;opacity:.45;vertical-align:baseline}
:where(.tbl-shell th[data-sort-dir="asc"] .tbl-sort-ind,.tbl-shell th[data-sort-dir="desc"] .tbl-sort-ind){opacity:1;color:var(--desk-pine)}

:where(.fin-chart-card){position:relative}
:where(.chart-tools){display:inline-flex;align-items:center;gap:3px;flex:none;margin-left:auto;opacity:0;pointer-events:none;transition:opacity 150ms var(--ease-out,ease-out)}
:where(.fin-chart-card:hover .chart-tools,.fin-chart-card:focus-within .chart-tools){opacity:1;pointer-events:auto}
@media(hover:none){:where(.chart-tools){opacity:.92;pointer-events:auto}}
:where(.chart-lightbox){padding:0;border:1px solid var(--line-strong);border-radius:16px;background:var(--desk-field);color:var(--desk-ink);width:min(980px,calc(100vw - 32px));max-height:calc(100dvh - 36px);box-shadow:0 24px 64px -18px rgba(17,22,19,.35);overflow:hidden}
:where(.chart-lightbox::backdrop){background:rgba(17,22,19,.45);backdrop-filter:blur(6px)}
:where(.chart-lightbox-head){display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px;border-bottom:1px solid var(--desk-line)}
:where(.chart-lightbox-head strong){font-family:var(--font-display);font-size:16px;font-weight:600}
:where(.chart-lightbox-acts){display:flex;align-items:center;gap:6px}
:where(.chart-lightbox-body){padding:18px 20px;max-height:calc(100dvh - 110px);overflow:auto}
:where(.chart-lightbox-body svg){display:block;width:100%;height:auto;max-height:74vh}

:where(.cmdk-dialog){padding:0;margin:min(13vh,110px) auto auto;border:1px solid var(--line-strong);border-radius:16px;background:var(--desk-field);color:var(--desk-ink);width:min(600px,calc(100vw - 24px));max-height:min(540px,76dvh);box-shadow:0 26px 70px -18px rgba(17,22,19,.38);overflow:hidden}
:where(.cmdk-dialog::backdrop){background:rgba(17,22,19,.36);backdrop-filter:blur(5px)}
:where(.cmdk-box){display:flex;flex-direction:column;max-height:min(540px,76dvh)}
:where(.cmdk-input-row){display:flex;align-items:center;gap:10px;padding:13px 15px;border-bottom:1px solid var(--desk-line)}
:where(.cmdk-input-row .fi){color:var(--desk-pine);flex:none}
:where(.cmdk-input){flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--desk-ink);font-family:var(--font-sans);font-size:14.5px}
:where(.cmdk-esc){font-family:var(--font-mono);font-size:10.5px;color:var(--ink-3);padding:2.5px 6px;border-radius:5px;border:1px solid var(--desk-line);background:var(--desk-sidebar)}
:where(.cmdk-list){flex:1;overflow-y:auto;padding:7px}
:where(.cmdk-group-title){padding:7px 9px 4px;font-size:11px;font-weight:600;color:var(--ink-3)}
:where(.cmdk-item){width:100%;display:flex;align-items:center;gap:10px;padding:8.5px 10px;border-radius:9px;border:0;background:transparent;color:var(--desk-ink);text-align:left;cursor:pointer;font-size:13px}
:where(.cmdk-item.is-active){background:var(--desk-tint);color:var(--desk-pine)}
:where(.cmdk-item-ic){width:24px;height:24px;display:inline-grid;place-items:center;border-radius:7px;background:var(--desk-sidebar);color:var(--desk-dim);flex:none}
:where(.cmdk-item.is-active .cmdk-item-ic){background:var(--desk-field);color:var(--desk-pine)}
:where(.cmdk-item-main){flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
:where(.cmdk-item-title){font-weight:550;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
:where(.cmdk-item-sub){font-size:11.5px;color:var(--ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
:where(.cmdk-item-kbd){font-family:var(--font-mono);font-size:10.5px;color:var(--ink-3);flex:none}
:where(.cmdk-empty){padding:28px 16px;text-align:center;font-size:13px;color:var(--ink-3)}
:where(.cmdk-foot){display:flex;align-items:center;justify-content:space-between;padding:8px 14px;border-top:1px solid var(--desk-line);background:var(--desk-sidebar);font-size:11px;color:var(--ink-3);font-family:var(--font-mono)}

@media(max-width:720px){
  :where(.qcalc-grid){grid-template-columns:1fr}
  :where(.qcalc-capm-fields){grid-template-columns:repeat(2,minmax(0,1fr))}
  :where(.mterm-grid){grid-template-columns:1fr}
}
@media(prefers-reduced-motion:reduce){
  :where(.qcalc-tab,.qcalc-send,.mterm-card,.tbl-tools,.chart-tools,.mterm-crosshair-tip){transition:none!important}
}
`;

  function ensureWidgetStyles() {
    if (typeof document === "undefined" || !document.head) return;
    if (document.getElementById("fin-studio-tools-css")) return;
    const style = document.createElement("style");
    style.id = "fin-studio-tools-css";
    style.textContent = WIDGET_CSS;
    document.head.appendChild(style);
  }
  ensureWidgetStyles();

  /* ==========================================================================
   * 1. Curated Institutional Slash Workflow Templates (22, 3 Categories)
   * ========================================================================== */
  const SLASH_CATEGORIES = Object.freeze([
    Object.freeze({ id: "all", label: "全部" }),
    Object.freeze({ id: "research", label: "科研计量" }),
    Object.freeze({ id: "corpfin", label: "公司金融" }),
    Object.freeze({ id: "markets", label: "投研风控" }),
  ]);

  const WORKFLOW_TEMPLATES = Object.freeze([
    Object.freeze({
      id: "tearsheet",
      cmd: "/tearsheet",
      cat: "markets",
      title: "深度研报 Tearsheet",
      tag: "投研",
      icon: "paper",
      desc: "实时行情估值 · 3年分位 · 财报拆解 · 投委会多空辩论",
      prompt:
        "请为【宁德时代 (300750.SZ)】撰写一份机构级深度研报 Tearsheet：并行调用实时行情估值、近3年PE/PB历史分位与同业可比估值、最新多期财报现金流及技术资金信号；给出多空投委会结构化辩论、综合裁定、多维评分图与双轨量化风控触发阈值。",
    }),
    Object.freeze({
      id: "dcf",
      cmd: "/dcf",
      cat: "corpfin",
      title: "两阶段 DCF 估值",
      tag: "估值",
      icon: "calc",
      desc: "CAPM 推导 WACC · EV/Equity 桥接 · WACC×g 敏感性矩阵",
      prompt:
        "请构建完整的两阶段 DCF 估值模型：假设未来5年自由现金流分别为 [12, 14.5, 17, 19.5, 22] 亿元，WACC 9.5%，永续增长率 2.5%，净债务 10 亿元，总股本 10 亿股；要求调用金融核算引擎给出企业价值 EV、股权价值、每股内在价值、终值占比、WACC×g 3×3 敏感性矩阵及退出倍数交叉验证。",
    }),
    Object.freeze({
      id: "did",
      cmd: "/did",
      cat: "research",
      title: "多表面板实证",
      tag: "实证",
      icon: "table",
      desc: "检阅合并清洗 · 表1描述统计 · 双向FE/DID基准与稳健性",
      prompt:
        "请基于当前已附加的数据表执行端到端实证研究：先检阅各表结构与缺失/异常值，显式按键合并并记录样本衰减，完成1%/99%缩尾清洗与核心变量构造；输出表1描述性统计、双向固定效应基准回归对比、平行趋势事件研究与安慰剂稳健性检验，并整理右侧工作区文件血缘。",
    }),
    Object.freeze({
      id: "bond",
      cmd: "/bond",
      cat: "markets",
      title: "固收久期与期货套保",
      tag: "固收",
      icon: "layers",
      desc: "组合久期凸性 DV01 · 曲线情景压测 · 国债期货 CTD 对冲",
      prompt:
        "请对一个总规模 5 亿元的利率债组合（3Y国债 2 亿元/修正久期 2.8/凸性 9.5；10Y国债 3 亿元/修正久期 8.4/凸性 78）执行固收风控建模：核算加权修正久期、凸性与 DV01，测算收益率曲线平行上行 30bp 与熊陡情景（短端+10bp/长端+40bp）损益，并计算使用10Y国债期货（CTD净价 101.2、修正久期 8.2、转换因子 0.965）将组合久期降至 3.0 所需的精确空头对冲手数。",
    }),
    Object.freeze({
      id: "options",
      cmd: "/options",
      cat: "markets",
      title: "期权保护与雪球测算",
      tag: "衍生品",
      icon: "target",
      desc: "BS 定价与五项希腊字母 · 领口策略盈亏 · 雪球四路径损益",
      prompt:
        "请对现价 100 元、无风险利率 2.5%、年化波动率 28%、期限 0.5 年的标的执行衍生品测算：1) 用 BS 模型计算平值与 95%/105% 行权价期权理论价与全套希腊字母；2) 评估 1000 万元多头仓位构建零成本领口策略（买95% Put + 卖105% Call）的损益分布与盈亏平衡点；3) 对比 12 个月 103%/80% 敲出/敲入、年化票息 14% 标准雪球在四种典型路径下的损益与结构风险。",
    }),
    Object.freeze({
      id: "wealth",
      cmd: "/wealth",
      cat: "markets",
      title: "财富适当性体检",
      tag: "合规",
      icon: "shield",
      desc: "C1-C5 风险硬匹配 · 刚性流动资金核验 · 组合收益区间测算",
      prompt:
        "请为一位风险测评等级为 C2（稳健型）、可投资金融资产 300 万元、未来12个月有 60 万元刚性流动需求的客户做财富适当性体检与配置方案：严格核验拟配产品风险等级不越级（仅允许 R1-R2）、应急资金不低于刚性需求、权重合计 100%，核算组合加权预期收益区间，并完整披露锁定期、波动与合规提示。",
    }),
    Object.freeze({
      id: "forensic",
      cmd: "/forensic",
      cat: "corpfin",
      title: "财报排雷审计",
      tag: "审计",
      icon: "alert",
      desc: "净现比 · 剔除 SBC 后真实 FCF · DSO 与斯隆应计比率核验",
      prompt:
        "请对目标公司近 3 年财报执行财务质量与排雷审计：核算每期 OCF/净利润（净现比）、标准 FCF 与剔除 SBC 后的真实经济自由现金流、DSO 周转天数与应收/营收增速剪刀差、跨期平均资产口径斯隆应计比率，核验资产负债表恒等式与资本开支/回购可持续性，列出全部红旗信号与待核查凭证清单。",
    }),
    Object.freeze({
      id: "macro",
      cmd: "/macro",
      cat: "markets",
      title: "宏观多空配置辩论",
      tag: "宏观",
      icon: "scale",
      desc: "中美官方宏观序列 · 大类资产相关性 · 多空配置与触发阈值",
      prompt:
        "请拉取中国官方宏观指标（GDP、CPI、PMI、M2）与美国官方宏观序列（CPI、10Y美债、实际利率、联邦基金利率），结合沪深300、标普500、黄金与布伦特原油近1年走势与相关性，开展大类资产多空投委会辩论，给出配置权重建议及明确的顺势止损与逻辑证伪量化触发阈值。",
    }),
    Object.freeze({
      id: "csdid",
      cmd: "/csdid",
      cat: "research",
      title: "交错DID与现代因果估计",
      tag: "因果",
      icon: "table",
      desc: "Callaway-Sant'Anna · Sun-Abraham · Bacon分解 · Oster稳健性",
      prompt:
        "请基于当前已附加的交错政策冲击面板数据执行现代因果识别分析：1) 对比传统双向固定效应 TWFE 与 Callaway-Sant'Anna (csdid) / Sun-Abraham (sunab) 异质处理效应估计，并运行 Goodman-Bacon 权重分解诊断负权重偏误；2) 给出平行趋势事件研究动态系数与置信区间图；3) 执行 Oster (2019) 不可观测变量选择偏误检验与安慰剂测试，并以顶刊标准三线表汇报系数、聚类标准误与固定效应。",
    }),
    Object.freeze({
      id: "fama-macbeth",
      cmd: "/fama-macbeth",
      cat: "research",
      title: "资产定价与因子检验",
      tag: "定价",
      icon: "market",
      desc: "Fama-MacBeth两步法 · Shanken修正 · GRS联合检验 · GARCH",
      prompt:
        "请基于当前附加的横截面或因子收益率面板执行实证资产定价检验：1) 运行 Fama-MacBeth 两步法横截面回归并报告 Newey-West 与 Shanken 修正后的风险溢价及 t 值；2) 构建投资组合单排序与双排序多空组合并检验多因子 Alpha；3) 执行 GRS 联合检验及时间序列 GARCH(1,1) 条件波动率建模，以学术三线表汇总检验结论。",
    }),
    Object.freeze({
      id: "3statement",
      cmd: "/3statement",
      cat: "corpfin",
      title: "三表联动与循环利息",
      tag: "公司金融",
      icon: "layers",
      desc: "IS→CF→BS三表配平 · Revolver自动调度 · 循环利息收敛核验",
      prompt:
        "请构建 5 年期三表联动财务预测模型（IS→CF→BS）：以基期营收 100 亿元、现金 18 亿元、应收 14 亿元、存货 11 亿元、固定资产 42 亿元、应付 10 亿元、有息负债 30 亿元、股东权益 45 亿元为起点，设定营收增速、毛利率、DSO/DIO/DPO 营运资本周转、CapEx/D&A、最低现金持有与循环信贷 Revolver 自动配平机制；调用金融核算引擎验证循环利息收敛与每期资产负债表精确配平（差额=0）。",
    }),
    Object.freeze({
      id: "apv",
      cmd: "/apv",
      cat: "corpfin",
      title: "资本结构APV与Hamada",
      tag: "公司金融",
      icon: "calc",
      desc: "Hamada去/加杠杆Beta · 税盾APV估值 · 回购vs分红EPS增厚",
      prompt:
        "请开展公司金融资本结构优化与 APV 估值分析：假设公司无杠杆 Beta 为 0.95、无风险利率 2.5%、市场风险溢价 ERP 5.5%、所得税率 25%、债务融资成本 4.2%、无杠杆企业价值 500 亿元；请用 Hamada 公式测算不同目标 D/E 杠杆网格下的杠杆 Beta、股权成本 Ke 与 WACC，核算债务税盾现值与调整现值 APV（含财务困境成本敏感性），并对比同等资金规模下股票回购与现金分红对 EPS 增厚的影响。",
    }),
    Object.freeze({
      id: "rdd",
      cmd: "/rdd",
      cat: "research",
      title: "断点回归与合成控制",
      tag: "因果识别",
      icon: "target",
      desc: "Sharp/Fuzzy RDD · McCrary 检验 · 合成控制安慰剂 · Logit/PPML 三线表",
      keywords: "RDD sharp fuzzy McCrary synth 合成控制 安慰剂 Logit Probit PPML 断点回归 因果识别 边际效应 AME",
      prompt:
        "请基于当前已附加的准自然实验或政策面板数据执行断点回归与合成控制因果识别：1) 针对连续分配变量与政策断点，运行 Sharp/Fuzzy RDD（含 MSE 最优带宽、0.5h–1.5h 多带宽稳健性与 McCrary 断点密度操纵检验）；2) 针对单主体政策冲击面板，运行 Abadie 合成控制法（synth），报告捐助池权重、干预前 RMSPE、干预后 ATT 及 In-Space 安慰剂置换检验 p 值；3) 对二值或计数/非负财务变量补充 Logit/Probit/PPML 与平均边际效应 AME，并以学术三线表与 booktabs LaTeX 汇总结果。",
    }),
    Object.freeze({
      id: "montecarlo",
      cmd: "/montecarlo",
      cat: "corpfin",
      title: "蒙特卡洛与公式Excel",
      tag: "量化建模",
      icon: "calc",
      desc: "相关性蒙特卡洛 VaR/CVaR · 概率 DCF/雪球 · 实算公式投行 .xlsx 工作簿",
      keywords: "montecarlo monte carlo 蒙特卡洛 模拟 VaR CVaR 概率DCF 雪球 期权 公式Excel 动态表格 联动Excel xlsx 工作簿",
      prompt:
        "请调用种子可复现的蒙特卡洛引擎与实算公式 Excel 交付能力完成量化估值与风险建模：1) 运行 5,000 条相关性蒙特卡洛模拟（覆盖多资产组合 GBM、概率 DCF 估值区间或雪球/亚式/障碍期权定价），汇报均值、中位数、P5/P95 分位、VaR95/CVaR95、亏损概率与分布直方图；2) 将核心估值/三表/现金流模型交付为包含真实可计算 Excel 公式（=SUM/=NPV/跨行联动）与投行蓝色输入、黑色公式配色的 `.xlsx` 工作簿。",
    }),
    Object.freeze({
      id: "var",
      cmd: "/var",
      cat: "research",
      title: "VAR脉冲响应与分位数回归",
      tag: "高阶计量",
      icon: "market",
      desc: "VAR(p)平稳性 · Cholesky IRF/FEVD · 分位数回归/Cox生存 · Overleaf .tex",
      keywords: "VAR IRF FEVD 脉冲响应 方差分解 Granger Quantile 分位数回归 CoVaR Cox 生存分析 风险比 Hazard Overleaf tex LaTeX手稿",
      prompt:
        "请基于当前附加的时间序列或微观面板数据执行高阶金融计量建模并交付 Overleaf `.tex` 手稿：1) 对核心变量运行递归 VAR(p)（自动 BIC/AIC 选阶、检验伴随矩阵最大特征根模 < 1 平稳性），给出正交脉冲响应 IRF（含 90%/95% Bootstrap 置信带）、预测误差方差分解 FEVD 与成对 Granger 因果检验；2) 若考察尾部风险或异质分布效应，运行多 tau=[0.1,0.25,0.5,0.75,0.9] 分位数回归并核验分位交叉警告；若为违约/退市/存活数据则运行 Cox 比例风险模型（汇报 HR=exp(β) 与 Harrell C-index）；3) 以学术三线表与可编译 Overleaf `.tex` 手稿交付。",
    }),
    Object.freeze({
      id: "football-field",
      cmd: "/football-field",
      cat: "corpfin",
      title: "投行估值足球场与公式Excel",
      tag: "投行估值",
      icon: "layers",
      desc: "多方法综合估值区间与森林图 · 并购PPA商誉/贡献度 · LBO/M&A 公式Excel",
      keywords: "football field 足球场 综合估值区间 valuation summary PPA 商誉 Goodwill 贡献度分析 Contribution LBO MA 并购 公式Excel xlsx",
      prompt:
        "请构建投行级综合估值足球场（Football Field）与动态公式 Excel 模型：1) 综合 DCF、可比公司倍数、先例交易、LBO 保底估值与 52 周交易区间调用 `footballField` 核算各方法估值中枢、核心重叠区间（Core Overlap）及相对现价隐含涨跌幅，并输出可直接展示的森林区间图（Forest Chart）；2) 如涉及并购交易，补充 PPA 商誉分摊、贡献度分析（Contribution Analysis）与多年期协同效应爬坡 EPS 增厚表；3) 将 Football Field / LBO / M&A 模型交付为带实时可计算公式（=AVERAGE/=SUM/=IRR）的投行 `.xlsx` 工作簿。",
    }),
    Object.freeze({
      id: "gmm",
      cmd: "/gmm",
      cat: "research",
      title: "动态面板 GMM 与复现包",
      tag: "动态面板",
      icon: "table",
      desc: "System/Diff GMM · Windmeijer SE · AR(2)/Hansen J · Stata/R/Py 复现包",
      keywords: "GMM Arellano-Bond Blundell-Bond System GMM Difference GMM xtabond2 Windmeijer AR(2) Hansen J Roodman 动态面板 复现代码 replication do R py",
      prompt:
        "请基于当前已附加的动态面板数据执行 Arellano-Bond / Blundell-Bond 动态面板 GMM 估计并生成可复现代码包：1) 运行两步法 System GMM（含 Windmeijer 有限样本稳健标准误与工具变量折叠防增殖），对比 OLS 与固定效应 FE 检验滞后项系数处于合法区间；2) 完整报告 AR(1)/AR(2) 序列相关检验、Hansen J 过度识别检验、工具变量个数 vs 个体组数及目标调整速度 λ = 1 − γ；3) 以学术三线表汇报结果并交付可独立运行的 Stata `.do` / R `.R` / Python `.py` 复现脚本。",
    }),
    Object.freeze({
      id: "comps",
      cmd: "/comps",
      cat: "corpfin",
      title: "可比公司估值与债务容量",
      tag: "投行交易",
      icon: "calc",
      desc: "Trading Comps 回归倍数 · 可转债二叉树/TSM · 契约债务容量 · Comps 公式Excel",
      keywords: "comps 可比公司 EV/EBITDA 交易倍数 Precedent convertible 可转债 债底 转股溢价 TSM 库存股法 稀释 debtSizing 债务容量 契约 Covenant Black-Litterman 有效前沿 Yield Curve Z-Spread",
      prompt:
        "请开展投行交易室级可比估值、可转债定价与信用债务容量综合分析：1) 调用 `comps` 统一计算同行 EV 与 EV/EBITDA、EV/Rev、P/E 分位（自动剔除负倍数并运行 Margin-Multiple 回归隐含倍数），推导目标公司隐含估值区间；2) 如涉可转债或股权稀释，调用 `convertible` 核算 Tsiveriotis-Fernandes 债底、平价、无套利下限、Delta/Gamma/Vega 及 TSM 库存股法稀释股数；3) 调用 `debtSizing` 识别最大杠杆/利息覆盖/FCCR/DSCR 中的核心约束契约（Binding Covenant），并将可比公司估值交付为带实时可计算公式的 `comps` `.xlsx` 工作簿。",
    }),
    Object.freeze({
      id: "sotp",
      cmd: "/sotp",
      cat: "corpfin",
      title: "分部加总 SOTP 与 EVA 估值",
      tag: "集团估值",
      icon: "layers",
      desc: "SOTP 集团折价 · EVA/ROIC-WACC 五因素杜邦 · 营运资本 ABL · SOTP 公式Excel",
      keywords: "SOTP 分部加总 HoldCo 集团折价 总部费用 EVA 经济增加值 ROIC WACC 五因素杜邦 5-Factor DuPont 营运资本 Working Capital CCC 借贷基数 Borrowing Base ABL 流动性跑道 sotp xlsx",
      prompt:
        "请对多元化集团开展分部加总估值（SOTP）、经济增加值（EVA）与营运资本流动性评估：1) 调用 `sotp` 核算各业务分部低/中/高估值与占比，显式扣减总部费用折现拖累、非经营性资产、净债务与集团折价（HoldCo Discount），推导隐含每股价值并无缝对接估值足球场；2) 调用 `eva` 计算 NOPAT、投入资本、ROIC−WACC 价值创造利差与五因素杜邦分解；3) 调用 `workingCapital` 测算 DSO/DIO/DPO/CCC 与 ABL 借贷基数流动性缓冲，并交付带实时公式的 `sotp` `.xlsx` 工作簿。",
    }),
    Object.freeze({
      id: "attribution",
      cmd: "/attribution",
      cat: "markets",
      title: "Brinson 归因与随机化推断",
      tag: "归因推断",
      icon: "target",
      desc: "Brinson 配置/选股归因 · FF5 因子 Alpha · 聚类置换检验 ritest · Power/MDE",
      keywords: "Brinson 业绩归因 资产配置 选股 Factor Attribution FF5 Alpha Sortino Calmar Information Ratio 信息比率 跟踪误差 Randomization Inference ritest 置换检验 排列检验 统计功效 Statistical Power MDE",
      prompt:
        "请开展机构级组合业绩归因与严苛统计推断核验：1) 对主动投资组合调用 `factor_attribution` 执行 Brinson-Hood-Beebower 配置/选股/交互收益分解（验证三项之和精确等于超额收益）与多因子时间序列 Newey-West Alpha、信息比率 IR、Sortino 与上下行捕获率；2) 对核心实证或策略显著性调用 `robustness(kind:\"ri\")` 运行聚类层面的 Fisher 随机化置换检验（ritest）与 `robustness(kind:\"power\")` 计算聚类调整后的最小可检测效应（MDE）与统计功效，防伪显著性陷阱。",
    }),
    Object.freeze({
      id: "live-intel",
      cmd: "/live-intel",
      cat: "markets",
      title: "全网深度投研与一致预期",
      tag: "全网投研",
      icon: "market",
      desc: "多源并发检索 · 巨潮/SEC公告 · 券商一致预期 · 7×24快讯与收益率曲线",
      keywords: "live-intel research_fanout 全网深度投研 一致预期 consensus 盈利预测 ProfitForecast Nasdaq 巨潮 CNINFO SEC 10-K 10-Q 8-K 公告 filings news_wire 7x24 快讯 研报 yield_curve 收益率曲线 北向资金",
      prompt:
        "请对目标公司或市场主题开展全网多源并发深度投研：1) 并行调度 `research_fanout` 联合官方公告检索（CNINFO 巨潮资讯 / SEC EDGAR 10-K·10-Q·8-K）、券商盈利预测与一致预期（A股 F10 ProfitForecast / 美股 Nasdaq 目标价与 EPS 修正）、7×24 财经快讯与中美实时国债收益率曲线；2) 严格核验并附带官方原链接与发布日期，汇总业绩预期差、近期催化事件、利率/流动性背景，输出多空投委会结构化辩论、综合裁定与量化风控触发阈值：",
    }),
    Object.freeze({
      id: "custom-script",
      cmd: "/custom-script",
      cat: "research",
      title: "沙盒脚本自定义金融建模",
      tag: "沙盒编程",
      icon: "calc",
      desc: "隔离沙盒 run_script · 自定义量化/因子/现金流脚本 · 自动建表与图表产出",
      keywords: "custom-script run_script sandbox 沙盒脚本 自定义金融建模 编程 量化回测 因子回测 自定义期权 瀑布现金流 DataFrame emitTable apply_patch Monte Carlo 定制估值",
      prompt:
        "请使用隔离沙盒引擎 `run_script` 编写确定性脚本完成定制化金融/量化建模：1) 针对非标现金流瀑布、多因子横截面回测、奇异期权路径模拟或自定义数据清洗流水线，在零网络隔离沙盒内编写可复现脚本（显式固定随机种子并校核边界条件）；2) 将核心计算结果通过结构化表与可视化图表自动输出至工作台并纳入 FactLedger 审计校验，同时交代公式假设、敏感性分析与边界风险：",
    }),
  ]);

  /* ==========================================================================
   * 2. Collapsible Minimalist Financial Micro-Calculator (FinDeskTools Powered)
   * ========================================================================== */
  const CALC_TABS = Object.freeze([
    Object.freeze({ id: "dcf", label: "DCF/WACC" }),
    Object.freeze({ id: "cagr", label: "复利/CAGR" }),
    Object.freeze({ id: "bond", label: "债券久期/YTM" }),
    Object.freeze({ id: "option", label: "BS期权定价" }),
    Object.freeze({ id: "capbud", label: "资本预算/APV" }),
    Object.freeze({ id: "comps", label: "可比/转债" }),
  ]);

  const DEFAULT_CALC_STATE = Object.freeze({
    tab: "dcf",
    dcf: {
      fcf: "12, 14, 16, 18, 20",
      wacc: 9.5,
      growth: 2.5,
      netDebt: 10,
      shares: 10,
      useCapmWacc: false,
      rf: 2.5,
      beta: 1.15,
      erp: 5.5,
      costOfDebt: 4.0,
      taxRate: 25,
      debtWeight: 20,
    },
    cagr: {
      mode: "fv",
      principal: 100,
      rate: 8.5,
      years: 10,
      annualContrib: 10,
      freq: 1,
      startVal: 100,
      endVal: 240,
    },
    bond: {
      solveMode: "price",
      face: 100,
      couponRate: 3.2,
      years: 10,
      freq: 2,
      ytm: 2.65,
      price: 104.8,
    },
    option: {
      type: "call",
      solveMode: "price",
      spot: 100,
      strike: 105,
      years: 0.5,
      vol: 28,
      marketPrice: 6.2,
      rate: 2.5,
      divYield: 0,
    },
    capbud: {
      mode: "budget",
      cashflows: "-100, 32, 38, 44, 48",
      discountRate: 10,
      reinvestRate: 8,
      unleveredBeta: 0.95,
      targetDE: 40,
      taxRate: 25,
      rf: 2.5,
      erp: 5.5,
      costOfDebt: 4.2,
      unleveredValue: 500,
      debtAmount: 150,
    },
    comps: {
      mode: "ev",
      marketCap: 120,
      totalDebt: 35,
      cash: 15,
      ebitda: 14,
      targetEbitda: 18,
      faceValue: 1000,
      couponRate: 2.0,
      maturity: 5,
      creditDiscountRate: 6.0,
      conversionPrice: 25,
      spotPrice: 28,
    },
  });

  function cloneCalcState(custom = null) {
    return {
      tab: CALC_TABS.some((t) => t.id === custom?.tab) ? custom.tab : DEFAULT_CALC_STATE.tab,
      dcf: { ...DEFAULT_CALC_STATE.dcf, ...(custom?.dcf || {}) },
      cagr: { ...DEFAULT_CALC_STATE.cagr, ...(custom?.cagr || {}) },
      bond: { ...DEFAULT_CALC_STATE.bond, ...(custom?.bond || {}) },
      option: { ...DEFAULT_CALC_STATE.option, ...(custom?.option || {}) },
      capbud: { ...DEFAULT_CALC_STATE.capbud, ...(custom?.capbud || {}) },
      comps: { ...DEFAULT_CALC_STATE.comps, ...(custom?.comps || {}) },
    };
  }

  function parseCashflows(raw) {
    if (Array.isArray(raw)) {
      return raw.map((x) => Number(x)).filter((n) => Number.isFinite(n));
    }
    return String(raw ?? "")
      .split(/[,，;\s\n]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number)
      .filter((n) => Number.isFinite(n));
  }

  async function computeQuickCalc(tab, rawInputs = {}) {
    const tools = globalThis.FinDeskTools;
    if (!tools?.execute) {
      return { ok: false, tab, error: "金融核算引擎 FinDeskTools 尚未加载。" };
    }
    const ctx = dummyCtx();
    const t = CALC_TABS.some((x) => x.id === tab) ? tab : "dcf";

    try {
      if (t === "dcf") {
        const inp = { ...DEFAULT_CALC_STATE.dcf, ...(rawInputs || {}) };
        const cfs = parseCashflows(inp.cashflows ?? inp.fcf);
        if (!cfs.length) throw Error("请输入至少 1 期预测自由现金流（逗号分隔）。");
        let ratePct = Number(inp.wacc ?? inp.rate);
        let waccRes = null;
        if (inp.useCapmWacc) {
          const dw = Math.max(0, Math.min(99.9, Number(inp.debtWeight) || 0));
          const ew = Math.max(0.1, 100 - dw);
          waccRes = await tools.execute(
            "finance",
            {
              kind: "wacc",
              equity: ew,
              debt: dw,
              rf: `${Number(inp.rf)}%`,
              beta: Number(inp.beta),
              erp: `${Number(inp.erp)}%`,
              costOfDebt: `${Number(inp.costOfDebt)}%`,
              taxRate: `${Number(inp.taxRate)}%`,
            },
            ctx
          );
          ratePct = waccRes.waccPct;
        }
        const growthPct = Number(inp.growth ?? inp.terminalGrowth);
        const netDebt = Number(inp.netDebt) || 0;
        const shares = Number(inp.shares) > 0 ? Number(inp.shares) : null;
        const dcfRes = await tools.execute(
          "finance",
          {
            kind: "dcf",
            cashflows: cfs,
            rate: `${ratePct}%`,
            terminalGrowth: `${growthPct}%`,
            netDebt,
            ...(shares ? { shares } : {}),
          },
          ctx
        );
        const range = dcfRes.sensitivityRange;
        const metrics = [
          shares
            ? {
                label: "每股内在价值",
                value: fmtNum(dcfRes.pricePerShare, 2),
                sub: `股权价值 ${fmtNum(dcfRes.equityValue, 2)} / 总股本 ${fmtSmart(shares, 2)}`,
                primary: true,
              }
            : {
                label: "股权价值 Equity",
                value: fmtNum(dcfRes.equityValue, 2),
                sub: `企业价值 EV ${fmtNum(dcfRes.enterpriseValue, 2)}`,
                primary: true,
              },
          {
            label: "企业价值 EV",
            value: fmtNum(dcfRes.enterpriseValue, 2),
            sub: `PV(CF) ${fmtNum(dcfRes.pvCashflows, 2)} + PV(TV) ${fmtNum(dcfRes.pvTerminalValue, 2)}`,
          },
          {
            label: "终值占比 TV%",
            value: fmtPct(dcfRes.tvSharePct, 1),
            sub: `WACC ${fmtPct(ratePct, 2)} · g ${fmtPct(growthPct, 2)}`,
          },
          ...(waccRes
            ? [
                {
                  label: "CAPM 推导 WACC",
                  value: fmtPct(waccRes.waccPct, 2),
                  sub: `Ke ${fmtPct(waccRes.costOfEquity * 100, 2)} · 税后Kd ${fmtPct(waccRes.afterTaxCostOfDebt * 100, 2)}`,
                },
              ]
            : []),
          ...(range
            ? [
                {
                  label: "敏感性区间 (±1% WACC / ±0.5% g)",
                  value: `${fmtNum(range.min, 2)} ~ ${fmtNum(range.max, 2)}`,
                  sub: `基准 ${fmtNum(range.base, 2)}`,
                },
              ]
            : []),
        ];
        const capmTxt = waccRes
          ? `（CAPM 推导：Rf=${inp.rf}%、β=${inp.beta}、ERP=${inp.erp}%、Kd=${inp.costOfDebt}%、税率=${inp.taxRate}%、负债权重=${inp.debtWeight}% → WACC=${fmtPct(waccRes.waccPct, 2)}）`
          : "";
        const promptText =
          `基于我刚在金融微计算台核算的 DCF 模型，请开展深度估值分析与敏感性校验：\n` +
          `- 预测自由现金流（${cfs.length}期）：[${cfs.join(", ")}]\n` +
          `- 折现率 WACC：${fmtNum(ratePct, 2)}%${capmTxt}，永续增长率 g：${fmtNum(growthPct, 2)}%\n` +
          `- 净债务：${fmtNum(netDebt, 2)}${shares ? `，总股本：${shares}` : ""}\n` +
          `- 引擎初算结果：企业价值 EV = ${fmtNum(dcfRes.enterpriseValue, 2)}，股权价值 = ${fmtNum(dcfRes.equityValue, 2)}${shares ? `，每股内在价值 = ${fmtNum(dcfRes.pricePerShare, 2)}` : ""}，终值占比 = ${fmtPct(dcfRes.tvSharePct, 1)}\n` +
          `请进一步给出 WACC×g 完整二维敏感性矩阵、退出倍数交叉检验、关键假设脆弱点与安全边际建议。`;
        return {
          ok: true,
          tab: t,
          inputs: { ...inp, cashflows: cfs, effectiveWaccPct: ratePct },
          raw: { dcf: dcfRes, ...(waccRes ? { wacc: waccRes } : {}) },
          metrics,
          summaryText: `EV ${fmtNum(dcfRes.enterpriseValue, 2)} · Equity ${fmtNum(dcfRes.equityValue, 2)}`,
          promptText,
        };
      }

      if (t === "cagr") {
        const inp = { ...DEFAULT_CALC_STATE.cagr, ...(rawInputs || {}) };
        const mode = inp.mode === "cagr" ? "cagr" : "fv";
        const years = Number(inp.years);
        if (!Number.isFinite(years) || years <= 0) throw Error("投资年限须大于 0。");

        if (mode === "cagr") {
          const startVal = Number(inp.startVal);
          const endVal = Number(inp.endVal);
          if (!(startVal > 0 && endVal > 0)) throw Error("期初金额与期末金额均须大于 0。");
          const batch = await tools.execute(
            "calculate",
            {
              expressions: [
                { label: "cagrPct", expression: `(((${endVal})/(${startVal}))^(1/(${years}))-1)*100` },
                { label: "totalReturnPct", expression: `((${endVal})/(${startVal})-1)*100` },
                { label: "multiple", expression: `(${endVal})/(${startVal})` },
                { label: "profit", expression: `(${endVal})-(${startVal})` },
              ],
            },
            ctx
          );
          const map = Object.fromEntries(batch.results.map((r) => [r.label, r.value]));
          let doubleYears = null;
          if (map.cagrPct > 0.01) {
            const dbl = await tools.execute("calculate", { expression: `ln(2)/ln(1+${map.cagrPct / 100})` }, ctx);
            doubleYears = dbl.value;
          }
          const metrics = [
            {
              label: "复合年化收益率 CAGR",
              value: fmtPct(map.cagrPct, 2, true),
              sub: `${fmtSmart(years, 2)} 年区间`,
              tone: map.cagrPct >= 0 ? "pos" : "neg",
              primary: true,
            },
            {
              label: "累计总收益率",
              value: fmtPct(map.totalReturnPct, 2, true),
              tone: map.totalReturnPct >= 0 ? "pos" : "neg",
              sub: `净损益 ${map.profit >= 0 ? "+" : ""}${fmtNum(map.profit, 2)}`,
            },
            {
              label: "资产倍数 MOIC",
              value: `${fmtNum(map.multiple, 2)}x`,
              sub: `${fmtNum(startVal, 2)} → ${fmtNum(endVal, 2)}`,
            },
            ...(doubleYears != null
              ? [{ label: "精确翻倍年限", value: `${fmtNum(doubleYears, 2)} 年`, sub: "按当前 CAGR 复利" }]
              : []),
          ];
          const promptText =
            `基于我在金融微计算台核算的 CAGR 复利结果，请做进一步投资评估与风险调整分析：\n` +
            `- 期初资产：${fmtNum(startVal, 2)}，期末资产：${fmtNum(endVal, 2)}，期限：${years} 年\n` +
            `- 引擎核算：CAGR = ${fmtPct(map.cagrPct, 2, true)}，累计收益 = ${fmtPct(map.totalReturnPct, 2, true)}，资产倍数 = ${fmtNum(map.multiple, 2)}x\n` +
            `请结合通胀侵蚀、波动率拖累（算术平均 vs 几何平均）与典型大类资产历史回报基准，评估该回报率的可持续性与风险预算。`;
          return {
            ok: true,
            tab: t,
            inputs: inp,
            raw: { mode, ...map, doubleYears },
            metrics,
            summaryText: `CAGR ${fmtPct(map.cagrPct, 2, true)} · ${fmtNum(map.multiple, 2)}x`,
            promptText,
          };
        }

        // FV Compounding Mode
        const P = Number(inp.principal);
        const rPct = Number(inp.rate);
        const C = Number(inp.annualContrib) || 0;
        const m = Math.max(1, Math.trunc(Number(inp.freq) || 1));
        if (!Number.isFinite(P) || P < 0) throw Error("初始本金不能为负。");
        if (!Number.isFinite(rPct) || rPct <= -100) throw Error("年化收益率须大于 -100%。");
        if (C < 0) throw Error("每年定投金额不能为负。");
        if (P === 0 && C === 0) throw Error("初始本金与每年定投至少一项须大于 0。");
        const r = rPct / 100;
        const earExpr = `((1+(${r})/${m})^${m}-1)`;
        const lumpExpr = `(${P})*(1+(${r})/${m})^(${m}*${years})`;
        const step1 = await tools.execute(
          "calculate",
          {
            expressions: [
              { label: "ear", expression: earExpr },
              { label: "lumpFv", expression: lumpExpr },
              { label: "invested", expression: `(${P})+(${C})*(${years})` },
            ],
          },
          ctx
        );
        const s1 = Object.fromEntries(step1.results.map((x) => [x.label, x.value]));
        const contribExpr =
          C === 0
            ? "0"
            : Math.abs(s1.ear) < 1e-10
              ? `(${C})*(${years})`
              : `(${C})*(((1+(${s1.ear}))^(${years})-1)/(${s1.ear}))`;
        const step2 = await tools.execute(
          "calculate",
          {
            expressions: [
              { label: "contribFv", expression: contribExpr },
              { label: "earPct", expression: `(${s1.ear})*100` },
            ],
          },
          ctx
        );
        const s2 = Object.fromEntries(step2.results.map((x) => [x.label, x.value]));
        const totalFv = tools.calc(`(${s1.lumpFv})+(${s2.contribFv})`);
        const totalGain = tools.calc(`(${totalFv})-(${s1.invested})`);
        const multiple = s1.invested > 0 ? tools.calc(`(${totalFv})/(${s1.invested})`) : 0;
        const gainSharePct = totalFv > 0 ? tools.calc(`((${totalGain})/(${totalFv}))*100`) : 0;
        const doubleYears = s1.ear > 1e-4 ? tools.calc(`ln(2)/ln(1+(${s1.ear}))`) : null;
        const freqLabel = m === 12 ? "按月复利" : m === 4 ? "按季复利" : "按年复利";

        const metrics = [
          {
            label: `期末复利终值 (${years}年)`,
            value: fmtNum(totalFv, 2),
            sub: `累计投入 ${fmtNum(s1.invested, 2)} · 资产倍数 ${fmtNum(multiple, 2)}x`,
            primary: true,
          },
          {
            label: "复利净收益",
            value: `${totalGain >= 0 ? "+" : ""}${fmtNum(totalGain, 2)}`,
            tone: totalGain >= 0 ? "pos" : "neg",
            sub: `占终值 ${fmtPct(gainSharePct, 1)}`,
          },
          {
            label: "有效年利率 EAR",
            value: fmtPct(s2.earPct, 2),
            sub: freqLabel,
          },
          ...(doubleYears != null
            ? [{ label: "资产翻倍周期", value: `${fmtNum(doubleYears, 2)} 年`, sub: `72法则近似 ${(72 / Math.max(0.1, s2.earPct)).toFixed(1)} 年` }]
            : []),
        ];
        const promptText =
          `基于我在金融微计算台核算的复利计划，请做场景对比与通胀/税务敏感性分析：\n` +
          `- 初始本金：${fmtNum(P, 2)}，每年定投：${fmtNum(C, 2)}，名义年化收益率：${fmtNum(rPct, 2)}%（${freqLabel}，EAR=${fmtPct(s2.earPct, 2)}），期限：${years} 年\n` +
          `- 引擎核算：累计投入 = ${fmtNum(s1.invested, 2)}，期末终值 = ${fmtNum(totalFv, 2)}，复利净收益 = ${fmtNum(totalGain, 2)}（${fmtNum(multiple, 2)}x）\n` +
          `请补充不同收益率情景（悲观/基准/乐观）与 2.5% 年化通胀折现后的真实购买力测算，并给出匹配该目标的资产配置建议。`;
        return {
          ok: true,
          tab: t,
          inputs: inp,
          raw: { mode, totalFv, invested: s1.invested, totalGain, multiple, earPct: s2.earPct, doubleYears },
          metrics,
          summaryText: `终值 ${fmtNum(totalFv, 2)} · 净收益 ${fmtNum(totalGain, 2)}`,
          promptText,
        };
      }

      if (t === "bond") {
        const inp = { ...DEFAULT_CALC_STATE.bond, ...(rawInputs || {}) };
        const solveMode = inp.solveMode === "ytm" ? "ytm" : "price";
        const face = Number(inp.face) || 100;
        const couponRate = Number(inp.couponRate);
        const years = Number(inp.years);
        const freq = Math.max(1, Math.trunc(Number(inp.freq) || 2));
        const args = {
          kind: "bond",
          face,
          couponRate: `${couponRate}%`,
          years,
          freq,
          ...(solveMode === "ytm" ? { price: Number(inp.price) } : { ytm: `${Number(inp.ytm)}%` }),
        };
        const res = await tools.execute("finance", args, ctx);
        const shock = await tools.execute(
          "calculate",
          {
            expressions: [
              { label: "up50", expression: `(-(${res.modifiedDuration})*0.005+0.5*(${res.convexity})*0.005^2)*100` },
              { label: "dn50", expression: `(-(${res.modifiedDuration})*(-0.005)+0.5*(${res.convexity})*(-0.005)^2)*100` },
            ],
          },
          ctx
        );
        const sh = Object.fromEntries(shock.results.map((x) => [x.label, x.value]));
        const metrics = [
          solveMode === "ytm"
            ? {
                label: "反推到期收益率 YTM",
                value: fmtPct(res.ytmPct, 3),
                sub: `市价 ${fmtNum(res.price, 3)} · 当期收益率 ${fmtPct(res.currentYieldPct, 2)}`,
                primary: true,
              }
            : {
                label: "理论全价 Price",
                value: fmtNum(res.price, 3),
                sub: `YTM ${fmtPct(res.ytmPct, 2)} · 当期收益率 ${fmtPct(res.currentYieldPct, 2)}`,
                primary: true,
              },
          {
            label: "修正久期 ModDur",
            value: `${fmtNum(res.modifiedDuration, 3)} 年`,
            sub: `麦考利久期 ${fmtNum(res.macaulayDuration, 3)} 年`,
          },
          {
            label: "凸性 Convexity / DV01",
            value: fmtNum(res.convexity, 2),
            sub: `DV01 = ${fmtNum(res.dv01, 4)} / 面值${face}`,
          },
          {
            label: "利率 ±50bp 价格弹性",
            value: `${fmtPct(sh.up50, 2, true)} / ${fmtPct(sh.dn50, 2, true)}`,
            sub: "收益率 +50bp / -50bp（含凸性）",
          },
        ];
        const promptText =
          `基于我在金融微计算台核算的单券定价与久期指标，请做利率情景压力测试与对冲建议：\n` +
          `- 债券要素：面值 ${face}，票面利率 ${couponRate}%，期限 ${years} 年，年付息 ${freq} 次\n` +
          `- 引擎核算：全价 = ${fmtNum(res.price, 3)}，YTM = ${fmtPct(res.ytmPct, 3)}，修正久期 = ${fmtNum(res.modifiedDuration, 3)}，麦考利久期 = ${fmtNum(res.macaulayDuration, 3)}，凸性 = ${fmtNum(res.convexity, 2)}，DV01 = ${fmtNum(res.dv01, 4)}\n` +
          `请分析该券在收益率 ±25bp / ±50bp / ±100bp 下的精确损益与凸性保护效应，并测算若持仓 1 亿元市值需用多少手 10Y 国债期货对冲久期风险。`;
        return {
          ok: true,
          tab: t,
          inputs: inp,
          raw: { ...res, shock50bpPct: sh },
          metrics,
          summaryText: `价 ${fmtNum(res.price, 3)} · YTM ${fmtPct(res.ytmPct, 2)} · ModDur ${fmtNum(res.modifiedDuration, 2)}`,
          promptText,
        };
      }

      if (t === "option") {
        const inp = { ...DEFAULT_CALC_STATE.option, ...(rawInputs || {}) };
        const type = String(inp.type || "call").toLowerCase() === "put" ? "put" : "call";
        const solveMode = inp.solveMode === "iv" ? "iv" : "price";
        const args = {
          kind: "option",
          type,
          spot: Number(inp.spot),
          strike: Number(inp.strike),
          years: Number(inp.years),
          rate: `${Number(inp.rate)}%`,
          divYield: `${Number(inp.divYield) || 0}%`,
          ...(solveMode === "iv" ? { marketPrice: Number(inp.marketPrice) } : { vol: `${Number(inp.vol)}%` }),
        };
        const res = await tools.execute("finance", args, ctx);
        const g = res.greeks || {};
        const typeCn = type === "put" ? "看跌 Put" : "看涨 Call";
        const metrics = [
          solveMode === "iv"
            ? {
                label: `隐含波动率 IV (${typeCn})`,
                value: fmtPct(res.impliedVolPct, 2),
                sub: `市价 ${fmtNum(res.price, 4)} · 内在 ${fmtNum(res.intrinsic, 3)} + 时间 ${fmtNum(res.timeValue, 3)}`,
                primary: true,
              }
            : {
                label: `BS 理论价格 (${typeCn})`,
                value: fmtNum(res.price, 4),
                sub: `内在价值 ${fmtNum(res.intrinsic, 3)} + 时间价值 ${fmtNum(res.timeValue, 3)}`,
                primary: true,
              },
          {
            label: "Delta (Δ) / Gamma (Γ)",
            value: `${fmtNum(g.delta, 4)} / ${fmtNum(g.gamma, 5)}`,
            sub: `d1 = ${fmtNum(res.d1, 3)} · d2 = ${fmtNum(res.d2, 3)}`,
          },
          {
            label: "Vega (ν / +1%σ)",
            value: fmtNum(g.vegaPer1PctVol, 4),
            sub: `Rho (ρ / +1%r) = ${fmtNum(g.rhoPer1PctRate, 4)}`,
          },
          {
            label: "Theta (Θ / 日衰减)",
            value: fmtNum(g.thetaPerDay, 4),
            tone: g.thetaPerDay < 0 ? "neg" : "pos",
            sub: "每自然日时间价值变动",
          },
        ];
        const promptText =
          `基于我在金融微计算台核算的 Black-Scholes 期权定价，请进一步开展策略与希腊字母对冲分析：\n` +
          `- 合约参数：${typeCn}，标的现价 S=${inp.spot}，行权价 K=${inp.strike}，剩余期限 T=${inp.years}年，无风险利率 r=${inp.rate}%，股息率 q=${inp.divYield}%，波动率 σ=${fmtPct(res.vol * 100, 2)}\n` +
          `- 引擎核算：理论价 = ${fmtNum(res.price, 4)}（内在 ${fmtNum(res.intrinsic, 3)} / 时间 ${fmtNum(res.timeValue, 3)}），Delta = ${fmtNum(g.delta, 4)}，Gamma = ${fmtNum(g.gamma, 5)}，Vega = ${fmtNum(g.vegaPer1PctVol, 4)}，Theta/日 = ${fmtNum(g.thetaPerDay, 4)}，Rho = ${fmtNum(g.rhoPer1PctRate, 4)}\n` +
          `请给出看涨/看跌平价检验、到期盈亏情景表，以及针对波动率抬升或标的急跌的 Delta-Gamma 对冲方案。`;
        return {
          ok: true,
          tab: t,
          inputs: inp,
          raw: res,
          metrics,
          summaryText: `${typeCn} ${fmtNum(res.price, 4)} · Δ ${fmtNum(g.delta, 3)}`,
          promptText,
        };
      }

      if (t === "capbud") {
        const inp = { ...DEFAULT_CALC_STATE.capbud, ...(rawInputs || {}) };
        const mode = inp.mode === "apv" ? "apv" : "budget";
        const evalExpr = (expr) => (typeof tools.calc === "function" ? tools.calc(expr) : Number.NaN);

        if (mode === "apv") {
          const betaU = Number(inp.unleveredBeta);
          const dePct = Number(inp.targetDE);
          const taxPct = Number(inp.taxRate);
          const rfPct = Number(inp.rf);
          const erpPct = Number(inp.erp);
          const kdPct = Number(inp.costOfDebt);
          const vu = Number(inp.unleveredValue);
          const debt = Number(inp.debtAmount);
          if (!Number.isFinite(betaU) || betaU <= 0) throw Error("无杠杆 Beta (βU) 须大于 0。");
          if (!Number.isFinite(dePct) || dePct < 0) throw Error("目标负债权益比 D/E (%) 不能为负。");
          if (!Number.isFinite(taxPct) || taxPct < 0 || taxPct >= 95) throw Error("企业所得税率须在 0%–95% 之间。");
          if (!Number.isFinite(rfPct) || !Number.isFinite(erpPct) || !Number.isFinite(kdPct)) throw Error("请输入有效的 Rf、ERP 与债务利率。");
          if (!Number.isFinite(vu) || vu < 0) throw Error("无杠杆企业价值 Vu 不能为负。");
          if (!Number.isFinite(debt) || debt < 0) throw Error("债务规模 D 不能为负。");

          const de = dePct / 100;
          const tax = taxPct / 100;
          let engineRes = null;
          try {
            engineRes = await tools.execute(
              "finance",
              {
                kind: "capitalStructure",
                unleveredBeta: betaU,
                targetDE: de,
                taxRate: `${taxPct}%`,
                rf: `${rfPct}%`,
                erp: `${erpPct}%`,
                costOfDebt: `${kdPct}%`,
                unleveredValue: vu,
                debt,
                taxShieldConvention: "constant_debt",
              },
              ctx
            );
          } catch {}

          const hamada = engineRes?.hamada || engineRes || {};
          const apvBlock = engineRes?.apv || engineRes || {};
          const pickPct = (pctVal, decVal, fallback) => {
            if (finite(pctVal)) return Number(pctVal);
            if (finite(decVal)) return Number(decVal) <= 1.5 ? Number(decVal) * 100 : Number(decVal);
            return fallback;
          };

          const betaL = finite(hamada.targetLeveredBeta ?? hamada.leveredBeta)
            ? Number(hamada.targetLeveredBeta ?? hamada.leveredBeta)
            : evalExpr(`(${betaU})*(1+(1-(${tax}))*(${de}))`);
          const kuPct = pickPct(hamada.unleveredCostOfEquityPct, hamada.unleveredCostOfEquity, evalExpr(`(${rfPct})+(${betaU})*(${erpPct})`));
          const kePct = pickPct(hamada.targetCostOfEquityPct ?? hamada.leveredCostOfEquityPct ?? hamada.costOfEquityPct, hamada.leveredCostOfEquity ?? hamada.costOfEquity, evalExpr(`(${rfPct})+(${betaL})*(${erpPct})`));
          const wd = evalExpr(`(${de})/(1+(${de}))`);
          const we = evalExpr(`1-(${wd})`);
          const kdAtPct = evalExpr(`(${kdPct})*(1-(${tax}))`);
          const waccPct = pickPct(hamada.targetWaccPct ?? hamada.waccPct, hamada.targetWacc ?? hamada.wacc, evalExpr(`(${we})*(${kePct})+(${wd})*(${kdAtPct})`));
          const pvTaxShield = finite(apvBlock.pvTaxShield) ? Number(apvBlock.pvTaxShield) : evalExpr(`(${tax})*(${debt})`);
          const apvVal = finite(apvBlock.apvFirmValue ?? apvBlock.apv ?? apvBlock.adjustedPresentValue)
            ? Number(apvBlock.apvFirmValue ?? apvBlock.apv ?? apvBlock.adjustedPresentValue)
            : evalExpr(`(${vu})+(${pvTaxShield})`);
          const equityVal = finite(apvBlock.apvEquityValue)
            ? Number(apvBlock.apvEquityValue)
            : evalExpr(`(${apvVal})-(${debt})`);

          const metrics = [
            {
              label: "调整现值 APV",
              value: fmtNum(apvVal, 2),
              sub: `无杠杆 Vu ${fmtNum(vu, 2)} + 税盾现值 ${fmtNum(pvTaxShield, 2)}`,
              primary: true,
            },
            {
              label: "Hamada 杠杆 Beta (βL)",
              value: fmtNum(betaL, 3),
              sub: `βU ${fmtNum(betaU, 2)} · 目标 D/E ${fmtPct(dePct, 0)} (Wd ${fmtPct(wd * 100, 1)})`,
            },
            {
              label: "杠杆 Ke / WACC",
              value: `${fmtPct(kePct, 2)} / ${fmtPct(waccPct, 2)}`,
              sub: `无杠杆 Ku ${fmtPct(kuPct, 2)} · 税后 Kd ${fmtPct(kdAtPct, 2)}`,
            },
            {
              label: "税盾现值 PV(TS) / 股权",
              value: `${fmtNum(pvTaxShield, 2)} / ${fmtNum(equityVal, 2)}`,
              tone: pvTaxShield > 0 ? "pos" : undefined,
              sub: `永续定额债务假设 (T×D = ${fmtPct(taxPct, 0)}×${fmtNum(debt, 1)})`,
            },
          ];
          const promptText =
            `基于我在金融微计算台核算的 Hamada 杠杆 Beta 与 APV 估值，请开展深度资本结构优化分析：\n` +
            `- 基础参数：无杠杆 βU=${betaU}，目标 D/E=${dePct}%（负债权重 ${fmtPct(wd * 100, 1)}），税率=${taxPct}%，Rf=${rfPct}%，ERP=${erpPct}%，税前 Kd=${kdPct}%\n` +
            `- APV 要素：无杠杆企业价值 Vu=${fmtNum(vu, 2)}，有息债务 D=${fmtNum(debt, 2)}\n` +
            `- 引擎初算：杠杆 βL=${fmtNum(betaL, 3)}，Ke=${fmtPct(kePct, 2)}，WACC=${fmtPct(waccPct, 2)}，税盾现值 PV(TS)=${fmtNum(pvTaxShield, 2)}，APV=${fmtNum(apvVal, 2)}\n` +
            `请进一步测算不同杠杆率网格（0%–100% D/E）下的信用评级迁徙、财务困境成本折减后的最优资本结构，并比较债务融资回购股份与现金分红对 EPS 增厚的影响。`;
          return {
            ok: true,
            tab: t,
            inputs: inp,
            raw: { mode, betaL, kuPct, kePct, waccPct, pvTaxShield, apv: apvVal, equityVal, debtWeightPct: wd * 100, engineRes },
            metrics,
            summaryText: `APV ${fmtNum(apvVal, 2)} · βL ${fmtNum(betaL, 3)} · WACC ${fmtPct(waccPct, 2)}`,
            promptText,
          };
        }

        // Capital Budgeting Mode (NPV / IRR / MIRR / PI / EAA)
        const cfs = parseCashflows(inp.cashflows);
        if (cfs.length < 2) throw Error("请输入至少 2 期现金流（首项通常为初始负投资，如 -100, 32, 38, 44, 48）。");
        const ratePct = Number(inp.discountRate ?? inp.rate);
        const reinvestPct = finite(inp.reinvestRate) ? Number(inp.reinvestRate) : ratePct;
        if (!Number.isFinite(ratePct) || ratePct <= -99) throw Error("折现率须大于 -99%。");
        if (!Number.isFinite(reinvestPct) || reinvestPct <= -99) throw Error("再投资率须大于 -99%。");

        let engineRes = null;
        try {
          engineRes = await tools.execute(
            "finance",
            {
              kind: "capitalBudgeting",
              cashflows: cfs,
              discountRate: `${ratePct}%`,
              financeRate: `${ratePct}%`,
              reinvestRate: `${reinvestPct}%`,
            },
            ctx
          );
        } catch {}

        const r = ratePct / 100;
        const rr = reinvestPct / 100;
        const n = cfs.length - 1;
        const npvAt = (rate) => cfs.reduce((acc, cf, idx) => acc + cf / Math.pow(1 + rate, idx), 0);

        const npv = finite(engineRes?.npv) ? Number(engineRes.npv) : npvAt(r);

        // Count sign changes for multiple-IRR warning
        let signChanges = 0;
        let lastSign = 0;
        for (const cf of cfs) {
          const sg = cf > 1e-12 ? 1 : cf < -1e-12 ? -1 : 0;
          if (sg !== 0) {
            if (lastSign !== 0 && sg !== lastSign) signChanges++;
            lastSign = sg;
          }
        }

        const solveIrrFallback = () => {
          if (signChanges === 0) return null;
          const grid = [];
          for (let x = -0.95; x < 1.5; x += 0.025) grid.push(x);
          for (let x = 1.5; x <= 10.0; x += 0.1) grid.push(x);
          let bestBracket = null;
          let bestDist = Infinity;
          let prevX = grid[0];
          let prevY = npvAt(prevX);
          for (let i = 1; i < grid.length; i++) {
            const curX = grid[i];
            const curY = npvAt(curX);
            if (!Number.isFinite(curY)) continue;
            if (Math.abs(curY) < 1e-9) return curX;
            if (Number.isFinite(prevY) && prevY * curY < 0) {
              const mid = (prevX + curX) / 2;
              const dist = Math.abs(mid - 0.1);
              if (dist < bestDist) {
                bestDist = dist;
                bestBracket = [prevX, curX, prevY];
              }
            }
            prevX = curX;
            prevY = curY;
          }
          if (!bestBracket) return null;
          let [lo, hi, fLo] = bestBracket;
          for (let k = 0; k < 80; k++) {
            const mid = (lo + hi) / 2;
            const fMid = npvAt(mid);
            if (Math.abs(fMid) < 1e-10 || hi - lo < 1e-10) return mid;
            if (fLo * fMid <= 0) hi = mid;
            else {
              lo = mid;
              fLo = fMid;
            }
          }
          return (lo + hi) / 2;
        };

        let irrPct = null;
        if (finite(engineRes?.irr)) irrPct = Number(engineRes.irr) * 100;
        else if (finite(engineRes?.irrPct)) irrPct = Number(engineRes.irrPct);
        else {
          const irrDec = solveIrrFallback();
          irrPct = irrDec != null && Number.isFinite(irrDec) ? irrDec * 100 : null;
        }

        // MIRR
        let mirrPct = null;
        if (finite(engineRes?.mirr)) mirrPct = Number(engineRes.mirr) * 100;
        else if (finite(engineRes?.mirrPct)) mirrPct = Number(engineRes.mirrPct);
        else {
          const fvPos = cfs.reduce((acc, cf, idx) => (cf > 0 ? acc + cf * Math.pow(1 + rr, n - idx) : acc), 0);
          const pvNeg = cfs.reduce((acc, cf, idx) => (cf < 0 ? acc + Math.abs(cf) / Math.pow(1 + r, idx) : acc), 0);
          if (fvPos > 0 && pvNeg > 0) {
            mirrPct = (Math.pow(fvPos / pvNeg, 1 / n) - 1) * 100;
          }
        }

        // Profitability Index (PI)
        let pi = null;
        if (finite(engineRes?.pi ?? engineRes?.profitabilityIndex)) {
          pi = Number(engineRes.pi ?? engineRes.profitabilityIndex);
        } else if (cfs[0] < 0) {
          const pvFuture = cfs.slice(1).reduce((acc, cf, idx) => acc + cf / Math.pow(1 + r, idx + 1), 0);
          pi = pvFuture / Math.abs(cfs[0]);
        } else {
          const pvPos = cfs.reduce((acc, cf, idx) => (cf > 0 ? acc + cf / Math.pow(1 + r, idx) : acc), 0);
          const pvNeg = cfs.reduce((acc, cf, idx) => (cf < 0 ? acc + Math.abs(cf) / Math.pow(1 + r, idx) : acc), 0);
          pi = pvNeg > 0 ? pvPos / pvNeg : null;
        }

        // Equivalent Annual Annuity (EAA)
        const eaa = finite(engineRes?.eaa)
          ? Number(engineRes.eaa)
          : Math.abs(r) < 1e-9
            ? evalExpr(`(${npv})/(${n})`)
            : evalExpr(`(${npv})*(${r})/(1-(1+(${r}))^(-(${n})))`);

        // Payback & Discounted Payback
        const calcPayback = (discounted) => {
          let cum = 0;
          for (let idx = 0; idx < cfs.length; idx++) {
            const val = discounted ? cfs[idx] / Math.pow(1 + r, idx) : cfs[idx];
            const next = cum + val;
            if (idx > 0 && cum < 0 && next >= 0 && val > 0) {
              return (idx - 1) + (-cum) / val;
            }
            cum = next;
          }
          return null;
        };
        const payback = finite(engineRes?.paybackYears ?? engineRes?.payback ?? engineRes?.paybackPeriod)
          ? Number(engineRes.paybackYears ?? engineRes.payback ?? engineRes.paybackPeriod)
          : calcPayback(false);
        const discPayback = finite(engineRes?.discountedPaybackYears ?? engineRes?.discountedPayback ?? engineRes?.discountedPaybackPeriod)
          ? Number(engineRes.discountedPaybackYears ?? engineRes.discountedPayback ?? engineRes.discountedPaybackPeriod)
          : calcPayback(true);

        const metrics = [
          {
            label: `项目净现值 NPV (r=${fmtPct(ratePct, 1)})`,
            value: `${npv >= 0 ? "+" : ""}${fmtNum(npv, 2)}`,
            tone: npv >= 0 ? "pos" : "neg",
            sub: `${n} 期现金流 · ${npv >= 0 ? "接受项目 (NPV > 0)" : "拒绝项目 (NPV < 0)"}`,
            primary: true,
          },
          {
            label: "内部收益率 IRR / MIRR",
            value: `${irrPct != null ? fmtPct(irrPct, 2) : "无实根"} / ${mirrPct != null ? fmtPct(mirrPct, 2) : "—"}`,
            tone: irrPct != null ? (irrPct >= ratePct ? "pos" : "neg") : undefined,
            sub: signChanges > 1 ? `现金流变号 ${signChanges} 次，优先参考 MIRR` : `再投资率 ${fmtPct(reinvestPct, 1)}`,
          },
          {
            label: "获利指数 PI",
            value: pi != null ? `${fmtNum(pi, 3)}x` : "—",
            tone: pi != null ? (pi >= 1 ? "pos" : "neg") : undefined,
            sub: pi != null ? (pi >= 1 ? "单位投资创造正向超额现值" : "低于 1.0x 盈亏平衡线") : "无负向初始投资",
          },
          {
            label: "等额年金 EAA / 回收期",
            value: `${fmtNum(eaa, 2)} / ${payback != null ? fmtNum(payback, 2) + "年" : "未回收"}`,
            sub: discPayback != null ? `折现回收期 ${fmtNum(discPayback, 2)} 年` : "折现期内未完全回收",
          },
        ];
        const promptText =
          `基于我在金融微计算台核算的资本预算项目指标，请进一步开展投资决策与互斥方案分析：\n` +
          `- 项目现金流（t=0..${n}）：[${cfs.join(", ")}]\n` +
          `- 折现率 WACC：${fmtPct(ratePct, 2)}，再投资率：${fmtPct(reinvestPct, 2)}\n` +
          `- 引擎初算：NPV = ${fmtNum(npv, 2)}，IRR = ${irrPct != null ? fmtPct(irrPct, 2) : "无实根"}，MIRR = ${mirrPct != null ? fmtPct(mirrPct, 2) : "—"}，PI = ${pi != null ? fmtNum(pi, 3) + "x" : "—"}，EAA = ${fmtNum(eaa, 2)}，静态/折现回收期 = ${payback != null ? fmtNum(payback, 2) + "年" : "未回收"} / ${discPayback != null ? fmtNum(discPayback, 2) + "年" : "未回收"}\n` +
          `请绘制不同折现率下的 NPV 剖面曲线、检验资本配给与互斥项目交叉率，并结合实物期权（延迟/扩张/放弃期权）评估该项目隐含战略价值。`;
        return {
          ok: true,
          tab: t,
          inputs: { ...inp, cashflows: cfs },
          raw: { mode, npv, irrPct, mirrPct, pi, eaa, payback, discountedPayback: discPayback, signChanges, engineRes },
          metrics,
          summaryText: `NPV ${fmtNum(npv, 2)} · IRR ${irrPct != null ? fmtPct(irrPct, 2) : "—"} · PI ${pi != null ? fmtNum(pi, 2) + "x" : "—"}`,
          promptText,
        };
      }

      if (t === "comps") {
        const inp = { ...DEFAULT_CALC_STATE.comps, ...(rawInputs || {}) };
        const mode = inp.mode === "cb" ? "cb" : "ev";
        const evalExpr = (expr) => (typeof tools.calc === "function" ? tools.calc(expr) : Number.NaN);

        if (mode === "cb") {
          const face = Number(inp.faceValue);
          const cpnPct = Number(inp.couponRate);
          const years = Number(inp.maturity);
          const discPct = Number(inp.creditDiscountRate);
          const convPrice = Number(inp.conversionPrice);
          const spot = Number(inp.spotPrice);
          if (!Number.isFinite(face) || face <= 0) throw Error("债券面值须大于 0。");
          if (!Number.isFinite(cpnPct) || cpnPct < 0) throw Error("票面利率不能为负。");
          if (!Number.isFinite(years) || years <= 0) throw Error("剩余期限须大于 0。");
          if (!Number.isFinite(discPct) || discPct <= -90) throw Error("信用折现率须大于 -90%。");
          if (!Number.isFinite(convPrice) || convPrice <= 0) throw Error("转股价须大于 0。");
          if (!Number.isFinite(spot) || spot <= 0) throw Error("标的现价须大于 0。");

          let bondFloor = Number.NaN;
          try {
            const bRes = await tools.execute(
              "finance",
              { kind: "bond", face, couponRate: `${cpnPct}%`, years, freq: 2, ytm: `${discPct}%` },
              ctx
            );
            if (finite(bRes?.price)) bondFloor = Number(bRes.price);
          } catch {}
          if (!Number.isFinite(bondFloor)) {
            const freq = 2;
            const periods = Math.max(1, Math.round(years * freq));
            const rPer = discPct / 100 / freq;
            const cpnPer = (face * (cpnPct / 100)) / freq;
            if (Math.abs(rPer) < 1e-10) {
              bondFloor = cpnPer * periods + face;
            } else {
              bondFloor = cpnPer * ((1 - Math.pow(1 + rPer, -periods)) / rPer) + face / Math.pow(1 + rPer, periods);
            }
          }

          const convRatio = evalExpr(`(${face})/(${convPrice})`);
          const parity = evalExpr(`(${convRatio})*(${spot})`);
          const noArbFloor = Math.max(bondFloor, parity);
          const convPremiumPct = evalExpr(`(((${noArbFloor})/(${parity}))-1)*100`);
          const bondFloorPct = evalExpr(`((${bondFloor})/(${face}))*100`);
          const parityVsFloorPct = bondFloor > 0 ? evalExpr(`(((${parity})/(${bondFloor}))-1)*100`) : 0;

          const metrics = [
            {
              label: "无套利价格下限 max(债底,平价)",
              value: fmtNum(noArbFloor, 2),
              sub: `${parity >= bondFloor ? "股性主导 (平价 > 债底)" : "债性保护主导 (债底 > 平价)"}`,
              primary: true,
            },
            {
              label: "纯债价值（纯债底）",
              value: fmtNum(bondFloor, 2),
              sub: `占面值 ${fmtPct(bondFloorPct, 1)} · 折现 ${fmtPct(discPct, 2)}`,
            },
            {
              label: "转股价值（平价 Parity）",
              value: fmtNum(parity, 2),
              tone: parity >= face ? "pos" : undefined,
              sub: `转股比例 ${fmtNum(convRatio, 3)} 股/张 · 现价 ${fmtNum(spot, 2)}`,
            },
            {
              label: "底线转股溢价率",
              value: fmtPct(convPremiumPct, 2),
              sub: `平价相对债底 ${fmtPct(parityVsFloorPct, 1, true)}`,
            },
          ];
          const promptText =
            `基于我在金融微计算台核算的可转债底线指标，请进一步开展 Tsiveriotis-Fernandes 二叉树定价与 TSM 股权稀释分析：\n` +
            `- 转债要素：面值 ${face}，票面利率 ${cpnPct}%，期限 ${years} 年，信用折现率 ${discPct}%，转股价 ${convPrice}，标的现价 ${spot}\n` +
            `- 引擎初算：纯债底 = ${fmtNum(bondFloor, 2)}（面值 ${fmtPct(bondFloorPct, 1)}），转股平价 = ${fmtNum(parity, 2)}（转股比例 ${fmtNum(convRatio, 3)}），无套利下限 = ${fmtNum(noArbFloor, 2)}，底线转股溢价率 = ${fmtPct(convPremiumPct, 2)}\n` +
            `请假设标的年化波动率 30%、无风险利率 3.0%、强赎价 130 / 回售价 103，调用 convertible 引擎测算理论公允价值、期权时间价值、Delta/Gamma/Vega 及库存股法（TSM）稀释股数影响。`;
          return {
            ok: true,
            tab: t,
            inputs: inp,
            raw: { mode, bondFloor, bondFloorPct, convRatio, parity, noArbFloor, convPremiumPct, parityVsFloorPct },
            metrics,
            summaryText: `下限 ${fmtNum(noArbFloor, 2)} · 债底 ${fmtNum(bondFloor, 2)} · 平价 ${fmtNum(parity, 2)}`,
            promptText,
          };
        }

        // Mode 1: EV & Comps 倍数
        const mcap = Number(inp.marketCap);
        const debt = Number(inp.totalDebt) || 0;
        const cash = Number(inp.cash) || 0;
        const ebitda = Number(inp.ebitda);
        const targetEbitda = Number(inp.targetEbitda);
        if (!Number.isFinite(mcap) || mcap < 0) throw Error("市值不能为负。");
        if (!Number.isFinite(debt) || debt < 0) throw Error("总债务不能为负。");
        if (!Number.isFinite(cash) || cash < 0) throw Error("现金不能为负。");
        if (!Number.isFinite(ebitda) || ebitda <= 0) throw Error("可比公司 EBITDA 须大于 0。");
        if (!Number.isFinite(targetEbitda) || targetEbitda <= 0) throw Error("目标公司 EBITDA 须大于 0。");

        const netDebt = evalExpr(`(${debt})-(${cash})`);
        const ev = evalExpr(`(${mcap})+(${debt})-(${cash})`);
        if (ev <= 0) throw Error("计算所得企业价值 EV <= 0，请核对市值、总债务与现金。");
        const evEbitda = evalExpr(`(${ev})/(${ebitda})`);
        const impliedEv = evalExpr(`(${evEbitda})*(${targetEbitda})`);
        const impliedEquity = evalExpr(`(${impliedEv})-(${netDebt})`);

        const metrics = [
          {
            label: "目标隐含企业价值 Implied EV",
            value: fmtNum(impliedEv, 2),
            sub: `目标 EBITDA ${fmtNum(targetEbitda, 2)} × ${fmtNum(evEbitda, 2)}x`,
            primary: true,
          },
          {
            label: "可比基准 EV / EBITDA",
            value: `${fmtNum(evEbitda, 2)}x`,
            sub: `基准 EV ${fmtNum(ev, 2)} / EBITDA ${fmtNum(ebitda, 2)}`,
          },
          {
            label: "可比企业价值 EV",
            value: fmtNum(ev, 2),
            sub: `市值 ${fmtNum(mcap, 2)} + 净债务 ${netDebt >= 0 ? "+" : ""}${fmtNum(netDebt, 2)}`,
          },
          {
            label: "按同净债务隐含股权价值",
            value: fmtNum(impliedEquity, 2),
            tone: impliedEquity > 0 ? "pos" : "neg",
            sub: `EV ${fmtNum(impliedEv, 2)} − 净债务 ${fmtNum(netDebt, 2)}`,
          },
        ];
        const promptText =
          `基于我在金融微计算台核算的可比公司 EV/EBITDA 倍数，请开展完整投行 Trading Comps 估值与多维交叉验证：\n` +
          `- 可比基准：市值 = ${fmtNum(mcap, 2)}，总债务 = ${fmtNum(debt, 2)}，现金 = ${fmtNum(cash, 2)}（净债务 ${fmtNum(netDebt, 2)}），EBITDA = ${fmtNum(ebitda, 2)}\n` +
          `- 引擎初算：可比 EV = ${fmtNum(ev, 2)}，EV/EBITDA = ${fmtNum(evEbitda, 2)}x；按目标公司 EBITDA = ${fmtNum(targetEbitda, 2)} 推导隐含 EV = ${fmtNum(impliedEv, 2)}\n` +
          `请补充同业可比组（含 P25 / 中位数 / P75 与 Margin-Multiple 回归倍数）、控制权溢价情景，并输出带实时公式的 Comps Excel 工作簿与估值足球场区间。`;
        return {
          ok: true,
          tab: t,
          inputs: inp,
          raw: { mode, ev, netDebt, evEbitda, impliedEv, impliedEquity },
          metrics,
          summaryText: `EV ${fmtNum(ev, 2)} · ${fmtNum(evEbitda, 2)}x · 隐含EV ${fmtNum(impliedEv, 2)}`,
          promptText,
        };
      }

      return { ok: false, tab: t, error: "未知计算模块。" };
    } catch (err) {
      return { ok: false, tab: t, error: err?.message || "计算参数无效，请检查输入。" };
    }
  }

  function renderCalcFields(tab, st) {
    if (tab === "dcf") {
      const d = st.dcf;
      return `
        <div class="qcalc-fields">
          <div class="qcalc-field is-wide">
            <label for="qc-dcf-fcf"><span>未来各年自由现金流 FCF</span><small>逗号分隔</small></label>
            <input id="qc-dcf-fcf" type="text" data-qcalc-field="fcf" value="${esc(d.fcf)}" placeholder="12, 14, 16, 18, 20">
          </div>
          <div class="qcalc-field">
            <label for="qc-dcf-wacc"><span>折现率 WACC (%)</span><small>${d.useCapmWacc ? "CAPM自动" : "手动"}</small></label>
            <input id="qc-dcf-wacc" type="number" step="0.1" data-qcalc-field="wacc" value="${esc(d.wacc)}" ${d.useCapmWacc ? "disabled" : ""}>
          </div>
          <div class="qcalc-field">
            <label for="qc-dcf-g"><span>永续增长率 g (%)</span><small>&lt; WACC</small></label>
            <input id="qc-dcf-g" type="number" step="0.1" data-qcalc-field="growth" value="${esc(d.growth)}">
          </div>
          <div class="qcalc-field">
            <label for="qc-dcf-nd"><span>净债务 Net Debt</span><small>净现金填负</small></label>
            <input id="qc-dcf-nd" type="number" step="0.5" data-qcalc-field="netDebt" value="${esc(d.netDebt)}">
          </div>
          <div class="qcalc-field">
            <label for="qc-dcf-sh"><span>总股本 Shares</span><small>可选</small></label>
            <input id="qc-dcf-sh" type="number" step="0.5" min="0" data-qcalc-field="shares" value="${esc(d.shares)}">
          </div>
        </div>
        <details class="qcalc-capm" ${d.useCapmWacc ? "open" : ""}>
          <summary>
            <input type="checkbox" data-qcalc-field="useCapmWacc" ${d.useCapmWacc ? "checked" : ""} aria-label="启用 CAPM 推导 WACC">
            <span>按 CAPM 展开推导 WACC（Rf + β·ERP + 税后 Kd）</span>
          </summary>
          <div class="qcalc-capm-fields">
            <div class="qcalc-field"><label><span>无风险 Rf%</span></label><input type="number" step="0.1" data-qcalc-field="rf" value="${esc(d.rf)}"></div>
            <div class="qcalc-field"><label><span>Beta β</span></label><input type="number" step="0.05" data-qcalc-field="beta" value="${esc(d.beta)}"></div>
            <div class="qcalc-field"><label><span>风险溢价 ERP%</span></label><input type="number" step="0.1" data-qcalc-field="erp" value="${esc(d.erp)}"></div>
            <div class="qcalc-field"><label><span>税前债息 Kd%</span></label><input type="number" step="0.1" data-qcalc-field="costOfDebt" value="${esc(d.costOfDebt)}"></div>
            <div class="qcalc-field"><label><span>企业税率 %</span></label><input type="number" step="1" data-qcalc-field="taxRate" value="${esc(d.taxRate)}"></div>
            <div class="qcalc-field"><label><span>负债权重 %</span></label><input type="number" step="1" min="0" max="99" data-qcalc-field="debtWeight" value="${esc(d.debtWeight)}"></div>
          </div>
        </details>`;
    }

    if (tab === "cagr") {
      const c = st.cagr;
      const isCagr = c.mode === "cagr";
      return `
        <div class="qcalc-mode-seg" role="tablist" aria-label="复利计算模式">
          <button type="button" class="qcalc-mode-btn ${!isCagr ? "is-active" : ""}" data-qcalc-mode="fv">复利终值 FV</button>
          <button type="button" class="qcalc-mode-btn ${isCagr ? "is-active" : ""}" data-qcalc-mode="cagr">反推年化 CAGR</button>
        </div>
        ${
          isCagr
            ? `<div class="qcalc-fields">
                <div class="qcalc-field"><label><span>期初金额</span></label><input type="number" step="1" min="0.01" data-qcalc-field="startVal" value="${esc(c.startVal)}"></div>
                <div class="qcalc-field"><label><span>期末金额</span></label><input type="number" step="1" min="0.01" data-qcalc-field="endVal" value="${esc(c.endVal)}"></div>
                <div class="qcalc-field is-wide"><label><span>投资年限 (年)</span></label><input type="number" step="0.5" min="0.1" data-qcalc-field="years" value="${esc(c.years)}"></div>
              </div>`
            : `<div class="qcalc-fields">
                <div class="qcalc-field"><label><span>初始本金</span></label><input type="number" step="10" min="0" data-qcalc-field="principal" value="${esc(c.principal)}"></div>
                <div class="qcalc-field"><label><span>年化收益率 (%)</span></label><input type="number" step="0.25" data-qcalc-field="rate" value="${esc(c.rate)}"></div>
                <div class="qcalc-field"><label><span>每年定投</span><small>可选</small></label><input type="number" step="5" min="0" data-qcalc-field="annualContrib" value="${esc(c.annualContrib)}"></div>
                <div class="qcalc-field"><label><span>年限 (年)</span></label><input type="number" step="1" min="0.5" data-qcalc-field="years" value="${esc(c.years)}"></div>
                <div class="qcalc-field is-wide"><label><span>复利频率</span></label>
                  <select data-qcalc-field="freq">
                    <option value="1" ${Number(c.freq) === 1 ? "selected" : ""}>按年复利 (1次/年)</option>
                    <option value="4" ${Number(c.freq) === 4 ? "selected" : ""}>按季复利 (4次/年)</option>
                    <option value="12" ${Number(c.freq) === 12 ? "selected" : ""}>按月复利 (12次/年)</option>
                  </select>
                </div>
              </div>`
        }`;
    }

    if (tab === "bond") {
      const b = st.bond;
      const isYtm = b.solveMode === "ytm";
      return `
        <div class="qcalc-mode-seg" role="tablist" aria-label="债券求解方向">
          <button type="button" class="qcalc-mode-btn ${!isYtm ? "is-active" : ""}" data-qcalc-mode="price">由 YTM 算全价/久期</button>
          <button type="button" class="qcalc-mode-btn ${isYtm ? "is-active" : ""}" data-qcalc-mode="ytm">由市价反推 YTM</button>
        </div>
        <div class="qcalc-fields">
          <div class="qcalc-field"><label><span>票面利率 (%)</span></label><input type="number" step="0.05" data-qcalc-field="couponRate" value="${esc(b.couponRate)}"></div>
          <div class="qcalc-field"><label><span>${isYtm ? "债券市场价" : "到期收益率 YTM (%)"}</span></label>
            <input type="number" step="${isYtm ? "0.1" : "0.05"}" data-qcalc-field="${isYtm ? "price" : "ytm"}" value="${esc(isYtm ? b.price : b.ytm)}">
          </div>
          <div class="qcalc-field"><label><span>剩余期限 (年)</span></label><input type="number" step="0.5" min="0.25" data-qcalc-field="years" value="${esc(b.years)}"></div>
          <div class="qcalc-field"><label><span>付息频率</span></label>
            <select data-qcalc-field="freq">
              <option value="2" ${Number(b.freq) === 2 ? "selected" : ""}>半年付息 (2次/年)</option>
              <option value="1" ${Number(b.freq) === 1 ? "selected" : ""}>按年付息 (1次/年)</option>
              <option value="4" ${Number(b.freq) === 4 ? "selected" : ""}>按季付息 (4次/年)</option>
            </select>
          </div>
          <div class="qcalc-field is-wide"><label><span>债券面值 Face</span></label><input type="number" step="10" min="1" data-qcalc-field="face" value="${esc(b.face)}"></div>
        </div>`;
    }

    if (tab === "capbud") {
      const k = st.capbud;
      const isApv = k.mode === "apv";
      return `
        <div class="qcalc-mode-seg" role="tablist" aria-label="资本预算与APV模式">
          <button type="button" class="qcalc-mode-btn ${!isApv ? "is-active" : ""}" data-qcalc-mode="budget">资本预算 NPV/IRR</button>
          <button type="button" class="qcalc-mode-btn ${isApv ? "is-active" : ""}" data-qcalc-mode="apv">Hamada / APV</button>
        </div>
        ${
          isApv
            ? `<div class="qcalc-fields">
                <div class="qcalc-field"><label><span>无杠杆 Beta (βU)</span></label><input type="number" step="0.05" min="0.05" data-qcalc-field="unleveredBeta" value="${esc(k.unleveredBeta)}"></div>
                <div class="qcalc-field"><label><span>目标 D/E (%)</span><small>债/股</small></label><input type="number" step="5" min="0" data-qcalc-field="targetDE" value="${esc(k.targetDE)}"></div>
                <div class="qcalc-field"><label><span>所得税率 T (%)</span></label><input type="number" step="1" min="0" max="90" data-qcalc-field="taxRate" value="${esc(k.taxRate)}"></div>
                <div class="qcalc-field"><label><span>税前债息 Kd (%)</span></label><input type="number" step="0.1" data-qcalc-field="costOfDebt" value="${esc(k.costOfDebt)}"></div>
                <div class="qcalc-field"><label><span>无风险 Rf (%)</span></label><input type="number" step="0.1" data-qcalc-field="rf" value="${esc(k.rf)}"></div>
                <div class="qcalc-field"><label><span>风险溢价 ERP (%)</span></label><input type="number" step="0.1" data-qcalc-field="erp" value="${esc(k.erp)}"></div>
                <div class="qcalc-field"><label><span>无杠杆价值 Vu</span></label><input type="number" step="10" min="0" data-qcalc-field="unleveredValue" value="${esc(k.unleveredValue)}"></div>
                <div class="qcalc-field"><label><span>有息债务 D</span></label><input type="number" step="10" min="0" data-qcalc-field="debtAmount" value="${esc(k.debtAmount)}"></div>
              </div>`
            : `<div class="qcalc-fields">
                <div class="qcalc-field is-wide">
                  <label for="qc-cb-cf"><span>各期现金流 (t=0, 1, …, n)</span><small>逗号分隔，首项负值</small></label>
                  <input id="qc-cb-cf" type="text" data-qcalc-field="cashflows" value="${esc(k.cashflows)}" placeholder="-100, 32, 38, 44, 48">
                </div>
                <div class="qcalc-field"><label><span>折现率 WACC (%)</span></label><input type="number" step="0.25" data-qcalc-field="discountRate" value="${esc(k.discountRate)}"></div>
                <div class="qcalc-field"><label><span>再投资率 (%)</span><small>用于 MIRR</small></label><input type="number" step="0.25" data-qcalc-field="reinvestRate" value="${esc(k.reinvestRate)}"></div>
              </div>`
        }`;
    }

    if (tab === "comps") {
      const m = st.comps;
      const isCb = m.mode === "cb";
      return `
        <div class="qcalc-mode-seg" role="tablist" aria-label="可比倍数与可转债模式">
          <button type="button" class="qcalc-mode-btn ${!isCb ? "is-active" : ""}" data-qcalc-mode="ev">EV &amp; Comps 倍数</button>
          <button type="button" class="qcalc-mode-btn ${isCb ? "is-active" : ""}" data-qcalc-mode="cb">可转债债底与平价</button>
        </div>
        ${
          isCb
            ? `<div class="qcalc-fields">
                <div class="qcalc-field"><label><span>转债面值 Face</span></label><input type="number" step="100" min="1" data-qcalc-field="faceValue" value="${esc(m.faceValue)}"></div>
                <div class="qcalc-field"><label><span>票面利率 (%)</span></label><input type="number" step="0.1" min="0" data-qcalc-field="couponRate" value="${esc(m.couponRate)}"></div>
                <div class="qcalc-field"><label><span>剩余期限 (年)</span></label><input type="number" step="0.5" min="0.25" data-qcalc-field="maturity" value="${esc(m.maturity)}"></div>
                <div class="qcalc-field"><label><span>信用折现率 (%)</span></label><input type="number" step="0.25" data-qcalc-field="creditDiscountRate" value="${esc(m.creditDiscountRate)}"></div>
                <div class="qcalc-field"><label><span>转股价 Conv. Price</span></label><input type="number" step="0.5" min="0.01" data-qcalc-field="conversionPrice" value="${esc(m.conversionPrice)}"></div>
                <div class="qcalc-field"><label><span>标的现价 Spot</span></label><input type="number" step="0.5" min="0.01" data-qcalc-field="spotPrice" value="${esc(m.spotPrice)}"></div>
              </div>`
            : `<div class="qcalc-fields">
                <div class="qcalc-field"><label><span>可比市值 MktCap</span></label><input type="number" step="5" min="0" data-qcalc-field="marketCap" value="${esc(m.marketCap)}"></div>
                <div class="qcalc-field"><label><span>总债务 Total Debt</span></label><input type="number" step="5" min="0" data-qcalc-field="totalDebt" value="${esc(m.totalDebt)}"></div>
                <div class="qcalc-field"><label><span>现金 Cash</span></label><input type="number" step="5" min="0" data-qcalc-field="cash" value="${esc(m.cash)}"></div>
                <div class="qcalc-field"><label><span>可比 EBITDA</span></label><input type="number" step="1" min="0.01" data-qcalc-field="ebitda" value="${esc(m.ebitda)}"></div>
                <div class="qcalc-field is-wide"><label><span>目标公司 EBITDA</span><small>用于推导隐含 EV</small></label><input type="number" step="1" min="0.01" data-qcalc-field="targetEbitda" value="${esc(m.targetEbitda)}"></div>
              </div>`
        }`;
    }

    const o = st.option;
    const isIv = o.solveMode === "iv";
    return `
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <div class="qcalc-mode-seg" role="tablist" aria-label="期权类型">
          <button type="button" class="qcalc-mode-btn ${o.type !== "put" ? "is-active" : ""}" data-qcalc-opt-type="call">看涨 Call</button>
          <button type="button" class="qcalc-mode-btn ${o.type === "put" ? "is-active" : ""}" data-qcalc-opt-type="put">看跌 Put</button>
        </div>
        <div class="qcalc-mode-seg" role="tablist" aria-label="期权求解模式">
          <button type="button" class="qcalc-mode-btn ${!isIv ? "is-active" : ""}" data-qcalc-mode="price">BS 定价</button>
          <button type="button" class="qcalc-mode-btn ${isIv ? "is-active" : ""}" data-qcalc-mode="iv">反推 IV</button>
        </div>
      </div>
      <div class="qcalc-fields">
        <div class="qcalc-field"><label><span>标的现价 S</span></label><input type="number" step="1" min="0.01" data-qcalc-field="spot" value="${esc(o.spot)}"></div>
        <div class="qcalc-field"><label><span>行权价 K</span></label><input type="number" step="1" min="0.01" data-qcalc-field="strike" value="${esc(o.strike)}"></div>
        <div class="qcalc-field"><label><span>剩余期限 T (年)</span></label><input type="number" step="0.05" min="0.01" data-qcalc-field="years" value="${esc(o.years)}"></div>
        <div class="qcalc-field"><label><span>${isIv ? "期权市场价" : "波动率 σ (%)"}</span></label>
          <input type="number" step="${isIv ? "0.1" : "1"}" min="0.01" data-qcalc-field="${isIv ? "marketPrice" : "vol"}" value="${esc(isIv ? o.marketPrice : o.vol)}">
        </div>
        <div class="qcalc-field"><label><span>无风险利率 r (%)</span></label><input type="number" step="0.1" data-qcalc-field="rate" value="${esc(o.rate)}"></div>
        <div class="qcalc-field"><label><span>股息率 q (%)</span></label><input type="number" step="0.1" min="0" data-qcalc-field="divYield" value="${esc(o.divYield)}"></div>
      </div>`;
  }

  function renderQuickCalcResult(res) {
    if (!res) return `<div class="qcalc-kpis"><div class="qcalc-kpi is-primary"><small>核算中</small><strong>…</strong></div></div>`;
    if (!res.ok) return `<div class="qcalc-err">${esc(res.error || "请输入有效参数。")}</div>`;
    return `<div class="qcalc-kpis">${(res.metrics || [])
      .map(
        (m) => `<div class="qcalc-kpi ${m.primary ? "is-primary" : ""} ${m.tone ? "is-" + esc(m.tone) : ""}">
          <small>${esc(m.label)}</small>
          <strong>${esc(m.value)}</strong>
          ${m.sub ? `<span>${esc(m.sub)}</span>` : ""}
        </div>`
      )
      .join("")}</div>`;
  }

  function renderQuickCalc(tab = "dcf", state = null) {
    const st = cloneCalcState(state);
    const activeTab = CALC_TABS.some((t) => t.id === tab) ? tab : st.tab;
    st.tab = activeTab;
    const miniArt = globalThis.FinArt?.miniCalcScene ? globalThis.FinArt.miniCalcScene() : "";
    return `<div class="qcalc-root" data-qcalc-root data-qcalc-tab="${esc(activeTab)}">
      <div class="qcalc-head">
        <div class="qcalc-tabs" role="tablist" aria-label="金融微计算台模块">
          ${CALC_TABS.map(
            (t) =>
              `<button type="button" role="tab" aria-selected="${t.id === activeTab}" class="qcalc-tab ${t.id === activeTab ? "is-active" : ""}" data-qcalc-tab-btn="${esc(t.id)}">${esc(t.label)}</button>`
          ).join("")}
        </div>
        <div class="qcalc-art">${miniArt}<span>本地零延迟精确核算</span></div>
      </div>
      <div class="qcalc-grid">
        <div class="qcalc-form" data-qcalc-form>${renderCalcFields(activeTab, st)}</div>
        <div class="qcalc-out">
          <div data-qcalc-result>${renderQuickCalcResult(null)}</div>
          <div class="qcalc-foot">
            <span class="qcalc-engine-note">FinDeskTools.finance</span>
            <button type="button" class="qcalc-send" data-qcalc-send>带入对话深度分析 ${icon("diagonal", 13)}</button>
          </div>
        </div>
      </div>
    </div>`;
  }

  const calcBindings = new WeakMap();

  function bindQuickCalc(root, { onSendToChat, notify, onTabChange, state } = {}) {
    if (!root || typeof document === "undefined") return null;
    const host = root.matches?.("[data-qcalc-root]") ? root : root.querySelector("[data-qcalc-root]");
    if (!host) return null;

    const prev = calcBindings.get(host);
    if (prev?.cleanup) prev.cleanup();

    const st = cloneCalcState(state || { tab: host.dataset.qcalcTab || "dcf" });
    let lastResult = null;
    let seq = 0;

    async function recalc() {
      const mySeq = ++seq;
      const res = await computeQuickCalc(st.tab, st[st.tab]);
      if (mySeq !== seq) return;
      lastResult = res;
      const out = host.querySelector("[data-qcalc-result]");
      if (out) out.innerHTML = renderQuickCalcResult(res);
      const sendBtn = host.querySelector("[data-qcalc-send]");
      if (sendBtn) sendBtn.disabled = !res?.ok;
    }

    function syncFormDom() {
      host.dataset.qcalcTab = st.tab;
      host.querySelectorAll("[data-qcalc-tab-btn]").forEach((btn) => {
        const on = btn.dataset.qcalcTabBtn === st.tab;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-selected", String(on));
      });
      const form = host.querySelector("[data-qcalc-form]");
      if (form) form.innerHTML = renderCalcFields(st.tab, st);
      void recalc();
    }

    const onInput = (e) => {
      const el = e.target.closest("[data-qcalc-field]");
      if (!el) return;
      const key = el.dataset.qcalcField;
      const bucket = st[st.tab];
      if (!bucket) return;
      if (el.type === "checkbox") {
        bucket[key] = el.checked;
        if (st.tab === "dcf" && key === "useCapmWacc") {
          const waccEl = host.querySelector('[data-qcalc-field="wacc"]');
          if (waccEl) waccEl.disabled = el.checked;
          const det = el.closest("details");
          if (det) det.open = el.checked;
        }
      } else if (el.type === "number" || el.tagName === "SELECT") {
        bucket[key] = el.value === "" ? "" : Number(el.value);
      } else {
        bucket[key] = el.value;
      }
      void recalc();
    };

    const onClick = (e) => {
      if (e.target.matches?.('[data-qcalc-field="useCapmWacc"]')) {
        e.stopPropagation();
        return;
      }
      const tabBtn = e.target.closest("[data-qcalc-tab-btn]");
      if (tabBtn) {
        const next = tabBtn.dataset.qcalcTabBtn;
        if (next && next !== st.tab) {
          st.tab = next;
          syncFormDom();
          onTabChange?.(next, st);
        }
        return;
      }
      const modeBtn = e.target.closest("[data-qcalc-mode]");
      if (modeBtn) {
        const mode = modeBtn.dataset.qcalcMode;
        if (st.tab === "cagr") st.cagr.mode = mode;
        else if (st.tab === "bond") st.bond.solveMode = mode;
        else if (st.tab === "option") st.option.solveMode = mode;
        else if (st.tab === "capbud") st.capbud.mode = mode;
        else if (st.tab === "comps") st.comps.mode = mode;
        syncFormDom();
        return;
      }
      const optTypeBtn = e.target.closest("[data-qcalc-opt-type]");
      if (optTypeBtn) {
        st.option.type = optTypeBtn.dataset.qcalcOptType === "put" ? "put" : "call";
        syncFormDom();
        return;
      }
      const sendBtn = e.target.closest("[data-qcalc-send]");
      if (sendBtn) {
        if (!lastResult?.ok) {
          notify?.(lastResult?.error || "请先完成有效核算。");
          return;
        }
        onSendToChat?.(lastResult.promptText, lastResult);
      }
    };

    host.addEventListener("input", onInput);
    host.addEventListener("change", onInput);
    host.addEventListener("click", onClick);

    const api = {
      getState: () => cloneCalcState(st),
      getLastResult: () => lastResult,
      recalc,
      cleanup: () => {
        host.removeEventListener("input", onInput);
        host.removeEventListener("change", onInput);
        host.removeEventListener("click", onClick);
      },
    };
    calcBindings.set(host, api);
    void recalc();
    return api;
  }

  /* ==========================================================================
   * 3. Sparkline Generator & Interactive Global Market Terminal (#market)
   * ========================================================================== */
  let sparkUid = 0;

  function sparklineSvg(values, { width = 88, height = 28, up = null, area = true, points = 24, strokeWidth = 1.65, className = "mterm-spark" } = {}) {
    const w = Math.max(24, Number(width) || 88);
    const h = Math.max(14, Number(height) || 28);
    const raw = Array.isArray(values) ? values.map(Number).filter(Number.isFinite) : [];
    const nums = raw.length > points ? raw.slice(-points) : raw;
    if (nums.length < 2) {
      const mid = (h / 2).toFixed(1);
      return `<svg class="${esc(className)}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" fill="none"><line x1="2" y1="${mid}" x2="${w - 2}" y2="${mid}" stroke="var(--desk-line, rgba(27,67,50,.22))" stroke-width="1.2" stroke-dasharray="2 3"/></svg>`;
    }
    const isUp = up === null || up === undefined ? nums[nums.length - 1] >= nums[0] : Boolean(up);
    const col = isUp ? "var(--chart-pos, #1B6044)" : "var(--chart-neg, #C85A32)";
    const lo = Math.min(...nums);
    const hi = Math.max(...nums);
    const span = hi - lo || Math.max(Math.abs(hi) * 0.01, 1);
    const padX = 2.5;
    const padY = 3.5;
    const coords = nums.map((v, i) => {
      const x = padX + (i / (nums.length - 1)) * (w - padX * 2);
      const y = h - padY - ((v - lo) / span) * (h - padY * 2);
      return [x, y];
    });
    const lineD = coords.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
    const last = coords[coords.length - 1];
    const gid = `fsp${(++sparkUid).toString(36)}`;
    const areaPath = area
      ? `<defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="${col}" stop-opacity=".22"/><stop offset="100%" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="${lineD} L${last[0].toFixed(1)} ${(h - 1).toFixed(1)} L${coords[0][0].toFixed(1)} ${(h - 1).toFixed(1)} Z" fill="url(#${gid})"/>`
      : "";
    return `<svg class="${esc(className)}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" fill="none">${areaPath}<path d="${lineD}" stroke="${col}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="2" fill="${col}"/></svg>`;
  }

  const MTERM_FILTERS = Object.freeze([
    ["core", "概览"],
    ["cn", "沪港深"],
    ["global", "全球指数"],
    ["comm", "商品与汇率"],
    ["crypto", "数字资产"],
  ]);

  const MTERM_RANGES = Object.freeze([
    [1, "1M"],
    [3, "3M"],
    [6, "6M"],
    [12, "1Y"],
    [36, "3Y"],
  ]);

  const QUICK_GLOBAL_LIST = Object.freeze([
    { id: "hk00700", ticker: "00700", code: "00700.HK", name: "腾讯控股", cat: "hk", prefix: "HK$", digits: 2, em: "116.00700" },
    { id: "hk09988", ticker: "09988", code: "09988.HK", name: "阿里巴巴-W", cat: "hk", prefix: "HK$", digits: 2, em: "116.09988" },
    { id: "hk03690", ticker: "03690", code: "03690.HK", name: "美团-W", cat: "hk", prefix: "HK$", digits: 2, em: "116.03690" },
    { id: "hk01810", ticker: "01810", code: "01810.HK", name: "小米集团-W", cat: "hk", prefix: "HK$", digits: 2, em: "116.01810" },
    { id: "usNVDA", ticker: "NVDA", code: "NVDA.US", name: "英伟达", cat: "us", prefix: "$", digits: 2, em: "105.NVDA", yahoo: "NVDA" },
    { id: "usAAPL", ticker: "AAPL", code: "AAPL.US", name: "苹果", cat: "us", prefix: "$", digits: 2, em: "105.AAPL", yahoo: "AAPL" },
    { id: "usMSFT", ticker: "MSFT", code: "MSFT.US", name: "微软", cat: "us", prefix: "$", digits: 2, em: "105.MSFT", yahoo: "MSFT" },
    { id: "usTSLA", ticker: "TSLA", code: "TSLA.US", name: "特斯拉", cat: "us", prefix: "$", digits: 2, em: "105.TSLA", yahoo: "TSLA" },
    { id: "usGOOGL", ticker: "GOOGL", code: "GOOGL.US", name: "谷歌-A", cat: "us", prefix: "$", digits: 2, em: "105.GOOGL", yahoo: "GOOGL" },
    { id: "usAMZN", ticker: "AMZN", code: "AMZN.US", name: "亚马逊", cat: "us", prefix: "$", digits: 2, em: "105.AMZN", yahoo: "AMZN" },
    { id: "usMETA", ticker: "META", code: "META.US", name: "Meta", cat: "us", prefix: "$", digits: 2, em: "105.META", yahoo: "META" },
    { id: "usTSM", ticker: "TSM", code: "TSM.US", name: "台积电", cat: "us", prefix: "$", digits: 2, em: "106.TSM", yahoo: "TSM" },
    { id: "usPDD", ticker: "PDD", code: "PDD.US", name: "拼多多", cat: "us", prefix: "$", digits: 2, em: "105.PDD", yahoo: "PDD" },
  ]);

  function getQuoteFromStore(quotes, id) {
    if (!quotes || !id) return null;
    if (quotes instanceof Map) return quotes.get(id) || null;
    return quotes[id] || null;
  }

  function catLabel(cat) {
    return (
      {
        stock: "A股",
        etf: "ETF",
        hk: "港股",
        us: "美股",
        cn: "沪港深",
        global: "全球指数",
        comm: "商品/汇率",
        crypto: "数字资产",
      }[cat] || ""
    );
  }

  function formatAssetPrice(asset, price) {
    if (!finite(price)) return "—";
    const digits = Number.isInteger(asset?.digits) ? asset.digits : 2;
    return `${asset?.prefix || ""}${fmtNum(price, digits)}`;
  }

  function formatMarketClock(q) {
    if (!q) return "等待行情";
    const status = globalThis.FinMarket?.status ? globalThis.FinMarket.status(q) : q.live ? "实时" : "";
    const datePart = q.quoteDate || "";
    const src = q.quoteSource || q.source || "";
    return [status, datePart, src].filter(Boolean).join(" · ");
  }

  function renderInspectorSvg(quote, asset) {
    const vals = Array.isArray(quote?.values) ? quote.values.map(Number) : [];
    const dates = Array.isArray(quote?.dates) ? quote.dates : [];
    const pts = [];
    for (let i = 0; i < vals.length; i++) {
      if (Number.isFinite(vals[i])) pts.push({ date: dates[i] || `#${i + 1}`, value: vals[i] });
    }
    if (pts.length < 2) {
      return `<div style="height:186px;display:grid;place-items:center;color:var(--ink-3);font-size:12.5px">暂无该区间日线序列，请切换时间维度或点击刷新。</div>`;
    }
    const w = 720,
      h = 204,
      left = 64,
      right = 18,
      top = 18,
      bottom = 26;
    const rawVals = pts.map((p) => p.value);
    let lo = Math.min(...rawVals),
      hi = Math.max(...rawVals);
    const pad = (hi - lo) * 0.1 || Math.max(Math.abs(hi) * 0.02, 0.5);
    lo -= pad;
    hi += pad;
    const digits = Number.isInteger(asset?.digits) ? asset.digits : hi < 10 ? 3 : 2;
    const fx = (i) => left + (i / (pts.length - 1)) * (w - left - right);
    const fy = (v) => top + ((hi - v) / (hi - lo)) * (h - top - bottom);
    const isUp = pts[pts.length - 1].value >= pts[0].value;
    const col = isUp ? "var(--chart-pos, #1B6044)" : "var(--chart-neg, #C85A32)";
    const gid = `mins${(++sparkUid).toString(36)}`;

    let grid = "";
    for (let k = 0; k <= 3; k++) {
      const v = lo + ((hi - lo) * k) / 3;
      const yy = fy(v).toFixed(1);
      grid += `<line x1="${left}" x2="${w - right}" y1="${yy}" y2="${yy}" class="svg-grid" stroke="var(--desk-line, rgba(27,67,50,.12))" stroke-dasharray="2 3"/>`;
      grid += `<text x="${left - 8}" y="${(Number(yy) + 3.5).toFixed(1)}" text-anchor="end" class="svg-axis" fill="var(--ink-3, #7D847E)" font-size="10.5" font-family="var(--font-mono)">${esc(fmtNum(v, digits))}</text>`;
    }
    const baseY = fy(pts[0].value).toFixed(1);
    grid += `<line x1="${left}" x2="${w - right}" y1="${baseY}" y2="${baseY}" stroke="var(--brass, #B68232)" stroke-dasharray="4 3" stroke-width="1" opacity=".55"/>`;

    const tickIdx = [...new Set([0, Math.floor((pts.length - 1) / 3), Math.floor(((pts.length - 1) * 2) / 3), pts.length - 1])];
    tickIdx.forEach((idx, j) => {
      const anchor = j === 0 ? "start" : j === tickIdx.length - 1 ? "end" : "middle";
      grid += `<text x="${fx(idx).toFixed(1)}" y="${h - 7}" text-anchor="${anchor}" class="svg-axis" fill="var(--ink-3, #7D847E)" font-size="10.5" font-family="var(--font-mono)">${esc(pts[idx].date)}</text>`;
    });

    const lineD = pts.map((p, i) => `${i ? "L" : "M"}${fx(i).toFixed(1)} ${fy(p.value).toFixed(1)}`).join(" ");
    const areaD = `${lineD} L${fx(pts.length - 1).toFixed(1)} ${h - bottom} L${fx(0).toFixed(1)} ${h - bottom} Z`;
    const lastX = fx(pts.length - 1).toFixed(1);
    const lastY = fy(pts[pts.length - 1].value).toFixed(1);

    return `<svg class="mterm-chart-svg" data-mterm-svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(asset?.name || "")} 价格走势">
      <defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="${col}" stop-opacity=".2"/><stop offset="100%" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>
      ${grid}
      <path d="${areaD}" fill="url(#${gid})"/>
      <path d="${lineD}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${lastX}" cy="${lastY}" r="3.4" fill="${col}" stroke="var(--desk-field, #FFFDF8)" stroke-width="1.5"/>
      <line data-ch-line x1="0" x2="0" y1="${top}" y2="${h - bottom}" stroke="var(--desk-dim, #525953)" stroke-width="1" stroke-dasharray="3 3" opacity="0"/>
      <circle data-ch-dot cx="0" cy="0" r="4" fill="${col}" stroke="var(--desk-field, #FFFDF8)" stroke-width="1.6" opacity="0"/>
    </svg><div class="mterm-crosshair-tip" data-ch-tip></div>`;
  }

  function renderInspectorContent(asset, quote, range, loading = false) {
    if (!asset) return "";
    const chg = quote?.dayChangePct;
    const chgCls = chg > 0 ? "rise" : chg < 0 ? "fall" : "";
    const vals = Array.isArray(quote?.values) ? quote.values.map(Number).filter(Number.isFinite) : [];
    const periodHigh = vals.length ? Math.max(...vals) : null;
    const periodLow = vals.length ? Math.min(...vals) : null;
    const periodRet = quote?.periodChangePct != null ? quote.periodChangePct * 100 : vals.length >= 2 ? (vals[vals.length - 1] / vals[0] - 1) * 100 : null;
    const amp = periodHigh != null && periodLow != null && periodLow > 0 ? ((periodHigh - periodLow) / periodLow) * 100 : null;
    const f = quote?.fundamentals || null;

    const stats = [
      { label: `区间涨跌 (${MTERM_RANGES.find((r) => r[0] === range)?.[1] || range + "M"})`, value: periodRet != null ? fmtPct(periodRet, 2, true) : "—", cls: periodRet > 0 ? "rise" : periodRet < 0 ? "fall" : "" },
      { label: "区间最高", value: formatAssetPrice(asset, periodHigh) },
      { label: "区间最低", value: formatAssetPrice(asset, periodLow) },
      { label: "区间振幅", value: amp != null ? fmtPct(amp, 2) : "—" },
    ];
    if (f?.peTtm != null) stats.push({ label: "PE-TTM", value: `${fmtNum(f.peTtm, 2)}x` });
    if (f?.pb != null) stats.push({ label: "市净率 PB", value: `${fmtNum(f.pb, 2)}x` });
    if (f?.totalMarketCapYi != null) stats.push({ label: "总市值", value: `${fmtNum(f.totalMarketCapYi, 1)} 亿` });
    else if (f?.totalMarketCapBillionUSD != null) stats.push({ label: "总市值", value: `$${fmtNum(f.totalMarketCapBillionUSD, 1)}B` });
    if (f?.turnoverRatePct != null) stats.push({ label: "换手率", value: fmtPct(f.turnoverRatePct, 2) });
    if (f?.latestSnapshot?.roePct != null) stats.push({ label: "最新 ROE", value: fmtPct(f.latestSnapshot.roePct, 2) });

    return `
      <div class="mterm-ins-head">
        <div class="mterm-ins-title">
          <div class="mterm-ins-name">
            <h2>${esc(quote?.name || asset.name || asset.code)}</h2>
            <span class="mterm-ins-code">${esc(asset.code || asset.id)}${catLabel(asset.cat) ? ` · ${esc(catLabel(asset.cat))}` : ""}</span>
          </div>
          <div class="mterm-ins-price-row">
            <span class="mterm-ins-price">${esc(formatAssetPrice(asset, quote?.price))}</span>
            <span class="mterm-ins-chg ${chgCls}">${chg != null ? fmtPct(chg * 100, 2, true) : "—"}</span>
            <span class="mterm-ins-meta">${esc(loading ? "正在加载区间行情…" : formatMarketClock(quote))}</span>
          </div>
        </div>
        <div class="mterm-ins-actions">
          <div class="mterm-ranges" role="group" aria-label="行情时间区间">
            ${MTERM_RANGES.map(
              ([m, lb]) =>
                `<button type="button" class="mterm-range-btn" data-mterm-range="${m}" aria-pressed="${m === range}">${lb}</button>`
            ).join("")}
          </div>
          <button type="button" class="mterm-analyze-btn" data-mterm-analyze>发起机构研报 ${icon("diagonal", 13)}</button>
          <button type="button" class="mterm-close-btn" data-mterm-close aria-label="收起详情">${icon("close", 14)}</button>
        </div>
      </div>
      <div class="mterm-chart-wrap" data-mterm-chart-wrap>
        ${loading && !vals.length ? '<div style="height:186px;display:grid;place-items:center;color:var(--ink-3);font-size:12.5px">正在拉取历史行情与估值数据…</div>' : renderInspectorSvg(quote, asset)}
      </div>
      <div class="mterm-stats">
        ${stats
          .map(
            (s) => `<div class="mterm-stat"><small>${esc(s.label)}</small><strong class="${s.cls || ""}">${esc(s.value)}</strong></div>`
          )
          .join("")}
      </div>`;
  }

  function renderMarketCard(asset, quote, isSelected = false) {
    const chg = quote?.dayChangePct;
    const chgCls = chg > 0 ? "rise" : chg < 0 ? "fall" : "";
    const sparkVals = Array.isArray(quote?.values) && quote.values.length >= 2 ? quote.values.slice(-24) : quote?.spark || [];
    const up = chg != null ? chg >= 0 : null;
    return `<button type="button" class="mterm-card ${isSelected ? "is-selected" : ""}" data-mterm-card="${esc(asset.id)}" title="${esc(formatMarketClock(quote))}">
      <div class="mterm-card-top">
        <b>${esc(asset.name || asset.short || asset.code)}</b>
        <code>${esc(asset.code || asset.id)}</code>
      </div>
      <div class="mterm-card-mid">
        <div class="mterm-card-val">
          <strong>${esc(formatAssetPrice(asset, quote?.price))}</strong>
          <span class="${chgCls}">${chg != null ? fmtPct(chg * 100, 2, true) : "—"}</span>
        </div>
        ${sparklineSvg(sparkVals, { width: 92, height: 30, up, area: true })}
      </div>
      <div class="mterm-card-foot">
        <span>${esc(quote ? (globalThis.FinMarket?.status?.(quote) || "日线") : "等待报价")}</span>
        <span>${esc(quote?.quoteDate || "")}</span>
      </div>
    </button>`;
  }

  function resolveAssetsForFilter(filter = "core", explicitAssets = null) {
    if (Array.isArray(explicitAssets)) return explicitAssets;
    const home = globalThis.FinMarket?.homeAssets || globalThis.FinMarket?.assets || [];
    return home.filter((a) => (filter === "core" ? a.core : a.cat === filter));
  }

  function renderMarketTerminal(state = {}) {
    const filter = state.filter || "core";
    const range = MTERM_RANGES.some((r) => r[0] === Number(state.range)) ? Number(state.range) : 3;
    const assets = resolveAssetsForFilter(filter, state.assets);
    const selectedAsset =
      state.selected && typeof state.selected === "object"
        ? state.selected
        : state.selected
          ? assets.find((a) => a.id === state.selected) || globalThis.FinMarket?.resolve?.(state.selected) || null
          : null;
    const selectedQuote = selectedAsset ? state.selectedQuote || getQuoteFromStore(state.quotes, selectedAsset.id) : null;

    return `<div class="mterm-root" data-mterm-root data-mterm-filter="${esc(filter)}" data-mterm-range="${range}">
      <div class="mterm-toolbar">
        <div class="mterm-search-wrap">
          <div class="mterm-search-box">
            ${icon("search", 15)}
            <input type="search" class="mterm-search-input" data-mterm-search value="${esc(state.query || "")}" placeholder="搜索全球标的（宁德时代、00700.HK、NVDA、黄金）…" aria-label="搜索全球股票与指数" autocomplete="off">
            <button type="button" class="mterm-search-clear" data-mterm-clear aria-label="清空搜索" ${state.query ? "" : "hidden"}>${icon("close", 13)}</button>
          </div>
          <div class="mterm-suggest" data-mterm-suggest hidden role="listbox" aria-label="标的搜索建议"></div>
        </div>
        <nav class="mterm-tabs" aria-label="资产类别">
          ${MTERM_FILTERS.map(
            ([k, label]) =>
              `<button type="button" class="mterm-tab" data-mterm-filter-btn="${esc(k)}" aria-pressed="${k === filter}">${esc(label)}</button>`
          ).join("")}
        </nav>
      </div>
      <section class="mterm-inspector" data-mterm-inspector ${selectedAsset ? "" : "hidden"} aria-label="标的交互走势与估值">
        ${selectedAsset ? renderInspectorContent(selectedAsset, selectedQuote, range, false) : ""}
      </section>
      <div class="mterm-grid" data-mterm-grid>
        ${assets.map((a) => renderMarketCard(a, getQuoteFromStore(state.quotes, a.id), selectedAsset?.id === a.id)).join("")}
      </div>
    </div>`;
  }

  function bindInspectorCrosshair(insEl, quote, asset) {
    const wrap = insEl?.querySelector("[data-mterm-chart-wrap]");
    const svg = wrap?.querySelector("[data-mterm-svg]");
    const chLine = svg?.querySelector("[data-ch-line]");
    const chDot = svg?.querySelector("[data-ch-dot]");
    const tip = wrap?.querySelector("[data-ch-tip]");
    if (!wrap || !svg || !chLine || !chDot || !tip) return;
    const vals = Array.isArray(quote?.values) ? quote.values.map(Number) : [];
    const dates = Array.isArray(quote?.dates) ? quote.dates : [];
    const pts = [];
    for (let i = 0; i < vals.length; i++) {
      if (Number.isFinite(vals[i])) pts.push({ date: dates[i] || `#${i + 1}`, value: vals[i] });
    }
    if (pts.length < 2) return;
    const w = 720,
      h = 204,
      left = 64,
      right = 18,
      top = 18,
      bottom = 26;
    const rawVals = pts.map((p) => p.value);
    let lo = Math.min(...rawVals),
      hi = Math.max(...rawVals);
    const pad = (hi - lo) * 0.1 || Math.max(Math.abs(hi) * 0.02, 0.5);
    lo -= pad;
    hi += pad;
    const fx = (i) => left + (i / (pts.length - 1)) * (w - left - right);
    const fy = (v) => top + ((hi - v) / (hi - lo)) * (h - top - bottom);

    wrap.onpointermove = (e) => {
      const rect = svg.getBoundingClientRect();
      if (!rect.width) return;
      const svgX = ((e.clientX - rect.left) / rect.width) * w;
      const t = Math.max(0, Math.min(1, (svgX - left) / (w - left - right)));
      const idx = Math.round(t * (pts.length - 1));
      const pt = pts[idx];
      const cx = fx(idx);
      const cy = fy(pt.value);
      chLine.setAttribute("x1", cx.toFixed(1));
      chLine.setAttribute("x2", cx.toFixed(1));
      chLine.setAttribute("opacity", "0.7");
      chDot.setAttribute("cx", cx.toFixed(1));
      chDot.setAttribute("cy", cy.toFixed(1));
      chDot.setAttribute("opacity", "1");
      const retFromStart = pts[0].value > 0 ? ((pt.value / pts[0].value) - 1) * 100 : null;
      tip.textContent = `${pt.date} · ${formatAssetPrice(asset, pt.value)}${retFromStart != null ? ` (${fmtPct(retFromStart, 2, true)})` : ""}`;
      tip.classList.add("is-show");
    };
    wrap.onpointerleave = () => {
      chLine.setAttribute("opacity", "0");
      chDot.setAttribute("opacity", "0");
      tip.classList.remove("is-show");
    };
  }

  function localSearchAssets(query, limit = 8) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return [];
    const seen = new Set();
    const out = [];
    const add = (a) => {
      if (!a || !a.id || seen.has(a.id)) return;
      seen.add(a.id);
      out.push(a);
    };
    for (const a of globalThis.FinMarket?.assets || []) {
      if ([a.name, a.short, a.code, a.id].some((x) => String(x || "").toLowerCase().includes(q))) add(a);
    }
    for (const a of QUICK_GLOBAL_LIST) {
      if ([a.name, a.ticker, a.code, a.id].some((x) => String(x || "").toLowerCase().includes(q))) add(a);
    }
    if (globalThis.FinStocks?.search) {
      const hit = globalThis.FinStocks.search(q, "", Math.max(limit, 8));
      for (const s of hit?.items || []) add(s);
    }
    return out.slice(0, limit);
  }

  const mtermBindings = new WeakMap();

  function bindMarketTerminal(root, { onAnalyzeSymbol, notify, quotes, onFilterChange, selected = null } = {}) {
    if (!root || typeof document === "undefined") return null;
    const host = root.matches?.("[data-mterm-root]") ? root : root.querySelector("[data-mterm-root]");
    if (!host) return null;

    const prev = mtermBindings.get(host);
    if (prev?.cleanup) prev.cleanup();

    let curFilter = host.dataset.mtermFilter || "core";
    let curRange = Number(host.dataset.mtermRange) || 3;
    let selectedAsset =
      selected && typeof selected === "object"
        ? selected
        : selected
          ? resolveAssetsForFilter(curFilter).find((a) => a.id === selected) || globalThis.FinMarket?.resolve?.(selected) || null
          : null;
    let selectedQuote = selectedAsset ? getQuoteFromStore(quotes, selectedAsset.id) : null;
    let loadSeq = 0;
    let searchTimer = null;
    let searchSeq = 0;
    let suggestions = [];
    let activeSugIdx = -1;

    const insEl = host.querySelector("[data-mterm-inspector]");
    const gridEl = host.querySelector("[data-mterm-grid]");
    const searchInput = host.querySelector("[data-mterm-search]");
    const clearBtn = host.querySelector("[data-mterm-clear]");
    const suggestEl = host.querySelector("[data-mterm-suggest]");

    function renderGrid(nextQuotes = quotes) {
      if (!gridEl) return;
      const assets = resolveAssetsForFilter(curFilter);
      gridEl.innerHTML = assets
        .map((a) => renderMarketCard(a, getQuoteFromStore(nextQuotes, a.id), selectedAsset?.id === a.id))
        .join("");
    }

    function hideSuggest() {
      if (!suggestEl) return;
      suggestEl.hidden = true;
      suggestions = [];
      activeSugIdx = -1;
    }

    function renderSuggest() {
      if (!suggestEl) return;
      if (!suggestions.length) {
        suggestEl.hidden = true;
        return;
      }
      suggestEl.innerHTML = suggestions
        .map(
          (item, idx) => `<button type="button" role="option" class="mterm-sug-item ${idx === activeSugIdx ? "is-active" : ""}" data-mterm-sug="${idx}">
            <span class="mterm-sug-left"><strong>${esc(item.name || item.code)}</strong><code>${esc(item.code || item.ticker || item.id)}</code></span>
            <span class="mterm-sug-cat">${esc(catLabel(item.cat))}</span>
          </button>`
        )
        .join("");
      suggestEl.hidden = false;
    }

    async function inspectAsset(asset, range = curRange) {
      if (!asset || !insEl) return;
      selectedAsset = asset;
      curRange = range;
      host.dataset.mtermRange = String(range);
      const cached = getQuoteFromStore(quotes, asset.id);
      selectedQuote = cached;
      insEl.hidden = false;
      insEl.innerHTML = renderInspectorContent(asset, cached, range, true);
      if (cached?.values?.length >= 2) bindInspectorCrosshair(insEl, cached, asset);
      renderGrid();

      const mySeq = ++loadSeq;
      if (globalThis.FinMarket?.get) {
        try {
          const fresh = await globalThis.FinMarket.get(asset, range, false, false);
          if (mySeq !== loadSeq) return;
          if (fresh) {
            selectedQuote = fresh;
            if (quotes instanceof Map && fresh.id) quotes.set(fresh.id, fresh);
            insEl.innerHTML = renderInspectorContent(asset, fresh, range, false);
            bindInspectorCrosshair(insEl, fresh, asset);
            renderGrid();
          } else {
            insEl.innerHTML = renderInspectorContent(asset, cached, range, false);
            if (cached?.values?.length >= 2) bindInspectorCrosshair(insEl, cached, asset);
          }
        } catch (err) {
          if (mySeq !== loadSeq) return;
          insEl.innerHTML = renderInspectorContent(asset, cached, range, false);
          notify?.(err?.message || "行情加载失败，请稍后重试。");
        }
      }
    }

    async function runSearch(q) {
      const trimmed = String(q || "").trim();
      if (!trimmed) {
        hideSuggest();
        return;
      }
      const mySeq = ++searchSeq;
      const localHits = localSearchAssets(trimmed, 8);
      suggestions = localHits;
      activeSugIdx = localHits.length ? 0 : -1;
      renderSuggest();

      if (globalThis.FinMarket?.searchSecurities) {
        try {
          const remote = await globalThis.FinMarket.searchSecurities(trimmed, 8);
          if (mySeq !== searchSeq) return;
          if (Array.isArray(remote) && remote.length) {
            const seen = new Set();
            const merged = [];
            for (const item of [...remote, ...localHits]) {
              if (!item?.id || seen.has(item.id)) continue;
              seen.add(item.id);
              merged.push(item);
            }
            suggestions = merged.slice(0, 8);
            activeSugIdx = suggestions.length ? 0 : -1;
            renderSuggest();
          }
        } catch {}
      }
    }

    const onSearchInput = () => {
      const val = searchInput?.value || "";
      if (clearBtn) clearBtn.hidden = !val;
      clearTimeout(searchTimer);
      if (!val.trim()) {
        hideSuggest();
        return;
      }
      searchTimer = setTimeout(() => void runSearch(val), 180);
    };

    const onSearchKeydown = async (e) => {
      if (e.key === "ArrowDown" && !suggestEl?.hidden && suggestions.length) {
        e.preventDefault();
        activeSugIdx = (activeSugIdx + 1) % suggestions.length;
        renderSuggest();
        return;
      }
      if (e.key === "ArrowUp" && !suggestEl?.hidden && suggestions.length) {
        e.preventDefault();
        activeSugIdx = (activeSugIdx - 1 + suggestions.length) % suggestions.length;
        renderSuggest();
        return;
      }
      if (e.key === "Escape") {
        hideSuggest();
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const picked = activeSugIdx >= 0 ? suggestions[activeSugIdx] : null;
        if (picked) {
          hideSuggest();
          if (searchInput) searchInput.value = picked.name || picked.code || "";
          if (clearBtn) clearBtn.hidden = false;
          await inspectAsset(picked, curRange);
          return;
        }
        const q = searchInput?.value?.trim();
        if (!q) return;
        hideSuggest();
        let resolved = localSearchAssets(q, 1)[0] || null;
        if (!resolved && globalThis.FinMarket?.resolveAny) {
          try {
            resolved = await globalThis.FinMarket.resolveAny(q);
          } catch {}
        }
        if (resolved) {
          await inspectAsset(resolved, curRange);
        } else {
          notify?.(`未匹配到证券标的：${q}`);
        }
      }
    };

    const onClick = (e) => {
      const filterBtn = e.target.closest("[data-mterm-filter-btn]");
      if (filterBtn) {
        const next = filterBtn.dataset.mtermFilterBtn;
        if (next && next !== curFilter) {
          curFilter = next;
          host.dataset.mtermFilter = next;
          host.querySelectorAll("[data-mterm-filter-btn]").forEach((b) => {
            b.setAttribute("aria-pressed", String(b.dataset.mtermFilterBtn === next));
          });
          renderGrid();
          onFilterChange?.(next);
        }
        return;
      }
      const cardBtn = e.target.closest("[data-mterm-card]");
      if (cardBtn) {
        const id = cardBtn.dataset.mtermCard;
        const asset =
          resolveAssetsForFilter(curFilter).find((a) => a.id === id) ||
          globalThis.FinMarket?.resolve?.(id) ||
          null;
        if (asset) void inspectAsset(asset, curRange);
        return;
      }
      const sugBtn = e.target.closest("[data-mterm-sug]");
      if (sugBtn) {
        const item = suggestions[Number(sugBtn.dataset.mtermSug)];
        hideSuggest();
        if (item) {
          if (searchInput) searchInput.value = item.name || item.code || "";
          if (clearBtn) clearBtn.hidden = false;
          void inspectAsset(item, curRange);
        }
        return;
      }
      const rangeBtn = e.target.closest("[data-mterm-range]");
      if (rangeBtn && selectedAsset) {
        const nextR = Number(rangeBtn.dataset.mtermRange);
        if (nextR && nextR !== curRange) void inspectAsset(selectedAsset, nextR);
        return;
      }
      if (e.target.closest("[data-mterm-close]")) {
        selectedAsset = null;
        selectedQuote = null;
        if (insEl) insEl.hidden = true;
        renderGrid();
        return;
      }
      if (e.target.closest("[data-mterm-analyze]") && selectedAsset) {
        const symName = selectedQuote?.name || selectedAsset.name || selectedAsset.code || selectedAsset.id;
        const symCode = selectedAsset.code || selectedAsset.id;
        const suggestedPrompt = `请为【${symName} (${symCode})】撰写一份机构级深度研报 Tearsheet：拉取最新实时行情、多周期技术信号、财报与估值分位（若为个股），给出多空投委会辩论、核心结论、图表与量化风控触发阈值。`;
        onAnalyzeSymbol?.(selectedAsset, selectedQuote, suggestedPrompt);
        return;
      }
      if (e.target.closest("[data-mterm-clear]")) {
        if (searchInput) {
          searchInput.value = "";
          searchInput.focus();
        }
        if (clearBtn) clearBtn.hidden = true;
        hideSuggest();
      }
    };

    const onDocClick = (e) => {
      if (!host.contains(e.target)) hideSuggest();
    };

    searchInput?.addEventListener("input", onSearchInput);
    searchInput?.addEventListener("keydown", onSearchKeydown);
    host.addEventListener("click", onClick);
    document.addEventListener("click", onDocClick);
    if (selectedAsset && selectedQuote?.values?.length >= 2 && insEl && !insEl.hidden) {
      bindInspectorCrosshair(insEl, selectedQuote, selectedAsset);
    }

    const api = {
      updateQuotes(nextQuotes) {
        quotes = nextQuotes || quotes;
        renderGrid(quotes);
      },
      inspectAsset,
      cleanup: () => {
        clearTimeout(searchTimer);
        searchInput?.removeEventListener("input", onSearchInput);
        searchInput?.removeEventListener("keydown", onSearchKeydown);
        host.removeEventListener("click", onClick);
        document.removeEventListener("click", onDocClick);
      },
    };
    mtermBindings.set(host, api);
    return api;
  }

  /* ==========================================================================
   * 4. Post-Render Answer Enhancers (Tables + Charts + Sticky Section TOC)
   * ========================================================================== */
  let tocCounter = 0;

  function extractToc(articleEl) {
    if (!articleEl || typeof articleEl.querySelectorAll !== "function") return [];
    const prose = articleEl.querySelector?.(".desk-prose") || articleEl;
    const nodes = [...prose.querySelectorAll("h2, h3, h4.prose-h")];
    const valid = nodes
      .map((el) => ({
        el,
        text: String(el.textContent || "").trim(),
        level: String(el.tagName || "").toUpperCase() === "H2" ? 2 : 3,
      }))
      .filter((x) => x.text);
    if (valid.length < 3) return [];

    let prefix = articleEl.dataset?.tocPrefix;
    if (!prefix) {
      prefix = "sec-" + (++tocCounter).toString(36);
      if (articleEl.dataset) articleEl.dataset.tocPrefix = prefix;
    }

    return valid.map((item, idx) => {
      let id = item.el.id;
      if (!id) {
        id = `${prefix}-${idx + 1}`;
        item.el.id = id;
      }
      return { id, level: item.level, text: item.text };
    });
  }

  function parseTableSortValue(raw) {
    const s = String(raw || "").trim();
    if (!s || s === "—" || s === "-" || s === "N/A" || s === "null") return { num: null, text: "" };
    let work = s.replace(/\u2212/g, "-").replace(/,/g, "").replace(/\s+/g, "");
    let neg = false;
    if (/^\(.*\)$/.test(work)) {
      neg = true;
      work = work.slice(1, -1);
    }
    work = work
      .replace(/^[¥$€£≈~<>]+/, "")
      .replace(/\*+$/, "")
      .replace(/(?:人民币|美元|港元|元|股|手|份|天|日|年|月)$/u, "");
    let mult = 1;
    if (work.endsWith("亿")) {
      mult = 1e8;
      work = work.slice(0, -1);
    } else if (work.endsWith("万")) {
      mult = 1e4;
      work = work.slice(0, -1);
    } else if (/(?:bps?|pct|pp)$/i.test(work)) {
      work = work.replace(/(?:bps?|pct|pp)$/i, "");
    } else if (/[%％x倍]$/i.test(work)) {
      work = work.slice(0, -1);
    } else if (/B$/i.test(work)) {
      mult = 1e9;
      work = work.slice(0, -1);
    } else if (/M$/i.test(work)) {
      mult = 1e6;
      work = work.slice(0, -1);
    } else if (/K$/i.test(work)) {
      mult = 1e3;
      work = work.slice(0, -1);
    }
    const n = Number(work);
    if (Number.isFinite(n) && work !== "") {
      return { num: (neg ? -Math.abs(n) : n) * mult, text: s };
    }
    return { num: null, text: s };
  }

  function extractTableMatrix(tableEl) {
    const rows = [];
    const headRows = tableEl.querySelectorAll("thead tr");
    headRows.forEach((tr) => {
      rows.push(
        [...tr.children].map((cell) => {
          const clone = cell.cloneNode(true);
          clone.querySelectorAll?.(".tbl-sort-ind").forEach((n) => n.remove());
          return String(clone.textContent || "").replace(/\s+/g, " ").trim();
        })
      );
    });
    tableEl.querySelectorAll("tbody tr").forEach((tr) => {
      rows.push([...tr.children].map((cell) => String(cell.textContent || "").replace(/\s+/g, " ").trim()));
    });
    return rows;
  }

  const LATEX_ESCAPE_MAP = {
    "\\": "\\textbackslash{}",
    "{": "\\{",
    "}": "\\}",
    "&": "\\&",
    "%": "\\%",
    "$": "\\$",
    "#": "\\#",
    "_": "\\_",
    "~": "\\textasciitilde{}",
    "^": "\\textasciicircum{}",
  };

  function escapeLatexCell(raw) {
    const str = String(raw ?? "").replace(/\s+/g, " ").trim();
    if (!str) return "";
    const starMatch = str.match(/^([+\-−(]?\d[\d.,]*\)?)(\*{1,3})$/);
    if (starMatch) {
      const numPart = starMatch[1].replace(/−/g, "-").replace(/[\\{}&%$#_~^]/g, (c) => LATEX_ESCAPE_MAP[c]);
      return `${numPart}$^{${starMatch[2]}}$`;
    }
    return str.replace(/[\\{}&%$#_~^]/g, (c) => LATEX_ESCAPE_MAP[c]);
  }

  const ACADEMIC_SUMMARY_ROW_RE =
    /^(?:(?:N|Obs\.?|Observations|R\^?2|R²|Adj\.?\s*R|Within\s*R|Pseudo\s*R|F[\-\s]?stat|FE|Firm\s*FE|Year\s*FE|Time\s*FE|Entity\s*FE|Industry\s*FE|Individual\s*FE|Controls?|Cluster|Std\.?\s*Err\.?|SE)(?:$|[\s(（:：/·\-²2])|(?:观测值|样本量|样本数|固定效应|个体固定|时间固定|年份固定|行业固定|公司固定|企业固定|控制变量|聚类|标准误|F值))/i;

  function findAcademicSummaryRowIndex(bodyRows) {
    if (!Array.isArray(bodyRows) || bodyRows.length < 2) return -1;
    for (let i = 1; i < bodyRows.length; i++) {
      const first = String(bodyRows[i]?.[0] ?? "").trim();
      if (first && ACADEMIC_SUMMARY_ROW_RE.test(first)) return i;
    }
    return -1;
  }

  function isAcademicTable(matrix) {
    if (!Array.isArray(matrix) || matrix.length < 2) return false;
    const colCount = Math.max(...matrix.map((r) => (Array.isArray(r) ? r.length : 0)));
    if (colCount < 2) return false;
    let starHits = 0;
    let parenSeHits = 0;
    let regCueHits = 0;
    for (let r = 0; r < matrix.length; r++) {
      const row = matrix[r] || [];
      const first = String(row[0] ?? "").trim();
      if (r > 0 && first && ACADEMIC_SUMMARY_ROW_RE.test(first)) regCueHits++;
      for (let c = 0; c < row.length; c++) {
        const cell = String(row[c] ?? "").trim();
        if (!cell) continue;
        if (r > 0 && /(?:^|[\s(])[+\-−]?\d+(?:\.\d+)?\*{1,3}(?:$|\s)/.test(cell)) starHits++;
        if (r > 0 && /^\(\s*[+\-−]?\d+\.\d+\s*\)$/.test(cell)) parenSeHits++;
        if (r === 0 && /^(?:\(\d+\)|模型\s*\(?\d+\)?|基准回归|TWFE|CSDID|Sun-?Abraham|OLS|IV|2SLS|FM)$/i.test(cell)) regCueHits++;
        if (/p\s*[<≤=]\s*0\.\d+/i.test(cell)) regCueHits++;
      }
    }
    return starHits >= 1 || regCueHits >= 2 || (parenSeHits >= 2 && regCueHits >= 1);
  }

  function tableMatrixToLatex(matrix) {
    if (!Array.isArray(matrix) || !matrix.length) return "";
    const colCount = Math.max(...matrix.map((r) => (Array.isArray(r) ? r.length : 0)));
    if (!colCount) return "";
    const normRows = matrix.map((r) => {
      const row = Array.isArray(r) ? r.slice(0, colCount) : [];
      while (row.length < colCount) row.push("");
      return row;
    });
    const header = normRows[0];
    const body = normRows.slice(1);
    const colSpec = Array.from({ length: colCount }, (_, c) => {
      if (c === 0) return "l";
      let numeric = 0;
      let nonEmpty = 0;
      for (const row of body) {
        const v = String(row[c] ?? "").trim();
        if (!v || v === "—" || v === "-") continue;
        nonEmpty++;
        if (/^[(\[]?[+\-−]?\$?\d[\d.,]*%?[\)\]]?\*{0,3}$/.test(v)) numeric++;
      }
      return nonEmpty > 0 && numeric / nonEmpty >= 0.5 ? "r" : "l";
    }).join("");

    const summaryIdx = findAcademicSummaryRowIndex(body);
    const fmtRow = (row) => row.map(escapeLatexCell).join(" & ") + " \\\\";
    const lines = [
      `\\begin{tabular}{${colSpec}}`,
      "\\toprule",
      fmtRow(header),
    ];
    if (body.length) {
      lines.push("\\midrule");
      body.forEach((row, idx) => {
        if (summaryIdx > 0 && idx === summaryIdx) lines.push("\\midrule");
        lines.push(fmtRow(row));
      });
    }
    lines.push("\\bottomrule", "\\end{tabular}");
    return lines.join("\n");
  }

  function enhanceTable(scrollEl, notify) {
    if (!scrollEl || scrollEl.dataset.enhanced === "1") return false;
    const table = scrollEl.querySelector("table");
    if (!table) return false;
    scrollEl.dataset.enhanced = "1";

    // Wrap .table-scroll in a non-scrolling relative .tbl-shell so hover tools stay pinned
    let shell = scrollEl.parentElement;
    if (!shell || !shell.classList.contains("tbl-shell")) {
      shell = document.createElement("div");
      shell.className = "tbl-shell";
      scrollEl.parentNode?.insertBefore(shell, scrollEl);
      shell.appendChild(scrollEl);
    }

    const tbody = table.querySelector("tbody");
    const bodyRows = tbody ? [...tbody.querySelectorAll("tr")] : [];
    const headCells = [...table.querySelectorAll("thead th")];
    const initMatrix = extractTableMatrix(table);
    const headRowCount = table.querySelectorAll("thead tr").length;
    const bodyMatrix = initMatrix.slice(headRowCount);
    const academic = isAcademicTable(initMatrix);
    const summaryIdx = academic ? findAcademicSummaryRowIndex(bodyMatrix) : -1;
    const hasPairedSeRows = academic && bodyMatrix.some((row) => row.slice(1).some((c) => /^\(\s*[+\-−]?\d+\.\d+\s*\)$/.test(String(c || "").trim())));

    if (academic) {
      table.classList.add("is-academic-tbl");
      shell.classList.add("is-academic-tbl-shell");
      if (summaryIdx > 0 && bodyRows[summaryIdx]) {
        bodyRows[summaryIdx].classList.add("is-academic-summary-start");
      }
    }

    if (
      tbody &&
      bodyRows.length >= 2 &&
      headCells.length &&
      headCells.every((th) => !th.colSpan || th.colSpan === 1) &&
      headCells.length === (bodyRows[0]?.children?.length || 0) &&
      !(hasPairedSeRows || summaryIdx > 0)
    ) {
      bodyRows.forEach((tr, idx) => {
        if (!tr.dataset.origIdx) tr.dataset.origIdx = String(idx);
      });
      headCells.forEach((th, colIdx) => {
        th.dataset.sortable = "1";
        th.setAttribute("tabindex", "0");
        th.setAttribute("title", "点击按此列排序");
        const ind = document.createElement("span");
        ind.className = "tbl-sort-ind";
        ind.setAttribute("aria-hidden", "true");
        ind.textContent = "↕";
        th.appendChild(ind);

        const doSort = () => {
          const prevDir = th.dataset.sortDir || "";
          const nextDir = prevDir === "asc" ? "desc" : prevDir === "desc" ? "" : "asc";
          headCells.forEach((h) => {
            delete h.dataset.sortDir;
            const iEl = h.querySelector(".tbl-sort-ind");
            if (iEl) iEl.textContent = "↕";
          });
          const curRows = [...tbody.querySelectorAll("tr")];
          if (!nextDir) {
            curRows.sort((a, b) => Number(a.dataset.origIdx || 0) - Number(b.dataset.origIdx || 0));
          } else {
            th.dataset.sortDir = nextDir;
            ind.textContent = nextDir === "asc" ? "↑" : "↓";
            const dir = nextDir === "asc" ? 1 : -1;
            curRows.sort((a, b) => {
              const av = parseTableSortValue(a.children[colIdx]?.textContent);
              const bv = parseTableSortValue(b.children[colIdx]?.textContent);
              if (av.num !== null && bv.num !== null) return (av.num - bv.num) * dir;
              if (av.num !== null) return -1;
              if (bv.num !== null) return 1;
              return av.text.localeCompare(bv.text, "zh-CN") * dir;
            });
          }
          curRows.forEach((tr) => tbody.appendChild(tr));
        };
        th.addEventListener("click", doSort);
        th.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            doSort();
          }
        });
      });
    }

    const tools = document.createElement("div");
    tools.className = "tbl-tools";
    tools.innerHTML = `
      <button type="button" class="tbl-tool-btn" data-tbl-act="tsv" title="复制为制表符格式，直接粘贴至 Excel">${icon("copy", 12)}<span>复制 Excel</span></button>
      <button type="button" class="tbl-tool-btn" data-tbl-act="csv" title="导出 UTF-8 CSV 文件">${icon("download", 12)}<span>CSV</span></button>
      <button type="button" class="tbl-tool-btn" data-tbl-act="latex" title="复制 booktabs 三线表 LaTeX">${icon("paper", 12)}<span>LaTeX</span></button>
    `;
    tools.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-tbl-act]");
      if (!btn) return;
      const matrix = extractTableMatrix(table);
      if (!matrix.length) return;
      if (btn.dataset.tblAct === "tsv") {
        const tsv = matrix.map((r) => r.map((c) => c.replace(/\t|\r|\n/g, " ")).join("\t")).join("\r\n");
        const ok = await copyClipboard(tsv);
        notify?.(ok ? "已复制表格（可直接粘贴至 Excel）" : "复制失败，请检查剪贴板权限。");
      } else if (btn.dataset.tblAct === "csv") {
        const encCell = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
        const csv = "\uFEFF" + matrix.map((r) => r.map(encCell).join(",")).join("\r\n");
        triggerDownload(slugFilename("findex-table", "csv"), csv, "text/csv;charset=utf-8");
        notify?.("已导出表格 CSV");
      } else if (btn.dataset.tblAct === "latex") {
        const latex = tableMatrixToLatex(matrix);
        const ok = await copyClipboard(latex);
        notify?.(ok ? "已复制 booktabs 三线表 LaTeX" : "复制失败，请检查剪贴板权限。");
      }
    });
    shell.insertBefore(tools, scrollEl);
    return true;
  }

  function resolveSvgVars(str, style) {
    let out = String(str || "");
    for (let pass = 0; pass < 4 && out.includes("var("); pass++) {
      const next = out.replace(/var\(\s*(--[a-z0-9-]+)(?:\s*,\s*([^()]+))?\)/gi, (full, name, fb) => {
        const val = style?.getPropertyValue(name)?.trim();
        if (val) return val;
        if (fb) return fb.trim();
        return full;
      });
      if (next === out) break;
      out = next;
    }
    return out;
  }

  function buildStandaloneSvg(svgEl) {
    const clone = svgEl.cloneNode(true);
    const rootStyle = typeof getComputedStyle === "function" ? getComputedStyle(document.documentElement) : null;
    const vb = (clone.getAttribute("viewBox") || "0 0 640 220").trim().split(/\s+/).map(Number);
    const w = Number.isFinite(vb[2]) && vb[2] > 0 ? vb[2] : Number(clone.getAttribute("width")) || 640;
    const h = Number.isFinite(vb[3]) && vb[3] > 0 ? vb[3] : Number(clone.getAttribute("height")) || 220;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", String(w));
    clone.setAttribute("height", String(h));

    const resolveAttr = (el, attr) => {
      const val = el.getAttribute(attr);
      if (val && val.includes("var(")) el.setAttribute(attr, resolveSvgVars(val, rootStyle));
    };
    const allEls = [clone, ...clone.querySelectorAll("*")];
    for (const el of allEls) {
      for (const attr of ["stroke", "fill", "stop-color", "color", "style"]) resolveAttr(el, attr);
    }

    const bg = resolveSvgVars("var(--desk-field, #FFFDF8)", rootStyle) || "#FFFDF8";
    const ink = resolveSvgVars("var(--desk-ink, #191D1A)", rootStyle) || "#191D1A";
    const dim = resolveSvgVars("var(--ink-3, #7D847E)", rootStyle) || "#7D847E";
    const line = resolveSvgVars("var(--desk-line, rgba(27,67,50,0.14))", rootStyle) || "rgba(27,67,50,0.14)";
    const lineStrong = resolveSvgVars("var(--line-strong, rgba(27,67,50,0.28))", rootStyle) || "rgba(27,67,50,0.28)";
    const fontMono = resolveSvgVars("var(--font-mono, ui-monospace, monospace)", rootStyle) || "ui-monospace, monospace";
    const fontSans = resolveSvgVars("var(--font-sans, sans-serif)", rootStyle) || "sans-serif";

    const styleEl = document.createElementNS("http://www.w3.org/2000/svg", "style");
    styleEl.textContent = [
      `.svg-grid{stroke:${line};stroke-width:1}`,
      `.svg-zero{stroke:${lineStrong};stroke-width:1.2}`,
      `.svg-axis{fill:${dim};font:500 10.5px ${fontMono}}`,
      `.svg-val{font:600 10.5px ${fontMono}}`,
      `.svg-tag{font:600 10.5px ${fontSans}}`,
      `.svg-radar-score{fill:${ink};font-weight:700}`,
    ].join("");
    clone.insertBefore(styleEl, clone.firstChild);

    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(clone);
    return { xml, w, h, bg, ink, fontSans };
  }

  function exportChartPng(svgEl, title, notify) {
    try {
      const { xml, w, h, bg, ink, fontSans } = buildStandaloneSvg(svgEl);
      const pad = 20;
      const headH = title ? 30 : 0;
      const outW = w + pad * 2;
      const outH = h + pad * 2 + headH;
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(outW * scale);
      canvas.height = Math.round(outH * scale);
      const ctx2d = canvas.getContext("2d");
      if (!ctx2d) throw Error("当前浏览器不支持 Canvas 导出。");

      const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        try {
          ctx2d.scale(scale, scale);
          ctx2d.fillStyle = bg;
          ctx2d.fillRect(0, 0, outW, outH);
          if (title) {
            ctx2d.fillStyle = ink;
            ctx2d.font = `600 14px ${fontSans}`;
            ctx2d.textBaseline = "middle";
            ctx2d.fillText(title, pad, pad + 12);
          }
          ctx2d.drawImage(img, pad, pad + headH, w, h);
          canvas.toBlob((pngBlob) => {
            URL.revokeObjectURL(url);
            if (!pngBlob) {
              notify?.("PNG 生成失败，请尝试导出 SVG。");
              return;
            }
            triggerDownload(slugFilename(title || "findex-chart", "png"), pngBlob, "image/png");
            notify?.("已导出 2x 高清图表 PNG");
          }, "image/png");
        } catch {
          URL.revokeObjectURL(url);
          notify?.("PNG 导出受限，已为您保留 SVG 导出选项。");
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        notify?.("SVG 栅格化失败，请使用下载 SVG。");
      };
      img.src = url;
    } catch (err) {
      notify?.(err?.message || "图表导出失败。");
    }
  }

  function openChartLightbox(svgEl, title, notify) {
    if (typeof document === "undefined") return;
    document.getElementById("fin-chart-lightbox")?.remove();
    const dlg = document.createElement("dialog");
    dlg.id = "fin-chart-lightbox";
    dlg.className = "chart-lightbox";
    dlg.innerHTML = `
      <div class="chart-lightbox-head">
        <strong>${esc(title || "数据图表")}</strong>
        <div class="chart-lightbox-acts">
          <button type="button" class="chart-tool-btn" data-lb-act="svg">${icon("download", 13)}<span>SVG</span></button>
          <button type="button" class="chart-tool-btn" data-lb-act="png">${icon("image", 13)}<span>2x PNG</span></button>
          <button type="button" class="mterm-close-btn" data-lb-act="close" aria-label="关闭放大视图">${icon("close", 14)}</button>
        </div>
      </div>
      <div class="chart-lightbox-body"></div>`;
    dlg.querySelector(".chart-lightbox-body").appendChild(svgEl.cloneNode(true));
    const closeLb = () => {
      if (dlg.open) dlg.close();
      dlg.remove();
    };
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) {
        const r = dlg.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeLb();
        return;
      }
      const act = e.target.closest("[data-lb-act]")?.dataset.lbAct;
      if (act === "close") closeLb();
      else if (act === "svg") {
        const { xml } = buildStandaloneSvg(svgEl);
        triggerDownload(slugFilename(title || "findex-chart", "svg"), xml, "image/svg+xml;charset=utf-8");
        notify?.("已导出矢量图表 SVG");
      } else if (act === "png") {
        exportChartPng(svgEl, title, notify);
      }
    });
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeLb();
    });
    document.body.appendChild(dlg);
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
  }

  function enhanceChart(cardEl, notify) {
    if (!cardEl || cardEl.dataset.enhanced === "1") return false;
    const svg = cardEl.querySelector("svg");
    if (!svg) return false;
    cardEl.dataset.enhanced = "1";

    const head = cardEl.querySelector(".fin-chart-head");
    const title = String(head?.querySelector("span")?.textContent || "findex-chart").trim();
    const tools = document.createElement("div");
    tools.className = "chart-tools";
    tools.innerHTML = `
      <button type="button" class="chart-tool-btn" data-ch-act="svg" title="下载矢量 SVG">${icon("download", 12)}<span>SVG</span></button>
      <button type="button" class="chart-tool-btn" data-ch-act="png" title="导出 2x 高清 PNG">${icon("image", 12)}<span>PNG</span></button>
      <button type="button" class="chart-tool-btn" data-ch-act="zoom" title="全屏放大查看">${icon("expand", 12)}<span>放大</span></button>
    `;
    tools.addEventListener("click", (e) => {
      const act = e.target.closest("[data-ch-act]")?.dataset.chAct;
      if (!act) return;
      if (act === "svg") {
        const { xml } = buildStandaloneSvg(svg);
        triggerDownload(slugFilename(title, "svg"), xml, "image/svg+xml;charset=utf-8");
        notify?.("已导出矢量图表 SVG");
      } else if (act === "png") {
        exportChartPng(svg, title, notify);
      } else if (act === "zoom") {
        openChartLightbox(svg, title, notify);
      }
    });
    if (head) head.appendChild(tools);
    else cardEl.insertBefore(tools, cardEl.firstChild);
    return true;
  }

  function enhanceAnswerEl(articleEl, { notify } = {}) {
    if (!articleEl || typeof document === "undefined") return { toc: [], tablesEnhanced: 0, chartsEnhanced: 0 };
    let tablesEnhanced = 0;
    let chartsEnhanced = 0;
    articleEl.querySelectorAll(".table-scroll").forEach((el) => {
      if (enhanceTable(el, notify)) tablesEnhanced++;
    });
    articleEl.querySelectorAll(".fin-chart-card").forEach((el) => {
      if (enhanceChart(el, notify)) chartsEnhanced++;
    });
    articleEl.dataset.enhanced = "1";
    const toc = extractToc(articleEl);
    return { toc, tablesEnhanced, chartsEnhanced };
  }

  /* ==========================================================================
   * 5. Instant Ctrl+K / ⌘K Global Command Palette (Zero-Animation Raycast UX)
   * ========================================================================== */
  const FONT_NAMES = {
    editorial: "典藏刊物",
    modern: "现代极简",
    studio: "研报精排",
  };

  function fuzzyScore(query, haystack) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return 1;
    const text = String(haystack || "").toLowerCase();
    const idx = text.indexOf(q);
    if (idx === 0) return 100;
    if (idx > 0) return 80 - Math.min(idx, 40);
    // Tokenized AND match
    const tokens = q.split(/\s+/).filter(Boolean);
    if (tokens.length > 1 && tokens.every((tk) => text.includes(tk))) return 65;
    // Subsequence fuzzy match
    let qi = 0;
    let streak = 0;
    let score = 0;
    for (let i = 0; i < text.length && qi < q.length; i++) {
      if (text[i] === q[qi]) {
        qi++;
        streak++;
        score += 2 + streak;
      } else {
        streak = 0;
      }
    }
    return qi === q.length ? Math.min(55, score) : 0;
  }

  function buildPaletteItems({
    sessions = [],
    activeId = null,
    view = "home",
    dark = false,
    focusMode = false,
    railExpanded = false,
    fontPreset = "editorial",
    contextWindow = "128k",
  } = {}) {
    const items = [];
    const ctxLabel = String(contextWindow || "128k").toUpperCase();
    const fontLabel = FONT_NAMES[fontPreset] || fontPreset || "典藏刊物";

    // Quick Actions
    items.push(
      {
        group: "快捷动作",
        id: "act:new",
        icon: "new",
        title: "新建研究对话",
        sub: "清空当前画布并开启新会话",
        kbd: "N",
        keywords: "new chat conversation 新建 对话",
        action: { type: "new" },
      },
      {
        group: "快捷动作",
        id: "act:calc",
        icon: "calc",
        title: "打开快捷金融微计算台",
        sub: "DCF / WACC · 复利 CAGR · 债券久期 · BS 期权 · 资本预算/APV · 可比/转债",
        kbd: "Calc",
        keywords: "calculator dcf wacc cagr bond option capbud npv irr apv hamada comps ev ebitda convertible 可比 转债 债底 平价 计算台 估值 期权 债券 资本预算 税盾",
        action: { type: "openCalc" },
      },
      {
        group: "快捷动作",
        id: "act:focus",
        icon: "focus",
        title: focusMode ? "退出专注阅读模式" : "切换专注阅读模式",
        sub: focusMode ? "恢复边栏与工作区文件面板" : "隐藏辅助栏，进入 760px 纯净长文阅读",
        kbd: "Ctrl+Shift+F",
        keywords: "focus zen reading 专注 阅读 全屏",
        action: { type: "toggleFocus" },
      },
      {
        group: "快捷动作",
        id: "act:rail",
        icon: railExpanded ? "railLeft" : "railRight",
        title: railExpanded ? "收起左侧导航栏" : "展开左侧导航栏",
        sub: railExpanded ? "切换至 56px 极简图标栏" : "展开 252px 完整导航与近期对话",
        kbd: "Ctrl+B",
        keywords: "sidebar rail toggle 边栏 展开 收起",
        action: { type: "toggleRail" },
      },
      {
        group: "快捷动作",
        id: "act:theme",
        icon: dark ? "sun" : "moon",
        title: dark ? "切换至浅色典藏纸面主题" : "切换至深色曜石雪松主题",
        sub: dark ? "当前：深色模式" : "当前：浅色模式",
        kbd: "Theme",
        keywords: "dark light theme 主题 暗色 亮色 夜间",
        action: { type: "toggleTheme" },
      },
      {
        group: "快捷动作",
        id: "act:font",
        icon: "type",
        title: "切换排版字体风格",
        sub: `当前：${fontLabel}（典藏刊物 / 现代极简 / 研报精排）`,
        kbd: "Aa",
        keywords: "font typography preset 字体 排版 典藏 极简 研报",
        action: { type: "cycleFont" },
      },
      {
        group: "快捷动作",
        id: "act:context",
        icon: "layers",
        title: "切换上下文窗口",
        sub: `当前：${ctxLabel}（64K / 128K / 256K / 512K / 1M）`,
        kbd: ctxLabel,
        keywords: "context window token 64k 128k 256k 1m 上下文 窗口",
        action: { type: "openContext" },
      },
      {
        group: "快捷动作",
        id: "act:settings",
        icon: "settings",
        title: "模型与 API 连接设置",
        sub: "配置接口端点、密钥与默认研究模型",
        kbd: "API",
        keywords: "model api settings key 设置 模型",
        action: { type: "openSettings" },
      }
    );

    // Views
    const navItems = [
      { id: "home", title: "首页画布", sub: "折纸画布、斜杠工作流与底部拓展坞", icon: "sparkle", kw: "home canvas 首页 画布" },
      { id: "market", title: "行情终端", sub: "全球标的检索、走势迷你图与多周期估值面板", icon: "market", kw: "market terminal quote 行情 终端 市场" },
      { id: "data", title: "资料金库", sub: "本地数据表结构标签、样本快览与批量挂载", icon: "library", kw: "data vault library 资料 库 表" },
      { id: "methods", title: "工作方法", sub: "机构投研、估值建模、合规与实证方法框架", icon: "book", kw: "methods framework 方法 框架" },
      { id: "history", title: "对话时间轴", sub: "按日期归档的全部历史研究记录", icon: "clock", kw: "history timeline 历史 时间轴 记录" },
    ];
    for (const v of navItems) {
      items.push({
        group: "工作台页面",
        id: "nav:" + v.id,
        icon: v.icon,
        title: v.title,
        sub: view === v.id ? `${v.sub} · 当前页面` : v.sub,
        kbd: view === v.id ? "当前" : "#" + v.id,
        keywords: v.kw,
        action: { type: "nav", payload: v.id },
      });
    }

    // 20 Institutional Slash Workflows
    for (const tpl of WORKFLOW_TEMPLATES) {
      items.push({
        group: "机构研究模板",
        id: "tpl:" + tpl.id,
        icon: tpl.icon,
        title: tpl.title,
        sub: tpl.desc,
        kbd: tpl.cmd,
        keywords: `${tpl.cmd} ${tpl.title} ${tpl.tag} ${tpl.desc} ${tpl.keywords || ""}`.trim(),
        action: { type: "template", payload: tpl },
      });
    }

    // Recent Conversations
    const recent = (Array.isArray(sessions) ? sessions : [])
      .filter((s) => s && s.id && Array.isArray(s.messages) && s.messages.length > 0)
      .slice(0, 12);
    for (const s of recent) {
      const msgCount = s.messages.length;
      const fileCount = Array.isArray(s.files) ? s.files.length : 0;
      const snippet = s.messages
        .slice(0, 2)
        .map((m) => String(m?.text || m?.answer?.text || "").slice(0, 60))
        .join(" ");
      items.push({
        group: "最近对话",
        id: "thr:" + s.id,
        icon: "chat",
        title: s.title || "未命名对话",
        sub: `${Math.ceil(msgCount / 2)} 轮对话${fileCount ? ` · ${fileCount} 份交付文件` : ""}${s.id === activeId ? " · 当前会话" : ""}`,
        kbd: s.id === activeId ? "当前" : "打开",
        keywords: `${s.title || ""} ${snippet}`,
        action: { type: "thread", payload: s.id },
      });
    }

    return items;
  }

  function openCommandPalette(opts = {}) {
    if (typeof document === "undefined") return { close() {} };
    const existing = document.getElementById("fin-cmdk-dialog");
    if (existing?.open) {
      existing.close();
      existing.remove();
      return { close() {} };
    }
    existing?.remove();

    const allItems = buildPaletteItems(opts);
    let filtered = allItems.slice();
    let activeIdx = 0;

    const dlg = document.createElement("dialog");
    dlg.id = "fin-cmdk-dialog";
    dlg.className = "cmdk-dialog";
    dlg.setAttribute("aria-label", "全局命令面板");
    dlg.innerHTML = `<div class="cmdk-box">
      <div class="cmdk-input-row">
        ${icon("search", 16)}
        <input type="search" class="cmdk-input" data-cmdk-input placeholder="输入命令、页面、/模板或对话关键词…" autocomplete="off" spellcheck="false" aria-label="搜索命令与对话">
        <span class="cmdk-esc">ESC</span>
      </div>
      <div class="cmdk-list" data-cmdk-list role="listbox"></div>
      <div class="cmdk-foot">
        <span>↑↓ 导航 · Enter 执行</span>
        <span data-cmdk-count>${allItems.length} 项可用</span>
      </div>
    </div>`;

    const inputEl = dlg.querySelector("[data-cmdk-input]");
    const listEl = dlg.querySelector("[data-cmdk-list]");
    const countEl = dlg.querySelector("[data-cmdk-count]");

    const closePalette = () => {
      if (dlg.open) dlg.close();
      dlg.remove();
    };

    function runItem(item) {
      if (!item) return;
      closePalette();
      opts.onAction?.(item.action);
    }

    function renderList() {
      if (countEl) countEl.textContent = `${filtered.length} 项匹配`;
      if (!filtered.length) {
        listEl.innerHTML = `<div class="cmdk-empty">未找到匹配指令或对话，试试输入“DCF”、“行情”或“专注”。</div>`;
        return;
      }
      let html = "";
      let lastGroup = "";
      filtered.forEach((it, idx) => {
        if (it.group !== lastGroup) {
          lastGroup = it.group;
          html += `<div class="cmdk-group-title">${esc(lastGroup)}</div>`;
        }
        html += `<button type="button" role="option" aria-selected="${idx === activeIdx}" class="cmdk-item ${idx === activeIdx ? "is-active" : ""}" data-cmdk-idx="${idx}">
          <span class="cmdk-item-ic">${icon(it.icon, 14)}</span>
          <span class="cmdk-item-main">
            <span class="cmdk-item-title">${esc(it.title)}</span>
            ${it.sub ? `<span class="cmdk-item-sub">${esc(it.sub)}</span>` : ""}
          </span>
          ${it.kbd ? `<span class="cmdk-item-kbd">${esc(it.kbd)}</span>` : ""}
        </button>`;
      });
      listEl.innerHTML = html;
      const activeEl = listEl.querySelector(".cmdk-item.is-active");
      activeEl?.scrollIntoView?.({ block: "nearest" });
    }

    function applyFilter() {
      const q = inputEl.value.trim();
      if (!q) {
        filtered = allItems.slice();
      } else {
        filtered = allItems
          .map((it) => ({
            it,
            score: Math.max(
              fuzzyScore(q, it.title) * 1.25,
              fuzzyScore(q, it.kbd),
              fuzzyScore(q, it.sub),
              fuzzyScore(q, it.keywords)
            ),
          }))
          .filter((x) => x.score > 0)
          .sort((a, b) => b.score - a.score)
          .map((x) => x.it);
      }
      activeIdx = 0;
      renderList();
    }

    inputEl.addEventListener("input", applyFilter);
    inputEl.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        e.stopPropagation();
        closePalette();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (filtered.length) {
          activeIdx = (activeIdx + 1) % filtered.length;
          renderList();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (filtered.length) {
          activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
          renderList();
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        runItem(filtered[activeIdx]);
      } else if (e.key === "Escape") {
        e.preventDefault();
        closePalette();
      }
    });

    listEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cmdk-idx]");
      if (!btn) return;
      runItem(filtered[Number(btn.dataset.cmdkIdx)]);
    });

    listEl.addEventListener("mousemove", (e) => {
      const btn = e.target.closest("[data-cmdk-idx]");
      if (!btn) return;
      const idx = Number(btn.dataset.cmdkIdx);
      if (idx !== activeIdx) {
        activeIdx = idx;
        listEl.querySelectorAll(".cmdk-item").forEach((el, i) => {
          const on = i === activeIdx;
          el.classList.toggle("is-active", on);
          el.setAttribute("aria-selected", String(on));
        });
      }
    });

    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) {
        const r = dlg.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
          closePalette();
        }
      }
    });
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      closePalette();
    });

    document.body.appendChild(dlg);
    renderList();
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
    inputEl.focus();

    return { close: closePalette };
  }

  globalThis.FinStudioTools = Object.freeze({
    SLASH_CATEGORIES,
    WORKFLOW_TEMPLATES,
    CALC_TABS,
    DEFAULT_CALC_STATE,
    computeQuickCalc,
    renderQuickCalc,
    bindQuickCalc,
    sparklineSvg,
    renderMarketTerminal,
    bindMarketTerminal,
    extractToc,
    enhanceAnswerEl,
    tableMatrixToLatex,
    isAcademicTable,
    openCommandPalette,
  });
})();
