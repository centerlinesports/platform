// 🗣 Read aloud: when a drill plays, the device's own voice reads what the coach wrote for it.
// Off until the coach turns it on (🗣 on the play bar, or Settings → Playback), per device.
//
// Plain words: tap ▶︎ Play and the phone says the drill's name and its notes, then reads each step's
// caption as that step starts. ⏸ Pause pauses the voice too, ⏮ stops it, ⟲ Loop does not read it again.
//
// How: the browser's built-in speechSynthesis (Web Speech API). It is on every iPhone, iPad and Mac
// (and Android and Windows), works offline with the voices the device already has, needs no key and
// costs nothing. iOS speaks only if the first words start inside a tap, so the first words are spoken
// from the ▶︎ Play tap itself: animPlay draws its first frame inside the tap, and we listen to
// G.hooks.frame, after sound.js (its whistle or football's "Set… hut!" goes first, then we queue).
// Speech is not recorded into 🎬 videos (the browser gives no audio stream for it).
//
// The build joins every module into one scope, so names here start with vo.
import { G } from './g.js';
import { saveSettings } from './data.js';
import { ACT } from './actions.js';
import { $, esc, toast } from './util.js';
import { foldH, foldSync, foldVal, joinDot } from './menu.js';
import { SPORT } from 'sport/sport.js';
import { rosterOf, playerLabel, innerLabel, showName } from './state.js';

const voSS=()=>window.speechSynthesis||null;
export const voiceOn=()=>!!G.settings.voice;
// What to read: notes = drill name + notes, steps = step captions, both (default).
const voWhat=()=>['notes','steps','both'].includes(G.settings.voiceWhat)?G.settings.voiceWhat:'both';
const voRate=()=>{ const r=+G.settings.voiceRate; return r>=0.5&&r<=2?r:1; };

/* ---------------- voices ---------------- */
// The list fills in late on some browsers (Chrome, Android), so we also listen for voiceschanged.
// Kurt's picks (2026-12-22, from the 🎧 tryout page on his Mac): only these voices are offered, in
// this order: [label in the list, sex, matches the voice's name]. The Apple ones (Samantha, Karen,
// Moira, Tessa, Daniel, Reed) are on every iPhone, iPad and Mac, offline. The Google ones exist only
// in Chrome (on a Mac, PC or Android) and need internet. A device with no picked voice of one sex
// gets its own best two of that sex instead, so the ♀ / ♂ choice always works.
export const VO_PICKS=[['Samantha · US','f',/^samantha\b/i],['Karen · Australia','f',/^karen\b/i],['Moira · Ireland','f',/^moira\b/i],['Tessa · South Africa','f',/^tessa\b/i],
  ['Google UK · Chrome','f',/^google uk english female$/i],['Google US · Chrome','f',/^google us english$/i],
  ['Daniel · UK','m',/^daniel\b/i],['Reed · US','m',/^reed\b/i],['Google UK · Chrome','m',/^google uk english male$/i]];
