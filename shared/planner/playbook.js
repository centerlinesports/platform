// Playbook: the plays a coach calls in games, kept beside the practice plans (football first).
// A sport opts in by importing this module (after actions.js) and exporting PLAYBOOK from its
// samples.js: {view, formations:[{id,name,side?,objs()}], samples(), tags:[…], flipWords:[[a,b],…],
// first (true: a new device opens on the Playbook tab), practiceLabel (the other tab's name, 'Plans' if unset),
// sides ([[side, label]] for the ＋ Play tabs, ids offense|defense|special|flag; football's labels if unset;
// formations may carry group (a heading) and view), sheetHint (example tags in the call sheet button),
// pack ([{id,tags,drill}] ready-made plays, never saved until added), packFilters (its filter chips; football's if unset) and books ([{id,name,note,plays:[pack ids]}]
// age-level sets of the pack)}.
//
// How it is stored: the playbook is one plan with book:true, and each play is a drill in it with
// a few more fields (call, formation, tags). So plays save, sync, export, undo and keep version
// history exactly like practice plans, with no new storage code. The Plans panel shows it on the
// Playbook tab and hides it from the Practice tab. Saved formations live on that plan too.
//
// A practice "team period" links to plays: drill.plays = [play ids], drill.playIx = the one on
// the field. The drill holds a copy of that play's drawing so everything else (run practice,
// print, video, share) works unchanged; the copy is refreshed whenever the play changes
// (drill.playSig is the play's drawing hash when it was copied).
import { G } from './g.js';
import { DBNAME, isCarry } from './constants.js';
import { ACT } from './actions.js';
import { DRILL_KEYS, blankDrill, drillExtra, newDrill, newPlan, saveSettings, setDrillExtra } from './data.js';
import { closeDrawer, isNarrow, resetEditor } from './files.js';
import { closeModal, openModal } from './menu.js';
import { GO_ICON, renderAll } from './render.js';
import { modal } from './state.js';
import { save, saveNow, touch } from './storage.js';
import { AI_PACK, SPORT, TERM } from 'sport/sport.js';
import { PLAYBOOK } from 'sport/samples.js';
import { $, clone, esc, toast, uid } from './util.js';

/* ---------------- the playbook plan ---------------- */
export const isBook=p=>!!(p&&p.book);
// A sport whose Playbook is not the main tab (hockey) lets 🟢 Rookie hide it (level.js); football's never hides.
G.pbOptional=PLAYBOOK.first===false;
export const bookOf=()=>G.db&&G.db.plans.find(isBook);
const pbPractices=()=>G.db.plans.filter(p=>!p.book);
const pbUntouched=p=>p.sample&&p.sample===p.updated;
function pbNewBook(){ const b=newPlan('Playbook'); b.book=true; b.drills=PLAYBOOK.samples(); b.formations=[]; b.sample=b.updated; b.added=b.drills.filter(d=>d.newIn).map(d=>d.name); b.drills.forEach(d=>delete d.newIn); return b; }
// A sample play that came in a later version (newIn) is added once to a playbook that was made
// before it, unless the playbook already has a play by that name. b.added remembers it, so a play
// the coach deletes does not come back.
function pbAddNew(b){ let n=0; const seen=new Set(b.added||[]);
  for(const d of PLAYBOOK.samples()) if(d.newIn&&!seen.has(d.name)){ seen.add(d.name); if(!b.drills.some(x=>x.name===d.name)){ delete d.newIn; b.drills.push(d); n++; } }
  if(seen.size!==(b.added||[]).length){ b.added=[...seen]; if(n&&!pbUntouched(b)) b.updated=Date.now(); else if(n) b.sample=b.updated; return true; } return false; }
// Exactly one playbook, and at least one practice plan. Two playbooks happen when two devices
// both edited theirs before syncing (sync keeps both) or after an import: merge the plays.
export function ensureBook(){
  if(!G.db) return false; let changed=false; const books=G.db.plans.filter(isBook);
  if(!books.length){ G.db.plans.push(pbNewBook()); changed=true; }
  else if(books.length>1){
    const main=books.find(b=>!pbUntouched(b))||books[0];
    for(const b of books){ if(b===main) continue;
      if(!pbUntouched(b)) for(const d of b.drills){ const ex=main.drills.find(x=>x.id===d.id);
        if(!ex) main.drills.push(d);
        else if(JSON.stringify(ex)!==JSON.stringify(d)){ const c=clone(d); c.id=uid(); c.name+=' (other device)'; main.drills.push(c); } }
      for(const f of b.formations||[]) if(!(main.formations||[]).some(x=>x.id===f.id)) (main.formations=main.formations||[]).push(f);
      G.db.plans=G.db.plans.filter(p=>p!==b);
      if(G.plan===b){ G.plan=main; G.drill=main.drills.find(x=>x.id===(G.drill&&G.drill.id))||main.drills[0]; resetEditor(); } }
    main.updated=Date.now(); delete main.sample; changed=true; }
  if(!pbPractices().length){ G.db.plans.push(newPlan()); changed=true; }
  const b=bookOf(); if(!Array.isArray(b.formations)){ b.formations=[]; }
  if(pbAddNew(b)) changed=true;
  return changed; }

/* ---------------- tabs ---------------- */
const PB_SEEN=DBNAME+'.playbook';
G.pbLastPlay='', G.pbLastPrac='', G.pbPracDrill='', G.pbQ='', G.pbTag='';
const pbPracHidden=()=>G.settings.practiceTab==='hide';
function pbGoBook(){ const b=bookOf(); if(!b||G.plan===b) return; G.pbLastPrac=G.plan.id; G.plan=b; G.drill=b.drills.find(d=>d.id===G.pbLastPlay)||b.drills[0]; resetEditor(); saveNow(); }
function pbGoPractice(){ if(!isBook(G.plan)) return; G.pbLastPlay=G.drill.id; const ps=pbPractices();
  G.plan=ps.find(p=>p.id===G.pbLastPrac)||[...ps].sort((a,b)=>(b.updated||0)-(a.updated||0))[0]; G.drill=G.plan.drills.find(d=>d.id===G.pbPracDrill)||G.plan.drills[0]; resetEditor(); saveNow(); }

/* ---------------- linked team periods ---------------- */
const pbSig=p=>{ const s=JSON.stringify([p.objects,p.lines,p.captions,p.view,...(Object.keys(DRILL_KEYS).length?[drillExtra(p)]:[])]); let h=5381; for(let i=0;i<s.length;i++) h=((h<<5)+h+s.charCodeAt(i))|0; return String(h>>>0); };
export const linkedPlays=d=>{ const b=bookOf(); return b&&Array.isArray(d.plays)?d.plays.map(id=>b.drills.find(x=>x.id===id)).filter(Boolean):[]; };
// Copy the play on show into the practice drill if the play changed since it was copied.
export function syncLinked(d){
  if(!d||!Array.isArray(d.plays)||!d.plays.length) return false; const b=bookOf(); if(!b) return false;
  const ix=Math.max(0,Math.min(+d.playIx||0,d.plays.length-1)), p=b.drills.find(x=>x.id===d.plays[ix]); if(!p) return false;
  const sig=pbSig(p); if(d.playSig===sig) return false;
  const c=clone(p); d.objects=c.objects; d.lines=c.lines; d.captions=c.captions||{}; d.view=c.view; d.nets=c.nets; setDrillExtra(d,c); d.playSig=sig; return true; }

