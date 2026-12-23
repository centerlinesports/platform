// 🧊 3D players and arena, the realistic side of the 3D view (view3d.js draws the drill itself).
//
// Hockey's people have one look, Game (game3d.js). Two simpler bodies here stand in while its model loads, or if it can't:
//   detailed - built from three.js shapes: numbered jersey, breezers, socks, gloves, helmet and
//              visor, skates with steel, a taped stick (code only, nothing to download)
//   lifelike - a rigged, skinned body: shared/vendor/models/athlete.glb (about 180 KB, ours, made
//              by make-athlete.mjs), loaded with the 3D view and kept offline by the service worker.
//              One draw call per player; the jersey, sleeves and number are a canvas texture.
// Detailed and lifelike share one rig (hips, knees, ankles, spine, chest, neck, head, shoulders,
// elbows, hands), so the same motion code poses both: the skating stride (view3d.js v3Stride),
// and here the arms reaching for the stick (two-bone IK), stick handling with the puck, a slap
// shot wind-up and follow-through, a pass sweep, a free arm swinging on the stride, officials'
// arm swing, and a goalie who turns to face the puck.
//
// The arena (settings.fx3d, on unless turned off): real shadows from the arena lights, the ice
// reflecting players and lights, light banks and a scoreboard overhead, ad panels on the boards,
// glass with stanchions, and a crowd in the seats.
import { G } from './g.js';
import { SCENE3D } from 'sport/sport.js';
import { v3QAuto } from './quality3d.js';
import { innerLabel, rosterOf, teamColor } from './state.js';
import { textOn } from './util.js';
import { V3, v3Clamp, v3Label, v3Mat, v3RR, v3Shadow, v3Size, v3SubName, v3X, v3Z } from './view3d.js';

export const LOOKS3D=['game'], LOOK3D_NAMES={game:'Game',lifelike:'Lifelike',detailed:'Detailed',simple:'Simple'};
// Hockey has one look, 🎮 Game (an older saved look shows as Game too). If its model can't load, players are drawn
// with the lifelike body, and without that one with the detailed shapes: stand-ins, not looks to pick.
// A pack with its own figures (SCENE3D.figure) lists its looks in SCENE3D.looks: football and basketball
// have ['lifelike','simple'] (athlete3d.js); one with none only has its simple figure.
export const v3Looks=()=>SCENE3D.looks||(SCENE3D.figure?['simple']:LOOKS3D);
export const v3Look=()=>{ const L=v3Looks(); let l=G.settings.look3d; if(!L.includes(l)) l=L[0]; if(SCENE3D.figure) return l==='lifelike'&&V3.athFailed?'simple':l;
  if(l==='game'&&V3.hdFailed) l='lifelike'; if(l==='lifelike'&&V3.modelFailed) l='detailed'; return l; };
export const v3Fx=()=>G.settings.fx3d!==false&&!(V3.slow>1&&v3QAuto()); // Auto quality takes the arena effects off on a very slow device
// The model file sits beside three.js in /shared/vendor/.
const v3ModelUrl=()=>new URL((/\/src\/app\.html$/.test(location.pathname)?'../../':'../')+'shared/vendor/models/athlete.glb',location.href).href;
// Start loading the model with three.js; the 3D view opens with the detailed look until it arrives.
export function v3LoadModel(){ if(V3.model||V3.modelP||V3.modelFailed) return V3.modelP;
  const T=V3.T; V3.modelP=new Promise(res=>new T.GLTFLoader().load(v3ModelUrl(),gl=>{ let mesh=null; gl.scene.traverse(m=>{ if(m.isSkinnedMesh) mesh=m; });
      if(!mesh){ V3.modelFailed=true; return res(null); } V3.model={scene:gl.scene,geo:mesh.geometry,variants:new Map()}; V3.sig=''; res(V3.model); },
    undefined,()=>{ V3.modelFailed=true; V3.sig=''; res(null); }));
  return V3.modelP; }

/* ---- shared pieces ---- */
export const PART={jersey:0,pants:1,sock:2,skin:3,helmet:4,visor:5,glove:6,boot:7,blade:8,dark:9,sleeve:10,hair:11};
const SKINS=['#e8b98f','#d9a47a','#b07a52','#8a5a3a','#f1c9a5'], HAIR=['#3b2a1e','#1f1a17','#6b4a2b','#9a7b4f','#4b4b4b'];
export const hash=s=>{ let h=7; for(const c of String(s)) h=(h*31+c.charCodeAt(0))>>>0; return h; };
export function v3Std(c,rough=.6,metal=0){ c=c||'#64748b'; const k='s'+c+rough+metal; if(!V3.mats[k]) V3.mats[k]=new V3.T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal}); return V3.mats[k]; }
export function v3Part(geo,mat,x=0,y=0,z=0){ const m=new V3.T.Mesh(geo,mat); m.position.set(x,y,z); m.castShadow=true; return m; }
function v3RodM(A,B,r,mat){ const T=V3.T, m=new T.Mesh(new T.CylinderGeometry(r,r,A.distanceTo(B),10),mat); m.castShadow=true; m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize()); return m; }
// Who wears what: team colors, a number from the roster (or a made-up one), and the kind of person.
export function v3Kit(o){ const off=o.type==='ref'||o.type==='linesman', coach=o.type==='coach', goalie=o.type==='player'&&o.role==='G';
  const jersey=off?'#f8fafc':coach?(o.color||'#334155'):(o.color||teamColor(o.team)), dark=textOn(jersey)==='#fff', trim=off?'#111827':dark?'#ffffff':'#0f172a';
  const r=rosterOf&&rosterOf(o), num=off||coach?'':String(r&&r.num?r.num:(o.num?((o.role==='D'?2:goalie?30:10)+o.num*7)%99||9:9));
  const h=hash(o.id||o.num||'x');
  return {off,coach,goalie,ref:o.type==='ref',jersey,dark,trim,num,skin:SKINS[h%SKINS.length],hair:HAIR[(h>>>3)%HAIR.length],
    pants:off?'#0b0f17':coach?'#1f2937':'#121826', sock:off?'#0b0f17':coach?'#1f2937':jersey, helmet:off?'#111827':coach?HAIR[(h>>>3)%HAIR.length]:goalie?'#f8fafc':(dark?jersey:'#0f172a'),
    glove:off?SKINS[h%SKINS.length]:coach?'#334155':dark?jersey:'#111827'}; } // officials go bare-handed, so the puck shows in the referee's hand
