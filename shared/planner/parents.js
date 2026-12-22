// 👪 Parent & player link: a read-only team page that families open in any browser.
// It shows the practices the coach ticks, with each drill's diagram, notes, captions and
// video link, and plays any drill on the rink. No account and no server of ours:
//  - Snapshot link: #team=<code>, the practices packed into the link itself (share.js linkCode).
//  - Team page link: #teamg=<gist id>.<key>, one link for the season. The coach's app keeps an
//    encrypted file in a secret gist on the coach's own GitHub (the 🔄 Sync token) and updates it
//    after each sync. The key is in the link only (made from the sync key, so every one of the
//    coach's devices updates the same page); GitHub only ever holds scrambled data.
// Player names go in only if the coach turns them on, and then first names and numbers only.
import { G } from './g.js';
import { animPlay, animReset } from './anim.js';
import { DBNAME, SYNC } from './constants.js';
import { saveSettings } from './data.js';
import { drillSVG } from './draw.js';
import { resetEditor } from './files.js';
import { gsB64, gsHash, gsSeal, gsUnseal } from '../gist-sync.js';
import { closeModal, openModal, openSettings } from './menu.js';
import { renderAll } from './render.js';
import { linkCode, packDrill, readLinkCode, unpackDrill } from './share.js';
import { SPORT, TERM } from 'sport/sport.js';
import { firstName, modal, rosterOf } from './state.js';
import { save, touch } from './storage.js';
import { $, esc, toast, today } from './util.js';
import { sendHelpLink } from './guides.js';

/* ================= what goes on the page ================= */
export const PV_FILE=SPORT.id+'-team-page.json', PV_API='https://api.github.com';
const PV_SEEN=DBNAME+'.teamView'; // a family's device: the last team link opened, and the page (for the rink, offline)
const dayOf=s=>{ const d=new Date((s||'')+'T12:00'); return isNaN(d)?null:d; };
const addDays=(s,n)=>{ const d=dayOf(s)||new Date(); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
export const pvOpts=()=>({notes:true,names:false,msg:'',...(G.settings.parentView||{})});
// Ticked practices (p.parents, saved with the plan so it syncs) from a week ago on, by date.
export const pvPlans=()=>G.db.plans.filter(p=>p.parents&&(p.date||'')>=addDays(today(),-7)).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.startTime||'').localeCompare(b.startTime||'')).slice(0,12);
function pvDrill(d,o){ const q=packDrill(d); if(!o.notes){ delete q.t; delete q.cp; }
  if(d.video&&/^https:\/\//i.test(d.video)) q.vu=d.video;
  if(o.names){ const nm={}; d.objects.forEach((ob,i)=>{ const r=rosterOf(ob); if(r&&(r.name||r.num)) nm[i]=[firstName(r.name),String(r.num||'')]; }); if(Object.keys(nm).length) q.nm=nm; }
  return q; }
export function pvPayload(plans,o){ const t=G.settings.teams.A;
  return {v:1,s:SPORT.id,tn:t.name,tc:t.color,msg:String(o.msg||'').slice(0,400),nm:o.names?1:0,nt:o.notes?1:0,at:Date.now(),
    p:plans.map(p=>({n:p.name,dt:p.date||'',tm:p.startTime||'',d:p.drills.map(d=>pvDrill(d,o))}))}; }
const pvHash=x=>gsHash({...x,at:0});
export function pvUnpack(x){ if(!x||!Array.isArray(x.p)) throw new Error('format');
  return {team:String(x.tn||'Team').slice(0,40),color:/^#[0-9a-f]{6}$/i.test(x.tc||'')?x.tc:'#1d4ed8',msg:String(x.msg||'').slice(0,400),at:+x.at||0,names:!!x.nm,sport:x.s||SPORT.id,
    plans:x.p.slice(0,12).map(q=>({name:String(q.n||'Practice').slice(0,80),date:/^\d{4}-\d\d-\d\d$/.test(q.dt||'')?q.dt:'',time:/^\d{1,2}:\d\d$/.test(q.tm||'')?q.tm:'',
      drills:(Array.isArray(q.d)?q.d:[]).slice(0,40).map(z=>{ const d=unpackDrill(z); if(typeof z.vu==='string'&&/^https:\/\/\S+$/i.test(z.vu)) d.video=z.vu.slice(0,400); else delete d.video;
        if(z.nm&&typeof z.nm==='object') for(const [i,v] of Object.entries(z.nm)){ const o=d.objects[+i]; if(o&&o.type==='player'&&Array.isArray(v)){ o.pname=String(v[0]||'').slice(0,12); o.jersey=String(v[1]||'').slice(0,3); } }
        return d; })}))}; }

/* ================= the coach's side: 👪 Parent & player link ================= */
const pvSync=()=>{ try{ return JSON.parse(localStorage.getItem(SYNC.key)||'null'); }catch(e){ return null; } };
const pvToken=()=>{ const s=pvSync(); return s&&s.token&&s.k?s:null; };
async function pvKey(){ const s=pvToken(); if(!s) return ''; const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('team-page:'+SPORT.id+':'+s.k)); return gsB64.enc(new Uint8Array(h)); }
async function pvGh(path,opt={}){ const s=pvToken(); if(!s) throw Object.assign(new Error('Turn on Sync first'),{code:'nosync'});
  const r=await fetch(PV_API+path,{...opt,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+s.token,...(opt.body?{'Content-Type':'application/json'}:{})}});
  if(r.status===404) throw Object.assign(new Error('missing'),{code:'missing'}); if(r.status===401||r.status===403) throw Object.assign(new Error('GitHub turned down the Sync token'),{code:'auth'});
  if(!r.ok) throw new Error('GitHub error '+r.status); return r; }
