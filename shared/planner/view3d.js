// 🧊 3D view: the drill on a 3D rink (or field), with simple player figures, played by the same
// step timeline as the flat animation (anim.js fills G.frame; this file only draws it).
//
// three.js is not part of the one-file app: shared/vendor/three/three.min.js is loaded with
// import() the first time a coach taps 3D, and the service worker keeps a copy for offline use.
// The ice, its lines, logo and the drill's drawn lines are the flat SVG drawing itself
// (rinkMarkup + the lines layer), turned into a texture, so the 3D rink always matches the
// rink style and the lines on screen. The sport pack's SCENE3D (sport.js) gives the shape and
// sizes in drill units. A pack opts in by importing this file in main.js and adding a
// data-v="3d" button to #camSeg in app.html.
import { G } from './g.js';
import { ACT } from './actions.js';
import { buildTimeline } from './anim.js';
import { at, lineGeom } from './geometry.js';
import { svgImg } from './files.js';
import { TH, getView, objMarkup, rinkMarkup, stationMarkup } from 'sport/markup.js';
import { SCENE3D } from 'sport/sport.js';
import { innerLabel, linesLayer, rinkLayer, rosterOf, stage, teamColor } from './state.js';
import { $, textOn, toast } from './util.js';

/* ================= 3D view ================= */
const V3={on:false,T:null,dirty:true,raf:0,objs:new Map(),ghosts:[],sig:'',texSig:'',texBusy:false,head:new Map(),prev:new Map(),preset:'',goalEnd:0};
// Where the three.js file is: beside the built app it is ../shared/, beside src/app.html ../../shared/.
const v3Url=()=>new URL((/\/src\/app\.html$/.test(location.pathname)?'../../':'../')+'shared/vendor/three/three.min.js',location.href).href;
// Drill units (x right, y down the screen) to 3D (X right, Y up, Z toward the TV camera).
const v3X=x=>x-SCENE3D.w/2, v3Z=y=>y-SCENE3D.h/2;

function v3Css(){ if($('#v3css')) return; const s=document.createElement('style'); s.id='v3css'; s.textContent=`
#v3{position:absolute;inset:0;z-index:1;background:#16243a}#v3[hidden]{display:none}
#v3 canvas{display:block;width:100%;height:100%;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;outline:none}
#stage.v3d #board{visibility:hidden}#stage.v3d #capView,#stage.v3d #runNotes{z-index:3}
#v3bar{position:absolute;top:8px;left:8px;right:8px;display:flex;gap:6px;flex-wrap:wrap;pointer-events:none}
#v3bar button{pointer-events:auto;border:1px solid rgba(255,255,255,.35);background:rgba(15,23,42,.72);color:#fff;border-radius:16px;height:32px;padding:0 12px;font:700 13px -apple-system,Helvetica,Arial,sans-serif;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
#v3bar button.on{background:#fff;color:#0f172a;border-color:#fff}
#v3hint{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);background:rgba(15,23,42,.8);color:#fff;font:600 12.5px -apple-system,Helvetica,Arial,sans-serif;padding:6px 12px;border-radius:14px;max-width:calc(100% - 24px);text-align:center;pointer-events:none;transition:opacity .6s}
#v3hint.off{opacity:0}
@media (max-width:420px){#v3bar button{height:30px;padding:0 9px;font-size:12px}#v3hint{font-size:11.5px}}`;
  document.head.appendChild(s); }

/* ---- turning the 3D view on and off (the 3D button in the camera group, #camSeg) ---- */
const v3PrevCam=ACT.cam;
ACT.cam=b=>{ const was=G.cam; v3PrevCam(b); if(G.cam==='3d'&&was!=='3d') v3Enter(); else if(G.cam!=='3d'&&was==='3d') v3Exit(); }; // the loop also exits when Run practice sets G.cam
ACT.v3preset=b=>v3Preset(b.dataset.v,true);
async function v3Load(){
  if(V3.T) return V3.T;
  if(!V3.loading) V3.loading=import(v3Url()).catch(e=>{ V3.loading=null; throw e; });
  return V3.T=await V3.loading;
}
async function v3Enter(){
  v3Css(); let wrap=$('#v3');
  if(!wrap){ wrap=document.createElement('div'); wrap.id='v3'; wrap.innerHTML=`<div id="v3bar" role="group" aria-label="3D camera"><button data-act="v3preset" data-v="tv" title="From the stands, like on TV">📺 TV</button><button data-act="v3preset" data-v="end" title="From behind the net, down the length of the ${'rink'}">End</button><button data-act="v3preset" data-v="goalie" title="What the goalie sees. Tap again for the other net">🥅 Goalie</button><button data-act="v3preset" data-v="top" title="Straight down from above">Top</button><button data-act="v3preset" data-v="follow" title="Follow the puck, like a broadcast">🎥 Follow</button><button data-act="v3preset" data-v="hero" title="Low, right behind the puck carrier">Close</button></div><div id="v3hint">Drag to turn · pinch or scroll to zoom · two fingers to move</div>`; stage.prepend(wrap); }
  wrap.hidden=false; stage.classList.add('v3d'); V3.on=true;
  try{ await v3Load(); }
  catch(e){ v3Fail(location.protocol==='file:'?'The 3D view needs the app opened from the website, not from a file':'Could not load the 3D view. Check the internet connection and try again'); return; }
  if(G.cam!=='3d') return v3Exit();
  try{ v3Init(); }catch(e){ v3Fail('This device can’t show 3D (WebGL is off or not supported)'); return; }
  V3.sig=''; V3.texSig=''; V3.head.clear(); V3.prev.clear(); V3.preset='';
  v3Resize(); v3Sync(); v3Preset(v3DefaultPreset(),false);
  const h=$('#v3hint'); h.classList.remove('off'); clearTimeout(V3.hintT); V3.hintT=setTimeout(()=>h.classList.add('off'),4500);
  toast('3D view: press Play to watch the drill');
  cancelAnimationFrame(V3.raf); V3.raf=requestAnimationFrame(v3Tick);
}
function v3Fail(msg){ v3Exit(); if(G.cam==='3d') v3PrevCam({dataset:{v:'flat'}}); toast(msg); }
function v3Exit(){ V3.on=false; cancelAnimationFrame(V3.raf); const w=$('#v3'); if(w) w.hidden=true; stage.classList.remove('v3d'); }
function v3Tick(){
  if(G.cam!=='3d'){ v3Exit(); return; } // Flat, Long side, Short side or Run practice took over
  V3.raf=requestAnimationFrame(v3Tick);
  if(document.hidden||!V3.R) return;
  v3Sync(); v3CamStep(); v3Near();
  if(V3.dirty){ V3.dirty=false; V3.R.render(V3.scene,V3.cam); }
}

