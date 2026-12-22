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
import { animDraw, animInit, animReset, buildTimeline } from './anim.js';
import { saveSettings } from './data.js';
import { hlPressers, hlReceivers, hlStyle } from './highlight.js';
import { at, lineGeom } from './geometry.js';
import { isCarry, isSkate } from './constants.js';
import { shareOrDownload, slug, svgImg, wrapText } from './files.js';
import { closeModal, openModal } from './menu.js';
import { videoMime } from './video.js';
import { TH, getView, objMarkup, rinkMarkup, stationMarkup } from 'sport/markup.js';
import { KIND, SCENE3D } from 'sport/sport.js';
import { firstName, innerLabel, linesLayer, rinkLayer, rosterOf, showName, stage, teamColor } from './state.js';
import { $, esc, textOn, toast } from './util.js';
import { LOOK3D_NAMES, v3Looks, v3Arena, v3CastAll, v3FigureDetailed, v3FigureLifelike, v3Fx, v3FxApply, v3LoadModel, v3Look, v3Upper } from './rig3d.js';
import { v3FigureGame, v3GameAfter, v3GameFx, v3GameStops, v3GameStride, v3LoadHd, v3MarksClear, v3Scoreboard, v3CoachUpper } from './game3d.js';
import { v3Q, v3QApply } from './quality3d.js';
import { v3FoCam, v3FoCrouch, v3FoFind, v3FoLeave, v3FoPose, v3FoPuck, v3FoSpot } from './faceoff3d.js';

/* ================= 3D view ================= */
export const V3={on:false,T:null,dirty:true,raf:0,objs:new Map(),ghosts:[],sig:'',texSig:'',texBusy:false,head:new Map(),prev:new Map(),ballY:new Map(),preset:'',goalEnd:0};
window.V3=V3; // console and test hook (the 3D state; V3.T is three.js once loaded)
V3.looks=()=>v3Looks(); V3.bar=()=>v3BarState(); V3.ownFigure=!!SCENE3D.figure; // for Settings (menu.js), which planners without 3D share
V3.tick=()=>v3Tick(); // one frame by hand (with V3.manual)
V3.fxApply=()=>{ v3FxApply(); v3QApply(); }; // Settings → Playback changes the arena effects
// Where the three.js file is: beside the built app it is ../shared/, beside src/app.html ../../shared/.
const v3Url=()=>new URL((/\/src\/app\.html$/.test(location.pathname)?'../../':'../')+'shared/vendor/three/three.min.js',location.href).href;
// Drill units (x right, y down the screen) to 3D (X right, Y up, Z toward the TV camera).
export const v3X=x=>x-SCENE3D.w/2, v3Z=y=>y-SCENE3D.h/2;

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
  if(!wrap){ wrap=document.createElement('div'); wrap.id='v3'; wrap.innerHTML=`<div id="v3bar" role="group" aria-label="3D camera"><button data-act="v3preset" data-v="tv" title="From the stands, like on TV">📺 TV</button><button data-act="v3preset" data-v="end" title="From behind the net, down the length of the ${'rink'}">End</button>${SCENE3D.goalieBtn||'<button data-act="v3preset" data-v="goalie" title="What the goalie sees. Tap again for the other net">🥅 Goalie</button>'}<button data-act="v3preset" data-v="top" title="Straight down from above">Top</button><button data-act="v3preset" data-v="pov" title="See the drill through a player’s eyes: tap a player">👁 Player</button><button data-act="v3hl" title="How the player with the puck is highlighted: Glow, Ring, Pressure or Spotlight">✨ Glow</button>${v3Looks().length<2?'':`<button data-act="v3look" title="How the players look: ${v3Looks().map(l=>LOOK3D_NAMES[l]).join(', ')}">🧍 ${LOOK3D_NAMES[v3Look()]}</button>`}${SCENE3D.barHtml||''}</div><div id="v3hint">Drag to turn · pinch to zoom · two fingers to move · tap a player to ride along</div>`; stage.prepend(wrap); }
  wrap.hidden=false; stage.classList.add('v3d'); V3.on=true;
  try{ await v3Load(); }
  catch(e){ v3Fail(location.protocol==='file:'?'The 3D view needs the app opened from the website, not from a file':'Could not load the 3D view. Check the internet connection and try again'); return; }
  if(G.cam!=='3d') return v3Exit();
  try{ v3Init(); }catch(e){ console.warn(e); v3Fail('This device can’t show 3D (WebGL is off or not supported)'); return; }
  if(SCENE3D.load) SCENE3D.load(); // a pack's own player model (athlete3d.js)
  else if(v3Look()==='lifelike') v3LoadModel(); // players show the detailed look until the model arrives
  else if(v3Look()==='game') v3LoadHd(); // 🎮 and the lifelike (or detailed) look until the HD model arrives
  V3.sig=''; V3.texSig=''; V3.head.clear(); V3.prev.clear(); V3.preset='';
  v3Resize(); v3Sync(); v3Preset(v3DefaultPreset(),false);
  const h=$('#v3hint'); h.classList.remove('off'); clearTimeout(V3.hintT); V3.hintT=setTimeout(()=>h.classList.add('off'),4500);
  if(V3.quiet) V3.quiet=false; else toast('3D view: press Play to watch the drill'); // quiet: a page opened it as part of a play
  cancelAnimationFrame(V3.raf); V3.raf=requestAnimationFrame(v3Tick);
}
function v3Fail(msg){ v3Exit(); if(G.cam==='3d') v3PrevCam({dataset:{v:'flat'}}); toast(msg); }
function v3Exit(){ V3.on=false; cancelAnimationFrame(V3.raf); const w=$('#v3'); if(w) w.hidden=true; stage.classList.remove('v3d'); }
function v3Tick(){
  if(G.cam!=='3d'){ v3Exit(); return; } // Flat, Long side, Short side or Run practice took over
  if(!V3.manual) V3.raf=requestAnimationFrame(v3Tick); // V3.manual: a test or recorder calls V3.tick() itself, with V3.clock in seconds
  if(document.hidden||!V3.R) return;
  if(v3Shape()!==V3.shape){ v3Walls(); V3.texSig=''; v3Preset(V3.preset&&V3.preset!=='pov'?V3.preset:v3DefaultPreset(),false); } // the rink changed size
  v3Sync(); v3CamStep(); v3PuckSize(); v3Near(); v3Overhead();
  if(v3Scoreboard()) V3.dirty=true; // 🏒 goals on the scoreboard (GOAL! flashes for a moment)
  { const now=V3.manual?V3.clock*1000:performance.now(), dt=Math.min(.05,(now-(V3.fxT||now))/1000); V3.fxT=now; if(v3GameFx(dt)) V3.dirty=true; } // 🎮 ice spray, skate marks
  if(V3.dirty||V3.rec){ V3.dirty=false; V3.R.render(V3.scene,V3.cam); if(V3.rec) V3.rec(); }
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
  const cam=new T.PerspectiveCamera(40,1,0.8,2000); cam.layers.enable(1); // layer 1: labels and marks, left out of the ice's reflection
  const hemi=new T.HemisphereLight('#ffffff','#3b4a60',2.2); scene.add(hemi);
  const sun=new T.DirectionalLight('#ffffff',1.6); sun.position.set(-60,140,90); scene.add(sun); V3.hemi=hemi; V3.sun=sun;
  V3.R=R; V3.scene=scene; V3.cam=cam; V3.mats={};
  // The floor around the rink, the ice (its texture is the flat drawing) and the walls.
  const floor=new T.Mesh(new T.PlaneGeometry(2400,2400),new T.MeshLambertMaterial({color:'#2a3547'})); floor.rotation.x=-Math.PI/2; floor.position.y=-1; scene.add(floor); // a foot under the ice: at -.05 it z-fought the ice and blacked it out for a few frames
  V3.texCv=document.createElement('canvas'); V3.tex=new T.CanvasTexture(V3.texCv); V3.tex.colorSpace=T.SRGBColorSpace; V3.tex.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
  V3.ice=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshPhongMaterial({map:V3.tex,shininess:SCENE3D.shine??70,specular:'#2a3340'})); V3.ice.rotation.x=-Math.PI/2; scene.add(V3.ice);
  v3Walls();
  const cv=R.domElement; V3.ptr=new Map();
  cv.addEventListener('pointerdown',v3Down); cv.addEventListener('pointermove',v3Move); cv.addEventListener('pointerup',v3Up); cv.addEventListener('pointercancel',v3Up);
  cv.addEventListener('wheel',e=>{ e.preventDefault(); V3.tw=null; V3.ctl.r=v3Clamp(V3.ctl.r*Math.exp(e.deltaY*(e.ctrlKey?.01:.0015)),6,700); V3.dirty=true; },{passive:false});
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('dblclick',()=>{ if(V3.preset==='pov'){ V3.povYaw=0; V3.povPitch=0; V3.dirty=true; } else v3Preset(V3.preset||v3DefaultPreset(),true); });
  new ResizeObserver(()=>{ if(V3.on) v3Resize(); }).observe(stage);
  // Redraw the ice when the flat rink or its lines change (another step, rink style, other drill).
  const mo=new MutationObserver(()=>{ V3.texDirty=true; }); mo.observe(rinkLayer,{childList:true}); mo.observe(linesLayer,{childList:true});
}
// The walls around the ice (boards, kickplate, glass, seats) and the arena for SCENE3D's shape. Built again when
// the shape changes (hockey's Settings → Look → Rink size: NHL or International), see v3Tick.
const v3Shape=()=>[SCENE3D.w,SCENE3D.h,SCENE3D.corner||0,...(SCENE3D.sig?[SCENE3D.sig()]:[])].join('x'); // sig: a pack's own scenery settings (volleyball's net height)
function v3Walls(){ const T=V3.T, scene=V3.scene, W=SCENE3D.w, H=SCENE3D.h, C=SCENE3D.corner||0;
  if(V3.walls){ scene.remove(V3.walls); V3.walls.traverse(m=>{ if(m.geometry) m.geometry.dispose(); }); }
  const walls=new T.Group(); V3.walls=walls; V3.shape=v3Shape(); scene.add(walls);
  if(SCENE3D.boards){ const ring=(o,i,y0,y1,mat)=>{ const s=v3RR(-o,-o,W+o,H+o,C?C+o:0), hole=v3RR(-i,-i,W+i,H+i,C?C+i:0,true); s.holes.push(hole);
      const g=new T.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false,curveSegments:24}); const m=new T.Mesh(g,mat); m.rotation.x=-Math.PI/2; m.position.y=y0; walls.add(m); return m; };
    const B=SCENE3D.boards;
    ring(.6,0,0,B,new T.MeshLambertMaterial({color:'#f8fafc'}));
    ring(-.03,-.08,0,.85,new T.MeshLambertMaterial({color:SCENE3D.kick||'#f2c94c'}));
    ring(1.0,-.05,B,B+.3,new T.MeshLambertMaterial({color:'#cbd5e1'}));
    if(SCENE3D.glass) ring(.2,.05,B+.3,B+.3+SCENE3D.glass,new T.MeshBasicMaterial({color:'#cfeaf7',transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}));
    // Rows of seats: stepped rings that climb away from the boards.
    const seat=['#334a6b','#2d4261','#283a56','#22324b'];
    for(let k=0;k<4;k++) ring(14+k*9,6+k*9,0,2+k*4.2,new T.MeshLambertMaterial({color:seat[k]}));
  }
  // A pack's own scenery (volleyball's net, posts and antennas, see volleyball/src/scene3d.js).
  if(SCENE3D.scenery) SCENE3D.scenery(walls);
  // The arena (rig3d.js v3Arena: mirror, lights, ads, glass posts, crowd) is sized to the rink too.
  if(V3.fx){ scene.remove(V3.fx); V3.fx.traverse(m=>{ if(m.geometry) m.geometry.dispose(); }); V3.fx=null; }
  if(V3.mirror){ scene.remove(V3.mirror); if(V3.mirror.dispose) V3.mirror.dispose(); V3.mirror=null; }
  v3Arena(); v3QApply();
}
// A rounded rectangle in drill units as a three.js Shape (or Path for a hole), already in the
// shape-plane coordinates that, after rotation.x=-90°, land on X and Z.
export function v3RR(x0,y0,x1,y1,r,hole){ const T=V3.T, s=hole?new T.Path():new T.Shape(), X=v3X, Y=y=>-v3Z(y);
  r=Math.max(0,Math.min(r,(x1-x0)/2,(y1-y0)/2));
  s.moveTo(X(x0+r),Y(y0)); s.lineTo(X(x1-r),Y(y0)); if(r) s.quadraticCurveTo(X(x1),Y(y0),X(x1),Y(y0+r));
  s.lineTo(X(x1),Y(y1-r)); if(r) s.quadraticCurveTo(X(x1),Y(y1),X(x1-r),Y(y1));
  s.lineTo(X(x0+r),Y(y1)); if(r) s.quadraticCurveTo(X(x0),Y(y1),X(x0),Y(y1-r));
  s.lineTo(X(x0),Y(y0+r)); if(r) s.quadraticCurveTo(X(x0),Y(y0),X(x0+r),Y(y0));
  return s; }
