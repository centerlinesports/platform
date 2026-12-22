// 🧊 Baseball in the 3D view (shared/planner/view3d.js): the ballpark around the flat drawing
// (mound, bags, fence, foul poles, backstop, dugouts, stands, scoreboard and lights, all placed from
// the field size in Settings → Look), the ball in the air, and basic players in caps and gloves.
//
// Sizes: the infield is always 38 units from base to base (sport.js), so the units per foot, g.s,
// change with the field size: 0.42 on a 90 ft diamond, 0.63 on a Little League one. Distances on the
// ground follow it. Players and heights use "figure feet" × bs3S() (about 0.8 units), so the
// players are 1.2 to 1.9 times life size and can still be seen from the stands.
//
// The flat animation says when each line starts and ends. This file adds what happens above the
// ground (bs3State): who throws, pitches, hits and catches in the step, when the ball leaves the
// hand, and how high it is. The poses (bs3Pose) and the ball (SCENE3D.frame) both read it.
import { V3, v3Box, v3Cyl, v3Label, v3Mat, v3Rod, v3Size, v3X, v3Z } from '../../shared/planner/view3d.js';
import { v3Look } from '../../shared/planner/rig3d.js';
import { v3FigureCourt } from '../../shared/planner/court3d.js';
import { isCarry, isSkate } from '../../shared/planner/constants.js';
import { at } from '../../shared/planner/geometry.js';
import { ACT } from '../../shared/planner/actions.js';
import { saveSettings } from '../../shared/planner/data.js';
import { G } from '../../shared/planner/g.js';
import { applyView, refresh, renderRink } from '../../shared/planner/render.js';
import { teamColor } from '../../shared/planner/state.js';
import { $, toast } from '../../shared/planner/util.js';
import { BASE, DIAMONDS, FIELDS, FW, HP, SCENE3D, U } from './sport.js';
import { BASES, diamondKey, fieldGeom } from './markup.js';

export const bs3S=()=>v3Size(), bs3Clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), bs3Lerp=(a,b,k)=>a+(b-a)*k;
const bs3Style=()=>FIELDS[G.settings.field]||FIELDS.stripes;
export const bs3Soft=()=>!!fieldGeom().D.circle; // the softball field
const bs3R=()=>bs3Soft()?.42:.32; // the ball's radius in units: a real one is 0.05 to 0.08, too small to see from the stands. A softball is a third bigger

SCENE3D.scoreboard=false; SCENE3D.lamps=false; SCENE3D.mirror=()=>false; SCENE3D.arena=()=>false; // outdoors: no arena
SCENE3D.sky=on=>on?'#8ec5ec':'#a9d3f0';
SCENE3D.sig=()=>[diamondKey(),G.settings.field||'',G.drill&&G.drill.nets===false?0:1,G.settings.size,teamColor('A'),teamColor('B'),G.settings.teams.A.name,G.settings.teams.B.name].join(',');

/* ---- cameras: TV (high behind home), first-base side, the catcher's eyes, center field, Top ---- */
const bs3Cam=(eye,look)=>{ const dx=eye.x-look.x, dy=eye.y-look.y, dz=eye.z-look.z, r=Math.hypot(dx,dy,dz); return {t:{...look},r,phi:Math.acos(dy/r),theta:Math.atan2(dx,dz)}; };
SCENE3D.goalieBtn='<button data-act="v3preset" data-v="goalie" title="What the catcher sees from behind the plate">🧤 Catcher</button><button data-act="v3preset" data-v="cf" title="From center field, over the pitcher, like a TV broadcast">CF</button>';
SCENE3D.cams={
  tv:(b,hf)=>{ const full=(G.drill.view||'full')==='full'; return {t:{x:v3X(b.cx),y:0,z:v3Z(b.cy)+(full?4:7)},r:bs3Clamp((b.w/2+6)/Math.tan(hf/2)*(full?.97:.8),40,620),phi:.98,theta:0}; },
  end:(b,hf)=>({t:{x:v3X(b.cx)-b.w*.03,y:0,z:v3Z(b.cy)+b.h*.04},r:bs3Clamp((b.w*.5+4)/Math.tan(hf/2)*.92,45,620),phi:1.12,theta:.95}),
  goalie:()=>bs3Cam({x:v3X(HP.x),y:5*bs3S(),z:v3Z(HP.y)+7.5},{x:v3X(HP.x),y:4*bs3S(),z:v3Z(HP.y-40)}),
  cf:()=>{ const g=fieldGeom(); return bs3Cam({x:v3X(HP.x)+7,y:17,z:v3Z(g.rubber.y)-46},{x:v3X(HP.x),y:2,z:v3Z(HP.y)-7}); }};
SCENE3D.barHtml='<button data-act="bs3who" title="Players: men (baseball), women (softball) or mixed">♂ Men</button>';
SCENE3D.barState=()=>{ const b=$('#v3bar [data-v="end"]'), w=$('#v3bar [data-act="bs3who"]'); if(b){ b.textContent='1B side'; b.title='From the first-base side'; } if(w) w.textContent=bs3Who()[1]; };

/* ---- 🧍 men, women or mixed players ---- */
// Women play softball, so the players follow the field size: the softball field has women, the
// baseball fields have men, and ♂/♀ in the camera bar changes the field with them. Only Mixed
// (settings.players3d 'x') is kept, and it plays on whichever field is picked.
const BS3_WHO=[['m','♂ Men','men, baseball field'],['w','♀ Women','women, softball field'],['x','⚥ Mixed','mixed']];
export const bs3Who=()=>BS3_WHO[G.settings.players3d==='x'?2:bs3Soft()?1:0];
SCENE3D.gender=o=>{ const w=bs3Who()[0]; return w==='x'?((o.num||(o.role||'').length+(o.role||' ').charCodeAt(0))%2?'m':'w'):w; };
ACT.bs3who=()=>{ const n=BS3_WHO[(BS3_WHO.indexOf(bs3Who())+1)%BS3_WHO.length], S=G.settings, was=S.diamond; S.players3d=n[0];
  if(n[0]==='w'&&was!=='sb'){ S.baseballSize=was; S.diamond='sb'; } // ♂ goes back to the baseball size used before
  else if(n[0]==='m'&&was==='sb') S.diamond=DIAMONDS[S.baseballSize]?S.baseballSize:'ll';
  saveSettings(); if(S.diamond!==was){ G.zoom=null; applyView(); renderRink(); refresh(); } V3.sig=''; SCENE3D.barState(); V3.dirty=true; toast('Players: '+n[2]); };

