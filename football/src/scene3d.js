// 🧊 Football in the 3D view (shared/planner/view3d.js): the field from the flat drawing (yard
// lines, numbers and hash marks for the play's field size), goalposts at real sizes, pylons,
// stands and light towers, basic players in helmets and pads, and a football that flies in
// real arcs.
//
// Units: the field is 200 long, so 1 yard = YD = 1.667 units and 1 foot = FB3_FT = 0.556 units.
// Players are drawn 1.3 times real
// size so they read on a phone, in two looks (🧍 in the camera bar): Lifelike (shared/planner/athlete3d.js,
// painted and posed at the end of this file) and Simple. Their pose comes from the play: linemen in a three-point stance
// before the snap, the center snapping, the quarterback taking it under center or in the gun,
// handing off, pitching or throwing, receivers reaching for a catch, ball carriers tucking it,
// blockers driving their hands, and the kicker swinging a leg through.
//
// 🚩 Flag football (a play on the flag field, or any drill in flag mode): no helmets or pads. Players
// wear a jersey, shorts and a belt with a flag on each hip; a defender who gets to the ball carrier
// reaches down and pulls one. ♂/♀/⚥ picks boys, girls or mixed players, in flag and tackle.
import { V3, v3Box, v3Clamp, v3Cyl, v3Label, v3Mat, v3Pov, v3RR, v3Rod, v3Shadow, v3Size, v3X, v3Z } from '../../shared/planner/view3d.js';
import { v3AthFigure, v3AthKit, v3AthLoad, v3AthPalm, v3AthReach, v3PaintFace } from '../../shared/planner/athlete3d.js';
import { v3Look } from '../../shared/planner/rig3d.js';
import { v3Arch, v3Twill } from '../../shared/planner/uniform3d.js';
import { ACT } from '../../shared/planner/actions.js';
import { saveSettings } from '../../shared/planner/data.js';
import { G } from '../../shared/planner/g.js';
import { innerLabel, teamColor } from '../../shared/planner/state.js';
import { $, toast } from '../../shared/planner/util.js';
import { CY, FIELDS, SCENE3D, YD } from './sport.js';
import { fieldKey, geom, hashKey } from './markup.js';
import { fbIsFlag } from './ui.js';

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

// Who is playing: boys, girls or mixed (settings.players3d, the same setting basketball and volleyball
// use). Mixed goes by number and position, so every play has both.
const FB3_WHO=[['m','♂ Boys','boys'],['w','♀ Girls','girls'],['x','⚥ Mixed','girls and boys']];
V3.who=FB3_WHO; // the same choice in Settings (menu.js)
const fb3Who=()=>FB3_WHO.find(n=>n[0]===G.settings.players3d)||FB3_WHO[0];
SCENE3D.gender=o=>{ const w=fb3Who()[0]; return w==='x'?((o.num||(o.role||'').length+(o.role||' ').charCodeAt(0))%2?'m':'w'):w; };
SCENE3D.barHtml='<button data-act="fb3who" title="Players: boys, girls or mixed">♂ Boys</button>';
SCENE3D.barState=()=>{ const w=$('#v3bar [data-act="fb3who"]'); if(w) w.textContent=fb3Who()[1]; };
SCENE3D.redress=()=>{ V3.sig=''; V3.lastF=undefined; V3.dirty=true; }; // build the players again (new clothes)
ACT.fb3who=()=>{ const n=FB3_WHO[(FB3_WHO.indexOf(fb3Who())+1)%FB3_WHO.length]; G.settings.players3d=n[0]; saveSettings(); SCENE3D.redress(); SCENE3D.barState(); toast('Players: '+n[2]); };
const fb3Flag=()=>fieldKey()==='flag'||fbIsFlag();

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
  // Flag: flat orange markers on both sidelines at the edges of each no-run zone.
  if(f.S.noRun) for(const x of [f.gl+5*YD,f.mid-5*YD,f.mid+5*YD,f.gr-5*YD]) for(const y of [f.y0-1.2,f.y1+1.2]){ const m=new T.Mesh(new T.CylinderGeometry(.55,1,.35,16),v3Mat('#f97316')); m.position.set(v3X(x),.18,v3Z(y)); g.add(m); }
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

/* ---- who faces where ---- */
// Everyone lines up square to the line of scrimmage. Pass blockers, a dropping quarterback and defenders
// dropping into coverage go backward with their eyes on the play.
const fb3Dir=()=>{ const f=r=>G.drill.objects.find(o=>o.type==='player'&&o.role===r), c=f('C'), q=f('QB'); return c&&q&&Math.abs(c.x-q.x)>.5?Math.sign(c.x-q.x):0; };
SCENE3D.face=o=>{ const d=fb3Dir(); return !d||o.type!=='player'?undefined:(o.team==='B')===(d>0)?Math.PI:0; };
SCENE3D.backward=tr=>{ if(tr._bk!==undefined) return tr._bk; const d=fb3Dir(), o=G.drill.objects.find(q=>q.id===tr.actor), a=tr.S.pts[0], b=tr.S.pts[tr.S.pts.length-1]; if(!d||!o||o.type!=='player') return tr._bk=false;
  const up=(b.x-a.x)*d*(o.team==='B'?-1:1)/Math.max(1,tr.S.len), k=tr.l.kind; return tr._bk=up<-.35&&(k==='block'||(o.team==='B'?tr.S.len<14*YD&&['CB','S','LB','DB'].includes(o.role):o.role==='QB'||['OL','C','TE'].includes(o.role))); };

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
  const W=fb3What(tr,st), S=fb3S(), H=FB3_H[W.w], a=tr._fbh&&f>0?tr._fbh.y:H[0]*S, b=W.caught?H[1]*S:FB3_D/2, len=tr.S.len;
  // The arc on top, in real units: a snap or handoff stays low; a throw rises about 15% of its
  // length (a 40-yard pass peaks near 20 ft); kicks hang high.
  let arc=W.w==='snap'?(len>6*YD?.08*len:len>2*YD?.05*len:0):W.w==='hand'?0:W.w==='pitch'?.12*len:W.w==='throw'?.15*len+.5:W.w==='punt'?.4*len:.3*len;
  if(W.w==='snap'&&len<2*YD&&f>0) arc=0; // under center: the ball comes straight up into the hands
  if(f===0&&W.from){ const q=fb3InHand(W,raw,tr); if(q) return q; } // Lifelike: in the thrower's own hand
  if(f===0&&W.w==='throw') return Math.max(a,(6.6+.6*Math.sin(Math.PI*Math.min(1,raw/.27)))*S); // the wind-up: back by the ear
  let y=a+(b-a)*f+4*arc*f*(1-f); if(W.w==='snap'&&f>0&&len<2*YD) y=a+(b-a)*Math.sqrt(f);
  // Point the nose along the flight: a spiral on throws, end over end on kicks.
  const e=V3.objs.get(tr.actor), bl=e&&e.g.userData.ball;
  if(bl&&f>0&&f<1){ const S2=tr.S, i=Math.min(S2.pts.length-1,Math.max(1,Math.round(f*(S2.pts.length-1)))), q=S2.pts[i], p=S2.pts[i-1]; const yaw=Math.atan2(q.y-p.y,q.x-p.x);
    bl.yaw.rotation.y=-yaw; const dy=(b-a)+4*arc*(1-2*f), slope=Math.atan2(dy,len);
    if(W.w==='kick'||W.w==='punt'){ if(W.w==='kick') bl.pitch.rotation.z-=.35; else { bl.pitch.rotation.z=slope; bl.b.rotation.x+=.4; } }
    else { bl.pitch.rotation.z=slope; bl.b.rotation.x+=W.w==='throw'?.6:0; } }
  if(bl&&f>=1&&!W.caught){ bl.pitch.rotation.z=0; }
  if(bl&&f>0){ const h=tr._fbh, k=h?Math.max(0,1-f*3):0; bl.yaw.position.x=h?h.x*k:0; bl.yaw.position.z=h?h.z*k:0; bl.yaw.visible=true; bl.holder=f>=1&&W.to||null; }
  return Math.max(0,y-FB3_D/2); };