export const v3Clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function v3Resize(){ if(!V3.R) return; const r=stage.getBoundingClientRect(); if(!r.width||!r.height) return;
  V3.R.setSize(r.width,r.height,false); V3.cam.aspect=r.width/r.height; V3.cam.updateProjectionMatrix(); V3.vh=r.height; v3LabelScale(); V3.dirty=true; }

/* ---- the ice texture: the flat rink drawing, its stations and the drill's lines ---- */
async function v3Texture(){
  const T=TH(), E={x:-6,y:T.benches?-10:-6,w:SCENE3D.w+12,h:SCENE3D.h+(T.benches?20:12)};
  const words=G.drill.objects.filter(o=>o.type==='text'||o.type==='number').map(o=>objMarkup(o,o.x,o.y,{noId:1})).join('');
  const inner=rinkMarkup('v3',false,0)+stationMarkup(G.drill,0)+(V3.noLines?'':linesLayer.innerHTML)+words; // noLines: a page acts the play out and wants clean ice
  const sig=E.y+'|'+inner; if(V3.texBusy){ V3.texDirty=true; return; } if(sig===V3.texSig) return; V3.texBusy=true; V3.texSig=sig;
  const max=Math.min(V3.R.capabilities.maxTextureSize,innerWidth>900?3072:2048), W=max, H=Math.round(max*E.h/E.w);
  const floor='#2a3547', svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${E.x} ${E.y} ${E.w} ${E.h}" width="${W}" height="${H}"><rect x="${E.x}" y="${E.y}" width="${E.w}" height="${E.h}" fill="${floor}"/>${inner}</svg>`;
  try{ const img=await svgImg(svg), cv=V3.texCv; cv.width=W; cv.height=H; const g=cv.getContext('2d'); g.drawImage(img,0,0,W,H);
    V3.tex.dispose(); V3.tex.needsUpdate=true; V3.ice.scale.set(E.w,E.h,1); V3.ice.position.set(v3X(E.x+E.w/2),0,v3Z(E.y+E.h/2)); V3.dirty=true; }
  catch(e){}
  V3.texBusy=false; if(V3.texSig!==sig) V3.texDirty=true;
}

/* ---- the drill's things: made again when the drill, its players or the settings change ---- */
export function v3Mat(c,kind){ const k=(kind||'l')+c; if(!V3.mats[k]){ const T=V3.T; V3.mats[k]=kind==='b'?new T.MeshBasicMaterial({color:c,transparent:true,opacity:.28,depthWrite:false}):new T.MeshLambertMaterial({color:c}); } return V3.mats[k]; }
export function v3Box(w,h,d,c,x=0,y=0,z=0){ const m=new V3.T.Mesh(new V3.T.BoxGeometry(w,h,d),v3Mat(c)); m.position.set(x,y,z); return m; }
export function v3Cyl(r1,r2,h,c,seg=14){ return new V3.T.Mesh(new V3.T.CylinderGeometry(r1,r2,h,seg),v3Mat(c)); }
// A cylinder from point a to point b (sticks, net posts).
export function v3Rod(a,b,r,c){ const T=V3.T, A=new T.Vector3(...a), B=new T.Vector3(...b), m=v3Cyl(r,r,A.distanceTo(B),c,8);
  m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize()); return m; }
export function v3Shadow(r){ const T=V3.T, m=new T.Mesh(new T.CircleGeometry(r,20),v3Mat('#000000','b')); m.rotation.x=-Math.PI/2; m.position.y=.04; m.renderOrder=1; return m; }
// A player, goalie or coach, standing on the ice and facing +X (the way the drill's lines point).
function v3Figure(o){
  const T=V3.T, g=new T.Group(), off=o.type==='ref'||o.type==='linesman', coach=o.type==='coach'||off, goalie=!coach&&o.role==='G';
  const jersey=off?OFF_JERSEY:coach?(o.color||'#334155'):(o.color||teamColor(o.team)), pants=coach?'#1f2937':'#111827', helmet=coach?'#e2e8f0':'#0f172a', skin='#e8b98f';
  const body=new T.Group(); g.add(body); g.add(v3Shadow(goalie?2:1.5));
  // Legs with knees: hip → thigh → knee → shin → ankle → skate. v3Leg() poses them so the
  // blade stays flat on the ice whatever the knee and hip do.
  const HIP=goalie?2.3:coach?2.85:2.45, legs=[]; for(const z of [-.36,.36]){ const hip=new T.Group(); hip.position.set(0,HIP,z); hip.rotation.order='XZY';
    const knee=new T.Group(); knee.position.y=-1.3; const ankle=new T.Group(); ankle.position.y=-1.3; const wd=goalie?.9:.44, dp=goalie?.8:.44, pc=goalie?'#f8fafc':pants;
    hip.add(v3Box(wd,1.4,dp,pc,0,-.62,0)); knee.add(v3Box(wd*.9,1.35,dp*.9,goalie?'#f8fafc':'#1f2937',0,-.65,0)); ankle.add(v3Box(1.05,.3,.36,'#0b0f17',.15,-.15,0)); ankle.add(v3Box(1.2,.06,.08,'#cbd5e1',.15,-.3,0));
    knee.add(ankle); hip.add(knee); g.add(hip); hip.userData={knee,ankle,side:z<0?-1:1,h:HIP-.3}; legs.push(hip); }
  const up=new T.Group(); up.position.y=HIP; body.add(up);
  const torso=v3Cyl(goalie?1.0:.78,goalie?.86:.64,2.1,jersey); torso.position.y=1.05; up.add(torso);
  const sh=new T.Mesh(new T.SphereGeometry(goalie?1.05:.84,16,10),v3Mat(jersey)); sh.scale.set(.85,.5,1.1); sh.position.y=2.05; up.add(sh);
  const head=new T.Mesh(new T.SphereGeometry(.44,16,12),v3Mat(skin)); head.position.y=2.75; up.add(head);
  const hel=new T.Mesh(new T.SphereGeometry(.48,16,10,0,Math.PI*2,0,Math.PI*.55),v3Mat(helmet)); hel.position.y=2.8; up.add(hel);
  if(!coach){ const cage=v3Box(.08,.5,.6,goalie?'#f8fafc':'#cbd5e1',.43,2.68,0); up.add(cage); }
  // Arms reach forward to the stick held low on the right.
  up.add(v3Rod([0,1.95,-.85],[.95,1.05,-.45],.17,jersey)); up.add(v3Rod([0,1.95,.85],[1.05,1.15,.4],.17,jersey));
  if(goalie){ up.add(v3Box(.35,.95,.75,'#f8fafc',1.05,1.1,-.55)); up.add(v3Box(.6,.6,.6,'#f8fafc',1.0,1.2,.6)); }
  const stick=new T.Group(); const sc=coach?'#94a3b8':'#c08a4b', lean=goalie?-.15:coach?-.08:-.55;
  // The stick hangs from the hands (which lean with the upper body) to a blade flat on the ice,
  // low and out in front, so it is drawn in the unleaned body group.
  const hand=([x,y,z])=>[x*Math.cos(lean)-y*Math.sin(lean),HIP+x*Math.sin(lean)+y*Math.cos(lean),z];
  if(goalie){ const h=hand([1.05,1.0,-.4]); stick.add(v3Rod(h,[h[0]+.5,.3,-.2],.08,sc)); stick.add(v3Box(.2,.3,1.6,sc,h[0]+.55,.15,.4)); }
  else { const h=hand([1.0,1.1,-.02]), bx=coach?2.5:3.1; stick.add(v3Rod(h,[bx,.2,.85],.07,sc)); stick.add(v3Box(.95,.28,.09,"#0b0f17",bx+.35,.14,.9)); }
  if(!off) body.add(stick);
  // Officials: black-and-white stripes, and the referee's orange armband on each arm.
  if(off){ const sm=v3StripeMat(); up.traverse(m=>{ if(m.material===V3.mats['l'+OFF_JERSEY]) m.material=sm; });
    if(o.type==='ref') for(const [a,b] of [[[0,1.95,-.85],[.95,1.05,-.45]],[[0,1.95,.85],[1.05,1.15,.4]]]){ const L=(f)=>a.map((v,i)=>v+(b[i]-v)*f); up.add(v3Rod(L(.25),L(.45),.21,'#f97316')); } }
  // The label above the head: role and number (F1, D2, G), or the jersey number, like the flat view.
  const S=v3Size(), lab=v3Label(off?(o.type==='ref'?'REF':'LINES'):innerLabel(o),off?'#111827':jersey,1/S,off?'':v3SubName(o)); lab.position.y=7.4; g.add(lab); g.scale.setScalar(S);
  up.rotation.z=lean; // skaters bend well forward at the waist
  const e={g,legs,up,body,lean,goalie,coach,lab,mv:0,roll:0}; v3Stride(e,0,0,false,0); return e;
}
// Pose one leg: th = thigh swing (+ forward), side = out to the side (+ away from the body),
// with the knee bent just enough that the blade sits on the ice, and the blade kept flat.
function v3Leg(L,th,side){ const u=L.userData, need=u.h/Math.max(.5,Math.cos(side)), c=v3Clamp(need/1.3-Math.cos(th),-1,1), shin=-Math.acos(c);
  L.rotation.x=-u.side*side; L.rotation.z=th; u.knee.rotation.z=shin-th; u.ankle.rotation.z=-shin; u.ankle.rotation.x=u.side*side*.6; }
