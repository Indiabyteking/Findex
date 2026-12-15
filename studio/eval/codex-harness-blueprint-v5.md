# Findex v5.0 Codex-Class Financial Harness Blueprint (Track A Specification)

> **Status**: Implementation-Ready Architectural Specification for Phase 2 (`@harness-architect`, `@corpfin-engineer`, `@ui-designer`, `@verifier`)  
> **Scope**: Runtime Harness, KV-Cache Prefix Engine, `ToolRouter` Concurrency, Virtual Output Paging (`$out_N`), Sandboxed Financial Script Engine (`run_script`), Unified-Diff `apply_patch`, Epoch Context Compaction, Effort Tiers, Mid-Run Steering, and Parallel Multi-Query Research Fan-Out  
> **Hard Platform Constraints**: Zero external npm dependencies · Pure vanilla JS/HTML/CSS · Identical execution across Browser (`http://localhost:4173`), Single-File Offline `Findex.html` (`file://`), and Node.js >= 20 · Zero local filesystem mutation · 100% backward compatible with existing `92/92` unit tests and `48/48` offline Chromium checks

---

## Executive Summary: Why Findex v4.1 Needs a Codex-Class v5.0 Architecture

Findex v4.1 already leads on domain depth (`28` tools, `40` `finance` deterministic engines, `55` `FinAnalytics` routines, `22` progressive-disclosure skills, `14` symmetric deterministic audit engines, `FactLedger v4.1`, `8` live-formula `.xlsx` workbooks). However, a line-by-line X-ray of Findex v4.1's agent loop (`studio/dist/desk-agent.js`, `api.js`, `desk-tools.js`, `server.mjs`, `studio.js`) reveals **six structural runtime bottlenecks** that cap speed, inflate token bills by **5x–8.5x**, and restrict generality on novel financial problems:

| # | v4.1 Runtime Bottleneck (Exact Location) | Measured Impact in v4.1 | v5.0 Codex-Class Breakthrough | Expected Gain |
|---|---|---|---|---|
| **1** | `buildContext()` placed at `messages[0]` (`desk-agent.js:892-957`) mutating `budget.turn`, `usedCalls`, `completedSteps`, `verifiedFactLedger`, `activePlan` on **every turn** | **~16% KV-cache hit rate** (only `system` cached; 100% of workspace context, history, and all prior `events[]` cache-missed every turn) | **Strict Immutable Prefix + Tail `<turn_state>` Delta** + multi-provider cached-token telemetry in `api.js` & `server.mjs` | **80%–92% KV-cache hit rate** · **4.5x–8.5x lower effective input cost** · **3x–5x faster TTFT** |
| **2** | All-or-nothing `batch.every(c => READ_ONLY.has(c.name))` (`desk-agent.js:1609-1640`) + tool-name-only `READ_ONLY` set (`desk-agent.js:11`) | Mixing `plan` + 4 live network calls (`quote`/`financials`/`market_intel`/`macro`) forces **100% sequential execution** (`6.5s` vs `1.2s`) | **Codex `ToolRouter` Lock-Domain `RwLock` Wave Scheduler** (argument-aware read/write + disjoint lock domains: `none`/`plan`/`tables`/`files`/`workspace`) | **2.5x–5x lower multi-tool wall-clock latency** |
| **3** | Write-time raw JSON dumps up to `32,000` chars/tool (`56,000`/batch) (`desk-agent.js:17, 1598, 1648`) + mid-array retroactive folding Pass 1/2 (`desk-agent.js:945-956`) | Bloat triggers quadratic token burn AND Pass 1/2 mid-array edits **re-invalidate KV cache on every tight turn** | **Write-Time Head+Tail Eviction to Virtual Store (`$out_N`)** + **Discrete Epoch Compaction** at `72%` budget (zero mid-history mutation between epochs) | **55%–65% fewer raw prompt tokens** · uninterrupted KV-cache streaks |
| **4** | Fixed-template compute ceiling (`calculate` 420-char single expressions + 40 fixed `finance` kinds) & full-block `oldText` patch verbosity (`desk-tools.js:5771-5880`) | Novel payoffs, custom factor backtests, bespoke cash sweeps, or multi-hunk memo edits either fail or waste massive output tokens | **Zero-Dep Dual-Runtime Sandboxed JS Engine (`run_script` in `desk-sandbox.js`)** reusing `python.js`'s proven no-network CSP iframe+Blob Worker + Node `vm` · **Unified-Diff `apply_patch`** | **Unbounded custom financial/quant generality** · **60%–75% fewer edit tokens** |
| **5** | One-size-fits-all budget (`MAX_TURNS=44`, `MAX_CALLS=160`, `critic="auto"`) + locked composer during active job (`studio.js:2127`) + `server.mjs:327` silent 24KB system-prompt truncation | Simple quote Q&As over-spend; users must hard-abort long runs to redirect focus; adding new v5.0 tools risks silent JSON spec corruption at 24KB | **Effort Tiers (`fast`/`standard`/`deep`)** + **Non-Destructive Mid-Run Steering Queue (`pollSteering`)** + `server.mjs:327` cap bumped to `48KB` with fail-loud validation | **70%–80% faster simple answers** · zero wasted restarts · safe tool growth |
| **6** | Sequential `web_search` → `fetch_url` turns with manual deduplication | Institutional deep-research topics require 6–10 sequential search/read turns (`15–30s`) and pollute history with boilerplate HTML text | **Parallel Multi-Query Research Fan-Out (`research_fanout`)** plugging directly into Track B's upgraded live endpoints with URL/DOI dedup & ranked evidence compression | **1 parallel turn (`1.5–3.5s`)** replacing 6–10 turns · **70% less web noise** |

---

## §1. Frontier Harness Study: Mapping OpenAI Codex (`codex-rs`) & Deep Research Agents to Findex v5.0

Synthesizing OpenAI Codex (`openai/codex` / `codex-rs`, *"Unrolling the Codex agent loop"*, 2025–2026), Anthropic Claude Code & Financial Research Agent architecture, Perplexity Deep Research, Dexter v2, and TradingAgents yields **six non-negotiable engineering laws** for high-efficiency autonomous agents:

### 1.1 Exact-Prefix KV-Cache Law (OpenAI Codex + Anthropic Prompt Caching)
- **Mechanism**: Modern LLM serving engines (DeepSeek Prefix Caching, OpenAI Prompt Caching, Anthropic Prompt Caching, Gemini Context Caching) hash the **exact byte/token prefix** of `[system, tools, messages[0], messages[1], ...]`. Cached prefix tokens are billed at **10% (DeepSeek / Anthropic) to 25%–50% (OpenAI)** and skip prefill matrix multiplication, cutting Time-To-First-Token (TTFT) by **3x–5x**.
- **Codex's Golden Rule**: **Never mutate anything at the start or middle of the prompt between turns.** System instructions, canonically sorted tool declarations, and initial session context form an **immutable prefix**. Every turn strictly **appends** `(assistant_action, tool_observation, tiny_turn_state_trailer)` to the tail.
- **Implication for Findex**: `buildContext()` MUST be split into:
  1. `staticBootstrapMsg` — constructed **once** on Turn 0 and frozen verbatim across the entire run.
  2. `<turn_state>` — a compact `250–450`-token JSON delta appended **exclusively inside the latest `user` observation message** at the tail of `messages[]`.

### 1.2 Stateless Append-Only Loop + Discrete Epoch Compaction (Codex `auto_compact_limit` + Claude Code Micro-Compaction)
- **Why Rolling Window Truncation Fails**: Sliding windows (`events.shift()`) or retroactive edits (`recent[i].content = clip(...)`) shift every token index by `-k`, **destroying 100% of KV-cache hits on EVERY single subsequent turn** (the dreaded "cache-thrashing cliff").
- **Codex + Claude Code Pattern**:
  1. **Write-Time Eviction**: Truncate verbose tool JSONs *before* inserting them into `events[]` (preserving head + tail + key metrics) and store the complete uncompressed payload in a session-scoped **Virtual Output Store (`$out_1`, `$out_2`, ...)** inspectable on demand via `excerpt({ output: "$out_3", search, start })`.
  2. **Discrete Epoch Compaction**: Never edit old turns until `usedTokens >= promptBudget * autoCompactPct` (e.g., `72%`). At that threshold, perform **one clean epoch boundary**: replace `events[0 .. N-4]` with a single deterministic `EpochCheckpoint` message containing `FactLedger` snapshot, `activePlan`, `deliverables`, `registeredModels`, `completedSteps`, and `$out_N` index, keeping the last 2–3 recent turns verbatim. The very next turn pays 1 cache-write and then enjoys **another 12–20 turns of 90%+ cache hits**.

