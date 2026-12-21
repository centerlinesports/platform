// Makes athlete-football.glb, the Lifelike football player (shared/planner/athlete3d.js,
// football/src/scene3d.js): our own model, drawn in code with athlete-kit.mjs, in no team's or maker's
// design. A jersey stretched over shoulder pads, short sleeves, bare forearms, gloves, tight pants with
// thigh and knee pads, a belt, socks, cleats, and a helmet with a stripe, a face mask, a chin strap, jaw pads and a
// dark visor that some players wear. Flag players wear shorts, a flag belt and no helmet or pads instead.
//
// Texture layout (the app paints a 1024 × 1024 canvas, football/src/scene3d.js fb3Paint):
//   jersey  u 0-.75  v 0-.46   (.375 is the middle of the back, the seam is at the front)
//   sleeves u 0-.75  v .48-.60 (both arms; pad caps at the top, the hem at the bottom)
//   pants   u 0-.75  v .62-.82 (left leg 0-.375, right .375-.75; the outside seams at .28 and .47)
//   socks   u 0-.75  v .84-.92
//   face    u .77-.97 v .02-.34 (front half of the head, .87 is the nose)
//   helmet  right side u .77-.97 v .38-.56, left side v .60-.78 (seen from the side, front toward u .97 / .77)
//   white corner (.985, .985) for every plain part
import * as THREE from 'three';
import { makeBody, PART, sm, gauss, wrap, around, V } from './athlete-kit.mjs';
const B=makeBody({shZ:.74,hipZ:.31,tail:true}), {Y,H0}=B, S=z=>z<0?'L':'R', LU={L:0,R:.375};

// Jersey over the pads: square shoulders, a flat chest plate, tucked in at the belt.
const T0=3.02, T1=5.4;
B.tube({keys:[[3.02,0,.42,.52],[3.16,0,.455,.56],[3.4,.0,.45,.545],[3.7,.01,.475,.575],[4.0,.02,.52,.66],[4.3,.03,.575,.77,.15],[4.55,.03,.61,.87,.3],[4.78,.02,.605,.95,.35],[4.98,.0,.56,.985,.35],[5.12,-.01,.48,.94,.25],[5.23,-.02,.385,.78,.1],[5.31,-.02,.31,.55],[5.37,-.02,.265,.36],[5.4,-.02,.25,.3]],nu:36,sub:2,part:PART.cloth,uv:(a,v,p)=>[around(a)*.75,(T1-p.y)/(T1-T0)*.46],
  bump:(a,y)=>{ const d=Math.abs(a); return -.03*gauss(d,0,.1)*gauss(y,4.75,.3)+.02*gauss(d,.5,.3)*gauss(y,4.72,.14)-.02*gauss(d,Math.PI,.12)*gauss(y,4.7,.4)+.009*Math.sin(a*8+y*7)*gauss(y,3.5,.35)+.012*Math.sin(d*5-y*10)*gauss(y,4.05,.22); },
  weight:p=>{ const c=sm(3.55,4.15,p.y), sh=.4*sm(.68,1.0,Math.abs(p.z))*sm(4.5,4.85,p.y); return {spine:1-c,chest:c*(1-sh),['sh'+S(p.z)]:c*sh}; }});
// Sleeves: the pad cap over the shoulder, then a short snug sleeve.
for(const z of [-.74,.74]){ const s=Math.sign(z);
  B.tube({cz:z+s*.05,keys:[[4.33,0,.235,.225],[4.31,0,.262,.252],[4.38,0,.268,.258],[4.6,0,.285,.27],[4.78,0,.335,.31],[4.95,0,.38,.345],[5.1,0,.365,.325],[5.21,0,.27,.24],[5.26,0,.12,.1],[5.265,0,.01,.01]],nu:20,sub:1,part:PART.padcap,uv:(a,v,p)=>[around(a)*.75,.48+.12*(5.27-p.y)/.96],bump:(a,y)=>.008*Math.sin(a*6+y*14)*gauss(y,4.55,.15),
    weight:p=>{ const c=.3*sm(4.75,5.15,p.y); return {['sh'+S(z)]:1-c,chest:c}; }});
  B.arm(z,{k:1.1,from:.75,delt:0}); B.hand(z,{part:PART.glove,k:1.02});
  B.tube({cz:z,part:PART.glove,nu:14,sub:1,keys:[[Y.hand-.02,0,.115,.09],[Y.hand+.06,0,.122,.104],[Y.hand+.17,0,.132,.115],[Y.hand+.18,0,.1,.09]],weight:p=>{ const h=1-sm(Y.hand-.02,Y.hand+.12,p.y); return {['hand'+S(z)]:h,['el'+S(z)]:1-h}; }});
  // Tape or a sweatband at the elbow, on some players.
  B.tube({cz:z,part:PART.band,nu:16,sub:1,keys:[[Y.el-.3,.01,.18,.17],[Y.el-.29,.01,.2,.19],[Y.el-.1,.0,.19,.18],[Y.el-.09,0,.16,.15]],weight:()=>({['el'+S(z)]:1})}); }
