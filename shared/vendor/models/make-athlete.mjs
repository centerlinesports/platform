// Makes athlete.glb: the rigged, skinned player model the 🧊 3D view's "Lifelike" look uses.
// It is our own model, drawn here in code (no third-party art), so it carries no outside license.
//
// One smooth skinned mesh, one draw call per player. The skeleton is the same rig the 3D view
// poses for every look (shared/planner/rig3d.js): bones keep identity rest rotations, the figure
// faces +X, up is +Y and its right side (the stick side) is +Z. Limbs hang straight down at rest,
// so every cross-section below is a horizontal ellipse.
//
// Each vertex carries a _PART number. The app colors the parts per team (pants, socks, helmet,
// gloves...) and maps the jersey and sleeves onto a canvas texture with the player's number,
// so one file dresses every team. How to rebuild it: shared/vendor/models/README.md
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// GLTFExporter reads its own Blob with FileReader, which Node does not have.
globalThis.FileReader = class { readAsArrayBuffer(b){ b.arrayBuffer().then(r=>{ this.result=r; this.onloadend&&this.onloadend(); this.onload&&this.onload({target:this}); }); }
  readAsDataURL(b){ b.arrayBuffer().then(r=>{ this.result='data:application/octet-stream;base64,'+Buffer.from(r).toString('base64'); this.onloadend&&this.onloadend(); this.onload&&this.onload({target:this}); }); } };

export const PART={jersey:0,pants:1,sock:2,skin:3,helmet:4,visor:5,glove:6,boot:7,blade:8,dark:9,sleeve:10,hair:11};

/* ---- the skeleton (feet) ---- */
const HIP=2.9, THIGH=1.3, SHIN=1.3, SH_Y=.95, SH_Z=.82, UPPER=.85, FORE=.8;
const bones={}; const B=(name,parent,x,y,z)=>{ const b=new THREE.Bone(); b.name=name; b.position.set(x,y,z); if(parent) bones[parent].add(b); bones[name]=b; return b; };
B('root',null,0,0,0);
for(const [s,z] of [['L',-.38],['R',.38]]){ B('hip'+s,'root',0,HIP,z); B('knee'+s,'hip'+s,0,-THIGH,0); B('ankle'+s,'knee'+s,0,-SHIN,0); }
B('spine','root',0,HIP,0); B('chest','spine',0,1.0,0); B('neck','chest',0,1.05,0); B('head','neck',0,.3,0);
for(const [s,z] of [['L',-SH_Z],['R',SH_Z]]){ B('sh'+s,'chest',0,SH_Y,z); B('el'+s,'sh'+s,0,-UPPER,0); B('hand'+s,'el'+s,0,-FORE,0); }
const order=Object.keys(bones), idx=n=>order.indexOf(n);
bones.root.updateMatrixWorld(true);
const wpos=n=>new THREE.Vector3().setFromMatrixPosition(bones[n].matrixWorld);
const Y={hip:HIP, knee:HIP-THIGH, ankle:HIP-THIGH-SHIN, spine:HIP, chest:HIP+1, neck:HIP+2.05, head:HIP+2.35, sh:HIP+1+SH_Y, el:HIP+1+SH_Y-UPPER, hand:HIP+1+SH_Y-UPPER-FORE};

/* ---- building blocks ---- */
const P=[], N=[], UV=[], SI=[], SW=[], PT=[], IX=[];
const sm=(a,b,v)=>{ const t=Math.max(0,Math.min(1,(v-a)/(b-a))); return t*t*(3-2*t); };
// Up to four bone weights, normalised.
function put(p,n,uv,w,part){ const e=Object.entries(w).filter(([,v])=>v>1e-3).sort((a,b)=>b[1]-a[1]).slice(0,4), s=e.reduce((a,[,v])=>a+v,0)||1;
  P.push(p.x,p.y,p.z); N.push(n.x,n.y,n.z); UV.push(uv[0],uv[1]); PT.push(part);
  for(let k=0;k<4;k++){ SI.push(e[k]?idx(e[k][0]):0); SW.push(e[k]?e[k][1]/s:0); } return P.length/3-1; }
