// 🦓 Real referees and linesmen for hockey's 🧊 3D view (the Game look): human bodies, faces and hands, men and women,
// from MakeHuman's public-domain (CC0) data, in our own Classic uniform: shared/vendor/models/human/ (human-official-m.glb
// and -w.glb, skin, eyes and hair pictures).
//
//   Motion  - the same bones as the drawn official (official3d.js), so every pose and signal is the same (offPose).
//   Who     - each one gets one of six skins, a face blended from three, hair and eye colors from their id, so they are
//             the same person every time. About 2 in 5 are women.
//   Loading - only when a drill shows an official: a model per sex, then pictures. Until then officials wear the players'
//             striped body; if a model can't load (offline and never seen before) the drawn official takes over.
import { V3, v3Shadow, v3Size } from './view3d.js';
import { v3RigLabel } from './rig3d.js';
import { v3Q, v3QV } from './quality3d.js';
import { GEAR3D } from './gear3d.js';
import { v3AthKit } from './athlete3d.js';
import { OFF3D, OP, offMat, offPose } from './official3d.js';

const OR={m:null,w:null,tex:new Map(),mats:new Map(),geo:new Map(),left:0}; window.OR=OR; // test hook
const orUrl=f=>new URL((/\/src\/app\.html$/.test(location.pathname)?'../../':'../')+'shared/vendor/models/human/'+f,location.href).href;

/* ---- loading: a model per sex the drill uses, pictures as they are needed ---- */
function orLoad(s){ if(OR[s]) return OR[s].scene?OR[s]:null; OR[s]={}; OR.left++; const done=()=>{ OR.left--; V3.sig=''; V3.dirty=true; };
  new V3.T.GLTFLoader().load(orUrl(`human-official-${s}.glb`),gl=>{ const M={}; gl.scene.traverse(m=>{ if(m.isSkinnedMesh) M[m.name]=m.geometry; }); OR[s]={scene:gl.scene,M}; done(); },undefined,()=>{ OR[s]={failed:true}; done(); }); return null; }
function orTex(f){ let t=OR.tex.get(f); if(t) return t; const T=V3.T, cv=document.createElement('canvas'); cv.width=cv.height=4; const x=cv.getContext('2d'); if(/skin|eyes/.test(f)){ x.fillStyle=/skin/.test(f)?'#b98a68':'#20180f'; x.fillRect(0,0,4,4); }
  t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.flipY=false; t.anisotropy=8; OR.tex.set(f,t); OR.left++;
  const im=new Image(); im.crossOrigin='anonymous'; im.onload=()=>{ t.dispose(); t.image=im; t.needsUpdate=true; OR.left--; V3.dirty=true; }; im.onerror=()=>{ OR.left--; }; im.src=orUrl(f); return t; }

/* ---- light: rows of rink lamps above, dark seats around, white ice below ---- */
function orSky(){ if(OR.sky) return OR.sky; const cv=document.createElement('canvas'); cv.width=256; cv.height=128; const x=cv.getContext('2d'), g=x.createLinearGradient(0,0,0,128);
  g.addColorStop(0,'#5c6b82'); g.addColorStop(.3,'#4a586e'); g.addColorStop(.46,'#2b3648'); g.addColorStop(.52,'#93a1b2'); g.addColorStop(.58,'#cfd9e4'); g.addColorStop(1,'#b9c6d4'); x.fillStyle=g; x.fillRect(0,0,256,128);
  x.fillStyle='#fffdf6'; for(let i=0;i<8;i++){ x.fillRect(i*32+6,14,18,5); x.fillRect(i*32+12,30,13,3); }
  const t=new V3.T.CanvasTexture(cv); t.colorSpace=V3.T.SRGBColorSpace; t.mapping=303; return OR.sky=t; }