// Skating, not walking: a deep crouch, each leg pushes out to the side and back, then comes back
// under the body for a glide; the body moves over the gliding leg with no bob. Backward skating
// uses C-cuts (each foot sweeps out and forward). On turns the skater leans in and the outside leg
// crosses over. mv eases 0..1 with speed; ph is the stride phase (advances with distance skated).
export function v3Stride(e,ph,mv,back,turn){ const [L,R]=e.legs, roll=e.roll=e.roll+(v3Clamp(turn,-.4,.4)*mv-e.roll)*.2;
  if(e.goalie){ const th=e.game?.8:.35; /* 🎮 a real ready stance: knees bent, shins nearly upright, so the pads face the shooter */ v3Leg(L,th,.38); v3Leg(R,th,.38); return; }
  // 🏒 A faceoff crouch (e.crouch 0..1, faceoff3d.js): hips low, feet wide, chest over the dot.
  const cr=e.rig?e.crouch||0:0; if(e.rig){ const y=e.HIP-cr*.22; e.up.position.y=y; for(const l of e.legs){ l.position.y=y; l.userData.h=y-.3; } }
  if(cr>.01){ v3Leg(L,(e.coach?.12:.62)*(1-cr)+cr*.8,.06+cr*.25); v3Leg(R,(e.coach?.12:.62)*(1-cr)+cr*.8,.06+cr*.25); e.up.position.z=0; e.up.rotation.x=0; for(const l of e.legs) l.position.z=l.userData.side*(.36+cr*.12); e.up.rotation.z=e.lean-cr*.12; e.up.rotation.y=0; return; }
  const base=e.coach?.12:.62, u=((ph/(2*Math.PI))%1+1)%1;
  // Each leg pushes for 40% of its half-cycle, then glides back under the body.
  const push=k=>{ const x=(u-k*.5+1)%1; return x<.4?Math.sin(Math.PI*x/.4):0; }, pl=push(0)*mv, pr=push(1)*mv;
  if(back){ v3Leg(L,base*.7+pl*.45,.08+pl*.5); v3Leg(R,base*.7+pr*.45,.08+pr*.5); }
  else {
    // Crossover: on a turn the outside leg comes over in front of the inside one while it recovers.
    const xo=Math.abs(roll)>.12?Math.min(1,(Math.abs(roll)-.12)*4):0, outL=roll<0, rec=k=>{ const x=(u-k*.5+1)%1; return x>=.45&&x<.95?Math.sin(Math.PI*(x-.45)/.5):0; };
    v3Leg(L,base-pl*.7,.06+pl*.45-(outL?xo*rec(0)*.35:0)); v3Leg(R,base-pr*.7,.06+pr*.45-(!outL?xo*rec(1)*.35:0)); }
  // Weight over the gliding leg (a sideways shift, not up and down), and a lean into turns.
  const shift=(pr-pl)*.28; e.up.position.z=shift; e.up.rotation.x=-roll*.9+(pr-pl)*.05;
  for(const l of e.legs) l.position.z=(l.userData.side*.36)+shift*.4;
  e.up.rotation.z=e.lean+(back?.3*mv:0); e.up.rotation.y=(pl-pr)*.12; }
const OFF_JERSEY='#fafafb', V3_HOLD=.27; // V3_HOLD: the part of a shot's time the puck waits on the blade (3D only)
function v3StripeMat(){ if(!V3.stripeMat){ const T=V3.T, cv=document.createElement('canvas'); cv.width=64; cv.height=8; const x=cv.getContext('2d'); x.fillStyle='#f8fafc'; x.fillRect(0,0,64,8); x.fillStyle='#111827'; for(let i=0;i<64;i+=16) x.fillRect(i,0,8,8);
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.wrapS=t.wrapT=1000; t.repeat.set(2,1); V3.stripeMat=new T.MeshLambertMaterial({map:t}); } return V3.stripeMat; }
export const v3Size=()=>1.25*(SCENE3D.scale||1)*Math.max(.7,+G.settings.size||1); // scale: drill units per foot (volleyball's are 12 cm)
// sub: a first name with the number (Player labels "… + first name below"), dark on white so it reads on any
// surface. Settings → Playback → 3D view → Player names: a white tag under the pill, or one pill with both.
export const v3NameStyle=()=>G.settings.name3d==='pill'?'pill':'tag';
export function v3Label(text,bg,inv=1,sub=''){ const T=V3.T, cv=document.createElement('canvas'), x=cv.getContext('2d'), ff='-apple-system,Helvetica,Arial,sans-serif', tf=`800 44px ${ff}`, pill=sub&&v3NameStyle()==='pill', nf=`700 ${pill?40:38}px ${ff}`;
  x.font=tf; const pw=Math.max(64,Math.ceil(x.measureText(text).width)+34); let nw=0; if(sub){ x.font=nf; nw=Math.ceil(x.measureText(sub).width); }
  const w=pill?pw+nw+34:sub?Math.max(pw,nw+36):pw, H=sub&&!pill?118:64, ink=textOn(bg), edge=ink==='#fff'||ink==='#ffffff'?bg:'#334155'; cv.width=w; cv.height=H; // a white or yellow team gets a gray outline
  const box=(X,Y,W,h,r)=>{ x.beginPath(); x.roundRect?x.roundRect(X,Y,W,h,r):x.rect(X,Y,W,h); }, put=(t,f,c,X,Y)=>{ x.font=f; x.fillStyle=c; x.fillText(t,X,Y); };
  x.textAlign='center'; x.textBaseline='middle'; x.lineWidth=5;
  if(pill){ box(3,3,w-6,58,26); x.fillStyle='#fff'; x.fill(); x.save(); x.clip(); x.fillStyle=bg; x.fillRect(0,0,pw,64); x.restore(); box(3,3,w-6,58,26); x.strokeStyle=edge; x.stroke();
    put(text,tf,ink,pw/2+2,34); put(sub,nf,'#0f172a',(pw+w)/2-3,34); }
  else { if(sub){ box((w-nw-32)/2+2.5,66.5,nw+27,46,12); x.fillStyle='#fff'; x.fill(); x.strokeStyle=edge; x.stroke(); put(sub,nf,'#0f172a',w/2,91); }
    box((w-pw)/2+3,3,pw-6,58,26); x.fillStyle=bg; x.fill(); x.strokeStyle='rgba(255,255,255,.95)'; x.stroke(); put(text,tf,ink,w/2,34); }
  const tex=new T.CanvasTexture(cv); tex.colorSpace=T.SRGBColorSpace; const sp=new T.Sprite(new T.SpriteMaterial({map:tex,sizeAttenuation:false,depthTest:false,transparent:true}));
  sp.renderOrder=10; Object.assign(sp.userData,{aspect:w/64,hk:H/64,inv,sub,nameStyle:sub?v3NameStyle():''}); sp.center.set(.5,1-32/H); v3LabelOne(sp); return sp; }
