// 👕 Painted uniforms for the 🧊 3D view's richer looks, for every sport (hockey's Game look in
// game3d.js, and the Lifelike players of athlete3d.js). One canvas per player is the whole kit;
// each sport's painter draws its own cut on it with these pieces:
//   v3Colors    team color, second color (teams[t].color2, else white or navy, whichever reads),
//               a dark third, and the school or team name (teams[t].word)
//   v3Twill     outlined block letters or numbers, squeezed sideways to undo the UV stretch
//   v3Arch      a name on a gentle arch (front of the jersey)
//   v3RoughMap  how shiny each region is (cloth matte, helmets glossy); v3Weave a knit normal map
//   v3PalGeo    vertex colors for the plain parts (skin, shoes, face mask), and parts to leave out
import { G } from './g.js';
import { textOn } from './util.js';
import { V3 } from './view3d.js';

/* ---- colors ---- */
const v3Hex=c=>{ c=String(c||'#888888').replace('#',''); if(c.length===3) c=c.split('').map(x=>x+x).join(''); const n=parseInt(c,16)||0; return [n>>16&255,n>>8&255,n&255]; };
export const v3Mix=(a,b,t)=>{ const A=v3Hex(a), B=v3Hex(b); return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join(''); };
export function v3Colors(k,o){ const t=(G.settings.teams||{})[o.team]||{}, main=k.jersey, dark=textOn(main)==='#fff';
  const second=t.color2||(dark?'#ffffff':'#0f172a'), third=v3Mix(main,'#000000',dark?.45:.62);
  const home=(G.settings.teams||{}).A||{};
  return {main,dark,second,third,pants:dark?v3Mix(main,'#000000',.62):'#141a26',name:second,team:(t.name||'C').trim(),word:String((k.coach?home.word||home.name:t.word||t.name)||'').trim().toUpperCase().slice(0,14)}; }

/* ---- lettering ---- */
export const V3_BLOCK='"Arial Black",Impact,Helvetica,Arial,sans-serif';
// Text centered at (cx,cy): sx squeezes it sideways, edge is the outline (null: none), max its widest.
export function v3Twill(x,s,cx,cy,{size,fill,edge,w=size*.11,sx=1,max,font=V3_BLOCK,weight=900,rot=0}){ x.save(); x.translate(cx,cy); x.rotate(rot); x.scale(sx,1); x.font=`${weight} ${size}px ${font}`; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
  if(max){ const tw=x.measureText(s).width; if(tw>max) x.scale(max/tw,1); }
  if(edge){ x.lineWidth=w; x.strokeStyle=edge; x.strokeText(s,0,size*.04); } x.fillStyle=fill; x.fillText(s,0,size*.04); x.restore(); }
// A name on a gentle arch: each letter set on a wide circle of radius R; tw: its widest.
export function v3Arch(x,word,cx,cy,{size,fill,edge,w=18,sx=1,max=620,R=900}){ x.save(); x.translate(cx,cy); x.scale(sx,1); x.font=`900 ${size}px ${V3_BLOCK}`; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
  const tw=Math.min(x.measureText(word).width,max), a0=-tw/2/R, ws=[...word].map(ch=>x.measureText(ch).width), sum=ws.reduce((p,q)=>p+q,0), k2=tw/sum;
  x.lineWidth=w; for(const pass of [0,1]){ let a=a0; [...word].forEach((ch,i)=>{ const cw=ws[i]*k2, m=a+cw/2/R; x.save(); x.translate(Math.sin(m)*R,R-Math.cos(m)*R); x.rotate(m); x.scale(k2,1);
    if(pass===0){ if(edge){ x.strokeStyle=edge; x.strokeText(ch,0,0); } } else { x.fillStyle=fill; x.fillText(ch,0,0); } x.restore(); a+=cw/R; }); }
  x.restore(); }

/* ---- cloth and shine ---- */
export function v3Weave(){ if(V3.weave) return V3.weave; const N=64, cv=document.createElement('canvas'); cv.width=cv.height=N; const x=cv.getContext('2d'), d=x.createImageData(N,N), w=Math.PI*2*4/N;
  for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const dx=Math.cos(i*w)*Math.sin(j*w)*1.2, dy=Math.sin(i*w)*Math.cos(j*w)*1.2, l=Math.hypot(dx,dy,1), o=(j*N+i)*4;
    d.data[o]=(-dx/l*.5+.5)*255; d.data[o+1]=(-dy/l*.5+.5)*255; d.data[o+2]=(1/l*.5+.5)*255; d.data[o+3]=255; }
  x.putImageData(d,0,0); const t=new V3.T.CanvasTexture(cv); t.wrapS=t.wrapT=1000; t.repeat.set(70,70); t.channel=1; /* its own coordinates (uv1): game3d.js v3HdGeo */ return V3.weave=t; }
// A roughness map from regions [x0,y0,x1,y1,roughness] in 0..1 texture coordinates, over a base value.
export function v3RoughMap(key,base,rects){ V3.roughs=V3.roughs||{}; if(V3.roughs[key]) return V3.roughs[key]; const N=128, cv=document.createElement('canvas'); cv.width=cv.height=N; const x=cv.getContext('2d'), g=v=>`rgb(0,${Math.round(v*255)},0)`;
  x.fillStyle=g(base); x.fillRect(0,0,N,N); for(const [a,b,c,d,v] of rects){ x.fillStyle=g(v); x.fillRect(a*N,b*N,(c-a)*N,(d-b)*N); }
  const t=new V3.T.CanvasTexture(cv); t.flipY=false; return V3.roughs[key]=t; }

/* ---- the plain parts ---- */
// Geometry for one palette: M = {geo, variants}, pal = {part number: color} (others are white: the
// texture paints them). fold: a Set of part numbers to leave out (each shrinks to the point `at`).
// exact: match colors painted on the texture (hockey's palette is deliberately a shade deeper).
// shape(x,y,z,part) can move a point (a slimmer build): return [x,y,z]. Kept in M.variants by key,
// sharing the model's normals, UVs and skin weights.
export function v3PalGeo(M,key,pal,{fold,at=[0,5,0],shape}={}){ let g=M.variants.get(key); if(g) return g; const T=V3.T, src=M.geo, part=src.attributes._part, n=part.count, col=new Float32Array(n*3), c=new T.Color();
  for(let i=0;i<n;i++){ c.set(pal[Math.round(part.getX(i))]||'#ffffff'); col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b; }
  g=new T.BufferGeometry(); for(const a of ['normal','uv','skinIndex','skinWeight']) g.setAttribute(a,src.attributes[a]); g.setIndex(src.index);
  let pos=src.attributes.position; if((fold&&fold.size)||shape){ const p=new Float32Array(n*3); for(let i=0;i<n;i++){ const k=Math.round(part.getX(i)); let v=[pos.getX(i),pos.getY(i),pos.getZ(i)]; if(fold&&fold.has(k)) v=at; else if(shape) v=shape(...v,k); p.set(v,i*3); } pos=new T.BufferAttribute(p,3); }
  // Hidden parts leave the triangle list too: their points follow different bones, and would show as slivers when a player bends.
  if(fold&&fold.size){ const ix=src.index.array, out=[]; for(let i=0;i<ix.length;i+=3) if(!fold.has(Math.round(part.getX(ix[i])))) out.push(ix[i],ix[i+1],ix[i+2]); g.setIndex(out); }
  g.setAttribute('position',pos); g.setAttribute('color',new T.BufferAttribute(col,3)); g.boundingSphere=src.boundingSphere; M.variants.set(key,g); return g; }
