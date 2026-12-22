// Makes athlete-official.glb, the referees and linesmen of hockey's 🧊 3D view
// (shared/planner/official3d.js): our own model, drawn in code with athlete-kit.mjs. An official wears no
// shoulder pads, breezers or big gloves, so this is a slimmer body than the players': a striped
// sweater, loose black trousers that break over the skates, bare hands with fingers, a finger whistle.
//
// The skates' steel ends .26 ft below the kit's floor: official3d.js lifts the figure by that much.
//
// Texture layout (official3d.js paints it):
//   sweater front  u 0-.375    v 0-.50  (.1875 is the middle of the chest)
//   sweater back   u .375-.75  v 0-.50  (.5625 is the middle of the back)
//   sleeves        u 0-.75     v .52-.72
//   trousers       u 0-.75     v .74-.96 (left leg 0-.375, right .375-.75)
//   face           u .77-.97   v .02-.34 (athlete3d.js v3PaintFace)
//   white corner (.985, .985) for every plain part
// The stripes run by distance round the chest, not by angle, and stay vertical over the shoulders to a
// seam along the top, as on a sewn sweater.
import * as THREE from 'three';
import { makeBody, PART, HIP, sm, gauss, wrap, around, V } from './athlete-kit.mjs';
const SHZ=.63, HZ=.3, B=makeBody({shZ:SHZ,hipZ:HZ,tail:true}), {Y}=B, S=z=>z<0?'L':'R', LOW=-.26;
// Parts only officials have (kept clear of the numbers other sports use).
const OP={steel:70,holder:71,lace:72,crew:73,zipCollar:74,zip:75,armband:76,whistle:77,tape:78,guard:79,cuff:80,toe:81};

/* ---- the sweater ---- */
const T0=2.70, T1=5.30, torsoK=[[2.7,-.01,.45,.56],[2.73,-.01,.505,.615],[2.85,-.01,.505,.612],[3.12,-.005,.475,.565],[3.45,.0,.43,.52],[3.75,.005,.435,.53],[4.05,.01,.455,.57],[4.35,.015,.475,.615],[4.6,.005,.46,.645],[4.8,-.012,.425,.69],[4.96,-.025,.37,.7],[5.07,-.03,.305,.655],[5.16,-.03,.25,.5],[5.24,-.03,.215,.315],[5.30,-.03,.2,.225]];
const folds=(a,y)=>{ const d=Math.abs(a); return .03*gauss(d,.42,.3)*gauss(y,4.5,.18)+.026*gauss(d,2.6,.35)*gauss(y,4.65,.22)-.016*gauss(d,Math.PI,.14)*gauss(y,4.2,.6)
  +.013*Math.sin(a*6+y*7)*gauss(y,3.2,.32)+.009*Math.sin(a*10-y*8)*gauss(y,3.55,.35)+.012*gauss(d,1.45,.25)*Math.sin(y*15)*gauss(y,3.9,.4); };
// Distance round the chest ring from the front (0) to angle a, as a share of a quarter turn's worth.
const REF={rx:.465,rz:.62}, arc=(()=>{ const n=400,t=[0]; for(let i=1;i<=n;i++){ const a=(i-.5)/n*Math.PI/2; t.push(t[i-1]+Math.hypot(REF.rx*Math.sin(a),REF.rz*Math.cos(a))); } return a=>{ const s=Math.sign(a), q=Math.min(1,Math.abs(a)/(Math.PI/2))*n, i=Math.min(n-1,Math.floor(q)); return s*(t[i]+(t[i+1]-t[i])*(q-i))/t[n]; }; })();
const torsoW=p=>{ const c=sm(3.55,4.15,p.y), sh=.5*sm(.42,.68,Math.abs(p.z))*sm(4.45,4.85,p.y), n=.6*sm(5.14,5.34,p.y); return {spine:(1-c),chest:c*(1-sh)*(1-n),['sh'+S(p.z)]:c*sh*(1-n),neck:c*n}; };
for(const back of [0,1]){ const a0=back?Math.PI/2:-Math.PI/2; // a: 0 the front, ±90° the sides
  B.tube({keys:torsoK,nu:26,sub:2,a0,a1:a0+Math.PI,part:PART.cloth,bump:folds,weight:torsoW,uv:(a,v,p)=>{ let b=back?wrap(a-Math.PI):wrap(a); // b: angle from the middle of this half
      const up=sm(4.45,4.75,p.y); if(up){ const z=Math.asin(Math.max(-1,Math.min(1,p.z/REF.rz)))*(back?-1:1); b+=(z-b)*up; }
      return [(back?.5625:.1875)-arc(b)*.1865,(T1-p.y)/(T1-T0)*.5]; }}); }
