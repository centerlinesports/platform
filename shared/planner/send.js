// 📤 Send to team: one window where the coach picks how players get today's practice, then sends
// it from the phone's own Share sheet (Messages, Mail, WhatsApp, AirDrop…):
//   🔗 Link   the #plan= link (share.js): every drill plays in any browser, nothing to download.
//   📄 PDF    the one-page Practice PDF (video.js planPDFCanvases): prints, opens offline.
//   🎬 Video  every drill of the plan playing, one after another, in ONE MP4 (or WebM where the
//             browser can't record MP4), with a title card before each drill.
// The coach's message (editable, kept per device) rides along as the share text.
//
// Why two taps for PDF and video (Make, then 📤 Send): iPhone Safari only opens the Share sheet
// straight from a tap, and making a file (seconds for a PDF, real time for a video) uses that tap
// up. So the file is made first, then the ready window's Send button shares it from its own tap.
// Where a browser can't share files (most desktop Chrome/Firefox), ⬇︎ Download saves it and the
// message is copied, ready to paste into an email.
//
// Every sport opts in by importing this module after review.js. It adds itself to ⋯ → Share
// (MENU_SUBS.share) and the plan ⋯ menu, so menu.js needs no change. No data or file-format change.
import { G } from './g.js';
import { ACT } from './actions.js';
import { buildTimeline } from './anim.js';
import { drillSVG } from './draw.js';
import { pdfFromCanvases, slug, svgImg, wrapText } from './files.js';
import { MENU_SUBS, closeMenu, closeModal, openModal } from './menu.js';
import { hasCalls, planLink } from './share.js';
import { drillScene, planPDFCanvases, videoMime } from './video.js';
import { SPORT } from 'sport/sport.js';
import { logoSVG } from 'sport/ui.js';
import { $, clockAt, drillClock, esc, fmtDate, sumMin, toast } from './util.js';

const SEND_KEY='cls.sendTeam.v1';
const sendPrefs=()=>{ try{ return JSON.parse(localStorage.getItem(SEND_KEY)||'{}')||{}; }catch(e){ return {}; } };
const sendSave=o=>{ try{ localStorage.setItem(SEND_KEY,JSON.stringify({...sendPrefs(),...o})); }catch(e){} };
const SFONT='-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif';
const VW=1280, VH=720, CARD0=2.6, CARD=2.2, CARD9=2.4, STILL=3; // video size and card / still-drill seconds

function sendWhen(p){ return [fmtDate(p.date),p.startTime?clockAt(p.startTime,0):''].filter(Boolean).join(' at '); }
function sendDefaultMsg(p){ const w=sendWhen(p); return `${SPORT.name} practice${w?' '+w:''}: ${p.name}. Please look it over before practice.`; }
const fmtLen=s=>{ s=Math.round(s); return s<60?`${s} sec`:`${Math.floor(s/60)} min ${String(s%60).padStart(2,'0')} sec`; };
const fmtSize=b=>b>1e6?(b/1e6).toFixed(1)+' MB':Math.max(1,Math.round(b/1e3))+' KB';

// How long the plan video runs: a title card, then per drill a card and its animation, then an end card.
function drillSecs(d){ if(!d.lines.length) return STILL; const sD=G.drill; G.drill=d; try{ const st=buildTimeline(); return 1+st.reduce((a,s)=>a+s.dur,0)+.4*(st.length-1)+1.6; } catch(e){ return STILL; } finally{ G.drill=sD; } }
export function planVideoSecs(p,speed){ return CARD0+CARD9+p.drills.reduce((a,d)=>a+CARD+(d.lines.length?drillSecs(d)/speed:STILL),0); }

