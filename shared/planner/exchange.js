// 🌐 Drill exchange: coaches share drills with every coach and copy drills others shared.
//
// The list is a plain file on the site, exchange/<sport>.json. Apps read it like any page.
// A coach's app can't write to the site, so ＋ Share sends the drill to a small relay (a
// Cloudflare Worker, workers/drill-exchange/), which cleans it and adds it to the file on GitHub.
// Its address is the list's own "api" field, so it can change without an app release.
// Shared drills go live right away (no approval); ⚑ Report counts reports and 3 hide a drill.
// Kurt (the admin, with a GitHub token on his device) can unlist, keep or ⭐ pick drills and
// publish the list straight to GitHub, with a backup first, like the golf course list.
// A pack opts in by importing this file in main.js after actions.js.
import { G } from './g.js';
import { ACT } from './actions.js';
import { newPlan } from './data.js';
import { drillSVG } from './draw.js';
import { resetEditor } from './files.js';
import { openLibrary } from './library.js';
import { MENU_SUBS, closeMenu, closeModal, openModal } from './menu.js';
import { renderAll } from './render.js';
import { runIdx } from './run.js';
import { packDrill, unpackDrill } from './share.js';
import { TAG_PRESETS } from 'sport/samples.js';
import { SPORT, TERM } from 'sport/sport.js';
import { saveNow, touch } from './storage.js';
import { modal } from './state.js';
import { $, clone, esc, fmtDate, toast, uid } from './util.js';

/* ================= drill exchange ================= */
const EX_LIVE='https://centerlinesports.app';
const EX_REPO={owner:'centerlinesports',repo:'platform',branch:'main'};
const EX_PATH=`exchange/${SPORT.id}.json`, EX_BACKUPS='exchange/backups', EX_KEEP=20;
const EX_KEY='cls.exchange.'+SPORT.id;         // cached list, my shares, my reports (this sport)
const EX_ME='cls.exchange.me';                  // the name and team a coach shares under
const EX_ADMIN='cls.exchange.admin';            // the admin's GitHub token (this device only)
const EX_AGES=['U8','U10','U12','U14','U16+','Adult'];
const EX_PAGE=24;
const exSkills=()=>TAG_PRESETS.filter(t=>!/^U\d|^Adult|^Full |^Half |ice$|field$/i.test(t));
const EX_AREA=SPORT.viewNames||{full:'Full '+TERM.area,half:'Half '+TERM.area,zone:'Zone',halfL:'Half '+TERM.area,zoneL:'Zone'};
// Where the list is: beside the built app it is ../exchange/, beside src/app.html ../../exchange/;
// opened from a file on the computer, the live site's copy.
const exUrl=()=>/^https?:$/.test(location.protocol)?new URL((/\/src\/app\.html$/.test(location.pathname)?'../../':'../')+EX_PATH,location.href).href:EX_LIVE+'/'+EX_PATH;
const exGet=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)); return v==null?d:v; }catch(e){ return d; } };
const exPut=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
const exValid=l=>l&&typeof l==='object'&&Array.isArray(l.drills);
const EXS={list:exGet(EX_KEY+'.list',null),fetched:0,busy:null,f:{q:'',age:'',tag:'',sort:'new'},shown:EX_PAGE,cur:null,svg:new Map(),drills:new Map(),adm:null};
window.EXS=EXS; // console and test hook
const exMine=()=>exGet(EX_KEY+'.mine',[]), exReported=()=>exGet(EX_KEY+'.reported',[]);

export function exLoad(force){
  if(EXS.busy) return EXS.busy;
  if(!force&&EXS.fetched&&Date.now()-EXS.fetched<5*60e3) return Promise.resolve(EXS.list);
  EXS.busy=fetch(exUrl()+'?t='+Date.now(),{cache:'no-store'}).then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
    .then(l=>{ if(!exValid(l)) throw new Error('bad list'); EXS.list=l; EXS.fetched=Date.now(); exPut(EX_KEY+'.list',l); return l; })
    .finally(()=>{ EXS.busy=null; });
  return EXS.busy; }
// The drills a coach sees: the list, plus their own shares the site hasn't published yet
// (GitHub Pages takes a minute or two), without hidden ones.
function exVisible(){
  const ds=(EXS.list&&EXS.list.drills)||[], ids=new Set(ds.map(x=>x.id));
  const pend=exGet(EX_KEY+'.pending',[]).filter(p=>!ids.has(p.id)&&Date.now()-p.at<864e5);
  return [...pend,...ds].filter(x=>x&&x.id&&x.d&&!x.hidden); }
