// 🧍 Lifelike volleyball players in the 🧊 3D view (shared/planner/athlete3d.js, model
// shared/vendor/models/athlete-volleyball.glb), the look next to Simple (court3d.js) in the camera bar.
//
//   Plan     - vb3Plan() reads the drill's timeline once and lists every touch in order: who plays the ball,
//              when the hand meets it, and who plays it next. Poses run on that clock, so a hitter leaves the
//              floor about a third of a second BEFORE the set comes down, as in a real attack.
//   Ball     - flies from one contact point to the next on a real arc (vb3Ball), so it never waits in the air
//              between two steps. Contact points are measured from the player: a forearm platform, hands
//              over the forehead, a hitter's reach above the net.
//   Poses    - vb3Pose() sets the legs, back and swinging arms; vb3Hands() then puts palms on the ball
//              (v3AthReach). Setters near the net face the left front and set backward when the hitter is
//              behind them; blockers keep facing the net.
//
// Lengths in poses are figure units (feet); a player's group is scaled to drill units (1 m = M).
import { V3, v3Clamp, v3Size, v3X, v3Z } from '../../shared/planner/view3d.js';
import { v3FigureCourt } from '../../shared/planner/court3d.js';
import { v3AthFigure, v3AthKit, v3AthLoad, v3AthReach, v3PaintFace } from '../../shared/planner/athlete3d.js';
import { v3Look } from '../../shared/planner/rig3d.js';
import { v3Arch, v3Mix, v3Twill } from '../../shared/planner/uniform3d.js';
import { isSkate } from '../../shared/planner/constants.js';
import { at } from '../../shared/planner/geometry.js';
import { G } from '../../shared/planner/g.js';
import { teamColor } from '../../shared/planner/state.js';
import { textOn } from '../../shared/planner/util.js';
import { FL, M, SCENE3D } from './sport.js';
import { VB3_R, vb3Beach, vb3Net } from './scene3d.js';
import { vbLibero } from './markup.js';

