// 🦓 Hockey Officiating: the hockey planner for referees and linesmen, at hockey.html?officials.
//
// The address decides which one opens, and nothing is saved about it: hockey.html is always the
// coach's planner. The rink, 3D view, plans, run mode and printing are the coach's; this page changes
// what is offered: officials' drills in the library, officials' plans in ＋ New plan (offpick.js) and the Plans
// list (plan.officials), no Playbook, and the official and Faceoff tools at every level. Each page
// lists and opens only its own plans. app.html swaps in this page's title, icon and manifest.
//
// Two things are new, and work on any drill on either page:
//   🙋 Make the call: drill.calls (see offdrills.js). When the drill finishes step `after` it stops
//      and asks; the answer shows who was right, the reason and the signal. In a call-trainer plan
//      (plan.ofTrain) the plays are shuffled and scored.
//   ✋ Signals: every signal as a moving figure, and a quiz (signals.js).
import { G } from '../../shared/planner/g.js';
import { ACT } from '../../shared/planner/actions.js';
import { animDraw, animPause, animPlay, animReset } from '../../shared/planner/anim.js';
import { saveSettings } from '../../shared/planner/data.js';
import { closeDrawer, openDrawer, resetEditor } from '../../shared/planner/files.js';
import { openNewPlan, tplToPlan } from '../../shared/planner/history.js';
import { closeModal, openModal } from '../../shared/planner/menu.js';
import { applyView, renderAll, renderDrawer, renderLines, renderObjects, renderRink } from '../../shared/planner/render.js';
import { SOUND_PACKS, sndPlay } from '../../shared/planner/sound.js';
import { canEdit, linesLayer, maxStep, modal, stage } from '../../shared/planner/state.js';
import { saveNow, touch } from '../../shared/planner/storage.js';
import { $, LAND_MQ, esc, toast, uid } from '../../shared/planner/util.js';
import { V3 } from '../../shared/planner/view3d.js';
import { CALL_DRILLS, OFFICIAL_DRILLS, OFFICIAL_PLANS } from './offdrills.js';
import { STARTER_DRILLS } from './drills.js';
import { STARTER_PACK } from './samples.js';
import { OFW, ofCanTap, ofModeNow, ofDrawSpots, ofModeH, ofPrime, ofShowFrame, ofShowOn, ofShowStop, ofStopAt, ofTap } from './showcall.js';
import { O3, o3View } from './show3d.js';
import { qzStart } from './quizui.js';
import { EYE_PLAYS, EYE_V } from './eyeplays.js';
import { OE, oeEnd, oeFrame, oeOf, oeOn, oePlanOn, oeStop } from './ofeyes.js';
import { OFP_RUN, ofPlayId, opScore } from './offprog.js';
import { sgArrows, sgKeep, signalClip } from './sigclips.js';
import { SIGNALS, signalById, sigBy } from './signals.js';

