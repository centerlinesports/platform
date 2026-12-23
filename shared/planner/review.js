// 📝 Practice review: after Run practice → Finish 🏁 (or any time from the plan's ⋯ menu), the
// coach taps how practice went, 👍 or 👎 and Too easy / Too hard on each drill, and a note. The
// next practice then adjusts, two ways:
//   📄 Next practice from this one (no AI): a copy that keeps the 👍 drills, swaps each 👎 drill
//      for a library drill (or drops it and gives its minutes to the 👍 ones), and puts an
//      "easier" / "harder" coaching line on the drills that were too hard / too easy.
//   ✨ Plan next practice (the coach's own AI key): ✨ Plan a practice gets a "Use my reviews"
//      switch that sends a short summary of the last reviews (revSummary) with the request.
// The review lives on the plan (plan.review, normalised in data.js normReview), so it is in
// backups and sync but never in share links (share.js packs only drills). 👍/👎 counts also go on
// library drills (entry.up / entry.down) and show in 📚 Drill library.
// Every sport opts in by importing this module after bench.js. Other modules can call
// G.review.text(plan) (also G.reviewText), G.review.plans(n) and G.review.bad() (season planner). Never name a G key after a top-level function (boot.js puts G keys on window).
import { G } from './g.js';
import { ACT } from './actions.js';
import { newDrill, normReview, saveSettings } from './data.js';
import { freshIds, openDrill, resetEditor } from './files.js';
import { closeMenu, closeModal, openModal } from './menu.js';
import { renderAll } from './render.js';
import { canEdit, modal } from './state.js';
import { saveNow, touch } from './storage.js';
import { STARTER_PACK } from 'sport/samples.js';
import { TERM } from 'sport/sport.js';
import { $, clone, esc, fmtDate, sumMin, toast, today, uid } from './util.js';

export const REV_OVERALL=[['great','😀','Great'],['ok','🙂','OK'],['rough','😕','Rough']];
const ovOf=k=>REV_OVERALL.find(o=>o[0]===k);
const EASY_TAG='⬆︎ Too easy last time.', HARD_TAG='⬇︎ Too hard last time.';
const EASY_TIP=`${EASY_TAG} Make it harder: less space or time, add a defender, fewer touches, or keep score.`;
const HARD_TIP=`${HARD_TAG} Make it easier: more space, fewer defenders, a slower pace, or walk it through first.`;

/* ---------------- reading reviews ---------------- */
const keyOf=d=>d.libId||('n:'+String(d.name||'').trim().toLowerCase());
export const revCounts=r=>{ const v=Object.values((r&&r.drills)||{}); return {up:v.filter(x=>x.r==='up').length,down:v.filter(x=>x.r==='down').length,easy:v.filter(x=>x.lvl==='easy').length,hard:v.filter(x=>x.lvl==='hard').length}; };
export const reviewedPlans=(n=3)=>G.db.plans.filter(p=>p.review&&p.review.at&&!p.book).sort((a,b)=>b.review.at-a.review.at).slice(0,n);
// Drill names whose newest rating is 👎 (season planner: don't bring these back).
export function badDrillNames(){ const last={};
  for(const p of reviewedPlans(50).reverse()) for(const d of p.drills){ const x=p.review.drills[d.id]; if(x&&x.r) last[String(d.name||'').trim().toLowerCase()]=x.r; }
  return new Set(Object.entries(last).filter(e=>e[1]==='down').map(e=>e[0])); }
// A short plain-English summary of one review, for the AI.
export function revSummary(p){ const r=p&&p.review; if(!r||!r.at) return '';
  const pick=f=>p.drills.filter(d=>{ const x=r.drills[d.id]; return x&&f(x); }).map(d=>d.name||'Drill');
  const ov=ovOf(r.overall), list=(t,a)=>a.length?` ${t}: ${a.join(', ')}.`:'';
  return `Practice "${p.name}" on ${p.date||new Date(r.at).toISOString().slice(0,10)} (${sumMin(p)} min${ov?', overall '+ov[2].toLowerCase():''}). Drills in order: ${p.drills.map(d=>`${d.name||'Drill'} (${+d.minutes||0} min)`).join('; ')}.`
    +list('Worked well',pick(x=>x.r==='up'))+list('Did not work',pick(x=>x.r==='down'))+(pick(x=>x.r==='down').length?' Do not repeat those.':'')+list('Too easy (make harder)',pick(x=>x.lvl==='easy'))+list('Too hard (make easier)',pick(x=>x.lvl==='hard'))
    +(r.note?` Coach's note: ${r.note}`:'')+(r.next?` Work on next time: ${r.next}`:''); }