/* ---------------- hooks into the core ---------------- */
G.hooks.pre.push(()=>{
  if(!G.db) return;
  if(ensureBook()) save();
  // A new device, or the first start after the Playbook arrived, opens on the Playbook tab.
  let seen=true; try{ seen=!!localStorage.getItem(PB_SEEN); if(!seen) localStorage.setItem(PB_SEEN,'1'); }catch(e){}
  if(((!seen&&PLAYBOOK.first!==false)||pbPracHidden())&&!G.run&&!isBook(G.plan)) pbGoBook();
  const book=isBook(G.plan); document.body.classList.toggle('book',book); document.body.classList.toggle('noprac',pbPracHidden());
  if(book) G.pbLastPlay=G.drill.id; else { G.pbLastPrac=G.plan.id; G.pbPracDrill=G.drill.id; }
  if(!book&&syncLinked(G.drill)){ G.selection=null; touch(); save(); }
});
G.hooks.drawer.push(pbRenderPanel);
G.hooks.settings.push(()=>{
  const g=document.querySelector('.pane[data-tab="rink"] .mgrid'); if(!g||$('#sPrac')) return;
  g.insertAdjacentHTML('beforeend',`<span>${esc(PLAYBOOK.practiceLabel||'Plans')} tab</span><select id="sPrac"><option value="show">Show: Playbook and ${esc(PLAYBOOK.practiceLabel||'Plans')}</option><option value="hide">Hide: Playbook only</option></select>`);
  const s=$('#sPrac'); s.value=pbPracHidden()?'hide':'show';
  s.addEventListener('change',()=>{ G.settings.practiceTab=s.value; saveSettings(); if(s.value==='hide') pbGoBook(); renderAll(); }); });

/* ---------------- Plans panel: tabs, play list, this play ---------------- */
const pbCss=document.createElement('style'); pbCss.textContent=`
.pbtabs{display:flex;gap:4px;background:#f1f5f9;border-radius:10px;padding:3px;margin:8px 0 2px}
.pbtabs button{flex:1;border:0;background:none;padding:9px 4px;border-radius:8px;font-weight:700;font-size:14px;color:#475569}
.pbtabs button.on{background:#fff;color:#1e3a8a;box-shadow:0 1px 3px rgba(0,0,0,.15)}
body.noprac .pbtabs{display:none}
#pbSec{display:none}
body.book #pbSec{display:block}
body.book #drawerBody [data-sec="plans"],body.book #drawerBody [data-sec="plan"],body.book [data-sec="drill"] .mrow,body.book #stnBox,body.book [data-act="libSave"]{display:none!important}
.pbtop{display:flex;gap:6px;margin:8px 0 6px}
.pbtop input{flex:1;min-width:0;border:1px solid #cbd5e1;border-radius:9px;padding:8px 10px;font-size:16px}
.pbchips{display:flex;gap:5px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px}
.pbchips::-webkit-scrollbar{display:none}
.pbchips .tag{flex:0 0 auto}
.pbg{margin-top:8px}
.pbg h4{display:flex;justify-content:space-between;align-items:center;margin:4px 0;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:#475569}
.pbg h4 small{font-weight:500;text-transform:none;letter-spacing:0;color:var(--muted)}
.pbi{display:flex;gap:9px;align-items:center;padding:6px 7px;border-radius:10px;border:1px solid transparent;margin:3px 0;cursor:pointer}
.pbi.on{background:var(--accentBg);border-color:#bfdbfe}
.pbi svg{flex:0 0 auto;border-radius:6px;border:1px solid #cbd5e1}
.pbi .t{flex:1;min-width:0}
.pbi b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pbi small{color:var(--muted);font-size:11.5px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pbcall{flex:0 0 auto;font:700 11px ui-monospace,Menlo,monospace;background:#0f172a;color:#fff;border-radius:6px;padding:3px 6px;max-width:70px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pbempty{color:var(--muted);font-size:13px;margin:10px 2px}
#pbPlay .tagrow{margin-top:2px}
#pbPlay .row{justify-content:flex-start}
.pbadge{font:700 10px system-ui,sans-serif;background:#0f172a;color:#fff;border-radius:5px;padding:2px 5px;margin-right:5px;vertical-align:1px}
.pblink .tag{display:inline-flex;gap:5px;align-items:center}
.pblink .tagrow{max-height:190px;overflow-y:auto}
.pbpickh .btn{color:var(--ink,#0f172a)}
.pblink .tag code{font:700 11px ui-monospace,Menlo,monospace}
#pbChip{position:absolute;left:10px;top:10px;z-index:6;background:rgba(15,23,42,.86);color:#fff;border-radius:10px;padding:5px 10px;font-size:12.5px;line-height:1.3;pointer-events:none;max-width:60%}
#pbChip b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#pbChip code{font:700 11.5px ui-monospace,Menlo,monospace;background:#facc15;color:#111;border-radius:4px;padding:1px 5px;margin-right:5px}
body.running #pbChip{display:none}
.v3d #pbChip{top:auto;bottom:10px} /* 🧊 3D: the camera bar has the top */
@media (max-width:500px){#pbChip{font-size:11px;padding:3px 7px;left:6px;top:6px;max-width:58%}#pbChip b{font-size:12px}#pbChip code{font-size:10.5px}}
.fgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px;margin:6px 0 10px}
.fcard{border:1px solid #cbd5e1;border-radius:10px;padding:6px;text-align:center;font-size:12.5px;font-weight:600;background:#fff;color:inherit;position:relative}
.fcard svg{width:100%;height:auto;border-radius:6px;display:block;margin-bottom:4px}
.fcard .fx{position:absolute;top:2px;right:2px;border:0;background:#fff;border-radius:50%;width:24px;height:24px;font-size:13px;color:#b91c1c}
.pbgrp{font-size:11.5px;color:var(--muted);font-weight:700;margin:2px 0 -2px}
.pbpackbtn,.pbbooks .btn{height:auto;min-height:44px;padding:7px 11px}
.pbpackbtn{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;text-align:left;margin:2px 0 10px;background:var(--accentBg);border-color:#bfdbfe}
.pbpackbtn span,.pbbooks span{font-size:12px;color:var(--muted);font-weight:500}
.pbbooks{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px;margin:4px 0 6px}
.pbbooks .btn{display:flex;flex-direction:column;align-items:flex-start;gap:1px;text-align:left;white-space:normal;min-width:0}
.pbprow{display:flex;gap:9px;align-items:center;padding:6px 2px;border-bottom:1px solid var(--line)}
.pbprow svg{flex:0 0 auto;border-radius:6px;border:1px solid #cbd5e1}
.pbprow .t{flex:1;min-width:0}
.pbprow b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pbprow small{color:var(--muted);font-size:11.5px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pbok{flex:0 0 auto;font-size:12px;color:#15803d;font-weight:700}
.pbsub{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:#475569;font-weight:700;margin:12px 0 4px}
.pbseg{display:flex;gap:4px;background:#f1f5f9;border-radius:9px;padding:3px;margin:4px 0 10px}
.pbseg button{flex:1;border:0;background:none;padding:7px 4px;border-radius:7px;font-weight:700;font-size:13px;color:#475569}
.pbseg button.on{background:#fff;color:#1e3a8a;box-shadow:0 1px 3px rgba(0,0,0,.15)}
.pbpick{max-height:min(260px,36vh);overflow-y:auto;border:1px solid var(--line);border-radius:10px;padding:2px 6px}
.pbpick label{display:flex;gap:8px;align-items:center;padding:5px 2px;border-bottom:1px solid var(--line);font-size:14px}
.pbpick label:last-child{border-bottom:0}
.pbpick .t{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pbpick label[hidden]{display:none}
.pbpickh{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:4px 0 6px;font-size:13px;color:var(--muted)}
.pbpace.fast{color:#b45309}
.pbpace .btn{margin-left:4px}
.pbsel{display:block;width:100%;margin-top:3px;border:1px solid #cbd5e1;border-radius:9px;padding:8px;font-size:16px;background:#fff}
.pbnums{display:flex;gap:8px 18px;flex-wrap:wrap;align-items:center;font-size:14px;margin:4px 0}
.pbnums input{width:64px;border:1px solid #cbd5e1;border-radius:8px;padding:6px;font-size:16px}
@media print{
 #printArea.pb{font:10pt/1.3 -apple-system,Helvetica,Arial,sans-serif}
 #printArea.pb h1{font-size:15pt;margin:0 0 2pt}
 #printArea .wbs{display:flex;flex-wrap:wrap;gap:10pt}
 #printArea .wb{width:4.5in;height:2.5in;border:1pt dashed #555;padding:4pt;box-sizing:border-box;break-inside:avoid;page-break-inside:avoid;display:grid;gap:0;overflow:hidden}
 #printArea .wb.t{grid-template-columns:repeat(4,1fr);grid-auto-rows:1fr}
 #printArea .wb.p{grid-template-columns:repeat(3,1fr);grid-auto-rows:1fr}
 #printArea .wb>div{border:.5pt solid #999;padding:2pt 3pt;font-size:7.5pt;line-height:1.1;overflow:hidden}
 #printArea .wb b{font:700 10pt ui-monospace,Menlo,monospace;color:#b91c1c;display:block}
 #printArea .wb svg{width:100%;height:auto;display:block}
 #printArea .cs{columns:2;column-gap:14pt}
 #printArea .cs section{break-inside:avoid;page-break-inside:avoid;margin:0 0 8pt;border:1pt solid #333}
 #printArea .cs h3{margin:0;background:#111;color:#fff;padding:2pt 6pt;font-size:10pt;text-transform:uppercase;letter-spacing:.04em;-webkit-print-color-adjust:exact;print-color-adjust:exact}
 #printArea .cs p{margin:0;padding:2pt 6pt;border-top:.5pt solid #bbb;display:flex;justify-content:space-between;gap:8pt}
 #printArea .cs p i{font:700 9.5pt ui-monospace,Menlo,monospace;font-style:normal;color:#b91c1c}
}`; document.head.append(pbCss);

