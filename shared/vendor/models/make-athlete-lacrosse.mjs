// Makes athlete-lacrosse.glb, the Lifelike lacrosse player (shared/planner/athlete3d.js,
// lacrosse/src/scene3d.js): our own model, drawn in code with athlete-kit.mjs, in no team's or maker's
// design. Men: a helmet with a bill, a chin guard and a wire face mask, a loose jersey over light shoulder
// pads, arm pads, padded gloves, long shorts, crew socks and cleats. Women: goggles, bare hands, a pleated
// kilt over fitted shorts, and hair that swings. Goalies add a throat guard, and leg pads in the women's
// game. Both hands are closed around a shaft: it runs through (0, -.33, ∓.125) of each hand, along x.
//
// Texture layout (the app paints a 1024 × 1024 canvas, lacrosse/src/scene3d.js lx3Paint):
//   jersey  u 0-.75  v 0-.46   (.375 is the middle of the back, the seam is at the front)
//   sleeves u 0-.75  v .48-.60 (both arms; the shoulder at the top, the hem at the bottom)
//   shorts  u 0-.75  v .62-.82 (left leg 0-.375, right .375-.75; the outside seams at .28 and .47)
//   kilt    the same patch as the shorts, once around the body
//   socks   u 0-.75  v .84-.92
//   face    u .77-.97 v .02-.34 (front half of the head, .87 is the nose)
//   helmet  right side u .77-.97 v .38-.56, left side v .60-.78 (seen from the side, front toward u .97 / .77)
//   white corner (.985, .985) for every plain part
import * as THREE from 'three';
import { makeBody, PART, sm, gauss, wrap, around, V } from './athlete-kit.mjs';
// Lacrosse's own parts, numbered past the kit's (named again in lacrosse/src/scene3d.js).
const LX={kilt:40,under:41,goggle:42,strap:43,armpad:44,throat:45,legpad:46,roll:47,cuff:48,bill:49,chin:50,fist:51,vent:52,brow:53};
const B=makeBody({shZ:.69,hipZ:.31,tail:true}), {Y,H0}=B, S=z=>z<0?'L':'R', LU={L:0,R:.375};

/* ---- jersey: worn loose over light shoulder pads, the hem outside the shorts ---- */
const T0=2.62, T1=5.38;
B.tube({keys:[[2.9,-.03,.44,.56],[2.64,.0,.53,.645],[2.72,.0,.53,.65],[2.95,.0,.495,.61],[3.25,.0,.445,.565],[3.6,.01,.46,.575],[3.95,.02,.495,.625],[4.25,.025,.53,.69,.08],[4.5,.025,.555,.765,.16],[4.73,.015,.55,.83,.2],[4.93,-.005,.505,.86,.2],[5.07,-.015,.43,.81,.12],[5.18,-.02,.35,.66],[5.27,-.02,.285,.45],[5.34,-.02,.25,.32],[5.38,-.02,.235,.28]],nu:36,sub:2,part:PART.cloth,uv:(a,v,p)=>[around(a)*.75,Math.min(1,(T1-p.y)/(T1-T0))*.46],
  bump:(a,y)=>{ const d=Math.abs(a), low=sm(3.7,2.75,y); return .02*gauss(d,.5,.3)*gauss(y,4.6,.14)-.02*gauss(d,Math.PI,.14)*gauss(y,4.5,.45)+.022*low*(1+Math.sin(a*6+1.3)*Math.sin(a*2.5))+.012*Math.sin(a*9+y*7)*gauss(y,3.45,.4)+.012*Math.sin(d*5-y*9)*gauss(y,4.05,.25); },
  weight:p=>{ const c=sm(3.55,4.15,p.y), sh=.4*sm(.6,.9,Math.abs(p.z))*sm(4.4,4.8,p.y), l=(.7+.28*sm(-.1,.25,p.x))*(1-sm(2.64,3.16,p.y)), m=Math.min(1,.5+Math.abs(p.z)/.5); return {spine:(1-c)*(1-l),chest:c*(1-sh),['sh'+S(p.z)]:c*sh,['hip'+S(p.z)]:l*m,['hip'+S(-p.z)]:l*(1-m)}; }});