/* ---- cloth: folds as a normal map over the uniform's texture layout (make-athlete-official.mjs) ---- */
function orFolds(){ if(OR.folds) return OR.folds; const N=1024, cv=document.createElement('canvas'); cv.width=cv.height=N; const x=cv.getContext('2d'); x.fillStyle='#808080'; x.fillRect(0,0,N,N); let seed=23; const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  // One fold: a soft ridge with a valley beside it, thin at both ends.
  const fold=(ax,ay,bx,by,w,d,c=0)=>{ const L=Math.hypot(bx-ax,by-ay), nx=-(by-ay)/L, ny=(bx-ax)/L; for(const [o,col] of [[0,255],[w*.95,0]]) for(let k=5;k>0;k--){ x.lineCap='round'; const n=14; for(let i=0;i<n;i++){ const t0=i/n, t1=(i+1)/n, q=t=>[ax+(bx-ax)*t+nx*(o+c*Math.sin(Math.PI*t)),ay+(by-ay)*t+ny*(o+c*Math.sin(Math.PI*t))], e=Math.sin(Math.PI*(t0+.5/n)); x.beginPath(); x.strokeStyle=`rgba(${col},${col},${col},${d*e/5})`; x.lineWidth=w*k/3; x.moveTo(...q(t0)); x.lineTo(...q(t1)); x.stroke(); } } };
  const clip=(y0,y1,f)=>{ x.save(); x.beginPath(); x.rect(0,y0,768,y1-y0); x.clip(); f(); x.restore(); }, wrap=(ax,ay,bx,by,...r)=>{ for(const o of [-768,0,768]) fold(ax+o,ay,bx+o,by,...r); };
  clip(0,500,()=>{ for(const cx of [192,576]) for(const s of [1,-1]) for(let i=0;i<5;i++) wrap(cx+s*(175-rnd()*20),110+i*24,cx+s*(40+rnd()*60),190+i*40+rnd()*24,9+rnd()*6,.45,-10*s); // from the armpits across chest and back
    for(let i=0;i<22;i++){ const cx=rnd()*768, y=300+rnd()*100; wrap(cx,y,cx+(rnd()-.5)*70,y+70+rnd()*90,9+rnd()*8,.4,(rnd()-.5)*26); } // hanging folds to the hem
    for(const cx of [0,384]) for(let i=0;i<6;i++) wrap(cx-58+rnd()*20,280+i*30,cx+58-rnd()*20,294+i*30+(rnd()-.5)*30,7+rnd()*4,.4,9); }); // creases at the waist's sides
  clip(532,737,()=>{ for(let i=0;i<34;i++){ const cx=rnd()*768, y=545+rnd()*165; fold(cx,y,cx+90+rnd()*110,y+(rnd()-.5)*34,6+rnd()*5,.48,(rnd()-.5)*22); } for(let i=0;i<14;i++){ const cx=rnd()*768; fold(cx,632+rnd()*26,cx+120+rnd()*80,636+rnd()*26,6,.55,8); } });
  clip(760,1000,()=>{ for(const o of [0,384]){ for(let i=0;i<12;i++){ const cx=o+rnd()*384, y=770+rnd()*110; fold(cx,y,cx+(rnd()-.5)*60,y+70+rnd()*80,9+rnd()*8,.45,(rnd()-.5)*24); } for(let i=0;i<8;i++){ const cx=o+rnd()*300; fold(cx,862+rnd()*34,cx+90+rnd()*60,866+rnd()*34,7,.5,8); } for(let i=0;i<9;i++){ const cx=o+rnd()*280; fold(cx,945+rnd()*36,cx+90+rnd()*80,950+rnd()*36,8,.55,10); } } });
  // Height to slope, with a fine knit on the cloth.
  const S=x.getImageData(0,0,N,N).data, out=x.createImageData(N,N), H=(i,j)=>S[(((j+N)%N)*N+((i+N)%N))*4]; for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const c=i<770&&j<1005?1:0, k=c*((i+j*2)%4<2?.05:-.05), dx=(H(i-1,j)-H(i+1,j)+.5*(H(i-3,j)-H(i+3,j)))/60*c+k, dy=(H(i,j-1)-H(i,j+1)+.5*(H(i,j-3)-H(i,j+3)))/60*c, l=Math.hypot(dx,dy,1), o=(j*N+i)*4; out.data[o]=(dx/l*.5+.5)*255; out.data[o+1]=(-dy/l*.5+.5)*255; out.data[o+2]=(1/l*.5+.5)*255; out.data[o+3]=255; }
  x.putImageData(out,0,0); const t=new V3.T.CanvasTexture(cv); t.flipY=false; t.anisotropy=4; return OR.folds=t; }
function orCloth(m){ let c=OR.mats.get(m); if(!c){ c=m.clone(); c.normalMap=orFolds(); c.normalScale.set(.8,.8); c.envMap=orSky(); c.envMapIntensity=.5; c.side=V3.T.DoubleSide; OR.mats.set(m,c); } return c; }

