// 🦓 Official's eyes: make the call in 3D from where the official is standing, against the clock.
//
// The camera is the official's: their spot on the ice, at eye height, turning with the puck. Players get in the way, labels
// and lines are gone, and play does not stop to ask. The two buttons are live from the start: call it before it happens and
// it is too early, wait past the clock and it is too late. Then the same moment is played again slowly from straight above.
//
// Offside is different (oeRead: the plays whose moment is the blue line). The whistle does not wait for anyone: the instant the
// puck is in, it blows, everybody stops and the linesman points to the face-off spot. So the call has to be made before the puck
// gets to the line, with no clock, and it can be changed until then. When it is onside there is no whistle and play carries on.
//
// The plays, and what drill.eyes can say, are in eyeplays.js.
// officials.js calls oeFrame on every frame of a play in this mode; the 3D view's camera calls oeStep.
import { G } from '../../shared/planner/g.js';
import { ACT } from '../../shared/planner/actions.js';
import { animDraw, animPause, animPlay } from '../../shared/planner/anim.js';
import { saveSettings } from '../../shared/planner/data.js';
import { sndPlay, sndUnlock } from '../../shared/planner/sound.js';
import { rosterOf, stage } from '../../shared/planner/state.js';
import { esc } from '../../shared/planner/util.js';
import { V3, v3Size, v3X, v3Z } from '../../shared/planner/view3d.js';
import { v3AimStick, v3Hold, v3Reach } from '../../shared/planner/rig3d.js';
import { EYE_PLAYS } from './eyeplays.js';
import { CALL_DRILLS, OFFICIAL_PLANS } from './offdrills.js';
import { O3, o3Event, o3Lines, o3Ready, o3View } from './show3d.js';
import { ofWhen } from './showcall.js';
import { sgNow, sgStop } from './signal3d.js';
import { signalClip } from './sigclips.js';
import { oeIcon } from './eyeicon.js';
import { signalById, sigBy } from './signals.js';

CALL_DRILLS.push(...EYE_PLAYS); // before officials.js lists them
const oePlan=(id,name,note,on)=>{ const ds=EYE_PLAYS.filter(e=>on(e.drill.eyes.as)); return {id,name,note:`${ds.length} plays in 3D, ${note}`,train:true,drills:ds.map(e=>e.id)}; };
OFFICIAL_PLANS.push(oePlan('ofEyes','Official’s eyes','against the clock',()=>true),oePlan('ofEyesL','Official’s eyes: linesman','offside and icing',a=>a!=='R'),oePlan('ofEyesR','Official’s eyes: referee','goals and penalties',a=>a==='R'));
export const oePlanOn=id=>/^ofEyes/.test(id||'');

/* ---------------- the mode ---------------- */
export const oeOf=d=>d&&d.eyes&&typeof d.eyes==='object'&&G.drill.objects.some(o=>o.tag===d.eyes.as)?d.eyes:null;
export const oeOn=()=>G.settings.ofMode==='eyes'&&!!oeOf(G.drill)&&!!window.WebGLRenderingContext;
export const OE={s:null}; window.OE=OE; // test hook
const OE_CLOCK=[5,3,2], oeLimit=()=>OE_CLOCK.includes(+G.settings.ofEyeT)?+G.settings.ofEyeT:3;
export const oeMe=()=>G.drill.objects.find(o=>(o.type==='ref'||o.type==='linesman')&&o.tag===G.drill.eyes.as);
const oeTitle=o=>o.type==='ref'?'the referee':'Linesman '+o.tag.slice(1);
const oeBar=()=>{ let b=document.getElementById('oeClock'); if(!b){ b=document.createElement('div'); b.id='oeClock'; b.innerHTML='<i></i><b></b>'; b.setAttribute('aria-hidden','true'); stage.append(b); } return b; };
export function oeKey(E,steps){ const x=E.k==='line'?126.4:E.k&&+E.k.x; if(x){ const w=ofWhen(steps,x); if(w) return w; } if(E.k==='shot'){ const l=G.drill.lines.find(l=>l.kind==='shot'), si=l?l.step-1:0; return [si,.27*steps[si].tracks.find(t=>t.l===l).move+.03]; } const [st,f]=Array.isArray(E.k)?E.k:[steps.length,1]; return [st-1,steps[st-1].dur*f]; }