const pbBody=$('#drawerBody');
// Tab order follows PLAYBOOK.first: football puts Playbook first, hockey keeps Plans first.
const pbTabBook=`<button role="tab" data-act="pbTab" data-v="book">${SPORT.emoji} Playbook</button>`, pbTabPrac=`<button role="tab" data-act="pbTab" data-v="prac">📋 ${esc(PLAYBOOK.practiceLabel||'Plans')}</button>`;
pbBody.insertAdjacentHTML('afterbegin',`<div class="pbtabs" role="tablist" aria-label="Playbook or practice">${PLAYBOOK.first===false?pbTabPrac+pbTabBook:pbTabBook+pbTabPrac}</div>
<div class="sec" id="pbSec" data-sec="book"><div class="sech"><span>Playbook</span><span class="edit-only"><button class="sm" data-act="pbPrint">🖨 Print</button> <button class="sm" data-act="pbNew">＋ Play</button></span></div>
<div class="pbtop"><input id="pbQ" type="search" placeholder="Search plays, calls, tags" aria-label="Search plays" autocomplete="off"></div><div class="pbchips" id="pbChips"></div><div id="pbList"></div></div>`);
$('[data-sec="drill"] .dcard').insertAdjacentHTML('afterend','<div id="pbPlay"></div>');
$('#addDrillBox [data-act="library"]').insertAdjacentHTML('afterend',`<button data-act="pbAdd">${SPORT.emoji} From the Playbook</button>`);
$('#stage').insertAdjacentHTML('beforeend','<div id="pbChip" hidden></div>');
$('#pbQ').addEventListener('input',e=>{ G.pbQ=e.target.value; pbRenderList(); });

const pbTagsOf=d=>Array.isArray(d.tags)?d.tags:[];
function pbAllTags(){ const b=bookOf(), have=new Set(b?b.drills.flatMap(pbTagsOf):[]); return [...PLAYBOOK.tags.filter(t=>have.has(t)),...[...have].filter(t=>!PLAYBOOK.tags.includes(t)).sort()]; }
function pbShown(){ const b=bookOf(); if(!b) return []; const q=G.pbQ.trim().toLowerCase();
  return b.drills.filter(d=>(!G.pbTag||pbTagsOf(d).includes(G.pbTag))&&(!q||[d.name,d.call,d.formation,d.notes,...pbTagsOf(d)].join(' ').toLowerCase().includes(q))); }
