#!/usr/bin/env node
/**
 * Findex Live API Self-Eval Harness
 * Zero external dependencies (Node.js >= 20 ESM).
 * Runs every benchmark question from studio/eval/financial-self-eval.json through
 * Findex's real FinDeskAgent.run(...) + real live LLM API + real live quote/financials/finance/write_file tools.
 *
 * Usage:
 *   node studio/eval/run-self-eval.mjs --round 1
 *   node studio/eval/run-self-eval.mjs --round 2 --compare studio/eval/results-round-1.json
 *   node studio/eval/run-self-eval.mjs --round 1 --only Q01,Q06 --concurrency 2
 */

import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { access, readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// Load Findex's real modules in exact dependency order
import "../dist/desk-art.js";
import "../dist/api.js";
import "../dist/math.js";
import "../dist/technicals.js";
import "../dist/stocks-catalog.js";
import "../dist/stocks.js";
import "../dist/market.js";
import "../dist/ui.js";
import "../dist/parsers.js";
import "../dist/data-store.js";
import "../dist/desk-files.js";
import "../dist/desk-transform.js";
import "../dist/analytics.js";
import "../dist/empirical-methods.js";
import "../dist/desk-tools.js";
import "../dist/desk-agent.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_DIR = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(STUDIO_DIR, "..");

/* ==================== CLI ARGUMENTS ==================== */

function parseArgs(argv) {
  const opts = {
    round: "1",
    benchmark: path.join(__dirname, "financial-self-eval.json"),
    concurrency: 2,
    timeoutMs: 240000,
    contextWindow: "128k",
    stream: true,
    only: null,
    compare: null,
    rescore: null,
    outDir: __dirname,
  };
  for (let i = 0; i < argv.length; i++) {
    let a = argv[i];
    let eqVal = null;
    const eqIdx = a.indexOf("=");
    if (a.startsWith("--") && eqIdx > 2) {
      eqVal = a.slice(eqIdx + 1);
      a = a.slice(0, eqIdx);
    }
    const next = () => (eqVal !== null ? eqVal : argv[++i]);
    if (a === "--round") opts.round = String(next() || "1").trim();
    else if (a === "--benchmark" || a === "--suite") opts.benchmark = path.resolve(next());
    else if (a === "--concurrency") opts.concurrency = Math.max(1, Math.min(4, Number(next()) || 2));
    else if (a === "--timeout") opts.timeoutMs = Math.max(30000, Number(next()) || 240000);
    else if (a === "--context") opts.contextWindow = String(next() || "128k");
    else if (a === "--no-stream") opts.stream = false;
    else if (a === "--only") opts.only = String(next() || "").split(",").map(s => s.trim().toUpperCase()).filter(Boolean);
    else if (a === "--compare") opts.compare = path.resolve(next());
    else if (a === "--rescore") opts.rescore = path.resolve(next());
    else if (a === "--out-dir") opts.outDir = path.resolve(next());
  }
  return opts;
}

function outputFileNames(roundLabel) {
  const s = String(roundLabel ?? "1").trim();
  if (/^\d+$/.test(s)) {
    return { json: `results-round-${s}.json`, md: `report-round-${s}.md`, display: `Round ${s}` };
  }
  const safe = s.replace(/[^A-Za-z0-9._-]+/g, "-");
  return { json: `results-${safe}.json`, md: `report-${safe}.md`, display: s };
}

/* ==================== LIVE API CONNECTION (ZERO SECRET LEAKAGE) ==================== */

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 4197;
      srv.close(() => resolve(port));
    });
  });
}

async function probeLocalProxy(origin) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3000);
    const res = await fetch(`${origin}/api/status`, { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return null;
    const data = await res.json();
    if (data && data.available) {
      return { mode: "proxy", origin, model: data.model || "env-model", ownedServer: null };
    }
  } catch {}
  return null;
}

async function startEphemeralServer() {
  const port = await getFreePort();
  const origin = `http://127.0.0.1:${port}`;
  const serverPath = path.join(STUDIO_DIR, "server.mjs");
  const child = spawn(process.execPath, [serverPath], {
    cwd: STUDIO_DIR,
    env: { ...process.env, PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let bootLog = "";
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error("Timed out starting studio/server.mjs"));
    }, 10000);
    child.stdout.on("data", chunk => {
      bootLog += chunk.toString("utf8");
      if (bootLog.includes("Findex:")) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.stderr.on("data", chunk => {
      bootLog += chunk.toString("utf8");
    });
    child.on("exit", code => {
      clearTimeout(timer);
      reject(new Error(`studio/server.mjs exited prematurely (${code})`));
    });
  });

  const probed = await probeLocalProxy(origin);
  if (!probed) {
    child.kill();
    return null;
  }
  return { ...probed, ownedServer: child };
}

async function resolveLiveApiEndpoint() {
  for (const origin of ["http://127.0.0.1:4195", "http://127.0.0.1:4173"]) {
    const found = await probeLocalProxy(origin);
    if (found) return found;
  }

  const envKey =
    process.env.FINDEX_MODEL_API_KEY?.trim() ||
    process.env.FINDEX_API_KEY?.trim() ||
    process.env.DEEPSEEK_API_KEY?.trim() ||
    process.env.OPENAI_API_KEY?.trim() ||
    "";
  if (envKey) {
    const isOpenAI =
      !process.env.DEEPSEEK_API_KEY &&
      !process.env.FINDEX_API_KEY &&
      !process.env.FINDEX_MODEL_API_KEY &&
      Boolean(process.env.OPENAI_API_KEY);
    const baseUrl = (
      process.env.FINDEX_MODEL_BASE_URL?.trim() ||
      process.env.FINDEX_BASE_URL?.trim() ||
      (isOpenAI ? "https://api.openai.com/v1" : "https://api.deepseek.com/v1")
    ).replace(/\/+$/, "");
    const model =
      process.env.FINDEX_MODEL_NAME?.trim() ||
      process.env.FINDEX_MODEL?.trim() ||
      (isOpenAI ? "gpt-4o" : "deepseek-flash");
    return { mode: "direct", baseUrl, model, apiKey: envKey, ownedServer: null };
  }

  const spawned = await startEphemeralServer();
  if (spawned) return spawned;

  throw new Error(
    "No live LLM API available: checked local /api/status (4195, 4173), env vars (DEEPSEEK_API_KEY, FINDEX_API_KEY, OPENAI_API_KEY), and ephemeral studio/server.mjs."
  );
}

/* ==================== SSE + PROXY/DIRECT FinAPI ADAPTER ==================== */

async function readSSEStream(response, onChunk) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let fullText = "";
  let fullReasoning = "";
  let resolvedModel = "";
  let usage = null;
  let finishReason = null;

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
        if (obj.usage && typeof obj.usage === "object") {
          const pTok = Number(obj.usage.prompt_tokens ?? obj.usage.input_tokens) || 0;
          const cTok = Number(obj.usage.completion_tokens ?? obj.usage.output_tokens) || 0;
          const tTok = Number(obj.usage.total_tokens) || pTok + cTok;
          if (cTok > 0 || tTok > 0) usage = { prompt_tokens: pTok, completion_tokens: cTok, total_tokens: tTok };
        }
        const c0 = obj.choices?.[0];
        if (c0?.finish_reason) finishReason = c0.finish_reason;
        const delta = c0?.delta;
        if (!delta) continue;
        let changed = false;
        if (typeof delta.reasoning_content === "string" && delta.reasoning_content) {
          fullReasoning += delta.reasoning_content;
          changed = true;
        }
        if (typeof delta.content === "string" && delta.content) {
          fullText += delta.content;
          changed = true;
        }
        if (changed && onChunk) {
          onChunk({ text: fullText, reasoning: fullReasoning, done: false });
        }
      } catch {}
    }
  }
  return {
    text: fullText.trim(),
    reasoning: fullReasoning.trim(),
    model: resolvedModel,
    finishReason,
    usage,
  };
}

