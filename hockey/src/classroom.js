// 🦓 Hockey Officiating: 👥 a class. The play runs on the big screen and everyone makes the call on their own phone.
//
//   lobby   a code and a QR code; phones open /class/, type the code and a first name
//   watch   the play runs, the phones wait
//   ask     it stops and the phones get the choices; the screen counts who has answered, never who said what
//   votes   the choices fill up, with no word yet on which is right: the class can talk it over and vote again
//   shown   the right call, the rule and the signal; each phone says how its own answer did
//   over    the class score, the most missed plays, subjects, and a list of names that stays hidden until it is asked for
//
// The big screen runs everything and keeps the answers; a phone only sends its name and its picks (shared/class/link.js).
// The first vote is the score, because the second one comes after a talk. Nothing is saved when the class ends.
// It runs in a plan that is never saved (p.mix), like a Mixed game. officials.js plays it: ofRun with ask(), which draws the
// question here instead of there. Another kind of question for a class needs only its own ask().
import { G } from '../../shared/planner/g.js';
import { ACT } from '../../shared/planner/actions.js';
import { animPlay, animReset } from '../../shared/planner/anim.js';
import { saveSettings } from '../../shared/planner/data.js';
import { closeDrawer, resetEditor, shareOrDownload } from '../../shared/planner/files.js';
import { closeModal, openModal } from '../../shared/planner/menu.js';
import { renderAll } from '../../shared/planner/render.js';
import { keepAwake } from '../../shared/planner/run.js';
import { sndPlay } from '../../shared/planner/sound.js';
import { modal } from '../../shared/planner/state.js';
import { $, LAND_MQ, esc, toast } from '../../shared/planner/util.js';
import { CALL_DRILLS, OFFICIAL_PLANS } from './offdrills.js';
import { OFQ, callsOf, ofClose, ofNextH, ofPlanOf, ofPlayNow, ofRun } from './officials.js';
import { opkCalls } from './offpick.js';
import { ofPlayId, ofSubjName, opAll } from './offprog.js';
import { mxAsk, mxPick } from './mixgame.js';
import { qzMix } from './quizui.js';
import { O3, o3View } from './show3d.js';
import { ofDrawSpots } from './showcall.js';
import { signalClip } from './sigclips.js';
import { signalById, sigBy } from './signals.js';

const CR_UP=/\/src\/app\.html$/.test(location.pathname)?'../../':'../', crUrl=p=>new URL(CR_UP+p,location.href).href;
const CR_MAX=60, CR_SIZES=[5,10,15], CR_CLOCKS=[5,10,15,0];
export const CR={live:false,code:'',up:false,room:null,men:new Map(),plan:null,see:null,back:null,run:null,phase:'lobby',q:null,log:[],lim:0,names:false,tm:0}; window.CR=CR; // test hook
const crIn=()=>[...CR.men.values()].filter(s=>s.cl).length;
const crPlural=(n,one,many)=>`${n} ${n===1?one:many||one+'s'}`;
const crPct=(a,b)=>b?Math.round(a/b*100):0;

/* ---------------- setting one up ---------------- */
// What the class can call: every kind mixed, the plan that is open, or one subject.
const crOwn=()=>G.plan&&!G.plan.mix?G.plan.drills.filter(d=>!d.eyes&&callsOf(d).length):[];
ACT.crOpen=()=>{ closeDrawer(); const was=G.settings.ofClass||{}, own=crOwn(), opt=(v,n,on)=>`<option value="${esc(v)}"${on?' selected':''}>${esc(n)}</option>`, lim=CR_CLOCKS.includes(was.lim)?was.lim:10;
  openModal(`<div class="shead" style="margin-bottom:6px"><h3>👥 ${CR.live?'More plays for the class':'Class on phones'}</h3><button class="btn" data-act="closeModal">Close</button></div>
   <p class="note" style="margin:0 0 6px">${CR.live?'Everyone stays in. The scores start over.':'The play runs on this screen. Everyone makes the call on their own phone, and you see how the class did. Best on a big screen: a laptop or iPad with a projector or TV.'}</p>
   <label class="fld">Plays<select id="crSet" class="pbsel">${opt('mix','🎲 Every kind of call, mixed',was.set==='mix')}${own.length?opt('own',`This plan: ${G.plan.name} (${own.length})`,was.set==='own'):''}${opkCalls().map(g=>`<optgroup label="${esc(g.name)}">${g.items.map(i=>opt(i.v,`${i.name} (${i.small})`,was.set===i.v)).join('')}</optgroup>`).join('')}</select></label>
   <label class="fld">How many<select id="crN" class="pbsel">${CR_SIZES.map(n=>opt(n,`${n} plays`,(was.n||10)===n)).join('')}${opt(99,'All of them',was.n===99)}</select></label>
   <label class="fld">Time to answer<select id="crLim" class="pbsel">${CR_CLOCKS.map(n=>opt(n,n?`${n} seconds, then the answers lock`:'No clock, I close it myself',lim===n)).join('')}</select></label>
   <div class="row"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" data-act="crGo">${CR.live?'Start the plays ▸':'Get a code ▸'}</button></div>`); };
