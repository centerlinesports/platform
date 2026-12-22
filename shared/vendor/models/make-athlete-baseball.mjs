// Makes athlete-baseball.glb, the Lifelike baseball and softball player (shared/planner/athlete3d.js,
// baseball/src/scene3d.js): our own model, drawn in code with athlete-kit.mjs, in no team's or maker's
// design. One mesh holds every piece; the app leaves out what a player does not wear:
//   everyone   a button-up jersey with loose short sleeves, belted pants (long, or to the knee with
//              high socks), cleats, hands with fingers, a face and hair
//   fielders   a cap (or a visor), a leather glove with webbing and laces on the left hand
//   catchers   a hockey-style mask, chest protector, shin guards and a round mitt
//   batters    a helmet with ear flaps (and a face cage), batting gloves, an elbow guard
//
// Texture layout (the app paints a 1024 × 1024 canvas, baseball/src/scene3d.js bs3Paint):
//   jersey  u 0-.75  v 0-.46   (.375 is the middle of the back, the seam and buttons are at the front)
//   sleeves u 0-.75  v .48-.60 (both arms; the shoulder at the top, the hem at the bottom)
//   pants   u 0-.75  v .62-.86 (left leg 0-.375, right .375-.75; the outside seams at .28 and .47)
//   socks   u 0-.75  v .88-.96
//   face    u .77-.97 v .02-.34 (front half of the head, .87 is the nose)
//   cap     u .77-.97 v .38-.56 (the front of the cap and of the batting helmet, .87 is the middle)
//   white corner (.985, .985) for every plain part
import * as THREE from 'three';
import { makeBody, PART, sm, gauss, wrap, around, V } from './athlete-kit.mjs';
const SZ=.63, HZ=.31, B=makeBody({shZ:SZ,hipZ:HZ,tail:true}), {Y,H0}=B, S=z=>z<0?'L':'R', LU={L:0,R:.375}, HW={head:1};

/* ---- the jersey: loose, bloused over the belt ---- */
const T0=3.0, T1=5.3, torsoK=[[3.0,0,.40,.50],[3.1,0,.445,.555],[3.24,.0,.468,.58],[3.45,.0,.455,.56],[3.7,.005,.445,.555],[3.95,.01,.455,.585],[4.2,.015,.475,.625],[4.42,.015,.482,.65],[4.62,.0,.462,.665],[4.82,-.015,.425,.685],[4.98,-.025,.375,.69],[5.09,-.03,.315,.64],[5.17,-.03,.262,.49],[5.24,-.03,.225,.33],[5.3,-.03,.2,.225]];
const torsoB=(a,y)=>{ const d=Math.abs(a); return .03*gauss(d,.45,.32)*gauss(y,4.5,.18)+.022*gauss(d,2.6,.35)*gauss(y,4.65,.22)-.018*gauss(d,Math.PI,.14)*gauss(y,4.2,.6)
  +.014*Math.sin(a*7+y*7)*gauss(y,3.4,.25)+.009*Math.sin(a*11-y*9)*gauss(y,3.8,.35)+.012*Math.sin(d*5-y*11)*gauss(y,4.15,.2); };
