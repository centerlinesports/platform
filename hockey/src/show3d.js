// 🧊 "Show me the call" on the 3D ice: the officials signal, point and hand off the puck themselves, the face-off spot and
// the blue line light up, and the camera goes in on the official who makes the call. showcall.js has the moments and calls
// o3Event for each one; this file acts them out. Flat stays a choice (settings.ofView, the view buttons at the bottom).
import { G } from '../../shared/planner/g.js';
import { ACT } from '../../shared/planner/actions.js';
import { saveSettings } from '../../shared/planner/data.js';
import { V3, v3X, v3Z } from '../../shared/planner/view3d.js';
import { SCENE3D } from './sport.js';
import { sgGive, sgNow, sgSide, sgStop } from './signal3d.js';

export const o3On=()=>G.cam==='3d'&&V3.on;
export const o3Want=()=>G.settings.ofView!=='flat';
// Everything the play needs is loaded: the skaters, and every official as a person.
export function o3Ready(){ if(!V3.T||!V3.hd&&!V3.hdFailed) return false; const O=window.OR, off=G.drill.objects.filter(o=>o.type==='ref'||o.type==='linesman'); return O.left===0&&off.every(o=>{ const e=V3.objs.get(o.id); return e&&(e.real||e.official||O.m&&O.m.failed||O.w&&O.w.failed); }); }
export function o3View(v){ if(G.cam!==v){ V3.quiet=true; ACT.cam({dataset:{v},quiet:true}); } }
// While a play is shown, the view buttons at the bottom (Flat, Long side, Short side, 3D) pick 3D or flat, and that choice
// stays for the next play. A quiet change is the page's own, not the user's.
const o3Play=()=>/[?&]officials\b/.test(location.search)&&G.settings.ofMode==='show'&&!!(G.drill&&(G.drill.calls||[]).length)&&!(G.plan&&G.plan.mix);
{ const cam=ACT.cam; ACT.cam=(b,...a)=>{ if(!b.quiet&&o3Play()){ G.settings.ofView=b.dataset.v==='3d'?'3d':'flat'; saveSettings(); if(b.dataset.v!=='3d') o3Lines(true); } return cam(b,...a); }; }
// The 3D view is for the 🟣 Pro level, but these plays are in 3D at every level, so there the 3D button shows at every level.
G.keep3D=()=>o3Play()||G.settings.ofMode==='eyes'&&!!(G.drill&&G.drill.eyes); // level.js: do not go back to flat
G.hooks.drawer.push(()=>document.body.classList.toggle('of3btn',o3Play()));
{ const css=document.createElement('style'); css.textContent='body.of3btn[data-level] #animBar #camSeg [data-v="3d"]{display:flex!important}'; document.head.append(css); }

export const O3={ev:null,spots:[],shot:null,k:0,eye:null,aim:null,t:0,mk:null,hand:null,free:false}; window.O3=O3; // test hook
const oxPos=o=>{ const e=V3.objs.get(o.id); return e?e.g.position:{x:v3X(o.x),y:0,z:v3Z(o.y)}; }, oxHead=o=>V3.head.get(o.id)||0;
const oxDir=(o,p)=>{ const q=oxPos(o); return Math.atan2(v3Z(p[1])-q.z,v3X(p[0])-q.x); };