// A lathe of horizontal elliptical rings around (x0,z0): rings = [[y, rx, rz, dx?]], closed caps optional.
// weight(y,p) gives the bone weights; uvr = [u0,u1,v0,v1] maps the angle and height, or null (a plain part).
function lathe({x0=0,z0=0,rings,seg=20,part,weight,uvr,cap0,cap1,ang0=0,ang1=Math.PI*2}){
  const full=Math.abs(ang1-ang0-Math.PI*2)<1e-6, cols=full?seg+1:seg+1, base=[], yMin=rings[0][0], yMax=rings[rings.length-1][0];
  for(let r=0;r<rings.length;r++){ const [y,rx,rz,dx=0]=rings[r], row=[];
    // Normals from the slope between neighbouring rings.
    const a=rings[Math.max(0,r-1)], b=rings[Math.min(rings.length-1,r+1)], dy=(b[0]-a[0])||1e-3, drx=(b[1]-a[1])/dy, drz=(b[2]-a[2])/dy;
    for(let c=0;c<cols;c++){ const t=ang0+(ang1-ang0)*c/seg, ct=Math.cos(t), st=Math.sin(t);
      const p=new THREE.Vector3(x0+dx+rx*ct,y,z0+rz*st), n=new THREE.Vector3(ct/Math.max(rx,.01),0,st/Math.max(rz,.01)).normalize(); n.y=-(drx*ct*ct+drz*st*st); n.normalize();
      // Jersey u: 0.5 is the middle of the back (-X), so the seam is at the front.
      const th=Math.atan2(st,-ct), u=uvr?uvr[0]+(uvr[1]-uvr[0])*((th+Math.PI)/(Math.PI*2)):.95, v=uvr?uvr[2]+(uvr[3]-uvr[2])*((yMax-y)/(yMax-yMin||1)):.95;
      row.push(put(p,n,[u,v],weight(y,p),part)); } base.push(row); }
  for(let r=0;r<rings.length-1;r++) for(let c=0;c<seg;c++){ const a=base[r][c], b=base[r][c+1], d=base[r+1][c], e=base[r+1][c+1]; // rings go top-down or bottom-up: fix winding below
    IX.push(a,d,b, b,d,e); }
  const capAt=(r,up)=>{ const [y,,,dx=0]=rings[r], ctr=put(new THREE.Vector3(x0+dx,y,z0),new THREE.Vector3(0,up?1:-1,0),[.95,.95],weight(y,new THREE.Vector3(x0+dx,y,z0)),part); for(let c=0;c<seg;c++) IX.push(...(up?[ctr,base[r][c],base[r][c+1]]:[ctr,base[r][c+1],base[r][c]])); };
  const up=rings[rings.length-1][0]>rings[0][0];
  if(cap0) capAt(0,!up); if(cap1) capAt(rings.length-1,up);
}
// A rounded box (a squashed lathe with eight segments) for boots, gloves and blades.
function block({cx,cz=0,y0,y1,rx,rz,part,w,seg=12,round=.2,dx0=0}){ const rings=[]; const n=6;
  for(let i=0;i<=n;i++){ const f=i/n, y=y0+(y1-y0)*f, edge=Math.sin(Math.PI*Math.min(1,Math.min(f,1-f)/round*.5)) ; const k=.82+.18*Math.min(1,edge); rings.push([y,rx*k,rz*k,dx0*(1-f)]); }
  lathe({x0:cx,z0:cz,rings,seg,part,weight:()=>w,cap0:true,cap1:true}); }

