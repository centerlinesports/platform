// 🦓 Official's eyes: make the call in 3D from where the official is standing, against the clock.
//
// The camera is the official's: their spot on the ice, at eye height, turning with the puck. Players get in the way, labels
// and lines are gone, and play does not stop to ask. The two buttons are live from the start: call it before it happens and
// it is too early, wait past the clock and it is too late. Then the same moment is played again slowly from straight above.
//
//   EYE_PLAYS   the plays. drill.eyes={as, k, focus, up, watch, fall}:
//     as      the tag of the official whose eyes these are (L1, L2, R)
//     k       the moment the clock starts: 'line' (the puck crosses the blue line), 'shot' (it leaves the stick) or [step, share]
//     focus   where the replay looks, [x, y]; up: how high it is, in feet
//     tilt    the replay looks from above and behind the net, leaning this far (from straight above, the crossbar hides the goal line)
//     watch   what to look for, said before the play
//     sign    what to call the signal, when its own name says something else
//     fall    {who, step, at, by}: this player goes down at that share of the step
//   Each play is a normal drill with one question in `calls`, so Make the call and Show me the call can use it too.
//   Times are written in seconds (go), and one step flows into the next without the usual pause.
// officials.js calls oeFrame on every frame of a play in this mode; the 3D view's camera calls oeStep.
import { G } from '../../shared/planner/g.js';
import { ACT } from '../../shared/planner/actions.js';
import { animDraw, animPause, animPlay } from '../../shared/planner/anim.js';
import { normDrill, saveSettings } from '../../shared/planner/data.js';
import { lineGeom } from '../../shared/planner/geometry.js';
import { sndPlay } from '../../shared/planner/sound.js';
import { rosterOf, stage } from '../../shared/planner/state.js';
import { esc } from '../../shared/planner/util.js';
import { V3, v3Size, v3X, v3Z } from '../../shared/planner/view3d.js';
import { CALL_DRILLS, OFFICIAL_PLANS } from './offdrills.js';
import { ofLevel } from './offlevel.js';
import { oBlu, oL, oLin, oLn, oP, oPuck, oR, oRed, oRef } from './offkit.js';
import { KIND } from './sport.js';
import { o3Lines, o3Ready, o3View } from './show3d.js';
import { ofWhen } from './showcall.js';
import { sgNow } from './signal3d.js';
import { signalClip } from './sigclips.js';
import { signalById, sigBy } from './signals.js';

/* ---------------- the plays ---------------- */
const oeGo=(kind,step,pts,sec,delay=0,x={})=>{ const c={A:oBlu,B:oRed,L:oLin,R:oRef}[x.c]||'#111827', L=lineGeom(pts.map(([x,y])=>({x,y}))).len; return oLn(kind,step,pts,c,{delay,speed:+(L/(KIND[kind].speed*sec)).toFixed(3)}); };
const oeA={c:'A'}, oeB={c:'B'}, oeL={c:'L'}, oeR={c:'R'}; // whose line it is (not A or B: A is a name the page uses)
const oeOff=['Offside','Onside'], oeIce=['Arm up: possible icing','No icing'], oeNet=['Goal','No goal'], oePen=['Tripping','No penalty'];
// One rush, two endings: the winger on the near side is in too soon, or drags a skate behind the line.
const oeRush=off=>({objs:[oL('L1',127,5.5),oL('L2',74,79.5),oR('R',56,74),oP('G',1,'B',185.5,42.5),oP('F',1,'A',62,50),oPuck(64,50),oP('F',2,'A',off?69:58,25),oP('F',3,'A',52,66),oP('D',4,'B',116,15.5),oP('D',5,'B',116,40),oP('F',3,'B',56,38)],
  lines:[oeGo('carry',1,[[62,50],[92,50],[126,48],[156,46],[178,40]],5.3,0,oeA),oeGo('skate',1,[[off?69:58,25],[100,24],[130,23],[172,28]],off?4.95:5.3,0,oeA),oeGo('skate',1,[[52,66],[100,66],[160,60]],5.3,0,oeA),
    oeGo('back',1,[[116,15.5],[133,15.5],[146,20]],5.3,.2,oeB),oeGo('back',1,[[116,40],[136,40],[158,42],[176,43]],5.2,0,oeB),oeGo('skate',1,[[56,38],[110,37],[150,38]],5.2,.1,oeB),
    oeGo('back',1,[[127,5.5],[123.6,5.5]],1.6,3.6,oeL),oeGo('skate',1,[[74,79.5],[112,79.5]],4,.4,oeL),oeGo('skate',1,[[56,74],[130,75]],5,.2,oeR)]});
