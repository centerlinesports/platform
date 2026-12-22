// 🧊 Football in the 3D view (shared/planner/view3d.js): the field from the flat drawing (yard
// lines, numbers and hash marks for the play's field size), goalposts at real sizes, pylons,
// stands and light towers, basic players in helmets and pads, and a football that flies in
// real arcs.
//
// Units: the field is 200 long, so 1 yard = YD = 1.667 units and 1 foot = FB3_FT = 0.556 units.
// Players are basic figures (Kurt is holding lifelike or detailed ones), drawn 1.3 times real
// size so they read on a phone. Their pose comes from the play: linemen in a three-point stance
// before the snap, the center snapping, the quarterback taking it under center or in the gun,
// handing off, pitching or throwing, receivers reaching for a catch, ball carriers tucking it,
// blockers driving their hands, and the kicker swinging a leg through.
import { V3, v3Box, v3Cyl, v3Label, v3Mat, v3Pov, v3RR, v3Rod, v3Shadow, v3Size, v3X, v3Z } from '../../shared/planner/view3d.js';
import { ACT } from '../../shared/planner/actions.js';
import { G } from '../../shared/planner/g.js';
import { innerLabel, teamColor } from '../../shared/planner/state.js';
import { toast } from '../../shared/planner/util.js';
import { CY, FIELDS, SCENE3D, YD } from './sport.js';
import { fieldKey, geom, hashKey } from './markup.js';

const FB3_FT=YD/3;
// Goalposts (rule sizes): the crossbar is 10 ft up, its inside edge over the end line. High
// school and 8-man: 23 ft 4 in wide, uprights at least 10 ft over the bar. College: 18 ft 6 in,
// uprights 20 ft over (NCAA minimum). NFL: 18 ft 6 in, uprights 35 ft over. The base sits 6 ft
// behind the end line, padded to 6 ft, with a gooseneck reaching forward to the bar.
const FB3_POSTS={hs:{w:70/3,up:10},college:{w:18.5,up:20},nfl:{w:18.5,up:35}};
const fb3Style=()=>FIELDS[G.settings.field]||FIELDS.stripes;
// How big things are drawn: figure "feet" → units (v3Size is 1.25 × scale × Settings size).
const fb3S=()=>v3Size();

SCENE3D.acts={pass:'pass',shot:'kick'};
SCENE3D.hold={pass:true}; // the ball waits in the hands for the wind-up (throws, snaps, handoffs)
SCENE3D.scoreboard=false; SCENE3D.lamps=false; SCENE3D.endZoom=.62; // End: closer in, from behind the offense
SCENE3D.mirror=()=>false; SCENE3D.arena=()=>false; // grass: no ice reflection, no hockey arena
SCENE3D.sky=on=>on?'#8ec5ec':'#a9d3f0';
SCENE3D.sig=()=>[fieldKey(),hashKey(),G.settings.field||'',G.drill&&G.drill.nets===false?0:1].join(',');
// 🏈 QB in the camera bar (where hockey has 🥅 Goalie): ride along with the quarterback.
SCENE3D.goalieBtn='<button data-act="fb3qb" title="See the play through the quarterback’s eyes">🏈 QB</button>';
ACT.fb3qb=()=>{ const qb=G.drill.objects.find(o=>o.type==='player'&&o.role==='QB')||G.drill.objects.find(o=>o.type==='player'&&o.team!=='B');
  if(!qb){ toast('This play has no quarterback: tap 👁 Player, then any player'); return; } v3Pov(qb.id); };