// The whistle is part of these plays, so it is heard even where the planner's drill sounds are off (they start off). 🔊 on the card turns it off.
const oeLoud=()=>G.settings.eyeSnd!==false;
function oeAloud(go){ if(!oeLoud()) return; const S=G.settings, was=S.sound, mute=S.soundMute; S.sound=true; S.soundMute={}; try{ go(); }finally{ S.sound=was; S.soundMute=mute; } }
const oeTweet=()=>oeAloud(()=>sndPlay('refTweet'));
ACT.oeSnd=()=>{ G.settings.eyeSnd=!oeLoud(); saveSettings(); oeAloud(()=>{ sndUnlock(); sndPlay('refTweet'); }); if(OE.s) oeCard(OE.s); };
const oeRead=s=>s.E.k==='line';
// Called from officials.js on every frame of the play. fin(ok, seconds): the score. next(): the button after the answer, as html.
export function oeFrame(c,box,next,fin,again){ const A=G.A, s=OE.s; if(s&&s.A===A&&s.drill===G.drill){ if(A.si>0&&A.t<0) A.t=0; if(s.st==='play'||s.st==='on') oeWatch(s); return; }
  oeStop(); const me=oeMe(), n=OE.s={A,c,box,next,fin,drill:G.drill,me,E:G.drill.eyes,st:'load',t0:performance.now(),hot:null}; n.key=oeKey(n.E,A.steps); n.last=[A.steps.length-1,A.steps[A.steps.length-1].dur];
  animPause(); document.body.classList.add('of3d','oeon'); oeCard(n);
  setTimeout(()=>{ if(OE.s!==n) return; if(G.cam!=='3d'){ OE.auto=true; o3View('3d'); } const wait=()=>{ if(OE.s!==n) return; if(G.cam!=='3d'&&performance.now()-n.t0>1500){ G.settings.ofMode='ask'; oeStop(); again(); return; } // no 3D here: the flat question instead
    if(G.cam==='3d') o3Lines(false); if((!o3Ready()||V3.texDirty||V3.texBusy)&&performance.now()-n.t0<15000){ n.tm=setTimeout(wait,120); return; } oeEyes(n); n.st='ready'; oeCard(n); if(OE.run){ n.tm=setTimeout(()=>{ if(OE.s===n&&n.st==='ready') oeStart(n); },2600); } }; wait(); },0); }
function oeStart(n){ clearTimeout(n.tm); oeAloud(sndUnlock); OE.run=true; n.st='play'; n.pick=null; n.A.si=0; n.A.t=0; n.A.done=false; V3.prev.clear(); oeCard(n); if(!V3.manual) animPlay(); }
ACT.oeStart=()=>{ if(OE.s&&OE.s.st==='ready') oeStart(OE.s); };
export function oeStop(){ const s=OE.s; if(!s) return; oeUncall(); clearTimeout(s.tm); OE.s=null; document.body.classList.remove('oeon','of3d'); oeBar().hidden=true; oeNaked(false); for(const e of V3.objs.values()) if(e.oeFell) oeUp(e); V3.povCam=null; V3.povFov=0; V3.noTap=false; if(/^(pov|above)$/.test(V3.preset)){ V3.preset='tv'; V3.pov=null; if(V3.on) ACT.v3preset({dataset:{v:'tv'}}); } o3Lines(true); }
export const oeEnd=()=>{ OE.run=false; oeStop(); if(OE.auto){ OE.auto=false; o3View('flat'); } };

