// 🏒 Faceoff in 3D: the official drops the puck on the dot and the two centers take the draw.
//
// A Faceoff line (KIND.drop in hockey/src/sport.js) runs from the official holding the puck to
// the dot. The flat animation holds the puck for the first part of the line's fixed time, then
// drops it (anim.js dropF). In 3D the same clock drives:
//   - the official (referee or linesman nearest the line's start): faces the dot, blows the whistle to say the drop is coming, set the USA Hockey way or the NHL way
//     (settings.foStance: FO_USA and FO_NHL here, drawn in official3d.js), lets go, skates backward out of the circle
//   - the puck: in the official's hand, falls to the dot with a small bounce
//   - the centers (the two skaters nearest the dot): face it in a low crouch, sticks down, and
//     swipe for it as it lands; the next step's lines (the win back) carry on from there
//   - the camera: on TV, End or Top it eases down to a low close-up of the dot for the drop and
//     back out afterwards (dragging the view or picking a camera stops it)
// Before Play, the first step's faceoff shows its setup: puck in hand, centers crouched.
import { G } from './g.js';
import { KIND } from 'sport/sport.js';
import { V3, v3Clamp, v3Size, v3X, v3Z } from './view3d.js';
import { v3AimStick, v3Hold, v3Reach } from './rig3d.js';

export const foEase=t=>{ t=v3Clamp(t,0,1); return t*t*(3-2*t); };
const foP=(x,y,z)=>new V3.T.Vector3(x,y,z);
const foK=l=>KIND[l.kind]||{};
// The moments of a faceoff, as shares of the line's time: release (the puck leaves the hand) and land.
export const foT=l=>{ const K=foK(l), rel=K.hold||.62; return {rel,land:rel+(K.fall||.1)}; };

// Who takes part, and where the dot is. fo = {tr, f, key} from v3Sync's tracks (playing or
// stepped), or null: then the first step's faceoff line, if any, waiting for the whistle.
export function v3FoFind(fo,F){
  if(!fo){ if(F) return null; const l=G.drill.lines.find(l=>l.step===1&&foK(l).hold&&l.points.length>1); if(!l) return null; fo={tr:{l},f:0,key:null}; }
  const l=fo.tr.l, p0=l.points[0], pe=l.points[l.points.length-1], S=Math.max(1,+G.settings.size||1), at=o=>(F&&F.pos[o.id])||o, who=new Map();
  let off=null, bd=9*S;
  for(const o of G.drill.objects) if(o.type==='ref'||o.type==='linesman'){ const q=at(o), d=Math.hypot(q.x-p0.x,q.y-p0.y); if(d<bd){ bd=d; off=o; } }
  // The two centers: the skaters nearest the dot (one from each team when there are two teams there).
  const near=G.drill.objects.filter(o=>o.type==='player'&&o.role!=='G').map(o=>({o,d:Math.hypot(at(o).x-pe.x,at(o).y-pe.y)})).filter(x=>x.d<7*S).sort((a,b)=>a.d-b.d);
  const cs=near.slice(0,1); const other=near.find(x=>cs[0]&&x.o.team!==cs[0].o.team); if(other) cs.push(other); else if(near[1]) cs.push(near[1]);
  const face=o=>{ const q=at(o); return Math.atan2(pe.y-q.y,pe.x-q.x); };
  if(off) who.set(off.id,{h:face(off),w:fo.f,l,pe,off:true});
  for(const {o} of cs) who.set(o.id,{h:face(o),w:fo.f,l,pe,c:true});
  if(!fo.key){ let pk=null, pd=5*S; for(const o of G.drill.objects) if(o.type==='puck'){ const d=Math.hypot(o.x-p0.x,o.y-p0.y); if(d<pd){ pd=d; pk=o.id; } } fo.key=pk; }
  return Object.assign(fo,{pe,off:off&&off.id,cs:cs.map(x=>x.o.id),who});
}

