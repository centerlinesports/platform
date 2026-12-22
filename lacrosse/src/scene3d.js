// 🧊 Lacrosse in the 3D view (shared/planner/view3d.js): the field from the flat drawing (boys'
// and girls' markings), 6 × 6 ft goals with their pointed nets, a small stadium, basic players
// with lacrosse sticks, and a ball that rides in the stick's pocket and flies from stick to stick.
//
// Units: the field is 200 long, so 1 yard = YD = 1.818 units and 1 foot = LX3_FT = 0.606 units.
// Players and goals are drawn LX3_K = 1.2 times real size so they read on a phone (the markings
// on the grass are true to size). Figures are built in their own "feet" (about 6 tall) and scaled
// by v3Size(). Inside a figure +X is ahead, +Y up and +Z the player's right hand side.
import { V3, v3Box, v3Cyl, v3Label, v3Mat, v3Rod, v3Shadow, v3Size, v3X, v3Z } from '../../shared/planner/view3d.js';
import { ACT } from '../../shared/planner/actions.js';
import { buildTimeline } from '../../shared/planner/anim.js';
import { isCarry, isSkate } from '../../shared/planner/constants.js';
import { at } from '../../shared/planner/geometry.js';
import { G } from '../../shared/planner/g.js';
import { saveSettings } from '../../shared/planner/data.js';
import { innerLabel, teamColor } from '../../shared/planner/state.js';
import { $, toast } from '../../shared/planner/util.js';
import { CY, FL, FW, GL, GOAL, SCENE3D, YD } from './sport.js';
import { TH, marks } from './markup.js';

const LX3_FT=YD/3, LX3_K=1.2, LX3_HOLD=.27; // LX3_HOLD: view3d.js holds a thrown ball for this part of its line (the wind-up)
// ♂ ♀ ⚥ Who is playing (settings.players3d, the same setting name as volleyball's and basketball's 3D).
// Until a coach picks, it follows the field lines: girls' lines show women, any others men.
const LX3_WHO=[['m','♂ Men','Men: helmets, gloves and long poles, boys’ field lines'],['w','♀ Women','Women: goggles, kilts and short sticks, girls’ field lines'],['x','⚥ Mixed','Mixed: even numbers women, odd numbers men']];
const lx3Who=()=>LX3_WHO.find(w=>w[0]===(G.settings.players3d||(marks()==='girls'?'w':'m')))||LX3_WHO[0];
SCENE3D.gender=o=>{ const w=lx3Who()[0]; return w==='x'?((o.num||0)%2?'m':'w'):w; };
// Girls' rules (a standing draw) or boys' (a faceoff on the ground). A mixed team goes by the field lines.
const lx3Girls=()=>{ const w=lx3Who()[0]; return w==='x'?marks()==='girls':w==='w'; };
const lx3Clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lx3Mix=(a,b,k)=>a+(b-a)*lx3Clamp(k,0,1);
const lx3Turn=(a,b)=>((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; // the short way round from angle a to b
const LX3_BALL=.34; // the ball's radius in units (about 3 times real, so it shows from the stands)
const LX3_GOAL={hw:3*LX3_FT*LX3_K,h:6*LX3_FT*LX3_K,d:GOAL.net.d*1.1};

SCENE3D.acts={pass:'pass',shot:'shot'};
SCENE3D.hold={pass:true}; // passes wait for the wind-up too (shots always do)
SCENE3D.scoreboard=false; SCENE3D.lamps=false;
Object.defineProperty(SCENE3D,'endZoom',{get:()=>(G.drill.view||'full')==='full'?.66:.6}); // End: closer in when the drill uses half the field or the goal area
SCENE3D.mirror=()=>false; SCENE3D.arena=()=>false; // grass: no reflections and no hockey arena
SCENE3D.sky=on=>on?'#8ec5ec':'#a9d3f0';
SCENE3D.sig=()=>marks()+(G.settings.field||'');
// 🥍 in the camera bar: the field lines, the same setting as Settings → Look → Markings.
const LX3_MARKS=[['boys','🥍 Boys','Boys’ field lines'],['girls','🥍 Girls','Girls’ field lines with the 8-meter arc'],['both','🥍 Both','Both sets of field lines']];
SCENE3D.barHtml='<button data-act="lx3who" title="Players: men, women or mixed. Men and Women also switch to their field lines">♂ Men</button><button data-act="lx3marks" title="Field lines: boys’, girls’ or both">🥍 Boys</button>';
SCENE3D.barState=()=>{ const b=$('#v3bar [data-act="lx3marks"]'); if(b) b.textContent=(LX3_MARKS.find(m=>m[0]===marks())||LX3_MARKS[0])[1]; const w=$('#v3bar [data-act="lx3who"]'); if(w) w.textContent=lx3Who()[1]; };
ACT.lx3who=()=>{ const n=LX3_WHO[(LX3_WHO.indexOf(lx3Who())+1)%LX3_WHO.length]; G.settings.players3d=n[0]; if(n[0]==='x') saveSettings(); else ACT.laxMarks({dataset:{v:n[0]==='w'?'girls':'boys'}}); // laxMarks saves the settings
  V3.sig=''; SCENE3D.barState(); V3.dirty=true; toast(n[2]); };
ACT.lx3marks=()=>{ const i=LX3_MARKS.findIndex(m=>m[0]===marks()), n=LX3_MARKS[(i+1)%LX3_MARKS.length]; ACT.laxMarks({dataset:{v:n[0]}}); SCENE3D.barState(); toast(n[2]); };

/* ---- the goal: 6 ft wide, 6 ft high, the net running back to a point 7 ft behind ---- */
function lx3NetMat(){ if(!V3.lx3Net){ const T=V3.T, cv=document.createElement('canvas'); cv.width=cv.height=64; const x=cv.getContext('2d'); x.strokeStyle='#fff'; x.lineWidth=9;
    x.beginPath(); for(const [a,b,c,d] of [[0,32,32,0],[32,0,64,32],[64,32,32,64],[32,64,0,32]]){ x.moveTo(a,b); x.lineTo(c,d); } x.stroke();
    const t=new T.CanvasTexture(cv); t.wrapS=t.wrapT=1000; /* RepeatWrapping */ t.anisotropy=4; V3.lx3Net=new T.MeshLambertMaterial({map:t,color:'#ffffff',transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false,alphaTest:.04}); } return V3.lx3Net; }
// A triangle of netting between three points, with a diamond mesh of the same size everywhere.
function lx3Tri(a,b,c,cell=.6){ const T=V3.T, A=new T.Vector3(...a), u=new T.Vector3(...b).sub(A), w=new T.Vector3(...c).sub(A), ux=u.clone().normalize(), n=u.clone().cross(w).normalize(), uy=n.cross(ux);
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3)); g.setAttribute('uv',new T.Float32BufferAttribute([0,0,u.length()/cell,0,w.dot(ux)/cell,w.dot(uy)/cell],2)); g.computeVertexNormals();
  return new T.Mesh(g,lx3NetMat()); }