let voList=[], voAll=[];
const voFirst=v=>String(v.name||'').toLowerCase().replace(/^(microsoft|google|apple)\s+/,'').split(/[\s(,-]/)[0];
const voRank=v=>(/premium|enhanced|natural|neural/i.test(v.name)?0:/siri|google/i.test(v.name)?1:2);
function voLoad(){ const ss=voSS(); if(!ss) return; const all=ss.getVoices()||[]; if(!all.length) return;
  const lang=(navigator.language||'en').slice(0,2).toLowerCase();
  const mine=all.filter(v=>(v.lang||'').toLowerCase().startsWith(lang));
  voAll=(mine.length?mine:all).slice().sort((a,b)=>voRank(a)-voRank(b)||a.name.localeCompare(b.name));
  // One entry per picked name (its Enhanced/Premium copy when the coach downloaded one).
  // Best copy first (Enhanced/Premium); for Reed, the US English one.
  const picked=VO_PICKS.map(([,,re])=>{ const vs=voAll.filter(v=>re.test(v.name)); return vs.find(v=>/en[-_]US/i.test(v.lang)&&/reed/i.test(v.name))||vs[0]; }).filter(Boolean);
  for(const sx of ['f','m']) if(!picked.some(v=>voSex(v)===sx)) picked.push(...voAll.filter(v=>voSex(v)===sx&&!/eloquence|novelty|bad news|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|bahh|grandma|grandpa|junior|ralph|fred|kathy|rocko|eddy|flo|reed|sandy|shelley/i.test(v.name)).slice(0,2));
  voList=picked.length?picked:voAll.slice(0,4);
  voFillPicker(); }
const voPick=v=>VO_PICKS.find(([,,re])=>re.test(v.name));
// Male or female: the Web Speech API doesn't say, so we go by the voice's name. Apple, Google and
// Microsoft voices are named after people (Samantha, Daniel, Zira…), or say Female / Male outright.
// A voice we can't place shows under "Any" only.
const VO_F='samantha karen moira tessa fiona victoria allison ava susan zoe kate serena nicky martha catherine veena sangeeta nora joana paulina monica amelie amélie anna alice ellen kyoko sara milena zuzana ioana mariska melina laura luciana carmit lekha damayanti yelda ewa satu kanya zira hazel heera aria jenny michelle sonia libby natasha clara emma isabella linda flo sandy shelley grandma kathy princess vicki agnes';
const VO_M='alex daniel fred tom aaron arthur gordon rishi oliver lee thomas jorge diego juan luca xander yuri maged tarik rocko eddy reed grandpa ralph albert bruce junior david mark guy george ryan james william liam eric christopher roger brian evan nathan';
const voFS=new Set(VO_F.split(' ')), voMS=new Set(VO_M.split(' '));
export function voSex(v){ const n=String(v&&v.name||'').toLowerCase(); if(/\bfemale\b/.test(n)) return 'f'; if(/\bmale\b/.test(n)) return 'm'; if(/^google us english$/.test(n)) return 'f';
  const w=n.replace(/^(microsoft|google|apple)\s+/,'').split(/[\s(,-]/)[0]; return voFS.has(w)?'f':voMS.has(w)?'m':''; }
const voType=()=>['f','m'].includes(G.settings.voiceSex)?G.settings.voiceSex:'';
const voFits=v=>!voType()||voSex(v)===voType();
// The chosen voice; with only a type chosen (♀ / ♂), the best voice of that type on this device.
// No pick yet: the first on the list (Samantha on Apple devices), or the first of the chosen type.
// Offline (at the rink), an online-only voice (Chrome's Google voices) would stay silent, so the
// first offline voice of the same type reads instead.
function voVoice(){ const n=G.settings.voiceName; let v=n?voList.find(v=>v.voiceURI===n||v.name===n):null; if(!v||!voFits(v)) v=voList.find(voFits)||voList[0]||null;
  if(v&&v.localService===false&&navigator.onLine===false){ const sx=voSex(v); v=voList.find(x=>x.localService!==false&&voSex(x)===sx)||voList.find(x=>x.localService!==false)||v; }
  return v; }
if(voSS()){ voLoad(); try{ voSS().addEventListener('voiceschanged',voLoad); }catch(e){ voSS().onvoiceschanged=voLoad; } }

/* ---------------- speaking ---------------- */
// Words written for the eye, said for the ear: bullets and dashes become pauses, emoji and arrows go,
// "F1"/"D2" style labels stay as they are (voices read them well), "x3" reads "times 3".
export function voClean(s){ return String(s||'')
  .replace(/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}\uFE0F\u200D]/gu,'')
  .replace(/[→⟶➜►▶︎▸]/g,' to ').replace(/[←◀︎◂]/g,' from ')
  .replace(/\b[xX](\d+)\b/g,'times $1').replace(/\b(\d+)\s*[xX]\b/g,'$1 times')
  .replace(/^\s*(?:[-*•·]|\d+[.)])\s+/gm,'').replace(/\s*\n+\s*/g,'. ').replace(/\.{2,}/g,'.').replace(/([.!?])\s*\./g,'$1')
  .replace(/\s{2,}/g,' ').trim(); }