function exDrill(x){ if(!EXS.drills.has(x.id)){ let d=null; try{ d=unpackDrill(x.d); }catch(e){} EXS.drills.set(x.id,d); } return EXS.drills.get(x.id); }
function exSvg(x){ if(!EXS.svg.has(x.id)){ const d=exDrill(x); EXS.svg.set(x.id,d?drillSVG(d,'ex'+x.id.replace(/\W/g,''),0):''); } return EXS.svg.get(x.id); }
const exBy=x=>x.by?esc(x.by)+(x.team?' · '+esc(x.team):''):x.team?esc(x.team):'A coach';
const exAges=x=>(x.ages||[]).length?esc(x.ages[0]+(x.ages.length>1?'–'+x.ages[x.ages.length-1]:'')):'All ages';

/* ---- the library's two tabs ---- */
const exTabs=on=>`<div class="exTabs" role="tablist"><button role="tab" class="${on==='mine'?'on':''}" data-act="exTab" data-v="mine">📚 Library</button><button role="tab" class="${on==='ex'?'on':''}" data-act="exTab" data-v="ex">🌐 Exchange</button></div>`;
function exMineTab(){ openLibrary(); const h=modal.querySelector('.shead'); if(h){ h.querySelector('h3').textContent='Drill library'; h.insertAdjacentHTML('afterend',exTabs('mine')); } }
export function exBrowse(){ EXS.cur=null; EXS.shown=EX_PAGE; const f=EXS.f;
  openModal(`<div class="shead" style="margin-bottom:8px"><h3>Drill library</h3><button class="btn" data-act="closeModal">Close</button></div>${exTabs('ex')}
   <p class="exIntro">Drills shared by coaches. Copy any of them into your plans, free. We don't check them first, so make sure a drill is safe for your players. ${G.editMode?`<button class="exLink" data-act="exSend">＋ Share one of yours</button>`:''}</p>
   <div class="libtop"><input id="exQ" type="search" placeholder="Search drills, skills, coaches" value="${esc(f.q)}"></div>
   <div class="exFil"><select id="exAge" aria-label="Age group"><option value="">All ages</option>${EX_AGES.map(a=>`<option${f.age===a?' selected':''}>${a}</option>`).join('')}</select>
    <select id="exTag" aria-label="Skill"><option value="">All skills</option>${exSkills().map(a=>`<option${f.tag===a?' selected':''}>${esc(a)}</option>`).join('')}</select>
    <select id="exSort" aria-label="Sort"><option value="new">Newest</option><option value="pick"${f.sort==='pick'?' selected':''}>⭐ Coach picks</option><option value="az"${f.sort==='az'?' selected':''}>A–Z</option></select></div>
   <p class="note exCount" id="exCount" role="status"></p><div id="exList"></div>
   <p class="exFoot"><button class="exLink" data-act="exReload">↻ Reload the list</button> · <button class="exLink" data-act="exAdmin">🔑 Admin</button></p>`);
  modal.querySelector('.mcard').classList.add('wide');
  const re=()=>{ EXS.shown=EX_PAGE; exRenderList(); };
  $('#exQ').addEventListener('input',e=>{ f.q=e.target.value; re(); });
  $('#exAge').addEventListener('change',e=>{ f.age=e.target.value; re(); });
  $('#exTag').addEventListener('change',e=>{ f.tag=e.target.value; re(); });
  $('#exSort').addEventListener('change',e=>{ f.sort=e.target.value; re(); });
  exRenderList();
  exLoad(false).then(()=>{ if($('#exList')) exRenderList(); },()=>{ if($('#exList')) exRenderList(true); }); }
