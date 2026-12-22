// 🧊 Basketball in the 3D view (shared/planner/view3d.js): hoops at a real 10 ft with glass backboards,
// a gym around the court, a ball that is dribbled, passed and shot in real arcs, and the players
// posed for basketball, in two looks (🧍 in the camera bar): Lifelike (shared/planner/athlete3d.js, painted and
// posed at the end of this file) and Simple (shared/planner/court3d.js, basic figures in sneakers).
//
// Sizes are in drill units: 1 foot = FT = 2.128 units (sport.js). The floor is the flat drawing itself, so
// the high school, college or NBA lines, the court style and the center logo always match the flat view.
//
// Who has the ball, who is shooting, who is about to catch: bb3Scan() works that out once per frame from
// the same timeline the flat animation plays (G.A, anim.js). bb3Pose() poses each player from it, and
// bb3Lift()/bb3Rest() put the ball in the player's actual hands, on the floor of a dribble, or in the air.
import { V3, v3Box, v3Clamp, v3Cyl, v3Mat, v3RR, v3Rod, v3Size, v3X, v3Z } from '../../shared/planner/view3d.js';
import { v3FigureCourt } from '../../shared/planner/court3d.js';
import { v3AthFigure, v3AthKit, v3AthLoad, v3AthPalm, v3AthReach, v3PaintFace } from '../../shared/planner/athlete3d.js';
import { v3Look } from '../../shared/planner/rig3d.js';
import { v3Arch, v3Mix, v3Twill } from '../../shared/planner/uniform3d.js';
import { ACT } from '../../shared/planner/actions.js';
import { saveSettings } from '../../shared/planner/data.js';
import { at } from '../../shared/planner/geometry.js';
import { G } from '../../shared/planner/g.js';
import { teamColor } from '../../shared/planner/state.js';
import { $, toast } from '../../shared/planner/util.js';
import { BB, BX, CW, CY, FL, FT, GOAL, SCENE3D } from './sport.js';
import { TH } from './markup.js';