export function voSay(text,{flush=false}={}){ const ss=voSS(); text=voClean(text); if(!ss||!text) return;
  if(flush) ss.cancel();
  // Long notes go in sentence-sized pieces: Safari and Chrome can stop a long utterance part way.
  const parts=text.match(/[^.!?]+[.!?]*\s*/g)||[text]; let buf='';
  const out=t=>{ const u=new SpeechSynthesisUtterance(t.trim()); const v=voVoice(); if(v){ u.voice=v; u.lang=v.lang; } u.rate=voRate(); u.pitch=1; u.volume=1;
    voBusy++; voTalk(); u.onend=u.onerror=()=>{ voBusy=Math.max(0,voBusy-1); voTalk(); }; ss.speak(u); };
  for(const p of parts){ if((buf+p).length>220&&buf){ out(buf); buf=''; } buf+=p; } if(buf.trim()) out(buf); }
function voStop(){ const ss=voSS(); if(ss){ try{ ss.cancel(); }catch(e){} } try{ voAud.pause(); voAud.currentTime=0; }catch(e){} voRun=null; voPaused=false; voBusy=0; voTalk(); }
// While it is speaking, 🗣 on the play bar glows so the coach can see where the voice is coming from.
let voBusy=0; function voTalk(){ const b=$('#btnVoice'); if(b) b.classList.toggle('talk',voBusy>0||!voAud.paused); }

/* ---------------- 🎙 the coach's own voice ---------------- */
// One recording per drill, kept on this device in its own IndexedDB (cls.voice.<sport>, store rec,
// key = drill id, value {blob,type,dur,at}). Recorded with MediaRecorder: audio/mp4 on iPhone, iPad
// and Mac Safari, webm/opus on Chrome. Played by one shared <audio>, started from the Play tap.
// Mockup limits: the recording is not in Export, Share links or Sync yet, and stays with this drill id.
const voAud=new Audio(); voAud.preload='auto'; voAud.addEventListener('play',()=>voTalk()); for(const ev of ['pause','ended']) voAud.addEventListener(ev,()=>voTalk());
const VO_DB='cls.voice.'+SPORT.id; let voDbP=null;
function voDb(){ return voDbP||(voDbP=new Promise((res,rej)=>{ if(!window.indexedDB) return rej(new Error('no IndexedDB')); const r=indexedDB.open(VO_DB,1);
  r.onupgradeneeded=()=>r.result.createObjectStore('rec'); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); })); }
async function voIdb(mode,fn){ const db=await voDb(); return new Promise((res,rej)=>{ const tx=db.transaction('rec',mode), st=tx.objectStore('rec'), r=fn(st); tx.oncomplete=()=>res(r&&r.result); tx.onerror=()=>rej(tx.error); }); }
const voRecs=new Map(); // drill id → {url,dur,at} or null (none), filled as drills open
async function voRecLoad(id){ if(!id) return null; if(voRecs.has(id)) return voRecs.get(id);
  let v=null; try{ const r=await voIdb('readonly',st=>st.get(id)); if(r&&r.blob) v={url:URL.createObjectURL(r.blob),dur:r.dur||0,at:r.at||0}; }catch(e){}
  voRecs.set(id,v); return v; }