function lx3Goal(hw,h,d,c,r){ const g=new V3.T.Group(), P=[-d,.05,0], L=[0,0,-hw], R=[0,0,hw], TL=[0,h,-hw], TR=[0,h,hw];
  g.add(v3Rod(L,TL,r,c)); g.add(v3Rod(R,TR,r,c)); g.add(v3Rod([0,h,-hw-r],[0,h,hw+r],r,c)); // posts and crossbar
  g.add(v3Rod([0,.08,-hw],[-d,.08,0],r*.7,c)); g.add(v3Rod([0,.08,hw],[-d,.08,0],r*.7,c));  // the base rails that meet at the point
  g.add(lx3Tri(L,TL,P)); g.add(lx3Tri(R,TR,P)); g.add(lx3Tri(TL,TR,P)); return g; }
SCENE3D.net=scale=>{ const g=lx3Goal(LX3_GOAL.hw,LX3_GOAL.h,LX3_GOAL.d,'#f97316',.12); g.scale.setScalar(scale||1); return g; };

/* ---- the stadium: grass, benches and table, bleachers, backstop nets, corner pylons, lights ---- */
SCENE3D.scenery=walls=>{ const T=V3.T, g=new T.Group(), F=TH(); walls.add(g); V3.sig=''; // new markings: the players are made again too (their gear follows)
  if(V3.scene.fog) V3.scene.fog.color.set('#a9d3f0');
  const grass=new T.Mesh(new T.PlaneGeometry(1600,1600),v3Mat(F.bg)); grass.rotation.x=-Math.PI/2; grass.position.y=-.04; g.add(grass);
  for(const m of V3.scene.children) if(m.isMesh&&m!==V3.ice&&m.position.y===-.05) m.position.y=-2; // view3d.js's dark floor: well under the grass, so the two never flicker
  const z0=v3Z(0), z1=v3Z(FW), ft=LX3_FT*LX3_K;
  // Orange pylons at the corners, the ends of the midfield line and the substitution area (far sideline).
  for(const [x,z] of [[0,z0],[FL,z0],[0,z1],[FL,z1],[100,z1],[100-10*YD,z0],[100+10*YD,z0]]) g.add(v3Box(.45,1.5*ft,.45,'#f97316',v3X(x),.75*ft,z));
  // The scorer's table and the two team benches, 6 yards back from the far sideline (outside the drawing's edge).
  const bz=z0-6.5*YD; g.add(v3Box(7,.25,2,'#e2e8f0',0,2.6*ft,bz)); g.add(v3Box(6.8,2.4*ft,.15,'#1e3a8a',0,1.3*ft,bz+.8));
  for(const s of [-1,1]){ g.add(v3Box(26,.3,1.2,'#cbd5e1',s*32,1.5*ft,bz)); for(let i=-2;i<=2;i++) g.add(v3Box(.25,1.5*ft,1,'#64748b',s*32+i*6,.75*ft,bz)); }
  // Bleachers behind the benches, with a press box.
  const rows=['#94a3b8','#8391a7','#748199','#66728a','#59647c','#4c566d'], rh=1.4*ft;
  rows.forEach((c,i)=>g.add(v3Box(120,(i+1)*rh,2.2,c,0,(i+1)*rh/2,bz-8-i*2.2)));
  const pz=bz-8-rows.length*2.2-1.5, ph=rows.length*rh; g.add(v3Box(30,6,5,'#334155',0,ph+3,pz)); g.add(v3Box(28,2,.2,'#bfdbfe',0,ph+3.6,pz+2.6));
  // Tall nets behind each end line stop missed shots.
  for(const s of [-1,1]){ const x=s*(FL/2+11), h=14*ft, w=38; for(const z of [-w/2,0,w/2]) g.add(v3Rod([x,0,z],[x,h,z],.16,'#475569')); g.add(v3Rod([x,h,-w/2],[x,h,w/2],.06,'#475569'));
    if(!V3.lx3Stop){ V3.lx3Stop=lx3NetMat().clone(); V3.lx3Stop.color.set('#334155'); V3.lx3Stop.opacity=.3; }
    for(const t of [lx3Tri([x,0,-w/2],[x,0,w/2],[x,h,w/2],1.2),lx3Tri([x,0,-w/2],[x,h,w/2],[x,h,-w/2],1.2)]){ t.material=V3.lx3Stop; g.add(t); } }
  for(const sx of [-1,1]) for(const sz of [-1,1]){ const x=sx*82, z=sz>0?z1+26:pz-6, H=50; g.add(v3Rod([x,0,z],[x,H,z],.45,'#94a3b8')); const b=v3Box(1,4.5,8,'#fefce8',x,H+2,z); b.rotation.y=Math.atan2(-z,x)+Math.PI/2; g.add(b); }
};

/* ---- the ball, a bucket of balls and the training gear ---- */
SCENE3D.ball=o=>{ const T=V3.T, g=new T.Group(), sp=(r,m)=>new T.Mesh(new T.SphereGeometry(r,16,12),m);
  if(o&&o.type==='pucks'){ const b=v3Cyl(1.15,.95,1.5,'#f97316',18); b.position.y=.75; g.add(b);
    for(const [a,c,h] of [[0,0,1.75],[.55,.2,1.6],[-.5,.35,1.6],[.1,-.6,1.6],[-.45,-.4,1.6],[.4,.65,1.55],[1.9,.8,.3],[-1.6,1.1,.3]]){ const m=sp(LX3_BALL*.9,v3Mat('#f8fafc')); m.position.set(a,h,c); g.add(m); } return g; }
  const m=sp(LX3_BALL,v3Mat('#ffffff')); g.add(m);
  // A short fading trail behind a ball in the air, so passes and shots are easy to follow.
  const trail=[]; for(let i=0;i<7;i++){ const k='lx3t'+i; if(!V3.mats[k]) V3.mats[k]=new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.5*(1-i/7),depthWrite:false}); const t=sp(LX3_BALL*(.92-i*.08),V3.mats[k]); t.visible=false; g.add(t); trail.push(t); }
  g.userData.lx3={m,trail}; return g; };