// The jersey as a texture: body (u 0-.875, v 0-.6, v=0 at the collar, u=.4375 the middle of the
// back), sleeves (v .62-.86) and a white corner for every other part. Number on the back,
// stripes at the hem and elbows; officials get black and white stripes (and the referee orange
// armbands).
function v3JerseyTex(k){ const T=V3.T, cv=document.createElement('canvas'); cv.width=cv.height=512; const x=cv.getContext('2d'), W=448;
  x.fillStyle='#ffffff'; x.fillRect(0,0,512,512); x.fillStyle=k.jersey; x.fillRect(0,0,W,442);
  if(k.off){ x.fillStyle='#111827'; for(let i=0;i<W;i+=28) x.fillRect(i,0,14,442); }
  else { x.fillStyle=k.trim; x.fillRect(0,262,W,14); x.fillRect(0,284,W,6); x.fillRect(0,0,W,10); x.fillRect(0,350,W,12); x.fillRect(0,370,W,5); }
  if(k.ref){ x.fillStyle='#f97316'; x.fillRect(0,336,W,18); }
  if(k.num){ x.save(); x.translate(224,140); x.scale(.62,1); x.font='900 124px "Arial Black",Impact,Helvetica,Arial,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
    if(k.off){ x.fillStyle='#f8fafc'; x.fillRect(-110,-70,220,140); x.fillStyle='#111827'; x.fillText(k.num,0,6); }
    else { x.lineWidth=14; x.strokeStyle=k.dark?'#0f172a':'#ffffff'; x.strokeText(k.num,0,6); x.fillStyle=k.dark?'#ffffff':'#0f172a'; x.fillText(k.num,0,6); }
    x.restore(); }
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.flipY=false; t.anisotropy=4; return t; }

/* ---- the rig both detailed and lifelike players use ---- */
// e = { g (heading, scale), root, legs (v3Leg's hips with knee/ankle in userData), up (spine),
//       chest, neck, head, arms [{sh,el,hand,s}], stick (in root space, so it is not leaned),
//       kit, HIP, lean } — v3Stride poses the legs and spine, v3Upper the arms and stick.
export function v3RigEntry(g,root,j,kit,lab){ const T=V3.T, goalie=kit.goalie, coach=kit.coach||kit.off, HIP=goalie?2.3:coach?2.85:2.45;
  const legs=[j.hipL,j.hipR].map((hip,i)=>{ hip.rotation.order='XZY'; hip.position.y=HIP; hip.userData={knee:i?j.kneeR:j.kneeL,ankle:i?j.ankleR:j.ankleL,side:i?1:-1,h:HIP-.3}; return hip; });
  j.spine.position.y=HIP;
  const e={g,root,legs,up:j.spine,chest:j.chest,neck:j.neck,head:j.head,arms:[{sh:j.shL,el:j.elL,hand:j.handL,s:-1},{sh:j.shR,el:j.elR,hand:j.handR,s:1}],
    kit,goalie,coach,off:kit.off,lab,mv:0,roll:0,lean:goalie?-.3:coach?-.08:-.55,HIP,rig:true};
  if(!kit.off) e.stick=v3StickMesh(goalie,coach), root.add(e.stick);
  e.ring=null; return e; }
// A stick: origin at the heel of the blade, shaft up +Y, blade toward +X.
const STICK_L=4.3;
function v3StickMesh(goalie,coach){ const T=V3.T, s=new T.Group(), shaft=v3Std(coach?'#64748b':'#111827',.35), tape=v3Std('#f8fafc',.8), L=goalie?3.5:STICK_L;
  s.add(v3Part(new T.BoxGeometry(.11,L,.07),shaft,0,L/2,0)); s.add(v3Part(new T.BoxGeometry(.13,.45,.09),tape,0,L-.2,0));
  if(goalie){ s.add(v3Part(new T.BoxGeometry(.26,1.3,.09),shaft,0,.75,0)); s.add(v3Part(new T.BoxGeometry(1.25,.3,.08),tape,.55,.15,0)); }
  else { const b=v3Part(new T.BoxGeometry(1.0,.26,.06),tape,.5,.13,0); s.add(b); }
  s.userData.L=L; return s; }

