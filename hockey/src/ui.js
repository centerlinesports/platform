// Hockey's own controls and screens for the shared planner core: the nets and the
// resurfacer, the rink style and center ice pickers, the logo and the first help lines.
// The core calls these by name; every sport pack's ui.js exports the same names.
import { G } from '../../shared/planner/g.js';
import { NET_DIRS, netDirOf } from '../../shared/planner/constants.js';
import { saveSettings, surfFit } from '../../shared/planner/data.js';
import { commit, pushUndo } from '../../shared/planner/edit.js';
import { RINK_STYLES, centerInner, netIcon, netInner, objMarkup, rinkMarkup } from './markup.js';
import { colorRowH } from '../../shared/planner/menu.js';
import { renderAll, renderCtx, renderRink, renderTools, segH } from '../../shared/planner/render.js';
import { GEAR, RES_STYLES } from './sport.js';
import { RINKS, applyRink, rinkKey } from './rink.js';
import { animReset } from '../../shared/planner/anim.js';
import { getSel } from '../../shared/planner/state.js';
import { $, esc, toast } from '../../shared/planner/util.js';

/* ================= sport pack: hockey controls ================= */
G.resStyle='classic';
// Context bar for a sport tool with nothing selected; null means "not one of mine".
export function toolCtxH(sel){
  if(G.tool==='resurfacer') return `<span class="clab">Resurfacer</span>`+segH(RES_STYLES,G.resStyle,'resStyle')+`<span class="hint">Tap to place · draw a Skate line from it to drive it</span>`;
  if(G.tool==='gear') return `<span class="clab">Training gear</span>`+segH(GEAR.map(([v,t])=>[v,`<svg viewBox="-3.4 -3.4 6.8 6.8" style="width:22px;height:22px">${objMarkup({type:v},0,0,{k:1,noId:1,noTheme:1})}</svg>${t}`]),G.gearKind,'gearKind')+`<span class="hint">Tap the rink to place · turn it with Transform</span>`;
  if(sel===null&&G.tool==='puck') return `<span class="clab">Puck</span>`+segH([['puck','● Single puck'],['pucks','⁘ Pucks']],G.puckKind,'puckKind')+`<span class="hint">Tap the rink to place</span>`;
  if(G.tool==='net') return `<span class="clab">Net</span>`+segH([['auto','<svg viewBox="-6 -4.2 12 8.4" style="width:38px;height:26px"><g transform="translate(-1 0)">'+netInner()+'</g><g transform="translate(1 0) rotate(180)">'+netInner()+'</g></svg>','Auto: faces center ice'],...NET_DIRS.map(d=>[d[0],netIcon(d[2]),'Opening faces '+d[0]])],G.netDir,'netDir')+`<button class="chip ${G.netMini?'on':''}" data-act="netMini" title="Mini net" style="display:flex;align-items:center;gap:4px">${netIcon(0,true)}Mini</button>`;
  return null; }
// Context bar extras for a selected object: after the player controls, then before Copy.
export function objCtxTopH(o){ return o.type==='resurfacer'?segH(RES_STYLES,o.style||'classic','resStyle'):''; }
export function objCtxEndH(o){ let h='';
    if(o.type==='net') h+=segH(NET_DIRS.map(d=>[d[0],netIcon(d[2]),'Opening faces '+d[0]]),netDirOf(o),'netDir')+`<button class="chip ${o.scale&&o.scale<.8?'on':''}" data-act="netMini" title="Mini net" style="display:flex;align-items:center;gap:4px">${netIcon(0,true)}Mini</button>`;
    if(o.type==='resurfacer') h+=`<button class="btn" data-act="rotL">⟲ Rotate</button><button class="btn" data-act="rotR">⟳ Rotate</button>`;
  return h; }
