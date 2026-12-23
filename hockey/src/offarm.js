// ✋ An official's arm straight up in a practice drill: a delayed penalty, or the end of the visitors' line change.
//
// Any line of that official can carry it: arms:[from,to], the first and last step the arm is up. So it works for someone who stands
// still, and only the built-in drills use it. (The "Make the call" plays have their own signals: showcall.js.)
import { G } from '../../shared/planner/g.js';
import { world } from '../../shared/planner/state.js';
import { V3 } from '../../shared/planner/view3d.js';

const oaG=document.createElementNS('http://www.w3.org/2000/svg','g'); oaG.id='ofArms'; oaG.setAttribute('pointer-events','none'); world.append(oaG);
let oaFor=null, oaList=[], oaKey='';
// [{id, from, to}] with steps counted from 0, for a built timeline.
export const armsOf=steps=>steps.flatMap((st,i)=>st.tracks.filter(t=>t.actor&&t.l.arms).map(t=>({id:t.actor,from:i-(t.l.step-t.l.arms[0]),to:i-(t.l.step-t.l.arms[1])})));
const oaShow=on=>{ const key=on.map(a=>a.id).join(); if(key===oaKey) return; if(oaKey||key) V3.offShow=key?Object.fromEntries(on.map(a=>[a.id,'up'])):null; oaKey=key; V3.dirty=V3.moving=true; };
G.hooks.frame.push(()=>{ const A=G.A, flat=G.cam!=='3d'; if(!A||!A.steps){ oaFor=null; oaShow([]); if(oaG.firstChild) oaG.innerHTML=''; return; }
  if(oaFor!==A.steps){ oaFor=A.steps; oaList=armsOf(A.steps); }
  const on=oaList.filter(a=>A.si>=a.from&&A.si<=a.to); oaShow(on);
  const h=flat?on.map(a=>{ const p=G.frame.pos[a.id]; return p?`<g transform="translate(${p.x} ${p.y}) rotate(${-G.rot||0})"><circle r="4.1" fill="none" stroke="#f97316" stroke-width="1.2"/><text y="-7" text-anchor="middle" dominant-baseline="central" font-size="4.2" font-weight="800" fill="#c2410c" stroke="#fff" stroke-width="1" paint-order="stroke">Arm up</text></g>`:''; }).join(''):'';
  if(oaG.innerHTML!==h) oaG.innerHTML=h; });
(G.hooks.stop=G.hooks.stop||[]).push(why=>{ if(why==='reset'){ oaFor=null; oaShow([]); oaG.innerHTML=''; } });
