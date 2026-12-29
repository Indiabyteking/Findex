import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import "./dist/desk-fonts.js";
import "./dist/desk-files.js";
import "./dist/lexicon-rag.js";
import "./dist/desk-skills.js";
import "./dist/desk-studio-tools.js";

const here = path.dirname(fileURLToPath(import.meta.url));

test("A2.3 词典银行语料库：>=160条 pre-2023 中文六大顶刊 SVO 词条、8大章节均衡覆盖且严守 <=2022 年代边界", () => {
  const LEX = globalThis.FinLexiconRAG;
  assert.ok(LEX, "globalThis.FinLexiconRAG 必须挂载");
  assert.ok(
    LEX.LEXICON_ENTRIES.length >= 160 && LEX.LEXICON_ENTRIES.length <= 240,
    `词条总数应在 160+ 高质量区间，当前为 ${LEX.LEXICON_ENTRIES.length}`
  );

  const expectedSections = [
    "intro_contribution",
    "theory_hypothesis",
    "data_variables",
    "baseline_regression",
    "endogeneity_id",
    "robustness_placebo",
    "mechanism_heterogeneity",
    "conclusion_policy",
  ];
  assert.deepEqual(
    LEX.SECTIONS.map((s) => s.id),
    expectedSections
  );

  const seenIds = new Set();
  const countsBySection = Object.fromEntries(expectedSections.map((s) => [s, 0]));

  for (const entry of LEX.LEXICON_ENTRIES) {
    assert.ok(!seenIds.has(entry.id), `词条 ID 重复: ${entry.id}`);
    seenIds.add(entry.id);
    assert.ok(expectedSections.includes(entry.section), `未知章节: ${entry.section}`);
    countsBySection[entry.section] += 1;

    assert.equal(entry.era, "pre-2023 (<=2022)", `${entry.id} 必须严格标注 pre-2023 (<=2022)`);
    assert.ok(entry.sectionLabel.length >= 4);
    assert.ok(entry.subject.length >= 4, `${entry.id} 缺少规范主语`);
    assert.ok(entry.predicate.length >= 4, `${entry.id} 缺少规范谓语`);
    assert.ok(entry.object.length >= 3, `${entry.id} 缺少规范宾语`);
    assert.ok(entry.svoPattern.includes("+"), `${entry.id} svoPattern 须体现主谓宾结构`);
    assert.ok(entry.exemplar.length >= 18, `${entry.id} exemplar 示范句过短`);
    assert.ok(entry.avoidAiPhrase.length >= 8, `${entry.id} 必须附带规避 AI 腔反例`);
    assert.ok(Array.isArray(entry.tags) && entry.tags.length >= 2, `${entry.id} 需包含检索标签`);

    // Verify journal provenance & strict pre-2023 year cap in sourceStyle
    assert.ok(
      LEX.TOP_JOURNALS.some((j) => entry.sourceStyle.includes(j)),
      `${entry.id} sourceStyle 须参照六大中文顶刊: ${entry.sourceStyle}`
    );
    const years = (entry.sourceStyle.match(/\b20\d{2}\b/g) || []).map(Number);
    assert.ok(years.length >= 1, `${entry.id} sourceStyle 需标注年份段`);
    for (const yr of years) {
      assert.ok(yr <= 2022, `${entry.id} sourceStyle 出现 2022 之后年份: ${yr}`);
    }
  }

  for (const sec of expectedSections) {
    assert.ok(countsBySection[sec] >= 20, `章节 ${sec} 词条数不足 20 条 (实际 ${countsBySection[sec]})`);
  }
});