// The drills for a set. Each keeps its library id, because the play's name is hidden and some questions get other words here.
function crDrills(set,n){ let a; if(set==='own'&&crOwn().length) a=crOwn().map(d=>({d,id:ofPlayId(callsOf(d)[0])})).slice(0,n);
  else { const t=OFFICIAL_PLANS.find(x=>x.id===set&&x.train); a=(t?qzMix(t.drills.map(k=>CALL_DRILLS.find(e=>e.id===k)).filter(e=>e&&!e.drill.eyes)):mxPick(Math.min(n,15),'HS',G.settings.ofMixSeen)).slice(0,n).map(e=>({d:e.drill,id:e.id,mix:!t&&e})); }
  return a; }
function crMakePlan(set,n){ const a=crDrills(set,n), p=ofPlanOf('Class',a.map(x=>x.d)); p.mix=true;
  p.drills.forEach((d,i)=>{ d.lib=a[i].id; d.was=a[i].d.name; d.name=`Play ${i+1}`; d.notes=''; if(a[i].mix){ d.mixed=true; d.calls[0].q=mxAsk(a[i].mix); } }); return p; }
ACT.crGo=()=>{ const c=G.settings.ofClass={set:$('#crSet').value,n:+$('#crN').value,lim:+$('#crLim').value}; const p=crMakePlan(c.set,c.n); if(p.drills.some(d=>d.mixed)) G.settings.ofMixSeen=[...(G.settings.ofMixSeen||[]),...p.drills.map(d=>d.lib)].slice(-120); saveSettings(); if(!p.drills.length){ toast('No plays in there yet'); return; }
  if(!crTemp()) CR.back={plan:G.plan,drill:G.drill}; CR.next=p; CR.lim=c.lim; closeModal(); if(CR.live) crStart(); else crHost(); };

/* ---------------- the room ---------------- */
let crLib=null;
async function crHost(){ CR.live=true; CR.code=''; CR.up=false; CR.phase='lobby'; CR.men.clear(); CR.log=[]; CR.q=null; crShow('lobby'); keepAwake(true); let L;
  try{ crLib=crLib||import(crUrl('shared/class/link.js')); L=await crLib; }catch(e){ crLib=null; if(CR.live) crEnd(); toast('A class needs the internet. Check the connection and try again'); return; }
  if(!CR.live||CR.room) return; // cancelled meanwhile
  CR.room=L.openRoom({app:'class',onCode:c=>{ CR.code=c; crQr(); crShow(); },onUp:u=>{ CR.up=u; crNet(); },onMsg:crMsg,onLeave:cl=>{ for(const s of CR.men.values()) if(s.cl===cl){ s.cl=null; crCount(); } }}); }
const crJoinUrl=()=>crUrl('class/index.html')+'?c='+CR.code+(/[?&]broker=[^&]+/.exec(location.search)||[''])[0].replace(/^\?/,'&');
const crSite=()=>/(^|\.)centerlinesports\.app$/.test(location.hostname)?'centerlinesports.app/class':'';
async function crQr(){ const code=CR.code; try{ const {default:qr}=await import(crUrl('shared/vendor/qrcode/qrcode.mjs')); if(CR.code!==code) return; const q=qr(0,'M'); q.addData(crJoinUrl()); q.make(); CR.qr=q.createSvgTag({cellSize:4,margin:12,scalable:true}).replace(/fill="black"/g,'fill="#0b1f3a"'); crShow(); }catch(e){ /* the code still works */ } }
const crText=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim().slice(0,n);
// What a phone may say: {t:'join', id, name} and {t:'vote', k, v}. Everything else is dropped.
function crMsg(cl,m){
  if(m.t==='join'){ const id=crText(m.id,40), raw=crText(m.name,18); if(id.length<8||!raw) return; let s=CR.men.get(id);
    if(!s){ if(crIn()>=CR_MAX) return cl.send({t:'no',why:'This class is full.'});
      let name=raw, i=2; const used=n=>[...CR.men.values()].some(x=>x.name.toLowerCase()===n.toLowerCase()); while(used(name)) name=`${raw} ${i++}`; s={id,name}; CR.men.set(id,s); }
    if(s.cl&&s.cl!==cl) s.cl.close(); s.cl=cl; if(CR.phase==='ask') CR.q.seen.add(id); crTell(s); crCount(); return; }
  if(m.t==='vote'){ const s=[...CR.men.values()].find(x=>x.cl===cl), q=CR.q; if(!s||!q) return; if(CR.phase==='ask'&&m.k===crKey(q)&&Number.isInteger(m.v)&&m.v>=0&&m.v<q.opts.length){ q.votes[q.votes.length-1].set(s.id,m.v); crCount(); } crTell(s); } }