for(const z of [-.69,.69]){ const s=Math.sign(z), W=n=>({[n+S(z)]:1});
  // Sleeve: wide and loose, to just above the elbow pad.
  B.tube({cz:z+s*.03,keys:[[4.36,0,.22,.21],[4.33,0,.272,.262],[4.4,0,.276,.264],[4.6,0,.282,.264],[4.78,0,.306,.282],[4.95,0,.33,.302],[5.09,0,.31,.282],[5.19,0,.225,.2],[5.235,0,.1,.09],[5.24,0,.01,.01]],nu:20,sub:1,part:PART.padcap,uv:(a,v,p)=>[around(a)*.75,.48+.12*(5.24-p.y)/.91],bump:(a,y)=>.012*Math.sin(a*5+y*13)*sm(4.9,4.4,y),
    weight:p=>{ const c=.3*sm(4.72,5.12,p.y); return {['sh'+S(z)]:1-c,chest:c}; }});
  B.arm(z,{k:1.02,from:.78,delt:0});
  // Arm pad: a sleeve of foam with a hard cap over the point of the elbow (behind it).
  B.tube({cz:z,part:LX.armpad,nu:18,sub:2,keys:[[Y.el-.44,.01,.17,.16],[Y.el-.43,.01,.196,.186],[Y.el-.2,.005,.212,.202],[Y.el,.0,.218,.21],[Y.el+.22,.01,.228,.214],[Y.el+.36,.012,.23,.214],[Y.el+.37,.012,.19,.18]],bump:(a,y)=>{ const d=Math.abs(a); return .045*gauss(d,Math.PI,.65)*gauss(y,Y.el-.02,.17)-.012*gauss(y,Y.el-.24,.03)-.012*gauss(y,Y.el+.2,.03); },
    weight:p=>{ const e=1-sm(Y.el-.13,Y.el+.13,p.y); return {['el'+S(z)]:e,['sh'+S(z)]:1-e}; }});

  /* ---- hands closed around the shaft ---- */
  const y=Y.hand, H=W('hand'), gx=y-.33, gz=z-s*.125; // the shaft's line
  const curl=(x,r,R,part,k=1)=>{ const P=[]; for(const t of [-.15,.45,1.05,1.65,2.25,2.85,3.4]) P.push([x,gx-R*Math.sin(t)*1.0-.0,gz+s*R*Math.cos(t)]); B.rod(P,r,part,H,5,false,7); const e=P[P.length-1]; B.ball(e[0],e[1],e[2],r,r,r,part,H,6,4); }; // around the shaft, from the back of the hand to the fingertips
  // Bare hand (women, and a coach).
  B.tube({keys:[[y-.36,.0,.158,.062],[y-.3,.0,.168,.07],[y-.18,.005,.162,.074],[y-.06,.0,.12,.075],[y+.04,0,.1,.078]].map(q=>[...q,.4]),cz:z,nu:12,sub:1,part:LX.fist,weight:()=>H,cap0:true,cap1:true});
  for(const [x,r] of [[-.118,.037],[-.04,.041],[.04,.042],[.118,.039]]) curl(x,r,.105,LX.fist);
  B.rod([[.09,y-.1,z-s*.02],[.17,y-.19,z-s*.07],[.17,y-.27,z-s*.16],[.12,y-.34,z-s*.225],[.05,y-.37,z-s*.225]],.043,LX.fist,H,6,false,7); B.ball(.05,y-.37,z-s*.225,.043,.043,.043,LX.fist,H,6,4);
  // Glove: a padded mitt with rolls across the back of the hand and fingers, and a flared cuff.
  B.tube({keys:[[y-.35,.0,.2,.1],[y-.27,.0,.222,.122],[y-.12,.0,.215,.13],[y+.03,0,.175,.135],[y+.1,0,.15,.13]].map(q=>[...q,.5]),cz:z+s*.03,nu:16,sub:1,part:PART.glove,weight:()=>H,cap0:true,cap1:true});
  for(const x of [-.156,-.052,.052,.156]) curl(x,.056,.128,PART.glove);
  for(const x of [-.156,-.052,.052,.156]) for(const [t,l] of [[.35,.062],[1.1,.058]]) B.ball(x,gx-.15*Math.sin(t),gz+s*.15*Math.cos(t),.05,l,.05,LX.roll,H,7,5);
  for(const x of [-.135,0,.135]) B.ball(x,y-.2,z+s*.135,.062,.09,.05,LX.roll,H,10,6);
  B.ball(0,y-.045,z+s*.135,.17,.058,.055,LX.roll,H,12,6);
  B.rod([[.13,y-.08,z],[.225,y-.19,z-s*.06],[.215,y-.28,z-s*.17],[.14,y-.35,z-s*.255]],.062,PART.glove,H,7,false,7); B.ball(.14,y-.35,z-s*.255,.062,.062,.062,PART.glove,H,8,6); B.ball(.255,y-.2,z-s*.06,.045,.085,.06,LX.roll,H,8,6);
  B.tube({cz:z,part:LX.cuff,nu:18,sub:1,keys:[[y+.03,0,.13,.12],[y+.04,0,.17,.158],[y+.14,0,.185,.172],[y+.3,0,.212,.198],[y+.33,0,.208,.194],[y+.32,0,.165,.155]],bump:(a,yy)=>-.014*gauss(yy,y+.17,.018),weight:p=>{ const h=.5*(1-sm(y+.03,y+.2,p.y)); return {['hand'+S(z)]:h,['el'+S(z)]:1-h}; }}); }