// The back linesman judges where the puck left the stick: before the red line it can be icing.
const oeDump=ice=>{ const x=ice?93:101; return {objs:[oL('L1',127,5.5),oL('L2',62,79.5),oR('R',58,14),oP('G',1,'B',185.5,42.5),oP('D',4,'A',52,46),oPuck(54,46),oP('F',2,'A',62,66),oP('F',3,'A',70,24),oP('F',1,'B',74,40),oP('F',2,'B',80,62),oP('D',4,'B',120,30),oP('D',5,'B',118,56)],
  lines:[oeGo('carry',1,[[52,46],[74,50],[x,52]],ice?2.35:2.75,0,oeA),oeGo('skate',1,[[74,40],[84,46],[x-2,48.5]],ice?2.3:2.7,0,oeB),oeGo('skate',1,[[62,66],[84,66],[x+2,65]],ice?2.35:2.75,0,oeA),oeGo('skate',1,[[80,62],[88,62],[x+3,60]],ice?2.3:2.7,0,oeB),
    oeGo('skate',1,[[70,24],[96,22]],2.4,0,oeA),oeGo('back',1,[[120,30],[134,30]],2.3,0,oeB),oeGo('back',1,[[118,56],[132,55]],2.3,0,oeB),oeGo('skate',1,[[62,79.5],[84,79.5]],2.3,0,oeL),oeGo('skate',1,[[58,14],[80,13]],2.3,0,oeR),
    oeGo('shot',2,[[x+2,52],[150,62],[194,70]],2.6),oeGo('skate',2,[[x,52],[x+4,51]],1.4,.4,oeA),oeGo('skate',2,[[x+2,65],[128,66]],2.6,0,oeA),oeGo('back',2,[[134,30],[156,40]],2.5,0,oeB),oeGo('back',2,[[132,55],[150,54]],2.5,0,oeB),oeGo('skate',2,[[84,79.5],[108,79.5]],2.6,0,oeL),oeGo('skate',2,[[127,5.5],[164,8]],2.5,0,oeL),oeGo('skate',2,[[80,13],[108,14]],2.6,0,oeR)]}; };
// A shot, a rebound and a pile in front. The puck slides in, or stops on the line.
const oeNetPlay=goal=>({objs:[oL('L1',123.2,5.5),oL('L2',112.5,79.5),oR('R',187,20.5),oP('G',1,'B',184.6,43.6),oP('F',1,'A',150,64),oPuck(152,63),oP('F',2,'A',172,30),oP('F',3,'A',168,46),oP('D',4,'B',178,31),oP('D',5,'B',175,49),oP('F',3,'B',158,58)],
  lines:[oeGo('carry',1,[[150,64],[160,60],[166,55]],1.3,0,oeA),oeGo('skate',1,[[172,30],[179.5,34],[183,37.2]],1.5,0,oeA),oeGo('skate',1,[[178,31],[182.5,31.5],[186,34]],1.5,.1,oeB),oeGo('skate',1,[[168,46],[176,43.5]],1.3,0,oeA),oeGo('back',1,[[175,49],[179,47.5]],1.2,0,oeB),oeGo('skate',1,[[158,58],[163,56]],1.2,.1,oeB),
    oeGo('shot',2,[[167.6,54],[183.6,43.6]],.75),oeGo('skate',2,[[176,43.5],[180.5,41.4]],.7,0,oeA),
    oeGo('pass',3,[[183.6,43.6],[goal?191.2:188.75,40.9]],goal?.42:.3,.55),oeGo('skate',3,[[183,37.2],[184.4,38.6]],1,0,oeA),oeGo('skate',3,[[186,34],[186.6,36]],1,0,oeB),oeGo('back',3,[[184.6,43.6],[186.4,42.4]],.9,.1,oeB),oeGo('skate',3,[[180.5,41.4],[182.6,41.2]],.9,0,oeA)]});
