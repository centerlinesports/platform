// Run practice mode.
import { G } from './g.js';
import { DBNAME } from './constants.js';
import { stnCoach, stnFocus, stnGroupsAt, stnName } from './draw.js';
import { closeDrawer, openDrill, resetEditor } from './files.js';
import { closeMenu } from './menu.js';
import { groupsText, linesNotes } from './people.js';
import { renderAll, renderRink } from './render.js';
import { saveNow, touch } from './storage.js';
import { $, clockAt, drillClock, esc, offsetMin, toast } from './util.js';

/* ================= run practice mode ================= */
// Styles for stations (drawer rows, rotation chart, Run practice banner, print), injected so every sport gets them.
(()=>{ const st=document.createElement('style'); st.textContent=`
.stnev{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin:8px 0 4px}.stnev label{display:flex;align-items:center;gap:6px;font-size:14px}
.stnev input{width:58px;border:1px solid #cbd5e1;border-radius:8px;padding:6px 8px;font-size:15px}
.stnr{display:flex;gap:6px;align-items:flex-start;margin:6px 0}.stnn{width:22px;height:22px;margin-top:6px;border-radius:50%;background:#7c3aed;color:#fff;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;flex:0 0 auto}
.stnf{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}.stn2{display:flex;gap:4px}.stn2 input:first-child{flex:0 0 44%}
.stnf input{width:100%;min-width:0;border:1px solid #cbd5e1;border-radius:8px;padding:6px 8px;font-size:15px}
table.stnc{width:100%;border-collapse:collapse;font-size:12.5px;table-layout:fixed}.stnc th{font-weight:700;color:#475569;text-align:left;padding:3px 4px;border-bottom:1px solid #e2e8f0}
.stnc td{padding:4px;border-bottom:1px solid #f1f5f9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.stnc td b{display:inline-flex;width:17px;height:17px;border-radius:50%;background:#7c3aed;color:#fff;font-size:10.5px;align-items:center;justify-content:center;margin-right:2px}
.stnc th:first-child{width:5.2em}.stnc .stt{font-weight:700;color:#334155}.stnc .stt small{font-weight:500;color:#64748b}
#runBar .rrot.soon{color:#111;background:#fbbf24;border-radius:7px;padding:2px 7px}
#rotBanner{position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:6;max-width:calc(100% - 24px);border:0;border-radius:16px;background:#7c3aed;color:#fff;padding:12px 20px;box-shadow:0 10px 30px rgba(0,0,0,.35);text-align:left;font:inherit;animation:rotIn .3s ease-out}
#rotBanner[hidden]{display:none}#rotBanner>b{display:block;font-size:26px}#rotBanner>span{font-size:13px;opacity:.85}#rotBanner ul{margin:6px 0 4px;padding:0;list-style:none;font-size:17px;line-height:1.45}#rotBanner i{font-style:normal;background:#f59e0b;color:#111;border-radius:6px;padding:0 6px;font-weight:800}#rotBanner small{opacity:.7;font-size:11px}
@keyframes rotIn{from{transform:translate(-50%,-20px);opacity:0}}
@media (max-width:600px){#rotBanner{left:8px;right:8px;top:8px;transform:none;max-width:none;padding:10px 14px;animation:none}#rotBanner>b{font-size:21px}#rotBanner ul{font-size:15px}#rotBanner li{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
@media print{#rotBanner{display:none!important}#printArea{-webkit-print-color-adjust:exact;print-color-adjust:exact}#printArea .pstn{margin-top:4pt;font-size:10pt}#printArea .pstn ol{margin:2pt 0 3pt 14pt;padding:0}#printArea table.stnc{font-size:9.5pt;max-width:120mm}#printArea table.stnc td,#printArea table.stnc th{padding:1.5pt 4pt;border-bottom:.5pt solid #ccc}#printArea .sd table.stnc{font-size:7.5pt}#printArea .bench table.stnc{font-size:12pt;width:auto;max-width:none}#printArea .bench table.stnc td{border-top:0;padding:2pt 8pt 2pt 0}}`; document.head.append(st); })();
export const RUNKEY=DBNAME+'.run';
G.runTick=0, G.wakeLock=null, G.audioCtx=null, G.notesOpen=false, G.stnRot=0;
export const runIdx=()=>G.plan.drills.indexOf(G.drill);
export function runSave(){ try{ if(G.run) localStorage.setItem(RUNKEY,JSON.stringify(G.run)); else localStorage.removeItem(RUNKEY); }catch(e){} }
export function runElapsed(){ return G.run?Math.max(0,((G.run.paused||Date.now())-G.run.start)/1000):0; }
export function fmtSec(t){ t=Math.round(Math.abs(t)); return Math.floor(t/60)+':'+String(t%60).padStart(2,'0'); }
export async function keepAwake(on){
  try{ if(on){ if('wakeLock' in navigator&&!G.wakeLock&&document.visibilityState==='visible'){ G.wakeLock=await navigator.wakeLock.request('screen'); G.wakeLock.addEventListener('release',()=>{ G.wakeLock=null; }); } }
    else if(G.wakeLock){ const w=G.wakeLock; G.wakeLock=null; await w.release(); } }catch(e){ G.wakeLock=null; } }