/* ---------------- the eyes ---------------- */
function oeEyes(s){ V3.preset='pov'; V3.pov=s.me.id; V3.povYaw=V3.povPitch=0; V3.tw=null; V3.noTap=true; s.gaze=null; o3Lines(false); V3.povCam=()=>{ oeStep(); oeCam(s); }; V3.dirty=V3.moving=true; }
// Nothing an official would not see: no numbers over heads, no ring under the puck carrier. They come back for the replay.
function oeNaked(on){ for(const e of V3.objs.values()){ if(e.lab&&e.lab.visible===on) e.lab.visible=!on; if(on&&e.ring) e.ring.visible=false; } if(V3.hlG) V3.hlG.visible=!on; V3.dirty=true; }
function oeCam(s){ oeNaked(true); const e=V3.objs.get(s.me.id); if(!e) return; const F=G.frame, p=e.g.position, pk=G.drill.objects.find(o=>o.type==='puck'), pe=pk&&V3.objs.get(pk.id), now=sgNow(), dt=Math.min(.1,Math.max(0,now-(s.camT||now))); let q=pe?pe.g.position:{x:0,z:0}; s.camT=now;
  // The head turns with the puck, a touch late, and looks at the players' waist height rather than at the ice.
  const lk=s.E.look&&oeWho(s.E.look.who), le=lk&&V3.objs.get(lk.id); if(le) q={x:q.x+(le.g.position.x-q.x)*s.E.look.mix,z:q.z+(le.g.position.z-q.z)*s.E.look.mix};
  const ty=1.9, k=s.gaze?1-Math.exp(-dt*7):1, g=s.gaze=s.gaze||{x:q.x,z:q.z}; g.x+=(q.x-g.x)*k; g.z+=(q.z-g.z)*k;
  const mv=Math.min(1,e.mv||0), ph=e.phase||0, eye=5.35*v3Size()/1.25*1.02+Math.sin(ph)*.05*mv, dx=g.x-p.x, dz=g.z-p.z, d=Math.hypot(dx,dz)||1, a=Math.atan2(dz,dx)+V3.povYaw, sway=Math.sin(ph/2)*.09*mv;
  const w=(52-20*Math.min(1,Math.max(0,(d-18)/70)))*(s.E.close||1);
  const X=p.x+Math.cos(a)*.35-Math.sin(a)*sway, Z=p.z+Math.sin(a)*.35+Math.cos(a)*sway, asp=V3.cam.aspect, pitch=Math.atan2(ty-eye,Math.max(12,d))+V3.povPitch-(asp<1.2?.13*Math.min(1,w/44)**2:0); // an upright phone shows more ice and less roof
  // Eyes narrow in on what is far away. The width of the view is what is kept, so an upright phone sees as much as a wide screen.
  const fov=2*Math.atan(Math.tan(w*Math.PI/360)/Math.max(.62,Math.min(asp,1.5)))*180/Math.PI; s.fov=s.fov?s.fov+(fov-s.fov)*Math.min(1,dt*3):fov; V3.povFov=s.fov; if(Math.abs(V3.cam.fov-s.fov)>.01){ V3.cam.fov=s.fov; V3.cam.updateProjectionMatrix(); }
  V3.cam.position.set(X,eye,Z); V3.cam.lookAt(X+Math.cos(a)*40,eye+Math.tan(pitch)*40,Z+Math.sin(a)*40); V3.dirty=true; if(F) V3.moving=true; }

