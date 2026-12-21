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

const voSS=()=>window.speechSynthesis||null;
export const voiceOn=()=>!!G.settings.voice;
// What to read: notes = drill name + notes, steps = step captions, both (default).
const voWhat=()=>['notes','steps','both'].includes(G.settings.voiceWhat)?G.settings.voiceWhat:'both';
const voRate=()=>{ const r=+G.settings.voiceRate; return r>=0.5&&r<=2?r:1; };

/* ---------------- voices ---------------- */
// The list fills in late on some browsers (Chrome, Android), so we also listen for voiceschanged.
// Shown: voices in the device's language first (English on an English device), best ones first.
let voList=[];
function voLoad(){ const ss=voSS(); if(!ss) return; const all=ss.getVoices()||[]; if(!all.length) return;
  const lang=(navigator.language||'en').slice(0,2).toLowerCase();
  const mine=all.filter(v=>(v.lang||'').toLowerCase().startsWith(lang));
  const rank=v=>(/premium|enhanced|natural|neural/i.test(v.name)?0:/siri|samantha|daniel|karen|google/i.test(v.name)?1:2);
  voList=(mine.length?mine:all).slice().sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name));
  voFillPicker(); }
function voVoice(){ const n=G.settings.voiceName; return n?voList.find(v=>v.voiceURI===n||v.name===n)||null:null; }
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
function voSay(text,{flush=false}={}){ const ss=voSS(); text=voClean(text); if(!ss||!text) return;
  if(flush) ss.cancel();
  // Long notes go in sentence-sized pieces: Safari and Chrome can stop a long utterance part way.
  const parts=text.match(/[^.!?]+[.!?]*\s*/g)||[text]; let buf='';
  const out=t=>{ const u=new SpeechSynthesisUtterance(t.trim()); const v=voVoice(); if(v){ u.voice=v; u.lang=v.lang; } u.rate=voRate(); u.pitch=1; u.volume=1;
    voBusy++; voTalk(); u.onend=u.onerror=()=>{ voBusy=Math.max(0,voBusy-1); voTalk(); }; ss.speak(u); };
  for(const p of parts){ if((buf+p).length>220&&buf){ out(buf); buf=''; } buf+=p; } if(buf.trim()) out(buf); }
function voStop(){ const ss=voSS(); if(ss){ try{ ss.cancel(); }catch(e){} } voRun=null; voBusy=0; voTalk(); }
// While it is speaking, 🗣 on the play bar glows so the coach can see where the voice is coming from.
let voBusy=0; function voTalk(){ const b=$('#btnVoice'); if(b) b.classList.toggle('talk',voBusy>0); }

/* ---------------- following the animation ---------------- */
// voRun: the run being read (G.A object) and which steps' captions were already said in it,
// so ⟲ Loop doesn't read them again. ⏮ (animReset) makes a fresh G.A, so Play reads from the top.
let voRun=null, voLastSi=-1, voPaused=false;
const voStepText=(A,si)=>{ const c=(G.drill.captions||{})[si+1]; return c?String(c):''; };
function voOnFrame(){
  const A=G.A; if(!A||!voiceOn()||!voSS()||G.sndQuiet) return;
  if(!A.playing) return;
  if(voPaused){ voPaused=false; try{ voSS().resume(); }catch(e){} }
  if(!voRun||voRun.A!==A){ // a new run: from the ▶︎ Play tap (iOS needs this first speak inside it)
    voRun={A,said:new Set()}; voLastSi=-1; const w=voWhat(); let t='';
    if(w!=='steps'){ const notes=String(G.drill.notes||'').trim(); t=(G.drill.name||'')+'. '+notes; }
    voSay(t||' '); } // ' ' still opens speech on iOS when there is nothing to read yet
  if(A.si!==voLastSi){ voLastSi=A.si; if(voWhat()!=='notes'&&!voRun.said.has(A.si)){ voRun.said.add(A.si); const c=voStepText(A,A.si); if(c) voSay((A.steps.length>1?`Step ${A.si+1}. `:'')+c); } }
}
G.hooks.frame.push(voOnFrame);
// anim.js calls these: pause holds the voice where it is, ⏮ / a new drill stops it.
G.hooks.stop=G.hooks.stop||[];
G.hooks.stop.push(why=>{ const ss=voSS(); if(!ss||!voRun) return;
  if(why==='pause'&&ss.speaking){ try{ ss.pause(); voPaused=true; }catch(e){ voStop(); } }
  else if(why!=='pause') voStop(); });