// A small picture of a play: only the part of the field with players and lines, turned so the
// long side runs across, in team colors. light:true for print (white background).
// PLAYBOOK.mini {bg, ink} sets the picture's surface (football: grass with white lines; hockey: ice).
export function playMini(d,w=72,h=48,light=false){
  const M=PLAYBOOK.mini||{}, bg=light?'#fff':(M.bg||'#3f8a42');
  const pts=[...d.objects.filter(o=>o.type==='player'||o.type==='puck'),...d.lines.flatMap(l=>l.points)];
  if(!pts.length) return `<svg width="${w}" height="${h}" viewBox="0 0 3 2" style="background:${bg}"></svg>`;
  let x0=Math.min(...pts.map(p=>p.x)), x1=Math.max(...pts.map(p=>p.x)), y0=Math.min(...pts.map(p=>p.y)), y1=Math.max(...pts.map(p=>p.y));
  const pad=4; x0-=pad; x1+=pad; y0-=pad; y1+=pad;
  const turn=(x1-x0)<(y1-y0); // turn it so the offense goes up the picture
  const T=turn?(p=>[p.y-y0,x1-p.x]):(p=>[p.x-x0,p.y-y0]), vw=turn?y1-y0:x1-x0, vh=turn?x1-x0:y1-y0;
  const f=n=>Math.round(n*10)/10, ink=light?'#111':(M.ink||'#fff'), k=Math.max(vw,vh)/70;
  const lines=d.lines.map(l=>{ const dash=l.kind==='pass'?`${f(3*k)} ${f(2.4*k)}`:l.kind==='back'||l.kind==='backpuck'?`${f(1.2*k)} ${f(2*k)}`:'';
    const c=l.color==='#111827'||(!light&&!M.ink&&l.color==='#ffffff')?ink:l.color;
    return `<polyline points="${l.points.map(p=>T(p).map(f).join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${f((isCarry(l.kind)?2.6:1.8)*k)}"${dash?` stroke-dasharray="${dash}"`:''} stroke-linecap="round" stroke-linejoin="round"/>`; }).join('');
  const team=t=>(G.settings.teams[t]||G.settings.teams.A).color;
  const objs=d.objects.filter(o=>o.type==='player').map(o=>{ const [x,y]=T(o); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2.3*k)}" fill="${team(o.team)}" stroke="${light?'#111':'#fff'}" stroke-width="${f(.7*k)}"/>`; }).join('');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${f(vw)} ${f(vh)}" preserveAspectRatio="xMidYMid meet" style="background:${bg}" aria-hidden="true">${lines}${objs}</svg>`; }

function pbRenderList(){ const box=$('#pbList'); if(!box||!isBook(G.plan)) return;
  const tags=pbAllTags(); if(G.pbTag&&!tags.includes(G.pbTag)) G.pbTag='';
  $('#pbChips').innerHTML=['',...tags].map(t=>`<button class="tag ${G.pbTag===t?'on':''}" data-act="pbFilter" data-v="${esc(t)}">${t?esc(t):'All'}</button>`).join('');
  const list=pbShown(), groups=new Map();
  for(const d of list){ const f=(d.formation||'').trim()||'Other'; if(!groups.has(f)) groups.set(f,[]); groups.get(f).push(d); }
  box.innerHTML=list.length?[...groups].map(([f,ps])=>`<div class="pbg"><h4><span>${esc(f)}</span><small>${ps.length} play${ps.length>1?'s':''}</small></h4>${ps.map(d=>`<div class="pbi ${d===G.drill?'on':''}" role="button" tabindex="0" aria-current="${d===G.drill}" data-act="pbOpen" data-id="${d.id}">${playMini(d)}<div class="t"><b>${esc(d.name)}</b><small>${esc(pbTagsOf(d).join(' · ')||'No tags')}</small></div>${d.call?`<span class="pbcall">${esc(d.call)}</span>`:''}<button class="goin" data-act="drillInfo" data-id="${d.id}" aria-label="Details of ${esc(d.name||'Play')}" title="Call, formation, tags and notes">${GO_ICON}</button></div>`).join('')}</div>`).join('')
    :`<p class="pbempty">No plays match. Clear the search or pick All.</p>`;
  if((PLAYBOOK.pack||[]).length&&!G.pbQ&&!G.pbTag) box.insertAdjacentHTML('beforeend',`<button class="btn pbpackbtn" data-act="pbPack" style="margin-top:10px"><b>📚 Play pack</b><span>${PLAYBOOK.pack.length} ready-made plays and playbooks by age</span></button>`); }

function pbRenderPanel(){
  const book=isBook(G.plan), ed=G.editMode&&!G.run;
  document.querySelectorAll('.pbtabs button').forEach(b=>{ const on=(b.dataset.v==='book')===book; b.classList.toggle('on',on); b.setAttribute('aria-selected',String(on)); });
  for(const [act,dr,pl] of [['dupDrill','Duplicate drill','Duplicate play'],['delDrill','Delete drill','Delete play'],['clearDrill','🧹 Clear drill','🧹 Clear play']]){ const b=document.querySelector(`[data-sec="drill"] [data-act="${act}"]`); if(b) b.textContent=book?pl:dr; }
  const chip=$('#pbChip');
  if(book){ $('#title').textContent=SPORT.emoji+' Playbook';
    $('#drillSel').innerHTML=G.plan.drills.map(d=>`<option value="${d.id}"${d===G.drill?' selected':''}>${d.call?esc(d.call)+' · ':''}${esc(d.name||'Play')}</option>`).join('');
    pbRenderList(); pbRenderPlayBox(ed);
    chip.hidden=false; chip.innerHTML=`<b>${esc(G.drill.name||'Play')}</b>${G.drill.call?`<code>${esc(G.drill.call)}</code>`:''}${esc([...new Set([G.drill.formation,pbTagsOf(G.drill)[0]].filter(Boolean))].filter((t,i,a)=>!a.some((u,j)=>j!==i&&u.includes(t))).join(' · '))}`; }
  else { pbRenderLinkBox(ed); const ps=linkedPlays(G.drill); chip.hidden=!ps.length;
    if(ps.length){ const ix=Math.min(+G.drill.playIx||0,ps.length-1); chip.innerHTML=`<b>${ps.length>1?`Play ${ix+1} of ${ps.length}: `:''}${esc(ps[ix].name)}</b>${ps.length>6?'':ps.map(p=>p.call?`<code>${esc(p.call)}</code>`:'').join('')}`; } } }

function pbRenderPlayBox(ed){ const box=$('#pbPlay'), d=G.drill, dis=ed?'':' disabled';
  const k=d.id+':'+ed+':'+pbTagsOf(d).join('|'); if(box.dataset.k===k&&box.contains(document.activeElement)) return; box.dataset.k=k;
  const forms=[...new Set([...PLAYBOOK.formations.map(f=>f.name),...(bookOf().formations||[]).map(f=>f.name),...bookOf().drills.map(x=>x.formation).filter(Boolean)])];
  const tags=[...new Set([...PLAYBOOK.tags,...pbAllTags()])];
  box.innerHTML=`<div class="g2"><label class="fld">Call<input id="pbCall" maxlength="12" placeholder="e.g. 92" autocapitalize="characters" value="${esc(d.call||'')}"${dis}></label><label class="fld">Formation<input id="pbForm" list="pbForms" maxlength="40" placeholder="e.g. Shotgun Trips" value="${esc(d.formation||'')}"${dis}></label></div><datalist id="pbForms">${forms.map(f=>`<option value="${esc(f)}">`).join('')}</datalist>
   <div class="fld" style="margin-bottom:3px">Tags</div><div class="tagrow">${tags.map(t=>`<button class="tag ${pbTagsOf(d).includes(t)?'on':''}" data-act="pbTagT" data-v="${esc(t)}"${dis}>${esc(t)}</button>`).join('')}${ed?`<button class="tag" data-act="pbTagNew">＋ Tag</button>`:''}</div>
   <div class="row edit-only">${SPORT.noFlip?'':'<button class="sm" data-act="pbFlip" title="A mirror copy: Right becomes Left">⇄ Flip</button>'}<button class="sm pri" data-act="pbAdd">＋ Add to practice</button><button class="sm" data-act="pbSaveForm" title="Save where the players stand, to start new plays from">💾 Save formation</button></div>${PLAYBOOK.hint&&ed?`<p class="note" style="margin:4px 0 0">${esc(PLAYBOOK.hint)}</p>`:''}`;
  const put=(id,f)=>$(id).addEventListener('input',e=>{ d[f]=e.target.value; touch(); save(); pbRenderList(); pbRenderHead(); });
  put('#pbCall','call'); put('#pbForm','formation'); }
function pbRenderHead(){ if(!isBook(G.plan)) return; $('#drillSel').innerHTML=G.plan.drills.map(d=>`<option value="${d.id}"${d===G.drill?' selected':''}>${d.call?esc(d.call)+' · ':''}${esc(d.name||'Play')}</option>`).join(''); }
function pbRenderLinkBox(ed){ const box=$('#pbPlay'), d=G.drill, ps=linkedPlays(d); box.dataset.k='';
  if(!Array.isArray(d.plays)||!d.plays.length){ box.innerHTML=''; return; }
  const ix=Math.min(+d.playIx||0,Math.max(0,ps.length-1));
  box.innerHTML=`<div class="pblink"><div class="fld" style="margin-bottom:3px">Plays in this period <span class="note">(from the Playbook)</span></div>
   ${ps.length?`<div class="tagrow">${ps.map((p,i)=>`<button class="tag ${i===ix?'on':''}" data-act="pbShow" data-v="${i}">${p.call?`<code>${esc(p.call)}</code>`:''}${esc(p.name)}</button>`).join('')}</div>
   <p class="note" style="margin:6px 0 0">The ${TERM.surface} shows the Playbook version of the play. Change it in the Playbook and this period follows.</p>`:`<p class="note">These plays were deleted from the Playbook. The drawing stays as it was.</p>`}
   <div class="row" style="justify-content:flex-start">${ps.length?`<button class="sm" data-act="pbOpenPlay">${SPORT.emoji} Open in Playbook</button>`:''}${ed&&ps.length?`<button class="sm" data-act="pbUnlink" title="Keep this drawing and stop following the Playbook">Unlink</button>`:''}</div></div>`; }

/* ---------------- new play, formations, flip ---------------- */
const pbFreshObjs=objs=>clone(objs).map(o=>({...o,id:uid()}));
// extra: the formation's drill keys (football: its field size; hockey: surf, the rink a saved formation
// was drawn on, see data.js surfFit); none for a blank play.
function pbNewPlayFrom(objs,formation,name,view,extra){ const b=bookOf(); const d=extra?setDrillExtra(newDrill(name),extra):blankDrill(name); d.view=view||PLAYBOOK.view||'full'; d.minutes=0; d.objects=pbFreshObjs(objs); if(extra&&extra.surf) d.surf=extra.surf; d.formation=formation||''; d.tags=[]; d.call='';
  b.drills.push(d); G.plan=b; G.drill=d; resetEditor(); touch(); saveNow(); closeModal(); if(isNarrow()) closeDrawer(); renderAll(); }
function pbNextName(f){ const b=bookOf(); let n=1; while(b.drills.some(x=>x.name===`${f} ${n}`)) n++; return `${f} ${n}`; }
function pbOpenNew(){
  const custom=bookOf().formations||[], built=PLAYBOOK.formations, side=G.pbSide||'offense', pack=PLAYBOOK.pack||[];
  const card=(f,i,own)=>`<button class="fcard" data-act="pbForm" data-v="${own?'c':'b'}${i}">${playMini({objects:own?f.objects:f.objs(),lines:[]},118,76)}${esc(f.name)}${own?`<span class="fx" role="button" data-act="pbFormDel" data-v="${i}" aria-label="Delete formation ${esc(f.name)}">✕</span>`:''}</button>`;
  const sides=(PLAYBOOK.sides||[['offense','Offense'],['defense','Defense'],['special','Special teams']]).filter(([s])=>s==='offense'||built.some(f=>f.side===s));
  // Formations of this side under their group headings, in the order the pack lists them.
  const mine=built.map((f,i)=>[f,i]).filter(([f])=>(f.side||'offense')===side), groups=[...new Set(mine.map(([f])=>f.group||''))];
  const grid=groups.map(g=>`${groups.length>1&&g?`<div class="pbgrp">${esc(g)}</div>`:''}<div class="fgrid">${mine.filter(([f])=>(f.group||'')===g).map(([f,i])=>card(f,i,false)).join('')}</div>`).join('');
  openModal(`<h3>＋ New play</h3>${pack.length?`<button class="btn pbpackbtn" data-act="pbPack"><b>📚 Play pack</b><span>${pack.length} ready-made plays${(PLAYBOOK.books||[]).length?', and playbooks by age':''}. Add one or a whole set.</span></button>`:''}
   ${sides.length>1?`<div class="pbseg">${sides.map(([s,l])=>`<button class="${side===s?'on':''}" data-act="pbSide" data-v="${s}">${l}</button>`).join('')}</div>`:''}
   <div class="pbsub">Start from a formation</div>${grid}<div class="fgrid">${side==='offense'?custom.map((f,i)=>card(f,i,true)).join(''):''}<button class="fcard" data-act="pbForm" data-v="blank" style="min-height:90px">Blank ${TERM.surface}</button></div>
   ${side==='offense'&&!custom.length?`<p class="note" style="margin-top:0">Your own formations show here too: line players up, then tap <b>💾 Save formation</b> on the play's screen (its ›).</p>`:''}
   <div class="pbsub">Or let AI draw it</div><div class="row" style="justify-content:flex-start;margin-top:4px"><button class="btn" data-act="pbAI">✨ Describe or 📷 photo of a play</button></div>
   <div class="row"><button class="btn" data-act="closeModal">Cancel</button></div>`); }

/* ---------------- play pack and age-level playbooks ---------------- */
// Pack plays are copied into the Playbook with fresh ids; d.packId remembers which one it was,
// so the pack can show ✓ for plays already added.
G.pbPackQ='', G.pbPackF='';
const pbHas=id=>bookOf().drills.some(d=>d.packId===id);
function pbPackCopy(e){ const d=clone(e.drill), map={}; d.id=uid(); d.packId=e.id; d.objects.forEach(o=>{ const n=uid(); map[o.id]=n; o.id=n; });
  d.lines.forEach(l=>{ l.id=uid(); if(l.actor) l.actor=map[l.actor]||null; }); return d; }
export function pbPackAdd(ids){ const b=bookOf(), pack=PLAYBOOK.pack||[]; let first=null, n=0;
  for(const id of ids){ const e=pack.find(x=>x.id===id); if(!e||pbHas(id)) continue; const d=pbPackCopy(e); b.drills.push(d); first=first||d; n++; }
  if(first){ G.plan=b; G.drill=first; resetEditor(); touch(); saveNow(); renderAll(); } return n; }
function pbPackShown(){ const q=G.pbPackQ.trim().toLowerCase(), f=G.pbPackF;
  return (PLAYBOOK.pack||[]).filter(e=>(!f||(e.drill.tags||[]).includes(f))&&(!q||[e.drill.name,e.drill.call,e.drill.formation,e.drill.notes,...(e.drill.tags||[])].join(' ').toLowerCase().includes(q))); }
function pbPackRenderList(){ const box=$('#pbPackList'); if(!box) return; const list=pbPackShown();
  document.querySelectorAll('#pbPackF .tag').forEach(t=>t.classList.toggle('on',t.dataset.v===G.pbPackF));
  box.innerHTML=list.length?list.map(e=>{ const d=e.drill, has=pbHas(e.id); return `<div class="pbprow">${playMini(d,64,42)}<div class="t"><b>${esc(d.name)}</b><small>${esc([d.formation,...(d.tags||[]).slice(0,3)].filter(Boolean).join(' · '))}</small></div>${has?`<span class="pbok" title="Already in your Playbook">✓ Added</span>`:`<button class="btn sm" data-act="pbPackAdd" data-v="${e.id}" aria-label="Add ${esc(d.name)}">＋ Add</button>`}</div>`; }).join(''):`<p class="pbempty">No plays match.</p>`; }
function pbOpenPack(){ const books=PLAYBOOK.books||[], pack=PLAYBOOK.pack||[];
  const filters=['',...(PLAYBOOK.packFilters||['Run','Pass','Screen','RPO','Play action','Defense','Special teams','Flag'])].filter(t=>!t||pack.some(e=>(e.drill.tags||[]).includes(t)));
  openModal(`<div class="shead" style="margin-bottom:4px"><h3>📚 Play pack</h3><button class="btn" data-act="closeModal">Done</button></div>
   <p class="note" style="margin-top:0">${pack.length} ready-made plays, drawn and animated with coaching notes. Adding one puts your own copy in the Playbook to change however you like.</p>
   ${books.length?`<div class="pbsub">Playbooks by age</div><div class="pbbooks">${books.map(k=>{ const left=k.plays.filter(id=>!pbHas(id)).length; return `<button class="btn" data-act="pbBook" data-v="${k.id}"${left?'':' disabled'}><b>${esc(k.name)}</b><span>${k.plays.length} plays${left?left<k.plays.length?` · ${left} new`:'':' · all added'}</span></button>`; }).join('')}</div>`:''}
   <div class="pbsub">All plays</div><div class="pbtop"><input id="pbPackQ" type="search" placeholder="Search the pack" aria-label="Search the play pack" autocomplete="off" value="${esc(G.pbPackQ)}"></div>
   <div class="pbchips" id="pbPackF">${filters.map(t=>`<button class="tag ${G.pbPackF===t?'on':''}" data-act="pbPackF" data-v="${esc(t)}">${t?esc(t):'All'}</button>`).join('')}</div>
   <div id="pbPackList"></div>`);
  modal.querySelector('.mcard').classList.add('wide');
  $('#pbPackQ').addEventListener('input',e=>{ G.pbPackQ=e.target.value; pbPackRenderList(); });
  pbPackRenderList(); }
function pbFlipPlay(){ const d=G.drill, b=G.plan, H=AI_PACK.h; const c=clone(d); c.id=uid();
  const map={}; c.objects.forEach(o=>{ const n=uid(); map[o.id]=n; o.id=n; o.y=Math.round((H-o.y)*100)/100; if(typeof o.rot==='number') o.rot=-o.rot; });
  c.lines.forEach(l=>{ l.id=uid(); if(l.actor) l.actor=map[l.actor]||null; l.points.forEach(p=>p.y=Math.round((H-p.y)*100)/100); });
  let name=d.name; for(const [a,z] of PLAYBOOK.flipWords||[]){ name=name.replace(new RegExp(`\\b(${a}|${z})\\b`,'g'),m=>m===a?z:a); }
  c.name=name===d.name?d.name+' (flipped)':name; delete c.libId;
  b.drills.splice(b.drills.indexOf(d)+1,0,c); G.drill=c; resetEditor(); touch(); saveNow(); renderAll(); toast(`Flipped: “${c.name}” is a new play`); }

/* ---------------- add plays to a practice ---------------- */
// How a period is run; a pack can rename these (PLAYBOOK.how, e.g. hockey's Walk-through).
const pbHowL=()=>({air:'vs air',scout:'vs scout team',live:'Live',...(PLAYBOOK.how||{})});
// G.pbPicks: the ticked plays. It outlives the category chips, so plays picked under one category
// stay picked while another is on show.
G.pbPicks=new Set(), G.pbPickF='';
// Opened from a play: that play is ticked. Opened from a practice (＋ Add a drill → From the
// Playbook): that practice is chosen and nothing is ticked yet.
function pbOpenAdd(){
  const b=bookOf(), inPrac=!isBook(G.plan), ps=[...pbPractices()].sort((x,y)=>(y.updated||0)-(x.updated||0)), last=inPrac?G.plan:ps.find(p=>p.id===G.pbLastPrac)||ps[0], tags=pbAllTags();
  G.pbHow=G.pbHow||'scout'; G.pbPicks=new Set(inPrac?[]:[G.drill.id]); G.pbPickF='';
  openModal(`<h3>${inPrac?SPORT.emoji+' Add plays from the Playbook':'＋ Add to a practice'}</h3>
   <label class="fld" style="margin-top:0">Practice plan<select id="pbTo" class="pbsel">${ps.map(p=>`<option value="${p.id}"${p===last?' selected':''}>${esc(p.name||'Practice')}</option>`).join('')}<option value="new">＋ New practice plan</option></select></label>
   <div class="pbsub">Plays in this period</div>${tags.length?`<div class="pbchips" id="pbPickF">${['',...tags].map(t=>`<button class="tag" data-act="pbPickF" data-v="${esc(t)}">${t?esc(t):'All'}</button>`).join('')}</div>`:''}
   <div class="pbpickh"><button class="btn sm" id="pbPickAll" data-act="pbPickAll"></button><span id="pbPickN" role="status"></span></div>
   <div class="pbpick" id="pbPick">${b.drills.map(d=>`<label data-tags="${esc(JSON.stringify(pbTagsOf(d)))}"><input type="checkbox" value="${d.id}"${G.pbPicks.has(d.id)?' checked':''}>${playMini(d,44,30)}<span class="t">${esc(d.name)}</span>${d.call?`<span class="pbcall">${esc(d.call)}</span>`:''}</label>`).join('')}</div>
   <div class="fld" style="margin-bottom:0">How you'll run it</div><div class="pbseg" id="pbHow">${Object.entries(pbHowL()).map(([v,l])=>`<button class="${G.pbHow===v?'on':''}" data-act="pbHow" data-v="${v}">${l}</button>`).join('')}</div>
   <div class="pbnums"><label>Minutes <input id="pbMin" type="number" min="1" max="180" inputmode="numeric" value="10"></label><label>Reps of each play <input id="pbReps" type="number" min="1" max="30" inputmode="numeric" value="4"></label></div>
   <p class="note pbpace" id="pbPace"></p>
   <p class="note">The practice gets one drill for the period that links to these plays. Change a play in the Playbook and the practice shows the new version.</p>
   <div class="row"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" data-act="pbAddGo">Add to practice</button></div>`);
  $('#pbPick').addEventListener('change',e=>{ G.pbPicks[e.target.checked?'add':'delete'](e.target.value); pbPickShow(); });
  for(const id of ['#pbMin','#pbReps']) $(id).addEventListener('input',pbPace);
  pbPickShow(); modal.querySelector('#pbPick input:checked')?.closest('label').scrollIntoView({block:'nearest'}); }