/* ---- the Send to team window ---- */
G.send=null; // {kind, blob, name, mime, msg} while the window is open
export function openSendTeam(kind){
  closeMenu(); const p=G.plan, pr=sendPrefs(); kind=kind||pr.kind||'link';
  const can=!!(videoMime()&&document.createElement('canvas').captureStream), speed=G.speedMul||1;
  const opt=(k,ic,t,s)=>`<button class="btn sendopt${k===kind?' on':''}" data-act="sendPick" data-v="${k}" aria-pressed="${k===kind}"${k==='video'&&!can?' disabled':''}><b>${ic} ${t}</b><span>${s}</span></button>`;
  const msg=pr.msg&&pr.msgFor===p.id?pr.msg:sendDefaultMsg(p);
  G.send={kind};
  openModal(`<h3>📤 Send to team</h3><p class="note" style="margin-top:0">“${esc(p.name)}” · ${p.drills.length} drill${p.drills.length===1?'':'s'} · ${sumMin(p)} min. Pick how players get it, then choose Messages, Mail or any app.</p>
   <style>.sendopt.on{border-color:var(--accent,#2563eb);box-shadow:0 0 0 2px var(--accent,#2563eb) inset}.sendopt[disabled]{opacity:.5}</style>
   <div class="plist" role="radiogroup" aria-label="Send as">
    ${opt('link','🔗','Link','Opens in any browser and plays every drill. Nothing to download.')}
    ${opt('pdf','📄','PDF','The whole plan on one page with diagrams and notes. Easy to print.')}
    ${opt('video','🎬','Video',can?`Every drill playing, one after another, in one video (about ${fmtLen(planVideoSecs(p,speed))}${speed!==1?` at ${speed}×`:''}).`:'This browser can’t record video. Try Safari or Chrome.')}
   </div>
   <label class="fld">Message<textarea id="sendMsg" rows="3" style="width:100%;font-size:16px;font-weight:400;line-height:1.35">${esc(msg)}</textarea></label>
   ${hasCalls(p.drills)?`<label id="sendCallsRow" style="display:${kind==='link'?'flex':'none'};gap:8px;align-items:center;margin:8px 0;font-size:15px"><input type="checkbox" id="sendCalls" checked style="width:20px;height:20px"> Send the 🙋 Make the call questions too</label>`:''}
   <p class="note" id="sendHint">${kind==='video'?'Making the video plays each drill once, so keep this screen open.':'Your roster names, attendance and other plans are never included.'}</p>
   <div class="row"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" data-act="sendGo">${kind==='link'?'📤 Send link':kind==='pdf'?'Make PDF':'Make video'}</button></div>`); }
function sendPick(b){ const k=b.dataset.v; if(!G.send) return; G.send.kind=k; sendSave({kind:k});
  document.querySelectorAll('.sendopt').forEach(x=>{ const on=x.dataset.v===k; x.classList.toggle('on',on); x.setAttribute('aria-pressed',String(on)); });
  const go=document.querySelector('[data-act="sendGo"]'); if(go) go.textContent=k==='link'?'📤 Send link':k==='pdf'?'Make PDF':'Make video';
  const cr=$('#sendCallsRow'); if(cr) cr.style.display=k==='link'?'flex':'none';
  const h=$('#sendHint'); if(h) h.textContent=k==='video'?'Making the video plays each drill once, so keep this screen open.':'Your roster names, attendance and other plans are never included.'; }
async function sendGo(){
  const msgEl=$('#sendMsg'), callsEl=$('#sendCalls'), msg=(msgEl?msgEl.value:'').trim(), p=G.plan, kind=G.send&&G.send.kind||'link';
  sendSave({msg,msgFor:p.id,kind});
  if(kind==='link'){ let url; try{ url=await planLink(p,!!(callsEl&&callsEl.checked)); }catch(e){ toast('Could not make a link'); return; }
    if(navigator.share){ try{ await navigator.share({title:p.name,text:msg,url}); closeModal(); return; }catch(e){ if(e&&e.name==='AbortError') return; } }
    return sendReady({kind,msg,url}); }
  if(kind==='pdf'){ openModal(`<h3>📄 Making the PDF…</h3><p class="note">A moment.</p>`);
    try{ const cv=await planPDFCanvases(); return sendReady({kind,msg,blob:pdfFromCanvases(cv),name:`${slug(p.name)}.pdf`,mime:'application/pdf'}); }
    catch(e){ closeModal(); toast('Could not make the PDF'); return; } }
  const v=await recordPlanVideo(p); if(v) sendReady({kind,msg,...v}); }

