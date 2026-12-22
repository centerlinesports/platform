// New drill sounds for Kurt to hear before they go in the planners. Same building blocks and same
// shape as SOUNDS in shared/planner/sound.js (each entry plays at AudioContext time t), so an
// approved sound moves across as it is. Nothing here is imported by a planner yet.

// A little random change, so repeated sounds (dribbles, footsteps) don't come out machine-stamped.
const sndVary=(a=0.05)=>1+(Math.random()*2-1)*a;
// Something struck that rings: [frequency, loudness, seconds] for each tone it rings at.
function sndModes(t,list,type='sine'){ for(const [f,g,d] of list) sndTone(t,d,{f,g,type,a:0.001,curve:5}); }
// Dirt, sand, grass and mesh: n tiny scrapes scattered over dur.
function sndGrit(t,dur,n,{f=2500,g=0.15,q=1.2,spread=0.5,len=0.02}={}){
  for(let i=0;i<n;i++) sndNoise(t+dur*(i+Math.random())/n,len*sndVary(0.4),{f:f*sndVary(spread),q,g:g*(0.4+Math.random()*0.6),a:0.002}); }
// Indoor sports: the same sound with the gym ringing behind it. The echo is made once per context.
const sndRooms=new WeakMap();
function sndGym(t,wet,play){
  const c=sndCtx, keep=sndMaster, bus=c.createGain(), send=c.createGain(); let ir=sndRooms.get(c);
  if(!ir){ const n=Math.floor(c.sampleRate*0.9); ir=c.createBuffer(1,n,c.sampleRate); const d=ir.getChannelData(0); let lp=0;
    for(let i=0;i<n;i++){ const x=i/c.sampleRate, k=0.55*Math.exp(-x*2.2); lp+=(1-k)*((Math.random()*2-1)-lp); d[i]=x<0.012?0:lp*Math.exp(-x*6.5); }
    sndRooms.set(c,ir); }
  const cv=c.createConvolver(); cv.buffer=ir; send.gain.value=wet; bus.connect(keep); bus.connect(send); send.connect(cv); cv.connect(keep);
  bus._comp=keep._comp; sndMaster=bus; try{ play(t); }finally{ sndMaster=keep; } }
// Rubber sole on a wood floor: it sticks and slips fast, which gives a buzzy chirp that bends.
function sndSqueak(t,dur,f,f2,g){
  const c=sndCtx, o=c.createOscillator(), l=c.createOscillator(), d=c.createGain(), b=c.createBiquadFilter(), e=c.createGain(); f*=sndVary(0.06); f2*=sndVary(0.06);
  o.type='sawtooth'; o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(f2,t+dur*0.35); o.frequency.exponentialRampToValueAtTime(f*0.93,t+dur);
  l.type='triangle'; l.frequency.value=83; d.gain.value=f*0.035; l.connect(d); d.connect(o.frequency);
  b.type='bandpass'; b.frequency.value=f2*1.15; b.Q.value=1.6; o.connect(b); b.connect(e); e.connect(sndMaster);
  e.gain.setValueAtTime(0.0001,t); e.gain.linearRampToValueAtTime(g,t+0.012); e.gain.setValueAtTime(g*0.85,t+dur*0.6); e.gain.linearRampToValueAtTime(0.0001,t+dur);
  sndNoise(t,dur,{f:f2*2,q:1,g:g*0.18,a:0.01,curve:3}); for(const x of [o,l]){ x.start(t); x.stop(t+dur+0.03); } }