/* ---- 🧍 detailed: three.js shapes on the rig ---- */
export function v3FigureDetailed(o){
  const T=V3.T, k=v3Kit(o), g=new T.Group(), root=new T.Group(); g.add(root); g.add(v3Shadow(k.goalie?2:1.5));
  const J=new T.MeshStandardMaterial({map:v3JerseyTex(k),roughness:.7}), jm=v3Std(k.jersey,.7), pantsM=v3Std(k.pants,.7), sockM=v3Std(k.sock,.7), skin=v3Std(k.skin,.8),
    helm=v3Std(k.helmet,.35), glove=v3Std(k.glove,.6), boot=v3Std('#0b0f17',.4), steel=v3Std('#cbd5e1',.25,.9), white=v3Std('#f8fafc',.6), trimM=v3Std(k.trim,.7);
  const G3=(p,x=0,y=0,z=0)=>{ const n=new T.Group(); n.position.set(x,y,z); (p||root).add(n); return n; }, j={};
  // Legs: hip → knee → ankle (thigh and shin 1.3 ft, like the lifelike body).
  for(const [s,z] of [['L',-.38],['R',.38]]){ const hip=j['hip'+s]=G3(root,0,2.9,z), knee=j['knee'+s]=G3(hip,0,-1.3,0), ank=j['ankle'+s]=G3(knee,0,-1.3,0);
    hip.add(v3Part(new T.CylinderGeometry(.46,.36,1.15,16),pantsM,0,-.5,0));
    knee.add(v3Part(new T.CylinderGeometry(.3,.21,1.15,14),k.goalie?white:sockM,0,-.6,0)); if(!k.goalie&&!k.coach&&!k.off) knee.add(v3Part(new T.CylinderGeometry(.27,.26,.12,14),trimM,0,-.32,0));
    if(k.goalie){ const pad=v3Part(new T.BoxGeometry(.6,1.75,.7),white,.25,-.55,0); knee.add(pad); knee.add(v3Part(new T.BoxGeometry(.62,.12,.72),v3Std(k.jersey,.6),.26,-.2,0)); }
    ank.add(v3Part(new T.BoxGeometry(.95,.45,.38),boot,.12,.22,0)); ank.add(v3Part(new T.BoxGeometry(1.0,.2,.1),v3Std('#1f2937',.5),.1,-.08,0)); ank.add(v3Part(new T.BoxGeometry(1.1,.08,.04),steel,.1,-.25,0)); }
  // Breezers, jersey (number on the back), shoulder yoke, neck and head with helmet and visor.
  const spine=j.spine=G3(root,0,2.9,0), chest=j.chest=G3(spine,0,1.0,0);
  spine.add(v3Part(new T.CylinderGeometry(.78,.66,.7,20),pantsM,0,.05,0));
  // The cylinder's seam is at the front (thetaStart 90°), so u 0.5 is the middle of the back, like the lifelike body.
  const bg=new T.CylinderGeometry(k.goalie?1.1:.97,.8,1.95,28,1,true,Math.PI/2), uv=bg.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*.875,(1-uv.getY(i))*.6);
  chest.add(v3Part(bg,J,0,-.05,0));
  const yoke=v3Part(new T.SphereGeometry(k.goalie?1.1:.98,24,10,0,Math.PI*2,0,Math.PI/2),jm,0,.9,0); yoke.scale.set(.62,.32,1); chest.add(yoke);
  const neck=j.neck=G3(chest,0,1.05,0), head=j.head=G3(neck,0,.3,0); neck.add(v3Part(new T.CylinderGeometry(.18,.19,.4,10),skin,0,.05,0));
  const face=v3Part(new T.SphereGeometry(.33,18,14),skin,.03,.36,0); face.scale.set(1,1.15,.9); head.add(face);
  head.add(v3Part(new T.SphereGeometry(.05,8,6),v3Std('#0b0f17',.4),.33,.42,-.11)); head.add(v3Part(new T.SphereGeometry(.05,8,6),v3Std('#0b0f17',.4),.33,.42,.11));
  const hel=v3Part(new T.SphereGeometry(.4,22,14,0,Math.PI*2,0,Math.PI*.55),helm,-.02,.4,0); hel.scale.set(1,1,.9); head.add(hel);
  if(!k.coach){ if(k.goalie){ const cage=new T.Mesh(new T.SphereGeometry(.4,12,10,-Math.PI*.45,Math.PI*.9,Math.PI*.3,Math.PI*.45),new T.MeshStandardMaterial({color:'#e5e7eb',wireframe:true})); cage.rotation.y=Math.PI/2; cage.position.set(.02,.34,0); head.add(cage); }
    else { const vis=new T.Mesh(new T.CylinderGeometry(.42,.42,.18,20,1,true,-Math.PI*.32,Math.PI*.64),new T.MeshStandardMaterial({color:'#0b1220',roughness:.05,metalness:.4,transparent:true,opacity:.35,side:T.DoubleSide})); vis.position.set(-.02,.42,0); vis.rotation.y=Math.PI/2; head.add(vis); } }
  // Arms: shoulder → elbow → hand, each a group that v3Upper turns.
  for(const [s,z] of [['L',-.82],['R',.82]]){ const sh=j['sh'+s]=G3(chest,0,.95,z), el=j['el'+s]=G3(sh,0,-.85,0), hand=j['hand'+s]=G3(el,0,-.8,0), sl=jm;
    sh.add(v3Part(new T.SphereGeometry(.3,12,10),jm,0,0,0)); sh.add(v3Part(new T.CylinderGeometry(.28,.25,.85,12),sl,0,-.42,0));
    el.add(v3Part(new T.SphereGeometry(.25,10,8),k.off?jm:trimM,0,0,0)); el.add(v3Part(new T.CylinderGeometry(.23,.2,.75,12),jm,0,-.38,0));
    if(k.ref) sh.add(v3Part(new T.CylinderGeometry(.295,.29,.16,12),v3Std('#f97316',.6),0,-.35,0));
    if(k.goalie&&s==='L'){ const mitt=v3Part(new T.CylinderGeometry(.42,.42,.18,16),glove,0,-.18,0); mitt.rotation.x=Math.PI/2; hand.add(mitt); }
    else if(k.goalie){ hand.add(v3Part(new T.BoxGeometry(.18,.9,.65),white,0,-.1,.3)); hand.add(v3Part(new T.BoxGeometry(.3,.32,.3),glove,0,-.1,0)); }
    else hand.add(v3Part(new T.BoxGeometry(.38,.36,.32),k.coach?skin:glove,.03,-.14,0)); }
  return v3RigEntry(g,root,j,k,v3RigLabel(g,o,k)); }
// The label above the head (role and number, like the flat view), drawn on layer 1 so the ice's mirror skips it.
export function v3RigLabel(g,o,k){ const S=v3Size(), lab=v3Label(k.off?(k.ref?'REF':'LINES'):innerLabel(o),k.off?'#111827':k.jersey,1/S,k.off?'':v3SubName(o)); lab.position.y=7.4; lab.layers.set(1); g.add(lab); g.scale.setScalar(S); return lab; }

/* ---- 🧍 lifelike: the skinned model ---- */
// Each palette (skin, helmet, pants, socks, gloves, coach or not) is a geometry that shares the
// model's positions, normals and skin weights and adds its own vertex colors.
function v3ModelGeo(k){ const T=V3.T, M=V3.model, key=[k.skin,k.helmet,k.pants,k.sock,k.glove,k.coach?1:0,k.goalie?1:0].join(); let g=M.variants.get(key); if(g) return g;
  const src=M.geo, part=src.attributes._part, n=part.count, col=new Float32Array(n*3), c=new T.Color();
  const pal={[PART.jersey]:'#ffffff',[PART.sleeve]:'#ffffff',[PART.pants]:k.pants,[PART.sock]:k.goalie?'#f8fafc':k.sock,[PART.skin]:k.skin,[PART.helmet]:k.helmet,[PART.visor]:'#1e293b',[PART.glove]:k.glove,[PART.boot]:'#0b0f17',[PART.blade]:'#d4dce6',[PART.dark]:'#111418',[PART.hair]:k.hair};
  for(let i=0;i<n;i++){ c.set(pal[Math.round(part.getX(i))]||'#ffffff'); c.convertSRGBToLinear(); col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b; }
  g=new T.BufferGeometry(); for(const a of ['normal','uv','skinIndex','skinWeight']) g.setAttribute(a,src.attributes[a]); g.setIndex(src.index);
  let pos=src.attributes.position;
  // Coaches: no visor (folded away inside the head).
  if(k.coach){ const p=pos.array.slice(); for(let i=0;i<n;i++) if(Math.round(part.getX(i))===PART.visor){ p[i*3]=0; p[i*3+1]=5.6; p[i*3+2]=0; } pos=new T.BufferAttribute(p,3); }
  g.setAttribute('position',pos); g.setAttribute('color',new T.BufferAttribute(col,3)); g.boundingSphere=src.boundingSphere; M.variants.set(key,g); return g; }
