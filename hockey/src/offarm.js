// ✋ An official's arm straight up in a practice drill: a delayed penalty, or the end of the visitors' line change.
//
// Any line of that official can carry it: arms:[from,to], the first and last step the arm is up. So it works for someone who stands
// still, and only the built-in drills use it. A line with a delay and aim:[x,y] points at that spot while it waits: the whistle on an offside.
// (The "Make the call" plays have their own signals: showcall.js.)
import { G } from '../../shared/planner/g.js';
import { world } from '../../shared/planner/state.js';
import { V3, v3X, v3Z } from '../../shared/planner/view3d.js';
import { sgGive } from './signal3d.js';

const oaG=document.createElementNS('http://www.w3.org/2000/svg','g'); oaG.id='ofArms'; oaG.setAttribute('pointer-events','none'); world.append(oaG);
let oaFor=null, oaList=[], oaKey='', oaAims=[], oaAt=null;
// [{id, from, to}] with steps counted from 0, for a built timeline.
export const armsOf=steps=>steps.flatMap((st,i)=>st.tracks.filter(t=>t.actor&&t.l.arms).map(t=>({id:t.actor,from:i-(t.l.step-t.l.arms[0]),to:i-(t.l.step-t.l.arms[1])})));
const oaShow=on=>{ const key=on.map(a=>a.id).join(); if(key===oaKey) return; if(oaKey||key) V3.offShow=key?Object.fromEntries(on.map(a=>[a.id,'up'])):null; oaKey=key; V3.dirty=V3.moving=true; };
// The whistle and the point, in 3D: the right arm goes out to the side, so the body turns 75 degrees off the spot (as in show3d.js).
const oaPoint=a=>{ if(a===oaAt) return; if(oaAt) sgGive(oaAt.id,null); oaAt=a; const e=a&&V3.objs.get(a.id); if(e) sgGive(a.id,'offside',{loop:false,head:Math.atan2(v3Z(a.to[1])-e.g.position.z,v3X(a.to[0])-e.g.position.x)-75*Math.PI/180}); };
G.hooks.frame.push(()=>{ const A=G.A, flat=G.cam!=='3d'; if(!A||!A.steps){ oaFor=null; oaShow([]); oaPoint(null); if(oaG.firstChild) oaG.innerHTML=''; return; }
  if(oaFor!==A.steps){ oaFor=A.steps; oaList=armsOf(A.steps); oaAims=A.steps.flatMap((st,i)=>st.tracks.filter(t=>t.actor&&t.l.aim&&t.delay).map(t=>({id:t.actor,si:i,end:t.delay,to:t.l.aim}))); }
  const on=oaList.filter(a=>A.si>=a.from&&A.si<=a.to); oaShow(on);
  const pt=oaAims.find(a=>a.si===A.si&&A.t<a.end)||null; oaPoint(pt);
  let h=flat?on.map(a=>{ const p=G.frame.pos[a.id]; return p?`<g transform="translate(${p.x} ${p.y}) rotate(${-G.rot||0})"><circle r="4.1" fill="none" stroke="#f97316" stroke-width="1.2"/><text y="-7" text-anchor="middle" dominant-baseline="central" font-size="4.2" font-weight="800" fill="#c2410c" stroke="#fff" stroke-width="1" paint-order="stroke">Arm up</text></g>`:''; }).join(''):'';
  const p=flat&&pt&&G.frame.pos[pt.id]; if(p){ const dx=pt.to[0]-p.x, dy=pt.to[1]-p.y, L=Math.hypot(dx,dy)||1;
    h+=`<circle cx="${p.x}" cy="${p.y}" r="4.1" fill="none" stroke="#f97316" stroke-width="1.2"/><path d="M${p.x+dx/L*6} ${p.y+dy/L*6}L${pt.to[0]-dx/L*3} ${pt.to[1]-dy/L*3}" stroke="#f97316" stroke-width="1.1" stroke-dasharray="2.4 1.8" stroke-linecap="round" fill="none"/><circle cx="${pt.to[0]}" cy="${pt.to[1]}" r="2.2" fill="none" stroke="#16a34a" stroke-width="1.2"/>`; }
  if(oaG.innerHTML!==h) oaG.innerHTML=h; });
(G.hooks.stop=G.hooks.stop||[]).push(why=>{ if(why==='reset'){ oaFor=null; oaShow([]); oaPoint(null); oaG.innerHTML=''; } });
