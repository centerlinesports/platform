// SVG markup for the lacrosse field, players, gear and lines.
import { G } from '../../shared/planner/g.js';
import { FONT } from '../../shared/planner/constants.js';
import { hlMarkup, stnMarkup } from '../../shared/planner/draw.js';
import { at, lineGeom } from '../../shared/planner/geometry.js';
import { CY, FIELDS, FL, FW, GL, GOAL, LAX, VIEWS, YD, isGoal } from './sport.js';
import { firstName, innerLabel, playerLabel, rosterOf, teamColor } from '../../shared/planner/state.js';
import { R1, esc, textOn } from '../../shared/planner/util.js';

/* ================= drawing markup ================= */
// A lacrosse goal seen from above, drawn with its mouth on x=0 and the net toward -x: the orange
// frame (posts and the base that runs back to a point) and the net inside it. A pug goal is smaller.
export function goalInner(t){ const g=GOAL[t]||GOAL.net, h=g.h, d=g.d, mini=t==='minigoal';
  let m=''; for(let i=1;i<4;i++){ const x=-d*i/4, yy=R1(h*(1-i/4)); m+=`M${R1(x)} ${-yy}V${yy}`; }
  return `<path d="M0 ${-h}L${-d} 0L0 ${h}Z" fill="#fff" fill-opacity=".5" stroke="${mini?'#334155':'#ea580c'}" stroke-width="${mini?.25:.35}" stroke-linejoin="round"/><path d="${m}" stroke="#94a3b8" stroke-width=".1"/><line x1="0" y1="${-h}" x2="0" y2="${h}" stroke="#7c2d12" stroke-width="${mini?.7:.95}" stroke-linecap="round"/><line x1="0" y1="${-h}" x2="0" y2="${h}" stroke="${mini?'#cbd5e1':'#f97316'}" stroke-width="${mini?.4:.6}" stroke-linecap="round"/>`; }
