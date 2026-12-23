// 🦓 Hockey Officiating: the question window both quizzes use, the rulebook one (quiz.js) and the signals one (officials.js).
//
// Choices are lettered A to D, one to a line. Two ways to take a quiz:
//   Practice: the right answer, the reason and the source come up after each question.
//   Test: a choice can be changed until the next question; the score, answers and reasons come together at the end.
// On a keyboard, A to D choose and Return goes on.
import { G } from '../../shared/planner/g.js';
import { esc } from '../../shared/planner/util.js';
import { ACT } from '../../shared/planner/actions.js';
import { openModal } from '../../shared/planner/menu.js';

export const QZ={s:null}; window.QZ=QZ; // test hook
export const qzMix=a=>{ a=[...a]; for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const qzL=k=>'ABCDEFGH'[k];
// s: {icon, tools (buttons for the title row), test, qs, over(right, missed) -> the buttons at the end}
//    and, if wanted, answered(item, ok): called once per question, when its answer is final (Practice: on the pick, Test: on Next)
// a question: {item (the caller's own), text, pic (HTML above the choices), thumb (HTML beside it in the review), right, wrong:[], why, src}
export function qzStart(s){ QZ.s={...s,i:0,done:false,picks:[],qs:s.qs.map(q=>{ const opts=qzMix([q.right,...q.wrong]); return {...q,opts,ans:opts.indexOf(q.right)}; })}; qzAsk(); }
const qzNextH=()=>{ const s=QZ.s; return `<button class="btn pri" data-act="qzNext">${s.i<s.qs.length-1?'Next ▸':'See my score ▸'}</button>`; };
function qzAsk(){ const s=QZ.s, q=s.qs[s.i], n=s.qs.length; s.done=false;
  openModal(`<div class="shead qzh"><h3>${s.test?'📝':s.icon} ${s.i+1} of ${n}${s.test?' <small>Test</small>':''}</h3>${s.tools?s.tools():''}<button class="btn" data-act="closeModal">Close</button></div><div class="qzbar" aria-hidden="true">${s.qs.map((_,k)=>`<i${k<=s.i?' class="on"':''}></i>`).join('')}</div>
   <div class="qzq${q.pic?' pic':''}">${q.pic||''}<div><p class="rqq"${q.pic?' hidden':''}>${esc(q.text)}</p><div class="qzo" role="group" aria-label="Choices">${q.opts.map((o,k)=>`<button class="btn" data-act="qzPick" data-v="${k}"${s.test?' aria-pressed="false"':''}><i>${qzL(k)}</i><span>${esc(o)}</span></button>`).join('')}</div>
   <div id="qzR" class="qzr" aria-live="polite">${s.test?'<p class="note">You can change your answer until you go on.</p>':''}</div><p class="note qzkeys">Keyboard: ${q.opts.map((_,k)=>qzL(k)).join(', ')} to choose, Return to go on.</p></div></div>`); }
const qzSettle=()=>{ const s=QZ.s, q=s.qs[s.i]; if(s.answered) s.answered(q.item,s.picks[s.i]===q.ans); };
function qzPick(k){ const s=QZ.s; if(!s||s.done&&!s.test) return; const q=s.qs[s.i], bs=[...document.querySelectorAll('.qzo .btn')], r=document.getElementById('qzR'); if(!bs[k]) return;
  s.picks[s.i]=k; s.done=true;
  if(s.test){ bs.forEach((b,j)=>b.setAttribute('aria-pressed',j===k)); if(!r.querySelector('.btn')) r.insertAdjacentHTML('beforeend',qzNextH()); }
  else { qzSettle(); const ok=k===q.ans; bs.forEach((b,j)=>{ const c=j===q.ans?'ok':j===k?'no':'off', m={ok:'✓',no:'✗'}[c]; b.classList.add(c); if(m) b.firstChild.textContent=m; });
    r.innerHTML=`<p><b class="${ok?'ok':'no'}">${ok?`✓ Right, ${qzL(k)}.`:`✗ The answer is ${qzL(q.ans)}.`}</b> ${esc(q.why)}${q.src?` <small>${esc(q.src)}</small>`:''}</p>${qzNextH()}`; }
  r.lastElementChild.scrollIntoView({block:'nearest'}); }
function qzOver(){ const s=QZ.s, n=s.qs.length, bad=s.qs.filter((q,k)=>s.picks[k]!==q.ans), right=n-bad.length, foot=s.over(right,bad.map(q=>q.item));
  const line=(q,k)=>{ const p=s.picks[k], ok=p===q.ans; return `<div class="qzv">${q.thumb||''}<p><b class="${ok?'ok':'no'}">${ok?'✓':'✗'} ${k+1}. ${esc(q.text)}</b><br>${ok?`You said ${qzL(p)}: ${esc(q.opts[p])}.`:`You said ${qzL(p)}: ${esc(q.opts[p])}.<br><b>The answer is ${qzL(q.ans)}: ${esc(q.right)}.</b>`} ${esc(q.why)}${q.src?` <small>${esc(q.src)}</small>`:''}</p></div>`; };
  const list=s.qs.map((q,k)=>s.test||bad.includes(q)?line(q,k):'').join('');
  QZ.s=null; openModal(`<h3>${s.icon} ${right} of ${n} right</h3><p style="margin:4px 0 6px">${bad.length?(s.test?'Your answers:':'Look at these again:'):'Every one right.'}</p>${list?`<div class="rqm">${list}</div>`:''}<div class="row">${foot}</div>`); }
ACT.qzPick=b=>qzPick(+b.dataset.v);
ACT.qzNext=()=>{ const s=QZ.s; if(!s||!s.done) return; if(s.test) qzSettle(); if(++s.i<s.qs.length) qzAsk(); else qzOver(); };
document.addEventListener('keydown',e=>{ const s=QZ.s, t=e.target; if(!s||!document.querySelector('#modal.show .qzo')||e.metaKey||e.ctrlKey||e.altKey||e.repeat) return;
  const k=/^[a-h]$/i.test(e.key)?e.key.toUpperCase().charCodeAt(0)-65:-1; if(k>=0&&k<s.qs[s.i].opts.length){ e.preventDefault(); qzPick(k); return; }
  // Return on Close, Arrows or a choice not picked yet presses that button, as anywhere else.
  if(e.key!=='Enter'||!s.done) return; const b=t.closest&&t.closest('#modal .btn'); if(b&&!(b.dataset.act==='qzNext'||b.dataset.act==='qzPick'&&(!s.test||+b.dataset.v===s.picks[s.i]))) return;
  e.preventDefault(); ACT.qzNext(); });

// 🙋 Practice or 📝 Test, for the rulebook quiz's list of parts. Remembered on this device.
export const qzTest=()=>G.settings.ofQuizTest===true;
const qzCss=document.createElement('style'); qzCss.textContent=`.qzh h3{white-space:nowrap}.qzh h3 small{font-size:12.5px;font-weight:700;color:#1d4ed8;background:#dbeafe;border-radius:99px;padding:2px 9px;margin-left:4px;vertical-align:2px}
.qzbar{display:flex;gap:4px;margin:8px 0 12px}.qzbar i{flex:1;height:5px;border-radius:9px;background:#e2e8f0}.qzbar i.on{background:#1d4ed8}
.rqq{font-size:18px;font-weight:700;line-height:1.35;margin:6px 0 12px}
.qzo{display:grid;gap:8px}.qzo .btn{display:flex;align-items:center;gap:11px;width:100%;height:auto;min-height:48px;padding:7px 11px;white-space:normal;text-align:left;font-size:15.5px;font-weight:700;line-height:1.25;border-radius:12px}
.qzo i{flex:0 0 32px;height:32px;box-sizing:border-box;border-radius:50%;border:2px solid #94a3b8;display:grid;place-items:center;font-style:normal;font-size:15px;font-weight:800;color:#334155;background:#fff}
.qzo .btn[aria-pressed=true]{border-color:#1d4ed8;background:#eff6ff;color:#0f172a}.qzo .btn[aria-pressed=true] i,.qzo .ok i,.qzo .no i{border-color:transparent;color:#fff;background:#1d4ed8}
.qzo .btn.ok{background:#dcfce7;border-color:#16a34a}.qzo .ok i{background:#15803d}.qzo .btn.no{background:#fee2e2;border-color:#dc2626}.qzo .no i{background:#b91c1c}.qzo .off{opacity:.5}
.qzr{min-height:96px}.qzr p{font-size:14.5px;line-height:1.4;margin:10px 0 8px}.qzr b.ok,.rqm b.ok{color:#15803d}.qzr b.no,.rqm b.no{color:#b91c1c}.qzr small,.rqm small{color:#475569;white-space:nowrap}.qzr .btn.pri{min-height:44px;scroll-margin-bottom:14px}
.qzkeys{display:none;margin:8px 0 0}@media (hover:hover) and (pointer:fine){.qzkeys{display:block}}
.rqm{max-height:52vh;overflow:auto;margin-bottom:8px}.rqm p{margin:0 0 10px;font-size:14.5px;line-height:1.4}.qzv{display:flex;gap:10px}.qzv p{flex:1;min-width:0}.qzv sg-clip{flex:0 0 66px;height:88px}
.qzseg{display:flex;gap:3px;background:#e2e8f0;border-radius:11px;padding:3px;margin:0 0 6px}.qzseg button{flex:1;min-height:42px;border:0;border-radius:9px;background:none;font:inherit;font-weight:700;font-size:14.5px;color:#334155}.qzseg button[aria-pressed=true]{background:#fff;color:#0f172a;box-shadow:0 1px 3px rgba(15,23,42,.25)}
.qzq.pic sg-clip{height:min(320px,32vh);margin:0 auto 10px}
@media (max-width:420px){.qzq.pic sg-clip{height:min(320px,24vh)}.qzh:has([data-act=sgArrows]){gap:6px}.qzh:has([data-act=sgArrows]) h3{font-size:16px}.qzh:has([data-act=sgArrows]) h3 small{display:none}.qzh .btn{padding-left:8px;padding-right:8px}.qzr{min-height:88px}}
@media (max-height:520px) and (min-width:560px){.mcard:has(.qzq.pic){max-width:680px}.qzq.pic{display:flex;gap:14px}.qzq.pic>div{flex:1}.qzq.pic sg-clip{flex:0 0 auto;height:min(300px,58vh);margin:0}}@media (max-height:520px){.qzbar{margin:5px 0 8px}.qzo{gap:5px}.qzo .btn{min-height:44px;padding-top:4px;padding-bottom:4px}.qzr{min-height:0}.qzr p{margin:6px 0}}`; document.head.append(qzCss);
