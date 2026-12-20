// SVG markup for the baseball diamond, players, gear and lines.
import { G } from '../../shared/planner/g.js';
import { FONT } from '../../shared/planner/constants.js';
import { hlMarkup, stnMarkup } from '../../shared/planner/draw.js';
import { at, lineGeom } from '../../shared/planner/geometry.js';
import { BASE, DIAMONDS, FIELDS, FL, FW, GOAL, HP, SPORT, U, VIEWS, isGoal } from './sport.js';
import { firstName, innerLabel, playerLabel, rosterOf, teamColor } from '../../shared/planner/state.js';
import { R1, esc, textOn } from '../../shared/planner/util.js';

/* ================= drawing markup ================= */
// An L-screen (a pitcher's protective screen) or a hitting net seen from above, drawn facing +x:
// the frame across, the net, and the legs running back. A hitting net has a pocket behind it.
export function goalInner(t){ const g=GOAL[t]||GOAL.net, h=g.h, d=g.d, net=t==='minigoal';
  let m=''; for(let i=-2;i<=2;i++) m+=`M${R1(-.25)} ${R1(i*h/2.6)}h.5`;
  const pocket=net?`<path d="M0 ${-h}Q${R1(-d*1.6)} 0 0 ${h}" fill="#fff" fill-opacity=".45" stroke="#64748b" stroke-width=".18"/>`:`<path d="M0 ${R1(-h*.15)}H${R1(-d*.55)}V${-h}" fill="none" stroke="#334155" stroke-width=".22"/>`;
  return pocket+`<path d="M0 ${-h}L${-d} ${R1(-h-.4)}M0 ${h}L${-d} ${R1(h+.4)}" stroke="#334155" stroke-width=".3" stroke-linecap="round"/><line x1="0" y1="${-h}" x2="0" y2="${h}" stroke="#0f172a" stroke-width=".95" stroke-linecap="round"/><line x1="0" y1="${-h}" x2="0" y2="${h}" stroke="${net?'#94a3b8':'#e2e8f0'}" stroke-width=".5" stroke-linecap="round"/><path d="${m}" stroke="#64748b" stroke-width=".12"/>`; }
export function netInner(){ return goalInner('net'); }
// Field styles (Settings → Look). Each has a name for menus and an outside colour (bg).
export const FIELD_STYLES=Object.fromEntries(Object.entries(FIELDS).map(([k,v])=>[k,{...v,name:v.label,arena:true}]));
G.themeOverride=null; G.diamondOverride=null;
export const SURFACE_STYLES=FIELD_STYLES; // the name the shared core uses
export const TH=()=>FIELD_STYLES[G.themeOverride||G.settings.field]||FIELD_STYLES.stripes;
export const diamondKey=()=>{ const k=G.diamondOverride||G.settings.diamond; return DIAMONDS[k]?k:'ll'; };
export const inkFix=c=>{ const T=TH(); return (T.ink&&(c==='#111827'||c==='#111'))?T.ink:c; };
// A baseball seen from above: white with two red stitch curves.
export function ballMarkup(x,y,r){ const X=R1(x), Y=R1(y), q=R1(r*.62);
  return `<circle cx="${X}" cy="${Y}" r="${R1(r)}" fill="#fafaf9" stroke="#57534e" stroke-width="${R1(Math.max(.12,r*.14))}"/><path d="M${R1(x-q)} ${R1(y-r*.78)}Q${R1(x-r*.2)} ${Y} ${R1(x-q)} ${R1(y+r*.78)}M${R1(x+q)} ${R1(y-r*.78)}Q${R1(x+r*.2)} ${Y} ${R1(x+q)} ${R1(y+r*.78)}" fill="none" stroke="#dc2626" stroke-width="${R1(Math.max(.1,r*.16))}"/>`; }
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
  const cs=SPORT.centerSpot; return `<g transform="translate(${cs.x} ${cs.y})${r?` rotate(${-r})`:''} scale(1.35)" opacity=".92">${g}</g>`;
}