G.review={text:revSummary,plans:reviewedPlans,bad:badDrillNames}; G.reviewText=revSummary;

/* ---------------- the review sheet ---------------- */
G.revDraft=null;
export function reviewOpen(fromFinish){ closeMenu(); const p=G.plan; if(!p) return;
  G.revDraft={plan:p.id,fromFinish:!!fromFinish,...clone(normReview(p.review)||{overall:'',drills:{},note:'',next:''})};
  const r=G.revDraft, ask=G.settings.reviewAsk!==false;
  openModal(`<div class="revhead"><span aria-hidden="true">📝</span><h3>How did practice go?<span class="sub">${esc(p.name||'Practice')} · ${esc(fmtDate(p.date))}${p.ranAt?'':' · not run yet'}</span></h3></div>
  <div class="revov" role="group" aria-label="Overall">${REV_OVERALL.map(([k,ic,l])=>`<button type="button" class="revbig" data-act="revOverall" data-v="${k}"><span aria-hidden="true">${ic}</span>${l}</button>`).join('')}</div>
  <div class="mlab">Each drill <span class="note">(tap what fits, skip the rest)</span></div>
  <div class="revlist">${p.drills.map((d,i)=>`<div class="revrow" data-id="${esc(d.id)}"><div class="revn"><b>${i+1}. ${esc(d.name||'Drill')}</b><small>${+d.minutes||0} min</small></div>
    <div class="revbtns"><button type="button" class="revc" data-act="revDrill" data-id="${esc(d.id)}" data-k="r" data-v="up" aria-label="Worked">👍</button><button type="button" class="revc" data-act="revDrill" data-id="${esc(d.id)}" data-k="r" data-v="down" aria-label="Didn't work">👎</button><span class="revsep"></span><button type="button" class="revc t" data-act="revDrill" data-id="${esc(d.id)}" data-k="lvl" data-v="easy">Too easy</button><button type="button" class="revc t" data-act="revDrill" data-id="${esc(d.id)}" data-k="lvl" data-v="hard">Too hard</button></div></div>`).join('')}</div>
  <label class="mlab" for="revNote">What happened <span class="note">(optional)</span></label><textarea id="revNote" rows="2" maxlength="600" placeholder="For example: lots of standing in lines, passing was sloppy, the game at the end was a hit">${esc(r.note)}</textarea>
  <label class="mlab" for="revNext">Work on next time <span class="note">(optional)</span></label><input id="revNext" maxlength="200" placeholder="For example: ${esc(TERM.ball)} support, finishing, communication" value="${esc(r.next)}">
  <label class="revask"><input type="checkbox" id="revAsk"${ask?' checked':''}> Ask me after every practice</label>
  <div class="row"><button type="button" class="btn" data-act="closeModal">${fromFinish?'Skip':'Cancel'}</button><span style="flex:1"></span><button type="button" class="btn pri" data-act="revSave">Save review</button></div>`);
  modal.querySelector('.mcard').classList.add('revcard'); revChips(); }
function revChips(){ const r=G.revDraft; if(!r) return;
  document.querySelectorAll('#modal [data-act=revOverall]').forEach(b=>{ const on=b.dataset.v===r.overall; b.classList.toggle('on',on); b.setAttribute('aria-pressed',String(on)); });
  document.querySelectorAll('#modal [data-act=revDrill]').forEach(b=>{ const x=r.drills[b.dataset.id]||{}, on=x[b.dataset.k]===b.dataset.v; b.classList.toggle('on',on); b.classList.toggle('dn',on&&b.dataset.v==='down'); b.setAttribute('aria-pressed',String(on)); }); }
