// Makes athlete-basketball.glb, the Lifelike basketball player (shared/planner/athlete3d.js,
// basketball/src/scene3d.js): our own model, drawn in code with athlete-kit.mjs. A bare-armed body whose
// tank-top jersey is painted on the texture (the armholes and neckline are paint), loose shorts, crew
// socks, high-tops, hands with fingers, a face, and the heads of hair the app picks from.
//
// Texture layout (the app paints a 1024 × 1024 canvas, basketball/src/scene3d.js bb3Paint):
//   torso   u 0-.75  v 0-.50   (.375 is the middle of the back, the seam is at the front)
//   shorts  u 0-.75  v .52-.80 (left leg 0-.375, right .375-.75)
//   socks   u 0-.75  v .82-.90
//   face    u .77-.97 v .02-.34 (front half of the head, .87 is the nose)
//   white corner (.985, .985) for every plain part
import { makeBody, PART, HIP, sm, gauss, wrap, around } from './athlete-kit.mjs';
const B=makeBody({shZ:.61,hipZ:.3}), {Y}=B, S=z=>z<0?'L':'R';

const T0=2.95, T1=5.29, torsoK=[[2.95,0,.40,.50],[3.15,0,.385,.485],[3.4,.0,.38,.47],[3.65,.005,.395,.49],[3.9,.01,.42,.54],[4.15,.015,.445,.59],[4.4,.015,.455,.625],[4.62,.0,.435,.635],[4.82,-.015,.4,.66],[4.98,-.025,.345,.665],[5.09,-.03,.285,.61],[5.17,-.03,.24,.44],[5.23,-.03,.21,.3],[5.29,-.03,.19,.215]];
B.tube({keys:torsoK,nu:40,sub:2,part:PART.cloth,uv:(a,v,p)=>[around(a)*.75,(T1-p.y)/(T1-T0)*.5],
  bump:(a,y)=>{ const d=Math.abs(a); return .035*gauss(d,.42,.3)*gauss(y,4.5,.16)+.03*gauss(d,2.6,.35)*gauss(y,4.65,.22)-.02*gauss(d,Math.PI,.14)*gauss(y,4.2,.6)-.012*gauss(d,0,.12)*gauss(y,4.45,.25)
    +.02*sm(3.7,3.2,y)*(1-sm(3.2,3.0,y))+.010*Math.sin(a*7+y*6)*gauss(y,3.45,.3)+.006*Math.sin(a*11-y*9)*gauss(y,3.8,.35); },
  weight:p=>{ const c=sm(3.55,4.15,p.y), sh=.5*sm(.42,.68,Math.abs(p.z))*sm(4.45,4.85,p.y), n=.6*sm(5.12,5.32,p.y); return {spine:(1-c),chest:c*(1-sh)*(1-n),['sh'+S(p.z)]:c*sh*(1-n),neck:c*n}; }});
B.neck(.18);
for(const z of [-.61,.61]){ B.arm(z,{k:.94}); B.hand(z,{k:.98}); }
// Shorts: a waistband and hips, then two loose legs to just above the knee with a flared hem.
const LU={L:0,R:.375};
B.tube({keys:[[2.42,-.05,.25,.4,.2],[2.6,-.07,.34,.53,.2],[2.85,-.035,.42,.575,.15],[3.02,-.01,.43,.55,.1],[3.16,0,.415,.52],[3.22,0,.41,.51],[3.24,0,.385,.485]],nu:36,sub:1,part:PART.cloth,uv:(a,v,p)=>[around(a)*.75,.52+.05*(3.24-p.y)/.74],bump:(a,y)=>.05*gauss(Math.abs(a),2.55,.4)*gauss(y,2.78,.16)+.008*Math.sin(a*14)*sm(3.1,2.8,y),
  weight:p=>{ const l=1-sm(2.62,3.05,p.y), m=Math.min(1,.5+Math.abs(p.z)/.5); return {spine:1-l,['hip'+S(p.z)]:l*m,['hip'+S(-p.z)]:l*(1-m)}; }});
for(const z of [-.3,.3]) B.tube({cz:z,keys:[[1.9,.03,.315,.3],[1.87,.03,.35,.33],[1.93,.03,.352,.332],[2.1,.02,.345,.325],[2.35,.01,.338,.315],[2.6,-.01,.36,.31],[2.85,-.015,.35,.265]],nu:26,sub:2,part:PART.cloth,uv:(a,v,p)=>[LU[S(z)]+around(a)*.375,.58+.22*Math.min(1,Math.max(0,(2.85-p.y)/.98))],
  bump:(a,y)=>.022*Math.sin(a*5+(z>0?1:2.6)+y*2)*sm(2.6,1.95,y)+.012*Math.sin(a*9-y*4)*sm(2.7,2.1,y),
  weight:p=>{ const k=.22*(1-sm(1.85,2.2,p.y)); return {['hip'+S(z)]:1-k,['knee'+S(z)]:k}; }});