function exRenderList(failed){ const box=$('#exList'); if(!box) return; const f=EXS.f, q=f.q.trim().toLowerCase(), mine=new Set(exMine());
  const all=exVisible();
  let xs=all.filter(x=>(!f.age||(x.ages||[]).includes(f.age))&&(!f.tag||(x.tags||[]).includes(f.tag))&&(!q||[x.d.n,x.d.t,(x.tags||[]).join(' '),x.by,x.team].join(' ').toLowerCase().includes(q)));
  if(f.sort==='pick') xs=xs.filter(x=>x.pick); else if(f.sort==='az') xs=[...xs].sort((a,b)=>String(a.d.n).localeCompare(String(b.d.n)));
  const c=$('#exCount');
  if(!EXS.list&&!all.length){ c.textContent=''; box.innerHTML=`<p class="note">${failed?'The exchange could not load. Check the internet connection and tap ↻ Reload.':'Loading the exchange…'}</p>`; return; }
  c.textContent=`${all.length} drill${all.length===1?'':'s'}${EXS.list&&EXS.list.updated?' · updated '+fmtDate(EXS.list.updated.slice(0,10)):''}${failed?' · offline copy':''}`;
  if(!all.length){ box.innerHTML=`<div class="exEmpty"><b>No drills yet.</b><br>Be the first: open a drill you like, then ☰ → the drill’s › → More → 🌐 Share to exchange.</div>`; return; }
  if(!xs.length){ box.innerHTML=`<p class="note">No drills match. Try another age or skill.</p>`; return; }
  box.innerHTML=`<div class="exGrid">${xs.slice(0,EXS.shown).map(x=>`<button class="exCard" data-act="exView" data-id="${esc(x.id)}">${exSvg(x)}<span class="ci"><b>${esc(x.d.n)}${x.pick?'<span class="exPick">⭐ Pick</span>':''}${mine.has(x.id)?'<span class="exPick exYours">Yours</span>':''}</b><small>${+x.d.m||0} min · ${EX_AREA[x.d.v]||''} · ${exAges(x)}</small><small>${exBy(x)}</small><span class="tagrow">${(x.tags||[]).map(t=>`<span class="tag s">${esc(t)}</span>`).join('')}</span></span></button>`).join('')}</div>`
   +(xs.length>EXS.shown?`<div class="row" style="justify-content:center"><button class="btn" data-act="exMore">Show more (${xs.length-EXS.shown})</button></div>`:''); }

/* ---- one drill ---- */
function exView(id){ const x=exVisible().find(e=>e.id===id); const d=x&&exDrill(x); if(!d){ toast('That drill could not be opened'); return; } EXS.cur=x;
  const reported=exReported().includes(x.id), mine=exMine().includes(x.id);
  openModal(`<div class="shead" style="margin-bottom:8px"><button class="btn" data-act="exTab" data-v="ex">‹ Exchange</button><button class="btn" data-act="closeModal">Close</button></div>
   <div class="exBig">${drillSVG(d,'exbig',0)}</div>
   <b style="font-size:17px">${esc(d.name)}</b>${x.pick?'<span class="exPick">⭐ Coach pick</span>':''}
   <div class="exMeta">${+d.minutes||0} min · ${EX_AREA[d.view]||''} · ${esc((x.ages||[]).join(', ')||'All ages')}<br>Shared by ${exBy(x)}${x.added?' · '+fmtDate(x.added):''}</div>
   <div class="tagrow" style="margin:0">${(x.tags||[]).map(t=>`<span class="tag s">${esc(t)}</span>`).join('')}</div>
   ${d.notes?`<p class="exNotes">${esc(d.notes)}</p>`:'<p></p>'}
   ${G.editMode?`<div class="exActs"><button class="btn pri" data-act="exAdd">＋ Add to “${esc(G.plan.name)}”</button><button class="btn" data-act="exLib">📚 Add to my library</button><button class="btn" data-act="exNewPlan">New plan</button></div>`:''}
   ${mine?'<p class="note">You shared this drill.</p>':reported?'<p class="note">Thanks, you reported this drill.</p>':`<button class="exLink" data-act="exReport">⚑ Report a problem with this drill</button>`}`);
  modal.querySelector('.mcard').classList.add('wide'); }
// A copy that is the coach's own: new ids, and a line in the notes saying where it came from.
function exCopy(){ const x=EXS.cur, d=x&&exDrill(x); if(!d) return null; const c=clone(d); c.id=uid();
  const map={}; c.objects.forEach(o=>{ const n=uid(); map[o.id]=n; o.id=n; }); c.lines.forEach(l=>{ l.id=uid(); if(l.actor) l.actor=map[l.actor]||null; });
  const from=`From the Center Line drill exchange${x.by?', shared by '+x.by:''}.`; c.notes=c.notes?c.notes+'\n\n'+from:from; return c; }
function exInto(where){ const c=exCopy(); if(!c) return; const x=EXS.cur;
  if(where==='lib'){ G.db.library.push({id:uid(),tags:[...new Set([...(x.tags||[]),...(x.ages||[])])],saved:Date.now(),drill:c}); saveNow(); closeModal(); toast('Added to your drill library'); return; }
  if(where==='plan'){ const p=newPlan(c.name); p.drills=[c]; G.db.plans.push(p); G.plan=p; }
  else G.plan.drills.splice(runIdx()+1,0,c);
  G.drill=c; resetEditor(); touch(); saveNow(); closeModal(); renderAll(); toast(`Added “${c.name}” to ${G.plan.name}`); }

