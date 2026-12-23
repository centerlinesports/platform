// 🦓 Hockey Officiating: the rulebook quiz (questions in quizdata.js, the question window in quizui.js). Ten at a time, from one
// part of the rulebook or all of it, as practice or as a test. The best score of each part is kept on this device.
import { G } from '../../shared/planner/g.js';
import { esc } from '../../shared/planner/util.js';
import { ACT } from '../../shared/planner/actions.js';
import { saveSettings } from '../../shared/planner/data.js';
import { closeDrawer } from '../../shared/planner/files.js';
import { openModal } from '../../shared/planner/menu.js';
import { OFP_RUN, opScore } from './offprog.js';
import { OF_QUIZ } from './quizdata.js';
import { qzMix, qzStart, qzTest } from './quizui.js';

const rqSrc=s=>/^\d/.test(s)?'Rule '+s:s; // a rule number, or the officials manual it comes from
let rqLast=[]; // the questions missed last time
const rqAll=()=>OF_QUIZ.flatMap(([, ,q])=>q), rqBest=()=>G.settings.ofQuiz||{};
export const rqCount=()=>rqAll().length;
const rqBtn=(v,icon,name,n)=>{ const b=rqBest()[name]; return `<button class="btn" data-act="rqGo" data-v="${v}"><b>${icon} ${esc(name)}</b><span>${n} questions${b!=null?` · best ${b} of 10`:''}</span></button>`; };
const rqModeH=()=>`<div class="qzseg" role="group" aria-label="How to take it"><button data-act="rqMode" data-v="0" aria-pressed="${!qzTest()}">🙋 Practice</button><button data-act="rqMode" data-v="1" aria-pressed="${qzTest()}">📝 Test</button></div><p class="note" style="margin:0 0 8px">Ten questions at a time. ${qzTest()?'You see your score, the answers and the reasons at the end.':'Each answer shows the reason and the rule number.'}</p>`;
ACT.rqMode=b=>{ G.settings.ofQuizTest=b.dataset.v==='1'; saveSettings(); document.getElementById('rqMode').innerHTML=rqModeH(); };
ACT.rqOpen=()=>{ closeDrawer(); openModal(`<div class="shead" style="margin-bottom:6px"><h3>📖 Rulebook quiz</h3><button class="btn" data-act="closeModal">Close</button></div><div id="rqMode">${rqModeH()}</div><div class="plist">${rqBtn('all','🎲','All of it',rqAll().length)}${OF_QUIZ.map(([n,i,q],k)=>rqBtn(k,i,n,q.length)).join('')}</div><p class="note">2025-29 USA Hockey rules, in our own words. Your league may have its own rules on top. Not affiliated with USA Hockey; the current rulebook has the last word.</p>`); };
function rqStart(v,part,qs){ qzStart({icon:'📖',test:qzTest(),qs:qs.map(q=>({item:q,text:q[0],right:q[1],wrong:q[2],why:q[3],src:rqSrc(q[4])})),answered:(q,ok)=>opScore({mode:'quiz',id:q[0],ok}),over:(right,miss)=>{ rqLast=miss;
  if(v!=='miss'&&qs.length===10&&!(rqBest()[part]>=right)){ G.settings.ofQuiz={...rqBest(),[part]:right}; saveSettings(); }
  return `<button class="btn" data-act="rqOpen">All parts</button><button class="btn" data-act="opOpen">📈 My progress</button>${miss.length?'<button class="btn" data-act="rqMiss">Only the ones I missed</button>':''}${v!=='miss'?`<button class="btn pri" data-act="rqGo" data-v="${v}">Go again</button>`:''}`; }}); }
ACT.rqGo=b=>{ const v=b.dataset.v, P=v==='all'?['All of it','🎲',rqAll()]:OF_QUIZ[+v]; if(P) rqStart(v,P[0],qzMix(P[2]).slice(0,10)); };
// 📈 My progress starts a quiz with just the questions to practice.
OFP_RUN.quiz=qs=>rqStart('miss','',qzMix(qs));
ACT.rqMiss=()=>{ if(rqLast.length) rqStart('miss','',qzMix(rqLast)); };