const oeTrip={objs:[oL('L1',123.2,5.5),oL('L2',112.5,79.5),oR('R',187,20.5),oP('G',1,'B',185,42.5),oP('F',1,'A',148,66),oPuck(150,66),oP('F',2,'A',178,22),oP('F',3,'A',150,30),oP('D',4,'B',141,68),oP('D',5,'B',182,30),oP('F',3,'B',160,28)],
  lines:[oeGo('carry',1,[[148,66],[158,60],[166,50],[169,43]],1.7,0,oeA),oeGo('skate',1,[[141,68],[154,63.5],[163,54],[166.4,46.6]],1.72,0,oeB),oeGo('skate',1,[[178,22],[175,27],[171.5,31.5]],1.7,0,oeA),oeGo('skate',1,[[182,30],[179,34],[177.5,36.5]],1.6,0,oeB),oeGo('skate',1,[[160,28],[164,33]],1.5,.1,oeB),oeGo('skate',1,[[150,30],[154,40]],1.6,0,oeA),
    oeGo('skate',2,[[169,43],[171.5,37],[172.6,34]],.95,0,oeA),oeGo('pass',2,[[169.6,41.1],[176,31.5],[181,27]],1.3),oeGo('skate',2,[[166.4,46.6],[168.5,43],[170,41]],1,0,oeB),oeGo('skate',2,[[177.5,36.5],[180,30],[181,27.5]],1.4,.2,oeB),oeGo('skate',2,[[171.5,31.5],[169,28]],1.3,.2,oeA),oeGo('skate',2,[[164,33],[166,30]],1.2,.2,oeB)]};
const oeD=(id,name,p,eyes,tags,q,opts,ans,why,sig)=>({id,tags:[...tags,ofLevel(id),'Make the call','Official’s eyes'],starter:true,drill:normDrill({name,minutes:2,view:'full',notes:'See it from the official’s place on the ice and make the call.',objects:p.objs,lines:p.lines,captions:{},eyes,calls:[{after:Math.max(...p.lines.map(l=>l.step)),q,opts,ans,why,sig,...(/^(Offside|Goal|Tripping)/.test(opts[ans])?{stop:true}:{})}]})});
const oeW1='Watch the skates and the puck at the blue line.', oeW2='Where is the puck when it leaves the stick, before the red line or past it?', oeW3='Find the puck. Did all of it cross the goal line?';
export const EYE_PLAYS=[
  oeD('oe-1','Rush over the line 1',oeRush(true),{as:'L1',k:'line',focus:[126,33],up:58,watch:oeW1},['Offside'],'Offside or onside?',oeOff,0,'The near winger had both skates over the blue line before the puck got there (Rule 630(a)).','offside'),
  oeD('oe-2','Rush over the line 2',oeRush(false),{as:'L1',k:'line',focus:[126,33],up:58,watch:oeW1},['Offside'],'Offside or onside?',oeOff,1,'The near winger was still behind the blue line when the puck crossed it (Rule 630(a)).','washout'),
  oeD('oe-3','Long shot down the ice 1',oeDump(true),{as:'L2',k:'shot',focus:[99,55],up:50,watch:oeW2,sign:'Arm up'},['Icing'],'Can it be icing?',oeIce,0,'It left the stick on Blue’s side of the red line, so it can be icing. Call “Icing!” and put the arm up. The front linesman takes it from there (Rule 624(a)).','delayed'),
  oeD('oe-4','Long shot down the ice 2',oeDump(false),{as:'L2',k:'shot',focus:[99,55],up:50,watch:oeW2},['Icing'],'Can it be icing?',oeIce,1,'Blue had the red line before the puck left the stick, so it was never icing and the arm stays down (Rule 624, Note).','washout'),
  oeD('oe-5','Pile in front of the net 1',oeNetPlay(true),{as:'R',k:[3,1],focus:[187.6,41],up:21,tilt:.55,watch:oeW3},['Goals'],'Goal or no goal?',oeNet,0,'All of the puck crossed the goal line, between the posts (Rule 617(a)).','goal'),
  oeD('oe-6','Pile in front of the net 2',oeNetPlay(false),{as:'R',k:[3,1],focus:[187.6,41],up:21,tilt:.55,watch:oeW3},['Goals'],'Goal or no goal?',oeNet,1,'The puck stopped on the goal line. All of it has to be across (Rule 617(a)).','washout'),
  oeD('oe-7','Cutting to the middle',oeTrip,{as:'R',k:[2,.12],focus:[170,42],up:26,watch:'Watch the sticks and skates behind the puck.',fall:{who:'A1',by:'B4',step:2,at:.06}},['Penalties'],'Penalty or play on?',oePen,0,'{B4} put the stick in front of the skates from behind and took {A1} down (Rule 639).','tripping')];