/* ---- report ---- */
const EX_WHY=['Doesn\'t work as drawn','Wrong age group','Copied from someone else','Not appropriate','Spam'];
function exReport(){ const x=EXS.cur; if(!x) return;
  openModal(`<h3>⚑ Report this drill</h3><p class="note" style="margin-top:0">“${esc(x.d.n)}”. What's wrong with it? Drills that several coaches report are hidden until we look.</p>
   <div class="tagrow" id="exWhy">${EX_WHY.map((t,i)=>`<button class="tag${i?'':' on'}" data-act="exWhy">${esc(t)}</button>`).join('')}</div>
   <p class="note" id="exRMsg" role="status"></p>
   <div class="row"><button class="btn" data-act="exView" data-id="${esc(x.id)}">Cancel</button><button class="btn pri" data-act="exReportGo">Send report</button></div>`); }
async function exReportGo(b){ const x=EXS.cur, api=EXS.list&&EXS.list.api, why=($('#exWhy .tag.on')||{}).textContent||'';
  if(!x) return; if(!api){ $('#exRMsg').textContent='Reports are not switched on yet.'; return; }
  b.disabled=true; $('#exRMsg').textContent='Sending…';
  try{ const r=await fetch(api.replace(/\/+$/,'')+'/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sport:SPORT.id,id:x.id,why})}); const j=await r.json().catch(()=>({}));
    if(!r.ok||!j.ok) throw new Error(j.say||'');
    exPut(EX_KEY+'.reported',[...exReported(),x.id].slice(-200)); closeModal(); toast('Thanks. We\'ll take a look.'); }
  catch(e){ b.disabled=false; $('#exRMsg').textContent=e.message||'Could not send the report. Check the internet connection.'; } }

/* ---- share a drill to the exchange ---- */
export function exSend(){ closeMenu(); const d=G.drill;
  if(!d||(!d.objects.length&&!d.lines.length)){ toast('Draw the drill first, then share it'); return; }
  const me=exGet(EX_ME,{}), sk=exSkills(), libE=d.libId&&G.db.library.find(x=>x.id===d.libId), had=new Set(libE?libE.tags:[]);
  openModal(`<div class="exForm"><h3>🌐 Share to the drill exchange</h3>
   <p class="note" style="margin-top:0">Every coach will be able to see and copy this drill, free. Your plans, roster and player names are not shared.</p>
   <div class="exPrev">${drillSVG(d,'exsend',0)}<div><b>${esc(d.name)}</b><br><small class="note">${+d.minutes||0} min · ${EX_AREA[d.view]||''}</small></div></div>
   <label class="fld">Drill name<input id="exN" value="${esc(d.name)}" maxlength="60"></label>
   <label class="fld">What it teaches and how to run it<textarea id="exT" rows="3" maxlength="1500">${esc(d.notes||'')}</textarea></label>
   <div class="mlab">Age groups</div><div class="tagrow" id="exAgesT">${EX_AGES.map(a=>`<button class="tag${had.has(a)?' on':''}" data-act="tagToggle" data-v="${a}">${a}</button>`).join('')}</div>
   <div class="mlab">Skills</div><div class="tagrow" id="exTagsT">${sk.map(a=>`<button class="tag${had.has(a)?' on':''}" data-act="tagToggle" data-v="${esc(a)}">${esc(a)}</button>`).join('')}</div>
   <label class="fld">Your name, as coaches will see it <span class="note">(optional)</span><input id="exBy" maxlength="40" placeholder="Coach Kim S." value="${esc(me.by||'')}"></label>
   <label class="fld">Team or club <span class="note">(optional)</span><input id="exTeam" maxlength="40" placeholder="Northside 12U" value="${esc(me.team||'')}"></label>
   <input id="exHp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">
   <label class="exCheck"><input type="checkbox" id="exOwn"><span>This is my own drill (or a common drill I drew myself), and it's OK to list it for free with the name above.</span></label>
   <div class="exBox">It goes live in the exchange right away. Please no web links, email addresses or players' names.</div>
   <p class="note" id="exSMsg" role="status"></p>
   <div class="row"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" data-act="exSendGo">Share</button></div></div>`); }
async function exSendGo(b){ const msg=$('#exSMsg'), say=t=>{ msg.textContent=t; };
  if(!$('#exOwn').checked){ say('Please tick the box to confirm the drill is yours to share.'); return; }
  const name=$('#exN').value.trim(), notes=$('#exT').value.trim();
  if(!name){ say('Give the drill a name.'); return; }
  if(/(https?:|www\.|@[a-z0-9-]+\.)/i.test(name+' '+notes+' '+$('#exBy').value+' '+$('#exTeam').value)){ say('Please take out web links and email addresses.'); return; }
  b.disabled=true; say('Checking the exchange…');
  let list=EXS.list; try{ list=await exLoad(true); }catch(e){}
  const api=list&&list.api;
  if(!api){ b.disabled=false; say('Sharing is not switched on yet. Please try again soon.'); return; }
  const d=clone(G.drill); d.name=name; d.notes=notes;
  const me={by:$('#exBy').value.trim(),team:$('#exTeam').value.trim()}; exPut(EX_ME,me);
  const body={sport:SPORT.id,d:packDrill(d),ages:[...document.querySelectorAll('#exAgesT .tag.on')].map(x=>x.dataset.v),tags:[...document.querySelectorAll('#exTagsT .tag.on')].map(x=>x.dataset.v),...me,own:true,hp:$('#exHp').value};
  say('Sharing…');
  try{ const r=await fetch(api.replace(/\/+$/,'')+'/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}); const j=await r.json().catch(()=>({}));
    if(!r.ok||!j.ok) throw new Error(j.say||'');
    exPut(EX_KEY+'.mine',[...new Set([...exMine(),j.id])].slice(-500));
    if(!j.dup){ const pend=exGet(EX_KEY+'.pending',[]); pend.unshift({id:j.id,at:Date.now(),added:new Date().toISOString().slice(0,10),ages:body.ages,tags:body.tags,by:me.by,team:me.team,d:body.d}); exPut(EX_KEY+'.pending',pend.slice(0,20)); }
    openModal(`<h3>✅ Shared</h3><p>${j.dup?`“${esc(name)}” was already in the exchange.`:`Thanks! “${esc(name)}” is in the exchange now${me.by?', with your name':''}.`}</p>
     <ul class="exSteps"><li>Every coach can find it in 📚 Library → 🌐 Exchange (it can take a minute or two to show up on other devices).</li><li>Your own copy stays in your plan as it is.</li></ul>
     <div class="row"><button class="btn" data-act="exTab" data-v="ex">See the exchange</button><button class="btn pri" data-act="closeModal">Done</button></div>`); }
  catch(e){ b.disabled=false; say(e.message||'Could not share just now. Check the internet connection and try again.'); } }

/* ---- admin: unlist, keep, ⭐ pick, publish (a GitHub token on this device) ---- */
function exGh(token){ const base=`https://api.github.com/repos/${EX_REPO.owner}/${EX_REPO.repo}`;
  const call=async(path,method='GET',body)=>{ const r=await fetch(base+path,{method,cache:'no-store',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
    const j=r.status===204?{}:await r.json().catch(()=>({})); if(!r.ok){ const e=new Error('GitHub '+r.status); e.status=r.status; throw e; } return j; };
  const dec=b=>new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g,'')),c=>c.charCodeAt(0)));
  const enc=s=>{ const u=new TextEncoder().encode(s); let t=''; for(let i=0;i<u.length;i+=0x8000) t+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000)); return btoa(t); };
  return { async read(path=EX_PATH){ const m=await call(`/contents/${path}?ref=${EX_REPO.branch}`); const text=m.content?dec(m.content):dec((await call(`/git/blobs/${m.sha}`)).content); return {sha:m.sha,text}; },
    write:(path,text,sha,message)=>call(`/contents/${path}`,'PUT',{message,branch:EX_REPO.branch,content:enc(text),...(sha?{sha}:{})}),
    list:path=>call(`/contents/${path}?ref=${EX_REPO.branch}`).catch(e=>{ if(e.status===404) return []; throw e; }),
    del:(path,sha,message)=>call(`/contents/${path}`,'DELETE',{message,sha,branch:EX_REPO.branch}) }; }
