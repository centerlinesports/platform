// 🧍 Real: soccer's most realistic 3D players, and the look it starts with. Human bodies and faces, men and women, from
// MakeHuman's public-domain (CC0) data, in our own kit: shared/vendor/models/human/ (its README says where they come from).
// Same bones as the Lifelike model, so every kick, header, throw-in and save is the same (sc3Pose, sc3Life), and the
// same painter draws the shirts (sc3Paint). If the files can't load, players show in Lifelike, then Simple.
//
// Every player gets one of six skins, a face blended from three, a hairstyle, and hair and eye colors, from their id,
// so they are the same person every time.
//
//   Weight - a player far from the camera is drawn with about a third of the triangles and no eyelashes (huThin, huFar).
//   Offline - sw.js keeps every file of vendor/models/human/ it has served; once the first player shows, the rest of the
//             pictures and the other model are fetched too (huWarm), so a new drill works with no internet.
import { SCENE3D } from './sport.js';
import { innerLabel } from '../../shared/planner/state.js';
import { V3, v3Label, v3Shadow, v3Size, v3SubName } from '../../shared/planner/view3d.js';
import { LOOK3D_NAMES, v3Look } from '../../shared/planner/rig3d.js';
import { v3Q, v3QV } from '../../shared/planner/quality3d.js';
import { v3Colors } from '../../shared/planner/uniform3d.js';
import { APART, athMat, v3AthLoad, v3AthPose } from '../../shared/planner/athlete3d.js';
import { SC3_LIFE, sc3Kit, sc3Life, sc3Lifelike, sc3Simple } from './scene3d.js';

LOOK3D_NAMES.real='Real'; SCENE3D.looks=['real','lifelike','simple'];
const HU={m:null,w:null,tex:new Map(),mats:new Map(),geo:new Map()}; window.HU=HU; // test hook
const huUrl=f=>new URL((/\/src\/app\.html$/.test(location.pathname)?'../../':'../')+'shared/vendor/models/human/'+f,location.href).href;

/* ---- loading: a model per sex the drill uses, pictures as they are needed ---- */
function huLoad(s){ if(HU[s]) return HU[s].scene?HU[s]:null; HU[s]={}; HU.left=(HU.left||0)+1;
  new V3.T.GLTFLoader().load(huUrl(`human-soccer-${s}.glb`),gl=>{ const M={}; gl.scene.traverse(m=>{ if(m.isSkinnedMesh) M[m.name]=m.geometry; }); HU[s]={scene:gl.scene,M}; HU.left--; V3.sig=''; V3.dirty=true; },undefined,()=>{ HU[s]={failed:true}; HU.left--; V3.humanFailed=true; v3AthLoad('soccer'); V3.sig=''; V3.dirty=true; }); return null; }
function huTex(f,srgb=true){ let t=HU.tex.get(f); if(t) return t; const T=V3.T, cv=document.createElement('canvas'); cv.width=cv.height=4; const x=cv.getContext('2d'); x.fillStyle=/skin/.test(f)?'#b98a68':'#20180f'; if(/skin|eyes/.test(f)) x.fillRect(0,0,4,4);
  t=new T.CanvasTexture(cv); if(srgb) t.colorSpace=T.SRGBColorSpace; t.flipY=false; t.anisotropy=8; HU.tex.set(f,t); HU.left=(HU.left||0)+1;
  const im=new Image(); im.onload=()=>{ t.dispose(); t.image=im; t.needsUpdate=true; HU.left--; V3.dirty=true; }; im.onerror=()=>{ HU.left--; }; im.src=huUrl(f); return t; }

// The other files, a few seconds after the first figure: nothing is drawn from them, the service worker keeps them.
const HU_FILES=['human-soccer-m.glb','human-soccer-w.glb','brows.png','lashes.png',...['brown','blue','darkbrown','green'].map(e=>`eyes-${e}.png`),...['short01','short02','short04','afro01','ponytail01','braid01','bun'].map(h=>`hair-${h}.webp`),...['caucasian','african','asian'].flatMap(r=>['male','female'].map(g=>`skin-${r}-${g}`))];
function huWarm(){ if(HU.warm||!navigator.serviceWorker||!navigator.serviceWorker.controller) return; HU.warm=true; setTimeout(async()=>{ const hd=v3Q()==='high'?'-hd':''; for(const f of HU_FILES) try{ await fetch(huUrl(/^skin/.test(f)?f+hd+'.jpg':f)); }catch(e){ return; } },4000); }