// A new object of this sport's kind, just placed at p.
export function placeObj(o,p){
  if(o.type==='net'){ o.rot=G.netDir==='auto'?(p.x>100?180:0):NET_DIRS.find(d=>d[0]===G.netDir)[2]; if(G.netMini) o.scale=.55; }
  if(o.type==='resurfacer'){ o.style=G.resStyle; o.rot=0; }
}
// Buttons the core's ACT table does not know.
export const PACK_ACT={
  netDir:b=>{ const s=getSel(); if(s&&s.o&&s.o.type==='net'){ pushUndo(); s.o.rot=NET_DIRS.find(d=>d[0]===b.dataset.v)[2]; commit(); } else { G.netDir=b.dataset.v; renderCtx(); } },
  netMini:()=>{ const s=getSel(); if(s&&s.o&&s.o.type==='net'){ pushUndo(); s.o.scale=(s.o.scale&&s.o.scale<.8)?1:.55; commit(); } else { G.netMini=!G.netMini; renderCtx(); renderTools(); } },
  resStyle:b=>{ const s=getSel(); if(s&&s.o&&s.o.type==='resurfacer'){ pushUndo(); s.o.style=b.dataset.v; commit(); } else { G.resStyle=b.dataset.v; renderTools(); renderCtx(); } },
  rotL:()=>{ const s=getSel(); if(s&&s.o&&(s.o.type==='net'||s.o.type==='resurfacer')){ pushUndo(); s.o.rot=((s.o.rot||0)-45+360)%360; commit(); } },
  rotR:()=>{ const s=getSel(); if(s&&s.o&&(s.o.type==='net'||s.o.type==='resurfacer')){ pushUndo(); s.o.rot=((s.o.rot||0)+45)%360; commit(); } },
  // Settings → Look → Rink size: NHL or International (per device). The open drill stretches
  // to the new rink now; every other drill does when it is next drawn (rink.js).
  hkRink:b=>{ if(!RINKS[b.dataset.v]||b.dataset.v===rinkKey()) return; animReset(true); G.settings.rink=b.dataset.v; saveSettings(); applyRink(); surfFit(G.drill); G.zoom=null; renderAll();
    const t=$('#rinkTiles'); if(t) t.innerHTML=rinkTilesH(); toast(RINKS[b.dataset.v].long+' rink'); },
};
// Settings changes from older versions of this app, before the core checks the values.
export function migrateSettings(){ if(!RINKS[G.settings.rink]) G.settings.rink='nhl'; applyRink(); }
// Help → How to use: the lines about placing things, players and lines.
export const HELP_TOP=`<li><b>Place:</b> pick Player, Coach, Puck, Pucks, Cone or Net, then tap the rink. Drag anything to move it.</li>
  <li><b>Players:</b> choose F, W, C, D or G and the team before placing. Numbers (F1, F2…) are added for you; change them with − / +.</li>
  <li><b>Lines:</b> pick Skate, Backward, With puck, Pass or Shot. Drag to draw a curve, or tap points and press Finish (or tap the last point again). Starting on a player links the line to that player.</li>
  <li><b>Edit a line:</b> Select, tap the line, then drag its dots, or change its type, color, step or stop.</li>
  <li><b>Animate:</b> give lines step numbers. Everything in step 1 moves together, then step 2, and so on. A pass or shot moves the puck that sits at the start of the line. Press Play, or Step ▸ for one step at a time.</li>`;
// Settings → Look: the rink styles, then the rink size as a full-width row. The row comes last so
// 🟢 Rookie's "first three tiles" rule (level.js) still counts tiles only.
export function rinkTilesH(){ const cur=G.settings.rinkStyle||'classic', rk=rinkKey(), H=RINKS[rk].H; let h='';
  for(const [k,v] of Object.entries(RINK_STYLES)){ G.themeOverride=k; h+=`<button class="rtile ${k===cur?'on':''}" data-act="rinkStyle" data-v="${k}"><svg viewBox="${v.benches?`-4 -10 208 ${Math.round(H+21)}`:`-4 -4 208 ${Math.round(H+8)}`}" style="background:${v.bg}">${rinkMarkup('t'+k,true)}</svg>${esc(v.name.replace(' (print-friendly)',''))}</button>`; }
  G.themeOverride=null;
  h+=`<div class="hkrk"><span>Rink size</span><div class="pbseg">${Object.entries(RINKS).map(([k,r])=>`<button class="${k===rk?'on':''}" data-act="hkRink" data-v="${k}" aria-pressed="${k===rk}">${esc(r.long)}</button>`).join('')}</div><small>International ice is 13 ft wider. Drills stretch to fit the rink you pick, so every drill works on both.</small></div>`;
  return h; }