/* ---------------- falls and sticks ---------------- */
export function oeWho(k){ return G.drill.objects.find(o=>o.type==='player'&&o.team===k[0]&&(k[1]==='G'?o.role==='G':o.role!=='G'&&String(o.num)===k.slice(1))); }
const oeSince=(A,f)=>{ let t=A.t-f.at*A.steps[f.step-1].dur; for(let i=f.step-1;i<A.si;i++) t+=A.steps[i].dur; return A.si<f.step-1?-1:t; }; // seconds since that moment
function oeUp(e){ e.oeFell=false; e.root.position.y=e.oeY||0; e.root.rotation.z=0; e.root.rotation.x=0; }
function oeFall(e,t){ const k=Math.max(0,Math.min(1,t/.42)), z=k*k*(3-2*k); if(e.oeY===undefined) e.oeY=e.root.position.y; if(k<=0){ if(e.oeFell) oeUp(e); return; } e.oeFell=true; e.root.rotation.z-=1.32*z; e.root.rotation.x+=.25*z; e.root.position.y=e.oeY+.55*z; V3.moving=true; }
// The stick goes where the keys say, and both hands stay on it.
function oeStick(e,t,keys){ const end=keys[keys.length-1]; if(!e.stick||!e.arms||t<=0||t>=end[0]&&end[1]===keys[0][1]) return; const P=p=>new V3.T.Vector3(...p); let i=0; while(i<keys.length-2&&t>keys[i+1][0]) i++; const [t0,b0,h0]=keys[i], [t1,b1,h1]=keys[i+1], k=Math.max(0,Math.min(1,(t-t0)/(t1-t0))), z=k*k*(3-2*k), B=P(b0).lerp(P(b1),z), top=P(h0).lerp(P(h1),z);
  v3AimStick(e.stick,B,top,P([1,0,-.12])); e.g.updateMatrixWorld(true); const ax=top.clone().sub(B).normalize(), Ls=e.stick.userData.L, at=s=>e.chest.worldToLocal(B.clone().addScaledVector(ax,s).applyMatrix4(e.root.matrixWorld)); const [L,R]=e.arms; V3.moving=true;
  if(R.hold&&!e.goalie){ const lo=at(Ls*.6), hi=at(Ls-.23), y=hi.clone().sub(lo).normalize(), edge=P([1,0,0]).applyQuaternion(e.stick.quaternion).transformDirection(e.root.matrixWorld).transformDirection(e.chest.matrixWorld.clone().invert()); v3Hold(L,hi,y,edge); v3Hold(R,lo,y); return; } // 🧤 gloves closed round the shaft
  v3Reach(L,at(Ls-.22)); v3Reach(R,at(Ls*.6)); }
{ const was=V3.after; V3.after=()=>{ if(was) was(); const s=OE.s, A=G.A; if(!s) return;
  for(const e of V3.objs.values()) if(e.goalie){ const out=e.g.position.x>0?Math.PI:0, h=-e.g.rotation.y, d=Math.atan2(Math.sin(h-out),Math.cos(h-out)); if(Math.abs(d)>1.1) e.g.rotation.y=-(out+Math.sign(d)*1.1); } // a goalkeeper looks over a shoulder, and does not turn round to face the net
  if(!A) return; const on=(f,go)=>{ const o=oeWho(f.who), e=o&&V3.objs.get(o.id); if(e&&e.root) go(e,oeSince(A,f)); }; for(const f of s.E.stick||[]) on(f,(e,t)=>oeStick(e,t,f.keys)); for(const f of s.E.fall||[]) on(f,oeFall); }; }

/* ---------------- the clock ---------------- */
const oePast=(A,k)=>A.si>k[0]||A.si===k[0]&&A.t>=k[1]-1e-6;
export function oeWatch(s){ const A=s.A; if(oeRead(s)){ if(s.st==='play'&&oePast(A,s.key)) oeLine(s); else if(s.st==='on'&&oePast(A,s.last)&&A.playing){ animPause(); s.tm=setTimeout(()=>{ if(OE.s===s&&s.st==='on') oeAbove(s); },V3.manual?0:900); } return; } if(!s.hot&&oePast(A,s.key)) s.hot=sgNow(); if(oePast(A,s.last)&&A.playing) animPause(); }
export function oeStep(){ const s=OE.s; if(!s) return; if(s.rep) oeReplay(s); if(s.st==='above'&&s.E.tilt) for(const e of V3.objs.values()) if(e.ring&&e.ring.visible){ e.ring.visible=false; V3.dirty=true; } // the ring would cover the goal line
  const b=oeBar(), on=s.st==='play'&&s.hot!=null; b.hidden=!on; if(!on) return; const lim=oeLimit(), left=lim-(sgNow()-s.hot); if(left<=0){ oeAnswer(null); return; }
  b.firstChild.style.transform=`scaleX(${left/lim})`; b.classList.toggle('low',left<lim*.4); b.lastChild.textContent=Math.ceil(left); }
