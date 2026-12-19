// 🔊 Drill sounds: a whistle to start and end, a stick tap on a pass, a crack on a shot, a pad or
// stick on a save, a kick in soccer, "Set… hut!" and pads in football. Off until the coach turns it
// on (🔊 on the play bar, or Settings → Playback), per device like the rest of Settings.
//
// Every sound is made here in code with the Web Audio API (oscillators and filtered noise), so
// there are no audio files to license or download, it works offline, and it adds a few KB.
// Football's "hut" is the device's own voice (speechSynthesis), which video can't record.
//
// How it hears the drill: render.js calls G.hooks.frame after each animation frame. We compare the
// step and time with the last frame and play every event whose moment we just passed. An event is
// a line starting (0), ending (1), passing its bend point (mid), or a repeating touch (every).
//
// A new sport adds one entry to SOUND_PACKS (keyed by SPORT.id). A sport with no entry gets the
// generic ball-sport set, so basketball or lacrosse work before they get their own sounds.
// A pack opts in by importing this module after actions.js (before level.js) in main.js and dev.js.
import { G } from './g.js';
import { saveSettings } from './data.js';
import { ACT } from './actions.js';
import { SPORT } from 'sport/sport.js';
import { $, toast } from './util.js';

/* ---------------- the sound map for each sport ---------------- */
// lines: per line kind, the sound at its start (0), end (1), bend (mid) or repeating every n seconds.
// '@net' is decided where the shot ends: a goalie (role G/GK) close by makes a save, a goalpost a
// post, otherwise the net. lead: seconds of sound before the first step moves (the whistle).
export const SOUND_PACKS={
  hockey:{lead:0.75,start:'whistle',end:'whistle2',
    save:['save','stickSave'],net:'net',post:'post',goals:[{x:11,y:42.5,rot:0,hw:3},{x:189,y:42.5,rot:180,hw:3}],
    lines:{pass:{0:'pass',1:'receive'},bank:{0:'pass',mid:'boards',1:'receive'},shot:{0:'slap',1:'@net'},
      onetimer:{0:'pass',mid:'slap',1:'@net'},rebound:{0:'slap',mid:'@save',1:'receive'},
      carry:{every:[0.38,'tick']},skate:{0:'carve',1:'stop'},back:{0:'carve'}}},
  soccer:{lead:0.75,start:'whistle',end:'whistle2',
    save:['glove'],net:'swish',post:'postS',
    lines:{pass:{0:'kickSoft',1:'trap'},shot:{0:'kick',1:'@net'},carry:{every:[0.55,'touch']}}},
  football:{lead:1.3,start:'hut',end:'whistleLong',
    save:[],net:'boot',post:'postS',
    lines:{pass:{0:'throw',1:'catch'},shot:{0:'boot'},block:{0:'pads'}},
    // from: a line that starts at a player with this role sounds different (the center's snap is no throw).
    from:{C:{pass:{1:'catch'}}}},
  // Any sport without its own entry yet (basketball, lacrosse…): whistle, passes and shots.
  generic:{lead:0.75,start:'whistle',end:'whistle2',save:['glove'],net:'swish',post:'postS',
    lines:{pass:{0:'kickSoft',1:'trap'},shot:{0:'kick',1:'@net'},carry:{every:[0.5,'touch']}}}};
const SND_PACK=SOUND_PACKS[SPORT.id]||SOUND_PACKS.generic;

// Which group each sound is in, for the Settings check boxes.
const SND_CAT={whistle:'whistle',whistle2:'whistle',whistleLong:'whistle',hut:'voice',
  pass:'ball',receive:'ball',slap:'ball',tick:'ball',boards:'ball',kickSoft:'ball',trap:'ball',kick:'ball',touch:'ball',throw:'ball',catch:'ball',boot:'ball',
  save:'goal',stickSave:'goal',net:'goal',post:'goal',glove:'goal',swish:'goal',postS:'goal',
  carve:'move',stop:'move',pads:'move'};