const torsoW=p=>{ const c=sm(3.55,4.15,p.y), sh=.5*sm(.44,.7,Math.abs(p.z))*sm(4.45,4.85,p.y), n=.6*sm(5.12,5.32,p.y); return {spine:1-c,chest:c*(1-sh)*(1-n),['sh'+S(p.z)]:c*sh*(1-n),neck:c*n}; };
B.tube({keys:torsoK,nu:36,sub:2,part:PART.cloth,uv:(a,v,p)=>[around(a)*.75,(T1-p.y)/(T1-T0)*.46],bump:torsoB,weight:torsoW});
B.neck(.185);
for(const z of [-SZ,SZ]){ const s=Math.sign(z);
  B.arm(z,{k:.98,from:.62,delt:0}); B.hand(z,{part:z<0?PART.handL:PART.glove,k:1.02});
  // Closed hands, for the bat: it runs along x at .28 below the wrist and .11 in front of the palm.
  { const S1=S(z), W={['hand'+S1]:1}, y=Y.hand, f=PART['fist'+S1], q=(x,dy,dz)=>[x,y-dy,z-s*dz];
    B.tube({cz:z,nu:12,sub:1,part:f,weight:()=>W,cap0:true,keys:[[y-.4,.0,.15,.05,.4],[y-.35,.0,.175,.07,.4],[y-.2,.005,.172,.078,.4],[y-.06,.0,.125,.08,.4],[y+.04,0,.1,.08,.4]]});
    for(const [i,x] of [-.125,-.042,.042,.122].entries()) B.rod([q(x,.34,-.01),q(x,.415,.05),q(x,.405,.15),q(x,.31,.2),q(x,.21,.19),q(x,.17,.13)],.043-(i===0||i===3?.003:0),f,W,7,false,12);
    B.rod([q(.11,.1,.03),q(.17,.19,.1),q(.1,.26,.2),q(.0,.28,.235)],.043,f,W,7,false,8); B.ball(.0,y-.28,z-s*.235,.043,.043,.043,f,W,8,5); }
  // Sleeves: wide at the hem, to just above the elbow.
  B.tube({cz:z,keys:[[4.31,0,.215,.205],[4.25,0,.232,.222],[4.22,0,.286,.27],[4.3,0,.29,.272],[4.5,0,.286,.266],[4.72,0,.288,.266],[4.86,-.008,.276,.244],[4.98,-.018,.235,.21],[5.05,-.024,.18,.165],[5.09,-.026,.115,.105],[5.108,-.026,.05,.045]],cap1:true,nu:22,sub:1,part:PART.sleeve,uv:(a,v,p)=>[around(a)*.75,.48+.12*Math.max(0,Math.min(1,(5.12-p.y)/.9))],
    bump:(a,y)=>.012*Math.sin(a*5+y*13+s)*gauss(y,4.45,.18)+.02*gauss(wrap(a-s*Math.PI/2),0,.9)*gauss(y,4.88,.13),weight:p=>{ const c=.45*sm(4.85,5.1,p.y), e=.18*(1-sm(4.2,4.5,p.y)); return {['sh'+S(z)]:1-c-e,chest:c,['el'+S(z)]:e}; }});
  // Wristbands.
  B.tube({cz:z,part:PART.band,nu:14,sub:1,keys:[[Y.hand+.08,0,.1,.09],[Y.hand+.09,0,.127,.11],[Y.hand+.25,0,.137,.122],[Y.hand+.26,0,.1,.09]],weight:()=>({['el'+S(z)]:1})}); }
// The lead arm's elbow guard, for batters: a hard shell on the outside with two straps.
B.surf({part:PART.guard,a0:-Math.PI/2-1.25,a1:-Math.PI/2+1.25,nu:12,nv:8,weight:p=>{ const e=1-sm(Y.el-.1,Y.el+.1,p.y); return {elL:e,shL:1-e}; },f:(a,v)=>{ const y=Y.el-.26+.56*v, e=(1-Math.pow(Math.abs(wrap(a+Math.PI/2))/1.26,6))*(1-Math.pow(Math.abs(v*2-1),8)), r=.165+.075*e+.012*Math.cos(v*22)*e; return V(r*Math.cos(a),y,-SZ+r*Math.sin(a)); }});
for(const y of [-.14,.16]) B.tube({cz:-SZ,part:PART.guard,nu:12,sub:1,keys:[[Y.el+y-.03,0,.15,.15],[Y.el+y-.025,0,.2,.188],[Y.el+y+.025,0,.202,.19],[Y.el+y+.03,0,.15,.15]],weight:()=>({[y<0?'elL':'shL']:1})});

/* ---- belt, pants, socks, cleats ---- */
B.tube({keys:[[2.4,-.05,.25,.4,.2],[2.58,-.075,.35,.54,.2],[2.82,-.045,.415,.58,.15],[2.98,-.01,.43,.565,.05],[3.1,0,.425,.535],[3.13,0,.4,.5]],nu:36,sub:1,part:PART.pants,uv:(a,v,p)=>[around(a)*.75,.62+.035*(3.13-p.y)/.73],bump:(a,y)=>.055*gauss(Math.abs(a),2.55,.42)*gauss(y,2.76,.17),
  weight:p=>{ const l=1-sm(2.62,3.02,p.y), m=Math.min(1,.5+Math.abs(p.z)/.5); return {spine:1-l,['hip'+S(p.z)]:l*m,['hip'+S(-p.z)]:l*(1-m)}; }});