/* ---- the stadium: goalposts, pylons, stands and light towers ---- */
SCENE3D.scenery=walls=>{ const T=V3.T, g=new T.Group(), f=geom(), F=fb3Style(); walls.add(g);
  // Grass all around the field (the flat drawing covers the field and a few yards past it).
  const grass=new T.Mesh(new T.PlaneGeometry(1600,1600),v3Mat(F.bg)); grass.rotation.x=-Math.PI/2; grass.position.y=-.3; grass.material=grass.material.clone(); grass.material.depthWrite=false; grass.renderOrder=-1; g.add(grass); // drawn first, under everything (a huge plane can cover the field in software WebGL)
  for(const c of V3.scene.children) if(c.isMesh&&c!==V3.ice&&c.geometry.type==='PlaneGeometry') c.visible=false; // the arena's dark floor (y -.05) showed through at low angles: the grass replaces it
  // A running track around the field, like most high school stadiums.
  const tr=v3RR(f.x0-12,f.y0-12,f.x1+12,f.y1+12,f.h/2+12); tr.holes.push(v3RR(f.x0-6.5,f.y0-6.5,f.x1+6.5,f.y1+6.5,f.h/2+6.5,true));
  const track=new T.Mesh(new T.ShapeGeometry(tr,32),v3Mat('#b4533a')); track.rotation.x=-Math.PI/2; track.position.y=-.02; g.add(track);
  // Pylons: orange, 18 in tall, at the inside corners of each end zone (goal line and end line).
  for(const x of [f.x0,f.gl,f.gr,f.x1]) for(const y of [f.y0,f.y1]){ const p=v3Box(4/12*FB3_FT*1.6,1.5*FB3_FT*1.6,4/12*FB3_FT*1.6,'#f97316',v3X(x),.75*FB3_FT*1.6,v3Z(y)); g.add(p); }
  // Goalposts on both end lines (none on a flag field, or when the play hides them).
  if(!f.S.noPosts&&G.drill.nets!==false){ const P=FB3_POSTS[f.k==='full'?hashKey():'hs'], hw=P.w/2*FB3_FT, bar=10*FB3_FT, top=bar+P.up*FB3_FT, Y='#facc15', rr=.22*FB3_FT;
    for(const [x,dir] of [[f.x0,-1],[f.x1,1]]){ const X=v3X(x), Z=v3Z(CY), bx=X+dir*6*FB3_FT;
      g.add(v3Rod([bx,0,Z],[bx,bar-1.5*FB3_FT,Z],rr*1.6,Y)); // the base post
      const pad=v3Cyl(.7*FB3_FT,.7*FB3_FT,6*FB3_FT,'#1e3a8a',14); pad.position.set(bx,3*FB3_FT,Z); g.add(pad);
      g.add(v3Rod([bx,bar-1.5*FB3_FT,Z],[bx-dir*1.5*FB3_FT,bar,Z],rr*1.4,Y)); g.add(v3Rod([bx-dir*1.5*FB3_FT,bar,Z],[X,bar,Z],rr*1.4,Y)); // the gooseneck
      g.add(v3Rod([X,bar,Z-hw],[X,bar,Z+hw],rr,Y)); // the crossbar
      for(const s of [-1,1]){ g.add(v3Rod([X,bar,Z+s*hw],[X,top,Z+s*hw],rr*.85,Y));
        const rib=v3Box(.1*FB3_FT,3.5*FB3_FT,.33*FB3_FT,'#ef4444',X,top+1.75*FB3_FT,Z+s*hw); g.add(rib); } } } // wind ribbons on top
  // Stands along both sidelines: rows of benches climbing away from the field, and a press box.
  const rows=['#94a3b8','#8391a7','#748199','#66728a','#59647c','#4c566d','#404a5f','#353e51'], len=Math.min(150,(f.x1-f.x0)*.75);
  for(const side of [-1,1]) rows.forEach((c,i)=>{ const zz=side<0?v3Z(f.y0)-16-i*2.2:v3Z(f.y1)+16+i*2.2, h=(i+1)*1.25*FB3_FT*1.6; g.add(v3Box(len,h,2.2,c,0,h/2,zz)); });
  const pz=v3Z(f.y0)-16-rows.length*2.2-2; g.add(v3Box(40,8,6,'#334155',0,rows.length*1.25*FB3_FT*1.6+4,pz)); g.add(v3Box(38,2.4,.2,'#bfdbfe',0,rows.length*1.25*FB3_FT*1.6+5,pz+3.05));
  // Light towers at the four corners, aimed at the field.
  for(const sx of [-1,1]) for(const sz of [-1,1]){ const x=sx*(len/2+18), z=sz>0?v3Z(f.y1)+22:v3Z(f.y0)-22, H=55;
    g.add(v3Rod([x,0,z],[x,H,z],.5,'#94a3b8')); const bank=v3Box(1,5,9,'#fefce8',x,H+2,z); bank.rotation.y=Math.atan2(-z,x)+Math.PI/2; g.add(bank); }
};

