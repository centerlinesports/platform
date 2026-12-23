// 🦓 Referees and linesmen for hockey's 🧊 3D view (the Game look, game3d.js).
//
//   Body    - shared/vendor/models/athlete-official.glb, ours, drawn in code by make-athlete-official.mjs: no
//             pads under the sweater, loose black trousers over the skates, bare hands, a finger whistle.
//             Until it loads (or if it can't) officials wear the players' striped body, as before.
//   Uniform - our own Classic design, no league or brand art: even stripes, crew collar, plain back. The referee wears armbands, the linesman none. Black helmet with a clear half shield
//             (gear3d.js), white laces.
//   Motion  - offPose: an upright stride with straight blades and swinging arms, standing tall while waiting
//             (a referee with hands on the hips), eyes on the puck, and the two ways to drop the puck at a
//             faceoff, USA Hockey and NHL (settings.foStance; faceoff3d.js has the timing).
import { G } from './g.js';
import { V3, v3Clamp, v3Shadow, v3Size } from './view3d.js';
import { v3RigLabel } from './rig3d.js';
import { foEase, foIn, foOut, foT, foWay } from './faceoff3d.js';
import { v3QV } from './quality3d.js';
import { V3_BLOCK, v3PalGeo, v3RoughMap } from './uniform3d.js';
import { GEAR3D } from './gear3d.js';
import { athBall, v3AthKit, v3PaintFace } from './athlete3d.js';

// w: how many stripes from the middle of the chest to the side seam; sl: pairs of stripes on a sleeve.
export const OFF3D={w:6,sl:4,white:'#f7f8fa',black:'#14161b',band:'#f26a1b'};

/* ---- loading ---- */
export function v3OffLoad(){ if(V3.offM||V3.offP||V3.offFailed||!V3.T) return; const T=V3.T, url=new URL((/\/src\/app\.html$/.test(location.pathname)?'../../':'../')+'shared/vendor/models/athlete-official.glb',location.href).href, fail=()=>{ V3.offFailed=true; };
  V3.offP=new Promise(res=>new T.GLTFLoader().load(url,gl=>{ let mesh=null; gl.scene.traverse(m=>{ if(m.isSkinnedMesh) mesh=m; }); if(mesh){ V3.offM={scene:gl.scene,geo:mesh.geometry,variants:new Map()}; V3.sig=''; } else fail(); res(); },undefined,()=>{ fail(); res(); })); }

