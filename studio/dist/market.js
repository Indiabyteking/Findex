(() => {
  "use strict";
  const MARKET_ASSETS = [
    { id: "csi300", yahoo: "000300.SS", name: "沪深 300", short: "沪深300", code: "000300.SH", cat: "cn", home: false, prefix: "", digits: 2, em: "1.000300" },
    { id: "sse", yahoo: "000001.SS", name: "上证指数", short: "上证指数", code: "000001.SH", cat: "cn", core: true, prefix: "", digits: 2, em: "1.000001" },
    { id: "szcomponent", yahoo: "399001.SZ", name: "深证成指", short: "深证成指", code: "399001.SZ", cat: "cn", prefix: "", digits: 2, em: "0.399001" },
    { id: "csi500", yahoo: "000905.SS", name: "中证 500", short: "中证500", code: "000905.SH", cat: "cn", home: false, prefix: "", digits: 2, em: "1.000905" },
    { id: "chinext", yahoo: "399006.SZ", name: "创业板指", short: "创业板", code: "399006.SZ", cat: "cn", prefix: "", digits: 2, em: "0.399006" },
    { id: "hsi", yahoo: "^HSI", name: "恒生指数", short: "恒生指数", code: "HSI.HK", cat: "cn", core: true, prefix: "", digits: 2, em: "100.HSI" },
    { id: "hstech", yahoo: "HSTECH.HK", name: "恒生科技", short: "恒科", code: "HSTECH.HK", cat: "cn", prefix: "", digits: 2, em: "124.HSTECH" },
    { id: "spx", yahoo: "^GSPC", name: "标普 500", short: "标普500", code: "SPX", cat: "global", core: true, prefix: "", digits: 2, em: "100.SPX" },
    { id: "ndx", yahoo: "^IXIC", name: "纳斯达克综合指数", short: "纳斯达克综合", code: "IXIC", cat: "global", prefix: "", digits: 2, em: "100.NDX" },
    { id: "dji", yahoo: "^DJI", name: "道琼斯", short: "道指", code: "DJI", cat: "global", prefix: "", digits: 2, em: "100.DJIA" },
    { id: "n225", yahoo: "^N225", name: "日经 225", short: "日经", code: "N225", cat: "global", prefix: "", digits: 2, em: "100.N225" },
    { id: "dax", yahoo: "^GDAXI", name: "德国 DAX", short: "德国 DAX", code: "DAX", cat: "global", prefix: "", digits: 2, em: "100.GDAXI" },
    { id: "brent", yahoo: "BZ=F", name: "布伦特原油", short: "布伦特", code: "BRENT", cat: "comm", core: true, prefix: "$", digits: 2, em: "112.B00Y" },
    { id: "wti", yahoo: "CL=F", name: "WTI 原油", short: "WTI", code: "WTI", cat: "comm", prefix: "$", digits: 2, em: "102.CL00Y" },
    { id: "gold", yahoo: "GC=F", name: "黄金", short: "黄金", code: "XAU/GC", cat: "comm", core: true, prefix: "$", digits: 2, em: "101.GC00Y" },
    { id: "silver", yahoo: "SI=F", name: "白银", short: "白银", code: "XAG/SI", cat: "comm", prefix: "$", digits: 2, em: "101.SI00Y" },
    { id: "usdcny", yahoo: "CNH=X", name: "美元/离岸人民币", short: "USD/CNH", code: "USD/CNH", cat: "comm", core: true, prefix: "", digits: 4, em: "133.USDCNH" },
    { id: "btc", name: "比特币", short: "BTC", code: "BTC/USDT", cat: "crypto", prefix: "", digits: 2, okx: "BTC-USDT" },
    { id: "eth", name: "以太坊", short: "ETH", code: "ETH/USDT", cat: "crypto", prefix: "", digits: 2, okx: "ETH-USDT" },
    { id: "sol", name: "索拉纳", short: "SOL", code: "SOL/USDT", cat: "crypto", home: false, prefix: "", digits: 2, okx: "SOL-USDT" },
  ];

  const days = { 1: 24, 3: 68, 6: 135, 12: 270, 36: 800, 60: 1320, 120: 2640, 240: 5280 };
  const zones = { ndx:"America/New_York", spx:"America/New_York", dji:"America/New_York", n225:"Asia/Tokyo",dax:"Europe/Berlin" };
  function startDate(months, end = new Date()) {
    const d = new Date(end);
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - months);
    const last = new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
    d.setUTCDate(Math.min(day,last));
    return d.toISOString().slice(0,10);
  }

  const pending = new Map();
  const domesticSecurity=asset=>asset?.cat==="stock" || asset?.cat==="etf";
  const equitySecurity=asset=>asset?.cat==="stock" || asset?.cat==="etf" || asset?.cat==="hk" || asset?.cat==="us";
  const cache = new Map();
  const finCache = new Map();

  const GLOBAL_ALIASES = {
    "腾讯": { id: "hk00700", ticker: "00700", code: "00700.HK", secucode: "00700.HK", name: "腾讯控股", cat: "hk", currency: "HKD", prefix: "HK$", digits: 2, em: "116.00700" },
    "腾讯控股": { id: "hk00700", ticker: "00700", code: "00700.HK", secucode: "00700.HK", name: "腾讯控股", cat: "hk", currency: "HKD", prefix: "HK$", digits: 2, em: "116.00700" },
    "阿里巴巴": { id: "hk09988", ticker: "09988", code: "09988.HK", secucode: "09988.HK", name: "阿里巴巴-W", cat: "hk", currency: "HKD", prefix: "HK$", digits: 2, em: "116.09988" },
    "阿里": { id: "hk09988", ticker: "09988", code: "09988.HK", secucode: "09988.HK", name: "阿里巴巴-W", cat: "hk", currency: "HKD", prefix: "HK$", digits: 2, em: "116.09988" },
    "美团": { id: "hk03690", ticker: "03690", code: "03690.HK", secucode: "03690.HK", name: "美团-W", cat: "hk", currency: "HKD", prefix: "HK$", digits: 2, em: "116.03690" },
    "小米": { id: "hk01810", ticker: "01810", code: "01810.HK", secucode: "01810.HK", name: "小米集团-W", cat: "hk", currency: "HKD", prefix: "HK$", digits: 2, em: "116.01810" },
    "小米集团": { id: "hk01810", ticker: "01810", code: "01810.HK", secucode: "01810.HK", name: "小米集团-W", cat: "hk", currency: "HKD", prefix: "HK$", digits: 2, em: "116.01810" },
    "比亚迪股份": { id: "hk01211", ticker: "01211", code: "01211.HK", secucode: "01211.HK", name: "比亚迪股份", cat: "hk", currency: "HKD", prefix: "HK$", digits: 2, em: "116.01211" },
    "英伟达": { id: "usNVDA", ticker: "NVDA", code: "NVDA.US", secucode: "NVDA.O", name: "英伟达", cat: "us", currency: "USD", prefix: "$", digits: 2, em: "105.NVDA", yahoo: "NVDA" },
    "苹果": { id: "usAAPL", ticker: "AAPL", code: "AAPL.US", secucode: "AAPL.O", name: "苹果", cat: "us", currency: "USD", prefix: "$", digits: 2, em: "105.AAPL", yahoo: "AAPL" },
    "特斯拉": { id: "usTSLA", ticker: "TSLA", code: "TSLA.US", secucode: "TSLA.O", name: "特斯拉", cat: "us", currency: "USD", prefix: "$", digits: 2, em: "105.TSLA", yahoo: "TSLA" },
    "微软": { id: "usMSFT", ticker: "MSFT", code: "MSFT.US", secucode: "MSFT.O", name: "微软", cat: "us", currency: "USD", prefix: "$", digits: 2, em: "105.MSFT", yahoo: "MSFT" },
    "谷歌": { id: "usGOOGL", ticker: "GOOGL", code: "GOOGL.US", secucode: "GOOGL.O", name: "谷歌-A", cat: "us", currency: "USD", prefix: "$", digits: 2, em: "105.GOOGL", yahoo: "GOOGL" },
    "亚马逊": { id: "usAMZN", ticker: "AMZN", code: "AMZN.US", secucode: "AMZN.O", name: "亚马逊", cat: "us", currency: "USD", prefix: "$", digits: 2, em: "105.AMZN", yahoo: "AMZN" },
    "脸书": { id: "usMETA", ticker: "META", code: "META.US", secucode: "META.O", name: "Meta", cat: "us", currency: "USD", prefix: "$", digits: 2, em: "105.META", yahoo: "META" },
    "台积电": { id: "usTSM", ticker: "TSM", code: "TSM.US", secucode: "TSM.N", name: "台积电", cat: "us", currency: "USD", prefix: "$", digits: 2, em: "106.TSM", yahoo: "TSM" },
    "拼多多": { id: "usPDD", ticker: "PDD", code: "PDD.US", secucode: "PDD.O", name: "拼多多", cat: "us", currency: "USD", prefix: "$", digits: 2, em: "105.PDD", yahoo: "PDD" },
    "伯克希尔": { id: "usBRK.B", ticker: "BRK.B", code: "BRK.B.US", secucode: "BRK_B.N", name: "伯克希尔-B", cat: "us", currency: "USD", prefix: "$", digits: 2, em: "106.BRK.B", yahoo: "BRK-B" },
  };
  const GLOBAL_BY_ID = new Map(Object.values(GLOBAL_ALIASES).map(a => [a.id.toLowerCase(), a]));

  function resolve(id) {
    const key=String(id || "").toLowerCase();
    const stock=globalThis.FinStocks?.resolve(key);
    if (stock) return stock;
    const code=key.replace(/\.xshg$/,".sh").replace(/\.xshe$/,".sz");
    return MARKET_ASSETS.find(a=>a.id===key || a.code.toLowerCase()===code) || null;
  }

  function makeGlobalFromSuggest(item) {
    if (!item || !item.QuoteID) return null;
    const mkt = String(item.MktNum || item.QuoteID.split(".")[0] || "");
    const code = String(item.Code || item.QuoteID.split(".")[1] || "").trim();
    const name = String(item.Name || code).trim();
    if (!code) return null;
    if (mkt === "0" || mkt === "1") {
      const local = globalThis.FinStocks?.resolve((mkt === "1" ? "sh" : "sz") + code) || globalThis.FinStocks?.resolve(code);
      if (local) return local;
      const prefixEx = mkt === "1" ? "sh" : code.startsWith("4") || code.startsWith("8") || code.startsWith("9") ? "bj" : "sz";
      const suffix = prefixEx === "sh" ? ".SH" : prefixEx === "bj" ? ".BJ" : ".SZ";
      return { id: prefixEx + code, ticker: code, code: code + suffix, secucode: code + suffix, name, cat: "stock", currency: "CNY", prefix: "¥", digits: 2, em: mkt + "." + code };
    }
    if (mkt === "116") {
      const t5 = code.padStart(5, "0");
      return { id: "hk" + t5, ticker: t5, code: t5 + ".HK", secucode: t5 + ".HK", name, cat: "hk", currency: "HKD", prefix: "HK$", digits: 2, em: "116." + t5 };
    }
    if (mkt === "105" || mkt === "106" || mkt === "107") {
      const sym = code.toUpperCase();
      const suf = mkt === "105" ? ".O" : ".N";
      return { id: "us" + sym, ticker: sym, code: sym + ".US", secucode: sym + suf, name, cat: "us", currency: "USD", prefix: "$", digits: 2, em: mkt + "." + sym, yahoo: sym };
    }
    return null;
  }

  function parseExplicitGlobal(raw) {
    const s = String(raw || "").trim();
    if (!s) return null;
    const low = s.toLowerCase();
    if (GLOBAL_ALIASES[s]) return GLOBAL_ALIASES[s];
    if (GLOBAL_BY_ID.has(low)) return GLOBAL_BY_ID.get(low);
    const emMatch = /^(0|1|105|106|107|116)\.([A-Za-z0-9._-]+)$/.exec(s);
    if (emMatch) return makeGlobalFromSuggest({ MktNum: emMatch[1], Code: emMatch[2], QuoteID: s, Name: emMatch[2] });
    const hkMatch = /^(?:hk)?(\d{1,5})(?:\.hk)?$/i.exec(s);
    if (hkMatch && (/hk/i.test(s) || hkMatch[1].length === 5)) {
      const t5 = hkMatch[1].padStart(5, "0");
      return { id: "hk" + t5, ticker: t5, code: t5 + ".HK", secucode: t5 + ".HK", name: t5 + ".HK", cat: "hk", currency: "HKD", prefix: "HK$", digits: 2, em: "116." + t5 };
    }
    const usMatch = /^(?:us)?([A-Z]{1,5}(?:\.[A-Z])?)(?:\.(?:US|O|N|NASDAQ|NYSE))?$/i.exec(s);
    if (usMatch && (/^[A-Za-z]{1,5}(?:\.[A-Za-z])?$/.test(s) || /\.(?:us|o|n|nasdaq|nyse)$/i.test(s) || /^us[A-Z]/i.test(s))) {
      const sym = usMatch[1].toUpperCase();
      const known = GLOBAL_BY_ID.get("us" + sym.toLowerCase());
      if (known) return known;
      const isNyse = /\.(?:n|nyse)$/i.test(s);
      const mkt = isNyse ? "106" : "105";
      return { id: "us" + sym, ticker: sym, code: sym + ".US", secucode: sym + (isNyse ? ".N" : ".O"), name: sym, cat: "us", currency: "USD", prefix: "$", digits: 2, em: mkt + "." + sym, yahoo: sym };
    }
    return null;
  }

  function hasLocalOrigin() {
    return typeof location !== "undefined" && /^https?:$/.test(location.protocol) && ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  }
  function isFileOrigin() {
    return typeof location !== "undefined" && location.protocol === "file:";
  }

  async function searchSecurities(query, limit = 6) {
    const q = String(query || "").trim();
    if (!q) return [];
    const localHttp = hasLocalOrigin();
    if (localHttp || isFileOrigin()) {
      const route = "/api/market/search?q=" + encodeURIComponent(q) + "&limit=" + limit;
      const endpoints = localHttp ? [""] : [localService];
      if (localHttp && location.port !== "4173") endpoints.push(localService);
      for (const origin of endpoints) {
        const res = await json(origin + route, 5000);
        if (Array.isArray(res?.items) && res.items.length) return res.items;
      }
    }
    if (typeof window === "undefined") {
      const url = "https://searchapi.eastmoney.com/api/suggest/get?input=" + encodeURIComponent(q) + "&type=14&token=D43BF722C8E33BDC906FB84D85E326E8&count=" + Math.max(limit, 6);
      const data = await json(url, 6000);
      const rows = data?.QuotationCodeTable?.Data || [];
      return rows.map(makeGlobalFromSuggest).filter(Boolean).slice(0, limit);
    }
    return [];
  }

  async function resolveAny(query) {
    if (query && typeof query === "object" && query.id) return query;
    const s = String(query || "").trim();
    if (!s) return null;
    const syncHit = resolve(s) || MARKET_ASSETS.find(a => [a.name, a.short, a.code].some(x => x && x.toLowerCase() === s.toLowerCase()));
    if (syncHit) return syncHit;
    const aliasHit = GLOBAL_ALIASES[s] || GLOBAL_BY_ID.get(s.toLowerCase());
    if (aliasHit) return aliasHit;
    const online = await searchSecurities(s, 5);
    if (online.length) {
      const exact = online.find(x => x.name === s || x.ticker?.toUpperCase() === s.toUpperCase() || x.code?.toUpperCase() === s.toUpperCase());
      return exact || online[0];
    }
    const parsed = parseExplicitGlobal(s);
    if (parsed) {
      if (parsed.cat === "us" && parsed.em.startsWith("105.")) {
        // Verify NASDAQ (105) vs NYSE (106) directly via CORS-enabled push2
        const check = await json("https://push2.eastmoney.com/api/qt/stock/get?secid=" + parsed.em + "&fields=f43,f57,f58,f107", 4000);
        if (check?.data?.f43) return { ...parsed, name: check.data.f58 || parsed.name };
        const nyse = "106." + parsed.ticker;
        const check2 = await json("https://push2.eastmoney.com/api/qt/stock/get?secid=" + nyse + "&fields=f43,f57,f58,f107", 4000);
        if (check2?.data?.f43) return { ...parsed, em: nyse, secucode: parsed.ticker + ".N", name: check2.data.f58 || parsed.name };
      }
      return parsed;
    }
    return null;
  }
  const positive = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null;
  const fresh = ts => Number.isFinite(ts) && Date.now() - ts >= -5000 && Date.now() - ts <= 90000;
  const formatters = new Map();
  function dayAt(ts, zone) {
    if (!formatters.has(zone)) formatters.set(zone,new Intl.DateTimeFormat("en-CA", {
      timeZone:zone, year:"numeric", month:"2-digit", day:"2-digit"
    }));
    return formatters.get(zone).format(ts);
  }

  async function json(url, timeout = 6500) {
    try {
      const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(timeout) });
      return r.ok ? await r.json() : null;
    } catch { return null; }
  }

  function series(rows) {
    return (rows || []).filter(([date, value]) => /^\d{4}-\d{2}-\d{2}$/.test(date) && positive(value))
      .map(([date, value, open, high, low, volume]) => [date, Number(value), positive(open), positive(high), positive(low), volume != null && volume !== "" && Number.isFinite(+volume) && +volume >= 0 ? +volume : null]);
  }

  async function eastmoney(asset, months, quoteOnly = false) {
    const isEquity = equitySecurity(asset);
    const fields = isEquity
      ? "f43,f57,f58,f59,f60,f86,f105,f107,f116,f117,f162,f163,f164,f167,f168,f170,f173,f183,f184,f185,f186,f187,f188,f292"
      : "f43,f57,f59,f60,f86,f107,f170,f292";
    const [quote, bars] = await Promise.all([
      json("https://push2.eastmoney.com/api/qt/stock/get?secid=" + asset.em + "&fields=" + fields + "&_=" + Date.now()),
      quoteOnly ? null : json("https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=" + asset.em +
        "&fields1=f1,f2,f3&fields2=f51,f52,f53,f54,f55,f56&klt=101&fqt=0&end=20500101&lmt=" + days[months]),
    ]);
    const emMkt = String(asset.em || "").split(".")[0];
    const q = !isEquity || (String(quote?.data?.f57 || "").toUpperCase() === String(asset.ticker || "").toUpperCase() && String(quote?.data?.f107) === emMkt) ? quote?.data : null;
    const barData=bars?.data;
    const same=!isEquity || (String(barData?.code || "").toUpperCase() === String(asset.ticker || "").toUpperCase() && String(barData?.market) === emMkt);
    const rows = series((same ? barData?.klines : [])?.map(v => {const [date,open,close,high,low,volume]=v.split(","); return [date,close,open,high,low,volume];}));
    const scale = 10 ** (Number.isInteger(q?.f59) ? q.f59 : asset.digits);
    const price = positive(q?.f43) ? q.f43 / scale : null;
    const time = price && positive(q?.f86) ? q.f86 * 1000 : null;
    const state = time && q.f292 === 2 && fresh(time) ? "live" :
      time && (q.f292 === 3 || q.f292 === 5) ? "close" : time ? "delayed" : "daily";
    const numNz = v => { const n = Number(v); return Number.isFinite(n) && n !== 0 ? n : null; };
    const r2 = v => Number.isFinite(v) ? Number(v.toFixed(2)) : null;
    let fundamentals;
    if (isEquity && q) {
      const peTtm = numNz(q.f162) ? r2(q.f162 / 100) : (numNz(q.f164) ? r2(q.f164 / 100) : null);
      const peStatic = numNz(q.f163) ? r2(q.f163 / 100) : null;
      const peDynamic = numNz(q.f164) ? r2(q.f164 / 100) : null;
      const pb = numNz(q.f167) ? r2(q.f167 / 100) : null;
      const mcapRaw = positive(q.f116);
      const fmapRaw = positive(q.f117);
      const isUS = asset.cat === "us";
      const turnover = numNz(q.f168) ? r2(q.f168 / 100) : null;
      const f = {
        currency: asset.currency || (asset.cat === "hk" ? "HKD" : isUS ? "USD" : "CNY"),
        ...(peTtm != null ? { peTtm } : {}),
        ...(peStatic != null ? { peStatic } : {}),
        ...(peDynamic != null && peDynamic !== peTtm ? { peDynamic } : {}),
        ...(pb != null ? { pb } : {}),
        ...(mcapRaw != null ? (isUS ? { totalMarketCapBillionUSD: r2(mcapRaw / 1e9) } : { totalMarketCapYi: r2(mcapRaw / 1e8) }) : {}),
        ...(fmapRaw != null ? (isUS ? { floatMarketCapBillionUSD: r2(fmapRaw / 1e9) } : { floatMarketCapYi: r2(fmapRaw / 1e8) }) : {}),
        ...(turnover != null ? { turnoverRatePct: turnover } : {}),
      };
      if (numNz(q.f183) || numNz(q.f105)) {
        f.latestSnapshot = {
          ...(numNz(q.f183) ? { revenueYi: r2(q.f183 / 1e8) } : {}),
          ...(Number.isFinite(Number(q.f184)) && q.f184 !== "-" ? { revenueYoYPct: r2(Number(q.f184)) } : {}),
          ...(numNz(q.f105) ? { netProfitYi: r2(q.f105 / 1e8) } : {}),
          ...(Number.isFinite(Number(q.f185)) && q.f185 !== "-" ? { netProfitYoYPct: r2(Number(q.f185)) } : {}),
          ...(numNz(q.f186) ? { grossMarginPct: r2(Number(q.f186)) } : {}),
          ...(numNz(q.f187) ? { netMarginPct: r2(Number(q.f187)) } : {}),
          ...(numNz(q.f173) ? { roePct: r2(Number(q.f173)) } : {}),
          ...(numNz(q.f188) ? { debtRatioPct: r2(Number(q.f188)) } : {}),
        };
      }
      if (Object.keys(f).length > 1) fundamentals = f;
    }
    return {
      rows, price: time ? price : null, prev: time && positive(q?.f60) ? q.f60 / scale : null, time, state, source: "东方财富",
      ...(q?.f58 ? { resolvedName: String(q.f58) } : {}),
      ...(fundamentals ? { fundamentals } : {}),
    };
  }

  async function cryptoHistory(base, asset, months) {
    const start = Date.parse(startDate(months) + "T00:00:00+08:00");
    const limit = Math.min(300,Math.ceil((Date.now()-start)/86400000)+1);
    const suffix = "?instId=" + asset.okx + "&bar=1D";
    const first = await json(base + "candles" + suffix + "&limit=" + limit);
    const rows = [...(first?.data || [])];
    let oldest = Number(rows.at(-1)?.[0]);
    while (oldest > start && rows.length < 7400) {
      const next = await json(base + "history-candles" + suffix + "&limit=100&after=" + oldest);
      const batch = (next?.data || []).filter(r => positive(r[0]) && Number(r[0]) < oldest);
      if (!batch.length) break;
      rows.push(...batch);
      oldest = Number(batch.at(-1)[0]);
    }
    return rows;
  }

  async function okx(asset, months) {
    const base = "https://www.okx.com/api/v5/market/";
    const [ticker, bars] = await Promise.all([
      json(base + "ticker?instId=" + asset.okx + "&_=" + Date.now()),
      cryptoHistory(base, asset, months),
    ]);
    const q = ticker?.data?.[0];
    const rows = series(bars.slice().reverse().filter(b => positive(b[0])).map(b => [dayAt(+b[0], "Asia/Shanghai"), b[4],b[1],b[2],b[3],b[5]]));
    const time = positive(q?.ts);
    return { rows, openDate: bars[0]?.[8] === "0" ? dayAt(+bars[0][0],"Asia/Shanghai") : null, price: time && positive(q?.last), prev: positive(q?.open24h), time,
      state: time ? fresh(time) ? "live" : "delayed" : "daily", source: "OKX · USDT" };
  }

  async function yahoo(asset, months) {
    const range = months === 12 ? "1y" : months + "mo";
    const period = months > 12 ? "period1=" + Date.parse(startDate(months))/1000 + "&period2=" + Math.ceil(Date.now()/1000) : "range=" + range;
    const url = "https://query1.finance.yahoo.com/v8/finance/chart/" + encodeURIComponent(asset.yahoo) + "?interval=1d&" + period;
    const entry = (await json(url))?.chart?.result?.[0];
    const m = entry?.meta;
    if (!m || m.symbol?.toUpperCase() !== asset.yahoo.toUpperCase()) return null;
    const zone = m.exchangeTimezoneName || "UTC";
    const fields = entry.indicators?.quote?.[0] || {};
    const closes = fields.close || [];
    const rows = series((entry.timestamp || []).map((t,i) => [dayAt(t * 1000, zone), closes[i],fields.open?.[i],fields.high?.[i],fields.low?.[i],fields.volume?.[i]]));
    const price = positive(m.regularMarketPrice);
    const time = price && positive(m.regularMarketTime) ? m.regularMarketTime * 1000 : null;
    const date = time ? dayAt(time, zone) : null;
    const prev = positive(m.previousClose) || (date ? rows.findLast(b => b[0] < date)?.[1] : null);
    const regular = m.currentTradingPeriod?.regular;
    const afterClose = regular && time && Date.now() >= regular.end * 1000 && Math.abs(time - regular.end * 1000) < 120000;
    return { rows, price: time && price, prev, time, date,
      state: afterClose ? "close" : time && fresh(time) && m.exchangeDataDelayedBy === 0 ? "live" : time ? "delayed" : "daily",
      source: "Yahoo Finance" };
  }

  function result(asset, data) {
    if (!data || (!data.price && !data.rows.length)) return null;
    const dates = data.rows.map(b => b[0]), values = data.rows.map(b => b[1]);
    const quoted = Boolean(data.price && data.time);
    const price = quoted ? data.price : values.at(-1);
    const prev = quoted ? data.prev : values.at(-2);
    const quoteDate = quoted ? (data.date || dayAt(data.time, zones[asset.id] || "Asia/Shanghai")) : dates.at(-1);
    const lastDate = dates.at(-1);
    // Tokyo's cash session ends at 15:30 JST. Vendors can publish its closing print later.
    const tokyoClose = asset.id === "n225" && quoted && quoteDate === lastDate &&
      data.time >= Date.parse(quoteDate + "T15:30:00+09:00") && Math.abs(values.at(-1) - price) <= 0.011;
    const stockClose = domesticSecurity(asset) && quoted && quoteDate===lastDate && data.time>=Date.parse(quoteDate+"T15:00:00+08:00") &&
      Math.abs(price-values.at(-1))<0.005;
    const marketState = tokyoClose || stockClose ? "close" : quoted ? data.state : "daily";
    // Futures sessions may roll into another trading date. Use the provider's daily bar for those markets.
    const sessionDateKnown = asset.cat !== "comm" || asset.id === "usdcny";
    if (quoted && sessionDateKnown && lastDate && quoteDate >= lastDate && Date.parse(quoteDate) - Date.parse(lastDate) <= 8*86400000) {
      if (quoteDate > lastDate) { dates.push(quoteDate); values.push(price); }
      else if (data.state !== "delayed" || data.time >= Date.now()-86400000) values[values.length-1] = price;
    }
    const today = dayAt(Date.now(),zones[asset.id] || "Asia/Shanghai");
    const provisionalDate = data.openDate || (dates.at(-1) === today && !(marketState === "close" && quoteDate === today) ? today : null);
    const candles = dates.map((date,i) => {
      const row = data.rows[i];
      const bar = {date,close:values[i]};
      if (row?.[2] != null) bar.open=row[2];
      if (row?.[3] != null) bar.high=Math.max(row[3],bar.close);
      if (row?.[4] != null) bar.low=Math.min(row[4],bar.close);
      if (row?.[5] != null) bar.volume=row[5];
      return bar;
    });
    return { ...asset, ...(data.resolvedName && (!asset.name || asset.name === asset.code || asset.name === asset.ticker) ? { name: data.resolvedName } : {}),
      dates, values, candles, provisionalDate, labels: dates.map(d => d.slice(5).replace("-", "/")),
      price, prevClose: prev || null, dayChangePct: prev ? price / prev - 1 : null,
      periodChangePct: values.length >= 2 ? values.at(-1) / values[0] - 1 : null,
      source: data.source, quoteSource: data.quoteSource || data.source, historySource: data.historySource || (dates.length ? data.source : ""),
      quoteKind: data.quoteKind || "", quoteTime: quoted ? data.time : null, quoteDate, updatedAt: Date.now(),
      ...(data.fundamentals ? { fundamentals: data.fundamentals } : {}),
      live: true, marketState };
  }

  const tencentSymbols = { csi300:"sh000300", sse:"sh000001", szcomponent:"sz399001", csi500:"sh000905", chinext:"sz399006",
    hsi:"r_hkHSI", hstech:"r_hkHSTECH", spx:"us.INX", ndx:"us.IXIC", dji:"us.DJI" };
  const sinaSymbols = { brent:"hf_OIL", wti:"hf_CL", gold:"hf_GC", silver:"hf_SI", usdcny:"fx_susdcnh", n225:"b_NKY" };

  async function providerText(url, referer) {
    try {
      const headers = referer && typeof window === "undefined" ? { Referer: referer } : {};
      const r = await fetch(url, { headers, cache:"no-store", signal:AbortSignal.timeout(5000) });
      return r.ok ? await r.text() : "";
    } catch { return ""; }
  }

  async function tencentHistory(sym, months, stock) {
    const cutoff = startDate(months);
    const collected = new Map();
    let end = "";
    for (let page=0;page < Math.ceil(days[months]/600)+1;page++) {
      const url = "https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=" + sym + ",day,," + end + "," + Math.min(640,days[months]) + (stock ? "," : ",qfq");
      const obj = (await json(url))?.data?.[sym];
      const rows = series((obj?.day || (!stock && obj?.qfqday) || []).map(b => [b[0],b[2],b[1],b[3],b[4],b[5]]));
      if (!rows.length || (end && rows[0][0] > end)) break;
      rows.forEach(row => collected.set(row[0],row));
      if (rows[0][0] <= cutoff || months <= 12 || rows.length < 600) break;
      end = new Date(Date.parse(rows[0][0])-86400000).toISOString().slice(0,10);
    }
    return [...collected.values()].sort(([a],[b])=>a.localeCompare(b));
  }

  async function tencent(asset, months) {
    const stock=domesticSecurity(asset);
    const id = stock ? asset.id : tencentSymbols[asset.id];
    const sym = id.replace("r_", "");
    const [txt, rows] = await Promise.all([
      providerText("https://qt.gtimg.cn/q=" + id + "&_=" + Date.now()),
      stock || asset.cat === "cn" ? tencentHistory(sym, months, stock) : []
    ]);
    const f = txt.split('"')[1]?.split("~") || [];
    const stamp = (f[30] || "").replace(/\D/g, "");
    if (stamp.length !== 14 || (stock && (!txt.startsWith("v_"+id+"=") || f[2]!==asset.ticker))) return { rows, source:"腾讯财经", state:"daily" };
    const date = stamp.slice(0,4) + "-" + stamp.slice(4,6) + "-" + stamp.slice(6,8);
    const us = id.startsWith("us");
    const offset = us ? new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",timeZoneName:"shortOffset"}).formatToParts(new Date(date + "T18:00:00Z")).find(p => p.type === "timeZoneName").value.replace("GMT-","-0") + ":00" : "+08:00";
    const time = Date.parse(date + "T" + stamp.slice(8,10) + ":" + stamp.slice(10,12) + ":" + stamp.slice(12,14) + offset);
    const closeHour = us || sym.startsWith("hk") ? 16 : 15;
    const ended = Number(stamp.slice(8,10)) >= closeHour;
    const numVal = v => { const n = Number(v); return Number.isFinite(n) && n !== 0 ? n : null; };
    const fundamentals = stock ? {
      ...(numVal(f[52]) || numVal(f[39]) ? { peTtm: numVal(f[52]) || numVal(f[39]) } : {}),
      ...(numVal(f[53]) ? { peStatic: numVal(f[53]) } : {}),
      ...(numVal(f[46]) ? { pb: numVal(f[46]) } : {}),
      ...(numVal(f[45]) ? { totalMarketCapYi: numVal(f[45]) } : {}),
      ...(numVal(f[44]) ? { floatMarketCapYi: numVal(f[44]) } : {}),
      ...(numVal(f[38]) ? { turnoverRatePct: numVal(f[38]) } : {}),
    } : null;
    return { rows, price: positive(f[3]), prev: positive(f[4]), time, date,
      ...(fundamentals && Object.keys(fundamentals).length ? { fundamentals } : {}),
      state: ended ? "close" : fresh(time) ? "live" : "delayed", source:"腾讯财经" };
  }

  let sinaBatch;
  function sinaQuotes() {
    if (!sinaBatch || Date.now()-sinaBatch.time > 5000) {
      const url = "https://hq.sinajs.cn/rn=" + Date.now() + "&list=" + Object.values(sinaSymbols).join(",");
      sinaBatch = {time:Date.now(),promise:providerText(url,"https://finance.sina.com.cn/")};
    }
    return sinaBatch.promise;
  }

  async function sina(asset, months, quoteOnly = false) {
    const id = sinaSymbols[asset.id];
    const ref = "https://finance.sina.com.cn/";
    const [txt, history] = await Promise.all([
      sinaQuotes(),
      !quoteOnly && asset.id === "usdcny" ? providerText("https://vip.stock.finance.sina.com.cn/forex/api/jsonp.php/var%20_fx=/NewForexService.getDayKLine?symbol=fx_susdcnh",ref) : ""
    ]);
    const records = history.match(/\("(\d{4}-[\d\s.,|-]+)"\)/)?.[1] || "";
    const rows = series(records.split("|").slice(-days[months]).map(r => { const cells=r.split(","); return [cells[0],cells[4]]; }));
    const line = txt.split("\n").find(s => s.startsWith("var hq_str_" + id + "="));
    const row = line?.split('"')[1]?.split(",") || [];
    const fx = asset.id === "usdcny";
    if (asset.id === "n225") {
      const time = Date.parse(row[6]+"T"+row[5]+"+08:00");
      return { rows, price:positive(row[1]), prev:positive(row[9]), time, date:row[6],state:fresh(time) ? "live" : "delayed",source:"新浪财经" };
    }
    const date = fx ? row.at(-1) : row[12];
    const time = Date.parse(date + "T" + row[fx ? 0 : 6] + "+08:00");
    return { rows, price: Number.isFinite(time) ? positive(row[fx ? 8 : 0]) : null,
      prev:positive(row[fx ? 3 : 7]), time, date, state:fresh(time) ? "live" : "delayed", source:fx ? "新浪财经" : "新浪财经 · CFD",
      quoteKind:fx ? "离岸汇率" : "CFD" };
  }

  function validTick(data) {
    return Boolean(data?.price && data.time > 0 && data.time <= Date.now() + 5000);
  }

  function latestTick(candidates) {
    const live = d => Number(d.state === "live" && fresh(d.time));
    return candidates.filter(validTick).sort((a,b) => live(b) - live(a) || b.time - a.time)[0];
  }

  async function commodityTick(asset) {
    const primary = await sina(asset, 1, true);
    if (validTick(primary) && fresh(primary.time)) return result(asset, primary);
    const fallback = await eastmoney(asset, 1, true);
    const tick = latestTick([primary, fallback]);
    if (tick && (fresh(tick.time) || tick.state === "close")) return result(asset, tick);
    const chart = await yahoo(asset, 1);
    const final = latestTick([primary, fallback, chart]);
    return final ? result(asset, { ...final, rows: [] }) : null;
  }

  async function fetchAsset(asset, months) {
    if (asset.okx) return result(asset, await okx(asset, months));
    const [em, extra] = await Promise.all([eastmoney(asset, months),
      domesticSecurity(asset) || tencentSymbols[asset.id] ? tencent(asset, months) : sinaSymbols[asset.id] ? sina(asset, months) : null]);
    const candidates = [em,extra].filter(Boolean);
    const haveQuote = candidates.some(d => d.price && (d.state === "live" || d.state === "close"));
    const enough = d => d.rows.length >= (months > 12 ? months * 18 : Math.max(2,months * 14));
    if (asset.yahoo && (!haveQuote || !candidates.some(enough))) {
      const y = await yahoo(asset, months);
      if (y) candidates.push(y);
    }
    const quote = latestTick(candidates);
    const history = candidates.filter(d => d.rows.length).sort((a,b) =>
      Number(enough(b)) - Number(enough(a)) || (domesticSecurity(asset) && enough(a) && enough(b) ? b.rows.at(-1)[0].localeCompare(a.rows.at(-1)[0]) : 0) || (months > 12 ? b.rows.length - a.rows.length : 0) ||
      b.rows.at(-1)[0].localeCompare(a.rows.at(-1)[0]) || b.rows.length - a.rows.length)[0];
    const mergedFundamentals = candidates.reduce((acc, c) => (c?.fundamentals ? { ...acc, ...c.fundamentals } : acc), null);
    const resolvedName = candidates.find(c => c?.resolvedName)?.resolvedName;
    if (!quote) return history ? result(asset, {...history, price:null, time:null, state:"daily", ...(mergedFundamentals?{fundamentals:mergedFundamentals}:{}), ...(resolvedName?{resolvedName}:{})}) : null;
    const source = history && history !== quote ? quote.source + " / 日线 " + history.source : quote.source;
    return result(asset, { ...quote, source, quoteSource:quote.source, historySource:history?.source, rows: history?.rows || [], ...(mergedFundamentals?{fundamentals:mergedFundamentals}:{}), ...(resolvedName?{resolvedName}:{}) });
  }

  function load(asset, months = 3, force = false, quoteOnly = false) {
    const tick = quoteOnly && asset.cat === "comm";
    const key = asset.id + ":" + (tick ? "quote" : months);
    const last = cache.get(key);
    if (!force && last && Date.now() - last.updatedAt < 15000) return Promise.resolve(last);
    if (pending.has(key)) return pending.get(key);
    const request = (tick ? commodityTick(asset) : fetchAsset(asset, months)).then(value => {
      if (value) {
        cache.delete(key); cache.set(key,value);
        if (cache.size>96) cache.delete(cache.keys().next().value);
      }
      return value || (last ? { ...last, stale: true } : null);
    }).finally(() => pending.delete(key));
    pending.set(key, request);
    return request;
  }

  const localService = "http://127.0.0.1:4173";

  function withLatestQuote(history, quote) {
    if (!quote?.quoteTime || (history?.quoteTime || 0) > quote.quoteTime) return history || quote;
    if (!history?.values?.length) return quote;
    const quoteSource = quote.quoteSource || quote.source;
    const historySource = history.historySource || history.source;
    return { ...history, price:quote.price, prevClose:quote.prevClose, dayChangePct:quote.dayChangePct,
      marketState:quote.marketState, quoteTime:quote.quoteTime, quoteDate:quote.quoteDate, stale:quote.stale,
      quoteSource, quoteKind:quote.quoteKind, historySource,
      source:historySource === quoteSource ? quoteSource : quoteSource + " / 日线 " + historySource };
  }

  async function get(idOrAsset, months = 3, force = false, quoteOnly = false) {
    const asset = (idOrAsset && typeof idOrAsset === "object" && idOrAsset.id) ? idOrAsset : resolve(idOrAsset);
    if (!asset) return null;
    const id = asset.id;
    if (globalThis.navigator?.onLine === false) return null;
    const localHttp = hasLocalOrigin();
    if (localHttp || isFileOrigin()) {
      const extra = (asset.cat === "hk" || asset.cat === "us") && asset.em
        ? "&em=" + encodeURIComponent(asset.em) + "&name=" + encodeURIComponent(asset.name || asset.code || "")
        : "";
      const route = "/api/market?id=" + encodeURIComponent(id) +
        "&range=" + months + (force ? "&fresh=1" : "") + (quoteOnly ? "&quote=1" : "") + extra;
      const endpoints = localHttp ? [""] : [localService];
      if (localHttp && location.port !== "4173") endpoints.push(localService);
      for (const origin of endpoints) {
        const data = await json(origin + route, months > 12 && !quoteOnly ? 120000 : 20000);
        if (data?.id === id) return data;
      }
    }
    return load(asset, months, force, quoteOnly);
  }

  function inferSecucode(asset) {
    if (asset?.secucode) return asset.secucode;
    if (!asset) return "";
    if (asset.cat === "hk") return String(asset.ticker || "").padStart(5, "0") + ".HK";
    if (asset.cat === "us") return String(asset.ticker || "").toUpperCase() + (String(asset.em || "").startsWith("106.") ? ".N" : ".O");
    const code = String(asset.code || "").toUpperCase();
    if (/^\d{6}\.(SH|SZ|BJ)$/.test(code)) return code;
    const id = String(asset.id || "").toLowerCase();
    if (/^(sh|sz|bj)\d{6}$/.test(id)) return id.slice(2) + "." + id.slice(0, 2).toUpperCase();
    return "";
  }

  const SEC_UA = { "User-Agent": "FindexResearch/5.0 (https://findex.local; research@findex.local)", Accept: "application/json" };
  let secTickerMap = null, secTickerFetched = 0, secTickerPending = null;
  const secFactsCache = new Map();

  async function secJson(url, timeout = 8500) {
    try {
      const r = await fetch(url, { headers: SEC_UA, cache: "no-store", signal: AbortSignal.timeout(timeout) });
      return r.ok ? await r.json() : null;
    } catch { return null; }
  }

  async function getSecCik(ticker) {
    const sym = String(ticker || "").toUpperCase().trim();
    if (!sym || typeof window !== "undefined") return null;
    if (!secTickerMap || Date.now() - secTickerFetched > 12 * 3600000) {
      if (!secTickerPending) {
        secTickerPending = secJson("https://www.sec.gov/files/company_tickers.json", 7000).then(data => {
          if (data && typeof data === "object") {
            const map = new Map();
            for (const rec of Object.values(data)) {
              if (rec?.ticker && rec?.cik_str != null) {
                map.set(String(rec.ticker).toUpperCase(), String(rec.cik_str).padStart(10, "0"));
              }
            }
            if (map.size > 100) { secTickerMap = map; secTickerFetched = Date.now(); }
          }
          return secTickerMap;
        }).finally(() => { secTickerPending = null; });
      }
      await secTickerPending;
    }
    return secTickerMap?.get(sym) || secTickerMap?.get(sym.replace(/\./g, "-")) || null;
  }

  async function fetchSecBundle(ticker) {
    const sym = String(ticker || "").toUpperCase().trim();
    if (!sym || typeof window !== "undefined") return null;
    const cached = secFactsCache.get(sym);
    if (cached && Date.now() - cached.fetchedMs < 600000) return cached.data;
    const cik = await getSecCik(sym);
    if (!cik) return null;
    const [raw, sub] = await Promise.all([
      secJson(`https://data.sec.gov/api/xbrl/companyfacts/CIK${cik}.json`, 11000),
      secJson(`https://data.sec.gov/submissions/CIK${cik}.json`, 9000),
    ]);
    const facts = raw?.facts;
    if (!facts && !sub) return null;
    const gaap = facts?.["us-gaap"] || {};
    const ifrs = facts?.["ifrs-full"] || {};
    const validForms = new Set(["10-K", "10-Q", "20-F", "6-K", "10-K/A", "10-Q/A", "20-F/A"]);
    const annualForms = new Set(["10-K", "10-K/A", "20-F", "20-F/A"]);
    const collect = (specs) => {
      const out = [];
      specs.forEach(([ns, tag], tagRank) => {
        const units = (ns === "ifrs" ? ifrs : gaap)[tag]?.units;
        if (!units) return;
        const arr = units.USD || Object.values(units)[0] || [];
        for (const x of arr) {
          if (x && x.end && Number.isFinite(Number(x.val)) && (!x.form || validForms.has(x.form))) {
            out.push({ start: x.start || "", end: x.end, val: Number(x.val), form: x.form || "", fp: x.fp || "", filed: x.filed || "", tagRank });
          }
        }
      });
      return out;
    };
    const secFilings = [];
    const recent = sub?.filings?.recent;
    if (recent && Array.isArray(recent.form)) {
      const cikNum = Number(cik);
      let kCount = 0, qCount = 0;
      for (let i = 0; i < recent.form.length && (kCount < 5 || qCount < 4); i++) {
        const form = String(recent.form[i] || "");
        const isK = annualForms.has(form);
        const isQ = form === "10-Q" || form === "10-Q/A" || form === "6-K";
        if ((!isK && !isQ) || (isK && kCount >= 5) || (isQ && qCount >= 4)) continue;
        const acc = String(recent.accessionNumber?.[i] || "");
        const doc = String(recent.primaryDocument?.[i] || "");
        if (!acc || !doc) continue;
        if (isK) kCount++; else qCount++;
        secFilings.push({
          form,
          filingDate: String(recent.filingDate?.[i] || ""),
          reportDate: String(recent.reportDate?.[i] || ""),
          accessionNumber: acc,
          url: `https://www.sec.gov/Archives/edgar/data/${cikNum}/${acc.replace(/-/g, "")}/${doc}`,
        });
      }
    }
    const series = {
      revenue: collect([["gaap", "RevenueFromContractWithCustomerExcludingAssessedTax"], ["gaap", "Revenues"], ["gaap", "SalesRevenueNet"], ["gaap", "RevenueFromContractWithCustomerIncludingAssessedTax"], ["ifrs", "Revenue"]]),
      operatingIncome: collect([["gaap", "OperatingIncomeLoss"], ["ifrs", "ProfitLossFromOperatingActivities"]]),
      nonOperatingIncome: collect([["gaap", "NonoperatingIncomeExpense"], ["gaap", "OtherNonoperatingIncomeExpense"], ["gaap", "OtherNonoperatingIncome"], ["ifrs", "FinanceIncome"]]),
      preTaxIncome: collect([["gaap", "IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest"], ["gaap", "IncomeLossFromContinuingOperationsBeforeIncomeTaxesMinorityInterestAndIncomeLossFromEquityMethodInvestments"], ["ifrs", "ProfitLossBeforeTax"]]),
      incomeTax: collect([["gaap", "IncomeTaxExpenseBenefit"], ["ifrs", "IncomeTaxExpenseContinuingOperations"]]),
      netIncome: collect([["gaap", "NetIncomeLoss"], ["gaap", "ProfitLoss"], ["ifrs", "ProfitLossAttributableToOwnersOfParent"]]),
      ocf: collect([["gaap", "NetCashProvidedByUsedInOperatingActivities"], ["gaap", "NetCashProvidedByUsedInOperatingActivitiesContinuingOperations"], ["ifrs", "CashFlowsFromUsedInOperatingActivities"]]),
      capex: collect([["gaap", "PaymentsToAcquirePropertyPlantAndEquipment"], ["gaap", "PaymentsToAcquirePropertyPlantAndEquipmentAndIntangibleAssets"], ["gaap", "PaymentsToAcquireProductiveAssets"], ["gaap", "PaymentsForCapitalImprovements"], ["ifrs", "PurchaseOfPropertyPlantAndEquipmentClassifiedAsInvestingActivities"]]),
      financeLeasePrincipal: collect([["gaap", "FinanceLeasePrincipalPayments"], ["gaap", "RepaymentsOfLongTermCapitalLeaseObligations"], ["gaap", "PrincipalPaymentsOnFinanceLeases"]]),
      sbc: collect([["gaap", "ShareBasedCompensation"], ["gaap", "AllocatedShareBasedCompensationExpense"]]),
      rd: collect([["gaap", "ResearchAndDevelopmentExpense"], ["gaap", "ResearchAndDevelopmentExpenseExcludingAcquiredInProcessCost"]]),
      buybacks: collect([["gaap", "PaymentsForRepurchaseOfCommonStock"]]),
      cash: collect([["gaap", "CashAndCashEquivalentsAtCarryingValue"], ["gaap", "CashCashEquivalentsAndShortTermInvestments"]]),
    };
    const extractAnnualMap = (entries, isInstant = false) => {
      const byEnd = new Map();
      for (const e of entries) {
        if (!annualForms.has(e.form)) continue;
        if (!isInstant) {
          if (!e.start) continue;
          const dur = Math.round((Date.parse(e.end) - Date.parse(e.start)) / 86400000);
          if (!Number.isFinite(dur) || dur < 330 || dur > 390) continue;
        }
        const prev = byEnd.get(e.end);
        const cmpFiled = prev ? String(e.filed).localeCompare(String(prev.filed)) : 1;
        if (!prev || cmpFiled > 0 || (cmpFiled === 0 && e.tagRank < prev.tagRank)) {
          byEnd.set(e.end, e);
        }
      }
      return byEnd;
    };
    const annMaps = {
      revenue: extractAnnualMap(series.revenue),
      operatingIncome: extractAnnualMap(series.operatingIncome),
      nonOperatingIncome: extractAnnualMap(series.nonOperatingIncome),
      preTaxIncome: extractAnnualMap(series.preTaxIncome),
      incomeTax: extractAnnualMap(series.incomeTax),
      netIncome: extractAnnualMap(series.netIncome),
      ocf: extractAnnualMap(series.ocf),
      capex: extractAnnualMap(series.capex),
      financeLeasePrincipal: extractAnnualMap(series.financeLeasePrincipal),
      sbc: extractAnnualMap(series.sbc),
      rd: extractAnnualMap(series.rd),
      buybacks: extractAnnualMap(series.buybacks),
      cash: extractAnnualMap(series.cash, true),
    };
    const endDates = [...new Set([...annMaps.revenue.keys(), ...annMaps.ocf.keys()])]
      .sort((a, b) => b.localeCompare(a))
      .slice(0, 5);
    const toBn3 = v => v != null && Number.isFinite(v) ? Number((v / 1e9).toFixed(3)) : null;
    const pct2 = (a, b) => a != null && b != null && b !== 0 ? Number(((a / b) * 100).toFixed(2)) : null;
    const yoy2 = (cur, prev) => cur != null && prev != null && Math.abs(prev) > 1e-9 ? Number((((cur - prev) / Math.abs(prev)) * 100).toFixed(2)) : null;
    const delta3 = (cur, prev) => cur != null && prev != null ? Number((cur - prev).toFixed(3)) : null;
    const kFilings = secFilings.filter(f => annualForms.has(f.form));
    const annualReports = endDates.map(endDt => {
      const fyNum = endDt.slice(5) <= "01-10" ? Number(endDt.slice(0, 4)) - 1 : Number(endDt.slice(0, 4));
      const rev = annMaps.revenue.get(endDt);
      const opInc = annMaps.operatingIncome.get(endDt);
      const nonOp = annMaps.nonOperatingIncome.get(endDt);
      const preTax = annMaps.preTaxIncome.get(endDt);
      const tax = annMaps.incomeTax.get(endDt);
      const ni = annMaps.netIncome.get(endDt);
      const ocf = annMaps.ocf.get(endDt);
      const capex = annMaps.capex.get(endDt);
      const flp = annMaps.financeLeasePrincipal.get(endDt);
      const sbc = annMaps.sbc.get(endDt);
      const rd = annMaps.rd.get(endDt);
      const buy = annMaps.buybacks.get(endDt);
      const cash = annMaps.cash.get(endDt);
      const revBn = rev ? toBn3(rev.val) : null;
      const opIncBn = opInc ? toBn3(opInc.val) : null;
      const preTaxBn = preTax ? toBn3(preTax.val) : (opInc && nonOp ? toBn3(opInc.val + nonOp.val) : null);
      const nonOpBn = nonOp ? toBn3(nonOp.val) : (preTaxBn != null && opIncBn != null ? Number((preTaxBn - opIncBn).toFixed(3)) : null);
      const taxBn = tax ? toBn3(tax.val) : null;
      const niBn = ni ? toBn3(ni.val) : null;
      const ocfBn = ocf ? toBn3(ocf.val) : null;
      const capexBn = capex ? toBn3(Math.abs(capex.val)) : null;
      const flpBn = flp ? toBn3(Math.abs(flp.val)) : null;
      const fcfBn = ocfBn != null && capexBn != null ? Number((ocfBn - capexBn).toFixed(3)) : null;
      const totalCapexInclLeasesBn = capexBn != null && flpBn != null ? Number((capexBn + flpBn).toFixed(3)) : null;
      const fcfInclLeasesBn = ocfBn != null && totalCapexInclLeasesBn != null ? Number((ocfBn - totalCapexInclLeasesBn).toFixed(3)) : null;
      const sbcBn = sbc ? toBn3(Math.abs(sbc.val)) : null;
      const fcfExSbcBn = fcfBn != null && sbcBn != null ? Number((fcfBn - sbcBn).toFixed(3)) : null;
      const rdBn = rd ? toBn3(Math.abs(rd.val)) : null;
      const buyBn = buy ? toBn3(Math.abs(buy.val)) : null;
      const cashBn = cash ? toBn3(cash.val) : null;
      const matchedFiling = kFilings.find(f => f.reportDate === endDt || (f.reportDate && Math.abs(Date.parse(f.reportDate) - Date.parse(endDt)) <= 7 * 86400000));
      return {
        fiscalYear: `FY${fyNum}`,
        periodEnd: endDt,
        ...(matchedFiling ? { filingDate: matchedFiling.filingDate, form: matchedFiling.form, filingUrl: matchedFiling.url } : { filingDate: rev?.filed || ocf?.filed || "" }),
        ...(revBn != null ? { revenueBillion: revBn } : {}),
        ...(opIncBn != null ? { operatingIncomeBillion: opIncBn } : {}),
        ...(pct2(opIncBn, revBn) != null ? { operatingMarginPct: pct2(opIncBn, revBn) } : {}),
        ...(nonOpBn != null ? { nonOperatingIncomeBillion: nonOpBn } : {}),
        ...(preTaxBn != null ? { preTaxIncomeBillion: preTaxBn } : {}),
        ...(taxBn != null ? { incomeTaxBillion: taxBn, ...(pct2(taxBn, preTaxBn) != null ? { effectiveTaxRatePct: pct2(taxBn, preTaxBn) } : {}) } : {}),
        ...(niBn != null ? { netIncomeBillion: niBn } : {}),
        ...(pct2(niBn, revBn) != null ? { netMarginPct: pct2(niBn, revBn) } : {}),
        ...(ocfBn != null ? { operatingCashFlowBillion: ocfBn } : {}),
        ...(capexBn != null ? { capexBillion: capexBn } : {}),
        ...(flpBn != null ? { financeLeasePrincipalPaymentsBillion: flpBn, totalCapexInclLeasesBillion: totalCapexInclLeasesBn, ...(fcfInclLeasesBn != null ? { fcfAfterFinanceLeasesBillion: fcfInclLeasesBn } : {}) } : {}),
        ...(fcfBn != null ? { freeCashFlowBillion: fcfBn } : {}),
        ...(pct2(fcfBn, revBn) != null ? { fcfMarginPct: pct2(fcfBn, revBn) } : {}),
        ...(pct2(capexBn, revBn) != null ? { capexToRevenuePct: pct2(capexBn, revBn) } : {}),
        ...(pct2(ocfBn, niBn) != null ? { ocfToNetIncomePct: pct2(ocfBn, niBn) } : {}),
        ...(sbcBn != null ? { sbcBillion: sbcBn } : {}),
        ...(fcfExSbcBn != null ? { fcfExSbcBillion: fcfExSbcBn } : {}),
        ...(rdBn != null ? { rdBillion: rdBn } : {}),
        ...(buyBn != null ? { buybacksBillion: buyBn } : {}),
        ...(cashBn != null ? { cashBillion: cashBn } : {}),
      };
    });
    for (let i = 0; i < annualReports.length - 1; i++) {
      const cur = annualReports[i], prev = annualReports[i + 1];
      const addYoy = (key, yoyKey, dKey) => {
        const y = yoy2(cur[key], prev[key]), d = delta3(cur[key], prev[key]);
        if (y != null) cur[yoyKey] = y;
        if (d != null) cur[dKey] = d;
      };
      addYoy("revenueBillion", "revenueYoYPct", "revenueDeltaBillion");
      addYoy("operatingIncomeBillion", "operatingIncomeYoYPct", "operatingIncomeDeltaBillion");
      addYoy("netIncomeBillion", "netIncomeYoYPct", "netIncomeDeltaBillion");
      addYoy("operatingCashFlowBillion", "ocfYoYPct", "ocfDeltaBillion");
      addYoy("capexBillion", "capexYoYPct", "capexDeltaBillion");
      addYoy("freeCashFlowBillion", "fcfYoYPct", "fcfDeltaBillion");
    }
    const data = {
      cik,
      entityName: sub?.name || raw?.entityName || "",
      fiscalYearEnd: sub?.fiscalYearEnd || "",
      secFilings,
      annualReports,
      ...series,
    };
    secFactsCache.set(sym, { fetchedMs: Date.now(), data });
    if (secFactsCache.size > 32) secFactsCache.delete(secFactsCache.keys().next().value);
    return data;
  }

  function matchSecFlow(entries, startDt, endDt, isAnnual) {
    if (!entries?.length || !endDt) return null;
    const endMs = Date.parse(endDt);
    if (!Number.isFinite(endMs)) return null;
    const startMs = startDt ? Date.parse(startDt) : NaN;
    const targetDur = Number.isFinite(startMs) ? Math.round((endMs - startMs) / 86400000) : (isAnnual ? 365 : NaN);
    const nearEnd = entries.filter(e => {
      const em = Date.parse(e.end);
      return Number.isFinite(em) && Math.abs(em - endMs) <= 5 * 86400000;
    });
    if (!nearEnd.length) return null;
    const withDur = nearEnd.map(e => {
      const sm = e.start ? Date.parse(e.start) : NaN;
      const em = Date.parse(e.end);
      const dur = Number.isFinite(sm) ? Math.round((em - sm) / 86400000) : NaN;
      return { ...e, dur };
    });
    let pool = withDur;
    if (Number.isFinite(targetDur)) {
      const matchedDur = withDur.filter(e => Number.isFinite(e.dur) && Math.abs(e.dur - targetDur) <= 22);
      if (matchedDur.length) pool = matchedDur;
      else if (isAnnual) {
        const ann = withDur.filter(e => Number.isFinite(e.dur) && e.dur >= 330);
        if (ann.length) pool = ann;
      }
    } else if (isAnnual) {
      const ann = withDur.filter(e => Number.isFinite(e.dur) && e.dur >= 330);
      if (ann.length) pool = ann;
    }
    pool.sort((a, b) => {
      if (Number.isFinite(targetDur)) {
        const da = Number.isFinite(a.dur) ? Math.abs(a.dur - targetDur) : 9999;
        const db = Number.isFinite(b.dur) ? Math.abs(b.dur - targetDur) : 9999;
        if (Math.abs(da - db) > 15) return da - db;
      }
      return String(b.filed).localeCompare(String(a.filed));
    });
    return pool[0] || null;
  }

  function groupLineItemsByDate(rows, nameKey) {
    const byDate = new Map();
    for (const r of rows || []) {
      const dt = String(r.REPORT_DATE || "").slice(0, 10);
      const nm = String(r[nameKey] || r.STD_ITEM_NAME || r.ITEM_NAME || "").trim();
      const val = Number(r.AMOUNT);
      if (!dt || !nm || !Number.isFinite(val)) continue;
      let m = byDate.get(dt);
      if (!m) { m = new Map(); byDate.set(dt, m); }
      if (!m.has(nm)) m.set(nm, val);
    }
    return byDate;
  }

  function pickLineItem(map, candidates) {
    if (!map) return null;
    for (const c of candidates) {
      if (typeof c === "string" && map.has(c)) return map.get(c);
    }
    for (const c of candidates) {
      if (c instanceof RegExp) {
        for (const [k, v] of map.entries()) if (c.test(k)) return v;
      }
    }
    return null;
  }

  async function loadFinancials(queryOrAsset, periods = 6, includeAnnouncements = true) {
    const asset = await resolveAny(queryOrAsset);
    if (!asset || !equitySecurity(asset) || asset.cat === "etf") return null;
    const nPeriods = Math.max(1, Math.min(12, Math.trunc(Number(periods) || 6)));
    const fetchPeriods = Math.max(5, nPeriods); // Always scan >=5 periods so latest full-year annual report is guaranteed alongside quarterly reports
    const secucode = inferSecucode(asset);
    if (!secucode) return null;
    const cacheKey = secucode + ":" + nPeriods + ":" + (includeAnnouncements ? 1 : 0);
    const cached = finCache.get(cacheKey);
    if (cached && Date.now() - cached.fetchedMs < 300000) return cached.data;

    const r2 = v => (v != null && v !== "" && Number.isFinite(Number(v))) ? Number(Number(v).toFixed(2)) : null;
    const toYi = v => (v != null && v !== "" && Number.isFinite(Number(v))) ? Number((Number(v) / 1e8).toFixed(2)) : null;
    const toBn = v => (v != null && v !== "" && Number.isFinite(Number(v))) ? Number((Number(v) / 1e9).toFixed(3)) : null;
    const baseDC = "https://datacenter.eastmoney.com/securities/api/data/v1/get?";
    let out = null;

    if (asset.cat === "stock") {
      const filter = encodeURIComponent(`(SECUCODE="${secucode}")`);
      const mainCols = "SECURITY_CODE,SECURITY_NAME_ABBR,REPORT_DATE,REPORT_DATE_NAME,TOTALOPERATEREVE,TOTALOPERATEREVETZ,PARENTNETPROFIT,PARENTNETPROFITTZ,KCFJCXSYJLR,KCFJCXSYJLRTZ,XSMLL,XSJLL,ROEJQ,ROIC,ZCFZL,INTEREST_DEBT_RATIO,LD,SD,YSZKZZTS,CHZZTS,NCO_NETPROFIT,DJD_TOI_YOY,DJD_DPNP_YOY,TOTAL_SHARE,EPSJB,MGJYXJJE,BPS";
      const cfCols = "REPORT_DATE,NOTICE_DATE,INDUSTRY_NAME,NETCASH_OPERATE,NETCASH_INVEST,NETCASH_FINANCE,CONSTRUCT_LONG_ASSET";
      const gIncCols = "REPORT_DATE,OPERATE_PROFIT,SALE_EXPENSE,MANAGE_EXPENSE,FINANCE_EXPENSE,RESEARCH_EXPENSE,RESEARCH_EXPENSE_YOY,NETPROFIT,PARENT_NETPROFIT";
      const incCols = "REPORT_DATE,OPERATE_PROFIT,SALE_EXPENSE,MANAGE_EXPENSE,FINANCE_EXPENSE";
      const balCols = "REPORT_DATE,MONETARYFUNDS,ACCOUNTS_RECE,INVENTORY,FIXED_ASSET,TOTAL_ASSETS,TOTAL_LIABILITIES,ACCOUNTS_PAYABLE,TOTAL_EQUITY";
      const segCols = "REPORT_DATE,MAINOP_TYPE,ITEM_NAME,MAIN_BUSINESS_INCOME,MBI_RATIO,GROSS_RPOFIT_RATIO";
      const curYear = new Date().getFullYear();
      const brokerUrl = `https://reportapi.eastmoney.com/report/list?industryCode=*&pageSize=4&industry=*&rating=&ratingChange=&beginTime=${curYear - 1}-01-01&endTime=${curYear}-12-31&pageNo=1&fields=&qType=0&orgCode=&code=${encodeURIComponent(asset.ticker)}&rcode=`;
      const [mainRes, cfRes, gIncRes, balRes, segRes, annRes, rptRes] = await Promise.all([
        json(`${baseDC}reportName=RPT_F10_FINANCE_MAINFINADATA&columns=${mainCols}&filter=${filter}&pageNumber=1&pageSize=${fetchPeriods}&sortTypes=-1&sortColumns=REPORT_DATE`, 9000),
        json(`${baseDC}reportName=RPT_DMSK_FN_CASHFLOW&columns=${cfCols}&filter=${filter}&pageNumber=1&pageSize=${fetchPeriods}&sortTypes=-1&sortColumns=REPORT_DATE`, 9000),
        json(`${baseDC}reportName=RPT_F10_FINANCE_GINCOME&columns=${gIncCols}&filter=${filter}&pageNumber=1&pageSize=${fetchPeriods}&sortTypes=-1&sortColumns=REPORT_DATE`, 9000),
        json(`${baseDC}reportName=RPT_DMSK_FN_BALANCE&columns=${balCols}&filter=${filter}&pageNumber=1&pageSize=${fetchPeriods}&sortTypes=-1&sortColumns=REPORT_DATE`, 9000),
        json(`${baseDC}reportName=RPT_F10_FN_MAINOP&columns=${segCols}&filter=${filter}&pageNumber=1&pageSize=40&sortTypes=-1&sortColumns=REPORT_DATE`, 9000),
        includeAnnouncements
          ? json(`https://np-anotice-stock.eastmoney.com/api/security/ann?sr=-1&page_size=5&page_index=1&ann_type=A&stock_list=${encodeURIComponent(asset.ticker)}&f_node=0`, 6500)
          : null,
        includeAnnouncements && typeof window === "undefined" ? json(brokerUrl, 6500) : null,
      ]);
      const incRes = gIncRes?.result?.data?.length
        ? gIncRes
        : await json(`${baseDC}reportName=RPT_DMSK_FN_INCOME&columns=${incCols}&filter=${filter}&pageNumber=1&pageSize=${fetchPeriods}&sortTypes=-1&sortColumns=REPORT_DATE`, 9000);
      const mainRows = mainRes?.result?.data || [];
      if (!mainRows.length) return null;
      const cfByDate = new Map((cfRes?.result?.data || []).map(x => [String(x.REPORT_DATE || "").slice(0, 10), x]));
      const incByDate = new Map((incRes?.result?.data || []).map(x => [String(x.REPORT_DATE || "").slice(0, 10), x]));
      const balByDate = new Map((balRes?.result?.data || []).map(x => [String(x.REPORT_DATE || "").slice(0, 10), x]));
      const reports = mainRows.map(m => {
        const dt = String(m.REPORT_DATE || "").slice(0, 10);
        const cf = cfByDate.get(dt) || {};
        const inc = incByDate.get(dt) || {};
        const bal = balByDate.get(dt) || {};
        const ocf = toYi(cf.NETCASH_OPERATE);
        const capex = toYi(cf.CONSTRUCT_LONG_ASSET);
        const fcf = ocf != null && capex != null ? r2(ocf - capex) : null;
        const revRaw = Number(m.TOTALOPERATEREVE);
        const parentNpRaw = Number(m.PARENTNETPROFIT);
        const parentNetMarginPct = m.PARENTNETPROFIT != null && Number.isFinite(parentNpRaw) && Number.isFinite(revRaw) && revRaw > 0
          ? r2((parentNpRaw / revRaw) * 100)
          : null;
        const rdExpenseYi = toYi(inc.RESEARCH_EXPENSE);
        const rdRatioPct = inc.RESEARCH_EXPENSE != null && Number.isFinite(Number(inc.RESEARCH_EXPENSE)) && Number.isFinite(revRaw) && revRaw > 0
          ? r2((Number(inc.RESEARCH_EXPENSE) / revRaw) * 100)
          : null;
        const rdExpenseYoYPct = r2(inc.RESEARCH_EXPENSE_YOY);
        return {
          reportPeriod: m.REPORT_DATE_NAME || dt,
          reportDate: dt,
          ...(cf.NOTICE_DATE ? { noticeDate: String(cf.NOTICE_DATE).slice(0, 10) } : {}),
          revenueYi: toYi(m.TOTALOPERATEREVE),
          revenueYoYPct: r2(m.TOTALOPERATEREVETZ),
          ...(r2(m.DJD_TOI_YOY) != null ? { singleQuarterRevYoYPct: r2(m.DJD_TOI_YOY) } : {}),
          netProfitYi: toYi(m.PARENTNETPROFIT),
          netProfitYoYPct: r2(m.PARENTNETPROFITTZ),
          ...(r2(m.DJD_DPNP_YOY) != null ? { singleQuarterNetProfitYoYPct: r2(m.DJD_DPNP_YOY) } : {}),
          deductedNetProfitYi: toYi(m.KCFJCXSYJLR),
          deductedNetProfitYoYPct: r2(m.KCFJCXSYJLRTZ),
          grossMarginPct: r2(m.XSMLL),
          netMarginPct: r2(m.XSJLL),
          ...(parentNetMarginPct != null ? { parentNetMarginPct } : {}),
          ...(rdExpenseYi != null ? { rdExpenseYi } : {}),
          ...(rdRatioPct != null ? { rdRatioPct } : {}),
          ...(rdExpenseYoYPct != null ? { rdExpenseYoYPct } : {}),
          roePct: r2(m.ROEJQ),
          ...(r2(m.ROIC) != null ? { roicPct: r2(m.ROIC) } : {}),
          debtRatioPct: r2(m.ZCFZL),
          ...(r2(m.INTEREST_DEBT_RATIO) != null ? { interestDebtRatioPct: r2(m.INTEREST_DEBT_RATIO) } : {}),
          ...(r2(m.LD) != null ? { currentRatio: r2(m.LD) } : {}),
          ...(r2(m.SD) != null ? { quickRatio: r2(m.SD) } : {}),
          ...(r2(m.YSZKZZTS) != null ? { dsoDays: r2(m.YSZKZZTS) } : {}),
          ...(r2(m.CHZZTS) != null ? { dioDays: r2(m.CHZZTS) } : {}),
          ...(r2(m.NCO_NETPROFIT) != null ? { ocfToNetProfitPct: r2(m.NCO_NETPROFIT * 100) } : {}),
          eps: r2(m.EPSJB),
          bps: r2(m.BPS),
          ocfPerShare: r2(m.MGJYXJJE),
          ...(toYi(m.TOTAL_SHARE) != null ? { totalSharesYi: toYi(m.TOTAL_SHARE) } : {}),
          ...(ocf != null ? { operatingCashFlowYi: ocf } : {}),
          ...(capex != null ? { capexYi: capex } : {}),
          ...(fcf != null ? { freeCashFlowYi: fcf } : {}),
          ...(toYi(bal.MONETARYFUNDS) != null ? { cashYi: toYi(bal.MONETARYFUNDS) } : {}),
          ...(toYi(bal.ACCOUNTS_RECE) != null ? { accountsReceivableYi: toYi(bal.ACCOUNTS_RECE) } : {}),
          ...(toYi(bal.INVENTORY) != null ? { inventoryYi: toYi(bal.INVENTORY) } : {}),
          ...(toYi(bal.FIXED_ASSET) != null ? { fixedAssetsYi: toYi(bal.FIXED_ASSET) } : {}),
          ...(toYi(bal.TOTAL_ASSETS) != null ? { totalAssetsYi: toYi(bal.TOTAL_ASSETS) } : {}),
          ...(toYi(bal.TOTAL_LIABILITIES) != null ? { totalLiabilitiesYi: toYi(bal.TOTAL_LIABILITIES) } : {}),
          ...(toYi(bal.ACCOUNTS_PAYABLE) != null ? { accountsPayableYi: toYi(bal.ACCOUNTS_PAYABLE) } : {}),
          ...(toYi(bal.TOTAL_EQUITY) != null ? { totalEquityYi: toYi(bal.TOTAL_EQUITY) } : {}),
          ...(toYi(inc.OPERATE_PROFIT) != null ? { operatingProfitYi: toYi(inc.OPERATE_PROFIT) } : {}),
          ...(toYi(inc.SALE_EXPENSE) != null ? { saleExpenseYi: toYi(inc.SALE_EXPENSE) } : {}),
          ...(toYi(inc.MANAGE_EXPENSE) != null ? { manageExpenseYi: toYi(inc.MANAGE_EXPENSE) } : {}),
          ...(toYi(inc.FINANCE_EXPENSE) != null ? { financeExpenseYi: toYi(inc.FINANCE_EXPENSE) } : {}),
        };
      });
      const segRows = segRes?.result?.data || [];
      let revenueBreakdown;
      if (segRows.length) {
        const latestSegDate = String(segRows[0].REPORT_DATE || "").slice(0, 10);
        const latestSegs = segRows.filter(x => String(x.REPORT_DATE || "").slice(0, 10) === latestSegDate);
        const fmtSeg = x => ({
          name: String(x.ITEM_NAME || "").trim(),
          revenueYi: toYi(x.MAIN_BUSINESS_INCOME),
          sharePct: r2(Number(x.MBI_RATIO) * 100),
          ...(x.GROSS_RPOFIT_RATIO != null ? { grossMarginPct: r2(Number(x.GROSS_RPOFIT_RATIO) * 100) } : {}),
        });
        const byProduct = latestSegs.filter(x => String(x.MAINOP_TYPE) === "2").map(fmtSeg).sort((a, b) => (b.revenueYi || 0) - (a.revenueYi || 0)).slice(0, 8);
        const byRegion = latestSegs.filter(x => String(x.MAINOP_TYPE) === "3").map(fmtSeg).sort((a, b) => (b.revenueYi || 0) - (a.revenueYi || 0)).slice(0, 6);
        if (byProduct.length || byRegion.length) {
          revenueBreakdown = { reportDate: latestSegDate, ...(byProduct.length ? { byProduct } : {}), ...(byRegion.length ? { byRegion } : {}) };
        }
      }
      const industry = (cfRes?.result?.data || []).find(x => x.INDUSTRY_NAME)?.INDUSTRY_NAME || "";
      const announcements = (annRes?.data?.list || []).slice(0, 5).map(a => ({
        date: String(a.notice_date || a.display_time || "").slice(0, 10),
        title: String(a.title_ch || a.title || "").trim(),
        url: a.art_code ? `https://data.eastmoney.com/notices/detail/${asset.ticker}/${a.art_code}.html` : "",
      })).filter(a => a.title);
      const brokerReports = (rptRes?.data || []).slice(0, 4).map(r => ({
        date: String(r.publishDate || "").slice(0, 10),
        org: String(r.orgSName || r.orgName || "").trim(),
        title: String(r.title || "").trim(),
        ...(r.emRatingName ? { rating: String(r.emRatingName) } : {}),
        ...(r2(r.predictThisYearEps) != null ? { epsThisYearEst: r2(r.predictThisYearEps) } : {}),
        ...(r2(r.predictNextYearEps) != null ? { epsNextYearEst: r2(r.predictNextYearEps) } : {}),
        ...(r2(r.predictThisYearPe) != null ? { peThisYearEst: r2(r.predictThisYearPe) } : {}),
        ...(r2(r.predictNextYearPe) != null ? { peNextYearEst: r2(r.predictNextYearPe) } : {}),
      })).filter(r => r.title);
      const latestAnnualReport = reports.find(r => /年报/.test(String(r.reportPeriod || "")) || String(r.reportDate || "").endsWith("-12-31")) || null;
      const trimmedReports = reports.slice(0, nPeriods);
      if (latestAnnualReport && !trimmedReports.includes(latestAnnualReport)) trimmedReports.push(latestAnnualReport);
      out = {
        symbol: secucode, name: mainRows[0].SECURITY_NAME_ABBR || asset.name, market: "A股",
        ...(industry ? { industry } : {}),
        currency: "CNY", unit: "亿元（每股指标单位为元）",
        source: "东方财富数据中心 · 上市公司财报与分部（实时联网）",
        fetchedAt: new Date().toISOString(),
        latestReport: reports[0],
        ...(latestAnnualReport ? { latestAnnualReport } : {}),
        ...(revenueBreakdown ? { revenueBreakdown } : {}),
        reports: trimmedReports,
        ...(brokerReports.length ? { brokerReports } : {}),
        ...(announcements.length ? { latestAnnouncements: announcements } : {}),
      };
    } else if (asset.cat === "hk") {
      const filter = encodeURIComponent(`(SECUCODE="${secucode}")`);
      const cols = "SECURITY_CODE,SECURITY_NAME_ABBR,REPORT_DATE,REPORT_TYPE,CURRENCY,OPERATE_INCOME,OPERATE_INCOME_YOY,HOLDER_PROFIT,HOLDER_PROFIT_YOY,GROSS_PROFIT_RATIO,NET_PROFIT_RATIO,ROE_AVG,DEBT_ASSET_RATIO,BASIC_EPS,EPS_TTM,BPS,PER_NETCASH_OPERATE";
      const [res, cfRes, balRes, annRes] = await Promise.all([
        json(`${baseDC}reportName=RPT_HKF10_FN_MAININDICATOR&columns=${cols}&filter=${filter}&pageNumber=1&pageSize=${nPeriods}&sortTypes=-1&sortColumns=REPORT_DATE`, 9000),
        json(`${baseDC}reportName=RPT_HKF10_FN_CASHFLOW_PC&columns=REPORT_DATE,STD_ITEM_NAME,AMOUNT&filter=${filter}&pageNumber=1&pageSize=${Math.min(320, nPeriods * 40)}&sortTypes=-1&sortColumns=REPORT_DATE`, 9000),
        json(`${baseDC}reportName=RPT_HKF10_FN_BALANCE_PC&columns=REPORT_DATE,STD_ITEM_NAME,AMOUNT&filter=${filter}&pageNumber=1&pageSize=${Math.min(320, nPeriods * 45)}&sortTypes=-1&sortColumns=REPORT_DATE`, 9000),
        includeAnnouncements
          ? json(`https://np-anotice-stock.eastmoney.com/api/security/ann?sr=-1&page_size=5&page_index=1&ann_type=H&stock_list=${encodeURIComponent(asset.ticker)}&f_node=0`, 6500)
          : null,
      ]);
      const rows = res?.result?.data || [];
      if (!rows.length) return null;
      const cfByDate = groupLineItemsByDate(cfRes?.result?.data, "STD_ITEM_NAME");
      const balByDate = groupLineItemsByDate(balRes?.result?.data, "STD_ITEM_NAME");
      const deriveHkPeriod = (dt, rawType) => {
        if (rawType) return String(rawType).trim();
        const mo = dt.slice(5, 7);
        const yr = dt.slice(0, 4);
        return mo === "12" ? `${yr}年报` : mo === "09" ? `${yr}三季报` : mo === "06" ? `${yr}中报` : mo === "03" ? `${yr}一季报` : dt;
      };
      const reports = rows.map(m => {
        const dt = String(m.REPORT_DATE || "").slice(0, 10);
        const cf = cfByDate.get(dt);
        const bal = balByDate.get(dt);
        const ocf = toYi(pickLineItem(cf, ["经营业务现金净额", "经营活动产生的现金流量净额", /经营.*现金净额/]));
        const icf = toYi(pickLineItem(cf, ["投资业务现金净额", "投资活动产生的现金流量净额"]));
        const finCf = toYi(pickLineItem(cf, ["融资业务现金净额", "融资活动产生的现金流量净额"]));
        const rawCapex = pickLineItem(cf, ["购建固定资产", "添置物业、厂房及设备", "购建物业、厂房及设备", /购建固定资产|添置物业|购建物业|资本开支/]);
        const capex = rawCapex != null ? toYi(Math.abs(rawCapex)) : null;
        const fcf = ocf != null && capex != null ? r2(ocf - capex) : null;
        const cash = toYi(pickLineItem(bal, ["现金及等价物", "现金及现金等价物", "银行结余及现金"]) ?? pickLineItem(cf, ["期末现金"]));
        const ar = toYi(pickLineItem(bal, ["应收帐款", "应收账款", "贸易应收款项"]));
        const inv = toYi(pickLineItem(bal, ["存货"]));
        const assets = toYi(pickLineItem(bal, ["总资产"]));
        const liab = toYi(pickLineItem(bal, ["总负债"]));
        const eq = toYi(pickLineItem(bal, ["总权益", "净资产", "股东权益"]));
        const stDebt = pickLineItem(bal, ["短期贷款", "短期借款", "流动借款"]);
        const ltDebt = pickLineItem(bal, ["长期贷款", "长期借款", "非流动借款"]);
        const totalDebt = (stDebt != null || ltDebt != null) ? toYi((stDebt || 0) + (ltDebt || 0)) : null;
        const hkRevRaw = Number(m.OPERATE_INCOME), hkHolderRaw = Number(m.HOLDER_PROFIT);
        const hkParentNetMarginPct = m.HOLDER_PROFIT != null && Number.isFinite(hkHolderRaw) && Number.isFinite(hkRevRaw) && hkRevRaw > 0
          ? r2((hkHolderRaw / hkRevRaw) * 100)
          : null;
        return {
          reportPeriod: deriveHkPeriod(dt, m.REPORT_TYPE),
          reportDate: dt,
          ...(m.CURRENCY ? { currency: String(m.CURRENCY).trim() } : {}),
          revenueYi: toYi(m.OPERATE_INCOME),
          revenueYoYPct: r2(m.OPERATE_INCOME_YOY),
          netProfitYi: toYi(m.HOLDER_PROFIT),
          netProfitYoYPct: r2(m.HOLDER_PROFIT_YOY),
          grossMarginPct: r2(m.GROSS_PROFIT_RATIO),
          netMarginPct: r2(m.NET_PROFIT_RATIO),
          ...(hkParentNetMarginPct != null ? { parentNetMarginPct: hkParentNetMarginPct } : {}),
          roePct: r2(m.ROE_AVG),
          debtRatioPct: r2(m.DEBT_ASSET_RATIO),
          eps: r2(m.BASIC_EPS),
          epsTtm: r2(m.EPS_TTM),
          bps: r2(m.BPS),
          ocfPerShare: r2(m.PER_NETCASH_OPERATE),
          ...(ocf != null ? { operatingCashFlowYi: ocf } : {}),
          ...(capex != null ? { capexYi: capex } : {}),
          ...(fcf != null ? { freeCashFlowYi: fcf } : {}),
          ...(icf != null ? { investingCashFlowYi: icf } : {}),
          ...(finCf != null ? { financingCashFlowYi: finCf } : {}),
          ...(cash != null ? { cashYi: cash } : {}),
          ...(ar != null ? { accountsReceivableYi: ar } : {}),
          ...(inv != null ? { inventoryYi: inv } : {}),
          ...(assets != null ? { totalAssetsYi: assets } : {}),
          ...(liab != null ? { totalLiabilitiesYi: liab } : {}),
          ...(eq != null ? { totalEquityYi: eq } : {}),
          ...(totalDebt != null ? { totalDebtYi: totalDebt } : {}),
        };
      });
      const fullCfReport = reports.find(r => r.operatingCashFlowYi != null && r.capexYi != null);
      const announcements = (annRes?.data?.list || []).slice(0, 5).map(a => ({
        date: String(a.notice_date || a.display_time || "").slice(0, 10),
        title: String(a.title_ch || a.title || "").trim(),
        ...(a.art_code ? { url: `https://data.eastmoney.com/notices/detail/${asset.ticker}/${a.art_code}.html` } : {}),
      })).filter(a => a.title);
      const latestAnnualReport = reports.find(r => /年报/.test(String(r.reportPeriod || "")) || String(r.reportDate || "").endsWith("-12-31")) || null;
      out = {
        symbol: secucode, name: rows[0].SECURITY_NAME_ABBR || asset.name, market: "港股",
        currency: rows[0].CURRENCY || "财报原币（通常为人民币或港元）", unit: "亿（每股指标为元）",
        source: "东方财富数据中心 · 港股财报与现金流量表（实时联网）",
        fetchedAt: new Date().toISOString(),
        latestReport: reports[0],
        ...(latestAnnualReport ? { latestAnnualReport } : {}),
        ...(fullCfReport && fullCfReport !== reports[0] ? {
          latestFullCashflowReport: {
            reportPeriod: fullCfReport.reportPeriod, reportDate: fullCfReport.reportDate,
            operatingCashFlowYi: fullCfReport.operatingCashFlowYi, capexYi: fullCfReport.capexYi, freeCashFlowYi: fullCfReport.freeCashFlowYi,
            note: "港股季报通常仅披露经营现金流净额，完整资本开支与自由现金流以最近期中报/年报为准"
          }
        } : {}),
        reports,
        ...(announcements.length ? { latestAnnouncements: announcements } : {}),
      };
    } else if (asset.cat === "us") {
      const filter = encodeURIComponent(`(SECURITY_CODE="${asset.ticker}")`);
      const balFilter = encodeURIComponent(`(SECUCODE="${secucode}")`);
      const cols = "SECUCODE,SECURITY_CODE,SECURITY_NAME_ABBR,START_DATE,REPORT_DATE,NOTICE_DATE,DATE_TYPE,REPORT_TYPE,REPORT_DATA_TYPE,CURRENCY,CURRENCY_ABBR,OPERATE_INCOME,OPERATE_INCOME_YOY,PARENT_HOLDER_NETPROFIT,PARENT_HOLDER_NETPROFIT_YOY,GROSS_PROFIT_RATIO,NET_PROFIT_RATIO,ROE_AVG,ROA,DEBT_ASSET_RATIO,CURRENT_RATIO,SPEED_RATIO,ACCOUNTS_RECE_TDAYS,INVENTORY_TDAYS,BASIC_EPS,DILUTED_EPS";
      const [res, balRes, secCf] = await Promise.all([
        json(`${baseDC}reportName=RPT_USF10_FN_GMAININDICATOR&columns=${cols}&filter=${filter}&pageNumber=1&pageSize=${nPeriods}&sortTypes=-1&sortColumns=REPORT_DATE`, 9000),
        json(`${baseDC}reportName=RPT_USF10_FN_BALANCE&columns=REPORT_DATE,ITEM_NAME,AMOUNT&filter=${balFilter}&pageNumber=1&pageSize=${Math.min(320, nPeriods * 40)}&sortTypes=-1&sortColumns=REPORT_DATE`, 9000),
        typeof window === "undefined" ? fetchSecBundle(asset.ticker) : null,
      ]);
      const rows = res?.result?.data || [];
      if (!rows.length && !secCf?.annualReports?.length) return null;
      const balByDate = groupLineItemsByDate(balRes?.result?.data, "ITEM_NAME");
      let hasSecData = Boolean(secCf?.annualReports?.length || secCf?.secFilings?.length);
      const reports = rows.map(m => {
        const dt = String(m.REPORT_DATE || "").slice(0, 10);
        const startDt = m.START_DATE ? String(m.START_DATE).slice(0, 10) : "";
        const isAnnual = /年报|FY/i.test(String(m.DATE_TYPE || m.REPORT_TYPE || ""));
        const bal = balByDate.get(dt);
        const secOcf = secCf ? matchSecFlow(secCf.ocf, startDt, dt, isAnnual) : null;
        const secCapex = secCf ? matchSecFlow(secCf.capex, startDt, dt, isAnnual) : null;
        const secOpInc = secCf ? matchSecFlow(secCf.operatingIncome, startDt, dt, isAnnual) : null;
        const secRd = secCf ? matchSecFlow(secCf.rd, startDt, dt, isAnnual) : null;
        const secSbc = secCf ? matchSecFlow(secCf.sbc, startDt, dt, isAnnual) : null;
        const secBuybacks = secCf ? matchSecFlow(secCf.buybacks, startDt, dt, isAnnual) : null;
        const ocfBn = secOcf ? toBn(secOcf.val) : null;
        const capexBn = secCapex ? toBn(Math.abs(secCapex.val)) : null;
        const opIncBn = secOpInc ? toBn(secOpInc.val) : null;
        const rdBn = secRd ? toBn(Math.abs(secRd.val)) : null;
        const fcfBn = ocfBn != null && capexBn != null ? Number((ocfBn - capexBn).toFixed(3)) : null;
        const sbcBn = secSbc ? toBn(Math.abs(secSbc.val)) : null;
        const buybacksBn = secBuybacks ? toBn(Math.abs(secBuybacks.val)) : null;
        if (ocfBn != null || capexBn != null) hasSecData = true;
        const cashBn = toBn(pickLineItem(bal, ["现金及现金等价物", "现金及等价物"]));
        const arBn = toBn(pickLineItem(bal, ["应收账款", "应收帐款"]));
        const invBn = toBn(pickLineItem(bal, ["存货"]));
        const assetsBn = toBn(pickLineItem(bal, ["总资产"]));
        const liabBn = toBn(pickLineItem(bal, ["总负债"]));
        const eqBn = toBn(pickLineItem(bal, ["归属于母公司股东权益", "股东权益合计", "总权益"]));
        const stDebt = pickLineItem(bal, ["短期债务", "短期借款"]);
        const ltDebt = pickLineItem(bal, ["长期负债", "长期债务", "长期借款"]);
        const debtBn = (stDebt != null || ltDebt != null) ? toBn((stDebt || 0) + (ltDebt || 0)) : null;
        const reportPeriod = m.REPORT_DATA_TYPE || m.REPORT_TYPE || (m.DATE_TYPE ? `${dt.slice(0, 4)} ${m.DATE_TYPE}` : dt);
        const usRevRaw = Number(m.OPERATE_INCOME), usParentRaw = Number(m.PARENT_HOLDER_NETPROFIT);
        const usParentNetMarginPct = m.PARENT_HOLDER_NETPROFIT != null && Number.isFinite(usParentRaw) && Number.isFinite(usRevRaw) && usRevRaw > 0
          ? r2((usParentRaw / usRevRaw) * 100)
          : null;
        const usRevBn = toBn(m.OPERATE_INCOME);
        const usRdRatioPct = rdBn != null && usRevBn != null && usRevBn > 0 ? r2((rdBn / usRevBn) * 100) : null;
        return {
          reportPeriod,
          reportDate: dt,
          ...(startDt ? { startDate: startDt } : {}),
          ...(m.NOTICE_DATE ? { noticeDate: String(m.NOTICE_DATE).slice(0, 10) } : {}),
          reportType: m.DATE_TYPE || "",
          currency: m.CURRENCY_ABBR || m.CURRENCY || "USD",
          revenueBillion: usRevBn,
          revenueYoYPct: r2(m.OPERATE_INCOME_YOY),
          ...(opIncBn != null ? { operatingIncomeBillion: opIncBn } : {}),
          netProfitBillion: toBn(m.PARENT_HOLDER_NETPROFIT),
          netProfitYoYPct: r2(m.PARENT_HOLDER_NETPROFIT_YOY),
          grossMarginPct: r2(m.GROSS_PROFIT_RATIO),
          netMarginPct: r2(m.NET_PROFIT_RATIO),
          ...(usParentNetMarginPct != null ? { parentNetMarginPct: usParentNetMarginPct } : {}),
          roePct: r2(m.ROE_AVG),
          ...(r2(m.ROA) != null ? { roaPct: r2(m.ROA) } : {}),
          debtRatioPct: r2(m.DEBT_ASSET_RATIO),
          ...(r2(m.CURRENT_RATIO) != null ? { currentRatio: r2(m.CURRENT_RATIO) } : {}),
          ...(r2(m.SPEED_RATIO) != null ? { quickRatio: r2(m.SPEED_RATIO) } : {}),
          ...(r2(m.ACCOUNTS_RECE_TDAYS) != null ? { dsoDays: r2(m.ACCOUNTS_RECE_TDAYS) } : {}),
          ...(r2(m.INVENTORY_TDAYS) != null ? { dioDays: r2(m.INVENTORY_TDAYS) } : {}),
          eps: r2(m.BASIC_EPS),
          ...(r2(m.DILUTED_EPS) != null ? { dilutedEps: r2(m.DILUTED_EPS) } : {}),
          ...(ocfBn != null ? { operatingCashFlowBillion: ocfBn } : {}),
          ...(capexBn != null ? { capexBillion: capexBn } : {}),
          ...(fcfBn != null ? { freeCashFlowBillion: fcfBn } : {}),
          ...(sbcBn != null ? { sbcBillion: sbcBn } : {}),
          ...(rdBn != null ? { rdBillion: rdBn } : {}),
          ...(usRdRatioPct != null ? { rdRatioPct: usRdRatioPct } : {}),
          ...(buybacksBn != null ? { buybacksBillion: buybacksBn } : {}),
          ...(secOcf?.start && startDt && secOcf.start.slice(0, 7) !== startDt.slice(0, 7) ? { cashflowPeriod: `${secOcf.start}..${secOcf.end}` } : {}),
          ...(cashBn != null ? { cashBillion: cashBn } : {}),
          ...(arBn != null ? { accountsReceivableBillion: arBn } : {}),
          ...(invBn != null ? { inventoryBillion: invBn } : {}),
          ...(assetsBn != null ? { totalAssetsBillion: assetsBn } : {}),
          ...(liabBn != null ? { totalLiabilitiesBillion: liabBn } : {}),
          ...(eqBn != null ? { totalEquityBillion: eqBn } : {}),
          ...(debtBn != null ? { totalDebtBillion: debtBn } : {}),
        };
      });
      out = {
        symbol: rows[0]?.SECUCODE || secucode, name: rows[0]?.SECURITY_NAME_ABBR || secCf?.entityName || asset.name, market: "美股",
        ...(secCf?.cik ? { cik: secCf.cik } : {}),
        ...(secCf?.fiscalYearEnd ? { fiscalYearEnd: secCf.fiscalYearEnd } : {}),
        currency: rows[0]?.CURRENCY_ABBR || rows[0]?.CURRENCY || "USD", unit: "十亿（Billion，每股指标为单位货币）",
        source: hasSecData ? "东方财富数据中心 + SEC EDGAR XBRL (10-K/10-Q) · 美股财报（实时联网）" : "东方财富数据中心 · 美股财报（实时联网）",
        fetchedAt: new Date().toISOString(),
        latestReport: reports[0] || secCf?.annualReports?.[0] || null,
        ...(secCf?.annualReports?.length ? { annualReports: secCf.annualReports } : {}),
        ...(secCf?.secFilings?.length ? { secFilings: secCf.secFilings } : {}),
        reports,
      };
    }
    if (out) {
      finCache.set(cacheKey, { fetchedMs: Date.now(), data: out });
      if (finCache.size > 64) finCache.delete(finCache.keys().next().value);
    }
    return out;
  }

  async function getFinancials(query, periods = 6, includeAnnouncements = true) {
    if (globalThis.navigator?.onLine === false) return null;
    const localHttp = hasLocalOrigin();
    if (localHttp || isFileOrigin()) {
      const q = typeof query === "string" ? query : (query?.secucode || query?.code || query?.id || "");
      if (q) {
        const route = "/api/financials?q=" + encodeURIComponent(q) + "&periods=" + periods + (includeAnnouncements ? "" : "&ann=0");
        const endpoints = localHttp ? [""] : [localService];
        if (localHttp && location.port !== "4173") endpoints.push(localService);
        for (const origin of endpoints) {
          const data = await json(origin + route, 12000);
          if (data?.symbol && Array.isArray(data.reports)) return data;
        }
      }
    }
    return loadFinancials(query, periods, includeAnnouncements);
  }

  /* ==================== V5.0 SHARED LIVE INTEL INFRASTRUCTURE (SSRF / RATE LIMIT / LRU CACHE / CHARSETS) ==================== */
  const WEB_UA = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
  };
  const POLITE_UA = {
    "User-Agent": "FindexResearch/5.0 (https://findex.local; research@findex.local)",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
  };
  const NASDAQ_UA = {
    ...WEB_UA,
    Accept: "application/json, text/plain, */*",
    Origin: "https://www.nasdaq.com",
    Referer: "https://www.nasdaq.com/",
  };

  function createLruCache(maxEntries = 64, defaultTtlMs = 15 * 60_000) {
    const store = new Map();
    return {
      get(key) {
        const hit = store.get(key);
        if (!hit) return undefined;
        if (Date.now() > hit.expiresAt) {
          store.delete(key);
          return undefined;
        }
        store.delete(key);
        store.set(key, hit);
        return hit.value;
      },
      set(key, value, ttlMs = defaultTtlMs) {
        if (store.has(key)) store.delete(key);
        store.set(key, { value, expiresAt: Date.now() + ttlMs });
        while (store.size > maxEntries) store.delete(store.keys().next().value);
      },
      clear() { store.clear(); },
      get size() { return store.size; },
    };
  }

  const webSearchCache = createLruCache(128, 10 * 60_000);
  const newsWireCache = createLruCache(64, 60_000);
  const filingsCache = createLruCache(128, 10 * 60_000);
  const cninfoOrgCache = createLruCache(512, 24 * 3600_000);
  const filingDocCache = createLruCache(24, 30 * 60_000);
  const consensusCache = createLruCache(64, 15 * 60_000);
  const yieldCurveCache = createLruCache(32, 15 * 60_000);
  const macroCache = createLruCache(64, 15 * 60_000);
  const papersCache = createLruCache(128, 60 * 60_000);
  const docFetchCache = createLruCache(32, 15 * 60_000);

  const hostNextSlot = new Map();
  async function throttleHost(urlOrHost) {
    let host = "";
    try { host = /^https?:\/\//i.test(urlOrHost) ? new URL(urlOrHost).hostname.toLowerCase() : String(urlOrHost || "").toLowerCase(); }
    catch { return; }
    if (!host) return;
    const minInterval = /(?:^|\.)sec\.gov$/i.test(host) ? 200
      : /export\.arxiv\.org$/i.test(host) ? 450
      : 250;
    const now = Date.now();
    const prev = hostNextSlot.get(host) || 0;
    const scheduled = Math.max(now, prev + minInterval);
    hostNextSlot.set(host, scheduled);
    if (hostNextSlot.size > 256) {
      const oldest = hostNextSlot.keys().next().value;
      if (oldest && oldest !== host) hostNextSlot.delete(oldest);
    }
    const waitMs = scheduled - now;
    if (waitMs > 0) await new Promise(r => setTimeout(r, Math.min(waitMs, 2000)));
  }

  let runtimeSearchKeys = {};
  function setSearchKeys(keys = {}) {
    if (!keys || typeof keys !== "object") { runtimeSearchKeys = {}; return; }
    const clean = {};
    for (const k of ["tavily", "brave", "serper", "bocha", "jina", "s2"]) {
      const v = String(keys[k] || "").trim();
      if (v) clean[k] = v;
    }
    runtimeSearchKeys = clean;
  }
  function getSearchKeys(override = null) {
    const merged = {};
    try {
      if (globalThis.__FINDEX_SEARCH_KEYS__ && typeof globalThis.__FINDEX_SEARCH_KEYS__ === "object") {
        Object.assign(merged, globalThis.__FINDEX_SEARCH_KEYS__);
      }
      if (typeof localStorage !== "undefined") {
        const raw = localStorage.getItem("findex_search_keys");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") Object.assign(merged, parsed);
        }
      }
    } catch {}
    Object.assign(merged, runtimeSearchKeys);
    if (override && typeof override === "object") {
      for (const k of ["tavily", "brave", "serper", "bocha", "jina", "s2"]) {
        const v = String(override[k] || "").trim();
        if (v) merged[k] = v;
      }
    }
    if (typeof process !== "undefined" && process.env) {
      if (!merged.tavily && process.env.FINDEX_TAVILY_KEY) merged.tavily = process.env.FINDEX_TAVILY_KEY.trim();
      if (!merged.brave && process.env.FINDEX_BRAVE_KEY) merged.brave = process.env.FINDEX_BRAVE_KEY.trim();
      if (!merged.serper && process.env.FINDEX_SERPER_KEY) merged.serper = process.env.FINDEX_SERPER_KEY.trim();
      if (!merged.bocha && process.env.FINDEX_BOCHA_KEY) merged.bocha = process.env.FINDEX_BOCHA_KEY.trim();
      if (!merged.jina && process.env.FINDEX_JINA_KEY) merged.jina = process.env.FINDEX_JINA_KEY.trim();
      if (!merged.s2 && process.env.FINDEX_S2_API_KEY) merged.s2 = process.env.FINDEX_S2_API_KEY.trim();
    }
    return merged;
  }
  function getSearchHeaders(override = null) {
    const keys = getSearchKeys(override);
    const out = {};
    if (keys.tavily) out["x-search-tavily"] = keys.tavily;
    if (keys.brave) out["x-search-brave"] = keys.brave;
    if (keys.serper) out["x-search-serper"] = keys.serper;
    if (keys.bocha) out["x-search-bocha"] = keys.bocha;
    if (keys.jina) out["x-search-jina"] = keys.jina;
    if (keys.s2) out["x-search-s2"] = keys.s2;
    return out;
  }

  async function localApiJson(route, timeout = 15000, extraHeaders = null) {
    const localHttp = hasLocalOrigin();
    if (!localHttp && !isFileOrigin()) return null;
    const endpoints = localHttp ? [""] : [localService];
    if (localHttp && location.port !== "4173") endpoints.push(localService);
    const headers = extraHeaders && Object.keys(extraHeaders).length ? extraHeaders : undefined;
    for (const origin of endpoints) {
      try {
        const r = await fetch(origin + route, {
          ...(headers ? { headers } : {}),
          cache: "no-store",
          signal: AbortSignal.timeout(timeout),
        });
        const data = await r.json().catch(() => null);
        if (r.ok && data) return { ok: true, data };
        if (data?.error) return { ok: false, status: r.status, error: data.error };
      } catch {}
    }
    return null;
  }

  function isReservedIpv4Parts(a, b, c, d, allowFakeIpTun = false) {
    if (![a, b, c, d].every(n => Number.isInteger(n) && n >= 0 && n <= 255)) return true;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
    if (a === 192 && b === 168) return true;
    if (!allowFakeIpTun && a === 198 && (b === 18 || b === 19)) return true;
    if (a === 198 && b === 51 && c === 100) return true;
    if (a === 203 && b === 0 && c === 113) return true;
    if (a >= 224) return true;
    return false;
  }

  function parseIpv6Groups(raw) {
    let s = String(raw || "").trim().toLowerCase().replace(/^\[|\]$/g, "");
    const zoneIdx = s.indexOf("%");
    if (zoneIdx >= 0) s = s.slice(0, zoneIdx);
    if (!s || !s.includes(":")) return null;
    // Handle trailing dotted IPv4 (e.g. ::ffff:127.0.0.1 or 0:0:0:0:0:ffff:169.254.169.254)
    const lastColon = s.lastIndexOf(":");
    const tail = s.slice(lastColon + 1);
    if (tail.includes(".")) {
      const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(tail);
      if (!m) return null;
      const parts = m.slice(1).map(Number);
      if (parts.some(n => n > 255)) return null;
      const hi = ((parts[0] << 8) | parts[1]).toString(16);
      const lo = ((parts[2] << 8) | parts[3]).toString(16);
      s = s.slice(0, lastColon + 1) + hi + ":" + lo;
    }
    const halves = s.split("::");
    if (halves.length > 2) return null;
    const left = halves[0] ? halves[0].split(":").filter(Boolean) : [];
    const right = halves.length === 2 && halves[1] ? halves[1].split(":").filter(Boolean) : [];
    const missing = halves.length === 2 ? 8 - (left.length + right.length) : 0;
    if (missing < 0 || (halves.length === 1 && left.length !== 8)) return null;
    const groups = [...left, ...Array(missing).fill("0"), ...right];
    if (groups.length !== 8) return null;
    const nums = [];
    for (const g of groups) {
      if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
      nums.push(parseInt(g, 16));
    }
    return nums;
  }

  function isPrivateIpAddress(addr, opts = null) {
    const allowFakeIpTun = Boolean(opts?.allowFakeIpTun);
    const s = String(addr || "").trim().toLowerCase().replace(/^\[|\]$/g, "");
    if (!s) return true;
    // Strict IPv4 check (rejects octal/hex/integer shorthand too)
    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(s)) {
      const p = s.split(".").map(Number);
      return isReservedIpv4Parts(p[0], p[1], p[2], p[3], allowFakeIpTun);
    }
    if (/^(?:0x[0-9a-f]+|\d+)$/.test(s) || /^0\d+\./.test(s)) return true;
    const g = parseIpv6Groups(s);
    if (!g) return false;
    const isAllZero = g.every(v => v === 0);
    if (isAllZero) return true; // ::
    if (g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0 && g[6] === 0 && g[7] === 1) return true; // ::1
    if ((g[0] & 0xfe00) === 0xfc00) return true; // fc00::/7 ULA
    if ((g[0] & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
    if ((g[0] & 0xff00) === 0xff00) return true; // ff00::/8 multicast
    if (g[0] === 0x0100 && g[1] === 0 && g[2] === 0 && g[3] === 0) return true; // 100::/64 discard
    if (g[0] === 0x2001 && g[1] === 0x0db8) return true; // 2001:db8::/32 documentation
    // IPv4-mapped (::ffff:0:0/96), IPv4-compatible (::/96), or NAT64 (64:ff9b::/96)
    const isMapped = g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && (g[5] === 0xffff || g[5] === 0);
    const isNat64 = g[0] === 0x0064 && g[1] === 0xff9b && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0;
    if (isMapped || isNat64) {
      const a = (g[6] >> 8) & 0xff, b = g[6] & 0xff, c = (g[7] >> 8) & 0xff, d = g[7] & 0xff;
      return isReservedIpv4Parts(a, b, c, d, allowFakeIpTun);
    }
    return false;
  }

  function isSafePublicUrl(rawUrl) {
    try {
      const str = String(rawUrl || "").trim();
      if (!str || str.length > 4096) return false;
      const u = new URL(str);
      if (u.protocol !== "https:" && u.protocol !== "http:") return false;
      if (u.username || u.password) return false;
      if (u.port && u.port !== "80" && u.port !== "443") return false;
      const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
      if (!host) return false;
      if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".home.arpa") || host.endsWith(".lan")) return false;
      // Reject raw IPv6 literals or private/reserved IPs
      if (host.includes(":")) {
        if (isPrivateIpAddress(host)) return false;
        return true;
      }
      if (/^(?:0x[0-9a-f]+|\d+)$/i.test(host)) return false;
      if (/^[\d.]+$/.test(host)) {
        if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) return false;
        if (isPrivateIpAddress(host)) return false;
        return true;
      }
      if (!host.includes(".")) return false;
      return true;
    } catch { return false; }
  }

  function decodeBytes(bytes, contentType = "") {
    const ct = String(contentType || "").toLowerCase();
    const headLatin = new TextDecoder("latin1").decode(bytes.subarray(0, Math.min(bytes.byteLength, 2048)));
    const combined = ct + " " + headLatin;
    let enc = "utf-8";
    if (/charset\s*=\s*["']?(?:gbk|gb2312|gb18030)/i.test(combined)) enc = "gb18030";
    else if (/charset\s*=\s*["']?big5/i.test(combined)) enc = "big5";
    try { return new TextDecoder(enc).decode(bytes); }
    catch { return new TextDecoder("utf-8").decode(bytes); }
  }

  function decodeEntities(s) {
    return String(s || "")
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ")
      .replace(/&#(\d+);/g, (_, d) => { const n = Number(d); return Number.isFinite(n) && n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : ""; })
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => { const n = parseInt(h, 16); return Number.isFinite(n) && n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : ""; });
  }

  function stripTags(s) {
    return decodeEntities(String(s || "")).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  }

  function canonicalizeUrl(raw) {
    try {
      const u = new URL(String(raw || "").trim());
      u.hash = "";
      u.hostname = u.hostname.toLowerCase();
      for (const k of [...u.searchParams.keys()]) {
        if (/^(?:utm_|spm|from|ref|fbclid|gclid|_t|rsv_|wd_)/i.test(k)) u.searchParams.delete(k);
      }
      const p = u.pathname.replace(/\/+$/, "") || "/";
      u.pathname = p;
      return u.toString();
    } catch { return String(raw || "").trim(); }
  }

  function authorityTierOf(url, source = "") {
    let host = "";
    try { host = new URL(String(url || "")).hostname.toLowerCase(); } catch {}
    const hay = host + " " + String(source || "").toLowerCase();
    if (/(?:sec\.gov|cninfo\.com\.cn|sse\.com\.cn|szse\.cn|hkexnews\.hk|pbc\.gov\.cn|stats\.gov\.cn|gov\.cn|treasury\.gov|federalreserve\.gov|chinabond\.com\.cn|chinamoney\.com\.cn|nasdaq\.com|worldbank\.org|imf\.org|bis\.org|fred\.stlouisfed\.org)/i.test(hay)) {
      return { tier: "official", weight: 1.45 };
    }
    if (/(?:arxiv\.org|doi\.org|openalex\.org|crossref\.org|nber\.org|ssrn\.com|eastmoney\.com|dfcfw\.com|wikipedia\.org|wikidata\.org|reuters\.com|bloomberg\.com|ft\.com|wsj\.com|cnbc\.com)/i.test(hay)) {
      return { tier: "broker_academic", weight: 1.2 };
    }
    if (/(?:sina\.com\.cn|wallstreetcn\.com|awtmt\.com|cls\.cn|stcn\.com|yicai\.com|caixin\.com|jiemian\.com|finance\.yahoo\.com|news\.google\.com)/i.test(hay)) {
      return { tier: "wire", weight: 1.05 };
    }
    return { tier: "general", weight: 1.0 };
  }

  function tokenizeHeadline(text) {
    const s = String(text || "").toLowerCase().replace(/[^\u4e00-\u9fffa-z0-9]+/g, " ").trim();
    const out = new Set();
    for (const tok of s.split(/\s+/)) {
      if (!tok) continue;
      if (/^[\u4e00-\u9fff]+$/.test(tok)) {
        if (tok.length <= 2) out.add(tok);
        else for (let i = 0; i < tok.length - 1; i++) out.add(tok.slice(i, i + 2));
      } else if (tok.length >= 2) {
        out.add(tok);
      }
    }
    return out;
  }

  function jaccardTitleSim(a, b) {
    const sa = tokenizeHeadline(a), sb = tokenizeHeadline(b);
    if (!sa.size || !sb.size) return 0;
    let inter = 0;
    for (const x of sa) if (sb.has(x)) inter++;
    return inter / (sa.size + sb.size - inter);
  }

  function toIsoDate(raw) {
    if (raw == null || raw === "") return "";
    if (typeof raw === "number" && Number.isFinite(raw)) {
      const ms = raw > 1e12 ? raw : raw * 1000;
      const d = new Date(ms);
      return Number.isFinite(d.getTime()) ? d.toISOString() : "";
    }
    const s = String(raw).trim();
    if (/^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2})?)?$/.test(s)) {
      const normalized = s.includes("T") ? s : s.replace(" ", "T");
      const d = new Date(normalized.length === 10 ? normalized : normalized + "+08:00");
      return Number.isFinite(d.getTime()) ? d.toISOString() : s;
    }
    const d = new Date(s);
    return Number.isFinite(d.getTime()) ? d.toISOString() : s;
  }

  function parseRssItems(xmlText, limit = 10, defaultSource = "") {
    const items = [];
    const rx = /<item>([\s\S]*?)<\/item>/gi;
    let m;
    while ((m = rx.exec(String(xmlText || ""))) && items.length < limit) {
      const block = m[1];
      const tag = name => {
        const tm = new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, "i").exec(block);
        return tm ? stripTags(tm[1]) : "";
      };
      const title = tag("title");
      const rawUrl = tag("link");
      const snippet = tag("description").slice(0, 220);
      const pubDate = tag("pubDate");
      const src = tag("News:Source") || tag("source") || defaultSource;
      if (title && rawUrl && isSafePublicUrl(rawUrl)) {
        items.push({
          title,
          url: rawUrl,
          source: src || defaultSource,
          snippet,
          ...(pubDate ? { pubDate, publishedAt: toIsoDate(pubDate) } : {}),
        });
      }
    }
    return items;
  }
  const parseBingRss = (xmlText, limit = 6) => parseRssItems(xmlText, limit, "Bing");

  /* ==================== CAT 1: FEDERATED WEB SEARCH (ZERO-KEY + PROGRESSIVE BYOK) ==================== */
  async function fetchEastmoneyArticleSearch(query, count = 6) {
    const param = JSON.stringify({
      uid: "",
      keyword: query,
      type: ["cmsArticleWebOld"],
      client: "web",
      clientType: "web",
      clientVersion: "curr",
      param: { cmsArticleWebOld: { searchScope: "default", sort: "default", pageIndex: 1, pageSize: count, preTag: "", postTag: "" } },
    });
    const url = `https://search-api-web.eastmoney.com/search/jsonp?cb=jQuery&param=${encodeURIComponent(param)}`;
    await throttleHost("search-api-web.eastmoney.com");
    const r = await fetch(url, { headers: { ...WEB_UA, Referer: "https://so.eastmoney.com/" }, cache: "no-store", signal: AbortSignal.timeout(7500) });
    if (!r.ok) return [];
    const txt = await r.text();
    const start = txt.indexOf("("), end = txt.lastIndexOf(")");
    if (start < 0 || end <= start) return [];
    const obj = JSON.parse(txt.slice(start + 1, end));
    const list = obj?.result?.cmsArticleWebOld || [];
    return list.slice(0, count).map(a => ({
      title: stripTags(a.title || ""),
      url: String(a.url || "").trim(),
      source: String(a.mediaName || "东方财富资讯").trim(),
      publishedAt: toIsoDate(a.date || ""),
      pubDate: String(a.date || ""),
      snippet: stripTags(a.content || "").slice(0, 220),
    })).filter(x => x.title && isSafePublicUrl(x.url));
  }

  async function fetchWikipediaSearch(query, lang = "en", limit = 4) {
    const host = lang === "zh" ? "zh.wikipedia.org" : "en.wikipedia.org";
    const url = `https://${host}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&srlimit=${limit}`;
    await throttleHost(host);
    const r = await fetch(url, { headers: POLITE_UA, cache: "no-store", signal: AbortSignal.timeout(7500) });
    if (!r.ok) return [];
    const d = await r.json();
    return (d?.query?.search || []).slice(0, limit).map(x => ({
      title: String(x.title || "").trim(),
      url: `https://${host}/wiki/${encodeURIComponent(String(x.title || "").replace(/ /g, "_"))}`,
      source: lang === "zh" ? "维基百科 (ZH)" : "Wikipedia (EN)",
      publishedAt: x.timestamp || "",
      pubDate: x.timestamp || "",
      snippet: stripTags(x.snippet || "").slice(0, 220),
    })).filter(x => x.title && isSafePublicUrl(x.url));
  }

  async function fetchWikidataSearch(query, lang = "en", limit = 3) {
    const url = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(query)}&language=${lang}&format=json&limit=${limit}`;
    await throttleHost("www.wikidata.org");
    const r = await fetch(url, { headers: POLITE_UA, cache: "no-store", signal: AbortSignal.timeout(7000) });
    if (!r.ok) return [];
    const d = await r.json();
    return (d?.search || []).slice(0, limit).map(x => ({
      title: `${x.label || x.id}${x.description ? " — " + x.description : ""}`,
      url: String(x.concepturi || `https://www.wikidata.org/wiki/${x.id}`).replace(/^http:/, "https:"),
      source: "Wikidata",
      snippet: String(x.description || "").slice(0, 220),
    })).filter(x => x.title && isSafePublicUrl(x.url));
  }

  async function fetchByokWebProviders(query, count, site, keys) {
    const tasks = [];
    const fullQ = site && !/\bsite:/i.test(query) ? `site:${site} ${query}` : query;
    if (keys.tavily) {
      tasks.push((async () => {
        const body = { api_key: keys.tavily, query, max_results: count, search_depth: "basic", ...(site ? { include_domains: [site] } : {}) };
        const r = await fetch("https://api.tavily.com/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(9000) });
        if (!r.ok) return { provider: "Tavily", items: [] };
        const d = await r.json();
        return {
          provider: "Tavily",
          items: (d?.results || []).slice(0, count).map(x => ({
            title: String(x.title || "").trim(), url: String(x.url || ""), source: "Tavily",
            publishedAt: x.published_date || "", pubDate: x.published_date || "",
            snippet: String(x.content || "").replace(/\s+/g, " ").trim().slice(0, 220),
          })).filter(x => x.title && isSafePublicUrl(x.url)),
        };
      })());
    }
    if (keys.brave) {
      tasks.push((async () => {
        const r = await fetch(`https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(fullQ)}&count=${count}`, {
          headers: { "X-Subscription-Token": keys.brave, Accept: "application/json" }, signal: AbortSignal.timeout(9000),
        });
        if (!r.ok) return { provider: "Brave", items: [] };
        const d = await r.json();
        return {
          provider: "Brave",
          items: (d?.web?.results || []).slice(0, count).map(x => ({
            title: String(x.title || "").trim(), url: String(x.url || ""), source: "Brave",
            publishedAt: x.age || "", pubDate: x.age || "",
            snippet: stripTags(x.description || "").slice(0, 220),
          })).filter(x => x.title && isSafePublicUrl(x.url)),
        };
      })());
    }
    if (keys.serper) {
      tasks.push((async () => {
        const r = await fetch("https://google.serper.dev/search", {
          method: "POST", headers: { "X-API-KEY": keys.serper, "Content-Type": "application/json" },
          body: JSON.stringify({ q: fullQ, num: count }), signal: AbortSignal.timeout(9000),
        });
        if (!r.ok) return { provider: "Serper", items: [] };
        const d = await r.json();
        return {
          provider: "Serper",
          items: (d?.organic || []).slice(0, count).map(x => ({
            title: String(x.title || "").trim(), url: String(x.link || ""), source: "Serper",
            publishedAt: x.date || "", pubDate: x.date || "",
            snippet: String(x.snippet || "").slice(0, 220),
          })).filter(x => x.title && isSafePublicUrl(x.url)),
        };
      })());
    }
    if (keys.bocha) {
      tasks.push((async () => {
        const r = await fetch("https://api.bochaai.com/v1/web-search", {
          method: "POST", headers: { Authorization: "Bearer " + keys.bocha, "Content-Type": "application/json" },
          body: JSON.stringify({ query: fullQ, count, summary: false }), signal: AbortSignal.timeout(9000),
        });
        if (!r.ok) return { provider: "Bocha", items: [] };
        const d = await r.json();
        const rows = d?.data?.webPages?.value || d?.webPages?.value || [];
        return {
          provider: "Bocha",
          items: rows.slice(0, count).map(x => ({
            title: String(x.name || x.title || "").trim(), url: String(x.url || ""), source: x.siteName || "Bocha",
            publishedAt: x.datePublished || "", pubDate: x.datePublished || "",
            snippet: String(x.snippet || x.summary || "").slice(0, 220),
          })).filter(x => x.title && isSafePublicUrl(x.url)),
        };
      })());
    }
    if (keys.jina && !tasks.length) {
      tasks.push((async () => {
        const r = await fetch(`https://s.jina.ai/${encodeURIComponent(fullQ)}`, {
          headers: { Authorization: "Bearer " + keys.jina, Accept: "application/json" }, signal: AbortSignal.timeout(10000),
        });
        if (!r.ok) return { provider: "Jina", items: [] };
        const d = await r.json();
        return {
          provider: "Jina",
          items: (d?.data || []).slice(0, count).map(x => ({
            title: String(x.title || "").trim(), url: String(x.url || ""), source: "Jina",
            snippet: String(x.description || x.content || "").replace(/\s+/g, " ").trim().slice(0, 220),
          })).filter(x => x.title && isSafePublicUrl(x.url)),
        };
      })());
    }
    if (!tasks.length) return [];
    const settled = await Promise.allSettled(tasks);
    return settled.filter(s => s.status === "fulfilled" && s.value?.items?.length).map(s => s.value);
  }

  async function loadWebSearch(queryOrOpts, countArg = 6, siteArg = "", optsArg = {}) {
    const isObj = queryOrOpts && typeof queryOrOpts === "object";
    const rawQ = String(isObj ? (queryOrOpts.query ?? queryOrOpts.q ?? "") : (queryOrOpts ?? "")).trim();
    if (!rawQ) throw Error("web_search 需要非空 query。");
    const opts = isObj ? queryOrOpts : (optsArg || {});
    const n = Math.max(1, Math.min(12, Math.trunc(Number(isObj ? (queryOrOpts.count ?? queryOrOpts.limit ?? 6) : countArg) || 6)));
    const rawSite = String(isObj ? (queryOrOpts.site ?? "") : (siteArg ?? "")).trim();
    const cleanSite = rawSite.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
    const scope = String(opts.scope || "web").toLowerCase();
    const fullQ = cleanSite && !/\bsite:/i.test(rawQ) ? `site:${cleanSite} ${rawQ}` : rawQ;
    const keys = getSearchKeys(opts.keys || opts.byokKeys);
    const hasByok = Boolean(keys.tavily || keys.brave || keys.serper || keys.bocha || keys.jina);
    const cacheKey = `${scope}|${cleanSite}|${n}|${hasByok ? "byok" : "free"}|${fullQ.toLowerCase()}`;
    if (!opts.fresh) {
      const cached = webSearchCache.get(cacheKey);
      if (cached) return { ...cached, cacheHit: true };
    }

    const isCjk = /[\u4e00-\u9fff]/.test(rawQ);
    const wantsNews = scope === "news" || /(?:最新|今日|昨日|快讯|财报|业绩|公告|涨跌|降息|加息|202\d|latest|earnings|guidance|news|today)/i.test(rawQ);
    const providerBuckets = [];

    // 1. Progressive BYOK providers if user supplied keys
    if (hasByok) {
      const byok = await fetchByokWebProviders(rawQ, n, cleanSite, keys);
      for (const b of byok) providerBuckets.push({ ...b, boost: 1.35 });
    }

    // 2. Zero-key federated parallel fan-out (NO DuckDuckGo)
    if (!providerBuckets.length || scope !== "byok") {
      const freeTasks = [];
      if (scope !== "wiki") {
        const bingUrls = isCjk
          ? [["cn.bing.com", "https://cn.bing.com/search?format=rss&q="], ["www.bing.com", "https://www.bing.com/search?format=rss&q="]]
          : [["www.bing.com", "https://www.bing.com/search?format=rss&q="], ["cn.bing.com", "https://cn.bing.com/search?format=rss&q="]];
        freeTasks.push((async () => {
          for (const [host, base] of bingUrls) {
            try {
              await throttleHost(host);
              const r = await fetch(base + encodeURIComponent(fullQ), { headers: WEB_UA, cache: "no-store", signal: AbortSignal.timeout(8500) });
              if (!r.ok) continue;
              const parsed = parseRssItems(await r.text(), Math.max(n, 8), host);
              if (parsed.length) return { provider: host, items: parsed, boost: 1.0 };
            } catch {}
          }
          return { provider: "bing", items: [] };
        })());
      }
      if (!cleanSite && isCjk && scope !== "wiki") {
        freeTasks.push(fetchEastmoneyArticleSearch(rawQ, Math.min(6, n)).then(items => ({ provider: "eastmoney.com", items, boost: 1.15 })).catch(() => ({ provider: "eastmoney.com", items: [] })));
      }
      if (!cleanSite && (scope === "wiki" || (scope === "web" && rawQ.length <= 60))) {
        freeTasks.push(fetchWikipediaSearch(rawQ, isCjk ? "zh" : "en", scope === "wiki" ? n : 3).then(items => ({ provider: isCjk ? "zh.wikipedia.org" : "en.wikipedia.org", items, boost: scope === "wiki" ? 1.3 : 0.85 })).catch(() => ({ provider: "wikipedia", items: [] })));
        if (!isCjk && (scope === "wiki" || rawQ.split(/\s+/).length <= 4)) {
          freeTasks.push(fetchWikidataSearch(rawQ, "en", 2).then(items => ({ provider: "wikidata.org", items, boost: 0.8 })).catch(() => ({ provider: "wikidata.org", items: [] })));
        }
      }
      if (!cleanSite && wantsNews) {
        const gUrl = isCjk
          ? `https://news.google.com/rss/search?q=${encodeURIComponent(rawQ + " when:14d")}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans`
          : `https://news.google.com/rss/search?q=${encodeURIComponent(rawQ + " when:14d")}&hl=en-US&gl=US&ceid=US:en`;
        freeTasks.push((async () => {
          await throttleHost("news.google.com");
          const r = await fetch(gUrl, { headers: WEB_UA, cache: "no-store", signal: AbortSignal.timeout(8000) });
          if (!r.ok) return { provider: "news.google.com", items: [] };
          return { provider: "news.google.com", items: parseRssItems(await r.text(), Math.min(6, n), "Google News"), boost: 1.05 };
        })().catch(() => ({ provider: "news.google.com", items: [] })));
      }
      const settled = await Promise.allSettled(freeTasks);
      for (const s of settled) {
        if (s.status === "fulfilled" && s.value?.items?.length) providerBuckets.push(s.value);
      }
    }

    // Reciprocal Rank Fusion + canonical URL deduplication + authority tier ranking
    const merged = new Map();
    const providersUsed = [];
    for (const bucket of providerBuckets) {
      if (!providersUsed.includes(bucket.provider)) providersUsed.push(bucket.provider);
      const boost = bucket.boost || 1.0;
      bucket.items.forEach((item, idx) => {
        const canon = canonicalizeUrl(item.url);
        const auth = authorityTierOf(item.url, item.source);
        const rrf = (1 / (60 + idx + 1)) * boost * auth.weight;
        const existing = merged.get(canon);
        if (existing) {
          existing._score += rrf;
          if (!existing.publishedAt && item.publishedAt) { existing.publishedAt = item.publishedAt; existing.pubDate = item.pubDate || item.publishedAt; }
          if ((item.snippet || "").length > (existing.snippet || "").length) existing.snippet = item.snippet;
        } else {
          merged.set(canon, {
            title: item.title,
            url: item.url,
            source: item.source || bucket.provider,
            authorityTier: auth.tier,
            ...(item.publishedAt ? { publishedAt: item.publishedAt, pubDate: item.pubDate || item.publishedAt } : {}),
            snippet: String(item.snippet || "").slice(0, 220),
            _score: rrf,
          });
        }
      });
    }
    const items = [...merged.values()]
      .sort((a, b) => b._score - a._score)
      .slice(0, n)
      .map(({ _score, ...rest }) => rest);

    const out = {
      query: fullQ,
      source: providersUsed.length ? `联邦公开检索 (${providersUsed.join(", ")})` : "联邦公开检索",
      providersUsed,
      fetchedAt: new Date().toISOString(),
      cacheHit: false,
      count: items.length,
      items,
    };
    if (items.length) webSearchCache.set(cacheKey, out);
    return out;
  }

  async function webSearch(queryOrOpts, count = 6, site = "", opts = {}) {
    if (globalThis.navigator?.onLine === false) return { query: typeof queryOrOpts === "string" ? queryOrOpts : (queryOrOpts?.query || ""), items: [], count: 0, error: "当前处于离线状态" };
    const isObj = queryOrOpts && typeof queryOrOpts === "object";
    const q = String(isObj ? (queryOrOpts.query ?? queryOrOpts.q ?? "") : (queryOrOpts ?? ""));
    const cnt = isObj ? (queryOrOpts.count ?? queryOrOpts.limit ?? 6) : count;
    const st = isObj ? (queryOrOpts.site ?? "") : site;
    const sc = isObj ? (queryOrOpts.scope ?? "") : (opts?.scope ?? "");
    const keys = isObj ? (queryOrOpts.keys || queryOrOpts.byokKeys) : (opts?.keys || opts?.byokKeys);
    const route = `/api/web/search?q=${encodeURIComponent(q)}&count=${cnt}${st ? `&site=${encodeURIComponent(st)}` : ""}${sc ? `&scope=${encodeURIComponent(sc)}` : ""}`;
    const local = await localApiJson(route, 15000, getSearchHeaders(keys));
    if (local?.ok && Array.isArray(local.data?.items)) return local.data;
    return loadWebSearch(queryOrOpts, count, site, opts);
  }

  /* ==================== CAT 2: 7x24 FINANCIAL NEWS WIRES & EVENT SEARCH ==================== */
  async function loadNewsWire(queryOrOpts = {}, countArg = 10, optsArg = {}) {
    const isObj = queryOrOpts && typeof queryOrOpts === "object";
    const rawQ = String(isObj ? (queryOrOpts.query ?? queryOrOpts.q ?? queryOrOpts.symbol ?? "") : (queryOrOpts ?? "")).trim();
    const opts = isObj ? queryOrOpts : (optsArg || {});
    const n = Math.max(1, Math.min(18, Math.trunc(Number(isObj ? (queryOrOpts.count ?? queryOrOpts.limit ?? 10) : countArg) || 10)));
    const market = String(opts.market || (rawQ ? (/[\u4e00-\u9fff]|\d{6}/.test(rawQ) ? "cn" : "all") : "cn")).toLowerCase();
    const mode = rawQ ? "search" : "live";
    const cacheKey = `${mode}|${market}|${n}|${rawQ.toLowerCase()}`;
    if (!opts.fresh) {
      const cached = newsWireCache.get(cacheKey);
      if (cached) return { ...cached, cacheHit: true };
    }

    const tasks = [];
    if (mode === "live") {
      // Sina 7x24
      tasks.push((async () => {
        await throttleHost("zhibo.sina.com.cn");
        const r = await fetch(`https://zhibo.sina.com.cn/api/zhibo/feed?page=1&page_size=${n}&zhibo_id=152&tag_id=0&type=0`, {
          headers: { ...WEB_UA, Referer: "https://finance.sina.com.cn/7x24/" }, cache: "no-store", signal: AbortSignal.timeout(7000),
        });
        if (!r.ok) return { provider: "新浪财经7×24", items: [] };
        const d = await r.json();
        const list = d?.result?.data?.feed?.list || [];
        return {
          provider: "新浪财经7×24",
          items: list.map(x => {
            const text = stripTags(x.rich_text || "");
            const titleM = /^【([^】]{4,80})】/.exec(text);
            return {
              title: titleM ? titleM[1] : text.slice(0, 72),
              summary: text.slice(0, 220),
              url: isSafePublicUrl(x.docurl) ? x.docurl : `https://finance.sina.com.cn/7x24/#${x.id || ""}`,
              source: "新浪财经7×24",
              channel: "live",
              publishedAt: toIsoDate(x.create_time || ""),
              tags: (x.tag || []).map(t => t.name).filter(Boolean).slice(0, 3),
            };
          }).filter(x => x.title),
        };
      })());
      // EastMoney 7x24
      const emCol = market === "cn" ? "102" : "102";
      tasks.push((async () => {
        await throttleHost("np-listapi.eastmoney.com");
        const r = await fetch(`https://np-listapi.eastmoney.com/comm/web/getFastNewsList?client=web&biz=web_724&fastColumn=${emCol}&sortEnd=&pageSize=${n}&req_trace=1`, {
          headers: { ...WEB_UA, Referer: "https://kuaixun.eastmoney.com/" }, cache: "no-store", signal: AbortSignal.timeout(7000),
        });
        if (!r.ok) return { provider: "东方财富7×24", items: [] };
        const d = await r.json();
        const list = d?.data?.fastNewsList || [];
        return {
          provider: "东方财富7×24",
          items: list.map(x => ({
            title: stripTags(x.title || x.summary || "").slice(0, 90),
            summary: stripTags(x.summary || x.title || "").slice(0, 220),
            url: isSafePublicUrl(x.url) ? x.url : (x.code ? `https://finance.eastmoney.com/a/${x.code}.html` : "https://kuaixun.eastmoney.com/"),
            source: "东方财富7×24",
            channel: "live",
            publishedAt: toIsoDate(x.showTime || ""),
          })).filter(x => x.title),
        };
      })());
      // WallstreetCN 7x24
      const wscnChan = market === "us" ? "us-stock-channel" : market === "macro" ? "macro-channel" : "global-channel";
      tasks.push((async () => {
        await throttleHost("api-one-wscn.awtmt.com");
        const r = await fetch(`https://api-one-wscn.awtmt.com/apiv1/content/lives?channel=${wscnChan}&client=pc&limit=${n}`, {
          headers: WEB_UA, cache: "no-store", signal: AbortSignal.timeout(7500),
        });
        if (!r.ok) return { provider: "华尔街见闻7×24", items: [] };
        const d = await r.json();
        const list = d?.data?.items || [];
        return {
          provider: "华尔街见闻7×24",
          items: list.map(x => {
            const text = stripTags(x.content_text || x.content || "");
            return {
              title: stripTags(x.title || "") || text.slice(0, 80),
              summary: text.slice(0, 220),
              url: isSafePublicUrl(x.uri) ? x.uri : `https://wallstreetcn.com/live/global`,
              source: "华尔街见闻7×24",
              channel: "live",
              publishedAt: toIsoDate(x.display_time || 0),
            };
          }).filter(x => x.title),
        };
      })());
    } else {
      // Search mode
      const wantCn = market === "cn" || market === "all" || /[\u4e00-\u9fff]/.test(rawQ);
      const wantGlobal = market === "us" || market === "global" || market === "all" || !/[\u4e00-\u9fff]/.test(rawQ);
      if (wantCn) {
        tasks.push(fetchEastmoneyArticleSearch(rawQ, Math.min(8, n)).then(items => ({
          provider: "东方财富资讯",
          items: items.map(x => ({ title: x.title, summary: x.snippet, url: x.url, source: x.source || "东方财富资讯", channel: "search", publishedAt: x.publishedAt })),
        })).catch(() => ({ provider: "东方财富资讯", items: [] })));

        tasks.push((async () => {
          await throttleHost("api-one-wscn.awtmt.com");
          const r = await fetch(`https://api-one-wscn.awtmt.com/apiv1/search/article?query=${encodeURIComponent(rawQ)}&cursor=&limit=${Math.min(6, n)}`, {
            headers: WEB_UA, cache: "no-store", signal: AbortSignal.timeout(8000),
          });
          if (!r.ok) return { provider: "华尔街见闻", items: [] };
          const d = await r.json();
          return {
            provider: "华尔街见闻",
            items: (d?.data?.items || []).map(x => ({
              title: stripTags(x.title || ""),
              summary: stripTags(x.content_short || "").slice(0, 220),
              url: isSafePublicUrl(x.uri) ? x.uri : (x.id ? `https://wallstreetcn.com/articles/${x.id}` : ""),
              source: "华尔街见闻",
              channel: "search",
              publishedAt: toIsoDate(x.display_time || 0),
            })).filter(x => x.title && isSafePublicUrl(x.url)),
          };
        })());

        tasks.push((async () => {
          await throttleHost("news.google.com");
          const r = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(rawQ + " when:7d")}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans`, {
            headers: WEB_UA, cache: "no-store", signal: AbortSignal.timeout(8500),
          });
          if (!r.ok) return { provider: "Google News ZH", items: [] };
          return {
            provider: "Google News ZH",
            items: parseRssItems(await r.text(), Math.min(8, n), "Google News ZH").map(x => ({
              title: x.title, summary: x.snippet, url: x.url, source: x.source || "Google News ZH", channel: "search", publishedAt: x.publishedAt || "",
            })),
          };
        })());
      }
      if (wantGlobal) {
        tasks.push((async () => {
          await throttleHost("query1.finance.yahoo.com");
          const r = await fetch(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(rawQ)}&quotesCount=2&newsCount=${Math.min(8, n)}`, {
            headers: WEB_UA, cache: "no-store", signal: AbortSignal.timeout(8500),
          });
          if (!r.ok) return { provider: "Yahoo Finance News", items: [] };
          const d = await r.json();
          return {
            provider: "Yahoo Finance News",
            items: (d?.news || []).map(x => ({
              title: String(x.title || "").trim(),
              summary: Array.isArray(x.relatedTickers) && x.relatedTickers.length ? `Tickers: ${x.relatedTickers.join(", ")}` : "",
              url: String(x.link || ""),
              source: String(x.publisher || "Yahoo Finance"),
              channel: "search",
              publishedAt: toIsoDate(x.providerPublishTime || 0),
            })).filter(x => x.title && isSafePublicUrl(x.url)),
          };
        })());

        tasks.push((async () => {
          await throttleHost("www.bing.com");
          const r = await fetch(`https://www.bing.com/news/search?q=${encodeURIComponent(rawQ)}&format=rss`, {
            headers: WEB_UA, cache: "no-store", signal: AbortSignal.timeout(8000),
          });
          if (!r.ok) return { provider: "Bing News EN", items: [] };
          return {
            provider: "Bing News EN",
            items: parseRssItems(await r.text(), Math.min(8, n), "Bing News").map(x => ({
              title: x.title, summary: x.snippet, url: x.url, source: x.source || "Bing News", channel: "search", publishedAt: x.publishedAt || "",
            })),
          };
        })());

        tasks.push((async () => {
          await throttleHost("news.google.com");
          const r = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(rawQ + " when:7d")}&hl=en-US&gl=US&ceid=US:en`, {
            headers: WEB_UA, cache: "no-store", signal: AbortSignal.timeout(8500),
          });
          if (!r.ok) return { provider: "Google News EN", items: [] };
          return {
            provider: "Google News EN",
            items: parseRssItems(await r.text(), Math.min(8, n), "Google News EN").map(x => ({
              title: x.title, summary: x.snippet, url: x.url, source: x.source || "Google News EN", channel: "search", publishedAt: x.publishedAt || "",
            })),
          };
        })());
      }
    }

    const settled = await Promise.allSettled(tasks);
    const providersUsed = [];
    const rawItems = [];
    for (const s of settled) {
      if (s.status === "fulfilled" && s.value?.items?.length) {
        providersUsed.push(s.value.provider);
        for (const it of s.value.items) {
          const ts = Date.parse(it.publishedAt || "") || 0;
          const auth = authorityTierOf(it.url, it.source);
          rawItems.push({ ...it, authorityTier: auth.tier, _ts: ts });
        }
      }
    }
    rawItems.sort((a, b) => b._ts - a._ts);

    // Canonical URL + Jaccard headline deduplication (>= 0.65)
    const seenUrls = new Set();
    const deduped = [];
    for (const item of rawItems) {
      const canon = canonicalizeUrl(item.url);
      if (seenUrls.has(canon)) continue;
      if (deduped.some(kept => jaccardTitleSim(kept.title, item.title) >= 0.65)) continue;
      seenUrls.add(canon);
      const { _ts, ...clean } = item;
      deduped.push(clean);
      if (deduped.length >= n) break;
    }

    const out = {
      mode,
      market,
      ...(rawQ ? { query: rawQ } : {}),
      providersUsed,
      fetchedAt: new Date().toISOString(),
      cacheHit: false,
      count: deduped.length,
      items: deduped,
    };
    if (deduped.length) newsWireCache.set(cacheKey, out, mode === "live" ? 60_000 : 3 * 60_000);
    return out;
  }

  async function newsWire(queryOrOpts = {}, count = 10, opts = {}) {
    if (globalThis.navigator?.onLine === false) return { items: [], count: 0, error: "当前处于离线状态" };
    const isObj = queryOrOpts && typeof queryOrOpts === "object";
    const q = String(isObj ? (queryOrOpts.query ?? queryOrOpts.q ?? queryOrOpts.symbol ?? "") : (queryOrOpts ?? ""));
    const cnt = isObj ? (queryOrOpts.count ?? queryOrOpts.limit ?? 10) : count;
    const mkt = isObj ? (queryOrOpts.market ?? "") : (opts?.market ?? "");
    const route = `/api/news-wire?q=${encodeURIComponent(q)}&count=${cnt}${mkt ? `&market=${encodeURIComponent(mkt)}` : ""}`;
    const local = await localApiJson(route, 15000);
    if (local?.ok && Array.isArray(local.data?.items)) return local.data;
    return loadNewsWire(queryOrOpts, count, opts);
  }

  /* ==================== CAT 7 HELPERS (HTML TABLE EXTRACTOR, OUTLINE & CLEAN MARKDOWN) ==================== */
  function extractHtmlTables(html, maxTables = 12) {
    const tables = [];
    const src = String(html || "")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(ix:hidden|ix:header|script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi, " ");
    const rx = /<table\b[^>]*>([\s\S]*?)<\/table>/gi;
    let m;
    while ((m = rx.exec(src)) && tables.length < maxTables) {
      const inner = m[1];
      if (/<table\b/i.test(inner)) continue; // skip outer layout wrapper tables
      const capM = /<caption[^>]*>([\s\S]*?)<\/caption>/i.exec(inner);
      let title = capM ? stripTags(capM[1]).slice(0, 100) : "";
      if (!title) {
        const before = src.slice(Math.max(0, m.index - 500), m.index);
        const hMatches = [...before.matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi)];
        if (hMatches.length) title = stripTags(hMatches.at(-1)[1]).slice(0, 100);
      }
      const rowMatches = [...inner.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
      if (rowMatches.length < 2) continue;
      const matrix = [];
      let totalCellChars = 0, totalCells = 0;
      for (const rm of rowMatches) {
        if (matrix.length >= 120) break;
        const cells = [];
        const cellRx = /<(th|td)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
        let cm;
        while ((cm = cellRx.exec(rm[1]))) {
          const attrs = cm[2] || "";
          const spanM = /\bcolspan\s*=\s*["']?(\d+)/i.exec(attrs);
          const span = Math.max(1, Math.min(8, Number(spanM?.[1]) || 1));
          const txt = stripTags(cm[3]).replace(/\|/g, "\\|").slice(0, 300);
          totalCellChars += txt.length;
          totalCells++;
          cells.push(txt);
          for (let k = 1; k < span; k++) cells.push("");
        }
        if (cells.some(c => c.length > 0)) matrix.push(cells);
      }
      if (matrix.length < 2) continue;
      const maxCols = Math.max(...matrix.map(r => r.length));
      if (maxCols < 2 || maxCols > 30) continue;
      if (totalCells > 0 && (totalCellChars / totalCells) > 220) continue; // skip prose layout tables
      const normalized = matrix.map(r => {
        const out = r.slice(0, maxCols);
        while (out.length < maxCols) out.push("");
        return out;
      });
      const headers = normalized[0].map((h, i) => h || `Col${i + 1}`);
      const rows = normalized.slice(1, 81);
      if (!rows.length) continue;
      const mdLines = [
        "| " + headers.join(" | ") + " |",
        "| " + headers.map(() => "---").join(" | ") + " |",
        ...rows.slice(0, 25).map(r => "| " + r.join(" | ") + " |"),
      ];
      let markdown = mdLines.join("\n");
      if (markdown.length > 1800) markdown = markdown.slice(0, 1790) + "\n...";
      tables.push({
        index: tables.length,
        title: title || `Table ${tables.length + 1}`,
        headers,
        rows,
        rowsCount: normalized.length - 1,
        colsCount: maxCols,
        markdown,
      });
    }
    return tables;
  }

  function parseHtmlDocument(html) {
    const raw = String(html || "");
    const titleM = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(raw);
    const title = titleM ? stripTags(titleM[1]) : "";
    const stripped = raw
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(ix:hidden|ix:header|script|style|noscript|svg|iframe|nav|header|footer|aside)[^>]*>[\s\S]*?<\/\1>/gi, "\n");
    const bodyM = /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(stripped);
    const bodyHtml = bodyM ? bodyM[1] : stripped;
    // Focus on <main> or <article> when it holds >= 40% of body text
    let focusHtml = bodyHtml;
    const focusM = /<(main|article)\b[^>]*>([\s\S]*?)<\/\1>/i.exec(bodyHtml);
    if (focusM) {
      const bodyLen = stripTags(bodyHtml).length;
      const focusLen = stripTags(focusM[2]).length;
      if (focusLen >= 400 && focusLen >= bodyLen * 0.4) focusHtml = focusM[2];
    }
    const extractedTables = extractHtmlTables(focusHtml, 12);
    // Convert headings H1-H4 to markdown markers, preserve paragraphs & list items
    const withHeadings = focusHtml
      .replace(/<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, lvl, inner) => {
        const hText = stripTags(inner);
        return hText ? `\n${"#".repeat(Number(lvl))} ${hText}\n` : "\n";
      })
      .replace(/<\/(?:p|div|li|tr|h[5-6]|section|article|blockquote|dt|dd)\s*>/gi, "\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(?:td|th)\s*>/gi, " | ")
      .replace(/<[^>]+>/g, " ");
    const lines = decodeEntities(withHeadings)
      .split(/\r?\n/)
      .map(l => l.replace(/[ \t]+/g, " ").replace(/^\s*\|\s*$/, "").trim())
      .filter(Boolean);
    const outline = [];
    let charPos = 0;
    const outLines = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const hm = /^(#{1,4})\s+(.+)$/.exec(line);
      if (hm && outline.length < 80) {
        outline.push({ index: outline.length, level: hm[1].length, heading: hm[2].slice(0, 120), charOffset: charPos, line: outLines.length + 1 });
      }
      outLines.push(line);
      charPos += line.length + 1;
    }
    const text = outLines.join("\n");
    const dateM = /(?:20\d{2}[-年/.](?:1[0-2]|0?[1-9])[-月/.](?:3[01]|[12]\d|0?[1-9])日?)/.exec(text.slice(0, 1500));
    return { title, publishedDate: dateM ? dateM[0] : "", outline, extractedTables, text };
  }

  function htmlToReadableText(html) {
    const parsed = parseHtmlDocument(html);
    return { title: parsed.title, publishedDate: parsed.publishedDate, text: parsed.text };
  }

  /* ==================== CAT 3: OFFICIAL EXCHANGE FILINGS (CNINFO + EASTMONEY + SEC EDGAR) ==================== */
  const CNINFO_CAT_MAP = {
    annual: "category_ndbg_szsh;",
    "年报": "category_ndbg_szsh;",
    "10-k": "category_ndbg_szsh;",
    interim: "category_bndbg_szsh;",
    "半年报": "category_bndbg_szsh;",
    "中报": "category_bndbg_szsh;",
    q1: "category_yjdbg_szsh;",
    "一季报": "category_yjdbg_szsh;",
    q3: "category_sjdbg_szsh;",
    "三季报": "category_sjdbg_szsh;",
    earnings: "category_yjygjxz_szsh;",
    "业绩": "category_yjygjxz_szsh;",
    ma: "category_zf_szsh;",
    "增发": "category_zf_szsh;",
    "并购": "category_zf_szsh;",
    incentive: "category_gqjl_szsh;",
    "股权激励": "category_gqjl_szsh;",
  };

  async function resolveCninfoOrg(code) {
    const c = String(code || "").trim();
    if (!c) return null;
    const hit = cninfoOrgCache.get(c);
    if (hit) return hit;
    await throttleHost("www.cninfo.com.cn");
    const r = await fetch(`https://www.cninfo.com.cn/new/information/topSearch/query?keyWord=${encodeURIComponent(c)}&maxNum=5`, {
      method: "POST",
      headers: { ...WEB_UA, Referer: "https://www.cninfo.com.cn/", "X-Requested-With": "XMLHttpRequest" },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return null;
    const list = await r.json().catch(() => null);
    if (!Array.isArray(list) || !list.length) return null;
    const exact = list.find(x => String(x.code || "") === c) || list[0];
    if (!exact?.orgId) return null;
    const info = { code: String(exact.code || c), orgId: String(exact.orgId), name: String(exact.zwjc || ""), category: String(exact.category || "") };
    cninfoOrgCache.set(c, info);
    return info;
  }

  async function queryCninfoFilings({ code = "", keyword = "", category = "", from = "", to = "", count = 8 }) {
    const org = code ? await resolveCninfoOrg(code) : null;
    const stockParam = org ? `${org.code},${org.orgId}` : "";
    const col = code ? (code.startsWith("6") ? "sse" : code.startsWith("4") || code.startsWith("8") || code.startsWith("9") ? "bj" : "szse") : "szse";
    const catCode = CNINFO_CAT_MAP[String(category || "").toLowerCase()] || "";
    const seDate = from || to ? `${from || "2020-01-01"}~${to || new Date().toISOString().slice(0, 10)}` : "";
    const form = new URLSearchParams({
      pageNum: "1",
      pageSize: String(Math.max(1, Math.min(20, count))),
      column: col,
      tabName: "fulltext",
      plate: "",
      stock: stockParam,
      searchkey: keyword || "",
      secid: "",
      category: catCode,
      trade: "",
      seDate,
      sortName: "",
      sortType: "",
      isHLtitle: "false",
    });
    await throttleHost("www.cninfo.com.cn");
    const r = await fetch("https://www.cninfo.com.cn/new/hisAnnouncement/query", {
      method: "POST",
      headers: {
        ...WEB_UA,
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        Referer: "https://www.cninfo.com.cn/",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: form.toString(),
      signal: AbortSignal.timeout(9500),
    });
    if (!r.ok) return [];
    const d = await r.json().catch(() => null);
    const list = Array.isArray(d?.announcements) ? d.announcements : [];
    return list.slice(0, count).map(a => ({
      market: "CN",
      source: "巨潮资讯 CNINFO",
      authorityTier: "official",
      symbol: String(a.secCode || code || ""),
      name: String(a.secName || org?.name || ""),
      title: stripTags(a.announcementTitle || ""),
      filingDate: toIsoDate(a.announcementTime).slice(0, 10),
      form: String(a.announcementTypeName || category || "公告"),
      url: a.adjunctUrl ? `https://static.cninfo.com.cn/${String(a.adjunctUrl).replace(/^\/+/, "")}` : "",
      pdfUrl: a.adjunctUrl ? `https://static.cninfo.com.cn/${String(a.adjunctUrl).replace(/^\/+/, "")}` : "",
      announcementId: String(a.announcementId || ""),
    })).filter(x => x.title && x.url);
  }

  async function queryEastmoneyNotices(code, market = "A", count = 8) {
    const annType = market === "H" ? "H" : "A";
    const cleanCode = annType === "H" ? String(code).padStart(5, "0") : String(code);
    await throttleHost("np-anotice-stock.eastmoney.com");
    const url = `https://np-anotice-stock.eastmoney.com/api/security/ann?sr=-1&page_size=${count}&page_index=1&ann_type=${annType}&stock_list=${encodeURIComponent(cleanCode)}&f_node=0`;
    const r = await fetch(url, { headers: { ...WEB_UA, Referer: "https://data.eastmoney.com/notices/" }, cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!r.ok) return [];
    const d = await r.json().catch(() => null);
    const list = d?.data?.list || [];
    return list.slice(0, count).map(a => {
      const artCode = String(a.art_code || "");
      const detailUrl = artCode ? `https://data.eastmoney.com/notices/detail/${cleanCode}/${artCode}.html` : "";
      return {
        market: annType === "H" ? "HK" : "CN",
        source: annType === "H" ? "东方财富港股公告 (HKEX)" : "东方财富A股公告",
        authorityTier: "official",
        symbol: annType === "H" ? cleanCode + ".HK" : cleanCode,
        name: String(a.codes?.[0]?.short_name || ""),
        title: stripTags(a.title_ch || a.title || ""),
        filingDate: String(a.notice_date || a.display_time || "").slice(0, 10),
        form: String(a.columns?.[0]?.column_name || "公告"),
        url: detailUrl,
        artCode,
      };
    }).filter(x => x.title && x.url);
  }

  async function querySecSubmissions(ticker, { forms = null, from = "", to = "", count = 10 } = {}) {
    const cik = await getSecCik(ticker);
    if (!cik) return [];
    await throttleHost("data.sec.gov");
    const sub = await secJson(`https://data.sec.gov/submissions/CIK${cik}.json`, 10000);
    const recent = sub?.filings?.recent;
    if (!recent || !Array.isArray(recent.form)) return [];
    const defaultForms = new Set(["10-K", "10-K/A", "10-Q", "10-Q/A", "8-K", "8-K/A", "20-F", "20-F/A", "6-K", "S-4", "DEF 14A", "SC 13D", "SC 13G"]);
    const wantedForms = Array.isArray(forms) && forms.length
      ? new Set(forms.map(f => String(f).toUpperCase().trim()))
      : defaultForms;
    const cikNum = Number(cik);
    const items = [];
    const annualForms = new Set(["10-K", "10-K/A", "20-F", "20-F/A"]);
    let hasAnnual = false;
    const makeRec = i => {
      const form = String(recent.form[i] || "").toUpperCase();
      const acc = String(recent.accessionNumber?.[i] || "");
      const doc = String(recent.primaryDocument?.[i] || "");
      if (!acc || !doc) return null;
      const accNoDash = acc.replace(/-/g, "");
      const itemCodes = Array.isArray(recent.items?.[i]) ? recent.items[i] : (recent.items?.[i] ? [recent.items[i]] : []);
      return {
        market: "US",
        source: "SEC EDGAR Submissions",
        authorityTier: "official",
        symbol: String(ticker).toUpperCase(),
        cik,
        name: String(sub?.name || ticker),
        sicDescription: String(sub?.sicDescription || ""),
        form,
        title: `${sub?.name || ticker} ${form}${recent.reportDate?.[i] ? ` (${recent.reportDate[i]})` : ""}${itemCodes.length ? ` [Items: ${itemCodes.join(", ")}]` : ""}`,
        filingDate: String(recent.filingDate?.[i] || ""),
        reportDate: String(recent.reportDate?.[i] || ""),
        accessionNumber: acc,
        ...(itemCodes.length ? { items: itemCodes } : {}),
        url: `https://www.sec.gov/Archives/edgar/data/${cikNum}/${accNoDash}/${doc}`,
      };
    };
    for (let i = 0; i < recent.form.length; i++) {
      const form = String(recent.form[i] || "").toUpperCase();
      if (!wantedForms.has(form)) continue;
      const fDate = String(recent.filingDate?.[i] || "");
      if (from && fDate && fDate < from) continue;
      if (to && fDate && fDate > to) continue;
      if (items.length < count) {
        const rec = makeRec(i);
        if (!rec) continue;
        if (annualForms.has(form)) hasAnnual = true;
        items.push(rec);
      } else if (!forms && !hasAnnual && annualForms.has(form)) {
        const rec = makeRec(i);
        if (rec) {
          items[items.length - 1] = rec;
          hasAnnual = true;
        }
        break;
      } else if (items.length >= count && (forms || hasAnnual)) {
        break;
      }
    }
    return items;
  }

  async function querySecEfts({ query = "", forms = null, from = "", to = "", count = 8 }) {
    const q = String(query || "").trim();
    if (!q) return [];
    const formsStr = Array.isArray(forms) && forms.length ? forms.join(",") : "10-K,10-Q,8-K,20-F,S-4,DEF 14A";
    let url = `https://efts.sec.gov/LATEST/search-index?q=${encodeURIComponent(q)}&forms=${encodeURIComponent(formsStr)}`;
    if (from || to) {
      url += `&dateRange=custom&startdt=${encodeURIComponent(from || "2020-01-01")}`;
      if (to) url += `&enddt=${encodeURIComponent(to)}`;
    }
    await throttleHost("efts.sec.gov");
    const data = await secJson(url, 10000);
    const hits = data?.hits?.hits || [];
    return hits.slice(0, count).map(h => {
      const s = h?._source || {};
      const cikStr = String(s.ciks?.[0] || "").replace(/^0+/, "");
      const adsh = String(s.adsh || "");
      const adshNoDash = adsh.replace(/-/g, "");
      const idParts = String(h._id || "").split(":");
      const docName = idParts.length > 1 ? idParts[1] : "";
      const docUrl = cikStr && adshNoDash
        ? (docName ? `https://www.sec.gov/Archives/edgar/data/${cikStr}/${adshNoDash}/${docName}` : `https://www.sec.gov/Archives/edgar/data/${cikStr}/${adshNoDash}/${adsh}-index.htm`)
        : "https://www.sec.gov/edgar/search/";
      return {
        market: "US",
        source: "SEC EDGAR EFTS",
        authorityTier: "official",
        name: String(s.display_names?.[0] || "").trim(),
        cik: String(s.ciks?.[0] || "").padStart(10, "0"),
        form: String(s.form || s.root_forms?.[0] || ""),
        title: `${s.display_names?.[0] || "SEC Filing"} — ${s.form || ""}${s.file_description ? ` (${s.file_description})` : ""}`,
        filingDate: String(s.file_date || ""),
        periodEnding: String(s.period_ending || ""),
        accessionNumber: adsh,
        url: docUrl,
      };
    }).filter(x => x.url);
  }

  async function loadFilingSection(urlOrOpts, sectionArg = "summary", optsArg = {}) {
    const isObj = urlOrOpts && typeof urlOrOpts === "object";
    const rawUrl = String(isObj ? (urlOrOpts.url ?? urlOrOpts.filingUrl ?? "") : (urlOrOpts ?? "")).trim();
    if (!isSafePublicUrl(rawUrl)) throw Error("filings section 仅支持公开 HTTP/HTTPS 官方申报链接。");
    const opts = isObj ? urlOrOpts : (optsArg || {});
    const section = String(isObj ? (urlOrOpts.section ?? "summary") : (sectionArg || "summary")).toLowerCase().trim();
    const maxChars = Math.max(1200, Math.min(18000, Math.trunc(Number(opts.maxChars) || 6500)));
    const offset = Math.max(0, Math.trunc(Number(opts.offset) || 0));
    const canon = canonicalizeUrl(rawUrl);

    let cachedDoc = filingDocCache.get(canon);
    let cacheHit = Boolean(cachedDoc);
    if (!cachedDoc) {
      if (typeof opts.validateHost === "function") await opts.validateHost(new URL(rawUrl).hostname);
      await throttleHost(rawUrl);
      const headers = /sec\.gov/i.test(rawUrl) ? { ...SEC_UA, Accept: "text/html,application/xhtml+xml,text/plain,*/*" } : { ...WEB_UA, Accept: "text/html,application/xhtml+xml,text/plain,*/*" };
      const r = await fetch(rawUrl, { headers, cache: "no-store", signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw Error(`申报文件抓取失败（HTTP ${r.status}）`);
      const buf = new Uint8Array(await r.arrayBuffer());
      const slice = buf.byteLength > 6 * 1024 * 1024 ? buf.subarray(0, 6 * 1024 * 1024) : buf;
      const html = decodeBytes(slice, r.headers.get("content-type") || "");
      const parsed = parseHtmlDocument(html);
      // Scan SEC Item anchors in fullText, skipping Table of Contents entries!
      const itemSpecs = [
        ["item1", /\bITEM\s+1\.(?!\s*[AB]\b)[^\n]{0,80}/gi, "Item 1 (Business)"],
        ["item1a", /\bITEM\s+1A\.?[^\n]{0,80}/gi, "Item 1A (Risk Factors)"],
        ["item2", /\bITEM\s+2\.?[^\n]{0,80}/gi, "Item 2 (MD&A / Properties)"],
        ["item7", /\bITEM\s+7\.(?!\s*A\b)[^\n]{0,80}/gi, "Item 7 (MD&A)"],
        ["item7a", /\bITEM\s+7A\.?[^\n]{0,80}/gi, "Item 7A (Market Risk)"],
        ["item8", /\bITEM\s+8\.?[^\n]{0,80}/gi, "Item 8 (Financial Statements)"],
      ];
      const fullText = parsed.text;
      const sections = {};
      const itemOutline = [];
      for (const [key, rx, label] of itemSpecs) {
        const matches = [...fullText.matchAll(rx)];
        let best = null;
        for (const m of matches) {
          const pos = m.index;
          const after = fullText.slice(pos + m[0].length, pos + m[0].length + 1400);
          // TOC heuristic: in TOC, another "ITEM \d" or page number appears almost immediately (< 180 chars)
          const nextItemInWindow = /\bITEM\s+\d+[A-Z]?\./i.exec(after);
          const tocPenalty = nextItemInWindow && nextItemInWindow.index < 240 ? 0 : 1;
          const proseChars = after.replace(/\d+|\s+/g, "").length;
          const score = tocPenalty * 10000 + proseChars;
          if (!best || score > best.score) best = { pos, heading: m[0].trim(), score, nonToc: tocPenalty === 1 };
        }
        if (best) {
          // Find next major ITEM heading >= 1200 chars after best.pos
          const rest = fullText.slice(best.pos + 1200);
          const nextM = /\n\s*ITEM\s+\d+[A-Z]?\./i.exec(rest);
          const endPos = nextM ? best.pos + 1200 + nextM.index : Math.min(fullText.length, best.pos + 45000);
          sections[key] = { label, heading: best.heading, start: best.pos, end: endPos, length: endPos - best.pos };
          itemOutline.push({ key, label, heading: best.heading, charOffset: best.pos, length: endPos - best.pos });
        }
      }
      // Prioritize financial tables
      const finTables = parsed.extractedTables
        .map(t => ({
          ...t,
          _finScore: /(?:revenue|net income|operating|balance sheet|cash flow|assets|liabilities|equity|segment|margin|eps|consolidated|millions|billions)/i.test(t.title + " " + t.headers.join(" ") + " " + (t.rows[0] || []).join(" ")) ? 10 : 1,
        }))
        .sort((a, b) => b._finScore - a._finScore || b.rowsCount - a.rowsCount)
        .map(({ _finScore, ...t }) => t);
      cachedDoc = { title: parsed.title, fullText, sections, itemOutline, finTables, totalChars: fullText.length };
      filingDocCache.set(canon, cachedDoc);
    }

    if (section === "outline") {
      return {
        url: rawUrl, title: cachedDoc.title, section: "outline", cacheHit,
        totalChars: cachedDoc.totalChars,
        itemOutline: cachedDoc.itemOutline,
        tablesCount: cachedDoc.finTables.length,
        tableTitles: cachedDoc.finTables.slice(0, 12).map(t => ({ index: t.index, title: t.title, rowsCount: t.rowsCount, colsCount: t.colsCount })),
      };
    }
    if (section === "tables" || section === "financials") {
      const topTables = cachedDoc.finTables.slice(0, 8);
      const md = topTables.map(t => `### ${t.title} (${t.rowsCount}x${t.colsCount})\n${t.markdown}`).join("\n\n").slice(offset, offset + maxChars);
      return {
        url: rawUrl, title: cachedDoc.title, section: "tables", cacheHit,
        tablesCount: cachedDoc.finTables.length,
        extractedTables: topTables,
        text: md,
      };
    }
    if (section === "summary" || section === "all") {
      const parts = [];
      for (const k of ["item1a", "item7", "item2", "item8"]) {
        const sec = cachedDoc.sections[k];
        if (sec) parts.push(`## ${sec.label}\n${cachedDoc.fullText.slice(sec.start, Math.min(sec.end, sec.start + 1800))}`);
      }
      const joined = parts.length ? parts.join("\n\n---\n\n") : cachedDoc.fullText.slice(0, maxChars);
      return {
        url: rawUrl, title: cachedDoc.title, section: "summary", cacheHit,
        totalChars: cachedDoc.totalChars,
        itemOutline: cachedDoc.itemOutline,
        extractedTables: cachedDoc.finTables.slice(0, 3),
        text: joined.slice(offset, offset + maxChars),
        truncated: joined.length > offset + maxChars,
        ...(joined.length > offset + maxChars ? { nextOffset: offset + maxChars } : {}),
      };
    }
    const secInfo = cachedDoc.sections[section];
    const body = secInfo ? cachedDoc.fullText.slice(secInfo.start, secInfo.end) : cachedDoc.fullText;
    const chunk = body.slice(offset, offset + maxChars);
    const truncated = offset + maxChars < body.length;
    return {
      url: rawUrl,
      title: cachedDoc.title,
      section,
      matchedSection: secInfo ? secInfo.label : "full_document_fallback",
      cacheHit,
      sectionChars: body.length,
      offset,
      truncated,
      ...(truncated ? { nextOffset: offset + maxChars } : {}),
      itemOutline: cachedDoc.itemOutline,
      text: chunk,
    };
  }

  async function loadFilings(queryOrOpts = {}, optsArg = {}) {
    const isObj = queryOrOpts && typeof queryOrOpts === "object";
    const opts = isObj ? queryOrOpts : { symbol: String(queryOrOpts || "").trim(), ...(optsArg || {}) };
    const filingUrl = String(opts.filingUrl || opts.url || opts.extractSection?.url || "").trim();
    const reqSection = String(opts.section || opts.extractSection?.section || "").trim();
    if (filingUrl && reqSection) {
      return await loadFilingSection(filingUrl, reqSection, opts);
    }

    const rawSym = String(opts.symbol || "").trim();
    const rawQ = String(opts.query ?? opts.q ?? "").trim();
    let market = String(opts.market || "").toLowerCase().trim();
    const category = String(opts.category || opts.type || "").trim();
    const from = String(opts.from || "").trim();
    const to = String(opts.to || "").trim();
    const count = Math.max(1, Math.min(15, Math.trunc(Number(opts.count || opts.limit || 8) || 8)));
    const forms = Array.isArray(opts.forms) ? opts.forms : (typeof opts.forms === "string" && opts.forms.trim() ? opts.forms.split(",").map(s => s.trim()).filter(Boolean) : null);

    // Resolve asset if symbol or single ticker/name query is given
    let asset = null;
    const symCandidate = rawSym || (!rawQ.includes(" ") && rawQ.length <= 24 ? rawQ : "");
    if (symCandidate) {
      asset = resolve(symCandidate) || await resolveAny(symCandidate).catch(() => null);
    }
    if (!market || market === "auto") {
      if (asset?.cat === "stock") market = "cn";
      else if (asset?.cat === "hk") market = "hk";
      else if (asset?.cat === "us") market = "us";
      else if (/^\d{6}(?:\.(?:sh|sz|bj))?$/i.test(symCandidate)) market = "cn";
      else if (/^\d{4,5}(?:\.hk)?$/i.test(symCandidate)) market = "hk";
      else if (/^[A-Z]{1,5}(?:\.[A-Z])?$/i.test(symCandidate)) market = "us";
      else if (/[\u4e00-\u9fff]/.test(rawQ + rawSym)) market = "cn";
      else market = "us";
    }

    const cacheKey = `${market}|${asset?.id || rawSym}|${rawQ}|${category}|${(forms || []).join(",")}|${from}|${to}|${count}`;
    let out = !opts.fresh ? filingsCache.get(cacheKey) : null;
    let cacheHit = Boolean(out);
    if (!out) {
      const items = [];
      const sources = [];
      if (market === "cn" || market === "all") {
        const aCode = asset?.cat === "stock" ? asset.ticker : (/^\d{6}/.exec(rawSym || rawQ)?.[0] || "");
        const kw = aCode ? (rawQ && rawQ !== rawSym && rawQ !== aCode ? rawQ : "") : (rawQ || rawSym);
        const [cnRes, emRes] = await Promise.allSettled([
          queryCninfoFilings({ code: aCode, keyword: kw, category, from, to, count }),
          aCode ? queryEastmoneyNotices(aCode, "A", Math.min(6, count)) : Promise.resolve([]),
        ]);
        if (cnRes.status === "fulfilled" && cnRes.value.length) { sources.push("巨潮资讯 CNINFO"); items.push(...cnRes.value); }
        if (emRes.status === "fulfilled" && emRes.value.length && items.length < count) {
          sources.push("东方财富公告");
          for (const it of emRes.value) {
            if (!items.some(k => jaccardTitleSim(k.title, it.title) >= 0.72)) items.push(it);
          }
        }
      }
      if (market === "hk" || (market === "all" && asset?.cat === "hk")) {
        const hkCode = asset?.cat === "hk" ? asset.ticker : (/^\d{4,5}/.exec(rawSym || rawQ)?.[0] || "");
        if (hkCode) {
          const hkList = await queryEastmoneyNotices(hkCode, "H", count).catch(() => []);
          if (hkList.length) { sources.push("东方财富港股公告 (HKEX)"); items.push(...hkList); }
        }
      }
      if (market === "us" || market === "all") {
        const usTicker = asset?.cat === "us" ? asset.ticker : (/^[A-Za-z]{1,5}(?:\.[A-Za-z])?$/.test(rawSym) ? rawSym.toUpperCase() : (!rawSym && /^[A-Za-z]{1,5}$/.test(rawQ) ? rawQ.toUpperCase() : ""));
        const catForms = forms || (category === "annual" ? ["10-K", "10-K/A", "20-F"] : category === "interim" ? ["10-Q", "10-Q/A", "6-K"] : category === "8k" ? ["8-K", "8-K/A"] : category === "ma" ? ["S-4", "8-K", "SC 13D"] : null);
        const usTasks = [];
        if (usTicker) usTasks.push(querySecSubmissions(usTicker, { forms: catForms, from, to, count }).then(r => ({ src: "SEC EDGAR Submissions", items: r })));
        if (rawQ && (!usTicker || rawQ.toUpperCase() !== usTicker)) usTasks.push(querySecEfts({ query: rawQ, forms: catForms, from, to, count }).then(r => ({ src: "SEC EDGAR EFTS", items: r })));
        const settled = await Promise.allSettled(usTasks);
        for (const s of settled) {
          if (s.status === "fulfilled" && s.value.items.length) {
            sources.push(s.value.src);
            items.push(...s.value.items);
          }
        }
      }
      out = {
        ...(asset ? { symbol: asset.secucode || asset.code || asset.id, name: asset.name } : rawSym ? { symbol: rawSym } : {}),
        market: market.toUpperCase(),
        ...(rawQ ? { query: rawQ } : {}),
        sources,
        fetchedAt: new Date().toISOString(),
        cacheHit: false,
        count: Math.min(count, items.length),
        items: items.slice(0, count),
      };
      if (out.items.length) filingsCache.set(cacheKey, out);
    } else {
      out = { ...out, cacheHit: true };
    }

    // If caller also requested inline SEC section extraction, extract from the top HTML filing automatically
    if (reqSection && !filingUrl && out.items.length) {
      const htmlFiling = out.items.find(x => /sec\.gov\/Archives/i.test(x.url) && /\.htm/i.test(x.url));
      if (htmlFiling) {
        try {
          const secExtract = await loadFilingSection(htmlFiling.url, reqSection, opts);
          return { ...out, sectionExtract: secExtract };
        } catch (e) {
          return { ...out, sectionExtractError: e.message };
        }
      }
    }
    return out;
  }

  async function filings(queryOrOpts = {}, opts = {}) {
    if (globalThis.navigator?.onLine === false) return { items: [], count: 0, error: "当前处于离线状态" };
    const isObj = queryOrOpts && typeof queryOrOpts === "object";
    const o = isObj ? queryOrOpts : { symbol: String(queryOrOpts || ""), ...(opts || {}) };
    const sp = new URLSearchParams();
    if (o.symbol) sp.set("symbol", o.symbol);
    if (o.query || o.q) sp.set("q", o.query || o.q);
    if (o.market) sp.set("market", o.market);
    if (o.category || o.type) sp.set("type", o.category || o.type);
    if (o.forms) sp.set("forms", Array.isArray(o.forms) ? o.forms.join(",") : String(o.forms));
    if (o.from) sp.set("from", o.from);
    if (o.to) sp.set("to", o.to);
    if (o.count || o.limit) sp.set("count", String(o.count || o.limit));
    if (o.section || o.extractSection?.section) sp.set("section", o.section || o.extractSection.section);
    if (o.filingUrl || o.url || o.extractSection?.url) sp.set("url", o.filingUrl || o.url || o.extractSection.url);
    const local = await localApiJson(`/api/filings?${sp.toString()}`, 18000);
    if (local?.ok && local.data) return local.data;
    return loadFilings(queryOrOpts, opts);
  }

  async function filingSection(urlOrOpts, section = "summary", opts = {}) {
    if (globalThis.navigator?.onLine === false) throw Error("当前处于离线状态");
    const isObj = urlOrOpts && typeof urlOrOpts === "object";
    const u = String(isObj ? (urlOrOpts.url ?? urlOrOpts.filingUrl ?? "") : (urlOrOpts ?? ""));
    const sec = String(isObj ? (urlOrOpts.section ?? "summary") : section);
    const maxChars = isObj ? (urlOrOpts.maxChars ?? 6500) : (opts?.maxChars ?? 6500);
    const offset = isObj ? (urlOrOpts.offset ?? 0) : (opts?.offset ?? 0);
    const local = await localApiJson(`/api/filings/section?url=${encodeURIComponent(u)}&section=${encodeURIComponent(sec)}&maxChars=${maxChars}&offset=${offset}`, 18000);
    if (local?.ok && local.data) return local.data;
    if (local && !local.ok && local.error) throw Error(local.error);
    return loadFilingSection(urlOrOpts, section, opts);
  }

  /* ==================== CAT 4: INSTITUTIONAL ANALYST CONSENSUS & BROKER REPORTS ==================== */
  function fmtDateOffset(daysDelta = 0) {
    return new Date(Date.now() + daysDelta * 86400_000).toISOString().slice(0, 10);
  }

  async function fetchEmReportDetail(infoCode) {
    const code = String(infoCode || "").trim();
    if (!code) return null;
    await throttleHost("data.eastmoney.com");
    const url = `https://data.eastmoney.com/report/zw_stock.jshtml?infocode=${encodeURIComponent(code)}`;
    const r = await fetch(url, { headers: { ...WEB_UA, Referer: "https://data.eastmoney.com/report/" }, cache: "no-store", signal: AbortSignal.timeout(9000) });
    if (!r.ok) return null;
    const html = decodeBytes(new Uint8Array(await r.arrayBuffer()), r.headers.get("content-type") || "");
    const ctxM = /class=["'][^"']*ctx-content[^"']*["'][^>]*>([\s\S]*?)<\/div>/i.exec(html);
    const pdfM = /https?:\/\/pdf\.dfcfw\.com\/pdf\/[^"'\s<>]+\.pdf/i.exec(html);
    const titleM = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
    return {
      infoCode: code,
      title: titleM ? stripTags(titleM[1]) : "",
      detailUrl: url,
      pdfUrl: pdfM ? pdfM[0] : `https://pdf.dfcfw.com/pdf/H3_${encodeURIComponent(code)}_1.pdf`,
      summary: ctxM ? stripTags(ctxM[1]).slice(0, 3200) : parseHtmlDocument(html).text.slice(0, 2000),
    };
  }

  async function fetchEmBrokerReports({ qType = 0, code = "", keyword = "", count = 6 }) {
    const end = fmtDateOffset(0), begin = fmtDateOffset(-365);
    await throttleHost("reportapi.eastmoney.com");
    const url = qType === 2 || qType === 3
      ? `https://reportapi.eastmoney.com/report/jg?pageSize=${count}&beginTime=${begin}&endTime=${end}&pageNo=1&qType=${qType}`
      : `https://reportapi.eastmoney.com/report/list?industryCode=*&pageSize=${Math.max(count, keyword ? 20 : count)}&industry=*&rating=&ratingChange=&beginTime=${begin}&endTime=${end}&pageNo=1&fields=&qType=${qType}&orgCode=&code=${encodeURIComponent(code)}&rcode=`;
    const r = await fetch(url, { headers: { ...WEB_UA, Referer: "https://data.eastmoney.com/report/" }, cache: "no-store", signal: AbortSignal.timeout(8500) });
    if (!r.ok) return [];
    const d = await r.json().catch(() => null);
    let rows = Array.isArray(d?.data) ? d.data : [];
    if (keyword) {
      const kw = keyword.toLowerCase();
      const filtered = rows.filter(x => `${x.title || ""} ${x.industryName || ""} ${x.stockName || ""}`.toLowerCase().includes(kw));
      if (filtered.length) rows = filtered;
    }
    const r2 = v => (v != null && v !== "" && Number.isFinite(Number(v))) ? Number(Number(v).toFixed(2)) : null;
    return rows.slice(0, count).map(x => ({
      publishDate: String(x.publishDate || "").slice(0, 10),
      org: String(x.orgSName || x.orgName || "").trim(),
      researcher: String(x.researcher || "").trim(),
      title: String(x.title || "").trim(),
      ...(x.industryName ? { industry: String(x.industryName) } : {}),
      ...(x.emRatingName || x.sRatingName ? { rating: String(x.emRatingName || x.sRatingName) } : {}),
      ...(r2(x.predictThisYearEps) != null ? { epsThisYear: r2(x.predictThisYearEps) } : {}),
      ...(r2(x.predictNextYearEps) != null ? { epsNextYear: r2(x.predictNextYearEps) } : {}),
      ...(r2(x.predictThisYearPe) != null ? { peThisYear: r2(x.predictThisYearPe) } : {}),
      ...(r2(x.predictNextYearPe) != null ? { peNextYear: r2(x.predictNextYearPe) } : {}),
      ...(x.infoCode ? {
        infoCode: String(x.infoCode),
        detailUrl: `https://data.eastmoney.com/report/zw_stock.jshtml?infocode=${encodeURIComponent(x.infoCode)}`,
        pdfUrl: `https://pdf.dfcfw.com/pdf/H3_${encodeURIComponent(x.infoCode)}_1.pdf`,
      } : {}),
    })).filter(x => x.title);
  }

  async function fetchNasdaqConsensus(ticker) {
    const sym = String(ticker || "").toUpperCase().replace(/[^A-Z0-9.-]/g, "");
    if (!sym) return null;
    const nqGet = async path => {
      await throttleHost("api.nasdaq.com");
      const r = await fetch(`https://api.nasdaq.com/api/analyst/${encodeURIComponent(sym)}/${path}`, {
        headers: NASDAQ_UA, cache: "no-store", signal: AbortSignal.timeout(9500),
      });
      return r.ok ? await r.json().catch(() => null) : null;
    };
    const [tpRes, rtRes, efRes] = await Promise.all([nqGet("targetprice"), nqGet("ratings"), nqGet("earnings-forecast")]);
    const co = tpRes?.data?.consensusOverview;
    const rt = rtRes?.data;
    const ef = efRes?.data;
    if (!co && !rt && !ef) return null;
    const num = v => { const n = Number(String(v ?? "").replace(/[$,%\s,]/g, "")); return Number.isFinite(n) ? n : null; };
    const mapRows = rows => (Array.isArray(rows) ? rows : []).map(r => ({
      fiscalEnd: String(r.fiscalEnd || ""),
      consensusEps: num(r.consensusEPSForecast),
      highEps: num(r.highEPSForecast),
      lowEps: num(r.lowEPSForecast),
      numEstimates: num(r.noOfEstimates),
      revUp4w: num(r.up),
      revDown4w: num(r.down),
    })).filter(r => r.fiscalEnd);
    return {
      source: "Nasdaq Official Analyst Consensus API (实时联网)",
      symbol: sym,
      ...(co ? {
        targetPrice: {
          low: num(co.lowPriceTarget),
          mean: num(co.priceTarget),
          high: num(co.highPriceTarget),
          buy: num(co.buy),
          hold: num(co.hold),
          sell: num(co.sell),
        },
      } : {}),
      ...(rt ? {
        ratings: {
          meanRating: String(rt.meanRatingType || ""),
          summary: stripTags(rt.ratingsSummary || "").slice(0, 320),
          brokersCount: Array.isArray(rt.brokerNames) ? rt.brokerNames.length : null,
          ...(Array.isArray(rt.upgradesDowngrades) && rt.upgradesDowngrades.length ? { recentActions: rt.upgradesDowngrades.slice(0, 6) } : {}),
        },
      } : {}),
      ...(ef?.yearlyForecast?.rows?.length ? { yearlyEpsForecast: mapRows(ef.yearlyForecast.rows) } : {}),
      ...(ef?.quarterlyForecast?.rows?.length ? { quarterlyEpsForecast: mapRows(ef.quarterlyForecast.rows) } : {}),
    };
  }

  async function fetchNorthboundFlow(count = 6) {
    const fetchLeg = async mType => {
      await throttleHost("datacenter-web.eastmoney.com");
      const url = `https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_MUTUAL_DEAL_HISTORY&columns=ALL&filter=${encodeURIComponent(`(MUTUAL_TYPE="${mType}")`)}&pageNumber=1&pageSize=${count}&sortTypes=-1&sortColumns=TRADE_DATE`;
      const d = await json(url, 8000);
      return (d?.result?.data || []).map(r => ({
        date: String(r.TRADE_DATE || "").slice(0, 10),
        dealAmtYi: r.DEAL_AMT != null ? Number((Number(r.DEAL_AMT) / 100).toFixed(2)) : null,
        buyAmtYi: r.BUY_AMT != null ? Number((Number(r.BUY_AMT) / 100).toFixed(2)) : null,
        sellAmtYi: r.SELL_AMT != null ? Number((Number(r.SELL_AMT) / 100).toFixed(2)) : null,
        leadStock: String(r.LEAD_STOCKS_NAME || ""),
        indexChangePct: r.INDEX_CHANGE_RATE != null ? Number(Number(r.INDEX_CHANGE_RATE).toFixed(2)) : null,
      }));
    };
    const [sh, sz] = await Promise.all([fetchLeg("001"), fetchLeg("003")]);
    return { source: "东方财富沪深港通北向成交统计 RPT_MUTUAL_DEAL_HISTORY", unit: "亿元", shConnect: sh, szConnect: sz };
  }

  async function fetchSectorBoard(count = 10) {
    await throttleHost("push2.eastmoney.com");
    const url = `https://push2.eastmoney.com/api/qt/clist/get?pn=1&pz=${count}&po=1&np=1&fltt=2&invt=2&fid=f3&fs=m:90+t:2+f:!50&fields=f12,f14,f2,f3,f20,f104,f105,f128,f140`;
    const d = await emJson(url, 8000);
    const diff = Array.isArray(d?.data?.diff) ? d.data.diff : Object.values(d?.data?.diff || {});
    const r2 = v => Number.isFinite(Number(v)) ? Number(Number(v).toFixed(2)) : null;
    return {
      source: "东方财富行业板块实时看板 (实时联网)",
      totalSectors: Number(d?.data?.total) || diff.length,
      topSectorsByChange: diff.slice(0, count).map(x => ({
        code: String(x.f12 || ""),
        name: String(x.f14 || ""),
        index: r2(x.f2),
        changePct: r2(x.f3),
        totalMarketCapYi: Number.isFinite(Number(x.f20)) ? Number((Number(x.f20) / 1e8).toFixed(2)) : null,
        advancers: Number(x.f104) || 0,
        decliners: Number(x.f105) || 0,
        leader: String(x.f128 || ""),
      })).filter(x => x.name),
    };
  }

  async function loadAnalystConsensus(queryOrOpts = {}, optsArg = {}) {
    const isObj = queryOrOpts && typeof queryOrOpts === "object";
    const opts = isObj ? queryOrOpts : { symbol: String(queryOrOpts || "").trim(), ...(optsArg || {}) };
    if (opts.reportInfoCode) {
      const detail = await fetchEmReportDetail(opts.reportInfoCode);
      if (!detail) throw Error("未获取到该研报正文详情。");
      return { fetchedAt: new Date().toISOString(), reportDetail: detail };
    }

    const rawSym = String(opts.symbol || opts.q || "").trim();
    const rawQ = String(opts.query || "").trim();
    const rawScope = String(opts.scope || (rawSym ? "stock" : "macro")).toLowerCase().trim();
    const scopeParts = rawScope.split(",").map(s => s.trim()).filter(Boolean);
    const scope = scopeParts[0] || (rawSym ? "stock" : "macro");
    const count = Math.max(1, Math.min(12, Math.trunc(Number(opts.count || opts.limit || 6) || 6)));
    const incList = Array.isArray(opts.include) ? opts.include.map(s => String(s).toLowerCase()) : (typeof opts.include === "string" && opts.include.trim() ? opts.include.split(",").map(s => s.trim().toLowerCase()) : []);
    const inc = new Set([...incList, ...scopeParts]);
    const cacheKey = `${scope}|${rawSym}|${rawQ}|${count}|${[...inc].sort().join(",")}`;
    if (!opts.fresh) {
      const cached = consensusCache.get(cacheKey);
      if (cached) return { ...cached, cacheHit: true };
    }

    const out = { scope, fetchedAt: new Date().toISOString(), cacheHit: false };
    const r2 = v => (v != null && v !== "" && Number.isFinite(Number(v))) ? Number(Number(v).toFixed(2)) : null;
    const toYi = v => (v != null && v !== "" && Number.isFinite(Number(v))) ? Number((Number(v) / 1e8).toFixed(2)) : null;

    if (scope === "stock" || rawSym) {
      const asset = resolve(rawSym) || await resolveAny(rawSym).catch(() => null);
      const isA = asset?.cat === "stock" || /^\d{6}(?:\.(?:sh|sz|bj))?$/i.test(rawSym);
      const isUS = asset?.cat === "us" || /^[A-Za-z]{1,5}(?:\.[A-Za-z])?$/.test(rawSym);
      if (isA) {
        const ticker = asset?.ticker || rawSym.slice(0, 6);
        const prefix = asset?.id?.startsWith("sh") || ticker.startsWith("6") ? "SH" : (asset?.id?.startsWith("bj") || /^[489]/.test(ticker)) ? "BJ" : "SZ";
        const f10Code = prefix + ticker;
        const [f10Res, rptRes] = await Promise.all([
          (async () => {
            await throttleHost("emweb.securities.eastmoney.com");
            const r = await fetch(`https://emweb.securities.eastmoney.com/PC_HSF10/ProfitForecast/PageAjax?code=${encodeURIComponent(f10Code)}`, {
              headers: { ...WEB_UA, Referer: "https://emweb.securities.eastmoney.com/" }, cache: "no-store", signal: AbortSignal.timeout(9000),
            });
            return r.ok ? await r.json().catch(() => null) : null;
          })(),
          fetchEmBrokerReports({ qType: 0, code: ticker, count }).catch(() => []),
        ]);
        out.symbol = asset?.secucode || `${ticker}.${prefix}`;
        out.name = asset?.name || ticker;
        out.market = "A股";
        out.source = "东方财富 F10 盈利预测 (ProfitForecast) + 券商研报中心";
        if (f10Res) {
          const pjtj = Array.isArray(f10Res.pjtj) ? f10Res.pjtj : [];
          if (pjtj.length) {
            out.ratingSummary = pjtj.slice(0, 4).map(p => ({
              period: String(p.STATISTICS_CYCLE || p.CYCLE || ""),
              consensusRating: String(p.COMPRE_RATING || ""),
              orgCount: Number(p.RATING_ORG_NUM) || 0,
              buy: Number(p.RATING_BUY_NUM) || 0,
              add: Number(p.RATING_ADD_NUM) || 0,
              neutral: Number(p.RATING_NEUTRAL_NUM) || 0,
              reduce: Number(p.RATING_REDUCE_NUM) || 0,
              sell: Number(p.RATING_SELL_NUM) || 0,
            }));
          }
          const yctj = Array.isArray(f10Res.yctj_list) ? f10Res.yctj_list : [];
          if (yctj.length) {
            out.consensusForecast = yctj.map(y => {
              const eps = r2(y.EPS);
              const eps1m = r2(y.EPS_LASTMONTHS);
              const revPct = eps != null && eps1m != null && eps1m !== 0 ? r2(((eps - eps1m) / Math.abs(eps1m)) * 100) : null;
              return {
                year: String(y.YEAR || ""),
                isForecast: String(y.YEAR_MARK || "").toUpperCase() === "E",
                eps,
                ...(eps1m != null ? { eps1mAgo: eps1m } : {}),
                ...(revPct != null ? { eps1mRevisionPct: revPct } : {}),
                bvps: r2(y.BVPS),
                roePct: r2(y.ROE),
                revenueYi: toYi(y.TOTAL_OPERATE_INCOME),
                netProfitYi: toYi(y.PARENT_NETPROFIT),
                analystCount: Number(y.EPS_COUNT) || null,
              };
            }).filter(y => y.year);
          }
          const jgyc = Array.isArray(f10Res.jgyc?.data) ? f10Res.jgyc.data : (Array.isArray(f10Res.jgyc) ? f10Res.jgyc : []);
          if (jgyc.length) {
            out.brokerForecasts = jgyc.slice(0, 8).map(b => ({
              org: String(b.ORG_NAME_ABBR || b.ORG_S_NAME || b.ORG_NAME || "").trim(),
              eps1: r2(b.EPS1), eps2: r2(b.EPS2), eps3: r2(b.EPS3),
              pe1: r2(b.PE1), pe2: r2(b.PE2), pe3: r2(b.PE3),
            })).filter(b => b.org);
          }
        }
        if (rptRes?.length) out.recentReports = rptRes;
      } else if (isUS) {
        const ticker = (asset?.ticker || rawSym).toUpperCase();
        const nq = await fetchNasdaqConsensus(ticker);
        out.symbol = ticker;
        out.name = asset?.name || ticker;
        out.market = "美股";
        if (nq) Object.assign(out, nq);
        else out.error = "Nasdaq 分析师一致预期接口暂未返回该标的数据。";
      } else {
        out.symbol = rawSym;
        out.note = "个股一致预期目前覆盖 A股（东方财富 F10 ProfitForecast）与美股（Nasdaq 官方 API）。";
      }
    }

    const extraTasks = [];
    if (scope === "industry" || inc.has("industry")) {
      extraTasks.push(fetchEmBrokerReports({ qType: 1, keyword: rawQ || rawSym, count }).then(r => { out.industryReports = r; }).catch(() => {}));
    }
    if (scope === "macro" || scope === "strategy" || inc.has("macro") || inc.has("strategy")) {
      extraTasks.push(fetchEmBrokerReports({ qType: scope === "strategy" ? 2 : 3, keyword: rawQ, count }).then(r => { out.macroReports = r; }).catch(() => {}));
    }
    if (scope === "northbound" || inc.has("northbound") || opts.includeNorthbound) {
      extraTasks.push(fetchNorthboundFlow(count).then(r => { out.northboundFlow = r; }).catch(() => {}));
    }
    if (scope === "sectors" || inc.has("sectors") || opts.includeSectors) {
      extraTasks.push(fetchSectorBoard(Math.max(8, count)).then(r => { out.sectorBoard = r; }).catch(() => {}));
    }
    if (extraTasks.length) await Promise.all(extraTasks);

    const ttl = (scope === "sectors" || scope === "northbound") ? 3 * 60_000 : 15 * 60_000;
    consensusCache.set(cacheKey, out, ttl);
    return out;
  }

  async function analystConsensus(queryOrOpts = {}, opts = {}) {
    if (globalThis.navigator?.onLine === false) return { error: "当前处于离线状态" };
    const isObj = queryOrOpts && typeof queryOrOpts === "object";
    const o = isObj ? queryOrOpts : { symbol: String(queryOrOpts || ""), ...(opts || {}) };
    const sp = new URLSearchParams();
    if (o.symbol || o.q) sp.set("q", o.symbol || o.q);
    if (o.query) sp.set("query", o.query);
    if (o.scope) sp.set("scope", o.scope);
    if (o.include) sp.set("include", Array.isArray(o.include) ? o.include.join(",") : String(o.include));
    if (o.count || o.limit) sp.set("count", String(o.count || o.limit));
    if (o.reportInfoCode) sp.set("reportInfoCode", o.reportInfoCode);
    const local = await localApiJson(`/api/consensus?${sp.toString()}`, 16000);
    if (local?.ok && local.data) return local.data;
    return loadAnalystConsensus(queryOrOpts, opts);
  }

  /* ==================== CAT 5: LIVE SOVEREIGN & CREDIT YIELD CURVES + EXPANDED MACRO ==================== */
  const US_TENOR_SPEC = [
    ["1 Mo", "1M", 1 / 12], ["1.5 Month", "1.5M", 1.5 / 12], ["2 Mo", "2M", 2 / 12],
    ["3 Mo", "3M", 0.25], ["4 Mo", "4M", 4 / 12], ["6 Mo", "6M", 0.5],
    ["1 Yr", "1Y", 1], ["2 Yr", "2Y", 2], ["3 Yr", "3Y", 3], ["5 Yr", "5Y", 5],
    ["7 Yr", "7Y", 7], ["10 Yr", "10Y", 10], ["20 Yr", "20Y", 20], ["30 Yr", "30Y", 30],
  ];

  function buildCurveInstruments(points, freq = 2) {
    return points.map(p => {
      const r = p.yieldPct / 100;
      if (p.maturity < 1 / freq - 1e-6) {
        const price = Number((100 / Math.pow(1 + r / freq, freq * p.maturity)).toFixed(6));
        return { tenor: p.tenor, maturity: Number(p.maturity.toFixed(6)), couponRate: 0, parYieldPct: p.yieldPct, price, freq, type: "zero" };
      }
      return { tenor: p.tenor, maturity: Number(p.maturity.toFixed(6)), couponRate: Number(r.toFixed(6)), parYieldPct: p.yieldPct, price: 100, freq, type: "par" };
    });
  }

  async function fetchUsTreasuryCurve(days = 5) {
    const nowYear = new Date().getUTCFullYear();
    for (const yr of [nowYear, nowYear - 1]) {
      const url = `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${yr}/all?type=daily_treasury_yield_curve&field_tdr_date_value=${yr}&page&_format=csv`;
      try {
        await throttleHost("home.treasury.gov");
        const r = await fetch(url, { headers: POLITE_UA, cache: "no-store", signal: AbortSignal.timeout(10000) });
        if (!r.ok) continue;
        const csv = (await r.text()).trim();
        const lines = csv.split(/\r?\n/).filter(Boolean);
        if (lines.length < 2) continue;
        const header = lines[0].split(",").map(s => s.replace(/^"|"$/g, "").trim());
        const colIdx = new Map(header.map((h, i) => [h.toLowerCase(), i]));
        const rows = [];
        for (let i = 1; i < lines.length && rows.length < days; i++) {
          const cols = lines[i].split(",").map(s => s.replace(/^"|"$/g, "").trim());
          const rawDate = cols[0];
          if (!rawDate) continue;
          const dm = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(rawDate);
          const isoDate = dm ? `${dm[3]}-${dm[1].padStart(2, "0")}-${dm[2].padStart(2, "0")}` : rawDate;
          const tenors = {};
          const points = [];
          for (const [csvName, label, mat] of US_TENOR_SPEC) {
            const idx = colIdx.get(csvName.toLowerCase());
            if (idx == null) continue;
            const v = Number(cols[idx]);
            if (Number.isFinite(v)) {
              tenors[label] = Number(v.toFixed(3));
              points.push({ tenor: label, maturity: Number(mat.toFixed(6)), yieldPct: Number(v.toFixed(3)) });
            }
          }
          if (points.length >= 6) rows.push({ date: isoDate, tenors, points });
        }
        if (!rows.length) continue;
        const latest = rows[0];
        const y10 = latest.tenors["10Y"], y2 = latest.tenors["2Y"], y3m = latest.tenors["3M"];
        const instruments = buildCurveInstruments(latest.points, 2);
        return {
          asOf: latest.date,
          source: "U.S. Department of the Treasury Daily Par Yield Curve (实时联网)",
          url,
          unit: "%",
          tenors: latest.tenors,
          points: latest.points,
          ...(y10 != null && y2 != null ? { spread10y2yBps: Number(((y10 - y2) * 100).toFixed(1)) } : {}),
          ...(y10 != null && y3m != null ? { spread10y3mBps: Number(((y10 - y3m) * 100).toFixed(1)) } : {}),
          instruments,
          parInstruments: instruments.filter(x => x.type === "par"),
          history: rows.map(x => ({ date: x.date, tenors: x.tenors })),
        };
      } catch {}
    }
    return null;
  }

  function parseChinaBondCurveHtml(html) {
    const trMatches = [...String(html || "").matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
    if (!trMatches.length) return null;
    const tenorMap = [
      [/^3月|0\.25/i, "3M", 0.25], [/^6月|0\.5/i, "6M", 0.5], [/^1年/i, "1Y", 1],
      [/^2年/i, "2Y", 2], [/^3年/i, "3Y", 3], [/^5年/i, "5Y", 5],
      [/^7年/i, "7Y", 7], [/^10年/i, "10Y", 10], [/^20年/i, "20Y", 20], [/^30年/i, "30Y", 30],
    ];
    let colSpecs = [];
    let dataStartIdx = -1;
    const parsedRows = trMatches.map(m =>
      [...m[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(c => stripTags(c[1]))
    );
    for (let i = 0; i < parsedRows.length; i++) {
      const cells = parsedRows[i];
      const norm = cells.map(c => c.replace(/\s+/g, ""));
      if (cells.length >= 6 && norm.some(c => /^日期$/.test(c)) && norm.some(c => /^10年$/.test(c))) {
        colSpecs = [];
        norm.forEach((h, idx) => {
          for (const [rx, label, mat] of tenorMap) {
            if (rx.test(h)) { colSpecs.push({ idx, label, mat }); break; }
          }
        });
        dataStartIdx = i + 1;
        break;
      }
    }
    if (!colSpecs.length || dataStartIdx < 0) return null;
    const curves = {};
    for (let i = dataStartIdx; i < parsedRows.length; i++) {
      const row = parsedRows[i];
      const name = String(row[0] || "").trim();
      const date = String(row[1] || "").trim();
      if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      let key = "";
      if (/国债/.test(name)) key = "sovereign";
      else if (/商业银行/.test(name)) key = "aaaBank";
      else if (/中短期票据/.test(name)) key = "aaaMtn";
      else continue;
      const tenors = {};
      const points = [];
      for (const cs of colSpecs) {
        const rawVal = String(row[cs.idx] ?? "").trim();
        if (!rawVal) continue;
        const v = Number(rawVal);
        if (Number.isFinite(v) && v > 0) {
          tenors[cs.label] = Number(v.toFixed(4));
          points.push({ tenor: cs.label, maturity: cs.mat, yieldPct: Number(v.toFixed(4)) });
        }
      }
      if (!points.length) continue;
      if (!curves[key] || date > curves[key].asOf) {
        curves[key] = { name, asOf: date, tenors, points, instruments: buildCurveInstruments(points, 2) };
      }
    }
    return Object.keys(curves).length ? curves : null;
  }

  async function fetchCnYieldCurves(days = 5) {
    const end = fmtDateOffset(0), start = fmtDateOffset(-14);
    const cbUrl = `https://yield.chinabond.com.cn/cbweb-pbc-web/pbc/historyQuery?startDate=${start}&endDate=${end}&gjqx=0&qxId=ycqx&locale=cn_ZH`;
    const emUrl = `https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPTA_WEB_TREASURYYIELD&columns=ALL&pageNumber=1&pageSize=${days}&sortTypes=-1&sortColumns=SOLAR_DATE`;
    const [cbRes, emRes] = await Promise.allSettled([
      (async () => {
        await throttleHost("yield.chinabond.com.cn");
        const r = await fetch(cbUrl, { headers: { ...WEB_UA, Referer: "https://yield.chinabond.com.cn/" }, cache: "no-store", signal: AbortSignal.timeout(10000) });
        if (!r.ok) return null;
        return parseChinaBondCurveHtml(decodeBytes(new Uint8Array(await r.arrayBuffer()), r.headers.get("content-type") || ""));
      })(),
      (async () => {
        await throttleHost("datacenter-web.eastmoney.com");
        return await json(emUrl, 8500);
      })(),
    ]);
    const cb = cbRes.status === "fulfilled" ? cbRes.value : null;
    const emRows = emRes.status === "fulfilled" ? (emRes.value?.result?.data || []) : [];
    const emLatest = emRows[0] || null;
    const num = v => (v != null && v !== "" && Number.isFinite(Number(v))) ? Number(Number(v).toFixed(4)) : null;
    const emCheck = emLatest ? {
      date: String(emLatest.SOLAR_DATE || "").slice(0, 10),
      cn: { "2Y": num(emLatest.EMM00588704), "5Y": num(emLatest.EMM00166462), "10Y": num(emLatest.EMM00166466), "30Y": num(emLatest.EMM00166469), spread10y2yPct: num(emLatest.EMM01276014) },
      us: { "2Y": num(emLatest.EMG00001306), "5Y": num(emLatest.EMG00001308), "10Y": num(emLatest.EMG00001310), "30Y": num(emLatest.EMG00001312), spread10y2yPct: num(emLatest.EMG01339436) },
    } : null;

    let sovereign = cb?.sovereign || null;
    if (!sovereign && emCheck) {
      const pts = [["2Y", 2, emCheck.cn["2Y"]], ["5Y", 5, emCheck.cn["5Y"]], ["10Y", 10, emCheck.cn["10Y"]], ["30Y", 30, emCheck.cn["30Y"]]]
        .filter(([, , y]) => y != null).map(([tenor, maturity, yieldPct]) => ({ tenor, maturity, yieldPct }));
      sovereign = { name: "中国国债收益率 (东方财富)", asOf: emCheck.date, tenors: Object.fromEntries(pts.map(p => [p.tenor, p.yieldPct])), points: pts, instruments: buildCurveInstruments(pts, 2) };
    }
    if (!sovereign) return null;
    const sovT = sovereign.tenors;
    const mtnT = cb?.aaaMtn?.tenors;
    return {
      asOf: sovereign.asOf,
      source: cb ? "中债登官方收益率曲线 yield.chinabond.com.cn + 东方财富交叉校验" : "东方财富中美国债收益率 RPTA_WEB_TREASURYYIELD",
      url: cb ? cbUrl : emUrl,
      unit: "%",
      tenors: sovT,
      points: sovereign.points,
      instruments: sovereign.instruments,
      parInstruments: sovereign.instruments.filter(x => x.type === "par"),
      ...(sovT["10Y"] != null && sovT["1Y"] != null ? { spread10y1yBps: Number(((sovT["10Y"] - sovT["1Y"]) * 100).toFixed(1)) } : {}),
      ...(sovT["30Y"] != null && sovT["10Y"] != null ? { spread30y10yBps: Number(((sovT["30Y"] - sovT["10Y"]) * 100).toFixed(1)) } : {}),
      ...(cb?.aaaBank ? { aaaBank: cb.aaaBank } : {}),
      ...(cb?.aaaMtn ? { aaaMtn: cb.aaaMtn } : {}),
      ...(mtnT?.["5Y"] != null && sovT["5Y"] != null ? { aaaCreditSpread5yBps: Number(((mtnT["5Y"] - sovT["5Y"]) * 100).toFixed(1)) } : {}),
      ...(mtnT?.["10Y"] != null && sovT["10Y"] != null ? { aaaCreditSpread10yBps: Number(((mtnT["10Y"] - sovT["10Y"]) * 100).toFixed(1)) } : {}),
      ...(emCheck ? { eastmoneyCrossCheck: emCheck } : {}),
    };
  }

  async function fetchCfetsMoneyMarket() {
    const cfGet = async path => {
      await throttleHost("www.chinamoney.com.cn");
      const r = await fetch(`https://www.chinamoney.com.cn/r/cms/www/chinamoney/data/${path}`, {
        headers: { ...WEB_UA, Referer: "https://www.chinamoney.com.cn/" }, cache: "no-store", signal: AbortSignal.timeout(8500),
      });
      return r.ok ? await r.json().catch(() => null) : null;
    };
    const [fdr, frr, shibor, lpr, ccpr] = await Promise.all([
      cfGet("currency/fdr.json"), cfGet("currency/frr.json"), cfGet("shibor/shibor.json"),
      cfGet("currency/bk-lpr.json"), cfGet("fx/ccpr.json"),
    ]);
    const r4 = v => (v != null && v !== "" && Number.isFinite(Number(v))) ? Number(Number(v).toFixed(4)) : null;
    const out = { source: "中国外汇交易中心 CFETS 官方实时定盘 (chinamoney.com.cn)" };
    if (Array.isArray(fdr?.records) && fdr.records.length) {
      out.dr = { asOf: String(fdr.data?.showDateCN || fdr.records[0]?.produceDate || ""), rates: Object.fromEntries(fdr.records.map(x => [x.productCode, r4(x.value ?? x.weightedRate)])) };
    }
    if (Array.isArray(frr?.records) && frr.records.length) {
      out.fr = { asOf: String(frr.data?.showDateCN || frr.records[0]?.produceDate || ""), rates: Object.fromEntries(frr.records.map(x => [x.productCode, r4(x.value ?? x.weightedRate)])) };
    }
    if (Array.isArray(shibor?.records) && shibor.records.length) {
      out.shibor = { asOf: String(shibor.data?.showDateCN || ""), rates: Object.fromEntries(shibor.records.map(x => [x.termCode, r4(x.shibor)])) };
    }
    if (Array.isArray(lpr?.records) && lpr.records.length) {
      out.lpr = { asOf: String(lpr.data?.showDateCN || lpr.records[0]?.showDateCN || ""), rates: Object.fromEntries(lpr.records.map(x => [x.termCode || x.term, r4(x.shibor ?? x.LPR ?? x.rate)])) };
    }
    if (Array.isArray(ccpr?.records) && ccpr.records.length) {
      const pairs = ["USD/CNY", "EUR/CNY", "HKD/CNY", "100JPY/CNY", "GBP/CNY"];
      out.fxParity = {
        asOf: String(ccpr.data?.lastDate || ""),
        rates: Object.fromEntries(ccpr.records.filter(x => pairs.includes(x.vrtEName)).map(x => [x.vrtEName, r4(x.price)])),
      };
    }
    return Object.keys(out).length > 1 ? out : null;
  }

  async function loadYieldCurves(marketOrOpts = "both", optsArg = {}) {
    const isObj = marketOrOpts && typeof marketOrOpts === "object";
    const opts = isObj ? marketOrOpts : { market: String(marketOrOpts || "both"), ...(optsArg || {}) };
    const market = String(opts.market || opts.markets || "both").toLowerCase().trim();
    const days = Math.max(1, Math.min(10, Math.trunc(Number(opts.days) || 5)));
    const includeMoneyMarket = opts.includeMoneyMarket !== false && opts.includeRates !== false;
    const cacheKey = `${market}|${days}|${includeMoneyMarket ? 1 : 0}`;
    if (!opts.fresh) {
      const cached = yieldCurveCache.get(cacheKey);
      if (cached) return { ...cached, cacheHit: true };
    }

    const wantUs = market === "both" || market === "all" || market.includes("us");
    const wantCn = market === "both" || market === "all" || market.includes("cn");
    const [usCurve, cnCurve, cnRates] = await Promise.all([
      wantUs ? fetchUsTreasuryCurve(days).catch(() => null) : null,
      wantCn ? fetchCnYieldCurves(days).catch(() => null) : null,
      (wantCn && includeMoneyMarket) || market.includes("rate") ? fetchCfetsMoneyMarket().catch(() => null) : null,
    ]);
    const us10 = usCurve?.tenors?.["10Y"], cn10 = cnCurve?.tenors?.["10Y"];
    const out = {
      market,
      fetchedAt: new Date().toISOString(),
      cacheHit: false,
      ...(usCurve ? { usCurve } : {}),
      ...(cnCurve ? { cnCurve } : {}),
      ...(cnRates ? { cnRates } : {}),
      ...(us10 != null && cn10 != null ? { cnUs10ySpreadBps: Number(((cn10 - us10) * 100).toFixed(1)) } : {}),
    };
    if (usCurve || cnCurve || cnRates) yieldCurveCache.set(cacheKey, out);
    return out;
  }

  async function yieldCurves(marketOrOpts = "both", opts = {}) {
    if (globalThis.navigator?.onLine === false) return { error: "当前处于离线状态" };
    const isObj = marketOrOpts && typeof marketOrOpts === "object";
    const o = isObj ? marketOrOpts : { market: String(marketOrOpts || "both"), ...(opts || {}) };
    const sp = new URLSearchParams();
    if (o.market || o.markets) sp.set("market", Array.isArray(o.markets) ? o.markets.join(",") : String(o.market || o.markets));
    if (o.days) sp.set("days", String(o.days));
    if (o.includeMoneyMarket === false || o.includeRates === false) sp.set("rates", "0");
    const local = await localApiJson(`/api/yield-curves?${sp.toString()}`, 18000);
    if (local?.ok && local.data) return local.data;
    return loadYieldCurves(marketOrOpts, opts);
  }

  /* ==================== CAT 6: FEDERATED ACADEMIC PREPRINTS (ARXIV + OPENALEX + CROSSREF + BIBTEX) ==================== */
  function buildPaperBibtex(p) {
    const firstAuthor = String(p.authors?.[0] || "anon").split(/[\s,]+/).filter(Boolean).at(-1) || "anon";
    const cleanKeyAuthor = firstAuthor.toLowerCase().replace(/[^a-z0-9]/g, "") || "paper";
    const firstWord = String(p.title || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim().split(/\s+/).find(w => w.length > 3) || "work";
    const citeKey = `${cleanKeyAuthor}${p.year || "nd"}${firstWord}`;
    const esc = s => String(s || "").replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
    const authorField = (p.authors || []).map(esc).join(" and ") || "Unknown";
    if (p.arxivId && !p.doi) {
      return `@misc{${citeKey},\n  title = {${esc(p.title)}},\n  author = {${authorField}},\n  year = {${p.year || ""}},\n  eprint = {${esc(p.arxivId)}},\n  archivePrefix = {arXiv},\n  primaryClass = {${esc(p.primaryCategory || "q-fin")}},\n  url = {${esc(p.url)}}\n}`;
    }
    return `@article{${citeKey},\n  title = {${esc(p.title)}},\n  author = {${authorField}},\n  journal = {${esc(p.venue || p.source || "Working Paper")}},\n  year = {${p.year || ""}},\n${p.doi ? `  doi = {${esc(p.doi)}},\n` : ""}  url = {${esc(p.url)}}\n}`;
  }

  async function fetchArxivPapers(query, count = 6, domain = "finance") {
    const terms = String(query || "").trim().replace(/[^\w\s-]/g, " ").trim();
    if (!terms) return [];
    const runSearch = async qExpr => {
      await throttleHost("export.arxiv.org");
      const url = `https://export.arxiv.org/api/query?search_query=${encodeURIComponent(qExpr)}&start=0&max_results=${count}&sortBy=relevance&sortOrder=descending`;
      const r = await fetch(url, { headers: POLITE_UA, cache: "no-store", signal: AbortSignal.timeout(9500) });
      if (!r.ok) return [];
      const xml = await r.text();
      const entries = [];
      const rx = /<entry>([\s\S]*?)<\/entry>/gi;
      let m;
      while ((m = rx.exec(xml)) && entries.length < count) {
        const blk = m[1];
        const tag = n => { const t = new RegExp(`<${n}[^>]*>([\\s\\S]*?)<\\/${n}>`, "i").exec(blk); return t ? stripTags(t[1]) : ""; };
        const idUrl = tag("id");
        const arxivId = idUrl.replace(/^https?:\/\/arxiv\.org\/abs\//i, "").replace(/v\d+$/, "");
        const title = tag("title");
        const summary = tag("summary").slice(0, 320);
        const published = tag("published");
        const year = Number(published.slice(0, 4)) || null;
        const authors = [...blk.matchAll(/<author>[\s\S]*?<name>([\s\S]*?)<\/name>[\s\S]*?<\/author>/gi)].map(a => stripTags(a[1])).filter(Boolean).slice(0, 8);
        const catM = /<arxiv:primary_category[^>]*term=["']([^"']+)["']/i.exec(blk);
        const doiM = /<arxiv:doi[^>]*>([\s\S]*?)<\/arxiv:doi>/i.exec(blk);
        const pdfUrl = arxivId ? `https://arxiv.org/pdf/${arxivId}.pdf` : "";
        if (title && idUrl) {
          entries.push({
            title,
            authors,
            year,
            publishedDate: published.slice(0, 10),
            venue: `arXiv:${catM?.[1] || "preprint"}`,
            primaryCategory: catM?.[1] || "",
            arxivId,
            doi: doiM ? stripTags(doiM[1]) : "",
            url: idUrl.replace(/^http:/, "https:"),
            pdfUrl,
            abstract: summary,
            source: "arXiv",
            authorityTier: "broker_academic",
          });
        }
      }
      return entries;
    };
    const scopedQ = domain === "all" ? `all:${terms}` : `(cat:q-fin.* OR cat:econ.*) AND all:${terms}`;
    let res = await runSearch(scopedQ);
    if (!res.length && domain !== "all") res = await runSearch(`all:${terms}`);
    return res;
  }

  function reconstructOpenAlexAbstract(inv) {
    if (!inv || typeof inv !== "object") return "";
    const pairs = [];
    for (const [word, positions] of Object.entries(inv)) {
      if (Array.isArray(positions)) for (const pos of positions) pairs.push([pos, word]);
    }
    pairs.sort((a, b) => a[0] - b[0]);
    return pairs.slice(0, 55).map(p => p[1]).join(" ");
  }

  async function fetchOpenAlexPapers(query, count = 6, yearFrom = 0) {
    await throttleHost("api.openalex.org");
    const filter = yearFrom > 1900 ? `&filter=from_publication_date:${yearFrom}-01-01` : "";
    const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per-page=${count}&mailto=research@findex.local${filter}&select=id,doi,title,display_name,publication_year,cited_by_count,authorships,primary_location,open_access,abstract_inverted_index`;
    const r = await fetch(url, { headers: POLITE_UA, cache: "no-store", signal: AbortSignal.timeout(9500) });
    if (!r.ok) return [];
    const d = await r.json().catch(() => null);
    return (d?.results || []).slice(0, count).map(w => {
      const doi = String(w.doi || "").replace(/^https?:\/\/doi\.org\//i, "");
      return {
        title: stripTags(w.title || w.display_name || ""),
        authors: (w.authorships || []).map(a => a?.author?.display_name).filter(Boolean).slice(0, 8),
        year: Number(w.publication_year) || null,
        venue: String(w.primary_location?.source?.display_name || ""),
        citations: Number(w.cited_by_count) || 0,
        doi,
        url: doi ? `https://doi.org/${doi}` : String(w.primary_location?.landing_page_url || w.id || ""),
        pdfUrl: String(w.open_access?.oa_url || ""),
        abstract: reconstructOpenAlexAbstract(w.abstract_inverted_index).slice(0, 320),
        source: "OpenAlex",
        authorityTier: "broker_academic",
      };
    }).filter(x => x.title);
  }

  async function fetchCrossrefPapers(query, count = 5, yearFrom = 0) {
    await throttleHost("api.crossref.org");
    const filter = yearFrom > 1900 ? `&filter=from-pub-date:${yearFrom}-01-01` : "";
    const url = `https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(query)}&rows=${count}&mailto=research@findex.local${filter}&select=DOI,title,author,published,container-title,is-referenced-by-count,URL,abstract`;
    const r = await fetch(url, { headers: POLITE_UA, cache: "no-store", signal: AbortSignal.timeout(9500) });
    if (!r.ok) return [];
    const d = await r.json().catch(() => null);
    return (d?.message?.items || []).slice(0, count).map(w => {
      const doi = String(w.DOI || "");
      const yr = Number(w.published?.["date-parts"]?.[0]?.[0]) || null;
      return {
        title: stripTags(Array.isArray(w.title) ? w.title[0] : (w.title || "")),
        authors: (w.author || []).map(a => [a.given, a.family].filter(Boolean).join(" ")).filter(Boolean).slice(0, 8),
        year: yr,
        venue: String(Array.isArray(w["container-title"]) ? w["container-title"][0] : (w["container-title"] || "")),
        citations: Number(w["is-referenced-by-count"]) || 0,
        doi,
        url: doi ? `https://doi.org/${doi}` : String(w.URL || ""),
        abstract: stripTags(w.abstract || "").slice(0, 320),
        source: "Crossref",
        authorityTier: "broker_academic",
      };
    }).filter(x => x.title);
  }

  async function fetchSemanticScholarByok(query, count, apiKey) {
    if (!apiKey) return [];
    const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&limit=${count}&fields=title,authors,year,venue,citationCount,externalIds,url,abstract`;
    const r = await fetch(url, { headers: { ...POLITE_UA, "x-api-key": apiKey }, cache: "no-store", signal: AbortSignal.timeout(9000) });
    if (!r.ok) return [];
    const d = await r.json().catch(() => null);
    return (d?.data || []).slice(0, count).map(w => ({
      title: String(w.title || "").trim(),
      authors: (w.authors || []).map(a => a.name).filter(Boolean).slice(0, 8),
      year: Number(w.year) || null,
      venue: String(w.venue || ""),
      citations: Number(w.citationCount) || 0,
      doi: String(w.externalIds?.DOI || ""),
      arxivId: String(w.externalIds?.ArXiv || ""),
      url: String(w.url || ""),
      abstract: String(w.abstract || "").slice(0, 320),
      source: "Semantic Scholar",
      authorityTier: "broker_academic",
    })).filter(x => x.title);
  }

  function isWorkingPaperRecord(rec) {
    const venue = String(rec?.venue || "");
    const doi = String(rec?.doi || "");
    return !venue || /\b(?:ssrn|nber|working\s*paper|preprint|arxiv|cepr|imf\s*working|bis\s*working)\b/i.test(venue) || /^(?:10\.3386|10\.2139|10\.48550)\//i.test(doi);
  }

  async function fetchPaperByDoi(doi) {
    const clean = String(doi || "").replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "").trim();
    if (!clean) return [];
    const [oaRes, crRes] = await Promise.allSettled([
      (async () => {
        await throttleHost("api.openalex.org");
        const r = await fetch(`https://api.openalex.org/works/https://doi.org/${encodeURIComponent(clean)}?mailto=research@findex.local&select=id,doi,title,display_name,publication_year,cited_by_count,authorships,primary_location,open_access,abstract_inverted_index`, { headers: POLITE_UA, cache: "no-store", signal: AbortSignal.timeout(9000) });
        if (!r.ok) return null;
        const w = await r.json().catch(() => null);
        if (!w || (!w.title && !w.display_name)) return null;
        const dStr = String(w.doi || clean).replace(/^https?:\/\/doi\.org\//i, "");
        return {
          title: stripTags(w.title || w.display_name || ""),
          authors: (w.authorships || []).map(a => a?.author?.display_name).filter(Boolean).slice(0, 8),
          year: Number(w.publication_year) || null,
          venue: String(w.primary_location?.source?.display_name || ""),
          citations: Number(w.cited_by_count) || 0,
          doi: dStr,
          url: `https://doi.org/${dStr}`,
          pdfUrl: String(w.open_access?.oa_url || ""),
          abstract: reconstructOpenAlexAbstract(w.abstract_inverted_index).slice(0, 320),
          source: "OpenAlex",
          authorityTier: "broker_academic",
        };
      })(),
      (async () => {
        await throttleHost("api.crossref.org");
        const r = await fetch(`https://api.crossref.org/works/${encodeURIComponent(clean)}?mailto=research@findex.local`, { headers: POLITE_UA, cache: "no-store", signal: AbortSignal.timeout(9000) });
        if (!r.ok) return null;
        const w = (await r.json().catch(() => null))?.message;
        if (!w) return null;
        const dStr = String(w.DOI || clean);
        return {
          title: stripTags(Array.isArray(w.title) ? w.title[0] : (w.title || "")),
          authors: (w.author || []).map(a => [a.given, a.family].filter(Boolean).join(" ")).filter(Boolean).slice(0, 8),
          year: Number(w.published?.["date-parts"]?.[0]?.[0]) || null,
          venue: String(Array.isArray(w["container-title"]) ? w["container-title"][0] : (w["container-title"] || "")),
          citations: Number(w["is-referenced-by-count"]) || 0,
          doi: dStr,
          url: `https://doi.org/${dStr}`,
          abstract: stripTags(w.abstract || "").slice(0, 320),
          source: "Crossref",
          authorityTier: "broker_academic",
        };
      })(),
    ]);
    const out = [];
    if (oaRes.status === "fulfilled" && oaRes.value) out.push({ provider: "OpenAlex", items: [oaRes.value] });
    if (crRes.status === "fulfilled" && crRes.value) out.push({ provider: "Crossref", items: [crRes.value] });
    return out;
  }

  async function loadPapers(queryOrOpts, countArg = 6, optsArg = {}) {
    const isObj = queryOrOpts && typeof queryOrOpts === "object";
    const rawQ = String(isObj ? (queryOrOpts.query ?? queryOrOpts.q ?? "") : (queryOrOpts ?? "")).trim();
    if (!rawQ) throw Error("papers 需要非空研究检索词 query。");
    const opts = isObj ? queryOrOpts : (optsArg || {});
    const n = Math.max(1, Math.min(12, Math.trunc(Number(isObj ? (queryOrOpts.count ?? queryOrOpts.limit ?? 6) : countArg) || 6)));
    const yearFrom = Math.trunc(Number(opts.yearFrom) || 0);
    const domain = String(opts.domain || "finance").toLowerCase();
    const sort = String(opts.sort || "relevance").toLowerCase();
    const includePreprints = opts.includePreprints !== false;
    const keys = getSearchKeys(opts.keys || opts.byokKeys);
    const cacheKey = `${rawQ.toLowerCase()}|${n}|${yearFrom}|${domain}|${sort}|${includePreprints ? 1 : 0}|${keys.s2 ? 1 : 0}`;
    if (!opts.fresh) {
      const cached = papersCache.get(cacheKey);
      if (cached) return { ...cached, cacheHit: true };
    }

    const doiMatch = /^(?:https?:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/\S+)$/i.exec(rawQ);
    let buckets;
    if (doiMatch) {
      buckets = await fetchPaperByDoi(doiMatch[1]);
    } else {
      const fetchLimit = Math.min(10, Math.max(n + 3, 6));
      const tasks = [
        includePreprints ? fetchArxivPapers(rawQ, Math.min(n, 6), domain).then(items => ({ provider: "arXiv", items })) : Promise.resolve({ provider: "arXiv", items: [] }),
        fetchOpenAlexPapers(rawQ, fetchLimit, yearFrom).then(items => ({ provider: "OpenAlex", items })),
        fetchCrossrefPapers(rawQ, fetchLimit, yearFrom).then(items => ({ provider: "Crossref", items })),
        ...(keys.s2 ? [fetchSemanticScholarByok(rawQ, Math.min(n, 6), keys.s2).then(items => ({ provider: "Semantic Scholar", items }))] : []),
      ];
      const settled = await Promise.allSettled(tasks);
      buckets = settled.filter(s => s.status === "fulfilled" && s.value?.items?.length).map(s => s.value);
    }

    const providersUsed = [];
    const byKey = new Map();
    for (const b of buckets) {
      if (!providersUsed.includes(b.provider)) providersUsed.push(b.provider);
      for (const p of b.items) {
        if (yearFrom > 1900 && p.year && p.year < yearFrom) continue;
        const normTitle = p.title.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, "").slice(0, 72);
        const key = p.doi ? `doi:${p.doi.toLowerCase()}` : p.arxivId ? `arxiv:${p.arxivId.toLowerCase()}` : `t:${normTitle}`;
        const existing = byKey.get(key) || [...byKey.values()].find(k => normTitle && k._nt === normTitle);
        if (existing) {
          if ((p.citations || 0) > (existing.citations || 0)) existing.citations = p.citations;
          // Peer-reviewed published journal record supersedes working-paper DOI/venue (NBER/SSRN/arXiv)
          const upgradeToJournal = isWorkingPaperRecord(existing) && !isWorkingPaperRecord(p);
          if (upgradeToJournal) {
            if (p.doi) existing.doi = p.doi;
            if (p.url) existing.url = p.url;
            if (p.venue) existing.venue = p.venue;
            if (p.year) existing.year = p.year;
            if (p.authors?.length >= (existing.authors?.length || 0)) existing.authors = p.authors;
          } else {
            if (!existing.doi && p.doi) existing.doi = p.doi;
            if (!existing.venue && p.venue) existing.venue = p.venue;
          }
          if (!existing.arxivId && p.arxivId) existing.arxivId = p.arxivId;
          if (!existing.pdfUrl && p.pdfUrl) existing.pdfUrl = p.pdfUrl;
          if (!existing.abstract && p.abstract) existing.abstract = p.abstract;
          if (!existing.sources.includes(p.source)) existing.sources.push(p.source);
        } else {
          byKey.set(key, { ...p, sources: [p.source], _nt: normTitle });
        }
      }
    }
    const items = [...byKey.values()]
      .sort((a, b) => {
        if (sort === "cited") return (b.citations || 0) - (a.citations || 0);
        if (sort === "year" || sort === "recent") return (b.year || 0) - (a.year || 0) || (b.citations || 0) - (a.citations || 0);
        const scoreOf = x => ((x.citations || 0) > 0 ? Math.log10(1 + x.citations) : 0) + (!isWorkingPaperRecord(x) ? 0.35 : 0) + (x.arxivId ? 0.25 : 0);
        return scoreOf(b) - scoreOf(a);
      })
      .slice(0, n)
      .map(({ _nt, ...rest }) => ({
        ...rest,
        citedByCount: rest.citations ?? null,
        ...(rest.pdfUrl ? { oaUrl: rest.pdfUrl } : {}),
        ...(rest.venue ? { journal: rest.venue } : {}),
        bibtex: buildPaperBibtex(rest),
      }));

    const out = {
      query: rawQ,
      providersUsed,
      fetchedAt: new Date().toISOString(),
      cacheHit: false,
      count: items.length,
      items,
    };
    if (items.length) papersCache.set(cacheKey, out);
    return out;
  }

  async function papers(queryOrOpts, count = 6, opts = {}) {
    if (globalThis.navigator?.onLine === false) return { items: [], count: 0, error: "当前处于离线状态" };
    const isObj = queryOrOpts && typeof queryOrOpts === "object";
    const q = String(isObj ? (queryOrOpts.query ?? queryOrOpts.q ?? "") : (queryOrOpts ?? ""));
    const cnt = isObj ? (queryOrOpts.count ?? queryOrOpts.limit ?? 6) : count;
    const o = isObj ? queryOrOpts : (opts || {});
    const sp = new URLSearchParams({ q, count: String(cnt) });
    if (o.yearFrom) sp.set("yearFrom", String(o.yearFrom));
    if (o.domain) sp.set("domain", String(o.domain));
    if (o.sort) sp.set("sort", String(o.sort));
    if (o.includePreprints === false) sp.set("preprints", "0");
    const local = await localApiJson(`/api/papers?${sp.toString()}`, 18000, getSearchHeaders(o.keys));
    if (local?.ok && Array.isArray(local.data?.items)) return local.data;
    return loadPapers(queryOrOpts, count, opts);
  }

  /* ==================== CAT 7: HARDENED DEEP URL & HTML TABLE READER ==================== */
  async function loadFetchUrl(rawUrlOrOpts, maxCharsArg, optsArg = {}) {
    const isObj = rawUrlOrOpts && typeof rawUrlOrOpts === "object";
    let curUrl = String(isObj ? (rawUrlOrOpts.url ?? "") : (rawUrlOrOpts ?? "")).trim();
    const opts = isObj ? rawUrlOrOpts : (optsArg || {});
    const rawMax = isObj ? rawUrlOrOpts.maxChars : maxCharsArg;
    if (!isSafePublicUrl(curUrl)) throw Error("fetch_url 仅允许访问公开的 HTTP/HTTPS 域名地址（禁止内网/本机地址）。");
    const limit = Math.max(800, Math.min(28000, Math.trunc(Number(rawMax) || 6000)));
    const offset = Math.max(0, Math.trunc(Number(opts?.offset) || 0));
    const searchQ = String(opts?.search || "").trim();
    const sectionArg = opts?.section != null && opts?.section !== "" ? String(opts.section).trim() : "";
    const mode = String(opts?.mode || "auto").toLowerCase().trim();
    const allowJina = Boolean(opts?.jinaFallback || opts?.allowJinaFallback || mode === "jina");
    const validateHost = typeof opts?.validateHost === "function" ? opts.validateHost : null;
    const keys = getSearchKeys(opts?.keys || opts?.byokKeys);
    const canon = canonicalizeUrl(curUrl);
    const cacheKey = `${canon}|${mode === "jina" ? "jina" : "direct"}`;

    let doc = !opts?.fresh ? docFetchCache.get(cacheKey) : null;
    let cacheHit = Boolean(doc);
    if (!doc) {
      if (validateHost) await validateHost(new URL(curUrl).hostname);
      let r = null;
      const MAX_HOPS = 4;
      for (let hop = 0; hop <= MAX_HOPS; hop++) {
        await throttleHost(curUrl);
        const headers = /sec\.gov/i.test(curUrl)
          ? { ...SEC_UA, Accept: "text/html,application/json,text/plain,*/*" }
          : /(?:wikipedia\.org|wikidata\.org|arxiv\.org)/i.test(curUrl)
            ? { ...POLITE_UA, Accept: "text/html,application/xhtml+xml,text/plain,*/*" }
            : { ...WEB_UA, Accept: "text/html,application/xhtml+xml,text/plain,text/csv,*/*" };
        r = await fetch(curUrl, { headers, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(12000) });
        if (r.status >= 300 && r.status < 400) {
          const loc = r.headers.get("location");
          if (!loc) break;
          if (hop >= MAX_HOPS) throw Error("目标页面重定向次数过多，已停止抓取。");
          let nextUrl;
          try { nextUrl = new URL(loc, curUrl).href; }
          catch { throw Error("目标跳转地址无效。"); }
          if (!isSafePublicUrl(nextUrl)) throw Error("目标跳转地址不满足公开域名安全限制。");
          if (validateHost) await validateHost(new URL(nextUrl).hostname);
          curUrl = nextUrl;
          continue;
        }
        break;
      }
      if (!r) throw Error("网页请求未返回响应。");
      if (r.url && !isSafePublicUrl(r.url)) throw Error("目标跳转地址不满足公开域名安全限制。");
      const ct = String(r.headers.get("content-type") || "").toLowerCase();
      const buf = new Uint8Array(await r.arrayBuffer());
      const slice = buf.byteLength > 3 * 1024 * 1024 ? buf.subarray(0, 3 * 1024 * 1024) : buf;
      const rawText = decodeBytes(slice, ct);
      const isHtml = ct.includes("html") || /<!doctype\s+html|<html\b|<body\b/i.test(rawText.slice(0, 800));
      const parsed = isHtml
        ? parseHtmlDocument(rawText)
        : { title: "", publishedDate: "", outline: [], extractedTables: [], text: rawText.trim() };

      const botWallStatus = r.status === 403 || r.status === 429 || r.status === 503;
      const botWallChallenge = parsed.text.length < 400 && /(?:captcha|verify you are human|just a moment|cloudflare|access denied|attention required|bot detection|人机验证)/i.test(rawText);
      const botWall = botWallStatus || botWallChallenge;
      if (!r.ok && !botWall) throw Error(`页面请求失败（HTTP ${r.status}）`);
      if (botWall) {
        return {
          url: curUrl,
          status: r.status,
          botWall: true,
          fetchedAt: new Date().toISOString(),
          cacheHit: false,
          totalChars: parsed.text.length,
          error: `目标站点返回访问限制或反爬验证（HTTP ${r.status}），已停止抓取（不绕过人机验证）。`,
          text: parsed.text.slice(0, 600),
        };
      }

      // Opt-in r.jina.ai SPA reader strictly for clean HTTP-200 JS-empty public SPAs (never for bot-wall/CAPTCHA)
      let readerMethod = "direct";
      let finalParsed = parsed;
      const isEmptySpaShell = isHtml && parsed.text.length < 400 && /<div[^>]+id=["'](?:app|root|__next|__nuxt)["']/i.test(rawText);
      if (allowJina && (mode === "jina" || isEmptySpaShell) && isSafePublicUrl(curUrl)) {
        try {
          await throttleHost("r.jina.ai");
          const jHeaders = { ...POLITE_UA, Accept: "text/plain", ...(keys.jina ? { Authorization: "Bearer " + keys.jina } : {}) };
          const jr = await fetch(`https://r.jina.ai/${curUrl}`, { headers: jHeaders, cache: "no-store", signal: AbortSignal.timeout(12000) });
          if (jr.ok) {
            const jTxt = (await jr.text()).trim();
            if (jTxt.length > finalParsed.text.length) {
              finalParsed = { ...finalParsed, text: jTxt };
              readerMethod = "jina_markdown";
            }
          }
        } catch {}
      }

      doc = {
        url: curUrl,
        status: r.status,
        title: finalParsed.title,
        publishedDate: finalParsed.publishedDate,
        outline: finalParsed.outline,
        extractedTables: finalParsed.extractedTables,
        fullText: finalParsed.text,
        readerMethod,
      };
      docFetchCache.set(cacheKey, doc);
    }

    const full = doc.fullText;
    if (mode === "outline") {
      return {
        url: doc.url, status: doc.status,
        ...(doc.title ? { title: doc.title } : {}),
        ...(doc.publishedDate ? { publishedDate: doc.publishedDate } : {}),
        fetchedAt: new Date().toISOString(), cacheHit, readerMethod: doc.readerMethod,
        totalChars: full.length,
        outline: doc.outline,
        extractedTables: doc.extractedTables.slice(0, 5),
        tables: doc.extractedTables.slice(0, 5),
        text: full.slice(0, Math.min(limit, 1500)),
      };
    }
    if (mode === "tables") {
      const tbls = doc.extractedTables.slice(0, 12);
      const md = tbls.map(t => `### ${t.title} (${t.rowsCount}x${t.colsCount})\n${t.markdown}`).join("\n\n").slice(offset, offset + limit);
      return {
        url: doc.url, status: doc.status,
        ...(doc.title ? { title: doc.title } : {}),
        fetchedAt: new Date().toISOString(), cacheHit, readerMethod: doc.readerMethod,
        totalChars: full.length,
        extractedTables: tbls,
        tables: tbls,
        text: md,
      };
    }

    let text, matchedSnippets = null, totalMatchChars = null, sectionRange = null;
    if (sectionArg && doc.outline.length) {
      const idxNum = /^\d+$/.test(sectionArg) ? Number(sectionArg) : -1;
      const targetH = idxNum >= 0
        ? doc.outline[idxNum]
        : doc.outline.find(h => h.heading.toLowerCase().includes(sectionArg.toLowerCase()));
      if (targetH) {
        const nextH = doc.outline.find(h => h.index > targetH.index && h.level <= targetH.level);
        const endChar = nextH ? nextH.charOffset : full.length;
        const secBody = full.slice(targetH.charOffset, endChar);
        sectionRange = { heading: targetH.heading, start: targetH.charOffset, end: endChar, chars: secBody.length };
        text = secBody.slice(offset, offset + limit);
      }
    }
    if (text == null && searchQ) {
      const phrase = searchQ.toLowerCase();
      const terms = searchQ.split(/[\s,，、|]+/).map(t => t.toLowerCase()).filter(t => t.length >= 2 || /[\u4e00-\u9fff]/.test(t)).slice(0, 8);
      const effTerms = terms.length ? terms : [phrase];
      const lines = full.split("\n");
      const scored = [];
      const seen = new Set();
      for (let i = 0; i < lines.length; i++) {
        const low = lines[i].toLowerCase();
        const exactPhrase = phrase.length >= 3 && low.includes(phrase);
        let hitsCount = 0;
        for (const t of effTerms) if (low.includes(t)) hitsCount++;
        if (exactPhrase || hitsCount > 0) {
          const from = Math.max(0, i - 2), to = Math.min(lines.length - 1, i + 3);
          const key = `${from}-${to}`;
          if (!seen.has(key)) {
            seen.add(key);
            const score = (exactPhrase ? 100 : 0) + hitsCount * 10;
            scored.push({ score, idx: i, snippet: `[行 ${from + 1}-${to + 1}]\n` + lines.slice(from, to + 1).join("\n") });
          }
        }
      }
      scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
      matchedSnippets = scored.length;
      if (scored.length) {
        const joined = scored.map(x => x.snippet).join("\n---\n");
        totalMatchChars = joined.length;
        text = joined.slice(offset, offset + limit);
      } else {
        text = full.slice(offset, offset + limit);
      }
    } else if (text == null) {
      text = full.slice(offset, offset + limit);
    }

    const effectiveTotal = sectionRange ? sectionRange.chars : (totalMatchChars != null ? totalMatchChars : full.length);
    const isTrunc = offset + limit < effectiveTotal;
    const topTables = doc.extractedTables.slice(0, 5);
    return {
      url: doc.url,
      status: doc.status,
      ...(doc.title ? { title: doc.title } : {}),
      ...(doc.publishedDate ? { publishedDate: doc.publishedDate } : {}),
      fetchedAt: new Date().toISOString(),
      cacheHit,
      readerMethod: doc.readerMethod,
      totalChars: full.length,
      offset,
      ...(sectionRange ? { sectionRange } : {}),
      ...(matchedSnippets != null ? { matchedSnippets, ...(totalMatchChars != null ? { totalMatchChars } : {}) } : {}),
      truncated: isTrunc,
      ...(isTrunc ? { nextOffset: offset + limit } : {}),
      outline: doc.outline.slice(0, 40),
      extractedTables: topTables,
      tables: topTables,
      text,
    };
  }

  async function fetchUrl(rawUrlOrOpts, maxChars, opts = {}) {
    if (globalThis.navigator?.onLine === false) throw Error("当前处于离线状态，无法抓取网页。");
    const isObj = rawUrlOrOpts && typeof rawUrlOrOpts === "object";
    const rawUrl = String(isObj ? (rawUrlOrOpts.url ?? "") : (rawUrlOrOpts ?? ""));
    const o = isObj ? rawUrlOrOpts : (opts || {});
    const lim = isObj ? (rawUrlOrOpts.maxChars ?? 6000) : (maxChars ?? 6000);
    const sp = new URLSearchParams({ url: rawUrl, maxChars: String(lim) });
    if (o.offset) sp.set("offset", String(o.offset));
    if (o.search) sp.set("search", String(o.search));
    if (o.section != null && o.section !== "") sp.set("section", String(o.section));
    if (o.mode) sp.set("mode", String(o.mode));
    if (o.jinaFallback || o.allowJinaFallback) sp.set("jinaFallback", "1");
    const local = await localApiJson(`/api/web/fetch?${sp.toString()}`, 18000, getSearchHeaders(o.keys || o.byokKeys));
    if (local?.ok && local.data?.text != null) return local.data;
    if (local && !local.ok && local.error) throw Error(local.error);
    return loadFetchUrl(rawUrlOrOpts, lim, o);
  }

  /* ==================== UPGRADED MACRO ENGINE (10+ CN SERIES + CFETS + COMPACT FRED + WORLD BANK) ==================== */
  const EM_MACRO_MAP = {
    cn_cpi: { report: "RPT_ECONOMY_CPI", sort: "REPORT_DATE", name: "中国居民消费价格指数 (CPI)", map: r => ({ period: r.TIME || String(r.REPORT_DATE || "").slice(0, 7), yoyPct: r.NATIONAL_SAME, momPct: r.NATIONAL_SEQUENTIAL, ytdPct: r.NATIONAL_ACCUMULATE }) },
    cn_ppi: { report: "RPT_ECONOMY_PPI", sort: "REPORT_DATE", name: "中国工业生产者出厂价格指数 (PPI)", map: r => ({ period: r.TIME || String(r.REPORT_DATE || "").slice(0, 7), yoyPct: r.BASE_SAME, ytdPct: r.BASE_ACCUMULATE }) },
    cn_gdp: { report: "RPT_ECONOMY_GDP", sort: "REPORT_DATE", name: "中国国内生产总值 (GDP)", map: r => ({ period: r.TIME || String(r.REPORT_DATE || "").slice(0, 10), gdpYi: r.DOMESTICL_PRODUCT_BASE, yoyPct: r.SUM_SAME, primaryYi: r.FIRST_PRODUCT_BASE, secondaryYi: r.SECOND_PRODUCT_BASE, tertiaryYi: r.THIRD_PRODUCT_BASE }) },
    cn_pmi: { report: "RPT_ECONOMY_PMI", sort: "REPORT_DATE", name: "中国采购经理指数 (PMI)", map: r => ({ period: r.TIME || String(r.REPORT_DATE || "").slice(0, 7), manufacturingPmi: r.MAKE_INDEX, nonManufacturingPmi: r.NMAKE_INDEX }) },
    cn_m2: { report: "RPT_ECONOMY_CURRENCY_SUPPLY", sort: "REPORT_DATE", name: "中国货币供应量 (M2/M1)", map: r => ({ period: r.TIME || String(r.REPORT_DATE || "").slice(0, 7), m2Yi: r.BASIC_CURRENCY, m2YoYPct: r.BASIC_CURRENCY_SAME, m1Yi: r.CURRENCY, m1YoYPct: r.CURRENCY_SAME }) },
    cn_retail: { report: "RPT_ECONOMY_TOTAL_RETAIL", sort: "REPORT_DATE", name: "中国社会消费品零售总额", map: r => ({ period: r.TIME || String(r.REPORT_DATE || "").slice(0, 7), retailYi: r.RETAIL_TOTAL, yoyPct: r.RETAIL_TOTAL_SAME, ytdYi: r.RETAIL_TOTAL_ACCUMULATE, ytdYoYPct: r.RETAIL_ACCUMULATE_SAME }) },
    cn_customs: { report: "RPT_ECONOMY_CUSTOMS", sort: "REPORT_DATE", name: "中国海关进出口总值", map: r => ({ period: r.TIME || String(r.REPORT_DATE || "").slice(0, 7), exportUsdWan: r.EXIT_BASE, exportYoYPct: r.EXIT_BASE_SAME, importUsdWan: r.IMPORT_BASE, importYoYPct: r.IMPORT_BASE_SAME }) },
    cn_rmb_loan: { report: "RPT_ECONOMY_RMB_LOAN", sort: "REPORT_DATE", name: "中国新增人民币贷款", map: r => ({ period: r.TIME || String(r.REPORT_DATE || "").slice(0, 7), newRmbLoanYi: r.RMB_LOAN, yoyPct: r.RMB_LOAN_SAME, ytdYi: r.RMB_LOAN_ACCUMULATE, ytdYoYPct: r.RMB_LOAN_ACCUMULATE_SAME }) },
    cn_lpr: { report: "RPTA_WEB_RATE", sort: "TRADE_DATE", name: "中国贷款市场报价利率 (LPR)", map: r => ({ period: String(r.TRADE_DATE || "").slice(0, 10), lpr1yPct: r.LPR1Y, lpr5yPct: r.LPR5Y }) },
  };
  const FRED_ALIAS = { us_cpi: "CPIAUCSL", us_core_cpi: "CPILFESL", us_10y: "DGS10", us_2y: "DGS2", us_real10y: "DFII10", us_fedfunds: "FEDFUNDS", us_unrate: "UNRATE", us_gdp: "GDP", us_pce: "PCEPI" };

  async function loadMacro(indicators, count = 6) {
    const list = (Array.isArray(indicators) ? indicators : [indicators]).map(s => String(s || "").trim()).filter(Boolean).slice(0, 8);
    if (!list.length) throw Error("macro 需要至少 1 个指标标识（如 cn_gdp/cn_cpi/cn_ppi/cn_pmi/cn_m2/cn_retail/cn_customs/cn_rmb_loan/cn_lpr/cn_shibor/cn_dr007/cn_fx_parity/us_cpi/us_10y/us_fedfunds/us_unrate 或 FRED 代码）。");
    const n = Math.max(1, Math.min(24, Math.trunc(Number(count) || 6)));
    const cacheKey = `${list.map(s => s.toLowerCase()).join(",")}|${n}`;
    const cached = macroCache.get(cacheKey);
    if (cached) return { ...cached, cacheHit: true };

    let cfetsPromise = null;
    const getCfets = () => {
      if (!cfetsPromise) cfetsPromise = fetchCfetsMoneyMarket().catch(() => null);
      return cfetsPromise;
    };

    const items = await Promise.all(list.map(async raw => {
      const low = raw.toLowerCase();
      if (low === "cn_shibor" || low === "cn_dr007" || low === "cn_fr007" || low === "cn_fx_parity") {
        const cf = await getCfets();
        if (!cf) return { indicator: low, error: "CFETS 实时利率接口暂不可用" };
        if (low === "cn_shibor" && cf.shibor) return { indicator: low, name: "上海银行间同业拆放利率 (Shibor)", source: cf.source, latest: cf.shibor };
        if (low === "cn_dr007" && cf.dr) return { indicator: low, name: "银行间存款类机构回购定盘利率 (FDR/DR007)", source: cf.source, latest: cf.dr };
        if (low === "cn_fr007" && cf.fr) return { indicator: low, name: "银行间回购定盘利率 (FR007)", source: cf.source, latest: cf.fr };
        if (low === "cn_fx_parity" && cf.fxParity) return { indicator: low, name: "人民币汇率中间价 (CFETS)", source: cf.source, latest: cf.fxParity };
        return { indicator: low, error: "暂未获取到最新 CFETS 数据" };
      }
      if (Object.hasOwn(EM_MACRO_MAP, low)) {
        const spec = EM_MACRO_MAP[low];
        await throttleHost("datacenter-web.eastmoney.com");
        const url = `https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=${spec.report}&columns=ALL&pageNumber=1&pageSize=${n}&sortColumns=${spec.sort || "REPORT_DATE"}&sortTypes=-1`;
        const d = await json(url, 9000);
        const rows = (d?.result?.data || []).map(spec.map);
        return rows.length
          ? { indicator: low, name: spec.name, source: "国家统计局/央行 via 东方财富数据中心（实时联网）", url, latest: rows[0], series: rows }
          : { indicator: low, name: spec.name, error: "暂未获取到最新数据" };
      }
      if (/^wb:[a-z]{2,3}:[a-z0-9._]+$/i.test(raw)) {
        const [, iso, ind] = raw.split(":");
        await throttleHost("api.worldbank.org");
        const url = `https://api.worldbank.org/v2/country/${encodeURIComponent(iso.toUpperCase())}/indicator/${encodeURIComponent(ind)}?format=json&per_page=${Math.max(n, 8)}`;
        const d = await json(url, 9500);
        const arr = Array.isArray(d?.[1]) ? d[1].filter(x => x && x.value != null).slice(0, n) : [];
        const rows = arr.map(x => ({ period: x.date, value: Number(Number(x.value).toFixed(4)) }));
        return rows.length
          ? { indicator: raw, name: arr[0]?.indicator?.value || ind, country: arr[0]?.country?.value || iso, source: "World Bank Open Data（实时联网）", url, latest: rows[0], series: rows }
          : { indicator: raw, error: "World Bank 未返回有效数据" };
      }
      const fredId = FRED_ALIAS[low] || (/^[A-Z][A-Z0-9_]{1,24}$/.test(raw) ? raw : "");
      if (fredId) {
        const lookbackYears = /GDP|ANNUAL/i.test(fredId) ? Math.max(6, Math.ceil(n / 4) + 2) : Math.max(3, Math.ceil(n / 12) + 2);
        const cosd = fmtDateOffset(-lookbackYears * 365);
        const compactUrl = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${encodeURIComponent(fredId)}&cosd=${cosd}`;
        const fullUrl = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${encodeURIComponent(fredId)}`;
        try {
          await throttleHost("fred.stlouisfed.org");
          let url = compactUrl;
          let r = await fetch(url, { headers: POLITE_UA, cache: "no-store", signal: AbortSignal.timeout(9500) });
          let csv = r.ok ? await r.text() : "";
          const parsePts = txt => txt.trim().split(/\r?\n/).slice(1).map(l => l.split(",")).filter(p => p.length >= 2 && p[1] !== "." && Number.isFinite(Number(p[1]))).map(p => ({ date: p[0].trim(), value: Number(p[1]) }));
          let pts = parsePts(csv);
          if (!pts.length) {
            url = fullUrl;
            r = await fetch(url, { headers: POLITE_UA, cache: "no-store", signal: AbortSignal.timeout(9500) });
            if (!r.ok) return { indicator: raw, fredId, error: `FRED HTTP ${r.status}` };
            pts = parsePts(await r.text());
          }
          if (!pts.length) return { indicator: raw, fredId, error: "FRED 未返回有效观测值" };
          const tail = pts.slice(-n).reverse();
          let yoyPct = null;
          if (pts.length > 13 && (fredId === "CPIAUCSL" || fredId === "CPILFESL" || fredId === "PCEPI")) {
            const latest = pts.at(-1), yrAgo = pts.at(-13);
            if (latest && yrAgo && yrAgo.value > 0) yoyPct = Number((((latest.value / yrAgo.value) - 1) * 100).toFixed(2));
          }
          return { indicator: raw, fredId, source: "Federal Reserve Economic Data (FRED 实时联网)", url, latest: { ...tail[0], ...(yoyPct != null ? { yoyPct } : {}) }, series: tail };
        } catch (e) { return { indicator: raw, fredId, error: e.message || "FRED 请求超时" }; }
      }
      return { indicator: raw, error: "未识别的宏观指标（支持 cn_gdp/cn_cpi/cn_ppi/cn_pmi/cn_m2/cn_retail/cn_customs/cn_rmb_loan/cn_lpr/cn_shibor/cn_dr007/cn_fx_parity、us_cpi/us_10y/us_fedfunds/us_unrate/us_gdp、FRED 代码或 wb:ISO3:INDICATOR）" };
    }));
    const out = { fetchedAt: new Date().toISOString(), cacheHit: false, items };
    if (items.some(x => x.latest)) macroCache.set(cacheKey, out);
    return out;
  }

  async function getMacro(indicators, count = 6) {
    if (globalThis.navigator?.onLine === false) return { items: [], error: "当前处于离线状态" };
    const list = Array.isArray(indicators) ? indicators.join(",") : String(indicators || "");
    const local = await localApiJson(`/api/macro?ids=${encodeURIComponent(list)}&count=${count}`, 16000);
    if (local?.ok && Array.isArray(local.data?.items)) return local.data;
    return loadMacro(indicators, count);
  }

  /* ==================== LIVE MARKET INTELLIGENCE (PEERS / VALUATION PERCENTILES / FLOW / MARGIN / TECHNICALS) ==================== */
  const intelCache = new Map();
  const EM_HEADERS = { ...WEB_UA, Referer: "https://quote.eastmoney.com/" };

  async function emJson(url, timeout = 9500) {
    try {
      const r = await fetch(url, { headers: EM_HEADERS, cache: "no-store", signal: AbortSignal.timeout(timeout) });
      return r.ok ? await r.json() : null;
    } catch { return null; }
  }

  function computeTechnicalSummary(candles) {
    if (!Array.isArray(candles) || candles.length < 22) return null;
    const r2 = v => Number.isFinite(v) ? Number(v.toFixed(2)) : null;
    const r3 = v => Number.isFinite(v) ? Number(v.toFixed(3)) : null;
    const prices = candles.map(c => ({
      date: c.date,
      open: Number(c.open ?? c.close),
      high: Number(c.high ?? c.close),
      low: Number(c.low ?? c.close),
      close: Number(c.close),
      volume: Number(c.volume ?? 0),
    })).filter(p => Number.isFinite(p.close) && p.close > 0);
    if (prices.length < 22) return null;
    const last = prices.at(-1);
    const FT = globalThis.FinTechnical;
    const safeSeries = (spec) => {
      if (!FT?.series) return null;
      try { return FT.series(spec, prices); } catch { return null; }
    };
    const lastVal = (arr) => {
      if (!arr) return null;
      for (let i = arr.length - 1; i >= 0; i--) if (Number.isFinite(arr[i])) return arr[i];
      return null;
    };
    const closes = prices.map(p => p.close);
    const smaFallback = n => closes.length >= n ? closes.slice(-n).reduce((s, v) => s + v, 0) / n : null;
    const ma5 = lastVal(safeSeries({ id: "ma", n: 5 })) ?? smaFallback(5);
    const ma10 = lastVal(safeSeries({ id: "ma", n: 10 })) ?? smaFallback(10);
    const ma20 = lastVal(safeSeries({ id: "ma", n: 20 })) ?? smaFallback(20);
    const ma60 = closes.length >= 60 ? (lastVal(safeSeries({ id: "ma", n: 60 })) ?? smaFallback(60)) : null;
    let trendAlignment = "震荡整理";
    if (ma5 != null && ma10 != null && ma20 != null) {
      if (last.close > ma5 && ma5 > ma10 && ma10 > ma20 && (ma60 == null || ma20 > ma60)) trendAlignment = "多头排列";
      else if (last.close < ma5 && ma5 < ma10 && ma10 < ma20 && (ma60 == null || ma20 < ma60)) trendAlignment = "空头排列";
      else if (last.close > ma20 && ma5 > ma20) trendAlignment = "偏强震荡(站上MA20)";
      else if (last.close < ma20 && ma5 < ma20) trendAlignment = "偏弱震荡(位于MA20下方)";
    }
    const bias20Pct = ma20 ? ((last.close - ma20) / ma20) * 100 : null;
    const difArr = safeSeries({ id: "macd", line: "DIF", n: 9 });
    const deaArr = safeSeries({ id: "macd", line: "DEA", n: 9 });
    const histArr = safeSeries({ id: "macd", line: "柱", n: 9 });
    let macd = null;
    if (difArr && deaArr && histArr) {
      const dif = lastVal(difArr), dea = lastVal(deaArr), hist = lastVal(histArr);
      const prevDif = difArr.length >= 2 ? difArr.at(-2) : null;
      const prevDea = deaArr.length >= 2 ? deaArr.at(-2) : null;
      if (dif != null && dea != null) {
        let signal = dif >= dea ? "多头(DIF≥DEA)" : "空头(DIF<DEA)";
        if (prevDif != null && prevDea != null) {
          if (prevDif <= prevDea && dif > dea) signal = "金叉转强";
          else if (prevDif >= prevDea && dif < dea) signal = "死叉转弱";
        }
        macd = { dif: r3(dif), dea: r3(dea), hist: r3(hist), signal };
      }
    }
    const rsiVal = lastVal(safeSeries({ id: "rsi", n: 14 }));
    const rsi14 = rsiVal != null ? { value: r2(rsiVal), zone: rsiVal >= 70 ? "超买(≥70)" : rsiVal <= 30 ? "超卖(≤30)" : "中性区间" } : null;
    const bMid = lastVal(safeSeries({ id: "boll", line: "中轨", n: 20 }));
    const bUp = lastVal(safeSeries({ id: "boll", line: "上轨", n: 20 }));
    const bDn = lastVal(safeSeries({ id: "boll", line: "下轨", n: 20 }));
    const bBw = lastVal(safeSeries({ id: "boll", line: "带宽%", n: 20 }));
    const boll20 = (bMid != null && bUp != null && bDn != null)
      ? { mid: r2(bMid), upper: r2(bUp), lower: r2(bDn), bandwidthPct: r2(bBw), pctB: bUp > bDn ? r3((last.close - bDn) / (bUp - bDn)) : null }
      : null;
    const donUp = lastVal(safeSeries({ id: "don", line: "上轨", n: 20 }));
    const donDn = lastVal(safeSeries({ id: "don", line: "下轨", n: 20 }));
    const atrVal = lastVal(safeSeries({ id: "atr", line: "ATR", n: 14 }));
    const atrPct = lastVal(safeSeries({ id: "atr", line: "ATR%", n: 14 }));
    const hvVal = lastVal(safeSeries({ id: "hv", n: 20 }));
    const dd60 = closes.length >= 60 ? lastVal(safeSeries({ id: "dd", n: 60 })) : null;
    return {
      engine: FT?.series ? "FinTechnical (studio/dist/technicals.js)" : "builtin",
      asOf: last.date,
      sessionsAnalyzed: prices.length,
      close: r2(last.close),
      ma: { ma5: r2(ma5), ma10: r2(ma10), ma20: r2(ma20), ...(ma60 != null ? { ma60: r2(ma60) } : {}) },
      trendAlignment,
      ...(bias20Pct != null ? { bias20Pct: r2(bias20Pct) } : {}),
      ...(macd ? { macd } : {}),
      ...(rsi14 ? { rsi14 } : {}),
      ...(boll20 ? { boll20 } : {}),
      ...(donUp != null && donDn != null ? { donchian20: { resistance: r2(donUp), support: r2(donDn) } } : {}),
      ...(atrVal != null ? { atr14: r3(atrVal), atr14Pct: r2(atrPct) } : {}),
      ...(hvVal != null ? { hv20Pct: r2(hvVal) } : {}),
      ...(dd60 != null ? { drawdown60dPct: r2(dd60) } : {}),
    };
  }

  function percentileStats(rows, key) {
    const valid = rows.map(r => Number(r[key])).filter(v => Number.isFinite(v) && v > 0);
    if (valid.length < 20) return null;
    const current = valid[0]; // rows sorted newest-first
    const calcWindow = (arr) => {
      if (arr.length < 15) return null;
      const sorted = arr.slice().sort((a, b) => a - b);
      const q = p => sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)))];
      const below = sorted.filter(v => v <= current).length;
      const pct = Number(((below / sorted.length) * 100).toFixed(1));
      return {
        days: sorted.length,
        min: Number(sorted[0].toFixed(2)),
        p25: Number(q(0.25).toFixed(2)),
        median: Number(q(0.5).toFixed(2)),
        p75: Number(q(0.75).toFixed(2)),
        max: Number(sorted.at(-1).toFixed(2)),
        percentilePct: pct,
      };
    };
    const w3y = calcWindow(valid);
    const w1y = valid.length >= 200 ? calcWindow(valid.slice(0, 250)) : null;
    const p3 = w3y?.percentilePct ?? 50;
    const band = p3 < 20 ? "历史低位(<20%分位)" : p3 < 40 ? "偏低区间(20-40%分位)" : p3 <= 60 ? "中枢区间(40-60%分位)" : p3 <= 80 ? "偏高区间(60-80%分位)" : "历史高位(>80%分位)";
    return {
      current: Number(current.toFixed(2)),
      band,
      ...(w1y ? { win1Y: w1y } : {}),
      ...(w3y ? { win3Y: w3y } : {}),
    };
  }

  async function loadMarketIntel(queryOrAsset, includeList = null) {
    const asset = await resolveAny(queryOrAsset);
    if (!asset) return null;
    const want = new Set(Array.isArray(includeList) && includeList.length ? includeList.map(s => String(s).toLowerCase()) : ["valuation", "peers", "flow", "margin", "technicals"]);
    const cacheKey = `${asset.id}:${[...want].sort().join(",")}`;
    const cached = intelCache.get(cacheKey);
    if (cached && Date.now() - cached.fetchedMs < 180000) return cached.data;

    const r2 = v => (v != null && v !== "" && Number.isFinite(Number(v))) ? Number(Number(v).toFixed(2)) : null;
    const toYi = v => (v != null && v !== "" && Number.isFinite(Number(v))) ? Number((Number(v) / 1e8).toFixed(2)) : null;
    const isA = asset.cat === "stock";
    const isHk = asset.cat === "hk";
    const emSecid = asset.em || (isA ? (asset.id.startsWith("sh") ? "1." : "0.") + asset.ticker : "");
    const f10Code = isA ? (asset.id.startsWith("sh") ? "SH" : asset.id.startsWith("bj") ? "BJ" : "SZ") + asset.ticker : "";

    const tasks = {
      hist: want.has("technicals") ? load(asset, 6, false) : Promise.resolve(null),
      val: (want.has("valuation") && isA && asset.ticker)
        ? emJson(`https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_VALUEANALYSIS_DET&columns=SECURITY_CODE,SECURITY_NAME_ABBR,TRADE_DATE,CLOSE_PRICE,PE_TTM,PE_LAR,PB_MRQ,PCF_OCF_TTM,PS_TTM,TOTAL_MARKET_CAP&filter=${encodeURIComponent(`(SECURITY_CODE="${asset.ticker}")`)}&pageSize=750&sortTypes=-1&sortColumns=TRADE_DATE`, 9500)
        : Promise.resolve(null),
      meta: (want.has("peers") && emSecid)
        ? emJson(`https://push2.eastmoney.com/api/qt/stock/get?secid=${encodeURIComponent(emSecid)}&fields=f57,f58,f127,f128,f198,f162,f167,f116`, 7500)
        : Promise.resolve(null),
      f10: (want.has("peers") && isA && f10Code)
        ? emJson(`https://emweb.securities.eastmoney.com/PC_HSF10/IndustryAnalysis/PageAjax?code=${encodeURIComponent(f10Code)}`, 8500)
        : Promise.resolve(null),
      flow: (want.has("flow") && (isA || isHk) && emSecid)
        ? emJson(`https://push2his.eastmoney.com/api/qt/stock/fflow/daykline/get?lmt=10&klt=101&secid=${encodeURIComponent(emSecid)}&fields1=f1,f2,f3,f7&fields2=f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61,f62,f63,f64,f65`, 8500)
        : Promise.resolve(null),
      margin: (want.has("margin") && isA && asset.ticker)
        ? emJson(`https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPTA_WEB_RZRQ_GGMX&columns=SCODE,SECNAME,DATE,SPJ,RZYE,RZMRE,RZCHE,RZJME,RQYE,RZRQYE&filter=${encodeURIComponent(`(SCODE="${asset.ticker}")`)}&pageSize=10&sortTypes=-1&sortColumns=DATE`, 8500)
        : Promise.resolve(null),
    };
    const [histRes, valRes, metaRes, f10Res, flowRes, marginRes] = await Promise.all([tasks.hist, tasks.val, tasks.meta, tasks.f10, tasks.flow, tasks.margin]);

    // Technicals (reusing FinTechnical)
    const technicals = histRes?.candles ? computeTechnicalSummary(histRes.candles) : null;

    // 1Y & 3Y Valuation Percentiles
    let valuationPercentiles = null;
    const valRows = valRes?.result?.data || [];
    if (valRows.length >= 20) {
      valuationPercentiles = {
        asOf: String(valRows[0].TRADE_DATE || "").slice(0, 10),
        sampleDays: valRows.length,
        source: "东方财富估值分析数据库 RPT_VALUEANALYSIS_DET（实时联网）",
        peMethodologyNote: "本历史估值序列用于计算 1Y/3Y 历史分位；全篇展示实时收盘快照 PE-TTM/PB 时请统一以 quote 为单一权威口径，切勿在目录与正文中混用两套未解释的 PE-TTM 数值。",
        peTtm: percentileStats(valRows, "PE_TTM"),
        pbMrq: percentileStats(valRows, "PB_MRQ"),
        psTtm: percentileStats(valRows, "PS_TTM"),
        pcfOcfTtm: percentileStats(valRows, "PCF_OCF_TTM"),
      };
    }

    // Peer Comps + Industry Averages/Medians
    let peerComps = null;
    const industryName = String(metaRes?.data?.f127 || "").replace(/^-$/, "").trim();
    const boardCode = String(metaRes?.data?.f198 || "").trim();
    let clistPeers = [];
    if (want.has("peers") && isA && /^BK\d+$/i.test(boardCode)) {
      const clistRes = await emJson(`https://push2.eastmoney.com/api/qt/clist/get?pn=1&pz=8&po=1&np=1&fltt=2&invt=2&fid=f20&fs=b:${encodeURIComponent(boardCode)}&fields=f12,f14,f2,f3,f9,f23,f20,f21,f37,f115`, 8000);
      const diff = Array.isArray(clistRes?.data?.diff) ? clistRes.data.diff : Object.values(clistRes?.data?.diff || {});
      clistPeers = diff.slice(0, 8).map(x => ({
        code: String(x.f12 || ""),
        name: String(x.f14 || ""),
        price: r2(x.f2),
        dayChangePct: r2(x.f3),
        peTtm: r2(x.f115) ?? r2(x.f9),
        pb: r2(x.f23),
        totalMarketCapYi: toYi(x.f20),
        roePct: r2(x.f37),
      })).filter(x => x.code && x.name);
    }
    const gzbj = Array.isArray(f10Res?.gzbj) ? f10Res.gzbj : [];
    const czxbj = Array.isArray(f10Res?.czxbj) ? f10Res.czxbj : [];
    const dbfxbj = Array.isArray(f10Res?.dbfxbj) ? f10Res.dbfxbj : [];
    const pickBench = (arr, keys) => {
      const findRow = pat => arr.find(x => pat.test(String(x.CORRE_SECURITY_NAME || x.SECURITY_NAME_ABBR || "")));
      const fmt = row => row ? Object.fromEntries(keys.map(([outK, inK]) => [outK, r2(row[inK])]).filter(([, v]) => v != null)) : null;
      const avg = fmt(findRow(/行业平均/));
      const med = fmt(findRow(/行业中值/));
      return (avg || med) ? { ...(avg ? { industryAverage: avg } : {}), ...(med ? { industryMedian: med } : {}) } : null;
    };
    const industryBench = {
      ...(pickBench(gzbj, [["peTtm", "PE_TTM"], ["pb", "PB"], ["psTtm", "PS_TTM"], ["peg", "PEG"]]) ? { valuation: pickBench(gzbj, [["peTtm", "PE_TTM"], ["pb", "PB"], ["psTtm", "PS_TTM"], ["peg", "PEG"]]) } : {}),
      ...(pickBench(czxbj, [["revYoYPct", "YYSRTB"], ["netProfitYoYPct", "JLRTB"]]) ? { growth: pickBench(czxbj, [["revYoYPct", "YYSRTB"], ["netProfitYoYPct", "JLRTB"]]) } : {}),
      ...(pickBench(dbfxbj, [["roePct", "ROE_AVG"], ["netMarginPct", "XSJLL_L1"]]) ? { profitability: pickBench(dbfxbj, [["roePct", "ROE_AVG"], ["netMarginPct", "XSJLL_L1"]]) } : {}),
    };
    if (industryName || clistPeers.length || Object.keys(industryBench).length) {
      peerComps = {
        ...(industryName ? { industry: industryName } : {}),
        ...(boardCode ? { boardCode } : {}),
        source: "东方财富行业板块与 F10 同行对比（实时联网）",
        ...(clistPeers.length ? { topPeersByMarketCap: clistPeers } : {}),
        ...(Object.keys(industryBench).length ? { benchmarks: industryBench } : {}),
      };
    }

    // Capital Flow (Main / Super-Large / Large / Small)
    let capitalFlow = null;
    const fk = flowRes?.data?.klines || [];
    if (fk.length) {
      const parsed = fk.map(line => {
        const p = String(line).split(",");
        return {
          date: p[0],
          mainNetYi: toYi(p[1]),
          smallNetYi: toYi(p[2]),
          medNetYi: toYi(p[3]),
          largeNetYi: toYi(p[4]),
          superLargeNetYi: toYi(p[5]),
          mainNetPct: r2(p[6]),
          superLargePct: r2(p[10]),
          close: r2(p[11]),
          dayChangePct: r2(p[12]),
        };
      }).filter(x => x.date);
      if (parsed.length) {
        const sumN = (arr, k) => Number(arr.reduce((s, x) => s + (x[k] || 0), 0).toFixed(2));
        const last5 = parsed.slice(-5);
        capitalFlow = {
          source: "东方财富主力资金流向 fflow（实时联网）",
          unit: "亿元",
          latest: parsed.at(-1),
          sum5d: { days: last5.length, mainNetYi: sumN(last5, "mainNetYi"), superLargeNetYi: sumN(last5, "superLargeNetYi"), largeNetYi: sumN(last5, "largeNetYi"), smallNetYi: sumN(last5, "smallNetYi") },
          sum10d: { days: parsed.length, mainNetYi: sumN(parsed, "mainNetYi"), superLargeNetYi: sumN(parsed, "superLargeNetYi"), largeNetYi: sumN(parsed, "largeNetYi"), smallNetYi: sumN(parsed, "smallNetYi") },
          recentDaily: last5.reverse(),
        };
      }
    }

    // Margin Financing & Securities Lending (两融 RZRQ)
    let marginTrading = null;
    const mRows = marginRes?.result?.data || [];
    if (mRows.length) {
      const mList = mRows.map(m => ({
        date: String(m.DATE || "").slice(0, 10),
        marginBalanceYi: toYi(m.RZYE),
        marginBuyYi: toYi(m.RZMRE),
        marginRepayYi: toYi(m.RZCHE),
        marginNetBuyYi: toYi(m.RZJME),
        shortBalanceYi: toYi(m.RQYE),
        totalRzrqYi: toYi(m.RZRQYE),
      }));
      const latestM = mList[0];
      const prev5M = mList[Math.min(4, mList.length - 1)];
      marginTrading = {
        source: "东方财富两融数据 RPTA_WEB_RZRQ_GGMX（实时联网）",
        unit: "亿元",
        latest: latestM,
        ...(latestM.marginBalanceYi != null && prev5M?.marginBalanceYi != null ? { marginBalance5dChangeYi: Number((latestM.marginBalanceYi - prev5M.marginBalanceYi).toFixed(2)) } : {}),
        recentDaily: mList.slice(0, 5),
      };
    }

    const out = {
      symbol: asset.secucode || asset.code || asset.id,
      name: asset.name,
      market: isA ? "A股" : isHk ? "港股" : asset.cat === "us" ? "美股" : asset.cat || "",
      fetchedAt: new Date().toISOString(),
      ...(valuationPercentiles ? { valuationPercentiles } : {}),
      ...(peerComps ? { peerComps } : {}),
      ...(capitalFlow ? { capitalFlow } : {}),
      ...(marginTrading ? { marginTrading } : {}),
      ...(technicals ? { technicals } : {}),
      ...(!isA ? { marketCoverageNote: "A股独有指标（如沪深两融余额、东方财富3年日频PE/PB分位）对港/美股不适用，已返回该市场支持的技术信号/行业/资金流数据。" } : {}),
    };
    intelCache.set(cacheKey, { fetchedMs: Date.now(), data: out });
    if (intelCache.size > 48) intelCache.delete(intelCache.keys().next().value);
    return out;
  }

  async function getMarketIntel(query, includeList = null) {
    if (globalThis.navigator?.onLine === false) return null;
    const localHttp = hasLocalOrigin();
    if (localHttp || isFileOrigin()) {
      const q = typeof query === "string" ? query : (query?.secucode || query?.code || query?.id || "");
      if (q) {
        const inc = Array.isArray(includeList) && includeList.length ? `&include=${encodeURIComponent(includeList.join(","))}` : "";
        const route = `/api/market-intel?q=${encodeURIComponent(q)}${inc}`;
        const endpoints = localHttp ? [""] : [localService];
        if (localHttp && location.port !== "4173") endpoints.push(localService);
        for (const origin of endpoints) {
          const data = await json(origin + route, 16000);
          if (data?.symbol) return data;
        }
      }
    }
    return loadMarketIntel(query, includeList);
  }

  function status(item) {
    if (!item?.live) return "暂无报价";
    if (item.stale || globalThis.navigator?.onLine === false) return "上次报价";
    if (item.marketState === "live" && fresh(item.quoteTime)) return "实时";
    return ({ close: "收盘", daily: "日线" })[item.marketState] || "延迟";
  }
  function label(asset) {
    return domesticSecurity(asset) ? asset.name+" · "+asset.code+" · 不复权" : asset?.name || "";
  }
  const homeAssets=MARKET_ASSETS.filter(a=>a.home!==false);
  const homeAsset=id=>homeAssets.find(a=>a.id===id) || homeAssets.find(a=>a.core);
  globalThis.FinMarket = Object.freeze({
    assets: MARKET_ASSETS, homeAssets, homeAsset, resolve, resolveAny, searchSecurities, label, load, get,
    loadFinancials, getFinancials, loadMarketIntel, getMarketIntel, computeTechnicalSummary,
    loadWebSearch, webSearch, loadNewsWire, newsWire,
    loadFilings, filings, loadFilingSection, filingSection,
    loadAnalystConsensus, analystConsensus, consensus: analystConsensus,
    loadYieldCurves, yieldCurves, yieldCurve: yieldCurves,
    loadPapers, papers,
    loadFetchUrl, fetchUrl, loadMacro, getMacro,
    isSafePublicUrl, isPrivateIpAddress, setSearchKeys, getSearchHeaders,
    status, startDate, localService, withLatestQuote,
  });
})();