const BB3_RIM=10*FT, BB3_RIMR=.75*FT;   // rim height (10 ft) and radius (18 in across)
const BB3_R=.5*FT;                      // the ball: 9.4 in across in life, drawn 12 in so it reads from the stands
const BB3_REACH=5;                      // a ball this close (units) to a player is in their hands, as in anim.js
const BB3_WINDUP=.3, BB3_HOLD=.27;      // seconds of gathering before a shot's line starts; the share of the line view3d.js holds the ball
const bb3Now=()=>performance.now()/1000;
const bb3Turn=(a,b)=>((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; // shortest turn from a to b
const bb3Mix=(a,b,k)=>a+(b-a)*k;

SCENE3D.acts={shot:'shot',pass:'pass',handoff:'pass'};
SCENE3D.scoreboard=false; SCENE3D.lamps=false; // they would hang between the cameras and the rims
// An upright phone or tablet opens behind the offense (the hoop faces the camera); wider screens open on the TV side.
Object.defineProperty(SCENE3D,'preset',{get:()=>innerHeight>innerWidth*1.1?'end':''});
// Frame the TV and End cameras on players and hoops, not only the floor: aim a few feet up, and stand back far
// enough for the top of the backboard (13 ft) and the near line to fit, whatever the screen's shape.
SCENE3D.camFit=(name,to,b,vf,hf)=>{ if(name!=='tv'&&name!=='end') return to; const end=name==='end', deep=end?b.w:b.h, wide=end?b.h:b.w, phi=end?1.12:1.1, tall=13*FT, up=(end&&innerWidth<500?14:1.5)*FT; // on a phone the camera buttons take two rows, so End aims higher to bring the hoop out from under them
  const rh=(deep*Math.cos(phi)+tall*Math.sin(phi))/2/Math.tan(vf/2)+deep*.16, rw=(wide/2+3*FT)/Math.tan(hf/2)+(end?-deep*.12:deep*.28);
  return {t:{x:v3X(b.cx),y:up,z:v3Z(b.cy)},r:v3Clamp(Math.max(rh,rw),40,620),phi,theta:to.theta}; };
SCENE3D.sig=()=>(G.drill.nets!==false?'h':'')+(G.settings.court||'')+teamColor('A');

/* ---- 📷 Baseline camera, and ♂ / ♀ / mixed players ---- */
SCENE3D.goalieBtn='<button data-act="bb3base" title="From the floor behind the baseline, like a courtside photographer. Tap again for the other end">📷 Baseline</button>';
SCENE3D.barHtml='<button data-act="bb3who" title="Players: men, women or mixed">♂ Men</button>';
// Everyone in the drill, coaches too. The same choice is in Settings (V3.who, menu.js).
const BB3_WHO=[['m','♂ Men','men'],['w','♀ Women','women'],['x','⚥ Mixed','mixed']];
V3.who=BB3_WHO;
const bb3Who=()=>BB3_WHO.find(n=>n[0]===G.settings.players3d)||BB3_WHO[0];
SCENE3D.gender=o=>{ const w=bb3Who()[0]; return w==='x'?((o.num||(o.role||'').length+(o.role||' ').charCodeAt(0))%2?'m':'w'):w; };
SCENE3D.barState=()=>{ const w=$('#v3bar [data-act="bb3who"]'), b=$('#v3bar [data-act="bb3base"]'); if(w) w.textContent=innerWidth<360?{m:'♂ Men',w:'♀ Wom.',x:'⚥ Mix'}[bb3Who()[0]]:bb3Who()[1]; /* two rows of buttons on a small phone */ if(b) b.classList.toggle('on',V3.preset==='base'); };
ACT.bb3who=()=>{ const n=BB3_WHO[(BB3_WHO.indexOf(bb3Who())+1)%BB3_WHO.length]; G.settings.players3d=n[0]; saveSettings(); V3.sig=''; SCENE3D.barState(); V3.dirty=true; toast('Players: '+n[2]); };
let bb3End=1;
ACT.bb3base=()=>{ bb3End=V3.preset==='base'?-bb3End:bb3Attack(); V3.pov=null; V3.preset='base';
  const eye={x:bb3End*(FL/2+13*FT),y:4.5*FT,z:15*FT}, look={x:bb3End*(FL/2-20*FT),y:7.5*FT,z:-3*FT}, dx=eye.x-look.x, dy=eye.y-look.y, dz=eye.z-look.z, r=Math.hypot(dx,dy,dz), f=V3.ctl;
  V3.tw={from:{t:{...f.t},r:f.r,phi:f.phi,theta:f.theta},to:{t:look,r,phi:Math.acos(dy/r),theta:Math.atan2(dx,dz)},t0:performance.now(),dur:650};
  document.querySelectorAll('#v3bar button[data-v]').forEach(x=>x.classList.remove('on')); const p=$('#v3bar [data-v="pov"]'); if(p) p.textContent='👁 Player'; SCENE3D.barState(); V3.dirty=true; };

/* ---- where the baskets are ---- */
// The end the drill attacks (1 = right): the one its view shows, else where its shots go.
function bb3Attack(){ const v=G.drill.view||'full'; if(v==='half'||v==='zone') return 1; if(v==='halfL'||v==='zoneL') return -1;
  let n=0; for(const l of G.drill.lines) if(l.kind==='shot') n+=l.points[l.points.length-1].x>FL/2?1:-1; return n<0?-1:1; }
// Rim centers in drill units: the court's two and any Hoop objects.
function bb3Rims(){ const r=G.drill.nets!==false?[{x:BX,y:CY},{x:FL-BX,y:CY}]:[];
  for(const o of G.drill.objects) if(o.type==='net'){ const a=(o.rot||0)*Math.PI/180; r.push({x:o.x+Math.cos(a)*GOAL.net.d,y:o.y+Math.sin(a)*GOAL.net.d}); } return r; }

/* ---- a hoop: backboard face at x=0, rim in front of it (+x), post behind ---- */
function bb3Hoop(portable){ const T=V3.T, g=new T.Group(), pad=teamColor('A'), d=GOAL.net.d;
  if(!V3.bb3Glass){ V3.bb3Glass=new T.MeshPhongMaterial({color:'#dbeafe',transparent:true,opacity:.28,shininess:90,side:T.DoubleSide,depthWrite:false});
    const cv=document.createElement('canvas'); cv.width=cv.height=64; const x=cv.getContext('2d'); x.strokeStyle='#fff'; x.lineWidth=7; x.beginPath(); x.moveTo(0,0); x.lineTo(64,64); x.moveTo(64,0); x.lineTo(0,64); x.stroke();
    const t=new T.CanvasTexture(cv); t.wrapS=t.wrapT=1000; t.repeat.set(12,4); V3.bb3Net=new T.MeshLambertMaterial({map:t,transparent:true,alphaTest:.2,side:T.DoubleSide,color:'#f8fafc'}); }
  // Backboard: 6 × 3.5 ft, its bottom edge 9 ft up; white border and the 24 × 18 in square above the rim.
  const W=6*FT, H=3.5*FT, y0=9*FT, b=.17*FT, face=.06;
  const glass=new T.Mesh(new T.BoxGeometry(.12*FT,H,W),V3.bb3Glass); glass.position.set(-.06*FT,y0+H/2,0); g.add(glass);
  const frame=(w,h,cy,t,c)=>{ for(const s of [-1,1]){ g.add(v3Box(.16*FT,t,w,c,-.05*FT+face,cy+s*(h/2-t/2),0)); g.add(v3Box(.16*FT,h,t,c,-.05*FT+face,cy,s*(w/2-t/2))); } };
  frame(W,H,y0+H/2,b,'#f8fafc'); frame(2*FT,1.5*FT,BB3_RIM+.75*FT,b,'#f8fafc');
  g.add(v3Box(.4*FT,.3*FT,W,pad,-.06*FT,y0-.1*FT,0)); // the padded bottom edge
  // Rim, its bracket and the net (18 in long, narrower at the bottom).
  const rim=new T.Mesh(new T.TorusGeometry(BB3_RIMR,.075*FT,8,32),v3Mat('#ea580c')); rim.rotation.x=Math.PI/2; rim.position.set(d,BB3_RIM,0); g.add(rim);
  g.add(v3Box(d-BB3_RIMR,.14*FT,.5*FT,'#ea580c',(d-BB3_RIMR)/2,BB3_RIM-.04*FT,0));
  const net=new T.Mesh(new T.CylinderGeometry(BB3_RIMR,BB3_RIMR*.62,1.5*FT,20,1,true),V3.bb3Net); net.geometry.translate(0,-.75*FT,0); net.position.set(d,BB3_RIM,0); g.add(net); g.userData.net=net;
  // The post stands out of bounds, padded to 6 ft, with an arm up to the backboard.
  const px=portable?-2.2*FT:-7.2*FT;
  g.add(v3Box(.7*FT,8.4*FT,.7*FT,'#334155',px,4.2*FT,0)); g.add(v3Box(1.3*FT,6*FT,1.3*FT,pad,px,3.4*FT,0)); g.add(v3Box(portable?2.6*FT:4*FT,.8*FT,portable?3*FT:4*FT,'#1f2937',px-(portable?.6:1)*FT,.4*FT,0));
  for(const z of [-.55,.55]) g.add(v3Rod([px,8.2*FT,z*.4*FT],[-.2*FT,10.6*FT,z*FT],.13*FT,'#334155'));
  g.add(v3Rod([px,7*FT,0],[-.2*FT,9.4*FT,0],.13*FT,'#334155'));
  return g; }

/* ---- the gym ---- */
SCENE3D.scenery=walls=>{ const T=V3.T, g=new T.Group(); walls.add(g); V3.bb3Nets=[];
  if(G.drill.nets!==false) for(const [x,r] of [[BB,0],[FL-BB,Math.PI]]){ const h=bb3Hoop(false); h.position.set(v3X(x),0,v3Z(CY)); h.rotation.y=r; g.add(h); h.traverse(m=>{ if(m.isMesh&&!m.material.transparent) m.castShadow=true; });
    V3.bb3Nets.push({m:h.userData.net,x:r?FL-BX:BX,y:CY}); }
  // The floor carries on past the lines in the court style's outside color.
  const E=5.9, shape=v3RR(-16*FT,-11*FT,FL+16*FT,CW+11*FT,0); shape.holes.push(v3RR(-E,-E,FL+E,CW+E,0,true)); // a frame around the drawing, which covers 6 units past the lines
  const apron=new T.Mesh(new T.ShapeGeometry(shape),v3Mat(TH().bg)); apron.rotation.x=-Math.PI/2; apron.position.y=.02; apron.receiveShadow=true; g.add(apron);
  // Team benches and the scorer's table on the far side, and bleachers behind them. The near side stays
  // low, so nothing stands between the TV camera and the near sideline.
  const far=v3Z(0)-6*FT, near=v3Z(CW);
  g.add(v3Box(16*FT,2.6*FT,2*FT,'#1e293b',0,1.3*FT,far)); g.add(v3Box(16.4*FT,.2*FT,2.4*FT,'#e2e8f0',0,2.7*FT,far));
  for(const s of [-1,1]) for(let i=0;i<8;i++){ const x=s*(13+i*2.2)*FT, c=teamColor(s<0?'A':'B'); g.add(v3Box(1.7*FT,.25*FT,1.6*FT,c,x,1.5*FT,far)); g.add(v3Box(1.7*FT,1.5*FT,.2*FT,c,x,2.5*FT,far-.8*FT)); g.add(v3Box(1.3*FT,1.4*FT,1.2*FT,'#475569',x,.7*FT,far)); }
  const rows=['#3b4a63','#34435a','#2e3c52','#283549','#232f41','#1f2a3a','#1b2534','#18212e'];
  rows.forEach((c,i)=>{ const h=(i+1)*1.3*FT; g.add(v3Box(FL+10*FT,h,2.6*FT,c,0,h/2,far-(5+i*2.6)*FT)); });
  rows.slice(0,3).forEach((c,i)=>{ const h=(i+1)*FT; g.add(v3Box(FL+10*FT,h,2.6*FT,c,0,h/2,near+(12+i*2.6)*FT)); });
};

/* ---- the ball, the ball rack and training gear ---- */
function bb3BallMesh(r){ const T=V3.T; if(!V3.bb3BallMat){ const cv=document.createElement('canvas'); cv.width=512; cv.height=256; const x=cv.getContext('2d');
    x.fillStyle='#e0701c'; x.fillRect(0,0,512,256); x.fillStyle='rgba(120,50,10,.22)'; for(let i=0;i<2600;i++) x.fillRect((i*197)%512,(i*89.3)%256,1.6,1.6); // pebbling
    // Seams: the equator, two meridians and the two curved panels.
    x.strokeStyle='#2a1206'; x.lineWidth=7; const ln=f=>{ x.beginPath(); for(let u=0;u<=512;u+=8) u?x.lineTo(u,f(u)):x.moveTo(u,f(u)); x.stroke(); };
    ln(()=>128); for(const u of [2,256,510]){ x.beginPath(); x.moveTo(u,0); x.lineTo(u,256); x.stroke(); } for(const s of [-1,1]) ln(u=>128+s*(62+26*Math.cos(u/512*Math.PI*4)));
    const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; V3.bb3BallMat=new T.MeshLambertMaterial({map:t}); }
  return new T.Mesh(new T.SphereGeometry(r,24,16),V3.bb3BallMat); }
// The ball group's own position is the flat drawing's (view3d.js moves it); the ball inside it is moved
// from there into the player's hands. A ball rack is a frame with two shelves of balls.
SCENE3D.ball=o=>{ const T=V3.T, g=new T.Group();
  if(o&&o.type==='pucks'){ const c='#64748b'; for(const y of [1.2,2.7]) for(const z of [-.45,.45]) g.add(v3Rod([-2.6*FT,y*FT,z*FT],[2.6*FT,y*FT,z*FT],.06*FT,c));
    for(const x of [-2.6,2.6]) for(const z of [-.6,.6]) g.add(v3Rod([x*FT,0,z*FT],[x*FT,3.3*FT,z*FT],.08*FT,c));
    for(const y of [1.2,2.7]) for(let i=0;i<5;i++){ const m=bb3BallMesh(.42*FT); m.position.set((i-2)*FT,(y+.38)*FT,0); m.rotation.set(i,i*2,0); g.add(m); } return g; }
  const m=bb3BallMesh(BB3_R); m.rotation.set(.5,.3,.2); g.add(m); g.userData.ball=m; return g; };
SCENE3D.thing=o=>{ if(!['net','chair','rebounder','pad','ladder','hurdle','disc','pole'].includes(o.type)) return undefined;
  const T=V3.T, c=o.color, g=o.type==='net'?bb3Hoop(true):new T.Group(), F=FT, box=(w,h,d,col,x,y,z)=>g.add(v3Box(w*F,h*F,d*F,col,x*F,y*F,z*F)), rod=(a,b,r,col)=>g.add(v3Rod(a.map(v=>v*F),b.map(v=>v*F),r*F,col));
  if(o.type==='chair'){ const k=c||'#475569'; box(1.5,.15,1.4,k,0,1.5,0); box(1.5,1.3,.15,k,0,2.4,-.65); for(const x of [-.65,.65]){ rod([x,0,.7],[x,3,-.65],.06,'#94a3b8'); rod([x,0,-.7],[x,1.5,.6],.06,'#94a3b8'); } }
  else if(o.type==='rebounder'){ const k=c||'#334155'; for(const x of [-1.6,1.6]){ rod([x,.3,.6],[x,4.2,-.6],.09,k); rod([x,.1,-1.2],[x,4.2,-.6],.07,k); } rod([-1.6,.3,.6],[1.6,.3,.6],.09,k); rod([-1.6,4.2,-.6],[1.6,4.2,-.6],.09,k); for(let i=-3;i<=3;i++) rod([i*.45,.3,.6],[i*.45,4.2,-.6],.025,'#e2e8f0'); for(let i=1;i<8;i++) rod([-1.6,.3+i*.49,.6-i*.15],[1.6,.3+i*.49,.6-i*.15],.025,'#e2e8f0'); }
  else if(o.type==='pad') box(1.9,3,.7,c||'#dc2626',0,3,0);
  else if(o.type==='ladder'){ for(const z of [-.65,.65]) box(5.7,.05,.1,'#334155',0,.04,z); for(let i=-2;i<=3;i++) box(.12,.06,1.3,c||'#facc15',(i*2.4-1.2)/2.128,.05,0); }
  else if(o.type==='hurdle'){ box(2.7,.14,.14,c||'#f97316',0,1,0); for(const x of [-1.3,1.3]){ rod([x,0,0],[x,1,0],.07,'#334155'); rod([x,.06,-.5],[x,.06,.5],.07,'#334155'); } }
  else if(o.type==='disc'){ const m=v3Cyl(.65*F,.65*F,.08*F,c||'#facc15',24); m.position.y=.05*F; g.add(m); }
  else if(o.type==='pole'){ rod([0,0,0],[0,5.5,0],.08,c||'#ef4444'); const m=v3Cyl(.55*F,.6*F,.15*F,'#334155',20); m.position.y=.08*F; g.add(m); }
  g.position.set(v3X(o.x),0,v3Z(o.y)); g.rotation.y=-(o.rot||0)*Math.PI/180; if(o.type!=='net') g.scale.setScalar(o.scale||1); return {g}; };

/* ---- who is doing what, once per frame ---- */
// act: player id → {k:'shoot'|'pass'|'catch'|'drib'|'slide'|'screen'|'contest', …}; holds: ball → player id;
// has: player id → ball; balls: where each ball is. A ball's key is its object id, or g0, g1… for one the
// drill never placed (view3d.js draws those as ghosts).
let bb3S=null; const bb3Drops=new Map();
function bb3Scan(){ const F=G.A?G.frame:null; if(bb3S&&bb3S.F===F&&bb3S.d===G.drill&&F) return bb3S;
  const S=bb3S={F,d:G.drill,act:new Map(),holds:new Map(),has:new Map(),balls:[]}, ppl=G.drill.objects.filter(o=>o.type==='player'||o.type==='coach'), P=o=>(F&&F.pos[o.id])||o;
  const near=(p,R,pos=P,not)=>{ let b=null, bd=R; for(const o of ppl){ if(not&&not(o)) continue; const q=pos(o), d=Math.hypot(q.x-p.x,q.y-p.y); if(d<=bd){ bd=d; b=o; } } return b; };
  const st=F&&G.A.steps[G.A.si], R=BB3_REACH*Math.max(1,G.settings.size), busy=new Set();
  if(!F) bb3Drops.clear();
  if(st){ const ends={...st.startPos}; for(const t of st.tracks) if(t.actor) ends[t.actor]=t.S.pts[t.S.pts.length-1];
    for(const tr of st.tracks){ const k=tr.l.kind, mv=tr.move||tr.dur, t=G.A.t-(tr.delay||0), f=v3Clamp(t/mv,0,1), p0=tr.l.points[0], end=tr.S.pts[tr.S.pts.length-1];
      if(k==='carry'){ if(f>0&&f<1){ if(tr.side===undefined) tr.side=bb3Side(tr,ppl,st); S.act.set(tr.actor,{k:'drib',t,mv,side:tr.side,puck:tr.puck}); } }
      else if(k==='back'){ if(f>0&&f<1) S.act.set(tr.actor,{k:'slide'}); }
      else if(k==='screen'){ if(f>.75) S.act.set(tr.actor,{k:'screen'}); }
      else if(k==='shot'||k==='pass'||k==='handoff'){ const from=near(p0,6*Math.max(1,G.settings.size)); tr.from=from&&from.id; if(tr.actor&&f<1) busy.add(tr.actor);
        // The receiver is whoever ends this step at the line's end, even if they are still running there.
        const rec=k==='shot'?null:near(end,R,o=>ends[o.id]||o,o=>o===from); tr.rec=rec&&rec.id;
        if(k==='shot'){ const w=t-BB3_HOLD*mv; if(from&&t>-BB3_WINDUP&&w<.7){ const lay=tr.S.len<9*FT; S.act.set(from.id,{k:'shoot',q:v3Clamp((t+BB3_WINDUP)/(BB3_HOLD*mv+BB3_WINDUP),0,1),w,lay,to:end});
            // The closest defender within 8 feet puts a hand up.
            const c=near(p0,8*FT,P,o=>o.type==='coach'||o.team===from.team); if(c&&!S.act.has(c.id)&&w<.45) S.act.set(c.id,{k:'contest',w,to:p0}); } }
        else { if(from&&t>-.15&&t<.4) S.act.set(from.id,{k:k==='pass'?'pass':'give',w:t,to:end}); if(rec&&f>.1&&f<1) S.act.set(rec.id,{k:'catch',to:p0}); } } } }
  // Balls and who holds them (one each; any others near the same player wait on the floor).
  const list=G.drill.objects.filter(o=>o.type==='puck').map(o=>[o.id,P(o)]); if(F) F.ghosts.forEach((g,i)=>{ if(g.puck) list.push(['g'+i,g]); if(g.inAir) busy.add('g'+i); });
  for(const [key,p] of list){ S.balls.push({key,x:p.x,y:p.y}); if(busy.has(key)&&!(st&&st.tracks.some(t=>t.actor===key&&G.A.t<=(t.delay||0)))) continue;
    // A shot's step can end a frame before the ball reaches the rim: let it drop from there.
    const l=bb3Seen.get(key); if(F&&l&&!l.held&&l.h>8*FT&&bb3Now()-l.at<.2&&!bb3Drops.has(key)){ const r=bb3Rims().find(r=>Math.hypot(r.x-l.x,r.y-l.y)<4*FT)||l; bb3Drops.set(key,{t0:bb3Now(),x:r.x,y:r.y,h:l.h}); }
    const dr=bb3Drops.get(key); if(dr&&bb3Now()-dr.t0<.9/(G.speedMul||1)) continue;
    let who=null; for(const [id,a] of S.act) if(a.k==='drib'&&a.puck===key) who=id;
    if(!who){ const o=near(p,R,P,o=>S.has.has(o.id)); who=o&&o.id; }
    if(who){ S.holds.set(key,who); S.has.set(who,key); } }
  return S; }
// Dribble with the hand away from the closest defender (right when nobody is near).
function bb3Side(tr,ppl,st){ const me=ppl.find(o=>o.id===tr.actor), a=tr.S.pts[0], b=tr.S.pts[tr.S.pts.length-1], m={x:(a.x+b.x)/2,y:(a.y+b.y)/2}; let best=null, bd=14*FT;
  for(const o of ppl) if(me&&o.type==='player'&&o.team!==me.team){ const q=st.startPos[o.id]||o, d=Math.hypot(q.x-m.x,q.y-m.y); if(d<bd){ bd=d; best=q; } }
  return best&&(b.x-a.x)*(best.y-a.y)-(b.y-a.y)*(best.x-a.x)>0?-1:1; }

/* ---- the players ---- */
// court3d.js's figure in a sleeveless jersey and long shorts, posed by bb3Pose.
SCENE3D.looks=['lifelike','simple']; SCENE3D.load=()=>v3AthLoad('basketball');
SCENE3D.figure=o=>v3Look()==='lifelike'&&V3.ath?bb3Lifelike(o):bb3Simple(o);
function bb3Simple(o){ const e=v3FigureCourt(o); e.o=o; e.pose=bb3Pose; e.P={};
  if(!e.coach){ const skin=e.arms[0].userData.el.children[0].material, jer=v3Mat(o.color||teamColor(o.team));
    for(const a of e.arms) a.userData.sw.children[0].material=skin;
    for(const L of e.legs){ const s=v3Box(.68,1.15,.64,'#fff',0,-.5,0); s.material=jer; L.add(s); const tr=v3Box(.7,.12,.66,'#f8fafc',0,-1.04,0); L.add(tr); } }
  bb3Pose(e,{}); return e; }
// Arm angles, left arm then right: [swing forward, lean out (−in +out for the left… mirrored), elbow bend, turn in].
const BB3_ARMS={ready:[[.35,.1,.8,0],[.35,.1,.8,0]], run:[[.1,.06,1.35,0],[.1,.06,1.35,0]], hold:[[.72,-.2,1.12,.42],[.72,-.2,1.12,.42]],
  dip:[[.45,-.15,1.05,.42],[.45,-.15,1.05,.42]], set:[[2.0,-.1,1.45,.3],[2.0,-.1,1.5,.3]], follow:[[2.45,-.05,.5,.15],[2.72,-.05,.12,.12]],
  layup:[[1.3,.15,.9,0],[2.85,-.05,.1,.05]], push:[[1.5,-.1,.12,.34],[1.5,-.1,.12,.34]], give:[[1.0,-.1,.4,.38],[1.0,-.1,.4,.38]], reach:[[1.25,-.1,.35,.3],[1.25,-.1,.35,.3]],
  guard:[[.75,.75,.55,0],[.75,.75,.55,0]], screen:[[.75,-.25,1.9,1.0],[.6,-.25,1.9,1.0]], contest:[[1.0,.5,.4,0],[2.95,.05,.08,0]]};
const bb3Arms=(a,b,k)=>a.map((r,i)=>r.map((v,j)=>bb3Mix(v,b[i][j],v3Clamp(k,0,1))));
// Ball height through one dribble (0..1, from the hand down to the floor and back): it speeds up as it
// falls and slows as it rises, like a real bounce.
const BB3_DPS=2.1, bb3Bounce=u=>{ const d=1-Math.abs(2*(u%1)-1); return 1-d*d; };
function bb3Pose(e,s){ const {mv=0,ph=0}=s, S=bb3Scan(), P=e.P, o=e.o, id=o.id, F=S.F, a=S.act.get(id)||{}, now=bb3Now(), k=ph*1.5;
  const dt=P.at===undefined||!F?9:v3Clamp(now-P.at,.004,.1); P.at=now; // seconds since this player was last posed; 9: go straight to the pose
  const ease=(key,v,rate=14)=>P[key]=P[key]===undefined?v:P[key]+(v-P[key])*(1-Math.exp(-dt*rate));
  const p=(F&&F.pos[id])||o, has=S.has.has(id), def=o.type==='player'&&o.team==='B', slide=a.k==='slide', busy=mv>.3&&!slide;
  let moving=[...bb3Drops.values()].some(d=>now-d.t0<3);
  // Which way to look: a shooter at the rim, a passer at the receiver, a holder at the basket, everyone else at the ball.
  let to=a.to; if(!to&&has&&a.k!=='drib') to=bb3Attack()>0?{x:FL-BX,y:CY}:{x:BX,y:CY};
  if(!to&&!has){ let bd=1e9; for(const b of S.balls){ const d=Math.hypot(b.x-p.x,b.y-p.y); if(d>3&&d<bd){ bd=d; to=b; } } }
  const h=V3.head.get(id)||0, want=to?Math.atan2(to.y-p.y,to.x-p.x):h; let twist=0, yaw=0;
  if(slide) yaw=bb3Turn(h,want);                                     // slide sideways, chest to the ball
  else if(busy){ if(a.to) twist=v3Clamp(bb3Turn(h,want),-1.1,1.1); } // on the run: turn the shoulders to catch or pass
  else if(o&&to&&V3.objs.get(id)===e){ const n=h+bb3Turn(h,want)*(1-Math.exp(-dt*11)); V3.head.set(id,n); e.g.rotation.y=-n; if(Math.abs(bb3Turn(n,want))>.01) moving=true; }
  P.yaw=(P.yaw||0)+bb3Turn(P.yaw||0,yaw)*(1-Math.exp(-dt*12)); e.body.rotation.y=-P.yaw; const tw=ease('tw',twist);
  // The arms, the jump (feet), the crouch and how wide the feet are.
  let arms=busy?BB3_ARMS.run:BB3_ARMS.ready, jump=0, crouch=busy?.1:.35, wide=0, knee=0, rate=14;
  if(def&&!busy){ arms=BB3_ARMS.guard; crouch=.9; wide=.26; }
  if(has){ arms=BB3_ARMS.hold; crouch=Math.max(crouch,.45); }
  if(slide){ arms=BB3_ARMS.guard; crouch=1; wide=.3+.15*Math.sin(k*1.6); }
  if(a.k==='screen'){ arms=BB3_ARMS.screen; crouch=.5; wide=.3; }
  if(a.k==='catch') arms=BB3_ARMS.reach;
  if(a.k==='pass'||a.k==='give'){ const A=BB3_ARMS[a.k==='pass'?'push':'give']; arms=a.w<.18?A:bb3Arms(A,BB3_ARMS.ready,(a.w-.18)/.2); rate=30; }
  if(a.k==='shoot'){ rate=24; const {q,w,lay}=a, set=lay?BB3_ARMS.layup:BB3_ARMS.set, out=lay?BB3_ARMS.layup:BB3_ARMS.follow;
    arms=q<.4?BB3_ARMS.dip:q<.85?bb3Arms(BB3_ARMS.dip,set,(q-.4)/.3):w<.4?out:bb3Arms(out,BB3_ARMS.ready,(w-.4)/.25);
    crouch=q<.5?1:0; const u=w<0?v3Clamp((q-.55)/.45,0,1)*.5:.5+w/.68; jump=u<1?Math.sin(Math.PI*u)*(lay?1.9:1.4):0; if(lay&&u<1) knee=Math.sin(Math.PI*u); if(u>=1) crouch=.6; }
  if(a.k==='contest'){ arms=BB3_ARMS.contest; crouch=.2; const u=(a.w+.1)/.55; if(u>0&&u<1) jump=Math.sin(Math.PI*u)*1.1; rate=20; }
  // Dribbling: the hand rides the top of the bounce and pushes the ball down; the other arm guards.
  const db=ease('db',a.k==='drib'?1:0,16); if(a.k==='drib'){ const b=bb3Bounce(a.t*BB3_DPS), hand=[.2+.1*b,.12,.62+.7*b,0], off=[.7,.3,1.1,0]; arms=a.side>0?[off,hand]:[hand,off]; crouch=Math.max(crouch,.3); rate=30; P.side=a.side; moving=true; }
  const swing=a.k||has?0:mv*.75;
  e.arms.forEach((A,i)=>{ const u=A.userData, sg=i?1:-1, t=arms[i], sw=t[0]+swing*Math.sin(k+(i?0:Math.PI)), v=[ease('s'+i,sw,rate),ease('l'+i,t[1],rate),ease('e'+i,t[2],rate),ease('t'+i,t[3],rate)];
    if(Math.abs(v[0]-sw)+Math.abs(v[2]-t[2])>.02) moving=true;
    u.sw.rotation.z=v[0]; A.rotation.x=-sg*v[1]; A.rotation.y=sg*v[3]; u.el.rotation.z=v[2]; });
  // Legs: strides on the run, a shuffle on a slide, wide and bent in a stance, tucked in the air.
  const air=Math.min(1,jump), cr=ease('c',crouch,12), wd=ease('w',wide,12), run=slide?mv*.15:mv; let low=0;
  e.legs.forEach((L,i)=>{ const u=L.userData, sg=Math.sin(k+(i?Math.PI:0)); const fwd=Math.max(0,Math.cos(k+(i?Math.PI:0))); let th=run*.68*sg+cr*.62+air*.12, kn=-(run*(.15+1.25*fwd)+cr*1.15+air*.35);
    if(knee&&i===0){ th=bb3Mix(th,1.25,knee); kn=bb3Mix(kn,-1.5,knee); } // a layup drives one knee up
    L.rotation.x=(i?-1:1)*wd; L.rotation.z=th; u.knee.rotation.z=kn; u.ank.rotation.z=-(th+kn)*.85; if(!(knee&&i===0)) low=Math.max(low,(1.45*Math.cos(th)+1.45*Math.cos(th+kn))*Math.cos(wd)+.22); });
  for(const L of e.legs) L.position.y=low; e.up.position.y=low; e.up.rotation.z=-(.05+cr*.3+run*.12)*(1-air*.8); e.up.rotation.y=-tw; e.body.position.y=jump; if(e.labY===undefined) e.labY=e.lab.position.y; e.lab.position.y=e.labY+jump;
  if(e.tail) e.tail.rotation.z=-.18-mv*.25*Math.abs(Math.sin(k))-air*.3;
  if(Math.abs(cr-crouch)+Math.abs(wd-wide)+Math.abs(db-(a.k==='drib'?1:0))>.02||jump||a.k==='shoot') moving=true;
  return !!F&&moving; }

/* ---- the ball in a player's hands, on the bounce and in the air ---- */
const bb3Group=key=>{ const e=V3.objs.get(key); if(e) return e.g; const g=/^g\d+$/.test(key||'')&&V3.ghosts[+key.slice(1)]; return g?g.g:null; };
// Between the hands of player id, in drill units: {x, y, h}. Read from the figure's own arms, so the ball
// goes wherever the pose takes them.
function bb3Hands(id,F){ const e=V3.objs.get(id); if(!e||!e.arms) return null; const T=V3.T, p=(F&&F.pos[id])||e.o; e.g.updateWorldMatrix(true,true);
  // Lifelike: where the palms meet (e.grip), or out in front of the chest for a ball on its way in.
  const h0=V3.head.get(id)||0, m0=e.ath&&(e.grip?e.grip.clone():new T.Vector3(e.g.position.x+Math.cos(h0)*1.3*e.g.scale.x,4.35*e.g.scale.x,e.g.position.z+Math.sin(h0)*1.3*e.g.scale.x)), [l,r]=e.ath?[m0,m0]:e.arms.map(a=>a.userData.el.localToWorld(new T.Vector3(.1,-1.3,0))), a=bb3Scan().act.get(id), one=!e.ath&&a&&a.k==='shoot'&&a.lay?v3Clamp((a.q-.4)/.3,0,1)*.5:0, m=l.lerp(r,.5+one), g=e.g.position;
  let x=p.x+m.x-g.x, y=p.y+m.z-g.z, h=m.y; if(one) h+=BB3_R*2*one;
  // On the dribble: beside the dribble hand and a step ahead, down to the floor and back up.
  const db=e.P.db||0; if(db>.01){ const u=a&&a.k==='drib'?e.P.dt=a.t*BB3_DPS:e.P.dt||0, dir=V3.head.get(id)||0, s=v3Size(), fw=1.35*s, sd=(e.P.side||1)*1.0*s, top=2.95*s;
    x=bb3Mix(x,p.x+fw*Math.cos(dir)-sd*Math.sin(dir),db); y=bb3Mix(y,p.y+fw*Math.sin(dir)+sd*Math.cos(dir),db); h=bb3Mix(h,BB3_R+(top-BB3_R)*bb3Bounce(u),db); }
  return {x,y,h}; }
// Put the ball with this key at drill point (x,y): its group is at the flat position p, so move the ball inside
// it. held: a player just picked it up (a rebound, say), so a ball more than 2 ft away glides to the hands in ¼ s.
const bb3Seen=new Map();
function bb3Put(key,p,q,held){ const g=bb3Group(key), m=g&&g.userData.ball; if(!m) return q.h; const now=bb3Now(); let l=bb3Seen.get(key);
  if(!l||!G.A||now-l.at>.3) l=null; else if(held&&!l.g&&Math.hypot(q.x-l.x,q.y-l.y,q.h-l.h)>2*FT) l.g={x:l.x,y:l.y,h:l.h,t0:now};
  let gl=held&&l&&l.g; if(gl){ const k=(now-gl.t0)/.25; if(k>=1) gl=null; else q={x:bb3Mix(gl.x,q.x,k),y:bb3Mix(gl.y,q.y,k),h:bb3Mix(gl.h,q.h,k)}; }
  bb3Seen.set(key,{x:q.x,y:q.y,h:q.h,at:now,g:gl,held:!!held}); m.position.set(q.x-p.x,0,q.y-p.y); return q.h; }
// A ball nobody has: down through the net (or from where it was let go), a few smaller bounces, then still.
function bb3Fall(key,q){ let d=bb3Drops.get(key); if(!d) bb3Drops.set(key,d={t0:bb3Now(),...q}); const g=32.2*FT; let t=(bb3Now()-d.t0)*(G.speedMul||1), H=Math.max(0,d.h-BB3_R), T=Math.sqrt(2*H/g);
  if(t<T) return {x:d.x,y:d.y,h:d.h-g*t*t/2}; t-=T; let v=g*T*.62; for(let i=0;i<5&&v>4;i++){ const T2=2*v/g; if(t<T2) return {x:d.x,y:d.y,h:BB3_R+v*t-g*t*t/2}; t-=T2; v*=.62; } return {x:d.x,y:d.y,h:BB3_R}; }
// The net snaps up as a made shot goes through.
function bb3Swish(q){ for(const n of V3.bb3Nets||[]) if(Math.hypot(n.x-q.x,n.y-q.y)<1){ const t=bb3Now()-q.t0, s=t<.7?Math.sin(t*16)*Math.exp(-t*5):0; n.m.scale.set(1+.12*s,1+.3*s,1+.12*s); } }

// A ball on its line (view3d.js SCENE3D.lift): in the hands until it leaves, then an arc. f = 0..1 along the
// line, raw = 0..1 of its time (a shot waits in the shooter's hands for the first part).
SCENE3D.lift=(k,f,tr,raw)=>{ const S=bb3Scan(), F=S.F, key=tr.actor, p0=tr.S.pts[0], end=tr.S.pts[tr.S.pts.length-1], fig=v3Size();
  if(!key) return BB3_R+3.5*FT*(f<1?1:0)+4*(k==='shot'?tr.S.len*.25:.3*FT)*f*(1-f); // a ball the drill never placed
  if(f<=0){ bb3Drops.delete(key); const q=tr.from&&bb3Hands(tr.from,F); tr.b3=q||{x:p0.x,y:p0.y,h:BB3_R}; return bb3Put(key,p0,tr.b3,!!q); }
  // Where it left from, or a good guess when the coach jumps into the middle of the line.
  const s=tr.b3||(tr.b3={x:p0.x,y:p0.y,h:tr.from?(k==='shot'?8:4.4)*fig:BB3_R});
  const rim=k==='shot'&&bb3Rims().find(r=>Math.hypot(r.x-end.x,r.y-end.y)<3*FT), c=!rim&&tr.rec&&bb3Hands(tr.rec,F), e=rim?{x:rim.x,y:rim.y,h:BB3_RIM+.1*FT}:c||{x:end.x,y:end.y,h:BB3_R};
  const on=at(tr.S,f*tr.S.len);
  if(f>=1){ if(rim){ const q=bb3Fall(key,e); bb3Swish(bb3Drops.get(key)); return bb3Put(key,end,q); } return bb3Put(key,end,e); }
  bb3Drops.delete(key);
  // A shot peaks high enough to drop into the rim at about 45°; a layup just clears it. A chest pass is
  // nearly flat, and a long pass gets more air. A handoff goes hand to hand.
  const D=Math.hypot(e.x-s.x,e.y-s.y), up=rim?Math.max(.8*FT,(D+e.h-s.h)/4):k==='shot'?D*.2:k==='pass'?D*(D>30*FT?.09:.035):0;
  const q={x:on.x+(s.x-p0.x)*(1-f)+(e.x-end.x)*f,y:on.y+(s.y-p0.y)*(1-f)+(e.y-end.y)*f,h:bb3Mix(s.h,e.h,f)+4*up*f*(1-f)};
  const g=bb3Group(key), m=g&&g.userData.ball; if(m){ const dir=Math.atan2(end.y-p0.y,end.x-p0.x); m.rotation.set(0,-dir,f*D/FT*.45,'YXZ'); } // backspin
  return bb3Put(key,on,q); };
// A ball not on a line: in a player's hands (or being dribbled), still dropping from the rim, or on the floor.
SCENE3D.rest=(o,p,F,key)=>{ const S=bb3Scan(), id=S.holds.get(key), q=id&&bb3Hands(id,F); if(q){ bb3Drops.delete(key); return bb3Put(key,p,q,true); }
  const d=bb3Drops.get(key); if(F&&d&&Math.hypot(d.x-p.x,d.y-p.y)<4*FT){ const w=bb3Fall(key); bb3Swish(d); return bb3Put(key,p,w); }
  return bb3Put(key,p,{x:p.x,y:p.y,h:BB3_R}); };


/* ---- 🧍 Lifelike players (shared/planner/athlete3d.js, shared/vendor/models/athlete-basketball.glb) ---- */
const bb3Sm=(a,b,v)=>{ const t=v3Clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); }, bb3Bell=(v,m,s)=>Math.exp(-((v-m)*(v-m))/(2*s*s));
// Women: the same body with narrower shoulders and waist, wider hips, slimmer limbs and neck, shorter shorts, and
// a smaller face: narrower jaw and chin, a finer nose and a softer brow (part numbers: athlete3d.js APART).
const BB3_SHAPES={
  w:(x,y,z,p)=>{ const s=Math.sign(z), to=(cx,cz,k)=>[cx+(x-cx)*k,y,cz+(z-cz)*k]; if(p===0&&y>3.1){ const w=bb3Sm(3.05,3.4,y), k=1-w*(.1+.1*bb3Bell(y,3.66,.3)+.05*bb3Sm(4.3,4.8,y)); return [x*(1-.08*w)+(x>0?.075*bb3Bell(y,4.47,.13)*bb3Bell(Math.abs(z),.23,.11):0),y,z*k]; } if(p===0){ const q=1+.045*bb3Bell(y,2.8,.25); return [x*q,y<2.75?2.75-(2.75-y)*.8:y,z*q]; } if(p===19||p===7||p===17||(p===1&&y<3.4)) return to(0,s*.61,p===17?.82:.79); if(p===1&&y>4.7&&Math.abs(z)<.25&&y<5.6&&Math.abs(x)<.32) return to(-.02,0,.8); if(p===18||p===6) return to(-.02,s*.3,.9);
    if(p===2||p===1||p===16||(p>=13&&p<=15)||p>=23){ const h=y-5.35, j=p===2?bb3Sm(.34,-.02,h):0, up=p===13?1.05:1; let X=x; if(p===2&&x>.3) X=.3+(x-.3)*.62; return [-.03+(X+.03)*(.95-.07*j)*up,5.35+h*.96+.02*j,z*(.93-.2*j)*up]; } return [x,y,z]; },
  coach:(x,y,z,p)=>{ const s=Math.sign(z); if(p===19) return [x*1.14,y,s*.61+(z-s*.61)*1.14]; if(p===18) return [x*1.18,y,s*.3+(z-s*.3)*1.18]; if(p===0&&y>3.1) return [x*1.05,y,z*1.04]; if(p===0&&y<2.8) { const k=1-.2*bb3Sm(2.7,2.1,y); return [x*k,y,s*.3+(z-s*.3)*k]; } return [x,y,z]; }};
BB3_SHAPES.wcoach=(x,y,z,p)=>p===0&&y<3.1?BB3_SHAPES.coach(x,y,z,p):BB3_SHAPES.w(...(p===18||p===19?BB3_SHAPES.coach(x,y,z,p):[x,y,z]),p);
// By place in the team, so teammates differ: a ponytail, a bun, a long braid, or a natural puff with dark hair.
const bb3WomenHair=k=>{ const t=['hairTail','hairPuff','hairBraid','hairBun','hairTail'][k.i%5]; return t==='hairPuff'&&!/^#[12]/.test(k.hair)?'hairTail':t; };
// Texture layout: see make-athlete-basketball.mjs. 768 px is once around the body, about 220 px a foot.
function bb3Paint(x,k,C){ const W=768, women=k.w, band=(y0,y1,c,x0=0,x1=W)=>{ x.fillStyle=c; x.fillRect(x0,y0,x1-x0,y1-y0); }, seam=f=>{ f(0); f(W); };
  v3PaintFace(x,k,{beard:women?0:[0,0,.3,.55,.85][k.h%5],women});
  x.save(); x.beginPath(); x.rect(0,0,W,512); x.clip();
  if(k.coach){ band(0,512,C.main); band(0,16,C.third); seam(c=>band(0,150,C.second,c-3,c+3)); for(const c of [192,576]) band(30,512,C.third,c-30,c+30); if(C.word) v3Twill(x,C.word,W-74,120,{size:28,fill:C.second,max:110}); }
  else { band(0,512,C.main);
    for(const c of [192,576]){ band(150,512,C.second,c-26,c+26); band(150,512,C.third,c-15,c+15); } // side panels
    seam(c=>{ if(C.word) v3Arch(x,C.word,c,150,{size:C.word.length>8?40:C.word.length>5?50:60,fill:C.second,edge:C.third,w:9,max:300,R:700}); v3Twill(x,k.num,c,C.word?262:235,{size:C.word?118:150,fill:C.second,edge:C.third,w:13}); });
    if(k.last) v3Twill(x,k.last,384,88,{size:40,fill:C.second,max:250,font:'"Arial Narrow","Helvetica Neue",Helvetica,Arial,sans-serif',weight:800}); v3Twill(x,k.num,384,205,{size:165,fill:C.second,edge:C.third,w:16});
    // The tank top's cut: armholes, a scoop in front, a shallow back; skin inside, trimmed in the second color.
    const cut=(cx,cy,rx,ry)=>{ x.beginPath(); x.ellipse(cx,cy,rx,ry,0,0,7); x.lineWidth=13; x.strokeStyle=C.second; x.stroke(); x.fillStyle=k.skin; x.fill(); };
    for(const c of [192,576]) cut(c,60,66,102); seam(c=>cut(c,0,92,62)); cut(384,0,92,24); band(0,8,k.skin); }
  x.restore();
  // Shorts: waistband, side panels (left leg's outside at 96, right leg's at 672) and a hem stripe.
  const sh=k.coach?'#1b2130':C.main; band(532,820,sh); if(!k.coach){ band(532,539,C.second); band(539,542,C.third); for(const c of [192,576]) band(549,594,C.second,c-26,c+26); for(const c of [96,672]){ band(594,820,C.second,c-27,c+27); band(594,820,C.third,c-15,c+15); } band(797,803,C.third); band(803,812,C.second); }
  band(838,924,'#f8fafc'); band(849,856,C.main); band(860,863,C.main);
  // Cloth: folds down the sides and shorts, a fine mesh.
  x.save(); for(const [c,w,a,y0,y1] of [[192,70,.14,170,512],[576,70,.14,170,512],[0,60,.1,594,820],[384,60,.1,594,820],[768,60,.1,594,820],[250,40,.08,594,820],[520,40,.08,594,820]]){ const g=x.createLinearGradient(c-w,0,c+w,0); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(.5,`rgba(0,0,0,${a})`); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(c-w,y0,w*2,y1-y0); }
  x.globalAlpha=.05; x.fillStyle='#000'; for(let y=170;y<820;y+=6) for(let i=(y/6%2)*3;i<W;i+=6) x.fillRect(i,y,2,2); x.restore(); }
const BB3_LIFE={name:'basketball',top:7.15,pose:bb3Pose,life:bb3Life,paint:bb3Paint,key:k=>'bb'+k.w,rough:[.58,[[0,0,.75,1,.86]]],scale:k=>k.w?.95:k.coach?.97:1.02,
  kit:o=>{ const same=G.drill.objects.filter(p=>p.type==='player'&&p.team===o.team), i=Math.max(0,same.findIndex(p=>p.id===o.id)), k=v3AthKit(o,[3,11,24,32,5,14,21,0,42,33,10,23,1,44,15][(i*2+(o.team==='B'?1:0))%15]); k.w=SCENE3D.gender(o)==='w'; k.i=i; return k; },
  parts:(k,C)=>{ const h=k.h, team=C.main, shoe=['#f8fafc','#f8fafc',team,'#14181f'][(h>>>2)%4], fold=['shell','mask','visor','dark'], hair=k.w?bb3WomenHair(k):k.coach?'hairShort':['hairShort','hairShort','hairBig','hairShort','bald','hairBig'][(h>>>4)%6];
    for(const n of ['hairShort','hairBig','hairTail','hairBun','hairBraid','hairPuff']) if(n!==hair&&!(k.w&&n==='hairShort')) fold.push(n); if(!k.w||hair==='hairBun') fold.push('tie'); if(k.coach||(h>>>3)%5) fold.push('band'); if(k.coach||(h>>>1)%4) fold.push('sleeve'); if(k.coach||(h>>>6)%2) fold.push('glove');
    const tights=!k.coach&&(h>>>7)%5===0; return {pal:{skin:k.skin,arm:k.coach?C.main:k.skin,leg:k.coach?'#1b2130':tights?'#14181f':k.skin,shoe,sole:'#e8ecf1',accent:shoe===team?'#f8fafc':team,white:'#f8fafc',hairShort:k.hair,hairBig:k.hair,hairTail:k.hair,hairBun:k.hair,hairBraid:k.hair,hairPuff:k.hair,tie:C.second,band:C.second,sleeve:C.dark?C.second:'#14181f',glove:C.second},fold,shape:k.coach?(k.w?BB3_SHAPES.wcoach:BB3_SHAPES.coach):k.w?BB3_SHAPES.w:undefined,shapeKey:(k.coach?'coach':'')+(k.w?'w':''),shZ:k.w?.54:.61}; }};
function bb3Lifelike(o){ const e=v3AthFigure(o,BB3_LIFE); return e; }
// Hands on the ball. Where the pose's palms meet is where the ball goes (e.grip, read by bb3Hands); then each
// palm is put on its side of it: the shooting hand behind and under, the guide hand on the side.
function bb3Life(e){ const T=V3.T, S=bb3Scan(), id=e.o.id, a=S.act.get(id)||{}, P=e.P, s=e.g.scale.x, R=BB3_R*.96, now=bb3Now(), has=S.has.has(id)||(a.k==='shoot'&&a.w<0)||((a.k==='pass'||a.k==='give')&&a.w<.05), db=P.db||0; let moving=false;
  const h=-e.g.rotation.y-e.body.rotation.y-e.chest.rotation.y-e.up.rotation.y, fx=Math.cos(h), fz=Math.sin(h), at=(c,f,u,r)=>({x:c.x+(fx*f-fz*r)*R,y:c.y+u*R,z:c.z+(fz*f+fx*r)*R});
  e.up.rotation.z-=.1*(e.mv||0); e.grip=null;
  if(has){ const l=v3AthPalm(e,0), r=v3AthPalm(e,1), c=l.lerp(r,a.lay?v3Clamp(.5+(a.q-.4)*1.6,.5,1):.5); if(a.lay&&a.q>.5) c.y+=R*bb3Sm(.5,.8,a.q); c.x+=fx*R*.25; c.z+=fz*R*.25; e.grip=c; const k=1-db;
    if(a.k==='shoot'&&!a.lay){ const u=bb3Sm(.3,.7,a.q); v3AthReach(e,1,at(c,-.45*u,-.75*u-.1,.95-.55*u),k,[.5,-.8,.25]); v3AthReach(e,0,at(c,0,0,-1),k*(1-.0*u),[.2,-.8,.5]); }
    else if(a.lay&&a.q>.4){ v3AthReach(e,1,at(c,0,-1,.1),k); } else { v3AthReach(e,1,at(c,-.25,-.1,.97),k,[-.35,-.8,.7]); v3AthReach(e,0,at(c,-.25,-.1,-.97),k,[-.35,-.8,.7]); } }
  // The dribble hand meets the ball at the top of the bounce and rides it down.
  if(db>.3){ const key=S.has.get(id), g=key&&bb3Group(key), m=g&&g.userData.ball; if(m){ const b={x:g.position.x+m.position.x,y:g.position.y,z:g.position.z+m.position.z}, i=(P.side||1)>0?1:0, hi=bb3Sm(1.35,2.3,b.y/s); v3AthReach(e,i,{x:b.x-fx*.1*R,y:Math.max(b.y+R,2.15*s),z:b.z-fz*.1*R},db*(.45+.55*hi),[-.6,-.5,.6]); e.hands[i].rotation.z=.75*db*(1-.5*hi); } }
  // A catch: both hands go out to meet the ball, one on each side.
  if(a.k==='catch'&&!has){ let b=null, bd=6*s; const see=g=>{ const m=g&&g.userData.ball; if(!m||!g.visible) return; const q={x:g.position.x+m.position.x,y:g.position.y,z:g.position.z+m.position.z}, d=Math.hypot(q.x-e.g.position.x,q.z-e.g.position.z); if(d<bd){ bd=d; b=q; } }; for(const q of V3.objs.values()) if(q.o.type==='puck') see(q.g); for(const q of V3.ghosts) if(q.puck) see(q.g);
    if(b){ const k=bb3Sm(6*s,2.4*s,bd); for(const i of [0,1]) v3AthReach(e,i,at(b,-.2,0,i?.95:-.95),k); moving=true; } }
  // Shooting wrist: cocked under the ball, then a full snap that holds on the follow-through.
  if(a.k==='shoot'){ const o=a.w<0?0:bb3Sm(0,.09,a.w), back=1-bb3Sm(.42,.62,a.w); if(!a.lay){ e.hands[1].rotation.z=a.w<0?.6*bb3Sm(.4,.8,a.q):(.6-1.75*o)*back; e.hands[0].rotation.x=0; } else e.hands[1].rotation.z=a.w<0?.5:-.4*o*back; moving=true; }
  else if(a.k==='pass'){ const o=bb3Sm(0,.12,a.w)*(1-bb3Sm(.25,.42,a.w)); for(const i of [0,1]) e.hands[i].rotation.x=(i?-1:1)*.7*o; moving=true; }
  else if(a.k==='contest') e.hands[1].rotation.z=.15;
  return moving; }