const pbPickRows=()=>[...document.querySelectorAll('#pbPick label')], pbPickOn=()=>pbPickRows().filter(l=>!l.hidden);
function pbPickShow(){
  document.querySelectorAll('#pbPickF .tag').forEach(t=>{ const on=t.dataset.v===G.pbPickF; t.classList.toggle('on',on); t.setAttribute('aria-pressed',String(on)); });
  for(const l of pbPickRows()){ l.hidden=!!G.pbPickF&&!JSON.parse(l.dataset.tags).includes(G.pbPickF); l.querySelector('input').checked=G.pbPicks.has(l.querySelector('input').value); }
  const on=pbPickOn(), all=on.length&&on.every(l=>l.querySelector('input').checked);
  $('#pbPickAll').textContent=`${all?'Clear':'Select all'} ${on.length}${G.pbPickF?' '+G.pbPickF:''}`; $('#pbPickAll').dataset.v=all?'0':'1';
  $('#pbPickN').textContent=`${G.pbPicks.size} of ${pbPickRows().length} picked`; pbPace(); }
// Many plays make many reps: say how long each one gets, and offer the minutes that fit.
const PB_REP=30, PB_FAST=20; // seconds for a rep with the walk back to line up; below PB_FAST it is a rush
const pbMinReps=()=>[Math.max(1,Math.min(180,+$('#pbMin').value||10)),Math.max(1,Math.min(30,+$('#pbReps').value||4))];
function pbPace(){ const [min,reps]=pbMinReps(), n=G.pbPicks.size, all=n*reps, sec=all?Math.round(min*60/all):0, need=Math.ceil(all*PB_REP/60), box=$('#pbPace');
  box.classList.toggle('fast',!!n&&sec<PB_FAST);
  box.innerHTML=!n?'Pick the plays to run.':`${n} play${n>1?'s':''} × ${reps} = <b>${all} rep${all>1?'s':''}</b> in ${min} min, about ${sec>=90?Math.round(sec/60)+' min':sec+' seconds'} each.${sec>=PB_FAST?'':need>180?' That is too many for one period: pick fewer plays or reps.':` That is fast. <button class="btn sm" data-act="pbFit" data-v="${need}">Make it ${need} min</button>`}`; }