// The 3D players are drawn bigger than life (v3Size), so in 3D the centers set up a little further
// from the dot than the flat drawing has them, easing back as they stand up after the draw.
// The NHL way: a low, wide crouch a step back from the dot, bent at the hips, the arm straight out; once the puck has left the hand
// the official pushes off and skates backward out of the circle.
//   low, wide: knee bend and how far out each skate is; hinge: lean from the hips; arm: its angle, 0 is level; spot: feet from the dot; out, n: how far back and in how many pushes
export const FO_NHL={low:1.32,wide:1.08,hinge:.72,arm:-.2,spot:3.37,out:6,n:1};
// The USA Hockey way: skates shoulder width, knees a little bent, chest up. The puck starts at the hip in the right hand (the whistle is in the left) and goes
// out and down. hip, to: the hand before and at the release (chest space, z as a share of the shoulder's); dip: how much the knees bend with it.
export const FO_USA={usa:1,low:.32,dip:.3,wide:.45,hinge:.02,hip:[.5,-.8,.72],to:[1.85,-.95,.03],pole:[-.7,.05,.9],spot:2.2,out:6,n:2};
export const foWay=()=>G.settings.foStance==='nhl'?FO_NHL:FO_USA;
// The whistle that says the drop is coming, up to the lips and down again (as a part of the line's time). Its sound: SND_READY in sound.js.
export const foBlow=r=>foEase((r.w-.01)/.09)*(1-foEase((r.w-.25)/.13));
export const foOut=r=>{ const {rel}=foT(r.l); return v3Clamp((r.w-rel-.02)/(.98-rel),0,1); };
// A faceoff later in a drill: he comes in and gets set over the first part of the line.
export const foIn=r=>G.A&&G.A.si>0?foEase(r.w/.16):1;
// After it he starts from where he backed out to, and is on his own line again after a few strides (view3d.js, each frame).
export function v3FoLeave(e,moved){ const x=e.foX, p=e.g.position; if(!G.A||G.A.si===0&&G.A.t<.05){ e.foX=null; return; } const k=1-Math.min(.08,moved*.06); x.x*=k; x.z*=k; if(Math.hypot(x.x,x.z)<.05){ e.foX=null; return; } p.x+=x.x; p.z+=x.z; V3.moving=true; }
export function v3FoSpot(e){ const r=e.fo, S=v3Size()/1.25, d={x:v3X(r.pe.x),z:v3Z(r.pe.y)}, p=e.g.position;
  // The official comes in close enough to reach over the dot, and backs off again once the puck is down.
  const want=(r.c?3.7:2.5)*S, k0=r.c?v3FoCrouch(r):(r.w<foT(r.l).rel?1:foLean(r));
  const N=!r.c&&e.official&&foWay(); let dx=p.x-d.x, dz=p.z-d.z; if(N){ const n=Math.hypot(dx,dz); if(n<.01) return; const u=foOut(r), at=(N.spot+N.out*(u*u*(3-2*u)*.45+(1-(1-u)*(1-u))*.55))*S; const k=foIn(r), x=(d.x+dx/n*at-p.x)*k, z=(d.z+dz/n*at-p.z)*k; e.foX={x,z}; p.x+=x; p.z+=z; return; } const n=Math.hypot(dx,dz); if(n<.01) return; const k=(want-n)*k0; if(r.c&&k>0||!r.c){ p.x+=dx/n*k; p.z+=dz/n*k; } }
// How low each one is: centers stay down until just after the puck lands; the official bends a little with the lean.
export function v3FoCrouch(r){ const {land}=foT(r.l), w=r.w;
  if(r.c) return 1-foEase((w-land-.06)/.22);
  return .35*foLean(r); }
export function foLean(r){ const {rel}=foT(r.l), w=r.w; return w<rel+.1?foEase((w-.22)/(rel-.22)):1-foEase((w-rel-.1)/.2); }

// Arms, stick and lean (after rig3d.js v3Upper has posed the usual stride, so this wins).
export function v3FoPose(e){ const r=e.fo, w=r.w, {rel,land}=foT(r.l), [L,R]=e.arms;
  if(r.off){ const a=foLean(r), after=w>rel?foEase((w-rel)/.08):0, sy=R.sh.position.y;
    e.up.rotation.z+=-.55*a; e.up.rotation.y=0;
    // Puck hand out in front at chest height, reaching down over the dot as he leans; a small flick up once it's gone.
    const hold=foP(1.1+.45*a,sy-.45+.12*a,.2-.15*a), gone=foP(.85,sy-.4,.4);
    v3Reach(R,hold.lerp(gone,after)); R.hand.rotation.z=-.5*(1-after);
    v3Reach(L,foP(.15,L.sh.position.y-1.5,L.s*.95)); return; }
  if(!r.c||!e.stick) return;
  // Centers: blade flat on the ice across the front of the dot, top hand low; at the drop a quick
  // swipe back to the forehand side, then the stick comes back as they stand up.
  const sw=foEase((w-(land-.03))/.09), back=1-foEase((w-land-.12)/.25);
  const B=foP(2.05,.08,.55).lerp(foP(1.15,.08,1.75),sw*back), top=foP(1.05,2.55,-.2).lerp(foP(.6,2.9,.2),sw*back), f=foP(.18,0,-1).lerp(foP(1,0,-.45),sw*back).normalize(); if(R.hold) f.set(0,1,0);
  if(R.hold) top.x+=.4; // clear of the jersey
  e.up.rotation.y=-.25*sw*back;
  v3AimStick(e.stick,B,top,f); e.g.updateMatrixWorld(true);
  const D=top.distanceTo(B), y=top.clone().sub(B).normalize(), grip=s=>e.chest.worldToLocal(B.clone().addScaledVector(y,s).applyMatrix4(e.g.matrixWorld));
  if(R.hold){ const lo=grip(D*.5), up=grip(D-.1).sub(lo).normalize(); v3Hold(L,grip(D-.1),up,foP(1,0,0).applyQuaternion(e.stick.quaternion).applyQuaternion(e.g.quaternion).transformDirection(e.chest.matrixWorld.clone().invert())); v3Hold(R,lo,up); return; } // 🧤 gloves closed round the shaft
  v3Reach(L,grip(D)); v3Reach(R,grip(D*.55));
}

