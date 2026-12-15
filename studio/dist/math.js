/* Findex Native LaTeX-to-MathML Typesetting Engine
 * Zero external dependencies — works identically online & in standalone offline Findex.html.
 * Supports fractions, roots, big operators with limits, sub/superscripts, accents, Greek,
 * matrices/cases, delimiters, text/mathrm/mathbb/mathbf, and safe currency-$ preservation.
 */
(() => {
  "use strict";

  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
    );

  const GREEK = {
    alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ϵ", varepsilon: "ε",
    zeta: "ζ", eta: "η", theta: "θ", vartheta: "ϑ", iota: "ι", kappa: "κ",
    lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", varpi: "ϖ", rho: "ρ",
    varrho: "ϱ", sigma: "σ", varsigma: "ς", tau: "τ", upsilon: "υ", phi: "ϕ",
    varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
    Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π",
    Sigma: "Σ", Upsilon: "Υ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
  };

  const SYMBOLS = {
    times: "×", cdot: "·", div: "÷", pm: "±", mp: "∓", ast: "∗", star: "⋆",
    approx: "≈", sim: "∼", simeq: "≃", equiv: "≡", cong: "≅",
    neq: "≠", ne: "≠", le: "≤", leq: "≤", ge: "≥", geq: "≥", ll: "≪", gg: "≫",
    to: "→", rightarrow: "→", leftarrow: "←", Rightarrow: "⇒", Leftarrow: "⇐",
    leftrightarrow: "↔", Leftrightarrow: "⇔", iff: "⟺", mapsto: "↦",
    infty: "∞", partial: "∂", nabla: "∇", forall: "∀", exists: "∃",
    in: "∈", notin: "∉", subset: "⊂", subseteq: "⊆", cup: "∪", cap: "∩",
    emptyset: "∅", varnothing: "∅", perp: "⊥", parallel: "∥", propto: "∝",
    dots: "…", ldots: "…", cdots: "⋯", vdots: "⋮", ddots: "⋱",
    prime: "′", deg: "°", angle: "∠", triangle: "△",
    langle: "⟨", rangle: "⟩", lfloor: "⌊", rfloor: "⌋", lceil: "⌈", rceil: "⌉",
    "{": "{", "}": "}", "%": "%", "$": "$", "&": "&", "_": "_", "#": "#",
  };

  const BIG_OPS = {
    sum: "∑", prod: "∏", int: "∫", iint: "∬", oint: "∮",
    bigcup: "⋃", bigcap: "⋂", coprod: "∐",
  };

  const LIMIT_FUNCS = new Set(["lim", "max", "min", "sup", "inf", "argmax", "argmin"]);
  const ROMAN_FUNCS = new Set([
    "ln", "log", "exp", "sin", "cos", "tan", "cot", "sec", "csc",
    "arcsin", "arccos", "arctan", "sinh", "cosh", "tanh",
    "det", "dim", "ker", "Pr", "Var", "Cov", "Corr", "Std", "E",
    "NPV", "IRR", "WACC", "FCF", "EV", "ROE", "ROA", "VaR", "CVaR", "MDD", "CAGR",
  ]);

  const ACCENTS = {
    hat: "^", widehat: "^", bar: "¯", overline: "¯", tilde: "~", widetilde: "~",
    vec: "→", dot: "˙", ddot: "¨", check: "ˇ",
  };

  const BLACKBOARD = {
    E: "𝔼", R: "ℝ", N: "ℕ", Z: "ℤ", Q: "ℚ", C: "ℂ", P: "ℙ", F: "𝔽", I: "𝕀",
  };

  const SPACES = {
    ",": "0.17em", ":": "0.22em", ";": "0.28em", " ": "0.25em",
    quad: "1em", qquad: "2em", "!": "-0.12em",
  };

  function tokenize(tex) {
    const tokens = [];
    let i = 0;
    const len = tex.length;
    while (i < len) {
      const ch = tex[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === "\\") {
        if (i + 1 < len && tex[i + 1] === "\\") {
          tokens.push({ type: "nl", val: "\\\\" });
          i += 2;
          continue;
        }
        if (i + 1 < len && /[a-zA-Z]/.test(tex[i + 1])) {
          let j = i + 1;
          while (j < len && /[a-zA-Z]/.test(tex[j])) j++;
          tokens.push({ type: "cmd", val: tex.slice(i + 1, j) });
          i = j;
        } else if (i + 1 < len) {
          tokens.push({ type: "cmd", val: tex[i + 1] });
          i += 2;
        } else {
          i++;
        }
      } else if (ch === "{" || ch === "}" || ch === "[" || ch === "]" || ch === "^" || ch === "_" || ch === "&") {
        tokens.push({ type: ch, val: ch });
        i++;
      } else if (/[0-9]/.test(ch)) {
        let j = i;
        while (j < len && /[0-9.]/.test(tex[j])) j++;
        tokens.push({ type: "num", val: tex.slice(i, j) });
        i = j;
      } else if (/[a-zA-Z]/.test(ch)) {
        tokens.push({ type: "id", val: ch });
        i++;
      } else if (/[\u3400-\u9fff]/.test(ch)) {
        let j = i;
        while (j < len && /[\u3400-\u9fff（）%、，。]/.test(tex[j])) j++;
        tokens.push({ type: "text", val: tex.slice(i, j) });
        i = j;
      } else {
        tokens.push({ type: "op", val: ch });
        i++;
      }
    }
    return tokens;
  }

  function parseToMathML(tex, display = false) {
    const tokens = tokenize(tex);
    let pos = 0;

    const peek = () => tokens[pos];
    const next = () => tokens[pos++];

    function readRawTextGroup() {
      // Used inside \text{...}, \mathrm{...}, \operatorname{...}, \begin{...}
      const t = peek();
      if (!t) return "";
      if (t.type !== "{") {
        next();
        return t.val;
      }
      next(); // consume {
      let depth = 1, out = "";
      while (pos < tokens.length && depth > 0) {
        const cur = next();
        if (cur.type === "{") { depth++; out += "{"; }
        else if (cur.type === "}") { depth--; if (depth > 0) out += "}"; }
        else if (cur.type === "cmd") {
          if (SPACES[cur.val]) out += " ";
          else if (SYMBOLS[cur.val]) out += SYMBOLS[cur.val];
          else if (GREEK[cur.val]) out += GREEK[cur.val];
          else out += cur.val;
        } else {
          out += cur.val;
        }
      }
      return out;
    }

    function readArg() {
      const t = peek();
      if (!t) return "<mrow></mrow>";
      if (t.type === "{") {
        next();
        const inner = parseExpr(["}"]);
        if (peek()?.type === "}") next();
        return inner;
      }
      return parseAtom();
    }

    function readOptionalBracket() {
      if (peek()?.type !== "[") return null;
      next();
      const inner = parseExpr(["]"]);
      if (peek()?.type === "]") next();
      return inner;
    }

    function parseMatrixEnv(envName) {
      const rows = [];
      let curRow = [];
      let curCell = [];
      while (pos < tokens.length) {
        const t = peek();
        if (t.type === "cmd" && t.val === "end") {
          next();
          readRawTextGroup();
          break;
        }
        if (t.type === "&") {
          next();
          curRow.push(`<mtd>${curCell.join("")}</mtd>`);
          curCell = [];
        } else if (t.type === "nl") {
          next();
          curRow.push(`<mtd>${curCell.join("")}</mtd>`);
          rows.push(`<mtr>${curRow.join("")}</mtr>`);
          curRow = [];
          curCell = [];
        } else {
          curCell.push(parseScripted());
        }
      }
      if (curCell.length || curRow.length) {
        curRow.push(`<mtd>${curCell.join("")}</mtd>`);
        rows.push(`<mtr>${curRow.join("")}</mtr>`);
      }
      const tbl = `<mtable>${rows.join("")}</mtable>`;
      if (envName === "cases") return `<mrow><mo stretchy="true">{</mo>${tbl}</mrow>`;
      if (envName === "pmatrix") return `<mrow><mo stretchy="true">(</mo>${tbl}<mo stretchy="true">)</mo></mrow>`;
      if (envName === "bmatrix") return `<mrow><mo stretchy="true">[</mo>${tbl}<mo stretchy="true">]</mo></mrow>`;
      if (envName === "vmatrix") return `<mrow><mo stretchy="true">|</mo>${tbl}<mo stretchy="true">|</mo></mrow>`;
      return tbl;
    }

    function parseAtom() {
      const t = next();
      if (!t) return "";
      if (t.type === "{") {
        const inner = parseExpr(["}"]);
        if (peek()?.type === "}") next();
        return inner;
      }
      if (t.type === "num") return `<mn>${esc(t.val)}</mn>`;
      if (t.type === "id") return `<mi>${esc(t.val)}</mi>`;
      if (t.type === "text") return `<mtext>${esc(t.val)}</mtext>`;
      if (t.type === "op" || t.type === "[" || t.type === "]") {
        const opChar = t.val === "-" ? "−" : t.val === "'" ? "′" : t.val;
        return `<mo>${esc(opChar)}</mo>`;
      }
      if (t.type === "cmd") {
        const cmd = t.val;
        if (cmd === "frac" || cmd === "dfrac" || cmd === "tfrac") {
          const num = readArg();
          const den = readArg();
          return `<mfrac>${num}${den}</mfrac>`;
        }
        if (cmd === "sqrt") {
          const idx = readOptionalBracket();
          const body = readArg();
          return idx ? `<mroot>${body}${idx}</mroot>` : `<msqrt>${body}</msqrt>`;
        }
        if (cmd === "text" || cmd === "textrm" || cmd === "mbox") {
          return `<mtext>${esc(readRawTextGroup())}</mtext>`;
        }
        if (cmd === "mathrm" || cmd === "operatorname") {
          return `<mi mathvariant="normal">${esc(readRawTextGroup())}</mi>`;
        }
        if (cmd === "mathbf" || cmd === "boldsymbol" || cmd === "bm") {
          const raw = readRawTextGroup();
          return `<mi mathvariant="bold">${esc(raw)}</mi>`;
        }
        if (cmd === "mathbb") {
          const raw = readRawTextGroup();
          const mapped = raw.split("").map((c) => BLACKBOARD[c] || c).join("");
          return `<mi mathvariant="normal">${esc(mapped)}</mi>`;
        }
        if (cmd === "left") {
          const delim = next();
          const open = delim ? (delim.val === "." ? "" : SYMBOLS[delim.val] || delim.val) : "(";
          const inner = parseExpr(["right"]);
          let close = ")";
          if (peek()?.type === "cmd" && peek().val === "right") {
            next();
            const d2 = next();
            close = d2 ? (d2.val === "." ? "" : SYMBOLS[d2.val] || d2.val) : ")";
          }
          return `<mrow>${open ? `<mo stretchy="true">${esc(open)}</mo>` : ""}${inner}${close ? `<mo stretchy="true">${esc(close)}</mo>` : ""}</mrow>`;
        }
        if (cmd === "begin") {
          const env = readRawTextGroup();
          return parseMatrixEnv(env);
        }
        if (cmd === "underbrace" || cmd === "overbrace") {
          const body = readArg();
          const brace = cmd === "underbrace" ? "⏟" : "⏞";
          const tag = cmd === "underbrace" ? "munder" : "mover";
          return `<${tag}>${body}<mo stretchy="true">${brace}</mo></${tag}>`;
        }
        if (ACCENTS[cmd]) {
          const base = readArg();
          return `<mover accent="true">${base}<mo>${ACCENTS[cmd]}</mo></mover>`;
        }
        if (BIG_OPS[cmd]) {
          return `<mo largeop="true" movablelimits="true">${BIG_OPS[cmd]}</mo>`;
        }
        if (LIMIT_FUNCS.has(cmd)) {
          return `<mo movablelimits="true">${esc(cmd)}</mo>`;
        }
        if (ROMAN_FUNCS.has(cmd)) {
          return `<mi mathvariant="normal">${esc(cmd)}</mi>`;
        }
        if (GREEK[cmd]) {
          const isUpper = cmd[0] === cmd[0].toUpperCase();
          return `<mi${isUpper ? ' mathvariant="normal"' : ""}>${GREEK[cmd]}</mi>`;
        }
        if (SYMBOLS[cmd]) {
          return `<mo>${esc(SYMBOLS[cmd])}</mo>`;
        }
        if (SPACES[cmd]) {
          return `<mspace width="${SPACES[cmd]}"/>`;
        }
        if (cmd === "displaystyle" || cmd === "textstyle" || cmd === "scriptstyle" || cmd === "limits" || cmd === "nolimits") {
          return "";
        }
        return `<mi mathvariant="normal">${esc(cmd)}</mi>`;
      }
      return "";
    }

    function parseScripted() {
      const startToken = peek();
      const isLimitOp =
        startToken?.type === "cmd" &&
        (Boolean(BIG_OPS[startToken.val]) || LIMIT_FUNCS.has(startToken.val) || startToken.val === "underbrace" || startToken.val === "overbrace");
      const base = parseAtom();
      let sub = null, sup = null;
      while (peek() && (peek().type === "_" || peek().type === "^")) {
        const kind = next().type;
        const arg = readArg();
        if (kind === "_") sub = arg;
        else sup = arg;
      }
      if (!sub && !sup) return base;
      if (isLimitOp && display) {
        if (sub && sup) return `<munderover>${base}${sub}${sup}</munderover>`;
        if (sub) return `<munder>${base}${sub}</munder>`;
        return `<mover>${base}${sup}</mover>`;
      }
      if (sub && sup) return `<msubsup>${base}${sub}${sup}</msubsup>`;
      if (sub) return `<msub>${base}${sub}</msub>`;
      return `<msup>${base}${sup}</msup>`;
    }

    function parseExpr(stopTypes = []) {
      const out = [];
      while (pos < tokens.length) {
        const t = peek();
        if (stopTypes.includes(t.type)) break;
        if (t.type === "cmd" && stopTypes.includes(t.val)) break;
        if (t.type === "nl") {
          next();
          out.push(`<mspace width="1.2em"/>`);
          continue;
        }
        const piece = parseScripted();
        if (piece) out.push(piece);
      }
      return out.length === 1 ? out[0] : `<mrow>${out.join("")}</mrow>`;
    }

    const body = parseExpr([]);
    return `<math xmlns="http://www.w3.org/1998/Math/MathML" display="${display ? "block" : "inline"}">${body}</math>`;
  }

  function render(tex, display = false) {
    let clean = String(tex || "").trim();
    if (!clean) return "";
    if (clean.startsWith("$$") && clean.endsWith("$$") && clean.length > 4) clean = clean.slice(2, -2).trim();
    else if (clean.startsWith("\\[") && clean.endsWith("\\]") && clean.length > 4) clean = clean.slice(2, -2).trim();
    else if (clean.startsWith("\\(") && clean.endsWith("\\)") && clean.length > 4) clean = clean.slice(2, -2).trim();
    else if (clean.startsWith("$") && clean.endsWith("$") && clean.length > 2 && !clean.slice(1, -1).includes("$")) clean = clean.slice(1, -1).trim();
    try {
      return parseToMathML(clean, display);
    } catch {
      return `<code>${esc(clean)}</code>`;
    }
  }

  globalThis.FinMath = Object.freeze({ render });
})();
