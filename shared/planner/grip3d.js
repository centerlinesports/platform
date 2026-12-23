// 🧤 3D player gloves for the Game look (game3d.js): a hockey glove closed round the stick's shaft.
//
// Our own design, drawn here in code like gear3d.js and mitts3d.js: no model file and no brand's
// product copied. Every piece is a padded block (a superellipsoid: a box with soft, swollen sides),
// so the fingers, the rolls on the back of the hand and the thumb read as separate pads.
//   fist - four fingers wrapped round the shaft, the thumb closed over them, the back of the hand
//          and the palm. It hangs from the hand bone, so it turns at the wrist.
//   cuff - the gauntlet over the end of the sleeve. It hangs from the elbow bone, so it always
//          follows the forearm however the wrist bends.
// Frame, in feet, at rest: the wrist is the origin, the forearm comes down from +Y and the arm hangs
// with the thumb side forward (+X). A held shaft runs along X through HOLD, its blade end toward +X:
// both thumbs point down the stick, as in a real grip. rig3d.js v3Hold turns the hand to match.
// Needs only three.js (T).
export const GRIP3D=(()=>{
  const {abs,sign,pow,sin,cos,PI}=Math;
  const DOWN=.37, IN=.075, BIG=1.1;                                  // from the wrist to the middle of the shaft: down the hand, and toward the palm
  const hold=side=>[0,-DOWN*BIG,-side*IN*BIG];                       // side: -1 the left hand, 1 the right
  const spow=(v,e)=>sign(v)*pow(abs(v),e);
  function builder(q){ const P=[],N=[],C=[],I=[], nu=q==='low'?8:14, nv=q==='low'?5:8;
    // A pad: middle c, three unit axes with their half sizes, how boxy it is (1 = an ellipsoid), and its color.
    const pad=(c,ax,r,e,col)=>{ const o=P.length/3, k=2-e;
      for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++){ const t=-PI/2+PI*j/nv, a=2*PI*i/nu, ct=cos(t), st=sin(t), ca=cos(a), sa=sin(a);
        const l=[spow(ct,e)*spow(ca,e)*r[0],spow(ct,e)*spow(sa,e)*r[1],spow(st,e)*r[2]], m=[spow(ct,k)*spow(ca,k)/r[0],spow(ct,k)*spow(sa,k)/r[1],spow(st,k)/r[2]];
        const w=v=>[0,1,2].map(d=>v[0]*ax[0][d]+v[1]*ax[1][d]+v[2]*ax[2][d]), p=w(l), n=w(m), L=Math.hypot(...n)||1;
        P.push(p[0]+c[0],p[1]+c[1],p[2]+c[2]); N.push(n[0]/L,n[1]/L,n[2]/L); C.push(...col); }
      for(let j=0;j<nv;j++) for(let i=0;i<nu;i++){ const a=o+j*(nu+1)+i, b=a+1, d=a+nu+1; I.push(a,b,d,b,d+1,d); } };
    return {pad,geo(T){ const v=k=>[I[k]*3,I[k+1]*3,I[k+2]*3];                      // a mirrored hand turns its triangles inside out: face each one along its normals
      for(let k=0;k<I.length;k+=3){ const [a,b,d]=v(k), u=[0,1,2].map(i=>P[b+i]-P[a+i]), w=[0,1,2].map(i=>P[d+i]-P[a+i]), f=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
        if([0,1,2].reduce((s,i)=>s+f[i]*(N[a+i]+N[b+i]+N[d+i]),0)<0){ const t=I[k+1]; I[k+1]=I[k+2]; I[k+2]=t; } }
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3)); g.setAttribute('normal',new T.BufferAttribute(new Float32Array(N),3)); g.setAttribute('color',new T.BufferAttribute(new Float32Array(C),3)); g.setIndex(I); g.computeBoundingSphere(); return g; }}; }
  const cache=new Map(), once=(k,f)=>{ if(!cache.has(k)) cache.set(k,f()); return cache.get(k); };
  const paint=(T,o)=>{ const c=h=>{ const x=new T.Color(h); return [x.r,x.g,x.b]; }; return {main:c(o.main),trim:c(o.trim),palm:c('#8f8676'),dark:c('#10151f')}; };

  // Written as (u, v, w): u toward the thumb side, v down the hand, w toward the palm.
  const fistGeo=(T,side,o)=>once(['f',side,o.main,o.trim,o.q].join(),()=>{ const B=builder(o.q), K=paint(T,o), at=(u,v,w)=>[u,-v,-side*w];
    // A pad from a to b in the v-w plane at u, r thick and hu wide each way.
    const seg=(u,a,b,hu,r,col,u2=u,e=.5)=>{ const A=at(u,...a), Z=at(u2,...b), d=A.map((x,i)=>Z[i]-x), L=Math.hypot(...d)||1, y=d.map(x=>x/L), x=[1,0,0], dot=y[0]; const x1=x.map((k,i)=>k-y[i]*dot), xl=Math.hypot(...x1), X=x1.map(k=>k/xl), z=[X[1]*y[2]-X[2]*y[1],X[2]*y[0]-X[0]*y[2],X[0]*y[1]-X[1]*y[0]];
      B.pad(A.map((k,i)=>(k+Z[i])/2),[X,y,z],[hu,L/2+r*.55,r],e,col); };
    const V=DOWN, W=IN;
    // Back of the hand: two wide rolls and a team-color bar between them and the knuckles.
    seg(0,[.03,-.075],[.12,-.1],.2,.085,K.main); seg(0,[.17,-.11],[.21,-.112],.205,.08,K.trim); seg(0,[.27,-.108],[.32,-.1],.215,.085,K.main);
    // Palm and heel of the hand, up against the shaft.
    seg(0,[.05,.015],[.24,.03],.175,.075,K.palm);
    // Fingers: knuckle pad, middle pad and tip, round the shaft and back to the palm.
    [[.168,.0],[.056,.012],[-.056,.008],[-.165,-.012]].forEach(([u,l],i)=>{ const h=.053;
      seg(u,[V+.03,W-.17],[V+.1+l,W-.125],h,.062,K.main); seg(u,[V+.145+l,W-.055],[V+.15+l,W+.04],h,.058,i===1||i===2?K.main:K.main); seg(u,[V+.105+l,W+.105],[V+.02,W+.128],h*.96,.05,K.main); seg(u,[V-.045,W+.12],[V-.07,W+.105],h*.9,.043,K.palm); });
    // Thumb: from the wrist round the shaft on the other side, its tip closed over the first finger.
    seg(.17,[.09,.0],[.19,.06],.075,.08,K.main,.235); seg(.245,[.23,.1],[V-.03,W+.12],.07,.068,K.main,.225); seg(.215,[V+.0,W+.155],[V+.07,W+.165],.06,.05,K.trim,.18);
    // The wrist, seen between the hand and the cuff when it bends.
    B.pad([0,.01,0],[[1,0,0],[0,1,0],[0,0,1]],[.185,.15,.15],.9,K.dark);
    return B.geo(T); });
  // Around the forearm, y up from the wrist: a snug band, a wide padded plate and a flared rim.
  const cuffGeo=(T,side,o)=>once(['c',side,o.main,o.trim,o.q].join(),()=>{ const B=builder(o.q), K=paint(T,o), n=o.q==='low'?6:8;
    B.pad([0,.17,0],[[1,0,0],[0,0,1],[0,1,0]],[.262,.262,.17],.62,K.dark);
    for(let i=0;i<n;i++){ const a=2*PI*(i+.5)/n, c=cos(a), s=sin(a), out=-side*s<.35, t=.27*PI/n*2*.56; // pads round the arm; the palm side is thinner
      B.pad([c*.255,.2,s*.255],[[-s,0,c],[-c*.1,1,-s*.1],[c,.1,s]],[t,.155,out?.06:.04],.5,K.main); B.pad([c*.29,.37,s*.29],[[-s,0,c],[0,1,0],[c,0,s]],[t*1.14,.036,out?.05:.036],.6,out?K.trim:K.main); }
    return B.geo(T); });
  const mat=T=>once('m',()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.62}));
  const mesh=(T,geo,name)=>{ const m=new T.Mesh(geo,mat(T)); m.castShadow=true; m.name=name; return m; };
  // o: {main, trim: colors, q: 'low' for fewer triangles}
  return {hold,DOWN,fist:(T,side,o)=>{ const m=mesh(T,fistGeo(T,side,o),'fist'); m.scale.setScalar(BIG); return m; },cuff:(T,side,o)=>mesh(T,cuffGeo(T,side,o),'cuff')}; })();
