// 🔊 Drill sounds: whistles, passes, skates, shots and saves while a drill plays. Off until the
// coach turns it on (🔊 on the play bar, or Settings → Playback), per device like the rest of Settings.
//
// Every sound is made here in code with the Web Audio API (oscillators and filtered noise), so
// there are no audio files to license or download, it works offline, and it adds a few KB.
// Football's "hut" is the device's own voice (speechSynthesis), which video can't record.
//
// How it hears the drill: anim.js calls G.hooks.frame after each animation frame. We compare the
// step and time with the last frame and play every event whose moment we just passed. An event is
// a line starting (0), ending (1), passing its bend point (mid), a repeating touch (every), or a
// skating stride (stride). A name starting with @ is picked from the drill itself (see sndPick):
// a long pass is a hard pass, a pass over a player is a saucer, a shot's length picks wrist, snap or
// slap, a goalie where the shot ends makes a save, a rebound that ends at the boards bangs them.
//
// A new sport adds one entry to SOUND_PACKS (keyed by SPORT.id). A sport with no entry gets the
// generic ball-sport set. A pack opts in by importing this module after actions.js (before level.js)
// in main.js and dev.js. The build joins every module into one scope, so names here start with snd.
import { G } from './g.js';
import { saveSettings } from './data.js';
import { ACT } from './actions.js';
import { commit, pushUndo } from './edit.js';
import { getSel } from './state.js';
import { AI_PACK, KIND, SPORT } from 'sport/sport.js';
import { $, esc, toast } from './util.js';

/* ---------------- the sound map for each sport ---------------- */
// start/end: when the drill starts and finishes; loop: when ⟲ Loop starts it again.
// lines: per line kind. demo: the sound board in Settings, in order, [label, [[sound, delay]…]].
export const SOUND_PACKS={
  hockey:{lead:0.75,start:'@whistle',end:'longBlast',loop:'twoTweets',
    save:['stickSave','pad','glove','blockerKick'],net:'goal',post:'post',goals:[{x:11,y:42.5,rot:0,hw:3},{x:189,y:42.5,rot:180,hw:3}],
    whistles:[['tweet','Short ref tweet'],['pea','Coach’s pea whistle']],
    lines:{pass:{0:'@pass',1:'@recv'},bank:{0:'@pass',mid:'boards',1:'receive'},shot:{0:'@shot',1:'@net'},
      onetimer:{0:'@pass',mid:'oneTimer',1:'@net'},rebound:{0:'@shot',mid:'@deflect',1:'@after'},
      carry:{every:[0.38,'tick'],stride:1},skate:{stride:1,1:'@end'},back:{stride:'back'},backpuck:{every:[0.38,'tick'],stride:'back'}},
    demo:[['Short ref tweet (start a drill)',[['refTweet',0]]],['Long blast (stop play)',[['longBlast',0]]],['Two quick tweets (change drills, ⟲ Loop)',[['twoTweets',0]]],
      ['Pea whistle trill (coach’s whistle)',[['peaTrill',0]]],
      ['Tape-to-tape pass',[['pass',0],['receive',0.35]]],['Hard pass (long)',[['passHard',0],['receive',0.3]]],['Saucer pass (over a stick)',[['saucer',0],['saucerLand',0.42]]],
      ['Board pass',[['pass',0],['boards',0.3],['receive',0.6]]],
      ['Skating strides',[['stride',0],['stride',0.42],['stride',0.84],['stride',1.26]]],['Crossovers (turning)',[['crossover',0],['crossover',0.27],['crossover',0.54],['crossover',0.81],['crossover',1.08]]],
      ['Hockey stop (spray)',[['stop',0]]],['Glide (coasting)',[['glide',0]]],
      ['Wrist shot (close in)',[['wrist',0]]],['Snap shot (mid range)',[['snap',0]]],['Slap shot (from the point)',[['slap',0]]],['One-timer',[['oneTimer',0]]],
      ['Goal: net and horn',[['goal',0]]],
      ['Goalie stick: tock, then the puck slides off',[['stickSave',0]]],['Pad save',[['pad',0]]],['Glove save',[['glove',0]]],
      ['Blocker kicks it out to the boards',[['blockerKick',0]]],['Post: ping, then off the boards',[['post',0]]],
      ['Rebound off the goalie to the boards',[['wrist',0],['stickSave',0.25],['boardBang',0.85]]]]},
  soccer:{lead:0.75,start:'peaTrill',end:'twoTweets',loop:'refTweet',
    save:['gloveS'],net:'swish',post:'postS',
    lines:{pass:{0:'kickSoft',1:'trap'},shot:{0:'kick',1:'@net'},carry:{every:[0.55,'touch']}}},
  football:{lead:1.3,start:'hut',end:'longBlast',loop:'refTweet',
    save:[],net:'boot',post:'postS',
    lines:{pass:{0:'throw',1:'catch'},shot:{0:'boot'},block:{0:'pads'}},
    // from: a line that starts at a player with this role sounds different (the center's snap is no throw).
    from:{C:{pass:{1:'catch'}}}},
  // Any sport without its own entry yet: whistle, passes and shots.
  generic:{lead:0.75,start:'peaTrill',end:'twoTweets',loop:'refTweet',save:['gloveS'],net:'swish',post:'postS',
    lines:{pass:{0:'kickSoft',1:'trap'},shot:{0:'kick',1:'@net'},carry:{every:[0.5,'touch']}}}};
const SND_PACK=SOUND_PACKS[SPORT.id]||SOUND_PACKS.generic;

