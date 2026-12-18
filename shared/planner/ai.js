// ✨ Describe a drill: the coach types or says a drill in plain words, an AI model turns it
// into players, lines, steps and captions, and the drill opens as a draft on the rink/field.
//
// "Bring your own key": there is no Center Line Sports server and no cost to us. Each coach
// pastes their own API key (Claude, OpenAI or Gemini) in Settings → ✨ AI. The key is kept
// only in this device's localStorage (never in exports, sync, drill links or backups), and
// the browser calls the AI company straight from the page. Without a key the app works as
// before and this feature just shows how to get one.
//
// The AI returns compact JSON (see AI_FORMAT); aiBuildDrill() turns it into a normal drill:
// it checks every type, clamps coordinates to the surface, joins each line to the player it
// belongs to and snaps line starts to where that player is at that step, so the animation
// plays correctly even when the model's numbers are a little off.
import { G } from './g.js';
import { DBNAME, isSkate } from './constants.js';
import { newDrill, normDrill } from './data.js';
import { animPlay } from './anim.js';
import { resetEditor } from './files.js';
import { closeMenu, closeModal, openModal, openSettings } from './menu.js';
import { renderAll } from './render.js';
import { canEdit, modal } from './state.js';
import { saveNow, touch } from './storage.js';
import { AI_PACK, COLORS, KIND, OBJ_NAMES, ROLES, SPORT, TERM, VIEWS, isMover } from 'sport/sport.js';
import { $, esc, toast, uid } from './util.js';

/* ================= providers and settings ================= */
// Models can be changed in Settings → ✨ AI (the "Model" box takes any model id).
export const AI_PROVIDERS={
  claude:{name:'Claude (Anthropic)',short:'Claude',model:'claude-opus-5-5',
    models:[['claude-opus-5-5','Claude Opus 5.5 (best drills, about 5¢ each)'],['claude-sonnet-5-5','Claude Sonnet 5.5 (about 2¢ each)'],['claude-haiku-5-5','Claude Haiku 5.5 (cheapest, well under 1¢)']],
    site:'platform.claude.com',keyUrl:'https://platform.claude.com/settings/keys',billUrl:'https://platform.claude.com/settings/billing',hint:'sk-ant-…',
    steps:['Go to platform.claude.com (the Claude Console) and sign in or create an account. It is separate from a Claude.ai chat subscription.','Pay for credits: open Billing, choose Buy credits, type an amount such as $5, and pay by card. The credit is ready right away. Leave auto-reload off, so you are never charged again unless you buy more.','Make the key: tap 🔑 Get a key below (it opens the API keys page), choose + Create key, name it (for example “Practice planner”), and copy it. If a “Your own machine” window with terminal commands appears, close it: this app doesn’t need it.','Optional: under Limits, set a monthly spend limit. Credits last a year.']},
  openai:{name:'ChatGPT (OpenAI)',short:'OpenAI',model:'gpt-6.1-terra',
    models:[['gpt-6.1-terra','GPT-6.1 Terra (fast, low cost)'],['gpt-6.2-sol','GPT-6.2 Sol (smarter, costs more)'],['gpt-6-luna','GPT-6 Luna (cheapest)']],
    site:'platform.openai.com',keyUrl:'https://platform.openai.com/api-keys',billUrl:'https://platform.openai.com/settings/organization/billing/overview',hint:'sk-…',
    steps:['Go to platform.openai.com and sign in. A ChatGPT Plus subscription does not include this, so it is a separate prepaid balance.','Pay for credits: open Settings → Billing, choose Add payment details, pick an amount (the minimum is $5), and pay by card. Auto-recharge is on by default there: switch it off if you only want to pay once.','Make the key: tap 🔑 Get a key below, choose Create new secret key, name it, and copy it.','Credits last a year. You can top up any time with Add to credit balance.']},
  gemini:{name:'Gemini (Google)',short:'Gemini',model:'gemini-3.6-flash',
    models:[['gemini-3.6-flash','Gemini 3.6 Flash'],['gemini-3.5-flash-lite','Gemini 3.5 Flash-Lite (cheapest)']],
    site:'aistudio.google.com',keyUrl:'https://aistudio.google.com/apikey',billUrl:'https://aistudio.google.com/usage',hint:'AIza…',
    steps:['Go to aistudio.google.com and sign in with a Google account.','Make the key: tap 🔑 Get a key below, choose Create API key, and copy it. That is all you need to start: Gemini has a free tier with daily limits, no card needed.','To go past the free limits (or keep your words out of Google’s product training), choose Set up billing, pick Prepay, and add $5 or more by card. Usage comes out of that balance and stops at $0.','Credits last a year. You can set a spend cap on the Spend page.']}};