export function v3FigureLifelike(o){
  const T=V3.T, k=v3Kit(o), g=new T.Group(), sc=T.cloneSkinned(V3.model.scene); let mesh=null; const j={};
  sc.traverse(m=>{ if(m.isSkinnedMesh) mesh=m; if(m.isBone) j[m.name]=m; });
  mesh.geometry=v3ModelGeo(k); mesh.material=new T.MeshStandardMaterial({map:v3JerseyTex(k),vertexColors:true,roughness:.62}); mesh.castShadow=true; mesh.frustumCulled=false;
  g.add(sc); g.add(v3Shadow(k.goalie?2:1.5));
  // Goalie gear on the bones: leg pads, catching glove, blocker, a bigger chest protector, a cage.
  if(k.goalie){ const white=v3Std('#f8fafc',.6), tm=v3Std(k.jersey,.6);
    for(const s of ['L','R']){ const pad=v3Part(new T.BoxGeometry(.62,1.8,.72),white,.27,-.6,0); j['knee'+s].add(pad); j['knee'+s].add(v3Part(new T.BoxGeometry(.64,.14,.74),tm,.28,-.15,0)); }
    const mitt=v3Part(new T.CylinderGeometry(.44,.44,.2,16),v3Std(k.jersey,.6),0,-.2,0); mitt.rotation.x=Math.PI/2; j.handL.add(mitt);
    j.handR.add(v3Part(new T.BoxGeometry(.18,.92,.66),white,0,-.12,.32)); j.chest.scale.set(1.12,1.04,1.1);
    const cage=new T.Mesh(new T.SphereGeometry(.42,12,10,-Math.PI*.45,Math.PI*.9,Math.PI*.3,Math.PI*.45),new T.MeshStandardMaterial({color:'#e5e7eb',wireframe:true})); cage.rotation.y=Math.PI/2; cage.position.set(.04,.34,0); j.head.add(cage); }
  return v3RigEntry(g,j.root,j,k,v3RigLabel(g,o,k)); }

/* ---- motion of the upper body ---- */
const V=()=>new V3.T.Vector3();
const V3_ARM=1.62, V3_PALM=.25; // how far a wrist reaches from its shoulder (v3Reach stops at 1.63), and the palm from the wrist
let _tmp, _q1, _q2, _qi, _m, _down;
// Two-bone reach: turn shoulder and elbow so the hand lands on p (in the chest's space). The elbow
// bends out to the side and a little back, like a skater's.
export function v3Reach(a,p){ const T=V3.T; if(!_tmp){ _tmp=V(); _q1=new T.Quaternion(); _q2=new T.Quaternion(); _qi=new T.Quaternion(); _down=new T.Vector3(0,-1,0); }
  const S=a.sh.position, d=p.clone().sub(S), L1=a.L1||.85, L2=a.L2||.8, dist=v3Clamp(d.length(),.35,L1+L2-.02); d.normalize();
  const pole=new T.Vector3(a.hold&&a.s<0?-1.6:-.35,a.hold?a.s<0?.2:-.6:-.3,a.s).normalize(); pole.addScaledVector(d,-pole.dot(d)).normalize();
  const ca=v3Clamp((L1*L1+dist*dist-L2*L2)/(2*L1*dist),-1,1), sa=Math.sqrt(1-ca*ca);
  const elb=d.clone().multiplyScalar(ca*L1).addScaledVector(pole,sa*L1), hand=d.clone().multiplyScalar(dist);
  _q1.setFromUnitVectors(_down,elb.clone().normalize()); a.sh.quaternion.copy(_q1);
  _q2.setFromUnitVectors(_down,hand.sub(elb).normalize()); _qi.copy(_q1).invert(); a.el.quaternion.copy(_qi.multiply(_q2)); a.hand.quaternion.set(0,0,0,1); }
// 🧤 Close a glove (grip3d.js) round the shaft at p: y points up the shaft, both in the chest's space.
// The hand turns about the shaft so its fingers carry on from the forearm; what is left of the bend is
// shared between the wrist and a slightly slanted grip, like a real hand on a stick.
// edge: the shaft's narrow top edge. The top hand comes over it, so the V of thumb and index finger lies on it.
let _h;
export function v3Hold(a,p,y,edge){ const T=V3.T; if(!_h) _h={m:new T.Matrix4(),q:new T.Quaternion(),i:new T.Quaternion()};
  const blade=y.clone().negate(), w=p.clone(), arm=new T.Vector3(), F=new T.Vector3(), over=a.s<0&&edge, usual=over?edge.clone().negate():a.s<0?new T.Vector3(.4,.5,.75):new T.Vector3(.7,-.1,-.7); usual.addScaledVector(blade,-usual.dot(blade)).normalize(); // where the fingers point in the ready stance: keeps a forearm in line with the shaft (a big wind-up) from spinning the hand
  for(let n=0;n<9;n++){ v3Reach(a,w); _h.i.copy(a.sh.quaternion).multiply(a.el.quaternion); arm.set(0,-1,0).applyQuaternion(_h.i);
    // The fingers go where the grip wants them (usual), turned back toward the forearm's own line until the wrist bends under 47°.
    const along=v3Clamp(arm.dot(blade),-1,1), nat=arm.clone().addScaledVector(blade,-along), t=v3Clamp(Math.asin(along)*.5,-.4,.4); if(nat.lengthSq()<1e-3) nat.copy(usual); nat.normalize();
    for(let q=0;q<=10;q++){ F.copy(usual).lerp(nat,q/10); if(F.lengthSq()<1e-3) F.copy(nat); F.normalize(); if((arm.dot(F)*Math.cos(t)+along*Math.sin(t))>.68) break; }
    const X=blade.clone().multiplyScalar(Math.cos(t)).addScaledVector(F,-Math.sin(t)), Y=F.clone().multiplyScalar(-Math.cos(t)).addScaledVector(blade,-Math.sin(t));
    _h.m.makeBasis(X,Y,X.clone().cross(Y)); _h.q.setFromRotationMatrix(_h.m); w.lerp(p.clone().sub(a.hold.clone().applyQuaternion(_h.q)),n<8?.6:1); }
  v3Reach(a,w); a.hand.quaternion.copy(_h.i.copy(a.sh.quaternion).multiply(a.el.quaternion).invert().multiply(_h.q)); }