/* ---- the ballpark ---- */
const BS3_WALL={hs:[8,'#14532d'],mid:[7,'#14532d'],ll:[5,'#14532d'],sb:[5.5,'#14532d']}; // fence height in figure feet
const bs3MoundH=()=>{ const D=fieldGeom().D; return D.circle?0:.75; }; // units: 10 in, about twice life size like the players
const bs3MoundR=g=>Math.max(2.6,g.D.moundR*g.s);
// The ground's height under a spot: only the mound rises, flat on top and sloping to the grass.
function bs3Ground(x,y){ const h=bs3MoundH(); if(!h) return 0; const g=fieldGeom(), R=bs3MoundR(g), d=Math.hypot(x-g.rubber.x,y-g.rubber.y); return h*bs3Clamp((R-d)/(R*.6)); }
function bs3Sign(text,w,h,bg,fg,fs=.62){ const T=V3.T, cv=document.createElement('canvas'); cv.height=128; cv.width=Math.round(128*w/h); const x=cv.getContext('2d'); if(bg){ x.fillStyle=bg; x.fillRect(0,0,cv.width,128); }
  x.fillStyle=fg; x.textAlign='center'; x.textBaseline='middle'; x.font=`800 ${Math.round(128*fs)}px -apple-system,Helvetica,Arial,sans-serif`; x.fillText(text,cv.width/2,68,cv.width*.94);
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:!bg})); }
SCENE3D.scenery=walls=>{ const T=V3.T, F=bs3Style(), g=fieldGeom(), S=bs3S(), key=diamondKey(), q=Math.SQRT1_2, grp=new T.Group(); walls.add(grp); V3.sig=''; SCENE3D.barState(); // a new field size can change the players too
  const add=m=>{ grp.add(m); return m; }, solid=m=>{ m.castShadow=true; return add(m); }, X=p=>v3X(p.x), Z=p=>v3Z(p.y), out=F.out||F.bg, plain=!F.dirt;
  if(V3.scene.fog) V3.scene.fog.color.set('#a9d3f0');
  const grass=add(new T.Mesh(new T.PlaneGeometry(1800,1800),v3Mat(out).clone())); grass.rotation.x=-Math.PI/2; grass.position.y=-.1; grass.material.depthWrite=false; grass.renderOrder=-1; // drawn first, under everything: a plane this big can otherwise win over the field at some zooms
  for(const m of V3.scene.children) if(m.geometry&&m.geometry.parameters&&m.geometry.parameters.width===2400) m.visible=false; // the shared floor is an arena's: here it is all grass
  // The mound and the rubber on it.
  const mh=bs3MoundH(), rub=g.rubber; if(mh){ const R=bs3MoundR(g), m=add(new T.Mesh(new T.CylinderGeometry(R*.4,R,mh,40),v3Mat(F.dirt||(F.dark?'#475569':'#cbd5e1')))); m.position.set(X(rub),mh/2,Z(rub)); m.receiveShadow=true; }
  // Bags, home plate and the rubber (the drill's "Bases on the field").
  if(!G.drill||G.drill.nets!==false){ const bag=(b,dx)=>{ const m=solid(v3Box(1.5,.35,1.5,'#ffffff',X(b)+dx,.17,Z(b))); m.rotation.y=Math.PI/4; };
    bag(BASES.first,-.75); bag(BASES.second,0); bag(BASES.third,.75);
    const s=new T.Shape(); s.moveTo(-.85,.9); s.lineTo(.85,.9); s.lineTo(.85,.1); s.lineTo(0,-.8); s.lineTo(-.85,.1); s.closePath();
    const hp=add(new T.Mesh(new T.ShapeGeometry(s),v3Mat('#ffffff'))); hp.rotation.x=-Math.PI/2; hp.position.set(X(HP),.06,Z(HP));
    add(v3Box(1.8,.14,.44,'#ffffff',X(rub),mh+.05,Z(rub))); }
  // The outfield fence, following the drawing's fence, with a yellow line on top and its distances.
  const [wf,wc]=BS3_WALL[key]||BS3_WALL.hs, wh=wf*.7, N=48, fp=i=>g.pt(-Math.PI/4+i*Math.PI/2/N,g.fence(-Math.PI/4+i*Math.PI/2/N));
  const wallC=plain?(F.dark?'#334155':'#94a3b8'):wc;
  for(let i=0;i<N;i++){ const a=fp(i), b=fp(i+1), L=Math.hypot(b.x-a.x,b.y-a.y)+.12, rot=-Math.atan2(b.y-a.y,b.x-a.x), mx=(X(a)+X(b))/2, mz=(Z(a)+Z(b))/2;
    const m=solid(v3Box(L,wh,.5,wallC,mx,wh/2,mz)); m.rotation.y=rot; const t=add(v3Box(L,.35,.6,'#facc15',mx,wh+.1,mz)); t.rotation.y=rot; }
  const mark=(a,txt)=>{ const p=g.pt(a,g.fence(a)-.75), l=g.pt(a-.02,g.fence(a-.02)), r=g.pt(a+.02,g.fence(a+.02)), m=add(bs3Sign(txt,7,3.2,null,'#ffffff',.8)); m.position.set(X(p),wh*.52,Z(p)); m.rotation.y=-Math.atan2(r.y-l.y,r.x-l.x); // flat against the wall
  };
  mark(-Math.PI/4+.12,String(g.D.line)); mark(0,String(g.D.cf)); mark(Math.PI/4-.12,String(g.D.line));
  // Foul poles, with the screen on the fair side.
  for(const a of [-Math.PI/4,Math.PI/4]){ const p=g.pt(a,g.line), ph=wh+16; solid(v3Rod([X(p),0,Z(p)],[X(p),ph,Z(p)],.28,'#facc15'));
    const n=add(new T.Mesh(new T.PlaneGeometry(1.4,ph-wh),bs3NetMat())); n.position.set(X(p)-Math.sign(a)*.75,(ph+wh)/2,Z(p)); }
  // Foul ground: a spot `along` a foul line and `off` from it (sx −1 third-base side, 1 first-base side).
  const f=g.foul, spot=(sx,along,off)=>({x:HP.x+sx*(along+off)*q,y:HP.y+(off-along)*q});
  // The rail and seats run down one line, round behind home and up the other, like the drawing's edge.
  const tEnd=g.line*.72, run=off=>{ const a=[spot(-1,tEnd,off)]; for(let i=0;i<=16;i++){ const w=Math.PI*3/4-i*Math.PI/2/16; a.push({x:HP.x+off*Math.cos(w),y:HP.y+off*Math.sin(w)}); } a.push(spot(1,tEnd,off)); return a; };
  const strip=(o0,o1,y0,y1,c)=>{ const s=new T.Shape(); [...run(o0),...run(o1).reverse()].forEach((p,i)=>i?s.lineTo(X(p),-Z(p)):s.moveTo(X(p),-Z(p))); s.closePath();
    const m=add(new T.Mesh(new T.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false}),v3Mat(c))); m.rotation.x=-Math.PI/2; m.position.y=y0; return m; };
  strip(f+.1,f+.5,0,1.9,wallC);
  const rows=['#a3afbf','#97a4b5','#8b98aa','#7f8c9f','#738094','#677489']; rows.forEach((c,i)=>strip(f+5+i*2,f+7+i*2,0,1.6+i*1.15,c));
  // The backstop net behind home plate.
  { const pts=[]; for(let i=0;i<=16;i++){ const w=Math.PI*3/4-i*Math.PI/2/16; pts.push({x:HP.x+(f+.3)*Math.cos(w),y:HP.y+(f+.3)*Math.sin(w)}); }
    for(let i=0;i<16;i++){ const a=pts[i], b=pts[i+1], L=Math.hypot(b.x-a.x,b.y-a.y), m=add(new T.Mesh(new T.PlaneGeometry(L,11),bs3NetMat())); m.position.set((X(a)+X(b))/2,7.4,(Z(a)+Z(b))/2); m.rotation.y=-Math.atan2(b.y-a.y,b.x-a.x); if(i%4===0) add(v3Rod([X(a),0,Z(a)],[X(a),13,Z(a)],.16,'#475569')); }
    const z=pts[16]; add(v3Rod([X(z),0,Z(z)],[X(z),13,Z(z)],.16,'#475569')); }
  // Dugouts where the drawing has them: a back wall, a bench and a roof in the team's color.
  for(const sx of [-1,1]){ const t0=BASE*.22, t1=BASE*.62, L=t1-t0, c=spot(sx,(t0+t1)/2,f+2.4), d=new T.Group(); d.position.set(X(c),0,Z(c)); d.rotation.y=sx*Math.PI/4; add(d);
    // in the dugout's own frame x runs along the foul line and the open side (toward the field) is −z
    const col=teamColor(sx<0?'A':'B'); d.add(v3Box(L,4.6,.3,'#475569',0,2.3,1.9)); for(const s of [-1,1]) d.add(v3Box(.3,4.6,4,'#475569',s*L/2,2.3,0));
    d.add(v3Box(L-1,.3,.9,'#a16207',0,1.2,1.2)); const roof=v3Box(L+1,.35,4.8,col,0,4.8,0); roof.castShadow=true; d.add(roof); }
  // The scoreboard past left-center, light towers, and trees behind the fence.
  { const a=-.3, p=g.pt(a,g.fence(a)+9), b=new T.Group(); b.position.set(X(p),0,Z(p)); b.rotation.y=-a; add(b); const base=wh+3;
    for(const s of [-8,8]) b.add(v3Rod([s,0,-.6],[s,base+9,-.6],.4,'#475569')); b.add(v3Box(26,11,1,'#14281c',0,base+5.5,0));
    const cv=document.createElement('canvas'); cv.width=512; cv.height=208; const x=cv.getContext('2d'); x.fillStyle='#14281c'; x.fillRect(0,0,512,208); x.textBaseline='middle'; x.font='800 24px Helvetica,Arial,sans-serif'; x.fillStyle='#e2e8f0';
    for(let i=1;i<=7;i++) x.fillText(String(i),196+i*30,30); x.fillText('R',446,30); [['B',88],['A',152]].forEach(([t,y])=>{ x.fillStyle=teamColor(t); x.fillRect(16,y-24,12,48); x.fillStyle='#fff'; x.font='800 30px Helvetica,Arial,sans-serif'; x.fillText((G.settings.teams[t].name||'').toUpperCase().slice(0,12),40,y,170); x.fillStyle='#facc15'; for(let i=1;i<=7;i++) x.fillText('0',194+i*30,y); x.fillText('0',444,y); });
    const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; const face=new T.Mesh(new T.PlaneGeometry(25,10.2),new T.MeshBasicMaterial({map:t})); face.position.set(0,base+5.5,.52); b.add(face); }
  for(const [a,r] of [[-.78,g.line+16],[.78,g.line+16],[-.42,g.cf+12],[.42,g.cf+12]]){ const p=g.pt(a,r), H=46; add(v3Rod([X(p),0,Z(p)],[X(p),H,Z(p)],.5,'#94a3b8')); const m=add(v3Box(9,4.4,.8,'#fefce8',X(p),H+1.6,Z(p))); m.rotation.y=-a; }
  if(!plain) for(let i=0;i<34;i++){ const a=-.98+i*1.96/33, k=(i*37%11)/11, r=g.fence(bs3Clamp(a,-.785,.785))+22+k*16, p=g.pt(a,r), h=11+k*8; if(Math.abs(a+.3)<.13) continue;
    add(v3Rod([X(p),0,Z(p)],[X(p),h*.5,Z(p)],.5,'#5b4630')); const m=add(new T.Mesh(new T.SphereGeometry(h*.42,10,8),v3Mat(i%3?'#2c6b35':'#357a3c'))); m.scale.y=1.25; m.position.set(X(p),h*.8,Z(p)); }
};
function bs3NetMat(){ if(!V3.bsNet){ const T=V3.T, cv=document.createElement('canvas'); cv.width=cv.height=32; const x=cv.getContext('2d'); x.strokeStyle='#e2e8f0'; x.lineWidth=2.5; x.strokeRect(0,0,32,32); const t=new T.CanvasTexture(cv); t.wrapS=t.wrapT=1000; t.repeat.set(6,14); V3.bsNet=new T.MeshBasicMaterial({map:t,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false}); } return V3.bsNet; }

