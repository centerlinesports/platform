// Makes athlete-soccer.glb, the Lifelike soccer player (shared/planner/athlete3d.js,
// soccer/src/scene3d.js): our own model, drawn in code with athlete-kit.mjs, in no club's or maker's
// design. A slim short-sleeved shirt with a crew collar, loose shorts to mid-thigh, long socks over shin guards,
// studded boots, bare arms with hands, a face and several heads of hair. A goalkeeper wears long sleeves and
// big padded gloves instead; a coach the long sleeves and a cap.
//
// Texture layout (the app paints a 1024 × 1024 canvas, soccer/src/scene3d.js sc3Paint):
//   shirt   u 0-.75  v 0-.46   (.375 is the middle of the back, the seam is at the front)
//   sleeves u 0-.75  v .48-.60 (left arm 0-.375, right .375-.75; shoulder at the top, cuff at the bottom;
//                               the long sleeves use the same patch, down to the wrist)
//   shorts  u 0-.75  v .62-.82 (left leg 0-.375, right .375-.75)
//   socks   u 0-.75  v .84-.95 (the same halves)
//   face    u .77-.97 v .02-.34 (front half of the head, .87 is the nose)
//   white corner (.985, .985) for every plain part
import { makeBody, PART, sm, gauss, around, V } from './athlete-kit.mjs';
const SH=.62, HZ=.3, B=makeBody({shZ:SH,hipZ:HZ,tail:true}), {Y,H0}=B, S=z=>z<0?'L':'R', LU={L:0,R:.375};

// Shirt: worn loose outside the shorts, with a hem.
const T0=2.78, T1=5.31;
B.tube({keys:[[2.82,0,.42,.5],[2.78,0,.455,.545],[2.86,0,.458,.548],[3.05,0,.45,.535],[3.3,.0,.425,.505],[3.6,.005,.415,.5],[3.9,.01,.43,.54],[4.15,.015,.452,.585],[4.4,.015,.46,.62],[4.62,.0,.44,.64],[4.82,-.015,.405,.675],[4.98,-.025,.345,.7],[5.09,-.03,.285,.64],[5.17,-.03,.24,.47],[5.23,-.03,.215,.3],[5.28,-.03,.2,.235],[5.31,-.03,.2,.222]],nu:40,sub:2,part:PART.cloth,uv:(a,v,p)=>[around(a)*.75,Math.max(0,(T1-p.y)/(T1-T0))*.46],
  bump:(a,y)=>{ const d=Math.abs(a); return .026*gauss(d,.42,.3)*gauss(y,4.5,.16)+.026*gauss(d,2.6,.35)*gauss(y,4.65,.22)-.018*gauss(d,Math.PI,.14)*gauss(y,4.2,.6)
    +.011*Math.sin(a*7+y*5)*gauss(y,3.25,.35)+.007*Math.sin(a*11-y*9)*gauss(y,3.8,.35)+.012*Math.sin(d*6-y*9)*gauss(y,4.2,.25)*sm(.9,1.5,d)+.05*gauss(d,2.6,.45)*gauss(y,2.85,.2); },
  weight:p=>{ const c=sm(3.55,4.15,p.y), sh=.45*sm(.45,.7,Math.abs(p.z))*sm(4.5,4.88,p.y), n=.6*sm(5.14,5.34,p.y), l=.28*(1-sm(2.78,3.1,p.y)); return {spine:(1-c)*(1-l),['hip'+S(p.z)]:(1-c)*l,chest:c*(1-sh)*(1-n),['sh'+S(p.z)]:c*sh*(1-n),neck:c*n}; }});
