// 💬 Ask a question: the help chat every Center Line Sports app shares. It answers
// questions from the app's own guide (how-to.html, built from HOW-TO-USE.md).
// Everything runs on the device: no server, no AI service, no account, and it works
// offline because each app's service worker already keeps how-to.html.
//
// This file is the one copy to edit. The practice planners import it through
// shared/planner/ask.js and their builds inline it. golf/helpchat.js must be a
// byte-for-byte copy (node golf/build.mjs writes it; its --check fails otherwise).
// It has no imports and every top-level name starts with hc/HC, so it fits in one
// shared script scope.
//
// How it answers:
//  1. The first time, it loads how-to.html and splits it into small pieces: each
//     paragraph, list item and table row (a lead-in ending in ":" keeps its list),
//     remembering its section (for example "7. Drawing lines › Line types") and link.
//  2. A question is cut into words. Filler words ("what", "is", "the") are dropped
//     and the rest trimmed to a stem ("types" → "type", "animation" → "animat").
//     Other words for the same thing are added at lower weight ("delete" also
//     looks for "remove").
//  3. Every piece is scored with BM25, the ranking formula search engines use: rare
//     words count more than common ones, a word in the section heading counts too,
//     words next to each other in the same order earn a bonus, and pieces that hold
//     more of the question's words win. The best piece is the answer, with up to two
//     more if they score close to it, each linked to that spot in the full guide.
//
// ✨ AI answers (optional, cfg.ai): when an app passes cfg.ai, the chat gets an
// "✨ AI answers" switch. With it on, a question goes to an AI model together with the
// whole guide as plain text (hcGuideText), so the model answers in its own words from
// the guide and points at the exact menu or button. The app supplies the call (the
// coach's own key, or the copy-and-paste Claude app relay): this file never talks to a
// network by itself. The guide search above still runs on every AI answer and shows
// as "In the guide" links, so the coach can check the answer against the guide, and
// it is the answer whenever the AI can't be reached. Without cfg.ai nothing changes.
//   cfg.ai = { ready()        true when a key or the Claude app is set up
//              call(system,user,signal)  resolves with the model's text
//              setup()        html for a "set up AI" bubble (its buttons use data-hcact)
//              act(name,btn)  a click on a [data-hcact] button in the chat
//              context()      a few lines on what the coach sees now (level, screen)
//              via()          a short label for the switch ("Claude, your key")
//              store          localStorage key for the switch (on/off)
//              defaultOn()    the switch before the coach first flips it }
//
// Usage: const chat = createHelpChat({ guide:'how-to.html', app:'Golf Stats',
//   starters:['How do I …?'], synonyms:[['putt','putting']] });
//   chat.mount(el)  draws the chat (log + question box) inside el, a flex column
//   chat.top(q)     the ranked pieces for a question (tests, dev console)
//   chat.say(html)  add a bot bubble (cfg.ai setup steps use it)
//   chat.aiPrompt(q) the system and user text an AI answer would send (tests)

/* ================= words ================= */
const HC_STOP=new Set(('a an and are as at be been but by can could did do does doing for from get got had has have how i if in into is it its '+
  'just me my mine of on or our please should so than that the their them then there these they this those to too us was we were what '+
  'when where which while who why will with would you your yours app tell show explain mean means meaning way want need know find use using used work works worked out').split(' '));
// Other words people use for the same thing, for every app. Each app adds its own.
const HC_SYN=[['delete','remove','erase','trash','discard','clear'],['export','backup','back','save','download'],['import','load','restore'],
  ['copy','duplicate','paste','clone'],['undo','redo','mistake','revert'],['move','drag','reposition'],['password','lock','locked','unlock','protect'],
  ['sync','synchronize','devices','cloud','gist'],['print','printer','pdf','paper'],['share','send','link'],['settings','preferences','options'],
  ['offline','internet','wifi','connection'],['iphone','phone','mobile'],['ipad','tablet'],['mac','computer','laptop','desktop','keyboard'],
  ['color','colour'],['install','home','add'],['name','names','rename']];
export function hcStem(w){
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
  if(/[^aeiou]e$/.test(s)&&s.length>3) s=s.slice(0,-1);       // move/moving → mov, share/sharing → shar
  return s; }