CALL_DRILLS.push(...EYE_PLAYS); // before officials.js lists them
OFFICIAL_PLANS.push({id:'ofEyes',name:'Official’s eyes',note:EYE_PLAYS.length+' plays in 3D, against the clock',train:true,drills:EYE_PLAYS.map(e=>e.id)});

/* ---------------- the mode ---------------- */
export const oeOf=d=>d&&d.eyes&&typeof d.eyes==='object'&&G.drill.objects.some(o=>o.tag===d.eyes.as)?d.eyes:null;
export const oeOn=()=>G.settings.ofMode==='eyes'&&!!oeOf(G.drill)&&!!window.WebGLRenderingContext;
export const OE={s:null}; window.OE=OE; // test hook
const OE_CLOCK=[5,3,2], oeLimit=()=>OE_CLOCK.includes(+G.settings.ofEyeT)?+G.settings.ofEyeT:3;
const oeMe=()=>G.drill.objects.find(o=>(o.type==='ref'||o.type==='linesman')&&o.tag===G.drill.eyes.as);
const oeTitle=o=>o.type==='ref'?'the referee':'Linesman '+o.tag.slice(1);
const oeBar=()=>{ let b=document.getElementById('oeClock'); if(!b){ b=document.createElement('div'); b.id='oeClock'; b.innerHTML='<i></i><b></b>'; b.setAttribute('aria-hidden','true'); stage.append(b); } return b; };
function oeKey(E,steps){ if(E.k==='line'){ const w=ofWhen(steps,126.4); if(w) return w; } if(E.k==='shot'){ const l=G.drill.lines.find(l=>l.kind==='shot'), si=l?l.step-1:0; return [si,.27*steps[si].tracks.find(t=>t.l===l).move+.03]; } const [st,f]=Array.isArray(E.k)?E.k:[steps.length,1]; return [st-1,steps[st-1].dur*f]; }

