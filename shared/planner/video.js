// Animation video export.
import { G } from './g.js';
import { animReset, buildTimeline, computeFrame } from './anim.js';
import { LINE_KINDS } from './constants.js';
import { ICONPTS, drillSVG, iconPts, stnChart, stnChartH, stnCoach, stnFocus, stnName } from './draw.js';
import { pdfFromCanvases, shareOrDownload, slug, svgImg, wrapText } from './files.js';
import { TH, getView, ghostMarkup, lineMarkup, objMarkup, rinkMarkup, stationMarkup } from 'sport/markup.js';
import { closeModal, openModal } from './menu.js';
import { groupsText, rosterName } from './people.js';
import { KIND, ORDER, TERM } from 'sport/sport.js';
import { $, R1, clockAt, drillClock, esc, fmtDate, offsetMin, sumMin, toast } from './util.js';
import { logoSVG } from 'sport/ui.js';
import { hlLayers, hlStyle } from './highlight.js';

/* ---- video of the animation (MP4 where the browser can record it, otherwise WebM) ---- */
G.recCancel=false;
export function videoMime(){ if(!window.MediaRecorder||!MediaRecorder.isTypeSupported) return null; return ['video/mp4;codecs=avc1.42E01E','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>{ try{ return MediaRecorder.isTypeSupported(m); }catch(e){ return false; } })||null; }
// One drill's animation as a scene that can draw any moment of itself on a canvas: the header bar,
// the surface, the moving players and the step caption. recordVideo films one scene; 📤 Send to
// team (send.js) films every drill of the plan into one video. G.drill is swapped in only while the
// timeline and each frame are worked out, so the drill on screen is left alone.
export async function drillScene(d,W=1280){
  const b=getView(d.view), RH=Math.round(W*b.h/b.w/2)*2, TOP=84, CAPH=Object.keys(d.captions||{}).length?96:0, H=TOP+RH+CAPH, FONTV='-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif';
  const withDrill=f=>{ const sD=G.drill; G.drill=d; try{ return f(); } finally{ G.drill=sD; } };
  const steps=withDrill(buildTimeline), n=steps.length, show=G.settings.showSteps&&n>1, HOLD0=1, GAP=.4, HOLD1=1.6, lm=G.settings.animLines||'all';
  const bounds=[]; let T=HOLD0; steps.forEach((st,i)=>{ bounds.push({i,start:T,end:T+st.dur}); T+=st.dur+(i<n-1?GAP:0); }); const total=T+HOLD1;
  const at=t=>{ if(t<HOLD0) return {si:0,t:0}; for(const x of bounds){ if(t<x.start) return {si:x.i,t:0}; if(t<=x.end) return {si:x.i,t:t-x.start}; } return {si:n-1,t:steps[n-1].dur}; };
  const svgWrap=(inner,sfx)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x} ${b.y} ${b.w} ${b.h}" width="${W}" height="${RH}"><defs><clipPath id="vc${sfx}"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"/></clipPath></defs><g clip-path="url(#vc${sfx})">${inner}</g></svg>`;
  const bgs=[]; for(let i=0;i<n;i++) bgs.push(await svgImg(svgWrap(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${TH().dark||TH().arena?TH().bg:'#fff'}"/>`+rinkMarkup('vb'+i,d.nets!==false)+stationMarkup(d)+d.lines.filter(l=>lm==='all'||(lm==='current'&&l.step===i+1)).map(l=>lineMarkup(l,{showSteps:show,op:n>1&&l.step!==i+1?.22:1})).join(''),'b'+i)));
  const objs=[...d.objects].sort((a,c)=>ORDER[a.type]-ORDER[c.type]);
  const frameAt=(si,t)=>withDrill(()=>{ const sA=G.A, sF=G.frame; G.A={steps,si,t}; computeFrame(); const f=G.frame; f.HL=hlLayers(f,G.A); G.A=sA; G.frame=sF; return f; });
  const overlay=f=>svgWrap(f.trails.map(a=>`<path d="M${a.map(q=>R1(q.x)+' '+R1(q.y)).join('L')}" fill="none" stroke="#bae6fd" stroke-opacity=".6" stroke-width="7.8" stroke-linejoin="round"/>`).join('')+(f.HL?f.HL.under:'')+objs.map(o=>{ const q=f.pos[o.id]||o, m=objMarkup(o,q.x,q.y,{noId:1,heading:q.rot,anim:1,hl:hlStyle()==='glow'&&f.hl&&f.hl.has(o.id)}); return f.HL&&f.HL.dim&&f.HL.dim.has(o.id)?`<g opacity=".3">${m}</g>`:m; }).join('')+(f.HL?f.HL.over:'')+f.ghosts.map(ghostMarkup).join(''),'o');
  const header=(g,si,label)=>{ g.fillStyle='#0b1f3a'; g.fillRect(0,0,W,TOP); g.fillStyle='#fff'; g.font=`700 38px ${FONTV}`; g.textBaseline='middle';
    const nm=(label||'')+(d.name||'Drill'); g.fillText(nm.length>48?nm.slice(0,47)+'…':nm,28,TOP/2); if(n>1){ const st=`Step ${si+1} of ${n}`; g.font=`600 30px ${FONTV}`; g.fillStyle='#bcd0ea'; g.fillText(st,W-28-g.measureText(st).width,TOP/2); } };
  // draw(g, t): the moment t seconds in; label goes in front of the drill name (the plan video's "2. ").
  const draw=async(g,t,label)=>{ const p=at(t), img=await svgImg(overlay(frameAt(p.si,p.t))); g.fillStyle='#fff'; g.fillRect(0,0,W,H); header(g,p.si,label); g.drawImage(bgs[p.si],0,TOP,W,RH); g.drawImage(img,0,TOP,W,RH);
    if(CAPH){ g.fillStyle='#0b1f3a'; g.fillRect(0,TOP+RH,W,CAPH); const c=d.captions[p.si+1]; if(c){ g.fillStyle='#fff'; g.font=`600 32px ${FONTV}`; g.textBaseline='middle'; const ls=wrapText(g,c,W-56).slice(0,2); ls.forEach((l,i)=>g.fillText(l,28,TOP+RH+CAPH/2+(i-(ls.length-1)/2)*38)); } } };
  return {W,H,steps,bounds,HOLD0,total,draw}; }
