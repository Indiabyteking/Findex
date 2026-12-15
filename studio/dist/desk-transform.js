/* Findex Composable Data Cleaning, Filtering, Expression & Panel Transform Engine.
 * Pure JS, zero-dependency, CSP-safe (no eval/Function), deterministic and auditable. */
(() => {
  "use strict";
  const D = FinData;
  const finite = Number.isFinite;
  const blockSize = 2048;

  function quantile(sorted, p) {
    if (!sorted.length) return NaN;
    const pos = (sorted.length - 1) * p;
    const lo = Math.floor(pos);
    return sorted[lo] + (sorted[Math.ceil(pos)] - sorted[lo]) * (pos - lo);
  }

  function isZeroPaddedCode(s) {
    return /^0\d+$/.test(s);
  }

  function cellValue(raw) {
    if (D.isMissing(raw)) return null;
    const s = String(raw).trim();
    if (isZeroPaddedCode(s)) return s;
    const n = D.asNum(s);
    return finite(n) ? n : s;
  }

  function toNum(v) {
    if (v === null || v === undefined || v === "") return NaN;
    if (typeof v === "number") return v;
    if (typeof v === "boolean") return v ? 1 : 0;
    return D.asNum(v);
  }

  function toBool(v) {
    if (v === null || v === undefined || v === false || v === 0 || v === "") return false;
    return true;
  }

  function toCellString(v) {
    if (v === null || v === undefined) return "";
    if (typeof v === "boolean") return v ? "1" : "0";
    if (typeof v === "number") return finite(v) ? String(Object.is(v, -0) ? 0 : v) : "";
    return String(v);
  }

  function equalsVal(a, b) {
    if (a === null || b === null) return a === b;
    if (typeof a === "number" && typeof b === "number") return a === b;
    if (typeof a === "boolean" && typeof b === "boolean") return a === b;
    if (typeof a === "number" || typeof b === "number") {
      const na = toNum(a), nb = toNum(b);
      if (finite(na) && finite(nb)) return na === nb;
    }
    return String(a).trim() === String(b).trim();
  }

  function compareVal(a, b) {
    if (a === null || b === null) return NaN;
    const na = toNum(a), nb = toNum(b);
    if (finite(na) && finite(nb)) return na < nb ? -1 : na > nb ? 1 : 0;
    const sa = String(a), sb = String(b);
    return sa < sb ? -1 : sa > sb ? 1 : 0;
  }

  /* ==================== SAFE EXPRESSION PARSER (NO eval / Function) ==================== */
  const FUNCS = {
    ln: ([x]) => { const n = toNum(x); return n > 0 ? Math.log(n) : null; },
    log: ([x, base]) => { const n = toNum(x); if (!(n > 0)) return null; if (base == null) return Math.log(n); const b = toNum(base); return b > 0 && b !== 1 ? Math.log(n) / Math.log(b) : null; },
    log10: ([x]) => { const n = toNum(x); return n > 0 ? Math.log10(n) : null; },
    exp: ([x]) => { const n = toNum(x); const r = finite(n) ? Math.exp(n) : NaN; return finite(r) ? r : null; },
    sqrt: ([x]) => { const n = toNum(x); return n >= 0 ? Math.sqrt(n) : null; },
    abs: ([x]) => { const n = toNum(x); return finite(n) ? Math.abs(n) : null; },
    sign: ([x]) => { const n = toNum(x); return finite(n) ? Math.sign(n) : null; },
    floor: ([x]) => { const n = toNum(x); return finite(n) ? Math.floor(n) : null; },
    ceil: ([x]) => { const n = toNum(x); return finite(n) ? Math.ceil(n) : null; },
    round: ([x, d]) => { const n = toNum(x); if (!finite(n)) return null; const p = d == null ? 0 : Math.max(0, Math.min(12, Math.trunc(toNum(d) || 0))); const f = 10 ** p; return Math.round(n * f) / f; },
    min: (args) => { const nums = args.map(toNum).filter(finite); return nums.length ? Math.min(...nums) : null; },
    max: (args) => { const nums = args.map(toNum).filter(finite); return nums.length ? Math.max(...nums) : null; },
    if: ([c, a, b]) => (toBool(c) ? (a ?? null) : (b ?? null)),
    isna: ([x]) => x === null || x === undefined || x === "",
    notna: ([x]) => x !== null && x !== undefined && x !== "",
    coalesce: (args) => { for (const v of args) if (v !== null && v !== undefined && v !== "") return v; return null; },
    between: ([x, lo, hi]) => { const n = toNum(x), a = toNum(lo), b = toNum(hi); return finite(n) && finite(a) && finite(b) ? n >= a && n <= b : false; },
    num: ([x]) => { const n = toNum(x); return finite(n) ? n : null; },
    str: ([x]) => (x === null || x === undefined ? "" : String(x)),
    trim: ([x]) => (x === null ? null : String(x).trim()),
    lower: ([x]) => (x === null ? null : String(x).toLowerCase()),
    upper: ([x]) => (x === null ? null : String(x).toUpperCase()),
    len: ([x]) => (x === null ? 0 : String(x).length),
    substr: ([x, start, length]) => {
      if (x === null) return null;
      const s = String(x), st = Math.trunc(toNum(start) || 0);
      if (length == null) return s.slice(st);
      const ln = Math.max(0, Math.trunc(toNum(length) || 0));
      return st < 0 ? s.slice(st, st + ln === 0 ? undefined : st + ln) : s.slice(st, st + ln);
    },
    slice: ([x, start, end]) => (x === null ? null : String(x).slice(Math.trunc(toNum(start) || 0), end == null ? undefined : Math.trunc(toNum(end)))),
    padLeft: ([x, width, ch]) => (x === null ? null : String(x).padStart(Math.max(0, Math.min(64, Math.trunc(toNum(width) || 0))), ch == null ? "0" : String(ch))),
    zfill: ([x, width]) => (x === null ? null : String(x).replace(/\.0+$/, "").padStart(Math.max(0, Math.min(64, Math.trunc(toNum(width) || 0))), "0")),
    stock6: ([x]) => (x === null ? null : FinStore.normalizeKeyPart(x, "stock6")),
    replace: ([x, from, to]) => (x === null ? null : String(x).replaceAll(String(from ?? ""), String(to ?? ""))),
    concat: (args) => args.map(v => (v === null || v === undefined ? "" : String(v))).join(""),
    contains: ([x, sub]) => (x === null ? false : String(x).includes(String(sub ?? ""))),
    startsWith: ([x, pre]) => (x === null ? false : String(x).startsWith(String(pre ?? ""))),
    endsWith: ([x, suf]) => (x === null ? false : String(x).endsWith(String(suf ?? ""))),
  };

  function tokenize(source) {
    const s = String(source || "");
    if (!s.trim() || s.length > 800) throw Error("表达式为空或过长（上限 800 字符）。");
    const tokens = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === "[") {
        let j = i + 1, name = "";
        while (j < s.length && s[j] !== "]") {
          if (s[j] === "\\" && j + 1 < s.length) { name += s[j + 1]; j += 2; }
          else { name += s[j]; j++; }
        }
        if (j >= s.length) throw Error("字段引用缺少闭合的 ]。");
        tokens.push({ t: "col", v: name });
        i = j + 1; continue;
      }
      if (c === '"' || c === "'") {
        const q = c; let j = i + 1, val = "";
        while (j < s.length && s[j] !== q) {
          if (s[j] === "\\" && j + 1 < s.length) {
            const nxt = s[j + 1];
            val += nxt === "n" ? "\n" : nxt === "t" ? "\t" : nxt;
            j += 2;
          } else { val += s[j]; j++; }
        }
        if (j >= s.length) throw Error("字符串缺少闭合引号。");
        tokens.push({ t: "str", v: val });
        i = j + 1; continue;
      }
      const numMatch = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(s.slice(i));
      if (numMatch) {
        tokens.push({ t: "num", v: Number(numMatch[0]) });
        i += numMatch[0].length; continue;
      }
      if (c === ".") {
        // Stata-style missing literal `.` (e.g. `Vtr != .`)
        tokens.push({ t: "id", v: "null" }); i++; continue;
      }
      const two = s.slice(i, i + 2);
      if (["&&", "||", "==", "!=", "<=", ">=", "<>"].includes(two)) {
        tokens.push({ t: "op", v: two === "<>" ? "!=" : two }); i += 2; continue;
      }
      if (c === "=") {
        tokens.push({ t: "op", v: "==" }); i++; continue;
      }
      if ("+-*/%^!<>?:(),".includes(c)) {
        tokens.push({ t: "op", v: c }); i++; continue;
      }
      const idMatch = /^[\p{L}_$][\p{L}\p{N}_$.]*/u.exec(s.slice(i));
      if (idMatch) {
        tokens.push({ t: "id", v: idMatch[0] });
        i += idMatch[0].length; continue;
      }
      throw Error("表达式包含无法识别的字符：" + c);
    }
    return tokens;
  }

  function compileExpr(source, colMap) {
    const rawTokens = tokenize(source);
    // Normalize SQL/Python logical keywords (and/or/not/is null/is not null) unless they match an actual column name
    const tokens = [];
    for (let i = 0; i < rawTokens.length; i++) {
      const tk = rawTokens[i];
      if (tk.t === "id" && !colMap.has(tk.v)) {
        const low = tk.v.toLowerCase();
        if (low === "and") { tokens.push({ t: "op", v: "&&" }); continue; }
        if (low === "or") { tokens.push({ t: "op", v: "||" }); continue; }
        if (low === "not") { tokens.push({ t: "op", v: "!" }); continue; }
        if (low === "is") {
          const n1 = rawTokens[i + 1], n2 = rawTokens[i + 2];
          if (n1?.t === "id" && n1.v.toLowerCase() === "not" && n2?.t === "id" && ["null", "na", "nan", "none"].includes(n2.v.toLowerCase())) {
            tokens.push({ t: "op", v: "!=" }, { t: "id", v: "null" }); i += 2; continue;
          }
          if (n1?.t === "id" && ["null", "na", "nan", "none"].includes(n1.v.toLowerCase())) {
            tokens.push({ t: "op", v: "==" }, { t: "id", v: "null" }); i += 1; continue;
          }
        }
      }
      tokens.push(tk);
    }
    let pos = 0;
    const peek = () => tokens[pos];
    const next = () => tokens[pos++];
    const expect = (v) => { const tk = next(); if (!tk || tk.t !== "op" || tk.v !== v) throw Error("表达式缺少 " + v); };

    function parseTernary() {
      const cond = parseOr();
      if (peek()?.t === "op" && peek().v === "?") {
        next();
        const yes = parseTernary();
        expect(":");
        const no = parseTernary();
        return row => (toBool(cond(row)) ? yes(row) : no(row));
      }
      return cond;
    }
    function parseOr() {
      let left = parseAnd();
      while (peek()?.t === "op" && peek().v === "||") {
        next(); const right = parseAnd(); const l = left;
        left = row => toBool(l(row)) || toBool(right(row));
      }
      return left;
    }
    function parseAnd() {
      let left = parseEq();
      while (peek()?.t === "op" && peek().v === "&&") {
        next(); const right = parseEq(); const l = left;
        left = row => toBool(l(row)) && toBool(right(row));
      }
      return left;
    }
    function parseEq() {
      let left = parseRel();
      while (peek()?.t === "op" && (peek().v === "==" || peek().v === "!=")) {
        const op = next().v; const right = parseRel(); const l = left;
        left = row => { const eq = equalsVal(l(row), right(row)); return op === "==" ? eq : !eq; };
      }
      return left;
    }
    function parseRel() {
      let left = parseAdd();
      while (peek()?.t === "op" && ["<", "<=", ">", ">="].includes(peek().v)) {
        const op = next().v; const right = parseAdd(); const l = left;
        left = row => {
          const cmp = compareVal(l(row), right(row));
          if (!finite(cmp)) return false;
          return op === "<" ? cmp < 0 : op === "<=" ? cmp <= 0 : op === ">" ? cmp > 0 : cmp >= 0;
        };
      }
      return left;
    }
    function parseAdd() {
      let left = parseMul();
      while (peek()?.t === "op" && (peek().v === "+" || peek().v === "-")) {
        const op = next().v; const right = parseMul(); const l = left;
        left = op === "+"
          ? row => {
              const a = l(row), b = right(row);
              if (a === null || b === null) return null;
              if (typeof a === "string" || typeof b === "string") return String(a) + String(b);
              const r = toNum(a) + toNum(b);
              return finite(r) ? r : null;
            }
          : row => {
              const a = toNum(l(row)), b = toNum(right(row));
              const r = a - b;
              return finite(r) ? r : null;
            };
      }
      return left;
    }
    function parseMul() {
      let left = parseUnary();
      while (peek()?.t === "op" && ["*", "/", "%"].includes(peek().v)) {
        const op = next().v; const right = parseUnary(); const l = left;
        left = row => {
          const a = toNum(l(row)), b = toNum(right(row));
          if (!finite(a) || !finite(b)) return null;
          if ((op === "/" || op === "%") && b === 0) return null;
          const r = op === "*" ? a * b : op === "/" ? a / b : a % b;
          return finite(r) ? r : null;
        };
      }
      return left;
    }
    function parseUnary() {
      if (peek()?.t === "op" && ["!", "-", "+"].includes(peek().v)) {
        const op = next().v; const operand = parseUnary();
        if (op === "!") return row => !toBool(operand(row));
        if (op === "-") return row => { const n = toNum(operand(row)); return finite(n) ? -n : null; };
        return row => { const n = toNum(operand(row)); return finite(n) ? n : null; };
      }
      return parsePow();
    }
    function parsePow() {
      let left = parsePrimary();
      if (peek()?.t === "op" && peek().v === "^") {
        next(); const right = parseUnary(); const l = left;
        return row => {
          const a = toNum(l(row)), b = toNum(right(row));
          if (!finite(a) || !finite(b)) return null;
          const r = a ** b;
          return finite(r) ? r : null;
        };
      }
      return left;
    }
    function parsePrimary() {
      const tk = next();
      if (!tk) throw Error("表达式意外结束。");
      if (tk.t === "num" || tk.t === "str") return () => tk.v;
      if (tk.t === "col") {
        const idx = colMap.get(tk.v);
        if (idx === undefined) throw Error("表达式引用了不存在的字段：" + tk.v);
        return row => cellValue(row[idx]);
      }
      if (tk.t === "op" && tk.v === "(") {
        const inner = parseTernary();
        expect(")");
        return inner;
      }
      if (tk.t === "id") {
        if (peek()?.t === "op" && peek().v === "(") {
          const fn = FUNCS[tk.v] || FUNCS[tk.v.toLowerCase()];
          if (!fn) throw Error("未知函数：" + tk.v + "。可用函数：" + Object.keys(FUNCS).join(", "));
          next();
          const args = [];
          if (!(peek()?.t === "op" && peek().v === ")")) {
            do { args.push(parseTernary()); } while (peek()?.t === "op" && peek().v === "," && next());
          }
          expect(")");
          return row => fn(args.map(a => a(row)));
        }
        if (colMap.has(tk.v)) {
          const idx = colMap.get(tk.v);
          return row => cellValue(row[idx]);
        }
        const low = tk.v.toLowerCase();
        if (low === "true") return () => true;
        if (low === "false") return () => false;
        if (low === "null" || low === "na" || low === "nan") return () => null;
        throw Error("表达式引用了不存在的字段：" + tk.v + "（含特殊字符的字段名请用 [字段名]）。");
      }
      throw Error("表达式语法错误：" + tk.v);
    }

    const fn = parseTernary();
    if (pos !== tokens.length) throw Error("表达式存在多余记号：" + tokens[pos].v);
    return fn;
  }

  /* ==================== COMPOUND WHERE FILTER ==================== */
  const WHERE_OPS = new Set(["eq", "ne", "gt", "gte", "lt", "lte", "in", "notIn", "between", "isMissing", "notMissing", "contains", "notContains", "startsWith", "endsWith", "regex"]);
  const WHERE_OP_ALIASES = Object.freeze({
    eq: "eq", $eq: "eq", "==": "eq", "=": "eq", is: "eq",
    ne: "ne", $ne: "ne", neq: "ne", $neq: "ne", "!=": "ne", "<>": "ne",
    gt: "gt", $gt: "gt", ">": "gt",
    gte: "gte", $gte: "gte", ge: "gte", $ge: "gte", ">=": "gte",
    lt: "lt", $lt: "lt", "<": "lt",
    lte: "lte", $lte: "lte", le: "lte", $le: "lte", "<=": "lte",
    in: "in", $in: "in",
    notin: "notIn", notIn: "notIn", $nin: "notIn", nin: "notIn", not_in: "notIn", $notin: "notIn",
    between: "between", $between: "between", range: "between",
    ismissing: "isMissing", isMissing: "isMissing", isnull: "isMissing", isNull: "isMissing", is_null: "isMissing", is_missing: "isMissing",
    notmissing: "notMissing", notMissing: "notMissing", notnull: "notMissing", notNull: "notMissing", not_null: "notMissing", not_missing: "notMissing",
    contains: "contains", $contains: "contains",
    notcontains: "notContains", notContains: "notContains", not_contains: "notContains",
    startswith: "startsWith", startsWith: "startsWith", starts_with: "startsWith",
    endswith: "endsWith", endsWith: "endsWith", ends_with: "endsWith",
    regex: "regex", $regex: "regex", match: "regex",
  });

  function normalizeWhereOp(rawOp) {
    if (typeof rawOp !== "string") return "";
    const trimmed = rawOp.trim();
    return WHERE_OP_ALIASES[trimmed] || WHERE_OP_ALIASES[trimmed.toLowerCase()] || trimmed;
  }

  function compileWhere(where, columns) {
    const colMap = new Map(columns.map((c, i) => [c, i]));
    function compileColumnSpec(colKey, spec) {
      if (!colMap.has(colKey)) throw Error("筛选字段不存在：" + String(colKey));
      if (spec === null || spec === undefined) return build({ column: colKey, op: "isMissing" });
      if (typeof spec === "number" || typeof spec === "string" || typeof spec === "boolean") {
        return build({ column: colKey, op: "eq", value: spec });
      }
      if (Array.isArray(spec)) return build({ column: colKey, op: "in", value: spec });
      if (typeof spec !== "object") throw Error("筛选条件格式无效：" + String(colKey));
      const ignoreCase = Boolean(spec.ignoreCase || (typeof spec.$options === "string" && spec.$options.includes("i")));
      const opEntries = Object.entries(spec).filter(([k]) => k !== "ignoreCase" && k !== "$options");
      if (!opEntries.length) throw Error("筛选条件对象缺少运算符：" + String(colKey));
      const fns = opEntries.map(([rawOp, opVal]) => {
        let normOp = normalizeWhereOp(rawOp);
        if (!WHERE_OPS.has(normOp)) throw Error("不支持的筛选运算符：" + String(rawOp));
        if (normOp === "isMissing" && opVal === false) normOp = "notMissing";
        else if (normOp === "notMissing" && opVal === false) normOp = "isMissing";
        return build({ column: colKey, op: normOp, value: opVal, ...(ignoreCase ? { ignoreCase: true } : {}) });
      });
      return fns.length === 1 ? fns[0] : (row => fns.every(f => f(row)));
    }
    function build(node) {
      if (!node) return () => true;
      if (typeof node === "string") {
        const fn = compileExpr(node, colMap);
        return row => toBool(fn(row));
      }
      if (Array.isArray(node)) {
        const fns = node.map(build);
        return row => fns.every(f => f(row));
      }
      if (typeof node !== "object") throw Error("筛选条件格式无效。");
      const keys = Object.keys(node);
      if (!keys.length) return () => true;

      // Pure single-combinator / expression forms
      if (keys.length === 1) {
        if (typeof node.expr === "string" && !colMap.has("expr")) {
          const fn = compileExpr(node.expr, colMap);
          return row => toBool(fn(row));
        }
        if ((Array.isArray(node.and) && !colMap.has("and")) || Array.isArray(node.$and)) {
          const fns = (node.and || node.$and).map(build);
          return row => fns.every(f => f(row));
        }
        if ((Array.isArray(node.or) && !colMap.has("or")) || Array.isArray(node.$or)) {
          const fns = (node.or || node.$or).map(build);
          return row => fns.some(f => f(row));
        }
        if ((node.not && !colMap.has("not")) || node.$not) {
          const inner = build(node.not || node.$not);
          return row => !inner(row);
        }
      }

      // Canonical { column, op, value } form
      const isCanonical = (Object.hasOwn(node, "column") && Object.hasOwn(node, "op"))
        || (Object.hasOwn(node, "column") && !colMap.has("column"));
      if (!isCanonical) {
        // Object shorthand: { is_finance: 0, is_st: 0, revenue: { gt: 0 }, year: { gte: 2015, lte: 2024 }, industry: { nin: ["J66", "J67"] } }
        const fns = [];
        for (const [k, v] of Object.entries(node)) {
          if (k === "expr" && typeof v === "string" && !colMap.has(k)) {
            const fn = compileExpr(v, colMap);
            fns.push(row => toBool(fn(row)));
          } else if ((k === "and" || k === "$and") && Array.isArray(v) && !colMap.has(k)) {
            const sub = v.map(build);
            fns.push(row => sub.every(f => f(row)));
          } else if ((k === "or" || k === "$or") && Array.isArray(v) && !colMap.has(k)) {
            const sub = v.map(build);
            fns.push(row => sub.some(f => f(row)));
          } else if ((k === "not" || k === "$not") && v && !colMap.has(k)) {
            const inner = build(v);
            fns.push(row => !inner(row));
          } else {
            fns.push(compileColumnSpec(k, v));
          }
        }
        return fns.length === 1 ? fns[0] : (row => fns.every(f => f(row)));
      }

      const { column, op: rawOp, value } = node;
      const idx = colMap.get(column);
      if (idx === undefined) throw Error("筛选字段不存在：" + String(column));
      const op = normalizeWhereOp(rawOp);
      if (!WHERE_OPS.has(op)) throw Error("不支持的筛选运算符：" + String(rawOp));
      if (op === "isMissing") return row => D.isMissing(row[idx]);
      if (op === "notMissing") return row => !D.isMissing(row[idx]);
      if (op === "in" || op === "notIn") {
        if (!Array.isArray(value)) throw Error(op + " 需要数组 value。");
        const strSet = new Set(value.map(v => String(v ?? "").trim()));
        const numSet = new Set(value.filter(v => typeof v === "number" && finite(v)));
        return row => {
          const raw = row[idx];
          if (D.isMissing(raw)) return op === "notIn";
          const s = String(raw).trim();
          const n = D.asNum(s);
          const hit = strSet.has(s) || (finite(n) && numSet.has(n));
          return op === "in" ? hit : !hit;
        };
      }
      if (op === "between") {
        if (!Array.isArray(value) || value.length !== 2) throw Error("between 需要 [下界, 上界]。");
        const lo = D.asNum(value[0]), hi = D.asNum(value[1]);
        if (!finite(lo) || !finite(hi)) throw Error("between 边界须为有效数值。");
        return row => { const n = D.asNum(row[idx]); return finite(n) && n >= lo && n <= hi; };
      }
      if (op === "regex") {
        const pat = String(value ?? "");
        if (!pat || pat.length > 200) throw Error("正则表达式须为 1–200 字符。");
        let rx;
        try { rx = new RegExp(pat, node.ignoreCase ? "i" : ""); } catch { throw Error("无效正则表达式：" + pat); }
        return row => !D.isMissing(row[idx]) && rx.test(String(row[idx]));
      }
      if (op === "contains" || op === "notContains" || op === "startsWith" || op === "endsWith") {
        const needle = String(value ?? "");
        const lc = Boolean(node.ignoreCase);
        const target = lc ? needle.toLowerCase() : needle;
        return row => {
          const raw = D.isMissing(row[idx]) ? "" : String(row[idx]);
          const hay = lc ? raw.toLowerCase() : raw;
          if (op === "contains") return hay.includes(target);
          if (op === "notContains") return !hay.includes(target);
          if (op === "startsWith") return hay.startsWith(target);
          return hay.endsWith(target);
        };
      }
      if (op === "eq" || op === "ne") {
        if (value === null || value === undefined || value === "") {
          return row => (op === "eq" ? D.isMissing(row[idx]) : !D.isMissing(row[idx]));
        }
        if (typeof value === "boolean") {
          return row => {
            const raw = row[idx];
            if (D.isMissing(raw)) return op === "ne";
            const s = String(raw).trim().toLowerCase();
            const n = D.asNum(s);
            const truthy = s === "true" || s === "yes" || n === 1;
            const falsy = s === "false" || s === "no" || n === 0;
            const eq = value ? truthy : falsy;
            return op === "eq" ? eq : !eq;
          };
        }
        const isNumTarget = typeof value === "number" && finite(value);
        const targetStr = String(value).trim();
        return row => {
          const raw = row[idx];
          if (D.isMissing(raw)) return op === "ne";
          const s = String(raw).trim();
          const eq = isNumTarget ? D.asNum(s) === value : s === targetStr;
          return op === "eq" ? eq : !eq;
        };
      }
      // gt, gte, lt, lte
      if (value == null) throw Error(op + " 需要比较值 value。");
      const numTarget = D.asNum(value);
      const strTarget = String(value).trim();
      return row => {
        const raw = row[idx];
        if (D.isMissing(raw)) return false;
        const n = D.asNum(raw);
        if (finite(n) && finite(numTarget)) {
          return op === "gt" ? n > numTarget : op === "gte" ? n >= numTarget : op === "lt" ? n < numTarget : n <= numTarget;
        }
        const s = String(raw).trim();
        return op === "gt" ? s > strTarget : op === "gte" ? s >= strTarget : op === "lt" ? s < strTarget : s <= strTarget;
      };
    }
    return build(where);
  }

  /* ==================== COMPOSABLE PIPELINE ==================== */
  const ID_LIKE_RX = /^(?:stkcd|code|stock_?code|secu_?code|firm_?id|company_?id|entity_?id|id|year|fyear|yr|股票代码|证券代码|企业代码|公司代码|年份|年度|会计年度|所属城市代码|城市代码|所属省份代码|省份代码|行业代码.*|试点时间)$/i;

  function isBinaryCol(rows, idx) {
    let seen = 0;
    for (let i = 0; i < rows.length; i++) {
      const v = rows[i][idx];
      if (D.isMissing(v)) continue;
      seen++;
      const n = D.asNum(v);
      if (n !== 0 && n !== 1) return false;
    }
    return seen > 0;
  }

  function isContinuousNumeric(rows, idx, colName) {
    if (ID_LIKE_RX.test(colName)) return false;
    let valid = 0, ints = 0, min = Infinity, max = -Infinity;
    const uniq = new Set();
    for (let i = 0; i < rows.length; i++) {
      const v = rows[i][idx];
      if (D.isMissing(v)) continue;
      const s = String(v).trim();
      if (isZeroPaddedCode(s)) return false;
      const n = D.asNum(s);
      if (!finite(n)) return false;
      valid++;
      if (Number.isInteger(n)) ints++;
      if (n < min) min = n;
      if (n > max) max = n;
      if (uniq.size <= 105) uniq.add(n);
    }
    if (valid < 10) return false;
    // Skip binary 0/1 and year-like integer columns
    if (uniq.size <= 2 && min >= 0 && max <= 1) return false;
    if (ints === valid && min >= 1900 && max <= 2100 && uniq.size <= 100) return false;
    return uniq.size > 2;
  }

  function findDuplicateColumns(columns, rows, { exclude = new Set(), includeBinary = false } = {}) {
    // Fast sample fingerprint, then exact full verification
    const probe = Math.min(rows.length, 60);
    const groups = new Map();
    for (let j = 0; j < columns.length; j++) {
      const parts = [];
      let nonEmpty = 0;
      for (let i = 0; i < probe; i++) {
        const v = String(rows[i][j] ?? "").trim();
        if (!D.isMissing(v)) nonEmpty++;
        parts.push(v);
      }
      if (!nonEmpty && rows.length > probe) {
        // Sample later rows too so sparse columns don't falsely collide with empty columns
        const step = Math.max(1, Math.floor(rows.length / 40));
        for (let i = probe; i < rows.length; i += step) parts.push(String(rows[i][j] ?? "").trim());
      }
      const sig = parts.join("\x1f");
      if (!groups.has(sig)) groups.set(sig, []);
      groups.get(sig).push(j);
    }
    const toDrop = new Set();
    const pairs = [];
    for (const idxs of groups.values()) {
      if (idxs.length < 2) continue;
      const kept = [];
      for (const j of idxs) {
        if (exclude.has(columns[j]) || (!includeBinary && isBinaryCol(rows, j))) {
          kept.push(j); continue;
        }
        let dupOf = -1;
        for (const k of kept) {
          let same = true;
          for (let i = 0; i < rows.length; i++) {
            const a = String(rows[i][k] ?? "").trim(), b = String(rows[i][j] ?? "").trim();
            if (a !== b) {
              const na = D.asNum(a), nb = D.asNum(b);
              if (!(finite(na) && finite(nb) && Math.abs(na - nb) <= 1e-12 * Math.max(1, Math.abs(na)))) {
                same = false; break;
              }
            }
          }
          if (same) { dupOf = k; break; }
        }
        if (dupOf >= 0) {
          toDrop.add(j);
          pairs.push(columns[j] + " == " + columns[dupOf]);
        } else {
          kept.push(j);
        }
      }
    }
    return { toDrop, pairs };
  }

  async function apply(entry, plan = {}, { signal, progress } = {}) {
    const steps = Array.isArray(plan.steps) ? plan.steps : [];
    if (!steps.length || steps.length > 30) throw Error("请提供 1 至 30 个清洗或变换步骤（steps）。");
    let columns = [...entry.columns];
    const labels = Object.assign(Object.create(null), entry.meta?.labels || {});
    let rows = [];
    for await (const batch of FinStore.blocks(entry)) {
      signal?.throwIfAborted();
      for (const r of batch) rows.push(r.slice());
    }
    const inputRows = rows.length, inputColumns = columns.length;
    const audit = [];

    const colIdx = (c) => {
      const i = columns.indexOf(c);
      if (i < 0) throw Error("表中不存在字段：" + String(c));
      return i;
    };

    for (let sIdx = 0; sIdx < steps.length; sIdx++) {
      signal?.throwIfAborted();
      const step = steps[sIdx];
      if (!step || typeof step !== "object" || !step.op) throw Error("第 " + (sIdx + 1) + " 步缺少 op。");
      progress?.("数据清洗 " + (sIdx + 1) + "/" + steps.length + " · " + step.op);
      const rowsBefore = rows.length, colsBefore = columns.length;
      let changedCells = 0, detail = {};

      switch (step.op) {
        case "dropColumns": {
          const dropSet = new Set();
          if (Array.isArray(step.columns)) {
            for (const c of step.columns) {
              const i = columns.indexOf(c);
              if (i >= 0) dropSet.add(i);
            }
          }
          const autoEmpty = [], autoConst = [], autoDup = [];
          if (step.empty || step.constant || step.minValid != null) {
            const minValid = step.minValid != null ? Math.max(0, Number(step.minValid)) : (step.empty ? 2 : 0);
            for (let j = 0; j < columns.length; j++) {
              if (dropSet.has(j)) continue;
              let valid = 0; const uniq = new Set();
              for (let i = 0; i < rows.length; i++) {
                const v = rows[i][j];
                if (!D.isMissing(v)) { valid++; if (uniq.size < 3) uniq.add(String(v).trim()); }
              }
              if ((step.empty || step.minValid != null) && valid < minValid) { dropSet.add(j); autoEmpty.push(columns[j]); }
              else if (step.constant && valid > 0 && uniq.size <= 1) { dropSet.add(j); autoConst.push(columns[j]); }
            }
          }
          if (step.duplicates) {
            const exclude = new Set(Array.isArray(step.exclude || step.preserve) ? (step.exclude || step.preserve) : []);
            const dup = findDuplicateColumns(columns, rows, { exclude, includeBinary: Boolean(step.includeBinary) });
            for (const j of dup.toDrop) dropSet.add(j);
            autoDup.push(...dup.pairs);
          }
          if (dropSet.size) {
            const keepIdx = columns.map((_, j) => j).filter(j => !dropSet.has(j));
            if (!keepIdx.length) throw Error("dropColumns 不能删除全部字段。");
            const droppedNames = [...dropSet].sort((a, b) => a - b).map(j => columns[j]);
            columns = keepIdx.map(j => columns[j]);
            rows = rows.map(r => keepIdx.map(j => r[j]));
            detail = { dropped: droppedNames, ...(autoEmpty.length ? { emptyOrSparse: autoEmpty } : {}), ...(autoConst.length ? { constant: autoConst } : {}), ...(autoDup.length ? { duplicates: autoDup } : {}) };
          } else {
            detail = { dropped: [] };
          }
          break;
        }
        case "keepColumns": {
          if (!Array.isArray(step.columns) || !step.columns.length) throw Error("keepColumns 需要非空字段列表 columns。");
          const unique = [...new Set(step.columns)];
          const keepIdx = unique.map(colIdx);
          columns = keepIdx.map(j => columns[j]);
          rows = rows.map(r => keepIdx.map(j => r[j]));
          detail = { kept: columns.length };
          break;
        }
        case "rename": {
          const map = step.map && typeof step.map === "object" ? step.map : null;
          if (!map) throw Error("rename 需要 map 对象 {旧名: 新名}。");
          const renamed = [];
          const nextCols = columns.map(c => {
            if (Object.hasOwn(map, c)) {
              const target = String(map[c] || "").trim();
              if (!target) throw Error("新列名不能为空。");
              renamed.push(c + " -> " + target);
              if (labels[c] && !labels[target]) labels[target] = labels[c];
              return target;
            }
            return c;
          });
          if (new Set(nextCols).size !== nextCols.length) throw Error("rename 后存在重复列名。");
          columns = nextCols;
          detail = { renamed };
          break;
        }
        case "filter": {
          const pred = compileWhere(step.where ?? step.condition ?? (step.expr ? { expr: step.expr } : null), columns);
          rows = rows.filter(pred);
          detail = { kept: rows.length, dropped: rowsBefore - rows.length };
          break;
        }
        case "dropMissing": {
          if (!Array.isArray(step.columns) || !step.columns.length) throw Error("dropMissing 需要字段列表 columns。");
          const idxs = step.columns.map(colIdx);
          const numOnly = Boolean(step.numericOnly);
          rows = rows.filter(r => idxs.every(j => numOnly ? finite(D.asNum(r[j])) : !D.isMissing(r[j])));
          detail = { columns: step.columns, dropped: rowsBefore - rows.length };
          break;
        }
        case "deduplicate": {
          const keep = step.keep || "first";
          if (!["first", "last", "mostComplete"].includes(keep)) throw Error("deduplicate.keep 须为 first、last 或 mostComplete。");
          const idxs = Array.isArray(step.keys) && step.keys.length ? step.keys.map(colIdx) : null;
          const seen = new Map();
          const out = [];
          const score = r => { let n = 0; for (let j = 0; j < r.length; j++) if (!D.isMissing(r[j])) n++; return n; };
          for (let i = 0; i < rows.length; i++) {
            const r = rows[i];
            const k = idxs ? JSON.stringify(idxs.map(j => String(r[j] ?? "").trim())) : JSON.stringify(r);
            if (!seen.has(k)) {
              seen.set(k, { pos: out.length, score: keep === "mostComplete" ? score(r) : 0 });
              out.push(r);
            } else if (keep === "last") {
              out[seen.get(k).pos] = r;
            } else if (keep === "mostComplete") {
              const s = score(r), prev = seen.get(k);
              if (s > prev.score) { prev.score = s; out[prev.pos] = r; }
            }
          }
          rows = out;
          detail = { keys: step.keys || "整行", keep, removedDuplicates: rowsBefore - rows.length };
          break;
        }
        case "fillMissing": {
          if (!Array.isArray(step.columns) || !step.columns.length) throw Error("fillMissing 需要字段列表 columns。");
          const strategy = step.strategy || (step.value !== undefined ? "value" : "zero");
          if (!["value", "zero", "mean", "median", "ffill", "bfill"].includes(strategy)) throw Error("未知填充策略：" + strategy);
          const idxs = step.columns.map(colIdx);
          if (strategy === "value" || strategy === "zero") {
            const fillVal = strategy === "zero" ? "0" : String(step.value ?? "");
            for (const r of rows) for (const j of idxs) if (D.isMissing(r[j])) { r[j] = fillVal; changedCells++; }
          } else if (strategy === "mean" || strategy === "median") {
            const groupIdxs = Array.isArray(step.groupBy) ? step.groupBy.map(colIdx) : step.groupBy ? [colIdx(step.groupBy)] : [];
            const groups = new Map();
            for (let i = 0; i < rows.length; i++) {
              const gk = groupIdxs.length ? JSON.stringify(groupIdxs.map(j => String(rows[i][j] ?? "").trim())) : "__all__";
              if (!groups.has(gk)) groups.set(gk, []);
              groups.get(gk).push(i);
            }
            for (const rowIdxs of groups.values()) {
              for (const j of idxs) {
                const nums = [];
                for (const i of rowIdxs) { const n = D.asNum(rows[i][j]); if (finite(n)) nums.push(n); }
                if (!nums.length) continue;
                const fill = strategy === "mean" ? nums.reduce((a, b) => a + b, 0) / nums.length : quantile(nums.sort((a, b) => a - b), 0.5);
                const sFill = String(fill);
                for (const i of rowIdxs) if (D.isMissing(rows[i][j])) { rows[i][j] = sFill; changedCells++; }
              }
            }
          } else {
            // Panel-safe ffill / bfill: require groupBy to prevent cross-entity leakage!
            const groupIdxs = Array.isArray(step.groupBy) ? step.groupBy.map(colIdx) : step.groupBy ? [colIdx(step.groupBy)] : [];
            if (!groupIdxs.length) throw Error(strategy + " 须指定 groupBy（例如个体代码），以避免跨主体串值。");
            const ordIdx = step.orderBy ? colIdx(step.orderBy) : -1;
            const groups = new Map();
            for (let i = 0; i < rows.length; i++) {
              const gk = JSON.stringify(groupIdxs.map(j => String(rows[i][j] ?? "").trim()));
              if (!groups.has(gk)) groups.set(gk, []);
              groups.get(gk).push(i);
            }
            for (const rowIdxs of groups.values()) {
              if (ordIdx >= 0) {
                rowIdxs.sort((a, b) => compareVal(cellValue(rows[a][ordIdx]), cellValue(rows[b][ordIdx])) || 0);
              }
              if (strategy === "ffill") {
                for (const j of idxs) {
                  let last = null;
                  for (const i of rowIdxs) {
                    if (!D.isMissing(rows[i][j])) last = rows[i][j];
                    else if (last !== null) { rows[i][j] = last; changedCells++; }
                  }
                }
              } else {
                for (const j of idxs) {
                  let next = null;
                  for (let k = rowIdxs.length - 1; k >= 0; k--) {
                    const i = rowIdxs[k];
                    if (!D.isMissing(rows[i][j])) next = rows[i][j];
                    else if (next !== null) { rows[i][j] = next; changedCells++; }
                  }
                }
              }
            }
          }
          detail = { columns: step.columns, strategy, changedCells };
          break;
        }
        case "winsorize":
        case "trim": {
          const mode = step.op === "trim" || step.mode === "trim" ? "trim" : "winsorize";
          const pct = step.pct != null ? Number(step.pct) : null;
          const lower = step.lower != null ? Number(step.lower) : (pct != null ? pct : 0.01);
          const upper = step.upper != null ? Number(step.upper) : (pct != null ? 1 - pct : 0.99);
          if (!finite(lower) || !finite(upper) || lower < 0 || upper > 1 || lower >= upper) {
            throw Error("缩尾/截尾分位数无效，须满足 0 <= lower < upper <= 1（例如 lower:0.01, upper:0.99）。");
          }
          const exclude = new Set(Array.isArray(step.exclude) ? step.exclude : []);
          const skipBinary = step.skipBinary !== false;
          let targetCols;
          if (step.columns === "allContinuous" || !step.columns) {
            targetCols = columns.filter((c, j) => !exclude.has(c) && isContinuousNumeric(rows, j, c));
          } else {
            if (!Array.isArray(step.columns)) throw Error("columns 须为字段数组或 \"allContinuous\"。");
            targetCols = step.columns.filter(c => !exclude.has(c));
            targetCols.forEach(colIdx);
          }
          const groupIdx = step.byGroup ? colIdx(step.byGroup) : -1;
          const groups = new Map();
          for (let i = 0; i < rows.length; i++) {
            const gk = groupIdx >= 0 ? String(rows[i][groupIdx] ?? "").trim() : "__all__";
            if (!groups.has(gk)) groups.set(gk, []);
            groups.get(gk).push(i);
          }
          const applied = [], skippedBinary = [];
          const dropRowMask = mode === "trim" && step.dropRows ? new Uint8Array(rows.length) : null;
          for (const col of targetCols) {
            const j = columns.indexOf(col);
            if (skipBinary && isBinaryCol(rows, j)) { skippedBinary.push(col); continue; }
            let colChanged = 0, sampleBounds = null;
            for (const rowIdxs of groups.values()) {
              const vals = [];
              for (const i of rowIdxs) { const n = D.asNum(rows[i][j]); if (finite(n)) vals.push(n); }
              if (vals.length < 4) continue;
              vals.sort((a, b) => a - b);
              const lo = quantile(vals, lower), hi = quantile(vals, upper);
              if (!sampleBounds) sampleBounds = [Number(lo.toPrecision(6)), Number(hi.toPrecision(6))];
              for (const i of rowIdxs) {
                const n = D.asNum(rows[i][j]);
                if (!finite(n)) continue;
                if (n < lo || n > hi) {
                  if (mode === "winsorize") {
                    rows[i][j] = String(n < lo ? lo : hi);
                  } else if (dropRowMask) {
                    dropRowMask[i] = 1;
                  } else {
                    rows[i][j] = "";
                  }
                  colChanged++; changedCells++;
                }
              }
            }
            applied.push({ column: col, changed: colChanged, ...(groupIdx < 0 && sampleBounds ? { bounds: sampleBounds } : {}) });
          }
          if (dropRowMask) rows = rows.filter((_, i) => !dropRowMask[i]);
          detail = {
            mode, lower, upper, ...(step.byGroup ? { byGroup: step.byGroup } : {}),
            columnsCount: applied.length,
            columns: applied.slice(0, 25),
            ...(applied.length > 25 ? { moreColumns: applied.length - 25 } : {}),
            ...(skippedBinary.length ? { skippedBinary } : {}),
            changedCells,
          };
          break;
        }
        case "formatKey": {
          const j = colIdx(step.column);
          const rule = step.rule || "trim";
          const target = step.target ? String(step.target).trim() : step.column;
          let tIdx = columns.indexOf(target);
          if (tIdx < 0) { tIdx = columns.length; columns.push(target); for (const r of rows) r.push(""); }
          const width = Math.max(1, Math.min(64, Math.trunc(Number(step.width) || 6)));
          const padChar = String(step.padChar ?? "0").slice(0, 1) || "0";
          for (const r of rows) {
            const raw = r[j];
            let next = "";
            if (!D.isMissing(raw)) {
              const s = String(raw).trim();
              if (rule === "padLeft") next = s.replace(/\.0+$/, "").padStart(width, padChar);
              else if (rule === "stripSuffix") next = s.replace(/\.[A-Za-z]{2,5}$/, "");
              else next = FinStore.normalizeKeyPart(s, rule, step.column) ?? "";
            }
            if (r[tIdx] !== next) { r[tIdx] = next; changedCells++; }
          }
          detail = { column: step.column, target, rule, changedCells };
          break;
        }
        case "replace": {
          const j = colIdx(step.column);
          const target = step.target ? String(step.target).trim() : step.column;
          let tIdx = columns.indexOf(target);
          if (tIdx < 0) { tIdx = columns.length; columns.push(target); for (const r of rows) r.push(r[j]); }
          const fromMissing = step.from === null || step.from === undefined || step.from === "";
          const fromStr = String(step.from ?? "").trim();
          const toStr = step.to == null ? "" : String(step.to);
          for (const r of rows) {
            const raw = r[j];
            const hit = fromMissing ? D.isMissing(raw) : (!D.isMissing(raw) && String(raw).trim() === fromStr);
            if (hit) { r[tIdx] = toStr; changedCells++; }
          }
          detail = { column: step.column, target, changedCells };
          break;
        }
        case "recode": {
          const j = colIdx(step.column);
          const map = step.map && typeof step.map === "object" ? step.map : null;
          if (!map) throw Error("recode 需要映射对象 map。");
          const target = step.target ? String(step.target).trim() : step.column;
          let tIdx = columns.indexOf(target);
          const created = tIdx < 0;
          if (created) { tIdx = columns.length; columns.push(target); for (const r of rows) r.push(""); }
          const hasDefault = Object.hasOwn(step, "default");
          const defVal = step.default == null ? "" : String(step.default);
          for (const r of rows) {
            const raw = D.isMissing(r[j]) ? "" : String(r[j]).trim();
            let val;
            if (Object.hasOwn(map, raw)) val = map[raw] == null ? "" : String(map[raw]);
            else if (hasDefault) val = defVal;
            else val = created ? raw : r[tIdx];
            if (r[tIdx] !== val) { r[tIdx] = val; changedCells++; }
          }
          detail = { column: step.column, target, changedCells };
          break;
        }
        case "compute": {
          const name = String(step.name || "").trim();
          if (!name) throw Error("compute 需要目标字段名 name。");
          const colMap = new Map(columns.map((c, i) => [c, i]));
          const fn = compileExpr(step.expr, colMap);
          let tIdx = columns.indexOf(name);
          if (tIdx < 0) { tIdx = columns.length; columns.push(name); for (const r of rows) r.push(""); }
          if (step.label) labels[name] = String(step.label);
          let validOut = 0;
          for (let i = 0; i < rows.length; i++) {
            const val = toCellString(fn(rows[i]));
            if (!D.isMissing(val)) validOut++;
            if (rows[i][tIdx] !== val) { rows[i][tIdx] = val; changedCells++; }
          }
          detail = { name, expr: step.expr, validOut, missingOut: rows.length - validOut };
          break;
        }
        case "panelOp": {
          const { id, time, column, kind } = step;
          if (!id || !kind) throw Error("panelOp 需要 id 与 kind。");
          const idIdx = colIdx(id);
          const needsTime = ["lag", "lead", "diff", "pctChange", "firstEventTime", "relativeTime"].includes(kind);
          const timeIdx = needsTime ? colIdx(time) : (time ? colIdx(time) : -1);
          const valIdx = kind === "groupCount" ? -1 : colIdx(column);
          const periods = Math.max(1, Math.trunc(Number(step.periods) || 1));
          const defaultName = kind === "lag" ? "L" + periods + "_" + column
            : kind === "lead" ? "F" + periods + "_" + column
            : kind === "diff" ? "D" + periods + "_" + column
            : kind === "pctChange" ? "G" + periods + "_" + column
            : kind === "firstEventTime" ? "first_event_" + column
            : kind === "relativeTime" ? "rel_time_" + column
            : kind + "_" + (column || id);
          const outName = String(step.name || defaultName).trim();
          let outIdx = columns.indexOf(outName);
          if (outIdx < 0) { outIdx = columns.length; columns.push(outName); for (const r of rows) r.push(""); }

          const groups = new Map();
          for (let i = 0; i < rows.length; i++) {
            const rawId = rows[i][idIdx];
            if (D.isMissing(rawId)) continue;
            const k = String(rawId).trim();
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push(i);
          }

          let validOut = 0;
          for (const rowIdxs of groups.values()) {
            if (kind === "groupCount") {
              const c = String(rowIdxs.length);
              for (const i of rowIdxs) { rows[i][outIdx] = c; validOut++; changedCells++; }
              continue;
            }
            if (["groupMean", "groupSd", "groupSum", "groupMedian"].includes(kind)) {
              const vals = [];
              for (const i of rowIdxs) { const n = D.asNum(rows[i][valIdx]); if (finite(n)) vals.push(n); }
              if (!vals.length) continue;
              let stat;
              if (kind === "groupSum") stat = vals.reduce((a, b) => a + b, 0);
              else if (kind === "groupMean") stat = vals.reduce((a, b) => a + b, 0) / vals.length;
              else if (kind === "groupMedian") stat = quantile(vals.sort((a, b) => a - b), 0.5);
              else {
                const m = vals.reduce((a, b) => a + b, 0) / vals.length;
                stat = vals.length > 1 ? Math.sqrt(vals.reduce((s, v) => s + (v - m) ** 2, 0) / (vals.length - 1)) : 0;
              }
              const sVal = String(stat);
              for (const i of rowIdxs) { rows[i][outIdx] = sVal; validOut++; changedCells++; }
              continue;
            }
            // Time-ordered panel ops
            const items = [];
            for (const i of rowIdxs) {
              const t = D.asNum(rows[i][timeIdx]);
              if (finite(t)) items.push({ i, t });
            }
            items.sort((a, b) => a.t - b.t);
            if (kind === "firstEventTime" || kind === "relativeTime") {
              const tv = step.treatmentValue != null ? Number(step.treatmentValue) : 1;
              let firstT = null;
              for (const it of items) {
                if (D.asNum(rows[it.i][valIdx]) === tv) { firstT = it.t; break; }
              }
              if (firstT !== null) {
                for (const it of items) {
                  const res = kind === "firstEventTime" ? firstT : (it.t - firstT);
                  rows[it.i][outIdx] = String(res); validOut++; changedCells++;
                }
              }
              continue;
            }
            const byTime = new Map();
            let hasDupT = false;
            for (const it of items) {
              if (byTime.has(it.t)) { hasDupT = true; break; }
              byTime.set(it.t, it.i);
            }
            if (hasDupT) throw Error("个体存在重复期间，无法构造严格面板滞后/前置变量。请先核对或去重主键。");
            for (const it of items) {
              const targetT = kind === "lead" ? it.t + periods : it.t - periods;
              const refRow = byTime.get(targetT);
              if (refRow === undefined) continue;
              const cur = D.asNum(rows[it.i][valIdx]), ref = D.asNum(rows[refRow][valIdx]);
              let val = "";
              if (kind === "lag" || kind === "lead") {
                val = D.isMissing(rows[refRow][valIdx]) ? "" : String(rows[refRow][valIdx]).trim();
              } else if (kind === "diff") {
                if (finite(cur) && finite(ref)) val = String(cur - ref);
              } else if (kind === "pctChange") {
                if (finite(cur) && finite(ref) && ref !== 0) val = String((cur - ref) / Math.abs(ref));
              }
              if (val !== "") { rows[it.i][outIdx] = val; validOut++; changedCells++; }
            }
          }
          detail = { kind, name: outName, validOut, missingOut: rows.length - validOut };
          break;
        }
        case "sort": {
          const specs = (Array.isArray(step.by) ? step.by : [step.by]).filter(Boolean).map(item =>
            typeof item === "string" ? { idx: colIdx(item), dir: 1 } : { idx: colIdx(item.column), dir: item.dir === "desc" ? -1 : 1 }
          );
          if (!specs.length) throw Error("sort 需要排序字段 by。");
          rows.sort((a, b) => {
            for (const s of specs) {
              const va = cellValue(a[s.idx]), vb = cellValue(b[s.idx]);
              if (va === null && vb === null) continue;
              if (va === null) return 1;
              if (vb === null) return -1;
              const c = compareVal(va, vb);
              if (c) return c * s.dir;
            }
            return 0;
          });
          detail = { by: step.by };
          break;
        }
        default:
          throw Error("未知清洗操作：" + step.op + "。支持 dropColumns/keepColumns/rename/filter/dropMissing/deduplicate/fillMissing/winsorize/trim/formatKey/replace/recode/compute/panelOp/sort。");
      }

      if (!rows.length) {
        throw Error("执行第 " + (sIdx + 1) + " 步（" + step.op + "）后剩余 0 条观测，请放宽筛选或检查字段取值。此前步骤：" + JSON.stringify(audit));
      }
      audit.push({
        step: sIdx + 1,
        op: step.op,
        rowsBefore,
        rowsAfter: rows.length,
        droppedRows: rowsBefore - rows.length,
        colsBefore,
        colsAfter: columns.length,
        ...(changedCells ? { changedCells } : {}),
        detail,
      });
    }

    const outName = String(plan.name || (entry.name.replace(/\.[^.]+$/, "") + " · 清洗")).trim().slice(0, 120);
    const keptLabels = Object.create(null);
    for (const c of columns) if (labels[c]) keptLabels[c] = labels[c];
    async function* batches() {
      for (let i = 0; i < rows.length; i += blockSize) {
        signal?.throwIfAborted();
        yield rows.slice(i, i + blockSize);
      }
    }
    const saved = await FinStore.put(outName, columns, "清洗整理", { labels: keptLabels, synthetic: entry.meta?.synthetic }, batches(), { staged: false, signal });
    return {
      entry: saved,
      summary: {
        name: saved.name,
        inputRows,
        outputRows: saved.rowCount,
        totalDroppedRows: inputRows - saved.rowCount,
        inputColumns,
        outputColumns: saved.columns.length,
        steps: audit,
      },
    };
  }

  globalThis.FinTransform = Object.freeze({ compileExpr, compileWhere, apply, quantile, isZeroPaddedCode });
})();