const SND_CAT_NAMES={whistle:'Coach’s whistle',voice:'Snap count (“Set… hut!”)',ball:SPORT.id==='hockey'?'Puck: passes, shots, stickhandling':'Ball: passes, shots, touches',
  goal:SPORT.id==='hockey'?'Goalie saves, net and post':'Saves, net and post',move:SPORT.id==='hockey'?'Skates: strides and stops':'Contact: pads'};
const sndPackCats=()=>{ const s=new Set([SND_CAT[SND_PACK.start],SND_CAT[SND_PACK.end]]); for(const m of Object.values(SND_PACK.lines)) for(const [k,v] of Object.entries(m)) s.add(SND_CAT[k==='every'?v[1]:v]||'goal'); return [...s].filter(Boolean); };

/* ---------------- settings ---------------- */
export const soundOn=()=>!!G.settings.sound;
const sndVol=()=>{ const v=+G.settings.soundVol; return isFinite(v)&&G.settings.soundVol!=null?Math.max(0,Math.min(1,v)):0.7; };
const sndCatOn=c=>!(G.settings.soundMute||{})[c];
const sndOn=s=>soundOn()&&sndCatOn(SND_CAT[s]||'ball');

/* ---------------- Web Audio ---------------- */
let sndCtx=null, sndMaster=null, sndNoiseBuf=null, sndRecDest=null;
function sndAudio(){
  try{ sndCtx=sndCtx||G.audioCtx||new (window.AudioContext||window.webkitAudioContext)(); G.audioCtx=sndCtx; }catch(e){ return null; }
  if(!sndMaster){ const comp=sndCtx.createDynamicsCompressor(); comp.threshold.value=-14; comp.ratio.value=6; comp.connect(sndCtx.destination);
    sndMaster=sndCtx.createGain(); sndMaster.connect(comp); sndMaster._comp=comp;
    sndNoiseBuf=sndCtx.createBuffer(1,sndCtx.sampleRate,sndCtx.sampleRate); const d=sndNoiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; }
  sndMaster.gain.value=sndVol()*0.9;
  if(sndCtx.state==='suspended') sndCtx.resume().catch(()=>{});
  return sndCtx;
}
// iPhone: the ring/silent switch mutes web pages unless the page says it plays media.
function sndSession(on){ try{ if(navigator.audioSession) navigator.audioSession.type=on?'playback':'auto'; }catch(e){} }
// iOS and Safari start audio only inside a tap: wake it on the first tap after sound is turned on.
let sndPrimed=false;
function sndUnlock(){ if(!soundOn()) return; sndSession(true); const c=sndAudio(); if(!c) return;
  if(!sndPrimed){ sndPrimed=true; try{ const b=c.createBuffer(1,1,22050), s=c.createBufferSource(); s.buffer=b; s.connect(c.destination); s.start(0); }catch(e){}
    try{ if(window.speechSynthesis&&SND_PACK.start==='hut'){ const u=new SpeechSynthesisUtterance(' '); u.volume=0; speechSynthesis.speak(u); } }catch(e){} } }
for(const ev of ['pointerup','touchend','keydown']) document.addEventListener(ev,sndUnlock,true);

// Building blocks. t: when (AudioContext time), g: loudness 0..1.
function sndEnv(t,g,a,dur,curve=4){ const n=sndCtx.createGain(); n.gain.setValueAtTime(0.0001,t); n.gain.linearRampToValueAtTime(g,t+a); n.gain.setTargetAtTime(0.0001,t+a,dur/curve); n.connect(sndMaster); return n; }
function sndNoise(t,dur,{type='bandpass',f=1000,q=1,g=0.5,a=0.003,f2=null,curve=5}={}){
  const s=sndCtx.createBufferSource(); s.buffer=sndNoiseBuf; s.loop=true; const fl=sndCtx.createBiquadFilter(); fl.type=type; fl.frequency.setValueAtTime(f,t); fl.Q.value=q;
  if(f2) fl.frequency.exponentialRampToValueAtTime(f2,t+dur); s.connect(fl); fl.connect(sndEnv(t,g,a,dur,curve)); s.start(t,Math.random()*0.5); s.stop(t+dur*1.3+0.02); return fl; }