// The ready window: 📤 Send shares the file from its own tap (see the note at the top).
function sendReady(o){ G.send=o; const isFile=!!o.blob;
  const file=isFile?new File([o.blob],o.name,{type:o.mime}):null, canFile=!!(file&&navigator.canShare&&(()=>{ try{ return navigator.canShare({files:[file]}); }catch(e){ return false; } })());
  o.file=file;
  openModal(`<h3>✅ ${o.kind==='link'?'Link ready':o.kind==='pdf'?'PDF ready':'Video ready'}</h3>
   ${isFile?`<p style="margin:0 0 6px"><b>${esc(o.name)}</b> <span class="note">${fmtSize(o.blob.size)}${o.secs?' · '+fmtLen(o.secs):''}</span></p>`:''}
   ${o.kind==='video'&&o.url0?`<video src="${o.url0}" controls playsinline muted style="width:100%;border-radius:8px;background:#0b1f3a;max-height:38vh"></video>`:''}
   <textarea id="sendText" readonly rows="${isFile?3:5}" style="width:100%;font-size:13px;border:1px solid #cbd5e1;border-radius:8px;padding:8px">${esc(o.msg+(o.url?'\n'+o.url:''))}</textarea>
   <p class="note">${canFile?'📤 Send opens the Share sheet: pick Messages, Mail or a team chat.':isFile?'This browser can’t hand files to other apps. ⬇︎ Save downloads it and copies the message, ready to attach to an email or team chat.':'Copy the message and link, then paste it into a text, email or team chat.'}${o.kind==='video'&&!/mp4/.test(o.mime||'')?' Saved as WebM: this browser can’t record MP4.':''}</p>
   <div class="row"><button class="btn" data-act="sendClose">Close</button>${isFile?`<button class="btn${canFile?'':' pri'}" data-act="sendDl">⬇︎ Save</button>`:`<button class="btn pri" data-act="sendCopy">Copy</button>`}${canFile?`<button class="btn pri" data-act="sendShare">📤 Send</button>`:''}</div>`); }
async function sendCopy(){ const t=$('#sendText'); if(!t) return; try{ await navigator.clipboard.writeText(t.value); toast('Copied'); }catch(e){ t.select(); document.execCommand&&document.execCommand('copy'); toast('Copied'); } }
function sendShare(){ const o=G.send; if(!o||!o.file) return;
  navigator.share({files:[o.file],title:o.name,text:o.msg}).then(()=>{ toast('Sent'); sendClose(); }).catch(e=>{ if(!e||e.name!=='AbortError') toast('Could not share: try ⬇︎ Save'); }); }
function sendDl(){ const o=G.send; if(!o||!o.blob) return; const a=document.createElement('a'); a.href=URL.createObjectURL(o.blob); a.download=o.name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1500);
  if(o.msg) navigator.clipboard&&navigator.clipboard.writeText(o.msg).then(()=>toast('Saved. The message is copied too.'),()=>toast('Saved')); else toast('Saved'); }
function sendClose(){ const o=G.send; if(o&&o.url0) URL.revokeObjectURL(o.url0); G.send=null; closeModal(); }

/* ---- 🎬 the whole plan as one video ----
   One 1280×720 canvas is filmed in real time (MediaRecorder on canvas.captureStream). Each drill's
   scene (video.js drillScene, the same drawing as 🎬 Animation video) is drawn on its own canvas and
   fitted into the frame; navy title cards go between drills. Drills with no lines show still for 3 s. */
