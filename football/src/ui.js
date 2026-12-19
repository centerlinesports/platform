// Football's own controls and screens for the shared planner core: goalposts,
// the field style and center logo pickers, the logo and the first help lines.
// The core calls these by name; every sport pack's ui.js exports the same names.
import { G } from '../../shared/planner/g.js';
import { NET_DIRS, netDirOf } from '../../shared/planner/constants.js';
import { saveSettings } from '../../shared/planner/data.js';
import { commit, pushUndo } from '../../shared/planner/edit.js';
import { FIELD_STYLES, ballMarkup, centerInner, lineMarkup, netIcon, netInner, objMarkup, rinkMarkup } from './markup.js';
import { closeModal, colorRowH, openModal } from '../../shared/planner/menu.js';
import { FP_BLOCKS, FP_ROUTES, fpBlockPlan, fpLinemen, fpLn, fpRoutePts } from './plays.js';
import { renderCtx, renderRink, renderTools, segH } from '../../shared/planner/render.js';
import { FW, GEAR, isGoal } from './sport.js';
import { getSel } from '../../shared/planner/state.js';
import { $, R1, esc, toast, uid } from '../../shared/planner/util.js';

/* ================= sport pack: football controls ================= */
// Context bar for a sport tool with nothing selected; null means "not one of mine".
export function toolCtxH(sel){
  if(G.tool==='gear') return `<span class="clab">Training gear</span>`+segH(GEAR.map(([v,t])=>[v,`<svg viewBox="-6.8 -6.8 13.6 13.6" style="width:22px;height:22px">${objMarkup({type:v},0,0,{k:1,noId:1,noTheme:1})}</svg>${t}`]),G.gearKind,'gearKind')+`<span class="hint">Tap the field to place · turn it with Transform</span>`;
  if(sel===null&&G.tool==='puck') return `<span class="clab">Ball</span>`+segH([['puck','🏈 Single ball'],['pucks','⁘ Bag of balls']],G.puckKind,'puckKind')+`<span class="hint">Tap the field to place</span>`;
  if(G.tool==='net') return `<span class="clab">Goalpost</span>`+segH([['auto','<svg viewBox="-6 -8 12 16" style="width:26px;height:26px"><g transform="translate(-1.5 0)">'+netInner()+'</g><g transform="translate(1.5 0) rotate(180)">'+netInner()+'</g></svg>','Auto: faces the middle'],...NET_DIRS.map(d=>[d[0],netIcon(d[2]),'Kicks go '+d[0]])],G.netDir,'netDir')+`<span class="hint">For kicking drills; the field already has one at each end</span>`;
  return null; }
// Context bar extras for a selected object: after the player controls, then before Copy.
// Offense players get ↗ Route (moved to the front of the bar by CSS order, so it shows on a phone) (the route tree) and linemen 🧱 Blocking (a call for the whole line).
export function objCtxTopH(o){ if(o.type!=='player'||o.team==='B') return '';
  const line=fpLinemen(G.drill.objects).line.includes(o), eligible=o.role!=='C'&&o.role!=='OL';
  return (eligible?`<button class="btn fblead" data-act="fbRoute" title="Route tree: give this player a route">↗ Route</button>`:'')+(line?`<button class="btn fblead" data-act="fbBlock" title="Blocking for the whole line">🧱 Blocking</button>`:''); }
/* ---------------- route tree and blocking presets (plays.js) ---------------- */
// The step routes and blocks go in: after the snap (a pass in step 1) or step 1.
const fbStep=()=>G.drill.lines.some(l=>l.step===1&&l.kind==='pass')?2:1;
const fbBallY=()=>{ const b=G.drill.objects.find(x=>x.type==='puck'); return b?b.y:FW/2; };
// Lines that start on this player in step s (the ones a new route or block replaces).
const fbOwnLines=(o,s)=>G.drill.lines.filter(l=>l.step===s&&l.kind!=='pass'&&l.kind!=='shot'&&Math.hypot(l.points[0].x-o.x,l.points[0].y-o.y)<2.5);
// A small picture of a route, turned so the player runs up the screen.
function fbRouteIcon(o,code){ const r=fpRoutePts(o,code,fbBallY()); if(!r) return '';
  const pts=r.pts.map(([x,y])=>({x:y-o.y,y:-(x-o.x)})), xs=pts.map(p=>p.x), ys=pts.map(p=>p.y), pad=4;
  const x0=Math.min(...xs,-6)-pad, x1=Math.max(...xs,6)+pad, y0=Math.min(...ys,-10)-pad, y1=Math.max(...ys,4)+pad;
  return `<svg viewBox="${x0} ${y0} ${x1-x0} ${y1-y0}" width="48" height="48" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><line x1="${x0}" x2="${x1}" y1="-1.5" y2="-1.5" stroke="#94a3b8" stroke-width=".6" stroke-dasharray="1.5 1.5"/>${lineMarkup({kind:r.kind,color:'#111827',end:r.end,points:pts},{w:Math.max(x1-x0,y1-y0)/70})}<circle r="2.4" fill="#1d4ed8"/></svg>`; }
