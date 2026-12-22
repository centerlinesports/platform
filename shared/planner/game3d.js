// 🎮 The Game look for the 🧊 3D view (settings.look3d 'game'), a step up from Lifelike:
//
//   Uniforms  - shared/vendor/models/athlete-hd.glb (ours, made by make-athlete-hd.mjs: same rig as
//               athlete.glb, about 5,500 vertices) dressed by one 1024² canvas per player: jersey
//               with shoulder yoke, hem and elbow stripes, a front crest, name bar and number on
//               the back, sleeve numbers, striped socks, breezers with side stripes, a smoked
//               visor (or a youth cage, settings.face3d). Team color from Settings; the second
//               color is teams[t].color2 if set, else white or navy, whichever reads on the jersey.
//   Skating   - v3GameStride: a V-push stride (toes turn out on the push, the recovering skate
//               lifts), deeper knees with speed, crossovers with a cross-under push on turns,
//               the whole body banking into curves, C-cuts backward, and a hockey stop at the end
//               of a line: hips turn sideways, the body leans back against the slide and the
//               blades throw an ice spray. Skate marks build up on the ice.
//   Sticks    - a two-part stick whose lower shaft flexes on slap shots and one-timers; wrist,
//               snap and slap shots and one-timers each have their own motion (rig3d.js v3Upper),
//               and the player a pass goes to reaches out and cushions it.
//   Quality   - settings.q3d auto/high/medium/low: pixel ratio, shadow map, ice mirror, texture
//               size, skate marks and spray. Auto picks Medium on phones.
import { G } from './g.js';
import { at } from './geometry.js';
import { SCENE3D } from 'sport/sport.js';
import { rosterOf } from './state.js';
import { textOn } from './util.js';
import { GEAR3D } from './gear3d.js';
import { MITTS3D } from './mitts3d.js';
import { PADS3D } from './pads3d.js';
import { V3, v3Clamp, v3Shadow, v3Stride } from './view3d.js';
import { PART, hash, v3Kit, v3Part, v3Reach, v3RigEntry, v3RigLabel, v3ScoreDraw, v3Std } from './rig3d.js';

/* ---- ⚙︎ Quality ---- */
export const Q3D=['auto','high','medium','low'], Q3D_NAMES={auto:'Auto',high:'High',medium:'Medium',low:'Low'};
const QV={high:{dpr:2,shadow:4096,mirror:.5,tex:1024,gear:1024,marks:8,every:2,spray:1,weave:true},
  medium:{dpr:1.5,shadow:2048,mirror:.35,tex:1024,gear:512,marks:5,every:4,spray:.7,weave:false},
  low:{dpr:1,shadow:1024,mirror:0,tex:512,gear:512,marks:0,every:0,spray:.4,weave:false}};
export function v3Q(){ const q=G.settings.q3d; if(QV[q]) return q; return Math.min(screen.width||innerWidth,screen.height||innerHeight)<600?'medium':'high'; }
export const v3QV=()=>QV[v3Q()];
// Apply the quality to the renderer, the sun's shadow map and the ice mirror (after v3FxApply).
export function v3QApply(){ if(!V3.R) return; const q=v3QV(), fx=G.settings.fx3d!==false;
  V3.R.setPixelRatio(Math.min(q.dpr,window.devicePixelRatio||1));
  const sh=V3.sun.shadow, w=innerWidth>900?q.shadow:Math.min(q.shadow,2048); if(sh.mapSize.x!==w){ sh.mapSize.set(w,w/2); if(sh.map){ sh.map.dispose(); sh.map=null; } }
  if(V3.mirror){ if(q.mirror){ const rs=Math.min(2,devicePixelRatio||1)*q.mirror; V3.mirror.getRenderTarget().setSize(Math.round(innerWidth*rs),Math.round(innerHeight*rs)); }
    V3.mirror.visible=fx&&!!q.mirror&&(SCENE3D.mirror?SCENE3D.mirror():true); /* a pack can turn the reflection off (grass, sand), as in v3FxApply */ const m=V3.ice.material, see=V3.mirror.visible; if(m.transparent!==see){ m.transparent=see; m.opacity=see?.86:1; m.needsUpdate=true; } }
  if(V3.marks) V3.marks.mesh.visible=!!q.marks;
  V3.dirty=true; }

/* ---- the model ---- */
const hdUrl=()=>new URL((/\/src\/app\.html$/.test(location.pathname)?'../../':'../')+'shared/vendor/models/athlete-hd.glb',location.href).href;
export function v3LoadHd(){ if(V3.hd||V3.hdP||V3.hdFailed) return V3.hdP;
  const T=V3.T; V3.hdP=new Promise(res=>new T.GLTFLoader().load(hdUrl(),gl=>{ let mesh=null; gl.scene.traverse(m=>{ if(m.isSkinnedMesh) mesh=m; });
      if(!mesh){ V3.hdFailed=true; V3.sig=''; return res(null); } V3.hd={scene:gl.scene,geo:mesh.geometry,variants:new Map()}; V3.sig=''; res(V3.hd); },
    undefined,()=>{ V3.hdFailed=true; V3.sig=''; res(null); }));
  return V3.hdP; }