function fitText(g,t,w){ t=String(t||''); if(g.measureText(t).width<=w) return t; while(t.length>1&&g.measureText(t+'…').width>w) t=t.slice(0,-1); return t+'…'; }
function cardBg(g,logo){ g.fillStyle='#0b1f3a'; g.fillRect(0,0,VW,VH); g.fillStyle='#c8102e'; g.fillRect(0,VH-10,VW,10); const lh=64; g.drawImage(logo,VW-60-logo.width*lh/logo.height,44,logo.width*lh/logo.height,lh); g.textBaseline='alphabetic'; g.textAlign='left'; }
function titleCard(g,logo,p){ cardBg(g,logo);
  g.fillStyle='#9fd3f0'; g.font=`600 34px ${SFONT}`; g.fillText(`${SPORT.emoji||''} ${SPORT.name} practice`.trim(),80,250);
  g.fillStyle='#fff'; g.font=`800 76px ${SFONT}`; g.fillText(fitText(g,p.name||'Practice',VW-160),80,350);
  g.fillStyle='#bcd0ea'; g.font=`500 36px ${SFONT}`; g.fillText(fitText(g,[sendWhen(p),`${p.drills.length} drill${p.drills.length===1?'':'s'}`,`${sumMin(p)} min`].filter(Boolean).join(' · '),VW-160),80,420); }
function drillCard(g,logo,p,d,i){ cardBg(g,logo);
  g.fillStyle='#9fd3f0'; g.font=`700 34px ${SFONT}`; g.fillText(`Drill ${i+1} of ${p.drills.length}`,80,230);
  g.fillStyle='#fff'; g.font=`800 70px ${SFONT}`; g.fillText(fitText(g,d.name||'Drill',VW-160),80,320);
  g.fillStyle='#bcd0ea'; g.font=`500 34px ${SFONT}`; g.fillText([p.startTime?drillClock(p,i):'',`${+d.minutes||0} min`].filter(Boolean).join(' · '),80,380);
  const notes=(d.notes||'').trim(); if(notes){ g.fillStyle='#e2e8f0'; g.font=`400 30px ${SFONT}`; wrapText(g,notes.replace(/\s*\n\s*/g,'  '),VW-160).slice(0,4).forEach((l,k)=>g.fillText(l,80,450+k*42)); } }
function endCard(g,logo,p){ cardBg(g,logo); g.textAlign='center';
  g.fillStyle='#fff'; g.font=`800 64px ${SFONT}`; g.fillText('See you at practice!',VW/2,340);
  g.fillStyle='#bcd0ea'; g.font=`500 32px ${SFONT}`; g.fillText(fitText(g,[p.name,sendWhen(p)].filter(Boolean).join(' · '),VW-160),VW/2,400);
  g.fillStyle='#94a3b8'; g.font=`400 24px ${SFONT}`; g.fillText('Made with Center Line Sports · centerlinesports.app',VW/2,VH-50); g.textAlign='left'; }
function fitInto(g,src,sw,sh){ const s=Math.min(VW/sw,VH/sh), w=sw*s, h=sh*s; g.fillStyle='#0b1f3a'; g.fillRect(0,0,VW,VH); g.drawImage(src,(VW-w)/2,(VH-h)/2,w,h); }