/* ---- the ball and the gear ---- */
// A white baseball with red stitches, or a yellow softball.
export function bs3BallMesh(r){ const T=V3.T, soft=bs3Soft(), key=soft?'bsSoftball':'bsBall'; if(!V3[key]){ const cv=document.createElement('canvas'); cv.width=128; cv.height=64; const x=cv.getContext('2d'); x.fillStyle=soft?'#dcf03c':'#fdfdfb'; x.fillRect(0,0,128,64); x.strokeStyle='#dc2626'; x.lineWidth=3;
    for(const o of [0,Math.PI]){ x.beginPath(); for(let u=0;u<=128;u+=4){ const v=32+Math.sin(u/128*Math.PI*4+o)*17; u?x.lineTo(u,v):x.moveTo(u,v); } x.stroke(); }
    const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; V3[key]=new T.MeshLambertMaterial({map:t,emissive:soft?'#4a5210':'#555555'}); }
  return new T.Mesh(new T.SphereGeometry(r,16,12),V3[key]); }
SCENE3D.ball=o=>{ const T=V3.T, g=new T.Group(), S=bs3S();
  if(o&&o.type==='pucks'){ const b=v3Cyl(.62*S,.5*S,1.1*S,'#1d4ed8',18); b.position.y=.55*S; g.add(b); // a bucket of balls
    for(const [x,y,z] of [[0,.1,0],[.3,0,.1],[-.28,0,.15],[.05,0,-.3],[-.1,.02,.32]]){ const m=bs3BallMesh(.24*S); m.position.set(x*S,(1.12+y)*S,z*S); g.add(m); } return g; }
  const m=bs3BallMesh(bs3R()); m.position.y=bs3R(); g.add(m); g.userData.spin=m; return g; };