const voMine=()=>{ const r=G.drill&&voRecs.get(G.drill.id); return r||null; };
function voPlayMine(resume){ const r=voMine(); if(!r) return; if(voAud.src!==r.url) voAud.src=r.url; if(!resume) voAud.currentTime=0; voAud.playbackRate=1; const pr=voAud.play(); if(pr&&pr.catch) pr.catch(()=>{}); }
const voFmt=s=>`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`;
let voRec=null; // the recording in progress: {mr,chunks,t0,timer,id}
async function voRecStart(){ if(voRec) return;
  if(!navigator.mediaDevices||!window.MediaRecorder){ toast('This browser can’t record audio'); return; }
  let stream; try{ stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}); }
  catch(e){ toast(e&&e.name==='NotAllowedError'?'🎙 Microphone blocked. Allow it for this site in Settings, then try again':'🎙 No microphone found'); return; }
  const type=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';
  const mr=new MediaRecorder(stream,type?{mimeType:type}:undefined), chunks=[]; voStop();
  voRec={mr,chunks,t0:Date.now(),id:G.drill.id,stream};
  mr.ondataavailable=e=>{ if(e.data&&e.data.size) chunks.push(e.data); };
  mr.onstop=async()=>{ const r=voRec; voRec=null; clearInterval(r.timer); r.stream.getTracks().forEach(t=>t.stop());
    const dur=(Date.now()-r.t0)/1000; if(dur<0.6||!chunks.length){ voRenderRec(); toast('Too short: hold on a little longer'); return; }
    const blob=new Blob(chunks,{type:mr.mimeType||type||'audio/webm'});
    try{ await voIdb('readwrite',st=>st.put({blob,type:blob.type,dur,at:Date.now()},r.id)); }catch(e){ toast('Could not save the recording: storage may be full'); }
    const old=voRecs.get(r.id); if(old) URL.revokeObjectURL(old.url); voRecs.set(r.id,{url:URL.createObjectURL(blob),dur,at:Date.now()});
    voRenderRec(); toast(`🎙 Saved (${voFmt(dur)}). ▶︎ Play now plays your voice${voiceOn()?'':': turn on 🗣 Read on the play bar'}`); };
  mr.start(250); voRec.timer=setInterval(()=>{ const t=(Date.now()-voRec.t0)/1000; const el=$('#voRecT'); if(el) el.textContent=voFmt(t); if(t>=120) mr.stop(); },250); voRenderRec(); }
ACT.voRec=()=>{ if(voRec) voRec.mr.stop(); else voRecStart(); };
ACT.voRecPlay=()=>{ const r=voMine(); if(!r) return; if(!voAud.paused&&!voRun){ voAud.pause(); return; } voStop(); voPlayMine(); };
ACT.voRecDel=async()=>{ const id=G.drill.id; if(!confirm('Delete your recording for this drill? ▶︎ Play goes back to the device voice.')) return; voStop();
  try{ await voIdb('readwrite',st=>st.delete(id)); }catch(e){} const old=voRecs.get(id); if(old) URL.revokeObjectURL(old.url); voRecs.set(id,null); voRenderRec(); toast('🗑 Recording deleted'); };
// Under the drill's Notes: record, listen, redo, delete.
function voRenderRec(){ const notes=$('#dNotes'); if(!notes||!G.drill) return; let box=$('#voRecBox');
  if(!box){ box=document.createElement('div'); box.id='voRecBox'; box.dataset.feat='voice'; (notes.closest('label')||notes).insertAdjacentElement('afterend',box); }
  const id=G.drill.id; if(!voRecs.has(id)){ box.innerHTML=''; voRecLoad(id).then(()=>{ if(G.drill&&G.drill.id===id) voRenderRec(); }); return; }
  const r=voRecs.get(id), rec=voRec&&voRec.id===id;
  box.innerHTML=rec?`<div class="vorec live"><span class="dot"></span><b>Recording</b> <span id="voRecT">0:00</span><button class="sm pri" data-act="voRec">■ Stop</button></div><p class="note">Read the drill the way you’d say it on the ice. Up to 2 minutes.</p>`
    :r?`<div class="vorec"><span>🎙 <b>Your voice</b> ${voFmt(r.dur)}</span><button class="sm" data-act="voRecPlay">▶︎ Listen</button><button class="sm edit-only" data-act="voRec">🎙 Redo</button><button class="sm danger edit-only" data-act="voRecDel" aria-label="Delete recording">🗑</button></div><p class="note">▶︎ Play plays this instead of the device voice${voiceOn()?'':' (turn on 🗣 Read on the play bar)'}.</p>`
    :`<div class="vorec"><button class="sm edit-only" data-act="voRec">🎙 Record the description in your voice</button></div>`; }