export async function recordPlanVideo(p){
  const mime=videoMime(); if(!mime||!document.createElement('canvas').captureStream){ toast('This browser can’t record video. Try Safari or Chrome.'); return null; }
  G.recCancel=false; const speed=G.speedMul||1, logo=await svgImg(logoSVG(true,120));
  openModal(`<h3>🎬 Making the practice video</h3><p id="pvWhat">Getting the drills ready…</p><div style="height:10px;background:#e2e8f0;border-radius:6px;overflow:hidden"><div id="recBar" style="height:100%;width:0;background:#16a34a"></div></div><p class="note">Each drill plays once while it records${speed!==1?` (${speed}× speed)`:''}. Keep this screen open.</p><div class="row"><button class="btn" data-act="recCancel">Cancel</button></div>`);
  // the segments, in order; scene = drillScene() for a drill with lines, still = its picture
  const segs=[{k:'title',dur:CARD0}];
  for(let i=0;i<p.drills.length;i++){ const d=p.drills[i]; segs.push({k:'card',i,dur:CARD});
    if(d.lines.length){ const sc=await drillScene(d); const c=document.createElement('canvas'); c.width=sc.W; c.height=sc.H; segs.push({k:'scene',i,sc,c,g:c.getContext('2d'),dur:sc.total/speed}); }
    else { const im=await svgImg(drillSVG(d,'pv'+i,8)); segs.push({k:'still',i,im,dur:STILL}); }
    if(G.recCancel) break; }
  segs.push({k:'end',dur:CARD9});
  const total=segs.reduce((a,s)=>a+s.dur,0);
  const cv=document.createElement('canvas'); cv.width=VW; cv.height=VH; const g=cv.getContext('2d');
  const draw=async t=>{ let a=0, s=segs[segs.length-1], lt=0; for(const x of segs){ if(t<a+x.dur){ s=x; lt=t-a; break; } a+=x.dur; }
    if(s.k==='title') titleCard(g,logo,p); else if(s.k==='end') endCard(g,logo,p); else if(s.k==='card') drillCard(g,logo,p,p.drills[s.i],s.i);
    else if(s.k==='still'){ g.fillStyle='#fff'; g.fillRect(0,0,VW,VH); fitInto(g,s.im,s.im.width,s.im.height); }
    else { await s.sc.draw(s.g,Math.min(lt*speed,s.sc.total),`${s.i+1}. `); fitInto(g,s.c,s.sc.W,s.sc.H); }
    const w=$('#pvWhat'); if(w) w.textContent=s.k==='title'?'Title':s.k==='end'?'Finishing':`Drill ${s.i+1} of ${p.drills.length}: ${p.drills[s.i].name}`; return s; };
  await draw(0);
  if(G.recCancel){ toast('Video cancelled'); return null; }
  const stream=cv.captureStream(30), rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5e6}), chunks=[];
  rec.ondataavailable=e=>{ if(e.data&&e.data.size) chunks.push(e.data); };
  const stopped=new Promise(r=>rec.onstop=r); rec.start(250); const t0=performance.now();
  await new Promise(res=>{ const loop=async()=>{ if(G.recCancel) return res(); const t=(performance.now()-t0)/1000; await draw(Math.min(t,total)); const bar=$('#recBar'); if(bar) bar.style.width=Math.min(100,t/total*100).toFixed(1)+'%'; if(t>=total) return res(); requestAnimationFrame(loop); }; loop(); });
  rec.stop(); await stopped; stream.getTracks().forEach(t=>t.stop());
  if(G.recCancel){ toast('Video cancelled'); return null; }
  const type=mime.split(';')[0], blob=new Blob(chunks,{type});
  return {blob,name:`${slug(p.name)}-video.${type==='video/mp4'?'mp4':'webm'}`,mime:type,secs:total,url0:URL.createObjectURL(blob)}; }

/* ---- wiring: actions and menus ---- */
Object.assign(ACT,{ sendTeam:b=>openSendTeam(b&&b.dataset&&b.dataset.v), sendPick, sendGo, sendShare, sendDl, sendCopy, sendClose });
{ const sub=MENU_SUBS.share[2]; MENU_SUBS.share[2]=()=>[['sendTeam','📤','Send to team','Link, PDF or video, by text or email'],...sub()]; }
// The plan ⋯ menu (menu.js openPlanMenu) builds its rows inline, so add ours after it opens.
{ const open=ACT.planMenu; ACT.planMenu=(...a)=>{ open(...a); const m=$('#menu'), f=m&&m.classList.contains('show')&&m.querySelector('[data-act="sharePlan"]');
    if(f&&!m.querySelector('[data-act="sendTeam"]')) f.insertAdjacentHTML('beforebegin','<button role="menuitem" data-act="sendTeam"><span class="mic">📤</span>Send to team</button>'); }; }