function pbAddGo0(){
  const b=bookOf(), plays=b.drills.filter(d=>G.pbPicks.has(d.id)); if(!plays.length){ toast('Pick at least one play'); return; }
  const here=!isBook(G.plan); let p=G.db.plans.find(x=>x.id===$('#pbTo').value); if(!p){ p=newPlan(); p.drills=[]; G.db.plans.push(p); }
  const [min,reps]=pbMinReps(), how=(pbHowL()[G.pbHow]||pbHowL().air).toLowerCase(), many=plays.length>10;
  // Every play of one category, or the whole Playbook, is named for what it is.
  const tag=many&&pbAllTags().find(t=>{ const of=b.drills.filter(d=>pbTagsOf(d).includes(t)); return of.length===plays.length&&of.every(d=>plays.includes(d)); });
  const d=newDrill('Team: '+(many&&plays.length===b.drills.length?`whole Playbook (${plays.length} plays)`:tag?`${tag} (${plays.length} plays)`:plays.length>2?plays[0].name+` + ${plays.length-1} more`:plays.map(x=>x.name).join(' + ')));
  d.minutes=min; d.plays=plays.map(x=>x.id); d.playIx=0;
  // A long list goes on running lines, so the notes and the printed plan stay short.
  d.notes=`Run ${how}, ${reps} rep${reps>1?'s':''} of each play.\n`+plays.map(x=>`${x.call?x.call+' · ':''}${x.name}`).join(many?', ':'\n');
  syncLinked(d); p.drills.push(d); p.updated=Date.now(); delete p.sample;
  G.pbLastPrac=p.id; G.pbPracDrill=d.id; if(here){ G.plan=p; G.drill=d; resetEditor(); }
  saveNow(); closeModal(); renderAll(); toast(here?`Added ${plays.length} play${plays.length>1?'s':''} to “${p.name}” (${min} min)`:`Added to “${p.name}” (${min} min). Open the ${(PLAYBOOK.practiceLabel||'Plans')} tab to see it.`); }