// Collar: a ribbed ring (accent color).
B.tube({keys:[[5.24,-.03,.2,.25],[5.24,-.03,.232,.272],[5.32,-.028,.222,.246],[5.34,-.028,.195,.21]],nu:28,sub:1,part:PART.accent,weight:()=>({chest:.6,neck:.4})});
B.neck(.182);
for(const z of [-SH,SH]){ const s=Math.sign(z);
  B.arm(z,{k:.94,from:.72}); B.hand(z,{part:PART.arm,k:.98});
  const suv=(top,bot)=>(a,v,p)=>[LU[S(z)]+around(a)*.375,.48+.12*Math.min(1,Math.max(0,(top-p.y)/(top-bot)))], keyTop=[[Y.sh-.24,0,.256,.238],[Y.sh-.1,-.005,.25,.222],[Y.sh+.0,-.015,.222,.19],[Y.sh+.07,-.02,.165,.14],[Y.sh+.11,-.02,.09,.08],[Y.sh+.12,-.02,.001,.001]];
  const shW=p=>.35*sm(Y.sh+.02,Y.sh+.24,p.y);
  // Short sleeve: loose, to just above the elbow.
  B.tube({cz:z,part:PART.padcap,nu:20,sub:1,keys:[[Y.el+.27,.01,.2,.185],[Y.el+.24,.01,.262,.246],[Y.el+.32,.01,.266,.25],[Y.el+.5,.01,.262,.244],...keyTop],uv:suv(Y.sh+.12,Y.el+.24),
    bump:(a,y)=>.01*Math.sin(a*5+y*11)*sm(Y.sh-.1,Y.el+.4,y),weight:p=>{ const c=shW(p); return {['sh'+S(z)]:1-c,chest:c}; }});
  // Long sleeve, a little looser at the elbow, tight at the wrist.
  B.tube({cz:z,part:PART.sleeve,nu:18,sub:2,keys:[[Y.hand+.03,0,.1,.085],[Y.hand+.02,0,.135,.118],[Y.hand+.12,0,.138,.122],[Y.hand+.45,.01,.185,.172],[Y.el-.12,.01,.212,.2],[Y.el+.08,0,.212,.2],[Y.el+.4,.012,.235,.216],...keyTop],uv:suv(Y.sh+.12,Y.hand+.02),
    bump:(a,y)=>.011*Math.sin(a*4+y*17)*gauss(y,Y.el,.28)+.012*gauss(Math.abs(a),0,.6)*gauss(y,Y.el+.5,.17),weight:p=>{ const c=shW(p), e=1-sm(Y.el-.14,Y.el+.14,p.y); return {['el'+S(z)]:e*(1-c),['sh'+S(z)]:(1-e)*(1-c),chest:c}; }});
  // Goalkeeper's glove: a thick padded hand and a wide wrist strap.
  B.hand(z,{part:PART.glove,k:1.34});
  B.ball(0,Y.hand-.2,z,.215,.25,.105,PART.glove,{['hand'+S(z)]:1},14,10); // the padded palm and backhand
  B.tube({cz:z,part:PART.dark,nu:16,sub:1,keys:[[Y.hand-.03,0,.13,.11],[Y.hand-.02,0,.158,.138],[Y.hand+.14,0,.162,.142],[Y.hand+.15,0,.12,.1]],weight:p=>{ const h=1-sm(Y.hand-.02,Y.hand+.12,p.y); return {['hand'+S(z)]:h,['el'+S(z)]:1-h}; }}); }
// Shorts: hips and seat under the shirt, two loose legs to mid-thigh.
B.tube({keys:[[2.42,-.05,.25,.4,.2],[2.6,-.07,.33,.5,.2],[2.85,-.035,.4,.525,.15],[3.02,-.01,.4,.5,.1],[3.12,0,.37,.45],[3.14,0,.33,.4]],nu:32,sub:1,part:PART.cloth,uv:(a,v,p)=>[around(a)*.75,.62+.04*(3.14-p.y)/.72],bump:(a,y)=>.05*gauss(Math.abs(a),2.55,.4)*gauss(y,2.78,.16),
  weight:p=>{ const l=1-sm(2.62,3.05,p.y), m=Math.min(1,.5+Math.abs(p.z)/.5); return {spine:1-l,['hip'+S(p.z)]:l*m,['hip'+S(-p.z)]:l*(1-m)}; }});