// Which group each sound is in, for the Settings check boxes.
const SND_GROUPS={whistle:['refTweet','longBlast','twoTweets','peaTrill'],voice:['hut'],
  ball:['pass','passHard','saucer','saucerLand','receive','tick','boards','wrist','snap','slap','oneTimer','kickSoft','trap','kick','touch','throw','catch','boot'],
  goal:['goal','stickSave','pad','glove','blockerKick','boardBang','post','gloveS','swish','postS'],
  move:['stride','crossover','back','stop','glide','pads']};
const SND_CAT={}; for(const [c,a] of Object.entries(SND_GROUPS)) for(const n of a) SND_CAT[n]=c;
const SND_HOCKEY=SPORT.id==='hockey';
const SND_CAT_NAMES={whistle:'Whistles',voice:'Snap count (“Set… hut!”)',ball:SND_HOCKEY?'Puck: passes, shots, stickhandling':'Ball: passes, shots, touches',
  goal:SND_HOCKEY?'Goalie saves, goals, posts, boards':'Saves, net and post',move:SND_HOCKEY?'Skates: strides, crossovers, stops':'Contact: pads'};
function sndPackCats(){ const s=new Set(['whistle']); if(SND_PACK.start==='hut') s.add('voice');
  for(const m of Object.values(SND_PACK.lines)){ if(m.stride) s.add('move'); for(const [k,v] of Object.entries(m)){ if(k==='stride') continue; const n=k==='every'?v[1]:v; s.add(n[0]==='@'?(n==='@net'||n==='@deflect'||n==='@after'?'goal':n==='@end'?'move':'ball'):SND_CAT[n]); } }
  return ['whistle','voice','ball','goal','move'].filter(c=>s.has(c)); }

/* ---------------- settings ---------------- */
export const soundOn=()=>!!G.settings.sound;
const sndVol=()=>{ const v=+G.settings.soundVol; return G.settings.soundVol!=null&&isFinite(v)?Math.max(0,Math.min(1,v)):0.7; };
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
export function sndUnlock(){ if(!soundOn()) return; sndSession(true); const c=sndAudio(); if(!c) return;
  if(!sndPrimed){ sndPrimed=true; try{ const b=c.createBuffer(1,1,22050), s=c.createBufferSource(); s.buffer=b; s.connect(c.destination); s.start(0); }catch(e){}
    try{ if(window.speechSynthesis&&SND_PACK.start==='hut'){ const u=new SpeechSynthesisUtterance(' '); u.volume=0; speechSynthesis.speak(u); } }catch(e){} } }
for(const ev of ['pointerup','touchend','keydown']) document.addEventListener(ev,sndUnlock,true);

// Building blocks. t: when (AudioContext time), g: loudness 0..1.
function sndEnv(t,g,a,dur,curve){ const n=sndCtx.createGain(); n.gain.setValueAtTime(0.0001,t); n.gain.linearRampToValueAtTime(g,t+a); n.gain.setTargetAtTime(0.0001,t+a,dur/curve); n.connect(sndMaster); return n; }
function sndNoise(t,dur,{type='bandpass',f=1000,q=1,g=0.5,a=0.003,f2=null,curve=5}={}){
  const s=sndCtx.createBufferSource(); s.buffer=sndNoiseBuf; s.loop=true; const fl=sndCtx.createBiquadFilter(); fl.type=type; fl.frequency.setValueAtTime(f,t); fl.Q.value=q;
  if(f2) fl.frequency.exponentialRampToValueAtTime(f2,t+dur); s.connect(fl); fl.connect(sndEnv(t,g,a,dur,curve)); s.start(t,Math.random()*0.5); s.stop(t+dur*1.3+0.02); }
function sndTone(t,dur,{f=440,f2=null,type='sine',g=0.4,a=0.002,curve=4}={}){
  const o=sndCtx.createOscillator(); o.type=type; o.frequency.setValueAtTime(f,t); if(f2) o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  o.connect(sndEnv(t,g,a,dur,curve)); o.start(t); o.stop(t+dur+0.3); }
// A held tone with a flat top (whistles, the horn). lfo: warble rate and depth in Hz (a pea whistle).
function sndHeld(t,dur,f,g,{type='sine',lfo=0,depth=0,lp=6000}={}){
  const o=sndCtx.createOscillator(), e=sndCtx.createGain(), fl=sndCtx.createBiquadFilter(); o.type=type; o.frequency.value=f; fl.type='lowpass'; fl.frequency.value=lp;
  o.connect(fl); fl.connect(e); e.connect(sndMaster);
  e.gain.setValueAtTime(0.0001,t); e.gain.linearRampToValueAtTime(g,t+0.02); e.gain.setValueAtTime(g,t+Math.max(0.03,dur-0.05)); e.gain.linearRampToValueAtTime(0.0001,t+dur);
  if(lfo){ const l=sndCtx.createOscillator(), d=sndCtx.createGain(); l.frequency.value=lfo; d.gain.value=depth; l.connect(d); d.connect(o.frequency); l.start(t); l.stop(t+dur+0.05); }
  o.start(t); o.stop(t+dur+0.05); }
// A referee's pealess whistle: two close tones that beat against each other, plus breath.
function sndRef(t,dur,g=0.26){ sndHeld(t,dur,2700,g); sndHeld(t,dur,3180,g*0.8); sndHeld(t,dur,5400,g*0.12); sndNoise(t,dur,{f:2900,q:3,g:g*0.2,a:0.02,curve:1.2}); }
// A pea whistle: one tone warbled fast by the rolling pea, a little overtone and breath.
function sndPea(t,dur,g=0.3){ sndHeld(t,dur,2850,g,{lfo:34,depth:170}); sndHeld(t,dur,5700,g*0.12,{lfo:34,depth:340}); sndNoise(t,dur,{f:3000,q:6,g:g*0.18,a:0.02,curve:1.2}); }

