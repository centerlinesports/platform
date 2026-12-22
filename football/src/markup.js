// SVG markup for the field, players, gear and lines.
import { G } from '../../shared/planner/g.js';
import { FONT } from '../../shared/planner/constants.js';
import { hlMarkup, stnMarkup } from '../../shared/planner/draw.js';
import { at, lineGeom } from '../../shared/planner/geometry.js';
import { CY, FIELDS, FIELD_SIZES, FL, FW, GOAL, YD, fieldGeom, isGoal, sizeOfChoice } from './sport.js';
import { firstName, innerLabel, playerLabel, rosterOf, showName, teamColor } from '../../shared/planner/state.js';
import { R1, esc, textOn } from '../../shared/planner/util.js';

/* ================= drawing markup ================= */
// A goalpost seen from above: the yellow crossbar across the end line (the uprights rise from its
// ends), and the gooseneck back to the base behind it. Drawn with the crossbar at x=0, base toward -x.
export function goalInner(){ const g=GOAL.net, h=g.h, d=g.d;
  return `<path d="M0 0H${-d}" stroke="#a16207" stroke-width=".9" stroke-linecap="round"/><circle cx="${-d}" r=".85" fill="#facc15" stroke="#a16207" stroke-width=".25"/><line x1="0" y1="${-h}" x2="0" y2="${h}" stroke="#a16207" stroke-width="1.05" stroke-linecap="round"/><line x1="0" y1="${-h}" x2="0" y2="${h}" stroke="#facc15" stroke-width=".65" stroke-linecap="round"/><circle cy="${-h}" r=".6" fill="#facc15" stroke="#a16207" stroke-width=".2"/><circle cy="${h}" r=".6" fill="#facc15" stroke="#a16207" stroke-width=".2"/>`; }
export function netInner(){ return goalInner(); }
// Field styles (Settings → Look). Each has a name for menus and an outside colour (bg).
export const FIELD_STYLES=Object.fromEntries(Object.entries(FIELDS).map(([k,v])=>[k,{...v,name:v.label,arena:true}]));
G.themeOverride=null;
export const SURFACE_STYLES=FIELD_STYLES; // the name the shared core uses
export const TH=()=>FIELD_STYLES[G.themeOverride||G.settings.field]||FIELD_STYLES.stripes;
export const inkFix=c=>{ const T=TH(); return (T.ink&&(c==='#111827'||c==='#111'))?T.ink:c; };
// A football seen from above, r = half its length; rot turns it (degrees).
export function ballMarkup(x,y,r,rot=0){ const w=r*.6, lw=R1(r*.09);
  return `<g transform="translate(${R1(x)} ${R1(y)})${rot?` rotate(${R1(rot)})`:''}"><ellipse rx="${R1(r)}" ry="${R1(w)}" fill="#8b4513" stroke="#3b1d0a" stroke-width="${R1(r*.1)}"/><path d="M${R1(-r*.72)} ${R1(-w*.55)}Q0 ${R1(-w*.95)} ${R1(r*.72)} ${R1(-w*.55)}M${R1(-r*.72)} ${R1(w*.55)}Q0 ${R1(w*.95)} ${R1(r*.72)} ${R1(w*.55)}" fill="none" stroke="#fff" stroke-width="${lw}" stroke-opacity=".8"/><path d="M${R1(-r*.32)} 0H${R1(r*.32)}" stroke="#fff" stroke-width="${R1(r*.12)}" stroke-linecap="round"/><path d="M${R1(-r*.2)} ${R1(-w*.28)}V${R1(w*.28)}M0 ${R1(-w*.28)}V${R1(w*.28)}M${R1(r*.2)} ${R1(-w*.28)}V${R1(w*.28)}" stroke="#fff" stroke-width="${lw}"/></g>`; }
