/* The parent creates this worker inside an opaque-origin iframe. All runtime files arrive in memory. */
"use strict";

async function unpack(archive, files) {
  const stream = new Blob([archive]).stream().pipeThrough(new DecompressionStream("gzip"));
  const buffer = await new Response(stream).arrayBuffer();
  const size = new DataView(buffer).getUint32(0, true);
  const entries = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)));
  let offset = 4 + size;
  for (const [name, length] of entries) {
    files.set(name, new Uint8Array(buffer, offset, length));
    offset += length;
  }
}

self.onmessage = async ({data}) => {
  try {
    const files = new Map();
    await Promise.all(data.archives.map(archive => unpack(archive,files)));
    const base = "https://runtime.findex.invalid/";
    const scriptUrls = new Map();
    function nameFor(url) {
      const href = typeof url === "string" ? url : url.url || url.href;
      const name = String(href).slice(base.length);
      if (!String(href).startsWith(base) || !files.has(name)) throw Error("本次回测未提供此资源。");
      return name;
    }
    const originalImport = self.importScripts.bind(self);
    self.importScripts = (...urls) => {
      for (const url of urls) {
        const name = nameFor(url);
        if (!scriptUrls.has(name)) scriptUrls.set(name,URL.createObjectURL(new Blob([files.get(name)],{type:"text/javascript"})));
        originalImport(scriptUrls.get(name));
      }
    };
    self.fetch = async url => {
      const name = nameFor(url);
      return new Response(files.get(name),{headers:{"Content-Type":name.endsWith(".wasm") ? "application/wasm" : "application/octet-stream"}});
    };
    self.importScripts(base+"pyodide.js");
    const py = await loadPyodide({indexURL:base, stdout:()=>{},stderr:()=>{}});
    await py.loadPackage(["numpy","pandas"],{messageCallback:()=>{}});
    const libUrl=URL.createObjectURL(new Blob([data.technical],{type:"text/javascript"}));
    try {originalImport(libUrl);} finally {URL.revokeObjectURL(libUrl);}
    const cache=new Map();
    const instruments=new Map((data.inputs.instruments || [data.inputs]).map(s=>[s.asset,s]));
    py.globals.set("_findex_bulk",symbol=>instruments.get(symbol).packed);
    py.globals.set("_findex_ta",(id,n,line,i,symbol)=>{
      const e=FinTechnical.expr(id,line||undefined,n==null?undefined:n);
      const key=JSON.stringify([symbol,e]);
      if(!cache.has(key)){
        if(cache.size>=Math.max(128,instruments.size*2))cache.delete(cache.keys().next().value);
        const a=instruments.get(symbol),p=a.packed;
        const bars=p?Array.from({length:p.length/6},(_,i)=>({date:new Date(p[i*6]*86400000).toISOString().slice(0,10),close:p[i*6+1],open:p[i*6+2],high:p[i*6+3],low:p[i*6+4],volume:p[i*6+5]})):a.prices;
        cache.set(key,FinTechnical.series(e,bars));
      }
      return cache.get(key)[i] ?? null;
    });
    py.runPython(data.engine);
    const run = py.globals.get("run_job");
    const result = JSON.parse(run(data.code,JSON.stringify(data.inputs,(k,v)=>k==="packed"?true:v)));
    run.destroy();
    self.postMessage(result);
  } catch (e) { self.postMessage({error:String(e?.message || e).slice(-1200)}); }
};