const VB3_NETX=FL/2, VB3_GAP=.4, VB3_HOLD=.27, VB3_NEAR=1.3*M; // seconds between steps (anim.js), the share of a serve or attack line spent winding up (view3d.js), how close a player must be to play a ball
const vb3On=()=>v3Look()==='lifelike'&&!!V3.ath;
const vb3Sec=()=>V3.manual?V3.clock:performance.now()/1000;
const vb3Turn=(a,b)=>((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; // shortest turn from a to b
const vb3Sm=(a,b,v)=>{ const t=v3Clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); }, vb3Lerp=(a,b,k)=>a+(b-a)*k;
const vb3Person=o=>o.type==='player'||o.type==='coach', vb3NetDir=x=>x<VB3_NETX?0:Math.PI;
// Rows of [time, values]: the values at time u, eased from row to row.
const vb3Keys=(u,rows)=>{ if(u<=rows[0][0]) return rows[0][1]; for(let i=1;i<rows.length;i++) if(u<rows[i][0]){ const [t0,a]=rows[i-1], [t1,b]=rows[i], k=vb3Sm(t0,t1,u); return a.map((v,j)=>vb3Lerp(v,b[j],k)); } return rows[rows.length-1][1]; };

/* ---- the plan: every touch in the drill, on one clock ---- */
const VB3_PRE={shot:.8,serve:.8,pass:.55,set:.6,toss:.45,catch:.55,block:.7}, VB3_POST={shot:.75,serve:.8,pass:.45,set:.5,toss:.45,catch:1e9,block:.75};
const vb3Scale=o=>v3Size()*(o.type==='coach'?.99:SCENE3D.gender(o)==='w'?.96:1.04);
// Where the ball is met, for a player at p facing h: fwd and side in figure units, height in drill units.
function vb3Contact(o,p,h,k){ const s=vb3Scale(o), coach=o.type==='coach', [f,r,y]={pass:[2.2,0,3.7],set:[.42,0,6.85],shot:[.8,.42,0],serve:[.85,.42,0],toss:[1.5,0,4.1],catch:[1.3,0,4.35]}[k];
  const hgt=k==='shot'?Math.max(7.15*s,coach&&Math.abs(p.x-VB3_NETX)>4*M?0:(vb3Net()[1]+(SCENE3D.gender(o)==='w'?.48:.58))*M):k==='serve'?7.15*s+(coach?0:.24*M):y*s;
  return {x:p.x+(Math.cos(h)*f-Math.sin(h)*r)*s,y:p.y+(Math.sin(h)*f+Math.cos(h)*r)*s,h:hgt}; }
let vb3P=null;
function vb3Plan(){ const A=G.A; if(!A) return vb3P=null; if(vb3P&&vb3P.steps===A.steps&&vb3P.size===v3Size()&&vb3P.net===vb3Net()&&vb3P.who===G.settings.players3d) return vb3P;
  const P=vb3P={steps:A.steps,size:v3Size(),net:vb3Net(),who:G.settings.players3d,T0:[],balls:new Map(),touch:new Map(),moves:new Map(),all:[]}, ppl=G.drill.objects.filter(vb3Person);
  let T=0; for(const st of A.steps){ P.T0.push(T); T+=st.dur+VB3_GAP; }
  const posAt=(o,si,t)=>{ const st=A.steps[si], tr=st.tracks.find(x=>x.actor===o.id); return tr?at(tr.S,v3Clamp((t-(tr.delay||0))/tr.move,0,1)*tr.S.len):st.startPos[o.id]||o; };
  const near=(p,si,t,not)=>{ let b=null, bd=VB3_NEAR; for(const o of ppl){ if(o===not) continue; const q=posAt(o,si,t), d=Math.hypot(q.x-p.x,q.y-p.y); if(d<bd){ bd=d; b=o; } } return b; };
  const add=(m,k,v)=>{ if(!m.has(k)) m.set(k,[]); m.get(k).push(v); };
  A.steps.forEach((st,si)=>{ let gi=0; for(const tr of st.tracks){ const k=tr.l.kind, d=tr.delay||0, g=tr.actor?null:si+':g'+gi++;
    if(isSkate(k)){ if(tr.actor) add(P.moves,tr.actor,{k,S:tr.S,t0:P.T0[si]+d,t1:P.T0[si]+d+tr.move}); continue; }
    const hold=k==='shot'||k==='serve'?VB3_HOLD*tr.move:0, end=tr.S.pts[tr.S.pts.length-1], from=near(tr.l.points[0],si,d);
    const e={k,key:tr.actor||g,S:tr.S,si,p0:tr.S.pts[0],end,tc:P.T0[si]+d+hold,t1:P.T0[si]+d+tr.move,from,p:from&&posAt(from,si,d+hold)}; P.all.push(e); add(P.balls,e.key,e); } });
  P.all.sort((a,b)=>a.tc-b.tc);
  for(const L of P.balls.values()){ L.sort((a,b)=>a.tc-b.tc); L.forEach((e,i)=>{ const n=L[i+1], pr=L[i-1];
    e.prev=pr&&pr.next===e?pr:null; if(n&&n.from&&n.tc>e.tc&&Math.hypot(n.p0.x-e.end.x,n.p0.y-e.end.y)<VB3_NEAR) e.next=n;
    // A ball nobody has played yet starts in the hands: tossed up for a serve or a hit, else thrown underhand.
    e.play=e.prev||e.k==='serve'||e.k==='shot'?e.k:'toss'; e.own=!e.prev;
    if(e.from){ const to=Math.atan2(e.end.y-e.p.y,e.end.x-e.p.x), nd=vb3NetDir(e.p.x), over=(e.end.x-VB3_NETX)*(e.p.x-VB3_NETX)<0; let h=to;
      if(e.play==='shot'&&over) h=nd+v3Clamp(vb3Turn(nd,to),-.6,.6);
      else if(e.play==='set'&&Math.abs(e.p.x-VB3_NETX)<3.6*M&&e.from.type==='player'){ h=e.p.x<VB3_NETX?-Math.PI/2:Math.PI/2; h+=vb3Turn(h,nd)*.12; if(Math.abs(vb3Turn(h,to))>1.75) e.back=true; else h+=vb3Turn(h,to)*.35; }
      else if(e.play==='pass'&&e.prev){ const inn=Math.atan2(e.prev.p0.y-e.p.y,e.prev.p0.x-e.p.x); h=inn+vb3Turn(inn,to)*.3; }
      e.h=h; e.C=vb3Contact(e.from,e.p,h,e.play); } else e.C={x:e.p0.x,y:e.p0.y,h:e.k==='serve'||e.k==='shot'?2.6*M:e.k==='set'?2*M:M}; });
    for(const e of L){ if(e.from) add(P.touch,e.from.id,{k:e.play,tc:e.tc,h:e.h,C:e.C,p:e.p,e});
      if(e.next){ e.tn=e.next.tc; e.to=e.next.C; continue; }
      // Nobody plays it next: someone there catches it (or digs a hard one up), else it lands.
      const st=A.steps[e.si], r=near(e.end,e.si,st.dur,e.from), hard=e.k==='shot'||e.k==='serve'; e.tn=e.t1;
      if(!r||(hard&&e.from&&r.team===e.from.team&&r.type==='player')){ e.to={x:e.end.x,y:e.end.y,h:VB3_R}; continue; }
      const p=posAt(r,e.si,st.dur), bm=hard&&Math.abs(p.x-VB3_NETX)<1.2*M&&(P.moves.get(r.id)||[]).some(m=>m.k==='block'&&m.t1<=e.tn+.1);
      if(bm){ e.to={x:p.x+(VB3_NETX-p.x)*.6,y:p.y,h:(vb3Net()[1]+.2)*M}; e.back=true; e.tn=Math.min(e.t1,e.tc+.16); continue; } // into the block, and down on the hitter's side
      const h=Math.atan2(e.C.y-p.y,e.C.x-p.x), k=hard&&r.type==='player'?'pass':'catch'; e.to=vb3Contact(r,p,h,k); e.caught=k==='catch'?r:null; e.up=k==='pass'; add(P.touch,r.id,{k,tc:e.tn,h,C:e.to,p,e,last:true}); } }
  // Blocks: a blocker goes up with the other side's next attack, or at the end of the line if there is none.
  for(const [id,L] of P.moves){ const o=ppl.find(q=>q.id===id); for(const m of L) if(m.k==='block'){ const p=m.S.pts[m.S.pts.length-1], a=P.all.find(e=>e.k==='shot'&&e.tc>m.t1-.35&&e.tc<m.t1+5&&!L.some(n=>n!==m&&n.t0>=m.t1&&n.t0<e.tc)&&e.from&&(e.p.x-VB3_NETX)*(p.x-VB3_NETX)<0), tc=a?a.tc+.05:m.t1-.05; add(P.touch,id,{k:'block',tc,h:vb3NetDir(p.x),p,m}); } }
  // An approach with nothing to hit (footwork drills) still ends in a jump and a swing.
  for(const [id,L] of P.moves){ const o=ppl.find(q=>q.id===id); for(const m of L) if(m.k==='approach'&&!(P.touch.get(id)||[]).some(q=>q.k==='shot'&&q.tc>m.t1-.1&&q.tc<m.t1+4)&&!L.some(n=>n.t0>=m.t1&&n.t0<m.t1+.35)){ const p=m.S.pts[m.S.pts.length-1], h=vb3NetDir(p.x); add(P.touch,id,{k:'shot',tc:m.t1+.4,h,C:vb3Contact(o,p,h,'shot'),p,e:{}}); } }
  for(const L of P.touch.values()) L.sort((a,b)=>a.tc-b.tc);
  // The last steps into a jump end as the hitter leaves the floor, so nobody stands and waits for the set.
  for(const [id,L] of P.moves) for(const m of L){ const h=(P.touch.get(id)||[]).find(q=>q.k==='shot'&&!q.e.own&&q.tc-.38>=m.t1&&q.tc-m.t1<1.4&&!L.some(n=>n.t0>=m.t1&&n.t0<q.tc)); m.t2=h?h.tc-.38:m.t1; m.hit=!!h; }
  return P; }
// The time on the plan's clock. After the last step it runs on for a moment, so a landing or a bounce finishes.
let vb3Stop=0;
function vb3Time(){ const A=G.A, P=vb3Plan(); if(!P) return 0; let t=A.t; if(A.once&&A.si>0&&t<.6) t=-VB3_GAP+t*(1+VB3_GAP/.6); // ⏭ one step at a time has no gap: catch up
  if(A.done&&!A.playing){ const n=vb3Sec(); vb3Stop=vb3Stop||n; t+=Math.min(1.6,n-vb3Stop); } else vb3Stop=0; return P.T0[A.si]+t; }
const vb3Running=()=>!!G.A&&(G.A.playing||(vb3Stop>0&&vb3Sec()-vb3Stop<1.7));

/* ---- the ball ---- */
const VB3_ARC={serve:1.9,pass:3.2,set:3.7,toss:1.6,shot:.32}, VB3_G=9.8;
const VB3_TOSS=.7; // seconds a server's own toss is in the air
// The ball's center for this key at time t, or null when it is not in play: {x, y, h, spin}.
function vb3Ball(key,t){ const L=vb3P&&vb3P.balls.get(key); if(!L) return null; let e=null; for(const q of L) if(q.tc<=t) e=q;
  if(!e){ const n=L[0]; if(!n.from) return {x:n.p0.x,y:n.p0.y,h:n.C.h}; const others=[...vb3P.balls.values()].some(o=>o!==L&&o[0].from===n.from&&o[0].tc<n.tc&&o[0].tc>t); if(others) return null;
    const hd=vb3Contact(n.from,vb3Where(n.from,t),n.h,'toss'); if(n.play==='toss'){ const u=t-n.tc, s=vb3Scale(n.from), dip=vb3Sm(-.4,-.18,u)*(1-vb3Sm(-.16,0,u)); return {...hd,h:hd.h-1.1*s*dip}; }
    // Held out in front, lifted by the left hand, then up and down to the hitting hand.
    const u=t-n.tc+VB3_TOSS, up={x:vb3Lerp(hd.x,n.C.x,.6),y:vb3Lerp(hd.y,n.C.y,.6),h:6.1*vb3Scale(n.from)}, k=vb3Sm(-.35,0,u); if(u<0) return {x:vb3Lerp(hd.x,up.x,k),y:vb3Lerp(hd.y,up.y,k),h:vb3Lerp(hd.h,up.h,k*k)};
    const f=u/VB3_TOSS; return {x:vb3Lerp(up.x,n.C.x,f),y:vb3Lerp(up.y,n.C.y,f),h:vb3Lerp(up.h,n.C.h,f)+VB3_G*M/2*u*(VB3_TOSS-u),spin:.4}; }
  const D=Math.max(.05,e.tn-e.tc), f=(t-e.tc)/D, a=e.C, b=e.to;
  if(f<=1){ const on=at(e.S,f*e.S.len), arc=Math.min(VB3_G*D*D/8,VB3_ARC[e.play])*M; // free fall, held to a ceiling for a slow line
    return {x:on.x+(a.x-e.p0.x)*(1-f)+(b.x-e.end.x)*f,y:on.y+(a.y-e.p0.y)*(1-f)+(b.y-e.end.y)*f,h:vb3Lerp(a.h,b.h,f)+4*arc*f*(1-f),spin:e.k==='shot'?1.6:e.k==='set'?.15:.35}; }
  if(e.caught) return {...b,hold:e.caught};
  // Off the floor: smaller and smaller bounces, carrying on the way it was going. A last dig pops up first.
  const hard=e.k==='shot', d=Math.hypot(b.x-a.x,b.y-a.y)||1, s=e.back&&hard?-1:1, ux=s*(b.x-a.x)/d, uy=(b.y-a.y)/d, g=VB3_G*M; let u=t-e.tn, h=b.h, v=e.up?5.2*M:s<0?-1.5*M:Math.min(4.6,e.k==='shot'?4.4:3)*M, x=0; const run=e.up?-1.1*M:2.6*M;
  for(let i=0;i<4;i++){ const T=(v+Math.sqrt(v*v+2*g*(h-VB3_R)))/g; if(u<T) return {x:b.x+ux*(x+run*u),y:b.y+uy*(x+run*u),h:h+v*u-g*u*u/2,spin:.6}; u-=T; x+=run*T; h=VB3_R; v*=.55; if(e.up&&i===0) v=2.6*M; }
  return {x:b.x+ux*x,y:b.y+uy*x,h:VB3_R}; }
// Where a player is at time t: their place in the flat drawing, except the last steps into a jump (vb3Plan).
function vb3Where(o,t){ const L=vb3P&&vb3P.moves.get(o.id); let p=null; if(L) for(const m of L) if(t>=m.t0) p=at(m.S,m.S.len*Math.pow(v3Clamp((t-m.t0)/(m.t2-m.t0||1),0,1),m.hit?1.25:1));
  return p||(G.A&&G.A.steps[0].startPos[o.id])||o; }
// Balls before the drill plays: in the hands of a player standing on one (one each), else on the floor.
const vb3Held=()=>{ const m=new Map(), used=new Set(); for(const b of G.drill.objects) if(b.type==='puck'){ let w=null, bd=1.1*M; for(const o of G.drill.objects) if(vb3Person(o)&&!used.has(o.id)){ const d=Math.hypot(o.x-b.x,o.y-b.y); if(d<bd){ bd=d; w=o; } } if(w){ used.add(w.id); m.set(b.id,w); } } return m; };
let vb3BallNow=new Map(); // ball key → where it is drawn, for the hands
function vb3Balls(){ vb3BallNow=new Map(); const t=G.A?vb3Time():0, held=G.A?null:vb3Held();
  for(const o of G.drill.objects) if(o.type==='puck'){ let q=G.A&&vb3Ball(o.id,t); if(held&&held.has(o.id)){ const w=held.get(o.id); q=vb3Contact(w,w,vb3Idle(w,w),'toss'); } vb3BallNow.set(o.id,q||null); }
  if(G.A){ let gi=0; const st=G.A.steps[G.A.si]; for(const tr of st.tracks) if(!tr.actor){ const i=gi++; if(!isSkate(tr.l.kind)) vb3BallNow.set('g'+i,vb3Ball(G.A.si+':g'+i,t)); } } }
const vb3Frame0=SCENE3D.frame;
SCENE3D.frame=F=>{ if(vb3Frame0) vb3Frame0(F); if(!vb3On()) return; vb3Balls();
  const put=(g,q)=>{ if(!q) return; g.position.set(v3X(q.x),q.h-VB3_R,v3Z(q.y)); const m=g.userData.spin; if(m&&q.spin&&vb3Running()){ m.rotation.z-=q.spin*V3.gdt*12; m.rotation.x+=q.spin*V3.gdt*3; } };
  for(const e of V3.objs.values()) if(e.o&&e.o.type==='puck') put(e.g,vb3BallNow.get(e.o.id)); V3.ghosts.forEach((e,i)=>{ if(e.puck&&e.g.visible) put(e.g,vb3BallNow.get('g'+i)); }); if(vb3Running()) V3.moving=true; };

/* ---- the players ---- */
// Toward the net, turned part of the way to the ball.
function vb3Idle(o,p){ const nd=vb3NetDir(p.x); if(o.type==='coach'&&!vb3P) return Math.atan2(SCENE3D.h/2-p.y,VB3_NETX-p.x); let b=null, bd=1e9; for(const q of vb3BallNow.values()) if(q){ const d=Math.hypot(q.x-p.x,q.y-p.y); if(d<bd&&d>.8*M){ bd=d; b=q; } } if(!b||!G.A) return nd; return nd+v3Clamp(vb3Turn(nd,Math.atan2(b.y-p.y,b.x-p.x)),-1.25,1.25); }
// Arms as [left swing, lean out, elbow, turn in, then the right arm's].
const VB3_READY=[.8,.16,.85,.05,.8,.16,.85,.05], VB3_NETUP=[1.05,.12,1.75,0,1.05,.12,1.75,0], VB3_RUN=[.12,.08,1.25,0,.12,.08,1.25,0], VB3_LOW=[1.0,.05,.25,.22,1.0,.05,.25,.22], VB3_HOLDB=[.75,-.1,.95,.2,.75,-.1,.95,.2], VB3_REST=[.12,.1,.3,0,.12,.1,.3,0];
// Each touch, by seconds from the contact: arms, then [crouch, feet apart, lean forward, shoulder turn, one foot ahead].
const VB3_MOVES={
  shot:[[-.8,VB3_RUN,[.25,0,.15,0,0]],[-.5,[-1.2,.22,.1,0,-1.2,.22,.1,0],[1.15,.1,.42,0,.16]],[-.36,[.9,.1,.3,0,.9,.1,.6,0],[.25,.08,.1,-.1,.1]],[-.2,[2.7,-.05,.15,0,2.6,-.2,1.5,0],[0,.05,-.2,-.55,0]],[-.07,[2.35,-.05,.3,0,2.8,-.2,1.2,0],[0,.05,-.24,-.5,0]],[0,[1.1,0,1.0,.1,2.9,0,.1,0],[0,.05,.1,.28,0]],[.14,[.4,.05,1.5,.2,1.3,-.15,.15,.25],[.1,.1,.42,.5,0]],[.34,[.4,.2,.9,0,.6,.1,.5,.1],[.5,.2,.35,.2,0]],[.46,[.6,.35,.8,0,.6,.3,.7,0],[1.05,.24,.32,.05,0]],[.75,VB3_NETUP,[.4,.16,.12,0,0]]],
  serve:[[-1.1,VB3_HOLDB,[.15,.04,.05,0,.2]],[-.72,[2.2,.05,.1,.1,.5,.3,.9,0],[.35,.04,-.02,-.3,.25]],[-.42,[2.8,0,.08,0,2.2,.1,1.8,0],[.5,.04,-.06,-.6,.25]],[-.12,[2.2,.05,.4,0,2.8,-.2,1.2,0],[.05,.04,-.14,-.5,.2]],[0,[1.1,.1,1.0,.1,2.9,0,.1,0],[0,.04,.1,.25,.15]],[.16,[.4,.05,1.4,.2,1.4,-.1,.15,.2],[.15,.06,.34,.42,.2]],[.42,[.4,.15,.8,0,.5,.12,.6,0],[.45,.1,.2,.1,.2]],[.8,VB3_READY,[.5,.16,.15,0,0]]],
  pass:[[-.55,VB3_READY,[.85,.24,.3,0,.1]],[-.22,VB3_LOW,[1.15,.26,.4,0,.18]],[0,VB3_LOW,[.8,.26,.32,0,.18]],[.14,[1.3,.03,.08,.24,1.3,.03,.08,.24],[.5,.24,.2,0,.15]],[.45,VB3_READY,[.7,.2,.22,0,0]]],
  set:[[-.6,VB3_READY,[.5,.12,.12,0,.12]],[-.25,[2.1,.25,1.6,0,2.1,.25,1.6,0],[.62,.12,.04,0,.18]],[0,[2.3,.2,1.3,0,2.3,.2,1.3,0],[.45,.12,-.03,0,.18]],[.14,[2.85,.04,.12,0,2.85,.04,.12,0],[.02,.1,0,0,.14]],[.28,[2.7,.05,.2,0,2.7,.05,.2,0],[.05,.1,.02,0,.1]],[.5,VB3_READY,[.35,.12,.12,0,0]]],
  toss:[[-.45,VB3_HOLDB,[.15,.1,.06,0,.12]],[-.18,[.35,-.05,.6,.2,.35,-.05,.6,.2],[.5,.1,.2,0,.15]],[0,[1.5,-.05,.3,.15,1.5,-.05,.3,.15],[.1,.1,.02,0,.12]],[.14,[2.1,0,.15,.1,2.1,0,.15,.1],[0,.1,-.03,0,.1]],[.45,VB3_REST,[.12,.08,.04,0,0]]],
  catch:[[-.55,VB3_READY,[.35,.12,.12,0,0]],[-.15,[1.5,.05,.5,.1,1.5,.05,.5,.1],[.3,.12,.08,0,.1]],[.15,VB3_HOLDB,[.25,.12,.1,0,.08]]],
  block:[[-.7,VB3_NETUP,[.35,.14,.08,0,0]],[-.4,[.95,.15,1.8,0,.95,.15,1.8,0],[.95,.14,.12,0,0]],[-.22,[2.4,.05,.5,0,2.4,.05,.5,0],[.05,.1,.02,0,0]],[-.06,[2.92,-.04,.03,0,2.92,-.04,.03,0],[0,.08,.1,0,0]],[.14,[2.8,-.04,.04,0,2.8,-.04,.04,0],[0,.08,.12,0,0]],[.36,[1.7,.1,1.0,0,1.7,.1,1.0,0],[.8,.16,.15,0,0]],[.75,VB3_NETUP,[.35,.14,.08,0,0]]]};
// The touch this player is making at time t, if any.
function vb3Touch(id,t){ const L=vb3P&&vb3P.touch.get(id); if(!L) return null; let hit=null; for(const q of L){ const pre=q.k==='serve'||(q.e&&q.e.own)?1e9:VB3_PRE[q.k]; if(t<q.tc-pre) break; if(hit&&hit.tc>=t-.2&&hit.k!=='catch'&&t<q.tc-VB3_PRE[q.k]) break; if(t<q.tc+VB3_POST[q.k]) hit=q; } return hit; }
function vb3Pose(e){ const o=e.o, P=e.P, plan=vb3Plan(), t=plan?vb3Time():0, dt=plan&&P.t!==undefined&&Math.abs(t-P.t)<.25?V3.gdt:9, S=e.g.scale.x, coach=e.coach; P.t=t;
  const ease=(k,v,r=16)=>P[k]=P[k]===undefined?v:P[k]+(v-P[k])*(1-Math.exp(-dt*r));
  const p=plan?vb3Where(o,t):o; let moving=false; e.g.position.set(v3X(p.x),0,v3Z(p.y));
  // Speed (drill units a second) and stride, from where the player really is this frame.
  const d=P.px===undefined||dt===9?0:Math.hypot(p.x-P.px,p.y-P.py), dir=d>.01?Math.atan2(p.y-P.py,p.x-P.px):P.dir||0; if(d>.01) P.dir=dir; P.px=p.x; P.py=p.y; const going=vb3Running()&&d>.01, mv=ease('mv',going?v3Clamp(d/Math.max(dt,.008)/26,.25,1):0,12); P.k=(P.k||0)+d*.42; const k=P.k;
  const q=vb3Touch(o.id,t), u=q?t-q.tc:0, act=q&&(q.k!=='catch'||!plan.moves.get(o.id)?.some(m=>m.t0>q.tc&&m.t0<t))?q:null, line=plan&&(plan.moves.get(o.id)||[]).find(m=>t>=m.t0&&t<=m.t2), side=line&&(line.k==='back'||line.k==='block');
  // Which way to face: the touch's own direction, the way they run, the net on a shuffle or a block move, else the ball.
  const on=act&&u>-VB3_PRE[act.k]-.1; let want=side?vb3NetDir(p.x):going&&!(on&&u>-.3)?dir:on||(act&&act.e&&act.e.own)?act.h:vb3Idle(o,p); if(line&&line.hit&&act) want=dir+vb3Turn(dir,act.h)*vb3Sm(-.75,-.4,u);
  if(P.h===undefined||dt===9) P.h=want; else P.h+=vb3Turn(P.h,want)*(1-Math.exp(-dt*(on?14:9))); const h=P.h; V3.head.set(o.id,h); e.g.rotation.y=-h;
  // Arms and stance: the touch's, or a ready position by place on the court (hands high at the net, low in the back).
  const front=Math.abs(p.x-VB3_NETX)<2.6*M, idleA=coach?VB3_REST:front?VB3_NETUP:VB3_READY, idleB=!plan?[.4,.14,.12,0,0]:coach?[.12,.08,.04,0,0]:front?[.42,.16,.12,0,0]:[.85,.26,.3,0,.08];
  let A=idleA, B=idleB, rate=14; const holding=!plan&&[...vb3Held().values()].includes(o); if(holding) A=VB3_HOLDB;
  if(act){ const R=VB3_MOVES[act.k], own=act.e&&act.e.own&&u<-.45, rows=R.map(r=>[r[0],[...r[1],...r[2]]]), v=vb3Keys(u,rows); A=v.slice(0,8); B=v.slice(8); rate=own?12:34; if(coach&&act.k!=='catch') B=[B[0]*.6,B[1],B[2],B[3],B[4]]; }
  const run=mv*(act&&u>-.6&&!(line&&line.hit&&u<-.55)?0:1), still=run<.05; if(run>.2&&!act) A=side?VB3_NETUP:VB3_RUN; P.act=act; P.u=u; P.held=holding;
  const a=A.map((v,i)=>ease('a'+i,v+(i%4===0&&!side?run*.75*Math.sin(k+(i?0:Math.PI)):0),rate)), [cr,wd,ln,tw,ah]=B.map((v,i)=>ease('b'+i,i===0?v*(1-run*.7):v*(1-run*.6),act?26:9));
  e.arms.forEach((G0,i)=>{ const U=G0.userData, sg=i?1:-1, j=i*4; U.sw.rotation.z=a[j]; G0.rotation.x=-sg*a[j+1]; G0.rotation.y=sg*a[j+3]; U.el.rotation.z=a[j+2]; if(G0.userData.z0===undefined) G0.userData.z0=G0.position.z, G0.userData.y0=G0.position.y; const lift=vb3Sm(.9,2.8,a[j]); G0.position.y=G0.userData.y0+.13*lift; G0.position.z=G0.userData.z0*(1-.1*lift); }); // a raised arm lifts the shoulder with it
  // The jump: real free fall, highest as the ball is met.
  let jump=0, top=0; if(act&&act.k==='shot') top=Math.max(coach?0:.5,act.C.h/S-7.28); else if(act&&act.k==='serve'&&!coach) top=.24*M/S; else if(act&&act.k==='block') top=.5*M/S; const g=VB3_G*M/S/2; if(top) jump=Math.max(0,top-g*u*u); const air=v3Clamp(jump/.7,0,1);
  // Legs: strides, a side shuffle, a bent stance, and heels tucked behind on the way up to a hit.
  const cock=act&&(act.k==='shot')?air*vb3Sm(-.34,-.16,u)*(1-vb3Sm(-.06,.1,u)):0, breathe=plan&&vb3Running()&&still&&!act?.05*Math.sin(vb3Sec()*5+(e.kit.h%7)):0, c=Math.max(0,cr+breathe); let low=0;
  e.legs.forEach((L,i)=>{ const U=L.userData, sg=Math.sin(k+(i?Math.PI:0)), fw=Math.max(0,Math.cos(k+(i?Math.PI:0))), st=side?0:run; let th=st*.72*sg+c*.62+(i?-1:1)*ah*1.1, kn=-(st*(.2+1.25*fw)+c*1.15+(i?1:0)*ah*.9); th=vb3Lerp(th,.1-(i?.38:.12)*cock,air); kn=vb3Lerp(kn,-.22-(i?1.15:.8)*cock,air);
    const out=wd+(side?run*.22*(1+Math.sin(k*1.5)):0); L.rotation.x=(i?-1:1)*out; L.rotation.z=th; U.knee.rotation.z=kn; U.ank.rotation.z=vb3Lerp(-(th+kn)*.9,-.75,air); low=Math.max(low,(1.45*Math.cos(th)+1.45*Math.cos(th+kn))*Math.cos(out)+.22); });
  for(const L of e.legs) L.position.y=low; e.up.position.y=low; e.up.rotation.z=-(ln+c*.1+run*.16); e.up.rotation.y=-tw*.45; e.chest.rotation.y=-tw*.55; e.body.position.y=jump;
  if(e.labY===undefined) e.labY=e.lab.position.y; e.lab.position.y=e.labY+jump;
  // Hair trails behind on the run, lifts in the air and falls on the way down.
  if(e.tail){ const v=P.jy===undefined||dt===9?0:(jump-P.jy)/Math.max(dt,.008); P.jy=jump; e.tail.rotation.z=ease('hair',v3Clamp(ln*.8-run*.55+v*.05,-1.3,.5),10); e.tail.rotation.x=ease('hairx',run*.22*Math.sin(k),10); }
  if(vb3Running()||mv>.01) moving=true; return moving; }
// Palms on the ball, after the back and shoulders are posed.
function vb3Hands(e){ const q=e.P.act, u=e.P.u, S=e.g.scale.x, T=V3.T, h=e.P.h, fx=Math.cos(h), fz=Math.sin(h), R=VB3_R*1.02;
  const pt=(c,f,y,r)=>({x:v3X(c.x)+fx*f-fz*r,y:c.h+y,z:v3Z(c.y)+fz*f+fx*r}), wrist=(i,z)=>{ e.hands[i].rotation.z=z; };
  const chest=(x,y,z)=>e.chest.localToWorld(new T.Vector3(x,y,z)); e.g.updateMatrixWorld(true);
  const carry=(c,w)=>{ for(const i of [0,1]) v3AthReach(e,i,pt(c,-.12*S,-.35*R,(i?1:-1)*R*.98),w,[-.35,-.8,.7]); };
  if(!q){ if(e.P.held) carry(vb3Contact(e.o,e.o,h,'toss'),1); }
  else if(q.k==='pass'){ // forearms together under the ball, hands past it
    const w=vb3Sm(-.36,-.12,u)*(1-vb3Sm(.16,.38,u)), up=.5*vb3Sm(-.04,.14,u)-.35*(1-vb3Sm(-.2,0,u)); for(const i of [0,1]){ v3AthReach(e,i,pt(q.C,.12*S,(-1.38+up)*S,(i?.1:-.1)*S),w,[-.1,-1,.15]); wrist(i,-.35*w); e.hands[i].rotation.y=(i?-1:1)*.9*w; } }
  else if(q.k==='set'){ // both hands at the ball, elbows out, then a full extension the way it goes
    const w=vb3Sm(-.42,-.16,u)*(1-vb3Sm(.24,.46,u)), a=vb3Sm(0,.13,u), f=q.e.back?-.5:.35, wait=vb3Sm(-.12,-.3,u); for(const i of [0,1]){ const s=i?1:-1; v3AthReach(e,i,pt(q.C,-.3*R+f*a*S,(-.45*R)-.12*S*wait+.42*a*S,s*(R*.93+.08*a*S)),w,[.45,-.55,.95]); wrist(i,(-.75+1.0*a)*w); e.hands[i].rotation.x=(i?-1:1)*-.15*w; } e.neck.rotation.z+=.25*w; }
  else if(q.k==='shot'||q.k==='serve'){ // the hitting arm: hand back by the ear, elbow high, then through the top of the ball
    const load=vb3Sm(q.k==='shot'?-.32:-.5,q.k==='shot'?-.17:-.25,u)*(1-vb3Sm(-.09,-.03,u)); if(load>.01){ const c=chest(-.62,1.5,.95); v3AthReach(e,1,c,load,[-.25,.5,1]); wrist(1,.5*load); }
    const hit=vb3Sm(-.09,-.015,u)*(1-vb3Sm(.02,.1,u)); if(hit>.01) v3AthReach(e,1,pt(q.C,-.8*R,.35*R,0),hit,[-.2,.4,1]); if(u>-.05) wrist(1,-1.0*vb3Sm(-.02,.07,u)*(1-vb3Sm(.2,.4,u)));
    e.neck.rotation.z+=.3*vb3Sm(-.6,-.3,u)*(1-vb3Sm(.0,.15,u));
    if(q.e.own){ const c=vb3BallNow.get(q.e.key)||q.C, w=1-vb3Sm(-VB3_TOSS-.32,-VB3_TOSS-.12,u); if(w>.01) carry(c,w); const l=(1-w)*(1-vb3Sm(-VB3_TOSS+.02,-VB3_TOSS+.14,u)); if(l>.01){ v3AthReach(e,0,pt(c,0,-1.05*R,0),l,[-.3,-.8,.4]); wrist(0,1.2*l); } } }
  else if(q.k==='toss'){ const c=vb3BallNow.get(q.e.key)||q.C, w=1-vb3Sm(.0,.08,u); if(w>.01) for(const i of [0,1]) v3AthReach(e,i,pt(c,-.1*S,-.6*R,(i?1:-1)*R*.8),w,[-.35,-.8,.7]); }
  else if(q.k==='catch'){ const c=u<0?q.C:vb3BallNow.get(q.e.key)||q.C, w=vb3Sm(-.35,-.08,u); if(w>.01) carry(c,w); }
  else if(q.k==='block'){ const w=vb3Sm(-.2,-.04,u)*(1-vb3Sm(.14,.3,u)); wrist(0,-.35*w); wrist(1,-.35*w); }
  return false; }

/* ---- build and uniform ---- */
const vb3Bell=(v,m,s)=>Math.exp(-((v-m)*(v-m))/(2*s*s));
// Women: narrower shoulders and waist, slimmer limbs and neck, a finer face. Men: a looser jersey and longer sleeves.
const vb3Under=(x,y,z,p)=>{ if(p!==19||y<4.75||vb3Beach()) return null; const k=1-.22*vb3Sm(4.75,4.95,y), c=Math.sign(z)*.61; return [x*k,y-.05*vb3Sm(4.95,5.2,y),c+(z-c)*k]; }; // the shoulder tucks in under the sleeve
const VB3_SHAPES={
  w:(x,y,z,p)=>{ const s=Math.sign(z), to=(cx,cz,k)=>[cx+(x-cx)*k,y,cz+(z-cz)*k];
    if(p===0&&y>2.69){ const w=vb3Sm(2.9,3.4,y), k=1-w*(.1+.1*vb3Bell(y,3.66,.3)+.05*vb3Sm(4.3,4.8,y)); return [x*(1-.08*w-(x<0?.13*(1-vb3Sm(2.9,3.35,y)):0))+(x>0?.07*vb3Bell(y,4.47,.13)*vb3Bell(Math.abs(z),.23,.11):0),y,z*k]; }
    if(p===19||p===17||(p===1&&y<3.4)) return to(0,s*.61,p===17?.83:.8); if(p===7) return [x*.84,y,s*.61+(z-s*.61)*.84]; if(p===1&&y>4.7&&Math.abs(z)<.25&&y<5.6&&Math.abs(x)<.32) return to(-.02,0,.8);
    if(p===18||p===6||p===22) return to(-.01,s*.3,.91); if(p===27) return to(0,s*.3,.965);
    if(p===2||p===1||p===16||(p>=13&&p<=15)||(p>=23&&p<=26)){ const h=y-5.35, j=p===2?vb3Sm(.34,-.02,h):0, up=p===13?1.05:1; let X=x; if(p===2&&x>.3) X=.3+(x-.3)*.62; return [-.03+(X+.03)*(.95-.07*j)*up,5.35+h*.96+.02*j,z*(.93-.2*j)*up]; } return [x,y,z]; },
  m:(x,y,z,p)=>{ const s=Math.sign(z); if(p===0&&y>2.69&&y<4.7){ const k=1+.05*(1-vb3Sm(4,4.7,y)); return [x*k,y-.06*(1-vb3Sm(2.7,3.2,y)),z*k]; } if(p===7){ const k=1+.05*(1-vb3Sm(4.5,5,y)); return [x*k,y-.13*(1-vb3Sm(4.4,4.95,y)),s*.61+(z-s*.61)*k]; } return [x,y,z]; },
  coach:(x,y,z,p)=>{ const s=Math.sign(z); if(p===18) return [x*1.2,y,s*.3+(z-s*.3)*1.2]; if(p===28){ const k=1-.2*vb3Sm(2.7,2.1,y); return [x*k,y,s*.3+(z-s*.3)*k]; } return VB3_SHAPES.m(x,y,z,p); }};
VB3_SHAPES.wcoach=(x,y,z,p)=>p===18||p===28?VB3_SHAPES.coach(x,y,z,p):VB3_SHAPES.w(x,y,z,p);
// The libero's contrasting jersey takes the team's color for its trim and numbers when it reads.
const vb3Colors=(k,C)=>{ if(!k.lib) return C; const tc=teamColor(k.team), dark=textOn(C.main)==='#fff'; return {...C,second:(textOn(tc)==='#fff')!==dark?tc:dark?'#ffffff':'#0f172a',third:v3Mix(C.main,'#000000',dark?.45:.62)}; };
const vb3Shorts=C=>v3Mix(C.dark?C.main:'#141a26','#0c0f15',.86);
// Texture layout: see make-athlete-volleyball.mjs. 768 px is once around the body, about 200 px a foot.
function vb3Paint(x,k,C0){ const C=vb3Colors(k,C0), W=768, women=k.w, band=(y0,y1,c,x0=0,x1=W)=>{ x.fillStyle=c; x.fillRect(x0,y0,x1-x0,y1-y0); }, seam=f=>{ f(0); f(W); };
  v3PaintFace(x,k,{beard:women?0:[0,0,.3,.55,.85][k.h%5],women});
  x.save(); x.beginPath(); x.rect(0,0,W,512); x.clip(); band(0,512,C.main);
  if(k.coach){ seam(c=>band(0,140,C.second,c-3,c+3)); for(const c of [192,576]) band(60,512,C.third,c-24,c+24); if(C.word) v3Twill(x,C.word,W-74,150,{size:28,fill:C.second,max:110}); }
  else { for(const c of [192,576]){ // side panels that sweep forward at the hem
      const wedge=(w,col)=>{ x.fillStyle=col; x.beginPath(); x.moveTo(c-w*.5,170); x.lineTo(c+w*.5,170); x.quadraticCurveTo(c+w*.6,380,c+w*1.35,512); x.lineTo(c-w*1.35,512); x.quadraticCurveTo(c-w*.6,380,c-w*.5,170); x.fill(); }; wedge(58,C.second); wedge(44,C.third); }
    band(498,503,C.second);
    seam(c=>{ if(C.word) v3Arch(x,C.word,c,138,{size:C.word.length>8?36:C.word.length>5?44:52,fill:C.second,edge:C.third,w:8,max:270,R:700}); v3Twill(x,k.num,c,C.word?235:215,{size:C.word?100:128,fill:C.second,edge:C.third,w:12}); });
    if(k.last) v3Twill(x,k.last,384,92,{size:36,fill:C.second,max:240,font:'"Arial Narrow","Helvetica Neue",Helvetica,Arial,sans-serif',weight:800}); v3Twill(x,k.num,384,k.last?205:190,{size:150,fill:C.second,edge:C.third,w:15}); }
  // A crew neck in front (a scoop for women), and a tank's armholes on the beach.
  const cut=(cx,cy,rx,ry)=>{ x.beginPath(); x.ellipse(cx,cy,rx,ry,0,0,7); x.lineWidth=11; x.strokeStyle=C.second; x.stroke(); x.fillStyle=k.skin; x.fill(); };
  if(k.beach&&!k.coach) for(const c of [192,576]) cut(c,60,66,102); seam(c=>cut(c,0,women?84:78,women?62:44)); cut(384,0,86,22); band(0,8,k.skin); x.restore();
  // Shorts, socks and sleeves.
  const sh=k.coach?'#1b2130':vb3Shorts(C); band(532,820,sh); if(!k.coach){ for(const c of [96,672]){ band(594,820,C.second,c-13,c+13); band(594,820,C.dark?C.main:C.third,c-7,c+7); } band(807,813,C.second); }
  band(838,924,'#f8fafc'); band(849,856,C.main); band(935,1010,C.main); if(!k.coach){ band(985,990,C.second); band(994,1010,C.third); } else band(996,1002,C.second);
  // Cloth: soft folds, and a fine knit.
  x.save(); for(const [c,w,a,y0,y1] of [[192,70,.16,170,512],[576,70,.16,170,512],[290,40,.07,300,512],[478,40,.07,300,512],[70,44,.08,290,512],[698,44,.08,290,512],[0,60,.1,594,820],[384,60,.1,594,820],[768,60,.1,594,820]]){ const g=x.createLinearGradient(c-w,0,c+w,0); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(.5,`rgba(0,0,0,${a})`); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(c-w,y0,w*2,y1-y0); }
  x.globalAlpha=.04; x.fillStyle='#000'; for(let y=170;y<820;y+=6) for(let i=(y/6%2)*3;i<W;i+=6) x.fillRect(i,y,2,2); x.restore(); }
// By place in the team, so teammates differ: ponytails and braids mostly, a bun, a natural puff with dark hair.
const vb3Hair=k=>{ const t=['hairTail','hairBraid','hairTail','hairPuff','hairBun','hairTail'][k.i%6]; return t==='hairPuff'&&!/^#[12]/.test(k.hair)?'hairBraid':t; };
const VB3_LIFE={name:'volleyball',top:7.2,pose:vb3Pose,life:vb3Hands,paint:vb3Paint,key:k=>'vb'+k.w+k.beach+k.lib+k.team,rough:[.62,[[0,0,.75,1,.84]]],scale:k=>k.coach?.99:k.w?.96:1.04,
  kit:o=>{ const same=G.drill.objects.filter(p=>p.type==='player'&&p.team===o.team), i=Math.max(0,same.findIndex(p=>p.id===o.id)), k=v3AthKit(o,[7,12,3,18,9,1,14,5,10,2,16,11,8,4,15,6][(i*2+(o.team==='B'?1:0))%16]); k.w=SCENE3D.gender(o)==='w'; k.i=i; k.team=o.team||''; k.beach=vb3Beach(); k.lib=o.type==='player'&&o.role==='L'&&!o.color; if(k.lib) k.jersey=vbLibero(o.team); return k; },
  parts:(k,C0)=>{ const C=vb3Colors(k,C0), h=k.h, fold=['shell','mask','visor','dark','cap','headset',k.w&&!k.coach?'shorts':'pants'], hair=k.w?vb3Hair(k):k.coach?'hairShort':['hairShort','hairShort','hairBig','hairShort','bald','hairShort'][(h>>>4)%6];
    for(const n of ['hairShort','hairBig','hairTail','hairBun','hairBraid','hairPuff']) if(n!==hair&&!(k.w&&n==='hairShort')) fold.push(n); if(!k.w) fold.push('tie'); if(k.coach||!k.w||(h>>>3)%3) fold.push('band'); if(k.coach||k.beach||(h>>>1)%4) fold.push('sleeve'); if(k.coach||k.beach) fold.push('padcap'); if(k.beach&&!k.coach) fold.push('sock','glove');
    const pad='#15181f', shoe=k.beach?'#1b2130':'#f8fafc', shape=k.coach?(k.w?'wcoach':'coach'):k.w?'w':'m';
    return {pal:{skin:k.skin,arm:k.skin,leg:k.coach?'#1b2130':k.skin,shoe,sole:k.beach?'#1b2130':'#e8ecf1',accent:k.beach?'#1b2130':C.dark?C.main:C.second,white:'#f8fafc',hairShort:k.hair,hairBig:k.hair,hairTail:k.hair,hairBun:k.hair,hairBraid:k.hair,hairPuff:k.hair,tie:C.second,band:C.second,sleeve:C.dark?C.second:'#14181f',padcap:pad},fold,shape:(x,y,z,p)=>VB3_SHAPES[shape](...(vb3Under(x,y,z,p)||[x,y,z]),p),shapeKey:shape+(k.beach?'b':''),shZ:k.w?.54:.61}; }};
function vb3Lifelike(o){ const e=v3AthFigure(o,VB3_LIFE); e.o=o; e.tail=e.hd.getObjectByName('tail'); return e; }
SCENE3D.looks=['lifelike','simple']; SCENE3D.load=()=>v3AthLoad('volleyball');
SCENE3D.figure=o=>vb3On()?vb3Lifelike(o):v3FigureCourt(o);