/* ---- the sweater and trousers, painted (layout: make-athlete-official.mjs) ---- */
export function offPaint(x,k,D){ const F=192, B=576, H=191, B2=D.black;
  const box=(c,x0,y0,x1,y1)=>{ x.fillStyle=c; x.fillRect(x0,y0,x1-x0,y1-y0); };
  box(D.white,0,0,768,768); const w=H/D.w;
  // Stripes, white down the middle.
  for(const c of [F,B]) for(let i=0;i<D.w;i+=2) for(const s of [-1,1]) box(B2,c+(s>0?i+.5:-i-1.5)*w,0,c+(s>0?i+1.5:-i-.5)*w,516);
  const ws=768/(D.sl*2); for(let i=0;i<D.sl;i++) box(B2,(i*2+.5)*ws,528,(i*2+1.5)*ws,742);
  // Hem.
  box(B2,0,494,768,520);
  // Our own crest: a shield with a red center line between two blue lines, on the left chest.
  { const cx=F+84, cy=176; x.save(); x.translate(cx,cy); const shield=r=>{ x.beginPath(); x.moveTo(-25*r,-27*r); x.quadraticCurveTo(0,-34*r,25*r,-27*r); x.lineTo(25*r,4*r); x.quadraticCurveTo(22*r,24*r,0,34*r); x.quadraticCurveTo(-22*r,24*r,-25*r,4*r); x.closePath(); };
    shield(1.12); x.fillStyle=B2; x.fill(); shield(1); x.fillStyle='#ffffff'; x.fill(); shield(.9); x.save(); x.clip(); x.fillStyle='#ffffff'; x.fillRect(-30,-36,60,72); x.fillStyle='#c8202c'; x.fillRect(-3,-36,6,72); x.fillStyle='#1d4ed8'; x.fillRect(-15,-36,5,72); x.fillRect(10,-36,5,72); x.fillStyle=B2; x.fillRect(-30,-36,60,23); x.restore();
    x.font=`800 11px ${V3_BLOCK}`; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#fff'; x.fillText(k.ref?'REF':'LINE',0,-20,40); x.restore(); }
  // Trousers: black twill with a soft sheen down each pressed crease.
  box('#17191f',0,757,768,1024); for(const c of [0,384]) for(const [u,a] of [[4,.13],[192,.06],[380,.13]]){ const g=x.createLinearGradient(c+u-34,0,c+u+34,0); g.addColorStop(0,'rgba(190,200,220,0)'); g.addColorStop(.5,`rgba(190,200,220,${a})`); g.addColorStop(1,'rgba(190,200,220,0)'); x.fillStyle=g; x.fillRect(c+u-34,800,68,190); }
  // Cloth: shade under the arms, along the side seams, under the collar; a faint knit.
  for(const [c,wd,a] of [[0,70,.3],[384,70,.3],[768,70,.3]]){ const g=x.createLinearGradient(c-wd,0,c+wd,0); g.addColorStop(0,'rgba(20,28,45,0)'); g.addColorStop(.5,`rgba(20,28,45,${a})`); g.addColorStop(1,'rgba(20,28,45,0)'); x.save(); x.beginPath(); x.rect(0,170,768,350); x.clip(); x.fillStyle=g; x.fillRect(c-wd,170,wd*2,350); x.restore(); }
  { const g=x.createLinearGradient(0,0,0,60); g.addColorStop(0,'rgba(20,28,45,.35)'); g.addColorStop(1,'rgba(20,28,45,0)'); x.fillStyle=g; x.fillRect(0,0,768,60); }
  x.globalAlpha=.06; x.fillStyle='#000'; for(let yy=0;yy<742;yy+=5) for(let xx=(yy/5%2)*2.5;xx<768;xx+=5) x.fillRect(xx,yy,1.6,1.6); x.globalAlpha=1;
  v3PaintFace(x,k,{women:k.women,tight:true,beard:!k.women&&k.h%3===0?.32:0}); }
export function offMat(k){ const T=V3.T, S=v3QV().tex*(v3QV().weave?2:1), key=[S,k.ref,k.skin,k.hair,k.women,k.h%15].join('|'); V3.offMats=V3.offMats||new Map(); if(V3.offMats.has(key)) return V3.offMats.get(key);
  const cv=document.createElement('canvas'); cv.width=cv.height=S; const x=cv.getContext('2d'); x.scale(S/1024,S/1024); x.fillStyle='#fff'; x.fillRect(0,0,1024,1024); offPaint(x,k,OFF3D);
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.flipY=false; t.anisotropy=8;
  const m=new T.MeshStandardMaterial({map:t,vertexColors:true,roughness:1,roughnessMap:v3RoughMap('official',.5,[[0,0,.755,.73,.9],[0,.73,.755,1,.72],[.76,0,1,.36,.62]])}); V3.offMats.set(key,m); return m; }

/* ---- the figure ---- */
export const OP={cloth:0,skin:1,face:2,shoe:3,dark:10,hairShort:13,hairBig:14,hairTail:15,sleeve:17,tie:26,pants:27,steel:70,holder:71,lace:72,crew:73,armband:76,whistle:77,tape:78,guard:79,cuff:80,toe:81};
const OFF_UP=.26, SHY=.97, sm3=(a,b,v)=>{ const t=v3Clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); };
const ARMISH=new Set([OP.sleeve,OP.cuff,OP.armband,OP.skin,OP.whistle,OP.tape]);
// The women's build, from the same model: narrower shoulders, a waist, slimmer sleeves.
const offShape=wm=>wm?(px,y,z,p)=>{ const az=Math.abs(z), s=Math.sign(z);
  if(ARMISH.has(p)&&az>.35&&y<5.3) return [px*.93,y,s*((az-.63)*.93+.575)];
  if(p===OP.cloth){ const wa=Math.exp(-Math.pow((y-3.62)/.42,2)); return [px*(1-.07*wa),y,z*(1-.085*sm3(4.2,4.8,y))*(1-.09*wa)]; }
  return p===OP.pants?[px*.97,y,z]:[px,y,z]; }:null;