export function centerInner(type,sfx){
  const c=G.settings.center||{}, c1=c.c1||teamColor('A'), c2=c.c2||'#0f172a', fg=textOn(c1);
  if(type==='crest'){ const name=esc((c.text||G.settings.teams.A.name||'TEAM').toUpperCase().slice(0,18)); const fs=name.length>13?1.55:name.length>9?1.85:2.2;
    return `<circle r="11" fill="#fff" stroke="${c2}" stroke-width=".9"/><circle r="9.3" fill="${c1}"/><path id="ca${sfx}" d="M-7.1 0A7.1 7.1 0 0 1 7.1 0" fill="none"/><text font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="${fs}" fill="${fg}" letter-spacing=".2"><textPath href="#ca${sfx}" startOffset="50%" text-anchor="middle">${name}</textPath></text>${ballMarkup(0,3.4,3.1)}`; }
  if(type==='shield'){ const ini=esc((c.initials||(G.settings.teams.A.name||'T').split(/\s+/).map(w=>w[0]).join('')).toUpperCase().slice(0,3)); const fs=ini.length>2?5:ini.length>1?6.6:8;
    return `<path d="M0 -10.5L8.5 -7V1Q8.5 7.5 0 11Q-8.5 7.5 -8.5 1V-7Z" fill="${c2}" stroke="#fff" stroke-width=".7"/><path d="M0 -8.8L6.9 -6V1Q6.9 6.2 0 9.2Q-6.9 6.2 -6.9 1V-6Z" fill="${c1}"/><text y="${R1(fs*0.36)}" font-family="Helvetica,Arial,sans-serif" font-weight="900" font-size="${fs}" fill="${fg}" text-anchor="middle">${ini}</text>`; }
  if(type==='image'&&c.image) return `<image href="${c.image}" x="-11.5" y="-11.5" width="23" height="23" preserveAspectRatio="xMidYMid meet"/>`;
  return '';
}
export function centerMark(sfx,r){
  const c=G.settings.center||{}; if(!c.type||c.type==='none') return '';
  const g=centerInner(c.type,sfx); if(!g) return '';
  return `<g transform="translate(100 ${R1(CY)})${r?` rotate(${-r})`:''} scale(1.35)" opacity=".92">${g}</g>`;
}
// The field size being drawn: the drill's own (d.fieldSize; none = full). G.fieldOverride draws
// another (the Settings tiles). Hash marks on a full field come from Settings → Look → Field size.
G.fieldOverride=null;
export const fieldKey=(d=G.drill)=>{ const k=G.fieldOverride||(d&&d.fieldSize); return FIELD_SIZES[k]?k:'full'; };
export const hashKey=()=>{ const c=G.settings&&G.settings.fieldSize; return c==='college'||c==='nfl'?c:'hs'; };
export const geom=(d)=>fieldGeom(fieldKey(d),hashKey());
// The size a new blank play starts on (Settings → Look → Field size).
export const defaultSize=()=>sizeOfChoice(G.settings&&G.settings.fieldSize);
// The field: 5-yard mowing stripes, end zones, yard lines every 5 yards, numbers every 10,
// hash marks every yard, the try mark, and goalposts on the end lines. The size comes from
// geom(): a full field, an 8-man field or a flag field (no hash marks or goalposts, and the
// no-run zones before each goal line and on each side of midfield).
export function rinkMarkup(sfx,nets,r=0){
  const F=TH(), LC=F.ln, g=geom(), Y=v=>R1(v*YD), w=.3, X0=g.x0, X1=g.x1, Y0=g.y0, Y1=g.y1, H=g.h, GLx=g.gl, E=g.gr, n5=g.len/5, flag=!!g.S.noRun;
  let s=`<rect x="-10" y="-10" width="${FL+20}" height="${R1(FW+20)}" fill="${F.bg}"/>`;
  if(F.st) for(let i=0;i<n5;i+=2) s+=`<rect x="${R1(GLx+i*5*YD)}" y="${Y0}" width="${Y(Math.min(5,g.len-i*5))}" height="${R1(H)}" fill="${F.st.c}"/>`;
  if(F.ez){ const ezw=R1(GLx-X0), tc=k=>F.ez==='team'?teamColor(k):F.ez, ez=(x,k)=>`<rect x="${x}" y="${Y0}" width="${ezw}" height="${R1(H)}" fill="${tc(k)}"${F.ez==='team'?' fill-opacity=".85"':''}/>`;
    s+=ez(X0,'A')+ez(R1(E),'B');
    if(F.ez==='team'){ const nm=k=>esc(((G.settings.teams[k]||{}).name||'').toUpperCase().slice(0,14)), fs=k=>R1(Math.min(6,48*H/FW/Math.max(4,nm(k).length)));
      s+=`<text transform="translate(${R1(X0+ezw/2)} ${R1(CY)}) rotate(-90)" font-family="Helvetica,Arial,sans-serif" font-weight="900" font-size="${fs('A')}" fill="${textOn(teamColor('A'))}" text-anchor="middle" dy=".35em" letter-spacing=".4" opacity=".9">${nm('A')}</text>`;
      s+=`<text transform="translate(${R1(E+ezw/2)} ${R1(CY)}) rotate(90)" font-family="Helvetica,Arial,sans-serif" font-weight="900" font-size="${fs('B')}" fill="${textOn(teamColor('B'))}" text-anchor="middle" dy=".35em" letter-spacing=".4" opacity=".9">${nm('B')}</text>`; } }
  // Blueprint: a faint 1-yard drafting grid under the lines.
  if(F.grid){ let gr=''; for(let yd=0;yd<=g.len+20;yd++) gr+=`M${R1(X0+yd*YD)} ${Y0}V${Y1}`; for(let y=0;y<=H+.01;y+=YD) gr+=`M${X0} ${R1(Y0+y)}H${X1}`; s+=`<path d="${gr}" stroke="${LC}" stroke-width=".1" opacity=".22"/>`; }
  if(F.chalk) s+=`<defs><filter id="chalk${sfx}" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -0.8 1.2"/><feComposite in="SourceGraphic" operator="in"/></filter></defs>`;
  s+=`<g${F.lo?` opacity="${F.lo}"`:''}${F.chalk?` filter="url(#chalk${sfx})"`:''}>`;
  // Flag: the no-run zones (5 yards before each goal line and on each side of midfield): an amber
  // band with slanted stripes and a solid edge (gray on the black and white scout card), marked
  // NO RUN near each sideline so the players in the middle don't cover it, and turned to read upright
  // on a phone and from behind the offense in 3D. The midfield line to
  // gain is drawn wider.
  if(flag){ const z=Y(5), NC=F.num?'#64748b':'#f59e0b', band=(x,wd)=>{ let t=''; for(let y=Y0;y<Y1+wd;y+=3.4){ const a=Math.min(wd,Math.max(0,y-Y1)), b=Math.min(wd,y-Y0); if(b>a) t+=`M${R1(x+a)} ${R1(y-a)}L${R1(x+b)} ${R1(y-b)}`; }
      return `<rect x="${R1(x)}" y="${Y0}" width="${R1(wd)}" height="${R1(H)}" fill="${NC}" fill-opacity=".26"/><path d="${t}" stroke="${NC}" stroke-width=".7" stroke-opacity=".5"/><path d="M${R1(x)} ${Y0}V${Y1}M${R1(x+wd)} ${Y0}V${Y1}" stroke="${NC}" stroke-width="1.1"/>`; };
    s+=band(GLx,z)+band(E-z,z)+band(g.mid-z,2*z);
    const nr=x=>[.28,.72].map(k=>`<text transform="translate(${R1(x)} ${R1(Y0+H*k)}) rotate(90)" font-family="Helvetica,Arial,sans-serif" font-weight="900" font-size="${Y(2)}" fill="#fff" stroke="#7c2d12" stroke-width=".8" paint-order="stroke" stroke-linejoin="round" text-anchor="middle" dy=".35em" letter-spacing=".3">NO RUN</text>`).join('');
    s+=nr(GLx+z/2)+nr(E-z/2)+nr(g.mid-z/2)+nr(g.mid+z/2); }
  s+=`<rect x="${X0}" y="${Y0}" width="${R1(g.w)}" height="${R1(H)}" fill="none" stroke="${LC}" stroke-width=".7"/>`;
  // yard lines every 5 yards (the goal lines, and a flag field's midfield, a little wider)
  for(let i=0;i<=n5;i++){ const x=R1(GLx+i*5*YD); s+=`<line x1="${x}" y1="${Y0}" x2="${x}" y2="${Y1}" stroke="${LC}" stroke-width="${i%n5&&!(flag&&i*5*2===g.len)?w:.55}"${flag&&i%n5&&i*5*2!==g.len?' stroke-dasharray="1.2 .8"':''}/>`; }
  // one-yard ticks: along both sidelines and on both hash lines (a flag field has neither)
  const hl=Y(.67), hs=g.hash;
  if(!flag){ let t=''; for(let yd=1;yd<g.len;yd++){ if(yd%5===0) continue; const x=R1(GLx+yd*YD);
      if(!F.noTicks) t+=`M${x} ${R1(Y0+.35)}V${R1(Y0+.35+hl)}M${x} ${R1(Y1-.35-hl)}V${R1(Y1-.35)}`;
      if(hs!=null) t+=`M${x} ${R1(Y0+hs-hl/2)}V${R1(Y0+hs+hl/2)}M${x} ${R1(Y1-hs-hl/2)}V${R1(Y1-hs+hl/2)}`; }
    if(t) s+=`<path d="${t}" stroke="${LC}" stroke-width=".25"/>`;
    // try (extra point) mark, 3 yards out
    s+=`<path d="M${R1(GLx+3*YD)} ${R1(CY-.6)}V${R1(CY+.6)}M${R1(E-3*YD)} ${R1(CY-.6)}V${R1(CY+.6)}" stroke="${LC}" stroke-width=".3"/>`; }
  // numbers every 10 yards, 9 yards in from each sideline (4 on a flag field); bottom ones read
  // from the bottom, top ones from the top; arrows point to the nearer goal line
  const nIn=flag?4:g.S.wid<50?7:9, fsz=flag?1.5:2, N=`font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="${Y(fsz)}" fill="${F.num||LC}" text-anchor="middle" dy=".36em"`;
  for(let i=1;i*10<g.len;i++){ const yd=i*10, x=R1(GLx+yd*YD), n=Math.min(yd,g.len-yd), yb=R1(Y1-nIn*YD), yt=R1(Y0+nIn*YD), sp=Y(.85*fsz/2);
    const num=(y,rot)=>`<g transform="translate(${x} ${y}) rotate(${rot})"><text x="${-sp}" ${N}>${String(n)[0]}</text><text x="${sp}" ${N}>${String(n)[1]}</text></g>`;
    s+=num(yb,0)+num(yt,180);
    if(n*2<g.len){ const d=yd*2<g.len?-1:1, ax=R1(+x+d*Y(2.3*fsz/2)), tri=y=>`<path d="M${ax} ${R1(y-.75)}L${R1(+ax+d*1.3)} ${R1(y)}L${ax} ${R1(+y+.75)}Z" fill="${LC}"/>`; s+=tri(yb)+tri(yt); } }
  s+='</g>';
  s+=centerMark(sfx,r);
  if(nets&&!g.S.noPosts) s+=`<g transform="translate(${X0} ${R1(CY)})">${goalInner()}</g><g transform="translate(${X1} ${R1(CY)}) rotate(180)">${goalInner()}</g>`;
  return s;
}
// Stations split the field (the pack's STN_REGIONS shape, fitted to this field size).
const stnRegions=g=>{ const {x0,y0,w,h}=g, H2=h/2;
  return {2:[[x0,y0,w/2,h],[x0+w/2,y0,w/2,h]],3:[0,1,2].map(i=>[x0+i*w/3,y0,w/3,h]),4:[[x0,y0,w/2,H2],[x0+w/2,y0,w/2,H2],[x0,y0+H2,w/2,H2],[x0+w/2,y0+H2,w/2,H2]]}; };
