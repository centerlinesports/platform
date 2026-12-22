// 🧍 Lifelike baseball and softball players for the 🧊 3D view: a real build in a painted uniform, on the
// shared player (shared/planner/athlete3d.js) with our own model (shared/vendor/models/athlete-baseball.glb,
// drawn by make-athlete-baseball.mjs). scene3d.js has the ballpark, the ball, the poses and the Simple look.
//
//   Gear    - bs3Kit picks what each player wears from their role: a cap or visor and a glove in the
//             field; mask, chest protector, shin guards and mitt for the catcher; helmet, batting gloves
//             and an elbow guard at bat (with a face cage in softball).
//   Uniform - bs3Paint: a button-up jersey with piping, the team name, name and number; pants with a side stripe.
//   Motion  - bs3Pose (scene3d.js) moves the hands and feet; bs3Life adds the stride of a throw, hips that
//             lead a swing, both hands on the bat, and a glove that opens toward the ball.
import { V3, v3Clamp } from '../../shared/planner/view3d.js';
import { v3AthFigure, v3AthKit, v3AthLoad, v3PaintFace } from '../../shared/planner/athlete3d.js';
import { v3Look } from '../../shared/planner/rig3d.js';
import { v3Arch, v3Mix, v3Twill } from '../../shared/planner/uniform3d.js';
import { G } from '../../shared/planner/g.js';
import { SCENE3D } from './sport.js';
import { bs3BallMesh, bs3Hits, bs3Off, bs3Pose, bs3S, bs3Simple, bs3Soft } from './scene3d.js';

SCENE3D.looks=['lifelike','simple']; SCENE3D.load=()=>v3AthLoad('baseball');
SCENE3D.figure=o=>v3Look()==='lifelike'&&V3.ath?bs3Lifelike(o):bs3Simple(o);
const bs3Sm=(a,b,v)=>{ const t=v3Clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); }, bs3Bell=(v,m,s)=>Math.exp(-((v-m)*(v-m))/(2*s*s));

/* ---- builds: the same body reshaped (part numbers: athlete3d.js APART) ---- */
const BS3_LIMB=new Set([19,7,40,17,16,52,55,56]), BS3_LEG=new Set([18,6,50,51,43]);
const BS3_SHAPES={
  // Women: narrower shoulders and waist, wider hips, slimmer limbs and neck, a smaller face with a finer jaw and nose.
  w:(x,y,z,p)=>{ const s=Math.sign(z), to=(cx,cz,k)=>[cx+(x-cx)*k,y,cz+(z-cz)*k];
    if(p===0||p===49||(p===43&&y>3.3&&Math.abs(z)<.62)){ const w=bs3Sm(3.05,3.45,y), k=1-w*(.09+.09*bs3Bell(y,3.72,.32)+.05*bs3Sm(4.3,4.8,y)); return [x*(1-.07*w)+(x>0?.08*bs3Bell(y,4.45,.14)*bs3Bell(Math.abs(z),.23,.12):0),y,z*k]; }
    if(p===17&&y>4.8) y=4.8+(y-4.8)*.75; if(BS3_LIMB.has(p)) return to(0,s*.63,p===17?.88:.82); if(p===1&&y>4.7&&y<5.62&&Math.abs(z)<.26&&Math.abs(x)<.33) return to(-.02,0,.8);
    if(p===27){ const q=1+.05*bs3Bell(y,2.78,.25); return y>2.5?[x*q,y,z*q]:to(-.01,s*.31,.93); } if(BS3_LEG.has(p)) return to(-.02,s*.31,.93);
    if(p===2||p===1){ const h=y-5.35, j=p===2?bs3Sm(.34,-.02,h):0; let X=x; if(p===2&&x>.3) X=.3+(x-.3)*.62; return [-.03+(X+.03)*(.95-.07*j),5.35+h*.96+.02*j,z*(.93-.2*j)]; }
    return p===13||p===14?[-.03+(x+.03)*.98,5.35+(y-5.35)*.97,z*.96]:[x,y,z]; },
  // A catcher or a slugger is thicker; a coach carries a little more in front.
  big:(x,y,z,p)=>{ const s=Math.sign(z); if(p===0||p===49) return [x*1.06,y,z*1.05]; if(BS3_LIMB.has(p)) return [x*1.09,y,s*.63+(z-s*.63)*1.09]; if(p===27) return y>2.5?[x*1.05,y,z*1.04]:[x*1.07,y,s*.31+(z-s*.31)*1.07]; return [x,y,z]; },
  coach:(x,y,z,p)=>{ if(p===0) return [x*1.05+(x>0?.1*bs3Bell(y,3.6,.4):0),y,z*1.06]; if(p===54) return [x+.04,y,z]; if(p===27&&y>2.6) return [x*1.05,y,z*1.04]; return [x,y,z]; }};