const crKey=q=>q.no+'.'+q.votes.length;
const crMine=s=>{ const a=CR.log.filter(q=>q.shown&&q.seen.has(s.id)); return {right:a.filter(q=>q.votes[0].get(s.id)===q.c.ans).length,total:a.length,miss:a.filter(q=>q.votes[0].get(s.id)!==q.c.ans)}; };
// Everything a phone shows, sent whole each time, so one that dropped out is right again as soon as it is back.
function crTell(s){ if(!s.cl) return; const q=CR.q, me=crMine(s), m={t:'s',p:CR.phase,name:s.name,right:me.right,total:me.total,i:crAt()+1,n:CR.plan?CR.plan.drills.length:0};
  if(q&&/^(ask|votes|shown)$/.test(CR.phase)){ const v=q.votes[q.votes.length-1], pick=v.get(s.id); Object.assign(m,{q:q.c.q,opts:q.opts,k:crKey(q),again:q.votes.length>1,pick:pick??null}); if(CR.phase==='ask'&&q.till) m.left=Math.max(0,q.till-Date.now());
    if(CR.phase==='shown') Object.assign(m,{ans:q.c.ans,why:q.c.why||'',ok:pick===q.c.ans}); }
  if(CR.phase==='over') m.miss=me.miss.map(x=>({q:x.c.q,a:x.opts[x.c.ans],why:x.c.why||''}));
  s.cl.send(m); }
const crTellAll=()=>{ for(const s of CR.men.values()) crTell(s); };
function crPhase(p){ CR.phase=p; clearInterval(CR.tm); crTellAll(); }

/* ---------------- the plays ---------------- */
const crTemp=()=>!!G.plan&&(G.plan===CR.plan||G.plan===CR.see);
const crAt=()=>CR.run?CR.run.i:0;
const crHead=()=>`<div class="crh"><button data-act="crJoin" title="Show the code again"><small>Code</small> <b>${esc(CR.code)}</b></button><span>Play ${crAt()+1} of ${CR.plan.drills.length}</span><small class="crin">${crPlural(crIn(),'phone')}</small><button data-act="crStop">Finish</button></div>`;
ACT.crStart=()=>crStart();
function crStart(){ CR.plan=CR.next; CR.see=null; CR.log=[]; CR.q=null; CR.names=false; crHide(); closeDrawer(); document.body.classList.add('crlive'); if(O3.auto){ O3.auto=false; o3View('flat'); }
  ofRun(CR.plan,{head:crHead,ask:crAsk,over:crOver}); CR.run=OFQ.run; crPhase('watch'); }
// officials.js stops the play and hands the question over. The same one comes back after Watch again: then it goes on where it was.
function crAsk(c,i,box){ const key=G.drill.id+i; CR.box=box; let q=CR.log.find(x=>x.key===key);
  if(!q){ q={key,no:CR.log.length+1,i,c,opts:c.opts.slice(0,4),votes:[new Map()],seen:new Set([...CR.men.values()].filter(s=>s.cl).map(s=>s.id)),shown:false,closed:false,till:0,left:CR.lim*1000,subj:crSubj(G.drill),name:G.drill.was,drill:G.drill}; CR.log.push(q); }
  CR.q=q; if(q.shown){ OFQ.done.add(key); OFQ.cur.pick=1; crPhase('shown'); crMarks(q); } else if(q.closed) crPhase('votes'); else crVote(); crCard(); }
const crSubj=d=>{ const x=d.lib&&opAll().get('p:'+d.lib); return x&&ofSubjName(x.subj)||''; };
function crVote(){ const q=CR.q; q.till=CR.lim?Date.now()+CR.lim*1000:0; crPhase('ask'); if(q.till) CR.tm=setInterval(()=>{ if(CR.phase!=='ask') return clearInterval(CR.tm); if(q.till-Date.now()>1500&&crAllIn()) q.till=Date.now()+1500; // everyone is in: a moment to fix a wrong tap, then on
    const s=Math.ceil((q.till-Date.now())/1000), el=$('#crT'); if(s<=0) return ACT.crClose(); if(el&&el.textContent!==String(s)){ el.textContent=s; el.classList.toggle('low',s<=5); } },200); }