SCENE3D.thing=o=>{ const T=V3.T, g=new T.Group(), c=o.color, f=LX3_FT*LX3_K, put=()=>{ g.position.set(v3X(o.x),0,v3Z(o.y)); g.rotation.y=-(o.rot||0)*Math.PI/180; g.scale.setScalar(o.scale||1); return {g}; };
  if(o.type==='minigoal'){ g.add(lx3Goal(GOAL.minigoal.h*LX3_K,4*f,GOAL.minigoal.d*LX3_K,'#334155',.09)); return put(); }
  if(o.type==='rebounder'){ const w=2.9, h=6*f; for(const s of [-1,1]){ g.add(v3Rod([s*w,0,.7],[s*w,h,-.9],.11,c||'#334155')); g.add(v3Rod([s*w,0,-1.6],[s*w,h*.75,-.5],.09,c||'#334155')); } // a tilted frame of netting facing +y on the field
    g.add(v3Rod([-w,h,-.9],[w,h,-.9],.11,c||'#334155')); g.add(v3Rod([-w,.1,.7],[w,.1,.7],.11,c||'#334155'));
    g.add(lx3Tri([-w,.1,.7],[w,.1,.7],[w,h,-.9],.5)); g.add(lx3Tri([-w,.1,.7],[w,h,-.9],[-w,h,-.9],.5)); return put(); }
  if(o.type==='dummy'){ const m=v3Cyl(.75,.85,5.2*f,c||'#1d4ed8',16); m.position.y=2.6*f; g.add(m); const hd=new T.Mesh(new T.SphereGeometry(.62,16,12),v3Mat(c||'#1d4ed8')); hd.position.y=5.6*f; g.add(hd); g.add(v3Cyl(1.3,1.3,.25,'#111827',20).translateY(.12)); g.add(v3Rod([-2.4,3.4*f,.95],[2.4,4.4*f,.95],.09,'#cbd5e1')); return put(); }
  if(o.type==='ladder'){ for(const s of [-1,1]) g.add(v3Box(12,.08,.14,'#334155',0,.05,s*1.3)); for(let i=0;i<=5;i++) g.add(v3Box(.2,.1,2.6,c||'#facc15',-6+i*2.4,.06,0)); return put(); }
  if(o.type==='hurdle'){ for(const s of [-1,1]){ g.add(v3Rod([s*2.8,0,0],[s*2.8,1.1,0],.09,'#334155')); g.add(v3Box(.2,.12,1.8,'#334155',s*2.8,.06,0)); } g.add(v3Box(5.7,.22,.14,c||'#f97316',0,1.1,0)); return put(); }
  if(o.type==='disc'){ const m=v3Cyl(.7,1.1,.28,c||'#facc15',20); m.position.y=.14; g.add(m); return put(); }
  if(o.type==='pole'){ g.add(v3Rod([0,0,0],[0,5.5*f,0],.12,c||'#ef4444')); g.add(v3Cyl(.6,.7,.15,'#334155',16).translateY(.08)); return put(); }
  return undefined; };

/* ================= where every ball is: in a stick, in the air or on the ground =================
   The flat animation only knows a point on the field for each ball. Here the drill's steps are
   read once to work out who has it: lx3Sim() gives each ball's place at the start of every step,
   and lx3Now() its place at this moment:
     {who}         in that player's stick
     {tr,f}        flying along pass or shot track tr, f = 0..1 of the way
     {at:[x,y],h}  on the ground (or h units up: in a girls' draw, or dropping down the net) */
const lx3People=()=>G.drill.objects.filter(o=>o.type==='player'||o.type==='coach');
function lx3Near(pos,p,r){ let best=null, bd=r*Math.max(1,G.settings.size); for(const o of lx3People()){ const q=pos[o.id]||o, d=Math.hypot(q.x-p.x,q.y-p.y); if(d<bd){ bd=d; best=o.id; } } return best; }
const lx3EndOf=tr=>tr.S.pts[tr.S.pts.length-1];
// Two opponents facing each other over a ball: a faceoff (boys) or a draw (girls).
function lx3Duel(b,pos){ const P=lx3People().filter(o=>{ const q=pos[o.id]||o; return Math.hypot(q.x-b.x,q.y-b.y)<3.4; }); const a=P.find(o=>o.team==='A'), c=P.find(o=>o.team==='B'); if(!a||!c) return null;
  const p=pos[a.id]||a, q=pos[c.id]||c; return (p.x-b.x)*(q.x-b.x)+(p.y-b.y)*(q.y-b.y)<0?[a.id,c.id]:null; }
// What a pass or shot line is: who throws it, who catches it, whether it goes in a goal, its arc.
function lx3What(tr,st){ if(tr._lx) return tr._lx; const p0=tr.S.pts[0], p1=lx3EndOf(tr), len=tr.S.len, W={len};
  W.from=lx3Near(st.startPos,p0,4.6); const end={...st.startPos}; for(const t of st.tracks) if(t.actor) end[t.actor]=lx3EndOf(t);
  const goals=[{x:GL,y:CY,rot:0},{x:FL-GL,y:CY,rot:180}].slice(G.drill.nets===false?2:0).concat(G.drill.objects.filter(o=>o.type==='net'||o.type==='minigoal'));
  if(tr.l.kind==='shot') for(const g of goals){ const a=(g.rot||0)*Math.PI/180, c=Math.cos(a), s=Math.sin(a), dx=p1.x-g.x, dy=p1.y-g.y, fx=dx*c+dy*s, fy=-dx*s+dy*c, k=g.type==='minigoal'?.62:1; // fx: in front of the goal line, fy: along it
    if(Math.abs(fx)<3&&Math.abs(fy)<LX3_GOAL.hw*k+.6){ const n=Math.abs(Math.round(p1.y*37+p0.x*13+p0.y*7))%3, back=1.8*k, side=lx3Clamp(fy*1.1,-1,1)*k; // where it hits the net
      W.goal={x:g.x-back*c-side*s,y:g.y-back*s+side*c,h:[2.2,1.2,1][n]*k,bounce:n===2&&len>9,g}; break; } }
  if(!W.goal){ W.to=lx3Near(end,p1,3.4); if(W.to===W.from) W.to=null; }
  const rb=!W.to&&!W.goal&&G.drill.objects.find(o=>o.type==='rebounder'&&Math.hypot(o.x-p1.x,o.y-p1.y)<4); W.h=rb?2.4:LX3_BALL;
  const rb0=!W.from&&G.drill.objects.find(o=>o.type==='rebounder'&&Math.hypot(o.x-p0.x,o.y-p0.y)<4); W.h0=rb0?2.4:LX3_BALL;
  // A pass is nearly flat when it is short and hangs more as it gets longer (20 yards: about 5 ft of arc).
  W.arc=tr.l.kind==='shot'?.015*len:len*Math.min(.13,.05+len/900);
  // A feed from X has to clear the crossbar: lift it if the line crosses a goal.
  if(tr.l.kind==='pass') for(const g of goals) if(g.type!=='minigoal') for(let i=1;i<tr.S.pts.length;i++){ const a=tr.S.pts[i-1], b=tr.S.pts[i]; if((a.x-g.x)*(b.x-g.x)<=0&&a.x!==b.x&&Math.abs(b.y-g.y)<LX3_GOAL.hw+.8){ const f=lx3Clamp(tr.S.cum[i]/len,.12,.88); W.arc=Math.max(W.arc,(LX3_GOAL.h+1.1-4)/(4*f*(1-f))); break; } }
  return tr._lx=W; }