const exTokMsg=e=>e.status===401?'GitHub turned down the token. It may have expired: make a new one.':e.status===403?'The token can\'t write to centerlinesports/platform. It needs Contents: Read and write on that repository.':e.status===404?'GitHub can\'t see centerlinesports/platform with this token.':'Could not reach GitHub. Check the internet connection.';
function exAdmin(){ const tok=exGet(EX_ADMIN,'');
  if(!tok){ openModal(`<h3>🔑 Exchange admin</h3><p class="note" style="margin-top:0">Only for whoever looks after the drill exchange. On GitHub, make a fine-grained token with access to <b>centerlinesports/platform</b> and <b>Contents: Read and write</b>, then paste it here. It stays on this device only.</p>
    <label class="fld">GitHub token<input id="exTok" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></label><p class="note" id="exTokMsg" role="status"></p>
    <div class="row"><button class="btn" data-act="exTab" data-v="ex">Back</button><button class="btn pri" data-act="exAdmTok">Check and save</button></div>`); return; }
  if(!EXS.adm) EXS.adm={unlist:[],keep:[],pick:{},api:null};
  const a=EXS.adm, all=((EXS.list&&EXS.list.drills)||[]).filter(x=>x&&x.id&&x.d);
  const row=(x,acts)=>`<div class="exAdm">${exSvg(x)}<div class="li"><b>${esc(x.d.n)}${(a.pick[x.id]??x.pick)?'<span class="exBadge pick">⭐ PICK</span>':''}${x.hidden?'<span class="exBadge rep">HIDDEN</span>':x.reports?`<span class="exBadge rep">${x.reports} REPORT${x.reports>1?'S':''}</span>`:''}${a.unlist.includes(x.id)?'<span class="exBadge rep">UNLIST</span>':''}</b><small>${exBy(x)}${x.added?' · '+fmtDate(x.added):''}${x.why&&x.why.length?' · “'+esc(x.why[x.why.length-1])+'”':''}</small></div><div class="la">${acts}</div></div>`;
  const btnPick=x=>`<button class="btn" data-act="exAdmPick" data-id="${esc(x.id)}">${(a.pick[x.id]??x.pick)?'Unpick':'⭐ Pick'}</button>`;
  const btnUn=x=>a.unlist.includes(x.id)?`<button class="btn" data-act="exAdmUndo" data-id="${esc(x.id)}">Undo</button>`:`<button class="btn danger" data-act="exAdmUnlist" data-id="${esc(x.id)}">Unlist</button>`;
  const flagged=all.filter(x=>x.hidden||x.reports), rest=all.filter(x=>!x.hidden&&!x.reports), n=a.unlist.length+a.keep.length+Object.keys(a.pick).length+(a.api!=null?1:0);
  openModal(`<div class="shead" style="margin-bottom:8px"><h3>🔑 Exchange admin</h3><button class="btn" data-act="closeModal">Close</button></div>
   <div class="exSec">Reported (${flagged.length})</div>${flagged.length?flagged.map(x=>row(x,(a.keep.includes(x.id)?'<button class="btn" disabled>Kept</button>':`<button class="btn" data-act="exAdmKeep" data-id="${esc(x.id)}">Keep</button>`)+btnUn(x))).join(''):'<p class="note">No reports.</p>'}
   <div class="exSec">Listed (${rest.length})</div>${rest.length?rest.map(x=>row(x,btnPick(x)+btnUn(x))).join(''):'<p class="note">No drills yet.</p>'}
   <div class="exSec">Relay</div><label class="fld">Worker address (where apps send shared drills)<input id="exApi" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://drill-exchange.….workers.dev" value="${esc(a.api??(EXS.list&&EXS.list.api)??'')}"></label>
   <p class="note" id="exPubMsg" role="status"></p>
   <div class="exPub"><div class="row"><button class="btn danger" data-act="exAdmForget">Forget token</button><button class="btn pri" data-act="exPublish"${n?'':' disabled'}>Publish ${n||''} change${n===1?'':'s'}</button></div></div>`);
  modal.querySelector('.mcard').classList.add('wide');
  $('#exApi').addEventListener('change',e=>{ const v=e.target.value.trim(); a.api=v===((EXS.list&&EXS.list.api)||'')?null:v; exAdmin(); }); }