// The first name under a player's 3D label, when Player labels asks for names and the player has one.
export const v3SubName=o=>o&&o.type==='player'&&showName()?firstName((rosterOf(o)||{}).name):'';
// Labels keep the same size on screen (about 20 px tall) however far the camera is.
function v3LabelOne(sp){ const P=1/Math.tan(V3.cam.fov*Math.PI/360), h=Math.max(16,Math.min(22,(V3.vh||600)/28)), s=(2*h/(V3.vh||600))/P*sp.userData.inv; sp.scale.set(s*sp.userData.aspect,s*(sp.userData.hk||1),1); }
function v3LabelScale(){ for(const e of V3.objs.values()) if(e.lab) v3LabelOne(e.lab); }
// Hockey's puck is drawn half a foot in radius (easy to follow from the stands), four times life size next to a player. So close
// up it shrinks to its real size, 3 inches across at the players' scale, and never gets smaller than a few dots on the screen.
const V3_PUCKR=.125, V3_PUCKPX=3;
function v3PuckSize(){ if(SCENE3D.ball||!V3.cam) return; const c=V3.cam.position, min=V3_PUCKR*v3Size()/.5, px=V3_PUCKPX*2*Math.tan(V3.cam.fov*Math.PI/360)/(V3.vh||600)/.5;
  const fit=g=>{ const k=Math.min(.85,Math.max(min,px*Math.hypot(c.x-g.position.x,c.y-g.position.y,c.z-g.position.z))); if(Math.abs(g.scale.x-k)>.004){ g.scale.setScalar(k); V3.dirty=true; } };
  for(const e of V3.objs.values()) if(e.o.type==='puck') fit(e.g); for(const e of V3.ghosts) if(e.puck) fit(e.g); }