B.tube({keys:[[3.0,0,.4,.5],[3.0,0,.45,.578],[3.1,0,.46,.58],[3.11,0,.4,.5]],nu:32,sub:1,part:PART.belt,weight:()=>({spine:1})}); B.solid(new THREE.BoxGeometry(.04,.12,.17),PART.buckle,{spine:1},new THREE.Matrix4().makeTranslation(.468,3.05,0));
const pv=y=>.655+.205*Math.min(1,Math.max(0,(2.88-y)/2.58)), folds=(a,y,s)=>.012*Math.sin(a*4+y*9+s)*(gauss(y,1.95,.3)+gauss(y,1.5,.2))+.03*gauss(Math.abs(a),0,.55)*gauss(y,Y.knee+.04,.13)+.02*gauss(Math.abs(a),Math.PI,.8)*gauss(y,2.2,.3);
for(const z of [-HZ,HZ]){ const s=Math.sign(z), kn=Y.knee;
  B.tube({cz:z,keys:[[1.29,-.02,.17,.165],[1.24,-.02,.212,.202],[1.32,-.02,.222,.212],[1.42,-.005,.24,.226],[kn,.01,.248,.234],[kn+.18,.012,.256,.24],[kn+.4,.01,.285,.268],[kn+.72,.0,.33,.305],[2.68,-.02,.365,.315],[2.88,-.02,.355,.26]],nu:24,sub:2,part:PART.pants,uv:(a,v,p)=>[LU[S(z)]+around(a)*.375,pv(p.y)],bump:(a,y)=>folds(a,y,s),
    weight:p=>{ const h=sm(kn-.17,kn+.17,p.y); return {['knee'+S(z)]:1-h,['hip'+S(z)]:h}; }});
  // Long bottoms down to the shoe, bunched a little on the laces.
  B.tube({cz:z,keys:[[.33,-.03,.17,.15],[.28,-.03,.225,.2],[.38,-.025,.226,.2],[.5,-.03,.213,.194],[.75,-.035,.222,.208],[1.02,-.04,.24,.226],[1.24,-.028,.243,.23],[1.36,-.014,.243,.23]],nu:22,sub:2,part:PART.cuff,uv:(a,v,p)=>[LU[S(z)]+around(a)*.375,pv(p.y)],bump:(a,y)=>.02*Math.sin(y*32+a*2)*gauss(y,.44,.1)+.03*gauss(Math.abs(a),Math.PI,.75)*gauss(y,1.1,.2)+.03*gauss(a,0,.5)*gauss(y,.34,.05),
    weight:p=>{ const k=.35*(1-sm(.3,.5,p.y)); return {['knee'+S(z)]:1-k,['ankle'+S(z)]:k}; }});
  B.tube({cz:z,keys:[[.24,-.03,.135,.122],[.45,-.03,.137,.124],[.7,-.03,.162,.152],[.95,-.04,.198,.188],[1.15,-.04,.212,.202],[1.38,-.015,.195,.185],[1.46,.0,.17,.16]],nu:18,sub:1,part:PART.sock,uv:(a,v,p)=>[LU[S(z)]+around(a)*.375,.88+.08*(1.46-p.y)/1.22],bump:(a,y)=>.055*gauss(Math.abs(a),Math.PI,.75)*gauss(y,1.12,.2),weight:p=>{ const a=1-sm(.25,.5,p.y); return {['ankle'+S(z)]:a,['knee'+S(z)]:1-a}; }});
  B.shoe(z,{high:.44,studs:true});
  /* catcher's shin guards: a hard shell with ribs, a three-part knee cap, a flap over the shoe, straps behind */
  const W={['knee'+S(z)]:1}, shell=(y0,y1,r0,r1,out,wt,ribs)=>B.surf({part:PART.shin,a0:-1.5,a1:1.5,nu:14,nv:10,weight:wt||(()=>W),f:(a,v)=>{ const y=y0+(y1-y0)*v, e=Math.sqrt(Math.max(0,1-Math.pow(Math.abs(a)/1.52,8)))*Math.pow(Math.max(0,1-Math.pow(Math.abs(v*2-1),10)),.5), r=r0+(r1-r0)*v+out*e+(ribs?.022*Math.pow(Math.max(0,Math.cos(a*4)),2)*e:0); return V(-.02+r*Math.cos(a),y,z+r*.95*Math.sin(a)); }});
  shell(.42,1.3,.19,.24,.075,null,true); shell(1.24,1.5,.245,.25,.095); shell(1.46,1.74,.25,.25,.115,()=>({['knee'+S(z)]:.6,['hip'+S(z)]:.4})); shell(1.7,1.98,.25,.27,.085,()=>({['knee'+S(z)]:.25,['hip'+S(z)]:.75}));
  B.ball(.24,.36,z,.2,.1,.17,PART.shin,{['ankle'+S(z)]:1},12,7);
  for(const y of [.62,.9,1.15]) B.tube({cz:z,part:PART.strap,nu:16,sub:1,keys:[[y-.03,-.03,.2,.19],[y-.025,-.04,.262,.244],[y+.025,-.04,.262,.244],[y+.03,-.03,.2,.19]],weight:()=>W}); }

