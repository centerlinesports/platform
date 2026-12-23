// 🧊 Soccer in the 3D view (shared/planner/view3d.js): the pitch from the flat drawing, goals with
// nets at real size, corner flags, a small stadium, the ball (rolling passes, lofted crosses and
// corners, throw-ins, shots into the net) and what the players do with it (shared/planner/
// court3d.js figures in soccer kit: kicks, headers, throw-ins, a goalkeeper who dives). Two looks (🧍 in the
// camera bar): Lifelike (shared/planner/athlete3d.js, painted and finished at the end of this file) and Simple.
//
// Units: the pitch is 105 × 68 m drawn 200 units long, so 1 metre = MU = 1.905 units. Goals and
// lines are real size; players and the ball are drawn bigger (SCENE3D.scale) so they read on a phone.
//
// The drawing only says "pass" or "shot", so sc3Info() works out the kind of ball from where it
// is played, once per line, and everything else (height, spin, poses) follows from that:
//   ground  rolls along the grass (the usual pass)
//   loft    corners, crosses into the box, passes over 28 m, and an 18 m or longer pass with an
//           opponent standing in its lane. A parabola whose peak is g·t²/8 for the
//           line's time (at least 13% of its length, so a slowed-down or short cross still floats)
//   throw   starts on a touchline: from the hands, over the head
//   head    the next touch after a loft into the box, if it is a shot or a short pass
//   shot    toward a goal it goes in and drops down the netting; over a wall when one is there
import { V3, v3Box, v3Cyl, v3Mat, v3Net, v3Rod, v3Shadow, v3Size, v3X, v3Z } from '../../shared/planner/view3d.js';
import { v3FigureCourt } from '../../shared/planner/court3d.js';
import { v3AthFigure, v3AthKit, v3AthLoad, v3AthReach, v3PaintFace } from '../../shared/planner/athlete3d.js';
import { v3Look } from '../../shared/planner/rig3d.js';
import { v3Colors, v3Mix, v3Twill } from '../../shared/planner/uniform3d.js';
import { ACT } from '../../shared/planner/actions.js';
import { saveSettings } from '../../shared/planner/data.js';
import { G } from '../../shared/planner/g.js';
import { at } from '../../shared/planner/geometry.js';
import { teamColor } from '../../shared/planner/state.js';
import { $, textOn, toast } from '../../shared/planner/util.js';
import { CY, FIELDS, FL, FW, GOAL, MU, SCENE3D } from './sport.js';

const SC3_BALL=.2*MU;      // ball radius: 1.8 times a real one
const SC3_HOLD=.27;        // the part of a kick's time spent on the wind-up (view3d's V3_HOLD)
const SC3_REACH=1.2;       // how far in front of a player the ball sits, in units
const sc3H=ft=>ft*v3Size()*1.04; // a height on the figure (feet) in units
const sc3Clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), sc3Ease=v=>{ v=sc3Clamp(v); return v*v*(3-2*v); };

SCENE3D.acts={pass:'pass',shot:'shot'};
SCENE3D.hold={pass:true}; // passes wait for the wind-up too, not only shots
SCENE3D.scoreboard=false; SCENE3D.lamps=false;
// The End camera comes in close enough to fit what the drill uses side to side, not always the whole width.
Object.defineProperty(SCENE3D,'endZoom',{get(){ let w=0; for(const o of G.drill.objects) w=Math.max(w,Math.abs(o.y-CY)); for(const l of G.drill.lines) for(const p of l.points) w=Math.max(w,Math.abs(p.y-CY)); return sc3Clamp((w+5)/(FW/2+8),.38,.9)*.95; }});
SCENE3D.mirror=()=>false; SCENE3D.arena=()=>false; // grass: no reflection, no indoor arena
SCENE3D.sky=on=>on?'#8fc6ea':'#a9d3f0';
SCENE3D.sig=()=>G.settings.field||'';

/* ---- 🧍 who the players are: women, men or mixed (settings.players3d) ---- */
const SC3_WHO=[['x','⚥ Mixed','Mixed (coed)'],['w','♀ Women','Women'],['m','♂ Men','Men']];
V3.who=SC3_WHO; // the same choice in Settings (menu.js)
const sc3Who=()=>SC3_WHO.find(n=>n[0]===G.settings.players3d)||SC3_WHO[0];
// Mixed: every other player on each team, so a drill whose players all have the same number still mixes.
SCENE3D.gender=o=>{ const w=sc3Who()[0]; if(w!=='x') return w; const i=G.drill.objects.filter(p=>p.type===o.type&&p.team===o.team).findIndex(p=>p.id===o.id); return (i<0?o.num||0:i)%2?'w':'m'; };
SCENE3D.barHtml='<button data-act="sc3who" title="Players: mixed (coed), women or men">⚥ Mixed</button>';
SCENE3D.barState=()=>{ const w=$('#v3bar [data-act="sc3who"]'); const tiny=innerWidth<360; if(w) w.textContent=tiny?sc3Who()[1][0]:sc3Who()[1]; const bar=$('#v3bar'); if(bar){ bar.style.gap=tiny?'4px':''; for(const x of bar.children) x.style.padding=tiny?'0 7px':''; } /* two rows of buttons on a small phone, so the goal shows below them */ const e=$('#v3bar [data-v="end"]'); if(e) e.title='From behind the goal, down the length of the field'; };
ACT.sc3who=()=>{ const n=SC3_WHO[(SC3_WHO.indexOf(sc3Who())+1)%SC3_WHO.length]; G.settings.players3d=n[0]; saveSettings(); V3.sig=''; SCENE3D.barState(); V3.dirty=true; toast('Players: '+n[2]); };

