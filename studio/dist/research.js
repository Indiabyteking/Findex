/* Findex Interactive Empirical Research Agent: End-to-End Panel/OLS Pipeline, Selective Tests & Top-Journal Writing */
(() => {
  "use strict";

  const U = FinUI;
  const A = FinAnalytics;
  const API = FinAPI;
  const { icon, esc } = U;

  const STORE_KEY = "findex.research.v2";
  const SAMPLE_Q = "研发投入率与资产收益率（ROA）有什么关系？";

  const writingFields = [
    ["motivation","研究动机与贡献","这个问题为什么值得研究？相较哪项研究有何增量？"],
    ["literature","文献与争议","写明已有发现、相互矛盾的证据及出处"],
    ["hypothesis","理论机制与事前假设","预期方向、作用渠道，以及何种结果会反驳假设"],
    ["measurement","变量定义与单位","分子、分母、单位、观察期及匹配规则"],
    ["identification","识别策略与威胁","识别来自哪种变动？哪些因素可能同时影响 X 和 Y？"],
    ["references","参考文献","每行一条已核对的文献，可附 DOI"],
    ["availability","数据与代码可得性","获取渠道、版本、授权限制及复现步骤"]
  ];
  const noteFields = new Set(["question","provenance","controlTitle","controlDoi","controlExcerpt",...writingFields.map(([k]) => k)]);
  const STAGES = [
    { id: "design", title: "研究设计", desc: "数据导入与变量角色映射" },
    { id: "checkpoint1", title: "数据体检 · 决策 1", desc: "缺失值、VIF 与清洗设定" },
    { id: "checkpoint2", title: "基准回归 · 决策 2", desc: "选择性稳健性与因果检验" },
    { id: "done", title: "论文与结果", desc: "三线表、学术图与多格式导出" },
  ];

  let state = null;
  let dataset = null;
  let root = null;
  let ctx = null;
  let formError = "";
  let coverageProblem=null,repairing=false;
  let lastCoverage=null;
  const minRegressionRows=design=>design.controls.length+4;
  function currentCoverage() {
    const d=state.design;
    const key=JSON.stringify([d.y,d.x,d.controls,d.idCol,d.entityFE,d.timeCol,d.timeFE,d.seType,d.clusterCol]);
    if(lastCoverage?.data!==dataset || lastCoverage.key!==key) lastCoverage={data:dataset,key,value:A.modelCoverage(dataset,d)};
    return lastCoverage.value;
  }
  let previewData = false;
  let activeTab = "tables"; // tables | charts | paper | desc
  let paperMode = "preview"; // preview | edit
  let refereeReport = "";
  let refereeTelemetry = null;
  let refereeLoading = false;
  let semanticInfo = null; // { source, model, telemetry, columns, roles }
  let semanticLoading = false;

  const nowIso = () => new Date().toISOString();
  const hhmm = (iso) => new Date(iso).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  const fmt = (v, d = 3) => (Number.isFinite(v) ? Number(v).toFixed(d) : "—");
  const pFmt = (v) => (v == null || !Number.isFinite(v) ? "—" : v < 0.001 ? "< 0.001" : Number(v).toFixed(3));
  const starsOf = (p) => (p == null ? "" : p < 0.01 ? "***" : p < 0.05 ? "**" : p < 0.1 ? "*" : "");
  const mdClean = (v) => String(v ?? "").replace(/[\r\n]+/g, " ").replace(/\|/g, "\\|");
  const wait = () => new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));

  function buildDataset(src) {
    if (src.kind === "sample") return A.sampleResearch();
    const ds = A.parseCSV(src.csv);
    if (src.format) ds.format = src.format;
    if (src.labels) ds.meta = { ...(ds.meta || {}), labels: src.labels };
    return ds;
  }

  function defaultDesign(ds, isSample) {
    const p = A.detectPanelStructure(ds);
    const sem = globalThis.FinData ? FinData.semanticAnalyze(ds) : { roles: {}, columns: {} };
    const r = sem.roles || {};
    const nums = ds.numericColumns;
    const linked=ds.meta?.recipe?.keys || [];
    const idCol = linked.find(k=>/^(?:id|.+_id|.+编号|.+编码|.+代码|stkcd|code)$/i.test(k)) || p.idCol || r.idCol || "";
    const timeCol = linked.find(k=>/^(?:f?year|yr|period|quarter|date|年份|年度|日期|期次)$/i.test(k)) || p.timeCol || r.timeCol || r.dateCol || "";
    const isPanel = p.isPanel || Boolean(idCol && timeCol);
    const y = isSample ? "roa" : nums.find(c=>/^c_?score$/i.test(c)) || r.y || "";
    const x = isSample ? "rd_intensity" : (r.x && r.x !== y ? r.x : "");
    const controls = isSample
      ? ["size", "lev", "cashflow", "age"].filter((c) => nums.includes(c))
      : [];
    const ivCol = p.ivCol || r.ivCol || "";
    const mediatorCol = p.mediatorCol || r.mediatorCol || "";
    const altYCol = (p.altYCol || r.altYCol || "") !== y ? (p.altYCol || r.altYCol || "") : nums.find((c) => c !== y && c !== x) || "";
    const groupCol = p.groupCol || r.groupCol || controls[0] || "";

    return {
      question: isSample ? SAMPLE_Q : (x && y ? `${x} 与 ${y} 之间存在怎样的实证关联？` : ""),
      provenance: isSample ? "2018–2023 年 60 家上市公司平衡面板合成研究样本（N=360），财务比率均以百分数口径计量。" : "",
      journalStyle: "cn",
      y,
      x,
      controls,
      idCol,
      timeCol,
      winsorPct: 0.01,
      entityFE: isPanel && Boolean(idCol),
      timeFE: isPanel && Boolean(timeCol),
      seType: isPanel && idCol ? "cluster" : "hc1",
      clusterCol: idCol || "",
      tests: {
        iv: isSample && Boolean(ivCol),
        lag: isPanel,
        altY: isSample && Boolean(altYCol && altYCol !== y),
        placebo: isSample,
        hetero: isSample && Boolean(groupCol),
        mediation: isSample && Boolean(mediatorCol),
      },
      ivCol,
      altYCol,
      groupCol,
      mediatorCol,
    };
  }

  function emptyRun() {
    return {
      phase: "design", // design | checkpoint1 | checkpoint2 | done
      log: [],
      audit: null,
      baseline: null,
      extras: null,
      draft: "",
      started: null,
    };
  }

  function invalidateAfter(phase) {
    coverageProblem=null;formError="";
    const run=state.run;
    if (phase==="design") {state.run=emptyRun();return;}
    if (phase==="checkpoint1") run.baseline=null;
    run.extras=null;run.draft="";run.phase=phase;
  }

  function scatterSample(points=[]) {
    if(points.length<=260) return points;
    const indexes=new Set(Array.from({length:256},(_,i)=>Math.round(i*(points.length-1)/255)));
    for(const key of ["x","y"]) {
      let lo=0,hi=0;
      for(let i=1;i<points.length;i++) {
        if(points[i][key]<points[lo][key]) lo=i;
        if(points[i][key]>points[hi][key]) hi=i;
      }
      indexes.add(lo);indexes.add(hi);
    }
    return [...indexes].sort((a,b)=>a-b).map(i=>points[i]);
  }

  function initFresh(src,readyData) {
    coverageProblem=null;
    dataset = readyData || buildDataset(src);
    state = {
      source: src,
      design: defaultDesign(dataset, src.kind === "sample"),
      run: emptyRun(),
    };
    refereeReport = "";
    refereeTelemetry = null;
    semanticInfo = globalThis.FinData ? FinData.semanticAnalyze(dataset) : null;
    formError = "";
    save();
  }

  async function load() {
    if (state && dataset) return;
    let saved;
    try { saved=JSON.parse(localStorage.getItem(STORE_KEY) || "null"); } catch {}
    if (saved?.source && saved?.design && saved?.run) {
      if(saved.source.kind==="stored") {
        const entry=await FinStore.meta(saved.source.id);
        if(!entry) throw Error("研究使用的数据表已被移除，请重新选择数据。");
        dataset=await FinStore.read(entry);
      } else dataset=buildDataset(saved.source);
      state=saved;
      semanticInfo=FinData.semanticAnalyze(dataset);
      return;
    }
    initFresh({kind:"sample",name:"上市公司研发与绩效面板（2018–2023）"});
  }

  function save() {
    try {
      // Strip heavy points array when persisting to localStorage
      const slimRun = {
        ...state.run,
        extras: state.run.extras?.lag ? {...state.run.extras,lag:{...state.run.extras.lag,points:[],residuals:[],fitted:[]}} : state.run.extras,
        baseline: state.run.baseline
          ? {
              ...state.run.baseline,
              columns: state.run.baseline.columns.map((c) => ({
                ...c,
                model: { ...c.model, points: [], residuals: [], fitted: [] },
              })),
              primary: {
                ...state.run.baseline.primary,
                points: scatterSample(state.run.baseline.primary.points),
                residuals: [],
                fitted: [],
              },
            }
          : null,
      };
      localStorage.setItem(STORE_KEY, JSON.stringify({ ...state, run: slimRun }));
    } catch {}
  }

  function addLog(msg) {
    state.run.log.push({ at: nowIso(), msg });
    save();
  }

  /* ==================== STAGE TRANSITIONS ==================== */

  async function runStage1Audit() {
    formError = "";
    coverageProblem=null;
    const d = state.design;
    if (!d.question.trim()) {
      formError = "请先填写拟检验的核心研究问题。";
      repaint();
      return;
    }
    if (!d.y || !d.x || d.y === d.x) {
      formError = "请选择不同的被解释变量（Y）与核心解释变量（X）。";
      repaint();
      return;
    }
    state.run = emptyRun();
    state.run.started = nowIso();
    addLog("启动科研流程：正在扫描缺失值、极端值、相关性与 VIF 共线性…");
    repaint();
    await wait(120);
    try {
      const coverage=currentCoverage();
      if (coverage.complete < minRegressionRows(d)) {
        coverageProblem=coverage;
        const crossed=coverage.fields.find(f=>!f.remaining);
        const reason=crossed ? (!crossed.valid ? "字段 "+crossed.name+" 缺少可用取值。" : "加入 "+crossed.name+" 后，与前面字段同时有效的观测降为 0。") : "所选字段共同有效的观测不足。";
        throw Error("可用于当前模型的观测 "+coverage.complete+" / "+coverage.total+"。"+reason);
      }
      const audit=A.auditDataset(dataset,d);
      state.run.audit = audit;
      state.run.phase = "checkpoint1";
      addLog(
        `体检完成：有效样本 ${audit.complete}/${audit.total}，极端值 ${audit.totalOutliers} 个，最大 VIF=${fmt(audit.maxVif, 2)}。等待确认清洗与模型设定。`
      );
      ctx.record?.("research", d.question.trim(), "数据体检完成 · 待确认清洗与基准设定", "待决策", `完整样本 ${audit.complete}/${audit.total}，最大 VIF ${fmt(audit.maxVif, 2)}`, state.run.started);
      save();
      repaint();
    } catch (e) {
      formError = e.message;
      repaint();
    }
  }

  function appendRecipe() {
    const r=dataset?.meta?.recipe;
    return r?.mode==="append" && r.sources?.length>1 && r.mappings?.length===r.sources.length ? r : null;
  }
  function repairKeys(r) {
    const common=(r.mappings[0] || []).filter(k=>r.mappings.every(m=>m.includes(k)));
    const picked=[state.design.idCol,state.design.timeCol].filter(Boolean);
    return picked.length && picked.every(k=>common.includes(k)) ? [...new Set(picked)] : (r.keys || []).filter(k=>common.includes(k));
  }
  function coveragePanel() {
    if(state.run.phase!=="design")return "";
    const r=appendRecipe(), stats=state.design.x && state.design.y ? currentCoverage():null;
    const c=coverageProblem || (stats && stats.complete<minRegressionRows(state.design)?stats:null);
    const keys=r ? repairKeys(r):[];
    const mixed=r && r.mappings.some(m=>m.length!==r.mappings[0].length || m.some(k=>!r.mappings[0].includes(k)));
    if(!c && !mixed) return stats?'<div class="small-text">模型完整观测 '+stats.complete.toLocaleString()+' / '+stats.total.toLocaleString()+'</div>':"";
    return '<section class="panel stack" data-coverage-check>'+
      (r?'<div>当前数据来自 '+r.sources.length+' 张表的纵向追加。不同表的字段可以分布在不同行。</div>':'')+
      (c?'<details open><summary>逐项检查完整观测 · '+c.complete.toLocaleString()+' / '+c.total.toLocaleString()+'</summary><div class="table-scroll"><table class="results"><thead><tr><th>所需字段</th><th>本列有效</th><th>非数值</th><th>与前列共同有效</th>'+(r?'<th>字段所在原表</th>':'')+'</tr></thead><tbody>'+c.fields.map(f=>'<tr><td>'+esc(f.name)+'</td><td>'+f.valid.toLocaleString()+'</td><td>'+f.nonNumeric+'</td><td>'+f.remaining.toLocaleString()+'</td>'+(r?'<td>'+r.sources.filter((s,i)=>r.mappings[i].includes(f.name)).map(s=>esc(s.name)).join('、')+'</td>':'')+'</tr>').join("")+'</tbody></table></div></details>':'')+
      (r && keys.length?'<div><button type="button" class="btn small primary" data-r="repair-append" '+(repairing?'disabled':'')+'>'+esc(repairing?'正在按键合并…':'按 '+keys.join(' × ')+' 重新合并并体检')+'</button><small> 保留主表、当前变量和原追加表。</small></div>':'')+'</section>';
  }
  async function repairAppend() {
    if(repairing)return;
    const recipe=appendRecipe(),original=state,originalData=dataset,keys=recipe && repairKeys(recipe);
    if(!keys?.length)return;
    repairing=true;formError="";repaint();
    let pending;
    try {
      const sources=await Promise.all(recipe.sources.map(s=>FinStore.meta(s.id)));
      if(sources.some(s=>!s)) throw Error("原表已从本机移除。请在“导入与整理”中重新选择原文件并按键合并。");
      pending=await FinStore.prepare(sources,{...recipe,mode:"left",keys,name:state.source.name+" · 按键合并"});
      const next=await FinStore.read(pending.entry);
      if(state!==original || dataset!==originalData)return;
      const c=A.modelCoverage(next,state.design);
      if(c.complete<minRegressionRows(state.design)) {
        const joins=pending.stats.joins.map(j=>j.name+" 匹配 "+j.matched+" 行").join("；");
        throw Error("按 "+keys.join(" × ")+" 合并后完整观测为 "+c.complete+"。"+joins+"。请在“导入与整理”核对键值和所选字段。");
      }
      const e=await FinStore.commit(pending.entry);pending=null;
      if(state!==original || dataset!==originalData)return;
      dataset=next;state.source={...state.source,kind:"stored",id:e.id,name:e.name,format:e.format};
      state.run=emptyRun();coverageProblem=null;
      semanticInfo=FinData.semanticAnalyze(next);save();
      await runStage1Audit();
    }catch(e){if(state===original)formError=e.message;}
    finally{if(pending) await FinStore.remove(pending.entry.id,{draftOnly:true}).catch(()=>{});repairing=false;repaint();}
  }
  async function runStage2Baseline() {
    formError = "";
    const d = state.design;
    addLog(
      `已确认：${d.winsorPct > 0 ? `双侧 ${d.winsorPct * 100}% 缩尾` : "不缩尾"} · ${d.entityFE || d.timeFE ? "固定效应模型" : "混合 OLS"} · ${d.seType === "cluster" ? "聚类标准误" : d.seType === "hc1" ? "HC1 稳健标准误" : "经典标准误"}。正在估计渐进基准回归…`
    );
    repaint();
    await wait(120);
    try {
      const suite = A.runBaselineSuite(dataset, d);
      state.run.draft = ""; state.run.extras = null;
      state.run.baseline = suite;
      state.run.phase = "checkpoint2";
      const xt = suite.primary.xTerm;
      addLog(
        `基准回归完成：核心系数 β = ${fmt(xt.coef, 4)}${xt.stars} (p ${pFmt(xt.p)}, Adj.R²=${fmt(suite.primary.adjustedR2, 3)})。等待勾选稳健性/因果附加检验。`
      );
      ctx.record?.("research", d.question.trim(), `基准完成 β=${fmt(xt.coef, 3)}${xt.stars} · 待勾选稳健检验`, "待决策", `核心系数 ${fmt(xt.coef, 4)}${xt.stars}，Adj.R²=${fmt(suite.primary.adjustedR2, 4)}`, state.run.started);
      save();
      repaint();
    } catch (e) {
      formError = e.message;
      repaint();
    }
  }

  async function runStage3ExtrasAndWrite(skipExtras = false) {
    formError = "";
    const d = state.design;
    const extras = { errors: [] };

    if (!skipExtras) {
      addLog("正在执行已勾选的稳健性、内生性与异质性检验组合…");
      repaint();
      await wait(100);

      for (const [key,label] of Object.entries({iv:"IV-2SLS",lag:"滞后一期",altY:"替换因变量",hetero:"异质性",mediation:"中介路径",placebo:"置换检验"})) {
        if (!d.tests[key]) continue;
        try {
          extras[key] = A.runResearchCheck(key, dataset, d);
          addLog(label + "已完成。");
        } catch (e) { extras.errors.push(label + "：" + e.message); }
      }
    }

    state.run.extras = extras;
    state.run.draft = generateManuscript();
    state.run.phase = "done";
    activeTab = "tables";
    addLog("论文草稿已生成。");
    const xt = state.run.baseline.primary.xTerm;
    ctx.record?.(
      "research",
      d.question.trim(),
      `实证与论文草稿已完成 · β=${fmt(xt.coef, 3)}${xt.stars}`,
      "已完成",
      `样本: ${state.source.name} (N=${state.run.baseline.primary.n})\n核心变量 ${d.x} → ${d.y}: β=${fmt(xt.coef, 4)}${xt.stars} (SE=${fmt(xt.se, 4)}, p ${pFmt(xt.p)})\n调整 R² = ${fmt(state.run.baseline.primary.adjustedR2, 4)}`,
      state.run.started,
      { draft: state.run.draft }
    );
    save();
    repaint();
  }

  /* ==================== ACADEMIC MANUSCRIPT & EXPORT GENERATORS ==================== */

  function generateManuscript() {
    const d = state.design;
    const audit = state.run.audit;
    const suite = state.run.baseline;
    const primary = suite.primary;
    const ex = state.run.extras || {};
    const xt = primary.xTerm;

    const xStat = audit.stats.find((s) => s.name === d.x);
    const econDelta = xStat ? xt.coef * xStat.sd : NaN;
    const association = xt.coef > 0 ? "正" : xt.coef < 0 ? "负" : "零";
    const evidence = Number.isFinite(xt.p) ? (xt.p < 0.05 ? "在 5% 水平上有统计证据" : "在 5% 水平上证据不足") : "推断统计量缺失";
    const notes = (key, fallback) => d[key]?.trim() || fallback;
    const sample = state.source.kind === "sample" || state.source.synthetic;
    const selected = Object.keys(d.tests).filter(k => d.tests[k]);
    const executed = selected.filter(k => ex[k]);
    const period = d.timeCol ? [...new Set(dataset.rows.map(r => r[d.timeCol]).filter(v => v != null && String(v).trim()).map(String))].sort((a,b) => a.localeCompare(b,"zh",{numeric:true})) : [];
    const seDesc =
      primary.seType === "cluster"
        ? `在个体层面（${d.clusterCol}）聚类的稳健标准误`
        : primary.seType === "hc1"
          ? "异方差稳健标准误（HC1）"
          : "普通最小二乘标准误";
    const feDesc =
      d.entityFE && d.timeFE
        ? "个体与年份双向固定效应（TWFE）"
        : d.entityFE
          ? "个体固定效应"
          : d.timeFE
            ? "时间固定效应"
            : "横截面/混合 OLS 基准模型";

    const index = d.idCol && d.timeCol ? "it" : "i";
    const symbol = name => "\\mathrm{" + name.replace(/[^\p{L}\p{N}_]/gu, " ").replaceAll("_","\\_") + "}_{" + index + "}";
    const equation = symbol(d.y) + " = \\alpha + \\beta " + symbol(d.x)
      + (d.controls.length ? " + \\gamma' " + symbol("Controls") : "")
      + (d.entityFE ? " + \\mu_i" : "") + (d.timeFE ? " + \\lambda_t" : "") + " + \\varepsilon_{" + index + "}";
    const lines = [
      `# ${mdClean(d.question.trim())}`,
      "",
      "## 摘要",
      "",
      `${sample ? "本文使用合成示例数据演示估计方法。" : ""}围绕“${mdClean(d.question)}”，对 ${primary.n} 条观测估计${feDesc}。主规格中，${d.x} 的系数为 ${fmt(xt.coef,4)}（95% 置信区间 [${fmt(xt.lo,4)}, ${fmt(xt.hi,4)}]）。样本中的条件关联方向为${association}，${evidence}。`,
      "",
      `**关键词**　${d.x}、${d.y}、${feDesc}`,
      "",
      "## 一、引言",
      "",
      notes("motivation", "待补充：阐明研究动机、研究对象和相对于已有研究的贡献。"),
      "",
      "## 二、文献、理论与假设",
      "",
      notes("literature", "待补充：对照已核实的文献，说明已有共识、争议和本文回应的问题。"),
      "",
      notes("hypothesis", "尚未记录事前假设。请说明预期方向及理论依据，并区分事前预测与事后解释。"),
      "",
      "## 三、数据、变量与识别策略",
      "",
      `数据文件为「${mdClean(state.source.name)}」。${d.provenance || "来源、版本和筛选条件待补充。"}原始样本 ${audit.total} 条，主规格使用 ${primary.n} 条，排除 ${primary.dropped} 条。${period.length ? "原始数据时间范围为 " + period[0] + " 至 " + period.at(-1) + "。" : ""}`,
      "",
      `被解释变量为 ${d.y}，核心解释变量为 ${d.x}。控制变量：${d.controls.join("、") || "无"}。${notes("measurement","请补充变量构造与计量单位。")} ${d.winsorPct ? "各规格按自身完整样本对非二元数值变量进行双侧 " + d.winsorPct*100 + "% 缩尾。0/1 指标保留原值。" : "保留原始极值。"}`,
      "",
      notes("identification", "当前设计估计条件关联。因果解读还需说明外生变动的来源，并讨论遗漏变量、反向因果及测量误差。"),
      "",
      "基准计量模型设定如下：",
      "",
      "$$" + equation + "$$",
      "",
      "**表 1　主要变量描述性统计**",
      "",
      "| 变量 | 观测值 N | 均值 | 标准差 | 最小值 | 中位数 | 最大值 |",
      "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
      ...audit.stats.map(
        (s) => `| ${mdClean(s.name)} | ${s.n} | ${fmt(s.mean, 3)} | ${fmt(s.sd, 3)} | ${fmt(s.min, 3)} | ${fmt(s.median, 3)} | ${fmt(s.max, 3)} |`
      ),
      "",
      "## 四、基准结果与经济量级",
      "",
      "**表 2　基准回归结果（渐进控制变量与固定效应）**",
      "",
      `| 变量 | ${suite.columns.map((c) => c.label).join(" | ")} |`,
      `| --- | ${suite.columns.map(() => "---:").join(" | ")} |`,
      `| **${mdClean(d.x)}** | ${suite.columns.map((c) => `${fmt(c.model.xTerm.coef, 4)}${c.model.xTerm.stars} (${fmt(c.model.xTerm.se, 4)})`).join(" | ")} |`,
      `| 控制变量 | ${suite.columns.map((c) => (c.hasControls ? "是" : "否")).join(" | ")} |`,
      `| 个体固定效应 | ${suite.columns.map((c) => (c.entityFE ? "是" : "否")).join(" | ")} |`,
      `| 年份固定效应 | ${suite.columns.map((c) => (c.timeFE ? "是" : "否")).join(" | ")} |`,
      `| 观测值 N | ${suite.columns.map((c) => c.model.n).join(" | ")} |`,
      `| 调整后 R² | ${suite.columns.map((c) => fmt(c.model.adjustedR2, 4)).join(" | ")} |`,
      "",
      `括号内为标准误。主规格采用${seDesc}${primary.nClusters ? "（" + primary.nClusters + " 个聚类）" : ""}。星号依次对应 10%、5%、1% 显著性水平。最大 VIF 为 ${fmt(audit.maxVif,2)}。${primary.omitted?.length ? "被固定效应吸收的列：" + primary.omitted.join("、") + "。" : ""}`,
      "",
      xStat?.binary ? `在主规格下，${d.x} 从 0 到 1 对应的 ${d.y} 条件差异为 ${fmt(xt.coef,4)} 个单位。` : `按主规格的线性估计，${d.x} 增加一个原始样本标准差（${fmt(xStat?.sd,3)}），对应 ${d.y} 变化 ${fmt(econDelta,3)} 个单位。该换算使用表 1 的缩尾前标准差。`,
      "",
    ];

    function term(t) {
      return "系数 " + fmt(t.coef,4) + "，标准误 " + fmt(t.se,4) + "，95% 置信区间 [" + fmt(t.lo,4) + ", " + fmt(t.hi,4) + "]，双侧 p " + pFmt(t.p);
    }
    lines.push("## 五、稳健性、机制与异质性", "");
    if (!executed.length) lines.push("本轮没有完成附加检验。", "");
    if (ex.iv) lines.push(`**工具变量。** 使用 ${ex.iv.ivCol}，第一阶段 F = ${fmt(ex.iv.firstStageF,2)}。第二阶段${term(ex.iv.stage2Term)}。工具相关性与排除限制需分别论证。`, "");
    if (ex.lag) lines.push(`**时序。** 滞后一期的 ${d.x}，${term(ex.lag.xTerm)}，N = ${ex.lag.n}。该比较仍可能受持续性遗漏因素影响。`, "");
    if (ex.altY) lines.push(`**替换结局。** 以 ${ex.altY.col} 为因变量，${term(ex.altY.xTerm)}，N = ${ex.altY.n}。比较量级时需考虑两个结局的单位。`, "");
    if (ex.placebo) lines.push(`**置换。** 全样本随机置换 ${d.x} 共 ${ex.placebo.runs} 次，参照系数 ${fmt(ex.placebo.trueCoef,4)}，双侧经验 p ${pFmt(ex.placebo.empiricalP)}。面板序列相关可能限制全样本可交换性。`, "");
    if (ex.mediation) lines.push(`**机制。** 经 ${ex.mediation.mediatorCol} 的路径系数 a = ${fmt(ex.mediation.pathA.coef,4)}、b = ${fmt(ex.mediation.pathB.coef,4)}。Sobel z = ${fmt(ex.mediation.sobelZ,2)}，p ${pFmt(ex.mediation.sobelP)}。路径的因果解释还取决于时序和混杂控制。`, "");
    if (ex.hetero) lines.push(`**异质性。** ${ex.hetero.groupA.label}（N = ${ex.hetero.groupA.n}）${term(ex.hetero.groupA.term)}。${ex.hetero.groupB.label}（N = ${ex.hetero.groupB.n}）${term(ex.hetero.groupB.term)}。独立分组近似下，组间差异检验 p ${pFmt(ex.hetero.diffP)}。`, "");
    for (const failure of ex.errors || []) lines.push("未完成的检验：" + failure, "");
    lines.push("## 六、讨论、结论与局限", "",
      `针对“${mdClean(d.question)}”，主规格给出的点估计为 ${fmt(xt.coef,4)}，${evidence}。推论限于本次样本、变量定义与识别条件。${sample ? "合成数据仅用于演示，无法据此推断现实企业行为。" : "向其他时期或其他总体推广时，需要额外证据。"}`, "",
      "## 参考文献", "", notes("references","待作者补充已核对的文献。"), "",
      "## 附录　数据与复现", "", notes("availability","请补充原始数据获取方式、版本和使用权限。"),
      "", `主规格：${feDesc}，${seDesc}。描述性统计按变量的非缺失观测计算，各回归列的实际样本量见表 2。${ex.placebo ? "置换随机种子为 99173。" : ""}`,
      "", "导出复现数据后，在项目根目录运行 `node studio/replicate.mjs Findex-study.json`。");
    const cited=(d.controlEvidence || []).filter(it=>it.signature===controlContext(d) && d.controls.includes(it.field));
    if (cited.length) { lines.push("", "**控制变量选择依据**", ...cited.map(it=>it.field+"　"+it.papers.map(p=>p.title+" "+p.url).join("；"))); }
    return lines.filter((l) => l !== undefined).join("\n");
  }

  function generateWordHtml() {
    const body = U.renderProse(state.run.draft);
    return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${esc(state.design.question)}</title>
    <style>
      body{font-family:"SimSun","Songti SC",serif;max-width:780px;margin:32px auto;line-height:1.9;font-size:12pt;color:#111}
      h1{font-size:18pt;text-align:center;font-family:"SimHei","PingFang SC",sans-serif}
      h2,h4{font-size:13.5pt;font-family:"SimHei","PingFang SC",sans-serif;margin-top:18pt}
      p{text-indent:2em;text-align:justify}
      table{width:100%;border-collapse:collapse;margin:12pt 0;border-top:2px solid #000;border-bottom:2px solid #000;font-size:10.5pt}
      th,td{padding:4pt 6pt;text-align:right;border:0} th:first-child,td:first-child{text-align:left}
      thead th{border-bottom:1px solid #000;font-weight:bold}
    </style></head><body>${body}</body></html>`;
  }

  function generateLatex() {
    const suite = state.run.baseline;
    const d = state.design;
    const cols = suite.columns;
    const tex = s => String(s).replace(/[&#%_$}{]/g, ch => "\\" + ch);
    return [
      "% Findex 自动生成顶刊 LaTeX 三线表 (需引入 \\usepackage{booktabs})",
      "\\begin{table}[htbp]",
      "\\centering",
      `\\caption{基准回归结果：${tex(d.x)} 与 ${tex(d.y)}}`,
      `\\begin{tabular}{l${"c".repeat(cols.length)}}`,
      "\\toprule",
      `变量 & ${cols.map((c) => c.label).join(" & ")} \\\\`,
      "\\midrule",
      `${tex(d.x)} & ${cols.map((c) => `$${fmt(c.model.xTerm.coef, 4)}^{${c.model.xTerm.stars}}$`).join(" & ")} \\\\`,
      ` & ${cols.map((c) => `(${fmt(c.model.xTerm.se, 4)})`).join(" & ")} \\\\`,
      "\\midrule",
      `控制变量 & ${cols.map((c) => (c.hasControls ? "Yes" : "No")).join(" & ")} \\\\`,
      `个体固定效应 & ${cols.map((c) => (c.entityFE ? "Yes" : "No")).join(" & ")} \\\\`,
      `年份固定效应 & ${cols.map((c) => (c.timeFE ? "Yes" : "No")).join(" & ")} \\\\`,
      `观测值 $N$ & ${cols.map((c) => c.model.n).join(" & ")} \\\\`,
      `调整后 $R^2$ & ${cols.map((c) => fmt(c.model.adjustedR2, 4)).join(" & ")} \\\\`,
      "\\bottomrule",
      "\\end{tabular}",
      "\\end{table}",
    ].join("\n");
  }

  function localRefereeCritique() {
    const d = state.design;
    const audit = state.run.audit;
    const primary = state.run.baseline.primary;
    const ex = state.run.extras || {};
    const items = [];
    items.push("**识别条件**　" + (d.identification || "请写明识别所依赖的变动，以及可能同时影响解释变量和结局的因素。"));
    items.push("**不确定性**　主系数的 95% 置信区间为 [" + fmt(primary.xTerm.lo,4) + ", " + fmt(primary.xTerm.hi,4) + "]。请结合变量单位说明经济量级。");
    if (!d.references?.trim()) items.push("**文献**　请补充并核对支持研究假设的文献。");
    if (audit.maxVif > 5) items.push(`**共线性预警**：最大 VIF 达 ${fmt(audit.maxVif, 2)}，建议剔除高共线控制变量或做主成分降维。`);
    else items.push(`**共线性与异方差体检**：最大 VIF = ${fmt(audit.maxVif, 2)}。当前标准误类型为 ${primary.seType}。`);
    if (ex.iv && !ex.iv.strongIV) items.push(`**弱工具变量警告**：当前第一阶段 F = ${fmt(ex.iv.firstStageF, 2)} < 10，审稿人会质疑 2SLS 偏误，需寻找外生性更强的工具变量或引入 LIML 估计。`);
    if (ex.placebo) items.push("**置换设计**　请说明观测是否可交换，尤其是同一个体的多期记录。");
    if (state.source.kind === "sample") items.push(`**数据替换提醒**：当前为内置演示面板数据，正式研究请上传真实 CSMAR / Wind / 年报面板 CSV。`);
    return items.map((txt, i) => `**${i + 1}.** ${txt}`).join("\n\n");
  }

  async function runRefereeReview() {
    const st = API.getStatus();
    if (!st.enabled) {
      refereeReport = localRefereeCritique();
      refereeTelemetry = null;
      repaint();
      return;
    }
    refereeLoading = true;
    refereeReport = "";
    refereeTelemetry = null;
    repaint();
    try {
      const prompt =
        "请你以《经济研究》/ JFE 匿名审稿人的严苛视角，对下方实证研究草稿给出 4 条具体可执行的改进意见（涵盖内生性挑战、替代性解释、机制补强与写作规范，350字以内）：\n\n" +
        state.run.draft.slice(0, 19500);
      const res = await API.chat([{ role: "user", content: prompt }], { domain: "research", stream: false });
      refereeReport = res.text;
      refereeTelemetry = res.telemetry || null;
    } catch (e) {
      refereeReport = localRefereeCritique() + `\n\n> API 审稿失败（${e.message}），已切换本地审稿人规则预检。`;
    }
    refereeLoading = false;
    repaint();
  }

  /* ==================== RENDERING VIEWS ==================== */

  function applySemanticRoles(res) {
    const d = state.design;
    const r = res.roles || {};
    const valid = (c) => c && dataset.columns.includes(c);
    const validNum = (c) => c && dataset.numericColumns.includes(c);
    if (validNum(r.y)) d.y = r.y;
    if (validNum(r.x) && r.x !== d.y) d.x = r.x;
    if (valid(r.idCol)) { d.idCol = r.idCol; d.entityFE = true; d.clusterCol = r.idCol; d.seType = "cluster"; }
    if (valid(r.timeCol)) { d.timeCol = r.timeCol; d.timeFE = true; }
    if (Array.isArray(r.controls) && r.controls.length) {
      d.controls = r.controls.filter((c) => validNum(c) && c !== d.y && c !== d.x && c !== d.idCol && c !== d.timeCol);
    }
    if (validNum(r.ivCol)) d.ivCol = r.ivCol;
    if (validNum(r.mediatorCol)) d.mediatorCol = r.mediatorCol;
    if (validNum(r.altYCol) && r.altYCol !== d.y) d.altYCol = r.altYCol;
    if (valid(r.groupCol)) d.groupCol = r.groupCol;
    invalidateAfter("design");
    save();
  }

  async function runSemanticRecognition() {
    if (!globalThis.FinData) return;
    const st = API.getStatus();
    if (!st.enabled) {
      semanticInfo = FinData.semanticAnalyze(dataset);
      applySemanticRoles(semanticInfo);
      repaint();
      ctx.notify("已用内置金融词典完成变量语义识别（接入 API 可识别任意自定义字段名）");
      return;
    }
    semanticLoading = true;
    repaint();
    try {
      const profs = dataset.columns.map((c) => FinData.buildColumnProfile(dataset, c));
      const current=dataset;
      const res = await API.recognizeSchemaAI(profs, { question: state.design.question, mode: "research" });
      if (dataset !== current) return;
      semanticInfo = {...res,columns:{...FinData.semanticAnalyze(dataset).columns,...res.columns}};
      applySemanticRoles(res);
      ctx.notify(`AI (${res.model}) 已完成异名变量语义识别并自动映射角色`);
    } catch (e) {
      semanticInfo = FinData.semanticAnalyze(dataset);
      formError = "AI 语义识别失败（已回退本地金融词典）：" + e.message;
    }
    semanticLoading = false;
    repaint();
  }

  let pendingControls = null;
  function controlContext(d) {
    return JSON.stringify([d.question,d.x,d.y,d.idCol,d.timeCol,d.identification,d.literature,d.controlDoi,d.controlExcerpt,d.controlTitle,
      d.tests?.iv && d.ivCol,d.tests?.mediation && d.mediatorCol]);
  }
  async function recommendControls() {
    const design=state.design, signature=controlContext(design);
    const job={design,signature}; pendingControls=job; formError=""; repaint();
    try {
      await API.ready;
      const result=await FinControlPapers.recommend(dataset,design,API);
      if (design===state.design && controlContext(design)===signature) {
        design.controlMemo={signature,source:result.source,items:result.items,
          papers:result.papers.map(({id,title,url,evidence})=>({id,title,url,evidence})),timing:result.timing,cscore:result.cscore};
        save();
      }
    } catch (e) {
      if (state.design===design && controlContext(design)===signature) {delete design.controlMemo;formError=e.message;save();}
    } finally { if (pendingControls===job) pendingControls=null; repaint(); }
  }
  function controlPanel(d) {
    const m=d.controlMemo;
    if (!m || m.signature!==controlContext(d)) return "";
    const link=p=>`<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a>`;
    return `<div class="notice stack" data-control-recommendations><strong>${esc(m.source)}</strong>
      ${m.items.length ? m.items.map(it=>`<label><input type="checkbox" data-control-pick value="${esc(it.field)}" checked>
      <b>${esc(it.field)}</b> ${esc(it.label)} · ${esc(it.reason)} <small>${it.papers.map(id=>"[ "+(m.papers.findIndex(p=>p.id===id)+1)+" ]").join(" ")}</small></label>`).join("") :
      "<p>当前研究问题、字段和已核论文没有合适的共同项。请补充研究问题或检查字段定义。</p>"}
      ${m.timing?"<p>认定或政策研究优先核对处理前的取值。应用会加入原列；时间滞后或处理前取值需要在数据中另行构造。</p>":""}
      ${m.cscore ? "<p>C-Score 的构造使用规模、市账比和杠杆。相近字段未纳入自动建议，需另行论证。 "+link(FinControlPapers.construction)+"</p>" : ""}
      ${m.papers.map((p,i)=>`<small>[${i+1}] ${esc(p.evidence)} ${link(p)}</small>`).join("")}
      ${m.items.length?'<button type="button" class="btn small accent" data-r="use-controls">加入勾选的控制变量</button>':""}</div>`;
  }

  function colDisplay(col) {
    const semName = semanticInfo?.columns?.[col]?.canonical;
    const stataLbl = dataset.meta?.labels?.[col];
    const hint = stataLbl || semName || "";
    return hint && hint !== col ? `${col} · ${hint}` : col;
  }

  function renderDesignStage() {
    const d = state.design;
    const p = A.detectPanelStructure(dataset,d);
    const nums = dataset.numericColumns;
    const candidates = nums.filter((c) => c !== d.y && c !== d.x && c !== d.idCol && c !== d.timeCol);

    const optList = (cols, val, emptyLabel = "不指定") =>
      `<option value="">${emptyLabel}</option>` +
      cols.map((c) => `<option value="${esc(c)}" ${c === val ? "selected" : ""}>${esc(colDisplay(c))}</option>`).join("");

    const readiness = [
      { ok: Boolean(d.idCol && d.timeCol && !p.duplicateKeys), label: d.idCol && d.timeCol ? (p.duplicateKeys ? `个体 × 期间重复 ${p.duplicateKeys.toLocaleString()} 行 · 请核对观测粒度` : `面板结构（${p.nEntities} 个个体 × ${p.nPeriods} 期）`) : "未同时选择个体与期间" },
      { ok: Boolean(d.ivCol), label: d.ivCol ? `工具变量 (${d.ivCol}) → 已解锁 2SLS` : "未指定 IV → 2SLS 待补充" },
      { ok: Boolean(d.mediatorCol), label: d.mediatorCol ? `机制变量 (${d.mediatorCol}) → 已解锁中介` : "未指定机制列" },
      { ok: Boolean(d.groupCol), label: d.groupCol ? `分组变量 (${d.groupCol}) → 已解锁异质性` : "未指定分组列" },
    ];

    const semEntries = Object.entries(semanticInfo?.columns || {});
    const semSummary = semEntries.length
      ? `<details class="reasoning-box" ${semanticInfo?.source === "ai" ? "open" : ""}>
          <summary>${icon("stars", 12)} 语义变量识别结果（${semanticInfo?.source === "ai" ? `AI · ${esc(semanticInfo.model)}` : "内置金融词典"} · 已读取 ${dataset.columns.length} 列，已匹配用途 ${semEntries.length} 列）${semanticInfo?.telemetry ? ` · ${semanticInfo.telemetry.tokPerSec.toFixed(1)} t/s` : ""}</summary>
          <div class="table-scroll" style="margin-top:8px"><table class="results dense">
            <thead><tr><th>原始字段</th><th>识别标准含义</th><th>建议角色</th><th>依据</th></tr></thead>
            <tbody>${semEntries
              .map(([k, v]) => `<tr><td class="mono"><strong>${esc(k)}</strong></td><td>${esc(v.canonical || "")}</td><td><span class="pill">${esc(v.role || "—")}</span></td><td class="small-text">${esc(v.reason || "")}</td></tr>`)
              .join("")}</tbody>
          </table></div>
        </details>`
      : "";

    return `<section class="panel stack" style="gap:14px">
      <div class="panel-head">
        <h2>${icon("research", 16)}研究设计与数据接入</h2>
        <div class="row" style="gap:6px">
          <button type="button" class="btn small accent" data-r="ai-schema" ${semanticLoading ? "disabled" : ""} data-tip="即使变量名不同（如 F050201B / Stkcd / 中文别名），自动识别相同变量并填入角色">${icon("stars", 13)}${semanticLoading ? "识别中…" : "AI 识别变量"}</button>
          <button type="button" class="btn small" data-r="preview">${icon("eye", 13)}${previewData ? "收起" : "预览"}</button>
          <button type="button" class="btn small" data-r="import">${icon("upload", 13)}导入与整理</button>
          ${state.source.kind !== "sample" ? `<button type="button" class="btn small ghost" data-r="sample">${icon("reset", 13)}示例</button>` : ""}
        </div>
      </div>

      <div class="notice">
        <div class="row between" style="margin-bottom:6px">
          <div class="row" style="gap:6px">
            <strong>${icon("data", 13)} ${esc(state.source.name)}</strong>
            ${state.source.format ? `<span class="pill accent">${esc(state.source.format)}</span>` : ""}
          </div>
          <span class="mono">${dataset.rows.length} 行 × ${dataset.columns.length} 列</span>
        </div>
        <div class="fr-ready-grid">
          ${readiness.map((r) => `<span class="fr-ready-pill ${r.ok ? "ok" : "miss"}">${icon(r.ok ? "check" : "info", 12)}${esc(r.label)}</span>`).join("")}
        </div>
      </div>

      <details class="reasoning-box" data-dictionary><summary>变量字典 · ${dataset.columns.length} 个原始字段</summary>
        <label class="field">查找变量<input type="search" placeholder="按变量名或 Stata 标签搜索" data-find-var></label>
        <div class="table-scroll" style="max-height:320px"><table class="results dense"><thead><tr><th>原始变量名</th><th>变量标签</th><th>样例</th></tr></thead><tbody>
        ${dataset.columns.map(c=>`<tr data-var-row><td>${esc(c)}</td><td>${esc(dataset.meta?.labels?.[c] || "—")}</td><td>${esc(String(dataset.rows[0]?.[c] ?? "").slice(0,60))}</td></tr>`).join("")}
        </tbody></table></div></details>
      ${semSummary}

      ${
        previewData
          ? `<div class="table-scroll"><table class="results dense"><thead><tr>${dataset.columns
              .slice(0, 10)
              .map((c) => {
                const sub = dataset.meta?.labels?.[c] || semanticInfo?.columns?.[c]?.canonical || "";
                return `<th><div>${esc(c)}</div>${sub ? `<div style="font-size:10px;font-weight:450;color:var(--accent)">${esc(sub)}</div>` : ""}</th>`;
              })
              .join("")}</tr></thead><tbody>${dataset.rows
              .slice(0, 5)
              .map((row) => `<tr>${dataset.columns.slice(0, 10).map((c) => `<td>${esc(row[c] || "—")}</td>`).join("")}</tr>`)
              .join("")}</tbody></table></div>`
          : ""
      }

      <label class="field">研究问题
        <input type="text" data-dfield="question" value="${esc(d.question)}" placeholder="例如：数字化转型是否显著提升了制造业企业全要素生产率？" maxlength="240">
      </label>

      <div class="formgrid">
        <label class="field">被解释变量 Y（因变量）<select data-dfield="y">${optList(nums, d.y, "选择数值列")}</select></label>
        <label class="field">核心解释变量 X（自变量）<select data-dfield="x">${optList(nums, d.x, "选择数值列")}</select></label>
      </div>

      <div class="formgrid">
        <label class="field">个体编号列（选填 · 解锁个体 FE / 聚类）<select data-dfield="idCol">${optList(dataset.columns, d.idCol, "无（横截面）")}</select></label>
        <label class="field">时间/年份列（选填 · 解锁时间 FE / 滞后）<select data-dfield="timeCol">${optList(dataset.columns, d.timeCol, "无")}</select></label>
      </div>

      <div>
        <div class="row between"><span class="field">控制变量</span><button type="button" class="btn small accent" data-r="recommend-controls" ${pendingControls?.design===d ? "disabled" : ""}>${pendingControls?.design===d ? "正在匹配论文…" : "按领域论文推荐"}</button></div>
        <details class="reasoning-box"><summary>指定参考论文（可选）</summary>
          <label class="field">论文题名<input data-dfield="controlTitle" maxlength="280" value="${esc(d.controlTitle || "")}"></label>
          <label class="field">DOI<input data-dfield="controlDoi" maxlength="170" placeholder="10.…" value="${esc(d.controlDoi || "")}"></label>
          <label class="field">变量定义或模型设定原文<textarea data-dfield="controlExcerpt" rows="3" maxlength="4000">${esc(d.controlExcerpt || "")}</textarea></label>
          <small>留空时匹配内置论文。调用模型时会发送研究设定、候选字段信息和你填写的原文。</small></details>
        ${controlPanel(d)}
        <div class="fr-checks">
          ${candidates
            .map(
              (c) => `<label class="fr-chip-check" title="${esc(colDisplay(c))}"><input type="checkbox" data-ctrl value="${esc(c)}" ${d.controls.includes(c) ? "checked" : ""}>${esc(c)}</label>`
            )
            .join("")}
        </div>
      </div>

      <details class="reasoning-box"><summary>论文写作材料</summary><div class="stack">
        ${writingFields.map(([k,label,hint]) => `<label class="field">${label}<textarea data-dfield="${k}" rows="2" maxlength="3500" placeholder="${esc(hint)}">${esc(d[k] || "")}</textarea></label>`).join("")}
      </div></details>
      <label class="field">数据来源与筛选条件
        <input type="text" data-dfield="provenance" value="${esc(d.provenance)}" placeholder="例如：样本来自 CSMAR / Wind / Stata 面板数据，剔除 ST 与金融行业…">
      </label>

      <div class="row between">
        <span class="small-text">支持直接拖入 Stata (.dta) / Excel (.xlsx) / GBK CSV / SAS (.xpt) 数据文件</span>
        <button type="button" class="btn primary" data-r="start">${icon("play", 14)}启动自动科研流程</button>
      </div>
    </section>`;
  }

  function renderDescTables(audit) {
    const descTable = `<div class="table-scroll"><table class="acad-table">
      <thead><tr><th>变量</th><th>N</th><th>均值</th><th>标准差</th><th>最小值</th><th>P25</th><th>中位数</th><th>P75</th><th>最大值</th><th>异常(&gt;3σ)</th></tr></thead>
      <tbody>${audit.stats
        .map(
          (s) =>
            `<tr><td>${esc(s.name)}</td><td>${s.n}</td><td>${fmt(s.mean, 3)}</td><td>${fmt(s.sd, 3)}</td><td>${fmt(s.min, 2)}</td><td>${fmt(s.p25, 2)}</td><td>${fmt(s.median, 2)}</td><td>${fmt(s.p75, 2)}</td><td>${fmt(s.max, 2)}</td><td style="color:${s.outliers ? "var(--warn)" : "var(--ink-muted)"}">${s.outliers}</td></tr>`
        )
        .join("")}</tbody></table></div>`;

    const vifBadges = audit.vif
      .map((v) => `<span class="pill ${v.vif > 10 ? "neg" : v.vif > 5 ? "warn" : "pos"} mono">${esc(v.name)} VIF=${fmt(v.vif, 2)}</span>`)
      .join("");

    const corrTable = `<div class="table-scroll"><table class="acad-table">
      <thead><tr><th>相关性矩阵</th>${audit.vars.map((v, i) => `<th>(${i + 1})</th>`).join("")}</tr></thead>
      <tbody>${audit.vars
        .map(
          (v, i) =>
            `<tr><td>(${i + 1}) ${esc(v)}</td>${audit.vars
              .map((_, j) => {
                if (j > i) return "<td></td>";
                if (j === i) return "<td>1.000</td>";
                const cell = audit.corr[i][j];
                return `<td>${fmt(cell.r, 3)}${starsOf(cell.p)}</td>`;
              })
              .join("")}</tr>`
        )
        .join("")}</tbody></table></div>`;

    return { descTable, vifBadges, corrTable };
  }

  function renderCheckpoint1() {
    const d = state.design;
    const audit = state.run.audit;
    const { descTable, vifBadges } = renderDescTables(audit);
    const hasPanel = Boolean(d.idCol && d.timeCol);

    return `<section class="panel stack" style="gap:14px">
      <div class="panel-head">
        <h2>${icon("shield", 16)}阶段汇报 1/3 · 数据体检与基准设定</h2>
        <span class="pill warn">等待你的决策</span>
      </div>

      <div class="fr-agent-msg">
        <div class="fr-agent-head"><span>${icon("stars", 14)} 科研助手进度汇报</span><span class="mono">N = ${audit.complete} / ${audit.total}</span></div>
        <div class="fr-agent-body">
          有缺失的观测共 <b>${audit.dropped}</b> 条，检测到 <b>${audit.totalOutliers}</b> 个偏离均值超 3σ 的极端值；最大方差膨胀因子 <b>VIF = ${fmt(audit.maxVif, 2)}</b>（${audit.maxVif < 5 ? "低于 5" : "存在一定共线性，请注意控制变量选择"}）。${
            hasPanel
              ? `数据含个体列 <code>${esc(d.idCol)}</code> 与时间列 <code>${esc(d.timeCol)}</code>。可分别选择固定效应和聚类标准误。`
              : "当前数据未包含面板 ID/时间列，将使用横截面 OLS 模型（如需面板固定效应，可返回补充企业代码与年份列）。"
          }
        </div>
      </div>

      <div>
        <div class="row between" style="margin-bottom:6px"><strong style="font-size:12.5px">表 1　描述性统计预览</strong><div class="row" style="gap:4px">${vifBadges}</div></div>
        ${descTable}
      </div>

      <div class="stack" style="gap:8px">
        <strong style="font-size:12.5px">决策 A · 极端值清洗方式（Winsorization）</strong>
        <div class="fr-choice-row">
          ${[
            [0.01, "双侧 1% 缩尾", "将两端各 1% 的值替换为对应分位数", true],
            [0.05, "双侧 5% 缩尾", "适用于财务异常波动极大的重尾样本", false],
            [0, "不缩尾", "严格保留原始数值用于核对", false],
          ]
            .map(
              ([val, t, desc, rec]) => `<label class="fr-choice"><strong><input type="radio" name="winsor" data-winsor="${val}" ${d.winsorPct === val ? "checked" : ""}>${t} ${rec ? '<span class="pill pos">推荐</span>' : ""}</strong><small>${desc}</small></label>`
            )
            .join("")}
        </div>
      </div>

      <div class="stack" style="gap:8px">
        <strong style="font-size:12.5px">决策 B · 固定效应与标准误口径</strong>
        <div class="fr-choice-row">
          <label class="fr-choice"><strong><input type="checkbox" data-fe="entityFE" ${d.entityFE ? "checked" : ""} ${d.idCol ? "" : "disabled"}>个体固定效应 (μᵢ)</strong><small>${d.idCol ? `吸收 ${d.idCol} 非时变特征` : "需指定个体编号列"}</small></label>
          <label class="fr-choice"><strong><input type="checkbox" data-fe="timeFE" ${d.timeFE ? "checked" : ""} ${d.timeCol ? "" : "disabled"}>年份固定效应 (λₜ)</strong><small>${d.timeCol ? `吸收 ${d.timeCol} 宏观周期冲击` : "需指定时间/年份列"}</small></label>
          <label class="fr-choice">
            <strong>标准误推断方式</strong>
            <select data-dfield="seType" style="margin-top:4px;padding:4px 8px;font-size:12px">
              ${d.idCol ? `<option value="cluster" ${d.seType === "cluster" ? "selected" : ""}>个体聚类稳健标准误（面板推荐）</option>` : ""}
              <option value="hc1" ${d.seType === "hc1" ? "selected" : ""}>HC1 异方差稳健标准误</option>
              <option value="classical" ${d.seType === "classical" ? "selected" : ""}>经典同方差标准误</option>
            </select>
          </label>
        </div>
      </div>

      <div class="row between">
        <button type="button" class="btn ghost" data-r="back-design">← 修改变量</button>
        <button type="button" class="btn primary" data-r="run-baseline">${icon("play", 14)}确认设定并运行基准回归</button>
      </div>
    </section>`;
  }

  function renderBaselineTable(suite) {
    const d = state.design;
    const cols = suite.columns;
    const ctrlRows = d.controls.map((cname) => {
      const cells = cols.map((c) => {
        const term = c.model.terms.find((t) => t.name === cname);
        return term ? `${fmt(term.coef, 4)}${term.stars}` : "";
      });
      const seCells = cols.map((c) => {
        const term = c.model.terms.find((t) => t.name === cname);
        return term ? `(${fmt(term.se, 4)})` : "";
      });
      return `<tr class="coef-row"><td>${esc(cname)}</td>${cells.map((v) => `<td>${v}</td>`).join("")}</tr><tr class="se-row"><td></td>${seCells.map((v) => `<td>${v}</td>`).join("")}</tr>`;
    });

    return `<div class="table-scroll"><table class="acad-table">
      <thead><tr><th>因变量：${esc(d.y)}</th>${cols.map((c) => `<th>${esc(c.label)}</th>`).join("")}</tr></thead>
      <tbody>
        <tr class="coef-row"><td><strong>${esc(d.x)}</strong></td>${cols.map((c) => `<td><strong>${fmt(c.model.xTerm.coef, 4)}${c.model.xTerm.stars}</strong></td>`).join("")}</tr>
        <tr class="se-row"><td></td>${cols.map((c) => `<td>(${fmt(c.model.xTerm.se, 4)})</td>`).join("")}</tr>
        ${ctrlRows.join("")}
        <tr class="sep-top"><td>控制变量</td>${cols.map((c) => `<td>${c.hasControls ? "Yes" : "No"}</td>`).join("")}</tr>
        <tr><td>个体固定效应</td>${cols.map((c) => `<td>${c.entityFE ? "Yes" : "No"}</td>`).join("")}</tr>
        <tr><td>年份固定效应</td>${cols.map((c) => `<td>${c.timeFE ? "Yes" : "No"}</td>`).join("")}</tr>
        <tr><td>观测值 N</td>${cols.map((c) => `<td class="mono">${c.model.n}</td>`).join("")}</tr>
        <tr><td>调整后 R²</td>${cols.map((c) => `<td class="mono">${fmt(c.model.adjustedR2, 4)}</td>`).join("")}</tr>
      </tbody>
    </table></div>
    <p class="acad-note">注：括号内为标准误（主列采用 ${suite.primary.seType === "cluster" ? `个体聚类，${suite.primary.nClusters} 个聚类` : suite.primary.seType === "hc1" ? "HC1 异方差稳健" : "经典同方差"}）；* p&lt;0.10, ** p&lt;0.05, *** p&lt;0.01。</p>`;
  }

  function renderCheckpoint2() {
    const d = state.design;
    const suite = state.run.baseline;
    const primary = suite.primary;
    const xt = primary.xTerm;
    const nums = dataset.numericColumns;
    const hasPanel = Boolean(d.idCol && d.timeCol);

    const opt = (cols, cur) =>
      `<option value="">请选择字段</option>` + cols.map((c) => `<option value="${esc(c)}" ${c === cur ? "selected" : ""}>${esc(c)}</option>`).join("");

    return `<section class="panel stack" style="gap:14px">
      <div class="panel-head">
        <h2>${icon("award", 16)}基准结果与附加检验</h2>
        <span class="pill warn">可选勾选</span>
      </div>

      <div class="fr-agent-msg">
        <div class="fr-agent-head"><span>${icon("stars", 14)} 科研助手进度汇报</span><span class="pill pos">β = ${fmt(xt.coef, 4)}${xt.stars}</span></div>
        <div class="fr-agent-body">
          主规格中，<b>${esc(d.x)}</b> 的系数为 <b>${fmt(xt.coef, 4)}${xt.stars}</b>（p ${pFmt(xt.p)}，Adj. R² = ${fmt(primary.adjustedR2, 4)}）。${
            primary.bp && primary.bp.p < 0.05 ? `Breusch-Pagan 检验显著（p=${pFmt(primary.bp.p)}），误差方差可能随解释变量变化。` : ""
          } 请勾选与研究问题有关的检验。
        </div>
      </div>

      ${renderBaselineTable(suite)}

      <div class="fr-test-grid">
        <div class="fr-test-card">
          <div class="fr-test-top">
            <label><input type="checkbox" data-test="iv" ${d.tests.iv ? "checked" : ""}>内生性检验 · IV-2SLS</label>
            <span class="pill pos">推荐</span>
          </div>
          <p>缓解遗漏变量与双向因果偏误，自动输出第一阶段 F 统计量（Stock-Yogo 弱工具检验）与二阶段因果估计。</p>
          <div class="fr-test-opt"><select data-dfield="ivCol">${opt(nums.filter((c) => c !== d.y && c !== d.x), d.ivCol)}</select></div>
        </div>

        <div class="fr-test-card ${hasPanel ? "" : "locked"}">
          <div class="fr-test-top">
            <label><input type="checkbox" data-test="lag" ${d.tests.lag && hasPanel ? "checked" : ""} ${hasPanel ? "" : "disabled"}>滞后一期解释变量 (L.X)</label>
            <span class="pill ${hasPanel ? "pos" : "warn"}">${hasPanel ? "推荐" : "缺 ID/时间列"}</span>
          </div>
          <p>${hasPanel ? `自动按 (${esc(d.idCol)}, ${esc(d.timeCol)}−1) 构造滞后项检验时间先后因果顺序。` : "需要数据包含个体编号与连续年份字段才能构造滞后项。"}</p>
        </div>

        <div class="fr-test-card">
          <div class="fr-test-top">
            <label><input type="checkbox" data-test="altY" ${d.tests.altY ? "checked" : ""}>替换被解释变量 (Alt Y)</label>
            <span class="pill">可选</span>
          </div>
          <p>更换衡量指标（如以托宾 Q 替代 ROA）验证核心结论不依赖于单一口径。</p>
          <div class="fr-test-opt"><select data-dfield="altYCol">${opt(nums.filter((c) => c !== d.y && c !== d.x), d.altYCol)}</select></div>
        </div>

        <div class="fr-test-card">
          <div class="fr-test-top">
            <label><input type="checkbox" data-test="placebo" ${d.tests.placebo ? "checked" : ""}>安慰剂随机置换检验</label>

          </div>
          <p>随机置换 X 160 次，对比置换分布与基准系数。</p>
        </div>

        <div class="fr-test-card">
          <div class="fr-test-top">
            <label><input type="checkbox" data-test="hetero" ${d.tests.hetero ? "checked" : ""}>异质性分组 + 组间差异检验</label>
            <span class="pill pos">推荐</span>
          </div>
          <p>按二元特征（如国企/非国企）或连续变量中位数分组回归，计算组间系数差异 Wald z 检验。</p>
          <div class="fr-test-opt"><select data-dfield="groupCol">${opt(dataset.columns.filter((c) => c !== d.y && c !== d.x && c !== d.idCol), d.groupCol)}</select></div>
        </div>

        <div class="fr-test-card">
          <div class="fr-test-top">
            <label><input type="checkbox" data-test="mediation" ${d.tests.mediation ? "checked" : ""}>机制 / 中介效应 + Sobel 检验</label>

          </div>
          <p>检验 X → M → Y 传导黑箱，自动测算间接效应占比与 Sobel Z 统计显著性。</p>
          <div class="fr-test-opt"><select data-dfield="mediatorCol">${opt(nums.filter((c) => c !== d.y && c !== d.x), d.mediatorCol)}</select></div>
        </div>
      </div>

      <div class="row between">
        <button type="button" class="btn ghost" data-r="back-cp1">← 返回调整设定</button>
        <div class="row" style="gap:8px">
          <button type="button" class="btn" data-r="skip-extras">跳过附加检验</button>
          <button type="button" class="btn primary" data-r="run-extras">${icon("bolt", 14)}运行检验并生成草稿</button>
        </div>
      </div>
    </section>`;
  }

  function renderDoneStage() {
    const d = state.design;
    const audit = state.run.audit;
    const suite = state.run.baseline;
    const primary = suite.primary;
    const ex = state.run.extras || {};
    const xt = primary.xTerm;

    let tabBody = "";
    if (activeTab === "tables") {
      const extraRows = [];
      if (ex.iv) {
        extraRows.push(["IV-2SLS（工具: " + ex.iv.ivCol + "）", `${fmt(ex.iv.stage2Term.coef, 4)}${ex.iv.stage2Term.stars}`, `(${fmt(ex.iv.stage2Term.se, 4)})`, ex.iv.n, `第一阶段 F = ${fmt(ex.iv.firstStageF, 2)} (${ex.iv.strongIV ? "≥ 10" : "< 10"})`]);
      }
      if (ex.lag) {
        extraRows.push(["滞后一期（L." + d.x + "）", `${fmt(ex.lag.xTerm.coef, 4)}${ex.lag.xTerm.stars}`, `(${fmt(ex.lag.xTerm.se, 4)})`, ex.lag.n, `p = ${pFmt(ex.lag.xTerm.p)}`]);
      }
      if (ex.altY) {
        extraRows.push(["替换因变量（" + ex.altY.col + "）", `${fmt(ex.altY.xTerm.coef, 4)}${ex.altY.xTerm.stars}`, `(${fmt(ex.altY.xTerm.se, 4)})`, ex.altY.n, `Adj. R² = ${fmt(ex.altY.r2, 4)}`]);
      }
      if (ex.hetero) {
        extraRows.push(["异质性 · " + ex.hetero.groupA.label, `${fmt(ex.hetero.groupA.term.coef, 4)}${ex.hetero.groupA.term.stars}`, `(${fmt(ex.hetero.groupA.term.se, 4)})`, ex.hetero.groupA.n, `组间差异 z=${fmt(ex.hetero.zStat, 2)} (p=${pFmt(ex.hetero.diffP)})`]);
        extraRows.push(["异质性 · " + ex.hetero.groupB.label, `${fmt(ex.hetero.groupB.term.coef, 4)}${ex.hetero.groupB.term.stars}`, `(${fmt(ex.hetero.groupB.term.se, 4)})`, ex.hetero.groupB.n, `系数差 Δβ = ${fmt(ex.hetero.diff, 4)}`]);
      }
      if (ex.mediation) {
        extraRows.push(["机制检验（M: " + ex.mediation.mediatorCol + "）", `a=${fmt(ex.mediation.pathA.coef, 3)}${ex.mediation.pathA.stars} · b=${fmt(ex.mediation.pathB.coef, 3)}${ex.mediation.pathB.stars}`, `Sobel z=${fmt(ex.mediation.sobelZ, 2)}`, ex.mediation.n, `中介传导占比 ${(ex.mediation.share * 100).toFixed(1)}% (p=${pFmt(ex.mediation.sobelP)})`]);
      }
      if (ex.placebo) {
        extraRows.push(["安慰剂检验（160 次置换）", `伪均值 ${fmt(ex.placebo.mean, 4)}`, `SD ${fmt(ex.placebo.sd, 4)}`, primary.n, `双侧经验 p = ${pFmt(ex.placebo.empiricalP)}`]);
      }

      tabBody = `<div class="stack" style="gap:16px">
        <div class="kpi-strip">
          <div class="kpi-box"><small>主回归系数 β</small><strong class="pos">${fmt(xt.coef, 4)}${xt.stars}</strong></div>
          <div class="kpi-box"><small>双侧 p 值</small><strong class="${xt.p < 0.05 ? "pos" : "warn"}">${pFmt(xt.p)}</strong></div>
          <div class="kpi-box"><small>调整后 R²</small><strong class="accent">${fmt(primary.adjustedR2, 4)}</strong></div>
          <div class="kpi-box"><small>有效样本 N</small><strong>${primary.n}</strong></div>
        </div>
        <div>
          <div class="row between" style="margin-bottom:6px"><strong style="font-size:13px">表 2　基准回归三线表</strong><button type="button" class="btn small ghost" data-r="copy-latex">${icon("copy", 12)}复制 LaTeX</button></div>
          ${renderBaselineTable(suite)}
        </div>
        ${
          extraRows.length
            ? `<div>
                <strong style="font-size:13px;display:block;margin-bottom:6px">表 3　内生性、稳健性、异质性与机制检验汇总</strong>
                <div class="table-scroll"><table class="acad-table">
                  <thead><tr><th>检验项目</th><th>估计系数</th><th>标准误 / 统计量</th><th>N</th><th>诊断结论</th></tr></thead>
                  <tbody>${extraRows.map((r) => `<tr><td>${esc(r[0])}</td><td class="mono">${esc(r[1])}</td><td class="mono">${esc(r[2])}</td><td class="mono">${r[3]}</td><td style="text-align:left">${esc(r[4])}</td></tr>`).join("")}</tbody>
                </table></div>
              </div>`
            : ""
        }
        ${ex.errors?.length ? `<div class="notice warn">${ex.errors.map(esc).join("；")}</div>` : ""}
      </div>`;
    } else if (activeTab === "charts") {
      const forestItems = suite.columns.map((c) => ({
        label: c.label,
        coef: c.model.xTerm.coef,
        lo: c.model.xTerm.lo,
        hi: c.model.xTerm.hi,
        stars: c.model.xTerm.stars,
      }));
      if (ex.iv) forestItems.push({ label: "IV-2SLS", coef: ex.iv.stage2Term.coef, lo: ex.iv.stage2Term.lo, hi: ex.iv.stage2Term.hi, stars: ex.iv.stage2Term.stars });
      if (ex.lag) forestItems.push({ label: "滞后一期 L.X", coef: ex.lag.xTerm.coef, lo: ex.lag.xTerm.lo, hi: ex.lag.xTerm.hi, stars: ex.lag.xTerm.stars });
      if (ex.hetero) {
        forestItems.push({ label: ex.hetero.groupA.label.slice(0, 12), coef: ex.hetero.groupA.term.coef, lo: ex.hetero.groupA.term.lo, hi: ex.hetero.groupA.term.hi, stars: ex.hetero.groupA.term.stars });
        forestItems.push({ label: ex.hetero.groupB.label.slice(0, 12), coef: ex.hetero.groupB.term.coef, lo: ex.hetero.groupB.term.lo, hi: ex.hetero.groupB.term.hi, stars: ex.hetero.groupB.term.stars });
      }
      tabBody = `<div class="stack" style="gap:14px">
        <div class="figure-box"><div class="figure-head"><span>图 1　多模型核心系数对比与 95% 置信区间森林图</span></div>${U.plotForest(forestItems)}</div>
        ${
          ex.placebo
            ? `<div class="figure-box"><div class="figure-head"><span>图 2　安慰剂检验（160 次随机置换系数分布 vs 真实估计 β）</span><span class="pill pos">经验 p = ${pFmt(ex.placebo.empiricalP)}</span></div>${U.plotHistogram(ex.placebo.coefs, ex.placebo.trueCoef, { refLabel: "基准 β" })}</div>`
            : ""
        }
        <div class="figure-box"><div class="figure-head"><span>图 ${ex.placebo ? 3 : 2}　主规格样本散点（最多绘制 260 条）</span></div>${U.plotScatter(scatterSample(primary.points), { xLabel: d.x, yLabel: d.y, fittedLine:false })}</div>
      </div>`;
    } else if (activeTab === "paper") {
      tabBody = `<div class="stack" style="gap:12px">
        <div class="fr-paper-bar">
          <div class="segmented">
            <button type="button" data-pmode="preview" class="${paperMode === "preview" ? "on" : ""}">${icon("eye", 12)}排版预览</button>
            <button type="button" data-pmode="edit" class="${paperMode === "edit" ? "on" : ""}">${icon("edit", 12)}Markdown 编辑</button>
          </div>
          <div class="row" style="gap:5px">
            <button type="button" class="btn small accent" data-r="referee" ${refereeLoading ? "disabled" : ""}>${icon("stars", 13)}${refereeLoading ? "预审中…" : "审阅草稿"}</button>
            <button type="button" class="btn small" data-r="exp-word" data-tip="导出可直接用 Word/WPS 打开的三线表排版稿">${icon("file", 13)}Word</button>
            <button type="button" class="btn small" data-r="exp-tex" data-tip="导出 LaTeX booktabs 三线表">${icon("formula", 13)}LaTeX</button>
            <button type="button" class="btn small" data-r="replicate">复现数据</button>
            <button type="button" class="btn small" data-r="exp-stata" data-tip="导出 Stata (.do) 参考脚本">${icon("code", 13)}Stata .do</button>
            <button type="button" class="btn small" data-r="exp-dta" data-tip="导出 Stata 14–18 (.dta) 二进制数据文件">${icon("data", 13)}.dta</button>
            <button type="button" class="btn small primary" data-r="exp-md" data-tip="导出 Markdown 完整论文">${icon("download", 13)}MD</button>
          </div>
        </div>
        ${
          refereeReport
            ? `<div class="fr-agent-msg warn">
                <div class="fr-agent-head"><div class="row" style="gap:6px"><span>${icon("shield", 14)} 审稿意见</span>${refereeTelemetry ? `<span class="pill pos mono">${icon("bolt", 11)} ${refereeTelemetry.tokPerSec.toFixed(1)} t/s · ${refereeTelemetry.totalTokens} tok</span>` : ""}</div><button type="button" class="icon-btn" data-r="close-ref" aria-label="关闭预审意见">${icon("close", 13)}</button></div>
                <div class="chat-prose">${U.renderProse(refereeReport)}</div>
              </div>`
            : ""
        }
        ${
          paperMode === "preview"
            ? `<div class="fr-paper-preview">${U.renderProse(state.run.draft)}</div>`
            : `<textarea class="fr-draft-editor" id="fr-draft-ta" spellcheck="false">${esc(state.run.draft)}</textarea>`
        }
      </div>`;
    } else {
      const { descTable, vifBadges, corrTable } = renderDescTables(audit);
      tabBody = `<div class="stack" style="gap:14px">
        <div><strong style="font-size:13px;display:block;margin-bottom:6px">表 1　描述性统计</strong>${descTable}</div>
        <div><strong style="font-size:13px;display:block;margin-bottom:6px">方差膨胀因子（VIF）</strong><div class="row">${vifBadges}</div></div>
        <div><strong style="font-size:13px;display:block;margin-bottom:6px">Pearson 相关系数矩阵</strong>${corrTable}</div>
      </div>`;
    }

    return `<section class="panel stack" style="gap:14px">
      <div class="row between">
        <div class="segmented">
          ${[
            ["tables", "table", "三线表"],
            ["charts", "chartScatter", "学术图"],
            ["paper", "file", "论文与导出"],
            ["desc", "layers", "描述与相关"],
          ]
            .map(([k, ic, lb]) => `<button type="button" data-rtab="${k}" class="${activeTab === k ? "on" : ""}">${icon(ic, 13)}${lb}</button>`)
            .join("")}
        </div>
        <div class="row" style="gap:4px">
          <button type="button" class="btn small ghost" data-r="back-cp2">${icon("sliders", 13)}增删检验</button>
          <button type="button" class="icon-btn" data-r="back-design" data-tip="重新设定研究设计">${icon("reset", 14)}</button>
        </div>
      </div>
      ${tabBody}
    </section>`;
  }

  function renderSideRail() {
    const idxMap = { design: 0, checkpoint1: 1, checkpoint2: 2, done: 3 };
    const cur = idxMap[state.run.phase] ?? 0;

    return `<aside class="panel fr-side">
      <div class="panel-head">
        <h3>${icon("activity", 15)}研究进度</h3>
        <span class="pill ${cur === 3 ? "pos" : "accent"}">${cur + 1}/4</span>
      </div>
      <ol class="fr-steps">
        ${STAGES.map((st, i) => {
          const cls = i < cur ? "done" : i === cur ? "current" : "";
          return `<li class="fr-step ${cls}" data-jump="${st.id}">
            <span class="fr-stepdot">${i < cur ? "✓" : i + 1}</span>
            <div><strong>${st.title}</strong><small>${st.desc}</small></div>
          </li>`;
        }).join("")}
      </ol>
      <div class="fr-feed">
        <span class="small-text" style="font-weight:600;color:var(--ink)">实时进度汇报</span>
        ${
          state.run.log.length
            ? state.run.log
                .slice()
                .reverse()
                .slice(0, 8)
                .map((e) => `<div class="fr-feed-item"><time>${hhmm(e.at)}</time><span>${esc(e.msg)}</span></div>`)
                .join("")
            : '<p class="small-text">设定研究问题与变量后启动，科研助手将在每个关键节点向你汇报进度与数据需求。</p>'
        }
      </div>
    </aside>`;
  }

  function repaint() {
    if (!root?.isConnected) return;
    const extra = document.getElementById("top-extra");
    if (extra) {
      extra.innerHTML = `<span class="pill trunc" title="${esc(state.source.name)}">${esc(state.source.name)}</span>`;
    }
    const ph = state.run.phase;
    const main =
      ph === "design"
        ? renderDesignStage()
        : ph === "checkpoint1"
          ? renderCheckpoint1()
          : ph === "checkpoint2"
            ? renderCheckpoint2()
            : renderDoneStage();

    root.innerHTML = `<div class="fr-main">${formError ? `<div class="notice error" role="alert">${esc(formError)}</div>` : ""}<div data-sample-coverage>${coveragePanel()}</div>${main}</div>${renderSideRail()}`;
  }

  /* ==================== EVENTS ==================== */

  function onClick(e) {
    const jump = e.target.closest("[data-jump]");
    if (jump && root.contains(jump)) {
      const target = jump.dataset.jump;
      if (target === "design") { state.run.phase = "design"; repaint(); return; }
      if (target === "checkpoint1" && state.run.audit) { state.run.phase = "checkpoint1"; repaint(); return; }
      if (target === "checkpoint2" && state.run.baseline) { state.run.phase = "checkpoint2"; repaint(); return; }
      if (target === "done" && state.run.draft) { state.run.phase = "done"; repaint(); return; }
    }

    const btn = e.target.closest("button");
    if (!btn || !root.contains(btn) || btn.disabled) return;
    if (btn.dataset.rtab) { activeTab = btn.dataset.rtab; repaint(); return; }
    if (btn.dataset.pmode) { paperMode = btn.dataset.pmode; repaint(); return; }

    switch (btn.dataset.r) {
      case "repair-append": repairAppend(); break;
      case "preview": previewData = !previewData; repaint(); break;
      case "recommend-controls": recommendControls(); break;
      case "use-controls": {
        const d=state.design,m=d.controlMemo;
        if (!m || m.signature!==controlContext(d)) {repaint();break;}
        const picked=Array.from(root.querySelectorAll("[data-control-pick]:checked"),el=>el.value);
        const next=[...new Set([...d.controls,...picked])];
        if(next.length>15) {ctx.notify("当前估计最多可加入 15 个控制变量。");break;}
        d.controls=next;d.controlEvidence=m.items.filter(it=>picked.includes(it.field)).map(it=>({field:it.field,signature:m.signature,papers:m.papers.filter(p=>it.papers.includes(p.id))}));
        invalidateAfter("design");save();repaint();break;
      }
      case "ai-schema": runSemanticRecognition(); break;
      case "import": ctx.prepareResearch(); break;
      case "sample": initFresh({ kind: "sample", name: "上市公司研发与绩效面板（2018–2023）" }); repaint(); ctx.notify("已恢复内置面板研究样本"); break;
      case "start": runStage1Audit(); break;
      case "run-baseline": runStage2Baseline(); break;
      case "run-extras": runStage3ExtrasAndWrite(false); break;
      case "skip-extras": runStage3ExtrasAndWrite(true); break;
      case "back-design": state.run.phase = "design"; formError = ""; repaint(); break;
      case "back-cp1": state.run.phase = "checkpoint1"; formError = ""; repaint(); break;
      case "back-cp2": state.run.phase = "checkpoint2"; formError = ""; repaint(); break;
      case "referee": runRefereeReview(); break;
      case "close-ref": refereeReport = ""; repaint(); break;
      case "copy-latex": U.copyText(generateLatex()).then(() => ctx.notify("LaTeX 三线表已复制到剪贴板")); break;
      case "exp-md": U.download("Findex-实证研究论文.md", state.run.draft, "text/markdown;charset=utf-8"); ctx.notify("已导出 Markdown 论文"); break;
      case "exp-word": U.download("Findex-实证研究论文.doc", generateWordHtml(), "application/msword;charset=utf-8"); ctx.notify("已导出 Word 三线表排版稿"); break;
      case "exp-tex": U.download("Findex-Table2.tex", generateLatex(), "text/plain;charset=utf-8"); ctx.notify("已导出 LaTeX 三线表"); break;
      case "replicate": U.download("Findex-study.json", JSON.stringify({version:1, data:dataset, design:state.design, checks:Object.keys(state.run.extras || {}).filter(k => k !== "errors")}), "application/json"); break;
      case "exp-stata": U.download("Findex-replication.do", A.generateResearchCode(state.design, state.run.extras, FinData.stataNames(dataset.columns)), "text/plain;charset=utf-8"); ctx.notify("已导出 Stata 复现脚本"); break;
      case "exp-dta": if (globalThis.FinData) { U.download("Findex-dataset.dta", FinData.exportStataDTA(dataset), "application/octet-stream"); ctx.notify("已导出 Stata 18 (.dta) 数据文件"); } break;
    }
  }

  function onInput(e) {
    const t = e.target;
    if (t.hasAttribute("data-find-var")) {
      const query=t.value.trim().toLowerCase();
      root.querySelectorAll("[data-var-row]").forEach(row=>row.hidden=![row.cells[0],row.cells[1]].some(cell=>cell.textContent.toLowerCase().includes(query)));
      return;
    }
    if (t.id === "fr-draft-ta") {
      state.run.draft = t.value;
      save();
      return;
    }
    if (noteFields.has(t.dataset.dfield)) {
      state.design[t.dataset.dfield] = t.value;
      if(state.run.draft) {state.run.draft="";state.run.extras=null;}
      save();
    }
  }

  async function onChange(e) {
    const t = e.target;
    if (t.dataset.dfield) {
      const k = t.dataset.dfield;
      state.design[k] = t.value;
      if (noteFields.has(k)) {state.run.draft="";state.run.extras=null;save();return;}
      invalidateAfter(state.run.phase);
      if (k === "y" || k === "x") {
        state.design.controls = state.design.controls.filter((c) => c !== state.design.y && c !== state.design.x);
      }
      if (k === "idCol") {
        state.design.entityFE = Boolean(t.value);
        state.design.clusterCol = t.value;
        state.design.seType = t.value ? "cluster" : "hc1";
      }
      if (k === "timeCol") state.design.timeFE = Boolean(t.value);
      save();
      repaint();
      return;
    }
    if (t.hasAttribute("data-ctrl")) {
      state.design.controls = Array.from(root.querySelectorAll("[data-ctrl]:checked")).map((el) => el.value);
      invalidateAfter("design");
      root.querySelector(".notice.error[role=alert]")?.remove();
      const info=root.querySelector("[data-sample-coverage]");if(info) info.innerHTML=coveragePanel();
      save();
      return;
    }
    if (t.dataset.winsor !== undefined) {
      state.design.winsorPct = Number(t.dataset.winsor);
      invalidateAfter("checkpoint1");
      save();
      return;
    }
    if (t.dataset.fe) {
      state.design[t.dataset.fe] = t.checked;
      invalidateAfter("checkpoint1");
      save();
      return;
    }
    if (t.dataset.test) {
      state.design.tests[t.dataset.test] = t.checked;
      invalidateAfter("checkpoint2");
      save();
    }
  }

  let rendering=0;
  async function render(container, context) {
    const version=++rendering;
    ctx=context;
    const incoming=context.dataset, prompt=context.prompt?.trim();
    if(incoming) context.consumeDataset?.();
    if(prompt) context.consumePrompt?.();
    try {
      if(incoming) {
        if(incoming.kind==="sample-research") initFresh({kind:"sample",name:"上市公司研发与绩效面板（2018–2023）"});
        else {
          const entry=incoming.stored || await FinStore.fromDataset(incoming.name,incoming.data);
          const data=incoming.data || await FinStore.read(entry);
          if(version!==rendering || !container.isConnected) return;
          initFresh({kind:"stored",id:entry.id,name:entry.name,format:entry.format,synthetic:Boolean(incoming.synthetic || entry.meta?.synthetic)},data);
        }
        previewData=true;
      } else {
        if(!dataset) container.textContent="正在读取研究数据…";
        await load();
      }
      if(version!==rendering || !container.isConnected) return;
      if(prompt) { state.design.question=prompt.slice(0,240); state.run.phase="design"; save(); }
    } catch(e) {
      if(!container.isConnected || version!==rendering) return;
      container.innerHTML='<div class="notice error" role="alert">'+esc(e.message)+'</div><button type="button" class="btn" data-recover>选择研究数据</button>';
      container.querySelector("[data-recover]").onclick=context.prepareResearch;
      return;
    }
    root = document.createElement("div");
    root.className = "fr-root";
    root.addEventListener("click", onClick);
    root.addEventListener("input", onInput);
    root.addEventListener("change", onChange);
    container.replaceChildren(root);
    repaint();
  }

  globalThis.FinResearch = { render };
})();