/* ---- renderer, lights, rink, boards and stands: made once ---- */
function v3Init(){
  if(V3.R) return; const T=V3.T, wrap=$('#v3');
  const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  R.setPixelRatio(Math.min(2,window.devicePixelRatio||1)); R.outputColorSpace=T.SRGBColorSpace;
  wrap.prepend(R.domElement); R.domElement.setAttribute('aria-label','3D view of the drill'); R.domElement.tabIndex=-1;
  R.domElement.addEventListener('webglcontextlost',e=>e.preventDefault());
  R.domElement.addEventListener('webglcontextrestored',()=>{ V3.dirty=true; });
  const scene=new T.Scene(); scene.background=new T.Color('#16243a'); scene.fog=new T.Fog('#16243a',420,900);
  const cam=new T.PerspectiveCamera(40,1,0.8,2000);
  scene.add(new T.HemisphereLight('#ffffff','#3b4a60',2.2));
  const sun=new T.DirectionalLight('#ffffff',1.6); sun.position.set(-60,140,90); scene.add(sun); V3.sun=sun;
  if(V3.hd){ R.shadowMap.enabled=true; R.shadowMap.type=2; sun.castShadow=true; const sc=sun.shadow.camera; sc.left=-120; sc.right=120; sc.top=80; sc.bottom=-80; sc.near=10; sc.far=400; sun.shadow.mapSize.set(4096,4096); sun.shadow.bias=-.0004; sun.position.set(-40,160,60); }
  V3.R=R; V3.scene=scene; V3.cam=cam; V3.mats={};
  // The floor around the rink, the ice (its texture is the flat drawing) and the walls.
  const W=SCENE3D.w, H=SCENE3D.h;
  const floor=new T.Mesh(new T.PlaneGeometry(2400,2400),new T.MeshLambertMaterial({color:'#2a3547'})); floor.rotation.x=-Math.PI/2; floor.position.y=-.05; scene.add(floor);
  V3.texCv=document.createElement('canvas'); V3.tex=new T.CanvasTexture(V3.texCv); V3.tex.colorSpace=T.SRGBColorSpace; V3.tex.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
  V3.ice=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshPhongMaterial({map:V3.tex,shininess:70,specular:'#2a3340'})); V3.ice.rotation.x=-Math.PI/2; V3.ice.receiveShadow=true; scene.add(V3.ice);
  const C=SCENE3D.corner||0;
  if(SCENE3D.boards){ const ring=(o,i,y0,y1,mat)=>{ const s=v3RR(-o,-o,W+o,H+o,C?C+o:0), hole=v3RR(-i,-i,W+i,H+i,C?C+i:0,true); s.holes.push(hole);
      const g=new T.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false,curveSegments:24}); const m=new T.Mesh(g,mat); m.rotation.x=-Math.PI/2; m.position.y=y0; scene.add(m); return m; };
    const B=SCENE3D.boards;
    ring(.6,0,0,B,new T.MeshLambertMaterial({color:'#f8fafc'}));
    ring(-.03,-.08,0,.85,new T.MeshLambertMaterial({color:SCENE3D.kick||'#f2c94c'}));
    ring(1.0,-.05,B,B+.3,new T.MeshLambertMaterial({color:'#cbd5e1'}));
    if(SCENE3D.glass) ring(.2,.05,B+.3,B+.3+SCENE3D.glass,new T.MeshBasicMaterial({color:'#cfeaf7',transparent:true,opacity:V3.hd?.05:.16,depthWrite:false,side:T.DoubleSide}));
    // Rows of seats: stepped rings that climb away from the boards.
    const seat=['#334a6b','#2d4261','#283a56','#22324b'], crowd=V3.hd?v3Crowd():null;
    if(crowd){ const face=v3Crowd(11,true); for(let k=0;k<9;k++) ring(12+k*6,6+k*6,0,3+k*4.4,[crowd,face]); }
    else for(let k=0;k<4;k++) ring(14+k*9,5+k*9,0,2+k*4.2,new T.MeshLambertMaterial({color:seat[k]}));
  }
  const cv=R.domElement; V3.ptr=new Map();
  cv.addEventListener('pointerdown',v3Down); cv.addEventListener('pointermove',v3Move); cv.addEventListener('pointerup',v3Up); cv.addEventListener('pointercancel',v3Up);
  cv.addEventListener('wheel',e=>{ e.preventDefault(); V3.tw=null; V3.ctl.r=v3Clamp(V3.ctl.r*Math.exp(e.deltaY*(e.ctrlKey?.01:.0015)),6,700); V3.dirty=true; },{passive:false});
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('dblclick',()=>v3Preset(V3.preset||v3DefaultPreset(),true));
  new ResizeObserver(()=>{ if(V3.on) v3Resize(); }).observe(stage);
  // Redraw the ice when the flat rink or its lines change (another step, rink style, other drill).
  const mo=new MutationObserver(()=>{ V3.texDirty=true; }); mo.observe(rinkLayer,{childList:true}); mo.observe(linesLayer,{childList:true});
}
// A rounded rectangle in drill units as a three.js Shape (or Path for a hole), already in the
// shape-plane coordinates that, after rotation.x=-90°, land on X and Z.
function v3RR(x0,y0,x1,y1,r,hole){ const T=V3.T, s=hole?new T.Path():new T.Shape(), X=v3X, Y=y=>-v3Z(y);
  r=Math.max(0,Math.min(r,(x1-x0)/2,(y1-y0)/2));
  s.moveTo(X(x0+r),Y(y0)); s.lineTo(X(x1-r),Y(y0)); if(r) s.quadraticCurveTo(X(x1),Y(y0),X(x1),Y(y0+r));
  s.lineTo(X(x1),Y(y1-r)); if(r) s.quadraticCurveTo(X(x1),Y(y1),X(x1-r),Y(y1));
  s.lineTo(X(x0+r),Y(y1)); if(r) s.quadraticCurveTo(X(x0),Y(y1),X(x0),Y(y1-r));
  s.lineTo(X(x0),Y(y0+r)); if(r) s.quadraticCurveTo(X(x0),Y(y0),X(x0+r),Y(y0));
  return s; }
// Fans in the seats: a repeating texture of people in team and other colors (texture units are feet).
function v3Crowd(tile=14,basic){ const T=V3.T, cv=document.createElement('canvas'); cv.width=cv.height=256; const x=cv.getContext('2d'); x.fillStyle='#1b2436'; x.fillRect(0,0,256,256);
  const cols=[teamColor('A'),teamColor('A'),teamColor('B'),'#f8fafc','#94a3b8','#0f172a','#facc15','#475569',teamColor('A')], skin=['#f1c7a3','#d9a47a','#a8754f','#7a4e30'];
  let seed=7; const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  for(let r=0;r<11;r++) for(let c=0;c<11;c++){ if(rnd()<.12) continue; const px=c*23.3+rnd()*4, py=r*23.3+rnd()*3; x.fillStyle=cols[Math.floor(rnd()*cols.length)]; x.beginPath(); x.roundRect?x.roundRect(px+2,py+9,17,13,5):x.rect(px+2,py+9,17,13); x.fill(); x.fillStyle=skin[Math.floor(rnd()*4)]; x.beginPath(); x.arc(px+10.5,py+6,4.6,0,7); x.fill(); }
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.wrapS=t.wrapT=1000; t.repeat.set(1/tile,1/tile); t.anisotropy=8; return basic?new T.MeshBasicMaterial({map:t,color:'#8f9bb0',side:T.DoubleSide}):new T.MeshLambertMaterial({map:t}); }
const v3Clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function v3Resize(){ if(!V3.R) return; const r=stage.getBoundingClientRect(); if(!r.width||!r.height) return;
  V3.R.setSize(r.width,r.height,false); V3.cam.aspect=r.width/r.height; V3.cam.updateProjectionMatrix(); V3.vh=r.height; v3LabelScale(); V3.dirty=true; }