export const AI_KEY=DBNAME+'.ai.v1';
export function aiLoad(){ try{ const s=JSON.parse(localStorage.getItem(AI_KEY)); if(s&&typeof s==='object') return {provider:AI_PROVIDERS[s.provider]?s.provider:'claude',keys:s.keys||{},models:s.models||{},last:s.last||''}; }catch(e){} return {provider:'claude',keys:{},models:{},last:''}; }
export function aiSave(s){ try{ localStorage.setItem(AI_KEY,JSON.stringify(s)); return true; }catch(e){ toast('Could not save the AI settings'); return false; } }
export const aiReady=()=>{ const s=aiLoad(); return !!s.keys[s.provider]; };
const aiModel=s=>(s.models[s.provider]||'').trim()||AI_PROVIDERS[s.provider].model;

/* ================= the prompt ================= */
// Everything sport-specific comes from the pack: AI_PACK (surface and landmarks), KIND (line
// kinds), OBJ_NAMES (what can be placed), ROLES, VIEWS and TERM (rink/field, puck/ball).
const AI_KIND_HELP={skate:'moving forward without the '+TERM.ball,back:'moving backward (defenders facing the play)',carry:'moving with the '+TERM.ball,pass:'a pass from one player to another',bank:'a pass off the boards: points go passer → a point on the boards → receiver',shot:'a shot on goal'};
export function aiSystem(){
  const kinds=Object.entries(KIND).map(([k,v])=>`"${k}" (${v.label}: ${AI_KIND_HELP[k]||v.label})`).join(', ');
  const types=Object.entries(OBJ_NAMES).filter(([k])=>k!=='gear').map(([k,v])=>`"${k}" (${v})`).join(', ');
  const W=AI_PACK.w, H=Math.round(AI_PACK.h*100)/100;
  return `You design ${SPORT.name.toLowerCase()} practice drills for a coach's drill-drawing app. The coach describes a drill in plain words; you return the drill as JSON that the app draws and animates on the ${TERM.surface}.

THE ${TERM.Surface.toUpperCase()}
${AI_PACK.guide}
All coordinates are in ${AI_PACK.unit}, x from 0 to ${W}, y from 0 to ${H}. Keep everything inside.

OBJECTS you can place (field "type"): ${types}.
Players need "role" (one of ${ROLES.join(', ')}), "team" ("A" = the players doing the drill, "B" = opponents, defenders and goalies) and "num" (1, 2, 3… counted separately for each team and role, so the app shows F1, F2, D1, G1). Give every object a short unique "id" such as "F1", "F2", "G1", "puck1", "cone1". A "text" object needs "text"; a "number" object needs "n" (0-9).
A "line" of waiting players (a queue) is 3 players of that line standing close together (about 3 apart) at that spot. Only the first player in each line moves unless the coach says otherwise.
Put a "${Object.keys(OBJ_NAMES).includes('puck')?'puck':'ball'}" object about 2.5 in front of each player who starts with the ${TERM.ball}. A pile of ${TERM.ball}s ("pucks") can sit near a line of players.

LINES (field "kind"): ${kinds}.
Each line has "kind", "step", "by", optional "to", and "points": a list of [x,y] points (2 to 6), first point where the line starts.
- "by" is the id of the player who skates/runs, passes, or shoots. "to" is the id of the player who receives a pass.
- "step" orders the drill: everything in step 1 happens at the same time, then step 2, and so on. A player's line in a later step starts where that player ended the step before. A pass in step N goes from where the passer is at the start of step N to where the receiver is at the end of step N, so a receiver can skate/run to a spot in the same step as the pass.
- Movement lines can bend: give 3 to 5 points for a curved route.
- Optional "end": "stop" (hard stop), "pivot" (turn), or "screen" (stop in front of the goalie). Optional "delay" in seconds (0-10) to start a line later within its step.
- Use 2 to 6 steps for most drills. Keep players apart (at least 4) unless they are meant to meet.

DRILL fields: "name" (short, like "2-on-0 rush"), "minutes" (typical length, 5-20), "view" ("full" for the whole ${TERM.surface}; "half" or "zone" show only the right end, and "halfL"/"zoneL" only the left end; most drills that go end to end use "full"), "notes" (2-4 short coaching points, one per line, separated by \\n), and "captions" (an object mapping each step number to a short caption, such as {"1":"F1 carries up the wall"}).

Reply with ONLY one JSON object, no other text, in exactly this shape:
{"name":"…","minutes":10,"view":"full","notes":"…","objects":[{"id":"F1","type":"player","role":"F","team":"A","num":1,"x":0,"y":0}],"lines":[{"kind":"${Object.keys(KIND)[0]}","step":1,"by":"F1","points":[[0,0],[10,10]]}],"captions":{"1":"…"}}
If the coach asks to change an existing drill, you get its JSON: return the whole changed drill in the same shape.`;
}

