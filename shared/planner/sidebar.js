// The Plans panel, one screen at a time:
//   All plans (list or 📅 calendar)  ›  your practice  ›  one drill
//   🏈 Playbook (the list of plays)  ›  one play
// #drawer[data-scr] says which screen shows (plans, plan or drill) and the CSS below does the
// rest. The rink never moves: tapping a drill's row draws it, its › opens the drill's screen.
//
// app.html has the markup of every screen; the other modules keep filling their own boxes in
// it (#planList, #drillList, #capBox, #stnBox, #teamBox…), whether or not they are showing.
// This module only decides what shows, and draws the back bar, the headings, the one-line
// summaries on the drill's rows and the calendar. Nothing here is saved with a plan.
//
// Import it after planlist.js, playbook.js and level.js, so its drawer hook runs last.
import { G } from './g.js';
import { ACT } from './actions.js';
import { saveSettings } from './data.js';
import { openDrill } from './files.js';
import { LINE_SETS } from './people.js';
import { plRow } from './planlist.js';
import { renderPlanList } from './render.js';
import { maxStep } from './state.js';
import { $, clockAt, esc, sumMin, today } from './util.js';

const sbDrawer=$('#drawer'), sbNav=$('#sideNav'), sbBody=$('#drawerBody'), sbRow=k=>$(`#drawer [data-row="${k}"]`);
const SB={prac:'plan',book:'plans',plan:'',top:{}}; // each tab's screen, the plan on screen, where each screen was scrolled to
const sbInBook=()=>!!(G.plan&&G.plan.book);
export const sideScreen=()=>sbInBook()?SB.book:SB.prac;

// Go to a screen. Going back keeps the list where it was; a screen further in starts at its top.
export function sideGo(scr){
  const was=sideScreen(), order=['plans','plan','drill'], back=order.indexOf(scr)<order.indexOf(was);
  SB.top[(sbInBook()?'b:':'')+was]=sbBody.scrollTop;
  if(sbInBook()) SB.book=scr==='plan'?'plans':scr; else SB.prac=scr;
  sbShow(); sbBody.scrollTop=back?SB.top[(sbInBook()?'b:':'')+sideScreen()]||0:0; }
// One screen back (the Back button, and Android's Back). test: only say whether there is one.
G.sideUp=test=>{ const can=sideScreen()==='drill'; if(!test&&can) sideGo(sbInBook()?'plans':'plan'); return can; };
// planlist.js: the / key looks for a plan from any screen, as long as the panel is showing.
G.sideFind=()=>{ if(sbInBook()||!sbDrawer.getClientRects().length||sbDrawer.getBoundingClientRect().right<=0) return false; sideGo('plans'); return true; };

/* ---------------- drawing ---------------- */
function sbShow(){
  const scr=sideScreen(), book=sbInBook(); sbDrawer.dataset.scr=scr; sbDrawer.classList.toggle('inbook',book);
  let h='';
  if(scr==='plan') h='<button class="bk" data-act="sideBack">‹ All plans</button>';
  if(scr==='drill'){ const ids=sbOrder(), i=ids.indexOf(G.drill.id), n=ids.length, what=book?'Play':'Drill';
    h=`<button class="bk" data-act="sideBack">‹ ${book?'Playbook':esc(G.plan.name||'Untitled')}</button><button class="st" data-act="sideStep" data-v="-1" aria-label="${what} before"${i>0?'':' disabled'}>‹</button><span>${i<0?'':i+1+' of '}${n}</span><button class="st" data-act="sideStep" data-v="1" aria-label="Next ${what.toLowerCase()}"${i<n-1?'':' disabled'}>›</button>`; }
  // Only when it changed: a redraw must not take the keyboard's place or drop a tap.
  if(sbNav.dataset.h!==h){ const f=sbNav.contains(document.activeElement)?document.activeElement.dataset:null; sbNav.dataset.h=h; sbNav.innerHTML=h;
    if(f&&h){ const el=[...sbNav.querySelectorAll('button')].find(b=>b.dataset.act===f.act&&b.dataset.v===f.v&&!b.disabled)||sbNav.querySelector('.bk'); el.focus({preventScroll:true}); } }
  sbNav.hidden=!h; G.planHead(); sbSums(); }
// The drills ‹ › walks through: the plan's order, or the plays as the Playbook lists them now.
const sbOrder=()=>{ if(!sbInBook()) return G.plan.drills.map(d=>d.id); const ids=[...document.querySelectorAll('#pbList .pbi')].map(e=>e.dataset.id); return ids.includes(G.drill.id)?ids:G.plan.drills.map(d=>d.id); };

