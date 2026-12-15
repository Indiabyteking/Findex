(() => {
  "use strict";
  const API = FinAPI;
  const { icon, esc } = FinUI;

  function openApiHub({ dialog, notify, closeDialog, render }) {
    const st = API.getStatus();
    const editing = st.active && !st.active.useEnv ? { ...st.active } : null;
    let draft = editing
      ? { ...editing }
      : {
          id: "",
          provider: "deepseek",
          name: "",
          baseUrl: API.PRESETS[0].baseUrl,
          model: API.PRESETS[0].models[0],
          apiKey: "",
          temperature: 0.3,
        };
    let discoveredModels = [];
    let showKey = false;
    let showAdvanced = draft.provider === "custom";
    let statusBanner = { type: "", text: "" };

    function renderHub(m) {
      const curSt = API.getStatus();
      const preset = API.PRESETS.find((x) => x.id === draft.provider) || API.PRESETS.at(-1);
      const modelChoices = Array.from(
        new Set([draft.model, ...discoveredModels, ...(preset?.models || [])].filter(Boolean))
      );
      const savedCount = curSt.profiles.length + (curSt.envAvailable ? 1 : 0);

      const savedChips = savedCount
        ? `<div class="api-saved-bar">
            <span class="api-mini-label">已连接</span>
            <div class="api-saved-chips">
              ${
                curSt.envAvailable
                  ? `<button type="button" class="api-saved-chip ${curSt.active?.id === "__env__" ? "on" : ""}" data-activate="__env__" title="使用本机服务端环境变量托管的密钥">
                      <i class="api-dot"></i><span>${esc(curSt.envModel)}</span><small>ENV</small>
                    </button>`
                  : ""
              }
              ${curSt.profiles
                .map(
                  (pf) => `<span class="api-saved-chip ${curSt.active?.id === pf.id ? "on" : ""}">
                    <button type="button" class="api-chip-main" data-activate="${esc(pf.id)}" title="${esc(pf.baseUrl)}"><i class="api-dot"></i><span>${esc(pf.model || pf.name)}</span></button>
                    <button type="button" class="api-chip-x" data-del-pf="${esc(pf.id)}" aria-label="删除 ${esc(pf.model)}">${icon("close", 11)}</button>
                  </span>`
                )
                .join("")}
            </div>
          </div>`
        : "";

      m.querySelector(".dialog-body").innerHTML = `
        <div class="api-simple">
          ${savedChips}

          <div class="api-row-2">
            <label class="api-field">
              <span>服务商</span>
              <select id="api-provider">
                ${API.PRESETS.map(
                  (pr) => `<option value="${esc(pr.id)}" ${draft.provider === pr.id ? "selected" : ""}>${esc(pr.name)}${pr.needKey ? "" : "（免 Key）"}</option>`
                ).join("")}
              </select>
            </label>
            <label class="api-field">
              <span>模型</span>
              <div class="api-input-group">
                <input id="api-model" list="api-model-list" type="text" value="${esc(draft.model)}" placeholder="如 deepseek-flash / gpt-4o" autocomplete="off">
                <datalist id="api-model-list">${modelChoices.map((id) => `<option value="${esc(id)}">`).join("")}</datalist>
                <button type="button" class="api-inline-btn" data-fetch-models title="拉取可用模型列表">${icon("refresh", 13)}</button>
              </div>
            </label>
          </div>

          ${
            modelChoices.length > 1
              ? `<div class="api-model-pills">
                  ${modelChoices
                    .slice(0, 5)
                    .map(
                      (mid) => `<button type="button" class="api-model-pill ${draft.model === mid ? "on" : ""}" data-pick-model="${esc(mid)}">${esc(mid)}</button>`
                    )
                    .join("")}
                </div>`
              : ""
          }

          <label class="api-field">
            <span>API Key <small>${preset.needKey ? "仅保存在本机浏览器" : "本机服务可留空"}</small></span>
            <div class="api-input-group">
              <input id="api-key" type="${showKey ? "text" : "password"}" value="${esc(draft.apiKey)}" placeholder="${esc(preset.placeholder)}" autocomplete="off">
              <button type="button" class="api-inline-btn" data-eye title="${showKey ? "隐藏" : "显示"}">${icon(showKey ? "eyeOff" : "eye", 14)}</button>
            </div>
          </label>

          ${
            draft.provider === "custom"
              ? `<label class="api-field">
                  <span>接口地址 Base URL</span>
                  <input id="api-url" type="text" value="${esc(draft.baseUrl)}" placeholder="https://api.example.com/v1" autocomplete="off">
                </label>`
              : ""
          }

          <details class="api-advanced" ${showAdvanced ? "open" : ""}>
            <summary>高级选项 <small>接口地址 · 上下文窗口 · 路由</small></summary>
            <div class="api-adv-body">
              ${
                draft.provider !== "custom"
                  ? `<label class="api-field">
                      <span>接口地址 Base URL</span>
                      <input id="api-url" type="text" value="${esc(draft.baseUrl)}" placeholder="https://api.deepseek.com/v1" autocomplete="off">
                    </label>`
                  : ""
              }
              <div class="api-row-2">
                <label class="api-field">
                  <span>上下文窗口</span>
                  <select id="api-ctx-win">
                    ${API.CONTEXT_PRESETS.map(
                      (p) => `<option value="${esc(p.id)}" ${curSt.contextWindow === p.id ? "selected" : ""}>${esc(p.title)}</option>`
                    ).join("")}
                  </select>
                </label>
                <label class="api-field">
                  <span>运行模式</span>
                  <select id="api-routing">
                    <option value="auto" ${curSt.routing === "auto" ? "selected" : ""}>智能路由（推荐）</option>
                    <option value="model" ${curSt.routing === "model" ? "selected" : ""}>优先模型</option>
                    <option value="local" ${curSt.routing === "local" ? "selected" : ""}>仅本地引擎</option>
                  </select>
                </label>
              </div>
              <label class="api-check">
                <input type="checkbox" id="api-remember" ${curSt.rememberKey ? "checked" : ""}>
                <span>记住 API Key（关闭后仅当前标签页有效）</span>
              </label>
            </div>
          </details>

          ${statusBanner.text ? `<div class="api-status ${statusBanner.type}">${esc(statusBanner.text)}</div>` : ""}

          <div class="api-foot">
            <button type="button" class="api-btn-ghost" data-test-api>${icon("bolt", 13)} 测试连通</button>
            <div class="api-foot-right">
              <span class="api-transport">${curSt.proxy ? "本机代理" : "浏览器直连"}</span>
              <button type="button" class="api-btn-primary" data-save-api>${icon("check", 14)} 保存并启用</button>
            </div>
          </div>
        </div>
      `;

      const syncInputs = () => {
        const urlEl = m.querySelector("#api-url");
        if (urlEl) draft.baseUrl = urlEl.value.trim();
        draft.apiKey = m.querySelector("#api-key").value.trim();
        draft.model = m.querySelector("#api-model").value.trim();
      };

      m.querySelector("#api-provider").onchange = (e) => {
        syncInputs();
        const pr = API.PRESETS.find((x) => x.id === e.target.value) || API.PRESETS.at(-1);
        draft.provider = pr.id;
        draft.baseUrl = pr.baseUrl || "";
        if (pr.models.length) draft.model = pr.models[0];
        draft.id = "";
        draft.name = "";
        discoveredModels = [];
        showAdvanced = pr.id === "custom";
        statusBanner = { type: "", text: "" };
        renderHub(m);
      };

      m.querySelectorAll("[data-pick-model]").forEach((btn) => {
        btn.onclick = () => {
          syncInputs();
          draft.model = btn.dataset.pickModel;
          renderHub(m);
        };
      });

      m.querySelectorAll("[data-activate]").forEach((el) => {
        el.onclick = () => {
          const id = el.dataset.activate;
          API.setActive(id);
          const pf = API.getStatus().profiles.find((x) => x.id === id);
          if (pf) draft = { ...pf };
          notify("已切换模型");
          render();
          renderHub(m);
        };
      });

      m.querySelectorAll("[data-del-pf]").forEach((btn) => {
        btn.onclick = (ev) => {
          ev.stopPropagation();
          API.removeProfile(btn.dataset.delPf);
          if (draft.id === btn.dataset.delPf) draft.id = "";
          notify("已删除配置");
          render();
          renderHub(m);
        };
      });

      m.querySelector("[data-eye]").onclick = () => {
        syncInputs();
        showKey = !showKey;
        renderHub(m);
      };

      m.querySelector(".api-advanced").ontoggle = (e) => {
        showAdvanced = e.target.open;
      };

      m.querySelector("#api-ctx-win").onchange = (e) => {
        const p = API.setContextWindow(e.target.value);
        notify("上下文窗口已设为 " + p.label);
        render();
      };

      m.querySelector("#api-routing").onchange = (e) => {
        API.setRouting(e.target.value);
        render();
      };

      m.querySelector("#api-remember").onchange = (e) => {
        API.setRememberKey(e.target.checked);
      };

      m.querySelector("[data-fetch-models]").onclick = async () => {
        syncInputs();
        statusBanner = { type: "", text: "正在拉取可用模型…" };
        renderHub(m);
        try {
          const list = await API.fetchModels({ baseUrl: draft.baseUrl, apiKey: draft.apiKey });
          discoveredModels = list;
          if (list.length && !draft.model) draft.model = list[0];
          statusBanner = {
            type: "pos",
            text: list.length ? `已发现 ${list.length} 个模型，点击上方标签选择。` : "已连通，请手动输入模型名称。",
          };
        } catch (err) {
          statusBanner = { type: "error", text: err.message };
        }
        renderHub(m);
      };

      m.querySelector("[data-test-api]").onclick = async () => {
        syncInputs();
        if (!draft.baseUrl || !draft.model) {
          statusBanner = { type: "error", text: "请先选择服务商并填写模型名称。" };
          renderHub(m);
          return;
        }
        statusBanner = { type: "", text: "正在测试连通性…" };
        renderHub(m);
        try {
          const res = await API.testConnection({ baseUrl: draft.baseUrl, model: draft.model, apiKey: draft.apiKey });
          statusBanner = { type: "pos", text: `连接正常 · ${res.model} · ${res.latencyMs} ms` };
        } catch (err) {
          statusBanner = { type: "error", text: err.message };
        }
        renderHub(m);
      };

      m.querySelector("[data-save-api]").onclick = () => {
        syncInputs();
        if (!draft.baseUrl || !draft.model) {
          statusBanner = { type: "error", text: "请填写有效的模型名称与接口地址。" };
          renderHub(m);
          return;
        }
        API.upsertProfile(draft);
        notify("已连接：" + draft.model);
        closeDialog();
        render();
      };

      if (location.protocol === "file:" && globalThis.FinDeskFonts) {
        const adv = m.querySelector(".api-adv-body");
        if (adv) {
          const label = document.createElement("label");
          label.className = "api-field";
          label.innerHTML = "<span>本机 Anthropic 字体（离线模式）</span>";
          const input = document.createElement("input");
          input.type = "file";
          input.multiple = true;
          input.accept = ".ttf,.otf,.woff,.woff2";
          input.onchange = async () => {
            try {
              const n = await FinDeskFonts.select(input.files);
              notify(n ? "本页已应用 " + n + " 款字体" : "请选择 Anthropic Sans 或 Serif 字体文件。");
            } catch {
              notify("字体文件无法读取。");
            }
          };
          label.append(input);
          adv.append(label);
        }
      }
    }

    dialog("连接模型", "settings", "", (m) => {
      m.classList.add("dialog-compact");
      renderHub(m);
    });
  }

  globalThis.FinModelSettings = { open: openApiHub };
})();