SCENE3D.thing=o=>{ const T=V3.T, g=new T.Group(), S=bs3S(), c=o.color, put=()=>{ g.position.set(v3X(o.x),0,v3Z(o.y)); g.rotation.y=-(o.rot||0)*Math.PI/180; g.scale.setScalar(S*(o.scale||1)); return {g}; };
  const net=(w,h,x,y,z)=>{ const m=new T.Mesh(new T.PlaneGeometry(w,h),bs3NetMat()); m.rotation.y=Math.PI/2; m.position.set(x,y,z); g.add(m); }, rod=(a,b,r=.09,k='#cbd5e1')=>g.add(v3Rod(a,b,r,k));
  if(o.type==='net'){ // an L-screen, 7 ft tall with the notch the pitcher throws through
    rod([0,0,-3.5],[0,7,-3.5]); rod([0,7,-3.5],[0,7,0]); rod([0,7,0],[0,4,0]); rod([0,4,0],[0,4,3.5]); rod([0,4,3.5],[0,0,3.5]); rod([0,.1,-3.5],[0,.1,3.5]); net(3.5,7,0,3.5,-1.75); net(3.5,4,0,2,1.75);
    for(const z of [-3.5,3.5]) rod([0,.1,z],[-2.4,.1,z]); rod([0,5,-3.5],[-2.4,.1,-3.5]); return put(); }
  if(o.type==='minigoal'){ for(const z of [-3.5,3.5]){ rod([0,0,z],[0,7,z],.09,'#dc2626'); rod([0,.1,z],[-2,.1,z],.09,'#dc2626'); } rod([0,7,-3.5],[0,7,3.5],.09,'#dc2626'); net(7,7,-.4,3.5,0); return put(); }
  if(o.type==='rebounder'){ g.rotation.order='YXZ'; for(const x of [-3,3]){ rod([x,.4,0],[x,5,-1.2],.09,c||'#334155'); rod([x,3,-.7],[x,0,-2.4],.07,c||'#334155'); } rod([-3,5,-1.2],[3,5,-1.2],.09,c||'#334155'); rod([-3,.4,0],[3,.4,0],.09,c||'#334155');
    const m=new T.Mesh(new T.PlaneGeometry(6,4.7),bs3NetMat()); m.position.set(0,2.7,-.6); m.rotation.x=-.25; g.add(m); return put(); }
  if(o.type==='tee'){ g.add(v3Box(1.5,.2,1.5,'#111827',0,.1,0)); const p=v3Cyl(.12,.16,2.4,'#1f2937',12); p.position.y=1.3; g.add(p); return put(); }
  if(o.type==='base'){ const m=v3Box(1.6,.4,1.6,'#ffffff',0,.2,0); m.rotation.y=Math.PI/4; g.add(m); return put(); }
  if(o.type==='disc'){ const m=new T.Mesh(new T.CylinderGeometry(.6,.9,.25,18),v3Mat(c||'#facc15')); m.position.y=.13; g.add(m); return put(); }
  if(o.type==='ladder'){ for(const z of [-1.3,1.3]) g.add(v3Box(12,.08,.14,'#334155',0,.05,z)); for(let i=0;i<6;i++) g.add(v3Box(.25,.1,2.6,c||'#facc15',-6+i*2.4,.05,0)); return put(); }
  if(o.type==='hurdle'){ for(const x of [-2.6,2.6]){ rod([x,0,-.8],[x,0,.8]); rod([x,0,0],[x,1.6,0]); } g.add(v3Box(5.2,.3,.12,c||'#f97316',0,1.6,0)); return put(); }
  return undefined; };

/* ---- what happens in this step: who throws, pitches, hits and catches, and where the ball is ---- */
const BS3_HIT=k=>k==='grounder'||k==='fly', BS3_GAP=.4; // the pause the animation leaves between steps (anim.js)
export const bs3Off=o=>o.type==='player'&&(o.role==='B'||o.role==='R');
const bs3Near=(pos,p,r,ok)=>{ let best=null, bd=r; for(const o of G.drill.objects) if((o.type==='player'||o.type==='coach')&&(!ok||ok(o))){ const q=(pos&&pos[o.id])||o, d=Math.hypot(q.x-p.x,q.y-p.y); if(d<bd){ bd=d; best=o; } } return best; };
// Who hits a ball that starts at p: the batter or a coach there, else whoever is closest.
const bs3Hitter=(pos,p,r)=>bs3Near(pos,p,r,o=>o.type==='coach'||o.role==='B')||bs3Near(pos,p,r);
// The rubber is drawn at each field size's real distance, but the pitcher's usual spot (58 ft on a
// 90 ft diamond) is the same on all of them. In 3D a pitcher on that spot stands on the rubber: how
// far to move someone at (x,y), fading out as they leave the spot.
const bs3Rubber=p=>{ const y0=HP.y-58*U, k=bs3Clamp(1.6-Math.hypot(p.x-HP.x,p.y-y0)/3.5); return (fieldGeom().rubber.y+.3-y0)*k; };
// Seconds into the step. Below 0 is the pause before it, which is when a thrower winds up. A video
// (view3d.js v3Record) shows the pause as time 0, so there it is read from the clock.
const bs3Seen={si:-1,at:0};
function bs3Tau(){ const A=G.A; if(!V3.rec||A.t!==0){ bs3Seen.si=V3.rec?bs3Seen.si:-1; return A.t; } if(bs3Seen.si!==A.si){ bs3Seen.si=A.si; bs3Seen.at=performance.now(); }
  return Math.min(0,(A.si?-BS3_GAP:-1)+(performance.now()-bs3Seen.at)/1000*(G.speedMul||1)); }
// The ball lines of a step, with who starts and ends each one (kept on the step).
function bs3Lines(st){ if(st._bs) return st._bs; const end={...st.startPos}, out=[]; for(const t of st.tracks) if(t.actor) end[t.actor]=t.S.pts[t.S.pts.length-1];
  let gi=0; for(const tr of st.tracks){ const k=tr.l.kind, key=tr.actor||'g'+gi++; if(isCarry(k)&&!tr.puck) gi++; if(isSkate(k)) continue;
    const p0=tr.S.pts[0], p1=tr.S.pts[tr.S.pts.length-1], hit=BS3_HIT(k), R=6*Math.max(1,G.settings.size);
    const from=(hit&&bs3Hitter(st.startPos,p0,R))||bs3Near(st.startPos,p0,R,o=>!bs3Off(o))||bs3Near(st.startPos,p0,R);
    const to=bs3Near(end,p1,5.2,o=>o!==from&&!bs3Off(o));
    out.push({tr,k,hit,key,p0,p1,len:tr.S.len,dir:Math.atan2(p1.y-p0.y,p1.x-p0.x),from:from&&from.id,to:to&&to.id,start:tr.delay||0,end:(tr.delay||0)+(tr.move||tr.dur)}); }
  return st._bs=out; }