function v3Puck(){ if(SCENE3D.ball) return SCENE3D.ball({type:'puck'}); const m=v3Cyl(.5,.5,.28,'#0b0f17',18); m.position.y=.14; const g=new V3.T.Group(); g.add(m); return g; }
// A hockey net (or a goal, from SCENE3D.goal), opening facing +X: posts and crossbar in front,
// netting going back and down.
export function v3Net(scale=1,n=SCENE3D.goal||{w:6,h:4,d:3.4,color:'#c8102e'}){ if(SCENE3D.net) return SCENE3D.net(scale); /* a pack's own goal (lacrosse) */ const T=V3.T, g=new T.Group(), hw=n.w/2, H=n.h, D=n.d, top=D*.42, c=n.color||'#c8102e';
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
  if(SCENE3D.figure&&(o.type==='player'||o.type==='coach')) return SCENE3D.figure(o); // court sports: court3d.js
  if(SCENE3D.ball&&(o.type==='puck'||o.type==='pucks')) return {g:SCENE3D.ball(o)};
  if(SCENE3D.thing){ const r=SCENE3D.thing(o); if(r!==undefined) return r; } // a pack's own gear (football's goalposts, dummies, sleds), placed by the pack; null: not drawn
  if(o.type==='player'||o.type==='coach'||o.type==='ref'||o.type==='linesman'){ const look=v3Look();
    if(look==='game'&&(o.type==='ref'||o.type==='linesman')&&V3.official){ const e=V3.official(o); if(e) return e; } // 🦓 official3d.js
    if(look==='game'&&V3.hd) return v3FigureGame(o); if(look==='game'){ v3LoadHd(); if(V3.model) return v3FigureLifelike(o); }
    if(look==='lifelike'&&V3.model) return v3FigureLifelike(o); if(look==='lifelike') v3LoadModel();
    return look==='simple'?v3Figure(o):v3FigureDetailed(o); }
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
// Moving backward while facing the play: a Backward line, or one the pack says so of (SCENE3D.backward: football's
// pass blockers and dropping quarterback). SCENE3D.face(o): which way a player faces before the drill starts.
const v3Backs=tr=>tr.l.kind==='back'||!!(SCENE3D.backward&&SCENE3D.backward(tr));
function v3Rebuild(){
  const T=V3.T; if(V3.group) V3.scene.remove(V3.group); for(const e of V3.objs.values()) e.g.traverse(m=>{ if(m.geometry) m.geometry.dispose(); });
  V3.objs.clear(); V3.ghosts=[]; const grp=new T.Group(); V3.group=grp; V3.scene.add(grp);
  if(G.drill.nets!==false) for(const n of SCENE3D.nets||[]){ const m=v3Net(1); m.position.set(v3X(n.x),0,v3Z(n.y)); m.rotation.y=-(n.rot||0)*Math.PI/180; grp.add(m); }
  for(const o of G.drill.objects){ const e=v3Thing(o); if(!e) continue; e.o=o; grp.add(e.g); V3.objs.set(o.id,e);
    if(o.type==='net'||o.type==='stick'||o.type==='bumper'||o.type==='tire'){ e.g.position.set(v3X(o.x),0,v3Z(o.y)); e.g.rotation.y=-(o.rot||0)*Math.PI/180; } }
  // Ring under whoever has the puck, like the glow in the flat view.
  V3.hlMat=V3.hlMat||new T.MeshBasicMaterial({color:'#facc15',transparent:true,opacity:.8,depthWrite:false});
  for(const e of V3.objs.values()) if(e.legs){ const r=new T.Mesh(new T.RingGeometry(1.7,2.3,28),V3.hlMat); r.rotation.x=-Math.PI/2; r.position.y=.06; r.renderOrder=2; r.visible=false; e.g.add(r); e.ring=r; }
  v3CastAll(grp); // shadows from everything solid; labels, rings and blob shadows stay out of the mirror
  // Which way each player faces before anything moves: along their first line, else toward the far end.
  V3.face=new Map(); try{ for(const st of buildTimeline()) for(const tr of st.tracks) if(tr.actor&&!V3.face.has(tr.actor)){ const p=at(tr.S,Math.min(2,tr.S.len)); let a=Math.atan2(p.ty,p.tx); if(v3Backs(tr)) a+=Math.PI; const o=SCENE3D.face&&V3.objs.get(tr.actor), f=o&&SCENE3D.face(o.o); V3.face.set(tr.actor,f===undefined||f===null||!o?a:f); } }catch(e){}
  V3.head.clear(); V3.prev.clear(); V3.ballY.clear(); V3.lastF=undefined; V3.dirty=true; V3.foTags=undefined; v3MarksClear();
}
function v3Ghost(i,puck){ let e=V3.ghosts[i]; if(e&&e.puck!==puck){ V3.group.remove(e.g); e=null; }
  if(!e){ const T=V3.T, g=puck?v3Puck():new T.Group(); if(!puck){ const m=new T.Mesh(new T.RingGeometry(1.8,2.3,28),new T.MeshBasicMaterial({color:'#e2e8f0',transparent:true,opacity:.75,depthWrite:false})); m.rotation.x=-Math.PI/2; m.position.y=.06; g.add(m); }
    g.traverse(m=>{ if(m.geometry&&m.geometry.type==='RingGeometry') m.layers.set(1); else if(m.isMesh) m.castShadow=true; }); e={g,puck}; V3.ghosts[i]=e; V3.group.add(g); } e.g.visible=true; return e; }

/* ---- each frame: put everything where the flat animation has it ---- */
const v3Ang=(a,b,k)=>{ let d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; return a+d*k; };
function v3Sync(){
  const o2=G.drill.objects, sig=G.drill.id+'|'+(G.drill.nets!==false)+'|'+JSON.stringify(G.settings.teams)+JSON.stringify(G.settings.roster||{})+G.settings.size+G.settings.labelMode+v3Look()+!!V3.model+!!V3.hd+!!V3.ath+G.settings.face3d+G.settings.name3d+v3Q()+'|'+o2.map(o=>[o.id,o.type,o.x,o.y,o.team,o.role,o.num,o.color,o.rot,o.scale,o.style,o.rid,o.text,o.n].join(',')).join(';')+'|'+G.drill.lines.length;
  if(sig!==V3.sig){ V3.sig=sig; V3.texDirty=true; v3Rebuild(); }
  if(V3.texDirty){ V3.texDirty=false; v3Texture(); }
  const F=G.A?G.frame:null, fresh=F!==V3.lastF; if(!fresh&&!V3.moving) return; V3.lastF=F; V3.dirty=true; V3.moving=false;
  const st=G.A&&G.A.steps[G.A.si], prog=new Map(), kind=new Map(), backs=new Set(), fwd=new Set(), lift=new Map(), gk=[], acts=new Map(), hold=new Map(), clock=G.A?Math.max(0,G.A.t)+G.A.si*100:0;
  let fo=null;
  V3.acts=acts; // test hook
  if(st){ const t=Math.max(0,G.A.t); for(const tr of st.tracks){ const f=Math.min(1,Math.max(0,(t-(tr.delay||0))/(tr.move||tr.dur))), k=tr.l.kind;
    if(tr.actor){ kind.set(tr.actor,k); prog.set(tr.actor,f); if(v3Backs(tr)) backs.add(tr.actor); if(tr.l.fwd) fwd.add(tr.actor); } else gk.push(k);
    const key=tr.actor||'g'+(gk.length-1);
    if(KIND[k]&&KIND[k].hold&&F){ fo={tr,f,key}; continue; } // 🏒 faceoff: faceoff3d.js places the puck
    if(isCarry(k)&&!tr.puck) gk.push('puck');
    // 🏒 Shots and passes: the player at the start of the line winds up and follows through. In 3D
    // a shot's puck waits on the blade for the wind-up, then flies the rest of the line faster.
    // 🎮 The Game look tells shots apart (wrist under 50 ft, slap beyond, snap on a rebound, a
    // one-timer wound up before its pass arrives) and has the player a pass goes to cushion it.
    const game=v3Look()==='game', ot=game&&k==='onetimer', shot=k==='shot'||k==='rebound', pass=!ot&&(k==='pass'||k==='bank'||k==='onetimer');
    const ak=SCENE3D.acts?SCENE3D.acts[k]:null, hk=shot||!!(SCENE3D.hold&&SCENE3D.hold[k]); // ak: a pack's own touch kinds (volleyball's pass, set, serve); hk: the ball waits for the wind-up
    // SCENE3D.lift(kind, f, track, raw): a pack's ball height along a line (volleyball's arcs), in drill units.
    const lf=SCENE3D.lift&&!isSkate(k)?((x,raw)=>{ const y=SCENE3D.lift(k,x,tr,raw); if(y!=null){ lift.set(key,y); V3.ballY.set(key,y); } }):null;
    const near=(p,not)=>{ let who=null, bd=6*Math.max(1,G.settings.size); for(const o of G.drill.objects) if((o.type==='player'||o.type==='coach')&&o.id!==not){ const q=F.pos[o.id]||o, d=Math.hypot(q.x-p.x,q.y-p.y); if(d<bd){ bd=d; who=o.id; } } return who; };
    if(ot&&F&&t<(tr.delay||0)&&t>(tr.delay||0)-.7){ const who=near(tr.l.points[0]); if(who&&!acts.has(who)) acts.set(who,{kind:'shot',style:'onetimer',w:0,pre:1-((tr.delay||0)-t)/.7}); }
    if(k==='onetimer'&&F&&t>=(tr.delay||0)-.01&&f<1){ const who=near(tr.l.points[0]), wo=who&&G.drill.objects.find(o=>o.id===who); if(wo&&wo.team){ V3.shotTeam=V3.shotTeam||new Map(); V3.shotTeam.set(G.A.si+':'+st.tracks.indexOf(tr),wo.team); } }
    if(ot&&F&&t>=(tr.delay||0)-.01&&f<1){ const who=near(tr.l.points[0]); if(who) acts.set(who,{kind:'shot',style:'onetimer',w:f}); }
    if(game&&pass&&F&&f>.72&&f<1){ const pe=tr.l.points[tr.l.points.length-1], rcv=near(pe,near(tr.l.points[0])); if(rcv&&!acts.has(rcv)) acts.set(rcv,{kind:'recv',w:(f-.72)/.28}); }
    if((shot||pass||ak)&&F&&t>=(tr.delay||0)-.01&&f<1){ const p0=tr.l.points[0], who=near(p0);
      if(who&&shot){ const wo=G.drill.objects.find(o=>o.id===who); V3.shotTeam=V3.shotTeam||new Map(); if(wo&&wo.team) V3.shotTeam.set(G.A.si+':'+st.tracks.indexOf(tr),wo.team); }
      if(who) acts.set(who,ak?{kind:ak,w:f}:{kind:shot?'shot':'pass',w:f,style:game&&shot?(k==='rebound'?'snap':tr.S.len>50?'slap':'wrist'):undefined});
      if(hk&&who&&f<V3_HOLD){ hold.set(key,{x:p0.x,y:p0.y}); if(lf) lf(0,f); continue; } }
    const fs=hk?Math.max(0,(f-V3_HOLD)/(1-V3_HOLD)):f;
    if(hk&&fs!==f&&f<1){ const q=at(tr.S,fs*tr.S.len); hold.set(key,{x:q.x,y:q.y}); }
    if(lf){ if(F&&t>=(tr.delay||0)) lf(fs,f); }
    else if(shot&&fs>0&&fs<1) lift.set(key,2.4*Math.sin(Math.PI*fs*.8)); } }
  fo=v3FoFind(fo,F); V3.fo=fo; // test hook
  const stops=v3Look()==='game'&&st?v3GameStops(st,Math.max(0,G.A.t),G.A.steps[G.A.si+1]):null; V3.stops=stops; // 🎮 hockey stops (test hook)
  { const now=V3.manual?V3.clock*1000:performance.now(); V3.gdt=v3Clamp((now-(V3.gT||now))/1000,.008,.1); V3.gT=now; }
  if(G.A&&G.A.si===0&&G.A.t<.05&&G.A.playing&&!V3.markRun){ V3.markRun=true; v3MarksClear(); } else if(G.A&&G.A.t>.2) V3.markRun=false; // marks start fresh each run
  for(const e of V3.objs.values()){ const o=e.o; if(!e.legs&&o.type!=='puck'&&o.type!=='pucks'&&o.type!=='cone'&&o.type!=='resurfacer') continue;
    const p=hold.get(o.id)||(F&&F.pos[o.id])||o; e.g.position.set(v3X(p.x),lift.get(o.id)??(SCENE3D.rest&&o.type==='puck'?SCENE3D.rest(o,p,F,o.id):0),v3Z(p.y));
    if(o.type==='resurfacer'){ e.g.rotation.y=-((p.rot??o.rot)||0)*Math.PI/180; continue; }
    if(!e.legs) continue;
    const q=V3.prev.get(o.id); let h=V3.head.get(o.id); if(h===undefined) h=V3.face.has(o.id)?V3.face.get(o.id):(o.role==='G'?(o.x>SCENE3D.w/2?Math.PI:0):(o.type==='coach'||o.type==='ref'||o.type==='linesman')?Math.atan2(SCENE3D.h/2-o.y,SCENE3D.w/2-o.x):(o.team==='B'?Math.PI:0));
    let speed=0, turn=0, bk=backs.has(o.id); const h0=h;
    const off=V3.offWay&&(o.type==='ref'||o.type==='linesman')?V3.offWay(e,p,q,F,fwd.has(o.id)):null; // 🦓 officials keep facing the play (official3d.js)
    if(q&&F){ const dx=p.x-q.x, dy=p.y-q.y, d=Math.hypot(dx,dy); speed=d; if(d>.02){ let a=Math.atan2(dy,dx); if(off){ a=off.a; bk=off.back; } else if(bk) a+=Math.PI; h=v3Ang(h,a,.35); if(Math.abs(v3Ang(h,a,1)-h)>.01) V3.moving=true; turn=(v3Ang(h0,a,1)-h0)/Math.max(d,.3)*2.2; }
      e.phase=(e.phase||0)+Math.min(d,3)*.36; }
    if(!F){ V3.head.delete(o.id); h=V3.face.has(o.id)?V3.face.get(o.id):h; if(off) h=off.a; e.phase=0; }
    else if(off&&!(speed>.02)){ h=v3Ang(h,off.a,.12); if(Math.abs(v3Ang(h,off.a,1)-h)>.01) V3.moving=true; }
    e.fo=fo&&fo.who.get(o.id)||null; if(e.fo){ h=e.fo.h; v3FoSpot(e); } else if(e.foX) v3FoLeave(e,speed); // the official and the two centers face the dot
    V3.head.set(o.id,h); V3.prev.set(o.id,{x:p.x,y:p.y}); e.g.rotation.y=-h;
    // Skating strides while moving; they ease in and out so a stop glides to the ready crouch.
    // A goalie standing in the net turns to face the puck.
    if(e.goalie&&F&&!(speed>.02)){ let best=null, bd=1e9; const pk=G.drill.objects.filter(q=>q.type==='puck').map(q=>hold.get(q.id)||F.pos[q.id]||q).concat(F.ghosts.filter(g=>g.puck));
      for(const q of pk){ const d=Math.hypot(q.x-p.x,q.y-p.y); if(d<bd&&d>2){ bd=d; best=q; } }
      if(best&&bd<90){ const a=Math.atan2(best.y-p.y,best.x-p.x); h=v3Ang(h,a,.12); if(Math.abs(v3Ang(h,a,1)-h)>.01) V3.moving=true; V3.head.set(o.id,h); e.g.rotation.y=-h; } }
    e.crouch=e.fo?v3FoCrouch(e.fo):0;
    if(fresh||!(G.A&&G.A.playing)) e.mvT=speed>.02&&!e.goalie?1:0; /* a repeated frame is not a stop */ e.mv+=((e.mvT||0)-e.mv)*.15; if(e.mv>.01||Math.abs(e.roll)>.01) V3.moving=true; if(e.game){ if(fresh) e.spd=(e.spd||0)+(v3Clamp(speed/V3.gdt/20,0,1)-(e.spd||0))*.2; e.mvPeak=Math.max(e.mv,(e.mvPeak||0)*.97);
      const sk=stops&&stops.get(o.id)||0; e.stopK=(e.stopK||0)+(sk-(e.stopK||0))*(sk>(e.stopK||0)?.3:.08); if(e.stopK>.003) V3.moving=true;
      v3GameStride(e,e.phase||0,e.mv,bk,turn); }
    else if(e.pose){ if(e.pose(e,{ph:e.phase||0,mv:e.mv,back:bk,turn,act:acts.get(o.id),kind:kind.get(o.id),f:prog.get(o.id)||0})) V3.moving=true; }
    else v3Stride(e,e.phase||0,e.mv,bk,turn);
    if(e.coachG){ const pk=G.drill.objects.find(q=>q.type==='puck'), gp=F&&F.ghosts.find(g=>g.puck), pp=gp||(pk&&(hold.get(pk.id)||(F&&F.pos[pk.id])||pk)); v3CoachUpper(e,{t:G.A?G.A.t:0,playing:!!(G.A&&G.A.playing),puck:pp&&{x:v3X(pp.x),z:v3Z(pp.y)}}); if(G.A&&G.A.playing) V3.moving=true; }
    else if(e.rig){ const has=!!(F&&F.hl&&F.hl.has(o.id)), act=acts.get(o.id); v3Upper(e,{has,act,t:clock,ph:e.phase||0}); if(has||act) V3.moving=true; }
    if(e.game) v3GameAfter(e);
    if(e.rig&&e.fo){ v3FoPose(e); if(G.A&&G.A.playing) V3.moving=true; }
  }
  const gh=F?F.ghosts:[]; gh.forEach((q,i)=>{ const e=v3Ghost(i,!!q.puck), p=hold.get('g'+i)||q; e.g.position.set(v3X(p.x),lift.get('g'+i)??(SCENE3D.rest&&q.puck?SCENE3D.rest(null,p,F,'g'+i):0),v3Z(p.y)); });
  for(let i=gh.length;i<V3.ghosts.length;i++) V3.ghosts[i].g.visible=false;
  if(fo) v3FoPuck(fo);
  if(SCENE3D.frame) SCENE3D.frame(F); // a pack's last word on the frame (baseball places its ball here)
  v3Highlights(F); V3.hlG.traverse(m=>m.layers.set(1)); if(G.A&&G.A.playing&&v3HlStyle()!=='glow'&&F&&F.hl&&F.hl.size) V3.moving=true; // ring and pressure marks spin and pulse
}

/* ---- camera: presets and drag to orbit, pinch or scroll to zoom, two fingers to move ---- */
// The camera sits on a sphere around ctl.t: r away, phi down from straight overhead, theta
// around (0 = from the bottom boards, where TV cameras are; the benches are at the top).
V3.ctl={t:{x:0,y:0,z:0},r:250,phi:1,theta:0};
function v3Bounds(){ const b=getView(G.drill.view||'full'); const y0=Math.max(0,b.y), y1=Math.min(SCENE3D.h,b.y+b.h), x0=Math.max(0,b.x), x1=Math.min(SCENE3D.w,b.x+b.w); return {x0,x1,y0,y1,cx:(x0+x1)/2,cy:(y0+y1)/2,w:x1-x0,h:y1-y0}; }
// The net the drill attacks: the one its view shows, else the one more lines end near.
function v3AttackEnd(){ const v=G.drill.view||'full'; if(v==='half'||v==='zone') return 1; if(v==='halfL'||v==='zoneL') return -1;
  let L=0, Rr=0; for(const l of G.drill.lines){ const e=l.points[l.points.length-1]; if(e.x<SCENE3D.w*.3) L++; else if(e.x>SCENE3D.w*.7) Rr++; } return L>Rr?-1:1; }
const v3DefaultPreset=()=>{ const r=stage.getBoundingClientRect(); if(SCENE3D.preset) return SCENE3D.preset; return r.height>r.width*1.05&&(G.drill.view||'full')==='full'?'end':'tv'; };
function v3Preset(name,smooth){
  const b=v3Bounds(), c=V3.cam, vf=c.fov*Math.PI/180, hf=2*Math.atan(Math.tan(vf/2)*c.aspect); let to;
  if(name==='pov'){ if(!V3.pov||!V3.objs.has(V3.pov)){ V3.preset='pov'; v3BarState(); toast('👁 Tap a player to see the drill through their eyes'); } return; }
  V3.pov=null;
  if(SCENE3D.cams&&SCENE3D.cams[name]) to=SCENE3D.cams[name](b,hf,vf); // a pack's own cameras (baseball's catcher and center field)
  else if(name==='goalie'){ if(V3.preset==='goalie'&&smooth) V3.goalEnd=-V3.goalEnd; else V3.goalEnd=v3AttackEnd();
    const n=(SCENE3D.nets||[]).slice().sort((a,b2)=>(a.x-b2.x)*V3.goalEnd)[1]||{x:SCENE3D.w*.95,y:SCENE3D.h/2}, dir=n.x>SCENE3D.w/2?-1:1, sc=SCENE3D.scale||1, eye={x:v3X(n.x)+dir*(SCENE3D.goalieBack||3),y:5.2*sc,z:v3Z(n.y)}, look={x:v3X(n.x)+dir*70*sc,y:2.6*sc,z:v3Z(n.y)};
    to=v3FromTo(eye,look); }
  else if(name==='top'){ const r=Math.max((b.w/2)/Math.tan(hf/2),(b.h/2)/Math.tan(vf/2))*1.06; to={t:{x:v3X(b.cx),y:0,z:v3Z(b.cy)},r,phi:.0015,theta:0}; }
  else if(name==='end'){ const end=-v3AttackEnd(), phi=.95, r=Math.max((b.h/2+8)/Math.tan(hf/2),(b.w*.5)/Math.tan(vf/2))*(SCENE3D.endZoom||1); to={t:{x:v3X(b.cx)-end*b.w*.08,y:0,z:v3Z(b.cy)},r:v3Clamp(r,40,520),phi,theta:end*Math.PI/2}; }
  else { const phi=.98, r=((b.w/2+6)/Math.tan(hf/2))*.97; to={t:{x:v3X(b.cx),y:0,z:v3Z(b.cy)+4},r:v3Clamp(r,40,620),phi,theta:0}; name='tv'; }
  if(SCENE3D.camFit) to=SCENE3D.camFit(name,to,b,vf,hf); // a pack can reframe a preset (basketball: keep the hoop's top in the picture)
  V3.preset=name; v3BarState();
  if(!smooth){ V3.ctl=to; V3.tw=null; } else { const f=V3.ctl; V3.tw={from:{t:{...f.t},r:f.r,phi:f.phi,theta:f.theta},to,t0:performance.now(),dur:650}; }
  V3.dirty=true; }
function v3FromTo(eye,look){ const dx=eye.x-look.x, dy=eye.y-look.y, dz=eye.z-look.z, r=Math.hypot(dx,dy,dz); return {t:{...look},r,phi:Math.acos(dy/r),theta:Math.atan2(dx,dz)}; }
function v3CamStep(){
  const fov=V3.preset==='pov'?72:40; /* a wide helmet-cam lens in a player's eyes */ if(V3.cam.fov!==fov){ V3.cam.fov=fov; V3.cam.updateProjectionMatrix(); v3LabelScale(); V3.dirty=true; }
  if(V3.preset==='pov'){ if(V3.pov) v3PovCam(); return; }
  if(V3.tw){ const w=V3.tw, k=Math.min(1,(performance.now()-w.t0)/w.dur), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2, L=(a,b)=>a+(b-a)*e;
    V3.ctl={t:{x:L(w.from.t.x,w.to.t.x),y:L(w.from.t.y,w.to.t.y),z:L(w.from.t.z,w.to.t.z)},r:Math.exp(L(Math.log(w.from.r),Math.log(w.to.r))),phi:L(w.from.phi,w.to.phi),theta:v3Ang(w.from.theta,w.to.theta,e)};
    if(k>=1) V3.tw=null; V3.dirty=true; }
  const c=V3.ctl, s=Math.sin(c.phi); V3.cam.position.set(c.t.x+c.r*s*Math.sin(c.theta),c.t.y+c.r*Math.cos(c.phi),c.t.z+c.r*s*Math.cos(c.theta)); V3.cam.lookAt(c.t.x,c.t.y,c.t.z);
  v3FoCam(c.t); // 🏒 a low close-up on the dot for a faceoff, then back
  if(V3.camMix) V3.camMix(c.t); // a page's own camera on top (Hockey Officiating: show3d.js)
}
// Looking down from above the lights (Top, or a steep drag), the light banks and scoreboard would cover the players: hide them.
function v3Overhead(){ const o=V3.over; if(!o) return; const v=!(V3.preset!=='pov'&&V3.ctl.phi<.75&&V3.cam.position.y>40); if(o.visible!==v){ o.visible=v; V3.dirty=true; } }
// Hide a figure the camera is inside of (the goalie, in Goalie view), so the view is the goalie's own.
function v3Near(){ const c=V3.cam.position, pov=V3.preset==='pov'&&V3.pov; for(const e of V3.objs.values()) if(e.legs){ const p=e.g.position, v=pov?e.o.id!==pov:!(c.y<12&&Math.hypot(c.x-p.x,c.z-p.z)<6)&&!(V3.hide&&V3.hide.has(e.o.id)); if(e.g.visible!==v){ e.g.visible=v; V3.dirty=true; } } }
function v3Down(e){ e.preventDefault(); V3.R.domElement.setPointerCapture&&V3.R.domElement.setPointerCapture(e.pointerId); V3.ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button,shift:e.shiftKey,x0:e.clientX,y0:e.clientY,t0:performance.now()}); V3.multi=V3.ptr.size>1; V3.tw=null; V3.pinch=null; $('#v3hint').classList.add('off'); }
function v3Move(e){ const p=V3.ptr.get(e.pointerId); if(!p) return; const dx=e.clientX-p.x, dy=e.clientY-p.y, c=V3.ctl, H=V3.vh||600;
  if(V3.ptr.size===1&&V3.preset==='pov'){ V3.povYaw+=dx*Math.PI/H; V3.povPitch=v3Clamp(V3.povPitch-dy*Math.PI/H*.7,-.9,.7); }
  else if(V3.ptr.size===1){ if(p.b===2||p.shift||e.shiftKey||e.altKey) v3Pan(dx,dy); else { c.theta-=dx*2.2*Math.PI/H*.55; c.phi=v3Clamp(c.phi-dy*Math.PI/H*.9,.0015,1.53); } }
  else if(V3.ptr.size===2){ const [a,b]=[...V3.ptr.entries()]; const other=a[0]===e.pointerId?b[1]:a[1];
    const d0=Math.hypot(p.x-other.x,p.y-other.y), d1=Math.hypot(e.clientX-other.x,e.clientY-other.y); if(d0>4&&d1>4) c.r=v3Clamp(c.r*d0/d1,6,700); v3Pan(dx/2,dy/2); }
  p.x=e.clientX; p.y=e.clientY; V3.dirty=true; }