/* ---- the ground: grass, corner flags, ad boards, dugouts, a stand and floodlights ---- */
SCENE3D.scenery=walls=>{ const T=V3.T, g=new T.Group(), F=FIELDS[G.settings.field]||FIELDS.stripes, m=MU; walls.add(g);
  const grass=new T.Mesh(new T.PlaneGeometry(2400,2400),v3Mat(F.bg)); grass.rotation.x=-Math.PI/2; grass.position.y=-.3; g.add(grass);
  for(const c of V3.scene.children) if(c.isMesh&&c!==V3.ice&&c.geometry.type==='PlaneGeometry') c.visible=false; // the arena's dark floor sits at the same height: the grass replaces it
  if(V3.scene.fog) V3.scene.fog.color.set('#a9d3f0');
  const x0=v3X(0), x1=v3X(FL), z0=v3Z(0), z1=v3Z(FW);
  // Corner flags: 1.5 m posts (the laws' minimum), leaning nowhere, the flag blowing toward midfield.
  for(const x of [x0,x1]) for(const z of [z0,z1]){ g.add(v3Rod([x,0,z],[x,1.5*m,z],.035*m,'#facc15')); g.add(v3Box(.45*m,.32*m,.04*m,'#ef4444',x+(x<0?1:-1)*.25*m,1.32*m,z)); }
  // Ad boards 5 m out on the far side and behind both goals, 90 cm high.
  if(!V3.sc3Ad){ const cv=document.createElement('canvas'); cv.width=1024; cv.height=64; const c=cv.getContext('2d'); c.fillStyle='#0b1f3a'; c.fillRect(0,0,1024,64); c.fillStyle='#c8102e'; c.fillRect(512,0,512,64);
    c.fillStyle='#fff'; c.font='900 34px "Arial Black",Helvetica,Arial,sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText('CENTER | LINE SPORTS',256,34); c.fillText('PRACTICE PLANNER',768,34);
    const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.wrapS=1000; t.anisotropy=8; V3.sc3Ad=t; }
  const ad=(len,x,z,rot)=>{ const t=V3.sc3Ad.clone(); t.needsUpdate=true; t.repeat.set(Math.round(len/(26*m))||1,1); const b=new T.Mesh(new T.PlaneGeometry(len,.9*m),new T.MeshLambertMaterial({map:t,side:T.DoubleSide})); b.position.set(x,.45*m,z); b.rotation.y=rot; g.add(b); };
  ad(FL,0,z0-5*m,0); ad(FW,x0-6*m,0,Math.PI/2); ad(FW,x1+6*m,0,-Math.PI/2);
  // Dugouts either side of halfway, on the far touchline.
  for(const s of [-1,1]){ const x=s*10*m, z=z0-3.4*m; g.add(v3Box(7*m,1.9*m,.12*m,'#cbd5e1',x,.95*m,z-.7*m)); g.add(v3Box(7*m,.1*m,1.5*m,'#1e3a8a',x,1.95*m,z)); g.add(v3Box(6.4*m,.45*m,.5*m,'#334155',x,.25*m,z-.3*m)); }
  // One stand along the far side; the TV camera's side and the ends stay open.
  const rows=['#94a3b8','#8391a7','#748199','#66728a','#59647c','#4c566d','#404a5f','#353e51'];
  rows.forEach((c,i)=>{ const h=(1+i*.55)*m; g.add(v3Box(76*m,h,.95*m,c,0,h/2,z0-(9+i*.95)*m)); });
  g.add(v3Box(76*m,.25*m,9*m,'#1e293b',0,8.4*m,z0-13*m)); for(let i=-3;i<=3;i++) g.add(v3Rod([i*12*m,0,z0-16.8*m],[i*12*m,8.4*m,z0-16.8*m],.12*m,'#64748b'));
  // Floodlights off the four corners.
  for(const sx of [-1,1]) for(const sz of [-1,1]){ const x=sx*(FL/2+12*m), z=sz*(FW/2+16*m), H=24*m; g.add(v3Rod([x,0,z],[x,H,z],.22*m,'#94a3b8')); const b=v3Box(.4*m,2.4*m,4.4*m,'#fefce8',x,H+m,z); b.rotation.y=Math.atan2(-z,x); g.add(b); }
};

/* ---- the ball ---- */
function sc3BallMat(){ if(V3.sc3BallMat) return V3.sc3BallMat; const T=V3.T, cv=document.createElement('canvas'); cv.width=256; cv.height=128; const x=cv.getContext('2d'), im=x.createImageData(256,128);
  // Dark patches at the 12 corners of an icosahedron: the classic black-and-white ball.
  const p=(1+Math.sqrt(5))/2, V=[]; for(const a of [-1,1]) for(const b of [-p,p]) V.push([0,a,b],[a,b,0],[b,0,a]); const n=Math.hypot(1,p);
  for(let j=0;j<128;j++) for(let i=0;i<256;i++){ const th=j/128*Math.PI, ph=i/256*2*Math.PI, d=[-Math.cos(ph)*Math.sin(th),Math.cos(th),Math.sin(ph)*Math.sin(th)];
    let c=0; for(const v of V) c=Math.max(c,(v[0]*d[0]+v[1]*d[1]+v[2]*d[2])/n); const k=(j*256+i)*4, w=c>.93?24:250; im.data[k]=im.data[k+1]=im.data[k+2]=w; im.data[k+3]=255; }
  x.putImageData(im,0,0); const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; return V3.sc3BallMat=new T.MeshLambertMaterial({map:t}); }
SCENE3D.ball=o=>{ const T=V3.T, g=new T.Group(), one=()=>new T.Mesh(new T.SphereGeometry(SC3_BALL,20,14),sc3BallMat());
  if(o&&o.type==='pucks'){ for(const [a,b] of [[0,0],[1.1,.3],[-1,.5],[.35,1.15],[-.4,-1.1],[.85,-.85]]){ const m=one(); m.position.set(a,SC3_BALL,b); m.rotation.set(a*3,b*2,a); g.add(m); } return g; }
  const m=one(), s=v3Shadow(SC3_BALL*1.15); m.position.y=SC3_BALL; g.add(m,s); g.userData.sc3={m,s,at:null}; return g; };

/* ---- what each pass or shot is ---- */
const sc3Pt=(S,d)=>{ const n=S.pts[S.pts.length-1]; if(d<=S.len) return at(S,Math.max(0,d)); const e=at(S,S.len); return {x:n.x+e.tx*(d-S.len),y:n.y+e.ty*(d-S.len),tx:e.tx,ty:e.ty}; };
const sc3Near=(pos,p,r)=>{ let best=null, bd=r; for(const o of G.drill.objects) if(o.type==='player'||o.type==='coach'){ const q=pos[o.id]||o, d=Math.hypot(q.x-p.x,q.y-p.y); if(d<bd){ bd=d; best=o; } } return best; };
const sc3Ball=k=>k==='pass'||k==='shot';
// Every goal on the field: where its mouth is, which way it opens, half width, height and depth.
function sc3Goals(){ const L=[]; if(G.drill.nets!==false) for(const n of SCENE3D.nets) L.push({x:n.x,y:n.y,rot:n.rot||0,k:1,t:'net'});
  for(const o of G.drill.objects) if(o.type==='net'||o.type==='minigoal') L.push({x:o.x,y:o.y,rot:o.rot||0,k:o.scale||1,t:o.type});
  return L.map(n=>{ const a=n.rot*Math.PI/180, z=GOAL[n.t]; return {x:n.x,y:n.y,dx:Math.cos(a),dy:Math.sin(a),hw:z.h*n.k,H:(n.t==='net'?SCENE3D.goal.h:SC3_MINI.h)*n.k,D:z.d*n.k,mini:n.t!=='net'}; }); }
