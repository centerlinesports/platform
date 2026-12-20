// 💬 Ask a question in the practice planners: the shared help chat (shared/help-chat.js,
// which explains how it answers) in a modal, plus the planner's own entry points:
// ⋯ → Ask a question, a ? in the top bar on wide screens, and the ? key (actions.js).
import { GUIDE, closeMenu, openModal, openSettings } from './menu.js';
import { G } from './g.js';
import { DBNAME } from './constants.js';
import { modal } from './state.js';
import { AI_PROVIDERS, aiCall, aiHelpKey, aiKeyKind, aiLoad, aiModel, aiSave, aiUseKey } from './ai.js';
import { APP_VERSION, SPORT, TERM } from 'sport/sport.js';
import { createHelpChat } from '../help-chat.js';

// Words coaches use for the same thing as the guide.
const ASK_SYN=[['puck','ball'],['rink','field','ice','pitch','court','floor'],['player','skater','kid','athlete'],['zoom','pinch','magnify','enlarge'],
  ['roster','jersey'],['animation','animate','play','playback'],['step','order','sequence'],['speed','slow','fast','faster','slower'],
  ['text','label','caption','words'],['gear','cone','cones','equipment','tire','pylon'],['net','goal','nets','goals','goalpost','goalposts','uprights','hoop','hoops','basket','baskets','rim'],['drill','exercise'],
  ['plan','practice','session'],['screen','pick','hold'],['pivot','turn'],['stop','halt'],['pass','passing'],['lane','lanes','wedge','shaded'],['referee','ref','refs','official','officials','linesman','linesmen','zebra'],['shot','shoot','shooting','kick','punt','kicking'],['route','routes','pattern'],['block','blocking','blocker'],['motion','shift'],['snap','handoff','pitch','toss'],
  ['template','templates'],['library','saved'],['line','arrow','path'],['video','movie','mp4','record','recording','film']];

/* ---- ✨ AI answers (every level) ----
   The switch under the chat sends a question, with the whole How to use guide and what the
   coach sees now, to the AI the coach set up for the ✨ tools: their own key (Claude, ChatGPT
   or Gemini), or 🟣 their Claude app by copy and paste. Unlike the ✨ drill tools, this works
   at 🟢 Rookie and 🔵 Coach too, the Claude app included (aiHelpKey). With a Claude key the
   guide part of the request is prompt-cached (ai.js aiCall), so after the first question
   each one costs well under a cent. */
const ASK_AI_STORE=DBNAME+'.askai.v1';
const askDevice=()=>{ const w=innerWidth, touch=matchMedia('(pointer:coarse)').matches, ua=navigator.userAgent;
  if(/Android/i.test(ua)) return w<600?'Android phone':'Android tablet';
  if(/iPhone/.test(ua)||(touch&&w<600)) return 'iPhone';
  if(/iPad/.test(ua)||(touch&&/Macintosh/.test(ua))) return 'iPad';
  return 'Mac or computer'; };
// A few lines on what the coach is looking at, so answers fit their level and screen.
export function askContext(){
  // window.LEVEL, not an import: level.js imports actions.js, which imports this file.
  const LV=window.LEVEL||{level:()=>'pro',effLevel:()=>'pro',FEATURES:[]}, rank={rookie:0,coach:1,pro:2};
  const lv=LV.effLevel(), cur=LV.level(), L={rookie:'🟢 Rookie',coach:'🔵 Coach',pro:'🟣 Pro'}[cur]||cur;
  const hidden=LV.FEATURES.filter(f=>f.id!=='aiapp'&&rank[f.min]>rank[lv]&&(!f.has||(()=>{ try{ return f.has(); }catch(e){ return true; } })())).map(f=>`${f.say} (${f.min==='pro'?'🟣 Pro':'🔵 Coach'})`);
  const s=aiLoad(), book=!!(G.plan&&G.plan.book);
  return [`App: ${SPORT.name} planner, version ${APP_VERSION}, on ${askDevice()} (screen ${innerWidth} wide).`,
    `Level: ${L}${lv!==cur?' with 👁 Show everything on':''}.`+(hidden.length?` Hidden at this level: ${hidden.join('; ')}.`:' Everything shows.'),
    `Screen: ${book?'the Playbook tab':'a practice plan'}${G.plan?` "${G.plan.name||''}"`:''}${G.drill?`, ${book?'play':'drill'} "${G.drill.name||''}" open`:''}${G.cam==='3d'?', 🧊 3D view on':''}.`,
    `AI for the ✨ tools: ${s.provider==='app'?'the Claude app (copy and paste)':s.keys[s.provider]?AI_PROVIDERS[s.provider].short+' key saved':'not set up'}.`].join('\n'); }