export const STN_REGIONS=stnRegions(fieldGeom('full'));
// Coach depth grid (Settings → Look): a dashed line of scrimmage at the ball and, on each 5-yard
// line, how many yards it is from the ball (+ downfield, − behind). Downfield is away from the
// offense (team A players). Drawn from the drill's own objects, so prints and thumbnails match.
export function depthMarkup(d,r=0){ if(!TH().depth||!d) return ''; const objs=d.objects||[], b=objs.find(o=>o.type==='puck'); if(!b) return '';
  const g=geom(d), off=objs.filter(o=>o.type==='player'&&o.team==='A'), ox=off.length?off.reduce((t,o)=>t+o.x,0)/off.length:b.x-1, dir=ox<=b.x?1:-1;
  const lx=R1(b.x), C='#2563eb', DN=`font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="2" text-anchor="middle" dy=".35em"`, rt=r?` rotate(${-r})`:'';
  let s=`<g><line x1="${lx}" y1="${g.y0}" x2="${lx}" y2="${g.y1}" stroke="${C}" stroke-width=".55" stroke-dasharray="1.6 .9"/><g transform="translate(${lx} ${R1(g.y1+2)})${rt}"><text font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="2.3" fill="${C}" text-anchor="middle" dy=".35em">LOS</text></g>`;
  const ty=R1(g.y0+(g.hash!=null?g.hash:g.h/3)-3.2);
  for(let i=0;i<=g.len/5;i++){ const x=g.gl+i*5*YD, d2=(x-b.x)/YD*dir, n=Math.round(Math.abs(d2)/5)*5; if(Math.abs(d2)<3||n>40) continue;
    const c=d2>0?'#0f766e':'#b45309';
    s+=`<g transform="translate(${R1(x)} ${ty})${rt}"><rect x="-2.6" y="-1.4" width="5.2" height="2.8" rx="1.4" fill="#fff" stroke="${c}" stroke-width=".25"/><text ${DN} fill="${c}">${d2>0?'+':'−'}${n}</text></g>`; }
  return s+'</g>'; }