/* ---- the fielder's glove and the catcher's mitt, on the left hand ---- */
// The hand hangs down with the palm toward the body (+z here) and the thumb forward (+x).
{ const W={handL:1}, y=Y.hand, z=-SZ, P=(x,dy,dz)=>[x,y-dy,z+dz];
  const m=PART.mitt; B.ball(0,y-.3,z-.055,.25,.3,.085,m,W,16,10); B.ball(.1,y-.2,z+.045,.17,.17,.075,m,W,12,8); B.ball(-.13,y-.22,z+.045,.13,.2,.075,m,W,12,8); // back, thumb pad, heel pad
  B.tube({cz:z,part:m,nu:16,sub:1,keys:[[y-.12,.0,.17,.13],[y-.08,.0,.2,.15],[y+.02,.0,.175,.14],[y+.05,.0,.13,.1]],weight:()=>W}); // the wrist strap
  // Four fingers that fan out and curl over the pocket, and a stout thumb.
  [[-.2,-.34,.72,.078],[-.085,-.16,.86,.08],[.045,.03,.9,.08],[.165,.2,.84,.078]].forEach(([x0,x1,L,r])=>{ B.rod([P(x0,.3,-.075),P(x0+(x1-x0)*.5,.3+(L-.3)*.5,-.085),P(x1*.97,L-.08,-.02),P(x1,L,.06)],r,m,W,8,false,8); B.ball(x1,y-L,z+.06,r,r,r,m,W,10,7); });
  B.rod([P(.17,.14,.0),P(.32,.28,.02),P(.42,.48,.075),P(.42,.64,.15)],.088,m,W,8,false,8); B.ball(.42,y-.64,z+.15,.088,.088,.088,m,W,10,7);
  // The pocket, and the web between finger and thumb: a laced lattice.
  B.surf({part:m,nu:14,nv:5,weight:()=>W,f:(a,v)=>{ const r=.02+.98*v; return V(.02+.27*r*Math.cos(a),y-.45+.3*r*Math.sin(a),z-.03+.07*r*r); }});
  B.surf({part:m,nu:14,nv:5,flip:true,weight:()=>W,f:(a,v)=>{ const r=.02+.98*v; return V(.02+.27*r*Math.cos(a),y-.45+.3*r*Math.sin(a),z-.045+.07*r*r); }});
  const web=[[.21,.5,.0],[.24,.62,.0],[.24,.74,.02],[.22,.84,.05]], th=[[.36,.4,.05],[.41,.5,.09],[.43,.58,.12],[.43,.66,.15]];
  for(let i=0;i<4;i++) B.rod([P(...web[i]),P((web[i][0]+th[i][0])/2+.02,(web[i][1]+th[i][1])/2+.03,(web[i][2]+th[i][2])/2-.03),P(...th[i])],.034,m,W,6,false,5);
  for(const k of [.33,.66]) B.rod(web.map((w,i)=>P(w[0]+(th[i][0]-w[0])*k,w[1]+(th[i][1]-w[1])*k+.02,w[2]+(th[i][2]-w[2])*k-.02)),.03,m,W,6,false,6);
  B.rod([P(-.33,.66,.02),P(-.16,.79,.0),P(.03,.83,.0),P(.2,.78,.0),P(.3,.72,.03)],.016,PART.lace,W,5,false,14); B.rod([P(-.21,.2,.12),P(-.05,.12,.11),P(.12,.13,.11),P(.24,.2,.1)],.015,PART.lace,W,5,false,10);
  // The catcher's mitt: a thick round rim, a deep pocket, a wide web.
  const c=PART.cmitt, cx=.06, cy=y-.44; B.solid(new THREE.TorusGeometry(.33,.125,10,26),c,W,new THREE.Matrix4().compose(V(cx,cy,z+.04),new THREE.Quaternion(),V(1,1.06,.95)));
  B.ball(cx,cy,z-.05,.36,.39,.09,c,W,18,10); B.tube({cz:z,part:c,nu:16,sub:1,keys:[[y-.14,.0,.2,.14],[y-.06,.0,.21,.15],[y+.04,.0,.18,.14],[y+.06,.0,.12,.1]],weight:()=>W});
  B.rod([P(.3,.62,.13),P(.46,.62,.07),P(.52,.76,.08),P(.42,.9,.1),P(.24,.86,.13)],.05,c,W,7,false,12); B.rod([P(.3,.64,.1),P(.4,.76,.08),P(.46,.84,.09)],.03,c,W,6,false,5);
  const rim=[]; for(let i=0;i<30;i++){ const a=i/30*Math.PI*2; rim.push([cx+.33*Math.cos(a),cy+.35*Math.sin(a),z+.165]); } B.rod(rim,.016,PART.lace,W,5,true,40); }

