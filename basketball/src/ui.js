// Basketball's own controls and screens for the shared planner core: hoops, court lines,
// the court style and center logo pickers, the logo and the first help lines.
// The core calls these by name; every sport pack's ui.js exports the same names.
import { G } from '../../shared/planner/g.js';
import { NET_DIRS, netDirOf } from '../../shared/planner/constants.js';
import { saveSettings } from '../../shared/planner/data.js';
import { commit, pushUndo } from '../../shared/planner/edit.js';
import { COURT_STYLES, ballMarkup, centerInner, netIcon, netInner, objMarkup, rinkMarkup } from './markup.js';
import { colorRowH } from '../../shared/planner/menu.js';
import { renderCtx, renderRink, segH } from '../../shared/planner/render.js';
import { COURT_LINES, CW, GEAR, isGoal } from './sport.js';
import { getSel } from '../../shared/planner/state.js';
import { $, R1, esc } from '../../shared/planner/util.js';

/* ================= sport pack: basketball controls ================= */
// Context bar for a sport tool with nothing selected; null means "not one of mine".
export function toolCtxH(sel){
  if(G.tool==='gear') return `<span class="clab">Training gear</span>`+segH(GEAR.map(([v,t])=>[v,`<svg viewBox="-6.8 -6.8 13.6 13.6" style="width:22px;height:22px">${objMarkup({type:v},0,0,{k:1,noId:1,noTheme:1})}</svg>${t}`]),G.gearKind,'gearKind')+`<span class="hint">Tap the court to place · turn it with Transform</span>`;
  if(sel===null&&G.tool==='puck') return `<span class="clab">Ball</span>`+segH([['puck','🏀 Single ball'],['pucks','⁘ Ball rack']],G.puckKind,'puckKind')+`<span class="hint">Tap the court to place</span>`;
  if(G.tool==='net') return `<span class="clab">Hoop</span>`+segH([['auto','<svg viewBox="-6 -8 12 16" style="width:26px;height:26px"><g transform="translate(-1.5 0)">'+netInner()+'</g><g transform="translate(1.5 0) rotate(180)">'+netInner()+'</g></svg>','Auto: faces the middle'],...NET_DIRS.map(d=>[d[0],netIcon(d[2]),'Faces '+d[0]])],G.netDir,'netDir')+`<span class="hint">A side basket or portable hoop; the court already has one at each end</span>`;
  return null; }
// Context bar extras for a selected object (after the player controls, then before Copy): none in basketball.
export function objCtxTopH(){ return ''; }
export function objCtxEndH(o){ return isGoal(o.type)?segH(NET_DIRS.map(d=>[d[0],netIcon(d[2]),'Faces '+d[0]]),netDirOf(o),'netDir')+`<button class="btn" data-act="rotL">⟲ Rotate</button><button class="btn" data-act="rotR">⟳ Rotate</button>`:''; }
// A new object of this sport's kind, just placed at p.
export function placeObj(o,p){
  if(o.type==='net'){ o.rot=G.netDir==='auto'?(p.x>100?180:0):NET_DIRS.find(d=>d[0]===G.netDir)[2]; }
}
// Buttons the core's ACT table does not know.
export const PACK_ACT={
  // Settings → Look → Court lines: high school, college or NBA lines.
  bbLines:b=>{ G.settings.lines=b.dataset.v; saveSettings(); renderRink(); const t=$('#rinkTiles'); if(t) t.innerHTML=rinkTilesH(); },
  netDir:b=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.rot=NET_DIRS.find(d=>d[0]===b.dataset.v)[2]; commit(); } else { G.netDir=b.dataset.v; renderCtx(); } },
  rotL:()=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.rot=((s.o.rot||0)-45+360)%360; commit(); } },
  rotR:()=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.rot=((s.o.rot||0)+45)%360; commit(); } },
};
// Settings changes from older versions of this app, before the core checks the values.
export function migrateSettings(){
  if(G.settings.printWhite){ G.settings.printStyle='white'; } delete G.settings.printWhite;
  if(!['none','crest','shield','image'].includes(G.settings.center.type)) G.settings.center.type='none';
  if(!['hs','college','nba'].includes(G.settings.lines)) G.settings.lines='hs';
}
// Help → How to use: the lines about placing things, players and lines.
export const HELP_TOP=`<li><b>Place:</b> pick Player, Coach, Ball, Cone, Spot, Training gear (chair, rebounder, contact pad, ladder, hurdle) or Hoop, then tap the court. Drag anything to move it.</li>
  <li><b>Players:</b> choose a position (PG, SG, SF, PF, C, or just G and F) and the team (Offense or Defense) before placing. Numbers (G1, G2…) are added for you; change them with − / +.</li>
  <li><b>Lines:</b> pick Cut, Dribble, Slide, Screen, Pass, Handoff or Shot. Drag to draw a curve, or tap points and press Finish (or tap the last point again). Starting on a player links the line to that player.</li>
  <li><b>Edit a line:</b> Select, tap the line, then drag its dots, or change its type, color, step, end, delay or speed.</li>
  <li><b>Animate:</b> give lines step numbers. Everything in step 1 moves together, then step 2, and so on. A pass, handoff or shot moves the ball that sits at the start of the line; a dribble moves the player and the ball together. Press Play, or Step ▸ for one step at a time.</li>`;
