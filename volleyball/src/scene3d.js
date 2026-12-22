// 🧊 Volleyball in the 3D view (shared/planner/view3d.js): the net, posts and antennas at their
// real sizes, a gym around the court, the ball and how high it flies on each kind of line, and
// the players (shared/planner/court3d.js, basic figures in sneakers that jump to attack and block).
//
// Sizes are in drill units: 1 meter = M = 8.33 units (sport.js). The net's top is 2.43 m (men),
// 2.24 m (women) or 2.13 m (12 and under), picked with the 📏 button in the 3D bar and kept in
// settings.netH. The court lines follow Settings → Look → Court lines (indoor 18 × 9 m, beach 16 × 8 m).
import { V3, v3Box, v3Cyl, v3Mat, v3Rod, v3X, v3Z } from '../../shared/planner/view3d.js';
import { v3FigureCourt } from '../../shared/planner/court3d.js';
import { ACT } from '../../shared/planner/actions.js';
import { saveSettings } from '../../shared/planner/data.js';
import { G } from '../../shared/planner/g.js';
import { $, toast } from '../../shared/planner/util.js';
import { COURT_LINES, CY, M, SCENE3D } from './sport.js';
import { vbLibero } from './markup.js';

// Net heights in meters, in the order the 📏 button steps through them.
const VB3_NETS=[['women',2.24,'Women and girls'],['men',2.43,'Men and boys'],['u12',2.13,'12 and under']];
export const vb3Net=()=>VB3_NETS.find(n=>n[0]===G.settings.netH)||VB3_NETS[0];
const vb3Lines=()=>COURT_LINES[G.settings.lines]||COURT_LINES.indoor;
export const vb3Beach=()=>G.settings.lines==='beach'||G.settings.court==='sand';
// Ball size: a real ball is 65 to 67 cm around, 21 cm across, so its radius is 10.5 cm (as true to scale as the net and players).
export const VB3_R=.105*M;

SCENE3D.figure=v3FigureCourt;
SCENE3D.jersey=o=>o.role==='L'?vbLibero(o.team):null; // the libero's contrasting jersey, as in the flat view (markup.js)
SCENE3D.acts={pass:'pass',set:'set',shot:'shot',serve:'serve'};
SCENE3D.hold={serve:true}; // the server tosses before the ball leaves (attacks wait for the jump already)
SCENE3D.goalieBtn='<button data-act="v3preset" data-v="goalie" title="What our passers see, from behind our end line">🏐 Passer</button>';
SCENE3D.goalieBack=-.8*M;
SCENE3D.preset='end'; SCENE3D.endZoom=.66; SCENE3D.scoreboard=false; SCENE3D.lamps=false; // no center scoreboard or light rig: they hang in the End camera's line over the net // open looking down the court, so the net is seen face on (from the side it is edge-on)
SCENE3D.barHtml='<button data-act="vb3who" title="Players: women, men or mixed (coed)">♀ Women</button><button data-act="vb3net" title="Net height: women, men or 12 and under">📏 2.24 m</button>';
SCENE3D.barState=()=>{ const b=$('#v3bar [data-act="vb3net"]'); const tiny=innerWidth<360; /* fewer buttons over the far court on a small phone */ if(b) b.textContent='📏 '+vb3Net()[1].toFixed(2)+' m'; const w=$('#v3bar [data-act="vb3who"]'); if(w) w.textContent=tiny?vb3Who()[1].split(' ')[0]:vb3Who()[1]; };
// 🧍 Women, men or mixed players (settings.players3d). Picking Women or Men also sets that net height
// (📏 can still change it after, say for 12U girls); Mixed is a coed team: even numbers women, odd men.
const VB3_WHO=[['w','♀ Women','Women'],['m','♂ Men','Men'],['x','⚥ Mixed','Mixed (coed)']];
const vb3Who=()=>VB3_WHO.find(n=>n[0]===G.settings.players3d)||VB3_WHO[0];
SCENE3D.gender=o=>{ const w=vb3Who()[0]; return w==='x'?((o.num||0)%2?'m':'w'):w; };
ACT.vb3who=()=>{ const i=VB3_WHO.indexOf(vb3Who()), n=VB3_WHO[(i+1)%VB3_WHO.length]; G.settings.players3d=n[0];
  if(n[0]!=='x'&&G.settings.netH!=='u12') G.settings.netH=n[0]==='w'?'women':'men'; saveSettings(); V3.sig=''; SCENE3D.barState(); V3.dirty=true;
  toast(`Players: ${n[2]}`+(n[0]==='x'?'':`, net ${vb3Net()[1].toFixed(2)} m`)); };