/* ---------------- the diamond ---------------- */
// Where things are for the field size in Settings → Look → Field size (diamondKey()). The infield
// is always BASE units from base to base; s is units per foot at this size.
const P=(x,y)=>`${R1(x)} ${R1(y)}`, S2=Math.SQRT1_2;
export const BASES={home:{x:HP.x,y:HP.y},first:{x:HP.x+BASE*S2,y:HP.y-BASE*S2},second:{x:HP.x,y:HP.y-2*BASE*S2},third:{x:HP.x-BASE*S2,y:HP.y-BASE*S2}};
export function fieldGeom(key){ const D=DIAMONDS[key||diamondKey()], s=BASE/D.base;
  const line=Math.min(139,D.line*s), cf=Math.min(168,D.cf*s), mound=D.mound*s;
  // fence distance at angle a (radians from straight out to center field, ±π/4 at the poles)
  const fence=a=>line+(cf-line)*Math.cos(2*a), pt=(a,r)=>({x:HP.x+r*Math.sin(a),y:HP.y-r*Math.cos(a)});
  const foul=Math.max(14,Math.min(24,D.back*s));
  return {D,s,line,cf,mound,fence,pt,foul,rubber:{x:HP.x,y:HP.y-mound},grass:D.grass*s,track:Math.max(2.4,D.track*s)}; }
// The fence (or the warning track's inner edge, in by `inset`) from the left-field pole to the right.
function fencePath(g,inset=0){ let d=''; for(let i=0;i<=36;i++){ const a=-Math.PI/4+i*Math.PI/72, p=g.pt(a,g.fence(a)-inset); d+=(i?'L':'M')+P(p.x,p.y); } return d; }
// The playing area: fair territory to the fence plus the foul ground along the lines and behind home.
function areaPath(g){ const f=g.foul, n3={x:-S2,y:S2}, n1={x:S2,y:S2}, L=g.pt(-Math.PI/4,g.line), R=g.pt(Math.PI/4,g.line);
  return fencePath(g)+`L${P(R.x+n1.x*f,R.y+n1.y*f)}L${P(HP.x+n1.x*f,HP.y+n1.y*f)}A${R1(f)} ${R1(f)} 0 0 1 ${P(HP.x+n3.x*f,HP.y+n3.y*f)}L${P(L.x+n3.x*f,L.y+n3.y*f)}Z`; }