/* ---- shorts, kilt, legs ---- */
B.tube({keys:[[2.42,-.05,.25,.4,.2],[2.6,-.06,.33,.5,.2],[2.85,-.03,.385,.515,.15],[3.02,-.01,.385,.49,.1],[3.12,0,.37,.46],[3.14,0,.33,.42]],nu:28,sub:1,part:PART.shorts,uv:(a,v,p)=>[around(a)*.75,.62+.03*(3.14-p.y)/.72],bump:(a,y)=>.05*gauss(Math.abs(a),2.55,.4)*gauss(y,2.78,.16),
  weight:p=>{ const l=1-sm(2.62,3.05,p.y), m=Math.min(1,.5+Math.abs(p.z)/.5); return {spine:1-l,['hip'+S(p.z)]:l*m,['hip'+S(-p.z)]:l*(1-m)}; }});
B.tube({keys:[[2.4,-.05,.24,.38,.2],[2.58,-.07,.33,.5,.2],[2.8,-.045,.385,.535,.15],[3.0,-.01,.4,.51]],nu:26,sub:1,part:LX.under,bump:(a,y)=>.05*gauss(Math.abs(a),2.55,.42)*gauss(y,2.75,.17),
  weight:p=>{ const l=1-sm(2.62,3.02,p.y), m=Math.min(1,.5+Math.abs(p.z)/.5); return {spine:1-l,['hip'+S(p.z)]:l*m,['hip'+S(-p.z)]:l*(1-m)}; }});
// Kilt: a flat waistband, then pleats that open toward the hem. The front goes
// with the thigh under it (a raised knee lifts the kilt); the back hangs, and follows less.
{ const pleat=(a,y)=>{ const t=((a/(2*Math.PI)*26)%1+1)%1; return .052*sm(2.95,2.15,y)*(t<.8?t/.8:(1-t)/.2)-.02*sm(2.95,2.15,y); };
  B.tube({keys:[[2.13,-.02,.55,.665],[2.1,-.02,.585,.7],[2.3,.01,.585,.68],[2.6,.02,.56,.64],[2.85,.01,.495,.585],[3.02,-.01,.43,.54],[3.14,0,.415,.515],[3.15,0,.38,.48]],nu:78,sub:1,part:LX.kilt,uv:(a,v,p)=>[around(a)*.75,.62+.2*Math.min(1,Math.max(0,(3.15-p.y)/1.05))],bump:pleat,
    weight:p=>{ const f=sm(-.1,.3,p.x), w=.48-.22*f, l=(.52+.4*f)*(1-sm(2.5,3.1,p.y)), k=sm(-w,w,p.z); return {spine:1-l,hipR:l*k,hipL:l*(1-k)}; }}); }