/* ---- the uniform (texture layout: make-athlete-baseball.mjs; 768 px is once around the body) ---- */
function bs3Paint(x,k,C){ const W=768, band=(y0,y1,c,x0=0,x1=W)=>{ x.fillStyle=c; x.fillRect(x0,y0,x1-x0,y1-y0); }, seam=f=>{ f(0); f(W); }, pants=k.pants, narrow='"Arial Narrow","Helvetica Neue",Helvetica,Arial,sans-serif';
  v3PaintFace(x,k,{beard:k.w?0:[0,0,.3,.55,.8][k.h%5],women:k.w});
  if(k.black){ x.fillStyle='#14110f'; for(const s of [-1,1]){ x.beginPath(); x.ellipse(891+s*27,191,11,4,s*.1,0,7); x.fill(); } } // eye black
  // Jersey: team color, piping round the neck and down the buttons, the team name on an arch, numbers.
  x.save(); x.beginPath(); x.rect(0,0,W,471); x.clip(); band(0,471,C.main);
  for(const c of [192,576]){ band(170,471,C.third,c-13,c+13); }
  seam(c=>{ x.fillStyle=k.skin; x.beginPath(); x.moveTo(c-64,0); x.lineTo(c,50); x.lineTo(c+64,0); x.fill(); x.strokeStyle=C.second; x.lineWidth=8; x.beginPath(); x.moveTo(c-70,0); x.lineTo(c-7,53); x.lineTo(c-7,471); x.moveTo(c+70,0); x.lineTo(c+7,53); x.lineTo(c+7,471); x.lineWidth=5; x.stroke(); });
  band(0,11,C.second,64,W-64);
  const word=k.coach?'':C.word; seam(c=>{ if(word) v3Arch(x,word,c,170,{size:word.length>9?44:word.length>6?54:66,fill:C.second,edge:C.third,w:10,max:330,R:620}); for(let y=92;y<460;y+=46){ if(word&&y>130&&y<205) continue; x.fillStyle='#f4f4ef'; x.beginPath(); x.arc(c,y,5,0,7); x.fill(); x.strokeStyle='rgba(0,0,0,.35)'; x.lineWidth=1.4; x.stroke(); } });
  if(k.num) v3Twill(x,k.num,96,282,{size:84,fill:C.second,edge:C.third,w:9});
  const last=k.coach?'COACH':k.last; if(last) v3Twill(x,last,384,104,{size:44,fill:C.second,max:270,font:narrow,weight:800}); if(k.num) v3Twill(x,k.num,384,226,{size:178,fill:C.second,edge:C.third,w:17});
  x.restore();
  // Sleeves: a striped hem.
  band(484,620,C.main); band(588,596,C.second); band(600,610,C.second);
  // Pants: white at home, road gray, with the team's stripe down the outside and the back pockets.
  band(630,890,pants); if(!k.coach) for(const c of [96,672]){ band(630,890,C.main,c-10,c+10); band(630,890,C.dark?C.third:C.second,c-3,c+3); }
  x.strokeStyle='rgba(0,0,0,.22)'; x.lineWidth=2.5; for(const c of [300,468]){ x.beginPath(); x.moveTo(c-34,652); x.lineTo(c+34,652); x.stroke(); }
  // Socks: the team color with two stripes.
  band(896,990,C.main); band(908,914,C.second); band(920,926,C.second);
  // Cap and helmet front.
  x.fillStyle=C.main; x.fillRect(780,384,222,196); v3Twill(x,(C.word||C.team||'C')[0].toUpperCase(),891,k.helmet?512:500,{size:k.helmet?74:84,fill:C.second,edge:C.third,w:7,sx:1.1});
  // Cloth: folds at the sides and small of the back, blousing over the belt, a fine weave; dust on the knees.
  x.save(); const fold=(c,w,a,y0,y1)=>{ const g=x.createLinearGradient(c-w,0,c+w,0); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(.5,`rgba(0,0,0,${a})`); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(c-w,y0,w*2,y1-y0); };
  for(const [c,w,a] of [[192,60,.17],[576,60,.17],[384,120,.05],[290,26,.07],[478,26,.07]]) fold(c,w,a,60,471); for(const [c,w,a] of [[0,44,.09],[384,60,.12],[768,44,.09],[192,26,.05],[576,26,.05]]) fold(c,w,a,630,890);
  const gb=x.createLinearGradient(0,400,0,471); gb.addColorStop(0,'rgba(0,0,0,0)'); gb.addColorStop(1,'rgba(0,0,0,.25)'); x.fillStyle=gb; x.fillRect(0,400,W,71);
  if(k.dirt) for(const c of [8,376,392,760]) for(let i=0;i<9;i++){ const u=(k.h>>>(i%7))%31, gx=c+(u-15)*2.2, gy=768+(i*13%40)-14, r=14+u%13, g=x.createRadialGradient(gx,gy,0,gx,gy,r); g.addColorStop(0,'rgba(150,92,52,.2)'); g.addColorStop(1,'rgba(150,92,52,0)'); x.fillStyle=g; x.fillRect(gx-r,gy-r,r*2,r*2); }
  x.globalAlpha=.045; x.fillStyle='#000'; for(let y=0;y<890;y+=6) for(let i=(y/6%2)*3;i<W;i+=6) x.fillRect(i,y,2,2); x.restore(); }

