// 🔎 A long Plans list: search, what's next, stars, and past practices by month.
//
// With PL_LONG rows or fewer (a season counts as one row) the list stays the plain one in
// render.js. Past that, renderPlanList hands over to G.longPlans, which draws:
//   Open now (only when the open plan sits in a folded group) · Upcoming, soonest first ·
//   ★ Starred · Seasons · No date · Past practices, a fold per month, newest first.
// Starred plans and season practices also stay in their date group, so a date always finds them.
// Everything is worked out from the plans on each draw; only p.star is saved with a plan.
// A pack can narrow the list with G.planShow(p) (hockey: officials' plans have their own page).
import { G } from './g.js';
import { ACT } from './actions.js';
import { renderPlanList } from './render.js';
import { canEdit } from './state.js';
import { saveNow } from './storage.js';
import { $, clockAt, esc, sumMin, today } from './util.js';

export const PL_LONG=10, PL_NEXT=3, PL_STARS=5, PL_MONTHS=3;
const plState={q:'',open:new Set()}; // which groups are open, for this visit
const plFmt=o=>{ const f=new Intl.DateTimeFormat(undefined,o); return s=>{ const [y,m,d]=s.split('-').map(Number); return y?f.format(new Date(y,m-1,d||1)):s; }; };
const plDay=plFmt({weekday:'short',month:'short',day:'numeric'}), plDayY=plFmt({weekday:'short',month:'short',day:'numeric',year:'numeric'}), plMonth=plFmt({month:'long',year:'numeric'}), plFull=plFmt({weekday:'long',month:'long',day:'numeric',year:'numeric'});
const plWhen=(p,now)=>!p.date?'No date':p.date===now?'Today':p.date.slice(0,4)===now.slice(0,4)?plDay(p.date):plDayY(p.date);