// A quick tap that hardly moved picks a player to ride along with.
function v3Up(e){ const p=V3.ptr.get(e.pointerId); V3.ptr.delete(e.pointerId);
  if(p&&e.type==='pointerup'&&!V3.multi&&p.b===0&&Math.hypot(e.clientX-p.x0,e.clientY-p.y0)<8&&performance.now()-p.t0<450) v3Tap(e.clientX,e.clientY);
  if(!V3.ptr.size) V3.multi=false; }
function v3Pan(dx,dy){ const c=V3.ctl, H=V3.vh||600, k=2*c.r*Math.tan(V3.cam.fov*Math.PI/360)/H, ct=Math.cos(c.theta), st=Math.sin(c.theta), fwd=c.phi<.05?1:1/Math.max(.35,Math.cos(Math.PI/2-c.phi));
  // Right on screen is (cos θ, 0, −sin θ); "up" on screen moves the target away from the camera along the ice.
  c.t.x=v3Clamp(c.t.x-dx*k*ct-dy*k*st*fwd,-SCENE3D.w,SCENE3D.w); c.t.z=v3Clamp(c.t.z+dx*k*st-dy*k*ct*fwd,-SCENE3D.h*1.5,SCENE3D.h*1.5); }

/* ---- 👁 Player's eye: tap a player to see the drill from their helmet ---- */
// The camera rides at the player's eye height and looks the way they face (their direction of
// travel, reversed on Backward lines). Drag to look around; double-tap to look straight again.
function v3Tap(x,y){ const r=V3.R.domElement.getBoundingClientRect(), T=V3.T, v=new T.Vector3(); let best=null, bd=38;
  for(const e of V3.objs.values()){ if(!e.legs||!e.g.visible) continue; for(const h of [2.5,5]){ v.set(e.g.position.x,h*v3Size()/1.25,e.g.position.z).project(V3.cam); if(v.z>1) continue;
    const d=Math.hypot((v.x+1)/2*r.width+r.left-x,(1-v.y)/2*r.height+r.top-y); if(d<bd){ bd=d; best=e; } } }
  if(best) v3Pov(best.o.id); else if(V3.preset==='pov') toast('Tap a player to ride along with them'); }