/* ---- the ice texture: the flat rink drawing, its stations and the drill's lines ---- */
async function v3Texture(){
  const T=TH(), E={x:-6,y:T.benches?-10:-6,w:SCENE3D.w+12,h:SCENE3D.h+(T.benches?20:12)};
  const words=G.drill.objects.filter(o=>o.type==='text'||o.type==='number').map(o=>objMarkup(o,o.x,o.y,{noId:1})).join('');
  const inner=rinkMarkup('v3',false,0)+stationMarkup(G.drill,0)+linesLayer.innerHTML+words;
  const sig=E.y+'|'+inner; if(V3.texBusy){ V3.texDirty=true; return; } if(sig===V3.texSig) return; V3.texBusy=true; V3.texSig=sig;
  const max=Math.min(V3.R.capabilities.maxTextureSize,innerWidth>900?3072:2048), W=max, H=Math.round(max*E.h/E.w);
  const floor='#2a3547', svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${E.x} ${E.y} ${E.w} ${E.h}" width="${W}" height="${H}"><rect x="${E.x}" y="${E.y}" width="${E.w}" height="${E.h}" fill="${floor}"/>${inner}</svg>`;
  try{ const img=await svgImg(svg), cv=V3.texCv; cv.width=W; cv.height=H; const g=cv.getContext('2d'); g.drawImage(img,0,0,W,H);
    V3.tex.dispose(); V3.tex.needsUpdate=true; V3.ice.scale.set(E.w,E.h,1); V3.ice.position.set(v3X(E.x+E.w/2),0,v3Z(E.y+E.h/2)); V3.dirty=true; }
  catch(e){}
  V3.texBusy=false; if(V3.texSig!==sig) V3.texDirty=true;
}

/* ---- the drill's things: made again when the drill, its players or the settings change ---- */
function v3Mat(c,kind){ const k=(kind||'l')+c; if(!V3.mats[k]){ const T=V3.T; V3.mats[k]=kind==='b'?new T.MeshBasicMaterial({color:c,transparent:true,opacity:.28,depthWrite:false}):new T.MeshLambertMaterial({color:c}); } return V3.mats[k]; }
function v3Box(w,h,d,c,x=0,y=0,z=0){ const m=new V3.T.Mesh(new V3.T.BoxGeometry(w,h,d),v3Mat(c)); m.position.set(x,y,z); return m; }
function v3Cyl(r1,r2,h,c,seg=14){ return new V3.T.Mesh(new V3.T.CylinderGeometry(r1,r2,h,seg),v3Mat(c)); }
// A cylinder from point a to point b (sticks, net posts).
function v3Rod(a,b,r,c){ const T=V3.T, A=new T.Vector3(...a), B=new T.Vector3(...b), m=v3Cyl(r,r,A.distanceTo(B),c,8);
  m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize()); return m; }