/* ================= calling the AI ================= */
// Plain fetch() to each company's public API, straight from the browser. Each returns the
// model's text; aiParse() pulls the JSON out of it.
async function aiFetch(url,init,signal){
  let r; try{ r=await fetch(url,{...init,signal}); }catch(e){ if(e.name==='AbortError') throw e; throw new Error('Could not reach the AI service. Check the internet connection and try again.'); }
  let body=null; try{ body=await r.json(); }catch(e){}
  if(!r.ok){ const msg=(body&&(body.error&&(body.error.message||body.error)||body.message))||''; const m=String(typeof msg==='string'?msg:JSON.stringify(msg)).slice(0,240);
    if(r.status===401||r.status===403) throw new Error('The AI key was not accepted. Check it in Settings → ✨ AI.'+(m?' ('+m+')':''));
    if(r.status===402||/credit|billing|insufficient_quota|exceeded your current quota|balance/i.test(m)) throw new Error('The key works, but the account has no credit yet. Add $5 on the billing page (💳 in Settings → ✨ AI), then try again.'+(m?' ('+m+')':''));
    if(r.status===429) throw new Error('The AI service says to slow down, or the account is out of credit. Check the billing page, wait a minute and try again.'+(m?' ('+m+')':''));
    if(r.status===404) throw new Error('That model name was not found. Pick another model in Settings → ✨ AI.'+(m?' ('+m+')':''));
    throw new Error('The AI service returned an error ('+r.status+')'+(m?': '+m:'.')); }
  return body;
}
export async function aiCall(prov,key,model,system,user,signal){
  if(prov==='claude'){
    const req={model,max_tokens:16000,system,messages:[{role:'user',content:user}]};
    if(/^claude-(opus|sonnet|haiku|fable)-5/.test(model)) req.output_config={effort:'low'}; // drawing a drill needs little thinking; keeps it quick and cheap
    const b=await aiFetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify(req)},signal);
    if(b.stop_reason==='refusal') throw new Error('The AI declined this request. Try describing the drill another way.');
    return (b.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('');
  }
  if(prov==='openai'){
    const b=await aiFetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+key},body:JSON.stringify({model,messages:[{role:'system',content:system},{role:'user',content:user}],response_format:{type:'json_object'}})},signal);
    const c=b.choices&&b.choices[0]; if(c&&c.message&&c.message.refusal) throw new Error('The AI declined this request. Try describing the drill another way.');
    return (c&&c.message&&c.message.content)||'';
  }
  const b=await aiFetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':key},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:user}]}],generationConfig:{responseMimeType:'application/json'}})},signal);
  const parts=(b.candidates&&b.candidates[0]&&b.candidates[0].content&&b.candidates[0].content.parts)||[];
  if(!parts.length&&b.promptFeedback&&b.promptFeedback.blockReason) throw new Error('The AI declined this request. Try describing the drill another way.');
  return parts.filter(p=>!p.thought&&p.text).map(p=>p.text).join('');
}
export function aiParse(text){
  let t=String(text||'').trim().replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'');
  const a=t.indexOf('{'), z=t.lastIndexOf('}'); if(a<0||z<a) throw new Error('The AI did not return a drill. Try again.');
  try{ return JSON.parse(t.slice(a,z+1)); }catch(e){ throw new Error('The AI returned a drill the app could not read. Try again.'); }
}