async function exAdmTok(b){ const t=$('#exTok').value.trim(), m=$('#exTokMsg'); if(!t){ m.textContent='Paste the token first.'; return; }
  b.disabled=true; m.textContent='Checking…';
  try{ await exGh(t).read(); exPut(EX_ADMIN,t); await exLoad(true).catch(()=>{}); exAdmin(); toast('This device can now look after the exchange'); }
  catch(e){ b.disabled=false; m.textContent=exTokMsg(e); } }
// Read the newest list from GitHub, back it up, apply this device's changes, write it.
async function exPublish(b){ const a=EXS.adm, gh=exGh(exGet(EX_ADMIN,'')), m=$('#exPubMsg'), say=t=>{ if(m) m.textContent=t; };
  b.disabled=true;
  try{
    for(let i=0;i<3;i++){
      say('Reading the list…'); const cur=await gh.read(); const list=JSON.parse(cur.text);
      if(!exValid(list)) throw new Error('The list on GitHub is damaged; nothing was changed.');
      const stamp=new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
      say('Saving a backup…'); await gh.write(`${EX_BACKUPS}/${SPORT.id}-${stamp}${i?'-'+i:''}.json`,cur.text,null,`Drill exchange (${SPORT.id}): backup before publish`);
      list.drills=list.drills.filter(x=>!a.unlist.includes(x.id));
      for(const x of list.drills){ if(a.keep.includes(x.id)){ x.kept=true; delete x.hidden; x.reports=0; delete x.why; } if(a.pick[x.id]!=null){ if(a.pick[x.id]) x.pick=true; else delete x.pick; } }
      if(a.api!=null) list.api=a.api;
      list.updated=new Date().toISOString();
      say('Publishing…');
      try{ await gh.write(EX_PATH,JSON.stringify(list,null,1)+'\n',cur.sha,`Drill exchange (${SPORT.id}): admin changes`); }
      catch(e){ if(e.status===409||e.status===422) continue; throw e; }
      try{ const old=(await gh.list(EX_BACKUPS)).filter(x=>x.name.startsWith(SPORT.id+'-')).sort((p,q)=>q.name.localeCompare(p.name)).slice(EX_KEEP); for(const f of old) await gh.del(f.path,f.sha,'Drill exchange: remove old backup'); }catch(e){ /* old backups stay */ }
      EXS.list=list; EXS.fetched=Date.now(); exPut(EX_KEY+'.list',list); EXS.adm=null; EXS.svg.clear(); EXS.drills.clear();
      exAdmin(); toast('Published. Coaches get it the next time they open the exchange.'); return; }
    throw new Error('The list kept changing while publishing. Try again.'); }
  catch(e){ b.disabled=false; say(e.status?exTokMsg(e):e.message||'Could not publish.'); } }