// Point the stick: heel of the blade at B, shaft toward the top hand target, blade along f.
export function v3AimStick(st,B,top,f){ const T=V3.T; if(!_m) _m=new T.Matrix4(); const y=top.clone().sub(B).normalize(), x=f.clone().addScaledVector(y,-f.dot(y)).normalize(), z=x.clone().cross(y);
  _m.makeBasis(x,y,z); st.quaternion.setFromRotationMatrix(_m); st.position.copy(B); st.updateMatrix(); }
const lerp3=(a,b,t)=>a.clone().lerp(b,v3Clamp(t,0,1)), ease=t=>{ t=v3Clamp(t,0,1); return t*t*(3-2*t); };
const P3=(x,y,z)=>new V3.T.Vector3(x,y,z);
// act: {kind:'shot'|'pass', w: 0..1 through the shot or pass}; has: carrying the puck; t: the clock.
export function v3Upper(e,{has,act,t,ph}){ if(!e.rig) return; const T=V3.T, k=e.kit, mv=e.mv;
  // Keep the eyes level whatever the lean.
  e.neck.rotation.z=-e.up.rotation.z*.55; e.head.rotation.z=-e.up.rotation.z*.35;
  const [L,R]=e.arms, swing=Math.sin(ph||0)*mv;
  if(k.off){ // Officials: no stick, arms swing with the stride (or hang at rest).
    for(const a of e.arms){ const sw=a.s<0?swing:-swing; v3Reach(a,P3(.25+sw*.75,a.sh.position.y-1.5+Math.abs(sw)*.2,a.s*(.95))); } return; }
  const fist=!!R.hold; // 🧤 real gloves (Game look): shots swing round the top hand, which stays in front of the body with the whole stick's length out to the blade
  let B, top, f=P3(1,0,-.12), twist=0, twist0=0, drop=0;
  if(e.catcher){ B=P3(2.35,.08,1.0); top=P3(1.72,2.5,1.42); f=P3(-.12,0,-1); } // 🎮 a paddle that stands up nearly straight, behind the blocker
  else if(e.goalie){ B=P3(2.8,.08,.95); top=P3(1.55,2.35,.95); f=P3(-.15,0,-1); }
  else if(e.coach){ B=P3(2.4,.1,.75); top=P3(1.0,3.9,.05); }
  else { B=P3(2.95,.1,.8); top=P3(1.35,3.35,-.1); if(fist){ B=P3(3.2,.1,1.15); top=P3(1.4,2.8,-.95); twist0=.36; drop=.34; e.up.rotation.z-=.12; } // 🧤 the top hand in front of the hip, clear of the jersey, the bottom shoulder a little forward
    if(has&&!act){ const s=Math.sin(t*7.5); B.z+=.42*s; B.x+=.18*Math.cos(t*7.5)-.05; f=P3(1,0,-.12-.25*s); }
    else if(mv>.5&&!act)B.x+=.2*swing-.25; }
  let flex=0; // 🎮 Game look: how far the stick's lower shaft bends (game3d.js stick)
  if(act&&!e.goalie){ const w=act.w, st=act.style;
    if(act.kind==='recv'){ // 🎮 catching a pass: the blade goes out to meet the puck, then gives with it
      const meet=P3(3.3,.1,1.0), give=P3(2.3,.1,.72), s=ease(w/.6), r=ease((w-.6)/.22), z=ease((w-.82)/.18);
      B=w<.6?lerp3(B,meet,s):w<.82?lerp3(meet,give,r):lerp3(give,B,z); top=lerp3(top,fist?P3(1.6,3.0,-.5):P3(1.15,3.35,.1),s*(1-r*.6)*(1-z)); twist=.15*s*(1-r); }
    else if(act.kind==='shot'&&(st==='wrist'||st==='snap')){ const sn=st==='snap';
      // 🎮 Wrist shot: the blade draws back along the ice, sweeps forward and rolls up into a high
      // finish pointing at the target. Snap shot: a short lift back, a quick slap down, a short finish.
      // Both release at V3_HOLD (.27), when the puck leaves the blade.
      const back=sn?P3(1.9,.75,1.3):P3(.6,.08,1.6), backT=sn?P3(1.05,3.5,.3):fist?P3(1.2,3.1,-.2):P3(.45,3.4,.5), hit=P3(3.05,.12,.4),
        fol=fist?sn?P3(4.8,1.1,-.5):P3(4.75,2.1,-1.5):sn?P3(3.4,1.0,-.25):P3(3.5,2.2,-.8), folT=fist?P3(1.6,3.1,-.75):sn?P3(1.5,3.3,-.3):P3(1.95,3.25,-.8), a=sn?.17:.12, b=.27, c=sn?.4:.46;
      if(w<a){ const s=ease(w/a); B=lerp3(B,back,s); top=lerp3(top,backT,s); twist=-.35*s; }
      else if(w<b){ const s=ease((w-a)/(b-a)); B=lerp3(back,hit,s); top=lerp3(backT,top,s); twist=-.35+.45*s; flex=-(sn?.16:.11)*Math.sin(Math.PI*s); }
      else if(w<c){ const s=ease((w-b)/(c-b)); B=lerp3(hit,fol,s); top=lerp3(top,folT,s); twist=.1+.3*s; flex=.04*Math.sin(Math.PI*s); }
      else { const s=ease((w-c)/(.9-c)); B=lerp3(fol,B,s); top=lerp3(folT,top,s); twist=.4*(1-s); } }
    else if(act.kind==='shot'){ // wind-up (stick back and high), strike, follow-through, settle.
      // 🎮 A one-timer is already wound up when the pass arrives (act.pre: the wind-up before its line starts).
      const back=fist?P3(-1.1,4.3,2.7):P3(-.6,3.1,1.7), backT=fist?P3(1.55,3.2,-.3):P3(1.0,3.7,.35), hit=P3(2.8,.1,.55), fol=fist?P3(4.1,4.1,-2.6):P3(3.0,2.6,-.7), folT=fist?P3(1.7,3.2,-.55):P3(1.45,3.3,-.55), ot=st==='onetimer';
      const wu=ot?0:.22, hs=ot?.07:.3, fe=ot?.22:.45;
      if(act.pre!==undefined){ const s=ease(act.pre); B=lerp3(B,back,s); top=lerp3(top,backT,s); twist=-.5*s; }
      else if(w<wu){ const s=ease(w/wu); B=lerp3(B,back,s); top=lerp3(top,backT,s); twist=-.5*s; }
      else if(w<hs){ const s=ease((w-wu)/(hs-wu)); B=lerp3(back,hit,s); top=lerp3(backT,top,s); twist=-.5+.6*s; flex=-.22*Math.sin(Math.PI*Math.min(1,s*1.15)); }
      else if(w<fe){ const s=ease((w-hs)/(fe-hs)); B=lerp3(hit,fol,s); top=lerp3(top,folT,s); twist=.1+.3*s; flex=.06*Math.sin(Math.PI*s); }
      else { const s=ease((w-fe)/.4); B=lerp3(fol,B,s); top=lerp3(folT,top,s); twist=.4*(1-s); } }
    else { const s=ease(w/.3), r=ease((w-.3)/.4); const a1=P3(3.4,.35,-.1); B=w<.3?lerp3(B,a1,s):lerp3(a1,B,r); twist=w<.3?.2*s:.2*(1-r); flex=w<.3?-.06*Math.sin(Math.PI*s):0; } }
  if(e.stick.userData.low) e.stick.userData.low.rotation.z=flex;
  e.up.rotation.y+=twist+twist0; e.up.rotation.x+=drop; if(fist) e.neck.rotation.y=-twist0; // the head keeps looking ahead
  // The stick turns so its narrow top edge faces up and the blade carries on away from the body: flat on the ice
  // in the ready stance, toe up in a finish.
  if(fist&&!e.goalie){ f=P3(0,1,0); B.y=Math.max(.02,B.y-.08*v3Clamp(1-(B.y-.1)/.4,0,1)); } // the heel's bottom edge is the stick's origin, so on the ice means zero
  v3AimStick(e.stick,B,top,f);
  // Hands on the stick: the top hand near the knob, the bottom hand halfway down. Both stay on it
  // the whole time, with or without the puck.
  const Ls=e.stick.userData.L, axis=()=>top.clone().sub(B).normalize(), grip=s=>B.clone().addScaledVector(axis(),s);
  e.g.updateMatrixWorld(true);
  const local=v=>e.chest.worldToLocal(v.clone().applyMatrix4(e.root.matrixWorld)); // the stick hangs from root, which turns in a hockey stop
  if(e.goalie&&e.catcher){ v3GoalieGloves(e,{L,R,local,grip,Ls}); return; }
  if(e.goalie){ v3Reach(R,local(grip(Ls-.35))); v3Reach(L,P3(.9,L.sh.position.y-.65,-1.25)); L.hand.rotation.y=-.6; return; }
  // Arms are 1.65 ft long to the wrist: a bottom hand that can't reach halfway down slides up the shaft until it
  // can (never within 1 ft of the top hand), and if it still falls short the shaft tips toward the
  // body. The blade stays where it is. Shots, passes and catches keep their own swing and only slide.
  const hi=Ls-(fist?.23:.22), S=[L,R].map(a=>e.root.worldToLocal(a.sh.getWorldPosition(V()))), short=(i,s)=>{ const d=S[i].clone().sub(grip(s)), n=d.length(); return d.multiplyScalar(Math.max(0,n-(fist?1.8:V3_ARM)-(fist?.3:i?V3_PALM:0))/n); };
  // 🧤 The bottom hand rests a forearm's length (1.35 ft) below the top hand and slides down the shaft for power:
  // most on a slap shot, a little on wrist and snap shots, then back up.
  const reach=act&&act.kind==='shot'?(act.style==='slap'||act.style==='onetimer'?.5:.2)*(act.pre!==undefined?ease(act.pre):Math.min(act.style==='onetimer'?1:ease(act.w/.15),1-ease((act.w-.45)/.4))):0, far=fist?hi-1.35-reach:Ls*.52;
  let lo=far; const slide=()=>{ lo=far; while(lo<hi-(fist?1.1:1.05)&&short(1,lo).lengthSq()>0) lo+=.05; };
  slide();
  // 🧤 With real gloves the hands and the shaft between them also stay outside the jersey: how far
  // forward (the chest's +X) the shaft has to come at s to clear the body.
  const fwd=fist&&P3(1,0,0).transformDirection(e.chest.matrixWorld).transformDirection(e.root.matrixWorld.clone().invert()), inside=s=>{ const p=local(grip(s)), q=1-(p.z/1.05)**2; return p.y>-1.6&&p.y<1.1&&q>0?Math.max(0,.92*Math.sqrt(q)-p.x):0; };
  const clear=D=>{ let m=0; if(fist) for(const s of [hi,(hi+lo)/2,lo]){ const d=inside(s); if(d>.01){ top.addScaledVector(fwd,d*D/s); m=1; } } return m; };
  if(!act||fist){ const D=top.distanceTo(B); for(let i=0;i<(fist?12:4);i++){ let moved=clear(D);
      if(fist) for(const [j,q] of [[0,hi],[1,lo]]){ const d=grip(q).sub(S[j]), n=d.length(); if(n<.95){ d.addScaledVector(fwd,.3).normalize(); top.addScaledVector(d,(.95-n)*D/q); moved=1; } } // nor folded up against their own shoulder
      const r=short(1,lo), l=short(0,hi); if(!moved&&r.lengthSq()+l.lengthSq()<1e-5) break;
      top.addScaledVector(r,D/lo).addScaledVector(l,D/hi); slide(); if(i===11) clear(D); }
    v3AimStick(e.stick,B,top,f); }
  if(fist){ const c=local(grip(lo)), y=local(grip(hi)).sub(c).normalize(); const edge=P3(1,0,0).applyQuaternion(e.stick.quaternion).transformDirection(e.root.matrixWorld).transformDirection(e.chest.matrixWorld.clone().invert()); v3Hold(L,local(grip(hi)),y,edge); v3Hold(R,c,y); return; }
  v3Reach(L,local(grip(hi)));
  const p=grip(lo); v3Reach(R,local(p.addScaledVector(S[1].clone().sub(p).normalize(),V3_PALM))); // the palm on the shaft, not the wrist
}