// The field: grass (with mowing stripes), the stands outside, the warning track, the infield dirt
// (an arc around the rubber, the base paths, the cut-outs at the bases and home, the mound), the
// infield grass, the foul lines out to the poles, batter's, catcher's and coach's boxes, the on-deck
// circles, the running lane, the dugouts, the fence with its distances and the foul poles. With
// nets on (a drill's "Bases on the field") the bases, home plate and the rubber are drawn too.
// Softball has an all-dirt infield and a pitching circle instead of a mound.
export function rinkMarkup(sfx,nets,r=0){
  const F=TH(), LC=F.ln, key=diamondKey(), g=fieldGeom(key), D=g.D, sb=!!D.circle, w=.3, B=BASES;
  const ln=(sw=w)=>`fill="none" stroke="${LC}" stroke-width="${sw}"`, dirt=F.dirt, edge=dirt?'':` ${ln(.22)}`;
  const area=areaPath(g);
  let s=`<rect x="-10" y="-10" width="${FL+20}" height="${FW+20}" fill="${F.bg}"/>`;
  s+=`<defs><clipPath id="bsa${sfx}"><path d="${area}"/></clipPath>${F.chalk?`<filter id="chalk${sfx}" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -0.8 1.2"/><feComposite in="SourceGraphic" operator="in"/></filter>`:''}</defs>`;
  // mowing stripes, crossed along the two foul lines, only inside the playing area
  if(F.st){ let m=''; for(let i=-12;i<12;i+=2) m+=`<rect x="${R1(HP.x+i*10)}" y="-120" width="10" height="440" transform="rotate(45 ${HP.x} ${HP.y})"/>`;
    s+=`<g clip-path="url(#bsa${sfx})" fill="${F.st.c}" opacity=".9">${m}</g>`; }
  // the stands and everything out of play
  if(F.out) s+=`<path d="M-10 -10H${FL+10}V${FW+10}H-10Z${area}" fill="${F.out}" fill-rule="evenodd"/>`;
  if(F.grid){ let q=''; for(let x=0;x<=FL;x+=10) q+=`M${x} 0V${FW}`; for(let y=0;y<=FW;y+=10) q+=`M0 ${y}H${FL}`; s+=`<path d="${q}" stroke="${LC}" stroke-width=".12" opacity=".25"/>`; }
  s+=`<g${F.lo?` opacity="${F.lo}"`:''}${F.chalk?` filter="url(#chalk${sfx})"`:''}>`;
  // warning track: a band inside the fence
  const L=g.pt(-Math.PI/4,g.line), R=g.pt(Math.PI/4,g.line);
  const tr=fencePath(g)+'L'+[...Array(37).keys()].reverse().map(i=>{ const a=-Math.PI/4+i*Math.PI/72, p=g.pt(a,g.fence(a)-g.track); return P(p.x,p.y); }).join('L')+'Z';
  s+=dirt?`<path d="${tr}" fill="${dirt}" opacity=".9"/>`:`<path d="${fencePath(g,g.track)}" ${ln(.18)} stroke-dasharray="1.2 1"/>`;
  // infield dirt: home to the arc on each foul line, the arc (centred on the rubber) round the back
  const Rg=g.grass, m=g.mound, t=(Math.SQRT2*m+Math.sqrt(Math.max(0,4*Rg*Rg-2*m*m)))/2;
  const a1={x:HP.x+t*S2,y:HP.y-t*S2}, a3={x:HP.x-t*S2,y:HP.y-t*S2};
  const inf=`M${P(HP.x,HP.y)}L${P(a1.x,a1.y)}A${R1(Rg)} ${R1(Rg)} 0 1 0 ${P(a3.x,a3.y)}Z`;
  s+=`<path d="${inf}" fill="${dirt||'none'}"${edge}/>`;
  const fill=c=>dirt?` fill="${c}"`:` fill="none" ${ln(.2)}`;
  const pathW=Math.max(1.6,Math.min(2.6,6*g.s));
  if(dirt) s+=`<path d="M${P(B.third.x,B.third.y)}L${P(HP.x,HP.y)}L${P(B.first.x,B.first.y)}" fill="none" stroke="${dirt}" stroke-width="${R1(pathW)}" stroke-linejoin="round"/>`;
  // infield grass (baseball): the square inside the base paths
  if(!sb){ const e=Math.min(2,3*g.s)*Math.SQRT2, c=[[HP.x,HP.y-e],[B.first.x-e,B.first.y],[B.second.x,B.second.y+e],[B.third.x+e,B.third.y]];
    s+=`<path d="M${c.map(q=>P(q[0],q[1])).join('L')}Z"${dirt?` fill="${F.bg}"`:` ${ln(.2)}`}/>`;
    if(F.st&&dirt) s+=`<path d="M${c.map(q=>P(q[0],q[1])).join('L')}Z" fill="${F.st.c}" opacity=".35"/>`; }
  // dirt circles: home plate, the cut-outs at first and third, the mound
  const hr=Math.max(4.6,Math.min(6.5,13*g.s));
  s+=`<circle cx="${HP.x}" cy="${HP.y}" r="${R1(hr)}"${fill(dirt)}/>`;
  if(!sb) for(const b of [B.first,B.third]) s+=`<circle cx="${R1(b.x+(b.x>HP.x?-1:1)*1.2)}" cy="${R1(b.y-1.2)}" r="${R1(hr*.75)}"${fill(dirt)}/>`;
  const rub=g.rubber;
  if(sb) s+=`<circle cx="${rub.x}" cy="${R1(rub.y)}" r="${R1(D.circle*g.s)}" ${ln(.25)}/>`;
  else s+=`<circle cx="${rub.x}" cy="${R1(rub.y)}" r="${R1(Math.max(2.6,D.moundR*g.s))}"${fill(dirt)}/>`;
  // foul lines to the poles
  s+=`<path d="M${P(L.x,L.y)}L${P(HP.x,HP.y)}L${P(R.x,R.y)}" ${ln(.4)}/>`;
  // batter's boxes (4 × 6 ft) and the catcher's box, in 90 ft feet so they read at every size
  const bx=x0=>`<rect x="${R1(HP.x+x0*U)}" y="${R1(HP.y-3.6*U)}" width="${R1(4*U)}" height="${R1(6*U)}" ${ln(.18)}/>`;
  s+=bx(-5.2)+bx(1.2)+`<path d="M${P(HP.x-1.8*U,HP.y+2.4*U)}V${R1(HP.y+10*U)}H${R1(HP.x+1.8*U)}V${R1(HP.y+2.4*U)}" ${ln(.16)}/>`;
  // coach's boxes behind first and third, in foul ground; the running lane down the first-base line
  const box=(sx)=>{ const o=(along,off)=>({x:HP.x+sx*(along*S2+off*S2),y:HP.y-along*S2+off*S2}); const a=o(BASE*.6,6.5),b=o(BASE*.84,6.5),c=o(BASE*.84,10.5),d=o(BASE*.6,10.5);
    return `<path d="M${P(a.x,a.y)}L${P(d.x,d.y)}L${P(c.x,c.y)}L${P(b.x,b.y)}" ${ln(.16)}/>`; };
  s+=box(1)+box(-1);
  { const o=(along,off)=>({x:HP.x+along*S2+off*S2,y:HP.y-along*S2+off*S2}), a=o(BASE*.5,1.3), b=o(BASE,1.3), c=o(BASE*.5,0);
    s+=`<path d="M${P(c.x,c.y)}L${P(a.x,a.y)}L${P(b.x,b.y)}" ${ln(.16)}/>`; }
  // on-deck circles and dugouts
  for(const sx of [-1,1]){ const q={x:HP.x+sx*g.foul*.72*.94,y:HP.y+g.foul*.72*.34}; s+=`<circle cx="${R1(q.x)}" cy="${R1(q.y)}" r="1.8" ${ln(.16)}/>`;
    const t0=BASE*.22, t1=BASE*.62, o=(along,off)=>({x:HP.x+sx*(along*S2+off*S2),y:HP.y-along*S2+off*S2}), f=g.foul;
    const c=[o(t0,f-.4),o(t1,f-.4),o(t1,f+3.6),o(t0,f+3.6)];
    s+=`<path d="M${c.map(p=>P(p.x,p.y)).join('L')}Z" fill="${dirt?'#334155':'none'}"${dirt?' opacity=".85"':` ${ln(.18)}`}/>`; }
  // the fence and foul poles, with the distances in feet
  s+=`<path d="${fencePath(g)}" fill="none" stroke="${dirt?'#1e3a1e':LC}" stroke-width="${dirt?.9:.5}" stroke-linejoin="round"/>`;
  for(const p of [L,R]) s+=`<circle cx="${R1(p.x)}" cy="${R1(p.y)}" r="1.1" fill="#facc15" stroke="#0f172a" stroke-width=".2"/>`;
  const tc=F.dark?F.ink:dirt?'#f8fafc':LC, lab=(p,t,dy=-2.2)=>`<text x="${R1(p.x)}" y="${R1(p.y+dy)}" font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" font-size="3.2" text-anchor="middle" fill="${tc}" opacity=".85">${t}</text>`;
  const cfp=g.pt(0,g.cf); s+=lab({x:L.x+5,y:L.y-1.5},D.line)+lab({x:R.x-5,y:R.y-1.5},D.line)+lab(cfp,D.cf,cfp.y>8?-2.2:5.4);
  s+='</g>';
  s+=centerMark(sfx,r);
  if(nets){ // the bases, home plate and the pitcher's rubber
    const bag=b=>`<rect x="-.75" y="-.75" width="1.5" height="1.5" fill="#fff" stroke="#57534e" stroke-width=".15" transform="translate(${R1(b.x)} ${R1(b.y)}) rotate(45)"/>`;
    s+=bag({x:B.first.x-.75,y:B.first.y})+bag(B.second)+bag({x:B.third.x+.75,y:B.third.y});
    s+=`<path d="M${P(HP.x-.85,HP.y-.9)}H${R1(HP.x+.85)}V${R1(HP.y-.1)}L${R1(HP.x)} ${R1(HP.y+.8)}L${R1(HP.x-.85)} ${R1(HP.y-.1)}Z" fill="#fff" stroke="#57534e" stroke-width=".15"/>`;
    s+=`<rect x="${R1(rub.x-.9)}" y="${R1(rub.y-.22)}" width="1.8" height=".44" fill="#fff" stroke="#57534e" stroke-width=".1"/>`; }
  return s;
}
// Stations (split the field and rotate groups): left side, right side; infield and the outfield
// corners; or four quarters.
const H2=R1(FW/2);
export const STN_REGIONS={2:[[0,0,100,FW],[100,0,100,FW]],3:[[0,0,66.67,FW],[66.67,0,66.66,FW],[133.33,0,66.67,FW]],4:[[0,0,100,H2],[100,0,100,H2],[0,H2,100,H2],[100,H2,100,H2]]};
export function stationMarkup(d,r=0,grp){ return stnMarkup(d,r,STN_REGIONS,1.2,grp); }
// The views fit the field size in Settings → Look: a Little League field is smaller than a 90 ft one,
// so Full shows its fences and foul ground and nothing past them (VIEWS in sport.js is the biggest).
export function getView(v){ const V=VIEWS[v]||VIEWS.full, g=fieldGeom(), bottom=R1(Math.min(FW,HP.y+g.foul+5));
  if(V===VIEWS.full){ const L=g.pt(-Math.PI/4,g.line), top=Math.min(...[...Array(19).keys()].map(i=>{ const a=-Math.PI/4+i*Math.PI/36; return g.pt(a,g.fence(a)).y; }));
    const x0=Math.max(-4,R1(L.x-(g.foul+3.6)*S2-3)), y0=Math.max(2,R1(top-6)); return {x:x0,y:y0,w:R1(FL-2*x0),h:R1(bottom-y0)}; }
  return {...V,h:R1(bottom-V.y)}; }