async function pvFind(){ const c=G.settings.teamPage; if(c&&c.gist) return c.gist;
  for(let page=1;page<=5;page++){ const list=await (await pvGh(`/gists?per_page=100&page=${page}`)).json(); const g=list.find(x=>x.files&&x.files[PV_FILE]); if(g) return g.id; if(list.length<100) break; }
  return ''; }
async function pvReadGist(id,key,auth){ const r=auth?await pvGh('/gists/'+id):await fetch(PV_API+'/gists/'+id,{cache:'no-store',headers:{Accept:'application/vnd.github+json'}});
  if(!auth&&r.status===404) throw Object.assign(new Error('missing'),{code:'missing'}); if(!r.ok) throw Object.assign(new Error('GitHub error '+r.status),{code:r.status===403||r.status===429?'rate':'http'});
  const g=await r.json(), f=g.files&&g.files[PV_FILE]; if(!f) throw Object.assign(new Error('missing'),{code:'missing'});
  const text=f.truncated&&f.raw_url?await (await fetch(f.raw_url,{cache:'no-store'})).text():f.content; return gsUnseal(text,key); }
export const pvLiveLink=(id,key)=>`${/^https?:$/.test(location.protocol)?location.origin+location.pathname:`https://centerlinesports.app/${SPORT.id}/${SPORT.id}.html`}#teamg=${id}.${key}`;
// Publish (create or update) the team page. Options come from this device, or from the page itself
// when another of the coach's devices made it (keepOpts), so a quiet update never changes them.
export async function pvPublish(keepOpts){ const key=await pvKey(); if(!key) throw Object.assign(new Error('Turn on Sync first'),{code:'nosync'});
  let id=await pvFind(), old=null; if(id){ try{ old=await pvReadGist(id,key,true); }catch(e){ if(e.code==='missing'){ id=''; delete G.settings.teamPage; } else if(e.code!=='key'&&e.code!=='format') throw e; } }
  const o=keepOpts&&old?{notes:!!old.nt,names:!!old.nm,msg:old.msg||''}:pvOpts(); const data=pvPayload(pvPlans(),o);
  if(old&&pvHash(old)===pvHash(data)) { G.settings.teamPage={gist:id,at:+old.at||0}; return {id,key,changed:false}; }
  const content=await gsSeal(data,key,'team-page');
  if(id) await pvGh('/gists/'+id,{method:'PATCH',body:JSON.stringify({files:{[PV_FILE]:{content}}})});
  else { if(keepOpts) return {id:'',key,changed:false}; id=(await (await pvGh('/gists',{method:'POST',body:JSON.stringify({description:`${SPORT.name} team page for families (encrypted)`,public:false,files:{[PV_FILE]:{content}}})})).json()).id; }
  G.settings.teamPage={gist:id,at:data.at}; saveSet(); return {id,key,changed:true}; }