/* ---- sleeves, cuffs, the referee's armbands ---- */
const el=Y.el, hy=Y.hand, y=Y.sh, slK=[[hy-.03,0,.112,.1],[hy+.0,0,.135,.122],[hy+.1,0,.142,.13],[hy+.3,.005,.165,.155],[hy+.6,.012,.19,.182],[el-.05,.0,.196,.19],[el+.08,0,.198,.192],[el+.3,.008,.212,.2],[el+.55,.012,.225,.212],[y-.22,0,.228,.212],[y-.09,-.01,.213,.19],[y+.0,-.018,.183,.158],[y+.075,-.02,.13,.11],[y+.095,-.02,.002,.002]];
const slW=z=>p=>{ const s=S(z), e=1-sm(el-.16,el+.16,p.y), c=.35*sm(y+.02,y+.24,p.y); return {['el'+s]:e,['sh'+s]:(1-e)*(1-c),chest:c}; };
const slB=z=>{ const s=Math.sign(z); return (a,yy)=>{ const d=Math.abs(a), o=wrap(a-s*Math.PI/2); return .02*gauss(d,0,.6)*gauss(yy,el+.5,.17)+.018*gauss(d,Math.PI,.6)*gauss(yy,el+.6,.2)+.014*gauss(o,0,.8)*gauss(yy,y-.2,.17)
  +.014*Math.sin(yy*30+a*2)*gauss(d,0,1.0)*gauss(yy,el,.2)+.011*Math.sin(yy*24+a*3)*gauss(yy,hy+.25,.2); }; };
for(const z of [-SHZ,SHZ]){ const s=S(z), ln=y+.095-hy+.03;
  B.tube({keys:slK,cz:z,nu:24,sub:2,part:PART.sleeve,uv:(a,v,p)=>[around(a)*.75,.52+.2*(y+.095-p.y)/ln],bump:slB(z),weight:slW(z)});
  B.tube({cz:z,part:OP.cuff,nu:18,sub:1,keys:[[hy-.075,0,.1,.088],[hy-.07,0,.122,.108],[hy+.0,0,.128,.114],[hy+.06,0,.138,.126],[hy+.065,0,.12,.11]],weight:()=>({['el'+s]:1})});
  const bk=slK.map(q=>[q[0],q[1],q[2]+.014,q[3]+.014]), f=B.rings(bk,{cz:z,bump:slB(z)}), at=yy=>{ let i=0; while(bk[i+1][0]<yy) i++; return (i+(yy-bk[i][0])/(bk[i+1][0]-bk[i][0]))/(bk.length-1); }, v0=at(el+.36), v1=at(el+.66);
  B.surf({part:OP.armband,nu:24,vs:[0,.02,.1,.25,.5,.75,.9,.98,1],f:(a,v)=>{ const p=f(a,v0+(v1-v0)*Math.max(0,Math.min(1,v))); if(v<=.01||v>=.99){ const c=V(p.x*.9,p.y,z+(p.z-z)*.9); return c; } return p; },weight:slW(z)});
  B.hand(z,{k:.98}); }
/* ---- trousers: hips, then loose straight legs that break over the skate ---- */
const LU={L:0,R:.375};
B.tube({keys:[[2.42,-.05,.24,.39,.2],[2.6,-.07,.335,.515,.2],[2.85,-.03,.39,.52,.15],[3.02,-.01,.39,.5,.1],[3.2,0,.39,.49],[3.24,0,.36,.46]],nu:36,sub:1,part:PART.pants,uv:(a,v,p)=>[around(a)*.75,.745],bump:(a,yy)=>.05*gauss(Math.abs(a),2.55,.4)*gauss(yy,2.78,.16),
  weight:p=>{ const l=1-sm(2.62,3.05,p.y), m=Math.min(1,.5+Math.abs(p.z)/.5); return {spine:1-l,['hip'+S(p.z)]:l*m,['hip'+S(-p.z)]:l*(1-m)}; }});
