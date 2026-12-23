// 📅 Plan a season: the coach picks an age group, how many practices (6 to 20), how long
// each one is, the days of the week and the skills to cover, and AI spreads those skills
// across the whole season so no drill repeats. Uses the same bring-your-own-key AI as
// ✨ Plan a practice (ai.js): no server, the coach's own key, straight from the browser.
//
// How it works, in two kinds of call:
//  1. One "outline" call plans every practice at once: a title, a focus, and for each drill a
//     name, minutes, view and a one or two sentence "what" (the setup). Seeing the whole
//     season in one answer is what lets the AI build skills up in order and never use the
//     same drill twice. A drill from the coach's library or the sport's ⭐ starter pack can be
//     named instead ("lib"), and is copied already drawn, at no AI cost.
//  2. Drawing: each drill is drawn later by the same call as ✨ Describe a drill (aiSystem +
//     aiBuildDrill), three at a time. Practice 1 is drawn right away; the others are drawn when
//     the coach taps ✨ Draw on that practice (or Draw all in the season window), so a 20-practice
//     season doesn't cost 120 drawing calls up front. An undrawn drill keeps its setup in d.todo
//     and in its notes, and works like any drill (the coach can also draw it by hand).
//
// Each practice is a normal plan with p.season = {id, name, i, n, focus, age, len, arc}, so
// export, sync, backups, Run practice and plan links all work unchanged. The plans panel groups
// a season's practices under one heading (render.js), and a 📅 bar above the surface steps
// through them.
//
// Practice review (review.js, a separate module) fits in: when it is loaded it sets G.review
// {text(plan), plans(n), bad()}. Re-plan the rest of the season sends the reviews of the
// practices already run, so the practices still ahead adjust, and drills marked 👎 stay out.
// Without review.js, plan.review is read directly in the same shape.
//
// 🔵 Coach and 🟣 Pro: every action here starts with "ai", so level.js's AI selector hides it in
// 🟢 Rookie with the other AI tools. A pack opts in by importing this module after actions.js.
import { G } from './g.js';
import { newDrill, newPlan, normDrill } from './data.js';
import { ACT } from './actions.js';
import { AI_AGE_GUIDE, AI_PLAN_AGES, AI_PLAN_LENS, AI_PROVIDERS, aiAgeName, aiAgeRule, aiBuildDrill, aiCall, aiLoad, aiMicOK, aiModel, aiNum, aiParse, aiReady, aiSave, aiSetupPrompt, aiStatus, aiSystem, aiKey, aiTimer, aiVia, aiAppMany } from './ai.js';
import { animPlay } from './anim.js';
import { resetEditor } from './files.js';
import { closeMenu, closeModal, MENU_SUBS, openModal } from './menu.js';
import { renderAll, renderPlanList } from './render.js';
import { canEdit, modal } from './state.js';
import { saveNow, touch } from './storage.js';
import { AI_PACK, SPORT, TERM, VIEWS } from 'sport/sport.js';
import { STARTER_PACK } from 'sport/samples.js';
import { $, clone, esc, fmtDate, sumMin, toast, today, uid } from './util.js';

/* ================= what each sport's coaches usually cover ================= */
// Tap-to-pick skill chips in the Plan a season window. The coach can also type anything.
const ssSKILLS={
  hockey:['Skating and edges','Puck handling','Passing','Shooting','Breakouts','Forecheck','D-zone coverage','Neutral zone and regroups','Rushes (2-on-1, 3-on-2)','Battles and compete','Power play','Penalty kill','Goalie work'],
  soccer:['Dribbling and 1v1','Passing and receiving','First touch','Finishing','Possession','Pressing and winning it back','Defending 1v1','Transition','Build-up from the back','Crossing and heading','Set pieces','Small-sided games'],
  football:['Stance and starts','Tackling','Blocking','Ball security','Route running','Catching','QB footwork and throwing','Run game','Pass game','Pass rush','Coverage','Special teams','Conditioning'],
  basketball:['Ball handling','Shooting form','Layups and finishing','Passing','Footwork and pivots','Rebounding','On-ball defense','Help defense','Transition','Ball screens','Motion offense','Press break','Free throws'],
  lacrosse:['Cradling','Catching and throwing','Ground balls','Dodging','Shooting','Faceoffs and draws','Clears and rides','Man-up / man-down','On-ball defense','Slides and help','Transition','Goalie work'],
  volleyball:['Serving','Serve receive (passing)','Setting','Attacking','Blocking','Digging and defense','Free ball and transition','Footwork and approach','Communication','Rotations','Serve tough under pressure'],
  baseball:['Throwing and catching','Ground balls','Fly balls','Hitting','Bunting','Base running','Pitching mechanics','Catchers','Double plays','Cutoffs and relays','Bunt defense','Situational defense']};
const ssSkillsOf=()=>ssSKILLS[SPORT.id]||ssSKILLS.hockey;
const ssCOUNTS=[6,8,10,12,15,20];
const ssDAYS=[['1','Mon'],['2','Tue'],['3','Wed'],['4','Thu'],['5','Fri'],['6','Sat'],['0','Sun']];
const ssSEASON_KEY='season'; // in aiLoad(): last choices, so the window opens the way the coach left it