ACT.crMore=()=>{ const q=CR.q; if(!q||CR.phase!=='ask'||!q.till) return; q.till=Math.max(q.till,Date.now())+10000; const el=$('#crT'); if(el){ el.textContent=Math.ceil((q.till-Date.now())/1000); el.classList.remove('low'); } crTellAll(); };
const crAllIn=()=>{ const v=CR.q.votes[CR.q.votes.length-1], on=[...CR.men.values()].filter(s=>s.cl); return on.length>0&&on.every(s=>v.has(s.id)); };
ACT.crClose=()=>{ const q=CR.q; if(!q||CR.phase!=='ask') return; q.closed=true; crPhase('votes'); crCard(); };
ACT.crAgain=()=>{ const q=CR.q; if(!q||CR.phase!=='votes') return; q.votes.push(new Map()); q.closed=false; crVote(); crCard(); };
ACT.crShowCall=()=>{ const q=CR.q; if(!q||CR.phase!=='votes'||!OFQ.cur) return; q.shown=true; OFQ.cur.pick=1; OFQ.done.add(q.key); if(q.c.stop) sndPlay('refTweet'); crMarks(q); crPhase('shown'); crCard(); };
const crMarks=q=>{ if(q.c.spot) ofDrawSpots(q.c.spot,null); };
// Play, Step or Watch again took the question away: the phones go back to watching.
G.hooks.frame.push(()=>{ if(CR.live&&G.plan===CR.plan&&!OFQ.cur&&/^(ask|votes|shown)$/.test(CR.phase)) crPhase('watch'); });
// Stop, or another drill or plan: the class waits on a screen of its own.
(G.hooks.stop=G.hooks.stop||[]).push(why=>{ if(why!=='reset'||!CR.live) return; setTimeout(()=>{ if(G.A||!CR.live) return; if(G.plan===CR.see){ crHome(); crShow('over'); } else if(CR.plan&&/^(watch|ask|votes|shown)$/.test(CR.phase)&&!crOpenNow()){ crPhase('watch'); crShow('pause'); } },0); });
function crHome(){ if(!crTemp()||!CR.back) return; OFQ.run=null; const {plan,drill}=CR.back; G.plan=G.db.plans.find(x=>x.id===plan.id)||G.db.plans.find(G.planShow)||G.db.plans[0]; G.drill=G.plan.drills.find(d=>d.id===drill.id)||G.plan.drills[0]; resetEditor(); renderAll(); }
ACT.crReplay=()=>{ crHide(); G.plan=CR.plan; OFQ.run=CR.run; closeDrawer(); ofPlayNow(); };
ACT.crSkip=()=>{ crHide(); G.plan=CR.plan; OFQ.run=CR.run; closeDrawer(); ACT.ofNext(); };
ACT.crStop=()=>{ ofClose(); crOver(); };
function crOver(){ OFQ.run=null; CR.run=null; CR.phase='over'; animReset(); document.body.classList.remove('crlive'); crHome(); crPhase('over'); crShow('over'); }
// Leaving: the phones are told first, then the room closes. Their last screen keeps their own score.
function crEnd(){ const room=CR.room; if(CR.phase!=='over'&&CR.log.length) CR.phase='over'; for(const s of CR.men.values()) if(s.cl){ crTell(s); s.cl.send({t:'bye'}); }
  CR.live=false; CR.room=null; clearInterval(CR.tm); setTimeout(()=>room&&room.close(),700); if(crTemp()){ animReset(); crHome(); } OFQ.run=null; CR.run=CR.plan=CR.see=CR.next=null; CR.men=new Map(); CR.log=[]; CR.qr=''; document.body.classList.remove('crlive'); crHide(); if(!G.run) keepAwake(false); }
ACT.crEnd=()=>{ if(!crIn()&&!CR.log.length) return crEnd(); openModal(`<h3>End the class?</h3><p style="margin:4px 0">The phones disconnect and the names and answers are gone.${CR.log.length?' Save the list first if you want to keep it.':''}</p><div class="row"><button class="btn" data-act="closeModal">Cancel</button><button class="btn danger" data-act="crEndGo">End class</button></div>`); };
ACT.crEndGo=()=>{ closeModal(); crEnd(); };
addEventListener('beforeunload',e=>{ if(CR.live&&crIn()) e.preventDefault(); });

/* ---------------- the card under the rink ---------------- */
function crCount(){ const q=CR.q, n=crIn(), el=$('#crNow'); document.querySelectorAll('.crin').forEach(x=>{ x.textContent=crPlural(n,'phone'); });
  if(el&&q&&CR.phase==='ask'){ const v=q.votes[q.votes.length-1], a=[...CR.men.values()].filter(s=>s.cl&&v.has(s.id)).length, all=n>0&&a>=n; el.innerHTML=`<b>${a}</b> of ${n} answered`; el.parentNode.classList.toggle('all',all); }
  if(/^(lobby|join)$/.test(crView)) crPeople(); }