// A ball not on a ball line: on the ground before the snap, else where the last line left it.
SCENE3D.rest=(o,p,F,key)=>{ const hb=V3.objs.get(key), hk=hb&&hb.g.userData.ball; if(hk){ hk.yaw.position.x=hk.yaw.position.z=0; hk.yaw.visible=true; }
  if(F&&G.A&&hk&&V3.ballY.has(key)&&V3.ballY.get(key)>fb3S()){ const q=fb3Held(p,F,hk); if(q!==null) return q; } // Lifelike: held out in front, in both hands
  if(!F||!G.A||(G.A.si===0&&G.A.t<.05)){ V3.ballY.delete(key); const e=o&&V3.objs.get(o.id); if(e&&e.g.userData.ball){ e.g.userData.ball.pitch.rotation.z=0; e.g.userData.ball.yaw.rotation.y=0; } return 0; }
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
const FB3_SKIN=['#e3b48c','#c68e62','#8d5a3b','#f0c9a6','#a46f47'], FB3_HAIR=['#3b2a1e','#111111','#6b4423','#c9a25a','#1f1a17'], FB3_TH=1.45, FB3_SH=1.45, FB3_FOOT=.22;
SCENE3D.looks=['lifelike','simple']; SCENE3D.load=()=>v3AthLoad('football');
SCENE3D.figure=o=>v3Look()==='lifelike'&&V3.ath?fb3Lifelike(o):fb3Simple(o);
function fb3Simple(o){ const T=V3.T, g=new T.Group(), coach=o.type==='coach', flag=!coach&&fb3Flag(), W=!coach&&SCENE3D.gender(o)==='w', hair=FB3_HAIR[(o.num||0)%FB3_HAIR.length], jersey=coach?(o.color||'#334155'):(o.color||teamColor(o.team));
  const pants=coach?'#374151':o.team==='B'?'#e5e7eb':'#f8fafc', sock=coach?'#111827':jersey, skin=FB3_SKIN[(o.num||0)%FB3_SKIN.length], shorts=o.team==='B'?'#374151':'#111827', band=fb3Contrast(jersey), shell=coach?'#111827':jersey;
  const body=new T.Group(); g.add(body); g.add(v3Shadow(1.4));
  const legs=[]; for(const z of [-.36,.36]){ const hip=new T.Group(); hip.position.set(0,3,z);
    const knee=new T.Group(); knee.position.y=-FB3_TH; const ank=new T.Group(); ank.position.y=-FB3_SH;
    if(flag){ const n=W?.55:.85; // shorts, bare knees, crew socks
      hip.add(v3Box(W?.48:.56,n,W?.5:.56,shorts,0,-n/2+.08,0)); hip.add(v3Box(.4,FB3_TH-n+.1,.4,skin,0,-n-(FB3_TH-n)/2+.05,0));
      knee.add(v3Box(.34,FB3_SH-.5,.34,skin,0,-(FB3_SH-.5)/2,0)); knee.add(v3Box(.38,.6,.38,sock,0,-FB3_SH+.42,0)); }
    else { hip.add(v3Box(W?.5:.56,FB3_TH+.1,W?.5:.56,pants,0,-FB3_TH/2+.05,0)); // pants to the knee
      knee.add(v3Box(.5,.42,.5,pants,.02,-.05,0)); knee.add(v3Box(.38,FB3_SH-.3,.38,coach?pants:sock,0,-.2-(FB3_SH-.3)/2,0)); }
    ank.add(v3Box(.95,FB3_FOOT,.42,coach?'#e5e7eb':'#111827',.2,-FB3_FOOT/2,0)); // cleats
    knee.add(ank); hip.add(knee); body.add(hip); hip.userData={knee,ank}; legs.push(hip); }
  const up=new T.Group(); up.position.y=3; body.add(up);
  up.add(flag?v3Box(W?.82:.92,.2,W?1.12:1.3,band,0,.16,0):v3Box(.7,.35,W?1.05:1.15,'#111827',0,.1,0)); // belt
  // The flags: one on each hip, hung from the belt so they swing and trail behind a runner.
  const flags=[]; if(flag) for(const s of [-1,1]){ const h=new T.Group(); h.position.set(0,.16,s*(W?.62:.71)); h.add(v3Box(.34,1.5,.07,band,0,-.78,0)); h.add(v3Box(.2,.2,.14,'#111827',0,0,0)); up.add(h); flags.push(h); }
  const torso=flag?v3Cyl(W?.6:.72,W?.54:.6,1.95,jersey):v3Cyl(W?.64:.72,W?.56:.62,1.9,jersey); torso.scale.z=flag?(W?1.05:1.15):1.25; torso.position.y=1.05; up.add(torso);
  // Shoulder pads under the jersey: wide and squared off (a coach has none).
  if(flag){ const sh=new T.Mesh(new T.SphereGeometry(.8,16,10),v3Mat(jersey)); sh.scale.set(.82,.45,W?.95:1.2); sh.position.y=1.95; up.add(sh); }
  else if(!coach){ const pads=new T.Mesh(new T.SphereGeometry(.9,16,10),v3Mat(jersey)); pads.scale.set(.95,.55,W?1.36:1.5); pads.position.y=2.0; up.add(pads); }
  const neck=v3Cyl(.2,.22,.3,skin); neck.position.y=2.3; up.add(neck);
  // The helmet: a shell, a stripe down the middle, and a gray face mask in front.
  const hd=new T.Group(); hd.position.y=2.78; up.add(hd);
  if(coach){ hd.add(new T.Mesh(new T.SphereGeometry(.42,16,12),v3Mat(skin))); const cap=new T.Mesh(new T.SphereGeometry(.45,16,10,0,Math.PI*2,0,Math.PI*.5),v3Mat('#111827')); hd.add(cap); hd.add(v3Box(.5,.06,.6,'#111827',.4,.02,0)); }
  else if(flag){ // no helmet: a head of hair and a headband in the jersey color for the girls' ponytails
    hd.add(new T.Mesh(new T.SphereGeometry(.44,18,14),v3Mat(skin))); const hr=new T.Mesh(new T.SphereGeometry(W?.49:.47,18,12,0,Math.PI*2,0,Math.PI*(W?.56:.5)),v3Mat(hair)); hr.position.set(-.04,.04,0); hr.rotation.z=.25; hd.add(hr);
    if(W){ const hb=new T.Mesh(new T.TorusGeometry(.45,.05,8,28),v3Mat(jersey)); hb.rotation.x=Math.PI/2; hb.rotation.y=-.25; hb.position.set(0,.13,0); hd.add(hb); } }
  else { const sh=new T.Mesh(new T.SphereGeometry(.55,18,14),v3Mat(shell)); sh.scale.set(1.05,1,.95); hd.add(sh);
    hd.add(v3Box(1.08,.12,.14,'#f8fafc',-.02,.28,0).rotateZ(.25));
    const fm='#9ca3af'; hd.add(v3Box(.08,.08,.7,fm,.6,-.05,0)); hd.add(v3Box(.08,.08,.6,fm,.55,-.28,0)); hd.add(v3Box(.08,.4,.08,fm,.62,-.15,0));
    for(const s of [-1,1]) hd.add(v3Box(.4,.08,.08,fm,.42,-.12,s*.36)); }
  // Girls: a ponytail, out from under the helmet in tackle. It swings as she runs.
  let tail=null; if(W){ tail=new T.Group(); tail.position.set(flag?-.42:-.52,flag?.12:-.12,0); tail.userData.out=flag?0:-.75; // over the shoulder pads
    const tie=new T.Mesh(new T.SphereGeometry(.16,10,8),v3Mat(hair)), pt=v3Cyl(.15,.06,.95,hair,10); pt.position.set(-.1,-.48,0); pt.rotation.z=-.15; tail.add(tie,pt); hd.add(tail); }
  const az=flag?(W?.72:.86):(W?.88:.95), arms=[]; for(const z of [-az,az]){ const spread=new T.Group(); spread.position.set(0,1.95,z); const sw=new T.Group(); spread.add(sw);
    if(flag){ sw.add(v3Box(.4,.6,.4,jersey,0,-.25,0)); sw.add(v3Box(.29,.55,.29,skin,0,-.8,0)); } // short sleeves
    else sw.add(v3Box(W?.36:.4,1.1,W?.36:.4,jersey,0,-.5,0));
    const el=new T.Group(); el.position.y=-1.05; sw.add(el);
    el.add(v3Box(.3,.95,.3,skin,0,-.48,0)); el.add(v3Box(.34,.3,.28,coach?skin:'#111827',0,-1.05,0)); // gloves
    let held=null; if(flag){ held=v3Box(.34,1.4,.07,'#facc15',.05,-1.75,0); held.visible=false; el.add(held); } // a flag this player pulled
    up.add(spread); spread.userData={sw,el,held}; arms.push(spread); }
  // A ball tucked in the right arm, shown while this player runs with it.
  const tk=new T.Group(); const tm=new T.Mesh(new T.SphereGeometry(.5,16,10),v3Mat('#7c3f1d')); tm.scale.set(FB3_L/fb3S()*1.0,FB3_D/fb3S(),FB3_D/fb3S()); tk.add(tm); tk.position.set(.55,1.25,.6); tk.rotation.z=.5; tk.visible=false; up.add(tk);
  const S=fb3S(), lab=v3Label(innerLabel(o),jersey,1/S); lab.position.y=7.4; g.add(lab); g.scale.setScalar(S);
  const e={g,legs,arms,up,body,hd,tk,coach,flags,band,tail,lab,mv:0,roll:0,pose:fb3Pose,P:{}}; fb3Pose(e,{ph:0,mv:0}); return e; }

// The flag color: yellow, or red or sky blue when the jersey is too close to that.
const fb3Rgb=c=>{ const m=/^#?([0-9a-f]{6})$/i.exec(c||''), n=m?parseInt(m[1],16):0; return [n>>16,n>>8&255,n&255]; };
function fb3Contrast(jersey){ const j=fb3Rgb(jersey); return ['#facc15','#ef4444','#38bdf8'].find(c=>Math.hypot(...fb3Rgb(c).map((v,i)=>v-j[i]))>140)||'#38bdf8'; }
// Pulling flags. When a defender gets within reach of the player with the ball, the pull is noted on
// the carrier (e.pulls: who, and when in the play), one flag comes off the belt and shows in the
// defender's hand. Going back to an earlier moment in the play, or stopping, puts it back.
// Returns how close this player is to pulling: 0 (nobody near) to 1 (got it).
const FB3_REACH=5.2, FB3_PULL=3.2; // field units between the two players' middles: about 3 yards and 2 yards
function fb3Pull(e){ if(!e.flags||!e.flags.length) return 0; const now=G.A?G.A.si*100+Math.max(0,G.A.t):-1;
  e.pulls=(e.pulls||[]).filter(p=>p.at<=now&&G.A);
  if(!G.A) return 0; let best=0, got=null;
  for(const c of V3.objs.values()){ if(c===e||!c.flags||!c.flags.length||c.o.team===e.o.team) continue; const mine=(c.pulls||[]).find(p=>p.by===e.o.id&&p.at<=now); if(mine){ got=c; best=1; }
    if(!c.tk.visible) continue; const d=Math.hypot(c.g.position.x-e.g.position.x,c.g.position.z-e.g.position.z); if(d>FB3_REACH) continue;
    if(d<FB3_PULL&&!mine&&(c.pulls||[]).length<2){ (c.pulls=c.pulls||[]).push({by:e.o.id,at:now}); got=c; best=1; }
    best=Math.max(best,(FB3_REACH-d)/(FB3_REACH-FB3_PULL)); }
  const h=e.arms[1].userData.held; if(h){ h.visible=!!got; if(got) h.material=v3Mat(got.band); }
  return Math.min(1,best); }

// Arm angles [swing, spread, elbow] for the left (0) and right (1) arm. Swing: 0 hangs down,
// π/2 points straight ahead, π straight up. Spread: + out from the body on the right arm.
const FB3_A={ready:[[.3,-.12,.6],[.3,.12,.6]],block:[[1.5,-.25,.35],[1.5,.25,.35]],punch:[[1.35,-.3,1.2],[1.35,.3,1.2]],
  cock:[[1.5,-.1,.5],[2.6,.35,1.7]],release:[[.9,-.2,.6],[1.9,.05,.2]],follow:[[.4,-.4,.6],[.6,-.6,.4]],
  give:[[1.2,-.15,.25],[1.2,.15,.25]],pocket:[[1.9,.3,1.9],[.8,.1,1.4]],catch:[[2.35,-.12,.2],[2.35,.12,.2]],tuck:[[.35,-.1,.8],[.55,.15,1.95]],
  uc:[[1.15,-.05,.6],[1.15,.05,.6]],tuckL:[[.35,-.1,.8],[-.2,.16,1.72]],gunL:[[.95,-.02,.75],[.95,.02,.75]],gun:[[1.2,-.25,1.3],[1.2,.25,1.3]],kick:[[1.2,-1.1,.3],[.2,.6,.3]],snapArm:[[.4,-.2,.3],[-.9,.05,.1]],pull:[[.7,-.3,.5],[1.15,.1,.05]],held:[[.3,-.12,.6],[2.75,.15,.1]]};
const fb3Mix=(a,b,k)=>a.map((r,i)=>r.map((v,j)=>v+(b[i][j]-v)*Math.max(0,Math.min(1,k))));
// A ball tucked under an arm is drawn by its carrier, so the loose ball that follows the flat
// timeline is hidden while someone near it has it.
function fb3OneBall(){ const has=[]; for(const c of V3.objs.values()) if(c.tk&&c.tk.visible) has.push(c.g.position);
  for(const b of V3.objs.values()) if(b.o&&b.o.type==='puck') b.g.visible=!has.some(q=>Math.hypot(q.x-b.g.position.x,q.z-b.g.position.z)<4.5); }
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
    if(role==='C'){ crouch=e.ath?1.6:1.25; lean=e.ath?1.38:1.0; arms=[[.4,-.3,.9],[1.15,.05,.1]]; }
    else if(FB3_LINE.has(role)&&!(e.ath&&e.flags)){ crouch=e.ath?1.6:1.2; lean=e.ath?1.38:1.05; arms=[[.9,-.4,1.4],[1.2,.15,.05]]; }
    else if(role==='QB'){ const c=G.drill.objects.find(q=>q.type==='player'&&q.role==='C'), uc=c&&Math.hypot(c.x-o.x,c.y-o.y)<2.4*YD; crouch=uc?.85:e.ath?.75:.45; lean=uc?.55:e.ath?.42:.3; arms=uc?FB3_A.uc:e.ath?FB3_A.gunL:FB3_A.gun; }
    else if(o.type==='player'){ crouch=.7; lean=.4; arms=[[.6,-.15,.9],[.6,.15,.9]]; } }
  e.fb={pre:pre&&mv<.2,mine,kind,f}; const fr=mine.from, to=mine.to, w=act?act.w:fr?fr.f:0;
  if(fr&&fr.f<1&&(act||fr.f>0)){ const W=fr.W.w;
    if(W==='snap'){ crouch=1.2; lean=.95; arms=w<.27?fb3Mix([[.4,-.3,.9],[1.15,.05,.1]],FB3_A.snapArm,w/.27):fb3Mix(FB3_A.snapArm,FB3_A.block,(w-.27)/.4); }
    else if(W==='throw'){ arms=w<.27?fb3Mix(FB3_A.ready,FB3_A.cock,w/.24):w<.4?fb3Mix(FB3_A.cock,FB3_A.release,(w-.27)/.13):fb3Mix(FB3_A.release,FB3_A.follow,(w-.4)/.3); crouch=e.ath?.4:.15; lean=w>.27&&w<.6?.35:.15; }
    else if(W==='hand'||W==='pitch'){ arms=w<.45?fb3Mix(FB3_A.ready,FB3_A.give,w/.25):fb3Mix(FB3_A.give,FB3_A.ready,(w-.45)/.4); }
    else if(W==='kick'||W==='punt'){ arms=FB3_A.kick; lean=.05; legK=w; } }
  else if(to&&to.f>(to.W.w==='hand'?.15:.55)&&to.f<1.0001&&!(fr)){ arms=to.W.w==='hand'?FB3_A.pocket:FB3_A.catch; if(to.W.w==='throw') lean=.0; }
  else if(carry){ arms=e.ath?FB3_A.tuckL:FB3_A.tuck; lean=.2+mv*.1; }
  else if(kind==='block'){ const bk=Math.min(1,f*3); arms=fb3Mix(FB3_A.ready,FB3_A.block,bk); if(f>.3) arms=fb3Mix(FB3_A.block,FB3_A.punch,.5+.5*Math.sin(f*14)); lean=.45; crouch=e.ath?1.05:.7; }
  // Flag: a defender near the ball carrier drops the hips and reaches for the belt, then holds the flag up.
  const pull=e.o&&!carry&&!fr?fb3Pull(e):0, showing=pull>=1&&mv<.35;
  if(pull>0&&!to){ arms=showing?FB3_A.held:fb3Mix(arms,FB3_A.pull,pull*1.6); if(!showing){ crouch=Math.max(crouch,.75*pull); lean=Math.max(lean,.12+.5*pull); } }
  e.tk.visible=!!carry||(!!(to&&to.f>=1)&&!fr);
  fb3OneBall();
  const ease=(key,v,r=.3)=>{ const ov=P[key]===undefined?v:P[key]; const n=ov+(v-ov)*r; P[key]=n; return n; };
  let moving=false; const runA=(act||fr||carry||kind==='block'||(to&&to.f>.15))?0:1;
  e.arms.forEach((a,i)=>{ const u=a.userData, t=arms[i], run=mv*runA*.8*Math.sin(k+(i?0:Math.PI)), tuckRun=carry&&i===0?mv*.8*Math.sin(k+Math.PI):0;
    const sw=ease('s'+i,t[0]+run+tuckRun), sp=ease('p'+i,t[1]), el=ease('e'+i,t[2]+mv*.5*runA);
    if(Math.abs(sw-(t[0]+run+tuckRun))>.01) moving=true; u.sw.rotation.z=sw; a.rotation.x=-sp; u.el.rotation.z=el; });
  const cr=ease('c',crouch,.18), stride=e.ath?ease('step',fr&&fr.W.w==='throw'&&w<.75?fb3Sm(.08,.27,w):0,.35):0; let lowest=e.ath?0:9; // stride: a passer steps into the throw
  e.legs.forEach((L,i)=>{ const u=L.userData, sg=Math.sin(k+(i?Math.PI:0));
    const c2=e.ath?cr*(1-.65*mv):cr; let th=mv*.8*sg*(s.back?-.7:1)+c2*.6, kn=-(mv*(.4+.8*Math.max(0,s.back?sg:-sg))+c2*1.05); // on the move a crouch opens up
    if(cr>.9&&i===1&&!mv){ th+=.15; kn-=.2; } // the stance: one foot staggered back
    if(stride){ th+=(i?-1:1)*stride*.55; if(i) kn-=stride*.35; }
    if(legK!=null&&i===1){ const q=legK; th=q<.27?-.9*q/.27:q<.45?-.9+2.7*(q-.27)/.18:1.8-1.6*Math.min(1,(q-.45)/.4); kn=q<.27?-1.4*q/.27:q<.45?-1.4+1.4*(q-.27)/.18:-.2; }
    if(legK!=null&&i===0){ th=.15; kn=-.35; }
    L.rotation.z=th; u.knee.rotation.z=kn; u.ank.rotation.z=-(th+kn)*.85;
    const y=FB3_TH*Math.cos(th)+FB3_SH*Math.cos(th+kn)+FB3_FOOT; if(legK==null||i===0) lowest=e.ath?Math.max(lowest,y):Math.min(lowest,y); });
  for(const L of e.legs) L.position.y=lowest; e.up.position.y=lowest;
  const ln=ease('l',lean,.2); e.up.rotation.z=-ln; e.hd.rotation.z=Math.min(.9,ln*.8); // keep the eyes up in a stance
  // Flags hang straight at rest and trail back on the run, fluttering; so does a ponytail.
  if(e.flags) e.flags.forEach((h,i)=>{ h.rotation.z=ln-mv*(.95+.22*Math.sin(k*1.7+i*2.1)); h.rotation.x=(i?-1:1)*(.08+mv*.1*Math.abs(Math.sin(k*1.3+i))); h.visible=!(e.pulls&&e.pulls.length>(i?0:1)); });
  if(e.tail) e.tail.rotation.z=e.tail.userData.out+ln*(e.ath?-.75:.2)-mv*(e.tail.userData.out?.4:1)*(.55+.2*Math.sin(k*2));
  if(Math.abs(cr-crouch)>.01||Math.abs(ln-lean)>.01) moving=true;
  return moving; }