// The hit that follows a pitch in the next step, if there is one.
const bs3HitOf=(i,p)=>{ const n=G.A.steps[i+1]; return n&&p.k==='pitch'?bs3Lines(n).find(h=>h.hit&&h.start===0&&Math.hypot(h.p0.x-p.p1.x,h.p0.y-p.p1.y)<6):null; };
// How high a ball is, in units, a share f of the way along its line.
function bs3Height(b,f){ const S=bs3S(), L=b.len, sb=bs3Soft(), a=b.k==='pitch'?(sb?2.4:5.9)*S+bs3Ground(b.p0.x,b.p0.y+bs3Rubber(b.p0)):b.hit?2.7*S:6*S;
  if(b.k==='grounder'){ // off the bat to the grass, then hops that get lower and shorter
    const e=b.to?.7*S:bs3R(), g0=.1; if(f<g0) return bs3Lerp(a,bs3R(),Math.pow(f/g0,.8)); const u=(f-g0)/(1-g0), n=Math.max(2,Math.round(L/11)), h=Math.abs(Math.sin(Math.PI*n*Math.pow(u,.85)));
    return bs3R()+h*(1-u)*(1-u*.4)*2.6*S+(e-bs3R())*Math.pow(u,6); }
  const e=b.to?(b.k==='fly'?6.3:b.k==='pitch'?2.5:4.4)*S:b.k==='pitch'?2.6*S:bs3R();
  const drive=b.k==='fly'&&G.drill.objects.some(o=>(o.type==='minigoal'||o.type==='net')&&Math.hypot(o.x-b.p1.x,o.y-b.p1.y)<7); if(drive&&!b.to) return bs3Lerp(a,2.6*S,f)+.2*L*f*(1-f); // hit into a net: a low line drive
  const arc=b.k==='fly'?Math.max(12,.36*L):b.k==='pitch'?(sb?.05:.025)*L:.075*L+.4; // a fly ball hangs: its top is about a third of its distance
  return bs3Lerp(a,e,f)+4*arc*f*(1-f); }
let bs3Memo={};
export function bs3State(){ const F=G.A?G.frame:null; if(F&&bs3Memo.F===F&&bs3Memo.t===G.A.t&&!V3.rec) return bs3Memo;
  const s={F,t:G.A?G.A.t:0,tau:0,thr:new Map(),rec:new Map(),balls:new Map(),hold:new Map(),look:null,vis:null}; bs3Memo=s;
  const pos=F?F.pos:{}, P=o=>pos[o.id]||o, S=bs3S();
  if(F){ const A=G.A, st=A.steps[A.si], tau=s.tau=bs3Tau(), cont=(A.playing&&!A.once)||!!V3.rec, lines=bs3Lines(st);
    // A pitch that is about to be hit takes the pause too: a longer wind-up, and the ball reaches the
    // plate just as the next step's hit starts, so it never hangs in the air.
    const time=(b,i,step)=>{ if(cont&&bs3HitOf(i,b)){ const e=step.dur+BS3_GAP; return [Math.max(.1,e-Math.max(.45,(b.end-b.start)*.85)),e]; } return [cont?b.start:b.start+Math.min(.3,(b.end-b.start)*.27),b.end]; };
    const prev=A.si>0?A.steps[A.si-1]:null, late=cont&&tau<0&&prev?bs3Lines(prev).find(b=>bs3HitOf(A.si-1,b)):null;
    const put=(b,rel,end,t)=>{ const f=bs3Clamp((t-rel)/(end-rel)), q=at(b.tr.S,f*b.len); return {f,x:q.x,y:q.y+(b.hit?0:bs3Rubber(b.p0)*(1-f)),h:bs3Height(b,f)}; };
    for(const b of lines){ const [rel,end]=time(b,A.si,st), tw=tau-rel; if(b.from&&(!s.thr.has(b.from)||s.thr.get(b.from).tw>.6)) s.thr.set(b.from,{b,tw}); if(b.to) s.rec.set(b.to,{b,tt:tau-end,f:bs3Clamp(tw/(end-rel))});
      if(tau<b.start&&!b.hit&&!(b.start===0)) continue; // delayed: still in the hand
      if(tw<0){ if(!b.hit){ if(b.from) s.hold.set(b.from,b.key); s.balls.set(b.key,{x:b.p0.x,y:b.p0.y,h:4*S,held:b.from}); if(bs3HitOf(A.si,b)) F.hl=new Set(b.from?[b.from]:[]); continue; } /* still in the hand */ const tee=G.drill.objects.find(o=>o.type==='tee'&&Math.hypot(o.x-b.p0.x,o.y-b.p0.y)<6), hb=late&&bs3HitOf(A.si-1,late)===b;
        if(hb||tee) continue; if(prev&&bs3Lines(prev).some(x=>bs3HitOf(A.si-1,x)===b)){ s.balls.set(b.key,{...put(b,rel,end,rel),fly:true}); continue; } // stepping: the pitch waits at the plate for the swing
        const u=bs3Clamp(1+tw/.55), d=b.dir+bs3Hand(b.from,b.p0)*Math.PI/2; // a fungo: tossed up, then hit
        if(tw>-.55) s.balls.set(b.key,{x:b.p0.x+Math.cos(d)*2.9*S,y:b.p0.y+Math.sin(d)*2.9*S,h:(2.7+2.6*Math.sin(Math.PI*u))*S,fly:true}); continue; }
      const p=put(b,rel,end,tau); if(b.hit){ const d=b.dir+bs3Hand(b.from,b.p0)*Math.PI/2, k=Math.pow(1-p.f,5)*2.9*S; p.x+=Math.cos(d)*k; p.y+=Math.sin(d)*k; }
      if(p.f<1){ s.balls.set(b.key,{...p,fly:true,b}); if(cont&&bs3HitOf(A.si,b)) F.hl=new Set(); } else if(!b.to) s.balls.set(b.key,{...p,b}); }
    if(late){ F.hl=new Set(); const h=bs3HitOf(A.si-1,late), [rel,end]=time(late,A.si-1,prev), t=prev.dur+BS3_GAP+tau, p=put(late,rel,end,t); s.balls.set(h.key,{...p,fly:true,b:late}); if(late.from) s.thr.set(late.from,{b:late,tw:t-rel}); if(late.to&&late.to!==late.from) s.rec.set(late.to,{b:late,tt:t-end,f:p.f}); }
    // a batter times the pitch: contact is the end of the pitch, which is the hit's start
    for(const b of lines){ const h=bs3HitOf(A.si,b); if(h&&h.from&&cont) s.thr.set(h.from,{b:h,tw:tau-(st.dur+BS3_GAP)}); }
  }
  // Balls that are not in the air: in the glove of the fielder or coach beside them, on a tee, or on the ground.
  const rest=(key,p,o)=>{ if(s.balls.has(key)) return; const w=bs3Near(pos,p,5.4,q=>!bs3Off(q)), tee=G.drill.objects.find(q=>q.type==='tee'&&Math.hypot(q.x-p.x,q.y-p.y)<4.5);
    if(tee&&(!F||!w||Math.hypot(P(w).x-p.x,P(w).y-p.y)>2)) return s.balls.set(key,{x:tee.x,y:tee.y,h:2.5*S+bs3R()});
    if(w&&!s.hold.has(w.id)){ s.hold.set(w.id,key); s.balls.set(key,{x:p.x,y:p.y,h:4*S,held:w.id}); return; }
    s.balls.set(key,{x:p.x,y:p.y,h:bs3R()+bs3Ground(p.x,p.y)}); };
  for(const o of G.drill.objects) if(o.type==='puck') rest(o.id,P(o),o);
  if(F) F.ghosts.forEach((q,i)=>{ if(q.puck) rest('g'+i,q); });
  // Everyone watches the ball: the one in the air, else the one someone is holding.
  const bs=[...s.balls.values()]; s.look=bs.find(b=>b.fly)||bs.find(b=>b.held)||bs[0]||HP; return s; }