for(const z of [-.3,.3]){ B.leg(z,{k:.98,top:2.5});
  B.tube({cz:z,keys:[[.34,-.03,.135,.122],[.5,-.03,.136,.124],[.68,-.03,.16,.15],[.86,-.035,.185,.176],[.98,-.04,.206,.196],[1.0,-.04,.18,.17]],nu:18,sub:1,part:PART.sock,uv:(a,v)=>[LU[S(z)]+around(a)*.375,.9-.08*v],bump:(a,y)=>.05*gauss(Math.abs(a),Math.PI,.75)*gauss(y,1.12,.2),weight:p=>{ const a=1-sm(.25,.5,p.y); return {['ankle'+S(z)]:a,['knee'+S(z)]:1-a}; }});
  B.shoe(z,{high:.56}); }
B.head();

// Hair: a short crop, a high round afro or curls, a pulled-back style with a ponytail; and a headband.
B.hair(PART.hairShort,()=>.028);
B.hair(PART.hairBig,(d,h)=>.022+.115*sm(.3,.72,h)*(1-.25*sm(2,2.8,d))+.01*Math.sin(d*17)*Math.sin(h*47));
{ const W={head:1}, H=B.H0; B.ball(-.36,H+.58,0,.09,.1,.09,PART.hairTail,W,10,8);
  B.rod([[-.36,H+.6,0],[-.52,H+.55,0],[-.6,H+.3,0],[-.57,H+.02,0],[-.52,H-.22,0]],.1,PART.hairTail,y=>({head:sm(H-.3,H+.4,y),neck:.5*(1-sm(H-.3,H+.4,y)),chest:.5*(1-sm(H-.3,H+.4,y))}),9,false,10); B.ball(-.515,H-.24,0,.085,.17,.085,PART.hairTail,{neck:.5,chest:.5},9,6);
  // Women's styles, each over the short crop pulled back: a bun, a long braid, a natural puff. And the hair tie.
  B.ball(-.43,H+.64,0,.15,.155,.165,PART.hairBun,W,14,10); B.ball(-.5,H+.66,0,.1,.1,.11,PART.hairBun,W,10,8);
  B.ball(-.3,H+.77,0,.25,.23,.27,PART.hairPuff,W,16,12);
  for(let i=0;i<11;i++){ const y=H+.5-i*.105, t=i/10, h=sm(H-.3,H+.4,y); B.ball(-.42-.13*Math.sin(Math.PI*Math.min(1,t*1.15))-.05*t,y,(i%2?1:-1)*.028,.082-.028*t,.082,.088-.03*t,PART.hairBraid,{head:h,neck:.4*(1-h),chest:.6*(1-h)},9,6); }
  B.ball(-.35,H+.6,0,.085,.125,.125,PART.tie,W,12,8); }
{ const keys=[[.55,-.02,.345,.29],[.56,-.02,.356,.3],[.655,-.038,.35,.297],[.665,-.04,.33,.28]].map(q=>[B.H0+q[0],...q.slice(1)]); B.tube({keys,nu:28,sub:1,part:PART.band,weight:()=>({head:1})}); }
// A compression sleeve on the right arm and wristbands: worn by some players.
B.tube({cz:.61,part:PART.sleeve,nu:14,sub:1,keys:[[Y.hand+.12,0,.118,.1],[Y.hand+.45,.01,.158,.148],[Y.el-.2,.015,.196,.186],[Y.el,0,.196,.188],[Y.el+.3,.012,.206,.188],[Y.el+.55,.015,.212,.193],[Y.el+.57,.015,.18,.17]],bump:(a,y)=>.028*gauss(Math.abs(a),0,.6)*gauss(y,Y.el+.5,.17)+.024*gauss(Math.abs(a),Math.PI,.6)*gauss(y,Y.el+.62,.2),weight:p=>{ const e=1-sm(Y.el-.12,Y.el+.12,p.y); return {elR:e,shR:1-e}; }});
for(const z of [-.61,.61]) B.tube({cz:z,part:PART.glove,nu:14,sub:1,keys:[[Y.hand+.06,0,.1,.09],[Y.hand+.07,0,.125,.108],[Y.hand+.2,0,.13,.115],[Y.hand+.21,0,.1,.09]],weight:()=>({['el'+S(z)]:1})});
B.save(process.argv[2]||'athlete-basketball.glb','athlete-basketball');