// Called from officials.js on every frame of the play. fin(ok, seconds): the score. next(): the button after the answer, as html.
export function oeFrame(c,box,next,fin,again){ const A=G.A, s=OE.s; if(s&&s.A===A&&s.drill===G.drill){ if(A.si>0&&A.t<0) A.t=0; if(s.st==='play') oeWatch(s); return; }
  oeStop(); const me=oeMe(), n=OE.s={A,c,box,next,fin,drill:G.drill,me,E:G.drill.eyes,st:'load',t0:performance.now(),hot:null}; n.key=oeKey(n.E,A.steps); n.last=[A.steps.length-1,A.steps[A.steps.length-1].dur];
  animPause(); document.body.classList.add('of3d','oeon'); oeCard(n);
  setTimeout(()=>{ if(OE.s!==n) return; if(G.cam!=='3d'){ OE.auto=true; o3View('3d'); } const wait=()=>{ if(OE.s!==n) return; if(G.cam!=='3d'&&performance.now()-n.t0>1500){ G.settings.ofMode='ask'; oeStop(); again(); return; } // no 3D here: the flat question instead
    if(G.cam==='3d') o3Lines(false); if((!o3Ready()||V3.texDirty||V3.texBusy)&&performance.now()-n.t0<15000){ n.tm=setTimeout(wait,120); return; } oeEyes(n); n.st='ready'; oeCard(n); if(OE.run){ n.tm=setTimeout(()=>{ if(OE.s===n&&n.st==='ready') oeStart(n); },2600); } }; wait(); },0); }
function oeStart(n){ clearTimeout(n.tm); OE.run=true; n.st='play'; n.A.si=0; n.A.t=0; n.A.done=false; V3.prev.clear(); oeCard(n); if(!V3.manual) animPlay(); }
ACT.oeStart=()=>{ if(OE.s&&OE.s.st==='ready') oeStart(OE.s); };
export function oeStop(){ const s=OE.s; if(!s) return; clearTimeout(s.tm); OE.s=null; document.body.classList.remove('oeon','of3d'); oeBar().hidden=true; oeNaked(false); for(const e of V3.objs.values()) if(e.oeFell) oeUp(e); V3.povCam=null; V3.povFov=0; V3.noTap=false; if(/^(pov|above)$/.test(V3.preset)){ V3.preset='tv'; V3.pov=null; if(V3.on) ACT.v3preset({dataset:{v:'tv'}}); } o3Lines(true); }
export const oeEnd=()=>{ OE.run=false; oeStop(); if(OE.auto){ OE.auto=false; o3View('flat'); } };

/* ---------------- the eyes ---------------- */
function oeEyes(s){ V3.preset='pov'; V3.pov=s.me.id; V3.povYaw=V3.povPitch=0; V3.tw=null; V3.noTap=true; s.gaze=null; o3Lines(false); V3.povCam=()=>{ oeStep(); oeCam(s); }; V3.dirty=V3.moving=true; }
// Nothing an official would not see: no numbers over heads, no ring under the puck carrier. They come back for the replay.
function oeNaked(on){ for(const e of V3.objs.values()){ if(e.lab&&e.lab.visible===on) e.lab.visible=!on; if(on&&e.ring) e.ring.visible=false; } if(V3.hlG) V3.hlG.visible=!on; V3.dirty=true; }
function oeCam(s){ oeNaked(true); const e=V3.objs.get(s.me.id); if(!e) return; const F=G.frame, p=e.g.position, pk=G.drill.objects.find(o=>o.type==='puck'), pe=pk&&V3.objs.get(pk.id), q=pe?pe.g.position:{x:0,z:0}, now=sgNow(), dt=Math.min(.1,Math.max(0,now-(s.camT||now))); s.camT=now;
  // The head turns with the puck, a touch late, and looks at the players' waist height rather than at the ice.
  const ty=1.9, k=s.gaze?1-Math.exp(-dt*7):1, g=s.gaze=s.gaze||{x:q.x,z:q.z}; g.x+=(q.x-g.x)*k; g.z+=(q.z-g.z)*k;
  const mv=Math.min(1,e.mv||0), ph=e.phase||0, eye=5.35*v3Size()/1.25*1.02+Math.sin(ph)*.05*mv, dx=g.x-p.x, dz=g.z-p.z, d=Math.hypot(dx,dz)||1, a=Math.atan2(dz,dx)+V3.povYaw, sway=Math.sin(ph/2)*.09*mv;
  const X=p.x+Math.cos(a)*.35-Math.sin(a)*sway, Z=p.z+Math.sin(a)*.35+Math.cos(a)*sway, asp=V3.cam.aspect, pitch=Math.atan2(ty-eye,Math.max(12,d))+V3.povPitch-(asp<1.2?.13:0); // an upright phone shows more ice and less roof
  // Eyes narrow in on what is far away. The width of the view is what is kept, so an upright phone sees as much as a wide screen.
  const w=52-20*Math.min(1,Math.max(0,(d-18)/70)), fov=2*Math.atan(Math.tan(w*Math.PI/360)/Math.max(.62,Math.min(asp,1.5)))*180/Math.PI; s.fov=s.fov?s.fov+(fov-s.fov)*Math.min(1,dt*3):fov; V3.povFov=s.fov; if(Math.abs(V3.cam.fov-s.fov)>.01){ V3.cam.fov=s.fov; V3.cam.updateProjectionMatrix(); }
  V3.cam.position.set(X,eye,Z); V3.cam.lookAt(X+Math.cos(a)*40,eye+Math.tan(pitch)*40,Z+Math.sin(a)*40); V3.dirty=true; if(F) V3.moving=true; }

