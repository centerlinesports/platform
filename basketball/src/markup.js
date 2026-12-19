// SVG markup for the court, players, gear and lines.
import { G } from '../../shared/planner/g.js';
import { FONT } from '../../shared/planner/constants.js';
import { hlMarkup, stnMarkup } from '../../shared/planner/draw.js';
import { at, lineGeom } from '../../shared/planner/geometry.js';
import { BB, BX, COURTS, COURT_LINES, CW, CY, FL, FT, FTL, GOAL, VIEWS, isGoal } from './sport.js';
import { firstName, innerLabel, playerLabel, rosterOf, teamColor } from '../../shared/planner/state.js';
import { R1, esc, textOn } from '../../shared/planner/util.js';

/* ================= drawing markup ================= */
// The rim's radius: 18 inches across.
export const RIM=R1(.75*FT);
// A hoop seen from above, facing +x: the backboard across x=0 and the orange rim in front of it
// with a hint of the net. Used for the two baskets on the court and the Hoop tool (side baskets).
export function goalInner(){ const g=GOAL.net, h=g.h, d=g.d;
  return `<path d="M0 0H${R1(d-RIM)}" stroke="#64748b" stroke-width=".5"/><line x1="0" y1="${-h}" x2="0" y2="${h}" stroke="#0f172a" stroke-width="1" stroke-linecap="round"/><line x1="0" y1="${-h}" x2="0" y2="${h}" stroke="#f8fafc" stroke-width=".55" stroke-linecap="round"/><circle cx="${d}" r="${RIM}" fill="#fff" fill-opacity=".35" stroke="#ea580c" stroke-width=".55"/><circle cx="${d}" r="${R1(RIM*.55)}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".2" stroke-dasharray=".4 .3"/>`; }
export function netInner(){ return goalInner(); }
// Court styles (Settings → Look). Each has a name for menus and an outside colour (bg).
export const COURT_STYLES=Object.fromEntries(Object.entries(COURTS).map(([k,v])=>[k,{...v,name:v.label,arena:true}]));
G.themeOverride=null;
export const SURFACE_STYLES=COURT_STYLES; // the name the shared core uses
export const TH=()=>COURT_STYLES[G.themeOverride||G.settings.court]||COURT_STYLES.wood;
export const courtLines=()=>COURT_LINES[G.settings.lines]||COURT_LINES.hs;
export const inkFix=c=>{ const T=TH(); return (T.ink&&(c==='#111827'||c==='#111'))?T.ink:c; };
// A basketball seen from above, r = its radius; rot turns the seams (degrees).
export function ballMarkup(x,y,r,rot=0){ const lw=R1(r*.09);
  return `<g transform="translate(${R1(x)} ${R1(y)})${rot?` rotate(${R1(rot)})`:''}"><circle r="${R1(r)}" fill="#ea7a1e" stroke="#7c2d12" stroke-width="${R1(r*.12)}"/><path d="M${R1(-r)} 0H${R1(r)}M0 ${R1(-r)}V${R1(r)}M${R1(-r*.7)} ${R1(-r*.7)}Q${R1(-r*.2)} 0 ${R1(-r*.7)} ${R1(r*.7)}M${R1(r*.7)} ${R1(-r*.7)}Q${R1(r*.2)} 0 ${R1(r*.7)} ${R1(r*.7)}" fill="none" stroke="#3b1406" stroke-width="${lw}" stroke-opacity=".8"/></g>`; }