// Every ball's place at the start of each step.
function lx3Sim(steps){ if(steps._lx) return steps._lx; const start=[], first=(steps[0]&&steps[0].startPos)||{}, taken=new Set(); let cur=new Map();
  const balls=G.drill.objects.filter(o=>o.type==='puck').map(b=>{ let use=999, ground=false; // the first line that touches this ball
    steps.some((st,i)=>st.tracks.some(tr=>{ if(tr.actor===b.id||tr.puck===b.id){ use=i; return true; } if(tr.l.kind==='ground'){ const e=lx3EndOf(tr); if(Math.hypot(e.x-b.x,e.y-b.y)<4){ use=i; ground=true; return true; } } return false; })); return {b,use,ground}; }).sort((x,y)=>x.use-y.use);
  for(const {b,ground} of balls){ const duel=lx3Duel(b,first), who=!ground&&!duel&&lx3Near(first,b,4.2), s={at:[b.x,b.y]}; if(duel) s.duel=duel;
    if(who&&!taken.has(who)){ taken.add(who); cur.set(b.id,{who}); } else cur.set(b.id,s); }
  steps.forEach((st,i)=>{ start.push(cur); const next=new Map(cur), flat=steps[i+1]?steps[i+1].startPos:null;
    for(const tr of st.tracks){ const k=tr.l.kind;
      if(isCarry(k)&&tr.puck) next.set(tr.puck,{who:tr.actor});
      else if(k==='ground'&&tr.actor){ const b=lx3Loose(cur,lx3EndOf(tr)); if(b) next.set(b,{who:tr.actor}); }
      else if(!isSkate(k)&&tr.actor) next.set(tr.actor,lx3Land(lx3What(tr,st),tr)); }
    // A player who runs off without a Cradle line leaves the ball where the flat view leaves it.
    if(flat) for(const [id,s] of next) if(s.who&&flat[id]&&flat[s.who]&&Math.hypot(flat[id].x-flat[s.who].x,flat[id].y-flat[s.who].y)>5) next.set(id,{at:[flat[id].x,flat[id].y]});
    cur=next; });
  if(!steps.length) start.push(cur); return steps._lx=start; }
const lx3Loose=(m,p)=>{ let best=null, bd=4.5; for(const [id,s] of m) if(s.at){ const d=Math.hypot(s.at[0]-p.x,s.at[1]-p.y); if(d<bd){ bd=d; best=id; } } return best; };
const lx3Land=(W,tr)=>{ const e=lx3EndOf(tr); return W.to?{who:W.to}:W.goal?{at:[W.goal.x,W.goal.y]}:{at:[e.x,e.y]}; };
export function lx3Now(){ const A=G.A, F=A?G.frame:null, key=F||V3.sig; if(V3.lx3&&V3.lx3.key===key) return V3.lx3;
  let steps; if(A) steps=A.steps; else { try{ steps=buildTimeline(); }catch(e){ steps=[]; } }
  const si=A?A.si:0, st=steps[si], start=lx3Sim(steps)[si]||new Map(), m=new Map(start), t=A?A.t:-1, tt=Math.max(0,t), N={key,steps,st,m,held:new Map(),play:!!(A&&A.playing)};
  if(A&&st){ let gi=0; for(const tr of st.tracks){ const k=tr.l.kind, dl=tr.delay||0, raw=(tt-dl)/(tr.move||tr.dur), f=lx3Clamp(raw,0,1), gk=tr.actor?null:'g'+gi++;
      if(isSkate(k)){ const g2=isCarry(k)&&!tr.puck?'g'+gi++:null; if(!tr.actor) continue;
        if(isCarry(k)){ const id=tr.puck||g2, s=start.get(id); if(tt>=dl&&(f>.12||!s||s.who)) m.set(id,{who:tr.actor}); }
        else if(k==='ground'&&f>.9){ const b=lx3Loose(start,lx3EndOf(tr)); if(b) m.set(b,{who:tr.actor}); }
        continue; }
      const id=tr.actor||gk, W=lx3What(tr,st), s=start.get(id), p0=tr.S.pts[0], duel=s&&s.duel; tr._key=id;
      if(f<LX3_HOLD){ if(duel) m.set(id,s); else if(tt>=dl&&(t>-.4||A.si>0)) m.set(id,W.from?{who:W.from,tr}:{at:[p0.x,p0.y],h:W.h0}); else if(!s) m.set(id,W.from?{who:W.from}:{at:[p0.x,p0.y],h:W.h0}); continue; }
      // A shot that is the last thing in its step gets its drop down the net inside its own time.
      const room=st.dur-tr.dur, cut=W.goal&&room<.25?.85:1, g=(f-LX3_HOLD)/(cut-LX3_HOLD);
      if(g<1){ m.set(id,{tr,f:g,duel}); continue; }
      const L=lx3Land(W,tr); if(W.goal){ const el=cut<1?(f-cut)/(1-cut):lx3Clamp((tt-tr.dur)/Math.min(.35,room),0,1); L.h=lx3Mix(W.goal.h,LX3_BALL,el*el); }
      m.set(id,L); }
    // A player who has run away from the ball he was holding (no Cradle line) has left it on the ground.
    for(const [id,s] of m) if(s.who&&start.get(id)===s&&F.pos[id]&&F.pos[s.who]&&Math.hypot(F.pos[id].x-F.pos[s.who].x,F.pos[id].y-F.pos[s.who].y)>5) m.set(id,{at:[F.pos[id].x,F.pos[id].y]}); }
  for(const [id,s] of m) if(s.who&&(s.tr||!N.held.has(s.who))) N.held.set(s.who,id); // one ball per stick; the one being thrown comes first
  for(const [id,s] of m) if(s.who&&N.held.get(s.who)!==id){ const p=(F&&F.pos[id])||G.drill.objects.find(o=>o.id===id); if(p) m.set(id,{at:[p.x,p.y]}); }
  return V3.lx3=N; }
