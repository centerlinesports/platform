// Share a drill, or a whole practice plan, by link. The data rides in the link's #hash
// (deflate + base64url), so no server or account is involved and the link opens in any browser.
import { G } from './g.js';
import { checkTeamHash } from './parents.js';
import { drillExtra, newDrill, newPlan, normDrill, setDrillExtra, surfBase } from './data.js';
import { cleanPacked } from './drillclean.js';
import { drillSVG } from './draw.js';
import { resetEditor } from './files.js';
import { GUIDE, closeMenu, closeModal, openModal } from './menu.js';
import { modal } from './state.js';
import { renderAll } from './render.js';
import { runIdx } from './run.js';
import { SPORT } from 'sport/sport.js';
import { saveNow, touch } from './storage.js';
import { $, R1, clone, esc, sumMin, toast, uid } from './util.js';
import { animPlay } from './anim.js';
import { sendHelpLink } from './guides.js';

/* ================= share a drill by link ================= */
export const LIVE_URL=`https://centerlinesports.app/${SPORT.id}/${SPORT.id}.html`;
export const b64u={ enc:u8=>{ let s=''; for(let i=0;i<u8.length;i+=0x8000) s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000)); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); },
  dec:t=>{ const s=atob(t.replace(/-/g,'+').replace(/_/g,'/')); const u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i); return u; } };
export async function pipeBytes(u8,stream){ return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer()); }
// The sport pack's own drill keys (football: fieldSize), only the ones that are set.
const packExtra=d=>{ const x=Object.fromEntries(Object.entries(drillExtra(d)).filter(([,v])=>v!=null)); return Object.keys(x).length?x:undefined; };
// withCalls: the drill's make-the-call questions ride along too (Hockey Officiating; the pack has the hooks packCalls and unpackCalls).
export function packDrill(d,withCalls){ const qs=withCalls===true&&G.hooks.packCalls&&G.hooks.packCalls(d)||undefined; // short keys keep the link small; ids are rebuilt on open
  d=surfBase(d); // always in the sport's standard surface size (data.js), so any device can fit it
  const ix={}; d.objects.forEach((o,i)=>ix[o.id]=i);
  return {...(qs?{qs}:{}),n:d.name,m:+d.minutes||0,t:d.notes||'',v:d.view,k:d.nets!==false?1:0,cp:d.captions&&Object.keys(d.captions).length?d.captions:undefined,vu:d.video||undefined,st:d.stations&&d.stations.n?d.stations:undefined,x:packExtra(d),
    o:d.objects.map(o=>{ const q={...o}; delete q.id; delete q.rid; delete q.pname; delete q.jersey; return q; }),
    l:d.lines.map(l=>{ const q={k:l.kind,c:l.color,s:l.step,p:l.points.map(p=>[R1(p.x),R1(p.y)])}; if(l.stop) q.x=1; if(l.end) q.e=l.end; if(+l.delay) q.dl=+l.delay; if(l.speed&&l.speed!==1) q.sp=l.speed; if(l.width&&l.width!==1) q.w=l.width; if(l.snd) q.sn=l.snd; if(l.actor&&ix[l.actor]!=null) q.a=ix[l.actor]; if(l.solid) q.solid=true; if(+l.op) q.op=+l.op; return q; })}; }