/* ---------------- the page ---------------- */
const OF_PAGE=/[?&]officials\b/.test(location.search);
export const ofOn=()=>OF_PAGE;
const ofShuffle=a=>{ a=[...a]; for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const ofAll=[...OFFICIAL_DRILLS,...CALL_DRILLS];
export const ofMins=t=>t.drills.reduce((n,k)=>n+ofAll.find(e=>e.id===k).drill.minutes,0);
function ofMakePlan(id,t=OFFICIAL_PLANS.find(x=>x.id===id)){ if(!t) return null;
  const p=ofPlanOf(t.name,t.drills.map(k=>ofAll.find(e=>e.id===k).drill)); if(t.train) p.ofTrain=id; if(oePlanOn(id)) p.ofV=EYE_V; G.db.plans.push(p); return p; }
// A plan with copies of these drills. It is not in the Plans list until somebody puts it there.
export function ofPlanOf(name,drills){ const p=tplToPlan({name,drills}); p.officials=true;
  p.drills.forEach(d=>{ const map={}; d.objects.forEach(o=>{ const k=o.id; o.id=uid(); map[k]=o.id; }); d.lines.forEach(l=>{ l.id=uid(); if(l.actor) l.actor=map[l.actor]||null; }); });
  return p; }
export function ofGo(p){ if(!p) return; G.plan=p; G.drill=p.drills[0]; resetEditor(); saveNow(); }
// The library's built-in drills follow the page.
function ofPack(){ STARTER_PACK.splice(0,STARTER_PACK.length,...(ofOn()?ofAll:STARTER_DRILLS)); }
// The Hockey Officiating logo: an official's striped sweater with the referee's orange armbands. The outline takes the text color.
let ofLogoN=0;
export function ofLogo(px){ const id='ofl'+(++ofLogoN); return `<svg width="${px}" height="${px}" style="vertical-align:-.25em;flex:none" viewBox="0 0 64 64" aria-hidden="true"><clipPath id="${id}"><path d="M23 9L14 12.5Q11 14 10 17L3.5 43L13 46L18.5 27V55H45.5V27L51 46L60.5 43L54 17Q53 14 50 12.5L41 9Q32 16 23 9Z"/></clipPath><path d="M23 9L14 12.5Q11 14 10 17L3.5 43L13 46L18.5 27V55H45.5V27L51 46L60.5 43L54 17Q53 14 50 12.5L41 9Q32 16 23 9Z" fill="#fff"/><g clip-path="url(#${id})" fill="none"><path d="M20.6 6V57M26.3 6V57M32 6V57M37.7 6V57M43.4 6V57" stroke="#0b1f3a" stroke-width="2.9"/><path d="M4 23.5L19 28M60 23.5L45 28" stroke="#f97316" stroke-width="5.4"/><path d="M0 32.6L17 37.4M64 32.6L47 37.4M0 40L15 44M64 40L49 44" stroke="#0b1f3a" stroke-width="2.6"/></g><path d="M23 9L14 12.5Q11 14 10 17L3.5 43L13 46L18.5 27V55H45.5V27L51 46L60.5 43L54 17Q53 14 50 12.5L41 9Q32 16 23 9Z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M23 9Q32 19 41 9" fill="none" stroke="#4fa8d8" stroke-width="3.2" stroke-linecap="round"/></svg>`; }
// Open one of this page's own plans: the last one used here, else any, else a new one.
const ofLastKey=OF_PAGE?'ofLast':'teamLast', ofMine=p=>!p.book&&!!p.officials===OF_PAGE;
G.planShow=ofMine; // the long Plans list (planlist.js) shows this page's plans only
function ofOwnPlan(){ const ps=G.db.plans.filter(ofMine); let p=ps.find(x=>x.id===G.settings[ofLastKey])||ps[0]; if(p) return p;
  if(OF_PAGE) return ofMakePlan('ofClinic'); p=tplToPlan({name:'New practice',drills:[['Drill 1',10,'']]}); G.db.plans.push(p); return p; }
// A step's caption sits under the rink here, not over it: officials work right along the bottom boards.
// Where the rink stands on end (an upright phone) or the phone is sideways, it stays where the coach's page has it.
const ofLand=matchMedia(LAND_MQ);
V3.exactPuck=()=>OF_PAGE||callsOf(G.drill).length>0; // 🏒 offside, icing and goals are judged by where the puck is: draw it there, not on the blade
if(OF_PAGE) G.hooks.frame.push(()=>{ const c=$('#capView'), A=G.A, under=!G.rot&&!ofLand.matches&&!V3.rec; if(!c||!A) return;
  if((c.parentNode!==stage)!==under){ if(under) stage.after(c); else stage.append(c); c.classList.toggle('ofcapb',under); }
  // Over the rink, it goes to the end the puck is not at when the step finishes.
  const k=G.drill.id+A.si+!!G.rot; if(under||c.dataset.k===k) return; c.dataset.k=k; const o=G.drill.objects.find(x=>x.type==='puck'), q=o&&((A.steps[A.si+1]||{}).startPos||G.frame.pos)[o.id];
  c.classList.toggle('ofcapt',!!q&&(G.rot?q.x<70:q.y>52)); });
// Drill sounds: here the whistle is the officials' own (one short, sharp blast, as the officials manual asks), so a run stops play with one at most.
// A drill that asks for the call has it with the answer (and none when the call is play on), a line can carry its own (l.snd), and any other
// drill ends with it. The whistle before a puck drop is a separate one, in every drill (sound.js). The coach's page keeps its start and end whistles.
if(OF_PAGE){ const lines=()=>G.drill?G.drill.lines:[], own=()=>callsOf(G.drill).length||lines().some(l=>l.kind==='drop'||l.snd&&l.snd[1]==='refTweet'), end={get:()=>own()?null:'refTweet'};
  Object.defineProperties(SOUND_PACKS.hockey,{start:{get:()=>null},end,loop:end}); }
G.officialPage=OF_PAGE; // safety.js words
let ofKnown=null;
G.hooks.pre.push(()=>{ document.body.classList.toggle('offmode',OF_PAGE); if(!G.db||!G.plan) return; ofKnown=ofKnown||new Set(G.db.plans.map(p=>p.id));
  const p=G.plan; if(!G.run&&G.db.plans.includes(p)){
    // A plan that arrived while this page was open (a shared link, AI, an import) belongs to officials.
    if(OF_PAGE&&!p.book&&!p.officials&&!ofKnown.has(p.id)) p.officials=true;
    if(OF_PAGE?!ofMine(p):p.officials) ofGo(ofOwnPlan());
    if(!G.plan.book&&G.settings[ofLastKey]!==G.plan.id){ G.settings[ofLastKey]=G.plan.id; saveSettings(); } }
  // The referee, linesman and Faceoff tools are not extras for officials.
  const off=G.toolOff; if(OF_PAGE&&off&&!off.ofi){ G.toolOff=t=>!['ref','linesman','drop'].includes(t)&&off(t); G.toolOff.ofi=true; } });
ACT.ofPlan=b=>{ closeModal(); ofGo(ofMakePlan(b.dataset.v)); renderAll(); if(G.plan.ofTrain) ofTrainStart(); };
ACT.ofBlank=()=>{ const p=tplToPlan({name:'Officials practice',drills:[['Drill 1',10,'']]}); p.officials=true; G.db.plans.push(p); closeModal(); ofGo(p); renderAll(); };

/* ---------------- the Plans panel ---------------- */
G.hooks.drawer.push(()=>{ const body=$('#drawerBody'); let bar=$('#ofBar');
  if(!bar){ bar=document.createElement('div'); bar.id='ofBar'; body.prepend(bar); }
  bar.hidden=!ofOn(); const t2=$('#title2'); if(t2.dataset.of!==String(ofOn())){ t2.dataset.of=ofOn(); t2.innerHTML=ofOn()?ofLogo(24)+' Officiating Plans':'🏒 Hockey Plans'; }
  // Not affiliated, always in sight on the plans and plan screens. Its own element, so the box above can change freely.
  let nt=$('#ofNote'); if(!nt){ nt=document.createElement('p'); nt.id='ofNote'; nt.className='note'; nt.innerHTML='Not affiliated with USA Hockey. The current rulebook has the last word. <a href="#" data-act="safety">Safety &amp; terms</a>'; bar.after(nt); } nt.hidden=!ofOn();
  // Each page lists its own plans.
  document.querySelectorAll('#planList .pitem').forEach(el=>{ const p=G.db.plans.find(x=>x.id===el.dataset.id), hide=!!(p&&p.officials)!==ofOn(); el.hidden=hide; });
  if(ofOn()) document.querySelectorAll('#planList .pseason').forEach(el=>el.hidden=true);
  ofRenderCalls(); });

/* ---------------- 🙋 make the call: playing ---------------- */
// calls: [{after, q, opts, ans, why, sig}]; anything else in a saved or imported drill is ignored.
export const callsOf=d=>(Array.isArray(d&&d.calls)?d.calls:[]).filter(c=>c&&Array.isArray(c.opts)&&c.opts.length>1&&+c.after>=1&&c.opts[+c.ans]!=null);
export const OFQ={done:new Set(),cur:null,t0:0,run:null}; window.OFQ=OFQ; // test hook
const ofTopH=()=>{ const R=OFQ.run; return R&&R.head&&R.plan===G.plan.id?R.head():ofModeH(); }; // a 🎲 mixed game (mixgame.js) shows its period and clock there
const ofBox=document.createElement('div'); ofBox.id='ofCall'; ofBox.hidden=true; ofBox.setAttribute('role','group'); ofBox.setAttribute('aria-live','polite'); ofBox.setAttribute('aria-label','Make the call'); stage.after(ofBox); // under the rink, so it never covers an official.
// On an upright phone or iPad the rink stands on end and shrinking the stage would turn it, so there the
// card lies over the bottom (the end the play came from).
export function ofClose(){ OFQ.cur=null; oeStop(); ofTap(null); ofShowStop(); ofBox.hidden=true; ofBox.innerHTML=''; ofBox.dataset.w=''; document.body.classList.remove('ofasking'); }
const ofLeave=()=>document.body.classList.remove('ofplay','ofmine');
G.hooks.frame.push(()=>{ const A=G.A; if(!A||V3.rec||OFQ.cur) return; const cs=callsOf(G.drill); if(!cs.length) return;
  if(OF_PAGE&&oeOn()&&document.body.classList.contains('ofplay')){ if(OFQ.done.has(G.drill.id+0)&&!OE.s) return; oeFrame(cs[0],ofBox,()=>ofNextH(cs[0]),ok=>{ OFQ.done.add(G.drill.id+0); const R=OFQ.run, me=EYE_PLAYS.find(e=>e.drill.name===G.drill.name); if(OE.s.again) return; if(me) opScore({mode:'play',id:me.id,ok}); if(R&&R.plan===G.plan.id&&!R.told.has(G.drill.id+0)){ R.told.add(G.drill.id+0); R.total++; if(ok) R.right++; else R.miss.push(G.drill.id); if(R.log) R.log(G.drill,0,ok,0); } },()=>ACT.ofAgain()); return; }
  const first=OF_PAGE&&!document.body.classList.contains('ofplay'); if(first){ document.body.classList.add('ofplay'); document.body.classList.toggle('ofmine',!ofShowOn()); ofBox.hidden=false; applyView(); renderRink(); renderLines(); renderObjects(); ofBox.hidden=true; } // the rink's space just changed: fit it now
  if(OF_PAGE&&!ofShowOn()){ const w=(G.drill.captions||{})[A.si+1]||'Watch the play. It stops when it is time to make the call.'; if(ofBox.hidden||ofBox.dataset.w!==w){ ofBox.dataset.w=w; ofBox.innerHTML=`${ofTopH()}<div class="ofq"><small>👀 Watch</small><b>${esc(w)}</b></div>`; ofBox.hidden=false; } }
  // Until it is answered, the lines after the question stay hidden: they show what the officials do next.
  const at=cs.map(c=>ofShowOn()?null:ofStopAt(c)); // [step, time] when the call is made before the step ends
  cs.forEach((c,i)=>{ const p=at[i]; if(p?A.si<p[0]||(A.si===p[0]&&A.t<p[1]-.1):A.si<c.after-1||(A.si===c.after-1&&A.t<A.steps[A.si].dur*.5)) OFQ.done.delete(G.drill.id+i); });
  const i=cs.findIndex((c,j)=>!OFQ.done.has(G.drill.id+j)&&(at[j]?A.si>at[j][0]||(A.si===at[j][0]&&A.t>=at[j][1]):A.si===c.after||(A.si===c.after-1&&A.t>=A.steps[A.si].dur-1e-6)));
  if(OF_PAGE&&ofShowOn()){ const j=cs.findIndex((c,j)=>!OFQ.done.has(G.drill.id+j)); if(j>=0||OFW.s){ const c=j>=0?cs[j]:OFW.s.c; document.body.classList.add('ofasking'); ofShowFrame(c,ofBox,()=>ofNextH(c),()=>OFQ.done.add(G.drill.id+cs.indexOf(c))); } return; }
  ofHide(cs);
  if(i>=0&&(A.playing||A.once||A.done)) { const c=cs[i];
    if(at[i]){ A.si=at[i][0]; A.t=at[i][1]; A.once=false; animPause(); animDraw(); }
    else if(A.si===+c.after){ A.si=c.after-1; A.t=A.steps[A.si].dur; A.once=false; animPause(); animDraw(); } else animPause(); // hold the end of the step, not the start of the next
    ofAsk(i); } });
function ofHide(cs){ const open=cs.filter((c,j)=>!OFQ.done.has(G.drill.id+j)).map(c=>+c.after), lim=open.length?Math.min(...open):1e9;
  for(const l of G.drill.lines) if(l.step>1) linesLayer.querySelectorAll(`[data-lid="${CSS.escape(l.id)}"]`).forEach(g=>{ g.style.display=l.step>lim?'none':''; }); }
(G.hooks.stop=G.hooks.stop||[]).push(why=>{ if(why==='reset'){ if(!OFQ.run) oeEnd(); ofClose(); ofLeave(); } });
function ofAsk(i){ const c=callsOf(G.drill)[i]; if(!c) return; OFQ.cur={i,c,id:G.drill.id}; OFQ.t0=performance.now(); document.body.classList.add('ofasking');
  const tap=ofCanTap(c)&&!OFQ.list; OFQ.list=false; if(tap) ofTap(p=>ofAnswer(c.spot.some(q=>q[0]===p[0]&&q[1]===p[1]),p));
  ofBox.innerHTML=`${OF_PAGE?ofTopH():''}<div class="ofq">${OF_PAGE?'':'<small>🙋 Make the call</small>'}<b>${esc(c.q||'What is the call?')}</b></div><div class="ofo ${tap?'ofspot':'ofpick'+(c.opts.length>2&&c.opts.some(o=>o.length>22)?' oflong':'')}">${tap?'<p class="oftap">📍 Tap the face-off spot on the rink.</p><button data-act="ofList">Pick from a list</button>':c.opts.slice(0,4).map((o,k)=>`<button data-act="ofAns" data-v="${k}"><i aria-hidden="true">${'ABCD'[k]}</i><span>${esc(o)}</span></button>`).join('')}</div>`; ofBox.hidden=false; }
ACT.ofAns=b=>{ const q=OFQ.cur; if(q) ofAnswer(+b.dataset.v===+q.c.ans); };
ACT.ofList=()=>{ const q=OFQ.cur; if(!q) return; const t=OFQ.t0; ofTap(null); OFQ.list=true; ofAsk(q.i); OFQ.t0=t; };
function ofNextH(c){ const R=OFQ.run, inRun=R&&R.plan===G.plan.id, more=callsOf(G.drill).some((x,j)=>x.after===c.after&&!OFQ.done.has(G.drill.id+j)), last=c.after>=(G.A?G.A.steps.length:0)||c.show==='pen'||(ofShowOn()&&(c.show==='ice'||c.act)); const n=!ofShowOn()&&more?['ofMore','Next question ▸']:inRun?['ofNext',R.one?'All the plays ▸':R.i<R.order.length-1?'Next play ▸':ofShowOn()?'Finish ▸':'See my score ▸']:last?['ofDone','Done']:['ofGoOn','Watch the rest ▸']; return `<button class="pri" data-act="${n[0]}">${n[1]}</button>`; }
function ofAnswer(ok,dot){ const q=OFQ.cur; if(!q||q.pick!=null) return; const c=q.c, s=((performance.now()-OFQ.t0)/1000).toFixed(1); q.pick=1; OFQ.done.add(q.id+q.i); if(OFQ.again!==q.id+q.i&&!G.plan.mix) opScore({mode:'play',id:ofPlayId(c),ok}); OFQ.again=null; /* an answer given again right after seeing it does not count, and Mixed game (plan.mix) reports its own */ if(c.spot) ofDrawSpots(c.spot,ok?null:dot); if(c.stop) sndPlay('refTweet');
  const R=OFQ.run, inRun=R&&R.plan===G.plan.id; if(inRun&&!R.told.has(q.id+q.i)){ R.told.add(q.id+q.i); R.total++; if(ok) R.right++; else if(!R.miss.includes(q.id)) R.miss.push(q.id); if(R.log) R.log(G.drill,q.i,ok,Math.round(performance.now()-OFQ.t0)); } // only the first answer counts, not one after Watch again
  const line=/icing|offside|onside/i.test(c.opts.join()), sg=c.sig&&signalById(sigBy(c.sig,!line)); // onside and icing calls are the linesmen's
  ofBox.innerHTML=`${inRun&&R.head?R.head():''}<div class="ofr">${sg?`<div class="ofsig">${signalClip(sg)}<small>${esc(sg.name)}</small></div>`:''}<div class="oft2"><b class="${ok?'ok':'no'}">${ok?'✓ Right':'✗ Not this time'}: ${esc(c.opts[c.ans])}</b><p>${esc(c.why||'')}</p><small>You called it in ${s} s${inRun?` · ${R.right} of ${R.total} right`:''}</small></div></div><div class="ofo"><button data-act="ofAgain">↺ Watch again</button>${ofNextH(c)}</div>`; }
// Make the call, or Show me the call. A play that is up closes; the button in the panel or on the play starts it again.
export function ofSetMode(v){ G.settings.ofMode=v; saveSettings(); ofPrime(); ofClose(); if(v==='ask'&&O3.auto){ O3.auto=false; o3View('flat'); } renderDrawer(); }
ACT.ofMode=b=>{ const v=b.dataset.v; if(v===ofModeNow()) return; ofSetMode(v); if(callsOf(G.drill).length){ callsOf(G.drill).forEach((c,i)=>OFQ.done.delete(G.drill.id+i)); closeDrawer(); animReset(); animPlay(); } };
ACT.ofAgain=()=>{ const q=OFQ.cur; OFQ.again=q&&q.id+q.i; ofClose(); animReset(); animPlay(); };
ACT.ofGoOn=()=>{ ofClose(); animPlay(); };
ACT.ofDone=()=>{ if(OF_PAGE) animReset(); else ofClose(); };
ACT.ofMore=()=>{ const q=OFQ.cur; if(!q) return; const cs=callsOf(G.drill), j=cs.findIndex((x,k)=>x.after===q.c.after&&!OFQ.done.has(q.id+k)); if(j<0) ofClose(); else ofAsk(j); };
// Pressing Play or Step while a question is up skips the question.
for(const a of ['animPlay','animNext','animBack']){ const f=ACT[a]; ACT[a]=b=>{ ofPrime(); if(OFQ.cur){ OFQ.done.add(OFQ.cur.id+OFQ.cur.i); ofClose(); } return f(b); }; }

/* ---------------- 🙋 call trainer: shuffled and scored ---------------- */
// Official's eyes plays change as they get better: a saved plan with older ones gets today's (drills of your own stay).
function ofTrainPlan(id){ let p=G.db.plans.find(x=>x.ofTrain===id); if(!p) return ofMakePlan(id); if(oePlanOn(id)&&p.ofV!==EYE_V){ const q=ofMakePlan(id); G.db.plans.splice(G.db.plans.indexOf(q),1); p.drills=[...q.drills,...p.drills.filter(d=>!d.eyes)]; p.ofV=EYE_V; } return p; }
ACT.ofTrain=b=>{ ofGo(ofTrainPlan(b.dataset.v)); renderAll(); ofTrainStart(); };
// A link to one play: hockey.html?officials&eyes=rush-over-the-line-1 (its name, with dashes) opens it alone, ready to start.
export const ofEyesQ=(/[?&]eyes=([\w-]+)/.exec(location.search)||[])[1]||'', ofSlug=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,'-');
function ofOnePlay(tries=0){ if(!G.db||!G.plan||$('#splash')){ const s=$('#splash'); if(s&&G.db) s.remove(); if(tries<200) setTimeout(()=>ofOnePlay(tries+1),50); return; }
  const id=EYE_PLAYS.find(e=>ofSlug(e.drill.name)===ofEyesQ.toLowerCase()); if(!id){ toast('That play isn’t here. Tap Official’s eyes for all of them'); return; }
  const p=ofTrainPlan('ofEyes'), d=p.drills.find(d=>d.eyes&&d.name===id.drill.name); ofGo(p); renderAll(); if(d) ofTrainStart(d); }
