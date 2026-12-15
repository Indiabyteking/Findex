/* Findex Financial Knowledge Engine: 12 Interactive Institutional Models with Live Parameter Sandboxes */
(() => {
  "use strict";

  const src = (title, url) => ({ title, url });
  const REFS = {
    bond: src("FINRA · 久期、凸性与利率风险", "https://syndication.finra.org/content/duration-what-interest-rate-hike-could-do-your-bond-portfolio"),
    allocation: src("SEC · 现代组合理论与分散化", "https://www.investor.gov/introduction-investing/getting-started/asset-allocation"),
    dcf: src("Damodaran · DCF 估值与 WACC", "https://pages.stern.nyu.edu/~adamodar/pdfiles/dcfallA.pdf"),
    pe: src("SEC · 市盈率与相对估值", "https://www.investor.gov/introduction-investing/investing-basics/glossary/price-earnings-pe-ratio"),
    compound: src("SEC · 复利与通胀调整", "https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator"),
    sharpe: src("Sharpe (1994) · The Sharpe Ratio", "https://web.stanford.edu/~wfsharpe/art/sr/SR.htm"),
    drawdown: src("MSCI · 回撤与风险指标口径", "https://www.msci.com/documents/10199/402635a5-fd5d-498e-985a-1bec8ff8d8b1"),
    factor: src("French Data Library · 多因子归因", "https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library/f-f_factors.html"),
    options: src("CBOE · 期权定价与 Greeks", "https://www.cboe.com/optionsinstitute/"),
    var: src("BIS · 巴塞尔协议 VaR / ES 框架", "https://www.bis.org/bcbs/publ/d457.htm"),
    dupont: src("CFA Institute · 杜邦分析拆解", "https://www.cfainstitute.org/"),
    yield: src("FRED · 美债期限利差与收益率曲线", "https://fred.stlouisfed.org/series/T10Y2Y"),
  };

  const r2 = (v, d = 2) => Number(Number(v).toFixed(d));
  const fmt = (v, d = 2) => Number(v).toLocaleString("zh-CN", { maximumFractionDigits: d, minimumFractionDigits: 0 });
  const sign = (v, d = 2, u = "") => (v >= 0 ? "+" : "") + fmt(v, d) + u;

  // Standard normal CDF & PDF for Black-Scholes and VaR
  function normCDF(x) {
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989422804 * Math.exp((-x * x) / 2);
    const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return x >= 0 ? 1 - p : p;
  }
  const normPDF = (x) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);

  function numberFrom(q, pattern, fallback, lo, hi, integer = false) {
    const match = q.match(pattern);
    if (!match) return fallback;
    const n = Number(match[1]) * (match[2] === "万" ? 10000 : 1);
    if (!Number.isFinite(n) || n < lo || n > hi || (integer && !Number.isInteger(n))) return fallback;
    return n;
  }

  const definitions = [
    {
      id: "duration",
      title: "久期与凸性",
      cat: "固收",
      icon: "chartLine",
      question: "降息如何影响债券价格？久期与凸性有何区别？",
      terms: [/久期|凸性|债券|债基|债市|duration|convexity|bond/i, /降息|加息|利率上升|利率下降|基点/],
      sources: [REFS.bond],
      followups: ["修正久期改为 12 年", "收益率上升 100 个基点会怎样？", "什么是收益率曲线倒挂？"],
      defaults: { duration: 7, shock: -50, convexity: 65 },
      parse(q, prev) {
        const duration = numberFrom(q, /久期[^\d−-]{0,8}(-?\d+(?:\.\d+)?)/, prev.duration ?? 7, 1, 30);
        let shock = numberFrom(q, /(\d+(?:\.\d+)?)\s*(?:个?基点|bps?\b)/i, null, 0, 300);
        if (shock === null) {
          const pp = numberFrom(q, /(\d+(?:\.\d+)?)\s*(?:个?百分点|%)/, null, 0, 3);
          shock = pp === null ? Math.abs(prev.shock ?? 50) : pp * 100;
        }
        const dir = /降息|下调|下降|下行|下跌|降低/.test(q) ? -1 : /加息|上调|上升|上行|提高/.test(q) ? 1 : Math.sign(prev.shock ?? -1);
        const convexity = numberFrom(q, /凸性[^\d-]{0,6}(\d+(?:\.\d+)?)/, prev.convexity ?? Math.round(duration * duration * 1.25), 0, 400);
        return { duration, shock: shock * (dir || -1), convexity };
      },
      evaluate(p) {
        const dy = p.shock / 10000;
        const linear = -p.duration * dy * 100;
        const convAdj = 0.5 * p.convexity * dy * dy * 100;
        const total = linear + convAdj;
        const shocks = [-200, -150, -100, -50, 0, 50, 100, 150, 200];
        const linearCurve = shocks.map((s) => r2(-p.duration * (s / 10000) * 100));
        const convexCurve = shocks.map((s) => {
          const d = s / 10000;
          return r2((-p.duration * d + 0.5 * p.convexity * d * d) * 100);
        });
        return {
          params: p,
          title: "债券久期、凸性与利率冲击敏感性",
          kpis: [
            { label: "含凸性价格变动", value: sign(total, 2, "%"), tone: total >= 0 ? "pos" : "neg" },
            { label: "一阶久期贡献", value: sign(linear, 2, "%") },
            { label: "二阶凸性保护", value: sign(convAdj, 2, "%"), tone: "pos" },
            { label: "DV01 / 百万面值", value: "¥" + fmt(p.duration * 100, 0) },
          ],
          controls: [
            { key: "duration", label: "修正久期 (年)", min: 1, max: 25, step: 0.5, unit: "年" },
            { key: "shock", label: "收益率冲击 (bp)", min: -200, max: 200, step: 10, unit: "bp" },
            { key: "convexity", label: "凸性系数", min: 0, max: 300, step: 5, unit: "" },
          ],
          paragraphs: [
            `当到期收益率${p.shock <= 0 ? "下行" : "上行"} ${Math.abs(p.shock)} bp 时，修正久期 ${p.duration} 年给出线性估算 ${sign(linear, 2, "%")}；计入正凸性（C=${p.convexity}）二阶项 ${sign(convAdj, 2, "%")} 后，综合价格变动约为 ${sign(total, 2, "%")}。`,
            "正凸性使普通固息债呈现「涨多跌少」的非对称特征：利率大幅下行时涨幅大于久期直线，利率大幅上行时跌幅小于久期直线；而含赎回权（Callable）债券或 MBS 在低利率区会出现负凸性。",
          ],
          formula: "\\frac{\\Delta P}{P} \\approx -D_{\\mathrm{mod}}\\,\\Delta y + \\frac{1}{2}\\,C\\,(\\Delta y)^2",
          substituted: `\\frac{\\Delta P}{P} \\approx -${p.duration} \\times (${(dy * 100).toFixed(2)}\\%) + \\frac{1}{2} \\times ${p.convexity} \\times (${(dy * 100).toFixed(2)}\\%)^2 = ${sign(total, 2, "\\%")}`,
          viz: {
            kind: "line",
            title: "久期线性近似 vs 含凸性价格曲线（%）",
            unit: "%",
            zeroLine: true,
            labels: shocks.map((s) => (s > 0 ? "+" : "") + s + "bp"),
            series: [
              { name: "含凸性净变动", values: convexCurve, color: "#2563EB" },
              { name: "仅一阶久期", values: linearCurve, color: "#94A3B8", dashed: true },
            ],
          },
          assumptions: [
            "假设收益率曲线平行移动且信用利差不变，实际需结合关键利率久期（KRD）拆解曲线扭转风险。",
            "政策利率降息 ≠ 长端国债收益率等幅下行，市场往往在降息落地前已提前定价（Price-in）。",
          ],
          bridge: { target: "quant", label: "用宏观高波样本验证趋势策略", prompt: "宏观周期轮动，双均线策略 10/40" },
        };
      },
    },
    {
      id: "valuation",
      title: "DCF 估值热力矩阵",
      cat: "估值",
      icon: "chartHeat",
      question: "折现率 WACC 与永续增速 g 如何共同影响 DCF 估值？",
      terms: [/折现|贴现|估值|现金流|\bdcf\b|\bwacc\b|永续增长|终值/i],
      sources: [REFS.dcf],
      followups: ["折现率改为 10%", "如何用杜邦分析拆解 ROE？", "市盈率低股票就便宜吗？"],
      defaults: { wacc: 9, growth: 2.5, fcf: 100, fcfGrowth: 10 },
      parse(q, prev) {
        const wacc = numberFrom(q, /(?:折现率|贴现率|wacc)[^\d-]{0,8}(\d+(?:\.\d+)?)\s*%?/i, prev.wacc ?? 9, 4, 18);
        const growth = numberFrom(q, /(?:永续|终值)?(?:增速|增长率)[^\d-]{0,8}(\d+(?:\.\d+)?)\s*%?/, prev.growth ?? 2.5, 0, Math.min(6, wacc - 1.5));
        return { wacc, growth: Math.min(growth, wacc - 1.5), fcf: prev.fcf ?? 100, fcfGrowth: prev.fcfGrowth ?? 10 };
      },
      evaluate(p) {
        const gSafe = Math.min(p.growth, p.wacc - 1);
        const dcfVal = (wPct, gPct) => {
          const w = wPct / 100,
            g = gPct / 100,
            fg = p.fcfGrowth / 100;
          if (w <= g + 0.005) return NaN;
          let pv = 0,
            cf = p.fcf;
          for (let t = 1; t <= 5; t++) {
            cf *= 1 + fg;
            pv += cf / (1 + w) ** t;
          }
          const tv = (cf * (1 + g)) / (w - g);
          const pvTv = tv / (1 + w) ** 5;
          return { total: pv + pvTv, pvCash: pv, pvTv, tvShare: pvTv / (pv + pvTv) };
        };
        const base = dcfVal(p.wacc, gSafe);
        const waccAxis = [p.wacc - 2, p.wacc - 1, p.wacc, p.wacc + 1, p.wacc + 2].filter((x) => x >= 3.5).map((x) => r2(x, 1));
        const gAxis = [gSafe - 1, gSafe - 0.5, gSafe, gSafe + 0.5, gSafe + 1].filter((x) => x >= 0).map((x) => r2(x, 1));
        const cells = [];
        for (const y of gAxis) {
          for (const x of waccAxis) {
            const v = dcfVal(x, y);
            cells.push({ x: x + "%", y: y + "%", val: v ? v.total : NaN });
          }
        }
        return {
          params: { ...p, growth: gSafe },
          title: "现金流折现（DCF）估值与 WACC × g 敏感性矩阵",
          kpis: [
            { label: "企业现值 EV", value: fmt(base.total, 0) + " 万", tone: "accent" },
            { label: "5年预测期现值", value: fmt(base.pvCash, 0) + " 万" },
            { label: "终值现值占比", value: fmt(base.tvShare * 100, 1) + "%", tone: base.tvShare > 0.72 ? "warn" : "" },
            { label: "EV / 初始FCF", value: fmt(base.total / p.fcf, 1) + "x" },
          ],
          controls: [
            { key: "wacc", label: "WACC 折现率", min: 5, max: 16, step: 0.5, unit: "%" },
            { key: "growth", label: "永续增速 g", min: 0, max: 5, step: 0.5, unit: "%" },
            { key: "fcfGrowth", label: "前5年 FCF 增速", min: 0, max: 25, step: 1, unit: "%" },
          ],
          paragraphs: [
            `假设基期自由现金流 ${p.fcf} 万元、前 5 年复合增速 ${p.fcfGrowth}%，在 WACC = ${p.wacc}%、永续增速 g = ${gSafe}% 下，企业价值为 ${fmt(base.total, 1)} 万元，其中终值现值占总估值的 ${fmt(base.tvShare * 100, 1)}%。`,
            "机构估值中「单点目标价」往往脆弱，核心应审查下方 WACC × g 敏感性热力矩阵：WACC 每变动 100 bp 对长久期成长资产的估值弹性可达 15%–25%。",
          ],
          formula: "\\mathrm{EV} = \\sum_{t=1}^{5} \\frac{\\mathrm{FCF}_t}{(1+\\mathrm{WACC})^t} + \\frac{\\mathrm{FCF}_5(1+g)}{(\\mathrm{WACC}-g)(1+\\mathrm{WACC})^5}",
          substituted: `\\mathrm{EV} = ${base.pvCash.toFixed(1)} + ${base.pvTv.toFixed(1)} = ${base.total.toFixed(1)}\\;\\text{万元} \\quad (\\mathrm{WACC}=${p.wacc}\\%,\\; g=${gSafe}\\%)`,
          viz: {
            kind: "heatmap",
            title: "DCF 企业价值敏感性热力矩阵（万元 · 横轴 WACC / 纵轴永续 g）",
            grid: { xLabel: "WACC", yLabel: "永续 g", xs: waccAxis.map((v) => v + "%"), ys: gAxis.map((v) => v + "%"), cells },
            valueKey: "val",
            activeX: p.wacc + "%",
            activeY: gSafe + "%",
          },
          assumptions: [
            "自由现金流（FCFF）必须与加权平均资本成本（WACC）口径匹配；股权现金流（FCFE）则须配对股权资本成本 Ke。",
            "永续增速 g 长期不应高于名义 GDP 潜在增速，否则终值假设会系统性高估企业价值。",
          ],
        };
      },
    },
    {
      id: "diversification",
      title: "有效前沿与分散化",
      cat: "配置",
      icon: "target",
      question: "为什么低相关资产能降低组合风险？有效前沿如何弯曲？",
      terms: [/分散|相关性|相关系数|资产配置|有效前沿|马科维茨|股债|diversif|correlation|frontier/i],
      sources: [REFS.allocation],
      followups: ["相关系数改为 -0.3", "股票权重改为 70%", "什么是 VaR 与尾部风险？"],
      defaults: { w: 45, rho: 0.1, r1: 9.5, r2: 3.5, s1: 20, s2: 6.5 },
      parse(q, prev) {
        const w = numberFrom(q, /(?:股票|风险资产|资产A).*?权重[^\d-]{0,6}(\d+(?:\.\d+)?)\s*%?/i, prev.w ?? 45, 0, 100);
        const rho = numberFrom(q, /相关(?:系数|性)[^\d-]{0,8}(-?\d+(?:\.\d+)?)/, prev.rho ?? 0.1, -1, 1);
        return { ...(prev || {}), w, rho, r1: 9.5, r2: 3.5, s1: 20, s2: 6.5 };
      },
      evaluate(p) {
        const calc = (wPct) => {
          const w1 = wPct / 100,
            w2 = 1 - w1;
          const ret = w1 * p.r1 + w2 * p.r2;
          const vol = Math.sqrt(Math.max(0, (w1 * p.s1) ** 2 + (w2 * p.s2) ** 2 + 2 * w1 * w2 * p.s1 * p.s2 * p.rho));
          return { x: vol, y: ret, w: wPct, sharpe: vol > 0 ? (ret - 2) / vol : 0, label: `股 ${wPct}% / 债 ${100 - wPct}% · σ=${vol.toFixed(1)}% · R=${ret.toFixed(1)}%` };
        };
        const frontier = Array.from({ length: 21 }, (_, i) => calc(i * 5));
        const cur = calc(p.w);
        const minVar = frontier.reduce((a, b) => (b.x < a.x ? b : a), frontier[0]);
        const linearVol = (p.w / 100) * p.s1 + (1 - p.w / 100) * p.s2;
        const benefit = linearVol - cur.x;
        const curIdx = Math.round(p.w / 5);
        return {
          params: p,
          title: "马科维茨有效前沿与资产分散化红利",
          kpis: [
            { label: "组合年化波动 σ", value: fmt(cur.x, 2) + "%", tone: "accent" },
            { label: "预期年化收益", value: fmt(cur.y, 2) + "%", tone: "pos" },
            { label: "分散化降波红利", value: "-" + fmt(benefit, 2) + "%", tone: "pos" },
            { label: "最小方差股权重", value: minVar.w + "%" },
          ],
          controls: [
            { key: "w", label: "股票权重 w₁", min: 0, max: 100, step: 5, unit: "%" },
            { key: "rho", label: "股债相关系数 ρ", min: -0.9, max: 1.0, step: 0.1, unit: "" },
          ],
          paragraphs: [
            `假设股票（预期收益 ${p.r1}% / 波动 ${p.s1}%）与债券（${p.r2}% / ${p.s2}%）按 ${p.w}% : ${100 - p.w}% 配置，相关系数 ρ = ${p.rho}。组合波动率为 ${fmt(cur.x, 2)}%，较线性加权波动（${fmt(linearVol, 2)}%）降低 ${fmt(benefit, 2)} 个百分点。`,
            "拖动下方 ρ 滑块即可观察马科维茨「弯弓效应」：当 ρ 趋近 +1 时前沿退化为直线；当 ρ ≤ 0 时配置一定比例高波动股票反而能使总风险低于纯债组合。",
          ],
          formula: "\\sigma_p = \\sqrt{w_1^2\\sigma_1^2 + w_2^2\\sigma_2^2 + 2 w_1 w_2 \\sigma_1 \\sigma_2 \\rho}",
          substituted: `\\sigma_p = \\sqrt{${(p.w / 100).toFixed(2)}^2 \\cdot 20^2 + ${(1 - p.w / 100).toFixed(2)}^2 \\cdot 6.5^2 + 2 \\cdot ${(p.w / 100).toFixed(2)} \\cdot ${(1 - p.w / 100).toFixed(2)} \\cdot 20 \\cdot 6.5 \\cdot (${p.rho})} = ${cur.x.toFixed(2)}\\%`,
          viz: { kind: "frontier", title: "双资产风险-收益有效前沿（绿点为当前配置）", points: frontier, currentIdx: curIdx },
          assumptions: [
            "极端流动性危机（如 2020.03、2022 股债双杀）下，历史低相关资产的尾部相关性会骤升向 +1。",
            "实盘资产配置应使用收缩协方差矩阵或风险平价（Risk Parity）以减少样本外估计误差。",
          ],
        };
      },
    },
    {
      id: "options",
      title: "期权定价与 Greeks",
      cat: "衍生品",
      icon: "activity",
      question: "Black-Scholes 期权如何定价？波动率与到期时间如何影响期权价值？",
      terms: [/期权|black.?scholes|greeks|delta|gamma|vega|theta|隐含波动率|看涨|看跌|option/i],
      sources: [REFS.options],
      followups: ["波动率改为 40%", "标的价格改为 110", "什么是 VaR 与尾部风险？"],
      defaults: { spot: 100, strike: 100, vol: 25, days: 90, rf: 3 },
      parse(q, prev) {
        const spot = numberFrom(q, /(?:标的|现价|股价)[^\d-]{0,6}(\d+(?:\.\d+)?)/, prev.spot ?? 100, 50, 150);
        const strike = numberFrom(q, /(?:行权价|执行价|K)[^\d-]{0,6}(\d+(?:\.\d+)?)/i, prev.strike ?? 100, 60, 140);
        const vol = numberFrom(q, /波动率[^\d-]{0,6}(\d+(?:\.\d+)?)\s*%?/, prev.vol ?? 25, 5, 80);
        const days = numberFrom(q, /(\d+)\s*天/, prev.days ?? 90, 7, 365, true);
        return { spot, strike, vol, days, rf: prev.rf ?? 3 };
      },
      evaluate(p) {
        const bsCall = (S) => {
          const K = p.strike,
            r = p.rf / 100,
            sig = p.vol / 100,
            T = Math.max(p.days / 365, 1 / 365);
          const d1 = (Math.log(S / K) + (r + 0.5 * sig * sig) * T) / (sig * Math.sqrt(T));
          const d2 = d1 - sig * Math.sqrt(T);
          const call = S * normCDF(d1) - K * Math.exp(-r * T) * normCDF(d2);
          const delta = normCDF(d1);
          const gamma = normPDF(d1) / (S * sig * Math.sqrt(T));
          const vega = (S * normPDF(d1) * Math.sqrt(T)) / 100;
          const theta = (-(S * normPDF(d1) * sig) / (2 * Math.sqrt(T)) - r * K * Math.exp(-r * T) * normCDF(d2)) / 365;
          return { call, intrinsic: Math.max(0, S - K), delta, gamma, vega, theta };
        };
        const cur = bsCall(p.spot);
        const spots = Array.from({ length: 13 }, (_, i) => Math.round(p.strike * (0.7 + i * 0.05)));
        return {
          params: p,
          title: "欧式看涨期权 Black-Scholes 定价与 Greeks 曲面",
          kpis: [
            { label: "期权理论价 C", value: "¥" + fmt(cur.call, 2), tone: "accent" },
            { label: "Delta (Δ)", value: fmt(cur.delta, 3), tone: "pos" },
            { label: "Vega (每+1%σ)", value: "+" + fmt(cur.vega, 2) },
            { label: "Theta (每日衰减)", value: fmt(cur.theta, 3), tone: "neg" },
          ],
          controls: [
            { key: "spot", label: "标的价格 S", min: 70, max: 130, step: 2, unit: "" },
            { key: "vol", label: "隐含波动率 σ", min: 10, max: 70, step: 5, unit: "%" },
            { key: "days", label: "剩余到期天数 T", min: 10, max: 360, step: 10, unit: "天" },
          ],
          paragraphs: [
            `标的 S=${p.spot}、行权价 K=${p.strike}、波动率 σ=${p.vol}%、剩余 ${p.days} 天（无风险利率 ${p.rf}%）时，欧式看涨期权理论价值为 ${fmt(cur.call, 2)}（内在价值 ${fmt(cur.intrinsic, 2)} + 时间价值 ${fmt(cur.call - cur.intrinsic, 2)}）。`,
            `Greeks 风险画像：标的每涨 1 元期权约涨 ${fmt(cur.delta, 2)} 元（Gamma=${fmt(cur.gamma, 4)}）；隐含波动率每上升 1% 期权增值 ${fmt(cur.vega, 2)}；而时间流逝每天带来 ${fmt(cur.theta, 3)} 的 Theta 损耗。`,
          ],
          formula: "C = S\\,N(d_1) - K e^{-rT} N(d_2), \\qquad d_1 = \\frac{\\ln(S/K) + \\left(r + \\frac{1}{2}\\sigma^2\\right)T}{\\sigma\\sqrt{T}}, \\quad d_2 = d_1 - \\sigma\\sqrt{T}",
          substituted: `C(${p.spot}) = \\underbrace{${cur.intrinsic.toFixed(2)}}_{\\text{内在价值}} + \\underbrace{${(cur.call - cur.intrinsic).toFixed(2)}}_{\\text{时间价值}} = ${cur.call.toFixed(2)}, \\quad \\Delta = ${cur.delta.toFixed(3)}, \\; \\Gamma = ${cur.gamma.toFixed(4)}`,
          viz: {
            kind: "line",
            title: "期权理论价值曲线 vs 到期日内在价值（横轴标的价格 S）",
            unit: "",
            labels: spots.map((s) => "S=" + s),
            series: [
              { name: "BS 理论价", values: spots.map((s) => r2(bsCall(s).call)), color: "#2563EB" },
              { name: "到期内在价值", values: spots.map((s) => r2(bsCall(s).intrinsic)), color: "#94A3B8", dashed: true },
            ],
          },
          assumptions: [
            "BS 模型假定波动率为常数且标的连续对数正态分布，真实市场存在波动率微笑（Volatility Smile）与跳空风险。",
            "平值（ATM）且临近到期时 Gamma 与 Theta 均达到峰值，卖方需严控尾部风控。",
          ],
        };
      },
    },
    {
      id: "factors",
      title: "多因子归因瀑布",
      cat: "因子",
      icon: "chartWaterfall",
      question: "Fama–French 三因子如何拆解组合超额收益？",
      terms: [/三因子|因子|fama|french|\bsmb\b|\bhml\b|风格暴露|收益归因|alpha/i],
      sources: [REFS.factor],
      followups: ["市场暴露改为 1.2", "规模暴露改为 0.8", "如何检验因子统计显著性？"],
      defaults: { betaM: 0.95, betaS: 0.4, betaH: 0.3, alpha: 0.45 },
      parse(q, prev) {
        const betaM = numberFrom(q, /(?:市场(?:因子)?(?:暴露|贝塔)|beta)[^\d-]{0,8}(-?\d+(?:\.\d+)?)/i, prev.betaM ?? 0.95, -2, 2.5);
        const betaS = numberFrom(q, /(?:规模|smb)[^\d-]{0,8}(-?\d+(?:\.\d+)?)/i, prev.betaS ?? 0.4, -2, 2);
        const betaH = numberFrom(q, /(?:价值|hml)[^\d-]{0,8}(-?\d+(?:\.\d+)?)/i, prev.betaH ?? 0.3, -2, 2);
        return { betaM, betaS, betaH, alpha: prev.alpha ?? 0.45 };
      },
      evaluate(p) {
        const fM = 2.2,
          fS = -1.1,
          fH = 1.6;
        const cM = p.betaM * fM,
          cS = p.betaS * fS,
          cH = p.betaH * fH;
        const total = p.alpha + cM + cS + cH;
        return {
          params: p,
          title: "Fama–French 三因子收益归因瀑布分解",
          kpis: [
            { label: "组合超额收益", value: sign(total, 2, "%"), tone: total >= 0 ? "pos" : "neg" },
            { label: "特质 Alpha (α)", value: sign(p.alpha, 2, "%"), tone: p.alpha >= 0 ? "pos" : "neg" },
            { label: "市场贡献 βₘRₘ", value: sign(cM, 2, "%") },
            { label: "风格净贡献", value: sign(cS + cH, 2, "%") },
          ],
          controls: [
            { key: "betaM", label: "市场暴露 βₘ", min: 0, max: 1.8, step: 0.1, unit: "" },
            { key: "betaS", label: "规模暴露 βₛ (SMB)", min: -1, max: 1.5, step: 0.1, unit: "" },
            { key: "betaH", label: "价值暴露 βₕ (HML)", min: -1, max: 1.5, step: 0.1, unit: "" },
            { key: "alpha", label: "选股 Alpha", min: -1.5, max: 2.0, step: 0.1, unit: "%" },
          ],
          paragraphs: [
            `假设当期市场超额收益 +2.2%、小盘因子 SMB −1.1%、价值因子 HML +1.6%。组合总超额收益 ${sign(total, 2, "%")} 可精确拆解为：Alpha ${sign(p.alpha, 2, "%")} + 市场 ${sign(cM, 2, "%")} + 规模 ${sign(cS, 2, "%")} + 价值 ${sign(cH, 2, "%")}。`,
            "归因的核心价值在于区分「真正选股能力（α）」与「隐性风格押注（Smart Beta）」：许多看似跑赢基准的产品，剔除小盘/动量暴露后真实 Alpha 并不显著。",
          ],
          formula: "R_p - R_f = \\alpha + \\beta_m(R_m - R_f) + \\beta_s\\,\\mathrm{SMB} + \\beta_h\\,\\mathrm{HML} + \\varepsilon",
          substituted: `R_p - R_f = ${p.alpha.toFixed(2)}\\% + (${p.betaM} \\times 2.2\\%) + (${p.betaS} \\times (-1.1\\%)) + (${p.betaH} \\times 1.6\\%) = ${sign(total, 2, "\\%")}`,
          viz: {
            kind: "waterfall",
            title: "组合月度超额收益归因瀑布图（百分点）",
            unit: "%",
            items: [
              { label: "Alpha", value: r2(p.alpha) },
              { label: "市场 βₘ", value: r2(cM) },
              { label: "规模 SMB", value: r2(cS) },
              { label: "价值 HML", value: r2(cH) },
              { label: "总超额", value: r2(total), total: true },
            ],
          },
          assumptions: [
            "需在科研助手中用时间序列回归检验截距 α 的 t 值（通常关注 Newey-West 调整后 |t| > 2）。",
            "A股实证常引入流动性因子或刘熀松/CH-3 壳价值调整因子（Liu, Stambaugh & Yuan, 2019）。",
          ],
          bridge: { target: "research", label: "前往科研助手做回归显著性检验", prompt: "检验多因子或企业特征对资产收益率的显著影响" },
        };
      },
    },
    {
      id: "var",
      title: "VaR 与 CVaR 尾部风险",
      cat: "风控",
      icon: "shield",
      question: "VaR 与 CVaR（预期亏空）如何度量组合极端尾部风险？",
      terms: [/var|cvar|es|预期亏空|在险价值|尾部风险|极端风险|置信水平/i],
      sources: [REFS.var],
      followups: ["置信水平改为 99%", "组合最大回撤怎么看？", "为什么低相关资产能降风险？"],
      defaults: { annVol: 18, conf: 95, capital: 1000 },
      parse(q, prev) {
        const conf = /99\s*%/.test(q) ? 99 : /95\s*%/.test(q) ? 95 : prev.conf ?? 95;
        const annVol = numberFrom(q, /波动率[^\d-]{0,6}(\d+(?:\.\d+)?)\s*%?/, prev.annVol ?? 18, 4, 60);
        return { annVol, conf, capital: prev.capital ?? 1000 };
      },
      evaluate(p) {
        const z = p.conf >= 99 ? 2.3263 : 1.6449;
        const alpha = 1 - p.conf / 100;
        const dailyVol = p.annVol / 100 / Math.sqrt(252);
        const varPct = z * dailyVol * 100;
        const cvarPct = (normPDF(z) / alpha) * dailyVol * 100;
        const varAmt = (p.capital * varPct) / 100;
        const cvarAmt = (p.capital * cvarPct) / 100;
        // Deterministic sample from normal distribution for crisp tail visualization
        const vals = [];
        let s = 1337;
        for (let i = 0; i < 400; i++) {
          s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
          const u1 = (s + 0.5) / 4294967296;
          s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
          const u2 = (s + 0.5) / 4294967296;
          const g = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
          vals.push(g * dailyVol * 100);
        }
        return {
          params: p,
          title: "在险价值（VaR）与预期亏空（CVaR / ES）尾部风险分析",
          kpis: [
            { label: `${p.conf}% 日度 VaR`, value: `-${fmt(varPct, 2)}%`, tone: "neg" },
            { label: `${p.conf}% 日度 CVaR`, value: `-${fmt(cvarPct, 2)}%`, tone: "neg" },
            { label: "VaR 风险敞口", value: `¥${fmt(varAmt, 1)}万` },
            { label: "极端尾部均损", value: `¥${fmt(cvarAmt, 1)}万` },
          ],
          controls: [
            { key: "annVol", label: "组合年化波动率", min: 5, max: 45, step: 1, unit: "%" },
            { key: "conf", label: "置信水平 (%)", min: 95, max: 99, step: 4, unit: "%" },
            { key: "capital", label: "组合市值 (万)", min: 100, max: 5000, step: 100, unit: "万" },
          ],
          paragraphs: [
            `对市值 ${p.capital} 万元、年化波动率 ${p.annVol}%（日波动 ${(dailyVol * 100).toFixed(2)}%）的组合，${p.conf}% 置信水平下 1 日 VaR 为 −${fmt(varPct, 2)}%（约 ${fmt(varAmt, 1)} 万元），意味着平均每 ${Math.round(1 / alpha)} 个交易日约有 1 天亏损超过该阈值。`,
            `VaR 无法刻画「跌破阈值后究竟会亏多少」；CVaR（巴塞尔协议 FRTB 采用的 Expected Shortfall）度量最差 ${100 - p.conf}% 尾部的条件平均亏损 −${fmt(cvarPct, 2)}%（${fmt(cvarAmt, 1)} 万元），且满足一致性风险度量（次可加性）。`,
          ],
          formula: "\\mathrm{VaR}_{\\alpha} = z_{\\alpha}\\,\\sigma_{\\mathrm{daily}}, \\qquad \\mathrm{CVaR}_{\\alpha} = \\frac{\\phi(z_{\\alpha})}{1-\\alpha}\\,\\sigma_{\\mathrm{daily}}",
          substituted: `\\mathrm{VaR}_{${p.conf}\\%} = ${z.toFixed(2)} \\times ${(dailyVol * 100).toFixed(2)}\\% = ${varPct.toFixed(2)}\\%, \\qquad \\mathrm{CVaR}_{${p.conf}\\%} = ${cvarPct.toFixed(2)}\\%`,
          viz: {
            kind: "histogram",
            title: `日收益率分布与左尾 ${100 - p.conf}% 风险截断区（红区为超 VaR 尾部）`,
            values: vals,
            refVal: -varPct,
            refLabel: `${p.conf}% VaR 阈值`,
            tailShade: true,
          },
          assumptions: [
            "正态分布参数法会低估金融资产的「尖峰厚尾（Fat Tails）」与黑天鹅事件，实盘宜结合历史模拟法与压力测试。",
          ],
        };
      },
    },
    {
      id: "dupont",
      title: "杜邦 ROE 拆解",
      cat: "财报",
      icon: "layers",
      question: "杜邦分析如何拆解净资产收益率（ROE）的驱动质量？",
      terms: [/杜邦|dupont|\broe\b|净资产收益率|权益乘数|资产周转|销售净利率/i],
      sources: [REFS.dupont],
      followups: ["净利率改为 15%", "权益乘数改为 3 倍", "用科研助手验证研发对 ROA 的影响"],
      defaults: { margin: 12, turnover: 0.85, leverage: 2.1 },
      parse(q, prev) {
        const margin = numberFrom(q, /净利率[^\d-]{0,6}(\d+(?:\.\d+)?)\s*%?/, prev.margin ?? 12, 1, 45);
        const turnover = numberFrom(q, /周转率[^\d-]{0,6}(\d+(?:\.\d+)?)/, prev.turnover ?? 0.85, 0.2, 3.0);
        const leverage = numberFrom(q, /(?:权益乘数|杠杆)[^\d-]{0,6}(\d+(?:\.\d+)?)/, prev.leverage ?? 2.1, 1, 6);
        return { margin, turnover, leverage };
      },
      evaluate(p) {
        const roa = p.margin * p.turnover;
        const roe = roa * p.leverage;
        const debtRatio = (1 - 1 / p.leverage) * 100;
        const driver =
          p.margin >= 18 ? "高毛利/品牌护城河型（茅台/软件模式）" : p.turnover >= 1.3 ? "高周转运营效率型（零售/供应链模式）" : p.leverage >= 3 ? "高财务杠杆驱动型（需警惕偿债与利率风险）" : "均衡经营驱动型";
        return {
          params: p,
          title: "杜邦三因素分解：穿透 ROE 盈利质量与杠杆风险",
          kpis: [
            { label: "净资产收益率 ROE", value: fmt(roe, 2) + "%", tone: "pos" },
            { label: "总资产报酬率 ROA", value: fmt(roa, 2) + "%", tone: "accent" },
            { label: "隐含资产负债率", value: fmt(debtRatio, 1) + "%", tone: debtRatio > 68 ? "neg" : "" },
            { label: "驱动画像", value: driver.split("（")[0] },
          ],
          controls: [
            { key: "margin", label: "销售净利率", min: 2, max: 35, step: 1, unit: "%" },
            { key: "turnover", label: "总资产周转率", min: 0.2, max: 2.5, step: 0.05, unit: "次" },
            { key: "leverage", label: "权益乘数 (A/E)", min: 1.0, max: 5.0, step: 0.1, unit: "x" },
          ],
          paragraphs: [
            `当前三因素乘积给出 ROE = ${fmt(p.margin, 1)}% × ${fmt(p.turnover, 2)} × ${fmt(p.leverage, 1)} = ${fmt(roe, 2)}%，其中经营端 ROA 为 ${fmt(roa, 2)}%，财务杠杆对应资产负债率 ${fmt(debtRatio, 1)}%。该企业属于${driver}。`,
            "同为 20% 的 ROE，依靠高净利率/高周转获得的 ROE 远比依靠高权益乘数堆砌的 ROE 具可持续性且享有更高估值溢价。",
          ],
          formula: "\\mathrm{ROE} = \\frac{\\text{净利润}}{\\text{营业收入}} \\times \\frac{\\text{营业收入}}{\\text{总资产}} \\times \\frac{\\text{总资产}}{\\text{净资产}} = \\frac{\\mathrm{ROA}}{1 - \\mathrm{Lev}}",
          substituted: `\\mathrm{ROE} = ${p.margin}\\% \\times ${p.turnover} \\times ${p.leverage} = ${roe.toFixed(2)}\\%`,
          viz: {
            kind: "dupont",
            title: "杜邦三因子结构拆解树",
            nodes: { roe, roa, margin: p.margin, turnover: p.turnover, leverage: p.leverage, debtRatio },
          },
          assumptions: [
            "五因素杜邦可进一步把净利率拆为：税负效应 × 利息负担 × 息税前利润率（EBIT Margin）。",
            "分母宜采用期初与期末平均净资产，避免增发或大额分红造成的时点口径扭曲。",
          ],
          bridge: { target: "research", label: "实证检验研发投入对 ROA 的影响", prompt: "企业研发投入率与资产收益率有怎样的因果关联？" },
        };
      },
    },
    {
      id: "yieldcurve",
      title: "收益率曲线形态",
      cat: "宏观",
      icon: "trend",
      question: "收益率曲线倒挂（10Y-2Y < 0）释放了什么宏观与资产定价信号？",
      terms: [/收益率曲线|期限利差|倒挂|10y.?2y|yield curve|期限结构/i],
      sources: [REFS.yield],
      followups: ["降息如何影响债券价格？", "折现率如何影响估值？"],
      defaults: { shortRate: 4.5, slope: -0.4 },
      parse(q, prev) {
        const slope = /正常|陡峭/.test(q) ? 1.2 : /平坦/.test(q) ? 0.1 : prev.slope ?? -0.4;
        return { shortRate: prev.shortRate ?? 4.5, slope };
      },
      evaluate(p) {
        const tenors = ["3M", "1Y", "2Y", "5Y", "10Y", "30Y"];
        const tYears = [0.25, 1, 2, 5, 10, 30];
        const curve = tYears.map((t) => {
          const factor = 1 - Math.exp(-t / 4.2);
          const hump = 0.25 * Math.sin(Math.min(t, 10) / 3.2) * (p.slope < 0 ? -1 : 1);
          return r2(Math.max(0.2, p.shortRate + p.slope * factor + hump * 0.4));
        });
        const spread102 = r2(curve[4] - curve[2]);
        const regime = spread102 < -0.1 ? "倒挂（紧缩末端 / 衰退预警）" : spread102 < 0.35 ? "平坦（周期转换期）" : "正向陡峭（复苏 / 扩张期）";
        return {
          params: p,
          title: "国债收益率曲线期限结构与 10Y−2Y 利差周期",
          kpis: [
            { label: "10Y − 2Y 利差", value: sign(spread102 * 100, 0, " bp"), tone: spread102 < 0 ? "neg" : "pos" },
            { label: "2Y 政策预期锚", value: fmt(curve[2], 2) + "%" },
            { label: "10Y 增长通胀锚", value: fmt(curve[4], 2) + "%" },
            { label: "曲线形态", value: regime.split("（")[0] },
          ],
          controls: [
            { key: "shortRate", label: "短端政策基准 (%)", min: 0.5, max: 6.5, step: 0.25, unit: "%" },
            { key: "slope", label: "期限斜率 (长−短)", min: -1.5, max: 2.5, step: 0.2, unit: "%" },
          ],
          paragraphs: [
            `当前 2Y 收益率 ${fmt(curve[2], 2)}%、10Y 收益率 ${fmt(curve[4], 2)}%，10Y−2Y 期限利差为 ${sign(spread102 * 100, 0, " bp")}，曲线处于「${regime}」。`,
            "当央行维持高政策利率压制通胀（锚定短端），而市场预期未来增速回落、远期将被迫降息（压低长端）时，曲线出现倒挂；历史上真正的衰退往往发生在倒挂后「牛陡解除倒挂」的窗口。",
          ],
          formula: "y(T) = \\frac{1}{T}\\int_{0}^{T} \\mathbb{E}_t[r_s]\\,\\mathrm{d}s + \\mathrm{TP}(T), \\qquad \\mathrm{Spread}_{10\\mathrm{Y}-2\\mathrm{Y}} = y_{10\\mathrm{Y}} - y_{2\\mathrm{Y}}",
          substituted: `\\mathrm{Spread}_{10\\mathrm{Y}-2\\mathrm{Y}} = ${curve[4].toFixed(2)}\\% - ${curve[2].toFixed(2)}\\% = ${sign(spread102, 2, "\\%")}`,
          viz: {
            kind: "line",
            title: "国债到期收益率期限结构曲线（%）",
            unit: "%",
            labels: tenors,
            series: [{ name: "到期收益率", values: curve, color: spread102 < 0 ? "#C83E4D" : "#2563EB" }],
          },
          assumptions: [
            "期限溢价受央行 QE/QT 与国债供给结构影响，单独看 10Y-2Y 需结合信用利差与 PMI 交叉验证。",
          ],
        };
      },
    },
    {
      id: "compound",
      title: "复利与通胀侵蚀",
      cat: "基础",
      icon: "chartLine",
      question: "复利与通胀如何共同决定长期真实购买力？",
      terms: [/复利|复投|利滚利|compound|通胀|购买力/i],
      sources: [REFS.compound],
      followups: ["年利率改为 8%", "持有 25 年呢？", "通胀改为 4%"],
      defaults: { amount: 100000, rate: 7, inflation: 2.5, years: 20 },
      parse(q, prev) {
        const amount = numberFrom(q, /本金[^\d-]{0,8}(\d+(?:\.\d+)?)\s*(万)?/, prev.amount ?? 100000, 1000, 1e8);
        const rate = numberFrom(q, /(?:年利率|年化|收益率|利率)[^\d-]{0,8}(\d+(?:\.\d+)?)\s*%?/, prev.rate ?? 7, 0, 25);
        const inflation = numberFrom(q, /通胀[^\d-]{0,6}(\d+(?:\.\d+)?)\s*%?/, prev.inflation ?? 2.5, 0, 10);
        const years = numberFrom(q, /(\d+)\s*年(?!利|化|收)/, prev.years ?? 20, 3, 40, true);
        return { amount, rate, inflation, years };
      },
      evaluate(p) {
        const steps = Array.from({ length: 7 }, (_, i) => Math.round((p.years * i) / 6));
        const realRate = ((1 + p.rate / 100) / (1 + p.inflation / 100) - 1) * 100;
        const nom = steps.map((t) => r2((p.amount * (1 + p.rate / 100) ** t) / 10000));
        const real = steps.map((t) => r2((p.amount * (1 + realRate / 100) ** t) / 10000));
        const simp = steps.map((t) => r2((p.amount * (1 + (p.rate / 100) * t)) / 10000));
        return {
          params: p,
          title: "长期复利增长 vs 通胀调整后真实购买力",
          kpis: [
            { label: "期末名义资产", value: fmt(nom.at(-1), 1) + " 万", tone: "accent" },
            { label: "通胀后真实购买力", value: fmt(real.at(-1), 1) + " 万", tone: "pos" },
            { label: "实际复利年化", value: fmt(realRate, 2) + "%" },
            { label: "复利超额 (vs单利)", value: "+" + fmt(nom.at(-1) - simp.at(-1), 1) + " 万" },
          ],
          controls: [
            { key: "rate", label: "名义年化收益率", min: 1, max: 20, step: 0.5, unit: "%" },
            { key: "inflation", label: "年均通胀率", min: 0, max: 8, step: 0.5, unit: "%" },
            { key: "years", label: "投资年限", min: 5, max: 40, step: 1, unit: "年" },
          ],
          paragraphs: [
            `本金 ${fmt(p.amount / 10000, 1)} 万元以 ${p.rate}% 名义复利投资 ${p.years} 年后滚存至 ${fmt(nom.at(-1), 1)} 万元；但扣除 ${p.inflation}% 年通胀后，真实购买力等价于今天的 ${fmt(real.at(-1), 1)} 万元（费雪实际利率 ${fmt(realRate, 2)}%）。`,
            "时间越长，名义复利与真实购买力的剪刀差越大，波动带来的「波动率拖累（Variance Drag）」也会使几何复合收益显著低于算术平均收益。",
          ],
          formula: "\\mathrm{FV}_{\\mathrm{real}} = P \\left(\\frac{1 + r}{1 + \\pi}\\right)^n",
          substituted: `\\mathrm{FV}_{\\mathrm{real}} = ${(p.amount / 10000).toFixed(1)}\\;\\text{万} \\times \\left(\\frac{1 + ${p.rate}\\%}{1 + ${p.inflation}\\%}\\right)^{${p.years}} = ${real.at(-1).toFixed(1)}\\;\\text{万元}`,
          viz: {
            kind: "line",
            title: "名义复利 vs 真实购买力 vs 单利曲线（万元）",
            unit: "万",
            labels: steps.map((t) => t + "年"),
            series: [
              { name: "名义复利", values: nom, color: "#2563EB" },
              { name: "真实购买力", values: real, color: "#0F766E" },
              { name: "名义单利", values: simp, color: "#94A3B8", dashed: true },
            ],
          },
          assumptions: [
            "波动资产的长期复合增速约为 算术均值 − ½σ²，控制大幅回撤是守住复利的核心。",
          ],
        };
      },
    },
    {
      id: "drawdown",
      title: "最大回撤与修复非对称",
      cat: "风控",
      icon: "chartBar",
      question: "最大回撤如何计算？为什么深跌后的回本涨幅严重非对称？",
      terms: [/回撤|drawdown|水下曲线|回本|修复涨幅/i],
      sources: [REFS.drawdown],
      followups: ["最大回撤改为 40%", "夏普比率与卡玛比率有何区别？"],
      defaults: { dd: 30 },
      parse(q, prev) {
        const dd = numberFrom(q, /(?:回撤|下跌|跌)[^\d-]{0,6}(\d+(?:\.\d+)?)\s*%?/, prev.dd ?? 30, 5, 80);
        return { dd };
      },
      evaluate(p) {
        const reqGain = (1 / (1 - p.dd / 100) - 1) * 100;
        const levels = [10, 20, 30, 40, 50, 60, 70];
        const gains = levels.map((d) => r2((1 / (1 - d / 100) - 1) * 100, 1));
        return {
          params: p,
          title: "最大回撤（MDD）与回本修复涨幅的非对称性",
          kpis: [
            { label: "当前设定回撤", value: "-" + p.dd + "%", tone: "neg" },
            { label: "回本所需涨幅", value: "+" + fmt(reqGain, 1) + "%", tone: "warn" },
            { label: "非对称倍比", value: fmt(reqGain / p.dd, 2) + "x" },
            { label: "按12%年化修复需", value: fmt(Math.log(1 + reqGain / 100) / Math.log(1.12), 1) + " 年" },
          ],
          controls: [{ key: "dd", label: "最大回撤幅度", min: 5, max: 75, step: 5, unit: "%" }],
          paragraphs: [
            `净值从前高回撤 −${p.dd}% 后，剩余本金仅为原来的 ${100 - p.dd}%，回到前高需要上涨 +${fmt(reqGain, 1)}%（约为回撤幅度的 ${fmt(reqGain / p.dd, 2)} 倍）。`,
            "当回撤超过 30% 后，修复所需涨幅呈陡峭双曲线飙升（跌 50% 需涨 100%，跌 70% 需涨 233%）。因此机构量化策略常结合波动率目标仓位与移动止损控制右偏回撤。",
          ],
          formula: "\\mathrm{MDD} = \\max_{t}\\left(1 - \\frac{V_t}{\\max_{s \\le t} V_s}\\right), \\qquad R_{\\mathrm{recover}} = \\frac{\\mathrm{MDD}}{1 - \\mathrm{MDD}}",
          substituted: `R_{\\mathrm{recover}} = \\frac{${p.dd}\\%}{1 - ${p.dd}\\%} = +${reqGain.toFixed(1)}\\%`,
          viz: {
            kind: "bar",
            title: "不同回撤幅度对应的回本所需涨幅（%）",
            unit: "%",
            labels: levels.map((d) => `-${d}%`),
            series: [{ name: "回本涨幅", values: gains, color: "#C83E4D" }],
          },
          assumptions: [
            "除回撤深度外，回撤持续时长（Max Underwater Days）同样决定资金端赎回压力。",
          ],
          bridge: { target: "quant", label: "在量化实验室测试止损对回撤的压缩", prompt: "双均线策略 10/40 并对比止损风控" },
        };
      },
    },
    {
      id: "sharpe",
      title: "夏普 / 索提诺 / 卡玛",
      cat: "绩效",
      icon: "award",
      question: "夏普比率、索提诺比率与卡玛比率如何综合评价策略？",
      terms: [/夏普|索提诺|卡玛|sharpe|sortino|calmar|风险调整/i],
      sources: [REFS.sharpe],
      followups: ["无风险利率改为 3%", "最大回撤怎么衡量？"],
      defaults: { ret: 14, vol: 12, rf: 2.5 },
      parse(q, prev) {
        const rf = numberFrom(q, /无风险[^\d-]{0,8}(\d+(?:\.\d+)?)\s*%?/, prev.rf ?? 2.5, 0, 8);
        const vol = numberFrom(q, /波动率[^\d-]{0,6}(\d+(?:\.\d+)?)\s*%?/, prev.vol ?? 12, 3, 40);
        const ret = numberFrom(q, /(?:年化|收益)[^\d-]{0,6}(\d+(?:\.\d+)?)\s*%?/, prev.ret ?? 14, 0, 40);
        return { ret, vol, rf };
      },
      evaluate(p) {
        const sr = (p.ret - p.rf) / p.vol;
        const downVol = p.vol * 0.68;
        const sortino = (p.ret - p.rf) / downVol;
        const estMdd = p.vol * 1.35;
        const calmar = p.ret / estMdd;
        const vols = [6, 10, 14, 18, 24];
        return {
          params: p,
          title: "风险调整绩效三维评估：Sharpe / Sortino / Calmar",
          kpis: [
            { label: "夏普比率 Sharpe", value: fmt(sr, 2), tone: sr >= 1 ? "pos" : "" },
            { label: "索提诺 Sortino", value: fmt(sortino, 2), tone: "accent" },
            { label: "卡玛比率 Calmar", value: fmt(calmar, 2) },
            { label: "超额收益", value: sign(p.ret - p.rf, 1, "%") },
          ],
          controls: [
            { key: "ret", label: "策略年化收益", min: 2, max: 35, step: 1, unit: "%" },
            { key: "vol", label: "年化波动率", min: 4, max: 35, step: 1, unit: "%" },
            { key: "rf", label: "无风险利率", min: 0, max: 6, step: 0.5, unit: "%" },
          ],
          paragraphs: [
            `策略年化收益 ${p.ret}%、波动率 ${p.vol}%、无风险利率 ${p.rf}% 时，夏普比率为 ${fmt(sr, 2)}。由于夏普对「向上爆发的盈利波动」同样施加惩罚，机构常配合仅惩罚下行波动的索提诺比率（≈${fmt(sortino, 2)}）与衡量收益/最大回撤的卡玛比率（≈${fmt(calmar, 2)}）。`,
          ],
          formula: "\\mathrm{Sharpe} = \\frac{R_p - R_f}{\\sigma_p}, \\qquad \\mathrm{Sortino} = \\frac{R_p - R_f}{\\sigma_{\\mathrm{down}}}, \\qquad \\mathrm{Calmar} = \\frac{\\mathrm{CAGR}}{\\mathrm{MDD}}",
          substituted: `\\mathrm{Sharpe} = \\frac{${p.ret}\\% - ${p.rf}\\%}{${p.vol}\\%} = ${sr.toFixed(2)}, \\quad \\mathrm{Sortino} = ${sortino.toFixed(2)}, \\quad \\mathrm{Calmar} = ${calmar.toFixed(2)}`,
          viz: {
            kind: "bar",
            title: `固定年化收益 ${p.ret}% 下，不同波动率对应的夏普比率`,
            unit: "",
            labels: vols.map((v) => `σ=${v}%`),
            series: [{ name: "Sharpe", values: vols.map((v) => r2((p.ret - p.rf) / v)), color: "#2563EB" }],
          },
          assumptions: [
            "日频收益存在自相关或偏度/峰度异常时，√252 年化缩放会高估真实夏普，需关注样本外衰减。",
          ],
          bridge: { target: "quant", label: "进入量化实验室查看真实多维绩效", prompt: "双均线趋势跟踪回测并优化夏普" },
        };
      },
    },
    {
      id: "pe",
      title: "P/E、PEG 与盈利陷阱",
      cat: "估值",
      icon: "scale",
      question: "市盈率 P/E 低，股票就一定便宜吗？如何结合 PEG 与盈利周期？",
      terms: [/市盈率|\bp\/?e\b|\bpeg\b|盈利倍数|价值陷阱/i],
      sources: [REFS.pe],
      followups: ["增速改为 25%", "用 DCF 估值交叉验证"],
      defaults: { pe: 18, growth: 15, bondYield: 2.5 },
      parse(q, prev) {
        const pe = numberFrom(q, /(?:市盈率|pe)[^\d-]{0,6}(\d+(?:\.\d+)?)/i, prev.pe ?? 18, 4, 80);
        const growth = numberFrom(q, /(?:增速|增长)[^\d-]{0,6}(\d+(?:\.\d+)?)\s*%?/, prev.growth ?? 15, 2, 50);
        return { pe, growth, bondYield: prev.bondYield ?? 2.5 };
      },
      evaluate(p) {
        const ey = 100 / p.pe;
        const peg = p.pe / p.growth;
        const erp = ey - p.bondYield;
        const gs = [5, 10, 15, 20, 30, 40];
        return {
          params: p,
          title: "市盈率 P/E、PEG 与股债风险溢价（ERP）检验",
          kpis: [
            { label: "盈利收益率 E/P", value: fmt(ey, 2) + "%", tone: "accent" },
            { label: "PEG 指标", value: fmt(peg, 2), tone: peg <= 1 ? "pos" : peg > 1.8 ? "neg" : "warn" },
            { label: "隐含股债溢价 ERP", value: sign(erp, 2, "%"), tone: erp > 2 ? "pos" : "neg" },
            { label: "隐含回本期", value: p.pe + " 年" },
          ],
          controls: [
            { key: "pe", label: "市盈率 P/E", min: 5, max: 60, step: 1, unit: "x" },
            { key: "growth", label: "预期盈利增速 g", min: 3, max: 40, step: 1, unit: "%" },
            { key: "bondYield", label: "10Y 国债收益率", min: 1, max: 5.5, step: 0.25, unit: "%" },
          ],
          paragraphs: [
            `P/E = ${p.pe}x 对应的盈利收益率（E/P）为 ${fmt(ey, 2)}%，较 ${p.bondYield}% 国债收益率高出 ${sign(erp, 2, "%")}（股权风险溢价 ERP）。在 ${p.growth}% 盈利复合增速下，PEG = ${fmt(peg, 2)}（通常 <1 偏向成长性价比区间）。`,
            "警惕两类低 P/E 陷阱：① 强周期行业景气顶点（分子 E 处于高点，未来盈利骤降时 P/E 反升）；② 会计一次性损益虚增净利润，应结合经营现金流与扣非增速验证。",
          ],
          formula: "\\mathrm{PEG} = \\frac{P/E}{g\\;(\\%)}, \\qquad \\mathrm{ERP} = \\frac{E}{P} - R_{10\\mathrm{Y}}",
          substituted: `\\mathrm{PEG} = \\frac{${p.pe}}{${p.growth}} = ${peg.toFixed(2)}, \\qquad \\mathrm{ERP} = ${ey.toFixed(2)}\\% - ${p.bondYield}\\% = ${sign(erp, 2, "\\%")}`,
          viz: {
            kind: "bar",
            title: `当 P/E=${p.pe}x 时，不同盈利增速下的 PEG 倍数`,
            unit: "",
            labels: gs.map((g) => `g=${g}%`),
            series: [{ name: "PEG", values: gs.map((g) => r2(p.pe / g)), color: "#0F766E" }],
          },
          assumptions: [
            "横向对比必须统一口径（TTM vs Forward 12M、归母净利 vs 扣非净利）。",
          ],
        };
      },
    },
  ];

  const intuition = {
    duration: "固定利息的债券像一张锁定利率的借条。市场利率下降，原来的利息更有吸引力，买家通常愿意出更高的价钱。",
    valuation: "估值可以从一个问题开始：为了几年后才能收到的钱，你今天愿意付多少？等待越久、要求的回报越高，今天愿付的价格就越低。",
    diversification: "两项投资各占一半时，组合的波动还取决于它们是否一起涨跌。走得越不同步，越有机会相互抵消。",
    options: "看涨期权让你付一笔费用，换取将来按约定价格买入的权利。价格越可能大幅波动，这个选择通常越值钱。",
    factors: "先把组合收益和它承担的市场、规模、价值三种风险对照，再看还有多少收益解释不了。",
    var: "先问损失会有多大，再问超过这个门槛时平均会亏多少。前一个问题对应 VaR，后一个对应预期损失 ES。",
    dupont: "股东投入的一块钱赚了多少，可以拆成三件事：卖东西赚多少、资产周转多快，以及用了多少借来的钱。",
    yieldcurve: "把同一天不同期限国债的收益率连起来，就得到收益率曲线。长短端的差距反映了市场对未来利率和持有风险的定价。",
    compound: "把利息留在账户里，它下一期也会产生利息。衡量购买力时，还要扣掉这段时间的物价上涨。",
    drawdown: "账户从 100 元跌到 80 元，回撤是 20%。要回到 100 元，现在的 80 元得涨 25%，因为计算的本金变了。",
    sharpe: "两个组合都赚了钱，持有体验可能完全不同。夏普比率衡量的是每承担一单位波动能得到多少超额收益。",
    pe: "市盈率是股价除以每股盈利。按当前盈利不变来理解，它告诉你今天的价格相当于多少年的盈利。"
  };

  function recompute(topicId, params) {
    const def = definitions.find((d) => d.id === topicId);
    if (!def) return null;
    const merged = { ...def.defaults, ...params };
    const res = def.evaluate(merged);
    return {
      topic: def.id,
      ...res,
      paragraphs: [intuition[def.id], ...res.paragraphs],
      text: [intuition[def.id], ...res.paragraphs].join("\n\n"),
      sources: [...def.sources],
      followups: [...def.followups],
      supported: true,
    };
  }

  function unsupported(q) {
    const live = /(?:实时|现价|今天|今日|最新|现在).{0,12}(?:行情|股价|点位|报价)|(?:买哪|推荐).{0,10}(?:股票|基金)|预测.{0,8}(?:涨跌|股价)/.test(q);
    const msg = live
      ? "可查看首页行情，或连接模型继续讨论这个问题。"
      : "这个问题需要连接模型。也可以从下面的金融算例开始。";
    return {
      topic: null,
      title: live ? "合规与口径提示" : "需要接入大模型 API 或选择交互主题",
      paragraphs: [msg],
      text: msg,
      formula: "",
      viz: null,
      kpis: [],
      controls: [],
      sources: [],
      followups: [
        "降息如何影响债券价格？久期与凸性有何区别？",
        "Black-Scholes 期权如何定价？",
        "折现率 WACC 与永续增速 g 如何影响 DCF 估值？",
      ],
      supported: false,
    };
  }

  function ask(question, previousAnswer) {
    const q = String(question ?? "").normalize("NFKC").replace(/−/g, "-").trim().slice(0, 4000);
    if (!q || /(?:实时|今天|今日|最新).{0,10}(?:行情|股价|报价)|(?:推荐|应该买).{0,8}(?:哪只|股票|基金)/.test(q)) {
      return unsupported(q);
    }
    const prevTopic = typeof previousAnswer === "string" ? previousAnswer : previousAnswer?.topic;
    const contextDef = definitions.find((d) => d.id === prevTopic);

    const matches = definitions
      .map((item) => ({ item, weight: item.terms.filter((rx) => rx.test(q)).length }))
      .filter((m) => m.weight > 0)
      .sort((a, b) => b.weight - a.weight);

    let item = matches.find((m) => m.item.id === "pe")?.item || matches[0]?.item;
    if (
      !item &&
      contextDef &&
      /改为|改成|换成|变为|那如果|参数|继续|为什么|呢[?？]?$|基点|[\d.]%|持有\s*\d|波动率|净利率|权益乘数|增速|权重|相关系数|暴露/.test(q)
    ) {
      item = contextDef;
    }
    if (!item) return unsupported(q);

    const prevParams = contextDef === item && previousAnswer?.params ? previousAnswer.params : item.defaults;
    const nextParams = item.parse(q, prevParams);
    return recompute(item.id, nextParams);
  }

  globalThis.FinKnowledge = Object.freeze({
    ask,
    recompute,
    topics: definitions.map(({ id, title, cat, icon, question }) => ({ id, title, cat, icon, question })),
  });
})();