// The puck is over the blue line. Offside: whistle, stop and point, all in this one frame. Onside: the game goes on.
function oeLine(s){ const c=s.c, A=s.A; s.hot=sgNow(); s.sec=null; s.ok=s.pick===+c.ans; s.how=s.pick==null?'none':s.ok?'ok':'no'; s.fin(s.ok,null); // scored first: the card's last button depends on it
  if(c.sig==='offside'){ animPause(); A.si=s.key[0]; A.t=s.key[1]; oeAbove(s,true); } else { s.st='on'; oeCard(s); } }
ACT.oeAns=b=>{ const s=OE.s; if(!s||!oeRead(s)){ oeAnswer(+b.dataset.v); return; } if(s.st!=='play') return; s.pick=+b.dataset.v; s.box.querySelectorAll('.oebt button').forEach((x,k)=>x.setAttribute('aria-pressed',k===s.pick)); };
ACT.oeClock=b=>{ G.settings.ofEyeT=+b.dataset.v; saveSettings(); if(OE.s) oeCard(OE.s); };
function oeAnswer(pick){ const s=OE.s; if(!s||s.st!=='play') return; const c=s.c, early=pick!=null&&s.hot==null, late=pick==null; s.sec=s.hot==null?null:sgNow()-s.hot; s.ok=!early&&!late&&pick===+c.ans; s.how=early?'early':late?'late':s.ok?'ok':'no'; s.st='done';
  if(s.A.playing) animPause(); if(c.stop&&!late) oeTweet(); s.fin(s.ok,s.sec); oeBar().hidden=true; oeCard(s);
  s.tm=setTimeout(()=>{ if(OE.s===s) oeAbove(s); },V3.manual?0:1100); }

/* ---------------- the replay from above ---------------- */
function oeAbove(s,live){ oeUncall(); clearTimeout(s.tm); if(s.A.playing) animPause(); const [x,y]=s.E.focus, A=s.A, c=V3.cam.position, aim={x:v3X(x),y:0,z:v3Z(y)}, asp=V3.cam.aspect, r=s.E.up*(asp<1.2?1.2/Math.max(.7,asp):1), dx=c.x-aim.x, dy=c.y, dz=c.z-aim.z, R=Math.hypot(dx,dy,dz)||1;
  V3.povCam=null; V3.povFov=0; V3.pov=null; V3.noTap=false; V3.preset='above'; oeNaked(!!s.E.tilt); V3.lastF=undefined; const from={t:{...aim},r:R,phi:Math.acos(dy/R),theta:Math.atan2(dx,dz)}, to={t:{...aim},r,phi:s.E.tilt||.0015,theta:s.E.tilt?Math.PI/2:0}; V3.ctl=V3.manual?to:from; V3.tw=V3.manual?null:{from,to,t0:performance.now(),dur:900};
  if(live){ s.rep=null; s.st='above'; oeCall(s); oeCard(s); return; } // no replay first: this is the moment itself
  let si=s.key[0], t=s.key[1]-.8; while(t<0&&si>0){ si--; t+=A.steps[si].dur; } s.rep={si,t:Math.max(0,t),was:sgNow()}; V3.prev.clear(); s.st='above'; oeCard(s); }