// The stations (split the field and rotate groups) are drawn by the core. On a smaller field,
// or a half or end view of one, the split is fitted to the part of that field on screen.
// The Coach depth grid rides along so every drawing of a drill (prints, thumbnails, video, 3D) gets it.
export function stationMarkup(d,r=0,grp){ const g=geom(d); let R=STN_REGIONS, dd=d;
  if(d&&d.stations&&d.stations.n&&g.k!=='full'){ const v=getView(d.view), x0=Math.max(g.x0,v.x+6*(d.view!=='full')), x1=Math.min(g.x1,v.x+v.w-6*(d.view!=='full'));
    R=stnRegions({...g,x0:d.view==='full'?g.x0:x0,w:d.view==='full'?g.w:x1-x0}); dd={...d,view:'full'}; }
  return depthMarkup(d,r)+stnMarkup(dd,r,R,1.2,grp); }
// The views, fitted to the field size: the whole field, the right half (from midfield) and the
// right end (the last ~38 yards); the L views are the same on the left. On a full field these are
// exactly the VIEWS in sport.js.
export function getView(v){ const g=geom(), m=6, y=g.y0-m, h=g.h+2*m;
  if(v==='half') return {x:g.mid-m,y,w:g.x1-g.mid+2*m,h};
  if(v==='halfL') return {x:g.x0-m,y,w:g.mid-g.x0+2*m,h};
  if(v==='zone') return {x:g.x1-64,y,w:70,h};
  if(v==='zoneL') return {x:g.x0-m,y,w:70,h};
  return {x:g.x0-m,y,w:g.w+2*m,h}; }