const NEW_SOUNDS={
  /* ---- basketball: everything rings a little in the gym ---- */
  dribble:t=>sndGym(t,0.35,t=>{ const v=sndVary(0.05); sndTone(t,0.13,{f:128*v,f2:72*v,g:0.75}); sndTone(t,0.09,{f:455*v,f2:410*v,g:0.17,curve:5}); sndNoise(t,0.018,{f:1250,q:0.8,g:0.42,a:0.001}); }),
  chestPass:t=>sndGym(t,0.2,t=>{ sndNoise(t,0.03,{f:900,q:1,g:0.544,a:0.002}); sndTone(t,0.05,{f:240,f2:150,g:0.408}); sndNoise(t+0.02,0.24,{f:450,f2:1100,q:1.2,g:0.17,a:0.06,curve:2.5}); }),
  handsCatch:t=>sndGym(t,0.25,t=>{ for(const [d,g] of [[0,1],[0.012,0.8]]){ sndNoise(t+d,0.03,{f:1500*sndVary(0.1),q:0.8,g:0.6*g,a:0.001}); sndTone(t+d,0.06,{f:290,f2:170,g:0.408*g}); } }),
  shotRelease:t=>sndNoise(t,0.14,{f:1800,f2:700,q:1,g:0.18,a:0.03,curve:3}),
  // nylon net: a quick snap of the cords, then they fall back
  swishB:t=>sndGym(t,0.22,t=>{ sndNoise(t,0.2,{f:3300,f2:6200,q:0.8,g:0.688,a:0.035,curve:4}); sndNoise(t+0.09,0.24,{f:4700,f2:2100,q:1,g:0.4,a:0.03,curve:4}); sndGrit(t+0.14,0.2,7,{f:3800,g:0.15,q:2}); }),
  rim:t=>sndGym(t,0.35,t=>{ sndModes(t,[[318,0.34,0.4],[742,0.26,0.32],[1187,0.15,0.24],[2140,0.08,0.14]],'triangle'); sndTone(t,0.07,{f:140,f2:90,g:0.4}); sndNoise(t,0.012,{f:2600,q:1,g:0.4,a:0.001});
    sndGrit(t+0.03,0.16,6,{f:1900,g:0.07,q:5}); }),
  backboard:t=>sndGym(t,0.35,t=>{ sndModes(t,[[96,0.6,0.22],[187,0.3,0.18],[402,0.14,0.12]]); sndNoise(t,0.025,{type:'lowpass',f:1500,g:0.5,a:0.001}); sndGrit(t+0.02,0.14,5,{f:1300,g:0.05,q:6}); }),
  squeak:t=>sndGym(t,0.3,t=>sndSqueak(t,0.13,1500,2150,0.36)),
  squeakStop:t=>sndGym(t,0.3,t=>{ sndSqueak(t,0.1,1750,2350,0.3); sndSqueak(t+0.13,0.2,1300,1850,0.4); sndTone(t+0.13,0.08,{f:110,f2:70,g:0.3}); }),
  buzzer:t=>sndGym(t,0.4,t=>{ for(const [f,g] of [[233,0.15],[236.5,0.13],[311,0.1],[466,0.06]]) sndHeld(t,1.25,f,g,{type:'sawtooth',lp:2600}); }),

  /* ---- lacrosse ---- */
  // the ball rocking in the mesh, and the head knocking softly
  cradle:t=>{ const v=sndVary(0.08); sndNoise(t,0.14,{f:1500*v,f2:2300*v,q:1,g:0.187,a:0.04,curve:3}); sndTone(t+0.07,0.04,{f:520*v,f2:430*v,g:0.272,type:'triangle'}); sndNoise(t+0.07,0.02,{f:2100,q:2,g:0.289}); sndGrit(t+0.02,0.14,4,{f:3000,g:0.119,q:3}); },
  passL:t=>{ sndNoise(t,0.2,{f:480,f2:2100,q:1.4,g:0.32,a:0.12,curve:3}); sndNoise(t+0.13,0.03,{f:2500,q:1.5,g:0.672,a:0.001}); sndTone(t+0.13,0.06,{f:640,f2:430,g:0.384,type:'triangle'}); },
  catchL:t=>{ sndTone(t,0.08,{f:330,f2:180,g:0.42}); sndNoise(t,0.035,{f:1500,q:1,g:0.42,a:0.002}); sndGrit(t+0.02,0.09,4,{f:2700,g:0.14,q:3}); },
  shotL:t=>{ sndNoise(t,0.24,{f:400,f2:3400,q:1.2,g:0.4,a:0.17,curve:4}); sndNoise(t+0.18,0.035,{f:2800,q:0.8,g:0.8,a:0.001}); sndTone(t+0.18,0.08,{f:720,f2:380,g:0.4,type:'triangle'}); sndTone(t+0.18,0.07,{f:200,f2:90,g:0.35}); },
  netL:t=>{ sndNoise(t,0.3,{f:1700,f2:800,q:0.9,g:0.5,a:0.008,curve:4}); sndTone(t,0.1,{f:115,f2:65,g:0.45}); sndGrit(t+0.05,0.3,9,{f:2200,g:0.13,q:2}); },
  postL:t=>{ sndModes(t,[[1240,0.4,0.8],[2890,0.2,0.55],[4710,0.09,0.35],[655,0.15,0.4]]); sndNoise(t,0.01,{type:'highpass',f:2500,g:0.5,a:0.001}); },
  saveStickL:t=>{ sndNoise(t,0.03,{f:2000,q:1.2,g:0.6,a:0.001}); sndModes(t,[[910,0.28,0.09],[1730,0.14,0.06]],'triangle'); sndTone(t,0.09,{f:250,f2:140,g:0.4}); sndGrit(t+0.03,0.14,6,{f:2600,g:0.16,q:3}); },
  saveBodyL:t=>{ sndNoise(t,0.03,{f:1000,q:0.7,g:0.45,a:0.001}); sndTone(t,0.15,{f:145,f2:62,g:0.8}); sndNoise(t,0.06,{type:'lowpass',f:850,g:0.6,a:0.002}); },
  scoop:t=>{ sndNoise(t,0.26,{f:2200,f2:3600,q:0.7,g:0.352,a:0.08,curve:3}); sndGrit(t,0.24,10,{f:3200,g:0.24}); sndTone(t+0.22,0.06,{f:430,f2:260,g:0.512,type:'triangle'}); sndGrit(t+0.22,0.16,6,{f:2500,g:0.288,q:3}); },
  // metal shaft on metal shaft, twice
  check:t=>{ for(const [d,g,v] of [[0,1,1],[0.085,0.6,1.07]]){ sndModes(t+d,[[1080*v,0.26*g,0.14],[2340*v,0.22*g,0.11],[3980*v,0.1*g,0.07]]); sndNoise(t+d,0.012,{f:3300,q:0.8,g:0.6*g,a:0.001}); } sndTone(t,0.05,{f:190,f2:110,g:0.25}); },

  /* ---- baseball and softball ---- */
  batWood:t=>{ sndNoise(t,0.022,{f:2300,q:0.5,g:0.95,a:0.0008}); sndModes(t,[[190,0.5,0.09],[590,0.36,0.07],[1310,0.26,0.05],[2250,0.12,0.03]],'triangle'); sndNoise(t+0.16,0.16,{type:'lowpass',f:1300,g:0.06,a:0.01,curve:3}); },
  batMetal:t=>{ sndNoise(t,0.014,{f:3400,q:0.6,g:0.6,a:0.0008}); sndModes(t,[[2180,0.34,0.55],[2215,0.16,0.5],[5320,0.12,0.25],[1690,0.12,0.3],[210,0.4,0.08]]); sndNoise(t+0.16,0.16,{f:2200,q:2,g:0.03,a:0.01,curve:3}); },
  throwB:t=>{ sndNoise(t,0.26,{f:650,f2:2000,q:1.8,g:0.56,a:0.07,curve:3}); sndNoise(t+0.05,0.012,{f:2800,q:2,g:0.392}); },
  // leather pop: a sharp slap, a hollow pocket
  mitt:t=>{ sndNoise(t,0.028,{f:1150,q:0.6,g:0.95,a:0.0008}); sndTone(t,0.075,{f:390,f2:165,g:0.6}); sndTone(t,0.04,{f:820,f2:560,g:0.2,type:'triangle'}); sndNoise(t+0.03,0.12,{type:'lowpass',f:700,g:0.08,curve:3}); },
  // three hops, closer together and quieter, with dirt kicked up at each
  grounder:t=>{ for(const [d,g] of [[0,1],[0.24,0.75],[0.43,0.55],[0.57,0.4]]) sndNoise(t+d,0.03,{f:1500,q:0.7,g:0.45*g,a:0.001}); [[0,1],[0.24,0.75],[0.43,0.55],[0.57,0.4]].forEach(([d,g])=>{ sndTone(t+d,0.06,{f:175*sndVary(),f2:85,g:0.5*g}); sndNoise(t+d,0.04,{type:'lowpass',f:1500,g:0.35*g,a:0.001}); sndGrit(t+d+0.01,0.1,6,{f:2700,g:0.16*g}); }); },
  slide:t=>{ sndTone(t,0.12,{f:120,f2:60,g:0.45}); sndNoise(t,0.62,{f:1500,f2:750,q:0.6,g:0.38,a:0.05,curve:3}); sndGrit(t,0.6,34,{f:2900,g:0.2}); sndTone(t+0.55,0.1,{f:150,f2:75,g:0.55}); sndNoise(t+0.55,0.04,{type:'lowpass',f:1100,g:0.35,a:0.001}); },
  stepDirt:t=>{ sndNoise(t,0.03,{f:1700*sndVary(0.15),q:0.8,g:0.24,a:0.002}); sndTone(t,0.06,{f:115*sndVary(0.1),f2:60,g:0.44}); sndNoise(t,0.05,{f:1200*sndVary(0.15),q:0.7,g:0.176,a:0.004}); sndGrit(t+0.01,0.08,7,{f:3000,g:0.143}); },

  /* ---- volleyball: the ball is light and hollow, so it rings higher than a basketball ---- */
  serveV:t=>sndGym(t,0.35,t=>{ sndNoise(t,0.025,{f:1300,q:0.6,g:0.7,a:0.001}); sndTone(t,0.1,{f:270,f2:150,g:0.6}); sndTone(t,0.08,{f:610,f2:540,g:0.18}); sndNoise(t+0.02,0.22,{f:600,f2:1300,q:1.4,g:0.08,a:0.05,curve:2.5}); }),
  bump:t=>sndGym(t,0.3,t=>{ sndTone(t,0.1,{f:225*sndVary(),f2:135,g:0.6}); sndTone(t,0.07,{f:480,f2:430,g:0.14}); sndNoise(t,0.03,{type:'lowpass',f:1300,g:0.38,a:0.002}); }),
  setV:t=>sndGym(t,0.25,t=>{ for(const d of [0,0.014]){ sndTone(t+d,0.06,{f:330,f2:255,g:0.27}); sndNoise(t+d,0.022,{f:1700,q:1,g:0.18,a:0.003}); } }),
  spike:t=>sndGym(t,0.5,t=>{ sndNoise(t,0.035,{f:1700,q:0.45,g:1,a:0.0008}); sndTone(t,0.13,{f:310,f2:105,g:0.95}); sndTone(t,0.08,{f:690,f2:520,g:0.32}); }),
  blockV:t=>sndGym(t,0.4,t=>{ for(const [d,g] of [[0,1],[0.022,0.75]]){ sndNoise(t+d,0.03,{f:1250,q:0.7,g:0.6*g,a:0.001}); sndTone(t+d,0.1,{f:235,f2:115,g:0.6*g}); } }),
  floorV:t=>sndGym(t,0.5,t=>{ sndTone(t,0.16,{f:135,f2:66,g:0.9}); sndTone(t,0.09,{f:395,f2:350,g:0.2}); sndNoise(t,0.03,{f:1050,q:0.7,g:0.6,a:0.001}); sndTone(t+0.36,0.08,{f:150,f2:90,g:0.25}); sndNoise(t+0.36,0.015,{f:1050,q:1,g:0.12}); }),
  sandV:t=>{ sndNoise(t,0.07,{f:1900,q:0.6,g:0.35,a:0.004}); sndTone(t,0.12,{f:105,f2:48,g:0.75}); sndNoise(t,0.13,{type:'lowpass',f:900,g:0.45,a:0.004}); sndGrit(t+0.03,0.3,20,{f:4200,g:0.12}); },
  netV:t=>sndGym(t,0.2,t=>{ sndTone(t,0.11,{f:165,f2:95,g:0.48}); sndNoise(t,0.26,{f:1400,f2:700,q:0.8,g:0.48,a:0.012,curve:4}); sndGrit(t+0.05,0.28,8,{f:1900,g:0.144,q:2.5}); }),

  /* ---- soccer extras ---- */
  header:t=>{ sndTone(t,0.07,{f:255,f2:150,g:0.55}); sndTone(t,0.05,{f:560,f2:470,g:0.2}); sndNoise(t,0.018,{f:1100,q:1,g:0.35,a:0.001}); },
  // laces: a deep crack, then the ball hissing away
  driven:t=>{ sndTone(t,0.15,{f:215,f2:46,g:1}); sndNoise(t,0.03,{f:1700,q:0.5,g:0.95,a:0.0008}); sndTone(t,0.06,{f:470,f2:300,g:0.25}); sndNoise(t+0.03,0.34,{f:1900,f2:800,q:1,g:0.12,a:0.05,curve:2.5}); },
  sideFoot:t=>{ sndNoise(t,0.022,{f:1000,q:0.8,g:0.32,a:0.001}); sndTone(t,0.07,{f:185,f2:95,g:0.42}); sndNoise(t,0.02,{type:'lowpass',f:1500,g:0.24,a:0.002}); sndNoise(t+0.03,0.2,{f:2600,q:0.8,g:0.03,a:0.04,curve:2.5}); },
  // a crowd: many voices sliding up to "yeah!", a wash of noise, and clapping that thins out
  cheer:t=>{ const c=sndCtx, D=3.1, out=c.createGain(); out.connect(sndMaster);
    out.gain.setValueAtTime(0.0001,t); out.gain.linearRampToValueAtTime(2.4,t+0.35); out.gain.setValueAtTime(2.4,t+1.2); out.gain.exponentialRampToValueAtTime(0.01,t+D);
    const form=[[720,3,1],[1180,4,0.7],[2600,4,0.3]].map(([f,q,g])=>{ const b=c.createBiquadFilter(), e=c.createGain(); b.type='bandpass'; b.frequency.value=f; b.Q.value=q; e.gain.value=g; b.connect(e); e.connect(out); return b; });
    for(let i=0;i<22;i++){ const o=c.createOscillator(), e=c.createGain(), l=c.createOscillator(), d=c.createGain(), f=(i%3?150:290)*(0.8+Math.random()*0.7), s=t+Math.random()*0.35; o.type='sawtooth';
      o.frequency.setValueAtTime(f,s); o.frequency.linearRampToValueAtTime(f*(1.25+Math.random()*0.35),s+0.45); o.frequency.linearRampToValueAtTime(f*0.95,t+D);
      l.frequency.value=4+Math.random()*4; d.gain.value=f*0.03; l.connect(d); d.connect(o.frequency); e.gain.value=0.045; o.connect(e); form.forEach(b=>e.connect(b)); for(const x of [o,l]){ x.start(s); x.stop(t+D); } }
    const keep=sndMaster; sndMaster=out; sndNoise(t,D,{f:1050,q:0.6,g:0.2,a:0.4,curve:1.2}); sndNoise(t,D,{f:2400,q:0.8,g:0.08,a:0.5,curve:1.2});
    for(let i=0;i<60;i++) sndNoise(t+0.3+Math.random()*2.4,0.02,{f:1100+Math.random()*1100,q:1.5,g:0.1+Math.random()*0.12,a:0.001}); sndMaster=keep; },

  /* ---- football extras ---- */
  stepTurf:t=>{ sndNoise(t,0.035,{f:1300*sndVary(0.15),q:0.8,g:0.24,a:0.004}); sndTone(t,0.07,{f:92*sndVary(0.1),f2:52,g:0.5}); sndNoise(t,0.07,{f:2400*sndVary(0.15),q:0.6,g:0.1,a:0.012}); },
  // pads crack, the wind goes out, and two bodies land
  tackle:t=>{ sndNoise(t,0.05,{f:1250,q:0.6,g:0.95,a:0.001}); sndTone(t,0.14,{f:125,f2:50,g:0.9}); sndModes(t,[[720,0.2,0.06],[1480,0.12,0.05]],'triangle'); sndNoise(t+0.05,0.2,{type:'lowpass',f:700,g:0.14,a:0.04,curve:3});
    sndTone(t+0.27,0.17,{f:82,f2:42,g:0.8}); sndNoise(t+0.27,0.11,{type:'lowpass',f:600,g:0.45,a:0.004}); sndGrit(t+0.28,0.2,8,{f:2200,g:0.08}); },
  doink:t=>{ sndModes(t,[[268,0.55,0.75],[541,0.26,0.6],[1105,0.14,0.4],[1930,0.06,0.25]]); sndTone(t,0.08,{f:150,f2:80,g:0.45}); sndNoise(t,0.015,{f:1500,q:0.8,g:0.4,a:0.001}); },
};
Object.assign(SOUNDS,NEW_SOUNDS);