// The sounds. Each plays at AudioContext time t. Hockey's follow the list of 22 Kurt picked from.
export const SOUNDS={
  // whistles (1-4)
  refTweet:t=>sndRef(t,0.3),
  longBlast:t=>sndRef(t,1.1,0.3),
  twoTweets:t=>{ sndRef(t,0.14); sndRef(t+0.22,0.14); },
  peaTrill:t=>sndPea(t,0.6),
  // passes (5-8): stick on puck, a dry wooden tock, then the puck sliding away
  pass:t=>{ sndNoise(t,0.025,{f:2600,q:3,g:0.5}); sndTone(t,0.05,{f:820,f2:600,g:0.32}); sndNoise(t+0.01,0.22,{type:'lowpass',f:900,g:0.05,a:0.02,curve:2}); },
  passHard:t=>{ sndNoise(t,0.03,{f:3200,q:1.5,g:0.8}); sndTone(t,0.06,{f:950,f2:620,g:0.45}); sndTone(t,0.05,{f:230,f2:110,g:0.3}); sndNoise(t+0.01,0.3,{type:'lowpass',f:1100,g:0.08,a:0.02,curve:2}); },
  saucer:t=>{ sndNoise(t,0.02,{f:2400,q:3,g:0.35}); sndTone(t,0.04,{f:700,f2:520,g:0.22}); sndNoise(t+0.03,0.32,{f:700,f2:2200,q:1.5,g:0.1,a:0.08,curve:2}); },
  saucerLand:t=>{ sndNoise(t,0.04,{type:'lowpass',f:1600,g:0.35}); sndTone(t,0.06,{f:300,f2:150,g:0.3}); sndNoise(t+0.02,0.2,{type:'lowpass',f:800,g:0.05,curve:2}); },
  receive:t=>{ sndNoise(t,0.02,{f:2100,q:3,g:0.3}); sndTone(t,0.04,{f:650,f2:480,g:0.25}); },
  tick:t=>{ sndNoise(t,0.012,{f:3000,q:4,g:0.16}); sndTone(t,0.025,{f:1100,g:0.08}); },
  boards:t=>{ sndTone(t,0.18,{f:95,f2:60,g:0.5}); sndNoise(t,0.12,{type:'lowpass',f:500,g:0.35}); sndNoise(t,0.3,{f:180,q:3,g:0.12,curve:2}); },
  // skating (9-12)
  stride:t=>sndNoise(t,0.17,{f:4300,q:1.5,g:0.055,a:0.045,f2:3400,curve:3}),
  crossover:t=>{ sndNoise(t,0.1,{f:5000,q:1.8,g:0.06,a:0.02,f2:4000,curve:3}); sndNoise(t+0.07,0.06,{f:3600,q:2,g:0.03,curve:3}); },
  back:t=>sndNoise(t,0.22,{f:3600,q:1.2,g:0.045,a:0.08,f2:4400,curve:3}),
  stop:t=>{ sndNoise(t,0.34,{f:3800,q:0.8,g:0.17,a:0.02,curve:3}); sndNoise(t,0.12,{type:'lowpass',f:700,g:0.08}); },
  glide:t=>sndNoise(t,0.7,{f:6000,q:0.7,g:0.03,a:0.12,curve:2}),
  // shots (13-17)
  wrist:t=>{ sndNoise(t,0.06,{f:900,f2:2600,q:1.2,g:0.12,a:0.02,curve:3}); sndNoise(t+0.05,0.025,{f:2600,q:2,g:0.5}); sndTone(t+0.05,0.05,{f:760,f2:520,g:0.3}); },
  snap:t=>{ sndNoise(t,0.035,{f:2800,q:0.8,g:0.65,a:0.001}); sndTone(t,0.06,{f:260,f2:90,g:0.42}); sndTone(t,0.04,{f:1100,f2:800,g:0.18,type:'triangle'}); },
  // slap shot: the wind-up whoosh, then the blade cracking the ice and puck, and the stick flexing
  slap:t=>{ sndNoise(t,0.22,{f:500,f2:2400,q:1.3,g:0.13,a:0.12,curve:2}); const c=t+0.22;
    sndNoise(c,0.05,{f:2600,q:0.6,g:0.85,a:0.001}); sndTone(c,0.09,{f:210,f2:70,g:0.6}); sndTone(c+0.004,0.06,{f:1250,f2:900,g:0.2,type:'triangle'}); sndTone(c+0.01,0.18,{f:150,f2:120,g:0.12,type:'triangle'}); },
  oneTimer:t=>{ sndNoise(t,0.05,{f:2600,q:0.6,g:0.85,a:0.001}); sndTone(t,0.09,{f:220,f2:70,g:0.6}); sndTone(t+0.004,0.06,{f:1300,f2:900,g:0.2,type:'triangle'}); },
  // goal: the twine ripples, then the horn
  goal:t=>{ sndNoise(t,0.45,{f:1400,q:1.2,g:0.25,a:0.01,curve:2.5}); sndNoise(t,0.08,{type:'lowpass',f:400,g:0.3});
    const h=t+0.35; sndHeld(h,1.2,185,0.16,{type:'sawtooth',lp:1400}); sndHeld(h,1.2,233,0.13,{type:'sawtooth',lp:1400}); sndHeld(h,1.2,277,0.1,{type:'sawtooth',lp:1400}); },
  // goalie (18-22)
  stickSave:t=>{ sndTone(t,0.07,{f:1150,f2:980,g:0.3,type:'triangle'}); sndTone(t,0.07,{f:1720,g:0.15}); sndNoise(t,0.03,{f:2400,q:2,g:0.45}); sndNoise(t+0.03,0.35,{type:'lowpass',f:900,g:0.06,a:0.03,curve:2}); },
  pad:t=>{ sndTone(t,0.14,{f:130,f2:55,g:0.6}); sndNoise(t,0.1,{type:'lowpass',f:700,g:0.45}); },
  glove:t=>{ sndNoise(t,0.04,{f:1500,q:1,g:0.6}); sndTone(t,0.07,{f:220,f2:120,g:0.4}); },
  blockerKick:t=>{ sndTone(t,0.1,{f:160,f2:70,g:0.5}); sndNoise(t,0.07,{type:'lowpass',f:900,g:0.4}); SOUNDS.boardBang(t+0.45); },
  boardBang:t=>{ sndTone(t,0.26,{f:85,f2:45,g:0.8}); sndNoise(t,0.2,{type:'lowpass',f:450,g:0.5}); sndNoise(t+0.01,0.5,{f:2200,q:2,g:0.06,curve:2}); sndNoise(t,0.4,{f:170,q:3,g:0.16,curve:2}); },
  post:t=>{ [[880,0.25],[2010,0.14],[3240,0.08],[4430,0.05]].forEach(([f,g])=>sndTone(t,0.9,{f,g,curve:3})); sndNoise(t,0.01,{type:'highpass',f:3000,g:0.4}); SOUNDS.boards(t+0.4); },
  // soccer: foot on ball, ball into the net
  kickSoft:t=>{ sndTone(t,0.08,{f:150,f2:60,g:0.5}); sndNoise(t,0.012,{type:'lowpass',f:2500,g:0.35}); },
  kick:t=>{ sndTone(t,0.12,{f:170,f2:50,g:0.8}); sndNoise(t,0.02,{type:'lowpass',f:3000,g:0.6}); },
  trap:t=>{ sndTone(t,0.06,{f:110,f2:70,g:0.35}); sndNoise(t,0.03,{type:'lowpass',f:900,g:0.15}); },
  touch:t=>sndTone(t,0.045,{f:130,f2:80,g:0.2}),
  gloveS:t=>{ sndNoise(t,0.05,{f:1300,q:1,g:0.55}); sndTone(t,0.08,{f:180,f2:90,g:0.35}); },
  swish:t=>sndNoise(t,0.45,{f:2600,q:0.9,f2:900,g:0.3,a:0.02,curve:3}),
  postS:t=>[[620,0.3],[1490,0.16],[2700,0.08]].forEach(([f,g])=>sndTone(t,0.6,{f,g,curve:3})),
  // football: the throw spinning away, the catch, a boot, pads popping
  throw:t=>{ sndNoise(t,0.28,{f:500,f2:1600,q:2,g:0.12,a:0.05,curve:2}); sndTone(t,0.05,{f:180,f2:90,g:0.25}); },
  catch:t=>{ sndTone(t,0.07,{f:240,f2:95,g:0.5}); sndNoise(t,0.025,{f:1100,q:1.5,g:0.35}); },
  boot:t=>{ sndTone(t,0.14,{f:150,f2:45,g:0.85}); sndNoise(t,0.03,{type:'lowpass',f:2600,g:0.65}); },
  pads:t=>{ sndNoise(t,0.05,{f:1300,q:0.9,g:0.6}); sndTone(t,0.1,{f:95,f2:55,g:0.5}); sndNoise(t+0.008,0.02,{f:2600,q:3,g:0.25}); },
  hut:()=>{}, // spoken, see sndSayHut()
};
// How far before the line starts a sound begins (the slap shot's wind-up), so the crack lands on time.
const SND_PRE={slap:0.22};
// "Set… hut!": spoken by the device's own voice, so it is never recorded into a video.
function sndSayHut(){ try{ if(!window.speechSynthesis) return; speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance('Set. Hut!'); u.rate=1.15; u.pitch=0.8; u.volume=sndVol(); speechSynthesis.speak(u); }catch(e){} }

