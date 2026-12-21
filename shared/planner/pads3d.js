// 🦵 3D goalie leg pads for the Game look (game3d.js). Our own designs, drawn in code like gear3d.js
// and mitts3d.js: no model file, no brand's product copied.
// A pad is a padded slab lofted along a spine that runs down the front of the leg: thigh rise, knee,
// shin, boot break, and a toe that curls out over the skate. Each design has its own width, relief
// (what really stands out from the face) and paint. The left pad is the right one mirrored.
// Frame: the knee bone, in feet: +X forward, +Y up. h is across the pad, + toward the outside of
// the leg; d is the distance down from the pad's top.
export const PADS3D=(()=>{
  const {abs,min,max,sin,cos,PI,pow,hypot,round}=Math;
  const cl=(v,a,b)=>max(a,min(b,v)), ss=(a,b,v)=>{ const t=cl((v-a)/(b-a),0,1); return t*t*(3-2*t); }, lp=(a,b,t)=>a+(b-a)*t;
  const curve=(k,x)=>{ if(x<=k[0][0]) return k[0][1]; for(let i=1;i<k.length;i++) if(x<=k[i][0]) return lp(k[i-1][1],k[i][1],ss(k[i-1][0],k[i][0],x)); return k[k.length-1][1]; };
  // The spine, top to toe, then resampled by length.
  const KEYS=[[.36,.62],[.36,.38],[.37,.1],[.33,-.25],[.33,-.6],[.42,-.88],[.6,-1.1],[.78,-1.3],[.9,-1.5]];
  const SP=(()=>{ const o=[]; for(let i=0;i<KEYS.length-1;i++) for(let j=0;j<12;j++){ const t=j/12, p=[-1,0,1,2].map(q=>KEYS[cl(i+q,0,KEYS.length-1)]); o.push([0,1].map(k=>.5*(2*p[1][k]+(p[2][k]-p[0][k])*t+(2*p[0][k]-5*p[1][k]+4*p[2][k]-p[3][k])*t*t+(3*p[1][k]-p[0][k]-3*p[2][k]+p[3][k])*t*t*t))); } o.push(KEYS[KEYS.length-1]); return o; })();
  const LEN=SP.map(()=>0); for(let i=1;i<SP.length;i++) LEN[i]=LEN[i-1]+hypot(SP[i][0]-SP[i-1][0],SP[i][1]-SP[i-1][1]); const L=LEN[LEN.length-1];
  const spine=d=>{ let i=1; while(i<SP.length-1&&LEN[i]<d) i++; const t=(d-LEN[i-1])/(LEN[i]-LEN[i-1]); return [lp(SP[i-1][0],SP[i][0],t),lp(SP[i-1][1],SP[i][1],t)]; };
  const KNEE=.62, BOOT=1.86; // distances down the pad: the knee's middle, and the break over the boot

  const seam=(v,w=.018)=>1-ss(0,w,abs(v));
  const wide=d=>curve([[0,.33],[.3,.385],[.75,.4],[1.5,.385],[1.9,.37],[L,.34]],d);
  const DESIGN={
    smooth:{name:'Smooth pro',th:.125,wide,
      puff:(h,d)=>.03*ss(.1,.3,h)*ss(.1,.4,d)*(1-ss(1.6,1.9,d))+.02*ss(.06,.0,abs(d-KNEE))-.02*seam(h-.27+.02*d)*ss(.15,.3,d)-.016*seam(d-BOOT-.16*h),
      paint(p){ p.base(p.W,.6); p.poly([[-.5,-.1],[.5,-.1],[.5,.98],[-.5,.42]],p.main,.6); p.line([[-.5,.47],[.5,1.03]],p.dark,.5,.03); p.line([[-.5,.53],[.5,1.09]],p.main,.6,.018);
        p.poly([[.5,1.2],[.5,1.78],[.02,1.5]],p.main,.6); p.line([[.5,1.15],[-.03,1.49],[.5,1.83]],p.dark,.5,.02);
        p.poly([[-.5,1.98],[.5,2.1],[.5,2.7],[-.5,2.7]],p.main,.6); p.line([[-.5,1.95],[.5,2.07]],p.dark,.5,.024);
        p.line([[.27,.1],[.24,1.9]],p.shade,.2,.012); p.line([[-.5,BOOT-.08],[.5,BOOT+.08]],p.shade,.25,.014); p.stitch([[.235,.12],[.205,1.88]]); p.edge(p.dark); }}};

  const cache=new Map(), once=(k,f)=>{ if(!cache.has(k)) cache.set(k,f()); return cache.get(k); };
  // The skin: g goes round the slab (0..1 across the front, 1..2 back across the leg side), d down it.
  function at(D,g,d){ const e=min(1,min(d,L-d)/.07), cap=pow(1-pow(1-e,2),.5), a=PI*g, n=5.5, c=cos(a), s=sin(a), r=pow(pow(abs(c),n)+pow(abs(s),2.6),-1/n), w=D.wide(d)-.05*(1-cap);
    const h=-c*r*w, front=s>=0, t=D.th*cap; let x=s*min(1.0,r)*t; const wing=.09*pow(abs(h)/w,3)*(front?0:1);                 // the edges wrap back round the leg a little
    if(front) x+=D.puff(h,d)*ss(0,.5,s)*cap; x-=wing; x-=.05*pow(h/w,2);
    const p=spine(d), q=spine(min(L,d+.02)), o=spine(max(0,d-.02)), tx=q[0]-o[0], ty=q[1]-o[1], l=hypot(tx,ty); return [p[0]-ty/l*x,p[1]+tx/l*x,h]; }
  const geometry=(T,id,side)=>once('g'+id+side,()=>{ const D=DESIGN[id], P=[],N=[],U=[],I=[], nd=110, ng=26;
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], sub=(a,b)=>a.map((v,i)=>v-b[i]);
    for(const half of [0,1]){ const base=P.length/3; for(let i=0;i<=nd;i++){ const d=lp(.0004,L-.0004,i/nd); for(let j=0;j<=ng;j++){ const g=half+j/ng, p=at(D,g,d), m=cl(d,.012,L-.012), n=cross(sub(at(D,g+.012,m),at(D,g-.012,m)),sub(at(D,g,m+.008),at(D,g,m-.008))), l=hypot(...n)||1;
          P.push(p[0],p[1],p[2]*side); N.push(n[0]/l,n[1]/l,n[2]/l*side); U.push((half+p[2]+.5)/2,d/2.4); } }
      for(let i=0;i<nd;i++) for(let j=0;j<ng;j++){ const a=base+i*(ng+1)+j, b=a+1, c=a+ng+1, e=c+1; for(let t of [[a,c,b],[b,c,e]]){ const q=k=>P.slice(k*3,k*3+3), f=cross(sub(q(t[1]),q(t[0])),sub(q(t[2]),q(t[0]))), nn=[0,1,2].map(k=>N[t[0]*3+k]+N[t[1]*3+k]+N[t[2]*3+k]); if(f[0]*nn[0]+f[1]*nn[1]+f[2]*nn[2]<0) t=[t[0],t[2],t[1]]; I.push(...t); } } }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3)); g.setAttribute('normal',new T.BufferAttribute(new Float32Array(N),3)); g.setAttribute('uv',new T.BufferAttribute(new Float32Array(U),2)); g.setIndex(I); g.computeBoundingSphere(); return g; });

  /* ---- paint: flat, once in colors and once in grays for the bump map ---- */
  const lum=c=>{ c=String(c).replace('#',''); if(c.length===3) c=[...c].map(q=>q+q).join(''); const n=parseInt(c,16)||0; return ((n>>16&255)*.299+(n>>8&255)*.587+(n&255)*.114)/255; };
  function draw(cv,D,C,bump){ const W=cv.width, x=cv.getContext('2d'), ink=(c,h)=>bump?`rgb(${round(h*255)},${round(h*255)},${round(h*255)})`:c, path=k=>{ x.beginPath(); k.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b)); };
    x.fillStyle=ink('#262c38',.5); x.fillRect(0,0,W,W); x.save(); x.beginPath(); x.rect(0,0,W/2,W); x.clip(); x.translate(W/4,0); x.scale(W/2,W/2.4); x.lineCap='butt'; x.lineJoin='round';
    const p={W:'#f3f5f8',main:C.main,dark:lum(C.third)<.3?C.third:'#1b2130',shade:'rgba(10,14,22,.5)',
      base:(c,h)=>{ x.fillStyle=ink(c,h); x.fillRect(-.5,-.1,1,2.7); }, poly:(k,c,h)=>{ path(k); x.closePath(); x.fillStyle=ink(c,h); x.fill(); },
      line:(k,c,h,w)=>{ path(k); x.strokeStyle=ink(c,h); x.lineWidth=w; x.stroke(); }, stitch:(k,c)=>{ path(k); x.setLineDash([.022,.02]); x.strokeStyle=ink(c||'rgba(20,26,38,.45)',.72); x.lineWidth=.008; x.stroke(); x.setLineDash([]); },
      edge:c=>{ for(const s of [-1,1]){ const k=[]; for(let d=0;d<=L;d+=.05) k.push([s*(D.wide(d)-.012),d]); path(k); x.strokeStyle=ink(c,.55); x.lineWidth=.05; x.stroke(); } } };
    D.paint(p); x.restore();
    // The leg side: dark lining with three straps.
    x.fillStyle=ink('#11151d',.75); for(const d of [.75,1.15,1.55]) x.fillRect(W/2,d/2.4*W,W/2,W*.028); }
  const material=(T,id,C,W,env)=>once(['m',id,C.main,C.third,W].join(),()=>{ const mk=b=>{ const c=document.createElement('canvas'); c.width=c.height=W; draw(c,DESIGN[id],C,b); const t=new T.CanvasTexture(c); t.flipY=false; t.anisotropy=8; if(!b) t.colorSpace=T.SRGBColorSpace; return t; };
    return new T.MeshStandardMaterial({map:mk(false),bumpMap:mk(true),bumpScale:2,roughness:.42,envMap:env||null,envMapIntensity:.35}); });
  // side: 1 the goalie's right leg, -1 the left. o: {id, W: texture width, env, colors:{main,third}}
  function make(T,side,o){ const id=DESIGN[o.id]?o.id:'smooth', m=new T.Mesh(geometry(T,id,side),material(T,id,o.colors,o.W||1024,o.env)); m.castShadow=true; m.name='pad'; return m; }
  return {PADS:Object.keys(DESIGN),NAMES:Object.fromEntries(Object.entries(DESIGN).map(([k,v])=>[k,v.name])),make}; })();