// The pocket of a player's stick in the 3D world (as last drawn).
function lx3Pocket(id){ const e=V3.objs.get(id); if(!e||!e.pk) return null; const v=new V3.T.Vector3(); e.pk.getWorldPosition(v); return [v.x,v.y,v.z]; }
// Where a flying ball is at f: along its line, bent so it leaves one stick and arrives in the other.
function lx3Fly(s,f){ const tr=s.tr, S=tr.S, W=tr._lx, q=at(S,f*S.len), a=S.pts[0], b=lx3EndOf(tr), fs=v3Size();
  let A=tr._a; if(!A||s.duel) A=s.duel?[v3X((s.at0||a).x),s.duelH||LX3_BALL,v3Z((s.at0||a).y)]:[v3X(a.x),W.from?6*fs:W.h0,v3Z(a.y)];
  let B=W.to&&lx3Pocket(W.to); if(!B) B=W.goal?[v3X(W.goal.x),W.goal.h,v3Z(W.goal.y)]:[v3X(b.x),W.to?5*fs:W.h,v3Z(b.y)];
  let y; const arc=s.duel?(lx3Girls()?S.len*.25+3:.5):W.arc;
  if(W.goal&&W.goal.bounce){ const c=.74; y=f<c?A[1]+(LX3_BALL-A[1])*(f/c):LX3_BALL+(B[1]-LX3_BALL)*Math.sin((f-c)/(1-c)*Math.PI/2); } // a bounce shot: down to the turf, then up into the net
  else y=A[1]+(B[1]-A[1])*f+4*arc*f*(1-f);
  return [v3X(q.x)+(A[0]-v3X(a.x))*(1-f)+(B[0]-v3X(b.x))*f,Math.max(LX3_BALL,y),v3Z(q.y)+(A[2]-v3Z(a.y))*(1-f)+(B[2]-v3Z(b.y))*f]; }
// Put a ball where it belongs. view3d.js places the ball's group at (bx, by) on the field; the
// ball and its trail are moved inside that group. Returns the group's height (always 0 here).
function lx3Put(id,bx,by){ const N=lx3Now(), s=N.m.get(id), e=V3.objs.get(id)||(/^g\d+$/.test(id)?V3.ghosts[+id.slice(1)]:null), u=e&&e.g.userData.lx3; if(!u) return 0;
  const X=v3X(bx), Z=v3Z(by); let p=[X,LX3_BALL,Z], air=false; u.m.visible=true;
  if(s&&s.who){ u.m.visible=!V3.objs.get(s.who)?.pk; if(s.tr) s.tr._a=lx3Pocket(s.who); }
  else if(s&&s.tr){ const st0=s.duel&&N.st.startPos[id]; if(st0){ s.at0=st0; s.duelH=lx3Girls()?LX3_DRAW*v3Size():LX3_BALL; } p=lx3Fly(s,s.f); air=true; }
  else if(s) p=[v3X(s.at[0]),s.h??(s.duel&&lx3Girls()?LX3_DRAW*v3Size():LX3_BALL),v3Z(s.at[1])];
  u.m.position.set(p[0]-X,p[1],p[2]-Z);
  const step=.8/Math.max(4,air?s.tr.S.len:4); u.trail.forEach((m,i)=>{ const f=air?s.f-(i+1)*step:-1; m.visible=f>0; if(f>0){ const q=lx3Fly(s,f); m.position.set(q[0]-X,q[1],q[2]-Z); } });
  return 0; }
SCENE3D.lift=(k,f,tr)=>{ if(k!=='pass'&&k!=='shot') return null; lx3Now(); const id=tr.actor||tr._key; if(!id) return null; const p=at(tr.S,f*tr.S.len); return lx3Put(id,p.x,p.y); };
SCENE3D.rest=(o,p,F,key)=>lx3Put(o?o.id:key,p.x,p.y);

/* ================= the players: basic figures with lacrosse sticks ================= */
const LX3_SKIN=['#e3b48c','#c68e62','#8d5a3b','#f0c9a6','#a46f47'], LX3_HAIR=['#3b2a1e','#111111','#6b4423','#c9a25a','#1f1a17'];
const LX3_TH=1.45, LX3_SH=1.45, LX3_FOOT=.22, LX3_UA=1.12, LX3_FA=1.18; // thigh, shin, foot, upper arm, forearm to the palm
const LX3_DRAW=3.7; // a girls' draw is taken standing: the ball starts between the sticks, this high
// Stick lengths in feet: attack and midfield 40 in, a long pole (D and LSM, men only) 72 in, a goalie's 50 in with a big head.
const lx3Len=o=>o.role==='G'?4.3:SCENE3D.gender(o)!=='w'&&o.type==='player'&&(o.role==='D'||o.role==='LSM')?6:3.6;
function lx3Stick(o,c){ const T=V3.T, g=new T.Group(), len=lx3Len(o), big=o.role==='G'?1.5:1, hl=1.15*big, hw=.42*big, y0=len-hl;
  g.add(v3Rod([0,-.25,0],[0,y0+.05,0],.055,'#cbd5e1')); g.add(v3Cyl(.085,.085,.16,'#111827',10).translateY(-.25)); // the shaft and its butt end
  // The head: a narrow throat opening to a rounded scoop, with a mesh pocket hanging behind it.
  const out=(s,k)=>{ const w=hw*k, a=k<1?.16*big:0, b=k<1?.07*big:0; s.moveTo(-.06*k,a); s.quadraticCurveTo(-w*.75,hl*.3,-w,hl*.68); s.quadraticCurveTo(-w,hl-b,0,hl-b); s.quadraticCurveTo(w,hl-b,w,hl*.68); s.quadraticCurveTo(w*.75,hl*.3,.06*k,a); return s; };
  const sh=out(new T.Shape(),1); sh.holes.push(out(new T.Path(),.8)); const head=new T.Group(); head.position.y=y0; head.rotation.y=Math.PI/2; g.add(head);
  const fr=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.13,bevelEnabled:false,curveSegments:8}),v3Mat(c)); fr.position.z=-.06; head.add(fr);
  const bag=new T.Mesh(new T.SphereGeometry(1,14,10),lx3PocketMat()); bag.scale.set(hw*.82,hl*.38,.2*big); bag.position.set(0,hl*.57,-.1); head.add(bag);
  const pk=new T.Object3D(); pk.position.set(-.02,y0+hl*.55,0); g.add(pk);
  const ball=new T.Mesh(new T.SphereGeometry(.3,16,12),v3Mat('#ffffff')); ball.position.copy(pk.position); ball.visible=false; g.add(ball);
  return {g,pk,ball,len,hy:y0+hl*.55}; }
