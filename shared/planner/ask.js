// 💬 Ask: a help chat that answers questions from the guide (how-to.html, built from
// HOW-TO-USE.md). Everything runs on the device: no server, no AI service, no account,
// and it works offline because the service worker already keeps how-to.html.
//
// How it answers:
//  1. The first time it opens, it loads how-to.html and splits it into small pieces:
//     each paragraph, each list item and each table row, remembering the section it
//     sits in (for example "7. Drawing lines › Line types") and that section's link.
//  2. A question is cut into words. Filler words ("what", "is", "the") are dropped and
//     the rest are trimmed to a stem ("types" → "type", "skating" → "skat"). Common
//     other words are added at lower weight ("delete" also looks for "remove").
//  3. Every piece is scored with BM25, the ranking formula search engines use: rare
//     words count more than common ones, a word in the section heading counts too,
//     words next to each other in the same order earn a bonus, and pieces that hold
//     more of the question's words win. The best piece is the answer, with up to two
//     more if they score close to it, each with a link to that spot in the full guide.
import { G } from './g.js';
import { GUIDE, closeMenu, openModal } from './menu.js';
import { modal } from './state.js';
import { SPORT } from 'sport/sport.js';
import { esc } from './util.js';

/* ================= words ================= */
const ASK_STOP=new Set(('a an and are as at be been but by can could did do does doing for from get got had has have how i if in into is it its '+
  'just me my mine of on or our please should so than that the their them then there these they this those to too us was we were what '+
  'when where which while who why will with would you your yours app tell show explain mean means meaning way want need know find use using used').split(' '));
// Other words people use for the same thing. The guide's own word comes first.
const ASK_SYN=[['delete','remove','erase','trash','discard','clear'],['export','backup','back','save','download'],['import','load','restore'],
  ['copy','duplicate','paste','clone'],['undo','redo','mistake','revert'],['move','drag','reposition'],['password','lock','locked','unlock','protect'],
  ['sync','synchronize','devices','cloud','gist'],['print','printer','pdf','paper'],['video','movie','mp4','record','recording','film'],
  ['puck','ball'],['rink','field','ice','pitch'],['player','skater','kid','athlete'],['zoom','pinch','magnify','enlarge'],['offline','internet','wifi','connection'],
  ['iphone','phone','mobile'],['ipad','tablet'],['mac','computer','laptop','desktop','keyboard'],['roster','names','name','jersey'],
  ['animation','animate','play','playback'],['step','order','sequence'],['speed','slow','fast','faster','slower'],['text','label','caption','words'],
  ['gear','cone','cones','equipment','tire','pylon'],['net','goal','nets','goals'],['color','colour'],['drill','exercise'],['plan','practice','session'],
  ['share','send','link'],['screen','pick','hold'],['pivot','turn'],['stop','halt'],['pass','passing'],['shot','shoot','shooting'],
  ['settings','preferences','options'],['template','templates'],['library','saved'],['line','arrow','path'],['install','home','add']];
