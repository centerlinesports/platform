// 🏟 Bench mode: Run practice for a phone on the bench or the sideline.
// Big buttons a gloved finger can hit, huge timer digits, nothing else on screen, and a
// ☀︎ Sun look (black on white, extra contrast) for bright light. Landscape puts the
// controls in a column beside the rink or field; portrait puts them underneath.
//
// It is Run practice with a different face: the same timer, drill order, beeps, rotations
// and wake lock (run.js), so leaving bench mode keeps the practice running.
// 🔵 Coach and 🟣 Pro (level.js FEATURES). A pack opts in by importing this module after actions.js.
import { G } from './g.js';
import { saveSettings } from './data.js';
import { ACT } from './actions.js';
import { animPlay } from './anim.js';
import { closeMenu, closeModal } from './menu.js';
import { renderAll } from './render.js';
import { fmtSec, rotInfo, runElapsed, runIdx, runStart, runToggle, runGo } from './run.js';
import { $, esc } from './util.js';

(()=>{ const st=document.createElement('style'); st.id='benchCss'; st.textContent=`
#benchBar{display:none}
body.bench header,body.bench #tools,body.bench #ctx,body.bench #notice,body.bench #runBar,body.bench #snapBar,body.bench #animBar,body.bench #drawer,body.bench #scrim,body.bench #updPop,body.bench #zoomBtn{display:none!important}
body.bench{background:#000}
body.bench #mainCol{position:fixed;inset:0;display:grid;grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) auto;background:#0b1220;margin:0;width:auto;height:auto}
body.bench #stage{grid-row:1;min-height:0;background:#0b1220!important}
body.bench #benchBar{grid-row:2;display:flex;flex-direction:column;gap:8px;padding:10px max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));background:#0b1220;color:#fff;font-family:-apple-system,system-ui,sans-serif}
@media (orientation:landscape){body.bench #mainCol{grid-template-columns:minmax(0,1fr) clamp(250px,34vw,400px);grid-template-rows:1fr}body.bench #benchBar{grid-column:2;grid-row:1;justify-content:space-between;padding-top:max(10px,env(safe-area-inset-top));overflow:auto}}
#benchBar .bhead{display:flex;align-items:flex-start;gap:8px}
#benchBar .bwho{flex:1;min-width:0}
#benchBar .bwho b{display:block;font-size:clamp(18px,2.6vw,26px);line-height:1.15;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
#benchBar .bwho small{display:block;font-size:15px;color:#cbd5e1;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#benchBar .bclock{font:800 clamp(64px,13vw,120px)/1 -apple-system,"SF Mono",Menlo,monospace;font-variant-numeric:tabular-nums;text-align:center;letter-spacing:-.02em;border-radius:14px;padding:4px 0}
#benchBar .bclock.over{background:#dc2626;color:#fff}
#benchBar .bclock.paused{opacity:.55}
#benchBar .brot{text-align:center;font-size:20px;font-weight:800;color:#e9d5ff;min-height:0}
#benchBar .brot.soon{background:#fbbf24;color:#111;border-radius:10px;padding:4px}
#benchBar .bgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#benchBar button{font:inherit;font-weight:800;font-size:22px;min-height:72px;border-radius:16px;border:2px solid #475569;background:#1e293b;color:#fff;cursor:pointer;touch-action:manipulation;display:flex;align-items:center;justify-content:center;gap:8px;padding:0 10px}
#benchBar button:disabled{opacity:.35}
#benchBar button.go{grid-column:1/-1;background:#16a34a;border-color:#22c55e;font-size:28px;min-height:84px}
#benchBar button.go.pause{background:#ca8a04;border-color:#eab308;color:#111}
#benchBar button.next{background:#2563eb;border-color:#3b82f6}
#benchBar .bsmall{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
#benchBar .bsmall button{min-width:0;padding:0 2px;font-size:17px;min-height:56px;flex-direction:column;gap:0;line-height:1.1}
#benchBar .bsmall button small{font-size:12px;font-weight:700;opacity:.85}
#benchBar button.x{min-height:52px;min-width:52px;font-size:22px;flex:0 0 auto;padding:0}
#benchNotes{position:absolute;inset:8px;overflow:auto;background:#fff;color:#000;border-radius:14px;padding:14px 18px;z-index:7;white-space:pre-wrap;font-size:20px;line-height:1.45;box-shadow:0 8px 30px rgba(0,0,0,.5)}
#benchNotes[hidden]{display:none}
#benchNotes h3{margin:0 0 8px;font-size:24px}
/* ☀︎ Sun: black on white with extra contrast, for bright light. */
body.bench.sun #mainCol,body.bench.sun #stage,body.bench.sun #benchBar{background:#fff!important;color:#000}
body.bench.sun #board{filter:contrast(1.35) saturate(1.25)}
body.bench.sun #benchBar .bwho small{color:#111}
body.bench.sun #benchBar button{background:#fff;color:#000;border:3px solid #000}
body.bench.sun #benchBar button.go{background:#000;color:#fff;border-color:#000}
body.bench.sun #benchBar button.go.pause{background:#fde047;color:#000}
body.bench.sun #benchBar button.next{background:#000;color:#fff}
body.bench.sun #benchBar .brot{color:#000}
body.bench.sun #benchBar .bclock.over{background:#000;color:#fde047}
#benchBar .brot:empty{display:none}
@media (orientation:landscape) and (max-height:420px){body.bench #benchBar{justify-content:flex-start;gap:6px;padding-top:max(6px,env(safe-area-inset-top));padding-bottom:max(6px,env(safe-area-inset-bottom))}#benchBar .bwho b{font-size:16px;-webkit-line-clamp:1}#benchBar .bwho small{font-size:13px}#benchBar .bclock{font-size:56px!important;padding:0}#benchBar button.x{min-height:44px;min-width:44px}}
@media (max-width:360px),(max-height:420px){#benchBar button{min-height:60px;font-size:19px}#benchBar button.go{min-height:68px;font-size:23px}#benchBar .bsmall button{min-height:50px;font-size:15px}#benchBar .bclock{font-size:clamp(52px,12vw,96px)}}
@media print{#benchBar,#benchNotes{display:none!important}}`; document.head.append(st); })();