/* ---- light: a sky, a horizon and the grass, reflected softly by skin, cloth and hair ---- */
function huSky(){ if(HU.sky) return HU.sky; const cv=document.createElement('canvas'); cv.width=256; cv.height=128; const x=cv.getContext('2d'), g=x.createLinearGradient(0,0,0,128);
  g.addColorStop(0,'#7fa6d8'); g.addColorStop(.42,'#dfe9f4'); g.addColorStop(.5,'#cfd6cf'); g.addColorStop(.53,'#5d7a45'); g.addColorStop(1,'#2f4a26'); x.fillStyle=g; x.fillRect(0,0,256,128);
  const s=x.createRadialGradient(70,26,0,70,26,34); s.addColorStop(0,'rgba(255,250,235,1)'); s.addColorStop(.3,'rgba(255,244,220,.8)'); s.addColorStop(1,'rgba(255,244,220,0)'); x.fillStyle=s; x.fillRect(0,0,256,128);
  const t=new V3.T.CanvasTexture(cv); t.colorSpace=V3.T.SRGBColorSpace; t.mapping=303; return HU.sky=t; }
// Softer light from all around, a stronger sun: shadows and shape on faces and cloth. Put back for the other looks.
function huLight(){ if(!V3.sun) return; const on=v3Look()==='real'; V3.hemi.intensity=on?1.6:2.2; V3.sun.intensity=on?2.7:1.6; V3.sun.color.set(on?'#fff1dc':'#ffffff'); }

