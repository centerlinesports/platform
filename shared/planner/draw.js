// Drawing every sport shares: a whole drill as one SVG, line icons, toolbar icons, station names.
// The rink or field itself, and the players and gear on it, are drawn by the sport pack's markup.js.
import { G } from './g.js';
import { surfFit } from './data.js';
import { TH, getView, ghostMarkup, lineMarkup, objMarkup, rinkMarkup, stationMarkup } from 'sport/markup.js';
import { KIND, ORDER, VIEWS } from 'sport/sport.js';
import { maxStep } from './state.js';
import { R1, clockAt, esc, offsetMin } from './util.js';

/* ================= shared drawing ================= */
export const stnName=(d,i)=>(d.stations&&d.stations.names[i])||'Station '+(i+1);
export const stnCoach=(d,i)=>(d.stations&&d.stations.coaches&&d.stations.coaches[i])||'';
export const stnFocus=(d,i)=>(d.stations&&d.stations.focus&&d.stations.focus[i])||'';
// Where the stations go. On the full surface each pack gives its own split (FULL = the pack's
// STN_REGIONS, e.g. hockey's three zones at the blue lines). On a half or end view the stations
// split what is on screen: 2 = top and bottom (or left and right on a wide view), 3 = strips,
// 4 = quarters. Returns the regions {x,y,w,h} and the dividing lines [x1,y1,x2,y2].
export function stnLayout(d,FULL){ const n=d.stations.n, SH=Math.max(...FULL[2].map(r=>r[1]+r[3])), v=VIEWS[d.view];
  let R; if(!v||d.view==='full'||v.w>=190) R=FULL[n].map(([x,y,w,h])=>({x,y,w,h}));
  else { const x=Math.max(0,v.x), w=Math.min(200,v.x+v.w)-x, h=SH;
    if(n===4) R=[[0,0],[1,0],[0,1],[1,1]].map(([i,j])=>({x:x+i*w/2,y:j*h/2,w:w/2,h:h/2}));
    else if(n===2&&w<1.3*h) R=[0,1].map(j=>({x,y:j*h/2,w,h:h/2}));
    else R=[...Array(n)].map((_,i)=>({x:x+i*w/n,y:0,w:w/n,h})); }
  const L=[], key=new Set(), add=l=>{ const k=l.map(R1).join(); if(!key.has(k)){ key.add(k); L.push(l); } }, X1=Math.max(...R.map(r=>r.x+r.w)), Y1=Math.max(...R.map(r=>r.y+r.h)), X0=Math.min(...R.map(r=>r.x));
  for(const r of R){ if(r.x+r.w<X1-.5) add([r.x+r.w,r.y,r.x+r.w,r.y+r.h]); if(r.y+r.h<Y1-.5) add([X0,r.y+r.h,X1,r.y+r.h]); }
  return {R,L}; }
// Which group is at each station in rotation r (0-based): group g starts at station g and moves
// up one station each rotation. With more groups than stations, groups share; with fewer, some
// stations are empty that rotation. Returns, per station, the list of group numbers (1-based).
export function stnGroupsAt(d,r,nGroups){ const n=d.stations.n, gs=nGroups||n, out=[...Array(n)].map(()=>[]); for(let g=0;g<gs;g++) out[(g+r)%n].push(g+1); return out; }
// The rotation chart: one row per rotation, with its clock time when the plan has a start time.
export function stnChart(p,d){ const st=d.stations, n=st.n; if(!n) return null; const i=p?p.drills.indexOf(d):-1, gs=(p&&p.groups&&p.groups.length)||n;
  return {gs,rows:[...Array(n)].map((_,r)=>({r,t:p&&p.startTime&&i>=0?clockAt(p.startTime,offsetMin(p,i)+r*st.every):'',min:r*st.every,at:[...Array(gs)].map((_,g)=>(g+r)%n)}))}; }