const sbDate=(o,d)=>new Intl.DateTimeFormat(undefined,o).format(d), sbNoon=s=>new Date(s+'T12:00');
// The practice's heading: its name, and "Today, 5:30 to 6:14 PM".
G.planHead=()=>{ const p=G.plan, now=today(); $('#pHead').textContent=p.name||'Untitled';
  let t=!p.date?'No date':p.date===now?'Today':sbDate({weekday:'short',month:'short',day:'numeric',...(p.date.slice(0,4)===now.slice(0,4)?{}:{year:'numeric'})},sbNoon(p.date));
  if(p.startTime){ const a=clockAt(p.startTime,0), b=clockAt(p.startTime,sumMin(p)); t+=', '+((a.slice(-2)===b.slice(-2)?a.replace(/\s?[AP]M$/i,''):a)+' to '+b).replace(/ (?=\S*$| to |to )/g,'\u00a0'); }
  $('#pWhen').textContent=t; };
export function planEdit(on){ $('#planFields').hidden=!on; $('#btnPlanEdit').setAttribute('aria-expanded',String(on)); }

// What each folded row holds, so a coach only opens the ones that matter.
function sbSums(){ const d=G.drill, book=sbInBook(), put=(k,name,v)=>{ const s=sbRow(k).querySelector('summary'); s.children[0].textContent=name; s.children[1].textContent=v; };
  const n=d.lines.length?maxStep():0, c=Object.keys(d.captions||{}).filter(k=>+k<=n&&d.captions[k]).length, calls=Array.isArray(d.calls)?d.calls.length:0, box=$('#ofCallBox');
  put('cap',box&&!box.hidden?'Captions and calls':'Step captions',[c?`${c} of ${n}`:'',calls?calls+(calls===1?' call':' calls'):''].filter(Boolean).join(' · ')||'None');
  const st=d.stations&&d.stations.n, can=!book&&getComputedStyle($('#stnBox')).display!=='none';
  put('setup',can?'Stations and setup':'Setup',can&&st?st+' stations':d.nets===false?'Changed':'Standard');
  const ln=LINE_SETS.length&&d.useLines&&Object.keys(d.useLines).length;
  put('team',LINE_SETS.length?'Lines and video link':'Video link',[ln?'Lines on':'',d.video?'Video':''].filter(Boolean).join(' · ')||'None');
  put('more',book?'More for this play':'More for this drill',''); }
{ const drill=$('#drawer [data-sec="drill"]'); for(const ev of ['input','change','click']) drill.addEventListener(ev,()=>setTimeout(()=>{ if(G.drill) sbSums(); },0)); }

