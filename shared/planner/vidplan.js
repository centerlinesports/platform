// 🎥 Practice from video: the coach picks phone videos of drills (one clip per drill works
// best, or one long clip of a practice), the app pulls still frames out of each clip right
// here in the browser, and AI reads the frames and draws the drills as a new practice plan.
//
// Nothing is uploaded to Center Line Sports and the video itself never leaves the device:
//  1. Each clip plays in a hidden <video> from a blob: URL. The app seeks through it and copies
//     a frame every few seconds onto a <canvas> (6 to 20 frames a clip; up to 40 for a long
//     clip that may hold several drills), shrunk to 1024 px with the clip time printed on it.
//  2. With a key: one AI call per clip, two clips at a time, with that clip's frames as
//     images (ai.js aiCall {images}). With the 🟣 Claude app (no key): the frames go on a few
//     contact sheets (12 frames each) and ONE request covers every clip; the coach attaches
//     the sheets in Claude (share sheet or Save), then pastes the answer back as usual.
//  3. The reply is the drill JSON every AI tool uses (aiSystem / aiBuildDrill), one or more
//     drills per clip, plus "from"/"to" seconds. Each drill's notes end with the clip and the
//     time it came from. The plan opens as an AI draft: ✓ Keep plan or Discard plan.
//
// The AI sees still pictures, not motion, so it reads the setup (where the lines stand,
// which end, the pylons) well and the routes and passes roughly. Filmed from up high is far
// better than ice level. The coach fixes the rest like any drill, or uses ✨ Change.
//
// 🔵 Coach and 🟣 Pro: every action starts with "ai", so level.js hides it in 🟢 Rookie
// with the other AI tools. A pack opts in by importing this module after actions.js.
import { G } from './g.js';
import { newPlan, normDrill } from './data.js';
import { ACT } from './actions.js';
import { AI_PROVIDERS, aiBuildDrill, aiCall, aiKey, aiLoad, aiModel, aiNum, aiParse, aiReady, aiRenderDraft, aiSetupPrompt, aiStatus, aiSystem, aiTimer, aiVia } from './ai.js';
import { animPlay } from './anim.js';
import { resetEditor } from './files.js';
import { closeMenu, closeModal, MENU_SUBS, openModal } from './menu.js';
import { renderAll } from './render.js';
import { modal } from './state.js';
import { saveNow, touch } from './storage.js';
import { SPORT, TERM } from 'sport/sport.js';
import { $, esc, sumMin, toast, uid } from './util.js';