// 👍/👎 on library drills: take the old review's counts off, put the new one's on.
function libCount(p,oldR,newR){ const lib=G.db.library||[];
  for(const d of p.drills){ const e=d.libId&&lib.find(x=>x.id===d.libId); if(!e) continue; const a=oldR&&oldR.drills[d.id]&&oldR.drills[d.id].r, b=newR.drills[d.id]&&newR.drills[d.id].r; if(a===b) continue;
    if(a) e[a]=Math.max(0,(e[a]||0)-1); if(b){ e[b]=(e[b]||0)+1; e.rated=Date.now(); } } }
export function reviewSave(){ const r=G.revDraft, p=r&&G.db.plans.find(x=>x.id===r.plan); if(!p){ closeModal(); return; }
  const ask=$('#revAsk'); if(ask&&(G.settings.reviewAsk!==false)!==ask.checked){ G.settings.reviewAsk=ask.checked; saveSettings(); }
  const nr=normReview({at:(p.review&&p.review.at)||Date.now(),edited:p.review?Date.now():0,overall:r.overall,drills:r.drills,note:($('#revNote')||{}).value||'',next:($('#revNext')||{}).value||''});
  const c=revCounts(nr);
  if(!nr.overall&&!c.up&&!c.down&&!c.easy&&!c.hard&&!nr.note&&!nr.next){ toast('Tap at least one thing first, or Skip'); return; }
  libCount(p,p.review,nr); p.review=nr; if(p===G.plan) touch(); else p.updated=Date.now(); saveNow(); G.revDraft=null; renderAll();
  reviewDone(p); }
// After saving: make the next practice.
function reviewDone(p){ const c=revCounts(p.review), ed=canEdit();
  openModal(`<div class="revhead"><span aria-hidden="true">✓</span><h3>Review saved<span class="sub">${[c.up&&c.up+' 👍',c.down&&c.down+' 👎',c.easy&&c.easy+' too easy',c.hard&&c.hard+' too hard'].filter(Boolean).join(' · ')||'Notes saved'}</span></h3></div>
  ${ed?`<p class="note" style="margin-top:0">Make the next practice from what you learned:</p>
  <div class="revnext"><button type="button" class="btn revopt" data-act="revNext"><b>📄 Next practice from this one</b><small>Keeps the 👍 drills, swaps the 👎 ones for library drills, and notes which to make easier or harder. No AI needed.</small></button>
  <button type="button" class="btn revopt" data-act="aiRevPlan"><b>✨ Plan next practice with AI</b><small>A fresh plan that repeats what worked, skips what didn’t, and works on your “next time” notes.</small></button></div>`:''}
  <div class="row"><span style="flex:1"></span><button type="button" class="btn${ed?'':' pri'}" data-act="closeModal">Done</button></div>`);
  modal.querySelector('.mcard').classList.add('revcard'); }

/* ---------------- 📄 next practice from this one (no AI) ---------------- */
const stripTips=s=>String(s||'').split('\n').filter(l=>!l.startsWith(EASY_TAG)&&!l.startsWith(HARD_TAG)).join('\n').trim();
// A library or starter drill to take a 👎 drill's place: not already in the plan, not rated 👎,
// same view if possible, sharing tags with the dropped drill if it came from the library,
// best rated first, then closest in minutes. noAuto drills (hockey's body checking) are left to the coach.
function swapFor(d,used,bad){ const lib=G.db.library||[], src=d.libId&&lib.find(x=>x.id===d.libId), tags=(src&&src.tags)||[];
  const pool=[...lib,...STARTER_PACK].filter(x=>x&&x.drill&&!x.noAuto&&!used.has(keyOf({libId:x.starter?null:x.id,name:x.drill.name}))&&!used.has('n:'+String(x.drill.name||'').trim().toLowerCase())&&!bad.has(String(x.drill.name||'').trim().toLowerCase())&&!((x.down||0)>(x.up||0)));
  const score=x=>(x.drill.view===d.view?4:0)+(tags.length?3*x.tags.filter(t=>tags.includes(t)).length:0)+2*((x.up||0)-(x.down||0))-Math.abs((+x.drill.minutes||0)-(+d.minutes||0))/5;
  pool.sort((a,b)=>score(b)-score(a)); return pool[0]||null; }