export function lineMarkup(l,o={}){
  if(!l.points||l.points.length<2) return '';
  const S=lineGeom(l.points); if(S.len<0.3) return '';
  const k=G.settings.size, w=o.w||0.5*k*(l.width||1), c=o.w?(l.color||'#111827'):inkFix(l.color||'#111827');
  const ah=w*5.2, aw=w*2.4;
  const end=S.pts[S.pts.length-1], pb=at(S,Math.max(0,S.len-Math.max(1,ah)));
  let ux=end.x-pb.x, uy=end.y-pb.y; const ul=Math.hypot(ux,uy)||1; ux/=ul; uy/=ul;
  const nx=-uy, ny=ux;
  const bodyEnd=l.stop?S.len:Math.max(0,S.len-ah*0.8);
  const amp=w*1.7+0.3;
  const P=a=>'M'+a.map(q=>R1(q.x)+' '+R1(q.y)).join('L');
  const off=(fn,step)=>{ const a=[]; for(let d=0;d<bodyEnd;d+=step){ const p=at(S,d), f=fn(d); a.push({x:p.x-p.ty*f,y:p.y+p.tx*f}); } const p=at(S,bodyEnd), f=fn(bodyEnd); a.push({x:p.x-p.ty*f,y:p.y+p.tx*f}); return a; };
  const st=(sw,cap)=>`fill="none" stroke="${c}" stroke-width="${R1(sw)}" stroke-linecap="${cap||'round'}" stroke-linejoin="round"`;
  let b='';
  if(o.sel) b+=`<path d="${P(S.pts)}" fill="none" stroke="#fbbf24" stroke-opacity=".55" stroke-width="${R1(w+2.2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Football diagrams: solid route with an arrow, a thick line for the ball carrier, a T for a block,
  // a zigzag for motion, dots for a backpedal, dashes for a pass and a double line for a kick.
  if(l.kind==='back') b+=`<path d="${P(off(()=>0,0.5))}" ${st(w)} stroke-dasharray="0 ${R1(w*2.3)}"/>`;
  else if(l.kind==='motion'){ const half=(w*3.6+0.8)/2, a=[]; let k2=0; for(let d=0;d<bodyEnd;d+=half,k2++){ const p=at(S,d), f=k2===0?0:(k2%2?amp:-amp); a.push({x:p.x-p.ty*f,y:p.y+p.tx*f}); } const pe=at(S,bodyEnd); a.push({x:pe.x,y:pe.y}); b+=`<path d="${P(a)}" ${st(w)}/>`; }
  else if(l.kind==='carry') b+=`<path d="${P(off(()=>0,0.5))}" ${st(w*1.8)}/>`;
  else if(l.kind==='pass') b+=`<path d="${P(off(()=>0,0.5))}" ${st(w,'butt')} stroke-dasharray="${R1(w*3.2)} ${R1(w*2.4)}"/>`;
  else if(l.kind==='shot'){ const g=w*0.95; b+=`<path d="${P(off(()=>g,0.5))}" ${st(w*0.75)}/><path d="${P(off(()=>-g,0.5))}" ${st(w*0.75)}/>`; }
  else if(l.kind==='block') b+=`<path d="${P(S.pts)}" ${st(w)}/>`;
  else b+=`<path d="${P(off(()=>0,0.5))}" ${st(w)}/>`;
  if(l.end==='screen'||l.kind==='block'){ const h=aw*2.2; b+=`<path d="M${R1(end.x+nx*h)} ${R1(end.y+ny*h)}L${R1(end.x-nx*h)} ${R1(end.y-ny*h)}" ${st(w*(l.kind==='block'?1.6:2.2),'butt')}/>`; }
  else if(l.stop){ for(const dd of [0,w*1.8]){ const qx=end.x-ux*dd, qy=end.y-uy*dd, h=aw*1.4; b+=`<path d="M${R1(qx+nx*h)} ${R1(qy+ny*h)}L${R1(qx-nx*h)} ${R1(qy-ny*h)}" ${st(w)}/>`; } }
  else { if(l.end==='pivot'){ const r=aw*1.5, cx=end.x-ux*(ah+r)+nx*r, cy=end.y-uy*(ah+r)+ny*r; b+=`<circle cx="${R1(cx)}" cy="${R1(cy)}" r="${R1(r)}" fill="none" stroke="${c}" stroke-width="${R1(w)}"/>`; }
    const bw=l.kind==='shot'?aw*1.35:l.kind==='carry'?aw*1.3:aw, bx=end.x-ux*ah, by=end.y-uy*ah; b+=`<path d="M${R1(end.x)} ${R1(end.y)}L${R1(bx+nx*bw)} ${R1(by+ny*bw)}L${R1(bx-nx*bw)} ${R1(by-ny*bw)}Z" fill="${c}"/>`; }
  if(o.showSteps){ const p=at(S,Math.min(2.5,S.len*0.35)), bx=p.x-p.ty*2.6*k, by=p.y+p.tx*2.6*k, cr=o.rot?` transform="rotate(${-o.rot})"`:'';
    b+=`<g transform="translate(${R1(bx)} ${R1(by)})"><circle r="${R1(1.4*k)}" fill="${TH().dark?TH().ice:'#fff'}" stroke="${c}" stroke-width="${R1(w*.6)}"/><text${cr} ${FONT} font-size="${R1(1.75*k)}" fill="${c}">${l.step}</text></g>`; }
  if(o.hit) b+=`<path d="${P(S.pts)}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="4.5"/>`;
  return `<g${o.hit?` data-lid="${l.id}"`:''}${o.op!==undefined&&o.op<1?` opacity="${o.op}"`:''}>${b}</g>`;
}
export function objMarkup(o,x,y,opt={}){
  const k=opt.k||G.settings.size, cr=opt.rot?` transform="rotate(${-opt.rot})"`:'';
  const ring=r=>opt.sel?`<circle r="${R1(r)}" fill="none" stroke="#f59e0b" stroke-width="${R1(.5*k)}" stroke-dasharray="${R1(1.2*k)} ${R1(.7*k)}"/>`:'';
  const id=opt.noId?'':` data-oid="${o.id}"`;
  if(isGoal(o.type)){ const g=GOAL[o.type];
    let s=goalInner(o.type)+`<rect x="${R1(-g.d-.6)}" y="${R1(-g.h-.7)}" width="${R1(g.d+1.4)}" height="${R1(2*g.h+1.4)}" fill="#000" fill-opacity="0"/>`;
    if(opt.sel) s+=`<rect x="${R1(-g.d-1.1)}" y="${R1(-g.h-1.2)}" width="${R1(g.d+2.4)}" height="${R1(2*g.h+2.4)}" rx="1" fill="none" stroke="#f59e0b" stroke-width=".45" stroke-dasharray="1.2 .7"/>`;
    return `<g${id} transform="translate(${R1(x)} ${R1(y)}) rotate(${o.rot||0})">${s}</g>`;
  }
  let s='', rr=2.2*k;
  if(o.type==='player'){ const c=o.color||teamColor(o.team), lab=innerLabel(o), rs=rosterOf(o), nm=rs&&rs.name&&showName()?firstName(rs.name):'';
    s=`<circle r="${R1(rr)}" fill="${c}" stroke="#fff" stroke-width="${R1(.45*k)}"/><circle r="${R1(rr+.3*k)}" fill="none" stroke="#0f172a" stroke-opacity=".5" stroke-width="${R1(.2*k)}"/><text${cr} ${FONT} font-size="${R1((lab.length>3?1.25:lab.length>2?1.6:2)*k)}" fill="${textOn(c)}">${esc(lab)}</text>`+ring(rr+1.2*k)+(nm?`<g${cr}><text y="${R1(rr+2.4*k)}" font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle" font-size="${R1(2*k)}" fill="#0f172a" stroke="#fff" stroke-width="${R1(.55*k)}" paint-order="stroke" stroke-linejoin="round">${esc(nm)}</text></g>`:''); }
  else if(o.type==='coach'){ const lab=playerLabel(o);
    s=`<rect x="${R1(-rr)}" y="${R1(-rr)}" width="${R1(2*rr)}" height="${R1(2*rr)}" rx="${R1(.9*k)}" fill="${o.color||'#334155'}" stroke="#fff" stroke-width="${R1(.45*k)}"/><text${cr} ${FONT} font-size="${R1((lab.length>2?1.35:1.6)*k)}" fill="${textOn(o.color||'#334155')}">${esc(lab)}</text>`+ring(rr*1.42+.8*k); }
  else if(o.type==='puck'){ rr=1.5*k; s=ballMarkup(0,0,rr)+ring(rr+1.1*k); }
  else if(o.type==='pucks'){ rr=3*k; s=`<circle r="${R1(rr)}" fill="#000" fill-opacity="0"/>`; for(const [a,b] of [[0,0],[1.8,.5],[-1.7,.7],[.5,1.9],[-.7,-1.8],[1.4,-1.4],[-1.8,-1]]) s+=ballMarkup(a*k,b*k,1*k,a*40+b*25); s+=ring(rr+1*k); }
  else if(o.type==='disc'){ rr=1.4*k; const c=o.color||'#facc15'; s=`<circle r="${R1(rr)}" fill="${c}" stroke="#0f172a" stroke-opacity=".45" stroke-width="${R1(.2*k)}"/><circle r="${R1(.45*k)}" fill="#fff" fill-opacity=".55" stroke="#0f172a" stroke-opacity=".35" stroke-width="${R1(.12*k)}"/>`+ring(rr+1*k); }
  else if(o.type==='pole'){ rr=1.2*k; s=`<circle r="${R1(rr)}" fill="#fff" stroke="#334155" stroke-width="${R1(.25*k)}"/><circle r="${R1(.6*k)}" fill="${o.color||'#ef4444'}"/>`+ring(rr+1*k); }
  else if(o.type==='cone'){ rr=2*k; s=`<g${cr}><path d="M0 ${R1(-2*k)}L${R1(1.7*k)} ${R1(1.6*k)}L${R1(-1.7*k)} ${R1(1.6*k)}Z" fill="${o.color||'#f97316'}" stroke="#0f172a" stroke-opacity=".45" stroke-width="${R1(.22*k)}" stroke-linejoin="round"/><path d="M${R1(-.85*k)} ${R1(-.1*k)}H${R1(.85*k)}" stroke="#fff" stroke-width="${R1(.45*k)}"/></g>`+ring(rr+1*k); }
  else if(o.type==='hurdle'){ rr=3.4*k; const c=o.color||'#f97316'; s=`<rect x="${R1(-3*k)}" y="${R1(-1.2*k)}" width="${R1(6*k)}" height="${R1(2.4*k)}" fill="#000" fill-opacity="0"/><path d="M${R1(-2.8*k)} ${R1(-1*k)}V${R1(1*k)}M${R1(2.8*k)} ${R1(-1*k)}V${R1(1*k)}" stroke="#334155" stroke-width="${R1(.45*k)}" stroke-linecap="round"/><path d="M${R1(-2.8*k)} 0H${R1(2.8*k)}" stroke="${c}" stroke-width="${R1(.7*k)}" stroke-linecap="round"/>`+ring(rr); }
  else if(o.type==='ladder'){ rr=6.6*k; const c=o.color||'#facc15'; let r=''; for(let i=-2;i<=3;i++) r+=`M${R1((i*2.4-1.2)*k)} ${R1(-1.3*k)}V${R1(1.3*k)}`; s=`<rect x="${R1(-6*k)}" y="${R1(-1.3*k)}" width="${R1(12*k)}" height="${R1(2.6*k)}" fill="#000" fill-opacity="0"/><path d="M${R1(-6*k)} ${R1(-1.3*k)}H${R1(6*k)}M${R1(-6*k)} ${R1(1.3*k)}H${R1(6*k)}" stroke="#334155" stroke-width="${R1(.25*k)}"/><path d="${r}" stroke="${c}" stroke-width="${R1(.45*k)}"/>`+ring(rr); }
  // Stand-up tackling dummy (seen from above: a padded round bag with a handle band).
  else if(o.type==='dummy'){ rr=1.9*k; const c=o.color||'#1d4ed8'; s=`<circle r="${R1(1.6*k)}" fill="${c}" stroke="#0f172a" stroke-opacity=".55" stroke-width="${R1(.2*k)}"/><circle r="${R1(1*k)}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="${R1(.25*k)}"/>`+ring(rr+.6*k); }
  // Agility (pop-up) bag lying on the ground.
  else if(o.type==='bag'){ rr=3.2*k; const c=o.color||'#dc2626'; s=`<g${cr}><rect x="${R1(-3*k)}" y="${R1(-.8*k)}" width="${R1(6*k)}" height="${R1(1.6*k)}" rx="${R1(.8*k)}" fill="${c}" stroke="#0f172a" stroke-opacity=".5" stroke-width="${R1(.18*k)}"/><path d="M${R1(-1.5*k)} ${R1(-.8*k)}V${R1(.8*k)}M${R1(1.5*k)} ${R1(-.8*k)}V${R1(.8*k)}" stroke="#fff" stroke-opacity=".55" stroke-width="${R1(.2*k)}"/></g>`+ring(rr); }
  // Two-man blocking sled: a frame with two pads facing the blockers (pads on the +y side; turn it with Transform).
  else if(o.type==='sled'){ rr=4.4*k; const c=o.color||'#1d4ed8'; s=`<rect x="${R1(-4*k)}" y="${R1(-2.6*k)}" width="${R1(8*k)}" height="${R1(4*k)}" fill="#000" fill-opacity="0"/><path d="M${R1(-3.6*k)} ${R1(-2.4*k)}H${R1(3.6*k)}M${R1(-3.2*k)} ${R1(-2.4*k)}V${R1(.6*k)}M${R1(3.2*k)} ${R1(-2.4*k)}V${R1(.6*k)}" stroke="#475569" stroke-width="${R1(.45*k)}" stroke-linecap="round"/><rect x="${R1(-3.4*k)}" y="${R1(.2*k)}" width="${R1(2.6*k)}" height="${R1(1.2*k)}" rx="${R1(.4*k)}" fill="${c}" stroke="#0f172a" stroke-opacity=".5" stroke-width="${R1(.15*k)}"/><rect x="${R1(.8*k)}" y="${R1(.2*k)}" width="${R1(2.6*k)}" height="${R1(1.2*k)}" rx="${R1(.4*k)}" fill="${c}" stroke="#0f172a" stroke-opacity=".5" stroke-width="${R1(.15*k)}"/>`+ring(rr); }
  else if(o.type==='number'){ rr=2.3*k; const c=o.color||'#0f172a'; s=`<circle r="${R1(rr)}" fill="${c}" stroke="#fff" stroke-width="${R1(.4*k)}"/><text${cr} ${FONT} font-size="${R1(2.9*k)}" fill="${textOn(c)}">${o.n??1}</text>`+ring(rr+1*k); }
  else if(o.type==='text'){ const fs=o.size||3, t=o.text||'Text', tw=Math.max(2,t.length*fs*.56);
    s=`<rect x="${R1(-tw/2-.7)}" y="${R1(-fs*.75)}" width="${R1(tw+1.4)}" height="${R1(fs*1.5)}" fill="#000" fill-opacity="0"/>`+(opt.sel?`<rect x="${R1(-tw/2-1)}" y="${R1(-fs*.85)}" width="${R1(tw+2)}" height="${R1(fs*1.7)}" rx=".6" fill="none" stroke="#f59e0b" stroke-width=".4" stroke-dasharray="1.2 .7"/>`:'')+`<text${cr} font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle" dy=".35em" font-size="${R1(fs)}" fill="${inkFix(o.color||'#111827')}">${esc(t)}</text>`; }
  if(opt.hl&&(o.type==='player'||o.type==='coach')) s=hlMarkup(o.type==='coach'?rr*1.42:rr,k)+s;
  const xf=(o.rot?` rotate(${R1(o.rot)})`:'')+(o.scale&&o.scale!==1?` scale(${R1(o.scale)})`:'');
  return `<g${id} transform="translate(${R1(x)} ${R1(y)})${xf}">${s}</g>`;
}
export function ghostMarkup(g){ const k=G.settings.size; return g.puck?`<g opacity=".85">${ballMarkup(g.x,g.y,1.5*k)}</g>`:`<circle cx="${R1(g.x)}" cy="${R1(g.y)}" r="${R1(2*k)}" fill="none" stroke="#475569" stroke-width=".4" stroke-dasharray="1 .7"/>`; }
export function objIcon(type){
  const o={type,role:G.playerRole,team:G.team,num:0,rot:0};
  if(type==='gear') return `<svg viewBox="-6.8 -6.8 13.6 13.6">${objMarkup({type:G.gearKind},0,0,{k:1,noId:1,noTheme:1})}</svg>`;
  const vb={player:'-3 -3 6 6',coach:'-3 -3 6 6',puck:'-2 -2 4 4',pucks:'-3.4 -3.4 6.8 6.8',cone:'-2.6 -2.6 5.2 5.2',disc:'-2.4 -2.4 4.8 4.8',pole:'-2.2 -2.2 4.4 4.4',net:'-3 -8 4 16',number:'-3.2 -3.2 6.4 6.4',text:'0 0 1 1'}[type];
  if(type==='number') o.n=G.numDigit;
  if(type==='puck') return '<svg viewBox="-3.6 -3.6 7.2 7.2">'+objMarkup({type:'pucks'},0,0,{k:1,noId:1,noTheme:1})+'</svg>';
  if(type==='net') return netIcon(180,G.netMini).replace(' style="width:26px;height:26px"','');
  return `<svg viewBox="${vb}">${objMarkup(o,0,0,{k:1,noId:1,noTheme:1})}</svg>`;
}
export function netIcon(rotDeg){ return `<svg viewBox="-8 -8 16 16" style="width:26px;height:26px"><g transform="rotate(${rotDeg}) translate(${R1(GOAL.net.d/2)} 0)">${goalInner()}</g></svg>`; }
