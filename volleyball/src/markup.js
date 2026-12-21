// SVG markup for the court, players, gear and lines.
import { G } from '../../shared/planner/g.js';
import { FONT } from '../../shared/planner/constants.js';
import { hlMarkup, stnMarkup } from '../../shared/planner/draw.js';
import { at, lineGeom } from '../../shared/planner/geometry.js';
import { COURTS, COURT_LINES, CY, FL, FW, GOAL, M, VIEWS, isGoal } from './sport.js';
import { firstName, innerLabel, playerLabel, rosterOf, teamColor } from '../../shared/planner/state.js';
import { R1, esc, textOn } from '../../shared/planner/util.js';

/* ================= drawing markup ================= */
// The court is drawn from the line setting (indoor 18 × 9 m or beach 16 × 8 m) around the net at x=100.
// A portable net seen from above, along its local y axis: a post at each end and the mesh between.
export function goalInner(){ const h=GOAL.net.h;
  return `<line x1="0" y1="${-h}" x2="0" y2="${h}" stroke="#0f172a" stroke-width="1.1" stroke-linecap="round"/><line x1="0" y1="${-h}" x2="0" y2="${h}" stroke="#f8fafc" stroke-width=".45" stroke-dasharray=".7 .5"/><circle cy="${-h}" r=".9" fill="#475569" stroke="#0f172a" stroke-width=".25"/><circle cy="${h}" r=".9" fill="#475569" stroke="#0f172a" stroke-width=".25"/>`; }
export function netInner(){ return goalInner(); }
// Court styles (Settings → Look). Each has a name for menus and an outside colour (bg).
export const COURT_STYLES=Object.fromEntries(Object.entries(COURTS).map(([k,v])=>[k,{...v,name:v.label,arena:true}]));
G.themeOverride=null;
export const SURFACE_STYLES=COURT_STYLES; // the name the shared core uses
export const TH=()=>COURT_STYLES[G.themeOverride||G.settings.court]||COURT_STYLES.sport;
export const courtLines=()=>COURT_LINES[G.settings.lines]||COURT_LINES.indoor;
export const inkFix=c=>{ const T=TH(); return (T.ink&&(c==='#111827'||c==='#111'))?T.ink:c; };
// A volleyball seen from above, r = its radius; rot turns the panels (degrees): three curved
// sections swirling out from the middle (blue, yellow, white), like the balls most leagues use.
const VB_SW=[0,1,2].map(k=>{ const t=(-90+120*k)*Math.PI/180, c=t+0.75; return {p:[Math.cos(t),Math.sin(t)],c:[0.62*Math.cos(c),0.62*Math.sin(c)]}; });
export function ballMarkup(x,y,r,rot=0){ const q=([a,b])=>R1(a*r)+' '+R1(b*r), lw=R1(r*.1), col=['#1d4ed8','#facc15','#f8fafc'];
  let s=`<g transform="translate(${R1(x)} ${R1(y)})${rot?` rotate(${R1(rot)})`:''}">`;
  VB_SW.forEach((w,k)=>{ const n=VB_SW[(k+1)%3]; s+=`<path d="M0 0Q${q(w.c)} ${q(w.p)}A${R1(r)} ${R1(r)} 0 0 1 ${q(n.p)}Q${q(n.c)} 0 0Z" fill="${col[k]}"/>`; });
  return s+`<path d="${VB_SW.map(w=>`M0 0Q${q(w.c)} ${q(w.p)}`).join('')}" fill="none" stroke="#1e293b" stroke-opacity=".6" stroke-width="${R1(r*.05)}"/><circle r="${R1(r)}" fill="none" stroke="#1e293b" stroke-width="${lw}"/></g>`; }
