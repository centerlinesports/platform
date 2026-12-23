// 🦓 Hockey Officiating: 🎲 a mixed game. Plays from every kind of call in random order, with a period and a game clock, so nothing
// says that icing is coming. The names stay hidden until the end, where the score comes by subject with the missed plays to watch.
//
// It runs in a plan that is never saved: the plan that was open comes back when the game ends, or is left early.
// p.mix marks that plan (showcall.js: always Make the call), d.lib is the id a play has in the library. Every answer goes to
// G.ofScore once from here, so a counter for ordinary plays has to leave plans with p.mix out.
import { G } from '../../shared/planner/g.js';
import { LAND_MQ, esc } from '../../shared/planner/util.js';
import { ACT } from '../../shared/planner/actions.js';
import { animPlay, animReset } from '../../shared/planner/anim.js';
import { saveSettings } from '../../shared/planner/data.js';
import { closeDrawer, resetEditor } from '../../shared/planner/files.js';
import { closeModal, openModal } from '../../shared/planner/menu.js';
import { renderAll } from '../../shared/planner/render.js';
import { CALL_DRILLS } from './offdrills.js';
import { OFQ, ofClose, ofPlanOf, ofRun } from './officials.js';
import { qzMix } from './quizui.js';
import { O3, o3View } from './show3d.js';

// How often each kind of call comes up, by the start of its ids. Icing and offside lead, as they do in a game.
const MX_KINDS=[['ic',5,'Icing'],['of',5,'Offside'],['pn',2.5,'Stick fouls'],['pb',2,'Body fouls'],['go',2,'Goal or no goal'],['fo',2,'Face-off spots'],['dp',1.7,'Delayed penalties'],['op',1.7,'Puck out of play'],['in',1.5,'Interference and the crease'],['hp',1.3,'Hand pass'],['hs',1.3,'High stick on the puck'],['lc',1.3,'Line changes'],['fz',1.2,'Frozen puck and delay'],['cv',1,'Covering the puck'],['ps',1,'Penalty shots'],['fa',1,'Face-off line-up'],['st',.8,'Broken and thrown sticks'],['pe',1.2,'Which penalty ends?'],['hu',.8,'Injured player'],['ga',.6,'Goal and assists']];
const mxKind=id=>id.slice(3,5);
// These follow another play or aren't something that comes up in the middle of a game.
const MX_OUT=['oc-ps8','oc-ps9','oc-ps10','oc-ps11','oc-fa6'];
// These lean on the play before them in their own plan, so here they get words that stand alone.
const MX_Q={'oc-go5':'Blue’s hard pass hits the referee, then the end boards, and comes back in off the goalkeeper.','oc-op4':'From behind the red line, Blue 1 shoots it over the net and straight out of the rink. It touched nothing, and the teams are even.','oc-fo16':'Blue’s goalkeeper is heading off, but the extra skater is on far too soon. Blue has the puck in its own end, so it is blown right away.'};
// Face-off plays leave out what they ask, which their own plan says by its name. Here nothing does.
const mxAsk=e=>{ const c=e.drill.calls[0], q=MX_Q[e.id]||c.q; return !q.includes('?')&&c.opts.every(o=>/^(Red’s end|Blue’s end|Neutral zone|Center ice|Nearest)/.test(o))?q+' Where is the face-off?':q; };
// One game, one age group: the plays for the other one stay out, and in 12U so do the body checks that are a foul there anyway.
const mxAge=e=>{ const q=e.drill.calls[0].q; return /12U|12 & under/.test(q)?'12U':/High school/.test(q)?'HS':''; };
const MX_NO12=/^oc-(pb(?!6$|9$|10$|16$)|pn5$)/;
const mxPool=age=>CALL_DRILLS.filter(e=>!e.drill.eyes&&!MX_OUT.includes(e.id)&&(!mxAge(e)||mxAge(e)===age)&&!(age==='12U'&&MX_NO12.test(e.id)));
export const MX_SIZES={short:['Last five minutes',8,300],period:['A full period',15,900]};

// n plays: a kind by its weight, never the same kind three times running, then one of its plays that hasn't been on lately.
export function mxPick(n,age,seen=[]){ const pool=mxPool(age), out=[], last=e=>seen.lastIndexOf(e.id);
  while(out.length<n){ const left=k=>pool.filter(e=>mxKind(e.id)===k&&!out.includes(e)), two=out.slice(-2).map(e=>mxKind(e.id));
    const ks=MX_KINDS.filter(([k])=>!(two[0]===k&&two[1]===k)&&left(k).length); let r=Math.random()*ks.reduce((s,k)=>s+k[1],0); const k=ks.find(x=>(r-=x[1])<0)||ks[0];
    const c=qzMix(left(k[0])).sort((a,b)=>last(a)-last(b)); out.push(c[Math.floor(Math.random()*Math.ceil(c.length/3))]); }
  return out; }
