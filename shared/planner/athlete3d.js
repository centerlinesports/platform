// 🧍 Lifelike players for the sports with their own figures (football and basketball), the look next to
// Simple in the 🧊 3D view (settings.look3d, 🧍 in the camera bar). Hockey's Game look is game3d.js; the
// two share the uniform painter (uniform3d.js) and Quality (quality3d.js).
//
//   Model   - one rigged, skinned body per sport, shared/vendor/models/athlete-<sport>.glb, ours, drawn in code
//             by make-athlete-<sport>.mjs. Loaded the first time 3D opens; Simple shows until it arrives, or
//             for good if it can't load. One draw call per player.
//   Uniform - a canvas per player (the pack's painter): team colors, school or team name, roster name and
//             number, and a painted face. Kept and reused, so moving a player doesn't paint again.
//   Motion  - v3AthFigure returns the same handles the pack's Simple figure has (legs, arms, up, hd, body),
//             so the pack's own pose function drives the bones. v3AthPose runs it, then adds what a
//             real body does: the lean spreads up the back, shoulders turn against the hips on the
//             run, the head stays level and follows the ball; then the pack's own touches (spec.life).
//   Reach   - v3AthReach puts a palm on a point (the ball, the grass, a blocker's chest).
import { G } from './g.js';
import { SCENE3D } from 'sport/sport.js';
import { innerLabel, rosterOf } from './state.js';
import { V3, v3Clamp, v3Label, v3Shadow, v3Size, v3SubName } from './view3d.js';
import { hash, v3Kit, v3Look } from './rig3d.js';
import { v3QV } from './quality3d.js';
import { v3Colors, v3Mix, v3PalGeo, v3RoughMap } from './uniform3d.js';

// Part numbers in the models (athlete-kit.mjs PART).
export const APART={cloth:0,skin:1,face:2,shoe:3,sole:4,accent:5,sock:6,glove:7,shell:8,mask:9,dark:10,visor:11,white:12,hairShort:13,hairBig:14,hairTail:15,band:16,sleeve:17,leg:18,arm:19,cap:20,headset:21,padcap:22,hairBun:23,hairBraid:24,hairPuff:25,tie:26,pants:27,shorts:28,belt:29};
// Baseball and softball (make-athlete-baseball.mjs): gloves, catcher's gear, caps and helmets.
Object.assign(APART,{handL:40,mitt:41,cmitt:42,lace:43,bill:44,button:45,hbill:46,cshell:47,cmask:48,chestpad:49,shin:50,cuff:51,guard:52,visorcap:53,buckle:54,fistL:55,fistR:56,strap:57});
const ATH_SKIN=['#dfa981','#c48a60','#8a5838','#e6b994','#a97049','#6f452e','#d9a27a'], ATH_HAIR=['#2a1d15','#15110f','#5a3a22','#8a6438','#1f1a17'];

/* ---- loading ---- */
export function v3AthLoad(name){ if((!['lifelike','plus'].includes(v3Look())&&!V3.humanFailed)||V3.ath||V3.athP||V3.athFailed||!V3.T) return;
  const T=V3.T, url=new URL((/\/src\/app\.html$/.test(location.pathname)?'../../':'../')+`shared/vendor/models/athlete-${name}.glb`,location.href).href, fail=()=>{ V3.athFailed=true; V3.sig=''; V3.dirty=true; };
  V3.athP=new Promise(res=>new T.GLTFLoader().load(url,gl=>{ let mesh=null; gl.scene.traverse(m=>{ if(m.isSkinnedMesh) mesh=m; }); if(!mesh) fail(); else { V3.ath={scene:gl.scene,geo:mesh.geometry,variants:new Map()}; V3.sig=''; } res(); },undefined,()=>{ fail(); res(); })); }

/* ---- who they are: the same person every time (from the player's id) ---- */
export function v3AthKit(o,num){ const k=v3Kit(o), h=hash(o.id||o.num||'x'), r=rosterOf(o); k.h=h; k.skin=ATH_SKIN[(h>>>2)%ATH_SKIN.length]; k.hair=ATH_HAIR[(h>>>5)%([2,4,5].includes((h>>>2)%ATH_SKIN.length)?2:ATH_HAIR.length)];
  k.num=k.coach?'':String(r&&r.num?r.num:num!==undefined?num:k.num); k.last=(r&&r.name||'').trim().split(/\s+/).pop().toUpperCase().slice(0,12); return k; }