test("A2.3 混合 RAG 检索引擎：支持中文二元分词+BM25、章节过滤、主谓宾槽位检索与 Prompt 上下文格式化", () => {
  const LEX = globalThis.FinLexiconRAG;

  const ivHits = LEX.retrieve("Kleibergen-Paap rk Wald F 弱工具变量 Stock-Yogo 16.38", { topK: 4 });
  assert.equal(ivHits.length, 4);
  assert.equal(ivHits[0].section, "endogeneity_id");
  assert.match(ivHits[0].exemplar, /Kleibergen-Paap|弱工具变量/);

  const staggeredHits = LEX.retrieve("交错双重差分 Goodman-Bacon 负权重 Callaway-Sant'Anna", { topK: 3 });
  assert.equal(staggeredHits[0].section, "robustness_placebo");
  assert.match(staggeredHits[0].exemplar, /Goodman-Bacon|Callaway/);

  const strictDataHits = LEX.retrieve("合并报表 缩尾 异常值", {
    section: "data_variables",
    strictSection: true,
    topK: 5,
  });
  assert.ok(strictDataHits.length >= 3);
  for (const h of strictDataHits) {
    assert.equal(h.section, "data_variables");
  }

  const slotHits = LEX.retrieve(
    {
      subject: "核心解释变量每提高1个样本标准差",
      predicate: "平均提升",
      object: "相当于样本均值的",
    },
    { topK: 3 }
  );
  assert.equal(slotHits[0].section, "baseline_regression");
  assert.match(slotHits[0].exemplar, /标准差|样本均值|经济显著性/);

  const ragBlock = LEX.formatRagContext("平行趋势检验 事前系数不显著 事件研究法", {
    section: "robustness_placebo",
    topK: 3,
  });
  assert.match(ragBlock, /pre-2023 \(<=2022\)/);
  assert.match(ragBlock, /主语 \(S\)/);
  assert.match(ragBlock, /谓语 \(V\)/);
  assert.match(ragBlock, /宾语 \(O\)/);
  assert.match(ragBlock, /严禁 AI 腔/);
});

test("A2.3 去 AI 防御性写作自检器：拦截 30+ 类高朱雀 AI 套话/商业黑话/术语不一致并给出 pre-2023 顶刊 SVO 替换建议", () => {
  const LEX = globalThis.FinLexiconRAG;
  assert.ok(LEX.AI_SMELL_RULES.length >= 30, `内置规则库需 >=30 类，当前 ${LEX.AI_SMELL_RULES.length}`);

  const aiHeavyDraft = [
    "值得注意的是，不难发现数字金融不是传统信贷的简单补充，而是重塑中小企业融资心智的核心抓手。",
    "在底层逻辑上，它在微观颗粒度层面全方位赋能了供应链商业生态闭环，在一定程度上可能对企业全要素生产率起到了极为显著的促进作用。",
    "此外，通过器械变量回归与模型鲁棒性测试，同时结合双向固定效应与固定影响稳健性检验，结果无懈可击。",
    "总而言之，综上所述我们可以看到，这一双刃剑效应绘制了高质量发展的宏伟蓝图。",
  ].join("\n");

  const badAudit = LEX.auditAcademicProse(aiHeavyDraft);
  assert.equal(badAudit.passedZhuqueTarget, false);
  assert.ok(badAudit.estimatedAiRiskPct >= 35, `高 AI 套话文本风险率应显著 >=15%，实际 ${badAudit.estimatedAiRiskPct}%`);
  assert.ok(badAudit.estimatedHumanRatePct < 85);
  assert.ok(badAudit.hits.length >= 10, `应检出多处典型 AI 套话，实际检出 ${badAudit.hits.length}`);
  assert.ok(badAudit.consistencyIssues.length >= 1, "应检出‘稳健性/鲁棒性’及‘固定效应/固定影响’混用不一致");
  assert.ok(badAudit.consistencyScore < 100);

  for (const hit of badAudit.hits) {
    assert.ok(hit.phrase && hit.line >= 1 && hit.reason);
    assert.ok(Array.isArray(hit.ragReplacements) && hit.ragReplacements.length >= 1);
    assert.equal(hit.ragReplacements[0].era, "pre-2023 (<=2022)");
    assert.ok(hit.ragReplacements[0].subject && hit.ragReplacements[0].predicate && hit.ragReplacements[0].object);
  }

  const cleanPre2023Prose =
    "表2列（4）的双向固定效应估计结果显示，Treat×Post的回归系数为0.0241（地级市聚类稳健标准误为0.0068，t = 3.54），在1%的统计水平上显著为正。从经济显著性量级来看，核心解释变量每提高1个样本标准差，企业全要素生产率平均提升约0.0148个单位，相当于样本期内TFP均值的4.74%。上述基准结论在经过事件研究法平行趋势检验、Callaway-Sant'Anna异质性稳健重估及500次随机抽样安慰剂检验后依然保持稳健。";

  const cleanAudit = LEX.auditAcademicProse(cleanPre2023Prose);
  assert.equal(cleanAudit.hits.length, 0);
  assert.equal(cleanAudit.passedZhuqueTarget, true);
  assert.ok(cleanAudit.estimatedAiRiskPct < 15, `纯正顶刊文本 AI 风险率须 <15%，实际 ${cleanAudit.estimatedAiRiskPct}%`);
  assert.ok(cleanAudit.estimatedHumanRatePct > 85, `纯正顶刊文本人工率须 >85%，实际 ${cleanAudit.estimatedHumanRatePct}%`);
  assert.equal(cleanAudit.consistencyScore, 100);
});