function v3Shadow(r){ const T=V3.T, m=new T.Mesh(new T.CircleGeometry(r,20),v3Mat('#000000','b')); m.rotation.x=-Math.PI/2; m.position.y=.04; m.renderOrder=1; return m; }
// A player, goalie or coach, standing on the ice and facing +X (the way the drill's lines point).
function v3Figure(o){
  const T=V3.T, g=new T.Group(), off=o.type==='ref'||o.type==='linesman', coach=o.type==='coach'||off, goalie=!coach&&o.role==='G';
  const jersey=off?OFF_JERSEY:coach?(o.color||'#334155'):(o.color||teamColor(o.team)), pants=coach?'#1f2937':'#111827', helmet=coach?'#e2e8f0':'#0f172a', skin='#e8b98f';
  const body=new T.Group(); g.add(body); g.add(v3Shadow(goalie?2:1.5));
  const legs=[]; for(const z of [-.36,.36]){ const leg=new T.Group(); leg.position.set(0,2.6,z);
    leg.add(v3Box(goalie?.9:.42,2.4,goalie?.75:.42,goalie?'#f8fafc':pants,0,-1.2,0)); leg.add(v3Box(1.05,.28,.34,'#0b0f17',.15,-2.45,0)); g.add(leg); legs.push(leg); }
  const up=new T.Group(); up.position.y=2.6; body.add(up);
  const torso=v3Cyl(goalie?1.0:.78,goalie?.86:.64,2.1,jersey); torso.position.y=1.05; up.add(torso);
  const sh=new T.Mesh(new T.SphereGeometry(goalie?1.05:.84,16,10),v3Mat(jersey)); sh.scale.set(.85,.5,1.1); sh.position.y=2.05; up.add(sh);
  const head=new T.Mesh(new T.SphereGeometry(.44,16,12),v3Mat(skin)); head.position.y=2.75; up.add(head);
  const hel=new T.Mesh(new T.SphereGeometry(.48,16,10,0,Math.PI*2,0,Math.PI*.55),v3Mat(helmet)); hel.position.y=2.8; up.add(hel);
  if(!coach){ const cage=v3Box(.08,.5,.6,goalie?'#f8fafc':'#cbd5e1',.43,2.68,0); up.add(cage); }
  // Arms reach forward to the stick held low on the right.
  up.add(v3Rod([0,1.95,-.85],[.95,1.05,-.45],.17,jersey)); up.add(v3Rod([0,1.95,.85],[1.05,1.15,.4],.17,jersey));
  if(goalie){ up.add(v3Box(.35,.95,.75,'#f8fafc',1.05,1.1,-.55)); up.add(v3Box(.6,.6,.6,'#f8fafc',1.0,1.2,.6)); }
  const stick=new T.Group(); const sc=coach?'#94a3b8':'#c08a4b';
  if(goalie){ stick.add(v3Rod([1.05,1.0,-.4],[1.6,-2.3,-.2],.08,sc)); stick.add(v3Box(.2,.3,1.6,sc,1.65,-2.45,.4)); }
  else { stick.add(v3Rod([1.05,1.1,.4],[2.6,-2.45,1.0],.07,sc)); stick.add(v3Box(.95,.28,.09,'#0b0f17',2.95,-2.45,1.05)); }
  if(!off) up.add(stick);
  // Officials: black-and-white stripes, and the referee's orange armband on each arm.
  if(off){ const sm=v3StripeMat(); up.traverse(m=>{ if(m.material===V3.mats['l'+OFF_JERSEY]) m.material=sm; });
    if(o.type==='ref') for(const [a,b] of [[[0,1.95,-.85],[.95,1.05,-.45]],[[0,1.95,.85],[1.05,1.15,.4]]]){ const L=(f)=>a.map((v,i)=>v+(b[i]-v)*f); up.add(v3Rod(L(.25),L(.45),.21,'#f97316')); } }
  // The label above the head: role and number (F1, D2, G), or the jersey number, like the flat view.
  const S=v3Size(), lab=v3Label(off?(o.type==='ref'?'REF':'LINES'):innerLabel(o),off?'#111827':jersey,1/S); lab.position.y=7.4; g.add(lab); g.scale.setScalar(S);
  if(goalie){ up.rotation.z=-.15; up.position.y=2.2; for(const l of legs){ l.position.y=2.4; l.scale.y=.92; } }
  else up.rotation.z=coach?0:-.28; // skaters lean forward
  return {g,legs,up,lean:up.rotation.z,goalie,coach,lab};
}
const OFF_JERSEY='#fafafb';
function v3StripeMat(){ if(!V3.stripeMat){ const T=V3.T, cv=document.createElement('canvas'); cv.width=64; cv.height=8; const x=cv.getContext('2d'); x.fillStyle='#f8fafc'; x.fillRect(0,0,64,8); x.fillStyle='#111827'; for(let i=0;i<64;i+=16) x.fillRect(i,0,8,8);
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.wrapS=t.wrapT=1000; t.repeat.set(2,1); V3.stripeMat=new T.MeshLambertMaterial({map:t}); } return V3.stripeMat; }
// Detailed skater (level 2 look): numbered jersey with stripes, pants, socks, gloves, helmet and
// visor, skates with blades and a taped stick. Built from three.js shapes (no model files) with
// hip and knee joints, so pose() can play a skating stride. Faces +X; the stick is on the right (+Z).
function v3Jersey(color,num,stripe){ const T=V3.T, cv=document.createElement('canvas'); cv.width=512; cv.height=256; const x=cv.getContext('2d');
  x.fillStyle=color; x.fillRect(0,0,512,256); x.fillStyle=stripe; x.fillRect(0,206,512,16); x.fillRect(0,230,512,8); x.fillRect(0,6,512,10);
  x.font='900 120px "Arial Black",Impact,Helvetica,Arial,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineWidth=10; x.strokeStyle=stripe; x.fillStyle=textOn(color)==='#fff'?'#ffffff':'#0f172a';
  for(const u of [384]){ x.strokeText(num,u,112); x.fillText(num,u,112); }
  x.font='900 46px "Arial Black",Impact,Helvetica,Arial,sans-serif'; x.lineWidth=6; for(const u of [128]){ x.strokeText(num,u,100); x.fillText(num,u,100); }
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; return new T.MeshLambertMaterial({map:t}); }
function v3Std(c,rough=.6,metal=0){ const k='s'+c+rough+metal; if(!V3.mats[k]) V3.mats[k]=new V3.T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal}); return V3.mats[k]; }
function v3Part(geo,mat,x=0,y=0,z=0){ const m=new V3.T.Mesh(geo,mat); m.position.set(x,y,z); m.castShadow=true; return m; }
// An official's jersey: black and white vertical stripes, with a number on a white back patch.
function v3OffJersey(num){ const T=V3.T, cv=document.createElement('canvas'); cv.width=512; cv.height=256; const x=cv.getContext('2d');
  x.fillStyle='#f8fafc'; x.fillRect(0,0,512,256); x.fillStyle='#111827'; for(let i=0;i<512;i+=32) x.fillRect(i,0,16,256); x.fillRect(0,0,512,12);
  if(num){ x.fillStyle='#f8fafc'; x.fillRect(320,50,128,110); x.font='900 90px "Arial Black",Impact,Helvetica,Arial,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#111827'; x.fillText(num,384,108); }
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; return new T.MeshLambertMaterial({map:t}); }
function v3FigureHD(o){
  const T=V3.T, g=new T.Group(), off=o.type==='ref'||o.type==='linesman', coach=o.type==='coach'||off, goalie=!coach&&o.role==='G';
  const jersey=off?'#f8fafc':coach?(o.color||'#334155'):(o.color||teamColor(o.team)), dark=textOn(jersey)==='#fff', stripe=off?'#111827':dark?'#ffffff':'#0f172a';
  const r=rosterOf(o), num=String(r&&r.num?r.num:(o.num?((o.role==='D'?2:o.role==='G'?30:10)+o.num*7)%99||9:coach?'':'9'));
  const J=off?v3OffJersey(o.num?String(o.num*11+(o.type==='ref'?4:50)):''):v3Jersey(jersey,num,stripe), pantsM=v3Std('#121826',.7), white=v3Std('#f8fafc',.6), glove=v3Std(off?'#111827':dark?'#111827':jersey,.6), sock=off?pantsM:v3Std(jersey,.7), helm=v3Std(off?'#111827':coach?'#e2e8f0':(dark?jersey:'#0f172a'),.35), skin=v3Std('#e3b38c',.8), boot=v3Std('#0b0f17',.4), blade=v3Std('#cbd5e1',.25,.9);
  const root=new T.Group(); g.add(root);
  // Legs: hip → knee → ankle, each a group so the stride can bend them.
  const legs=[]; for(const s of [-1,1]){ const hip=new T.Group(); hip.position.set(0,2.75,s*.42); root.add(hip);
    hip.add(v3Part(new T.CylinderGeometry(.36,.3,1.05,14),pantsM,0,-.5,0));
    const knee=new T.Group(); knee.position.y=-1.05; hip.add(knee);
    knee.add(v3Part(new T.CylinderGeometry(.24,.2,1.15,12),goalie?white:sock,0,-.55,0));
    if(!goalie) knee.add(v3Part(new T.CylinderGeometry(.245,.245,.14,12),v3Std(stripe,.7),0,-.35,0));
    if(goalie) knee.add(v3Part(new T.BoxGeometry(.75,1.6,.62),white,.22,-.5,0));
    const ank=new T.Group(); ank.position.y=-1.2; knee.add(ank);
    ank.add(v3Part(new T.BoxGeometry(.95,.42,.36),boot,.15,.05,0)); ank.add(v3Part(new T.BoxGeometry(1.15,.12,.05),blade,.12,-.22,0));
    legs.push({hip,knee,ank,s}); }
  // Pants (breezers) and the jersey with its number on the back and shoulders.
  const torso=new T.Group(); torso.position.y=2.85; root.add(torso);
  torso.add(v3Part(new T.CylinderGeometry(.74,.6,.62,18),pantsM,0,.1,0));
  torso.add(v3Part(new T.CylinderGeometry(.08,.08,.86,6),v3Std(jersey,.7),0,0,.78)); torso.add(v3Part(new T.CylinderGeometry(.08,.08,.86,6),v3Std(jersey,.7),0,0,-.78));
  const chest=new T.Group(); chest.position.y=.4; torso.add(chest);
  const jm=v3Part(new T.CylinderGeometry(goalie?1.08:.95,.82,1.75,24,1,true),J,0,.95,0); chest.add(jm);
  chest.add(v3Part(new T.CylinderGeometry(.82,.82,.02,24),v3Std(jersey,.7),0,.08,0));
  const sh=v3Part(new T.SphereGeometry(goalie?1.05:.95,22,12,0,Math.PI*2,0,Math.PI/2),v3Std(jersey,.7),0,1.8,0); sh.scale.set(.7,.3,.98); sh.position.y=1.72; chest.add(sh);
  // Head: face, helmet, visor.
  const head=new T.Group(); head.position.set(.16,2.5,0); chest.add(head);
  head.add(v3Part(new T.CylinderGeometry(.18,.2,.3,10),skin,0,-.05,0));
  head.add(v3Part(new T.SphereGeometry(.4,18,14),skin,0,.3,0));
  const hel=v3Part(new T.SphereGeometry(.45,22,14,0,Math.PI*2,0,Math.PI*.58),helm,-.04,.36,0); head.add(hel);
  if(!coach||off){ const vis=new T.Mesh(new T.CylinderGeometry(.47,.47,.2,20,1,true,-Math.PI*.32,Math.PI*.64),new T.MeshStandardMaterial({color:'#0b1220',roughness:.05,metalness:.4,transparent:true,opacity:.28,side:T.DoubleSide})); vis.scale.y=.8; vis.position.set(-.02,.36,0); vis.rotation.y=Math.PI/2; head.add(vis); }
  if(goalie){ const cage=v3Part(new T.SphereGeometry(.47,14,10,-Math.PI*.45,Math.PI*.9,Math.PI*.3,Math.PI*.45),new T.MeshStandardMaterial({color:'#e5e7eb',wireframe:true}),0,.32,0); cage.rotation.y=Math.PI/2; head.add(cage); }
  // Arms reach down to the stick: top hand (left) at the hip, bottom hand (right) lower and forward.
  const arm=(sz,hand)=>{ const a=new T.Group(); const sp=new T.Vector3(.05,1.55,sz*.95), hd=new T.Vector3(...hand), el=sp.clone().lerp(hd,.5).add(new T.Vector3(-.25,.1,sz*.25));
    const sl=off?v3StripeMat():v3Std(jersey,.7); a.add(v3RodM(sp,el,.21,sl)); a.add(v3RodM(el,hd,.19,sl)); a.add(v3Part(new T.SphereGeometry(.22,10,8),off?v3Std('#111827',.7):v3Std(stripe,.7),el.x,el.y,el.z));
    if(o.type==='ref'){ const band=v3RodM(sp.clone().lerp(el,.45),sp.clone().lerp(el,.75),.235,v3Std('#f97316',.6)); a.add(band); }
    const gl=v3Part(new T.BoxGeometry(.42,.36,.36),glove,hd.x,hd.y,hd.z); a.add(gl); return a; };
  const top=off?[.25,.35,-.75]:goalie?[1.0,.75,-.75]:[.55,.75,-.2], bot=off?[.25,.35,.75]:goalie?[1.05,.6,.75]:[1.35,.15,.55];
  chest.add(arm(-1,top)); chest.add(arm(1,bot));
  // The stick: black shaft, blade on the ice in front and to the right, white tape.
  const stick=new T.Group(); chest.add(stick); stick.position.set(0,0,0);
  if(off){} else if(goalie){ chest.add(v3Part(new T.BoxGeometry(.18,1.0,.85),v3Std('#f8fafc',.6),1.15,.6,-.85)); stick.add(v3RodM(new T.Vector3(1.05,.6,.75),new T.Vector3(1.9,-3.05,.4),.07,v3Std('#111827',.4))); stick.add(v3Part(new T.BoxGeometry(.25,.32,1.7),v3Std('#111827',.4),1.95,-3.08,.0)); }
  else { const a=new T.Vector3(.4,1.0,-.25), b=new T.Vector3(2.55,-3.12,.95); stick.add(v3RodM(a,b,.065,v3Std('#111827',.35))); stick.add(v3RodM(a,a.clone().lerp(b,.07),.075,white));
    const bl=v3Part(new T.BoxGeometry(1.05,.26,.07),white,3.05,-3.13,1.02); bl.rotation.y=-.12; stick.add(bl); }
  const S=1.1*Math.max(.7,+G.settings.size||1), lab=v3Label(off?(o.type==='ref'?'REF':'LINES'):innerLabel(o),off?'#111827':jersey,1/S); lab.position.y=6.4; g.add(lab); g.scale.setScalar(S);
  const lean=coach?.12:goalie?.35:.55;
  // Pose for a phase of the stride (radians) and whether the player is moving.
  const pose=(ph,moving)=>{ const amt=moving&&!goalie?1:0;
    root.position.y=goalie?-.55:coach?0:-.45-.08*amt*Math.abs(Math.sin(ph));
    torso.rotation.z=-lean; chest.rotation.z=-lean*.35; head.rotation.z=lean*.9;
    torso.rotation.x=.08*amt*Math.sin(ph); chest.rotation.y=.12*amt*Math.sin(ph);
    for(const L of legs){ const p=Math.sin(ph+(L.s>0?Math.PI:0)), push=Math.max(0,p);
      L.hip.rotation.z=(goalie?.35:coach?0:.55)+(.25*p)*amt; L.hip.rotation.x=-L.s*(.08+.38*push*amt)+(goalie?-L.s*.35:0);
      L.knee.rotation.z=-(goalie?.9:coach?.05:.95)-(.35*(1-push))*amt; L.ank.rotation.z=(goalie?.55:coach?.05:.4)+.1*amt; }
  };
  pose(0,false);
  return {g,legs:[],pose,goalie,coach,lab};
}
function v3RodM(A,B,r,mat){ const T=V3.T, m=new T.Mesh(new T.CylinderGeometry(r,r,A.distanceTo(B),10),mat); m.castShadow=true; m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize()); return m; }

