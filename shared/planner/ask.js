// 💬 Ask a question in the practice planners: the shared help chat (shared/help-chat.js,
// which explains how it answers) in a modal, plus the planner's own entry points:
// ⋯ → Ask a question, a ? in the top bar on wide screens, and the ? key (actions.js).
import { GUIDE, closeMenu, openModal } from './menu.js';
import { modal } from './state.js';
import { SPORT } from 'sport/sport.js';
import { createHelpChat } from '../help-chat.js';

// Words coaches use for the same thing as the guide.
const ASK_SYN=[['puck','ball'],['rink','field','ice','pitch','court','floor'],['player','skater','kid','athlete'],['zoom','pinch','magnify','enlarge'],
  ['roster','jersey'],['animation','animate','play','playback'],['step','order','sequence'],['speed','slow','fast','faster','slower'],
  ['text','label','caption','words'],['gear','cone','cones','equipment','tire','pylon'],['net','goal','nets','goals','goalpost','goalposts','uprights','hoop','hoops','basket','baskets','rim'],['drill','exercise'],
  ['plan','practice','session'],['screen','pick','hold'],['pivot','turn'],['stop','halt'],['pass','passing'],['lane','lanes','wedge','shaded'],['referee','ref','refs','official','officials','linesman','linesmen','zebra'],['shot','shoot','shooting','kick','punt','kicking'],['route','routes','pattern'],['block','blocking','blocker'],['motion','shift'],['snap','handoff','pitch','toss'],
  ['template','templates'],['library','saved'],['line','arrow','path'],['video','movie','mp4','record','recording','film']];
export const askChat=createHelpChat({ guide:GUIDE, app:`the ${SPORT.name} planner`, synonyms:ASK_SYN,
  starters:['What is the End: Screen line type?','How do I animate a drill?','How do I move plans to my iPad?','How do I print a plan?','How do I add player names?'] });
// Tests and the dev console: askTop('question') → the ranked pieces with scores.
// (Don't put it on G: boot.js mirrors G's keys onto window, and a same-named global
// function can't be redefined.)
export const askTop=q=>askChat.top(q);

const ASK_CSS=`@media (max-width:599px){#btnAsk{display:none}}
.mcard.ask{max-width:520px;height:min(640px,88vh);display:flex;flex-direction:column;padding:0;overflow:hidden}
.ask .ahead{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--line,#e2e8f0)}
.ask .ahead h3{margin:0;font-size:17px;flex:1}
.ask .ahead .sub{display:block;font-size:12px;font-weight:400;color:var(--muted,#64748b)}
.ask .hc .chips button{border-color:#bfdbfe;color:#1e3a8a}
@media (max-width:560px){#modal:has(.mcard.ask){padding:0;align-items:flex-end}.mcard.ask{max-width:none;height:min(92vh,100%);border-radius:16px 16px 0 0}}`;
export function openAsk(){
  closeMenu();
  openModal(`<div class="ahead"><span style="font-size:22px" aria-hidden="true">💬</span><h3>Ask a question<span class="sub">Answers come from the How to use guide</span></h3><button class="btn" data-act="closeModal">Close</button></div><div id="askBody"></div>`);
  modal.querySelector('.mcard').classList.add('ask');
  askChat.mount(document.getElementById('askBody'));
}
// The styles, and a ? button in the top bar beside ⋯. Phones hide the ? (it would
// squeeze the drill picker to nothing) and use ⋯ → 💬 Ask a question instead.
(()=>{ const st=document.createElement('style'); st.id='askCss'; st.textContent=ASK_CSS; document.head.appendChild(st);
  const more=document.getElementById('btnMore'); if(!more||document.getElementById('btnAsk')) return;
  more.insertAdjacentHTML('beforebegin',`<button class="hb" id="btnAsk" data-act="ask" aria-label="Ask a question" title="Ask a question (?)">?</button>`); })();