/* ---------------- 📅 calendar: the plans by day ---------------- */
const CAL={m:'',day:''}, SB_LISTMAX=3; // with 3 plans or fewer there is only the list
// The first day of the week where the coach is (Sunday in the US, Monday in most of Europe).
const sbWeek0=(()=>{ try{ const l=new Intl.Locale(navigator.language), w=l.getWeekInfo?l.getWeekInfo():l.weekInfo; return (w&&w.firstDay||7)%7; }catch(e){ return 0; } })();
const sbIso=(y,m,d)=>`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
G.planCal=()=>{
  const all=G.db.plans.filter(p=>!p.book&&(!G.planShow||G.planShow(p))), seg=$('#planSeg'), box=$('#planCal'), q=$('#planQ');
  const can=all.length>SB_LISTMAX, cal=can&&G.settings.plansView==='cal', on=cal&&!(q&&q.value.trim()); // a search shows its matches as a list
  seg.hidden=!can; seg.querySelectorAll('button').forEach(b=>{ const x=(b.dataset.v==='cal')===cal; b.classList.toggle('on',x); b.setAttribute('aria-pressed',String(x)); });
  $('#planList').hidden=on; box.hidden=!on; if(!on) return;
  const now=today(); if(!CAL.m) CAL.m=(G.plan.book||!G.plan.date?now:G.plan.date).slice(0,7);
  const [y,m]=CAL.m.split('-').map(Number), n=new Date(y,m,0).getDate(), lead=(new Date(y,m-1,1).getDay()-sbWeek0+7)%7;
  const ps=all.filter(p=>(p.date||'').startsWith(CAL.m)).sort((a,b)=>a.date.localeCompare(b.date)||(a.startTime||'').localeCompare(b.startTime||'')), has=new Set(ps.map(p=>p.date)), show=CAL.day?ps.filter(p=>p.date===CAL.day):ps;
  const f=box.contains(document.activeElement)?document.activeElement.dataset:null, key=f&&[f.act,f.v||f.id];
  box.innerHTML=`<div class="calh"><button data-act="calMonth" data-v="-1" aria-label="Month before">‹</button><b aria-live="polite">${esc(sbDate({month:'long',year:'numeric'},new Date(y,m-1,1)))}</b><button data-act="calMonth" data-v="1" aria-label="Next month">›</button></div>
   <div class="calg">${[...Array(7)].map((_,i)=>`<i aria-hidden="true">${esc(sbDate({weekday:'narrow'},new Date(2023,0,1+(i+sbWeek0)%7)))}</i>`).join('')}${'<span></span>'.repeat(lead)}${[...Array(n)].map((_,i)=>{ const d=sbIso(y,m,i+1), h=has.has(d);
     return `<button data-act="calDay" data-v="${d}" class="${h?'has':''}${h&&d>=now?' up':''}${d===now?' now':''}${d===CAL.day?' sel':''}"${d===now?' aria-current="date"':''} aria-pressed="${d===CAL.day}" aria-label="${esc(sbDate({weekday:'long',month:'long',day:'numeric'},sbNoon(d)))}${h?', practice':''}">${i+1}</button>`; }).join('')}</div>
   <div class="calt"><span role="status">${CAL.day?esc(sbDate({weekday:'long',month:'short',day:'numeric'},sbNoon(CAL.day))):`${ps.length} practice${ps.length===1?'':'s'} this month`}</span>${CAL.day?'<button data-act="calDay" data-v="">Whole month</button>':CAL.m!==now.slice(0,7)?'<button data-act="calNow">Today</button>':''}</div>
   ${show.map(p=>plRow(p,now)).join('')||(CAL.day?'<p class="note">No practice on this day.</p>':'')}`;
  if(key){ const el=[...box.querySelectorAll('[data-act]')].find(e=>e.dataset.act===key[0]&&(e.dataset.v||e.dataset.id)===key[1]); if(el) el.focus({preventScroll:true}); } };

/* ---------------- actions ---------------- */
// Pressed with a key (not a tap or click): move the keyboard's place to the screen that opened.
const sbKey=(e,to)=>{ if(!e||e.detail||e.pointerType) return; const el=to(); if(el) el.focus(); };
Object.assign(ACT,{
  sideBack:(b,e)=>{ const from=sideScreen(); if(!G.sideUp()&&from==='plan') sideGo('plans');
    sbKey(e,()=>from==='drill'?$(sbInBook()?'#pbList .pbi.on':'#drillList .ditem.on'):$('#planList .pitem.on')||$('#planQ')); },
  sideStep:b=>{ const ids=sbOrder(), id=ids[ids.indexOf(G.drill.id)+ +b.dataset.v]; if(id) openDrill(id,true); },
  drillInfo:(b,e)=>{ openDrill(b.dataset.id,true); sideGo('drill'); sbKey(e,()=>sbNav.querySelector('.bk')); },
  planEdit:()=>{ const on=$('#planFields').hidden; planEdit(on); if(on&&matchMedia('(hover:hover)').matches) $('#pName').focus(); },
  planView:b=>{ G.settings.plansView=b.dataset.v; saveSettings(); CAL.m=CAL.day=''; const q=$('#planQ'); if(b.dataset.v==='cal'&&q&&q.value) ACT.plClear(); else renderPlanList(); },
  calMonth:b=>{ const [y,m]=CAL.m.split('-').map(Number), d=new Date(y,m-1+ +b.dataset.v,1); CAL.m=sbIso(d.getFullYear(),d.getMonth()+1,1).slice(0,7); CAL.day=''; G.planCal(); },
  calDay:b=>{ CAL.day=b.dataset.v===CAL.day?'':b.dataset.v; G.planCal(); },
  calNow:()=>{ CAL.m=today().slice(0,7); CAL.day=''; G.planCal(); } });
// Actions that belong on another screen once they are done.
const sbAfter=(act,f)=>{ const a=ACT[act]; if(a) ACT[act]=(b,e)=>{ const was={plan:G.plan,drill:G.drill}, r=a(b,e); f(was); return r; }; };
sbAfter('openPlan',()=>sideGo('plan'));                                        // also when it was the open plan
sbAfter('pbTab',()=>sideGo('plans'));                                          // the tabs sit on the first screen
sbAfter('delPlan',w=>{ if(G.plan!==w.plan) sideGo('plans'); });
sbAfter('delDrill',w=>{ if(G.drill!==w.drill) sideGo(sbInBook()?'plans':'plan'); });
sbAfter('addDrill',()=>sideGo('drill'));                                       // a new drill needs a name and notes
sbAfter('pbForm',w=>{ if(G.drill!==w.drill) sideGo('drill'); });
sbAfter('pbOpenPlay',()=>sideGo('drill'));
for(const a of ['newPlan','newFromTpl']) sbAfter(a,w=>{ if(G.plan!==w.plan) planEdit(true); }); // they put the cursor in Name
$('#addDrillBox').addEventListener('click',e=>{ if(e.target.closest('[data-act]')) $('#addDrillBox').open=false; });

G.hooks.drawer.push(()=>{
  // Another practice on screen (picked, made, shared or synced): show it, with its fields folded away.
  if(!sbInBook()&&SB.plan!==G.plan.id){ if(SB.plan){ SB.prac='plan'; SB.top={plans:SB.top.plans}; sbBody.scrollTop=0; } SB.plan=G.plan.id; planEdit(false); }
  sbShow(); });

/* ---------------- styles ---------------- */
(()=>{ const st=document.createElement('style'); st.id='sideCss'; st.textContent=`
#drawer:not([data-scr=plans]) [data-sec=plans],#drawer:not([data-scr=plans]) #pbSec,#drawer:not([data-scr=plans]) .pbtabs,#drawer:not([data-scr=plan]) [data-sec=plan],#drawer:not([data-scr=drill]) [data-sec=drill],#drawer[data-scr=drill] #ofBar,#drawer[data-scr=plan] #ofBar>:not(#ofModeBox),#drawer:not([data-scr=plan]) #sideFoot,#drawer.inbook #sideFoot{display:none!important}
#drawer .sec{border-bottom:0;padding:4px 0 10px}#drawerBody{padding-bottom:16px}
#planList[hidden],#planCal[hidden],#planSeg[hidden],#planFields[hidden],#sideNav[hidden]{display:none}
#sumPlans{margin-left:3px}
/* back bar */
#sideNav{flex:0 0 auto;display:flex;align-items:center;gap:4px;padding:3px 8px;border-bottom:1px solid var(--line);background:#fff}
#sideNav .bk{flex:1;min-width:0;min-height:44px;border:0;background:none;text-align:left;color:#1d4ed8;font-weight:700;font-size:15px;padding:0 6px;border-radius:9px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#sideNav .st{width:42px;height:40px;border:0;border-radius:9px;background:#f1f5f9;color:#0f172a;font-size:20px;line-height:1}
#sideNav span{padding:0 3px;font-size:13px;font-weight:700;color:#334155;white-space:nowrap}
/* list or calendar */
#planSeg{display:flex;margin:6px 0 4px;padding:3px;border-radius:9px;background:#f1f5f9}
#planSeg button{flex:1;min-height:36px;border:0;border-radius:7px;background:none;font-weight:700;font-size:13px;color:#475569}
#planSeg button.on{background:#fff;color:#1e3a8a;box-shadow:0 1px 3px rgba(0,0,0,.15)}
.calh{display:flex;align-items:center;margin:8px 0 2px}.calh b{flex:1;text-align:center;font-size:15px}
.calh button{width:44px;height:42px;border:0;border-radius:9px;background:none;font-size:22px;color:#334155}
.calg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px}
.calg i{padding:4px 0;text-align:center;font-style:normal;font-size:11.5px;font-weight:700;color:#64748b}
.calg button{height:40px;padding:0;border:0;border-radius:9px;background:none;font-size:14px;color:#64748b;font-variant-numeric:tabular-nums}
.calg .has{background:#e2e8f0;color:#0f172a;font-weight:700}.calg .up{background:#dbeafe;color:#1e3a8a}
.calg .now{box-shadow:inset 0 0 0 2px #2563eb;color:#1e3a8a;font-weight:800}.calg .sel{background:#2563eb;color:#fff}
.calt{display:flex;align-items:center;justify-content:space-between;min-height:34px;margin:10px 2px 0;font-size:12px;font-weight:800;color:#334155}
.calt button{border:0;background:none;min-height:34px;color:#1d4ed8;font-weight:700;font-size:13px}
/* the practice */
.phd{display:flex;align-items:flex-start;gap:6px;padding:8px 0 6px}.phd>div{flex:1;min-width:0;padding:2px}
.phd b{display:block;font-size:19px;line-height:1.2;overflow-wrap:anywhere}.phd small{display:block;margin-top:3px;font-size:13px;color:#475569}
#drawer .phd .sm{min-width:42px;height:40px;font-size:16px}#btnPlanEdit[aria-expanded=true]{background:var(--accentBg);border-color:#60a5fa}
#planFields{margin-bottom:8px;padding:2px 10px 6px;border:1px solid var(--line);border-radius:12px;background:#f8fafc}
@media (max-width:360px){#planFields{padding:0;border:0;background:none}}
.dhd{display:flex;align-items:baseline;justify-content:space-between;margin:8px 2px 2px;font-size:13px;color:#334155}#totalMin{font-weight:600;font-size:12.5px;color:#475569}
#drawer .ditem{display:grid;grid-template-columns:22px 20px auto minmax(0,1fr) 44px;column-gap:4px;row-gap:1px;align-items:center;margin:1px 0;padding:6px 0 6px 6px}
#drawer .ditem .grip{grid-area:1/1/3/2;margin:0;padding:12px 4px 12px 0;overflow:hidden;font-size:12px;white-space:nowrap}
#drawer .ditem .dn{grid-area:1/2/3/3;width:auto;font-weight:700}
#drawer .ditem .dt{grid-area:1/3/2/5;font-weight:600;white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
#drawer .ditem .dc{grid-area:2/3;font-weight:600;color:#475569}#drawer .ditem .dm{grid-area:2/3/3/5;color:#475569}
#drawer .ditem .dc~.dm{grid-area:2/4}#drawer .ditem .dc~.dm::before{content:'· '}
.goin{flex:0 0 40px;width:44px;height:44px;padding:0;border:0;border-radius:9px;background:none;color:#475569;display:flex;align-items:center;justify-content:center}.goin svg{width:18px;height:18px}
#drawer .ditem .goin{grid-area:1/5/3/6}#pbList .goin{margin:-4px -5px -4px -6px;flex-basis:36px;width:36px}#pbList .goin svg{border:0;border-radius:0}
.addd{margin:6px 0 2px}.addd>summary{display:flex;align-items:center;justify-content:center;min-height:44px;border:1.5px dashed #94a3b8;border-radius:10px;font-weight:700;font-size:14px;color:#1d4ed8;cursor:pointer;list-style:none}
.addd>summary::-webkit-details-marker,.drow>summary::-webkit-details-marker{display:none}
.blist{display:flex;flex-direction:column;gap:3px;padding:5px 0 2px}.blist button{min-height:42px;padding:0 12px;border:0;border-radius:9px;background:#f1f5f9;text-align:left;font-size:14px;font-weight:600}.blist .danger{color:#b91c1c}
#sideFoot{flex:0 0 auto;display:flex;gap:8px;padding:8px 12px calc(8px + env(safe-area-inset-bottom));border-top:1px solid var(--line);background:#fff}
#sideFoot .btn{height:42px}#sideFoot .pri{flex:1;font-size:15px}
/* one drill */
#pbList .pbi b{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.25}
#drawer .dcard .fld{margin:6px 0}
#dNotes{field-sizing:content;min-height:92px;max-height:260px;line-height:1.4}
.dai{display:block;width:100%;height:42px!important;margin:8px 0 10px}
.drow{border-top:1px solid var(--line)}.drow>summary{display:flex;align-items:center;gap:8px;min-height:46px;cursor:pointer;list-style:none;font-size:14px;font-weight:600}
.drow>summary small{flex:1;min-width:0;text-align:right;font-size:13px;font-weight:500;color:#475569;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.drow>summary::after{content:'›';width:12px;text-align:center;font-size:19px;color:#64748b;transition:transform .15s}.drow[open]>summary::after{transform:rotate(90deg)}.drow[open]{padding-bottom:10px}
#sideNav button:focus-visible,#planSeg button:focus-visible,#planCal button:focus-visible,.goin:focus-visible,.addd>summary:focus-visible,.drow>summary:focus-visible,.blist button:focus-visible{outline:2px solid var(--accent,#2563eb);outline-offset:-2px}
@media (hover:hover){#drawer .ditem:not(.on):hover,.pbi:not(.on):hover,#sideNav .bk:hover,.calh button:hover,.calg button:not(.has):hover{background:#f1f5f9}.goin:hover{background:rgba(15,23,42,.09)}.addd>summary:hover{background:#eff6ff}.blist button:hover{background:#e2e8f0}}
/* a phone held sideways: slimmer bars above and below */
@media (max-height:480px){#sideNav .bk{min-height:38px}#sideNav .st{height:34px}#sideFoot{padding-top:5px;padding-bottom:calc(5px + env(safe-area-inset-bottom))}#sideFoot .btn{height:36px}}`;
  document.head.appendChild(st); })();