const sndLastAt={};
export function sndPlay(name,when=0){ if(!sndOn(name)) return; const c=sndAudio(); if(!c||!SOUNDS[name]) return;
  if(name==='hut') return sndSayHut();
  const w=performance.now()/1000; if(sndLastAt[name]&&w-sndLastAt[name]<0.06&&!when) return; sndLastAt[name]=w; // many players at once: one tap, not ten
  try{ SOUNDS[name](c.currentTime+0.005+when); }catch(e){} }

/* ---------------- picking the right sound from the drill ---------------- */
const sndGoalie=o=>o&&o.type==='player'&&/^(G|GK)$/.test(o.role||'');
const sndHash=s=>[...String(s||'')].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
// The nets a pack draws on its own (hockey's two), plus any the coach placed.
const sndNets=()=>(G.drill.nets!==false&&SND_PACK.goals||[]).concat(G.drill.objects.filter(o=>o.type==='net').map(o=>({x:o.x,y:o.y,rot:o.rot||0,hw:3})));
const sndNearBoards=p=>{ const W=AI_PACK.w, H=AI_PACK.h, m=5; return p.x<m||p.y<m||p.x>W-m||p.y>H-m; };
const sndDistSeg=(p,a,b)=>{ const dx=b.x-a.x, dy=b.y-a.y, L=dx*dx+dy*dy||1, u=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/L)); return Math.hypot(a.x+u*dx-p.x,a.y+u*dy-p.y); };
// A pass is a saucer when another player stands across its path (not near either end).
function sndSaucer(tr,pos){ const a=tr.l.points[0], b=tr.l.points[tr.l.points.length-1], L=Math.hypot(b.x-a.x,b.y-a.y); if(L<15) return false;
  return G.drill.objects.some(o=>{ if(o.type!=='player'||o.id===tr.actor) return false; const p=pos[o.id]||o; return Math.hypot(p.x-a.x,p.y-a.y)>6&&Math.hypot(p.x-b.x,p.y-b.y)>6&&sndDistSeg(p,a,b)<3.5; }); }