/* ---- who wears what ---- */
const BS3_NUMS={P:22,C:8,'1B':25,'2B':4,'3B':10,SS:2,LF:24,CF:7,RF:27};
function bs3Kit(o){ const same=G.drill.objects.filter(p=>p.type==='player'&&p.team===o.team), i=Math.max(0,same.findIndex(p=>p.id===o.id)), k=v3AthKit(o,BS3_NUMS[o.role]??[12,5,33,17,21,9,14,3,44,11,28,19][i%12]);
  k.i=i; k.w=SCENE3D.gender(o)==='w'; k.off=bs3Off(o); k.catcher=o.role==='C'&&!k.coach; k.helmet=k.off; k.knickers=!k.coach&&(k.w?k.h%4!==0:k.h%3===0); k.pants=k.coach?'#e5e7eb':o.team==='B'?'#c3c8cf':'#f6f7f8'; k.black=!k.coach&&k.h%3===1; k.dirt=!k.coach; return k; }
const BS3_LEATHER=['#a9622c','#7a3f1c','#c48a4a','#2a2320','#8f4a22'];
function bs3Parts(k,C){ const h=k.h, hairs=['hairShort','hairBig','hairTail','hairBun','hairBraid','tie'], style=k.w?['hairTail','hairBraid','hairTail','hairBun'][(k.i+(k.catcher?1:0))%4]:['','hairBig','',''][(h>>>4)%4], hat=k.helmet||k.catcher;
  const visor=k.w&&!hat&&!k.coach&&(h>>>6)%3===0, fold=hairs.filter(n=>n!==style&&!(n==='hairShort'&&!hat)&&!(n==='tie'&&k.w&&style!=='hairBun')&&!(n==='hairShort'&&k.w));
  const off=(c,...n)=>{ if(c) fold.push(...n); }; off(hat||visor,'cap','button'); off(hat,'bill'); off(!visor,'visorcap'); off(!k.helmet,'shell','hbill'); off(!(k.helmet&&bs3Soft()),'mask'); off(!hat,'dark');
  off(!k.catcher,'cshell','cmask','chestpad','shin','cmitt','accent','strap'); off(k.catcher||k.off||k.fungo,'mitt'); off(!k.off&&!k.fungo||k.bat,'handL'); off(k.bat,'glove'); off(!k.bat,'fistL','fistR'); off(!k.off||h%4===0,'guard'); off(k.knickers||k.catcher,'cuff'); off(!(k.knickers||k.catcher),'sock'); off(k.coach||(h>>>6)%2===0||k.off,'band');
  if(!k.catcher&&(k.off||k.fungo)) fold.push('lace'); // the laces belong to the glove
  const lea=BS3_LEATHER[(h>>>2)%5], bg=['#14181f','#f4f6f8',C.main][(h>>>1)%3], under=!k.coach&&(h>>>5)%4===0?(C.dark?C.third:'#1b2130'):k.skin, shoe=(h>>>3)%2?'#f3f5f8':'#15181e', dk=v3Mix(C.main,'#000000',.28);
  const hc=Object.fromEntries(hairs.map(n=>[n,n==='tie'?C.second:k.hair]));
  return {fold,shape:k.coach?BS3_SHAPES.coach:k.w?BS3_SHAPES.w:k.catcher||h%5===2?BS3_SHAPES.big:undefined,shapeKey:k.coach?'coach':k.w?'w':k.catcher||h%5===2?'big':'',shZ:k.w?.55:k.coach?.64:.63,
    pal:{skin:k.skin,arm:under,glove:k.off?bg:k.skin,handL:k.off?bg:k.skin,fistL:k.off?bg:k.skin,fistR:k.off?bg:k.skin,shoe,sole:shoe==='#15181e'?'#d8dee6':'#2a303a',accent:C.second,white:'#f8fafc',belt:C.dark?C.third:'#14181f',buckle:'#cbd5e1',band:C.second,button:C.second,bill:dk,hbill:C.main,visorcap:C.main,dark:'#14171c',mask:'#23272e',guard:'#1a1e25',
      cshell:C.main,cmask:'#8b929d',chestpad:C.main,shin:C.main,mitt:lea,cmitt:'#8a4a20',strap:'#20242b',lace:v3Mix(lea,'#f3d9a8',.45),...hc}}; }