/* ---- cloth: folds as a normal map over the kit's texture layout (make-athlete-soccer.mjs) ---- */
function huFolds(){ if(HU.folds) return HU.folds; const N=1024, cv=document.createElement('canvas'); cv.width=cv.height=N; const x=cv.getContext('2d'); x.fillStyle='#808080'; x.fillRect(0,0,N,N); let seed=11; const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  // One fold: a soft ridge with a valley beside it, thin at both ends.
  const fold=(ax,ay,bx,by,w,d,c=0)=>{ const L=Math.hypot(bx-ax,by-ay), nx=-(by-ay)/L, ny=(bx-ax)/L; for(const [o,col] of [[0,255],[w*.95,0]]) for(let k=5;k>0;k--){ x.beginPath(); x.lineCap='round'; const n=14; for(let i=0;i<n;i++){ const t0=i/n, t1=(i+1)/n, q=t=>[ax+(bx-ax)*t+nx*(o+c*Math.sin(Math.PI*t)),ay+(by-ay)*t+ny*(o+c*Math.sin(Math.PI*t))], e=Math.sin(Math.PI*(t0+.5/n)); x.beginPath(); x.strokeStyle=`rgba(${col},${col},${col},${d*e/5})`; x.lineWidth=w*k/3; x.moveTo(...q(t0)); x.lineTo(...q(t1)); x.stroke(); } } };
  const clip=(y0,y1,f)=>{ x.save(); x.beginPath(); x.rect(0,y0,768,y1-y0); x.clip(); f(); x.restore(); }, wrap=(ax,ay,bx,by,...r)=>{ for(const o of [-768,0,768]) fold(ax+o,ay,bx+o,by,...r); };
  clip(0,472,()=>{ for(const [cx,s] of [[192,1],[192,-1],[576,1],[576,-1]]){ for(let i=0;i<6;i++) wrap(cx+s*18,105+i*20,cx+s*(95+rnd()*70),165+i*34+rnd()*24,9+rnd()*6,.5,10*s); } // from the armpits across chest and back
    for(let i=0;i<20;i++){ const cx=rnd()*768, y=300+rnd()*80; wrap(cx,y,cx+(rnd()-.5)*90,y+70+rnd()*90,8+rnd()*8,.42,(rnd()-.5)*26); } // hanging folds to the hem
    for(const cx of [192,576]) for(let i=0;i<6;i++) wrap(cx-58+rnd()*20,268+i*26,cx+58-rnd()*20,282+i*26+(rnd()-.5)*30,7+rnd()*4,.4,9); }); // creases at the waist's sides
  clip(484,620,()=>{ for(const o of [0,384]) for(let i=0;i<12;i++){ const cx=o+rnd()*384; fold(cx,500+rnd()*30,cx+(rnd()-.5)*70,565+rnd()*50,7+rnd()*6,.5,8); } });
  clip(630,846,()=>{ for(const o of [0,384]) for(let i=0;i<13;i++){ const cx=o+rnd()*384, y=672+rnd()*40; fold(cx,y,cx+(rnd()-.5)*50,y+90+rnd()*70,9+rnd()*8,.5,(rnd()-.5)*24); } for(const cx of [0,384,768]) for(let i=0;i<5;i++) for(const s of [-1,1]) fold(cx,664+i*10,cx+s*(70+rnd()*50),690+i*22,7,.42,-6*s); });
  clip(856,980,()=>{ for(let i=0;i<9;i++) for(const o of [0,384]) fold(o+rnd()*300,950+rnd()*24,o+rnd()*300+80,952+rnd()*24,6,.4,4); });
  // Height to slope, with a fine knit on the cloth.
  const S=x.getImageData(0,0,N,N).data, out=x.createImageData(N,N), H=(i,j)=>S[(((j+N)%N)*N+((i+N)%N))*4]; for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const c=i<770&&j<980?1:0, k=c*((i+j*2)%4<2?.05:-.05), dx=(H(i-1,j)-H(i+1,j)+.5*(H(i-3,j)-H(i+3,j)))/60*c+k, dy=(H(i,j-1)-H(i,j+1)+.5*(H(i,j-3)-H(i,j+3)))/60*c, l=Math.hypot(dx,dy,1), o=(j*N+i)*4; out.data[o]=(dx/l*.5+.5)*255; out.data[o+1]=(-dy/l*.5+.5)*255; out.data[o+2]=(1/l*.5+.5)*255; out.data[o+3]=255; }
  x.putImageData(out,0,0); const t=new V3.T.CanvasTexture(cv); t.flipY=false; t.anisotropy=4; return HU.folds=t; }
// A kit material with folds and light, made once from the look's own painted one.
function huCloth(m){ let c=HU.mats.get(m); if(!c){ c=m.clone(); c.normalMap=huFolds(); c.normalScale.set(.9,.9); c.envMap=huSky(); c.envMapIntensity=.55; c.side=V3.T.DoubleSide; HU.mats.set(m,c); } return c; }

/* ---- who they are ---- */
const HU_HAIR=['#2a1d15','#5a3a22','#8a5a34','#c79a62','#e8c88e','#191412'], HU_STYLE={m:['short02','short04','short01','afro01','short02','short01'],w:['ponytail01','bun','ponytail01','braid01','ponytail01','afro01']};
function huWho(k){ const h=Math.imul(k.h^(k.h>>>15),2654435761)>>>0, r=['caucasian','african','asian','caucasian','african','caucasian'][(k.i*5+(h>>>3))%6], g=k.w?'w':'m', b=[(h>>>7)%10/10,(h>>>11)%10/10]; // two amounts of the other faces mixed in
  const f=r==='african'?[1-.3*b[0],.3*b[1]]:r==='asian'?[.2*b[0],1-.25*b[1]]:[.32*b[0],.32*b[1]]; let hair=HU_STYLE[g][(k.i+(h>>>5))%6]; if(hair==='afro01'&&r!=='african') hair=k.w?'ponytail01':'short02'; if(hair==='short02'&&r==='african') hair=k.w?'afro01':'short04';
  const dark=r!=='caucasian', tone=1-.16*((h>>>9)%4)/3; return {g,r,f,hair,color:HU_HAIR[dark?[0,5,1][(h>>>6)%3===1?0:(h>>>6)%3]:(h>>>6)%5],tone:r==='african'?[1.25*tone,1.2*tone,1.17*tone]:[tone*1.02,tone*(.86+.1*tone),tone*(.74+.16*tone)],eyes:dark?'darkbrown':['brown','blue','darkbrown','green'][(h>>>13)%4]}; }