/* ---- the football ---- */
// A real ball is 11 in long and 6.7 in across; it is drawn 1.6 times that so it shows from the stands.
const FB3_L=11/12*FB3_FT*1.6, FB3_D=6.7/12*FB3_FT*1.6;
SCENE3D.ball=o=>{ const T=V3.T, g=new T.Group();
  const one=()=>{ const yaw=new T.Group(), pitch=new T.Group(), b=new T.Group(); yaw.add(pitch); pitch.add(b);
    const m=new T.Mesh(new T.SphereGeometry(.5,20,14),v3Mat('#7c3f1d')); m.scale.set(FB3_L,FB3_D,FB3_D); b.add(m);
    for(const s of [-1,1]){ const st=new T.Mesh(new T.CylinderGeometry(FB3_D*.4,FB3_D*.4,FB3_L*.05,14,1,true),v3Mat('#f8fafc')); st.rotation.z=Math.PI/2; st.position.x=s*FB3_L*.3; st.scale.set(1,1,1); b.add(st); }
    b.add(v3Box(FB3_L*.3,FB3_D*.08,FB3_D*.1,'#f8fafc',0,FB3_D*.49,0)); // the laces
    yaw.position.y=FB3_D/2; return {yaw,pitch,b}; };
  if(o&&o.type==='pucks'){ // a ball bag: a few balls on the ground
    for(const [a,c,r] of [[0,0,.2],[FB3_L*.9,FB3_D*.6,1.2],[-FB3_L*.5,-FB3_D*1.1,2.2],[FB3_L*.2,FB3_D*1.3,.7]]){ const k=one(); k.yaw.position.set(a,FB3_D/2,c); k.yaw.rotation.y=r; g.add(k.yaw); } return g; }
  const k=one(); g.add(k.yaw); g.userData.ball=k; return g; };

/* ---- who throws, hands off, snaps or kicks, and how high the ball flies ---- */
const fb3Near=(pos,p,r)=>{ let best=null, bd=r; for(const o of G.drill.objects) if(o.type==='player'||o.type==='coach'){ const q=pos[o.id]||o, d=Math.hypot(q.x-p.x,q.y-p.y); if(d<bd){ bd=d; best=o; } } return best; };
// What a ball line is: snap (from the center), handoff (short), pitch (backward toss), throw, or
// kick (a Kick line: punt if the kicker holds it, else off the ground). Kept on the track.
function fb3What(tr,st){ if(tr._fb) return tr._fb; const p0=tr.S.pts[0], p1=tr.S.pts[tr.S.pts.length-1], len=tr.S.len, from=fb3Near(st.startPos,p0,4);
  const end={...st.startPos}; for(const t of st.tracks) if(t.actor) end[t.actor]=t.S.pts[t.S.pts.length-1]; const to=fb3Near(end,p1,2.6);
  let w; if(tr.l.kind==='shot') w=from&&from.role==='P'?'punt':'kick';
  else if(from&&from.role==='C') w='snap';
  else if(len<4*YD) w='hand';
  else if(len<12*YD&&from&&to&&Math.abs(p1.x-p0.x)<len*.75) w='pitch';
  else w='throw';
  return tr._fb={w,from:from&&from.id,to:to&&to.id,caught:!!to}; }