export function centerInner(type,sfx){
  const c=G.settings.center||{}, c1=c.c1||teamColor('A'), c2=c.c2||'#0f172a', fg=textOn(c1);
  if(type==='crest'){ const name=esc((c.text||G.settings.teams.A.name||'TEAM').toUpperCase().slice(0,18)); const fs=name.length>13?1.55:name.length>9?1.85:2.2;
    return `<circle r="11" fill="#fff" stroke="${c2}" stroke-width=".9"/><circle r="9.3" fill="${c1}"/><path id="ca${sfx}" d="M-7.1 0A7.1 7.1 0 0 1 7.1 0" fill="none"/><text font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="${fs}" fill="${fg}" letter-spacing=".2"><textPath href="#ca${sfx}" startOffset="50%" text-anchor="middle">${name}</textPath></text>${ballMarkup(0,3.4,2.8)}`; }
  if(type==='shield'){ const ini=esc((c.initials||(G.settings.teams.A.name||'T').split(/\s+/).map(w=>w[0]).join('')).toUpperCase().slice(0,3)); const fs=ini.length>2?5:ini.length>1?6.6:8;
    return `<path d="M0 -10.5L8.5 -7V1Q8.5 7.5 0 11Q-8.5 7.5 -8.5 1V-7Z" fill="${c2}" stroke="#fff" stroke-width=".7"/><path d="M0 -8.8L6.9 -6V1Q6.9 6.2 0 9.2Q-6.9 6.2 -6.9 1V-6Z" fill="${c1}"/><text y="${R1(fs*0.36)}" font-family="Helvetica,Arial,sans-serif" font-weight="900" font-size="${fs}" fill="${fg}" text-anchor="middle">${ini}</text>`; }
  if(type==='image'&&c.image) return `<image href="${c.image}" x="-11.5" y="-11.5" width="23" height="23" preserveAspectRatio="xMidYMid meet"/>`;
  return '';
}
// The court logo sits in the middle of each half (under the players).
export function centerMark(sfx,r){
  const c=G.settings.center||{}; if(!c.type||c.type==='none') return '';
  const g=centerInner(c.type,sfx); if(!g) return '';
  return [-1,1].map(s=>`<g transform="translate(${R1(100+s*4.5*M)} ${R1(CY)})${r?` rotate(${-r})`:''} scale(.95)" opacity=".85">${g.replace(/id="ca/,'id="ca'+(s>0?'r':'l')).replace(/href="#ca/,'href="#ca'+(s>0?'r':'l'))}</g>`).join('');
}
// The court: the floor and free zone, the court (wood planks, sand speckles), the boundary, the
// center line under the net, the attack lines with their dashed extensions past the sidelines,
// the service-zone marks behind each end line, and the net with posts and antennas when nets is set.
// r turns the logo upright when the court is turned.
export function rinkMarkup(sfx,nets,r=0){
  const F=TH(), CL=courtLines(), LC=F.ln, w=.42, x0=R1(100-CL.len*M), x1=R1(100+CL.len*M), y0=R1(CY-CL.wid*M), y1=R1(CY+CL.wid*M), cw=R1(x1-x0), ch=R1(y1-y0);
  const fz=F.fz==='team'?teamColor('A'):F.fz;
  let s=`<rect x="-10" y="-10" width="${FL+20}" height="${R1(FW+20)}" fill="${F.bg}"/><rect x="0" y="0" width="${FL}" height="${FW}" fill="${fz}"/><rect x="${x0}" y="${y0}" width="${cw}" height="${ch}" fill="${F.fl}"/>`;
  if(F.pl){ const bw=.6*M; let p=''; for(let y=y0,i=0;y<y1-.01;y+=bw,i++) if(i%2) p+=`M${x0} ${R1(y)}h${cw}v${R1(Math.min(bw,y1-y))}h-${cw}Z`; s+=`<path d="${p}" fill="${F.pl}"/>`; }
  // Beach: sand speckles (fixed, so every drawing of the court looks the same).
  if(F.sand){ let p=''; for(let i=0;i<260;i++){ const a=(i*73.1)%FL, b=(i*41.7+i*i*.37)%FW; p+=`M${R1(a)} ${R1(b)}h.5`; } s+=`<path d="${p}" stroke="#b9975b" stroke-width=".5" stroke-linecap="round" opacity=".45"/>`; }
  // Blueprint: a faint 1-meter drafting grid under the lines.
  if(F.grid){ let g=''; for(let x=100%M;x<=FL+.01;x+=M) g+=`M${R1(x)} 0V${FW}`; for(let y=CY%M;y<=FW+.01;y+=M) g+=`M0 ${R1(y)}H${FL}`; s+=`<path d="${g}" stroke="${LC}" stroke-width=".1" opacity=".22"/>`; }
  if(F.chalk) s+=`<defs><filter id="chalk${sfx}" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -0.8 1.2"/><feComposite in="SourceGraphic" operator="in"/></filter></defs>`;
  s+=centerMark(sfx,r);
  s+=`<g fill="none" stroke="${LC}" stroke-width="${w}"${F.lo?` opacity="${F.lo}"`:''}${F.chalk?` filter="url(#chalk${sfx})"`:''}>`;
  s+=`<rect x="${x0}" y="${y0}" width="${cw}" height="${ch}" stroke-width=".7"/><line x1="100" y1="${y0}" x2="100" y2="${y1}"/>`;
  if(CL.attack){ const a=CL.attack*M, ext=1.75*M;
    for(const ax of [100-a,100+a]) s+=`<line x1="${R1(ax)}" y1="${y0}" x2="${R1(ax)}" y2="${y1}"/><path d="M${R1(ax)} ${R1(y0-.3)}V${R1(y0-ext)}M${R1(ax)} ${R1(+y1+.3)}V${R1(+y1+ext)}" stroke-dasharray="${R1(.15*M)} ${R1(.2*M)}"/>`;
    // Service zone: two short marks 20 cm behind each end line, in line with the sidelines.
    const t=R1(.15*M*1.4); s+=`<path d="M${R1(x0-.2*M)} ${y0}h-${t}M${R1(x0-.2*M)} ${y1}h-${t}M${R1(+x1+.2*M)} ${y0}h${t}M${R1(+x1+.2*M)} ${y1}h${t}"/>`; }
  s+='</g>';
  // The net seen from above: posts 1 m outside the sidelines, the cable between, the white top
  // band over the court, and red and white antennas above each sideline.
  if(nets){ const p0=R1(y0-1*M), p1=R1(+y1+1*M);
    s+=`<line x1="100" y1="${p0}" x2="100" y2="${p1}" stroke="#0f172a" stroke-width=".55"/><line x1="100" y1="${y0}" x2="100" y2="${y1}" stroke="#0f172a" stroke-width="1.2" stroke-linecap="butt"/><line x1="100" y1="${y0}" x2="100" y2="${y1}" stroke="#f8fafc" stroke-width=".6" stroke-dasharray=".8 .5"/>`+
      `<circle cx="100" cy="${p0}" r="1.15" fill="#64748b" stroke="#0f172a" stroke-width=".3"/><circle cx="100" cy="${p1}" r="1.15" fill="#64748b" stroke="#0f172a" stroke-width=".3"/>`;
    for(const ay of [y0,y1]) s+=`<line x1="100" y1="${R1(ay-.8)}" x2="100" y2="${R1(+ay+.8)}" stroke="#dc2626" stroke-width="1.5"/><line x1="100" y1="${R1(ay-.8)}" x2="100" y2="${R1(+ay+.8)}" stroke="#fff" stroke-width="1.5" stroke-dasharray=".4 .4"/>`; }
  return s;
}
const H2=R1(FW/2);
export const STN_REGIONS={2:[[0,0,100,FW],[100,0,100,FW]],3:[[0,0,66.67,FW],[66.67,0,66.66,FW],[133.33,0,66.67,FW]],4:[[0,0,100,H2],[100,0,100,H2],[0,H2,100,H2],[100,H2,100,H2]]};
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
  // Volleyball diagrams: a solid arrow to move, a zigzag to shuffle, a solid line ending in a ring
  // (the jump) for an approach, a T for a block, dash-dots for a serve, dashes for a pass, dots
  // for a set and a double line for an attack.
  if(l.kind==='back'){ const half=(w*3+0.7)/2, a=[]; let k2=0; for(let d=0;d<bodyEnd;d+=half,k2++){ const p=at(S,d), f=k2===0?0:(k2%2?amp*.8:-amp*.8); a.push({x:p.x-p.ty*f,y:p.y+p.tx*f}); } const pe=at(S,bodyEnd); a.push({x:pe.x,y:pe.y}); b+=`<path d="${P(a)}" ${st(w)}/>`; }
  else if(l.kind==='pass') b+=`<path d="${P(off(()=>0,0.5))}" ${st(w,'butt')} stroke-dasharray="${R1(w*3.2)} ${R1(w*2.4)}"/>`;
  else if(l.kind==='set') b+=`<path d="${P(off(()=>0,0.5))}" ${st(w*1.35)} stroke-dasharray="0 ${R1(w*2.6)}"/>`;
  else if(l.kind==='serve') b+=`<path d="${P(off(()=>0,0.5))}" ${st(w)} stroke-dasharray="${R1(w*4.2)} ${R1(w*1.8)} 0 ${R1(w*1.8)}"/>`;
  else if(l.kind==='shot'){ const g=w*0.95; b+=`<path d="${P(off(()=>g,0.5))}" ${st(w*0.75)}/><path d="${P(off(()=>-g,0.5))}" ${st(w*0.75)}/>`; }
  else if(l.kind==='block') b+=`<path d="${P(S.pts)}" ${st(w)}/>`;
  else if(l.kind==='approach'){ const r=aw*1.15, L2=Math.max(0,S.len-r), pts=[]; for(let d=0;d<L2;d+=0.5) pts.push(at(S,d)); pts.push(at(S,L2)); b+=`<path d="${P(pts)}" ${st(w*1.2)}/><circle cx="${R1(end.x)}" cy="${R1(end.y)}" r="${R1(r)}" fill="none" stroke="${c}" stroke-width="${R1(w*1.1)}"/>`; }
  else b+=`<path d="${P(off(()=>0,0.5))}" ${st(w)}/>`;
  if(l.end==='screen'||l.kind==='block'){ const h=aw*2.2; b+=`<path d="M${R1(end.x+nx*h)} ${R1(end.y+ny*h)}L${R1(end.x-nx*h)} ${R1(end.y-ny*h)}" ${st(w*(l.kind==='block'?1.8:2.2),'butt')}/>`; }
  else if(l.kind==='approach'&&!l.stop){ /* the ring is the end */ }
  else if(l.stop){ for(const dd of [0,w*1.8]){ const qx=end.x-ux*dd, qy=end.y-uy*dd, h=aw*1.4; b+=`<path d="M${R1(qx+nx*h)} ${R1(qy+ny*h)}L${R1(qx-nx*h)} ${R1(qy-ny*h)}" ${st(w)}/>`; } }
  else { if(l.end==='pivot'){ const r=aw*1.5, cx=end.x-ux*(ah+r)+nx*r, cy=end.y-uy*(ah+r)+ny*r; b+=`<circle cx="${R1(cx)}" cy="${R1(cy)}" r="${R1(r)}" fill="none" stroke="${c}" stroke-width="${R1(w)}"/>`; }
    const bw=l.kind==='shot'?aw*1.35:aw, bx=end.x-ux*ah, by=end.y-uy*ah; b+=`<path d="M${R1(end.x)} ${R1(end.y)}L${R1(bx+nx*bw)} ${R1(by+ny*bw)}L${R1(bx-nx*bw)} ${R1(by-ny*bw)}Z" fill="${c}"/>`; }
  if(o.showSteps){ const p=at(S,Math.min(2.5,S.len*0.35)), bx=p.x-p.ty*2.6*k, by=p.y+p.tx*2.6*k, cr=o.rot?` transform="rotate(${-o.rot})"`:'';
    b+=`<g transform="translate(${R1(bx)} ${R1(by)})"><circle r="${R1(1.4*k)}" fill="${TH().dark?TH().ice:'#fff'}" stroke="${c}" stroke-width="${R1(w*.6)}"/><text${cr} ${FONT} font-size="${R1(1.75*k)}" fill="${c}">${l.step}</text></g>`; }
  if(o.hit) b+=`<path d="${P(S.pts)}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="4.5"/>`;
  return `<g${o.hit?` data-lid="${l.id}"`:''}${o.op!==undefined&&o.op<1?` opacity="${o.op}"`:''}>${b}</g>`;
}
// 🟡 The libero wears a jersey that contrasts with the team's (the rules require it): yellow, orange,
// green or white, whichever is farthest from the team color. In the flat view the libero's circle is
// that color with a ring in the team color, so you still see the team; the 3D view uses the same color.
const VB_LIB=['#facc15','#f97316','#22c55e','#f8fafc'];
export function vbLibero(t){ const c=teamColor(t), rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)), a=rgb(/^#[0-9a-f]{6}$/i.test(c)?c:'#1d4ed8');
  let best=VB_LIB[0], bd=-1; for(const x of VB_LIB){ const b=rgb(x), d=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]); if(d>bd){ bd=d; best=x; } } return best; }
