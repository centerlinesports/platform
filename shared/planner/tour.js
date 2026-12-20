// 🎓 Guided first drill: a 60-second tour that has the coach make a real drill.
// Place two players, drag one, draw a pass between them and press Play. Each step
// lights up the button or the surface it needs and moves on by itself once the coach
// has done it (a 300 ms check of the drill), so it teaches by doing, not by reading.
//
// It works on a new drill, "My first drill", added to the open plan; at the end the
// coach keeps it or removes it. Offered once on a new device (after the 🟢🔵🟣 level
// picker), and any time from ⋯ → Help → 🎓 Take the tour. Every level has it.
//
// A pack opts in by importing this module after actions.js (before level.js).
import { G } from './g.js';
import { DBNAME, SSTORE } from './constants.js';
import { blankDrill } from './data.js';
import { closeMenu, closeModal, MENU_SUBS } from './menu.js';
import { ACT } from './actions.js';
import { resetEditor } from './files.js';
import { closeFly, renderAll } from './render.js';
import { canEdit, modal } from './state.js';
import { saveNow, store, touch } from './storage.js';
import { TERM, TOOL_GROUPS } from 'sport/sport.js';
import { $, esc, toast } from './util.js';

const TOUR_KEY=DBNAME+'.tour'; // 'done' once finished or turned down on this device
// The toolbar groups that hold the Player tool and the Pass line (ids differ by sport: basketball's is 'ball').
const tourGrp=t=>TOOL_GROUPS.find(g=>g.tools.includes(t))||{id:'',tools:[t],label:t};
const TOUR_PEOPLE=tourGrp('player'), TOUR_PASS=tourGrp('pass');
const tourPlayers=()=>G.drill.objects.filter(o=>o.type==='player');

(()=>{ const st=document.createElement('style'); st.id='tourCss'; st.textContent=`
#tourRing{position:fixed;z-index:60;pointer-events:none;border-radius:14px;border:3px solid #fbbf24;box-shadow:0 0 0 9999px rgba(15,23,42,.38),0 0 0 6px rgba(251,191,36,.35);transition:all .25s ease;animation:tourPulse 1.4s ease-in-out infinite}
#tourRing.board{box-shadow:0 0 0 6px rgba(251,191,36,.35);border-style:dashed}
#tourRing[hidden],#tourCard[hidden]{display:none}
@keyframes tourPulse{50%{border-color:#f59e0b;box-shadow:0 0 0 9999px rgba(15,23,42,.38),0 0 0 11px rgba(251,191,36,.18)}}
#tourRing.board{animation:none}
#tourCard{position:fixed;z-index:61;left:50%;transform:translateX(-50%);width:min(380px,calc(100vw - 16px));background:#0f172a;color:#fff;border-radius:16px;padding:14px 16px 12px;box-shadow:0 14px 40px rgba(0,0,0,.4);font-size:15px;line-height:1.4}
#tourCard.top{top:max(10px,env(safe-area-inset-top))}#tourCard.bottom{bottom:max(12px,env(safe-area-inset-bottom))}#tourCard.mid{top:50%;transform:translate(-50%,-50%)}
#tourCard h4{margin:0 0 4px;font-size:18px;display:flex;align-items:center;gap:8px}
#tourCard p{margin:0 0 10px;color:#e2e8f0}
#tourCard .tdots{display:flex;gap:5px;margin:0 0 8px}#tourCard .tdots i{width:7px;height:7px;border-radius:50%;background:#334155}#tourCard .tdots i.on{background:#fbbf24}#tourCard .tdots i.done{background:#64748b}
#tourCard .trow{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
#tourCard button{font:inherit;font-weight:700;border-radius:10px;min-height:40px;padding:0 14px;border:1px solid #475569;background:transparent;color:#fff;cursor:pointer}
#tourCard button.pri{background:#fbbf24;border-color:#fbbf24;color:#111827}
#tourCard button.lnk{border:0;padding:0 6px;color:#94a3b8;font-weight:600;margin-right:auto}
#tourCard .tdone{color:#86efac;font-weight:800}
@media print{#tourRing,#tourCard{display:none!important}}`; document.head.append(st); })();