SCENE3D.sig=()=>vb3Net()[0]+(G.settings.lines||'')+(vb3Beach()?'b':'');
SCENE3D.mirror=()=>!vb3Beach(); SCENE3D.arena=()=>!vb3Beach(); SCENE3D.sky=on=>vb3Beach()?'#9cc9ea':on?'#0d1626':'#16243a'; // the beach: no gym lights or floor shine, a blue sky
ACT.vb3net=()=>{ const i=VB3_NETS.indexOf(vb3Net()), n=VB3_NETS[(i+1)%VB3_NETS.length]; G.settings.netH=n[0]; saveSettings(); SCENE3D.barState(); V3.dirty=true;
  toast(`Net: ${n[2]}, ${n[1].toFixed(2)} m (${vb3Feet(n[1])})`); };
const vb3Feet=m=>{ const inch=m/.0254, ft=Math.floor(inch/12), i=Math.round((inch-ft*12)*8)/8; return `${ft}′ ${i}″`; };

/* ---- the net, posts, antennas and a gym around the court ---- */
SCENE3D.scenery=walls=>{ const T=V3.T, H=vb3Net()[1]*M, L=vb3Lines(), y0=CY-L.wid*M, y1=CY+L.wid*M, beach=vb3Beach();
  const g=new T.Group(); walls.add(g); const z=v3Z;
  // The mesh: 1 m deep (0.8 m on the beach), 10 cm squares, a little past each sideline.
  const deep=(beach?.8:1)*M, len=(y1-y0)+.5*M, mz=(z(y0)+z(y1))/2;
  if(!V3.vbNetMat){ const cv=document.createElement('canvas'); cv.width=cv.height=32; const x=cv.getContext('2d'); x.fillStyle='rgba(15,23,42,.28)'; x.fillRect(0,0,32,32); x.strokeStyle='#0b0f17'; x.lineWidth=4; x.strokeRect(0,0,32,32);
    const t=new T.CanvasTexture(cv); t.wrapS=t.wrapT=1000; t.anisotropy=8; V3.vbNetMat=new T.MeshBasicMaterial({map:t,transparent:true,alphaTest:.05,side:T.DoubleSide,depthWrite:false,opacity:.95}); }
  const tex=V3.vbNetMat.map; tex.repeat.set(len/(.1*M),deep/(.1*M)); tex.needsUpdate=true;
  const mesh=new T.Mesh(new T.PlaneGeometry(len,deep),V3.vbNetMat); mesh.rotation.y=Math.PI/2; mesh.position.set(0,H-deep/2,mz); g.add(mesh);
  // White bands: 7 cm along the top, 5 cm along the bottom, and the side bands over each sideline.
  g.add(v3Box(.06*M,.07*M,len,'#f8fafc',0,H-.035*M,mz)); g.add(v3Box(.05*M,.05*M,len,'#f8fafc',0,H-deep+.025*M,mz));
  for(const y of [y0,y1]) g.add(v3Box(.06*M,deep,.05*M,'#f8fafc',0,H-deep/2,z(y)));
  // Antennas: 1.8 m rods, red and white in 10 cm stripes, 80 cm above the net over each sideline.
  if(!V3.vbAntMat){ const cv=document.createElement('canvas'); cv.width=4; cv.height=64; const x=cv.getContext('2d'); for(let i=0;i<4;i++){ x.fillStyle=i%2?'#f8fafc':'#dc2626'; x.fillRect(0,i*16,4,16); }
    const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.wrapS=t.wrapT=1000; t.repeat.set(1,4.5); V3.vbAntMat=new T.MeshLambertMaterial({map:t}); }
  for(const y of [y0,y1]){ const a=new T.Mesh(new T.CylinderGeometry(.03*M,.03*M,1.8*M,8),V3.vbAntMat); a.position.set(0,H-deep+.9*M,z(y)); g.add(a); }
  // Posts 1 m outside the sidelines, padded up to 1.9 m, and the cable along the top of the net.
  const pad=beach?'#e2e8f0':'#1e3a8a', pz=[z(y0)-M,z(y1)+M];
  for(const p of pz){ const post=v3Cyl(.05*M,.05*M,H+.15*M,'#94a3b8',10); post.position.set(0,(H+.15*M)/2,p); g.add(post);
    const pd=v3Cyl(.16*M,.16*M,1.9*M,pad,16); pd.position.set(0,.95*M,p); g.add(pd); if(!beach){ const base=v3Box(.6*M,.08*M,.6*M,'#334155',0,.04*M,p); g.add(base); } }
  g.add(v3Rod([0,H-.02*M,pz[0]],[0,H-.02*M,pz[1]],.012*M,'#0f172a')); g.add(v3Rod([0,H-deep,pz[0]],[0,H-deep,pz[1]],.008*M,'#0f172a'));
  // The first referee's stand beside the far post (the near side stays clear for the TV camera).
  if(!beach){ const sz=pz[0]-.9*M; g.add(v3Box(.7*M,1.5*M,.7*M,'#475569',0,.75*M,sz)); g.add(v3Box(.9*M,.1*M,.9*M,'#334155',0,1.55*M,sz)); }
  // The gym: bleachers along both long sides, open ends for the End and Serve cameras (sand and sky on the beach).
  if(beach){ const sand=new T.Mesh(new T.PlaneGeometry(SCENE3D.w*4,SCENE3D.h*5),v3Mat('#d9c08a')); sand.rotation.x=-Math.PI/2; sand.position.y=-.03; g.add(sand); if(V3.scene.fog) V3.scene.fog.color.set('#bcd9ee'); return; }
  if(V3.scene.fog) V3.scene.fog.color.set('#16243a');
  const rows=['#3b4a63','#34435a','#2e3c52','#283549','#232f41','#1f2a3a'], wv=SCENE3D.w+20*M*.5;
  for(const side of [-1,1]) rows.forEach((c,i)=>{ const zz=side<0?z(0)-(2+i*.85)*M:z(SCENE3D.h)+(2+i*.85)*M, hgt=(i+1)*.45*M;
    g.add(v3Box(wv,hgt,.85*M,c,0,hgt/2,zz)); });
};