// Heights in figure feet (scaled by fb3S): where the ball leaves the hand or foot, and where it ends.
const FB3_H={snap:[.4,3.4],hand:[3.4,3.4],pitch:[3.8,4],throw:[6.6,5.2],kick:[.4,5],punt:[3,5]};
SCENE3D.lift=(k,f,tr,raw)=>{ if(k!=='pass'&&k!=='shot') return null; const st=G.A&&G.A.steps[G.A.si]; if(!st) return null;
  const W=fb3What(tr,st), S=fb3S(), H=FB3_H[W.w], a=H[0]*S, b=W.caught?H[1]*S:FB3_D/2, len=tr.S.len;
  // The arc on top, in real units: a snap or handoff stays low; a throw rises about 15% of its
  // length (a 40-yard pass peaks near 20 ft); kicks hang high.
  let arc=W.w==='snap'?(len>6*YD?.08*len:len>2*YD?.05*len:0):W.w==='hand'?0:W.w==='pitch'?.12*len:W.w==='throw'?.15*len+.5:W.w==='punt'?.4*len:.3*len;
  if(W.w==='snap'&&len<2*YD&&f>0) arc=0; // under center: the ball comes straight up into the hands
  if(f===0&&W.w==='throw') return Math.max(a,(6.6+.6*Math.sin(Math.PI*Math.min(1,raw/.27)))*S); // the wind-up: back by the ear
  let y=a+(b-a)*f+4*arc*f*(1-f); if(W.w==='snap'&&f>0&&len<2*YD) y=a+(b-a)*Math.sqrt(f);
  // Point the nose along the flight: a spiral on throws, end over end on kicks.
  const e=V3.objs.get(tr.actor), bl=e&&e.g.userData.ball;
  if(bl&&f>0&&f<1){ const S2=tr.S, i=Math.min(S2.pts.length-1,Math.max(1,Math.round(f*(S2.pts.length-1)))), q=S2.pts[i], p=S2.pts[i-1]; const yaw=Math.atan2(q.y-p.y,q.x-p.x);
    bl.yaw.rotation.y=-yaw; const dy=(b-a)+4*arc*(1-2*f), slope=Math.atan2(dy,len);
    if(W.w==='kick'||W.w==='punt'){ if(W.w==='kick') bl.pitch.rotation.z-=.35; else { bl.pitch.rotation.z=slope; bl.b.rotation.x+=.4; } }
    else { bl.pitch.rotation.z=slope; bl.b.rotation.x+=W.w==='throw'?.6:0; } }
  if(bl&&f>=1&&!W.caught){ bl.pitch.rotation.z=0; }
  return Math.max(0,y-FB3_D/2); };
// A ball not on a ball line: on the ground before the snap, else where the last line left it.
SCENE3D.rest=(o,p,F,key)=>{ if(!F||!G.A||(G.A.si===0&&G.A.t<.05)){ V3.ballY.delete(key); const e=o&&V3.objs.get(o.id); if(e&&e.g.userData.ball){ e.g.userData.ball.pitch.rotation.z=0; e.g.userData.ball.yaw.rotation.y=0; } return 0; }
  return V3.ballY.has(key)?V3.ballY.get(key):0; };