// The rotation chart under the stations: one row per rotation (with its clock time when the plan has
// a start time), one column per group, each cell the station that group is at.
export function stnChartH(p,d,cls='stnc',numOnly){ const c=stnChart(p,d); if(!c) return ''; const st=d.stations;
  return `<table class="${cls}"><thead><tr><th>${p&&p.startTime?'Time':'Rotation'}</th>${[...Array(c.gs)].map((_,g)=>`<th>Group ${g+1}</th>`).join('')}</tr></thead><tbody>${c.rows.map(r=>`<tr><td class="stt">${r.t||'Rot. '+(r.r+1)}<small>${r.t?'':` · ${r.min}′`}</small></td>${r.at.map(s=>`<td><b>${s+1}</b>${numOnly?'':' '+esc(stnName(d,s))}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
// The stations drawn on the surface: purple dashed dividers and a numbered name tag in each.
// k scales the tags for bigger fields; grp (Run practice) adds a gold chip saying which group is there now.
export function stnMarkup(d,r,FULL,k=1,grp){ const st=d.stations; if(!st||!st.n||!FULL[st.n]) return ''; const {R,L}=stnLayout(d,FULL); let s='<g class="stn">';
  for(const [x1,y1,x2,y2] of L) s+=`<line x1="${R1(x1)}" y1="${R1(y1)}" x2="${R1(x2)}" y2="${R1(y2)}" stroke="#7c3aed" stroke-width="${R1(.7*k)}" stroke-dasharray="${R1(2.4*k)} ${R1(1.6*k)}" opacity=".8"/>`;
  const top=Math.min(...R.map(q=>q.y)), fs=2.3*k, th=4*k;
  R.forEach((q,i)=>{ const t=`${i+1} · ${stnName(d,i)}`, fw=Math.max(8*k,Math.min(q.w-6*k,t.length*fs*.63+3*k)), up=q.y<=top+.5, cx=q.x+q.w/2, cy=q.y+(up?8*k:q.h-8*k);
    const tt=t.length*fs*.63+3*k>fw?t.slice(0,Math.max(4,Math.floor((fw-3*k)/(fs*.63))-1))+'…':t;
    const g=grp&&grp[i]&&grp[i].length?grp[i].map(x=>'Group '+x).join(' + '):'', gw=g.length*fs*.6+4*k, gy=up?th+.6*k:-(th+.6*k);
    s+=`<g transform="translate(${R1(cx)} ${R1(cy)})${r?` rotate(${-r})`:''}"><rect x="${R1(-fw/2)}" y="${R1(-th/2)}" width="${R1(fw)}" height="${R1(th)}" rx="${R1(th/2)}" fill="#7c3aed" opacity=".9"/><text font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" font-size="${R1(fs)}" fill="#fff" text-anchor="middle" dy="${R1(fs*.35)}">${esc(tt)}</text>`+
      (g?`<g class="stng" transform="translate(0 ${R1(gy)})"><rect x="${R1(-gw/2)}" y="${R1(-th/2)}" width="${R1(gw)}" height="${R1(th)}" rx="${R1(th/2)}" fill="#f59e0b" stroke="#fff" stroke-width="${R1(.3*k)}"/><text font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="800" font-size="${R1(fs)}" fill="#111" text-anchor="middle" dy="${R1(fs*.35)}">${esc(g)}</text></g>`:'')+'</g>'; });
  return s+'</g>'; }
// Glow behind the player who has the puck (or ball) while the drill plays.
export function hlMarkup(rr,k){ return `<circle class="hl" r="${R1(rr+1.9*k)}" fill="#facc15" fill-opacity=".45" stroke="#eab308" stroke-width="${R1(.55*k)}"/>`; }
export function drillSVG(d,sfx,px,styleKey,fr){
  surfFit(d); // onto the surface size picked now (data.js)
  const saveD=G.drill, saveT=G.themeOverride; G.drill=d; if(styleKey) G.themeOverride=styleKey; const b=getView(d.view);
  const show=G.settings.showSteps&&maxStep()>1;
  const objs=[...d.objects].sort((a,c)=>ORDER[a.type]-ORDER[c.type]);
  const s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x} ${b.y} ${b.w} ${b.h}"${px?` width="${Math.round(b.w*px)}" height="${Math.round(b.h*px)}"`:''}><defs><clipPath id="vc${sfx}"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"/></clipPath></defs><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${TH().dark||TH().arena?TH().bg:'#fff'}"/><g clip-path="url(#vc${sfx})">${rinkMarkup(sfx,d.nets!==false)}${stationMarkup(d)}${d.lines.map(l=>lineMarkup(l,{showSteps:show})).join('')}${objs.map(o=>{ const q=(fr&&fr.pos[o.id])||o; return objMarkup(o,q.x,q.y,{noId:1,heading:q.rot}); }).join('')}${fr?fr.ghosts.map(ghostMarkup).join(''):''}</g></svg>`;
  G.drill=saveD; G.themeOverride=saveT; return s;
}
export const ICONPTS=[{x:1.5,y:5},{x:22,y:5}];
// Two-part lines (KIND[k].bend: one-timer, rebound) get a bent icon so both parts show.
export const ICONBEND=[{x:1.5,y:8.5},{x:11,y:2},{x:22,y:6}];
export const iconPts=kind=>KIND[kind]&&KIND[kind].bend?ICONBEND:ICONPTS;
export const lineIcon=(kind,color)=>`<svg viewBox="0 0 24 10">${lineMarkup({kind,color,points:iconPts(kind),stop:false},{w:.9})}</svg>`;
export const SVGI={
  copy:'<svg viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="2" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/></svg>',
  paste:'<svg viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="2" stroke-linejoin="round"><rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1" fill="#fff"/><path d="M9 12h6M9 16h4"/></svg>',
  text:'<svg viewBox="0 0 24 24"><path d="M5 5h14v3M12 5v14M9 19h6" fill="none" stroke="#334155" stroke-width="2.2" stroke-linecap="round"/></svg>',
  paint:'<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 100 18c1.4 0 2-1 2-2 0-1.4-1.3-1.6-1.3-2.8 0-1 .8-1.7 1.8-1.7H17a4 4 0 004-4C21 6.5 17 3 12 3z" fill="#fde68a" stroke="#334155" stroke-width="1.4"/><circle cx="7.5" cy="11" r="1.6" fill="#dc2626"/><circle cx="10" cy="7" r="1.6" fill="#2563eb"/><circle cx="15" cy="7.5" r="1.6" fill="#16a34a"/></svg>',
  xform:'<svg viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 11-2.3-5.7"/><path d="M20 4v5h-5"/><rect x="9" y="9" width="6" height="6" rx="1"/></svg>',
  select:'<svg viewBox="0 0 24 24"><path d="M6 3l13 8.5-6 1.2-3.2 5.6z" fill="#334155"/></svg>',
  undo:'<svg viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/></svg>',
  redo:'<svg viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/></svg>',
  trash:'<svg viewBox="0 0 24 24" fill="none" stroke="#b91c1c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
};