for(const z of [-.31,.31]){ const kn=Y.knee; B.leg(z,{k:.98,top:2.5});
  B.tube({cz:z,keys:[[1.88,.03,.31,.295],[1.85,.03,.348,.33],[1.91,.03,.35,.332],[2.1,.02,.345,.325],[2.35,.01,.338,.315],[2.6,-.01,.358,.308],[2.85,-.015,.35,.265]],nu:24,sub:2,part:PART.shorts,uv:(a,v,p)=>[LU[S(z)]+around(a)*.375,.655+.165*Math.min(1,Math.max(0,(2.85-p.y)/1.0))],
    bump:(a,y)=>.022*Math.sin(a*5+(z>0?1:2.6)+y*2)*sm(2.6,1.95,y)+.01*Math.sin(a*9-y*4)*sm(2.7,2.1,y),weight:p=>{ const k=.22*(1-sm(1.84,2.2,p.y)); return {['hip'+S(z)]:1-k,['knee'+S(z)]:k}; }});
  B.tube({cz:z,keys:[[2.16,.0,.255,.24],[2.17,.0,.272,.258],[2.45,-.01,.3,.28],[2.7,-.025,.31,.28],[2.85,-.03,.295,.245]],nu:20,sub:1,part:LX.under,weight:()=>({['hip'+S(z)]:1})}); // fitted shorts under the kilt
  B.tube({cz:z,keys:[[.24,-.03,.135,.122],[.45,-.03,.137,.124],[.7,-.03,.165,.155],[.95,-.04,.2,.19],[1.08,-.04,.212,.202],[1.11,-.04,.215,.205],[1.12,-.04,.18,.17]],nu:18,sub:1,part:PART.sock,uv:(a,v,p)=>[LU[S(z)]+around(a)*.375,.84+.08*(1.12-p.y)/.88],bump:(a,y)=>.055*gauss(Math.abs(a),Math.PI,.75)*gauss(y,1.12,.2),weight:p=>{ const a=1-sm(.25,.5,p.y); return {['ankle'+S(z)]:a,['knee'+S(z)]:1-a}; }});
  B.shoe(z,{high:.44,studs:true});
  // Women's goalie: shin guards with a knee cap, and thigh pads (the front half only).
  B.surf({part:LX.legpad,nu:12,a0:-1.35,a1:1.35,vs:[0,.03,.2,.4,.6,.8,.97,1],weight:()=>({['knee'+S(z)]:1}),f:(a,v)=>{ const yy=.42+1.0*v, e=v<.02||v>.98?.05:0; return V(-.03+(.235+.03*Math.sin(v*3.1)-e)*Math.cos(a*.98),yy,z+(.215+.025*Math.sin(v*3.1)-e)*Math.sin(a)); }});
  B.ball(.17,kn+.03,z,.1,.16,.17,LX.legpad,p=>({['knee'+S(z)]:.6,['hip'+S(z)]:.4}),12,8);
  B.surf({part:LX.legpad,nu:12,a0:-1.3,a1:1.3,vs:[0,.04,.3,.6,.96,1],weight:()=>({['hip'+S(z)]:1}),f:(a,v)=>{ const yy=kn+.2+.62*v, e=v<.02||v>.98?.05:0; return V((.27+.07*v-e)*Math.cos(a*.95),yy,z+(.25+.045*v-e)*Math.sin(a)); }}); }
B.neck(.19);
B.head({nu:28,nv:20});

/* ---- the helmet ---- */
const HW={head:1}, C=H0+.42, RX=.45, RZ=.385, TOP=.54, edge=d=>{ const face=1-sm(.98,1.2,d); return (.6-.015*Math.cos(d*3))*face+(1-face)*(.06+.05*sm(1.5,2.3,d)); };
const shellF=off=>(a,v)=>{ const d=Math.abs(wrap(a)), l=H0+edge(d), y=l+(C+TOP-.004-l)*(1-Math.pow(1-v,1.6)), u=(y-C)/TOP, k=u>0?Math.sqrt(Math.max(0,1-Math.pow(u,2.25))):1-.08*u*u*3-.04*sm(.35,.9,-u), back=.06*gauss(d,Math.PI,.8)*gauss(y,H0+.42,.28), ridge=.022*sm(.5,.62,Math.abs(Math.sin(a)*k))*(1-sm(.78,.9,Math.abs(Math.sin(a)*k)))*sm(.05,.4,u);
  return V(-.03+(RX*k+off+back)*Math.cos(a),y+(u>0?off*u:0)+ridge,(RZ*k+off)*Math.sin(a)); };