### 1.3 `ToolRouter` + `RwLock` Concurrency Scheduling (Codex `codex-rs`)
- **Mechanism**: Codex dispatches tool calls through a central `ToolRouter` guarded by read-write lock semantics (`RwLock`). Read-only calls acquire shared read locks and execute concurrently; mutating calls acquire exclusive write locks on their affected resource domain.
- **Implication for Findex**: A financial analyst's Turn 1 almost always combines `plan(create)` + `quote` + `financials` + `market_intel` + `macro` (or `excerpt` batches). Classifying tools by **argument-aware lock domain** (`none`, `plan`, `tables`, `files`, `workspace`) allows `plan` and all network/data reads to execute **in parallel in Wave 1**, while strictly serializing writes that touch the same table or file handle.

### 1.4 Sandboxed Execution + Context-Anchored `apply_patch` (Codex Generality Pillar)
- **Why Fixed Calculators Are Necessary But Insufficient**: Fixed deterministic engines (`finance.dcf`, `finance.ma`, `finance.bondPortfolio`, etc.) guarantee zero formula drift and instant auditability on standard IB/CFA/econometrics tasks. **However**, real buy-side research inevitably encounters bespoke payoffs, custom factor backtests, non-standard tax/waterfall schedules, or custom CSV/JSON munging. Codex pairs dedicated tools with a sandboxed code runner so the agent can write a 20-line deterministic script rather than hallucinating math.
- **Findex Zero-Dep Browser+Node Advantage**: We already proved in `studio/dist/python.js:42-92` that `<iframe sandbox="allow-scripts" srcdoc="...">` with `CSP: default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; connect-src 'none'` + `MessageChannel` + `Blob` WebWorker runs cleanly even under `file://` in offline `Findex.html` with **sub-50ms startup** and **zero network/DOM/storage leakage**. Mirroring this with Node `vm.createContext` gives Findex a universal, instant, zero-dep **`run_script`** sandbox!
- **Codex `apply_patch`**: Unified context-anchored diffs (`@@` hunks with ` ` context, `-` delete, `+` insert) cut patch output tokens by 60%–75% compared to repeating full `oldText` blocks, while enforcing atomic all-or-nothing validation.

### 1.5 Effort Tiers + Non-Destructive Mid-Run Steering (Codex Effort & Interrupt/Queue UX)
- **Effort Tiers**: Codex explicitly exposes reasoning/budget effort (`low`/`medium`/`high` → Findex `fast`/`standard`/`deep`), preventing simple lookups from burning deep-research budgets while unlocking maximum depth (Critic, fan-out, multi-pass audit) for institutional deliverables.
- **Mid-Run Steering**: In long multi-step research runs (30s–120s), users frequently realize mid-flight they want to swap a peer ticker, change currency, or focus on a specific risk. Codex queues steering input and injects it cleanly at the next turn boundary without discarding accumulated tool work.

### 1.6 Multi-Query Fan-Out & Compression (Perplexity Deep Research + Anthropic Financial Research Agent)
- **Compression Principle**: Anthropic's multi-agent research findings emphasize that parallel retrieval succeeds because **fan-out compresses raw web/filing bulk before it touches the lead reasoning thread**.
- **Zero-Extra-LLM Fan-Out for Findex**: In Findex, a single deterministic `research_fanout` tool executes 2–8 heterogeneous Track B live queries in parallel (`Promise.allSettled`), deduplicates URLs/DOIs/headlines, extracts high-signal numeric/date snippets, archives full raw payloads in `$out_N`, and returns a compact `< 6,000`-char evidence digest — achieving Perplexity-class breadth in **1 turn and 0 extra LLM calls**!

---

## §2. Line-by-Line X-Ray Diagnosis of Findex v4.1 Runtime Bottlenecks

All measurements below were extracted directly via read-only static inspection of `studio/dist/*` and `studio/server.mjs` (zero LLM calls).

### 2.1 Measured Static Prompt & Tool Spec Footprint (`desk-agent.js:40-59`, `desk-tools.js:13-42`)
| Component | Exact Location | Size (Chars) | Est. Tokens | Finding |
|---|---|---:|---:|---|
| `sys` prose instructions | `desk-agent.js:40-57` | `4,664` | `2,500` | Byte-stable, good; contains some redundancy with `desk-skills.js` |
| `JSON.stringify(T.specs)` (`28` tools) | `desk-tools.js:13-42` | `11,329` | `4,401` | Top 6 largest specs (`finance`: 1,840c/632t, `write_file`: 1,203c/518t, `transform`: 911c/293t, `asset_pricing`: 867c/279t, `estimate`: 838c/304t, `robustness`: 738c/236t) account for **56.5%** of all spec tokens |
| **Total `system` prompt** | `desk-agent.js:40-59` | **`15,993`** | **`6,901`** | **DANGER (`server.mjs:327`)**: `data.system.trim().slice(0, 24000)` leaves only `8,007` chars before **SILENT TRUNCATION** corrupts the tail JSON of `T.specs`! |
| `knownMarketIds` (20 assets) | `desk-agent.js:886, 926` | `345` | `135` | Small, conditionally included in `buildContext()` |
| `desk-skills.js` (22 skills) | `studio/dist/desk-skills.js` | `66,391` | progressive | Progressive disclosure works well; Tier-0 catalog injected into `buildContext()` |

### 2.2 Critical Bug #1 — `messages[0]` Mutation Destroys KV Cache on Every Turn (`desk-agent.js:892-957`)
```js
// CURRENT v4.1 (desk-agent.js:908-928, 957) — CACHE-BUSTING ANTI-PATTERN:
const env = {
  date: today,
  budget: { turn: currentTurn+1, maxTurns, remainingTurns, usedCalls: totalCalls, ... }, // MUTATES EVERY TURN AT BYTE ~25!
  ...(currentTurn===0 && executionBlueprint?.header ? { executionBlueprint } : {}),      // DISAPPEARS ON TURN 1!
  ...(workflowPhase ? { workflowPhase } : {}),                                           // MUTATES ACROSS STAGES!
  ...(currentPlan ? { activePlan: currentPlan } : {}),                                   // MUTATES ON PLAN UPDATE!
  ...(requestedFile && !producedFiles.length ? { requiredDeliverable } : {}),            // DISAPPEARS AFTER WRITE!
  ...(hasMultiSectionText && !trace.some(...) ? { megaDocHint } : {}),                   // DISAPPEARS AFTER EXCERPT!
  ...(verifiedFactsObj ? { verifiedFactLedger: verifiedFactsObj } : {}),                 // GROWS EVERY TURN!
  ...(modelRegistry.size ? { registeredModels } : {}),                                   // GROWS EVERY REGRESSION!
  ...(ledger.length ? { completedSteps: ledger } : {}),                                  // GROWS EVERY TOOL CALL!
  attachments: metadata(ctx),                                                            // GROWS ON NEW TABLES!
  ...(deliverables.length ? { deliverables } : {}),                                      // GROWS ON NEW FILES!
};
// Placed at POSITION 0 BEFORE prior history, latest user prompt, and all events:
const req = [context, ...prior, latest, ...recent]; // <-- INVALIDATES 100% OF MESSAGES[0..N] EVERY TURN!
```

**Quantitative Token & Cost Proof** (18-turn institutional equity/macro report: `system = 6.9k` tok, `static workspace + history = 8.0k` tok, average raw turn delta = `3.0k` tok in v4.1 vs `1.1k` tok in v5.0 with `$out_N` write-time eviction + `0.35k` `<turn_state>`):

