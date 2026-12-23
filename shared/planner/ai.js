// ✨ Describe a drill: the coach types or says a drill in plain words, an AI model turns it
// into players, lines, steps and captions, and the drill opens as a draft on the rink/field.
//
// "Bring your own key": there is no Center Line Sports server and no cost to us. Each coach
// pastes their own API key (Claude, OpenAI or Gemini) in Settings → ✨ AI key. The key is kept
// only in this device's localStorage (never in exports, sync, drill links or backups), and
// the browser calls the AI company straight from the page. Without a key the app works as
// before and this feature just shows how to get one.
//
// The AI returns compact JSON (see AI_FORMAT); aiBuildDrill() turns it into a normal drill:
// it checks every type, clamps coordinates to the surface, joins each line to the player it
// belongs to and snaps line starts to where that player is at that step, so the animation
// plays correctly even when the model's numbers are a little off.
import { G } from './g.js';
import { DBNAME, isCarry, isSkate } from './constants.js';
import { newDrill, newPlan, normDrill, surfTag } from './data.js';
import { animPlay, animReset } from './anim.js';
import { pushUndo } from './edit.js';
import { resetEditor } from './files.js';
import { closeMenu, closeModal, openModal, openSettings } from './menu.js';
import { renderAll } from './render.js';
import { canEdit, modal } from './state.js';
import { saveNow, touch } from './storage.js';
import { AI_PACK, COLORS, KIND, OBJ_NAMES, ROLES, SPORT, TERM, VIEWS, isMover } from 'sport/sport.js';
import { $, clone, esc, sumMin, toast, uid } from './util.js';

/* ================= providers and settings ================= */
// Models can be changed in Settings → ✨ AI key (the "Model" box takes any model id).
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
    steps:['Go to aistudio.google.com and sign in with a Google account.','Make the key: tap 🔑 Get a key below, choose Create API key, and copy it. That is all you need to start: Gemini has a free tier with daily limits, no card needed.','To go past the free limits (or keep your words out of Google’s product training), choose Set up billing, pick Prepay, and add $5 or more by card. Usage comes out of that balance and stops at $0.','Credits last a year. You can set a spend cap on the Spend page.']},
  // 🟣 Pro: no key. The coach copies each request into their own Claude app and pastes the answer back (see "Claude app, no key" below).
  app:{name:'Claude app: copy and paste, no key (🟣 Pro)',short:'Claude',model:'',models:[],app:true,site:'claude.ai',keyUrl:'https://claude.ai/new',billUrl:'https://claude.ai/new',hint:'',steps:[]}};
export const AI_KEY=DBNAME+'.ai.v1';
export function aiLoad(){ try{ const s=JSON.parse(localStorage.getItem(AI_KEY)); if(s&&typeof s==='object') return {provider:AI_PROVIDERS[s.provider]?s.provider:'claude',keys:s.keys||{},models:s.models||{},last:s.last||'',lastPlan:s.lastPlan||'',lastAge:s.lastAge||'',lastLen:+s.lastLen||0}; }catch(e){} return {provider:'claude',keys:{},models:{},last:'',lastPlan:'',lastAge:'',lastLen:0}; }
export function aiSave(s){ try{ localStorage.setItem(AI_KEY,JSON.stringify(s)); return true; }catch(e){ toast('Could not save the AI settings'); return false; } }
// The Claude app mode is a 🟣 Pro feature (level.js 'aiapp'); below Pro it counts as no key.
export const aiAppOK=()=>!window.LEVEL||window.LEVEL.shows('aiapp');
// The key for the chosen service, 'app' for the Claude app mode, or '' when there is none.
export const aiKey=s=>s.provider==='app'?(aiAppOK()?'app':''):(s.keys[s.provider]||'');
export const aiReady=()=>!!aiKey(aiLoad());
// 💬 Ask a question's ✨ AI answers work at every level, the Claude app mode included.
export const aiHelpKey=s=>s.provider==='app'?'app':(s.keys[s.provider]||'');
// The give-up timer for a call. None in the Claude app mode: the coach takes as long as they need.
export const aiTimer=(ctl,ms)=>aiLoad().provider==='app'?0:setTimeout(()=>ctl.abort(),ms);
// The privacy line under each AI window.
export const aiVia=(p,what='Your words')=>p.app?`${what} go nowhere by themselves: you copy them into your Claude app, and paste its answer back. No key, nothing sent by this app.`:`${what} go straight from this device to ${esc(p.name)} using your key.`;
export const aiModel=s=>(s.models[s.provider]||'').trim()||AI_PROVIDERS[s.provider].model;

/* ================= the prompt ================= */
// Everything sport-specific comes from the pack: AI_PACK (surface and landmarks), KIND (line
// kinds), OBJ_NAMES (what can be placed), ROLES, VIEWS and TERM (rink/field, puck/ball).
const AI_KIND_HELP={skate:'moving forward without the '+TERM.ball,back:'moving backward (defenders facing the play)',carry:'moving with the '+TERM.ball,backpuck:'moving backward with the '+TERM.ball,pass:'a pass from one player to another',bank:'a pass off the boards: points go passer → a point on the boards → receiver',shot:'a shot on goal',onetimer:'a pass that is shot right away: 3 points, passer → shooter → net',rebound:'a shot that bounces off the goalie: 3 points, shooter → net → where the rebound goes',lane:'a shaded shooting or passing lane, not a movement: 2 points, from the player with the '+TERM.ball+' to the net or to a teammate; use red for a shooting lane and blue for a passing lane',drop:'a faceoff puck drop: 2 points, from a referee or linesman holding the '+TERM.ball+' (put a '+TERM.ball+' on the official) to the faceoff dot between the two centers; it goes in step 1 and the draw comes in step 2'};
export function aiSystem(){
  const kinds=Object.entries(KIND).map(([k,v])=>`"${k}" (${v.label}: ${AI_KIND_HELP[k]||v.label})`).join(', ');
  const types=Object.entries(OBJ_NAMES).filter(([k])=>k!=='gear'&&!(AI_PACK.skip||[]).includes(k)).map(([k,v])=>`"${k}" (${v})`).join(', ');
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

DRILL fields: "name" (short, like "2-on-0 rush"), "minutes" (typical length, 5-20), "view" (${AI_PACK.views||`"full" for the whole ${TERM.surface}; "half" or "zone" show only the right end, and "halfL"/"zoneL" only the left end; most drills that go end to end use "full"`}), "notes" (2-4 short coaching points, one per line, separated by \\n), and "captions" (an object mapping each step number to a short caption, such as {"1":"F1 carries up the wall"}).

Reply with ONLY one JSON object, no other text, in exactly this shape:
{"name":"…","minutes":10,"view":"full","notes":"…","objects":[{"id":"F1","type":"player","role":"F","team":"A","num":1,"x":0,"y":0}],"lines":[{"kind":"${Object.keys(KIND)[0]}","step":1,"by":"F1","points":[[0,0],[10,10]]}],"captions":{"1":"…"}}
If the coach asks to change an existing drill, you get its JSON: return the whole changed drill in the same shape. Keep each object's "id" (and each line's "color") for anything that stays, so the app can keep roster names on the same players; give new objects new ids.

A PHOTO or SCREENSHOT of a drill diagram (a whiteboard, paper, a tablet drawing, a book page, or another app) may be attached instead of, or as well as, words. Read it as a drill diagram: ${AI_PACK.sketch||'letters, X, O or numbers mark players, a solid line is moving without the '+TERM.ball+', a wavy line is moving with it, a dashed line is a pass, and a double or thick arrow is a shot.'} Work out which part of the ${TERM.surface} is drawn (the whole ${TERM.surface}, half, or one end; it may be drawn rotated or lopsided) and map it onto the coordinates above. Use the coach's words, when given, to settle anything the sketch leaves unclear. For a photo, the "notes" field first says what the drill does in 2 to 4 plain sentences (the setup, who skates where, the passes, and the shot, in order), then a blank line, then 2 to 4 coaching points, all separated by \\n. If the photo is not a drill diagram, return a drill with "name":"Not a drill sketch" and no objects.`;
}
// How drills change with age (Easier/Harder/Fit to an age group, and Plan a practice).
export const AI_AGES=[['U8','8 and under'],['U10','9–10'],['U12','11–12'],['U14','13–14'],['U16','15–16'],['U18','17–18'],['Adult','adults']];
export const AI_AGE_GUIDE=`Fitting a drill to an age group: 8 and under (U8) and U10 use small areas (a third or half of the ${TERM.surface}), short lines so nobody waits long, lots of ${TERM.ball} touches, one simple skill per drill, games and races, no complicated patterns. U12 adds simple decisions (2-on-1, give and go) and passing on the move. U14 and older play at game speed with more reads, pressure, and position play. Adults can take full game-like drills and conditioning.`;
// Quick changes the coach can make with one tap in the Change window.
function aiQuick(v){
  if(v==='easier') return `Make this drill easier, for players who are struggling with it: fewer players moving at once, fewer and simpler passes, shorter routes, more space and time, no defenders or a passive one. Keep the same main skill. Update the name if it no longer fits, and rewrite the notes for the easier version.`;
  if(v==='harder') return `Make this drill harder, for players who have it down: add pressure (a defender or a backchecker, or a second ${TERM.ball}), more passes or a give-and-go, a quicker pace, or a decision to read. Keep the same main skill. Update the name if it no longer fits, and rewrite the notes for the harder version.`;
  const a=AI_AGES.find(x=>x[0]===v); if(!a) return '';
  return `Fit this drill to ${a[0]==='Adult'?'adult players':a[0]+' players (ages '+a[1]+')'}. ${AI_AGE_GUIDE} Change the area, the number of players moving, the routes and the passes so it suits that age. Keep the same main skill. Put the age in the name (for example "${a[0]} 2-on-0") and rewrite the notes for that age.`;
}