const saveSet=()=>saveSettings();
// After a sync: quietly bring an existing team page up to date (never makes a new one).
G.pvBusy=false;
// Another of the coach's devices may have made the page: look for it once per visit.
G.pvLooked=false;
export async function pvAuto(){ if(G.pvBusy||!pvToken()||G.pvView||(!(G.settings.teamPage&&G.settings.teamPage.gist)&&G.pvLooked)) return; G.pvBusy=true; G.pvLooked=true;
  try{ await pvPublish(true); }catch(e){ if(e.code==='missing'){ delete G.settings.teamPage; saveSet(); } } finally{ G.pvBusy=false; } }
export async function pvStop(){ const c=G.settings.teamPage; if(!c||!c.gist) return; if(!confirm('Turn off the team page? Families who open the link will see that it was turned off. You can make a new one any time (with a new link).')) return;
  try{ await pvGh('/gists/'+c.gist,{method:'DELETE'}); }catch(e){ if(e.code!=='missing'){ toast('Could not turn it off: '+e.message); return; } }
  delete G.settings.teamPage; saveSet(); toast('Team page turned off'); openParentShare(); }

const fmtDay=s=>{ const d=dayOf(s); return d?d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}):'No date'; };
const fmtTime=t=>{ if(!t) return ''; const [h,m]=t.split(':').map(Number); const d=new Date(2000,0,1,h,m); return d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}); };
G.pvKind=null; // first open: Team page if Sync is on, else Snapshot
export function openParentShare(){ const o=pvOpts(), soon=addDays(today(),7), from=addDays(today(),-7), live=G.settings.teamPage&&G.settings.teamPage.gist;
  // First time: tick practices in the next 7 days (or the open plan).
  if(!G.db.plans.some(p=>p.parents)){ const up=G.db.plans.filter(p=>(p.date||'')>=today()&&(p.date||'')<=soon); for(const p of up.length?up:[G.plan]){ p.parents=true; p.updated=Date.now(); } save(); }
  const list=G.db.plans.filter(p=>p.parents||(p.date||'')>=from).sort((a,b)=>(a.date||'').localeCompare(b.date||'')).slice(0,24);
  const syncOk=!!pvToken(); if(!G.pvKind) G.pvKind=syncOk?'live':'snap'; const kind=G.pvKind;
  openModal(`<div class="shead" style="margin-bottom:4px"><h3>👪 Parent &amp; player link</h3></div>
   <p class="note" style="margin-top:0">A read-only page for families: the practices you tick, with each drill's picture, ${o.notes?'notes, ':''}video links, and drills that play on the ${TERM.surface}. No account or app needed.</p>
   <div class="mlab">Practices to show</div><div class="pvpick">${list.map(p=>`<label class="chk"><input type="checkbox" data-pp="${p.id}"${p.parents?' checked':''}> <span><b>${esc(fmtDay(p.date))}</b>${p.startTime?' '+esc(fmtTime(p.startTime)):''} · ${esc(p.name)} <small>${p.drills.length} drill${p.drills.length===1?'':'s'}</small></span></label>`).join('')||'<p class="note">No practices dated in the last week or later.</p>'}</div>
   <p class="note" style="margin-top:2px">Ticked practices drop off the team page a week after their date.</p>
   <div class="mlab">Show</div>
   <label class="chk"><input type="checkbox" id="pvNotes"${o.notes?' checked':''}> <span>Drill notes and step captions</span></label>
   <label class="chk"><input type="checkbox" id="pvNames"${o.names?' checked':''}> <span>Players' first names and numbers <span class="note">(off: positions only, like F1, D2)</span></span></label>
   <label class="fld">Message to families <span class="note">(optional)</span><textarea id="pvMsg" rows="2" maxlength="400" placeholder="Be dressed by 5:45. Bring a white and a dark jersey.">${esc(o.msg)}</textarea></label>
   <div class="mlab">Kind of link</div>
   <div class="tmseg sm"><button class="${kind==='live'?'on':''}" data-act="pvKind" data-v="live">Team page (all season)</button><button class="${kind==='snap'?'on':''}" data-act="pvKind" data-v="snap">Snapshot (as it is now)</button></div>
   ${kind==='live'?(syncOk?`<p class="note" style="margin-top:2px">One link for the whole season. It updates itself when you sync after changing a ticked practice. It is kept encrypted in a secret gist on your GitHub (the Sync token), so only people with the link can read it.</p>${live?`<p class="pvlive">● Team page is on${G.settings.teamPage.at?` · updated ${esc(new Date(G.settings.teamPage.at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}`:''} <button class="sm" data-act="pvStop">Turn off</button></p>`:''}`
     :`<p class="note" style="margin-top:2px">A team page needs <b>🔄 Sync</b> turned on (it uses the same GitHub token). Or send a snapshot link instead.</p><div class="row" style="justify-content:flex-start;margin-top:0"><button class="btn" data-act="pvSyncSetup">Set up Sync</button></div>`)
     :`<p class="note" style="margin-top:2px">The practices go inside the link itself. Send a new link after you change them.</p>`}
   <p style="margin:2px 0 0">${sendHelpLink()}</p>
   <p class="note" id="pvSt" aria-live="polite"></p>
   <div class="row"><button class="btn" data-act="closeModal">Close</button>${kind==='live'&&!syncOk?'':`<button class="btn" data-act="pvPreview">👁 Preview</button><button class="btn pri" data-act="pvGo">${kind==='live'?(live?'Update &amp; copy link':'Make team page'):'Copy link'}</button>`}</div>`);
  modal.querySelector('.mcard').classList.add('teamcard');
  modal.querySelector('.mcard').addEventListener('change',e=>{ const el=e.target;
    if(el.dataset.pp){ const p=G.db.plans.find(x=>x.id===el.dataset.pp); if(p){ if(el.checked) p.parents=true; else delete p.parents; p.updated=Date.now(); save(); } return; }
    if(el.id==='pvNotes'||el.id==='pvNames'||el.id==='pvMsg'){ G.settings.parentView={notes:$('#pvNotes').checked,names:$('#pvNames').checked,msg:$('#pvMsg').value.trim().slice(0,400)}; saveSet(); } }); }
function readForm(){ if($('#pvMsg')) G.settings.parentView={notes:$('#pvNotes').checked,names:$('#pvNames').checked,msg:$('#pvMsg').value.trim().slice(0,400)}; saveSet(); }
export async function pvGo(b){ readForm(); const st=$('#pvSt'), plans=pvPlans();
  if(!plans.length){ toast('Tick at least one practice dated in the last week or later'); return; }
  let url;
  try{ if(b) b.disabled=true; if(G.pvKind==='live'){ st.textContent='Saving the team page to GitHub…'; const r=await pvPublish(false); url=pvLiveLink(r.id,r.key); }
    else url=location.origin+location.pathname.replace(/\/src\/app\.html$/,`/${SPORT.id}.html`)+'#team='+await linkCode(pvPayload(plans,pvOpts()));
    if(!/^https?:$/.test(location.protocol)) url=url.replace(/^.*#/,`https://centerlinesports.app/${SPORT.id}/${SPORT.id}.html#`);
  }catch(e){ if(b) b.disabled=false; st.textContent=e.code==='auth'?'GitHub turned down the Sync token. Add a new one in Settings → Data & sync.':'Could not make the link: '+(e.message||e); return; }
  touch(); save();
  const title=`${G.settings.teams.A.name}: practice plan`;
  try{ await navigator.clipboard.writeText(url); toast('Link copied'); }catch(e){}
  openModal(`<h3>👪 ${G.pvKind==='live'?'Team page ready':'Snapshot link ready'}</h3><p class="note" style="margin-top:0">${G.pvKind==='live'?'Send this link to families once. It stays the same all season; they can bookmark it.':'Families see the ticked practices as they are now.'}</p>
   <textarea id="shareUrl" readonly rows="4" style="width:100%;font-size:13px;border:1px solid #cbd5e1;border-radius:8px;padding:8px">${esc(url)}</textarea>
   <p class="note">${url.length.toLocaleString()} characters${url.length>8000?'. Long links work in texts and email; a few chat apps cut them.':''}</p>
   <div class="row"><button class="btn" data-act="parentLink">‹ Back</button>${navigator.share?'<button class="btn" data-act="pvShare">Share…</button>':''}<button class="btn pri" data-act="copyShare">Copy link</button></div>`);
  G.pvShareData={title,url}; $('#shareUrl').select(); }
export function pvShare(){ const d=G.pvShareData; if(d&&navigator.share) navigator.share({title:d.title,text:d.title,url:d.url}).catch(()=>{}); }
export async function pvPreview(){ readForm(); const plans=pvPlans(); if(!plans.length){ toast('Tick at least one practice first'); return; } closeModal(); openTeamView(pvUnpack(JSON.parse(JSON.stringify(pvPayload(plans,pvOpts())))),{preview:true}); }
export const pvSyncSetup=()=>openSettings('sync');

/* ================= the family's side: the team page ================= */
G.pvView=null;
export async function checkTeamHash(h){ const live=/#teamg=([0-9a-f]{1,64})\.([A-Za-z0-9_-]{20,64})/i.exec(h), snap=/#team=([zj][A-Za-z0-9_-]+)/.exec(h); if(!live&&!snap) return false;
  let cache=null; try{ cache=JSON.parse(localStorage.getItem(PV_SEEN)||'null'); }catch(e){}
  const link=location.href.split('#')[0]+(live?`#teamg=${live[1]}.${live[2]}`:`#team=${snap[1]}`);
  if(live){ openTeamView(null,{loading:true});
    try{ const x=await pvReadGist(live[1],live[2],false); const v=pvUnpack(x); remember(link,x); openTeamView(v,{link}); }
    catch(e){ if(cache&&cache.link===link&&cache.data){ openTeamView(pvUnpack(cache.data),{link,stale:e.code==='missing'?'off':'offline'}); }
      else openTeamView(null,{error:e.code==='missing'?'This team page was turned off by the coach.':e.code==='key'?'This link is incomplete. Ask the coach to send it again.':e.code==='rate'?'GitHub is busy (too many visits from this network). Try again in a few minutes.':'Could not load the team page. Check the internet connection and try again.'}); }
    return true; }
  try{ const x=await readLinkCode(snap[1]); const v=pvUnpack(x); remember(link,x); openTeamView(v,{link}); }catch(e){ openTeamView(null,{error:'That link is damaged or incomplete. Ask the coach to send it again.'}); }
  return true; }
function remember(link,data){ try{ localStorage.setItem(PV_SEEN,JSON.stringify({link,data,seen:Date.now()})); }catch(e){} }
export function lastTeamLink(){ try{ const c=JSON.parse(localStorage.getItem(PV_SEEN)||'null'); return c&&c.link||''; }catch(e){ return ''; } }
export function openLastTeam(){ const l=lastTeamLink(); if(!l) return; checkTeamHash(l.slice(l.indexOf('#'))); }
function pvEl(){ let el=$('#pview'); if(!el){ document.body.insertAdjacentHTML('beforeend','<div id="pview" role="dialog" aria-modal="true" aria-label="Team page"></div>'); el=$('#pview'); } return el; }
export function openTeamView(v,o={}){ const el=pvEl(); G.pvView={v,o}; document.body.classList.add('pvopen');
  if(o.loading){ el.innerHTML=`<div class="pvwrap"><p class="pvload">Loading the team page…</p></div>`; return; }
  if(!v){ el.innerHTML=`<div class="pvwrap"><div class="pvhead"><div><b>${SPORT.emoji} Team page</b></div><button class="btn" data-act="pvClose">Close</button></div><p class="pverr">${esc(o.error||'Nothing to show')}</p></div>`; return; }
  const now=today(), up=v.plans.filter(p=>!p.date||p.date>=now), past=v.plans.filter(p=>p.date&&p.date<now).reverse();
  const saveLab=G.settings.labelMode; if(v.names) G.settings.labelMode='jerseyName';
  const pH=(p,pi)=>`<section class="pvp"><div class="pvph"><div><h2>${esc(fmtDay(p.date))}${p.time?' · '+esc(fmtTime(p.time)):''}</h2><h3>${esc(p.name)}</h3></div><span class="pvsum">${p.drills.length} drill${p.drills.length===1?'':'s'} · ${p.drills.reduce((a,d)=>a+(+d.minutes||0),0)} min</span></div>
    ${p.drills.map((d,di)=>{ const caps=Object.keys(d.captions||{}).sort((a,b)=>a-b);
      return `<article class="pvd"><div class="pvsvg">${drillSVG(d,'pv'+pi+'_'+di,0)}</div><div class="pvtx"><div class="pvdt"><b>${di+1}. ${esc(d.name)}</b><span>${+d.minutes||0} min</span></div>
      ${d.notes?`<p>${esc(d.notes)}</p>`:''}${caps.length?`<ol class="pvcap">${caps.map(k=>`<li value="${k}">${esc(d.captions[k])}</li>`).join('')}</ol>`:''}
      <div class="pvbtns">${d.lines.length?`<button class="btn pri" data-act="pvWatch" data-p="${pi}" data-d="${di}">▶︎ Watch it move</button>`:''}${d.video?`<a class="btn" href="${esc(d.video)}" target="_blank" rel="noopener">🎬 Video</a>`:''}</div></div></article>`; }).join('')}</section>`;
  const all=[...up,...past];
  el.innerHTML=`<div class="pvwrap"><div class="pvhead" style="--tc:${v.color}"><div><b><i></i>${esc(v.team)}</b><small>${o.preview?'Preview: what families will see':`Practice plan from the coach${v.at?' · updated '+esc(new Date(v.at).toLocaleDateString(undefined,{month:'short',day:'numeric'})):''}`}</small></div><button class="btn" data-act="pvClose">${o.preview?'‹ Back':'Close'}</button></div>
   ${o.stale?`<p class="pvwarn">${o.stale==='off'?'The coach turned this team page off. This is the last copy you saw.':'Offline: showing the last copy you saw.'}</p>`:''}
   ${v.msg?`<div class="pvmsg">📣 ${esc(v.msg)}</div>`:''}
   ${up.map(p=>pH(p,all.indexOf(p))).join('')||'<p class="note pvnone">No upcoming practices yet.</p>'}
   ${past.length?`<details class="pvpast"><summary>Earlier practices (${past.length})</summary>${past.map(p=>pH(p,all.indexOf(p))).join('')}</details>`:''}
   <p class="pvfoot">Made with the free <a href="https://centerlinesports.app/" target="_blank" rel="noopener">Center Line Sports</a> ${esc(SPORT.name.toLowerCase())} practice planner. Read only: nothing here changes the coach's plans.</p></div>`;
  G.settings.labelMode=saveLab; G.pvAll=all; el.scrollTop=o.keepScroll||0; }
// Play one drill on the rink, view only, then come back to the page.
export function pvWatch(b){ const pv=G.pvView; if(!pv||!pv.v) return; const p=G.pvAll[+b.dataset.p], d=p&&p.drills[+b.dataset.d]; if(!d) return;
  const el=$('#pview'); G.pvBack={plan:G.plan,drill:G.drill,edit:G.editMode,scroll:el.scrollTop,lab:G.settings.labelMode};
  G.plan={id:'pv',name:p.name,date:p.date,startTime:'',absent:[],groups:[],drills:p.drills,updated:0}; G.drill=d; G.editMode=false; if(pv.v.names) G.settings.labelMode='jerseyName';
  document.body.classList.remove('pvopen'); document.body.classList.add('pvwatch'); resetEditor(); renderAll();
  let bar=$('#pvBar'); if(!bar){ document.body.insertAdjacentHTML('beforeend','<div id="pvBar"></div>'); bar=$('#pvBar'); }
  bar.innerHTML=`<button class="btn" data-act="pvBack">‹ Team page</button><b>${esc(d.name)}</b>`; bar.hidden=false;
  setTimeout(()=>{ try{ animReset(); animPlay(); }catch(e){} },120); }
export function pvBack(){ const s=G.pvBack; if(!s) return; G.pvBack=null; try{ animReset(); }catch(e){}
  G.plan=s.plan; G.drill=s.drill; G.editMode=s.edit; G.settings.labelMode=s.lab; document.body.classList.remove('pvwatch'); const bar=$('#pvBar'); if(bar) bar.hidden=true;
  resetEditor(); renderAll(); document.body.classList.add('pvopen'); $('#pview').scrollTop=s.scroll; }
export function pvClose(){ const pv=G.pvView; G.pvView=null; document.body.classList.remove('pvopen'); const el=$('#pview'); if(el) el.innerHTML='';
  if(pv&&pv.o&&pv.o.preview){ openParentShare(); return; }
  if(/#team/.test(location.hash)) history.replaceState(null,'',location.pathname+location.search); }

(()=>{ const st=document.createElement('style'); st.id='pvCss'; st.textContent=`
#pview{position:fixed;inset:0;z-index:66;background:#f1f5f9;overflow:auto;display:none;-webkit-overflow-scrolling:touch}
body.pvopen #pview{display:block}
.pvwrap{max-width:860px;margin:0 auto;padding:max(10px,env(safe-area-inset-top)) 12px calc(24px + env(safe-area-inset-bottom))}
.pvhead{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#0f172a;color:#fff;border-radius:14px;padding:12px 14px;margin:4px 0 12px;border-top:5px solid var(--tc,#1d4ed8)}
.pvhead b{font-size:19px;display:flex;align-items:center;gap:8px}.pvhead i{width:12px;height:12px;border-radius:50%;background:var(--tc,#1d4ed8);border:2px solid #fff;display:inline-block;flex:none}
.pvhead small{display:block;color:#cbd5e1;font-size:12.5px;margin-top:2px}.pvhead .btn{flex:none}
.pvmsg{background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:10px 12px;margin:0 0 12px;white-space:pre-wrap;font-size:15px}
.pvwarn,.pverr{background:#fef3c7;border:1px solid #fcd34d;border-radius:10px;padding:8px 11px;margin:0 0 12px}.pverr{font-size:16px}.pvload{text-align:center;color:#475569;margin-top:30vh;font-size:16px}
.pvp{background:#fff;border-radius:14px;padding:12px;margin:0 0 14px;box-shadow:0 1px 3px rgba(15,23,42,.08)}
.pvph{display:flex;justify-content:space-between;align-items:flex-end;gap:8px;border-bottom:1px solid #e2e8f0;padding-bottom:8px;margin-bottom:4px}
.pvp h2{margin:0;font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:#475569}.pvp h3{margin:2px 0 0;font-size:18px}.pvsum{font-size:13px;color:#475569;flex:none}
.pvd{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:12px;padding:10px 0;border-bottom:1px solid #f1f5f9}.pvd:last-child{border-bottom:0}
.pvsvg svg{width:100%;height:auto;display:block;border-radius:8px;border:1px solid #e2e8f0}
.pvdt{display:flex;justify-content:space-between;gap:8px;font-size:15.5px}.pvdt span{color:#475569;font-size:13.5px;flex:none}
.pvtx p{margin:5px 0;white-space:pre-wrap;font-size:14.5px;color:#1e293b}.pvcap{margin:4px 0;padding-left:22px;font-size:13.5px;color:#334155}
.pvbtns{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}.pvbtns .btn{text-decoration:none;display:inline-flex;align-items:center;min-height:36px}
.pvpast summary{font-weight:600;margin:4px 2px 10px;cursor:pointer}.pvfoot{font-size:12.5px;color:#64748b;text-align:center;margin:16px 8px}.pvnone{text-align:center}
@media (max-width:640px){.pvd{grid-template-columns:1fr;gap:6px}}
#pvBar{position:fixed;z-index:64;left:50%;transform:translateX(-50%);top:max(8px,env(safe-area-inset-top));display:flex;align-items:center;gap:10px;background:#0f172a;color:#fff;border-radius:12px;padding:6px 12px 6px 6px;box-shadow:0 6px 20px rgba(0,0,0,.3);max-width:calc(100vw - 16px)}
#pvBar .btn,.pvhead .btn{color:#0f172a;background:#fff}
#pvBar b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
body.pvwatch header,body.pvwatch #tools,body.pvwatch #ctx,body.pvwatch #notice,body.pvwatch #aiBar{visibility:hidden}
body.pvwatch aside{display:none!important}
.pvpick{max-height:220px;overflow:auto;border:1px solid #e2e8f0;border-radius:10px;padding:2px 8px}.pvpick .chk{display:flex;gap:8px;align-items:flex-start;margin:6px 0}.pvpick small{color:#64748b}
.pvlive{color:#15803d;font-weight:600;display:flex;align-items:center;gap:8px;margin:4px 0}
`; document.head.appendChild(st); })();