function libCopy(x){ const d=clone(x.drill), map={}; d.id=uid(); if(x.starter) delete d.libId; else d.libId=x.id;
  d.objects.forEach(o=>{ const n=uid(); map[o.id]=n; o.id=n; }); d.lines.forEach(l=>{ l.id=uid(); if(l.actor) l.actor=map[l.actor]||null; }); return d; }
export function reviewNext(){ const src=G.plan, r=src&&src.review; if(!r||!canEdit()) return;
  const p=freshIds(clone(src)), ids=src.drills.map(d=>d.id), bad=badDrillNames();
  delete p.review; delete p.ai; delete p.shared; delete p.season; delete p.book; p.ranAt=0; p.absent=[]; p.groups=[]; p.date=today(); p.updated=Date.now(); p.from=src.id;
  p.name=String(src.name||'Practice').replace(/ \(next( \d+)?\)$/,'')+' (next)';
  const used=new Set(src.drills.map(keyOf)), out=[], log=[]; let freed=0;
  p.drills.forEach((d,i)=>{ const x=r.drills[ids[i]]||{}; d.notes=stripTips(d.notes);
    if(x.r==='down'){ const s=swapFor(d,used,bad);
      if(s){ const n=libCopy(s); n.minutes=+d.minutes||n.minutes; used.add(keyOf(n)); out.push(n); log.push({t:'swap',from:d.name,d:n}); }
      else { freed+=+d.minutes||0; log.push({t:'drop',from:d.name}); }
      return; }
    if(x.lvl==='easy'||x.lvl==='hard'){ d.notes=(x.lvl==='easy'?EASY_TIP:HARD_TIP)+(d.notes?'\n'+d.notes:''); log.push({t:x.lvl,d}); }
    else if(x.r==='up') log.push({t:'keep',d});
    out.push(d); });
  // Minutes from a dropped drill go to the 👍 drills (or all of them), so the practice keeps its length.
  if(freed&&out.length){ const tg=out.filter(d=>log.some(l=>l.d===d&&l.t==='keep')), to=tg.length?tg:out, each=Math.floor(freed/to.length); let rest=freed-each*to.length;
    to.forEach(d=>{ d.minutes=(+d.minutes||0)+each+(rest-->0?1:0); }); }
  if(!out.length) out.push(newDrill('Drill 1'));
  p.drills=out; G.db.plans.push(p); G.plan=p; G.drill=p.drills[0]; resetEditor(); saveNow(); renderAll();
  G.revLog={plan:p.id,log}; nextSummary(p); }
function nextSummary(p){ const L=(G.revLog&&G.revLog.log)||[], ai=!!(ACT.aiQuick&&canEdit());
  const row=(ic,t,d,q)=>`<li><span aria-hidden="true">${ic}</span><span>${t}</span>${q&&ai&&d?`<button type="button" class="btn sm" data-act="revAIfix" data-id="${esc(d.id)}" data-v="${q}">✨ ${q==='harder'?'Harder':'Easier'}</button>`:''}</li>`;
  openModal(`<div class="revhead"><span aria-hidden="true">📄</span><h3>Next practice is ready<span class="sub">${esc(p.name)} · ${p.drills.length} drill${p.drills.length===1?'':'s'} · ${sumMin(p)} min</span></h3></div>
  <ul class="revlog">${L.map(l=>l.t==='swap'?row('🔁',`Swapped <b>${esc(l.from)}</b> for <b>${esc(l.d.name)}</b> from your library`):l.t==='drop'?row('✕',`Dropped <b>${esc(l.from)}</b> (no library drill to swap in); its minutes went to the 👍 drills`):l.t==='easy'?row('⬆︎',`<b>${esc(l.d.name)}</b>: note added to make it harder`,l.d,'harder'):l.t==='hard'?row('⬇︎',`<b>${esc(l.d.name)}</b>: note added to make it easier`,l.d,'easier'):row('👍',`Kept <b>${esc(l.d.name)}</b>`)).join('')||'<li>Same drills as last time.</li>'}</ul>
  <p class="note">It is a normal plan: change anything you like.${ai?' ✨ Harder / Easier redraws that drill with AI.':''} Your old plan and its review are kept.</p>
  <div class="row"><span style="flex:1"></span><button type="button" class="btn pri" data-act="closeModal">Done</button></div>`);
  modal.querySelector('.mcard').classList.add('revcard'); }