// Pants: hips and seat, then tight legs over the thigh and knee pads, ending below the knee. A belt.
B.tube({keys:[[2.4,-.05,.25,.4,.2],[2.58,-.07,.34,.53,.2],[2.8,-.045,.4,.575,.15],[2.98,-.01,.435,.565],[3.1,0,.44,.55],[3.14,0,.43,.53]],nu:32,sub:1,part:PART.pants,uv:(a,v,p)=>[around(a)*.75,.62+.03*(3.14-p.y)/.74],bump:(a,y)=>.06*gauss(Math.abs(a),2.55,.42)*gauss(y,2.75,.17),
  weight:p=>{ const l=1-sm(2.62,3.02,p.y), m=Math.min(1,.5+Math.abs(p.z)/.5); return {spine:1-l,['hip'+S(p.z)]:l*m,['hip'+S(-p.z)]:l*(1-m)}; }});
B.tube({keys:[[3.02,0,.4,.5],[3.02,0,.452,.57],[3.11,0,.455,.565],[3.12,0,.4,.5]],nu:32,sub:1,part:PART.dark,weight:()=>({spine:1})});
B.solid(new THREE.BoxGeometry(.05,.1,.16),PART.mask,{spine:1},new THREE.Matrix4().makeTranslation(.455,3.065,0));
for(const z of [-.31,.31]){ const kn=Y.knee;
  B.tube({cz:z,keys:[[1.36,-.01,.18,.17],[1.35,-.01,.208,.198],[1.44,.0,.212,.2],[kn-.08,.015,.215,.2],[kn+.1,.02,.222,.21],[kn+.4,.015,.27,.255],[kn+.75,.0,.325,.3],[2.68,-.02,.36,.31],[2.88,-.02,.35,.255]],nu:22,sub:2,part:PART.pants,uv:(a,v,p)=>[LU[S(z)]+around(a)*.375,.655+.165*Math.min(1,Math.max(0,(2.88-p.y)/1.53))],
    bump:(a,y)=>{ const d=Math.abs(a), pad=(m,s)=>1/(1+Math.pow(Math.abs(d)/m,6))*1/(1+Math.pow(Math.abs(y-s[0])/s[1],6)); return .04*pad(.62,[kn+.03,.17])+.03*pad(.6,[kn+.52,.2])+.02*gauss(d,Math.PI,.7)*gauss(y,kn+.5,.25); },
    weight:p=>{ const h=sm(kn-.16,kn+.16,p.y); return {['knee'+S(z)]:1-h,['hip'+S(z)]:h}; }});
  B.tube({cz:z,keys:[[.24,-.03,.135,.122],[.45,-.03,.137,.124],[.7,-.03,.165,.155],[.95,-.04,.2,.19],[1.15,-.04,.215,.205],[1.38,-.015,.195,.185],[1.5,.0,.17,.16]],nu:18,sub:1,part:PART.cloth,uv:(a,v,p)=>[LU[S(z)]+around(a)*.375,.84+.08*(1.5-p.y)/1.26],bump:(a,y)=>.055*gauss(Math.abs(a),Math.PI,.75)*gauss(y,1.12,.2),weight:p=>{ const a=1-sm(.25,.5,p.y); return {['ankle'+S(z)]:a,['knee'+S(z)]:1-a}; }});
  B.shoe(z,{high:.42,studs:true}); }
// Flag football: loose shorts over bare legs, and a belt for the flags (the app hangs those). Shorts use
// the pants' patch of the texture.
B.tube({keys:[[2.42,-.05,.25,.4,.2],[2.6,-.07,.34,.53,.2],[2.85,-.035,.42,.575,.15],[3.02,-.01,.43,.55,.1],[3.12,0,.42,.52],[3.14,0,.385,.485]],nu:32,sub:1,part:PART.shorts,uv:(a,v,p)=>[around(a)*.75,.62+.03*(3.14-p.y)/.72],bump:(a,y)=>.05*gauss(Math.abs(a),2.55,.4)*gauss(y,2.78,.16),
  weight:p=>{ const l=1-sm(2.62,3.05,p.y), m=Math.min(1,.5+Math.abs(p.z)/.5); return {spine:1-l,['hip'+S(p.z)]:l*m,['hip'+S(-p.z)]:l*(1-m)}; }});