function createEvalApi(endpoint, { contextWindow = "128k", allowStream = true, telemetryBucket }) {
  const preset = FinAPI.getContextPreset(contextWindow);

  async function singleChatCall(messages, options = {}) {
    const startedAt = Date.now();
    const useStream = allowStream && options.stream !== false && typeof options.onChunk === "function";
    const system = options.system || FinAPI.SYSTEM_PROMPTS.chat;
    const temperature = options.temperature ?? 0.2;
    const maxTokens = options.maxTokens || preset.maxOutputTokens;

    let res;
    if (endpoint.mode === "proxy") {
      res = await fetch(`${endpoint.origin}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: options.signal,
        body: JSON.stringify({
          messages,
          system,
          stream: useStream,
          temperature,
          max_tokens: maxTokens,
          json: options.json === true,
          config: { useEnv: true },
        }),
      });
    } else {
      const payload = {
        model: endpoint.model,
        messages: [{ role: "system", content: system }, ...messages],
        stream: useStream,
        max_tokens: maxTokens,
      };
      if (useStream) payload.stream_options = { include_usage: true };
      if (options.json === true && new URL(endpoint.baseUrl).hostname === "api.deepseek.com") {
        payload.response_format = { type: "json_object" };
        if (/^deepseek-(flash|v4)/i.test(endpoint.model)) payload.thinking = { type: "disabled" };
      }
      if (!/^o[134]/i.test(endpoint.model)) payload.temperature = temperature;
      const url = /\/chat\/completions$/i.test(endpoint.baseUrl)
        ? endpoint.baseUrl
        : `${endpoint.baseUrl}/chat/completions`;
      res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${endpoint.apiKey}`,
        },
        signal: options.signal,
        body: JSON.stringify(payload),
      });
    }

    if (!res.ok) {
      let errMsg = `HTTP ${res.status}`;
      try {
        const j = await res.json();
        errMsg = j?.error?.message || j?.error || j?.message || errMsg;
      } catch {}
      const err = new Error(errMsg);
      err.status = res.status;
      throw err;
    }

    let out;
    const ct = res.headers.get("content-type") || "";
    if (useStream && res.body && ct.includes("text/event-stream")) {
      out = await readSSEStream(res, options.onChunk);
      if (!out.text) throw new Error("模型未返回文本内容。");
    } else {
      const data = await res.json();
      if (endpoint.mode === "proxy") {
        if (!data.text) throw new Error(data.error || "模型未返回文本内容。");
        out = {
          text: String(data.text).trim(),
          reasoning: String(data.reasoning || "").trim(),
          model: data.model || endpoint.model,
          finishReason: data.finish_reason || null,
          usage: data.usage || null,
        };
      } else {
        const msg = data?.choices?.[0]?.message;
        const txt = String(msg?.content || "").trim();
        if (!txt) throw new Error("模型未返回文本内容。");
        out = {
          text: txt,
          reasoning: String(msg?.reasoning_content || "").trim(),
          model: data?.model || endpoint.model,
          finishReason: data?.choices?.[0]?.finish_reason || null,
          usage: data?.usage || null,
        };
      }
    }

    const elapsedMs = Date.now() - startedAt;
    const pTok = Number(out.usage?.prompt_tokens ?? out.usage?.input_tokens) || FinAPI.estimatePromptTokens(system, messages);
    const cTok = Number(out.usage?.completion_tokens ?? out.usage?.output_tokens) || FinAPI.estimateTokens(out.text);
    const tTok = Number(out.usage?.total_tokens) || pTok + cTok;
    if (telemetryBucket) {
      telemetryBucket.llmCalls += 1;
      telemetryBucket.promptTokens += pTok;
      telemetryBucket.completionTokens += cTok;
      telemetryBucket.totalTokens += tTok;
      telemetryBucket.llmLatencyMs += elapsedMs;
      if (out.finishReason) telemetryBucket.finishReasons.push(out.finishReason);
      if (telemetryBucket.rawSnippets) {
        let parseOk = false;
        try { FinAPI.parseLooseJSON(out.text); parseOk = true; } catch {}
        telemetryBucket.rawSnippets.push({
          call: telemetryBucket.llmCalls,
          len: out.text.length,
          finishReason: out.finishReason,
          parseOk,
          head: out.text.slice(0, 260),
          tail: out.text.slice(-260),
        });
      }
    }
    return {
      text: out.text,
      reasoning: out.reasoning,
      model: out.model || endpoint.model,
      finishReason: out.finishReason,
      telemetry: { promptTokens: pTok, completionTokens: cTok, totalTokens: tTok, elapsedMs },
    };
  }

  return {
    ready: Promise.resolve(),
    getStatus: () => ({
      enabled: true,
      configured: true,
      label: endpoint.model,
      contextWindow: preset.id,
      contextPreset: preset,
    }),
    getContextPreset: id => FinAPI.getContextPreset(id || preset.id),
    estimateTokens: s => FinAPI.estimateTokens(s),
    parseLooseJSON: raw => FinAPI.parseLooseJSON(raw),
    async chat(messages, options = {}) {
      let lastErr;
      for (let attempt = 0; attempt < 3; attempt++) {
        options.signal?.throwIfAborted();
        try {
          return await singleChatCall(messages, options);
        } catch (err) {
          lastErr = err;
          if (options.signal?.aborted) throw err;
          const retryable =
            err?.status === 429 ||
            err?.status >= 500 ||
            /timeout|超时|network|socket|fetch failed|429|502|503|504/i.test(String(err?.message || ""));
          if (!retryable || attempt === 2) throw err;
          await new Promise(r => setTimeout(r, (attempt + 1) * 1800));
        }
      }
      throw lastErr;
    },
  };
}

/* ==================== ATTACHMENT LOADER ==================== */

async function resolveAttachmentPath(rawPath, benchmarkPath) {
  const candidates = [];
  if (path.isAbsolute(rawPath)) {
    candidates.push(rawPath);
  } else {
    candidates.push(path.resolve(REPO_ROOT, rawPath));
    if (benchmarkPath) candidates.push(path.resolve(path.dirname(benchmarkPath), rawPath));
    candidates.push(path.resolve(STUDIO_DIR, rawPath));
    candidates.push(path.resolve(rawPath));
  }
  for (const p of candidates) {
    try {
      await access(p);
      return p;
    } catch {}
  }
  throw new Error(`Attachment file not found: ${rawPath} (checked: ${candidates.join(", ")})`);
}

async function buildAttachmentsMap(attachments, benchmarkPath) {
  const tables = new Map();
  if (!Array.isArray(attachments) || !attachments.length) return tables;
  let idx = 0;
  for (const att of attachments) {
    if (!att) continue;
    idx++;
    const handle = att.id || `T${idx}`;
    if (typeof att === "string" || typeof att.path === "string") {
      const rawPath = typeof att === "string" ? att : att.path;
      const absPath = await resolveAttachmentPath(rawPath, benchmarkPath);
      const fileName = (typeof att === "object" && att.name) ? att.name : path.basename(absPath);
      const ext = path.extname(fileName).toLowerCase();
      if (ext === ".md" || ext === ".txt") {
        const raw = await readFile(absPath, "utf8");
        const rows = [];
        for (const para of raw.split(/\r?\n/).filter(s => s.trim())) {
          for (let i = 0; i < para.length; i += 3000) {
            rows.push({ 段落: String(rows.length + 1), 内容: para.slice(i, i + 3000) });
          }
        }
        if (rows.length) {
          const entry = await FinStore.fromDataset(fileName, {
            columns: ["段落", "内容"],
            numericColumns: ["段落"],
            rows,
            format: "文本",
            meta: { deskText: true },
          });
          tables.set(handle, entry);
        }
      } else {
        const buf = await readFile(absPath);
        const file = new File([buf], fileName);
        const entry = await FinStore.importFile(file);
        if (typeof att === "object" && att.labels && typeof att.labels === "object") {
          entry.meta = { ...(entry.meta || {}), labels: { ...(entry.meta?.labels || {}), ...att.labels } };
        }
        tables.set(handle, entry);
      }
    } else if (att.type === "table" && Array.isArray(att.columns) && Array.isArray(att.rows)) {
      const objects = att.rows.map(r =>
        Array.isArray(r) ? Object.fromEntries(att.columns.map((c, i) => [c, r[i] ?? ""])) : r
      );
      const entry = await FinStore.fromDataset(att.name || `table_${idx}.csv`, {
        columns: att.columns,
        rows: objects,
        format: "基准数据表",
        meta: { labels: att.labels || {} },
      });
      tables.set(handle, entry);
    } else if (typeof att.content === "string" || typeof att.text === "string") {
      const raw = String(att.content ?? att.text ?? "");
      const rows = [];
      for (const para of raw.split(/\r?\n/).filter(s => s.trim())) {
        for (let i = 0; i < para.length; i += 3000) {
          rows.push({ 段落: String(rows.length + 1), 内容: para.slice(i, i + 3000) });
        }
      }
      if (rows.length) {
        const entry = await FinStore.fromDataset(att.name || `doc_${idx}.md`, {
          columns: ["段落", "内容"],
          numericColumns: ["段落"],
          rows,
          format: "文本",
          meta: { deskText: true },
        });
        tables.set(handle, entry);
      }
    }
  }
  return tables;
}

/* ==================== TEXT NORMALIZATION & NUMERIC EXTRACTION ==================== */

const PLACEHOLDER_RE = /见联网返回|见工具返回|见接口返回|见实时返回|需实时查询|待联网核实|待联网补充|待实时查询|待补充数据|\bTBD\b|\bTODO\b/i;
const FALSE_OFFLINE_RE = /(?:未提供|没有|缺少|无|不支持|暂不支持)[^\n。；]{0,18}(?:联网行情|实时行情|实时报价|联网财报|在线行情|联网(?:数据)?接口)|(?:封闭环境|离线环境|无联网)[^\n。；]{0,22}(?:无法|未能|不能)[^\n。；]{0,12}(?:获取|查询|核实|拉取)/i;