/* ---------------- a player goes down ---------------- */
function oeWho(k){ return G.drill.objects.find(o=>o.type==='player'&&o.team===k[0]&&String(o.num)===k.slice(1)&&o.role!=='G'); }
function oeUp(e){ e.oeFell=false; e.root.position.y=e.oeY||0; e.root.rotation.z=0; e.root.rotation.x=0; }
{ const was=V3.after; V3.after=()=>{ if(was) was(); const s=OE.s, f=s&&s.E.fall, A=G.A;
  if(s) for(const e of V3.objs.values()) if(e.goalie){ const out=e.g.position.x>0?Math.PI:0, h=-e.g.rotation.y, d=Math.atan2(Math.sin(h-out),Math.cos(h-out)); if(Math.abs(d)>1.1) e.g.rotation.y=-(out+Math.sign(d)*1.1); } // a goalkeeper looks over a shoulder, and does not turn round to face the net
  if(!f||!A) return; const o=oeWho(f.who), e=o&&V3.objs.get(o.id); if(!e||!e.root) return; const t=(A.si-(f.step-1))*99+A.t-f.at*A.steps[f.step-1].dur, k=Math.max(0,Math.min(1,t/.42)), z=k*k*(3-2*k);
  if(e.oeY===undefined) e.oeY=e.root.position.y; if(k<=0){ if(e.oeFell) oeUp(e); return; } e.oeFell=true; e.root.rotation.z-=1.32*z; e.root.rotation.x+=.25*z; e.root.position.y=e.oeY+.55*z; V3.moving=true; }; }

/* ---------------- the clock ---------------- */
const oePast=(A,k)=>A.si>k[0]||A.si===k[0]&&A.t>=k[1]-1e-6;
function oeWatch(s){ const A=s.A; if(!s.hot&&oePast(A,s.key)) s.hot=sgNow(); if(oePast(A,s.last)&&A.playing) animPause(); }
export function oeStep(){ const s=OE.s; if(!s) return; if(s.rep) oeReplay(s); if(s.st==='above'&&s.E.tilt) for(const e of V3.objs.values()) if(e.ring&&e.ring.visible){ e.ring.visible=false; V3.dirty=true; } // the ring would cover the goal line
  const b=oeBar(), on=s.st==='play'&&s.hot!=null; b.hidden=!on; if(!on) return; const lim=oeLimit(), left=lim-(sgNow()-s.hot); if(left<=0){ oeAnswer(null); return; }
  b.firstChild.style.transform=`scaleX(${left/lim})`; b.classList.toggle('low',left<lim*.4); b.lastChild.textContent=Math.ceil(left); }
