/* Findex Financial Q&A: Interactive Parameter Sandboxes + Hybrid Streaming LLM Chart Renderer */
(() => {
  "use strict";
  const U = FinUI;
  const API = FinAPI;
  const { icon, esc, read, write, toolIcon, num } = U;

  let currentId = read("currentChat", null);
  let pending = new Set();
  let streamState = null; // { sid, text, reasoning }
  let activeCat = "全部";
  let sessionCache = null;

  const sessions = () => sessionCache ?? read("sessions", []);
  const cryptoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function loadChat() {
    return sessions().find((c) => c.id === currentId) || { id: currentId || cryptoId(), messages: [] };
  }

  function save(s) {
    const all = sessions().filter((v) => v.id !== s.id);
    all.unshift(s);
    sessionCache = all.slice(0, 40);
    const ok = write("sessions", sessionCache);
    if (currentId === s.id) write("currentChat", s.id);
    return ok;
  }

  function fresh() {
    currentId = cryptoId();
    write("currentChat", currentId);
  }
  function open(id) {
    currentId = id;
    write("currentChat", id);
  }

  function renderViz(viz) {
    if (!viz) return "";
    let body = "";
    if (viz.kind === "waterfall") {
      body = U.plotWaterfall(viz.items, { unit: viz.unit || "%" });
    } else if (viz.kind === "frontier") {
      body = U.plotFrontier(viz.points, viz.currentIdx);
    } else if (viz.kind === "heatmap") {
      body = U.renderHeatmap(viz.grid, {
        valueKey: viz.valueKey || "val",
        format: (v) => (Number.isFinite(v) ? num(v, 0) : "—"),
        activeX: viz.activeX,
        activeY: viz.activeY,
      });
    } else if (viz.kind === "histogram") {
      body = U.plotHistogram(viz.values, viz.refVal, {
        refLabel: viz.refLabel,
        tailShade: Boolean(viz.tailShade),
      });
    } else if (viz.kind === "dupont") {
      const n = viz.nodes;
      body = `<div class="dupont-tree">
        <div class="dupont-root"><small>净资产收益率 ROE</small><strong>${num(n.roe, 2)}%</strong></div>
        <div class="dupont-branches">
          <div class="dupont-node"><small>盈利能力 · 销售净利率</small><strong>${num(n.margin, 1)}%</strong><span>净利润 / 营业收入</span></div>
          <div class="dupont-node"><small>营运效率 · 总资产周转</small><strong>${num(n.turnover, 2)}x</strong><span>ROA = ${num(n.roa, 2)}%</span></div>
          <div class="dupont-node"><small>财务杠杆 · 权益乘数</small><strong>${num(n.leverage, 2)}x</strong><span>负债率 ${num(n.debtRatio, 1)}%</span></div>
        </div>
      </div>`;
    } else if (viz.series && viz.labels) {
      body = `<div class="plot-wrap" data-hover-viz>${U.plot(viz.series, viz.labels, {
        bar: viz.kind === "bar",
        unit: viz.unit || "",
        digits: viz.unit === "万" || viz.unit === "元" ? 1 : 2,
        zeroLine: Boolean(viz.zeroLine),
        area: viz.kind !== "bar" && viz.series.length === 1,
      })}</div>`;
    }
    if (!body) return "";
    const leg =
      viz.series && viz.series.length > 1
        ? `<div class="q-legend-row">${viz.series
            .map((s, i) => `<span class="q-leg"><i style="background:${s.color || ["#2563EB", "#94A3B8", "#0F766E"][i % 3]}"></i>${esc(s.name)}</span>`)
            .join("")}</div>`
        : "";
    return `<div class="figure-box"><div class="figure-head"><span>${esc(viz.title || "可视化分析")}</span>${leg}</div>${body}</div>`;
  }

  function renderAnswerInner(a, msgIdx) {
    const kpis = a.kpis?.length
      ? `<div class="kpi-strip">${a.kpis
          .map((k) => `<div class="kpi-box"><small>${esc(k.label)}</small><strong class="${k.tone || ""}">${esc(k.value)}</strong></div>`)
          .join("")}</div>`
      : "";

    const sliders =
      a.topic && a.controls?.length
        ? `<div class="sandbox-bar" data-sandbox="${msgIdx}" data-topic="${esc(a.topic)}">
            ${a.controls
              .map(
                (c) => `<div class="slider-item">
                  <div class="slider-top"><span>${esc(c.label)}</span><b>${esc(a.params?.[c.key])}${esc(c.unit || "")}</b></div>
                  <input type="range" data-skey="${esc(c.key)}" min="${c.min}" max="${c.max}" step="${c.step}" value="${esc(a.params?.[c.key])}">
                </div>`
              )
              .join("")}
          </div>`
        : "";

    const renderTex = (tex) =>
      globalThis.FinMath ? FinMath.render(tex, true) : `<code>${esc(tex)}</code>`;

    const formula = a.formula
      ? `<div class="formula-box">
          <div class="formula-head">
            <span>${icon("formula", 12)} LaTeX 公式</span>
            <button type="button" class="btn small ghost" data-copy-tex="${msgIdx}" aria-label="复制 LaTeX 源码" data-tip="复制原始 LaTeX 代码">${icon("copy", 12)}LaTeX</button>
          </div>
          <div class="formula-sym">${renderTex(a.formula)}</div>
          ${a.substituted ? `<div class="formula-sub">${renderTex(a.substituted)}</div>` : ""}
        </div>`
      : "";

    const prose = `<div class="chat-prose">${U.renderProse(a.markdown ? a.text : (a.paragraphs?.length ? a.paragraphs.join("\n\n") : a.text))}</div>`;

    const assumptions = a.assumptions?.length
      ? `<div class="assump-box">${a.assumptions.map((line) => `<div>• ${esc(line)}</div>`).join("")}</div>`
      : "";

    const sources = (a.sources || [])
      .filter((s) => /^https?:\/\//.test(s.url))
      .map((s) => `<a class="pill" target="_blank" rel="noopener noreferrer" href="${esc(s.url)}">${icon("book", 11)} ${esc(s.title)}</a>`)
      .join("");

    const bridge = a.bridge
      ? `<button type="button" class="btn small accent" data-bridge-target="${esc(a.bridge.target)}" data-bridge-prompt="${esc(a.bridge.prompt)}">${icon(a.bridge.target, 13)}${esc(a.bridge.label)}</button>`
      : "";

    const followups = a.followups?.length
      ? `<div class="row" style="gap:6px">${a.followups.map((q) => `<button type="button" class="chip" data-ask="${esc(q)}">${icon("spark", 12)}${esc(q)}</button>`).join("")}</div>`
      : "";

    const telemetryBar = a.telemetry
      ? `<div class="tok-meta" title="${a.telemetry.exact ? "由模型接口返回的精确 Token 统计" : "基于输出字符估算"}">
          <span>${icon("bolt", 11)} <b>${a.telemetry.tokPerSec.toFixed(1)} tok/s</b></span>
          <span>↑${a.telemetry.promptTokens}</span>
          <span>↓${a.telemetry.completionTokens}</span>
          <span>合计 <b>${a.telemetry.totalTokens}</b> tok</span>
          <span>TTFT ${a.telemetry.ttftMs}ms</span>
          <span>${a.telemetry.exact ? "精确" : "估算"}</span>
        </div>`
      : "";

    return `<div class="chat-card-head">
        <div class="row" style="gap:7px">
          ${toolIcon("chat", 14)}
          <strong style="font-size:13px">Findex</strong>
          <span class="pill ${a.model ? "accent" : ""}">${a.model ? esc(a.model) : "交互沙盒"}</span>
        </div>
        <div class="row" style="gap:2px">
          ${a.topic ? `<button type="button" class="icon-btn" data-reset-msg="${msgIdx}" aria-label="重置情景参数" data-tip="重置情景参数">${icon("reset", 14)}</button>` : ""}
          <button type="button" class="icon-btn" data-copy-msg="${msgIdx}" aria-label="复制分析内容" data-tip="复制分析内容">${icon("copy", 14)}</button>
        </div>
      </div>
      ${a.title ? `<h3>${esc(a.title)}</h3>` : ""}
      ${prose}
      ${kpis}
      ${sliders}
      ${renderViz(a.viz)}
      ${formula}
      ${assumptions}
      ${telemetryBar}
      ${sources || bridge ? `<div class="row between" style="gap:8px"><div class="row" style="gap:5px">${sources}</div>${bridge}</div>` : ""}
      ${followups}`;
  }

  function renderCard(a, msgIdx) {
    return `<article class="panel chat-card" data-msg-card="${msgIdx}">${renderAnswerInner(a, msgIdx)}</article>`;
  }

  function buildChartFromSpec(spec) {
    if (!spec || typeof spec !== "object") return null;
    if (spec.type === "waterfall" && Array.isArray(spec.labels) && Array.isArray(spec.series?.[0]?.values)) {
      const vals = spec.series[0].values;
      return {
        kind: "waterfall",
        title: spec.title || "归因瀑布图",
        unit: spec.unit || "%",
        items: spec.labels.map((lb, i) => ({
          label: String(lb),
          value: Number(vals[i]) || 0,
          total: i === spec.labels.length - 1 && /总|合|净/.test(String(lb)),
        })),
      };
    }
    if (Array.isArray(spec.labels) && Array.isArray(spec.series) && spec.series.length) {
      const validSeries = spec.series
        .filter((s) => Array.isArray(s.values) && s.values.length)
        .map((s) => ({ name: String(s.name || "数值"), values: s.values.map(Number) }));
      if (!validSeries.length) return null;
      return {
        kind: spec.type === "line" ? "line" : "bar",
        title: spec.title || "可视化对比",
        unit: spec.unit || "",
        labels: spec.labels.map(String),
        series: validSeries,
      };
    }
    return null;
  }

  function bindCardInteractions(card, session, msgIdx, ctx) {
    const answer = session.messages[msgIdx]?.answer;
    if (!answer) return;

    // Bind hover readout on line charts
    const vizBox = card.querySelector("[data-hover-viz]");
    if (vizBox && answer.viz?.kind === "line" && answer.viz.labels && answer.viz.series) {
      U.bindChartHover(vizBox, answer.viz.labels, answer.viz.series, { unit: answer.viz.unit || "" });
    }

    // Bind live real-time sliders inside sandbox
    card.querySelectorAll("[data-skey]").forEach((slider) => {
      slider.oninput = () => {
        const key = slider.dataset.skey;
        const val = Number(slider.value);
        const nextParams = { ...(answer.params || {}), [key]: val };
        const updated = FinKnowledge.recompute(answer.topic, nextParams);
        if (!updated) return;
        session.messages[msgIdx].answer = updated;
        save(session);
        // Update card content while preserving focus on active slider
        card.innerHTML = renderAnswerInner(updated, msgIdx);
        bindCardInteractions(card, session, msgIdx, ctx);
        const sameSlider = card.querySelector(`[data-skey="${key}"]`);
        sameSlider?.focus({ preventScroll: true });
      };
    });

    card.querySelector("[data-reset-msg]")?.addEventListener("click", () => {
      const updated = FinKnowledge.recompute(answer.topic, {});
      if (!updated) return;
      session.messages[msgIdx].answer = updated;
      save(session);
      card.innerHTML = renderAnswerInner(updated, msgIdx);
      bindCardInteractions(card, session, msgIdx, ctx);
      ctx.notify("已恢复默认情景参数");
    });

    card.querySelector("[data-copy-tex]")?.addEventListener("click", async () => {
      const tex = [answer.formula ? `$$${answer.formula}$$` : "", answer.substituted ? `$$${answer.substituted}$$` : ""].filter(Boolean).join("\n");
      await U.copyText(tex);
      ctx.notify("已复制 LaTeX 公式源码");
    });

    card.querySelector("[data-copy-msg]")?.addEventListener("click", async () => {
      const text = [answer.title, answer.formula, answer.substituted, answer.text].filter(Boolean).join("\n\n");
      await U.copyText(text);
      ctx.notify("已复制到剪贴板");
    });

    card.querySelectorAll("[data-ask]").forEach((b) => {
      b.onclick = () => submit(b.dataset.ask, ctx);
    });

    card.querySelectorAll("[data-bridge-target]").forEach((b) => {
      b.onclick = () => ctx.routePrompt(b.dataset.bridgePrompt, b.dataset.bridgeTarget);
    });
  }

  function render(container, ctx) {
    const s = loadChat();
    if (!currentId) {
      currentId = s.id;
      write("currentChat", s.id);
    }
    const st = API.getStatus();
    const cats = ["全部", ...Array.from(new Set(FinKnowledge.topics.map((t) => t.cat)))];
    const filteredTopics = FinKnowledge.topics.filter((t) => activeCat === "全部" || t.cat === activeCat);

    const extra = document.getElementById("top-extra");
    if (extra) {
      extra.innerHTML = `<button type="button" class="btn small ghost" id="chat-new-top" data-tip="清空开启新对话">${icon("plus", 13)}新对话</button>`;
      extra.querySelector("#chat-new-top").onclick = () => {
        fresh();
        render(container, ctx);
      };
    }

    const streamingHtml =
      streamState && streamState.sid === s.id
        ? `<article class="panel chat-card" id="stream-card">
            <div class="chat-card-head">
              <div class="row" style="gap:7px">${toolIcon("chat", 14)}<strong>Findex</strong><span class="pill accent">生成中…</span></div>
              <span class="pill pos mono" id="stream-tok">${icon("bolt", 11)} ${streamState.telemetry ? `${streamState.telemetry.tokPerSec.toFixed(1)} t/s · ${streamState.telemetry.completionTokens} tok` : "等待首字…"}</span>
            </div>
            ${streamState.reasoning ? `<details class="reasoning-box" open><summary>${icon("cpu", 13)} 正在推理…</summary><pre>${esc(streamState.reasoning)}</pre></details>` : ""}
            <div class="chat-prose" id="stream-body">${U.renderProse(streamState.text || "正在分析金融机制与量化口径…")}</div>
          </article>`
        : pending.has(s.id)
          ? `<div class="notice" role="status">${icon("spark", 14)} 正在分析并构建可视化模型…</div>`
          : "";

    const bodyHtml = s.messages.length
      ? s.messages
          .map((m, idx) => (m.role === "user" ? `<div class="msg-user">${esc(m.text)}</div>` : renderCard(m.answer, idx)))
          .join("")
      : `<section class="panel chat-welcome">
          <div class="row between">
            <div>
              <h2 style="font-size:16px;font-weight:650">金融导师</h2>
            </div>
            <div class="segmented">${cats.slice(0, 6).map((c) => `<button type="button" data-cat="${esc(c)}" class="${activeCat === c ? "on" : ""}">${esc(c)}</button>`).join("")}</div>
          </div>
          <div class="topic-grid">
            ${filteredTopics
              .map(
                (t) => `<button type="button" class="topic-tile" data-ask="${esc(t.question)}">
                  <div class="topic-tile-top">
                    <div class="row" style="gap:6px">${icon(t.icon, 14)}<strong>${esc(t.title)}</strong></div>
                    <span class="pill">${esc(t.cat)}</span>
                  </div>
                  <span>${esc(t.question)}</span>
                </button>`
              )
              .join("")}
          </div>
        </section>`;

    container.innerHTML = `<div class="chat-wrap">
      <div class="stack" id="conversation">${bodyHtml}${streamingHtml}</div>
      <form class="composer chat-sticky" id="chat-compose">
        <label class="sr-only" for="chat-q">输入金融问题</label>
        <textarea id="chat-q" rows="1" placeholder="例如，为什么降息时债券价格通常会上涨？" maxlength="3000"></textarea>
        <div class="composer-bar">
          <div class="composer-tools">
            <div class="mode-pills" role="group" aria-label="引擎路由">
              ${[
                ["auto", "智能"],
                ["model", "模型"],
                ["local", "本地"],
              ]
                .map(([k, l]) => `<button type="button" data-chat-route="${k}" class="${st.routing === k ? "on" : ""}" data-tip="${k === "auto" ? "导师讲解，可调算例辅助" : k === "model" ? "全部问题走大模型 API + 自动图表" : "仅用浏览器本地计算沙盒"}">${l}</button>`)
                .join("")}
            </div>
            <button type="button" class="icon-btn" data-api data-tip="${st.enabled ? "模型: " + esc(st.label) : "接入大模型 API"}">${icon("plug", 15)}</button>
          </div>
          <button type="submit" class="send-circle" aria-label="发送" ${pending.has(s.id) ? "disabled" : ""}>${icon("send", 16)}</button>
        </div>
      </form>
    </div>`;

    container.querySelectorAll("[data-msg-card]").forEach((card) => {
      bindCardInteractions(card, s, Number(card.dataset.msgCard), ctx);
    });
    container.querySelectorAll("[data-ask]").forEach((b) => {
      b.onclick = () => submit(b.dataset.ask, ctx);
    });
    container.querySelectorAll("[data-cat]").forEach((b) => {
      b.onclick = () => {
        activeCat = b.dataset.cat;
        render(container, ctx);
      };
    });
    container.querySelectorAll("[data-chat-route]").forEach((b) => {
      b.onclick = () => {
        if (b.dataset.chatRoute === "model" && !API.getStatus().configured) {
          ctx.openAPI();
          return;
        }
        API.setRouting(b.dataset.chatRoute);
        render(container, ctx);
      };
    });

    const ta = container.querySelector("#chat-q");
    const doSend = () => {
      const q = ta.value.trim();
      if (!q) return;
      ta.value = "";
      submit(q, ctx);
    };
    container.querySelector("#chat-compose").onsubmit = (e) => {
      e.preventDefault();
      doSend();
    };
    ta.onkeydown = (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        doSend();
      }
    };
  }

  async function submit(question, ctx) {
    question = String(question || "").trim();
    if (!question) return;
    const session = loadChat();
    if (pending.has(session.id)) return;

    const lastAnswer = session.messages.filter((m) => m.role === "assistant").at(-1)?.answer;
    currentId = session.id;
    session.messages.push({ role: "user", text: question });
    session.title = session.title || question.slice(0, 32);
    pending.add(session.id);
    save(session);
    ctx.refresh();

    await API.ready;
    const st = API.getStatus();
    let localAns = FinKnowledge.ask(question, lastAnswer);
    const marketIntent = /行情|报价|现价|现在.{0,8}(多少|价格)|今天|今日|实时|最新|涨了多少/.test(question);
    let quoteContext = "";
    if (marketIntent) {
      const search = question.replace(/\s/g, "").toLowerCase();
      const assets = FinMarket.assets.filter(a => [a.name, a.short, a.code, a.id, a.okx?.split("-")[0]].some(
        name => name && search.includes(name.replace(/\s/g, "").toLowerCase())));
      const lines = await Promise.all(assets.map(async asset => {
        const q = await FinMarket.get(asset.id, 1, true).catch(() => null);
        if (!q) return asset.name + " 暂无报价。";
        const time = q.quoteTime ? new Date(q.quoteTime).toLocaleString("zh-CN", {timeZone:"Asia/Shanghai",hour12:false}) + " 北京时间" : q.quoteDate;
        return [asset.name, q.price + " (" + asset.code + ")", FinMarket.status(q), time, q.source].join(" · ");
      }));
      quoteContext = lines.join("\n") || "本轮未取得所问标的的报价。";
      localAns = { title: "行情", text: quoteContext, paragraphs: [quoteContext], supported: Boolean(lines.length) };
    }
    const shouldCallApi = st.enabled;
    const useSandbox = localAns.topic && st.routing !== "model";

    let answer = localAns;
    if (shouldCallApi) {
      streamState = { sid: session.id, text: "", reasoning: "" };
      ctx.refresh();
      try {
        const history = session.messages.slice(-12).map((m) => ({
          role: m.role,
          content: m.role === "user" ? m.text : m.answer.text,
        }));
        const res = await API.chat(history, {
          domain: "chat",
          system: API.SYSTEM_PROMPTS.chat + (quoteContext ? "\n本轮行情快照：\n" + quoteContext :
            useSandbox ? "\n工作台教学算例（假设参数，仅在符合用户问题时引用）：" + JSON.stringify({ params: localAns.params, results: localAns.kpis }) : ""),
          stream: true,
          onChunk(chunk) {
            streamState = { sid: session.id, text: chunk.text, reasoning: chunk.reasoning, telemetry: chunk.telemetry };
            const body = document.getElementById("stream-body");
            if (body && currentId === session.id) body.innerHTML = U.renderProse(chunk.text);
            const tokBadge = document.getElementById("stream-tok");
            if (tokBadge && chunk.telemetry) {
              tokBadge.innerHTML = `${icon("bolt", 11)} ${chunk.telemetry.tokPerSec.toFixed(1)} t/s · ${chunk.telemetry.completionTokens} tok · TTFT ${chunk.telemetry.ttftMs}ms`;
            }
          },
        });
        const { cleanText, spec } = API.extractBlock(res.text, "findex-chart");
        const viz = buildChartFromSpec(spec);
        answer = {
          ...(useSandbox ? localAns : {}),
          title: useSandbox ? localAns.title : spec?.title || "",
          text: cleanText,
          markdown: true,
          model: res.model,
          telemetry: res.telemetry || null,
          formula: (useSandbox && localAns.formula) || spec?.formula || "",
          kpis: useSandbox && localAns.kpis?.length ? localAns.kpis : Array.isArray(spec?.kpis) ? spec.kpis.slice(0, 4) : [],
          viz: (useSandbox && localAns.viz) || viz,
          followups: useSandbox ? localAns.followups.slice(0, 2) : [],
          supported: true,
        };
      } catch (err) {
        answer = {
          ...localAns,
          title: "模型暂不可用",
          text: [err.message, localAns.text].join("\n\n"),
          paragraphs: [`API 请求失败：${err.message}`, ...(localAns.paragraphs || [])],
        };
      }
      streamState = null;
    }

    pending.delete(session.id);
    session.messages.push({ role: "assistant", answer });
    save(session);
    ctx.record("chat", session.title, question, answer.supported ? "已完成" : "待配置", answer.text.slice(0, 400), session.id);
    ctx.refresh();
    requestAnimationFrame(() => document.querySelector("#chat-compose")?.scrollIntoView({ block: "nearest" }));
  }

  globalThis.FinChat = { render, submit, fresh, open };
})();