/* ---------------- a moment of the call ---------------- */
// The play's lines are not drawn on the ice while it is acted out: they would give away where the officials go.
export function o3Lines(on){ if(!!V3.noLines!==!on){ V3.noLines=!on; V3.texDirty=V3.dirty=V3.moving=true; } }
export function o3Stop(){ V3.offShow=null; o3Lines(true); O3.ev=null; O3.shot=null; O3.hand=null; O3.free=false; V3.hide=null; sgStop(); V3.dirty=V3.moving=true; }
export function o3Event(e,spots){ V3.offShow=e.drop?{[e.drop.id]:'drop'}:null; /* the one with the puck gets set for the face-off */ O3.ev=e; O3.spots=spots; O3.t0=sgNow(); V3.dirty=V3.moving=true; const o=e.o; if(!o){ sgStop(); O3.shot=e.wide&&(e.also||[]).length?{e,o:e.also[0]}:null; V3.hide=null; return; }
  const all=G.drill.objects.filter(x=>x.type==='ref'||x.type==='linesman'), sg=e.sig, spot=e.to||spots[0]; let head;
  if((sg==='offspot'||sg==='offside')&&spot) head=oxDir(o,spot)-75*Math.PI/180; // the right arm points out to the side
  else if(e.to) head=oxDir(o,e.to)+(sg==='goal'?-.42:0); else if(e.big) head=Math.PI/2; else if(e.mark&&e.hold){ const m=oxPos(e.mark), q=oxPos(o); head=Math.atan2(m.z-q.z,m.x-q.x); }
  if(/washref|washout|offside|offspot|^goal$/.test(sg||'')&&!e.keep) for(const x of all) if(x!==o) sgGive(x.id,null); // the call is made: the other arm comes down (keep: at its own moment)
  if(e.give) for(const x of [o,...(e.also||[])]) sgGive(x.id,'give',{loop:false}); else if(!e.same) sgGive(o.id,sg||null,{loop:!!(e.big||e.hold&&!e.peek||e.loop),head}); // same: the arm is up already
  O3.shot=!(e.stop||e.w||e.hold||e.loop||e.cam||e.big||e.wide||sg==='offspot'||sg==='say'||e.give)?null:{e,o,head}; O3.cut=!!O3.shot; if(!O3.shot) V3.hide=null; }

/* ---------------- the camera ---------------- */
// What to look at and from which side, worked out again on every frame because the official may be skating.
function oxShot(s){ const e=s.e, low=/kneeing|tripping/.test(e.sig||''), p=oxPos(s.o), h=s.head??oxHead(s.o), pts=[p]; let az=h-.45, phi=1.32;
  const at=e.to||O3.spots[0];
  if(/^off(spot|side)$/.test(e.sig||'')&&at){ const q={x:v3X(at[0]),z:v3Z(at[1])}, d=Math.hypot(q.x-p.x,q.z-p.z); if(d<75){ pts.push(q); phi=1.12; const a=Math.atan2(q.z-p.z,q.x-p.x)+Math.PI/2; az=Math.sin(a)>0?a:a+Math.PI; } else { const b=V3.objs.get(s.o.id); az=(b?-b.g.rotation.y:h)-.35; } } // far away: from the front, so the arm shows
  else if(e.wide){ az=Math.PI/2; phi=1; for(const x of e.also||[]) pts.push(oxPos(x)); for(const q of O3.spots.slice(0,1)) pts.push({x:v3X(q[0]),z:v3Z(q[1])}); }
  else if(e.big){ az=h+sgSide(e.sig)*.8; phi=1.42; } else if(e.follow){ az=Math.PI/2; phi=1.2; }
  else if(e.hold&&e.mark){ const q=oxPos(e.mark), a=Math.atan2(q.z-p.z,q.x-p.x)+Math.PI/2; pts.push(q); phi=1.25; az=Math.sin(a)>0?a:a+Math.PI; }
  else if(e.give||e.pair){ for(const x of e.also||[]){ const q=oxPos(x); if(Math.hypot(q.x-p.x,q.z-p.z)<34) pts.push(q); } az=pts.length>1?Math.PI/2:Math.atan2(Math.sin(h)+1,Math.cos(h)); phi=1.25; } // alone: partly from the front, to see the arms
  const xs=pts.map(q=>q.x), zs=pts.map(q=>q.z), c={x:(Math.min(...xs)+Math.max(...xs))/2,y:e.big?(low?3.5:5.1):4.5,z:(Math.min(...zs)+Math.max(...zs))/2}, sx=-Math.sin(az), sz=Math.cos(az); let W=0, D=0; for(const q of pts){ const dx=q.x-c.x, dz=q.z-c.z; W=Math.max(W,Math.abs(dx*sx+dz*sz)); D=Math.max(D,dx*Math.cos(az)+dz*Math.sin(az)); }
  const vf=V3.cam.fov*Math.PI/360, hf=Math.atan(Math.tan(vf)*V3.cam.aspect), r=Math.max((e.big?(low?4.1:3):4.6)/Math.tan(vf),(W+3.4)/Math.tan(hf))+D*(e.wide?(e.far||1.7):1), ph=Math.sin(phi), eye={x:c.x+r*ph*Math.cos(az),y:c.y+r*Math.cos(phi),z:c.z+r*ph*Math.sin(az)};
  if(V3.cam.aspect>.8&&!e.wide){ eye.x=Math.max(-97,Math.min(97,eye.x)); eye.z=Math.max(-41,Math.min(41,eye.z)); /* inside the glass */ }
  return {eye,aim:c}; }