// The next line that plays the same ball (or null when somebody dribbles it first), and the last one before.
function sc3Next(id,si){ if(!id) return null; for(let j=si+1;j<G.A.steps.length;j++) for(const t of G.A.steps[j].tracks){ if(t.puck===id) return null; if(t.actor===id) return t; } return null; }
function sc3Prev(id,si){ if(!id) return null; for(let j=si-1;j>=0;j--) for(const t of G.A.steps[j].tracks){ if(t.puck===id) return null; if(t.actor===id) return sc3Info(t,j); } return null; }
SCENE3D.touch=(tr,si)=>sc3Info(tr,si).type; // 🔊 sound.js: a header sounds like one in the flat view too
export function sc3Info(tr,si){ if(tr._sc3) return tr._sc3;
  const st=G.A.steps[si], S=tr.S, len=S.len, m=len/MU, p0=at(S,0), p1=at(S,len), shot=tr.l.kind==='shot', from=sc3Near(st.startPos,p0,4.5);
  const end={...st.startPos}; for(const t of st.tracks) if(t.actor) end[t.actor]=t.S.pts[t.S.pts.length-1];
  const to=shot?null:sc3Near(end,p1,3), T=(tr.move||tr.dur)*(1-SC3_HOLD), prev=sc3Prev(tr.actor,si);
  const I={shot,from:from&&from.id,to:to&&to.id,p0,p1,T,type:shot?'shot':'ground',h0:0,h1:0,arc:0,Dg:0};
  // In metres: dx from the nearer goal line, dy from the middle (18.3 is 2 m inside the edge of the box).
  const mx=x=>Math.min(x,FL-x)/MU, my=y=>Math.abs(y-CY)/MU, half=x=>x>FL/2, a={x:mx(p0.x),y:my(p0.y)}, b={x:mx(p1.x),y:my(p1.y)}, same=half(p0.x)===half(p1.x);
  // An opponent (dist, side) in the way: how far along the ball's path and how far off it.
  const block=(d0,d1,r)=>G.drill.objects.filter(o=>o.type==='mannequin'||(o.type==='player'&&(!from||(o.team!==from.team&&o.role!=='G')))).map(o=>{ const q=st.startPos[o.id]||o, u=(q.x-p0.x)*p0.tx+(q.y-p0.y)*p0.ty; if(u<d0*MU||u>d1*MU) return null; const c=sc3Pt(S,u); return Math.hypot(q.x-c.x,q.y-c.y)<r*MU?u:null; }).filter(u=>u!==null);
  if(prev&&prev.head) I.type='head';
  else if(!shot){ const corner=a.x<2.5&&a.y>31.5;
    if(corner) I.type=m>12?'loft':'ground';
    else if(a.y>=33.8&&m<30) I.type='throw';
    else if(same&&a.y>18.3&&a.x<34&&b.y<14&&b.x<16.5&&m>=14) I.type='loft'; // a cross into the box
    else if(m>=28||(m>=18&&block(3,m-3,1.1).length)) I.type='loft'; }
  // Where the ball leaves from (the kicker's foot, forehead or hands) and where it stops.
  const near=(o,pos,p)=>o&&Math.hypot((pos[o.id]||o).x-p.x,(pos[o.id]||o).y-p.y)<1.8, f0=near(from,st.startPos,p0)?(I.type==='throw'?.3:I.type==='head'?.75:SC3_REACH):0;
  I.C={x:p0.x+p0.tx*f0-p0.ty*(f0>1?.25:0),y:p0.y+p0.ty*f0+p0.tx*(f0>1?.25:0)};
  if(I.type==='throw') I.h0=sc3H(7.1); if(I.type==='head') I.h0=sc3H(6.5)-SC3_BALL;
  // A loft whose next touch is a shot or a short pass in front of goal is met with the head.
  const nx=I.type==='loft'&&to?sc3Next(tr.actor,si):null; I.head=!!(nx&&b.x<16.5&&b.y<16&&((nx.l.kind==='shot'&&nx.S.len<12*MU)||(nx.l.kind==='pass'&&nx.S.len<14*MU)));
  if(I.head) I.h1=sc3H(6.5)-SC3_BALL;
  const f1=near(to,end,p1)?(I.head?.75:SC3_REACH):0; I.E={x:p1.x-p1.tx*f1,y:p1.y-p1.ty*f1};
  if(I.type==='loft') I.arc=sc3Clamp(Math.max(9.81*(T/(1-SC3_HOLD))**2/8,m*.13),2,9)*MU;
  if(I.type==='throw') I.arc=sc3Clamp(9.81*T*T/8,.3,3)*MU;
  if(I.type==='head'&&!shot) I.arc=.4*MU;
  // A keeper who plays the ball next made the save.
  const kn=shot?sc3Next(tr.actor,si):null, kp=kn&&sc3Near(end,at(kn.S,0),3), kept=kp&&kp.role==='G'?kp:null;
  if(shot){ // Is it on target? Then it crosses the line inside the posts and ends in the net.
    let best=null; if(!kept) for(const g of sc3Goals()){ const cos=-(p1.tx*g.dx+p1.ty*g.dy); if(cos<.12) continue; // coming from the front
      const u=(p1.x-g.x)*g.dx+(p1.y-g.y)*g.dy, d=u/cos, q=sc3Pt(S,len+d), v=-(q.x-g.x)*g.dy+(q.y-g.y)*g.dx; if(u<-g.D||u>1.6*MU||Math.abs(v)>g.hw) continue; if(!best||Math.abs(d)<Math.abs(best.d)) best={g,d,q,v,cos}; }
    if(best){ const g=best.g, wall=block(5,12,1), pick=Math.abs(Math.round(best.v*7+p0.x*3+p0.y))%3; I.goal=best; I.Dg=len+best.d;
      I.h1=g.mini?.05*MU:Math.min(g.H-SC3_BALL*3,[.35,1.1,1.85][wall.length?2:I.type==='head'?0:pick]*MU);
      const dep=I.h1<g.H*.25?g.D:g.D-g.D*.58*(I.h1-g.H*.25)/(g.H*.75); I.Dn=I.Dg+Math.max(.3,dep-SC3_BALL*2)/Math.max(.45,best.cos);
      I.arc=I.type==='head'?.1*MU:Math.min(.5,9.81*T*T/8)*MU;
      if(wall.length&&I.type!=='head'){ const w=wall[0]/I.Dg; I.arc=Math.max(I.arc,(sc3H(6.6)+SC3_BALL-I.h1*w)/(4*w*(1-w))); I.wall=true; } }
    else { I.arc=.4*MU; const k=kept||G.drill.objects.find(o=>o.type==='player'&&o.role==='G'&&near(o,end,p1)); if(k){ I.save=k.id; I.h1=sc3H(4); I.E={x:p1.x-p1.tx*.9,y:p1.y-p1.ty*.9}; } } }
  return tr._sc3=I; }

/* ---- where the ball is, frame by frame ---- */
// Before a line plays it: where the last touch left it, or in a throw-in taker's hands.
function sc3Before(id,si){ const st=G.A.steps[si], p=st.startPos[id], v=sc3Prev(id,si); if(v) return v.goal?{...v.net,h:0}:{...v.E,h:v.h1};
  let n=st.tracks.find(t=>t.actor===id), j=si; if(!n&&!G.A.steps.slice(0,si+1).some(s=>s.tracks.some(t=>t.puck===id))){ n=sc3Next(id,si); if(n) j=G.A.steps.findIndex(s=>s.tracks.includes(n)); }
  if(n&&sc3Ball(n.l.kind)){ const I=sc3Info(n,j); if(I.type==='throw'&&I.from) return {x:I.C.x+at(n.S,0).tx*.5,y:I.C.y+at(n.S,0).ty*.5,h:sc3H(3.9)}; }
  return p?{x:p.x,y:p.y,h:0}:null; }
