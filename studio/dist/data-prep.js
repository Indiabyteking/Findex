(() => {
  "use strict";
  const {esc,icon}=FinUI;
  const store=FinStore;
  const count=n=>n.toLocaleString("zh-CN");
  const options=(items,selected)=>items.map(c=>`<option value="${esc(c)}" ${selected.includes(c)?"selected":""}>${esc(c)}</option>`).join("");

  async function open({choices=[],initial=[],destination="research",fixed=false,onApply,onSaved}={}) {
    const modal=document.createElement("dialog");
    modal.className="data-prep-dialog";modal.setAttribute("aria-label","导入、合并与清洗");
    document.body.append(modal);modal.showModal();
    let available=[],entries=[],maps=[],keys=[],mode="append",duplicate="error",conflict="left",name="",preview=null;
    let tab=0,offset=0,err="",busy=false,progress="",dest=destination,showPaste=false,mappingOpen=false,optionsOpen=false,aiNote="";
    const clean={trim:true,missing:true,dedupe:false,required:[],numbers:[]};
    const files=new Map(),controller=new AbortController();
    let manualMode=false,modeReason="";
    const temporary=[];
    const formatError=e=>e.name==="AbortError" ? "" : e.message || String(e);
    const allCols=()=>[...new Set(maps.flat().filter(Boolean))];
    const commonCols=()=>Array.from(new Set(maps[0] || [])).filter(c=>maps.every(m=>m.includes(c)));
    function dropPreview() {
      if (preview) { store.remove(preview.entry.id,{draftOnly:true}).catch(()=>{}); preview=null; }
    }
    async function resetMaps() {
      const recommended=store.recommend(entries);
      maps=recommended.mappings; keys=recommended.keys;
      tab=Math.max(0,Math.min(tab,entries.length-1));offset=0;
      clean.required=clean.required.filter(c=>allCols().includes(c));clean.numbers=clean.numbers.filter(c=>allCols().includes(c));
      aiNote="";dropPreview();
      const advice=await store.mergeAdvice(entries,maps,keys);
      modeReason=advice.reason;
      if(!manualMode || entries.length<2) {mode=advice.mode;manualMode=false;}
    }
    const status=msg=>{ progress=msg;const p=modal.querySelector("[data-progress]");if(p)p.textContent=msg; };
    function summary() {
      if(!preview) return "";
      const {entry,stats}=preview;
      const example=entry.sample.slice(0,4), labels=entry.columns.slice(0,8);
      return `<section class="prep-summary"><h3>处理预览</h3><p><b>${count(stats.inputRows)}</b> 条输入记录 → <b>${count(entry.rowCount)}</b> 行 × ${entry.columns.length} 列</p>
        <p class="small-text">清理值 ${count(stats.changedCells)} 次 · 删除重复行 ${count(stats.removedDuplicates)} · 必填缺失剔除 ${count(stats.removedMissing)} · 非空值冲突 ${count(stats.conflicts)}</p>
        ${stats.joins.map(j=>`<div class="small-text"><b>${esc(j.name)}</b>　左表匹配 ${count(j.matched)}，未匹配 ${count(j.unmatched)}（含空键 ${count(j.missingLeftKeys)}），重复键记录 ${count(j.duplicateLeft)}。右表未匹配唯一键 ${count(j.unusedRight)}，空键 ${count(j.missingRightKeys)}，重复键记录 ${count(j.duplicateRight)}。</div>`).join("")}
        ${stats.examples.map(e=>`<small>${esc(e.field)}　${esc(String(e.left).slice(0,60))} / ${esc(String(e.right).slice(0,60))}</small>`).join("")}
        <div class="table-scroll"><table class="results dense"><thead><tr>${labels.map(c=>"<th>"+esc(c)+"</th>").join("")}</tr></thead><tbody>${example.map(r=>`<tr>${r.slice(0,labels.length).map(v=>"<td>"+esc(String(v).slice(0,80))+"</td>").join("")}</tr>`).join("")}</tbody></table></div></section>`;
    }
    function mapping() {
      if(!entries.length) return "";
      const e=entries[tab], labels=e.meta?.labels || {}, targets=allCols();
      return `<details class="prep-details" data-details="map" ${mappingOpen?"open":""}><summary>字段映射 · ${targets.length} 个输出字段</summary>
        <div class="row between"><label class="field">数据表<select data-tab>${entries.map((e,i)=>`<option value="${i}" ${tab===i?"selected":""}>${esc(e.name)}</option>`).join("")}</select></label>
        <button type="button" class="btn small" data-do="ai" ${entries.length<2 || tab===0?"disabled":""}>AI 匹配此表</button></div>
        ${aiNote?`<small>${esc(aiNote)}</small>`:""}
        <datalist id="prep-targets">${options(targets,[])}</datalist>
        <div class="table-scroll"><table class="results dense"><thead><tr><th>原字段</th><th>样例</th><th>合并后的列名</th></tr></thead><tbody>
        ${e.columns.slice(offset,offset+20).map((c,j)=>`<tr><td>${esc(c)}<small>${esc(labels[c] || "")}</small></td><td>${esc(String(e.sample[0]?.[offset+j] ?? "").slice(0,45))}</td><td><input aria-label="映射 ${esc(c)}" data-map="${j+offset}" list="prep-targets" value="${esc(maps[tab][j+offset])}"></td></tr>`).join("")}</tbody></table></div>
        ${e.columns.length>20?`<div class="row"><button type="button" data-do="prev" class="btn small" ${offset===0?"disabled":""}>上一页</button><span class="small-text">${offset+1}–${Math.min(offset+20,e.columns.length)} / ${e.columns.length}</span><button type="button" data-do="next" class="btn small" ${offset+20>=e.columns.length?"disabled":""}>下一页</button></div>`:""}</details>`;
    }
    function controls() {
      if (!entries.length) return "";
      const cols=allCols();
      return `<div class="prep-settings">
        ${entries.length>1?`<label class="field">合并方式<select data-mode>
        <option value="choose" disabled ${mode==="choose"?"selected":""}>请选择合并方式</option><option value="append" ${mode==="append"?"selected":""}>纵向追加记录</option><option value="left" ${mode==="left"?"selected":""}>按键补充字段 · 保留主表</option><option value="inner" ${mode==="inner"?"selected":""}>按键合并 · 仅保留匹配</option></select></label><small>${esc(modeReason)}</small>`:""}
        ${entries.length>1 && ["left","inner"].includes(mode) ? `<div class="field">关联键（按去除首尾空白后的文本匹配）<div class="fr-checks">${commonCols().map(c=>`<label class="fr-chip-check"><input type="checkbox" data-key="${esc(c)}" ${keys.includes(c)?"checked":""}>${esc(c)}</label>`).join("") || "请先将各表的关联字段映射为相同列名。"}</div></div>
        <div class="formgrid"><label class="field">右表重复键<select data-duplicate>${[["error","停止并提示"],["first","保留第一条"],["last","保留最后一条"]].map(([v,l])=>`<option value="${v}" ${v===duplicate?"selected":""}>${l}</option>`).join("")}</select></label>
        <label class="field">同名字段值冲突<select data-conflict>${[["left","优先主表"],["right","优先补充表"],["error","停止并提示"]].map(([v,l])=>`<option value="${v}" ${v===conflict?"selected":""}>${l}</option>`).join("")}</select></label></div>`:""}
        <details class="prep-details" data-details="clean" ${optionsOpen?"open":""}><summary>清洗规则</summary><div class="fr-checks">${[["trim","去首尾空白"],["missing","统一 NA、NULL、点号等缺失标记"],["dedupe","删除完全相同的结果行"]].map(([k,label])=>`<label class="fr-chip-check"><input type="checkbox" data-clean="${k}" ${clean[k]?"checked":""}>${label}</label>`).join("")}</div>
        <div class="formgrid"><label class="field">剔除以下列缺失的记录<select multiple size="4" data-cols="required">${options(cols,clean.required)}</select></label>
        <label class="field">移除数值千分位逗号<select multiple size="4" data-cols="numbers">${options(cols,clean.numbers)}</select></label></div></details>
      </div>`;
    }
    function paint() {
      if (!modal.isConnected) return;
      const pool=available.filter(e=>!entries.some(a=>a.id===e.id));
      modal.innerHTML=`<div class="dialog-head"><h2>导入、合并与清洗</h2><button type="button" data-do="close" class="icon-btn" aria-label="关闭">${icon("close",16)}</button></div>
      <div class="dialog-body"><fieldset class="prep-fields" ${busy?"disabled":""}>
        <div class="prep-files" data-drop><button type="button" class="btn primary small" data-do="files">${icon("upload",13)} 添加多个文件</button>
        <input type="file" data-files hidden multiple accept="${D.ACCEPT_STRING}"><button type="button" class="btn small ghost" data-do="paste">粘贴表格</button>
        ${pool.length?`<select data-existing aria-label="添加已有数据表"><option value="">选择已有数据表…</option>${pool.map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join("")}</select>`:""}
        <small>支持拖入 CSV、TSV、Stata、Excel、JSON、SAS</small></div>
        ${showPaste?`<label class="field">表格内容<textarea data-paste rows="4"></textarea></label><button type="button" class="btn small" data-do="add-paste">添加粘贴数据</button>`:""}
        ${entries.length?`<ol class="prep-sources">${entries.map((e,i)=>`<li><span><b>${esc(e.name)}</b><small>${count(e.rowCount)} 行 × ${e.columns.length} 列 ${i===0 && entries.length>1?"· 主表":""}</small></span>
          ${files.has(e.id) && e.meta?.sheets?.length>1?`<select data-sheet="${i}" aria-label="工作表">${e.meta.sheets.map((s,j)=>`<option value="${j}" ${(e.meta.sheetIndex||0)===j?"selected":""}>${esc(s)}</option>`).join("")}</select>`:""}
          ${i>0?`<button type="button" class="btn small ghost" data-up="${i}">上移</button>`:""}<button type="button" class="icon-btn" data-remove="${i}" aria-label="移出 ${esc(e.name)}">${icon("close",12)}</button></li>`).join("")}</ol>`:""}
        ${mapping()}${controls()}${summary()}
        ${entries.length?`<div class="formgrid"><label class="field">结果名称<input data-name value="${esc(name)}" placeholder="${esc(entries[0].name+" · 整理")}"></label>
        ${fixed?"":`<label class="field">应用后打开<select data-dest>${[["research","科研助手"],["data","数据中心"],["quant","量化回测"]].map(([v,l])=>`<option value="${v}" ${dest===v?"selected":""}>${l}</option>`).join("")}</select></label>`}</div>`:""}
        <div class="row">${entries.length===1 && !preview?`<button type="button" data-do="raw" class="btn small">直接使用原表</button>`:""}
        ${entries.length?`<button type="button" data-do="preview" class="btn small" ${mode==="choose"?"disabled":""}>预览处理结果</button>`:""}
        ${preview?`<button type="button" data-do="apply" class="btn primary small">应用结果</button>`:""}</div>
      </fieldset><div data-progress class="small-text" role="status">${esc(progress)}</div>${err?`<div class="notice error" role="alert">${esc(err)}</div>`:""}</div>`;
    }
    const D=FinData;
    function forget() {
      dropPreview();err=""; progress="";
      modal.querySelector(".prep-summary")?.remove();modal.querySelector("[data-do=apply]")?.remove();
    }
    async function refreshList() {
      const predefined=choices.filter(c=>c.data);
      available=[...(await store.catalog()),...predefined];
    }
    async function choose(id) {
      const item=available.find(e=>e.id===id);
      if(!item) return;
      let entry=item;
      if(item.data) {
        const data=item.sample ? {...item.data,meta:{...item.data.meta,synthetic:true}} : item.data;
        entry=await store.fromDataset(item.name,data,{staged:true,signal:controller.signal});
        temporary.push(entry.id);
      }
      entries.push(entry);tab=entries.length-1;await resetMaps();
    }
    async function guard(job) {
      if(busy) return;
      busy=true;err="";progress="";paint();
      try { await job(); }
      catch(e) { err=formatError(e); }
      finally {busy=false;progress="";paint();}
    }
    async function addFiles(list) {
      await guard(async()=>{
        const errors=[];
        for(const f of list) {
          if(controller.signal.aborted) break;
          try {
            status("读取 "+f.name);
            const entry=await store.importFile(f,{signal:controller.signal,progress:n=>status(f.name+" · "+count(n)+" 行")});
            entries.push(entry);files.set(entry.id,f);onSaved?.();
          } catch(e){errors.push(f.name+"："+formatError(e));}
        }
        tab=entries.length-1;await resetMaps();if(entries.some(e=>e.meta?.stataRelease)) mappingOpen=true;await refreshList();err=errors.join("；");
      });
    }
    function cleanup() {
      controller.abort();dropPreview();
      for(const id of temporary) store.remove(id,{draftOnly:true}).catch(()=>{});
      modal.remove();onSaved?.();
    }
    modal.addEventListener("close",cleanup,{once:true});
    modal.addEventListener("toggle",e=>{
      if(e.target.dataset.details==="map") mappingOpen=e.target.open;
      if(e.target.dataset.details==="clean") optionsOpen=e.target.open;
    },true);
    modal.addEventListener("dragover",e=>{ if(e.dataTransfer?.types.includes("Files")) e.preventDefault(); });
    modal.addEventListener("drop",e=>{e.preventDefault();if(e.dataTransfer?.files?.length) addFiles([...e.dataTransfer.files]);});
    modal.addEventListener("input",e=>{
      if(e.target.hasAttribute("data-name")) {name=e.target.value;forget();}
      if(e.target.hasAttribute("data-map")) { maps[tab][Number(e.target.dataset.map)]=e.target.value.trim();forget(); }
    });
    modal.addEventListener("change",e=>{
      const t=e.target;
      if(t.hasAttribute("data-files")) {addFiles([...t.files]);return;}
      if(t.hasAttribute("data-existing")) {guard(()=>choose(t.value));return;}
      if(t.hasAttribute("data-sheet")) {
        const i=+t.dataset.sheet, f=files.get(entries[i].id),sheetIndex=+t.value;
        guard(async()=>{ const item=await store.importFile(f,{sheetIndex,signal:controller.signal}); entries[i]=item;files.set(item.id,f);onSaved?.();await resetMaps(); });return;
      }
      if(t.hasAttribute("data-tab")) {tab=+t.value;offset=0;paint();return;}
      if(t.hasAttribute("data-dest")) {dest=t.value;return;}
      if(t.hasAttribute("data-mode")) {mode=t.value;manualMode=true;modeReason=mode==="append"?"追加只增加行数，不会按公司或期间对齐不同表的字段。":"";}
      else if(t.hasAttribute("data-conflict")) conflict=t.value;
      else if(t.hasAttribute("data-duplicate")) duplicate=t.value;
      else if(t.hasAttribute("data-clean")) clean[t.dataset.clean]=t.checked;
      else if(t.hasAttribute("data-key")) keys=t.checked?[...keys,t.dataset.key]:keys.filter(k=>k!==t.dataset.key);
      else if(t.hasAttribute("data-cols")) clean[t.dataset.cols]=[...t.selectedOptions].map(o=>o.value);
      else if(t.hasAttribute("data-map")) {keys=keys.filter(c=>commonCols().includes(c));}
      else return;
      forget();paint();
    });
    async function apply(entry) {
      const saved=entry.state==="saved"?entry:await store.commit(entry);
      if(preview?.entry.id===saved.id) preview=null;
      const tmp=temporary.indexOf(saved.id);if(tmp>=0) temporary.splice(tmp,1);
      await onApply(saved,dest);
      modal.close();
    }
    modal.addEventListener("click",e=>{
      const btn=e.target.closest("button");if(!btn || btn.disabled)return;
      if(btn.hasAttribute("data-remove")) {guard(async()=>{entries.splice(+btn.dataset.remove,1);await resetMaps();});return;}
      if(btn.hasAttribute("data-up")) {guard(async()=>{const i=+btn.dataset.up;[entries[i-1],entries[i]]=[entries[i],entries[i-1]];await resetMaps();});return;}
      const action=btn.dataset.do;
      if(action==="close") {modal.close();return;}
      if(action==="files") {modal.querySelector("[data-files]").click();return;}
      if(action==="paste") {showPaste=!showPaste;paint();return;}
      if(action==="prev"||action==="next") {offset+=action==="next"?20:-20;paint();return;}
      if(action==="add-paste") {
        const raw=modal.querySelector("[data-paste]").value;
        guard(async()=>{ const entry=await store.fromDataset("粘贴表格",D.parsePastedText(raw));entries.push(entry);onSaved?.();showPaste=false;await resetMaps();await refreshList(); });return;
      }
      if(action==="ai") {
        guard(async()=>{
          await FinAPI.ready;
          if(!FinAPI.getStatus().enabled) throw Error("请在 API 设置中连接模型，也可直接修改映射列名。");
          const left=store.sample(entries[0]),right=store.sample(entries[tab]);
          const matches=await FinAPI.alignVariablesAI(left.columns.map(c=>D.buildColumnProfile(left,c)),right.columns.map(c=>D.buildColumnProfile(right,c)),entries[0].name,entries[tab].name);
          const next=maps[tab].slice();
          for(const m of matches.matches) {const i=right.columns.indexOf(m.right),j=left.columns.indexOf(m.left);if(i>=0 && j>=0)next[i]=maps[0][j];}
          maps[tab]=next;keys=keys.filter(c=>commonCols().includes(c));forget();
          aiNote=matches.model+" · "+matches.matches.length+" 组建议，请核对字段含义和计量单位。";
        });return;
      }
      if(action==="preview") guard(async()=>{
        if(mode==="choose") throw Error("请根据字段与关联键选择合并方式。");
        dropPreview();
        preview=await store.prepare(entries,{name,mode,mappings:maps,keys,duplicate,conflict,clean},{progress:status,signal:controller.signal});
        if(!modal.isConnected) dropPreview();
      });
      if(action==="apply" && preview) guard(()=>apply(preview.entry));
      if(action==="raw" && entries.length===1) guard(()=>apply(entries[0]));
    });
    paint();
    await guard(async()=>{await refreshList();for(const id of initial) await choose(id);});
  }

  globalThis.FinPrep=Object.freeze({open});
})();