/* ================= calling the AI ================= */
// Plain fetch() to each company's public API, straight from the browser. Each returns the
// model's text; aiParse() pulls the JSON out of it.
async function aiFetch(url,init,signal){
  let r; try{ r=await fetch(url,{...init,signal}); }catch(e){ if(e.name==='AbortError') throw e; throw new Error('Could not reach the AI service. Check the internet connection and try again.'); }
  let body=null; try{ body=await r.json(); }catch(e){}
  if(!r.ok){ const msg=(body&&(body.error&&(body.error.message||body.error)||body.message))||''; const m=String(typeof msg==='string'?msg:JSON.stringify(msg)).slice(0,240);
    if(r.status===401||r.status===403) throw new Error('The AI key was not accepted. Check it in Settings → ✨ AI key.'+(m?' ('+m+')':''));
    if(r.status===402||/credit|billing|insufficient_quota|exceeded your current quota|balance/i.test(m)) throw new Error('The key works, but the account has no credit yet. Add $5 on the billing page (💳 in Settings → ✨ AI key), then try again.'+(m?' ('+m+')':''));
    if(r.status===429) throw new Error('The AI service says to slow down, or the account is out of credit. Check the billing page, wait a minute and try again.'+(m?' ('+m+')':''));
    if(r.status===404) throw new Error('That model name was not found. Pick another model in Settings → ✨ AI key.'+(m?' ('+m+')':''));
    throw new Error('The AI service returned an error ('+r.status+')'+(m?': '+m:'.')); }
  return body;
}
// user is the coach's text, or {text, image:{mime,data}} with a base64 photo, or {text,
// images:[…]} with several pictures (🎥 Practice from video sends a clip's frames; all three
// companies take many images in one call). user.maxTokens raises the reply limit.
export const aiImgs=user=>typeof user==='string'||!user?[]:(user.images||(user.image?[user.image]:[]));
export async function aiCall(prov,key,model,system,user,signal){
  if(prov==='app') return aiRelay(system,user,signal);
  const text=typeof user==='string'?user:user.text, imgs=aiImgs(user), maxT=(typeof user!=='string'&&+user.maxTokens)||16000;
  if(prov==='claude'){
    const content=imgs.length?[...imgs.map(img=>({type:'image',source:{type:'base64',media_type:img.mime,data:img.data}})),{type:'text',text}]:text;
    // A long system text (💬 AI answers send the whole How to use guide) is marked for
    // prompt caching: the next questions within 5 minutes read it at a tenth of the price.
    const req={model,max_tokens:maxT,system:system.length>8000?[{type:'text',text:system,cache_control:{type:'ephemeral'}}]:system,messages:[{role:'user',content}]};
    if(/^claude-(opus|sonnet|haiku|fable)-5/.test(model)) req.output_config={effort:'low'}; // drawing a drill needs little thinking; keeps it quick and cheap
    const b=await aiFetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify(req)},signal);
    if(b.stop_reason==='refusal') throw new Error('The AI declined this request. Try describing the drill another way.');
    return (b.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('');
  }
  if(prov==='openai'){
    const b=await aiFetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+key},body:JSON.stringify({model,messages:[{role:'system',content:system},{role:'user',content:imgs.length?[{type:'text',text},...imgs.map(img=>({type:'image_url',image_url:{url:`data:${img.mime};base64,${img.data}`}}))]:text}],response_format:{type:'json_object'}})},signal);
    const c=b.choices&&b.choices[0]; if(c&&c.message&&c.message.refusal) throw new Error('The AI declined this request. Try describing the drill another way.');
    return (c&&c.message&&c.message.content)||'';
  }
  const b=await aiFetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':key},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:imgs.length?[...imgs.map(img=>({inlineData:{mimeType:img.mime,data:img.data}})),{text}]:[{text}]}],generationConfig:{responseMimeType:'application/json'}})},signal);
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
export const aiNum=(v,d=0)=>{ const n=+v; return isFinite(n)?n:d; };
// base: the drill that was changed, if any. Objects the AI kept (same id) keep what the AI
// never sees, such as roster names, jersey numbers, colors and sizes.
export function aiBuildDrill(j,base){
  if(!j||typeof j!=='object') throw new Error('The AI did not return a drill. Try again.');
  const W=AI_PACK.w, H=AI_PACK.h, cx=x=>Math.min(W,Math.max(0,Math.round(aiNum(x)*10)/10)), cy=y=>Math.min(H,Math.max(0,Math.round(aiNum(y)*10)/10));
  const pt=p=>Array.isArray(p)?{x:cx(p[0]),y:cy(p[1])}:{x:cx(p&&p.x),y:cy(p&&p.y)};
  const d=newDrill(String(j.name||'AI drill').slice(0,60));
  d.minutes=Math.min(90,Math.max(1,Math.round(aiNum(j.minutes,10))));
  d.view=VIEWS[j.view]?j.view:'full';
  d.notes=String(j.notes||'').replace(/\\n/g,'\n').slice(0,1200);
  const ids={}, byNum={}, was=base?aiIdsOf(base).byAi:{};
  for(const o of Array.isArray(j.objects)?j.objects:[]){
    if(!o||!OBJ_NAMES[o.type]||o.type==='gear'||(AI_PACK.skip||[]).includes(o.type)) continue;
    const n={id:uid(),type:o.type,x:cx(o.x),y:cy(o.y)};
    if(o.type==='player'){ n.role=ROLES.includes(o.role)?o.role:ROLES[0]; n.team=o.team==='B'?'B':'A'; const k=n.team+n.role; n.num=Math.min(99,Math.max(1,Math.round(aiNum(o.num,0))||((byNum[k]||0)+1))); byNum[k]=Math.max(byNum[k]||0,n.num); }
    if(o.type==='coach') n.num=Math.min(9,Math.max(1,Math.round(aiNum(o.num,1))));
    if(o.type==='text'){ n.text=String(o.text||'').slice(0,60); if(!n.text) continue; }
    if(o.type==='number') n.n=Math.min(9,Math.max(0,Math.round(aiNum(o.n,1))));
    if(o.type==='net'||o.type==='minigoal'){ const r=Math.round(aiNum(o.rot,0)/90)*90; if(r) n.rot=((r%360)+360)%360; }
    const b=o.id!=null&&was[String(o.id)]; if(b&&b.type===n.type) for(const k of Object.keys(b)) if(!(k in n)&&k!=='id'&&b[k]!==undefined) n[k]=clone(b[k]);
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
  if(!d.objects.some(o=>o.type==='puck')){ const f=d.lines.find(l=>!isSkate(l.kind)||isCarry(l.kind)); if(f){ const p=f.points[0], q=f.points[1]; const len=Math.hypot(q.x-p.x,q.y-p.y)||1; d.objects.push({id:uid(),type:'puck',x:cx(p.x+(q.x-p.x)/len*2.5),y:cy(p.y+(q.y-p.y)/len*2.5)}); } }
  const cap=j.captions&&typeof j.captions==='object'?j.captions:{}; steps.forEach((s,si)=>{ const c=cap[s]??cap[String(s)]; if(c&&String(c).trim()) d.captions[si+1]=String(c).slice(0,140); });
  d.ai=true; // marks a draft (removed by Keep)
  return surfTag(normDrill(d)); // drawn on the rink size picked now (data.js surfTag)
}
// The drill as the AI sees it when asked to change it (ids are positions, coordinates rounded).
export function aiIdsOf(d){ const ids={}, byAi={}, cnt={};
  for(const o of d.objects){ const k=o.type==='player'?o.team+o.role:o.type; cnt[k]=(cnt[k]||0)+1; let id=o.type==='player'?(o.team==='B'?'B':'')+o.role+(o.num||cnt[k]):o.type+cnt[k]; while(byAi[id]) id+='x'; ids[o.id]=id; byAi[id]=o; }
  return {ids,byAi}; }
export function aiDrillJSON(d){
  const {ids}=aiIdsOf(d); const r=n=>Math.round(n*10)/10;
  const objects=d.objects.map(o=>{ const id=ids[o.id];
    const x={id,type:o.type,x:r(o.x),y:r(o.y)}; if(o.type==='player'){ x.role=o.role; x.team=o.team; x.num=o.num; } if(o.text) x.text=o.text; if(o.type==='number') x.n=o.n; return x; });
  const lines=d.lines.map(l=>{ const x={kind:l.kind,step:l.step,points:l.points.map(p=>[r(p.x),r(p.y)])}; if(l.actor&&ids[l.actor]) x.by=ids[l.actor]; if(l.color&&l.color!==COLORS[0]) x.color=l.color; if(l.end||l.stop) x.end=l.end||'stop'; if(l.delay) x.delay=l.delay; return x; });
  return JSON.stringify({name:d.name,minutes:d.minutes,view:d.view,notes:d.notes,objects,lines,captions:d.captions||{}});
}

/* ================= the Describe / Change a drill window ================= */
// G.aiDraft, while a draft shows on the rink: {id, text, img, prevId, orig, change}.
//   A new drill (Describe or photo): orig is null, prevId is the drill that was open.
//   A change to an existing drill: orig is a copy of the drill before any AI change (Put back
//   restores it) and change {text, from} is the last change, so Try again redoes it from the same start.
G.aiBusy=null; G.aiDraft=null;
const AI_EXAMPLES={hockey:'2 on 0: two lines in opposite corners. The first player in each line skates up the boards, they pass the puck back and forth down the rink, and one of them shoots on the goalie.',
  soccer:'2v1 to goal: two attackers start at the halfway line with one defender in front of the box. They pass twice and the second attacker shoots past the keeper.',
  football:'Slant-flat vs air: shotgun QB, center, two receivers on the left. The outside receiver runs a slant, the slot runs to the flat, and the QB throws to the slant.',
  basketball:'Pick and roll 2 on 0: the guard at the top of the key, the center at the elbow. The center sets a screen, the guard dribbles off it, the center rolls to the rim and the guard passes to him for a layup.'};
const AI_CHANGE_EX={hockey:'For example: add a defenseman who gaps up, or make it 3-on-2',soccer:'For example: add a second defender, or make the shot a first-time finish',football:'For example: add a linebacker and a corner, or make it a run play',basketball:'For example: add two defenders, or make it a dribble handoff'};
// A pack can bring its own examples: AI_PACK.examples {drill, change, plan} (lacrosse does).
const AI_EXX=AI_PACK.examples||{};
if(AI_EXX.drill) AI_EXAMPLES[SPORT.id]=AI_EXX.drill;
if(AI_EXX.change) AI_CHANGE_EX[SPORT.id]=AI_EXX.change;
const aiIsEmpty=d=>!d||(!d.objects.length&&!d.lines.length);
// The window. mode 'new' draws a new drill (words and/or a photo); 'change' changes the open drill.
export function aiOpen(mode){
  closeMenu();
  if(!aiReady()){ aiSetupPrompt(()=>aiOpen(mode)); return; }
  let change=mode==='change';
  if(change&&aiIsEmpty(G.drill)){ change=false; toast('This drill is empty, so describe a new one'); }
  const s=aiLoad(), p=AI_PROVIDERS[s.provider]; G.aiImg=null;
  const mic=aiMicOK()?`<button type="button" class="btn" id="aiMic" data-act="aiMic" aria-label="Speak" title="Speak">🎤 Speak</button>`:'';
  const photo=change?'':`<button type="button" class="btn" data-act="aiPhoto" title="Photo or screenshot of a drill: a whiteboard, paper, a book page or another app">📷 Photo</button><input type="file" id="aiFile" accept="image/*" hidden>`;
  const quick=change?`<div class="aiquick" role="group" aria-label="One-tap changes"><button type="button" class="btn" data-act="aiQuick" data-v="easier">− Easier</button><button type="button" class="btn" data-act="aiQuick" data-v="harder">＋ Harder</button><select id="aiAge" aria-label="Fit to an age group"><option value="">Age group…</option>${AI_AGES.map(([k,l])=>`<option value="${k}">${k==='Adult'?'Adults':k+' ('+l+')'}</option>`).join('')}</select></div><p class="note" style="margin:2px 0 8px">One tap, or say how to change it:</p>`:'';
  openModal(`<div class="aihead"><span aria-hidden="true">✨</span><h3>${change?'Change this drill':'Describe a drill'}<span class="sub">${change?esc(p.short)+' changes “'+esc(G.drill.name)+'” on the '+TERM.surface+'. You can put the old one back.':esc(p.short)+' draws it on the '+TERM.surface+' for you'}</span></h3></div>
  <form id="aiForm">${quick}<div id="aiPic" class="aipic" hidden></div><textarea id="aiText" rows="${change?3:5}" maxlength="1500" placeholder="${esc(change?(AI_CHANGE_EX[SPORT.id]||'Say how to change it'):(AI_EXAMPLES[SPORT.id]||'Describe the drill'))}">${change?'':esc(s.last||'')}</textarea>
  <p class="note" id="aiMicNote" style="margin:4px 0 0">${change?'Type, or '+(mic?'tap 🎤 Speak.':'use the keyboard’s 🎙 mic.'):(mic?'Type, tap 🎤 Speak and talk, or ':'Type, dictate with the keyboard’s 🎙 mic, or ')+'tap 📷 Photo for a whiteboard sketch or a screenshot of a drill. Say who is where, where they skate, the passes, and the shot.'}</p>
  <div id="aiStatus" class="aistatus" hidden></div>
  <div class="row">${mic}${photo}<span style="flex:1"></span><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri" id="aiGo">${change?'✨ Change it':'✨ Draw it'}</button></div></form>
  <p class="note" style="margin-bottom:0">${aiVia(p,'Your words'+(change?' and this drill':', and a photo if you add one,'))} <a href="#" data-act="aiSettings">AI settings</a></p>`);
  modal.querySelector('.mcard').classList.add('aicard');
  const ta=$('#aiText'); if(!change||matchMedia('(pointer:fine)').matches) setTimeout(()=>{ ta.focus(); ta.setSelectionRange(ta.value.length,ta.value.length); },60);
  ta.addEventListener('keydown',e=>{ if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){ e.preventDefault(); $('#aiForm').requestSubmit(); } });
  $('#aiForm').addEventListener('submit',e=>{ e.preventDefault(); aiGenerate(ta.value,change?'change':'new',G.aiImg); });
  const age=$('#aiAge'); if(age) age.addEventListener('change',()=>{ if(age.value) aiGenerate(aiQuick(age.value),'change',null,'Fitting it to '+age.options[age.selectedIndex].text); });
  const f=$('#aiFile'); if(f) f.addEventListener('change',()=>{ const x=f.files&&f.files[0]; f.value=''; if(x) aiPhotoPick(x); });
}
G.aiResume=null; // what to reopen after 🟣 Use my Claude app in the setup window
export function aiSetupPrompt(then){
  G.aiResume=typeof then==='function'?then:null;
  openModal(`<div class="aihead"><span aria-hidden="true">✨</span><h3>Drills and practices with AI<span class="sub">An optional extra: everything else works without it</span></h3></div>
  <p>Type or say a drill in plain words, like <i>“${esc(AI_EXAMPLES[SPORT.id]||'')}”</i>, or snap a photo of a whiteboard sketch, and AI draws the players, lines, passes and steps for you. It can also change a drill (easier, harder, for an age group) and plan a whole practice.</p>
  <p>It uses <b>your own AI key</b> from Claude, ChatGPT (OpenAI) or Gemini. The app is free and has no server: you pay the AI company directly (usually a cent or a few cents a drill), and Gemini has a free tier. It takes about 2 minutes to set up.</p>
  ${aiAppOK()?`<p>🟣 <b>Pro:</b> or use <b>your Claude app</b> with no key. The app copies each request, you paste it into Claude (on this device or another), then paste Claude’s answer back. It is free with your Claude subscription, just a few more taps.</p>`:''}
  <div class="row"><button class="btn" data-act="closeModal">Not now</button>${aiAppOK()?'<button class="btn" data-act="aiUseApp">🟣 Use my Claude app</button>':''}<button class="btn pri" data-act="aiSettings">Set up a key</button></div>`);
  modal.querySelector('.mcard').classList.add('aicard');
}
function aiUseApp(){ const t=aiLoad(); t.provider='app'; if(!aiSave(t)) return; const then=G.aiResume; G.aiResume=null; closeModal(); renderAiBox();
  toast('🟣 AI now uses your Claude app. Change it in Settings → ✨ AI'); if(then) setTimeout(then,0); }