// During it: fs 0..1 along the flight, raw 0..1 of the whole line (the wind-up is the first 27%).
function sc3Along(tr,si,fs,raw){ const I=sc3Info(tr,si), S=tr.S, u=fs;
  if(fs<=0){ const b=sc3Before(tr.actor,si), k=sc3Ease(raw/SC3_HOLD); if(!b) return {...I.C,h:I.h0}; return {x:b.x+(I.C.x-b.x)*k,y:b.y+(I.C.y-b.y)*k,h:b.h+(I.h0-b.h)*k}; }
  if(I.goal){ // to the goal line, into the netting, then down it
    if(!I.net){ const q=sc3Pt(S,I.Dn-.35); I.net={x:q.x,y:q.y}; }
    if(u<.84){ const w=u/.84, q=sc3Pt(S,w*I.Dg); return {x:q.x+(I.C.x-I.p0.x)*(1-w),y:q.y+(I.C.y-I.p0.y)*(1-w),h:I.h0+(I.h1-I.h0)*w+4*I.arc*w*(1-w)}; }
    const w=(u-.84)/.16, q=sc3Pt(S,w<.3?I.Dg+(I.Dn-I.Dg)*w/.3:I.Dn-.35*(w-.3)/.7); return {x:q.x,y:q.y,h:w<.3?I.h1:I.h1*(1-Math.pow((w-.3)/.7,2))}; }
  const q=sc3Pt(S,u*S.len); let h=I.h0+(I.h1-I.h0)*u+4*I.arc*u*(1-u);
  return {x:q.x+(I.C.x-I.p0.x)*(1-u)+(I.E.x-I.p1.x)*u,y:q.y+(I.C.y-I.p0.y)*(1-u)+(I.E.y-I.p1.y)*u,h}; }
// view3d places the ball's group at p; the ball itself sits at b inside it, rolling as it moves, with
// its shadow staying on the grass under it.
function sc3Place(id,p,b){ const e=V3.objs.get(id), s=e&&e.g.userData.sc3; if(!s) return b.h; const T=V3.T, x=b.x-p.x, z=b.y-p.y; s.m.position.set(x,SC3_BALL,z); s.s.position.set(x,.05-b.h,z);
  if(s.at){ const dx=b.x-s.at.x, dz=b.y-s.at.y, d=Math.hypot(dx,dz); if(d>.001&&d<12) s.m.rotateOnWorldAxis(new T.Vector3(dz/d,0,-dx/d),d/SC3_BALL*.6); } s.at={x:b.x,y:b.y}; return b.h; }
const sc3Step=tr=>G.A?G.A.steps.findIndex(s=>s.tracks.includes(tr)):-1;
SCENE3D.lift=(k,f,tr,raw)=>{ if(!sc3Ball(k)) return null; const si=sc3Step(tr); if(si<0) return null; const b=sc3Along(tr,si,f,raw), p=at(tr.S,f*tr.S.len); return tr.actor?sc3Place(tr.actor,p,b):Math.max(0,b.h); };
SCENE3D.rest=(o,p,F)=>{ if(!o) return 0; if(!F||!G.A) return sc3Place(o.id,p,{x:p.x,y:p.y,h:0});
  const si=G.A.si, c=G.A.steps[si].tracks.find(t=>t.puck===o.id);
  if(c){ const d=sc3Clamp((Math.max(0,G.A.t)-(c.delay||0))/(c.move||c.dur))*c.S.len, q=at(c.S,d), k=-.8+.7*Math.abs(Math.sin(d*.42)); return sc3Place(o.id,p,{x:p.x+q.tx*k,y:p.y+q.ty*k,h:0}); } // dribbling: small touches ahead
  return sc3Place(o.id,p,sc3Before(o.id,si)||{x:p.x,y:p.y,h:0}); };

/* ---- the players ---- */
// court3d's basic figure in soccer kit: longer shorts, socks in the team color, dark boots, and gloves
// and long sleeves for the goalkeeper. The pose is soccer's own (sc3Pose).
SCENE3D.looks=['lifelike','simple']; SCENE3D.load=()=>v3AthLoad('soccer');
SCENE3D.figure=o=>v3Look()==='lifelike'&&V3.ath?sc3Lifelike(o):sc3Simple(o);
export function sc3Simple(o){ const e=v3FigureCourt(o), coach=o.type==='coach', jersey=o.color||teamColor(o.team), shorts=o.role==='G'?'#111827':textOn(jersey)==='#fff'?'#f8fafc':'#111827';
  if(!coach) for(const L of e.legs){ const {knee,ank}=L.userData, skin=L.children.find(c=>c.isMesh&&c.position.y<-.6); L.add(v3Box(.58,.82,.6,shorts,0,-.4,0));
    knee.children[0].material=skin?skin.material:knee.children[0].material; knee.add(v3Box(.43,1.05,.43,jersey,0,-.82,0)); for(const b of ank.children) if(b.isMesh) b.material=v3Mat('#111827'); }
  e.gk=!coach&&o.role==='G';
  if(e.gk) for(const a of e.arms){ const [sleeve,hand]=a.userData.el.children; sleeve.material=v3Mat(jersey); hand.material=v3Mat('#bef264'); hand.scale.setScalar(1.45); }
  e.lab.center.set(.5,.1); // the label stands on its spot above the head, so it hides less of a far-off player
  e.pose=sc3Pose; e.P={}; sc3Pose(e,{}); return e; }

// Legs [left, right]: th = hip swing (+ forward), kn = knee (− bent), yw = hip turned out. Arms [left,
// right]: [swing, out to the side, elbow]. lean: + back, − forward. The right foot kicks.
const sc3Stand=()=>({th:[.14,.14],kn:[-.3,-.3],yw:[0,0],arms:[[.15,.14,.5],[.15,.14,.5]],lean:-.1,J:0,roll:0,z:0,r:.25});
const sc3Keys=(ks,t)=>{ if(t<=ks[0][0]) return ks[0].slice(1); for(let i=1;i<ks.length;i++) if(t<=ks[i][0]){ const a=ks[i-1], b=ks[i], k=sc3Ease((t-a[0])/(b[0]-a[0])); return a.slice(1).map((v,j)=>v+(b[j+1]-v)*k); } return ks[ks.length-1].slice(1); };
// [seconds from contact, kicking hip, knee, lean, left arm out]
const SC3_KICK={ground:[[-.34,.14,-.3,-.1,.2],[-.12,-.65,-.8,-.18,.7],[0,.4,-.12,-.16,.8],[.14,.8,-.1,-.1,.6],[.5,.14,-.3,-.1,.14]],
  loft:[[-.36,.14,-.3,-.1,.3],[-.12,-1,-1.4,-.05,1.3],[0,.42,-.15,.16,1.4],[.16,1.3,-.1,.2,1.1],[.6,.14,-.3,-.1,.14]],
  shot:[[-.36,.14,-.3,-.1,.3],[-.12,-1.15,-1.6,-.22,1.3],[0,.42,-.2,-.3,1.4],[.16,1.35,-.15,-.12,1.1],[.6,.14,-.3,-.1,.14]]};
