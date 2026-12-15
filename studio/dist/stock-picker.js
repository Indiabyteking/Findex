(() => {
  "use strict";
  function open(onPick,allowed=null) {
    const dialog=document.createElement("dialog");
    dialog.className="q-stock-picker";
    dialog.setAttribute("aria-labelledby","q-stock-title");
    dialog.innerHTML=`<div class="row between"><h3 id="q-stock-title">选择股票或 ETF</h3>
      <button type="button" class="btn small ghost" data-close>关闭</button></div>
      <div class="q-stock-filters"><input type="search" aria-label="搜索股票" placeholder="股票代码、简称或拼音首字母" autofocus>
      <select aria-label="交易板块"><option value="">全部板块</option>${["场内ETF","沪市主板","深市主板","创业板","科创板","北交所"].map(b=>`<option>${b}</option>`).join("")}</select></div>
      <small class="small-text" data-count role="status"></small>
      <div class="q-stock-list"></div><div class="row between"><button class="btn small" type="button" data-prev>上一页</button>
      <span class="small-text" data-page></span><button class="btn small" type="button" data-next>下一页</button></div>`;
    const el=s=>dialog.querySelector(s), input=el("input"), board=el("select"), list=el(".q-stock-list");
    const size=50;
    let page=0;
    function draw() {
      const {total,items}=FinStocks.search(input.value,board.value,(page+1)*size,allowed);
      const pages=Math.max(1,Math.ceil(total/size));
      if (page>=pages) {page=pages-1;return draw();}
      list.replaceChildren();
      for (const stock of items.slice(page*size)) {
        const button=document.createElement("button");
        button.type="button"; button.dataset.stock=stock.id;
        const name=document.createElement("strong"), code=document.createElement("span");
        name.textContent=stock.name; code.textContent=stock.code+" · "+stock.board;
        button.append(name,code); list.append(button);
      }
      if (!total) list.textContent="没有匹配的证券";
      el("[data-count]").textContent=total.toLocaleString()+" 条 · 含历史证券 · 名录 "+FinStocks.catalog.date;
      el("[data-page]").textContent=page+1+" / "+pages;
      el("[data-prev]").disabled=page===0; el("[data-next]").disabled=page+1>=pages;
      list.scrollTop=0;
    }
    input.oninput=board.onchange=()=>{page=0;draw();};
    el("[data-prev]").onclick=()=>{page--;draw();}; el("[data-next]").onclick=()=>{page++;draw();};
    input.onkeydown=e=>{
      if(e.key==="ArrowDown"){e.preventDefault();list.firstElementChild?.focus();}
      if(e.key==="Enter" && input.value.trim()){e.preventDefault();list.firstElementChild?.click();}
    };
    list.onkeydown=e=>{
      if(e.key==="Enter" && e.target.matches("[data-stock]")) {e.preventDefault();e.target.click();return;}
      if(e.key==="ArrowDown" || e.key==="ArrowUp") {
        e.preventDefault(); (e.key==="ArrowDown"?e.target.nextElementSibling:e.target.previousElementSibling)?.focus();
      }
    };
    list.onclick=e=>{
      const stock=FinStocks.resolve(e.target.closest("[data-stock]")?.dataset.stock);
      if(stock) {dialog.close();onPick(stock);}
    };
    el("[data-close]").onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog); draw(); dialog.showModal(); input.focus();
    FinStocks.sync().then(()=>{if(dialog.open) draw();});
  }
  globalThis.FinStockPicker=Object.freeze({open});
})();