/* ---------------- ✨ Plan a practice: "Use my reviews" ---------------- */
// ai.js calls G.reviewChipH() for the switch and G.reviewPrompt() for the words to send.
G.revFor=null; // the plan whose review "Plan next practice with AI" came from
const revRecent=()=>{ const f=G.revFor&&G.db.plans.find(p=>p.id===G.revFor&&p.review); const list=reviewedPlans(3).filter(p=>Date.now()-p.review.at<60*864e5); return f?[f,...list.filter(p=>p!==f)].slice(0,3):list; };
G.revChip=[];
G.reviewChipH=()=>{ const l=G.revChip=revRecent(); G.revFor=null; if(!l.length) return ''; const p=l[0], c=revCounts(p.review);
  return `<label class="revuse"><input type="checkbox" id="aiRevUse" checked><span>📝 Use my review${l.length>1?'s':''} of <b>${esc(p.name)}</b>${l.length>1?` and ${l.length-1} more`:''} <small>${[c.up&&c.up+' 👍',c.down&&c.down+' 👎',p.review.next&&'next: '+esc(p.review.next)].filter(Boolean).join(' · ')}</small></span></label>`; };
G.reviewPrompt=()=>{ const cb=$('#aiRevUse'), l=G.revChip||[]; if(!cb||!cb.checked||!l.length) return '';
  return `\n\nWHAT THE COACH LEARNED FROM RECENT PRACTICES (newest first). Use it: keep drills that worked (the same drill or one like it), do not repeat drills that did not work, make too-easy drills harder and too-hard drills easier, and give time to what the coach wants to work on next.\n- `+l.map(revSummary).join('\n- '); };

/* ---------------- Plans panel row and menus ---------------- */
// Under the practice's total: the review, or a button to add one once the practice was run.
G.hooks.drawer.push(()=>{ const tm=$('#totalMin'); if(!tm||!G.plan) return; let el=$('#revRow'); if(!el){ el=document.createElement('div'); el.id='revRow'; tm.parentNode.after(el); }
  const p=G.plan, r=p.review, c=revCounts(r), ov=r&&ovOf(r.overall);
  el.hidden=!(r||(p.ranAt&&canEdit()));
  el.innerHTML=r?`<button class="revsum" data-act="revOpen" title="Edit the review"><span aria-hidden="true">📝</span><span>${ov?ov[1]+' '+ov[2]:'Reviewed'}${c.up?' · '+c.up+' 👍':''}${c.down?' · '+c.down+' 👎':''}${c.easy+c.hard?' · '+(c.easy+c.hard)+' to adjust':''}</span></button>${canEdit()?'<button class="sm" data-act="revNext" title="A copy that keeps what worked and fixes the rest">📄 Next practice</button>':''}`
    :p.ranAt?'<button class="sm" data-act="revOpen">📝 Review this practice</button>':''; });
G.reviewMenuH=()=>canEdit()?`<button role="menuitem" data-act="revOpen"><span class="mic">📝</span>${G.plan&&G.plan.review?'Edit practice review':'Review practice'}</button>`:'';
// Run practice → Finish 🏁 asks how it went (Settings: the "Ask me after every practice" box).
G.onFinish=()=>{ if(G.settings.reviewAsk===false||!canEdit()) return; setTimeout(()=>{ if(!G.run&&!modal.classList.contains('show')) reviewOpen(true); },700); };