export function aiStatus(html,err){ const s=$('#aiStatus'); if(!s) return; s.hidden=!html; s.className='aistatus'+(err?' err':''); s.innerHTML=html||''; }

/* ---- photo of a sketch ---- */
// The photo is shrunk on the device (longest side 1568 px, JPEG) before it is sent: that is the
// size the models read best, it keeps the request small on a phone connection, and it turns
// iPhone HEIC photos into JPEG.
export async function aiShrink(file,max=1568){
  const url=URL.createObjectURL(file);
  try{
    const im=await new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=()=>no(new Error('That photo could not be opened. Try a JPEG or PNG, or take the photo again.')); i.src=url; });
    const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)), w=Math.max(1,Math.round(im.naturalWidth*k)), h=Math.max(1,Math.round(im.naturalHeight*k));
    const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,w,h); g.drawImage(im,0,0,w,h);
    const du=c.toDataURL('image/jpeg',0.85); return {mime:'image/jpeg',data:du.slice(du.indexOf(',')+1),url:du,w,h};
  }finally{ URL.revokeObjectURL(url); }
}
async function aiPhotoPick(file){
  try{ G.aiImg=await aiShrink(file); }catch(e){ aiStatus(esc(e.message||String(e)),true); return; }
  const box=$('#aiPic'); if(!box) return;
  box.innerHTML=`<img src="${G.aiImg.url}" alt="Your sketch"><div><b>📷 Photo added</b><span>AI draws it and writes what the drill does in the notes. Add anything it doesn’t show (optional).</span></div><button type="button" class="btn sm" data-act="aiPhotoClear" aria-label="Remove the photo">✕</button>`;
  box.hidden=false; const ta=$('#aiText'); if(ta){ ta.value=''; ta.placeholder='Optional: for example, the X’s are forwards and they shoot on the right net'; } aiStatus('');
}
function aiPhotoClear(){ G.aiImg=null; const b=$('#aiPic'); if(b){ b.hidden=true; b.innerHTML=''; } }