export async function recordVideo(){
  const mime=videoMime(), probe=document.createElement('canvas');
  if(!mime||!probe.captureStream){ toast('This browser can’t record video. Try Safari or Chrome.'); return; }
  if(!G.drill.lines.length){ toast('Draw some lines first'); return; }
  animReset(); const d=G.drill, sc=await drillScene(d), {W,H,steps,bounds,HOLD0,total}=sc, speed=G.speedMul||1;
  const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const g=cv.getContext('2d'), draw=t=>sc.draw(g,t);
  await draw(0);
  G.recCancel=false;
  openModal(`<h3>🎬 Making a video</h3><p>Recording “${esc(d.name)}” at ${speed}× speed. Keep this screen open.</p><div style="height:10px;background:#e2e8f0;border-radius:6px;overflow:hidden"><div id="recBar" style="height:100%;width:0;background:#16a34a"></div></div><div class="row"><button class="btn" data-act="recCancel">Cancel</button></div>`);
  const stream=cv.captureStream(30), snd=G.hooks.videoAudio&&G.hooks.videoAudio(steps,bounds,HOLD0,total,speed); if(snd) stream.addTrack(snd.track); // 🔊 sound.js
  const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6e6}), chunks=[];
  rec.ondataavailable=e=>{ if(e.data&&e.data.size) chunks.push(e.data); };
  const stopped=new Promise(r=>rec.onstop=r);
  rec.start(250); const t0=performance.now();
  await new Promise(res=>{ const loop=async()=>{ if(G.recCancel) return res(); const t=(performance.now()-t0)/1000*speed; await draw(Math.min(t,total)); const bar=$('#recBar'); if(bar) bar.style.width=Math.min(100,t/total*100).toFixed(1)+'%'; if(t>=total) return res(); requestAnimationFrame(loop); }; loop(); });
  rec.stop(); await stopped; stream.getTracks().forEach(t=>t.stop()); if(snd) snd.stop();
  if(G.recCancel){ toast('Video cancelled'); return; }
  closeModal(); const ext=mime.startsWith('video/mp4')?'mp4':'webm';
  await shareOrDownload(new Blob(chunks,{type:mime.split(';')[0]}),`${slug(G.plan.name)}-${slug(d.name)}.${ext}`,mime.split(';')[0]);
  if(ext!=='mp4') toast('Saved as WebM: this browser can’t record MP4');
}
export function legendH(){ return LINE_KINDS.map(k=>`<span><svg viewBox="0 0 24 10" width="54" height="22">${lineMarkup({kind:k,color:'#111',points:iconPts(k)},{w:.9})}</svg>${KIND[k].label}</span>`).join('')+`<span><svg viewBox="0 0 24 10" width="54" height="22">${lineMarkup({kind:'skate',color:'#111',points:ICONPTS,stop:true},{w:.9})}</svg>Stop</span>`+`<span><svg viewBox="0 0 24 10" width="54" height="22">${lineMarkup({kind:'skate',color:'#111',points:ICONPTS,end:'pivot'},{w:.9})}</svg>Pivot</span>`+`<span><svg viewBox="0 0 24 10" width="54" height="22">${lineMarkup({kind:'skate',color:'#111',points:ICONPTS,stop:true,end:'screen'},{w:.9})}</svg>Screen</span>`; }
// Stations on paper: each station with its coach and focus, then the rotation chart.
export function stnPrintH(d,brief){ const st=d.stations; if(!st||!st.n) return '';
  const list=[...Array(st.n)].map((_,j)=>`<li><b>${esc(stnName(d,j))}</b>${stnCoach(d,j)?` · ${esc(stnCoach(d,j))}`:''}${stnFocus(d,j)&&!brief?` · <i>${esc(stnFocus(d,j))}</i>`:''}</li>`).join('');
  return `<div class="pstn"><b>Stations</b> · ${st.n} × ${st.every} min${brief?'':`<ol>${list}</ol>`}${stnChartH(G.plan,d)}</div>`; }