Object.assign(ACT,{
  revOpen:()=>reviewOpen(false), revSave:reviewSave, revNext:()=>{ if(G.plan&&G.plan.review) reviewNext(); else reviewOpen(false); },
  revOverall:b=>{ const r=G.revDraft; if(!r) return; r.overall=r.overall===b.dataset.v?'':b.dataset.v; revChips(); },
  revDrill:b=>{ const r=G.revDraft; if(!r) return; const x=r.drills[b.dataset.id]||(r.drills[b.dataset.id]={r:'',lvl:''}); x[b.dataset.k]=x[b.dataset.k]===b.dataset.v?'':b.dataset.v; revChips(); },
  aiRevPlan:()=>{ G.revFor=G.plan&&G.plan.review?G.plan.id:null; closeModal(); if(ACT.aiPlanOpen) ACT.aiPlanOpen(); },
  revAIfix:b=>{ const d=G.plan.drills.find(x=>x.id===b.dataset.id); if(!d||!ACT.aiQuick) return; closeModal(); openDrill(d.id); ACT.aiQuick({dataset:{v:b.dataset.v}}); } });

(()=>{ const st=document.createElement('style'); st.textContent=`.revcard{max-width:560px}
.revhead{display:flex;gap:10px;align-items:flex-start;margin-bottom:8px}.revhead>span{font-size:26px;line-height:1}.revhead h3{margin:0}.revhead .sub{display:block;font-size:13px;font-weight:500;color:var(--muted);margin-top:2px}
.revov{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:4px 0 10px}
.revbig{display:flex;flex-direction:column;align-items:center;gap:2px;border:2px solid #cbd5e1;background:#fff;border-radius:14px;padding:8px 4px;font:inherit;font-weight:700;font-size:15px;color:#334155;min-height:64px;cursor:pointer;touch-action:manipulation}
.revbig span{font-size:26px;line-height:1.1}.revbig.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,#fff);color:#0f172a}
.revlist{max-height:min(42vh,380px);overflow:auto;border:1px solid #e2e8f0;border-radius:12px;margin:2px 0 8px}
.revrow{display:flex;align-items:center;gap:8px;padding:7px 10px;border-bottom:1px solid #f1f5f9}.revrow:last-child{border-bottom:0}
.revn{flex:1;min-width:0}.revn b{display:block;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.revn small{color:var(--muted);font-size:12px}
.revbtns{display:flex;align-items:center;gap:4px;flex:0 0 auto}.revsep{width:4px}
.revc{min-width:44px;min-height:40px;border:1px solid #cbd5e1;background:#fff;border-radius:10px;font:inherit;font-size:19px;padding:0 6px;cursor:pointer;touch-action:manipulation}
.revc.t{font-size:12.5px;font-weight:600;color:#334155;padding:0 8px}
.revc.on{background:#dcfce7;border-color:#16a34a}.revc.on.dn{background:#fee2e2;border-color:#dc2626}.revc.t.on{background:#fef3c7;border-color:#d97706;color:#78350f}
.revcard textarea,.revcard input:not([type=checkbox]){width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:8px;font:inherit;font-size:15px;margin-bottom:6px}
.revask{display:flex;align-items:center;gap:8px;font-size:13.5px;color:#334155;margin:4px 0 2px}
.revnext{display:flex;flex-direction:column;gap:8px;margin:4px 0 6px}.revopt{display:flex;flex-direction:column;align-items:flex-start;text-align:left;padding:10px 12px;height:auto;white-space:normal}.revopt b{font-size:15px}.revopt small{color:var(--muted);font-weight:400;font-size:12.5px;margin-top:2px}
.revlog{list-style:none;margin:0 0 8px;padding:0}.revlog li{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #f1f5f9;font-size:14px}.revlog li>span:nth-child(2){flex:1}.revlog li>span:first-child{width:22px;text-align:center}
#revRow{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 2px}#revRow[hidden]{display:none}
.revsum{display:flex;align-items:center;gap:6px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:10px;padding:4px 10px;font:inherit;font-size:13px;color:#334155;cursor:pointer}
.revuse{display:flex;align-items:flex-start;gap:8px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:8px 10px;margin:2px 0 8px;font-size:13.5px;color:#14532d}.revuse input{margin-top:2px}.revuse small{display:block;color:#166534}
@media (max-width:520px){.revlist{max-height:none;overflow:visible}.revrow{flex-wrap:wrap;padding:7px 8px}.revn{flex:1 1 100%}.revbtns{flex:1 1 100%}.revbtns .revc{flex:1;min-width:0}.revc.t{font-size:12px;padding:0 4px}.revbig{min-height:58px;font-size:14px}}`; document.head.append(st); })();