/* ================= AI JSON → drill ================= */
const aiNum=(v,d=0)=>{ const n=+v; return isFinite(n)?n:d; };
export function aiBuildDrill(j){
  if(!j||typeof j!=='object') throw new Error('The AI did not return a drill. Try again.');
  const W=AI_PACK.w, H=AI_PACK.h, cx=x=>Math.min(W,Math.max(0,Math.round(aiNum(x)*10)/10)), cy=y=>Math.min(H,Math.max(0,Math.round(aiNum(y)*10)/10));
  const pt=p=>Array.isArray(p)?{x:cx(p[0]),y:cy(p[1])}:{x:cx(p&&p.x),y:cy(p&&p.y)};
  const d=newDrill(String(j.name||'AI drill').slice(0,60));
  d.minutes=Math.min(90,Math.max(1,Math.round(aiNum(j.minutes,10))));
  d.view=VIEWS[j.view]?j.view:'full';
  d.notes=String(j.notes||'').replace(/\\n/g,'\n').slice(0,1200);
  const ids={}, byNum={};
  for(const o of Array.isArray(j.objects)?j.objects:[]){
    if(!o||!OBJ_NAMES[o.type]||o.type==='gear') continue;
    const n={id:uid(),type:o.type,x:cx(o.x),y:cy(o.y)};
    if(o.type==='player'){ n.role=ROLES.includes(o.role)?o.role:ROLES[0]; n.team=o.team==='B'?'B':'A'; const k=n.team+n.role; n.num=Math.min(99,Math.max(1,Math.round(aiNum(o.num,0))||((byNum[k]||0)+1))); byNum[k]=Math.max(byNum[k]||0,n.num); }
    if(o.type==='coach') n.num=Math.min(9,Math.max(1,Math.round(aiNum(o.num,1))));
    if(o.type==='text'){ n.text=String(o.text||'').slice(0,60); if(!n.text) continue; }
    if(o.type==='number') n.n=Math.min(9,Math.max(0,Math.round(aiNum(o.n,1))));
    if(o.type==='net'||o.type==='minigoal'){ const r=Math.round(aiNum(o.rot,0)/90)*90; if(r) n.rot=((r%360)+360)%360; }
    if(o.id!=null) ids[String(o.id)]=n; d.objects.push(n);
  }
  if(!d.objects.length) throw new Error('The AI returned an empty drill. Add a little more detail and try again.');
  // Where each player is at the start of each step, so line starts and pass targets line up.
  const pos={}; for(const o of d.objects) pos[o.id]={x:o.x,y:o.y};
  const raw=(Array.isArray(j.lines)?j.lines:[]).filter(l=>l&&KIND[l.kind]&&Array.isArray(l.points)).map(l=>({...l,step:Math.min(30,Math.max(1,Math.round(aiNum(l.step,1))))}));
  const steps=[...new Set(raw.map(l=>l.step))].sort((a,b)=>a-b);
  steps.forEach((s,si)=>{
    const these=raw.filter(l=>l.step===s), ends={};
    const mk=l=>{ const pts=l.points.map(pt); const by=ids[String(l.by)], out={id:uid(),kind:l.kind,color:COLORS.includes(l.color)?l.color:COLORS[0],step:si+1,stop:l.end==='stop'||l.end==='screen',end:['pivot','screen'].includes(l.end)?l.end:'',actor:null,delay:Math.min(10,Math.max(0,aiNum(l.delay,0))),points:pts};
      return {l,out,by}; };
    const built=these.map(mk);
    // Movement first: it starts where the player is now and moves them.
    for(const b of built){ if(!isSkate(b.l.kind)) continue; if(b.by&&isMover(b.by)){ b.out.actor=b.by.id; b.out.points[0]={...pos[b.by.id]}; ends[b.by.id]=b.out.points[b.out.points.length-1]; } }
    // Passes and shots start at the passer (where they are as the step begins) and end at the receiver.
    for(const b of built){ if(isSkate(b.l.kind)) continue; const P=b.out.points;
      if(b.by&&pos[b.by.id]) P[0]={...pos[b.by.id]};
      const to=ids[String(b.l.to)]; if(to&&to!==b.by&&pos[to.id]) P[P.length-1]={...(ends[to.id]||pos[to.id])}; }
    // A pass to a player who is still moving waits so it arrives as they do (unless the passer moves too, or the AI set a delay).
    const moveT=(b)=>{ const P=b.out.points; let L=0; for(let i=1;i<P.length;i++) L+=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y); return L/KIND[b.out.kind].speed; };
    for(const b of built){ if(isSkate(b.l.kind)||b.l.delay!=null) continue; const to=ids[String(b.l.to)]; if(!to||!ends[to.id]||(b.by&&ends[b.by.id])) continue;
      const run=built.find(x=>x.out.actor===to.id&&isSkate(x.l.kind)); if(run) b.out.delay=Math.min(10,Math.max(0,Math.round((moveT(run)-moveT(b))*10)/10)); }
    for(const b of built){ const P=b.out.points; if(P.length<2) continue; if(Math.hypot(P[0].x-P[P.length-1].x,P[0].y-P[P.length-1].y)<0.5&&P.length===2) continue; d.lines.push(b.out); }
    for(const [id,e] of Object.entries(ends)) pos[id]={...e};
  });
  // A drill with passes or shots needs a puck/ball: add one in front of the first player who has it.
  if(!d.objects.some(o=>o.type==='puck')){ const f=d.lines.find(l=>!isSkate(l.kind)||l.kind==='carry'); if(f){ const p=f.points[0], q=f.points[1]; const len=Math.hypot(q.x-p.x,q.y-p.y)||1; d.objects.push({id:uid(),type:'puck',x:cx(p.x+(q.x-p.x)/len*2.5),y:cy(p.y+(q.y-p.y)/len*2.5)}); } }
  const cap=j.captions&&typeof j.captions==='object'?j.captions:{}; steps.forEach((s,si)=>{ const c=cap[s]??cap[String(s)]; if(c&&String(c).trim()) d.captions[si+1]=String(c).slice(0,140); });
  d.ai=true; // marks a draft (removed by Keep)
  return normDrill(d);
}
// The drill as the AI sees it when asked to change it (ids are positions, coordinates rounded).
export function aiDrillJSON(d){
  const ids={}, cnt={}; const r=n=>Math.round(n*10)/10;
  const objects=d.objects.map(o=>{ const k=o.type==='player'?o.team+o.role:o.type; cnt[k]=(cnt[k]||0)+1; const id=o.type==='player'?(o.team==='B'?'B':'')+o.role+(o.num||cnt[k]):o.type+cnt[k]; ids[o.id]=id;
    const x={id,type:o.type,x:r(o.x),y:r(o.y)}; if(o.type==='player'){ x.role=o.role; x.team=o.team; x.num=o.num; } if(o.text) x.text=o.text; if(o.type==='number') x.n=o.n; return x; });
  const lines=d.lines.map(l=>{ const x={kind:l.kind,step:l.step,points:l.points.map(p=>[r(p.x),r(p.y)])}; if(l.actor&&ids[l.actor]) x.by=ids[l.actor]; if(l.end||l.stop) x.end=l.end||'stop'; if(l.delay) x.delay=l.delay; return x; });
  return JSON.stringify({name:d.name,minutes:d.minutes,view:d.view,notes:d.notes,objects,lines,captions:d.captions||{}});
}