export function centerInner(type,sfx){
  const c=G.settings.center||{}, c1=c.c1||teamColor('A'), c2=c.c2||'#0f172a', fg=textOn(c1);
  if(type==='crest'){ const name=esc((c.text||G.settings.teams.A.name||'TEAM').toUpperCase().slice(0,18)); const fs=name.length>13?1.55:name.length>9?1.85:2.2;
    return `<circle r="11" fill="#fff" stroke="${c2}" stroke-width=".9"/><circle r="9.3" fill="${c1}"/><path id="ca${sfx}" d="M-7.1 0A7.1 7.1 0 0 1 7.1 0" fill="none"/><text font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="${fs}" fill="${fg}" letter-spacing=".2"><textPath href="#ca${sfx}" startOffset="50%" text-anchor="middle">${name}</textPath></text>${ballMarkup(0,3.4,2.8)}`; }
  if(type==='shield'){ const ini=esc((c.initials||(G.settings.teams.A.name||'T').split(/\s+/).map(w=>w[0]).join('')).toUpperCase().slice(0,3)); const fs=ini.length>2?5:ini.length>1?6.6:8;
    return `<path d="M0 -10.5L8.5 -7V1Q8.5 7.5 0 11Q-8.5 7.5 -8.5 1V-7Z" fill="${c2}" stroke="#fff" stroke-width=".7"/><path d="M0 -8.8L6.9 -6V1Q6.9 6.2 0 9.2Q-6.9 6.2 -6.9 1V-6Z" fill="${c1}"/><text y="${R1(fs*0.36)}" font-family="Helvetica,Arial,sans-serif" font-weight="900" font-size="${fs}" fill="${fg}" text-anchor="middle">${ini}</text>`; }
  if(type==='image'&&c.image) return `<image href="${c.image}" x="-11.5" y="-11.5" width="23" height="23" preserveAspectRatio="xMidYMid meet"/>`;
  return '';
}
export function centerMark(sfx,r){
  const c=G.settings.center||{}; if(!c.type||c.type==='none') return '';
  const g=centerInner(c.type,sfx); if(!g) return '';
  return `<g transform="translate(100 ${R1(CY)})${r?` rotate(${-r})`:''} scale(1.05)" opacity=".92">${g}</g>`;
}
// One end of the court, drawn for the LEFT basket (the right end is the same drawing mirrored):
// the lane (painted when the style has a key color) with its space marks, the free-throw circle
// (dashed inside the lane), the restricted-area arc (college and NBA), the 3-point line and the
// 28-foot coaching marks on the sidelines. Returns [paint, lines].
function courtEnd(F,CL){
  const f=v=>R1(v*FT), lw=CL.lane*FT, y0=R1(CY-lw/2), y1=R1(CY+lw/2), ftr=f(6), kc=F.key==='team'?teamColor('A'):F.key;
  const paint=kc?`<rect x="0" y="${y0}" width="${FTL}" height="${R1(lw)}" fill="${kc}"${F.key==='team'?' fill-opacity=".9"':''}/>`:'';
  let s=`<rect x="0" y="${y0}" width="${FTL}" height="${R1(lw)}"/>`;
  s+=`<path d="M${FTL} ${R1(CY-ftr)}A${ftr} ${ftr} 0 0 1 ${FTL} ${R1(CY+ftr)}"/><path d="M${FTL} ${R1(CY-ftr)}A${ftr} ${ftr} 0 0 0 ${FTL} ${R1(CY+ftr)}" stroke-dasharray="${f(1.2)} ${f(1)}"/>`;
  // lane space marks: the block at 7 ft, then marks every 3 ft
  let m=''; const t=f(.67);
  for(const ft of [11,14,17]) m+=`M${f(ft)} ${y0}V${R1(y0-t)}M${f(ft)} ${y1}V${R1(+y1+t)}`;
  s+=`<path d="${m}"/><rect x="${f(7)}" y="${R1(y0-t)}" width="${f(1)}" height="${t}" fill="${F.ln}" stroke="none"/><rect x="${f(7)}" y="${y1}" width="${f(1)}" height="${t}" fill="${F.ln}" stroke="none"/>`;
  if(CL.ra){ const ra=f(CL.ra); s+=`<path d="M${BB} ${R1(CY-ra)}H${BX}A${ra} ${ra} 0 0 1 ${BX} ${R1(CY+ra)}H${BB}"/>`; }
  const R=CL.arc*FT, c=CL.corner*FT, xs=R1(BX+Math.sqrt(Math.max(0,R*R-c*c)));
  s+=`<path d="M0 ${R1(CY-c)}H${xs}A${R1(R)} ${R1(R)} 0 0 1 ${xs} ${R1(CY+c)}H0"/>`;
  s+=`<path d="M${f(28)} 0V${f(3)}M${f(28)} ${CW}V${R1(CW-3*FT)}"/>`;
  return [paint,s]; }
