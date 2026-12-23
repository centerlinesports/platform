// Mockup: hockey signals performed by the Real 3D official. Chest space: x ahead, y up, z to the official's right.
(()=>{ const mir=a=>[a[0],a[1],-a[2]];
const H=(h,f,n,g=0,pole=[-.5,-.6,.6])=>({h,f,n,g,pole}), ML=o=>({h:mir(o.h),f:mir(o.f),n:mir(o.n),g:o.g,pole:o.pole});
const both=(o,x={})=>({R:o,L:ML(o),...x}), pair=(R,L,x={})=>({R,L:ML(L),...x}); // L is written as if it were a right arm. The whistle is in the left hand; the right one signals.
const BY=H([.14,-.95,.74],[.12,-1,0],[0,0,-1],.1,[-.8,-.2,.35]);
const FI=(x,y,z,o={})=>H([x,y,z],o.f||[.25,.1,-1],o.n||[-1,0,-.2],1,o.pole||[-.2,-.6,.8]);
const chg=a=>{ const r=.2,c=[.92,.3]; const P=(q,s)=>FI(c[0]+Math.cos(q)*r,c[1]+Math.sin(q)*r,.36,{f:[.05,0,-1],n:[-1,0,-.05],pole:[-.1,-.5,1]}); return pair(P(a),P(a+Math.PI)); };
// tap: a pose held (from p0 at t0 to it at t1). rep: a to b, n times.
const tap=(p,o={})=>o.p0?[[0,both(BY)],[(o.t0-.05),o.p0],[o.t0,o.p0],[o.t1,p],[.8,p],[1,both(BY)]]:[[0,both(BY)],[.3,p],[.8,p],[1,both(BY)]];
const rep=(a,b,n)=>n===1?[[0,both(BY)],[.15,a],[.2,a],[.36,b],[.8,b],[1,both(BY)]]:[[0,both(BY)],[.15,a],[.17,a],[.28,b],[.33,b],[.44,a],[.46,a],[.57,b],[.8,b],[1,both(BY)]];
// RY: the whistle in the hand, ready in front of the chest. WH: at the mouth, to blow it.
const RY=H([.76,.22,.2],[-.1,.8,-.6],[-1,0,-.4],.8,[.1,-1,.7]), WH=H([.74,.8,.2],[-.2,.85,-.3],[-1,0,-.4],.8,[.1,-1,.7]), PALM=H([.86,.1,.3],[.45,.8,-.05],[0,0,-1],-1,[-.2,-.8,.7]), FORE=H([.84,.34,.02],[0,0,-1],[0,-1,0],-1,[0,-.2,1]), EL=FI(.62,1.3,.78,{f:[-.05,1,-.05],n:[-.3,0,-1],pole:[.6,-1,.1]}), RW=FI(.98,.38,.12,{f:[.15,.8,-.6],n:[-1,.2,-.3],pole:[-.2,-1,.7]}), SL=H([1.5,.3,.3],[1,.0,-.06],[0,-.3,-1],1,[-.3,-1,.3]), SP=(x,y)=>FI(x,y,.24,{f:[1,.08,-.1],n:[0,-.6,-1],pole:[-.6,-.8,.5]});
const K0={R:H([0,0,0],[.25,-1,-.1],[-1,-.25,0],-.6,[-.8,.1,.8]),L:ML(BY)}, KB={low:.5,lean:-.42};
// Hooking, like pulling a rope: one hand in front of the other, one pull to the stomach.
const RP=(x,y,z,pole)=>FI(x,y,z,{f:[1,.1,-.1],n:[0,.25,-1],pole}), RO=[pair(RP(1.12,.02,.12,[-.3,-1,.35]),RP(1.74,.1,.08,[-.3,-1,.35])),pair(RP(.5,-.46,.2,[-1,-.3,.35]),RP(1.04,-.38,.1,[-1,-.3,.35]))];
// Tripping: the flat hand comes in from the front, strikes the side of the knee and follows through once.
const TR=(()=>{ const k=(f,kn,pole,lean)=>({R:H([0,0,0],f,[0,0,-1],-1,pole),L:ML(BY),low:.34,lean,kn}), a=k([.5,-1,-.1],[.85,.5,.6],[-.5,.1,.9],-1), b=k([.1,-1,-.12],[.08,.05,.2],[-.6,.1,.9],-1.08), c=k([-.55,-1,0],[-.85,.3,.34],[-.7,.1,.8],-1); return [[0,both(BY)],[.22,a],[.28,a],[.4,b],[.54,c],[.8,c],[1,both(BY)]]; })();
const S=window.SIG={
 washout:{who:'lin',d:19.4,y:3.9,cam:[14,.35],keys:[[0,both(BY)],[.16,both(H([.72,.05,-.16],[.35,-.25,-1],[-.2,-1,0],-1,[-.2,-.8,.8]))],[.24,both(H([.72,.05,-.16],[.35,-.25,-1],[-.2,-1,0],-1,[-.2,-.8,.8]))],[.42,both(H([.12,.93,2.5],[.0,0,1],[0,-1,0],-1,[-.6,-.7,0]))],[.8,both(H([.12,.93,2.5],[.0,0,1],[0,-1,0],-1,[-.6,-.7,0]))],[1,both(BY)]],trail:[.24,.42]},
 icing:{who:'lin',cam:[18,.3],keys:[[0,both(BY)],[.32,pair(H([.76,.42,-.1],[-.3,.28,-1],[-1,0,.2],-.5,[.25,-.8,.7]),H([.6,.24,-.05],[-.35,.1,-1],[-1,0,.2],-.5,[.25,-.8,.7]))],[.82,pair(H([.76,.42,-.1],[-.3,.28,-1],[-1,0,.2],-.5,[.25,-.8,.7]),H([.6,.24,-.05],[-.35,.1,-1],[-1,0,.2],-.5,[.25,-.8,.7]))],[1,both(BY)]],trail:[.13,.32]},
 hooking:{who:'ref',d:12.8,y:4.4,look:-.3,cam:[56,.3],keys:[[0,both(BY)],[.18,RO[0]],[.27,RO[0]],[.45,RO[1]],[.82,RO[1]],[1,both(BY)]],trail:[.27,.45]},
 charging:{who:'ref',cam:[32,.3],keys:[[0,both(BY)],...Array.from({length:25},(_,i)=>[.16+i*.68/24,chg(1.57-i*Math.PI/4)]),[1,both(BY)]],lin:[.16,.84],trail:[.3,.4],big:2.1},
 tripping:{who:'ref',d:16.5,y:3.3,cam:[62,0],knee:true,keys:TR,trail:[.28,.54]},
 highstick:{who:'ref',cam:[-14,-.55],y:4.7,keys:tap(pair(H([.6,1.2,-.72],[.2,.45,-1],[-1,0,-.2],1,[.7,-1,.3]),FI(.45,1.56,.86,{f:[.25,.35,-1],n:[-1,0,-.2],pole:[-.1,-.3,1]}))),trail:[.13,.3]},
 offside:{who:'lin',d:15.6,y:4.5,look:.6,cam:[16,0],keys:[[0,both(BY)],[.14,pair(BY,WH)],[.15,pair(BY,WH)],[.31,pair(H([.62,.42,2.3],[.28,-.06,1],[1,-.1,-.25],-1,[-.6,-.8,0]),WH)],[.84,pair(H([.62,.42,2.3],[.28,-.06,1],[1,-.1,-.25],-1,[-.6,-.8,0]),BY)],[1,both(BY)]],trail:[.15,.31]},
 stopup:{who:'lin',d:14.6,y:5.05,cam:[12,0],keys:[[0,both(BY)],[.16,pair(H([.05,2.85,.68],[0,1,0],[1,0,0],-1,[-.4,0,1]),BY)],[.3,pair(H([.05,2.85,.68],[0,1,0],[1,0,0],-1,[-.4,0,1]),WH)],[.84,pair(H([.05,2.85,.68],[0,1,0],[1,0,0],-1,[-.4,0,1]),WH)],[1,both(BY)]],trail:[.02,.16]},
 delayed:{who:'lin',d:14.6,y:5.05,cam:[12,0],keys:tap(pair(H([.05,2.85,.68],[0,1,0],[1,0,0],-1,[-.4,0,1]),RY)),trail:[.06,.3]},
 goal:{who:'ref',d:13,y:4.4,look:.1,cam:[52,0],keys:tap(pair(H([1.5,-.3,.7],[.85,-.5,.1],[-.2,-.3,-1],-1,[-.5,-.8,.3]),WH),{p0:pair(H([.75,-.1,.6],[.6,-.3,-.2],[0,-.3,-1],0,[-.8,-.5,.5]),WH),t0:.22,t1:.36}),trail:[.22,.36]},
 handpass:{who:'lin',d:13,y:4.3,cam:[50,0],keys:tap(pair(H([1.5,.3,.66],[1,.35,0],[-.35,1,0],-1,[-.6,-.8,.2]),BY),{p0:pair(H([-.35,-.8,.72],[-.35,-1,0],[1,-.3,0],-1,[-1,.1,.2]),BY),t0:.2,t1:.42}),trail:[.2,.42]},
 boarding:{who:'ref',cam:[22,0],keys:rep(pair(H([.7,.32,.95],[.25,0,-1],[-1,0,-.2],1,[-.3,-.6,.8]),PALM),pair(H([.88,.32,.2],[.15,0,-1],[-1,0,-.2],1,[-.1,-.6,.9]),PALM),1),trail:[.2,.36]},
 bodycheck:{who:'ref',cam:[14,0],keys:tap(pair(H([.6,.62,-.12],[-.35,.35,-1],[-1,-.2,.3],-1,[.4,-1,.5]),BY)),trail:[.06,.3]},
 butt:{who:'ref',cam:[18,0],keys:rep(pair(H([.62,.02,.85],[.15,0,-1],[0,-1,0],1,[-.4,-.3,1]),FORE),pair(H([.8,.04,.0],[.1,0,-1],[0,-1,0],1,[-.1,-.4,1]),FORE),1),trail:[.2,.36]},
 behind:{who:'ref',cam:[200,0],keys:tap(pair(H([-.62,-.42,-.02],[0,.05,-1],[-1,0,0],.2,[-.5,-.5,1]),BY)),trail:[.06,.3]},
 cross:{who:'ref',d:12.8,y:4.4,look:-.3,cam:[48,0],keys:rep(both(FI(.62,.3,.42,{f:[1,.1,-.1],n:[0,-1,0],pole:[-.6,-.6,.8]})),both(FI(1.6,.32,.38,{f:[1,0,-.05],n:[0,-1,0],pole:[-.2,-.8,.8]})),1),trail:[.2,.36]},
 delay:{who:'ref',d:13.4,y:4.5,look:-.35,cam:[46,0],keys:tap(pair(H([1.8,.5,.35],[1,.05,-.05],[-.1,0,-1],-1,[-.2,-1,.3]),BY),{p0:pair(H([.66,.36,-.1],[-.1,.1,-1],[-1,0,0],-1,[.1,-.6,1]),BY),t0:.24,t1:.46}),trail:[.3,.46]},
 elbowing:{who:'ref',cam:[-16,0],keys:rep(pair(H([.98,.12,-.02],[-.1,.2,-1],[-1,.1,-.2],-.6,[.3,-1,.4]),EL),pair(H([.78,.22,-.22],[-.25,.2,-1],[-1,.1,-.2],-.6,[.3,-1,.4]),EL),2),trail:[.17,.28]},
 roughing:{who:'ref',d:15,y:4.4,look:.75,cam:[8,0],keys:tap(pair(FI(.08,.95,2.5,{f:[0,0,1],n:[0,-1,0],pole:[-.6,-.7,0]}),BY),{p0:pair(FI(.5,.6,.75,{f:[.2,.5,-.4],n:[-.6,0,-1],pole:[-.6,-.7,.5]}),BY),t0:.2,t1:.33}),trail:[.2,.33]},
 head:{who:'ref',cam:[58,0],y:4.75,keys:tap(pair(H([-.3,1.62,.4],[-.05,.4,-1],[1,.1,-.1],-.6,[.2,.2,1]),BY)),trail:[.06,.3]},
 holding:{who:'ref',cam:[-24,0],keys:tap(pair(H([1.0,.16,.36],[-.05,.35,-1],[-1,0,.1],.55,[.1,-.8,.7]),RW),{p0:pair(H([1.05,-.15,.75],[.2,.3,-1],[-1,0,.1],0,[-.2,-.8,.7]),RW),t0:.22,t1:.36}),trail:[.22,.36]},
 facemask:{who:'ref',cam:[34,0],y:4.65,keys:tap(pair(FI(.88,.18,.2,{f:[.1,1,-.1],n:[-1,.1,0],pole:[-.4,-1,.6]}),BY),{p0:pair(FI(.98,1.25,.16,{f:[0,1,-.1],n:[-1,0,0],pole:[.3,-1,.6]}),BY),t0:.28,t1:.46}),trail:[.28,.46]},
 interference:{who:'ref',cam:[14,0],keys:tap(pair(H([.78,.55,-.12],[-.1,.7,-.75],[-1,0,.1],1,[.1,-1,.6]),H([.62,.52,-.12],[-.1,.7,-.75],[-1,0,.1],1,[.1,-1,.6]))),trail:[.1,.3]},
 kneeing:{who:'ref',d:16.5,y:3.3,cam:[34,0],keys:tap({...K0,kn:[.36,.36,.06],...KB},{p0:{...pair(H([1.0,-.5,.5],[.25,-1,-.1],[-1,-.25,0],-.6,[-.8,.1,.8]),BY),...KB},t0:.26,t1:.38,o:.7}),trail:[.26,.38]},
 slashing:{who:'ref',d:12,cam:[34,0],keys:rep(pair(H([.9,1.1,.45],[.5,.5,-.8],[-.8,.2,-.6],-1,[-.4,-.7,.8]),SL),pair(H([1.08,.47,.27],[.3,-.05,-1],[-1,0,-.3],-1,[-.2,-.7,.8]),SL),1),trail:[.2,.36]},
 spearing:{who:'ref',d:12.8,y:4.3,look:-.3,cam:[48,0],keys:[[0,both(BY)],[.18,pair(SP(.5,-.2),SP(.8,-.12))],[.24,pair(SP(.5,-.2),SP(.8,-.12))],[.38,pair(SP(1.35,-.05),SP(1.7,.02))],[.5,pair(SP(1.35,-.05),SP(1.7,.02))],[.72,both(BY)],[1,both(BY)]],trail:[.24,.38]},
 unsport:{who:'ref',cam:[12,0],y:4.65,keys:tap(pair(H([.86,.17,.02],[0,1,-.04],[-.4,0,-1],-1,[-.1,-.7,.8]),H([.86,.84,.42],[0,0,-1],[0,-1,0],-1,[-.1,-.1,1]))),trail:[.1,.3]},
 misconduct:{who:'ref',cam:[14,0],keys:tap(both(H([.08,-.6,.68],[.75,-.5,-.35],[-.3,-.2,-1],0,[-.5,-.1,1]))),trail:[.06,.3]},
 match:{who:'ref',cam:[14,0],d:13,y:4.9,keys:rep(pair(H([.05,2.3,.6],[0,.15,-1],[0,-1,-.1],-1,[0,.1,1]),BY),pair(H([.05,1.96,.5],[0,.12,-1],[0,-1,-.1],-1,[0,.1,1]),BY),2),trail:[.17,.28]},
 penshot:{who:'ref',cam:[12,0],d:14,y:5,keys:tap(pair(H([.2,2.42,-.05],[0,.8,-.6],[1,0,0],1,[.1,.1,1]),H([.02,2.4,-.05],[0,.8,-.6],[1,0,0],1,[.1,.1,1]))),trail:[.1,.3]}
};
let T,sc,cam,gl,figs={},hands; const mix=(a,b,t)=>a+(b-a)*t, mx=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)), ez=t=>t*t*(3-2*t);
const load=u=>new Promise((r,j)=>new T.GLTFLoader().load(u,g=>{ const M={}; g.scene.traverse(m=>{ if(m.isSkinnedMesh) M[m.name]=m.geometry; }); r(M); },undefined,j));
window.sigInit=async(W,Hh,url)=>{ T=V3.T=await import(url+'shared/vendor/three/three.min.js'); V3.dirty=false; V3.mats=V3.mats||{}; V3.cam=new T.PerspectiveCamera(40,1,1,99); V3.scene=new T.Scene();
  hands={rel:(await load(url+'sg/rel.glb')).skin,fist:(await load(url+'sg/fist.glb')).skin,flat:(await load(url+'sg/flat.glb')).skin};
  gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}); gl.setPixelRatio(1); gl.setSize(W,Hh); gl.outputColorSpace=T.SRGBColorSpace; gl.shadowMap.enabled=true; document.body.innerHTML=''; document.body.append(gl.domElement);
  sc=new T.Scene(); cam=new T.PerspectiveCamera(24,W/Hh,.1,200);
  const hemi=new T.HemisphereLight('#ffffff','#b9c8da',1.6), key=new T.DirectionalLight('#fff8ee',2.1), rim=new T.DirectionalLight('#bcd4ff',1.4); key.position.set(9,13,5); rim.position.set(-7,8,-7); key.castShadow=true; key.shadow.mapSize.set(2048,2048); Object.assign(key.shadow.camera,{left:-5,right:5,top:8,bottom:-3,near:1,far:40}); key.shadow.bias=-.0006; key.shadow.normalBias=.03; const fill=new T.DirectionalLight('#ffffff',.9); fill.position.set(12,4,2); sc.add(hemi,key,rim,fill); W_.lights=[hemi,key,rim];
  const cv=document.createElement('canvas'); cv.width=16; cv.height=256; const x=cv.getContext('2d'), g=x.createLinearGradient(0,0,0,256); g.addColorStop(0,'#1c2b44'); g.addColorStop(.62,'#5b7493'); g.addColorStop(.75,'#c9d8e8'); g.addColorStop(1,'#eef4fa'); x.fillStyle=g; x.fillRect(0,0,16,256); W_.bg=new T.CanvasTexture(cv); W_.bg.colorSpace=T.SRGBColorSpace;
  { const c=document.createElement('canvas'); c.width=c.height=128; const y=c.getContext('2d'), r=y.createRadialGradient(64,64,4,64,64,62); r.addColorStop(0,'rgba(15,30,55,.55)'); r.addColorStop(1,'rgba(15,30,55,0)'); y.fillStyle=r; y.fillRect(0,0,128,128); const m=new T.Mesh(new T.PlaneGeometry(3.6,3.6),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false})); m.rotation.x=-Math.PI/2; m.position.y=-.2; sc.add(m); }
  for(const who of ['ref','lin']){ V3.offReal='c'; const o={id:'sig-'+who,type:who==='ref'?'ref':'linesman',x:0,y:0}; V3.offWho={...V3.offWho,[o.id]:false}; V3.offFace={...V3.offFace,[o.id]:{r:who==='ref'?'caucasian':'african',hair:'short02',color:'#2a1d15'}};
    let e=null; for(let i=0;i<200&&!e;i++){ const q=V3.official(o); if(q&&q.real) e=q; else await new Promise(r=>setTimeout(r,60)); } if(!e) throw Error('no figure'); e.g.scale.setScalar(1); e.g.traverse(m=>{ if(m.isSprite) m.visible=false; }); if(e.lab) e.lab.visible=false; e.g.children.forEach(q=>{ if(q!==e.body) q.visible=false; }); sc.add(e.g); figs[who]=e; setup(e); }
  for(let i=0;i<100&&OR.left>0;i++) await new Promise(r=>setTimeout(r,60)); return OR.left; };
