// Plan version history and templates.
import { G } from './g.js';
import { newDrill, newPlan, normDrill, normPlan } from './data.js';
import { clearHistory, freshIds, openDrawer, resetEditor, whenTxt } from './files.js';
import { closeModal, openModal } from './menu.js';
import { openPlanPick } from './planpick.js';
import { renderAll } from './render.js';
import { BUILTIN_TPL, STARTER_PLANS } from 'sport/samples.js';
import { modal } from './state.js';
import { HIST_MAX, forceHist, saveNow, store, touch } from './storage.js';
import { $, clone, esc, toast, uid } from './util.js';

/* ================= plan version history ================= */
export async function openHistory(){
  if(!store.idb){ toast('Version history needs the browser database, which is not available here'); return; }
  forceHist.add(G.plan.id); touch(); await saveNow();
  const h=((await store.get('hist:'+G.plan.id))||[]).slice().reverse();
  openModal(`<div class="shead" style="margin-bottom:6px"><h3>🕘 Versions of “${esc(G.plan.name)}”</h3><button class="btn" data-act="closeModal">Close</button></div>
   <p class="note" style="margin-top:0">A version is kept at most every 10 minutes while you edit (the last ${HIST_MAX}). Restoring keeps the current version in this list, so you can switch back.</p>
   ${h.length?h.map((v,i)=>`<div class="libitem"><div class="li"><b>${esc(whenTxt(v.t))}${i===0?' · current':''}</b><small>${esc(v.plan.name)} · ${v.plan.drills.length} drills · ${v.plan.drills.reduce((a,d)=>a+(+d.minutes||0),0)} min · ${v.plan.drills.reduce((a,d)=>a+d.lines.length+d.objects.length,0)} items</small></div>${i?`<div class="la"><button class="btn pri" data-act="histRestore" data-t="${v.t}">Restore</button><button class="btn" data-act="histCopy" data-t="${v.t}">Open as copy</button></div>`:''}</div>`).join(''):'<p>No versions yet.</p>'}`);
  modal.querySelector('.mcard').classList.add('wide'); }
export async function histPick(t,asCopy){ const h=(await store.get('hist:'+G.plan.id))||[]; const v=h.find(x=>x.t===+t); if(!v) return;
  if(asCopy){ const p=freshIds(normPlan(clone(v.plan))); delete p.rev; p.name+=` (${whenTxt(v.t)})`; p.updated=Date.now(); G.db.plans.push(p); G.plan=p; G.drill=p.drills[0]; }
  else { const keep={id:G.plan.id,rev:G.plan.rev}; const p=normPlan(clone(v.plan)); Object.assign(p,keep); p.updated=Date.now(); G.db.plans[G.db.plans.indexOf(G.plan)]=p; G.plan=p; G.drill=p.drills.find(d=>d.id===G.drill.id)||p.drills[0]; forceHist.add(p.id); }
  clearHistory(); resetEditor(); closeModal(); await saveNow(); renderAll(); toast(asCopy?'Opened the old version as a copy':'Version restored'); }

/* ================= plan templates ================= */
// The built-in templates (BUILTIN_TPL) are in the sport pack's samples.js.
export function tplToPlan(t){ const p=newPlan(t.name); p.drills=t.drills.map(d=>{ if(Array.isArray(d)){ const n=newDrill(d[0]); n.minutes=d[1]; n.notes=d[2]; return n; } const c=clone(d); c.id=uid(); delete c.libId; return normDrill(c); }); return p; }
// ＋ New plan (planpick.js): the coach's own templates, the starter practices by age or type, then the outlines.
const NP_CARDS=[['10 and under','green',['U8','8U','U10','10U']],['11 to 14','blue',['U12','12U','U14','14U']],['High school','amber',['U16','HS']],['Adults','violet',['Adult']],['Girls','violet',['Girls']],['Goalkeepers','violet',['GK']],['Flag football','teal',['Flag']],['Beach','teal',['Beach']]];
const npMin=t=>{ const n=t.drills.length, m=t.drills.reduce((a,d)=>a+(+(Array.isArray(d)?d[1]:d.minutes)||0),0); return m?m+' min':n+(n===1?' drill':' drills'); }, npCap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const npCut=s=>s.replace(/^\d+ (min|hours?) ?/,''); // the minutes have their own column
const npName=t=>{ const [who,...rest]=t.name.split(' · '), w=npCap(who.replace(/^🚩 Flag, /,'')), what=npCut(rest.join(' · ')); return what?w+': '+what:w; };
const npRow=(t,name,del)=>({act:'newFromTpl',v:t.id,name,small:npMin(t),del});
export function openNewPlan(){ const known=NP_CARDS.flatMap(c=>c[2]);
  openPlanPick({key:'coach',blank:'newFromTpl',note:'Pick a template. You get your own copy to change.',foot:'Save any plan as your own template with “Save as template” in the Plans panel.',
    top:[{act:'aiPlanOpen',name:'✨ AI practice'},{act:'aiSeasonOpen',name:'📅 AI season'}],
    sections:[{id:'mine',name:'My templates',groups:[{items:(G.db.templates||[]).map(t=>npRow(t,t.name,'delTpl'))}]},
      {id:'starter',name:'Starter practices',groups:[...NP_CARDS.map(([name,tone,ages])=>({name,tone,items:STARTER_PLANS.filter(t=>ages.includes(t.age)).map(t=>npRow(t,npName(t)))})),{name:'More',items:STARTER_PLANS.filter(t=>!known.includes(t.age)).map(t=>npRow(t,npName(t)))}]},
      {id:'outline',name:'Outlines',groups:[{name:'Drill names and minutes only',items:BUILTIN_TPL.map(t=>npRow(t,npCap(npCut(t.name))))}]}]}); }
export function newFromTpl(id){ const t=(G.db.templates||[]).find(x=>x.id===id)||BUILTIN_TPL.find(x=>x.id===id)||STARTER_PLANS.find(x=>x.id===id); const p=t?tplToPlan(t):newPlan(); G.db.plans.push(p); G.plan=p; G.drill=p.drills[0]; resetEditor(); saveNow(); closeModal(); renderAll(); openDrawer(); setTimeout(()=>{ $('#pName').focus(); $('#pName').select(); },60); }
export function saveTemplate(){ const name=prompt('Template name',G.plan.name); if(name===null) return; const t={id:uid(),name:name.trim()||G.plan.name,saved:Date.now(),drills:G.plan.drills.map(d=>{ const c=clone(d); delete c.libId; return c; })}; G.db.templates=[...(G.db.templates||[]),t]; saveNow(); toast('Saved as a template. Use ＋ New plan to start from it.'); }