// Drills from links and the exchange come from other people: cleanPacked keeps only safe values.
export function unpackDrill(raw){ const p=cleanPacked(raw); if(!p) throw new Error('not a drill'); const d=newDrill(p.n||'Shared drill'); d.minutes=+p.m||0; d.notes=p.t||''; d.view=p.v||'full'; d.nets=p.k!==0; d.captions=p.cp||{}; d.stations=p.st||{n:0}; setDrillExtra(d,p.x); if(typeof raw.vu==='string'&&/^https:\/\/[^\s<>"'`]+$/.test(raw.vu)) d.video=raw.vu.slice(0,500);
  d.objects=(p.o||[]).map(o=>({...o,id:uid()}));
  d.lines=(p.l||[]).map(q=>({id:uid(),kind:q.k,color:q.c,step:q.s||1,stop:!!q.x,end:q.e||'',width:q.w||1,delay:q.dl||0,speed:q.sp||1,...(q.solid?{solid:true}:{}),...(q.op?{op:q.op}:{}),...(q.sn?{snd:q.sn}:{}),actor:q.a!=null&&d.objects[q.a]?d.objects[q.a].id:null,points:(q.p||[]).map(([x,y])=>({x,y}))}));
  if(raw.qs&&G.hooks.unpackCalls){ const c=G.hooks.unpackCalls(raw.qs,d); if(c.length) d.calls=c; }
  return normDrill(d); }
// Pack a value into a link code: 'z' + deflate-raw + base64url, or 'j' + plain JSON where
// the browser has no CompressionStream (Safari before 16.4).
export async function linkCode(obj){
  const json=new TextEncoder().encode(JSON.stringify(obj));
  try{ if(!window.CompressionStream) throw 0; return 'z'+b64u.enc(await pipeBytes(json,new CompressionStream('deflate-raw'))); }catch(e){ return 'j'+b64u.enc(json); } }
export async function readLinkCode(code){
  let bytes=b64u.dec(code.slice(1)); if(code[0]==='z') bytes=await pipeBytes(bytes,new DecompressionStream('deflate-raw'));
  return JSON.parse(new TextDecoder().decode(bytes)); }
const linkBase=()=>(/^https?:$/.test(location.protocol)?location.origin+location.pathname:LIVE_URL)+(G.linkQ||''); // linkQ: a pack's second page (hockey's ?officials)
export async function drillLink(d,withCalls){ return linkBase()+'#drill='+await linkCode(packDrill(d,withCalls)); }
export async function readDrillCode(text){
  const m=/drill=([zj][A-Za-z0-9_-]+)/.exec(text||''); if(!m) return null;
  return unpackDrill(await readLinkCode(m[1])); }
// A plan link: the plan's name and its drills (each packed as in a drill link). It leaves out
// the date, start time, attendance, groups, roster names and logo: those stay on this device.
export const packPlan=(p,withCalls)=>({n:p.name,d:p.drills.map(d=>packDrill(d,withCalls))});
export function unpackPlan(q){ const p=newPlan(String(q.n||'Shared practice').slice(0,80)); p.drills=(Array.isArray(q.d)?q.d:[]).slice(0,40).map(unpackDrill); if(!p.drills.length) p.drills=[newDrill('Drill 1')]; return p; }
export async function planLink(p,withCalls){ return linkBase()+'#plan='+await linkCode(packPlan(p,withCalls)); }
export async function readPlanCode(text){
  const m=/plan=([zj][A-Za-z0-9_-]+)/.exec(text||''); if(!m) return null;
  return unpackPlan(await readLinkCode(m[1])); }
function shareModal(url,title,what,withCalls){
  if(matchMedia('(pointer:coarse)').matches&&navigator.share){ navigator.share({title,text:title,url}).catch(e=>{ if(!e||e.name!=='AbortError') shareBox(url,what,withCalls); }); return; }
  shareBox(url,what,withCalls); }
function shareBox(url,what,withCalls){
  openModal(`<h3>🔗 Share this ${what}</h3><p class="note" style="margin-top:0">${what==='plan'?'Anyone who opens this link sees the whole practice, can play every drill in any browser, and can save a copy to their own plans. No account needed. It holds the drills, minutes and notes only, not your roster names, attendance, logo or other plans.':'Anyone who opens this link sees the drill and can save it to their own plans. It holds the drill only, not your logo or other plans.'}${withCalls?' The 🙋 Make the call questions go with it.':''}</p>
   <textarea id="shareUrl" readonly rows="4" style="width:100%;font-size:13px;border:1px solid #cbd5e1;border-radius:8px;padding:8px">${esc(url)}</textarea>
   <p class="note">${url.length.toLocaleString()} characters${url.length>8000?'. Long links work in texts and email; a few chat apps cut them, so send it by text or email if it doesn’t open':''}</p>${what==='plan'?`<p style="margin:0 0 4px">${sendHelpLink()}</p>`:''}<div class="row"><button class="btn" data-act="closeModal">Close</button><button class="btn pri" data-act="copyShare">Copy link</button></div>`);
  $('#shareUrl').select(); }
export async function shareDrill(){
  if(hasCalls([G.drill])){ askCalls('drill'); return; }
  shareNow('drill',false); }
async function shareNow(what,withCalls){ const d=G.drill, p=G.plan;
  if(what==='plan'){ let url; try{ url=await planLink(p,withCalls); }catch(e){ toast('Could not make a link'); return; } shareModal(url,`${SPORT.name} practice: ${p.name}`,'plan',withCalls); return; }
  let url; try{ url=await drillLink(d,withCalls); }catch(e){ toast('Could not make a link'); return; }
  shareModal(url,`${SPORT.name} drill: ${d.name}`,'drill',withCalls); }
export async function sharePlan(){
  if(hasCalls(G.plan.drills)){ askCalls('plan'); return; }
  shareNow('plan',false); }
// Drills with make-the-call questions: whether they go along is asked each time.
export const hasCalls=ds=>!!G.hooks.packCalls&&ds.some(d=>G.hooks.packCalls(d));
function askCalls(what){ closeMenu(); openModal(`<h3>🔗 Share this ${what}</h3><p class="note" style="margin-top:0">Send the 🙋 Make the call questions with it?</p><div class="plist">
   <button class="btn" data-act="shareCalls" data-v="1" data-what="${what}"><b>🙋 With the questions</b><span>It stops and asks for the call, and 👁 Show me the call works.</span></button>
   <button class="btn" data-act="shareCalls" data-v="0" data-what="${what}"><b>▶︎ Only the ${what}</b><span>It plays through without asking.</span></button></div><div class="row"><button class="btn" data-act="closeModal">Cancel</button></div>`); }
export function shareCalls(b){ closeModal(); shareNow(b.dataset.what,b.dataset.v==='1'); }
export async function showSharedDrill(d){
  G.pendingShared=d;
  openModal(`<h3>Shared drill</h3><div style="border:1px solid var(--line);border-radius:10px;overflow:hidden;margin-bottom:8px">${drillSVG(d,'share',0)}</div>
   <b style="font-size:16px">${esc(d.name)}</b> <span class="note">${+d.minutes||0} min</span>${d.notes?`<p style="white-space:pre-wrap;margin:6px 0">${esc(d.notes)}</p>`:''}
   <div class="row">${G.editMode?`<button class="btn" data-act="sharedLib">📚 Add to library</button><button class="btn" data-act="sharedPlan">New plan</button><button class="btn pri" data-act="sharedAdd">＋ Add to “${esc(G.plan.name)}”</button>`:`<button class="btn pri" data-act="closeModal">Close</button>`}</div>`); }
G.pendingShared=null;
export function sharedInto(where){ const d=G.pendingShared; if(!d) return; G.pendingShared=null;
  if(where==='lib'){ G.db.library.push({id:uid(),tags:['Shared'],saved:Date.now(),drill:clone(d)}); saveNow(); closeModal(); toast('Added to your drill library'); return; }
  if(where==='plan'){ const p=newPlan(d.name); p.drills=[d]; G.db.plans.push(p); G.plan=p; }
  else G.plan.drills.splice(runIdx()+1,0,d);
  G.drill=d; resetEditor(); touch(); saveNow(); closeModal(); renderAll(); toast(`Added “${d.name}”`); }
// A shared plan opens as a preview first. "Open and play" adds it to this device's plans as
// a shared copy (p.shared) with a bar to keep or remove it (drawn by aiRenderDraft in ai.js),
// opens the first drill and plays it.
G.pendingPlan=null; G.sharedPlanDraft=null; // {id, prevId} while a just-opened shared plan shows its bar
export function showSharedPlan(p){
  G.pendingPlan=p; const n=p.drills.length, ed=G.editMode;
  openModal(`<h3>🔗 Shared practice plan</h3><b style="font-size:17px">${esc(p.name)}</b> <span class="note">${n} drill${n>1?'s':''} · ${sumMin(p)} min</span>
   <div class="shplan">${p.drills.map((d,i)=>`<div class="shrow">${drillSVG(d,'sp'+i,0)}<div><b>${i+1}. ${esc(d.name)}</b><small>${+d.minutes||0} min${d.lines.length?'':' · outline'}</small></div></div>`).join('')}</div>
   <p class="note" style="margin:6px 0 0">${ed?'Open it to play every drill. It is saved on this device as a copy you can keep, change or remove.':'Editing is locked on this device, so it can’t be added here.'}</p>
   <div class="row">${ed?`<button class="btn" data-act="closeModal">Not now</button><button class="btn pri" data-act="sharedPlanOpen">▶︎ Open and play</button>`:`<button class="btn pri" data-act="closeModal">Close</button>`}</div>`);
  modal.querySelector('.mcard').classList.add('wide'); }
export function sharedPlanOpen(){ const p=G.pendingPlan; if(!p||!G.editMode) return; G.pendingPlan=null;
  p.shared=true; G.db.plans.push(p); G.sharedPlanDraft={id:p.id,prevId:G.plan.id}; G.aiPlanDraft=null; G.aiDraft=null;
  G.plan=p; G.drill=p.drills[0]; resetEditor(); touch(); saveNow(); closeModal(); renderAll();
  toast(`Opened “${p.name}”: ${p.drills.length} drills, ${sumMin(p)} min`);
  setTimeout(()=>{ if(G.drill===p.drills[0]&&G.drill.lines.length&&!G.A) animPlay(); },600); }
export function sharedPlanKeep(){ const p=G.sharedPlanDraft&&G.db.plans.find(x=>x.id===G.sharedPlanDraft.id); if(p){ delete p.shared; touch(); saveNow(); } G.sharedPlanDraft=null; renderAll(); toast('Saved to your plans'); }
export function sharedPlanRemove(){ const a=G.sharedPlanDraft; G.sharedPlanDraft=null; const p=a&&G.db.plans.find(x=>x.id===a.id);
  if(p){ G.db.plans=G.db.plans.filter(x=>x!==p); if(!G.db.plans.length) G.db.plans.push(newPlan()); G.plan=G.db.plans.find(x=>x.id===a.prevId)||G.db.plans[0]; G.drill=G.plan.drills[0]; resetEditor(); saveNow(); }
  renderAll(); toast('Shared plan removed'); }
export async function checkHashDrill(){
  const h=location.hash; if(/#teamg?=/.test(h)){ checkTeamHash(h); return; } // 👪 team page: keep the link so families can bookmark it (parents.js)
  if(!/(drill|plan)=/.test(h)) return; history.replaceState(null,'',location.pathname+location.search);
  try{ const p=/plan=/.test(h)&&await readPlanCode(h); if(p){ showSharedPlan(p); return; } const d=await readDrillCode(h); if(d) showSharedDrill(d); }catch(e){ toast('That link is damaged or incomplete'); } }
export function openPasteLink(){
  openModal(`<h3>🔗 Open a shared link</h3><p class="note" style="margin-top:0">Paste a drill or plan link someone sent you. Handy on iPhone and iPad, where links open in Safari instead of the Home Screen app.</p>
   <textarea id="pasteUrl" rows="4" style="width:100%;font-size:13px;border:1px solid #cbd5e1;border-radius:8px;padding:8px" placeholder="https://…#plan=… or #drill=…"></textarea>
   <div class="row"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" data-act="pasteGo">Open</button></div>`);
  setTimeout(()=>{ const t=$('#pasteUrl'); if(t) t.focus(); },50); }
export async function pasteLinkGo(){ const t=$('#pasteUrl').value;
  try{ const p=await readPlanCode(t); if(p){ showSharedPlan(p); return; } const d=await readDrillCode(t); if(!d){ toast('That is not a drill or plan link'); return; } showSharedDrill(d); }catch(e){ toast('That link is damaged or incomplete'); } }
// 💬 Drills from the Claude app: a free Claude skill (tools/claude-skill/) makes a drill or a
// practice in the Claude app and answers with a #drill= / #plan= link that opens here. This
// window only explains it and links the download; nothing in the app talks to Claude.
export const SKILL_ZIP='https://centerlinesports.app/tools/claude-skill/centerline-drill-links.zip';
export const SKILL_GUIDE='#-make-drills-right-in-the-claude-app-no-planner-open-no-key';
export function openClaudeLinks(){ closeMenu();
  openModal(`<h3>💬 Drills from the Claude app</h3><p class="note" style="margin-top:0">Ask Claude (the app or claude.ai) for a drill or a whole practice in your own words, or send it a photo of a whiteboard. It answers with a <b>▶ link</b>: tap it and the drill opens here, drawn and ready to play. No key and no copy and paste. It uses your own Claude plan.</p>
   <div class="mlab">Set it up once, on a computer at claude.ai</div>
   <ol class="clsteps"><li><b>Download the skill</b> (button below). Don’t unzip it.</li><li>In Claude, turn on <b>Settings → Capabilities → Code execution</b>.</li><li>Click <b>Plugins → Add → Upload plugin</b> (or <b>Customize → Skills → Upload a skill</b>) and pick the zip.</li></ol>
   <div class="mlab">Then, in any Claude chat</div>
   <p class="clask">“Make me a U12 2-on-1 ${esc(SPORT.name.toLowerCase())} drill”</p>
   <p class="note">On iPhone or iPad with this app on the Home Screen, links open in Safari. Copy the link, then here tap ⋯ → 🔗 Share → 📥 Open a shared link…</p>
   <div class="row clrow"><a class="btn" href="${GUIDE}${SKILL_GUIDE}" target="_blank" rel="noopener" style="text-decoration:none">📖 Full steps</a><button class="btn" data-act="closeModal">Close</button><a class="btn pri" href="${SKILL_ZIP}" download style="text-decoration:none">⬇︎ Download the skill</a></div>`); }
// The plan preview's thumbnails.
(()=>{ const st=document.createElement('style'); st.textContent=`.shplan{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;margin:10px 0;max-height:min(52vh,460px);overflow:auto}
.shrow{border:1px solid var(--line);border-radius:10px;overflow:hidden;background:#fff}.shrow svg{display:block;width:100%;height:auto}.shrow>div{padding:5px 8px 7px}.shrow b{display:block;font-size:14px}.shrow small{color:#64748b}
@media (max-width:480px){.shplan{grid-template-columns:1fr 1fr;gap:6px}.shrow b{font-size:12.5px}}
.clsteps{margin:4px 0 10px;padding-left:22px}.clsteps li{margin:3px 0}.clask{margin:4px 0 8px;padding:8px 10px;border-radius:10px;background:#f1f5f9;font-style:italic}
.clrow a.btn{display:inline-flex;align-items:center;justify-content:center;color:#0f172a}.clrow a.btn.pri{color:#fff}
@media (max-width:480px){.clrow .btn{flex:1 1 auto}.clrow .btn.pri{order:-1;flex-basis:100%}}`; document.head.append(st); })();
addEventListener('hashchange',()=>{ if(G.db) checkHashDrill(); });