/* ---- 🧍 Lifelike players (shared/planner/athlete3d.js, shared/vendor/models/athlete-football.glb) ---- */
// Jersey numbers by position when the roster has none, the way teams number them.
const FB3_NUMS={QB:[1,18],RB:[20,29],FB:[30,49],WR:[80,89],TE:[81,89],OL:[60,79],C:[50,59],DL:[90,99],DE:[90,99],DT:[70,79],LB:[40,59],CB:[21,29],S:[30,39],DB:[20,39],K:[5,9],P:[4,9]};
function fb3Num(o){ const [a,b]=FB3_NUMS[o.role]||[10,49], n=b-a+1, same=G.drill.objects.filter(p=>p.type==='player'&&p.team===o.team&&p.role===o.role), i=Math.max(0,same.findIndex(p=>p.id===o.id)); return a+(i*3+(o.team==='B'?1:0)+(o.role||'').length)%n; }
const FB3_BIG=new Set(['OL','C','DL','DT','DE','G','T','NT']), FB3_LEAN=new Set(['WR','CB','DB','S','K','P']), fb3Build=(k,o)=>k.coach?'coach':k.flag?'flag':FB3_BIG.has(o.role)?'big':FB3_LEAN.has(o.role)?'lean':'mid';
// A point pushed toward or away from the line x=cx, z=cz.
const fb3Fat=(x,y,z,cx,cz,kx,kz=kx)=>[cx+(x-cx)*kx,y,cz+(z-cz)*kz], fb3Sm=(a,b,v)=>{ const t=v3Clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); };
const FB3_SHAPES={
  big:(x,y,z,p)=>{ const s=Math.sign(z); if(p===0&&y>3){ const b=Math.exp(-Math.pow((y-3.65)/.5,2)); return fb3Fat(x,y,z,0,0,1.05+(x>0?.24:.08)*b,1.03+.15*b); } if(p===0||p===18) return fb3Fat(x,y,z,0,y<2.9?s*.31:0,1.1,y<2.9?1.1:1.08); if(p===10&&y>2.95&&y<3.2) return fb3Fat(x,y,z,0,0,1.14,1.09); if(p===19) return fb3Fat(x,y,z,0,s*.74,1.14); return [x,y,z]; },
  lean:(x,y,z,p)=>{ const s=Math.sign(z); if(p===0&&y>3) return fb3Fat(x,y,z,0,0,.92,y>4.2?.93:.92); if(p===0) return fb3Fat(x,y,z,0,s*.31*fb3Sm(3,2.5,y),.93); if(p===10&&y>2.95&&y<3.2) return fb3Fat(x,y,z,0,0,.94); if(p===19) return fb3Fat(x,y,z,0,s*.74,.9); if(p===22) return fb3Fat(x,y,z,0,s*.76,.92); return [x,y,z]; },
  coach:(x,y,z,p)=>{ const s=Math.sign(z), t=fb3Sm(4,4.7,y); if(p===0&&y>3) return fb3Fat(x,y,z,-.02*t,0,1-.27*t,1-.27*t); if(p===22) return [x*.76,y-.05*fb3Sm(4.8,5.2,y),s*.72+(z-s*.76)*.74]; if(p===19) return fb3Fat(x,y,z,0,s*.74,1.12); if(p===0) return fb3Fat(x,y,z,0,s*.31*fb3Sm(3,2.5,y),y<1.6?1.12:1.02); return [x,y,z]; }};