const BS3_LIFE={name:'baseball',top:7.15,rough:[.62,[[0,0,.75,1,.88],[.77,.37,.98,.57,.5]]],kit:o=>{ const k=bs3Kit(o); k.fungo=k.coach&&bs3Hits(o); k.bat=o.role==='B'||k.fungo; return k; },key:k=>['bs',k.w,k.pants,k.black,k.dirt,k.helmet].join(),
  paint:bs3Paint,parts:bs3Parts,scale:k=>(k.w?.95:k.coach?.98:1.02),pose:bs3Pose,life:bs3Life};

/* ---- the bat: turned on a lathe, wood for baseball, a painted one for softball ---- */
function bs3BatMesh(soft,C){ const T=V3.T, b=new T.Group(), lathe=(pts,c,rough)=>{ const N=16, P=[], I=[]; for(const [x,r] of pts) for(let i=0;i<=N;i++){ const a=i/N*Math.PI*2; P.push(x,r*Math.cos(a),r*Math.sin(a)); }
    for(let j=0;j<pts.length-1;j++) for(let i=0;i<N;i++){ const q=j*(N+1)+i, n=q+N+1; I.push(q,q+1,n,q+1,n+1,n); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:rough,metalness:soft?.25:0,side:T.DoubleSide})); m.castShadow=true; b.add(m); };
  const grip=[[-.32,0],[-.32,.075],[-.27,.088],[-.23,.06],[-.18,.045],[.5,.043]], brl=soft?[[1.45,.068],[1.75,.1],[2.1,.112],[2.62,.112],[2.68,.08],[2.69,0]]:[[1.4,.066],[1.75,.1],[2.1,.122],[2.55,.128],[2.68,.11],[2.72,.05],[2.725,0]];
  lathe(grip,'#1b1e24',.95); lathe([[.5,.041],[.95,.047],[1.25,.057],brl[0]],soft?C.second:'#c99655',soft?.3:.45); lathe(brl,soft?C.main:'#c08a48',soft?.3:.42); b.rotation.order='YZX'; return b; }