const v3Size=()=>1.25*Math.max(.7,+G.settings.size||1);
function v3Label(text,bg,inv=1){ const T=V3.T, cv=document.createElement('canvas'), x=cv.getContext('2d'), fs=44; x.font=`800 ${fs}px -apple-system,Helvetica,Arial,sans-serif`;
  const w=Math.max(64,Math.ceil(x.measureText(text).width)+34); cv.width=w; cv.height=64;
  x.font=`800 ${fs}px -apple-system,Helvetica,Arial,sans-serif`; x.fillStyle=bg; x.strokeStyle='rgba(255,255,255,.95)'; x.lineWidth=5;
  x.beginPath(); x.roundRect?x.roundRect(3,3,w-6,58,26):x.rect(3,3,w-6,58); x.fill(); x.stroke();
  x.fillStyle=textOn(bg); x.textAlign='center'; x.textBaseline='middle'; x.fillText(text,w/2,34);
  const tex=new T.CanvasTexture(cv); tex.colorSpace=T.SRGBColorSpace; const sp=new T.Sprite(new T.SpriteMaterial({map:tex,sizeAttenuation:false,depthTest:false,transparent:true}));
  sp.renderOrder=10; sp.userData.aspect=w/64; sp.userData.inv=inv; v3LabelOne(sp); return sp; }
