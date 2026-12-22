// Makes athlete-volleyball.glb, the Lifelike volleyball player (shared/planner/athlete3d.js,
// volleyball/src/scene3d.js): our own model, drawn in code with athlete-kit.mjs. A short-sleeved jersey worn
// over the shorts, two cuts of shorts (fitted and loose), kneepads, crew socks, court shoes, passing sleeves,
// hands with fingers, a face, and the heads of hair the app picks from (tails hang on a `tail` bone and swing).
//
// Texture layout (the app paints a 1024 × 1024 canvas, volleyball/src/scene3d.js vb3Paint):
//   torso   u 0-.75  v 0-.50    (.375 is the middle of the back, the seam is at the front)
//   shorts  u 0-.75  v .52-.80  (left leg 0-.375, right .375-.75)
//   socks   u 0-.75  v .82-.90
//   sleeves u 0-.75  v .915-.985 (left 0-.375, right .375-.75; the hem is at the bottom)
//   face    u .77-.97 v .02-.34 (front half of the head, .87 is the nose)
//   white corner (.985, .985) for every plain part
// Part numbers are the kit's; two are used for what volleyball wears: glove = the jersey's sleeves,
// padcap = the kneepads.
import { makeBody, PART, sm, gauss, wrap, around } from './athlete-kit.mjs';
const B=makeBody({shZ:.61,hipZ:.3,tail:true}), {Y,H0}=B, S=z=>z<0?'L':'R', LU={L:0,R:.375};

/* ---- jersey: a torso that hangs over the shorts, and short sleeves ---- */
const T0=2.7, T1=5.29, torsoK=[[2.72,-.035,.44,.56],[2.7,-.035,.468,.59],[2.8,-.035,.47,.592],[2.98,-.02,.45,.565],[3.18,0,.4,.505],[3.4,0,.39,.482],[3.65,.005,.4,.495],[3.9,.01,.42,.54],[4.15,.015,.445,.59],[4.4,.015,.455,.625],[4.62,0,.435,.635],[4.82,-.015,.4,.66],[4.98,-.025,.345,.665],[5.09,-.03,.285,.61],[5.17,-.03,.24,.44],[5.23,-.03,.21,.3],[5.29,-.03,.19,.215]];
B.tube({keys:torsoK,nu:40,sub:2,part:PART.cloth,uv:(a,v,p)=>[around(a)*.75,(T1-p.y)/(T1-T0)*.5],
  bump:(a,y)=>{ const d=Math.abs(a); return .035*gauss(d,.42,.3)*gauss(y,4.5,.16)+.03*gauss(d,2.6,.35)*gauss(y,4.65,.22)-.018*gauss(d,Math.PI,.14)*gauss(y,4.2,.6)+.05*gauss(d,2.55,.45)*gauss(y,2.8,.2)
    +.009*Math.sin(a*7+y*6)*gauss(y,3.4,.3)+.007*Math.sin(a*11-y*7)*gauss(y,3.0,.3); },
  weight:p=>{ const c=sm(3.55,4.15,p.y), sh=.5*sm(.42,.68,Math.abs(p.z))*sm(4.45,4.85,p.y), n=.6*sm(5.12,5.32,p.y), l=.5*(1-sm(2.68,3.05,p.y))*Math.min(1,Math.abs(p.z)/.25); return {spine:(1-c)*(1-l),['hip'+S(p.z)]:(1-c)*l,chest:c*(1-sh)*(1-n),['sh'+S(p.z)]:c*sh*(1-n),neck:c*n}; }});
B.neck(.18);
for(const z of [-.61,.61]){ const s=S(z); B.arm(z,{k:.94}); B.hand(z,{k:.98});
  B.tube({cz:z,part:PART.glove,nu:20,sub:2,uv:(a,v,p)=>[LU[s]+around(a)*.375,.915+.07*Math.max(0,Math.min(1,(5.2-p.y)/.78))],
    keys:[[4.45,.012,.222,.205],[4.42,.012,.256,.24],[4.52,.012,.258,.242],[4.7,.008,.256,.24],[4.9,0,.255,.238],[5.03,-.01,.24,.222],[5.12,-.018,.212,.195],[5.2,-.024,.15,.14],[5.235,-.025,.06,.055],[5.24,-.025,.001,.001]],
    bump:(a,y)=>.007*Math.sin(a*6+y*9)*(1-sm(4.6,5,y))+.014*gauss(wrap(a-Math.sign(z)*Math.PI/2),0,.8)*gauss(y,Y.sh-.06,.17),
    weight:p=>{ const c=.35*sm(Y.sh+.02,Y.sh+.24,p.y); return {['sh'+s]:1-c,chest:c}; }}); }

/* ---- shorts: hips, then fitted legs (women) or loose legs (men, coaches) ---- */
B.tube({keys:[[2.42,-.05,.25,.4,.2],[2.6,-.07,.325,.505,.2],[2.85,-.035,.395,.535,.15],[3.02,-.01,.39,.505,.1],[3.16,0,.365,.465],[3.2,0,.33,.42]],nu:32,sub:1,part:PART.cloth,uv:(a,v,p)=>[around(a)*.75,.52+.05*(3.24-p.y)/.84],bump:(a,y)=>.05*gauss(Math.abs(a),2.55,.4)*gauss(y,2.76,.16),
  weight:p=>{ const l=1-sm(2.62,3.05,p.y), m=Math.min(1,.5+Math.abs(p.z)/.5); return {spine:1-l,['hip'+S(p.z)]:l*m,['hip'+S(-p.z)]:l*(1-m)}; }});