function bs3Lifelike(o){ const e=v3AthFigure(o,{...BS3_LIFE,pose:()=>false,life:null}), k=e.kit, T=V3.T, soft=bs3Soft(), C={main:k.jersey,second:'#e8edf3'}; e.o=o; e.spec=BS3_LIFE; e.reach=(i,x,y,z)=>bs3Arm(e,i,x,y-1,z);
  if(o.role==='B'||k.fungo){ e.bat=bs3BatMesh(soft,C); e.chest.add(e.bat); }
  if(!k.off&&!k.fungo){ const ball=()=>{ const m=bs3BallMesh(soft?.19:.15); m.castShadow=true; m.visible=false; return m; }; e.gball=ball(); e.gball.position.set(.03,-.46,.09); e.hands[0].add(e.gball); e.hball=ball(); e.hball.position.set(.02,-.44,-.12); e.hands[1].add(e.hball); }
  const tail=e.hd.getObjectByName('tail'); if(k.w&&tail){ e.tail=tail; if(k.helmet||k.catcher) tail.position.set(-.4,.36,0); }
  e.pose(e,{ph:0,mv:0}); return e; }

/* ---- motion ---- */
// Palm i to a spot in chest space, the elbow bending toward e.pole (x forward, y up, z out to that side).
let _bsq=null;
function bs3Arm(e,i,x,y,z,B=1.13){ const T=V3.T, a=e.arms[i], u=a.userData, A=1.05,  po=(e.poles&&e.poles[i])||[-.35,-.8,.5]; _bsq=_bsq||{dn:new T.Vector3(0,-1,0),q:new T.Quaternion()};
  const t=new T.Vector3(x-a.position.x,y-a.position.y,z-a.position.z), D=v3Clamp(t.length(),.5,A+B-.02); t.normalize(); const p=new T.Vector3(po[0],po[1],po[2]*u.side); p.addScaledVector(t,-p.dot(t)).normalize();
  const ca=v3Clamp((A*A+D*D-B*B)/(2*A*D),-1,1), el=t.clone().multiplyScalar(ca*A).addScaledVector(p,Math.sqrt(1-ca*ca)*A), h=t.multiplyScalar(D).sub(el).normalize();
  a.rotation.set(0,0,0); u.sw.quaternion.setFromUnitVectors(_bsq.dn,el.normalize()); u.el.quaternion.setFromUnitVectors(_bsq.dn,h); u.el.quaternion.premultiply(_bsq.q.copy(u.sw.quaternion).invert()); }
// Turn hand i, w of the way, so its fingers point along f and its palm faces p ([forward, up, right] of the way the body faces).
function bs3Turn3(e,i,f,p,w){ if(w<.02) return; const T=V3.T, h=e.hands[i], up=h.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(e.body.getWorldQuaternion(new T.Quaternion())), s=i?-1:1;
  const y=new T.Vector3(...f).normalize().negate(), z=new T.Vector3(...p); z.addScaledVector(y,-z.dot(y)).normalize().multiplyScalar(s); const x=y.clone().cross(z), q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)); h.quaternion.slerp(up.multiply(q),w); }