G.hooks.drawer.push(voRenderRec);

/* ---------------- saying players: F1, a number or a name ---------------- */
// Notes and captions name players the way they're drawn (F1, D2, X3). Settings → Playback → Say
// players as swaps each of those for what the roster knows about that player on this drill:
//   label     as written (F1)                 labels   the same as the player labels (Settings → Teams)
//   num       "number 12"                     name     "Jake"
//   labelName "F1 Jake"                       numName  "12 Jake"
// A player with no number or name in the roster (or not linked to one) keeps F1. Labels with a digit
// (F1) and all-capital labels of 2 to 4 letters (LW, QB, CB) are swapped; a one-letter label (C, G)
// is left alone, since it's too likely to be an ordinary letter or word. A label two players share
// (F1 on both teams) is left alone too, since we can't tell which one the coach meant.
export const VO_SAY=[['label','As written: F1'],['labels','Like player labels'],['num','Number: 17'],['name','Name: Jake'],['labelName','F1 Jake'],['numName','17 Jake']];
const voSayMode=()=>VO_SAY.some(([k])=>k===G.settings.voiceSay)?G.settings.voiceSay:'label';
const voFirstName=n=>String(n||'').trim().split(/\s+/)[0]||'';
const voSpaced=t=>String(t).replace(/(\d)([A-Za-z])/g,'$1 $2').replace(/([A-Za-z])(\d)/g,'$1 $2');
function voPlayerWords(o,mode){ const lab=playerLabel(o), r=rosterOf(o), num=r&&r.num?String(r.num):'', nm=voFirstName(r&&r.name);
  switch(mode){
    case 'labels': { const il=innerLabel(o); return (il===lab?lab:(num&&il===num?'number '+num:voSpaced(il)))+(showName()&&nm?' '+nm:''); }
    case 'num': return num?'number '+num:lab;
    case 'name': return nm||lab;
    case 'labelName': return nm?`${lab} ${nm}`:lab;
    case 'numName': return num&&nm?`${num} ${nm}`:num?'number '+num:nm||lab;
    default: return lab; } }
export function voPlayers(text,mode=voSayMode()){ if(mode==='label'||!G.drill) return text;
  const map=new Map(), dup=new Set();
  for(const o of G.drill.objects||[]){ if(o.type!=='player') continue; const lab=playerLabel(o); if(!/\d/.test(lab)&&!/^[A-Z]{2,4}$/.test(lab)) continue; if(map.has(lab)) dup.add(lab); else map.set(lab,o); }
  for(const d of dup) map.delete(d); if(!map.size) return text;
  const keys=[...map.keys()].sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  return String(text).replace(new RegExp(`(?<![A-Za-z0-9])(${keys.join('|')})(?![A-Za-z0-9])`,'g'),k=>{ const w=voPlayerWords(map.get(k),mode); return w===k?k:w; }); }