// The steps. find() is the element to light up; done() says the coach has done it.
const TOUR_STEPS=[
  {t:`Pick ${TOUR_PEOPLE.label}`,b:()=>`Tap <b>${esc(TOUR_PEOPLE.label)}</b> in the toolbar. It places players${TOUR_PEOPLE.tools.includes('coach')?' and coaches':''}.`,
   find:()=>$(`#tools [data-act="toolGroup"][data-v="${TOUR_PEOPLE.id}"]`)||$('#tools [data-act="tool"][data-v="player"]'),
   start:()=>{ if(G.tool!=='select') G.tool='select'; }, done:()=>G.tool==='player'||TOUR_PEOPLE.tools.includes(G.tool)},
  {t:'Place two players',b:()=>`Tap the ${TERM.surface} in two places. Each tap adds a player.`,board:true,
   start:()=>{ if(!TOUR_PEOPLE.tools.includes(G.tool)||G.tool==='coach'){ G.tool='player'; closeFly(); } }, done:()=>tourPlayers().length>=2},
  {t:'Drag a player',b:()=>`Put your finger (or the mouse) on a player and drag it somewhere new. Anything on the ${TERM.surface} moves this way.`,board:true,
   start:s=>{ s.at=tourPlayers().map(o=>o.x+','+o.y).join(' '); }, done:s=>tourPlayers().map(o=>o.x+','+o.y).join(' ')!==s.at},
  {t:`Pick ${TOUR_PASS.label}`,b:()=>`Tap <b>${esc(TOUR_PASS.label)}</b>. That's where the pass${TOUR_PASS.tools.includes('shot')?' and shot':''} lines are.`,
   find:()=>$(`#tools [data-act="toolGroup"][data-v="${TOUR_PASS.id}"]`)||$('#tools [data-act="kind"][data-v="pass"]'),
   done:()=>TOUR_PASS.tools.includes(G.tool)},
  {t:'Draw the pass',b:()=>`Drag from one player to the other. Lift your finger and the pass is drawn.`,board:true,
   start:()=>{ closeFly(); if(!TOUR_PASS.tools.includes(G.tool)) G.tool='pass'; }, done:()=>G.drill.lines.some(l=>TOUR_PASS.tools.includes(l.kind))},
  {t:'Press ▶︎ Play',b:()=>`Watch your drill move. The ${TERM.ball} follows the pass.`,
   find:()=>$('#btnPlay'), start:()=>{ G.tool='select'; G.drawing=null; renderAll(); }, linger:2600, done:()=>!!(G.A&&(G.A.playing||G.A.done||G.A.si>0))}];

let TT=null; // the running tour: {i, drill, planId, timer, s (step scratch)}
export const tourRunning=()=>!!TT;

function tourEls(){ let r=$('#tourRing'), c=$('#tourCard');
  if(!r){ r=document.createElement('div'); r.id='tourRing'; r.hidden=true; document.body.append(r); }
  if(!c){ c=document.createElement('div'); c.id='tourCard'; c.setAttribute('role','dialog'); c.setAttribute('aria-live','polite'); c.hidden=true; document.body.append(c); }
  return [r,c]; }
function tourDots(i){ return `<div class="tdots" aria-hidden="true">${TOUR_STEPS.map((_,k)=>`<i class="${k===i?'on':k<i?'done':''}"></i>`).join('')}</div>`; }
function tourCardShow(html,pos){ const [,c]=tourEls(); c.className=pos; c.innerHTML=html; c.hidden=false; }

// Light up the step's target and put the card on the other half of the screen.
function tourPlace(){ if(!TT) return; const st=TOUR_STEPS[TT.i]; if(!st) return; const [r,c]=tourEls();
  const el=st.board?$('#stage'):st.find&&st.find();
  if(!el||!el.getClientRects().length){ r.hidden=true; c.className='bottom'; return; }
  if(!st.board&&!TT.scrolled){ TT.scrolled=true; try{ el.scrollIntoView({block:'nearest',inline:'center'}); }catch(e){} }
  const b=el.getBoundingClientRect(), pad=st.board?-4:5;
  Object.assign(r.style,{left:(b.left-pad)+'px',top:(b.top-pad)+'px',width:(b.width+pad*2)+'px',height:(b.height+pad*2)+'px'});
  r.classList.toggle('board',!!st.board); r.hidden=false;
  // The card covers as little as possible: on the surface steps it sits at the bottom, over the play bar.
  c.className=st.board?'bottom':(b.top+b.height/2<innerHeight/2?'bottom':'top'); }

function tourShow(){ const st=TOUR_STEPS[TT.i]; TT.s={}; TT.scrolled=false; if(st.start) st.start(TT.s); renderAll();
  tourCardShow(`${tourDots(TT.i)}<h4>${esc(st.t)}</h4><p>${st.b()}</p><div class="trow"><button class="lnk" data-act="tourEnd">End tour</button><button data-act="tourSkip">Skip</button></div>`,'bottom');
  tourPlace(); }
function tourTick(){ if(!TT) return;
  if(G.drill!==TT.drill||G.run||!canEdit()){ endTour(false); return; } // the coach went elsewhere
  const st=TOUR_STEPS[TT.i]; if(st&&!TT.s.doneAt&&st.done(TT.s)){ if(!st.linger){ tourNext(); return; } TT.s.doneAt=Date.now(); const [r,c]=tourEls(); r.hidden=true; c.hidden=true; }
  if(TT.s.doneAt){ if(Date.now()-TT.s.doneAt>=st.linger) tourNext(); return; }
  tourPlace(); }