// A close shot hides whoever stands between the camera and the officials it shows.
function oxClear(s){ const e=s.e, keep=new Set([s.o,...(e.also||[]),e.mark].filter(Boolean).map(o=>o.id)), H=new Set(); if(!e.wide&&O3.k>.3) for(const id of [s.o,...(e.give||e.pair?e.also||[]:[])].map(o=>o.id)){ const b=V3.objs.get(id), a=O3.eye; if(!b) continue; const p=b.g.position, dx=p.x-a.x, dz=p.z-a.z, L=Math.hypot(dx,dz)||1; for(const [k,q] of V3.objs) if(q.legs&&!keep.has(k)){ const x=q.g.position.x-a.x, z=q.g.position.z-a.z, t=(x*dx+z*dz)/L; if(t>0&&t<L-1&&Math.abs(x*dz-z*dx)/L<2.4) H.add(k); } } V3.hide=H; }
const oxEase=k=>k*k*(3-2*k), oxTo=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k});
V3.camMix=look=>{ const now=sgNow(), dt=Math.min(.1,Math.max(0,now-O3.t)); O3.t=now; const on=O3.shot&&!O3.free&&/^(tv|end|top)$/.test(V3.preset||'');
  if(V3.ptr.size&&O3.shot&&!O3.free){ O3.free=true; V3.hide=null; if(O3.k>.02&&O3.now){ const {eye,aim}=O3.now, dx=eye.x-aim.x, dy=eye.y-aim.y, dz=eye.z-aim.z, r=Math.hypot(dx,dy,dz); V3.tw=null; V3.ctl={t:{...aim},r,phi:Math.acos(dy/r),theta:Math.atan2(dx,dz)}; O3.k=0; V3.cam.position.set(eye.x,eye.y,eye.z); V3.cam.lookAt(aim.x,aim.y,aim.z); } return; }
  if(on){ const g=oxShot(O3.shot); // a far jump is a cut, like on TV; a short one is a glide
    if(O3.k<=0||!O3.eye||(O3.cut&&O3.k>.6&&Math.hypot(O3.aim.x-g.aim.x,O3.aim.z-g.aim.z)>45)){ O3.eye=g.eye; O3.aim=g.aim; } else { const q=1-Math.exp(-dt*(O3.shot.e.follow||O3.shot.e.cam?9:4.5)); O3.eye=oxTo(O3.eye,g.eye,q); O3.aim=oxTo(O3.aim,g.aim,q); } O3.cut=false; oxClear(O3.shot); if(Math.hypot(O3.eye.x-g.eye.x,O3.eye.z-g.eye.z)>.02) V3.moving=true; }
  O3.k=Math.max(0,Math.min(1,O3.k+(on?dt/1.1:-dt/1.1))); document.body.classList.toggle('of3close',O3.k>.5); if(O3.k<=0) return; if(O3.k<1){ V3.moving=true; }
  const k=oxEase(O3.k), c=V3.cam.position, eye=oxTo(c,O3.eye,k), aim=oxTo(look,O3.aim,k); O3.now={eye,aim}; c.set(eye.x,eye.y,eye.z); V3.cam.lookAt(aim.x,aim.y,aim.z); V3.dirty=true; };
// Back to the whole rink: the button, and after a short look at one official (peek).
export function o3Wide(){ O3.shot=null; V3.hide=null; V3.dirty=V3.moving=true; }
ACT.ofWide=o3Wide;