/* ---- the face, painted on the front of the head (u .77-.97, v .02-.34 of a 1024 canvas) ---- */
export function v3PaintFace(x,k,{beard=0,women=false,tight=false}={}){ const cx=891, Y=h=>(.34-.32*(h+.1)/.94)*1024, dark=v3Mix(k.skin,'#1a0d08',.55), mid=v3Mix(k.skin,'#5b1f14',.28);
  x.save(); x.beginPath(); x.rect(780,14,222,340); x.clip(); x.fillStyle=k.skin; x.fillRect(780,14,222,340);
  const soft=(px,py,rx,ry,c,a)=>{ x.save(); x.translate(px,py); x.scale(rx,ry); const g=x.createRadialGradient(0,0,0,0,0,1); g.addColorStop(0,c); g.addColorStop(1,c+'00'); x.globalAlpha=a; x.fillStyle=g; x.fillRect(-1,-1,2,2); x.restore(); };
  if(!tight) soft(cx,Y(.8),130,60,k.hair,.5); // the shadow of the hairline
  for(const s of [-1,1]){ soft(cx+s*23,Y(.425),17,20,dark,.5); soft(cx+s*38,Y(.28),18,26,'#b4402c',.12); }
  if(beard){ x.globalAlpha=beard; x.fillStyle=k.hair; x.beginPath(); x.moveTo(cx-72,Y(.34)); x.quadraticCurveTo(cx-52,Y(.2),cx-24,Y(.225)); x.quadraticCurveTo(cx,Y(.245),cx+24,Y(.225)); x.quadraticCurveTo(cx+52,Y(.2),cx+72,Y(.34)); x.lineTo(cx+80,Y(-.1)); x.lineTo(cx-80,Y(-.1)); x.closePath(); x.fill(); x.globalAlpha=1; }
  for(const s of [-1,1]){ const ex=cx+s*22.5, ey=Y(.42);
    x.fillStyle='#f3efe9'; x.beginPath(); x.ellipse(ex,ey,women?10.5:9.5,women?7.6:6.4,0,0,7); x.fill(); x.fillStyle=k.h%5===0?'#4a6b8a':'#3a2415'; x.beginPath(); x.ellipse(ex,ey-.4,4.1,6.6,0,0,7); x.fill(); x.fillStyle='#0a0605'; x.beginPath(); x.ellipse(ex,ey-.4,2,3.4,0,0,7); x.fill(); x.fillStyle='#fff'; x.fillRect(ex+1,ey-4,1.6,2.4);
    x.strokeStyle=v3Mix(k.skin,'#120806',.8); x.lineWidth=women?4.2:3; x.lineCap='round'; x.beginPath(); x.moveTo(ex-10.5,ey+1); x.quadraticCurveTo(ex,ey-(women?14:12),ex+10.5,ey+1); x.stroke(); if(women){ x.lineWidth=3; x.beginPath(); x.moveTo(ex+s*9,ey-1); x.lineTo(ex+s*14.5,ey-5.5); x.stroke(); }
    x.strokeStyle=k.hair; x.lineWidth=women?3.6:7.5; x.beginPath(); x.moveTo(ex-s*9,Y(women?.495:.485)); x.quadraticCurveTo(ex+s*(women?6:3),Y(women?.54:.515),ex+s*15,Y(women?.49:.485)); x.stroke();
    x.fillStyle=dark; x.globalAlpha=.8; x.beginPath(); x.ellipse(cx+s*6.5,Y(.262),3.4,3.6,0,0,7); x.fill(); x.globalAlpha=1; }
  const lip=women?v3Mix(k.skin,'#a02a35',.6):v3Mix(k.skin,'#8a2f28',.38); x.fillStyle=lip; x.beginPath(); { const up=women?.21:.2, dn=women?.098:.115; x.moveTo(cx-17,Y(.163)); x.quadraticCurveTo(cx-6,Y(up),cx,Y(up-.01)); x.quadraticCurveTo(cx+6,Y(up),cx+17,Y(.163)); x.quadraticCurveTo(cx,Y(dn),cx-17,Y(.163)); x.fill(); }
  x.strokeStyle=v3Mix(k.skin,'#2a0c08',.75); x.lineWidth=2.4; x.beginPath(); x.moveTo(cx-16,Y(.163)); x.quadraticCurveTo(cx,Y(.155),cx+16,Y(.163)); x.stroke(); soft(cx,Y(.1),16,9,mid,.35);
  x.restore(); }