for(const z of [-.31,.31]){ B.leg(z,{k:.98,top:2.5});
  B.tube({cz:z,keys:[[1.94,.03,.31,.295],[1.91,.03,.342,.322],[1.97,.03,.344,.325],[2.12,.02,.34,.32],[2.35,.01,.336,.313],[2.6,-.01,.358,.308],[2.85,-.015,.35,.265]],nu:24,sub:2,part:PART.shorts,uv:(a,v,p)=>[LU[S(z)]+around(a)*.375,.655+.165*Math.min(1,Math.max(0,(2.85-p.y)/.94))],
    bump:(a,y)=>.02*Math.sin(a*5+(z>0?1:2.6)+y*2)*sm(2.6,1.98,y),weight:p=>{ const k=.2*(1-sm(1.88,2.2,p.y)); return {['hip'+S(z)]:1-k,['knee'+S(z)]:k}; }}); }
B.tube({keys:[[3.05,0,.44,.55],[3.05,0,.478,.592],[3.16,0,.478,.592],[3.17,0,.43,.54]],nu:32,sub:1,part:PART.belt,weight:()=>({spine:1})});
B.neck(.2);
B.head({nu:26,nv:18});


/* ---- the helmet ---- */
// A shell whose lower edge follows the angle: open over the face, down past the ears at the jaw, up a
// little at the back of the neck. Above its widest line it is a dome.
const HW={head:1}, C=H0+.42, RX=.455, RZ=.4, TOP=.53, edge=d=>{ const face=1-sm(.92,1.12,d); return (.64-.02*Math.cos(d*3))*face+(1-face)*(-.03+.02*sm(1.4,2.2,d)); };
const shellF=off=>(a,v)=>{ const d=Math.abs(wrap(a)), l=H0+edge(d), y=l+(C+TOP-.004-l)*(1-Math.pow(1-v,1.6)), u=(y-C)/TOP, k=u>0?Math.sqrt(Math.max(0,1-Math.pow(u,2.3))):1-.09*u*u*3-.05*sm(.35,.9,-u), back=.045*gauss(d,Math.PI,.8)*gauss(y,H0+.35,.25), brow=.03*gauss(d,0,.5)*gauss(y,H0+.66,.05);
  return V(-.03+(RX*k+off+back+brow)*Math.cos(a),y+(u>0?off*u:0),(RZ*k+off)*Math.sin(a)); };
const suv=(a,v,p)=>{ const r=p.z>=0, q=(p.x+.55)/1.02, w=(H0+.97-p.y)/1.02; return [r?.77+.2*q:.97-.2*q,(r?.38:.6)+.18*Math.max(0,Math.min(1,w))]; };
// Two halves, so each side has its own patch of the texture.
for(const [a0,a1] of [[0,Math.PI],[-Math.PI,0]]) B.surf({f:shellF(0),a0,a1,nu:22,nv:12,part:PART.shell,uv:(a,v,p)=>suv(a,v,p.clone().setZ((a0<0?-1:1)*Math.max(1e-4,Math.abs(p.z)))),weight:()=>HW});
B.surf({f:shellF(-.03),nu:26,nv:5,part:PART.dark,weight:()=>HW,flip:true}); // the padding inside
{ const rim=[]; for(let i=0;i<44;i++) rim.push(shellF(-.012)(i/44*Math.PI*2,0).toArray()); B.rod(rim,.02,PART.dark,HW,4,true,60); }
// The stripe: a raised band from the brow over the top to the back.
{ const f=shellF(.006), N=26, pts=[]; for(let i=0;i<=N;i++){ const t=i/N, front=t<.5, v=front?t*2:2-t*2; pts.push(f(front?0:Math.PI,Math.min(.999,front?v:.12+.88*v))); }
  B.surf({part:PART.accent,a0:-1,a1:1,nu:4,vs:pts.map((_,i)=>i/N),weight:()=>HW,f:(a,v)=>{ const i=Math.min(N-1e-6,v*N), k=Math.floor(i), p=pts[k].clone().lerp(pts[k+1],i-k); p.z=a*.05; p.y-=a*a*.004; return p; }}); }
for(const s of [-1,1]){ B.ball(-.02,H0+.33,s*.402,.045,.045,.012,PART.dark,HW,10,6); for(const x of [-.16,.08]) B.ball(x,H0+.9-.02,s*.13,.05,.014,.025,PART.dark,HW,8,4); // ear holes, vents
  B.ball(.13,H0+.12,s*.255,.13,.14,.05,PART.dark,HW,10,6); } // jaw pads