const suv=p=>{ const r=p.z>=0, q=(p.x+.55)/1.02, w=(H0+.98-p.y)/1.02; return [r?.77+.2*q:.97-.2*q,(r?.38:.6)+.18*Math.max(0,Math.min(1,w))]; };
for(const [a0,a1] of [[0,Math.PI],[-Math.PI,0]]) B.surf({f:shellF(0),a0,a1,nu:22,nv:13,part:PART.shell,uv:(a,v,p)=>suv(p.clone().setZ((a0<0?-1:1)*Math.max(1e-4,Math.abs(p.z)))),weight:()=>HW});
B.surf({f:shellF(-.03),nu:26,nv:5,part:PART.dark,weight:()=>HW,flip:true}); // the foam inside
{ const rim=[]; for(let i=0;i<44;i++) rim.push(shellF(-.012)(i/44*Math.PI*2,0).toArray()); B.rod(rim,.018,PART.dark,HW,4,true,56); }
// The bill over the eyes, in the second color, with a raised band across the forehead.
B.surf({part:LX.bill,a0:-1.02,a1:1.02,nu:18,vs:[0,.25,.5,.75,1],weight:()=>HW,f:(a,v)=>V(-.03+(RX-.02+.2*v*Math.cos(a*1.25))*Math.cos(a*.98),H0+.635-.055*v*v-.02*v,(RZ+.0+.03*v)*Math.sin(a))});
B.surf({part:LX.bill,a0:-1.02,a1:1.02,nu:18,vs:[0,.5,1],weight:()=>HW,flip:true,f:(a,v)=>V(-.03+(RX-.02+.2*v*Math.cos(a*1.25))*Math.cos(a*.98),H0+.61-.052*v*v-.005*v,(RZ+.0+.03*v)*Math.sin(a))});
B.rod(Array.from({length:13},(_,i)=>{ const a=-1.02+2.04*i/12; return [-.03+(RX-.02+.2*Math.cos(a*1.25))*Math.cos(a*.98),H0+.557,(RZ+.03)*Math.sin(a)]; }),.016,LX.bill,HW,5,false,20);
{ const f=shellF(.012); B.surf({part:LX.brow,a0:-1.15,a1:1.15,nu:18,vs:[0,1],weight:()=>HW,f:(a,v)=>f(a,.09+.13*v)}); }
// Vents: dark slots along the top and the back.
for(const s of [-1,1]) for(const [a,v] of [[.42,.52],[1.0,.5],[2.2,.5],[2.72,.5]]){ const p=shellF(.004)(s*a,v), q=shellF(.004)(s*a,v+.1); B.rod([p.toArray(),p.clone().lerp(q,.5).add(V(0,.006,0)).toArray(),q.toArray()],.022,LX.vent,HW,5,false,4); }
for(const s of [-1,1]) B.ball(-.03,H0+.36,s*(RZ-.012),.05,.05,.014,LX.vent,HW,10,6);
// The chin guard: a shell-colored bar from ear to ear around the jaw.
B.surf({part:LX.chin,a0:-1.28,a1:1.28,nu:22,vs:[0,.12,.5,.88,1],weight:()=>HW,f:(a,v)=>{ const w=Math.sin(Math.PI*Math.min(1,Math.max(0,v))), up=.12*sm(.5,1.28,Math.abs(a)); return V(-.03+(.46+.035*w)*Math.cos(a*.98)-.0,H0-.06+up+.15*v,(.335+.03*w+.03*sm(.4,1.2,Math.abs(a)))*Math.sin(a)); }});
// The wire mask: bars across from temple to temple, and uprights that fan from the bill to the chin.
{ const bar=(y,bx,z,up=.02)=>B.rod([[.13,H0+y+up*2,-.385],[.26,H0+y+up,-.365],[bx-.075,H0+y,-z],[bx,H0+y,0],[bx-.075,H0+y,z],[.26,H0+y+up,.365],[.13,H0+y+up*2,.385]],.0165,PART.mask,HW,5,false,18);
  bar(.34,.58,.22); bar(.22,.595,.22); bar(.1,.575,.21,.03);
  for(const z of [-.2,-.07,.07,.2]){ const o=Math.abs(z)*.32; B.rod([[.55-o,H0+.56,z*1.08],[.59-o,H0+.42,z],[.605-o,H0+.24,z],[.575-o,H0+.09,z*.95],[.5-o,H0+.03,z*.9]],.0145,PART.mask,HW,5,false,9); }
  for(const s of [-1,1]) B.rod([[.2,H0+.6,s*.385],[.2,H0+.36,s*.395],[.21,H0+.16,s*.375]],.0165,PART.mask,HW,5,false,6); }
