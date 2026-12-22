// 🦓 Referees and linesmen for hockey's 🧊 3D view (the Game look, game3d.js).
//
//   Body    - shared/vendor/models/athlete-official.glb, ours, drawn in code by make-athlete-official.mjs: no
//             pads under the sweater, loose black trousers over the skates, bare hands, a finger whistle.
//             Until it loads (or if it can't) officials wear the players' striped body, as before.
//   Uniform - OFF3D below: four designs, all our own, no league or brand art. settings.off3d picks one.
//             The referee wears armbands, the linesman none. Black helmet with a clear half shield
//             (gear3d.js), white laces.
//   Motion  - offPose: a stride with straight blades and swinging arms, hands on the thighs for a linesman
//             waiting at the line, hands on the hips or by the side for a referee, eyes on the puck, and
//             the bend and drop of a faceoff (faceoff3d.js has the timing).
import { G } from './g.js';
import { V3, v3Clamp, v3Shadow, v3Size } from './view3d.js';
import { v3RigLabel } from './rig3d.js';
import { foEase, foLean, foT } from './faceoff3d.js';
import { v3QV } from './quality3d.js';
import { V3_BLOCK, v3Mix, v3PalGeo, v3RoughMap, v3Twill } from './uniform3d.js';
import { GEAR3D } from './gear3d.js';
import { athBall, v3AthKit, v3PaintFace } from './athlete3d.js';

// w: how many stripes from the middle of the chest to the side seam; sl: pairs of stripes on a sleeve.
export const OFF3D={
  classic:{name:'Classic',w:6,sl:4,white:'#f7f8fa',black:'#14161b',band:'#f26a1b',collar:'crew'},
  pro:{name:'Pro cut',w:7,sl:4,white:'#fbfcfd',black:'#0d0f14',band:'#f26a1b',collar:'crew',taper:.24,yoke:true,num:'panel',fit:.94},
  zip:{name:'Quarter-zip',w:5,sl:4,white:'#f7f8fa',black:'#14161b',band:'#d3202e',collar:'zip',name2:true},
  retro:{name:'Heritage',w:4,sl:3,white:'#f1ead9',black:'#1b1a1a',band:'#c8202c',collar:'crew',num:'patch'} };
export const OFF3D_IDS=Object.keys(OFF3D);
export const offLook=()=>OFF3D[G.settings.off3d]?G.settings.off3d:'classic';

/* ---- loading ---- */
export function v3OffLoad(){ if(V3.offM||V3.offP||V3.offFailed||!V3.T) return; const T=V3.T, url=new URL((/\/src\/app\.html$/.test(location.pathname)?'../../':'../')+'shared/vendor/models/athlete-official.glb',location.href).href, fail=()=>{ V3.offFailed=true; };
  V3.offP=new Promise(res=>new T.GLTFLoader().load(url,gl=>{ let mesh=null; gl.scene.traverse(m=>{ if(m.isSkinnedMesh) mesh=m; }); if(mesh){ V3.offM={scene:gl.scene,geo:mesh.geometry,variants:new Map()}; V3.sig=''; } else fail(); res(); },undefined,()=>{ fail(); res(); })); }