const legUV=(z,lo)=>(a,v,p)=>[LU[S(z)]+around(a)*.375,.58+.22*Math.min(1,Math.max(0,(2.85-p.y)/(2.85-lo)))];
for(const z of [-.3,.3]){ const s=S(z);
  B.tube({cz:z,keys:[[2.35,.01,.262,.248],[2.33,.01,.285,.272],[2.4,.01,.292,.279],[2.55,.004,.315,.294],[2.68,-.006,.33,.297],[2.8,-.01,.29,.25],[2.88,-.01,.16,.14]],nu:22,sub:1,part:PART.pants,uv:legUV(z,2.33),weight:()=>({['hip'+s]:1})});
  B.tube({cz:z,keys:[[2.08,.03,.31,.295],[2.05,.03,.345,.325],[2.12,.03,.347,.327],[2.3,.02,.342,.322],[2.5,.005,.345,.315],[2.66,-.01,.345,.3],[2.8,-.01,.29,.25],[2.88,-.01,.16,.14]],nu:24,sub:2,part:PART.shorts,uv:legUV(z,2.05),
    bump:(a,y)=>.02*Math.sin(a*5+(z>0?1:2.6)+y*2)*sm(2.6,2.1,y)+.01*Math.sin(a*9-y*4)*sm(2.7,2.2,y),weight:p=>{ const k=.12*(1-sm(2.0,2.3,p.y)); return {['hip'+s]:1-k,['knee'+s]:k}; }}); }

/* ---- legs, kneepads, socks, shoes ---- */
for(const z of [-.3,.3]){ const s=S(z), K=Y.knee; B.leg(z,{k:.98,top:2.6});
  // The pad bends with the knee: its middle follows both bones.
  B.tube({cz:z,part:PART.padcap,nu:22,sub:2,keys:[[K-.31,-.012,.2,.19],[K-.3,-.012,.222,.21],[K-.2,.002,.216,.206],[K-.05,.018,.21,.2],[K+.1,.022,.215,.206],[K+.22,.02,.222,.212],[K+.3,.018,.232,.22],[K+.31,.018,.205,.195]],
    bump:(a,y)=>{ const d=Math.abs(a); return .062*gauss(d,0,.62)*gauss(y,K+.01,.17)-.008*gauss(d,0,1)*gauss(y,K+.02,.02)+.006*Math.sin(y*70)*gauss(d,Math.PI,.8); },weight:p=>{ const h=sm(K-.14,K+.16,p.y); return {['knee'+s]:1-h,['hip'+s]:h}; }});
  B.tube({cz:z,keys:[[.34,-.03,.135,.122],[.5,-.03,.136,.124],[.66,-.03,.158,.147],[.78,-.032,.176,.166],[.8,-.032,.15,.142]],nu:18,sub:1,part:PART.sock,uv:(a,v)=>[LU[S(z)]+around(a)*.375,.9-.08*v],weight:p=>{ const a=1-sm(.25,.5,p.y); return {['ankle'+s]:a,['knee'+s]:1-a}; }});
  B.shoe(z,{high:.46}); }
B.head();

/* ---- hair ---- */
const HW={head:1}, HT={tail:1};
B.hair(PART.hairShort,()=>.028);
B.hair(PART.hairBig,(d,h)=>.022+.1*sm(.3,.72,h)*(1-.25*sm(2,2.8,d))+.01*Math.sin(d*17)*Math.sin(h*47));
// Pulled back over the short crop: a ponytail, a braid, a bun, a natural puff, and the hair tie.
{ const H=H0; B.ball(-.37,H+.63,0,.1,.1,.1,PART.hairTail,HT,10,8);
  B.rod([[-.36,H+.64,0],[-.53,H+.62,0],[-.64,H+.4,0],[-.62,H+.12,0],[-.55,H-.16,0]],.105,PART.hairTail,HT,9,false,10); B.ball(-.545,H-.18,0,.09,.2,.09,PART.hairTail,HT,9,6);
  B.ball(-.43,H+.68,0,.15,.155,.165,PART.hairBun,HW,14,10); B.ball(-.5,H+.7,0,.1,.1,.11,PART.hairBun,HW,10,8);
  B.ball(-.3,H+.79,0,.24,.22,.26,PART.hairPuff,HW,16,12);
  for(let i=0;i<11;i++){ const y=H+.54-i*.105, t=i/10; B.ball(-.43-.13*Math.sin(Math.PI*Math.min(1,t*1.15))-.05*t,y,(i%2?1:-1)*.028,.082-.028*t,.082,.088-.03*t,PART.hairBraid,HT,9,6); }
  B.ball(-.36,H+.64,0,.085,.125,.125,PART.tie,HW,12,8); }
{ const keys=[[.57,-.025,.344,.288],[.58,-.025,.354,.298],[.63,-.034,.35,.296],[.64,-.035,.332,.28]].map(q=>[H0+q[0],...q.slice(1)]); B.tube({keys,nu:28,sub:1,part:PART.band,weight:()=>HW}); }
// Passing sleeves on both forearms: worn by some players.
for(const z of [-.61,.61]) B.tube({cz:z,part:PART.sleeve,nu:14,sub:1,keys:[[Y.hand+.05,0,.1,.085],[Y.hand+.06,0,.118,.1],[Y.hand+.22,0,.13,.115],[Y.hand+.45,.01,.164,.154],[Y.el-.2,.015,.192,.183],[Y.el,0,.18,.174],[Y.el+.2,.01,.196,.182],[Y.el+.21,.01,.165,.15]],
  bump:(a,y)=>.024*gauss(Math.abs(a),Math.PI,.6)*gauss(y,Y.el+.62,.2),weight:p=>{ const e=1-sm(Y.el-.12,Y.el+.12,p.y); return {['el'+S(z)]:e,['sh'+S(z)]:1-e}; }});
B.save(process.argv[2]||'athlete-volleyball.glb','athlete-volleyball');
