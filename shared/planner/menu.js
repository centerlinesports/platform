// Backup reminder, notices, menus, modals, lock.
import { G } from './g.js';
import { computeFrame } from './anim.js';
import { DBNAME, STORE } from './constants.js';
import { saveSettings } from './data.js';
import { closeDrawer, exportPlans, openDrawer } from './files.js';
import { SURFACE_STYLES } from 'sport/markup.js';
import { LINE_SETS, rosterAll } from './people.js';
import { lastTeamLink } from './parents.js';
import { applyView, refresh, renderAll, renderDrillList, renderHeader, renderRink } from './render.js';
import { APP_VERSION, KIND, SPORT, TERM } from 'sport/sport.js';
import { canEdit, menu, modal, teamColor } from './state.js';
import { save, saveNow, store, touch } from './storage.js';
import { renderSyncBox, syncOn } from './sync.js';
import { renderAiBox } from './ai.js';
import { HELP_TOP, centerTilesH, logoSVG, renderCenterBox, rinkTilesH } from 'sport/ui.js';
import { $, LAND_MQ, esc, toast, today } from './util.js';
import { HL_STYLES, hlStyle } from './highlight.js';

/* ================= backup reminder & notices ================= */
export const DAY=864e5;
// How often to remind (Settings → Data & sync → Backup): every 7 days unless changed; 0 = never.
export const BACKUP_EVERY=[[7,'Every week'],[14,'Every 2 weeks'],[30,'Every month'],[0,'Never']];
export const backupDays=()=>{ const v=G.settings&&G.settings.backupEvery; return BACKUP_EVERY.some(x=>x[0]===v)?v:7; };
// Due when plans changed since the last backup and the interval has passed (counted from the first open on a new device).
export function backupDue(force){ if(!G.db) return false; const now=Date.now(), last=G.db.lastBackup||0, days=backupDays(); if(!days||(!force&&now<(G.db.snooze||0))) return false;
  const edited=G.db.plans.some(p=>(p.updated||0)>Math.max(last,(G.db.created||0)+60000));
  const more=(G.hooks.edited||[]).some(f=>f()>last); // a pack's own lists
  return (edited||more)&&now-Math.max(last,G.db.created||now)>days*DAY; }
export function agoText(t){ if(!t) return 'never'; const d=Math.floor((Date.now()-t)/DAY); return d<1?'today':d===1?'yesterday':d+' days ago'; }
G.updateReady=false; G.updateLater=false;
/* New-version popup: the service worker has already saved the new copy, so
   "Update now" just saves and reloads; "Not now" leaves it for the next open.
   CSS hides it while a practice is running and brings it back afterwards. */
export const UPD_KEY=STORE+'.justUpdated';
export function renderUpdate(){ const u=$('#updPop'); if(!u) return;
  if(!G.updateReady||G.updateLater){ u.hidden=true; u.innerHTML=''; return; }
  if(!u.hidden) return;
  u.innerHTML=`<div class="ucard" role="alertdialog" aria-modal="true" aria-labelledby="updT" aria-describedby="updD">
    <div class="uic" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg></div>
    <h3 id="updT">Update ready</h3>
    <p id="updD">A new version of ${esc(document.title)} is ready to use. Your plans are saved and won't change.</p>
    <span class="uver">You have version ${APP_VERSION}</span>
    <div class="ubtns"><button class="btn" data-act="updateLater">Not now</button><button class="btn pri" data-act="reloadApp">Update now</button></div>
    <p class="unote">Not now? It updates by itself the next time you open the app.</p></div>`;
  u.hidden=false; const b=u.querySelector('.btn.pri'); if(b&&!G.run) setTimeout(()=>b.focus(),50); }
// After "Update now" reloads the page, confirm it worked.
export function justUpdated(){ try{ if(!sessionStorage.getItem(UPD_KEY)) return; sessionStorage.removeItem(UPD_KEY); }catch(e){ return; } setTimeout(()=>toast(`✓ Updated to version ${APP_VERSION}`),2400); }
export function renderNotice(){ renderUpdate(); const n=$('#notice'); if(!n||!G.db) return;
  if(store.down){ n.className=''; n.innerHTML=`<span class="msg">⚠️ <b>Your saved plans didn't open this time.</b> Nothing is lost: the browser was slow to open them. Reload to see them. Until then nothing is saved or synced.</span><button class="btn pri" data-act="reloadPage">Reload</button>`; n.hidden=false; return; }
  if(G.syncMsg){ n.className=''; n.innerHTML=`<span class="msg">🔄 ${esc(G.syncMsg)}</span><button class="btn" data-act="openSync">Sync settings</button>`; n.hidden=false; return; }
  if(canEdit()&&backupDue()&&!syncOn()){ n.className=''; n.innerHTML=`<span class="msg">💾 Time for your ${backupDays()===7?'weekly ':''}backup. Last one: <b>${agoText(G.db.lastBackup)}</b>. Plans live only on this device, so keep a copy in Files or iCloud Drive.</span><button class="btn pri" data-act="exportAll">Back up now</button><button class="btn" data-act="backupLater">Later</button>`; n.hidden=false; return; }
  const ah=G.addHomeNoticeH?G.addHomeNoticeH():''; // 📲 Add to Home Screen (install.js), the least urgent
  if(ah){ n.className='addHome'; n.innerHTML=ah; n.hidden=false; return; }
  n.hidden=true; n.innerHTML=''; }
export async function backupNow(){ const ok=await exportPlans(G.db.plans,`${SPORT.id}-plans-all-${today()}.json`,true); if(ok){ G.db.lastBackup=Date.now(); G.db.snooze=0; saveNow(); renderNotice(); renderDataBox(); toast('Backup saved'); } }

/* ================= menu, modals, lock ================= */
/* The ⋯ menu: a short list whose rows open small submenus. On a wide screen a
   submenu flies out to the left of the menu; on a phone it replaces the list,
   with ‹ Back. ⚙ Settings has its own top-bar button from 600px up, so the
   menu lists it only on phones. */
export const MENU_SUBS={
  ai:['✨','AI tools',()=>[['aiOpen','✨','Describe a drill','Type or say it, AI draws it'],['aiChange','✨','Change this drill','Easier, harder, more players…'],['aiPlanOpen','✨','Plan a practice','A whole plan from a few words'],['claudeLinks','💬','From the Claude app','Ask Claude, tap its link']]],
  dl:['⬇︎','Download & print',()=>[['planPdf','📄','Practice as PDF','Whole plan on one page, with diagrams'],['img','🖼','Drill as PNG','Picture of this drill'],['pdf','📄','Drill as PDF','One drill on a page, with notes'],['video','🎬','Animation video','The drill playing'],['print','🖨','Print whole plan','Or save it as a PDF'],
    // A phone held sideways hides the Snapshot row (landscape.js), so its Erase drawing moves here.
    ...(G.editMode&&matchMedia(LAND_MQ).matches?[['eraseLines','⌫','Erase drawing','Clear this drill (you can undo)']]:[])]],
  share:['🔗','Share',()=>[['sharePlan','🔗','Share plan link','The whole practice, plays in any browser'],...(G.editMode?[['parentLink','👪','Parent & player link','Read-only page for families']]:[]),...(lastTeamLink()?[['openLastTeam','👪','Team page','The last one you opened']]:[]),['shareDrill','🔗','Share drill link','Just this drill'],['openLink','📥','Open a shared link…','Paste a link someone sent'],['sendHelp','❓','How sending works','Link, team page, PDF or video']]],
  backup:['💾','Backup & import',()=>[['exportPlan','⬆︎','Export this plan',''],...(G.editMode?[['exportAll','⬆︎','Export all plans','Full backup file']]:[]),['importPlans','⬇︎','Import plans','From a backup file']]],
  help:['💬','Help',()=>[['ask','💬','Ask a question','Instant answers, works offline'],['help','❓','How to use','The full guide'],['guide','📖','How it works','Pictures: sending, backups, sync, no signal'],['claudeLinks','💬','Drills from the Claude app','Ask Claude, tap its link']]]};
const menuIt=(a,ic,l)=>`<button role="menuitem" data-act="${a}"><span class="mic">${ic}</span>${l}</button>`;
const menuSubIt=k=>{ const [ic,l]=MENU_SUBS[k]; return `<button role="menuitem" aria-haspopup="menu" data-act="menuSub" data-v="${k}"><span class="mic">${ic}</span>${l}<span class="mchev" aria-hidden="true">›</span></button>`; };
const menuSubList=k=>MENU_SUBS[k][2]().map(([a,ic,l,s])=>`<button role="menuitem" data-act="${a}"><span class="mic">${ic}</span><span class="msl">${l}${s?`<small>${s}</small>`:''}</span></button>`).join('');
export let menuFly=null;
function menuPlace(){ const r=$('#btnMore').getBoundingClientRect(); menu.style.left=''; menu.style.top=(r.bottom+6)+'px'; menu.style.right=Math.max(8,innerWidth-r.right)+'px'; menu.style.maxHeight=Math.max(160,innerHeight-r.bottom-14)+'px'; }
export function openMenu(sub){
  if(menuFly){ menuFly.remove(); menuFly=null; }
  const ed=G.editMode;
  let h=menuIt('runStart','▶︎','Run practice')+(G.benchMenuH?G.benchMenuH():'')+(ed?menuIt('library','📚','Drill library')+menuIt('team','👥',LINE_SETS.length?'Team &amp; lines':'Team roster'):'')+'<hr>'
    +(ed?menuSubIt('ai'):'')+menuSubIt('dl')+menuSubIt('share')+menuSubIt('backup')+'<hr>'
    +(ed?`<span class="mset">${menuIt('settings','⚙︎','Settings')}</span>`:'');
  if(G.settings.pwHash) h+=ed?menuIt('lock','🔒','Lock editing'):menuIt('unlock','🔓','Unlock editing');
  h+=(G.levelMenuH?G.levelMenuH():'')+menuSubIt('help')+(G.safetyOn?menuIt('safety','🛟','Safety &amp; terms'):''); // 🟢🔵🟣 level and Show everything (level.js)
  // A submenu on a narrow screen (or with no room to its left) takes the menu's place.
  const inPlace=sub&&(innerWidth<600||$('#btnMore').getBoundingClientRect().right-250<270);
  if(inPlace){ const [ic,l]=MENU_SUBS[sub]; menu.innerHTML=`<div class="mhead"><button class="mback" data-act="menuBack">‹ Back</button><b>${ic} ${l}</b></div>${menuSubList(sub)}`; }
  else menu.innerHTML=h;
  menuPlace(); menu.classList.add('show'); G.menuKind='more';
  if(sub&&!inPlace){ const row=menu.querySelector(`[data-act="menuSub"][data-v="${sub}"]`); row.classList.add('hot'); row.setAttribute('aria-expanded','true');
    const rr=row.getBoundingClientRect(), mr=menu.getBoundingClientRect();
    menuFly=document.createElement('div'); menuFly.id='menuFly'; menuFly.setAttribute('role','menu'); menuFly.setAttribute('aria-label',MENU_SUBS[sub][1]);
    menuFly.innerHTML=`<div class="mttl">${MENU_SUBS[sub][1]}</div>${menuSubList(sub)}`; document.body.append(menuFly);
    menuFly.style.right=(innerWidth-mr.left+4)+'px'; menuFly.style.top=Math.max(8,Math.min(rr.top-6,innerHeight-menuFly.offsetHeight-8))+'px'; }
  (sub?(inPlace?menu:menuFly).querySelector('[data-act]:not(.mback)'):null)?.focus?.({preventScroll:true});
}
export function menuIsOpen(){ return menu.classList.contains('show'); }
export function closeMenu(){ if(menu.classList.contains('show')){ G.menuWas=G.menuKind; G.menuShut=Date.now(); } G.menuKind=''; menu.classList.remove('show'); menu.style.left=''; menu.style.right=''; if(menuFly){ menuFly.remove(); menuFly=null; } }
// With a mouse, resting on a row with › opens its submenu, like a Mac menu.
menu.addEventListener('pointerover',e=>{ if(e.pointerType!=='mouse') return; const b=e.target.closest&&e.target.closest('[data-act]'); if(!b||b.classList.contains('hot')||innerWidth<600) return;
  if(b.dataset.act==='menuSub') openMenu(b.dataset.v); else if(menuFly&&b.dataset.act!=='menuBack') openMenu(); });

/* ================= plans panel (wide screens) ================= */
/* From 1100px up the plans panel sits beside the rink. The sidebar button (in the
   panel's header, and at the left of the top bar while it is hidden) or ⌘\ hides
   and shows it; the choice is kept per device. Settings → Look → Plans panel:
   Auto-hide makes it slide over the rink from the left edge instead. Narrower
   screens keep the ☰ slide-in drawer, and the same keys open and close it. */