/* ---- the catcher's chest protector: ribbed pads, sealed to the jersey at its edges ---- */
{ const tf=B.rings(torsoK,{bump:torsoB}), y2v=y=>{ let lo=0,hi=1; for(let i=0;i<24;i++){ const m=(lo+hi)/2; if(tf(0,m).y<y) lo=m; else hi=m; } return lo; }, y0=3.02,y1=5.12, half=y=>1.32-.42*sm(4.55,5.05,y);
  B.surf({part:PART.chestpad,a0:-1,a1:1,nu:26,nv:36,weight:torsoW,f:(q,v)=>{ const y=y0+(y1-y0)*Math.min(1,Math.max(0,v)), aa=q*half(y), p=tf(aa,y2v(y)), e=Math.pow(Math.max(0,1-Math.pow(Math.abs(q),7)),.5)*Math.pow(Math.max(0,1-Math.pow(Math.abs(v*2-1),14)),.5);
      const row=Math.pow(Math.abs(Math.sin((y-y0)*Math.PI/.262)),.35), col=1-.85*(gauss(Math.abs(aa),.4,.035)), o=e*(.07+.07*row*col); return V(p.x+o*Math.cos(aa),p.y,p.z+o*Math.sin(aa)); }});
  for(const s of [-1,1]){ const band=[]; for(let i=0;i<=8;i++){ const y=4.98-i*.14, a=Math.PI-s*(.95-i*.115), p=tf(a,y2v(y)); band.push([p.x+.012*Math.cos(a),p.y,p.z+.012*Math.sin(a)]); } // the harness, crossed on the back
    for(const dy of [-.022,.022]) B.rod(band.map(q=>[q[0],q[1]+dy,q[2]]),.024,PART.strap,p=>torsoW(V(0,p,0)),5,false,16);
    const side=[]; for(let i=0;i<=8;i++){ const a=s*(1.25+i*.2), p=tf(a,y2v(3.86)); side.push([p.x+.014*Math.cos(a),3.86,p.z+.014*Math.sin(a)]); } B.rod(side,.03,PART.strap,p=>torsoW(V(0,p,0)),5,false,16); } }

/* ---- head, hair, cap and visor ---- */
B.head({nu:32,nv:22});
B.hair(PART.hairShort,()=>.02);
B.hair(PART.hairBig,(d,h)=>.02+.05*sm(1.0,1.6,d)*(1-sm(.5,.62,h))+.006*Math.sin(d*17)*Math.sin(h*47),d=>.6-.38*sm(1.0,1.4,d)-.24*sm(1.6,2.4,d)); // longer hair that shows below the cap
{ const H=H0, HT={tail:1}; B.ball(-.36,H+.5,0,.09,.1,.09,PART.hairTail,HT,10,8);
  B.rod([[-.36,H+.52,0],[-.5,H+.48,0],[-.58,H+.26,0],[-.565,H+.0,0],[-.52,H-.26,0]],.1,PART.hairTail,HT,9,false,12); B.ball(-.515,H-.28,0,.085,.18,.085,PART.hairTail,HT,9,6);
  for(let i=0;i<11;i++){ const yy=H+.46-i*.105, t=i/10; B.ball(-.42-.13*Math.sin(Math.PI*Math.min(1,t*1.15))-.05*t,yy,(i%2?1:-1)*.028,.082-.028*t,.082,.088-.03*t,PART.hairBraid,HT,9,6); }
  B.ball(-.43,H+.44,0,.14,.145,.155,PART.hairBun,HW,14,10); B.ball(-.35,H+.51,0,.085,.115,.115,PART.tie,HW,12,8); }