function tourNext(){ if(!TT) return; TT.i++; if(TT.i>=TOUR_STEPS.length){ tourFinish(); return; } tourShow(); }

function tourFinish(){ clearInterval(TT.timer); TT.timer=0; const [r]=tourEls(); r.hidden=true;
  tourCardShow(`<h4>🎉 That's a drill!</h4><p>You placed players, moved one, drew a pass and played it. Every drill is made this way, then you can add more steps, cones and notes.</p>
  <p style="font-size:13.5px;color:#cbd5e1">Next: <b>▶︎ Run practice</b> runs a whole plan with a timer, <b>📚 Library</b> keeps drills you reuse, and <b>?</b> answers questions.</p>
  <div class="trow"><button data-act="tourDrop">Remove this drill</button><button class="pri" data-act="tourKeep">Keep it</button></div>`,'mid');
  tourFlag(); }

export function startTour(){
  closeMenu(); closeModal(); if(TT) endTour(false);
  if(!canEdit()||store.down){ toast('Unlock editing to take the tour'); return; }
  if(G.run&&ACT.runStop) ACT.runStop();
  if(G.cam&&G.cam!=='flat'&&ACT.cam) ACT.cam({dataset:{v:'flat'}});
  // A fresh drill in the open plan (a play, in a Playbook), so the tour never touches the coach's work.
  const d=blankDrill(G.plan.book?'My first play':'My first drill'); d.view=G.drill?G.drill.view:'full';
  d.objects=[]; d.lines=[];
  G.plan.drills.push(d); G.drill=d; resetEditor(); touch(); saveNow();
  TT={i:0,drill:d,planId:G.plan.id,s:{},timer:setInterval(tourTick,300)};
  tourShow(); }
export function endTour(done){ if(!TT) return; clearInterval(TT.timer); TT=null; const [r,c]=tourEls(); r.hidden=true; c.hidden=true; c.innerHTML='';
  tourFlag(); if(!done) toast('Tour closed. ⋯ → Help → 🎓 Take the tour starts it again'); }
function tourFlag(){ try{ localStorage.setItem(TOUR_KEY,'done'); }catch(e){} }
function tourDropDrill(){ const d=TT&&TT.drill; endTour(true); if(!d) return; const p=G.db.plans.find(x=>x.drills.includes(d)); if(!p||p.drills.length<2) return;
  p.drills.splice(p.drills.indexOf(d),1); if(G.drill===d){ G.drill=p.drills[p.drills.length-1]; resetEditor(); } touch(); saveNow(); renderAll(); toast('Drill removed'); }

ACT.tour=()=>startTour();
ACT.tourSkip=()=>tourNext();
ACT.tourEnd=()=>endTour(false);
ACT.tourKeep=()=>{ endTour(true); toast('Saved in this plan. Rename it in the Plans panel'); };
ACT.tourDrop=()=>tourDropDrill();
addEventListener('resize',()=>{ if(TT) tourPlace(); });
document.addEventListener('scroll',()=>{ if(TT) tourPlace(); },true);
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&TT&&!modal.classList.contains('show')) endTour(false); });

// ⋯ → Help → 🎓 Take the tour.
const helpList=MENU_SUBS.help[2];
MENU_SUBS.help[2]=()=>[...(G.editMode?[['tour','🎓','Take the tour','Your first drill in 60 seconds']]:[]),...helpList()];

// The offer, once per device: on a device that has never used the app, after the level picker,
// once nothing else is on screen. Test browsers never see it unless window.__tourOffer is set.
let tourFresh=false; try{ tourFresh=!localStorage.getItem(TOUR_KEY)&&!localStorage.getItem(SSTORE); }catch(e){}
const tourRobot=()=>!!navigator.webdriver&&!window.__tourOffer;
function tourOffer(tries=0){
  if(tourRobot()||!tourFresh||TT) return; try{ if(localStorage.getItem(TOUR_KEY)) return; }catch(e){ return; }
  const busy=!G.db||store.down||G.run||!canEdit()||modal.classList.contains('show')||$('#splash')||/^#./.test(location.hash)||!G.settings.level&&!!window.LEVEL;
  if(busy){ if(tries<60) setTimeout(()=>tourOffer(tries+1),1500); return; }
  tourCardShow(`<h4>🎓 Make your first drill?</h4><p>A 60-second tour: place players, draw a pass and press Play. It uses a new drill, so nothing of yours changes.</p>
  <div class="trow"><button data-act="tourNo">Not now</button><button class="pri" data-act="tour">Show me</button></div>`,'mid'); }
ACT.tourNo=()=>{ tourFlag(); const [,c]=tourEls(); c.hidden=true; toast('Anytime: ⋯ → Help → 🎓 Take the tour'); };
setTimeout(()=>tourOffer(),3200);
window.TOUR={startTour,endTour,tourOffer,running:tourRunning,TOUR_STEPS,key:TOUR_KEY};