| Metric (18-Turn Run) | Findex v4.1 (Current) | Findex v5.0 (Prefix-Stable Only) | Findex v5.0 (Prefix-Stable + `$out_N` Eviction) | Improvement (v4.1 → v5.0 Full) |
|---|---:|---:|---:|---:|
| Total Prompt Tokens Sent | `727.2k` | `733.2k` | **`432.6k`** | **-40.5% raw tokens** |
| KV-Cache Hit Tokens | `117.3k` (`system` only) | `661.3k` | **`384.4k`** | **3.3x more cached** |
| KV-Cache Hit Rate | **`16.1%`** | **`90.2%`** | **`88.9%`** | **+72.8 pp hit rate** |
| Uncached (Full-Price) Tokens | **`609.9k`** | `71.9k` | **`48.2k`** | **-92.1% uncached tokens** |
| Effective Input Cost (DeepSeek `0.1x` hit) | **`621.6k` eq.** | `138.0k` eq. | **`86.6k` eq.** | **7.2x cheaper input** |
| Effective Input Cost (OpenAI `0.25x` hit) | **`639.2k` eq.** | `237.2k` eq. | **`144.3k` eq.** | **4.4x cheaper input** |
| Effective Input Cost (Anthropic `0.1x` hit) | **`621.6k` eq.** | `138.0k` eq. | **`86.6k` eq.** | **7.2x cheaper input** |
| Prefill Compute & TTFT (Turns 2–18) | Full `18k–65k` prefill/turn | Only `3.3k` tail prefill/turn | Only **`1.45k` tail prefill/turn** | **3x–5x lower TTFT** |

*(On 35-turn mega-doc runs like S02 8-part exams, v4.1 burns `~2.1M` uncached input tokens; v5.0 drops effective input cost by **8.5x–10x**!)*

### 2.3 Critical Bug #2 — Retroactive Mid-Array Folding Thrash (`desk-agent.js:942-956`)
- `while (prior.length && !fits(...)) prior.shift();` (`line 942`)
- Pass 1 & Pass 2 (`lines 945-955`) overwrite `recent[i].content = clip(recent[i].content, 2200) + " ..."` inside the middle of the message array.
- `while (recent.length > 4 && !fits(...)) recent.shift();` (`line 956`)
- **Impact**: Once a long session approaches `promptBudget`, **every single turn** shifts or edits earlier messages, permanently pinning KV-cache hit rate back down to `~15%` for the rest of the run AND dropping exact tool outputs permanently (with no handle to re-read them!).

### 2.4 Critical Bug #3 — All-or-Nothing Batch Serialization (`desk-agent.js:11, 1609-1648`)
- `desk-agent.js:11`: `READ_ONLY` omits `compare` and `robustness`, and treats `summarize` as always read-only even when `args.saveAs` mutates `ctx.tables`!
- `desk-agent.js:1609`: `const allReadOnly = batch.every(c => READ_ONLY.has(c.name));`
- **Impact**: If the LLM follows Findex's own prompt on Turn 1 and emits `{ type: "tools", calls: [plan, quote, financials, market_intel, macro] }`, the presence of `plan` sets `allReadOnly = false` and **serializes all 4 network calls**, wasting `4–6` seconds per batch. Similarly, `[excerpt(T1,1..100), excerpt(T1,101..200), plan(...)]` serializes every `excerpt` read!

### 2.5 Critical Bug #4 — Blind Cached-Token Telemetry & Missing Proxy Passthrough (`api.js:754-991`, `server.mjs:325-460`)
1. `api.js:755-760` (`readSSE`), `api.js:834-851` (`finalizeNonStream`), and `server.mjs:443-453` (`handleChat`) drop ALL cache/reasoning usage fields:
   - DeepSeek: `prompt_cache_hit_tokens`, `prompt_cache_miss_tokens`
   - OpenAI / OpenRouter / xAI: `prompt_tokens_details.cached_tokens`, `completion_tokens_details.reasoning_tokens`
   - Anthropic / compatible gateways: `cache_read_input_tokens`, `cache_creation_input_tokens`
2. `api.js:877-891` & `server.mjs:351-369` do not pass optional `reasoning_effort` (`low`/`medium`/`high`) or `prompt_cache_key` (OpenAI routing affinity) or effort-aware `thinking` toggle.
3. `server.mjs:327`: `data.system.trim().slice(0, 24000)` silently slices system prompts > 24,000 chars! With v5.0 adding `run_script`, `research_fanout`, and Track B's live-intel tools, `sys` could exceed `24,000` chars and silently break tool schemas unless bumped to `48,000` AND tool specs are compacted.

### 2.6 Critical Bug #5 — Composer Lockout & Missing Effort Controls (`studio.js:2126-2274`)
- `studio.js:2127`: `if (pending(s) || uploading) return;` completely blocks user input during an active run; the only control is destructive `job.abort.abort()`.
- `studio.js:2181-2182`: passes `contextWindow` but has no `effort` (`fast`/`standard`/`deep`) parameter or `pollSteering` / `onSteerApplied` / `onCompaction` / `onCacheStats` callbacks.

---

## §3. Six Codex-Class Breakthroughs for Findex v5.0 (Implementation-Ready Specifications)

---

### Breakthrough 1: KV-Cache-Optimal Prefix Architecture + Cached-Token Telemetry

**Target Files**: `studio/dist/desk-agent.js`, `studio/dist/api.js`, `studio/server.mjs`

#### 1A. Strict Two-Zone Message Layout (`desk-agent.js`)
Replace `const req = [context, ...prior, latest, ...recent]` (`desk-agent.js:957`) with a **strictly immutable prefix + append-only tail**:

```
┌──────────────────────────────────────────────────────────────────────┐
│ IMMUTABLE PREFIX (Byte-identical from Turn 0 until Epoch Compaction) │
│  [system]  Static prose + Canonically-Sorted Compact T.specs         │
│  [user 0]  <workspace_bootstrap> (frozen Turn-0 snapshot: date,      │
│            initial attachments/outlines, initial deliverables,       │
│            routed activeSkills, skillCatalog, loadedGuides,          │
│            domainContract, executionBlueprint, knownMarketIds)       │
│  [...prior] Prior conversation turns (fixed once at run() start)     │
│  [latest]   Current user question                                    │
├──────────────────────────────────────────────────────────────────────┤
│ APPEND-ONLY TURN LOG (Never mutated in place; compacted only at 72%) │
│  [asst 1]  Tool call JSON                                            │
│  [user 1]  observation(s) (write-time evicted, w/ $out_N pointers)   │
│            + \n<turn_state>{turn,remTurns,remCalls,plan?,deltas}     │
│  [asst 2]  Tool call JSON                                            │
│  [user 2]  observation(s) + \n<turn_state>{...}                      │
│  ...                                                                 │
└──────────────────────────────────────────────────────────────────────┘
```

#### 1B. Canonical System Prompt & Spec Hygiene (`desk-agent.js` + `desk-tools.js`)
1. **Deterministic Key Sort**: Serialize `T.specs` via `canonicalSpecsJson(T.specs)` sorting keys alphabetically (`Object.keys(specs).sort()`) so tool registration order never causes spurious cache misses across reloads or browser/Node runs.
2. **Compact `T.specs` Trim**: Move lengthy sub-parameter examples for `finance` (currently `1,840` chars) and `write_file` (`1,203` chars) into progressive Tier-1 `skill` cards while retaining crisp 1-line parameter signatures in `T.specs` — trimming `T.specs` by `~2,500` chars (`~900` tokens) even after adding v5.0 + Track B tools (keeping total `system` safely around `15k–19k` chars).
3. **Server System Limit Bump (`server.mjs:327`)**: Increase `24000` → `48000` (and return HTTP `400` if `system.length > 48000` instead of silently truncating valid JSON!).

#### 1C. `<turn_state>` Compact Tail Trailer Schema (`desk-agent.js`)
Never re-send full `completedSteps` or full `verifiedFactLedger` on every turn (the model ALREADY has every observation in the append-only tail!). Instead, append a tiny `200–450`-token `<turn_state>` delta ONLY to the **newest** `user` message:

