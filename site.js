(() => {
  "use strict";
  if (location.pathname === "/" && /^#(interests|appointments|education|publications|wip|awards|projects|lectures|presentations|teaching|professional|media|languages)$/.test(location.hash)) {
    location.replace("/cv/" + location.hash);
    return;
  }
  const byId = id => document.getElementById(id);
  const dlg = byId("find"), q=byId("q"), list=byId("results"), message=byId("status");
  const button=document.querySelector(".lens");
  if (!dlg || !dlg.showModal) return;
  let entries, composing=false;
  const normalize = text => text.normalize("NFKC").toLowerCase().replace(/[’‘]/g,"'").replace(/[“”]/g,'"');
  function create(tag, text) {
    const el=document.createElement(tag);
    el.textContent=text;
    return el;
  }
  function search() {
    if (!entries || composing) return;
    list.replaceChildren();
    const keywords=normalize(q.value.trim()).split(/\s+/).filter(Boolean);
    if (!keywords.length) {message.textContent=""; return}
    const hits=[];
    for (const row of entries) {
      if (!keywords.every(term=>row.all.includes(term))) continue;
      const score=keywords.reduce((sum,t)=>sum+Number(row.head.includes(t)),0);
      hits.push({row,score});
    }
    hits.sort((a,b)=>b.score-a.score);
    message.textContent=hits.length ? hits.length+" result"+(hits.length===1?"":"s") : "No results. Try a shorter search.";
    let offset=0;
    function more() {
      const batch=hits.slice(offset,offset+24);
      for(const {row} of batch){
        const li=document.createElement("li");
        const link=create("a",row.title);
        link.href=row.path;
        li.append(create("small",[row.kind,row.date].filter(Boolean).join(" · ")),link);
        const text=normalize(row.text);
        const start=keywords.map(k=>text.indexOf(k)).find(n=>n>=0);
        if(start!==undefined) {
          const pos=Math.max(0,start-56);
          li.append(create("p",(pos?"…":"")+row.text.slice(pos,pos+165)+(row.text.length>pos+165?"…":"")));
        }
        list.append(li);
      }
      offset+=batch.length;
      if(offset<hits.length) {
        const li=document.createElement("li"),next=create("button","More results ↓");
        next.onclick=()=>{li.remove();more()};
        li.append(next);list.append(li);
      }
    }
    more();
  }
  button.hidden=false;
  button.addEventListener("click",async()=>{
    dlg.showModal();q.focus();
    if(entries)return;
    message.textContent="Loading…";
    try {
      const resp=await fetch("/library.json");
      if(!resp.ok)throw Error("Index unavailable");
      const rows=await resp.json();
      if (!rows.every(row=>Array.isArray(row) && row.length===5 && row.every(v=>typeof v==="string") &&
          /^\/(?:cv|(?:blog|papers|linkedin(?:\/articles)?)\/[a-zA-Z0-9_-]+)\/$/.test(row[2]))) {
        throw Error("Unexpected search record");
      }
      entries=rows.map(([kind,title,path,date,text])=>({kind,title,path,date,text,head:normalize(title),all:normalize([title,kind,date,text].join(" "))}));
      search();
    }catch{message.textContent="The search index could not be loaded. Close and reopen to retry."}
  });
  q.addEventListener("compositionstart",()=>composing=true);
  q.addEventListener("compositionend",()=>{composing=false;search()});
  q.addEventListener("input",search);
  q.addEventListener("keydown",e=>{if(e.key==="Escape"&&!e.isComposing){e.preventDefault();dlg.close()}});
  dlg.addEventListener("click",e=>{if(e.target!==dlg)return; const b=dlg.getBoundingClientRect(); if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dlg.close()});
})();