/* ---- who they are ---- */
const OR_HAIR=['#2a1d15','#5a3a22','#8a5a34','#c79a62','#4b4a4c','#191412'], OR_STYLE={m:['short02','short04','short02'],w:['ponytail01','bun','braid01','ponytail01']};
function orWho(k,id){ const h=Math.imul(k.h^(k.h>>>15),2654435761)>>>0, g=k.women?'w':'m', set=V3.offFace&&V3.offFace[id], r=set?set.r:['caucasian','african','caucasian','asian','caucasian','african'][(h>>>3)%6], b=[(h>>>7)%10/10,(h>>>11)%10/10]; // two amounts of the other faces mixed in
  const f=r==='african'?[1-.3*b[0],.3*b[1]]:r==='asian'?[.2*b[0],1-.25*b[1]]:[.32*b[0],.32*b[1]], dark=r!=='caucasian', tone=1-.16*((h>>>9)%4)/3; let hair=set&&set.hair||OR_STYLE[g][(h>>>5)%OR_STYLE[g].length];
  return {g,r,f,hair,color:set&&set.color||OR_HAIR[dark?[0,5][(h>>>6)%2]:(h>>>6)%5],tone:r==='african'?[1.25*tone,1.2*tone,1.17*tone]:[tone*1.02,tone*(.86+.1*tone),tone*(.74+.16*tone)],eyes:dark?'darkbrown':['brown','blue','darkbrown','green'][(h>>>13)%4]}; }

/* ---- shapes ---- */
function orBase(g){ const n=new V3.T.BufferGeometry(); for(const a of ['uv','skinIndex','skinWeight','position','normal']) n.setAttribute(a,g.attributes[a]); n.setIndex(g.index); n.boundingSphere=g.boundingSphere; return n; }
// A face between the three the model carries (stored as differences from the first).
function orFace(g,f){ const n=orBase(g), T=V3.T, d=[g.attributes._d1,g.attributes._d2], q=[g.attributes._n1,g.attributes._n2]; if(!d[0]) return n; const p=g.attributes.position, N=g.attributes.normal, c=p.count, P=new Float32Array(c*3), M=new Float32Array(c*3), A=(a,i,j)=>a.data?a.data.array[a.data.stride*i+a.offset+j]:a.array[i*a.itemSize+j];
  for(let i=0;i<c;i++) for(let j=0;j<3;j++){ const k=i*3+j; P[k]=[p.getX(i),p.getY(i),p.getZ(i)][j]+f[0]*A(d[0],i,j)/32767+f[1]*A(d[1],i,j)/32767; M[k]=[N.getX(i),N.getY(i),N.getZ(i)][j]+(q[0]?f[0]*A(q[0],i,j)/63.5+f[1]*A(q[1],i,j)/63.5:0); }
  n.setAttribute('position',new T.BufferAttribute(P,3)); n.setAttribute('normal',new T.BufferAttribute(M,3)); return n; }
function orSkin(g,w){ const n=orFace(g,w.f), ao=g.attributes._ao, c=ao.count, C=new Float32Array(c*3); for(let i=0;i<c;i++){ const a=Math.pow(ao.getX(i)/255,1.6); for(let j=0;j<3;j++) C[i*3+j]=a*w.tone[j]; } n.setAttribute('color',new V3.T.BufferAttribute(C,3)); return n; }
function orKit(s,pal,fold){ const key=s+JSON.stringify([pal,fold]); let n=OR.geo.get(key); if(n) return n; const T=V3.T, g=OR[s].M.kit, pt=g.attributes._part, c=pt.count, C=new Float32Array(c*3), q=new T.Color(); n=orBase(g);
  for(let i=0;i<c;i++){ q.set(pal[pt.getX(i)]||'#ffffff'); C[i*3]=q.r; C[i*3+1]=q.g; C[i*3+2]=q.b; } n.setAttribute('color',new T.BufferAttribute(C,3)); const ix=g.index.array, o=[]; for(let i=0;i<ix.length;i+=3) if(!fold.includes(pt.getX(ix[i]))) o.push(ix[i],ix[i+1],ix[i+2]); n.setIndex(o); OR.geo.set(key,n); return n; }