/* ---- making the drill ---- */
// mode: 'new' (a new drill from words and/or a photo), 'change' (change the open drill),
// 'retry' (Try again on the draft that is showing). label names a one-tap change for the status line.
export async function aiGenerate(text,mode,img,label){
  text=String(text||'').trim(); if(!text&&!img){ toast(mode==='change'?'Say how to change the drill first':'Describe the drill first'); return; }
  if(G.aiBusy) return; aiMicStop();
  const s=aiLoad(), key=aiKey(s); if(!key){ aiSetupPrompt(); return; }
  let from=null;
  if(mode==='change') from=G.drill;
  else if(mode==='retry'){ if(!G.aiDraft) return; if(G.aiDraft.change){ from=G.aiDraft.change.from; text=G.aiDraft.change.text; } else { text=G.aiDraft.text; img=G.aiDraft.img; } }
  if(mode==='new'&&text&&!img){ s.last=text; aiSave(s); }
  const sketch='Draw the drill in this photo of a coach’s sketch, and write what it does in the notes.';
  const user=from?`Here is the current drill:\n${aiDrillJSON(from)}\n\nChange it like this: ${text}`:img?{text:text?sketch+' The coach adds: '+text:sketch,image:img}:`Draw this drill: ${text}`;
  const ctl=new AbortController(), timer=aiTimer(ctl,120000); G.aiBusy=ctl;
  modal.querySelectorAll('#aiGo,.aiquick .btn,#aiAge').forEach(b=>b.disabled=true);
  aiStatus(`<span class="aispin" aria-hidden="true"></span> ${key==='app'?'Waiting for the Claude app’s answer':from?esc(label||'Changing your drill'):img?'Reading your sketch':'Drawing your drill'}… <button type="button" class="btn sm" data-act="aiCancel">Stop</button>`);
  if(mode==='retry'&&!modal.classList.contains('show')) toast(from?'✨ Changing it again…':'✨ Drawing it again…');
  try{
    const out=await aiCall(s.provider,key,aiModel(s),aiSystem(),user,ctl.signal);
    const j=aiParse(out); if(img&&!from&&/not a drill sketch/i.test(String(j.name||''))&&!(j.objects||[]).length) throw new Error('That photo doesn’t look like a drill sketch. Try a clearer photo, or describe the drill in words.');
    const d=aiBuildDrill(j,from);
    if(from) aiPutChange(d,text,from,mode==='retry'); else aiPlace(d,text,img,mode==='retry');
    closeModal(); toast(from?'✨ Drill changed. Keep it, or put the old one back':'✨ Here is your drill');
    setTimeout(()=>{ if(G.drill&&G.drill.id===d.id&&G.drill.lines.length&&!G.A) animPlay(); },500);
  }catch(e){
    if(e.name==='AbortError'){ aiStatus(G.aiBusy&&G.aiBusy.stopped?'Stopped.':'The AI took too long. Try again.',true); }
    else { if(modal.classList.contains('show')) aiStatus(esc(e.message||String(e)),true); else toast(e.message||String(e)); }
  }finally{ clearTimeout(timer); G.aiBusy=null; modal.querySelectorAll('#aiGo,.aiquick .btn,#aiAge').forEach(b=>b.disabled=false); const a=$('#aiAge'); if(a) a.value=''; }
}
// A new drill goes in the plan after the drill that was open, as a draft. Try again replaces
// the draft's drawing in the same place.
function aiPlace(d,text,img,replace){
  const cur=replace&&G.aiDraft&&G.plan.drills.find(x=>x.id===G.aiDraft.id);
  if(cur){ const i=G.plan.drills.indexOf(cur); d.id=cur.id; G.plan.drills[i]=d; }
  else { const i=G.plan.drills.indexOf(G.drill); G.plan.drills.splice(i+1,0,d); G.aiDraft={id:d.id,text,img:img||null,prevId:G.drill.id,orig:null,change:null}; }
  G.drill=d; resetEditor(); touch(); saveNow(); renderAll(); aiRenderDraft();
}
// A change rewrites the open drill in place (same drill, same spot in the plan, same library
// link and stations), so ⌘Z / Undo can step back too. The first change keeps a copy for Put back.
function aiPutChange(d,text,from,isRetry){
  const id=isRetry&&G.aiDraft?G.aiDraft.id:from.id, cur=G.plan.drills.find(x=>x.id===id); if(!cur) return;
  if(!isRetry){ if(!(G.aiDraft&&G.aiDraft.id===id)) G.aiDraft={id,text:'',img:null,prevId:null,orig:clone(cur),change:null}; G.aiDraft.change={text,from:clone(from)}; }
  if(G.drill!==cur){ G.drill=cur; resetEditor(); }
  pushUndo();
  for(const k of ['name','minutes','view','notes','captions','objects','lines']) cur[k]=d[k];
  if(!(+cur.minutes)) cur.minutes=from.minutes;
  cur.ai=true; animReset(true); touch(); saveNow(); renderAll(); aiRenderDraft();
}
export function aiRenderDraft(){
  let bar=$('#aiDraft');
  const dr=canEdit()&&G.aiDraft&&G.drill&&G.drill.id===G.aiDraft.id&&G.plan.drills.includes(G.drill);
  const pl=!dr&&canEdit()&&G.aiPlanDraft&&G.plan&&G.plan.id===G.aiPlanDraft.id&&G.db.plans.includes(G.plan);
  // The same bar offers Keep / Remove for a plan just opened from a shared link (share.js).
  const sh=!dr&&!pl&&canEdit()&&G.sharedPlanDraft&&G.plan&&G.plan.id===G.sharedPlanDraft.id&&G.db.plans.includes(G.plan);
  if(!dr&&!pl&&!sh){ if(bar) bar.hidden=true; return; }
  if(!bar){ const n=$('#notice'); bar=document.createElement('div'); bar.id='aiDraft'; (n||document.body).insertAdjacentElement(n?'afterend':'afterbegin',bar); }
  const ch=dr&&G.aiDraft.orig;
  bar.innerHTML=sh?`<span class="msg">🔗 <b>Shared plan</b><span class="aiwide">: ${G.plan.drills.length} drill${G.plan.drills.length===1?'':'s'}, ${G.plan.drills.reduce((a,x)=>a+(+x.minutes||0),0)} min. Play any drill, then keep it</span></span><button class="btn" data-act="sharedPlanRemove">Remove</button><button class="btn" data-act="drawerOpen">☰ Drills</button><button class="btn pri" data-act="sharedPlanKeep">✓ Keep plan</button>`
    :pl?`<span class="msg">✨ <b>AI practice plan</b><span class="aiwide">: ${G.plan.drills.length} drill${G.plan.drills.length===1?'':'s'}, ${G.plan.drills.reduce((a,x)=>a+(+x.minutes||0),0)} min. Check that each drill is safe for your players, then keep it</span></span><button class="btn" data-act="aiPlanDiscard">Discard plan</button><button class="btn" data-act="drawerOpen">☰ Drills</button><button class="btn pri" data-act="aiPlanKeep">✓ Keep plan</button>`
    :`<span class="msg">✨ <b>${ch?'AI change':'AI draft'}</b><span class="aiwide">: ${ch?'check that it is safe for your players, then keep it or put the old drill back':'check that it is safe for your players, then keep it or change it'}</span></span><button class="btn" data-act="aiDiscard">${ch?'↶ Put back':'Discard'}</button><button class="btn" data-act="aiRetry">↻ Try again</button><button class="btn" data-act="aiChange">✎ Change…</button><button class="btn pri" data-act="aiKeep">✓ Keep</button>`;
  bar.hidden=false;
}
export function aiKeep(){ const d=G.aiDraft&&G.plan.drills.find(x=>x.id===G.aiDraft.id); if(d){ delete d.ai; touch(); saveNow(); } G.aiDraft=null; aiRenderDraft(); toast('Drill kept. Edit it like any other drill.'); }
export function aiDiscard(){ const a=G.aiDraft, d=a&&G.plan.drills.find(x=>x.id===a.id); G.aiDraft=null;
  if(d&&a.orig){ if(G.drill!==d){ G.drill=d; resetEditor(); } pushUndo(); for(const k of Object.keys(d)) if(!(k in a.orig)) delete d[k]; Object.assign(d,clone(a.orig)); animReset(true); touch(); saveNow(); renderAll(); aiRenderDraft(); toast('The drill is back the way it was'); return; }
  if(d){ G.plan.drills=G.plan.drills.filter(x=>x!==d); if(!G.plan.drills.length) G.plan.drills.push(newDrill('Drill 1')); G.drill=G.plan.drills.find(x=>x.id===a.prevId)||G.plan.drills[0]; resetEditor(); touch(); saveNow(); renderAll(); }
  aiRenderDraft(); toast('AI draft discarded'); }