const sc3Ang=(a,b)=>{ let d=(b-a)%(2*Math.PI); if(d>Math.PI) d-=2*Math.PI; if(d<-Math.PI) d+=2*Math.PI; return d; };
function sc3Pose(e,s){ const {ph=0,mv=0,back}=s, P=e.P, o=e.o; let q=sc3Stand(), face=null; e.act=null; // act: what they are doing with the ball, for the Lifelike look's finishing touches (sc3Life)
  // Running: the knee folds as the leg comes through, arms swing against the legs.
  if(mv>.01){ const k=ph*2.6, dir=back?-1:1; for(const i of [0,1]){ const c=k*dir+(i?Math.PI:0), a=Math.sin(c), up=Math.max(0,Math.cos(c));
      q.th[i]+=(a*.8+.12-q.th[i])*mv; q.kn[i]+=(-.25-1.15*up-q.kn[i])*mv; q.arms[i]=q.arms[i].map((v,j)=>v+([-a*.75,.1,1.3][j]-v)*mv); } q.lean+=(back?.02:-.12)*mv; q.r=.55;
    if(e.ath) q.arms=q.arms.map(v=>[v[0]-.22*mv,v[1],v[2]+.35*mv]); } // elbows at a right angle, drawn back past the ribs
  const st=o&&G.frame&&G.A&&G.A.steps[G.A.si], t=st?Math.max(0,G.A.t):0;
  if(e.gk&&mv<.5){ q.th=[.5,.5]; q.kn=[-.95,-.95]; q.arms=[[.7,.35,.8],[.7,.35,.8]]; q.lean=-.32; } // on their toes, hands ready
  let busy=false;
  if(st) for(const tr of st.tracks){ if(!sc3Ball(tr.l.kind)) continue; const I=sc3Info(tr,G.A.si), mov=tr.move||tr.dur, dl=tr.delay||0, tc=dl+mov*SC3_HOLD, c=t-tc, arr=t-(dl+mov);
    if(I.from===o.id&&c<.62){ // this player's kick, header or throw; c = seconds from contact
      if(t>=dl||I.type==='throw'||I.type==='head'){ busy=true; q.r=.6; if(c<.3) face=Math.atan2(I.p0.ty,I.p0.tx); }
      if(t>=dl||I.type==='throw'||I.type==='head') e.act={k:I.type,c,I};
      if(I.type==='throw'){ const [sw,el,ln]=sc3Keys([[-.4,1.05,1.1,-.08],[-.12,3.5,1.1,.25],[0,2.75,.15,-.12],[.2,1.5,.2,-.3],[.6,.15,.5,-.1]],c); q.arms=[[sw,-.18,el],[sw,-.18,el]]; q.lean=ln; q.th=[.35,-.25]; q.kn=[-.3,-.15]; }
      else if(I.type==='head'){ const [ln,J]=sc3Keys([[-.12,.32,.95],[0,-.35,.95],[.3,-.4,0],[.6,-.1,0]],e.ath?c-.06:c); q.lean=ln; q.J=J; q.arms=[[.5,.9,.9],[.5,.9,.9]]; const a=Math.min(1,J); q.th=[.14-.4*a,.14-.6*a]; q.kn=[-.3-.7*a,-.3-1*a]; }
      else if(t>=dl){ const kd=I.type==='ground'?'ground':I.type==='loft'?'loft':'shot', [th,kn,ln,out]=sc3Keys(SC3_KICK[kd],e.ath?c+.05:c); if(e.ath) q.r=.75; /* the joints ease a moment behind: lead them so the boot meets the ball */ q.th=[.2,th]; q.kn=[-.38,kn]; q.yw=[0,kd==='ground'&&Math.abs(c)<.3?.75:0]; q.lean=ln; q.arms=[[th<0?.8:-.2,out,.35],[th<0?-.6:.4,.45,.6]]; } }
    if(I.type==='throw'&&I.from===o.id) continue;
    if(I.to===o.id&&!busy&&arr>-.42){ // receiving: up for a header, or a foot out to cushion it
      e.act={k:I.head?'jump':'recv',c:arr,I};
      if(I.head){ const k=sc3Ease((arr+.36)/.34); q.J=.95*k; q.lean=-.1+.42*k; q.arms=[[.5,.9*k,.9],[.5,.9*k,.9]]; q.th=[.14-.4*k,.14-.6*k]; q.kn=[-.3-.7*k,-.3-1*k]; q.r=.5; const d=at(tr.S,tr.S.len); face=Math.atan2(-d.ty,-d.tx); }
      else if(arr<=.05&&mv<.4&&I.type!=='throw'){ const k=sc3Ease((arr+.3)/.25); q.th=[.14,.14+.4*k]; q.kn=[-.3,-.3+.1*k]; q.yw=[0,.7*k]; q.r=.4; } }
    // A goalkeeper near the goal goes for a shot: a dive to the side it is on, or up if it is over them.
    if(e.gk&&I.shot&&I.from!==o.id&&c>0){ const p=G.frame.pos[o.id]||o, Tf=I.T*.84; e.act={k:'keep',c,I};
      if(I.save===o.id){ const k=sc3Ease(c/(I.T*.8)); q.arms=[[1.3*k+.7*(1-k),.05,.5],[1.3*k+.7*(1-k),.05,.5]]; q.r=.5; }
      else if(I.goal&&Math.hypot(p.x-I.goal.g.x,p.y-I.goal.g.y)<9*MU*.6){ const h=V3.head.get(o.id)||0, lat=-(I.goal.q.x-p.x)*Math.sin(h)+(I.goal.q.y-p.y)*Math.cos(h), k=sc3Ease((c-Tf*.3)/(Tf*.75)), sd=lat<0?-1:1; busy=true; q.r=.6;
        if(Math.abs(lat)<.55*MU){ q.J=I.h1>1.4*MU?1.1*k:0; q.arms=[[.7+2.2*k,.1,.2],[.7+2.2*k,.1,.2]]; if(I.h1>1.4*MU){ q.th=[.1,.1]; q.kn=[-.2,-.2]; } }
        else { q.roll=sd*1.3*k; q.z=sd*k*Math.min(2.2,Math.abs(lat)/MU*.7); q.J=.55*k+1.2*Math.sin(Math.PI*k)*(I.h1>MU?1:.4); q.arms=[[.7+2.2*k,.1,.15],[.7+2.2*k,.1,.15]]; q.th=sd>0?[.7,.05]:[.05,.7]; q.kn=sd>0?[-1,-.1]:[-.1,-1]; q.lean=-.05; } } } }
  // Holding the ball for a throw-in that has not started, or after a save.
  if(st&&!busy&&mv<.3&&V3.objs){ const b=[...V3.objs.values()].find(x=>x.g.userData.sc3&&x.g.position.y>1.6&&x.g.userData.sc3.at&&Math.hypot(x.g.userData.sc3.at.x-(G.frame.pos[o.id]||o).x,x.g.userData.sc3.at.y-(G.frame.pos[o.id]||o).y)<1.3&&!st.tracks.some(k=>k.actor===x.o.id)); if(b&&b.g.position.y<sc3H(5)){ q.arms=[[1.05,-.18,1.1],[1.05,-.18,1.1]]; e.act={k:'hold',c:0}; } }
  let moving=false;
  // Players standing still watch the nearest ball; a kicker turns to where it is going.
  if(o){ const p=(G.frame&&G.frame.pos[o.id])||o, h=V3.head.get(o.id)||0;
    if(face===null&&mv<.25&&!busy&&(G.frame||!V3.face.has(o.id))){ let bd=1e9; for(const b of G.drill.objects) if(b.type==='puck'){ const w=(G.frame&&G.frame.pos[b.id])||b, d=Math.hypot(w.x-p.x,w.y-p.y); if(d<bd&&d>2){ bd=d; face=Math.atan2(w.y-p.y,w.x-p.x); } } }
    if(face!==null){ const d=sc3Ang(h,face), n=G.frame?h+d*(busy?.4:.14):face; V3.head.set(o.id,n); e.g.rotation.y=-n; if(G.frame&&Math.abs(d)>.01) moving=true; } }
  // Ease every joint toward its target.
  const ez=(key,v)=>{ const a=P[key]===undefined||!G.frame?v:P[key], n=a+(v-a)*q.r; P[key]=n; if(Math.abs(n-v)>.01) moving=true; return n; };
  const l1=1.45, l2=1.45, foot=.22; let hip=0;
  e.legs.forEach((L,i)=>{ const u=L.userData, sd=i?1:-1, th=ez('t'+i,q.th[i]), kn=ez('k'+i,q.kn[i]); L.rotation.set(0,-sd*ez('w'+i,q.yw[i]),th); u.knee.rotation.z=kn; u.ank.rotation.z=-(th+kn)*.85; hip=Math.max(hip,l1*Math.cos(th)+l2*Math.cos(th+kn)+foot); });
  for(const L of e.legs) L.position.y=hip; e.up.position.y=hip; e.up.rotation.z=ez('l',q.lean);
  e.arms.forEach((a,i)=>{ const u=a.userData; u.sw.rotation.z=ez('s'+i,q.arms[i][0]); a.rotation.x=(i?-1:1)*ez('o'+i,q.arms[i][1]); u.el.rotation.z=ez('e'+i,q.arms[i][2]); });
  e.body.position.set(0,ez('j',q.J),ez('z',q.z)); e.body.rotation.x=ez('r',q.roll); if(e.tail) e.tail.rotation.z=-.18-mv*.3*Math.abs(Math.sin(ph*2.6));
  return moving; }