for(const z of [-HZ,HZ]){ const kn=Y.knee, s=Math.sign(z);
  B.tube({cz:z,keys:[[2.1,.02,.31,.295],[2.07,.02,.347,.325],[2.13,.02,.349,.327],[2.28,.015,.344,.318],[2.45,.005,.342,.308],[2.65,-.01,.355,.3],[2.85,-.015,.345,.25]],nu:26,sub:2,part:PART.cloth,uv:(a,v,p)=>[LU[S(z)]+around(a)*.375,.665+.155*Math.min(1,Math.max(0,(2.85-p.y)/.78))],
    bump:(a,y)=>.02*Math.sin(a*5+(z>0?1:2.6)+y*3)*sm(2.7,2.1,y)+.01*Math.sin(a*9-y*5)*sm(2.7,2.2,y),weight:p=>{ const k=.06*(1-sm(2.05,2.3,p.y)); return {['hip'+S(z)]:1-k,['knee'+S(z)]:k}; }});
  B.leg(z,{k:.99,top:2.55});
  // Sock: to just under the knee with a turned top; the shin guard shows as a flat plate in front.
  B.tube({cz:z,keys:[[.3,-.03,.132,.12],[.45,-.03,.137,.124],[.7,-.03,.166,.156],[.95,-.04,.206,.196],[1.15,-.04,.222,.212],[1.32,-.022,.206,.196],[1.42,-.012,.204,.194],[1.47,-.01,.204,.194],[1.48,-.01,.17,.16]],nu:20,sub:2,part:PART.sock,uv:(a,v,p)=>[LU[S(z)]+around(a)*.375,.84+.11*Math.min(1,Math.max(0,(1.48-p.y)/1.18))],
    bump:(a,y)=>{ const d=Math.abs(a); return .055*gauss(d,Math.PI,.75)*gauss(y,1.12,.2)+.03/(1+Math.pow(d/.75,6))/(1+Math.pow(Math.abs(y-.88)/.34,8))+.004*Math.sin(y*60)*sm(.55,.4,y); },weight:p=>{ const a=1-sm(.25,.5,p.y); return {['ankle'+S(z)]:a,['knee'+S(z)]:1-a}; }});
  B.shoe(z,{high:.4,studs:true}); }
B.head();

// Hair: a short crop, a high round afro or curls, a ponytail, a bun, a long braid and a natural puff; a
// headband; and the coach's cap. The ponytail and the braid hang on the tail bone, so they swing on the run.
B.hair(PART.hairShort,()=>.028);
B.hair(PART.hairBig,(d,h)=>.022+.115*sm(.3,.72,h)*(1-.25*sm(2,2.8,d))+.01*Math.sin(d*17)*Math.sin(h*47));
{ const W={head:1}, HT={tail:1}, H=H0; B.ball(-.36,H+.58,0,.09,.1,.09,PART.hairTail,HT,10,8);
  B.rod([[-.36,H+.6,0],[-.52,H+.55,0],[-.6,H+.3,0],[-.57,H+.02,0],[-.52,H-.22,0]],.1,PART.hairTail,HT,9,false,10); B.ball(-.515,H-.24,0,.085,.17,.085,PART.hairTail,HT,9,6);
  B.ball(-.43,H+.64,0,.15,.155,.165,PART.hairBun,W,14,10); B.ball(-.5,H+.66,0,.1,.1,.11,PART.hairBun,W,10,8);
  B.ball(-.3,H+.77,0,.25,.23,.27,PART.hairPuff,W,16,12);
  for(let i=0;i<11;i++){ const y=H+.5-i*.105, t=i/10; B.ball(-.42-.13*Math.sin(Math.PI*Math.min(1,t*1.15))-.05*t,y,(i%2?1:-1)*.028,.082-.028*t,.082,.088-.03*t,PART.hairBraid,HT,9,6); }
  B.ball(-.35,H+.6,0,.085,.125,.125,PART.tie,W,12,8);
  B.tube({keys:[[.55,-.02,.345,.29],[.56,-.02,.356,.3],[.625,-.034,.352,.299],[.635,-.036,.33,.28]].map(q=>[H+q[0],...q.slice(1)]),nu:28,sub:1,part:PART.band,weight:()=>W});
  B.surf({part:PART.cap,nu:24,nv:6,weight:()=>W,f:(a,v)=>{ const u=v*.998, k=Math.sqrt(1-Math.pow(u,2.4)); return V(-.035+.362*k*Math.cos(a),H+.6+.3*u,.305*k*Math.sin(a)); }});
  B.surf({part:PART.cap,nu:14,nv:4,a0:-1.05,a1:1.05,weight:()=>W,f:(a,v)=>V(-.035+(.34+.27*v*Math.cos(a*1.2))*Math.cos(a*.85),H+.615-.045*v*v,.3*Math.sin(a*.95)*(1-.05*v))}); }
B.save(process.argv[2]||'athlete-soccer.glb','athlete-soccer');