function oeReplay(s){ const A=s.A, R=s.rep, now=sgNow(), dt=Math.min(.1,now-R.was); R.was=now; R.t+=dt*.4; if(R.t>=A.steps[R.si].dur&&R.si<s.key[0]){ R.t-=A.steps[R.si].dur; R.si++; } if(R.si>=s.key[0]&&R.t>=s.key[1]){ R.si=s.key[0]; R.t=s.key[1]; s.rep=null; oeCall(s); }
  A.si=R.si; A.t=R.t; A.playing=false; animDraw(); V3.moving=V3.dirty=true; }
{ const was=V3.camMix; V3.camMix=look=>{ if(was) was(look); if(OE.s) oeStep(); }; }
// Offside: the instant the puck is in, the linesman blows the whistle and points to the face-off spot, in one motion. The view
// leans down to show the linesman's arm and the spot together.
function oeCall(s){ const c=s.c; if(c.sig!=='offside'||!c.spot) return; oeTweet(); o3Event({o:s.me,sig:'offside',w:1,stop:1,point:1,spot:1},c.spot); const sp=c.spot[0], a=V3.objs.get(s.me.id).g.position, b={x:v3X(sp[0]),z:v3Z(sp[1])}, t=Math.tan(V3.cam.fov*Math.PI/360), r=Math.max(34,(Math.abs(a.z-b.z)/2+7)/(t*V3.cam.aspect)+6), from={...V3.ctl,t:{...V3.ctl.t}}, to={...from,t:{x:(a.x+b.x)/2,y:0,z:(a.z+b.z)/2},r,phi:.98,theta:Math.PI/2};
  // A narrow screen would show the linesman tiny that way: look over the linesman's shoulder instead, along the arm to the spot.
  if(r>60){ const dx=b.x-a.x, dz=b.z-a.z, d=Math.hypot(dx,dz)||1, at=19; to.t={x:a.x+dx/d*at,y:3,z:a.z+dz/d*at}; to.r=60; to.phi=.86; to.theta=Math.atan2(-dx,-dz)-.3; }
  if(V3.manual) V3.ctl=to; else V3.tw={from,to,t0:performance.now(),dur:700}; V3.moving=V3.dirty=true; }
function oeUncall(){ if(!O3.ev) return; O3.ev=O3.shot=null; V3.offShow=null; sgStop(); }
ACT.oeAbove=()=>{ if(OE.s&&/^(above|on)$/.test(OE.s.st)) oeAbove(OE.s); };
ACT.oeAgain=()=>{ const s=OE.s; if(!s) return; oeUncall(); s.rep=null; clearTimeout(s.tm); s.hot=null; s.again=true; oeEyes(s); oeStart(s); };

// {A1} in a play's words is that player, by the number on the sweater.
const oeSay=t=>String(t||'').replace(/\{([AB]\d+)\}/g,(m,k)=>{ const o=oeWho(k), v=o&&V3.objs.get(o.id), r=o&&rosterOf(o); return (k[0]==='A'?'Blue ':'Red ')+(v&&v.kit&&v.kit.num||r&&r.num||k.slice(1)); });