/* ---- gear: goalposts placed as objects, dummies, bags, sleds, ladders, hurdles, markers ---- */
SCENE3D.thing=o=>{ const T=V3.T, g=new T.Group(), c=o.color, put=()=>{ g.position.set(v3X(o.x),0,v3Z(o.y)); g.rotation.y=-(o.rot||0)*Math.PI/180; return {g}; };
  if(o.type==='net'){ const P=FB3_POSTS.hs, hw=P.w/2*FB3_FT, bar=10*FB3_FT, Y='#facc15'; g.add(v3Rod([1.6,0,0],[1.6,bar,0],.3,Y)); g.add(v3Rod([1.6,bar,0],[0,bar,0],.25,Y));
    g.add(v3Rod([0,bar,-hw],[0,bar,hw],.22,Y)); for(const s of [-1,1]) g.add(v3Rod([0,bar,s*hw],[0,bar+P.up*FB3_FT,s*hw],.2,Y)); return put(); }
  if(o.type==='dummy'){ const m=v3Cyl(.9,.9,5.5*FB3_FT*1.3,c||'#1f2937',16); m.position.y=2.75*FB3_FT*1.3; g.add(m); g.add(v3Box(1.6,.3,1.6,'#111827',0,.15,0)); g.add(v3Cyl(.95,.95,.5,'#facc15',16).translateY(4*FB3_FT*1.3)); return put(); }
  if(o.type==='bag'){ const m=v3Cyl(.55,.55,4*FB3_FT*1.3,c||'#dc2626',14); m.rotation.x=Math.PI/2; m.position.y=.55; g.add(m); return put(); }
  if(o.type==='sled'){ g.add(v3Box(6,.25,1.2,'#475569',0,.12,0)); for(const s of [-1,1]){ g.add(v3Box(.8,2.8,1.8,c||'#1d4ed8',.6,1.7,s*1.7)); g.add(v3Rod([-.8,.2,s*1.7],[-.8,2.8,s*1.7],.12,'#94a3b8')); } return put(); }
  if(o.type==='ladder'){ for(const s of [-1,1]) g.add(v3Box(10*FB3_FT*1.3,.08,.12,c||'#facc15',0,.04,s*.9)); for(let i=0;i<=8;i++) g.add(v3Box(.12,.08,1.8,c||'#facc15',(i/8-.5)*10*FB3_FT*1.3,.04,0)); return put(); }
  if(o.type==='hurdle'){ for(const s of [-1,1]) g.add(v3Rod([0,0,s*1.1],[0,1.1,s*1.1],.07,'#94a3b8')); g.add(v3Box(.12,.2,2.3,c||'#f97316',0,1.1,0)); return put(); }
  if(o.type==='disc'){ const m=new T.Mesh(new T.CylinderGeometry(.7,.9,.2,16),v3Mat(c||'#facc15')); m.position.y=.1; g.add(m); return put(); }
  if(o.type==='pole'){ g.add(v3Rod([0,0,0],[0,5*FB3_FT*1.3,0],.12,c||'#facc15')); g.add(v3Box(.6,.1,.6,'#111827',0,.05,0)); return put(); }
  return undefined; };

