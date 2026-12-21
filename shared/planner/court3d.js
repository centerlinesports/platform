// 🧊 3D court players: a basic figure in sneakers for court and field sports (volleyball first),
// used by view3d.js in place of its skater when a pack sets SCENE3D.figure (see volleyball/src/scene3d.js).
//
// Built in the same "feet" units as the hockey skater (about 6 tall) and scaled by v3Size(), which
// takes the pack's SCENE3D.scale, so it stands at a real height on the pack's court. It runs (not
// skates): legs swing from the hip with a bent knee, arms swing against the legs. Its arms have a
// shoulder and an elbow, so view3d.js can pose them for the touch the player is making:
//   pass   forearm platform, arms out front and together
//   set    hands up over the forehead
//   shot   attack: a jump, the hitting arm back and up, then the swing
//   serve  a toss arm up and an overhand swing
//   block  a jump with both arms straight up
// The pose eases between these, so a player who just passed drifts back to the ready crouch.
import { V3, v3Box, v3Cyl, v3Label, v3Mat, v3Shadow, v3Size } from './view3d.js';
import { innerLabel, teamColor } from './state.js';
import { SCENE3D } from 'sport/sport.js';

const C3_SKIN=['#e3b48c','#c68e62','#8d5a3b','#f0c9a6','#a46f47'], C3_HAIR=['#3b2a1e','#111111','#6b4423','#c9a25a','#1f1a17'];
const C3_THIGH=1.45, C3_SHIN=1.45, C3_FOOT=.22;
// SCENE3D.gender(o) picks 'w' (women: slimmer build, spandex shorts, ponytail, about 1.78 m) or
// 'm' (men: broader shoulders, longer shorts, short hair, about 1.92 m); without it, everyone is 'm'.
export function v3FigureCourt(o){
  const T=V3.T, g=new T.Group(), coach=o.type==='coach', jersey=coach?(o.color||'#334155'):(o.color||(SCENE3D.jersey&&SCENE3D.jersey(o))||teamColor(o.team)), /* jersey(o): a pack's own color (volleyball's libero) */ W=(SCENE3D.gender?SCENE3D.gender(o):'m')==='w';
  const shorts=coach?'#1f2937':'#111827', skin=C3_SKIN[(o.num||0)%C3_SKIN.length], hair=C3_HAIR[(o.num||0)%C3_HAIR.length], shoe='#f8fafc';
  const body=new T.Group(), e0={}; g.add(body); g.add(v3Shadow(1.4));
  // Legs: hip → thigh → knee → shin → sneaker. A libero's darker kneepads are the same as everyone's.
  const legs=[]; for(const z of [-.34,.34]){ const hip=new T.Group(); hip.position.set(0,3,z);
    const knee=new T.Group(); knee.position.y=-C3_THIGH; const ank=new T.Group(); ank.position.y=-C3_SHIN;
    hip.add(v3Box(W&&!coach?.46:.5,W&&!coach?.42:.72,W&&!coach?.46:.5,shorts,0,W&&!coach?-.2:-.35,0)); hip.add(v3Box(.4,C3_THIGH-.5,.4,skin,0,-.5-(C3_THIGH-.5)/2,0));
    knee.add(v3Box(.46,.4,.46,coach?skin:'#0f172a',.03,-.08,0)); knee.add(v3Box(.36,C3_SHIN-.4,.36,skin,0,-.25-(C3_SHIN-.4)/2,0));
    knee.add(v3Box(.4,.32,.4,'#f8fafc',0,-C3_SHIN+.32,0)); // socks
    ank.add(v3Box(.95,C3_FOOT,.42,shoe,.2,-C3_FOOT/2,0)); ank.add(v3Box(.97,.06,.44,'#94a3b8',.2,-C3_FOOT+.03,0));
    knee.add(ank); hip.add(knee); body.add(hip); hip.userData={knee,ank}; legs.push(hip); }
  const up=new T.Group(); up.position.y=3; body.add(up);
  const torso=v3Cyl(W?.62:.78,W?.56:.6,2.05,jersey); torso.position.y=1.02; up.add(torso);
  const sh=new T.Mesh(new T.SphereGeometry(.8,16,10),v3Mat(jersey)); sh.scale.set(.8,.45,W?.92:1.18); sh.position.y=2.0; up.add(sh);
  const neck=v3Cyl(.2,.22,.3,skin); neck.position.y=2.25; up.add(neck);
  const head=new T.Mesh(new T.SphereGeometry(.42,16,12),v3Mat(skin)); head.position.y=2.68; up.add(head);
  const hr=new T.Mesh(new T.SphereGeometry(W?.47:.45,16,10,0,Math.PI*2,0,Math.PI*(W?.56:.5)),v3Mat(hair)); hr.position.set(-.04,2.72,0); hr.rotation.z=.25; up.add(hr);
  // A ponytail: a hair tie at the back of the head and a tail hanging down behind.
  if(W){ const tie=new T.Mesh(new T.SphereGeometry(.17,10,8),v3Mat(hair)); tie.position.set(-.44,2.8,0); up.add(tie); const tail=v3Cyl(.15,.07,.8,hair,10); tail.position.set(-.52,2.42,0); tail.rotation.z=-.18; up.add(tail); e0.tail=tail; }
  // Arms: a shoulder group (swing about z, forward is +), turned in or out about x first, and an elbow.
  const arms=[]; for(const z of W?[-.7,.7]:[-.84,.84]){ const spread=new T.Group(); spread.position.set(0,1.98,z); const sw=new T.Group(); spread.add(sw);
    sw.add(v3Box(.34,1.12,.34,jersey,0,-.5,0)); const el=new T.Group(); el.position.y=-1.05; sw.add(el);
    el.add(v3Box(.28,1.0,.28,skin,0,-.5,0)); el.add(v3Box(.32,.3,.24,skin,0,-1.08,0));
    up.add(spread); spread.userData={sw,el,side:z<0?-1:1}; arms.push(spread); }
  const k=W?.96:1.04, S=v3Size()*k, lab=v3Label(innerLabel(o),jersey,1/S); lab.position.y=7.2/k; g.add(lab); g.scale.setScalar(S);
  const e={g,legs,arms,up,body,coach,lab,mv:0,roll:0,pose:v3CourtPose,P:{},...e0};
  v3CourtPose(e,{ph:0,mv:0}); return e;
}
// Arm angles: [swing, spread, elbow] for each arm (left = index 0, the -z side; the right arm hits).
const C3_ARMS={ready:[[.55,-.12,.75],[.55,.12,.75]],pass:[[1.05,-.55,.05],[1.05,.55,.05]],set:[[2.05,.2,.95],[2.05,-.2,.95]],
  block:[[3.0,.12,.05],[3.0,-.12,.05]],load:[[2.7,.25,.6],[3.7,.1,1.4]],hit:[[.6,.1,.3],[3.05,-.05,.1]],toss:[[2.9,.1,0],[3.7,.1,1.4]],swing:[[.4,-.1,.2],[2.4,-.05,.05]]};