/* ================= small helpers ================= */
const seasonOf=id=>G.db.plans.filter(p=>p.season&&p.season.id===id).sort((a,b)=>a.season.i-b.season.i);
const ssTodoN=p=>p.drills.filter(d=>d.todo).length;
const ssNameKey=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const ssYmd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
// The practice dates: from the start date, on each chosen weekday, n of them. No days → weekly.
export function seasonDates(start,days,n){
  const [y,m,d]=String(start||today()).split('-').map(Number), t=new Date(y,(m||1)-1,d||1), on=new Set((days||[]).map(String)), out=[];
  if(!on.size){ for(let i=0;i<n;i++){ out.push(ssYmd(t)); t.setDate(t.getDate()+7); } return out; }
  for(let k=0;out.length<n&&k<800;k++){ if(on.has(String(t.getDay()))) out.push(ssYmd(t)); t.setDate(t.getDate()+1); }
  return out; }
// The drills the AI may use as they are: the coach's library first, then the sport's starter pack
// (not its noAuto drills: hockey's body checking is for the coach to choose).
function ssLibPool(){ const seen=new Set(), out=[];
  for(const x of [...(G.db.library||[]),...(STARTER_PACK||[]).filter(x=>!x.noAuto)]){ const k=ssNameKey(x.drill&&x.drill.name); if(!k||seen.has(k)) continue; seen.add(k); out.push(x); }
  return out.slice(0,90); }
// Practice reviews (review.js) as text for the AI. Falls back to reading plan.review itself.
function ssReviewOf(p){
  if(G.review&&typeof G.review.text==='function'){ try{ return String(G.review.text(p)||''); }catch(e){} }
  const r=p.review; if(!r||typeof r!=='object') return '';
  const by=id=>{ const d=p.drills.find(x=>x.id===id); return d?d.name:''; }, ds=r.drills||{}, pick=f=>Object.entries(ds).filter(([,v])=>v&&f(v)).map(([id])=>by(id)).filter(Boolean);
  const parts=[`Practice "${p.name}"${r.overall?` (overall: ${r.overall})`:''}.`];
  const up=pick(v=>v.r==='up'), dn=pick(v=>v.r==='down'), ez=pick(v=>v.lvl==='easy'), hd=pick(v=>v.lvl==='hard');
  if(up.length) parts.push('Worked: '+up.join(', ')+'.'); if(dn.length) parts.push('Did not work: '+dn.join(', ')+'.');
  if(ez.length) parts.push('Too easy: '+ez.join(', ')+'.'); if(hd.length) parts.push('Too hard: '+hd.join(', ')+'.');
  if(r.note) parts.push('Coach\'s note: '+String(r.note).slice(0,300)); if(r.next) parts.push('Work on next: '+String(r.next).slice(0,300));
  return parts.length>1?parts.join(' '):''; }
function ssBadNames(){
  if(G.review&&typeof G.review.bad==='function'){ try{ return [...(G.review.bad()||[])].map(String); }catch(e){} }
  const out=new Set(); for(const p of G.db.plans){ const r=p.review&&p.review.drills; if(!r) continue; for(const d of p.drills) if(r[d.id]&&r[d.id].r==='down') out.add(d.name); }
  return [...out]; }
function ssRecentReviews(n){
  let ps=[]; if(G.review&&typeof G.review.plans==='function'){ try{ ps=G.review.plans(n)||[]; }catch(e){ ps=[]; } }
  if(!ps.length) ps=G.db.plans.filter(p=>p.review&&p.review.at).sort((a,b)=>b.review.at-a.review.at).slice(0,n);
  return ps.map(ssReviewOf).filter(Boolean); }

/* ================= the prompt ================= */
export function aiSeasonSystem(){
  const S=SPORT.name.toLowerCase();
  return `You plan a whole ${S} season of practices for a coach's practice-planning app. The coach gives the number of practices, how long each one is, the age group and the skills to cover. You return every practice at once as JSON. The app draws each drill on the ${TERM.surface} later from your "what" text, so describe each drill's setup plainly.

RULES
- Plan exactly the number of practices asked for. In each practice the drills' minutes add up to the practice length. Plan 4 to 7 drills a practice; most run 6 to 15 minutes.
- Spread the skills across the season like a coach would: teach the basics of a skill first, then build it up with pressure and decisions, then use it in game-like drills. Each skill the coach lists gets practices where it is the main focus, and comes back later in the season at a harder level. Mix in a second focus so no practice is only one thing.
- NO DRILL REPEATS, anywhere in the season. Every drill in every practice has a different name and a different setup: warm-ups, games and cool-downs included. When a skill comes back, use a new drill that is harder or more game-like, and give it its own name. Never reuse a name with a number ("Rush drill 2"): pick a real, different drill.
- Each practice starts with a warm-up that already works on that practice's skill, and ends with a game, a competition, or a small-area game.
- The first practice is simple and fun. The last practices are the most game-like, and the very last one is a fun review and competition.
- ${AI_AGE_GUIDE}
- Use the number of players and the ${TERM.surface} space the coach gives. If none, plan for a typical team.

THE COACH'S DRILLS (optional)
If a drill in the list the coach sends fits a practice well, you may use it: put its exact name in "lib" and give it a name and minutes as usual. It still counts as that drill, so use each at most once.

VIEWS: "view" is "full", "half" or "zone"; ${AI_PACK.views||`"full" for the whole ${TERM.surface}, "half" or "zone" for one end`}.

For each practice give: "title" (short, says the focus, like "Passing on the move"), "focus" (one line: the main skill and the second one), and "drills". For each drill give: "name" (short, a name coaches know), "minutes", "view", and "what": one or two sentences with where the players start (corners, the middle, one end, the goal), what the first group does, and the passes and shot, so it can be drawn. Optional "lib".

Reply with ONLY one JSON object, no other text, in exactly this shape:
{"name":"…","arc":"2 or 3 sentences: how the season builds","practices":[{"title":"…","focus":"…","drills":[{"name":"…","minutes":10,"view":"full","what":"…"}]}]}`;
}