// Labels keep the same size on screen (about 20 px tall) however far the camera is.
function v3LabelOne(sp){ const P=1/Math.tan(V3.cam.fov*Math.PI/360), h=Math.max(16,Math.min(22,(V3.vh||600)/28)), s=(2*h/(V3.vh||600))/P*sp.userData.inv; sp.scale.set(s*sp.userData.aspect,s,1); }
function v3LabelScale(){ for(const e of V3.objs.values()) if(e.lab) v3LabelOne(e.lab); }
function v3Puck(){ const m=v3Cyl(V3.hd?.32:.5,V3.hd?.32:.5,V3.hd?.18:.28,'#0b0f17',18); m.position.y=V3.hd?.09:.14; m.castShadow=!!V3.hd; const g=new V3.T.Group(); g.add(m); return g; }
// A hockey net (or a goal, from SCENE3D.goal), opening facing +X: posts and crossbar in front,
// netting going back and down.
function v3Net(scale=1){ const T=V3.T, n=SCENE3D.goal||{w:6,h:4,d:3.4,color:'#c8102e'}, g=new T.Group(), hw=n.w/2, H=n.h, D=n.d, top=D*.42, c=n.color||'#c8102e';
  if(!V3.netMat){ const cv=document.createElement('canvas'); cv.width=cv.height=64; const x=cv.getContext('2d'); x.strokeStyle='#ffffff'; x.lineWidth=3; for(let i=0;i<=64;i+=8){ x.beginPath(); x.moveTo(i,0); x.lineTo(i,64); x.moveTo(0,i); x.lineTo(64,i); x.stroke(); }
    const t=new T.CanvasTexture(cv); t.wrapS=t.wrapT=1000; t.repeat.set(.75,.75); /* 1000 = RepeatWrapping; texture coordinates are in feet */ V3.netMat=new T.MeshLambertMaterial({map:t,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false,alphaTest:.05}); V3.netMat.color.set('#f1f5f9'); }
  const side=new T.Shape(); side.moveTo(0,0); side.lineTo(-D,0); side.lineTo(-D,H*.25); side.lineTo(-top,H); side.lineTo(0,H); side.closePath();
  for(const z of [-hw,hw]){ const m=new T.Mesh(new T.ShapeGeometry(side),V3.netMat); m.position.z=z; g.add(m); }
  // A flat panel of netting from (x0,y0) to (x1,y1) in the net's side view, as wide as the net.
  const panel=(x0,y0,x1,y1)=>{ const L=Math.hypot(x1-x0,y1-y0), m=new T.Mesh(v3UvFeet(new T.PlaneGeometry(L,n.w),L,n.w),V3.netMat); m.position.set((x0+x1)/2,(y0+y1)/2,0); m.rotation.set(Math.PI/2,0,Math.atan2(y1-y0,x1-x0),'ZYX'); return m; };
  g.add(panel(0,H,-top,H)); g.add(panel(-top,H,-D,H*.25)); g.add(panel(-D,H*.25,-D,0));
  g.add(v3Rod([0,0,-hw],[0,H,-hw],.14,c)); g.add(v3Rod([0,0,hw],[0,H,hw],.14,c)); g.add(v3Rod([0,H,-hw],[0,H,hw],.14,c));
  g.add(v3Rod([0,.08,-hw],[-D,.08,-hw*.85],.1,'#e2e8f0')); g.add(v3Rod([0,.08,hw],[-D,.08,hw*.85],.1,'#e2e8f0')); g.add(v3Rod([-D,.08,-hw*.85],[-D,.08,hw*.85],.1,'#e2e8f0'));
  g.scale.setScalar(scale); return g; }
// Plane texture coordinates in feet, like ShapeGeometry's, so the net's mesh is the same size everywhere.
function v3UvFeet(g,w,h){ const uv=g.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*w,uv.getY(i)*h); return g; }
function v3Resurfacer(o){ const T=V3.T, g=new T.Group(), st=o.style||'classic', cab=o.color||(st==='trail'?'#16a34a':st==='stripe'?teamColor('A'):'#1d4ed8');
  g.add(v3Shadow(5.5)); g.add(v3Box(12.6,3.6,7.2,'#f8fafc',.2,2.5,0)); g.add(v3Box(12.7,.7,7.3,cab,.2,1.4,0));
  g.add(v3Box(3.6,3.6,4.6,cab,4.3,5.6,0)); g.add(v3Box(1.6,1.1,7.8,'#475569',-6.8,.6,0));
  for(const [x,z] of [[4.8,3.6],[4.8,-3.6],[-3.6,3.6],[-3.6,-3.6]]){ const w=v3Cyl(.95,.95,.6,'#111827',16); w.rotation.x=Math.PI/2; w.position.set(x,.95,z); g.add(w); }
  return {g}; }
function v3Thing(o){ const T=V3.T;
  if(o.type==='player'||o.type==='coach'||o.type==='ref'||o.type==='linesman') return V3.hd?v3FigureHD(o):v3Figure(o);
  if(o.type==='puck') return {g:v3Puck()};
  if(o.type==='pucks'){ const g=new T.Group(); for(const [a,b] of [[0,0],[1.6,.4],[-1.5,.6],[.5,1.7],[-.6,-1.6],[1.2,-1.3],[-1.6,-.9]]){ const p=v3Puck(); p.scale.setScalar(.8); p.position.set(a,0,b); g.add(p); } return {g}; }
  if(o.type==='cone'){ const g=new T.Group(), m=new T.Mesh(new T.ConeGeometry(.75,1.7,18),v3Mat(o.color||'#f97316')); m.position.y=.85; g.add(m); g.add(v3Box(1.6,.12,1.6,o.color||'#f97316',0,.06,0)); return {g}; }
  if(o.type==='tire'){ const g=new T.Group(), m=new T.Mesh(new T.TorusGeometry(1.8,.6,10,24),v3Mat(o.color||'#1f2937')); m.rotation.x=Math.PI/2; m.position.y=.6; g.add(m); return {g}; }
  if(o.type==='stick'){ const g=new T.Group(); g.add(v3Box(6.6,.12,.18,o.color||'#92400e',-.7,.08,0)); g.add(v3Box(1.6,.14,.4,'#111827',3.2,.08,.25)); return {g}; }
  if(o.type==='bumper'){ const g=new T.Group(); g.add(v3Box(6,1.1,2,o.color||'#facc15',0,.55,0)); return {g}; }
  if(o.type==='net') return {g:v3Net(o.scale||1)};
  if(o.type==='resurfacer') return v3Resurfacer(o);
  return null; // text and numbers are drawn on the ice
}
function v3Rebuild(){
  const T=V3.T; if(V3.group) V3.scene.remove(V3.group); for(const e of V3.objs.values()) e.g.traverse(m=>{ if(m.geometry) m.geometry.dispose(); });
  V3.objs.clear(); V3.ghosts=[]; const grp=new T.Group(); V3.group=grp; V3.scene.add(grp);
  if(G.drill.nets!==false) for(const n of SCENE3D.nets||[]){ const m=v3Net(1); m.position.set(v3X(n.x),0,v3Z(n.y)); m.rotation.y=-(n.rot||0)*Math.PI/180; grp.add(m); }
  for(const o of G.drill.objects){ const e=v3Thing(o); if(!e) continue; e.o=o; grp.add(e.g); V3.objs.set(o.id,e);
    if(o.type==='net'||o.type==='stick'||o.type==='bumper'||o.type==='tire'){ e.g.position.set(v3X(o.x),0,v3Z(o.y)); e.g.rotation.y=-(o.rot||0)*Math.PI/180; } }
  // Ring under whoever has the puck, like the glow in the flat view.
  V3.hlMat=V3.hlMat||new T.MeshBasicMaterial({color:'#facc15',transparent:true,opacity:.8,depthWrite:false});
  for(const e of V3.objs.values()) if(e.legs){ const r=new T.Mesh(new T.RingGeometry(1.7,2.3,28),V3.hlMat); r.rotation.x=-Math.PI/2; r.position.y=.06; r.renderOrder=2; r.visible=false; e.g.add(r); e.ring=r; }
  // Which way each player faces before anything moves: along their first line, else toward the far end.
  V3.face=new Map(); try{ for(const st of buildTimeline()) for(const tr of st.tracks) if(tr.actor&&!V3.face.has(tr.actor)){ const p=at(tr.S,Math.min(2,tr.S.len)); let a=Math.atan2(p.ty,p.tx); if(tr.l.kind==='back') a+=Math.PI; V3.face.set(tr.actor,a); } }catch(e){}
  V3.head.clear(); V3.prev.clear(); V3.lastF=undefined; V3.dirty=true;
}
function v3Ghost(i,puck){ let e=V3.ghosts[i]; if(e&&e.puck!==puck){ V3.group.remove(e.g); e=null; }
  if(!e){ const T=V3.T, g=puck?v3Puck():new T.Group(); if(!puck){ const m=new T.Mesh(new T.RingGeometry(1.8,2.3,28),new T.MeshBasicMaterial({color:'#e2e8f0',transparent:true,opacity:.75,depthWrite:false})); m.rotation.x=-Math.PI/2; m.position.y=.06; g.add(m); }
    e={g,puck}; V3.ghosts[i]=e; V3.group.add(g); } e.g.visible=true; return e; }