/* ---- the body ---- */
const side=z=>z<0?'L':'R';
// Legs: breezers (hockey pants) over the thighs, socks over the shin pads, skates.
for(const z of [-.38,.38]){ const S=side(z);
  lathe({z0:z,seg:18,part:PART.pants,rings:[[1.72,.35,.33],[1.95,.4,.38],[2.35,.45,.42],[2.75,.47,.45],[3.0,.46,.44]],cap0:true,
    weight:(y)=>({['hip'+S]:1-sm(2.8,3.05,y)-.35*(1-sm(1.6,1.9,y)),spine:sm(2.8,3.05,y),['knee'+S]:.35*(1-sm(1.6,1.9,y))})});
  lathe({z0:z,seg:16,part:PART.sock,rings:[[.55,.2,.18],[.8,.24,.21],[1.2,.29,.26],[1.55,.31,.29],[1.82,.31,.29]],
    weight:(y)=>({['knee'+S]:sm(.5,.75,y)*(1-sm(1.6,1.85,y)),['hip'+S]:sm(1.6,1.85,y),['ankle'+S]:1-sm(.5,.75,y)})});
  // Skate: boot, tendon guard, toe cap, then the holder and the steel.
  block({cx:.12,cz:z,y0:.3,y1:.78,rx:.46,rz:.19,part:PART.boot,w:{['ankle'+S]:1},round:.35});
  lathe({x0:-.24,z0:z,seg:10,part:PART.boot,rings:[[.7,.12,.15],[.98,.09,.12]],cap1:true,weight:()=>({['ankle'+S]:1})});
  block({cx:.1,cz:z,y0:.08,y1:.32,rx:.5,rz:.06,part:PART.dark,w:{['ankle'+S]:1},round:.3});
  block({cx:.1,cz:z,y0:0,y1:.1,rx:.56,rz:.025,part:PART.blade,w:{['ankle'+S]:1},round:.5}); }
// Pelvis band of the breezers.
lathe({seg:24,part:PART.pants,rings:[[2.62,.56,.76],[2.9,.6,.8],[3.15,.58,.77],[3.3,.54,.72]],cap0:true,
  weight:(y,p)=>{ const leg=1-sm(2.7,3.0,y); return {spine:1-leg,[p.z<0?'hipL':'hipR']:leg*Math.min(1,Math.abs(p.z)/.5)}; }});
// Jersey: loose over shoulder pads, hem over the breezers. Weights: spine low, chest high, the
// shoulder caps follow the arms a little.
lathe({seg:28,part:PART.jersey,uvr:[0,.875,0,.6],
  rings:[[3.02,.55,.78],[3.3,.54,.76],[3.7,.55,.8],[4.1,.58,.9],[4.45,.6,.98],[4.68,.56,1.0],[4.84,.46,.88],[4.95,.3,.5],[5.0,.2,.27]],
  weight:(y,p)=>{ const c=sm(3.4,4.0,y), shw=sm(.62,.95,Math.abs(p.z))*sm(4.3,4.7,y)*.55; return {spine:(1-c)*(1-shw),chest:c*(1-shw),[p.z<0?'shL':'shR']:shw}; }});
// Arms: sleeves (jersey) to the wrist, with elbow pads under them, then the gloves.
for(const z of [-SH_Z,SH_Z]){ const S=side(z);
  lathe({z0:z,seg:16,part:PART.sleeve,uvr:[0,.875,.62,.86],cap1:false,
    rings:[[3.28,.2,.2],[3.6,.23,.23],[3.92,.27,.27],[4.05,.28,.28],[4.3,.29,.29],[4.6,.31,.31],[4.86,.3,.3]],
    weight:(y)=>({['el'+S]:1-sm(3.95,4.15,y),['sh'+S]:sm(3.95,4.15,y)*(1-.3*sm(4.6,4.86,y)),chest:.3*sm(4.6,4.86,y)})});
  // Glove: cuff, then the hand.
  lathe({z0:z,seg:14,part:PART.glove,rings:[[3.04,.22,.22],[3.18,.26,.26],[3.4,.27,.27]],cap0:false,cap1:true,weight:()=>({['hand'+S]:1})});
  block({cx:.06,cz:z,y0:2.72,y1:3.08,rx:.22,rz:.17,part:PART.glove,w:{['hand'+S]:1},round:.4}); }