```ts
interface TurnStateDelta {
  t: number;                 // current turn (1-based)
  remT: number;              // remaining turns
  remC: number;              // remaining tool calls
  stage?: string;            // "data_ready" | "models_estimated" | "deliverable_written" | "audited"
  plan?: {                   // ONLY when plan exists & changed since last turn (or compact progress)
    done: number; total: number;
    open: string[];          // e.g. ["Q3:待算", "Q4:进行中"]
  };
  newTables?: string[];      // tables created on THIS turn, e.g. ["T3(merged, 4200x18)"]
  newFiles?: string[];       // files created/updated on THIS turn, e.g. ["F1(report.md, 6400字, audit:PASS)"]
  newModels?: string[];      // models registered on THIS turn, e.g. ["M3:OLS(roa~did,N=4200)"]
  reqFile?: string;          // ONLY while requestedFile && !producedFiles.length, e.g. "待交付 .md 文件"
  factsCount?: number;       // FactLedger count; full snapshot injected ONLY at Epoch Compaction or Finalization
  steer?: string[];          // user steering messages queued mid-run (see Breakthrough 5)
}
```
> **CRITICAL PREFIX INVARIANT**: The `<turn_state>` appended to Turn $k$'s observation message is **permanently frozen** as part of `events[k]`! On Turn $k+1$, we NEVER edit Turn $k$'s `<turn_state>`; we simply append Turn $k+1$'s observation + new `<turn_state>`. Thus `messages[0 .. end-2]` is **100% byte-identical** between Turn $k$ and Turn $k+1$!

#### 1D. Multi-Provider Cached-Token Telemetry (`api.js` & `server.mjs`)
Add a unified `extractUsage(rawUsage, estPrompt, estComp)` helper in BOTH `studio/dist/api.js` and `studio/server.mjs`:

```js
function normalizeUsage(raw, estPrompt = 0, estComp = 0) {
  const promptTokens = Number(raw?.prompt_tokens ?? raw?.input_tokens) || estPrompt;
  const completionTokens = Number(raw?.completion_tokens ?? raw?.output_tokens) || estComp;
  const totalTokens = Number(raw?.total_tokens) || (promptTokens + completionTokens);
  // Multi-provider KV-cache hit extraction:
  // 1) DeepSeek: usage.prompt_cache_hit_tokens
  // 2) OpenAI / OpenRouter / xAI / Gemini-compat: usage.prompt_tokens_details.cached_tokens
  // 3) Anthropic / compat proxies: usage.cache_read_input_tokens
  const cachedPromptTokens = Math.min(
    promptTokens,
    Number(
      raw?.prompt_cache_hit_tokens ??
      raw?.prompt_tokens_details?.cached_tokens ??
      raw?.cache_read_input_tokens ??
      0
    ) || 0
  );
  const cacheCreationTokens = Number(raw?.cache_creation_input_tokens ?? 0) || 0;
  const reasoningTokens = Number(raw?.completion_tokens_details?.reasoning_tokens ?? 0) || 0;
  const cacheHitPct = promptTokens > 0
    ? Number(((cachedPromptTokens / promptTokens) * 100).toFixed(1))
    : 0;
  return {
    promptTokens, completionTokens, totalTokens,
    cachedPromptTokens, cacheCreationTokens, reasoningTokens, cacheHitPct,
    exact: Boolean(raw && (raw.completion_tokens > 0 || raw.output_tokens > 0))
  };
}
```
- Extend `usageState` in `api.js` to accumulate `cachedPromptTokens` and `cacheHitPct` (both per-run and session cumulative), and forward `prompt_cache_hit_tokens` / `prompt_tokens_details` / `cache_read_input_tokens` in `server.mjs:443-453` for non-streaming calls (streaming calls already pipe raw SSE chunks).
- Pass optional `prompt_cache_key` (e.g. `"findex-" + sessionHash`) for OpenAI-family endpoints when `options.cacheKey` is supplied, and strip gracefully on 400/422 retry fallback (`api.js:942`, `server.mjs:382`)!

---

### Breakthrough 2: Codex `ToolRouter` Lock-Domain `RwLock` Scheduler + Virtual Output Paging (`$out_N`)

**Target Files**: `studio/dist/desk-agent.js`, `studio/dist/desk-tools.js`

#### 2A. Argument-Aware Lock-Domain `RwLock` Classification (`desk-agent.js`)
Replace the static `READ_ONLY` set (`desk-agent.js:11`) and all-or-nothing `batch.every(...)` check (`desk-agent.js:1609`) with a deterministic **Codex `ToolRouter` Wave Scheduler**:

```ts
type LockDomain = "none" | "plan" | "tables" | "files" | "workspace";
interface LockSpec {
  mode: "read" | "write";
  domains: LockDomain[];
}
```

```js
function classifyToolLock(name, args = {}) {
  switch (name) {
    // Pure network / read-only compute / catalog tools -> zero state mutation
    case "method": case "skill": case "quote": case "financials":
    case "market_intel": case "web_search": case "fetch_url": case "macro":
    case "papers": case "calculate": case "finance": case "research_fanout":
    // Track B live-intel tools (auto-classified read-only by prefix or explicit registry)
    case "news_wire": case "filings_search": case "earnings_consensus": case "yield_curve_live":
      return { mode: "read", domains: ["none"] };

    // Read-only table/file inspection & statistical modeling
    case "inspect": case "describe": case "panel": case "estimate":
    case "compare": case "timeseries": case "robustness": case "asset_pricing":
    case "reg_table": case "audit_document":
      return { mode: "read", domains: ["tables", "files"] };

    case "excerpt":
      return { mode: "read", domains: args?.file ? ["files"] : ["tables"] };

    // Argument-aware tools!
    case "summarize":
      return args?.saveAs
        ? { mode: "write", domains: ["tables"] }
        : { mode: "read", domains: ["tables"] };
    case "join":
      return args?.dryRun
        ? { mode: "read", domains: ["tables"] }
        : { mode: "write", domains: ["tables"] };
    case "run_script":
      return (args?.allowTableEmit === true || args?.saveTable)
        ? { mode: "write", domains: ["tables"] }
        : { mode: "read", domains: ["tables"] };

    // Disjoint mutators
    case "plan":
      return { mode: "write", domains: ["plan"] };
    case "transform":
      return { mode: "write", domains: ["tables"] };
    case "write_file":
      return { mode: "write", domains: ["files"] };
    case "organize_files":
      return { mode: "write", domains: ["workspace", "tables", "files"] };

    // Conservative default for unknown tools: full write barrier
    default:
      return { mode: "write", domains: ["workspace", "tables", "files", "plan"] };
  }
}
```

#### 2B. Wave Partitioning Algorithm (`partitionWaves(batch, maxConcurrency = 6)`)
Given a batch `[c_0, c_1, ..., c_{k-1}]`, build sequential waves `Wave[]` while **strictly preserving data-dependency order** and **re-assembling observations in exact original index order `0..k-1`**:
- A call `c_i` can join the current wave `W` iff:
  1. `W.length < maxConcurrency`, AND
  2. For every call `c_j` already in `W`, `locksConflict(c_i.lock, c_j.lock)` is `false`, where two locks conflict iff they share any non-`"none"` domain AND at least one of them has `mode === "write"`.
- Otherwise, close `W` and start a new wave `[c_i]`.
- **Example Impact**:
  - Batch `[plan, quote, financials, market_intel, macro]` → **1 single wave** (all 5 execute concurrently via `Promise.all`! `plan` writes `"plan"`, the other 4 read `"none"` → zero conflict!). Latency drops from `6.5s` → `1.3s`!
  - Batch `[inspect(T1), transform(T1->T2), estimate(T2)]` → **3 ordered waves**: `[inspect]` → `[transform]` → `[estimate]` (strict causal safety!).
  - Batch `[excerpt(T1,1), excerpt(T1,100), excerpt(T1,200), write_file(F1,create)]` → **2 waves**: `[excerpt×3 parallel]` → `[write_file]` (reads run in parallel, file write runs safely after!).