// n short tones at f Hz: 3 × 880 for time's up and rotate, 1 × 660 for the 10-second warning.
export function beep(n=3,f=880){ try{ G.audioCtx=G.audioCtx||new (window.AudioContext||window.webkitAudioContext)(); const t=G.audioCtx.currentTime;
  for(let i=0;i<n;i++){ const o=G.audioCtx.createOscillator(), g=G.audioCtx.createGain(); o.frequency.value=f; g.gain.setValueAtTime(.0001,t+i*.35); g.gain.exponentialRampToValueAtTime(.4,t+i*.35+.02); g.gain.exponentialRampToValueAtTime(.0001,t+i*.35+.25); o.connect(g).connect(G.audioCtx.destination); o.start(t+i*.35); o.stop(t+i*.35+.3); } }catch(e){} }
export function runStart(resume){
  if(!resume){ G.run={planId:G.plan.id,drillId:G.drill.id,start:Date.now(),paused:Date.now(),beeped:false}; }
  if(G.cam!=='flat'){ G.cam='flat'; }
  G.selection=null; G.drawing=null; G.tool='select'; closeDrawer(); closeMenu(); G.notesOpen=false;
  runSave(); renderAll(); clearInterval(G.runTick); G.runTick=setInterval(renderRunClock,250); keepAwake(true);
  if(!('wakeLock' in navigator)&&!resume) toast('Tip: turn off Auto-Lock so the screen stays on');
}
export function runStop(){ G.run=null; G.stnRot=0; const rb=$('#rotBanner'); if(rb) rb.hidden=true; runSave(); clearInterval(G.runTick); keepAwake(false); G.notesOpen=false; $('#runNotes').hidden=true; renderAll(); }
export function markUsed(d){ const e=d&&d.libId&&G.db.library.find(x=>x.id===d.libId); if(e){ e.lastUsed=Date.now(); e.uses=(e.uses||0)+1; } }
export function runGo(dir){ if(!G.run) return; const i=runIdx()+dir; if(dir>0&&runElapsed()>30) markUsed(G.drill);
  if(i>=G.plan.drills.length){ G.plan.ranAt=Date.now(); touch(); saveNow(); runStop(); toast('Practice finished 🏁'); if(G.onFinish) G.onFinish(G.plan); return; }
  if(i<0) return;
  openDrill(G.plan.drills[i].id); }
export function runToggle(){ if(!G.run) return; try{ G.audioCtx=G.audioCtx||new (window.AudioContext||window.webkitAudioContext)(); if(G.audioCtx.state==='suspended') G.audioCtx.resume(); }catch(e){}
  if(G.run.paused){ G.run.start+=Date.now()-G.run.paused; G.run.paused=null; } else G.run.paused=Date.now(); runSave(); renderRunBar(); }
export function rotInfo(){ const st=G.drill.stations; if(!st||!st.n) return null; const per=st.every*60, el=runElapsed(), r=Math.floor(el/per); return {r,left:per-(el-r*per),n:st.n}; }
export function rotationText(){ const ri=rotInfo(); if(!ri) return ''; const d=G.drill, r=Math.min(ri.r,ri.n-1), gs=stnGroupsAt(d,r,G.plan.groups.length);
  return `Rotation ${r+1} of ${ri.n} (every ${d.stations.every} min)\n`+gs.map((g,s)=>`${s+1}. ${stnName(d,s)}${stnCoach(d,s)?' · '+stnCoach(d,s):''}: ${g.length?g.map(x=>'Group '+x).join(' + '):'empty'}${stnFocus(d,s)?'\n   '+stnFocus(d,s):''}`).join('\n'); }
// The big "Rotate" card over the surface when the rotation timer goes off: where each group goes now.
export function showRotate(r){ const st=$('#stage'); if(!st) return; let el=$('#rotBanner'); if(!el){ el=document.createElement('button'); el.id='rotBanner'; el.type='button'; el.addEventListener('click',()=>{ el.hidden=true; }); st.append(el); }
  const d=G.drill, gs=stnGroupsAt(d,r,G.plan.groups.length);
  el.innerHTML=`<b>🔁 Rotate!</b><span>Rotation ${r+1} of ${d.stations.n}</span><ul>${gs.map((g,s)=>g.length?`<li><i>${g.map(x=>'Group '+x).join(' + ')}</i> → <b>${s+1}. ${esc(stnName(d,s))}</b></li>`:'').join('')}</ul><small>Tap to close</small>`;
  el.hidden=false; clearTimeout(showRotate.t); showRotate.t=setTimeout(()=>{ el.hidden=true; },8000); }