// What a shot ends at: a goalie close by makes a save (kind picked by the line, so a drill always
// sounds the same); a shot right at a post rings it first. Otherwise it is a goal.
function sndAtNet(tr,pos,e){
  for(const n of sndNets()){ const along=Math.abs((n.rot%180)?e.x-n.x:e.y-n.y), across=Math.abs((n.rot%180)?e.y-n.y:e.x-n.x); if(across<4&&Math.abs(along-n.hw)<0.8) return SND_PACK.post; }
  for(const o of G.drill.objects){ if(!sndGoalie(o)) continue; const p=pos[o.id]||o; if(Math.hypot(p.x-e.x,p.y-e.y)<9){ const sv=SND_PACK.save; return sv.length?sv[sndHash(tr.l.id)%sv.length]:SND_PACK.net; } }
  return SND_PACK.net; }
function sndPick(name,tr,st,endP){
  if(name==='@whistle') return G.settings.soundWhistle==='pea'?'peaTrill':'refTweet';
  if(!name||name[0]!=='@') return name;
  const len=tr.S.len, pts=tr.S.pts, end=pts[pts.length-1];
  switch(name){
    case '@pass': return sndSaucer(tr,st.startPos)?'saucer':len>60?'passHard':'pass';
    case '@recv': return sndSaucer(tr,st.startPos)?'saucerLand':'receive';
    case '@shot': return len<25?'wrist':len<45?'snap':'slap';
    case '@net': return sndAtNet(tr,endP,end);
    // a rebound hits the goalie at its bend: stick, pad or glove; where it ends says what comes next
    case '@deflect': return ['stickSave','pad','glove'][sndHash(tr.l.id)%3];
    case '@after': return sndNearBoards(end)?'boardBang':'receive';
    case '@end': return tr.l.stop?'stop':len>25?'glide':null;
  }
  return null; }
// Skating strides along a line: steady strides on the straight, quicker crossovers through a turn.
function sndStrides(tr,out,kind){ const d0=tr.delay||0, mv=tr.move||tr.dur, S=tr.S, n=S.pts.length; if(S.len<4) return;
  const hd=i=>{ const a=S.pts[Math.max(0,i-3)], b=S.pts[Math.min(n-1,i+3)]; return Math.atan2(b.y-a.y,b.x-a.x); };
  let x=0.12;
  while(x<mv-0.15){ const i=Math.min(n-1,Math.round((x/mv)*(n-1))), j=Math.min(n-1,i+15); let dh=Math.abs(hd(j)-hd(i)); if(dh>Math.PI) dh=2*Math.PI-dh;
    // kind 1: pick by the turn; a sound name ('back' for backward skating, or the coach's 🟣 Pro pick) is used for every stride.
    const nm=typeof kind==='string'?kind:dh>0.3?'crossover':'stride'; out.push({t:d0+x,name:nm}); x+=nm==='back'?0.5:nm==='crossover'?0.27:nm==='stride'?0.42:0.45; } }
// The role of the player a line starts at, for SND_PACK.from.
function sndFromRole(st,tr){ const f=SND_PACK.from; if(!f) return null; const p0=tr.l.points[0];
  for(const o of G.drill.objects){ if(o.type!=='player'||!f[o.role]) continue; const q=st.startPos[o.id]||o; if(Math.hypot(q.x-p0.x,q.y-p0.y)<3) return f[o.role][tr.l.kind]||null; } return null; }