/* ---- training gear and mini goals (placed here: view3d only places its own) ---- */
const SC3_MINI={w:2*GOAL.minigoal.h,h:1.1*MU,d:GOAL.minigoal.d,color:'#f8fafc'};
SCENE3D.thing=o=>{ const T=V3.T, g=new T.Group(), c=o.color, put=()=>{ g.position.set(v3X(o.x),0,v3Z(o.y)); g.rotation.y=-(o.rot||0)*Math.PI/180; if(o.type!=='minigoal') g.scale.setScalar(o.scale||1); return {g}; };
  if(o.type==='minigoal'){ g.add(v3Net(o.scale||1,SC3_MINI)); return put(); }
  if(o.type==='cone'){ const m=new T.Mesh(new T.ConeGeometry(.42,1.1,18),v3Mat(c||'#f97316')); m.position.y=.6; g.add(m,v3Box(1,.1,1,c||'#f97316',0,.05,0)); return put(); }
  if(o.type==='disc'){ const m=v3Cyl(.3,.62,.22,c||'#facc15',20); m.position.y=.11; g.add(m); return put(); }
  if(o.type==='pole'){ g.add(v3Rod([0,0,0],[0,1.7*MU,0],.1,c||'#ef4444')); const b=v3Cyl(.45,.5,.12,'#334155',16); b.position.y=.06; g.add(b); return put(); }
  if(o.type==='hurdle'){ const h=.5*MU; for(const s of [-1,1]){ g.add(v3Rod([s*2.1,0,0],[s*2.1,h,0],.09,c||'#f97316')); g.add(v3Box(.18,.1,1,c||'#f97316',s*2.1,.05,0)); } g.add(v3Rod([-2.1,h,0],[2.1,h,0],.1,c||'#f97316')); return put(); }
  if(o.type==='ladder'){ for(const s of [-1,1]) g.add(v3Box(12,.06,.12,'#334155',0,.04,s*1.3)); for(let i=0;i<=5;i++) g.add(v3Box(.28,.09,2.6,c||'#facc15',(i*2.4)-6,.05,0)); return put(); }
  if(o.type==='mannequin'){ const k=v3Mat(c||'#1d4ed8'), b=v3Box(.22,2.5,1.3,c||'#1d4ed8',0,2.15,0), n=new T.Mesh(new T.SphereGeometry(.42,16,12),k); n.scale.x=.35; n.position.y=3.85; g.add(b,n); for(const s of [-1,1]) g.add(v3Rod([0,0,s*.4],[0,1,s*.4],.07,'#64748b')); g.add(v3Box(1,.1,1.4,'#334155',0,.05,0)); return put(); }
  return undefined; };


/* ---- 🧍 Lifelike players (shared/planner/athlete3d.js, shared/vendor/models/athlete-soccer.glb) ---- */
const sc3Sm=(a,b,v)=>sc3Ease((v-a)/(b-a)), sc3Bell=(v,m,w)=>Math.exp(-((v-m)*(v-m))/(2*w*w));
// Part numbers are athlete3d.js APART. Women: narrower shoulders and waist, wider hips, slimmer limbs and neck,
// a smaller jaw and a finer nose. Coaches: a fuller body in track pants.
const SC3_SHAPES={
  w:(x,y,z,p)=>{ const s=Math.sign(z), to=(cx,cz,k)=>[cx+(x-cx)*k,y,cz+(z-cz)*k];
    if((p===0&&y>3.13)||(p===5&&y>5)){ const w=sc3Sm(3.0,3.45,y), k=1-w*(.1+.09*sc3Bell(y,3.72,.32)+.05*sc3Sm(4.3,4.8,y)); return [x*(1-.08*w)+(x>0?.07*sc3Bell(y,4.47,.13)*sc3Bell(Math.abs(z),.23,.11):0),y,z*k]; }
    if(p===0){ const q=1+.04*sc3Bell(y,2.85,.25); return [x*q,y,z*q]; }
    if([19,22,17,7,10].includes(p)&&y<5.4) return to(0,s*.62,p===19?.8:.86);
    if(p===1&&y>4.7&&Math.abs(z)<.25&&y<5.6&&Math.abs(x)<.32) return to(-.02,0,.8); if(p===18||p===6) return to(-.02,s*.3,.92);
    if(p===2||p===1||p===16||p===20||(p>=13&&p<=15)||p>=23){ const h=y-5.35, j=p===2?sc3Sm(.34,-.02,h):0, up=p===13?1.05:1; let X=x; if(p===2&&x>.3) X=.3+(x-.3)*.62; return [-.03+(X+.03)*(.95-.07*j)*up,5.35+h*.96+.02*j,z*(.93-.2*j)*up]; } return [x,y,z]; },
  coach:(x,y,z,p)=>{ const s=Math.sign(z); if(p===18||p===6){ const k=1.38-.2*sc3Sm(1.5,.5,y); return [x*k,y,s*.3+(z-s*.3)*k]; } if(p===0&&y>3.13) return [x*1.07,y,z*1.04]; if(p===0&&y<2.7){ const k=1-.2*sc3Sm(2.7,2.15,y); return [x*k,y,s*.3+(z-s*.3)*k]; } return [x,y,z]; }};