// 🎮 The Game look's goalie: the fist closes round the stick's paddle with the blocker's board square
// to the shooter in front of it, and the catcher is held out open, fingers up and out.
function v3GoalieGloves(e,{L,R,local,grip,Ls}){ const T=V3.T, hold=grip(Ls-.5);
  const y=local(grip(Ls)).sub(local(hold)).normalize(); v3Hold(R,local(hold),y); e.blocker.position.copy(hold).add(P3(.42,.12,0)); e.blocker.rotation.set(0,-.08,.1);
  v3Reach(L,P3(1.0,L.sh.position.y-.75,-1.35)); e.g.updateMatrixWorld(true);
  e.catcher.scale.setScalar(.9); e.catcher.rotation.set(-.5,.12,0); e.catcher.position.copy(e.root.worldToLocal(L.hand.getWorldPosition(new T.Vector3()))).add(P3(.36,.38,0).applyEuler(e.catcher.rotation)); }

/* ---- the arena: shadows, reflections, lights, boards, glass, crowd ---- */
export function v3Arena(){ const T=V3.T, R=V3.R, scene=V3.scene, W=SCENE3D.w, H=SCENE3D.h, C=SCENE3D.corner||0, Bh=SCENE3D.boards||3.5;
  const fx=new T.Group(); fx.name='arena'; scene.add(fx); V3.fx=fx;
  // Shadows from the main light (soft edges).
  R.shadowMap.type=1; /* PCFShadowMap, softened by shadow.radius */ const sun=V3.sun, sc=sun.shadow.camera; sun.position.set(-30,160,55); sc.left=-W/2-12; sc.right=W/2+12; sc.top=H/2+20; sc.bottom=-H/2-20; sc.near=40; sc.far=320;
  sun.shadow.mapSize.set(innerWidth>900?4096:2048,innerWidth>900?2048:1024); sun.shadow.bias=-.0005; sun.shadow.normalBias=.04; sun.shadow.radius=3; sun.target.position.set(0,0,0); scene.add(sun.target);
  V3.ice.receiveShadow=true;
  // The ice reflects: a mirror just under the ice, seen through it (labels and marks stay out of the mirror: layer 1).
  const rs=Math.min(2,devicePixelRatio||1)*.5, mirror=new T.Reflector(new T.PlaneGeometry(W+12,H+20),{textureWidth:Math.round(innerWidth*rs),textureHeight:Math.round(innerHeight*rs),color:'#7f8a99',clipBias:.003});
  mirror.rotation.x=-Math.PI/2; mirror.position.y=-.02; V3.mirror=mirror; scene.add(mirror);
  const rcam=mirror.getReflectionCamera.bind(mirror); mirror.getReflectionCamera=c=>{ const rc=rcam(c); rc.layers.mask=1; return rc; }; // layer 0 only
  // Light banks over the ice and a scoreboard hanging at center ice.
  // They hang in one group, so a view from above can hide them (view3d.js v3Overhead).
  const over=new T.Group(); over.name='overhead'; fx.add(over); V3.over=over;
  const lampM=new T.MeshBasicMaterial({color:'#fffbe8'}), rig=new T.MeshLambertMaterial({color:'#475569'});
  if(SCENE3D.lamps!==false) for(let i=0;i<7;i++) for(let r=0;r<3;r++){ const x=v3X(W*(i+.5)/7), z=v3Z(H*(r+.5)/3); const lamp=new T.Mesh(new T.BoxGeometry(5,.4,2.2),lampM); lamp.position.set(x,70,z); over.add(lamp); const frame=new T.Mesh(new T.BoxGeometry(5.6,.6,2.8),rig); frame.position.set(x,70.5,z); over.add(frame); }
  if(SCENE3D.lamps!==false) for(const z of [v3Z(H*.18),v3Z(H*.5),v3Z(H*.82)]){ const truss=new T.Mesh(new T.BoxGeometry(W+30,.8,.8),rig); truss.position.set(0,71.2,z); over.add(truss); }
  const board=new T.Group(); board.position.set(0,48,0); board.visible=SCENE3D.scoreboard!==false; over.add(board);
  const scr=v3ScoreTex(), boxM=new T.MeshLambertMaterial({color:'#1e293b'});
  board.add(new T.Mesh(new T.BoxGeometry(22,12,22),[new T.MeshBasicMaterial({map:scr}),new T.MeshBasicMaterial({map:scr}),boxM,boxM,new T.MeshBasicMaterial({map:scr}),new T.MeshBasicMaterial({map:scr})]));
  board.add(new T.Mesh(new T.BoxGeometry(16,3,16),boxM).translateY(-7.5)); const cable=new T.Mesh(new T.CylinderGeometry(.15,.15,22,6),rig); cable.position.y=17; board.add(cable);
  // Fill light from above: a cool wash on the ice, warm on the players.
  const fill=new T.HemisphereLight('#f8fbff','#334155',.35); fx.add(fill);
  if(SCENE3D.boards){
    // Ad panels on the inside of the boards' straight runs.
    const ads=['CENTER | LINE SPORTS','PRACTICE PLANNER','CENTERLINESPORTS.APP','DRAW · PLAY · COACH'], adM=ads.map((t,i)=>new T.MeshLambertMaterial({map:v3AdTex(t,i)}));
    const panel=(x,z,len,rot,i)=>{ const m=new T.Mesh(new T.PlaneGeometry(len,Bh*.55),adM[i%adM.length]); m.position.set(x,.85+Bh*.3,z); m.rotation.y=rot; fx.add(m); };
    const runs=Math.max(1,Math.round((W-2*C)/22)), len=(W-2*C)/runs;
    for(let i=0;i<runs;i++){ const x=v3X(C+len*(i+.5)); panel(x,v3Z(0)+.05,len-1.2,0,i); panel(x,v3Z(H)-.05,len-1.2,Math.PI,i+2); }
    for(const [x,rot] of [[v3X(0)+.05,Math.PI/2],[v3X(W)-.05,-Math.PI/2]]) panel(x,0,Math.max(4,H-2*C-4),rot,1);
    // Glass: stanchions and a top rail along the straight runs.
    if(SCENE3D.glass){ const post=new T.MeshPhongMaterial({color:'#e2e8f0',shininess:60}), G0=Bh+.3, GH=SCENE3D.glass;
      for(let x=C;x<=W-C+.1;x+=8) for(const y of [-.15,H+.15]){ const m=new T.Mesh(new T.BoxGeometry(.18,GH,.18),post); m.position.set(v3X(x),G0+GH/2,v3Z(y)); fx.add(m); }
      for(let y=C;y<=H-C+.1;y+=8) for(const x of [-.15,W+.15]){ const m=new T.Mesh(new T.BoxGeometry(.18,GH,.18),post); m.position.set(v3X(x),G0+GH/2,v3Z(y)); fx.add(m); }
      for(const y of [-.15,H+.15]){ const m=new T.Mesh(new T.BoxGeometry(W-2*C,.14,.22),post); m.position.set(0,G0+GH,v3Z(y)); fx.add(m); } }
    // A crowd in the seats: a repeating texture of fans in team colors.
    const crowd=v3Crowd(); for(let k=0;k<6;k++){ const s=v3RR(-(16+k*9),-(16+k*9),W+16+k*9,H+16+k*9,C?C+16+k*9:0), hole=v3RR(-(10+k*9),-(10+k*9),W+10+k*9,H+10+k*9,C?C+10+k*9:0,true); s.holes.push(hole);
      const g=new T.ExtrudeGeometry(s,{depth:.4,bevelEnabled:false,curveSegments:20}); const m=new T.Mesh(g,crowd); m.rotation.x=-Math.PI/2; m.position.y=2.4+k*4.3; fx.add(m); } }
  v3FxApply(); }