/* ---- the uniform ---- */
// spec.paint(x,k,C,o) draws on a 1024 grid. Materials are kept by everything that changes the picture.
export function athMat(spec,k,C,o){ const T=V3.T, q=v3QV(), crowd=G.drill.objects.filter(p=>p.type==='player').length>14, S=crowd&&q.tex>512&&innerWidth<900?512:q.tex; // a full football field on a phone: half-size uniforms
  const key=[SCENE3D.w,S,spec.key(k,o),JSON.stringify(C),k.num,k.last,k.skin,k.hair,k.h%35,k.coach].join('|'); V3.athMats=V3.athMats||new Map(); let m=V3.athMats.get(key);
  if(m){ V3.athMats.delete(key); V3.athMats.set(key,m); return m; }
  const cv=document.createElement('canvas'); cv.width=cv.height=S; const x=cv.getContext('2d'); x.scale(S/1024,S/1024); x.fillStyle='#ffffff'; x.fillRect(0,0,1024,1024); spec.paint(x,k,C,o);
  x.setTransform(1,0,0,1,0,0); x.drawImage(cv,0,0,Math.round(S/85),S,S*.75,0,Math.round(S/85),S); // carry the start of the cloth past its end, so no line shows at the seam
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.flipY=false; t.anisotropy=4;
  m=new T.MeshStandardMaterial({map:t,vertexColors:true,roughness:1,roughnessMap:v3RoughMap(spec.name,spec.rough[0],spec.rough[1])});
  V3.athMats.set(key,m); if(V3.athMats.size>64){ const [k0,old]=V3.athMats.entries().next().value; if(![...V3.objs.values()].some(e=>e.mat===old)){ old.map.dispose(); old.dispose(); V3.athMats.delete(k0); } }
  return m; }

/* ---- the figure ---- */
// spec: {name, key(k,o), paint, rough:[base,rects], parts(k,C,o) → {pal, fold:[part names], shape, shapeKey}, kit(o),
//        scale(k,o), top (label height), pose(e,s), life(e,s), shoulders(k,o)}
export function v3AthFigure(o,spec){ const T=V3.T, k=spec.kit(o), C=v3Colors(k,o), g=new T.Group(), body=new T.Group(), sc=T.cloneSkinned(V3.ath.scene), j={}; let mesh=null;
  sc.traverse(m=>{ if(m.isSkinnedMesh) mesh=m; if(m.isBone) j[m.name]=m; });
  const P=spec.parts(k,C,o), pal={}, fold=new Set(P.fold.map(n=>APART[n])); for(const n in P.pal) pal[APART[n]]=P.pal[n];
  mesh.geometry=v3PalGeo(V3.ath,JSON.stringify([P.pal,P.fold,P.shapeKey||'']),pal,{fold,at:[0,4.6,0],shape:P.shape}); mesh.material=athMat(spec,k,C,o); mesh.castShadow=true; mesh.receiveShadow=v3QV().shadow>2048; mesh.frustumCulled=false;
  body.add(sc); g.add(body); g.add(v3Shadow(1.3));
  // The shoulder's swing-out group sits between the chest and the shoulder bone, as in the Simple figures.
  const arms=['L','R'].map((s,i)=>{ const sh=j['sh'+s], sp=new T.Group(); sp.position.copy(sh.position); if(P.shZ) sp.position.z=(i?1:-1)*P.shZ; j.chest.add(sp); sp.add(sh); sh.position.set(0,0,0); sp.userData={sw:sh,el:j['el'+s],hand:j['hand'+s],side:i?1:-1}; return sp; });
  const legs=['L','R'].map((s,i)=>{ const h=j['hip'+s]; h.userData={knee:j['knee'+s],ank:j['ankle'+s],side:i?1:-1}; return h; });
  const S=v3Size()*(spec.scale?spec.scale(k,o):1), lab=v3Label(innerLabel(o),k.jersey,1/S,v3SubName(o)); lab.position.y=spec.top||7.3; g.add(lab); g.scale.setScalar(S);
  const e={g,body,legs,arms,up:j.spine,chest:j.chest,neck:j.neck,hd:j.head,hands:[j.handL,j.handR],kit:k,coach:k.coach,lab,mat:mesh.material,mv:0,roll:0,P:{},o,tk:new T.Group(),ath:true,spec,pose:v3AthPose};
  v3AthPose(e,{ph:0,mv:0}); return e; }