/* ---------------- on the ice ---------------- */
function oxMat(c){ return new V3.T.MeshBasicMaterial({color:c,transparent:true,opacity:.8,depthWrite:false,side:2}); }
function oxMarks(){ const T=V3.T; if(O3.mk&&O3.mk.g.parent) return O3.mk; const g=new T.Group(), flat=(geo,c,y)=>{ const m=new T.Mesh(geo,oxMat(c)); m.rotation.x=-Math.PI/2; m.position.y=y; m.visible=false; m.renderOrder=2; g.add(m); return m; };
  const M={g,who:flat(new T.RingGeometry(2.3,2.75,48),'#f97316',.08),also:[0,1,2].map(()=>flat(new T.RingGeometry(2.3,2.6,48),'#f97316',.08)),foul:flat(new T.RingGeometry(2.4,3,48),'#dc2626',.08),
    spots:[0,1].map(()=>[flat(new T.CircleGeometry(4.2,48),'#16a34a',.075),flat(new T.RingGeometry(4,4.8,48),'#16a34a',.085)]),dash:Array.from({length:14},()=>flat(new T.PlaneGeometry(2.4,.55),'#f97316',.08)),waves:[0,1,2].map(()=>flat(new T.RingGeometry(.94,1,48),'#f97316',.09))};
  M.spots.forEach(q=>q[0].material.opacity=.3); V3.scene.add(g); return O3.mk=M; }
const oxPut=(m,p,on=true)=>{ m.visible=!!(on&&p); if(p) { m.position.x=p.x; m.position.z=p.z; } };
function oxFrame(F){ if(!O3.ev&&!O3.mk) return; const M=oxMarks(), e=O3.ev, now=sgNow(), pulse=.55+.3*Math.sin(now*4.5); M.g.visible=!!(e&&F); if(!M.g.visible) return;
  oxPut(M.who,e.o&&oxPos(e.o)); M.also.forEach((m,i)=>oxPut(m,e.also&&e.also[i]&&oxPos(e.also[i]))); oxPut(M.foul,e.mark&&oxPos(e.mark));
  M.spots.forEach((q,i)=>{ const p=e.spot&&O3.spots[i], w=p&&{x:v3X(p[0]),z:v3Z(p[1])}; oxPut(q[0],w); oxPut(q[1],w); q[1].material.opacity=pulse+.1; });
  { const p=e.point&&(e.to||O3.spots[0]), a=e.o&&oxPos(e.o), b=p&&{x:v3X(p[0]),z:v3Z(p[1])}, L=p?Math.hypot(b.x-a.x,b.z-a.z):0, n=p?Math.min(M.dash.length,Math.floor((L-9)/4)):0; M.dash.forEach((m,i)=>{ m.visible=i<n; if(i<n){ const k=(3.6+i*4)/L; m.position.x=a.x+(b.x-a.x)*k; m.position.z=a.z+(b.z-a.z)*k; m.rotation.z=-Math.atan2(b.z-a.z,b.x-a.x); m.material.opacity=.45+.4*Math.max(0,Math.sin(now*5-i*.7)); } }); }
  { const t=now-O3.t0; M.waves.forEach((m,i)=>{ const k=(t-i*.16)/.8, on=e.w&&k>0&&k<1; oxPut(m,e.o&&oxPos(e.o),on); if(on){ const r=3+k*7; m.scale.set(r,r,1); m.material.opacity=.8*(1-k); } }); }
  // The puck is in a linesman's hand while they bring it to the face-off, not on the ice.
  if(O3.hand&&G.A){ const h=O3.hand(G.A), pk=h&&V3.objs.get(h.puck), a=h&&V3.objs.get(h.a), b=h&&h.b&&V3.objs.get(h.b); if(pk&&a&&a.arms){ const q=V3.offPuckAt(a); if(b&&b.arms) q.lerp(V3.offPuckAt(b),h.k); pk.g.position.set(q.x,q.y-.14*pk.g.scale.y,q.z); } }
  V3.moving=true; }
{ const was=SCENE3D.frame; SCENE3D.frame=F=>{ if(was) was(F); oxFrame(F); }; }