const askAI={ store:ASK_AI_STORE,
  ready:()=>!!aiHelpKey(aiLoad()),
  defaultOn:()=>{ const s=aiLoad(); return s.provider!=='app'&&!!s.keys[s.provider]; },
  via:()=>{ const s=aiLoad(); return s.provider==='app'?'your Claude app':AI_PROVIDERS[s.provider].short+', your key'; },
  context:askContext,
  call:(system,user,signal)=>{ const s=aiLoad(), key=aiHelpKey(s); if(!key) return Promise.reject(new Error('AI isn’t set up on this device yet.'));
    return aiCall(s.provider,key,aiModel(s),system,user,signal); },
  setup:()=>`<p><b>✨ AI answers</b> need an AI to ask. Pick one (you can change it later):</p>
    <div class="hcset"><button type="button" class="pri" data-hcact="app">🟣 Use my Claude app</button><button type="button" data-hcact="paste">📋 Paste an AI key</button>${!window.LEVEL||window.LEVEL.shows('ai')?'<button type="button" data-hcact="settings">⚙︎ AI settings</button>':''}</div>
    <p class="note" style="margin:8px 0 0;font-size:12.5px"><b>Claude app:</b> free with your Claude subscription; you copy each question across and paste the answer back. <b>Key:</b> answers come right here, about 12¢ for the first question on Claude Opus and under 1¢ for the next ones (Sonnet and Haiku cost less). Keys: <a href="${AI_PROVIDERS.claude.keyUrl}" target="_blank" rel="noopener">Claude</a>, <a href="${AI_PROVIDERS.openai.keyUrl}" target="_blank" rel="noopener">ChatGPT</a>, <a href="${AI_PROVIDERS.gemini.keyUrl}" target="_blank" rel="noopener">Gemini</a> (free tier).</p>`,
  act:async(name,btn,{say,refresh})=>{
    if(name==='app'){ const t=aiLoad(); t.provider='app'; if(!aiSave(t)) return; refresh(); say(`<p>🟣 Done: AI answers use your Claude app. Ask a question, then follow the steps that pop up.</p>`); return; }
    if(name==='paste'){ let v=''; try{ v=await navigator.clipboard.readText(); }catch(e){}
      if(v&&aiKeyKind(v.trim())) return askKey(v,say,refresh);
      say(`<p>Paste the key here (it stays on this device):</p><div class="hcset" data-hckey="1"><input type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="sk-ant-…, sk-… or AIza…" aria-label="AI key"><button type="button" class="pri" data-hcact="key">Save</button></div>`); return; }
    if(name==='key'){ const f=btn.closest('[data-hckey]'), i=f&&f.querySelector('input'); return askKey(i?i.value:'',say,refresh); }
    if(name==='settings') openSettings('ai'); } };
async function askKey(v,say,refresh){
  const k=String(v||'').trim();
  if(!aiKeyKind(k)){ say(`<p class="err">That doesn’t look like an AI key. Claude keys start with sk-ant-, ChatGPT keys with sk-, Gemini keys with AIza.</p>`); return; }
  say(`<p>Checking the key…</p>`);
  const ok=await aiUseKey(k); refresh();
  say(ok?`<p>✓ The ${AI_PROVIDERS[aiLoad().provider].short} key works. Ask away.</p>`:`<p class="err">That key didn’t work. Check that it was copied whole and that the account has credit, then try again.</p>`); }
export const askChat=createHelpChat({ guide:GUIDE, app:`the ${SPORT.name} planner`, synonyms:ASK_SYN, ai:askAI,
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
  openModal(`<div class="ahead"><span style="font-size:22px" aria-hidden="true">💬</span><h3>Ask a question<span class="sub">Answers come from the How to use guide, or ✨ AI that knows it</span></h3><button class="btn" data-act="closeModal">Close</button></div><div id="askBody"></div>`);
  modal.querySelector('.mcard').classList.add('ask');
  askChat.mount(document.getElementById('askBody'));
}
// The styles, and a ? button in the top bar beside ⋯. Phones hide the ? (it would
// squeeze the drill picker to nothing) and use ⋯ → 💬 Ask a question instead.
(()=>{ const st=document.createElement('style'); st.id='askCss'; st.textContent=ASK_CSS; document.head.appendChild(st);
  const more=document.getElementById('btnMore'); if(!more||document.getElementById('btnAsk')) return;
  more.insertAdjacentHTML('beforebegin',`<button class="hb" id="btnAsk" data-act="ask" aria-label="Ask a question" title="Ask a question (?)">?</button>`); })();
