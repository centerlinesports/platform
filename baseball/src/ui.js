// Baseball's own controls and screens for the shared planner core: L-screens and hitting nets,
// the field style, field size and field logo pickers, the logo and the first help lines.
// The core calls these by name; every sport pack's ui.js exports the same names.
import { G } from '../../shared/planner/g.js';
import { NET_DIRS, netDirOf } from '../../shared/planner/constants.js';
import { saveSettings } from '../../shared/planner/data.js';
import { commit, pushUndo } from '../../shared/planner/edit.js';
import { FIELD_STYLES, ballMarkup, centerInner, netIcon, netInner, objMarkup, rinkMarkup } from './markup.js';
import { colorRowH } from '../../shared/planner/menu.js';
import { applyView, refresh, renderCtx, renderRink, renderTools, segH } from '../../shared/planner/render.js';
import { DIAMONDS, FW, GEAR, HP, ROLES, isGoal } from './sport.js';
import { getSel } from '../../shared/planner/state.js';
import { $, R1, esc, toast } from '../../shared/planner/util.js';

/* ================= sport pack: baseball controls ================= */
// Context bar for a sport tool with nothing selected; null means "not one of mine".
export function toolCtxH(sel){
  if(G.tool==='gear') return `<span class="clab">Training gear</span>`+segH(GEAR.map(([v,t])=>[v,`<svg viewBox="-6.8 -6.8 13.6 13.6" style="width:22px;height:22px">${objMarkup({type:v},0,0,{k:1,noId:1,noTheme:1})}</svg>${t}`]),G.gearKind,'gearKind')+`<span class="hint">Tap the field to place · turn it with Transform</span>`;
  if(sel===null&&G.tool==='puck') return `<span class="clab">Ball</span>`+segH([['puck','● Single ball'],['pucks','⁘ Bucket of balls']],G.puckKind,'puckKind')+`<span class="hint">Tap the field to place</span>`;
  if(G.tool==='net') return `<span class="clab">${G.netMini?'Hitting net':'L-screen'}</span>`+segH([['auto','<svg viewBox="-5 -5 10 10" style="width:26px;height:26px"><g transform="rotate(90) translate(1.2 0)">'+netInner()+'</g><circle cy="4" r="1" fill="#fff" stroke="#334155" stroke-width=".3"/></svg>','Auto: faces home plate'],...NET_DIRS.map(d=>[d[0],netIcon(d[2],G.netMini),'Faces '+d[0]])],G.netDir,'netDir')+`<button class="chip ${G.netMini?'on':''}" data-act="netMini" title="Hitting net instead of an L-screen" style="display:flex;align-items:center;gap:4px">${netIcon(90,true)}Hitting net</button><span class="hint">Tap the field to place · an L-screen goes in front of the pitcher</span>`;
  return null; }
// Context bar extras for a selected object: after the player controls, then before Copy.
export function objCtxTopH(){ return ''; }
export function objCtxEndH(o){ return isGoal(o.type)?segH(NET_DIRS.map(d=>[d[0],netIcon(d[2],o.type==='minigoal'),'Faces '+d[0]]),netDirOf(o),'netDir')+`<button class="chip ${o.type==='minigoal'?'on':''}" data-act="netMini" title="Hitting net instead of an L-screen" style="display:flex;align-items:center;gap:4px">${netIcon(90,true)}Hitting net</button><button class="btn" data-act="rotL">⟲ Rotate</button><button class="btn" data-act="rotR">⟳ Rotate</button>`:''; }
// A new object of this sport's kind, just placed at p.
// Auto: an L-screen or net turns to face home plate (to the nearest 45°). A fielder who is the
// only one at that position on the team has no number (SS, not SS1), the way coaches write them.
export function placeObj(o,p){
  if(o.type==='net'){ if(G.netMini) o.type='minigoal'; o.rot=G.netDir==='auto'?(Math.round(Math.atan2(HP.y-p.y,HP.x-p.x)*180/Math.PI/45)*45+360)%360:NET_DIRS.find(d=>d[0]===G.netDir)[2]; }
  if(o.type==='player'&&BS_SINGLE.includes(o.role)&&!G.drill.objects.some(x=>x!==o&&x.type==='player'&&x.team===o.team&&x.role===o.role)) o.num=0;
}
const BS_SINGLE=ROLES.filter(r=>!['IF','OF','B','R'].includes(r));
// Buttons the core's ACT table does not know.
export const PACK_ACT={
  netDir:b=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.rot=NET_DIRS.find(d=>d[0]===b.dataset.v)[2]; commit(); } else { G.netDir=b.dataset.v; renderCtx(); } },
  netMini:()=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.type=s.o.type==='net'?'minigoal':'net'; commit(); } else { G.netMini=!G.netMini; renderCtx(); renderTools(); } },
  rotL:()=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.rot=((s.o.rot||0)-45+360)%360; commit(); } },
  rotR:()=>{ const s=getSel(); if(s&&s.o&&isGoal(s.o.type)){ pushUndo(); s.o.rot=((s.o.rot||0)+45)%360; commit(); } },
  // Settings → Look → Field size: Little League, 50/70, high school or softball (per device).
  bsDiamond:b=>{ if(!DIAMONDS[b.dataset.v]) return; G.settings.diamond=b.dataset.v; saveSettings(); G.zoom=null; applyView(); renderRink(); refresh(); const t=$('#rinkTiles'); if(t) t.innerHTML=rinkTilesH();
    toast(DIAMONDS[b.dataset.v].label+' field'); },
};
// Settings changes from older versions of this app, before the core checks the values.
export function migrateSettings(){
  if(G.settings.printWhite){ G.settings.printStyle='white'; } delete G.settings.printWhite;
  if(!['none','crest','shield','image'].includes(G.settings.center.type)) G.settings.center.type='none';
  if(!DIAMONDS[G.settings.diamond]) G.settings.diamond='ll';
}
// Help → How to use: the lines about placing things, players and lines.
export const HELP_TOP=`<li><b>Place:</b> pick Player, Coach, Ball (one ball or a bucket), Cone, Marker, Training gear (batting tee, base, pitchback, ladder, hurdle) or Screen (an L-screen or a hitting net), then tap the field. Drag anything to move it.</li>
  <li><b>Players:</b> choose a position (P, C, 1B, 2B, 3B, SS, LF, CF, RF, B for the batter, R for a runner) and the team (Defense or Offense) before placing. The first player at a position is just "SS"; more get numbers (R1, R2…); change them with − / +.</li>
  <li><b>Lines:</b> pick Run, Run with ball, Slide, Shuffle, Throw, Pitch, Ground ball or Fly ball. Drag to draw a curve, or tap points and press Finish (or tap the last point again). Starting on a player links the line to that player.</li>
  <li><b>Edit a line:</b> Select, tap the line, then drag its dots, or change its type, color, step, end, delay or speed.</li>
  <li><b>Animate:</b> give lines step numbers. Everything in step 1 moves together, then step 2, and so on. A throw, pitch, ground ball or fly ball moves the ball that sits at the start of the line; Run with ball carries it with the player. Press Play, or Step ▸ for one step at a time.</li>`;