/* ---- each frame: put everything where the flat animation has it ---- */
const v3Ang=(a,b,k)=>{ let d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; return a+d*k; };
function v3Sync(){
  const o2=G.drill.objects, sig=G.drill.id+'|'+(G.drill.nets!==false)+'|'+JSON.stringify(G.settings.teams)+G.settings.size+G.settings.labelMode+'|'+o2.map(o=>[o.id,o.type,o.x,o.y,o.team,o.role,o.num,o.color,o.rot,o.scale,o.style,o.rid,o.text,o.n].join(',')).join(';')+'|'+G.drill.lines.length;
  if(sig!==V3.sig){ V3.sig=sig; V3.texDirty=true; v3Rebuild(); }
  if(V3.texDirty){ V3.texDirty=false; v3Texture(); }
  const F=G.A?G.frame:null; if(F===V3.lastF&&!V3.moving) return; V3.lastF=F; V3.dirty=true; V3.moving=false;
  const st=G.A&&G.A.steps[G.A.si], kind=new Map(), lift=new Map(), gk=[];
  if(st){ const t=Math.max(0,G.A.t); for(const tr of st.tracks){ const f=Math.min(1,Math.max(0,(t-(tr.delay||0))/(tr.move||tr.dur)));
    if(tr.actor) kind.set(tr.actor,tr.l.kind); else gk.push(tr.l.kind);
    if(tr.l.kind==='carry'&&!tr.puck) gk.push('puck');
    if(tr.l.kind==='shot'&&f>0&&f<1) lift.set(tr.actor||'g'+(gk.length-1),2.4*Math.sin(Math.PI*f*.8)); } }
  for(const e of V3.objs.values()){ const o=e.o; if(!e.legs&&o.type!=='puck'&&o.type!=='pucks'&&o.type!=='cone'&&o.type!=='resurfacer') continue;
    const p=(F&&F.pos[o.id])||o; e.g.position.set(v3X(p.x),lift.get(o.id)||0,v3Z(p.y));
    if(o.type==='resurfacer'){ e.g.rotation.y=-((p.rot??o.rot)||0)*Math.PI/180; continue; }
    if(!e.legs) continue;
    const q=V3.prev.get(o.id); let h=V3.head.get(o.id); if(h===undefined) h=V3.face.has(o.id)?V3.face.get(o.id):(o.role==='G'?(o.x>SCENE3D.w/2?Math.PI:0):(o.type==='coach'||o.type==='ref'||o.type==='linesman')?Math.atan2(SCENE3D.h/2-o.y,SCENE3D.w/2-o.x):(o.team==='B'?Math.PI:0));
    let speed=0;
    if(q&&F){ const dx=p.x-q.x, dy=p.y-q.y, d=Math.hypot(dx,dy); speed=d; if(d>.02){ let a=Math.atan2(dy,dx); if(kind.get(o.id)==='back') a+=Math.PI; h=v3Ang(h,a,.35); if(Math.abs(v3Ang(h,a,1)-h)>.01) V3.moving=true; }
      e.phase=(e.phase||0)+d*.55; }
    if(!F){ V3.head.delete(o.id); h=V3.face.has(o.id)?V3.face.get(o.id):h; e.phase=0; }
    V3.head.set(o.id,h); V3.prev.set(o.id,{x:p.x,y:p.y}); e.g.rotation.y=-h;
    // A simple stride while skating: legs swing and the body sways a little.
    if(e.pose) e.pose(e.phase||0,speed>.02); else { const sw=speed>.02&&!e.goalie?Math.sin(e.phase):0; e.legs[0].rotation.z=sw*.45; e.legs[1].rotation.z=-sw*.45; e.up.rotation.x=sw*.06; }
    if(e.ring) e.ring.visible=!!(F&&F.hl&&F.hl.has(o.id)); }
  const gh=F?F.ghosts:[]; gh.forEach((q,i)=>{ const e=v3Ghost(i,!!q.puck); e.g.position.set(v3X(q.x),lift.get('g'+i)||0,v3Z(q.y)); });
  for(let i=gh.length;i<V3.ghosts.length;i++) V3.ghosts[i].g.visible=false;
}

/* ---- camera: presets and drag to orbit, pinch or scroll to zoom, two fingers to move ---- */
// The camera sits on a sphere around ctl.t: r away, phi down from straight overhead, theta
// around (0 = from the bottom boards, where TV cameras are; the benches are at the top).
V3.ctl={t:{x:0,y:0,z:0},r:250,phi:1,theta:0};
function v3Bounds(){ const b=getView(G.drill.view||'full'); const y0=Math.max(0,b.y), y1=Math.min(SCENE3D.h,b.y+b.h), x0=Math.max(0,b.x), x1=Math.min(SCENE3D.w,b.x+b.w); return {x0,x1,y0,y1,cx:(x0+x1)/2,cy:(y0+y1)/2,w:x1-x0,h:y1-y0}; }
// The net the drill attacks: the one its view shows, else the one more lines end near.
function v3AttackEnd(){ const v=G.drill.view||'full'; if(v==='half'||v==='zone') return 1; if(v==='halfL'||v==='zoneL') return -1;
  let L=0, Rr=0; for(const l of G.drill.lines){ const e=l.points[l.points.length-1]; if(e.x<SCENE3D.w*.3) L++; else if(e.x>SCENE3D.w*.7) Rr++; } return L>Rr?-1:1; }