export function aiRetry(){ if(G.aiDraft) aiGenerate('', 'retry'); }

/* ================= ✨ Plan a practice ================= */
// Two kinds of call. First one call plans the practice: drill names, minutes, coaching notes
// and a short "draw" description for each drill. Then each drill is drawn by the same call as
// Describe a drill (aiSystem + aiBuildDrill), three at a time, so the coach sees progress and
// one bad drawing doesn't spoil the plan: a drill that can't be drawn keeps its name, minutes
// and notes, with the setup written out, and the coach can draw it or try ✨ Change on it.
G.aiPlanDraft=null; // {id, prevId, text} while a new AI plan is showing
const AI_PLAN_EX={hockey:'60 minutes, U12, work on breakouts. 14 skaters and 2 goalies, full ice.',soccer:'75 minutes, U10, work on passing and finishing. 12 players, half a field.',football:'90 minutes, high school JV, work on the inside run game and tackling. 30 players, full field.',basketball:'75 minutes, U12, work on ball screens and help defense. 10 players, two baskets.'};
if(AI_EXX.plan) AI_PLAN_EX[SPORT.id]=AI_EXX.plan;
export function aiPlanSystem(){
  const S=SPORT.name.toLowerCase();
  return `You plan ${S} practices for a coach's practice-planning app. The coach describes the practice in plain words (length, age group or level, number of players, the skill or system to work on). You return the plan as JSON. The app then draws each drill on the ${TERM.surface} from your "draw" text, so describe each drill precisely.

RULES
- Start with a warm-up and finish with a cooldown, a fun competitive game, or a small-area game, unless the coach says otherwise.
- The drills' minutes add up to the practice length. If the coach gives no length, plan 60 minutes. Most drills run 6 to 15 minutes. Plan 4 to 8 drills.
- Build from simple to game-like. Most drills work on the focus the coach asked for; name the focus in the plan name.
- ${AI_AGE_GUIDE}
- Use the number of players and the ${TERM.surface} space the coach gives. If the coach gives none, plan for a typical team.

THE ${TERM.Surface.toUpperCase()}
${AI_PACK.guide}

For each drill give: "name" (short, a name coaches know), "minutes", "view" ("full", "half" or "zone"; ${AI_PACK.views||'"half"/"zone" show the right end'}), "notes" (2 to 4 short coaching points, one per line, separated by \\n), and "draw": 2 to 4 sentences that say exactly where each line of players starts (use the landmarks above), where the first players move, the passes, and the shot, in order. The draw text is for drawing one repetition of the drill, so describe the first group only.

Reply with ONLY one JSON object, no other text, in exactly this shape:
{"name":"…","drills":[{"name":"…","minutes":10,"view":"full","notes":"…","draw":"…"}]}`;
}
// Age-group presets for Plan a practice: one tap sets the age and a usual practice length,
// and the plan call gets that age's rules (how much space, how many stations, how long a
// drill runs, what to teach). A pack can give its own rules per age in AI_PACK.ages, and
// its own label in AI_PACK.ageLabels (football's "HS"); these are the defaults.
export const AI_PLAN_AGES=[['U8','8 & under',45],['U10','9–10',60],['U12','11–12',60],['U14','13–14',75],['U16','15–18 · high school',75],['Adult','adults',60]];
export const AI_PLAN_LENS=[30,45,60,75,90];
const AI_AGE_RULES={
  U8:`Ages 8 and under. Station-based: split the ${TERM.surface} into 3 or 4 small areas and rotate groups every 6 to 8 minutes, so nobody stands in a line. Games, races and tag over patterns. One simple skill per station (balance, agility, ${TERM.ball} control, short passes, shooting at an open net). Finish with a small-sided game in a small area. No systems, no long explanations, no conditioning skates.`,
  U10:`Ages 9 and 10. Mostly stations and small areas (half or a third of the ${TERM.surface}), with one or two simple full-area drills. Lots of ${TERM.ball} touches, passing and receiving on the move, shooting in stride, 1-on-1 battles and small-sided games. Simple 2-on-1 reads. Short drills (6 to 10 minutes).`,
  U12:`Ages 11 and 12. Skill work at game speed plus first team concepts: passing on the move, give and go, 2-on-1 and 3-on-2 rushes, simple breakouts or build-up play, basic positioning. Mix stations with full-area drills and end with a small-area or controlled game.`,
  U14:`Ages 13 and 14. Game-speed drills with pressure and decisions: rushes, breakouts, regroups, defensive coverage, battles, and simple special situations. Compete in most drills. Teach one team system per practice and finish with a game situation.`,
  U16:`Ages 15 to 18, high school level. High pace with short, intense drills and quick transitions. Full-area systems (breakouts, forecheck or pressing, defensive zone coverage), special situations, battles and conditioning built into the drills. Little standing around.`,
  Adult:`Adult players. Keep it fun and efficient: a short warm-up, skill drills that flow, rushes or attacking patterns, and a long game or scrimmage at the end. Plan for mixed skill levels and avoid heavy conditioning.`};
export const aiAgeRule=k=>(AI_PACK.ages&&AI_PACK.ages[k])||AI_AGE_RULES[k]||'';
export const aiAgeName=a=>(AI_PACK.ageLabels&&AI_PACK.ageLabels[a[0]])||(a[0]==='U16'?'U16/HS':a[0]);
export function aiPlanOpen(){
  closeMenu();
  if(!aiReady()){ aiSetupPrompt(aiPlanOpen); return; }
  const s=aiLoad(), p=AI_PROVIDERS[s.provider];
  const mic=aiMicOK()?`<button type="button" class="btn" id="aiMic" data-act="aiMic" aria-label="Speak" title="Speak">🎤 Speak</button>`:'';
  G.aiPlanAge=AI_PLAN_AGES.some(a=>a[0]===s.lastAge)?s.lastAge:''; G.aiPlanLen=AI_PLAN_LENS.includes(s.lastLen)?s.lastLen:0; G.aiPlanLenSet=false;
  openModal(`<div class="aihead"><span aria-hidden="true">✨</span><h3>Plan a practice<span class="sub">${esc(p.short)} plans it and draws every drill as a new plan</span></h3></div>
  <form id="aiForm"><div class="mlab">Age group</div><div class="tagrow aiages" id="aiAges" role="group" aria-label="Age group">${AI_PLAN_AGES.map(a=>`<button type="button" class="tag" data-act="aiPlanAge" data-v="${a[0]}" title="${esc(a[1])}">${esc(aiAgeName(a))}</button>`).join('')}</div>
  <div class="mlab">Length</div><div class="tagrow aiages" id="aiLens" role="group" aria-label="Practice length">${AI_PLAN_LENS.map(n=>`<button type="button" class="tag" data-act="aiPlanLen" data-v="${n}">${n} min</button>`).join('')}</div>
  <p class="note" id="aiAgeNote" style="margin:2px 0 6px"></p>${G.reviewChipH?G.reviewChipH():''}
  <textarea id="aiText" rows="3" maxlength="1500" placeholder="">${esc(s.lastPlan||'')}</textarea>
  <div id="aiStatus" class="aistatus" hidden></div>
  <div class="row">${mic}<span style="flex:1"></span><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri" id="aiGo">✨ Plan it</button></div></form>
  <p class="note" style="margin-bottom:0">${aiVia(p)} ${p.app?'Claude plans the practice and draws every drill in one answer.':'A plan is several AI calls (one per drill), usually a few cents in all.'} <a href="#" data-act="aiSettings">AI settings</a></p>`);
  modal.querySelector('.mcard').classList.add('aicard');
  aiPlanChips();
  const ta=$('#aiText'); setTimeout(()=>{ ta.focus(); ta.setSelectionRange(ta.value.length,ta.value.length); },60);
  ta.addEventListener('keydown',e=>{ if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){ e.preventDefault(); $('#aiForm').requestSubmit(); } });
  $('#aiForm').addEventListener('submit',e=>{ e.preventDefault(); aiPlanGo(ta.value); });
}
// Tapping an age picks it (and its usual length, unless a length was tapped); tapping it again clears it.
export function aiPlanPick(kind,v){
  if(kind==='age'){ G.aiPlanAge=G.aiPlanAge===v?'':v; const a=AI_PLAN_AGES.find(x=>x[0]===G.aiPlanAge); if(a&&!G.aiPlanLenSet) G.aiPlanLen=a[2]; }
  else { G.aiPlanLen=G.aiPlanLen===+v?0:+v; G.aiPlanLenSet=!!G.aiPlanLen; }
  aiPlanChips(); }