/* ---- the sweater and trousers, painted (layout: make-athlete-official.mjs) ---- */
const offSans='"Arial Narrow","Helvetica Neue",Helvetica,Arial,sans-serif';
function offPaint(x,k,D){ const F=192, B=576, H=191, B2=D.black;
  const box=(c,x0,y0,x1,y1)=>{ x.fillStyle=c; x.fillRect(x0,y0,x1-x0,y1-y0); };
  box(D.white,0,0,768,768); const w=H/D.w;
  // Stripes, white down the middle. taper: they draw in toward the waist, like a fitted sweater's panels.
  for(const c of [F,B]){ x.save(); x.beginPath(); x.rect(c-192,0,384,516); x.clip(); x.fillStyle=B2;
    const tp=y=>1-(D.taper||0)*v3Clamp((y-150)/330,0,1), side=(a,b)=>{ x.beginPath(); for(let y=0;y<=516;y+=12) x.lineTo(c+a*tp(y),y); for(let y=516;y>=0;y-=12) x.lineTo(c+b*tp(y),y); x.fill(); };
    for(let i=0;i<D.w;i++) if(i%2===0) for(const s of [-1,1]) side(s*(i+.5)*w,s*(i+1.5)*w);
    if(D.taper) for(const s of [-1,1]) side(s*(D.w-1.1)*w,s*H*1.5); // a solid side panel
    if(D.yoke){ x.beginPath(); x.moveTo(c-192,0); x.lineTo(c+192,0); x.lineTo(c+192,140); x.quadraticCurveTo(c+130,104,c,76); x.quadraticCurveTo(c-130,104,c-192,140); x.fill(); }
    x.restore(); }
  const ws=768/(D.sl*2); for(let i=0;i<D.sl;i++) box(B2,(i*2+.5)*ws,528,(i*2+1.5)*ws,742);
  if(D.yoke){ box(B2,0,528,768,580); }
  // Hem.
  box(B2,0,494,768,520);
  // Our own crest: a shield with a red center line between two blue lines, on the left chest.
  { const cx=F+84, cy=D.yoke?196:176; x.save(); x.translate(cx,cy); const shield=r=>{ x.beginPath(); x.moveTo(-25*r,-27*r); x.quadraticCurveTo(0,-34*r,25*r,-27*r); x.lineTo(25*r,4*r); x.quadraticCurveTo(22*r,24*r,0,34*r); x.quadraticCurveTo(-22*r,24*r,-25*r,4*r); x.closePath(); };
    shield(1.12); x.fillStyle=B2; x.fill(); shield(1); x.fillStyle='#ffffff'; x.fill(); shield(.9); x.save(); x.clip(); x.fillStyle='#ffffff'; x.fillRect(-30,-36,60,72); x.fillStyle='#c8202c'; x.fillRect(-3,-36,6,72); x.fillStyle='#1d4ed8'; x.fillRect(-15,-36,5,72); x.fillRect(10,-36,5,72); x.fillStyle=B2; x.fillRect(-30,-36,60,23); x.restore();
    x.font=`800 11px ${V3_BLOCK}`; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#fff'; x.fillText(k.ref?'REF':'LINE',0,-20,40); x.restore(); }
  // The back.
  if(D.num==='patch'){ const wd=k.num.length>1?172:108; box(D.white,B-wd/2,150,B+wd/2,322); v3Twill(x,k.num,B,238,{size:172,fill:B2,sx:.82,max:200}); }
  if(D.num==='panel'){ const wd=k.num.length>1?164:104; x.fillStyle=B2; x.beginPath(); x.roundRect(B-wd/2,122,wd,172,14); x.fill(); v3Twill(x,k.num,B,214,{size:140,fill:'#ffffff',sx:.84,max:180}); }
  if(D.name2){ box(B2,B-134,142,B+134,190); v3Twill(x,k.last||(k.ref?'REFEREE':'LINES'),B,166,{size:35,fill:'#ffffff',font:offSans,weight:800,sx:1.02,max:245}); }
  // Trousers: black twill with a soft sheen down each pressed crease.
  box('#17191f',0,757,768,1024); for(const c of [0,384]) for(const [u,a] of [[4,.13],[192,.06],[380,.13]]){ const g=x.createLinearGradient(c+u-34,0,c+u+34,0); g.addColorStop(0,'rgba(190,200,220,0)'); g.addColorStop(.5,`rgba(190,200,220,${a})`); g.addColorStop(1,'rgba(190,200,220,0)'); x.fillStyle=g; x.fillRect(c+u-34,800,68,190); }
  // Cloth: shade under the arms, along the side seams, under the collar; a faint knit.
  for(const [c,wd,a] of [[0,70,.3],[384,70,.3],[768,70,.3]]){ const g=x.createLinearGradient(c-wd,0,c+wd,0); g.addColorStop(0,'rgba(20,28,45,0)'); g.addColorStop(.5,`rgba(20,28,45,${a})`); g.addColorStop(1,'rgba(20,28,45,0)'); x.save(); x.beginPath(); x.rect(0,170,768,350); x.clip(); x.fillStyle=g; x.fillRect(c-wd,170,wd*2,350); x.restore(); }
  { const g=x.createLinearGradient(0,0,0,60); g.addColorStop(0,'rgba(20,28,45,.35)'); g.addColorStop(1,'rgba(20,28,45,0)'); x.fillStyle=g; x.fillRect(0,0,768,60); }
  x.globalAlpha=.06; x.fillStyle='#000'; for(let yy=0;yy<742;yy+=5) for(let xx=(yy/5%2)*2.5;xx<768;xx+=5) x.fillRect(xx,yy,1.6,1.6); x.globalAlpha=1;
  v3PaintFace(x,k,{women:k.women,tight:true,beard:!k.women&&k.h%3===0?.32:0}); }
function offMat(k,id){ const T=V3.T, S=v3QV().tex*(v3QV().weave?2:1), key=[id,S,k.ref,k.num,k.last,k.skin,k.hair,k.women,k.h%15].join('|'); V3.offMats=V3.offMats||new Map(); if(V3.offMats.has(key)) return V3.offMats.get(key);
  const cv=document.createElement('canvas'); cv.width=cv.height=S; const x=cv.getContext('2d'); x.scale(S/1024,S/1024); x.fillStyle='#fff'; x.fillRect(0,0,1024,1024); offPaint(x,k,OFF3D[id]);
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.flipY=false; t.anisotropy=8;
  const m=new T.MeshStandardMaterial({map:t,vertexColors:true,roughness:1,roughnessMap:v3RoughMap('official',.5,[[0,0,.755,.73,.9],[0,.73,.755,1,.72],[.76,0,1,.36,.62]])}); V3.offMats.set(key,m); return m; }

/* ---- the figure ---- */
const OP={cloth:0,skin:1,face:2,shoe:3,dark:10,hairShort:13,hairBig:14,hairTail:15,sleeve:17,tie:26,pants:27,steel:70,holder:71,lace:72,crew:73,zipCollar:74,zip:75,armband:76,whistle:77,tape:78,guard:79,cuff:80,toe:81};
const OFF_UP=.26, SHY=.97, sm3=(a,b,v)=>{ const t=v3Clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); };
const ARMISH=new Set([OP.sleeve,OP.cuff,OP.armband,OP.skin,OP.whistle,OP.tape]);
// The women's build and a closer fit, from the same model: narrower shoulders, a waist, slimmer sleeves.
const offShape=(wm,fit)=>(px,y,z,p)=>{ const az=Math.abs(z), s=Math.sign(z), arm=ARMISH.has(p)&&az>.35&&y<5.3, f=wm?.93*fit:fit;
  if(arm){ const c=.63; return [px*f,y,s*((az-c)*f+c-(wm?.055:0))]; }
  if(p===OP.cloth){ const up=sm3(4.2,4.8,y), wa=Math.exp(-Math.pow((y-3.62)/.42,2)); const kz=(wm?1-.085*up:1)*(1-(wm?.09:.04*(1-fit)*10)*wa)*(1-(1-fit)*(1-up)), kx=(1-(wm?.07:0)*wa)*(1-(1-fit)*.8*(1-up)); return [px*kx,y,z*kz]; }
  if(wm&&p===OP.pants) return [px*.97,y,z]; return [px,y,z]; };