export function printSheet(){
  const ps=G.settings.printStyle==='same'?null:G.settings.printStyle;
  let h=`<div class="shtop"><div><h1>${esc(G.plan.name)}</h1><div class="meta">${esc(fmtDate(G.plan.date))}${G.plan.startTime?` · ${clockAt(G.plan.startTime,0)}–${clockAt(G.plan.startTime,sumMin(G.plan))}`:''} · ${G.plan.drills.length} drills · ${sumMin(G.plan)} min</div></div><div class="legend">${legendH()}</div></div><div class="sheet">`;
  G.plan.drills.forEach((d,i)=>{ const caps=Object.keys(d.captions||{}).sort((a,b)=>a-b).map(k=>`${k}. ${d.captions[k]}`).join(' · ');
    h+=`<section class="sd"><h3><span>${i+1}. ${esc(d.name)}</span><span>${G.plan.startTime?drillClock(G.plan,i)+' · ':''}${+d.minutes||0}′</span></h3>${drillSVG(d,'s'+i,0,ps)}${stnPrintH(d,true)}${d.notes||caps?`<div class="sn">${esc(d.notes||'')}${caps?`<div class="sc">${esc(caps)}</div>`:''}</div>`:''}</section>`; });
  return h+'</div>'; }
export function printBench(){
  let h=`<div class="bench"><h1>${esc(G.plan.name)}</h1><div class="meta">${esc(fmtDate(G.plan.date))}${G.plan.startTime?` · ${clockAt(G.plan.startTime,0)}–${clockAt(G.plan.startTime,sumMin(G.plan))}`:''} · ${sumMin(G.plan)} min</div><table>`;
  G.plan.drills.forEach((d,i)=>{ const caps=Object.keys(d.captions||{}).sort((a,b)=>a-b).map(k=>esc(d.captions[k])); const pts=caps.length?caps:(d.notes||'').split('\n').filter(x=>x.trim()).slice(0,3).map(esc);
    h+=`<tr><td class="bt">${G.plan.startTime?drillClock(G.plan,i):i+1+'.'}</td><td><b>${esc(d.name)}</b> <span class="bm">${+d.minutes||0} min</span>${pts.length?`<ul>${pts.map(p=>`<li>${p}</li>`).join('')}</ul>`:''}${d.stations&&d.stations.n?stnChartH(G.plan,d):''}</td></tr>`; });
  const gt=groupsText(G.plan); const absent=G.plan.absent.map(rosterName).filter(Boolean);
  if(gt||absent.length) h+=`</table><table><tr><td>${gt?`<b>Groups</b><ul>${gt.split('\n').map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${absent.length?`<div class="bm">Absent: ${esc(absent.join(', '))}</div>`:''}</td></tr>`;
  return h+'</table></div>'; }
/* ---- 📄 Practice as PDF: the whole plan on one Letter page, drawn on a canvas in the app ----
   Every drill gets a card: number, name, clock time and minutes, the diagram, stations (with coach,
   focus and the rotation chart), notes and step captions. 1-2 drills fill one column, up to 6 use
   two and up to 12 use three; a longer plan carries on to more pages. The legend shows only the line
   types the plan uses, and the last page ends with the groups and who is absent. Made in the app (no
   print dialog), so on iPhone and iPad it goes straight to the Share sheet. */
const PFONT='-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif';
function fitLine(g,t,w){ t=String(t||''); if(g.measureText(t).width<=w) return t; while(t.length>1&&g.measureText(t+'…').width>w) t=t.slice(0,-1); return t+'…'; }
function rrect(g,x,y,w,h,r){ g.beginPath(); if(g.roundRect) g.roundRect(x,y,w,h,r); else g.rect(x,y,w,h); }
// The text under a card's diagram, as paragraphs with a style: h = purple heading, s = small gray, n = normal.
function cardParas(p,d){ const out=[], st=d.stations;
  if(st&&st.n){ out.push(['h',`Stations · ${st.n} × ${st.every} min`]);
    for(let j=0;j<st.n;j++) out.push(['n',`${j+1}. ${stnName(d,j)}${stnCoach(d,j)?' · '+stnCoach(d,j):''}${stnFocus(d,j)?': '+stnFocus(d,j):''}`]);
    const c=stnChart(p,d); c.rows.forEach(r=>out.push(['s',`${r.t||'Rotation '+(r.r+1)}   `+r.at.map((s,g)=>`G${g+1}→${s+1}`).join('  ')])); }
  if(d.notes&&d.notes.trim()) out.push(['n',d.notes.trim()]);
  const caps=Object.keys(d.captions||{}).sort((a,b)=>a-b); if(caps.length) out.push(['s',caps.map(k=>`${k}. ${d.captions[k]}`).join('\n')]);
  return out; }
async function pdfCard(g,p,d,i,x0,y0,w,h,cols,ps){
  const pad=18, NAVY='#1e3350';
  g.lineWidth=2; g.strokeStyle='#cbd5e1'; rrect(g,x0,y0,w,h,14); g.stroke();
  // heading: number badge, name, then clock time and minutes on the right
  const hf=cols===3?26:30, cy=y0+pad+20; g.fillStyle=NAVY; g.beginPath(); g.arc(x0+pad+20,cy,20,0,Math.PI*2); g.fill();
  g.fillStyle='#fff'; g.font=`800 ${i+1>9?20:24}px ${PFONT}`; g.textAlign='center'; g.fillText(String(i+1),x0+pad+20,cy+8); g.textAlign='left';
  const right=`${p.startTime?drillClock(p,i)+' · ':''}${+d.minutes||0} min`; g.font=`600 ${hf-6}px ${PFONT}`; const rw=g.measureText(right).width;
  g.fillStyle='#475569'; g.fillText(right,x0+w-pad-rw,cy+9);
  g.fillStyle='#0f172a'; g.font=`700 ${hf}px ${PFONT}`; g.fillText(fitLine(g,d.name||'Drill',w-2*pad-48-rw-16),x0+pad+50,cy+10);
  let y=y0+pad+52;
  // the diagram
  // the diagram gets what the text leaves (measured at the largest text size), between 40% and 62% of the card
  const paras0=cardParas(p,d), area=h-(y-y0)-pad; let need=0; { const f=cols===3?22:26; for(const [k,t] of paras0){ g.font=`${k==='h'?700:400} ${k==='s'?f-2:f}px ${PFONT}`; need+=wrapText(g,t,w-2*pad).length*f*1.3; } }
  const im=await svgImg(drillSVG(d,'pdf'+i,8,ps)), maxW=w-2*pad, maxH=Math.max(80,paras0.length?Math.min(area*.62,Math.max(area*.4,area-need-14)):area);
  let iw=maxW, ih=iw*im.height/im.width; if(ih>maxH){ ih=maxH; iw=ih*im.width/im.height; }
  g.drawImage(im,x0+(w-iw)/2,y,iw,ih); g.lineWidth=1; g.strokeStyle='#e2e8f0'; g.strokeRect(x0+(w-iw)/2,y,iw,ih); y+=ih+14;
  // text: shrink until it fits, then cut the last line with …
  const paras=cardParas(p,d); if(!paras.length) return; const avail=y0+h-pad-y, tw=w-2*pad;
  let L=[], fs=cols===3?22:26;
  for(fs of (cols===3?[22,20,18,16]:[26,24,22,20,18])){ L=[];
    for(const [k,t] of paras){ g.font=`${k==='h'?700:k==='s'?500:400} ${k==='s'?fs-2:fs}px ${PFONT}`; for(const l of wrapText(g,t,tw)) L.push([k,l]); }
    if(L.length*fs*1.3<=avail) break; }
  const max=Math.max(0,Math.floor(avail/(fs*1.3)));
  L.slice(0,max).forEach(([k,l],n)=>{ g.font=`${k==='h'?700:k==='s'?500:400} ${k==='s'?fs-2:fs}px ${PFONT}`; g.fillStyle=k==='h'?'#6d28d9':k==='s'?'#475569':'#111827';
    y+=fs*1.3; g.fillText(n===max-1&&L.length>max?fitLine(g,l+' …',tw):l,x0+pad,y-fs*.3); }); }
export async function planPDFCanvases(){
  const p=G.plan, ds=p.drills, n=ds.length, W=1700, H=2200, M=90, CW=W-2*M, NAVY='#1e3350', ps=G.settings.printStyle==='same'?null:G.settings.printStyle;
  const cols=n<=2?1:n<=6?2:3, per=cols===1?2:cols===2?6:12, pages=Math.max(1,Math.ceil(n/per)), rows=Math.max(1,Math.ceil(Math.min(per,n)/cols));
  const logo=await svgImg(logoSVG(false,110));
  // legend: only the line types this plan uses
  const used=new Set(), ends=new Set(); ds.forEach(d=>d.lines.forEach(l=>{ used.add(l.kind); if(l.end) ends.add(l.end); else if(l.stop) ends.add('stop'); }));
  const items=LINE_KINDS.filter(k=>used.has(k)).map(k=>[{kind:k,color:'#111',points:iconPts(k)},KIND[k].label]);
  if(ends.has('stop')) items.push([{kind:'skate',color:'#111',points:ICONPTS,stop:true},'Stop']);
  if(ends.has('pivot')) items.push([{kind:'skate',color:'#111',points:ICONPTS,end:'pivot'},'Pivot']);
  if(ends.has('screen')) items.push([{kind:'skate',color:'#111',points:ICONPTS,stop:true,end:'screen'},'Screen']);
  const icons=await Promise.all(items.map(([l])=>svgImg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 10" width="96" height="40">${lineMarkup(l,{w:.9})}</svg>`)));
  const absent=(p.absent||[]).map(rosterName).filter(Boolean), gt=groupsText(p), foot=[...(gt?gt.split('\n'):[]),...(absent.length?['Absent: '+absent.join(', ')]:[])];
  const out=[];
  for(let pg=0;pg<pages;pg++){
    const c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,W,H); g.textBaseline='alphabetic';
    let y=M; const lh=100, lw=logo.width*lh/logo.height; g.drawImage(logo,W-M-lw,y-14,lw,lh);
    g.fillStyle='#0f172a'; g.font=`700 58px ${PFONT}`; g.fillText(fitLine(g,p.name||'Practice',CW-lw-40),M,y+46);
    g.fillStyle='#475569'; g.font=`400 30px ${PFONT}`;
    g.fillText(fitLine(g,[fmtDate(p.date),p.startTime?`${clockAt(p.startTime,0)}–${clockAt(p.startTime,sumMin(p))}`:'',`${n} drill${n===1?'':'s'}`,`${sumMin(p)} min`,pages>1?`Page ${pg+1} of ${pages}`:''].filter(Boolean).join(' · '),CW-lw-40),M,y+92);
    y+=116; g.fillStyle=NAVY; g.fillRect(M,y,CW,5); y+=20;
    if(items.length){ let x=M; g.font=`500 24px ${PFONT}`; g.fillStyle='#334155';
      items.forEach(([,lab],k)=>{ const iw=g.measureText(lab).width+64+30; if(x+iw>W-M){ x=M; y+=36; } g.drawImage(icons[k],x,y,56,23); g.fillText(lab,x+64,y+20); x+=iw; }); y+=50; }
    let fl=[]; if(pg===pages-1&&foot.length){ g.font=`400 24px ${PFONT}`; fl=foot.flatMap(t=>wrapText(g,t,CW)).slice(0,6); }
    const footH=(fl.length?fl.length*32+20:0)+44, top=y, gap=24, cw=(CW-(cols-1)*gap)/cols, ch=(H-M-footH-top-(rows-1)*gap)/rows;
    for(let k=0;k<per&&pg*per+k<n;k++){ const i=pg*per+k; await pdfCard(g,p,ds[i],i,M+(k%cols)*(cw+gap),top+Math.floor(k/cols)*(ch+gap),cw,ch,cols,ps); }
    let fy=H-M-footH+30; g.font=`400 24px ${PFONT}`; g.fillStyle='#111827'; for(const l of fl){ fy+=32; g.fillText(l,M,fy); }
    g.font=`400 22px ${PFONT}`; g.fillStyle='#94a3b8'; g.fillText('Made with Center Line Sports · centerlinesports.app',M,H-M+20);
    out.push(c); }
  return out; }
