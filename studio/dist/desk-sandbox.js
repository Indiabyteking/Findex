/* Findex v5.0 Dual-Runtime Sandboxed Financial Script Engine (zero external dependencies)
 * - Node.js >= 20: isolated node:vm context (codeGeneration.strings=false, primitive JSON boundary, hard CPU timeout)
 * - Browser / offline Findex.html: opaque-origin <iframe sandbox="allow-scripts"> with no-network CSP + ephemeral Blob Worker
 * - Zero literal script closing tags so studio/export.mjs single-file bundling stays 100% intact.
 */
(() => {
  "use strict";

  const DEFAULT_TIMEOUT_MS = 4000;
  const MAX_TIMEOUT_MS = 10000;
  const MAX_CODE_CHARS = 16000;
  const MAX_STDOUT_CHARS = 8000;
  const MAX_EMIT_TABLES = 5;
  const MAX_EMIT_ROWS_TOTAL = 50000;
  const MAX_EMIT_CHARTS = 6;
  const MAX_EMIT_FACTS = 64;

  function hashScript(code) {
    const s = String(code || "");
    let h1 = 0x811c9dc5 >>> 0;
    let h2 = 0x01000193 >>> 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= (c + i) & 0xff;
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  }

  /* Pure-JS financial, statistical, matrix & DataFrame stdlib executed INSIDE the sandbox realm. */
  const SANDBOX_STDLIB_SRC = `
  function __createFindexStdlib(__in, __collect) {
    const isNum = (v) => typeof v === "number" && Number.isFinite(v);
    const toNum = (v) => {
      if (typeof v === "number") return Number.isFinite(v) ? v : NaN;
      if (v == null || v === "") return NaN;
      const n = Number(String(v).replace(/,/g, "").trim());
      return Number.isFinite(n) ? n : NaN;
    };
    const numArr = (arr) => {
      const out = [];
      if (!Array.isArray(arr)) return out;
      for (let i = 0; i < arr.length; i++) {
        const n = toNum(arr[i]);
        if (Number.isFinite(n)) out.push(n);
      }
      return out;
    };

    /* --- 1. Deterministic PRNG (Mulberry32 + Box-Muller) --- */
    function rng(seed) {
      let s = (Number.isFinite(Number(seed)) ? Math.trunc(Number(seed)) : 42) >>> 0;
      let spare = null;
      function next() {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }
      next.normal = function () {
        if (spare !== null) { const v = spare; spare = null; return v; }
        let u = 0, v = 0;
        while (u <= 1e-12) u = next();
        while (v <= 1e-12) v = next();
        const mag = Math.sqrt(-2 * Math.log(u));
        spare = mag * Math.sin(2 * Math.PI * v);
        return mag * Math.cos(2 * Math.PI * v);
      };
      next.int = function (lo, hi) {
        const a = Math.ceil(lo), b = Math.floor(hi);
        return a + Math.floor(next() * (b - a + 1));
      };
      next.choice = function (arr) {
        return Array.isArray(arr) && arr.length ? arr[Math.floor(next() * arr.length)] : undefined;
      };
      next.sample = function (arr, k) {
        if (!Array.isArray(arr)) return [];
        const copy = arr.slice();
        const m = Math.max(0, Math.min(copy.length, Math.trunc(k || 0)));
        for (let i = 0; i < m; i++) {
          const j = i + Math.floor(next() * (copy.length - i));
          const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
        }
        return copy.slice(0, m);
      };
      return next;
    }
    const __defaultRng = rng(__in.seed);
    const randn = () => __defaultRng.normal();

    /* --- 2. Matrix Algebra --- */
    const mat = {
      dot(a, b) {
        if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) throw new Error("mat.dot: 向量长度不一致");
        let s = 0;
        for (let i = 0; i < a.length; i++) s += a[i] * b[i];
        return s;
      },
      eye(n) {
        return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => (i === j ? 1 : 0)));
      },
      transpose(A) {
        if (!Array.isArray(A) || !A.length) return [];
        const m = A.length, n = A[0].length;
        const out = Array.from({ length: n }, () => new Array(m));
        for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) out[j][i] = A[i][j];
        return out;
      },
      mul(A, B) {
        if (!Array.isArray(A) || !Array.isArray(B) || !A.length || !B.length) throw new Error("mat.mul: 空矩阵");
        const vecB = !Array.isArray(B[0]);
        const m = A.length, k = A[0].length;
        if (vecB) {
          if (B.length !== k) throw new Error("mat.mul: 矩阵与向量维度不匹配");
          const out = new Array(m).fill(0);
          for (let i = 0; i < m; i++) { let s = 0; for (let t = 0; t < k; t++) s += A[i][t] * B[t]; out[i] = s; }
          return out;
        }
        if (B.length !== k) throw new Error("mat.mul: 矩阵维度不匹配");
        const n = B[0].length;
        const out = Array.from({ length: m }, () => new Array(n).fill(0));
        for (let i = 0; i < m; i++) {
          for (let t = 0; t < k; t++) {
            const a = A[i][t];
            if (a === 0) continue;
            for (let j = 0; j < n; j++) out[i][j] += a * B[t][j];
          }
        }
        return out;
      },
      inv(M) {
        const n = M.length;
        const A = M.map((r, i) => r.slice().concat(Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))));
        for (let j = 0; j < n; j++) {
          let piv = j;
          for (let i = j + 1; i < n; i++) if (Math.abs(A[i][j]) > Math.abs(A[piv][j])) piv = i;
          if (Math.abs(A[piv][j]) < 1e-14) throw new Error("mat.inv: 奇异矩阵无法求逆");
          const tmp = A[j]; A[j] = A[piv]; A[piv] = tmp;
          const d = A[j][j];
          for (let c = 0; c < 2 * n; c++) A[j][c] /= d;
          for (let i = 0; i < n; i++) {
            if (i === j) continue;
            const f = A[i][j];
            if (f === 0) continue;
            for (let c = 0; c < 2 * n; c++) A[i][c] -= f * A[j][c];
          }
        }
        return A.map((r) => r.slice(n));
      },
      solve(A, b) {
        const n = A.length;
        const M = A.map((r, i) => r.slice().concat([b[i]]));
        for (let j = 0; j < n; j++) {
          let piv = j;
          for (let i = j + 1; i < n; i++) if (Math.abs(M[i][j]) > Math.abs(M[piv][j])) piv = i;
          if (Math.abs(M[piv][j]) < 1e-14) throw new Error("mat.solve: 系数矩阵奇异");
          const tmp = M[j]; M[j] = M[piv]; M[piv] = tmp;
          const d = M[j][j];
          for (let c = j; c <= n; c++) M[j][c] /= d;
          for (let i = 0; i < n; i++) {
            if (i === j) continue;
            const f = M[i][j];
            if (f === 0) continue;
            for (let c = j; c <= n; c++) M[i][c] -= f * M[j][c];
          }
        }
        return M.map((r) => r[n]);
      },
      chol(A) {
        const n = A.length;
        const L = Array.from({ length: n }, () => new Array(n).fill(0));
        for (let i = 0; i < n; i++) {
          for (let j = 0; j <= i; j++) {
            let sum = 0;
            for (let k = 0; k < j; k++) sum += L[i][k] * L[j][k];
            if (i === j) {
              const v = A[i][i] - sum;
              if (v < -1e-10) throw new Error("mat.chol: 矩阵非正定");
              L[i][j] = Math.sqrt(Math.max(0, v));
            } else {
              L[i][j] = L[j][j] > 1e-14 ? (A[i][j] - sum) / L[j][j] : 0;
            }
          }
        }
        return L;
      }
    };
    mat.cholesky = mat.chol;

    /* --- 3. Normal & Student-t Distributions + Statistics --- */
    function normCdf(x) {
      const s = x < 0 ? -1 : 1, ax = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.3275911 * ax);
      const erf = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-ax * ax);
      return 0.5 * (1 + s * erf);
    }
    function normPdf(x) { return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI); }
    function invNormCdf(p) {
      if (!(p > 0 && p < 1)) return NaN;
      const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.3577518672690, -30.66479806614716, 2.506628277459239];
      const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
      const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
      const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
      const pLo = 0.02425, pHi = 1 - pLo;
      if (p < pLo) {
        const q = Math.sqrt(-2 * Math.log(p));
        return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
      }
      if (p <= pHi) {
        const q = p - 0.5, r = q * q;
        return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
      }
      const q = Math.sqrt(-2 * Math.log(1 - p));
      return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    function logGamma(z) {
      const g = 7;
      const p = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
      if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
      z -= 1;
      let x = p[0];
      for (let i = 1; i < g + 2; i++) x += p[i] / (z + i);
      const t = z + g + 0.5;
      return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
    }
    function betacf(a, b, x) {
      let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
      if (Math.abs(d) < 1e-30) d = 1e-30;
      d = 1 / d; let h = d;
      for (let m = 1; m <= 200; m++) {
        const m2 = 2 * m;
        let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
        d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30;
        c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
        d = 1 / d; h *= d * c;
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
        d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30;
        c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
        d = 1 / d; const del = d * c; h *= del;
        if (Math.abs(del - 1) < 3e-10) break;
      }
      return h;
    }
    function regIncBeta(a, b, x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
      return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
    }
    function tTwoSidedP(tVal, df) {
      if (!Number.isFinite(tVal) || !(df > 0)) return NaN;
      if (df > 1e5) return 2 * (1 - normCdf(Math.abs(tVal)));
      const x = df / (df + tVal * tVal);
      return Math.min(1, Math.max(0, regIncBeta(df / 2, 0.5, x)));
    }

    const stats = {
      sum(arr) { const xs = numArr(arr); let s = 0; for (let i = 0; i < xs.length; i++) s += xs[i]; return s; },
      mean(arr) { const xs = numArr(arr); return xs.length ? stats.sum(xs) / xs.length : NaN; },
      min(arr) { const xs = numArr(arr); return xs.length ? Math.min(...xs) : NaN; },
      max(arr) { const xs = numArr(arr); return xs.length ? Math.max(...xs) : NaN; },
      quantile(arr, q) {
        const xs = numArr(arr).sort((a, b) => a - b);
        if (!xs.length) return NaN;
        if (xs.length === 1) return xs[0];
        const pos = Math.max(0, Math.min(1, q)) * (xs.length - 1);
        const lo = Math.floor(pos), hi = Math.ceil(pos);
        return xs[lo] * (1 - (pos - lo)) + xs[hi] * (pos - lo);
      },
      median(arr) { return stats.quantile(arr, 0.5); },
      var(arr, ddof = 1) {
        const xs = numArr(arr);
        if (xs.length <= ddof) return NaN;
        const m = stats.mean(xs);
        let s = 0;
        for (let i = 0; i < xs.length; i++) { const d = xs[i] - m; s += d * d; }
        return s / (xs.length - ddof);
      },
      variance(arr, ddof = 1) { return stats.var(arr, ddof); },
      sd(arr, ddof = 1) { return Math.sqrt(stats.var(arr, ddof)); },
      std(arr, ddof = 1) { return stats.sd(arr, ddof); },
      cov(a, b, ddof = 1) {
        const xs = [], ys = [];
        const n = Math.min(a.length, b.length);
        for (let i = 0; i < n; i++) { const x = toNum(a[i]), y = toNum(b[i]); if (Number.isFinite(x) && Number.isFinite(y)) { xs.push(x); ys.push(y); } }
        if (xs.length <= ddof) return NaN;
        const mx = stats.mean(xs), my = stats.mean(ys);
        let s = 0;
        for (let i = 0; i < xs.length; i++) s += (xs[i] - mx) * (ys[i] - my);
        return s / (xs.length - ddof);
      },
      corr(a, b) {
        const xs = [], ys = [];
        const n = Math.min(a.length, b.length);
        for (let i = 0; i < n; i++) { const x = toNum(a[i]), y = toNum(b[i]); if (Number.isFinite(x) && Number.isFinite(y)) { xs.push(x); ys.push(y); } }
        if (xs.length < 2) return NaN;
        const mx = stats.mean(xs), my = stats.mean(ys);
        let num = 0, dx = 0, dy = 0;
        for (let i = 0; i < xs.length; i++) { const vx = xs[i] - mx, vy = ys[i] - my; num += vx * vy; dx += vx * vx; dy += vy * vy; }
        return dx > 0 && dy > 0 ? num / Math.sqrt(dx * dy) : NaN;
      },
      cumsum(arr) {
        const out = []; let acc = 0;
        for (let i = 0; i < arr.length; i++) { const v = toNum(arr[i]); acc += Number.isFinite(v) ? v : 0; out.push(acc); }
        return out;
      },
      rank(arr) {
        const idx = arr.map((v, i) => ({ v: toNum(v), i })).sort((a, b) => a.v - b.v);
        const out = new Array(arr.length);
        let i = 0;
        while (i < idx.length) {
          let j = i;
          while (j + 1 < idx.length && idx[j + 1].v === idx[i].v) j++;
          const avgRank = (i + j) / 2 + 1;
          for (let k = i; k <= j; k++) out[idx[k].i] = avgRank;
          i = j + 1;
        }
        return out;
      },
      normCdf, normPdf, invNormCdf, normInv: invNormCdf,
      tTest(a, bOrMu = 0) {
        const xa = numArr(a);
        if (xa.length < 2) throw new Error("stats.tTest: 样本量不足");
        if (Array.isArray(bOrMu)) {
          const xb = numArr(bOrMu);
          if (xb.length < 2) throw new Error("stats.tTest: 第二组样本量不足");
          const ma = stats.mean(xa), mb = stats.mean(xb);
          const va = stats.var(xa), vb = stats.var(xb);
          const se2 = va / xa.length + vb / xb.length;
          const t = (ma - mb) / Math.sqrt(se2);
          const df = (se2 * se2) / ((va / xa.length) ** 2 / (xa.length - 1) + (vb / xb.length) ** 2 / (xb.length - 1));
          return { t, df, p: tTwoSidedP(t, df), meanA: ma, meanB: mb, meanDiff: ma - mb, se: Math.sqrt(se2) };
        }
        const mu = Number(bOrMu) || 0;
        const ma = stats.mean(xa), se = stats.sd(xa) / Math.sqrt(xa.length);
        const t = (ma - mu) / se, df = xa.length - 1;
        return { t, df, p: tTwoSidedP(t, df), mean: ma, mu, se };
      },
      ols(yIn, XIn, addIntercept = true) {
        const n = yIn.length;
        const is1d = !Array.isArray(XIn[0]);
        const rawX = is1d ? XIn.map((v) => [v]) : XIn;
        const rowsY = [], rowsX = [];
        for (let i = 0; i < n; i++) {
          const yv = toNum(yIn[i]);
          const xv = rawX[i].map(toNum);
          if (!Number.isFinite(yv) || xv.some((v) => !Number.isFinite(v))) continue;
          rowsY.push(yv);
          rowsX.push(addIntercept ? [1, ...xv] : xv);
        }
        const m = rowsY.length, k = rowsX[0]?.length || 0;
        if (m <= k || k === 0) throw new Error("stats.ols: 有效观测不足");
        const Xt = mat.transpose(rowsX);
        const XtX = mat.mul(Xt, rowsX);
        const XtY = mat.mul(Xt, rowsY);
        const XtXInv = mat.inv(XtX);
        const coef = mat.mul(XtXInv, XtY);
        const fitted = rowsX.map((r) => mat.dot(r, coef));
        const residuals = rowsY.map((yv, i) => yv - fitted[i]);
        const my = stats.mean(rowsY);
        let sse = 0, sst = 0;
        for (let i = 0; i < m; i++) { sse += residuals[i] ** 2; sst += (rowsY[i] - my) ** 2; }
        const df = m - k;
        const s2 = sse / df;
        const se = coef.map((_, j) => Math.sqrt(Math.max(0, s2 * XtXInv[j][j])));
        const t = coef.map((b, j) => (se[j] > 1e-14 ? b / se[j] : NaN));
        const p = t.map((tv) => tTwoSidedP(tv, df));
        const r2 = sst > 1e-15 ? 1 - sse / sst : 0;
        const adjR2 = 1 - (1 - r2) * ((m - 1) / df);
        return { n: m, k, df, coef, se, t, p, r2, adjR2, rmse: Math.sqrt(s2), fitted, residuals };
      }
    };

    /* --- 4. Core Financial Math Primitives --- */
    const fin = {
      normCdf, normPdf, normInv: invNormCdf, invNormCdf,
      npv(rate, cfs, startPeriod = 0) {
        let s = 0;
        for (let t = 0; t < cfs.length; t++) s += cfs[t] / Math.pow(1 + rate, t + startPeriod);
        return s;
      },
      irr(cfs) {
        if (!Array.isArray(cfs) || !cfs.some((v) => v < 0) || !cfs.some((v) => v > 0)) return NaN;
        const f = (r) => fin.npv(r, cfs, 0);
        let lo = -0.95, hi = 10, fLo = f(lo), fHi = f(hi);
        if (fLo * fHi > 0) {
          for (let g = -0.9; g <= 5; g += 0.05) {
            const fg = f(g);
            if (fLo * fg <= 0) { hi = g; fHi = fg; break; }
            lo = g; fLo = fg;
          }
        }
        if (fLo * fHi > 0) return NaN;
        for (let it = 0; it < 100; it++) {
          const mid = (lo + hi) / 2, fm = f(mid);
          if (Math.abs(fm) < 1e-10 || Math.abs(hi - lo) < 1e-11) return mid;
          if (fLo * fm <= 0) { hi = mid; fHi = fm; } else { lo = mid; fLo = fm; }
        }
        return (lo + hi) / 2;
      },
      xirr(cfs, dates) {
        if (!Array.isArray(cfs) || !Array.isArray(dates) || cfs.length !== dates.length || cfs.length < 2) return NaN;
        if (!cfs.some((v) => v < 0) || !cfs.some((v) => v > 0)) return NaN;
        const ts = dates.map((d) => (d instanceof Date ? d.getTime() : Date.parse(String(d))));
        if (ts.some((v) => !Number.isFinite(v))) return NaN;
        const t0 = ts[0];
        const yrs = ts.map((t) => (t - t0) / (365 * 86400000));
        const f = (r) => { let s = 0; for (let i = 0; i < cfs.length; i++) s += cfs[i] / Math.pow(1 + r, yrs[i]); return s; };
        let lo = -0.95, hi = 10, fLo = f(lo), fHi = f(hi);
        if (fLo * fHi > 0) {
          for (let g = -0.9; g <= 10; g += 0.1) {
            const fg = f(g);
            if (fLo * fg <= 0) { hi = g; fHi = fg; break; }
            lo = g; fLo = fg;
          }
        }
        if (fLo * fHi > 0) return NaN;
        for (let it = 0; it < 100; it++) {
          const mid = (lo + hi) / 2, fm = f(mid);
          if (Math.abs(fm) < 1e-9 || Math.abs(hi - lo) < 1e-11) return mid;
          if (fLo * fm <= 0) { hi = mid; fHi = fm; } else { lo = mid; fLo = fm; }
        }
        return (lo + hi) / 2;
      },
      pmt(rate, nper, pvVal, fvVal = 0, type = 0) {
        if (Math.abs(rate) < 1e-12) return -(pvVal + fvVal) / nper;
        const pvif = Math.pow(1 + rate, nper);
        let p = rate / (pvif - 1) * -(pvVal * pvif + fvVal);
        if (type === 1) p /= (1 + rate);
        return p;
      },
      pv(rate, nper, pmtVal, fvVal = 0, type = 0) {
        if (Math.abs(rate) < 1e-12) return -(pmtVal * nper + fvVal);
        const pvif = Math.pow(1 + rate, nper);
        return (-fvVal - pmtVal * (1 + rate * type) * (pvif - 1) / rate) / pvif;
      },
      fv(rate, nper, pmtVal, pvVal = 0, type = 0) {
        if (Math.abs(rate) < 1e-12) return -(pvVal + pmtVal * nper);
        const pvif = Math.pow(1 + rate, nper);
        return -pvVal * pvif - pmtVal * (1 + rate * type) * (pvif - 1) / rate;
      },
      bsPrice(opt) {
        const S = Number(opt.spot ?? opt.S), K = Number(opt.strike ?? opt.K);
        const r = Number(opt.rate ?? opt.rf ?? 0), q = Number(opt.divYield ?? opt.q ?? 0);
        const vol = Number(opt.vol ?? opt.volatility), T = Number(opt.years ?? opt.T);
        const isPut = String(opt.type || "call").toLowerCase() === "put";
        const sqrtT = Math.sqrt(T);
        const d1 = (Math.log(S / K) + (r - q + 0.5 * vol * vol) * T) / (vol * sqrtT);
        const d2 = d1 - vol * sqrtT;
        const discQ = Math.exp(-q * T), discR = Math.exp(-r * T);
        const price = isPut ? K * discR * normCdf(-d2) - S * discQ * normCdf(-d1) : S * discQ * normCdf(d1) - K * discR * normCdf(d2);
        const delta = isPut ? discQ * (normCdf(d1) - 1) : discQ * normCdf(d1);
        const gamma = (discQ * normPdf(d1)) / (S * vol * sqrtT);
        const vega = (S * discQ * normPdf(d1) * sqrtT) / 100;
        const thetaAnn = isPut
          ? (-(S * discQ * normPdf(d1) * vol) / (2 * sqrtT) + r * K * discR * normCdf(-d2) - q * S * discQ * normCdf(-d1))
          : (-(S * discQ * normPdf(d1) * vol) / (2 * sqrtT) - r * K * discR * normCdf(d2) + q * S * discQ * normCdf(d1));
        const rho = (isPut ? -K * T * discR * normCdf(-d2) : K * T * discR * normCdf(d2)) / 100;
        return { price, delta, gamma, vega, theta: thetaAnn / 365, rho, d1, d2 };
      },
      bondPrice({ face = 100, couponRate = 0, ytm = 0.05, years = 5, freq = 2 }) {
        const n = Math.round(years * freq), cpn = (face * couponRate) / freq, y = ytm / freq;
        let pv = 0;
        for (let t = 1; t <= n; t++) pv += (t === n ? cpn + face : cpn) / Math.pow(1 + y, t);
        return pv;
      },
      bondYtm({ face = 100, couponRate = 0, price, years = 5, freq = 2 }) {
        let lo = -0.5, hi = 2.0;
        for (let it = 0; it < 100; it++) {
          const mid = (lo + hi) / 2;
          const p = fin.bondPrice({ face, couponRate, ytm: mid, years, freq });
          if (Math.abs(p - price) < 1e-10) return mid;
          if (p > price) lo = mid; else hi = mid;
        }
        return (lo + hi) / 2;
      },
      cagr(startVal, endVal, years) {
        if (!(startVal > 0) || !(endVal > 0) || !(years > 0)) return NaN;
        return Math.pow(endVal / startVal, 1 / years) - 1;
      },
      sharpe(returns, rf = 0, periodsPerYear = 252) {
        const xs = numArr(returns);
        if (xs.length < 2) return NaN;
        const rfPer = rf / periodsPerYear;
        const ex = xs.map((r) => r - rfPer);
        const s = stats.sd(ex);
        return s > 1e-14 ? (stats.mean(ex) / s) * Math.sqrt(periodsPerYear) : NaN;
      },
      annualizeVol(returns, periodsPerYear = 252) {
        return stats.sd(returns) * Math.sqrt(periodsPerYear);
      },
      maxDrawdown(series, isReturns = false) {
        const xs = numArr(series);
        if (!xs.length) return NaN;
        let eq = isReturns ? 1 : xs[0], peak = eq, mdd = 0;
        for (let i = isReturns ? 0 : 1; i < xs.length; i++) {
          eq = isReturns ? eq * (1 + xs[i]) : xs[i];
          if (eq > peak) peak = eq;
          if (peak > 0) { const dd = (eq - peak) / peak; if (dd < mdd) mdd = dd; }
        }
        return mdd;
      }
    };

    /* --- 5. Lightweight DataFrame Helper --- */
    function toRowObjects(input) {
      if (!input) return [];
      if (input && input.__isDf) return input.rows.slice();
      if (Array.isArray(input)) {
        if (!input.length) return [];
        if (typeof input[0] === "object" && !Array.isArray(input[0])) return input.map((r) => ({ ...r }));
        return input.map((r) => { const o = {}; for (let i = 0; i < r.length; i++) o["c" + i] = r[i]; return o; });
      }
      if (input && Array.isArray(input.columns) && Array.isArray(input.rows)) {
        const cols = input.columns;
        return input.rows.map((r) => {
          if (r && typeof r === "object" && !Array.isArray(r)) return { ...r };
          const o = {};
          for (let i = 0; i < cols.length; i++) o[cols[i]] = r[i];
          return o;
        });
      }
      return [];
    }
    function applyAgg(vals, spec) {
      if (typeof spec === "function") return spec(vals);
      const k = String(spec || "mean").toLowerCase();
      if (k === "count") return vals.length;
      if (k === "sum") return stats.sum(vals);
      if (k === "mean" || k === "avg") return stats.mean(vals);
      if (k === "median") return stats.median(vals);
      if (k === "sd" || k === "std") return stats.sd(vals);
      if (k === "var") return stats.var(vals);
      if (k === "min") return stats.min(vals);
      if (k === "max") return stats.max(vals);
      if (k === "first") return vals[0];
      if (k === "last") return vals[vals.length - 1];
      if (k === "nunique") return new Set(vals).size;
      return stats.mean(vals);
    }
    function makeDf(rows) {
      const data = toRowObjects(rows);
      const api = {
        __isDf: true,
        rows: data,
        count() { return data.length; },
        columns() { return data.length ? Object.keys(data[0]) : []; },
        col(name) { return data.map((r) => r[name]); },
        head(n = 10) { return makeDf(data.slice(0, Math.max(0, n))); },
        tail(n = 10) { return makeDf(data.slice(-Math.max(0, n))); },
        toRows() { return data.map((r) => ({ ...r })); },
        filter(fn) { return makeDf(data.filter((r, i) => fn(r, i))); },
        select(cols) {
          const list = Array.isArray(cols) ? cols : [cols];
          return makeDf(data.map((r) => { const o = {}; for (const c of list) o[c] = r[c]; return o; }));
        },
        mutate(fnOrMap) {
          if (typeof fnOrMap === "function") return makeDf(data.map((r, i) => ({ ...r, ...(fnOrMap(r, i) || {}) })));
          const entries = Object.entries(fnOrMap || {});
          return makeDf(data.map((r, i) => {
            const o = { ...r };
            for (const [k, v] of entries) o[k] = typeof v === "function" ? v(o, i) : v;
            return o;
          }));
        },
        sort(by, desc = false) {
          const keys = Array.isArray(by) ? by : [by];
          const copy = data.slice();
          copy.sort((a, b) => {
            for (const k of keys) {
              const col = typeof k === "string" ? k : k.col;
              const dir = (typeof k === "object" && k.desc != null ? k.desc : desc) ? -1 : 1;
              const va = a[col], vb = b[col];
              const na = toNum(va), nb = toNum(vb);
              if (Number.isFinite(na) && Number.isFinite(nb)) { if (na !== nb) return (na - nb) * dir; }
              else { const sa = String(va ?? ""), sb = String(vb ?? ""); if (sa !== sb) return (sa < sb ? -1 : 1) * dir; }
            }
            return 0;
          });
          return makeDf(copy);
        },
        sortBy(by, desc = false) { return api.sort(by, desc); },
        agg(spec) {
          const out = {};
          for (const [outKey, def] of Object.entries(spec || {})) {
            if (typeof def === "function") out[outKey] = def(data);
            else if (typeof def === "string") out[outKey] = applyAgg(data.map((r) => r[outKey]), def);
            else if (Array.isArray(def)) out[outKey] = applyAgg(data.map((r) => r[def[0]]), def[1]);
            else if (def && typeof def === "object") out[outKey] = applyAgg(data.map((r) => r[def.col || outKey]), def.fn || def.metric || "mean");
          }
          return out;
        },
        groupBy(keys) {
          const ks = Array.isArray(keys) ? keys : [keys];
          const groups = new Map();
          for (const r of data) {
            const gk = ks.map((k) => String(r[k] ?? "")).join("\\u0001");
            if (!groups.has(gk)) groups.set(gk, { keyObj: Object.fromEntries(ks.map((k) => [k, r[k]])), rows: [] });
            groups.get(gk).rows.push(r);
          }
          return {
            groups,
            agg(spec) {
              const out = [];
              for (const g of groups.values()) {
                const sub = makeDf(g.rows);
                out.push({ ...g.keyObj, ...sub.agg(spec) });
              }
              return makeDf(out);
            },
            map(fn) {
              const out = [];
              for (const g of groups.values()) out.push(fn(makeDf(g.rows), g.keyObj));
              return out;
            }
          };
        },
        join(other, on, mode = "inner") {
          const right = toRowObjects(other);
          const ks = Array.isArray(on) ? on : [on];
          const idx = new Map();
          for (const r of right) {
            const k = ks.map((c) => String(r[c] ?? "")).join("\\u0001");
            if (!idx.has(k)) idx.set(k, []);
            idx.get(k).push(r);
          }
          const out = [];
          for (const l of data) {
            const k = ks.map((c) => String(l[c] ?? "")).join("\\u0001");
            const matches = idx.get(k);
            if (matches && matches.length) {
              for (const r of matches) out.push({ ...r, ...l });
            } else if (mode === "left") {
              out.push({ ...l });
            }
          }
          return makeDf(out);
        },
        describe(cols) {
          const list = Array.isArray(cols) && cols.length ? cols : api.columns();
          return list.map((c) => {
            const xs = numArr(data.map((r) => r[c]));
            return {
              col: c, n: xs.length, missing: data.length - xs.length,
              mean: stats.mean(xs), sd: stats.sd(xs), min: stats.min(xs),
              p25: stats.quantile(xs, 0.25), median: stats.median(xs), p75: stats.quantile(xs, 0.75), max: stats.max(xs)
            };
          });
        },
        pivot(indexCol, pivotCol, valCol, aggFn = "sum") {
          const pVals = [...new Set(data.map((r) => String(r[pivotCol] ?? "")))];
          const byIdx = new Map();
          for (const r of data) {
            const iv = r[indexCol], ik = String(iv ?? ""), pk = String(r[pivotCol] ?? "");
            if (!byIdx.has(ik)) byIdx.set(ik, { [indexCol]: iv, _buckets: Object.fromEntries(pVals.map((p) => [p, []])) });
            byIdx.get(ik)._buckets[pk].push(r[valCol]);
          }
          return makeDf([...byIdx.values()].map((entry) => {
            const row = { [indexCol]: entry[indexCol] };
            for (const p of pVals) {
              const b = entry._buckets[p];
              row[p] = b.length ? applyAgg(b, aggFn) : null;
            }
            return row;
          }));
        },
        rolling(col, win, fn = "mean") {
          const w = Math.max(1, Math.trunc(win || 1));
          const vals = data.map((r) => r[col]);
          return vals.map((_, i) => (i + 1 < w ? null : applyAgg(vals.slice(i + 1 - w, i + 1), fn)));
        }
      };
      return api;
    }
    const df = Object.assign((input) => makeDf(input), {
      from: makeDf,
      filter: (rows, fn) => makeDf(rows).filter(fn).toRows(),
      select: (rows, cols) => makeDf(rows).select(cols).toRows(),
      mutate: (rows, fn) => makeDf(rows).mutate(fn).toRows(),
      groupBy: (rows, keys) => makeDf(rows).groupBy(keys),
      agg: (rows, spec) => makeDf(rows).agg(spec),
      join: (a, b, on, mode) => makeDf(a).join(b, on, mode).toRows(),
      sort: (rows, by, desc) => makeDf(rows).sort(by, desc).toRows(),
      sortBy: (rows, by, desc) => makeDf(rows).sort(by, desc).toRows(),
      head: (rows, n) => makeDf(rows).head(n).toRows(),
      describe: (rows, cols) => makeDf(rows).describe(cols),
      pivot: (rows, i, p, v, fn) => makeDf(rows).pivot(i, p, v, fn).toRows(),
      rolling: (arr, win, fn = "mean") => {
        const w = Math.max(1, Math.trunc(win || 1));
        return arr.map((_, i) => (i + 1 < w ? null : applyAgg(arr.slice(i + 1 - w, i + 1), fn)));
      }
    });

    /* --- 6. Safe Output Emitters --- */
    const fmtArg = (a) => {
      if (typeof a === "string") return a;
      try { return JSON.stringify(a); } catch { return String(a); }
    };
    const print = (...args) => {
      const line = args.map(fmtArg).join(" ");
      if (__collect.stdoutLen < ${MAX_STDOUT_CHARS}) {
        const take = line.slice(0, Math.max(0, ${MAX_STDOUT_CHARS} - __collect.stdoutLen));
        __collect.logs.push(take);
        __collect.stdoutLen += take.length + 1;
      }
    };
    const emitTable = (name, rowsInput, meta) => {
      if (__collect.tables.length >= ${MAX_EMIT_TABLES}) throw new Error("emitTable 最多导出 ${MAX_EMIT_TABLES} 张表。");
      let columns = [], rows = [];
      if (rowsInput && rowsInput.__isDf) rowsInput = rowsInput.toRows();
      if (rowsInput && !Array.isArray(rowsInput) && Array.isArray(rowsInput.columns) && Array.isArray(rowsInput.rows)) {
        columns = rowsInput.columns.map(String);
        rows = rowsInput.rows;
      } else if (Array.isArray(rowsInput) && rowsInput.length) {
        if (typeof rowsInput[0] === "object" && !Array.isArray(rowsInput[0])) {
          const colSet = new Set();
          for (const r of rowsInput) if (r && typeof r === "object") for (const k of Object.keys(r)) colSet.add(k);
          columns = [...colSet];
          rows = rowsInput.map((r) => columns.map((c) => (r && Object.prototype.hasOwnProperty.call(r, c) ? r[c] : null)));
        } else if (Array.isArray(rowsInput[0])) {
          columns = rowsInput[0].map((_, i) => "col_" + (i + 1));
          rows = rowsInput;
        }
      }
      if (__collect.totalRows + rows.length > ${MAX_EMIT_ROWS_TOTAL}) throw new Error("emitTable 总行数超过上限 ${MAX_EMIT_ROWS_TOTAL}。");
      __collect.totalRows += rows.length;
      __collect.tables.push({ name: String(name || ("script_table_" + (__collect.tables.length + 1))), columns, rows, meta: meta && typeof meta === "object" ? meta : {} });
    };
    const emitChart = (spec) => {
      if (!spec || typeof spec !== "object") return;
      if (__collect.charts.length >= ${MAX_EMIT_CHARTS}) return;
      __collect.charts.push(JSON.parse(JSON.stringify(spec)));
    };
    const emitFact = (key, value, unit, note) => {
      if (__collect.facts.length >= ${MAX_EMIT_FACTS}) return;
      __collect.facts.push({
        key: String(key || ("fact_" + (__collect.facts.length + 1))),
        value,
        ...(unit != null && unit !== "" ? { unit: String(unit) } : {}),
        ...(note != null && note !== "" ? { note: String(note) } : {})
      });
    };

    /* --- 7. Freeze Tables & Params Snapshots --- */
    const tables = Object.create(null);
    const rawTables = __in.tables || {};
    for (const [tid, tbl] of Object.entries(rawTables)) {
      const cols = Array.isArray(tbl.columns) ? tbl.columns.slice() : [];
      const rawRows = Array.isArray(tbl.rows) ? tbl.rows : [];
      const records = rawRows.map((r) => {
        if (r && typeof r === "object" && !Array.isArray(r)) return Object.freeze({ ...r });
        const o = {};
        for (let i = 0; i < cols.length; i++) o[cols[i]] = r[i];
        return Object.freeze(o);
      });
      tables[tid] = Object.freeze({
        id: tid,
        name: String(tbl.name || tid),
        columns: Object.freeze(cols),
        rows: Object.freeze(rawRows),
        records: Object.freeze(records)
      });
    }
    Object.freeze(tables);
    const params = Object.freeze(__in.params && typeof __in.params === "object" ? __in.params : {});
    const safeConsole = Object.freeze({ log: print, info: print, warn: print, error: print });
    return { tables, params, df, stats, fin, mat, rng, randn, emitTable, emitChart, emitFact, print, log: print, console: safeConsole };
  }
  `;

  async function snapshotTables(ctx, requestedIds) {
    const out = {};
    if (!ctx?.tables || typeof ctx.tables.entries !== "function") return out;
    const ids = Array.isArray(requestedIds) && requestedIds.length
      ? requestedIds.map(String)
      : [...ctx.tables.keys()];
    let rowBudget = MAX_EMIT_ROWS_TOTAL;
    for (const id of ids) {
      const entry = ctx.tables.get(id);
      if (!entry || rowBudget <= 0) continue;
      let ds = null;
      if (entry.rows && entry.columns) {
        ds = { columns: entry.columns, rows: entry.rows };
      } else if (globalThis.FinStore?.read) {
        try { ds = await globalThis.FinStore.read(entry, { signal: ctx.signal }); } catch {}
      }
      if (!ds || !Array.isArray(ds.columns) || !Array.isArray(ds.rows)) continue;
      const takeRows = ds.rows.slice(0, rowBudget);
      rowBudget -= takeRows.length;
      out[id] = { name: entry.name || id, columns: ds.columns.slice(), rows: takeRows };
    }
    return out;
  }

  function getNodeVm() {
    if (typeof process !== "undefined" && typeof process.getBuiltinModule === "function") {
      try { const m = process.getBuiltinModule("node:vm"); if (m) return m; } catch {}
    }
    if (typeof require === "function") {
      try { return require("node:vm"); } catch {}
    }
    if (globalThis.__findexNodeVm) return globalThis.__findexNodeVm;
    return null;
  }

  function runInNodeVm(code, inputPayload, timeoutMs) {
    const vm = getNodeVm();
    if (!vm) throw new Error("SANDBOX_UNAVAILABLE: node:vm 不可用。");
    const t0 = Date.now();
    // Pass ONLY a primitive JSON string across the VM boundary so zero host objects leak into the sandbox realm.
    const sandbox = Object.create(null);
    sandbox.__findexInputJson = JSON.stringify(inputPayload);
    const vmCtx = vm.createContext(sandbox, {
      name: "findex-sandbox",
      codeGeneration: { strings: false, wasm: false }
    });
    const wrapper = `"use strict";
${SANDBOX_STDLIB_SRC}
(function(){
  const __in = JSON.parse(__findexInputJson);
  const __collect = { logs: [], stdoutLen: 0, tables: [], charts: [], facts: [], totalRows: 0 };
  const __api = __createFindexStdlib(__in, __collect);
  const { tables, params, df, stats, fin, mat, rng, randn, emitTable, emitChart, emitFact, print, log, console } = __api;
  const __fn = function(tables, params, df, stats, fin, mat, rng, randn, emitTable, emitChart, emitFact, print, log, console) {
    "use strict";
${code}
  };
  let __ok = true, __res = null, __err = null;
  try {
    __res = __fn.call(undefined, tables, params, df, stats, fin, mat, rng, randn, emitTable, emitChart, emitFact, print, log, console);
  } catch (e) {
    __ok = false;
    __err = e && e.message ? String(e.message) : String(e);
  }
  const __safeClone = (v) => {
    try { return v === undefined ? null : JSON.parse(JSON.stringify(v, (_, x) => (typeof x === "number" && !Number.isFinite(x) ? null : x))); }
    catch { return String(v); }
  };
  return JSON.stringify({
    ok: __ok,
    result: __safeClone(__res),
    logs: __collect.logs,
    stdout: __collect.logs.join("\\n").slice(0, ${MAX_STDOUT_CHARS}),
    emittedTables: __collect.tables,
    emittedCharts: __collect.charts,
    emittedFacts: __collect.facts,
    error: __err
  });
})();`;
    try {
      const rawOut = vm.runInContext(wrapper, vmCtx, {
        timeout: timeoutMs,
        filename: "findex-sandbox.js",
        displayErrors: true
      });
      const parsed = JSON.parse(rawOut);
      return {
        ...parsed,
        elapsedMs: Date.now() - t0,
        runtime: "node_vm"
      };
    } catch (err) {
      const msg = err && err.message ? String(err.message) : String(err);
      return {
        ok: false,
        result: null,
        logs: [],
        stdout: "",
        emittedTables: [],
        emittedCharts: [],
        emittedFacts: [],
        elapsedMs: Date.now() - t0,
        runtime: "node_vm",
        error: /timed out/i.test(msg) ? `脚本执行超时（>${timeoutMs}ms），已强行终止。` : msg
      };
    }
  }

  function runInBrowserWorker(code, inputPayload, timeoutMs, signal) {
    return new Promise((resolve) => {
      if (typeof document === "undefined" || typeof MessageChannel === "undefined") {
        resolve({
          ok: false, result: null, logs: [], stdout: "", emittedTables: [], emittedCharts: [], emittedFacts: [],
          elapsedMs: 0, runtime: "browser_worker",
          error: "SANDBOX_UNAVAILABLE: 当前环境不支持隔离浏览器沙盒，请改用 finance 或 calculate 工具。"
        });
        return;
      }
      const t0 = Date.now();
      const frame = document.createElement("iframe");
      frame.hidden = true;
      frame.setAttribute("sandbox", "allow-scripts");
      const channel = new MessageChannel();
      let settled = false;
      function finish(res) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { channel.port1.close(); } catch {}
        try { frame.remove(); } catch {}
        if (signal) signal.removeEventListener("abort", onAbort);
        resolve({ ...res, elapsedMs: Date.now() - t0, runtime: "browser_worker" });
      }
      const onAbort = () => finish({
        ok: false, result: null, logs: [], stdout: "", emittedTables: [], emittedCharts: [], emittedFacts: [],
        error: "脚本执行已被用户中止。"
      });
      const timer = setTimeout(() => finish({
        ok: false, result: null, logs: [], stdout: "", emittedTables: [], emittedCharts: [], emittedFacts: [],
        error: `脚本执行超时（>${timeoutMs}ms），已强行终止隔离线程。`
      }), timeoutMs);
      if (signal) {
        if (signal.aborted) { onAbort(); return; }
        signal.addEventListener("abort", onAbort, { once: true });
      }
      channel.port1.onmessage = ({ data }) => {
        if (!data || typeof data !== "object") {
          finish({ ok: false, result: null, logs: [], stdout: "", emittedTables: [], emittedCharts: [], emittedFacts: [], error: "沙盒返回异常。" });
          return;
        }
        finish(data);
      };

      const workerScript = `"use strict";
(function(){
  const blocked = ["fetch","XMLHttpRequest","WebSocket","EventSource","importScripts","indexedDB","caches","BroadcastChannel","SharedWorker","Worker","navigator","performance"];
  for (let i = 0; i < blocked.length; i++) {
    try { Object.defineProperty(self, blocked[i], { value: undefined, configurable: false, writable: false }); } catch {}
  }
})();
${SANDBOX_STDLIB_SRC}
self.onmessage = function(ev) {
  const __in = ev.data.input;
  const __userCode = ev.data.code;
  const __collect = { logs: [], stdoutLen: 0, tables: [], charts: [], facts: [], totalRows: 0 };
  const __api = __createFindexStdlib(__in, __collect);
  const { tables, params, df, stats, fin, mat, rng, randn, emitTable, emitChart, emitFact, print, log, console } = __api;
  let __ok = true, __res = null, __err = null;
  try {
    const __runner = new Function(
      "tables","params","df","stats","fin","mat","rng","randn","emitTable","emitChart","emitFact","print","log","console",
      "self","globalThis","window","postMessage","Function",
      '"use strict";\\n' + __userCode
    );
    __res = __runner.call(
      undefined, tables, params, df, stats, fin, mat, rng, randn, emitTable, emitChart, emitFact, print, log, console,
      undefined, undefined, undefined, undefined, undefined
    );
  } catch (e) {
    __ok = false;
    __err = e && e.message ? String(e.message) : String(e);
  }
  const __safeClone = (v) => {
    try { return v === undefined ? null : JSON.parse(JSON.stringify(v, (_, x) => (typeof x === "number" && !Number.isFinite(x) ? null : x))); }
    catch { return String(v); }
  };
  self.postMessage({
    ok: __ok,
    result: __safeClone(__res),
    logs: __collect.logs,
    stdout: __collect.logs.join("\\n").slice(0, ${MAX_STDOUT_CHARS}),
    emittedTables: __collect.tables,
    emittedCharts: __collect.charts,
    emittedFacts: __collect.facts,
    error: __err
  });
};`;

      frame.onload = () => {
        if (settled) return;
        try {
          frame.contentWindow.postMessage(
            { workerScript, code, input: inputPayload },
            "*",
            [channel.port2]
          );
        } catch (e) {
          finish({ ok: false, result: null, logs: [], stdout: "", emittedTables: [], emittedCharts: [], emittedFacts: [], error: e?.message || "沙盒通信启动失败。" });
        }
      };

      // Construct script tags dynamically so studio/export.mjs single-file bundler never matches literal closing tags.
      const SC_O = "<" + "script>";
      const SC_C = "<" + "/script>";
      frame.srcdoc =
        '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' \'unsafe-eval\' blob:; worker-src blob:; connect-src \'none\'">' +
        SC_O +
        "addEventListener('message',function boot(ev){" +
        "if(ev.source!==parent||!ev.ports[0])return;" +
        "removeEventListener('message',boot);" +
        "const port=ev.ports[0];" +
        "try{" +
        "const url=URL.createObjectURL(new Blob([ev.data.workerScript],{type:'text/javascript'}));" +
        "const w=new Worker(url);" +
        "w.onmessage=function(e){port.postMessage(e.data);w.terminate();URL.revokeObjectURL(url);};" +
        "w.onerror=function(e){port.postMessage({ok:false,result:null,logs:[],stdout:'',emittedTables:[],emittedCharts:[],emittedFacts:[],error:e.message||'沙盒线程执行错误'});w.terminate();URL.revokeObjectURL(url);};" +
        "w.postMessage({code:ev.data.code,input:ev.data.input});" +
        "}catch(e){port.postMessage({ok:false,result:null,logs:[],stdout:'',emittedTables:[],emittedCharts:[],emittedFacts:[],error:e&&e.message?e.message:'SANDBOX_UNAVAILABLE'});}" +
        "});" +
        SC_C;
      document.body.append(frame);
    });
  }

  async function runScript(code, ctx = {}, opts = {}) {
    const src = String(code || "");
    if (!src.trim()) throw Error("run_script 缺少有效的 JavaScript code。");
    if (src.length > MAX_CODE_CHARS) throw Error(`run_script 代码过长（上限 ${MAX_CODE_CHARS} 字符）。`);
    const timeoutMs = Math.max(200, Math.min(MAX_TIMEOUT_MS, Math.trunc(Number(opts.timeoutMs) || DEFAULT_TIMEOUT_MS)));
    const seed = Number.isFinite(Number(opts.seed)) ? Math.trunc(Number(opts.seed)) : 42;
    const params = opts.params && typeof opts.params === "object" ? opts.params : {};
    const tables = await snapshotTables(ctx, opts.tables);
    const inputPayload = { tables, params, seed };
    const scriptHash = hashScript(src);

    const isBrowser = typeof document !== "undefined" && typeof window !== "undefined" && typeof MessageChannel !== "undefined";
    const vmAvailable = Boolean(getNodeVm());
    let execRes;
    if (isBrowser && opts.preferRuntime !== "node_vm") {
      execRes = await runInBrowserWorker(src, inputPayload, timeoutMs, ctx?.signal || opts.signal);
    } else if (vmAvailable) {
      execRes = runInNodeVm(src, inputPayload, timeoutMs);
    } else if (isBrowser) {
      execRes = await runInBrowserWorker(src, inputPayload, timeoutMs, ctx?.signal || opts.signal);
    } else {
      execRes = {
        ok: false, result: null, logs: [], stdout: "", emittedTables: [], emittedCharts: [], emittedFacts: [],
        elapsedMs: 0, runtime: "none", error: "SANDBOX_UNAVAILABLE: 当前环境无可用隔离沙盒。"
      };
    }

    return {
      ok: Boolean(execRes.ok),
      scriptHash,
      result: execRes.result ?? null,
      stdout: String(execRes.stdout || ""),
      logs: Array.isArray(execRes.logs) ? execRes.logs : [],
      emittedTables: Array.isArray(execRes.emittedTables) ? execRes.emittedTables : [],
      emittedCharts: Array.isArray(execRes.emittedCharts) ? execRes.emittedCharts : [],
      emittedFacts: Array.isArray(execRes.emittedFacts) ? execRes.emittedFacts : [],
      elapsedMs: Number(execRes.elapsedMs) || 0,
      runtime: execRes.runtime || "unknown",
      ...(execRes.error ? { error: String(execRes.error) } : {})
    };
  }

  const exported = Object.freeze({
    runScript,
    run: runScript,
    hashScript
  });
  globalThis.FinSandbox = exported;
  globalThis.FinDeskSandbox = exported;
  if (typeof module !== "undefined" && module.exports) module.exports = exported;
})();