if(OF_PAGE&&ofEyesQ){ if(location.hash.length<2) history.replaceState(null,'',location.pathname+location.search+'#play'); ofOnePlay(); } // with a # the first-visit cards (level, tour) wait
export function ofTrainStart(one){ if(oePlanOn(G.plan.ofTrain)) G.settings.ofMode='eyes'; const ds=G.plan.drills.filter(d=>callsOf(d).length); if(!ds.length){ toast('No calls in this plan yet'); return; }
  OFQ.run={plan:G.plan.id,order:one?[one.id]:ofShuffle(ds.map(d=>d.id)),one:!!one,i:0,right:0,total:0,miss:[],told:new Set()}; closeModal(); closeDrawer(); ofPrime(); ofPlayNow(); }
// The same run for another file's plan, in its own order. more: {head() -> what stands above the question, log(drill, question, ok, ms), over()}
export function ofRun(p,more){ G.plan=p; OFQ.run={plan:p.id,order:p.drills.map(d=>d.id),i:0,right:0,total:0,miss:[],told:new Set(),...more}; closeModal(); closeDrawer(); ofPlayNow(); }
function ofPlayNow(){ const R=OFQ.run, d=G.plan.drills.find(x=>x.id===R.order[R.i]); if(!d){ OFQ.run=null; return; }
  OFQ.again=null; ofClose(); animReset(true); callsOf(d).forEach((c,i)=>OFQ.done.delete(d.id+i)); G.drill=d; resetEditor(); renderAll(); animPlay(); }