ACT.oeAns=b=>oeAnswer(+b.dataset.v);
ACT.oeClock=b=>{ G.settings.ofEyeT=+b.dataset.v; saveSettings(); if(OE.s) oeCard(OE.s); };
function oeAnswer(pick){ const s=OE.s; if(!s||s.st!=='play') return; const c=s.c, early=pick!=null&&s.hot==null, late=pick==null; s.sec=s.hot==null?null:sgNow()-s.hot; s.ok=!early&&!late&&pick===+c.ans; s.how=early?'early':late?'late':s.ok?'ok':'no'; s.st='done';
  if(s.A.playing) animPause(); if(c.stop&&!late) sndPlay('refTweet'); s.fin(s.ok,s.sec); oeBar().hidden=true; oeCard(s);
  s.tm=setTimeout(()=>{ if(OE.s===s) oeAbove(s); },V3.manual?0:1100); }

/* ---------------- the replay from above ---------------- */
function oeAbove(s){ const [x,y]=s.E.focus, A=s.A, c=V3.cam.position, aim={x:v3X(x),y:0,z:v3Z(y)}, asp=V3.cam.aspect, r=s.E.up*(asp<1.2?1.2/Math.max(.7,asp):1), dx=c.x-aim.x, dy=c.y, dz=c.z-aim.z, R=Math.hypot(dx,dy,dz)||1;
  V3.povCam=null; V3.povFov=0; V3.pov=null; V3.noTap=false; V3.preset='above'; oeNaked(!!s.E.tilt); V3.lastF=undefined; const from={t:{...aim},r:R,phi:Math.acos(dy/R),theta:Math.atan2(dx,dz)}, to={t:{...aim},r,phi:s.E.tilt||.0015,theta:s.E.tilt?Math.PI/2:0}; V3.ctl=V3.manual?to:from; V3.tw=V3.manual?null:{from,to,t0:performance.now(),dur:900};
  let si=s.key[0], t=s.key[1]-.8; while(t<0&&si>0){ si--; t+=A.steps[si].dur; } s.rep={si,t:Math.max(0,t),was:sgNow()}; V3.prev.clear(); s.st='above'; oeCard(s); }
function oeReplay(s){ const A=s.A, R=s.rep, now=sgNow(), dt=Math.min(.1,now-R.was); R.was=now; R.t+=dt*.4; if(R.t>=A.steps[R.si].dur&&R.si<s.key[0]){ R.t-=A.steps[R.si].dur; R.si++; } if(R.si>=s.key[0]&&R.t>=s.key[1]){ R.si=s.key[0]; R.t=s.key[1]; s.rep=null; }
  A.si=R.si; A.t=R.t; A.playing=false; animDraw(); V3.moving=V3.dirty=true; }
{ const was=V3.camMix; V3.camMix=look=>{ if(was) was(look); if(OE.s) oeStep(); }; }
ACT.oeAbove=()=>{ if(OE.s&&OE.s.st==='above') oeAbove(OE.s); };
ACT.oeAgain=()=>{ const s=OE.s; if(!s) return; s.rep=null; clearTimeout(s.tm); s.hot=null; s.again=true; oeEyes(s); oeStart(s); };

// {A1} in a play's words is that player, by the number on the sweater.
const oeSay=t=>String(t||'').replace(/\{([AB]\d+)\}/g,(m,k)=>{ const o=oeWho(k), v=o&&V3.objs.get(o.id), r=o&&rosterOf(o); return (k[0]==='A'?'Blue ':'Red ')+(v&&v.kit&&v.kit.num||r&&r.num||k.slice(1)); });