export function objMarkup(o,x,y,opt={}){
  const k=opt.k||G.settings.size, cr=opt.rot?` transform="rotate(${-opt.rot})"`:'';
  const ring=r=>opt.sel?`<circle r="${R1(r)}" fill="none" stroke="#f59e0b" stroke-width="${R1(.5*k)}" stroke-dasharray="${R1(1.2*k)} ${R1(.7*k)}"/>`:'';
  const id=opt.noId?'':` data-oid="${o.id}"`;
  if(isGoal(o.type)){ const g=GOAL[o.type];
    let s=goalInner(o.type)+`<rect x="-1.6" y="${R1(-g.h-1.2)}" width="3.2" height="${R1(2*g.h+2.4)}" fill="#000" fill-opacity="0"/>`;
    if(opt.sel) s+=`<rect x="-2" y="${R1(-g.h-1.6)}" width="4" height="${R1(2*g.h+3.2)}" rx="1" fill="none" stroke="#f59e0b" stroke-width=".45" stroke-dasharray="1.2 .7"/>`;
    return `<g${id} transform="translate(${R1(x)} ${R1(y)}) rotate(${o.rot||0})">${s}</g>`;
  }
  let s='', rr=2.2*k;
  if(o.type==='player'){ const c=o.color||(o.role==='L'?vbLibero(o.team):teamColor(o.team)), lab=innerLabel(o), rs=rosterOf(o), nm=rs&&rs.name&&(G.settings.labelMode==='name'||G.settings.labelMode==='jerseyName')?firstName(rs.name):'';
    s=`<circle r="${R1(rr)}" fill="${c}" stroke="#fff" stroke-width="${R1(.45*k)}"/><circle r="${R1(rr+.3*k)}" fill="none" stroke="#0f172a" stroke-opacity=".5" stroke-width="${R1(.2*k)}"/>${o.role==='L'&&!o.color?`<circle r="${R1(rr+.75*k)}" fill="none" stroke="${teamColor(o.team)}" stroke-width="${R1(.6*k)}"/>`:''}<text${cr} ${FONT} font-size="${R1((lab.length>3?1.25:lab.length>2?1.6:2)*k)}" fill="${textOn(c)}">${esc(lab)}</text>`+ring(rr+1.2*k)+(nm?`<g${cr}><text y="${R1(rr+2.4*k)}" font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle" font-size="${R1(2*k)}" fill="#0f172a" stroke="#fff" stroke-width="${R1(.55*k)}" paint-order="stroke" stroke-linejoin="round">${esc(nm)}</text></g>`:''); }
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
  // A coach box (a platform to hit or toss from) seen from above.
  else if(o.type==='box'){ rr=3*k; const c=o.color||'#64748b'; s=`<g${cr}><rect x="${R1(-2.4*k)}" y="${R1(-2.4*k)}" width="${R1(4.8*k)}" height="${R1(4.8*k)}" rx="${R1(.4*k)}" fill="${c}" fill-opacity=".85" stroke="#0f172a" stroke-opacity=".6" stroke-width="${R1(.25*k)}"/><path d="M${R1(-2.4*k)} ${R1(-2.4*k)}L${R1(2.4*k)} ${R1(2.4*k)}M${R1(2.4*k)} ${R1(-2.4*k)}L${R1(-2.4*k)} ${R1(2.4*k)}" stroke="#fff" stroke-opacity=".4" stroke-width="${R1(.2*k)}"/></g>`+ring(rr+.6*k); }
  // A target mat (where passes or serves should land), about 1.5 × 1 m.
  else if(o.type==='mat'){ rr=6*k; const c=o.color||'#facc15'; s=`<g${cr}><rect x="${R1(-6*k)}" y="${R1(-4*k)}" width="${R1(12*k)}" height="${R1(8*k)}" rx="${R1(.6*k)}" fill="${c}" fill-opacity=".55" stroke="${c}" stroke-width="${R1(.4*k)}"/><circle r="${R1(1.8*k)}" fill="none" stroke="#0f172a" stroke-opacity=".5" stroke-width="${R1(.3*k)}"/><circle r="${R1(.5*k)}" fill="#0f172a" fill-opacity=".5"/></g>`+ring(rr); }
  // A block pad (a padded paddle a coach holds up at the net).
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
  const vb={player:'-3 -3 6 6',coach:'-3 -3 6 6',puck:'-2 -2 4 4',pucks:'-4.2 -4.2 8.4 8.4',cone:'-2.6 -2.6 5.2 5.2',disc:'-2.4 -2.4 4.8 4.8',pole:'-2.2 -2.2 4.4 4.4',number:'-3.2 -3.2 6.4 6.4',text:'0 0 1 1'}[type];
  if(type==='number') o.n=G.numDigit;
  if(type==='puck') return '<svg viewBox="-2 -2 4 4">'+ballMarkup(0,0,1.8)+'</svg>';
  if(type==='net') return netIcon(90).replace(' style="width:26px;height:26px"','');
  return `<svg viewBox="${vb}">${objMarkup(o,0,0,{k:1,noId:1,noTheme:1})}</svg>`;
}
export function netIcon(rotDeg){ return `<svg viewBox="-14 -14 28 28" style="width:26px;height:26px"><g transform="rotate(${rotDeg}) scale(.5)">${goalInner()}</g></svg>`; }