/* ---- shapes ---- */
function huBase(g){ const n=new V3.T.BufferGeometry(); for(const a of ['uv','skinIndex','skinWeight','position','normal']) n.setAttribute(a,g.attributes[a]); n.setIndex(g.index); n.boundingSphere=g.boundingSphere; if(g.attributes._part) n.setAttribute('_part',g.attributes._part); return n; }
// Shapes are kept by what they show, so moving or redrawing a player doesn't build them again; the oldest go first.
function huKeep(key,make){ let g=HU.geo.get(key); if(g){ HU.geo.delete(key); HU.geo.set(key,g); return g; } g=make(); HU.geo.set(key,g); if(HU.geo.size>400){ const [k,old]=HU.geo.entries().next().value; old.dispose(); HU.geo.delete(k); } return g; }
// The same shape with far fewer triangles: points in one small box (and near each other on the texture, and of one part)
// become one. Shares all its data with g; used for players far from the camera.
function huThin(g,size){ const p=g.attributes.position, u=g.attributes.uv, pt=g.attributes._part, near=new Map(), to=new Uint32Array(p.count); for(let i=0;i<p.count;i++){ const k=[Math.round(p.getX(i)/size),Math.round(p.getY(i)/size),Math.round(p.getZ(i)/size),Math.round(u.getX(i)*22),Math.round(u.getY(i)*22),pt?pt.getX(i):0].join(); if(!near.has(k)) near.set(k,i); to[i]=near.get(k); }
  const n=huBase(g), ix=g.index.array, o=[]; if(g.attributes.color) n.setAttribute('color',g.attributes.color); for(let i=0;i<ix.length;i+=3){ const a=to[ix[i]], b=to[ix[i+1]], c=to[ix[i+2]]; if(a!==b&&b!==c&&c!==a) o.push(a,b,c); } n.setIndex(o); return n; }
// A face between the three the model carries (stored as differences from the first).
function huFace(g,f){ const n=huBase(g), T=V3.T, d=[g.attributes._d1,g.attributes._d2], q=[g.attributes._n1,g.attributes._n2]; if(!d[0]) return n; const p=g.attributes.position, N=g.attributes.normal, c=p.count, P=new Float32Array(c*3), M=new Float32Array(c*3), A=(a,i,j)=>a.data?a.data.array[a.data.stride*i+a.offset+j]:a.array[i*a.itemSize+j];
  for(let i=0;i<c;i++) for(let j=0;j<3;j++){ const k=i*3+j; P[k]=[p.getX(i),p.getY(i),p.getZ(i)][j]+f[0]*A(d[0],i,j)/32767+f[1]*A(d[1],i,j)/32767; M[k]=[N.getX(i),N.getY(i),N.getZ(i)][j]+(q[0]?f[0]*A(q[0],i,j)/63.5+f[1]*A(q[1],i,j)/63.5:0); }
  n.setAttribute('position',new T.BufferAttribute(P,3)); n.setAttribute('normal',new T.BufferAttribute(M,3)); return n; }
function huSkin(g,w,hide){ const n=huFace(g,w.f), pt=g.attributes._part, ao=g.attributes._ao, c=pt.count, C=new Float32Array(c*3); for(let i=0;i<c;i++){ const a=Math.pow(ao.getX(i)/255,1.6); for(let j=0;j<3;j++) C[i*3+j]=a*w.tone[j]; } n.setAttribute('color',new V3.T.BufferAttribute(C,3));
  if(hide.length){ const ix=g.index.array, o=[]; for(let i=0;i<ix.length;i+=3) if(!hide.includes(pt.getX(ix[i]))) o.push(ix[i],ix[i+1],ix[i+2]); n.setIndex(o); } return n; }