/* ================= the Describe a drill window ================= */
G.aiBusy=null; G.aiDraft=null; // {id, text, prevId} while a draft is showing
const AI_EXAMPLES={hockey:'2 on 0: two lines in opposite corners. The first player in each line skates up the boards, they pass the puck back and forth down the rink, and one of them shoots on the goalie.',
  soccer:'2v1 to goal: two attackers start at the halfway line with one defender in front of the box. They pass twice and the second attacker shoots past the keeper.'};
export function aiOpen(change){
  closeMenu();
  if(!aiReady()){ aiSetupPrompt(); return; }
  const s=aiLoad(), p=AI_PROVIDERS[s.provider], isChange=change===true&&G.aiDraft;
  const mic=aiMicOK()?`<button type="button" class="btn" id="aiMic" data-act="aiMic" aria-label="Speak the drill" title="Speak the drill">🎤 Speak</button>`:'';
  openModal(`<div class="aihead"><span aria-hidden="true">✨</span><h3>${isChange?'Change this drill':'Describe a drill'}<span class="sub">${esc(p.short)} draws it on the ${TERM.surface} for you</span></h3></div>
  <form id="aiForm"><textarea id="aiText" rows="5" maxlength="1500" placeholder="${esc(isChange?'For example: make it 3 on 0, and add a defenseman':(AI_EXAMPLES[SPORT.id]||'Describe the drill'))}">${isChange?'':esc(s.last||'')}</textarea>
  <p class="note" id="aiMicNote" style="margin:4px 0 0">${mic?'Type, tap 🎤 Speak and talk, or use the keyboard’s 🎙 mic.':'Type, or use the keyboard’s 🎙 mic to dictate.'} Say who is where, where they skate, the passes, and the shot.</p>
  <div id="aiStatus" class="aistatus" hidden></div>
  <div class="row">${mic}<span style="flex:1"></span><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri" id="aiGo">${isChange?'✨ Change it':'✨ Draw it'}</button></div></form>
  <p class="note" style="margin-bottom:0">Your words go straight from this device to ${esc(p.name)} using your key. <a href="#" data-act="aiSettings">AI settings</a></p>`);
  modal.querySelector('.mcard').classList.add('aicard');
  const ta=$('#aiText'); setTimeout(()=>{ ta.focus(); ta.setSelectionRange(ta.value.length,ta.value.length); },60);
  ta.addEventListener('keydown',e=>{ if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){ e.preventDefault(); $('#aiForm').requestSubmit(); } });
  $('#aiForm').addEventListener('submit',e=>{ e.preventDefault(); aiGenerate(ta.value,isChange); });
}
function aiSetupPrompt(){
  openModal(`<div class="aihead"><span aria-hidden="true">✨</span><h3>Describe a drill with AI<span class="sub">An optional extra: everything else works without it</span></h3></div>
  <p>Type or say a drill in plain words, like <i>“${esc(AI_EXAMPLES[SPORT.id]||'')}”</i>, and AI draws the players, lines, passes and steps for you.</p>
  <p>It uses <b>your own AI key</b> from Claude, ChatGPT (OpenAI) or Gemini. The app is free and has no server: you pay the AI company directly (usually a cent or a few cents a drill), and Gemini has a free tier. It takes about 2 minutes to set up.</p>
  <div class="row"><button class="btn" data-act="closeModal">Not now</button><button class="btn pri" data-act="aiSettings">Set up AI</button></div>`);
  modal.querySelector('.mcard').classList.add('aicard');
}
function aiStatus(html,err){ const s=$('#aiStatus'); if(!s) return; s.hidden=!html; s.className='aistatus'+(err?' err':''); s.innerHTML=html||''; }
export async function aiGenerate(text,isChange,retry){
  text=String(text||'').trim(); if(!text){ toast('Describe the drill first'); return; }
  if(G.aiBusy) return; aiMicStop();
  const s=aiLoad(), key=s.keys[s.provider]; if(!key){ aiSetupPrompt(); return; }
  if(!isChange){ s.last=text; aiSave(s); }
  const base=isChange&&G.aiDraft&&G.plan.drills.find(x=>x.id===G.aiDraft.id);
  const user=base?`Here is the current drill:\n${aiDrillJSON(base)}\n\nChange it like this: ${text}`:`Draw this drill: ${text}`;
  const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),120000); G.aiBusy=ctl;
  const go=$('#aiGo'); if(go) go.disabled=true;
  aiStatus(`<span class="aispin" aria-hidden="true"></span> Drawing your drill… <button type="button" class="btn sm" data-act="aiCancel">Stop</button>`);
  if(retry&&!modal.classList.contains('show')) toast('✨ Drawing it again…');
  try{
    const out=await aiCall(s.provider,key,aiModel(s),aiSystem(),user,ctl.signal);
    const d=aiBuildDrill(aiParse(out));
    aiPlace(d,text,!!base||!!retry);
    closeModal(); toast(base?'✨ Drill changed':'✨ Here is your drill');
    setTimeout(()=>{ if(G.drill===d&&d.lines.length&&!G.A) animPlay(); },500);
  }catch(e){
    if(e.name==='AbortError'){ aiStatus(G.aiBusy&&G.aiBusy.stopped?'Stopped.':'The AI took too long. Try again.',true); }
    else { if(modal.classList.contains('show')) aiStatus(esc(e.message||String(e)),true); else toast(e.message||String(e)); }
  }finally{ clearTimeout(timer); G.aiBusy=null; const g=$('#aiGo'); if(g) g.disabled=false; }
}
// Put the drill in the plan, after the drill that was open, as a draft. A change or a
// Try again replaces the draft's drawing but keeps it in the same place.
function aiPlace(d,text,replace){
  const cur=replace&&G.aiDraft&&G.plan.drills.find(x=>x.id===G.aiDraft.id);
  if(cur){ const i=G.plan.drills.indexOf(cur); d.id=cur.id; G.plan.drills[i]=d; G.aiDraft.text=replace&&G.aiDraft.text?G.aiDraft.text:text; }
  else { const i=G.plan.drills.indexOf(G.drill); G.plan.drills.splice(i+1,0,d); G.aiDraft={id:d.id,text,prevId:G.drill.id}; }
  G.drill=d; resetEditor(); touch(); saveNow(); renderAll(); aiRenderDraft();
}
export function aiRenderDraft(){
  let bar=$('#aiDraft');
  const on=canEdit()&&G.aiDraft&&G.drill&&G.drill.id===G.aiDraft.id&&G.plan.drills.includes(G.drill);
  if(!on){ if(bar) bar.hidden=true; return; }
  if(!bar){ const n=$('#notice'); bar=document.createElement('div'); bar.id='aiDraft'; (n||document.body).insertAdjacentElement(n?'afterend':'afterbegin',bar); }
  bar.innerHTML=`<span class="msg">✨ <b>AI draft</b><span class="aiwide">: check it, then keep it or change it</span></span><button class="btn" data-act="aiDiscard">Discard</button><button class="btn" data-act="aiRetry">↻ Try again</button><button class="btn" data-act="aiChange">✎ Change…</button><button class="btn pri" data-act="aiKeep">✓ Keep</button>`;
  bar.hidden=false;
}
export function aiKeep(){ const d=G.aiDraft&&G.plan.drills.find(x=>x.id===G.aiDraft.id); if(d){ delete d.ai; touch(); saveNow(); } G.aiDraft=null; aiRenderDraft(); toast('Drill kept. Edit it like any other drill.'); }
export function aiDiscard(){ const d=G.aiDraft&&G.plan.drills.find(x=>x.id===G.aiDraft.id); const prev=G.aiDraft&&G.aiDraft.prevId; G.aiDraft=null;
  if(d){ G.plan.drills=G.plan.drills.filter(x=>x!==d); if(!G.plan.drills.length) G.plan.drills.push(newDrill('Drill 1')); G.drill=G.plan.drills.find(x=>x.id===prev)||G.plan.drills[0]; resetEditor(); touch(); saveNow(); renderAll(); }
  aiRenderDraft(); toast('AI draft discarded'); }