// After everyone is placed: put each ball where bs3State says (view3d.js calls this every frame).
SCENE3D.frame=()=>{ const s=bs3State(); for(const [key,b] of s.balls){ const e=V3.objs.get(key)||(key[0]==='g'?V3.ghosts[+key.slice(1)]:null); if(!e||!e.g.userData.spin) continue;
    e.g.visible=!b.held; const c=V3.cam.position, k=bs3Clamp(Math.hypot(c.x-v3X(b.x),c.y-b.h,c.z-v3Z(b.y))/110,V3.ath&&v3Look()==='lifelike'?.5:1,2.6); e.g.scale.setScalar(k); // drawn bigger from far away, so a fly ball can be followed, and nearer its real size up close to Lifelike players
    e.g.position.set(v3X(b.x),Math.max(0,b.h-bs3R()*k),v3Z(b.y)); if(b.fly){ e.g.userData.spin.rotation.z-=.35; e.g.userData.spin.rotation.x+=.12; } } };
// Play in 3D starts with a moment for the first wind-up.
const bs3Lead=G.hooks.lead; G.hooks.lead=()=>{ const n=bs3Lead?bs3Lead():0; if(G.cam!=='3d'||!G.A) return n; const b=bs3Lines(G.A.steps[0]).find(x=>x.start===0); return b?Math.max(n,.7):n; };

/* ---- the players: the shared basic figure in a baseball uniform ---- */
// Which side of the plate someone bats from: 1 right-handed (left of the plate, or anyone hitting
// fungoes), −1 left-handed. A left-handed batter is the same figure mirrored.
function bs3Hand(id,p){ const o=G.drill.objects.find(q=>q.id===id); return o&&o.role==='B'&&Math.abs(p.y-HP.y)<5&&p.x>HP.x+.5&&p.x<HP.x+6?-1:1; }
export const bs3Hits=o=>G.drill.lines.some(l=>BS3_HIT(l.kind)&&l.points[0]&&bs3Hitter(null,l.points[0],6)===o);
SCENE3D.figure=o=>bs3Simple(o); // players3d.js adds the Lifelike look
export function bs3Simple(o){ const T=V3.T, e=v3FigureCourt(o), coach=e.coach, off=bs3Off(o), catcher=o.role==='C'&&!coach, jersey=coach?(o.color||'#334155'):(o.color||teamColor(o.team));
  const pants=v3Mat(coach?'#374151':off?'#d1d5db':'#f8fafc'), sock=v3Mat(coach?'#1f2937':jersey), shoe=v3Mat('#111827');
  // Long pants, team socks and dark cleats over the shared figure's shorts.
  for(const L of e.legs){ L.children[0].material=pants; if(e.tail&&!coach){ L.children[0].scale.y=1.7; L.children[0].position.y=-.28; } /* the women's shorts are short: reach the pants */ L.children[1].material=pants; L.children[1].scale.set(1.2,1,1.2); const k=L.userData.knee.children; k[0].material=pants; k[1].material=catcher?sock:pants; k[1].scale.set(1.12,1,1.12); k[2].material=sock; L.userData.ank.children[0].material=shoe;
    if(catcher){ L.userData.knee.add(v3Box(.14,1.25,.5,jersey,.26,-.62,0)); L.userData.knee.add(v3Box(.3,.5,.56,jersey,.18,0,0)); } } // shin guards
  const up=e.up, half=(r,c,k=.5)=>new T.Mesh(new T.SphereGeometry(r,18,12,0,Math.PI*2,0,Math.PI*k),v3Mat(c));
  if(off){ const h=half(.54,jersey,.6); h.position.y=2.72; up.add(h); up.add(v3Box(.45,.07,.6,jersey,.55,2.78,0)); for(const z of [-.44,.44]) up.add(v3Box(.36,.42,.1,jersey,.02,2.55,z)); } // a batting helmet with ear flaps
  else if(catcher){ const h=half(.55,jersey,.62); h.position.y=2.7; up.add(h); for(const y of [2.45,2.62,2.8]) up.add(v3Box(.07,.06,.62,'#94a3b8',.55,y,0)); for(const z of [-.28,0,.28]) up.add(v3Box(.07,.5,.06,'#94a3b8',.56,2.62,z));
    const cp=v3Box(.3,1.6,1.2,jersey,.62,1.15,0); up.add(cp); for(const y of [.65,1.05,1.45]) up.add(v3Box(.04,.05,1.1,'#f8fafc',.79,y,0)); }
  else { const h=half(.49,jersey); h.position.y=2.78; up.add(h); up.add(v3Box(.5,.06,.58,jersey,.58,2.82,0)); } // a cap
  // Arms: view units are "figure feet"; the glove goes on the left hand (index 0).
  for(const a of e.arms) a.children[0].children[0].scale.set(1.08,1,1.08);
  const el0=e.arms[0].userData.el, el1=e.arms[1].userData.el, held=()=>bs3BallMesh(bs3Soft()?.38:.3);
  if(!off){ const gl=new T.Mesh(new T.SphereGeometry(catcher?.55:.46,14,10),v3Mat(catcher?'#7c2d12':'#92400e')); gl.scale.set(.55,1,.95); gl.position.set(.08,-1.3,0); el0.add(gl); e.gball=held(); e.gball.position.set(.32,-1.35,0); el0.add(e.gball); e.hball=held(); e.hball.position.set(.05,-1.34,0); el1.add(e.hball); e.gball.visible=e.hball.visible=false; }
  // A bat for batters, and for a coach who hits ground balls or fly balls.
  if(o.role==='B'||bs3Hits(o)){ const b=new T.Group(); b.rotation.order='YZX'; const rod=(r1,r2,l,x,c)=>{ const m=v3Cyl(r1,r2,l,c,12); m.rotation.z=-Math.PI/2; m.position.x=x; b.add(m); }; rod(.075,.06,1.1,.35,'#111827'); rod(.16,.075,1.0,1.35,'#c8914f'); rod(.15,.16,1.0,2.3,'#c8914f'); up.add(b); e.bat=b; if(coach){ el0.children.filter(m=>m.isMesh&&m.material===v3Mat('#92400e')).forEach(m=>el0.remove(m)); } }
  e.up.rotation.order='ZYX'; e.body.rotation.order='YZX'; e.P={}; e.pose=bs3Pose; e.o=o; bs3Pose(e,{ph:0,mv:0}); return e; };

