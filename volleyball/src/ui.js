// Volleyball's own controls and screens for the shared planner core: portable nets, court lines,
// the court style and center logo pickers, the logo and the first help lines.
// The core calls these by name; every sport pack's ui.js exports the same names.
import { G } from '../../shared/planner/g.js';
import { saveSettings } from '../../shared/planner/data.js';
import { commit, pushUndo } from '../../shared/planner/edit.js';
import { COURT_STYLES, ballMarkup, centerInner, netIcon, objMarkup, rinkMarkup } from './markup.js';
import { colorRowH } from '../../shared/planner/menu.js';
import { renderCtx, renderRink, segH } from '../../shared/planner/render.js';
import { COURT_LINES, FW, GEAR, isGoal } from './sport.js';
import { getSel } from '../../shared/planner/state.js';
import { $, R1, esc } from '../../shared/planner/util.js';

/* ================= sport pack: volleyball controls ================= */
// Context bar for a sport tool with nothing selected; null means "not one of mine".
export function toolCtxH(sel){
  if(G.tool==='gear') return `<span class="clab">Training gear</span>`+segH(GEAR.map(([v,t])=>[v,`<svg viewBox="-6.8 -6.8 13.6 13.6" style="width:22px;height:22px">${objMarkup({type:v},0,0,{k:1,noId:1,noTheme:1})}</svg>${t}`]),G.gearKind,'gearKind')+`<span class="hint">Tap the court to place · turn it with Transform</span>`;
  if(sel===null&&G.tool==='puck') return `<span class="clab">Ball</span>`+segH([['puck','🏐 Single ball'],['pucks','⁘ Ball cart']],G.puckKind,'puckKind')+`<span class="hint">Tap the court to place</span>`;
  if(G.tool==='net') return `<span class="clab">Net</span>`+segH([['across',netIcon(0),'Across the court'],['along',netIcon(90),'Along the court']],G.vbNetDir||'across','vbNetDir')+`<span class="hint">A portable net for side games; the court already has its net</span>`;
  return null; }
// Context bar extras for a selected object (after the player controls, then before Copy).
export function objCtxTopH(){ return ''; }
export function objCtxEndH(o){ return isGoal(o.type)?`<button class="btn" data-act="rotL">⟲ Rotate</button><button class="btn" data-act="rotR">⟳ Rotate</button>`:''; }
// A new object of this sport's kind, just placed at p: a net goes across the court (like the
// main net) unless Along is picked.
export function placeObj(o,p){
  if(o.type==='net'){ o.rot=G.vbNetDir==='along'?90:0; }
}
// Buttons the core's ACT table does not know.
export const PACK_ACT={
  // Settings → Look → Court: indoor (18 × 9 m) or beach (16 × 8 m) lines.
  vbLines:b=>{ G.settings.lines=b.dataset.v; saveSettings(); renderRink(); const t=$('#rinkTiles'); if(t) t.innerHTML=rinkTilesH(); },
  vbNetDir:b=>{ G.vbNetDir=b.dataset.v; renderCtx(); },
  rotL:()=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.rot=((s.o.rot||0)-45+360)%360; commit(); } },
  rotR:()=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.rot=((s.o.rot||0)+45)%360; commit(); } },
};
// Settings changes from older versions of this app, before the core checks the values.
export function migrateSettings(){
  if(G.settings.printWhite){ G.settings.printStyle='white'; } delete G.settings.printWhite;
  if(!['none','crest','shield','image'].includes(G.settings.center.type)) G.settings.center.type='none';
  if(!COURT_LINES[G.settings.lines]) G.settings.lines='indoor';
}
// Help → How to use: the lines about placing things, players and lines.
export const HELP_TOP=`<li><b>Place:</b> pick Player, Coach, Ball, Cone, Spot, Training gear (coach box, target mat, block pad, ladder, hurdle) or Net, then tap the court. Drag anything to move it.</li>
  <li><b>Players:</b> choose a position (S, OH, MB, OPP, L, DS) and the team (Our team or Opponent) before placing. Numbers (OH1, OH2…) are added for you; change them with − / +.</li>
  <li><b>Lines:</b> pick Move, Shuffle, Approach, Block, Serve, Pass, Set or Attack. Drag to draw a curve, or tap points and press Finish (or tap the last point again). Starting on a player links the line to that player.</li>
  <li><b>Edit a line:</b> Select, tap the line, then drag its dots, or change its type, color, step, end, delay or speed.</li>
  <li><b>Animate:</b> give lines step numbers. Everything in step 1 moves together, then step 2, and so on. A serve, pass, set or attack moves the ball that sits at the start of the line. Press Play, or Step ▸ for one step at a time.</li>`;
// Settings → Look: the court style tiles, then the court lines (indoor or beach) as the last,
// full-width item so the first three tiles stay the ones 🟢 Rookie shows (level.js).
export function rinkTilesH(){ const cur=G.settings.court||'sport'; let h='';
  for(const [k,v] of Object.entries(COURT_STYLES)){ G.themeOverride=k; h+=`<button class="rtile ${k===cur?'on':''}" data-act="rinkStyle" data-v="${k}"><svg viewBox="-3 -3 206 ${R1(FW+6)}" style="background:${v.bg}">${rinkMarkup('t'+k,true)}</svg>${esc(v.name.replace(/ \(.*\)$/,''))}</button>`; }
  G.themeOverride=null;
  const ln=G.settings.lines||'indoor';
  h+=`<div class="vblines" style="grid-column:1/-1"><div class="mlab">Court lines</div>${segH(Object.entries(COURT_LINES).map(([k,v])=>[k,v.label]),ln,'vbLines')}<p class="note" style="margin:4px 0 0">${ln==='beach'?'Beach: 16 × 8 m, no attack line. Pick the Beach sand look for sand.':'Indoor: 18 × 9 m with attack lines 3 m from the net.'}</p></div>`;
  return h; }
export function centerTilesH(){ const cur=G.settings.center.type||'none';
  const items=[['none','None'],['crest','Round crest'],['shield','Shield'],['image','My image']];
  return items.map(([k,l])=>{ let g=k==='none'?'':centerInner(k,'tile'+k); if(k==='image'&&!g) g='<text y="3" font-size="10" text-anchor="middle" fill="#94a3b8" font-family="Helvetica">＋</text>';
    return `<button class="rtile ${k===cur?'on':''}" data-act="centerType" data-v="${k}"><svg viewBox="-16 -16 32 32" style="background:#e07a3a"><line x1="-16" y1="-13" x2="16" y2="-13" stroke="#fff" stroke-width=".6"/>${g}</svg>${l}</button>`; }).join(''); }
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
  const n=dark?'#FFFFFF':'#0f766e', F='font-family="-apple-system,\'Helvetica Neue\',Arial,sans-serif"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" height="${h}" width="${Math.round(h*400/120)}" role="img" aria-label="Volleyball Plans">${ballMarkup(58,60,44,-15)}<text x="118" y="58" ${F} font-weight="800" font-size="40" fill="${n}">VOLLEYBALL</text><text x="119" y="92" ${F} font-weight="600" font-size="17" letter-spacing="1.5" fill="${n}" opacity=".8">PRACTICE &amp; PLAYBOOK</text></svg>`;
}
