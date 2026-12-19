// Lacrosse's own controls and screens for the shared planner core: goals and pug goals,
// the field style, markings and center logo pickers, the logo and the first help lines.
// The core calls these by name; every sport pack's ui.js exports the same names.
import { G } from '../../shared/planner/g.js';
import { NET_DIRS, netDirOf } from '../../shared/planner/constants.js';
import { saveSettings } from '../../shared/planner/data.js';
import { commit, pushUndo } from '../../shared/planner/edit.js';
import { FIELD_STYLES, ballMarkup, centerInner, netIcon, netInner, objMarkup, rinkMarkup } from './markup.js';
import { colorRowH } from '../../shared/planner/menu.js';
import { refresh, renderCtx, renderRink, renderTools, segH } from '../../shared/planner/render.js';
import { FW, GEAR, MARKS, isGoal } from './sport.js';
import { getSel } from '../../shared/planner/state.js';
import { $, R1, esc, toast } from '../../shared/planner/util.js';

/* ================= sport pack: lacrosse controls ================= */
// Context bar for a sport tool with nothing selected; null means "not one of mine".
export function toolCtxH(sel){
  if(G.tool==='gear') return `<span class="clab">Training gear</span>`+segH(GEAR.map(([v,t])=>[v,`<svg viewBox="-6.8 -6.8 13.6 13.6" style="width:22px;height:22px">${objMarkup({type:v},0,0,{k:1,noId:1,noTheme:1})}</svg>${t}`]),G.gearKind,'gearKind')+`<span class="hint">Tap the field to place · turn it with Transform</span>`;
  if(sel===null&&G.tool==='puck') return `<span class="clab">Ball</span>`+segH([['puck','● Single ball'],['pucks','⁘ Bucket of balls']],G.puckKind,'puckKind')+`<span class="hint">Tap the field to place</span>`;
  if(G.tool==='net') return `<span class="clab">Goal</span>`+segH([['auto','<svg viewBox="-6 -4.2 12 8.4" style="width:38px;height:26px"><g transform="translate(-1 0)">'+netInner()+'</g><g transform="translate(1 0) rotate(180)">'+netInner()+'</g></svg>','Auto: faces the middle'],...NET_DIRS.map(d=>[d[0],netIcon(d[2]),'Opening faces '+d[0]])],G.netDir,'netDir')+`<button class="chip ${G.netMini?'on':''}" data-act="netMini" title="Pug goal (small practice goal)" style="display:flex;align-items:center;gap:4px">${netIcon(0,true)}Pug</button><span class="hint">The field already has a goal at each end</span>`;
  return null; }
// Context bar extras for a selected object: after the player controls, then before Copy.
export function objCtxTopH(){ return ''; }
export function objCtxEndH(o){ return isGoal(o.type)?segH(NET_DIRS.map(d=>[d[0],netIcon(d[2],o.type==='minigoal'),'Opening faces '+d[0]]),netDirOf(o),'netDir')+`<button class="chip ${o.type==='minigoal'?'on':''}" data-act="netMini" title="Pug goal (small practice goal)" style="display:flex;align-items:center;gap:4px">${netIcon(0,true)}Pug</button><button class="btn" data-act="rotL">⟲ Rotate</button><button class="btn" data-act="rotR">⟳ Rotate</button>`:''; }
// A new object of this sport's kind, just placed at p.
export function placeObj(o,p){
  if(o.type==='net'){ if(G.netMini) o.type='minigoal'; o.rot=G.netDir==='auto'?(p.x>100?180:0):NET_DIRS.find(d=>d[0]===G.netDir)[2]; }
}
// Buttons the core's ACT table does not know.
export const PACK_ACT={
  netDir:b=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.rot=NET_DIRS.find(d=>d[0]===b.dataset.v)[2]; commit(); } else { G.netDir=b.dataset.v; renderCtx(); } },
  netMini:()=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.type=s.o.type==='net'?'minigoal':'net'; commit(); } else { G.netMini=!G.netMini; renderCtx(); renderTools(); } },
  rotL:()=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.rot=((s.o.rot||0)-45+360)%360; commit(); } },
  rotR:()=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.rot=((s.o.rot||0)+45)%360; commit(); } },
  // Settings → Look → Markings: boys', girls' or both sets of field lines (per device).
  laxMarks:b=>{ G.settings.marks=b.dataset.v; saveSettings(); renderRink(); refresh(); const t=$('#rinkTiles'); if(t) t.innerHTML=rinkTilesH();
    toast((MARKS.find(m=>m[0]===b.dataset.v)||[])[1]+' field markings'); },
};
// Settings changes from older versions of this app, before the core checks the values.
export function migrateSettings(){
  if(G.settings.printWhite){ G.settings.printStyle='white'; } delete G.settings.printWhite;
  if(!['none','crest','shield','image'].includes(G.settings.center.type)) G.settings.center.type='none';
  if(!MARKS.some(m=>m[0]===G.settings.marks)) G.settings.marks='boys';
}
// Help → How to use: the lines about placing things, players and lines.
export const HELP_TOP=`<li><b>Place:</b> pick Player, Coach, Ball, Cone, Marker, Pole, Training gear (rebounder, ladder, hurdle, defender dummy) or Goal, then tap the field. Drag anything to move it.</li>
  <li><b>Players:</b> choose a position (A, M, D, G, FOGO, LSM, SSDM) and the team (Offense or Defense) before placing. Numbers (A1, A2…) are added for you; change them with − / +.</li>
  <li><b>Lines:</b> pick Run, Cradle, Dodge, Ground ball, Backpedal, Pick, Pass or Shot. Drag to draw a curve, or tap points and press Finish (or tap the last point again). Starting on a player links the line to that player.</li>
  <li><b>Edit a line:</b> Select, tap the line, then drag its dots, or change its type, color, step, end, delay or speed.</li>
  <li><b>Animate:</b> give lines step numbers. Everything in step 1 moves together, then step 2, and so on. A pass or shot moves the ball that sits at the start of the line; Cradle and Dodge carry it with the player. Press Play, or Step ▸ for one step at a time.</li>`;