function sndTone(t,dur,{f=440,f2=null,type='sine',g=0.4,a=0.002,curve=4}={}){
  const o=sndCtx.createOscillator(); o.type=type; o.frequency.setValueAtTime(f,t); if(f2) o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  o.connect(sndEnv(t,g,a,dur,curve)); o.start(t); o.stop(t+dur+0.3); return o; }
// A quiet overtone that follows the main tone's warble (a real whistle is not a pure tone).
function sndOvertone(src,f,g,t,dur){ const o=sndCtx.createOscillator(), e=sndCtx.createGain(); o.frequency.value=f; e.gain.setValueAtTime(0.0001,t); e.gain.linearRampToValueAtTime(g,t+0.02); e.gain.setValueAtTime(g,t+dur-0.04); e.gain.linearRampToValueAtTime(0.0001,t+dur); o.connect(e); e.connect(sndMaster); o.start(t); o.stop(t+dur+0.05); return o; }
// A pea whistle: a high tone warbled fast by the pea, plus a little breath.
function sndWhistle(t,dur,{f=2850,g=0.32}={}){
  const o=sndCtx.createOscillator(), lfo=sndCtx.createOscillator(), dep=sndCtx.createGain(), e=sndCtx.createGain();
  o.type='sine'; o.frequency.value=f; const o2=sndOvertone(o,f*2,g*0.12,t,dur), dep2=sndCtx.createGain(); lfo.frequency.value=32; dep.gain.value=150; dep2.gain.value=300; lfo.connect(dep); dep.connect(o.frequency); lfo.connect(dep2); dep2.connect(o2.frequency);
  const lp=sndCtx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=5200; o.connect(lp); lp.connect(e); e.connect(sndMaster);
  e.gain.setValueAtTime(0.0001,t); e.gain.linearRampToValueAtTime(g,t+0.02); e.gain.setValueAtTime(g,t+dur-0.04); e.gain.linearRampToValueAtTime(0.0001,t+dur);
  o.start(t); lfo.start(t); o.stop(t+dur+0.05); lfo.stop(t+dur+0.05);
  sndNoise(t,dur,{f:f*1.05,q:6,g:g*0.18,a:0.02,curve:1.2}); }