function crCard(){ const q=CR.q, box=CR.box, c=q.c, ph=CR.phase, now=q.votes[q.votes.length-1], sum=m=>q.opts.map((_,k)=>[...m.values()].filter(v=>v===k).length), n=now.size, cnt=sum(now), sg=ph==='shown'&&c.sig&&signalById(sigBy(c.sig,!/icing|offside|onside/i.test(c.opts.join())));
  const tiles=q.opts.map((o,k)=>{ const p=crPct(cnt[k],n), on=ph!=='ask'; return `<div class="crt${ph==='shown'?k===c.ans?' yes':' not':''}"${on?` style="--p:${p}%"`:''}><i aria-hidden="true">${'ABCD'[k]}</i><span>${esc(o)}</span>${on?`<em>${ph==='shown'&&k===c.ans?'<u aria-label="The right call">✓</u> ':''}<b>${cnt[k]}</b> ${p}%</em>`:''}</div>`; }).join('');
  const r1=q.votes[0], up=ph==='shown'&&q.votes.length>1?`First vote ${crPct(sum(r1)[c.ans],r1.size)}% right, after talking ${crPct(cnt[c.ans],n)}%.`:'';
  box.innerHTML=`${crHead()}<div class="crq"><b>${esc(c.q||'What is the call?')}</b></div><div class="crb"><div class="crts${q.opts.length>2?' four':''}">${tiles}</div>${ph==='shown'?`<div class="crwhy">${sg?`<div class="ofsig">${signalClip(sg)}<small>${esc(sg.name)}</small></div>`:''}<p>${esc(c.why||'')}${up?` <strong>${up}</strong>`:''}</p></div>`:''}</div>
   <div class="ofo crf">${ph==='ask'?`<div class="crs"><span id="crNow" aria-live="off"></span>${q.till?`<span id="crT" class="crT" aria-label="Seconds left">${Math.ceil((q.till-Date.now())/1000)}</span>`:''}</div>${q.till?'<button data-act="crMore">＋ 10 seconds</button>':''}<button class="pri" data-act="crClose">See the votes ▸</button>`
     :ph==='votes'?`<button data-act="ofAgain">↺ Watch again</button><button data-act="crAgain">🗣 Talk, then vote again</button><button class="pri" data-act="crShowCall">Show the call ▸</button>`
     :`<button data-act="ofAgain">↺ Watch again</button>${ofNextH(c).replace('See my score','Class results')}`}</div>`; box.hidden=false; crCount(); }

/* ---------------- the full screens: code, pause, results ---------------- */
const crRoom=document.createElement('div'); crRoom.id='crRoom'; crRoom.hidden=true; crRoom.setAttribute('role','dialog'); crRoom.setAttribute('aria-label','Class'); document.body.append(crRoom);
let crView='';
const crOpenNow=()=>!crRoom.hidden;
function crHide(){ crView=''; crRoom.hidden=true; crRoom.innerHTML=''; }
function crShow(v=crView){ if(!v||!CR.live) return; crView=v; crRoom.hidden=false; crRoom.innerHTML=v==='over'?crOverH():v==='pause'?crPauseH():crLobbyH(v==='join'); if(v==='lobby'||v==='join'){ crPeople(); crNet(); } }
function crLobbyH(mid){ const site=crSite(), n=(CR.plan&&mid?CR.plan:CR.next||CR.plan||{drills:[]}).drills.length;
  return `<div class="crl"><section class="crcode"><h2>Make the call on your phone</h2>${CR.code?`<div class="crqr">${CR.qr||''}</div><p>Scan it with your phone’s camera${site?`, or go to <b>${site}</b> and type`:''}</p><div class="crbig" aria-label="Class code ${[...CR.code].join(' ')}">${esc(CR.code)}</div>`:'<div class="crwait">Getting a code…</div>'}<p id="crNet" class="crnet" role="status"></p></section>
   <section class="crwho"><h3><span id="crHere"></span></h3><div id="crNames"></div><p class="crnote">Tap a name to take it out. A first name is enough. Names and answers stay on this screen and are gone when the class ends.</p></section></div>
   <div class="crbar">${mid?'<button class="btn pri" data-act="crHide">‹ Back to the play</button>':`<button class="btn" data-act="crEnd">Cancel</button><button class="btn pri" id="crStartB" data-act="crStart">Start the ${crPlural(n,'play')} ▸</button>`}</div>`; }
function crPeople(){ const box=$('#crNames'); if(!box) return; const on=[...CR.men.values()].filter(s=>s.cl); $('#crHere').textContent=on.length?`${on.length} ${on.length===1?'is':'are'} in`:'Waiting for the first phone'; box.innerHTML=on.map(s=>`<button data-act="crKick" data-id="${esc(s.id)}" aria-label="Take ${esc(s.name)} out">${esc(s.name)}</button>`).join(''); const b=$('#crStartB'); if(b) b.disabled=!on.length; }
function crNet(){ const el=$('#crNet'); if(el) el.textContent=CR.up?'':CR.code?'No connection to the join service. Phones that are in stay in; new ones have to wait.':navigator.onLine===false?'This device is offline. A class needs the internet.':''; }
ACT.crJoin=()=>crShow('join');
ACT.crHide=()=>crHide();
ACT.crKick=b=>{ const s=CR.men.get(b.dataset.id); if(!s) return; CR.men.delete(s.id); for(const q of CR.log){ q.seen.delete(s.id); q.votes.forEach(v=>v.delete(s.id)); } if(s.cl){ const cl=s.cl; cl.send({t:'no',why:'The instructor took this name out. Join again with your first name.'}); setTimeout(()=>cl.close(),500); } crCount(); };
const crPauseH=()=>`<div class="crmid"><h2>The class is waiting</h2><p>Play ${crAt()+1} of ${CR.plan.drills.length} · ${crPlural(crIn(),'phone')} · code ${esc(CR.code)}</p><div class="crcol"><button class="btn pri" data-act="crReplay">▶ Play this one again</button>${crAt()<CR.plan.drills.length-1?'<button class="btn" data-act="crSkip">Next play ▸</button>':''}<button class="btn" data-act="crStop">Class results</button><button class="btn" data-act="crEnd">End class</button></div></div>`;