ACT.ofNext=()=>{ const R=OFQ.run; if(!R) return; if(R.one){ ofTrainStart(); return; } if(R.i<R.order.length-1){ R.i++; ofPrime(); ofPlayNow(); return; }
  if(R.over){ ofClose(); OFQ.run=null; R.over(); return; }
  if(ofShowOn()){ ofClose(); OFQ.run=null; openModal(`<h3>👁 That was all ${R.order.length}</h3><p style="margin:4px 0 8px">Now make the calls yourself.</p><div class="row"><button class="btn" data-act="closeModal">Close</button><button class="btn pri" data-act="ofRestart" data-v="ask">🙋 Make the call</button></div>`); return; }
  ofClose(); const miss=G.plan.drills.filter(d=>R.miss.includes(d.id)), perfect=R.right===R.total;
  openModal(`<h3>🙋 ${R.right} of ${R.total} right</h3><p style="margin:4px 0 8px">${perfect?'Every call right.':'Look at these again:'}</p>${miss.length?`<div class="plist">${miss.map(d=>`<button class="btn" data-act="ofMissed" data-id="${d.id}"><b>${esc(d.name)}</b><span>${esc(callsOf(d)[0].q)}</span></button>`).join('')}</div>`:''}<div class="row"><button class="btn" data-act="closeModal">Close</button><button class="btn" data-act="opOpen">📈 My progress</button><button class="btn pri" data-act="ofRestart">Shuffle and go again</button></div>`); OFQ.run=null; };