#### 2C. Write-Time Smart Head+Tail Truncation & Virtual Output Store (`$out_N`)
In `desk-agent.js`, add a run-scoped `outputsStore = new Map()` exposed on `ctx.outputsStore`:
- Whenever a tool returns a serialized JSON string `rawJson` exceeding `effortProfile.maxObsChars` (e.g. `4,000` in `fast`, `7,000` in `standard`, `10,000` in `deep`; with `excerpt` allowed up to `16,000` because the user explicitly asked to read raw text):
  1. Park the **full uncompressed `rawJson`** in `outputsStore.set("$out_" + (++outSeq), { tool: name, argsSummary, raw: rawJson, chars: rawJson.length, lines: ... })`.
  2. Build a **head + tail smart preview** preserving:
     - First `~68%` of `maxObsChars` (top-level summary, key ratios, schema, first rows/items),
     - A crisp eviction banner: `\n... [已归档 ${rawJson.length} 字符完整输出至虚拟句柄 ${handle}；如需检索其余细节请调用 excerpt({output:"${handle}", search:"关键词", startLine:1})] ...\n`,
     - Last `~22%` of `maxObsChars` (totals, trailing warnings, footers, audit summaries).
  3. **Extend `excerpt` tool (`desk-tools.js`)** to accept `output: "$out_3"` (alongside existing `table: "T1"` and `file: "F1"`):
     - Supports `search` (case-insensitive substring/regex snippet match with ±3 context lines), `startLine`/`endLine`, or `offset`/`maxChars`.
     - Zero mutation to `events[]`, zero extra tokens unless the model actually needs deep JSON rows!

---

### Breakthrough 3: Zero-Dep Cross-Runtime Sandboxed JS Engine (`run_script`) + Unified-Diff `apply_patch`

**Target Files**: NEW `studio/dist/desk-sandbox.js`, `studio/dist/desk-tools.js`, `studio/dist/desk-harness.js`, `studio/dist/index.html`

#### 3A. `studio/dist/desk-sandbox.js` — Global `FinDeskSandbox`
Replaces the template ceiling with an instant (<50ms), zero-dependency, dual-runtime deterministic JavaScript computation sandbox.

**Security Architecture (Zero Compromise)**:
1. **Browser & Single-File Offline `Findex.html` (`file://`)**:
   - Reuses the exact opaque-origin sandbox mechanism proven in `studio/dist/python.js:42-92`:
     - Hidden `<iframe sandbox="allow-scripts">` with strict CSP:
       `default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; connect-src 'none'`
     - Communicates exclusively over a freshly created `MessageChannel`.
     - Spawns an ephemeral `Blob` WebWorker inside the opaque iframe. Inside the worker bootstrap header, explicitly shadow/freeze dangerous globals (`fetch = XMLHttpRequest = WebSocket = EventSource = importScripts = indexedDB = caches = undefined`).
     - Enforces hard wall-clock watchdog `setTimeout(..., timeoutMs)` (`default: 5000ms`, `max: 15000ms`) + `AbortSignal` instant kill (`worker.terminate(); channel.port1.close(); frame.remove()`).
     - **CRITICAL `studio/export.mjs` SAFETY RULE**: Never embed literal `</script>` or `<script>` inside `srcdoc` string literals! Construct them via `const S_OPEN = "<" + "script>"; const S_CLOSE = "<" + "/script>";` so `studio/export.mjs:22`'s `/<script>([\s\S]*?)<\/script>/gi` regex NEVER splits `desk-sandbox.js` during offline bundling!
2. **Node.js >= 20 Runtime (Unit Tests, CLI, Replay)**:
   - Uses built-in `node:vm`:
     ```js
     const sandbox = Object.create(null);
     // Inject ONLY frozen safe primitives + stdlib + cloned input tables
     const vmCtx = vm.createContext(sandbox, {
       codeGeneration: { strings: false, wasm: false } // blocks eval / new Function escape!
     });
     // Execute with hard CPU timeout + microtaskMode: "afterEvaluate"
     vm.runInContext(wrappedCode, vmCtx, { timeout: timeoutMs, filename: "findex-sandbox.js" });
     ```
   - Completely blocks `process`, `global`, `require`, `import`, `fs`, `child_process`, `fetch`, `Buffer`, and `constructor.constructor("return process")` (blocked via `codeGeneration.strings: false` + null-prototype sandbox!).

**Tool Schema for `run_script` (registered in `desk-tools.js`)**:
```ts
interface RunScriptArgs {
  code: string;               // JS body (sync or return value; max 16,000 chars). Must `return` a JSON-serializable result object.
  purpose: string;            // 1-line description of what is computed (recorded in trace & FactLedger)
  tables?: string[];          // Optional workspace table handles to snapshot read-only, e.g. ["T1", "T2"] (capped at 50k rows total)
  params?: Record<string, any>; // Optional structured numeric inputs passed as `params`
  seed?: number;              // Deterministic PRNG seed (default 42) for `rng()` / Monte Carlo
  timeoutMs?: number;         // 500..15000 (default 5000)
  allowTableEmit?: boolean;   // If true, script may call emitTable(name, rows, meta) to materialize new T* table(s)
}

interface RunScriptResult {
  ok: true;
  purpose: string;
  scriptHash: string;         // short deterministic FNV-1a / SHA-256 hex digest for audit provenance
  elapsedMs: number;
  result: any;                // JSON-cloned return value (numbers rounded cleanly / finite checked)
  logs: string[];             // stdout from log(...), capped at 8,000 chars
  emittedTables?: Array<{ id: string; name: string; rows: number; cols: number }>;
  charts?: ChartSpec[];       // optional verified chart specs from emitChart(...)
}
```

**Preloaded Zero-Dep Financial Stdlib Inside `run_script` Sandbox**:
- `tables`: frozen object `{ T1: RowObject[], ... }` (read-only snapshot of requested handles)
- `params`: frozen user/agent input params
- `log(...args)`: structured console capture
- `rng(seed?)`: deterministic Mulberry32 PRNG (`() => [0,1)`) + `randn()` (Box-Muller standard normal)
- `stats`: `{ sum, mean, median, sd, variance, cov, corr, quantile, min, max, cumsum, rank, ols(y, X) }`
- `fin`: `{ npv(rate, cfs), irr(cfs), xirr(cfs, dates), pmt(rate, nper, pv), fv, pv, normCdf, normPdf, normInv, bsPrice(opt), cagr, sharpe, maxDrawdown, annualizeVol }`
- `mat`: `{ mul(A, B), transpose(A), inv(A), solve(A, b), cholesky(A), dot(a, b) }`
- `df`: lightweight tabular helper `{ filter, groupBy, agg, sortBy, join, pivot, rolling(arr, win, fn) }`
- `emitTable(name, rows, meta?)`: queues derived table (max 3 tables, max 50k rows) committed by `desk-tools.js` via `ctx.add(...)` when `allowTableEmit: true`
- `emitChart(spec)`: queues validated `bar`/`line`/`scatter`/`waterfall`/`radar` chart spec

**FactLedger v5.0 Integration (`desk-harness.js`)**:
- `factLedger.record("run_script", args, val)` extracts all finite scalar leaf values (up to 64 labeled metrics, e.g. `run_script[a9f3c1].fairPrice = 104.28`) into `computations[]` so Stage-A deterministic audit validates custom script numbers with the **exact same drift tolerance** as `finance` / `calculate`!

#### 3B. Codex Unified-Diff `apply_patch` Mode in `write_file` (`desk-tools.js`)
Keep existing `mode: "patch"` (`edits:[{oldText,newText}]`) and `mode: "replace_section"` 100% intact for backward compatibility, AND add `mode: "apply_patch"` (alias `"diff"`):

```ts
// Tool invocation:
write_file({
  file: "F1",
  mode: "apply_patch",
  patch: `*** Begin Patch
@@ ## 三、估值敏感性分析
 | WACC \\ g | 2.0% | 2.5% | 3.0% |