// Settings → Look: the field styles, then the field size as a full-width row. The row comes last so
// 🟢 Rookie's "first three tiles" rule (level.js) still counts tiles only.
export function rinkTilesH(){ const cur=G.settings.field||'stripes', mk=DIAMONDS[G.settings.diamond]?G.settings.diamond:'ll'; let h='';
  for(const [k,v] of Object.entries(FIELD_STYLES)){ G.themeOverride=k; h+=`<button class="rtile ${k===cur?'on':''}" data-act="rinkStyle" data-v="${k}"><svg viewBox="-4 2 208 ${FW-2}" style="background:${v.bg}">${rinkMarkup('t'+k,true)}</svg>${esc(v.name.replace(/ \(.*\)$/,''))}</button>`; }
  G.themeOverride=null;
  h+=`<div class="bsmk"><span>Field size</span><div class="pbseg">${Object.entries(DIAMONDS).map(([k,d])=>`<button class="${k===mk?'on':''}" data-act="bsDiamond" data-v="${k}" aria-pressed="${k===mk}">${d.label}</button>`).join('')}</div><small>The infield is drawn the same size on every field, so drills fit them all. The mound, the infield grass and the fences change.</small></div>`;
  return h; }
const bsCss=document.createElement('style'); bsCss.textContent=`.bsmk{grid-column:1/-1;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px;font-size:14px;font-weight:600}
.bsmk .pbseg{display:flex;gap:4px;flex-wrap:wrap}.bsmk .pbseg button{border:1.5px solid var(--line,#e2e8f0);background:#fff;border-radius:9px;padding:6px 10px;font:inherit;font-size:13.5px;color:inherit;min-height:36px}
.bsmk .pbseg button.on{border-color:#2563eb;background:#eff6ff;color:#1e3a8a}.bsmk small{flex-basis:100%;font-weight:400;font-size:12.5px;opacity:.75}`; document.head.append(bsCss);
export function centerTilesH(){ const cur=G.settings.center.type||'none';
  const items=[['none','None'],['crest','Round crest'],['shield','Shield'],['image','My image']];
  return items.map(([k,l])=>{ let g=k==='none'?'':centerInner(k,'tile'+k); if(k==='image'&&!g) g='<text y="3" font-size="10" text-anchor="middle" fill="#94a3b8" font-family="Helvetica">＋</text>';
    return `<button class="rtile ${k===cur?'on':''}" data-act="centerType" data-v="${k}"><svg viewBox="-16 -16 32 32" style="background:#3f8f3f"><path d="M-16 16A30 30 0 0 1 16 16" fill="none" stroke="#c98a5a" stroke-width="2.5"/>${g}</svg>${l}</button>`; }).join(''); }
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
// A bat crossed over a ball: used by the logo and the app icon.
export function batMarkup(){ return `<path d="M-6 112L-9 40Q-12 -30 -10 -66Q0 -76 10 -66Q12 -30 9 40L6 112Z" fill="#d6a46a" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/><rect x="-10" y="104" width="20" height="9" rx="3" fill="#0f172a"/><path d="M-4 -60Q-6 -20 -4 30" stroke="#fff" stroke-opacity=".45" stroke-width="3" fill="none" stroke-linecap="round"/>`; }
export function logoSVG(dark,h){
  const n=dark?'#FFFFFF':'#991b1b', F='font-family="-apple-system,\'Helvetica Neue\',Arial,sans-serif"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" height="${h}" width="${Math.round(h*400/120)}" role="img" aria-label="Baseball &amp; Softball Practice Planner"><circle cx="60" cy="60" r="56" fill="#2f7d3c"/><path d="M60 98L28 66L60 34L92 66Z" fill="#c98a5a" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><g transform="translate(66 58) rotate(38) scale(.42)">${batMarkup()}</g>${ballMarkup(84,86,10)}<text x="128" y="58" ${F} font-weight="800" font-size="44" fill="${n}">BASEBALL</text><text x="129" y="92" ${F} font-weight="600" font-size="18" letter-spacing="1.5" fill="${n}" opacity=".8">PRACTICE &amp; PLAYBOOK</text></svg>`;
}