// 📈 My progress starts a run with just the plays to practice, in one plan that is used again each time.
OFP_RUN.play=(ids,name)=>{ const old=G.db.plans.find(x=>x.ofTrain==='ofMine'), p=ofMakePlan('ofMine',{name:'Practice: '+name,drills:ids,train:true}); if(old){ G.db.plans=G.db.plans.filter(x=>x!==p); old.name=p.name; old.drills=p.drills; old.updated=Date.now(); }
  if(ofShowOn()){ G.settings.ofMode='ask'; saveSettings(); } ofGo(old||p); renderAll(); ofTrainStart(); };
ACT.ofRestart=b=>{ if(b&&b.dataset.v==='ask'){ G.settings.ofMode='ask'; saveSettings(); } ofTrainStart(); };
ACT.ofMissed=b=>{ OFQ.again=null; closeModal(); const d=G.plan.drills.find(x=>x.id===b.dataset.id); if(!d) return; G.drill=d; resetEditor(); renderAll(); animPlay(); };

/* ---------------- 🙋 make the call: adding one to a drill ---------------- */
function ofRenderCalls(){ let box=$('#ofCallBox'); const cap=$('#capBox'); if(!cap) return; if(!box){ box=document.createElement('div'); box.id='ofCallBox'; cap.after(box); }
  const cs=callsOf(G.drill), show=ofOn()||cs.length; box.hidden=!show; if(!show) return;
  box.innerHTML=`<div class="fld" style="margin-bottom:2px">🙋 Make the call <span class="note">(the drill stops and asks)</span></div>${cs.map((c,i)=>`<div class="ofc"><span>After step ${+c.after}</span><b>${esc(c.q)}</b>${canEdit()?`<button class="sm" data-act="ofDelCall" data-v="${i}" aria-label="Remove this question">✕</button>`:''}</div>`).join('')}${canEdit()?'<button class="sm" data-act="ofAddCall">＋ Add a call</button>':''}`; }