const v3DefaultPreset=()=>{ const r=stage.getBoundingClientRect(); return r.height>r.width*1.05&&(G.drill.view||'full')==='full'?'end':'tv'; };
function v3Preset(name,smooth){
  const b=v3Bounds(), c=V3.cam, vf=c.fov*Math.PI/180, hf=2*Math.atan(Math.tan(vf/2)*c.aspect); let to;
  if(name==='goalie'){ if(V3.preset==='goalie'&&smooth) V3.goalEnd=-V3.goalEnd; else V3.goalEnd=v3AttackEnd();
    const n=(SCENE3D.nets||[]).slice().sort((a,b2)=>(a.x-b2.x)*V3.goalEnd)[1]||{x:SCENE3D.w*.95,y:SCENE3D.h/2}, dir=n.x>SCENE3D.w/2?-1:1, eye={x:v3X(n.x)+dir*3,y:5.2,z:v3Z(n.y)}, look={x:v3X(n.x)+dir*70,y:2.6,z:v3Z(n.y)};
    to=v3FromTo(eye,look); }
  else if(name==='top'){ const r=Math.max((b.w/2)/Math.tan(hf/2),(b.h/2)/Math.tan(vf/2))*1.06; to={t:{x:v3X(b.cx),y:0,z:v3Z(b.cy)},r,phi:.0015,theta:0}; }
  else if(name==='end'){ const end=-v3AttackEnd(), phi=.95, r=Math.max((b.h/2+8)/Math.tan(hf/2),(b.w*.5)/Math.tan(vf/2))*1.0; to={t:{x:v3X(b.cx)-end*b.w*.08,y:0,z:v3Z(b.cy)},r:v3Clamp(r,40,520),phi,theta:end*Math.PI/2}; }
  else if((name==='follow'||name==='hero')&&(V3.heroFront=name==='hero'&&V3.preset==='hero'&&smooth?!V3.heroFront:false,to=v3FollowTo(name))){}
  else { const phi=.98, r=((b.w/2+6)/Math.tan(hf/2))*.97; to={t:{x:v3X(b.cx),y:0,z:v3Z(b.cy)+4},r:v3Clamp(r,40,620),phi,theta:0}; name='tv'; }
  V3.preset=name; document.querySelectorAll('#v3bar button').forEach(x=>x.classList.toggle('on',x.dataset.v===name));
  if(!smooth){ V3.ctl=to; V3.tw=null; } else { const f=V3.ctl; V3.tw={from:{t:{...f.t},r:f.r,phi:f.phi,theta:f.theta},to,t0:performance.now(),dur:650}; }
  V3.dirty=true; }
function v3FromTo(eye,look){ const dx=eye.x-look.x, dy=eye.y-look.y, dz=eye.z-look.z, r=Math.hypot(dx,dy,dz); return {t:{...look},r,phi:Math.acos(dy/r),theta:Math.atan2(dx,dz)}; }
// Broadcast follow cameras: track the puck carrier (or the first player) every frame.
function v3FollowTo(name){ const F=G.A?G.frame:null;
  let id=F&&F.hl&&[...F.hl][0]; if(!id){ const e=[...V3.objs.values()].find(e=>e.o.type==='player'&&e.o.role!=='G'); id=e&&e.o.id; } const e=id&&V3.objs.get(id); if(!e) return;
  const p=e.g.position, h=V3.head.get(id)??V3.face.get(id)??0, hx=Math.cos(h), hz=Math.sin(h); let to;
  if(name==='hero'&&V3.heroFront) to=v3FromTo({x:p.x+hx*13-hz*4,y:3.0,z:p.z+hz*13+hx*4},{x:p.x-hx*4,y:3.2,z:p.z-hz*4});
  else if(name==='hero') to=v3FromTo({x:p.x-hx*12+hz*3,y:4.2,z:p.z-hz*12-hx*3},{x:p.x+hx*16,y:3,z:p.z+hz*16});
  else to={t:{x:p.x+hx*6,y:2,z:p.z+hz*3},r:44,phi:1.08,theta:-.18};
  return to; }
function v3Follow(){ if(V3.preset!=='follow'&&V3.preset!=='hero') return; const to=v3FollowTo(V3.preset); if(!to) return;
  const c=V3.ctl, k=V3.tw?1:.12; if(V3.tw){ V3.tw.to=to; return; }
  c.t.x+=(to.t.x-c.t.x)*k; c.t.y+=(to.t.y-c.t.y)*k; c.t.z+=(to.t.z-c.t.z)*k; c.r+=(to.r-c.r)*k; c.phi+=(to.phi-c.phi)*k; c.theta=v3Ang(c.theta,to.theta,k); V3.dirty=true; }
function v3CamStep(){ v3Follow();
  if(V3.tw){ const w=V3.tw, k=Math.min(1,(performance.now()-w.t0)/w.dur), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2, L=(a,b)=>a+(b-a)*e;
    V3.ctl={t:{x:L(w.from.t.x,w.to.t.x),y:L(w.from.t.y,w.to.t.y),z:L(w.from.t.z,w.to.t.z)},r:Math.exp(L(Math.log(w.from.r),Math.log(w.to.r))),phi:L(w.from.phi,w.to.phi),theta:v3Ang(w.from.theta,w.to.theta,e)};
    if(k>=1) V3.tw=null; V3.dirty=true; }
  const c=V3.ctl, s=Math.sin(c.phi); V3.cam.position.set(c.t.x+c.r*s*Math.sin(c.theta),c.t.y+c.r*Math.cos(c.phi),c.t.z+c.r*s*Math.cos(c.theta)); V3.cam.lookAt(c.t.x,c.t.y,c.t.z);
}
// Hide a figure the camera is inside of (the goalie, in Goalie view), so the view is the goalie's own.
function v3Near(){ const c=V3.cam.position; for(const e of V3.objs.values()) if(e.legs){ const p=e.g.position, v=!(c.y<12&&Math.hypot(c.x-p.x,c.z-p.z)<6); if(e.g.visible!==v){ e.g.visible=v; V3.dirty=true; } } }
function v3Down(e){ e.preventDefault(); V3.R.domElement.setPointerCapture&&V3.R.domElement.setPointerCapture(e.pointerId); V3.ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button,shift:e.shiftKey}); V3.tw=null; V3.pinch=null; $('#v3hint').classList.add('off'); }
function v3Move(e){ const p=V3.ptr.get(e.pointerId); if(!p) return; const dx=e.clientX-p.x, dy=e.clientY-p.y, c=V3.ctl, H=V3.vh||600;
  if(V3.ptr.size===1){ if(p.b===2||p.shift||e.shiftKey||e.altKey) v3Pan(dx,dy); else { c.theta-=dx*2.2*Math.PI/H*.55; c.phi=v3Clamp(c.phi-dy*Math.PI/H*.9,.0015,1.53); } }
  else if(V3.ptr.size===2){ const [a,b]=[...V3.ptr.entries()]; const other=a[0]===e.pointerId?b[1]:a[1];
    const d0=Math.hypot(p.x-other.x,p.y-other.y), d1=Math.hypot(e.clientX-other.x,e.clientY-other.y); if(d0>4&&d1>4) c.r=v3Clamp(c.r*d0/d1,6,700); v3Pan(dx/2,dy/2); }
  p.x=e.clientX; p.y=e.clientY; V3.dirty=true; }
function v3Up(e){ V3.ptr.delete(e.pointerId); }
function v3Pan(dx,dy){ const c=V3.ctl, H=V3.vh||600, k=2*c.r*Math.tan(V3.cam.fov*Math.PI/360)/H, ct=Math.cos(c.theta), st=Math.sin(c.theta), fwd=c.phi<.05?1:1/Math.max(.35,Math.cos(Math.PI/2-c.phi));
  // Right on screen is (cos θ, 0, −sin θ); "up" on screen moves the target away from the camera along the ice.
  c.t.x=v3Clamp(c.t.x-dx*k*ct-dy*k*st*fwd,-SCENE3D.w,SCENE3D.w); c.t.z=v3Clamp(c.t.z+dx*k*st-dy*k*ct*fwd,-SCENE3D.h*1.5,SCENE3D.h*1.5); }