SC3_SHAPES.wcoach=(x,y,z,p)=>SC3_SHAPES.w(...SC3_SHAPES.coach(x,y,z,p),p);
// The goalkeeper's shirt: the laws want a color neither team wears, so the bright one farthest from both.
const SC3_GK=['#22c55e','#facc15','#f97316','#a855f7','#22d3ee'], sc3Rgb=c=>{ c=v3Mix(c,c,0); return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16)); }, sc3Far=(a,b)=>{ const A=sc3Rgb(a), B=sc3Rgb(b); return Math.hypot(A[0]-B[0],A[1]-B[1],A[2]-B[2]); };
const sc3GkColor=team=>{ const a=teamColor('A'), b=teamColor('B'), L=SC3_GK.slice().sort((p,q)=>Math.min(sc3Far(q,a),sc3Far(q,b))-Math.min(sc3Far(p,a),sc3Far(p,b))); return L[team==='B'?1:0]; };
// Shirt, shorts, sock and trim colors for this player.
export function sc3Kit(k,C){ if(k.coach) return {shirt:C.main,trim:C.second,dark:C.third,shorts:'#1b2130',sock:'#1b2130'};
  if(k.gk){ const s=k.gk; return {shirt:s,trim:'#111827',dark:v3Mix(s,'#000000',.45),shorts:'#111827',sock:s}; }
  return {shirt:C.main,trim:C.second,dark:C.third,shorts:C.dark?'#f8fafc':'#141a26',sock:C.main}; }
// Texture layout: make-athlete-soccer.mjs. 768 px is once around the body, about 220 px a foot.
function sc3Paint(x,k,C){ const W=768, K=sc3Kit(k,C), women=k.w, band=(y0,y1,c,x0=0,x1=W)=>{ x.fillStyle=c; x.fillRect(x0,y0,x1-x0,y1-y0); }, seam=f=>{ f(0); f(W); }, SANS='"Arial Narrow","Helvetica Neue",Helvetica,Arial,sans-serif';
  v3PaintFace(x,k,{beard:women?0:[0,.3,0,.55,.85][k.h%5],women});
  // Shirt, 0-471. Trim: piping down the sides, a band at the hem.
  x.save(); x.beginPath(); x.rect(0,0,W,471); x.clip(); band(0,471,K.shirt);
  if(k.coach){ seam(c=>band(20,471,K.trim,c-3,c+3)); for(const c of [192,576]) band(80,471,K.dark,c-26,c+26); if(C.word){ v3Twill(x,C.word,W-74,132,{size:28,fill:K.trim,max:110}); } v3Twill(x,'COACH',384,150,{size:64,fill:K.trim,max:270}); }
  else { x.globalAlpha=.1; x.fillStyle='#000'; for(let i=-8;i<30;i++){ x.beginPath(); x.moveTo(i*32,471); x.lineTo(i*32+16,471); x.lineTo(i*32+16+130,0); x.lineTo(i*32+130,0); x.fill(); } x.globalAlpha=1; // a tone-on-tone diagonal weave
    for(const c of [192,576]){ band(130,471,K.dark,c-24,c+24); band(130,471,K.trim,c-24,c-19); band(130,471,K.trim,c+19,c+24); }
    // Front: crest on the left chest, a small number on the right, the team name across the middle.
    seam(c=>{ const bx=c+62; x.fillStyle=K.trim; x.beginPath(); x.moveTo(bx-19,104); x.lineTo(bx+19,104); x.lineTo(bx+19,130); x.quadraticCurveTo(bx+16,148,bx,156); x.quadraticCurveTo(bx-16,148,bx-19,130); x.closePath(); x.fill(); x.fillStyle=K.shirt; x.beginPath(); x.arc(bx,127,11,0,7); x.fill(); v3Twill(x,(C.team||'C')[0].toUpperCase(),bx,126,{size:17,fill:K.trim});
      v3Twill(x,k.num,c-62,130,{size:46,fill:K.trim,max:56}); if(C.word) v3Twill(x,C.word,c,205,{size:C.word.length>8?40:52,fill:K.trim,max:225}); });
    // Back: last name over a big number.
    if(k.last) v3Twill(x,k.last,384,92,{size:38,fill:K.trim,max:235,font:SANS,weight:800}); v3Twill(x,k.num,384,k.last?212:195,{size:185,fill:K.trim,max:250});
    band(452,460,K.trim); }
  x.restore();
  // Sleeves, 492-614: shoulder stripes and a cuff; the captain's armband on the left arm.
  band(486,618,K.shirt); for(const c of [96,288+192]){ band(486,600,K.trim,c-13,c-5); band(486,600,K.trim,c+5,c+13); }
  if(k.coach||k.gk) band(602,618,K.dark); else { band(594,600,K.dark); band(600,618,K.trim); if(k.cap){ band(556,588,'#facc15',0,384); v3Twill(x,'C',96,572,{size:27,fill:'#111827'}); } }
  // Shorts, 635-840: side stripes (left leg's outside at 96, right leg's at 672), a number on the left thigh.
  band(630,846,K.shorts); if(!k.coach){ const st=k.gk?K.shirt:C.main; for(const c of [96,672]){ band(680,846,st,c-16,c+16); } band(826,834,st); v3Twill(x,k.num,46,775,{size:46,fill:st,max:50}); }
  // Socks, 860-973: a turned top in the trim color with two hoops.
  band(854,980,K.sock); if(!k.coach){ band(854,876,K.trim); band(884,889,K.trim); band(894,899,K.trim); }
  // Cloth: folds down the sides and legs, and a fine mesh.
  x.save(); for(const [c,w,a,y0,y1] of [[192,70,.14,150,471],[576,70,.14,150,471],[0,60,.12,680,846],[384,60,.12,680,846],[768,60,.12,680,846],[250,40,.08,680,846],[520,40,.08,680,846],[192,60,.12,486,618],[384,40,.1,486,618]]){ const g=x.createLinearGradient(c-w,0,c+w,0); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(.5,`rgba(0,0,0,${a})`); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(c-w,y0,w*2,y1-y0); }
  x.globalAlpha=.05; x.fillStyle='#000'; for(let y=60;y<846;y+=6) for(let i=(y/6%2)*3;i<W;i+=6) x.fillRect(i,y,2,2); x.restore(); }
