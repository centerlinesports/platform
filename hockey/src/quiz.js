// 🦓 Hockey Officiating: the rulebook quiz (questions in quizdata.js). Ten at a time, from one part of the rulebook or all
// of it. The ones you miss come back at the end, and the best score of each part is kept on this device.
import { G } from '../../shared/planner/g.js';
import { esc } from '../../shared/planner/util.js';
import { ACT } from '../../shared/planner/actions.js';
import { saveSettings } from '../../shared/planner/data.js';
import { closeDrawer } from '../../shared/planner/files.js';
import { openModal } from '../../shared/planner/menu.js';
import { OF_QUIZ } from './quizdata.js';

const rqSrc=s=>/^\d/.test(s)?'Rule '+s:s; // a rule number, or the officials manual it comes from
let rq=null; // {part, qs, i, right, miss}
const rqMix=a=>{ a=[...a]; for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const rqAll=()=>OF_QUIZ.flatMap(([, ,q])=>q), rqBest=()=>G.settings.ofQuiz||{};
export const rqCount=()=>rqAll().length;
const rqBtn=(v,icon,name,n)=>{ const b=rqBest()[name]; return `<button class="btn" data-act="rqGo" data-v="${v}"><b>${icon} ${esc(name)}</b><span>${n} questions${b!=null?` · best ${b} of 10`:''}</span></button>`; };
ACT.rqOpen=()=>{ rq=null; closeDrawer(); openModal(`<div class="shead" style="margin-bottom:6px"><h3>📖 Rulebook quiz</h3><button class="btn" data-act="closeModal">Close</button></div><p class="note" style="margin:0 0 8px">Ten questions at a time. Each answer shows the reason and the rule number.</p><div class="plist">${rqBtn('all','🎲','All of it',rqAll().length)}${OF_QUIZ.map(([n,i,q],k)=>rqBtn(k,i,n,q.length)).join('')}</div><p class="note">2025-29 USA Hockey rules, in our own words. Your league may have its own rules on top. Not affiliated with USA Hockey; the current rulebook has the last word.</p>`); };
ACT.rqGo=b=>{ const v=b.dataset.v, P=v==='all'?['All of it','🎲',rqAll()]:OF_QUIZ[+v]; if(!P) return; rq={v,part:P[0],qs:rqMix(P[2]).slice(0,10),i:0,right:0,miss:[]}; rqAsk(); };
function rqAsk(){ const q=rq.qs[rq.i]; rq.done=false; rq.opts=rqMix([q[1],...q[2]]);
  openModal(`<div class="shead"><h3>📖 ${rq.i+1} of ${rq.qs.length}</h3><button class="btn" data-act="closeModal">Close</button></div><p class="rqq">${esc(q[0])}</p><div class="sgo rqo">${rq.opts.map((o,k)=>`<button class="btn" data-act="rqAns" data-v="${k}">${esc(o)}</button>`).join('')}</div><div id="rqR" class="sgr" aria-live="polite"></div>`); }
ACT.rqAns=b=>{ if(!rq||rq.done) return; const q=rq.qs[rq.i], ok=rq.opts[+b.dataset.v]===q[1]; rq.done=true; if(ok) rq.right++; else rq.miss.push(q);
  document.querySelectorAll('.rqo .btn').forEach((x,k)=>{ if(rq.opts[k]===q[1]) x.classList.add('sgok'); else if(x===b) x.classList.add('sgno'); });
  document.getElementById('rqR').innerHTML=`<p><b>${ok?'✓ Right':'✗ Not this time'}.</b> ${esc(q[3])} <small>${esc(rqSrc(q[4]))}</small></p><button class="btn pri" data-act="rqNext">${rq.i<rq.qs.length-1?'Next ▸':'See my score ▸'}</button>`; };
ACT.rqNext=()=>{ if(!rq||!rq.done) return; if(++rq.i<rq.qs.length){ rqAsk(); return; } const {right,qs,miss,part,v}=rq;
  if(v!=='miss'&&qs.length===10&&!(rqBest()[part]>=right)){ G.settings.ofQuiz={...rqBest(),[part]:right}; saveSettings(); } rq.last=miss;
  openModal(`<h3>📖 ${right} of ${qs.length} right</h3>${miss.length?`<p style="margin:4px 0 6px">Look at these again:</p><div class="rqm">${miss.map(q=>`<p><b>${esc(q[0])}</b><br>${esc(q[1])}. <small>${esc(rqSrc(q[4]))}</small></p>`).join('')}</div>`:'<p style="margin:4px 0 8px">Every one right.</p>'}<div class="row"><button class="btn" data-act="rqOpen">All parts</button>${miss.length?'<button class="btn" data-act="rqMiss">Only the ones I missed</button>':''}${v!=='miss'?`<button class="btn pri" data-act="rqGo" data-v="${v}">Go again</button>`:''}</div>`); };
ACT.rqMiss=()=>{ if(!rq||!rq.last||!rq.last.length) return; rq={v:'miss',part:'',qs:rqMix(rq.last),i:0,right:0,miss:[]}; rqAsk(); };
const rqCss=document.createElement('style'); rqCss.textContent='.rqq{font-size:18px;font-weight:700;line-height:1.35;margin:6px 0 12px}.rqo .btn{font-size:15px;padding:8px 10px;line-height:1.25}.rqm{max-height:46vh;overflow:auto;margin-bottom:8px}.rqm p{margin:0 0 9px;font-size:14.5px;line-height:1.4}.rqm small,.sgr small{color:#475569;white-space:nowrap}@media (max-width:420px){.rqo{grid-template-columns:1fr}}'; document.head.append(rqCss);