export function lineMarkup(l,o={}){
  if(!l.points||l.points.length<2) return '';
  const S=lineGeom(l.points); if(S.len<0.3) return '';
  const k=G.settings.size, w=o.w||0.5*k*(l.width||1), c=o.w?(l.color||'#111827'):inkFix(l.color||'#111827');
  const ah=w*5.2, aw=w*2.4;
  const end=S.pts[S.pts.length-1], pb=at(S,Math.max(0,S.len-Math.max(1,ah)));
  let ux=end.x-pb.x, uy=end.y-pb.y; const ul=Math.hypot(ux,uy)||1; ux/=ul; uy/=ul;
  const nx=-uy, ny=ux;
  const fly=l.kind==='fly', bodyEnd=l.stop||fly?S.len:Math.max(0,S.len-ah*0.8);
  const amp=w*1.7+0.3;
  const Pp=a=>'M'+a.map(q=>R1(q.x)+' '+R1(q.y)).join('L');
  const off=(fn,step,from=0,to=bodyEnd)=>{ const a=[]; for(let d=from;d<to;d+=step){ const p=at(S,d), f=fn(d); a.push({x:p.x-p.ty*f,y:p.y+p.tx*f}); } const p=at(S,to), f=fn(to); a.push({x:p.x-p.ty*f,y:p.y+p.tx*f}); return a; };
  const st=(sw,cap)=>`fill="none" stroke="${c}" stroke-width="${R1(sw)}" stroke-linecap="${cap||'round'}" stroke-linejoin="round"`;
  let b='';
  if(o.sel) b+=`<path d="${Pp(S.pts)}" fill="none" stroke="#fbbf24" stroke-opacity=".55" stroke-width="${R1(w+2.2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Baseball diagrams: a solid arrow for a run, dots for a shuffle (a lead or shuffle step), a wavy
  // line for a fielder running with the ball, a run that ends in a zigzag for a slide, dashes for a
  // throw, short dashes for a pitch, hops for a ground ball, and long dashes to an open circle (where
  // it comes down) for a fly ball.
  const wave=()=>{ const per=w*5+1.2; return Pp(off(d=>amp*Math.sin(2*Math.PI*d/per)*Math.max(0,Math.min(1,d/1.2,(bodyEnd-d)/1.2)),0.2)); };
  const head=(bw,back=0)=>{ const ex=end.x-ux*back, ey=end.y-uy*back, bx=ex-ux*ah, by=ey-uy*ah; return `<path d="M${R1(ex)} ${R1(ey)}L${R1(bx+nx*bw)} ${R1(by+ny*bw)}L${R1(bx-nx*bw)} ${R1(by-ny*bw)}Z" fill="${c}"/>`; };
  if(l.kind==='back') b+=`<path d="${Pp(off(()=>0,0.5))}" ${st(w)} stroke-dasharray="0 ${R1(w*2.3)}"/>`;
  else if(l.kind==='carry') b+=`<path d="${wave()}" ${st(w)}/>`;
  else if(l.kind==='slide'){ const zs=Math.max(0,bodyEnd-Math.min(4,bodyEnd*.4)); b+=`<path d="${Pp(off(()=>0,0.5,0,zs))}" ${st(w)}/><path d="${Pp(off(d=>amp*.9*((Math.floor((d-zs)/(w*2.2+.5))%2)?1:-1),w*1.1+.25,zs))}" ${st(w)}/>`; }
  else if(l.kind==='pass') b+=`<path d="${Pp(off(()=>0,0.5))}" ${st(w,'butt')} stroke-dasharray="${R1(w*3.2)} ${R1(w*2.4)}"/>`;
  else if(l.kind==='pitch') b+=`<path d="${Pp(off(()=>0,0.5))}" ${st(w*.8,'butt')} stroke-dasharray="${R1(w*1.3)} ${R1(w*1.3)}"/>`;
  else if(l.kind==='grounder'){ const per=w*4+1.6; b+=`<path d="${Pp(off(d=>-amp*1.1*Math.abs(Math.sin(Math.PI*d/per))*Math.min(1,(bodyEnd-d)/1.5+.2),0.2))}" ${st(w*.85)}/>`; }
  else if(fly) b+=`<path d="${Pp(off(()=>0,0.5,0,Math.max(0,S.len-aw*1.6)))}" ${st(w,'butt')} stroke-dasharray="${R1(w*5)} ${R1(w*2)}"/>`;
  else b+=`<path d="${Pp(off(()=>0,0.5))}" ${st(w)}/>`;
  if(fly){ const r=aw*1.5; b+=`<circle cx="${R1(end.x-ux*r*.1)}" cy="${R1(end.y-uy*r*.1)}" r="${R1(r)}" fill="${TH().dark?TH().ice:'#fff'}" fill-opacity=".85" stroke="${c}" stroke-width="${R1(w)}"/>`; }
  else if(l.end==='screen'){ const h=aw*2.2; b+=`<path d="M${R1(end.x+nx*h)} ${R1(end.y+ny*h)}L${R1(end.x-nx*h)} ${R1(end.y-ny*h)}" ${st(w*2.2,'butt')}/>`; }
  else if(l.stop){ for(const dd of [0,w*1.8]){ const qx=end.x-ux*dd, qy=end.y-uy*dd, h=aw*1.4; b+=`<path d="M${R1(qx+nx*h)} ${R1(qy+ny*h)}L${R1(qx-nx*h)} ${R1(qy-ny*h)}" ${st(w)}/>`; } }
  else { if(l.end==='pivot'){ const r=aw*1.5, cx=end.x-ux*(ah+r)+nx*r, cy=end.y-uy*(ah+r)+ny*r; b+=`<circle cx="${R1(cx)}" cy="${R1(cy)}" r="${R1(r)}" fill="none" stroke="${c}" stroke-width="${R1(w)}"/>`; }
    b+=head(l.kind==='pitch'?aw*.8:aw); }
  if(o.showSteps){ const p=at(S,Math.min(2.5,S.len*0.35)), bx=p.x-p.ty*2.6*k, by=p.y+p.tx*2.6*k, cr=o.rot?` transform="rotate(${-o.rot})"`:'';
    b+=`<g transform="translate(${R1(bx)} ${R1(by)})"><circle r="${R1(1.4*k)}" fill="${TH().dark?TH().ice:'#fff'}" stroke="${c}" stroke-width="${R1(w*.6)}"/><text${cr} ${FONT} font-size="${R1(1.75*k)}" fill="${c}">${l.step}</text></g>`; }
  if(o.hit) b+=`<path d="${Pp(S.pts)}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="4.5"/>`;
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
  // A loose base (a bag to set out for drills), seen from above.
  else if(o.type==='base'){ rr=1.6*k; s=`<rect x="${R1(-1*k)}" y="${R1(-1*k)}" width="${R1(2*k)}" height="${R1(2*k)}" rx="${R1(.15*k)}" fill="#fff" stroke="#57534e" stroke-width="${R1(.2*k)}" transform="rotate(45)"/>`+ring(rr+1*k); }
  // A batting tee: the rubber base and the stem with its cup.
  else if(o.type==='tee'){ rr=1.8*k; s=`<rect x="${R1(-1.5*k)}" y="${R1(-1.5*k)}" width="${R1(3*k)}" height="${R1(3*k)}" rx="${R1(.5*k)}" fill="#1f2937" stroke="#0f172a" stroke-width="${R1(.15*k)}"/><circle r="${R1(.75*k)}" fill="#111827" stroke="#9ca3af" stroke-width="${R1(.2*k)}"/>`+ring(rr+1*k); }
  else if(o.type==='cone'){ rr=2*k; s=`<g${cr}><path d="M0 ${R1(-2*k)}L${R1(1.7*k)} ${R1(1.6*k)}L${R1(-1.7*k)} ${R1(1.6*k)}Z" fill="${o.color||'#f97316'}" stroke="#0f172a" stroke-opacity=".45" stroke-width="${R1(.22*k)}" stroke-linejoin="round"/><path d="M${R1(-.85*k)} ${R1(-.1*k)}H${R1(.85*k)}" stroke="#fff" stroke-width="${R1(.45*k)}"/></g>`+ring(rr+1*k); }
  else if(o.type==='hurdle'){ rr=3.4*k; const c=o.color||'#f97316'; s=`<rect x="${R1(-3*k)}" y="${R1(-1.2*k)}" width="${R1(6*k)}" height="${R1(2.4*k)}" fill="#000" fill-opacity="0"/><path d="M${R1(-2.8*k)} ${R1(-1*k)}V${R1(1*k)}M${R1(2.8*k)} ${R1(-1*k)}V${R1(1*k)}" stroke="#334155" stroke-width="${R1(.45*k)}" stroke-linecap="round"/><path d="M${R1(-2.8*k)} 0H${R1(2.8*k)}" stroke="${c}" stroke-width="${R1(.7*k)}" stroke-linecap="round"/>`+ring(rr); }
  else if(o.type==='ladder'){ rr=6.6*k; const c=o.color||'#facc15'; let r=''; for(let i=-2;i<=3;i++) r+=`M${R1((i*2.4-1.2)*k)} ${R1(-1.3*k)}V${R1(1.3*k)}`; s=`<rect x="${R1(-6*k)}" y="${R1(-1.3*k)}" width="${R1(12*k)}" height="${R1(2.6*k)}" fill="#000" fill-opacity="0"/><path d="M${R1(-6*k)} ${R1(-1.3*k)}H${R1(6*k)}M${R1(-6*k)} ${R1(1.3*k)}H${R1(6*k)}" stroke="#334155" stroke-width="${R1(.25*k)}"/><path d="${r}" stroke="${c}" stroke-width="${R1(.45*k)}"/>`+ring(rr); }
  // Pitchback (a bounce-back net) seen from above: a framed net on legs, facing +y.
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
  const vb={player:'-3.2 -3.2 6.4 6.4',coach:'-3.2 -3.2 6.4 6.4',puck:'-1.6 -1.6 3.2 3.2',pucks:'-3.4 -3.4 6.8 6.8',cone:'-2.6 -2.6 5.2 5.2',disc:'-2.4 -2.4 4.8 4.8',number:'-3.2 -3.2 6.4 6.4',text:'0 0 1 1'}[type];
  if(type==='number') o.n=G.numDigit;
  if(type==='puck') return '<svg viewBox="-3.6 -3.6 7.2 7.2">'+objMarkup({type:'pucks'},0,0,{k:1,noId:1,noTheme:1})+'</svg>';
  if(type==='net') return netIcon(90,G.netMini).replace(' style="width:26px;height:26px"','');
  return `<svg viewBox="${vb}">${objMarkup(o,0,0,{k:1,noId:1,noTheme:1})}</svg>`;
}
export function netIcon(rotDeg,mini){ const g=GOAL[mini?'minigoal':'net']; return `<svg viewBox="-8 -8 16 16" style="width:26px;height:26px"><g transform="rotate(${rotDeg}) translate(${R1(g.d/2)} 0) scale(1.6)">${goalInner(mini?'minigoal':'net')}</g></svg>`; }