export const SC3_LIFE={name:'soccer',top:7.05,pose:sc3Pose,life:sc3Life,paint:sc3Paint,key:k=>'sc'+[k.w,k.gk,k.cap],rough:[.58,[[0,0,.75,1,.88]]],scale:k=>k.w?.95:k.coach?.97:1.01,
  kit:o=>{ const same=G.drill.objects.filter(p=>p.type==='player'&&p.team===o.team), i=Math.max(0,same.findIndex(p=>p.id===o.id)), gk=o.type!=='coach'&&o.role==='G', k=v3AthKit(o,gk?1:[10,7,9,4,8,11,6,2,3,5,14,17,19,20,23][i%15]);
    k.w=SCENE3D.gender(o)==='w'; k.i=i; k.gk=gk?o.color||sc3GkColor(o.team):null; k.cap=!k.coach&&!gk&&same.filter(p=>p.role!=='G')[0]===o; return k; },
  parts:(k,C)=>{ const h=k.h, K=sc3Kit(k,C), shoe=k.coach?'#e5e7eb':['#f8fafc','#14181f','#f43f5e','#22d3ee','#facc15'][(h>>>2)%5], fold=k.gk?['arm','padcap']:k.coach?['glove','dark','padcap']:['glove','dark','sleeve'];
    const hair=k.w?(t=>t==='hairPuff'&&!/^#[12]/.test(k.hair)?'hairTail':t)(['hairTail','hairBraid','hairPuff','hairTail','hairBun'][k.i%5]):k.coach?'hairShort':['hairShort','hairShort','hairBig','hairShort','bald','hairShort'][(h>>>4)%6];
    for(const n of ['hairShort','hairBig','hairTail','hairBun','hairBraid','hairPuff']) if(n!==hair&&!(k.w&&n==='hairShort')) fold.push(n);
    if(!k.w||hair==='hairBun') fold.push('tie'); if(k.coach||!(k.w?h%2:(h>>>3)%5===0)) fold.push('band'); if(!k.coach) fold.push('cap');
    return {pal:{skin:k.skin,arm:k.skin,leg:k.coach?'#1b2130':k.skin,shoe,sole:shoe==='#14181f'?'#e8ecf1':'#1f2937',accent:K.trim,white:shoe==='#f8fafc'?'#cbd5e1':'#f8fafc',glove:'#f1f5f9',dark:k.gk||'#14181f',cap:teamColor('A'),hairShort:k.hair,hairBig:k.hair,hairTail:k.hair,hairBun:k.hair,hairBraid:k.hair,hairPuff:k.hair,tie:K.trim,band:K.trim},
      fold,shape:k.coach?(k.w?SC3_SHAPES.wcoach:SC3_SHAPES.coach):k.w?SC3_SHAPES.w:undefined,shapeKey:(k.coach?'coach':'')+(k.w?'w':''),shZ:k.w?.55:.62}; }};
export function sc3Lifelike(o){ const e=v3AthFigure(o,SC3_LIFE); e.gk=!!e.kit.gk; e.lab.center.set(.5,.1); const t=e.hd.getObjectByName('tail'); if(e.kit.w&&t) e.pony=t; return e; }
// Where a ball is in the scene (its mesh inside its group, see sc3Place).
const sc3BallAt=g=>{ const m=g.userData.sc3.m.position, p=g.position; return {x:p.x+m.x,y:p.y+m.y,z:p.z+m.z}; };
const sc3NearBall=e=>{ let b=null, bd=1e9; for(const q of V3.objs.values()) if(q.g.userData.sc3&&q.g.visible){ const w=sc3BallAt(q.g), d=Math.hypot(w.x-e.g.position.x,w.z-e.g.position.z); if(d<bd){ bd=d; b=w; } } return b&&{...b,d:bd}; };
// After the shared pose: what a real body adds. Hips open and shoulders turn against the kicking leg, the toe
// points through a shot and the ankle locks for an inside-foot pass; hands go to the ball for throw-ins and saves.
export function sc3Life(e,s){ const a=e.act||{}, mv=s.mv||0, S=e.g.scale.x, ph=(s.ph||0)*2.6; let moving=false;
  // Hands: loose fists on the run, relaxed at rest.
  for(const i of [0,1]) e.hands[i].rotation.z=.18+.12*mv;
  if(mv>.05&&!a.k){ e.up.rotation.x+=.035*Math.sin(ph)*mv; e.legs.forEach((L,i)=>{ const c=Math.cos(ph+(i?Math.PI:0)); L.userData.ank.rotation.z-=.45*mv*Math.max(0,-Math.sin(ph+(i?Math.PI:0)))*(c>0?1:.4); }); } // toe-off
  if(e.pony){ e.pony.rotation.z=-.08-mv*(.42+.16*Math.sin(ph*2))-(a.k==='head'||a.k==='jump'?.3:0); e.pony.rotation.x=.2*mv*Math.sin(ph); }
  const ank=e.legs[1].userData.ank;
  if(a.k==='shot'||a.k==='loft'||a.k==='ground'){ const c=a.c, g=a.k==='ground', wind=sc3Bell(c,-.14,.09), hit=sc3Bell(c,.06,.13), P=g?.5:1;
    e.up.rotation.y+=P*(-.38*wind+.42*hit); e.chest.rotation.y+=P*(-.3*wind+.3*hit); e.up.rotation.x+=P*(a.k==='loft'?.2:.12)*(wind+hit); // shoulders open on the backswing, then follow the ball
    ank.rotation.z-=g?-.12*(wind+hit):.75*wind+.6*sc3Bell(c,.1,.09); const d=sc3NearBall(e); if(d&&c<.1){ e.neck.rotation.z-=.22*(wind+hit); e.hd.rotation.z-=.18*(wind+hit); } moving=true; } // eyes on the ball
  else if(a.k==='recv'){ ank.rotation.z+=.25; e.hd.rotation.z-=.15; }
  else if(a.k==='head'){ const n=sc3Bell(a.c,.03,.07); e.neck.rotation.z+=.3*sc3Bell(a.c,-.1,.07)-.45*n; moving=true; }
  if((a.k==='head'||a.k==='jump')&&e.body.position.y>0) e.body.position.y+=(3.12-e.up.position.y)*.65*Math.min(1,e.body.position.y/.8); // legs tuck under the body in the air; the head stays up at the ball
  // Both palms on the ball: a throw-in until it leaves, a keeper's catch, a ball held after a save.
  const b=(a.k==='throw'&&a.c<.03)||a.k==='hold'||a.k==='keep'?sc3NearBall(e):null;
  if(b){ const h=-e.g.rotation.y, fx=Math.cos(h), fz=Math.sin(h), R=SC3_BALL*.95, d=Math.hypot(b.x-e.g.position.x,b.y-(e.body.position.y+4.9)*S,b.z-e.g.position.z)/S, k=a.k==='keep'?1-sc3Sm(2.6,6,d):1-sc3Sm(2.4,3.2,d);
    if(k>.01){ for(const i of [0,1]){ const sd=i?1:-1; v3AthReach(e,i,{x:b.x-fz*sd*R*.8-fx*R*.5,y:b.y+(a.k==='hold'?-R*.3:0),z:b.z+fx*sd*R*.8-fz*R*.5},k,a.k==='throw'?[.4,.3,.8]:[-.3,-.8,.6]); } moving=true; } }
  if(e.gk&&!b&&mv<.5) for(const i of [0,1]){ e.hands[i].rotation.z=.55; e.hands[i].rotation.x=(i?-1:1)*.3; } // palms toward the play
  return moving; }