/* ---------------- following the animation ---------------- */
// voRun: the run being read (G.A object) and which steps' captions were already said in it,
// so ⟲ Loop doesn't read them again. ⏮ (animReset) makes a fresh G.A, so Play reads from the top.
let voRun=null, voLastSi=-1, voPaused=false;
const voStepText=(A,si)=>{ const c=(G.drill.captions||{})[si+1]; return c?String(c):''; };
function voOnFrame(){
  const A=G.A; if(!A||!voiceOn()||!voSS()||G.sndQuiet) return;
  if(!A.playing) return;
  if(voPaused){ voPaused=false; if(voRun&&voRun.mine) voPlayMine(true); else try{ voSS().resume(); }catch(e){} }
  if(!voRun||voRun.A!==A){ // a new run: from the ▶︎ Play tap (iOS needs this first speak inside it)
    voRun={A,said:new Set()}; voLastSi=-1;
    if(voMine()){ voRun.mine=true; voPlayMine(); return; } // 🎙 the coach's own recording instead of the device voice
    const w=voWhat(); let t='';
    if(w!=='steps'){ const notes=String(G.drill.notes||'').trim(); t=(G.drill.name||'')+'\n'+notes; }
    voSay(voPlayers(t)||' '); } // ' ' still opens speech on iOS when there is nothing to read yet
  if(voRun.mine) return;
  if(A.si!==voLastSi){ voLastSi=A.si; if(voWhat()!=='notes'&&!voRun.said.has(A.si)){ voRun.said.add(A.si); const c=voStepText(A,A.si); if(c) voSay((A.steps.length>1?`Step ${A.si+1}. `:'')+voPlayers(c)); } }
}
G.hooks.frame.push(voOnFrame);
// anim.js calls these: pause holds the voice where it is, ⏮ / a new drill stops it.
G.hooks.stop=G.hooks.stop||[];
G.hooks.stop.push(why=>{ const ss=voSS(); if(!ss||!voRun) return;
  if(voRun.mine){ if(why==='pause'){ voAud.pause(); voPaused=true; } else voStop(); return; }
  if(why==='pause'&&ss.speaking){ try{ ss.pause(); voPaused=true; }catch(e){ voStop(); } }
  else if(why!=='pause') voStop(); });
// A different drill on screen: stop reading the old one.
let voDrillId=null; G.hooks.frame.push(()=>{ if(G.drill&&G.drill.id!==voDrillId){ if(voDrillId) voStop(); voDrillId=G.drill.id; } });

/* ---------------- 🗣 on the play bar ---------------- */
const voCss=document.createElement('style'); voCss.textContent=`
#btnVoice{min-width:44px}#btnVoice.talk{box-shadow:0 0 0 3px #a5b4fc;animation:voPulse 1.2s ease-in-out infinite}@keyframes voPulse{50%{box-shadow:0 0 0 6px #c7d2fe}}@media (prefers-reduced-motion:reduce){#btnVoice.talk{animation:none}}#btnVoice .lb{margin-left:3px}
@media (max-width:520px){#btnVoice .lb{display:none}}
#voRecBox{margin:-2px 0 8px}#voRecBox .note{margin:4px 0 0;font-size:12.5px}.vorec{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.vorec>span{margin-right:auto}
.vorec.live{background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:6px 8px}.vorec.live b{color:#b91c1c}#voRecT{font-variant-numeric:tabular-nums;margin-right:auto}
.vorec .dot{width:10px;height:10px;border-radius:50%;background:#dc2626;animation:voPulse2 1s infinite}@keyframes voPulse2{50%{opacity:.25}}
.voseg{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.voseg button{white-space:nowrap;padding:0 4px}.voseg button{border:1.5px solid var(--line,#e2e8f0);background:#fff;border-radius:9px;min-height:38px;font:inherit;font-size:14px;color:inherit}.voseg button.on{border-color:#2563eb;background:#eff6ff;color:#1d4ed8;font-weight:700}
.vorow{display:flex;align-items:center;gap:10px;margin:8px 0}.vorow input[type=range]{flex:1;min-width:0}.vorow output{min-width:42px;text-align:right;font-variant-numeric:tabular-nums}`;
document.head.appendChild(voCss);
function voRenderBtn(){ const b=$('#btnVoice'); if(!b) return; const on=voiceOn(); b.classList.toggle('on',on); b.setAttribute('aria-pressed',String(on));
  b.innerHTML=`🗣<span class="lb">Read</span>`; b.style.opacity=on?'':'0.55'; b.title=on?'Reading the drill aloud: tap to stop':'Read the drill notes aloud while it plays'; }
