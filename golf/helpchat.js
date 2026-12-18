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
// Usage: const chat = createHelpChat({ guide:'how-to.html', app:'Golf Stats',
//   starters:['How do I …?'], synonyms:[['putt','putting']] });
//   chat.mount(el)  draws the chat (log + question box) inside el, a flex column
//   chat.top(q)     the ranked pieces for a question (tests, dev console)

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
  let h2='', h2id='', h3='', h3id='';
  // key: a table row's first cell (the thing the row is about, like "End: Screen")
  const add=(html,text,key='')=>{ const terms=hcTerms(text); if(terms.length<2) return;
    docs.push({html,text,head:h3?`${h2} › ${h3}`:h2,id:h3id||h2id,terms,headTerms:new Set(hcTerms(h2+' '+h3)),keyTerms:new Set(hcTerms(key))}); };
  const kids=[...main.children];
  for(let k=0;k<kids.length;k++){
    const el=kids[k], tag=el.tagName;
    if(tag==='H1') continue;
    if(tag==='H2'){ h2=el.textContent.trim(); h2id=el.id; h3=''; h3id=''; continue; }
    if(tag==='H3'||tag==='H4'){ h3=el.textContent.trim(); h3id=el.id; continue; }
    if(/^contents$/i.test(h2)||!h2||/^ask-a-question/.test(h3id||h2id.replace(/^\d+-/,''))) continue;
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
.hc form{display:flex;gap:8px;padding:10px 12px;padding-bottom:calc(10px + env(safe-area-inset-bottom));border-top:1px solid var(--line,#e2e8f0);background:#fff;margin:0}
.hc form input{flex:1;min-width:0;height:40px;border:1px solid #cbd5e1;border-radius:10px;padding:0 12px;font-size:16px}
.hc form button{height:40px;padding:0 16px;border-radius:10px;border:0;background:var(--accent,#2563eb);color:#fff;font-weight:700;font-size:15px;cursor:pointer}`;
export function createHelpChat(cfg){
  const guide=cfg.guide||'how-to.html', starters=cfg.starters||[], log=[];
  const syn=new Map(); for(const g of [...HC_SYN,...(cfg.synonyms||[])]) for(const w of g){ const k=hcStem(w), cur=syn.get(k)||[]; syn.set(k,[...new Set([...cur,...g.map(hcStem)])].filter(x=>x!==k)); }
  let idx=null, view=null;
  const load=async()=>{ if(idx) return idx; const res=await fetch(guide); if(!res.ok) throw new Error('guide '+res.status);
    idx=hcIndex(new DOMParser().parseFromString(await res.text(),'text/html')); return idx; };
  const guideLink=(text='full guide')=>`<a href="${guide}" target="_blank" rel="noopener">${text}</a>`;
  const chips=qs=>qs.length?`<div class="chips">${qs.map(q=>`<button type="button" data-q="${hcEsc(q)}">${hcEsc(q)}</button>`).join('')}</div>`:'';
  const bubble=m=>`<div class="msg ${m.who}">${m.html}</div>`;
  // Links inside the guide point at #sections of how-to.html; send them there in a new tab.
  const links=html=>html.replace(/href="#([^"]*)"/g,(_,id)=>`href="${guide}#${id}" target="_blank" rel="noopener"`);
  function push(m){ log.push(m); if(!view||!view.isConnected) return; view.insertAdjacentHTML('beforeend',bubble(m));
    const last=view.lastElementChild; if(m.who==='bot'&&last.offsetHeight>view.clientHeight*.7) view.scrollTop=last.offsetTop-view.offsetTop-8; else view.scrollTop=view.scrollHeight; }
  async function answer(q){
    push({who:'me',html:hcEsc(q)});
    if(/^\s*(hi|hello|hey|yo|thanks?|thank you|thx|ok|okay|cool|great)\b[\s!.]*$/i.test(q)){
      push({who:'bot',html:/^\s*(t|o|c|g)/i.test(q)?`<p>You're welcome! Ask another question any time.</p>`:`<p>Hi! What would you like to know?</p>`+chips(starters.slice(0,3))}); return; }
    let ix; try{ ix=await load(); }
    catch(e){ push({who:'bot',html:`<p>I couldn't open the guide just now. It needs one visit with internet before it works offline. ${guideLink('Open the full guide')}</p>`}); return; }
    const hits=hcSearch(ix,q,syn);
    if(!hits.length){ push({who:'bot',html:`<p>I couldn't find that in the guide. Try other words, like the name of a button or screen, or browse the ${guideLink()}.</p>`+chips(starters.slice(1,4))}); return; }
    push({who:'bot',html:hits.map((h,i)=>`<div class="ans">${i===1?'<div class="where" style="margin-bottom:6px"><b>Also in the guide</b></div>':''}<div class="where"><span>${hcEsc(h.d.head)}</span><a href="${guide}#${hcEsc(h.d.id)}" target="_blank" rel="noopener">Open in guide ↗</a></div><div>${links(h.d.html)}</div></div>`).join('')});
  }
  function mount(el){
    if(!document.getElementById('hcCss')){ const st=document.createElement('style'); st.id='hcCss'; st.textContent=HC_CSS; document.head.appendChild(st); }
    if(!log.length) log.push({who:'bot',html:`<p>Hi! Ask me anything about ${hcEsc(cfg.app||'the app')} and I'll find the answer in the guide. For example:</p>`+chips(starters)});
    el.classList.add('hc');
    el.innerHTML=`<div class="hclog" role="log" aria-live="polite">${log.map(bubble).join('')}</div>
      <form><input type="text" enterkeyhint="send" autocomplete="off" placeholder="Type a question…" aria-label="Your question"><button>Ask</button></form>`;
    view=el.querySelector('.hclog'); view.scrollTop=view.scrollHeight;
    const inp=el.querySelector('input');
    el.querySelector('form').addEventListener('submit',e=>{ e.preventDefault(); const q=inp.value.trim(); if(!q) return; inp.value=''; answer(q); });
    view.addEventListener('click',e=>{ const b=e.target.closest('button[data-q]'); if(b) answer(b.dataset.q); });
    // On a phone the keyboard would cover half the chat; focus only where there's a real keyboard.
    if(matchMedia('(hover:hover) and (pointer:fine)').matches) setTimeout(()=>inp.focus(),50);
    load().catch(()=>{});   // start reading the guide while they type
  }
  const top=async q=>hcSearch(await load(),q,syn).map(h=>({head:h.d.head,text:h.d.text,id:h.d.id,score:+h.s.toFixed(2)}));
  return {mount,answer,top,load};
}