const kn=Y.knee;
for(const z of [-HZ,HZ]) B.tube({cz:z,nu:28,sub:2,part:PART.pants,keys:[[.12,-.03,.2,.17],[.1,-.035,.3,.225],[.2,-.04,.298,.225],[.4,-.06,.276,.215],[.7,-.06,.262,.215],[1.05,-.03,.242,.226],[1.4,-.01,.245,.232],[kn,.015,.25,.238],[kn+.3,.012,.268,.255],[kn+.65,.01,.3,.28],[2.6,-.01,.325,.285],[2.72,-.02,.29,.24],[2.85,-.02,.2,.17]],
  uv:(a,v,p)=>[LU[S(z)]+.004+around(a)*.367,.76+.2*Math.min(1,Math.max(0,(2.85-p.y)/2.75))],
  bump:(a,yy)=>{ const d=Math.abs(a); return .02*gauss(d,0,.12)*sm(.25,.6,yy)*(1-sm(1.5,1.9,yy))+.014*gauss(d,Math.PI,.14)*sm(.2,.6,yy)*(1-sm(2.1,2.4,yy)) // the pressed crease
    +.02*Math.sin(yy*21+a*2)*gauss(yy,.42,.17)+.015*Math.sin(yy*17-a*2.4)*gauss(yy,kn,.2)*gauss(d,Math.PI,1.1)+.01*Math.sin(a*5+yy*3)*gauss(yy,2.2,.4); },
  weight:p=>{ const h=sm(kn-.2,kn+.2,p.y), an=.55*(1-sm(.1,.5,p.y)); return {['ankle'+S(z)]:an*(1-h),['knee'+S(z)]:(1-an)*(1-h),['hip'+S(z)]:h}; }});
/* ---- skates: boot, toe cap, tongue, white laces, holder and steel ---- */
for(const z of [-HZ,HZ]){ const W={['ankle'+S(z)]:1}, s=Math.sign(z);
  const X=v=>-.36+.98*v, half=v=>(.115+.05*sm(.3,.75,v)-.0*v)*Math.pow(Math.max(0,1-Math.pow(Math.abs(v*2-1),5)),.5), top=v=>.42-.02*v-.22*sm(.34,.74,v)-.05*sm(.78,1,v), off=v=>-s*.025*sm(.4,1,v), SV=Array.from({length:17},(_,i)=>.5-.5*Math.cos(Math.PI*i/16)), base=.035;
  const boot=(part,k,vs)=>B.surf({part,nu:20,vs,cap0:true,cap1:true,weight:()=>W,f:(a,v)=>{ v=.004+.992*v; const c=Math.cos(a), n=Math.sin(a), h=top(v)+k, round=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,v*2-1),6))); return V(X(v)*(1+k*.6),base-k*.5+(n>0?Math.pow(n,.7)*(h-base)*Math.max(.38,round):n*.03),z+off(v)+(half(v)+k)*Math.sign(c)*Math.pow(Math.abs(c),.6)); }});
  boot(PART.shoe,0,SV); boot(OP.toe,.012,[.74,.78,.83,.88,.93,.97,1]);
  B.tube({cz:z,nu:18,sub:1,part:PART.shoe,keys:[[.2,-.11,.215,.13],[.34,-.11,.19,.138],[.48,-.1,.175,.142],[.62,-.1,.168,.14],[.64,-.1,.13,.11]],weight:()=>W});
  B.surf({part:PART.dark,nu:12,nv:6,weight:()=>W,f:(a,v)=>{ const c=Math.cos(a), n=Math.sin(a); return V(.17-.12*v+.035*n,.28+.42*v,z+off(.5)+(.085+.02*v)*c); }});
  for(let i=0;i<6;i++){ const v=.43+i*.055, yy=top(v)+.018; B.rod([[X(v)-.012,yy-.035,z+off(v)-.072],[X(v)+.006,yy,z+off(v)],[X(v)-.012,yy-.035,z+off(v)+.072]],.0135,OP.lace,W,5,false,5); }
  for(const q of [-1,1]) B.rod([[X(.44),top(.44)+.03,z],[X(.5),top(.5)+.035,z+q*.06],[X(.56),top(.56)+.0,z+q*.1]],.012,OP.lace,W,5,false,6);
  // Holder: a low bridge between two posts; steel with rounded ends.
  const slab=(part,pts,t)=>{ const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))), g=new THREE.ExtrudeGeometry(sh,{depth:t*2,bevelEnabled:true,bevelThickness:t*.3,bevelSize:t*.3,bevelSegments:1,steps:1}); g.translate(0,0,z-t+off(.5)); B.solid(g,part,W); };
  slab(OP.holder,[[-.35,.03],[-.36,-.02],[-.3,-.13],[-.27,-.175],[.5,-.175],[.53,-.13],[.5,-.03],[.5,.03],[.24,.03],[.2,-.07],[-.06,-.07],[-.1,.03]],.036);
  slab(OP.steel,[[-.38,-.165],[-.4,-.2],[-.37,-.24],[-.3,LOW+.004],[-.1,LOW],[.35,LOW],[.5,LOW+.006],[.58,-.225],[.6,-.165]],.011); }