G.aiPlanAge=''; G.aiPlanLen=0; G.aiPlanLenSet=false;
function aiPlanChips(){
  document.querySelectorAll('#aiAges .tag').forEach(b=>{ const on=b.dataset.v===G.aiPlanAge; b.classList.toggle('on',on); b.setAttribute('aria-pressed',String(on)); });
  document.querySelectorAll('#aiLens .tag').forEach(b=>{ const on=+b.dataset.v===G.aiPlanLen; b.classList.toggle('on',on); b.setAttribute('aria-pressed',String(on)); });
  const a=AI_PLAN_AGES.find(x=>x[0]===G.aiPlanAge), note=$('#aiAgeNote'), ta=$('#aiText');
  if(note) note.innerHTML=a?`<b>${esc(aiAgeName(a))}</b> (${esc(a[1])}): ${esc((aiAgeRule(a[0]).replace(/^Ages? [^.]*\.\s*|^Adult players\.\s*/,'').match(/^[^.]*\./)||[''])[0])}`:'Pick an age group for drills that suit it, or just describe the practice below.';
  if(ta) ta.placeholder=a?'Anything else (optional): how many players, what to work on, the space you have':'For example: '+(AI_PLAN_EX[SPORT.id]||'60 minutes, work on passing'); }
export async function aiPlanGo(text){
  text=String(text||'').trim(); const age=AI_PLAN_AGES.find(x=>x[0]===G.aiPlanAge), len=G.aiPlanLen;
  if(!text&&!age&&!len&&!(G.reviewPrompt&&G.reviewPrompt())){ toast('Pick an age group or describe the practice first'); return; }
  if(G.aiBusy) return; aiMicStop();
  const s=aiLoad(), key=aiKey(s), app=key==='app'; if(!key){ aiSetupPrompt(); return; }
  s.lastPlan=text; s.lastAge=age?age[0]:''; s.lastLen=len||0; aiSave(s);
  const rv=G.reviewPrompt?G.reviewPrompt():''; // 📝 "Use my reviews" (review.js)
  // The presets go first, in words, so the plan call and each drawing call both see them.
  const pre=[len?`${len} minutes.`:'',age?`Age group: ${aiAgeName(age)} (${age[1]}).`:''].filter(Boolean).join(' ');
  text=[pre,text||(age?'Choose a balanced focus that suits this age group.':'')].filter(Boolean).join(' ');
  const sys=(app?aiAppPlanHead():'')+aiPlanSystem()+(age?`\n\nAGE GROUP PRESET (${aiAgeName(age)}, ${age[1]}) — follow it over the general age advice above:\n${aiAgeRule(age[0])}`:'')+(app?aiAppPlanTail():'');
  const ctl=new AbortController(); let timer=aiTimer(ctl,120000); G.aiBusy=ctl;
  const go=$('#aiGo'); if(go) go.disabled=true;
  const stop=` <button type="button" class="btn sm" data-act="aiCancel">Stop</button>`;
  aiStatus(`<span class="aispin" aria-hidden="true"></span> ${app?'Waiting for the Claude app’s answer':'Planning your practice'}…`+stop);
  try{
    const plan=aiParse(await aiCall(s.provider,key,aiModel(s),sys,`Plan this practice: ${text}${rv}`,ctl.signal));
    const list=(Array.isArray(plan.drills)?plan.drills:[]).filter(x=>x&&typeof x==='object').slice(0,10);
    if(!list.length) throw new Error('The AI did not return any drills. Add a little more detail and try again.');
    clearTimeout(timer); timer=aiTimer(ctl,240000);
    let done=0; const n=list.length, out=new Array(n), bad=[];
    const prog=()=>aiStatus(`<span class="aispin" aria-hidden="true"></span> Drawing the drills: ${done} of ${n} done…`+stop);
    prog();
    const one=async i=>{ const x=list[i], name=String(x.name||'Drill '+(i+1)).slice(0,60), mins=Math.min(90,Math.max(1,Math.round(aiNum(x.minutes,10)))), notes=String(x.notes||'').replace(/\\n/g,'\n').slice(0,1200), draw=String(x.draw||'').slice(0,1200);
      let d=null;
      if(app){ try{ if(x.drill&&typeof x.drill==='object'){ d=aiBuildDrill(x.drill); if(!d.objects.length) d=null; } }catch(e){ d=null; } } // drawn in the same answer
      else if(draw) try{ d=aiBuildDrill(aiParse(await aiCall(s.provider,key,aiModel(s),aiSystem(),`Draw this drill: ${draw}\nDrill name: ${name}. It runs ${mins} minutes as part of this practice: ${text}`,ctl.signal))); }catch(e){ if(e.name==='AbortError') throw e; d=null; }
      if(!d){ d=newDrill(name); d.view=VIEWS[x.view]?x.view:'full'; d.notes=(notes?notes+'\n':'')+(draw?'Setup: '+draw:''); bad.push(name); }
      else { delete d.ai; if(notes) d.notes=notes; }
      d.name=name; d.minutes=mins; out[i]=d; done++; prog(); };
    let next=0; const worker=async()=>{ while(next<n){ const i=next++; await one(i); } };
    await Promise.all([worker(),worker(),worker()]);
    const p=newPlan(String(plan.name||'AI practice').slice(0,80)); p.drills=out.map(normDrill); p.ai=true;
    G.db.plans.push(p); G.aiPlanDraft={id:p.id,prevId:G.plan.id,text}; G.aiDraft=null;
    G.plan=p; G.drill=p.drills[0]; resetEditor(); touch(); saveNow(); closeModal(); renderAll();
    toast(bad.length?`✨ Practice planned. ${bad.length} drill${bad.length>1?'s':''} couldn’t be drawn: the setup is in the notes`:`✨ Your practice: ${n} drills, ${sumMin(p)} min`);
    setTimeout(()=>{ if(G.drill===p.drills[0]&&G.drill.lines.length&&!G.A) animPlay(); },600);
  }catch(e){
    if(e.name==='AbortError') aiStatus(G.aiBusy&&G.aiBusy.stopped?'Stopped. Nothing was added.':'The AI took too long. Try again.',true);
    else aiStatus(esc(e.message||String(e)),true);
  }finally{ clearTimeout(timer); G.aiBusy=null; const g=$('#aiGo'); if(g) g.disabled=false; }
}
export function aiPlanKeep(){ const p=G.aiPlanDraft&&G.db.plans.find(x=>x.id===G.aiPlanDraft.id); if(p){ delete p.ai; touch(); saveNow(); } G.aiPlanDraft=null; aiRenderDraft(); toast('Plan kept. Edit it like any other plan.'); }
export function aiPlanDiscard(){ const a=G.aiPlanDraft; G.aiPlanDraft=null; const p=a&&G.db.plans.find(x=>x.id===a.id);
  if(p){ G.db.plans=G.db.plans.filter(x=>x!==p); if(!G.db.plans.length) G.db.plans.push(newPlan()); G.plan=G.db.plans.find(x=>x.id===a.prevId)||G.db.plans[0]; G.drill=G.plan.drills[0]; resetEditor(); saveNow(); renderAll(); }
  aiRenderDraft(); toast('AI plan discarded'); }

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

