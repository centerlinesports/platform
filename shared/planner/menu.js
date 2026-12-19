// Backup reminder, notices, menus, modals, lock.
import { G } from './g.js';
import { computeFrame } from './anim.js';
import { DBNAME, STORE } from './constants.js';
import { saveSettings } from './data.js';
import { exportPlans } from './files.js';
import { SURFACE_STYLES } from 'sport/markup.js';
import { parseRoster, rosterText, syncRosterNames } from './people.js';
import { applyView, refresh, renderAll, renderRink } from './render.js';
import { APP_VERSION, SPORT, TERM } from 'sport/sport.js';
import { canEdit, menu, modal, teamColor } from './state.js';
import { saveNow, store } from './storage.js';
import { renderSyncBox, syncOn } from './sync.js';
import { renderAiBox } from './ai.js';
import { HELP_TOP, centerTilesH, logoSVG, renderCenterBox, rinkTilesH } from 'sport/ui.js';
import { $, esc, toast, today } from './util.js';

/* ================= backup reminder & notices ================= */
export const DAY=864e5;
export function backupDue(){ if(!G.db) return false; const now=Date.now(), last=G.db.lastBackup||0; if(now<(G.db.snooze||0)) return false;
  const edited=G.db.plans.some(p=>(p.updated||0)>Math.max(last,(G.db.created||0)+60000));
  return edited&&now-Math.max(last,G.db.created||now)>14*DAY; }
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
  if(canEdit()&&backupDue()&&!syncOn()){ n.className=''; n.innerHTML=`<span class="msg">💾 Last backup: <b>${agoText(G.db.lastBackup)}</b>. Plans live only on this device, so export a copy now and then.</span><button class="btn pri" data-act="exportAll">Back up now</button><button class="btn" data-act="backupLater">Later</button>`; n.hidden=false; return; }
  n.hidden=true; n.innerHTML=''; }
export async function backupNow(){ const ok=await exportPlans(G.db.plans,`${SPORT.id}-plans-all-${today()}.json`,true); if(ok){ G.db.lastBackup=Date.now(); G.db.snooze=0; saveNow(); renderNotice(); renderDataBox(); toast('Backup saved'); } }