/* ---------------- print: wristband and call sheet ---------------- */
function pbOpenPrint(){ const n=pbShown().length, f=G.pbTag||G.pbQ.trim();
  openModal(`<h3>🖨 Print plays</h3><p class="note" style="margin-top:0">Prints the ${n} play${n===1?'':'s'} ${f?'now shown in the Playbook list (search or tag filter on)':'in your Playbook'}.</p><div class="plist">
   <button class="btn" data-act="pbPrintGo" data-v="band"><b>Wristband cards</b><span>4.5 × 2.5 in cards, 16 calls each: number, call and play name. Cut on the dashed lines.</span></button>
   <button class="btn" data-act="pbPrintGo" data-v="pics"><b>Wristband cards with pictures</b><span>6 plays per card, each with a small diagram</span></button>
   <button class="btn" data-act="pbPrintGo" data-v="sheet"><b>Call sheet</b><span>One page for the sideline, plays grouped by tag (${esc(PLAYBOOK.sheetHint||'Run, Pass, 3rd down, Red zone…')})</span></button>
   <button class="btn" data-act="pbPrintGo" data-v="plays"><b>Play sheets</b><span>Every play with its diagram and notes, about 6 per page</span></button></div>
   <div class="row"><button class="btn" data-act="closeModal">Cancel</button></div>`); }
function pbDoPrint(mode){ const plays=pbShown(), pa=$('#printArea'); closeModal();
  if(!plays.length){ toast('No plays to print'); return; }
  if(mode==='plays'){ const keep=G.plan.drills; G.plan.drills=plays; try{ ACT.printGo({dataset:{v:'sheet'}}); } finally{ G.plan.drills=keep; } return; }
  const title=`<h1>${esc(SPORT.name)} playbook${G.pbTag?' · '+esc(G.pbTag):''}</h1>`;
  let h='';
  if(mode==='band'||mode==='pics'){ const per=mode==='band'?16:6; h=title+'<div class="wbs">';
    for(let i=0;i<plays.length;i+=per){ h+=`<div class="wb ${mode==='band'?'t':'p'}">`+plays.slice(i,i+per).map((d,j)=>`<div><b>${i+j+1}${d.call?' · '+esc(d.call):''}</b>${mode==='pics'?playMini(d,120,64,true):''}${esc(d.name)}</div>`).join('')+'</div>'; }
    h+='</div>'; }
  else { const groups=[...pbAllTags(),''].map(t=>[t||'Other',plays.filter(d=>t?pbTagsOf(d).includes(t):!pbTagsOf(d).length)]).filter(([,ps])=>ps.length);
    h=title+'<div class="cs">'+groups.map(([t,ps])=>`<section><h3>${esc(t)}</h3>${ps.map(d=>`<p><span>${esc(d.name)}</span><i>${esc(d.call||'')}</i></p>`).join('')}</section>`).join('')+'</div>'; }
  pa.className='pb'; pa.innerHTML=h; setTimeout(()=>window.print(),60); }