export function v3FigureOfficial(o){ const T=V3.T, id=offLook(), D=OFF3D[id], k=v3AthKit(o), g=new T.Group(), body=new T.Group(), sc=T.cloneSkinned(V3.offM.scene), j={}; let mesh=null;
  k.women=V3.offWho&&V3.offWho[o.id]!==undefined?V3.offWho[o.id]:(k.h>>>3)%5<2; if(V3.offNum&&V3.offNum[o.id]) k.num=V3.offNum[o.id];
  sc.traverse(m=>{ if(m.isSkinnedMesh) mesh=m; if(m.isBone) j[m.name]=m; });
  const pal={[OP.skin]:k.skin,[OP.shoe]:'#14161b',[OP.toe]:'#23262e',[OP.dark]:'#1b1e25',[OP.steel]:'#c9d2dd',[OP.holder]:'#eef1f5',[OP.lace]:'#ffffff',[OP.crew]:D.black,[OP.zipCollar]:D.black,[OP.zip]:'#aab2bd',[OP.armband]:D.band,[OP.whistle]:'#c3cad4',[OP.tape]:'#ffffff',[OP.guard]:'#101216',[OP.cuff]:D.black,[OP.hairShort]:k.hair,[OP.hairBig]:k.hair,[OP.hairTail]:k.hair,[OP.tie]:'#111318'};
  const fold=new Set([OP.guard,D.collar==='zip'?OP.crew:OP.zipCollar]); if(D.collar!=='zip') fold.add(OP.zip); if(!k.ref) fold.add(OP.armband); if(k.women) fold.add(OP.hairShort); else for(const p of [OP.hairBig,OP.hairTail,OP.tie]) fold.add(p);
  mesh.geometry=v3PalGeo(V3.offM,JSON.stringify([pal,[...fold],k.women,D.fit||1]),pal,{fold,at:[0,4.6,0],shape:offShape(k.women,D.fit||1)}); mesh.material=offMat(k,id); mesh.castShadow=true; mesh.receiveShadow=v3QV().shadow>2048; mesh.frustumCulled=false;
  body.add(sc); g.add(body); g.add(v3Shadow(1.4));
  const hel=GEAR3D.make(T,{kind:'helm',id:'vented',face:'visor',eyes:false,num:'',W:v3QV().gear,colors:{shell:'#101217',main:'#101217',second:'#ffffff',third:'#101217',skin:k.skin}}); hel.scale.set(1.0,1.05,.95); hel.position.set(-.01,.035,0); j.head.add(hel);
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
const mixA=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function offPose(e,{ph=0,mv=0,back=false,turn=0}){ const P=e.P, ref=e.kit.ref, fo=e.fo, T=V3.T; let moving=false;
  const roll=e.roll=(e.roll||0)+(v3Clamp(turn,-.4,.4)*mv-(e.roll||0))*.2, still=1-mv, show=V3.offShow&&V3.offShow[e.o.id];
  // Waiting: a linesman bends with his hands on his thighs, a referee stands tall with hands on hips.
  const st=show||(ref?'hips':'ready'), rd=st==='ready'?still:0, u=((ph/(2*Math.PI))%1+1)%1;
  let low=.1+.26*mv+rd*.5, lean=-.1-.3*mv*(back?.35:1)-rd*.8; const bend=fo?foLean(fo):0; if(fo){ low=.14+.26*bend; lean=-.08-.72*bend; }
  const push=k=>{ const x=(u-k*.5+1)%1; return x<.42?Math.sin(Math.PI*x/.42):0; }, rec=k=>{ const x=(u-k*.5+1)%1; return x>=.44&&x<.92?Math.sin(Math.PI*(x-.44)/.48):0; };
  const pu=[push(0)*mv,push(1)*mv], rc=[rec(0)*mv,rec(1)*mv], xo=Math.abs(roll)>.1?Math.min(1,(Math.abs(roll)-.1)*4):0, outL=roll<0;
  e.legs.forEach((L,i)=>{ const p=pu[i], r=rc[i], out=i===0?outL:!outL; let fx,fz,lift,toe;
    if(back){ fx=.12+p*.5; fz=.12+p*.62; lift=0; toe=-.2*p; } else { fx=.1*mv-p*.95+r*.15; fz=.07+p*.72; lift=r*.2; toe=.1+.42*p; if(xo){ if(out) fz-=xo*r*.6; else fz-=xo*p*.75; } }
    const s0=fo?[.12+.1*bend,.2,0,.18]:rd?[.08+(i?.1:-.05),.2,0,.2]:[i?.12:-.06,.1,0,.24]; [fx,fz,lift,toe]=mixA([fx,fz,lift,toe],s0,still); offLeg(L,low,fx,fz,lift,toe); });
  const shift=(pu[1]-pu[0])*.2; e.body.position.set(0,OFF_UP-low,shift); e.body.rotation.x=-roll*.4;
  e.up.rotation.set(-roll*.3+(pu[1]-pu[0])*.05,(pu[0]-pu[1])*.1,lean*.6); e.chest.rotation.set(0,(pu[1]-pu[0])*.16,lean*.4);
  // Eyes level, on the puck.
  e.neck.rotation.set(0,0,v3Clamp(-lean*.5,-.6,.7)); e.head.rotation.set(0,0,v3Clamp(-lean*.42,-.4,.5)); let yaw=0; const b=fo?null:athBall(e);
  if(b){ const dx=b.x-e.g.position.x, dz=b.z-e.g.position.z; if(Math.hypot(dx,dz)>2.5*e.g.scale.x){ const a=Math.atan2(-dz,dx)-e.g.rotation.y; yaw=v3Clamp(((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI,-1.35,1.35); } }
  if(V3.offYaw&&V3.offYaw[e.o.id]!==undefined) yaw=V3.offYaw[e.o.id]; P.look=P.look===undefined?yaw:P.look+(yaw-P.look)*.14; if(G.A&&Math.abs(P.look-yaw)>.02) moving=true; e.neck.rotation.y=P.look*.4; e.head.rotation.y=P.look*.55;
  if(e.tail) e.tail.rotation.set(0,0,-.3*mv);
  // Arms. Skating: they swing across from the shoulder, elbows bent.
  const sw=Math.sin(ph)*mv;
  e.arms.forEach((a,i)=>{ const s=a.s, z=a.sh.position.z, w=s<0?sw:-sw, skate=[.62+w*.8,-.42+Math.abs(w)*.18,z*1.08-s*Math.max(0,w)*.35], by=[.34,-1.03,z+s*.13]; let rest=by, pole=[-.6,-.4,.5], bd=0;
    if(st==='hips'){ rest=[.2,-.72,z*.9]; pole=[-.55,-.1,1]; bd=.5; }
    if(st==='up'&&i===1||st==='both up'){ rest=[.1,3.3,z*1.12]; pole=[-.3,-.2,1]; } else if(st==='wash'){ rest=[.35,1.0,s*2.72]; pole=[-.3,-1,0]; } else if(st==='point'&&i===1){ rest=[2.1,1.02,z*1.0]; pole=[-.1,-1,.3]; } else if(st==='whistle'&&i===0){ rest=[.52,1.28,-.08]; pole=[.1,-1,.6]; }
    if(rd>.5&&!fo){ e.g.updateMatrixWorld(true); const q=e.chest.worldToLocal(e.legs[i].localToWorld(new T.Vector3(.3,-1.02,s*.04))); rest=[q.x,q.y,q.z]; pole=[-.35,-.1,1]; bd=.35; }
    if(fo){ if(i===1){ const {rel}=foT(fo.l), af=fo.w>rel?foEase((fo.w-rel)/.08):0; const h=mixA([1.35+.35*bend,.35+.05*bend,.22],[1.0,.55,.4],af); offReach(e,i,...h,[-.2,-.9,.5],-.35*(1-af)); return; } rest=[-.3,-.75,z*.75]; pole=[-.9,-.1,.7]; } // the other hand behind the back
    const t=mixA(rest,skate,fo?0:mv); offReach(e,i,...t,mixA(pole,[-.8,-.5,.45],fo?0:mv),bd*(fo?1:still)); });
  if(fo&&G.A&&G.A.playing) moving=true; return moving; }
// Where the puck sits in the dropping hand (faceoff3d.js).
V3.offPuckAt=e=>{ e.g.updateMatrixWorld(true); return e.arms[1].hand.localToWorld(new V3.T.Vector3(.03,-.5,-.12)); };

/* ---- 🦓 mockup only: a button in the 3D bar that steps through the four designs ---- */
export function offBar(){ const bar=document.querySelector('#v3bar'); if(!bar||bar.querySelector('#v3off')) return; const b=document.createElement('button'); b.id='v3off'; b.type='button'; b.title='Mockup: try the four referee and linesman designs'; const say=()=>{ b.textContent='🦓 '+(OFF3D_IDS.indexOf(offLook())+1)+' '+OFF3D[offLook()].name; }; say();
  b.addEventListener('click',()=>{ G.settings.off3d=OFF3D_IDS[(OFF3D_IDS.indexOf(offLook())+1)%OFF3D_IDS.length]; say(); V3.sig=''; V3.lastF=undefined; V3.dirty=true; }); bar.append(b); }
V3.official=o=>{ offBar(); if(V3.offM) return v3FigureOfficial(o); v3OffLoad(); return null; };