const ASK_SYNMAP=new Map(); for(const g of ASK_SYN) for(const w of g) ASK_SYNMAP.set(askStem(w),g.map(askStem));
export function askStem(w){
  if(w.length<=3) return w;
  let s=w.replace(/'s$/,'');
  if(/ies$/.test(s)&&s.length>4) s=s.slice(0,-3)+'y';
  else if(/(sses|xes|ches|shes)$/.test(s)) s=s.slice(0,-2);
  else if(/[^su]s$/.test(s)) s=s.slice(0,-1);
  if(/ation$/.test(s)&&s.length>6) s=s.slice(0,-3);          // animation → animat
  else if(/ate$/.test(s)&&s.length>5) s=s.slice(0,-1);        // animate → animat
  else if(/ing$/.test(s)&&s.length>5) s=s.slice(0,-3);
  else if(/ed$/.test(s)&&s.length>4) s=s.slice(0,-2);
  if(/([bdfgklmnprt])\1$/.test(s)) s=s.slice(0,-1);
  return s; }
export const askWords=t=>(t.toLowerCase().replace(/[’']/g,"'").match(/[a-z0-9']+/g)||[]).map(w=>w.replace(/^'+|'+$/g,'')).filter(Boolean);
const askTerms=t=>askWords(t).filter(w=>!ASK_STOP.has(w)).map(askStem);

/* ================= the guide, in pieces ================= */
G.askIdx=null;
async function askLoad(){
  if(G.askIdx) return G.askIdx;
  const res=await fetch(GUIDE); if(!res.ok) throw new Error('guide '+res.status);
  G.askIdx=askIndex(new DOMParser().parseFromString(await res.text(),'text/html'));
  return G.askIdx; }
// Exported for the tests: builds the index from a parsed how-to.html.
export function askIndex(doc){
  const main=doc.querySelector('main')||doc.body, docs=[];
  let h2='', h2id='', h3='', h3id='';
  const add=(el,html,text)=>{ const terms=askTerms(text); if(terms.length<2) return;
    const head=h3?`${h2} › ${h3}`:h2;
    docs.push({html,text,head,id:h3id||h2id,terms,headTerms:new Set(askTerms(h2+' '+h3))}); };
  const kids=[...main.children];
  for(let k=0;k<kids.length;k++){
    const el=kids[k], tag=el.tagName;
    if(tag==='H1'){ continue; }
    if(tag==='H2'){ h2=el.textContent.trim(); h2id=el.id; h3=''; h3id=''; continue; }
    if(tag==='H3'||tag==='H4'){ h3=el.textContent.trim(); h3id=el.id; continue; }
    // the contents list, and the guide's own section about this chat (its example questions would win every search)
    if(/^contents$/i.test(h2)||!h2||/^ask-a-question/.test(h3id)) continue;
    // "The full plan prints:" means nothing alone, so a lead-in ending in a colon keeps its list.
    const next=kids[k+1];
    if(tag==='P'&&/:\s*$/.test(el.textContent)&&next&&/^(UL|OL)$/.test(next.tagName)){ add(el,el.innerHTML+next.outerHTML,el.textContent+' '+next.textContent); k++; continue; }
    if(tag==='P') add(el,el.innerHTML,el.textContent);
    else if(tag==='UL'||tag==='OL'){ [...el.children].forEach((li,i)=>add(li,(tag==='OL'?`<b>${i+1}.</b> `:'')+li.innerHTML,li.textContent)); }
    else if(el.querySelector&&el.querySelector('table')){
      const t=el.querySelector('table'), heads=[...t.querySelectorAll('thead th')].map(th=>th.textContent.trim());
      for(const tr of t.querySelectorAll('tbody tr')){ const c=[...tr.children];
        const html=`<b>${c[0].innerHTML}</b>`+c.slice(1).map((td,i)=>`<span class="akv"><i>${esc(heads[i+1]||'')}</i> ${td.innerHTML}</span>`).join('');
        add(tr,html,c.map(td=>td.textContent).join(' . ')); } }
  }
  const N=docs.length, df=new Map(); let total=0;
  for(const d of docs){ total+=d.terms.length; d.tf=new Map(); for(const t of d.terms) d.tf.set(t,(d.tf.get(t)||0)+1); for(const t of new Set([...d.terms,...d.headTerms])) df.set(t,(df.get(t)||0)+1); }
  return {docs,N,df,avg:total/Math.max(1,N)}; }

/* ================= ranking ================= */
export function askSearch(idx,q){
  const qt=[...new Set(askTerms(q))];
  if(!qt.length) return {hits:[],qt};
  const idf=t=>{ const n=idx.df.get(t)||0; return Math.log(1+(idx.N-n+.5)/(n+.5)); };
  // each question word, with its other words at lower weight
  const want=qt.map(t=>{ const alts=new Map([[t,1]]); for(const s of ASK_SYNMAP.get(t)||[]) if(!alts.has(s)) alts.set(s,.45); return alts; });
  const k1=1.2, b=.75, scored=[];
  for(const d of idx.docs){
    let s=0, got=0;
    for(const alts of want){ let best=0;
      for(const [t,w] of alts){ const tf=d.tf.get(t)||0, inHead=d.headTerms.has(t);
        if(!tf&&!inHead) continue;
        const body=tf?tf*(k1+1)/(tf+k1*(1-b+b*d.terms.length/idx.avg)):0;
        best=Math.max(best,w*idf(t)*(body+(inHead?.7:0))); }
      if(best>0) got++; s+=best; }
    if(!s) continue;
    // words next to each other in the same order ("end screen", "board pass")
    for(let i=0;i<qt.length-1;i++){ for(let j=0;j<d.terms.length-1;j++) if(d.terms[j]===qt[i]&&d.terms[j+1]===qt[i+1]){ s+=.6*(idf(qt[i])+idf(qt[i+1]))/2; break; } }
    s*=.35+.65*(got/qt.length)**1.5;
    scored.push({d,s,got}); }
  scored.sort((a,b)=>b.s-a.s);
  const top=scored[0];
  if(!top||top.s<1.2||top.got/qt.length<.34) return {hits:[],qt};
  const hits=[top];
  for(const h of scored.slice(1)){ if(hits.length>=3||h.s<top.s*.55) break; if(!hits.some(x=>x.d.text===h.d.text)) hits.push(h); }
  return {hits,qt}; }

/* ================= chat window ================= */
const ASK_CSS=`@media (max-width:599px){#btnAsk{display:none}}
.mcard.ask{max-width:520px;height:min(640px,88vh);display:flex;flex-direction:column;padding:0;overflow:hidden}
.ask .ahead{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--line,#e2e8f0)}
.ask .ahead h3{margin:0;font-size:17px;flex:1}
.ask .ahead .sub{display:block;font-size:12px;font-weight:400;color:var(--muted,#64748b)}
.ask .alog{flex:1;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch;background:var(--soft,#f8fafc)}
.ask .msg{max-width:92%;padding:9px 12px;border-radius:14px;line-height:1.45;font-size:14.5px;overflow-wrap:anywhere}
.ask .msg.me{align-self:flex-end;background:var(--accent,#2563eb);color:#fff;border-bottom-right-radius:4px}
.ask .msg.bot{align-self:flex-start;background:#fff;border:1px solid var(--line,#e2e8f0);border-bottom-left-radius:4px}
.ask .msg.bot p{margin:0 0 6px}.ask .msg.bot p:last-child{margin:0}
.ask .ans+.ans{margin-top:10px;padding-top:10px;border-top:1px dashed var(--line,#e2e8f0)}
.ask .ans .where{display:flex;gap:6px;align-items:baseline;justify-content:space-between;font-size:12px;color:var(--muted,#64748b);margin-bottom:3px}
.ask .ans .where a{white-space:nowrap;font-weight:600;color:var(--accent,#2563eb);text-decoration:none}
.ask .ans ul,.ask .ans ol{margin:4px 0;padding-left:18px}
.ask .akv{display:block;margin-top:2px}.ask .akv i{font-style:normal;color:var(--muted,#64748b);font-size:12.5px;margin-right:4px}
.ask .ans code{background:#f1f5f9;border-radius:4px;padding:0 4px}
.ask .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.ask .chips button{border:1px solid #bfdbfe;background:var(--accentBg,#dbeafe);color:#1e3a8a;border-radius:999px;padding:5px 10px;font-size:13px;font-weight:600;text-align:left}
.ask form{display:flex;gap:8px;padding:10px 12px;padding-bottom:calc(10px + env(safe-area-inset-bottom));border-top:1px solid var(--line,#e2e8f0);background:#fff}
.ask form input{flex:1;min-width:0;height:40px;border:1px solid #cbd5e1;border-radius:10px;padding:0 12px;font-size:16px}
.ask form .btn{height:40px}
@media (max-width:560px){#modal:has(.mcard.ask){padding:0;align-items:flex-end}.mcard.ask{max-width:none;height:min(92vh,100%);border-radius:16px 16px 0 0}}`;
const askStarters=()=>[`What is the End: Screen line type?`,`How do I animate a drill?`,`How do I move plans to my iPad?`,`How do I print a plan?`,`How do I add player names?`];
G.askLog=null;   // this visit's chat, so closing and reopening keeps it
export function openAsk(){
  closeMenu();
  openModal(`<div class="ahead"><span style="font-size:22px" aria-hidden="true">💬</span><h3>Ask a question<span class="sub">Answers come from the How to use guide</span></h3><button class="btn" data-act="closeModal">Close</button></div>
    <div class="alog" id="askLog" role="log" aria-live="polite"></div>
    <form id="askForm"><input id="askIn" type="text" enterkeyhint="send" autocomplete="off" placeholder="Type a question…" aria-label="Your question"><button class="btn pri">Ask</button></form>`);
  modal.querySelector('.mcard').classList.add('ask');
  const log=document.getElementById('askLog'), inp=document.getElementById('askIn');
  if(!G.askLog) G.askLog=[{who:'bot',html:`<p>Hi! Ask me anything about the ${esc(SPORT.name)} planner and I'll find the answer in the guide. For example:</p>`+askChips(askStarters())}];
  log.innerHTML=G.askLog.map(askBubble).join(''); log.scrollTop=log.scrollHeight;
  document.getElementById('askForm').addEventListener('submit',e=>{ e.preventDefault(); const q=inp.value.trim(); if(!q) return; inp.value=''; askAnswer(q); });
  log.addEventListener('click',e=>{ const b=e.target.closest('button[data-q]'); if(b) askAnswer(b.dataset.q); });
  // On a phone the keyboard would cover half the chat; focus only where there's a real keyboard.
  if(matchMedia('(hover:hover) and (pointer:fine)').matches) setTimeout(()=>inp.focus(),50);
  askLoad().catch(()=>{});   // start reading the guide while they type
}
const askChips=qs=>`<div class="chips">${qs.map(q=>`<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>`;
const askBubble=m=>`<div class="msg ${m.who}">${m.html}</div>`;
function askPush(m){ G.askLog.push(m); const log=document.getElementById('askLog'); if(!log) return; log.insertAdjacentHTML('beforeend',askBubble(m));
  const last=log.lastElementChild; if(m.who==='bot'&&last.offsetHeight>log.clientHeight*.7) log.scrollTop=last.offsetTop-log.offsetTop-8; else log.scrollTop=log.scrollHeight; }
// Links inside the guide point at #sections of how-to.html; send them there in a new tab.
const askLinks=html=>html.replace(/href="#([^"]*)"/g,(_,id)=>`href="${GUIDE}#${id}" target="_blank" rel="noopener"`);
export async function askAnswer(q){
  askPush({who:'me',html:esc(q)});
  if(/^\s*(hi|hello|hey|yo|thanks?|thank you|thx|ok|okay|cool|great)\b[\s!.]*$/i.test(q)){
    askPush({who:'bot',html:/^\s*(t|o|c|g)/i.test(q)?`<p>You're welcome! Ask another question any time.</p>`:`<p>Hi! What would you like to know?</p>`+askChips(askStarters().slice(0,3))}); return; }
  let idx; try{ idx=await askLoad(); }
  catch(e){ askPush({who:'bot',html:`<p>I couldn't open the guide just now. It needs one visit with internet before it works offline. <a href="${GUIDE}" target="_blank" rel="noopener">Open the full guide</a></p>`}); return; }
  const {hits}=askSearch(idx,q);
  if(!hits.length){
    askPush({who:'bot',html:`<p>I couldn't find that in the guide. Try other words, like the name of a button or tool, or browse the <a href="${GUIDE}" target="_blank" rel="noopener">full guide</a>.</p>`+askChips(askStarters().slice(1,4))}); return; }
  askPush({who:'bot',html:hits.map((h,i)=>`<div class="ans">${i===1?'<div class="where" style="margin-bottom:6px"><b>Also in the guide</b></div>':''}<div class="where"><span>${esc(h.d.head)}</span><a href="${GUIDE}#${esc(h.d.id)}" target="_blank" rel="noopener">Open in guide ↗</a></div><div>${askLinks(h.d.html)}</div></div>`).join('')});
}
// Tests and the dev console: what would the chat answer? → [{head, text, id, score}]
// (In the built app it is a global, askTop('…'). Don't also put it on G: boot.js mirrors
// G's keys onto window and a same-named global function can't be redefined.)
export async function askTop(q){ const {hits}=askSearch(await askLoad(),q); return hits.map(h=>({head:h.d.head,text:h.d.text,id:h.d.id,score:+h.s.toFixed(2)})); }
// The chat's styles, and a ? button in the top bar beside ⋯. Phones hide the ? (it would
// squeeze the drill picker to nothing) and use ⋯ → 💬 Ask a question instead.
(()=>{ const st=document.createElement('style'); st.id='askCss'; st.textContent=ASK_CSS; document.head.appendChild(st);
  const more=document.getElementById('btnMore'); if(!more||document.getElementById('btnAsk')) return;
  more.insertAdjacentHTML('beforebegin',`<button class="hb" id="btnAsk" data-act="ask" aria-label="Ask a question" title="Ask a question (?)">?</button>`); })();