/* ---- motion ---- */
const athAng=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
export function v3AthPose(e,s){ const P=e.P, mv=s.mv||0;
  for(const a of e.arms){ a.rotation.set(0,0,0); a.userData.sw.rotation.set(0,0,0); a.userData.el.rotation.set(0,0,0); } for(const h of e.hands) h.rotation.set(0,0,0);
  e.chest.rotation.set(0,0,0); e.up.rotation.set(0,0,0); e.hd.rotation.set(0,0,0); e.neck.rotation.set(0,0,0);
  let moving=!!e.spec.pose(e,s);
  // The lean spreads up the back; e.stiff (0..1) keeps the back flat (a lineman's stance).
  const lean=e.up.rotation.z, k=.42*(1-(e.stiff||0)); e.up.rotation.z=lean*(1-k); e.chest.rotation.z=lean*k;
  // Shoulders turn against the hips on the run.
  const d=v3Clamp(e.legs[0].rotation.z-e.legs[1].rotation.z,-1.2,1.2)*mv; e.up.rotation.y+=d*.06; e.chest.rotation.y+=-d*.2; e.up.rotation.x=-(e.legs[0].userData.lift||0)*.05;
  // The head stays level and follows the ball, as far as a neck turns.
  e.neck.rotation.z=v3Clamp(-lean*.5,-.6,.75); e.hd.rotation.z=v3Clamp(-lean*.38,-.4,.55); let yaw=0; const b=athBall(e);
  if(b){ const dx=b.x-e.g.position.x, dz=b.z-e.g.position.z; if(Math.hypot(dx,dz)>2.5*e.g.scale.x) yaw=v3Clamp(athAng(Math.atan2(-dz,dx)-e.g.rotation.y-e.body.rotation.y-e.up.rotation.y-e.chest.rotation.y),-1.5,1.5); if(Math.abs(yaw)>1.45) yaw*=.5; }
  P.look=P.look===undefined?yaw:P.look+(yaw-P.look)*.14; if(G.A&&Math.abs(P.look-yaw)>.02) moving=true; e.neck.rotation.y=P.look*.4; e.hd.rotation.y=P.look*.5;
  if(e.spec.life&&e.spec.life(e,s)) moving=true; return moving; }
// The nearest ball to this player, in the scene (its drawn place, hands and all).
export function athBall(e){ let best=null, bd=1e9; const see=g=>{ if(!g||!g.visible) return; const d=Math.hypot(g.position.x-e.g.position.x,g.position.z-e.g.position.z); if(d<bd){ bd=d; best=g; } };
  for(const q of V3.objs.values()) if(q.o&&q.o.type==='puck') see(q.g); for(const q of V3.ghosts) if(q.puck) see(q.g); return best&&best.position; }
// Put palm i (0 left, 1 right) on a point p of the scene, w of the way (0..1) from the arm's own pose. The elbow
// drops toward pole (chest space: x forward, y up, z out to that arm's side).
let _ar=null;
export function v3AthReach(e,i,p,w=1,pole=[-.35,-.8,.5]){ if(w<=.01) return; const T=V3.T, a=e.arms[i], u=a.userData, L1=1.05, L2=1.13; /* to the middle of the palm */ _ar=_ar||{dn:new T.Vector3(0,-1,0),q1:new T.Quaternion(),q2:new T.Quaternion(),qi:new T.Quaternion()};
  e.g.updateMatrixWorld(true); const t=e.chest.worldToLocal(new T.Vector3(p.x,p.y,p.z)).sub(a.position), D=v3Clamp(t.length(),.45,L1+L2-.03); t.normalize();
  const po=new T.Vector3(pole[0],pole[1],pole[2]*u.side); po.addScaledVector(t,-po.dot(t)).normalize(); const ca=v3Clamp((L1*L1+D*D-L2*L2)/(2*L1*D),-1,1), sa=Math.sqrt(1-ca*ca), elb=t.clone().multiplyScalar(ca*L1).addScaledVector(po,sa*L1), hand=t.clone().multiplyScalar(D).sub(elb).normalize();
  _ar.q1.setFromUnitVectors(_ar.dn,elb.normalize()); _ar.q2.setFromUnitVectors(_ar.dn,hand); _ar.qi.copy(_ar.q1).invert().multiply(_ar.q2);
  // From the arm's own pose: the shoulder's swing-out folds into the shoulder bone, then both ease over.
  const from=a.quaternion.clone().multiply(u.sw.quaternion); a.rotation.set(0,0,0); u.sw.quaternion.copy(from.slerp(_ar.q1,Math.min(1,w))); u.el.quaternion.slerp(_ar.qi,Math.min(1,w)); }
// Where palm i is in the scene.
export function v3AthPalm(e,i){ const T=V3.T; e.g.updateMatrixWorld(true); return e.hands[i].localToWorld(new T.Vector3(0,-.25,-.08*e.arms[i].userData.side)); }