/* ================= menu, modals, lock ================= */
export function openMenu(){
  const it=(a,l)=>`<button role="menuitem" data-act="${a}">${l}</button>`;
  let h=it('runStart','▶︎&nbsp; Run practice')+(G.editMode?it('aiOpen','✨&nbsp; Describe a drill (AI)')+it('aiChange','✨&nbsp; Change this drill (AI)')+it('aiPlanOpen','✨&nbsp; Plan a practice (AI)')+it('library','📚&nbsp; Drill library'):'')+'<hr>'+it('img','🖼&nbsp; Download drill as PNG')+it('pdf','📄&nbsp; Download drill as PDF')+it('video','🎬&nbsp; Download animation video')+it('print','🖨&nbsp; Print / save PDF (whole plan)')+'<hr>'+it('shareDrill','🔗&nbsp; Share drill link')+it('openLink','🔗&nbsp; Open a drill link…')+'<hr>'+it('exportPlan','⬆︎&nbsp; Export this plan')+(G.editMode?it('exportAll','⬆︎&nbsp; Export all plans'):'')+it('importPlans','⬇︎&nbsp; Import plans')+'<hr>';
  if(G.editMode) h+=it('clearDrill','🧹&nbsp; Clear this drill')+it('settings','⚙︎&nbsp; Settings');
  if(G.settings.pwHash) h+=G.editMode?it('lock','🔒&nbsp; Lock editing'):it('unlock','🔓&nbsp; Unlock editing');
  h+=it('ask','💬&nbsp; Ask a question')+it('help','❓&nbsp; How to use');
  menu.innerHTML=h; const r=$('#btnMore').getBoundingClientRect();
  menu.style.top=(r.bottom+6)+'px'; menu.style.right=Math.max(8,innerWidth-r.right)+'px'; menu.classList.add('show');
}
export function closeMenu(){ menu.classList.remove('show'); }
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
export const STABS=[['teams','👥','Teams'],['rink',SPORT.emoji,TERM.Surface],['center','⭐',TERM.Center],['data','💾','Data'],['sync','🔄','Sync'],['ai','✨','AI'],['lock','🔒','Lock']];
export function setTab(id){ G.lastTab=id; try{ localStorage.setItem(DBNAME+'.tab',id); }catch(e){}
  document.querySelectorAll('.stabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===id)); document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.dataset.tab===id)); const b=$('.sbody'); if(b) b.scrollTop=0; }
export function openSettings(tab){
  if(typeof tab==='string') G.lastTab=tab; if(!STABS.some(x=>x[0]===G.lastTab)) G.lastTab='teams';
  const t=G.settings.teams;
  openModal(`<div class="shead">${logoSVG(false,46)}<h3>Settings</h3></div><div class="stabs">${STABS.map(([id,ic,l])=>`<button data-act="stab" data-v="${id}"><span>${ic}</span>${l}</button>`).join('')}</div><div class="sbody">
  <div class="pane" data-tab="teams"><p class="note" style="margin-top:0">Team colors are used for players. Team A's color is also the default ${TERM.center} color.</p><div class="mgrid">
   <span>Team A</span><input type="text" id="sAn" value="${esc(t.A.name)}" maxlength="20"><input type="color" id="sAc" value="${t.A.color}">
   <span>Team B</span><input type="text" id="sBn" value="${esc(t.B.name)}" maxlength="20"><input type="color" id="sBc" value="${t.B.color}">
  </div>
  <h4>Roster</h4><p class="note" style="margin-top:0">One player per line, jersey number first, for example <b>17 Jake Smith</b>. Then select a player on the ${TERM.surface} and pick a name, or use <b>Assign roster names</b> in the Plans panel. Names stay on this device; drill links never include them.</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><label class="fld" style="flex:1 1 180px">${esc(t.A.name)}<textarea id="rosA" rows="7" style="min-height:120px" placeholder="17 Jake Smith&#10;4 Ava Lee">${esc(rosterText('A'))}</textarea></label><label class="fld" style="flex:1 1 180px">${esc(t.B.name)}<textarea id="rosB" rows="7" style="min-height:120px">${esc(rosterText('B'))}</textarea></label></div>
  <div class="mgrid" style="grid-template-columns:auto 1fr"><span>Player labels</span><select id="sLab"><option value="role">Position (F1, D2)</option><option value="jersey">Jersey number (17)</option><option value="name">Position + first name below</option><option value="jerseyName">Jersey number + first name below</option></select></div></div>
  <div class="pane" data-tab="rink"><div class="mlab">${TERM.Surface} style</div><div class="rgrid" id="rinkTiles">${rinkTilesH()}</div><div class="mgrid" style="grid-template-columns:auto 1fr">
   <span>Item size</span><select id="sSize"><option value="0.8">Small</option><option value="1">Medium</option><option value="1.3">Large</option></select>
   <span>Print style</span><select id="sPStyle"><option value="same">Same as ${TERM.surface} style</option>${Object.entries(SURFACE_STYLES).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}</select>
   <span>${TERM.Surface} direction</span><select id="sOr"><option value="auto">Auto (fit the screen)</option><option value="h">Always sideways</option><option value="v">Always up and down</option></select>
  </div>
  <label class="chk"><input type="checkbox" id="sSteps"${G.settings.showSteps?' checked':''}> Show step numbers on lines</label>
  <h4>While a drill plays</h4><div class="mgrid" style="grid-template-columns:auto 1fr">
   <span>${TERM.moveLines}</span><select id="sALines"><option value="all">Show all lines</option><option value="current">Only this step’s lines</option><option value="hide">Hide lines</option></select></div>
  <label class="chk"><input type="checkbox" id="sHl"${G.settings.hlPuck!==false?' checked':''}> Highlight the player who has the ${TERM.ball}</label>
  <p class="note" style="margin-top:4px">Also used for 🎬 Video. Lines come back when you press ⏮ or start editing.</p></div>
  <div class="pane" data-tab="center"><p class="note" style="margin-top:0">Tip: ${TERM.centerTip} to jump here.</p><div class="rgrid cgrid" id="centerTiles">${centerTilesH()}</div><div id="centerBox"></div></div>
  <div class="pane" data-tab="data"><div id="dataBox"></div></div>
  <div class="pane" data-tab="sync"><div id="syncBox"></div></div>
  <div class="pane" data-tab="ai"><div id="aiBox"></div></div>
  <div class="pane" data-tab="lock"><div id="pwBox"></div></div>
  </div><div class="row sfoot"><button class="btn pri" data-act="closeModal">Done</button></div>`);
  modal.querySelector('.mcard').classList.add('settings'); setTab(G.lastTab);
  $('#sLab').value=G.settings.labelMode||'role';
  $('#sLab').addEventListener('change',()=>{ G.settings.labelMode=$('#sLab').value; saveSettings(); refresh(); });
  for(const tm of ['A','B']){ const ta=$('#ros'+tm); ta.addEventListener('change',()=>{ G.settings.roster=G.settings.roster||{A:[],B:[]}; G.settings.roster[tm]=parseRoster(tm,ta.value); saveSettings(); syncRosterNames(); refresh(); }); }
  $('#sSize').value=String(G.settings.size); $('#sOr').value=G.settings.orient; $('#sPStyle').value=G.settings.printStyle||'same';
  const upd=()=>{ t.A.name=$('#sAn').value||'Team A'; t.A.color=$('#sAc').value; t.B.name=$('#sBn').value||'Team B'; t.B.color=$('#sBc').value;
    G.settings.size=parseFloat($('#sSize').value)||1; G.settings.orient=$('#sOr').value; G.settings.showSteps=$('#sSteps').checked; G.settings.printStyle=$('#sPStyle').value; G.settings.animLines=$('#sALines').value; G.settings.hlPuck=$('#sHl').checked; saveSettings(); applyView(); renderRink(); if(G.A) computeFrame(); refresh(); };
  $('#sALines').value=G.settings.animLines||'all';
  ['#sAn','#sAc','#sBn','#sBc','#sSize','#sOr','#sSteps','#sPStyle','#sALines','#sHl'].forEach(id=>{ $(id).addEventListener('input',upd); $(id).addEventListener('change',upd); });
  renderPwBox(); renderCenterBox(); renderDataBox(); renderSyncBox(); renderAiBox();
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
  <p class="note">Export all saves every plan, your drill library and roster in one file. On iPhone or iPad choose <b>Save to Files</b> (iCloud Drive). The app reminds you if you go 14 days without a backup.</p>
  <h4>Storage on this device</h4><ul>
  <li>${store.idb?'Saved in the browser database (IndexedDB), one record per plan.':'Saved in browser local storage (the database is not available here).'}</li>
  <li>${store.persisted?'✅ Protected: the browser has agreed not to clear this data on its own.':'⚠︎ Not protected: the browser may clear it when space is low, or Safari may after 7 days without a visit. On iPhone and iPad, use the Home Screen app to avoid this.'}</li>
  ${used?`<li>${used}</li>`:''}
  <li>${off?'✅ Ready to work offline.':'Offline use starts after the app has loaded once from the internet.'}</li></ul>
  <h4>Sample plan</h4><p class="note" style="margin-top:0">Put the “Sample practice” plan back the way it came, or add it again if you deleted it. Your own plans are not touched.</p>
  <div class="row" style="justify-content:flex-start"><button class="btn" data-act="resetSample">↺ Reset the sample plan</button></div>
  <p class="note">Version ${APP_VERSION} · <a href="#" data-act="whatsNew">What's new</a></p>`; }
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
  <li><b>Roster:</b> ⋯ → Settings → Teams. Type players as “17 Jake Smith”, then pick names for players on the ${TERM.surface}.</li>
  <li><b>Zoom:</b> pinch with two fingers (trackpad pinch on a Mac). Tap ⤢ Fit to zoom out.</li>
  <li><b>Works offline</b> once it has opened with internet. Back up with ⋯ → Export all plans; the app reminds you.</li></ul>
  <div class="row"><button class="btn" data-act="ask">💬 Ask a question</button><a class="btn" href="${GUIDE}" target="_blank" rel="noopener" style="text-decoration:none">📖 Full guide</a><button class="btn pri" data-act="closeModal">Got it</button></div>`);
}
/* ================= version and what's new ================= */
// Newest first. Shared by every sport, so the wording uses TERM (rink/field, puck/ball).
// only:'<sport id>' limits an entry to one sport's What's new.
export const CHANGES=[
  {v:'2026.12.19.9',only:'hockey',items:()=>[
    '🧊 3D: tap 👁 Player, then tap any player, to see the drill through their eyes: the camera rides at their helmet and looks where they skate. Drag to look around; double-tap to look ahead again. TV, End, Goalie or Top takes you back out.',
    '🧊 3D: ✨ picks how the player with the puck stands out on the 3D ice: Glow, Ring (a spinning ring and a pass lane to the teammate the puck is going to), Pressure (the nearest defender’s pressure, yellow to red, and the receiver green when open), Spotlight (the arena dims and lights follow the play) or Off. It is the same setting as the flat view.',
    '🧊 3D: 🎬 Video now records the 3D view when it is open, from the camera you picked (even a player’s eyes), with the drill name, step and captions, as an MP4 on iPhone, iPad and Mac Safari.']},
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
    // An entry newer than this app's version is another sport's release (CHANGES is shared).
    CHANGES.filter(c=>verCmp(c.v,APP_VERSION)<=0&&(!c.only||c.only===SPORT.id)).map(c=>`<h4>${c.v}</h4><ul>${c.items().map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`).join('')+
    `<div class="row"><a class="btn" href="${GUIDE}" target="_blank" rel="noopener" style="text-decoration:none">📖 Full guide</a><button class="btn pri" data-act="closeModal">Done</button></div>`);
}