// The sounds. Each plays at AudioContext time t.
export const SOUNDS={
  whistle:t=>sndWhistle(t,0.55),
  whistle2:t=>{ sndWhistle(t,0.16); sndWhistle(t+0.24,0.16); },
  whistleLong:t=>sndWhistle(t,0.85,{f:3000}),
  // stick on puck: a dry wooden tock, then the puck sliding away
  pass:t=>{ sndNoise(t,0.025,{f:2600,q:3,g:0.55}); sndTone(t,0.05,{f:820,f2:600,g:0.35}); sndNoise(t+0.01,0.22,{type:'lowpass',f:900,g:0.05,a:0.02,curve:2}); },
  receive:t=>{ sndNoise(t,0.02,{f:2100,q:3,g:0.3}); sndTone(t,0.04,{f:650,f2:480,g:0.25}); },
  tick:t=>{ sndNoise(t,0.012,{f:3000,q:4,g:0.16}); sndTone(t,0.025,{f:1100,g:0.08}); },
  boards:t=>{ sndTone(t,0.18,{f:95,f2:60,g:0.5}); sndNoise(t,0.12,{type:'lowpass',f:500,g:0.35}); sndNoise(t,0.3,{f:180,q:3,g:0.12,curve:2}); },
  // slap shot: the blade cracking the ice and puck, a low thwack under it
  slap:t=>{ sndNoise(t,0.05,{f:2600,q:0.6,g:0.75,a:0.001}); sndTone(t,0.09,{f:210,f2:70,g:0.55}); sndTone(t+0.004,0.06,{f:1250,f2:900,g:0.2,type:'triangle'}); },
  save:t=>{ sndTone(t,0.14,{f:130,f2:55,g:0.6}); sndNoise(t,0.1,{type:'lowpass',f:700,g:0.45}); },           // pad
  stickSave:t=>{ sndTone(t,0.07,{f:1150,f2:980,g:0.3,type:'triangle'}); sndTone(t,0.07,{f:1720,g:0.15}); sndNoise(t,0.03,{f:2400,q:2,g:0.45}); },
  net:t=>{ sndNoise(t,0.4,{f:1400,q:1.2,g:0.22,a:0.01,curve:2.5}); sndNoise(t,0.08,{type:'lowpass',f:400,g:0.3}); },
  post:t=>{ [[880,0.25],[2010,0.14],[3240,0.08],[4430,0.05]].forEach(([f,g])=>sndTone(t,0.9,{f,g,curve:3})); sndNoise(t,0.01,{type:'highpass',f:3000,g:0.4}); },
  carve:t=>sndNoise(t,0.2,{f:4600,q:2,g:0.06,a:0.05,f2:3600,curve:3}),
  stop:t=>{ sndNoise(t,0.32,{f:3800,q:0.8,g:0.16,a:0.02,curve:3}); sndNoise(t,0.12,{type:'lowpass',f:700,g:0.08}); },
  // soccer: foot on ball, ball into the net
  kickSoft:t=>{ sndTone(t,0.08,{f:150,f2:60,g:0.5}); sndNoise(t,0.012,{type:'lowpass',f:2500,g:0.35}); },
  kick:t=>{ sndTone(t,0.12,{f:170,f2:50,g:0.8}); sndNoise(t,0.02,{type:'lowpass',f:3000,g:0.6}); },
  trap:t=>{ sndTone(t,0.06,{f:110,f2:70,g:0.35}); sndNoise(t,0.03,{type:'lowpass',f:900,g:0.15}); },
  touch:t=>{ sndTone(t,0.045,{f:130,f2:80,g:0.2}); },
  glove:t=>{ sndNoise(t,0.05,{f:1300,q:1,g:0.55}); sndTone(t,0.08,{f:180,f2:90,g:0.35}); },
  swish:t=>{ sndNoise(t,0.45,{f:2600,q:0.9,f2:900,g:0.3,a:0.02,curve:3}); },
  postS:t=>{ [[620,0.3],[1490,0.16],[2700,0.08]].forEach(([f,g])=>sndTone(t,0.6,{f,g,curve:3})); },
  // football: the throw spinning away, the catch, a boot, pads popping
  throw:t=>{ sndNoise(t,0.28,{f:500,f2:1600,q:2,g:0.12,a:0.05,curve:2}); sndTone(t,0.05,{f:180,f2:90,g:0.25}); },
  catch:t=>{ sndTone(t,0.07,{f:240,f2:95,g:0.5}); sndNoise(t,0.025,{f:1100,q:1.5,g:0.35}); },
  boot:t=>{ sndTone(t,0.14,{f:150,f2:45,g:0.85}); sndNoise(t,0.03,{type:'lowpass',f:2600,g:0.65}); },
  pads:t=>{ sndNoise(t,0.05,{f:1300,q:0.9,g:0.6}); sndTone(t,0.1,{f:95,f2:55,g:0.5}); sndNoise(t+0.008,0.02,{f:2600,q:3,g:0.25}); },
  hut:()=>{}, // spoken, see sayHut()
};
// "Set… hut!": spoken by the device's own voice, so it is never recorded into a video.
function sndSayHut(){ try{ if(!window.speechSynthesis) return; speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance('Set. Hut!'); u.rate=1.15; u.pitch=0.8; u.volume=sndVol(); speechSynthesis.speak(u); }catch(e){} }

const sndLastAt={};
export function sndPlay(name,when=0){ if(!sndOn(name)) return; const c=sndAudio(); if(!c) return;
  if(name==='hut') return sndSayHut();
  const now=c.currentTime, w=performance.now()/1000; if(sndLastAt[name]&&w-sndLastAt[name]<0.06&&!when) return; sndLastAt[name]=w; // many players at once: one tap, not ten
  try{ SOUNDS[name](now+0.005+when); }catch(e){} }