const VP_MAX_CLIPS=8, VP_LONG=180; // a clip longer than 3 minutes may hold several drills
const vpTime=s=>{ s=Math.max(0,Math.round(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
G.vp=null; // the open window: {clips:[{id,name,dur,frames:[{t,img}],busy,err}]}

/* ================= frames from a clip ================= */
const vpWait=(el,ev,ms)=>new Promise((ok,no)=>{ let t=0; const done=e=>{ clearTimeout(t); el.removeEventListener(ev,done); el.removeEventListener('error',bad); ok(e); };
  const bad=()=>{ clearTimeout(t); el.removeEventListener(ev,done); no(new Error('This video can’t be played in this browser. Try another clip, or record it again with the Camera app.')); };
  el.addEventListener(ev,done); el.addEventListener('error',bad); if(ms) t=setTimeout(()=>done(),ms); });
// How many frames to take: about one every 2.5 s for a drill clip, one every 6 s for a long one.
export const vpFrameCount=dur=>dur<=VP_LONG?Math.min(20,Math.max(6,Math.round(dur/2.5))):Math.min(40,Math.max(20,Math.round(dur/6)));
async function vpSample(file,onFrame){
  const url=URL.createObjectURL(file), v=document.createElement('video');
  v.muted=true; v.playsInline=true; v.setAttribute('playsinline',''); v.setAttribute('muted',''); v.preload='auto';
  // iOS Safari only decodes a video that is in the page, so it sits off to the side, invisible.
  v.style.cssText='position:fixed;left:-2px;top:-2px;width:2px;height:2px;opacity:0;pointer-events:none';
  document.body.appendChild(v);
  try{
    const meta=vpWait(v,'loadedmetadata',0); v.src=url; await meta;
    let dur=v.duration;
    if(!isFinite(dur)||!dur){ v.currentTime=1e7; await vpWait(v,'seeked',4000); dur=v.duration; } // a recorded .webm can report Infinity until it is read to the end
    if(!isFinite(dur)||dur<1) throw new Error('This clip is too short or can’t be read.');
    // Safari draws an empty frame until the video has started once.
    try{ await v.play(); v.pause(); }catch(e){}
    const n=vpFrameCount(dur), W=v.videoWidth||1280, H=v.videoHeight||720, k=Math.min(1,1024/Math.max(W,H));
    const c=document.createElement('canvas'); c.width=Math.round(W*k); c.height=Math.round(H*k); const g=c.getContext('2d');
    const frames=[];
    for(let i=0;i<n;i++){
      const t=Math.min(dur-0.05,(i+0.5)*dur/n);
      const sk=vpWait(v,'seeked',5000); v.currentTime=t; await sk;
      g.drawImage(v,0,0,c.width,c.height);
      // The clip time goes on the frame, so the AI (and a contact sheet) can say where a drill starts.
      const lab=vpTime(t), fs=Math.round(c.height/18); g.font=`600 ${fs}px -apple-system,system-ui,sans-serif`;
      const tw=g.measureText(lab).width; g.fillStyle='rgba(15,23,42,.72)'; g.fillRect(8,8,tw+fs*.8,fs*1.5); g.fillStyle='#fff'; g.textBaseline='middle'; g.fillText(lab,8+fs*.4,8+fs*.78);
      const du=c.toDataURL('image/jpeg',0.75); frames.push({t,img:{mime:'image/jpeg',data:du.slice(du.indexOf(',')+1),url:du}});
      onFrame&&onFrame(frames.length,n);
    }
    return {dur,frames,w:c.width,h:c.height};
  }finally{ v.removeAttribute('src'); v.load&&v.load(); v.remove(); URL.revokeObjectURL(url); }
}
// The Claude app takes up to 20 pictures a message, so frames go 12 to a picture (3 across),
// each with its clip number and clip time.
const vpImg=url=>new Promise(ok=>{ const im=new Image(); im.onload=()=>ok(im); im.onerror=()=>ok(null); im.src=url; });
async function vpSheets(clips){
  const all=[]; clips.forEach((c,ci)=>c.frames.forEach(f=>all.push({url:f.img.url,ci})));
  const out=[], per=12, cols=3, tw=640, th=360;
  for(let s=0;s<all.length;s+=per){
    const part=all.slice(s,s+per), rows=Math.ceil(part.length/cols), cv=document.createElement('canvas'); cv.width=cols*tw; cv.height=rows*th; const g=cv.getContext('2d');
    g.fillStyle='#0f172a'; g.fillRect(0,0,cv.width,cv.height); g.font='600 22px -apple-system,system-ui,sans-serif'; g.textBaseline='middle';
    for(let i=0;i<part.length;i++){ const im=await vpImg(part[i].url), x=(i%cols)*tw, y=Math.floor(i/cols)*th; if(im) g.drawImage(im,x+2,y+2,tw-4,th-4);
      if(clips.length>1){ const lab='Clip '+(part[i].ci+1), w=g.measureText(lab).width; g.fillStyle='rgba(79,70,229,.9)'; g.fillRect(x+tw-w-22,y+10,w+14,32); g.fillStyle='#fff'; g.fillText(lab,x+tw-w-15,y+27); } }
    const du=cv.toDataURL('image/jpeg',0.8); out.push({mime:'image/jpeg',data:du.slice(du.indexOf(',')+1),url:du,name:'practice-video-'+(out.length+1)});
  }
  return out; }

/* ================= the prompt ================= */
const vpGuide=()=>`=== DRAWING DRILLS FROM A PRACTICE VIDEO ===
This time the coach did not describe the drill: you get STILL FRAMES from a phone video of a real ${SPORT.name.toLowerCase()} practice, in time order, with the clip time printed in the top-left corner of each frame. Work out the drill the players are running and draw it in the drill shape above.
- Place everything with the ${TERM.surface} markings you can see${SPORT.id==='hockey'?' (the red center line, the blue lines, the faceoff circles and dots, the goal lines, the creases and the nets)':''}. The camera may be on either side, at an angle, panning or zooming: map what you see onto the top-down coordinates.
- Players standing together in a group are a line (draw 3 close together); the player leaving it is the first in line. A coach is usually in a jacket or track suit, often with a bag of ${TERM.ball}s or a whistle; goalies are in the nets. Cones and pylons are "cone" objects.
- The frames show one or more repetitions of the drill: draw ONE repetition, with steps in the order you see them happen. The pictures are a few seconds apart, so fill in the movement between them with the usual way coaches run that drill.
- In "notes": first 2 to 3 plain sentences on what the drill does, then a blank line, then 2 to 3 coaching points, then a last line that starts "Check: " and says what you could not see clearly (for example who passes to whom) so the coach can fix it. Separate lines with \\n.
- Give each drill "from" and "to": the clip times in seconds where it runs.`;
const vpShape=multi=>`Reply with ONLY one JSON object: {"drills":[{"clip":1,"from":0,"to":75,"name":"…","minutes":10,"view":"full","notes":"…","objects":[…],"lines":[…],"captions":{…}}]}. ${multi?'Give "clip", the clip number written on the frames, for each drill. ':''}One clip is usually one drill; a long clip may hold several drills one after another, so return each one. If the frames show no drill (for example a game, a scrimmage or warm-up laps), still return a drill for warm-up laps or a scrimmage when that is what you see, and leave out anything you can't read. If the frames are not ${SPORT.name.toLowerCase()} at all, return {"drills":[]}.`;
const vpClipLine=(c,i)=>`Clip ${i+1}: "${c.name}", ${vpTime(c.dur)} long, ${c.frames.length} frames about ${Math.round(c.dur/c.frames.length)} s apart${c.dur>VP_LONG?' (long: it may hold several drills)':''}.`;

/* ================= the window ================= */
export function vpOpen(){
  closeMenu();
  if(!aiReady()){ aiSetupPrompt(vpOpen); return; }
  const s=aiLoad(), p=AI_PROVIDERS[s.provider];
  G.vp={clips:[]};
  openModal(`<div class="aihead"><span aria-hidden="true">🎥</span><h3>Practice from video<span class="sub">${esc(p.short)} watches your clips and draws the drills</span></h3></div>
  <div id="vpClips" class="vpclips"></div>
  <label class="vppick btn"><input type="file" id="vpFile" accept="video/*" multiple hidden><span>🎥 <b>Add video clips</b><small>From Photos, Files, or take a video now. One clip per drill works best.</small></span></label>
  <details class="vptips"><summary>Tips for a good video</summary><ul>
    <li><b>Film from up high</b>: the stands, the bench top or the penalty box glass. At ${SPORT.id==='hockey'?'ice':'field'} level, players hide each other.</li>
    <li><b>Keep the whole drill in the picture</b>, with the ${SPORT.id==='hockey'?'lines and circles':'lines'} showing, and hold still (no need to follow the ${TERM.ball}).</li>
    <li><b>One clip per drill</b>, 30 seconds to 2 minutes, with two or three reps. A long clip of the whole practice works too, but it is less exact.</li>
    <li>Only still frames are sent (about one every 2 to 3 seconds), never the video or its sound.</li></ul></details>
  <form id="aiForm"><textarea id="aiText" rows="2" maxlength="800" placeholder="Optional: age group, what you were working on, anything the video doesn’t show"></textarea>
  <div id="aiStatus" class="aistatus" hidden></div>
  <div class="row"><span style="flex:1"></span><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri" id="aiGo" disabled>✨ Make the practice</button></div></form>
  <p class="note" style="margin-bottom:0" id="vpVia">${vpVia(p)} <a href="#" data-act="aiSettings">AI settings</a></p>`);
  modal.querySelector('.mcard').classList.add('aicard','vpcard');
  const f=$('#vpFile'); f.addEventListener('change',()=>{ const xs=[...(f.files||[])]; f.value=''; vpAdd(xs); });
  $('#aiForm').addEventListener('submit',e=>{ e.preventDefault(); vpGo($('#aiText').value); });
  vpRender();
}
const vpCount=()=>G.vp?G.vp.clips.reduce((a,c)=>a+(c.frames?c.frames.length:0),0):0;
function vpVia(p){ const n=vpCount();
  return p.app?`The video stays on this device. ${n?`Its ${n} frames go on ${Math.ceil(n/12)} picture${n>12?'s':''} that you attach in your Claude app.`:'Its frames go on a few pictures that you attach in your Claude app.'}`
    :`The video stays on this device: only ${n?n+' still frames':'still frames'} go straight to ${esc(p.name)} using your key${n?`, one call per clip (usually 5 to 20¢ a clip, depending on the model)`:''}.`; }
async function vpAdd(files){
  const vp=G.vp; if(!vp) return;
  const room=VP_MAX_CLIPS-vp.clips.length; if(files.length>room) toast(`Up to ${VP_MAX_CLIPS} clips at a time`);
  const add=files.filter(x=>/^video\//.test(x.type)||/\.(mov|mp4|m4v|webm|3gp)$/i.test(x.name)).slice(0,Math.max(0,room));
  if(!add.length&&files.length) { aiStatus('That isn’t a video. Pick a clip from Photos or Files.',true); return; }
  const rows=add.map(x=>({id:uid(),name:x.name||'Video',file:x,dur:0,frames:[],busy:'Opening…',err:''}));
  vp.clips.push(...rows); vpRender(); aiStatus('');
  for(const c of rows){ // one at a time: a phone has little memory for decoding video
    try{ const r=await vpSample(c.file,(i,n)=>{ c.busy=`Reading frames ${i} of ${n}…`; vpRow(c); }); Object.assign(c,{dur:r.dur,frames:r.frames,busy:''}); }
    catch(e){ c.busy=''; c.err=e.message||String(e); }
    delete c.file; if(G.vp!==vp) return; vpRender();
  }
}
function vpRowH(c,i){
  const strip=c.frames.length?`<div class="vpstrip">${c.frames.map(f=>`<img src="${f.img.url}" alt="${vpTime(f.t)}" title="${vpTime(f.t)}">`).join('')}</div>`:'';
  const sub=c.err?`<span class="vperr">${esc(c.err)}</span>`:c.busy?`<span class="aispin" aria-hidden="true"></span> ${esc(c.busy)}`:`${vpTime(c.dur)} · ${c.frames.length} frames${c.dur>VP_LONG?' · long clip: AI looks for each drill in it':''}`;
  return `<div class="vprow" data-id="${c.id}"><div class="vphead"><b>Clip ${i+1}</b><span class="vpname">${esc(c.name)}</span><button type="button" class="btn sm" data-act="aiVideoDrop" data-id="${c.id}" aria-label="Remove clip ${i+1}">✕</button></div><div class="vpsub">${sub}</div>${strip}</div>`; }
function vpRow(c){ const el=document.querySelector(`.vprow[data-id="${c.id}"]`); if(!el){ vpRender(); return; } const i=G.vp.clips.indexOf(c); el.outerHTML=vpRowH(c,i); }
function vpRender(){
  const box=$('#vpClips'); if(!box||!G.vp) return; const cs=G.vp.clips;
  box.innerHTML=cs.map(vpRowH).join('');
  const pick=document.querySelector('.vppick'); if(pick) pick.classList.toggle('more',cs.length>0);
  const lab=pick&&pick.querySelector('b'); if(lab) lab.textContent=cs.length?'Add another clip':'Add video clips';
  const go=$('#aiGo'); if(go) go.disabled=!!G.aiBusy||!cs.some(c=>c.frames.length)||cs.some(c=>c.busy);
  const via=$('#vpVia'); if(via){ const s=aiLoad(); via.innerHTML=vpVia(AI_PROVIDERS[s.provider])+' <a href="#" data-act="aiSettings">AI settings</a>'; }
}

/* ================= making the practice ================= */
async function vpGo(text){
  const vp=G.vp; if(!vp||G.aiBusy) return;
  const clips=vp.clips.filter(c=>c.frames.length); if(!clips.length){ toast('Add a video clip first'); return; }
  const s=aiLoad(), key=aiKey(s), app=key==='app'; if(!key){ aiSetupPrompt(); return; }
  text=String(text||'').trim();
  const ctl=new AbortController(); let timer=aiTimer(ctl,240000); G.aiBusy=ctl; vpRender();
  const stop=` <button type="button" class="btn sm" data-act="aiCancel">Stop</button>`;
  const sys=aiSystem()+'\n\n'+vpGuide();
  const coach=text?`\nThe coach adds: ${text}`:'';
  const found=[]; // {clip, j}
  try{
    if(app){
      aiStatus(`<span class="aispin" aria-hidden="true"></span> Putting the frames on pictures for Claude…`);
      const sheets=await vpSheets(clips);
      aiStatus(`<span class="aispin" aria-hidden="true"></span> Waiting for the Claude app’s answer…`+stop);
      const out=aiParse(await aiCall('app',key,'',sys+'\n'+vpShape(true),{text:`Draw the drills in these ${clips.length} practice clip${clips.length>1?'s':''}. The frames are on the attached pictures, ${Math.min(12,vpCount())} to a picture, each marked with its clip time${clips.length>1?' and clip number':''}.\n${clips.map(vpClipLine).join('\n')}${coach}`,images:sheets,many:true},ctl.signal));
      for(const j of Array.isArray(out.drills)?out.drills:[]) if(j&&typeof j==='object') found.push({clip:clips[Math.min(clips.length,Math.max(1,Math.round(aiNum(j.clip,1))))-1],j});
    } else {
      let done=0, next=0; const n=clips.length, res=new Array(n);
      const prog=()=>aiStatus(`<span class="aispin" aria-hidden="true"></span> ${esc(AI_PROVIDERS[s.provider].short)} is watching ${n>1?`the clips: ${done} of ${n} done`:'your clip'}…`+stop);
      prog();
      const one=async i=>{ const c=clips[i];
        try{ const out=aiParse(await aiCall(s.provider,key,aiModel(s),sys+'\n'+vpShape(false),{text:`Draw the drill${c.dur>VP_LONG?'s':''} in this practice clip. ${vpClipLine(c,0).replace(/^Clip 1: /,'')} The ${c.frames.length} frames are attached in time order.${coach}`,images:c.frames.map(f=>f.img),maxTokens:c.dur>VP_LONG?32000:16000},ctl.signal));
          res[i]=(Array.isArray(out.drills)?out.drills:[]).filter(j=>j&&typeof j==='object'); }
        catch(e){ if(e.name==='AbortError') throw e; res[i]=e; }
        done++; prog(); };
      const worker=async()=>{ while(next<n){ const i=next++; await one(i); } };
      await Promise.all([worker(),worker()]);
      const errs=res.filter(r=>r instanceof Error); if(errs.length===n) throw errs[0];
      res.forEach((r,i)=>{ if(Array.isArray(r)) for(const j of r) found.push({clip:clips[i],j}); });
    }
    const drills=[]; let bad=0;
    for(const {clip,j} of found.slice(0,20)){
      try{ const d=aiBuildDrill(j); delete d.ai;
        const from=aiNum(j.from,NaN), to=aiNum(j.to,NaN), span=isFinite(from)&&isFinite(to)&&to>from?`, ${vpTime(from)}–${vpTime(to)}`:'';
        d.notes=(d.notes?d.notes+'\n\n':'')+`🎥 From video: ${clip.name}${span}`;
        drills.push(normDrill(d)); }
      catch(e){ bad++; }
    }
    if(!drills.length) throw new Error('AI couldn’t find a drill in '+(clips.length>1?'these clips':'this clip')+'. Try a clip filmed from higher up, with the whole drill in view.');
    clearTimeout(timer);
    const p=newPlan(drills.length===1?'🎥 '+drills[0].name:'🎥 Practice from video'); p.drills=drills; p.ai=true;
    G.db.plans.push(p); G.aiPlanDraft={id:p.id,prevId:G.plan.id,text}; G.aiDraft=null;
    G.plan=p; G.drill=p.drills[0]; resetEditor(); touch(); saveNow(); G.vp=null; closeModal(); renderAll(); aiRenderDraft();
    toast(`🎥 ${drills.length} drill${drills.length>1?'s':''} from your video, ${sumMin(p)} min. Check each one, then keep the plan`+(bad?` (${bad} couldn’t be drawn)`:''));
    setTimeout(()=>{ if(G.drill===p.drills[0]&&G.drill.lines.length&&!G.A) animPlay(); },600);
  }catch(e){
    if(e.name==='AbortError') aiStatus(G.aiBusy&&G.aiBusy.stopped?'Stopped. Nothing was added.':'The AI took too long. Try fewer or shorter clips.',true);
    else aiStatus(esc(e.message||String(e)),true);
  }finally{ clearTimeout(timer); G.aiBusy=null; vpRender(); }
}

/* ================= wiring ================= */
Object.assign(ACT,{ aiVideoOpen:vpOpen, aiVideoDrop:b=>{ if(!G.vp||G.aiBusy) return; G.vp.clips=G.vp.clips.filter(c=>c.id!==b.dataset.id); vpRender(); } });
{ const ai=MENU_SUBS.ai[2]; MENU_SUBS.ai[2]=()=>{ const l=ai(), i=l.findIndex(x=>x[0]==='aiPlanOpen'); l.splice(i<0?l.length:i+1,0,['aiVideoOpen','🎥','Practice from video','Clips from your phone → drills']); return l; }; }

(()=>{ const st=document.createElement('style'); st.id='vpCss'; st.textContent=`
.vpcard{max-width:600px}
.vpclips{display:flex;flex-direction:column;gap:8px;margin:0 0 8px}
.vprow{border:1px solid #e2e8f0;border-radius:10px;padding:8px;background:#f8fafc}
.vphead{display:flex;align-items:center;gap:8px}.vphead b{flex:0 0 auto}.vpname{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#475569;font-size:14px}
.vpsub{display:flex;align-items:center;gap:6px;font-size:13px;color:#475569;margin:2px 0 0}.vperr{color:#991b1b}
.vpstrip{display:flex;gap:4px;overflow-x:auto;margin-top:6px;padding-bottom:2px}.vpstrip img{height:54px;border-radius:4px;flex:0 0 auto}
.vppick{display:flex!important;align-items:center;gap:10px;width:100%;box-sizing:border-box;min-height:64px;padding:10px 14px;border:2px dashed #a5b4fc;background:#eef2ff;color:#312e81;border-radius:12px;cursor:pointer;text-align:left;font-size:22px}
.vppick span{font-size:22px;line-height:1.2;white-space:normal;min-width:0}.vppick b{font-size:16px}.vppick small{display:block;font-size:13px;font-weight:400;color:#4338ca}
.vppick.more{min-height:44px;padding:6px 12px}.vppick.more small{display:none}
.vptips{margin:8px 0;font-size:14px}.vptips summary{cursor:pointer;color:#475569}.vptips ul{margin:6px 0 0;padding-left:20px}.vptips li{margin:3px 0}
.vpcard textarea{min-height:64px}`; document.head.appendChild(st); })();