const SND_READY=.13; // how far into a Faceoff line the whistle is at the official's lips (faceoff3d.js foBlow)
// The moments in one step that make a sound: [{t, name}] in step time, sorted. Names are final.
export function stepEvents(steps,si){
  const st=steps[si]; if(st._snd) return st._snd; const out=[];
  let endP=steps[si+1]&&steps[si+1].startPos; if(!endP){ endP={...st.startPos}; for(const tr of st.tracks) if(tr.actor){ const e=tr.S.pts[tr.S.pts.length-1]; endP[tr.actor]={x:e.x,y:e.y}; } }
  const add=(t,n)=>{ if(n) out.push({t:t-(SND_PRE[n]||0),name:n}); };
  for(const tr of st.tracks){ if((KIND[tr.l.kind]||{}).hold) add((tr.delay||0)+(tr.move||tr.dur)*SND_READY,'refTweet'); // the official's whistle before every puck drop
    let m=sndFromRole(st,tr)||SND_PACK.lines[tr.l.kind]; if(!m) continue; const d0=tr.delay||0, mv=tr.move||tr.dur;
    // 🟣 Pro: the coach picked this line's sound by hand (l.snd[0] start or strides, l.snd[1] end; '-' is no sound).
    const own=tr.l.snd||{}; if(own[0]!=null||own[1]!=null){ m={...m}; for(const k of [0,1]) if(own[k]!=null){ if(k===0&&m.stride&&!m[0]) m.stride=own[0]==='-'?0:own[0]; else m[k]=own[k]==='-'?null:own[k]; } }
    if(m.mid&&tr.l.points.length>2){ const b=tr.l.points[1]; let bi=0, bd=1e9; tr.S.pts.forEach((q,i)=>{ const dd=Math.hypot(q.x-b.x,q.y-b.y); if(dd<bd){ bd=dd; bi=i; } });
      add(d0+mv*(tr.S.cum[bi]/(tr.S.len||1)),sndPick(m.mid,tr,st,endP)); }
    if(m[0]) add(d0,sndPick(m[0],tr,st,endP));
    if(m[1]) add(d0+mv,sndPick(m[1],tr,st,endP));
    if(m.every){ const [ev,nm]=m.every; for(let x=d0+ev*0.5;x<d0+mv-0.05;x+=ev) add(x,nm); }
    if(m.stride&&tr.actor) sndStrides(tr,out,m.stride); }
  out.sort((a,b)=>a.t-b.t); st._snd=out; return out; }

/* ---------------- following the animation ---------------- */
let sndLast=null;
function sndFire(steps,si,from,to){ for(const ev of stepEvents(steps,si)) if(ev.t>from&&ev.t<=to) sndPlay(ev.name); }
// A drill that starts with a faceoff starts with the official's own whistle, so it has no start whistle as well.
const sndDrop=()=>!!G.drill&&G.drill.lines.some(l=>l.step===1&&(KIND[l.kind]||{}).hold);
const sndStart=()=>sndDrop()?null:sndPick(SND_PACK.start);
function sndOnFrame(){
  const A=G.A; if(!A){ sndLast=null; return; }
  if(!soundOn()||G.sndQuiet){ sndLast={A,si:A.si,t:A.t,done:A.done}; return; }
  const fresh=!sndLast||sndLast.A!==A, wrap=!fresh&&A.si<sndLast.si;
  if(fresh||wrap||(A.si===sndLast.si&&A.t<sndLast.t-1e-6)){ // a new run, ⟲ Loop starting over, or ⏮ / ◀︎
    if(A.playing&&A.si===0&&A.t<=0) sndPlay(wrap&&G.loop&&!sndDrop()?SND_PACK.loop:sndStart());
    sndLast={A,si:A.si,t:fresh&&A.t>=0?A.t-1e-6:A.t,done:A.done}; if(!fresh||A.t<0) return; }
  for(let s=sndLast.si;s<=A.si;s++){ const st=A.steps[s]; if(!st) break; sndFire(A.steps,s,s===sndLast.si?sndLast.t:-1e9,s===A.si?A.t:st.dur+1); }
  if(A.done&&!sndLast.done) sndPlay(SND_PACK.end);
  sndLast={A,si:A.si,t:A.t,done:A.done}; }
G.hooks.frame.push(sndOnFrame);
// Lead-in: the whistle (or "Set… hut!") sounds before the first step moves.
G.hooks.lead=()=>soundOn()&&sndStart()&&sndOn(sndStart())?SND_PACK.lead:0;

/* ---------------- 🎬 video: the same sounds, recorded with the picture ---------------- */
// video.js and view3d.js give us their timeline (step i runs from bounds[i].start for steps[i].dur,
// in video seconds) and the speed; we schedule every sound on the clock and return an audio track.
G.hooks.videoAudio=(steps,bounds,lead,total,speed)=>{
  if(!soundOn()) return null; const c=sndAudio(); if(!c||!c.createMediaStreamDestination) return null;
  sndRecDest=c.createMediaStreamDestination(); sndMaster._comp.connect(sndRecDest);
  // The video's sounds go through their own gain, so Cancel can silence the ones still to come.
  const keep=sndMaster, bus=c.createGain(); bus.connect(keep); bus._comp=keep._comp; sndMaster=bus;
  const t0=0.15, sp=speed||1;
  const at=(vt,name)=>{ if(!name||!sndOn(name)||name==='hut') return; try{ SOUNDS[name](c.currentTime+t0+Math.max(0,vt)/sp); }catch(e){} };
  at(lead-0.65,sndStart());
  bounds.forEach((b,i)=>{ for(const ev of stepEvents(steps,i)) at(b.start+ev.t,ev.name); });
  at(bounds[bounds.length-1].end+0.2,SND_PACK.end);
  sndMaster=keep; const dest=sndRecDest, tr=dest.stream.getAudioTracks()[0];
  return {track:tr,stop:()=>{ try{ bus.disconnect(); keep._comp.disconnect(dest); }catch(e){} sndRecDest=null; }}; };