// Flag: the jersey without pads, the coach's way, on an athletic build.
FB3_SHAPES.flag=(x,y,z,p)=>{ const s=Math.sign(z); if(p===0&&y>3){ const t=fb3Sm(3.9,4.7,y); return fb3Fat(x,y,z,-.02*t,0,1-.27*t,1-.27*t); } return p===22?[x*.72,y-.07*fb3Sm(4.8,5.2,y),s*.71+(z-s*.76)*.68]:p===19?fb3Fat(x,y,z,0,s*.74,1.02-.34*fb3Sm(4,4.26,y)):[x,y,z]; }; // slim under the sleeve, so the arm stays inside it
// Girls: on top of the build, narrower through the waist, shoulders, arms and legs, with a finer face.
const fb3Bell=(v,m,w)=>Math.exp(-Math.pow((v-m)/w,2)/2);
const fb3Girl=(f,flag)=>(x0,y0,z0,p)=>{ let [x,y,z]=f(x0,y0,z0,p); const s=Math.sign(z);
  if(p===0&&y>3){ const w=fb3Sm(3.02,3.4,y), k=1-w*(.05+.1*fb3Bell(y,3.66,.3)+.04*fb3Sm(4.3,4.8,y)); return [x*(1-.06*w),y,z*k]; }
  if(p===22) return flag?[x*.92,y,z-s*.045]:[x*.95,y,z-s*.05]; if(p===19||p===7||p===16||(p===1&&y0<3.4)) return fb3Fat(x,y,z,0,s*.74,.84); if(p===18||p===0||p===27) return fb3Fat(x,y,z,0,y<2.75?s*.31:0,y<2.75?.93:1); 
  if(p===2||(flag&&(p===13||p===14||p===15||p>=23&&p<=26))||(flag&&p===1&&y0>5.4)){ const h=y-5.35, j=p===2?fb3Sm(.34,-.02,h):0, up=p===13?1.05:1; if(p===2&&x>.3) x=.3+(x-.3)*.62; return [-.03+(x+.03)*(.95-.07*j)*up,5.35+h*.96+.02*j,z*(.93-.2*j)*up]; }
  return [x,y,z]; };
