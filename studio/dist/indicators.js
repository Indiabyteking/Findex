/* Closed expression language for close-price indicators. No generated code is evaluated. */
(() => {
  "use strict";
  const binary = { add:"+", sub:"−", mul:"×", div:"÷" };
  const windows = ["sma","ema","rsi","roc","std","max","min","lag"];
  function describe(expr, depth = 0) {
    if (depth > 5 || expr == null || Array.isArray(expr)) throw Error("指标公式过于复杂或缺少参数。");
    if (expr.op === "ta") return FinTechnical.describe(expr);
    if (expr === "close") return "收盘价";
    if (typeof expr === "number" && Number.isFinite(expr) && Math.abs(expr) <= 1e9) return String(expr);
    if (Object.hasOwn(binary, expr.op)) {
      return "(" + describe(expr.a, depth+1) + " " + binary[expr.op] + " " + describe(expr.b, depth+1) + ")";
    }
    if (windows.includes(expr.op) && Number.isInteger(expr.n) && expr.n >= (expr.op === "lag" ? 1 : 2) && expr.n <= 500) {
      return expr.op.toUpperCase() + "(" + describe(expr.x, depth+1) + ", " + expr.n + ")";
    }
    throw Error("指标支持收盘价、四则运算、2–500 日滚动窗口和 1–500 日滞后。");
  }

  function calculate(expr, prices) {
    describe(expr);
    function evaluate(e) {
      if (e?.op === "ta") return FinTechnical.series(e,prices);
      if (e === "close") return prices.map(p => p.close);
      if (typeof e === "number") return prices.map(() => e);
      if (Object.hasOwn(binary,e.op)) {
        const a = evaluate(e.a), b = evaluate(e.b);
        return a.map((v,i) => {
          if (!Number.isFinite(v) || !Number.isFinite(b[i])) return null;
          const w = b[i];
          const value = e.op === "add" ? v+w : e.op === "sub" ? v-w : e.op === "mul" ? v*w : w ? v/w : NaN;
          return Number.isFinite(value) ? value : null;
        });
      }
      const x = evaluate(e.x), n = e.n;
      let ema, gain, loss, count = 0;
      return x.map((v,i) => {
        if (!Number.isFinite(v)) { count = 0; return null; }
        count++;
        if (e.op === "ema") {
          ema = count === 1 ? v : ema + 2/(n+1)*(v-ema);
          return count >= n ? ema : null;
        }
        if (e.op === "lag") return count > n ? x[i-n] : null;
        if (e.op === "roc") return count > n && x[i-n] !== 0 ? (v/x[i-n]-1)*100 : null;
        if (e.op === "rsi") {
          if (count === 1) { gain = loss = 0; return null; }
          const d = v-x[i-1], g = Math.max(d,0), l = Math.max(-d,0);
          gain = count <= n+1 ? gain + g/n : ((n-1)*gain+g)/n;
          loss = count <= n+1 ? loss + l/n : ((n-1)*loss+l)/n;
          return count <= n ? null : loss ? 100-100/(1+gain/loss) : gain ? 100 : 50;
        }
        if (count < n) return null;
        const window = x.slice(i-n+1,i+1);
        if (e.op === "max") return Math.max(...window);
        if (e.op === "min") return Math.min(...window);
        const mean = window.reduce((sum,v)=>sum+v,0)/n;
        return e.op === "sma" ? mean : Math.sqrt(window.reduce((sum,v)=>sum+(v-mean)**2,0)/n);
      });
    }
    return evaluate(expr);
  }
  globalThis.FinIndicators = Object.freeze({ describe, calculate });
})();
