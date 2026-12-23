// Drill library.
import { G } from './g.js';
import { ACT } from './actions.js';
import { drillSVG } from './draw.js';
import { resetEditor } from './files.js';
import { closeModal, openModal } from './menu.js';
import { renderAll } from './render.js';
import { runIdx } from './run.js';
import { STARTER_PACK, TAG_PRESETS } from 'sport/samples.js';
import { modal } from './state.js';
import { saveNow, touch } from './storage.js';
import { $, clone, esc, fmtDate, toast, uid } from './util.js';
import { SPORT, TERM } from 'sport/sport.js';

/* ================= drill library ================= */
// Suggested tags (TAG_PRESETS) are in the sport pack's samples.js.
G.libQuery='', G.libTags=[], G.libSort='name', G.libShow='all';
// The sport's starter drill pack (STARTER_PACK in samples.js, built into the app, never saved
// in the coach's data) lists beside the coach's own drills. Show: All / My drills / Starter pack.
const libPool=()=>[...(G.libShow==='starter'?[]:(G.db.library||[])),...(G.libShow==='mine'?[]:STARTER_PACK)];
export const libAllTags=()=>[...new Set([...(G.db.library||[]).flatMap(x=>x.tags)])].sort((a,b)=>a.localeCompare(b));
export function libDrillCopy(d){ const c=clone(d); delete c.libId; c.objects.forEach(o=>o.id=o.id||uid()); return c; }
export function openLibSave(){
  const ex=G.drill.libId&&G.db.library.find(x=>x.id===G.drill.libId), cur=new Set(ex?ex.tags:[]);
  const tags=[...new Set([...TAG_PRESETS,...libAllTags(),...cur])];
  openModal(`<h3>📚 Save to drill library</h3><p class="note" style="margin-top:0">The library keeps drills you reuse. Add a saved drill to any plan later.</p>
   <label class="fld">Name<input id="lsName" maxlength="80" value="${esc(G.drill.name)}"></label>
   <div class="mlab">Tags <span class="note">(tap to choose)</span></div><div class="tagrow" id="lsTags">${tags.map(t=>`<button class="tag ${cur.has(t)?'on':''}" data-act="tagToggle" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
   <div class="libtop"><input id="lsNew" placeholder="New tag, then Add" maxlength="24"><button class="btn" data-act="tagAdd">Add</button></div>
   <div class="row">${ex?`<button class="btn" data-act="libSaveNew">Save as new</button><button class="btn pri" data-act="libSaveGo" data-v="update">Update library copy</button>`:`<button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" data-act="libSaveGo">Save</button>`}</div>`);
  $('#lsNew').addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); ACT.tagAdd(); } });
}
export function libSaveGo(update){
  const name=($('#lsName').value||'').trim()||G.drill.name||'Drill', tags=[...document.querySelectorAll('#lsTags .tag.on')].map(b=>b.dataset.v);
  const copy=libDrillCopy(G.drill); copy.name=name;
  let e=update&&G.db.library.find(x=>x.id===G.drill.libId);
  if(e){ e.drill=copy; e.tags=tags; e.saved=Date.now(); }
  else { e={id:uid(),tags,saved:Date.now(),drill:copy}; G.db.library.push(e); }
  G.drill.libId=e.id; touch(); saveNow(); closeModal(); toast(update?'Library copy updated':'Saved to the library'); }
export function openLibrary(){
  openModal(`<div class="shead" style="margin-bottom:8px"><h3>📚 Drill library</h3><button class="btn" data-act="closeModal">Close</button></div>
   <div class="libtop"><input id="libQ" type="search" placeholder="Search drills and notes" value="${esc(G.libQuery)}">${STARTER_PACK.length?`<select id="libShow" class="csel" aria-label="Show"><option value="all">All drills</option><option value="mine">My drills</option><option value="starter">⭐ Starter pack</option></select>`:''}<select id="libSort" class="csel" aria-label="Sort"><option value="name">A–Z</option><option value="old">Least recently run</option><option value="rated">👍 Best rated</option></select></div>
   <div class="tagrow" id="libTagRow"></div><div id="libList"></div>`);
  modal.querySelector('.mcard').classList.add('wide');
  $('#libQ').addEventListener('input',e=>{ G.libQuery=e.target.value; renderLibList(); });
  const sh=$('#libShow'); if(sh){ sh.value=G.libShow; sh.addEventListener('change',e=>{ G.libShow=e.target.value; renderLibList(); }); }
  $('#libSort').value=G.libSort; $('#libSort').addEventListener('change',e=>{ G.libSort=e.target.value; renderLibList(); });
  renderLibList(); }
export function renderLibList(){ const box=$('#libList'); if(!box) return;
  const pool=libPool(), all=[...new Set(pool.flatMap(x=>x.tags))].sort((a,b)=>a.localeCompare(b)); G.libTags=G.libTags.filter(t=>all.includes(t));
  $('#libTagRow').innerHTML=all.map(t=>`<button class="tag ${G.libTags.includes(t)?'on':''}" data-act="libFilter" data-v="${esc(t)}">${esc(t)}</button>`).join('');
  const q=G.libQuery.trim().toLowerCase();
  const items=pool.filter(x=>G.libTags.every(t=>x.tags.includes(t))&&(!q||(x.drill.name+' '+x.drill.notes+' '+x.tags.join(' ')).toLowerCase().includes(q))).sort(G.libSort==='rated'?(a,b)=>((b.up||0)-(b.down||0))-((a.up||0)-(a.down||0))||a.drill.name.localeCompare(b.drill.name):G.libSort==='old'?(a,b)=>(a.lastUsed||0)-(b.lastUsed||0)||a.drill.name.localeCompare(b.drill.name):(a,b)=>a.drill.name.localeCompare(b.drill.name));
  if(!pool.length){ box.innerHTML=`<p class="note">Your library is empty. Open a drill, then tap <b>📚 Save to library</b> (☰ → the drill’s › → More for this drill).</p>`; return; }
  box.innerHTML=items.length?items.map((x,i)=>`<div class="libitem">${drillSVG(x.drill,'lib'+i,0)}<div class="li"><b>${esc(x.drill.name)}</b><small>${x.up||x.down?`<span class="librate" title="From your practice reviews">${x.up?'👍'+x.up:''}${x.up&&x.down?' ':''}${x.down?'👎'+x.down:''}</span> · `:''}${x.starter?'<span class="libstar">⭐ Starter pack</span> · ':x.lastUsed?`Last run ${fmtDate(new Date(x.lastUsed).toISOString().slice(0,10))} · ${x.uses}× · `:'Never run · '}${+x.drill.minutes||0} min · ${(SPORT.viewNames||{full:'Full '+TERM.area,half:'Half '+TERM.area,zone:'Zone',halfL:'Half '+TERM.area,zoneL:'Zone'})[x.drill.view]||''}</small><div class="tagrow" style="margin:4px 0 0">${x.tags.map(t=>`<span class="tag s">${esc(t)}</span>`).join('')}</div>${x.starter&&x.drill.notes?`<small class="libnote">${esc(x.drill.notes.split('\n')[0])}</small>`:''}</div><div class="la"><button class="btn pri" data-act="libAdd" data-id="${x.id}">＋ Add to plan</button>${x.starter?'':`<button class="btn danger" data-act="libDel" data-id="${x.id}">Delete</button>`}</div></div>`).join(''):`<p class="note">No drills match.</p>`; }
export function libAdd(id){ const x=G.db.library.find(e=>e.id===id)||STARTER_PACK.find(e=>e.id===id); if(!x) return; const d=clone(x.drill); d.id=uid(); if(x.starter) delete d.libId; else d.libId=x.id; d.objects.forEach(o=>o.id=uid());
  // keep line actors pointing at the copied objects
  const map={}; x.drill.objects.forEach((o,i)=>map[o.id]=d.objects[i].id); d.lines.forEach(l=>{ l.id=uid(); if(l.actor) l.actor=map[l.actor]||null; });
  G.plan.drills.splice(runIdx()+1,0,d); G.drill=d; resetEditor(); touch(); saveNow(); closeModal(); renderAll(); toast(`Added “${d.name}” to ${G.plan.name}`); }
(()=>{ const st=document.createElement('style'); st.textContent=`.libstar{color:#a16207;font-weight:600}.librate{font-weight:600;color:#334155}.libnote{display:block;color:#475569;margin-top:3px}
@media (max-width:520px){.libtop{flex-wrap:wrap}.libtop input{flex:1 1 100%}.libtop select{flex:1 1 0;min-width:0}
.libitem{flex-wrap:wrap;align-items:flex-start}.libitem svg{width:110px}.libitem .li{flex:1 1 140px}.libitem .la{flex:1 1 100%;flex-direction:row}.libitem .la .btn{flex:1}}`; document.head.append(st); })();
