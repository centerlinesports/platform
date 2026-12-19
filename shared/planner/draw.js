// Drawing every sport shares: a whole drill as one SVG, line icons, toolbar icons, station names.
// The rink or field itself, and the players and gear on it, are drawn by the sport pack's markup.js.
import { G } from './g.js';
import { TH, getView, ghostMarkup, lineMarkup, objMarkup, rinkMarkup, stationMarkup } from 'sport/markup.js';
import { KIND, ORDER } from 'sport/sport.js';
import { maxStep } from './state.js';
import { R1 } from './util.js';

/* ================= shared drawing ================= */
export const stnName=(d,i)=>(d.stations&&d.stations.names[i])||'Station '+(i+1);
// Glow behind the player who has the puck (or ball) while the drill plays.
export function hlMarkup(rr,k){ return `<circle class="hl" r="${R1(rr+1.9*k)}" fill="#facc15" fill-opacity=".45" stroke="#eab308" stroke-width="${R1(.55*k)}"/>`; }
export function drillSVG(d,sfx,px,styleKey,fr){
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