function huKit(s,pal,fold){ const T=V3.T, g=HU[s].M.kit, pt=g.attributes._part, c=pt.count, C=new Float32Array(c*3), P={}, F=new Set(fold.map(k=>APART[k])), q=new T.Color(); for(const k in pal) P[APART[k]]=pal[k]; const n=huBase(g);
  for(let i=0;i<c;i++){ q.set(P[pt.getX(i)]||'#ffffff'); C[i*3]=q.r; C[i*3+1]=q.g; C[i*3+2]=q.b; } n.setAttribute('color',new T.BufferAttribute(C,3)); const ix=g.index.array, o=[]; for(let i=0;i<ix.length;i+=3) if(!F.has(pt.getX(ix[i]))) o.push(ix[i],ix[i+1],ix[i+2]); n.setIndex(o); return n; }

/* ---- the figure ---- */
// How tall a player is on the screen, in dots.
let huV=null; const huHeight=g=>{ huV=huV||new V3.T.Vector3(); const d=huV.copy(g.position).sub(V3.cam.position).length()||1; return 6.2*g.scale.x/(2*d*Math.tan(V3.cam.fov*Math.PI/360))*V3.R.domElement.height; };
function huFigure(o){ const T=V3.T, k=SC3_LIFE.kit(o), w=huWho(k), M=huLoad(w.g); if(!M) return null; const C=v3Colors(k,o), K=sc3Kit(k,C), g=new T.Group(), body=new T.Group(), sc=T.cloneSkinned(M.scene), j={}, m={}, h=k.h;
  sc.traverse(q=>{ if(q.isSkinnedMesh) m[q.name]=q; if(q.isBone) j[q.name]=q; });
  const shoe=k.coach?'#e5e7eb':['#f8fafc','#14181f','#f43f5e','#22d3ee','#facc15'][(h>>>2)%5], fold=k.gk?['padcap','pants']:k.coach?['padcap','glove','band','shorts']:['sleeve','glove','band','pants'];
  // The kit, painted by Lifelike's own painter.
  const pal={shoe,sole:shoe==='#14181f'?'#e8ecf1':'#1f2937',accent:K.trim,white:shoe==='#f8fafc'?'#94a3b8':'#f8fafc',glove:'#f1f5f9',dark:'#14181f',band:'#14181f',pants:'#1b2130'}, hide=k.gk?[1,2]:k.coach?[2,3]:[], face=w.g+w.f.join();
  const thin={kit:huKeep('kit'+w.g+JSON.stringify([pal,fold]),()=>huKit(w.g,pal,fold)),skin:huKeep('skin'+face+w.tone+hide,()=>huSkin(M.M.skin,w,hide))}; m.kit.geometry=thin.kit; m.kit.material=huCloth(athMat(SC3_LIFE,k,C,o));
  const hd=v3Q()==='high'?'-hd':'', G2=w.g==='w'?'female':'male', mat=(key,f)=>{ let q=HU.mats.get(key); if(!q) HU.mats.set(key,q=f()); return q; };
  m.skin.geometry=thin.skin; m.skin.material=mat('skin'+w.r+w.g+hd,()=>new T.MeshStandardMaterial({map:huTex(`skin-${w.r}-${G2}${hd}.jpg`),vertexColors:true,roughness:.52,envMap:huSky(),envMapIntensity:.5}));
  const eye=m['high-poly']; eye.geometry=huKeep('eye'+face,()=>huFace(M.M['high-poly'],w.f)); eye.material=mat('eye'+w.eyes,()=>new T.MeshStandardMaterial({map:huTex(`eyes-${w.eyes}.png`),roughness:.12,alphaTest:.5,envMap:huSky(),envMapIntensity:.6}));
  const brow=m.eyebrow001, lash=m.eyelashes01; brow.geometry=huKeep('brow'+face,()=>huFace(M.M.eyebrow001,w.f)); brow.material=mat('brow'+w.color,()=>new T.MeshStandardMaterial({map:huTex('brows.png'),color:w.color,transparent:true,depthWrite:false,roughness:.9})); lash.geometry=huKeep('lash'+face,()=>huFace(M.M.eyelashes01,w.f)); lash.material=mat('lash',()=>new T.MeshStandardMaterial({map:huTex('lashes.png'),color:'#1a120d',transparent:true,depthWrite:false,side:T.DoubleSide,roughness:.9}));
  const styles=['short01','short02','short04','afro01','ponytail01','braid01','bun']; for(const s of styles) if(m[s]&&s!==w.hair) m[s].parent.remove(m[s]); const hr=m[w.hair]; hr.geometry=huKeep(w.hair+face,()=>huFace(M.M[w.hair],w.f)); hr.material=mat('hair'+w.hair+w.color,()=>new T.MeshStandardMaterial({map:huTex(`hair-${w.hair}.webp`),color:w.color,alphaTest:.35,side:T.DoubleSide,roughness:.55,envMap:huSky(),envMapIntensity:.7}));
  for(const n in m){ m[n].frustumCulled=false; m[n].castShadow=n==='kit'||n==='skin'||n===w.hair; m[n].receiveShadow=v3QV().shadow>2048&&(n==='kit'||n==='skin'); }
  // Near or far, checked as it is drawn: the change shows on the next frame.
  const lite={kit:huKeep('thin-kit'+w.g+JSON.stringify([pal,fold]),()=>huThin(thin.kit,.11)),skin:huKeep('thin-skin'+face+w.tone+hide,()=>huThin(thin.skin,.075))}; let far=null;
  const huFar=()=>{ const f=huHeight(g)<(v3Q()==='high'?260:340); if(f===far) return; far=f; const L=f?lite:thin; m.kit.geometry=L.kit; m.skin.geometry=L.skin; lash.visible=!f; V3.dirty=true; }; m.kit.onBeforeRender=huFar;
  huWarm(); body.add(sc); g.add(body); g.add(v3Shadow(1.3));
  const arms=['L','R'].map((s,i)=>{ const sh=j['sh'+s], sp=new T.Group(); sp.position.copy(sh.position); j.chest.add(sp); sp.add(sh); sh.position.set(0,0,0); sp.userData={sw:sh,el:j['el'+s],hand:j['hand'+s],side:i?1:-1}; return sp; });
  const legs=['L','R'].map((s,i)=>{ const q=j['hip'+s]; q.userData={knee:j['knee'+s],ank:j['ankle'+s],side:i?1:-1}; return q; });
  const S=v3Size()*(k.w?1:1.06)*(1+((h>>>4)%9-4)*.008), lab=v3Label(innerLabel(o),k.jersey,1/S,v3SubName(o)); lab.position.y=SC3_LIFE.top; lab.center.set(.5,.1); g.add(lab); g.scale.setScalar(S);
  const e={g,body,legs,arms,up:j.spine,chest:j.chest,neck:j.neck,hd:j.head,hands:[j.handL,j.handR],kit:k,coach:k.coach,lab,mat:m.kit.material,mv:0,roll:0,P:{},o,tk:new T.Group(),ath:true,spec:{...SC3_LIFE,life:huLife},pose:v3AthPose,gk:!!k.gk,who:w};
  if(k.w&&/pony|braid/.test(w.hair)) e.pony=j.tail; v3AthPose(e,{ph:0,mv:0}); return e; }
function huLife(e,s){ const still=1-Math.min(1,(s.mv||0)*1.5); if(!e.act&&!e.gk) for(const i of [0,1]) { e.arms[i].rotation.x+=(i?-1:1)*(e.kit.w?.08:.02)*still; e.arms[i].userData.el.rotation.z-=.26*still; } return sc3Life(e,s); } // hands clear of the hips

SCENE3D.figure=o=>{ const l=v3Look(); huLight(); if(l==='real'){ const e=huFigure(o); if(e) return e; if(!HU[SCENE3D.gender(o)==='w'?'w':'m'].failed) return sc3Simple(o); } return l!=='simple'&&V3.ath?sc3Lifelike(o):sc3Simple(o); }; // Simple until the files arrive