// The Lifelike players (players3d.js) use the same poses on a real body: e.reach places a hand there, and a
// left-handed batter swaps arms and legs (a mirrored body would show its number backwards).
// Put a hand at a spot in the upper body's frame (x forward, y up, z right), bending the elbow.
const BS3_A1=1.05, BS3_A2=1.2;
function bs3Reach(arm,x,y,z){ const T=V3.T, s=arm.position, v=new T.Vector3(x-s.x,y-s.y,z-s.z), D=bs3Clamp(v.length(),.45,BS3_A1+BS3_A2-.02), u=arm.userData; v.normalize();
  arm.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),v); const a=Math.acos(bs3Clamp((BS3_A1*BS3_A1+D*D-BS3_A2*BS3_A2)/(2*BS3_A1*D),-1,1)), b=Math.PI-Math.acos(bs3Clamp((BS3_A1*BS3_A1+BS3_A2*BS3_A2-D*D)/(2*BS3_A1*BS3_A2),-1,1));
  u.sw.rotation.z=-a; u.el.rotation.z=b; }
// Keyed poses. Each is [left hand x,y,z, right hand x,y,z, turn of the upper body, lean forward, crouch].
const BS3_POSE={
  stand:[.45,.55,-.8,.45,.55,.8,0,.06,.12], ready:[1.15,.55,-.55,1.05,.5,.5,0,.5,.75], outf:[.9,.8,-.5,.8,.75,.45,0,.28,.45],
  lead:[.7,.3,-1.1,.7,.3,1.1,0,.42,.8], field:[1.5,-.75,-.25,1.25,-.35,.25,0,.95,1.35], catch:[1.7,2.05,-.35,1.35,1.75,.15,0,.1,.3],
  flyc:[1.05,3.7,-.45,.75,3.35,.2,0,-.12,.15], squat:[1.65,1.35,-.35,.1,.35,.95,0,.3,2.15], receive:[2.1,1.45,-.3,.2,.4,.9,0,.42,2.05],
  load:[1.5,2.2,-.75,-1.0,2.55,1.1,-.95,-.05,.35], rel:[.75,1.3,-.9,1.35,3.2,.75,.3,.28,.4], follow:[.1,1.2,-1.0,1.35,.5,-.55,.75,.62,.45],
  set:[.6,1.45,-.12,.6,1.4,.12,0,.05,.12], kick:[.75,1.9,-.25,.45,1.8,.25,-1.0,-.08,.1],
  tag:[1.6,.1,-.2,1.3,.3,.2,0,.75,.9], slide:[-.3,2.7,-1.0,-.5,2.5,1.0,0,.5,0],
  bat:[.35,1.95,.62,.3,2.12,.72,-.35,.2,.55], hit:[1.5,1.15,.05,1.4,1.2,.2,.55,.2,.5], thru:[.35,2.2,-.7,.45,2.1,-.65,1.35,.02,.3]};