/* ---- neck, collars, head ---- */
B.neck(.18);
const neckW=p=>{ const n=.6*sm(5.14,5.34,p.y); return {chest:1-n,neck:n}; };
B.tube({part:OP.crew,nu:28,sub:2,keys:[[5.2,-.03,.232,.29],[5.235,-.03,.242,.285],[5.28,-.03,.232,.255],[5.32,-.03,.212,.228],[5.325,-.03,.195,.205]],weight:neckW});
B.tube({part:OP.zipCollar,nu:32,sub:2,a0:.09,a1:Math.PI*2-.09,keys:[[5.18,-.03,.245,.315],[5.24,-.028,.25,.29],[5.34,-.025,.238,.25],[5.44,-.02,.235,.24],[5.47,-.02,.228,.232],[5.46,-.02,.212,.216],[5.3,-.028,.205,.21]],weight:neckW});
{ const f=B.rings(torsoK,{bump:folds}), at=yy=>{ let i=0; while(torsoK[i+1][0]<yy) i++; return (i+(yy-torsoK[i][0])/(torsoK[i+1][0]-torsoK[i][0]))/(torsoK.length-1); };
  const pts=[4.62,4.75,4.88,5.0,5.1,5.18].map(yy=>{ const p=f(0,at(yy)); return [p.x+.004,p.y,0]; }); B.rod(pts,.013,OP.zip,p=>({chest:1}),6,false,14); B.rod([[.222,5.2,0],[.225,5.27,0],[.216,5.36,0],[.216,5.43,0]],.012,OP.zip,p=>({chest:.6,neck:.4}),6,false,6);
  B.rod([[pts[1][0]+.012,pts[1][1],0],[pts[1][0]+.016,pts[1][1]-.075,0]],.016,OP.zip,()=>({chest:1}),6,false,3); }
B.tube({part:OP.guard,nu:28,sub:2,keys:[[5.16,-.03,.25,.33],[5.22,-.03,.245,.28],[5.3,-.026,.215,.225],[5.42,-.02,.2,.2],[5.5,-.02,.198,.198],[5.505,-.02,.18,.18]],weight:p=>{ const n=sm(5.15,5.4,p.y); return {chest:1-n,neck:n}; }});
B.head();
{ const H=B.H0, line=d=>.42-.3*sm(1.0,1.5,d)-.06*sm(1.7,2.4,d); // under a helmet only the sides and nape show
  B.hair(PART.hairShort,()=>.022); const T={tail:1};
  B.hair(PART.hairBig,(d,h)=>.03+.018*sm(1.2,2.2,d),d=>.6-.42*sm(1.0,1.45,d)-.2*sm(1.7,2.4,d));
  // A low ponytail out from under the helmet, on its own bone.
  B.ball(-.34,H+.12,0,.07,.075,.075,PART.tie,{head:1},10,8);
  B.rod([[-.35,H+.12,0],[-.45,H+.06,0],[-.5,H-.12,0],[-.47,H-.34,0],[-.41,H-.52,0]],.072,PART.hairTail,yy=>({head:sm(H-.12,H+.12,yy),tail:1-sm(H-.12,H+.12,yy)}),9,false,12); B.ball(-.4,H-.54,0,.055,.12,.06,PART.hairTail,T,9,6); }
/* ---- the finger whistle, on the left hand (the puck is in the right) ---- */
{ const W={handL:1}, z=-SHZ, M=(x,yy,zz,rx=0,ry=0,rz=0)=>new THREE.Matrix4().compose(V(x,yy,zz),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(1,1,1));
  // Two-finger clasp round the middle fingers, the barrel out in front of the knuckles.
  for(const q of [-.042,.038]) B.solid(new THREE.TorusGeometry(.052,.013,6,14),OP.whistle,W,M(q,hy-.44,z+.01,Math.PI/2,0,0));
  B.solid(new THREE.CylinderGeometry(.062,.062,.1,16),OP.whistle,W,M(0,hy-.45,z-.092,0,0,Math.PI/2)); B.solid(new THREE.SphereGeometry(.03,8,6),PART.dark,W,M(.02,hy-.4,z-.122));
  B.solid(new THREE.BoxGeometry(.06,.035,.13),OP.tape,W,M(.0,hy-.5,z-.15,.25,0,0)); }
B.save(process.argv[2]||'athlete-official.glb','athlete-official');