// Vertex colors per palette: the cloth and the visor are white (the texture paints them).
// bare: the model's own helmet is folded away inside the head (gear3d.js puts a better one on).
function v3HdGeo(k,face,bare){ const T=V3.T, M=V3.hd, key=[k.skin,k.helmet,k.glove,k.hair,face,k.goalie?1:0,bare?1:0].join(); let g=M.variants.get(key); if(g) return g;
  const src=M.geo, part=src.attributes._part, n=part.count, col=new Float32Array(n*3), c=new T.Color();
  const pal={[PART.skin]:k.skin,[PART.helmet]:k.helmet,[PART.glove]:k.glove,[PART.boot]:'#0b0f17',[PART.blade]:'#d4dce6',[PART.dark]:'#111418',[PART.hair]:k.hair};
  for(let i=0;i<n;i++){ c.set(pal[Math.round(part.getX(i))]||'#ffffff'); /* set() already converts to linear: converting again made skin and gloves far too dark */ col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b; }
  g=new T.BufferGeometry(); for(const a of ['normal','uv','skinIndex','skinWeight']) g.setAttribute(a,src.attributes[a]); g.setIndex(src.index);
  let pos=src.attributes.position;
  if(face!=='visor'||bare){ const p=pos.array.slice(); for(let i=0;i<n;i++) if(k.goalie&&Math.round(part.getX(i))===PART.glove&&p[i*3+2]<0&&p[i*3+1]<3.25){ p[i*3]*=.1; p[i*3+1]=3.3; p[i*3+2]=-.82+(p[i*3+2]+.82)*.1; } /* the catching hand's fingers are inside the catcher */ else if(v3OldLid(Math.round(part.getX(i)),p[i*3],p[i*3+1],bare)){ p[i*3]=0; p[i*3+1]=5.6; p[i*3+2]=0; } pos=new T.BufferAttribute(p,3); }
  // The knit's own texture coordinates: the plain parts (skin, gloves...) all sit on one point of the
  // painted texture, which left the knit's direction undefined and speckled the skin close up.
  if(!M.uv1){ const p=src.attributes.position, uv=src.attributes.uv, a=new Float32Array(n*2), cloth={[PART.jersey]:1,[PART.sleeve]:1,[PART.sock]:1,[PART.pants]:1};
    for(let i=0;i<n;i++){ const on=cloth[Math.round(part.getX(i))]; a[i*2]=on?uv.getX(i):(p.getX(i)+p.getZ(i)*.7)*4e-4; a[i*2+1]=on?uv.getY(i):p.getY(i)*4e-4; } M.uv1=new T.BufferAttribute(a,2); }
  g.setAttribute('uv1',M.uv1);
  g.setAttribute('position',pos); g.setAttribute('color',new T.BufferAttribute(col,3)); g.boundingSphere=src.boundingSphere; M.variants.set(key,g); return g; }

// The visor, and with bare the shell, its vents and its chin strap (and the block eyes: gear3d.js draws better ones).
const v3OldLid=(q,x,y,bare)=>q===PART.visor||(bare&&(q===PART.helmet||(q===PART.dark&&y>5.2&&(x<.28||y>5.5))));
/* ---- uniform colors and the painted texture ---- */
const hex=c=>{ c=String(c||'#888888').replace('#',''); if(c.length===3) c=c.split('').map(x=>x+x).join(''); const n=parseInt(c,16)||0; return [n>>16&255,n>>8&255,n&255]; };
const mix=(a,b,t)=>{ const A=hex(a), B=hex(b); return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join(''); };
export function v3Colors(k,o){ const t=(G.settings.teams||{})[o.team]||{}, main=k.jersey, dark=textOn(main)==='#fff';
  const second=t.color2||(dark?'#ffffff':'#0f172a'), third=mix(main,'#000000',dark?.45:.62);
  const home=(G.settings.teams||{}).A||{};
  return {main,second,third,pants:dark?mix(main,'#000000',.62):'#141a26',name:second,team:(t.name||'C').trim(),word:String((k.coach?home.word||home.name:t.word||t.name)||'').trim().toUpperCase().slice(0,14)}; }