export function v3FigureOfficial(o){ const T=V3.T, D=OFF3D, k=v3AthKit(o), g=new T.Group(), body=new T.Group(), sc=T.cloneSkinned(V3.offM.scene), j={}; let mesh=null;
  k.women=V3.offWho&&V3.offWho[o.id]!==undefined?V3.offWho[o.id]:(k.h>>>3)%5<2;
  sc.traverse(m=>{ if(m.isSkinnedMesh) mesh=m; if(m.isBone) j[m.name]=m; });
  const pal={[OP.skin]:k.skin,[OP.shoe]:'#14161b',[OP.toe]:'#23262e',[OP.dark]:'#1b1e25',[OP.steel]:'#c9d2dd',[OP.holder]:'#eef1f5',[OP.lace]:'#ffffff',[OP.crew]:D.black,[OP.armband]:D.band,[OP.whistle]:'#c3cad4',[OP.tape]:'#ffffff',[OP.guard]:'#101216',[OP.cuff]:D.black,[OP.hairShort]:k.hair,[OP.hairBig]:k.hair,[OP.hairTail]:k.hair,[OP.tie]:'#111318'};
  const fold=new Set([OP.guard]); if(!k.ref) fold.add(OP.armband); if(k.women) fold.add(OP.hairShort); else for(const p of [OP.hairBig,OP.hairTail,OP.tie]) fold.add(p);
  mesh.geometry=v3PalGeo(V3.offM,JSON.stringify([pal,[...fold],k.women]),pal,{fold,at:[0,4.6,0],shape:offShape(k.women)}); mesh.material=offMat(k); mesh.castShadow=true; mesh.receiveShadow=v3QV().shadow>2048; mesh.frustumCulled=false;
  body.add(sc); g.add(body); g.add(v3Shadow(1.4));
  const hel=GEAR3D.make(T,{kind:'helm',id:'vented',face:'visor',eyes:false,num:'',W:v3QV().gear,lite:v3QV().lite,colors:{shell:'#101217',main:'#101217',second:'#ffffff',third:'#101217',skin:k.skin}}); hel.scale.set(1.0,1.05,.95); hel.position.set(-.01,.035,0); j.head.add(hel);
  const shz=k.women?.575:.63, arms=['L','R'].map((s,i)=>{ const sh=j['sh'+s], sd=i?1:-1; sh.position.z=sd*shz; return {sh,el:j['el'+s],hand:j['hand'+s],s:sd}; });
  const legs=['L','R'].map((s,i)=>{ const h=j['hip'+s]; h.rotation.order='XZY'; h.userData={knee:j['knee'+s],ankle:j['ankle'+s],side:i?1:-1}; return h; });
  const lab=v3RigLabel(g,o,k), S=k.women?.85:.895; g.scale.setScalar(v3Size()*S);
  const e={g,body,root:j.root,legs,arms,up:j.spine,chest:j.chest,neck:j.neck,head:j.head,tail:j.tail,lab,kit:k,off:true,official:true,mv:0,roll:0,o,pose:offPose,P:{}};
  offPose(e,{ph:0,mv:0}); return e; }

/* ---- motion ---- */
// Hand i on a point of the chest's space (x ahead, y up, z right): shoulder and elbow turned, the elbow toward pole.
let _of=null;
function offReach(e,i,x,y,z,pole=[-.5,-.55,.6],bend=0){ const T=V3.T, a=e.arms[i], L1=1.05, L2=1.1; _of=_of||{dn:new T.Vector3(0,-1,0),q1:new T.Quaternion(),q2:new T.Quaternion(),qi:new T.Quaternion()};
  const t=new T.Vector3(x,y,z).sub(a.sh.position), D=v3Clamp(t.length(),.5,L1+L2-.02); t.normalize(); const po=new T.Vector3(pole[0],pole[1],pole[2]*a.s); po.addScaledVector(t,-po.dot(t)).normalize();
  const ca=v3Clamp((L1*L1+D*D-L2*L2)/(2*L1*D),-1,1), sa=Math.sqrt(1-ca*ca), elb=t.clone().multiplyScalar(ca*L1).addScaledVector(po,sa*L1), fore=t.multiplyScalar(D).sub(elb).normalize();
  _of.q1.setFromUnitVectors(_of.dn,elb.normalize()); _of.q2.setFromUnitVectors(_of.dn,fore); a.sh.quaternion.copy(_of.q1); a.el.quaternion.copy(_of.qi.copy(_of.q1).invert().multiply(_of.q2)); a.hand.rotation.set(0,0,bend); }