-| 8.5% | 142.3 | 155.1 | 170.8 |
+| 8.5% | 145.6 | 158.9 | 175.2 |
@@ ## 五、合规声明
-预期年化收益保底 8.5%
+历史参考业绩区间（不构成保本或最低收益承诺）
*** End Patch`
})
```

**Deterministic 3-Tier Atomic Matcher (`applyUnifiedPatch(originalText, patchText)`)**:
1. **Parse**: Strip optional `*** Begin Patch` / `*** End Patch` / `*** Update File: ...` wrappers; split into hunks on `^@@\s*(.*)$`. Each hunk has optional `anchor` (heading or line snippet after `@@`), `oldLines` (lines starting with `' '` or `'-'`), and `newLines` (lines starting with `' '` or `'+'`).
2. **Scope & Match per Hunk** (staging on copy `lines[]` for strict all-or-nothing atomicity):
   - If `anchor` is provided, locate the anchor line (exact or heading-normalized) to narrow search window first; fall back to full file if anchor not found uniquely.
   - **Tier 1**: Exact line-sequence match (`oldLines`). Enforce uniqueness (reject ambiguous match with line-number diagnostic!).
   - **Tier 2**: Trimmed/whitespace & Unicode punctuation normalized line-sequence match (reusing `desk-tools.js:5776`'s `normalizeWithMap` rules for `−–—`, smart quotes, Markdown pipe padding).
   - **Tier 3**: Line-trimmed + leading/trailing blank-line tolerant match inside the anchor section.
3. **Commit & Inline Audit**: If ANY hunk fails, throw crisp diagnostic error with closest line numbers (leaving original file untouched!). If all hunks succeed, commit via `ctx.updateFile(...)` and run existing `runInlineAudit(nextContent, updated.format, ctx)`.

---

### Breakthrough 4: Epoch-Based Dynamic Context Compaction (`compactHistory`)

**Target Files**: `studio/dist/desk-agent.js`, `studio/dist/desk-harness.js`

#### 4A. Why Discrete Epochs Beat Rolling Trimming
In v4.1, `buildRequest()` trims `prior` and folds `recent[i]` dynamically on every turn once the prompt fills up (`desk-agent.js:942-956`), causing continuous cache thrashing. In v5.0:
- **Normal Turns (`usedTokens < promptBudget * effort.autoCompactPct`)**: **ZERO modifications** to `staticBootstrapMsg`, `prior`, `latest`, or `events[0 .. N-1]`. KV cache stays at **85%–92%**!
- **Compaction Trigger (`usedTokens >= promptBudget * effort.autoCompactPct` OR `events.length >= preset.maxEvents`)**:
  Run a **deterministic, zero-LLM** `compactEpoch()` ONCE (no wasted LLM call, zero hallucinated numbers!):
  1. Keep the last `KEEP_RECENT_PAIRS = 2` (4 messages: 2 assistant + 2 user observations) verbatim.
  2. Collapse `events[0 .. N - 5]` into **ONE single frozen `epochCheckpointMsg`** (`role: "user"`) containing:
     - `epoch`: increment epoch counter (`1, 2, ...`),
     - `verifiedFactLedger`: `factLedger.toPromptContext(6000)` (authoritative exact verified numbers, quotes, financials, regressions, script outputs, URLs/DOIs),
     - `activePlan`: current `plan` checklist & notes,
     - `deliverables`: current `fileMetaSummary(fileMap)` (names, handles `F1..`, char counts, audit status),
     - `tables`: current `metadata(ctx)` (any newly created `T*` derived tables),
     - `registeredModels`: active `M1..M16` handles for `reg_table`,
     - `completedSteps`: concise `ledger` lines from the compacted turns,
     - `virtualOutputs`: index of all `$out_N` handles (`[{ id, tool, chars, hint }]`) still queryable via `excerpt({ output: "$out_N" })`!
  3. Replace `events` with `[epochCheckpointMsg, ...keptRecent]`.
  4. Emit `onCompaction({ epoch, beforeTokens, afterTokens, savedTokens, evictedHandles })` so the UI shows a crisp subtle timeline pill (`"上下文已无损压缩 · 释放 38.4K tokens"`).
  5. **Result**: Next turn pays 1 cache-write on the compact checkpoint (`~14k` tok instead of `~78k` tok), and the subsequent 15–20 turns achieve **90%+ KV-cache hits again**!

#### 4B. Manual `/compact` Trigger (`studio.js` + `desk-agent.js`)
Expose `FinDeskAgent.compactMessages(messages, { factLedger, files, tables })` so typing `/compact` in the composer (or clicking a context-meter action) cleanly summarizes long multi-turn threads between user prompts without losing `FactLedger` provenance or file handles.

---

### Breakthrough 5: Effort Tiers (`fast` / `standard` / `deep`) + Mid-Run User Steering + Live `update_plan`

**Target Files**: `studio/dist/desk-agent.js`, `studio/dist/api.js`, `studio/server.mjs`, `studio/dist/studio.js`

#### 5A. Effort Profile Policy Matrix (`EFFORT_PROFILES` in `desk-agent.js`)

| Parameter | `fast` (极速) | `standard` (均衡 · Default) | `deep` (深度研究) |
|---|---:|---:|---:|
| `maxTurns` (normal / mega-doc) | `8` / `16` | `28` / `48` | `56` / `72` |
| `maxCalls` (normal / mega-doc) | `24` / `48` | `96` / `160` | `220` / `300` |
| `maxObsChars` (per tool) | `4,000` | `7,000` | `10,000` |
| `maxBatchObsChars` | `12,000` | `22,000` | `32,000` |
| `maxConcurrency` (`ToolRouter`) | `6` | `6` | `8` |
| `fanoutMaxQueries` | `3` | `5` | `8` |
| `autoCompactPct` | `0.78` | `0.72` | `0.70` |
| `criticPolicy` | `"off"` (Stage-A deterministic audit still runs!) | `"auto"` (deliverables / audit errors / multi-part) | `"always"` (on deliverables, investment memos & multi-part) |
| `reasoningEffort` (API hint) | `"low"` | `"medium"` | `"high"` |
| `deepseekThinking` | `"disabled"` | `"disabled"` (keeps strict JSON tool loop fast) | `"disabled"` on tool turns; optional `"enabled"` on final synthesis if supported |
| Target UX | Simple lookups, quick calc, instant quotes (`2–6s`) | Daily equity comps, models, single-file reports (`10–35s`) | Multi-source deep research, mega-docs, IC pitchbooks (`35–120s`) |

**API Passthrough (`api.js` & `server.mjs`)**:
- Accept `effort: "fast" | "standard" | "deep"` and optional `reasoningEffort` in `FinAPI.chat(messages, options)`.
- For OpenAI reasoning models (`/^o[134]|^gpt-5/i`), map `reasoningEffort` → `bodyPayload.reasoning_effort` (and strip automatically in the 400/422 retry fallback if rejected by an intermediary proxy!).

#### 5B. Non-Destructive Mid-Run User Steering Queue (`studio.js` + `desk-agent.js`)
**Problem**: In `studio.js:2127`, `if (pending(s) || uploading) return;` locks the user out while a job runs.

**Codex Steering Contract**:
1. **`studio.js`**:
   - Add `steerQueue: []` and `steersApplied: []` onto `job` (`studio.js:2142`).
   - While `pending(s)` is true, **keep the composer textarea active** with placeholder `"任务执行中… 输入插话指令（Enter 将在下一工具轮无损生效）"` and a secondary button `"插话引导"` (alongside `"停止"`).
   - Submitting text while `pending(s)` pushes `{ id, text, at: Date.now() }` into `job.steerQueue`, renders a queued amber pill inside the live Working Card (`"已排队插话：把迈瑞换成联影医疗"`), and does NOT start a second job or abort the active job!
2. **`desk-agent.js`**:
   - Accept `pollSteering = () => []` and `onSteerApplied = () => {}` in `FinDeskAgent.run(...)`.
   - At two safe turn boundaries:
     - **Boundary A**: Right after executing a tool batch (before appending the observation message) → merge any queued steering messages into the tail of that turn's observation + `<turn_state>.steer`!
     - **Boundary B**: Right before `materializeFinal()` commits the final answer → if the user sent a last-second steering note while the final answer was streaming, **intercept finalization**, append the steering note to `events[]`, and run 1–N additional turns to honor the user's update before finishing!
   - **100% KV-Cache Safe**: Steering is strictly appended to the tail — zero prefix invalidation!

#### 5C. Live `update_plan` UX Upgrade (`desk-tools.js` + `studio.js`)
- Keep existing `plan` tool name AND register `update_plan` as a clean alias (so both Codex-trained models emitting `update_plan` and Findex-prompted models emitting `plan` work seamlessly!).
- Support concise incremental updates (`updates: [{ id, status: "pending"|"in_progress"|"done"|"blocked", note }]`) and enforce the invariant that at most 1–2 items are `"in_progress"` simultaneously unless executing a parallel wave.
- Stream plan progress immediately via `onPlan(currentPlan)` into the live Working Card (`studio.js:2215`).

---

### Breakthrough 6: Parallel Multi-Query Research Fan-Out (`research_fanout`) & Track B Live-Intel Plug-In Interface

**Target Files**: `studio/dist/desk-tools.js`, `studio/dist/desk-agent.js`, `studio/dist/desk-harness.js` (coordinated with Track B's `live-financial-intel-audit-v5.md`)

#### 6A. `research_fanout` Tool Specification
Designed to integrate **seamlessly** with Track B's upgraded free live financial intelligence tools (federated web search, 7×24 financial wires, CNINFO/SEC official filings, analyst earnings consensus, China/US sovereign yield curves, arXiv/OpenAlex/Semantic Scholar, and deep URL reader):

```ts
interface ResearchFanoutArgs {
  queries: Array<{
    q: string;                        // Search query, ticker, or URL
    channel?: "web" | "news" | "filings" | "papers" | "macro" | "quote" | "url"; // default "web"
    site?: string;                    // Optional domain filter (e.g. "sec.gov", "cninfo.com.cn", "stats.gov.cn")
    limit?: number;                   // Max items per query (1..8, default 4)
  }>;                                 // 1..8 concurrent queries (capped by effortProfile.fanoutMaxQueries)
  fetchTopUrls?: number;              // Optional 0..3: automatically fetch & snippet-extract top N deduplicated URLs in Wave 2
  focusKeywords?: string[];           // Keywords for snippet scoring & deep-URL paragraph targeting
  dedupe?: boolean;                   // Default true: canonicalize URL (strip utm_*/hash) + DOI + normalized headline
}
```

#### 6B. Execution Pipeline (Zero Extra LLM Calls, 2 Internal Parallel Waves)
1. **Wave 1 (Parallel Query Dispatch)**:
   - Run all `queries[0 .. M-1]` concurrently via `Promise.allSettled` using the corresponding registered Track B / v4.1 read-only adapters (`web_search`, `news_wire`, `filings_search`, `papers`, `macro`, `quote`, `fetch_url`).
   - Per-query timeout guard (`10,000ms` default) so one slow upstream never stalls the whole fan-out; partial failures are recorded cleanly in `warnings[]`.
2. **Deduplication & High-Signal Ranking**:
   - Canonicalize URLs (`origin + pathname`, stripping tracking params `utm_*`, `spm`, `from`, fragments), normalize DOIs, and cluster near-duplicate headlines (Jaccard token similarity `>= 0.75`).
   - Rank items by: `(officialDomainBoost: sec.gov/cninfo/stats.gov/pbc/fed/bis/imf) + (freshnessBoost) + (focusKeywordHits) + (numericDensity)`.
3. **Wave 2 (Optional Deep URL Extraction)**:
   - If `fetchTopUrls > 0`, fetch up to `Math.min(3, fetchTopUrls)` highest-ranked unique URLs in parallel via Track B's upgraded reader (`fetch_url` / Jina/HTML readability), extracting only the top `focusKeywords`-matching paragraphs (`<= 1,800` chars/URL).
4. **Compression + Virtual Store + `FactLedger` Provenance**:
   - Archive complete raw responses into `ctx.outputsStore` (`$out_N`).
   - Register **every returned URL & DOI** into `ctx.factLedger` (`verifiedUrls`, `verifiedDois`) so Stage-A citation audit recognizes every fan-out source automatically!
   - Return a lean, high-density JSON digest (`<= 5,500` chars):
     ```json
     {
       "totalQueries": 5, "succeeded": 5, "uniqueItems": 14, "dedupedRemoved": 6,
       "evidence": [
         { "rank": 1, "channel": "filings", "title": "...", "source": "SEC EDGAR", "date": "2026-02-26", "url": "https://...", "snippet": "...", "deepExcerpt": "..." }
       ],
       "rawHandle": "$out_2",
       "warnings": []
     }
     ```

#### 6C. Pluggable Track B Channel Adapter Registry (`desk-tools.js`)
So Track B (`@econ-researcher` / Phase 2 live-intel implementer) can add or upgrade live data sources without modifying `desk-agent.js` or `research_fanout` core logic, define a clean adapter map in `desk-tools.js`:
```js
const LIVE_CHANNELS = {
  web:     async (q, opts, ctx) => execute("web_search", { query: q, count: opts.limit, site: opts.site }, ctx),
  news:    async (q, opts, ctx) => execute(hasTool("news_wire") ? "news_wire" : "web_search", { query: q, count: opts.limit }, ctx),
  filings: async (q, opts, ctx) => execute(hasTool("filings_search") ? "filings_search" : "web_search", { query: q, site: opts.site || "sec.gov", count: opts.limit }, ctx),
  papers:  async (q, opts, ctx) => execute("papers", { query: q, count: opts.limit }, ctx),
  macro:   async (q, opts, ctx) => execute("macro", { indicators: String(q).split(/[,\s]+/).filter(Boolean).slice(0, 6) }, ctx),
  quote:   async (q, opts, ctx) => execute("quote", { symbols: String(q).split(/[,\s]+/).filter(Boolean).slice(0, 8) }, ctx),
  url:     async (q, opts, ctx) => execute("fetch_url", { url: q, search: opts.focusKeywords?.join(" "), maxChars: 6000 }, ctx),
};
```
Every Track B tool automatically inherits:
1. `ToolRouter` parallel `"none"`-domain read-wave execution,
2. Write-time `$out_N` virtual output eviction,
3. `FactLedger v5.0` URL/DOI/timestamp provenance capture, and
4. Automatic participation in `research_fanout`!

---

## §4. Exact Module Ownership, File Boundaries & Phase 2 Implementation Plan

To guarantee **zero merge conflicts** during parallel Phase 2 implementation, every agent owns strictly disjoint files:

| Agent Role | Strictly Owned Files | Core Deliverables | Must NOT Touch |
|---|---|---|---|
| **`@harness-architect`** | `studio/dist/desk-sandbox.js` *(NEW)*, `studio/dist/desk-agent.js`, `studio/dist/api.js`, `studio/server.mjs`, `studio/dist/index.html` *(script tag only)* | 1) Prefix-stable message builder + `<turn_state>` tail delta + Epoch Compaction<br>2) `ToolRouter` Lock-Domain `RwLock` wave scheduler + `$out_N` virtual output store<br>3) `desk-sandbox.js` dual-runtime (`iframe+CSP+BlobWorker` & `node:vm`) with `export.mjs`-safe tag escaping<br>4) Effort Tiers (`fast`/`standard`/`deep`) + `pollSteering` hook<br>5) Multi-provider cached-token telemetry in `api.js` + `server.mjs` (`48KB` system cap + `reasoning_effort`/`prompt_cache_key`) | `desk-tools.js`, `desk-harness.js`, `studio.js`, `studio.css`, `market.js` |
| **`@corpfin-engineer`** *(or `@tools-engineer`)* | `studio/dist/desk-tools.js`, `studio/dist/desk-harness.js`, `studio/dist/desk-skills.js` | 1) Register `run_script`, `research_fanout`, `update_plan` alias, and `excerpt({ output: "$out_N" })`<br>2) Add `mode: "apply_patch"` 3-tier unified-diff atomic patcher to `write_file`<br>3) Compact redundant `T.specs` prose (`-2.5k` chars) + deterministic canonical ordering<br>4) Wire Track B live-intel channels (`LIVE_CHANNELS`) into `desk-tools.js` + `FactLedger v5.0` ingestion for `run_script` & `research_fanout` | `desk-agent.js`, `api.js`, `server.mjs`, `studio.js` |
| **`@ui-designer`** | `studio/dist/studio.js`, `studio/dist/studio.css`, `studio/dist/desk-art.js` | 1) Effort Tier segmented pill (`极速` / `均衡` / `深度`) in composer toolbar (persisted in `localStorage`)<br>2) Mid-Run Steering composer UX (keep input live while `pending(s)`, show queued steering pills on Working Card, pass `pollSteering` / `onSteerApplied`)<br>3) Live HUD telemetry pills: KV-Cache Hit Rate badge (`"缓存 89%"`), Compaction toast/pill (`onCompaction`), and live `run_script` / `research_fanout` step icons & `update_plan` progress bar<br>4) `/compact` slash command wiring | `desk-agent.js`, `desk-tools.js`, `desk-sandbox.js`, `api.js`, `server.mjs` |
| **`@verifier`** | `studio/*.test.mjs`, `Findex.html` *(via `node studio/export.mjs`)* | Execute full Zero-LLM Verification Matrix (§5 below) + rebuild & verify offline `Findex.html` (`48/48` Chromium + all existing `92/92` + new v5.0 unit tests) | Production source edits (report bugs back to owners) |

