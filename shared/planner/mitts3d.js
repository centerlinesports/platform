// 🧤 3D goalie gloves for the Game look (game3d.js): the catcher (left hand) and the blocker (right).
//
// Our own designs, drawn here in code like gear3d.js: no model file and no brand's product copied.
//   Catcher - one closed skin over a hand-drawn outline: a deep pocket, a rolled padded lip that is
//             thicker along the thumb, and a finger-pad back. The laced web between the thumb and the
//             fingers is a real lattice you can see through. A curved cuff plate covers the wrist.
//   Blocker - a stiff board with a rolled edge, bent back a little at both ends, on a foam pad.
//   Paint   - everything is painted flat, as seen from the front or the back, on one canvas per
//             team and number. The same drawing in grays is the bump map (seams, laces, padding).
// Frame, in feet: +X faces the shooter, +Y up (the catcher's fingers), +Z the goalie's right.
// h below is -Z: left to right for whoever looks at the front. Needs only three.js (T).
export const MITTS3D=(()=>{
  const {abs,min,max,sin,cos,PI,pow,hypot,round,floor}=Math;
  const cl=(v,a,b)=>max(a,min(b,v)), ss=(a,b,v)=>{ const t=cl((v-a)/(b-a),0,1); return t*t*(3-2*t); }, lp=(a,b,t)=>a+(b-a)*t;
  const FT=1.6, TILE={front:[0,0],back:[1,0],board:[0,1],rear:[1,1]}; // each tile shows 1.6 ft square
  const uvOf=(t,h,y)=>[(TILE[t][0]+(h+FT/2)/FT)/2,(TILE[t][1]+(FT/2-y)/FT)/2];
  const SW=['lace','trim','foam'], swUV=s=>uvOf('board',.66,.6-SW.indexOf(s)*.3); // plain colors, beside the blocker's board

  /* ---- shapes ---- */
  // A closed smooth outline through a few points: f in 0..1 → [h,y].
  const loop=k=>f=>{ const n=k.length, q=((f%1)+1)%1*n, a=floor(q), t=q-a, p=[k[(a+n-1)%n],k[a%n],k[(a+1)%n],k[(a+2)%n]];
    return [0,1].map(j=>.5*(2*p[1][j]+(p[2][j]-p[0][j])*t+(2*p[0][j]-5*p[1][j]+4*p[2][j]-p[3][j])*t*t+(3*p[1][j]-p[0][j]-3*p[2][j]+p[3][j])*t*t*t)); };
  // The catcher, open to the shooter with its fingers up: heel, thumb, web, fingers.
  const GLOVE=loop([[-.3,-.4],[-.5,-.16],[-.555,.14],[-.47,.42],[-.27,.61],[.0,.7],[.28,.64],[.49,.42],[.57,.12],[.5,-.18],[.32,-.4],[.0,-.44]]), MID=[-.04,.15];
  const rect=(rx,ry,n)=>f=>{ const a=-2*PI*f, c=cos(a), s=sin(a), r=pow(pow(abs(c),n)+pow(abs(s),n),-1/n); return [c*r*rx,s*r*ry]; };
  const cup=(h,y)=>.2*pow(h/.55,2)*ss(-.4,.05,y)+.13*ss(.35,.7,y);          // thumb, fingers and web curl toward the shooter
  const lipR=(h,y)=>.066+.03*ss(-.25,-.45,h)*ss(-.35,-.1,y)*(1-ss(.35,.55,y)); // the thumb's padding is thicker
  const IN=.83;                                                             // the lip starts here, going out from the middle
  const onGlove=(f,r)=>{ const o=GLOVE(f); return [lp(MID[0],o[0],r),lp(MID[1],o[1],r)]; };
  // One lap of the skin at outline position f, s 0..1: down the pocket's wall, round the lip, down the back.
  function skin(f,s){ const o=GLOVE(f), R=lipR(...o), mid=(1+IN)/2, half=(1-IN)/2, c=cup(...o); let r,x;
    if(s<.45){ r=IN*s/.45; x=-.34*(1-pow(r/IN,2.6)); }
    else if(s<.75){ const a=PI*(1-1.5*(s-.45)/.3); r=mid+half*cos(a); x=R*sin(a); }
    else { const q=1-(s-.75)/.25; r=mid*q; x=-R-.34*(1-pow(q,2.4)); }
    const p=onGlove(f,max(.002,r)); return [x+c*r*r,p[1],-p[0]]; }

  function builder(){ const P=[],N=[],U=[],I=[];
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], sub=(a,b)=>a.map((v,i)=>v-b[i]), unit=v=>{ const l=hypot(...v)||1; return v.map(x=>x/l); };
    // A closed surface at(f,s), f around and s from the middle of the front to the middle of the back.
    const M={ surface(at,nu,S,tile){ const e=.004, rows=S.map(([s,t])=>{ const row=[]; for(let u=0;u<=nu;u++){ const f=u/nu, p=at(f,s), sm=s<.5?max(s,.03):min(s,.97);
            const n=unit(cross(sub(at(f+e,sm),at(f-e,sm)),sub(at(f,min(1,sm+e)),at(f,max(0,sm-e))))); row.push(M.vert(p,n,uvOf(t||tile,-p[2],p[1]))); } return row; });
          M.grid(rows); },
      vert(p,n,uv){ P.push(...p); N.push(...n); U.push(...uv); return P.length/3-1; },
      grid(rows){ const g=(A,i)=>A.slice(i*3,i*3+3); for(let r=0;r<rows.length-1;r++) for(let c=0;c<rows[r].length-1;c++) for(const t of [[rows[r][c],rows[r+1][c],rows[r][c+1]],[rows[r][c+1],rows[r+1][c],rows[r+1][c+1]]]){
          const [a,b,d]=t, f=cross(sub(g(P,b),g(P,a)),sub(g(P,d),g(P,a))), n=g(N,a).map((v,i)=>v+g(N,b)[i]+g(N,d)[i]); if(f[0]*n[0]+f[1]*n[1]+f[2]*n[2]<0) I.push(a,d,b); else I.push(a,b,d); } },
      // A lace: a flat ribbon through points, lying on a surface whose normals are given.
      lace(pts,nrm,r,w,sw){ const rows=pts.map((p,i)=>{ const t=unit(sub(pts[min(pts.length-1,i+1)],pts[max(0,i-1)])), o=nrm[i], b=unit(cross(t,o)), row=[];
          for(let k=0;k<=6;k++){ const a=2*PI*k/6; row.push(M.vert(p.map((v,j)=>v+o[j]*r*sin(a)+b[j]*w*cos(a)),unit(o.map((v,j)=>v*sin(a)/r+b[j]*cos(a)/w)),swUV(sw))); } return row; }); M.grid(rows); },
      normal(at,f,s){ const e=.004; return unit(cross(sub(at(f+e,s),at(f-e,s)),sub(at(f,s+e),at(f,s-e)))); },
      geo(T){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3)); g.setAttribute('normal',new T.BufferAttribute(new Float32Array(N),3)); g.setAttribute('uv',new T.BufferAttribute(new Float32Array(U),2)); g.setIndex(I); g.computeBoundingSphere(); return g; } };
    return M; }
  // A padded plate: outline o, middle [h,y], half thickness th, bend(h,y) = how far each spot sits forward.
  const plate=(o,mid,th,bend)=>(f,s)=>{ const [a,b]=o(f), L=hypot(a,b); let r,x; const edge=1-th/L;
    if(s<.4){ r=edge*s/.4; x=th; } else if(s<.6){ const g=PI/2-PI*(s-.4)/.2; r=1-th*(1-cos(g))/L; x=th*sin(g); } else { r=edge*(1-s)/.4; x=-th; }
    r=max(.002,r); const h=mid[0]+a*r, y=mid[1]+b*r; return [x+bend(h,y),y,-h]; };
  const steps=(cut,n,front,back,k)=>{ const o=[]; for(const [a,b,m] of n) for(let i=o.length?1:0;i<=m;i++) o.push(lp(a,b,i/m)); const r=[]; for(const s of o){ if(s<=cut+1e-6) r.push([s,front]); if(abs(s-cut)<1e-6||s>cut) r.push([s,back]); } return r; };

  const cache=new Map(), once=(k,f)=>{ if(!cache.has(k)) cache.set(k,f()); return cache.get(k); };
  // Where the web is, going round the outline (thumb tip to first finger).
  const WEB=[3.35/12,6.1/12];
  const catcherGeo=T=>once('gc',()=>{ const M=builder();
    M.surface(skin,64,steps(.65,[[0,.45,9],[.45,.65,6],[.65,.75,3],[.75,1,7]],'front','back'));
    // The cuff: a wide plate curved round the wrist, flaring at the bottom.
    const c=rect(.44,.235,4.5), cuff=plate(f=>{ const [a,b]=c(f); return [a*(1-.28*b),b+.05*pow(a/.44,2)]; },[.0,-.52],.05,h=>.07-.55*h*h);
    M.surface(cuff,48,steps(.5,[[0,.4,5],[.4,.5,3],[.5,.6,3],[.6,1,4]],'front','back'));
    // Laces wound over the lip along the web, and a few at the heel.
    for(let i=0;i<=8;i++){ const f=lp(WEB[0]+.012,WEB[1]-.012,i/8), a=[], n=[]; for(let j=0;j<=10;j++){ const s=lp(.43,.79,j/10), q=skin(f+.006*(j/10-.5),s), m=M.normal(skin,f,s); a.push(q.map((v,k)=>v+m[k]*.004)); n.push(m); } M.lace(a,n,.009,.017,'lace'); }
    return M.geo(T); });
  const blockerGeo=T=>once('gb',()=>{ const M=builder(), bend=(h,y)=>-.1*ss(.34,.64,y)-.13*ss(-.3,-.64,y)-.22*h*h;
    M.surface(plate(rect(.355,.63,6),[0,0],.05,bend),64,steps(.5,[[0,.4,8],[.4,.5,3],[.5,.6,3],[.6,1,6]],'board','rear'));
    M.surface(plate(rect(.23,.42,4),[0,.02],.06,()=>-.1),36,steps(.5,[[0,.4,2],[.4,.5,2],[.5,.6,3],[.6,1,3]],'rear','rear'));
    return M.geo(T); });

  /* ---- paint ---- */
  const rgb=c=>{ c=String(c||'#888888').replace('#',''); if(c.length===3) c=c.split('').map(x=>x+x).join(''); const n=parseInt(c,16)||0; return [n>>16&255,n>>8&255,n&255]; };
  const lum=c=>{ const [r,g,b]=rgb(c); return (r*.299+g*.587+b*.114)/255; };
  const WHITE='#f3f5f8';
  // Drawn twice: bump false in the team's colors, bump true in grays (every color comes with a height 0..1).
  function draw(cv,C,num,bump){ const S=cv.width/2, x=cv.getContext('2d'), k=S/FT, ink=(c,h)=>bump?`rgb(${round(h*255)},${round(h*255)},${round(h*255)})`:c;
    const main=C.main, dark=lum(C.third)<.3?C.third:'#1b2130', accent=lum(C.second)>.8?C.main:C.second;
    const tile=(t,f)=>{ x.save(); x.beginPath(); x.rect(TILE[t][0]*S,TILE[t][1]*S,S,S); x.clip(); x.translate((TILE[t][0]+.5)*S,(TILE[t][1]+.5)*S); x.scale(k,k); f(); x.restore(); }; // y runs down in here
    const fill=(c,h)=>{ x.fillStyle=ink(c,h); x.fill(); }, line=(c,h,w,dash)=>{ x.strokeStyle=ink(c,h); x.lineWidth=w; x.setLineDash(dash||[]); x.stroke(); x.setLineDash([]); };
    const poly=(p,close=true)=>{ x.beginPath(); p.forEach(([a,b],i)=>i?x.lineTo(a,-b):x.moveTo(a,-b)); if(close) x.closePath(); };
    const ring=(r,a=0,b=1,n=72)=>{ const p=[]; for(let i=0;i<=n;i++) p.push(onGlove(lp(a,b,i/n),r)); return p; };
    const band=(a,b,r0,r1)=>poly([...ring(r0,a,b,24),...ring(r1,a,b,24).reverse()]);
    x.lineCap='round'; x.lineJoin='round'; x.fillStyle=ink(dark,.5); x.fillRect(0,0,S*2,S*2);
    const number=(cx,cy,ht,fg,edge,tilt=0)=>{ if(!num) return; x.save(); x.translate(cx,-cy); x.rotate(tilt); x.scale(ht/100*.82,ht/100); x.font='900 132px "Arial Black",Impact,Helvetica,Arial,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineWidth=20; x.strokeStyle=ink(edge,.62); x.strokeText(num,0,6); x.fillStyle=ink(fg,.7); x.fillText(num,0,6); x.restore(); };
    // The holes between the web's laces, the same on both sides so you can see through.
    const web=()=>{ x.save(); poly([...ring(.79,WEB[0],WEB[1],24),...ring(.4,WEB[0]+.03,WEB[1]-.03,24).reverse()]); x.clip(); const a=.092;
      for(let i=-9;i<=9;i++) for(let j=-9;j<=12;j++){ const cx=(i+(j&1)/2)*a-.03, cy=.1+j*a*.52; x.save(); x.translate(cx,-cy); x.rotate(PI/4); const q=a*.245; x.beginPath(); x.rect(-q,-q,q*2,q*2); x.lineWidth=.02; x.strokeStyle=ink(WHITE,.8); x.stroke();
        if(!bump){ x.globalCompositeOperation='destination-out'; x.fillStyle='#000'; x.fill(); x.globalCompositeOperation='source-over'; } x.restore(); }
      x.restore(); };
    const cuffArt=()=>{ // white, with the team's blade sweeping up toward the thumb and a pinstripe
      x.save(); poly([[-.8,-.215],[.8,-.215],[.8,-.8],[-.8,-.8]]); x.clip(); x.fillStyle=ink(WHITE,.6); x.fillRect(-.8,.2,1.6,.7);
      poly([[.8,-.2],[.8,-.8],[-.12,-.8],[.2,-.2]]); fill(main,.6); poly([[.2,-.2],[-.12,-.8]],false); line(dark,.45,.022); poly([[.14,-.2],[-.18,-.8]],false); line(accent,.6,.014);
      x.restore(); };

    tile('front',()=>{
      poly(ring(1.1)); fill(main,.7);                                                    // lip: team color...
      band(WEB[0]-.01,-.02,.76,1.1); fill(WHITE,.7);                                     // ...with a white thumb
      band(WEB[0],WEB[1],.76,1.1); fill(dark,.6);                                        // and a dark band behind the web's laces
      for(const f of [WEB[0]-.01,WEB[1],.62,.74,.86]){ const a=onGlove(f,.8), b=onGlove(f,1.1); poly([a,b],false); line(dark,.25,.016); }
      poly(ring(.93)); line('rgba(0,0,0,.22)',.55,.008,[.02,.02]);                         // stitching round the lip
      poly(ring(.835)); fill('#2a303c',.45);                                             // the pocket's leather
      if(!bump){ const g=x.createRadialGradient(MID[0],-MID[1],.05,MID[0],-MID[1],.5); g.addColorStop(0,'rgba(0,0,0,.45)'); g.addColorStop(.75,'rgba(0,0,0,.08)'); g.addColorStop(1,'rgba(255,255,255,.08)'); poly(ring(.835)); x.fillStyle=g; x.fill(); }
      // Palm: finger creases, a heel pad, stitching.
      for(const f of [.56,.65,.74]){ poly([onGlove(f,.3),onGlove(f+.006,.55),onGlove(f,.82)],false); line('#12161d',.2,.018); }
      poly([[-.32,-.12],[-.2,-.02],[.05,.0],[.3,-.06],[.42,-.16],[.3,-.36],[-.2,-.36]]); fill('#363d4b',.62); line('#141820',.25,.014);
      poly([[-.27,-.13],[-.17,-.055],[.05,-.035],[.28,-.09],[.37,-.17]],false); line('#8a93a3',.7,.007,[.018,.018]);
      poly(ring(.8,WEB[1],WEB[0]+1,60),false); line('#8a93a3',.65,.007,[.018,.018]);
      web(); const w=(WEB[0]+WEB[1])/2;                                                  // the T: a strap down the middle of the web and one across its foot
      poly([onGlove(w,.84),onGlove(w,.36)],false); line(dark,.5,.12); line(main,.85,.092); for(const d of [-.034,.034]){ const a=onGlove(w,.84), b=onGlove(w,.36); poly([[a[0]+d,a[1]],[b[0]+d,b[1]]],false); line(WHITE,.9,.006,[.016,.016]); }
      poly(ring(.4,WEB[0]+.015,WEB[1]-.015,24),false); line(dark,.5,.085); line(main,.85,.06);
      cuffArt(); number(-.19,-.525,.2,dark,WHITE); });

    tile('back',()=>{
      poly(ring(1.1)); fill(main,.6); band(WEB[0]-.01,-.02,0,1.1); fill(WHITE,.62); band(WEB[0],WEB[1],.3,1.1); fill(dark,.5);
      for(const [a,b] of [[WEB[1],.62],[.62,.72],[.72,.82]]){ poly([...ring(.93,a+.006,b-.006,12),...ring(.25,a+.006,b-.006,12).reverse()]); fill(a>.6&&a<.7?WHITE:main,.8); line(dark,.2,.02); } // finger pads
      band(-.03,WEB[0],.88,.93); fill(main,.7); poly(ring(.94)); line('rgba(0,0,0,.25)',.5,.008,[.02,.02]); web(); cuffArt(); poly([[-.5,-.36],[.5,-.36]],false); line(dark,.4,.05); });

    tile('board',()=>{ x.fillStyle=ink(WHITE,.6); x.fillRect(-.45,-.8,.9,1.6);
      poly([[-.5,-.5],[.5,.18],[.5,-.8],[-.5,-.8]]); fill(main,.6);                            // a wide blade across the lower half
      poly([[-.5,-.44],[.5,.24]],false); line(main,.6,.022); poly([[-.5,-.5],[.5,.18]],false); line(dark,.45,.018); poly([[-.5,-.56],[.5,.12]],false); line(accent===main?WHITE:accent,.6,.016);
      poly([[-.5,.56],[.5,.56],[.5,.8],[-.5,.8]]); fill(main,.6); poly([[-.5,.545],[.5,.545]],false); line(dark,.45,.018);
      x.beginPath(); x.roundRect?x.roundRect(-.31,-.585,.62,1.17,.07):x.rect(-.31,-.585,.62,1.17); line('rgba(0,0,0,.3)',.42,.01,[.022,.02]);
      x.beginPath(); x.roundRect?x.roundRect(-.352,-.627,.704,1.254,.09):x.rect(-.352,-.627,.704,1.254); line(dark,.5,.05);  // the edge binding
      number(-.02,.27,.27,main===WHITE?dark:lum(main)>.75?dark:main,lum(main)>.75?WHITE:dark);
      const s={lace:WHITE,trim:main,foam:dark}; SW.forEach((n,i)=>{ x.fillStyle=ink(s[n],.5); x.fillRect(.5,-.6+i*.3-.14,.3,.28); }); });
    tile('rear',()=>{ x.fillStyle=ink('#2a303c',.5); x.fillRect(-.8,-.8,1.6,1.6); x.beginPath(); x.rect(-.3,-.57,.6,1.14); line('#566074',.6,.01,[.02,.02]); }); }
  const material=(T,C,num,W,env)=>once(['m',C.main,C.second,C.third,num,W].join(),()=>{ const mk=b=>{ const c=document.createElement('canvas'); c.width=c.height=W; draw(c,C,num,b); const t=new T.CanvasTexture(c); t.flipY=false; t.anisotropy=8; if(!b) t.colorSpace=T.SRGBColorSpace; return t; };
    return new T.MeshStandardMaterial({map:mk(false),bumpMap:mk(true),bumpScale:2.2,alphaTest:.5,roughness:.48,envMap:env||null,envMapIntensity:.35}); });
  // o: {num, W: texture width, env, colors:{main,second,third}}
  const make=(T,geo,o,name)=>{ const g=new T.Group(), m=new T.Mesh(geo,material(T,o.colors,o.num||'',o.W||1024,o.env)); m.castShadow=true; g.name=name; g.add(m); return g; };
  return {catcher:(T,o)=>make(T,catcherGeo(T),o,'catcher'),blocker:(T,o)=>make(T,blockerGeo(T),o,'blocker')}; })();
