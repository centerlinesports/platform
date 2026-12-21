// Animation timeline and playback.
import { G } from './g.js';
import { isCarry, isSkate } from './constants.js';
import { at, lineGeom } from './geometry.js';
import { renderAnimBar, renderLines, renderObjects, renderUI } from './render.js';
import { KIND, isMover } from 'sport/sport.js';
import { maxStep, objById } from './state.js';
import { clone, toast } from './util.js';
import { hlStyle } from './highlight.js';

/* ================= animation ================= */
export function nearestId(pos,filter,p,R,claimed){ let best=null, bd=R; for(const o of G.drill.objects){ if(!filter(o)||claimed.has(o.id)) continue; const q=pos[o.id]; const d=Math.hypot(q.x-p.x,q.y-p.y); if(d<=bd){bd=d;best=o.id;} } return best; }
export function carryPos(S,d){ const p=at(S,d); return {x:p.x+p.tx*2,y:p.y+p.ty*2}; }
export function buildTimeline(){
  const pos={}; G.drill.objects.forEach(o=>pos[o.id]={x:o.x,y:o.y,rot:o.type==='resurfacer'?(o.rot||0):undefined});
  const steps=[], n=maxStep(), R=5*Math.max(1,G.settings.size);
  const mover=isMover, puckF=o=>o.type==='puck';
  for(let s=1;s<=n;s++){
    const startPos=clone(pos), tracks=[], claimed=new Set();
    for(const l of G.drill.lines.filter(l=>l.step===s)){
      if(KIND[l.kind].still) continue; // a lane (or other marking) moves nothing
      // 🎲 vary.js: a line set to Vary gets this run's bent path and a small speed change.
      const V=G.hooks.vary&&G.hooks.vary(l), S=V?V.S:lineGeom(l.points); if(S.len<0.3) continue;
      const p0=l.points[0]; let actor=null, puck=null;
      if(l.actor&&objById(l.actor)) actor=l.actor; else actor=nearestId(startPos,isSkate(l.kind)?mover:puckF,p0,R,claimed);
      if(actor) claimed.add(actor);
      if(isCarry(l.kind)){ puck=nearestId(startPos,puckF,p0,R,claimed); if(puck) claimed.add(puck); }
      const ao=actor&&objById(actor), res=ao&&ao.type==='resurfacer';
      // A kind with a fixed time (hockey's 🏒 Faceoff: whistle, lean in, drop) takes that long whatever its length.
      const K=KIND[l.kind], move=K.dur?K.dur/(l.speed||1):Math.max(0.3,S.len/((res?7:K.speed)*(l.speed||1)))*(V?V.tm:1), delay=Math.max(0,+l.delay||0), dur=delay+move;
      tracks.push({l,S,actor,puck,dur,move,delay,res,trail:res&&ao.style==='trail',vary:!!V});
      const e=S.pts[S.pts.length-1];
      if(actor){ pos[actor]={x:e.x,y:e.y}; if(res){ const q=at(S,Math.max(0,S.len-1)); pos[actor].rot=Math.atan2(e.y-q.y,e.x-q.x)*180/Math.PI; } }
      if(puck) pos[puck]=carryPos(S,S.len);
    }
    steps.push({tracks,startPos,dur:Math.max(0.6,...tracks.map(t=>t.dur))});
  }
  return steps;
}
// 🏒 Faceoff (KIND hold): the puck waits in the official's hand for the first part of the line,
// then drops onto the dot quickly. f is the share of the line's time gone; this is the share of
// its length the puck has moved.
export const dropF=(tr,f)=>{ const K=KIND[tr.l.kind]; return K&&K.hold?(f<K.hold?0:Math.min(1,(f-K.hold)/(K.fall||.12))):f; };
export function computeFrame(){
  const st=G.A.steps[G.A.si], pos=clone(st.startPos), ghosts=[], trails=[], t=Math.max(0,G.A.t);
  for(let j=0;j<G.A.si;j++) for(const tr of G.A.steps[j].tracks) if(tr.trail) trails.push(tr.S.pts);
  const flying=new Set();
  for(const tr of st.tracks){ const f=dropF(tr,Math.min(1,Math.max(0,(t-(tr.delay||0))/(tr.move||tr.dur)))), d=f*tr.S.len, p=at(tr.S,d), inAir=!isSkate(tr.l.kind)&&f>0&&f<1;
    if(tr.trail&&d>0.2){ const a=tr.S.pts.filter((q,i)=>tr.S.cum[i]<d); a.push({x:p.x,y:p.y}); trails.push(a); }
    if(tr.actor){ pos[tr.actor]=tr.res?{x:p.x,y:p.y,rot:Math.atan2(p.ty,p.tx)*180/Math.PI}:{x:p.x,y:p.y}; if(inAir) flying.add(tr.actor); } else ghosts.push({x:p.x,y:p.y,puck:!isSkate(tr.l.kind),inAir});
    if(isCarry(tr.l.kind)){ const c=carryPos(tr.S,d); if(tr.puck) pos[tr.puck]=c; else ghosts.push({...c,puck:true}); } }
  G.frame={pos,ghosts,trails,hl:puckCarriers(pos,ghosts,flying)};
}
// Who has the puck (or ball) right now: the player or coach nearest each puck that is not in the air
// (a pass or shot on its way). The puck leaving a player clears the highlight; arriving sets it.
export function puckCarriers(pos,ghosts,flying){
  const hl=new Set(); if(hlStyle()==='off') return hl;
  const R=5*Math.max(1,G.settings.size), people=G.drill.objects.filter(o=>o.type==='player'||o.type==='coach');
  const pucks=G.drill.objects.filter(o=>o.type==='puck'&&!flying.has(o.id)).map(o=>pos[o.id]).concat(ghosts.filter(g=>g.puck&&!g.inAir));
  for(const q of pucks){ let best=null, bd=R; for(const o of people){ const p=pos[o.id]; const dd=Math.hypot(p.x-q.x,p.y-q.y); if(dd<=bd){ bd=dd; best=o.id; } } if(best) hl.add(best); }
  return hl;
}
// 🎲 vary.js: a run that starts from the top gets new paths for lines set to Vary.
function freshRun(){ if(G.A&&G.hooks.newRun&&G.hooks.newRun()) G.A.steps=buildTimeline(); }
export function animInit(){ if(G.A) return true; if(!G.drill.lines.length){ toast('Draw some lines first'); return false; } if(G.hooks.newRun) G.hooks.newRun(); G.A={steps:buildTimeline(),si:0,t:0,playing:false,once:false,done:false,shownSi:-1}; return true; }
export function animReset(quiet){ cancelAnimationFrame(G.raf); for(const f of G.hooks.stop||[]) f('reset'); G.A=null; G.frame=null; if(!quiet){ renderLines(); renderObjects(); renderUI(); renderAnimBar(); } }
export function animDraw(){ computeFrame(); if(G.A.shownSi!==G.A.si){ G.A.shownSi=G.A.si; renderLines(); renderUI(); } renderObjects(); renderAnimBar(); for(const f of G.hooks.frame) f(); }
export function startLoop(){ cancelAnimationFrame(G.raf); G.lastTs=performance.now(); animDraw(); G.raf=requestAnimationFrame(tick); }
export function tick(now){
  if(!G.A||!G.A.playing) return;
  const dt=Math.min(0.05,(now-G.lastTs)/1000); G.lastTs=now; G.A.t+=dt*G.speedMul;
  const st=G.A.steps[G.A.si], last=G.A.si===G.A.steps.length-1;
  if(G.A.t>=st.dur){
    if(G.A.once){ G.A.t=st.dur; G.A.playing=false; if(last) G.A.done=true; }
    else if(!last){ G.A.si++; G.A.t=-0.4; }
    else if(G.loop){ if(G.A.t>=st.dur+1.2){ G.A.si=0; G.A.t=-0.4; freshRun(); } }
    else { G.A.t=st.dur; G.A.playing=false; G.A.done=true; }
  }
  animDraw(); if(G.A&&G.A.playing) G.raf=requestAnimationFrame(tick);
}
export function animPlay(){ if(!animInit()) return; if(G.A.playing){ animPause(); return; }
  if(G.A.done){ G.A.si=0; G.A.t=0; G.A.done=false; freshRun(); }
  // From the very start, wait for the lead-in (sound.js: the whistle blows, then the drill moves).
  if(G.A.si===0&&G.A.t===0&&G.hooks.lead) G.A.t=-G.hooks.lead();
  G.A.once=false; G.A.playing=true; startLoop(); }
export function animPause(){ if(!G.A) return; G.A.playing=false; for(const f of G.hooks.stop||[]) f('pause'); cancelAnimationFrame(G.raf); renderAnimBar(); }
export function animNext(){ if(!animInit()) return; const st=G.A.steps[G.A.si];
  if(G.A.done){ G.A.si=0; G.A.t=0; G.A.done=false; freshRun(); } else if(G.A.t>=st.dur-1e-6){ if(G.A.si<G.A.steps.length-1){ G.A.si++; G.A.t=0; } else { G.A.si=0; G.A.t=0; freshRun(); } }
  G.A.once=true; G.A.playing=true; startLoop(); }
export function animBack(){ if(!animInit()) return; G.A.playing=false; G.A.done=false; cancelAnimationFrame(G.raf);
  if(G.A.t>0.05) G.A.t=0; else if(G.A.si>0){ G.A.si--; G.A.t=0; } animDraw(); }