// Turn the arena effects on or off (settings.fx3d): shadows, the mirror and the extras.
export function v3FxApply(){ if(!V3.fx) return; const on=v3Fx(); V3.fx.visible=on&&(SCENE3D.arena?SCENE3D.arena():true); V3.mirror.visible=on&&(SCENE3D.mirror?SCENE3D.mirror():true); /* mirror(): a pack can turn the floor's reflection off (beach sand) */ V3.sun.castShadow=on; V3.R.shadowMap.enabled=on;
  V3.ice.material.transparent=on; V3.ice.material.opacity=on?.86:1; V3.ice.material.needsUpdate=true;
  V3.scene.traverse(m=>{ if(m.material&&!Array.isArray(m.material)) m.material.needsUpdate=true; });
  V3.scene.background.set(SCENE3D.sky?SCENE3D.sky(on):on?'#0d1626':'#16243a'); /* mirror, arena, sky: a pack's outdoor court (volleyball's beach) */ V3.dirty=true; }
// Figures, nets and pucks cast shadows; the label sprites and highlight marks stay out of the mirror.
export function v3CastAll(grp){ grp.traverse(m=>{ const flat=m.geometry&&(m.geometry.type==='CircleGeometry'||m.geometry.type==='RingGeometry');
  if(m.isMesh&&!flat&&!m.material.transparent) m.castShadow=true; if(m.isSprite||flat) m.layers.set(1); }); }