// Neck and head.
lathe({seg:14,part:PART.skin,rings:[[4.92,.19,.19],[5.15,.17,.17],[5.33,.17,.17]],weight:(y)=>({chest:1-sm(4.95,5.2,y),neck:sm(4.95,5.2,y)*(1-sm(5.2,5.35,y)),head:sm(5.2,5.35,y)})});
const H0=Y.head;
lathe({x0:.03,seg:20,part:PART.skin,cap0:true,cap1:true,weight:()=>({head:1}),
  rings:[[H0-.02,.12,.12],[H0+.06,.25,.22],[H0+.2,.32,.27],[H0+.36,.34,.29],[H0+.52,.31,.28],[H0+.64,.22,.21],[H0+.7,.08,.08]]});
// Nose and eyes.
block({cx:.35,y0:H0+.28,y1:H0+.42,rx:.05,rz:.045,part:PART.skin,w:{head:1},round:.5,seg:8});
for(const z of [-.11,.11]) block({cx:.32,cz:z,y0:H0+.4,y1:H0+.46,rx:.035,rz:.04,part:PART.dark,w:{head:1},round:.5,seg:8});
// Helmet: a shell over the top and back, ear guards, and a visor across the eyes.
lathe({x0:-.02,seg:24,part:PART.helmet,cap1:true,weight:()=>({head:1}),
  rings:[[H0+.3,.37,.33],[H0+.45,.39,.35],[H0+.6,.36,.33],[H0+.72,.27,.26],[H0+.79,.12,.12]]});
for(const z of [-.31,.31]) block({cx:-.04,cz:z,y0:H0+.12,y1:H0+.38,rx:.15,rz:.05,part:PART.helmet,w:{head:1},round:.5,seg:10});
lathe({x0:-.02,seg:16,part:PART.visor,ang0:-.95,ang1:.95,rings:[[H0+.3,.42,.37],[H0+.48,.4,.36]],weight:()=>({head:1})});

/* ---- assemble, bind and export ---- */
const geo=new THREE.BufferGeometry();
geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
geo.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));
geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4)); geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(SW,4));
geo.setAttribute('_part',new THREE.Float32BufferAttribute(PT,1)); geo.setIndex(IX);
// Lathes go bottom-up or top-down; flip any triangle whose face points into its own normal.
{ const ix=geo.index.array, p=geo.attributes.position, n=geo.attributes.normal, a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3(), m=new THREE.Vector3();
  for(let i=0;i<ix.length;i+=3){ a.fromBufferAttribute(p,ix[i]); b.fromBufferAttribute(p,ix[i+1]); c.fromBufferAttribute(p,ix[i+2]);
    const f=b.clone().sub(a).cross(c.clone().sub(a)); m.fromBufferAttribute(n,ix[i]).add(c.fromBufferAttribute(n,ix[i+1])).add(c.fromBufferAttribute(n,ix[i+2]));
    if(f.dot(m)<0){ const t=ix[i+1]; ix[i+1]=ix[i+2]; ix[i+2]=t; } } }
geo.computeBoundingSphere();
const mat=new THREE.MeshStandardMaterial({name:'athlete',color:0xffffff,roughness:.65});
const mesh=new THREE.SkinnedMesh(geo,mat); mesh.name='athlete';
const skel=new THREE.Skeleton(order.map(n=>bones[n]));
const scene=new THREE.Scene(); scene.name='athlete'; const holder=new THREE.Group(); holder.name='Athlete'; holder.add(bones.root); holder.add(mesh); scene.add(holder);
holder.updateMatrixWorld(true); mesh.bind(skel);
const out=process.argv[2]||'athlete.glb';
new GLTFExporter().parse(scene,glb=>{ writeFileSync(out,Buffer.from(glb)); console.log(`${out}: ${(glb.byteLength/1024).toFixed(0)} KB, ${P.length/3} vertices, ${IX.length/3} triangles, ${order.length} bones`); },
  e=>{ console.error(e); process.exit(1); },{binary:true});