function fbOpenRoute(){ const s=getSel(); const o=s&&s.o; if(!o) return;
  openModal(`<h3>↗ Route for ${esc(o.role)}${o.num||''}</h3><p class="note" style="margin-top:0">The route tree, numbered 0–9, plus common extras. Routes break toward the sideline or the ball depending on which side of the ball the player lines up. Tap one to draw it in step ${fbStep()}; it replaces this player's route in that step.</p>
   <div class="fbroutes">${FP_ROUTES.map(([c,l])=>`<button class="fbr" data-act="fbRouteGo" data-v="${c}">${fbRouteIcon(o,c)}<span>${/^\d$/.test(c)?`<b>${c}</b> `:''}${esc(l)}</span></button>`).join('')}</div>
   <div class="row"><button class="btn" data-act="closeModal">Cancel</button></div>`); }
function fbOpenBlock(){ G.fbDir=G.fbDir||1;
  openModal(`<h3>🧱 Line blocking</h3><p class="note" style="margin-top:0">Draws a block for the center, every lineman and any tight end on the line at once, in step ${fbStep()}. Their old blocks in that step are replaced. Fine-tune any line afterwards.</p>
   <div class="pbseg" id="fbDir"><button class="${G.fbDir<0?'on':''}" data-act="fbDir" data-v="-1">◀ Call left</button><button class="${G.fbDir>0?'on':''}" data-act="fbDir" data-v="1">Call right ▶</button></div>
   <div class="plist">${FP_BLOCKS.map(([k,l,t])=>`<button class="btn" data-act="fbBlockGo" data-v="${k}"><b>${esc(l)}</b><span>${esc(t)}</span></button>`).join('')}</div>
   <div class="row"><button class="btn" data-act="closeModal">Cancel</button></div>`); }
const fbCss=document.createElement('style'); fbCss.textContent=`#ctx .clab{order:-2} #ctx .fblead{order:-1;flex:0 0 auto;font-weight:700}
.fbroutes{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:6px;margin:6px 0}
.fbr{display:flex;flex-direction:column;align-items:center;gap:2px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;padding:6px 4px;font-size:12.5px;color:inherit}
.fbr b{font:700 13px ui-monospace,Menlo,monospace;color:#b91c1c}`; document.head.append(fbCss);
export function objCtxEndH(o){ return isGoal(o.type)?segH(NET_DIRS.map(d=>[d[0],netIcon(d[2]),'Kicks go '+d[0]]),netDirOf(o),'netDir')+`<button class="btn" data-act="rotL">⟲ Rotate</button><button class="btn" data-act="rotR">⟳ Rotate</button>`:''; }
// A new object of this sport's kind, just placed at p.
export function placeObj(o,p){
  if(o.type==='net'){ o.rot=G.netDir==='auto'?(p.x>100?180:0):NET_DIRS.find(d=>d[0]===G.netDir)[2]; }
}
// Buttons the core's ACT table does not know.
export const PACK_ACT={
  fbRoute:fbOpenRoute, fbBlock:fbOpenBlock,
  fbRouteGo:b=>{ const s=getSel(), o=s&&s.o; if(!o) return closeModal(); const r=fpRoutePts(o,b.dataset.v,fbBallY()); if(!r) return; const st=fbStep();
    pushUndo(); const old=new Set(fbOwnLines(o,st).map(l=>l.id)); G.drill.lines=G.drill.lines.filter(l=>!old.has(l.id));
    const l=fpLn(r.kind,r.pts,st,r.kind==='block'?'#111827':G.lineColor,r.end?{end:r.end}:{}); l.id=uid(); G.drill.lines.push(l); closeModal(); commit();
    toast(`${FP_ROUTES.find(x=>x[0]===b.dataset.v)[1]} for ${o.role}${o.num||''} (step ${st})`); },
  fbDir:b=>{ G.fbDir=+b.dataset.v; document.querySelectorAll('#fbDir button').forEach(x=>x.classList.toggle('on',x===b)); },
  fbBlockGo:b=>{ const plan=fpBlockPlan(G.drill.objects,b.dataset.v,G.fbDir||1), st=fbStep(); if(!plan.length){ closeModal(); toast('No linemen on the line of scrimmage'); return; }
    pushUndo(); const old=new Set(plan.flatMap(({o})=>fbOwnLines(o,st).map(l=>l.id))); G.drill.lines=G.drill.lines.filter(l=>!old.has(l.id));
    for(const {pts,ex} of plan) G.drill.lines.push(fpLn('block',pts,st,'#111827',ex)); closeModal(); commit();
    toast(`${FP_BLOCKS.find(x=>x[0]===b.dataset.v)[1]}${FP_BLOCKS.find(x=>x[0]===b.dataset.v)[3]?(G.fbDir<0?' left':' right'):''}: ${plan.length} blocks drawn`); },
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