function lx3PocketMat(){ if(!V3.lx3Pk){ V3.lx3Pk=lx3NetMat().clone(); V3.lx3Pk.map=V3.lx3Pk.map.clone(); V3.lx3Pk.map.repeat.set(7,4); V3.lx3Pk.map.needsUpdate=true; } return V3.lx3Pk; }
SCENE3D.figure=o=>{ const T=V3.T, g=new T.Group(), coach=o.type==='coach', girl=SCENE3D.gender(o)==='w', gk=!coach&&o.role==='G', jersey=coach?(o.color||'#334155'):(o.color||teamColor(o.team));
  const skin=LX3_SKIN[(o.num||0)%LX3_SKIN.length], hair=LX3_HAIR[(o.num||0)%LX3_HAIR.length], dark='#111827', shorts=coach?'#1f2937':o.team==='B'?'#e5e7eb':'#1e293b', helmet=!coach&&(!girl||gk);
  const body=new T.Group(); g.add(body); g.add(v3Shadow(1.4));
  const legs=[]; for(const z of [-.36,.36]){ const hip=new T.Group(); hip.position.set(0,3,z); const knee=new T.Group(); knee.position.y=-LX3_TH; const ank=new T.Group(); ank.position.y=-LX3_SH;
    if(girl&&!coach){ hip.add(v3Box(.44,.5,.44,dark,0,-.25,0)); hip.add(v3Box(.4,LX3_TH-.4,.4,skin,0,-.45-(LX3_TH-.4)/2,0)); } else { hip.add(v3Box(.62,1.05,.6,shorts,0,-.45,0)); hip.add(v3Box(.4,.55,.4,skin,0,-1.15,0)); }
    knee.add(v3Box(.36,LX3_SH-.5,.36,gk&&girl?dark:skin,0,-(LX3_SH-.5)/2,0)); knee.add(v3Box(.4,.62,.4,coach?dark:'#f8fafc',0,-LX3_SH+.38,0)); // socks
    ank.add(v3Box(.95,LX3_FOOT,.42,coach?'#e5e7eb':dark,.2,-LX3_FOOT/2,0)); knee.add(ank); hip.add(knee); body.add(hip); hip.userData={knee,ank,side:z<0?-1:1}; legs.push(hip); }
  const up=new T.Group(); up.position.y=3; up.rotation.order='ZYX'; body.add(up); // lean first, then twist around the spine
  const torso=v3Cyl(girl?.62:.74,girl?.52:.62,1.95,jersey); torso.scale.z=1.18; torso.position.y=1.05; up.add(torso);
  if(girl&&!coach&&!gk){ const kilt=v3Cyl(.6,1.0,.95,o.team==='B'?'#e5e7eb':'#1e293b',18); kilt.position.y=-.3; up.add(kilt); }
  const sh=new T.Mesh(new T.SphereGeometry(.84,16,10),v3Mat(jersey)); sh.scale.set(helmet?.95:.8,helmet?.55:.45,helmet?1.3:1.02); sh.position.y=2; up.add(sh); // shoulder pads for boys
  if(gk){ const cp=v3Box(.35,1.35,1.35,dark,.55,1.3,0); up.add(cp); } // the goalie's chest protector
  const neck=v3Cyl(.2,.22,.3,skin); neck.position.y=2.3; up.add(neck);
  const hd=new T.Group(); hd.position.y=2.78; up.add(hd); const ball=(r,m)=>new T.Mesh(new T.SphereGeometry(r,18,14),v3Mat(m));
  hd.add(ball(.42,skin));
  if(helmet){ const s=new T.Mesh(new T.SphereGeometry(.56,18,14,0,Math.PI*2,0,Math.PI*.62),v3Mat(jersey)); s.position.y=.03; hd.add(s); hd.add(v3Box(.42,.08,.8,'#f8fafc',.55,.2,0)); // the shell and its visor
    for(const y of [-.02,-.2,-.38]) hd.add(v3Box(.07,.06,.66-(-.02-y)*.4,'#d1d5db',.58,y,0)); hd.add(v3Box(.07,.5,.06,'#d1d5db',.6,-.2,0)); for(const z of [-1,1]) hd.add(v3Box(.45,.07,.07,'#d1d5db',.36,-.36,z*.33)); // the face mask
    if(gk) hd.add(v3Box(.1,.3,.5,'#d1d5db',.45,-.58,0)); } // throat guard
  else if(coach){ const cap=new T.Mesh(new T.SphereGeometry(.45,16,10,0,Math.PI*2,0,Math.PI*.5),v3Mat(jersey)); hd.add(cap); hd.add(v3Box(.5,.06,.6,jersey,.4,.04,0)); }
  else { const h=new T.Mesh(new T.SphereGeometry(.47,16,10,0,Math.PI*2,0,Math.PI*.56),v3Mat(hair)); h.position.x=-.05; h.rotation.z=.3; hd.add(h);
    const gg=new T.Mesh(new T.TorusGeometry(.42,.055,8,24),v3Mat(dark)); gg.rotation.x=Math.PI/2; gg.position.y=.05; hd.add(gg); for(const z of [-.17,.17]) hd.add(v3Box(.1,.2,.26,'#334155',.42,.03,z)); } // goggles and their strap
  let tail=null; if(girl){ tail=new T.Group(); tail.position.set(-.46,.08,0); tail.add(ball(.16,hair)); const t=v3Cyl(.15,.06,.85,hair,10); t.position.set(-.08,-.42,0); tail.add(t); hd.add(tail); }
  // Arms are aimed by lx3Reach so both hands stay on the stick.
  const arms=[]; for(const z of girl?[-.76,.76]:[-.92,.92]){ const a=new T.Group(); a.position.set(0,1.95,z); const el=new T.Group(); el.position.y=-LX3_UA; a.add(el);
    a.add(v3Box(.38,girl?.5:.7,.38,jersey,0,girl?-.2:-.32,0)); a.add(v3Box(.28,LX3_UA,.28,skin,0,-LX3_UA/2,0)); if(helmet) a.add(v3Box(.36,.4,.36,dark,0,-LX3_UA+.05,0)); // elbow pads
    el.add(v3Box(.26,LX3_FA-.15,.26,skin,0,-(LX3_FA-.15)/2,0)); el.add(helmet?v3Box(.36,.5,.36,o.team==='B'?'#f8fafc':dark,0,-LX3_FA+.05,0):v3Box(.26,.28,.24,skin,0,-LX3_FA+.02,0)); // gloves, or bare hands
    up.add(a); a.userData={el}; arms.push(a); }
  const st=lx3Stick(o,gk?'#f8fafc':o.team==='B'?'#f8fafc':'#fde047'); up.add(st.g);
  const size=girl?.95:1.03, S=v3Size()*size, lab=v3Label(innerLabel(o),jersey,1/S); lab.position.y=7.5/size; // women a little shorter than men
  g.add(lab); g.scale.setScalar(S);
  const e={g,legs,arms,up,body,hd,tail,st,pk:st.pk,coach,goalie:gk,lab,mv:0,roll:0,pose:lx3Pose,P:{},o}; lx3Pose(e,{ph:0,mv:0}); return e; };

// Bend an arm so its palm is at point p (in the upper body's space): shoulder → elbow (down and out) → hand.
function lx3Reach(a,p,side){ const T=V3.T, d=new T.Vector3().copy(p).sub(a.position), L=lx3Clamp(d.length(),.3,LX3_UA+LX3_FA-.01), n=d.clone().normalize();
  const ca=lx3Clamp((LX3_UA*LX3_UA+L*L-LX3_FA*LX3_FA)/(2*LX3_UA*L),-1,1), pole=new T.Vector3(-.35,-1,side*.7); pole.addScaledVector(n,-pole.dot(n)).normalize();
  const E=n.clone().multiplyScalar(LX3_UA*ca).addScaledVector(pole,LX3_UA*Math.sqrt(1-ca*ca)), dn=new T.Vector3(0,-1,0);
  a.quaternion.setFromUnitVectors(dn,E.clone().normalize()); const h=n.multiplyScalar(L).sub(E).normalize(); a.userData.el.quaternion.setFromUnitVectors(dn,h.applyQuaternion(a.quaternion.clone().invert())); }