const c3Mix=(a,b,k)=>a.map((r,i)=>r.map((v,j)=>v+(b[i][j]-v)*k));
// Pose a court player for this frame. s: ph (stride phase), mv (0..1 running), back (backpedal),
// act {kind:'pass'|'set'|'shot'|'serve', w: 0..1 through the touch}, kind (their line's kind), f (0..1 along it).
// Returns true while something is still moving, so view3d keeps drawing.
export function v3CourtPose(e,s){
  const {ph=0,mv=0,act,kind,f=0}=s, k=ph*1.5, P=e.P;
  // The target arms, and a jump height in figure units (about 0.75 m on a volleyball court).
  let arms=C3_ARMS.ready, jump=0, crouch=1-mv;
  if(act&&act.kind==='pass'){ arms=C3_ARMS.pass; crouch=1; }
  else if(act&&act.kind==='set'){ arms=C3_ARMS.set; crouch=.6; }
  else if(act&&act.kind==='shot'){ const w=act.w; // jump peaks as the ball is hit (view3d holds the ball for the first 27%)
    jump=w<.6?Math.sin(Math.PI*w/.6)*2.6:0; arms=w<.22?c3Mix(C3_ARMS.ready,C3_ARMS.load,w/.22):w<.34?c3Mix(C3_ARMS.load,C3_ARMS.hit,(w-.22)/.12):c3Mix(C3_ARMS.hit,C3_ARMS.ready,Math.min(1,(w-.34)/.4)); crouch=w<.08?1:0; }
  else if(act&&act.kind==='serve'){ const w=act.w; arms=w<.2?c3Mix(C3_ARMS.ready,C3_ARMS.toss,w/.2):w<.3?c3Mix(C3_ARMS.toss,C3_ARMS.swing,(w-.2)/.1):c3Mix(C3_ARMS.swing,C3_ARMS.ready,Math.min(1,(w-.3)/.4)); crouch=.2; }
  else if(kind==='block'&&f>.55){ const w=(f-.55)/.45; jump=Math.sin(Math.PI*Math.min(1,w*1.15))*2.2; arms=c3Mix(C3_ARMS.ready,C3_ARMS.block,Math.min(1,w*2.2)); crouch=0; }
  else if(kind==='approach'&&f>.65){ const w=(f-.65)/.35; arms=c3Mix(C3_ARMS.ready,[[-1.0,-.2,.2],[-1.0,.2,.2]],w); } // arms swing back for the jump
  // Ease toward the target so poses blend.
  const ease=(key,v,r=.3)=>{ const o=P[key]===undefined?v:P[key]; const n=o+(v-o)*r; P[key]=n; return n; };
  let moving=false;
  e.arms.forEach((a,i)=>{ const u=a.userData, t=arms[i], run=mv*(act?0:1)*.7*Math.sin(k+(i?0:Math.PI));
    const sw=ease('s'+i,t[0]+run), sp=ease('p'+i,t[1]), el=ease('e'+i,t[2]+mv*.6*(act?0:1));
    if(Math.abs(sw-(t[0]+run))>.01) moving=true; u.sw.rotation.z=sw; a.rotation.x=sp; u.el.rotation.z=el; });
  // Legs: running strides (or a backpedal), the ready crouch when still, and tucked knees in the air.
  const J=ease('j',jump,.5), air=Math.min(1,J/1.2), cr=ease('c',crouch,.15);
  let lowest=9; e.legs.forEach((L,i)=>{ const u=L.userData, sg=Math.sin(k+(i?Math.PI:0));
    let th=mv*.75*sg*(s.back?-.7:1)+cr*.55+air*.5, kn=-(mv*(.35+.75*Math.max(0,s.back?sg:-sg))+cr*1.0+air*.9);
    L.rotation.z=th; u.knee.rotation.z=kn; u.ank.rotation.z=-(th+kn)*.85;
    const y=C3_THIGH*Math.cos(th)+C3_SHIN*Math.cos(th+kn)+C3_FOOT; lowest=Math.min(lowest,y); });
  const hip=lowest; for(const L of e.legs) L.position.y=hip; e.up.position.y=hip;
  e.up.rotation.z=-(.08+cr*.32+mv*.1)+(J>.2?.12:0); // lean forward over the ball; straighter in the air
  e.body.position.y=J; if(e.tail) e.tail.rotation.z=-.18-mv*.25*Math.abs(Math.sin(k))-Math.min(.5,Math.abs(J-(P.jp||0))*.6); P.jp=J; if(Math.abs(J-jump)>.01||Math.abs(cr-crouch)>.01) moving=true;
  return moving;
}
