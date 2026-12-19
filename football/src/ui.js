// Football's own controls and screens for the shared planner core: goalposts,
// the field style and center logo pickers, the logo and the first help lines.
// The core calls these by name; every sport pack's ui.js exports the same names.
import { G } from '../../shared/planner/g.js';
import { NET_DIRS, netDirOf } from '../../shared/planner/constants.js';
import { saveSettings } from '../../shared/planner/data.js';
import { commit, pushUndo } from '../../shared/planner/edit.js';
import { FIELD_STYLES, ballMarkup, centerInner, netIcon, netInner, objMarkup, rinkMarkup } from './markup.js';
import { colorRowH } from '../../shared/planner/menu.js';
import { renderCtx, renderRink, renderTools, segH } from '../../shared/planner/render.js';
import { FW, GEAR, isGoal } from './sport.js';
import { getSel } from '../../shared/planner/state.js';
import { $, R1, esc } from '../../shared/planner/util.js';

/* ================= sport pack: football controls ================= */
// Context bar for a sport tool with nothing selected; null means "not one of mine".
export function toolCtxH(sel){
  if(G.tool==='gear') return `<span class="clab">Training gear</span>`+segH(GEAR.map(([v,t])=>[v,`<svg viewBox="-6.8 -6.8 13.6 13.6" style="width:22px;height:22px">${objMarkup({type:v},0,0,{k:1,noId:1,noTheme:1})}</svg>${t}`]),G.gearKind,'gearKind')+`<span class="hint">Tap the field to place · turn it with Transform</span>`;
  if(sel===null&&G.tool==='puck') return `<span class="clab">Ball</span>`+segH([['puck','🏈 Single ball'],['pucks','⁘ Bag of balls']],G.puckKind,'puckKind')+`<span class="hint">Tap the field to place</span>`;
  if(G.tool==='net') return `<span class="clab">Goalpost</span>`+segH([['auto','<svg viewBox="-6 -8 12 16" style="width:26px;height:26px"><g transform="translate(-1.5 0)">'+netInner()+'</g><g transform="translate(1.5 0) rotate(180)">'+netInner()+'</g></svg>','Auto: faces the middle'],...NET_DIRS.map(d=>[d[0],netIcon(d[2]),'Kicks go '+d[0]])],G.netDir,'netDir')+`<span class="hint">For kicking drills; the field already has one at each end</span>`;
  return null; }
// Context bar extras for a selected object: after the player controls, then before Copy.
export function objCtxTopH(){ return ''; }
export function objCtxEndH(o){ return isGoal(o.type)?segH(NET_DIRS.map(d=>[d[0],netIcon(d[2]),'Kicks go '+d[0]]),netDirOf(o),'netDir')+`<button class="btn" data-act="rotL">⟲ Rotate</button><button class="btn" data-act="rotR">⟳ Rotate</button>`:''; }
// A new object of this sport's kind, just placed at p.
export function placeObj(o,p){
  if(o.type==='net'){ o.rot=G.netDir==='auto'?(p.x>100?180:0):NET_DIRS.find(d=>d[0]===G.netDir)[2]; }
}
// Buttons the core's ACT table does not know.
export const PACK_ACT={
  netDir:b=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.rot=NET_DIRS.find(d=>d[0]===b.dataset.v)[2]; commit(); } else { G.netDir=b.dataset.v; renderCtx(); } },
  rotL:()=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.rot=((s.o.rot||0)-45+360)%360; commit(); } },
  rotR:()=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.rot=((s.o.rot||0)+45)%360; commit(); } },
};
// Settings changes from older versions of this app, before the core checks the values.
export function migrateSettings(){
  if(G.settings.printWhite){ G.settings.printStyle='white'; } delete G.settings.printWhite;
  if(!['none','crest','shield','image'].includes(G.settings.center.type)) G.settings.center.type='none';
}
// Help → How to use: the lines about placing things, players and lines.
export const HELP_TOP=`<li><b>Place:</b> pick Player, Coach, Ball, Cone, Marker, Pole, Training gear (dummy, bag, sled, ladder, hurdle) or Goalpost, then tap the field. Drag anything to move it.</li>
  <li><b>Players:</b> choose a position (QB, RB, WR, TE, OL, C, DL, LB, CB, S, K, P…) and the team (Offense or Defense) before placing. Numbers (WR1, WR2…) are added for you; change them with − / +.</li>
  <li><b>Lines:</b> pick Route, Backpedal, Ball carrier, Motion, Block, Pass or Kick. Drag to draw a curve, or tap points and press Finish (or tap the last point again). Starting on a player links the line to that player.</li>
  <li><b>Edit a line:</b> Select, tap the line, then drag its dots, or change its type, color, step, end, delay or speed.</li>
  <li><b>Animate:</b> give lines step numbers. Everything in step 1 moves together, then step 2, and so on. A pass or kick moves the ball that sits at the start of the line (a snap or handoff is a short pass). Press Play, or Step ▸ for one step at a time.</li>`;
export function rinkTilesH(){ const cur=G.settings.field||'stripes'; let h='';
  for(const [k,v] of Object.entries(FIELD_STYLES)){ G.themeOverride=k; h+=`<button class="rtile ${k===cur?'on':''}" data-act="rinkStyle" data-v="${k}"><svg viewBox="-6 -6 212 ${R1(FW+12)}" style="background:${v.bg}">${rinkMarkup('t'+k,true)}</svg>${esc(v.name.replace(/ \(.*\)$/,''))}</button>`; }
  G.themeOverride=null; return h; }
export function centerTilesH(){ const cur=G.settings.center.type||'none';
  const items=[['none','None'],['crest','Round crest'],['shield','Shield'],['image','My image']];
  return items.map(([k,l])=>{ let g=k==='none'?'':centerInner(k,'tile'+k); if(k==='image'&&!g) g='<text y="3" font-size="10" text-anchor="middle" fill="#94a3b8" font-family="Helvetica">＋</text>';
    return `<button class="rtile ${k===cur?'on':''}" data-act="centerType" data-v="${k}"><svg viewBox="-16 -16 32 32" style="background:#4e9a4e"><line x1="0" y1="-16" x2="0" y2="16" stroke="#fff" stroke-width=".5"/><line x1="-8.3" y1="-16" x2="-8.3" y2="16" stroke="#fff" stroke-width=".4"/><line x1="8.3" y1="-16" x2="8.3" y2="16" stroke="#fff" stroke-width=".4"/>${g}</svg>${l}</button>`; }).join(''); }
export function renderCenterBox(){ const box=$('#centerBox'); if(!box) return; const c=G.settings.center; let h='';
  if(c.type==='crest') h=`<label class="fld">Team name<input id="cText" maxlength="18" placeholder="${esc(G.settings.teams.A.name)}" value="${esc(c.text)}"></label>`;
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
  const n=dark?'#FFFFFF':'#4a2c12', F='font-family="-apple-system,\'Helvetica Neue\',Arial,sans-serif"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" height="${h}" width="${Math.round(h*400/120)}" role="img" aria-label="Football Playbook"><g transform="translate(60 60) rotate(-35)">${ballMarkup(0,0,46)}</g><text x="122" y="58" ${F} font-weight="800" font-size="44" fill="${n}">FOOTBALL</text><text x="123" y="92" ${F} font-weight="600" font-size="18" letter-spacing="1.5" fill="${n}" opacity=".8">PLAYBOOK &amp; PRACTICE</text></svg>`;
}