// The court: floor (planks on hardwood), both ends, the half-court line and center circle, and
// the two baskets when nets is set. r turns the center logo upright when the court is turned.
export function rinkMarkup(sfx,nets,r=0){
  const F=TH(), CL=courtLines(), LC=F.ln, w=.35, mir=`transform="translate(${FL} 0) scale(-1 1)"`;
  let s=`<rect x="-10" y="-10" width="${FL+20}" height="${R1(CW+20)}" fill="${F.bg}"/><rect x="0" y="0" width="${FL}" height="${CW}" fill="${F.fl}"/>`;
  if(F.pl){ const bw=2.5*FT; let p=''; for(let y=0,i=0;y<CW;y+=bw,i++) if(i%2) p+=`M0 ${R1(y)}h${FL}v${R1(Math.min(bw,CW-y))}h-${FL}Z`; s+=`<path d="${p}" fill="${F.pl}"/>`; }
  // Blueprint: a faint 2-foot drafting grid under the lines.
  if(F.grid){ let g=''; for(let x=0;x<=FL+.01;x+=2*FT) g+=`M${R1(x)} 0V${CW}`; for(let y=0;y<=CW+.01;y+=2*FT) g+=`M0 ${R1(y)}H${FL}`; s+=`<path d="${g}" stroke="${LC}" stroke-width=".1" opacity=".22"/>`; }
  const [pa,ea]=courtEnd(F,CL), cr=R1(6*FT), cfill=F.key==='team'?teamColor('A'):F.key&&F.pl?F.key:'none';
  s+=pa+`<g ${mir}>${pa}</g>`;
  if(cfill!=='none') s+=`<circle cx="100" cy="${R1(CY)}" r="${cr}" fill="${cfill}"${F.key==='team'?' fill-opacity=".9"':''}/>`;
  if(F.chalk) s+=`<defs><filter id="chalk${sfx}" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -0.8 1.2"/><feComposite in="SourceGraphic" operator="in"/></filter></defs>`;
  s+=`<g fill="none" stroke="${LC}" stroke-width="${w}"${F.lo?` opacity="${F.lo}"`:''}${F.chalk?` filter="url(#chalk${sfx})"`:''}>`;
  s+=`<rect x="0" y="0" width="${FL}" height="${CW}" stroke-width=".7"/><line x1="100" y1="0" x2="100" y2="${CW}"/><circle cx="100" cy="${R1(CY)}" r="${cr}"/>`;
  if(G.settings.lines==='nba') s+=`<circle cx="100" cy="${R1(CY)}" r="${R1(2*FT)}"/>`;
  s+=ea+`<g ${mir}>${ea}</g></g>`;
  s+=centerMark(sfx,r);
  if(nets) s+=`<g transform="translate(${BB} ${R1(CY)})">${goalInner()}</g><g transform="translate(${R1(FL-BB)} ${R1(CY)}) rotate(180)">${goalInner()}</g>`;
  return s;
}
const H2=R1(CW/2);
export const STN_REGIONS={2:[[0,0,100,CW],[100,0,100,CW]],3:[[0,0,66.67,CW],[66.67,0,66.66,CW],[133.33,0,66.67,CW]],4:[[0,0,100,H2],[100,0,100,H2],[0,H2,100,H2],[100,H2,100,H2]]};
// The stations (split the court and rotate groups) are drawn by the core; STN_REGIONS is the full-court split.
export function stationMarkup(d,r=0,grp){ return stnMarkup(d,r,STN_REGIONS,1.2,grp); }
export function getView(v){ return {...(VIEWS[v]||VIEWS.full)}; }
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
  // Basketball diagrams: a solid cut with an arrow, a zigzag for a dribble, a T for a screen,
  // dots for a defensive slide, dashes for a pass, two bars across a handoff and a double line for a shot.
  if(l.kind==='back') b+=`<path d="${P(off(()=>0,0.5))}" ${st(w)} stroke-dasharray="0 ${R1(w*2.3)}"/>`;
  else if(l.kind==='carry'){ const half=(w*3.6+0.8)/2, a=[]; let k2=0; for(let d=0;d<bodyEnd;d+=half,k2++){ const p=at(S,d), f=k2===0?0:(k2%2?amp:-amp); a.push({x:p.x-p.ty*f,y:p.y+p.tx*f}); } const pe=at(S,bodyEnd); a.push({x:pe.x,y:pe.y}); b+=`<path d="${P(a)}" ${st(w)}/>`; }
  else if(l.kind==='pass') b+=`<path d="${P(off(()=>0,0.5))}" ${st(w,'butt')} stroke-dasharray="${R1(w*3.2)} ${R1(w*2.4)}"/>`;
  else if(l.kind==='shot'){ const g=w*0.95; b+=`<path d="${P(off(()=>g,0.5))}" ${st(w*0.75)}/><path d="${P(off(()=>-g,0.5))}" ${st(w*0.75)}/>`; }
  else if(l.kind==='screen') b+=`<path d="${P(S.pts)}" ${st(w)}/>`;
  else if(l.kind==='handoff'){ b+=`<path d="${P(off(()=>0,0.5))}" ${st(w)}/>`; const m=at(S,S.len*.45), h=aw*1.6;
    for(const dd of [-w*1.3,w*1.3]){ const qx=m.x+m.tx*dd, qy=m.y+m.ty*dd; b+=`<path d="M${R1(qx-m.ty*h)} ${R1(qy+m.tx*h)}L${R1(qx+m.ty*h)} ${R1(qy-m.tx*h)}" ${st(w*.9,'butt')}/>`; } }
  else b+=`<path d="${P(off(()=>0,0.5))}" ${st(w)}/>`;
  if(l.end==='screen'||l.kind==='screen'){ const h=aw*2.2; b+=`<path d="M${R1(end.x+nx*h)} ${R1(end.y+ny*h)}L${R1(end.x-nx*h)} ${R1(end.y-ny*h)}" ${st(w*(l.kind==='screen'?1.8:2.2),'butt')}/>`; }
  else if(l.stop){ for(const dd of [0,w*1.8]){ const qx=end.x-ux*dd, qy=end.y-uy*dd, h=aw*1.4; b+=`<path d="M${R1(qx+nx*h)} ${R1(qy+ny*h)}L${R1(qx-nx*h)} ${R1(qy-ny*h)}" ${st(w)}/>`; } }
  else { if(l.end==='pivot'){ const r=aw*1.5, cx=end.x-ux*(ah+r)+nx*r, cy=end.y-uy*(ah+r)+ny*r; b+=`<circle cx="${R1(cx)}" cy="${R1(cy)}" r="${R1(r)}" fill="none" stroke="${c}" stroke-width="${R1(w)}"/>`; }
    const bw=l.kind==='shot'?aw*1.35:aw, bx=end.x-ux*ah, by=end.y-uy*ah; b+=`<path d="M${R1(end.x)} ${R1(end.y)}L${R1(bx+nx*bw)} ${R1(by+ny*bw)}L${R1(bx-nx*bw)} ${R1(by-ny*bw)}Z" fill="${c}"/>`; }
  if(o.showSteps){ const p=at(S,Math.min(2.5,S.len*0.35)), bx=p.x-p.ty*2.6*k, by=p.y+p.tx*2.6*k, cr=o.rot?` transform="rotate(${-o.rot})"`:'';
    b+=`<g transform="translate(${R1(bx)} ${R1(by)})"><circle r="${R1(1.4*k)}" fill="${TH().dark?TH().ice:'#fff'}" stroke="${c}" stroke-width="${R1(w*.6)}"/><text${cr} ${FONT} font-size="${R1(1.75*k)}" fill="${c}">${l.step}</text></g>`; }
  if(o.hit) b+=`<path d="${P(S.pts)}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="4.5"/>`;
  return `<g${o.hit?` data-lid="${l.id}"`:''}${o.op!==undefined&&o.op<1?` opacity="${o.op}"`:''}>${b}</g>`;
}
export function objMarkup(o,x,y,opt={}){
  const k=opt.k||G.settings.size, cr=opt.rot?` transform="rotate(${-opt.rot})"`:'';
  const ring=r=>opt.sel?`<circle r="${R1(r)}" fill="none" stroke="#f59e0b" stroke-width="${R1(.5*k)}" stroke-dasharray="${R1(1.2*k)} ${R1(.7*k)}"/>`:'';
  const id=opt.noId?'':` data-oid="${o.id}"`;
  if(isGoal(o.type)){ const g=GOAL[o.type], x1=g.d+RIM+.8;
    let s=goalInner(o.type)+`<rect x="-1.2" y="${R1(-g.h-.7)}" width="${R1(x1+1.2)}" height="${R1(2*g.h+1.4)}" fill="#000" fill-opacity="0"/>`;
    if(opt.sel) s+=`<rect x="-1.7" y="${R1(-g.h-1.2)}" width="${R1(x1+2.2)}" height="${R1(2*g.h+2.4)}" rx="1" fill="none" stroke="#f59e0b" stroke-width=".45" stroke-dasharray="1.2 .7"/>`;
    return `<g${id} transform="translate(${R1(x)} ${R1(y)}) rotate(${o.rot||0})">${s}</g>`;
  }
  let s='', rr=2.2*k;
  if(o.type==='player'){ const c=o.color||teamColor(o.team), lab=innerLabel(o), rs=rosterOf(o), nm=rs&&rs.name&&(G.settings.labelMode==='name'||G.settings.labelMode==='jerseyName')?firstName(rs.name):'';
    s=`<circle r="${R1(rr)}" fill="${c}" stroke="#fff" stroke-width="${R1(.45*k)}"/><circle r="${R1(rr+.3*k)}" fill="none" stroke="#0f172a" stroke-opacity=".5" stroke-width="${R1(.2*k)}"/><text${cr} ${FONT} font-size="${R1((lab.length>3?1.25:lab.length>2?1.6:2)*k)}" fill="${textOn(c)}">${esc(lab)}</text>`+ring(rr+1.2*k)+(nm?`<g${cr}><text y="${R1(rr+2.4*k)}" font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle" font-size="${R1(2*k)}" fill="#0f172a" stroke="#fff" stroke-width="${R1(.55*k)}" paint-order="stroke" stroke-linejoin="round">${esc(nm)}</text></g>`:''); }
  else if(o.type==='coach'){ const lab=playerLabel(o);
    s=`<rect x="${R1(-rr)}" y="${R1(-rr)}" width="${R1(2*rr)}" height="${R1(2*rr)}" rx="${R1(.9*k)}" fill="${o.color||'#334155'}" stroke="#fff" stroke-width="${R1(.45*k)}"/><text${cr} ${FONT} font-size="${R1((lab.length>2?1.35:1.6)*k)}" fill="${textOn(o.color||'#334155')}">${esc(lab)}</text>`+ring(rr*1.42+.8*k); }
  else if(o.type==='puck'){ rr=1.4*k; s=ballMarkup(0,0,rr)+ring(rr+1.1*k); }
  // A ball rack seen from above: a frame with two rows of balls.
  else if(o.type==='pucks'){ rr=3.6*k; s=`<g${cr}><rect x="${R1(-3.4*k)}" y="${R1(-2*k)}" width="${R1(6.8*k)}" height="${R1(4*k)}" rx="${R1(.5*k)}" fill="#94a3b8" fill-opacity=".35" stroke="#475569" stroke-width="${R1(.3*k)}"/>`; for(const a of [-2.3,0,2.3]) for(const b of [-.95,.95]) s+=ballMarkup(a*k,b*k,.95*k,a*30+b*40); s+='</g>'+ring(rr+.6*k); }
  else if(o.type==='disc'){ rr=1.4*k; const c=o.color||'#facc15'; s=`<circle r="${R1(rr)}" fill="${c}" stroke="#0f172a" stroke-opacity=".45" stroke-width="${R1(.2*k)}"/><circle r="${R1(.45*k)}" fill="#fff" fill-opacity=".55" stroke="#0f172a" stroke-opacity=".35" stroke-width="${R1(.12*k)}"/>`+ring(rr+1*k); }
  else if(o.type==='pole'){ rr=1.2*k; s=`<circle r="${R1(rr)}" fill="#fff" stroke="#334155" stroke-width="${R1(.25*k)}"/><circle r="${R1(.6*k)}" fill="${o.color||'#ef4444'}"/>`+ring(rr+1*k); }
  else if(o.type==='cone'){ rr=2*k; s=`<g${cr}><path d="M0 ${R1(-2*k)}L${R1(1.7*k)} ${R1(1.6*k)}L${R1(-1.7*k)} ${R1(1.6*k)}Z" fill="${o.color||'#f97316'}" stroke="#0f172a" stroke-opacity=".45" stroke-width="${R1(.22*k)}" stroke-linejoin="round"/><path d="M${R1(-.85*k)} ${R1(-.1*k)}H${R1(.85*k)}" stroke="#fff" stroke-width="${R1(.45*k)}"/></g>`+ring(rr+1*k); }
  else if(o.type==='hurdle'){ rr=3.4*k; const c=o.color||'#f97316'; s=`<rect x="${R1(-3*k)}" y="${R1(-1.2*k)}" width="${R1(6*k)}" height="${R1(2.4*k)}" fill="#000" fill-opacity="0"/><path d="M${R1(-2.8*k)} ${R1(-1*k)}V${R1(1*k)}M${R1(2.8*k)} ${R1(-1*k)}V${R1(1*k)}" stroke="#334155" stroke-width="${R1(.45*k)}" stroke-linecap="round"/><path d="M${R1(-2.8*k)} 0H${R1(2.8*k)}" stroke="${c}" stroke-width="${R1(.7*k)}" stroke-linecap="round"/>`+ring(rr); }
  else if(o.type==='ladder'){ rr=6.6*k; const c=o.color||'#facc15'; let r=''; for(let i=-2;i<=3;i++) r+=`M${R1((i*2.4-1.2)*k)} ${R1(-1.3*k)}V${R1(1.3*k)}`; s=`<rect x="${R1(-6*k)}" y="${R1(-1.3*k)}" width="${R1(12*k)}" height="${R1(2.6*k)}" fill="#000" fill-opacity="0"/><path d="M${R1(-6*k)} ${R1(-1.3*k)}H${R1(6*k)}M${R1(-6*k)} ${R1(1.3*k)}H${R1(6*k)}" stroke="#334155" stroke-width="${R1(.25*k)}"/><path d="${r}" stroke="${c}" stroke-width="${R1(.45*k)}"/>`+ring(rr); }
  // A folding chair seen from above (a stand-in defender): the seat and the backrest bar.
  else if(o.type==='chair'){ rr=2.2*k; const c=o.color||'#475569'; s=`<g${cr}><rect x="${R1(-1.5*k)}" y="${R1(-1.4*k)}" width="${R1(3*k)}" height="${R1(2.8*k)}" rx="${R1(.35*k)}" fill="${c}" stroke="#0f172a" stroke-opacity=".55" stroke-width="${R1(.18*k)}"/><path d="M${R1(-1.7*k)} ${R1(-1.75*k)}H${R1(1.7*k)}" stroke="#0f172a" stroke-width="${R1(.55*k)}" stroke-linecap="round"/></g>`+ring(rr+.6*k); }
  // A rebounder (return net) seen from above: a frame with a net that faces +y.
  else if(o.type==='rebounder'){ rr=3.6*k; const c=o.color||'#334155'; let n=''; for(let i=-2;i<=2;i++) n+=`M${R1(i*1.2*k)} ${R1(-.9*k)}V${R1(.9*k)}`;
    s=`<g${cr}><rect x="${R1(-3.2*k)}" y="${R1(-1.1*k)}" width="${R1(6.4*k)}" height="${R1(2.2*k)}" rx="${R1(.3*k)}" fill="#e2e8f0" fill-opacity=".85" stroke="${c}" stroke-width="${R1(.35*k)}"/><path d="${n}M${R1(-3*k)} 0H${R1(3*k)}" stroke="${c}" stroke-opacity=".5" stroke-width="${R1(.15*k)}"/><path d="M${R1(-2.6*k)} ${R1(1.1*k)}L${R1(-3.2*k)} ${R1(2.2*k)}M${R1(2.6*k)} ${R1(1.1*k)}L${R1(3.2*k)} ${R1(2.2*k)}" stroke="${c}" stroke-width="${R1(.35*k)}" stroke-linecap="round"/></g>`+ring(rr); }
  // A contact (blocking) pad a coach holds.
  else if(o.type==='pad'){ rr=2.4*k; const c=o.color||'#dc2626'; s=`<g${cr}><rect x="${R1(-2*k)}" y="${R1(-.9*k)}" width="${R1(4*k)}" height="${R1(1.8*k)}" rx="${R1(.6*k)}" fill="${c}" stroke="#0f172a" stroke-opacity=".5" stroke-width="${R1(.18*k)}"/><path d="M${R1(-1*k)} ${R1(-.9*k)}V${R1(.9*k)}M${R1(1*k)} ${R1(-.9*k)}V${R1(.9*k)}" stroke="#fff" stroke-opacity=".55" stroke-width="${R1(.2*k)}"/></g>`+ring(rr); }
  else if(o.type==='number'){ rr=2.3*k; const c=o.color||'#0f172a'; s=`<circle r="${R1(rr)}" fill="${c}" stroke="#fff" stroke-width="${R1(.4*k)}"/><text${cr} ${FONT} font-size="${R1(2.9*k)}" fill="${textOn(c)}">${o.n??1}</text>`+ring(rr+1*k); }
  else if(o.type==='text'){ const fs=o.size||3, t=o.text||'Text', tw=Math.max(2,t.length*fs*.56);
    s=`<rect x="${R1(-tw/2-.7)}" y="${R1(-fs*.75)}" width="${R1(tw+1.4)}" height="${R1(fs*1.5)}" fill="#000" fill-opacity="0"/>`+(opt.sel?`<rect x="${R1(-tw/2-1)}" y="${R1(-fs*.85)}" width="${R1(tw+2)}" height="${R1(fs*1.7)}" rx=".6" fill="none" stroke="#f59e0b" stroke-width=".4" stroke-dasharray="1.2 .7"/>`:'')+`<text${cr} font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle" dy=".35em" font-size="${R1(fs)}" fill="${inkFix(o.color||'#111827')}">${esc(t)}</text>`; }
  if(opt.hl&&(o.type==='player'||o.type==='coach')) s=hlMarkup(o.type==='coach'?rr*1.42:rr,k)+s;
  const xf=(o.rot?` rotate(${R1(o.rot)})`:'')+(o.scale&&o.scale!==1?` scale(${R1(o.scale)})`:'');
  return `<g${id} transform="translate(${R1(x)} ${R1(y)})${xf}">${s}</g>`;
}
export function ghostMarkup(g){ const k=G.settings.size; return g.puck?`<g opacity=".85">${ballMarkup(g.x,g.y,1.4*k)}</g>`:`<circle cx="${R1(g.x)}" cy="${R1(g.y)}" r="${R1(2*k)}" fill="none" stroke="#475569" stroke-width=".4" stroke-dasharray="1 .7"/>`; }
export function objIcon(type){
  const o={type,role:G.playerRole,team:G.team,num:0,rot:0};
  if(type==='gear') return `<svg viewBox="-6.8 -6.8 13.6 13.6">${objMarkup({type:G.gearKind},0,0,{k:1,noId:1,noTheme:1})}</svg>`;
  const vb={player:'-3 -3 6 6',coach:'-3 -3 6 6',puck:'-2 -2 4 4',pucks:'-4.2 -4.2 8.4 8.4',cone:'-2.6 -2.6 5.2 5.2',disc:'-2.4 -2.4 4.8 4.8',pole:'-2.2 -2.2 4.4 4.4',net:'-2 -7.5 8 15',number:'-3.2 -3.2 6.4 6.4',text:'0 0 1 1'}[type];
  if(type==='number') o.n=G.numDigit;
  if(type==='puck') return '<svg viewBox="-2 -2 4 4">'+ballMarkup(0,0,1.8)+'</svg>';
  if(type==='net') return netIcon(180,G.netMini).replace(' style="width:26px;height:26px"','');
  return `<svg viewBox="${vb}">${objMarkup(o,0,0,{k:1,noId:1,noTheme:1})}</svg>`;
}
export function netIcon(rotDeg){ return `<svg viewBox="-8 -8 16 16" style="width:26px;height:26px"><g transform="rotate(${rotDeg}) translate(${R1(-(GOAL.net.d+RIM)/2)} 0)">${goalInner()}</g></svg>`; }