/* ---- the ball ---- */
SCENE3D.ball=o=>{ const T=V3.T, g=new T.Group();
  if(!V3.vbBallMat){ const cv=document.createElement('canvas'); cv.width=256; cv.height=128; const x=cv.getContext('2d');
    // Panels in three colors, curved like a game ball's (an original pattern, not any brand's).
    const cols=['#f8fafc','#1d4ed8','#facc15']; for(let i=0;i<6;i++){ x.fillStyle=cols[i%3]; x.beginPath(); for(let u=0;u<=256;u+=8){ const v=i*21.3+Math.sin(u/256*Math.PI*4+i)*9; u?x.lineTo(u,v):x.moveTo(u,v); } for(let u=256;u>=0;u-=8){ const v=(i+1)*21.3+Math.sin(u/256*Math.PI*4+i+1)*9; x.lineTo(u,v); } x.closePath(); x.fill(); }
    const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; V3.vbBallMat=new T.MeshLambertMaterial({map:t}); }
  if(o&&o.type==='pucks'){ // a ball cart: a frame with a few balls in it
    g.add(v3Box(1.2*M,.05*M,.7*M,'#64748b',0,.9*M,0)); for(const [a,b] of [[-.55,-.3],[.55,-.3],[-.55,.3],[.55,.3]]) g.add(v3Rod([a*M,0,b*M],[a*M,.9*M,b*M],.02*M,'#64748b'));
    for(const [a,b,c] of [[-.3,-.12,0],[0,.14,0],[.3,-.1,0],[-.15,.05,1],[.17,-.05,1]]){ const m=new T.Mesh(new T.SphereGeometry(VB3_R,18,12),V3.vbBallMat); m.position.set(a*M,.92*M+VB3_R+c*VB3_R*1.5,b*M); g.add(m); }
    return g; }
  const m=new T.Mesh(new T.SphereGeometry(VB3_R,24,16),V3.vbBallMat); m.position.y=VB3_R; m.rotation.set(.4,.2,.7); g.add(m); g.userData.spin=m; return g; };