// A leg by where its skate is: fx ahead of the hip, fz out to the side, lift off the ice, toe turned out.
function offLeg(L,low,fx,fz,lift,toe){ const u=L.userData, dy=Math.max(1,2.9-low-lift), b=Math.atan2(fz,dy), l=Math.hypot(dy,fz), D=Math.min(2.895,Math.hypot(l,fx)), al=Math.atan2(fx,l), ga=Math.acos(v3Clamp(D/2.9,-1,1));
  L.rotation.set(-u.side*b,-u.side*toe,al+ga); u.knee.rotation.z=-2*ga; u.ankle.rotation.set(u.side*b*.7,0,ga-al); }
const OFF_LIP=[.62,-.3,-.12]; // where the left hand is, from the head, with the whistle at the lips
const OFF_SET={w:0,l:{kind:'drop'}}; // set for a faceoff, before anything moves (V3.offShow[id]='drop')
const mixA=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function offPose(e,{ph=0,mv=0,back=false,turn=0}){ const P=e.P, show=V3.offShow&&V3.offShow[e.o.id], fo=e.fo||(show==='drop'?OFF_SET:null), T=V3.T; let moving=false;
  const N=fo?foWay():null, ou=N&&fo!==OFF_SET?foOut(fo):0; if(ou>0){ mv=ou<1?Math.min(1,ou*6)*Math.min(1,(1-ou)*3):0; ph=ou*N.n*2*Math.PI; back=true; turn=0; } else if(N) mv*=fo===OFF_SET?1:1-foIn(fo); // skating backward out of the circle
  const roll=e.roll=(e.roll||0)+(v3Clamp(turn,-.4,.4)*mv-(e.roll||0))*.2, still=1-mv;
  // Officials stand upright, waiting and skating (Kurt, and the USA Hockey manuals). Only the one dropping the puck bends.
  const st=show||(e.kit.ref?'hips':'by'), rd=st==='ready'?still:0, u=((ph/(2*Math.PI))%1+1)%1;
  let low=.1+.14*mv+rd*.5, lean=-.05-.11*mv*(back?.2:1)-rd*.8;
  // A faceoff, by the numbers in faceoff3d.js. USA Hockey: knees slightly bent, chest up, the puck in the right hand at the
  // front of the hip, then out and down. NHL: low and wide, bent at the hips, the arm straight out. Then he skates backward out of the circle.
  // Either way the whistle, in the left hand, comes first (foBlow): play is about to start.
  const nhl=G.settings.foStance==='nhl', rel=fo?foT(fo.l).rel:0, down=fo?(1-foEase((fo.w-rel-.06)/.3))*(fo===OFF_SET?1:foIn(fo)):0, mo=fo&&!nhl?foEase((fo.w-rel+.16)/.15):0, blow=fo&&fo!==OFF_SET?foBlow(fo):0;
  if(fo){ low=.1+.14*mv+(N.low-.1+(N.dip||0)*mo)*down; lean=-.05-(N.hinge+(N.usa?.1*mo:0))*down; }
  const push=k=>{ const x=(u-k*.5+1)%1; return x<.42?Math.sin(Math.PI*x/.42):0; }, rec=k=>{ const x=(u-k*.5+1)%1; return x>=.44&&x<.92?Math.sin(Math.PI*(x-.44)/.48):0; };
  const pu=[push(0)*mv,push(1)*mv], rc=[rec(0)*mv,rec(1)*mv], xo=Math.abs(roll)>.1?Math.min(1,(Math.abs(roll)-.1)*4):0, outL=roll<0;
  e.legs.forEach((L,i)=>{ const p=pu[i], r=rc[i], out=i===0?outL:!outL; let fx,fz,lift,toe;
    if(back){ fx=.12+p*.5; fz=.12+p*.62; lift=0; toe=-.2*p; } else { fx=.1*mv-p*.95+r*.15; fz=.07+p*.72; lift=r*.2; toe=.1+.42*p; if(xo){ if(out) fz-=xo*r*.6; else fz-=xo*p*.75; } }
    const s0=N?[.08+(.3+.35*N.hinge)*down,.12+(N.wide-.12)*down,0,.2+.15*down]:fo?[.08+.14*down,.12+.12*down,0,.2]:rd?[.08+(i?.1:-.05),.2,0,.2]:[i?.12:-.06,.1,0,.24]; [fx,fz,lift,toe]=mixA([fx,fz,lift,toe],s0,N?Math.max(still,down*.8):still); offLeg(L,low,fx,fz,lift,toe); });
  const shift=(pu[1]-pu[0])*.2; e.body.position.set(N?-(.2+.45*N.hinge)*down:0,OFF_UP-low,shift); e.body.rotation.x=-roll*.4;
  e.up.rotation.set(-roll*.3+(pu[1]-pu[0])*.05,(pu[0]-pu[1])*.1,lean*.6); e.chest.rotation.set(0,(pu[1]-pu[0])*.16,lean*.4);
  // Eyes level, on the puck.
  { const tk=nhl?1-.4*down:1; e.neck.rotation.set(0,0,v3Clamp(-lean*.5,-.6,.7)*tk); e.head.rotation.set(0,0,v3Clamp(-lean*.42,-.4,.5)*tk); }  let yaw=0; const b=fo?null:athBall(e);
  if(b){ const dx=b.x-e.g.position.x, dz=b.z-e.g.position.z; if(Math.hypot(dx,dz)>2.5*e.g.scale.x){ const a=Math.atan2(-dz,dx)-e.g.rotation.y; yaw=v3Clamp(((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI,-1.35,1.35); } }
  if(V3.offYaw&&V3.offYaw[e.o.id]!==undefined) yaw=V3.offYaw[e.o.id]; P.look=P.look===undefined?yaw:P.look+(yaw-P.look)*.14; if(G.A&&Math.abs(P.look-yaw)>.02) moving=true; e.neck.rotation.y=P.look*.4; e.head.rotation.y=P.look*.55;
  if(e.tail) e.tail.rotation.set(0,0,-.3*mv);
  // Arms. Skating: they swing across from the shoulder, elbows bent.
  const sw=Math.sin(ph)*mv;
  e.arms.forEach((a,i)=>{ const s=a.s, z=a.sh.position.z, w=s<0?sw:-sw, skate=[.62+w*.8,-.42+Math.abs(w)*.18,z*1.08-s*Math.max(0,w)*.35], by=e.real?[.16,-1.05,z+s*.17]:[.34,-1.03,z+s*.13]; let rest=by, pole=[-.6,-.4,.5], bd=0;
    if(st==='hips'){ rest=e.real?[.04,-.74,z*.93]:[.2,-.72,z*.9]; pole=[-.55,-.1,1]; bd=.5; }
    if(st==='up'&&i===1||st==='both up'){ rest=[.1,3.3,z*1.12]; pole=[-.3,-.2,1]; } else if(st==='wash'){ rest=[.35,1.0,s*2.72]; pole=[-.3,-1,0]; } else if(st==='point'&&i===1){ rest=[2.1,1.02,z*1.0]; pole=[-.1,-1,.3]; } else if(st==='whistle'&&i===0){ rest=[.52,1.28,-.08]; pole=[.1,-1,.6]; }
    const knee=(x,y,z)=>{ e.g.updateMatrixWorld(true); const q=e.chest.worldToLocal(e.legs[i].localToWorld(new T.Vector3(x,y,z))); return [q.x,q.y,q.z]; };
    if(rd>.5&&!fo){ rest=knee(.3,-1.02,s*.04); pole=[-.35,-.1,1]; bd=.35; }
    if(fo){ const hang=e.real?[.16,-1.05,z+s*.17]:[.34,-1.03,z+s*.13], hp=[-.6,-.4,.5];
      if(i===0&&blow>0){ e.g.updateMatrixWorld(true); const q=e.chest.worldToLocal(e.head.localToWorld(new T.Vector3(...OFF_LIP))); offReach(e,i,...mixA(nhl?mixA(hang,[-.25,-.75,z*.75],down):hang,[q.x,q.y,q.z],blow),mixA(hp,[.1,-1,.7],blow),0); return; }
      if(!nhl){ if(i===1) offReach(e,i,...mixA(mixA(hang,skate,mv),mixA([N.hip[0],N.hip[1],z*N.hip[2]],[N.to[0],N.to[1],z*N.to[2]],mo),down),mixA(hp,mixA(N.pole,[-.3,-.9,.4],mo),down),.1*down); else offReach(e,i,...mixA(hang,skate,mv),hp,0); return; }
      if(i===1){ const let_=fo.w>rel?foEase((fo.w-rel)/.06):0; const al=N.arm-lean, sp=a.sh.position; offReach(e,i,...mixA(mixA(hang,skate,mv),[sp.x+Math.cos(al)*2.13,sp.y+Math.sin(al)*2.13,z*.55],down),mixA(hp,[-.2,-.9,.5],down),(-.04+.3*let_)*down); }
      else offReach(e,i,...mixA(hang,[-.25,-.75,z*.75],down),mixA(hp,[-.9,-.1,.7],down),0); // the other hand behind the back
      return; }
    offReach(e,i,...mixA(rest,skate,mv),mixA(pole,[-.8,-.5,.45],mv),bd*still); });
  if(fo&&G.A&&G.A.playing) moving=true; return moving; }
// Which way an official faces: always toward the play, never with his back to the players. Skating toward it (or across
// it) he goes forward, turned a little to it; skating away from it he goes backward. The play is the puck while a player is near it,
// and otherwise the middle of the players: after a whistle, or when this official has the puck. A line marked fwd (picking up the
// puck in the corner) goes forward. No players on the rink (skating drills): as the lines say.
const offTurn=(a,b)=>((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
V3.offWay=(e,p,q,F,fwd)=>{ if(fwd) return null; const D=G.drill.objects, at=o=>F&&F.pos[o.id]||o; let ps=D.filter(o=>o.type==='player'&&o.role!=='G'); if(!ps.length) ps=D.filter(o=>o.type==='player'); if(!ps.length) return null; ps=ps.map(at);
  const pk=D.filter(o=>o.type==='puck').map(at).concat(F?F.ghosts.filter(g=>g.puck):[]), near=(c,l)=>Math.min(...l.map(o=>Math.hypot(o.x-c.x,o.y-c.y))); let to=null, bd=1e9;
  for(const c of pk){ const d=Math.hypot(c.x-p.x,c.y-p.y); if(d>10&&d<bd&&near(c,ps)<30){ bd=d; to=c; } }
  if(!to) to={x:ps.reduce((a,o)=>a+o.x,0)/ps.length,y:ps.reduce((a,o)=>a+o.y,0)/ps.length};
  if(Math.hypot(to.x-p.x,to.y-p.y)<5) return e.way||null; const b=Math.atan2(to.y-p.y,to.x-p.x), dx=q?p.x-q.x:0, dy=q?p.y-q.y:0;
  if(!F||Math.hypot(dx,dy)<=.02) return e.way={a:b,back:!!(e.way&&e.way.back)};
  const go=Math.atan2(dy,dx), away=Math.abs(offTurn(go,b)), back=e.way&&e.way.back?away>1.35:away>1.75, body=back?go+Math.PI:go; // no flipping back and forth when he crosses the play
  return e.way={a:body+v3Clamp(offTurn(body,b),-.6,.6),back}; };
// Where the puck sits in the dropping hand (faceoff3d.js).
V3.offPuckAt=e=>{ e.g.updateMatrixWorld(true); return e.arms[1].hand.localToWorld(new V3.T.Vector3(.03,-.5,-.12)); };

V3.official=o=>{ if(V3.offM) return v3FigureOfficial(o); v3OffLoad(); return null; };