export function aiRetry(){ if(!G.aiDraft) return; aiGenerate(G.aiDraft.text,false,true); }

/* ================= voice ================= */
// The Web Speech API where the browser has it (Safari on Mac, iPhone and iPad; Chrome; Edge).
// Otherwise the keyboard's own dictation mic still works in the text box.
const aiSR=()=>window.SpeechRecognition||window.webkitSpeechRecognition;
export const aiMicOK=()=>!!aiSR();
G.aiRec=null;
export function aiMic(){
  if(G.aiRec){ aiMicStop(); return; }
  const SR=aiSR(), ta=$('#aiText'); if(!SR||!ta) return;
  const rec=new SR(); rec.lang=navigator.language||'en-US'; rec.continuous=true; rec.interimResults=true;
  const start=ta.value.replace(/\s+$/,''), sep=start?' ':''; let done='';
  rec.onresult=e=>{ let interim=''; for(let i=e.resultIndex;i<e.results.length;i++){ const r=e.results[i]; if(r.isFinal) done+=r[0].transcript; else interim+=r[0].transcript; } ta.value=start+sep+(done+interim).trim(); };
  rec.onerror=e=>{ if(e.error==='not-allowed'||e.error==='service-not-allowed') toast('Allow the microphone for this site to speak a drill, or use the keyboard’s mic'); else if(e.error!=='aborted'&&e.error!=='no-speech') toast('Voice stopped: '+e.error); };
  rec.onend=()=>{ G.aiRec=null; const b=$('#aiMic'); if(b){ b.classList.remove('on'); b.textContent='🎤 Speak'; } };
  try{ rec.start(); }catch(e){ toast('Voice input is not available here. Use the keyboard’s mic.'); return; }
  G.aiRec=rec; const b=$('#aiMic'); if(b){ b.classList.add('on'); b.textContent='■ Stop'; }
}
export function aiMicStop(){ if(G.aiRec){ try{ G.aiRec.stop(); }catch(e){} G.aiRec=null; } }