/* ================= the Plan a season window ================= */
G.aiSeason={age:'',len:0,n:12,days:['2','4'],start:'',skills:[],useRev:true};
export function aiSeasonOpen(){
  closeMenu();
  if(!canEdit()){ toast('Unlock editing to plan a season'); return; }
  if(!aiReady()){ aiSetupPrompt(aiSeasonOpen); return; }
  const s=aiLoad(), last=s[ssSEASON_KEY]||{}, P=AI_PROVIDERS[s.provider];
  const S=G.aiSeason={age:AI_PLAN_AGES.some(a=>a[0]===last.age)?last.age:(AI_PLAN_AGES.some(a=>a[0]===s.lastAge)?s.lastAge:''),
    len:AI_PLAN_LENS.includes(last.len)?last.len:(AI_PLAN_LENS.includes(s.lastLen)?s.lastLen:60), n:ssCOUNTS.includes(last.n)?last.n:12,
    days:Array.isArray(last.days)?last.days.filter(d=>ssDAYS.some(x=>x[0]===d)):['2','4'], start:today(), skills:Array.isArray(last.skills)?last.skills.filter(k=>ssSkillsOf().includes(k)):[], useRev:last.useRev!==false};
  const revs=ssRecentReviews(3);
  const chips=(id,label,list)=>`<div class="mlab">${label}</div><div class="tagrow aiages" id="${id}" role="group" aria-label="${esc(label)}">${list}</div>`;
  openModal(`<div class="aihead"><span aria-hidden="true">📅</span><h3>Plan a season<span class="sub">${esc(P.short)} spreads the skills across every practice, with no drill used twice</span></h3></div>
  <form id="aiForm">
  ${chips('ssAge','Age group',AI_PLAN_AGES.map(a=>`<button type="button" class="tag" data-act="aiSeasonPick" data-k="age" data-v="${a[0]}" title="${esc(a[1])}">${esc(aiAgeName(a))}</button>`).join(''))}
  ${chips('ssN','Practices',ssCOUNTS.map(n=>`<button type="button" class="tag" data-act="aiSeasonPick" data-k="n" data-v="${n}">${n}</button>`).join(''))}
  ${chips('ssLen','Each practice',AI_PLAN_LENS.map(n=>`<button type="button" class="tag" data-act="aiSeasonPick" data-k="len" data-v="${n}">${n} min</button>`).join(''))}
  <div class="ssdays"><div><div class="mlab">Practice days</div><div class="tagrow aiages" id="ssDays" role="group" aria-label="Practice days">${ssDAYS.map(([v,l])=>`<button type="button" class="tag" data-act="aiSeasonPick" data-k="day" data-v="${v}">${l}</button>`).join('')}</div></div>
  <label class="fld ssstart">First practice<input type="date" id="ssStart" value="${S.start}"></label></div>
  <p class="note" id="ssWhen" style="margin:0 0 6px"></p>
  ${chips('ssSkills','Skills to cover (tap any, or leave them all off and AI picks a balanced season)',ssSkillsOf().map(k=>`<button type="button" class="tag" data-act="aiSeasonPick" data-k="skill" data-v="${esc(k)}">${esc(k)}</button>`).join(''))}
  <textarea id="aiText" rows="2" maxlength="1500" placeholder="Anything else (optional): how many players, the space you have, a tournament in week 6, what your team needs most">${esc(last.text||'')}</textarea>
  ${revs.length?`<label class="sschk"><input type="checkbox" id="ssRev"${S.useRev?' checked':''}> Use my practice reviews (${revs.length} recent), so drills that didn't work stay out</label>`:''}
  <div id="aiStatus" class="aistatus" hidden></div>
  <div class="row">${aiMicOK()?`<button type="button" class="btn" id="aiMic" data-act="aiMic" aria-label="Speak" title="Speak">🎤 Speak</button>`:''}<span style="flex:1"></span><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri" id="aiGo">📅 Plan the season</button></div></form>
  <p class="note" style="margin-bottom:0">${aiVia(P)} ${P.app?'One request plans the season. Practice 1 is drawn next (one more request for every 6 drills); tap ✨ Draw on each later practice when you get to it.':'One call plans the season (a minute or two). Practice 1 is drawn right away; tap ✨ Draw on each later practice when you get to it, so you only pay for what you use: about a cent or a few cents a drill.'} <a href="#" data-act="aiSettings">AI settings</a></p>`);
  modal.querySelector('.mcard').classList.add('aicard');
  $('#ssStart').addEventListener('change',e=>{ G.aiSeason.start=e.target.value||today(); ssChips(); });
  const rv=$('#ssRev'); if(rv) rv.addEventListener('change',()=>{ G.aiSeason.useRev=rv.checked; });
  $('#aiForm').addEventListener('submit',e=>{ e.preventDefault(); aiSeasonGo($('#aiText').value); });
  ssChips();
}
export function aiSeasonPick(k,v){ const S=G.aiSeason;
  if(k==='age'){ S.age=S.age===v?'':v; const a=AI_PLAN_AGES.find(x=>x[0]===S.age); if(a&&!S.lenSet) S.len=a[2]; }
  else if(k==='n') S.n=+v;
  else if(k==='len'){ S.len=+v; S.lenSet=true; }
  else if(k==='day') S.days=S.days.includes(v)?S.days.filter(x=>x!==v):[...S.days,v];
  else if(k==='skill') S.skills=S.skills.includes(v)?S.skills.filter(x=>x!==v):[...S.skills,v];
  ssChips(); }
function ssChips(){ const S=G.aiSeason, on=(sel,f)=>document.querySelectorAll(sel+' .tag').forEach(b=>{ const o=f(b.dataset.v); b.classList.toggle('on',o); b.setAttribute('aria-pressed',String(o)); });
  on('#ssAge',v=>v===S.age); on('#ssN',v=>+v===S.n); on('#ssLen',v=>+v===S.len); on('#ssDays',v=>S.days.includes(v)); on('#ssSkills',v=>S.skills.includes(v));
  const w=$('#ssWhen'); if(w){ const ds=seasonDates(S.start,S.days,S.n); const per=S.days.length||1;
    w.textContent=`${S.n} practices${S.len?' of '+S.len+' min':''}, ${S.days.length?S.days.length+' a week':'once a week'}: ${fmtDate(ds[0])} to ${fmtDate(ds[ds.length-1])} (about ${Math.ceil(S.n/per)} weeks).`; } }

/* ================= planning the season ================= */
// Turns the outline into plans. Library drills are copied drawn; the rest wait in d.todo.
// A repeated drill name (the AI is told not to) becomes a copy of the first one, so it is
// drawn once, and is counted so the coach is told.
export function seasonBuild(out,opt){
  const list=(Array.isArray(out.practices)?out.practices:[]).filter(x=>x&&typeof x==='object'&&Array.isArray(x.drills)&&x.drills.length).slice(0,opt.n);
  if(!list.length) throw new Error('The AI did not return any practices. Try again, or add a little more detail.');
  const pool=ssLibPool(), byName=new Map(pool.map(x=>[ssNameKey(x.drill.name),x])), seen=new Map(); let repeats=0, fromLib=0;
  const sid=opt.sid||uid(), name=String(out.name||opt.name||`${SPORT.name} season`).slice(0,60), arc=String(out.arc||'').slice(0,600), n=opt.total||list.length;
  const plans=list.map((x,k)=>{ const i=(opt.first||1)+k;
    const p=newPlan(`${i}. ${String(x.title||'Practice '+i).slice(0,70)}`);
    if(opt.dates&&opt.dates[k]) p.date=opt.dates[k];
    p.season={id:sid,name,i,n,focus:String(x.focus||'').slice(0,200),age:opt.age||'',len:opt.len||0,arc};
    p.drills=x.drills.filter(d=>d&&typeof d==='object').slice(0,10).map((y,j)=>{
      const dn=String(y.name||'Drill '+(j+1)).slice(0,60), mins=Math.min(90,Math.max(1,Math.round(aiNum(y.minutes,10)))), what=String(y.what||y.draw||'').slice(0,800);
      const lib=y.lib&&byName.get(ssNameKey(y.lib)), key=ssNameKey(lib?lib.drill.name:dn);
      let d;
      if(seen.has(key)){ repeats++; d=clone(seen.get(key)); d.id=uid(); }
      else if(lib){ fromLib++; d=clone(lib.drill); d.id=uid(); delete d.libId; if(!lib.starter&&lib.id) d.libId=lib.id; }
      else { d=newDrill(dn); d.view=VIEWS[y.view]?y.view:'full'; d.notes=what?'Setup: '+what:''; d.todo={what}; }
      d.minutes=mins; if(!lib) d.name=dn; d=normDrill(d); seen.set(key,d); return d; });
    if(!p.drills.length) p.drills=[newDrill('Drill 1')];
    return p; });
  return {plans,repeats,fromLib,sid,name}; }

// Sent with every outline call: the coach's choices in words, plus the library list and reviews.
function seasonAsk(o){
  const age=AI_PLAN_AGES.find(x=>x[0]===o.age);
  const parts=[`Plan ${o.n} practices${o.len?` of ${o.len} minutes each`:''}${o.days?`, ${o.days} a week`:''}.`];
  if(age) parts.push(`Age group: ${aiAgeName(age)} (${age[1]}).`);
  if(o.skills&&o.skills.length) parts.push('Skills to cover this season: '+o.skills.join(', ')+'.');
  if(o.text) parts.push('The coach adds: '+o.text);
  if(o.done) parts.push(o.done);
  const bad=o.bad||[]; if(bad.length) parts.push('Do NOT use these drills, the coach marked them as not working: '+bad.slice(0,40).join(', ')+'.');
  if(o.used&&o.used.length) parts.push('Drills already used earlier this season (do not use them again): '+o.used.slice(0,150).join(', ')+'.');
  if(o.revs&&o.revs.length) parts.push('How recent practices went (the coach\'s reviews), so adjust: '+o.revs.join(' '));
  const pool=ssLibPool(); if(pool.length) parts.push('The coach\'s drills you may use by name ("lib"): '+pool.map(x=>`${x.drill.name}${x.tags&&x.tags.length?' ['+x.tags.slice(0,3).join(', ')+']':''}`).join('; ')+'.');
  return parts.join('\n'); }
function seasonSys(age){ return aiSeasonSystem()+(age?`\n\nAGE GROUP PRESET (${aiAgeName(age)}, ${age[1]}). Follow it over the general age advice above:\n${aiAgeRule(age[0])}`:''); }

export async function aiSeasonGo(text){
  text=String(text||'').trim(); const S=G.aiSeason;
  if(G.aiBusy) return;
  const s=aiLoad(), key=aiKey(s); if(!key){ aiSetupPrompt(); return; }
  s[ssSEASON_KEY]={age:S.age,len:S.len,n:S.n,days:S.days,skills:S.skills,useRev:S.useRev,text}; aiSave(s);
  const age=AI_PLAN_AGES.find(x=>x[0]===S.age), revs=S.useRev&&$('#ssRev')?ssRecentReviews(3):[];
  const ctl=new AbortController(), timer=aiTimer(ctl,300000); G.aiBusy=ctl;
  const go=$('#aiGo'); if(go) go.disabled=true;
  aiStatus(`<span class="aispin" aria-hidden="true"></span> Planning ${S.n} practices… this takes a minute or two. <button type="button" class="btn sm" data-act="aiCancel">Stop</button>`);
  try{
    const ask=seasonAsk({n:S.n,len:S.len,days:S.days.length,age:S.age,skills:S.skills,text,revs,bad:S.useRev?ssBadNames():[]});
    const out=aiParse(await aiCall(s.provider,key,aiModel(s),seasonSys(age),ask,ctl.signal));
    const r=seasonBuild(out,{n:S.n,len:S.len,age:S.age,dates:seasonDates(S.start,S.days,S.n)});
    for(const p of r.plans) p.season.n=r.plans.length;
    G.db.plans.push(...r.plans); G.aiPlanDraft=null; G.aiDraft=null;
    G.plan=r.plans[0]; G.drill=G.plan.drills[0]; G.seasonOpen=r.sid; resetEditor(); touch(); saveNow(); closeModal(); renderAll();
    toast(`📅 ${r.plans.length} practices planned${r.repeats?`, ${r.repeats} repeated drill${r.repeats>1?'s':''} merged`:', no drill repeats'}${r.fromLib?`, ${r.fromLib} from your drills`:''}. Drawing practice 1…`);
    clearTimeout(timer); G.aiBusy=null;
    await aiSeasonDraw([G.plan.id]);
  }catch(e){
    if(e.name==='AbortError') aiStatus(G.aiBusy&&G.aiBusy.stopped?'Stopped. Nothing was added.':'The AI took too long. Try again, or plan fewer practices.',true);
    else aiStatus(esc(e.message||String(e)),true);
  }finally{ clearTimeout(timer); if(G.aiBusy===ctl) G.aiBusy=null; const g=$('#aiGo'); if(g) g.disabled=false; }
}

/* ================= drawing the drills ================= */
// Draws every d.todo drill in the given plans, three at a time, showing progress in the 📅 bar.
// A drill that can't be drawn keeps its setup in the notes and stays undrawn, so Draw can
// try it again later.
G.seasonDraw=null; // {done, n, ctl} while drawing
export async function aiSeasonDraw(ids){
  if(G.aiBusy||G.seasonDraw) return;
  const s=aiLoad(), key=aiKey(s); if(!key){ aiSetupPrompt(); return; }
  // A drill the season already has drawn under the same name (a repeat the AI slipped in) is
  // copied from it, at no cost.
  const drawn=new Map(); for(const p of G.db.plans) if(p.season) for(const d of p.drills) if(!d.todo&&d.objects.length) drawn.set(p.season.id+'|'+ssNameKey(d.name),d);
  const jobs=[]; let copied=0; for(const id of ids){ const p=G.db.plans.find(x=>x.id===id); if(p) for(const d of p.drills) if(d.todo){
    const same=p.season&&drawn.get(p.season.id+'|'+ssNameKey(d.name));
    if(same){ const keep={id:d.id,minutes:d.minutes}; for(const k of Object.keys(d)) delete d[k]; Object.assign(d,clone(same),keep); delete d.libId; copied++; p.updated=Date.now(); }
    else jobs.push([p,d]); } }
  if(copied&&!jobs.length){ touch(); saveNow(); renderAll(); toast('Every drill here is drawn'); return; }
  if(!jobs.length){ toast('Every drill here is drawn'); return; }
  const ctl=new AbortController(), timer=aiTimer(ctl,Math.max(240000,jobs.length*40000)); G.aiBusy=ctl;
  const D=G.seasonDraw={done:0,n:jobs.length,bad:0,ctl}; seasonBar();
  const ask=([p,d])=>{ const ss=p.season||{}, age=AI_PLAN_AGES.find(x=>x[0]===ss.age);
    return `Draw this drill: ${d.todo.what||d.name}\nDrill name: ${d.name}. It runs ${d.minutes} minutes in practice ${ss.i||1} of a ${ss.n||1}-practice season${age?` for ${aiAgeName(age)} (${age[1]})`:''}. That practice works on: ${ss.focus||p.name}.`; };
  // j: a drill's JSON from the Claude app (many in one answer), or nothing to call the API.
  const one=async([p,d],j)=>{
    try{ const nd=aiBuildDrill(j!==undefined?j:aiParse(await aiCall(s.provider,key,aiModel(s),aiSystem(),ask([p,d]),ctl.signal)));
      if(nd&&G.db.plans.includes(p)&&p.drills.includes(d)){ delete nd.ai; const keep={id:d.id,name:d.name,minutes:d.minutes}; for(const k of Object.keys(d)) delete d[k]; Object.assign(d,nd,keep); normDrill(d); p.updated=Date.now(); }
    }catch(e){ if(e.name==='AbortError') throw e; D.bad++; }
    D.done++; seasonBar(); if(p===G.plan&&d===G.drill){ resetEditor(); renderAll(); } };
  let next=0; const worker=async()=>{ while(next<jobs.length){ const j=jobs[next++]; await one(j); } };
  // 🟣 Claude app: up to 6 drills per answer, one answer after another.
  const appRun=async()=>{ for(let i=0;i<jobs.length;i+=6){ const part=jobs.slice(i,i+6), js=await aiAppMany(part.map(ask),ctl.signal);
    for(let k=0;k<part.length;k++) await one(part[k],js[k]); } };
  try{ await (key==='app'?appRun():Promise.all([worker(),worker(),worker()]));
    touch(); saveNow(); toast(D.bad?`✨ Drawn. ${D.bad} drill${D.bad>1?'s':''} couldn’t be drawn: tap ✨ Draw to try again, or draw ${D.bad>1?'them':'it'} by hand`:`✨ ${D.n} drill${D.n>1?'s':''} drawn`);
    setTimeout(()=>{ if(G.drill&&G.drill.lines.length&&!G.A&&!G.run) animPlay(); },500);
  }catch(e){ touch(); saveNow(); toast(e.name==='AbortError'?(ctl.stopped?'Stopped. Drills drawn so far are kept.':'The AI took too long. Drills drawn so far are kept.'):(e.message||String(e))); }
  finally{ clearTimeout(timer); G.aiBusy=null; G.seasonDraw=null; renderAll(); }
}

/* ================= 📅 bar above the surface ================= */
function seasonBar(){
  let bar=$('#seasonBar'); const p=G.plan, ss=p&&p.season;
  if(!ss||!G.db.plans.includes(p)){ if(bar) bar.hidden=true; return; }
  if(!bar){ const n=$('#notice'); bar=document.createElement('div'); bar.id='seasonBar'; bar.setAttribute('role','region'); bar.setAttribute('aria-label','Season'); (n||document.body).insertAdjacentElement(n?'afterend':'afterbegin',bar); }
  const all=seasonOf(ss.id), k=all.indexOf(p), prev=all[k-1], nx=all[k+1], todo=ssTodoN(p), D=G.seasonDraw;
  bar.innerHTML=`<button class="btn" data-act="seasonGo" data-id="${prev?prev.id:''}"${prev?'':' disabled'} aria-label="Previous practice">‹</button>
  <span class="msg" data-act="aiSeasonView" role="button" tabindex="0"><b>📅 ${k+1} of ${all.length}</b><span class="ssname"> · ${esc(ss.name)}</span><small>${esc(p.name.replace(/^\d+\.\s*/,''))}${ss.focus?' · '+esc(ss.focus):''}</small></span>
  ${D?`<span class="ssprog"><span class="aispin" aria-hidden="true"></span> ${D.done} of ${D.n}</span><button class="btn" data-act="aiCancel">Stop</button>`
    :todo&&canEdit()?`<button class="btn pri" data-act="aiSeasonDrawPlan" title="Draw this practice's drills with AI">✨ Draw ${todo}</button>`:''}
  <button class="btn" data-act="aiSeasonView" aria-label="Season overview">☰<span class="aiwide"> Season</span></button>
  <button class="btn" data-act="seasonGo" data-id="${nx?nx.id:''}"${nx?'':' disabled'} aria-label="Next practice">›</button>`;
  bar.hidden=false; }
G.hooks.drawer.push(seasonBar);

/* ================= season overview ================= */
export function aiSeasonView(id){
  closeMenu(); id=id||(G.plan.season&&G.plan.season.id); const all=seasonOf(id); if(!all.length) return;
  const ss=all[0].season, todo=all.reduce((a,p)=>a+ssTodoN(p),0), runI=ssLastDone(all), ed=canEdit();
  const row=p=>{ const t=ssTodoN(p), r=p.review; return `<button class="btn ssrow${p===G.plan?' on':''}" data-act="seasonGo" data-id="${p.id}"><span class="ssi">${p.season.i}</span><span class="sst"><b>${esc(p.name.replace(/^\d+\.\s*/,''))}</b><small>${esc(fmtDate(p.date))} · ${sumMin(p)} min${p.season.focus?' · '+esc(p.season.focus):''}</small></span><span class="sss">${p.ranAt?'✓':''}${r&&r.at?(r.overall==='rough'?' 👎':r.overall==='great'?' 👍':' ✎'):''}${t?` <span class="sstodo" title="${t} not drawn yet">✏️${t}</span>`:''}</span></button>`; };
  const later=all.filter((p,k)=>k>runI&&!p.ranAt).length;
  openModal(`<div class="aihead"><span aria-hidden="true">📅</span><h3>${esc(ss.name)}<span class="sub">${all.length} practices${ss.age?' · '+esc(ss.age):''}${ss.len?' · '+ss.len+' min each':''} · ${new Set(all.flatMap(p=>p.drills.map(d=>ssNameKey(d.name)))).size} different drills</span></h3></div>
  ${ss.arc?`<p class="note" style="margin-top:0">${esc(ss.arc)}</p>`:''}
  <div class="sslist">${all.map(row).join('')}</div>
  <p class="note">✓ run · 👍 👎 ✎ reviewed · ✏️ drills not drawn yet. Tap a practice to open it.</p>
  <div class="row ssbtns">${ed?`<button class="btn danger" data-act="aiSeasonDel" data-id="${esc(id)}">🗑 Delete season</button><span style="flex:1"></span>
  ${later?`<button class="btn" data-act="aiSeasonReplan" data-id="${esc(id)}" title="Plan the ${later} practices still ahead again, using how the season has gone">✨ Re-plan the rest (${later})</button>`:''}
  ${todo?`<button class="btn" data-act="aiSeasonDrawAll" data-id="${esc(id)}">✨ Draw all (${todo})</button>`:''}`:'<span style="flex:1"></span>'}
  <button class="btn pri" data-act="closeModal">Done</button></div>`);
  modal.querySelector('.mcard').classList.add('aicard','sscard');
}
// The last practice that has been run or reviewed: re-planning keeps it and everything before it.
const ssLastDone=all=>{ let k=-1; all.forEach((p,i)=>{ if(p.ranAt||(p.review&&p.review.at)) k=i; }); return k; };

// ✨ Re-plan the rest: the practices after the last one run or reviewed are planned again, with
// the earlier practices, their reviews, and every drill used so far sent along. Their dates stay.
export async function aiSeasonReplan(id){
  if(G.aiBusy) return; const all=seasonOf(id); if(!all.length) return;
  const k=ssLastDone(all), rest=all.filter((p,i)=>i>k&&!p.ranAt);
  if(!rest.length){ toast('Every practice in this season has been run'); return; }
  if(!confirm(`Plan the ${rest.length} practice${rest.length>1?'s':''} still ahead again (${rest[0].season.i} to ${rest[rest.length-1].season.i})? Their drills are replaced; the practices you ran stay as they are. Their dates stay too.`)) return;
  const s=aiLoad(), key=aiKey(s); if(!key){ aiSetupPrompt(); return; }
  const ss=all[0].season, before=all.slice(0,k+1), age=AI_PLAN_AGES.find(x=>x[0]===ss.age), last=s[ssSEASON_KEY]||{};
  const done=before.length?`This season has ${all.length} practices. Practices 1 to ${before.length} are done: `+before.map(p=>`${p.season.i}. ${p.name.replace(/^\d+\.\s*/,'')} (${p.season.focus})`).join('; ')+`. Plan only the next ${rest.length} (practices ${rest[0].season.i} to ${rest[rest.length-1].season.i}), carrying on from where the season is. The season so far: ${ss.arc}`:'';
  const used=[...new Set(before.flatMap(p=>p.drills.map(d=>d.name)))];
  const revs=before.map(ssReviewOf).filter(Boolean);
  const ctl=new AbortController(), timer=aiTimer(ctl,300000); G.aiBusy=ctl;
  aiStatus(''); const st=document.querySelector('.ssbtns'); if(st) st.insertAdjacentHTML('beforebegin',`<div id="aiStatus" class="aistatus"><span class="aispin" aria-hidden="true"></span> Re-planning ${rest.length} practices… <button type="button" class="btn sm" data-act="aiCancel">Stop</button></div>`);
  try{
    const ask=seasonAsk({n:rest.length,len:ss.len,age:ss.age,skills:last.skills||[],text:last.text||'',done,used,revs,bad:ssBadNames()});
    const out=aiParse(await aiCall(s.provider,key,aiModel(s),seasonSys(age),ask,ctl.signal));
    const r=seasonBuild(out,{n:rest.length,sid:id,name:ss.name,first:rest[0].season.i,total:all.length,len:ss.len,age:ss.age});
    const usedK=new Set(used.map(ssNameKey)); let again=0;
    r.plans.forEach((np,j)=>{ const p=rest[j]; if(!p) return; for(const d of np.drills) if(usedK.has(ssNameKey(d.name))) again++;
      p.name=np.name; p.drills=np.drills; p.season={...p.season,focus:np.season.focus,arc:np.season.arc||p.season.arc}; p.updated=Date.now(); delete p.review; });
    if(G.plan&&rest.includes(G.plan)){ G.drill=G.plan.drills[0]; resetEditor(); }
    touch(); saveNow(); closeModal(); renderAll();
    toast(`✨ ${Math.min(r.plans.length,rest.length)} practices re-planned${again?` (${again} drill${again>1?'s':''} from earlier came back)`:', no repeats'}${revs.length?', using your reviews':''}`);
  }catch(e){ const m=e.name==='AbortError'?(ctl.stopped?'Stopped. Nothing changed.':'The AI took too long. Nothing changed.'):(e.message||String(e)); const a=$('#aiStatus'); if(a){ a.className='aistatus err'; a.textContent=m; } else toast(m); }
  finally{ clearTimeout(timer); G.aiBusy=null; }
}
export function aiSeasonDel(id){
  const all=seasonOf(id); if(!all.length) return;
  if(!confirm(`Delete the season "${all[0].season.name}": all ${all.length} practices and their drills? This can't be undone.`)) return;
  G.db.plans=G.db.plans.filter(p=>!all.includes(p)); if(!G.db.plans.some(p=>!p.book)) G.db.plans.push(newPlan());
  if(all.includes(G.plan)){ G.plan=G.db.plans.find(p=>!p.book); G.drill=G.plan.drills[0]; resetEditor(); }
  saveNow(); closeModal(); renderAll(); toast('Season deleted'); }
function seasonGo(id){ const p=G.db.plans.find(x=>x.id===id); if(!p) return; closeModal(); ACT.openPlan({dataset:{id}}); }

/* ================= wiring ================= */
Object.assign(ACT,{ aiSeasonOpen, aiSeasonPick:b=>aiSeasonPick(b.dataset.k,b.dataset.v), aiSeasonView:()=>aiSeasonView(),
  aiSeasonDrawPlan:()=>{ if(G.plan.season) aiSeasonDraw([G.plan.id]); },
  aiSeasonDrawAll:b=>{ const all=seasonOf(b.dataset.id), n=all.reduce((a,p)=>a+ssTodoN(p),0); if(n>12&&!confirm(`Draw all ${n} drills now? That is ${n} AI calls on your key (about ${n} to ${n*5} cents).`)) return; closeModal(); aiSeasonDraw(all.map(p=>p.id)); },
  aiSeasonReplan:b=>aiSeasonReplan(b.dataset.id), aiSeasonDel:b=>aiSeasonDel(b.dataset.id),
  seasonGo:b=>{ if(b.dataset.id) seasonGo(b.dataset.id); },
  seasonFold:b=>{ const id=b.dataset.id, sh=G.seasonShut||(G.seasonShut=new Set());
    if(b.getAttribute('aria-expanded')==='true'){ sh.add(id); if(G.seasonOpen===id) G.seasonOpen=''; } else { sh.delete(id); G.seasonOpen=id; } renderPlanList(); } });
{ const ai=MENU_SUBS.ai[2]; MENU_SUBS.ai[2]=()=>[...ai(),['aiSeasonOpen','📅','Plan a season','10 to 20 practices, no drill repeats'],
  ...(G.plan&&G.plan.season?[['aiSeasonView','📅','This season','All its practices, draw, re-plan']]:[])]; }

(()=>{ const st=document.createElement('style'); st.id='seasonCss'; st.textContent=`
#seasonBar{display:flex;align-items:center;gap:6px;background:#ecfdf5;border-bottom:1px solid #a7f3d0;color:#064e3b;padding:5px max(10px,env(safe-area-inset-right)) 5px max(10px,env(safe-area-inset-left));font-size:14px;flex:0 0 auto}
#seasonBar[hidden]{display:none}
#seasonBar .msg{flex:1 1 auto;min-width:0;cursor:pointer;line-height:1.2}
#seasonBar .msg small{display:block;font-size:12px;color:#047857;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#seasonBar .btn{padding:6px 10px;min-height:36px}#seasonBar .btn[disabled]{opacity:.35}
#seasonBar .ssprog{display:flex;align-items:center;gap:6px;white-space:nowrap}
@media (max-width:640px){#seasonBar .ssname,#seasonBar .aiwide{display:none}}
@media (max-width:380px){#seasonBar{gap:4px;font-size:13px}#seasonBar .btn{padding:6px 7px}}
.running #seasonBar,body.bench #seasonBar{display:none}
.ssdays{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap}.ssdays>div{flex:1 1 260px}.ssstart{flex:0 0 auto;margin:0 0 6px}.ssstart input{height:36px}
.sschk{display:flex;gap:8px;align-items:center;font-size:14px;margin:8px 0 2px}
.sscard{max-width:620px}
.sslist{display:flex;flex-direction:column;gap:4px;max-height:min(52vh,520px);overflow:auto;margin:6px 0}
@media (max-height:700px){.sslist{max-height:34vh}.sscard .aihead+.note{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}}
.ssrow{display:flex;align-items:center;gap:10px;height:auto;min-height:48px;text-align:left;padding:6px 10px;white-space:normal}
.ssrow.on{background:#ecfdf5;border-color:#6ee7b7}
.ssi{flex:0 0 28px;height:28px;border-radius:50%;background:#d1fae5;color:#065f46;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:13px}
.sst{flex:1;min-width:0}.sst b{display:block;font-size:14px}.sst small{display:block;font-size:12px;font-weight:400;color:#475569;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sss{flex:0 0 auto;font-size:13px;white-space:nowrap}.sstodo{color:#92400e}
.ssbtns{flex-wrap:wrap;gap:6px}
.pseason{display:flex;align-items:center;gap:6px;width:100%;box-sizing:border-box;text-align:left;font:inherit;padding:8px 10px;border-radius:9px;margin:2px 0;border:1px solid #a7f3d0;background:#ecfdf5;color:#064e3b;cursor:pointer}
.pseason b{flex:1;min-width:0;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pseason small{font-size:12px;color:#047857;white-space:nowrap}
.pseason .chev{transition:transform .15s}.pseason[aria-expanded=true] .chev{transform:rotate(90deg)}
.pitem.inseason{margin-left:14px}`; document.head.appendChild(st); })();