/* ---- the players: a basic figure in a helmet, shoulder pads, pants and cleats ---- */
const FB3_SKIN=['#e3b48c','#c68e62','#8d5a3b','#f0c9a6','#a46f47'], FB3_TH=1.45, FB3_SH=1.45, FB3_FOOT=.22;
SCENE3D.figure=o=>{ const T=V3.T, g=new T.Group(), coach=o.type==='coach', jersey=coach?(o.color||'#334155'):(o.color||teamColor(o.team));
  const pants=coach?'#374151':o.team==='B'?'#e5e7eb':'#f8fafc', sock=coach?'#111827':jersey, skin=FB3_SKIN[(o.num||0)%FB3_SKIN.length], shell=coach?'#111827':jersey;
  const body=new T.Group(); g.add(body); g.add(v3Shadow(1.4));
  const legs=[]; for(const z of [-.36,.36]){ const hip=new T.Group(); hip.position.set(0,3,z);
    const knee=new T.Group(); knee.position.y=-FB3_TH; const ank=new T.Group(); ank.position.y=-FB3_SH;
    hip.add(v3Box(.56,FB3_TH+.1,.56,pants,0,-FB3_TH/2+.05,0)); // pants to the knee
    knee.add(v3Box(.5,.42,.5,pants,.02,-.05,0)); knee.add(v3Box(.38,FB3_SH-.3,.38,coach?pants:sock,0,-.2-(FB3_SH-.3)/2,0));
    ank.add(v3Box(.95,FB3_FOOT,.42,coach?'#e5e7eb':'#111827',.2,-FB3_FOOT/2,0)); // cleats
    knee.add(ank); hip.add(knee); body.add(hip); hip.userData={knee,ank}; legs.push(hip); }
  const up=new T.Group(); up.position.y=3; body.add(up);
  up.add(v3Box(.7,.35,1.15,'#111827',0,.1,0)); // belt
  const torso=v3Cyl(.72,.62,1.9,jersey); torso.scale.z=1.25; torso.position.y=1.05; up.add(torso);
  // Shoulder pads under the jersey: wide and squared off (a coach has none).
  if(!coach){ const pads=new T.Mesh(new T.SphereGeometry(.9,16,10),v3Mat(jersey)); pads.scale.set(.95,.55,1.5); pads.position.y=2.0; up.add(pads); }
  const neck=v3Cyl(.2,.22,.3,skin); neck.position.y=2.3; up.add(neck);
  // The helmet: a shell, a stripe down the middle, and a gray face mask in front.
  const hd=new T.Group(); hd.position.y=2.78; up.add(hd);
  if(coach){ hd.add(new T.Mesh(new T.SphereGeometry(.42,16,12),v3Mat(skin))); const cap=new T.Mesh(new T.SphereGeometry(.45,16,10,0,Math.PI*2,0,Math.PI*.5),v3Mat('#111827')); hd.add(cap); hd.add(v3Box(.5,.06,.6,'#111827',.4,.02,0)); }
  else { const sh=new T.Mesh(new T.SphereGeometry(.55,18,14),v3Mat(shell)); sh.scale.set(1.05,1,.95); hd.add(sh);
    hd.add(v3Box(1.08,.12,.14,'#f8fafc',-.02,.28,0).rotateZ(.25));
    const fm='#9ca3af'; hd.add(v3Box(.08,.08,.7,fm,.6,-.05,0)); hd.add(v3Box(.08,.08,.6,fm,.55,-.28,0)); hd.add(v3Box(.08,.4,.08,fm,.62,-.15,0));
    for(const s of [-1,1]) hd.add(v3Box(.4,.08,.08,fm,.42,-.12,s*.36)); }
  const arms=[]; for(const z of [-.95,.95]){ const spread=new T.Group(); spread.position.set(0,1.95,z); const sw=new T.Group(); spread.add(sw);
    sw.add(v3Box(.4,1.1,.4,jersey,0,-.5,0)); const el=new T.Group(); el.position.y=-1.05; sw.add(el);
    el.add(v3Box(.3,.95,.3,skin,0,-.48,0)); el.add(v3Box(.34,.3,.28,coach?skin:'#111827',0,-1.05,0)); // gloves
    up.add(spread); spread.userData={sw,el}; arms.push(spread); }
  // A ball tucked in the right arm, shown while this player runs with it.
  const tk=new T.Group(); const tm=new T.Mesh(new T.SphereGeometry(.5,16,10),v3Mat('#7c3f1d')); tm.scale.set(FB3_L/fb3S()*1.0,FB3_D/fb3S(),FB3_D/fb3S()); tk.add(tm); tk.position.set(.55,1.25,.6); tk.rotation.z=.5; tk.visible=false; up.add(tk);
  const S=fb3S(), lab=v3Label(innerLabel(o),jersey,1/S); lab.position.y=7.4; g.add(lab); g.scale.setScalar(S);
  const e={g,legs,arms,up,body,hd,tk,coach,lab,mv:0,roll:0,pose:fb3Pose,P:{}}; fb3Pose(e,{ph:0,mv:0}); return e; };

// Arm angles [swing, spread, elbow] for the left (0) and right (1) arm. Swing: 0 hangs down,
// π/2 points straight ahead, π straight up. Spread: + out from the body on the right arm.
const FB3_A={ready:[[.3,-.12,.6],[.3,.12,.6]],block:[[1.5,-.25,.35],[1.5,.25,.35]],punch:[[1.35,-.3,1.2],[1.35,.3,1.2]],
  cock:[[1.5,-.1,.5],[2.6,.35,1.7]],release:[[.9,-.2,.6],[1.9,.05,.2]],follow:[[.4,-.4,.6],[.6,-.6,.4]],
  give:[[1.2,-.15,.25],[1.2,.15,.25]],pocket:[[1.9,.3,1.9],[.8,.1,1.4]],catch:[[2.35,-.12,.2],[2.35,.12,.2]],tuck:[[.35,-.1,.8],[.55,.15,1.95]],
  uc:[[1.15,-.05,.6],[1.15,.05,.6]],gun:[[1.2,-.25,1.3],[1.2,.25,1.3]],kick:[[1.2,-1.1,.3],[.2,.6,.3]],snapArm:[[.4,-.2,.3],[-.9,.05,.1]]};