/* ================= Settings → ✨ AI ================= */
export function renderAiBox(){
  const box=$('#aiBox'); if(!box) return; const s=aiLoad(), pid=s.provider, p=AI_PROVIDERS[pid], key=s.keys[pid]||'', model=aiModel(s);
  const known=p.models.some(m=>m[0]===model);
  box.innerHTML=`<p class="note" style="margin-top:0">✨ <b>Describe a drill</b> (⋯ menu, or ✨ in the Plans panel) turns plain words into a drawn, animated drill. It is optional and uses your own AI key: you pay the AI company directly, usually a cent or a few cents a drill.</p>
  <div class="mgrid" style="grid-template-columns:auto 1fr"><span>AI service</span><select id="aiProv">${Object.entries(AI_PROVIDERS).map(([k,v])=>`<option value="${k}"${k===pid?' selected':''}>${esc(v.name)}${s.keys[k]?' ✓':''}</option>`).join('')}</select>
  <span>Model</span><select id="aiModelSel">${p.models.map(([id,l])=>`<option value="${id}"${id===model?' selected':''}>${esc(l)}</option>`).join('')}<option value="__other"${known?'':' selected'}>Other model id…</option></select></div>
  <input id="aiModelIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Model id" value="${esc(known?'':model)}"${known?' hidden':''}>
  <div class="aikeyrow"><a class="btn" href="${p.keyUrl}" target="_blank" rel="noopener" style="text-decoration:none">🔑 Get a key</a><button class="btn pri" data-act="aiKeyPaste">📋 Paste key</button></div>
  <div id="aiKeyMsg" class="aikeymsg${key?' ok':''}">${key?'✓ A '+esc(p.short)+' key is saved on this device. <a href="#" data-act="aiKeyTest">Test it</a> · <a href="#" data-act="aiKeyForget">Remove it</a>':'No key yet. Tap 🔑 Get a key, copy the key there, then come back and tap 📋 Paste key.'}</div>
  <details class="aiman"><summary>Type or paste the key by hand</summary><label class="fld">${esc(p.short)} API key<input id="aiKeyIn" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(p.hint)}" value="${esc(key)}"></label><div class="row" style="justify-content:flex-start"><button class="btn" data-act="aiKeySave">Save and test</button></div></details>
  <h4>Get a ${esc(p.short)} key in about 2 minutes</h4><ol class="aisteps">${p.steps.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>
  <div class="row" style="justify-content:flex-start"><a class="btn" href="${p.billUrl}" target="_blank" rel="noopener" style="text-decoration:none">💳 Credits, billing and usage</a></div>
  <p class="note">Paste the key above on each device you use (iPhone, iPad, Mac). On iPhone and iPad, the Home Screen app keeps its own copy, so paste it there too.</p>
  <h4>Privacy</h4><ul class="note" style="margin-top:0"><li>Your key is saved only on this device. It is never put in exports, backups, sync or drill links.</li><li>When you describe a drill, your words (and the drill, when you change one) go straight from this device to ${esc(p.name)}. No roster names are sent. Nothing goes to Center Line Sports.</li><li>Anyone who can open this app on this device can use the key, so set a spend limit with the AI company.</li></ul>`;
  const sel=$('#aiModelSel'), inp=$('#aiModelIn');
  $('#aiProv').addEventListener('change',e=>{ const t=aiLoad(); t.provider=e.target.value; aiSave(t); renderAiBox(); });
  sel.addEventListener('change',()=>{ const t=aiLoad(); if(sel.value==='__other'){ inp.hidden=false; inp.focus(); return; } inp.hidden=true; t.models[t.provider]=sel.value; aiSave(t); });
  inp.addEventListener('change',()=>{ const t=aiLoad(); t.models[t.provider]=inp.value.trim(); aiSave(t); });
}
function aiKeyMsg(t,kind){ const m=$('#aiKeyMsg'); if(m){ m.textContent=t; m.className='aikeymsg'+(kind?' '+kind:''); } }
// Which company a key belongs to, from how it starts (Claude sk-ant-…, OpenAI sk-…, Gemini AIza…).
export const aiKeyKind=k=>/^sk-ant-/.test(k)?'claude':/^AIza/.test(k)?'gemini':/^sk-/.test(k)?'openai':'';
// Save a key (switching to its company if the key says which) and check it with a tiny request.
export async function aiUseKey(raw){
  const k=String(raw||'').trim().replace(/^["']|["']$/g,''); if(!k||/\s/.test(k)||k.length<20){ aiKeyMsg('That doesn’t look like an API key. Copy the whole key and try again.','err'); return false; }
  const t=aiLoad(), kind=aiKeyKind(k); if(kind) t.provider=kind; t.keys[t.provider]=k; if(!aiSave(t)) return false;
  renderAiBox(); return aiKeyTest();
}
export async function aiKeyPaste(){
  let v=''; try{ v=await navigator.clipboard.readText(); }catch(e){}
  if(!v){ const d=$('.aiman'); if(d) d.open=true; const i=$('#aiKeyIn'); if(i){ i.value=''; i.focus(); } aiKeyMsg('This browser didn’t share the clipboard. Paste the key into the box below and tap Save and test.','err'); return; }
  return aiUseKey(v);
}
export function aiKeySave(){ return aiUseKey(($('#aiKeyIn')||{}).value); }
export function aiKeyForget(){ const t=aiLoad(); delete t.keys[t.provider]; aiSave(t); renderAiBox(); aiKeyMsg('Key removed from this device.'); }
export async function aiKeyTest(){ const t=aiLoad(), k=t.keys[t.provider]; if(!k) return false; aiKeyMsg('Checking the key with '+AI_PROVIDERS[t.provider].short+'…');
  try{ const out=await aiCall(t.provider,k,aiModel(t),'Reply with the JSON {"ok":true} and nothing else.','Test',undefined); aiParse(out); aiKeyMsg('✓ Ready. Your '+AI_PROVIDERS[t.provider].short+' key works. Use ✨ Describe a drill in the ⋯ menu or the Plans panel.','ok'); return true; }
  catch(e){ aiKeyMsg((e.message||String(e)).replace(' Check it in Settings → ✨ AI.',' Copy it again and tap 📋 Paste key.'),'err'); return false; } }

export const AI_ACT={ aiOpen:()=>aiOpen(false), aiChange:()=>aiOpen(true), aiKeep, aiDiscard, aiRetry, aiMic,
  aiCancel:()=>{ if(G.aiBusy){ G.aiBusy.stopped=true; G.aiBusy.abort(); } },
  aiSettings:(b,e)=>{ if(e&&e.preventDefault) e.preventDefault(); aiMicStop(); openSettings('ai'); }, aiKeySave, aiKeyPaste, aiKeyTest:(b,e)=>{ if(e&&e.preventDefault) e.preventDefault(); aiKeyTest(); }, aiKeyForget:(b,e)=>{ if(e&&e.preventDefault) e.preventDefault(); aiKeyForget(); } };

// Styles, and a ✨ button beside ＋ Drill in the Plans panel.
const AI_CSS=`.aicard{max-width:560px}
.aihead{display:flex;align-items:center;gap:8px;margin-bottom:8px}.aihead>span{font-size:24px}.aihead h3{margin:0;flex:1}
.aihead .sub{display:block;font-size:12px;font-weight:400;color:var(--muted,#64748b)}
.aicard textarea{width:100%;box-sizing:border-box;min-height:120px;font-size:16px;line-height:1.4}
#aiMic.on{background:#fee2e2;border-color:#fca5a5;color:#991b1b}
.aistatus{display:flex;align-items:center;gap:8px;margin-top:8px;padding:8px 10px;border-radius:8px;background:#eef2ff;color:#3730a3;font-size:14px}
.aistatus.err{background:#fef2f2;color:#991b1b}.aistatus[hidden]{display:none}
.aispin{width:16px;height:16px;border-radius:50%;border:2.5px solid #c7d2fe;border-top-color:#4f46e5;animation:aispin .8s linear infinite;flex:0 0 auto}
@keyframes aispin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.aispin{animation-duration:3s}}
#aiDraft{display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:#eef2ff;border-bottom:1px solid #c7d2fe;color:#312e81;padding:6px max(10px,env(safe-area-inset-right)) 6px max(10px,env(safe-area-inset-left));font-size:14px;flex:0 0 auto}
#aiDraft[hidden]{display:none}#aiDraft .msg{flex:1 1 auto}#aiDraft .btn{padding:6px 10px}
@media (max-width:640px){#aiDraft .aiwide{display:none}}
@media (max-width:380px){#aiDraft{gap:4px;font-size:13px}#aiDraft .btn{padding:6px 7px;font-size:13px}}
.running #aiDraft{display:none}
.aisteps{margin:4px 0 8px;padding-left:22px}.aisteps li{margin:3px 0}
.aikeyrow{display:flex;gap:8px;margin:10px 0 6px}.aikeyrow .btn{flex:1 1 0;height:46px;display:flex;align-items:center;justify-content:center;padding:0 8px;font-size:15px;border-radius:10px;box-sizing:border-box}
@media (max-width:440px){.stabs button{min-width:0;flex:1 1 0;white-space:normal;line-height:1.1;font-size:10.5px;padding:6px 1px;text-align:center}.stabs button span{font-size:15px}}
.aikeymsg{font-size:14px;padding:8px 10px;border-radius:8px;background:#f1f5f9;color:#334155}.aikeymsg.ok{background:#dcfce7;color:#166534}.aikeymsg.err{background:#fef2f2;color:#991b1b}
.aiman{margin:8px 0;font-size:14px}.aiman summary{cursor:pointer;color:#475569}`;
(()=>{ const st=document.createElement('style'); st.id='aiCss'; st.textContent=AI_CSS; document.head.appendChild(st);
  const add=document.querySelector('[data-act="addDrill"]'); if(add&&!document.querySelector('.sech [data-act="aiOpen"]')) add.insertAdjacentHTML('beforebegin',`<button class="sm" data-act="aiOpen" title="Describe a drill and AI draws it" aria-label="Describe a drill with AI">✨ AI</button> `); })();