export const hcWords=t=>(t.toLowerCase().replace(/[’']/g,"'").match(/[a-z0-9']+/g)||[]).map(w=>w.replace(/^'+|'+$/g,'')).filter(Boolean);
export const hcTerms=t=>hcWords(t).filter(w=>!HC_STOP.has(w)).map(hcStem);
const hcEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ================= the guide, in pieces ================= */
// Builds the index from a parsed how-to.html. The contents list and the guide's own
// "Ask a question" section are left out (its example questions would win every search).
export function hcIndex(doc){
  const main=doc.querySelector('main')||doc.body, docs=[];
  let h2='', h2id='', h3='', h3id='', inAsk=false;
  // key: a table row's first cell (the thing the row is about, like "End: Screen")
  const add=(html,text,key='')=>{ const terms=hcTerms(text); if(terms.length<2) return;
    docs.push({html,text,head:h3?`${h2} › ${h3}`:h2,id:h3id||h2id,terms,headTerms:new Set(hcTerms(h2+' '+h3)),keyTerms:new Set(hcTerms(key))}); };
  const kids=[...main.children];
  for(let k=0;k<kids.length;k++){
    const el=kids[k], tag=el.tagName;
    if(tag==='H1') continue;
    // The guide's own "Ask a question" section (with its subsections) is left out.
    if(tag==='H2'){ h2=el.textContent.trim(); h2id=el.id; h3=''; h3id=''; inAsk=/^ask-a-question/.test(h2id.replace(/^\d+-/,'')); continue; }
    if(tag==='H3'){ h3=el.textContent.trim(); h3id=el.id; inAsk=/^ask-a-question/.test(h3id); continue; }
    if(tag==='H4'){ h3=el.textContent.trim(); h3id=el.id; continue; }
    if(/^contents$/i.test(h2)||!h2||inAsk) continue;
    // "The full plan prints:" means nothing alone, so a lead-in ending in a colon keeps its list.
    const next=kids[k+1];
    if(tag==='P'&&/:\s*$/.test(el.textContent)&&next&&/^(UL|OL)$/.test(next.tagName)){ add(el.innerHTML+next.outerHTML,el.textContent+' '+next.textContent); k++; continue; }
    if(tag==='P') add(el.innerHTML,el.textContent);
    else if(tag==='UL'||tag==='OL') [...el.children].forEach((li,i)=>add((tag==='OL'?`<b>${i+1}.</b> `:'')+li.innerHTML,li.textContent));
    else if(el.querySelector&&el.querySelector('table')){
      const t=el.querySelector('table'), heads=[...t.querySelectorAll('thead th')].map(th=>th.textContent.trim());
      for(const tr of t.querySelectorAll('tbody tr')){ const c=[...tr.children];
        add(`<b>${c[0].innerHTML}</b>`+c.slice(1).map((td,i)=>`<span class="hckv"><i>${hcEsc(heads[i+1]||'')}</i> ${td.innerHTML}</span>`).join(''),
          c.map(td=>td.textContent).join(' . '),c[0].textContent); } }
  }
  const df=new Map(); let total=0;
  for(const d of docs){ total+=d.terms.length; d.tf=new Map(); for(const t of d.terms) d.tf.set(t,(d.tf.get(t)||0)+1); for(const t of new Set([...d.terms,...d.headTerms])) df.set(t,(df.get(t)||0)+1); }
  return {docs,N:docs.length,df,avg:total/Math.max(1,docs.length)}; }

/* ================= ranking ================= */
// syn: Map of stem → the stems of its other words.
export function hcSearch(idx,q,syn){
  const qt=[...new Set(hcTerms(q))];
  if(!qt.length) return [];
  const idf=t=>{ const n=idx.df.get(t)||0; return Math.log(1+(idx.N-n+.5)/(n+.5)); };
  const want=qt.map(t=>{ const alts=new Map([[t,1]]); for(const s of (syn&&syn.get(t))||[]) if(!alts.has(s)) alts.set(s,.45); return alts; });
  const k1=1.2, b=.75, scored=[];
  for(const d of idx.docs){
    let s=0, got=0;
    for(const alts of want){ let best=0;
      for(const [t,w] of alts){ const tf=d.tf.get(t)||0, inHead=d.headTerms.has(t);
        if(!tf&&!inHead) continue;
        const body=tf?tf*(k1+1)/(tf+k1*(1-b+b*d.terms.length/idx.avg)):0;
        best=Math.max(best,w*idf(t)*(body+(inHead?.7:0)+(d.keyTerms.has(t)?.6:0))); }
      if(best>0) got++; s+=best; }
    if(!s) continue;
    // words next to each other in the same order ("end screen", "board pass")
    for(let i=0;i<qt.length-1;i++) for(let j=0;j<d.terms.length-1;j++) if(d.terms[j]===qt[i]&&d.terms[j+1]===qt[i+1]){ s+=.6*(idf(qt[i])+idf(qt[i+1]))/2; break; }
    s*=.35+.65*(got/qt.length)**1.5;
    scored.push({d,s,got}); }
  scored.sort((a,b)=>b.s-a.s);
  const top=scored[0];
  if(!top||top.s<1.2||top.got/qt.length<.34) return [];
  const hits=[top];
  for(const h of scored.slice(1)){ if(hits.length>=3||h.s<top.s*.55) break; if(!hits.some(x=>x.d.text===h.d.text)) hits.push(h); }
  return hits; }

/* ================= the guide as text, for AI answers ================= */
// The whole guide as compact plain text: each heading as "## Title {#id}" so the model can
// name the section to link, lists as "- ", tables as "a | b | c" rows. Only the contents
// list is left out. About 15 to 25 thousand tokens for a planner's guide.
export function hcGuideText(doc){
  const main=doc.querySelector('main')||doc.body, out=[]; let skip=false;
  const t=el=>el.textContent.replace(/\s+/g,' ').trim();
  for(const el of main.children){ const tag=el.tagName;
    if(/^H[1-4]$/.test(tag)){ skip=tag==='H2'&&/^contents$/i.test(t(el)); if(!skip) out.push('\n'+'#'.repeat(Math.max(1,+tag[1]))+' '+t(el)+(el.id?` {#${el.id}}`:'')); continue; }
    if(skip) continue;
    if(tag==='UL'||tag==='OL') [...el.children].forEach((li,i)=>out.push((tag==='OL'?(i+1)+'. ':'- ')+t(li)));
    else if(el.querySelector&&el.querySelector('table')) for(const tr of el.querySelectorAll('tr')) out.push([...tr.children].map(t).join(' | '));
    else if(tag==='HR') continue;
    else { const x=t(el); if(x) out.push(tag==='BLOCKQUOTE'?'> '+x:x); } }
  return out.join('\n').replace(/\n{3,}/g,'\n\n').trim(); }
// What the model is told. The answer comes back as JSON so every service (and the
// copy-and-paste Claude app) returns the same shape.
export const hcAiRules=app=>`You are the built-in help for ${app}, a web app. Answer the user's question about how to use the app, using ONLY the app's guide below. The user is a coach or player using the app right now, often on a phone at the rink or field.

HOW TO ANSWER
- Short and practical: 1 to 5 sentences, or a few numbered steps when it is a how-to. Plain words, no jargon.
- Name the exact buttons, menus and paths the guide uses, in bold, for example **⋯ → Export this plan** or **⚙︎ Settings → Look**. Use the same emoji and symbols as the guide.
- Mention the device difference only when it matters (Mac, iPad, iPhone, Android).
- Use what the user sees now (their level, screen and device, given with the question). If a feature is hidden at their level, say which level shows it and how to switch (⚙︎ Settings → Level), or that they can tick 👁 Show everything.
- If the guide does not cover it, say so in one sentence and suggest the closest thing it does cover. Never invent buttons, menus, settings or features.
- Formatting: **bold**, numbered lines "1. ", bullet lines "- ". No headings, no tables, no links in the text.

Reply with ONLY one JSON object, no other text: {"answer":"…","see":["section-id", …]}
"see" lists 1 to 3 guide section ids (the {#id} after a heading) where the answer comes from, best first.`;
// A small, safe Markdown subset for AI answers: escape first, then **bold**, *italic*,
// \`code\`, and "1. " / "- " lines as lists.
export function hcMd(src){
  const inl=x=>hcEsc(x).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=[\s).,!?:;]|$)/g,'$1<i>$2</i>').replace(/`([^`]+)`/g,'<code>$1</code>');
  const out=[]; let list=null;
  for(const raw of String(src||'').replace(/\r/g,'').split('\n')){ const l=raw.trim();
    const m=l.match(/^(\d+)[.)]\s+(.*)$/)||l.match(/^[-•*]\s+(.*)$/), kind=m?(m.length===3?'ol':'ul'):null;
    if(kind){ if(!list||list.kind!==kind){ list={kind,items:[]}; out.push(list); } list.items.push(inl(m[m.length-1])); continue; }
    list=null; if(l) out.push('<p>'+inl(l.replace(/^#+\s*/,''))+'</p>'); }
  return out.map(x=>typeof x==='string'?x:`<${x.kind}>${x.items.map(i=>`<li>${i}</li>`).join('')}</${x.kind}>`).join(''); }

/* ================= the chat ================= */
// Styles use the app's --accent, --accentBg, --line, --muted and --soft when it has them.
export const HC_CSS=`.hc{flex:1;min-height:0;display:flex;flex-direction:column}
.hc .hclog{flex:1;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch;background:var(--soft,#f8fafc)}
.hc .msg{max-width:92%;padding:9px 12px;border-radius:14px;line-height:1.45;font-size:14.5px;overflow-wrap:anywhere}
.hc .msg.me{align-self:flex-end;background:var(--accent,#2563eb);color:#fff;border-bottom-right-radius:4px}
.hc .msg.bot{align-self:flex-start;background:#fff;border:1px solid var(--line,#e2e8f0);border-bottom-left-radius:4px}
.hc .msg.bot p{margin:0 0 6px}.hc .msg.bot p:last-child{margin:0}
.hc .ans+.ans{margin-top:10px;padding-top:10px;border-top:1px dashed var(--line,#e2e8f0)}
.hc .where{display:flex;gap:6px;align-items:baseline;justify-content:space-between;font-size:12px;color:var(--muted,#64748b);margin-bottom:3px}
.hc .where a{white-space:nowrap;font-weight:600;color:var(--accent,#2563eb);text-decoration:none}
.hc .ans ul,.hc .ans ol{margin:4px 0;padding-left:18px}
.hc .hckv{display:block;margin-top:2px}.hc .hckv i{font-style:normal;color:var(--muted,#64748b);font-size:12.5px;margin-right:4px}
.hc .ans code{background:#f1f5f9;border-radius:4px;padding:0 4px}
.hc .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.hc .chips button{border:1px solid var(--line,#bfdbfe);background:var(--accentBg,#dbeafe);color:inherit;border-radius:999px;padding:5px 10px;font:inherit;font-size:13px;font-weight:600;text-align:left;cursor:pointer}
.hc .hcaibar{display:flex;align-items:center;gap:8px;padding:6px 12px;border-top:1px solid var(--line,#e2e8f0);background:#fff;font-size:13px;color:var(--muted,#64748b)}
.hc .hcaibar label{display:flex;align-items:center;gap:6px;font-weight:700;color:#0f172a;cursor:pointer;white-space:nowrap}
.hc .hcaibar input{width:18px;height:18px;margin:0;accent-color:var(--accent,#2563eb)}
.hc .hcaibar span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.hc .msg.bot.ai{border-color:#c4b5fd}
.hc .aitag{display:block;font-size:12px;font-weight:700;color:#6d28d9;margin-bottom:4px}
.hc .msg.bot ol,.hc .msg.bot ul{margin:4px 0;padding-left:20px}
.hc .see{margin-top:8px;padding-top:8px;border-top:1px dashed var(--line,#e2e8f0);font-size:12.5px;color:var(--muted,#64748b)}
.hc .see a{display:inline-block;margin:2px 8px 0 0;font-weight:600;color:var(--accent,#2563eb);text-decoration:none}
.hc .hcspin{display:inline-block;width:12px;height:12px;border:2px solid #c4b5fd;border-top-color:#6d28d9;border-radius:50%;animation:hcspin .8s linear infinite;vertical-align:-1px;margin-right:6px}
@keyframes hcspin{to{transform:rotate(360deg)}}
.hc .hcset{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.hc .hcset button,.hc .hcset a{border:1px solid var(--line,#cbd5e1);background:#fff;color:inherit;border-radius:10px;padding:6px 10px;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;text-decoration:none}
.hc .hcset .pri{background:var(--accent,#2563eb);border-color:var(--accent,#2563eb);color:#fff}
.hc .hcset input{flex:1 1 160px;min-width:0;height:34px;border:1px solid #cbd5e1;border-radius:8px;padding:0 8px;font-size:16px}
.hc .msg .err{color:#b91c1c}
.hc form{display:flex;gap:8px;padding:10px 12px;padding-bottom:calc(10px + env(safe-area-inset-bottom));border-top:1px solid var(--line,#e2e8f0);background:#fff;margin:0}
.hc form input{flex:1;min-width:0;height:40px;border:1px solid #cbd5e1;border-radius:10px;padding:0 12px;font-size:16px}
.hc form button{height:40px;padding:0 16px;border-radius:10px;border:0;background:var(--accent,#2563eb);color:#fff;font-weight:700;font-size:15px;cursor:pointer}`;
export function createHelpChat(cfg){
  const guide=cfg.guide||'how-to.html', starters=cfg.starters||[], log=[], ai=cfg.ai||null;
  const syn=new Map(); for(const g of [...HC_SYN,...(cfg.synonyms||[])]) for(const w of g){ const k=hcStem(w), cur=syn.get(k)||[]; syn.set(k,[...new Set([...cur,...g.map(hcStem)])].filter(x=>x!==k)); }
  let idx=null, text='', heads=new Map(), view=null, busy=null;
  const load=async()=>{ if(idx) return idx; const res=await fetch(guide); if(!res.ok) throw new Error('guide '+res.status);
    const doc=new DOMParser().parseFromString(await res.text(),'text/html'); idx=hcIndex(doc);
    if(ai){ text=hcGuideText(doc); for(const h of doc.querySelectorAll('h2[id],h3[id],h4[id]')) heads.set(h.id,h.textContent.trim()); }
    return idx; };
  const guideLink=(text='full guide')=>`<a href="${guide}" target="_blank" rel="noopener">${text}</a>`;
  const chips=qs=>qs.length?`<div class="chips">${qs.map(q=>`<button type="button" data-q="${hcEsc(q)}">${hcEsc(q)}</button>`).join('')}</div>`:'';
  const bubble=m=>`<div class="msg ${m.who}">${m.html}</div>`;
  // Links inside the guide point at #sections of how-to.html; send them there in a new tab.
  const links=html=>html.replace(/href="#([^"]*)"/g,(_,id)=>`href="${guide}#${id}" target="_blank" rel="noopener"`);
  const scroll=last=>{ if(last.offsetHeight>view.clientHeight*.7) view.scrollTop=last.offsetTop-view.offsetTop-8; else view.scrollTop=view.scrollHeight; };
  function push(m){ log.push(m); if(!view||!view.isConnected) return m; view.insertAdjacentHTML('beforeend',bubble(m));
    const last=view.lastElementChild; if(m.who.startsWith('bot')) scroll(last); else view.scrollTop=view.scrollHeight; return m; }
  // Replaces a bubble already in the chat (the AI's "thinking" bubble becomes its answer).
  function update(m,who,html){ m.who=who; m.html=html; if(!view||!view.isConnected) return; const el=view.children[log.indexOf(m)]; if(!el) return;
    el.outerHTML=bubble(m); scroll(view.children[log.indexOf(m)]); }
  const guideAnswer=hits=>hits.map((h,i)=>`<div class="ans">${i===1?'<div class="where" style="margin-bottom:6px"><b>Also in the guide</b></div>':''}<div class="where"><span>${hcEsc(h.d.head)}</span><a href="${guide}#${hcEsc(h.d.id)}" target="_blank" rel="noopener">Open in guide ↗</a></div><div>${links(h.d.html)}</div></div>`).join('');
  const aiOn=()=>{ if(!ai) return false; try{ const v=localStorage.getItem(ai.store); if(v==='1'||v==='0') return v==='1'; }catch(e){} return !!(ai.defaultOn&&ai.defaultOn()); };
  const aiSet=on=>{ try{ localStorage.setItem(ai.store,on?'1':'0'); }catch(e){} };
  const aiHist=[];   // the last few questions and AI answers, so "and on iPhone?" makes sense
  async function answer(q){
    push({who:'me',html:hcEsc(q)});
    if(/^\s*(hi|hello|hey|yo|thanks?|thank you|thx|ok|okay|cool|great)\b[\s!.]*$/i.test(q)){
      push({who:'bot',html:/^\s*(t|o|c|g)/i.test(q)?`<p>You're welcome! Ask another question any time.</p>`:`<p>Hi! What would you like to know?</p>`+chips(starters.slice(0,3))}); return; }
    let ix; try{ ix=await load(); }
    catch(e){ push({who:'bot',html:`<p>I couldn't open the guide just now. It needs one visit with internet before it works offline. ${guideLink('Open the full guide')}</p>`}); return; }
    const hits=hcSearch(ix,q,syn);
    if(aiOn()&&ai.ready()) return aiAnswer(q,ix,hits);
    if(!hits.length){ push({who:'bot',html:`<p>I couldn't find that in the guide. Try other words, like the name of a button or screen, or browse the ${guideLink()}.</p>`+chips(starters.slice(1,4))+(ai&&!aiOn()?`<p style="margin-top:8px">Or switch on <b>✨ AI answers</b> below and ask in your own words.</p>`:'')}); return; }
    push({who:'bot',html:guideAnswer(hits)});
  }
  // The system text (rules + the whole guide, the same every time, so a key's prompt cache
  // can keep it) and the user text (what the coach sees now, the last few turns, the question).
  function aiPrompt(q){
    const system=hcAiRules(cfg.app||'the app')+'\n\n=== THE GUIDE ===\n'+text;
    const ctx=ai.context?String(ai.context()||'').trim():'';
    const hist=aiHist.slice(-3).map(h=>`Q: ${h.q}\nA: ${h.a}`).join('\n\n');
    const user=(ctx?`WHAT THE USER SEES NOW\n${ctx}\n\n`:'')+(hist?`EARLIER IN THIS CHAT\n${hist}\n\n`:'')+`QUESTION: ${q}`;
    return {system,user}; }
  async function aiAnswer(q,ix,hits){
    if(busy) busy.abort();
    const ctl=new AbortController(); busy=ctl;
    const m=push({who:'bot ai',html:`<span class="aitag">✨ AI answer</span><span class="hcspin" aria-hidden="true"></span>Thinking… <button type="button" class="hcstop" data-hcstop="1" style="border:0;background:none;color:inherit;text-decoration:underline;font:inherit;cursor:pointer">Stop</button>`});
    const seeLinks=ids=>{ const seen=new Set(), out=[];
      for(const id of ids){ const k=String(id||'').replace(/^#/,''); if(!k||seen.has(k)||!/^[\w-]+$/.test(k)) continue; seen.add(k);
        if(heads.size&&!heads.has(k)) continue;   // an id the guide doesn't have
        const name=heads.get(k)||k.replace(/^\d+-/,'').replace(/-/g,' '); out.push(`<a href="${guide}#${hcEsc(k)}" target="_blank" rel="noopener">📖 ${hcEsc(name)} ↗</a>`); }
      for(const h of hits) if(!seen.has(h.d.id)&&out.length<3){ seen.add(h.d.id); out.push(`<a href="${guide}#${hcEsc(h.d.id)}" target="_blank" rel="noopener">📖 ${hcEsc(h.d.head)} ↗</a>`); }
      return out.length?`<div class="see">In the guide: ${out.join('')}</div>`:''; };
    try{
      const {system,user}=aiPrompt(q);
      const raw=String(await ai.call(system,user,ctl.signal)||'').trim();
      let ans=raw, see=[];
      const t=raw.replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,''), a=t.indexOf('{'), z=t.lastIndexOf('}');
      if(a>=0&&z>a){ try{ const j=JSON.parse(t.slice(a,z+1)); if(j&&typeof j.answer==='string'){ ans=j.answer; see=Array.isArray(j.see)?j.see:[]; } }catch(e){} }
      ans=ans.replace(/\\n/g,'\n').trim(); if(!ans) throw new Error('The AI sent an empty answer. Try again.');
      aiHist.push({q,a:ans.slice(0,600)}); if(aiHist.length>6) aiHist.shift();
      update(m,'bot ai',`<span class="aitag">✨ AI answer${ai.via?' · '+hcEsc(ai.via()):''}</span>${hcMd(ans)}${seeLinks(see)}`);
    }catch(e){
      const stopped=e&&e.name==='AbortError';
      const why=stopped?'Stopped.':`<span class="err">${hcEsc((e&&e.message)||String(e))}</span>`;
      update(m,'bot',`<p>${why}${hits.length?' Here is what the guide says:':''}</p>`+(hits.length?guideAnswer(hits):`<p>Browse the ${guideLink()}.</p>`));
    }finally{ if(busy===ctl) busy=null; }
  }
  const say=html=>push({who:'bot',html});
  function aiBar(){ if(!ai) return ''; const on=aiOn();
    return `<div class="hcaibar"><label><input type="checkbox" id="hcAi"${on?' checked':''}> ✨ AI answers</label><span>${on&&ai.ready()?hcEsc(ai.via?ai.via():''):on?'not set up yet':'off: answers come straight from the guide'}</span></div>`; }
  function renderBar(){ const b=view&&view.parentElement&&view.parentElement.querySelector('.hcaibar'); if(!b) return; b.outerHTML=aiBar(); wireBar(); }
  function wireBar(){ const c=view&&view.parentElement&&view.parentElement.querySelector('#hcAi'); if(!c) return;
    c.addEventListener('change',()=>{ aiSet(c.checked); renderBar();
      if(c.checked&&!ai.ready()) say(ai.setup());
      else if(c.checked) say(`<p>✨ AI answers are on. Ask in your own words. I answer from the guide${ai.via?' using '+hcEsc(ai.via()):''}, with links to the parts I used.</p>`); }); }
  function mount(el){
    if(!document.getElementById('hcCss')){ const st=document.createElement('style'); st.id='hcCss'; st.textContent=HC_CSS; document.head.appendChild(st); }
    if(!log.length) log.push({who:'bot',html:`<p>Hi! Ask me anything about ${hcEsc(cfg.app||'the app')} and I'll find the answer in the guide. For example:</p>`+chips(starters)});
    el.classList.add('hc');
    el.innerHTML=`<div class="hclog" role="log" aria-live="polite">${log.map(bubble).join('')}</div>${aiBar()}
      <form><input type="text" enterkeyhint="send" autocomplete="off" placeholder="Type a question…" aria-label="Your question"><button>Ask</button></form>`;
    view=el.querySelector('.hclog'); view.scrollTop=view.scrollHeight;
    const inp=el.querySelector('form input');
    el.querySelector('form').addEventListener('submit',e=>{ e.preventDefault(); const q=inp.value.trim(); if(!q) return; inp.value=''; answer(q); });
    view.addEventListener('click',e=>{ const b=e.target.closest('button[data-q]'); if(b){ answer(b.dataset.q); return; }
      if(e.target.closest('[data-hcstop]')){ if(busy) busy.abort(); return; }
      const x=e.target.closest('[data-hcact]'); if(x&&ai&&ai.act){ e.preventDefault(); ai.act(x.dataset.hcact,x,{say,refresh:renderBar}); } });
    wireBar();
    // On a phone the keyboard would cover half the chat; focus only where there's a real keyboard.
    if(matchMedia('(hover:hover) and (pointer:fine)').matches) setTimeout(()=>inp.focus(),50);
    load().catch(()=>{});   // start reading the guide while they type
  }
  const top=async q=>hcSearch(await load(),q,syn).map(h=>({head:h.d.head,text:h.d.text,id:h.d.id,score:+h.s.toFixed(2)}));
  return {mount,answer,top,load,say,refresh:renderBar,aiPrompt:async q=>{ await load(); return aiPrompt(q); }};
}
