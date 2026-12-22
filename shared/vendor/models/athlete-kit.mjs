// The pieces make-athlete-football.mjs and make-athlete-basketball.mjs build their players from:
// the skeleton, smooth skinned surfaces, and the export to a small .glb. Everything is drawn here in
// code (no third-party art, no scans, nobody's likeness), so the models carry no outside license.
//
// Same rig as the hockey models (make-athlete-hd.mjs): bones named root, hipL/R, kneeL/R, ankleL/R,
// spine, chest, neck, head, shL/R, elL/R, handL/R, identity rest rotations, facing +X, up +Y, right side +Z,
// limbs hanging straight down. The lengths are the ones the sports' poses use (court3d.js, football's
// scene3d.js): thigh and shin 1.45 ft, ankle .22 ft up, upper arm 1.05 ft.
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// GLTFExporter reads its own Blob with FileReader, which Node does not have.
globalThis.FileReader = class { readAsArrayBuffer(b){ b.arrayBuffer().then(r=>{ this.result=r; this.onloadend&&this.onloadend(); this.onload&&this.onload({target:this}); }); }
  readAsDataURL(b){ b.arrayBuffer().then(r=>{ this.result='data:application/octet-stream;base64,'+Buffer.from(r).toString('base64'); this.onloadend&&this.onloadend(); this.onload&&this.onload({target:this}); }); } };

// Part numbers, kept on every vertex (_PART). The app colors or hides parts by them (athlete3d.js APART).
export const PART={cloth:0,skin:1,face:2,shoe:3,sole:4,accent:5,sock:6,glove:7,shell:8,mask:9,dark:10,visor:11,white:12,hairShort:13,hairBig:14,hairTail:15,band:16,sleeve:17,leg:18,arm:19,cap:20,headset:21,padcap:22,hairBun:23,hairBraid:24,hairPuff:25,tie:26,pants:27,shorts:28,belt:29};
// Baseball and softball (make-athlete-baseball.mjs): gloves, catcher's gear, caps and helmets.
Object.assign(PART,{handL:40,mitt:41,cmitt:42,lace:43,bill:44,button:45,hbill:46,cshell:47,cmask:48,chestpad:49,shin:50,cuff:51,guard:52,visorcap:53,buckle:54,fistL:55,fistR:56,strap:57});

export const THIGH=1.45, SHIN=1.45, FOOT=.22, HIP=THIGH+SHIN+FOOT, UPPER=1.05, FORE=.88;
export const sm=(a,b,v)=>{ const t=Math.max(0,Math.min(1,(v-a)/(b-a))); return t*t*(3-2*t); };
export const gauss=(x,m,s)=>Math.exp(-((x-m)*(x-m))/(2*s*s));
export const wrap=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
// Around a body part as a texture coordinate, 0..1, reading left to right from outside; .5 is the back.
export const around=a=>1-a/(2*Math.PI);
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);