// Face mask: bars that wrap from the jaw around the front, and two uprights.
{ const bar=(y,bx,z,x0=.12,r=.02)=>B.rod([[x0,H0+y+.03,-.385],[x0+.17,H0+y+.015,-.37],[bx-.06,H0+y,-z],[bx,H0+y,0],[bx-.06,H0+y,z],[x0+.17,H0+y+.015,.37],[x0,H0+y+.03,.385]],r,PART.mask,HW,5,false,16);
  bar(.27,.56,.22); bar(.13,.585,.21); bar(.0,.55,.19); for(const z of [-.085,.085]) B.rod([[.43,H0+.63,z],[.5,H0+.5,z],[.55,H0+.27,z],[.575,H0+.13,z],[.535,H0-.01,z]],.017,PART.mask,HW,5,false,8);
  for(const s of [-1,1]) B.rod([[.3,H0+.28,s*.368],[.27,H0+.13,s*.376],[.3,H0+.02,s*.362]],.018,PART.mask,HW,6,false,5); }
// Chin strap and cup.
for(const s of [-1,1]) B.rod([[.05,H0+.16,s*.395],[.17,H0+.06,s*.3],[.29,H0+.02,s*.12]],.022,PART.white,HW,5,false,8); B.ball(.305,H0+.02,0,.045,.065,.115,PART.white,HW,10,6);
B.surf({part:PART.visor,a0:-.92,a1:.92,nu:18,nv:4,weight:()=>HW,f:(a,v)=>V(-.03+(.5-.015*v)*Math.cos(a),H0+.36+.29*v,.43*Math.sin(a))});
// The coach: short hair, a ball cap and a headset instead of the helmet.
B.hair(PART.hairShort,()=>.022);
// Hair for flag players, and for the girls' tails and braids below a helmet (as in the basketball model).
B.hair(PART.hairBig,(d,h)=>.022+.115*sm(.3,.72,h)*(1-.25*sm(2,2.8,d))+.01*Math.sin(d*17)*Math.sin(h*47));
{ const H=H0, HT={tail:1}; B.ball(-.36,H+.58,0,.09,.1,.09,PART.hairTail,HT,10,8);
  B.rod([[-.36,H+.6,0],[-.52,H+.55,0],[-.6,H+.3,0],[-.57,H+.02,0],[-.52,H-.22,0]],.1,PART.hairTail,HT,9,false,10); B.ball(-.515,H-.24,0,.085,.17,.085,PART.hairTail,HT,9,6);
  B.ball(-.43,H+.64,0,.15,.155,.165,PART.hairBun,HW,14,10); B.ball(-.5,H+.66,0,.1,.1,.11,PART.hairBun,HW,10,8);
  for(let i=0;i<11;i++){ const y=H+.5-i*.105, t=i/10; B.ball(-.42-.13*Math.sin(Math.PI*Math.min(1,t*1.15))-.05*t,y,(i%2?1:-1)*.028,.082-.028*t,.082,.088-.03*t,PART.hairBraid,HT,9,6); }
  B.ball(-.35,H+.6,0,.085,.125,.125,PART.tie,HW,12,8); }
B.surf({part:PART.cap,nu:24,nv:6,weight:()=>HW,f:(a,v)=>{ const u=v*.998, k=Math.sqrt(1-Math.pow(u,2.4)); return V(-.035+.362*k*Math.cos(a),H0+.6+.3*u,.305*k*Math.sin(a)); }});
B.surf({part:PART.cap,nu:14,nv:4,a0:-1.05,a1:1.05,weight:()=>HW,f:(a,v)=>V(-.035+(.34+.27*v*Math.cos(a*1.2))*Math.cos(a*.85),H0+.615-.045*v*v,.3*Math.sin(a*.95)*(1-.05*v))});
B.rod([[-.03,H0+.36,-.33],[-.03,H0+.7,-.33],[-.03,H0+.935,0],[-.03,H0+.7,.33],[-.03,H0+.36,.33]],.02,PART.headset,HW,5,false,14); B.ball(-.03,H0+.36,.31,.09,.1,.045,PART.headset,HW,10,6); B.ball(-.03,H0+.36,-.31,.09,.1,.045,PART.headset,HW,10,6);
B.rod([[.02,H0+.33,.34],[.2,H0+.2,.33],[.34,H0+.15,.16]],.014,PART.headset,HW,5,false,6); B.ball(.345,H0+.15,.13,.03,.03,.045,PART.headset,HW,6,5);
B.save(process.argv[2]||'athlete-football.glb','athlete-football');