let benchTick=0, benchFs=false; // benchFs: bench mode put the page in full screen
export const benchOn=()=>document.body.classList.contains('bench');
function benchBarEl(){ let b=$('#benchBar'); if(!b){ b=document.createElement('div'); b.id='benchBar'; b.setAttribute('role','region'); b.setAttribute('aria-label','Bench mode'); $('#mainCol').append(b); } return b; }
function benchNotesEl(){ let n=$('#benchNotes'); if(!n){ n=document.createElement('div'); n.id='benchNotes'; n.hidden=true; n.addEventListener('click',()=>{ n.hidden=true; renderBench(); }); $('#stage').append(n); } return n; }

export function renderBench(){ if(!benchOn()) return; if(!G.run){ benchExit(); return; }
  const i=runIdx(), n=G.plan.drills.length, nx=G.plan.drills[i+1], b=benchBarEl(), running=!G.run.paused, playing=!!(G.A&&G.A.playing);
  const nOpen=!benchNotesEl().hidden;
  b.innerHTML=`<div class="bhead"><div class="bwho"><b>${i+1}/${n} · ${esc(G.drill.name||'Drill')}</b><small>${nx?'Next: '+esc(nx.name||'Drill'):'Last drill'}</small></div><button class="x" data-act="benchExit" aria-label="Leave bench mode" title="Leave bench mode">✕</button></div>
  <div class="bclock" id="benchClock" role="timer" aria-live="off"></div><div class="brot" id="benchRot"></div>
  <div class="bgrid"><button class="go${running?' pause':''}" data-act="benchGo">${running?'⏸ Pause':runElapsed()>0?'▶︎ Resume':'▶︎ Start timer'}</button>
  <button data-act="benchPrev" ${i<=0?'disabled':''} aria-label="Previous drill">◀︎ Back</button><button class="next" data-act="benchNext">${nx?'Next ▶︎':'Finish 🏁'}</button></div>
  <div class="bsmall"><button data-act="benchPlay" aria-pressed="${playing}">${playing?'⏸':'▶︎'}<small>${playing?'Stop':'Show drill'}</small></button><button data-act="benchNotes" aria-pressed="${nOpen}">📝<small>Notes</small></button><button data-act="benchSun" aria-pressed="${!!G.settings.benchSun}">${G.settings.benchSun?'🌙':'☀︎'}<small>${G.settings.benchSun?'Dark':'Sun'}</small></button><button data-act="attend" aria-label="Attendance and groups">👥<small>Groups</small></button></div>`;
  benchClock(); }
function benchClock(){ const c=$('#benchClock'); if(!c||!G.run) return; const mins=+G.drill.minutes||0, left=mins*60-runElapsed();
  c.textContent=(left<0?'+':'')+fmtSec(left); c.classList.toggle('over',left<0&&!!mins); c.classList.toggle('paused',!!G.run.paused);
  const r=$('#benchRot'), ri=rotInfo(); if(r){ if(ri){ const cur=Math.min(ri.r,ri.n-1), soon=ri.r<ri.n-1&&ri.left<=10; r.textContent=`Station ${cur+1}/${ri.n} · `+(ri.r<ri.n-1?`Rotate in ${fmtSec(ri.left)}`:'Last rotation'); r.classList.toggle('soon',soon&&!G.run.paused); } else { r.textContent=''; r.classList.remove('soon'); } }
  // The play button follows the drill's animation (it stops by itself at the end).
  const pb=$('#benchBar [data-act="benchPlay"]'), playing=!!(G.A&&G.A.playing); if(pb&&pb.getAttribute('aria-pressed')!==String(playing)) renderBench(); }