/* ---------------- results ---------------- */
// Of the people who were there for a play, how many made the right call the first time. No answer counts as a miss.
const crRight=q=>[...q.votes[0]].filter(([id,v])=>q.seen.has(id)&&v===q.c.ans).length;
const crDone=()=>CR.log.filter(q=>q.shown&&q.seen.size);
const crTone=p=>p>=80?'good':p>=50?'mid':'low';
const crRow=(name,sub,p,right,act)=>`<${act?`button data-act="crSee" data-v="${act}"`:'div'} class="crr"><span><b>${esc(name)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span><em>${right}</em><i class="${crTone(p)}" style="--p:${p}%"></i></${act?'button':'div'}>`;
function crOverH(){ const L=crDone(), R=L.reduce((n,q)=>n+crRight(q),0), T=L.reduce((n,q)=>n+q.seen.size,0), rows=L.map(q=>({q,r:crRight(q),n:q.seen.size,p:crPct(crRight(q),q.seen.size)})).sort((a,b)=>a.p-b.p), miss=rows.filter(x=>x.p<100).slice(0,5);
  const sub=[...new Set(L.map(q=>q.subj))].filter(Boolean).map(s=>{ const a=rows.filter(x=>x.q.subj===s), r=a.reduce((n,x)=>n+x.r,0), t=a.reduce((n,x)=>n+x.n,0); return {s,r,t,p:crPct(r,t),k:a.length}; }).sort((a,b)=>a.p-b.p);
  const two=L.filter(q=>q.votes.length>1&&q.votes[0].size&&q.votes[q.votes.length-1].size), avg=k=>Math.round(two.reduce((n,q)=>{ const v=q.votes[k<0?q.votes.length-1:0]; return n+crPct([...v.values()].filter(x=>x===q.c.ans).length,v.size); },0)/two.length);
  const men=crMen();
  return `<div class="cro"><div class="crtop"><div class="crscore"><b>${T?crPct(R,T)+'%':'–'}</b><span>of the calls were right</span></div><div class="crfacts"><p><b>${L.length}</b> ${L.length===1?'play':'plays'}</p><p><b>${men.length}</b> ${men.length===1?'student':'students'}</p>${two.length?`<p><b>${avg(0)}% → ${avg(-1)}%</b> after talking it over</p>`:''}</div></div>
   ${L.length?`<div class="crcols"><section><h3>Most missed</h3>${miss.length?miss.map(x=>crRow(x.q.c.q,'Right call: '+x.q.opts[x.q.c.ans],x.p,`${x.r} of ${x.n}`,x.q.no)).join('')+'<p class="crnote">Tap one to watch it again with the class.</p>':'<p>Nobody missed one. Every call was right.</p>'}</section><section>${sub.length>1?`<h3>By subject</h3>${sub.map(x=>crRow(x.s,crPlural(x.k,'play'),x.p,x.p+'%')).join('')}`:''}
     <h3>Students</h3><p class="crnote">Hidden, because the class can see this screen. Everyone has their own score on their phone.</p><div class="row" style="justify-content:flex-start"><button class="btn" data-act="crNames" aria-expanded="${CR.names}">${CR.names?'Hide':'Show'} names and scores</button><button class="btn" data-act="crSave">Save the list</button></div>${CR.names?men.map(m=>crRow(m.name,'',crPct(m.right,m.total),`${m.right} of ${m.total}`)).join(''):''}</section></div>`:'<p style="text-align:center">No play was finished, so there is nothing to add up yet.</p>'}</div>
   <div class="crbar"><button class="btn" data-act="crEnd">End class</button><button class="btn pri" data-act="crOpen">More plays ▸</button></div>`; }
const crMen=()=>[...CR.men.values()].map(s=>({name:s.name,...crMine(s)})).filter(m=>m.total).sort((a,b)=>a.name.localeCompare(b.name));
ACT.crNames=()=>{ CR.names=!CR.names; const t=crRoom.firstElementChild.scrollTop; crShow('over'); crRoom.firstElementChild.scrollTop=t; crRoom.querySelector('[data-act=crNames]').focus({preventScroll:true}); };
// A name that starts like a formula must not run as one when the list is opened in a spreadsheet.
const crCell=v=>{ v=String(v); if(/^[=+\-@\t]/.test(v)) v="'"+v; return `"${v.replace(/"/g,'""')}"`; };
export const crCsv=()=>{ const L=crDone(), men=[...CR.men.values()].filter(s=>crMine(s).total); return '\ufeff'+[['Name','Right','Plays','Percent',...L.map((q,i)=>`${i+1}. ${q.name||q.c.q}`)],...men.map(s=>{ const m=crMine(s); return [s.name,m.right,m.total,crPct(m.right,m.total),...L.map(q=>!q.seen.has(s.id)?'':q.votes[0].has(s.id)?q.votes[0].get(s.id)===q.c.ans?'right':'wrong':'no answer')]; })].map(r=>r.map(crCell).join(',')).join('\r\n'); };
ACT.crSave=()=>shareOrDownload(new Blob([crCsv()],{type:'text/csv'}),`officiating-class-${new Date().toLocaleDateString('en-CA')}.csv`,'text/csv');
// A missed play again, from the results. Done, or Stop, comes back to them.
ACT.crSee=b=>{ const q=CR.log.find(x=>x.no===+b.dataset.v); if(!q) return; if(!crTemp()) CR.back={plan:G.plan,drill:G.drill}; const p=CR.see=ofPlanOf('From the class',[q.drill]); p.mix=true; OFQ.run=null; crHide(); G.plan=p; G.drill=p.drills[0]; animReset(true); resetEditor(); renderAll(); animPlay(); };