/* ---------------- drill events ---------------- */
const sndGoalie=o=>o&&o.type==='player'&&/^(G|GK)$/.test(o.role||'');
// goals: the nets a pack draws on its own (hockey's two), plus any the coach placed.
const sndNets=()=>(G.drill.nets!==false&&SND_PACK.goals||[]).concat(G.drill.objects.filter(o=>o.type==='net').map(o=>({x:o.x,y:o.y,rot:o.rot||0,hw:3})));
// Where a shot ends: next to a goalie, a save (stick or pad, picked by the line so a drill always
// sounds the same); right at a post, a ping; otherwise into the net.
function sndAtNet(tr,pos,mid){
  const pts=tr.S.pts, e=mid?pts[Math.min(pts.length-1,tr.midI||0)]:pts[pts.length-1];
  let best=null, bd=9; for(const o of G.drill.objects){ if(!sndGoalie(o)) continue; const p=pos[o.id]||o; const d=Math.hypot(p.x-e.x,p.y-e.y); if(d<bd){ bd=d; best=o; } }
  if(best||mid){ const sv=SND_PACK.save; if(!sv.length) return SND_PACK.net; const h=[...String(tr.l.id||'')].reduce((a,c)=>a+c.charCodeAt(0),0); return sv[h%sv.length]; }
  for(const n of sndNets()){ const along=Math.abs((n.rot%180)?e.x-n.x:e.y-n.y), across=Math.abs((n.rot%180)?e.y-n.y:e.x-n.x); if(across<4&&Math.abs(along-n.hw)<0.8) return SND_PACK.post; }
  return SND_PACK.net; }
// The role of the player a line starts at, for SND_PACK.from.
function sndFromRole(st,tr){ const f=SND_PACK.from; if(!f) return null; const p0=tr.l.points[0];
  for(const o of G.drill.objects){ if(o.type!=='player'||!f[o.role]) continue; const q=st.startPos[o.id]||o; if(Math.hypot(q.x-p0.x,q.y-p0.y)<3) return f[o.role][tr.l.kind]||null; } return null; }
// The moments in one step that make a sound: [{t, name}] in step time, sorted.
export function stepEvents(st){
  if(st._snd) return st._snd; const out=[];
  for(const tr of st.tracks){ const m=sndFromRole(st,tr)||SND_PACK.lines[tr.l.kind]; if(!m) continue; const d0=tr.delay||0, mv=tr.move||tr.dur;
    if(m.mid&&tr.l.points.length>2){ const b=tr.l.points[1]; let bi=0, bd=1e9; tr.S.pts.forEach((q,i)=>{ const dd=Math.hypot(q.x-b.x,q.y-b.y); if(dd<bd){ bd=dd; bi=i; } }); tr.midI=bi;
      out.push({t:d0+mv*(tr.S.cum[bi]/(tr.S.len||1)),name:m.mid,tr,mid:true}); }
    if(m[0]) out.push({t:d0,name:m[0],tr});
    if(m[1]&&!(tr.l.kind==='skate'&&tr.S.len<12)) out.push({t:d0+mv,name:m[1],tr});
    if(m.every){ const [ev,nm]=m.every; for(let x=d0+ev*0.5;x<d0+mv-0.05;x+=ev) out.push({t:x,name:nm,tr}); } }
  out.sort((a,b)=>a.t-b.t); st._snd=out; return out; }
// '@net' and '@save' are decided where the players are at that moment.
function sndResolve(ev,pos){ return ev.name==='@net'?sndAtNet(ev.tr,pos,false):ev.name==='@save'?sndAtNet(ev.tr,pos,true):ev.name; }
// End-of-step positions (startPos of the next step, or the last track ends).
const sndEndPos=(steps,si)=>steps[si+1]?steps[si+1].startPos:(G.frame&&G.frame.pos)||steps[si].startPos;