// A different drill on screen: stop reading the old one.
let voDrillId=null; G.hooks.frame.push(()=>{ if(G.drill&&G.drill.id!==voDrillId){ if(voDrillId) voStop(); voDrillId=G.drill.id; } });

/* ---------------- 🗣 on the play bar ---------------- */
const voCss=document.createElement('style'); voCss.textContent=`
#btnVoice{min-width:44px}#btnVoice.talk{box-shadow:0 0 0 3px #a5b4fc;animation:voPulse 1.2s ease-in-out infinite}@keyframes voPulse{50%{box-shadow:0 0 0 6px #c7d2fe}}@media (prefers-reduced-motion:reduce){#btnVoice.talk{animation:none}}#btnVoice .lb{margin-left:3px}
@media (max-width:520px){#btnVoice .lb{display:none}}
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
function voSyncPane(){ const c=$('#sVoice'); if(c) c.checked=voiceOn(); }
function voFillPicker(){ const s=$('#sVoiceName'); if(!s) return; const cur=G.settings.voiceName||'';
  s.innerHTML=`<option value="">Device default</option>`+voList.map(v=>`<option value="${esc(v.voiceURI)}"${v.voiceURI===cur?' selected':''}>${esc(v.name.replace(/\s*\(.*?\)\s*$/,''))}${v.lang?` · ${esc(v.lang)}`:''}</option>`).join(''); }
ACT.voiceHear=()=>{ const d=G.drill||{}, cap=Object.values(d.captions||{})[0];
  const t=voWhat()==='steps'?(cap||'Step 1. Pass to the winger, then skate to the net.'):((d.notes||'').trim()?`${d.name}. ${d.notes}`:'Two lines. Pass, skate, and shoot. Stop at the whistle.');
  voSay(t.length>260?t.slice(0,t.lastIndexOf(' ',260))+'.':t,{flush:true}); };
G.hooks.settings.push(()=>{
  const p=document.querySelector('.pane[data-tab="play"]'); if(!p||$('#sVoice')||!voSS()) return;
  const html=`<div data-feat="voice" id="voPane"><h4>🗣 Read aloud</h4>
  <label class="chk"><input type="checkbox" id="sVoice"> Read the drill aloud when it plays</label>
  <div class="mgrid" style="grid-template-columns:auto 1fr">
   <span>Read</span><select id="sVoiceWhat"><option value="both">Notes + step captions</option><option value="notes">Notes only</option><option value="steps">Step captions only</option></select>
   <span>Voice</span><select id="sVoiceName"><option value="">Device default</option></select></div>
  <div class="vorow"><span>Speed</span><input type="range" id="sVoiceRate" min="0.6" max="1.6" step="0.1" aria-label="Speaking speed"><output id="sVoiceRateOut"></output></div>
  <div class="row" style="justify-content:flex-start;margin-top:4px"><button class="btn" data-act="voiceHear">▶︎ Hear it</button></div>
  <p class="note" style="margin-top:4px">Uses this device’s own voices: no internet, no key, no cost. ⏸ Pause pauses it, ⏮ stops it. ⟲ Loop reads it once, not every time round. More voices: iPhone and iPad Settings → Accessibility → Spoken Content → Voices; Mac System Settings → Accessibility → Spoken Content. Not in 🎬 videos.</p></div>`;
  const snd=$('#sSnd'); const anchor=snd&&snd.closest('[data-feat="sound"]'); if(anchor) anchor.insertAdjacentHTML('afterend',html); else p.insertAdjacentHTML('beforeend',html);
  voFillPicker(); voSyncPane();
  const w=$('#sVoiceWhat'), r=$('#sVoiceRate'), ro=$('#sVoiceRateOut'), n=$('#sVoiceName');
  w.value=voWhat(); r.value=String(voRate()); ro.textContent=voRate().toFixed(1)+'×';
  $('#sVoice').addEventListener('change',e=>{ if(!!e.target.checked!==voiceOn()) ACT.voiceTog(); });
  w.addEventListener('change',()=>{ G.settings.voiceWhat=w.value; saveSettings(); });
  n.addEventListener('change',()=>{ G.settings.voiceName=n.value; saveSettings(); ACT.voiceHear(); });
  r.addEventListener('input',()=>{ G.settings.voiceRate=+r.value; ro.textContent=(+r.value).toFixed(1)+'×'; });
  r.addEventListener('change',()=>{ saveSettings(); ACT.voiceHear(); });
});