const OF_KINDS={icing:['Icing or not?',['Icing','No icing'],['icing','washout']],offside:['Offside or not?',['Offside','Onside'],['delayed','washout']],penalty:['Penalty or play on?',['Penalty','Play on'],['delayed','washout']]};
ACT.ofAddCall=()=>{ if(!G.drill.lines.length){ toast('Draw some lines first, then add the call'); return; } const n=maxStep();
  openModal(`<h3>🙋 Make the call</h3><p class="note" style="margin-top:0">The drill plays, stops after the step you pick, and asks.</p>
   <label class="fld">Stop after<select id="ofcStep" class="pbsel">${[...Array(n)].map((_,i)=>`<option value="${i+1}"${i===n-1?' selected':''}>Step ${i+1}</option>`).join('')}</select></label>
   <label class="fld">Question<select id="ofcKind" class="pbsel">${Object.entries(OF_KINDS).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select></label>
   <label class="fld">Right answer<select id="ofcAns" class="pbsel"></select></label>
   <label class="fld">What to ask<input id="ofcQ" maxlength="140" placeholder="What did you see?"></label>
   <label class="fld">Why <span class="note">(shown after the answer)</span><input id="ofcWhy" maxlength="240"></label>
   <div class="row"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" data-act="ofSaveCall">Add</button></div>`);
  const f=()=>{ $('#ofcAns').innerHTML=OF_KINDS[$('#ofcKind').value][1].map((o,i)=>`<option value="${i}">${o}</option>`).join(''); }; f(); $('#ofcKind').addEventListener('change',f); };
ACT.ofSaveCall=()=>{ const K=OF_KINDS[$('#ofcKind').value], ans=+$('#ofcAns').value; G.drill.calls=[...callsOf(G.drill),{after:+$('#ofcStep').value,q:$('#ofcQ').value.trim()||K[0],opts:[...K[1]],ans,why:$('#ofcWhy').value.trim(),sig:K[2][ans],stop:!ans}];
  touch(); saveNow(); closeModal(); renderDrawer(); toast('Added. Press Play to try it.'); };
ACT.ofDelCall=b=>{ G.drill.calls=callsOf(G.drill).filter((_,i)=>i!==+b.dataset.v); if(!G.drill.calls.length) delete G.drill.calls; touch(); saveNow(); renderDrawer(); };

/* ---------------- ✋ signals ---------------- */
const sgArrowsH=()=>`<button class="btn" data-act="sgArrows" aria-pressed="${sgArrows()}">➰ Arrows: ${sgArrows()?'On':'Off'}</button>`;
ACT.sgArrows=b=>{ G.settings.sigArrows=!sgArrows(); saveSettings(); b.outerHTML=sgArrowsH(); };
ACT.ofSignals=()=>{ closeDrawer(); openModal(`<div class="shead" style="margin-bottom:6px"><h3>✋ Signals</h3><button class="btn" data-act="closeModal">Close</button></div><div class="row" style="justify-content:flex-start;margin:0 0 4px"><button class="btn pri" data-act="sgQuiz">🙋 Quiz me</button><button class="btn" data-act="sgQuiz" data-v="test">📝 Test me</button>${sgArrowsH()}</div><p class="note" style="margin:2px 0 0">Tap a signal to pause it.</p>
  ${['Lines','Penalties'].map(c=>`<div class="mlab" style="margin-top:8px">${c==='Lines'?'Play and lines':c}</div><div class="sgg">${SIGNALS.filter(s=>s.cat===c).map(s=>`<div class="sgc">${signalClip(s)}<b>${esc(s.name)}</b><small>${esc(s.how)}</small></div>`).join('')}</div>`).join('')}`); modal.querySelector('.mcard').classList.add('wide'); };
// The quiz: ten signals, as practice or as a test (quizui.js).
function sgStart(test,list){ qzStart({icon:'✋',test,tools:sgArrowsH,answered:(s,ok)=>opScore({mode:'signal',id:s.id,ok}),qs:list.map(s=>({item:s,text:'Which signal is this?',pic:signalClip(s,'Which signal is this?'),thumb:signalClip(s),right:s.name,wrong:ofShuffle(SIGNALS.filter(x=>x!==s)).slice(0,3).map(x=>x.name),why:s.how})),
  over:()=>`<button class="btn" data-act="ofSignals">See all signals</button><button class="btn" data-act="opOpen">📈 My progress</button><button class="btn pri" data-act="sgQuiz" data-v="${test?'test':''}">Go again</button>`}); }
ACT.sgQuiz=b=>sgStart(b.dataset.v==='test',ofShuffle(SIGNALS).slice(0,10));
OFP_RUN.signal=ss=>{ closeDrawer(); sgStart(false,ofShuffle(ss)); };