function exAdmSet(kind,id){ const a=EXS.adm; if(!a) return;
  if(kind==='unlist'){ if(!a.unlist.includes(id)) a.unlist.push(id); a.keep=a.keep.filter(x=>x!==id); }
  else if(kind==='undo') a.unlist=a.unlist.filter(x=>x!==id);
  else if(kind==='keep'){ if(!a.keep.includes(id)) a.keep.push(id); a.unlist=a.unlist.filter(x=>x!==id); }
  else if(kind==='pick'){ const x=EXS.list.drills.find(e=>e.id===id); const now=a.pick[id]??!!(x&&x.pick); a.pick[id]=!now; if(x&&!!x.pick===a.pick[id]) delete a.pick[id]; }
  const sc=$('.mcard')?$('.mcard').scrollTop:0; exAdmin(); const mc=$('.mcard'); if(mc) mc.scrollTop=sc; }

/* ---- wiring: actions, the library button, ⋯ → Share a drill, the drill's screen ---- */
Object.assign(ACT,{
  library:()=>exMineTab(),
  exTab:b=>b.dataset.v==='mine'?exMineTab():exBrowse(),
  exOpen:()=>{ closeMenu(); exBrowse(); }, exSend, exSendGo,
  exView:b=>exView(b.dataset.id), exMore:()=>{ EXS.shown+=EX_PAGE; exRenderList(); },
  exReload:()=>{ $('#exCount').textContent='Loading…'; exLoad(true).then(()=>exRenderList(),()=>exRenderList(true)); },
  exAdd:()=>exInto('cur'), exLib:()=>exInto('lib'), exNewPlan:()=>exInto('plan'),
  exReport, exReportGo, exWhy:b=>b.parentNode.querySelectorAll('.tag').forEach(t=>t.classList.toggle('on',t===b)),
  exAdmin:()=>{ exLoad(true).catch(()=>{}).then(exAdmin); }, exAdmTok, exPublish,
  exAdmForget:()=>{ if(!confirm('Forget the exchange admin token on this device?')) return; try{ localStorage.removeItem(EX_ADMIN); }catch(e){} EXS.adm=null; exBrowse(); },
  exAdmUnlist:b=>exAdmSet('unlist',b.dataset.id), exAdmUndo:b=>exAdmSet('undo',b.dataset.id), exAdmKeep:b=>exAdmSet('keep',b.dataset.id), exAdmPick:b=>exAdmSet('pick',b.dataset.id)});
{ const share=MENU_SUBS.share[2]; MENU_SUBS.share[2]=()=>[['exOpen','🌐','Drill exchange','Drills other coaches shared'],...(G.editMode?[['exSend','📤','Share to the exchange','Let every coach copy this drill']]:[]),...share()]; }
(function exBtn(){ const lib=document.querySelector('#drawer [data-act="libSave"]'); if(lib&&!document.querySelector('#drawer [data-act="exSend"]')) lib.insertAdjacentHTML('afterend',`<button class="sm" data-act="exSend">🌐 Share to exchange</button>`); })();
{ const css=document.createElement('style'); css.textContent=`
.exTabs{display:flex;gap:4px;background:#f1f5f9;border-radius:10px;padding:3px;margin:0 0 10px}
.exTabs button{flex:1;border:0;background:none;padding:8px 4px;border-radius:8px;font-weight:700;font-size:14px;color:#475569}
.exTabs button.on{background:#fff;color:#1e3a8a;box-shadow:0 1px 3px rgba(0,0,0,.15)}
.exIntro{font-size:13px;color:var(--muted);margin:-2px 0 8px}
.exFil{display:flex;gap:6px;margin:0 0 6px;flex-wrap:wrap}
.exFil select{border:1px solid #cbd5e1;border-radius:8px;padding:6px 8px;background:#fff;font-size:13px;font-weight:600;color:#334155;flex:1 1 90px;min-width:0}
.exCount{margin:2px 0 8px}
.exGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
.exCard{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#fff;text-align:left;padding:0;display:flex;flex-direction:column;cursor:pointer;font:inherit;color:inherit}
.exCard svg{width:100%;height:auto;display:block;background:#fff;border-bottom:1px solid var(--line)}
.exCard .ci{padding:8px 10px 10px}
.exCard b{display:block;font-size:15px;line-height:1.25}
.exCard small{display:block;color:var(--muted);font-size:12px;margin-top:2px}
.exCard .tagrow{margin:6px 0 0}
.exPick{display:inline-block;background:#fef3c7;color:#92400e;border-radius:10px;padding:1px 7px;font-size:11px;font-weight:700;margin-left:4px;vertical-align:1px}
.exYours{background:#dbeafe;color:#1e3a8a}
@media (max-width:520px){.exGrid{grid-template-columns:1fr 1fr;gap:8px}.exCard b{font-size:13.5px}.exCard .tagrow{display:none}.exCard .ci{padding:6px 8px 8px}}
.exEmpty{border:1px dashed #cbd5e1;border-radius:12px;padding:18px;text-align:center;color:#475569;font-size:14px}
.exBig{border:1px solid var(--line);border-radius:10px;overflow:hidden;margin:0 0 8px;background:#fff}
.exBig svg{width:100%;height:auto;max-height:50vh;display:block;margin:0 auto}
.exMeta{font-size:13px;color:var(--muted);margin:2px 0 6px}
.exNotes{white-space:pre-wrap;margin:6px 0 10px;font-size:14px}
.exActs{display:flex;flex-wrap:wrap;gap:6px}.exActs .btn{flex:1 1 auto}
.exLink{background:none;border:0;color:var(--muted);font-size:12.5px;text-decoration:underline;padding:6px 0;font-weight:600}
.exIntro .exLink{color:var(--accent);padding:0;font-size:13px}
.exFoot{text-align:center;margin:10px 0 0;color:var(--muted);font-size:12.5px}
.exForm .fld textarea{min-height:70px}
.exPrev{display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:8px;margin:4px 0 8px}
.exPrev svg{width:110px;height:auto;flex:0 0 auto}
.exCheck{display:flex;gap:8px;align-items:flex-start;font-size:13px;margin:10px 0;color:#334155}
.exCheck input{margin-top:2px;width:18px;height:18px;flex:0 0 auto}
.exBox{background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:8px 10px;font-size:13px;color:#0c4a6e;margin:8px 0}
.exSteps{margin:6px 0 4px;padding-left:20px;font-size:13.5px}.exSteps li{margin:4px 0}
.exAdm{border:1px solid var(--line);border-radius:10px;margin:6px 0;display:flex;gap:8px;align-items:center;padding:6px 8px}
.exAdm svg{width:84px;height:auto;flex:0 0 auto}
.exAdm .li{flex:1;min-width:0}.exAdm .li b{display:block;font-size:14px}.exAdm .li small{color:var(--muted);font-size:12px}
.exAdm .la{display:flex;flex-direction:column;gap:4px;flex:0 0 auto}.exAdm .la .btn{height:30px;padding:0 8px;font-size:12.5px}
@media (max-width:520px){.exAdm svg{width:58px}.exAdm{gap:6px;padding:6px}.exAdm .la .btn{padding:0 7px}}
.exSec{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#64748b;margin:12px 0 2px}
.exBadge{display:inline-block;border-radius:8px;padding:0 6px;font-size:10.5px;font-weight:800;margin-left:4px;vertical-align:1px}
.exBadge.rep{background:#fee2e2;color:#991b1b}.exBadge.pick{background:#fef3c7;color:#92400e}
.exPub{position:sticky;bottom:-14px;background:#fff;padding:8px 0 4px;border-top:1px solid var(--line);margin-top:8px}
`; document.head.appendChild(css); }