(()=>{ const bar=$('#animBar'); if(!bar||$('#btnVoice')||!voSS()) return; const ref=$('#stepLbl');
  const b=document.createElement('button'); b.className='ab'; b.id='btnVoice'; b.dataset.act='voiceTog'; b.setAttribute('aria-label','Read the drill aloud');
  if(ref) bar.insertBefore(b,ref); else bar.appendChild(b); voRenderBtn(); })();
ACT.voiceTog=()=>{ G.settings.voice=!voiceOn(); saveSettings(); voRenderBtn(); voSyncPane();
  if(voiceOn()){ const playing=G.A&&G.A.playing; if(!playing) voSay('Read aloud on.',{flush:true});
    toast(`🗣 Read aloud on: ▶︎ Play reads the drill notes${voWhat()==='notes'?'':' and step captions'}${/iPhone|iPad/.test(navigator.userAgent)?'. Nothing? Turn the volume up and the silent switch off':''}. Voice and speed: ⚙︎ Settings → Playback`); }
  else { voStop(); toast('🗣 Read aloud off'); } };

/* ---------------- Settings → Playback ---------------- */
function voSyncPane(){ const c=$('#sVoice'); if(c) c.checked=voiceOn(); foldSync(); }
foldVal.voice=()=>{ if(!voiceOn()) return 'Off'; const s=$('#sVoiceName'), o=s&&s.options[s.selectedIndex]; return joinDot(['On',o&&o.text.split(' · ')[0]]); };
const VO_SYM={f:'♀ ',m:'♂ ','':''};
function voFillPicker(){ const s=$('#sVoiceName'); if(!s) return; const cur=G.settings.voiceName||'', list=voList.filter(voFits), t=voType();
  const sel=voVoice(); s.innerHTML=list.map(v=>`<option value="${esc(v.voiceURI)}"${sel&&v.voiceURI===sel.voiceURI?' selected':''}>${VO_SYM[voPick(v)?voPick(v)[1]:voSex(v)]}${voPick(v)?esc(voPick(v)[0]):esc(v.name.replace(/\s*\(.*?\)\s*$/,''))+(v.lang?` · ${esc(v.lang)}`:'')}</option>`).join('')||'<option value="">This device’s voice</option>';
  const seg=document.querySelectorAll('#voSex button'); seg.forEach(b=>{ const on=b.dataset.v===t; b.classList.toggle('on',on); b.setAttribute('aria-pressed',String(on)); });
  const any=voAll.some(v=>voPick(v)), google=voList.some(v=>/^google/i.test(v.name)), c=$('#voSexN');
  if(c) c.textContent=!any?'This device doesn’t have the picked voices, so its own best voices are listed.':google?'Google voices are in Chrome only and need internet; the others work offline.':'';
  foldSync(); }
ACT.voiceSex=b=>{ G.settings.voiceSex=b.dataset.v; const v=voList.find(x=>x.voiceURI===G.settings.voiceName); if(v&&!voFits(v)) G.settings.voiceName=''; saveSettings(); voFillPicker(); ACT.voiceHear(); };
ACT.voiceHear=()=>{ const d=G.drill||{}, cap=Object.values(d.captions||{})[0];
  const t=voWhat()==='steps'?(cap||'Step 1. Pass to the winger, then skate to the net.'):((d.notes||'').trim()?`${d.name}\n${d.notes}`:'Two lines. Pass, skate, and shoot. Stop at the whistle.');
  const t2=voPlayers(t); voSay(t2.length>260?t2.slice(0,t2.lastIndexOf(' ',260))+'.':t2,{flush:true}); };