const uvCap=(a,h)=>[.87-Math.max(-.099,Math.min(.099,wrap(a)/1.15*.1)),.56-.18*Math.max(0,Math.min(1,h))];
// The cap: six panels, high in front, down to the hairline behind.
const capF=(o=0)=>(a,v)=>{ const d=Math.abs(wrap(a)), lo=.585-.13*sm(.9,2.4,d), h=lo+(.955-lo)*Math.sin(Math.min(1,v)*Math.PI/2), u=sm(0,1,v), k=Math.pow(Math.max(0,1-Math.pow(v,2.6)),.5), fr=.035*gauss(d,0,.75)*gauss(v,.45,.3), seam=-.006*Math.pow(Math.max(0,Math.cos(wrap(a)*6/2*2)),24);
  return V(-.035+((.366+o)*k+fr+seam)*Math.cos(a),H0+h,((.312+o)*k+fr*.5+seam)*Math.sin(a)); };
B.surf({part:PART.cap,nu:36,nv:12,weight:()=>HW,f:(a,v)=>capF()(a,v*.997),uv:(a,v)=>uvCap(a,v*1.15)});
B.ball(-.035,H0+.956,0,.035,.02,.035,PART.button,HW,8,5);
// A curved bill, seen from above and below. r: how far it starts from the middle of the head, w its half width.
function bill(part,y,r,w,L,drop,thick=.022){ const f=o=>(a,v)=>{ const c=Math.cos(a), t=Math.pow(Math.max(0,c),.55), x=-.035+Math.sqrt(Math.max(0,1-Math.pow(Math.sin(a)*w/(w+.06),2)))*r+L*v*t; return V(x,H0+y-.03*v-drop*Math.pow(Math.sin(a),2)+o,w*Math.sin(a)*(1-.04*v)); };
  B.surf({part,a0:-Math.PI/2,a1:Math.PI/2,nu:20,nv:6,weight:()=>HW,f:f(thick/2)}); B.surf({part,a0:-Math.PI/2,a1:Math.PI/2,nu:20,nv:6,flip:true,weight:()=>HW,f:f(-thick/2)});
  const e=[]; for(let i=0;i<=16;i++) e.push(f(0)(-Math.PI/2+Math.PI*i/16,1).toArray()); B.rod(e,thick*.62,part,HW,5,false,24); }
bill(PART.bill,.612,.345,.29,.33,.085);
B.tube({part:PART.visorcap,nu:32,sub:1,weight:()=>HW,keys:[[.56,-.03,.33,.28],[.56,-.035,.366,.312],[.7,-.04,.366,.308],[.7,-.04,.32,.27]].map(q=>[H0+q[0],...q.slice(1)])});