/* ---------------- 🔊 on the play bar ---------------- */
const sndCss=document.createElement('style'); sndCss.textContent=`
#btnSound{min-width:44px}#btnSound .lb{margin-left:3px}
@media (max-width:520px){#btnSound .lb{display:none}}
.sndrow{display:flex;align-items:center;gap:10px;margin:8px 0}.sndrow input[type=range]{flex:1;min-width:0}
.sndcats label{display:flex;gap:8px;align-items:center;font-size:14px;margin:6px 0}
.sndboard{list-style:none;margin:6px 0;padding:0;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden}
.sndboard li{display:flex;align-items:center;gap:8px;padding:2px 8px 2px 4px;border-top:1px solid #eef2f7;font-size:14px}.sndboard li:first-child{border-top:0}
.sndboard li.on{background:#e0f2fe}.sndboard button{border:0;background:none;min-width:40px;height:40px;font-size:16px;border-radius:8px}
.sndboard b{color:#64748b;font-weight:600;min-width:22px;text-align:right}
.sndln{display:flex;align-items:center;gap:4px;flex:0 0 auto}.sndln select{height:34px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;font-size:13px;max-width:170px}`;
document.head.appendChild(sndCss);
function sndRenderBtn(){ const b=$('#btnSound'); if(!b) return; const on=soundOn(); b.classList.toggle('on',on); b.setAttribute('aria-pressed',String(on));
  b.innerHTML=`${on?'🔊':'🔇'}<span class="lb">Sound</span>`; b.title=on?'Sounds on: tap to mute':'Sounds off: tap to hear the drill'; }
(()=>{ const bar=$('#animBar'), ref=$('#stepLbl'); if(!bar||$('#btnSound')) return;
  const b=document.createElement('button'); b.className='ab'; b.id='btnSound'; b.dataset.act='soundTog'; b.setAttribute('aria-label','Drill sounds');
  if(ref) bar.insertBefore(b,ref); else bar.appendChild(b); sndRenderBtn(); })();
ACT.soundTog=()=>{ G.settings.sound=!soundOn(); saveSettings(); sndSession(soundOn()); sndRenderBtn(); sndSyncPane();
  if(soundOn()){ sndUnlock(); const s=sndStart(); sndPlay(!s||s==='hut'?'refTweet':s); toast(`🔊 Sounds on${/iPhone|iPad/.test(navigator.userAgent)?'. No sound? Turn the volume up':''}. Volume and which sounds: ⚙︎ Settings → Playback`); }
  else { try{ speechSynthesis.cancel(); }catch(e){} toast('🔇 Sounds off'); } };

// The sound board: every sound this sport makes, one ▶︎ each, and ▶︎ Hear them all.
const SND_LABEL={peaTrill:'Whistle',twoTweets:'Two quick tweets',refTweet:'Short whistle',longBlast:'Long whistle',hut:'“Set… hut!”',kickSoft:'Pass (kick)',trap:'Trap',kick:'Shot (kick)',touch:'Dribble touch',
  gloveS:'Keeper’s gloves',swish:'Into the net',postS:'Off the post',throw:'Throw',catch:'Catch',boot:'Kick',pads:'Pads (block)'};
function sndDemo(){ if(SND_PACK.demo) return SND_PACK.demo; const seen=new Set(), d=[];
  const push=n=>{ if(!n||n[0]==='@'||seen.has(n)) return; seen.add(n); d.push([SND_LABEL[n]||n,[[n,0]]]); };
  push(SND_PACK.start); for(const m of Object.values(SND_PACK.lines)) for(const [k,v] of Object.entries(m)) if(k!=='stride') push(k==='every'?v[1]:v);
  SND_PACK.save.forEach(push); push(SND_PACK.net); push(SND_PACK.post); push(SND_PACK.end); push(SND_PACK.loop); return d; }
let sndDemoRun=0;
function sndPlayDemo(i){ const it=sndDemo()[i]; if(!it) return 0; const was=G.settings.sound, mute=G.settings.soundMute; G.settings.sound=true; G.settings.soundMute={}; sndUnlock(); let end=0;
  for(const [n,dt] of it[1]){ if(n==='hut'){ sndSayHut(); end=Math.max(end,1.2); continue; } sndPlay(n,dt+0.001); end=Math.max(end,dt+(/Blast|Trill|goal|post|glide|Tweet|blocker/.test(n)?1.1:0.5)); }
  G.settings.sound=was; G.settings.soundMute=mute; document.querySelectorAll('.sndboard li').forEach((li,j)=>li.classList.toggle('on',j===i)); return end; }
ACT.soundOne=b=>{ sndDemoRun++; sndPlayDemo(+b.dataset.v); };
ACT.soundTest=()=>{ const run=++sndDemoRun, n=sndDemo().length; let i=0;
  const next=()=>{ if(run!==sndDemoRun||i>=n||!$('.sndboard')){ document.querySelectorAll('.sndboard li').forEach(li=>li.classList.remove('on')); return; }
    const li=document.querySelectorAll('.sndboard li')[i]; if(li) li.scrollIntoView({block:'nearest'}); const d=sndPlayDemo(i++); setTimeout(next,(d+0.45)*1000); }; next(); };

