/* Findex Universal Financial & Academic Data Engine
 * Zero-dependency browser & offline parsers for:
 *   - Stata Binary (.dta: Stata 8–18 / Release 113, 114, 115, 117, 118, 119 + strL + %td dates + variable labels)
 *   - Excel OpenXML (.xlsx: multi-sheet ZIP + deflate-raw + sharedStrings + Excel date styles)
 *   - Delimited Text (.csv, .tsv, .tab, .txt: auto UTF-8 / GB18030-GBK encoding & delimiter detection)
 *   - JSON & JSON Lines (.json, .jsonl, .ndjson: row-oriented & columnar)
 *   - SAS Transport V5 (.xpt: WRDS / CRSP / Compustat IBM-370 float decoding)
 * Plus genuine Stata 118 (.dta) binary exporter!
 */
(() => {
  "use strict";

  const MAX_COLS = 32767;
  const ACCEPT_STRING = ".dta,.xlsx,.csv,.tsv,.tab,.txt,.json,.jsonl,.ndjson,.xpt";
  const FORMAT_TAGS = ["Stata .dta", "Excel .xlsx", "CSV/TSV (UTF-8/GBK)", "JSON/JSONL", "SAS .xpt"];

  const fail = (msg) => { throw new Error(msg); };
  const isMissing = (v) =>
    v == null || /^(?:|NA|N\/A|NULL|NAN|—|-|\.[a-z]?)$/i.test(String(v).trim());
  const numRx = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  const asNum = (v) => {
    if (isMissing(v)) return NaN;
    const s = String(v).trim();
    return numRx.test(s) && Number.isFinite(Number(s)) ? Number(s) : NaN;
  };

  function normalizedColumns(names) {
    const used = new Set();
    return names.map((c,i) => {
      const base = String(c ?? "").trim() || "col_" + (i+1);
      let name = base, suffix = 2;
      while (used.has(name)) name = base + "_" + suffix++;
      used.add(name);
      return name;
    });
  }

  function finalizeDataset(rawColumns, rawRows, format, meta = {}) {
    if (!rawColumns?.length) fail("未检测到有效表头字段。");
    if (!rawRows?.length) fail("数据文件不包含有效观测记录。");
    if (rawColumns.length > MAX_COLS) fail(`列数过多（${rawColumns.length} 列），请控制在 ${MAX_COLS} 列以内。`);
    // Normalize blank / duplicate column names gently instead of hard-crashing real messy exports
    const columns = normalizedColumns(rawColumns);

    const seen = new Set();
    const invalid = new Set();
    const rows = rawRows.map((arr) => {
      const row = Object.create(null);
      for (let j = 0; j < columns.length; j++) {
        const name = columns[j];
        const raw = Array.isArray(arr) ? arr[j] : arr[rawColumns[j]];
        const val = raw == null ? "" : String(raw).trim();
        row[name] = val;
        if (!isMissing(val)) {
          seen.add(name);
          if (!Number.isFinite(asNum(val))) invalid.add(name);
        }
      }
      return row;
    });

    const numericColumns = columns.filter(c => !invalid.has(c) &&
      (meta.storageTypes ? meta.storageTypes[c] >= 65526 : seen.has(c)));
    return { columns, rows, numericColumns, format, meta };
  }

  /* ==================== 1. SMART TEXT DECODER (UTF-8 / UTF-16 / GB18030) ==================== */
  function decodeTextBuffer(bytes) {
    if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
      return { text: new TextDecoder("utf-8").decode(bytes.subarray(3)), encoding: "UTF-8 BOM" };
    }
    if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
      return { text: new TextDecoder("utf-16le").decode(bytes.subarray(2)), encoding: "UTF-16LE" };
    }
    if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
      return { text: new TextDecoder("utf-16be").decode(bytes.subarray(2)), encoding: "UTF-16BE" };
    }
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      return { text, encoding: "UTF-8" };
    } catch {
      try {
        const text = new TextDecoder("gb18030").decode(bytes);
        return { text, encoding: "GBK / GB18030" };
      } catch {
        return { text: new TextDecoder("utf-8").decode(bytes), encoding: "UTF-8" };
      }
    }
  }

  function decodeFixedString(bytes, offset, len, utf8 = true) {
    let end = offset;
    const limit = Math.min(bytes.length, offset + len);
    while (end < limit && bytes[end] !== 0) end++;
    const slice = bytes.subarray(offset, end);
    if (!slice.length) return "";
    if (utf8) {
      try {
        return new TextDecoder("utf-8", { fatal: true }).decode(slice).trim();
      } catch {}
    }
    try {
      return new TextDecoder("gb18030").decode(slice).trim();
    } catch {
      return new TextDecoder("latin1").decode(slice).trim();
    }
  }

  /* ==================== 2. DELIMITED TEXT PARSER (CSV / TSV / SEMICOLON / PIPE) ==================== */
  function detectDelimiter(text) {
    const firstLine = (text.slice(0, 16384).split(/\r?\n/).find((l) => l.trim()) || "").slice(0, 4000);
    const counts = { ",": 0, "\t": 0, ";": 0, "|": 0 };
    let quoted = false;
    for (let i = 0; i < firstLine.length; i++) {
      const ch = firstLine[i];
      if (ch === '"') quoted = !quoted;
      else if (!quoted && Object.hasOwn(counts, ch)) counts[ch]++;
    }
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return best[1] > 0 ? best[0] : ",";
  }

  function parseDelimitedText(text, forcedDelim = null, encoding = "UTF-8") {
    const clean = String(text || "").replace(/^\uFEFF/, "");
    if (!clean.trim()) fail("文本数据为空。");
    const delim = forcedDelim || detectDelimiter(clean);
    const records = [];
    let fields = [],
      field = "",
      quoted = false;

    const pushField = () => {
      fields.push(field.trim());
      field = "";
    };
    const pushRow = () => {
      pushField();
      if (fields.length > 1 || fields[0] !== "") records.push(fields);
      fields = [];
    };

    for (let i = 0; i < clean.length; i++) {
      const c = clean[i];
      if (quoted) {
        if (c !== '"') field += c;
        else if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else if (c === delim) {
        pushField();
      } else if (c === "\r" || c === "\n") {
        pushRow();
        if (c === "\r" && clean[i + 1] === "\n") i++;
      } else if (c === '"' && !field) {
        quoted = true;
      } else {
        field += c;
      }
    }
    if (quoted) fail("数据中存在未闭合的双引号。");
    pushRow();
    if (records.length < 2) fail("表格至少需要 1 行字段名和 1 行数据。");

    const columns = records.shift();
    const colLen = columns.length;
    const rows = records.map((r) => {
      if (r.length === colLen) return r;
      if (r.length < colLen) return r.concat(Array(colLen - r.length).fill(""));
      return r.slice(0, colLen);
    });
    const delimName = delim === "\t" ? "TSV" : delim === ";" ? "分号 CSV" : delim === "|" ? "竖线分隔" : "CSV";
    return finalizeDataset(columns, rows, `${delimName} (${encoding})`, { encoding, delimiter: delim });
  }

  /* ==================== 3. STATA BINARY (.DTA) PARSER (STATA 8–18: 113–119) ==================== */
  function formatStataDate(val, fmt) {
    if (!Number.isFinite(val)) return "";
    const f = String(fmt || "").toLowerCase();
    if (/^%-?t?d/.test(f)) {
      const ms = Date.UTC(1960, 0, 1) + Math.round(val) * 86400000;
      const d = new Date(ms);
      return Number.isFinite(d.getTime()) ? d.toISOString().slice(0, 10) : String(val);
    }
    if (/^%-?t[c]/.test(f)) {
      const ms = Date.UTC(1960, 0, 1) + val;
      const d = new Date(ms);
      return Number.isFinite(d.getTime()) ? d.toISOString().slice(0, 10) : String(val);
    }
    if (/^%-?tm/.test(f)) {
      const n = Math.round(val);
      const yr = 1960 + Math.floor(n / 12);
      const mo = (((n % 12) + 12) % 12) + 1;
      return `${yr}-${String(mo).padStart(2, "0")}-01`;
    }
    if (/^%-?tq/.test(f)) {
      const n = Math.round(val);
      const yr = 1960 + Math.floor(n / 4);
      const mo = ((((n % 4) + 4) % 4) * 3) + 1;
      return `${yr}-${String(mo).padStart(2, "0")}-01`;
    }
    return null;
  }

  function findAsciiTag(bytes, tag, from = 0, to = bytes.length) {
    const tLen = tag.length;
    const limit = Math.min(bytes.length, to) - tLen;
    for (let i = Math.max(0, from); i <= limit; i++) {
      let ok = true;
      for (let j = 0; j < tLen; j++) {
        if (bytes[i + j] !== tag.charCodeAt(j)) {
          ok = false;
          break;
        }
      }
      if (ok) return i;
    }
    return -1;
  }

  function readUint64Num(view, offset, le) {
    const lo = view.getUint32(offset + (le ? 0 : 4), le);
    const hi = view.getUint32(offset + (le ? 4 : 0), le);
    return hi * 4294967296 + lo;
  }

  function parseStataModern(bytes, view, blocksOnly = false) {
    const relPos = findAsciiTag(bytes, "<release>", 0, 256);
    const relEnd = findAsciiTag(bytes, "</release>", relPos, 256);
    if (relPos < 0 || relEnd < 0) fail("无法识别 Stata .dta 版本头。");
    const release = Number(new TextDecoder("ascii").decode(bytes.subarray(relPos + 9, relEnd)));
    if (![117, 118, 119].includes(release)) {
      fail(`暂不支持的 Stata 版本号（release ${release}），当前支持 Stata 8–18（113–119）。`);
    }

    const boPos = findAsciiTag(bytes, "<byteorder>", 0, 256);
    const bo = new TextDecoder("ascii").decode(bytes.subarray(boPos + 11, boPos + 14));
    const le = bo === "LSF";

    const kPos = findAsciiTag(bytes, "<K>", 0, 320);
    const K = release === 119 ? view.getUint32(kPos + 3, le) : view.getUint16(kPos + 3, le);
    const nPos = findAsciiTag(bytes, "<N>", kPos, 360);
    const N = release === 117 ? view.getUint32(nPos + 3, le) : readUint64Num(view, nPos + 3, le);

    if (K < 1 || K > MAX_COLS) fail(`Stata 文件包含 ${K} 个变量（上限 ${MAX_COLS}）。`);
    if (!Number.isSafeInteger(N) || N < 1 || N > Math.floor(bytes.length / K)) fail("Stata 观测数与文件长度不符。");

    // Read <map> section: 14 uint64 offsets
    const mapTag = findAsciiTag(bytes, "<map>", 0, 2048);
    if (mapTag < 0) fail("Stata .dta 缺少 <map> 索引块。");
    const mapStart = mapTag + 5;
    const map = Array.from({ length: 14 }, (_, i) => readUint64Num(view, mapStart + i * 8, le));

    // <variable_types>
    const vtStart = map[2] + "<variable_types>".length;
    const types = Array.from({ length: K }, (_, j) => view.getUint16(vtStart + j * 2, le));

    // <varnames>
    const vnSlot = release === 117 ? 33 : 129;
    const vnStart = map[3] + "<varnames>".length;
    const varnames = Array.from({ length: K }, (_, j) =>
      decodeFixedString(bytes, vnStart + j * vnSlot, vnSlot, release >= 118)
    );

    // <formats>
    const fmtSlot = release === 117 ? 49 : 57;
    const fmtStart = map[5] + "<formats>".length;
    const formats = Array.from({ length: K }, (_, j) =>
      decodeFixedString(bytes, fmtStart + j * fmtSlot, fmtSlot, true)
    );

    // <variable_labels>
    const lblSlot = release === 117 ? 81 : 321;
    const lblStart = map[7] + "<variable_labels>".length;
    const labels = Object.create(null);
    for (let j = 0; j < K; j++) {
      const lb = decodeFixedString(bytes, lblStart + j * lblSlot, lblSlot, release >= 118);
      if (lb) labels[varnames[j]] = lb;
    }

    // <strls> table (only if any variable has type === 32768)
    const strlMap = new Map();
    if (types.includes(32768) && map[10] > 0 && map[11] > map[10]) {
      let pos = map[10] + "<strls>".length;
      const limit = map[11] - "</strls>".length;
      while (pos + 12 < limit) {
        if (bytes[pos] !== 71 || bytes[pos + 1] !== 83 || bytes[pos + 2] !== 79) break; // "GSO"
        pos += 3;
        const v = view.getUint32(pos, le);
        pos += 4;
        const o = release === 117 ? view.getUint32(pos, le) : readUint64Num(view, pos, le);
        pos += release === 117 ? 4 : 8;
        const t = bytes[pos++];
        const len = view.getUint32(pos, le);
        pos += 4;
        if (pos + len > bytes.length) break;
        if (t === 130) {
          // Null-terminated UTF-8 string
          const endLen = len > 0 && bytes[pos + len - 1] === 0 ? len - 1 : len;
          strlMap.set(`${v}:${o}`, new TextDecoder("utf-8").decode(bytes.subarray(pos, pos + endLen)));
        }
        pos += len;
      }
    }

    // <data> rows
    if (varnames.some(n=>!n) || new Set(varnames).size !== K) fail("Stata 变量名区段损坏或包含重复名称。");
    const widths = {32768:8,65526:8,65527:4,65528:4,65529:2,65530:1};
    const rowWidth = types.reduce((sum,t) => {
      const width = t >= 1 && t <= 2045 ? t : widths[t];
      if (!width) fail("未知的 Stata 类型："+t);
      return sum+width;
    },0);
    const start = map[9] + "<data>".length;
    if (start + N*rowWidth + "</data>".length !== map[10]) fail("Stata 数据区长度与行列定义不一致。");
    function readRows(first,count) {
      let ptr = start + first*rowWidth;
      const rows = [];
      for (let i=first; i<Math.min(N,first+count); i++) {
        const row = new Array(K);
        for (let j = 0; j < K; j++) {
          const tp = types[j];
          const fmt = formats[j];
          let out = "";
          if (tp >= 1 && tp <= 2045) {
            out = decodeFixedString(bytes, ptr, tp, release >= 118);
            ptr += tp;
          } else if (tp === 32768) {
            let v, o;
            if (release === 117) {
              v = view.getUint32(ptr, le);
              o = view.getUint32(ptr + 4, le);
            } else if (le) {
              v = view.getUint16(ptr, true);
              o = view.getUint32(ptr + 2, true) + view.getUint16(ptr + 6, true) * 4294967296;
            } else {
              v = view.getUint16(ptr, false);
              o = view.getUint16(ptr + 2, false) * 4294967296 + view.getUint32(ptr + 4, false);
            }
            ptr += 8;
            out = v === 0 && o === 0 ? "" : strlMap.get(`${v}:${o}`) || "";
          } else if (tp === 65530) {
            const val = view.getInt8(ptr);
            ptr += 1;
            if (val < 101) out = formatStataDate(val, fmt) ?? String(val);
          } else if (tp === 65529) {
            const val = view.getInt16(ptr, le);
            ptr += 2;
            if (val < 32741) {
              const dt = formatStataDate(val, fmt);
              if (dt !== null) out = dt;
              else out = String(val);
            }
          } else if (tp === 65528) {
            const val = view.getInt32(ptr, le);
            ptr += 4;
            if (val < 2147483621) {
              const dt = formatStataDate(val, fmt);
              if (dt !== null) out = dt;
              else out = String(val);
            }
          } else if (tp === 65527) {
            const val = view.getFloat32(ptr, le);
            ptr += 4;
            if (Number.isFinite(val) && val < 1.7014117e38) {
              const dt = formatStataDate(val, fmt);
              if (dt !== null) out = dt;
              else out = String(val);
            }
          } else if (tp === 65526) {
            const val = view.getFloat64(ptr, le);
            ptr += 8;
            if (Number.isFinite(val) && val < 8.988465674311579e307) {
              const dt = formatStataDate(val, fmt);
              if (dt !== null) out = dt;
              else out = String(val);
            }
          } else {
            fail(`未知的 Stata 数据类型代码：${tp}`);
          }
          row[j] = out;
        }
        rows.push(row);
      }
      return rows;
    }
    const storageTypes = Object.fromEntries(varnames.map((n,i)=>[n,types[i]]));
    const metadata = {stataRelease:release, labels, storageTypes,
      datesConverted:formats.filter(f=>formatStataDate(0,f)!==null).length};
    const format = "Stata .dta (v"+release+")";
    if (blocksOnly) return {columns:varnames, rowCount:N, format, meta:metadata, readRows};
    return finalizeDataset(varnames, readRows(0,N), format, metadata);
  }

  function parseStataClassic(bytes, view) {
    const release = bytes[0];
    const le = bytes[1] === 2;
    const K = view.getInt16(4, le);
    const N = view.getInt32(6, le);
    if (K < 1 || K > MAX_COLS) fail(`Stata 文件包含 ${K} 个变量（上限 ${MAX_COLS}）。`);
    if (N < 1 || N > Math.floor(bytes.length / K)) fail("Stata 观测数与文件长度不符。");

    let ptr = 109;
    const types = Array.from({ length: K }, () => bytes[ptr++]);
    const varnames = Array.from({ length: K }, () => {
      const s = decodeFixedString(bytes, ptr, 33, false);
      ptr += 33;
      return s;
    });
    ptr += (K + 1) * 2; // srtlist
    const fmtLen = release === 113 ? 12 : 49;
    const formats = Array.from({ length: K }, () => {
      const s = decodeFixedString(bytes, ptr, fmtLen, true);
      ptr += fmtLen;
      return s;
    });
    ptr += K * 33; // value label names
    const labels = Object.create(null);
    for (let j = 0; j < K; j++) {
      const lb = decodeFixedString(bytes, ptr, 81, false);
      if (lb) labels[varnames[j]] = lb;
      ptr += 81;
    }
    // Skip expansion fields
    while (ptr + 5 <= bytes.length) {
      const dt = bytes[ptr++];
      const len = view.getInt32(ptr, le);
      ptr += 4;
      if (dt === 0 && len === 0) break;
      ptr += len;
    }

    const rows = Array.from({ length: N }, () => Array(K));
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < K; j++) {
        const tp = types[j];
        const fmt = formats[j];
        let out = "";
        if (tp >= 1 && tp <= 244) {
          out = decodeFixedString(bytes, ptr, tp, false);
          ptr += tp;
        } else if (tp === 251) {
          const v = view.getInt8(ptr);
          ptr += 1;
          if (v < 101) out = formatStataDate(v, fmt) ?? String(v);
        } else if (tp === 252) {
          const v = view.getInt16(ptr, le);
          ptr += 2;
          if (v < 32741) out = formatStataDate(v, fmt) ?? String(v);
        } else if (tp === 253) {
          const v = view.getInt32(ptr, le);
          ptr += 4;
          if (v < 2147483621) out = formatStataDate(v, fmt) ?? String(v);
        } else if (tp === 254) {
          const v = view.getFloat32(ptr, le);
          ptr += 4;
          if (Number.isFinite(v) && v < 1.7014117e38) out = formatStataDate(v, fmt) ?? String(v);
        } else if (tp === 255) {
          const v = view.getFloat64(ptr, le);
          ptr += 8;
          if (Number.isFinite(v) && v < 8.988465674311579e307) out = formatStataDate(v, fmt) ?? String(v);
        }
        rows[i][j] = out;
      }
    }
    return finalizeDataset(varnames, rows, `Stata .dta (v${release})`, { stataRelease: release, labels });
  }

  function parseStataDTA(buffer) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    if (bytes.length < 120) fail("Stata .dta 文件损坏或为空。");
    const prefix = new TextDecoder("ascii").decode(bytes.subarray(0, 11));
    if (prefix === "<stata_dta>") return parseStataModern(bytes, view);
    if ([113, 114, 115].includes(bytes[0]) && (bytes[1] === 1 || bytes[1] === 2)) {
      return parseStataClassic(bytes, view);
    }
    fail("无法识别的 Stata .dta 文件格式（支持 Stata 8–18 / Release 113–119）。");
  }

  /* ---------- Genuine Stata 118 (.dta) Binary Exporter ---------- */
  function stataNames(columns) {
    const used=new Set(["_all","_b","_coef","_cons","_n","_N","_pi","_pred","_rc","_skip","_weight","double","float","int","long","byte","if","in","using","with"]);
    return new Map(columns.map((name,i)=>{
      const chars=Array.from(String(name).replace(/[^\p{L}\p{N}_]/gu,"_").replace(/^(?=\p{N})/u,"_"));
      const base=chars.slice(0,32).join("") || "v"+(i+1);
      let candidate=base;
      for(let k=2;used.has(candidate) || /^str(?:L|\d+)$/.test(candidate);k++) {
        const suffix="_"+k; candidate=Array.from(base).slice(0,32-suffix.length).join("")+suffix;
      }
      used.add(candidate); return [name,candidate];
    }));
  }

  function exportStataDTA(dataset) {
    const enc = new TextEncoder();
    const cols = dataset.columns;
    const rows = dataset.rows;
    if (cols.length > MAX_COLS) fail("Stata 118 最多支持 32,767 个变量。");
    const K = cols.length;
    const N = rows.length;
    const numSet = new Set(dataset.numericColumns || []);
    const names=stataNames(cols);

    // Determine Stata 118 type & byte width for each variable
    const colSpecs = cols.map(name => {
      const safeName=names.get(name);
      const code=/^(?:股票代码|证券代码|企业代码|stkcd|stock_?code|code)$/i.test(name) && rows.some(r=>typeof r[name]==="string" && /^0\d+$/.test(r[name]));
      if (numSet.has(name) && !code) {
        return { name, stataName: safeName, type: 65526, width: 8, fmt: "%10.0g", isNum: true };
      }
      let maxBytes = 1;
      for (const r of rows) {
        const bl = enc.encode(String(r[name] ?? "")).length;
        if (bl > maxBytes) maxBytes = bl;
      }
      const w = Math.min(2045, Math.max(1, maxBytes));
      return { name, stataName: safeName, type: w, width: w, fmt: `%${w}s`, isNum: false };
    });

    const parts = [];
    let offset = 0;
    const pushBytes = (arr) => { parts.push(arr); offset += arr.length; };
    const pushStr = (s) => pushBytes(enc.encode(s));
    const pushFixed = (s, len) => {
      const b = new Uint8Array(len);
      enc.encodeInto(String(s || ""),b.subarray(0,len-1));
      pushBytes(b);
    };
    const pushU16 = (v) => { const b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, v, true); pushBytes(b); };
    const pushU64 = (v) => {
      const b = new Uint8Array(8);
      const dv = new DataView(b.buffer);
      dv.setUint32(0, v >>> 0, true);
      dv.setUint32(4, Math.floor(v / 4294967296) >>> 0, true);
      pushBytes(b);
    };

    const mapOffsets = Array(14).fill(0);
    mapOffsets[0] = 0;
    pushStr("<stata_dta><header><release>118</release><byteorder>LSF</byteorder><K>");
    pushU16(K);
    pushStr("</K><N>");
    pushU64(N);
    pushStr("</N><label>");
    const lblBytes = enc.encode("Exported by Findex");
    pushU16(lblBytes.length);
    pushBytes(lblBytes);
    pushStr("</label><timestamp>");
    const tsBytes = enc.encode(""); // Release 118 permits an absent timestamp.
    pushBytes(new Uint8Array([tsBytes.length]));
    pushBytes(tsBytes);
    pushStr("</timestamp></header>");

    mapOffsets[1] = offset;
    pushStr("<map>");
    const mapBuf = new Uint8Array(14 * 8);
    pushBytes(mapBuf);
    pushStr("</map>");

    mapOffsets[2] = offset;
    pushStr("<variable_types>");
    colSpecs.forEach((c) => pushU16(c.type));
    pushStr("</variable_types>");

    mapOffsets[3] = offset;
    pushStr("<varnames>");
    colSpecs.forEach((c) => pushFixed(c.stataName, 129));
    pushStr("</varnames>");

    mapOffsets[4] = offset;
    pushStr("<sortlist>");
    pushBytes(new Uint8Array((K + 1) * 2));
    pushStr("</sortlist>");

    mapOffsets[5] = offset;
    pushStr("<formats>");
    colSpecs.forEach((c) => pushFixed(c.fmt, 57));
    pushStr("</formats>");

    mapOffsets[6] = offset;
    pushStr("<value_label_names>");
    colSpecs.forEach(() => pushBytes(new Uint8Array(129)));
    pushStr("</value_label_names>");

    mapOffsets[7] = offset;
    pushStr("<variable_labels>");
    colSpecs.forEach((c) => pushFixed(Array.from(dataset.meta?.labels?.[c.name] || c.name).slice(0,80).join(""), 321));
    pushStr("</variable_labels>");

    mapOffsets[8] = offset;
    pushStr("<characteristics></characteristics>");

    mapOffsets[9] = offset;
    pushStr("<data>");
    const rowWidth = colSpecs.reduce((s, c) => s + c.width, 0);
    const dataBuf = new Uint8Array(N * rowWidth);
    const dataView = new DataView(dataBuf.buffer);
    let p = 0;
    for (let i = 0; i < N; i++) {
      const row = rows[i];
      for (let j = 0; j < K; j++) {
        const spec = colSpecs[j];
        if (spec.isNum) {
          const val = asNum(row[spec.name]);
          // Stata system missing (.) for double is 0x7fe0000000000000 (~8.98846567431158e307)
          if (Number.isFinite(val)) {
            dataView.setFloat64(p, val, true);
          } else {
            dataView.setUint32(p, 0, true);
            dataView.setUint32(p + 4, 0x7fe00000, true);
          }
          p += 8;
        } else {
          const raw = enc.encode(String(row[spec.name] ?? ""));
          dataBuf.set(raw.subarray(0, spec.width), p);
          p += spec.width;
        }
      }
    }
    pushBytes(dataBuf);
    pushStr("</data>");

    mapOffsets[10] = offset;
    pushStr("<strls></strls>");
    mapOffsets[11] = offset;
    pushStr("<value_labels></value_labels>");
    mapOffsets[12] = offset;
    pushStr("</stata_dta>");
    mapOffsets[13] = offset;

    // Backfill exact <map> offsets
    const mapDv = new DataView(mapBuf.buffer);
    for (let i = 0; i < 14; i++) {
      mapDv.setUint32(i * 8, mapOffsets[i] >>> 0, true);
      mapDv.setUint32(i * 8 + 4, Math.floor(mapOffsets[i] / 4294967296) >>> 0, true);
    }

    const total = new Uint8Array(offset);
    let cursor = 0;
    for (const part of parts) {
      total.set(part, cursor);
      cursor += part.length;
    }
    return total;
  }

  /* ==================== 4. EXCEL (.XLSX) PURE-JS ZIP + OPENXML PARSER ==================== */
  async function inflateRaw(compressed) {
    if (typeof DecompressionStream === "undefined") {
      fail("当前运行环境不支持流式解压，无法读取 .xlsx 文件，请升级浏览器或转为 CSV/Stata。");
    }
    const ds = new DecompressionStream("deflate-raw");
    const writer = ds.writable.getWriter();
    writer.write(compressed);
    writer.close();
    const chunks = [];
    const reader = ds.readable.getReader();
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      chunks.push(value);
      total += value.length;
    }
    const out = new Uint8Array(total);
    let pos = 0;
    for (const c of chunks) { out.set(c, pos); pos += c.length; }
    return out;
  }

  async function unzipEntries(buffer) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    // Find End of Central Directory signature 0x06054b50 from tail
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) fail("无效的 .xlsx 压缩包结构。");
    const cdCount = view.getUint16(eocd + 10, true);
    let cdPos = view.getUint32(eocd + 16, true);
    const entries = new Map();
    const dec = new TextDecoder("utf-8");

    for (let i = 0; i < cdCount; i++) {
      if (view.getUint32(cdPos, true) !== 0x02014b50) break;
      const method = view.getUint16(cdPos + 10, true);
      const compSize = view.getUint32(cdPos + 20, true);
      const nameLen = view.getUint16(cdPos + 28, true);
      const extraLen = view.getUint16(cdPos + 30, true);
      const commentLen = view.getUint16(cdPos + 32, true);
      const localOff = view.getUint32(cdPos + 42, true);
      const name = dec.decode(bytes.subarray(cdPos + 46, cdPos + 46 + nameLen));
      entries.set(name, { method, compSize, localOff });
      cdPos += 46 + nameLen + extraLen + commentLen;
    }

    async function readText(name) {
      const ent = entries.get(name);
      if (!ent) return null;
      const lNameLen = view.getUint16(ent.localOff + 26, true);
      const lExtraLen = view.getUint16(ent.localOff + 28, true);
      const start = ent.localOff + 30 + lNameLen + lExtraLen;
      const slice = bytes.subarray(start, start + ent.compSize);
      const raw = ent.method === 0 ? slice : ent.method === 8 ? await inflateRaw(slice) : fail("不支持的 ZIP 压缩方式。");
      return dec.decode(raw);
    }
    return { entries, readText };
  }

  async function readWordText(file) {
    const archive=await unzipEntries(await file.arrayBuffer());
    const xml=await archive.readText("word/document.xml");
    if(!xml)fail("文档中没有可读取的 Word 正文。");
    if(typeof DOMParser==="undefined"){
      return [...xml.matchAll(/<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g)]
        .map(m=>[...m[1].matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)].map(t=>decodeXmlEntities(t[1])).join(""))
        .filter(Boolean).join("\n");
    }
    const doc=new DOMParser().parseFromString(xml,"application/xml");
    if(doc.getElementsByTagName("parsererror").length)fail("Word 正文 XML 无法解析。");
    return Array.from(doc.getElementsByTagNameNS("*","p"),p=>Array.from(p.getElementsByTagNameNS("*","t"),t=>t.textContent).join("")).join("\n");
  }
  function decodeXmlEntities(s) {
    return String(s || "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
      .replace(/&amp;/g, "&");
  }

  function colLettersToIndex(ref) {
    const m = /^([A-Z]+)/i.exec(ref || "");
    if (!m) return -1;
    let idx = 0;
    for (const ch of m[1].toUpperCase()) idx = idx * 26 + (ch.charCodeAt(0) - 64);
    return idx - 1;
  }

  function excelSerialToISO(serial) {
    if (!Number.isFinite(serial) || serial < 1 || serial > 100000) return String(serial);
    const days = serial > 59 ? Math.floor(serial) - 1 : Math.floor(serial);
    const ms = Date.UTC(1899, 11, 31) + days * 86400000;
    const d = new Date(ms);
    return Number.isFinite(d.getTime()) ? d.toISOString().slice(0, 10) : String(serial);
  }

  async function parseXLSX(buffer, sheetIndex = 0) {
    const zip = await unzipEntries(buffer);

    // 1. Workbook & Relationships for sheet names/paths
    const wbXml = (await zip.readText("xl/workbook.xml")) || "";
    const relsXml = (await zip.readText("xl/_rels/workbook.xml.rels")) || "";
    const relMap = new Map();
    for (const m of relsXml.matchAll(/<Relationship\b[^>]*>/g)) {
      const id = /Id="([^"]+)"/.exec(m[0])?.[1];
      const tgt = /Target="([^"]+)"/.exec(m[0])?.[1];
      if (id && tgt) relMap.set(id, tgt.replace(/^\/?xl\//, "xl/").replace(/^(?!xl\/)/, "xl/"));
    }
    const sheets = [];
    for (const m of wbXml.matchAll(/<sheet\b[^>]*>/g)) {
      const name = decodeXmlEntities(/name="([^"]+)"/.exec(m[0])?.[1] || `Sheet${sheets.length + 1}`);
      const rid = /r:id="([^"]+)"/.exec(m[0])?.[1];
      const path = (rid && relMap.get(rid)) || `xl/worksheets/sheet${sheets.length + 1}.xml`;
      sheets.push({ name, path });
    }
    if (!sheets.length) sheets.push({ name: "Sheet1", path: "xl/worksheets/sheet1.xml" });
    const chosen = sheets[Math.min(sheets.length - 1, Math.max(0, sheetIndex))];

    // 2. Shared Strings
    const ssXml = await zip.readText("xl/sharedStrings.xml");
    const sharedStrings = [];
    if (ssXml) {
      for (const si of ssXml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)) {
        const parts = [...si[1].matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((t) => decodeXmlEntities(t[1]));
        sharedStrings.push(parts.join(""));
      }
    }

    // 3. Date Style indices from styles.xml
    const dateStyles = new Set();
    const stylesXml = await zip.readText("xl/styles.xml");
    if (stylesXml) {
      const customDateFmts = new Set();
      for (const nf of stylesXml.matchAll(/<numFmt\b[^>]*>/g)) {
        const id = Number(/numFmtId="(\d+)"/.exec(nf[0])?.[1]);
        const code = (/formatCode="([^"]+)"/.exec(nf[0])?.[1] || "").toLowerCase();
        if (/(?:yy|mm|dd|yyyy)/.test(code) && !/[#0]\.0/.test(code)) customDateFmts.add(id);
      }
      const xfsBlock = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(stylesXml)?.[1] || "";
      let sIdx = 0;
      for (const xf of xfsBlock.matchAll(/<xf\b[^>]*>/g)) {
        const fid = Number(/numFmtId="(\d+)"/.exec(xf[0])?.[1]);
        if ((fid >= 14 && fid <= 22) || (fid >= 45 && fid <= 47) || customDateFmts.has(fid)) {
          dateStyles.add(sIdx);
        }
        sIdx++;
      }
    }

    // 4. Parse Worksheet Rows
    const sheetXml = await zip.readText(chosen.path);
    if (!sheetXml) fail(`无法读取工作表「${chosen.name}」。`);
    const rawRows = [];
    let maxCol = 0;

    for (const rowMatch of sheetXml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const cells = [];
      let autoCol = 0;
      for (const cMatch of rowMatch[1].matchAll(/<c\b([^>]*)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const attrs = cMatch[1];
        const inner = cMatch[2] || "";
        const ref = /\br="([^"]+)"/.exec(attrs)?.[1];
        const colIdx = ref ? colLettersToIndex(ref) : autoCol;
        autoCol = colIdx + 1;
        if (colIdx < 0 || colIdx >= MAX_COLS) continue;
        if (colIdx + 1 > maxCol) maxCol = colIdx + 1;

        const type = /\bt="([^"]+)"/.exec(attrs)?.[1] || "";
        const styleId = Number(/\bs="(\d+)"/.exec(attrs)?.[1]);
        let val = "";
        if (type === "s") {
          const idx = Number(/<v>([\s\S]*?)<\/v>/.exec(inner)?.[1]);
          val = sharedStrings[idx] ?? "";
        } else if (type === "inlineStr") {
          val = [...inner.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((t) => decodeXmlEntities(t[1])).join("");
        } else if (type === "b") {
          val = /<v>1<\/v>/.test(inner) ? "1" : "0";
        } else {
          const vRaw = decodeXmlEntities(/<v>([\s\S]*?)<\/v>/.exec(inner)?.[1] || "");
          if (vRaw !== "" && type !== "str" && dateStyles.has(styleId) && Number.isFinite(Number(vRaw))) {
            val = excelSerialToISO(Number(vRaw));
          } else if (vRaw !== "" && type !== "str" && numRx.test(vRaw) && Number.isFinite(Number(vRaw))) {
            val = String(Number(Number(vRaw).toPrecision(12)));
          } else {
            val = vRaw;
          }
        }
        cells[colIdx] = val;
      }
      if (cells.some((v) => v != null && String(v).trim() !== "")) {
        rawRows.push(cells);
      }
    }

    if (rawRows.length < 2) fail(`工作表「${chosen.name}」至少需要表头与一行有效数据。`);
    const header = Array.from({ length: maxCol }, (_, j) => rawRows[0][j] ?? "");
    const body = rawRows.slice(1).map((r) => Array.from({ length: maxCol }, (_, j) => r[j] ?? ""));
    return finalizeDataset(header, body, `Excel .xlsx (${chosen.name})`, {
      sheet: chosen.name,
      sheets: sheets.map((s) => s.name),
      sheetIndex,
    });
  }

  /* ==================== 5. JSON & JSONL / NDJSON PARSER ==================== */
  function parseJSONText(text, isJsonl = false) {
    const trimmed = String(text || "").replace(/^\uFEFF/, "").trim();
    if (!trimmed) fail("JSON 文件为空。");

    let items = null;
    if (isJsonl || (!trimmed.startsWith("[") && !trimmed.startsWith("{") && trimmed.includes("\n"))) {
      items = trimmed.split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
    } else {
      let parsed;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        // Retry as JSON Lines (NDJSON)
        items = trimmed.split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
      }
      if (!items) {
        if (Array.isArray(parsed)) {
          items = parsed;
        } else if (parsed && typeof parsed === "object") {
          const nested = parsed.data || parsed.rows || parsed.records || parsed.items;
          if (Array.isArray(nested)) {
            items = nested;
          } else {
            // Columnar JSON: { colA: [...], colB: [...] }
            const keys = Object.keys(parsed).filter((k) => Array.isArray(parsed[k]));
            if (keys.length) {
              const len = Math.max(...keys.map((k) => parsed[k].length));
              const rows = Array.from({ length: len }, (_, i) => keys.map((k) => parsed[k][i] ?? ""));
              return finalizeDataset(keys, rows, "JSON (列式)", {});
            }
          }
        }
      }
    }

    if (!Array.isArray(items) || !items.length) fail("JSON 须为对象数组、列式对象或 JSONL 行格式。");
    if (Array.isArray(items[0])) {
      return finalizeDataset(items[0], items.slice(1), "JSON (二维数组)", {});
    }
    const colSet = new Set();
    for (const row of items) {
      if (row && typeof row === "object") Object.keys(row).forEach((k) => colSet.add(k));
    }
    const columns = Array.from(colSet);
    const rows = items.map((obj) => columns.map((c) => (obj && obj[c] != null ? obj[c] : "")));
    return finalizeDataset(columns, rows, isJsonl ? "JSONL" : "JSON", {});
  }

  /* ==================== 6. SAS TRANSPORT V5 (.XPT) PARSER (WRDS / CRSP / COMPUSTAT) ==================== */
  function ibmFloat64(bytes, offset) {
    const b0 = bytes[offset];
    let isZero = true;
    for (let i = 0; i < 8; i++) if (bytes[offset + i] !== 0) { isZero = false; break; }
    if (isZero) return 0;
    // SAS missing values: first byte is '.', '_', or 'A'-'Z' and remaining 7 bytes are 0
    let tailZero = true;
    for (let i = 1; i < 8; i++) if (bytes[offset + i] !== 0) { tailZero = false; break; }
    if (tailZero && (b0 === 0x2e || b0 === 0x5f || (b0 >= 0x41 && b0 <= 0x5a))) return NaN;
    const sign = (b0 & 0x80) ? -1 : 1;
    const exp = (b0 & 0x7f) - 64;
    let mant = 0;
    for (let i = 1; i < 8; i++) mant = mant * 256 + bytes[offset + i];
    mant /= Math.pow(2, 56);
    return sign * mant * Math.pow(16, exp);
  }

  function parseSASXPT(buffer) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    const ascii = (s, l) => new TextDecoder("ascii").decode(bytes.subarray(s, s + l));
    if (bytes.length < 400 || !ascii(0, 40).includes("LIBRARY HEADER RECORD")) {
      fail("无法识别的 SAS Transport V5 (.xpt) 文件头。");
    }
    // Find NAMESTR header record
    let pos = 0;
    let nVars = 0;
    let namestrStart = -1;
    while (pos + 80 <= bytes.length) {
      const rec = ascii(pos, 80);
      if (rec.startsWith("HEADER RECORD*******NAMESTR HEADER RECORD")) {
        nVars = parseInt(rec.slice(54, 58).trim(), 10);
        namestrStart = pos + 80;
        break;
      }
      pos += 80;
    }
    if (namestrStart < 0 || !nVars || nVars > MAX_COLS) fail("未能读取 SAS .xpt 变量定义块。");

    const vars = [];
    const labels = Object.create(null);
    for (let j = 0; j < nVars; j++) {
      const o = namestrStart + j * 140;
      const ntype = view.getInt16(o, false); // 1=num, 2=char
      const nlng = view.getInt16(o + 4, false);
      const nname = ascii(o + 8, 8).trim();
      const nlabel = decodeFixedString(bytes, o + 16, 40, true);
      const npos = view.getInt32(o + 76, false);
      vars.push({ name: nname || `V${j + 1}`, isNum: ntype === 1, len: nlng, pos: npos });
      if (nlabel) labels[nname] = nlabel;
    }

    // Advance to OBS HEADER RECORD (padded to 80-byte boundary)
    pos = namestrStart + Math.ceil((nVars * 140) / 80) * 80;
    let obsStart = -1;
    while (pos + 80 <= bytes.length) {
      if (ascii(pos, 40).startsWith("HEADER RECORD*******OBS")) {
        obsStart = pos + 80;
        break;
      }
      pos += 80;
    }
    if (obsStart < 0) fail("未检测到 SAS .xpt 观测数据块。");

    const rowWidth = vars.reduce((m, v) => Math.max(m, v.pos + v.len), 0);
    if (rowWidth <= 0) fail("SAS .xpt 行宽无效。");

    const rows = [];
    let p = obsStart;
    while (p + rowWidth <= bytes.length) {
      // Trailing 80-byte space padding at EOF marks end of observations
      let allSpace = true;
      for (let k = 0; k < rowWidth; k++) if (bytes[p + k] !== 0x20) { allSpace = false; break; }
      if (allSpace) break;

      const row = vars.map((v) => {
        if (v.isNum) {
          const val = ibmFloat64(bytes, p + v.pos);
          return Number.isFinite(val) ? String(Number(val.toPrecision(12))) : "";
        }
        return decodeFixedString(bytes, p + v.pos, v.len, true);
      });
      rows.push(row);
      p += rowWidth;
    }

    return finalizeDataset(vars.map((v) => v.name), rows, "SAS Transport (.xpt)", { labels });
  }

  /* ==================== 7. UNIFIED ENTRYPOINT (AUTO-DETECT BY MAGIC + EXT) ==================== */
  async function parseBuffer(buffer, fileName = "", options = {}) {
    if (!buffer || buffer.byteLength === 0) fail("文件内容为空。");
    const bytes = new Uint8Array(buffer);
    const ext = (String(fileName).toLowerCase().match(/\.([a-z0-9]+)$/) || ["", ""])[1];
    const head11 = new TextDecoder("ascii").decode(bytes.subarray(0, 11));

    // Magic byte detection takes precedence over extension
    const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
    const isStata =
      head11 === "<stata_dta>" ||
      (ext === "dta" && [113, 114, 115].includes(bytes[0]) && (bytes[1] === 1 || bytes[1] === 2));
    const isXpt =
      ext === "xpt" ||
      new TextDecoder("ascii").decode(bytes.subarray(0, 40)).includes("LIBRARY HEADER RECORD");

    if (isStata) return parseStataDTA(buffer);
    if (isZip || ext === "xlsx") return parseXLSX(buffer, options.sheetIndex || 0);
    if (isXpt) return parseSASXPT(buffer);

    const { text, encoding } = decodeTextBuffer(bytes);
    if (ext === "json" || ext === "jsonl" || ext === "ndjson") {
      return parseJSONText(text, ext !== "json");
    }
    const forcedDelim = ext === "tsv" || ext === "tab" ? "\t" : null;
    return parseDelimitedText(text, forcedDelim, encoding);
  }

  async function parseFile(file, options = {}) {
    if (!file) fail("请先选择数据文件。");
    const buffer = await file.arrayBuffer();
    return parseBuffer(buffer, file.name, options);
  }

  function parsePastedText(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) fail("请粘贴表格数据（支持直接从 Excel / Stata / Wind 复制）。");
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) return parseJSONText(trimmed, false);
    return parseDelimitedText(trimmed, null, "剪贴板");
  }

  /* ==================== 8. SEMANTIC FINANCIAL VARIABLE ONTOLOGY & CROSS-DATASET ALIGNMENT ==================== */
  const CONCEPTS = [
    {id:"c_score",label:"会计稳健性 C-Score",role:"y",patterns:[/^c_?score$/i]},
    {id:"g_score",label:"好消息盈余及时性 G-Score",role:"other",patterns:[/^g_?score$/i]},
    {id:"did_effect",label:"政策处理交互项（DID）",role:"x",patterns:[/^(?:did|.*(?:小巨人|专精中小企业|专精特新).*did)$/i]},
    { id: "city_code", label: "城市代码", role: "groupCol", patterns: [/^(所属城市代码|城市代码|地级市代码|city_?code|city_?id)$/i] },
    { id: "province_code", label: "省份代码", role: "groupCol", patterns: [/^(所属省份代码|省份代码|省代码|prov_?code|province_?id)$/i] },
    { id: "entity_id", label: "企业/主体代码", role: "idCol", patterns: [/^(stkcd|symbol|firm_?id|company_?id|ts_?code|secu_?code|stock_?code|entity|code|id|证券代码|股票代码|企业代码|公司代码|主体编号)$/i, /代码|编号|firm|company|stock|stkcd/i] },
    { id: "gvkey", label: "Compustat 企业标识（GVKEY）", role: "idCol", patterns: [/^gvkey$/i] },
    { id: "permno", label: "CRSP 证券标识（PERMNO）", role: "idCol", patterns: [/^permno$/i] },
    { id: "city", label: "城市", role: "idCol", patterns: [/^(城市|市名|city)$/i] },
    { id: "province", label: "省份", role: "idCol", patterns: [/^(省份|省名|province|prov)$/i] },
    { id: "time_year", label: "年份/会计期", role: "timeCol", patterns: [/^(year|yr|fyear|accper|fiscal_?year|period|年份|年度|会计年度|报告期|期次)$/i, /year|年度|年份|期次|accper/i] },
    { id: "trade_date", label: "交易/观测日期", role: "dateCol", patterns: [/^(date|trade_?date|trddt|datetime|timestamp|trading_?date|日期|交易日期|交易日|时间)$/i, /date|日期|trddt/i] },
    { id: "close_price", label: "收盘价", role: "priceCol", patterns: [/^(close|clsprc|prc|price|收盘价|收盘)$/i, /close|clsprc|收盘/i] },
    { id: "adjusted_close", label: "复权收盘价", role: "priceCol", patterns: [/^(adj_?close|复权收盘价|调整收盘价)$/i] },
    { id: "settle_price", label: "结算价", role: "priceCol", patterns: [/^(settle|settlement_?price|结算价)$/i] },
    { id: "roa", label: "资产收益率 (ROA)", role: "y", patterns: [/^(roa|roa_[ab]|f050201b|net_?profit_?assets|资产收益率|总资产净利润率|总资产报酬率)$/i, /roa|总资产.*收益|总资产.*净利|资产收益/i] },
    { id: "roe", label: "净资产收益率 (ROE)", role: "y", patterns: [/^(roe|roe_[ab]|f050501b|净资产收益率)$/i, /roe|净资产收益/i] },
    { id: "tobin_q", label: "托宾Q / 市场估值", role: "altYCol", patterns: [/^(tobin_?q|tobinqa|f100901a|tbq|托宾q|托宾q值)$/i, /tobin|托宾/i] },
    { id: "rd_intensity", label: "研发投入强度 (R&D)", role: "x", patterns: [/^(rd_?intensity|rd_?ratio|rdspendsumratio|xrd_?sale|研发投入率|研发费用率|研发强度|研发占比)$/i, /rd_?int|rd_?rat|研发.*(?:占比|强度|费用率|投入率)/i] },
    { id: "rd_expense", label: "研发支出金额", role: "x", patterns: [/^(xrd|rd_?expense|rd_?spend|研发费用|研发支出|研发投入金额)$/i] },
    { id: "size", label: "企业规模 (ln总资产)", role: "control", patterns: [/^(size|ln_?size|ln_?asset|log_?at|at_?log|企业规模|公司规模|总资产对数|总资产自然对数)$/i, /size|规模/i] },
    { id: "total_assets", label: "总资产金额", role: "control", patterns: [/^(at|total_?assets|a001000000|总资产|资产总计)$/i] },
    { id: "log_marketcap", label: "市值对数", role: "control", patterns: [/^(ln_?mcap|log_?marketcap|市值对数)$/i] },
    { id: "leverage", label: "资产负债率 (Lev)", role: "control", patterns: [/^(lev|leverage|dar|debt_?ratio|f011201a|资产负债率|杠杆率|财务杠杆)$/i, /lev|debt|负债率|杠杆/i] },
    { id: "cashflow", label: "现金流比率 (CFO)", role: "control", patterns: [/^(cf|cfo|cashflow|cash_?flow|ocf|ocf_?ratio|现金流|现金流比率|经营现金流)$/i, /cash|cfo|ocf|现金流/i] },
    { id: "firm_age", label: "企业年龄 (Age)", role: "control", patterns: [/^(age|ln_?age|firm_?age|list_?age|上市年限|企业年龄|成立年限)$/i, /age|年限|年龄/i] },
    { id: "growth", label: "营收增长率 (Growth)", role: "control", patterns: [/^(growth|rev_?growth|sales_?growth|f080601a|营收增长率|营业收入增长率|成长性)$/i, /growth|增长率|增速/i] },
    { id: "soe", label: "产权性质 (国企 SOE)", role: "groupCol", patterns: [/^(soe|is_?soe|state_?owned|equitynatureid|国有企业|是否国企|产权性质)$/i, /soe|国企|国有|产权/i] },
    { id: "industry", label: "所属行业 (Industry)", role: "groupCol", patterns: [/^(ind|indcd|industry|sic|csrc_?ind|行业|所属行业|行业代码)$/i, /ind|行业/i] },
    { id: "iv", label: "工具变量 (IV)", role: "ivCol", patterns: [/^(iv|.*_iv|instrument|peer_?mean|patent_?iv|工具变量|同群均值)$/i, /instrument|工具变量|同群|_iv$/i] },
    { id: "mediator", label: "机制/中介变量 (TFP)", role: "mediatorCol", patterns: [/^(tfp|tfp_?lp|tfp_?op|tfp_?mediator|mediator|mech|全要素生产率|中介变量|机制变量)$/i, /tfp|mediator|中介|机制|生产率/i] },
    { id: "treated", label: "处理组标识 (Treat)", role: "groupCol", patterns: [/^(treat|treated|treatment|pilot|处理组|试点)$/i] },
    { id: "post", label: "政策后期标识 (Post)", role: "control", patterns: [/^(post|after|policy_?post|政策后)$/i] },
    { id: "volume", label: "成交量 (Volume)", role: "other", patterns: [/^(vol|volume|dnshrtrd|成交量)$/i] },
    { id: "turnover_value", label: "成交金额", role: "other", patterns: [/^(trading_?value|turnover_?value|成交额|成交金额)$/i] },
  ];

  function buildColumnProfile(dataset, col) {
    const label = dataset.meta?.labels?.[col] || "";
    const samples = [];
    const numVals = [];
    const uniq = new Set();
    for (let i = 0; i < Math.min(dataset.rows.length, 400); i++) {
      const v = dataset.rows[i][col];
      if (!isMissing(v)) {
        const s = String(v).trim();
        uniq.add(s);
        if (samples.length < 5 && !samples.includes(s)) samples.push(s);
        const n = asNum(s);
        if (Number.isFinite(n)) numVals.push(n);
      }
    }
    const isNum = dataset.numericColumns.includes(col);
    const min = numVals.length ? Math.min(...numVals) : null;
    const max = numVals.length ? Math.max(...numVals) : null;
    const isDateStr = samples.length > 0 && samples.every((s) => /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(s));
    const isBinary = numVals.length > 0 && uniq.size === 2 && [...uniq].every((x) => x === "0" || x === "1");
    const isYearInt = isNum && numVals.length > 0 && min >= 1970 && max <= 2035 && numVals.every((n) => Number.isInteger(n));
    return { name: col, label, isNum, isDateStr, isBinary, isYearInt, uniqueCount: uniq.size, min, max, samples };
  }

  function matchConceptLocal(profile) {
    const haystack = [profile.name, profile.label].filter(Boolean);
    for (const tier of [0,1]) {
      for (const concept of CONCEPTS) {
        if (haystack.some((h) => concept.patterns[tier]?.test(h))) {
          return {
            conceptId: concept.id,
            canonical: concept.label,
            role: concept.role,
            confidence: tier === 0 ? 0.94 : 0.78,
            reason: profile.label ? `匹配字段/标签「${profile.label}」` : `匹配金融变量词典（${concept.id}）`,
          };
        }
      }
    }
    // Value-distribution fingerprinting fallback for cryptic names like v1/col_1
    if (profile.isDateStr) {
      return { conceptId: "trade_date", canonical: "交易/观测日期", role: "dateCol", confidence: 0.86, reason: "样本值符合 YYYY-MM-DD 日期格式" };
    }
    if (profile.isYearInt && profile.uniqueCount <= 40) {
      return { conceptId: "time_year", canonical: "年份/会计期", role: "timeCol", confidence: 0.82, reason: `整数取值 ${profile.min}–${profile.max} 符合年份特征` };
    }
    if (profile.isBinary) {
      return { conceptId: "binary_flag", canonical: "二元分组/虚拟变量", role: "groupCol", confidence: 0.65, reason: "取值为 {0, 1} 二元指示变量" };
    }
    return null;
  }

  function semanticAnalyze(dataset) {
    const profiles = dataset.columns.map((c) => buildColumnProfile(dataset, c));
    const columns = Object.create(null);
    const roles = { y: "", x: "", controls: [], idCol: "", timeCol: "", dateCol: "", priceCol: "", ivCol: "", mediatorCol: "", groupCol: "", altYCol: "" };

    for (const p of profiles) {
      const m = matchConceptLocal(p);
      if (m) {
        columns[p.name] = m;
        if (m.role === "idCol" && !roles.idCol) roles.idCol = p.name;
        else if (m.role === "timeCol" && !roles.timeCol) roles.timeCol = p.name;
        else if (m.role === "dateCol" && !roles.dateCol) roles.dateCol = p.name;
        else if (m.role === "priceCol" && !roles.priceCol && p.isNum) roles.priceCol = p.name;
        else if (m.role === "y" && !roles.y && p.isNum) roles.y = p.name;
        else if (m.role === "x" && !roles.x && p.isNum) roles.x = p.name;
        else if (m.role === "ivCol" && !roles.ivCol && p.isNum) roles.ivCol = p.name;
        else if (m.role === "mediatorCol" && !roles.mediatorCol && p.isNum) roles.mediatorCol = p.name;
        else if (m.role === "altYCol" && !roles.altYCol && p.isNum) roles.altYCol = p.name;
        else if (m.role === "groupCol" && !roles.groupCol) roles.groupCol = p.name;
        else if (m.role === "control" && p.isNum) roles.controls.push(p.name);
      }
    }
    const stockCode=dataset.columns.find(c=>/^(股票代码|证券代码|stkcd|stock_?code|code)$/i.test(c));
    const obsYear=dataset.columns.find(c=>/^(year|年份|年度|fyear)$/i.test(c));
    if(stockCode)roles.idCol=stockCode;
    if(obsYear)roles.timeCol=obsYear;
    return { profiles, columns, roles, source: "local" };
  }

  function alignDatasetsLocal(dsA, dsB) {
    const semA = semanticAnalyze(dsA);
    const semB = semanticAnalyze(dsB);
    const matches = [];
    const usedB = new Set();

    // 1. Exact or case-insensitive name match
    for (const colA of dsA.columns) {
      const exactB = dsB.columns.find((b) => !usedB.has(b) && b.toLowerCase() === colA.toLowerCase());
      if (exactB) {
        usedB.add(exactB);
        matches.push({
          left: colA,
          right: exactB,
          canonical: semA.columns[colA]?.canonical || colA,
          conceptId: semA.columns[colA]?.conceptId || colA.toLowerCase(),
          confidence: 1.0,
          sameName: true,
          reason: "字段名完全一致",
        });
      }
    }
    // 2. Different-name semantic concept match!
    for (const colA of dsA.columns) {
      if (matches.some((m) => m.left === colA)) continue;
      const mA = semA.columns[colA];
      if (!mA || mA.confidence < 0.94 || ["binary_flag","did_effect"].includes(mA.conceptId)) continue;
      if (/^(year|年份|年度|会计年度|fyear)$/i.test(colA)) {
        const annual = col => /^(year|年份|年度|会计年度|fyear)$/i.test(col);
        const rhs=dsB.columns.filter(b=>!usedB.has(b) && annual(b));
        if(dsA.columns.filter(annual).length===1 && rhs.length===1) {
          usedB.add(rhs[0]);matches.push({left:colA,right:rhs[0],confidence:0.97,conceptId:"time_year",canonical:"观测年度",reason:"匹配观测年度，区分认定年和上市年"});continue;
        }
      }
      // A six-digit exchange code and an unpadded internal numeric ID can share the same Stata label.
      const ticker = (name, ds) => /^(code|stkcd|stock_?code|股票代码|证券代码)$/i.test(name) &&
        ds.rows.slice(0,24).some(row=>/^0\d{5}$/.test(row[name])) &&
        ds.rows.slice(0,24).every(row=>isMissing(row[name]) || /^\d{6}$/.test(row[name]));
      const numTicker = (name, ds) => /^(code|stkcd|stock_?code|股票代码|证券代码)$/i.test(name) &&
        ds.rows.slice(0,24).some(row=>/^[1-9]\d{0,5}$/.test(row[name])) &&
        ds.rows.slice(0,24).every(row=>isMissing(row[name]) || /^[1-9]\d{0,5}$/.test(row[name]));
      if (mA.conceptId === "entity_id" && ticker(colA,dsA)) {
        const same = dsB.columns.filter(b=>!usedB.has(b) && ticker(b,dsB));
        if (same.length===1) {
          usedB.add(same[0]); matches.push({left:colA,right:same[0],confidence:0.97,conceptId:mA.conceptId,canonical:mA.canonical,reason:"六位证券代码，保留前导零"});
          continue;
        }
      }
      if (mA.conceptId === "entity_id" && numTicker(colA,dsA)) {
        const same = dsB.columns.filter(b=>!usedB.has(b) && numTicker(b,dsB));
        if (same.length===1) {
          usedB.add(same[0]); matches.push({left:colA,right:same[0],confidence:0.97,conceptId:mA.conceptId,canonical:mA.canonical,reason:"数值型证券代码，取值格式一致"});
          continue;
        }
      }
      const candidatesA = dsA.columns.filter(a=>semA.columns[a]?.conceptId===mA.conceptId && !matches.some(m=>m.left===a));
      const candidatesB = dsB.columns.filter(b=>!usedB.has(b) && semB.columns[b]?.confidence>=0.94 && semB.columns[b]?.conceptId===mA.conceptId);
      const matchB = candidatesA.length===1 && candidatesB.length===1 ? candidatesB[0] : null;
      if (matchB) {
        usedB.add(matchB);
        matches.push({
          left: colA,
          right: matchB,
          canonical: mA.canonical,
          conceptId: mA.conceptId,
          confidence: Number(Math.min(mA.confidence, semB.columns[matchB].confidence).toFixed(2)),
          sameName: false,
          reason: `异名同义识别：均对应「${mA.canonical}」`,
        });
      }
    }
    return { matches, profilesA: semA.profiles, profilesB: semB.profiles };
  }

  function mergeDatasets(dsA, dsB, pairs, mode = "append") {
    if (!pairs?.length) fail("请至少保留一组已匹配的变量映射。");
    if (mode === "append") {
      // Vertical stack: unify matched columns under canonical/left names, preserve unmatched columns too
      const rightToLeft = new Map(pairs.map((p) => [p.right, p.left]));
      const cols = [...dsA.columns];
      for (const c of dsB.columns) {
        if (!rightToLeft.has(c) && !cols.includes(c)) cols.push(c);
      }
      const rows = [
        ...dsA.rows.map((r) => cols.map((c) => r[c] ?? "")),
        ...dsB.rows.map((r) =>
          cols.map((c) => {
            const pair = pairs.find((p) => p.left === c);
            if (pair) return r[pair.right] ?? "";
            return r[c] ?? "";
          })
        ),
      ];
      return finalizeDataset(cols, rows, "语义对齐纵向合并", { mergedPairs: pairs });
    }

    // Horizontal Left Join on key pairs (Entity ID + Year/Date, or first 1-2 key pairs)
    const keyPairs = pairs.filter((p) => p.isKey);
    const activeKeys = keyPairs.length ? keyPairs : pairs.slice(0, Math.min(2, pairs.length));
    const idxB = new Map();
    for (const r of dsB.rows) {
      const k = activeKeys.map((kp) => String(r[kp.right] ?? "").trim()).join("||");
      if (k && !idxB.has(k)) idxB.set(k, r);
    }
    const matchedRightSet = new Set(activeKeys.map((p) => p.right));
    const extraColsB = dsB.columns.filter((c) => !matchedRightSet.has(c));
    const cols = [...dsA.columns];
    const colMapB = [];
    for (const cb of extraColsB) {
      const targetName = cols.includes(cb) ? cb + "_B" : cb;
      cols.push(targetName);
      colMapB.push({ src: cb, dst: targetName });
    }
    let hit = 0;
    const rows = dsA.rows.map((ra) => {
      const k = activeKeys.map((kp) => String(ra[kp.left] ?? "").trim()).join("||");
      const rb = idxB.get(k);
      if (rb) hit++;
      return [
        ...dsA.columns.map((c) => ra[c] ?? ""),
        ...colMapB.map((m) => (rb ? rb[m.src] ?? "" : "")),
      ];
    });
    return finalizeDataset(cols, rows, `主键横向合并 (匹配 ${hit}/${dsA.rows.length})`, {
      mergedPairs: pairs,
      matchedRows: hit,
    });
  }

  globalThis.FinData = Object.freeze({
    ACCEPT_STRING, normalizedColumns, detectDelimiter, isMissing, asNum,
    FORMAT_TAGS,
    CONCEPTS,
    parseFile,
    parseBuffer,
    parsePastedText,
    parseStataDTA,
    stataTable(buffer) {
      const bytes = new Uint8Array(buffer);
      return new TextDecoder("ascii").decode(bytes.subarray(0,11)) === "<stata_dta>" ? parseStataModern(bytes,new DataView(buffer),true) : null;
    },
    parseXLSX,
    parseDelimitedText,
    parseJSONText,
    parseSASXPT,
    exportStataDTA, stataNames, readWordText,
    buildColumnProfile,
    semanticAnalyze,
    alignDatasetsLocal,
    mergeDatasets,
  });
})();