/* ---------------- the card ---------------- */
function oeCard(s){ const c=s.c, who=oeTitle(s.me), x=s.box; let h;
  if(s.st==='load') h=`<div class="ofq"><small>${oeIcon(17)} Official’s eyes</small><b>Getting on the ice…</b></div>`;
  else if(s.st==='ready') h=`<div class="ofq"><small>${oeIcon(17)} You are ${esc(who)}</small><b>${esc(s.E.watch||'')}</b></div>${oeRead(s)?`<div class="oetip">Make your call before the puck gets to the line. If it’s offside, the whistle goes at once.</div>`:`<div class="oeck"><span>Clock</span>${OE_CLOCK.map(n=>`<button data-act="oeClock" data-v="${n}" aria-pressed="${n===oeLimit()}">${n} s</button>`).join('')}</div>`}<div class="ofo"><button class="oesnd" data-act="oeSnd" aria-pressed="${oeLoud()}" aria-label="Whistle sound">${oeLoud()?'🔊':'🔇'}</button><button class="pri" data-act="oeStart">Start ▸</button></div>`;
  else if(s.st==='play') h=`<div class="ofq oeq"><small>${oeIcon(17)} You are ${esc(who)}</small><b>${esc(c.q)}</b></div><div class="oebt">${c.opts.map((o,k)=>`<button data-act="oeAns" data-v="${k}"><i aria-hidden="true">${'ABCD'[k]}</i><span>${esc(o)}</span></button>`).join('')}</div>`;
  else { const sg=c.sig&&signalById(sigBy(c.sig,s.me.type==='ref')), t={ok:'✓ Right',no:'✗ Not this time',early:'✗ Too early',late:'✗ Too late',none:c.sig==='offside'?'✗ The whistle beat you':'✗ No call made'}[s.how], lead=s.how==='early'?'You called it before it happened. ':s.how==='late'?'The clock ran out. ':'';
    h=`<div class="ofr">${sg?`<div class="ofsig">${signalClip(sg)}<small>${esc(s.E.sign||sg.name)}</small></div>`:''}<div class="oft2"><b class="${s.ok?'ok':'no'}">${t}: ${esc(c.opts[c.ans])}</b><p>${esc(lead+oeSay(c.why))}</p><small>${s.sec!=null&&s.how!=='late'?`You took ${s.sec.toFixed(1)} s`:''}</small></div></div><div class="ofo"><button data-act="oeAgain">${oeIcon(20)} My eyes again</button><button data-act="oeAbove">⤒ From above</button>${s.next()}</div>`; }
  x.innerHTML=h; x.hidden=false; }

const oeCss=document.createElement('style'); oeCss.textContent=`#oeClock{position:absolute;z-index:6;left:0;right:0;top:0;height:12px;background:rgba(15,23,42,.55);pointer-events:none}#oeClock[hidden]{display:none}#oeClock i{position:absolute;inset:0;background:#22c55e;transform-origin:left}#oeClock b{position:absolute;top:18px;left:50%;transform:translateX(-50%);min-width:52px;text-align:center;border-radius:26px;padding:4px 0;font:800 32px/44px -apple-system,Helvetica,Arial,sans-serif;color:#fff;background:rgba(15,23,42,.72)}#oeClock.low i{background:#ef4444}#oeClock.low b{background:#dc2626}
body.oeon #v3bar,body.oeon #v3hint,body.oeon #tools,body.oeon #animBar{display:none!important}body.oeon.ofplay #ofCall{height:216px}
.oebt{display:flex;gap:10px;flex:1 1 auto}/* the same Color tab look as Make the call (.ofpick in officials.js), larger because these are against the clock */
.oebt button{flex:1;min-height:76px;font:800 21px/1.15 -apple-system,Helvetica,Arial,sans-serif}#ofCall .oebt button i{flex-basis:52px;font-size:21px}
#ofCall .ofo .oesnd{flex:0 0 58px}.oetip{font-size:14.5px;line-height:1.35;margin:4px 0 8px;color:#334155}.oebt button[aria-pressed=true]{background:#ffedd5;border-color:#ea580c}#ofCall .oeq{flex:0 0 auto;margin-bottom:8px}.oeck{display:flex;align-items:center;gap:8px;font-weight:700;margin:4px 0 8px}.oeck button{min-height:42px;min-width:56px;border:2px solid #cbd5e1;border-radius:11px;background:#fff;color:#0f172a;font:700 15px -apple-system,Helvetica,Arial,sans-serif}.oeck button[aria-pressed=true]{border-color:#ea580c;background:#fff7ed}
@media (max-width:1100px) and (orientation:portrait){body.oeon.ofplay #ofCall{height:min(204px,40vh)}}@media (max-width:640px){.oebt button{font-size:18px}#ofCall .oebt button i{flex-basis:38px;font-size:18px}#ofCall .ofo button{padding-left:8px;padding-right:8px}}
@media (orientation:landscape) and (max-height:500px){body.oeon.ofplay #ofCall{height:auto}.oebt{flex-direction:column}}`; document.head.append(oeCss);