// Texture layout: see make-athlete-football.mjs. 768 px is once around the body.
function fb3Paint(x,k,C){ const W=768, band=(y0,y1,c,x0=0,x1=W)=>{ x.fillStyle=c; x.fillRect(x0,y0,x1-x0,y1-y0); }, home=k.team!=='B', dark=C.main;
  v3PaintFace(x,k,{beard:k.w?0:[0,.0,.35,.6,.8][k.h%5],tight:true,women:k.w});
  const clip=(y0,y1,f)=>{ x.save(); x.beginPath(); x.rect(0,y0,W,y1-y0); x.clip(); f(); x.restore(); }, seam=f=>{ f(0); f(W); };
  if(k.coach){ // a quarter-zip in the team's color, khakis-or-black pants down to the shoe
    const pants='#1b2130'; band(0,471,C.main); band(491,615,C.main); band(634,942,pants); band(0,20,C.third); clip(0,471,()=>{ seam(c=>{ band(0,150,C.second,c-3,c+3); }); for(const c of [192,576]) band(60,471,C.third,c-34,c+34); });
    if(C.word) clip(0,471,()=>{ x.save(); v3Twill(x,C.word,W-70,120,{size:30,fill:C.second,sx:.8,max:110}); x.restore(); }); }
  else { const pants=k.flag?(home?'#111827':'#374151'):home?(C.second==='#ffffff'||C.second==='#0f172a'?'#e9edf2':C.second):'#f4f6f8';
    band(0,471,dark); band(491,615,dark); band(634,840,pants); band(860,942,dark); if(k.flag) band(860,908,k.skin); // crew socks
   
    // Jersey: collar, a yoke seam, the name across the chest, big numbers front and back.
    band(0,13,C.second); clip(0,471,()=>{ x.strokeStyle=C.third; x.globalAlpha=.55; x.lineWidth=3; seam(c=>{ x.beginPath(); x.moveTo(c-150,40); x.quadraticCurveTo(c,64,c+150,40); x.stroke(); }); x.globalAlpha=1;
      seam(c=>{ if(C.word) v3Arch(x,C.word,c,72,{size:C.word.length>8?32:40,fill:C.second,edge:C.third,w:7,sx:.8,max:250}); if(k.num) v3Twill(x,k.num,c,C.word?178:162,{size:C.word?150:176,fill:C.second,edge:C.third,w:18,sx:.8}); });
      if(k.last) v3Twill(x,k.last,384,82,{size:42,fill:C.second,sx:.78,max:330,font:'"Arial Narrow","Helvetica Neue",Helvetica,Arial,sans-serif',weight:800}); if(k.num) v3Twill(x,k.num,384,200,{size:190,fill:C.second,edge:C.third,w:20,sx:.8}); });
    // Sleeves: a number on the shoulder and stripes at the hem.
    clip(491,615,()=>{ band(585,592,C.second); band(595,605,C.second); band(592,595,C.third); for(const c of [192,576]) if(k.num) v3Twill(x,k.num,c,546,{size:46,fill:C.second,edge:C.third,w:5,sx:2.7}); });
    // Pants: a stripe down each outside seam (left leg's at 96, right leg's at 672). Socks: stripes.
    if(k.flag) clip(634,840,()=>{ for(const c of [96,672]) band(668,840,C.main,c-12,c+12); }); else clip(634,840,()=>{ for(const [c,y0] of [[96,668],[672,668]]){ band(y0,840,C.main,c-17,c+17); band(y0,840,pants==='#e9edf2'||pants==='#f4f6f8'?C.third:'#ffffff',c-5,c+5); } for(const c of [192,576]){ band(634,668,C.main,c-17,c+17); } });
    if(k.flag) band(912,918,C.second); else { band(880,888,C.second); band(892,900,C.second); }
    // Helmet: the shell with the team's initial on each side (an original mark, no team's logo).
    band(384,580,C.main,780,1002); band(608,806,C.main,780,1002);
    for(const [cy,cx] of [[474,889],[700,885]]){ x.fillStyle=C.second; x.beginPath(); x.ellipse(cx-(cy<600?8:-8),cy,50,42,0,0,7); x.fill(); v3Twill(x,(C.word||C.team||'C')[0].toUpperCase(),cx-(cy<600?8:-8),cy,{size:62,fill:C.main,edge:C.third,w:4}); } }
  // Cloth: folds at the sides and the small of the back, mesh under the arms.
  x.save(); for(const [c,w,a] of [[192,70,.2],[576,70,.2],[384,150,.05]]){ const g=x.createLinearGradient(c-w,0,c+w,0); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(.5,`rgba(0,0,0,${a})`); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(c-w,60,w*2,411); }
  const gb=x.createLinearGradient(0,380,0,471); gb.addColorStop(0,'rgba(0,0,0,0)'); gb.addColorStop(1,'rgba(0,0,0,.22)'); x.fillStyle=gb; x.fillRect(0,380,W,91);
  x.globalAlpha=.06; x.fillStyle='#000'; for(let y=0;y<615;y+=6) for(let i=(y/6%2)*3;i<W;i+=6) x.fillRect(i,y,2,2); x.restore(); }