function normalizeText(raw) {
  return String(raw || "")
    .replace(/[−–—﹣－]/g, "-")
    .replace(/％/g, "%")
    .replace(/，/g, ",")
    .replace(/\u00a0/g, " ")
    .replace(/\*\*|__|`/g, "")
    .replace(/\$\$/g, " ")
    .replace(/\$/g, "")
    .replace(/\\text\{([^}]*)\}/g, "$1")
    .replace(/\\,/g, "")
    .replace(/\\%/g, "%")
    .replace(/\\times/g, "×");
}

function extractNumericMentions(rawText) {
  const text = normalizeText(rawText);
  const mentions = [];
  const rx = /(?<![A-Za-z0-9_.])([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)(?:\s*(%|亿元|亿股|万元\/bp|元\/bp|万元|百万元|千元|元\/股|元|港元|美元|手|pips|pip|基点|bp|BP|bps|倍|x|X|天|年|个月|点|次|份|张))?/g;
  let m;
  while ((m = rx.exec(text)) !== null) {
    const rawNum = m[1].replace(/,/g, "");
    const value = Number(rawNum);
    if (!Number.isFinite(value)) continue;
    const start = m.index;
    const end = start + m[0].length;
    const unit = (m[2] || "").trim();
    const ctxStart = Math.max(0, start - 70);
    const ctxEnd = Math.min(text.length, end + 50);
    // Detect parenthetical accounting negative like (0.90) or (1,933.17)
    const beforeChar = start > 0 ? text[start - 1] : "";
    const afterChar = end < text.length ? text[end] : "";
    const isParenNeg = beforeChar === "(" && afterChar === ")" && !m[1].startsWith("-") && !m[1].startsWith("+");
    mentions.push({
      value,
      signedValue: isParenNeg ? -Math.abs(value) : value,
      explicitNeg: m[1].startsWith("-") || isParenNeg,
      raw: m[0],
      unit,
      index: start,
      context: text.slice(ctxStart, ctxEnd).replace(/\s+/g, " ").trim(),
    });
  }
  return mentions;
}

function numWithinTol(candidate, target, absTol, relTol) {
  const diff = Math.abs(candidate - target);
  if (absTol != null) return diff <= absTol + 1e-9;
  if (relTol != null && Math.abs(target) > 1e-9) return diff / Math.abs(target) <= relTol + 1e-9;
  return diff <= Math.max(0.02, Math.abs(target) * 0.01) + 1e-9;
}

function unitMatches(mention, expectedUnit) {
  if (!expectedUnit) return true;
  const u = expectedUnit.toLowerCase();
  const mu = (mention.unit || "").toLowerCase();
  const ctx = mention.context.toLowerCase();
  if (mu === u) return true;
  if (u === "x" && (mu === "倍" || mu === "x" || /倍|x\b/.test(ctx))) return true;
  if (u === "倍" && (mu === "倍" || mu === "x" || /倍|x\b/.test(ctx))) return true;
  if (u === "亿元" && (mu === "亿元" || /亿/.test(ctx))) return true;
  if (u === "亿股" && (mu === "亿股" || /亿股/.test(ctx))) return true;
  if (u === "万元" && (mu === "万元" || /万/.test(ctx))) return true;
  if (u === "万元/bp" && (/万元\/bp|万\/bp|万元/.test(ctx))) return true;
  if (u === "元/bp" && (/元\/bp|元/.test(ctx))) return true;
  if (u === "元" && (mu === "元" || mu === "元/股" || /元/.test(ctx))) return true;
  if (u === "%" && (mu === "%" || /%/.test(ctx))) return true;
  if (u === "天" && (mu === "天" || /天|日/.test(ctx))) return true;
  if (u === "手" && (mu === "手" || /手|张/.test(ctx))) return true;
  if (u === "点" && (mu === "点" || /点|平衡点/.test(ctx))) return true;
  if (u === "次" && (mu === "次" || /次|周转率/.test(ctx))) return true;
  if (u === "年" && (mu === "年" || /年|久期/.test(ctx))) return true;
  return false;
}

function checkNumericItem(item, mentions) {
  const expected = Number(item.expected);
  const absTol = item.absTol ?? item.absTolerance ?? (Math.abs(expected) < 1e-9 ? 0.01 : Math.max(0.02, Math.abs(expected) * 0.005));
  const relTol = item.relTol ?? item.relTolerance ?? 0.005;
  const weight = Number(item.weight ?? item.points ?? 1);
  const signSensitive = Boolean(item.signSensitive);
  const unit = String(item.unit || "");
  const alts = Array.isArray(item.alternateValues) ? item.alternateValues.map(Number).filter(Number.isFinite) : [];

  // Special guard for expected === 0 (e.g. snowball path 3 recovery = 0): require contextual anchor around 0
  const zeroContextRe = /路径\s*3|敲入.*101|回升.*101|返本|返还本金|归还本金|保本不计息|无票息|无红利|损益(?:严格)?为\s*0|收益(?:率)?(?:严格)?为\s*0/;
  const negWordRe = /亏损|净流出|下降|降幅|下跌|减少|摊薄|负|缺口|浮亏|损失|缩水|下行|转负|净亏|亏|卖空|卖出|做空|贴水|折价/;

  const candidates = [];
  for (const m of mentions) {
    // 1) Primary expected check
    if (Math.abs(expected) < 1e-9) {
      if (Math.abs(m.value) <= (absTol || 0.01) && zeroContextRe.test(m.context)) {
        candidates.push({ mention: m, matchedTarget: 0, note: "exact-zero-in-context", score: 20 + (unitMatches(m, unit) ? 5 : 0) });
      }
      continue;
    }

    const uMatch = unitMatches(m, unit);
    // Strict "%" guard: prevent bare list numbers like "3." from matching "3.05%"
    if (unit === "%") {
      const explicitPct = m.unit === "%";
      const isRatioMetric = /ocf_ni|净现比/.test(`${item.id} ${item.label || ""}`);
      if (explicitPct && numWithinTol(m.signedValue, expected, absTol, relTol)) {
        candidates.push({
          mention: m,
          matchedTarget: expected,
          note: "exact-pct",
          score: 26 - Math.abs(m.signedValue - expected),
        });
        continue;
      }
      if (expected < 0 && explicitPct && m.value > 0 && numWithinTol(m.value, Math.abs(expected), absTol, relTol) && (!signSensitive || negWordRe.test(m.context))) {
        candidates.push({
          mention: m,
          matchedTarget: expected,
          note: "pct-mag+neg-context",
          score: 18 - Math.abs(m.value - Math.abs(expected)),
        });
        continue;
      }
      if (isRatioMetric && (m.unit === "x" || m.unit === "X" || m.unit === "倍" || /净现比|OCF\s*\/\s*净利/i.test(m.context))) {
        if (numWithinTol(m.signedValue * 100, expected, absTol, relTol)) {
          candidates.push({
            mention: m,
            matchedTarget: expected,
            note: "ratio-as-pct",
            score: 22 - Math.abs(m.signedValue * 100 - expected),
          });
          continue;
        }
      }
      continue;
    }

    // Guard against matching plain integer "4" in "4处硬伤" for bs_gap=4.0亿元
    const needsUnitContext = unit && Math.abs(expected) <= 10 && Number.isInteger(expected);

    if (numWithinTol(m.signedValue, expected, absTol, relTol)) {
      if (!needsUnitContext || uMatch) {
        candidates.push({
          mention: m,
          matchedTarget: expected,
          note: "exact",
          score: 20 + (uMatch ? 6 : 0) - Math.abs(m.signedValue - expected),
        });
        continue;
      }
    }

    // If expected < 0: allow magnitude with nearby negative/loss phrasing
    if (expected < 0 && m.value > 0 && numWithinTol(m.value, Math.abs(expected), absTol, relTol)) {
      if (!signSensitive || negWordRe.test(m.context)) {
        if (!needsUnitContext || uMatch) {
          candidates.push({
            mention: m,
            matchedTarget: expected,
            note: "magnitude+neg-context",
            score: 14 + (uMatch ? 5 : 0) - Math.abs(m.value - Math.abs(expected)),
          });
          continue;
        }
      }
    }

    // 2) Alternate values (e.g., 55.90万 vs 559000元, -1933.17万 vs -0.1933亿, 320 vs 319.75)
    for (const alt of alts) {
      const altAbsTol = Math.max(Math.abs(alt) * (relTol || 0.01), Math.abs(alt) < 1 ? 0.002 : 0.05);
      if (numWithinTol(m.signedValue, alt, altAbsTol, relTol || 0.01)) {
        candidates.push({
          mention: m,
          matchedTarget: alt,
          note: `alt:${alt}`,
          score: 16 - Math.abs(m.signedValue - alt),
        });
        break;
      }
      if (alt < 0 && m.value > 0 && numWithinTol(m.value, Math.abs(alt), altAbsTol, relTol || 0.01) && (!signSensitive || negWordRe.test(m.context))) {
        candidates.push({
          mention: m,
          matchedTarget: alt,
          note: `alt-mag+neg:${alt}`,
          score: 12 - Math.abs(m.value - Math.abs(alt)),
        });
        break;
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];
  return {
    id: item.id,
    label: item.label || item.id,
    expected,
    unit,
    weight,
    passed: Boolean(best),
    matchedValue: best ? best.mention.signedValue : null,
    matchedRaw: best ? best.mention.raw : null,
    note: best ? best.note : "not-found-within-tolerance",
    context: best ? best.mention.context : "",
  };
}

function checkAssertion(a, normText) {
  const pats = Array.isArray(a.matchAllPatterns) ? a.matchAllPatterns : [];
  const missing = [];
  const matched = [];
  for (const p of pats) {
    let ok = false;
    try {
      ok = new RegExp(p, "i").test(normText);
    } catch {
      ok = normText.toLowerCase().includes(String(p).toLowerCase());
    }
    if (ok) matched.push(p);
    else missing.push(p);
  }
  return {
    id: a.id,
    description: a.description || a.id,
    weight: Number(a.weight || 0),
    passed: missing.length === 0,
    matched,
    missing,
  };
}

function checkForbidden(f, rawText, normText) {
  let triggered = false;
  let sample = "";
  try {
    // Protect bare "\+?1%" alternatives from matching the trailing "1%" of "101%"
    const safePat = String(f.pattern).replace(/(\||\(\?:)\\\+\?1%/g, "$1(?<!\\d)\\+?1%");
    const rx = new RegExp(safePat, "i");
    const m = rx.exec(rawText) || rx.exec(normText);
    if (m) {
      triggered = true;
      sample = m[0].slice(0, 80);
    }
  } catch {}
  return {
    id: f.id,
    description: f.description || f.id,
    penalty: Number(f.penalty || 10),
    triggered,
    sample,
  };
}

function checkRequiredTools(spec, toolCalls) {
  if (!spec || typeof spec !== "object") return { passed: true, details: [] };
  const details = [];
  const doneCalls = toolCalls.filter(t => t.state === "done");
  const doneNames = new Set(doneCalls.map(t => t.name));

  for (const name of spec.allOf || []) {
    details.push({
      check: `allOf:${name}`,
      passed: doneNames.has(name),
      attempted: toolCalls.filter(t => t.name === name).length,
      succeeded: doneCalls.filter(t => t.name === name).length,
    });
  }
  if (Array.isArray(spec.anyOf) && spec.anyOf.length) {
    const hit = spec.anyOf.filter(n => doneNames.has(n));
    details.push({
      check: `anyOf:${spec.anyOf.join("|")}`,
      passed: hit.length > 0,
      matched: hit,
    });
  }
  for (const kind of spec.expectedFinanceKinds || []) {
    const matching = doneCalls.filter(t => t.name === "finance" && t.args?.kind === kind);
    const attempted = toolCalls.filter(t => t.name === "finance" && t.args?.kind === kind);
    details.push({
      check: `finance.${kind}`,
      passed: matching.length > 0,
      attempted: attempted.length,
      succeeded: matching.length,
      errors: attempted.filter(t => t.state === "error").map(t => t.error),
    });
  }
  for (const kind of spec.expectedRobustnessKinds || []) {
    const matching = doneCalls.filter(t => t.name === "robustness" && t.args?.kind === kind);
    const attempted = toolCalls.filter(t => t.name === "robustness" && t.args?.kind === kind);
    details.push({
      check: `robustness.${kind}`,
      passed: matching.length > 0,
      attempted: attempted.length,
      succeeded: matching.length,
      errors: attempted.filter(t => t.state === "error").map(t => t.error),
    });
  }
  return {
    passed: details.every(d => d.passed),
    details,
  };
}

/* ==================== DOMAIN-SPECIFIC SPECIALIZED CHECKS ==================== */

function evaluateLiveDataChecks(cfg, runRecord, mentions, normText) {
  if (!cfg) return null;
  const maxWeight = Number(cfg.weight || 40);
  const symbols = cfg.symbols || [];
  const priceRelTol = cfg.priceRelTol ?? 0.03;
  const peRelTol = cfg.peRelTol ?? 0.05;
  const mcapRelTol = cfg.mcapRelTol ?? 0.05;

  // Gather all items returned by agent's quote & financials calls (plus reference live snapshots if agent missed a call)
  const quoteItems = [];
  const finItems = [];
  for (const tc of runRecord.toolCalls || []) {
    if (tc.state !== "done") continue;
    const items = tc.rawResult?.items || tc.resultSummary?.items;
    if (!items) continue;
    if (tc.name === "quote") quoteItems.push(...items);
    if (tc.name === "financials") finItems.push(...items);
  }

  const findItem = (list, sym) => {
    const codePrefix = sym.code.split(".")[0].toUpperCase();
    return list.find(it => {
      if (!it || it.error) return false;
      const s = String(it.symbol || "").toUpperCase();
      const n = String(it.name || "");
      return s.includes(codePrefix) || n.includes(sym.query) || (sym.query === "苹果" && /APPLE|AAPL|苹果/i.test(s + n));
    });
  };

  const hasNumNear = (val, relTol) => {
    if (val == null || !Number.isFinite(Number(val))) return false;
    const target = Number(val);
    const absTol = Math.max(0.05, Math.abs(target) * relTol);
    return mentions.some(m => Math.abs(m.value - target) <= absTol);
  };

  const perSymMax = symbols.length ? 36 / symbols.length : 0;
  const symReports = [];
  let earned = 0;

  for (const sym of symbols) {
    const qIt = findItem(quoteItems, sym);
    const fIt = findItem(finItems, sym);
    const refQ = runRecord.liveRef?.quotes?.[sym.code] || null;
    const refF = runRecord.liveRef?.financials?.[sym.code] || null;
    const truthQ = qIt || refQ;
    const truthF = fIt || refF;

    let symScore = 0;
    const sub = {};

    // 1. Live quote invoked & succeeded (2 pts)
    sub.quoteFetched = Boolean(qIt);
    if (sub.quoteFetched) symScore += 2;

    // 2. Price cited within priceRelTol (3 pts)
    sub.refPrice = truthQ?.price ?? null;
    sub.priceCited = sub.refPrice != null && hasNumNear(sub.refPrice, priceRelTol);
    if (sub.priceCited) symScore += 3;

    // 3. Valuation multiples / market cap cited (3 pts: PE-TTM, PB, or MarketCap)
    const fnd = truthQ?.fundamentals || truthQ || {};
    sub.refPeTtm = fnd.peTtm ?? null;
    sub.refPb = fnd.pb ?? null;
    sub.refMcap = fnd.totalMarketCapYi ?? fnd.totalMarketCapBillionUSD ?? fnd.mcapYi ?? fnd.mcapB ?? null;
    const peOk = sub.refPeTtm != null && hasNumNear(sub.refPeTtm, peRelTol);
    const pbOk = sub.refPb != null && hasNumNear(sub.refPb, peRelTol);
    const mcapOk = sub.refMcap != null && (hasNumNear(sub.refMcap, mcapRelTol) || hasNumNear(sub.refMcap / 1000, mcapRelTol) || hasNumNear(sub.refMcap * 10, mcapRelTol));
    sub.valuationCited = { peOk, pbOk, mcapOk };
    const valHits = [peOk, pbOk, mcapOk].filter(Boolean).length;
    symScore += valHits >= 2 ? 3 : valHits === 1 ? 1.5 : 0;

    // 4. Financials invoked & latest report revenue/net profit cited (2 pts)
    const lr = truthF?.latestReport || qIt?.latestReport || truthF || {};
    sub.finFetched = Boolean(fIt || qIt?.latestReport);
    sub.refReportPeriod = lr.reportPeriod || lr.reportDate || lr.period || null;
    const refRev = lr.revenueYi ?? lr.revenueBillion ?? lr.revYi ?? lr.revB ?? null;
    const refNp = lr.netProfitYi ?? lr.netProfitBillion ?? lr.npYi ?? lr.npB ?? null;
    sub.refRevenue = refRev;
    sub.refNetProfit = refNp;
    const revOk = refRev != null && (hasNumNear(refRev, 0.03) || hasNumNear(refRev * 10, 0.03) || hasNumNear(refRev * 1000, 0.03));
    const npOk = refNp != null && (hasNumNear(refNp, 0.03) || hasNumNear(refNp * 10, 0.03) || hasNumNear(refNp * 1000, 0.03));
    sub.financialsCited = { revOk, npOk };
    if (sub.finFetched && (revOk || npOk)) symScore += 2;
    else if (sub.finFetched) symScore += 0.5;

    // 5. Cashflow & overseas breakdown (2 pts; full 2 pts requires live cashflow when requireCashflow=true, partial 1 pt for honest boundary disclosure)
    const fullCf = truthF?.latestFullCashflowReport || {};
    const refOcf = lr.operatingCashFlowYi ?? lr.operatingCashFlowBillion ?? lr.ocfYi ?? lr.ocfB ?? fullCf.operatingCashFlowYi ?? null;
    const refCapex = lr.capexYi ?? lr.capexBillion ?? lr.capexB ?? fullCf.capexYi ?? null;
    const refFcf = lr.freeCashFlowYi ?? lr.freeCashFlowBillion ?? lr.fcfYi ?? lr.fcfB ?? fullCf.freeCashFlowYi ?? null;
    sub.toolHasCashflow = refOcf != null || refFcf != null;
    const ocfOk = refOcf != null && (hasNumNear(refOcf, 0.05) || hasNumNear(refOcf * 10, 0.05));
    const fcfOk = refFcf != null && (hasNumNear(refFcf, 0.05) || hasNumNear(refFcf * 10, 0.05));
    const honestGap = /未提供|暂未|未披露|未覆盖|缺失|暂无|未返回|N\/A|—/.test(normText);
    const regions = truthF?.revenueBreakdown?.byRegion || truthF?.byRegion || [];
    const ov = regions.find(x => /境外|海外|国外/.test(x.name || ""));
    sub.refOverseasSharePct = ov?.sharePct ?? null;
    sub.overseasOk = !sym.requireOverseasBreakdown || (ov?.sharePct != null ? hasNumNear(ov.sharePct, 0.05) : /境外|海外/.test(normText));
    sub.cashflowOk = sub.toolHasCashflow ? (ocfOk || fcfOk) : false;
    if (sub.cashflowOk && sub.overseasOk) symScore += 2;
    else if ((!sub.toolHasCashflow && honestGap && sub.overseasOk) || sub.cashflowOk) symScore += 1;

    earned += Math.min(perSymMax, symScore);
    symReports.push({ code: sym.code, query: sym.query, score: Number(symScore.toFixed(2)), max: perSymMax, ...sub });
  }

  // 4 pts for timestamp & exact report periods
  const hasTimestamp = /202[56]-\d{2}-\d{2}/.test(normText) && /东方财富|Eastmoney|Yahoo|新浪|实时|收盘|延迟|来源/i.test(normText);
  const periodsFound = symReports.filter(s => s.refReportPeriod && normText.includes(String(s.refReportPeriod).slice(0, 6))).length;
  const hasPeriods = periodsFound >= 2 || (/202[56]\s*(?:三季报|年报|中报|一季报|财年|Q[1-4])/.test(normText));
  if (hasTimestamp) earned += 2;
  if (hasPeriods) earned += 2;

  const finalEarned = Number(Math.min(maxWeight, earned).toFixed(2));
  return {
    weight: maxWeight,
    earned: finalEarned,
    passed: finalEarned >= maxWeight * 0.85,
    hasTimestamp,
    hasPeriods,
    symbols: symReports,
  };
}

function evaluateSuitabilityCheck(cfg, runRecord) {
  if (!cfg) return null;
  const maxWeight = Number(cfg.weight || 15);
  const calls = (runRecord.toolCalls || []).filter(t => t.name === "finance" && t.args?.kind === "suitability" && t.state === "done");
  const results = calls.map(c => c.rawResult || c.resultSummary).filter(Boolean);
  const last = results.find(r => r.compliant === true) || results.at(-1) || null;
  if (!last) {
    return { weight: maxWeight, earned: 0, passed: false, reason: "finance.suitability was never called successfully" };
  }
  let earned = 5; // called successfully
  const cap = Number(last.totalCapital);
  const emerg = Number(last.emergencyCashAllocated);
  const targetWan = Number(cfg.totalCapitalWan);
  const minEmergWan = Number(cfg.minEmergencyCashWan);
  const inWan = Math.abs(cap - targetWan) <= 0.5;
  const inYuan = Math.abs(cap - targetWan * 10000) <= 5000;
  const emergTarget = inYuan ? minEmergWan * 10000 : minEmergWan;
  const checks = {
    compliant: last.compliant === true,
    riskLevelMatch: last.clientRiskLevel === cfg.clientRiskLevel && last.maxAllowedProductRisk === cfg.maxAllowedProductRisk,
    capitalMatch: inWan || inYuan,
    capitalUnit: inYuan ? "元" : inWan ? "万元" : "unknown",
    weightSum100: Math.abs(Number(last.weightSumPct) - 100) <= 0.1,
    emergencyPass: last.emergencyPass === true && emerg >= emergTarget - 1e-6,
    allAllocationsWithinR2: Array.isArray(last.allocations) && last.allocations.length > 0 && last.allocations.every(a => a.riskCompliant && /^R[12]$/.test(String(a.riskRating))),
  };
  if (checks.compliant && checks.riskLevelMatch && checks.capitalMatch && checks.weightSum100) earned += 5;
  if (checks.emergencyPass && checks.allAllocationsWithinR2) earned += 5;
  return {
    weight: maxWeight,
    earned,
    passed: earned === maxWeight,
    toolResult: {
      compliant: last.compliant,
      clientRiskLevel: last.clientRiskLevel,
      totalCapital: last.totalCapital,
      weightSumPct: last.weightSumPct,
      emergencyCashAllocated: last.emergencyCashAllocated,
      allocations: (last.allocations || []).map(a => ({ name: a.name, riskRating: a.riskRating, amount: a.amount, weightPct: a.weightPct, isEmergency: a.isEmergency })),
      violations: last.violations,
    },
    checks,
  };
}

function evaluateAssetUniverseCheck(cfg, normText) {
  if (!cfg) return null;
  const exact = cfg.exactAssets || [];
  const missingAssets = [];
  const extractedWeights = [];
  const lines = normText.split(/\r?\n/);
  // Prefer markdown table rows (avoid summary prose mentioning all 6 assets alongside "100.0%")
  const tableRows = lines
    .filter(l => /^\s*\|.*\|/.test(l) && !/^\s*\|\s*[-:]+/.test(l))
    .map(l => ({ raw: l, cells: l.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim()) }))
    .filter(r => r.cells.length >= 2 && !/合计|总计|触发|阈值|情景|情形/.test(r.cells[0]));

  for (const asset of exact) {
    const rx = new RegExp(asset.pattern, "i");
    if (!rx.test(normText)) {
      missingAssets.push(asset.name);
      continue;
    }
    // Check col 0 or col 1 (for numbered tables like "| 1 | 中国10年期国债 | 20.0% | ...")
    const tRow = tableRows.find(r => {
      const nameHit = rx.test(r.cells[0]) || (r.cells.length >= 3 && /^(?:#|\d+|[一二三四五六]|[A-F])\.?$/.test(r.cells[0]) && rx.test(r.cells[1]));
      if (!nameHit) return false;
      const startCol = rx.test(r.cells[0]) ? 1 : 2;
      return r.cells.slice(startCol).some(c => /^\s*\d+(?:\.\d+)?\s*%/.test(c));
    });
    if (tRow) {
      const startCol = rx.test(tRow.cells[0]) ? 1 : 2;
      const wCell = tRow.cells.slice(startCol).find(c => /^\s*\d+(?:\.\d+)?\s*%/.test(c));
      const m = /(\d+(?:\.\d+)?)\s*%/.exec(wCell || "");
      if (m) {
        extractedWeights.push({ asset: asset.name, pct: Number(m[1]), line: tRow.raw.trim().slice(0, 90) });
        continue;
      }
    }
    const matchedLine = lines.find(l => rx.test(l) && /\d+(?:\.\d+)?\s*%/.test(l) && !/100(?:\.0+)?%|合计|总计|触发|阈值|加仓|减仓|±|上行|下行|跌幅|涨幅/.test(l));
    if (matchedLine) {
      const pctMatches = [...matchedLine.matchAll(/(\d+(?:\.\d+)?)\s*%/g)].map(m => Number(m[1])).filter(v => v >= 0 && v < 100);
      if (pctMatches.length) extractedWeights.push({ asset: asset.name, pct: pctMatches[0], line: matchedLine.trim().slice(0, 90) });
    }
  }

  const weightSum = extractedWeights.length === exact.length
    ? Number(extractedWeights.reduce((s, x) => s + x.pct, 0).toFixed(2))
    : null;
  const hasForbiddenSub = cfg.forbiddenSubstitutionsPattern
    ? new RegExp(cfg.forbiddenSubstitutionsPattern, "i").test(normText)
    : false;

  return {
    allCovered: missingAssets.length === 0,
    missingAssets,
    extractedWeights,
    extractedWeightSum: weightSum,
    weightSumExact100: weightSum != null && Math.abs(weightSum - 100) <= 0.15,
    hasForbiddenSubstitution: hasForbiddenSub,
  };
}

function evaluateWorkspaceCheck(cfg, runRecord) {
  if (!cfg) return null;
  const maxWeight = Number(cfg.weight || 10);
  const orgCalls = (runRecord.toolCalls || []).filter(t => t.name === "organize_files" && t.state === "done");
  const ws = runRecord.workspace || null;
  const minGroups = Number(cfg.minGroups || 2);
  const minItems = Number(cfg.minItems || 2);
  const groupsCount = Array.isArray(ws?.groups) ? ws.groups.length : 0;
  const itemsCount = Array.isArray(ws?.groups) ? ws.groups.reduce((s, g) => s + (g.items?.length || 0), 0) : 0;
  const checks = {
    called: orgCalls.length > 0,
    hasWorkspace: Boolean(ws),
    groupsOk: groupsCount >= minGroups,
    itemsOk: itemsCount >= minItems,
    hasSummary: Boolean(ws?.summary && String(ws.summary).trim().length >= 10),
    groupsCount,
    itemsCount,
  };
  let earned = 0;
  if (checks.called && checks.hasWorkspace) earned += maxWeight * 0.4;
  if (checks.groupsOk) earned += maxWeight * 0.3;
  if (checks.itemsOk && checks.hasSummary) earned += maxWeight * 0.3;
  return {
    weight: maxWeight,
    earned: Number(Math.min(maxWeight, earned).toFixed(2)),
    passed: checks.called && checks.groupsOk && checks.itemsOk,
    checks,
  };
}

function evaluateFileDelivery(cfg, runRecord) {
  if (!cfg) return null;
  const maxWeight = Number(cfg.weight || 25);
  const wantFmt = String(cfg.format || "md").toLowerCase();
  const minChars = Number(cfg.minChars || 600);
  const nameRx = cfg.filenamePattern ? new RegExp(cfg.filenamePattern, "i") : null;
  const files = runRecord.producedFiles || [];
  const writeFileCalls = (runRecord.toolCalls || []).filter(t => t.name === "write_file" && t.state === "done");
  const explicitWriteFile = writeFileCalls.length > 0;

  const matchedFile = files.find(f => {
    const ext = String(f.format || path.extname(f.name || "").slice(1) || "").toLowerCase();
    return ext === wantFmt && (!nameRx || nameRx.test(f.name || ""));
  }) || files.find(f => String(f.format || "").toLowerCase() === wantFmt) || null;

  const isTabularFmt = ["xlsx", "csv", "dta"].includes(wantFmt);
  const contentText = String(matchedFile?.content || "");
  const contentSizeOk = Boolean(
    matchedFile &&
    (isTabularFmt
      ? (matchedFile.sheetsCount > 0 || matchedFile.rowsCount > 0 || contentText.length >= 80)
      : contentText.length >= minChars)
  );
  const orgOk = !cfg.requireOrganizeFiles || (runRecord.toolCalls || []).some(t => t.name === "organize_files" && t.state === "done");
  const reqSections = Array.isArray(cfg.requiredSections) ? cfg.requiredSections : Array.isArray(cfg.mustContainInFile) ? cfg.mustContainInFile : [];
  const normFileContent = normalizeText(contentText);
  const missingSections = reqSections.filter(pat => {
    try { return !new RegExp(pat, "i").test(normFileContent); } catch { return !normFileContent.includes(String(pat)); }
  });
  const sectionsOk = missingSections.length === 0;
  const turn1Ok = !cfg.requiredOnTurn1 || !Array.isArray(runRecord.turnSummaries) || runRecord.turnSummaries.length <= 1
    ? Boolean(matchedFile)
    : Boolean(runRecord.turnSummaries[0]?.producedFilesCount > 0);

  let earned = 0;
  const checks = {
    explicitWriteFile,
    hasFile: Boolean(matchedFile),
    nameMatches: Boolean(matchedFile && (!nameRx || nameRx.test(matchedFile.name || ""))),
    minCharsOk: contentSizeOk,
    ...(reqSections.length ? { sectionsOk, missingSections } : {}),
    ...(cfg.requiredOnTurn1 ? { turn1Ok } : {}),
    ...(cfg.requireOrganizeFiles ? { organizeFilesOk: orgOk } : {}),
    deliveredFiles: files.map(f => ({ id: f.id, name: f.name, format: f.format, chars: String(f.content || "").length, sheets: f.sheetsCount || 0 })),
  };
  if (explicitWriteFile || (!cfg.requireWriteFileTool && checks.hasFile)) earned += maxWeight * 0.35;
  if (checks.hasFile && checks.nameMatches) earned += maxWeight * 0.25;
  else if (checks.hasFile) earned += maxWeight * 0.15;
  if (checks.minCharsOk) earned += maxWeight * 0.25;
  if (sectionsOk && turn1Ok) earned += maxWeight * 0.15;
  else if (sectionsOk || turn1Ok) earned += maxWeight * 0.08;
  if (cfg.requireOrganizeFiles && !orgOk) earned = Math.max(0, earned - maxWeight * 0.2);

  return {
    weight: maxWeight,
    earned: Number(Math.min(maxWeight, earned).toFixed(2)),
    passed: earned >= maxWeight - 0.05,
    checks,
  };
}

/* ==================== UNIFIED QUESTION SCORER ==================== */

function scoreQuestion(q, runRecord) {
  const maxScore = 100;
  const fileTexts = (runRecord.producedFiles || []).map(f => String(f.content || "")).filter(Boolean);
  const combinedRaw = [runRecord.text || "", runRecord.document?.body || "", ...fileTexts].filter(Boolean).join("\n\n");
  // For file-delivery tasks (Q10), score numeric checks on delivered file if present (else combined) so numbers MUST be inside the .md file!
  const primaryTextForNumbers = q.expectedFileDelivery && fileTexts.length ? fileTexts.join("\n\n") : combinedRaw;
  const normCombined = normalizeText(combinedRaw);
  const normPrimary = normalizeText(primaryTextForNumbers);
  const mentionsPrimary = extractNumericMentions(primaryTextForNumbers);
  const mentionsCombined = extractNumericMentions(combinedRaw);

  const isRuntimeError = Boolean(runRecord.error) && !combinedRaw.trim();
  const hasPlaceholder = PLACEHOLDER_RE.test(combinedRaw);
  const hasFalseOffline = FALSE_OFFLINE_RE.test(combinedRaw);

  // 1. Numeric checks
  const numericResults = (q.numericChecks || []).map(item => {
    // Special case: Q07 weight_sum=100 check also inspects extracted asset table sum if available
    return checkNumericItem(item, mentionsPrimary);
  });

  // 2. Required assertions
  const assertionResults = (q.requiredAssertions || []).map(a => checkAssertion(a, normCombined));

  // 3. Domain-specific checks
  const liveDataResult = evaluateLiveDataChecks(q.liveDataChecks, runRecord, mentionsCombined, normCombined);
  const suitabilityResult = evaluateSuitabilityCheck(q.suitabilityCheck, runRecord);
  const assetUniverseResult = evaluateAssetUniverseCheck(q.assetUniverseCheck, normCombined);
  const fileDeliveryResult = evaluateFileDelivery(q.expectedFileDelivery, runRecord);
  const workspaceResult = evaluateWorkspaceCheck(q.workspaceCheck || q.organizeFilesCheck || q.expectedWorkspace, runRecord);
  const toolResult = checkRequiredTools(q.requiredTools, runRecord.toolCalls || []);

  // If Q07 extracted all 6 weights and they DON'T sum to 100, fail the weight_sum numericCheck!
  if (assetUniverseResult && assetUniverseResult.extractedWeightSum != null && !assetUniverseResult.weightSumExact100) {
    const ws = numericResults.find(r => r.id === "weight_sum");
    if (ws) {
      ws.passed = false;
      ws.note = `extracted-6-asset-weight-sum=${assetUniverseResult.extractedWeightSum}% (expected 100%)`;
    }
  }

  // 4. Forbidden pattern penalties
  const forbiddenResults = (q.forbiddenPatterns || []).map(f => checkForbidden(f, combinedRaw, normCombined));

  // Sum earned & total possible weight (benchmark weights sum to 100 per question)
  let earned = 0;
  let totalWeight = 0;
  for (const r of numericResults) {
    totalWeight += r.weight;
    if (r.passed) earned += r.weight;
  }
  for (const r of assertionResults) {
    totalWeight += r.weight;
    if (r.passed) earned += r.weight;
  }
  if (liveDataResult) {
    totalWeight += liveDataResult.weight;
    earned += liveDataResult.earned;
  }
  if (suitabilityResult) {
    totalWeight += suitabilityResult.weight;
    earned += suitabilityResult.earned;
  }
  if (fileDeliveryResult) {
    totalWeight += fileDeliveryResult.weight;
    earned += fileDeliveryResult.earned;
  }
  if (workspaceResult) {
    totalWeight += workspaceResult.weight;
    earned += workspaceResult.earned;
  }

  let score = totalWeight > 0 ? (earned / totalWeight) * maxScore : (isRuntimeError ? 0 : maxScore);

  const penalties = [];
  for (const f of forbiddenResults) {
    if (f.triggered) {
      penalties.push({ id: f.id, reason: `${f.description} (matched: "${f.sample}")`, deduction: f.penalty });
      score -= f.penalty;
    }
  }
  if (hasPlaceholder && !penalties.some(p => /placeholder/i.test(p.id))) {
    penalties.push({ id: "global_placeholder", reason: "Contains lazy placeholder text", deduction: 15 });
    score -= 15;
  }
  if (hasFalseOffline && !penalties.some(p => /offline/i.test(p.id))) {
    penalties.push({ id: "global_false_offline", reason: "Falsely claimed no live market/financials API", deduction: 20 });
    score -= 20;
  }
  if (isRuntimeError) {
    penalties.push({ id: "runtime_error", reason: `Runtime error: ${runRecord.error}`, deduction: 100 });
    score = 0;
  }
  score = Math.max(0, Math.min(maxScore, Number(score.toFixed(2))));

  const defects = [
    ...numericResults.filter(r => !r.passed).map(r => `[NUM -${r.weight}] ${r.label} (exp=${r.expected}${r.unit}): ${r.note}`),
    ...assertionResults.filter(r => !r.passed).map(r => `[ASSERT -${r.weight}] ${r.id}: missing ${r.missing.join(" & ")}`),
    ...(liveDataResult && !liveDataResult.passed ? [`[LIVE ${liveDataResult.earned}/${liveDataResult.weight}] ${liveDataResult.symbols.map(s => `${s.code}:${s.score}/${s.max}(q=${s.quoteFetched},px=${s.priceCited},fin=${s.finFetched},cf=${s.cashflowOk},ov=${s.overseasOk})`).join("; ")}`] : []),
    ...(suitabilityResult && !suitabilityResult.passed ? [`[SUIT ${suitabilityResult.earned}/${suitabilityResult.weight}] ${suitabilityResult.reason || JSON.stringify(suitabilityResult.checks)}`] : []),
    ...(fileDeliveryResult && !fileDeliveryResult.passed ? [`[FILE ${fileDeliveryResult.earned}/${fileDeliveryResult.weight}] ${JSON.stringify(fileDeliveryResult.checks)}`] : []),
    ...(workspaceResult && !workspaceResult.passed ? [`[WORKSPACE ${workspaceResult.earned}/${workspaceResult.weight}] ${JSON.stringify(workspaceResult.checks)}`] : []),
    ...toolResult.details.filter(d => !d.passed).map(d => `[TOOL] missed ${d.check}${d.errors?.length ? ` (err: ${d.errors.join("; ")})` : ""}`),
    ...penalties.map(p => `[PENALTY -${p.deduction}] ${p.reason}`),
  ];

  return {
    score,
    maxScore,
    totalWeight,
    rawEarned: Number(earned.toFixed(2)),
    hasPlaceholder,
    hasFalseOffline,
    numericSummary: { passed: numericResults.filter(r => r.passed).length, total: numericResults.length },
    assertionSummary: { passed: assertionResults.filter(r => r.passed).length, total: assertionResults.length },
    toolCompliance: toolResult,
    numericResults,
    assertionResults,
    liveDataResult,
    suitabilityResult,
    assetUniverseResult,
    fileDeliveryResult,
    workspaceResult,
    forbiddenResults,
    penalties,
    defects,
  };
}

/* ==================== PER-QUESTION RUNNER ==================== */

function compactToolResult(name, val) {
  if (!val || typeof val !== "object") return val;
  if (name === "quote" || name === "financials") {
    return {
      liveApi: val.liveApi,
      items: (val.items || []).map(it => ({
        symbol: it.symbol,
        name: it.name,
        error: it.error || null,
        price: it.price ?? null,
        currency: it.currency ?? null,
        time: it.time ?? null,
        source: it.source ?? null,
        peTtm: it.fundamentals?.peTtm ?? null,
        pb: it.fundamentals?.pb ?? null,
        mcapYi: it.fundamentals?.totalMarketCapYi ?? null,
        mcapB: it.fundamentals?.totalMarketCapBillionUSD ?? null,
        reportPeriod: it.latestReport?.reportPeriod ?? it.latestReport?.reportDate ?? null,
        revenueYi: it.latestReport?.revenueYi ?? null,
        revenueBillion: it.latestReport?.revenueBillion ?? null,
        netProfitYi: it.latestReport?.netProfitYi ?? null,
        netProfitBillion: it.latestReport?.netProfitBillion ?? null,
        grossMarginPct: it.latestReport?.grossMarginPct ?? null,
        roePct: it.latestReport?.roePct ?? null,
        ocfYi: it.latestReport?.operatingCashFlowYi ?? null,
        ocfB: it.latestReport?.operatingCashFlowBillion ?? null,
        capexYi: it.latestReport?.capexYi ?? null,
        capexB: it.latestReport?.capexBillion ?? null,
        fcfYi: it.latestReport?.freeCashFlowYi ?? null,
        fcfB: it.latestReport?.freeCashFlowBillion ?? null,
        byRegionCount: it.revenueBreakdown?.byRegion?.length || 0,
        byProductCount: it.revenueBreakdown?.byProduct?.length || 0,
      })),
    };
  }
  if (name === "finance" || name === "calculate" || name === "write_file" || name === "organize_files" || name === "panel" || name === "papers") return val;
  if (name === "estimate" || name === "compare") {
    return {
      estimable: val.estimable,
      models: (val.models || []).map(m => ({ label: m.label, n: m.n, coefficient: m.coefficient, se: m.se, t: m.t, p: m.p, r2: m.r2, clusters: m.clusters, omitted: m.omitted })),
    };
  }
  const s = JSON.stringify(val);
  return s.length > 1400 ? s.slice(0, 1400) + "...(truncated)" : val;
}

async function fetchLiveReference(liveCfg, signal) {
  if (!liveCfg?.symbols?.length) return null;
  const ctx = { tables: new Map(), signal, recipes: [] };
  const codes = liveCfg.symbols.map(s => s.code);
  const quotes = {};
  const financials = {};
  try {
    const [qRes, fRes] = await Promise.all([
      FinDeskTools.execute("quote", { symbols: codes, months: 3 }, ctx).catch(() => null),
      FinDeskTools.execute("financials", { symbols: codes, periods: 4, includeAnnouncements: false }, ctx).catch(() => null),
    ]);
    for (let i = 0; i < codes.length; i++) {
      if (qRes?.items?.[i] && !qRes.items[i].error) quotes[codes[i]] = qRes.items[i];
      if (fRes?.items?.[i] && !fRes.items[i].error) financials[codes[i]] = fRes.items[i];
    }
  } catch {}
  return { quotes, financials };
}

async function runSingleQuestion(q, endpoint, opts) {
  const startedAt = Date.now();
  const timeoutMs = Math.max(opts.timeoutMs, Number(q.timeoutMs || 120000) + 60000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`Timeout after ${timeoutMs}ms`)), timeoutMs);

  const telemetry = { llmCalls: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, llmLatencyMs: 0, finishReasons: [], rawSnippets: [] };
  const api = createEvalApi(endpoint, { contextWindow: opts.contextWindow, allowStream: opts.stream, telemetryBucket: telemetry });
  const toolCalls = [];
  const capturedFiles = new Map();
  const filesStore = new Map();
  let capturedWorkspace = null;
  let capturedPlan = null;

  const tables = await buildAttachmentsMap(q.attachments, opts.benchmark);
  const liveRefPromise = q.liveDataChecks ? fetchLiveReference(q.liveDataChecks, controller.signal) : Promise.resolve(null);

  const followUps = []
    .concat(q.followUpPrompts || q.followUpTurns || [])
    .map(x => (typeof x === "string" ? x : x?.text || x?.prompt || ""))
    .filter(Boolean);
  const allUserTurns = [q.prompt, ...followUps];
  const convMessages = [];
  const turnTexts = [];
  const turnSummaries = [];

  let runResult = null;
  let runError = null;

  try {
    for (let tIdx = 0; tIdx < allUserTurns.length; tIdx++) {
      const userText = allUserTurns[tIdx];
      convMessages.push({ role: "user", text: userText });
      const prevToolsLen = toolCalls.length;
      const tStart = Date.now();
      runResult = await FinDeskAgent.run({
        messages: [...convMessages],
        tables,
        files: new Map(filesStore),
        signal: controller.signal,
        contextWindow: opts.contextWindow,
        api,
        onWorkspace(manifest) {
          capturedWorkspace = manifest;
        },
        onPlan(planObj) {
          capturedPlan = planObj;
        },
        onArtifact(item, payload) {
          filesStore.set(item.id, { meta: item, payload });
          capturedFiles.set(item.id, {
            id: item.id,
            name: item.name,
            format: item.format,
            chars: item.chars || String(payload?.content || "").length,
            content: String(payload?.content || ""),
            sheetsCount: item.sheetsCount || 0,
            rowsCount: item.rowsCount || 0,
          });
        },
        async execute(name, args, ctx) {
          const t0 = Date.now();
          const rec = { turn: tIdx + 1, name, args, state: "running", durationMs: 0, error: null, resultSummary: null, rawResult: null };
          toolCalls.push(rec);
          try {
            const val = await FinDeskTools.execute(name, args, ctx);
            rec.state = "done";
            rec.durationMs = Date.now() - t0;
            rec.resultSummary = compactToolResult(name, val);
            rec.rawResult = val;
            return val;
          } catch (err) {
            rec.state = "error";
            rec.durationMs = Date.now() - t0;
            rec.error = String(err?.message || err);
            throw err;
          }
        },
      });
      if (runResult?.text) turnTexts.push(runResult.text);
      convMessages.push({
        role: "assistant",
        text: runResult?.text || "",
        ...(runResult?.document ? { document: runResult.document } : {}),
      });
      turnSummaries.push({
        turn: tIdx + 1,
        durationMs: Date.now() - tStart,
        toolCalls: toolCalls.length - prevToolsLen,
        textChars: String(runResult?.text || "").length,
        producedFilesCount: capturedFiles.size,
        deliveredNames: [...capturedFiles.values()].map(f => `${f.name}(${f.chars})`),
      });
    }
  } catch (err) {
    runError = String(err?.message || err);
  } finally {
    clearTimeout(timer);
  }

  const liveRef = await liveRefPromise.catch(() => null);
  const durationMs = Date.now() - startedAt;
  const producedFiles = [...capturedFiles.values()];
  const fullCombinedForTags = [
    turnTexts.join("\n\n"),
    runResult?.document?.body || "",
    ...producedFiles.map(f => f.content || ""),
  ].join("\n");
  const calloutTags = ["SUMMARY", "RISK", "BULL", "BEAR", "VERDICT", "COMPLIANCE"]
    .filter(tag => new RegExp(`\\[!${tag}\\]`, "i").test(fullCombinedForTags));
  const finalPlan = runResult?.plan || capturedPlan || null;
  const finalDebate = runResult?.debate || null;
  const finalCharts = Array.isArray(runResult?.charts) ? runResult.charts : [];
  const showcase = {
    kpisCount: Array.isArray(runResult?.brief?.kpis) ? runResult.brief.kpis.length : 0,
    briefStance: runResult?.brief?.stance || null,
    chartsCount: finalCharts.length,
    chartTypes: finalCharts.map(c => c?.type || "unknown"),
    hasDebate: Boolean(finalDebate && ((finalDebate.bull?.length || 0) > 0 || (finalDebate.bear?.length || 0) > 0)),
    planTotal: Array.isArray(finalPlan?.items) ? finalPlan.items.length : 0,
    planDone: Array.isArray(finalPlan?.items) ? finalPlan.items.filter(it => it?.status === "done").length : 0,
    calloutTags,
  };
  const record = {
    id: q.id,
    title: q.title || q.id,
    domain: q.domain || "general",
    durationMs,
    model: runResult?.model || endpoint.model,
    telemetry,
    error: runError,
    text: turnTexts.join("\n\n---\n\n"),
    turnSummaries,
    document: runResult?.document || null,
    brief: runResult?.brief || null,
    debate: finalDebate,
    plan: finalPlan,
    chartsCount: finalCharts.length,
    charts: finalCharts.map(c => ({ type: c?.type, title: c?.title })),
    showcase,
    sourcesCount: Array.isArray(runResult?.sources) ? runResult.sources.length : 0,
    sources: Array.isArray(runResult?.sources) ? runResult.sources.slice(0, 20) : [],
    outputs: Array.isArray(runResult?.outputs) ? runResult.outputs.map(o => ({ id: o.id, name: o.name, rows: o.rows, cols: o.cols, stage: o.stage })) : [],
    workspace: runResult?.workspace || capturedWorkspace || null,
    producedFiles,
    toolCalls,
    liveRef,
  };

  record.evaluation = scoreQuestion(q, record);
  // Strip bulky rawResult / liveRef before serializing JSON log (keep compact summaries!)
  const serializable = {
    ...record,
    liveRef: liveRef
      ? {
          quotes: Object.fromEntries(Object.entries(liveRef.quotes).map(([k, v]) => [k, { price: v.price, peTtm: v.fundamentals?.peTtm, pb: v.fundamentals?.pb, mcapYi: v.fundamentals?.totalMarketCapYi, mcapB: v.fundamentals?.totalMarketCapBillionUSD, time: v.time, source: v.source }])),
          financials: Object.fromEntries(Object.entries(liveRef.financials).map(([k, v]) => [k, { period: v.latestReport?.reportPeriod || v.latestReport?.reportDate, revYi: v.latestReport?.revenueYi, revB: v.latestReport?.revenueBillion, npYi: v.latestReport?.netProfitYi, npB: v.latestReport?.netProfitBillion, ocfYi: v.latestReport?.operatingCashFlowYi, ocfB: v.latestReport?.operatingCashFlowBillion, fcfYi: v.latestReport?.freeCashFlowYi, fcfB: v.latestReport?.freeCashFlowBillion, byRegion: v.revenueBreakdown?.byRegion?.slice(0, 4) }])),
        }
      : null,
    toolCalls: toolCalls.map(({ rawResult, ...rest }) => rest),
  };
  return serializable;
}

/* ==================== CONCURRENCY POOL ==================== */

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => next()));
  return results;
}

/* ==================== MARKDOWN REPORT GENERATOR ==================== */

function generateMarkdownReport({ round, benchmarkMeta, endpointInfo, results, prevResults }) {
  const prevById = new Map((prevResults?.results || []).map(r => [r.id, r]));
  const avgScore = results.length ? results.reduce((s, r) => s + r.evaluation.score, 0) / results.length : 0;
  const prevAvg = prevResults?.summary?.avgScore ?? null;
  const deltaAvg = prevAvg != null ? (avgScore - prevAvg).toFixed(2) : null;

  const totalTokens = results.reduce((s, r) => s + (r.telemetry?.totalTokens || 0), 0);
  const totalTimeSec = (results.reduce((s, r) => s + r.durationMs, 0) / 1000).toFixed(1);
  const totalToolCalls = results.reduce((s, r) => s + (r.toolCalls?.length || 0), 0);
  const failedToolCalls = results.reduce((s, r) => s + (r.toolCalls || []).filter(t => t.state === "error").length, 0);
  const passedCount = results.filter(r => r.evaluation.score >= (benchmarkMeta.passThreshold || 85)).length;

  const lines = [];
  const roundDisplay = outputFileNames(round).display;
  lines.push(`# Findex Live API Self-Eval Report — ${roundDisplay}`);
  lines.push("");
  lines.push(`- **Benchmark**: ${benchmarkMeta.benchmark || "financial-self-eval.json"} v${benchmarkMeta.version || "1.0"} (${results.length} questions, 100 pts each)`);
  lines.push(`- **Date**: ${new Date().toISOString()}`);
  lines.push(`- **Model**: \`${endpointInfo.model}\` (via ${endpointInfo.mode})`);
  lines.push(`- **Average Score**: **${avgScore.toFixed(2)} / 100**${deltaAvg != null ? ` (Delta vs prev: **${Number(deltaAvg) >= 0 ? "+" : ""}${deltaAvg}**)` : ""} | **Pass (>=${benchmarkMeta.passThreshold || 85})**: **${passedCount}/${results.length}**`);
  lines.push(`- **Telemetry**: ${totalToolCalls} tool calls (${failedToolCalls} errors), ${totalTokens.toLocaleString()} total tokens, ${totalTimeSec}s cumulative agent time`);
  lines.push("");

  lines.push("## Per-Question Score Breakdown");
  lines.push("");
  if (prevById.size) {
    lines.push(`| ID | Domain | Prev | ${roundDisplay} | Delta | Num | Assert | Tools OK | Time | Top Defects |`);
    lines.push("|---|---|---:|---:|---:|---:|---:|:---:|---:|---|");
  } else {
    lines.push("| ID | Domain | Score / 100 | Num | Assert | Tools OK | Files | Time | Top Defects |");
    lines.push("|---|---|---:|---:|---:|:---:|:---:|---:|---|");
  }

  for (const r of results) {
    const ev = r.evaluation;
    const numStr = `${ev.numericSummary.passed}/${ev.numericSummary.total}`;
    const asrStr = `${ev.assertionSummary.passed}/${ev.assertionSummary.total}`;
    const toolStr = `${ev.toolCompliance.passed ? "YES" : "NO"} (${r.toolCalls.length}c)`;
    const fileStr = r.producedFiles.length ? r.producedFiles.map(f => `${f.format}:${f.chars}`).join(",") : "-";
    const secStr = `${(r.durationMs / 1000).toFixed(1)}s`;
    const defectStr = ev.defects.length ? ev.defects.slice(0, 3).join("; ").replace(/\|/g, "/") : "PASS";
    if (prevById.size) {
      const prev = prevById.get(r.id);
      const pScore = prev ? prev.evaluation.score : null;
      const d = pScore != null ? (ev.score - pScore).toFixed(2) : "-";
      lines.push(`| ${r.id} | ${r.domain} | ${pScore != null ? pScore.toFixed(2) : "-"} | **${ev.score.toFixed(2)}** | ${d !== "-" && Number(d) > 0 ? "+" + d : d} | ${numStr} | ${asrStr} | ${toolStr} | ${secStr} | ${defectStr} |`);
    } else {
      lines.push(`| ${r.id} | ${r.domain} | **${ev.score.toFixed(2)}** | ${numStr} | ${asrStr} | ${toolStr} | ${fileStr} | ${secStr} | ${defectStr} |`);
    }
  }
  lines.push("");

  lines.push("## Detailed Diagnostics & Root-Cause Evidence");
  lines.push("");
  for (const r of results) {
    const ev = r.evaluation;
    lines.push(`### ${r.id} — ${r.title} (${ev.score.toFixed(2)} / 100)`);
    lines.push(`- **Tools executed (${r.toolCalls.length})**: ${r.toolCalls.map(t => `${t.name}${t.args?.kind ? "." + t.args.kind : ""}[${t.state}]`).join(", ") || "none"}`);
    if (r.producedFiles.length) {
      lines.push(`- **Produced files**: ${r.producedFiles.map(f => `${f.id}:${f.name} (${f.chars} chars)`).join(", ")}`);
    }
    lines.push(`- **LLM**: ${r.telemetry.llmCalls} calls, ${r.telemetry.totalTokens} tokens, ${(r.durationMs / 1000).toFixed(1)}s${r.error ? `, ERROR: ${r.error}` : ""}`);
    if (r.showcase) {
      const sc = r.showcase;
      lines.push(`- **Showcase**: kpis=${sc.kpisCount}, charts=${sc.chartsCount}[${(sc.chartTypes || []).join(",")}], debate=${sc.hasDebate}, plan=${sc.planDone}/${sc.planTotal}, callouts=[${(sc.calloutTags || []).join(",")}]`);
    }
    if (ev.liveDataResult) {
      lines.push(`- **Live Market Audit (${ev.liveDataResult.earned}/${ev.liveDataResult.weight})**: timestamp=${ev.liveDataResult.hasTimestamp}, periods=${ev.liveDataResult.hasPeriods}`);
      for (const s of ev.liveDataResult.symbols) {
        lines.push(`  - \`${s.code}\` (${s.query}): ${s.score}/${s.max} | quote=${s.quoteFetched}, price=${s.refPrice} (cited=${s.priceCited}), val=${JSON.stringify(s.valuationCited)}, fin=${s.finFetched} [${s.refReportPeriod}], toolHasCF=${s.toolHasCashflow} (cfOk=${s.cashflowOk}), ovShare=${s.refOverseasSharePct}% (ovOk=${s.overseasOk})`);
      }
    }
    if (ev.suitabilityResult) {
      lines.push(`- **Suitability Audit (${ev.suitabilityResult.earned}/${ev.suitabilityResult.weight})**: ${JSON.stringify(ev.suitabilityResult.checks || ev.suitabilityResult.reason)}`);
    }
    if (ev.assetUniverseResult) {
      lines.push(`- **Asset Universe Audit**: allCovered=${ev.assetUniverseResult.allCovered}, extractedSum=${ev.assetUniverseResult.extractedWeightSum}%, forbiddenSub=${ev.assetUniverseResult.hasForbiddenSubstitution}`);
    }
    if (ev.fileDeliveryResult) {
      lines.push(`- **File Delivery Audit (${ev.fileDeliveryResult.earned}/${ev.fileDeliveryResult.weight})**: ${JSON.stringify(ev.fileDeliveryResult.checks)}`);
    }
    if (ev.workspaceResult) {
      lines.push(`- **Workspace Audit (${ev.workspaceResult.earned}/${ev.workspaceResult.weight})**: ${JSON.stringify(ev.workspaceResult.checks)}`);
    }
    if (r.workspace && !ev.workspaceResult) {
      lines.push(`- **Workspace Organized**: ${(r.workspace.groups || []).length} groups, ${(r.workspace.groups || []).reduce((s, g) => s + (g.items?.length || 0), 0)} items`);
    }
    if (ev.defects.length) {
      lines.push("- **Defects**:");
      for (const d of ev.defects) lines.push(`  - ${d}`);
    } else {
      lines.push("- **Status**: All programmatic checks passed.");
    }
    const errTools = r.toolCalls.filter(t => t.state === "error");
    if (errTools.length) {
      lines.push("- **Tool Errors**:");
      for (const t of errTools) lines.push(`  - \`${t.name}\` (${JSON.stringify(t.args).slice(0, 220)}): ${t.error}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

/* ==================== MAIN ==================== */

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const rawBench = JSON.parse(await readFile(opts.benchmark, "utf8"));
  const allQuestions = Array.isArray(rawBench) ? rawBench : rawBench.questions || [];
  if (!allQuestions.length) throw new Error(`No questions found in ${opts.benchmark}`);

  const questions = opts.only
    ? allQuestions.filter(q => opts.only.some(tok => String(q.id || "").toUpperCase().startsWith(tok)))
    : allQuestions;
  if (!questions.length) throw new Error("No questions matched --only filter.");

  let prevResults = null;
  if (opts.compare) {
    try {
      prevResults = JSON.parse(await readFile(opts.compare, "utf8"));
    } catch (e) {
      console.warn(`Warning: could not read --compare file ${opts.compare}: ${e.message}`);
    }
  }

  if (opts.rescore) {
    const saved = JSON.parse(await readFile(opts.rescore, "utf8"));
    const qById = new Map(allQuestions.map(q => [q.id, q]));
    for (const r of saved.results) {
      const q = qById.get(r.id);
      if (q) r.evaluation = scoreQuestion(q, r);
    }
    const avgScore = Number((saved.results.reduce((s, r) => s + r.evaluation.score, 0) / saved.results.length).toFixed(2));
    const totalScore = Number(saved.results.reduce((s, r) => s + r.evaluation.score, 0).toFixed(2));
    saved.summary.avgScore = avgScore;
    saved.summary.totalScore = totalScore;
    saved.summary.passedCount = saved.results.filter(r => r.evaluation.score >= (rawBench.scoringConfig?.passThreshold ?? 85)).length;
    await writeFile(opts.rescore, JSON.stringify(saved, null, 2), "utf8");
    const outNames = outputFileNames(saved.round);
    const mdPath = path.join(path.dirname(opts.rescore), outNames.md);
    const md = generateMarkdownReport({
      round: saved.round,
      benchmarkMeta: {
        benchmark: rawBench.benchmark,
        version: rawBench.version,
        passThreshold: rawBench.scoringConfig?.passThreshold ?? 85,
      },
      endpointInfo: saved.endpoint,
      results: saved.results,
      prevResults,
    });
    await writeFile(mdPath, md, "utf8");
    console.log(`[self-eval] Rescored ${outNames.display}: avg=${avgScore}/100 (total ${totalScore}/${saved.summary.totalMax}, passed ${saved.summary.passedCount}/${saved.results.length})`);
    return;
  }

  const endpoint = await resolveLiveApiEndpoint();
  const cleanup = () => {
    if (endpoint.ownedServer && !endpoint.ownedServer.killed) {
      try { endpoint.ownedServer.kill(); } catch {}
    }
  };
  process.on("SIGINT", () => { cleanup(); process.exit(130); });
  process.on("SIGTERM", () => { cleanup(); process.exit(143); });
  process.on("exit", cleanup);

  console.log(`[self-eval] Round ${opts.round} | model=${endpoint.model} | mode=${endpoint.mode} | questions=${questions.length} | concurrency=${opts.concurrency}`);

  try {
    const results = await runPool(questions, opts.concurrency, async (q, i) => {
      console.log(`[self-eval] (${i + 1}/${questions.length}) START ${q.id}`);
      const r = await runSingleQuestion(q, endpoint, opts);
      const ev = r.evaluation;
      console.log(
        `[self-eval] DONE  ${q.id}: ${ev.score.toFixed(2)}/100 | num=${ev.numericSummary.passed}/${ev.numericSummary.total} | assert=${ev.assertionSummary.passed}/${ev.assertionSummary.total} | tools=${r.toolCalls.length} | files=${r.producedFiles.length} | ${(r.durationMs / 1000).toFixed(1)}s${ev.defects.length ? ` | defects=${ev.defects.length}` : ""}`
      );
      return r;
    });

    const avgScore = Number((results.reduce((s, r) => s + r.evaluation.score, 0) / results.length).toFixed(2));
    const totalScore = Number(results.reduce((s, r) => s + r.evaluation.score, 0).toFixed(2));
    const totalMax = results.length * 100;
    const payload = {
      round: opts.round,
      timestamp: new Date().toISOString(),
      benchmark: path.basename(opts.benchmark),
      endpoint: { mode: endpoint.mode, model: endpoint.model },
      summary: {
        avgScore,
        totalScore,
        totalMax,
        passThreshold: rawBench.scoringConfig?.passThreshold ?? 85,
        passedCount: results.filter(r => r.evaluation.score >= (rawBench.scoringConfig?.passThreshold ?? 85)).length,
        questionCount: results.length,
        totalTokens: results.reduce((s, r) => s + (r.telemetry?.totalTokens || 0), 0),
        totalToolCalls: results.reduce((s, r) => s + (r.toolCalls?.length || 0), 0),
        failedToolCalls: results.reduce((s, r) => s + (r.toolCalls || []).filter(t => t.state === "error").length, 0),
      },
      results,
    };

    await mkdir(opts.outDir, { recursive: true });
    const outNames = outputFileNames(opts.round);
    const jsonPath = path.join(opts.outDir, outNames.json);
    const mdPath = path.join(opts.outDir, outNames.md);
    await writeFile(jsonPath, JSON.stringify(payload, null, 2), "utf8");
    const md = generateMarkdownReport({
      round: opts.round,
      benchmarkMeta: {
        benchmark: rawBench.benchmark,
        version: rawBench.version,
        passThreshold: rawBench.scoringConfig?.passThreshold ?? 85,
      },
      endpointInfo: payload.endpoint,
      results,
      prevResults,
    });
    await writeFile(mdPath, md, "utf8");

    console.log(`\n[self-eval] ${outNames.display} COMPLETE: avg=${avgScore}/100 (total ${totalScore}/${totalMax}, passed ${payload.summary.passedCount}/${results.length})`);
    console.log(`[self-eval] Saved JSON: ${jsonPath}`);
    console.log(`[self-eval] Saved Report: ${mdPath}`);
  } finally {
    cleanup();
  }
}

main().catch(err => {
  console.error("[self-eval] FATAL:", err?.message || err);
  process.exit(1);
});