// The times on the game clock: spread over the period, always going down.
export const mxTimes=(n,len)=>Array.from({length:n},(_,i)=>Math.round(len*(1-(i+.25+Math.random()*.6)/n)));
const mxClock=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;

const MX={g:null,see:null,back:null}; window.MX=MX; // test hook
const mxNth=['1st','2nd','3rd'];
function mxStart(size,age,per){ const [,n,len]=MX_SIZES[size], es=mxPick(n,age,G.settings.ofMixSeen), p=ofPlanOf('Mixed game',es.map(e=>e.drill)), T=mxTimes(n,len);
  p.mix=true; p.drills.forEach((d,i)=>{ d.lib=es[i].id; d.name=`Play ${i+1}`; d.notes=''; d.calls[0].q=mxAsk(es[i]); });
  G.settings.ofMixSeen=[...(G.settings.ofMixSeen||[]).filter(id=>!es.some(e=>e.id===id)),...es.map(e=>e.id)].slice(-120); saveSettings();
  if(!mxTemp()) MX.back={plan:G.plan,drill:G.drill}; const g=MX.g={plan:p,size,age,per,log:[]}; MX.see=null; if(O3.auto){ O3.auto=false; o3View('flat'); }
  ofRun(p,{head:()=>{ const i=Math.max(0,p.drills.indexOf(G.drill)); return `<div class="mxh"><b>${mxNth[per-1]} <i>period</i></b><span class="mxc">${mxClock(T[i])}</span><small>Play ${i+1} of ${n}</small><button data-act="mxEnd">End game</button></div>`; },
    log:(d,i,ok,ms)=>{ g.log.push({id:d.lib,ok,ms}); G.ofScore?.({mode:'mixed',id:d.lib+(i?'.'+(i+1):''),ok,ms}); }, over:mxOver}); }
const mxTemp=()=>!!G.plan&&(G.plan===(MX.g&&MX.g.plan)||G.plan===MX.see);
function mxBack(){ if(!mxTemp()) return; OFQ.run=null; const {plan,drill}=MX.back; G.plan=G.db.plans.find(x=>x.id===plan.id)||G.db.plans.find(G.planShow)||G.db.plans[0]; G.drill=G.plan.drills.find(d=>d.id===drill.id)||G.plan.drills[0]; resetEditor(); renderAll(); }
// Stop, another drill, a tap on the rink: whatever ends the play for good also ends the game. Watch again and Next play start over at once.
(G.hooks.stop=G.hooks.stop||[]).push(why=>{ if(why==='reset'&&mxTemp()) setTimeout(()=>{ if(G.A||!mxTemp()) return; if(G.plan===MX.see){ mxBack(); mxScore(); } else mxOver(); },0); });
function mxOver(){ const g=MX.g; mxBack(); if(!g.log.length) return; const right=g.log.filter(x=>x.ok).length, all=g.log.length, key='mix:'+g.size, b=(G.settings.ofBest||{})[key];
  if(new Set(g.log.map(x=>x.id)).size===g.plan.drills.length&&!(b&&b[0]/b[1]>=right/all)){ G.settings.ofBest={...G.settings.ofBest,[key]:[right,all]}; saveSettings(); }
  mxScore(); }
function mxScore(){ const g=MX.g, L=g.log, right=L.filter(x=>x.ok).length, avg=(L.reduce((s,x)=>s+x.ms,0)/L.length/1000).toFixed(1), miss=[...new Set(L.filter(x=>!x.ok).map(x=>x.id))], name=id=>CALL_DRILLS.find(e=>e.id===id).drill.name;
  const rows=MX_KINDS.map(([k,,n])=>{ const a=L.filter(x=>mxKind(x.id)===k); return [n,a.filter(x=>x.ok).length,a.length]; }).filter(r=>r[2]);
  openModal(`<h3>🎲 ${right} of ${L.length} right</h3><p style="margin:4px 0 8px">${mxNth[g.per-1]} period, ${g.age==='12U'?'12U':'high school'} game. You took ${avg} seconds a call.</p>
   <div class="mxt">${rows.map(([n,r,a])=>`<span class="${r===a?'ok':'no'}"><b>${r===a?'✓':'✗'}</b> ${esc(n)} <i>${r} of ${a}</i></span>`).join('')}</div>
   ${miss.length?`<p style="margin:10px 0 6px">Watch these again:</p><div class="plist">${miss.map(id=>`<button class="btn" data-act="mxSee" data-v="${id}"><b>${esc(name(id))}</b><span>${esc(mxAsk(CALL_DRILLS.find(e=>e.id===id)))}</span></button>`).join('')}</div>`:''}
   <div class="row"><button class="btn" data-act="closeModal">Close</button>${g.size==='period'&&g.per<3?`<button class="btn pri" data-act="mxNextPer">${mxNth[g.per]} period ▸</button>`:'<button class="btn pri" data-act="mixOpen">New game</button>'}</div>`); }