// Settings → Look: the court style tiles, then the court lines (high school, college, NBA) as the
// last, full-width item so the first three tiles stay the ones 🟢 Rookie shows (level.js).
export function rinkTilesH(){ const cur=G.settings.court||'wood'; let h='';
  for(const [k,v] of Object.entries(COURT_STYLES)){ G.themeOverride=k; h+=`<button class="rtile ${k===cur?'on':''}" data-act="rinkStyle" data-v="${k}"><svg viewBox="-6 -6 212 ${R1(CW+12)}" style="background:${v.bg}">${rinkMarkup('t'+k,true)}</svg>${esc(v.name.replace(/ \(.*\)$/,''))}</button>`; }
  G.themeOverride=null;
  const ln=G.settings.lines||'hs';
  h+=`<div class="bblines" style="grid-column:1/-1"><div class="mlab">Court lines</div>${segH(Object.entries(COURT_LINES).map(([k,v])=>[k,v.label]),ln,'bbLines')}<p class="note" style="margin:4px 0 0">${ln==='nba'?'NBA: 3-point line 23 ft 9 in (22 ft in the corners), 16 ft lane, restricted area.':ln==='college'?'College: 3-point line 22 ft 1¾ in, 12 ft lane, restricted area.':'High school: 3-point line 19 ft 9 in, 12 ft lane.'}</p></div>`;
  return h; }
export function centerTilesH(){ const cur=G.settings.center.type||'none';
  const items=[['none','None'],['crest','Round crest'],['shield','Shield'],['image','My image']];
  return items.map(([k,l])=>{ let g=k==='none'?'':centerInner(k,'tile'+k); if(k==='image'&&!g) g='<text y="3" font-size="10" text-anchor="middle" fill="#94a3b8" font-family="Helvetica">＋</text>';
    return `<button class="rtile ${k===cur?'on':''}" data-act="centerType" data-v="${k}"><svg viewBox="-16 -16 32 32" style="background:#e8c08a"><line x1="0" y1="-16" x2="0" y2="16" stroke="#fff" stroke-width=".6"/><circle r="12.8" fill="none" stroke="#fff" stroke-width=".6"/>${g}</svg>${l}</button>`; }).join(''); }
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
  const n=dark?'#FFFFFF':'#7c2d12', F='font-family="-apple-system,\'Helvetica Neue\',Arial,sans-serif"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" height="${h}" width="${Math.round(h*400/120)}" role="img" aria-label="Basketball Plans"><g transform="translate(58 60) rotate(-20)">${ballMarkup(0,0,44)}</g><text x="118" y="58" ${F} font-weight="800" font-size="40" fill="${n}">BASKETBALL</text><text x="119" y="92" ${F} font-weight="600" font-size="17" letter-spacing="1.5" fill="${n}" opacity=".8">PRACTICE &amp; PLAYBOOK</text></svg>`;
}