const W_={}; const parts=e=>{ const m={}; e.g.traverse(q=>{ if(q.isSkinnedMesh&&!q.ink) m[q.name]=q; }); return m; };
function setup(e){ const m=parts(e); e.m=m;
  const g=m.skin.geometry, p=g.attributes.position, n=g.attributes.normal, D={R:[],L:[]}, a=hands.rel.attributes, J=a.skinIndex, Wt=a.skinWeight, sk=m.skin.skeleton.bones.map(b=>b.name), hl=sk.indexOf('handL'), hr=sk.indexOf('handR');
  for(let i=0;i<p.count;i++) for(const s of ['L','R']){ let w=0; for(let k=0;k<4;k++) if(J.getComponent(i,k)===(s==='L'?hl:hr)) w+=Wt.getComponent(i,k); if(w>.2) D[s].push(i); }
  const g3=(at,i)=>[at.getX(i),at.getY(i),at.getZ(i)]; e.hd={}; for(const s of ['L','R']) e.hd[s]=D[s].map(i=>({i,p:['flat','rel','fist'].map(k=>g3(hands[k].attributes.position,i)),n:['flat','rel','fist'].map(k=>g3(hands[k].attributes.normal,i))})); e.hp=p; e.hn=n;
  // ink: flat colors, two tones, a dark outline
  const ink=(mat,o={})=>{ const c=new T.MeshLambertMaterial({map:o.map===undefined?mat.map:o.map,vertexColors:!!mat.vertexColors&&!o.flat,color:o.color||mat.color||'#fff',transparent:mat.transparent,opacity:mat.opacity,alphaTest:mat.alphaTest,side:mat.side,depthWrite:mat.depthWrite});
    c.onBeforeCompile=s=>{ s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','{ float l=dot(outgoingLight,vec3(.333))/max(dot(diffuseColor.rgb,vec3(.333)),.002); outgoingLight=diffuseColor.rgb*mix(.74,1.,smoothstep(.60,.64,l))'+(o.lift?'+vec3('+o.lift+')*smoothstep(.60,.64,l)':'')+'; }\n#include <opaque_fragment>'); }; c.customProgramCacheKey=()=>'ink'+(o.lift||0); return c; };
  e.swap=[]; e.hull=[]; const add=[]; e.body.traverse(q=>{ if(!q.isMesh) return; const real=q.material; const mats=Array.isArray(real)?real:[real]; const k=q.name; const mk=mats.map(z=>k==='skin'?ink(z,{map:null,flat:true,color:'#f0bf97'}):k==='kit'?ink(z):/eye|high/.test(k)?z:k===e.who.hair?ink(z,{lift:'.03'}):z.transparent?z:ink(z,{map:z.map||null})); e.swap.push([q,real,Array.isArray(real)?mk:mk[0]]); if(k==='skin'||k==='kit'||(!q.isSkinnedMesh&&!mats[0].transparent)) add.push(q); });
  for(const q of add){ const h=q.clone(false); h.ink=true; h.name=''; const c=new T.MeshBasicMaterial({color:'#0b1220',side:1}); const wd=q.isSkinnedMesh?.018:.016; c.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed+=normalize(normal)*'+wd+';'); }; c.customProgramCacheKey=()=>'hull'+wd; h.material=c; h.castShadow=false; h.visible=false; q.parent.add(h); if(h.isSkinnedMesh) h.bind(q.skeleton,q.bindMatrix); e.hull.push(h); } }
const curlSet=(e,s,g)=>{ const a=g<0?1+g:g, i=g<0?0:1; for(const v of e.hd[s]){ const p=v.p[i],q=v.p[i+1],n=v.n[i],m=v.n[i+1]; e.hp.setXYZ(v.i,mix(p[0],q[0],a),mix(p[1],q[1],a),mix(p[2],q[2],a)); e.hn.setXYZ(v.i,mix(n[0],m[0],a),mix(n[1],m[1],a),mix(n[2],m[2],a)); } e.hp.needsUpdate=e.hn.needsUpdate=true; };
const V=a=>new T.Vector3(...a), basis=(f,n)=>{ const F=V(f).normalize(), N=V(n); N.addScaledVector(F,-N.dot(F)).normalize(); return new T.Matrix4().makeBasis(F,N,F.clone().cross(N)); };
function arm(e,i,o){ const a=e.arms[i], s=a.s, L1=1.05, L2=.9, t=V(o.h).sub(a.sh.position), D=Math.min(L1+L2-.01,Math.max(.4,t.length())); t.normalize(); const po=V([o.pole[0],o.pole[1],o.pole[2]*s]); po.addScaledVector(t,-po.dot(t)).normalize();
  const ca=Math.max(-1,Math.min(1,(L1*L1+D*D-L2*L2)/(2*L1*D))), sa=Math.sqrt(1-ca*ca), el=t.clone().multiplyScalar(ca*L1).addScaledVector(po,sa*L1), fo=t.clone().multiplyScalar(D).sub(el).normalize(), dn=V([0,-1,0]);
  const q1=new T.Quaternion().setFromUnitVectors(dn,el.normalize()), q2=new T.Quaternion().setFromUnitVectors(dn,fo), B0=basis([0,-1,0],[-.34,0,-s]), qh=new T.Quaternion().setFromRotationMatrix(basis(o.f,o.n).multiply(B0.clone().invert()));
  const r=q2.clone().invert().multiply(qh); let an=2*Math.atan2(r.y,r.w); an=((an+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; const Y=k=>new T.Quaternion().setFromAxisAngle(V([0,1,0]),k); q2.multiply(Y(an*.6)); q1.multiply(Y(an*.12));
  a.sh.quaternion.copy(q1); a.el.quaternion.copy(q1.clone().invert().multiply(q2)); a.hand.quaternion.copy(q2.clone().invert().multiply(qh)); curlSet(e,s>0?'R':'L',o.g); }
function leg(L,low,fx,fz,toe){ const u=L.userData, dy=2.9-low, b=Math.atan2(fz,dy), l=Math.hypot(dy,fz), D=Math.min(2.895,Math.hypot(l,fx)), al=Math.atan2(fx,l), ga=Math.acos(Math.max(-1,Math.min(1,D/2.9))); L.rotation.set(-u.side*b,-u.side*toe,al+ga); u.knee.rotation.z=-2*ga; u.ankle.rotation.set(u.side*b*.7,0,ga-al); }
const lerpA=(a,b,t)=>({h:mx(a.h,b.h,t),f:mx(a.f,b.f,t),n:mx(a.n,b.n,t),pole:mx(a.pole,b.pole,t),g:mix(a.g,b.g,t)});
function pose(e,sg,u){ const K=sg.keys; let i=0; while(i<K.length-2&&u>K[i+1][0]) i++; const A=K[i],B=K[i+1]; let t=Math.max(0,Math.min(1,(u-A[0])/(B[0]-A[0]))); if(!(sg.lin&&A[0]>=sg.lin[0]-1e-6&&B[0]<=sg.lin[1]+1e-6)) t=ez(t); const a=A[1],b=B[1], low=mix(a.low||.1,b.low||.1,t), lean=mix(a.lean??-.06,b.lean??-.06,t);
  e.legs.forEach((L,i)=>leg(L,low,i?.1:-.05,.12,.22)); e.body.position.set(0,.26-low,0); e.up.rotation.set(0,0,lean*.6); e.chest.rotation.set(0,0,lean*.4); e.neck.rotation.set(0,0,-lean*.42); e.head.rotation.set(0,0,-lean*.42); e.g.updateMatrixWorld(true);
  const kneeAt=o=>{ const w=e.legs[1].userData.knee.localToWorld(V([.05,.05,0])); w.add(V(o)); return e.chest.worldToLocal(w).toArray(); };
  const fix=(q)=>q.kn?{...q.R,h:kneeAt(q.kn),f:e.chest.worldToLocal(e.chest.localToWorld(V([0,0,0])).add(V(q.R.f))).toArray(),n:e.chest.worldToLocal(e.chest.localToWorld(V([0,0,0])).add(V(q.R.n))).toArray()}:q.R;
  arm(e,1,lerpA(fix(a),fix(b),t)); arm(e,0,lerpA(a.L,b.L,t)); e.g.updateMatrixWorld(true); }
// Pointing to the face-off spot without a whistle.
{ const SPOT=H([.62,.42,2.3],[.28,-.06,1],[1,-.1,-.25],-1,[-.6,-.8,0]);
  S.offspot={...S.offside,keys:[[0,both(BY)],[.12,both(BY)],[.3,pair(SPOT,BY)],[.84,pair(SPOT,BY)],[1,both(BY)]],trail:[.12,.3]}; }
// The release: a linesman tells the partner that the blue line is covered.
S.release={who:'lin',d:15.6,y:4.3,look:.5,cam:[12,0],keys:[[0,both(BY)],[.1,pair(H([.8,.22,.32],[.1,-.15,-1],[-.3,-1,0],-1,[-.2,-.8,.7]),BY)],[.13,pair(H([.8,.22,.32],[.1,-.15,-1],[-.3,-1,0],-1,[-.2,-.8,.7]),BY)],[.3,pair(H([.3,.02,2.2],[.12,-.5,.86],[.1,-.86,-.5],-1,[-.6,-.7,0]),BY)],[.8,pair(H([.3,.02,2.2],[.12,-.5,.86],[.1,-.86,-.5],-1,[-.6,-.7,0]),BY)],[1,both(BY)]],trail:[.13,.3]};
// The same moves by a referee (orange armbands), for a delayed penalty, no goal and a penalty whistle.
for(const [a,b] of [['armref','delayed'],['washref','washout'],['stopref','stopup']]) S[a]={...S[b],who:'ref'};
window.sigFrame=(id,u,mode)=>{ const sg=S[id], e=figs[sg.who]; for(const k in figs) figs[k].g.visible=figs[k]===e; pose(e,sg,u);
  const inkOn=mode==='ink'; for(const f of Object.values(figs)){ for(const [q,r,k] of f.swap) q.material=inkOn?k:r; for(const h of f.hull) h.visible=inkOn; } sc.background=inkOn?new T.Color('#ffffff'):W_.bg; W_.lights[0].intensity=inkOn?1.0:1.6; W_.lights[2].intensity=inkOn?0:1.4; gl.shadowMap.enabled=true;
  const yaw=sg.cam[0]*Math.PI/180, d=sg.d||11.4, y=sg.y||4.55; cam.position.set(Math.cos(yaw)*d,y+.7,Math.sin(yaw)*d); cam.lookAt(0,y,sg.look||0); cam.updateMatrixWorld(); gl.render(sc,cam); };
window.sigHands=(id,u)=>{ const sg=S[id], e=figs[sg.who]; pose(e,sg,u); return e.arms.map(a=>{ const v=a.hand.localToWorld(V([0,-.35,0])).project(cam); return [v.x,v.y]; }); };
})();