G.hooks.settings.push(()=>{
  const p=document.querySelector('.pane[data-tab="play"]'); if(!p||$('#sVoice')||!voSS()) return;
  const html=foldH('voice','🗣 Read aloud',`<label class="chk"><input type="checkbox" id="sVoice"> Read the drill aloud when it plays</label>
  <div class="mgrid" style="grid-template-columns:auto 1fr">
   <span>Read</span><select id="sVoiceWhat"><option value="both">Notes + step captions</option><option value="notes">Notes only</option><option value="steps">Step captions only</option></select>
   <span>Players</span><select id="sVoiceSay" aria-label="Say players as">${VO_SAY.map(([k,l])=>`<option value="${k}">${esc(l)}</option>`).join('')}</select>
   <div class="voseg" id="voSex" role="group" aria-label="Voice type"><button data-act="voiceSex" data-v="">Any voice</button><button data-act="voiceSex" data-v="f">♀ Female</button><button data-act="voiceSex" data-v="m">♂ Male</button></div>
   <span>Voice</span><select id="sVoiceName"></select></div>
  <div class="vorow"><span>Speed</span><input type="range" id="sVoiceRate" min="0.6" max="1.6" step="0.1" aria-label="Speaking speed"><output id="sVoiceRateOut"></output></div>
  <div class="row" style="justify-content:flex-start;margin-top:4px"><button class="btn" data-act="voiceHear">▶︎ Hear it</button></div><p class="note" id="voSexN" style="margin:2px 0 0"></p>
  <p class="note" style="margin-top:4px"><a href="/tools/voices/" target="_blank" rel="noopener">🎧 Hear every voice on this device</a> and pick more for this list.</p>
  <p class="note" style="margin-top:6px">Players: notes and captions that say F1 or D2 read that player’s jersey number or name from your roster instead (⚙︎ Settings → Teams). A player with no number or name keeps F1.</p>
  <p class="note" style="margin-top:6px">🎙 Your own voice: open a drill and tap 🎙 Record under its Notes. That drill then plays your recording instead.</p>
  <p class="note" style="margin-top:4px">Uses this device’s own voices: no internet, no key, no cost. ⏸ Pause pauses it, ⏮ stops it. ⟲ Loop reads it once, not every time round. Clearer copies: download the Enhanced version of a voice on iPhone and iPad in Settings → Accessibility → Spoken Content → Voices → English, or on a Mac in System Settings → Accessibility → Spoken Content; it is used here automatically. Not in 🎬 videos.</p>`,'voice');
  const snd=$('#sSnd'); const anchor=snd&&snd.closest('[data-feat="sound"]'); if(anchor) anchor.insertAdjacentHTML('afterend',html); else p.insertAdjacentHTML('beforeend',html);
  voFillPicker(); voSyncPane();
  const w=$('#sVoiceWhat'), r=$('#sVoiceRate'), ro=$('#sVoiceRateOut'), n=$('#sVoiceName');
  const sy=$('#sVoiceSay'); sy.value=voSayMode(); sy.addEventListener('change',()=>{ G.settings.voiceSay=sy.value; saveSettings(); ACT.voiceHear(); });
  w.value=voWhat(); r.value=String(voRate()); ro.textContent=voRate().toFixed(1)+'×';
  $('#sVoice').addEventListener('change',e=>{ if(!!e.target.checked!==voiceOn()) ACT.voiceTog(); });
  w.addEventListener('change',()=>{ G.settings.voiceWhat=w.value; saveSettings(); });
  n.addEventListener('change',()=>{ G.settings.voiceName=n.value; saveSettings(); ACT.voiceHear(); });
  r.addEventListener('input',()=>{ G.settings.voiceRate=+r.value; ro.textContent=(+r.value).toFixed(1)+'×'; });
  r.addEventListener('change',()=>{ saveSettings(); ACT.voiceHear(); });
});