// The page's list. pads: [id, name, when it would play, [[sound, delay]…]] ; drill: a short drill, in order.
// A sound that starts with "say:" is spoken by the device's own voice.
const loop=(n,gap,k,from=0)=>Array.from({length:k},(_,i)=>[n,from+i*gap]);
const SPORTS=[
 {id:'basketball',name:'Basketball',drillName:'Give and go',pads:[
  ['dribble','Dribble on hardwood','While a Dribble line moves',loop('dribble',0.42,4)],
  ['chest','Chest pass and catch','Start and end of a Pass',[['chestPass',0],['handsCatch',0.36]]],
  ['bounce','Bounce pass','A bounce pass: push, floor, hands',[['chestPass',0],['dribble',0.26],['handsCatch',0.52]]],
  ['swish','Swish','A made Shot',[['shotRelease',0],['swishB',0.55]]],
  ['rim','Rim clank','A missed Shot',[['rim',0]]],
  ['board','Backboard','A bank shot: glass, then net',[['backboard',0],['swishB',0.2]]],
  ['squeak','Sneaker squeak, cut','A sharp turn on a Cut',[['squeak',0]]],
  ['stop','Sneaker squeak, hard stop','The end of a Cut or Slide',[['squeakStop',0]]],
  ['buzzer','Buzzer','The drill ends',[['buzzer',0]]]],
  drill:[['refTweet',0],...loop('dribble',0.42,4,0.8),['squeak',2.3],['chestPass',2.6],['handsCatch',2.95],['squeakStop',3.3],['chestPass',3.7],['dribble',3.96],['handsCatch',4.22],['shotRelease',4.6],['backboard',5.15],['swishB',5.33],['buzzer',6.3]]},
 {id:'lacrosse',name:'Lacrosse',drillName:'Ground ball to goal',pads:[
  ['cradle','Cradle rattle','While a Cradle line moves',loop('cradle',0.36,5)],
  ['pass','Pass off the stick','Start of a Pass',[['passL',0]]],
  ['catch','Catch in the pocket','End of a Pass',[['catchL',0]]],
  ['shot','Shot','Start of a Shot',[['shotL',0]]],
  ['net','Ball in the net','A Shot that scores',[['netL',0]]],
  ['post','Post ping','A Shot that hits the pipe',[['postL',0]]],
  ['ssave','Save off the goalie’s stick','A Shot that ends at a goalie',[['saveStickL',0]]],
  ['bsave','Save off the goalie’s body','A Shot that ends at a goalie',[['saveBodyL',0]]],
  ['scoop','Ground ball scoop','End of a Ground ball',[['scoop',0]]],
  ['check','Stick check','A defender’s check',[['check',0]]]],
  drill:[['refTweet',0],['scoop',0.8],...loop('cradle',0.36,4,1.3),['check',2.75],['passL',3.2],['catchL',3.8],...loop('cradle',0.36,3,4.05),['shotL',5.2],['saveStickL',5.75],['scoop',6.4],['shotL',7],['netL',7.5],['twoTweets',8.2]]},
 {id:'baseball',name:'Baseball and softball',drillName:'Ground out, then a steal',pads:[
  ['wood','Bat crack, wood','Start of a Ground ball or Fly ball',[['batWood',0]]],
  ['metal','Bat ping, metal','The same, with a metal bat',[['batMetal',0]]],
  ['mitt','Ball popping into the glove','End of a Pitch, Throw or Fly ball',[['mitt',0]]],
  ['throw','Throw','Start of a Throw or Pitch',[['throwB',0]]],
  ['ground','Grounder on dirt','While a Ground ball rolls',[['grounder',0]]],
  ['slide','Slide into a base','A Slide',[['slide',0]]],
  ['steps','Footsteps on dirt','While a Run line moves',loop('stepDirt',0.23,7)],
  ['play','“Play ball!”','The drill starts',[['say:Play ball!',0]]],
  ['safe','“Safe!”','The runner beats the throw',[['say:Safe!',0]]],
  ['out','“Out!”','The throw beats the runner',[['say:Out!',0]]]],
  drill:[['say:Play ball!',0],['throwB',1.4],['batMetal',1.9],['grounder',2.05],...loop('stepDirt',0.23,6,2.2),['mitt',2.75],['throwB',3.1],['mitt',3.7],['say:Out!',3.9],...loop('stepDirt',0.23,7,5.2),['throwB',6.1],['slide',6.7],['mitt',7.15],['say:Safe!',7.4]]},
 {id:'volleyball',name:'Volleyball',drillName:'Serve, dig, set, spike',pads:[
  ['serve','Serve','Start of a Serve',[['serveV',0]]],
  ['bump','Bump','Start of a Pass or dig',[['bump',0]]],
  ['set','Soft set','Start of a Set',[['setV',0]]],
  ['spike','Hard spike','Start of an Attack',[['spike',0]]],
  ['block','Block','An Attack that meets a Block',[['blockV',0]]],
  ['floor','Ball hitting the floor','An Attack that lands, indoors',[['floorV',0]]],
  ['sand','Ball hitting the sand','An Attack that lands, beach court',[['sandV',0]]],
  ['net','Ball into the net','A ball that ends at the net',[['netV',0]]],
  ['squeak','Sneaker squeaks','A Move or Shuffle, indoors only',[['squeak',0],['squeakStop',0.4]]]],
  drill:[['refTweet',0],['serveV',0.8],['squeak',1.35],['bump',1.7],['setV',2.6],['squeakStop',2.85],['spike',3.5],['blockV',3.72],['bump',4.2],['setV',5],['spike',5.8],['floorV',6.02],['refTweet',6.8]]},
 {id:'soccer',name:'Soccer extras',extra:1,drillName:'Cross, header, volley, goal',pads:[
  ['header','Header','A ball played off the head',[['header',0]]],
  ['driven','Driven shot','A long, hard Shot',[['driven',0]]],
  ['side','Side-foot pass','A short Pass',[['sideFoot',0]]],
  ['cheer','Crowd cheer','A goal',[['swish',0],['cheer',0.15]]]],
  drill:[['peaTrill',0],...loop('touch',0.4,3,0.9),['sideFoot',2.1],['trap',2.55],['driven',3],['header',3.8],['driven',4.4],['swish',4.85],['cheer',5]]},
 {id:'football',name:'Football extras',extra:1,drillName:'Run up the middle, then a field goal',pads:[
  ['steps','Running steps','While a Route or Ball carrier line moves',loop('stepTurf',0.2,8)],
  ['tackle','Tackle','A runner stopped by a defender',[['tackle',0]]],
  ['doink','Kick off the upright','A Kick that hits the goalpost',[['boot',0],['doink',0.75]]]],
  drill:[['say:Set. Hut!',0],['catch',1.3],['pads',1.45],...loop('stepTurf',0.2,8,1.6),['tackle',3.2],['longBlast',3.7],['catch',5.6],['boot',6.1],['doink',6.95]]},
];