const fb3Mix=(a,b,k)=>a.map((r,i)=>r.map((v,j)=>v+(b[i][j]-v)*Math.max(0,Math.min(1,k))));
const FB3_LINE=new Set(['OL','C','DL','TE']);
// Has the ball been snapped yet in this play? (No snap line: never in a stance.)
function fb3Snap(){ if(!G.A){ const cs=G.drill.objects.filter(o=>o.type==='player'&&o.role==='C'); return {has:G.drill.lines.some(l=>l.kind==='pass'&&cs.some(c=>Math.hypot(l.points[0].x-c.x,l.points[0].y-c.y)<4)),done:false}; } // not playing: the stance if the play has a snap
  const S=G.A.steps; let at=null;
  for(let i=0;i<S.length&&!at;i++) for(const tr of S[i].tracks) if(tr.l.kind==='pass'&&fb3What(tr,S[i]).w==='snap'){ at={i,tr}; break; }
  if(!at) return {has:false}; const t=Math.max(0,G.A.t); return {has:true,done:G.A.si>at.i}; } // linemen hold the stance through the snap step, then fire out
// This player's ball line in the current step: one they are throwing (from) or about to catch (to).
function fb3Mine(e){ const st=G.A&&G.A.steps[G.A.si]; if(!st) return {}; const t=Math.max(0,G.A.t), r={};
  for(const tr of st.tracks){ if(tr.l.kind!=='pass'&&tr.l.kind!=='shot') continue; const W=fb3What(tr,st), f=Math.min(1,Math.max(0,(t-(tr.delay||0))/(tr.move||tr.dur)));
    if(W.from===e.o.id&&!r.from) r.from={W,f,tr}; if(W.to===e.o.id&&W.w!=='snap'&&!r.to) r.to={W,f,tr}; } return r; }
