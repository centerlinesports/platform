// 🪖 3D headgear for the Game look (game3d.js): the player helmet and four goalie masks.
//
// Our own designs, drawn here in code: no model file to download and no brand's product copied.
// Every piece is one mesh on the head bone plus, for a visor, one see-through mesh:
//   Shape   - a shell is a radial surface around the head (a superellipsoid plus soft bulges), cut
//             off at an edge that rises over the brow and drops behind the ears.
//   Holes   - vents, ear openings and a mask's face opening are signed distances measured on the 3D
//             surface and stored as an alpha map, so they are real holes with foam behind them.
//   Relief  - panel steps, vent lips and seams are a height function turned into a normal map.
//   Paint   - colors and numbers are projected onto the shell from the side, back or front, so a
//             number is not stretched by the texture's shape.
//   Wires   - cages, straps, rims and screws are tubes and domes that follow the same surface.
// The geometry and the relief maps are made once per design and shared; only the paint is per player.
// This file needs only three.js (passed in as T), so hockey/3d-gear-mockups/ can use it by itself.
export const GEAR3D=(()=>{
  const {abs,min,max,sin,cos,PI,sqrt,pow,hypot,round,floor}=Math;
  const cl=(v,a,b)=>max(a,min(b,v)), ss=(a,b,v)=>{ const t=cl((v-a)/(b-a),0,1); return t*t*(3-2*t); }, lp=(a,b,t)=>a+(b-a)*t;
  // Piecewise-smooth curve through [[x,y],...].
  const curve=(k,x)=>{ if(x<=k[0][0]) return k[0][1]; for(let i=1;i<k.length;i++) if(x<=k[i][0]) return lp(k[i-1][1],k[i][1],ss(k[i-1][0],k[i][0],x)); return k[k.length-1][1]; };
  // Distance to a slot (a capsule) and to a rounded opening, in a flat projection. Negative is inside.
  const slot=(x,y,ax,ay,bx,by,r)=>{ const dx=bx-ax, dy=by-ay, t=cl(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1); return hypot(x-ax-dx*t,y-ay-dy*t)-r; };
  const oval=(x,y,rx,ry,n)=>{ const f=pow(pow(abs(x)/rx,n)+pow(abs(y)/ry,n),1/n); return f<1e-6?-min(rx,ry):(f-1)*hypot(x,y)/f; };
  // Signed distance to a closed outline [[x,y],...], its corners rounded by r.
  const outline=(k,x,y,r)=>{ let d=9, c=false; for(let i=0,j=k.length-1;i<k.length;j=i++){ const [ax,ay]=k[i],[bx,by]=k[j], ex=bx-ax, ey=by-ay, wx=x-ax, wy=y-ay, t=cl((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1); d=min(d,hypot(wx-ex*t,wy-ey*t)); if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax) c=!c; } return (c?-d:d)-r; };
  const smin=(a,b,k)=>{ const h=max(k-abs(a-b),0)/k; return min(a,b)-h*h*k*.25; };

  /* ---- the surface: head space in feet, +X the face, +Y up, +Z the player's right ---- */
  function surf(S,th,ph,off=0){ const dx=sin(ph)*cos(th), dy=cos(ph), dz=sin(ph)*sin(th);
    let r=pow(pow(abs(dx)/(dx>0?S.af:S.ab),S.n)+pow(abs(dy)/(dy>0?S.b:S.bl),S.n)+pow(abs(dz)/S.c,S.n),-1/S.n);
    if(S.bulge) r+=S.bulge(S.cx+dx*r,S.cy+dy*r,abs(dz*r)); r+=off;
    const p=[S.cx+dx*r,S.cy+dy*r,dz*r]; return S.wx?warp(S,p):p; }
  // An optional second step reshapes the shell by height: wx scales it front to back, wz narrows its front (a long, slim chin).
  const wide=(S,x,y)=>lp(1,curve(S.wz,y),ss(-.15,.2,x)), warp=(S,[x,y,z])=>{ if(x>0) x*=curve(S.wx,y); return [x,y,z*wide(S,x,y)]; };
  const unwarp=(S,p)=>{ if(!S.wx) return p; const [x,y,z]=p; return [x>0?x/curve(S.wx,y):x,y,z/wide(S,x,y)]; };
  const phiAt=(S,th,y)=>{ let a=.05,b=2.75; for(let i=0;i<22;i++){ const m=(a+b)/2; if(surf(S,th,m)[1]>y) a=m; else b=m; } return (a+b)/2; };
  const byAngle=(S,th,y,off=0)=>surf(S,th,phiAt(S,th,y),off);
  function byDir(S,P,off=0){ const p=unwarp(S,P), x=p[0]-S.cx,y=p[1]-S.cy,z=p[2]; return surf(S,Math.atan2(z,x),Math.acos(cl(y/(hypot(x,y,z)||1),-1,1)),off); }
  // The surface point seen at (z,y) from the front, or (x,y) from a side (s = 1 right, -1 left).
  const solve=f=>{ let a=0,b=1; for(let i=0;i<20;i++){ const m=(a+b)/2; if(f(m)) a=m; else b=m; } return (a+b)/2; };
  const inside=(S,P)=>{ const p=unwarp(S,P), q=unwarp(S,byDir(S,P)); return hypot(p[0]-S.cx,p[1]-S.cy,p[2])<hypot(q[0]-S.cx,q[1]-S.cy,q[2]); };
  const front=(S,z,y,off=0)=>byDir(S,[solve(x=>inside(S,[x,y,z])),y,z],off);
  const sideP=(S,x,y,s,off=0)=>byDir(S,[x,y,s*solve(z=>inside(S,[x,y,z]))],off);

  /* ---- building one mesh ---- */
  const SW={foam:0,wire:1,strap:2,skin:3,shell:4,second:5,white:6,steel:7,rubber:8,main:9,elastic:10}, SHV=.875; // swatches sit under the shell on the texture
  const swUV=s=>[(SW[s]+.5)/16,.94];
  function builder(){ const P=[],N=[],U=[],I=[];
    const vert=(p,n,uv)=>{ const l=hypot(...n)||1; P.push(...p); N.push(n[0]/l,n[1]/l,n[2]/l); U.push(...uv); return P.length/3-1; };
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], unit=v=>{ const l=hypot(...v)||1; return v.map(x=>x/l); };
    const M={P,N,U,I,vert,
      tri(a,b,c){ // wind to match the normals
        const g=i=>P.slice(i*3,i*3+3), n=i=>N.slice(i*3,i*3+3), f=cross(sub(g(b),g(a)),sub(g(c),g(a))), m=n(a).map((v,i)=>v+n(b)[i]+n(c)[i]); if(f[0]*m[0]+f[1]*m[1]+f[2]*m[2]<0) I.push(a,c,b); else I.push(a,b,c); },
      grid(rows){ for(let r=0;r<rows.length-1;r++) for(let c=0;c<rows[r].length-1;c++){ const a=rows[r][c],b=rows[r][c+1],d=rows[r+1][c],e=rows[r+1][c+1]; M.tri(a,d,b); M.tri(b,d,e); } },
      // The painted shell, then its rolled lip.
      shell(S,edge,nu=72,nv=30,lip='shell'){ const rows=[], E=[]; for(let v=0;v<=nv;v++) rows.push([]);
        for(let u=0;u<=nu;u++){ const th=-PI+2*PI*u/nu, pe=phiAt(S,th,edge(th)); E.push([th,pe]);
          for(let v=0;v<=nv;v++) rows[v].push(vert(surf(S,th,max(.004,pe*v/nv)),M.nrm(S,th,max(.02,pe*v/nv)),[u/nu,SHV*v/nv])); }
        M.grid(rows);
        const R=[[],[],[],[]]; for(const [th,pe] of E){ const o=surf(S,th,pe), n=unit(M.nrm(S,th,pe)), dn=[0,-1,0];
          const at=(i,d)=>o.map((v,k)=>v-n[k]*i+dn[k]*d); R[0].push(vert(o,n,swUV(lip))); R[1].push(vert(at(.012,.011),[n[0]*.2,-1,n[2]*.2],swUV(lip))); R[2].push(vert(at(.03,.008),[-n[0]*.3,-1,-n[2]*.3],swUV('foam'))); R[3].push(vert(at(.04,-.05),n.map(v=>-v),swUV('foam'))); }
        M.grid(R); },
      nrm(S,th,ph){ const h=.02, a=surf(S,th+h,ph), b=surf(S,th-h,ph), c=surf(S,th,ph+h), d=surf(S,th,ph-h); let n=cross(sub(a,b),sub(c,d)); const p=surf(S,th,ph); if(n[0]*(p[0]-S.cx)+n[1]*(p[1]-S.cy)+n[2]*p[2]<0) n=n.map(v=>-v); return ph<.03?[0,1,0]:n; },
      // Foam just inside the shell: what you see through the vents.
      liner(S,edge,gap=.035,sw='foam'){ const nu=36,nv=12,rows=[]; for(let v=0;v<=nv;v++){ const r=[]; for(let u=0;u<=nu;u++){ const th=-PI+2*PI*u/nu, ph=max(.004,phiAt(S,th,edge(th))*v/nv); r.push(vert(surf(S,th,ph,-gap),M.nrm(S,th,max(.03,ph)),swUV(sw))); } rows.push(r); } M.grid(rows); },
      // A tube through points; r2 makes it a flat ribbon lying on the surface around (cx,cy).
      tube(pts,r,sw,{r2,seg=6,closed=false,ctr=[0,.3,0]}={}){ const n=pts.length, rows=[]; for(let i=0;i<(closed?n+1:n);i++){ const p=pts[i%n], a=pts[closed?(i-1+n)%n:max(0,i-1)], b=pts[closed?(i+1)%n:min(n-1,i+1)], t=unit(sub(b,a)); let o=sub(p,ctr); const d=o[0]*t[0]+o[1]*t[1]+o[2]*t[2]; o=unit(o.map((v,k)=>v-t[k]*d)); const w=cross(t,o), row=[];
          for(let k=0;k<=seg;k++){ const g=2*PI*k/seg, A=cos(g), B=sin(g), q=r2||r; row.push(vert(p.map((v,j)=>v+o[j]*r*A+w[j]*q*B),o.map((v,j)=>v*A/r+w[j]*B/q),swUV(sw))); } rows.push(row); } M.grid(rows); },
      dome(p,n,r,sw,flat=.5){ n=unit(n); const t=unit(cross(n,abs(n[1])>.9?[1,0,0]:[0,1,0])), w=cross(n,t), rows=[]; for(let v=0;v<=3;v++){ const a=PI/2*v/3, row=[]; for(let k=0;k<=10;k++){ const g=2*PI*k/10, d=t.map((x,j)=>x*cos(g)+w[j]*sin(g)); row.push(vert(p.map((x,j)=>x+n[j]*cos(a)*r*flat+d[j]*sin(a)*r),n.map((x,j)=>x*cos(a)+d[j]*sin(a)*flat+n[j]*.01),swUV(sw))); } rows.push(row); } M.grid(rows); },
      ball(c,rx,ry,rz,sw,nu=12,nv=8){ const rows=[]; for(let v=0;v<=nv;v++){ const a=PI*v/nv,row=[]; for(let u=0;u<=nu;u++){ const g=2*PI*u/nu, d=[sin(a)*cos(g),cos(a),sin(a)*sin(g)]; row.push(vert([c[0]+d[0]*rx,c[1]+d[1]*ry,c[2]+d[2]*rz],[d[0]/rx,d[1]/ry,d[2]/rz],swUV(sw))); } rows.push(row); } M.grid(rows); },
      geo(T){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3)); g.setAttribute('normal',new T.BufferAttribute(new Float32Array(N),3)); g.setAttribute('uv',new T.BufferAttribute(new Float32Array(U),2)); g.setIndex(I); g.computeBoundingSphere(); return g; } };
    return M; }
  // A smooth path through a few points.
  function path(k,n=14){ const o=[]; for(let i=0;i<=n;i++){ const f=i/n*(k.length-1), a=min(k.length-2,floor(f)), t=f-a, p=[k[max(0,a-1)],k[a],k[a+1],k[min(k.length-1,a+2)]];
      o.push(p[1].map((_,j)=>.5*(2*p[1][j]+(p[2][j]-p[0][j])*t+(2*p[0][j]-5*p[1][j]+4*p[2][j]-p[3][j])*t*t+(3*p[1][j]-p[0][j]-3*p[2][j]+p[3][j])*t*t*t))); } return o; }
  const both=f=>{ f(1); f(-1); };

  /* ---- shared pieces ---- */
  const EAR=[-.045,.235];
  // Eyes that read as eyes close up (the body's own are plain blocks, folded away by game3d.js).
  const eyes=M=>both(s=>{ M.ball([.322,.435,s*.11],.032,.026,.044,'white',12,8); M.ball([.341,.434,s*.108],.018,.02,.02,'foam',10,6); });
  function earAndStraps(M,S,cup){ both(s=>{
      M.ball([EAR[0],EAR[1],s*.3],.055,.085,.035,'skin'); M.ball([EAR[0]-.005,EAR[1]-.005,s*.325],.026,.05,.018,'skin',8,6);
      const a=sideP(S,.075,.19,s,-.012), b=sideP(S,-.17,.15,s,-.012); // the strap: a Y from in front of and behind the ear to under the chin
      const j=[.1,.03,s*.265], chin=[.235,-.075,s*.1];
      M.tube(path([a,[.09,.1,s*.315],j],8),.006,'strap',{r2:.02}); M.tube(path([b,[-.05,.07,s*.32],j],8),.006,'strap',{r2:.018});
      M.tube(path([j,[.17,-.04,s*.2],chin,[.25,-.085,0]],10),.007,'strap',{r2:.022});
      M.dome(sideP(S,.075,.2,s,0),[0,0,s],.022,'steel'); M.dome(sideP(S,-.17,.165,s,0),[-.3,0,s],.02,'steel'); });
    if(cup) M.ball([.325,.015,0],.055,.07,.13,'white',14,8); }
  const earRing=(M,S,rx,ry,r=.011)=>both(s=>{ const p=[]; for(let i=0;i<22;i++){ const g=2*PI*i/22; p.push(sideP(S,EAR[0]+rx*cos(g),EAR[1]+ry*sin(g),s,-.002)); } M.tube(p,r,'rubber',{closed:true,ctr:[EAR[0],EAR[1],s*.1]}); });
  const player=(front,temple,ear,back)=>th=>curve([[0,front],[.62,front-.015],[1.05,temple],[1.35,ear],[1.9,ear-.005],[2.4,back],[PI,back]],abs(th));
  const linerEdge=e=>th=>{ const a=abs(th); return max(e(th)+.02,.4*ss(.7,1.1,a)*(1-ss(2.0,2.4,a))+(1-ss(.7,1.1,a)+ss(2.0,2.4,a))*-9); };

  // Voronoi cells for the cracked-ice paint: [cell shade 0..1, distance to the nearest crack].
  const PTS=(()=>{ let s=11; const r=()=>(s=(s*16807)%2147483647)/2147483647, o=[]; for(let i=0;i<90;i++) o.push([lp(-.6,.62,r()),lp(-.2,.9,r()),lp(0,.5,r()),r()]); return o; })();
  const ice=(x,y,az)=>{ let a=9,b=9,c=null; for(const p of PTS){ const X=x-p[0],Y=y-p[1],Z=az-p[2],d=X*X+Y*Y+Z*Z; if(d<a){ a=d; c=p; } }
    for(const p of PTS) if(p!==c){ const X=x-p[0],Y=y-p[1],Z=az-p[2],q=X*X+Y*Y+Z*Z-a; if(q<.03){ const A=p[0]-c[0],B=p[1]-c[1],C=p[2]-c[2], e=q/(2*sqrt(A*A+B*B+C*C)); if(e<b) b=e; } } return [c[3],b]; };

  /* ---- 🪖 the designs ---- */
  // cut: distance to the nearest hole (positive = solid). h: fine relief in feet. paint: [color, color2, mix].
  // num: where the number goes, {v:'side'|'back'|'front', x, y, h (feet tall), tilt}.
  const HELM={
    vented:{name:'Vented pro',face:'visor',
      S:{cx:-.03,cy:.37,af:.45,ab:.47,b:.45,bl:.62,c:.39,n:2.35,
        bulge:(x,y,z)=>.022*(1-ss(.1,.17,z))*ss(.5,.66,y)+.02*ss(.0,.09,.09-abs(y-(.47-.16*x)))*ss(.15,.25,z)*(1-ss(.2,.34,x))+.016*ss(-.28,-.42,x)*(1-ss(.1,.2,z))*ss(.1,.2,y)},
      edge:player(.535,.4,.095,.13), ring:[.082,.1],
      vents(x,y,z){ let d=9; if(y>.58){ for(const [a,b] of [[.14,.27],[-.04,.08],[-.22,-.1]]) d=min(d,slot(x,z,a,.062,b,.05,.019)); for(const [a,b] of [[.05,.2],[-.16,-.01]]) d=min(d,slot(x,z,a,.2,b,.185,.017)); }
        if(z>.18&&y>.38){ d=min(d,slot(x,y,.035,.588,-.065,.604,.016),slot(x,y,-.125,.614,-.225,.63,.016)); }
        if(x<-.25&&y<.62) d=min(d,slot(z,y,.05,.52,.13,.5,.016),slot(z,y,.05,.45,.11,.435,.014)); return d; },
      cut(x,y,z){ return min(this.vents(x,y,z),z>.15?oval(x-EAR[0],y-EAR[1],.082,.1,2.3):9); },
      h(x,y,z){ const v=this.vents(x,y,z), ridge=ss(.128,.142,z), wing=y-(.555-.16*x); // crown panel, side wing, a lip round each vent
        return -.016*ridge*ss(.52,.6,y)+.012*ss(.0,.014,wing)*ss(.17,.2,z)*(1-ss(.62,.68,y))-.014*ss(.024,.004,v)-.01*ss(.007,.002,abs(x+.075-.12*(y-.4)))*ss(.18,.2,z)*(y<.5?1:0); },
      paint(x,y,z){ return ['shell','shellDk',z<.128&&y>.56?1:0]; },
      num:[{v:'side',x:-.235,y:.4,h:.135,tilt:.1},{v:'back',x:0,y:.31,h:.15}],
      extra(M,S){ M.tube(path([-.12,-.06,0,.06,.12].map(z=>byAngle(S,PI-z*2.6,.168,.006)),10),.012,'rubber',{r2:.028}); M.dome(byAngle(S,PI,.168,.012),[-1,0,0],.034,'rubber',.6); }} };
  // The face opening of a mask, seen from the front.
  const gap=(x,y,z)=>abs(x+.13+.3*(y-.3))-.02;
  const maskEdge=th=>curve([[0,-.135],[.6,-.11],[1.2,-.02],[1.75,.04],[2.4,.06],[PI,.05]],abs(th));
  const CHEEK=(x,y,z)=>.05*ss(.34,-.02,y)*ss(.2,.36,z)+.022*ss(.16,.03,hypot(x-.16,(y-.33)*.8))*ss(.24,.34,z); // drawn in at the jaw and behind the cage
  const maskS=o=>Object.assign({cx:0,cy:.31,af:.5,ab:.485,b:.5,bl:.62,c:.42,n:2.25},o);
  const straps=(M,S)=>{ M.tube(path([-.02,-.13,-.24].map(x=>byDir(S,[x,.9,0],.006)),6),.006,'strap',{r2:.026}); both(s=>{ for(const y of [.52,.2]) { const c=-.13-.3*(y-.3); M.tube(path([.09,0,-.09].map(d=>sideP(S,c+d,y,s,.006)),6),.006,'strap',{r2:.022}); M.dome(sideP(S,c+.09,y,s,.004),[0,0,s],.02,'steel'); } }); };
  // Bars end on the cage's own outer frame, which sits just outside the opening.
  const FR=1.1, frame=(M,S,o,r)=>{ const p=[]; for(let i=0;i<48;i++){ const g=2*PI*i/48, c=cos(g), s=sin(g), k=FR*pow(pow(abs(c)/o.rz,o.n)+pow(abs(s)/o.ry,o.n),-1/o.n); p.push(front(S,k*c,o.y+k*s,.014)); } M.o=o; M.tube(p,r,'wire',{closed:true,ctr:[.1,o.y,0]}); };
  const wire=(M,S,k,off,r=.011,n=16)=>{ const o=M.o, f=([z,y])=>oval(z,y-o.y,o.rz*FR,o.ry*FR,o.n), q=path(k,n), out=[]; for(let i=0;i<q.length;i++){ const a=f(q[i]); if(i){ const b=f(q[i-1]); if((a>0)!==(b>0)){ const t=b/(b-a); out.push(q[i-1].map((v,j)=>lp(v,q[i][j],t))); } } if(a<=0) out.push(q[i]); }
    if(out.length>1) M.tube(out.map(([z,y])=>front(S,z,y,lp(.014,off,ss(0,.05,-f([z,y]))))),r,'wire'); };
  const mirror=(M,S,k,off,r,n)=>{ wire(M,S,k,off,r,n); wire(M,S,k.map(([z,y])=>[-z,y]),off,r,n); };
  const openRim=(M,S,o,sw,r)=>{ const p=[]; for(let i=0;i<44;i++){ const g=2*PI*i/44, c=cos(g), s=sin(g), k=pow(pow(abs(c)/o.rz,o.n)+pow(abs(s)/o.ry,o.n),-1/o.n); p.push(front(S,k*c,o.y+k*s,0)); } M.tube(p,r,sw,{closed:true,ctr:[.1,o.y,0]}); };
  const BACK=y=>-.135-.16*(y-.3), DGX=.5; // the pro mask's shell ends here at the back; how far forward its throat guard hangs
  const MASK={
    pro:{name:'Pro',
      // The face opening: widest at the eyes, tapering to the chin.
      open:[[0,.503],[.15,.5],[.232,.455],[.238,.39],[.083,.062],[0,.058]].flatMap(([z,y])=>z?[[z,y]]:[]),
      mouth(z,y){ this.ring=this.ring||[...this.open,...this.open.map(([a,b])=>[-a,b]).reverse()]; return outline(this.ring,z,y,.062); },
      S:{cx:0,cy:.31,af:.475,ab:.47,b:.52,bl:.98,c:.415,n:2.3,
        wx:[[-.34,1.2],[-.16,1.1],[.02,1.03],[.3,1],[.9,1]], wz:[[-.34,.44],[-.16,.47],[.0,.66],[.2,.9],[.36,1],[.9,1]],
        bulge(x,y,z){ const back=ss(BACK(y)+.02,BACK(y)-.03,x); // the backplate tucks inside the shell
          return -.028*back+(1-back)*(.034*(1-ss(.035,.115,z))*ss(.56,.7,y)*ss(-.2,.05,x)                      // center ridge
            +.03*ss(.085,.0,abs(y-(.585+.05*ss(.05,.25,z))))*ss(.16,.34,x)                // brow, swept up at the temples
            -.02*ss(.07,.0,abs(z-.17))*ss(.62,.72,y)*ss(0,.15,x)                          // scoops beside the ridge
            +.024*ss(.055,.0,abs(y-(.2+.5*(.2-x))))*ss(.26,.36,z)*ss(-.12,.0,x)); } },    // cheek line
      edge:th=>curve([[0,-.325],[.45,-.315],[.8,-.2],[1.1,-.06],[1.45,.02],[1.8,.05],[2.4,.09],[PI,.09]],abs(th)),
      vents(x,y,z){ let d=9; if(y>.6&&x>-.1) d=min(d,hypot(x-.2,z-.17)-.022,hypot(x-.0,z-.22)-.021);
        if(z>.2&&x>-.12) d=min(d,hypot(x-.07,y-.43)-.024,hypot(x-.045,y-.18)-.022,hypot(x+.03,y-.285)-.022); if(x>.2&&y<-.08) d=min(d,hypot(z-.055,y+.125)-.016); return d; },
      cut(x,y,z){ return min(this.vents(x,y,z),x>.1?this.mouth(z,y):9,abs(x-BACK(y)+.006)-.016); },
      h(x,y,z){ return -.008*ss(.014,.002,this.vents(x,y,z))+(x>BACK(y)?.012*ss(.05,.02,x-BACK(y)):0)-.008*ss(.012,.0,abs(y-(.215+.5*(.2-x))))*ss(.27,.33,z)*(x>-.1?1:0); },
      // Our own paint: ice shards over the crown, a bright blade sweeping back from the jaw, a dark chin, pinstripes.
      paint(x,y,z){ if(x<BACK(y)){ const q=abs(y-.33); return q>.165&&q<.195?['second','main',0]:q>.206&&q<.214?['second','main',.3]:['third','main',.1+.4*ss(.1,.6,y)]; }
        const [c,e]=ice(x,y,z), up=ss(.3,.6,y), t=.36-x, a=y-(-.13+.62*t-.3*t*t), b=y-(-.06+1.18*t-.42*t*t); // a, b: the blade's lower and upper edges
        if(a<0) return a>-.03&&a<-.018?['second','third',0]:['third','main',.15*ss(-.3,.1,y)];
        if(b<0) return a<.012?['main','second',0]:b>-.03&&b<-.016?['main','third',0]:e<.004?['second','main',.45]:['second','main',.05+c*.1+.35*ss(.35,.62,t)];
        if(b<.016) return ['third','main',0]; if(e<.0045) return ['main','white',.75*up]; return ['third','main',.35+.55*up+(c-.5)*.7*up]; },
      num:[{v:'back',x:0,y:.33,h:.21,on:'third'},{v:'side',x:.045,y:.585,h:.135,on:'main',tilt:.1},{v:'front',x:0,y:-.225,h:.1,on:'third'}],
      build(M,S){ const D=this, ray=(g,lift)=>{ const c=cos(g), s=sin(g); let a=.02,b=.5; for(let i=0;i<18;i++){ const m=(a+b)/2; if(D.mouth(m*c,.3+m*s)<lift) a=m; else b=m; } return [a*c,.3+a*s]; };
        const loop=(lift,off,r,sw)=>{ const p=[]; for(let i=0;i<56;i++) p.push(front(S,...ray(2*PI*i/56,lift),off)); M.tube(p,r,sw,{closed:true,ctr:[.05,.3,0]}); };
        loop(0,-.004,.013,'rubber'); loop(.03,.03,.0125,'wire');
        // The cage stands off the shell: the bars run from the frame out to nearly an inch in front of it.
        const out=(z,y)=>lp(.03,.085,ss(.03,-.09,D.mouth(z,y)));
        const bar=(k,r=.0105,n=16)=>{ const q=path(k,n), p=[]; for(let i=0;i<q.length;i++){ const f=D.mouth(...q[i])-.03; if(i){ const g=D.mouth(...q[i-1])-.03; if((f>0)!==(g>0)){ const t=g/(g-f); p.push(q[i-1].map((v,j)=>lp(v,q[i][j],t))); } } if(f<=0) p.push(q[i]); } if(p.length>1) M.tube(p.map(([z,y])=>front(S,z,y,out(z,y))),r,'wire'); };
        const two=(k,r,n)=>{ const m=k.map(([z,y])=>[-z,y]); if(k[0][0]===0) bar([...m.slice(1).reverse(),...k],r,(n||16)*2); else { bar(k,r,n); bar(m,r,n); } };
        two([[0,.485],[.09,.51],[.19,.505],[.34,.43]]); two([[0,.36],[.08,.345],[.18,.375],[.36,.5]]);          // the cat's eyes
        two([[0,.262],[.1,.262],[.2,.3],[.34,.42]]); two([[0,.17],[.09,.172],[.17,.205],[.3,.31]]); two([[0,.085],[.08,.09],[.2,.16]]); // sweeping cross bars
        two([[.058,.35],[.056,.17],[.045,-.06]]); two([[.128,.355],[.115,.17],[.085,-.06]]); two([[.2,.385],[.18,.24],[.13,.05]],.0105,12);
        M.tube([[0,.6],[0,.55],[0,.5],[0,.43],[0,.355]].map(([z,y])=>front(S,z,y,out(z,y)+.004)),.009,'wire',{r2:.017});                  // the center post
        both(s=>{ for(const [z,y] of [[.075,.27],[.3,.13],[.12,-.2]]){ const g=Math.atan2(y,s*z), A=front(S,...ray(g,abs(y)>.2?.075:.058),.004), B=front(S,...ray(g,.03),.036); M.tube(path([A,B],3),.008,'steel',{r2:.019}); M.dome(A,[1,.2,s*z*3],.021,'steel',.7); } // cage clips
          // Elastic straps from slots in the shell to the backplate.
          for(const y of [.6,.4,.17]){ const c=BACK(y); M.tube(path([sideP(S,c+.1,y,s,-.004),sideP(S,c+.06,y,s,.01),sideP(S,c+.012,y+.004,s,.008),sideP(S,c-.06,y+.012,s,.012),sideP(S,c-.12,y+.016,s,.004)],10),.006,'elastic',{r2:.03}); M.tube([-.036,.036].map(d=>sideP(S,c+.098,y+d,s,.004)),.007,'rubber'); } });
        M.tube(path([.03,-.03,-.09,-.17,-.25].map(x=>byDir(S,[x,.93,0],x<-.04?.02:.008)),10),.006,'elastic',{r2:.03});
        // Cords to the throat guard (the clear plate is its own see-through mesh).
        both(s=>{ const e=TP(.17,s*.09); M.tube(path([front(S,s*.075,-.27,.004),e],4),.0055,'white'); M.dome(e,[1,.2,0],.013,'white'); });
        const rim=[]; for(let i=0;i<=10;i++) rim.push(TP(i/10,TW(i/10))); for(let i=1;i<8;i++) rim.push(TP(1,TW(1)*(1-i/4))); for(let i=10;i>=0;i--) rim.push(TP(i/10,-TW(i/10))); M.tube(rim,.0055,'white',{closed:true,ctr:[.2,-.4,0]}); }},
    cateye:{name:'Classic cat-eye',open:{y:.3,rz:.245,ry:.255,n:2.25},
      S:maskS({ab:.475,bulge:(x,y,z)=>.05*ss(.12,-.06,y)*ss(.1,.35,x)*(1-ss(.08,.26,z))+.016*ss(.075,.0,abs(y-.6))*ss(.2,.36,x)-CHEEK(x,y,z)}), edge:maskEdge,
      vents(x,y,z){ let d=9; if(z>.2) for(let i=0;i<3;i++) d=min(d,hypot(x-.03,y-.1-.075*i)-.017,hypot(x+.045,y-.14-.075*i)-.017); if(x>.2&&y<.0) d=min(d,hypot(z-.07,y+.045)-.014,hypot(z,y+.05)-.014); return d; },
      cut(x,y,z){ return min(this.vents(x,y,z),x>.1?oval(z,y-this.open.y,this.open.rz,this.open.ry,this.open.n):9,gap(x,y,z)); },
      h(x,y,z){ return -.006*ss(.012,.002,this.vents(x,y,z))-.008*ss(.03,.005,gap(x,y,z)); },
      paint(x,y,z){ const f=y-(.655+.12*x)+z*.16, j=.045-y+.32*(.3-x)*.4; // a band over the brow and a jaw line, like a hand-painted mask
        if(x<-.13-.3*(y-.3)) return ['white','main',ss(.16,.166,y)*(1-ss(.424,.43,y))]; if(abs(f)<.05) return ['main','second',0]; if(abs(f)<.068) return ['second','main',0]; if(j>0) return ['main','second',j<.014?1:0]; return ['white','white',0]; },
      num:[{v:'back',x:0,y:.295,h:.2,on:'main'},{v:'side',x:.0,y:.44,h:.12,on:'white',tilt:.05}],
      build(M,S,o){ openRim(M,S,o,'rubber',.013); frame(M,S,o,.012); const w=.034;
        mirror(M,S,[[0,.455],[.09,.515],[.18,.53],[.29,.475]],w); mirror(M,S,[[0,.37],[.09,.345],[.18,.365],[.29,.445]],w); // the two cat's eyes
        for(const [y,d,z] of [[.27,.012,.3],[.185,.015,.3],[.1,.016,.28]]) wire(M,S,[[-z,y+d],[-z*.5,y],[0,y-d*.4],[z*.5,y],[z,y+d]],w,.011,18);
        wire(M,S,[[0,.6],[0,.455]],w,.011,4); wire(M,S,[[0,.455],[0,.37]],w,.011,3); mirror(M,S,[[.1,.6],[.1,.517]],w,.011,3);
        for(const [z,a,b] of [[.075,.35,-.01],[.155,.357,.0]]) mirror(M,S,[[z,a],[z*1.03,(a+b)/2],[z*.92,b]],w,.011,10); wire(M,S,[[0,.37],[0,.2],[0,-.01]],w,.011,10);
        both(s=>{ for(const y of [.13,.47]) M.dome(front(S,s*.315,y,.004),[.6,0,s*.8],.022,'steel'); }); straps(M,S); }},
    modern:{name:'Modern painted',open:{y:.3,rz:.262,ry:.25,n:3.4},
      S:maskS({af:.515,b:.515,n:2.4,bulge:(x,y,z)=>.075*ss(.14,-.08,y)*ss(.1,.35,x)*(1-ss(.05,.22,z))+.022*(1-ss(.03,.1,z))*ss(.55,.7,y)+.02*ss(.075,.0,abs(y-.6))*ss(.2,.36,x)+.014*ss(.07,.0,abs(y-(.1+.35*(.3-x))))*ss(.24,.32,z)*ss(-.05,.05,x)-CHEEK(x,y,z)}), edge:th=>maskEdge(th)-.02*(1-ss(0,.5,abs(th))),
      vents(x,y,z){ let d=9; if(z>.2) for(let i=0;i<3;i++) d=min(d,slot(x,y,.07-.05*i,.1+.075*i,-.03-.05*i,.135+.075*i,.014)); if(x>.2&&y<.02) d=min(d,slot(z,y,.105,-.05,.155,-.03,.012)); if(y>.66&&x>-.06) d=min(d,slot(x,z,.2,.11,.07,.14,.014)); return d; },
      cut(x,y,z){ return min(this.vents(x,y,z),x>.1?oval(z,y-this.open.y,this.open.rz,this.open.ry,this.open.n):9,gap(x,y,z)); },
      h(x,y,z){ return -.01*ss(.018,.003,this.vents(x,y,z))-.008*ss(.03,.005,gap(x,y,z))-.012*ss(.1,.108,z)*ss(.62,.68,y)*(x>-.1?1:0)+.008*ss(.0,.012,.12+.35*(.3-x)-y)*ss(.18,.24,z); },
      // Cracked ice over the team color, with a jagged slash along the jaw.
      paint(x,y,z){ const [c,e]=ice(x,y,z), saw=abs(((x*5.2+9)%1)-.5)*.11, j=(.2+.42*(.28-x)*(x<.28?1:.3)+saw)-y;
        if(x<-.13-.3*(y-.3)) return e<.006?['second','main',.25]:['third','main',c*.55]; if(j>0) return j<.02?['main','third',.7]:['second','main',j>.05&&j<.066?1:c*.1];
        if(e<.0065) return ['white','main',.12]; return ['main',c>.55?'white':'third',c>.55?(c-.55)*.75:(.55-c)*.95]; },
      num:[{v:'back',x:0,y:.3,h:.21,on:'third'},{v:'side',x:.02,y:.505,h:.135,on:'main',tilt:.1},{v:'front',x:0,y:-.052,h:.095,on:'second',word:true}],
      build(M,S,o){ openRim(M,S,o,'second',.014); frame(M,S,o,.0125); const w=.036;
        for(const y of [.505,.355,.265,.175,.09]) wire(M,S,[[-.31,y+.012],[-.14,y],[0,y-.004],[.14,y],[.31,y+.012]],w,.0105,18);
        for(const z of [.0,.07]) (z?mirror:wire)(M,S,[[z,.36],[z,.2],[z*.95,-.01]],w,.0105,10); mirror(M,S,[[.145,.61],[.147,.3],[.14,-.01]],w,.0105,16); mirror(M,S,[[.212,.61],[.216,.3],[.2,-.01]],w,.0105,16); wire(M,S,[[0,.61],[0,.5]],w,.0105,3);
        both(s=>{ for(const y of [.1,.5]) M.dome(front(S,s*.325,y,.004),[.6,0,s*.8],.024,'steel'); }); straps(M,S); }},
    combo:{name:'Cage over helmet',
      S:{cx:-.03,cy:.37,af:.46,ab:.47,b:.455,bl:.68,c:.405,n:2.15},
      edge:player(.55,.43,.085,.11), ring:[.08,.1],
      vents(x,y,z){ let d=9; if(y>.6) for(const a of [.17,.03,-.11,-.25]) d=min(d,slot(x,z,a+.03,.1,a-.03,.1,.016)); if(x<-.2&&y<.6) d=min(d,hypot(z-.07,y-.5)-.016); return d; },
      cut(x,y,z){ return min(this.vents(x,y,z),z>.15?oval(x-EAR[0],y-EAR[1],.08,.1,2):9); },
      h(x,y,z){ return -.009*ss(.018,.004,this.vents(x,y,z))+.01*ss(-.004,.004,x+.05)*(y>.36?1:0)-.01*ss(.045,.055,z)*ss(.58,.64,y); },
      paint(x,y,z){ return [z<.05&&y>.5?'second':'main','second',y<.36&&y>.335?1:0]; },
      num:[{v:'side',x:-.225,y:.48,h:.15,on:'main',tilt:.06},{v:'back',x:0,y:.23,h:.15,on:'main'}],
      build(M,S){ earRing(M,S,.08,.1); earAndStraps(M,S,false); cage(M,CAGE_G,{r:.0115,ys:[.53,.375,.285,.195,.1,.005],vs:[0,.24,.5,.78],w:1.32,top:.6,bot:-.1,eye:[.375,.53]});
        both(s=>{ M.tube(path([byAngle(CAGE_G,s*1.32,.44),sideP(S,.0,.45,s,.014),sideP(S,-.13,.46,s,.01)],6),.007,'strap',{r2:.022}); M.dome(sideP(S,-.13,.46,s,.008),[0,0,s],.022,'steel'); M.dome(byAngle(S,s*.4,.62,.004),[1,.3,s*.3],.02,'steel'); });
        M.ball([.375,.01,0],.06,.055,.14,'white',14,8); }} };
  // A wire cage: a deeper surface in front of the face. ys: cross bars, vs: uprights (angles), eye: the gap left open for the eyes.
  const CAGE_Y={cx:0,cy:.33,af:.515,ab:.5,b:.62,bl:.6,c:.425,n:2.5}, CAGE_G={cx:0,cy:.32,af:.56,ab:.5,b:.66,bl:.62,c:.44,n:2.3};
  function cage(M,S,{r,ys,vs,w,top,bot,eye}){ const A=(t,y)=>byAngle(S,t,y), arc=(y,n,lift=0,W=w)=>{ const p=[]; for(let i=0;i<=n;i++){ const t=-W+2*W*i/n; p.push(A(t,y+lift*pow(t/W,2))); } return p; };
    const lowAt=t=>bot+.2*pow(abs(t)/w,2.4), topAt=t=>top-.05*pow(abs(t)/w,2);
    const loop=[]; for(let i=0;i<=20;i++){ const t=-w+2*w*i/20; loop.push(A(t,topAt(t))); } for(let i=1;i<=22;i++){ const t=w-2*w*i/22; loop.push(A(t,lowAt(t))); }
    M.tube(loop,r*1.35,'wire',{closed:true,ctr:[0,.28,0]});
    for(const y of ys){ let W=w; while(W>.3&&lowAt(W)>y) W-=.03; M.tube(arc(y,18,.0,W),r,'wire',{ctr:[0,.28,0]}); }
    for(const v of vs) for(const s of v?[1,-1]:[1]){ const t=v*s, seg=(a,b,n)=>{ const p=[]; for(let i=0;i<=n;i++) p.push(A(t,lp(a,b,i/n))); M.tube(p,r,'wire',{ctr:[0,.28,0]}); }; seg(lowAt(t),eye[0],8); seg(eye[1],topAt(t),3); if(v>.45) seg(eye[0],eye[1],3); } }
  const youthCage=(M,S)=>{ cage(M,CAGE_Y,{r:.0085,ys:[.52,.375,.3,.225,.15,.075,.0],vs:[0,.2,.4,.62,.85],w:1.18,top:.585,bot:-.075,eye:[.375,.52]}); M.ball([.365,.005,0],.05,.05,.12,'white',14,8);
    both(s=>{ M.dome(byAngle(S,s*.34,.62,.004),[1,.4,s*.3],.02,'steel'); M.tube(path([byAngle(CAGE_Y,s*1.18,.3),sideP(S,.1,.3,s,.006),sideP(S,.04,.34,s,.006)],5),.007,'rubber',{r2:.02}); M.dome(sideP(S,.04,.34,s,.006),[0,0,s],.02,'steel'); }); };
  // A clear visor: a curved sheet hung from the brow, with a lit lower edge.
  const VIS={cx:-.02,cy:.4,af:.487,ab:.5,b:.9,bl:.9,c:.43,n:2.3}, VW=1.27, vBot=t=>.215+.1*pow(abs(t)/VW,3), vTop=t=>.565-.02*pow(abs(t)/VW,2);
  function visorSheet(){ const M=builder(), rows=[]; for(let v=0;v<=8;v++){ const r=[]; for(let u=0;u<=32;u++){ const t=-VW+2*VW*u/32, y=lp(vTop(t),vBot(t),v/8), ph=phiAt(VIS,t,y); r.push(M.vert(surf(VIS,t,ph),M.nrm(VIS,t,ph),[u/32,v/8])); } rows.push(r); } M.grid(rows); return M; }
  function visorTrim(M,S){ const line=(f,n)=>{ const p=[]; for(let i=0;i<=n;i++){ const t=-VW+2*VW*i/n; p.push(byAngle(VIS,t,f(t))); } return p; }; M.tube(line(t=>vTop(t)-.008,24),.007,'rubber',{r2:.017}); M.tube(line(vBot,24),.0045,'white');
    both(s=>{ for(const t of [.5,1.14]) M.dome(byAngle(VIS,s*t,vTop(t)-.012,.006),[cos(t),0,s*sin(t)],.018,'steel'); }); }

  // The clear throat guard: a curved plate with rounded corners, tilted out from the chin.
  const TW=f=>.165*pow(1-pow(abs(f-.42)/.62,3.2),.5), TP=(f,z)=>[DGX+.05*f-1.3*z*z,lp(-.335,-.5,f),z];
  function throat(){ const M=builder(), rows=[]; for(let v=0;v<=8;v++){ const f=v/8, r=[]; for(let u=0;u<=20;u++){ const z=(u/10-1)*TW(f); r.push(M.vert(TP(f,z),[1,.3,2.6*z],[u/20,f])); } rows.push(r); } M.grid(rows); return M; }
  /* ---- geometry, once per design ---- */
  const cache=new Map(), once=(k,f)=>{ if(!cache.has(k)) cache.set(k,f()); return cache.get(k); };
  function geometry(T,kind,id,face){ return once('g'+kind+id+face,()=>{ const D=(kind==='mask'?MASK:HELM)[id], S=D.S, M=builder(); eyes(M); M.shell(S,D.edge);
      if(id==='pro'){ M.liner(S,th=>lp(.68,max(.12,D.edge(th)+.03),ss(.78,1.0,abs(th))),.034); D.build(M,S); }
      else if(kind==='mask'&&D.open){ M.liner(S,th=>lp(.64,max(.1,D.edge(th)+.03),ss(.78,.95,abs(th))),.03); D.build(M,S,D.open); }
      else { M.liner(S,linerEdge(D.edge)); if(kind==='mask') D.build(M,S); else { earRing(M,S,...D.ring); earAndStraps(M,S,false); D.extra(M,S); if(face==='cage') youthCage(M,S); else if(face==='visor') visorTrim(M,S); } }
      return M.geo(T); }); }

  /* ---- textures ---- */
  // Where each texel of the shell is on the head, and from that the holes and the relief.
  function fields(kind,id,W){ return once('f'+kind+id+W,()=>{ const D=(kind==='mask'?MASK:HELM)[id], S=D.S, H=W/2, n=round(H*SHV), pos=new Float32Array(W*n*3), cut=new Float32Array(W*n), h=new Float32Array(W*n);
      for(let u=0;u<W;u++){ const th=-PI+2*PI*(u+.5)/W, pe=phiAt(S,th,D.edge(th)); for(let v=0;v<n;v++){ const p=surf(S,th,pe*(v+.5)/n), i=v*W+u, z=abs(p[2]); pos[i*3]=p[0]; pos[i*3+1]=p[1]; pos[i*3+2]=p[2]; cut[i]=D.cut(p[0],p[1],z); h[i]=D.h(p[0],p[1],z); } }
      return {D,W,H,n,pos,cut,h}; }); }
  const canvas=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; };
  const tex=(T,c,srgb)=>{ const t=new T.CanvasTexture(c); if(srgb) t.colorSpace=T.SRGBColorSpace; t.flipY=false; t.anisotropy=8; return t; };
  const ROUGH={foam:[.95,0],wire:[.22,.9],strap:[.8,0],skin:[.75,0],shell:[.26,0],second:[.3,0],white:[.4,0],steel:[.25,.9],rubber:[.6,0],main:[.3,0],elastic:[.9,0]};
  function relief(T,kind,id,W){ return once('r'+kind+id+W,()=>{ const F=fields(kind,id,W), {H,n,pos,cut,h}=F, A=canvas(W,H), R=canvas(W,H), Nm=canvas(W,H), ax=A.getContext('2d'), rx=R.getContext('2d'), nx=Nm.getContext('2d');
      ax.fillStyle='#fff'; ax.fillRect(0,0,W,H); rx.fillStyle='rgb(0,70,0)'; rx.fillRect(0,0,W,H); nx.fillStyle='rgb(128,128,255)'; nx.fillRect(0,0,W,H);
      const a=ax.getImageData(0,0,W,n), m=nx.getImageData(0,0,W,n), px=2.6/W; // alpha is the distance itself, so the edge stays sharp close up
      const dist=(i,j)=>hypot(pos[i*3]-pos[j*3],pos[i*3+1]-pos[j*3+1],pos[i*3+2]-pos[j*3+2]);
      for(let v=0;v<n;v++) for(let u=0;u<W;u++){ const i=v*W+u, o=i*4; a.data[o]=a.data[o+1]=a.data[o+2]=cl(128+cut[i]/px*48,0,255);
        const l=v*W+(u+W-1)%W, r=v*W+(u+1)%W, t=max(0,v-1)*W+u, b=min(n-1,v+1)*W+u, du=max(1e-5,dist(l,r)), dv=max(1e-5,dist(t,b)), lu=du/2*W, lv=dv/2*H, k=min(lu,lv); // three.js scales the two texture directions by the longer one: undo that
        const nxv=-(h[r]-h[l])/du*lu/k*(lu<.25||v<3?0:1), nyv=-(h[b]-h[t])/dv*lv/k*(v<3?0:1), L=hypot(nxv,nyv,1); m.data[o]=(nxv/L*.5+.5)*255; m.data[o+1]=(nyv/L*.5+.5)*255; m.data[o+2]=(1/L*.5+.5)*255; }
      ax.putImageData(a,0,0); nx.putImageData(m,0,0);
      const s=W/16; for(const k in SW){ const [g,b]=ROUGH[k]; rx.fillStyle=`rgb(0,${round(g*255)},${round(b*255)})`; rx.fillRect(SW[k]*s,n,s,H-n); }
      return {alpha:tex(T,A),rough:tex(T,R),normal:tex(T,Nm)}; }); }
  const rgb=c=>{ c=String(c||'#888888').replace('#',''); if(c.length===3) c=c.split('').map(x=>x+x).join(''); const n=parseInt(c,16)||0; return [n>>16&255,n>>8&255,n&255]; };
  const tone=(c,d,t)=>{ const a=rgb(c), b=rgb(d); return a.map((v,i)=>lp(v,b[i],t)); };
  const css=c=>`rgb(${c.map(round).join()})`, lum=c=>(c[0]*.299+c[1]*.587+c[2]*.114)/255;
  function palette(C){ const sh=rgb(C.shell), light=lum(sh)>.6; return {shell:sh,shellDk:tone(C.shell,light?'#64748b':'#000000',light?.28:.38),main:rgb(C.main),second:rgb(C.second),third:rgb(C.third),white:[246,248,250]}; }
  // The team's paint job, shared by everyone in those colors.
  function basePaint(kind,id,W,C){ return once('p'+[kind,id,W,C.shell,C.main,C.second,C.third],()=>{ const F=fields(kind,id,W), {D,n,pos,cut}=F, pal=palette(C), d=new Uint8ClampedArray(W*n*4);
      const key=new Int32Array(W*n), N3=Object.keys(pal), at=(x,y,z)=>D.paint(x,y,abs(z));
      for(let i=0;i<W*n;i++){ const [a,b,t]=at(pos[i*3],pos[i*3+1],pos[i*3+2]); key[i]=N3.indexOf(a)*1e5+N3.indexOf(b)*1e4+round(t*999); for(let k=0;k<3;k++) d[i*4+k]=lp(pal[a][k],pal[b][k],t); d[i*4+3]=255; }
      // Where the color changes between neighbours, average nine samples so painted edges are smooth.
      for(let v=0;v<n;v++) for(let u=0;u<W;u++){ const i=v*W+u, iu=v*W+min(W-1,u+1), iv=min(n-1,v+1)*W+u, il=v*W+max(0,u-1), it=max(0,v-1)*W+u, e=1-.35*ss(.006,.0,cut[i]);
        if(key[i]!==key[iu]||key[i]!==key[iv]||key[i]!==key[il]||key[i]!==key[it]){ const c=[0,0,0];
          for(let q=0;q<9;q++){ const fu=(q%3-1)/3, fv=(floor(q/3)-1)/3, P=j=>pos[i*3+j]+(pos[iu*3+j]-pos[il*3+j])*.5*fu+(pos[iv*3+j]-pos[it*3+j])*.5*fv, [a,b,t]=at(P(0),P(1),P(2)); for(let k=0;k<3;k++) c[k]+=lp(pal[a][k],pal[b][k],t)/9; }
          for(let k=0;k<3;k++) d[i*4+k]=c[k]; }
        if(e<1) for(let k=0;k<3;k++) d[i*4+k]*=e; }
      return d; }); }
  // A number (or a word) as a small picture, projected onto the shell.
  function stamp(text,fill,edge,word){ const c=canvas(256,160), x=c.getContext('2d',{willReadFrequently:true}); x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round'; let f=word?96:150; x.font=`900 ${f}px "Arial Black",Impact,Helvetica,Arial,sans-serif`; const w=x.measureText(text).width; x.translate(128,word?84:86); x.scale(min(word?1:.78,232/w),1);
    x.lineWidth=16; x.strokeStyle=css(edge); x.strokeText(text,0,0); x.fillStyle=css(fill); x.fillText(text,0,0); return x.getImageData(0,0,256,160).data; }
  function paint(T,kind,id,W,C,num,word){ const F=fields(kind,id,W), {D,H,n,pos}=F, c=canvas(W,H), x=c.getContext('2d'), pal=palette(C), img=new ImageData(new Uint8ClampedArray(basePaint(kind,id,W,C)),W,n), d=img.data;
    for(const q of D.num){ const text=q.word?word:num; if(!text) continue; const on=pal[q.on||'shell'], dark=lum(on)<.55, sec=pal.second, okC=abs(lum(sec)-lum(on))>.35, fill=okC?sec:dark?[248,250,252]:[15,23,42], edge=lum(fill)>.5?[12,18,32]:[248,250,252];
      const s=stamp(String(text),fill,edge,q.word), k=160/(q.h*1.35), ct=cos(q.tilt||0), st=sin(q.tilt||0);
      for(let i=0;i<W*n;i++){ const px=pos[i*3], py=pos[i*3+1]-q.y, pz=pos[i*3+2]; if(py>.2||py<-.2) continue; let a;
        if(q.v==='side'){ if(abs(pz)<.12) continue; a=(px-q.x); const r=a*ct-py*st; const b=a*st+py*ct; a=pz>0?r:-r; put(a,b,i); }
        else if(q.v==='back'){ if(px>-.1) continue; put(pz,py,i); } else { if(px<.15) continue; put(-pz,py,i); } }
      function put(a,b,i){ const u=128+a*k, v=80-b*k; if(u<0||v<0||u>=255||v>=159) return; const x0=u|0, y0=v|0, fx=u-x0, fy=v-y0; let A=0,R=0,G2=0,B=0; for(let e=0;e<4;e++){ const j=((y0+(e>>1))*256+x0+(e&1))*4, w=((e&1)?fx:1-fx)*((e>>1)?fy:1-fy)*s[j+3]/255; A+=w; R+=w*s[j]; G2+=w*s[j+1]; B+=w*s[j+2]; }
        const o=i*4; d[o]=d[o]*(1-A)+R; d[o+1]=d[o+1]*(1-A)+G2; d[o+2]=d[o+2]*(1-A)+B; } }
    x.putImageData(img,0,0); const w=W/16, sw={foam:[22,26,34],wire:rgb(C.wire||'#dfe5ec'),strap:[20,22,28],skin:rgb(C.skin||'#e8b98f'),shell:pal.shell,second:pal.second,white:pal.white,steel:[205,212,222],rubber:[26,30,38],main:pal.main,elastic:[214,196,164]};
    for(const k in sw){ x.fillStyle=css(sw[k]); x.fillRect(SW[k]*w,n,w,H-n); }
    return tex(T,c,true); }
  // What shiny things reflect: a dark roof with banks of arena lights, the stands, and white ice below.
  function env(T){ return once('env',()=>{ const c=canvas(512,256), x=c.getContext('2d'), g=x.createLinearGradient(0,0,0,256); g.addColorStop(0,'#1b2433'); g.addColorStop(.4,'#2b3850'); g.addColorStop(.49,'#3a4960'); g.addColorStop(.53,'#aebccd'); g.addColorStop(1,'#e8eef5'); x.fillStyle=g; x.fillRect(0,0,512,256);
      x.fillStyle='#ffffff'; for(let r=0;r<2;r++) for(let i=0;i<8;i++) x.fillRect(i*64+12+r*30,34+r*34,34,9); for(let i=0;i<260;i++){ x.fillStyle=['#50617c','#28344a','#64748b','#1f2a3d'][i%4]; x.fillRect((i*83)%512,104+(i*37)%22,3,3); }
      const t=new T.CanvasTexture(c); t.mapping=303; /* equirectangular reflection */ t.colorSpace=T.SRGBColorSpace; return t; }); }

  /* ---- a finished piece for the head bone ---- */
  // o: {kind:'helm'|'mask', id, face:'visor'|'cage'|'none', num, word, W: texture width, colors:{shell,main,second,third,skin,wire}}
  function make(T,o){ const kind=o.kind==='mask'?'mask':'helm', set=kind==='mask'?MASK:HELM, id=set[o.id]?o.id:Object.keys(set)[0], face=kind==='mask'?'none':o.face||HELM[id].face, W=o.W||1024, C=o.colors, g=new T.Group(); g.name='gear';
    const mat=once('m'+[kind,id,W,JSON.stringify(C),o.num,o.word],()=>{ const r=relief(T,kind,id,W); return new T.MeshStandardMaterial({map:paint(T,kind,id,W,C,o.num,o.word),alphaMap:r.alpha,alphaTest:.5,roughnessMap:r.rough,metalnessMap:r.rough,roughness:1,metalness:1,normalMap:r.normal,envMap:env(T),envMapIntensity:.55}); });
    const m=new T.Mesh(geometry(T,kind,id,face),mat); m.castShadow=true; g.add(m);
    if(kind==='helm'&&face==='visor'){ const v=new T.Mesh(once('visor',()=>visorSheet().geo(T)),once('vm',()=>new T.MeshStandardMaterial({color:'#b9d2e8',roughness:.06,metalness:.1,transparent:true,opacity:.15,envMap:env(T),envMapIntensity:3.2,side:T.DoubleSide,depthWrite:false}))); v.renderOrder=3; g.add(v); }
    if(id==='pro'){ const v=new T.Mesh(once('throat',()=>throat().geo(T)),once('tm',()=>new T.MeshStandardMaterial({color:'#a9c4dc',roughness:.08,metalness:.1,transparent:true,opacity:.42,envMap:env(T),envMapIntensity:2.4,side:T.DoubleSide,depthWrite:false}))); v.renderOrder=3; g.add(v); }
    return g; }
  return {HELMS:Object.keys(HELM),MASKS:Object.keys(MASK),NAMES:Object.fromEntries([...Object.entries(HELM),...Object.entries(MASK)].map(([k,v])=>[k,v.name])),make,env}; })();