// Settings → Look: the field styles, then the markings (boys, girls or both) as a full-width row.
// The row comes last so 🟢 Rookie's "first three tiles" rule (level.js) still counts tiles only.
export function rinkTilesH(){ const cur=G.settings.field||'stripes', mk=G.settings.marks||'boys'; let h='';
  for(const [k,v] of Object.entries(FIELD_STYLES)){ G.themeOverride=k; h+=`<button class="rtile ${k===cur?'on':''}" data-act="rinkStyle" data-v="${k}"><svg viewBox="-6 -6 212 ${R1(FW+12)}" style="background:${v.bg}">${rinkMarkup('t'+k,true)}</svg>${esc(v.name.replace(/ \(.*\)$/,''))}</button>`; }
  G.themeOverride=null;
  h+=`<div class="laxmk"><span>Markings</span><div class="pbseg">${MARKS.map(([k,l])=>`<button class="${k===mk?'on':''}" data-act="laxMarks" data-v="${k}" aria-pressed="${k===mk}">${l}</button>`).join('')}</div></div>`;
  return h; }
const laxCss=document.createElement('style'); laxCss.textContent=`.laxmk{grid-column:1/-1;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px;font-size:14px;font-weight:600}
.laxmk .pbseg{display:flex;gap:4px;flex-wrap:wrap}.laxmk .pbseg button{border:1.5px solid var(--line,#e2e8f0);background:#fff;border-radius:9px;padding:6px 10px;font:inherit;font-size:13.5px;color:inherit;min-height:36px}
.laxmk .pbseg button.on{border-color:#2563eb;background:#eff6ff;color:#1e3a8a}`; document.head.append(laxCss);
export function centerTilesH(){ const cur=G.settings.center.type||'none';
  const items=[['none','None'],['crest','Round crest'],['shield','Shield'],['image','My image']];
  return items.map(([k,l])=>{ let g=k==='none'?'':centerInner(k,'tile'+k); if(k==='image'&&!g) g='<text y="3" font-size="10" text-anchor="middle" fill="#94a3b8" font-family="Helvetica">＋</text>';
    return `<button class="rtile ${k===cur?'on':''}" data-act="centerType" data-v="${k}"><svg viewBox="-16 -16 32 32" style="background:#4e9a4e"><path d="M-1.4 -1.4L1.4 1.4M1.4 -1.4L-1.4 1.4" stroke="#fff" stroke-width=".5"/><line x1="0" y1="-16" x2="0" y2="16" stroke="#fff" stroke-width=".5"/>${g}</svg>${l}</button>`; }).join(''); }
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
// A lacrosse stick head (with mesh) over a ball: used by the logo and the app icon.
export function stickMarkup(){ return `<path d="M0 2V112" stroke="#0f172a" stroke-width="9" stroke-linecap="round"/><path d="M0 2V112" stroke="#e2e8f0" stroke-width="5" stroke-linecap="round"/>
<path d="M-5 4L-19 -28Q-27 -52 -23 -66Q-12 -74 0 -70Q12 -74 23 -66Q27 -52 19 -28L5 4Z" fill="#0f172a" fill-opacity=".28" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>
<path d="M-18 -56L14 -24M-20 -40L8 -12M-12 -64L20 -36M-8 -14L18 -40M-16 -24L16 -56M-20 -42L10 -70" stroke="#fff" stroke-opacity=".8" stroke-width="1.6"/>`; }
export function logoSVG(dark,h){
  const n=dark?'#FFFFFF':'#1e3a8a', F='font-family="-apple-system,\'Helvetica Neue\',Arial,sans-serif"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" height="${h}" width="${Math.round(h*400/120)}" role="img" aria-label="Lacrosse Practice Planner"><circle cx="60" cy="60" r="56" fill="#2f7d3c"/><g transform="translate(70 50) rotate(28) scale(.5)">${stickMarkup()}</g>${ballMarkup(36,88,9)}<text x="128" y="58" ${F} font-weight="800" font-size="44" fill="${n}">LACROSSE</text><text x="129" y="92" ${F} font-weight="600" font-size="18" letter-spacing="1.5" fill="${n}" opacity=".8">PRACTICE &amp; PLAYBOOK</text></svg>`;
}