/* ---- search: every word must be somewhere in the plan ---- */
const plWords=q=>q.toLowerCase().split(/\s+/).filter(Boolean);
const plHas=(text,ws)=>{ const t=String(text||'').toLowerCase(); return ws.every(w=>t.includes(w)); };
// The matched words marked. Splits the raw text and escapes each piece, so a name can't add HTML.
function plMark(text,ws){ const s=String(text||''); if(!ws.length) return esc(s);
  const re=new RegExp('('+ws.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','i');
  return s.split(new RegExp(re.source,'gi')).map((x,i)=>i%2?`<mark>${esc(x)}</mark>`:esc(x)).join(''); }
function plSnip(text,w){ const s=String(text).replace(/\s+/g,' '), i=Math.max(0,s.toLowerCase().indexOf(w)), a=i>18?s.indexOf(' ',i-18)+1:0; return (a?'…':'')+s.slice(a,a+90); }
// null = no match; otherwise {rank, why}: why says where the words were when the name doesn't show it.
function plMatch(p,ws){
  const when=p.date?plFull(p.date):'no date', sea=p.season&&p.season.name||'', rv=p.review||{};
  if(plHas(p.name,ws)) return {rank:0,why:''};
  if(plHas(p.name+' '+when,ws)) return {rank:0,why:''};
  const all=[p.name,when,sea,rv.note,rv.next,...p.drills.flatMap(d=>[d.name,d.notes,...Object.values(d.captions||{})])].join('\n');
  if(!plHas(all,ws)) return null;
  const w=ws.find(x=>!plHas(p.name+' '+when,[x])), d=p.drills.find(x=>plHas(x.name,ws))||p.drills.find(x=>plHas(x.name,[w]));
  if(d) return {rank:1,why:'Drill: '+d.name};
  if(plHas(sea,[w])) return {rank:1,why:'Season: '+sea};
  const n=p.drills.map(x=>x.notes).concat(rv.note||'',rv.next||'',p.drills.flatMap(x=>Object.values(x.captions||{}))).find(x=>plHas(x,[w]));
  return {rank:2,why:n?'Notes: '+plSnip(n,w):''}; }

/* ---- drawing ---- */
export function plRow(p,now,ws=[],why='',cls=''){ const on=p===G.plan, n=p.drills.length;
  return `<div class="plrow${cls}"><div class="pitem ${on?'on':''}" role="button" tabindex="0" aria-current="${on}" data-act="openPlan" data-id="${p.id}"><b>${plMark(p.name||'Untitled',ws)}</b><small>${esc(plWhen(p,now))}${p.startTime&&p.date>=now?' '+clockAt(p.startTime,0):''}<span class="pln"> · ${n} drill${n===1?'':'s'}</span> · ${sumMin(p)} min${p.ranAt?' · ✓ run':''}</small>${why?`<small class="plwhy">${plMark(why,ws)}</small>`:''}</div>${
    canEdit()||p.star?`<button class="plstar${p.star?' on':''}" data-act="plStar" data-id="${p.id}" aria-pressed="${!!p.star}" aria-label="Star ${esc(p.name||'Untitled')}" title="${p.star?'Remove the star':'Star: keep it near the top'}"${canEdit()?'':' disabled'}>${p.star?'★':'☆'}</button>`:''}</div>`; }
const plFold=(k,label,count,open)=>`<button class="plfold" data-act="plFold" data-k="${esc(k)}" aria-expanded="${open}"><span class="chev" aria-hidden="true">›</span><b>${esc(label)}</b><small>${count}</small></button>`;
const plHead=(t,n)=>`<div class="plhead">${t}${n?` <small>${n}</small>`:''}</div>`;
const plMore=(k,open,label)=>`<button class="plmore" data-act="plFold" data-k="${k}" aria-expanded="${open}">${open?'Show fewer':label}</button>`;

function plGroups(plans){
  const now=today(), open=k=>plState.open.has(k), shown=new Set(); let h='';
  const rows=(ps,cls)=>ps.map(p=>{ shown.add(p); return plRow(p,now,[],'',cls); }).join('');
  const capped=(ps,max,k)=>{ const all=ps.length<=max+1||open(k); return rows(all?ps:ps.slice(0,max))+(ps.length>max+1?plMore(k,open(k),`Show ${ps.length-max} more`):''); };
  const up=plans.filter(p=>p.date>=now).sort((a,b)=>a.date.localeCompare(b.date)||(a.startTime||'').localeCompare(b.startTime||''));
  if(up.length) h+=plHead('Upcoming',up.length)+capped(up,PL_NEXT,'next');
  const st=plans.filter(p=>p.star).sort((a,b)=>(a.name||'').localeCompare(b.name||'',undefined,{numeric:true}));
  if(st.length) h+=plHead('★ Starred',st.length)+capped(st,PL_STARS,'stars');
  const seas=new Map(); for(const p of plans) if(p.season&&p.season.id) seas.set(p.season.id,[...(seas.get(p.season.id)||[]),p]);
  if(seas.size) h+=plHead('Seasons')+[...seas].sort((a,b)=>Math.max(...b[1].map(p=>p.updated||0))-Math.max(...a[1].map(p=>p.updated||0))).map(([id,ps])=>{ ps.sort((a,b)=>a.season.i-b.season.i);
    const o=G.seasonOpen===id, done=ps.filter(p=>p.ranAt).length;
    return `<button class="pseason" data-act="seasonFold" data-id="${esc(id)}" aria-expanded="${o}"><span class="chev" aria-hidden="true">›</span><b>📅 ${esc(ps[0].season.name||'Season')}</b><small>${done?done+' of ':''}${ps.length} practices</small></button>`+(o?rows(ps,' in'):''); }).join('');
  const nd=plans.filter(p=>!p.date).sort((a,b)=>(b.updated||0)-(a.updated||0));
  if(nd.length) h+='<div class="plgap"></div>'+plFold('nodate','No date',nd.length,open('nodate'))+(open('nodate')?rows(nd,' in'):'');
  const past=plans.filter(p=>p.date&&p.date<now).sort((a,b)=>b.date.localeCompare(a.date)||(b.startTime||'').localeCompare(a.startTime||''));
  if(past.length){ const ms=new Map(); for(const p of past){ const m=p.date.slice(0,7); if(!ms.has(m)) ms.set(m,[]); ms.get(m).push(p); }
    const list=[...ms], all=list.length<=PL_MONTHS+1||open('months');
    h+=plHead('Past practices',past.length)+(all?list:list.slice(0,PL_MONTHS)).map(([m,ps])=>plFold('m:'+m,plMonth(m+'-01'),ps.length,open('m:'+m))+(open('m:'+m)?rows(ps,' in'):'')).join('');
    if(list.length>PL_MONTHS+1) h+=plMore('months',open('months'),`Show ${list.length-PL_MONTHS} earlier months`); }
  return (plans.includes(G.plan)&&!shown.has(G.plan)?plHead('Open now')+plRow(G.plan,now):'')+h; }

function plResults(plans){ const ws=plWords(plState.q), now=today();
  const hits=plans.map(p=>({p,m:plMatch(p,ws)})).filter(x=>x.m).sort((a,b)=>a.m.rank-b.m.rank||(b.p.date||'').localeCompare(a.p.date||''));
  return `<div class="plcount" role="status">${hits.length?`${hits.length} of ${plans.length} plans`:'No plans match'}</div>`+(hits.length?hits.map(x=>plRow(x.p,now,ws,x.m.why)).join(''):`<p class="note">Try fewer words. Search looks in plan names, dates, drill names and notes.</p>`); }

// Draws the long list into #planList. false = the list is short, so render.js draws the plain one.
G.longPlans=()=>{
  const list=$('#planList'), plans=G.db.plans.filter(p=>!p.book&&(!G.planShow||G.planShow(p)));
  const one=new Set(plans.map(p=>p.season&&p.season.id||p.id)); let box=$('#planFind');
  if(one.size<=PL_LONG){ if(box) box.remove(); plState.q=''; return false; }
  if(!box){ box=document.createElement('div'); box.id='planFind'; box.innerHTML=`<span aria-hidden="true">🔎</span><input id="planQ" type="search" placeholder="Find a plan or drill" aria-label="Find a plan by name, date, drill or notes" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button data-act="plClear" aria-label="Clear search" hidden>✕</button><kbd title="Press / to search">/</kbd>`; ($('#planSeg')||list).before(box);
    const q=box.querySelector('input'); q.addEventListener('input',()=>{ plState.q=q.value.trim(); renderPlanList(); });
    q.addEventListener('keydown',e=>{ if(e.key==='Escape'&&q.value){ e.stopPropagation(); ACT.plClear(); } else if(e.key==='Enter'){ const r=list.querySelector('.pitem'); if(!r) return; if(matchMedia('(hover:hover)').matches){ e.preventDefault(); e.stopPropagation(); ACT.openPlan(r); } q.blur(); } }); }
  box.querySelector('button').hidden=!plState.q;
  // Drawing again must not lose the keyboard's place in the list.
  const f=list.contains(document.activeElement)?document.activeElement.dataset:null, key=f&&[f.act,f.k||f.id];
  list.innerHTML=plState.q?plResults(plans):plGroups(plans);
  if(key){ const el=[...list.querySelectorAll('[data-act]')].find(e=>e.dataset.act===key[0]&&(e.dataset.k||e.dataset.id)===key[1]); if(el) el.focus({preventScroll:true}); }
  return true; };

/* ---- keyboard (Mac, PC, iPad with a keyboard): / goes to search, ↑ ↓ walk the list, Enter opens ---- */
// On the way down (capture), so the arrows don't also nudge a player on the rink.
document.addEventListener('keydown',e=>{ const q=$('#planQ'), t=e.target; if(!q||e.metaKey||e.ctrlKey||e.altKey) return;
  if(e.key==='/'&&!t.closest('input,textarea,select,[contenteditable]')&&!document.querySelector('.modal.show,#modal.show')&&(q.offsetParent||G.sideFind&&G.sideFind())){ e.preventDefault(); e.stopPropagation(); q.focus(); q.select(); return; }
  if(e.key!=='ArrowDown'&&e.key!=='ArrowUp') return;
  const list=$('#planList'), it=t.closest('#planList .pitem,#planList .plfold,#planList .pseason,#planList .plmore'); if(t!==q&&!it) return;
  const all=[q,...list.querySelectorAll('.pitem,.plfold,.pseason,.plmore')], n=all[all.indexOf(it||q)+(e.key==='ArrowDown'?1:-1)];
  e.preventDefault(); e.stopPropagation(); if(n){ n.focus({preventScroll:true}); n.scrollIntoView({block:'nearest'}); } },true);

Object.assign(ACT,{
  plFold:b=>{ const k=b.dataset.k; if(!plState.open.delete(k)) plState.open.add(k); renderPlanList(); },
  plClear:()=>{ const q=$('#planQ'); plState.q=''; if(q){ q.value=''; q.focus(); } renderPlanList(); },
  plStar:b=>{ const p=G.db.plans.find(x=>x.id===b.dataset.id); if(!p||!canEdit()) return; if(p.star) delete p.star; else p.star=true; p.updated=Date.now(); saveNow(); renderPlanList(); } });

(()=>{ const st=document.createElement('style'); st.id='planListCss'; st.textContent=`
#planFind{display:flex;align-items:center;gap:6px;margin:2px 0 4px;padding:0 4px 0 10px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc}
#planFind:focus-within{border-color:var(--accent,#2563eb);background:#fff}
#planFind input{flex:1;min-width:0;height:42px;border:0;background:none;outline:0;padding:0;font:inherit;font-size:16px;color:inherit;-webkit-appearance:none;appearance:none}
#planFind input::-webkit-search-cancel-button{display:none}
#planFind button{border:0;background:none;width:40px;height:40px;font-size:15px;color:#475569;cursor:pointer}#planFind button[hidden]{display:none}
.plhead{margin:12px 0 2px;padding:0 2px;font-size:12px;font-weight:800;color:#334155}.plhead small{font-size:12px;font-weight:600;color:#64748b;margin-left:3px}
.plrow{display:flex;align-items:center}.plrow .pitem{flex:1;min-width:0}.plrow .pitem b{overflow-wrap:anywhere}.plrow.in{margin-left:12px}
.plgap{height:8px}@media (max-width:360px){.plrow .pln{display:none}}
.plwhy{display:block;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.plrow mark{background:#fde68a;color:inherit;border-radius:3px}
.plstar{flex:0 0 40px;height:44px;border:0;background:none;font-size:19px;line-height:1;color:#94a3b8;cursor:pointer;padding:0}.plstar.on{color:#d97706}
.plfold{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;min-height:42px;padding:6px 10px;margin:2px 0;border:0;border-radius:9px;background:#f1f5f9;color:#0f172a;font:inherit;text-align:left;cursor:pointer}
.plfold b{flex:1;font-size:14px}.plfold small{font-size:12.5px;color:#475569}
.plfold .chev{transition:transform .15s}.plfold[aria-expanded=true] .chev{transform:rotate(90deg)}
.plmore{display:block;width:100%;min-height:40px;border:0;background:none;color:var(--accent,#2563eb);font:inherit;font-size:13.5px;font-weight:700;text-align:left;padding:6px 10px;cursor:pointer}
#planFind kbd{display:none}
@media (hover:hover){.plrow .pitem:not(.on):hover{background:#f1f5f9}.plfold:hover{background:#e2e8f0}.plmore:hover{text-decoration:underline}
.plstar:not(.on){opacity:.45}.plrow:hover .plstar,.plstar:focus-visible{opacity:1}.plstar:hover{color:#d97706}
#planFind:not(:focus-within) button[hidden]+kbd{display:block;font:600 12px/1 inherit;font-family:inherit;color:#475569;border:1px solid #cbd5e1;border-radius:5px;padding:4px 7px;margin-right:6px;background:#fff}}
#planList .pitem:focus-visible,.plfold:focus-visible,.plmore:focus-visible,.plstar:focus-visible{outline:2px solid var(--accent,#2563eb);outline-offset:-2px}
.plcount{font-size:12.5px;font-weight:700;color:#475569;margin:8px 2px 2px}`; document.head.appendChild(st); })();