/* ---- how high the ball flies ---- */
// Contact heights in meters: where each touch starts, and where it ends when a player is there to
// play it (else the ball lands). Each line is a curve from start to end with an arc on top: a high
// set to the outside rises about 6 m; a quick set or a short pass stays low.
const VB3_FROM={serve:2.7,pass:.85,set:2.55,shot:3.05}, VB3_TO={serve:.9,pass:2.55,set:3.05,shot:.8};
const vb3Arc=(k,len)=>k==='serve'?1.8:k==='pass'?Math.min(3,Math.max(1.2,len*.35)):k==='set'?Math.min(3.8,Math.max(.8,len*.45)):k==='shot'?-.35:1;
// Is a player (or coach) at the line's end when it gets there? Their spot at the end of this step.
function vb3Caught(tr){ if(tr._vbC!==undefined) return tr._vbC; const st=G.A&&G.A.steps[G.A.si]; if(!st) return false;
  const end=tr.S.pts[tr.S.pts.length-1], pos={...st.startPos}; for(const t of st.tracks) if(t.actor) pos[t.actor]=t.S.pts[t.S.pts.length-1];
  let hit=false; for(const o of G.drill.objects) if((o.type==='player'||o.type==='coach')&&pos[o.id]&&Math.hypot(pos[o.id].x-end.x,pos[o.id].y-end.y)<1.1*M) hit=true;
  return tr._vbC=hit; }
SCENE3D.lift=(k,f,tr,raw)=>{ const a=VB3_FROM[k]; if(a===undefined) return null; const len=tr.S.len/M, b=vb3Caught(tr)?VB3_TO[k]:.02, arc=vb3Arc(k,len);
  // The serve toss: up and back down to the hand while the server winds up (view3d holds it there).
  if(k==='serve'&&f===0&&raw<.27) return Math.max(0,(a+1.3*Math.sin(Math.PI*raw/.27))*M-VB3_R);
  let y=a+(b-a)*f+4*arc*f*(1-f); if(k==='shot'&&f>0) y=a+(b-a)*Math.pow(f,.85)-.35*4*f*(1-f); // an attack drives down
  const e=V3.objs.get(tr.actor); if(e&&e.g.userData.spin&&f>0&&f<1){ e.g.userData.spin.rotation.z-=k==='shot'?.5:k==='set'?.05:.2; e.g.userData.spin.rotation.x+=.03; }
  return Math.max(0,y*M-VB3_R); };
// A ball not on a line this step: where the last line left it, or in a player's hands, or on the floor.
SCENE3D.rest=(o,p,F,key)=>{ if(F&&V3.ballY.has(key)) return V3.ballY.get(key);
  const near=G.drill.objects.some(q=>(q.type==='player'||q.type==='coach')&&Math.hypot(((F&&F.pos[q.id])||q).x-p.x,((F&&F.pos[q.id])||q).y-p.y)<1.1*M);
  return near?1.0*M-VB3_R:0; };