/* ---- the figure ---- */
function orFigure(o){ const T=V3.T, D=OFF3D, k=v3AthKit(o); k.women=V3.offWho&&V3.offWho[o.id]!==undefined?V3.offWho[o.id]:(k.h>>>3)%5<2;
  const w=orWho(k,o.id), M=orLoad(w.g); if(!M) return null; const g=new T.Group(), body=new T.Group(), sc=T.cloneSkinned(M.scene), j={}, m={}; sc.traverse(q=>{ if(q.isSkinnedMesh) m[q.name]=q; if(q.isBone) j[q.name]=q; });
  const pal={[OP.shoe]:'#14161b',[OP.toe]:'#23262e',[OP.dark]:'#1b1e25',[OP.steel]:'#c9d2dd',[OP.holder]:'#eef1f5',[OP.lace]:'#ffffff',[OP.crew]:D.black,[OP.armband]:D.band,[OP.whistle]:'#c3cad4',[OP.tape]:'#ffffff',[OP.cuff]:D.black};
  m.kit.geometry=orKit(w.g,pal,k.ref?[]:[OP.armband]); m.kit.material=orCloth(offMat(k));
  const hd=v3Q()==='high'?'-hd':'', G2=w.g==='w'?'female':'male', mat=(key,f)=>{ let q=OR.mats.get(key); if(!q) OR.mats.set(key,q=f()); return q; };
  m.skin.geometry=orSkin(M.M.skin,w); m.skin.material=mat('skin'+w.r+w.g+hd,()=>new T.MeshStandardMaterial({map:orTex(`skin-${w.r}-${G2}${hd}.jpg`),vertexColors:true,roughness:.55,envMap:orSky(),envMapIntensity:.5}));
  const eye=m['high-poly']; eye.geometry=orFace(M.M['high-poly'],w.f); eye.material=mat('eye'+w.eyes,()=>new T.MeshStandardMaterial({map:orTex(`eyes-${w.eyes}.png`),color:'#c4c0bc',roughness:.12,alphaTest:.5,envMap:orSky(),envMapIntensity:.6}));
  const brow=m.eyebrow001, lash=m.eyelashes01; brow.geometry=orFace(M.M.eyebrow001,w.f); brow.material=mat('brow'+w.color,()=>new T.MeshStandardMaterial({map:orTex('brows.png'),color:w.color,transparent:true,depthWrite:false,roughness:.9})); lash.geometry=orFace(M.M.eyelashes01,w.f); lash.material=mat('lash',()=>new T.MeshStandardMaterial({map:orTex('lashes.png'),color:'#1a120d',transparent:true,depthWrite:false,side:T.DoubleSide,roughness:.9}));
  for(const s of ['short02','short04','ponytail01','braid01','bun']) if(m[s]&&s!==w.hair){ m[s].parent.remove(m[s]); delete m[s]; } const hr=m[w.hair]; hr.geometry=orFace(M.M[w.hair],w.f); hr.material=mat('hair'+w.hair+w.color,()=>new T.MeshStandardMaterial({map:orTex(`hair-${w.hair}.webp`),color:w.color,alphaTest:.35,side:T.DoubleSide,roughness:.55,envMap:orSky(),envMapIntensity:.7}));
  for(const n in m){ m[n].frustumCulled=false; m[n].castShadow=n==='kit'||n==='skin'||n===w.hair; m[n].receiveShadow=v3QV().shadow>2048&&(n==='kit'||n==='skin'); }
  body.add(sc); g.add(body); g.add(v3Shadow(1.4));
  const H=OR.helm||{s:[.98,1.0,.93],p:[.13,-.13,0],pw:[.135,-.03,0]}, hel=GEAR3D.make(T,{kind:'helm',id:'vented',face:'visor',eyes:false,ears:false,num:'',W:v3QV().gear,colors:{shell:'#101217',main:'#101217',second:'#ffffff',third:'#101217',skin:'#15171c'}}); hel.scale.set(...H.s); hel.position.set(...(k.women?H.pw:H.p)); j.head.add(hel);
  const arms=['L','R'].map((s,i)=>({sh:j['sh'+s],el:j['el'+s],hand:j['hand'+s],s:i?1:-1})), legs=['L','R'].map((s,i)=>{ const q=j['hip'+s]; q.rotation.order='XZY'; q.userData={knee:j['knee'+s],ankle:j['ankle'+s],side:i?1:-1}; return q; });
  const lab=v3RigLabel(g,o,k), S=k.women?.88:.915; g.scale.setScalar(v3Size()*S);
  const e={g,body,root:j.root,legs,arms,up:j.spine,chest:j.chest,neck:j.neck,head:j.head,tail:/pony|braid/.test(w.hair)?j.tail:null,lab,kit:k,off:true,official:true,real:true,mv:0,roll:0,o,pose:offPose,P:{},who:w};
  offPose(e,{ph:0,mv:0}); return e; }

// Real first; the drawn official at Low quality (half the triangles), or if a model failed to load.
{ const drawn=V3.official; V3.official=o=>v3QV().lite&&drawn(o)||orFigure(o)||(OR.m&&OR.m.failed||OR.w&&OR.w.failed?drawn(o):null); }