export function netInner(){ return goalInner('net'); }
// Field styles (Settings → Look). Each has a name for menus and an outside colour (bg).
export const FIELD_STYLES=Object.fromEntries(Object.entries(FIELDS).map(([k,v])=>[k,{...v,name:v.label,arena:true}]));
G.themeOverride=null; G.marksOverride=null;
export const SURFACE_STYLES=FIELD_STYLES; // the name the shared core uses
export const TH=()=>FIELD_STYLES[G.themeOverride||G.settings.field]||FIELD_STYLES.stripes;
export const marks=()=>G.marksOverride||G.settings.marks||'boys';
export const inkFix=c=>{ const T=TH(); return (T.ink&&(c==='#111827'||c==='#111'))?T.ink:c; };
// A lacrosse ball seen from above: a small white rubber ball.
export function ballMarkup(x,y,r){ return `<circle cx="${R1(x)}" cy="${R1(y)}" r="${R1(r)}" fill="#f8fafc" stroke="#334155" stroke-width="${R1(Math.max(.15,r*.16))}"/><circle cx="${R1(x-r*.32)}" cy="${R1(y-r*.32)}" r="${R1(r*.28)}" fill="#fff"/>`; }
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
// The field: 10-yard mowing stripes, the midfield line, the goals 15 yards in from each end line,
// and the boys' and/or girls' markings (Settings → Look → Markings; marks()).
// Boys: center X, wing lines, restraining lines 20 yards in front of each goal, 9 ft crease.
// Girls: center circle and draw line, restraining lines 30 yards out, 8.5 ft crease, 8-meter arc
// with its hash marks and the 12-meter fan. With Both, the girls' lines are dashed.
export function rinkMarkup(sfx,nets,r=0){
  const F=TH(), LC=F.ln, mk=marks(), boys=mk!=='girls', girls=mk!=='boys', w=.3, E=FL-GL, H=R1(FW);
  const ln=(sw=w,dash)=>`fill="none" stroke="${LC}" stroke-width="${sw}"${dash?' stroke-dasharray="1.6 1"':''}`, gd=mk==='both';
  let s=`<rect x="-10" y="-10" width="${FL+20}" height="${R1(FW+20)}" fill="${F.bg}"/>`;
  if(F.st) for(let i=0;i<11;i+=2) s+=`<rect x="${R1(i*10*YD)}" y="0" width="${R1(10*YD)}" height="${H}" fill="${F.st.c}"/>`;
  // Blueprint: a faint 5-yard drafting grid under the lines.
  if(F.grid){ let g=''; for(let yd=0;yd<=110;yd+=5) g+=`M${R1(yd*YD)} 0V${H}`; for(let yd=0;yd<=60;yd+=5) g+=`M0 ${R1(yd*YD)}H${FL}`; s+=`<path d="${g}" stroke="${LC}" stroke-width=".12" opacity=".25"/>`; }
  if(F.chalk) s+=`<defs><filter id="chalk${sfx}" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -0.8 1.2"/><feComposite in="SourceGraphic" operator="in"/></filter></defs>`;
  s+=`<g${F.lo?` opacity="${F.lo}"`:''}${F.chalk?` filter="url(#chalk${sfx})"`:''}>`;
  s+=`<rect x="0" y="0" width="${FL}" height="${H}" ${ln(.7)}/><line x1="100" y1="0" x2="100" y2="${H}" ${ln()}/>`;
  // goal lines (between the posts) and the crease circles
  const gl=x=>`<line x1="${R1(x)}" y1="${R1(CY-GOAL.net.h)}" x2="${R1(x)}" y2="${R1(CY+GOAL.net.h)}" ${ln(.4)}/>`;
  s+=gl(GL)+gl(E);
  for(const x of [GL,E]){
    if(boys) s+=`<circle cx="${R1(x)}" cy="${R1(CY)}" r="${LAX.creaseB}" ${ln(.4)}/>`;
    if(girls&&!boys) s+=`<circle cx="${R1(x)}" cy="${R1(CY)}" r="${LAX.creaseG}" ${ln(.4)}/>`; }
  if(boys){
    // restraining lines, wing lines, the center X and the substitution area on the top sideline
    for(const x of [LAX.restrainB,FL-LAX.restrainB]) s+=`<line x1="${R1(x)}" y1="0" x2="${R1(x)}" y2="${H}" ${ln()}/>`;
    for(const y of [CY-LAX.wing,CY+LAX.wing]) s+=`<line x1="${R1(100-LAX.wingHalf)}" y1="${R1(y)}" x2="${R1(100+LAX.wingHalf)}" y2="${R1(y)}" ${ln()}/>`;
    const c=1.1; s+=`<path d="M${R1(100-c)} ${R1(CY-c)}L${R1(100+c)} ${R1(CY+c)}M${R1(100+c)} ${R1(CY-c)}L${R1(100-c)} ${R1(CY+c)}" ${ln(.35)}/>`;
    const sb=R1(10*YD); s+=`<path d="M${R1(100-sb)} 0V-3M${R1(100+sb)} 0V-3" ${ln()}/>`; }
  if(girls){
    for(const x of [LAX.restrainG,FL-LAX.restrainG]) s+=`<line x1="${R1(x)}" y1="0" x2="${R1(x)}" y2="${H}" ${ln(w,gd)}/>`;
    s+=`<circle cx="100" cy="${R1(CY)}" r="${LAX.circleG}" ${ln(w,gd)}/><line x1="100" y1="${R1(CY-LAX.drawG)}" x2="100" y2="${R1(CY+LAX.drawG)}" ${ln(.5)}/>`;
    // 8-meter arc and 12-meter fan in front of each goal, from goal line extended to goal line extended
    for(const [x,dir] of [[GL,1],[E,-1]]){
      const arc=rad=>`<path d="M${R1(x)} ${R1(CY-rad)}A${rad} ${rad} 0 0 ${dir>0?1:0} ${R1(x)} ${R1(CY+rad)}" ${ln(w,gd)}/>`;
      s+=arc(LAX.arc8)+arc(LAX.fan12);
      // hash marks on the 8-meter arc
      for(const a of [-60,-30,0,30,60]){ const t=a*Math.PI/180, cx=x+dir*LAX.arc8*Math.cos(t), cy=CY+LAX.arc8*Math.sin(t), tx=dir*Math.cos(t), ty=Math.sin(t);
        s+=`<line x1="${R1(cx-tx*.9)}" y1="${R1(cy-ty*.9)}" x2="${R1(cx+tx*.9)}" y2="${R1(cy+ty*.9)}" ${ln(.4)}/>`; } } }
  s+='</g>';
  s+=centerMark(sfx,r);
  if(nets) s+=`<g transform="translate(${GL} ${R1(CY)})">${goalInner('net')}</g><g transform="translate(${R1(E)} ${R1(CY)}) rotate(180)">${goalInner('net')}</g>`;
  return s;
}
const H2=R1(FW/2);
export const STN_REGIONS={2:[[0,0,100,FW],[100,0,100,FW]],3:[[0,0,66.67,FW],[66.67,0,66.66,FW],[133.33,0,66.67,FW]],4:[[0,0,100,H2],[100,0,100,H2],[0,H2,100,H2],[100,H2,100,H2]]};
// The stations (split the field and rotate groups) are drawn by the core; STN_REGIONS is the full-surface split.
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
  // Lacrosse diagrams: a solid arrow for a run or cut, a wavy line for cradling, a wavy line with a
  // double arrowhead for a dodge, a line to an open circle for a ground ball, a T for a pick,
  // dots for a backpedal, dashes for a pass and a double line for a shot.
  const wave=()=>{ const per=w*5+1.2; return P(off(d=>amp*Math.sin(2*Math.PI*d/per)*Math.max(0,Math.min(1,d/1.2,(bodyEnd-d)/1.2)),0.2)); };
  const head=(bw,back=0)=>{ const ex=end.x-ux*back, ey=end.y-uy*back, bx=ex-ux*ah, by=ey-uy*ah; return `<path d="M${R1(ex)} ${R1(ey)}L${R1(bx+nx*bw)} ${R1(by+ny*bw)}L${R1(bx-nx*bw)} ${R1(by-ny*bw)}Z" fill="${c}"/>`; };
  if(l.kind==='back') b+=`<path d="${P(off(()=>0,0.5))}" ${st(w)} stroke-dasharray="0 ${R1(w*2.3)}"/>`;
  else if(l.kind==='carry'||l.kind==='dodge') b+=`<path d="${wave()}" ${st(w)}/>`;
  else if(l.kind==='pass') b+=`<path d="${P(off(()=>0,0.5))}" ${st(w,'butt')} stroke-dasharray="${R1(w*3.2)} ${R1(w*2.4)}"/>`;
  else if(l.kind==='shot'){ const g=w*0.95; b+=`<path d="${P(off(()=>g,0.5))}" ${st(w*0.75)}/><path d="${P(off(()=>-g,0.5))}" ${st(w*0.75)}/>`; }
  else if(l.kind==='pick'||l.kind==='ground') b+=`<path d="${P(S.pts)}" ${st(w)}/>`;
  else b+=`<path d="${P(off(()=>0,0.5))}" ${st(w)}/>`;
  if(l.end==='screen'||l.kind==='pick'){ const h=aw*2.2; b+=`<path d="M${R1(end.x+nx*h)} ${R1(end.y+ny*h)}L${R1(end.x-nx*h)} ${R1(end.y-ny*h)}" ${st(w*(l.kind==='pick'?1.6:2.2),'butt')}/>`; }
  else if(l.kind==='ground'){ const r=aw*1.25; b+=`<circle cx="${R1(end.x-ux*r)}" cy="${R1(end.y-uy*r)}" r="${R1(r)}" fill="${TH().dark?TH().ice:'#fff'}" fill-opacity=".9" stroke="${c}" stroke-width="${R1(w)}"/>`; }
  else if(l.stop){ for(const dd of [0,w*1.8]){ const qx=end.x-ux*dd, qy=end.y-uy*dd, h=aw*1.4; b+=`<path d="M${R1(qx+nx*h)} ${R1(qy+ny*h)}L${R1(qx-nx*h)} ${R1(qy-ny*h)}" ${st(w)}/>`; } }
  else { if(l.end==='pivot'){ const r=aw*1.5, cx=end.x-ux*(ah+r)+nx*r, cy=end.y-uy*(ah+r)+ny*r; b+=`<circle cx="${R1(cx)}" cy="${R1(cy)}" r="${R1(r)}" fill="none" stroke="${c}" stroke-width="${R1(w)}"/>`; }
    b+=head(l.kind==='shot'?aw*1.35:aw); if(l.kind==='dodge') b+=head(aw,ah*.75); }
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
  let s='', rr=2.4*k;
  if(o.type==='player'){ const c=o.color||teamColor(o.team), lab=innerLabel(o), rs=rosterOf(o), nm=rs&&rs.name&&(G.settings.labelMode==='name'||G.settings.labelMode==='jerseyName')?firstName(rs.name):'';
    s=`<circle r="${R1(rr)}" fill="${c}" stroke="#fff" stroke-width="${R1(.45*k)}"/><circle r="${R1(rr+.3*k)}" fill="none" stroke="#0f172a" stroke-opacity=".5" stroke-width="${R1(.2*k)}"/><text${cr} ${FONT} font-size="${R1((lab.length>3?1.25:lab.length>2?1.6:2)*k)}" fill="${textOn(c)}">${esc(lab)}</text>`+ring(rr+1.2*k)+(nm?`<g${cr}><text y="${R1(rr+2.4*k)}" font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle" font-size="${R1(2*k)}" fill="#0f172a" stroke="#fff" stroke-width="${R1(.55*k)}" paint-order="stroke" stroke-linejoin="round">${esc(nm)}</text></g>`:''); }
  else if(o.type==='coach'){ const lab=playerLabel(o);
    s=`<rect x="${R1(-rr)}" y="${R1(-rr)}" width="${R1(2*rr)}" height="${R1(2*rr)}" rx="${R1(.9*k)}" fill="${o.color||'#334155'}" stroke="#fff" stroke-width="${R1(.45*k)}"/><text${cr} ${FONT} font-size="${R1((lab.length>2?1.35:1.6)*k)}" fill="${textOn(o.color||'#334155')}">${esc(lab)}</text>`+ring(rr*1.42+.8*k); }
  else if(o.type==='puck'){ rr=1.1*k; s=ballMarkup(0,0,rr)+ring(rr+1.1*k); }
  else if(o.type==='pucks'){ rr=3*k; s=`<circle r="${R1(rr)}" fill="#000" fill-opacity="0"/>`; for(const [a,b] of [[0,0],[1.8,.5],[-1.7,.7],[.5,1.9],[-.7,-1.8],[1.4,-1.4],[-1.8,-1]]) s+=ballMarkup(a*k*.8,b*k*.8,.75*k); s+=ring(rr+1*k); }
  else if(o.type==='disc'){ rr=1.4*k; const c=o.color||'#facc15'; s=`<circle r="${R1(rr)}" fill="${c}" stroke="#0f172a" stroke-opacity=".45" stroke-width="${R1(.2*k)}"/><circle r="${R1(.45*k)}" fill="#fff" fill-opacity=".55" stroke="#0f172a" stroke-opacity=".35" stroke-width="${R1(.12*k)}"/>`+ring(rr+1*k); }
  else if(o.type==='pole'){ rr=1.2*k; s=`<circle r="${R1(rr)}" fill="#fff" stroke="#334155" stroke-width="${R1(.25*k)}"/><circle r="${R1(.6*k)}" fill="${o.color||'#ef4444'}"/>`+ring(rr+1*k); }
  else if(o.type==='cone'){ rr=2*k; s=`<g${cr}><path d="M0 ${R1(-2*k)}L${R1(1.7*k)} ${R1(1.6*k)}L${R1(-1.7*k)} ${R1(1.6*k)}Z" fill="${o.color||'#f97316'}" stroke="#0f172a" stroke-opacity=".45" stroke-width="${R1(.22*k)}" stroke-linejoin="round"/><path d="M${R1(-.85*k)} ${R1(-.1*k)}H${R1(.85*k)}" stroke="#fff" stroke-width="${R1(.45*k)}"/></g>`+ring(rr+1*k); }
  else if(o.type==='hurdle'){ rr=3.4*k; const c=o.color||'#f97316'; s=`<rect x="${R1(-3*k)}" y="${R1(-1.2*k)}" width="${R1(6*k)}" height="${R1(2.4*k)}" fill="#000" fill-opacity="0"/><path d="M${R1(-2.8*k)} ${R1(-1*k)}V${R1(1*k)}M${R1(2.8*k)} ${R1(-1*k)}V${R1(1*k)}" stroke="#334155" stroke-width="${R1(.45*k)}" stroke-linecap="round"/><path d="M${R1(-2.8*k)} 0H${R1(2.8*k)}" stroke="${c}" stroke-width="${R1(.7*k)}" stroke-linecap="round"/>`+ring(rr); }
  else if(o.type==='ladder'){ rr=6.6*k; const c=o.color||'#facc15'; let r=''; for(let i=-2;i<=3;i++) r+=`M${R1((i*2.4-1.2)*k)} ${R1(-1.3*k)}V${R1(1.3*k)}`; s=`<rect x="${R1(-6*k)}" y="${R1(-1.3*k)}" width="${R1(12*k)}" height="${R1(2.6*k)}" fill="#000" fill-opacity="0"/><path d="M${R1(-6*k)} ${R1(-1.3*k)}H${R1(6*k)}M${R1(-6*k)} ${R1(1.3*k)}H${R1(6*k)}" stroke="#334155" stroke-width="${R1(.25*k)}"/><path d="${r}" stroke="${c}" stroke-width="${R1(.45*k)}"/>`+ring(rr); }
  // Stand-up defender dummy (seen from above: a padded round body with a stick held across).
  else if(o.type==='dummy'){ rr=1.9*k; const c=o.color||'#1d4ed8'; s=`<g${cr}><path d="M${R1(-3*k)} ${R1(-1.2*k)}L${R1(3*k)} ${R1(-1.9*k)}" stroke="#334155" stroke-width="${R1(.35*k)}" stroke-linecap="round"/></g><circle r="${R1(1.6*k)}" fill="${c}" stroke="#0f172a" stroke-opacity=".55" stroke-width="${R1(.2*k)}"/><circle r="${R1(1*k)}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="${R1(.25*k)}"/>`+ring(rr+.6*k); }
  // Rebounder (bounce-back net) seen from above: a framed net on legs, facing +y.
  else if(o.type==='rebounder'){ rr=3.6*k; const c=o.color||'#334155'; let m=''; for(let i=-2;i<=2;i++) m+=`M${R1(i*1.1*k)} ${R1(-.9*k)}V${R1(.9*k)}`;
    s=`<rect x="${R1(-3.2*k)}" y="${R1(-1.4*k)}" width="${R1(6.4*k)}" height="${R1(2.8*k)}" fill="#000" fill-opacity="0"/><rect x="${R1(-3*k)}" y="${R1(-.9*k)}" width="${R1(6*k)}" height="${R1(1.8*k)}" rx="${R1(.3*k)}" fill="#fff" fill-opacity=".55" stroke="${c}" stroke-width="${R1(.4*k)}"/><path d="${m}" stroke="#94a3b8" stroke-width="${R1(.12*k)}"/><path d="M${R1(-2.6*k)} ${R1(.9*k)}l${R1(-.6*k)} ${R1(.9*k)}M${R1(2.6*k)} ${R1(.9*k)}l${R1(.6*k)} ${R1(.9*k)}" stroke="${c}" stroke-width="${R1(.3*k)}" stroke-linecap="round"/>`+ring(rr); }
  else if(o.type==='number'){ rr=2.3*k; const c=o.color||'#0f172a'; s=`<circle r="${R1(rr)}" fill="${c}" stroke="#fff" stroke-width="${R1(.4*k)}"/><text${cr} ${FONT} font-size="${R1(2.9*k)}" fill="${textOn(c)}">${o.n??1}</text>`+ring(rr+1*k); }
  else if(o.type==='text'){ const fs=o.size||3, t=o.text||'Text', tw=Math.max(2,t.length*fs*.56);
    s=`<rect x="${R1(-tw/2-.7)}" y="${R1(-fs*.75)}" width="${R1(tw+1.4)}" height="${R1(fs*1.5)}" fill="#000" fill-opacity="0"/>`+(opt.sel?`<rect x="${R1(-tw/2-1)}" y="${R1(-fs*.85)}" width="${R1(tw+2)}" height="${R1(fs*1.7)}" rx=".6" fill="none" stroke="#f59e0b" stroke-width=".4" stroke-dasharray="1.2 .7"/>`:'')+`<text${cr} font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle" dy=".35em" font-size="${R1(fs)}" fill="${inkFix(o.color||'#111827')}">${esc(t)}</text>`; }
  if(opt.hl&&(o.type==='player'||o.type==='coach')) s=hlMarkup(o.type==='coach'?rr*1.42:rr,k)+s;
  const xf=(o.rot?` rotate(${R1(o.rot)})`:'')+(o.scale&&o.scale!==1?` scale(${R1(o.scale)})`:'');
  return `<g${id} transform="translate(${R1(x)} ${R1(y)})${xf}">${s}</g>`;
}
export function ghostMarkup(g){ const k=G.settings.size; return g.puck?`<g opacity=".85">${ballMarkup(g.x,g.y,1.1*k)}</g>`:`<circle cx="${R1(g.x)}" cy="${R1(g.y)}" r="${R1(2*k)}" fill="none" stroke="#475569" stroke-width=".4" stroke-dasharray="1 .7"/>`; }
export function objIcon(type){
  const o={type,role:G.playerRole,team:G.team,num:0,rot:0};
  if(type==='gear') return `<svg viewBox="-6.8 -6.8 13.6 13.6">${objMarkup({type:G.gearKind},0,0,{k:1,noId:1,noTheme:1})}</svg>`;
  const vb={player:'-3.2 -3.2 6.4 6.4',coach:'-3.2 -3.2 6.4 6.4',puck:'-1.6 -1.6 3.2 3.2',pucks:'-3.4 -3.4 6.8 6.8',cone:'-2.6 -2.6 5.2 5.2',disc:'-2.4 -2.4 4.8 4.8',pole:'-2.2 -2.2 4.4 4.4',net:'-3 -8 4 16',minigoal:'-3.4 -4 4.6 8',number:'-3.2 -3.2 6.4 6.4',text:'0 0 1 1'}[type];
  if(type==='number') o.n=G.numDigit;
  if(type==='puck') return '<svg viewBox="-3.6 -3.6 7.2 7.2">'+objMarkup({type:'pucks'},0,0,{k:1,noId:1,noTheme:1})+'</svg>';
  if(type==='net') return netIcon(180,G.netMini).replace(' style="width:26px;height:26px"','');
  return `<svg viewBox="${vb}">${objMarkup(o,0,0,{k:1,noId:1,noTheme:1})}</svg>`;
}
export function netIcon(rotDeg,mini){ const g=GOAL[mini?'minigoal':'net']; return `<svg viewBox="-8 -8 16 16" style="width:26px;height:26px"><g transform="rotate(${rotDeg}) translate(${R1(g.d/2)} 0) scale(${mini?2.2:1.6})">${goalInner(mini?'minigoal':'net')}</g></svg>`; }