ACT.mixOpen=()=>{ closeDrawer(); const best=G.settings.ofBest||{}; openModal(`<div class="shead" style="margin-bottom:6px"><h3>🎲 Mixed game</h3><button class="btn" data-act="closeModal">Close</button></div><p class="note" style="margin:0 0 8px">Every kind of call in random order, like a real period. You won’t know what is coming, so watch it all. The score by subject comes at the end.</p><div class="plist">${Object.entries(MX_SIZES).map(([k,[n,c]])=>`<button class="btn" data-act="mxGo" data-v="${k}"><b>${k==='short'?'⏱':'🏒'} ${n}</b><span>${c} plays${best['mix:'+k]?` · best ${best['mix:'+k][0]} of ${best['mix:'+k][1]}`:''}</span></button>`).join('')}</div><p class="note">Most games are high school rules, some are 12U. The start tells you which one it is.</p>`); };
// First which game it is, as you would know on the ice: icing when short-handed and delayed offside depend on it.
let mxNext=null;
ACT.mxGo=b=>{ mxNext=[b.dataset.v,Math.random()<.25?'12U':'HS',b.dataset.v==='short'?3:1]; const u=mxNext[1]==='12U'; openModal(`<h3>🎲 ${u?'A 12U game':'A high school game'}</h3><p style="margin:6px 0 12px">${u?'Short-handed teams can be called for icing, an attacker in early means a whistle right away, and body checking is a penalty.':'A short-handed team may ice the puck, attackers can tag up on a delayed offside, and body checking is allowed.'}</p><div class="row"><button class="btn" data-act="closeModal">Close</button><button class="btn pri" data-act="mxDrop">Drop the puck ▸</button></div>`); };
ACT.mxDrop=()=>{ if(mxNext) mxStart(...mxNext); };
ACT.mxNextPer=()=>mxStart(MX.g.size,MX.g.age,MX.g.per+1);
ACT.mxEnd=()=>{ ofClose(); mxOver(); };
ACT.mxSee=b=>{ const e=CALL_DRILLS.find(x=>x.id===b.dataset.v); if(!e) return; closeModal(); if(!mxTemp()) MX.back={plan:G.plan,drill:G.drill}; const p=MX.see=ofPlanOf('From the mixed game',[e.drill]); G.plan=p; G.drill=p.drills[0]; animReset(true); resetEditor(); renderAll(); animPlay(); };
const mxCss=document.createElement('style'); mxCss.textContent=`#drawer:not([data-scr=plans]) #ofBar:has(#ofModeBox:empty){display:none}.mxh{flex:0 0 auto;display:flex;align-items:center;gap:10px;margin-bottom:9px;padding:4px 4px 4px 12px;border-radius:11px;background:#0f172a;color:#fff;max-width:620px}.mxh b{font-size:14px}.mxh b i{font-style:normal}.mxc{font:800 19px/1 ui-monospace,Menlo,Consolas,monospace;color:#fbbf24}.mxh small{flex:1;font-size:12.5px;color:#cbd5e1}.mxh button{min-height:40px;border:0;border-radius:9px;background:#334155;color:#fff;font:700 13px/1 inherit;font-family:inherit;padding:0 12px}
.mxt{display:flex;flex-wrap:wrap;gap:6px}.mxt span{font-size:13.5px;border-radius:99px;padding:4px 11px;background:#fee2e2;color:#7f1d1d}.mxt .ok{background:#dcfce7;color:#14532d}.mxt i{font-style:normal;font-weight:700}
@media (max-width:420px){.mxh{gap:8px}.mxh b i{display:none}}@media ${LAND_MQ}{.mxh small,.mxh:has(+.ofr){display:none}.mxh{justify-content:space-between;margin-bottom:6px}.mxh button{min-height:34px}}`; document.head.append(mxCss);