// tail: one more bone at the back of the head, for hair that swings.
export function makeBody({shZ=.66,hipZ=.36,tail=false}={}){
  const bones={}, bone=(name,parent,x,y,z)=>{ const b=new THREE.Bone(); b.name=name; b.position.set(x,y,z); if(parent) bones[parent].add(b); bones[name]=b; };
  bone('root',null,0,0,0);
  for(const [s,z] of [['L',-hipZ],['R',hipZ]]){ bone('hip'+s,'root',0,HIP,z); bone('knee'+s,'hip'+s,0,-THIGH,0); bone('ankle'+s,'knee'+s,0,-SHIN,0); }
  bone('spine','root',0,HIP,0); bone('chest','spine',0,1,0); bone('neck','chest',0,1.04,0); bone('head','neck',0,.19,0);
  for(const [s,z] of [['L',-shZ],['R',shZ]]){ bone('sh'+s,'chest',0,.97,z); bone('el'+s,'sh'+s,0,-UPPER,0); bone('hand'+s,'el'+s,0,-FORE,0); }
  if(tail) bone('tail','head',-.36,.6,0);
  const order=Object.keys(bones), idx=n=>order.indexOf(n); bones.root.updateMatrixWorld(true);
  const Y={hip:HIP,knee:HIP-THIGH,ankle:FOOT,sh:HIP+1.97,el:HIP+1.97-UPPER,hand:HIP+1.97-UPPER-FORE,neck:HIP+2.04,head:HIP+2.23}, shz=shZ, hz=hipZ;
  const P=[],N=[],UV=[],SI=[],SW=[],PT=[],IX=[], WHITE=[.985,.985];
  function put(p,n,uv,w,part){ const e=Object.entries(w).filter(([,v])=>v>4e-3).sort((a,b)=>b[1]-a[1]).slice(0,4), s=e.reduce((a,[,v])=>a+v,0)||1;
    P.push(p.x,p.y,p.z); N.push(n.x,n.y,n.z); UV.push(uv[0],uv[1]); PT.push(part); for(let k=0;k<4;k++){ SI.push(e[k]?idx(e[k][0]):0); SW.push(e[k]?e[k][1]/s:0); } return P.length/3-1; }
  // A surface f(a,v): a goes around (0..2π, or a0..a1), v along (0..1). Normals come from the surface
  // itself, so bumps (muscles, folds) are lit properly. out: a point inside, to tell which way is out.
  function surf({f,nu=20,nv=10,a0=0,a1=Math.PI*2,part,uv,weight,cap0,cap1,flip,vs}){ const rows=[], e=1e-3, ts=vs||Array.from({length:nv+1},(_,i)=>i/nv);
    for(const v of ts){ const row=[]; for(let i=0;i<=nu;i++){ const a=a0+(a1-a0)*i/nu, p=f(a,v), da=f(a+e,v).sub(f(a-e,v)), dv=f(a,Math.min(1,v+e)).sub(f(a,Math.max(0,v-e))); let n=dv.cross(da); if(n.lengthSq()<1e-16) n=f(a,v>.5?v-.02:v+.02).sub(f(a+Math.PI,v>.5?v-.02:v+.02)); n.normalize(); if(flip) n.negate();
        row.push(put(p,n,uv?uv(a,v,p):WHITE,weight(p,v,a),part)); } rows.push(row); }
    for(let r=0;r<rows.length-1;r++) for(let i=0;i<nu;i++){ const a=rows[r][i],b=rows[r][i+1],c=rows[r+1][i],d=rows[r+1][i+1]; IX.push(a,c,b,b,c,d); }
    const cap=(v,row,up)=>{ const c=V(0,0,0); for(let i=0;i<nu;i++) c.add(f(a0+(a1-a0)*i/nu,v)); c.multiplyScalar(1/nu); const q=f(a0,v>.5?v-.05:v+.05), n=c.clone().sub((()=>{ const m=V(0,0,0); for(let i=0;i<nu;i++) m.add(f(a0+(a1-a0)*i/nu,v>.5?v-.05:v+.05)); return m.multiplyScalar(1/nu); })()).normalize(); const k=put(c,n,uv?uv(a0,v,c):WHITE,weight(c,v,0),part); for(let i=0;i<nu;i++) IX.push(k,row[i],row[i+1]); };
    if(cap0) cap(0,rows[0]); if(cap1) cap(1,rows[rows.length-1]); return rows; }
  // Smooth curve through key rings [y, cx, rx, rz, square?] (Catmull-Rom); square>0 makes a boxier section.
  function rings(keys,{cz=0,bump}={}){ const n=keys.length-1, at=(j,t)=>{ const K=i=>keys[Math.max(0,Math.min(n,i))][j]??0, i=Math.min(n-1,Math.floor(t*n)), u=t*n-i, a=K(i-1),b=K(i),c=K(i+1),d=K(i+2);
        const ya=keys[Math.max(0,i-1)][0], yb=keys[i][0], yc=keys[i+1][0], yd=keys[Math.min(n,i+2)][0], h=yc-yb||1e-6, m1=(c-a)/((yc-ya)||1e-6)*h, m2=(d-b)/((yd-yb)||1e-6)*h;
        if(j===0) return b+(c-b)*u; const u2=u*u,u3=u2*u; return (2*u3-3*u2+1)*b+(u3-2*u2+u)*m1+(-2*u3+3*u2)*c+(u3-u2)*m2; };
    return (a,v)=>{ v=Math.max(0,Math.min(1,v)); const y=at(0,v), cx=at(1,v), rx=Math.max(.001,at(2,v)), rz=Math.max(.001,at(3,v)), q=at(4,v), ct=Math.cos(a), st=Math.sin(a);
      const k=q>.01?Math.pow(Math.pow(Math.abs(ct),2+q*3)+Math.pow(Math.abs(st),2+q*3),-1/(2+q*3)):1, b=bump?bump(wrap(a),y,v):0;
      return V(cx+(rx*k+b)*ct,y,cz+(rz*k+b)*st); }; }
  // Ring positions so that every key ring gets a row, plus `sub` rows between each pair.
  const steps=(keys,sub=2)=>{ const n=keys.length-1, o=[]; for(let i=0;i<n;i++) for(let s=0;s<sub;s++) o.push((i+s/sub)/n); o.push(1); return o; };
  const tube=o=>surf({...o,f:rings(o.keys,o),vs:steps(o.keys,o.sub||2)});
  // A three.js geometry as a part (face-mask bars, fingers, balls of the ears): moved, one set of weights.
  function solid(geo,part,w,m){ if(m) geo.applyMatrix4(m); const p=geo.attributes.position, n=geo.attributes.normal, b=P.length/3; for(let i=0;i<p.count;i++) put(V(p.getX(i),p.getY(i),p.getZ(i)),V(n.getX(i),n.getY(i),n.getZ(i)),WHITE,typeof w==='function'?w(p.getY(i)):w,part);
    const ix=geo.index?geo.index.array:Array.from({length:p.count},(_,i)=>i); for(const i of ix) IX.push(b+i); }
  const rod=(pts,r,part,w,seg=6,closed=false,n)=>solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),closed),n||Math.max(4,pts.length*3),r,seg,closed),part,w);
  const ball=(x,y,z,rx,ry,rz,part,w,a=12,b=8)=>solid(new THREE.SphereGeometry(1,a,b),part,w,new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion(),V(rx,ry,rz)));

  /* ---- limbs, hands, feet and head: the same anatomy for both sports ---- */
  const side=z=>z<0?'L':'R';
  // Bare arm from the shoulder to the wrist: deltoid, biceps, triceps, forearm. k: how thick.
  function arm(z,{k=1,from=1,part=PART.arm,uv,delt=1}={}){ const S=side(z), y=Y.sh, s=Math.sign(z), W=p=>{ const e=1-sm(Y.el-.12,Y.el+.12,p.y), h=1-sm(Y.hand-.02,Y.hand+.1,p.y), c=.35*sm(y+.02,y+.24,p.y); return {['hand'+S]:h,['el'+S]:e*(1-h),['sh'+S]:(1-e)*(1-c),chest:c}; };
    const keys=[[Y.hand-.06,.0,.1,.075],[Y.hand+.05,0,.098,.08],[Y.hand+.22,0,.115,.1],[Y.hand+.45,.01,.15,.14],[Y.hand+.66,.015,.175,.165],[Y.el-.05,0,.16,.155],[Y.el+.06,0,.158,.155],[Y.el+.25,.01,.18,.165],[Y.el+.48,.015,.205,.185],[Y.el+.68,.01,.205,.195],[y-.18,0,.228,.212],[y-.04,-.01,.232,.208],[y+.06,-.02,.2,.178],[y+.125,-.02,.135,.125],[y+.15,-.02,.001,.001]].map(q=>[q[0],q[1],q[2]*k,q[3]*k]);
    const f=rings(keys,{cz:z,bump:(a,yy)=>{ const d=Math.abs(a), o=wrap(a-s*Math.PI/2); return k*(.028*gauss(d,0,.6)*gauss(yy,Y.el+.5,.17)+.024*gauss(d,Math.PI,.6)*gauss(yy,Y.el+.62,.2)+.045*delt*gauss(o,0,.8)*gauss(yy,y-.08,.17)+.02*gauss(o,.3,.6)*gauss(yy,Y.el-.25,.15)); }});
    const all=steps(keys,1), n=keys.length-1, vs=all.filter((v,i)=>keys[Math.min(n,Math.round(v*n))][0]<=y+.24&&v<=from+1e-6); surf({f,nu:16,vs,part,weight:W,uv}); }
  // Hand: palm, four slightly curled fingers and a thumb. The palm faces the body.
  function hand(z,{part=PART.skin,k=1}={}){ const S=side(z), s=Math.sign(z), y=Y.hand, W={['hand'+S]:1}; // palm normal: -s along z
    const keys=[[y-.42,.0,.13,.045],[y-.36,.0,.17,.062],[y-.2,.005,.168,.072],[y-.06,.0,.12,.075],[y+.04,0,.1,.078]].map(q=>[q[0],q[1],q[2]*k,q[3]*k,.4]);
    tube({keys,cz:z,nu:12,sub:1,part,weight:()=>W,cap0:true,cap1:true});
    [[-.118,.2,.034],[-.042,.25,.037],[.038,.26,.038],[.115,.225,.036]].forEach(([x,L,r])=>rod([[x*k,y-.36,z],[x*1.06*k,y-.39-L*.42,z-s*.015],[x*1.08*k,y-.4-L*.78,z-s*.055],[x*1.06*k,y-.4-L,z-s*.1]],r*k,part,W,5,false,5));
    for(const [x,L] of [[-.118,.2],[-.042,.25],[.038,.26],[.115,.225]]) ball(x*1.06*k,y-.4-L,z-s*.1,.035*k,.035*k,.035*k,part,W,6,4);
    rod([[.1*k,y-.13,z-s*.02],[.2*k,y-.22,z-s*.045],[.235*k,y-.33,z-s*.07],[.23*k,y-.41,z-s*.085]],.04*k,part,W,6,false,5); ball(.23*k,y-.415,z-s*.086,.038*k,.038*k,.038*k,part,W,6,4); }
  // Bare leg: quads in front, hamstring behind, kneecap, calf. top: how far up the thigh it goes.
  function leg(z,{k=1,top=HIP-.5,part=PART.leg,uv,low=.3}={}){ const S=side(z), s=Math.sign(z), kn=Y.knee, keys=[[low,-.03,.12,.105],[.45,-.03,.122,.108],[.7,-.03,.15,.14],[.95,-.04,.19,.18],[1.15,-.04,.205,.195],[1.38,-.015,.185,.175],[kn-.12,.01,.175,.165],[kn+.02,.02,.185,.17],[kn+.18,.015,.195,.185],[kn+.45,.01,.24,.225],[kn+.8,.01,.285,.265],[HIP-.4,0,.32,.3]].map(q=>[q[0],q[1],q[2]*k,q[3]*k]).filter(q=>q[0]<=top+.2);
    tube({keys,cz:z,nu:18,sub:1,part,uv,cap1:true,weight:p=>{ const a=1-sm(.25,.5,p.y), h=sm(kn-.14,kn+.16,p.y); return {['ankle'+S]:a,['knee'+S]:(1-a)*(1-h),['hip'+S]:h}; },
      bump:(a,y)=>{ const d=Math.abs(a); return k*(.035*gauss(d,0,.4)*gauss(y,kn+.03,.09)+.055*gauss(d,Math.PI,.75)*gauss(y,1.12,.2)+.02*gauss(wrap(a-s*.9),0,.4)*gauss(y,kn+.28,.12)+.02*gauss(wrap(a+s*.8),0,.4)*gauss(y,kn+.24,.1)+.012*gauss(d,0,.25)*gauss(y,.9,.3)); }}); }
  // Shoe: a shaped upper, a sole with a midsole edge, laces and an ankle collar. high: collar height.
  function shoe(z,{high=.52,studs=false}={}){ const S=side(z), s=Math.sign(z), W={['ankle'+S]:1}, X=v=>-.33+1.1*v, half=v=>(.135+.075*sm(.25,.72,v))*Math.pow(Math.max(0,1-Math.pow(Math.abs(v*2-1),4.5)),.5), top=v=>.4-.05*v-.2*sm(.3,.72,v)-.07*sm(.75,1,v), off=v=>-s*.03*sm(.4,1,v), SV=Array.from({length:15},(_,i)=>.5-.5*Math.cos(Math.PI*i/14));
    surf({part:PART.shoe,nu:18,vs:SV,cap0:true,cap1:true,weight:()=>W,f:(a,v)=>{ v=.004+.992*v; const c=Math.cos(a), n=Math.sin(a), h=top(v), round=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,v*2-1),6))); return V(X(v),.07+(n>0?Math.pow(n,.75)*(h-.07)*Math.max(.35,round):n*.02),z+off(v)+half(v)*Math.sign(c)*Math.pow(Math.abs(c),.65)); }});
    surf({part:PART.sole,nu:18,vs:SV,cap0:true,cap1:true,weight:()=>W,f:(a,v)=>{ v=.004+.992*v; const c=Math.cos(a), n=Math.sin(a); return V(X(v)*1.02,(n>0?.115:.012)+.0*n+(n>0?.012*n:0),z+off(v)+(half(v)+.018)*Math.sign(c)*Math.pow(Math.abs(c),.5)); }});
    tube({cz:z,nu:16,sub:1,part:PART.shoe,keys:[[.2,-.08,.2,.14],[.3,-.09,.185,.145],[.4,-.08,.175,.142],[high,-.065,.165,.14],[high+.02,-.06,.14,.12]],weight:p=>({['ankle'+S]:1-.45*sm(.35,.6,p.y),['knee'+S]:.45*sm(.35,.6,p.y)})});
    for(let i=0;i<4;i++){ const v=.36+i*.085, y=top(v)+.012; rod([[X(v),y-.03,z+off(v)-.075],[X(v)+.01,y,z+off(v)],[X(v),y-.03,z+off(v)+.075]],.014,PART.white,W,4,false,4); }
    for(const q of [-1,1]) rod([[-.24,.24,z+q*.142],[-.05,.17,z+q*.165],[.12,.2,z+q*.178],[.26,.13,z+q*.2]],.022,PART.accent,W,5,false,6);
    if(studs) for(const [x,q] of [[-.2,-.07],[-.2,.07],[.25,-.1],[.25,.1],[.5,-.09],[.5,.09]]) solid(new THREE.CylinderGeometry(.028,.02,.05,6),PART.dark,W,new THREE.Matrix4().makeTranslation(x,.0,z+q)); }
  // Head: skull, brow, cheekbones, nose, lips, chin and ears; the eyes, brows and beard are painted (face UV).
  const H0=Y.head, hk=[[-.1,-.02,.13,.13],[-.02,.03,.215,.165],[.07,.03,.265,.205],[.18,.02,.295,.235],[.3,0,.312,.255],[.42,-.015,.322,.264],[.54,-.03,.328,.27],[.66,-.04,.305,.252],[.76,-.05,.235,.2],[.815,-.055,.13,.115],[.835,-.055,.01,.01]].map(q=>[H0+q[0],...q.slice(1)]);
  const headF=rings(hk,{bump:(a,y)=>{ const d=Math.abs(a), h=y-H0; return .078*gauss(d,0,.13)*gauss(h,.3,.05)+.05*gauss(d,0,.11)*gauss(h,.38,.055)+.032*gauss(d,.2,.11)*gauss(h,.285,.032)-.032*gauss(d,.4,.15)*gauss(h,.42,.04)+.018*gauss(d,.38,.3)*gauss(h,.49,.03)+.024*gauss(d,0,.2)*gauss(h,.185,.022)+.02*gauss(d,0,.2)*gauss(h,.14,.022)-.014*gauss(d,0,.25)*gauss(h,.163,.008)+.028*gauss(d,0,.22)*gauss(h,.03,.045)+.016*gauss(d,.85,.25)*gauss(h,.33,.06)+.012*gauss(d,1.35,.3)*gauss(h,.1,.07); }});
  function head({nu=36,nv=26}={}){ // face UV: u .77-.97 (seen from the front, the nose at .87), v .02-.34
    const uv=(a,v,p)=>{ const w=wrap(a); return Math.abs(w)<1.75?[.87-w/1.75*.1,.34-.32*Math.max(0,Math.min(1,(p.y-(H0-.1))/.94))]:[w>0?.772:.968,.33]; };
    const W={head:1}; surf({f:headF,part:PART.face,nu,weight:p=>{ const h=sm(H0-.1,H0+.02,p.y); return {head:h,neck:1-h}; },uv,vs:Array.from({length:nv+1},(_,i)=>i/nv)});
    for(const s of [-1,1]){ ball(-.03,H0+.36,s*.268,.075,.105,.03,PART.skin,W,10,6); ball(-.015,H0+.355,s*.29,.035,.06,.014,PART.skin,W,8,5); } }
  function neck(r=.185){ tube({part:PART.skin,nu:16,sub:1,keys:[[Y.neck-.12,-.03,r*1.5,r*1.75],[Y.neck-.01,-.03,r*1.12,r*1.18],[Y.neck+.1,-.02,r,r*.98],[Y.neck+.22,-.015,r*.98,r*.96],[Y.neck+.36,-.02,r*.95,r*.95]],weight:p=>{ const n=sm(Y.neck-.15,Y.neck+.05,p.y), h=sm(Y.neck+.1,Y.neck+.3,p.y); return {chest:1-n,neck:n*(1-h),head:n*h}; }}); }
  // Hair as a shell over the skull: hairline by angle (forehead, temples, nape), off(a,h) its thickness.
  function hair(part,off,line=d=>.62-.02*Math.cos(d*2)-.36*sm(1.0,1.45,d)-.13*sm(1.7,2.4,d)){ const at=y=>{ let lo=0,hi=1; for(let i=0;i<22;i++){ const m=(lo+hi)/2; if(headF(1,m).y<y) lo=m; else hi=m; } return lo; };
    surf({part,nu:30,nv:9,weight:()=>({head:1}),f:(a,v)=>{ const d=Math.abs(wrap(a)), l=line(d), h=l+(.834-l)*v, p=headF(a,at(H0+h)), c=V(-.03,H0+.42,0), o=off(d,h)*Math.min(1,.25+v*5); return p.add(p.clone().sub(c).normalize().multiplyScalar(o)); }}); }

  function save(out,name){ const g=new THREE.BufferGeometry(), n=P.length/3;
    // Face every triangle the way its normals point.
    for(let i=0;i<IX.length;i+=3){ const [a,b,c]=[IX[i],IX[i+1],IX[i+2]], p=k=>V(P[k*3],P[k*3+1],P[k*3+2]), f=p(b).sub(p(a)).cross(p(c).sub(p(a))), m=V(0,0,0); for(const k of [a,b,c]) m.add(V(N[k*3],N[k*3+1],N[k*3+2])); if(f.dot(m)<0){ IX[i+1]=c; IX[i+2]=b; } }
    const ix=[]; for(let i=0;i<IX.length;i+=3){ const [a,b,c]=[IX[i],IX[i+1],IX[i+2]], p=k=>V(P[k*3],P[k*3+1],P[k*3+2]); if(p(b).sub(p(a)).cross(p(c).sub(p(a))).lengthSq()>1e-14) ix.push(a,b,c); }
    // Small number formats (KHR_mesh_quantization, which three.js reads as is): about half the size.
    const q=(arr,T,m)=>T.from(arr,v=>Math.round(v*m)), W8=new Uint8Array(n*4); for(let i=0;i<n;i++){ let left=255; for(let k=3;k>0;k--){ const w=Math.round(SW[i*4+k]*255); W8[i*4+k]=w; left-=w; } W8[i*4]=left; }
    g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.BufferAttribute(q(N,Int8Array,127),3,true)); g.setAttribute('uv',new THREE.BufferAttribute(q(UV,Uint16Array,65535),2,true));
    g.setAttribute('skinIndex',new THREE.BufferAttribute(Uint8Array.from(SI),4)); g.setAttribute('skinWeight',new THREE.BufferAttribute(W8,4,true)); g.setAttribute('_part',new THREE.BufferAttribute(Uint8Array.from(PT),1)); g.setIndex(ix); g.computeBoundingSphere();
    const mesh=new THREE.SkinnedMesh(g,new THREE.MeshStandardMaterial({name,color:0xffffff,roughness:.7})); mesh.name=name; mesh.normalizeSkinWeights=()=>{};
    const scene=new THREE.Scene(), holder=new THREE.Group(); scene.name=name; holder.name='Athlete'; holder.add(bones.root); holder.add(mesh); scene.add(holder); holder.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(order.map(k=>bones[k])));
    new GLTFExporter().parse(scene,glb=>{ writeFileSync(out,Buffer.from(glb)); console.log(`${out}: ${(glb.byteLength/1024).toFixed(0)} KB, ${n} vertices, ${ix.length/3} triangles, ${order.length} bones`); },e=>{ console.error(e); process.exit(1); },{binary:true}); }
  return {Y,shZ:shz,hipZ:hz,H0,headF,surf,rings,steps,tube,solid,rod,ball,arm,hand,leg,shoe,head,neck,hair,save};
}