export const SIDE_ICON=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/></svg>`;
const PANEL_KEY=DBNAME+'.plansHidden';
G.plansHidden=false; try{ G.plansHidden=localStorage.getItem(PANEL_KEY)==='1'; }catch(e){}
export const wideLayout=()=>matchMedia('(min-width:1100px)').matches;
export const plansAuto=()=>!!(G.settings&&G.settings.plansPanel==='auto');
export function applyPanel(){ const auto=plansAuto(), bd=document.body; bd.classList.toggle('plansAuto',auto); bd.classList.toggle('plansHidden',!auto&&G.plansHidden); if(!auto) bd.classList.remove('plansPeek'); panelLabels(); }
function panelLabels(){ const k=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent)?'⌘\\':'Ctrl+\\';
  const sh=$('#btnShow'), hd=$('#btnSide'); if(sh) sh.title=`Show plans (${k})`; if(hd) hd.title=`Hide plans (${k})`; }
export function setPeek(on){ clearTimeout(G.peekT); G.peekT=0; document.body.classList.toggle('plansPeek',!!on); }
export function togglePlans(){
  if(!wideLayout()){ $('#drawer').classList.contains('open')?closeDrawer():openDrawer(); return; }
  if(plansAuto()){ setPeek(!document.body.classList.contains('plansPeek')); return; }
  G.plansHidden=!G.plansHidden; try{ localStorage.setItem(PANEL_KEY,G.plansHidden?'1':''); }catch(e){} applyPanel(); }
(()=>{ const dr=$('#drawer'), edge=document.createElement('div'); edge.id='plansEdge'; edge.setAttribute('aria-hidden','true'); document.body.append(edge);
  const typing=()=>{ const a=document.activeElement; return a&&dr.contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName); };
  const leaveSoon=()=>{ clearTimeout(G.peekT); G.peekT=setTimeout(()=>{ G.peekT=0; if(!typing()&&!dr.matches(':hover')) setPeek(false); },350); };
  edge.addEventListener('pointerenter',e=>{ if(e.pointerType==='mouse'&&plansAuto()&&!G.run) setPeek(true); });
  // Moving the mouse well past the panel's edge puts it away (pointerleave misses the case
  // where the panel slid in under a mouse that hadn't moved yet).
  document.addEventListener('pointermove',e=>{ if(e.pointerType!=='mouse'||!plansAuto()||!document.body.classList.contains('plansPeek')) return;
    if(e.clientX>dr.getBoundingClientRect().right+24&&!menuIsOpen()){ if(!G.peekT) leaveSoon(); } else { clearTimeout(G.peekT); G.peekT=0; } });
  dr.addEventListener('focusout',()=>{ if(plansAuto()) setTimeout(()=>{ if(!dr.contains(document.activeElement)&&!dr.matches(':hover')) setPeek(false); },0); });
  // A tap or click anywhere else puts an auto-hide panel away (touch screens have no "leave").
  document.addEventListener('pointerdown',e=>{ if(plansAuto()&&document.body.classList.contains('plansPeek')&&!dr.contains(e.target)&&!e.target.closest('#btnShow,#modal,#menu,#menuFly')) setPeek(false); },true);
  addEventListener('resize',()=>{ if(!wideLayout()) setPeek(false); });
})();


/* ================= This plan: ⋯ menu and drill order ================= */
/* Plan actions sit in a ⋯ menu on the practice, and drills are put in order by dragging
   ⋮⋮ (or Alt+↑ / Alt+↓ on a focused drill). The panel's screens are in sidebar.js. */
export function openPlanMenu(){
  if(G.menuWas==='plan'&&Date.now()-G.menuShut<300) return; // the same ⋯ tapped again closes it
  closeMenu(); const it=(a,ic,l,c)=>`<button role="menuitem" data-act="${a}"${c?` class="${c}"`:''}><span class="mic">${ic}</span>${l}</button>`;
  menu.innerHTML=it('sharePlan','🔗','Share plan link')+it('dupPlan','📄','Duplicate plan')+it('saveTpl','⭐','Save as template')+it('history','🕘','Versions')+(G.reviewMenuH?G.reviewMenuH():'')+'<hr>'+it('delPlan','🗑','Delete plan','mdanger');
  const r=$('#btnPlanMenu').getBoundingClientRect(); menu.style.top=(r.bottom+6)+'px'; menu.style.right='auto'; menu.style.left=Math.max(8,Math.min(r.right-240,innerWidth-248))+'px'; menu.style.maxHeight=(innerHeight-r.bottom-14)+'px';
  menu.classList.add('show'); G.menuKind='plan'; }
(()=>{ const list=$('#drillList'); let drag=null;
  list.addEventListener('pointerdown',e=>{ const g=e.target.closest&&e.target.closest('.grip'); if(!g||!canEdit()||e.button>0) return;
    const it=g.closest('.ditem'); e.preventDefault(); drag={it,pid:e.pointerId,order:[...list.children].map(x=>x.dataset.id)}; try{ g.setPointerCapture(e.pointerId); }catch(x){} it.classList.add('dragging'); });
  list.addEventListener('pointermove',e=>{ if(!drag||e.pointerId!==drag.pid) return;
    const nx=[...list.children].filter(o=>o!==drag.it).find(o=>{ const r=o.getBoundingClientRect(); return e.clientY<r.top+r.height/2; });
    if(nx){ if(drag.it.nextElementSibling!==nx) list.insertBefore(drag.it,nx); } else if(list.lastElementChild!==drag.it) list.append(drag.it); });
  const end=e=>{ if(!drag||e.pointerId!==drag.pid) return; const d=drag; drag=null; d.it.classList.remove('dragging'); G.dragEnd=Date.now();
    const ids=[...list.children].map(x=>x.dataset.id); if(ids.join()===d.order.join()) return;
    G.plan.drills=ids.map(id=>G.plan.drills.find(x=>x.id===id)).filter(Boolean); touch(); save(); renderDrillList(); renderHeader(); };
  list.addEventListener('pointerup',end); list.addEventListener('pointercancel',end);
  // The click that ends a drag must not open the drill under it.
  list.addEventListener('click',e=>{ if(Date.now()-(G.dragEnd||0)<400){ e.stopPropagation(); e.preventDefault(); } },true);
})();

/* Styles for the menu, Settings tabs and plans panel, shared by every sport. */
(()=>{ const st=document.createElement('style'); st.id='chromeCss'; st.textContent=`
#pDate,#pStart{min-width:0}
#menu{overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
#menu button,#menuFly button{align-items:center}
.mic{width:1.35em;text-align:center;flex:0 0 auto}
#menu .mchev{margin-left:auto;padding-left:12px;color:#94a3b8;font-size:19px;line-height:1}
#menu button.hot{background:#eef2ff}
#menu .mhead{display:flex;align-items:center;gap:4px;padding:2px 4px 6px;border-bottom:1px solid var(--line);margin-bottom:4px;font-size:15px;white-space:nowrap}
#menu .mhead .mback{width:auto;padding:6px 8px;color:#2563eb;font-weight:700}
.msl{display:flex;flex-direction:column;gap:1px;text-align:left}.msl small{font-size:12px;color:#64748b}
#menuFly{position:fixed;z-index:61;background:#fff;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.25);padding:6px;min-width:250px}
#menuFly button{display:flex;width:100%;text-align:left;border:0;background:none;padding:9px 12px;border-radius:8px;font-size:15px;gap:10px;color:inherit}
#menuFly button:hover,#menuFly button:focus-visible{background:#f1f5f9}
#menuFly .mttl{font-size:11px;font-weight:800;letter-spacing:.06em;color:#64748b;padding:6px 12px 2px;text-transform:uppercase}
.mset{display:contents}
/* Safari counts a picker's longest choice as page width, so Settings scrolled sideways: keep it inside the picker. */
.mgrid :is(select,input){min-width:0}.mgrid select{contain:paint}
.sfold{border:1px solid var(--line,#e2e8f0);border-radius:12px;margin:8px 0;background:#fff}
.sfold>summary{display:flex;align-items:center;gap:10px;min-height:48px;padding:6px 12px;box-sizing:border-box;cursor:pointer;list-style:none;border-radius:12px;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.sfold>summary::-webkit-details-marker,.sndlist>summary::-webkit-details-marker{display:none}
.sfold>summary b{font-size:15px;white-space:nowrap}
.sfold .sfv{margin-left:auto;min-width:0;text-align:right;font-size:13.5px;color:#475569}
.sfold>summary::after,.sndlist>summary::after{content:'›';flex:none;color:#94a3b8;font-size:20px;line-height:1;transition:transform .15s}
.sfold[open]>summary::after,.sndlist[open]>summary::after{transform:rotate(90deg)}
.sfold>summary:focus-visible,.sndlist>summary:focus-visible{outline:2px solid #2563eb;outline-offset:-2px}
@media (hover:hover){.sfold>summary:hover{background:#f8fafc}}
@media (max-width:430px){.sfold>summary{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 10px;min-height:56px;align-content:center}.sfold .sfv{grid-area:2/1;margin:0;text-align:left}.sfold>summary::after{grid-area:1/2/3/3}}
.sfin{padding:2px 12px 10px;border-top:1px solid #eef2f7}
@media (min-width:600px){#menu .mset{display:none}}
@media (max-width:599px){#btnSettings{display:none}
 .stabs{display:grid;grid-template-columns:repeat(3,1fr)}.stabs button{flex-direction:row;justify-content:center;gap:5px;padding:8px 2px}.stabs button span{font-size:15px}}
#btnSide,#btnShow{display:none;align-items:center;justify-content:center}
#plansEdge{display:none;position:fixed;left:0;top:0;bottom:0;width:8px;z-index:38}
@media (min-width:1100px){
 #btnSide{display:inline-flex}
 body.plansHidden #btnShow,body.plansAuto #btnShow{display:inline-flex}
 body.plansHidden #drawer{display:none}
 body.plansAuto #drawer{position:fixed;top:0;bottom:0;left:0;z-index:40;transform:translateX(-104%);transition:transform .2s ease;box-shadow:6px 0 30px rgba(0,0,0,.28)}
 body.plansAuto.plansPeek #drawer{transform:none}
 body.plansAuto #plansEdge{display:block}
}
#menu button.mdanger{color:#b91c1c}
#drawer .sm.dots{font-size:17px;line-height:1;padding:3px 10px;letter-spacing:1px}
#drawer .g2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
#drawer .g2 .fld input{min-width:0;padding:7px 6px}
#drawer .grip{color:#94a3b8;cursor:grab;letter-spacing:-2px;font-size:14px;padding:6px 4px 6px 0;margin:-6px 0;touch-action:none;user-select:none;-webkit-user-select:none}
#drawer .ditem.dragging{background:#fff;box-shadow:0 6px 18px rgba(15,23,42,.22);border-color:#93c5fd;position:relative;z-index:2}
#drawer .ditem.dragging .grip{cursor:grabbing}
#drawer .mrow{display:flex;align-items:center;gap:10px;margin:8px 0}
#drawer .mrow .lbl{font-size:12px;font-weight:600;color:#475569}
#drawer .step{display:inline-flex;align-items:center;border:1px solid #cbd5e1;border-radius:9px;overflow:hidden;background:#fff}
#drawer .step button{border:0;background:#fff;width:34px;height:34px;font-size:18px;color:#334155}
#drawer .step input{width:54px;border:0;text-align:center;font-weight:700;font-size:15px;padding:6px 0;background:#fff;color:var(--ink);-moz-appearance:textfield}
#drawer .step input::-webkit-inner-spin-button,#drawer .step input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
@media print{#menuFly,#plansEdge{display:none!important}}
/* Sideways rows (tool bar, snapshot bar, play bar, Playbook tag chips) hide their scroll bar,
   so on a Mac with a mouse nothing said more was off to the right. With a mouse or trackpad
   (hover + fine pointer) show a thin gray line under them instead. Safari, Chrome and Edge
   honor ::-webkit-scrollbar and keep it showing even with macOS overlay scroll bars; Firefox
   gets scrollbar-width:thin. Touch screens (iPhone, iPad, Android) keep the clean look and
   swipe as before. overflow-x:scroll keeps the 7px strip there even when a row fits (no thumb
   is drawn then), so the line never adds or removes height: toggling it fed ResizeObservers
   (stage, animBar version tag) and WebKit reported ResizeObserver loops. The body prefix
   outranks the scrollbar-width:none rules in app.html and playbook.js, whichever loads last. */
@media (hover:hover) and (pointer:fine){
body :is(.bar,#snapBar,#animBar,.pbchips){scrollbar-width:auto;overflow-x:scroll}
body :is(.bar,#snapBar,#animBar,.pbchips)::-webkit-scrollbar{display:block;height:7px;background:transparent}
body :is(.bar,#snapBar,#animBar,.pbchips)::-webkit-scrollbar-thumb{background:#a3b1c2;border-radius:7px;border:1px solid transparent;background-clip:padding-box}
body :is(.bar,#snapBar,#animBar,.pbchips)::-webkit-scrollbar-thumb:hover{background-color:#64748b}
body :is(.bar,#snapBar,#animBar,.pbchips)::-webkit-scrollbar-track{background:transparent}
@supports not selector(::-webkit-scrollbar){body :is(.bar,#snapBar,#animBar,.pbchips){scrollbar-width:thin;scrollbar-color:#a3b1c2 transparent}}
}`; document.head.append(st); })();
export function openModal(html){ modal.innerHTML=`<div class="mcard" role="dialog" aria-modal="true">${html}</div>`; modal.classList.add('show'); }
export function closeModal(){ modal.classList.remove('show'); modal.innerHTML=''; if(typeof G.chooseRes==='function'){ const r=G.chooseRes; G.chooseRes=null; r(null); } }
modal.addEventListener('click',e=>{ if(e.target===modal) closeModal(); });
export async function hashPw(p){ try{ const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(SPORT.id+'-planner:'+p)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); }
  catch(e){ let h=5381; for(const c of p) h=((h<<5)+h+c.charCodeAt(0))|0; return 'd'+h; } }
export function askPassword(){
  openModal(`<h3>Unlock editing</h3><form id="pwForm"><input type="password" id="pwIn" placeholder="Password" autocomplete="current-password"><div class="row"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Unlock</button></div></form>`);
  const inp=$('#pwIn'); setTimeout(()=>inp.focus(),50);
  $('#pwForm').addEventListener('submit',async e=>{ e.preventDefault(); if(await hashPw(inp.value)===G.settings.pwHash){ G.editMode=true; closeModal(); renderAll(); toast('Editing unlocked'); } else { inp.value=''; toast('Wrong password'); } });
}
export function lockNow(){ G.editMode=false; G.selection=null; G.drawing=null; G.tool='select'; renderAll(); toast('Locked — view only'); }
G.taps=0, G.tapT=0;
export function titleTap(){ const now=Date.now(); if(now-G.tapT>1500) G.taps=0; G.tapT=now; if(++G.taps<5) return; G.taps=0;
  if(!G.editMode) askPassword(); else if(G.settings.pwHash) lockNow(); else toast('Set a password in Settings to lock editing'); }
$('#title').addEventListener('click',titleTap); $('#title2').addEventListener('click',titleTap);
G.lastTab='teams';
try{ G.lastTab=localStorage.getItem(DBNAME+'.tab')||'teams'; }catch(e){}
// What each 3D look is called in Settings (rig3d.js v3Looks lists the ones this sport has).
const V3_LOOK_TEXT={real:'Real (human bodies and faces)',plus:'Lifelike+ (cloth folds, sunlight)',game:'🎮 Game (painted uniforms, game-style skating)',lifelike:'Lifelike (rigged 3D body)',detailed:'Detailed (helmets, numbered jerseys)',simple:'Simple (fastest)',sport:'Lifelike (real build, painted uniforms)'};
const looks3=()=>window.V3&&V3.looks?V3.looks():[];
const names3=()=>looks3().length>1||looks3().length===1&&!V3.ownFigure; // 3D views that show players' names
export const STABS=[['teams','👥','Teams'],['rink',SPORT.emoji,'Look'],['play','▶️','Playback'],['data','💾','Data & sync'],['ai','✨','AI key'],['lock','🔒','Lock']];
// Tabs that became sections of another tab (Settings went from 7 tabs to 6 in v2026.12.19.x): tab, then the section to scroll to.
export const STAB_ALIAS={center:['rink','centerSec'],sync:['data','syncSec']};
/* Settings → Playback: each section is one line, closed at first, with its current choice beside the name.
   foldH() draws one; foldVal[id]() returns the text on its line (sound.js and voice.js add their own) and
   foldSync() writes them again. The browser's own <details>, so keyboard and screen readers work. A section
   the coach opened stays open until the app is reloaded (foldOpen), so Settings can be closed to look at the rink. */
export const foldVal={}, foldOpen=new Set();
export const foldH=(id,name,body,feat='')=>`<details class="sfold" data-fold="${id}"${feat?` data-feat="${feat}"`:''}${foldOpen.has(id)?' open':''}><summary><b>${name}</b><span class="sfv"></span></summary><div class="sfin">${body}</div></details>`;
export function foldSync(){ document.querySelectorAll('#modal .sfold').forEach(d=>{ const f=foldVal[d.dataset.fold]; d.querySelector('.sfv').textContent=f?f():''; }); }
document.addEventListener('toggle',e=>{ const d=e.target; if(d.matches&&d.matches('.sfold')) foldOpen[d.open?'add':'delete'](d.dataset.fold); },true);
// Opening a section near the bottom (always, on a phone) brings it up, so what it holds can be seen.
modal.addEventListener('click',e=>{ const s=e.target.closest('.sfold>summary,.sndlist>summary'); if(s) setTimeout(()=>{ const d=s.parentElement, b=d.closest('.sbody'); if(!b||!d.open) return;
  const r=d.getBoundingClientRect(), v=b.getBoundingClientRect(); if(r.bottom>v.bottom) b.scrollTop+=r.top-v.top-4; },0); });
modal.addEventListener('input',foldSync); modal.addEventListener('change',foldSync);
const foldPick=id=>{ const s=$(id), o=s&&s.options&&s.options[s.selectedIndex]; return o?o.text.split(' (')[0]:''; }; // the picked option, without its (explanation)
export const joinDot=a=>a.filter(Boolean).join(' · ');
foldVal.lines=()=>{ const h=$('#sHlStyle'), hl=h&&getComputedStyle(h.parentElement).display!=='none'; // Highlight is hidden in Rookie
  return joinDot([{all:'All lines',current:'This step’s lines',hide:'Lines hidden'}[$('#sALines').value],hl&&(h.value==='off'?'No highlight':h.value==='ring'?'Ring':foldPick('#sHlStyle'))]); };
foldVal.v3=()=>joinDot([foldPick('#sLook3d')||foldPick('#sQ3d')+' quality',$('#sName3d')&&($('#sName3d').value==='pill'?'One-line pill':'White tag')]);
export function setTab(id){ if(STAB_ALIAS[id]) id=STAB_ALIAS[id][0]; G.lastTab=id; try{ localStorage.setItem(DBNAME+'.tab',id); }catch(e){}
  document.querySelectorAll('.stabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===id)); document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.dataset.tab===id)); const b=$('.sbody'); if(b) b.scrollTop=0; }
export function openSettings(tab){
  let jump=null; if(typeof tab==='string'){ G.lastTab=tab; if(STAB_ALIAS[tab]) [G.lastTab,jump]=STAB_ALIAS[tab]; }
  if(STAB_ALIAS[G.lastTab]) G.lastTab=STAB_ALIAS[G.lastTab][0]; if(!STABS.some(x=>x[0]===G.lastTab)) G.lastTab='teams';
  const t=G.settings.teams;
  openModal(`<div class="shead">${logoSVG(false,46)}<h3>Settings</h3></div><div class="stabs">${STABS.map(([id,ic,l])=>`<button data-act="stab" data-v="${id}"><span>${ic}</span>${l}</button>`).join('')}</div><div class="sbody">
  <div class="pane" data-tab="teams"><p class="note" style="margin-top:0">Team colors are used for players. Team A's color is also the default ${TERM.center} color.</p><div class="mgrid">
   <span>Team A</span><input type="text" id="sAn" value="${esc(t.A.name)}" maxlength="20"><input type="color" id="sAc" value="${t.A.color}">
   <span>Team B</span><input type="text" id="sBn" value="${esc(t.B.name)}" maxlength="20"><input type="color" id="sBc" value="${t.B.color}">
  </div>${document.querySelector('#camSeg [data-v="3d"]')?`<div data-feat="v3"><h4>🧊 3D jerseys</h4><p class="note" style="margin-top:0">A school or team name across the front of the jersey${SPORT.id==="hockey"?" (also on the 3D scoreboard)":""}. It starts as the team’s name. Pick a second color too, for stripes and numbers.</p><div class="mgrid">
   <span>Team A</span><input type="text" id="sAw" value="${esc(t.A.word||t.A.name||'Team A')}" maxlength="14" placeholder="e.g. Team A"><input type="color" id="sAc2" value="${t.A.color2||'#ffffff'}">
   <span>Team B</span><input type="text" id="sBw" value="${esc(t.B.word||t.B.name||'Team B')}" maxlength="14" placeholder="e.g. Team B"><input type="color" id="sBc2" value="${t.B.color2||'#ffffff'}"></div></div>`:''}
  <div data-feat="roster"><h4>Roster</h4><p class="note" style="margin-top:0">${rosterAll().length?`<b>${rosterAll().length}</b> players`:'No players yet'}. Add names, numbers and positions${LINE_SETS.length?', and set your lines,':''} in 👥 Team. Then select a player on the ${TERM.surface} and pick a name, or use <b>Assign roster names</b>${LINE_SETS.length?' or <b>🏒 Use lines</b>':''} in the Plans panel. Names stay on this device; drill links never include them.</p>
  <div class="row" style="justify-content:flex-start;margin-top:0"><button class="btn pri" data-act="team" data-v="players">👥 Open Team</button></div>
  <div class="mgrid" style="grid-template-columns:auto 1fr"><span>Player labels</span><select id="sLab"><option value="role">Position (F1, D2)</option><option value="jersey">Jersey number (17)</option><option value="name">Position + first name below</option><option value="jerseyName">Jersey number + first name below</option><option value="jerseyPos">Number + position (12F)</option><option value="jerseyPosName">Number + position + name</option></select></div></div></div>
  <div class="pane" data-tab="rink"><div class="mlab">${TERM.Surface} style</div><div class="rgrid" id="rinkTiles">${rinkTilesH()}</div><div class="mgrid" style="grid-template-columns:auto 1fr">
   <span>Item size</span><select id="sSize"><option value="0.8">Small</option><option value="1">Medium</option><option value="1.3">Large</option></select>
   <div data-feat="looks" style="display:contents"><span>Print style</span><select id="sPStyle"><option value="same">Same as ${TERM.surface} style</option>${Object.entries(SURFACE_STYLES).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}</select></div>
   <span>${TERM.Surface} direction</span><select id="sOr"><option value="auto">Auto (fit the screen)</option><option value="h">Always sideways</option><option value="v">Always up and down</option></select>
   <span>Plans panel</span><select id="sPanel"><option value="button">Button: show or hide it yourself</option><option value="auto">Auto-hide: slides out from the left edge</option></select>
  </div>
  <p class="note" style="margin-top:2px">Plans panel is for wide screens (Mac, iPad held sideways), where the plans sit beside the ${TERM.surface}. Hide or show them with the ${SIDE_ICON} button or <b>⌘\</b> (Ctrl+\ on Windows).</p>
  <h4 id="centerSec">${TERM.Center}</h4><p class="note" style="margin-top:0">Tip: ${TERM.centerTip} to jump here.</p><div class="rgrid cgrid" id="centerTiles">${centerTilesH()}</div><div id="centerBox"></div></div>
  <div class="pane" data-tab="play"><p class="note" style="margin-top:0">How drills look while they play, in Run practice and in 🎬 Video.</p>
  ${foldH('lines','〰️ Lines and highlight',`<label class="chk"><input type="checkbox" id="sSteps"${G.settings.showSteps?' checked':''}> Show step numbers on lines</label>
  <div class="mgrid" style="grid-template-columns:auto 1fr">
   <span>${TERM.moveLines}</span><select id="sALines"><option value="all">Show all lines</option><option value="current">Only this step’s lines</option><option value="hide">Hide lines</option></select>
   <div data-feat="hl" style="display:contents"><span>Highlight</span><select id="sHlStyle">${HL_STYLES.map(([v,n])=>`<option value="${v}"${hlStyle()===v?' selected':''}>${n}</option>`).join('')}</select></div></div>
  <p class="note" data-feat="hl" style="margin-top:4px">Highlight: the player with the ${TERM.ball}. Ring marks who has the ${TERM.ball} and who the next pass goes to. Pressure shows how close the nearest opponent is. Spotlight fades everyone else.</p>
  <p class="note" style="margin-top:4px">Lines come back when you press ⏮ or start editing.</p>`)}
  ${document.querySelector('#camSeg [data-v="3d"]')?foldH('v3','🧊 3D view',`<div class="mgrid" style="grid-template-columns:auto 1fr">
   ${looks3().length>1?`<span>Players</span><select id="sLook3d">${looks3().map(l=>`<option value="${l}">${V3_LOOK_TEXT[V3.ownFigure&&l==='lifelike'?'sport':l]}</option>`).join('')}</select>`:'<input type="hidden" id="sLook3d">'}
   ${window.V3&&V3.who?`<span>Who is playing</span><select id="sWho3d">${V3.who.map(w=>`<option value="${w[0]}">${w[1]}</option>`).join('')}</select>`:''}
   ${V3.official&&KIND.drop?`<span>Faceoff official</span><select id="sFoStance"><option value="usa">USA Hockey: chest up, out and down from the hip</option><option value="nhl">NHL: low and wide, arm straight out</option></select>`:''}
   <span>Arena</span><select id="sFx3d"><option value="on">Shadows, ice reflections, lights and crowd</option><option value="off">Plain (for older phones and tablets)</option></select>
   <span>Quality</span><select id="sQ3d"><option value="auto">Auto (Medium on phones)</option><option value="high">High (sharpest, cloth texture)</option><option value="medium">Medium</option><option value="low">Low (fastest)</option></select>
   ${window.V3&&V3.ownFigure?'<input type="hidden" id="sFace3d">':'<span>Face guard</span><select id="sFace3d"><option value="visor">Visor</option><option value="cage">Cage (youth)</option><option value="none">None</option></select>'}
   ${names3()?`<span>Player names</span><select id="sName3d"><option value="tag">White tag under the number</option><option value="pill">One-line pill, name beside the number</option></select>`:''}</div>
  ${names3()?'<p class="note" style="margin-top:4px">Names show when Teams → Player labels includes the first name.</p>':''}
  <p class="note" style="margin-top:4px">If 3D feels slow on an older iPhone or iPad, ${V3.ownFigure?'pick Low quality, Plain arena or Simple players.':'pick Low quality and a Plain arena. On Auto, a drill that plays slowly gets a lighter picture by itself.'}</p>`,'v3'):''}</div>
  <div class="pane" data-tab="data"><div id="dataBox"></div><h4 id="syncSec">🔄 Sync between devices</h4><div id="syncBox"></div></div>
  <div class="pane" data-tab="ai"><div id="aiBox"></div></div>
  <div class="pane" data-tab="lock"><div id="pwBox"></div></div>
  </div><div class="row sfoot"><button class="btn pri" data-act="closeModal">Done</button></div>`);
  modal.querySelector('.mcard').classList.add('settings'); setTab(G.lastTab);
  if(jump){ const j=$('#'+jump); if(j) setTimeout(()=>j.scrollIntoView({block:'start'}),30); }
  $('#sLab').value=G.settings.labelMode||'role';
  $('#sLab').addEventListener('change',()=>{ G.settings.labelMode=$('#sLab').value; saveSettings(); refresh(); });
  $('#sSize').value=String(G.settings.size); $('#sOr').value=G.settings.orient; $('#sPStyle').value=G.settings.printStyle||'same';
  const upd=()=>{ t.A.name=$('#sAn').value||'Team A'; t.A.color=$('#sAc').value; t.B.name=$('#sBn').value||'Team B'; t.B.color=$('#sBc').value; if($('#sAw')){ for(const k of ['A','B']){ const w=$('#s'+k+'w').value.trim(); t[k].word=w===t[k].name?'':w; const c2=$('#s'+k+'c2'); if(c2.dataset.set) t[k].color2=c2.value; } }
    G.settings.size=parseFloat($('#sSize').value)||1; G.settings.orient=$('#sOr').value; G.settings.showSteps=$('#sSteps').checked; G.settings.printStyle=$('#sPStyle').value; G.settings.animLines=$('#sALines').value; G.settings.hlStyle=$('#sHlStyle').value; delete G.settings.hlPuck; if($('#sFoStance')){ G.settings.foStance=$('#sFoStance').value; V3.dirty=V3.moving=true; } if($('#sLook3d')){ G.settings.look3d=$('#sLook3d').value||G.settings.look3d; G.settings.fx3d=$('#sFx3d').value!=='off'; G.settings.q3d=$('#sQ3d').value; G.settings.face3d=$('#sFace3d').value||G.settings.face3d; if($('#sName3d')) G.settings.name3d=$('#sName3d').value; if($('#sWho3d')) G.settings.players3d=$('#sWho3d').value; if(window.V3&&V3.R){ V3.sig=''; V3.fxApply&&V3.fxApply(); V3.bar&&V3.bar(); } } G.settings.plansPanel=$('#sPanel').value; saveSettings(); applyPanel(); applyView(); renderRink(); if(G.A) computeFrame(); refresh(); };
  $('#sALines').value=G.settings.animLines||'all'; $('#sPanel').value=G.settings.plansPanel==='auto'?'auto':'button';
  if($('#sLook3d')){ $('#sLook3d').value=looks3().includes(G.settings.look3d)?G.settings.look3d:looks3()[0]||''; $('#sFx3d').value=G.settings.fx3d===false?'off':'on';
    $('#sQ3d').value=['high','medium','low'].includes(G.settings.q3d)?G.settings.q3d:'auto'; $('#sFace3d').value=['cage','none'].includes(G.settings.face3d)?G.settings.face3d:'visor';
    if($('#sFoStance')) $('#sFoStance').value=G.settings.foStance==='nhl'?'nhl':'usa';
    if($('#sName3d')) $('#sName3d').value=G.settings.name3d==='pill'?'pill':'tag';
    if($('#sWho3d')) $('#sWho3d').value=(V3.who.find(w=>w[0]===G.settings.players3d)||V3.who[0])[0];
    for(const id of ['#sLook3d','#sFx3d','#sQ3d','#sFace3d','#sName3d','#sWho3d','#sFoStance']) $(id)&&$(id).addEventListener('change',upd); }
  ['#sAn','#sAc','#sBn','#sBc','#sSize','#sOr','#sSteps','#sPStyle','#sALines','#sHlStyle','#sPanel'].forEach(id=>{ $(id).addEventListener('input',upd); $(id).addEventListener('change',upd); });
  if($('#sAw')) ['#sAw','#sBw','#sAc2','#sBc2'].forEach(id=>{ $(id).addEventListener('input',e=>{ if(e.target.type==='color') e.target.dataset.set=1; upd(); }); });
  renderPwBox(); renderCenterBox(); renderDataBox(); renderSyncBox(); renderAiBox();
  for(const f of G.hooks.settings) f();
  foldSync();
}
export const PALETTE=['#1d4ed8','#0ea5e9','#0f766e','#16a34a','#ca8a04','#ea580c','#dc2626','#7f1d1d','#7c3aed','#0f172a','#64748b','#ffffff'];
export function colorRowH(k,label,cur,teamOpt){
  const isPreset=v=>PALETTE.includes(v);
  let h=`<div class="mlab">${label}</div><div class="palette">`;
  if(teamOpt) h+=`<button class="sw tsw ${!cur?'on':''}" data-act="cColor" data-k="${k}" data-v="" style="background:${teamColor('A')}" title="Team A color">A</button>`;
  h+=PALETTE.map(v=>`<button class="sw ${cur===v?'on':''}" data-act="cColor" data-k="${k}" data-v="${v}" style="background:${v}" aria-label="${v}"></button>`).join('');
  const custom=cur&&!isPreset(cur);
  h+=`<label class="sw csw ${custom?'on':''}" title="Pick any color"${custom?` style="background:${cur}"`:''}><input type="color" data-k="${k}" value="${cur||teamColor('A')}"></label></div>`;
  return h; }
export async function renderDataBox(){ const box=$('#dataBox'); if(!box) return;
  let used=''; try{ if(navigator.storage&&navigator.storage.estimate){ const e=await navigator.storage.estimate(); if(e.usage!=null) used=(e.usage/1048576).toFixed(1)+' MB used'; } }catch(e){}
  const off=navigator.serviceWorker&&navigator.serviceWorker.controller;
  box.innerHTML=`<h4 style="margin-top:0">Backup</h4><p>Last full backup: <b>${G.db.lastBackup?new Date(G.db.lastBackup).toLocaleString():'never'}</b>${G.db.lastBackup?` (${agoText(G.db.lastBackup)})`:''}</p>
  <div class="row" style="justify-content:flex-start"><button class="btn pri" data-act="exportAll">⬆︎ Export all plans</button><button class="btn" data-act="importPlans">⬇︎ Import plans</button></div>
  <p class="note">Export all saves every plan, your drill library and roster in one file. On iPhone or iPad choose <b>Save to Files</b> (iCloud Drive).</p>
  <div class="mgrid" style="grid-template-columns:auto 1fr"><span>Remind me</span><select id="sBkEvery">${BACKUP_EVERY.map(([v,l])=>`<option value="${v}"${backupDays()===v?' selected':''}>${l}</option>`).join('')}</select></div>
  ${autoBackupCan()?`<label class="chk"><input type="checkbox" id="sBkAuto"${autoBackupOn()?' checked':''}${backupDays()?'':' disabled'}> Download the backup file by itself when it's due</label>`:''}
  <p class="note" style="margin-top:2px">${autoBackupCan()?'When a backup is due, the app saves the file to your Downloads folder as it opens, and says so. Nothing is sent anywhere.':'iPhone and iPad need a tap to save a file, so here the reminder gives you a one-tap <b>Back up now</b> instead.'} The reminder only comes when you've changed something since the last backup.</p>
  <h4>Storage on this device</h4><ul>
  <li>${store.idb?'Saved in the browser database (IndexedDB), one record per plan.':'Saved in browser local storage (the database is not available here).'}</li>
  <li>${store.persisted?'✅ Protected: the browser has agreed not to clear this data on its own.':'⚠︎ Not protected: the browser may clear it when space is low, or Safari may after 7 days without a visit. On iPhone and iPad, use the Home Screen app to avoid this.'}</li>
  ${used?`<li>${used}</li>`:''}
  <li>${off?'✅ Ready to work offline.':'Offline use starts after the app has loaded once from the internet.'}</li></ul>
  <h4>Sample plan</h4><p class="note" style="margin-top:0">Put the “Sample practice” plan back the way it came, or add it again if you deleted it. Your own plans are not touched.</p>
  <div class="row" style="justify-content:flex-start"><button class="btn" data-act="resetSample">↺ Reset the sample plan</button></div>
  <p class="note">Version ${APP_VERSION} · <a href="#" data-act="whatsNew">What's new</a></p>
  <p class="note"><a href="#" data-act="safety">🛟 Safety and "not affiliated"</a></p>
  <p class="note">© 2026 Center Line Sports. All rights reserved. · <a href="https://centerlinesports.app/terms/" target="_blank" rel="noopener">Terms</a> · <a href="https://centerlinesports.app/privacy/" target="_blank" rel="noopener">Privacy</a></p>`;
  const ev=box.querySelector('#sBkEvery'), au=box.querySelector('#sBkAuto'); // the box may already be closed (the storage estimate is async)
  ev.addEventListener('change',()=>{ G.settings.backupEvery=+ev.value; saveSettings(); if(au) au.disabled=!backupDays(); renderNotice(); });
  if(au) au.addEventListener('change',()=>{ G.settings.autoBackup=au.checked; saveSettings(); }); }
// Automatic download needs a computer: iPhone and iPad only save a file from a tap (the share sheet).
export const autoBackupCan=()=>!matchMedia('(pointer:coarse)').matches;
export const autoBackupOn=()=>autoBackupCan()&&G.settings.autoBackup!==false;
// On opening the app: when a backup is due and this device can save files by itself, save one.
export async function autoBackup(){ if(!G.db||store.down||!canEdit()||!autoBackupOn()||!backupDue(true)) return false;
  const ok=await exportPlans(G.db.plans,`${SPORT.id}-plans-all-${today()}.json`,true); if(!ok) return false;
  G.db.lastBackup=Date.now(); G.db.lastAuto=G.db.lastBackup; G.db.snooze=0; saveNow(); renderNotice(); toast('💾 Backup saved to your Downloads folder'); return true; }
export function renderPwBox(){
  const box=$('#pwBox'); if(!box) return;
  box.innerHTML=(G.settings.pwHash?`<p class="note">A password is set. The app opens view-only on this device; tap the title 5 times to unlock editing.</p>`:`<p class="note">With a password, the app opens view-only (play, print, export). Tap the title 5 times to unlock editing. It is stored only on this device and stops casual edits; it is not strong security.</p>`)+
   `<input type="password" id="pw1" placeholder="${G.settings.pwHash?'New password':'Password'}" autocomplete="new-password"><input type="password" id="pw2" placeholder="Repeat password" autocomplete="new-password"><div class="row" style="justify-content:flex-start"><button class="btn" data-act="setPw">${G.settings.pwHash?'Change password':'Set password'}</button>${G.settings.pwHash?'<button class="btn danger" data-act="removePw">Remove password</button>':''}</div>`;
}
// ⋯ → How to use opens the full guide (how-to.html, built from HOW-TO-USE.md) in a new tab.
// If the browser blocks the new tab, the short in-app summary shows instead.
// (When developing from src/app.html the guide is one folder up.)
export const GUIDE=/\/src\/[^/]*$/.test(location.pathname)?'../how-to.html':'how-to.html';
export function openGuide(){ closeMenu(); let w=null; try{ w=window.open(GUIDE,'_blank'); }catch(e){} if(!w) openHelp(); }
export function openHelp(){
  openModal(`<h3>How to use</h3><ul>
  ${HELP_TOP}
  <li><b>Plans:</b> ☰ opens your plans and drills, with minutes and notes. Everything saves automatically on this device.</li>
  <li><b>Move plans between devices:</b> ⋯ → Export this plan, send the file (AirDrop, iCloud Drive), then ⋯ → Import plans on the other device.</li>
  <li><b>Print:</b> ⋯ → Print / save PDF prints every drill in the plan with notes. 🎬 Video saves the animation to send to players.</li>
  <li><b>At practice:</b> ⋯ → Run practice shows one drill at a time with a countdown and keeps the screen on. Set a Start time in ☰ to see clock times.</li>
  <li><b>Reuse drills:</b> ☰ → Save to library, then 📚 Library → Add to plan. ⋯ → Share drill link sends one drill to another coach.</li>
  <li><b>Roster:</b> ⚙︎ Settings → Teams. Type players as “17 Jake Smith”, then pick names for players on the ${TERM.surface}.</li>
  <li><b>Zoom:</b> pinch with two fingers (trackpad pinch on a Mac). Tap ⤢ Fit to zoom out.</li>
  <li><b>Works offline</b> once it has opened with internet. Back up with ⋯ → Export all plans; the app reminds you.</li></ul>
  <div class="row"><button class="btn" data-act="ask">💬 Ask a question</button><a class="btn" href="${GUIDE}" target="_blank" rel="noopener" style="text-decoration:none">📖 Full guide</a><button class="btn pri" data-act="closeModal">Got it</button></div>`);
}
/* ================= version and what's new ================= */
// Newest first. Shared by every sport, so the wording uses TERM (rink/field, puck/ball).
// only:'<sport id>' limits an entry to one sport's What's new.
export const CHANGES=[
  {v:'2026.12.23.10',only:'hockey',items:()=>[
    '🙋 Hockey Officiating, Make the call: the choices now have a colored letter, A to D, right under the question. The empty gap is gone and the rink is larger. Official’s eyes has the same buttons and its own icon.',
    '👁 Show me the call stays in 3D at every level. Use the view buttons at the bottom for 3D or Flat.']},
  {v:'2026.12.23.6',items:()=>[
    '🛟 New at the bottom of the ⋯ menu: Safety & terms. In short: drills and AI suggestions are ideas, you decide what is safe for your players, and Center Line Sports is not affiliated with any league or governing body.',
    ...(SPORT.id==='hockey'?['🦓 Hockey Officiating says it too, at the top of Plans and in the rulebook quiz: the current rulebook has the last word.']:[])]},
  {v:'2026.12.23.5',only:'hockey',items:()=>[
    '🧤 3D players really hold their sticks: new gloves with fingers and a thumb closed around the shaft, a cuff, and a wrist that bends.',
    '🏒 New 3D sticks: the shaft bends smoothly into a long, curved blade that lies flat on the ice, with a taped grip on top.',
    '⚫ In 3D the puck now rides on the blade: when a player carries it, winds up to shoot, or catches a pass.',
    '🏒 Better hands: the top hand sits in front of the hip instead of inside the jersey, and wrist shots, slap shots, passes, stops and face-offs swing around it. The goalie grips the stick behind the blocker the same way.']},
  {v:'2026.12.23.4',items:()=>[
    '▶ Watch how: 📲 Add to Home Screen now has a 30-second video that shows each tap up close, on iPhone, Android and Mac. The words are on screen too.',
    '📱 iPhone, Android and Mac buttons in that window show the steps for another device, so you can help a parent or another coach from yours.']},
  {v:'2026.12.23.3',items:()=>[
    '▶️ ⚙︎ Settings → Playback is shorter: Lines and highlight, 3D view, Sounds and Read aloud are one line each, with what is picked beside the name. Tap one to open it.',
    '🔊 In Sounds, tap Listen to each sound for the numbered list. ▶︎ Hear them all shows the name of each sound as it plays.',
    'Settings no longer scrolls sideways in Safari on iPhone, iPad and Mac.']},
  {v:'2026.12.23.2',only:'hockey',items:()=>[
    '🦓 Hockey Officiating is easier to find your way around: four color cards at the top of ☰ Plans, 🙋 Make the call, 📖 Learn, 🏒 Game day and 📈 My progress. Tap one to see what is in it.',
    '▶ Continue, above the cards, opens what you used last again. The switch to 👁 Show me the call is now with the plays.']},
  {v:'2026.12.23.1',only:'hockey',items:()=>[
    '🦓 Hockey Officiating has Official’s eyes: 29 plays in 3D from where the official stands, with players in your way and 5, 3 or 2 seconds to make the call. Then a slow replay from above shows what happened.',
    '⏱ In the offside plays the whistle blows and everyone stops the moment the puck is in, so call it before it gets to the line.']},
  {v:'2026.12.22.36',only:'hockey',items:()=>[
    '⭐ 31 more starter drills, 52 in all: 10 small-area games, 11 checking and angling drills, and 10 skating drills by age. In 📚 Library, set Show to ⭐ Starter pack.',
    '🛡 Two of them teach body checking. They are tagged Body checking, are for U14 and up, and are never added to a practice by themselves (USA Hockey does not allow body checking at 12U and below, in girls’ and women’s hockey, or in non-check adult leagues).']},
  {v:'2026.12.22.35',items:()=>[
    ...(SPORT.id==='hockey'?[
      '📚 Play pack: 62 hockey plays you can run and change. Breakouts, forechecks, neutral zone, defensive zone, power play, penalty kill and faceoffs. Open the Playbook and tap ＋ Play.',
      '🏒 Playbooks by age: 10U, 12U, 14U, high school and adult. One tap adds a set of plays that fits.',
      '📋 34 more formations to start your own play from, 46 in all. Plays you already have stay as they are.']:[]),
    '👆 In the Play pack window, the buttons for playbooks by age are no longer cut off.']},
  {v:'2026.12.22.34',only:'hockey',items:()=>[
    '🎲 Hockey Officiating has a Mixed game: every kind of call in random order with a period clock, so you never know what is coming. Your score by subject comes at the end.',
    '🗣 Tough moments: 33 situations with coaches, captains, players and parents. Pick what you would say or do, and see why.',
    '⏱ Penalty clock: coincidental, stacked and delayed penalties on a running scoreboard. Who sits, who comes out, and when?']},
  {v:'2026.12.22.33',only:'hockey',items:()=>[
    '📈 Hockey Officiating: My progress shows your score in each subject, from both quizzes and the plays you call, and starts a run of just the ones you missed.',
    '📓 Hockey Officiating: the Game log keeps each game you work, with your partners, what went well and what to work on. Both go into backups and Sync.']},
  {v:'2026.12.22.32',only:'hockey',items:()=>[
    '🔤 Hockey Officiating quizzes have lettered choices. The rulebook quiz and the signals quiz show A, B, C and D, one to a line, and the answer names the letter.',
    '📝 Test mode: answer all ten first, then see your score, the answers and the reasons. Switch it on at the top of 📖 Rulebook quiz, or tap Test me in ✋ Signals.',
    '⌨️ On a keyboard, press A to D to choose and Return to go on.']},
  {v:'2026.12.22.31',items:()=>[
    '🗂 ＋ New plan is easier to read: your own templates first, then starter practices on a color card for each age group, then outlines. Tap a title to fold it, and it stays that way.',
    ...(SPORT.id==='hockey'?['🦓 Hockey Officiating has the same window, with a color card for each USA Hockey manual and each subject in Make the call.',
    '📘 Practices by manual, a new button at the top of ☰ Plans, goes straight to the practices that follow USA Hockey’s manuals.',
    '🙋 Hockey Officiating: 14 new plays in three subjects. A player is hurt: stop play now or wait? A goal goes in: which penalty ends? And who gets the goal and the assists?',
    '📖 Three new parts in the Rulebook quiz: talking with players and coaches, judgment, and off-ice officials with goals and assists. That makes 166 questions.',
    '🙅 Offside: the whistle is now blown the moment the puck is over the blue line, in every drill and play, and the linesman points straight to the face-off spot. Make the call stops for your answer at that same moment.',
    '🧊 In Show me the call, the 3D / Flat switch over the play and the view buttons at the bottom now always agree, whichever one you tap.',
    '☑ After the game, a new checklist: the handshake line, the scoresheet, the game report and your room.',
    '🧊 3D now has one look for hockey: 🎮 Game. Simple, Lifelike and Detailed are gone, with their 🧍 button. If you had picked one of them, you now see Game.',
    '⚡ 3D runs lighter on older phones and tablets. With Quality on Auto, a drill that plays slowly gets a simpler picture by itself. You can also pick Low quality and a Plain arena in ⚙ Settings → Playback → 🧊 3D view.',
    '🧹 3D no longer uses more and more memory as you go from drill to drill.']:[])]},
  {v:'2026.12.22.30',only:'hockey',items:()=>[
    '🦓 Two ready-made practices that follow USA Hockey’s Four-Official manual: positions, and stoppages and calls. In Hockey Officiating, tap ＋ New plan and look under By USA Hockey manual. The manual is from 2011, so check them with your supervisor.',
    '⛸ Three new drills for four officials: lead and trail trade places, who runs the line change, and both referees’ arms up.',
    '✋ On a delayed penalty in a practice drill, the referee’s arm now goes up, in flat and 3D.']},
  {v:'2026.12.22.29',only:'hockey',items:()=>[
    '🦓 Two ready-made practices that follow USA Hockey’s Advanced officials manual: skating at game speed, and reading the play. In Hockey Officiating, tap ＋ New plan and look under By USA Hockey manual.',
    '⛸ Five new drills: Backward starts with V and T stops, Crossunders and control turns, Interval skating, Stay or go at the blue line, and When to leave the goal line.']},
  {v:'2026.12.22.28',items:()=>{ const own={
    basketball:'Whistle, dribbles on hardwood, chest passes and catches, the swish, rim or backboard by where the shot ends, sneaker squeaks on cuts and stops, and the buzzer to end. Write “bounce” in a step’s caption and its pass hits the floor.',
    lacrosse:'Whistle, the cradle rattle, passes and catches, ground ball scoops, a stick check when you dodge past a defender, shots, goalie saves, the post and the net.',
    baseball:'“Play ball!”, the bat, throws, the ball popping into the glove, grounders, footsteps and slides, then “Safe!” or “Out!” by who gets to the base first. Pick a metal or wood bat in ⚙︎ Settings → Playback. The umpire is your device’s voice, so the calls are not in 🎬 videos.',
    volleyball:'Whistle, serve, bump, set, spike, block, the net and the floor, with sneaker squeaks. On the beach court the ball lands on sand.'}[SPORT.id];
    return own?['🔊 Drill sounds are here: tap 🔇 Sound on the play bar (next to Step ▸) and drills play with sound. Off at first on every device; ⚙︎ Settings → Playback → 🔊 Sounds has the volume, which groups play, and every sound to hear one at a time or all together.',own,
      'In 🟣 Pro you can pick a line’s sound yourself: tap a line, then 🔊 Sound → Start and End. 🎬 Videos include the sounds.']
    :SPORT.id==='soccer'?['🔊 More drill sounds: a side-foot tap on short passes, headers, a driven shot from distance, and the crowd cheering a goal.']
    :SPORT.id==='football'?['🔊 More drill sounds: running steps, a tackle when the ball carrier ends at a defender, and a clang when a kick hits the upright.']:[]; }},
  {v:'2026.12.22.27',items:()=>[
    `👆 Double-click a player (double-tap on iPhone and iPad) to open ⋯ More right away, to pick the name from your roster or change the number. You can now type the number there too.`]},
  {v:'2026.12.22.26',items:()=>[
    '📋 Add plays while you plan: in a practice, ＋ Add a drill → From the Playbook. That practice is already chosen.',
    '☑️ Select all: tick every play in a category, or your whole Playbook, in one tap.',
    '⏱ The window says how many reps your plays make and how long each one gets, and offers more minutes when it is tight.']},
  {v:'2026.12.22.25',only:'hockey',items:()=>[
    '🦓 Three ready-made practices that follow USA Hockey’s Intermediate officials manual: skating and stoppages, lines and teamwork, and penalties and control. In Hockey Officiating, tap ＋ New plan and look under By USA Hockey manual.',
    '⛸ Three new drills: V and T starts with two ways to stop, Covering the goal line for the referee, and Fights (on the ice, on the boards, two at once).',
    '🙋 Make the call: Intermediate manual. 83 plays, shuffled and scored.']},
  {v:'2026.12.22.23',only:'hockey',items:()=>[
    '🦓 Four ready-made practices that follow USA Hockey’s Basic officials manual: skating and face-offs, positioning, offside and icing, and penalties and player safety. In Hockey Officiating, tap ＋ New plan and look under By USA Hockey manual.',
    '⛸ Three new drills: Stride and ready position, Injured player, and End of the game (the handshake line and getting both teams off the ice).',
    '🙋 Make the call: Basic manual. The 42 plays the Basic manual covers, shuffled and scored.']},
  {v:'2026.12.22.21',items:()=>[
    '🗣 Read aloud can say players by jersey number or name: ⚙︎ Settings → Playback → Players. When the notes say F1, the voice can say “number 17”, “Jake”, “F1 Jake”, “17 Jake”, or whatever your player labels show, from the roster. A player with no number or name still reads as F1.']},
  {v:'2026.12.22.20',only:'hockey',items:()=>[
    '🦓 The Referee and Linesman have new icons under People and on the flat rink: a helmet, a half shield and stripes, with orange armbands on the referee. Drills you already saved show them by themselves.']},
  {v:'2026.12.22.19',only:'hockey',items:()=>[
    '🫱 The release signal. After an end-zone face-off the linesman skates backward to just outside the blue line, then one arm goes out and diagonally down, the one closest to center ice. The partner sees it and backs into the neutral zone. It plays in 🧊 3D and on the flat rink, also in your own drills, and it is the 29th signal in ✋ Signals.',
    '✋ On an offside the linesman blows the whistle and points straight to the face-off spot, the way the USA Hockey officials manual shows it. Then the two linesmen set up the face-off: one takes the spot, the other brings the puck and hands it over.',
    '✋ Tripping and slow whistle follow the manual too: strike the side of the knee, follow through once, head up. On a slow whistle the whistle hand waits in front of the chest.',
    '⏺ Face-off line-up and ejection: a drill and eight plays about who moves too early, who sends the center out, and when it is a penalty.',
    '🦓 Two more drills for two officials: delayed offside with tag-up, and intentional offside.',
    '☑ Pre-game checklist to tick off at the rink, and 23 more quiz questions about equipment, face-offs and getting ready.',
    '🏷 Every officiating drill has a tag for the USA Hockey manual it comes from: Basic, Intermediate, Advanced or Four-official. Tap one in the 📚 Library.']},
  {v:'2026.12.22.18',items:()=>[
    '☰ The Plans panel shows one screen at a time: All plans, then your practice, then one drill, with a back button at the top. No more scrolling past every plan to reach your drills.',
    '› Tap a drill to put it on the '+TERM.surface+', or tap its › for its notes, minutes and settings. The ‹ › buttons at the top go to the next drill.',
    '📅 Calendar: on All plans, switch from List to Calendar to see your practices by month. Tap a day to see its practice.',
    '▶︎ Run practice stays at the bottom of the practice. ✎ beside its name changes the name, date and start time, and ＋ Add a drill has the library, AI and a new drawing in one place.',
    ...(document.querySelector('.pbtabs')?['Plays in the Playbook have their own screen too: tap a play’s › for its call, formation, tags and notes.']:[])]},
  {v:'2026.12.22.17',only:'hockey',items:()=>[
    '🦓 Referees and linesmen now have the whistle in the left hand and signal with the right, in 🧊 3D and in every signal clip.',
    '🔊 Before every puck drop the official blows the whistle to tell the players it is coming, then drops the puck.',
    '🏒 Faceoffs in 🧊 3D: the official lets the puck go from the hip, out and down (USA Hockey), or from a low, wide crouch with the arm straight out (NHL), then skates backward out of the circle. Pick one in ⚙︎ Settings → Playback → Faceoff official.',
    '✋ Hooking is now one pull with one hand in front of the other, and tripping is one sweep with the hand in line with the arm, in the signal clips and in 3D.']},
  {v:'2026.12.22.16',only:'hockey',items:()=>[
    '🦓 Referees and linesmen in 🧊 3D always face the play: they skate forward toward the players and backward away from them.',
    '✋ Icing in 👁 Show me the call: the back linesman calls “Icing!” with an arm up. If the front linesman waves it off, the arm comes down and play goes on.',
    '🏒 Faceoffs in 🧊 3D, USA Hockey: the official sets up the way the officials manual shows it, back straight, knees slightly bent and the puck in the left hand by the hip, then the arm goes out and down.',
    '🔗 Sharing a drill or plan with 🙋 Make the call questions? Choose if the questions go along.',
    '🏒 The puck in 🧊 3D is its real size up close.']},
  {v:'2026.12.22.15',items:()=>[
    ...(SPORT.id==='hockey'?['⛸ Backward skating is now drawn as C-cuts, like on USA Hockey\'s officiating sheets. New: Back + puck, the same line with small puck dots, for skating backward with the puck. Your saved drills show the new look by themselves.']:[]),
    '╱ Line or Free: pick Line at the start of the line bar and your next lines are perfectly straight, or Free to draw them by hand as before. The app remembers your pick.',
    '━ Line width on the line bar: four buttons beside Color, from normal to extra thick, for the next line you draw or the one you selected. On a phone they are inside Color.']},
  {v:'2026.12.22.14',only:'hockey',items:()=>[
    '🎬 <b>Officiating videos.</b> Hockey Officiating has its own short videos with a voice: getting started, icing and offside calls, Show me the call, adding your own call, working with 2, 3 and 4 officials, the signals and the rulebook quiz. Tap <b>🎬 Videos</b> in the Hockey Officiating box.']},
  {v:'2026.12.22.13',items:()=>[
    '🔎 Lots of plans? Past 10, the Plans panel gets a search box (names, dates, drills and notes) and sorts itself: what is coming up first, past practices folded by month.',
    '★ Star the plans you reuse and they stay near the top.',
    'On a Mac or PC, press / to search your plans, the arrows to move, and Return to open. A plan with no date now stays that way after a reload.']},
  {v:'2026.12.22.12',only:'hockey',items:()=>[
    '🦓 Hockey Officiating now has 191 plays to call and 47 on-ice drills, in 21 ready-made plans under ＋ New plan: icing, offside, face-off spots, delayed penalties, goal or no goal, hand pass, high stick, penalty shots, line changes, stick and body fouls and more.',
    '👁 Show me the call: the officials make the call in 3D. The whistle, the arm, the signal and the face-off spot, and on a penalty the referee goes to the penalty bench and a voice reads it out. Switch between it and 🙋 Make the call in ☰ Plans.',
    '📖 Rulebook quiz: 111 questions, ten at a time, with the reason and the rule number.',
    '🏒 Officials in 🧊 3D stand upright, and only the one dropping the puck bends. Pick a USA Hockey or NHL faceoff in ⚙︎ Settings → Playback → 3D view.']},
  {v:'2026.12.22.11',only:'hockey',items:()=>[
    '✋ Real officials give the signals. All 28 signals in Hockey Officiating are now clips of a referee or linesman, in the Signals window, the quiz and after a call.',
    '➰ Arrows show where the hands go. Turn them on or off at the top of the Signals window. Tap a signal to pause it.']},
  {v:'2026.12.22.10',only:'lacrosse',items:()=>[
    '🧍 Real players in the 🧊 3D view: men and women with human faces, skin tones, hair and hands closed on the stick, in helmets, gloves, goggles and kilts. The first time, they download about 3 MB (up to 6 MB for men and women together) and then work offline.',
    '✨ Lifelike+ is new too: the Lifelike players with folds in the cloth and sunlight. Tap 🧍 in the 3D bar, or go to ⚙︎ Settings → Playback → 🧊 3D view, to pick Real, Lifelike+, Lifelike or Simple.',
    '🥅 Goalies stand ready with both hands on an upright stick in every look. The stick goes to the shot, then comes back up.']},
  {v:'2026.12.22.9',only:'soccer',items:()=>[
    '🧍 Real players in the 🧊 3D view: human bodies, faces and hair for men and women, with folds in the shirts and shorts. They make every move the Lifelike players did.',
    '📱 Tap 🧍 in the 3D bar for Lifelike or Simple if an older phone or tablet feels slow. The Real players download once (about 3 to 6 MB) and then work offline.']},
  {v:'2026.12.22.8',only:'hockey',items:()=>[
    '🏒 Both hands on the stick in 🧊 3D: players without the puck now skate forward, skate backward and stop with two hands on the stick, instead of letting go and swinging an arm.']},
  {v:'2026.12.22.7',only:'hockey',items:()=>[
    '🦓 Real referees and linesmen in 🧊 3D (🎮 Game look): human bodies and faces, men and women, in a striped sweater, black trousers, helmet with a half shield and a finger whistle. The referee wears orange armbands. They skate, wait at the line with hands on knees, watch the puck and drop it for faceoffs.']},
  {v:'2026.12.22.6',only:'hockey',items:()=>[
    '🦓 Hockey Officiating, a separate planner for referees and linesmen. Open it from the Center Line Sports homepage or at centerlinesports.app/hockey/hockey.html?officials. It has 13 officiating drills (icing, no icing, offside, face-offs, goal line, penalties, and 2, 3 and 4 officials) and ready-made clinics. Your team plans stay as they are.',
    '🙋 Make the call: a play runs, then stops and asks you. Icing or no icing? Offside or onside? See the right call, the rule and the signal, and keep score. Add your own questions in This drill.',
    '✋ Signals: 28 USA Hockey signals, drawn and moving, with a quiz. Calls follow the 2025-29 USA Hockey rules.',
    'Officials in the 3D view no longer have a number on the back.']},
  {v:'2026.12.22.6',only:'baseball',items:()=>[
    '🧍 Lifelike baseball and softball players in the 3D view (🟣 Pro): real builds and faces, button-front jerseys with the number and name from your roster, batting helmets, gloves, bats and full catcher\'s gear. Tap 🧍 in the 3D bar for the Simple look.',
    '👕 Put your team or school name on the jerseys: ⚙︎ Settings → Teams → 🧊 3D jerseys.']},
  {v:'2026.12.22.5',items:()=>!names3()?[]:[ // planners whose 3D view shows names
    '🧊 Player names in the 3D view are easier to read: dark letters on white, and a little bigger. Pick the look in ⚙︎ Settings → Playback → 3D view → Player names: White tag (under the number) or One-line pill (beside the number).']},
  {v:'2026.12.22.4',only:'volleyball',items:()=>[
    '🧍 Lifelike players in 3D: numbered jerseys, kneepads and real builds for women, men and mixed teams, plus the libero and beach players. They pass off the forearms, set, serve, run a full approach and spike, and block above the net. Tap 🧍 in the 3D bar for the Simple look.',
    '🏐 The ball in 3D is now the size of a real volleyball (21 cm), and it flies from hand to hand without stopping between steps.']},
  {v:'2026.12.22.3',only:'lacrosse',items:()=>[
    '🧍 Lifelike players in the 🧊 3D view: men in helmets with wire masks, arm pads and gloves, women in goggles and pleated kilts, goalies with a throat guard and a big stick. Both hands stay closed on the stick as they cradle, dodge, scoop, pass and shoot. Tap 🧍 in the 3D bar for the Simple players.',
    '👕 Your team or school name, numbers and last names are painted on the jerseys. Set them in ⚙︎ Settings → Teams → 🧊 3D jerseys and 👥 Team roster.',
    '🥍 The ball is real size now and rides in the bottom of the pocket. From far away it is drawn a little bigger so you can still follow it.']},
  {v:'2026.12.22.2',only:'soccer',items:()=>[
    '🧍 Lifelike players in the 🧊 3D view: real builds, faces and hair, shirts with your team name, crest, number and last name, long socks and boots. The boot meets the ball on passes and kicks, players head it and throw it in with both hands, and the keeper dives and catches.',
    '🧤 The goalkeeper wears gloves and a shirt color neither team has; the label above them stays in the team color. Tap 🧍 in the 3D bar for the Simple players.',
    '⚥ Mixed, ♀ Women or ♂ Men players: also in ⚙︎ Settings → Playback now.']},
  {v:'2026.12.22.1',items:()=>[
    '🗣 Read aloud has a short list of voices now: Samantha, Karen, Moira and Tessa (female) and Daniel and Reed (male), on every iPhone, iPad and Mac, plus Google UK and US voices in Chrome. Samantha reads until you pick another in ⚙︎ Settings → Playback. 🎧 Hear every voice on this device lets you listen to all the voices your device has.']},
  {v:'2026.12.21.28',only:'football',items:()=>[
    '🧍 Lifelike players in 🧊 3D: helmets, pads, builds and numbers that fit each position, painted uniforms with your team’s name, linemen in a stance, throws with a step and two-handed catches. Tap 🧍 in the 3D bar for the Simple look, and set Quality in ⚙︎ Settings → Playback.',
    '🚩 Flag players and ♂ boys, ♀ girls or ⚥ mixed teams are in the Lifelike look too: shorts, a flag belt and no helmet in flag.']},
  {v:'2026.12.21.28',only:'basketball',items:()=>[
    '🧊 3D view (🟣 Pro): tap 3D in the camera buttons to see any drill or play on a 3D court with 10-foot hoops. Players dribble, pass, screen and shoot, and shots arc into the net.',
    '🧍 Lifelike players in 🧊 3D: jerseys with your team’s name and numbers, hands that grip the ball, dribbles, jump shots and layups. Tap 🧍 in the 3D bar for the Simple look, and set Quality in ⚙︎ Settings → Playback.',
    '♀ Women, men or mixed players in the Lifelike look, with ponytails, buns, braids and more: tap ♂ Men in the 3D bar, or pick it in ⚙︎ Settings → Playback → 🧊 3D view.']},
  {v:'2026.12.21.24',only:'lacrosse',items:()=>[
    '♂ Men, ♀ Women or ⚥ Mixed players in the 3D view: tap the button in the camera bar. Men and Women also switch to their own field lines, and in Mixed the even numbers are women. The 🥍 button now changes only the field lines.']},
  {v:'2026.12.21.23',only:'lacrosse',items:()=>[
    '🧊 3D view (🟣 Pro): tap 3D in the camera buttons to see any drill or play on a 3D field with real goals and nets. Players cradle, pass, catch, scoop, dodge and shoot with their sticks, and the ball flies from pocket to pocket. Watch from 📺 TV, End, 🥅 Goalie, Top or 👁 Player.',
    '🥍 Boys, Girls or Both: tap the button at the end of the camera bar to change the field lines, the gear and the stick lengths together.']},
  {v:'2026.12.21.22',only:'soccer',items:()=>[
    '🧊 3D view (🟣 Pro): tap 3D in the camera buttons to see any drill or play on a 3D field with full-size goals and nets. Passes roll, corners and crosses fly in an arc, and players kick, head, throw in and dive. Watch from 📺 TV, End, 🥅 Goalie, Top or 👁 Player.',
    '⚥ Mixed, ♀ Women or ♂ Men players in the 3D view: tap the button at the end of the camera bar.']},
  {v:'2026.12.21.21',only:'football',items:()=>[
    '🧊 3D view (🟣 Pro): tap 3D in the camera buttons to see any play on a 3D field with real-size goalposts. Players snap, throw, catch, tuck and block, and the ball flies in real arcs. Watch from 📺 TV, End, 🏈 QB, Top or 👁 Player.',
    '🚩 Flag football: pick ⚙︎ Settings → Look → Field size → 🚩 Flag football. New plays start on the flag field, ＋ Play and 📚 Play pack open on flag, and the 3D players wear flag belts. 38 flag plays for 5v5 and 7v7, playbooks by age, 13 flag drills and three flag practices.',
    'No-run zones are striped amber. When the ball starts in one, This play → Field says it has to be a pass, and turns red if the play looks like a run.',
    '♂ Boys, ♀ Girls or ⚥ Mixed players in the 3D view, in flag and tackle: tap the button at the end of the camera bar. In flag, defenders pull the flags.']},
  {v:'2026.12.21.19',only:'baseball',items:()=>[
    '🧊 3D view (🟣 Pro): tap 3D in the camera buttons to see any drill or play in a ballpark that fits your field size, with a mound, bags, fences with distances, foul poles, dugouts and a scoreboard. Pitchers wind up, batters swing, ground balls hop, fly balls hang and runners slide. Watch from 📺 TV, 1B side, 🧤 Catcher, CF, Top or 👁 Player.',
    '🥎 Softball in 3D: tap ♂ Men in the 3D camera bar for ♀ Women, who play on the softball field with a yellow ball and windmill pitching, or ⚥ Mixed, which keeps your field.']},
  {v:'2026.12.21.17',items:()=>[
    '📖 How it works: ⋯ → 💬 Help → 📖 How it works has short picture guides, one tab each: 📤 sending a practice to your team (link, team page, PDF, video; players need no app or account), 💾 where your plans live and how not to lose them, 🔄 the ways to sync, 📵 what works with no signal at practice, ✨ AI choices and who pays, and 👪 what parents can see. ⋯ → 🔗 Share → How sending works, and “How does sending work?” in the Share plan and Parent & player windows, open the sending page.']},
  {v:'2026.12.21.16',items:()=>[
    '🔄 Sync has two tabs in ⚙︎ Settings → 💾 Data & sync. 🟢 Simple needs no account: 🔢 a sync code you type on each device (coming soon), ☁️ save a sync file to iCloud Drive and open it on the other device, or 📁 export and import a file. 🛠 Advanced has GitHub sync, as before.']},
  {v:'2026.12.21.15',items:()=>[
    '📤 Send to team (⋯ → 🔗 Share, or ⋯ on This plan): send the practice to your players as a link, the one-page PDF, or one video of every drill playing (a title card, then each drill’s card and the drill moving). Add a message, then tap 📤 Send to pick Messages, Mail or a team chat. On a computer that can’t share files, ⬇︎ Save downloads it and copies the message.']},
  {v:'2026.12.21.14',only:'hockey',items:()=>[
    '🦵 New 3D goalie leg pads in the 🎮 Game look: smooth pro-style pads in your team colors that curve over the skates. Goalies also stand in a deeper, knees-bent stance, facing the shooter.']},
  {v:'2026.12.21.12',only:'hockey',items:()=>[
    '🪖 New 3D helmets in the 🎮 Game look: a vented helmet with the player’s number on both sides and the back, a clear visor and a chin strap. For youth teams, ⚙︎ Settings → Playback → Face guard puts a full cage on it.',
    '🥅 New 3D goalie mask: a pro-style shell with a long chin, a cat-eye cage, a strapped backplate and a clear throat guard, painted in your team colors with the goalie’s number.',
    '🧤 New 3D goalie gloves: the blocker faces the shooter, upright in front of the stick hand, and the catcher is a real trapper with a deep pocket, a laced web you can see through and a wide cuff. Both carry the goalie’s number.',
    '🔝 In 🧊 3D, the Top view no longer has the hanging lights and scoreboard in front of the players.']},
  {v:'2026.12.21.10',only:'hockey',items:()=>[
    '🎮 Game look in 🧊 3D: game-style players with painted uniforms (number, name bar, sleeve numbers), a V-stride with crossovers, hockey stops with ice spray and skate marks, wrist, snap and slap shots and one-timers with a flexing stick, and pass catches. Tap 🧍 to switch looks; set Quality and Face guard (visor, cage, none) in ⚙︎ Settings → Playback.',
    '🏟 3D scoreboard: the clock starts when the drill plays, and a shot that goes in shows GOAL! and counts for the shooter’s team.',
    '🧑‍🏫 The coach is on the ice in a track jacket with a clipboard and whistle. Put your school’s name on the jerseys in ⚙︎ Settings → Teams → 🧊 3D jerseys (for example VALOR; it starts as the team name).',
    '👥 In 🧊 3D, Player labels that include names now show the first name below the label, as on the flat rink.']},
  {v:'2026.12.21.9',items:()=>[
    'Safety check for shared links: drill, plan and team links from other people are checked so they can only ever hold a drill, never code. A new test opens booby-trapped links in every planner on every change.',
  ]},
  {v:'2026.12.21.6',items:()=>[
    '🎲 Vary: a line a player moves along can change a little on each run, so the drill looks less robotic. Select the line, then ⋯ More → 🎲 Vary → Subtle or Lots. The start and end stay put, so passes still connect. 🎲 New look replays it with new paths, and 📌 Keep this look saves one you like. The line you drew never changes (🔵 Coach and 🟣 Pro).']},
  {v:'2026.12.21.5',items:()=>[
    '🗣 Read aloud: tap 🗣 Read on the play bar and ▶︎ Play reads the drill’s name and notes, then each step caption as its step starts, in your device’s own voice (works offline, no key). ⏸ Pause pauses it and ⏮ stops it. Pick ♀ Female or ♂ Male, the voice and the speed in ⚙︎ Settings → Playback.',
    `🎙 Your own voice: under a drill’s Notes, tap 🎙 Record and read the drill the way you’d say it on the ${TERM.surface}. ▶︎ Play then plays your recording for that drill. It stays on this device.`]},
  {v:'2026.12.21.4',items:()=>[
    '👥 Player labels can show the jersey number with the position, like '+(SPORT.id==='hockey'?'17F, 4D or 30G':'10M, 7WR or 12-2B')+', straight from your roster. Pick ⚙︎ Settings → Teams → Player labels → Number + position (with or without the first name below). Players with no roster number keep their usual label.']},
  {v:'2026.12.21.3',only:'hockey',items:()=>[
    '🎥 Practice from video (⋯ → ✨ AI tools): pick phone clips of your drills, one clip per drill, and AI reads still frames from them and draws each drill as a new practice plan, with what it does and what to check in the notes. The video stays on your device: only a frame every 2 to 3 seconds is sent. Works with your AI key or the 🟣 Claude app.']},
  {v:'2026.12.21.2',items:()=>[
    '🟢🔵🟣 The level picker is easier to read: tap Rookie, Coach or Pro to see what each one includes, then tap Start (or Switch). It asks once per device; change it anytime in ⋯ → Level or ⚙︎ Settings.']},
  {v:'2026.12.21.1',items:()=>[
    '🎬 Video tutorials: ⋯ → Help → 🎬 Video tutorials plays short videos with a voice that show how to do things, grouped by topic. Hockey has 19, from “Create a drill and play it” to practice plans, AI, running practice, sharing, sync and backups; football has “Your Playbook”. The words are on screen too, so they work with the sound off.']},
  {v:'2026.12.20.22',items:()=>[
    '📊 Usage counts are on: the app counts, with GoatCounter, when it opens and the first time in a visit that a feature is used (like “run practice”), so we can see which features coaches use. Never your plans, names or anything you type; no cookies; Do Not Track is respected. Turn it off in ⚙︎ Settings → Data & sync, or for the whole site on the Privacy page.']},
  {v:'2026.12.20.21',items:()=>[
    'Old plans always open. Plans and backup files from any earlier version import with nothing left out, and a drawing that uses something the app no longer has shows as a plain line or a label instead of disappearing.',
    '🔊 Fixed: a sound you picked for a line by hand (🟣 Pro) is now kept after you close and reopen the app.']},
  {v:'2026.12.20.20',items:()=>[
    '⌂ Home button. If your Center Line Home Screen icon shows the main page (you tapped Full website in the app folder), opening an app from there now shows a ⌂ Home button at the top left that takes you back to the main page. From the folder it still says Apps.']},
  {v:'2026.12.20.19',items:()=>[
    '⌂ Apps button. If you put centerlinesports.app itself on your Home Screen, it opens as a folder of every Center Line app. Open an app from there and a ⌂ Apps button at the top left takes you back to the folder (a Home Screen app has no Safari back button). It shows only when you came from the folder.']},
  {v:'2026.12.20.18',items:()=>[
    '💬 Drills from the Claude app, easier to find: ⋯ → Help (and ✨ AI tools) → Drills from the Claude app. It shows how to add the free Centerline skill to Claude and has a ⬇︎ Download button. Then ask Claude for a drill or a whole practice and tap the ▶ link it gives you. The drill opens here, ready to play. No key and no copy and paste.']},
  {v:'2026.12.20.17',items:()=>[
    '📲 Add to Home Screen. On iPhone, iPad and Android a blue bar under the top bar offers to put the app on your Home Screen (or ⋯ → 💬 Help → 📲 Add to Home Screen any time). On Android it installs in one tap. On iPhone and iPad, where Apple only allows it from Safari\'s own menu, it shows the exact taps for your iOS version, with an arrow pointing at the button: ⋯ → Share → Add to Home Screen on iOS 26, or Share → Add to Home Screen on earlier versions and on iPad. ▶ Watch how plays a short video of the taps, and the iPhone, Android and Mac buttons show the steps for another device.',
    'It hides itself once the app runs from the Home Screen, and Not now hides the bar for 30 days.']},
  {v:'2026.12.20.15',items:()=>[
    `📱 Turn your phone sideways and the ${TERM.surface} comes first. The toolbar moves to a rail down the left side, the top and play bars get slimmer, and the options bar shows over the ${TERM.surface} only while something is selected. Before, a phone in landscape left only a thin strip to draw on.`,
    `Tap ⤢ (bottom left) to hide the bars for the biggest ${TERM.surface}. PNG, PDF, Video and Erase drawing are in ⋯ → Download & print while the phone is sideways.`]},
  {v:'2026.12.20.14',items:()=>[
    '💬 Ask a question can now answer with ✨ AI, at every level. Switch on ✨ AI answers under the chat and ask in your own words, like “how do I make the players run at the same time?”. The AI knows the whole How to use guide and what you are looking at (your level, the screen, iPhone or Mac), answers in a few plain sentences with the exact buttons, and links the parts of the guide it used.',
    'It uses the AI you set up for the ✨ tools: your own key (Claude, ChatGPT or Gemini), or your Claude app by copy and paste, which now works at 🟢 Rookie and 🔵 Coach too for questions. With a Claude key the guide is cached: the first question costs about 12¢ on Opus (6¢ on Sonnet, under 1¢ on Haiku), the next ones within 5 minutes under 1¢. With the switch off, answers come from the guide on your device, as before.']},
  {v:'2026.12.20.13',items:()=>[
    '🟣 Pro: AI with your Claude app, no key. Have the Claude app or claude.ai? Pick ⚙︎ Settings → ✨ AI key → Claude app. Each ✨ tool then copies its request: paste it into Claude, copy Claude’s answer, come back and tap 📋 Paste answer, and the drill or plan is drawn. Free with your Claude subscription.',
    'A practice plan is one request (Claude draws every drill in the same answer), and a season is one request plus one for every 6 drills you draw. For 📷 photo to drill, attach the same photo in Claude.']},
  {v:'2026.12.20.12',items:()=>[
    'A shorter player menu too. Select a player and the bar shows Position ▾, Team ▾, # − +, 🎨 Color ▾ and ⋯ More (the roster Name, Copy, Duplicate, Delete)'+(SPORT.id==='football'?'. ↗ Route and 🧱 Blocking stay in the bar on a Mac or iPad and move into ⋯ More on an iPhone':'')+'. Goals, cones, text and numbers get the same short bar, and it fits on an iPhone with Display Zoom.',
    'Fix: tapping Team A or Team B on a selected player opened the 👥 Team window. It now switches the player\'s team.']},
  {v:'2026.12.20.11',items:()=>[
    'A shorter line menu that fits every screen, even an iPhone with Display Zoom. Select a line and the bar shows one button each for the line type ▾, color ▾, Step, End ▾ and ⋯ More. Tap one to pick from a small menu. ⋯ More holds Moves (who follows the line), Start delay, Speed'+(SPORT.id==='hockey'?', lane Shade':'')+', Copy, Duplicate and Delete'+(['hockey','soccer','football'].includes(SPORT.id)?', and in 🟣 Pro the line\'s 🔊 Sound':'')+'.']},
  {v:'2026.12.20.10',only:'hockey',items:()=>[
    '🏒 New Faceoff tool (People, Pro): draw a line from the referee or linesman holding the puck to the dot, and the puck drops onto the dot when the drill plays.',
    'In 🧊 3D the official leans in and lets go, the puck bounces once, both centers crouch with their sticks down and swipe for it, and the camera drops to a low close-up of the dot, then eases back out.',
    'New Playbook play F3 "Center ice: win back to D" shows it. It is added to playbooks you already have.']},
  {v:'2026.12.20.9',items:()=>[
    'Rows that scroll sideways now show it: on a Mac (or an iPad with a trackpad), the toolbar, the snapshot and play bars and the Playbook tag chips get a thin gray scroll line when they have more than fits. Drag it, swipe with two fingers, or hold Shift and turn the mouse wheel. iPhone and iPad touch work as before.']},
  {v:'2026.12.20.8',items:()=>SPORT.id==='hockey'||SPORT.id==='soccer'||SPORT.id==='football'?[
    '🔊 Drill sounds: tap 🔇 Sound on the play bar (next to Step ▸) and drills play with sound. Off at first on every device; ⚙︎ Settings → Playback → 🔊 Sounds has the volume, which groups of sounds play, and a list of every sound to hear one at a time or all together.',
    SPORT.id==='hockey'?'Hockey: a whistle to start (short ref tweet or coach’s pea whistle) and a long blast to end; tape-to-tape, hard and saucer passes, board passes; strides, crossovers on turns, stops and glides; wrist, snap or slap shot by distance, one-timers; goalie stick, pad, glove and blocker saves, posts, the goal horn, and rebounds that bang off the boards.'
      :SPORT.id==='soccer'?'Soccer: the whistle, passes and traps, dribble touches, shots, the keeper’s glove save, the post and the net.'
      :'Football: “Set… hut!” in your device’s voice, the throw and the catch, pads popping on blocks, kicks, and the whistle when the play ends.',
    'Each line picks its own sound from the drill, and in 🟣 Pro you can pick it yourself: tap a line, then 🔊 Sound → Start and End (Auto, None or any sound). It stays with the drill and its share link.',
    '🎬 Videos include the sounds.']:[]},
  {v:'2026.12.20.7',items:()=>[
    '🤖 Works on Android: tested in Chrome on Android phones and tablets, alongside iPhone, iPad and Mac. Put it on the Home screen from Chrome’s ⋮ menu: Add to Home screen (newer Chrome says Install app), then Install.',
    '◀ The Back button (Android’s back button or swipe) now closes the open window, menu or plans list instead of leaving the app.',
    '🖼 A sharper app icon on Android Home Screens.']},
  {v:'2026.12.20.6',only:'soccer',items:()=>[
    '📒 New Playbook tab, beside your practice plans: formations for 11 v 11 (4-4-2, 4-3-3, 4-2-3-1, 3-5-2, 3-4-3), 9 v 9 (3-2-3, 3-3-2, 4-3-1) and 7 v 7 (2-3-1, 3-2-1, 2-1-2-1), plus pressing shapes, corners, free kicks, throw-ins, penalties, goal kicks, the 7 v 7 build-out line and kickoffs.',
    '25 ready-made plays in 📚 Play pack: overlaps, third-man runs, switches, through balls, cutbacks, the counter-attack, high press, mid and low block, counter-press, near, far and short corners, defending corners, free kicks, throw-ins, penalties and building out. Playbooks by age: 7 v 7, 9 v 9, 11 v 11 and high school.',
    'Tap ⇄ Flip to run a play down the other wing, add plays to a practice as a team period, and print wristbands, play pictures or a call sheet.',
    '⭐ 32 starter drills in the drill library (dribbling, passing, rondos, possession, finishing, crossing, 1 v 1 defending, 2 v 1, 3 v 2, pressing, transition, small-sided games, goalkeepers, corners and free kicks), every one drawn and animated.',
    '＋ New plan → ⭐ Starter practices by age: U8, U10, U12, U14, high school and a goalkeeper session, every drill drawn.']},
  {v:'2026.12.20.5',only:'hockey',items:()=>[
    '🌍 International rink: ⚙︎ Settings → Look → Rink size picks NHL (200 × 85 ft) or International (IIHF, 60 × 30 m), the wider ice used in Europe and international play, with its own goal lines, blue lines, faceoff dots, corners and crease.',
    'Your drills stretch to fit the rink you pick: players stay on their faceoff dots and shots still end at the net, and switching back gives the same drill. 3D, prints, video and ✨ AI use the rink you pick.',
    'Fix: the four neutral-zone faceoff dots on the NHL rink now sit inside the neutral zone, 5 ft from the blue lines, where they belong.']},
  {v:'2026.12.20.5',only:'football',items:()=>[

    'Field sizes. Settings → Look → Field size: High school, College or NFL hash marks on full fields (college and NFL hashes sit closer to the middle), or 8-man / youth (80 × 40 yards) or Flag (70 × 30 yards with the no-run zones marked).',
    'Every play keeps its own size: This drill → Field switches it between Full, 8-man and Flag, and the players and lines move to fit (the ball stays the same distance from the goal line). Undo puts them back.',
    'Flag formations and the flag plays in 📚 Play pack (the Flag and 7v7 playbooks) are now drawn on a real flag field. New blank plays start on the size you pick in Settings; plays you already drew stay full size.']},
  {v:'2026.12.20.4',only:'hockey',items:()=>[
    '🧍 Realistic 3D players: Lifelike players with a real rigged body, numbered jerseys, breezers, socks, gloves, helmets with visors, skates and taped sticks. Tap 🧍 in the 3D view for Lifelike, Detailed or Simple.',
    '🏒 More life in 3D: players hold the stick with both hands, stickhandle when they have the puck, wind up and follow through on shots, sweep passes, swing the free arm when skating hard, and the goalie turns to face the puck.',
    '🏟 A real arena: soft shadows, ice that reflects the players and lights, light banks and a scoreboard overhead, ads on the boards, glass posts and a crowd. Settings → Playback → 3D view turns the arena effects off for older phones.',
  ]},
  {v:'2026.12.20.3',items:()=>[
    '📝 Practice review: when you tap Finish 🏁 in Run practice, the app asks how it went. Tap 😀 Great, 🙂 OK or 😕 Rough, 👍 or 👎 and Too easy / Too hard on each drill, and add a note and what to work on next time. Review any plan later from its ⋯ menu.',
    '📄 Next practice from this one: a copy that keeps the 👍 drills, swaps each 👎 drill for one from your library, and adds a note on the drills to make easier or harder. No AI needed.',
    '✨ Plan a practice now uses your reviews (switch it off with the 📝 box): it repeats what worked, skips what didn’t, and works on your “next time” notes.',
    '📚 Drill library shows the 👍 and 👎 each drill got in your reviews, and can sort by 👍 Best rated.']},
  {v:'2026.12.20.2',items:()=>[
    '📅 Plan a season with AI (⋯ → ✨ AI tools → 📅 Plan a season, or ＋ New plan): pick the age group, 6 to 20 practices, how long each one is, your practice days and the skills to cover. AI spreads the skills across the whole season, building each one up from the basics to game speed, and no drill is used twice.',
    'Each practice is a normal plan with its date filled in, grouped under the season in the Plans panel. The 📅 bar above the '+TERM.surface+' steps ‹ › through the practices; ☰ Season shows them all.',
    'Practice 1 is drawn right away. Tap ✨ Draw on a later practice when you get to it, so you only pay your AI company for the practices you use. Drills from your library and the ⭐ starter pack are used as they are, at no cost.',
    '✨ Re-plan the rest: after a few practices, plan the ones still ahead again. AI sees what you have run (and your practice reviews), so the rest of the season adjusts and drills you marked 👎 stay out.']},
  {v:'2026.12.19.23',only:'baseball',items:()=>[
    '⚾ Welcome to Baseball Plans: draw, animate and run baseball practices on a real diamond, with Full field, Infield and Plate views.',
    'Settings → Look → Field size: Little League (60 ft), 13U 50/70, high school (90 ft) or softball. The infield is drawn the same size on every field, so every drill fits; the mound, infield grass and fences change.',
    'Baseball positions (P, C, 1B, 2B, 3B, SS, LF, CF, RF, plus IF, OF, B for the batter and R for runners) and baseball lines: Run, Run with ball, Slide, Shuffle, Throw, Pitch, Ground ball (hops) and Fly ball (to an open circle).',
    'Gear: balls and a bucket, cones, markers, batting tees, loose bases, an L-screen, hitting nets, a pitchback, ladders and hurdles. Six field looks.',
    '⭐ 27 starter drills (throwing, ground balls, double plays, pitchers\' fielding, catchers, outfield, hitting stations, bunting, base running, games) and five drawn starter practices: U8, U10, U12, 13U–14U and high school.',
    'Playbook tab: setups with runners on, bunt defenses, first and third, cutoffs and relays, with 22 ready-made plays (double plays, pickoffs, rundowns, steals, hit and run, squeeze, tag ups) and playbooks by age in 📚 Play pack.',
    '👥 Team → Lines: starting defense, pitching staff and catchers. Use lines puts their names on the players in a drill.']},
  {v:'2026.12.19.22',items:()=>[
    '🎓 Take the tour: make your first drill in 60 seconds. Place two players, drag one, draw a pass and press Play, with each step lit up for you. Offered once on a new device, and any time from ⋯ → Help → 🎓 Take the tour. It uses a new drill, so nothing of yours changes.',
    '🏟 Bench mode for the bench or sideline: a huge clock and big buttons you can hit with gloves on, the '+TERM.surface+' beside them when the phone is sideways, and a ☀︎ Sun look (black on white) for bright light. Open it with 🏟 Bench in Run practice or ⋯ → 🏟 Bench mode (🔵 Coach and 🟣 Pro).',
    '💾 Weekly backups: the reminder now comes every week when plans changed (choose every 2 weeks, monthly or never in ⚙︎ Settings → Data & sync), and on a Mac or PC the backup file saves to Downloads by itself when it is due.']},
  {v:'2026.12.20.1',only:'volleyball',items:()=>[
    '🏐 Welcome to Volleyball Plans: draw, animate and run volleyball practices on a full 18 × 9 meter court with the net, attack lines and service zones, and Full, Half and Net views.',
    'Settings → Look → Court lines: Indoor (18 × 9 m with 3 m attack lines) or Beach (16 × 8 m, no attack line), and eight court looks: Sport court, Hardwood, Team color, Sand, Whiteboard, Clipboard, Chalkboard and Blueprint.',
    'Volleyball positions (S, OH, MB, OPP, L, DS) and volleyball lines: Move, Shuffle, Approach (ends in a ring at the take-off), Block (ends in a T), Serve, Pass, Set and Attack.',
    '🏐 Playbook tab: serve receive for all six 5-1 rotations with overlap-legal spots, 4-2 and W receive, high ball, quick, slide and back-row pipe, free ball, coverage, serving targets and perimeter or rotational defense. 21 ready-made plays and Youth, 14U and high school books in 📚 Play pack.',
    '⭐ 24 starter drills (pepper, butterfly, serving zones, approach footwork, hitting lines, blocking, digging, wash drills, Queen of the court and more) and five drawn starter practices: 10U, 12U, 14U, high school and beach.',
    '👥 Team → Lines: two starting lineups (S, OH, MB, OPP, OH, MB and L) and back-row subs. Use lines puts their names on the players in a drill.']},
  {v:'2026.12.19.21',only:'lacrosse',items:()=>[
    '🥍 Welcome to Lacrosse Plans: draw, animate and run lacrosse practices on a 110 × 60 yard field, with goals 15 yards in so you can play behind the cage.',
    'Settings → Look → Markings: boys\' lines (restraining and wing lines, the center X), girls\' lines (center circle, 8-meter arc and 12-meter fan) or both.',
    'Lacrosse positions (A, M, D, G, FOGO, LSM, SSDM) and lacrosse lines: Run, Cradle, Dodge (moves the ball with the player), Ground ball, Backpedal, Pick (ends in a T), Pass and Shot.',
    '⭐ 27 starter drills (ground balls, passing, dodging, shooting, fast breaks, slides, clears, rides, faceoffs and the draw) and six drawn starter practices: U8, U10, U12, U14, high school and girls.',
    'Playbook tab: 2-3-1, 1-4-1, 2-2-2, 3-3 and 1-3-2 sets, fast breaks, man-up and man-down, clears, rides, faceoffs and the draw, with 21 ready-made plays and playbooks by age in 📚 Play pack.',
    '👥 Team → Lines: three midfield lines, attack, close defense, two faceoff units (FOGO and LSM) and goalies. Use lines puts their names on the players in a drill.']},
  {v:'2026.12.19.20',only:'basketball',items:()=>[
    'New: the Basketball practice planner and Playbook. A 94 × 50 ft court with Full, Half and Close views, and High school, College or NBA lines (⚙︎ Settings → Look → Court lines).',
    'Basketball positions (PG, SG, SF, PF, C, plus G and F) and basketball lines: Cut, Dribble (zigzag), Slide, Screen (ends in a T), Pass, Handoff and Shot.',
    'Gear: cones, spot markers, chairs, a rebounder, contact pads, ladders, hurdles, a ball rack and side hoops. Six court looks: Hardwood, Arena, Whiteboard, Clipboard, Chalkboard and Blueprint.',
    '🏀 Playbook tab: sets (5-Out, 4-Out 1-In, Horns, 1-4 High, 3-Out 2-In, 1-3-1, Box), inbounds (BLOB box and stack, SLOB), a press break and defenses (man-to-man, 2-3 and 1-3-1 zones, 2-2-1 and 1-2-1-1 presses). Flip a play, add it to a practice, print wristbands and call sheets.',
    '📚 Play pack: 17 ready-made plays with coaching notes, plus Youth, U12 and High school playbooks in one tap. ⭐ 21 starter drills and five starter practices by age (U8 to high school).']},
  {v:'2026.12.19.19',only:'football',items:()=>[
    '📚 Play pack: 68 ready-made plays, drawn and animated with coaching notes. Runs, passes, screens, RPOs, coverages and blitzes, special teams, and flag 5v5 and 7v7. ＋ Play → 📚 Play pack, then ＋ Add.',
    'Playbooks by age: add a whole Flag, 8U, 10U, 12U, 14U, High school or 7v7 set in one tap. Plays you already have are skipped.',
    '60 formations in ＋ Play: 31 offense (Shotgun, Pistol, I, Singleback, Empty, Wing-T, Flexbone, Double Wing, Wishbone…), 13 defensive fronts (4-3, 3-4, 4-2-5, 3-3-5, 5-3, 6-2…), 5 special teams and a new Flag tab.',
    '↗ Route: tap a receiver for the route tree (0 Hitch to 9 Go, plus drag, stick, seam, fade, wheel, swing, bubble…). 🧱 Blocking: tap a lineman and a call (pass pro, zone, power, counter, trap, buck sweep, screen) is drawn for the whole line (🔵 Coach and 🟣 Pro levels; the play pack and starter drills show at every level).',
    '⭐ Starter drill pack: 34 position drills (QB, WR, RB, OL, DL, LB, DB, tackling, special teams, flag) in 📚 Library → Show → ⭐ Starter pack, and six drawn starter practices by age in ＋ New plan.']},
  {v:'2026.12.19.18',items:()=>[
    'Pick how much of the app you see: 🟢 Rookie (draw, play, print, run practice: the short menus), 🔵 Coach (adds ✨ AI, stations, roster, sync and more) or 🟣 Pro (everything'+(SPORT.id==='hockey'?', including 🧊 3D, 🎬 video and every line type':', including 🎬 video and every '+TERM.surface+' look')+'). The app asks once; change it anytime at the top of ⚙︎ Settings or ⋯ → Level.',
    'It only shortens the menus. Everything stays free, and hidden features keep your work. ⋯ → 👁 Show everything brings it all back for a moment, and ⋯ → Back to your level hides it again.']},
  {v:'2026.12.19.17',only:'football',items:()=>[
    'Four new field looks in Settings → Look: Scout card (black and white, prints clean on play cards and wristbands), Chalkboard (dark board with chalk lines), Coach depth grid (a line of scrimmage at the ball and + / − yards on every 5-yard line, so route depths read at a glance) and Blueprint (dark navy with bright lines). They work for Print style too.']},
  {v:'2026.12.19.16',only:'hockey',items:()=>[
    '🏒 Playbook: a new tab next to Plans for your set plays: power play, penalty kill, breakouts, faceoff plays, forechecks and 6 on 5. Plays are grouped by formation, with a call (PP1, PK1, B1…), tags, search and a small picture of each play.',
    'It starts with 11 plays to change or copy: 1-3-1 bumper, umbrella and overload power plays, box and diamond penalty kills, standard and reverse breakouts, offensive and defensive zone faceoff wins, a 1-2-2 forecheck and a 6 on 5 with the goalie pulled.',
    '＋ Play starts from a formation (5 on 5, Power play or Penalty kill) or one you saved. ⇄ Flip makes a mirror copy. ＋ Add to practice puts plays in a plan as a period that follows the play when you change it.',
    '🖨 Print wristband cards or a call sheet for the bench, grouped by Power play, Penalty kill, Breakout, Faceoff…']},
  {v:'2026.12.19.15',only:'hockey',items:()=>[
    '🌐 Drill exchange: 📚 Library now has a 🌐 Exchange tab with drills other coaches shared. Search, filter by age group and skill, and copy any of them into your plan or library, free.',
    '🌐 Share your own drill with every coach: ☰ → This drill → 🌐 Share to exchange. Add your name and team if you like; your plans, roster and player names are never shared.',
    '⚑ Report a drill that doesn\'t belong, and drill links from others are now checked more carefully before they are drawn.']},
  {v:'2026.12.19.14',items:()=>[
    '👥 Team (⋯ menu): your roster as a list, with jersey numbers, names and positions. Add players one at a time or paste a whole list. A Here column counts the practices each player came to.',
    ...(LINE_SETS.length?['Lines: set up 4 forward lines, 3 D pairs and 2 goalies, or tap ✨ Fill empty spots to fill them from the roster by position (players away today are skipped).',
      '🏒 Use lines (This drill in the Plans panel): pick a line, a D pair and a goalie, and the drill’s players get their real names by position. Change your lines later and the drill follows. Run practice notes list who is on each line.']:[]),
    'Video link on any drill (YouTube or any https link). It opens from the Plans panel and Run practice, and goes along in drill, plan and parent links.',
    '👪 Parent & player link (⋯ → Share): a read-only page for families with the practices you tick, each drill’s picture, notes and video link, and ▶︎ Watch it move to play a drill on the '+TERM.surface+'. Send a snapshot link, or with Sync on, one team page link for the whole season that updates itself. Player names stay off unless you turn on first names and numbers.']},
  {v:'2026.12.19.13',items:()=>[
    `📄 Practice as PDF (⋯ → Download & print): the whole practice on one page, every drill with its ${TERM.surface} diagram, times, notes, stations and groups. It's a real PDF file, so on iPhone and iPad it goes straight to the Share sheet.`,
    'Stations: give each station a coach and a focus, and see the rotation chart (which group is where, with clock times).',
    `Stations on a Half view now split just that part of the ${TERM.surface}.`,
    'Run practice: gold group tags show who is at each station, a warning beep 10 seconds before a rotation, and a big Rotate card showing where each group goes.',
    'Printed plans show each station\'s coach and focus and the rotation chart.']},
  {v:'2026.12.19.12',items:()=>[
    'Share a whole practice by link: ⋯ → 🔗 Share → Share plan link (or ⋯ on This plan). Whoever opens it sees every drill in any browser, then ▶︎ Open and play, and can keep it. No account, nothing uploaded; roster names stay on your device.',
    'Open a shared link… (⋯ → 🔗 Share) takes plan links as well as drill links.',
    '✨ Plan a practice has age-group presets: tap U8, U10, U12, U14, '+(SPORT.id==='football'?'HS':'U16/HS')+' or Adult and a length, and the plan follows that age\'s rules. The text box is optional once an age is picked.',
    ...(SPORT.id==='hockey'?['⭐ Starter drill pack: 21 new drills, drawn and animated with coaching notes, tagged by skill and age. 📚 Library → Show → ⭐ Starter pack.',
      '⭐ Starter practices by age in ＋ New plan: U8, U10, U12, U14, U16/HS and Adult, every drill drawn. No AI key needed.']:[])]},
  {v:'2026.12.19.11',only:'football',items:()=>[
    '🏈 Playbook: your plays get their own tab, first in the Plans panel. Plays are grouped by formation, with a call (the wristband number), tags (Run, Pass, 3rd down, Red zone…), search, and a small picture of each play.',
    '＋ Play starts from a formation (Shotgun Trips, 2x2, I-Form, Singleback, Pistol, Empty, a 4-3 defense, Punt) or one you saved with 💾 Save formation. ✨ AI can draw a play from words or a whiteboard photo.',
    '⇄ Flip makes Trips Right into Trips Left as a new play. ＋ Add to practice puts plays into a practice as a team period (vs air, vs scout team or live, with reps) that follows the play when you change it.',
    '🖨 Print wristband cards (with or without pictures), a call sheet grouped by tag, or play sheets.',
    'The app is now Football Playbook. Practice plans are on the Practice tab, and Settings → Look can hide that tab if you only draw plays.']},
  {v:'2026.12.19.10',only:'football',items:()=>[
    'The first Football Practice Planner: a full 120-yard field with end zones, yard lines, numbers, hash marks and goalposts.',
    'Football positions (QB, RB, FB, WR, TE, OL, C, DL, LB, CB, S, K, P), Offense and Defense teams, and football lines: Route, Backpedal, Ball carrier, Motion, Block (ends in a T), Pass and Kick.',
    'Football gear: tackling dummy, agility bag, blocking sled, ladder and hurdle, plus a goalpost for kicking drills.',
    'Everything the hockey and soccer planners do: plans, library, animation, video, run practice, roster, sync, sharing, ✨ AI drills and 💬 help.']},
  {v:'2026.12.19.9',only:'hockey',items:()=>[
    '🧊 3D: the players now skate instead of walking: a low crouch with bent knees, a push out to the side and back with a glide between pushes, the stick low in front, a lean and crossovers on turns, and C-cuts when skating backward.',
    '🧊 3D: tap 👁 Player, then tap any player, to see the drill through their eyes: the camera rides at their helmet and looks where they skate. Drag to look around; double-tap to look ahead again. TV, End, Goalie or Top takes you back out.',
    '🧊 3D: ✨ picks how the player with the puck stands out on the 3D ice: Glow, Ring (a spinning ring and a pass lane to the teammate the puck is going to), Pressure (the nearest defender’s pressure, yellow to red, and the receiver green when open), Spotlight (the arena dims and lights follow the play) or Off. It is the same setting as the flat view.',
    '🧊 3D: 🎬 Video now records the 3D view when it is open, from the camera you picked (even a player’s eyes), with the drill name, step and captions, as an MP4 on iPhone, iPad and Mac Safari.']},
  {v:'2026.12.19.8',items:()=>[
    'Game-style highlights for the player with the '+TERM.ball+' while a drill plays. Pick one in ⚙︎ Settings → Playback → Highlight: Glow (as before), Ring and pass target, Pressure (how close the nearest opponent is), or Spotlight (everyone else fades back). Videos use the same look.']},
  {v:'2026.12.19.7',items:()=>[
    'A tidier top bar: ⚙︎ Settings has its own button (Mac and iPad), and the ⋯ menu is short: Run practice and Drill library, then AI tools, Download & print, Share a drill, Backup & import and Help, each opening with ›. On iPhone the whole menu now fits and scrolls on small screens.',
    `Settings has six tabs: Teams, Look (${TERM.surface} style and ${TERM.center} together), Playback (new: what shows while a drill plays), Data & sync, AI key and Lock. On iPhone they sit in two rows.`,
    `Hide the Plans panel on a Mac or a sideways iPad for a bigger ${TERM.surface}: the sidebar button at the top of the panel, or ⌘\\. Or set Settings → Look → Plans panel to Auto-hide, and it slides out from the left edge.`,
    'The Plans panel is tidier: fold up Practice plans, This plan or This drill with ▾. Plan actions (Duplicate, Save as template, Versions, Delete) are in a ⋯ on This plan. Drag ⋮⋮ to put drills in order. Minutes has − and ＋.',
    '🧹 Clear drill moved to ☰ → This drill, next to Delete drill. The Start time box no longer gets cut off.']},
  {v:'2026.12.19.6',items:()=>[
    'A tidier toolbar: the tools now sit in groups (People, Gear, '+(SPORT.id==='hockey'?'Skating':'Running')+', Pass & shoot, Labels). Tap a group to pick a tool from its menu. The group button keeps the last tool you used, so one tap gets it back, and tapping the '+TERM.surface+' closes the menu and places it.',
    'The old Gear tool is now called Training and is in the Gear group.'+(SPORT.id==='hockey'?' The Resurfacer is no longer in the toolbar; drills that already have one still show it.':'')]},
  {v:'2026.12.19.5',only:'hockey',items:()=>[
    'Adjust a lane: select it, drag either end to move it, and drag the orange dot at the wide end to make it wider or narrower. In the options bar, pick Fade or Solid, and Light, Medium or Strong shading.']},
  {v:'2026.12.19.4',only:'hockey',items:()=>[
    'New line types: One-timer (pass ★ shot), Rebound (shot that bounces off the goalie) and Lane, a shaded shooting or passing lane to show where the puck can go and what a defender should block.',
    'Referee (striped, orange armband) and Linesman (striped, L) in the toolbar. They can skate along lines and show in 🧊 3D.']},
  {v:'2026.12.19.3',items:()=>[
    'The Update ready popup now shows only when there really is a newer version. Right after a release it could keep coming back, because the web server briefly handed out the old and new copies in turn.']},
  {v:'2026.12.19.2',items:()=>[
    'Safer loading: if the browser is slow to open your saved plans, the app now waits and tries again. If they still don\'t open, it says so and offers Reload, instead of showing the sample plan, and it saves and syncs nothing until they load, so your plans and drill library are never written over.']},
  {v:'2026.12.19.1',only:'hockey',items:()=>[
    `🧊 3D view: tap 3D in the camera buttons to watch the drill on a 3D ${TERM.surface} with player figures. Drag to turn, pinch to zoom, and try the TV, End, Goalie and Top cameras.`]},
  {v:'2026.12.19',items:()=>[
    `✨ Change this drill: say how to change any drill (“add a defender”, “make it 3-on-2”) and AI changes it on the ${TERM.surface}. Keep it, or put the old drill back. ☰ → This drill → ✨ Change with AI, or the ⋯ menu.`,
    '✨ One tap in the Change window: − Easier, ＋ Harder, or Fit to age (U8 to adults).',
    '✨ Plan a practice: describe it (“60 minutes, U12, breakouts”) and AI plans the drills, minutes and coaching points and draws every drill as a new plan. ⋯ → Plan a practice, or ＋ New plan.',
    `✨ 📷 Photo: in Describe a drill, take or pick a photo of a whiteboard or paper sketch and AI turns it into an animated drill.`]},
  {v:'2026.12.18.2',items:()=>[
    `✨ Describe a drill: type or say a drill in plain words and AI draws the players, lines, passes and steps on the ${TERM.surface}. Keep it, change it, or try again. Optional: it uses your own Claude, ChatGPT or Gemini key (⋯ → Settings → ✨ AI, with 🔑 Get a key and 📋 Paste key).`]},
  {v:'2026.12.18',items:()=>[
    '💬 Ask a question: a help chat that answers from the How to use guide. Tap ? in the top bar (Mac, iPad) or ⋯ → Ask a question, or press ? on a Mac keyboard. It works offline and sends nothing anywhere.']},
  {v:'2026.12.17',items:()=>[
    'The version now shows at the right end of the bottom bar when there is room (Mac, iPad held sideways), and in Settings → Data. Tap it to see what changed.',
    'Sync plans, the drill library and templates between your iPhone, iPad and Mac: ⋯ → Settings → 🔄 Sync.',
    'When a new version is ready, a popup offers Update now or Not now. Your plans are never touched.']},
  {v:'2026.12.16',items:()=>[
    `Type straight onto the ${TERM.surface}: double-tap a text box.`,
    `〰 Lines hides the lines while a drill plays, and the player who has the ${TERM.ball} glows.`,
    'Pause works on iPhone and iPad while a drill plays.',
    'A bigger Short side view, ↺ Reset the sample plan (Settings → Data), and the full guide opens in a new tab.']}];
// The small gray version in the bottom bar (hidden on narrow phones; Settings → Data shows it too).
export const verTagH=()=>`<button class="ab ver" data-act="whatsNew" title="Version ${APP_VERSION}: what's new" aria-label="Version ${APP_VERSION}, what's new">v${APP_VERSION}</button>`;
export const verCmp=(a,b)=>{ const x=a.split('.').map(Number), y=b.split('.').map(Number); for(let i=0;i<Math.max(x.length,y.length);i++){ const d=(x[i]||0)-(y[i]||0); if(d) return d; } return 0; };
export function openWhatsNew(){
  openModal(`<h3>What's new</h3><p class="note" style="margin-top:0">You have version <b>${APP_VERSION}</b>.</p>`+
    // An entry newer than this app's version is another sport's release (CHANGES is shared), and one
    // older than SPORT.since came before this sport existed.
    CHANGES.filter(c=>verCmp(c.v,APP_VERSION)<=0&&(!SPORT.since||verCmp(c.v,SPORT.since)>=0)&&(!c.only||c.only===SPORT.id)&&c.items().length).map(c=>`<h4>${c.v}</h4><ul>${c.items().map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`).join('')+
    `<div class="row"><a class="btn" href="${GUIDE}" target="_blank" rel="noopener" style="text-decoration:none">📖 Full guide</a><button class="btn pri" data-act="closeModal">Done</button></div>`);
}