export function benchEnter(){ closeMenu(); closeModal(); if(!G.run) runStart(false);
  document.body.classList.add('bench'); document.body.classList.toggle('sun',!!G.settings.benchSun);
  benchNotesEl().hidden=true; renderAll(); renderBench(); clearInterval(benchTick); benchTick=setInterval(benchClock,250);
  // Full screen where the browser allows it (Mac, Android, iPad); iPhone Safari keeps its bars.
  try{ const el=document.documentElement; if(!document.fullscreenElement&&el.requestFullscreen&&!matchMedia('(pointer:coarse) and (max-width:500px)').matches) el.requestFullscreen().then(()=>{ benchFs=true; }).catch(()=>{}); }catch(e){} }
export function benchExit(){ if(!benchOn()) return; benchFs=false; clearInterval(benchTick); benchTick=0; document.body.classList.remove('bench','sun');
  const n=$('#benchNotes'); if(n) n.hidden=true;
  try{ if(document.fullscreenElement&&document.exitFullscreen) document.exitFullscreen().catch(()=>{}); }catch(e){}
  renderAll(); }
function benchNotesText(){ const d=G.drill, caps=Object.keys(d.captions||{}).sort((a,b)=>a-b).map(k=>`Step ${k}: ${d.captions[k]}`).join('\n');
  return [d.notes||'No notes for this drill.',caps].filter(Boolean).join('\n\n'); }

ACT.bench=()=>benchEnter();
ACT.benchExit=()=>benchExit();
ACT.benchGo=()=>{ runToggle(); renderBench(); };
ACT.benchPrev=()=>{ runGo(-1); renderBench(); };
ACT.benchNext=()=>{ runGo(1); if(G.run) renderBench(); };
ACT.benchPlay=()=>{ if(!G.drill.lines.length) return; animPlay(); renderBench(); };
ACT.benchSun=()=>{ G.settings.benchSun=!G.settings.benchSun; saveSettings(); document.body.classList.toggle('sun',!!G.settings.benchSun); renderBench(); };
ACT.benchNotes=()=>{ const n=benchNotesEl(); if(n.hidden){ n.innerHTML=`<h3>📝 ${esc(G.drill.name||'Drill')}</h3>`; n.append(benchNotesText()); n.insertAdjacentHTML('beforeend','<p style="font-size:14px;color:#475569;margin:14px 0 0">Tap to close</p>'); n.hidden=false; } else n.hidden=true; renderBench(); };

// Keep the bench face in step with the rest of the app: a new drill (from the timer's
// Next, the arrow keys or a rotation) redraws it, and stopping the practice leaves bench mode.
G.hooks.pre.push(()=>{ if(benchOn()&&!G.run){ clearInterval(benchTick); benchTick=0; document.body.classList.remove('bench','sun'); } });
G.hooks.drawer.push(()=>{ if(benchOn()) renderBench(); });
// In full screen, Esc goes to the browser (it leaves full screen and the page never sees the key),
// so leaving the full screen bench mode opened also leaves bench mode.
document.addEventListener('fullscreenchange',()=>{ if(benchFs&&!document.fullscreenElement){ benchFs=false; benchExit(); } });
document.addEventListener('keydown',e=>{ if(!benchOn()||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName||'')) return;
  if(e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); const n=$('#benchNotes'); if(n&&!n.hidden){ n.hidden=true; renderBench(); } else benchExit(); }
  else if(e.key==='Enter'){ e.preventDefault(); ACT.benchGo(); } },true);

// Where it opens: a 🏟 Bench button in the Run practice bar, and ⋯ → 🏟 Bench mode.
G.benchMenuH=()=>`<button role="menuitem" data-act="bench"><span class="mic">🏟</span>Bench mode</button>`;
const benchRunBar=document.getElementById('runBar');
if(benchRunBar) new MutationObserver(()=>{ if(!G.run||benchRunBar.querySelector('[data-act="bench"]')) return; const nb=benchRunBar.querySelector('[data-act="runNotes"]');
  if(nb) nb.insertAdjacentHTML('beforebegin','<button class="rb" data-act="bench" title="Bench mode: big buttons for the bench or sideline" aria-label="Bench mode">🏟 Bench</button>'); }).observe(benchRunBar,{childList:true});
window.BENCH={benchEnter,benchExit,benchOn};