/* ================= Settings → ✨ AI key ================= */
export function renderAiBox(){
  const box=$('#aiBox'); if(!box) return; const s=aiLoad(), pid=s.provider, p=AI_PROVIDERS[pid], key=s.keys[pid]||'', model=aiModel(s);
  const known=p.models.some(m=>m[0]===model);
  // The Claude app choice is listed at 🟣 Pro (and while it is the one chosen, so it can be changed).
  const provs=Object.entries(AI_PROVIDERS).filter(([k])=>k!=='app'||aiAppOK()||k===pid);
  const provSel=`<select id="aiProv">${provs.map(([k,v])=>`<option value="${k}"${k===pid?' selected':''}>${esc(v.name)}${s.keys[k]?' ✓':''}</option>`).join('')}</select>`;
  if(p.app){ box.innerHTML=aiAppBox(provSel);
    $('#aiProv').addEventListener('change',e=>{ const t=aiLoad(); t.provider=e.target.value; aiSave(t); renderAiBox(); }); return; }
  box.innerHTML=`<p class="note" style="margin-top:0">✨ <b>Describe a drill</b> (⋯ menu, or ✨ in the Plans panel) turns plain words or a 📷 photo of a sketch into a drawn, animated drill. ✨ <b>Change this drill</b> (easier, harder, an age group, or anything you say) and ✨ <b>Plan a practice</b> use the same key. It is optional and uses your own AI key: you pay the AI company directly, usually a cent or a few cents a drill.</p>
  <div class="mgrid" style="grid-template-columns:auto 1fr"><span>AI service</span>${provSel}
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
  catch(e){ aiKeyMsg((e.message||String(e)).replace(' Check it in Settings → ✨ AI key.',' Copy it again and tap 📋 Paste key.'),'err'); return false; } }

/* ================= 🟣 Claude app, no key ================= */
// Pro only (level.js 'aiapp'). For coaches with a Claude subscription (the Claude app on
// iPhone, iPad or Mac, or claude.ai) but no API key. A subscription can't be called from a web
// page, so the coach carries the request across by hand: aiCall('app',…) builds the same prompt
// the API would get (the system prompt and the coach's request in one message), shows the
// sheet below, and resolves with whatever the coach pastes back. Everything after that is the
// same as an API reply (aiParse, aiBuildDrill), so every AI tool works unchanged.
// Tools that make many API calls ask for everything in one answer instead: Plan a practice asks
// for each drill drawn inside the plan (aiAppPlanHead/Tail), and drawing a season's drills asks
// for up to 6 drills per answer (aiAppMany, season.js).
export function aiAppPrompt(system,user){
  const text=typeof user==='string'?user:user.text, imgs=aiImgs(user), many=imgs.length>1||!!user.many;
  return `${system}\n\n=== THE COACH'S REQUEST ===\n${many?`(${imgs.length>1?imgs.length+' pictures are':'The picture is'} attached to this message${imgs.length>1?', in order':''}.)\n`:imgs.length?'(The photo of the drill sketch is attached to this message.)\n':''}${text}\n\nReply with only the JSON object in one code block, with no other text.`; }
export const aiAppPlanHead=()=>`HOW TO DRAW A DRILL (you will draw every drill of the practice in your answer)\n${aiSystem()}\n\n=== YOUR TASK: PLAN A WHOLE PRACTICE AND DRAW EVERY DRILL ===\n`;
export const aiAppPlanTail=()=>`\n\nDRAW EVERY DRILL IN THIS SAME ANSWER: give each drill one more field, "drill", the drawn drill as one JSON object in the drill shape described above (name, minutes, view, notes, objects, lines, captions). The whole reply is still ONE JSON object: {"name":"…","drills":[{"name":"…","minutes":10,"view":"full","notes":"…","draw":"…","drill":{"name":"…","objects":[…],"lines":[…],"captions":{…}}}]}`;
// Several drills in one answer: asks are the per-drill requests the API path would send one by one.
// Returns one drill JSON (or null) per ask, in order.
export async function aiAppMany(asks,signal){
  const sys=aiSystem()+`\n\n=== SEVERAL DRILLS IN ONE ANSWER ===\nThis time draw ${asks.length} drills. Reply with ONLY one JSON object: {"drills":[…]} holding one drill object per request below, in the same order, each in the drill shape above.`;
  const out=aiParse(await aiCall('app','app','',sys,asks.map((a,i)=>`DRILL ${i+1} of ${asks.length}:\n${a}`).join('\n\n'),signal));
  const list=Array.isArray(out.drills)?out.drills:Array.isArray(out)?out:[];
  return asks.map((a,i)=>list[i]&&typeof list[i]==='object'?list[i]:null); }

let aiRel=null; // the open sheet: {end(err)}
const aiAbortErr=()=>{ try{ return new DOMException('Stopped','AbortError'); }catch(e){ const x=new Error('Stopped'); x.name='AbortError'; return x; } };
function aiRelay(system,user,signal){
  return new Promise((ok,no)=>{
    if(aiRel) aiRel.end(aiAbortErr());
    // user.many: pictures that aren't a drill sketch (🎥 video frames), even when there is only one.
    const prompt=aiAppPrompt(system,user), imgs=aiImgs(user), isMany=imgs.length>1||(imgs.length&&!!user.many), img=!isMany&&imgs.length===1&&imgs[0];
    // Several pictures (🎥 video frames on contact sheets): share them all at once (iPhone/iPad
    // share sheet → Save to Photos, or straight into the Claude app), or download each one.
    const many=isMany?`<li><b>Add ${imgs.length>1?'the '+imgs.length+' pictures':'the picture'} too.</b> Paste the request in Claude, then attach ${imgs.length>1?'all '+imgs.length+' pictures':'it'} (＋ or 📎) to the same message.<div class="arimgs">${imgs.map((m,i)=>`<img src="${m.url}" alt="Picture ${i+1}">`).join('')}</div><div class="arrow">${navigator.canShare?'<button type="button" class="btn" data-r="shareimgs">📤 Share '+(imgs.length>1?'pictures':'picture')+'</button>':''}<button type="button" class="btn" data-r="saveimgs">⬇ Save ${imgs.length>1?'pictures':'picture'}</button></div></li>`:'';
    const el=document.createElement('div'); el.id='aiRelay'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-labelledby','arH');
    el.innerHTML=`<div class="arcard">
  <div class="aihead"><span aria-hidden="true">🟣</span><h3 id="arH">Ask your Claude app<span class="sub">No key: it uses your own Claude subscription</span></h3></div>
  <ol class="arsteps">
  <li><b>Copy the request</b>, then open Claude and start a new chat.<div class="arrow"><button type="button" class="btn pri" data-r="copy">📋 Copy request</button><a class="btn" data-r="open" href="https://claude.ai/new" target="_blank" rel="noopener">Open Claude ↗</a></div></li>
  ${many}${img?`<li><b>Add your photo too.</b> Paste the request in Claude, then attach the same photo (＋ or 📎).<div class="arrow"><button type="button" class="btn" data-r="copyimg">📋 Copy photo</button><a class="btn" href="${img.url}" download="drill-sketch.jpg">⬇ Save photo</a></div></li>`:''}
  <li><b>Paste and send it.</b> Claude answers with a block of code.</li>
  <li><b>Copy Claude’s answer</b> (its copy button), come back here and paste it.<div class="arrow"><button type="button" class="btn pri" data-r="paste">📋 Paste answer</button></div>
  <textarea id="arIn" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Or paste Claude’s answer here"></textarea></li></ol>
  <div id="arMsg" class="aistatus" hidden></div>
  <details class="aiman"><summary>Show the request (${Math.round(prompt.length/100)/10}k characters)</summary><textarea id="arOut" rows="6" readonly></textarea></details>
  <div class="row"><button type="button" class="btn" data-r="cancel">Cancel</button><span style="flex:1"></span><button type="button" class="btn pri" data-r="use">✓ Use answer</button></div></div>`;
    document.body.appendChild(el);
    const $r=q=>el.querySelector(q), inp=$r('#arIn'), out=$r('#arOut'); out.value=prompt;
    const msg=(t,kind)=>{ const m=$r('#arMsg'); m.hidden=!t; m.className='aistatus'+(kind==='err'?' err':kind==='ok'?' arok':''); m.textContent=t||''; };
    const end=err=>{ if(!aiRel||aiRel.el!==el) return; aiRel=null; signal&&signal.removeEventListener('abort',onAbort); removeEventListener('keydown',onEsc,true); el.remove(); if(err) no(err); };
    // Escape cancels the sheet, never the window under it, wherever the focus is.
    const onEsc=e=>{ if(e.key!=='Escape') return; e.preventDefault(); e.stopImmediatePropagation(); if(G.aiBusy) G.aiBusy.stopped=true; end(aiAbortErr()); };
    addEventListener('keydown',onEsc,true);
    const onAbort=()=>end(aiAbortErr());
    if(signal){ if(signal.aborted){ el.remove(); no(aiAbortErr()); return; } signal.addEventListener('abort',onAbort); }
    aiRel={el,end};
    // Checks the pasted answer; quiet: only while typing or pasting, so a half-pasted answer shows no error.
    const use=quiet=>{ const t=inp.value.trim(); if(!t){ if(!quiet) msg('Paste Claude’s answer first.','err'); return; }
      try{ aiParse(t); }catch(e){ if(!quiet) msg('That isn’t Claude’s whole answer. In Claude, tap the copy button under the code block (or select all of it), then paste again.','err'); return; }
      end(null); ok(t); };
    const copyText=async()=>{ try{ await navigator.clipboard.writeText(prompt); return true; }catch(e){}
      try{ const d=$r('.aiman'); d.open=true; out.focus(); out.select(); if(document.execCommand('copy')) return true; }catch(e){} return false; };
    el.addEventListener('click',async e=>{ const b=e.target.closest('[data-r]'); if(!b) return; const r=b.dataset.r;
      if(r==='copy'){ const done=await copyText(); b.textContent=done?'✓ Copied':'📋 Copy request';
        msg(done?'Copied. Now open Claude, paste it in a new chat and send.':'This browser didn’t allow copying. Open “Show the request” below, select all of it and copy.',done?'ok':'err'); if(!done){ const d=$r('.aiman'); d.open=true; } }
      else if(r==='open'){ if(b.dataset.copied!=='1'){ b.dataset.copied='1'; copyText(); } } // opening Claude copies too, in case Copy was skipped
      else if(r==='copyimg'){ try{ const png=fetch(img.url).then(x=>x.blob()).then(bl=>createImageBitmap(bl)).then(bm=>{ const c=document.createElement('canvas'); c.width=bm.width; c.height=bm.height; c.getContext('2d').drawImage(bm,0,0); return new Promise(k=>c.toBlob(k,'image/png')); });
          await navigator.clipboard.write([new ClipboardItem({'image/png':png})]); msg('Photo copied. Paste it into the same Claude message.','ok'); }
        catch(err){ msg('This browser can’t copy a photo. Tap ⬇ Save photo, then attach it in Claude.','err'); } }
      else if(r==='shareimgs'||r==='saveimgs'){
        const files=await Promise.all(imgs.map(async(m,i)=>new File([await (await fetch(m.url)).blob()],(m.name||'picture-'+(i+1))+'.jpg',{type:'image/jpeg'})));
        if(r==='shareimgs'&&navigator.canShare&&navigator.canShare({files})){ try{ await navigator.share({files}); msg('Now attach the pictures to your Claude message.','ok'); }catch(err){ if(err.name!=='AbortError') msg('Sharing didn’t work here. Tap ⬇ Save pictures instead.','err'); } }
        else { for(const f of files){ const a=document.createElement('a'); a.href=URL.createObjectURL(f); a.download=f.name; document.body.appendChild(a); a.click(); a.remove(); await new Promise(k=>setTimeout(k,350)); } msg('Saved. Attach them to your Claude message.','ok'); } }
      else if(r==='paste'){ let t=''; try{ t=await navigator.clipboard.readText(); }catch(err){}
        if(t){ inp.value=t; msg(''); use(false); } else { inp.focus(); msg('This browser didn’t share the clipboard. Touch and hold the box above, tap Paste, then ✓ Use answer.','err'); } }
      else if(r==='use') use(false);
      else if(r==='cancel'){ if(G.aiBusy) G.aiBusy.stopped=true; end(aiAbortErr()); } });
    inp.addEventListener('paste',()=>setTimeout(()=>use(true),0));
    inp.addEventListener('input',()=>{ msg(''); });
    // Other keys stay in the sheet, so the app's shortcuts don't fire.
    el.addEventListener('keydown',e=>e.stopPropagation());
    const c=$r('[data-r=copy]'); c.focus(); setTimeout(()=>{ if(aiRel&&aiRel.el===el&&!el.contains(document.activeElement)) c.focus(); },80);
  });
}
// Settings → ✨ AI when the Claude app is chosen.
function aiAppBox(provSel){
  const ok=aiAppOK();
  return `<p class="note" style="margin-top:0">🟣 <b>Pro: AI with your Claude app, no key.</b> ✨ Describe a drill, 📷 photo to drill, ✨ Change (easier, harder, an age group), ✨ Plan a practice and 📅 Plan a season all work. Each time, the app copies a request; you paste it into Claude, then paste Claude’s answer back, and the app draws it. Free with your Claude subscription (Free, Pro or Max), just a few more taps than a key.</p>
  <div class="mgrid" style="grid-template-columns:auto 1fr"><span>AI service</span>${provSel}</div>
  ${ok?'':'<div class="aikeymsg err">This needs the 🟣 Pro level. Switch to Pro at the top of Settings, or pick a service with a key.</div>'}
  <h4>How it goes</h4><ol class="aisteps"><li>Tap ✨ and describe the drill as usual, then tap ✨ Draw it.</li><li>Tap 📋 Copy request, then Open Claude (the Claude app on iPhone and iPad, or claude.ai). Start a new chat, paste and send.</li><li>When Claude answers with a block of code, tap its copy button, come back and tap 📋 Paste answer. The drill appears, ready to play.</li></ol>
  <p class="note">A practice plan is one request: Claude plans it and draws every drill in one answer. A season is one request to plan it, then one for every few drills you draw. For a 📷 photo, attach the same photo in Claude.</p>
  <h4>Privacy</h4><ul class="note" style="margin-top:0"><li>This app sends nothing anywhere: you carry the request to Claude yourself, and it goes into your Claude chat history like any chat.</li><li>No roster names are in the request. Nothing goes to Center Line Sports.</li></ul>`; }

export const AI_ACT={ aiOpen:()=>aiOpen('new'), aiChange:()=>aiOpen('change'), aiKeep, aiDiscard, aiRetry, aiMic,
  aiQuick:b=>aiGenerate(aiQuick(b.dataset.v),'change',null,b.dataset.v==='easier'?'Making it easier':'Making it harder'),
  aiPhoto:()=>{ const f=$('#aiFile'); if(f) f.click(); }, aiPhotoClear, aiPlanOpen, aiPlanKeep, aiPlanDiscard,
  aiPlanAge:b=>aiPlanPick('age',b.dataset.v), aiPlanLen:b=>aiPlanPick('len',b.dataset.v),
  aiCancel:()=>{ if(G.aiBusy){ G.aiBusy.stopped=true; G.aiBusy.abort(); } },
  aiUseApp, aiSettings:(b,e)=>{ if(e&&e.preventDefault) e.preventDefault(); aiMicStop(); openSettings('ai'); }, aiKeySave, aiKeyPaste, aiKeyTest:(b,e)=>{ if(e&&e.preventDefault) e.preventDefault(); aiKeyTest(); }, aiKeyForget:(b,e)=>{ if(e&&e.preventDefault) e.preventDefault(); aiKeyForget(); } };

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
.aiman{margin:8px 0;font-size:14px}.aiman summary{cursor:pointer;color:#475569}
.aiquick{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 4px}.aiquick .btn,.aiquick select{flex:1 1 0;min-width:0;height:44px;font-size:15px;border-radius:10px;box-sizing:border-box}
.aiages{margin:2px 0 6px}.aiages .tag{min-height:36px;padding:4px 12px;font-size:14px}
.aiquick select{padding:0 6px;border:1px solid #cbd5e1;background:#fff;color:inherit}
.aipic{display:flex;align-items:center;gap:10px;margin:0 0 8px;padding:8px;border-radius:10px;background:#f1f5f9}.aipic[hidden]{display:none}
#aiRelay{position:fixed;inset:0;z-index:90;background:rgba(15,23,42,.5);display:flex;align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom))}
#aiRelay .arcard{background:#fff;color:#0f172a;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.3);padding:14px 16px;width:100%;max-width:520px;max-height:100%;overflow:auto;box-sizing:border-box}
.arsteps{margin:4px 0 8px;padding-left:22px;font-size:15px;line-height:1.35}.arsteps li{margin:0 0 10px}
.arrow{display:flex;gap:8px;margin-top:6px}.arrow .btn{flex:1 1 0;min-height:44px;display:flex;align-items:center;justify-content:center;text-decoration:none;border-radius:10px;box-sizing:border-box;padding:0 8px;font-size:15px}
#arIn,#arOut{width:100%;box-sizing:border-box;margin-top:6px;font-size:16px;font-family:ui-monospace,Menlo,monospace}#arOut{font-size:12px}
.aistatus.arok{background:#dcfce7;color:#166534}
.arimgs{display:flex;gap:6px;overflow-x:auto;margin-top:6px}.arimgs img{height:64px;border-radius:6px;flex:0 0 auto;border:1px solid #e2e8f0}
@media (max-width:360px){#aiRelay .arcard{padding:12px}.arrow .btn{font-size:14px;padding:0 4px}}
.aipic img{width:72px;height:72px;object-fit:cover;border-radius:6px;flex:0 0 auto;background:#fff}.aipic div{flex:1;min-width:0;font-size:13px;line-height:1.3}.aipic b{display:block;font-size:14px}`;
(()=>{ const st=document.createElement('style'); st.id='aiCss'; st.textContent=AI_CSS; document.head.appendChild(st);
  const add=document.querySelector('[data-act="addDrill"]'); if(add&&!document.querySelector('#addDrillBox [data-act="aiOpen"]')) add.insertAdjacentHTML('beforebegin',`<button data-act="aiOpen">✨ Describe it to AI</button>`);
  // ✨ Change with AI on the drill's screen, above the rows that fold.
  const cap=document.querySelector('#drawer [data-row="cap"]'); if(cap&&!document.querySelector('#drawer [data-act="aiChange"]')) cap.insertAdjacentHTML('beforebegin',`<button class="btn dai edit-only" data-act="aiChange" title="Change this drill by saying how: easier, harder, an age group, or anything else">✨ Change with AI</button>`); })();