// 🏒 The scoreboard: team names, the score (game3d.js v3Scoreboard counts goals in the drill) and,
// for a moment after a goal, GOAL! in the scoring team's color instead of the clock. The clock counts
// down from the drill's minutes while it plays (game3d.js v3Scoreboard).
function v3ScoreTex(){ const T=V3.T, cv=document.createElement('canvas'); cv.width=512; cv.height=288;
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; V3.score={cv,tex:t,a:-1,b:-1,flash:'',clock:'',names:''}; v3ScoreDraw(0,0,'','20:00'); return t; }
export function v3ScoreDraw(a,b,flash,clock){ const S=V3.score; const names=JSON.stringify(G.settings.teams); if(!S||(S.a===a&&S.b===b&&S.flash===flash&&S.clock===clock&&S.names===names)) return; S.names=names; S.a=a; S.b=b; S.flash=flash; S.clock=clock;
  const x=S.cv.getContext('2d'); x.setTransform(2,0,0,2,0,0); const nm=t=>{ const tm=(G.settings.teams||{})[t]||{}; return String(tm.word||tm.name||(t==='A'?'HOME':'AWAY')).toUpperCase().slice(0,12); };
  x.fillStyle='#0b1220'; x.fillRect(0,0,256,144); x.fillStyle=teamColor('A'); x.fillRect(10,10,110,40); x.fillStyle=teamColor('B'); x.fillRect(136,10,110,40);
  x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#fff';
  for(const [t,cx] of [['A',65],['B',191]]){ const n=nm(t); x.font=`900 ${n.length>6?16:22}px "Arial Black",Helvetica,Arial,sans-serif`; x.fillStyle=textOn(teamColor(t)); x.fillText(n,cx,31,104); }
  x.fillStyle='#fbbf24'; x.font='900 52px "Courier New",monospace'; x.fillText(String(a),65,90); x.fillText(String(b),191,90);
  if(flash){ x.fillStyle=teamColor(flash); x.fillRect(40,110,176,30); x.fillStyle=textOn(teamColor(flash)); x.font='900 26px "Arial Black",Helvetica,Arial,sans-serif'; x.fillText('GOAL!',128,126); }
  else { x.fillStyle='#f87171'; x.font='900 30px "Courier New",monospace'; x.fillText(clock,128,126); }
  S.tex.needsUpdate=true; V3.dirty=true; }
function v3AdTex(text,i){ const T=V3.T, cv=document.createElement('canvas'); cv.width=512; cv.height=64; const x=cv.getContext('2d'), bg=['#ffffff','#0b1f3a','#ffffff','#c8102e'][i%4];
  x.fillStyle=bg; x.fillRect(0,0,512,64); x.fillStyle=textOn(bg)==='#fff'?'#ffffff':'#0b1f3a'; x.font='900 34px "Arial Black",Helvetica,Arial,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(text,256,34);
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; return t; }
function v3Crowd(){ const T=V3.T, cv=document.createElement('canvas'); cv.width=cv.height=256; const x=cv.getContext('2d'); x.fillStyle='#1b2436'; x.fillRect(0,0,256,256);
  const cols=[teamColor('A'),teamColor('A'),teamColor('B'),'#f8fafc','#94a3b8','#0f172a','#facc15','#475569',teamColor('A')], skin=['#f1c7a3','#d9a47a','#a8754f','#7a4e30'];
  let seed=7; const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  for(let r=0;r<11;r++) for(let c=0;c<11;c++){ if(rnd()<.12) continue; const px=c*23.3+rnd()*4, py=r*23.3+rnd()*3; x.fillStyle=cols[Math.floor(rnd()*cols.length)]; x.beginPath(); x.roundRect?x.roundRect(px+2,py+9,17,13,5):x.rect(px+2,py+9,17,13); x.fill(); x.fillStyle=skin[Math.floor(rnd()*4)]; x.beginPath(); x.arc(px+10.5,py+6,4.6,0,7); x.fill(); }
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.wrapS=t.wrapT=1000; t.repeat.set(1/14,1/14); t.anisotropy=8; return new T.MeshLambertMaterial({map:t}); }