function fb3Pose(e,s){ const {ph=0,mv=0,act,kind,f=0}=s, k=ph*3.3, P=e.P, o=e.o||{}, role=o.role||'';
  let arms=FB3_A.ready, crouch=.25*(1-mv), lean=.12+mv*.12, legK=null, carry=kind==='carry';
  const sn=fb3Snap(), pre=sn.has&&!sn.done, mine=e.o?fb3Mine(e):{};
  if(pre&&mv<.2){ // before the snap: stances
    if(role==='C'){ crouch=1.25; lean=1.0; arms=[[.4,-.3,.9],[1.15,.05,.1]]; }
    else if(FB3_LINE.has(role)){ crouch=1.2; lean=1.05; arms=[[.9,-.4,1.4],[1.2,.15,.05]]; }
    else if(role==='QB'){ const c=G.drill.objects.find(q=>q.type==='player'&&q.role==='C'), uc=c&&Math.hypot(c.x-o.x,c.y-o.y)<2.4*YD; crouch=uc?.85:.45; lean=uc?.55:.3; arms=uc?FB3_A.uc:FB3_A.gun; }
    else if(o.type==='player'){ crouch=.7; lean=.4; arms=[[.6,-.15,.9],[.6,.15,.9]]; } }
  const fr=mine.from, to=mine.to, w=act?act.w:fr?fr.f:0;
  if(fr&&fr.f<1&&(act||fr.f>0)){ const W=fr.W.w;
    if(W==='snap'){ crouch=1.2; lean=.95; arms=w<.27?fb3Mix([[.4,-.3,.9],[1.15,.05,.1]],FB3_A.snapArm,w/.27):fb3Mix(FB3_A.snapArm,FB3_A.block,(w-.27)/.4); }
    else if(W==='throw'){ arms=w<.27?fb3Mix(FB3_A.ready,FB3_A.cock,w/.24):w<.4?fb3Mix(FB3_A.cock,FB3_A.release,(w-.27)/.13):fb3Mix(FB3_A.release,FB3_A.follow,(w-.4)/.3); crouch=.15; lean=w>.27&&w<.6?.35:.15; }
    else if(W==='hand'||W==='pitch'){ arms=w<.45?fb3Mix(FB3_A.ready,FB3_A.give,w/.25):fb3Mix(FB3_A.give,FB3_A.ready,(w-.45)/.4); }
    else if(W==='kick'||W==='punt'){ arms=FB3_A.kick; lean=.05; legK=w; } }
  else if(to&&to.f>(to.W.w==='hand'?.15:.55)&&to.f<1.0001&&!(fr)){ arms=to.W.w==='hand'?FB3_A.pocket:FB3_A.catch; if(to.W.w==='throw') lean=.0; }
  else if(carry){ arms=FB3_A.tuck; lean=.2+mv*.1; }
  else if(kind==='block'){ const bk=Math.min(1,f*3); arms=fb3Mix(FB3_A.ready,FB3_A.block,bk); if(f>.3) arms=fb3Mix(FB3_A.block,FB3_A.punch,.5+.5*Math.sin(f*14)); lean=.45; crouch=.7; }
  e.tk.visible=!!carry||(!!(to&&to.f>=1)&&!fr);
  const ease=(key,v,r=.3)=>{ const ov=P[key]===undefined?v:P[key]; const n=ov+(v-ov)*r; P[key]=n; return n; };
  let moving=false; const runA=(act||fr||carry||kind==='block'||(to&&to.f>.15))?0:1;
  e.arms.forEach((a,i)=>{ const u=a.userData, t=arms[i], run=mv*runA*.8*Math.sin(k+(i?0:Math.PI)), tuckRun=carry&&i===0?mv*.8*Math.sin(k+Math.PI):0;
    const sw=ease('s'+i,t[0]+run+tuckRun), sp=ease('p'+i,t[1]), el=ease('e'+i,t[2]+mv*.5*runA);
    if(Math.abs(sw-(t[0]+run+tuckRun))>.01) moving=true; u.sw.rotation.z=sw; a.rotation.x=-sp; u.el.rotation.z=el; });
  const cr=ease('c',crouch,.18); let lowest=9;
  e.legs.forEach((L,i)=>{ const u=L.userData, sg=Math.sin(k+(i?Math.PI:0));
    let th=mv*.8*sg*(s.back?-.7:1)+cr*.6, kn=-(mv*(.4+.8*Math.max(0,s.back?sg:-sg))+cr*1.05);
    if(cr>.9&&i===1&&!mv){ th+=.15; kn-=.2; } // the stance: one foot staggered back
    if(legK!=null&&i===1){ const q=legK; th=q<.27?-.9*q/.27:q<.45?-.9+2.7*(q-.27)/.18:1.8-1.6*Math.min(1,(q-.45)/.4); kn=q<.27?-1.4*q/.27:q<.45?-1.4+1.4*(q-.27)/.18:-.2; }
    if(legK!=null&&i===0){ th=.15; kn=-.35; }
    L.rotation.z=th; u.knee.rotation.z=kn; u.ank.rotation.z=-(th+kn)*.85;
    const y=FB3_TH*Math.cos(th)+FB3_SH*Math.cos(th+kn)+FB3_FOOT; if(legK==null||i===0) lowest=Math.min(lowest,y); });
  for(const L of e.legs) L.position.y=lowest; e.up.position.y=lowest;
  const ln=ease('l',lean,.2); e.up.rotation.z=-ln; e.hd.rotation.z=Math.min(.9,ln*.8); // keep the eyes up in a stance
  if(Math.abs(cr-crouch)>.01||Math.abs(ln-lean)>.01) moving=true;
  return moving; }