export async function savePlanPDF(){ closeModal(); toast('Making the PDF…');
  try{ const cv=await planPDFCanvases(); await shareOrDownload(pdfFromCanvases(cv),`${slug(G.plan.name)}.pdf`,'application/pdf'); }
  catch(e){ toast('Could not make the PDF'); } }
export function choosePrint(){
  openModal(`<h3>🖨 Print or save PDF</h3><div class="plist">
   <button class="btn" data-act="printGo" data-v="full"><b>Full plan</b><span>Each drill with a large ${TERM.surface} and all notes</span></button>
   <button class="btn" data-act="printGo" data-v="sheet"><b>One-page sheet</b><span>All drills on one page (about 6 per page), small ${TERM.surface}s</span></button>
   <button class="btn" data-act="printGo" data-v="bench"><b>Bench card</b><span>Large type: times, drill names and key points, no ${TERM.surface}s</span></button>
   <button class="btn" data-act="planPdf"><b>📄 Practice PDF file</b><span>Every drill on one page with diagrams, stations and groups, ready to share or print</span></button></div>
   <div class="row"><button class="btn" data-act="closeModal">Cancel</button></div>`); }
export function doPrint(mode){
  if(mode==='sheet'||mode==='bench'){ $('#printArea').className=mode; $('#printArea').innerHTML=mode==='sheet'?printSheet():printBench(); setTimeout(()=>window.print(),60); return; }
  $('#printArea').className='';
  let h=`<h1>${esc(G.plan.name)}</h1><div class="meta">${esc(fmtDate(G.plan.date))}${G.plan.startTime?` · ${clockAt(G.plan.startTime,0)}–${clockAt(G.plan.startTime,sumMin(G.plan))}`:''} · ${G.plan.drills.length} drills · ${sumMin(G.plan)} min</div><div class="legend">${legendH()}</div>`;
  G.plan.drills.forEach((d,i)=>{ h+=`<section class="pd"><h2><span>${i+1}. ${esc(d.name)}</span><span>${G.plan.startTime?drillClock(G.plan,i)+' · ':''}${+d.minutes||0} min</span></h2>${drillSVG(d,'p'+i,0,G.settings.printStyle==='same'?null:G.settings.printStyle)}${stnPrintH(d)}${d.notes?`<div class="pn">${esc(d.notes)}</div>`:''}${Object.keys(d.captions||{}).length?`<ol class="pcap">${Object.keys(d.captions).sort((a,b)=>a-b).map(k=>`<li value="${k}">${esc(d.captions[k])}</li>`).join('')}</ol>`:''}</section>`; });
  $('#printArea').innerHTML=h; setTimeout(()=>window.print(),60);
}