// The puck: in the official's hand until the release, falls to the dot, a small bounce, still.
export function v3FoPuck(fo){ const l=fo.tr.l, w=fo.f, {rel,land}=foT(l), S=v3Size(), dot={x:v3X(fo.pe.x),z:v3Z(fo.pe.y)};
  const m=fo.key&&V3.objs.has(fo.key)?V3.objs.get(fo.key).g:(typeof fo.key==='string'&&/^g\d+$/.test(fo.key)?V3.ghosts[+fo.key.slice(1)]&&V3.ghosts[+fo.key.slice(1)].g:null);
  if(!m) return; const off=fo.off&&V3.objs.get(fo.off);
  let hand=null; if(off&&off.official){ hand=V3.offPuckAt(off); hand.y-=.14*m.scale.y; } else if(off&&off.rig){ off.g.updateMatrixWorld(true); hand=off.arms[1].hand.getWorldPosition(foP(0,0,0)); hand.y-=.4*S/1.25; }
  if(!hand) hand=foP(dot.x,4.4*S/1.25,dot.z);
  if(w<rel){ m.position.copy(hand); m.rotation.set(0,0,0); return; }
  if(w<land){ const u=(w-rel)/(land-rel); m.position.set(hand.x+(dot.x-hand.x)*u,hand.y*(1-u*u),hand.z+(dot.z-hand.z)*u); const N=off&&off.official&&foWay(); N?m.rotation.set(0,u*2.6,0):m.rotation.set(.25*u,0,.15*u); return; }
  const b=(w-land)/.07; m.position.set(dot.x,b<1?(off&&off.official&&foWay()?.12:.45)*Math.sin(Math.PI*b):0,dot.z); m.rotation.set(0,0,0);
  V3.dirty=true; }

// 🎥 The close-up: eases toward a low camera on the dot while the faceoff plays, then back out.
export function v3FoCam(look){ const fo=V3.fo, live=fo&&G.A&&(G.A.playing||V3.rec)&&fo.f<.9&&!V3.ptr.size&&(V3.preset==='tv'||V3.preset==='end'||V3.preset==='top')&&G.settings.foCam!==false;
  const goal=live?1:0; V3.foK=V3.foK||0; if(Math.abs(goal-V3.foK)>.002){ V3.foK+=(goal-V3.foK)*(goal?.07:.045); V3.dirty=true; } else V3.foK=goal;
  if(fo) V3.foDot={x:v3X(fo.pe.x),z:v3Z(fo.pe.y)};
  // Name tags would crowd the close-up: they fade out with it.
  const tags=V3.foK<.35; if(V3.foTags!==tags){ V3.foTags=tags; for(const e of V3.objs.values()) if(e.lab) e.lab.visible=tags; }
  if(V3.foK<.002||!V3.foDot) return;
  const k=foEase(V3.foK), c=V3.cam.position, d=V3.foDot, S=v3Size();
  // From the side the camera already looks from, 21 ft back and 11 ft up, looking over the centers' backs at the official.
  let ux=d.x-c.x, uz=d.z-c.z; const n=Math.hypot(ux,uz)||1; ux/=n; uz/=n;
  const eye={x:d.x-ux*21*S/1.25,y:11*S/1.25,z:d.z-uz*21*S/1.25}, aim={x:d.x,y:2.6*S/1.25,z:d.z};
  c.set(c.x+(eye.x-c.x)*k,c.y+(eye.y-c.y)*k,c.z+(eye.z-c.z)*k);
  V3.cam.lookAt(look.x+(aim.x-look.x)*k,look.y+(aim.y-look.y)*k,look.z+(aim.z-look.z)*k); }