// Texture layout (make-athlete-hd.mjs): body u 0-.875 v 0-.6 (front seam at u 0, the back's middle
// at .4375), sleeves v .62-.80, socks v .81-.90, breezers v .91-.995 (left leg u 0-.4375, right
// .4375-.875), visor u .885-.985 v .02-.12, helmet shell u .885-.985 v .14-.3. Drawn on a 1024
// grid and scaled; numbers are squeezed sideways to undo the UV stretch.
function v3GameTex(k,o,C,S){ const T=V3.T, cv=document.createElement('canvas'); cv.width=cv.height=S; const x=cv.getContext('2d'), W=896; x.scale(S/1024,S/1024);
  const band=(y0,y1,c,x0=0,x1=W)=>{ x.fillStyle=c; x.fillRect(x0,y0,x1-x0,y1-y0); };
  x.fillStyle='#ffffff'; x.fillRect(0,0,1024,1024);
  const r=rosterOf(o), last=(r&&r.name||'').trim().split(/\s+/).pop().toUpperCase().slice(0,12);
  if(k.off){ // officials: black and white stripes, the referee's orange armbands, black pants and socks
    band(0,614,'#f8fafc'); band(635,820,'#f8fafc'); x.fillStyle='#111827'; for(let i=0;i<W;i+=32){ x.fillRect(i,0,16,614); x.fillRect(i,635,16,185); }
    if(k.ref) band(668,690,'#f97316'); band(829,922,'#0b0f17'); band(932,1024,'#0b0f17'); }
  else if(k.coach){ // 🧥 a track jacket: zipper, collar, piping down the sleeves and sides, COACH on the back; track pants
    const pipe=C.second, pants='#161b26'; band(0,614,C.main); band(635,820,C.main); band(0,26,C.third); band(586,614,C.third); band(806,820,C.third);
    for(const cx of [224,672]){ band(0,586,pipe,cx-7,cx+7); band(635,806,pipe,cx-9,cx+9); }
    band(0,614,'#cbd5e1',0,5); band(0,614,'#cbd5e1',W-5,W);
    band(829,922,pants); band(932,1024,pants); for(const cx of [109,766]) band(932,1019,C.main,cx-6,cx+6); for(const cx of [109,320]) band(829,922,C.main,cx-6,cx+6);
    x.save(); x.translate(448,230); x.scale(.62,1); x.font='900 84px "Arial Black",Impact,Helvetica,Arial,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=pipe; x.fillText('COACH',0,0,560); x.restore();
    if(C.word){ x.save(); x.beginPath(); x.rect(0,0,W,614); x.clip(); for(const cx of [W-84]){ x.save(); x.translate(cx,165); x.scale(.65,1); x.font='900 40px "Arial Black",Impact,Helvetica,Arial,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=pipe; x.fillText(C.word,0,0,150); x.restore(); } x.restore(); } }
  else {
    band(0,614,C.main);
    band(0,56,C.second); band(56,63,C.third);                        // shoulder yoke
    band(478,500,C.second); band(504,512,C.third); band(516,530,C.second); // hem stripes
    band(635,820,C.main); band(635,652,C.second);                     // sleeves: yoke over the shoulder
    band(728,744,C.second); band(746,750,C.third); band(752,760,C.second); band(806,820,C.second); // elbow stripes, cuff
    band(829,922,k.goalie?'#f8fafc':C.main); if(!k.goalie){ band(862,875,C.second); band(877,881,C.third); band(883,891,C.second); } // socks
    band(932,1024,C.pants); for(const cx of [109,766]){ band(932,1019,C.second,cx-22,cx+22); band(932,1019,C.main,cx-13,cx+13); } band(1006,1018,C.second); // breezers
    // Front crest (an original round badge with the team's initial), drawn across the front seam.
    x.save(); x.beginPath(); x.rect(0,0,W,614); x.clip();
    // 🏫 A school or team name across the chest (Settings → Teams → 3D jerseys), else the crest.
    if(C.word){ const n=C.word.length, fs=n<=5?92:n<=8?76:n<=11?62:52;
      for(const cx of [0,W]){ x.save(); x.translate(cx,132); x.scale(.65,1); x.font=`900 ${fs}px "Arial Black",Impact,Helvetica,Arial,sans-serif`; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
        // a gentle arch: each letter set on a wide circle
        const tw=Math.min(x.measureText(C.word).width,620), R=900; let a0=-tw/2/R; const ws=[...C.word].map(ch=>x.measureText(ch).width), sum=ws.reduce((p,q)=>p+q,0), k2=tw/sum;
        x.lineWidth=18; for(const pass of [0,1]){ let a=a0; [...C.word].forEach((ch,i)=>{ const w=ws[i]*k2, m=a+w/2/R; x.save(); x.translate(Math.sin(m)*R,R-Math.cos(m)*R); x.rotate(m); x.scale(k2,1);
          if(pass===0){ x.strokeStyle=C.third; x.strokeText(ch,0,0); } else { x.fillStyle=C.second; x.fillText(ch,0,0); } x.restore(); a+=w/R; }); }
        x.restore(); } }
    else for(const cx of [0,W]){ x.save(); x.translate(cx,282); x.scale(.65,1); x.fillStyle=C.second; x.beginPath(); x.arc(0,0,92,0,7); x.fill(); x.fillStyle=C.third; x.beginPath(); x.arc(0,0,80,0,7); x.fill();
      x.fillStyle=C.main; x.beginPath(); x.arc(0,0,70,0,7); x.fill(); x.fillStyle=C.second; x.font='900 104px "Arial Black",Impact,Helvetica,Arial,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText((C.team[0]||'C').toUpperCase(),0,8); x.restore(); }
    x.restore(); }
  // Name bar and number on the back (two-color tackle-twill look), numbers on both sleeves.
  if(k.num&&!k.coach){ const fill=k.off?'#111827':C.second, edge=k.off?'#f8fafc':C.third;
    if(last&&!k.off){ x.save(); x.translate(448,160); x.scale(.62,1); x.font='800 54px "Arial Narrow","Helvetica Neue",Helvetica,Arial,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=fill; x.fillText(last.split('').join(String.fromCharCode(8202)),0,0); x.restore(); }
    x.save(); x.translate(448,312); x.scale(.65,1); x.font='900 200px "Arial Black",Impact,Helvetica,Arial,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
    if(k.off){ x.fillStyle='#f8fafc'; x.fillRect(-150,-95,300,190); }
    x.lineWidth=k.off?0:22; if(!k.off){ x.strokeStyle=edge; x.strokeText(k.num,0,8); } x.fillStyle=fill; x.fillText(k.num,0,8); x.restore();
    for(const cx of [224,672]){ x.save(); x.translate(cx,681); x.scale(3.6,1); x.font='900 34px "Arial Black",Impact,Helvetica,Arial,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
      if(!k.off){ x.lineWidth=4; x.strokeStyle=edge; x.strokeText(k.num,0,2); } x.fillStyle=fill; x.fillText(k.num,0,2); x.restore(); } }
  // Cloth: soft folds at the sides and under the arms, and a faint knit.
  x.save(); x.beginPath(); x.rect(0,0,W,1024); x.clip();
  for(const [cx,wd,a] of [[224,90,.16],[672,90,.16],[448,220,.05],[0,120,.05],[W,120,.05]]){ const g=x.createLinearGradient(cx-wd,0,cx+wd,0); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(.5,`rgba(0,0,0,${a})`); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(cx-wd,0,wd*2,614); }
  x.globalAlpha=.05; x.fillStyle='#000'; for(let yy=0;yy<1024;yy+=6) for(let xx=(yy/6%2)*3;xx<W;xx+=6) x.fillRect(xx,yy,2,2);
  x.restore();
  // Visor: smoked, with a light streak.
  const vg=x.createLinearGradient(0,20,0,123); vg.addColorStop(0,'#0b1220'); vg.addColorStop(.42,'#334155'); vg.addColorStop(.52,'#a5b4c8'); vg.addColorStop(.6,'#1e293b'); vg.addColorStop(1,'#0b1220'); x.fillStyle=vg; x.fillRect(900,14,116,116);
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.flipY=false; t.anisotropy=4; return t; }
// Shared maps: roughness per region (cloth matte, helmet glossy, visor glassy) and a knit normal map.
function v3RoughTex(){ if(V3.roughT) return V3.roughT; const cv=document.createElement('canvas'); cv.width=cv.height=64; const x=cv.getContext('2d');
  const g=v=>`rgb(0,${Math.round(v*255)},0)`; x.fillStyle=g(.55); x.fillRect(0,0,64,64); x.fillStyle=g(.86); x.fillRect(0,0,56,64); x.fillStyle=g(.08); x.fillRect(56,0,8,8); x.fillStyle=g(.28); x.fillRect(57,9,7,11);
  const t=new V3.T.CanvasTexture(cv); t.flipY=false; return V3.roughT=t; }
function v3Weave(){ if(V3.weave) return V3.weave; const N=64, cv=document.createElement('canvas'); cv.width=cv.height=N; const x=cv.getContext('2d'), d=x.createImageData(N,N), w=Math.PI*2*4/N;
  for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const dx=Math.cos(i*w)*Math.sin(j*w)*1.2, dy=Math.sin(i*w)*Math.cos(j*w)*1.2, l=Math.hypot(dx,dy,1), o=(j*N+i)*4;
    d.data[o]=(-dx/l*.5+.5)*255; d.data[o+1]=(-dy/l*.5+.5)*255; d.data[o+2]=(1/l*.5+.5)*255; d.data[o+3]=255; }
  x.putImageData(d,0,0); const t=new V3.T.CanvasTexture(cv); t.wrapS=t.wrapT=1000; t.repeat.set(70,70); t.channel=1; return V3.weave=t; }
function v3GameMat(k,o,C){ const T=V3.T, q=v3QV(), m=new T.MeshStandardMaterial({map:v3GameTex(k,o,C,q.tex),vertexColors:true,roughness:1,roughnessMap:v3RoughTex()});
  if(q.weave){ m.normalMap=v3Weave(); m.normalScale.set(.35,.35); }
  return m; }

/* ---- the figure ---- */
export function v3FigureGame(o){
  const T=V3.T, k=v3Kit(o), C=v3Colors(k,o), g=new T.Group(), sc=T.cloneSkinned(V3.hd.scene); let mesh=null; const j={};
  sc.traverse(m=>{ if(m.isSkinnedMesh) mesh=m; if(m.isBone) j[m.name]=m; });
  const face=k.coach||k.off||k.goalie?'none':G.settings.face3d==='cage'?'cage':G.settings.face3d==='none'?'none':'visor';
  if(k.coach) k.helmet=C.third; // a knit toque in the jacket's dark shade
  mesh.geometry=v3HdGeo(k,face,!k.coach); mesh.material=v3GameMat(k,o,C); mesh.castShadow=true; mesh.frustumCulled=false;
  g.add(sc); g.add(v3Shadow(k.goalie?2:1.5));
  if(k.goalie){
    for(const s of ['L','R']) j['knee'+s].add(PADS3D.make(T,s==='R'?1:-1,{id:'smooth',W:v3QV().gear,env:GEAR3D.env(T),colors:C}));
    j.chest.scale.set(1.12,1.04,1.1);
  }
  if(!k.coach) j.head.add(v3Gear(k,C,face));
  if(k.coach){ // 🧥 a clipboard in the left hand, a whistle on a lanyard
    const cb=new T.Group(); cb.add(v3Part(new T.BoxGeometry(.06,.95,.72),v3Std('#1f2937',.6),0,0,0)); cb.add(v3Part(new T.BoxGeometry(.065,.8,.6),v3Std('#f8fafc',.9),.005,-.03,0));
    cb.add(v3Part(new T.BoxGeometry(.09,.1,.25),v3Std('#94a3b8',.3,.8),.01,.46,0)); cb.position.set(.15,-.35,.18); cb.rotation.z=-.25; j.handL.add(cb);
    j.head.add(v3Part(new T.SphereGeometry(.13,10,8),v3Std(C.second,.95),-.03,.86,0)); // the toque's pom-pom
    const wh=v3Part(new T.BoxGeometry(.16,.11,.1),v3Std('#e5e7eb',.25,.9),.62,.55,0); j.chest.add(wh);
    const lan=v3Part(new T.TorusGeometry(.36,.02,4,16,Math.PI),v3Std('#dc2626',.7),.4,.9,0); lan.rotation.set(Math.PI/2,0,Math.PI/2); j.chest.add(lan); }
  const e=v3RigEntry(g,j.root,j,k,v3RigLabel(g,o,k)); e.game=true; e.dir=hash(o.id||'x')%2?1:-1;
  if(k.coach){ if(e.stick){ j.root.remove(e.stick); e.stick=null; } e.coachG=true; }
  if(e.stick){ j.root.remove(e.stick); e.stick=v3GameStick(k,o,C); j.root.add(e.stick); }
  // 🧤 The catcher and blocker sit in the same space as the stick; rig3d.js v3GoalieGloves puts them on the hands.
  if(k.goalie){ const q={num:k.num,W:v3QV().gear,env:GEAR3D.env(T),colors:C}; j.root.add(e.catcher=MITTS3D.catcher(T,q)); j.root.add(e.blocker=MITTS3D.blocker(T,q)); }
  return e; }
// 🪖 The helmet (settings.face3d: visor, cage or none) or goalie mask, with the jersey's own number on it.
function v3Gear(k,C,face){ const q=v3QV(), id=k.goalie?'pro':'vented';
  return GEAR3D.make(V3.T,{kind:k.goalie?'mask':'helm',id,face,num:k.off?'':k.num,word:(C.word||C.team[0]||'C').toUpperCase().slice(0,8),W:q.gear,
    colors:{shell:k.helmet,main:C.main,second:C.second,third:C.third,skin:k.skin}}); }
// A stick in two parts: the lower shaft and blade hang from a joint 1.3 ft up, so they can flex.
function v3GameStick(k,o,C){ const T=V3.T, s=new T.Group(), goalie=k.goalie, L=goalie?3.5:4.3, h=hash(o.id||'s'), H=goalie?1.5:1.3;
  const shaft=v3Std(k.coach?'#64748b':['#111827','#111827','#e5e7eb','#1e3a8a'][h%4],.3), tape=v3Std('#f8fafc',.85), black=v3Std('#0b0f17',.75), art=v3Std(['#ef4444','#facc15','#22d3ee','#a3e635'][(h>>>2)%4],.35);
  s.add(v3Part(new T.BoxGeometry(.1,L-H,.065),shaft,0,H+(L-H)/2,0)); s.add(v3Part(new T.BoxGeometry(.12,.5,.085),k.coach?tape:black,0,L-.22,0));
  if(!goalie&&!k.coach) s.add(v3Part(new T.BoxGeometry(.104,.7,.069),art,0,H+.9,0));
  const low=new T.Group(); low.position.y=H; s.add(low); low.add(v3Part(new T.BoxGeometry(.1,H,.065),shaft,0,-H/2,0));
  if(goalie){ low.add(v3Part(new T.BoxGeometry(.26,1.3,.09),shaft,0,.75-H,0)); low.add(v3Part(new T.BoxGeometry(1.25,.3,.08),tape,.55,.15-H,0)); }
  else { const bt=h%3?tape:black; low.add(v3Part(new T.BoxGeometry(.6,.26,.055),bt,.28,.13-H,0)); const b2=v3Part(new T.BoxGeometry(.48,.24,.055),bt,.76,.125-H,-.05); b2.rotation.y=.24; low.add(b2); }
  s.userData.L=L; s.userData.low=low; return s; }

/* ---- 🎮 skating ---- */
const sm=(a,b,v)=>{ const t=v3Clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); };
// One leg: thigh swing th, out to the side, the skate lifted off the ice, toes turned out.
function legG(L,th,side,lift=0,toe=0){ const u=L.userData, need=(u.h-lift)/Math.max(.5,Math.cos(side)), c=v3Clamp(need/1.3-Math.cos(th),-1,1), shin=-Math.acos(c);
  L.rotation.x=-u.side*side; L.rotation.z=th; L.rotation.y=-u.side*toe; u.knee.rotation.z=shin-th; u.ankle.rotation.z=-shin; u.ankle.rotation.x=u.side*side*.6; }
export function v3GameStride(e,ph,mv,back,turn){ const root=e.root; root.rotation.order='ZYX';
  if(e.goalie||e.off||e.coach||(e.crouch||0)>.01){ root.rotation.set(0,0,0); for(const l of e.legs) l.rotation.y=0; e.stopK=0; return v3Stride(e,ph,mv,back,turn); }
  const [L,R]=e.legs, roll=e.roll=e.roll+(v3Clamp(turn,-.45,.45)*mv-e.roll)*.2, sk=e.stopK||0, sp=v3Clamp(e.spd||0,0,1);
  e.up.position.y=e.HIP; for(const l of e.legs){ l.position.y=e.HIP; l.userData.h=e.HIP-.3; }
  const base=.62+.14*mv*sp, u=((ph/(2*Math.PI))%1+1)%1;
  const push=k=>{ const x=(u-k*.5+1)%1; return x<.42?Math.sin(Math.PI*x/.42):0; }, rec=k=>{ const x=(u-k*.5+1)%1; return x>=.44&&x<.9?Math.sin(Math.PI*(x-.44)/.46):0; };
  const pl=push(0)*mv, pr=push(1)*mv, rl=rec(0)*mv, rr=rec(1)*mv, P=[pl,pr], RC=[rl,rr];
  const xo=Math.abs(roll)>.1?Math.min(1,(Math.abs(roll)-.1)*4):0, outL=roll<0;
  const leg=i=>{ const p=P[i], r=RC[i], out=i===0?outL:!outL;
    if(back) return [base*.7+p*.45,.08+p*.5,0,-.18*p];
    // Forward: push out and back with the toe turned out (the V), recover forward with the skate
    // just off the ice. On a turn the outside skate crosses over in front; the inside one pushes under.
    let th=base-p*.75+r*.12, side=.06+p*.5, lift=r*.22*sp, toe=.1+.32*p;
    if(xo){ if(out){ side-=xo*r*.42; th+=xo*r*.12; } else side-=xo*p*.55; }
    return [th,side,lift,toe]; };
  let A=leg(0), B=leg(1);
  // 🛑 Hockey stop: hips turn sideways, both skates skid out ahead, knees deep, lean back.
  if(sk>.001){ const d=e.dir, lead=d>0?1:0, S=[[base+.12,lead===0?.55:.24,0,0],[base+.12,lead===1?.55:.24,0,0]];
    const mixL=(a,b)=>a.map((v,i)=>v+(b[i]-v)*sk); A=mixL(A,S[0]); B=mixL(B,S[1]); }
  legG(L,...A); legG(R,...B);
  const shift=(pr-pl)*.28*(1-sk); e.up.position.z=shift; for(const l of e.legs) l.position.z=(l.userData.side*.36)+shift*.4;
  // Lean: forward more at speed; bank into turns with the whole body; lean back in a stop.
  e.up.rotation.x=-roll*.6+(pr-pl)*.05-e.dir*.38*sk; e.up.rotation.z=e.lean-.1*mv*sp+(back?.3*mv:0)+.25*sk; e.up.rotation.y=(pl-pr)*.14*(1-sk)-e.dir*.55*sk;
  root.rotation.set(-roll*.45*(1-sk),e.dir*1.35*sk,.22*sk); }

/* ---- 🛑 hockey stops: who is about to stop ---- */
// A skater stops at the end of a skating line when nothing in this step or the next carries them
// on the same way. 0..1, rising over the last 8 ft, fading half a second after the line ends.
const STOPS={skate:1,carry:1};
export function v3GameStops(st,t,next){ const m=new Map(); if(!st) return m;
  for(const tr of st.tracks){ const a=tr.actor; if(!a||!STOPS[tr.l.kind]||!tr.S||tr.S.len<14) continue; const d0=tr.delay||0, mvT=tr.move||tr.dur; if(t<d0) continue;
    if(st.tracks.some(o=>o!==tr&&o.actor===a&&(o.delay||0)>=d0+mvT-.05)) continue;
    const end=at(tr.S,tr.S.len), nx=next&&next.tracks.find(o=>o.actor===a);
    if(nx&&nx.S&&nx.l.kind!=='back'){ const p=at(nx.S,Math.min(2,nx.S.len)); if(end.tx*p.tx+end.ty*p.ty>.4) continue; }
    const f=v3Clamp((t-d0)/mvT,0,1), rem=(1-f)*tr.S.len, since=t-(d0+mvT), k=since>.55?0:rem<8?1-rem/8:0;
    m.set(a,Math.max(m.get(a)||0,k)); }
  return m; }

/* ---- ice spray and skate marks ---- */
let _v, _d;
function v3SprayInit(){ const T=V3.T, N=320, m=new T.InstancedMesh(new T.SphereGeometry(.2,6,4),new T.MeshBasicMaterial({color:'#eef4fb',transparent:true,opacity:.9,depthWrite:false}),N);
  m.frustumCulled=false; m.count=0; m.layers.set(1); V3.scene.add(m); V3.spray={m,N,p:[]}; _v=new T.Vector3(); _d=new T.Object3D(); }
function v3MarksInit(){ const T=V3.T, q=v3QV(), k=q.marks||5, W=SCENE3D.w, H=SCENE3D.h, cv=document.createElement('canvas'); cv.width=Math.round(W*k); cv.height=Math.round(H*k);
  const tex=new T.CanvasTexture(cv), mesh=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
  mesh.rotation.x=-Math.PI/2; mesh.position.y=.02; mesh.layers.set(1); mesh.renderOrder=1; mesh.visible=!!q.marks; V3.scene.add(mesh);
  V3.marks={cv,x:cv.getContext('2d'),tex,mesh,k,W,H,shape:W+'x'+H,n:0,dirty:false}; }
export function v3MarksClear(){ const M=V3.marks; if(!M) return; M.x.clearRect(0,0,M.cv.width,M.cv.height); M.tex.needsUpdate=true; for(const e of V3.objs.values()) e.mk=null; V3.dirty=true; }
// After a game figure is posed: spray during a stop, and marks where its blades touch the ice.
export function v3GameAfter(e){ if(!e.game||e.goalie||e.off) return; const q=v3QV();
  if(!V3.spray) v3SprayInit();
  if(!V3.marks||V3.marks.shape!==SCENE3D.w+'x'+SCENE3D.h||V3.marks.k!==(q.marks||5)){ if(V3.marks){ V3.scene.remove(V3.marks.mesh); V3.marks.tex.dispose(); } v3MarksInit(); }
  const M=V3.marks, feet=e.legs.map(l=>l.userData.ankle.getWorldPosition(_v.clone()));
  const sk=e.stopK||0, rising=sk>(e.stopPrev||0)+.005; e.stopPrev=sk;
  if(rising&&sk>.08&&sk<.97&&(e.mvPeak||0)>.35){ const h=-e.g.rotation.y, dx=Math.cos(h), dz=Math.sin(h), n=Math.round(9*q.spray);
    for(let i=0;i<n;i++){ const f=feet[Math.random()<.65?(e.dir>0?1:0):(e.dir>0?0:1)], sp=10+Math.random()*9, side=(Math.random()-.5)*8;
      v3SprayAdd(f.x+dx*.4,.15,f.z+dz*.4,dx*sp-dz*side,3+Math.random()*6,dz*sp+dx*side); } }
  if(!q.marks) return;
  e.mk=e.mk||[null,null];
  feet.forEach((f,i)=>{ const px=(f.x+M.W/2)*M.k, py=(f.z+M.H/2)*M.k, last=e.mk[i]; e.mk[i]={x:px,y:py};
    if(!last||f.y>.12) return; const d=Math.hypot(px-last.x,py-last.y)/M.k; if(d<.25||d>6) { if(d>6) e.mk[i]=null; return; }
    const x=M.x; x.strokeStyle=sk>.15?'rgba(150,166,190,.30)':'rgba(110,128,156,.20)'; x.lineWidth=Math.max(1,(sk>.15?.55:.12)*M.k); x.lineCap='round';
    x.beginPath(); x.moveTo(last.x,last.y); x.lineTo(px,py); x.stroke(); M.dirty=true; }); }
function v3SprayAdd(x,y,z,vx,vy,vz){ const S=V3.spray; if(S.p.length>=S.N) S.p.shift(); S.p.push({x,y,z,vx,vy,vz,life:0,max:.45+Math.random()*.35}); }
// Each frame: move the spray (gravity, drag) and send the marks to the GPU every few frames. True while anything moved.
export function v3GameFx(dt){ let busy=false; const S=V3.spray, M=V3.marks;
  if(S&&S.p.length){ S.p=S.p.filter(p=>(p.life+=dt)<p.max); let i=0;
    for(const p of S.p){ p.vy-=32*dt; p.vx*=1-2.5*dt; p.vz*=1-2.5*dt; p.x+=p.vx*dt; p.y=Math.max(.05,p.y+p.vy*dt); p.z+=p.vz*dt;
      const s=1-p.life/p.max; _d.position.set(p.x,p.y,p.z); _d.scale.setScalar(.4+s*.9); _d.updateMatrix(); S.m.setMatrixAt(i++,_d.matrix); }
    S.m.count=i; S.m.instanceMatrix.needsUpdate=true; busy=true; }
  else if(S&&S.m.count){ S.m.count=0; busy=true; }
  if(M&&M.dirty){ const q=v3QV(); if(++M.n%(q.every||4)===0){ M.dirty=false; M.tex.needsUpdate=true; busy=true; } }
  return busy; }

/* ---- 🏒 the scoreboard counts goals ---- */
// A goal is a Shot, Rebound or One-timer line that ends within 5 ft of a net's mouth (the rink's
// nets, or nets placed in the drill). It counts once its line has finished, for the shooter's team:
// the player nearest the line's start when the shot is taken (v3Sync tells us, V3.shotTeam), or if
// that wasn't seen (a jump ahead), the team whose goalie isn't in that net. Counted from the start of
// the run every frame, so ⏮, replays and other drills start at 0-0. A fresh goal flashes GOAL!.
// The clock counts down from the drill's minutes as the drill plays.
const GOAL_KINDS={shot:1,rebound:1,onetimer:1};
function v3Nets(){ const n=(G.drill.nets!==false?SCENE3D.nets||[]:[]).map(q=>({x:q.x,y:q.y})); for(const o of G.drill.objects) if(o.type==='net') n.push({x:o.x,y:o.y}); return n; }
export function v3Scoreboard(){ if(!V3.score) return false; const A=G.A, sc={A:0,B:0}; let last=null;
  if(A&&A.steps){ const nets=v3Nets(), goalies=G.drill.objects.filter(o=>o.type==='player'&&o.role==='G');
    for(let si=0;si<=A.si&&si<A.steps.length;si++) A.steps[si].tracks.forEach((tr,i)=>{ if(!GOAL_KINDS[tr.l.kind]) return;
      const pts=tr.l.points, e=pts[pts.length-1], net=nets.find(q=>Math.hypot(q.x-e.x,q.y-e.y)<5); if(!net) return;
      if(si===A.si&&A.t<(tr.delay||0)+(tr.move||tr.dur)) return;
      let team=V3.shotTeam&&V3.shotTeam.get(si+':'+i);
      if(!team){ const g=goalies.find(o=>Math.hypot(o.x-net.x,o.y-net.y)<12); team=g?(g.team==='A'?'B':'A'):'A'; }
      sc[team]++; last={team,key:si+':'+i}; }); }
  const now=V3.manual?V3.clock*1000:performance.now();
  if(last&&last.key!==V3.lastGoal&&A&&A.playing) V3.goalAt={t:now,team:last.team};
  V3.lastGoal=last&&last.key; if(!A) V3.goalAt=null;
  const flash=V3.goalAt&&now-V3.goalAt.t<2600?V3.goalAt.team:'';
  // The game clock: the drill's minutes (20 if none), counting down with the drill's own clock
  // (each finished step plus the pause between steps), so it stops on pause and resets on ⏮.
  let el=0; if(A&&A.steps){ for(let i=0;i<A.si&&i<A.steps.length;i++) el+=A.steps[i].dur+.4; el+=Math.max(0,A.t); }
  const left=Math.max(0,Math.ceil((G.drill.minutes||20)*60-el)), clock=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
  v3ScoreDraw(sc.A,sc.B,flash,clock); V3.scoreNow=sc; V3.clockNow=clock; // test hooks
  return !!flash; }

/* ---- 🧥 the coach on the ice ---- */
// Clipboard held in front in the left hand; the right hand blows the whistle as each step starts,
// then points at the puck while the drill runs (or hangs relaxed). The head follows the puck.
let _w;
export function v3CoachUpper(e,{t,playing,puck}){ const T=V3.T, [L,R]=e.arms, P=(x,y,z)=>new T.Vector3(x,y,z); _w=_w||new T.Vector3();
  e.neck.rotation.z=-e.up.rotation.z*.55; e.head.rotation.z=-e.up.rotation.z*.35; e.up.rotation.y=0;
  v3Reach(L,P(.85,L.sh.position.y-1.15,-.35)); L.hand.rotation.set(0,.5,0);
  e.g.updateMatrixWorld(true);
  let aim=null; if(puck){ _w.set(puck.x,1.2,puck.z); const loc=e.chest.worldToLocal(_w.clone()); if(loc.x>-2&&Math.hypot(loc.x,loc.z)<90&&Math.hypot(loc.x,loc.z)>4) aim=loc; }
  const whistle=playing&&t>-.4&&t<.55;
  if(whistle){ v3Reach(R,P(.42,e.neck.position.y+.38,.05)); }
  else if(aim&&playing){ const sh=R.sh.position, d=aim.clone().sub(sh).normalize(); v3Reach(R,sh.clone().addScaledVector(d,1.6)); }
  else v3Reach(R,P(.25,R.sh.position.y-1.55,.95));
  const yaw=aim?Math.atan2(-aim.z,aim.x):0; e.head.rotation.y=v3Clamp(yaw,-1.1,1.1)*.8; }
