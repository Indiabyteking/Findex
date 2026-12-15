/* The catalogue holds schema and a small sample. Row blocks live in IndexedDB. */
(() => {
  "use strict";
  const D = FinData;
  const blockSize = 2048;
  const textExtensions = /\.(csv|tsv|tab|txt)$/i;
  let connection;
  const memCatalog = new Map();
  const memBlocks = new Map();
  const useMemory = () => !globalThis.indexedDB && typeof window === "undefined";

  function db() {
    if (connection) return connection;
    connection = new Promise((resolve, reject) => {
      if (!globalThis.indexedDB) { reject(Error("当前浏览器无法使用本地数据库。请在本机工作台中打开。")); return; }
      const request = indexedDB.open("findex-research-data", 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("catalog", {keyPath:"id"});
        request.result.createObjectStore("blocks");
      };
      request.onsuccess = () => {
        const opened = request.result;
        opened.onversionchange = () => { opened.close(); connection = null; };
        resolve(opened);
      };
      request.onerror = () => reject(request.error);
    }).catch(error => { connection = null; throw error; });
    return connection;
  }

  async function access(store, mode, work) {
    if (useMemory()) {
      const api = store === "catalog"
        ? { get: id => ({ result: memCatalog.get(id) }), getAll: () => ({ result: [...memCatalog.values()] }), put: v => { memCatalog.set(v.id, structuredClone(v)); return {}; }, delete: id => { memCatalog.delete(id); return {}; } }
        : { get: k => ({ result: memBlocks.get(k[0] + "#" + k[1]) }), put: (v, k) => { memBlocks.set(k[0] + "#" + k[1], v); return {}; } };
      return work(api)?.result;
    }
    const conn = await db();
    return new Promise((resolve,reject) => {
      const tx = conn.transaction(store,mode);
      let request;
      tx.oncomplete = () => resolve(request?.result);
      tx.onerror = tx.onabort = () => reject(tx.error || request?.error || Error("本地数据事务未完成。"));
      try { request = work(tx.objectStore(store),tx); } catch (e) { tx.abort(); reject(e); }
    });
  }

  const meta = id => access("catalog","readonly",s => s.get(id));
  const block = (id,i) => access("blocks","readonly",s => s.get([id,i]));
  const range = id => IDBKeyRange.bound([id,0],[id,Number.MAX_SAFE_INTEGER]);
  async function remove(id,{draftOnly=false}={}) {
    if (useMemory()) {
      const cur = memCatalog.get(id);
      if (draftOnly && (!cur || cur.state === "saved")) return;
      memCatalog.delete(id);
      for (const k of [...memBlocks.keys()]) if (k.startsWith(id + "#")) memBlocks.delete(k);
      return;
    }
    const conn = await db();
    return new Promise((resolve,reject) => {
      const tx = conn.transaction(["catalog","blocks"],"readwrite");
      const catalog=tx.objectStore("catalog");
      function erase() {
        catalog.delete(id);
        tx.objectStore("blocks").delete(range(id));
      }
      if (draftOnly) {
        const req=catalog.get(id);
        req.onsuccess=()=>{ if(req.result && req.result.state!=="saved") erase(); };
      } else erase();
      tx.oncomplete = resolve;
      tx.onabort = tx.onerror = () => reject(tx.error);
    });
  }

  async function catalog() {
    const entries = await access("catalog","readonly",s => s.getAll());
    return entries.filter(e => e.state === "saved").sort((a,b) => b.created-a.created);
  }
  async function commit(entry) {
    if (useMemory()) {
      const cur = memCatalog.get(entry.id);
      if (!cur || cur.state === "writing") throw Error("预览已关闭，请重新生成处理结果。");
      const saved = { ...cur, state: "saved" };
      memCatalog.set(entry.id, saved);
      return saved;
    }
    const conn=await db();
    return new Promise((resolve,reject)=>{
      const tx=conn.transaction("catalog","readwrite"), catalog=tx.objectStore("catalog");
      const request=catalog.get(entry.id);
      let saved;
      request.onsuccess=()=>{
        if (!request.result || request.result.state==="writing") { tx.abort();return; }
        saved={...request.result,state:"saved"};
        catalog.put(saved);
      };
      tx.oncomplete=()=>resolve(saved);
      tx.onabort=tx.onerror=()=>reject(tx.error || Error("预览已关闭，请重新生成处理结果。"));
    });
  }

  async function put(name,columns,format,metadata,batches,{staged=false,progress,signal}={}) {
    if (!columns.length || new Set(columns).size !== columns.length) throw Error("请为每一列指定唯一名称。");
    const entry = {id:crypto.randomUUID(),name,format,columns:[...columns],meta:metadata || {},rowCount:0,blockCount:0,
      created:Date.now(),sample:[],state:"writing",numericColumns:[]};
    const seen = new Uint8Array(columns.length), invalid = new Uint8Array(columns.length);
    await access("catalog","readwrite",s=>s.put(entry));
    try {
      for await (const batch of batches) {
        signal?.throwIfAborted();
        if (!batch.length) continue;
        for (const values of batch) {
          for (let j=0;j<columns.length;j++) {
            if (invalid[j] || D.isMissing(values[j])) continue;
            seen[j] = 1;
            if (!Number.isFinite(D.asNum(values[j]))) invalid[j] = 1;
          }
          if (entry.sample.length<24) entry.sample.push(values.map(value=>String(value ?? "").slice(0,160)));
        }
        await access("blocks","readwrite",s=>s.put(batch,[entry.id,entry.blockCount]));
        entry.blockCount++;
        entry.rowCount += batch.length;
        progress?.(entry.rowCount);
      }
      if (!entry.rowCount) throw Error("没有可保留的观测，请检查数据或清洗条件。");
      entry.numericColumns = columns.filter((col,i)=>!invalid[i] &&
        (entry.meta.storageTypes?.[col] != null ? entry.meta.storageTypes[col]>=65526 : seen[i]));
      entry.state = staged ? "preview" : "saved";
      signal?.throwIfAborted();
      await access("catalog","readwrite",s=>s.put(entry));
      return entry;
    } catch(e) {
      await remove(entry.id).catch(()=>{});
      if (e.name === "QuotaExceededError") throw Error("浏览器存储空间不足，未保存此次结果。请释放空间后重试。");
      throw e;
    }
  }

  async function* blocks(entry) {
    for (let i=0;i<entry.blockCount;i++) {
      const rows = await block(entry.id,i);
      if (!rows) throw Error("数据块已移除，请重新导入 " + entry.name);
      yield rows;
    }
  }

  function toObject(columns,values) {
    const row = Object.create(null);
    for (let i=0;i<columns.length;i++) row[columns[i]] = values[i] ?? "";
    return row;
  }
  function sample(entry) {
    return {columns:entry.columns, numericColumns:entry.numericColumns, format:entry.format, meta:entry.meta,
      rows:entry.sample.map(r=>toObject(entry.columns,r))};
  }
  async function read(entry) {
    const data = {...sample(entry),rows:[]};
    for await (const batch of blocks(entry)) for (const row of batch) data.rows.push(toObject(entry.columns,row));
    return data;
  }
  async function fromDataset(name, data, opts={}) {
    async function* batches() {
      for (let i=0;i<data.rows.length;i+=blockSize) {
        yield data.rows.slice(i,i+blockSize).map(row=>data.columns.map(c=>row[c] ?? ""));
      }
    }
    return put(name,data.columns,data.format,data.meta,batches(),opts);
  }

  async function* byteChunks(file) {
    for (let i=0;i<file.size;i+=1024*1024) yield new Uint8Array(await file.slice(i,i+1024*1024).arrayBuffer());
  }
  async function encodingOf(file,signal) {
    const head = new Uint8Array(await file.slice(0,3).arrayBuffer());
    if (head[0]===255 && head[1]===254) return "utf-16le";
    if (head[0]===254 && head[1]===255) return "utf-16be";
    if (head[0]===239 && head[1]===187 && head[2]===191) return "utf-8";
    const strict = new TextDecoder("utf-8",{fatal:true});
    for await (const bytes of byteChunks(file)) {
      signal?.throwIfAborted();
      try { strict.decode(bytes,{stream:true}); } catch { return "gb18030"; }
    }
    try { strict.decode(); } catch { return "gb18030"; }
    return "utf-8";
  }

  async function* csvRows(file,encoding,delim,signal) {
    const decoder = new TextDecoder(encoding);
    let row=[],field="", quoted=false, quotePending=false, skipLF=false;
    function* accept(text) {
      for (const c of text) {
        if (skipLF) { skipLF=false; if (c==="\n") continue; }
        if (quoted && quotePending) {
          quotePending=false;
          if (c==='"') { field+='"'; continue; }
          quoted=false;
        }
        if (quoted) { if (c==='"') quotePending=true; else field+=c; continue; }
        if (c==='"' && !field) { quoted=true; continue; }
        if (c===delim) { row.push(field);field="";continue; }
        if (c==="\r" || c==="\n") {
          row.push(field);
          if (row.length>1 || row[0].trim()) yield row;
          row=[];field="";skipLF=c==="\r";continue;
        }
        field+=c;
      }
    }
    for await (const bytes of byteChunks(file)) {
      signal?.throwIfAborted();
      yield* accept(decoder.decode(bytes,{stream:true}));
    }
    yield* accept(decoder.decode());
    if (quoted && !quotePending) throw Error("文件末尾有未闭合的引号。");
    row.push(field);
    if (row.length>1 || row[0].trim()) yield row;
  }

  async function importFile(file,options={}) {
    if (/\.dta$/i.test(file.name)) {
      const buffer=await file.arrayBuffer();
      const table=D.stataTable(buffer);
      if (!table) return fromDataset(file.name,D.parseStataDTA(buffer),options);
      async function* pages() {
        for (let i=0;i<table.rowCount;i+=blockSize) {
          options.signal?.throwIfAborted();
          yield table.readRows(i,blockSize);
        }
      }
      return put(file.name,table.columns,table.format,table.meta,pages(),options);
    }
    if (!textExtensions.test(file.name)) return fromDataset(file.name,await D.parseFile(file,options),options);
    const encoding=await encodingOf(file,options.signal);
    const head=new TextDecoder(encoding).decode(await file.slice(0,65536).arrayBuffer());
    const delim=/\.(tsv|tab)$/i.test(file.name) ? "\t" : D.detectDelimiter(head);
    const it=csvRows(file,encoding,delim,options.signal);
    const first=await it.next();
    if (first.done) throw Error("文件为空。");
    const columns=D.normalizedColumns(first.value);
    async function* batches() {
      let batch=[], number=1, chars=0;
      for await (const row of it) {
        number++;
        if (row.length>columns.length) throw Error("第 "+number+" 条记录超出表头列数，请检查分隔符和引号。");
        while(row.length<columns.length) row.push("");
        batch.push(row);
        for (const cell of row) chars+=cell.length;
        if (batch.length>=blockSize || chars>=1024*1024) { yield batch;batch=[];chars=0; }
      }
      if (batch.length) yield batch;
    }
    return put(file.name,columns,delim==="\t"?"TSV":"CSV",{encoding,delimiter:delim,bytes:file.size},batches(),options);
  }

  function recommend(entries) {
    const mappings = [], targets = [], profiles = [];
    for (const entry of entries) {
      const data=sample(entry);
      const proposed=new Map();
      if (targets.length) {
        const base={columns:targets,numericColumns:profiles.filter(p=>p.isNum).map(p=>p.name),meta:{
          labels:Object.fromEntries(profiles.map(p=>[p.name,p.label]))},
          rows:Array.from({length:5},(_,i)=>Object.fromEntries(profiles.map(p=>[p.name,p.samples[i] || ""])))};
        for (const pair of D.alignDatasetsLocal(base,data).matches) proposed.set(pair.right,pair.left);
      }
      const map=entry.columns.map(c=>proposed.get(c) || c);
      mappings.push(map);
      for(let i=0;i<map.length;i++) {
        if(targets.includes(map[i])) continue;
        targets.push(map[i]);
        profiles.push({...D.buildColumnProfile(data,entry.columns[i]),name:map[i]});
      }
    }
    const first=entries[0] ? D.semanticAnalyze(sample(entries[0])).roles : {};
    const ticker=entries[0]?.columns.find(c=>/^(股票代码|证券代码|Stkcd|code)$/i.test(c) && mappings.every(m=>m.includes(c)));
    const year=entries[0]?.columns.find(c=>/^(年份|年度|year|fyear)$/i.test(c) && mappings.every(m=>m.includes(c)));
    const common=(mappings[0] || []).filter(k=>mappings.every(map=>map.includes(k)));
    const identifiers=common.filter(k=>/^(?:id|.+_id|.+编号|.+编码|所属城市代码|城市代码|地级市代码|city_?code|所属省份代码|省份代码|prov_?code)$/i.test(k));
    const entity=[ticker,first.idCol,identifiers.length===1?identifiers[0]:null].find(k=>k && common.includes(k));
    const period=[year,first.timeCol,first.dateCol].find(k=>k && common.includes(k));
    const keys=[...new Set([entity,period].filter(Boolean))];
    return {mappings,keys};
  }

  async function mergeAdvice(entries,maps,keys,read=blocks) {
    if(entries.length<2) return {mode:"append",reason:""};
    const first=new Set(maps[0]);
    const same=maps.every(m=>m.length===first.size && m.every(c=>first.has(c)));
    if(same && !keys.length) return {mode:"append",reason:"各表字段相同，可按行追加。"};
    if(!keys.length) return {mode:"choose",reason:"各表字段不同。请选择追加记录，或映射共同主键后按键合并。"};
    const base=new Set();
    const previous=new Set();
    let shared;
    for(let i=0;i<entries.length;i++){
      const idx=keys.map(k=>maps[i].indexOf(k));
      if(idx.includes(-1)) return {mode:"choose",reason:"各表没有共同的完整关联键。"};
      const seen=new Set();let matches=0;
      for await(const rows of read(entries[i])) for(const row of rows){
        const key=joinKey(row,idx,maps[i]);
        if(key===null) continue;
        if(same) {
          if(previous.has(key))return {mode:"choose",reason:"相同字段的表之间存在重复关联键。请核对是否为重复观测或不同批次，再选择合并方式。"};
          seen.add(key);continue;
        }
        if(!i){base.add(key);continue;}
        if(seen.has(key)) return {mode:"choose",reason:entries[i].name+" 的候选关联键重复，请核对数据粒度，补充关联键或选择追加。"};
        seen.add(key);if(base.has(key)) matches++;
      }
      if(same) {for(const key of seen)previous.add(key);}
      else if(i && !matches) return {mode:"choose",reason:entries[i].name+" 与主表在 "+keys.join(" × ")+" 上没有相同键值。请核对代码格式、时期或选择追加。"};
      if(!same) {
        if(!i)shared=new Set(base);
        else for(const k of shared)if(!seen.has(k))shared.delete(k);
      }
    }
    if(same)return {mode:"append",reason:"各表字段相同，跨表未发现相同的有效关联键，可按行追加。"};
    if(!shared.size)return {mode:"choose",reason:"各补充表分别匹配主表，但没有一个键同时出现在全部表中。请核对时期或调整数据表组合。"};
    return {mode:"left",reason:"各表在 "+keys.join(" × ")+" 上共有 "+shared.size.toLocaleString()+" 个匹配键。默认保留主表，预览可查未匹配数和取值冲突。"};
  }

  function joinKey(values, indices, names, clean) {
    const parts=indices.map(i=>{
      const val=(clean ? cleanValue(values[i],names[i],clean) : String(values[i] ?? "")).trim();
      if(/^(?:f?year|yr|fiscal_?year|年份|年度|会计年度)$/i.test(names?.[i] || "") && /^\d{4}\.0+$/.test(val)) return val.slice(0,4);
      return val;
    });
    return parts.some(D.isMissing) ? null : JSON.stringify(parts);
  }

  function cleanValue(raw,name,options) {
    const initial=String(raw ?? "");
    let val=options.trim ? initial.trim() : initial;
    if (options.missing && D.isMissing(val)) val="";
    if (options.numbers.includes(name) && /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(val)) val=val.replaceAll(",","");
    return val;
  }

  function cleanCells(values,names,options,stats) {
    return values.map((raw,i)=>{
      const initial=String(raw ?? "");
      const val=cleanValue(initial,names[i],options);
      if (val!==initial) stats.changedCells++;
      return val;
    });
  }

  async function prepare(entries, plan, {progress,signal}={}) {
    if (!entries.length) throw Error("请选择数据表。");
    const {mappings,keys,mode} = plan;
    const clean={trim:true,missing:true,dedupe:false,required:[],numbers:[],...plan.clean};
    if (!["append","left","inner"].includes(mode)) throw Error("未知合并方式。");
    for (let i=0;i<entries.length;i++) {
      const map=mappings[i];
      if (!map || map.length!==entries[i].columns.length || map.some(c=>!c.trim()) || new Set(map).size!==map.length)
        throw Error(entries[i].name+" 的输出列名必须非空且不能重复。");
      if (entries.length>1 && mode!=="append" && (!keys.length || !keys.every(k=>map.includes(k)))) throw Error("请选择每张表都有的主键，必要时先修改字段映射。");
    }
    const allColumns=[...new Set(mappings.flat())];
    const required=clean.required.map(c=>allColumns.indexOf(c));
    if (required.some(i=>i<0)) throw Error("必填列不在结果中。");
    const stats={inputRows:entries.reduce((n,e)=>n+e.rowCount,0),outputRows:0,changedCells:0,removedDuplicates:0,removedMissing:0,conflicts:0,joins:[],examples:[]};
    const created=[];
    const check=()=>signal?.throwIfAborted();
    const report=label=>progress?.(label);
    const name=plan.name?.trim() || (entries.length===1 ? entries[0].name+" · 清洗" : entries[0].name+" 等 "+entries.length+" 表");
    const labels=Object.create(null);
    entries.forEach((e,i)=>e.columns.forEach((c,j)=>{ if(e.meta?.labels?.[c]) labels[mappings[i][j]] ||= e.meta.labels[c]; }));
    try {
      let left=entries[0], names=mappings[0];
      if (mode!=="append" && entries.length>1) {
        for(let n=1;n<entries.length;n++) {
          const right=entries[n], rightNames=mappings[n], leftNames=names;
          const sourceLeft=left, outNames=[...new Set([...leftNames,...rightNames])];
          const rightKeys=keys.map(k=>rightNames.indexOf(k)), leftKeys=keys.map(k=>leftNames.indexOf(k));
          const outPos=rightNames.map(c=>outNames.indexOf(c));
          const index=new Map(), used=new Set(), leftSeen=new Set();
          const jstat={name:right.name,matched:0,unmatched:0,missingLeftKeys:0,missingRightKeys:0,duplicateLeft:0,duplicateRight:0,unusedRight:0};
          let b=0;
          const choose=plan.duplicate || "error";
          for await (const rows of blocks(right)) {
            check(); report("索引 "+right.name+" · "+(b+1)+"/"+right.blockCount);
            for(let i=0;i<rows.length;i++) {
              const k=joinKey(rows[i],rightKeys,rightNames,clean);
              if(k===null) {jstat.missingRightKeys++;continue;}
              if(index.has(k)) {
                jstat.duplicateRight++;
                if(choose==="error") throw Error(right.name+" 的关联键重复："+k+"。可补充主键，或明确选择保留首条／末条。");
                if(choose==="first") continue;
              }
              index.set(k,[b,i]);
            }
            b++;
          }
          async function* merged() {
            const cache=new Map();
            let readBlocks=0;
            for await(const batch of blocks(sourceLeft)) {
              check(); report("关联 "+right.name+" · "+(++readBlocks)+"/"+sourceLeft.blockCount);
              const groups=new Map(), dest=new Array(batch.length);
              for(let i=0;i<batch.length;i++) {
                const a=n===1 ? cleanCells(batch[i],leftNames,clean,stats) : batch[i].slice();
                const key=joinKey(a,leftKeys,leftNames);
                if(key===null) jstat.missingLeftKeys++;
                else if(leftSeen.has(key)) jstat.duplicateLeft++;
                if(key!==null) leftSeen.add(key);
                const ref=key!==null && index.get(key);
                if (ref) {
                  used.add(key);jstat.matched++;
                  if(!groups.has(ref[0])) groups.set(ref[0],[]);
                  groups.get(ref[0]).push([i,ref[1]]);
                } else { jstat.unmatched++;if(mode==="inner") continue; }
                while(a.length<outNames.length) a.push("");
                dest[i]=a;
              }
              for(const [b, refs] of groups) {
                let chunk=cache.get(b);
                if(!chunk) { chunk=await block(right.id,b); if(!chunk) throw Error("数据已移除："+right.name); }
                cache.delete(b);cache.set(b,chunk);
                if(cache.size>4) cache.delete(cache.keys().next().value);
                for(const [idx,ridx] of refs) {
                  const row=dest[idx], other=cleanCells(chunk[ridx],rightNames,clean,stats);
                  for(let j=0;j<other.length;j++) {
                    const pos=outPos[j],v=other[j];
                    if (keys.includes(rightNames[j]) || D.isMissing(v)) continue;
                    if (D.isMissing(row[pos])) row[pos]=v;
                    else if (String(row[pos])!==v) {
                      stats.conflicts++;
                      if(stats.examples.length<4) stats.examples.push({field:outNames[pos],left:row[pos],right:v});
                      if(plan.conflict==="error") throw Error("同一主键的 "+outNames[pos]+" 取值冲突："+row[pos]+" / "+v);
                      if(plan.conflict==="right") row[pos]=v;
                    }
                  }
                }
              }
              yield dest.filter(Boolean);
            }
          }
          left=await put(name,outNames,"主键合并",{labels},merged(),{staged:true,signal});
          created.push(left.id);names=outNames;
          jstat.unusedRight=right.rowCount-jstat.missingRightKeys-jstat.duplicateRight-used.size;
          stats.joins.push(jstat);
          if(created.length>1) await remove(created.shift());
        }
      }
      async function* combined() {
        if(mode!=="append" && entries.length>1) { yield* blocks(left);return; }
        for(let n=0;n<entries.length;n++) {
          const positions=mappings[n].map(c=>allColumns.indexOf(c));
          let count=0;
          for await(const batch of blocks(entries[n])) {
            check();report("整理 "+entries[n].name+" · "+(++count)+"/"+entries[n].blockCount);
            yield batch.map(raw=>{
              const vals=cleanCells(raw,mappings[n],clean,stats),out=Array(allColumns.length).fill("");
              for(let j=0;j<positions.length;j++) out[positions[j]]=vals[j];
              return out;
            });
          }
        }
      }
      async function* finalRows() {
        const seen=clean.dedupe ? new Set() : null;
        for await(const batch of combined()) {
          check();
          yield batch.filter(row=>{
            if(required.some(i=>D.isMissing(row[i]))) {stats.removedMissing++;return false;}
            if(seen) {
              const key=JSON.stringify(row);
              if(seen.has(key)) {stats.removedDuplicates++;return false;}
              seen.add(key);
            }
            stats.outputRows++;return true;
          });
        }
      }
      const recipe={sources:entries.map(e=>({id:e.id,name:e.name,rows:e.rowCount})), mappings,keys,mode,clean,duplicate:plan.duplicate,conflict:plan.conflict,stats};
      const synthetic=entries.some(e=>e.meta?.synthetic);
      const prepared=await put(name,allColumns,mode==="append" ? "整理 / 追加" : "主键合并",{labels,recipe,synthetic},finalRows(),{staged:true,signal});
      return {entry:prepared,stats};
    } finally { for(const id of created) await remove(id).catch(()=>{}); }
  }

  const KEY_RULES = new Set(["exact", "integer", "stock6", "digits", "lower", "upper", "trim"]);
  function normalizeKeyPart(raw, rule = "exact", colName = "") {
    let val = String(raw ?? "").trim();
    if (D.isMissing(val)) return null;
    if (rule === "exact") {
      if (/^(?:f?year|yr|fiscal_?year|年份|年度|会计年度)$/i.test(colName || "") && /^\d{4}\.0+$/.test(val)) return val.slice(0, 4);
      return val;
    }
    if (rule === "integer") {
      const m = /^([+-]?)0*(\d+)(?:\.0+)?$/.exec(val);
      return m ? (m[1] === "-" && m[2] !== "0" ? "-" : "") + m[2] : val;
    }
    if (rule === "stock6") {
      let s = val.toUpperCase().replace(/^(?:SH|SZ|BJ|HK)/, "").replace(/\.(?:SH|SZ|BJ|XSHG|XSHE|HK)$/, "").replace(/\.0+$/, "");
      if (/^\d{1,6}$/.test(s)) return s.padStart(6, "0");
      return s;
    }
    if (rule === "digits") {
      const s = val.replace(/\D+/g, "");
      return s || null;
    }
    if (rule === "lower") return val.toLowerCase();
    if (rule === "upper") return val.toUpperCase();
    if (rule === "trim") return val.replace(/\s+/g, " ");
    return val;
  }

  function normalizedKey(values, indices, names, rules) {
    const parts = indices.map((idx, pos) => {
      const rule = Array.isArray(rules) ? (rules[pos] || "exact") : (rules || "exact");
      return normalizeKeyPart(values[idx], rule, names[idx]);
    });
    return parts.some(v => v === null) ? null : JSON.stringify(parts);
  }

  function diagnoseKeyMismatch(leftSamples, rightSamples, leftNames, rightNames) {
    if (!leftSamples.length || !rightSamples.length) return null;
    for (const rule of ["integer", "stock6", "lower", "digits"]) {
      const rSet = new Map();
      for (const tup of rightSamples) {
        const k = JSON.stringify(tup.map((v, i) => normalizeKeyPart(v, rule, rightNames[i])));
        if (!rSet.has(k)) rSet.set(k, tup);
      }
      let hits = 0, example = null;
      for (const tup of leftSamples) {
        const k = JSON.stringify(tup.map((v, i) => normalizeKeyPart(v, rule, leftNames[i])));
        if (rSet.has(k)) { hits++; if (!example) example = { left: tup, right: rSet.get(k) }; }
      }
      if (hits > 0) {
        return { rule, sampleMatches: hits, sampleTested: leftSamples.length, example,
          message: `使用 normalize="${rule}" 可消除键格式差异（抽样命中 ${hits}/${leftSamples.length}，如左表 ${JSON.stringify(example.left)} ↔ 右表 ${JSON.stringify(example.right)}）。` };
      }
    }
    return null;
  }

  async function joinPair(leftEntry, rightEntry, plan = {}, { progress, signal } = {}) {
    const mode = plan.mode || "left";
    if (!["left", "inner", "right", "outer"].includes(mode)) throw Error("未知合并方式：" + mode);
    const leftOn = Array.isArray(plan.leftOn) ? plan.leftOn : [];
    const rightOn = Array.isArray(plan.rightOn) ? plan.rightOn : leftOn;
    if (!leftOn.length || leftOn.length !== rightOn.length) throw Error("请提供成对且非空的左右表关联键 leftOn 与 rightOn。");
    const leftKeyIdx = leftOn.map(c => { const i = leftEntry.columns.indexOf(c); if (i < 0) throw Error(leftEntry.name + " 没有字段 " + c); return i; });
    const rightKeyIdx = rightOn.map(c => { const i = rightEntry.columns.indexOf(c); if (i < 0) throw Error(rightEntry.name + " 没有字段 " + c); return i; });
    const rules = Array.isArray(plan.normalize)
      ? plan.normalize.map(r => (KEY_RULES.has(r) ? r : "exact"))
      : (KEY_RULES.has(plan.normalize) ? plan.normalize : "exact");
    if (plan.normalize && !Array.isArray(plan.normalize) && !KEY_RULES.has(plan.normalize)) {
      throw Error("未知键标准化规则：" + plan.normalize + "。支持 exact/integer/stock6/digits/lower/upper/trim。");
    }
    const duplicate = plan.duplicate || "error";
    if (!["error", "first", "last"].includes(duplicate)) throw Error("duplicate 须为 error、first 或 last。");
    const conflict = plan.conflict || "left";
    if (!["left", "right", "suffix", "error"].includes(conflict)) throw Error("conflict 须为 left、right、suffix 或 error。");
    const suffix = String(plan.suffix || "_r");
    const dropRightKeys = plan.dropRightKeys !== false;
    const selectSet = Array.isArray(plan.selectRight) && plan.selectRight.length ? new Set(plan.selectRight) : null;
    if (selectSet) {
      for (const c of selectSet) if (!rightEntry.columns.includes(c)) throw Error(rightEntry.name + " 没有字段 " + c);
    }

    const rightKeySet = new Set(rightOn);
    const outNames = [...leftEntry.columns];
    const rightColPlan = [];
    for (let j = 0; j < rightEntry.columns.length; j++) {
      const col = rightEntry.columns[j];
      const isRightKey = rightKeySet.has(col);
      if (isRightKey && dropRightKeys && (!selectSet || !selectSet.has(col))) continue;
      if (selectSet && !selectSet.has(col)) continue;
      let target = col;
      if (outNames.includes(col)) {
        if (conflict === "suffix") {
          target = col + suffix;
          let k = 2;
          while (outNames.includes(target)) target = col + suffix + k++;
          outNames.push(target);
        }
      } else {
        outNames.push(target);
      }
      rightColPlan.push({ srcIdx: j, srcName: col, dstIdx: outNames.indexOf(target), dstName: target, isExisting: leftEntry.columns.includes(target) });
    }
    const addedColumns = outNames.slice(leftEntry.columns.length);

    const check = () => signal?.throwIfAborted();
    const index = new Map();
    const rightSamples = [];
    const rightSampleSet = new Set();
    let missingRightKeys = 0, duplicateRight = 0, b = 0;
    for await (const rows of blocks(rightEntry)) {
      check();
      progress?.("索引 " + rightEntry.name + " · " + (b + 1) + "/" + rightEntry.blockCount);
      for (let i = 0; i < rows.length; i++) {
        const k = normalizedKey(rows[i], rightKeyIdx, rightEntry.columns, rules);
        if (k === null) { missingRightKeys++; continue; }
        if (rightSamples.length < 400 && !rightSampleSet.has(k)) {
          rightSampleSet.add(k);
          rightSamples.push(rightKeyIdx.map(idx => String(rows[i][idx] ?? "").trim()));
        }
        if (index.has(k)) {
          duplicateRight++;
          if (duplicate === "error") {
            throw Error(rightEntry.name + " 的关联键 " + rightOn.join(" × ") + " 存在重复值：" + k + "。可补充关联键，或指定 duplicate:\"first\"/\"last\"，或先去重。");
          }
          if (duplicate === "first") continue;
        }
        index.set(k, [b, i]);
      }
      b++;
    }

    const usedRight = new Set();
    const leftSeen = new Set();
    const unmatchedCounts = new Map();
    const leftRawSamples = [];
    const leftRawSet = new Set();
    const conflictExamples = [];
    let matchedLeft = 0, unmatchedLeft = 0, missingLeftKeys = 0, duplicateLeft = 0, conflicts = 0, outputRows = 0, rightOnlyRows = 0;

    if (plan.dryRun) {
      for await (const batch of blocks(leftEntry)) {
        check();
        for (const row of batch) {
          const k = normalizedKey(row, leftKeyIdx, leftEntry.columns, rules);
          if (k === null) { missingLeftKeys++; continue; }
          if (leftRawSamples.length < 400 && !leftRawSet.has(k)) {
            leftRawSet.add(k);
            leftRawSamples.push(leftKeyIdx.map(idx => String(row[idx] ?? "").trim()));
          }
          if (leftSeen.has(k)) duplicateLeft++; else leftSeen.add(k);
          if (index.has(k)) { matchedLeft++; usedRight.add(k); }
          else {
            unmatchedLeft++;
            if (unmatchedCounts.size < 2000 || unmatchedCounts.has(k)) unmatchedCounts.set(k, (unmatchedCounts.get(k) || 0) + 1);
          }
        }
      }
      const validLeft = Math.max(0, leftEntry.rowCount - missingLeftKeys);
      const matchRate = validLeft ? Number(((matchedLeft / validLeft) * 100).toFixed(2)) : 0;
      const unmatchedLeftSamples = [...unmatchedCounts.entries()].sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, count]) => ({ key: JSON.parse(k), count }));
      const hint = matchRate < 5 ? diagnoseKeyMismatch(leftRawSamples, rightSamples, leftOn, rightOn) : null;
      return {
        dryRun: true, mode, leftOn, rightOn, normalize: rules,
        leftRows: leftEntry.rowCount, rightRows: rightEntry.rowCount,
        matchedLeftRows: matchedLeft, unmatchedLeftRows: unmatchedLeft, matchRate,
        missingLeftKeys, missingRightKeys, duplicateLeftKeys: duplicateLeft, duplicateRightKeys: duplicateRight,
        unusedRightKeys: Math.max(0, index.size - usedRight.size),
        cardinality: (duplicateLeft ? "m" : "1") + ":" + (duplicateRight ? "m" : "1"),
        addedColumns,
        ...(unmatchedLeftSamples.length ? { unmatchedLeftSamples } : {}),
        ...(matchRate < 95 ? { rightKeySamples: rightSamples.slice(0, 6) } : {}),
        ...(hint ? { normalizationHint: hint } : {}),
      };
    }

    const labels = Object.create(null);
    leftEntry.columns.forEach(c => { if (leftEntry.meta?.labels?.[c]) labels[c] = leftEntry.meta.labels[c]; });
    for (const col of rightColPlan) {
      if (rightEntry.meta?.labels?.[col.srcName] && !labels[col.dstName]) labels[col.dstName] = rightEntry.meta.labels[col.srcName];
    }

    async function* mergedRows() {
      const cache = new Map();
      let readBlocks = 0;
      for await (const batch of blocks(leftEntry)) {
        check();
        progress?.("关联 " + rightEntry.name + " · " + (++readBlocks) + "/" + leftEntry.blockCount);
        const groups = new Map(), dest = new Array(batch.length);
        for (let i = 0; i < batch.length; i++) {
          const row = batch[i];
          const k = normalizedKey(row, leftKeyIdx, leftEntry.columns, rules);
          if (k === null) {
            missingLeftKeys++;
            if (mode === "inner" || mode === "right") continue;
          } else {
            if (leftRawSamples.length < 400 && !leftRawSet.has(k)) {
              leftRawSet.add(k);
              leftRawSamples.push(leftKeyIdx.map(idx => String(row[idx] ?? "").trim()));
            }
            if (leftSeen.has(k)) duplicateLeft++; else leftSeen.add(k);
            const ref = index.get(k);
            if (ref) {
              usedRight.add(k); matchedLeft++;
              if (!groups.has(ref[0])) groups.set(ref[0], []);
              groups.get(ref[0]).push([i, ref[1]]);
            } else {
              unmatchedLeft++;
              if (unmatchedCounts.size < 2000 || unmatchedCounts.has(k)) unmatchedCounts.set(k, (unmatchedCounts.get(k) || 0) + 1);
              if (mode === "inner" || mode === "right") continue;
            }
          }
          const out = row.slice();
          while (out.length < outNames.length) out.push("");
          dest[i] = out;
        }
        for (const [rb, refs] of groups) {
          let chunk = cache.get(rb);
          if (!chunk) { chunk = await block(rightEntry.id, rb); if (!chunk) throw Error("数据已移除：" + rightEntry.name); }
          cache.delete(rb); cache.set(rb, chunk);
          if (cache.size > 6) cache.delete(cache.keys().next().value);
          for (const [idx, ridx] of refs) {
            const out = dest[idx], other = chunk[ridx];
            for (const col of rightColPlan) {
              const v = String(other[col.srcIdx] ?? "").trim();
              if (D.isMissing(v)) continue;
              if (!col.isExisting || D.isMissing(out[col.dstIdx])) {
                out[col.dstIdx] = v;
              } else if (String(out[col.dstIdx]).trim() !== v) {
                conflicts++;
                if (conflictExamples.length < 5) conflictExamples.push({ field: col.dstName, left: out[col.dstIdx], right: v });
                if (conflict === "error") throw Error("同一主键的 " + col.dstName + " 取值冲突：" + out[col.dstIdx] + " / " + v);
                if (conflict === "right") out[col.dstIdx] = v;
              }
            }
          }
        }
        const emitted = dest.filter(Boolean);
        outputRows += emitted.length;
        if (emitted.length) yield emitted;
      }
      if (mode === "right" || mode === "outer") {
        let rb = 0;
        for await (const batch of blocks(rightEntry)) {
          check();
          const extra = [];
          for (let i = 0; i < batch.length; i++) {
            const other = batch[i];
            const k = normalizedKey(other, rightKeyIdx, rightEntry.columns, rules);
            if (k !== null && usedRight.has(k)) continue;
            if (k !== null) {
              const chosen = index.get(k);
              if (chosen && (chosen[0] !== rb || chosen[1] !== i)) continue;
            }
            const out = Array(outNames.length).fill("");
            for (let p = 0; p < leftKeyIdx.length; p++) out[leftKeyIdx[p]] = String(other[rightKeyIdx[p]] ?? "").trim();
            for (const col of rightColPlan) out[col.dstIdx] = String(other[col.srcIdx] ?? "").trim();
            extra.push(out);
            rightOnlyRows++; outputRows++;
          }
          if (extra.length) yield extra;
          rb++;
        }
      }
    }

    const name = String(plan.name || (leftEntry.name.replace(/\.[^.]+$/, "") + " + " + rightEntry.name.replace(/\.[^.]+$/, ""))).trim().slice(0, 120);
    const validLeft = Math.max(0, leftEntry.rowCount - missingLeftKeys);
    let saved;
    try {
      saved = await put(name, outNames, "主键合并", { labels, synthetic: Boolean(leftEntry.meta?.synthetic || rightEntry.meta?.synthetic) }, mergedRows(), { staged: false, signal });
    } catch (e) {
      if (outputRows === 0) {
        const hint = diagnoseKeyMismatch(leftRawSamples, rightSamples, leftOn, rightOn);
        const unmatchedLeftSamples = [...unmatchedCounts.entries()].sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k]) => JSON.parse(k));
        throw Error("合并结果为空（0 行匹配）。" + (hint ? hint.message : "") +
          " 左表未匹配键示例：" + JSON.stringify(unmatchedLeftSamples) + "；右表键示例：" + JSON.stringify(rightSamples.slice(0, 5)) + "。");
      }
      throw e;
    }
    const matchRate = validLeft ? Number(((matchedLeft / validLeft) * 100).toFixed(2)) : 0;
    const unmatchedLeftSamples = [...unmatchedCounts.entries()].sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, count]) => ({ key: JSON.parse(k), count }));
    const hint = matchRate < 5 ? diagnoseKeyMismatch(leftRawSamples, rightSamples, leftOn, rightOn) : null;
    return {
      entry: saved,
      stats: {
        mode, leftOn, rightOn, normalize: rules, duplicate, conflict,
        leftRows: leftEntry.rowCount, rightRows: rightEntry.rowCount, outputRows: saved.rowCount,
        matchedLeftRows: matchedLeft, unmatchedLeftRows: unmatchedLeft, matchRate, rightOnlyRows,
        missingLeftKeys, missingRightKeys, duplicateLeftKeys: duplicateLeft, duplicateRightKeys: duplicateRight,
        unusedRightKeys: Math.max(0, index.size - usedRight.size),
        cardinality: (duplicateLeft ? "m" : "1") + ":" + (duplicateRight ? "m" : "1"),
        addedColumns, conflicts, conflictExamples,
        ...(unmatchedLeftSamples.length ? { unmatchedLeftSamples } : {}),
        ...(matchRate < 95 ? { rightKeySamples: rightSamples.slice(0, 6) } : {}),
        ...(hint ? { normalizationHint: hint } : {}),
      },
    };
  }

  const putArtifact = async (id, payload) => {
    memBlocks.set("artifact:" + id + "#0", payload);
    try { return await access("blocks", "readwrite", s => s.put(payload, ["artifact:" + id, 0])); }
    catch { return undefined; }
  };
  const getArtifact = async (id) => {
    try {
      const hit = await access("blocks", "readonly", s => s.get(["artifact:" + id, 0]));
      if (hit != null) return hit;
    } catch {}
    return memBlocks.get("artifact:" + id + "#0") ?? null;
  };

  globalThis.FinStore=Object.freeze({catalog,meta,remove,commit,read,sample,blocks,put,putArtifact,getArtifact,fromDataset,importFile,recommend,mergeAdvice,prepare,joinKey,normalizeKeyPart,joinPair});
})();