export function renderRunClock(){ const el=$('#runClock'); if(!G.run||!el) return; const left=(+G.drill.minutes||0)*60-runElapsed();
  const ri=rotInfo(), rl=$('#runRot');
  if(ri){ const cur=Math.min(ri.r,ri.n-1), soon=ri.r<ri.n-1&&ri.left<=10;
    if(rl){ rl.textContent=`${cur+1}/${ri.n} · `+(ri.r<ri.n-1?`Rotate in ${fmtSec(ri.left)}`:'Last rotation'); rl.classList.toggle('soon',soon&&!G.run.paused); }
    if(cur!==(G.stnRot||0)){ G.stnRot=cur; renderRink(); }
    if(soon&&!G.run.paused&&(G.run.warn||0)<=ri.r){ G.run.warn=ri.r+1; runSave(); beep(1,660); }
    if(ri.r>0&&ri.r<ri.n&&(G.run.rot||0)<ri.r&&!G.run.paused){ G.run.rot=ri.r; runSave(); beep(); showRotate(ri.r); if(G.notesOpen) renderRunBar(); } }
  el.textContent=(left<0?'+':'')+fmtSec(left); el.classList.toggle('over',left<0&&!!(+G.drill.minutes)); el.classList.toggle('paused',!!G.run.paused);
  if(left<=0&&+G.drill.minutes&&!G.run.beeped&&!G.run.paused){ G.run.beeped=true; runSave(); beep(); } }
export function renderRunBar(){ const bar=$('#runBar'); if(!bar) return; if(!G.run||!G.plan){ bar.hidden=true; bar.innerHTML=''; return; }
  const i=runIdx(), n=G.plan.drills.length, nx=G.plan.drills[i+1];
  const when=G.plan.startTime?` · ${drillClock(G.plan,i)}–${clockAt(G.plan.startTime,offsetMin(G.plan,i)+(+G.drill.minutes||0))}`:'';
  bar.hidden=false;
  bar.innerHTML=`<button class="rb" data-act="runStop" aria-label="Exit run mode">✕</button><button class="rb" data-act="runPrev" aria-label="Previous drill" ${i<=0?'disabled':''}>◀︎</button>
  <div class="rinfo"><b>${i+1}/${n} · ${esc(G.drill.name||'Drill')}</b><small>${+G.drill.minutes||0} min${when}${nx?' · Next: '+esc(nx.name||'Drill'):' · Last drill'}</small></div>
  <span id="runClock" role="timer" aria-live="off"></span>${G.drill.stations&&G.drill.stations.n?'<span id="runRot" class="rrot"></span>':''}
  <button class="rb go" data-act="runToggle">${G.run.paused?(runElapsed()>0?'▶︎ Resume':'▶︎ Start'):'⏸ Pause'}</button>
  <button class="rb" data-act="runNotes" aria-pressed="${G.notesOpen}">📝 Notes</button><button class="rb" data-act="attend" aria-label="Attendance and groups">👥</button>
  <button class="rb" data-act="runNext">${nx?'Next ▶︎':'Finish 🏁'}</button>`;
  const rn=$('#runNotes'); rn.hidden=!G.notesOpen; const caps=Object.keys(G.drill.captions||{}).sort((a,b)=>a-b).map(k=>`Step ${k}: ${G.drill.captions[k]}`).join('\n'), gt=groupsText(G.plan); rn.textContent=[rotationText(),G.drill.notes||'No notes for this drill.',caps,linesNotes(G.drill),gt].filter(Boolean).join('\n\n');
  if(G.drill.video&&/^https:\/\//i.test(G.drill.video)){ const a=document.createElement('a'); a.href=G.drill.video; a.target='_blank'; a.rel='noopener'; a.className='rvid'; a.textContent='▶︎ Watch the video'; rn.append('\n\n',a); }
  renderRunClock(); }
document.addEventListener('visibilitychange',()=>{ if(G.run&&document.visibilityState==='visible') keepAwake(true); });
export function runResume(){ try{ const r=JSON.parse(localStorage.getItem(RUNKEY)); if(!r) return; const p=G.db.plans.find(x=>x.id===r.planId);
  if(!p||Date.now()-r.start>6*3600e3){ localStorage.removeItem(RUNKEY); return; }
  G.plan=p; G.drill=p.drills.find(d=>d.id===r.drillId)||p.drills[0]; resetEditor(); G.run=r; runStart(true); }catch(e){} }