const hkCss=document.createElement('style'); hkCss.textContent=`.hkrk{grid-column:1/-1;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px;font-size:14px;font-weight:600}
.hkrk .pbseg{display:flex;gap:4px;flex-wrap:wrap}.hkrk .pbseg button{border:1.5px solid var(--line,#e2e8f0);background:#fff;border-radius:9px;padding:6px 10px;font:inherit;font-size:13.5px;color:inherit;min-height:36px}
.hkrk .pbseg button.on{border-color:#2563eb;background:#eff6ff;color:#1e3a8a}.hkrk small{flex-basis:100%;font-weight:400;font-size:12.5px;opacity:.75}`; document.head.append(hkCss);
export function centerTilesH(){ const cur=G.settings.center.type||'none';
  const items=[['none','None'],['crest','Round crest'],['shield','Shield'],['star','Star badge'],['sticks','Sticks & ribbon'],['image','My image']];
  return items.map(([k,l])=>{ let g=k==='none'?'':centerInner(k,'tile'+k); if(k==='image'&&!g) g='<text y="3" font-size="10" text-anchor="middle" fill="#94a3b8" font-family="Helvetica">＋</text>';
    return `<button class="rtile ${k===cur?'on':''}" data-act="centerType" data-v="${k}"><svg viewBox="-16 -16 32 32" style="background:#f8fbff"><circle r="15" fill="none" stroke="#0033a0" stroke-width=".4"/><line x1="0" y1="-16" x2="0" y2="16" stroke="#c8102e" stroke-width="1"/>${g}</svg>${l}</button>`; }).join(''); }
export function renderCenterBox(){ const box=$('#centerBox'); if(!box) return; const c=G.settings.center; let h='';
  if(c.type==='crest'||c.type==='star'||c.type==='sticks') h=`<label class="fld">Team name<input id="cText" maxlength="18" placeholder="${esc(G.settings.teams.A.name)}" value="${esc(c.text)}"></label>`;
  else if(c.type==='shield') h=`<label class="fld">Initials (up to 3)<input id="cInit" maxlength="3" placeholder="${esc((G.settings.teams.A.name||'').split(/\s+/).map(w=>w[0]).join('').toUpperCase().slice(0,3))}" value="${esc(c.initials)}"></label>`;
  else if(c.type==='image') h=`<div class="row" style="justify-content:flex-start;align-items:center">${c.image?`<img src="${c.image}" alt="" style="width:64px;height:64px;object-fit:contain;border:1px solid #e2e8f0;border-radius:10px;background:#f8fbff">`:''}<button class="btn" data-act="pickLogo">${c.image?'Change image…':'Choose image…'}</button>${c.image?'<button class="btn danger" data-act="removeLogo">Remove</button>':''}</div><p class="note">PNG with a clear background looks best. The image is resized and saved on this device only. Use a logo you have permission to use.</p>`;
  if(c.type&&c.type!=='none'&&c.type!=='image') h+=colorRowH('c1','Main color',c.c1,true)+colorRowH('c2','Accent color',c.c2||'#0f172a',false);
  box.innerHTML=h;
  const upd=()=>{ $('#centerTiles').innerHTML=centerTilesH(); saveSettings(); renderRink(); };
  const t=$('#cText'); if(t) t.addEventListener('input',()=>{ c.text=t.value; upd(); });
  const i=$('#cInit'); if(i) i.addEventListener('input',()=>{ c.initials=i.value; upd(); });
  box.querySelectorAll('input[type=color]').forEach(inp=>inp.addEventListener('input',()=>{ c[inp.dataset.k]=inp.value; upd(); inp.closest('.palette').querySelectorAll('.sw').forEach(x=>x.classList.remove('on')); inp.parentElement.classList.add('on'); inp.parentElement.style.background=inp.value; }));
  box.querySelectorAll('input[type=color]').forEach(inp=>inp.addEventListener('change',()=>renderCenterBox()));
}
export function logoSVG(dark,h){
  const n=dark?'#FFFFFF':'#0B1F3A', ice=dark?'#9FD3F0':'#4FA8D8', F='font-family="Barlow Condensed,\'Arial Narrow\',\'Helvetica Neue\',Arial,sans-serif"', T=w=>`textLength="${w}" lengthAdjust="spacingAndGlyphs"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 140" height="${h}" width="${Math.round(h*380/140)}" role="img" aria-label="Center Line Sports"><text x="176" y="78" text-anchor="end" ${T(168)} ${F} font-weight="800" font-size="74" fill="${n}">CENTER</text><rect x="186" y="8" width="9" height="78" fill="#C8102E"/><text x="205" y="78" ${T(150)} ${F} font-weight="800" font-size="74" fill="${n}">LINE</text><line x1="30" y1="104" x2="112" y2="104" stroke="${ice}" stroke-width="2"/><line x1="270" y1="104" x2="352" y2="104" stroke="${ice}" stroke-width="2"/><text x="190.5" y="114" text-anchor="middle" ${T(132)} ${F} font-size="30" font-weight="600" fill="${ice}">S P O R T S</text></svg>`;
}