/* ---------------- the card ---------------- */
function oeCard(s){ const c=s.c, who=oeTitle(s.me), x=s.box; let h;
  if(s.st==='load') h=`<div class="ofq"><small>🦓 Official’s eyes</small><b>Getting on the ice…</b></div>`;
  else if(s.st==='ready') h=`<div class="ofq"><small>🦓 You are ${esc(who)}</small><b>${esc(s.E.watch||'')}</b></div><div class="oeck"><span>Clock</span>${OE_CLOCK.map(n=>`<button data-act="oeClock" data-v="${n}" aria-pressed="${n===oeLimit()}">${n} s</button>`).join('')}</div><div class="ofo"><button class="pri" data-act="oeStart">Start ▸</button></div>`;
  else if(s.st==='play') h=`<div class="ofq oeq"><small>🦓 You are ${esc(who)}</small><b>${esc(c.q)}</b></div><div class="oebt">${c.opts.map((o,k)=>`<button data-act="oeAns" data-v="${k}">${esc(o)}</button>`).join('')}</div>`;
  else { const sg=c.sig&&signalById(sigBy(c.sig,s.me.type==='ref')), t={ok:'✓ Right',no:'✗ Not this time',early:'✗ Too early',late:'✗ Too late'}[s.how], lead=s.how==='early'?'You called it before it happened. ':s.how==='late'?'The clock ran out. ':'';
    h=`<div class="ofr">${sg?`<div class="ofsig">${signalClip(sg)}<small>${esc(s.E.sign||sg.name)}</small></div>`:''}<div class="oft2"><b class="${s.ok?'ok':'no'}">${t}: ${esc(c.opts[c.ans])}</b><p>${esc(lead+oeSay(c.why))}</p><small>${s.sec!=null&&s.how!=='late'?`You took ${s.sec.toFixed(1)} s`:''}</small></div></div><div class="ofo"><button data-act="oeAgain">🦓 My eyes again</button><button data-act="oeAbove">⤒ From above</button>${s.next()}</div>`; }
  x.innerHTML=h; x.hidden=false; }

const oeCss=document.createElement('style'); oeCss.textContent=`#oeClock{position:absolute;z-index:6;left:0;right:0;top:0;height:12px;background:rgba(15,23,42,.55);pointer-events:none}#oeClock[hidden]{display:none}#oeClock i{position:absolute;inset:0;background:#22c55e;transform-origin:left}#oeClock b{position:absolute;top:18px;left:50%;transform:translateX(-50%);min-width:52px;text-align:center;border-radius:26px;padding:4px 0;font:800 32px/44px -apple-system,Helvetica,Arial,sans-serif;color:#fff;background:rgba(15,23,42,.72)}#oeClock.low i{background:#ef4444}#oeClock.low b{background:#dc2626}
body.oeon #v3bar,body.oeon #v3hint,body.oeon #tools,body.oeon #animBar{display:none!important}body.oeon.ofplay #ofCall{height:216px}
.oebt{display:flex;gap:10px;flex:1 1 auto}.oebt button{flex:1;min-height:76px;border:2px solid #0f172a;border-radius:16px;background:#0f172a;color:#fff;font:800 21px/1.15 -apple-system,Helvetica,Arial,sans-serif;padding:8px 10px;touch-action:manipulation}.oebt button:active{background:#ea580c;border-color:#ea580c}
#ofCall .oeq{flex:0 0 auto;margin-bottom:8px}.oeck{display:flex;align-items:center;gap:8px;font-weight:700;margin:4px 0 8px}.oeck button{min-height:42px;min-width:56px;border:2px solid #cbd5e1;border-radius:11px;background:#fff;color:#0f172a;font:700 15px -apple-system,Helvetica,Arial,sans-serif}.oeck button[aria-pressed=true]{border-color:#ea580c;background:#fff7ed}
@media (max-width:1100px) and (orientation:portrait){body.oeon.ofplay #ofCall{height:min(204px,40vh)}}@media (max-width:640px){.oebt button{font-size:18px}#ofCall .ofo button{padding-left:8px;padding-right:8px}}
@media (orientation:landscape) and (max-height:500px){body.oeon.ofplay #ofCall{height:auto}.oebt{flex-direction:column}}`; document.head.append(oeCss);