const crCss=document.createElement('style'); crCss.textContent=`
.crh{flex:0 0 auto;display:flex;align-items:center;gap:12px;margin-bottom:8px;padding:4px;border-radius:11px;background:#0f172a;color:#fff}.crh>span{font-weight:700;font-size:15px}.crh>small{flex:1;font-size:13px;color:#cbd5e1}.crh button{min-height:38px;border:0;border-radius:8px;background:#334155;color:#fff;font-family:inherit;font-weight:700;font-size:13px;line-height:1;padding:0 12px}.crh button b{letter-spacing:.12em;font-size:16px;color:#fbbf24}
@media (min-width:641px){body.crlive.ofplay.ofmine #ofCall{height:292px;padding-left:max(14px,calc(50% - 520px));padding-right:max(14px,calc(50% - 520px))}}
@media (max-width:1100px) and (orientation:portrait){body.crlive.ofplay.ofmine #ofCall{height:min(380px,50vh)}}
/* On a projector the rink is what counts: the plans panel and the drawing tools are away while a class plays. */
body.crlive #tools,body.crlive #hint{display:none!important}@media (min-width:1101px){body.crlive #drawer{display:none}}
.crf button{font-weight:700;font-size:16px}.crq{flex:0 0 auto}.crq b{display:block;font-size:18px;line-height:1.25;margin:0 0 8px}.crb{flex:1 1 auto;min-height:0;overflow:auto;display:flex;gap:14px}.crts{flex:1 1 58%;display:grid;gap:7px;align-content:start}.crts.four{grid-template-columns:1fr 1fr}
.crt{--c:#c2410c;position:relative;display:flex;align-items:center;gap:11px;min-height:50px;border:1.5px solid #cbd5e1;border-radius:12px;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 22%,#fff) var(--p,0%),#fff var(--p,0%));overflow:hidden;color:#0f172a;font-size:17px;font-weight:800;line-height:1.15;padding-right:10px}.crt:nth-child(2){--c:#1e293b}.crt:nth-child(3){--c:#6d28d9}.crt:nth-child(4){--c:#0f766e}
.crt i{flex:0 0 42px;align-self:stretch;display:grid;place-items:center;background:var(--c);color:#fff;font:800 18px/1 -apple-system,Helvetica,Arial,sans-serif}.crt span{flex:1;min-width:0;padding:5px 0}.crt em{flex:none;font-style:normal;font-size:14px;font-weight:600;color:#334155;text-align:right}.crt em b{font-size:19px;color:#0f172a}.crt u{color:#15803d;font-size:21px;font-weight:800;text-decoration:none}.crt.yes{border-color:#15803d;box-shadow:inset 0 0 0 2px #15803d}.crt.not span,.crt.not i{opacity:.6}
.crwhy{flex:1 1 42%;display:flex;gap:11px;min-width:0}.crwhy p{margin:0;font-size:15.5px;line-height:1.4}.crwhy strong{display:block;margin-top:6px}.crf{margin-top:8px}.crf button{min-height:46px}
.crs{flex:2 1 220px;display:flex;align-items:center;gap:14px;font-size:18px;color:#334155}.crs b{font-size:26px;color:#0f172a}.crs.all #crNow{color:#15803d}.crs.all b{color:#15803d}.crT{min-width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:#e2e8f0;color:#0f172a;font-weight:800;font-size:20px;font-variant-numeric:tabular-nums}.crT.low{background:#b91c1c;color:#fff}
@media (max-width:640px){.crb{flex-direction:column;gap:9px}.crts,.crwhy{flex:0 0 auto}.crt{font-size:15px;min-height:44px;gap:8px;padding-right:7px}.crt i{flex-basis:30px;font-size:15px}.crt em{font-size:12px}.crt em b{font-size:16px}.crq b{font-size:15.5px}.crh{gap:8px}.crh>span{font-size:13.5px}.crh button{padding:0 9px}.crf button{flex-basis:100px;font-size:14px}}
@media ${LAND_MQ}{body.crlive.ofplay.ofmine #ofCall{height:auto}.crb{flex-direction:column;gap:7px}.crts,.crwhy{flex:0 0 auto}.crts.four{grid-template-columns:1fr}.crt{min-height:36px;font-size:13.5px;gap:7px;padding-right:6px}.crt i{flex-basis:26px;font-size:13px}.crt em{font-size:11.5px}.crt em b{font-size:14px}.crq b{font-size:14px;margin-bottom:5px}.crh{gap:7px;margin-bottom:5px}.crh>small{display:none}.crh>span{flex:1;font-size:12.5px}.crh button{min-height:32px;padding:0 7px}.crh button small{display:none}.crwhy p{font-size:13px}.crf{gap:5px;margin-top:5px}.crf button{flex:1 1 80px;min-height:38px;font-size:12.5px;padding:4px 6px}.crs{font-size:13px;gap:8px;flex-basis:120px}.crs b{font-size:18px}.crT{min-width:34px;height:34px;font-size:15px}}
#crRoom{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;background:#0b1f3a;color:#fff;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}#crRoom[hidden]{display:none}#crRoom h2{margin:0 0 12px;font-size:clamp(22px,3.2vw,38px);line-height:1.1}#crRoom h3{margin:0 0 8px;font-size:clamp(17px,1.9vw,23px)}
.crl{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:clamp(18px,4vw,56px);padding:clamp(16px,3.5vw,44px);align-items:start}.crcode{text-align:center}.crqr{width:min(100%,46vh,400px);margin:0 auto;aspect-ratio:1;background:#fff;border-radius:18px;overflow:hidden}.crqr svg{display:block;width:100%;height:100%}.crcode p{margin:12px 0 4px;font-size:clamp(15px,1.7vw,20px)}.crbig{font:800 clamp(52px,9vw,112px)/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.12em;margin-right:-.12em;color:#fbbf24}.crwait{padding:18vh 0;font-size:20px;color:#cbd5e1}.crnet{color:#fdba74;font-size:15px!important}
#crNames{display:flex;flex-wrap:wrap;gap:8px}#crNames button{min-height:44px;border:0;border-radius:99px;background:#1d4ed8;color:#fff;font-family:inherit;font-weight:700;font-size:clamp(15px,1.6vw,19px);line-height:1.1;padding:6px 17px;overflow-wrap:anywhere}.crnote{margin:12px 0;font-size:14px;line-height:1.4;color:#cbd5e1}
.crbar{flex:0 0 auto;display:flex;justify-content:flex-end;gap:10px;padding:12px clamp(16px,3.5vw,44px);background:#081629}.crbar .btn,.crcol .btn{flex:0 1 auto;height:auto;min-height:50px;padding:8px 20px;font-size:17px;border-radius:12px;color:#0f172a}.crbar .btn.pri,.crcol .btn.pri{color:#fff}#crRoom .btn:disabled{opacity:.45}
.crmid{margin:auto;padding:20px;text-align:center}.crmid p{font-size:17px;color:#cbd5e1}.crcol{display:grid;gap:10px;margin:20px auto 0;max-width:320px}
.cro{flex:1;min-height:0;overflow:auto;background:#fff;color:#0f172a;padding:clamp(14px,2.6vw,34px) clamp(16px,3.5vw,44px)}.crtop{display:flex;flex-wrap:wrap;align-items:center;gap:8px 40px;margin-bottom:20px}.crscore b{display:block;font-size:clamp(52px,8vw,92px);line-height:1;letter-spacing:-.03em}.crscore span{font-size:17px;color:#334155}.crfacts p{margin:2px 0;font-size:17px;color:#334155}.crfacts b{color:#0f172a}.crcols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:22px 44px}.cro h3{margin-top:0}.cro section h3:not(:first-child){margin-top:22px}.cro .crnote{color:#475569;margin:8px 0}.cro .row{margin:8px 0}
.crr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 14px;align-items:center;width:100%;min-height:46px;padding:8px 0;border:0;background:none;color:inherit;font:inherit;text-align:left}button.crr{cursor:pointer}.crr b{display:block;font-size:16px;line-height:1.3;font-weight:650}.crr small{display:block;font-size:14px;color:#475569}.crr em{font-style:normal;font-weight:700;font-size:16px;white-space:nowrap}.crr>i{grid-column:1/-1;height:8px;border-radius:4px;background:linear-gradient(90deg,var(--b) var(--p),#e2e8f0 var(--p))}.crr .good{--b:#15803d}.crr .mid{--b:#d97706}.crr .low{--b:#b91c1c}
#crRoom button:focus-visible{outline:3px solid #60a5fa;outline-offset:2px}
@media (orientation:landscape) and (max-height:500px){.crl{padding-top:12px}#crRoom h2{font-size:19px;margin-bottom:8px}.crqr{width:min(100%,40vh)}.crcode p{margin:6px 0 2px;font-size:14px}.crbig{font-size:40px}.crbar{padding-top:7px;padding-bottom:7px}.crbar .btn{min-height:44px}}
@media (max-width:640px),(max-width:820px) and (orientation:portrait){.crl{grid-template-columns:1fr;gap:18px}.crqr{width:min(70vw,34vh)}}`; document.head.append(crCss);