for(const s of [-1,1]) B.rod([[.04,H0+.16,s*.385],[.12,H0+.02,s*.3],[.2,H0-.09,s*.13],[.21,H0-.1,0]],.017,PART.white,HW,5,false,8); // chin strap
// Goalie: a clear-edged throat guard hanging from the chin guard.
B.surf({part:LX.throat,a0:-.95,a1:.95,nu:14,vs:[0,.05,.5,.95,1],weight:()=>HW,f:(a,v)=>V(-.03+(.45-.07*v)*Math.cos(a),H0-.03-.27*v*(1-.25*Math.abs(a)),(.3-.05*v)*Math.sin(a))});
B.surf({part:LX.throat,a0:-.95,a1:.95,nu:14,vs:[0,1],flip:true,weight:()=>HW,f:(a,v)=>V(-.05+(.45-.07*v)*Math.cos(a),H0-.03-.27*v*(1-.25*Math.abs(a)),(.3-.05*v)*Math.sin(a))});

/* ---- women's goggles: a wire cage over each eye, on a strap around the head ---- */
{ const G=a=>.355-.02*Math.abs(a), pt=(a,y,o=0)=>[-.02+(G(a)+.045+o)*Math.cos(a),H0+y,(.33+o)*Math.sin(a)];
  for(const y of [.525,.31]) B.rod(Array.from({length:13},(_,i)=>{ const a=-1.12+2.24*i/12; return pt(a,y+(y<.4?.035*gauss(a,0,.16)+.05*sm(.7,1.12,Math.abs(a)):-.035*sm(.7,1.12,Math.abs(a))),.02*Math.cos(a)); }),.0185,LX.goggle,HW,6,false,24);
  for(const y of [.455,.385]) B.rod(Array.from({length:13},(_,i)=>{ const a=-1.08+2.16*i/12; return pt(a,y,.045*Math.cos(a)); }),.0085,LX.goggle,HW,4,false,22);
  for(const a of [-1.12,-.62,-.12,.12,.62,1.12]) B.rod([pt(a,.52-.035*sm(.7,1.12,Math.abs(a)),.02*Math.cos(a)),pt(a,.42,.045*Math.cos(a)),pt(a,.315+.05*sm(.7,1.12,Math.abs(a)),.02*Math.cos(a))],Math.abs(a)>1?.0185:.011,LX.goggle,HW,5,false,5);
  B.tube({part:LX.strap,nu:30,sub:1,keys:[[H0+.385,-.03,.335,.275],[H0+.39,-.03,.368,.315],[H0+.47,-.035,.37,.316],[H0+.475,-.035,.34,.28]],weight:()=>HW}); }
// The strap runs behind the head only: its front third is under the goggles, inside the wire.

/* ---- hair (as in the football and basketball models) and the coach's cap ---- */
B.hair(PART.hairShort,()=>.026);
{ const H=H0, HT={tail:1}; B.ball(-.36,H+.58,0,.09,.1,.09,PART.hairTail,HT,10,8);
  B.rod([[-.36,H+.6,0],[-.52,H+.55,0],[-.6,H+.3,0],[-.57,H+.02,0],[-.52,H-.22,0]],.1,PART.hairTail,HT,9,false,10); B.ball(-.515,H-.24,0,.085,.17,.085,PART.hairTail,HT,9,6);
  B.ball(-.43,H+.64,0,.15,.155,.165,PART.hairBun,HW,14,10); B.ball(-.5,H+.66,0,.1,.1,.11,PART.hairBun,HW,10,8);
  for(let i=0;i<11;i++){ const y=H+.5-i*.105, t=i/10; B.ball(-.42-.13*Math.sin(Math.PI*Math.min(1,t*1.15))-.05*t,y,(i%2?1:-1)*.028,.082-.028*t,.082,.088-.03*t,PART.hairBraid,HT,9,6); }
  B.ball(-.35,H+.6,0,.085,.125,.125,PART.tie,HW,12,8); }
B.surf({part:PART.cap,nu:24,nv:6,weight:()=>HW,f:(a,v)=>{ const u=v*.998, k=Math.sqrt(1-Math.pow(u,2.4)); return V(-.035+.362*k*Math.cos(a),H0+.6+.3*u,.305*k*Math.sin(a)); }});
B.surf({part:PART.cap,nu:14,nv:4,a0:-1.05,a1:1.05,weight:()=>HW,f:(a,v)=>V(-.035+(.34+.27*v*Math.cos(a*1.2))*Math.cos(a*.85),H0+.615-.045*v*v,.3*Math.sin(a*.95)*(1-.05*v))});
B.save(process.argv[2]||'athlete-lacrosse.glb','athlete-lacrosse');