/* ---------------- Settings → Playback ---------------- */
function sndSyncPane(){ const c=$('#sSnd'); if(c) c.checked=soundOn(); }
G.hooks.settings.push(()=>{
  const p=document.querySelector('.pane[data-tab="play"]'); if(!p||$('#sSnd')) return; const mute=G.settings.soundMute||{};
  p.insertAdjacentHTML('beforeend',`<div data-feat="sound"><h4>🔊 Sounds</h4>
  <label class="chk"><input type="checkbox" id="sSnd"> Play sounds while a drill plays</label>
  <div class="sndrow"><span>🔈</span><input type="range" id="sSndVol" min="0" max="100" step="5" aria-label="Volume"><span>🔊</span></div>
  ${SND_PACK.whistles?`<div class="mgrid" style="grid-template-columns:auto 1fr"><span>Start whistle</span><select id="sSndWh">${SND_PACK.whistles.map(([v,n])=>`<option value="${v}">${esc(n)}</option>`).join('')}</select></div>`:''}
  <div class="sndcats">${sndPackCats().map(c=>`<label><input type="checkbox" data-scat="${c}"${mute[c]?'':' checked'}> ${SND_CAT_NAMES[c]}</label>`).join('')}</div>
  <div class="row" style="justify-content:flex-start;margin-top:4px"><button class="btn" data-act="soundTest">▶︎ Hear them all</button></div>
  <ol class="sndboard">${sndDemo().map(([l],i)=>`<li><button data-act="soundOne" data-v="${i}" aria-label="Play ${esc(l)}">▶︎</button><b>${i+1}</b><span>${esc(l)}</span></li>`).join('')}</ol>
  <p class="note" style="margin-top:4px">Off at first on every device. The 🔊 button on the play bar turns them on and off. Each line picks its own sound${SND_HOCKEY?': a pass over 60 ft is a hard pass, a pass over a player is a saucer, the shot’s distance picks wrist, snap or slap, a goalie where the shot ends makes a save, and a rebound that ends at the boards bangs them':''}. ${SND_PACK.start==='hut'?'“Set… hut!” uses this device’s voice and is left out of 🎬 videos; the other sounds are in videos too.':'Sounds are in 🎬 videos too.'}</p></div>`);
  const v=$('#sSndVol'); v.value=String(Math.round(sndVol()*100)); sndSyncPane();
  $('#sSnd').addEventListener('change',e=>{ if(!!e.target.checked!==soundOn()) ACT.soundTog(); });
  v.addEventListener('input',()=>{ G.settings.soundVol=(+v.value)/100; if(sndMaster) sndMaster.gain.value=sndVol()*0.9; });
  v.addEventListener('change',()=>{ saveSettings(); sndPlayDemo(SND_HOCKEY?4:1); });
  const wh=$('#sSndWh'); if(wh){ wh.value=G.settings.soundWhistle==='pea'?'pea':'tweet'; wh.addEventListener('change',()=>{ G.settings.soundWhistle=wh.value; saveSettings(); sndPlayDemo(wh.value==='pea'?3:0); }); }
  p.querySelectorAll('[data-scat]').forEach(x=>x.addEventListener('change',()=>{ const m={...(G.settings.soundMute||{})}; if(x.checked) delete m[x.dataset.scat]; else m[x.dataset.scat]=true; G.settings.soundMute=m; saveSettings(); }));
});

/* ---------------- 🟣 Pro: a line's own sound ---------------- */
// The selected line's bar gets two pickers: the sound when it starts (or its strides) and when it
// ends. Auto is the pick above; a choice is saved on the line as l.snd = {0: name, 1: name}.
const SND_NAME={receive:'Puck received',saucerLand:'Saucer lands',tick:'Stickhandling',boardBang:'Board bang',back:'Backward C-cuts',stride:'Strides',crossover:'Crossovers',
  boards:'Off the boards',pass:'Tape-to-tape pass',passHard:'Hard pass',saucer:'Saucer pass',stop:'Hockey stop',glide:'Glide',wrist:'Wrist shot',snap:'Snap shot',slap:'Slap shot',oneTimer:'One-timer',
  goal:'Goal + horn',stickSave:'Goalie stick',pad:'Pad save',glove:'Glove save',blockerKick:'Blocker to the boards',post:'Post',...SND_LABEL};
function sndChoices(){ const used=new Set(); for(const [,seq] of sndDemo()) for(const [n] of seq) used.add(n);
  for(const m of Object.values(SND_PACK.lines)) for(const [k,v] of Object.entries(m)){ const n=k==='every'?v[1]:v; if(typeof n==='string'&&n[0]!=='@') used.add(n); }
  if(Object.values(SND_PACK.lines).some(m=>m.stride)) ['stride','crossover','back'].forEach(n=>used.add(n));
  return [...used].filter(n=>SOUNDS[n]&&!['whistle','voice'].includes(SND_CAT[n])); }
G.hooks.lineCtx.push(l=>{ const m=SND_PACK.lines[l.kind]; if(!m) return ''; const own=l.snd||{};
  const has0=!!(m[0]||m.stride), has1=!!(m[1]||m.mid);
  const sel=(k,lab)=>`<select data-act="lnSnd" data-v="${k}" aria-label="${lab} sound" title="${lab} sound (🟣 Pro). Auto picks it from the drill.">`+
    `<option value="">${lab}: Auto</option><option value="-"${own[k]==='-'?' selected':''}>${lab}: None</option>`+
    sndChoices().map(n=>`<option value="${n}"${own[k]===n?' selected':''}>${esc(SND_NAME[n]||n)}</option>`).join('')+`</select>`;
  return `<span data-feat="soundline" class="sndln"><b>🔊 Sound</b>${has0?sel(0,m.stride&&!m[0]?'Strides':'Start'):''}${has1?sel(1,'End'):''}</span>`; });
document.addEventListener('change',e=>{ const t=e.target; if(!t.matches||!t.matches('select[data-act=lnSnd]')) return; const sel=getSel(), l=sel&&sel.kind==='line'?sel.l:null; if(!l) return;
  pushUndo(); const own={...(l.snd||{})}; if(t.value) own[t.dataset.v]=t.value; else delete own[t.dataset.v]; if(Object.keys(own).length) l.snd=own; else delete l.snd;
  if(t.value&&t.value!=='-'){ const was=G.settings.sound, mute=G.settings.soundMute; G.settings.sound=true; G.settings.soundMute={}; sndUnlock(); sndPlay(t.value,0.001); G.settings.sound=was; G.settings.soundMute=mute; }
  commit(); });
