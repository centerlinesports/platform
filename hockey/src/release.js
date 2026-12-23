// 🫱 The release signal (USA Hockey Basic Officials Manual 2025, pages 24 and 37). The linesman who dropped the puck in an end zone,
// or waved off an icing, skates backward to just outside the blue line. Once there: one motion out to the side and diagonally down,
// with the arm closest to center ice. It tells the partner that the line is covered, and the partner backs into the neutral zone.
//
// Nothing is saved for it. It is read from how the linesmen move, so a drill of your own gets it too: one linesman comes from deep in
// the zone to just outside the blue line, and in the next step the other one leaves that blue line toward the red line.
import { G } from '../../shared/planner/g.js';
import { world } from '../../shared/planner/state.js';
import { V3 } from '../../shared/planner/view3d.js';
import { o3On } from './show3d.js';
import { sgGive } from './signal3d.js';

const RL_EARLY=.35, RL_HOLD=1.9; // seconds: it starts just before the linesman is there, and lasts this far into the next step
// Where each linesman is as a step starts: d is the distance from the red line, side the end of the rink.
const rlAt=(st,id)=>{ const p=st&&st.startPos[id]; return p&&{x:p.x,y:p.y,d:Math.abs(p.x-100),side:Math.sign(p.x-100)}; };
// [{id, partner, step (the partner's), arm, y}] for a built timeline.
export function releasesOf(steps){ const lin=G.drill.objects.filter(o=>o.type==='linesman'), out=[]; if(lin.length<2) return out;
  for(let k=1;k<steps.length;k++) for(const a of lin){ const p=rlAt(steps[k],a.id), was=[rlAt(steps[k-1],a.id),rlAt(steps[k-2],a.id)];
    if(!p||p.d<20||p.d>25||Math.min(p.y,85-p.y)>12||!was.some(q=>q&&q.side===p.side&&q.d>45)||!(was[0].d>p.d+8)) continue; // set, just outside the line, from deep
    for(const b of lin){ if(b===a) continue; const q=rlAt(steps[k],b.id), tr=steps[k].tracks.find(t=>t.actor===b.id), e=tr&&tr.S.pts[tr.S.pts.length-1]; // the partner has held the line until now
      if(!q||q.side!==p.side||q.d<20||q.d>34||!e||Math.abs(e.x-100)>q.d-6||(e.x-100)*p.side<-2) continue;
      // He faces across the ice from his boards, so center ice is on his right or on his left.
      out.push({id:a.id,partner:b.id,step:k,y:p.y,arm:(p.y<42.5)===(p.side>0)?'release':'releaseL'}); break; } }
  return out; }

const rlG=document.createElementNS('http://www.w3.org/2000/svg','g'); rlG.id='ofRelease'; rlG.setAttribute('pointer-events','none'); world.append(rlG);
let rlFor=null, rlList=[], rlOn=null;
const rlOff=()=>{ if(rlOn){ sgGive(rlOn.id,null); rlOn=null; } if(rlG.firstChild) rlG.innerHTML=''; };
// On the flat rink: a ring around him, an arrow toward center ice, and the word.
function rlDraw(r){ const p=G.frame.pos[r.id]; if(!p) return; const s=p.x>100?-1:1, up=p.y<42.5?1:-1,
    at=G.rot?`${p.x-s*7.5} ${p.y+up*4}`:`${p.x} ${p.y+up*8}`; // a tall phone turns the rink: the word goes behind him, clear of the caption
  rlG.innerHTML=`<circle cx="${p.x}" cy="${p.y}" r="4.1" fill="none" stroke="#f97316" stroke-width="1.2"/><path d="M${p.x+s*4.8} ${p.y}h${s*6}m${-s*2.4} -2.2l${s*2.4} 2.2l${-s*2.4} 2.2" fill="none" stroke="#f97316" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(${at}) rotate(${-G.rot||0})"><text text-anchor="middle" dominant-baseline="central" font-size="4.2" font-weight="800" fill="#c2410c" stroke="#fff" stroke-width="1" paint-order="stroke">Release</text></g>`; }
G.hooks.frame.push(()=>{ const A=G.A; if(!A||!A.steps){ rlFor=null; return rlOff(); }
  if(rlFor!==A.steps){ rlOff(); rlFor=A.steps; rlList=releasesOf(A.steps); }
  const now=rlList.find(r=>{ if(A.si===r.step) return A.t<RL_HOLD; if(A.si!==r.step-1) return false; const tr=A.steps[A.si].tracks.find(t=>t.actor===r.id); return !!tr&&A.t>tr.dur-RL_EARLY; });
  if(!now) return rlOff();
  if(o3On()||G.cam==='3d'){ if(rlG.firstChild) rlG.innerHTML=''; if(rlOn!==now){ rlOff(); rlOn=now; sgGive(now.id,now.arm,{head:now.y<42.5?Math.PI/2:-Math.PI/2}); } }
  else rlDraw(now); });
(G.hooks.stop=G.hooks.stop||[]).push(why=>{ if(why==='reset'){ rlFor=null; rlOff(); } }); // stopped, or another drill
