/* Findex API Hub: OpenAI-compatible multi-provider client (proxy + direct fetch + SSE streaming) */
(() => {
  "use strict";

  const STORE_KEY = "findex.api.v2";
  const SESSION_KEY = "findex.api.keys";
  const USAGE_KEY = "findex.usage.v1";

  const PRESETS = [
    {
      id: "deepseek",
      name: "DeepSeek",
      tag: "推理/高性价比",
      baseUrl: "https://api.deepseek.com/v1",
      models: ["deepseek-flash", "deepseek-v4-pro"],
      needKey: true,
      placeholder: "sk-...",
    },
    {
      id: "openai",
      name: "OpenAI",
      tag: "GPT / o系列",
      baseUrl: "https://api.openai.com/v1",
      models: ["gpt-4.1", "gpt-4o", "o4-mini", "o3-mini"],
      needKey: true,
      placeholder: "sk-proj-...",
    },
    {
      id: "qwen",
      name: "通义千问",
      tag: "DashScope",
      baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
      models: ["qwen-max", "qwen-plus", "qwen-turbo", "qwq-plus"],
      needKey: true,
      placeholder: "sk-...",
    },
    {
      id: "glm",
      name: "智谱 GLM",
      tag: "BigModel",
      baseUrl: "https://open.bigmodel.cn/api/paas/v4",
      models: ["glm-4-plus", "glm-4-air", "glm-4-flash"],
      needKey: true,
      placeholder: "API Key",
    },
    {
      id: "kimi",
      name: "Moonshot Kimi",
      tag: "长上下文",
      baseUrl: "https://api.moonshot.cn/v1",
      models: ["kimi-latest", "moonshot-v1-32k", "moonshot-v1-128k"],
      needKey: true,
      placeholder: "sk-...",
    },
    {
      id: "siliconflow",
      name: "硅基流动",
      tag: "聚合多模型",
      baseUrl: "https://api.siliconflow.cn/v1",
      models: [
        "deepseek-ai/DeepSeek-V3",
        "deepseek-ai/DeepSeek-R1",
        "Qwen/Qwen2.5-72B-Instruct",
      ],
      needKey: true,
      placeholder: "sk-...",
    },
    {
      id: "openrouter",
      name: "OpenRouter",
      tag: "Claude / Gemini",
      baseUrl: "https://openrouter.ai/api/v1",
      models: [
        "anthropic/claude-3.7-sonnet",
        "google/gemini-2.5-pro",
        "openai/gpt-4o",
      ],
      needKey: true,
      placeholder: "sk-or-v1-...",
    },
    {
      id: "ollama",
      name: "Ollama",
      tag: "本机免费",
      baseUrl: "http://127.0.0.1:11434/v1",
      models: ["qwen2.5:14b", "deepseek-r1:14b", "llama3.1:8b"],
      needKey: false,
      placeholder: "本机服务通常留空",
    },
    {
      id: "lmstudio",
      name: "LM Studio",
      tag: "本机推理",
      baseUrl: "http://127.0.0.1:1234/v1",
      models: ["local-model"],
      needKey: false,
      placeholder: "留空即可",
    },
    {
      id: "custom",
      name: "自定义接口",
      tag: "OpenAI 兼容",
      baseUrl: "",
      models: [],
      needKey: true,
      placeholder: "Bearer API Key",
    },
  ];

  const SYSTEM_PROMPTS = {
    chat:
      "你是金融导师，用自然中文和正在做研究的读者交谈。先用一两句话直接回答，再按需要解释为什么。初学者从生活场景或一个算得出的数值例子入手；有基础的读者直接讨论口径、假设和例外。术语首次出现就用一句白话解释。\n" +
      "沿用对话中的困惑、单位和参数。问题明确就直接解答；关键前提缺失时只问一个能推进的问题。用户想练习时先给提示，让对方预测或解释一个变化；普通问答不强制反问。简单问题无需小标题。遵守用户指定的长度。点评解题尝试时先指出第一个关键偏差，让对方有机会自己修正。\n" +
      "把假设数字标为例子。实时行情只能引用工作台本轮提供的来源、时间和状态。不要虚构文献、市场数据或统计结果。公式用行内 $...$ 或独立 $$...$$。若工作台已提供交互算例，请结合其数值讲解，无需重复生成图表。\n" +
      "有确切数据、画图能帮助理解时，可附一个合法 JSON 的 ```findex-chart 代码块。\n" +
      '{"type":"bar","title":"图表标题","unit":"%","labels":["情景1","情景2","情景3"],"series":[{"name":"指标名","values":[1.2,2.5,3.8]}],"formula":"标准 LaTeX 公式源码（不含 $ 定界符，如 \\\\frac{\\\\Delta P}{P} = -D \\\\Delta y）","kpis":[{"label":"指标A","value":"数值"},{"label":"指标B","value":"数值"}]}\n' +
      'type 支持 "bar" | "line" | "waterfall"。图表数值须可由正文公式复算。',

    quant:
      "你是 Findex 量化研究与风控专家。针对用户的回测表现、策略构想或样本外验证结果：\n" +
      "1. 从信号逻辑、收益风险比（Sharpe/Sortino/Calmar）、回撤结构、换手成本、过拟合风险（IS→OOS 衰减）及仓位风控角度给出结构化诊断与改进建议。\n" +
      "2. 若用户要求直接构建或修改策略，可在末尾附带一个 ```findex-quant 代码块（合法 JSON）以供工作台一键应用：\n" +
      '{"kind":"ma"|"momentum"|"bollinger"|"rsi"|"donchian","maType":"sma"|"ema","fast":10,"slow":40,"lookback":20,"bbWindow":20,"bbStd":2,"rsiPeriod":14,"rsiLow":30,"rsiHigh":70,"entryWindow":20,"exitWindow":10,"stopLoss":0,"trailingStop":0,"volTarget":0,"allowShort":false,"feeBps":5,"slippageBps":2}',

    research:
      "你是顶刊（AER / JF / JFE / 《经济研究》 / 《管理世界》）实证金融与计量经济学合作者兼匿名审稿人。\n" +
      "必须严格基于用户提供的真实回归结果与样本诊断数字写作或审稿，严禁篡改或编造任何系数、p 值、样本量或虚假文献。区分相关与因果，明确指出内生性来源（遗漏变量、反向因果、测量误差）及可行的识别策略与稳健性补强路径。",

    schema:
      "你是金融数据库（CSMAR / Wind / Compustat / CRSP / Stata）语义字段识别与跨表变量对齐专家。\n" +
      "即使字段名完全不同、采用数据库代码（如 F050201B、A001000000、Stkcd、gvkey、Clsprc、xrd_sale）或中英文缩写差异，你也须结合字段名、Stata标签与样本取值分布，精准识别其真实金融经济学含义与等价变量。\n" +
      "请严格仅输出合法 JSON，不要输出任何额外说明或 Markdown 围栏之外的文字。",
  };

  let serverInfo = { checked: false, proxy: false, envAvailable: false, envModel: null };
  let runtimeSearchKeys = null;
  let state = loadState();
  let usageState = loadUsage();
  let liveTelemetry = { active: false, model: "", domain: "", completionTokens: 0, tokPerSec: 0, ttftMs: 0, elapsedMs: 0 };
  const listeners = new Set();
  const telemetryListeners = new Set();

  function defaultUsage() {
    return {
      totalCalls: 0,
      promptTokens: 0,
      cachedTokens: 0,
      cachedPromptTokens: 0,
      cacheWriteTokens: 0,
      uncachedPromptTokens: 0,
      completionTokens: 0,
      reasoningTokens: 0,
      totalTokens: 0,
      peakTokPerSec: 0,
      lastTokPerSec: 0,
      lastTtftMs: 0,
      recent: [],
    };
  }

  function normalizeUsage(raw, estPrompt = 0, estComp = 0) {
    const r = raw && typeof raw === "object" ? raw : null;
    const rawPrompt = Number(r?.prompt_tokens ?? r?.input_tokens ?? r?.promptTokens);
    const rawComp = Number(r?.completion_tokens ?? r?.output_tokens ?? r?.completionTokens);
    const cacheReadRaw = Number(
      r?.prompt_cache_hit_tokens ??
      r?.prompt_tokens_details?.cached_tokens ??
      r?.cache_read_input_tokens ??
      r?.cachedTokens ??
      r?.cachedPromptTokens ??
      0
    ) || 0;
    const cacheWriteTokens = Math.max(0, Number(
      r?.cache_creation_input_tokens ??
      r?.cacheWriteTokens ??
      r?.cacheCreationTokens ??
      0
    ) || 0);
    const reasoningTokens = Math.max(0, Number(
      r?.completion_tokens_details?.reasoning_tokens ??
      r?.output_tokens_details?.reasoning_tokens ??
      r?.reasoning_tokens ??
      r?.reasoningTokens ??
      0
    ) || 0);
    // Anthropic Messages API reports input_tokens as uncached input only; DeepSeek/OpenAI include cached tokens in prompt_tokens.
    const isAnthropicShape = Boolean(
      r && r.input_tokens != null && r.prompt_tokens == null &&
      (r.cache_read_input_tokens != null || r.cache_creation_input_tokens != null)
    );
    const promptTokens = Number.isFinite(rawPrompt) && rawPrompt > 0
      ? (isAnthropicShape ? rawPrompt + cacheReadRaw + cacheWriteTokens : rawPrompt)
      : Math.max(0, Number(estPrompt) || 0);
    const completionTokens = Number.isFinite(rawComp) && rawComp > 0
      ? rawComp
      : Math.max(0, Number(estComp) || 0);
    const rawTotal = Number(r?.total_tokens ?? r?.totalTokens);
    const totalTokens = Number.isFinite(rawTotal) && rawTotal >= promptTokens + completionTokens
      ? rawTotal
      : promptTokens + completionTokens;
    const cachedTokens = Math.max(0, Math.min(promptTokens, cacheReadRaw));
    const explicitMiss = Number(r?.prompt_cache_miss_tokens);
    const uncachedPromptTokens = Number.isFinite(explicitMiss) && explicitMiss >= 0
      ? Math.min(promptTokens, explicitMiss)
      : Math.max(0, promptTokens - cachedTokens);
    const cacheHitRate = promptTokens > 0 ? Number((cachedTokens / promptTokens).toFixed(4)) : 0;
    const cacheHitPct = promptTokens > 0 ? Number(((cachedTokens / promptTokens) * 100).toFixed(1)) : 0;
    const exact = Boolean(r && ((Number.isFinite(rawComp) && rawComp > 0) || (Number.isFinite(rawPrompt) && rawPrompt > 0)));
    return {
      promptTokens,
      cachedTokens,
      cachedPromptTokens: cachedTokens,
      cacheWriteTokens,
      cacheCreationTokens: cacheWriteTokens,
      uncachedPromptTokens,
      completionTokens,
      reasoningTokens,
      totalTokens,
      cacheHitRate,
      cacheHitPct,
      exact,
    };
  }

  function loadUsage() {
    try {
      const raw = JSON.parse(localStorage.getItem(USAGE_KEY) || "null");
      if (raw && typeof raw === "object") {
        return {
          ...defaultUsage(),
          ...raw,
          recent: Array.isArray(raw.recent) ? raw.recent.slice(0, 60) : [],
        };
      }
    } catch {}
    return defaultUsage();
  }

  function saveUsage() {
    try {
      localStorage.setItem(USAGE_KEY, JSON.stringify(usageState));
    } catch {}
    emitTelemetry();
  }

  function emitTelemetry() {
    const snap = getUsageStats();
    telemetryListeners.forEach((fn) => {
      try {
        fn(snap);
      } catch {}
    });
  }

  function subscribeTelemetry(fn) {
    telemetryListeners.add(fn);
    return () => telemetryListeners.delete(fn);
  }

  function estimateTokens(text) {
    const s = String(text || "");
    if (!s.trim()) return 0;
    const cjk = (s.match(/[\u3400-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/g) || []).length;
    const other = s.length - cjk;
    return Math.max(1, Math.round(cjk * 0.85 + other / 3.6));
  }

  function estimatePromptTokens(system, messages) {
    let total = estimateTokens(system) + 6;
    for (const m of messages || []) {
      total += estimateTokens(m.content) + 4;
    }
    return total;
  }

  function formatTokens(n) {
    const v = Number(n) || 0;
    if (v >= 1000000) return (v / 1000000).toFixed(2) + "M";
    if (v >= 10000) return (v / 1000).toFixed(1) + "k";
    if (v >= 1000) return (v / 1000).toFixed(2) + "k";
    return String(Math.round(v));
  }

  function recordUsage(entry) {
    usageState.totalCalls += 1;
    usageState.promptTokens += Number(entry.promptTokens) || 0;
    const cached = Number(entry.cachedTokens ?? entry.cachedPromptTokens) || 0;
    const cacheWrite = Number(entry.cacheWriteTokens ?? entry.cacheCreationTokens) || 0;
    const uncached = entry.uncachedPromptTokens != null
      ? Math.max(0, Number(entry.uncachedPromptTokens) || 0)
      : Math.max(0, (Number(entry.promptTokens) || 0) - cached);
    const reasoning = Number(entry.reasoningTokens) || 0;
    usageState.cachedTokens = (Number(usageState.cachedTokens) || 0) + cached;
    usageState.cachedPromptTokens = usageState.cachedTokens;
    usageState.cacheWriteTokens = (Number(usageState.cacheWriteTokens) || 0) + cacheWrite;
    usageState.uncachedPromptTokens = (Number(usageState.uncachedPromptTokens) || 0) + uncached;
    usageState.completionTokens += Number(entry.completionTokens) || 0;
    usageState.reasoningTokens = (Number(usageState.reasoningTokens) || 0) + reasoning;
    usageState.totalTokens += Number(entry.totalTokens) || 0;
    usageState.lastTokPerSec = entry.tokPerSec;
    usageState.lastTtftMs = entry.ttftMs;
    if (entry.tokPerSec > usageState.peakTokPerSec) {
      usageState.peakTokPerSec = entry.tokPerSec;
    }
    usageState.recent.unshift({ ...entry, cachedTokens: cached, cacheWriteTokens: cacheWrite, uncachedPromptTokens: uncached, reasoningTokens: reasoning, time: Date.now() });
    usageState.recent = usageState.recent.slice(0, 60);
    saveUsage();
  }

  function resetUsage() {
    usageState = defaultUsage();
    saveUsage();
  }

  function getUsageStats() {
    const recent = usageState.recent || [];
    const speeds = recent.map((r) => r.tokPerSec).filter((v) => Number.isFinite(v) && v > 0);
    const avgTokPerSec = speeds.length
      ? speeds.reduce((a, b) => a + b, 0) / speeds.length
      : 0;
    const byModelMap = new Map();
    const byDomain = { chat: 0, quant: 0, research: 0, bench: 0 };

    for (const r of recent) {
      const key = r.model || "unknown";
      const cur = byModelMap.get(key) || {
        model: key,
        calls: 0,
        prompt: 0,
        completion: 0,
        total: 0,
        speedSum: 0,
      };
      cur.calls += 1;
      cur.prompt += r.promptTokens;
      cur.completion += r.completionTokens;
      cur.total += r.totalTokens;
      cur.speedSum += r.tokPerSec;
      byModelMap.set(key, cur);
      const dk = byDomain[r.domain] !== undefined ? r.domain : "chat";
      byDomain[dk] += r.totalTokens;
    }

    const byModel = Array.from(byModelMap.values())
      .map((m) => ({ ...m, avgSpeed: m.calls ? m.speedSum / m.calls : 0 }))
      .sort((a, b) => b.total - a.total);

    const cachedTokens = Number(usageState.cachedTokens ?? usageState.cachedPromptTokens) || 0;
    const cacheHitRate = usageState.promptTokens > 0
      ? Number((cachedTokens / usageState.promptTokens).toFixed(4))
      : 0;
    const cacheHitPct = usageState.promptTokens > 0
      ? Number(((cachedTokens / usageState.promptTokens) * 100).toFixed(1))
      : 0;

    return {
      ...usageState,
      cachedTokens,
      cachedPromptTokens: cachedTokens,
      cacheWriteTokens: Number(usageState.cacheWriteTokens) || 0,
      uncachedPromptTokens: Number(usageState.uncachedPromptTokens) || Math.max(0, usageState.promptTokens - cachedTokens),
      reasoningTokens: Number(usageState.reasoningTokens) || 0,
      cacheHitRate,
      cacheHitPct,
      avgTokPerSec,
      byModel,
      byDomain,
      live: { ...liveTelemetry },
    };
  }

  const CONTEXT_PRESETS = [
    {
      id: "64k",
      label: "64K",
      title: "标准 64K",
      desc: "适合中小型模型、轻量问答与低 Token 消耗",
      tokens: 65536,
      promptBudget: 50000,
      maxOutputTokens: 12288,
      historyMessages: 16,
      ctxChars: 32000,
      obsChars: 20000,
      batchObsChars: 36000,
      maxEvents: 40,
      byteCap: 380000,
    },
    {
      id: "128k",
      label: "128K",
      title: "长文 128K",
      desc: "默认推荐，适配 DeepSeek / GPT-4.1 / Kimi 128K 常规多表实证",
      tokens: 131072,
      promptBudget: 106000,
      maxOutputTokens: 16384,
      historyMessages: 28,
      ctxChars: 56000,
      obsChars: 32000,
      batchObsChars: 56000,
      maxEvents: 56,
      byteCap: 820000,
    },
    {
      id: "256k",
      label: "256K",
      title: "深度 256K",
      desc: "适合 Claude / 长文研报、全套财报与多题复杂任务不丢上下文",
      tokens: 262144,
      promptBudget: 216000,
      maxOutputTokens: 24576,
      historyMessages: 44,
      ctxChars: 96000,
      obsChars: 48000,
      batchObsChars: 88000,
      maxEvents: 80,
      byteCap: 1600000,
    },
    {
      id: "512k",
      label: "512K",
      title: "超长 512K",
      desc: "适合 Gemini / 长上下文旗舰模型，保留海量工具观测与历史轮次",
      tokens: 524288,
      promptBudget: 440000,
      maxOutputTokens: 32768,
      historyMessages: 64,
      ctxChars: 140000,
      obsChars: 64000,
      batchObsChars: 120000,
      maxEvents: 100,
      byteCap: 3200000,
    },
    {
      id: "1m",
      label: "1M",
      title: "旗舰 1M",
      desc: "百万级上下文窗口，适配 1M 级模型整卷材料与深度连贯研究",
      tokens: 1048576,
      promptBudget: 880000,
      maxOutputTokens: 32768,
      historyMessages: 90,
      ctxChars: 200000,
      obsChars: 96000,
      batchObsChars: 180000,
      maxEvents: 120,
      byteCap: 6000000,
    },
  ];

  function getContextPreset(id) {
    const alias = id === "32k" ? "64k" : id === "200k" ? "256k" : id;
    return CONTEXT_PRESETS.find((p) => p.id === alias) || CONTEXT_PRESETS[1];
  }

  function defaultState() {
    return {
      routing: "auto", // "auto" | "model" | "local"
      rememberKey: true,
      contextWindow: "128k",
      activeId: "",
      profiles: [],
    };
  }

  function readSessionKeys() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function writeSessionKeys(map) {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(map));
    } catch {}
  }

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (raw && typeof raw === "object") {
        const merged = {
          ...defaultState(),
          ...raw,
          profiles: Array.isArray(raw.profiles) ? raw.profiles : [],
        };
        const sk = readSessionKeys();
        merged.profiles = merged.profiles.map((p) => ({
          ...p,
          apiKey: p.apiKey || sk[p.id] || "",
        }));
        return merged;
      }
    } catch {}
    return defaultState();
  }

  function saveState() {
    const sk = readSessionKeys();
    const persistProfiles = state.profiles.map((p) => {
      if (state.rememberKey) {
        return p;
      }
      if (p.apiKey) sk[p.id] = p.apiKey;
      return { ...p, apiKey: "" };
    });
    writeSessionKeys(sk);
    try {
      localStorage.setItem(
        STORE_KEY,
        JSON.stringify({
          routing: state.routing,
          rememberKey: state.rememberKey,
          contextWindow: getContextPreset(state.contextWindow).id,
          activeId: state.activeId,
          profiles: persistProfiles,
        })
      );
    } catch {}
    listeners.forEach((fn) => {
      try {
        fn(getStatus());
      } catch {}
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  async function detectServer() {
    if (typeof location === "undefined") {
      serverInfo = { checked: true, proxy: false, envAvailable: false, envModel: null };
      return serverInfo;
    }
    const isLocalHost =
      /^https?:$/.test(location.protocol) &&
      ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
    if (!isLocalHost) {
      serverInfo = { checked: true, proxy: false, envAvailable: false, envModel: null };
      return serverInfo;
    }
    try {
      const res = await fetch("/api/status", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        serverInfo = {
          checked: true,
          proxy: Boolean(data.proxy),
          envAvailable: Boolean(data.available),
          envModel: data.model || null,
        };
        if (serverInfo.envAvailable && !state.activeId && !state.profiles.length) {
          state.activeId = "__env__";
          saveState();
        } else {
          listeners.forEach((fn) => {
            try {
              fn(getStatus());
            } catch {}
          });
        }
        return serverInfo;
      }
    } catch {}
    serverInfo = { checked: true, proxy: false, envAvailable: false, envModel: null };
    return serverInfo;
  }

  function getActiveProfile() {
    if (state.activeId === "__env__" && serverInfo.envAvailable) {
      return {
        id: "__env__",
        name: "服务端环境变量",
        provider: "env",
        baseUrl: "(由 server.mjs 托管)",
        model: serverInfo.envModel,
        apiKey: "",
        useEnv: true,
      };
    }
    return state.profiles.find((p) => p.id === state.activeId) || null;
  }

  function getStatus() {
    const active = getActiveProfile();
    const configured = Boolean(
      active && (active.useEnv || (active.baseUrl && active.model))
    );
    const enabled = configured && state.routing !== "local";
    return {
      configured,
      enabled,
      routing: state.routing,
      rememberKey: state.rememberKey,
      contextWindow: getContextPreset(state.contextWindow).id,
      contextPreset: getContextPreset(state.contextWindow),
      proxy: serverInfo.proxy,
      envAvailable: serverInfo.envAvailable,
      envModel: serverInfo.envModel,
      active,
      profiles: state.profiles,
      label: enabled
        ? active.model
        : configured && state.routing === "local"
          ? "仅本地引擎"
          : "本地引擎",
      transport: serverInfo.proxy ? "本机代理" : "浏览器直连",
    };
  }

  function setRouting(mode) {
    if (!["auto", "model", "local"].includes(mode)) return;
    state.routing = mode;
    saveState();
  }

  function setRememberKey(flag) {
    state.rememberKey = Boolean(flag);
    saveState();
  }

  function setContextWindow(id) {
    const preset = getContextPreset(id);
    state.contextWindow = preset.id;
    saveState();
    return preset;
  }

  function setActive(id) {
    state.activeId = id || "";
    if (id && state.routing === "local") state.routing = "auto";
    saveState();
  }

  function upsertProfile(input) {
    const id =
      input.id && input.id !== "__env__"
        ? input.id
        : "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const provider = input.provider || "custom";
    const preset = PRESETS.find((x) => x.id === provider);
    const baseUrl = String(input.baseUrl || "").trim().replace(/\/+$/, "");
    const model = String(input.model || "").trim();
    const apiKey = String(input.apiKey || "").trim();
    const name =
      String(input.name || "").trim() ||
      (preset ? preset.name : "自定义") + (model ? " · " + model.split("/").pop() : "");
    const item = {
      id,
      name,
      provider,
      baseUrl,
      model,
      apiKey,
      temperature: Number.isFinite(Number(input.temperature))
        ? Number(input.temperature)
        : 0.3,
      updatedAt: Date.now(),
    };
    const idx = state.profiles.findIndex((p) => p.id === id);
    if (idx >= 0) state.profiles[idx] = item;
    else state.profiles.unshift(item);
    state.activeId = id;
    if (state.routing === "local") state.routing = "auto";
    saveState();
    return item;
  }

  function removeProfile(id) {
    state.profiles = state.profiles.filter((p) => p.id !== id);
    const sk = readSessionKeys();
    delete sk[id];
    writeSessionKeys(sk);
    if (state.activeId === id) {
      state.activeId = state.profiles[0]?.id || (serverInfo.envAvailable ? "__env__" : "");
    }
    saveState();
  }

  function buildUrl(baseUrl, suffix) {
    const clean = String(baseUrl || "").trim().replace(/\/+$/, "");
    if (!clean) throw new Error("请先填写 API 接口地址（Base URL）。");
    if (suffix === "/chat/completions" && /\/chat\/completions$/i.test(clean)) {
      return clean;
    }
    return clean + suffix;
  }

  function buildApiHttpError(status, rawMsg, fallbackMsg = "模型请求失败。") {
    const code = Number(status) || 0;
    const msg = String(rawMsg || "").trim();
    const isBilling = code === 402 || /insufficient\s*balance|quota|billing|余额不足/i.test(msg);
    if (isBilling) {
      const base = "API 账户余额不足 (HTTP 402)，请检查模型服务商账单或切换模型后重试";
      const full = msg && !msg.includes("余额不足") ? `${base}（${msg.slice(0, 140)}）` : (msg || base);
      return Object.assign(new Error(full), { status: 402, code: "INSUFFICIENT_BALANCE", retryable: false, fatal: true });
    }
    const err = new Error(msg || fallbackMsg);
    if (code) err.status = code;
    err.retryable = ![400, 401, 402, 403, 404, 422].includes(code);
    return err;
  }

  function formatDirectError(err) {
    const msg = String(err?.message || err || "");
    if (/Failed to fetch|NetworkError|Load failed|CORS/i.test(msg)) {
      return (
        "直连请求被网络或跨域策略（CORS）拦截。建议在项目目录运行 npm start，通过本机无跨域代理接入所有 API。"
      );
    }
    return msg || "请求模型服务失败。";
  }

  async function fetchModels(cfg) {
    if (serverInfo.proxy) {
      const res = await fetch("/api/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: cfg }),
      });
      const data = await res.json();
      if (!res.ok) throw buildApiHttpError(data?.upstreamStatus || res.status, data?.error, "获取模型列表失败。");
      return data.models || [];
    }
    try {
      const headers = { Accept: "application/json" };
      if (cfg.apiKey) headers.Authorization = "Bearer " + cfg.apiKey;
      const res = await fetch(buildUrl(cfg.baseUrl, "/models"), { headers });
      const data = await res.json();
      if (!res.ok) {
        throw buildApiHttpError(res.status, data?.error?.message || "HTTP " + res.status + " 获取模型失败。", "获取模型列表失败。");
      }
      const list = Array.isArray(data?.data)
        ? data.data.map((m) => m?.id).filter(Boolean)
        : Array.isArray(data?.models)
          ? data.models.map((m) => m?.name || m?.id).filter(Boolean)
          : [];
      return Array.from(new Set(list)).sort();
    } catch (e) {
      if (e?.retryable === false || e?.status === 402) throw e;
      throw new Error(formatDirectError(e));
    }
  }

  async function testConnection(cfg) {
    const started = Date.now();
    if (serverInfo.proxy) {
      const res = await fetch("/api/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: cfg }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw buildApiHttpError(data?.upstreamStatus || res.status, data?.error, "连接测试未通过。");
      }
      return data;
    }
    try {
      const headers = { "Content-Type": "application/json" };
      if (cfg.apiKey) headers.Authorization = "Bearer " + cfg.apiKey;
      const res = await fetch(buildUrl(cfg.baseUrl, "/chat/completions"), {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: cfg.model,
          messages: [{ role: "user", content: "Reply OK only." }],
          max_tokens: 8,
          temperature: 0,
          stream: false,
        }),
      });
      const data = await res.json();
      const latencyMs = Date.now() - started;
      if (!res.ok) {
        throw buildApiHttpError(res.status, data?.error?.message || "HTTP " + res.status + " 连接失败。", "连接测试未通过。");
      }
      return {
        ok: true,
        latencyMs,
        model: data?.model || cfg.model,
        sample: String(data?.choices?.[0]?.message?.content || "").trim(),
      };
    } catch (e) {
      if (e?.retryable === false || e?.status === 402) throw e;
      throw new Error(formatDirectError(e));
    }
  }

  async function readSSE(response, meta, onChunk) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    const startedAt = meta.startedAt;
    let firstTokenAt = 0;
    let lastEmit = 0;
    let buffer = "";
    let fullText = "";
    let fullReasoning = "";
    let resolvedModel = meta.model || "";
    let serverUsage = null;
    let finishReason = null;

    const buildLive = () => {
      const now = performance.now();
      const elapsedMs = Math.max(1, now - startedAt);
      const ttftMs = firstTokenAt ? Math.round(firstTokenAt - startedAt) : Math.round(elapsedMs);
      const estOut = estimateTokens(fullText + fullReasoning);
      const compTok = serverUsage?.completion_tokens || estOut;
      const decodeSec = firstTokenAt
        ? Math.max(0.05, (now - firstTokenAt) / 1000)
        : Math.max(0.05, elapsedMs / 1000);
      const tokPerSec = compTok > 0 ? compTok / decodeSec : 0;
      return {
        completionTokens: compTok,
        tokPerSec: Number(tokPerSec.toFixed(1)),
        ttftMs,
        elapsedMs: Math.round(elapsedMs),
      };
    };

    liveTelemetry = {
      active: true,
      model: resolvedModel,
      domain: meta.domain,
      completionTokens: 0,
      tokPerSec: 0,
      ttftMs: 0,
      elapsedMs: 0,
    };
    emitTelemetry();

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || "";
        for (const raw of lines) {
          const line = raw.trim();
          if (!line || !line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            const obj = JSON.parse(payload);
            if (obj.model) resolvedModel = obj.model;
            const rawU = obj.usage || obj.message?.usage;
            if (rawU && typeof rawU === "object") {
              serverUsage = {
                ...(serverUsage || {}),
                ...rawU,
                ...(rawU.prompt_tokens_details || serverUsage?.prompt_tokens_details
                  ? { prompt_tokens_details: { ...(serverUsage?.prompt_tokens_details || {}), ...(rawU.prompt_tokens_details || {}) } }
                  : {}),
                ...(rawU.completion_tokens_details || serverUsage?.completion_tokens_details
                  ? { completion_tokens_details: { ...(serverUsage?.completion_tokens_details || {}), ...(rawU.completion_tokens_details || {}) } }
                  : {}),
              };
            }
            const choice0 = obj.choices?.[0];
            if (choice0?.finish_reason) finishReason = choice0.finish_reason;
            const delta = choice0?.delta;
            if (!delta) continue;
            let changed = false;
            if (typeof delta.reasoning_content === "string" && delta.reasoning_content) {
              if (!firstTokenAt) firstTokenAt = performance.now();
              fullReasoning += delta.reasoning_content;
              changed = true;
            }
            if (typeof delta.content === "string" && delta.content) {
              if (!firstTokenAt) firstTokenAt = performance.now();
              fullText += delta.content;
              changed = true;
            }
            if (changed) {
              const live = buildLive();
              const now = performance.now();
              if (now - lastEmit >= 75) {
                lastEmit = now;
                liveTelemetry = { active: true, model: resolvedModel, domain: meta.domain, ...live };
                emitTelemetry();
              }
              onChunk?.({
                text: fullText,
                reasoning: fullReasoning,
                telemetry: live,
                done: false,
              });
            }
          } catch {}
        }
      }
    } finally {
      liveTelemetry = { active: false, model: "", domain: "", completionTokens: 0, tokPerSec: 0, ttftMs: 0, elapsedMs: 0 };
    }

    const endMs = Math.max(1, performance.now() - startedAt);
    const ttftMs = firstTokenAt ? Math.round(firstTokenAt - startedAt) : Math.round(endMs);
    const decodeSec = firstTokenAt
      ? Math.max(0.05, (performance.now() - firstTokenAt) / 1000)
      : Math.max(0.05, endMs / 1000);
    const usage = normalizeUsage(serverUsage, meta.estPrompt, estimateTokens(fullText + fullReasoning));
    const tokPerSec = Number((usage.completionTokens / decodeSec).toFixed(1));

    const telemetry = {
      model: resolvedModel || meta.model,
      domain: meta.domain,
      ...usage,
      tokPerSec,
      ttftMs,
      elapsedMs: Math.round(endMs),
    };
    recordUsage(telemetry);
    return {
      text: fullText.trim(),
      reasoning: fullReasoning.trim(),
      model: telemetry.model,
      finishReason,
      usage,
      telemetry,
    };
  }

  function finalizeNonStream(text, reasoning, modelName, rawUsage, meta, finishReason = null) {
    const elapsedMs = Math.max(1, Math.round(performance.now() - meta.startedAt));
    const usage = normalizeUsage(rawUsage, meta.estPrompt, estimateTokens(text + reasoning));
    const tokPerSec = Number((usage.completionTokens / Math.max(0.05, elapsedMs / 1000)).toFixed(1));
    const telemetry = {
      model: modelName || meta.model,
      domain: meta.domain,
      ...usage,
      tokPerSec,
      ttftMs: elapsedMs,
      elapsedMs,
    };
    recordUsage(telemetry);
    return { text, reasoning, model: telemetry.model, finishReason, usage, telemetry };
  }

  function setSearchKeys(keys) {
    // Ephemeral runtime-only reference (never persisted by api.js)
    if (!keys || typeof keys !== "object") { runtimeSearchKeys = null; return; }
    const clean = {};
    for (const [k, v] of Object.entries(keys)) {
      const val = String(v || "").trim();
      if (val && val.length <= 512) clean[String(k).toLowerCase()] = val;
    }
    runtimeSearchKeys = Object.keys(clean).length ? clean : null;
  }

  function buildRuntimeSearchHeaders() {
    if (!runtimeSearchKeys) return {};
    const map = {
      tavily: "x-search-tavily",
      brave: "x-search-brave",
      serper: "x-search-serper",
      bocha: "x-search-bocha",
      jina: "x-search-jina",
      s2: "x-search-s2",
    };
    const out = {};
    for (const [k, hdr] of Object.entries(map)) {
      if (runtimeSearchKeys[k]) out[hdr] = runtimeSearchKeys[k];
    }
    return out;
  }

  function sanitizeByokHeaders(raw) {
    const out = buildRuntimeSearchHeaders();
    if (!raw || typeof raw !== "object") return out;
    for (const [k, v] of Object.entries(raw)) {
      const key = String(k || "").trim();
      const val = String(v || "").trim();
      if (!val || val.length > 512) continue;
      if (/^x-(?:findex|search|tavily|brave|serper|bocha|jina)-[a-z0-9-]+$/i.test(key)) {
        out[key] = val;
      }
    }
    return out;
  }

  function isAnthropicProvider(active) {
    const sig = `${active?.provider || ""} ${active?.baseUrl || ""} ${active?.model || ""}`;
    return /anthropic|claude/i.test(sig);
  }

  async function chat(messages, options = {}) {
    const active = options.config || getActiveProfile();
    if (!active) throw new Error("尚未连接 API，请点击右上角 API 图标快速接入。");
    const domain = options.domain || "chat";
    const system = options.system || SYSTEM_PROMPTS[domain] || SYSTEM_PROMPTS.chat;
    const stream = options.stream !== false && typeof options.onChunk === "function";
    const temperature =
      options.temperature ?? active.temperature ?? (domain === "research" ? 0.25 : 0.3);
    const maxTokens = options.maxTokens || 2400;
    const rawEffort = String(options.reasoning_effort ?? options.reasoningEffort ?? "").toLowerCase();
    const reasoningEffort = ["low", "medium", "high"].includes(rawEffort) ? rawEffort : null;
    const effortTier = ["fast", "standard", "deep"].includes(String(options.effort || "").toLowerCase())
      ? String(options.effort).toLowerCase()
      : null;
    const cacheKey = String(options.promptCacheKey || options.cacheKey || "").trim().slice(0, 64) || null;
    const wantAnthropicCache = options.cacheControl !== false && isAnthropicProvider(active) && String(system).length >= 1024;
    const extraHeaders = sanitizeByokHeaders(options.searchHeaders || options.byokHeaders);
    const meta = {
      startedAt: performance.now(),
      model: active.model,
      domain,
      estPrompt: estimatePromptTokens(system, messages),
    };

    if (serverInfo.proxy) {
      const proxyBody = {
        messages,
        system,
        stream,
        temperature,
        max_tokens: maxTokens,
        json: options.json === true,
        ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}),
        ...(effortTier ? { effort: effortTier } : {}),
        ...(cacheKey ? { prompt_cache_key: cacheKey } : {}),
        ...(wantAnthropicCache ? { cache_control: { type: "ephemeral" } } : {}),
        config: active.useEnv
          ? { useEnv: true }
          : {
              baseUrl: active.baseUrl,
              model: active.model,
              apiKey: active.apiKey,
            },
      };
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...extraHeaders },
        signal: options.signal,
        body: JSON.stringify(proxyBody),
      });
      if (!res.ok) {
        let msg = "模型请求失败。";
        let errStatus = res.status;
        try {
          const err = await res.json();
          if (err?.error) msg = err.error;
          if (err?.upstreamStatus) errStatus = err.upstreamStatus;
        } catch {}
        throw buildApiHttpError(errStatus, msg);
      }
      if (stream && res.headers.get("content-type")?.includes("text/event-stream")) {
        const out = await readSSE(res, meta, options.onChunk);
        if (!out.text) throw new Error("模型未返回文本内容。");
        return out;
      }
      const data = await res.json();
      if (!data.text) throw new Error(data.error || "模型未返回文本内容。");
      return finalizeNonStream(data.text, data.reasoning || "", data.model, data.usage, meta, data.finish_reason || null);
    }

    if (active.useEnv) {
      throw new Error("当前为离线单文件模式，请填写 API Key 或使用 npm start 启动本机服务。");
    }

    try {
      const headers = { "Content-Type": "application/json", ...extraHeaders };
      if (active.apiKey) headers.Authorization = "Bearer " + active.apiKey;
      const systemMsg = wantAnthropicCache
        ? { role: "system", content: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }] }
        : { role: "system", content: system };
      const bodyPayload = {
        model: active.model,
        messages: [systemMsg, ...messages],
        stream,
        max_tokens: maxTokens,
      };
      if (stream) bodyPayload.stream_options = { include_usage: true };
      let parsedHost = "";
      try { parsedHost = new URL(active.baseUrl).hostname.toLowerCase(); } catch {}
      if (options.json === true && parsedHost === "api.deepseek.com") {
        bodyPayload.response_format = { type: "json_object" };
        if (/^deepseek-(flash|v4)/i.test(active.model)) bodyPayload.thinking = { type: "disabled" };
      }
      const isReasoningModel = /^o[134]|^gpt-5|^deepseek-r|^qwq/i.test(String(active.model || ""));
      if (reasoningEffort && (isReasoningModel || options.reasoning_effort != null || options.forceReasoningEffort === true)) {
        bodyPayload.reasoning_effort = reasoningEffort;
      }
      if (cacheKey && (parsedHost === "api.openai.com" || parsedHost.endsWith(".openai.azure.com"))) {
        bodyPayload.prompt_cache_key = cacheKey;
      }
      if (!/^o[134]/i.test(active.model)) bodyPayload.temperature = temperature;

      const endpointUrl = buildUrl(active.baseUrl, "/chat/completions");
      let activePayload = { ...bodyPayload };
      let res = await fetch(endpointUrl, {
        method: "POST",
        headers,
        signal: options.signal,
        body: JSON.stringify(activePayload),
      });
      let cachedErr = null;
      for (let attempt = 0; attempt < 3 && !res.ok && (res.status === 400 || res.status === 422); attempt++) {
        try { cachedErr = await res.json(); } catch { cachedErr = {}; }
        const errMsg = String(cachedErr?.error?.message || cachedErr?.message || "");
        const fb = { ...activePayload };
        let changed = false;
        if (fb.max_tokens > 8192 && /max_tokens|output_tokens|token|range|exceed|limit/i.test(errMsg)) {
          const capM = /(?:<=|max(?:imum)?|up to|range\s*\[\s*\d+\s*,\s*|between\s+\d+\s+and\s+)(\d{4,5})/i.exec(errMsg);
          const parsedCap = capM ? Number(capM[1]) : 0;
          fb.max_tokens = parsedCap >= 2048 && parsedCap < fb.max_tokens ? parsedCap : (fb.max_tokens > 16384 ? 16384 : 8192);
          changed = true;
        }
        if (Array.isArray(fb.messages?.[0]?.content) && /cache_control|content|array|string|system|invalid/i.test(errMsg)) {
          fb.messages = [{ role: "system", content: system }, ...fb.messages.slice(1)];
          changed = true;
        }
        if (fb.reasoning_effort && (!changed || /reasoning_effort|unknown|extra|unrecognized|unsupported/i.test(errMsg))) {
          delete fb.reasoning_effort;
          changed = true;
        }
        if (fb.prompt_cache_key && (!changed || /prompt_cache_key|unknown|extra|unrecognized|unsupported/i.test(errMsg))) {
          delete fb.prompt_cache_key;
          changed = true;
        }
        if (fb.stream_options && (!changed || /stream_options|unknown|extra|unrecognized/i.test(errMsg))) {
          delete fb.stream_options;
          changed = true;
        }
        if (!changed) break;
        activePayload = fb;
        cachedErr = null;
        res = await fetch(endpointUrl, {
          method: "POST",
          headers,
          signal: options.signal,
          body: JSON.stringify(activePayload),
        });
      }
      if (!res.ok) {
        let msg = "HTTP " + res.status;
        try {
          const err = cachedErr || await res.json();
          msg = err?.error?.message || err?.message || msg;
        } catch {}
        throw buildApiHttpError(res.status, msg);
      }
      if (stream && res.body && res.headers.get("content-type")?.includes("text/event-stream")) {
        const out = await readSSE(res, meta, options.onChunk);
        if (!out.text) throw new Error("模型未返回文本内容。");
        return out;
      }
      const data = await res.json();
      const choice = data?.choices?.[0]?.message;
      const text = String(choice?.content || "").trim();
      if (!text) throw new Error("模型未返回文本内容。");
      return finalizeNonStream(
        text,
        String(choice?.reasoning_content || "").trim(),
        data?.model,
        data?.usage,
        meta,
        data?.choices?.[0]?.finish_reason || null
      );
    } catch (e) {
      if (e?.retryable === false || e?.status === 402 || e?.code === "INSUFFICIENT_BALANCE") throw e;
      const wrapped = new Error(formatDirectError(e));
      if (e?.status) wrapped.status = e.status;
      if (e?.retryable != null) wrapped.retryable = e.retryable;
      throw wrapped;
    }
  }

  async function benchmark(onChunk) {
    return chat(
      [{ role: "user", content: "用两句话简要说明夏普比率与最大回撤的区别（约80字）。" }],
      {
        domain: "bench",
        system: "你是金融助手，请简明精准地用约80字中文直接作答。",
        stream: true,
        maxTokens: 160,
        temperature: 0.2,
        onChunk: onChunk || (() => {}),
      }
    );
  }

  function repairAndExtractJSON(src) {
    const objIdx = src.indexOf("{");
    const arrIdx = src.indexOf("[");
    const start = objIdx >= 0 && (arrIdx < 0 || objIdx < arrIdx) ? objIdx : arrIdx;
    if (start < 0) return null;
    let inStr = false, esc = false;
    const stack = [];
    let out = "";
    for (let i = start; i < src.length; i++) {
      const ch = src[i];
      if (inStr) {
        if (esc) {
          if (/["\\/bfnrt]/.test(ch) || (ch === "u" && /^[0-9a-fA-F]{4}/.test(src.slice(i + 1, i + 5)))) {
            out += "\\" + ch;
          } else {
            out += "\\\\" + ch;
          }
          esc = false;
        } else if (ch === "\\") {
          esc = true;
        } else if (ch === '"') {
          inStr = false;
          out += ch;
        } else if (ch === "\n") {
          out += "\\n";
        } else if (ch === "\r") {
          out += "\\r";
        } else if (ch === "\t") {
          out += "\\t";
        } else {
          out += ch;
        }
        continue;
      }
      if (ch === '"') {
        inStr = true;
        out += ch;
      } else if (ch === "{") {
        stack.push("}");
        out += ch;
      } else if (ch === "[") {
        stack.push("]");
        out += ch;
      } else if (ch === "}" || ch === "]") {
        if (!stack.length) break;
        const expected = stack[stack.length - 1];
        if (ch === expected) {
          stack.pop();
          out += ch;
          if (stack.length === 0) return out;
        } else if (ch === "]" && expected === "}") {
          // Drop stray unmatched ']' inside object (e.g. LLM emitting '}] }' after prior calls:[...] turns)
          continue;
        } else if (ch === "}" && expected === "]") {
          stack.pop();
          out += "]";
          if (stack.length && stack[stack.length - 1] === "}") {
            stack.pop();
            out += "}";
            if (stack.length === 0) return out;
          }
        }
      } else {
        out += ch;
      }
    }
    return null;
  }

  function parseLooseJSON(raw) {
    const s = String(raw || "").trim();
    const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(s);
    const candidate = fenced ? fenced[1].trim() : s;
    const repairEscapes = (str) => str.replace(/(?<!\\)\\(?!["\\/bfnrtu])/g, "\\\\");
    const tryParse = (str) => {
      try {
        return JSON.parse(str);
      } catch {
        return JSON.parse(repairEscapes(str));
      }
    };
    try {
      return tryParse(candidate);
    } catch {
      const balanced = repairAndExtractJSON(candidate);
      if (balanced) {
        try {
          return JSON.parse(balanced);
        } catch {}
      }
      const start = candidate.indexOf("{");
      const end = candidate.lastIndexOf("}");
      if (start >= 0 && end > start) {
        return tryParse(candidate.slice(start, end + 1));
      }
      throw new Error("模型未返回合法 JSON 结构。");
    }
  }

  function compactProfiles(profiles) {
    return profiles.map((p) => ({
      name: p.name,
      label: p.label || undefined,
      type: p.isNum ? "num" : p.isDateStr ? "date" : "str",
      range: p.isNum && p.min != null ? [p.min, p.max] : undefined,
      samples: (p.samples || []).slice(0, 4),
    }));
  }

  async function recognizeSchemaAI(profiles, { question = "", mode = "research" } = {}) {
    const wide = profiles.length > 30;
    const payload = wide ? profiles.map(p=>[p.name,p.label||"",p.isNum?"数值":"文本"]) : compactProfiles(profiles);
    const prompt =
      `任务模式：${mode === "quant" ? "量化行情回测（识别日期列 dateCol 与收盘价列 priceCol）" : "金融实证研究（识别变量含义并推荐回归角色）"}。\n` +
      (question ? `研究问题：${question}\n` : "") +
      `字段概要：\n${JSON.stringify(payload)}\n\n` +
      (wide ? "字段较多：columns 仅解释最终选定的角色（最多 8 列）。字段原名和标签已由工作台完整保留。公司股票代码优先于地区和行业代码；year/年份优先于认定年。候选角色不明确时留空。\\n" : "") +
      `请返回如下 JSON（所有字段名必须严格来自上方输入）：\n` +
      `{"columns":{"字段名":{"canonical":"中文金融标准含义","role":"y|x|control|idCol|timeCol|dateCol|priceCol|ivCol|mediatorCol|groupCol|altYCol|other","reason":"简短依据"}},"roles":{"y":"","x":"","controls":[],"idCol":"","timeCol":"","dateCol":"","priceCol":"","ivCol":"","mediatorCol":"","groupCol":"","altYCol":""}}`;
    const res = await chat([{ role: "user", content: prompt }], {
      domain: "schema",
      stream: false,
      temperature: 0.1,
      maxTokens: wide ? 3000 : 2400,
      json: true,
    });
    const parsed = parseLooseJSON(res.text);
    return {
      columns: parsed.columns || {},
      roles: parsed.roles || {},
      model: res.model,
      telemetry: res.telemetry,
      source: "ai",
    };
  }

  async function alignVariablesAI(profilesA, profilesB, nameA = "表 A", nameB = "表 B") {
    const prompt =
      `请识别以下两份金融/实证数据表中表达**相同经济或金融含义的变量**（即使变量名完全不同、分别是中英文、或是 CSMAR/Wind/Compustat 代码与中文名对照）：\n\n` +
      `【表 A：${nameA}】\n${JSON.stringify(compactProfiles(profilesA))}\n\n` +
      `【表 B：${nameB}】\n${JSON.stringify(compactProfiles(profilesB))}\n\n` +
      `请严格返回 JSON，仅配对真正含义一致的变量（一对一匹配），并标注是否适合作为横向合并主键（如企业代码、年份/日期）：\n` +
      `{"matches":[{"left":"表A字段名","right":"表B字段名","canonical":"统一标准金融含义","confidence":0.95,"isKey":false,"reason":"简短说明为何两者为同一变量"}]}`;
    const res = await chat([{ role: "user", content: prompt }], {
      domain: "schema",
      stream: false,
      temperature: 0.1,
      maxTokens: 1600,
    });
    const parsed = parseLooseJSON(res.text);
    const validA = new Set(profilesA.map((p) => p.name));
    const validB = new Set(profilesB.map((p) => p.name));
    const matches = (Array.isArray(parsed.matches) ? parsed.matches : [])
      .filter((m) => m && validA.has(m.left) && validB.has(m.right))
      .map((m) => ({
        left: m.left,
        right: m.right,
        canonical: String(m.canonical || m.left),
        confidence: Math.max(0.1, Math.min(1, Number(m.confidence) || 0.85)),
        isKey: Boolean(m.isKey),
        sameName: m.left.toLowerCase() === m.right.toLowerCase(),
        reason: String(m.reason || "AI 语义识别为同一变量"),
      }));
    return { matches, model: res.model, telemetry: res.telemetry, source: "ai" };
  }

  function extractBlock(text, tag) {
    const rx = new RegExp("```" + tag + "\\s*([\\s\\S]*?)```", "i");
    const match = rx.exec(text);
    if (!match) return { cleanText: text, spec: null };
    let spec = null;
    try {
      spec = JSON.parse(match[1].trim());
    } catch {}
    const cleanText = (text.slice(0, match.index) + text.slice(match.index + match[0].length)).trim();
    return { cleanText, spec };
  }

  const ready = detectServer();

  globalThis.FinAPI = Object.freeze({
    PRESETS,
    CONTEXT_PRESETS,
    ready,
    SYSTEM_PROMPTS,
    parseLooseJSON,
    detectServer,
    subscribe,
    subscribeTelemetry,
    getStatus,
    getActiveProfile,
    getContextPreset,
    setContextWindow,
    setRouting,
    setRememberKey,
    setSearchKeys,
    setActive,
    upsertProfile,
    removeProfile,
    fetchModels,
    testConnection,
    chat,
    benchmark,
    recognizeSchemaAI,
    alignVariablesAI,
    estimateTokens,
    estimatePromptTokens,
    normalizeUsage,
    formatTokens,
    getUsageStats,
    resetUsage,
    extractBlock,
  });
})();