/* ---------------- following the animation ---------------- */
let sndLast=null;
function sndFire(steps,si,from,to){ for(const ev of stepEvents(steps[si])) if(ev.t>from&&ev.t<=to) sndPlay(sndResolve(ev,sndEndPos(steps,si))); }
function sndOnFrame(){
  const A=G.A; if(!A){ sndLast=null; return; }
  if(!soundOn()||G.sndQuiet){ sndLast={A,si:A.si,t:A.t,done:A.done}; return; }
  const fresh=!sndLast||sndLast.A!==A;
  if(fresh||A.si<sndLast.si||(A.si===sndLast.si&&A.t<sndLast.t-1e-6)){ // a new run, a loop, or ⏮ / ◀︎
    if(A.playing&&A.si===0&&A.t<=0){ sndPlay(SND_PACK.start); }
    sndLast={A,si:A.si,t:fresh&&A.t>=0?A.t-1e-6:A.t,done:A.done}; if(!fresh||A.t<0) return; }
  for(let s=sndLast.si;s<=A.si;s++){ const st=A.steps[s]; if(!st) break; sndFire(A.steps,s,s===sndLast.si?sndLast.t:-1e9,s===A.si?A.t:st.dur+1); }
  if(A.done&&!sndLast.done) sndPlay(SND_PACK.end);
  sndLast={A,si:A.si,t:A.t,done:A.done}; }
G.hooks.frame.push(sndOnFrame);
// Lead-in: the whistle (or "Set… hut!") sounds before the first step moves.
G.hooks.lead=()=>soundOn()&&sndCatOn(SND_CAT[SND_PACK.start])?SND_PACK.lead:0;

/* ---------------- 🎬 video: the same sounds, recorded with the picture ---------------- */
// video.js gives us its timeline (step i runs from bounds[i].start for steps[i].dur, in video
// seconds) and the playback speed; we schedule every sound on the clock and return an audio track.
G.hooks.videoAudio=(steps,bounds,lead,total,speed)=>{
  if(!soundOn()) return null; const c=sndAudio(); if(!c||!c.createMediaStreamDestination) return null;
  sndRecDest=c.createMediaStreamDestination(); sndMaster._comp.connect(sndRecDest);
  // The video's sounds go through their own gain, so Cancel can silence the ones still to come.
  const keep=sndMaster, bus=c.createGain(); bus.connect(keep); bus._comp=keep._comp; sndMaster=bus;
  const t0=0.15, sp=speed||1;
  const at=(vt,name)=>{ if(!sndOn(name)||name==='hut') return; try{ SOUNDS[name](c.currentTime+t0+vt/sp); }catch(e){} };
  if(SND_PACK.start!=='hut') at(Math.max(0,lead-0.65),SND_PACK.start);
  bounds.forEach((b,i)=>{ for(const ev of stepEvents(steps[i])) at(b.start+Math.max(0,ev.t),sndResolve(ev,sndEndPos(steps,i))); });
  at(bounds[bounds.length-1].end+0.2,SND_PACK.end);
  sndMaster=keep; const dest=sndRecDest, tr=dest.stream.getAudioTracks()[0];
  return {track:tr,stop:()=>{ try{ bus.disconnect(); keep._comp.disconnect(dest); }catch(e){} sndRecDest=null; }}; };

/* ---------------- 🔊 on the play bar ---------------- */
const sndCss=document.createElement('style'); sndCss.textContent=`
#btnSound{min-width:44px}#btnSound .lb{margin-left:3px}
@media (max-width:520px){#btnSound .lb{display:none}}
.sndrow{display:flex;align-items:center;gap:10px;margin:8px 0}.sndrow input[type=range]{flex:1;min-width:0}
.sndcats label{display:flex;gap:8px;align-items:center;font-size:14px;margin:6px 0}`;
document.head.appendChild(sndCss);
function sndRenderBtn(){ const b=$('#btnSound'); if(!b) return; const on=soundOn(); b.classList.toggle('on',on); b.setAttribute('aria-pressed',String(on));
  b.innerHTML=`${on?'🔊':'🔇'}<span class="lb">Sound</span>`; b.title=on?'Sounds on: tap to mute':'Sounds off: tap to hear the drill'; }