// Hand i closed round the bat, t along it from its middle point p (all in chest space; d: the way the bat points).
function bs3Grip(e,i,p,d,t){ const T=V3.T, V=T.Vector3, c=new V(p.x+d.x*t,p.y+d.y*t,p.z+d.z*t), sh=e.arms[i].position, s=i?1:-1; let w=c.clone(), q=null;
  for(let n=0;n<2;n++){ const y=w.clone().sub(sh).normalize(); y.addScaledVector(d,-y.dot(d)).normalize().negate(); const x=d.clone(), z=x.clone().cross(y); q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)); w=c.clone().sub(new V(0,-.28,-s*.11).applyQuaternion(q)); }
  bs3Arm(e,i,w.x,w.y,w.z,.88); const u=e.arms[i].userData; e.hands[i].quaternion.copy(u.sw.quaternion).multiply(u.el.quaternion).invert().multiply(q); }
function bs3Life(e,s){ const b=e.bs, P=e.P; if(!b) return false; let moving=false; const ease=(k,v,r=.25)=>{ const o=P[k]===undefined?v:P[k], n=o+(v-o)*r; P[k]=n; if(Math.abs(n-v)>.01) moving=true; return n; };
  const th=b.th, hit=th&&th.b.hit&&e.bat, w=th?th.tw:9, soft=bs3Soft(), pit=th&&!hit&&th.b.k==='pitch', throwing=th&&!hit&&w>-1.2&&w<.5, still=1-(b.run||0), ly=b.ly||0, F=b.flip;
  // The stride of a throw: the front foot goes out before the ball leaves, then the back leg drags or comes through.
  let sd=0; if(throwing){ sd=pit?(soft?bs3Sm(-.42,-.05,w)*(1-.75*bs3Sm(.2,.5,w)):bs3Sm(-.42,-.12,w)*(1-.55*bs3Sm(.18,.5,w))):.6*bs3Sm(-.35,-.1,w)*(1-bs3Sm(.15,.45,w)); } sd=ease('sd',sd*still,.45);
  // Hips lead the swing: part of the upper body's turn is the whole body's, so the back foot pivots.
  const swing=hit&&w>-.25&&w<.5?bs3Sm(-.2,.12,w):0, sw=ease('sw',swing,.6); if(e.bat&&b.bat){ const q=.45*sw*F; e.body.rotation.y+=q; e.up.rotation.y-=q*.6; }
  if(throwing){ const k=pit?1:.8; e.chest.rotation.y+=k*(-.4*bs3Sm(-.45,-.2,w)+.75*bs3Sm(-.14,.04,w)-.35*bs3Sm(.15,.45,w)); }
  // Legs: the pose's bend, plus the stride and a wide base in the box; the lower foot is on the ground.
  const box=ease('box',b.hits&&e.bat&&b.bat?1:0,.2), sq=b.squat?1:0; let low=0;
  e.legs.forEach((L,i)=>{ const u=L.userData, side=i?1:-1, front=F>0?i===0:i===1; let a=L.rotation.z, k=u.knee.rotation.z, x=L.rotation.x;
    if(sd>.01&&!(b.lk>.3&&i===0)){ a+=(i===0?.72:-.62)*sd; k+=(i===0?-.12:.0)*sd-(i===1?.35*sd:0); x*=1-.7*sd; } if(box>.01){ x=-side*(.27+(front?.1*sw:0)); a+=box*(front?-.05:.1); k+=(front?.3*sw:-.12*sw); }
    a+=.15*ly; L.rotation.z=a; u.knee.rotation.z=k; L.rotation.x=x; const flat=1-ly; u.ank.rotation.z=-(a+k)*(sq?1:.92)*flat-(i===1?.5*sd*flat:0)-(box&&!front?.45*sw:0); u.ank.rotation.x=-x*flat;
    if(!(b.lk>.2&&i===0)) low=Math.max(low,(1.45*Math.cos(a)+1.45*Math.cos(a+k))*Math.cos(x)+.22+(i===1?.06*sd:0)); });
  if(ly>.01) e.body.position.y-=.95*ly; // a slide: the seat of the pants is on the dirt
  if(ly>.01) low=low+(2.9-low)*ly; const dy=low-e.up.position.y; for(const L of e.legs) L.position.y=low; e.up.position.y=low; P.low=dy;
  // The head: level, on the ball (or on whoever has it).
  { const look=b.look, T=e.g.position, dx=look.x-b.me.x, dz=look.y-b.me.y, d=Math.hypot(dx,dz); let yaw=0; if(d>2) yaw=Math.atan2(Math.sin(Math.atan2(-dz,dx)-e.g.rotation.y-e.body.rotation.y-e.up.rotation.y-e.chest.rotation.y),Math.cos(Math.atan2(-dz,dx)-e.g.rotation.y-e.body.rotation.y-e.up.rotation.y-e.chest.rotation.y)); if(Math.abs(yaw)>2.3) yaw=0; yaw=v3Clamp(yaw,-1.45,1.45);
    const up=look.fly&&look.h>6*bs3S()?v3Clamp(Math.atan2(look.h-6*bs3S(),Math.max(4,d)),0,.9):0, y=ease('lookY',yaw,.2), n=ease('lookU',up,.2); e.neck.rotation.y=y*.42; e.hd.rotation.y=y*.52; e.neck.rotation.z+=n*.4; e.hd.rotation.z+=n*.45; }
  // Hands. Curled round a bat or a ball, a hand is shorter and thicker.
  const fist=(i,k)=>e.hands[i].scale.set(1+.05*k,1-.36*k,1+.45*k); fist(0,0); fist(1,0); e.g.updateMatrixWorld(true);
  if(e.bat&&b.bat){ const V=V3.T.Vector3, p=e.bat.position, d=new V(1,0,0).applyEuler(e.bat.rotation), bot=F>0?0:1; // the bottom hand is the one nearer the pitcher
    e.poles=[[-.4,-1,.5],[-.6,-1,.6]]; bs3Grip(e,bot,p,d,-.12); bs3Grip(e,1-bot,p,d,.2); e.poles=null; }
  else if(e.gball){ // The glove opens toward the ball: fingers up for a throw or a fly, down for a ground ball.
    const rc=b.rc, kind=rc&&rc.tt>-.9&&rc.tt<.35?rc.b.k:'', fly=kind==='fly', gr=kind==='grounder', open=b.run>.5&&!kind?0:throwing&&w>-.5?0:b.gball?.55:1, k=ease('gl',open*(1-ly),.3);
    const f=b.squat?[.35,1,0]:gr?[.45,-1,0]:fly?[.35,1,0]:kind?[.3,1,.05]:[.85,-.45,.1], q=b.squat?[1,0,.1]:gr?[1,.45,0]:fly?[.75,.65,0]:kind?[1,-.05,.05]:[.45,.75,.5];
    P.gf=P.gf?P.gf.map((v,i)=>v+(f[i]-v)*.3):f; P.gq=P.gq?P.gq.map((v,i)=>v+(q[i]-v)*.3):q; bs3Turn3(e,0,P.gf,P.gq,k); if(b.hball){ fist(1,.35); }
    if(throwing) e.hands[1].rotation.z=(pit&&soft)?(w<0?.35:-.5*(1-bs3Sm(.1,.4,w))):(.55*bs3Sm(-.4,-.15,w)-1.3*bs3Sm(-.05,.05,w)+.75*bs3Sm(.12,.4,w)); }
  if(e.tail) e.tail.rotation.z=(e.kit.helmet||e.kit.catcher?-.15:0)-.1-(b.run||0)*(.4+.2*Math.sin((s.ph||0)*4.6))+(e.up.rotation.z+e.chest.rotation.z)*-.6;
  return moving||!!throwing||sw>.01; }