const FB3_LIFE={name:'football',top:7.35,pose:fb3Pose,life:fb3Life,key:(k,o)=>'fb'+o.team+(k.flag?'f':'')+(k.w?'w':''),paint:fb3Paint,kit:o=>{ const k=v3AthKit(o,fb3Num(o)); k.team=o.team; k.flag=!k.coach&&fb3Flag(); k.w=!k.coach&&SCENE3D.gender(o)==='w'; return k; },
  rough:[.6,[[0,0,.75,1,.85],[.77,.37,.98,.79,.22]]], scale:(k,o)=>(({big:1.045,lean:.975,coach:.97})[fb3Build(k,o)]||1)*(k.w?.96:1),
  parts:(k,C,o)=>{ const b=fb3Build(k,o), h=k.h, skill=!FB3_BIG.has(o.role), gl=['#12161d','#f4f6f8',C.main][h%3], shoe=['#f8fafc','#12161d'][(h>>>3)%2];
    const hairs=['hairBig','hairTail','hairBun','hairBraid','tie'], hc=Object.fromEntries(hairs.map(n=>[n,n==='tie'?C.second:k.hair]));
    if(k.coach) return {pal:{skin:k.skin,arm:C.main,glove:k.skin,shoe:'#e9edf2',sole:'#cbd5e1',cap:C.main,hairShort:k.hair,headset:'#111827'},fold:['shell','mask','visor','dark','white','accent','band','leg','shorts','belt',...hairs],shape:FB3_SHAPES.coach,shapeKey:'coach',shZ:.6};
    // Girls: a ponytail or a braid; under a helmet it comes out at the neck. In flag also a bun.
    const style=k.w?['hairTail','hairBraid',k.flag?'hairBun':'hairTail','hairTail'][h%4]:k.flag&&['hairBig','','',''][(h>>>4)%4], off=hairs.filter(n=>n!==style&&!(n==='tie'&&k.w&&k.flag&&style!=='hairBun')), shape=k.w?fb3Girl(FB3_SHAPES[b]||((...q)=>q.slice(0,3)),k.flag):FB3_SHAPES[b], shapeKey=b+(k.w?'w':'');
    if(k.flag) return {pal:{skin:k.skin,arm:k.skin,leg:k.skin,glove:h%3?gl:k.skin,shoe,sole:shoe==='#f8fafc'?'#dfe5ec':'#2a303a',hairShort:k.hair,belt:fb3Contrast(C.main),band:C.second,...hc},fold:['cap','headset','shell','mask','visor','dark','white','accent','pants','band',...off],shape,shapeKey,shZ:k.w?.56:.6};
    const fold=['cap','headset','hairShort','leg','shorts','belt',...off]; if(!(skill&&o.role!=='QB'&&h%4===1)) fold.push('visor'); if(h%3!==0) fold.push('band');
    return {pal:{skin:k.skin,arm:h%4===2?(C.dark?C.second:'#12161d'):k.skin,glove:o.role==='QB'?k.skin:gl,shoe,sole:shoe==='#f8fafc'?'#dfe5ec':'#2a303a',accent:C.second,mask:h%2&&C.second!=='#ffffff'?C.second:'#8b929d',dark:'#14171c',visor:'#0a0f18',band:['#f8fafc','#12161d'][(h>>>1)%2],...hc},fold,shape,shapeKey,shZ:b==='big'?.8:b==='lean'?.7:.74}; }};