(()=>{ const bar=$('#animBar'), ref=$('#stepLbl'); if(!bar||$('#btnSound')) return;
  const b=document.createElement('button'); b.className='ab'; b.id='btnSound'; b.dataset.act='soundTog'; b.setAttribute('aria-label','Drill sounds');
  if(ref) bar.insertBefore(b,ref); else bar.appendChild(b); sndRenderBtn(); })();
ACT.soundTog=()=>{ G.settings.sound=!soundOn(); saveSettings(); sndSession(soundOn()); sndRenderBtn(); sndSyncPane();
  if(soundOn()){ sndUnlock(); sndPlay(SND_PACK.start==='hut'?'whistleLong':SND_PACK.start); toast(`🔊 Sounds on${/iPhone|iPad/.test(navigator.userAgent)?'. No sound? Turn the volume up':''}. Volume and which sounds: ⚙︎ Settings → Playback`); }
  else { try{ speechSynthesis.cancel(); }catch(e){} toast('🔇 Sounds off'); } };
ACT.soundTest=()=>{ sndUnlock(); const demo=[SND_PACK.start,...new Set(Object.values(SND_PACK.lines).flatMap(m=>[m[0],m.mid,m[1],m.every&&m.every[1]]).filter(n=>n&&n[0]!=='@')),...PACK.save,SND_PACK.net,SND_PACK.post,SND_PACK.end];
  const was=G.settings.sound; G.settings.sound=true; let k=0; for(const n of demo){ if(!sndOn(n)) continue; if(n==='hut'){ sndPlay(n); k+=1.2; continue; } sndPlay(n,k); k+=n.startsWith('whistle')?0.9:0.45; } G.settings.sound=was; };

/* ---------------- Settings → Playback ---------------- */
function sndSyncPane(){ const c=$('#sSnd'); if(c) c.checked=soundOn(); const box=$('#sndMore'); if(box) box.hidden=!soundOn(); }
G.hooks.settings.push(()=>{
  const p=document.querySelector('.pane[data-tab="play"]'); if(!p||$('#sSnd')) return; const mute=G.settings.soundMute||{};
  p.insertAdjacentHTML('beforeend',`<div data-feat="sound"><h4>🔊 Sounds</h4>
  <label class="chk"><input type="checkbox" id="sSnd"> Play sounds while a drill plays</label>
  <div id="sndMore"><div class="sndrow"><span>🔈</span><input type="range" id="sSndVol" min="0" max="100" step="5" aria-label="Volume"><span>🔊</span></div>
  <div class="sndcats">${sndPackCats().map(c=>`<label><input type="checkbox" data-scat="${c}"${mute[c]?'':' checked'}> ${SND_CAT_NAMES[c]}</label>`).join('')}</div>
  <div class="row" style="justify-content:flex-start;margin-top:4px"><button class="btn" data-act="soundTest">▶︎ Hear them all</button></div></div>
  <p class="note" style="margin-top:4px">Off at first on every device. The 🔊 button on the play bar turns them on and off. ${SND_PACK.start==='hut'?'“Set… hut!” uses this device’s voice and is left out of 🎬 videos; the other sounds are in videos too.':'Sounds are in 🎬 videos too.'}</p></div>`);
  const v=$('#sSndVol'); v.value=String(Math.round(sndVol()*100)); sndSyncPane();
  $('#sSnd').addEventListener('change',e=>{ if(!!e.target.checked!==soundOn()) ACT.soundTog(); });
  v.addEventListener('input',()=>{ G.settings.soundVol=(+v.value)/100; if(sndMaster) sndMaster.gain.value=sndVol()*0.9; });
  v.addEventListener('change',()=>{ saveSettings(); sndPlay(SND_PACK.lines.pass?SND_PACK.lines.pass[0]:SND_PACK.start); });
  p.querySelectorAll('[data-scat]').forEach(x=>x.addEventListener('change',()=>{ const m={...(G.settings.soundMute||{})}; if(x.checked) delete m[x.dataset.scat]; else m[x.dataset.scat]=true; G.settings.soundMute=m; saveSettings(); }));
});