/* ---------------- start ---------------- */
if(OF_PAGE){ G.linkQ='?officials'; G.tutFile='officials.json'; setTimeout(sgKeep,5000); const s=$('#splash .sub'); if(s) s.textContent='Hockey Officiating'; } // shared links open this page too
ofPack();
const ofCss=document.createElement('style'); ofCss.textContent=`body.offmode .pbtabs,body.offmode #addDrillBox [data-act=pbAdd]{display:none}#planList .pitem[hidden],#planList .pseason[hidden]{display:none}

#drawer[data-scr=drill] #ofNote,#ofNote[hidden]{display:none}#ofNote{margin:2px 2px 8px}
#ofCall{flex:0 0 auto;box-sizing:border-box;width:100%;background:#fff;color:#0f172a;border-top:3px solid #ea580c;padding:10px max(14px,calc(50% - 320px))}
#capView.ofcapb{position:static;flex:0 0 auto;transform:none;box-sizing:border-box;width:100%;max-width:none;min-height:56px;border-radius:0;display:flex;align-items:center;justify-content:center;padding:6px 14px}#capView.ofcapb[hidden]{display:none}#capView.ofcapt:not(.ofcapb){bottom:auto;top:10px}
#ofCall[hidden],body.ofasking #ctx,body.ofasking #snapBar,body.ofasking #capView{display:none!important}
body.ofplay #ctx,body.ofplay #snapBar,body.ofplay #capView{display:none!important}
/* While a play with a call runs, the card is always there at one size, so the rink never jumps or turns, and it never covers the rink. */
#ofCall:not([hidden]){display:flex;flex-direction:column}body.ofplay #ofCall{height:286px}#ofCall .ofr,#ofCall .ofq{flex:1 1 auto;min-height:0;overflow:auto}#ofCall .ofo{flex:0 0 auto}
@media (max-width:1100px){body.ofplay #tools{display:none!important}}
@media (max-width:1100px) and (orientation:portrait){body.ofplay #ofCall{height:min(326px,48vh)}}
/* Your own call: the longest question or answer fits in 210px on Mac and iPad and 270 on a phone (54 more with a mixed game's scoreboard), so the rink gets the rest. */
@media (min-width:641px){body.ofplay.ofmine #ofCall{height:210px;padding-left:max(14px,calc(50% - 400px));padding-right:max(14px,calc(50% - 400px))}}
@media (min-width:641px) and (min-height:501px){body.ofplay.ofmine #ofCall:has(.mxh){height:264px}body.ofmine #ofCall .ofsig sg-clip{width:60px;margin:0 auto}}
@media (max-width:640px) and (orientation:portrait){body.ofplay.ofmine #ofCall{height:min(270px,48vh)}body.ofplay.ofmine #ofCall:has(.mxh){height:min(326px,48vh)}}
@media ${LAND_MQ}{#mainCol{position:relative}#ofCall,body.ofplay #ofCall,body.ofplay.ofmine #ofCall{position:absolute;z-index:6;left:0;top:46px;bottom:54px;width:300px;height:auto;padding:8px 10px;border-top:0;border-right:3px solid #ea580c}body.ofplay #stage{margin-left:303px}.ofmode button{font-size:12.5px;min-height:36px}.ofshow .ofsig{flex-basis:76px}.ofshow .ofsig sg-clip{width:76px}.ofshow .oft2>b{font-size:16px}#ofCall .oft2 p{font-size:13.5px}}
.ofmode{display:flex;border-bottom:2px solid #e2e8f0;margin-bottom:9px;max-width:420px}.ofmode button{flex:1;min-height:42px;border:0;border-radius:0;margin-bottom:-2px;background:none;font:700 14px/1.1 inherit;font-family:inherit;color:#334155;padding:4px 6px}.ofmode button[aria-pressed=true]{color:#0f172a;box-shadow:inset 0 -4px 0 #c2410c}
.oftap{flex:1 1 200px;margin:0;align-self:center;font-weight:700;font-size:16px;color:#1d4ed8}.ofshow{min-height:150px}.ofshow .ofsig{flex-basis:112px}.ofshow .ofsig sg-clip{width:112px}.ofshow .oft2>small{font-weight:700;color:#9a3412;font-size:13px}.ofshow .oft2>b{display:block;font-size:18px;line-height:1.25}.ofwait{height:149px;border-radius:9px;background:#e2e8f0;display:grid;place-items:center;font-size:34px}.ofsay{font-size:17px!important;font-weight:700}
@keyframes ofPulse{50%{r:6.4px;opacity:.65}}.ofpulse{animation:ofPulse 1.2s infinite}@keyframes ofTweet{0%{opacity:0}30%{opacity:1}100%{opacity:0}}.oftweet{opacity:0;animation:ofTweet .7s 2}@media (prefers-reduced-motion:reduce){.ofpulse,.oftweet{animation:none;opacity:1}}
#ofBig{position:absolute;inset:0;z-index:7;overflow:hidden;background:linear-gradient(#1c2b44,#5b7493 62%,#c9d8e8 75%,#eef4fa);animation:ofIn .45s ease-out}@keyframes ofIn{from{opacity:0;transform:scale(.6)}}#ofBig sg-clip{position:absolute;height:100%;left:46%;transform:translateX(-62%);border-radius:0}#ofBig .ofbub{position:absolute;left:58%;top:34%;background:#fff;color:#0f172a;border-radius:18px;padding:14px 18px;font:800 clamp(18px,3.2vw,30px)/1.25 inherit;font-family:inherit;max-width:min(40%,360px);box-shadow:0 8px 26px rgba(15,23,42,.35)}#ofBig .ofx{position:absolute;right:10px;top:10px;min-height:44px;border:0;border-radius:11px;background:#fff;font-weight:700;padding:6px 14px;color:#0f172a}#ofBig.d3{inset:auto 0 0 0;overflow:visible;background:none;animation:none;pointer-events:none}#ofBig.d3 .ofbub,#ofBig.d3.tall .ofbub{position:relative;left:auto;right:auto;top:auto;bottom:auto;max-width:560px;margin:0 auto 14px;width:fit-content;text-align:center}#ofBig.d3 .ofx{pointer-events:auto;top:auto;bottom:14px}.ofmrow{display:flex;gap:8px}.ofmrow .ofmode{flex:1 1 260px}#ofCall .ofmode:has(:nth-child(3)){max-width:540px}#ofBar .ofmrow .ofmode{flex:1}body.of3d .ofshow{min-height:0}body.of3d.ofplay #ofCall{height:250px}body.of3d #v3hint,body.of3d.of3close #v3bar{display:none}#ofBig.d3.tall{display:block}#ofBig.d3.tall .ofbub{display:none}#ofBig.d3.tall .ofx{position:absolute}@media (max-width:1100px) and (orientation:portrait){body.of3d.ofplay #ofCall{height:min(262px,42vh)}}@media (max-width:640px){#ofCall .ofmrow .ofmode button{font-size:12.5px}}@media ${LAND_MQ}{body.of3d.ofplay #ofCall{height:auto}#ofCall .ofmrow{flex-direction:column;gap:0}.ofmrow .ofmode{flex:none}}#ofBig.tall sg-clip{left:50%;transform:translateX(-50%)}#ofBig.tall .ofbub{left:6%;right:6%;top:auto;bottom:14px;max-width:none;text-align:center}
.ofq small{display:block;font-weight:700;color:#9a3412;font-size:13px}.ofq b{display:block;font-size:17px;line-height:1.3;margin:2px 0 10px}
.ofo{display:flex;gap:8px;flex-wrap:wrap}.ofo button{flex:1 1 130px;min-height:48px;border:1.5px solid #cbd5e1;border-radius:12px;background:#f8fafc;font:700 16px/1.2 inherit;font-family:inherit;color:#0f172a;padding:6px 10px}.ofo button.pri{background:#1d4ed8;border-color:#1d4ed8;color:#fff}
/* The choices sit right under the question 56px tall, more only when the words need it. Colors go by place (A orange, B navy, C violet, D teal), never by
   right or wrong, and stay away from the green and red of an answer and the blue and red of the teams. */
#ofCall .ofq:has(+.ofpick),#ofCall .ofq:has(+.ofspot){flex:0 1 auto}#ofCall .ofpick{flex:0 0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}
/* Color tab: a white card with the letter on a block of color. */
:is(.ofpick,.oebt) button{--c:#c2410c;display:flex;align-items:center;justify-content:flex-start;gap:12px;min-width:0;border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;color:#0f172a;padding:0 10px 0 0;overflow:hidden;text-align:left;box-shadow:0 1px 3px rgba(15,23,42,.12);touch-action:manipulation;transition:transform .08s}.ofpick button{min-height:56px;font-size:17px;font-weight:800}
:is(.ofpick,.oebt) button:nth-child(2){--c:#1e293b}:is(.ofpick,.oebt) button:nth-child(3){--c:#6d28d9}:is(.ofpick,.oebt) button:nth-child(4){--c:#0f766e}:is(.ofpick,.oebt) button i{flex:0 0 44px;align-self:stretch;background:var(--c);color:#fff;display:grid;place-items:center;font:800 18px/1 -apple-system,Helvetica,Arial,sans-serif}:is(.ofpick,.oebt) button span{min-width:0;padding:6px 0;overflow-wrap:break-word}
:is(.ofpick,.oebt) button:active{transform:scale(.98);background:#fff7ed}:is(.ofpick,.oebt) button:focus-visible{outline:3px solid #1d4ed8;outline-offset:2px}@media (hover:hover){:is(.ofpick,.oebt) button:hover{border-color:var(--c)}}
.ofspot .oftap{border:2px dashed #1d4ed8;border-radius:12px;background:#eff6ff;padding:12px 14px}.ofspot button{flex:0 1 170px}
.ofr{display:flex;gap:12px;margin-bottom:10px}.ofsig{flex:0 0 84px;text-align:center}.ofsig sg-clip{width:84px}.ofsig small{font-size:11.5px;font-weight:700;line-height:1.15;display:block}
.oft2 b{font-size:17px}.oft2 b.ok{color:#15803d}.oft2 b.no{color:#b91c1c}.oft2 p{margin:4px 0 6px;font-size:14.5px;line-height:1.4}.oft2 small{color:#475569;font-size:12.5px}
.ofc{display:flex;gap:7px;align-items:center;font-size:13px;margin:4px 0}.ofc span{flex:0 0 auto;color:#475569}.ofc b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sgg{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px;margin-top:4px}.sgc{border:1px solid #cbd5e1;border-radius:12px;padding:8px;text-align:center;background:#f8fafc}.sgc sg-clip{margin-bottom:6px}sg-clip{display:block;position:relative;aspect-ratio:3/4;border-radius:9px;overflow:hidden;background:linear-gradient(#1c2b44,#5b7493 62%,#c9d8e8 75%,#eef4fa);cursor:pointer}sg-clip.flat{background:none;cursor:default}sg-clip>*{position:absolute;inset:0;width:100%;height:100%;display:block}sg-clip video{object-fit:cover}sg-clip g path{fill:none;stroke:#f97316;stroke-width:5;stroke-linecap:round;stroke-linejoin:round}sg-clip g .h{fill:#f97316}sg-clip g .o{stroke:#fff;stroke-width:9}.sgc b{display:block;font-size:14px;line-height:1.2}.sgc small{display:block;font-size:12.5px;line-height:1.35;color:#475569;margin-top:3px;text-align:left}
@media (max-width:640px){#ofCall .ofpick{grid-template-columns:1fr 1fr}.ofpick button:nth-child(3):last-child{grid-column:1/-1}.ofpick button{font-size:16px;padding-right:6px;gap:9px}.ofpick button i{flex-basis:34px;font-size:16px}}.oflong button{font-size:15px;line-height:1.18}.oflong button i{flex-basis:32px;font-size:15px}
@media ${LAND_MQ}{#ofCall .ofpick{grid-template-columns:1fr 1fr;gap:6px}.ofpick button:nth-child(3):last-child{grid-column:1/-1}.ofpick button{font-size:14.5px;min-height:44px;padding-right:4px;gap:7px}.ofpick button i{flex-basis:26px;font-size:14px}.ofpick button span{padding:3px 0}.oflong button{font-size:13px;gap:6px}.oflong button i{flex-basis:20px;font-size:12px}#ofCall .ofmode{margin-bottom:5px}#ofCall .ofq b{font-size:14.5px;line-height:1.25;margin-bottom:6px}}
@media (max-width:340px){.ofpick:has(:nth-child(3)) button{min-height:44px!important}#ofCall .ofq:has(+.ofpick :nth-child(3)) b{font-size:14.5px;line-height:1.25;margin-bottom:6px}#ofCall .ofmode{margin-bottom:6px}}
/* A small phone held sideways: three or four choices need the room, so the switch waits until the call is made. */
@media (orientation:landscape) and (max-height:360px){#ofCall:has(.ofpick :nth-child(3)) .ofmrow{display:none}}
@media (max-width:400px){#ofCall{padding:9px 11px}.ofq b{font-size:15.5px;margin-bottom:8px}.ofo button{min-height:44px;font-size:15px;flex-basis:110px}.ofsig{flex-basis:64px}.ofsig sg-clip{width:64px}.oft2 p{font-size:13.5px}.sgg{grid-template-columns:1fr 1fr}.ofpick button{min-height:52px;font-size:15px;padding-right:5px;gap:8px}.ofpick button i{flex-basis:30px;font-size:15px}.ofpick button span{padding:3px 0}.oflong button{font-size:13.5px;gap:7px}.oflong button i{flex-basis:22px;font-size:13px}.ofpick:has(:nth-child(3)) button{min-height:48px}.ofspot .oftap{flex-basis:130px;padding:7px 10px;font-size:14.5px}.ofspot button{flex-basis:104px}}`; document.head.append(ofCss);