function fb3Lifelike(o){ const T=V3.T, e=v3AthFigure({...o},FB3_LIFE); e.o=o;
  // The tucked ball rides on the right forearm.
  const tk=new T.Group(), tm=new T.Mesh(new T.SphereGeometry(.5,16,10),v3Mat('#7c3f1d')), S=fb3S(); tm.scale.set(FB3_D/S,FB3_L/S,FB3_D/S); tk.add(tm); tk.position.set(.16,-.62,-.16); tk.visible=false; e.arms[1].userData.el.add(tk); e.tk=tk; e.girl=e.kit.w;
  const tail=e.hd.getObjectByName('tail'); if(e.girl&&tail){ e.tail=tail; tail.userData.out=e.kit.flag?0:-.2; if(!e.kit.flag) tail.position.set(-.45,.1,0); } // out from under the helmet, over the pads
  // Flag: one flag on each hip, swung by fb3Pose, and one in the hand for a defender who pulls it.
  if(e.kit.flag){ e.band=fb3Contrast(e.kit.jersey); e.flags=[-1,1].map(s=>{ const h=new T.Group(); h.position.set(0,3.1-FB3_TH-FB3_SH-FB3_FOOT,s*.62); h.add(v3Box(.3,1.45,.05,e.band,0,-.76,0)); h.add(v3Box(.17,.17,.1,'#14171c',0,0,0)); e.up.add(h); return h; });
    const held=v3Box(.3,1.4,.05,e.band,.05,-1.6,0); held.visible=false; e.arms[1].userData.el.add(held); e.arms[1].userData.held=held; for(const q of [...e.flags,held]) q.traverse(m=>{ m.castShadow=true; }); }
  tk.traverse(m=>{ m.castShadow=true; }); return e; }