export function v3Pov(id){ $('#v3hint').classList.add('off'); V3.pov=id; V3.povYaw=0; V3.povPitch=0; V3.povH=undefined; V3.tw=null; V3.preset='pov'; v3BarState(); V3.dirty=true;
  const e=V3.objs.get(id); toast(`👁 Seeing what ${e?v3Name(e.o):'the player'} sees. Tap TV, End, Goalie or Top to leave`); }
const v3Name=o=>o.type==='ref'?'the referee':o.type==='linesman'?'the linesman':o.type==='coach'?'the coach':innerLabel(o);
function v3PovCam(){ const e=V3.objs.get(V3.pov); if(!e){ V3.pov=null; v3Preset('tv',true); return; }
  const p=e.g.position, h=V3.head.get(V3.pov)??V3.face.get(V3.pov)??0; V3.povH=V3.povH===undefined?h:v3Ang(V3.povH,h,.18);
  const a=V3.povH+V3.povYaw, eye=5.35*v3Size()/1.25*(e.goalie?.85:1), fx=Math.cos(a), fz=Math.sin(a), pt=-.12+V3.povPitch;
  V3.cam.position.set(p.x+fx*.6,eye,p.z+fz*.6); V3.cam.lookAt(p.x+fx*40,eye+Math.tan(pt)*40,p.z+fz*40);
  if(Math.abs(v3Ang(V3.povH,h,1)-V3.povH)>.002) V3.dirty=true; }
function v3BarState(){ document.querySelectorAll('#v3bar button[data-v]').forEach(x=>x.classList.toggle('on',x.dataset.v===V3.preset));
  const b=$('#v3bar [data-v="pov"]'); if(b){ const e=V3.preset==='pov'&&V3.objs.get(V3.pov); b.textContent=e?'👁 '+(e.o.type==='ref'?'Ref':e.o.type==='linesman'?'Linesman':innerLabel(e.o)):'👁 Player'; }
  const h=$('#v3bar [data-act="v3hl"]'); if(h) h.textContent='✨ '+V3_HL_NAMES[v3HlStyle()];
  const lk=$('#v3bar [data-act="v3look"]'); if(lk) lk.textContent='🧍 '+LOOK3D_NAMES[v3Look()];
  if(SCENE3D.barState) SCENE3D.barState(); }

/* ---- ✨ Highlights in 3D: the same styles as the flat view (G.settings.hlStyle) ---- */
// glow: the yellow ring under the puck carrier. ring: a spinning ring and a marker over the
// carrier, and a dashed pass lane to the teammate the puck is going to. pressure: an arc on the
// carrier's ring toward the nearest opponent, yellow to red as they close in, and the receiver
// green when open. spotlight: the arena dims and lights pick out the carrier and receiver.
// The setting is hlStyle ('off', 'glow', 'ring', 'pressure', 'focus'); before it existed, the
// hlPuck checkbox was on or off. ✨ steps through the styles and keeps hlPuck in step.
const V3_HL=['glow','ring','pressure','focus','off'], V3_HL_NAMES={glow:'Glow',ring:'Ring',pressure:'Pressure',focus:'Spotlight',off:'Off'};
// 🧍 Players' look, Lifelike → Detailed → Simple (settings.look3d; rig3d.js).
ACT.v3look=()=>{ const L=v3Looks(), l=L[(L.indexOf(v3Look())+1)%L.length]; G.settings.look3d=l; saveSettings(); V3.sig=''; v3BarState(); V3.dirty=true;
  if(SCENE3D.load){ SCENE3D.load(); toast('Players: '+LOOK3D_NAMES[l]); return; }
  toast('Players: '+LOOK3D_NAMES[l]+(l==='lifelike'&&!V3.model&&!V3.modelFailed||l==='game'&&!V3.hd&&!V3.hdFailed?' (loading…)':'')); if(l==='lifelike') v3LoadModel(); if(l==='game') v3LoadHd(); };
const v3HlStyle=()=>{ const s=hlStyle(); return V3_HL.includes(s)?s:'glow'; };
ACT.v3hl=()=>{ const i=V3_HL.indexOf(v3HlStyle()), s=V3_HL[(i+1)%V3_HL.length]; G.settings.hlStyle=s; G.settings.hlPuck=s!=='off'; saveSettings();
  if(G.A){ G.A.shownSi=-1; animDraw(); } v3BarState(); V3.lastF=undefined; V3.dirty=true;
  toast(s==='off'?'Highlight off':'Highlight: '+V3_HL_NAMES[s]+(G.A?'':' (press Play to see it)')); };
const v3HlCol=o=>o.type==='coach'?(o.color||'#334155'):(o.color||teamColor(o.team));
function v3HlMat(c,op=1){ const k='hl'+c+op; if(!V3.mats[k]) V3.mats[k]=new V3.T.MeshBasicMaterial({color:c,transparent:true,opacity:op,depthWrite:false,side:V3.T.DoubleSide}); return V3.mats[k]; }
function v3HlGeo(k,make){ V3.hlGeo=V3.hlGeo||new Map(); if(!V3.hlGeo.has(k)) V3.hlGeo.set(k,make()); return V3.hlGeo.get(k); }
// A flat ring (or arc) on the ice at (x,z): radius r, width w, from angle a0 for len radians.
function v3HlRing(x,z,r,w,mat,a0=0,len=Math.PI*2,y=.07){ const T=V3.T, q=n=>Math.round(n*20)/20;
  const m=new T.Mesh(v3HlGeo(['r',q(r),q(w),q(a0),q(len)].join(),()=>new T.RingGeometry(r,r+w,48,1,q(a0),q(len))),mat); m.rotation.x=-Math.PI/2; m.position.set(x,y,z); m.renderOrder=3; V3.hlG.add(m); return m; }
function v3HlDashes(x,z,r,w,mat,n,spin){ for(let i=0;i<n;i++) v3HlRing(x,z,r,w,mat,spin+i*2*Math.PI/n,Math.PI*2/n*.62); }
function v3HlLane(a,b,mat,t){ const T=V3.T, dx=b.x-a.x, dz=b.z-a.z, L=Math.hypot(dx,dz), seg=1.6, gap=1.1, off=(t*6)%(seg+gap);
  for(let s=off;s<L-.5;s+=seg+gap){ const e=Math.min(L,s+seg), m=new T.Mesh(v3HlGeo('lane',()=>new T.PlaneGeometry(1,.55)),mat); m.scale.x=e-s; m.rotation.set(-Math.PI/2,0,-Math.atan2(dz,dx)); m.position.set(a.x+dx*(s+e)/2/L,.08,a.z+dz*(s+e)/2/L); m.renderOrder=3; V3.hlG.add(m); } }
function v3HlGlow(){ if(!V3.glowMat){ const T=V3.T, cv=document.createElement('canvas'); cv.width=cv.height=128; const x=cv.getContext('2d'), g=x.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'rgba(255,236,170,.85)'); g.addColorStop(.5,'rgba(255,220,120,.35)'); g.addColorStop(1,'rgba(255,220,120,0)'); x.fillStyle=g; x.fillRect(0,0,128,128);
    const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; V3.glowMat=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}); } return V3.glowMat; }