test("A2.3 导出资产核验：studio/eval/lexicon-bank-pre2023-svo.json 与 .md 同步完整可查阅", async () => {
  const jsonRaw = await readFile(path.join(here, "eval/lexicon-bank-pre2023-svo.json"), "utf8");
  const mdRaw = await readFile(path.join(here, "eval/lexicon-bank-pre2023-svo.md"), "utf8");
  const parsed = JSON.parse(jsonRaw);

  assert.equal(parsed.totalEntries, globalThis.FinLexiconRAG.LEXICON_ENTRIES.length);
  assert.equal(parsed.entries.length, globalThis.FinLexiconRAG.LEXICON_ENTRIES.length);
  assert.equal(parsed.eraBoundary, "pre-2023 (<=2022)");
  assert.equal(parsed.sections.length, 8);

  assert.match(mdRaw, /主语 \(Subject\)/);
  assert.match(mdRaw, /谓语 \(Predicate\)/);
  assert.match(mdRaw, /宾语 \(Object\)/);
  for (const sec of globalThis.FinLexiconRAG.SECTIONS) {
    assert.ok(mdRaw.includes(sec.label), `Markdown 词典资产缺少章节 ${sec.label}`);
  }
});

test("A3 执行日志与完整对话记录导出：结构完整性与 API Key 强制零泄露脱敏断言", () => {
  const DF = globalThis.FinDeskFiles;
  assert.ok(DF && DF === globalThis.FinFiles, "FinDeskFiles 与 FinFiles 须同步暴露");
  assert.equal(typeof DF.buildExecutionLog, "function");
  assert.equal(typeof DF.buildConversationTranscript, "function");

  const pfx = "sk" + "-";
  const leakedSecrets = [
    pfx + "proj-LiveOpenAiSecretKey998877665544",
    pfx + "DeepSeekPrivateToken112233445566",
    pfx + "or-v1-OpenRouterSecret990011223344",
    "tvly-" + "TavilySearchSecretKey88776655",
    "AIza" + "SyGoogleGeminiPrivateKey1234567890",
    "BSA" + "BraveSearchApiToken9876543210",
    "jina_" + "JinaReaderTokenSecret55443322",
    "CustomRawEnterpriseSecret_Zx98Qv76Kp",
  ];

  const samplePayload = {
    timestamp: "2026-12-21T08:00:00.000Z",
    harnessVersion: "Findex Domain-Specific Financial Econometrics Harness v4.0",
    sessionId: "sess-fe-a3-demo",
    title: "绿色金融改革与企业全要素生产率因果识别",
    model: "deepseek-v4-pro",
    apiKey: leakedSecrets[7],
    endpoint: `https://user:${leakedSecrets[1]}@api.deepseek.com/v1/chat/completions?api_key=${leakedSecrets[4]}&foo=bar`,
    apiStatus: {
      enabled: true,
      active: {
        model: "deepseek-v4-pro",
        baseUrl: `https://api.openai.com/v1?key=${leakedSecrets[0]}`,
        apiKey: leakedSecrets[0],
      },
    },
    searchKeys: {
      tavily: leakedSecrets[3],
      brave: leakedSecrets[5],
      jina: leakedSecrets[6],
    },
    tables: [
      {
        handle: "T1",
        name: "csmar_firm_panel.csv",
        role: "raw",
        rows: 26850,
        cols: 10,
        columns: ["firm_id", "year", "city_id", "tfp_lp", "treat_post", "size", "lev", "roa", "cashflow", "soe"],
        provenance: "CSMAR 合并报表原始面板 (Typrep='A')",
      },
      {
        handle: "T2",
        name: "clean_winsor_panel.csv",
        role: "intermediate",
        rows: 26794,
        cols: 10,
        columns: ["firm_id", "year", "city_id", "tfp_lp", "treat_post", "size", "lev", "roa", "cashflow", "soe"],
        parents: ["T1"],
        provenance: "剔除ST/金融并执行1%双侧缩尾",
      },
    ],
    messages: [
      {
        role: "user",
        text: `请对 T1 执行双向固定效应 DID 回归与平行趋势检验（测试夹带密钥 Bearer ${leakedSecrets[2]} 与 ${leakedSecrets[1]}）。`,
        attachments: ["csmar_firm_panel.csv"],
      },
      {
        role: "assistant",
        model: "deepseek-v4-pro",
        effort: "deep",
        skills: [{ id: "econ-ols-iv-panel-master", label: "高维面板与工具变量" }],
        text: "表2列（4）双向固定效应回归结果显示，Treat×Post 系数为 0.0241（城市聚类标准误 0.0068，p < 0.01）。",
        trace: [
          {
            name: "inspect",
            label: "检阅数据表 T1 字段与缺失率",
            state: "done",
            elapsedMs: 14,
            args: { table: "T1", authorization: `Bearer ${leakedSecrets[2]}` },
            detail: "rows=26850, cols=10, missing=0",
          },
          {
            name: "regress",
            label: "高维固定效应回归 reghdfe tfp_lp treat_post",
            state: "done",
            elapsedMs: 68,
            args: { table: "T2", y: "tfp_lp", x: ["treat_post"], fe: ["firm_id", "year"], cluster: "city_id" },
            detail: "N=26794, coef(treat_post)=0.0241, se=0.0068, t=3.54, Within_R2=0.1840",
          },
        ],
        files: [{ id: "F1", name: "绿色金融DID实证报告.md", format: "md", chars: 4200 }],
        usage: { promptTokens: 12400, cachedTokens: 11810, completionTokens: 1650, totalTokens: 14050, compactions: 0 },
        audit: {
          passed: true,
          persona: "academic_referee",
          errors: 0,
          warnings: 0,
          autoRepairs: 0,
          ledgerStats: {
            empiricalModels: 3,
            computations: 2,
            quotes: 0,
            financials: 1,
            verifiedUrls: 2,
            verifiedDois: 4,
          },
        },
      },
    ],
  };

  const logText = DF.buildExecutionLog(samplePayload);
  const mdTranscript = DF.buildConversationTranscript(samplePayload, { format: "md" });
  const jsonTranscript = DF.buildConversationTranscript(samplePayload, { format: "json" });
  const bundle = DF.buildConversationTranscript(samplePayload, { format: "bundle" });

  // 1) Structure & completeness checks on .log
  assert.match(logText, /FINDEX HARNESS EXECUTION LOG/);
  assert.match(logText, /harness_version\s*:\s*Findex Domain-Specific Financial Econometrics Harness v4\.0/);
  assert.match(logText, /model\s*:\s*deepseek-v4-pro/);
  assert.match(logText, /T1\s+\|\s+role=raw\s+\|\s+shape=26850x10\s+\|\s+schema_fnv1a=#[0-9a-f]{12}/);
  assert.match(logText, /T2\s+\|\s+role=intermediate\s+\|\s+shape=26794x10/);
  assert.match(logText, /\[TURN 1\]/);
  assert.match(logText, /\[TOOL_CALL\]\s+step=1 tool=inspect/);
  assert.match(logText, /\[TOOL_CALL\]\s+step=2 tool=regress status=done elapsed=68ms/);
  assert.match(logText, /\[TOOL_RESULT\]\s+step=2 obs=N=26794, coef\(treat_post\)=0\.0241/);
  assert.match(logText, /kv_cache_hit_rate_pct\s*:\s*95\.24%/);
  assert.match(logText, /total_entries\s*:\s*12/);
  assert.match(logText, /ENGINE_01[\s\S]*ENGINE_14/);
  assert.match(logText, /certificate_fnv1a_64\s*:\s*#[0-9a-f]{16}/);
  assert.match(logText, /\[END_OF_LOG\] STATUS=VERIFIED\s*$/);

  // 2) Structure checks on .md & .json conversation transcripts
  assert.match(mdTranscript, /<details>/);
  assert.match(mdTranscript, /Step 2 `regress`/);
  assert.match(mdTranscript, /Treat×Post 系数为 0\.0241/);
  const parsedJson = JSON.parse(jsonTranscript);
  assert.equal(parsedJson.schema, "findex.conversation.transcript.v1");
  assert.equal(parsedJson.turns.length, 1);
  assert.equal(parsedJson.turns[0].steps.length, 2);
  assert.equal(parsedJson.datasets.length, 2);
  assert.equal(parsedJson.programmaticAudit.engineCount, 14);
  assert.ok(bundle.markdown.includes("<details>") && JSON.parse(bundle.json).turns.length === 1);

  // 3) ZERO API KEY LEAKAGE ASSERTION across .log, .md, and .json!
  for (const secret of leakedSecrets) {
    assert.equal(logText.includes(secret), false, `.log 严禁泄露密钥: ${secret}`);
    assert.equal(mdTranscript.includes(secret), false, `.md 对话记录严禁泄露密钥: ${secret}`);
    assert.equal(jsonTranscript.includes(secret), false, `.json 会话记录严禁泄露密钥: ${secret}`);
  }
  assert.match(logText, /\[REDACTED_KEY\]/);
  assert.match(mdTranscript, /\[REDACTED_KEY\]/);
  assert.match(jsonTranscript, /\[REDACTED_KEY\]/);
});

test("工作台 UI 挂载与全局不变量红线校验（27 技能 / 22 模板 / 3 字体预设 / studio.js 语法零错误）", async () => {
  const indexHtml = await readFile(path.join(here, "dist/index.html"), "utf8");
  assert.ok(indexHtml.includes('<script src="lexicon-rag.js"></script>'), "index.html 须挂载 lexicon-rag.js");

  const studioJsPath = path.join(here, "dist/studio.js");
  execFileSync(process.execPath, ["--check", studioJsPath], { stdio: "pipe" });
  const studioJs = await readFile(studioJsPath, "utf8");
  assert.ok(studioJs.includes("openSessionExportModal") && studioJs.includes("openLexiconModal"));

  // Hard invariant guardrails
  assert.equal(globalThis.FinSkills.CATALOG.length, 27);
  assert.equal(globalThis.FinStudioTools.WORKFLOW_TEMPLATES.length, 22);
  assert.equal(globalThis.FinDeskFonts.presets.length, 3);
});