/* ---- hands on the ball, the grass and the man in front ---- */
// The ball waiting to be thrown or handed off sits in the passer's hand; it leaves from there.
function fb3InHand(W,raw,tr){ const e=V3.objs.get(W.from), k=V3.objs.get(tr.actor), bl=k&&k.g.userData.ball; if(!e||!e.ath||!bl||W.w==='snap'||W.w==='kick') return null;
  const q=v3AthPalm(e,1), l=v3AthPalm(e,0), two=W.w==='throw'?v3Clamp(1-raw/.1,0,1)*.5:.5; q.lerp(l,two); const p0=tr.S.pts[0], x=q.x-v3X(p0.x), z=q.z-v3Z(p0.y), y=q.y+FB3_D*.35; tr._fbh={x,y,z}; bl.yaw.position.x=x; bl.yaw.position.z=z; bl.yaw.visible=true; bl.yaw.rotation.y=e.g.rotation.y; bl.pitch.rotation.z=.35; return Math.max(0,y-FB3_D/2); }
// A ball somebody is standing with (the quarterback after the snap): out in front of the chest.
function fb3Held(p,F,bl){ const near=q=>{ const w=F.pos[q.o.id]||q.o; return Math.hypot(w.x-p.x,w.y-p.y); };
  // Whoever has it keeps it: a teammate running past does not take it out of his hands.
  let e=bl.holder&&V3.objs.get(bl.holder)||null; if(e&&(!e.ath||near(e)>4.5)) e=null;
  if(!e){ let bd=3.2; for(const q of V3.objs.values()) if(q.ath&&!q.coach){ const d=near(q); if(d<bd){ bd=d; e=q; } } } bl.holder=e?e.o.id:null; if(!e) return null;
  if(e.tk.visible){ bl.yaw.visible=false; return 3.4*fb3S(); }
  const S=e.g.scale.x, h=-e.g.rotation.y, w=F.pos[e.o.id]||e.o; bl.yaw.position.x=w.x-p.x+(Math.cos(h)*.95-Math.sin(h)*.18)*S; bl.yaw.position.z=w.y-p.y+(Math.sin(h)*.95+Math.cos(h)*.18)*S; bl.yaw.rotation.y=e.g.rotation.y+.5; bl.pitch.rotation.z=.25; return 4.15*S; }
let _fbv=null;
function fb3Life(e,s){ const T=V3.T, S=e.g.scale.x, P=e.P, {pre,mine,kind,f}=e.fb||{}, role=e.o.role||'', L=(x,y,z)=>e.g.localToWorld(_fbv.set(x,y,z)); _fbv=_fbv||new T.Vector3(); let moving=false;
  const ease=(key,v,r=.25)=>{ const o=P[key]===undefined?v:P[key], n=o+(v-o)*r; if(Math.abs(n-v)>.01) moving=true; P[key]=n; return n; };
  const line=!!pre&&(role==='C'||FB3_LINE.has(role)&&!e.flags); e.stiff=ease('stiff',line?.85:0); const gl=ease('grass',line?1:0,.2), fr=mine&&mine.from, W=fr&&fr.f<1?fr.W.w:'';
  if(gl>.02){ e.g.updateMatrixWorld(true); const ball=role==='C'&&fb3Ball(e,3.4*S); if(ball) v3AthReach(e,1,ball,gl); else v3AthReach(e,1,L(2.0,.33,.3),gl); }
  // Feet apart when they are set, widest on the line.
  const wd=ease('wide',line?.2:(1-(s.mv||0))*(kind==='block'?.2:pre?.12:.09),.2); e.legs.forEach((q,i)=>{ q.rotation.x=(i?-1:1)*wd; q.userData.ank.rotation.x=-(i?-1:1)*wd; });
  // Throwing: the shoulders wind back, then whip through ahead of the arm; the wrist snaps.
  if(W==='throw'){ const w=fr.f, k=(a,b)=>fb3Sm(a,b,w); e.chest.rotation.y+=-.75*k(0,.2)+1.25*k(.22,.36)-.5*k(.5,.9); e.up.rotation.y+=-.3*k(0,.2)+.5*k(.2,.34)-.2*k(.5,.9); e.hands[1].rotation.z=.5*k(.05,.2)-1.2*k(.26,.36)+.7*k(.5,.9); moving=true; }
  else if(!line&&!(e.tk&&e.tk.visible)&&W!=='kick'){ // Both hands to a ball that is here or on its way in.
    const b=fb3Ball(e,(mine&&mine.to?4.2:2.1)*S), k=ease('ball',b&&b.y>1.6*S&&(!W||W!=='punt')?1:0,.3); if(b&&k>.02){ const h=-e.g.rotation.y, sx=-Math.sin(h)*.13*S, sz=Math.cos(h)*.13*S; const far=1-v3Clamp((Math.hypot(b.x-e.g.position.x,b.z-e.g.position.z)/S-1.9)/2.2,0,1); for(const i of [0,1]){ const q=i?1:-1; v3AthReach(e,i,{x:b.x+q*sx,y:b.y-.04*S,z:b.z+q*sz},k*far,[-.1,-1,.55]); } } }
  // Blocking: hands inside, on the other man's chest plate.
  if(kind==='block'&&f>.25){ let m=null, bd=4.4*S; for(const q of V3.objs.values()) if(q.legs&&q!==e&&q.o.team!==e.o.team&&q.o.type==='player'){ const d=q.g.position.distanceTo(e.g.position); if(d<bd){ bd=d; m=q; } }
    const k=ease('blk',m?.9:0); if(m){ const h=-e.g.rotation.y, u=v3Clamp(1-.62*S/Math.max(bd,.1),.3,1), px=e.g.position.x+(m.g.position.x-e.g.position.x)*u, pz=e.g.position.z+(m.g.position.z-e.g.position.z)*u; for(const i of [0,1]){ const q=i?.26:-.26; v3AthReach(e,i,{x:px-Math.sin(h)*q*S,y:4.0*S,z:pz+Math.cos(h)*q*S},k); } } } else P.blk=0;
  return moving; }
// The nearest drawn ball within r of this player: {x,y,z} at its middle.
function fb3Ball(e,r){ let best=null; const see=g=>{ const k=g&&g.userData.ball; if(!k||!g.visible||!k.yaw.visible) return; const x=g.position.x+k.yaw.position.x, z=g.position.z+k.yaw.position.z, y=g.position.y+FB3_D/2, d=Math.hypot(x-e.g.position.x,z-e.g.position.z); if(d<r&&y<9*e.g.scale.x){ r=d; best={x,y,z}; } }; for(const q of V3.objs.values()) if(q.o.type==='puck') see(q.g); for(const q of V3.ghosts) if(q.puck) see(q.g); return best; }