function v3Highlights(F){
  const T=V3.T; if(!V3.hlG){ V3.hlG=new T.Group(); V3.scene.add(V3.hlG); } V3.hlG.clear();
  const st=v3HlStyle(), focus=st==='focus'&&F&&F.hl&&F.hl.size;
  if(st==='off') F=null;
  for(const e of V3.objs.values()) if(e.ring) e.ring.visible=!!(F&&F.hl&&F.hl.has(e.o.id)&&st==='glow');
  v3Spot(focus?F:null);
  if(!F||!F.hl||!F.hl.size||st==='glow') return;
  const S=v3Size(), rr=2.1*S, t=Math.max(0,G.A?G.A.t:0), pulse=.5+.5*Math.sin(t*6), carriers=F.hl, rec=hlReceivers(carriers,G.A);
  const P=id=>{ const e=V3.objs.get(id); return e?e.g.position:null; }, O=id=>V3.objs.get(id)?.o;
  if(st==='ring'){
    for(const id of carriers){ const p=P(id), o=O(id); if(!p) continue; const c=v3HlCol(o);
      v3HlRing(p.x,p.z,rr-.2,1.1*S,v3HlMat('#ffffff',.55)); v3HlDashes(p.x,p.z,rr+.9*S,.7*S,v3HlMat(c,.95),3,t*1.4);
      v3HlRing(p.x,p.z,rr+2.1*S+pulse*1.2*S,.35*S,v3HlMat(c,.55-.4*pulse));
      const mk=new T.Mesh(v3HlGeo('mk',()=>new T.ConeGeometry(.75,1.4,20)),v3HlMat(c,.95)); mk.rotation.x=Math.PI; mk.scale.setScalar(S); mk.position.set(p.x,6.9*S+.4*pulse,p.z); V3.hlG.add(mk); }
    for(const id of rec){ const p=P(id), o=O(id); if(!p) continue; const c=v3HlCol(o);
      v3HlRing(p.x,p.z,rr,1.2*S,v3HlMat(c,.22)); v3HlDashes(p.x,p.z,rr+.2,.45*S,v3HlMat(c,.9),8,0);
      for(const cid of carriers){ const q=P(cid); if(q) v3HlLane(q,p,v3HlMat(c,.7),t); } }
  } else if(st==='pressure'){
    for(const id of carriers){ const p=P(id), o=O(id); if(!p) continue; v3HlRing(p.x,p.z,0,rr+.6*S,v3HlMat('#ffffff',.55)); v3HlRing(p.x,p.z,rr+.6*S,.5*S,v3HlMat(v3HlCol(o),.95)); }
    for(const {c,d,dist} of hlPressers(F.pos,carriers)){ const p=P(c.id), q=P(d.id); if(!p||!q) continue; const I=Math.max(0,Math.min(1,1-(dist-5)/30)), col=I>.66?'#dc2626':I>.33?'#f97316':'#facc15';
      const ang=Math.atan2(q.z-p.z,q.x-p.x), sw=.6+I*1.4, R=rr+1.5*S;
      // RingGeometry angles turn counter-clockwise seen from above after rotation.x=-90°, so mirror z.
      const a0=-ang-sw/2; v3HlRing(p.x,p.z,R,.9*S,v3HlMat(col,1),a0,sw,.09); v3HlRing(p.x,p.z,R+1.3*S,.35*S,v3HlMat(col,.4+.4*pulse),a0,sw,.09);
      v3HlRing(p.x,p.z,0,rr+4*S+I*3*S,v3HlMat(col,.1+.12*I),0,Math.PI*2,.05);
      v3HlLane(q,{x:p.x+Math.cos(ang)*R,z:p.z+Math.sin(ang)*R},v3HlMat(col,.7),0); v3HlRing(q.x,q.z,rr+.2,.5*S,v3HlMat(col,1));
      const bar=new T.Mesh(v3HlGeo('bar',()=>new T.BoxGeometry(1,.35,.35)),v3HlMat(col,1)); bar.scale.x=Math.max(.4,4.5*I)*S; bar.position.set(p.x,7.2*S,p.z); V3.hlG.add(bar); }
    for(const id of rec){ const p=P(id), r=O(id); if(!p) continue; let open=true;
      for(const o of G.drill.objects) if(o.type==='player'&&o.team!==r.team&&o.role!=='G'){ const q=F.pos[o.id]||o; const rp=F.pos[id]||r; if(Math.hypot(q.x-rp.x,q.y-rp.y)<12) open=false; }
      const col=open?'#22c55e':'#f97316'; v3HlRing(p.x,p.z,0,rr+.8*S+pulse*.5*S,v3HlMat(col,.25)); v3HlRing(p.x,p.z,rr+.8*S+pulse*.5*S,.45*S,v3HlMat(col,.95)); }
  } else if(st==='focus'){
    for(const id of carriers){ const p=P(id), o=O(id); if(!p) continue; const g=new T.Mesh(v3HlGeo('glow',()=>new T.PlaneGeometry(1,1)),v3HlGlow()); g.rotation.x=-Math.PI/2; g.scale.setScalar(20*S); g.position.set(p.x,.06,p.z); g.renderOrder=3; V3.hlG.add(g); v3HlRing(p.x,p.z,rr+.4*S,.5*S,v3HlMat(v3HlCol(o),1)); }
    for(const id of rec){ const p=P(id), o=O(id); if(!p) continue; const g=new T.Mesh(v3HlGeo('glow',()=>new T.PlaneGeometry(1,1)),v3HlGlow()); g.rotation.x=-Math.PI/2; g.scale.setScalar(13*S); g.position.set(p.x,.06,p.z); g.renderOrder=3; V3.hlG.add(g); v3HlDashes(p.x,p.z,rr+.4*S,.4*S,v3HlMat(v3HlCol(o),1),8,0); }
  }
}
// Spotlight: dim the arena and shine lights on the carrier and the receiver.
function v3Spot(F){ const T=V3.T, on=!!F; if(!V3.spots){ V3.spots=[0,1].map(()=>{ const s=new T.SpotLight('#fff3d6',0,0,.32,.55,0); s.position.set(0,90,0); V3.scene.add(s); V3.scene.add(s.target); return s; }); }
  V3.hemi.intensity=on?.55:2.2; V3.sun.intensity=on?.25:1.6;
  const ids=on?[...F.hl,...hlReceivers(F.hl,G.A)].slice(0,2):[];
  V3.spots.forEach((s,i)=>{ const e=ids[i]&&V3.objs.get(ids[i]); if(!e){ s.intensity=0; return; } const p=e.g.position; s.intensity=i===0?7:4.5; s.position.set(p.x-10,90,p.z+30); s.target.position.set(p.x,0,p.z); s.target.updateMatrixWorld(); }); }

/* ---- 🎬 3D video: record the 3D view while the drill plays ---- */
// With the 3D view open, 🎬 Video records it instead of the flat drawing: the drill plays once
// in real time from the current camera (Follow, Goalie, a player's eyes…), and each rendered frame
// is drawn onto a canvas with the drill's title bar and captions, and recorded with MediaRecorder.
const v3PrevVideo=ACT.video;
ACT.video=(b,e)=>{ if(G.cam==='3d'&&V3.R&&V3.on) v3Record(); else v3PrevVideo(b,e); };
async function v3Record(){
  const mime=videoMime(), probe=document.createElement('canvas');
  if(!mime||!probe.captureStream){ toast('This browser can’t record video. Try Safari or Chrome.'); return; }
  if(!G.drill.lines.length){ toast('Draw some lines first'); return; }
  const d=G.drill, r=stage.getBoundingClientRect(), land=r.width>=r.height, W=land?1280:720, VH=Math.round(W*r.height/r.width/2)*2, TOP=land?84:96, CAPH=Object.keys(d.captions||{}).length?96:0, H=TOP+VH+CAPH, FONTV='-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif';
  animReset(); animInit(); const steps=G.A.steps, n=steps.length, HOLD0=1, GAP=.4, HOLD1=1.6, speed=G.speedMul||1;
  // The same clock as the flat video: a second's pause, each step, a short gap, and a pause at the end.
  const bounds=[]; let T=HOLD0; steps.forEach((st,i)=>{ bounds.push({i,start:T,end:T+st.dur}); T+=st.dur+(i<n-1?GAP:0); }); const total=T+HOLD1;
  const when=t=>{ if(t<HOLD0) return {si:0,t:0}; for(const x of bounds){ if(t<x.start) return {si:x.i,t:0}; if(t<=x.end) return {si:x.i,t:t-x.start}; } return {si:n-1,t:steps[n-1].dur}; };
  const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const g=cv.getContext('2d');
  const oldPR=V3.R.getPixelRatio(); V3.R.setPixelRatio(Math.min(3,Math.max(oldPR,W/r.width))); v3Resize();
  V3.rec=()=>{ const si=G.A?G.A.si:0, src=V3.R.domElement;
    g.fillStyle='#0b1f3a'; g.fillRect(0,0,W,H); g.drawImage(src,0,0,src.width,src.height,0,TOP,W,VH);
    g.fillStyle='#fff'; g.font=`700 ${land?38:34}px ${FONTV}`; g.textBaseline='middle'; const nm=d.name||'Drill', room=n>1?W*.62:W-56; let s=nm; while(s.length>1&&g.measureText(s).width>room) s=s.slice(0,-2)+'…'; g.fillText(s,28,TOP/2);
    if(n>1){ const t=`Step ${si+1} of ${n}`; g.font=`600 ${land?30:26}px ${FONTV}`; g.fillStyle='#bcd0ea'; g.fillText(t,W-28-g.measureText(t).width,TOP/2); }
    if(CAPH){ const c=d.captions[si+1]; if(c){ g.fillStyle='#fff'; g.font=`600 ${land?32:28}px ${FONTV}`; const ls=wrapText(g,c,W-56).slice(0,2); ls.forEach((l,i)=>g.fillText(l,28,TOP+VH+CAPH/2+(i-(ls.length-1)/2)*38)); } } };
  G.recCancel=false;
  openModal(`<h3>🎬 Making a 3D video</h3><p>Recording “${esc(d.name)}” in 3D at ${speed}× speed, from the camera you picked. Keep this screen open.</p><div style="height:10px;background:#e2e8f0;border-radius:6px;overflow:hidden"><div id="recBar" style="height:100%;width:0;background:#16a34a"></div></div><div class="row"><button class="btn" data-act="recCancel">Cancel</button></div>`);
  const stream=cv.captureStream(30), snd=G.hooks.videoAudio&&G.hooks.videoAudio(steps,bounds,HOLD0,total,speed); if(snd){ stream.addTrack(snd.track); G.sndQuiet=true; } // 🔊 sound.js: scheduled, not live
  const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8e6}), chunks=[];
  rec.ondataavailable=e=>{ if(e.data&&e.data.size) chunks.push(e.data); }; const stopped=new Promise(res=>rec.onstop=res);
  rec.start(250); const t0=performance.now();
  // Move the drill along by the wall clock; v3Tick draws the 3D frame and V3.rec copies it into the video.
  await new Promise(res=>{ const loop=()=>{ if(G.recCancel||!V3.on||!G.A) return res(); const t=Math.min(total,(performance.now()-t0)/1000*speed), p=when(t);
    G.A.si=p.si; G.A.t=p.t; G.A.playing=false; animDraw(); const bar=$('#recBar'); if(bar) bar.style.width=(t/total*100).toFixed(1)+'%';
    if(t>=total) return res(); requestAnimationFrame(loop); }; loop(); });
  await new Promise(res=>setTimeout(res,120)); rec.stop(); await stopped; stream.getTracks().forEach(t=>t.stop()); if(snd){ snd.stop(); G.sndQuiet=false; } V3.rec=null; V3.R.setPixelRatio(oldPR); v3Resize();
  if(G.recCancel||!V3.on||!chunks.length){ closeModal(); toast('Video cancelled'); return; }
  closeModal(); const ext=mime.startsWith('video/mp4')?'mp4':'webm';
  await shareOrDownload(new Blob(chunks,{type:mime.split(';')[0]}),`${slug(G.plan.name)}-${slug(d.name)}-3d.${ext}`,mime.split(';')[0]);
  if(ext!=='mp4') toast('Saved as WebM: this browser can’t record MP4');
}