// Stick poses, in the upper body's space: [bottom hand x,y,z, the way the head points x,y,z, the way
// the pocket opens x,y,z, top hand's distance up the shaft, lean, twist (+ turns left), crouch].
// They are for a right-handed player; the split dodge mirrors them (P.m goes from 1 to -1).
const LX3_P={
  ready: [.78,.55,-.15, .28,.9,.32, .95,-.2,0, 1.3, .2,0,.35],
  carry: [.68,.75,-.2, .08,.9,.42, .9,0,.35, 1.3, .18,.1,.15],
  def:   [.75,.8,.2, .93,.32,-.12, -.3,.95,0, 1.25, .34,0,.75],
  pCock: [.9,1.35,-.05, -.55,.76,.34, .75,.6,0, 1.2, .04,-.4,.2],
  pRel:  [1.0,1.1,-.15, .5,.84,.12, .85,-.5,0, 1.2, .2,.12,.2],
  pFol:  [.75,.6,-.3, .93,-.2,-.25, .2,.95,0, 1.2, .3,.35,.25],
  sCock: [.85,1.6,-.15, -.8,.45,.4, .5,.85,0, 1.3, .0,-.8,.35],
  sRel:  [1.1,1.25,-.15, .55,.8,.2, .85,-.5,0, 1.3, .3,.2,.35],
  sFol:  [.6,.6,-.45, .72,-.55,-.42, .5,.85,0, 1.3, .5,.75,.4],
  catch: [.95,1.0,-.05, .42,.88,.2, .95,-.25,0, 1.25, .1,0,.3],
  pick:  [.72,.45,-.3, .05,.95,.3, 1,0,0, 1.4, .08,0,.7],
  goal:  [.85,.8,-.35, .15,.92,.35, 1,0,0, 1.35, .3,0,.7],
  draw:  [1.5,.75,1.45, 0,.02,-1, 0,1,0, 1.0, .12,0,.35]};