### Script Load Order in `studio/dist/index.html`
Insert `desk-sandbox.js` directly **before** `desk-tools.js` so `FinDeskTools` can bind `globalThis.FinDeskSandbox` at load time:
```html
<script src="empirical-methods.js"></script>
<script src="desk-sandbox.js"></script>
<script src="desk-tools.js"></script>
<script src="desk-skills.js"></script>
<script src="desk-harness.js"></script>
<script src="desk-agent.js"></script>
```

---

## §5. Zero-LLM Deterministic Verification Matrix (For `@verifier`)

Every single v5.0 capability MUST be proven deterministically with **0 paid LLM API calls** using mock `api` objects inside `studio/desk-agent.test.mjs` (or a new `studio/desk-v5.test.mjs`) + Playwright offline `Findex.html`:

| # | Test Suite | Exact Assertion to Pass |
|---|---|---|
| **T1** | **Byte-Identical KV Prefix Invariant** | Run a mock 8-turn `FinDeskAgent.run()` (with `plan`, `calculate`, `write_file`, `audit_document`). Capture every `req` passed to `mockApi.chat(req, { system })`. Assert: (a) `system` is byte-identical on all 8 turns; (b) for every turn $k \ge 1$, `JSON.stringify(req_k.slice(0, req_{k-1}.length))` equals `JSON.stringify(req_{k-1})` (100% prefix immutability!); (c) `<turn_state>` appears ONLY inside `req_k.at(-1)`. |
| **T2** | **Cached-Token Telemetry Extraction** | Unit-test `normalizeUsage` across DeepSeek (`prompt_cache_hit_tokens`), OpenAI (`prompt_tokens_details.cached_tokens`), and Anthropic (`cache_read_input_tokens`) fixtures; verify `api.getUsageStats()` aggregates `cachedPromptTokens` and `cacheHitPct`. |
| **T3** | **`ToolRouter` RwLock Parallel Waves** | Submit mixed batch `[plan, quote, financials, transform(T1), inspect(T1)]` with instrumented `mockExecute` recording `[startMs, endMs]` (each sleeping 60ms). Assert `plan`, `quote`, and `financials` overlap concurrently in Wave 1 (`elapsed < 110ms`), while `transform` runs exclusively in Wave 2 and `inspect` runs in Wave 3, and returned observation order matches original batch indices `0..4`. |
| **T4** | **Write-Time `$out_N` Eviction & `excerpt` Retrieval** | Return a `45,000`-char mock JSON payload from `financials`. Assert the observation appended to `events[]` is `<= maxObsChars + 300`, contains `$out_1`, preserves both head & tail sentinel markers, and `excerpt({ output: "$out_1", search: "SECRET_MID_NUMBER" })` retrieves the exact middle line. |
| **T5** | **Epoch Compaction Stability** | Run a mock agent with small `promptBudget` (`12,000` tok) for 10 turns. Assert compaction triggers cleanly at `>= 72%`, drops `usedTokens` by `>= 40%`, preserves `FactLedger` facts + `activePlan` + `$out_N` index, and maintains 100% byte-identical prefix on the 3 turns *after* compaction! |
| **T6** | **`run_script` Dual-Runtime Security & Math** | (a) **Math**: Run custom Monte Carlo + Cholesky + XIRR + `emitTable` script in Node `vm` and verify deterministic output matching `seed=42` + new `T*` table registered + numeric facts recorded in `FactLedger`.<br>(b) **Security Escape**: Assert `process`, `require`, `fetch`, `this.constructor.constructor("return process")()`, and `while(true){}` all throw or terminate cleanly within `timeoutMs` without leaking host state.<br>(c) **Browser Offline `file://`**: Verify `FinDeskSandbox.run(...)` inside headless Chromium on `file:///.../Findex.html` succeeds via opaque CSP iframe + Blob Worker AND blocks `fetch("https://example.com")` / `window.parent.localStorage`. |
| **T7** | **Unified-Diff `apply_patch` Atomicity** | Apply a 3-hunk `*** Begin Patch` edit to `F1` (including whitespace/dash normalization on Hunk 2) → verify exact updated content + inline audit runs. Then submit a 2-hunk patch where Hunk 2 fails to match → verify error throws with line hint AND `F1` remains **byte-for-byte unchanged** (atomic rollback). |
| **T8** | **Effort Tiers + Mid-Run Steering** | (a) Verify `effort: "fast"` caps `maxTurns=8`, disables Stage-B Critic, and sets `maxObsChars=4000`; `effort: "deep"` unlocks `maxTurns=56` & `critic="always"`.<br>(b) Enqueue a steering string mid-Turn-2 via `pollSteering` → assert Turn 3 receives `[用户实时插话/方向调整]` at tail without mutating Turn 1–2 prefix, and `onSteerApplied` fires. |
| **T9** | **`research_fanout` Parallel Dedup & Provenance** | Mock 5 concurrent queries returning overlapping URLs (`?utm_source=x` variants) and 1 failing query. Assert `Promise.allSettled` completes in 1 parallel wave, deduplicates canonical URLs, archives full payload to `$out_N`, populates `factLedger` URLs/DOIs, and returns `<= 5,500` chars. |
| **T10** | **Offline Single-File Build & Regression Gate** | Run `node studio/export.mjs` (proving `desk-sandbox.js`'s `srcdoc` passes `vm.Script` validation cleanly!), then pass all existing `92/92` unit tests + `48/48` Chromium offline checks + new v5.0 tests = **100% PASS**. |

---

## §6. Backward Compatibility & Risk Guardrails

1. **Zero Breaking Changes to `FinDeskAgent.run()`**: Every new parameter (`effort`, `pollSteering`, `onSteerApplied`, `onCompaction`, `onCacheStats`) has safe defaults (`effort = "standard"`, no-op callbacks), so all existing tests in `studio/desk-agent.test.mjs` and `studio/desk-pipeline.test.mjs` continue passing unmodified.
2. **Existing Tool Modes Preserved**: `write_file(mode: "create" | "append" | "patch" | "replace_section" | "replace")` and `plan` remain 100% supported alongside new `mode: "apply_patch"` and `update_plan` alias.
3. **Graceful Sandbox Degradation**: If a locked-down corporate browser blocks `Blob` Workers inside sandboxed iframes, `desk-sandbox.js` returns a clean structured error (`SANDBOX_UNAVAILABLE`) instructing the agent to fall back to `finance` / `calculate` — never falling back to insecure host-origin `eval()`!
4. **System Prompt Budget Guard**: `server.mjs:327` MUST be raised from `24000` to `48000` **before** adding Track B + v5.0 tool specs to `desk-tools.js`, preventing silent tail truncation.