/* ---------------- actions ---------------- */
const pbRunStart0=ACT.runStart, pbPrintPlan0=ACT.print;
Object.assign(ACT,{
  pbTab:b=>{ if(b.dataset.v==='book') pbGoBook(); else pbGoPractice(); renderAll(); },
  pbOpen:b=>{ const d=G.plan.drills.find(x=>x.id===b.dataset.id); if(!d) return; G.drill=d; resetEditor(); saveNow(); if(isNarrow()) closeDrawer(); renderAll(); },
  pbFilter:b=>{ G.pbTag=b.dataset.v; pbRenderList(); },
  pbNew:()=>{ if(!isBook(G.plan)){ pbGoBook(); renderAll(); } pbOpenNew(); },
  pbSide:b=>{ G.pbSide=b.dataset.v; pbOpenNew(); },
  pbForm:(b,e)=>{ if(e&&e.target.closest('[data-act="pbFormDel"]')) return ACT.pbFormDel(e.target.closest('[data-act="pbFormDel"]'));
    const v=b.dataset.v; if(v==='blank') return pbNewPlayFrom([],'',pbNextName('Play'));
    const f=v[0]==='c'?(bookOf().formations||[])[+v.slice(1)]:PLAYBOOK.formations[+v.slice(1)]; if(!f) return;
    pbNewPlayFrom(v[0]==='c'?f.objects:f.objs(),f.name,pbNextName(f.name),f.view,v[0]==='c'?f:(f.drill||{})); toast('Players are lined up. Draw the routes and blocks.'); },
  pbFormDel:b=>{ const fs=bookOf().formations||[], f=fs[+b.dataset.v]; if(!f||!confirm(`Delete the formation “${f.name}”? Plays drawn from it stay as they are.`)) return; fs.splice(+b.dataset.v,1); G.plan.updated=Date.now(); saveNow(); pbOpenNew(); },
  pbSaveForm:()=>{ const objs=G.drill.objects.filter(o=>o.type==='player'||o.type==='puck'); if(!objs.length){ toast('Put players on the field first'); return; }
    const name=prompt('Formation name',G.drill.formation||''); if(name===null) return; const nm=name.trim()||'My formation', b=bookOf();
    (b.formations=b.formations||[]).push({id:uid(),name:nm,objects:clone(objs),...Object.fromEntries(Object.entries(drillExtra(G.drill)).filter(([,v])=>v!=null)),...(G.drill.surf?{surf:G.drill.surf}:{})}); if(!G.drill.formation) G.drill.formation=nm; touch(); saveNow(); renderAll(); toast(`Saved “${nm}”. Pick it in ＋ Play.`); },
  pbAI:()=>{ closeModal(); ACT.aiOpen(); },
  pbPack:()=>{ if(!isBook(G.plan)){ pbGoBook(); renderAll(); } pbOpenPack(); },
  pbPackF:b=>{ G.pbPackF=b.dataset.v; pbPackRenderList(); },
  pbPackAdd:b=>{ const e=(PLAYBOOK.pack||[]).find(x=>x.id===b.dataset.v); if(pbPackAdd([b.dataset.v])) toast(`Added “${e.drill.name}” to your Playbook`); pbPackRenderList(); },
  pbBook:b=>{ const k=(PLAYBOOK.books||[]).find(x=>x.id===b.dataset.v); if(!k) return; const left=k.plays.filter(id=>!pbHas(id)).length; if(!left) return;
    if(!confirm(`Add the ${k.name} playbook? ${left} play${left>1?'s':''} go into your Playbook.\n\n${k.note||''}`)) return;
    const n=pbPackAdd(k.plays); closeModal(); toast(`Added ${n} play${n===1?'':'s'}: ${k.name}`); },
  pbTagT:b=>{ const d=G.drill, t=b.dataset.v; d.tags=pbTagsOf(d).includes(t)?pbTagsOf(d).filter(x=>x!==t):[...pbTagsOf(d),t]; touch(); save(); renderAll(); },
  pbTagNew:()=>{ const t=(prompt('New tag (for example Trick play)')||'').trim().slice(0,24); if(!t) return; const d=G.drill; if(!pbTagsOf(d).includes(t)) d.tags=[...pbTagsOf(d),t]; touch(); save(); renderAll(); },
  pbFlip:pbFlipPlay,
  pbAdd:pbOpenAdd, pbAddGo:pbAddGo0,
  pbPickF:b=>{ G.pbPickF=b.dataset.v; pbPickShow(); $('#pbPick').scrollTop=0; },
  pbPickAll:b=>{ for(const l of pbPickOn()) G.pbPicks[b.dataset.v==='1'?'add':'delete'](l.querySelector('input').value); pbPickShow(); },
  pbFit:b=>{ $('#pbMin').value=b.dataset.v; pbPace(); },
  pbHow:b=>{ G.pbHow=b.dataset.v; document.querySelectorAll('#pbHow button').forEach(x=>x.classList.toggle('on',x===b)); },
  pbShow:b=>{ G.drill.playIx=+b.dataset.v; G.drill.playSig=''; resetEditor(); touch(); save(); renderAll(); },
  pbOpenPlay:()=>{ const ps=linkedPlays(G.drill), p=ps[Math.min(+G.drill.playIx||0,ps.length-1)]; if(!p) return; G.pbLastPlay=p.id; pbGoBook(); G.drill=bookOf().drills.find(x=>x.id===p.id)||G.drill; resetEditor(); renderAll(); },
  pbUnlink:()=>{ if(!confirm('Unlink this drill from the Playbook? The drawing stays, but it will no longer follow changes to the plays.')) return; delete G.drill.plays; delete G.drill.playIx; delete G.drill.playSig; touch(); save(); renderAll(); },
  pbPrint:()=>{ if(!isBook(G.plan)){ pbGoBook(); renderAll(); } pbOpenPrint(); },
  pbPrintGo:b=>pbDoPrint(b.dataset.v),
  // Run practice and ⋯ → Print in the Playbook: run the practice, print plays.
  runStart:(b,e)=>{ if(isBook(G.plan)){ if(pbPracHidden()){ toast(`Show the ${PLAYBOOK.practiceLabel||'Plans'} tab in Settings → Look to run a practice`); return; } pbGoPractice(); renderAll(); } return pbRunStart0(b,e); },
  print:(b,e)=>isBook(G.plan)?pbOpenPrint():pbPrintPlan0(b,e),
});
document.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.classList&&e.target.classList.contains('pbi')){ e.preventDefault(); ACT.pbOpen(e.target.closest('.pbi')); } });