const bs3Mix=(a,b,k)=>{ k=bs3Clamp(k); return a.map((v,i)=>v+(b[i]-v)*k); };
// The bat's [turn, height] in the hands for the stance, contact and the follow-through.
const BS3_BAT={bat:[-2.3,1.05],hit:[-.55,-.05],thru:[1.2,.45]};
const bs3Turn=(a,b,k)=>{ const d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; return a+d*k; };
export function bs3Pose(e,s){ const {ph=0,mv=0,kind,f=0}=s, o=e.o, st=bs3State(), F=st.F, me=(F&&F.pos[o.id])||o, P=e.P, K=BS3_POSE, off=bs3Off(o), S=bs3S(), sb=bs3Soft();
  const th=st.thr.get(o.id), rc=st.rec.get(o.id), H=V3.head.get(o.id)??0, moving0=mv>.12;
  const lookA=Math.hypot(st.look.x-me.x,st.look.y-me.y)>1.5?Math.atan2(st.look.y-me.y,st.look.x-me.x):Math.atan2(HP.y-me.y,HP.x-me.x);
  let p=e.coach?K.stand:K.ready, yaw=lookA, r=.22, bat=null, hand=1, legK=0, arm=null, lay=0, hball=false, gball=st.hold.has(o.id), run=mv;
  // Between plays: infielders ready low, outfielders taller, the catcher in a squat, runners on a lead.
  if(o.type==='player'){ if(/^[LCR]F$|^OF$/.test(o.role)) p=K.outf; else if(o.role==='C'&&Math.hypot(me.x-HP.x,me.y-HP.y)<8) p=K.squat; else if(o.role==='P') p=K.set; else if(o.role==='R') p=K.lead; }
  if(gball&&o.role!=='P'&&p!==K.squat) p=K.stand;
  // A batter in the box (or a coach with a bat) stands sideways to where the ball is going.
  const hits=e.bat&&(th&&th.b.hit?th.b:null), inBox=o.role==='B'&&Math.abs(me.x-HP.x)<5&&Math.abs(me.y-HP.y)<5;
  if(e.bat&&!moving0&&(inBox||hits||o.role!=='B')){ hand=bs3Hand(o.id,me); const d=hits&&!inBox?hits.dir:e.coach?(e.aim=e.aim??bs3HitDir(o)):inBox?-Math.PI/2:bs3HitDir(o); if(inBox||hits||(F&&!st.hold.has(o.id))||!F){ p=K.bat; bat=BS3_BAT.bat; yaw=d+hand*Math.PI/2; } }
  if(moving0&&kind!=='back'&&!(rc&&rc.f>.8)) yaw=H;
  if(moving0||run>.05){ const w=ph*2.3, a=Math.sin(w)*.75, c=mv; p=bs3Mix(p,[.35-a,1.05+Math.max(0,-a)*.7,-.75,.35+a,1.05+Math.max(0,a)*.7,.75,0,kind==='back'?.3:.24,kind==='back'?.6:.18],kind==='back'?c*.5:c); }
  if(rc){ const b=rc.b, left=-rc.tt; // seconds until the ball gets here
    if(left<(b.k==='fly'?.9:.55)&&left>-.35){ const q=b.k==='grounder'?K.field:b.k==='fly'?K.flyc:b.k==='pitch'?K.receive:o.role==='C'&&p===K.squat?K.receive:K.catch; p=bs3Mix(p,q,b.k==='grounder'?1:1-run*.25); r=.3; yaw=lookA; } }
  if(th&&th.b.hit&&e.bat&&th.tw<.45){ const w=th.tw; hand=bs3Hand(o.id,th.b.p0); yaw=(inBox?-Math.PI/2:th.b.dir)+hand*Math.PI/2; r=.55;
    if(w<-.2){ p=K.bat; bat=BS3_BAT.bat; } else if(w<0){ const k=(w+.2)/.2; p=bs3Mix(K.bat,K.hit,k); bat=bs3Mix(BS3_BAT.bat,BS3_BAT.hit,k); r=1; } else { const k=w/.22; p=bs3Mix(K.hit,K.thru,k); bat=bs3Mix(BS3_BAT.hit,BS3_BAT.thru,k); r=1; } }
  else if(th&&!th.b.hit&&th.tw<.5&&th.tw>-1.2){ const w=th.tw, pit=th.b.k==='pitch', d=th.b.dir; yaw=d; r=.45; gball=false; hball=w<0;
    if(pit&&sb){ // softball: the arm goes once round, and lets go at the hip
      p=w<-.5?K.set:bs3Mix(K.set,[1.2,1.6,-.7,0,0,0,-.35,.12,.35],(w+.5)/.15); if(w>-.45) arm=w<0?-Math.PI*2*(1+w/.45):-Math.min(2.2,w*9); hball=w<0; }
    else if(pit){ if(w<-.8){ p=K.set; } else if(w<-.4){ p=bs3Mix(K.set,K.kick,(w+.8)/.25); legK=bs3Clamp((w+.8)/.25); } else if(w<-.13){ p=bs3Mix(K.kick,K.load,(w+.4)/.22); legK=1-bs3Clamp((w+.4)/.25); } else if(w<0) p=bs3Mix(K.load,K.rel,(w+.13)/.13); else p=bs3Mix(K.rel,K.follow,w/.16); }
    else if(w<-.12) p=bs3Mix(K.stand,K.load,(w+.42)/.22); else if(w<0) p=bs3Mix(K.load,K.rel,(w+.12)/.12); else p=bs3Mix(K.rel,w>.3?K.stand:K.follow,w>.3?1:w/.16); }
  else if(kind==='slide'&&f>.45){ lay=bs3Clamp((f-.45)/.2); p=bs3Mix(p,K.slide,lay); run*=1-lay; yaw=H; }
  else if(kind==='carry'&&f>.75) p=bs3Mix(p,K.tag,(f-.75)/.2);
  if(kind==='slide'&&f>=1){ lay=1; p=K.slide; yaw=H; }
  // Ease toward the target, quicker in a throw or a swing, so one pose flows into the next.
  let busy=false; const ease=(k,v,q=r)=>{ const w=P[k]===undefined?v:P[k], n=w+(v-w)*q; P[k]=n; if(Math.abs(v-n)>.01) busy=true; return n; };
  const v=p.map((x,i)=>ease('p'+i,x)); P.yaw=P.yaw===undefined?yaw:bs3Turn(P.yaw,yaw,Math.min(.5,r)); if(Math.abs(bs3Turn(P.yaw,yaw,1)-P.yaw)>.01) busy=true;
  const flip=e.ath&&hand<0?-1:1, put=(i,x,y,z)=>e.ath?e.reach(flip<0?1-i:i,x,y,z*flip):bs3Reach(e.arms[i],x,y,z);
  e.bs={th,rc,p,hand,bat,arm,run,lay,legK,flip,gball,hball,squat:p===K.squat||v[8]>1.7,hits:inBox||!!hits,look:st.look,me}; // for players3d.js
  e.body.rotation.y=H-P.yaw; e.body.scale.z=e.ath?1:hand; e.up.rotation.y=v[6]*flip; e.up.rotation.z=-v[7];
  put(0,v[0],v[1],v[2]); put(1,v[3],v[4],v[5]);
  if(arm!=null){ const a=e.arms[1]; put(1,a.position.x+2*Math.sin(-arm),a.position.y+(e.ath?1:0)-2*Math.cos(arm),a.position.z+.1); }
  if(e.bat){ e.bat.visible=!!bat; if(bat){ e.bat.position.set((v[0]+v[3])/2,(v[1]+v[4])/2-(e.ath?1:0),(v[2]+v[5])/2*flip); e.bat.rotation.y=bat[0]*flip; e.bat.rotation.z=bat[1]; } }
  if(e.tail) e.tail.rotation.z=-.18-run*.3*Math.abs(Math.sin(ph*2.3));
  if(e.gball){ e.gball.visible=gball&&!hball; e.hball.visible=hball; }
  // Legs: running strides, a wide low stance, the pitcher's leg kick, and a feet-first slide.
  const w=ph*2.3, cr=v[8], lk=ease('lk',legK,.4), ly=ease('ly',lay,.35); let low=9;
  e.legs.forEach((L,i)=>{ const u=L.userData, sg=Math.sin(w+(i?Math.PI:0)), side=i?1:-1; let a=run*.85*sg+cr*.85*(cr>1.5?.98:.72), k=-(run*(.35+.95*Math.max(0,-Math.cos(w+(i?Math.PI:0))))+cr*1.12);
    if(lk>.01&&i===0){ a=bs3Lerp(a,1.75,lk); k=bs3Lerp(k,-1.7,lk); } if(ly>.01){ a=bs3Lerp(a,i?.75:.1,ly); k=bs3Lerp(k,i?-1.6:-.05,ly); }
    L.rotation.z=a; u.knee.rotation.z=k; u.ank.rotation.z=-(a+k)*.85*(1-ly); L.rotation.x=-side*Math.min(.38,.1+cr*.22)*(1-run)*(1-ly);
    const y=(1.45*Math.cos(a)+1.45*Math.cos(a+k))*Math.cos(L.rotation.x)+.22; if(!(lk>.2&&i===0)) low=Math.min(low,y); });
  if(ly>.01) low=bs3Lerp(low,2.9,ly); for(const L of e.legs) L.position.y=low; e.up.position.y=low;
  e.bs.ly=ly; e.bs.lk=lk; e.bs.cr=cr; e.body.rotation.z=ly*1.2; const dy=o.type==='player'&&o.role==='P'?bs3Rubber(me):0, gy=bs3Ground(me.x,me.y+dy)/S; e.g.position.z=v3Z(me.y+dy); // on the rubber
  e.body.position.y=gy+ly*.45; if(e.ring) e.ring.position.y=.06+gy;
  if(lk>.01||arm!=null) busy=true; return busy||!!(G.A&&G.A.playing); }
// The way a batter or coach away from home plate hits: along their first ground ball or fly ball, else to the outfield.
function bs3HitDir(o){ const l=G.drill.lines.find(l=>BS3_HIT(l.kind)&&Math.hypot(l.points[0].x-o.x,l.points[0].y-o.y)<6); if(!l) return -Math.PI/2; const a=l.points[0], b=l.points[l.points.length-1]; return Math.atan2(b.y-a.y,b.x-a.x); }