/* ---- the batting helmet: ear flaps both sides, a bill, and a cage that softball players wear ---- */
const C=H0+.45, shell=(edge,RX,RZ,TOP)=>(o=0)=>(a,v)=>{ const d=Math.abs(wrap(a)), l=H0+edge(d), y=l+(C+TOP-.004-l)*(1-Math.pow(1-v,1.6)), u=(y-C)/TOP, k=u>0?Math.sqrt(Math.max(0,1-Math.pow(u,2.3))):1-.07*sm(.25,.95,-u);
  return V(-.035+(RX*k+o)*Math.cos(a),y+(u>0?o*u:0),(RZ*k+o)*Math.sin(a)); };
{ const f=shell(d=>.6-.5*sm(1.02,1.2,d)*(1-sm(1.95,2.2,d))-.3*sm(1.95,2.2,d)-.02*Math.cos(d*2),.44,.395,.52);
  B.surf({part:PART.shell,nu:44,nv:14,weight:()=>HW,f:f(),uv:(a,v)=>uvCap(a,v*1.7)}); B.surf({part:PART.dark,nu:36,nv:7,flip:true,weight:()=>HW,f:f(-.03)}); const rim=[]; for(let i=0;i<48;i++) rim.push(f(-.014)(i/48*Math.PI*2,0).toArray()); B.rod(rim,.018,PART.dark,HW,4,true,70);
  for(const s of [-1,1]){ B.ball(-.045,H0+.3,s*.388,.05,.05,.014,PART.dark,HW,10,6); for(const x of [-.2,-.02,.16]) B.ball(x,H0+.9-Math.abs(x+.03)*.16,s*.17,.06,.012,.022,PART.dark,HW,8,4); }
  bill(PART.hbill,.64,.42,.33,.25,.07,.03);
  const bar=(y,bx,z)=>B.rod([[.1,H0+y+.05,-.4],[.27,H0+y+.03,-.37],[bx-.08,H0+y,-z],[bx,H0+y,0],[bx-.08,H0+y,z],[.27,H0+y+.03,.37],[.1,H0+y+.05,.4]],.017,PART.mask,HW,5,false,18);
  bar(.52,.54,.23); bar(.29,.575,.22); bar(.12,.57,.21); bar(-.03,.51,.17); for(const z of [-.12,.12]) B.rod([[.51,H0+.52,z],[.555,H0+.29,z],[.55,H0+.12,z],[.49,H0-.03,z]],.015,PART.mask,HW,5,false,8); }

/* ---- the catcher's mask: a hockey-style shell with a chin guard and a wire cage ---- */
{ const f=shell(d=>.66*(1-sm(.8,1.02,d))-.05*sm(.8,1.02,d)+.1*sm(1.6,2.3,d),.45,.405,.52), W=()=>HW;
  B.surf({part:PART.cshell,nu:40,nv:12,weight:W,f:f()}); B.surf({part:PART.dark,nu:32,nv:6,flip:true,weight:W,f:f(-.03)});
  B.surf({part:PART.cshell,a0:-1.25,a1:1.25,nu:20,nv:6,weight:W,f:(a,v)=>{ const e=1-Math.pow(Math.abs(v*2-1),6)*.25; return V(-.035+(.42+.13*Math.pow(Math.max(0,Math.cos(a)),2))*e*Math.cos(a)-.05*(1-v),H0-.14+.26*v+.05*Math.pow(Math.sin(a),4),.39*e*Math.sin(a)); }}); // the chin
  B.surf({part:PART.dark,a0:-1.25,a1:1.25,nu:16,nv:3,flip:true,weight:W,f:(a,v)=>V(-.035+(.38+.13*Math.pow(Math.max(0,Math.cos(a)),2))*Math.cos(a)-.05*(1-v),H0-.13+.24*v+.05*Math.pow(Math.sin(a),4),.36*Math.sin(a))});
  const c=PART.cmask, bar=(y,bx,z)=>B.rod([[.2,H0+y,-.36],[bx-.1,H0+y,-z],[bx,H0+y,0],[bx-.1,H0+y,z],[.2,H0+y,.36]],.017,c,HW,5,false,16); bar(.66,.46,.25); bar(.5,.545,.25); bar(.34,.575,.25); bar(.21,.575,.24); bar(.1,.55,.22);
  for(const z of [-.2,-.075,.075,.2]) B.rod([[.45-.4*z*z,H0+.68,z],[.53-z*z,H0+.5,z],[.565-1.3*z*z,H0+.34,z],[.54-z*z,H0+.09,z]],.014,c,HW,5,false,8);
  const frame=[]; for(let i=0;i<28;i++){ const t=i/28*Math.PI*2, z=.33*Math.cos(t), y=.385+.3*Math.sin(t); frame.push([.21+.3*Math.sqrt(Math.max(0,1-Math.pow(z/.36,2))),H0+y,z]); } B.rod(frame,.026,c,HW,6,true,48);
  B.surf({part:PART.accent,a0:-1,a1:1,nu:4,nv:24,weight:W,f:(a,v)=>{ const g=f(.007), t=.02+v*.96, fr=t<.5, p=g(fr?0:Math.PI,Math.min(.999,fr?t*2:2-t*2)); p.z=a*.055; return p; }}); }
B.save(process.argv[2]||'athlete-baseball.glb','athlete-baseball');