const lx3Blend=(a,b,k)=>a.map((v,i)=>lx3Mix(v,b[i],k));
// Pose a player for this frame (see v3CourtPose for what view3d.js passes in). Returns true while
// something is still moving, so the view keeps drawing.
function lx3Pose(e,s){ const T=V3.T, {ph=0,mv:mv0=0,kind,f=0}=s, o=e.o, P=e.P, N=lx3Now(), F=G.A?G.frame:null, S=e.g.scale.x, pos=(F&&F.pos[o.id])||o, st=G.A?N.st:null, t=G.A?G.A.t:0;
  let moving=false; const run=P.ph!==undefined&&ph!==P.ph&&!!F; P.ph=ph; if(e.goalie){ P.gm=lx3Mix(P.gm||0,run?1:0,.15); if(P.gm>.01) moving=true; }
  const mv=e.goalie?P.gm:mv0, has=N.held.has(o.id);
  // This player's part in the step's passes and shots: throwing one, or about to catch one.
  let me=null, get=null, shotAt=null, wind=0; if(st) for(const tr of st.tracks) if(!isSkate(tr.l.kind)){ const W=lx3What(tr,st), q=lx3Clamp((Math.max(0,t)-(tr.delay||0))/(tr.move||tr.dur),0,1);
    if(W.from===o.id&&q<1&&t>=(tr.delay||0)&&!me) me={tr,W,q}; else if(W.from===o.id&&t<0&&!(tr.delay>0)){ wind=lx3Clamp((t+.4)/.3,0,1); me={tr,W,q:0,pre:true}; }
    if(W.to===o.id&&q>.2&&q<1&&!get) get={tr,W,q}; if(W.goal&&e.goalie&&q>LX3_HOLD&&Math.hypot(W.goal.x-pos.x,W.goal.y-pos.y)<9) shotAt={W,q}; }
  let duel=null, db=null; for(const [id,b] of N.m) if(b.duel&&b.duel.includes(o.id)&&(!b.tr||b.f<.25)){ duel=b; db=b.at||[N.st.startPos[id].x,N.st.startPos[id].y]; }
  // Which way a player who stands still looks: at the pass, the ball, or the goal.
  let look=null; const ball=(()=>{ let best=null, bd=1e9; for(const [id,b] of N.m){ const p=b.who?((F&&F.pos[b.who])||G.drill.objects.find(q=>q.id===b.who)):b.tr?at(b.tr.S,b.f*b.tr.S.len):{x:b.at[0],y:b.at[1]}; if(!p||b.who===o.id) continue; const d=Math.hypot(p.x-pos.x,p.y-pos.y); if(d<bd&&d>2){ bd=d; best={p,b,d}; } } return best; })();
  if(duel) look={x:db[0],y:db[1]}; else if(me) look=lx3EndOf(me.tr); else if(get){ const q=lx3Now().m.get(get.tr.actor||get.tr._key); look=q&&q.tr&&!q.who?at(q.tr.S,q.f*q.tr.S.len):get.tr.S.pts[0]; }
  else if(!F&&has){ const tr=(()=>{ for(const x of N.steps) for(const y of x.tracks) if(y.actor===N.held.get(o.id)||y.puck===N.held.get(o.id)) return y; })(); look=tr?at(tr.S,Math.min(3,tr.S.len)):{x:FL-GL,y:CY}; }
  else if(!e.goalie&&!has&&ball) look=ball.p; else if(has||!e.goalie) look={x:o.team==='B'&&has?GL:FL-GL,y:CY};
  if(e.goalie&&F&&!run&&ball&&ball.b.at&&ball.d<9) look={x:pos.x+(pos.x>FL/2?-20:20),y:pos.y}; // the ball is in the net behind him: he looks out, not into the goal
  let h=-e.g.rotation.y, aim=look&&Math.hypot(look.x-pos.x,look.y-pos.y)>.4?Math.atan2(look.y-pos.y,look.x-pos.x):h, turn=0;
  if(!run&&(F||has||duel||!(V3.face&&V3.face.has(o.id)))&&look){ const d=lx3Turn(h,aim); h+=F?d*.22:d; if(F&&Math.abs(d)>.02) moving=true; V3.head.set(o.id,h); e.g.rotation.y=-h; }
  else if(run&&(me||get)) turn=-lx3Clamp(lx3Turn(h,aim),-1,1); // on the run, the shoulders turn to the target
  // The pose to ease toward, and how quickly.
  const mine=ball&&ball.b.who&&G.drill.objects.find(q=>q.id===ball.b.who), foe=mine&&mine.team&&o.team!==mine.team; let to=LX3_P.ready, r=.18, gw=0;
  if(e.goalie&&!has&&!me){ to=LX3_P.goal; if(shotAt){ const b=shotAt.W.goal, k=lx3Clamp((shotAt.q-LX3_HOLD)/.5,0,1), a=h, dx=b.x-pos.x, dy=b.y-pos.y, side=lx3Clamp((-Math.sin(a)*dx+Math.cos(a)*dy)/S,-1.4,1.4); // the stick goes to the shot
      to=lx3Blend(to,[1.1,.8+(b.h>1.6?.5:-.3),side*.4, .45,b.h>1.6?.85:-.55,side*.7, 1,0,0, 1.3, .4,0,b.h>1.6?.4:1.1],k); r=.4; } }
  else if(duel) { to=lx3Girls()?LX3_P.draw:LX3_P.ready; gw=lx3Girls()?0:2; }
  else if(has) to=LX3_P.carry;
  else if(kind==='pick'&&f>.75) to=LX3_P.pick;
  else if(foe&&ball.d<15) to=LX3_P.def;
  if(get&&!me){ to=lx3Blend(to,LX3_P.catch,(get.q-.2)/.25); r=.25; }
  if(kind==='ground'&&f>.45){ gw=f<.93?1:0; r=.25; }
  if(me&&!duel){ const sh=me.tr.l.kind==='shot', C=LX3_P[sh?'sCock':'pCock'], R=LX3_P[sh?'sRel':'pRel'], L=LX3_P[sh?'sFol':'pFol'], w=me.q;
    if(me.pre){ to=lx3Blend(LX3_P.carry,C,wind); r=.35; } else if(w<.12){ to=C; r=.45; } else if(w<LX3_HOLD){ to=lx3Blend(C,R,(w-.12)/(LX3_HOLD-.12)); r=.75; } else if(w<.7){ to=lx3Blend(R,L,(w-LX3_HOLD)/.2); r=.5; } else to=L; P.fol=12; }
  else if(P.fol>0&&F){ P.fol--; r=.12; moving=true; }
  const V=P.v; if(!V) P.v=to.slice(); else for(let i=0;i<to.length;i++){ const d=to[i]-V[i]; V[i]+=d*r; if(Math.abs(d)>.01) moving=true; }
  const ease=(k,v,q)=>{ const a=P[k]===undefined?v:P[k], n=a+(v-a)*q; P[k]=n; if(Math.abs(v-n)>.01) moving=true; return n; };
  const v=P.v.slice(), g1=ease('g1',gw===1?1:0,.22), g2=ease('g2',gw===2?1:0,.25), tw=ease('tw',turn,.25);
  // A split dodge: halfway along the line the stick crosses the face to the other hand, with a lean the other way.
  const m=ease('m',kind==='dodge'&&f>.4||has&&F&&P.m<0?-1:1,.2), jab=kind==='dodge'?Math.sin(Math.PI*lx3Clamp((f-.15)/.6,0,1))*.28:0;
  // Cradling: the wrists roll the stick in and out to keep the ball in the pocket.
  let roll=0; if(has&&!me&&F){ const c=Math.max(0,t)*8.5+(G.A.si||0)*2; roll=Math.sin(c)*.85; v[5]+=Math.sin(c)*.2; v[3]+=Math.cos(c)*.1; v[2]+=Math.sin(c)*.06; if(N.play) moving=true; }
  const lean=v[10]+mv*.12+g1*.75+g2*.72, cr=v[12]*(1-mv*.6)+g1*.75+g2*1.2; e.body.position.x=-g2*.95; // over a faceoff they sit back so their helmets don't meet
  // Legs: running strides, a crouch, feet a little wider when crouched; the lower foot stays on the grass.
  const k=ph*3.3; let low=9; e.legs.forEach((L,i)=>{ const u=L.userData, sg=Math.sin(k+(i?Math.PI:0)), step=me&&!me.pre&&!run?Math.sin(Math.PI*lx3Clamp(me.q/.6,0,1))*.45*(i?-1:1):0; // a step into a pass or shot
    const th=mv*.85*sg*(s.back?-.7:1)+cr*.6+step, kn=-(mv*(.4+.85*Math.max(0,s.back?sg:-sg))+cr*1.05); L.rotation.set(-u.side*.12*Math.min(1,cr),0,th); u.knee.rotation.z=kn; u.ank.rotation.z=-(th+kn)*.85;
    low=Math.min(low,LX3_TH*Math.cos(th)+LX3_SH*Math.cos(th+kn)+LX3_FOOT); });
  const hip=Math.min(low,3.1); for(const L of e.legs) L.position.y=hip; e.up.position.y=hip; e.up.rotation.set(jab,v[11]*m+tw,-lean); e.hd.rotation.z=lean*.75; e.hd.rotation.y=-(v[11]*m+tw)*.7; // eyes stay on the play
  if(e.tail) e.tail.rotation.z=-.25-mv*(.5+.25*Math.sin(k*2));
  // The stick, then the hands on it.
  const B=new T.Vector3(v[0],v[1],v[2]*m), d=new T.Vector3(v[3],v[4],v[5]*m).normalize(), face=new T.Vector3(v[6],v[7],v[8]*m); let top=Math.min(v[9],e.st.len-1.3), slide=0;
  if(g1>.01||g2>.01){ e.up.updateMatrix(); const inv=e.up.matrix.clone().invert(), q=e.up.quaternion.clone().invert(), L=e.st.hy, w=Math.max(g1,g2); let H, D;
    if(g2>g1){ const dist=Math.hypot(db?db[0]-pos.x:1.45,db?db[1]-pos.y:0)/S; P.fd=db?dist:P.fd||2; H=new T.Vector3(P.fd-.25+g2*.95,.16,.2); D=new T.Vector3(0,.02,-1); slide=g2*(L-1.75); } // faceoff: the stick flat on the ground beside the ball
    else { H=new T.Vector3(3.1,.22,.2); D=new T.Vector3(.82,-.57,0); } // scooping: the head slides under the ball
    D.normalize(); const b2=H.clone().addScaledVector(D,-(L-slide)).applyMatrix4(inv); B.lerp(b2,w); d.lerp(D.applyQuaternion(q),w).normalize(); face.lerp(new T.Vector3(g2>g1?-1:.4,g2>g1?0:1,0).applyQuaternion(q),w); }
  const z=face.clone().cross(d).normalize(), x=d.clone().cross(z), mt=new T.Matrix4().makeBasis(x,d,z); e.st.g.quaternion.setFromRotationMatrix(mt); if(roll) e.st.g.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),roll));
  e.st.g.position.copy(B).addScaledVector(d,-slide); const lo=m>0?0:1; lx3Reach(e.arms[lo],B,lo?1:-1); lx3Reach(e.arms[1-lo],B.clone().addScaledVector(d,top),lo?-1:1);
  e.st.ball.visible=has; return moving; }
