// 🎬 Video tutorials: ⋯ → Help → 🎬 Video tutorials opens a window listing short
// narrated videos for this sport, and plays the one tapped right there.
//
// The videos are made by tools/tutorials/record.mjs, which acts each tutorial out in the real
// app and writes <sport>/tutorials/*.mp4 + *.vtt + tutorials.json. This module only reads that
// list, so a new or re-recorded tutorial shows up with no app change. Phones get the iPhone-sized
// video (portrait), wider screens the Mac one. Videos stream from the site and are not in the
// service worker's cache (they would bloat the offline copy), so offline shows a short note.
// A pack opts in by importing this module before stats.js.
import { G } from './g.js';
import { ACT } from './actions.js';
import { MENU_SUBS, closeMenu, openModal } from './menu.js';
import { esc } from './util.js';
import { SPORT } from 'sport/sport.js';

// Beside the built app it is tutorials/; beside src/app.html (source-module test runs) one folder up.
const TUT_DIR=/\/src\/app\.html$/.test(location.pathname)?'../tutorials/':'tutorials/';
// A page with its own videos names its own list (hockey.html?officials: G.tutFile='officials.json').
let tutList=null;
// add the row to ⋯ → Help, after "How to use"
{ const base=MENU_SUBS.help[2]; MENU_SUBS.help[2]=()=>{ const l=base(), i=l.findIndex(r=>r[0]==='help'); l.splice(i+1,0,['tutorials','🎬','Video tutorials','Watch how, with a voice']); return l; }; }

const tutDevice=()=>innerWidth<700?'iphone':'mac';
// this screen's size of a video; a tutorial with its own Android one (Add to Home Screen) plays that on Android
const tutVideo=t=>(/Android/.test(navigator.userAgent)&&t.videos.android)||t.videos[tutDevice()]||Object.values(t.videos)[0];
const tutTime=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
async function tutLoad(){
  if(tutList) return tutList;
  const r=await fetch(TUT_DIR+(G.tutFile||'tutorials.json'),{cache:'no-cache'});
  if(r.status===404) return tutList=[];          // no videos for this sport yet
  if(!r.ok) throw new Error(r.status);
  return tutList=(await r.json()).tutorials||[];
}
export async function openTutorials(){ closeMenu();
  openModal(`<h3>🎬 Video tutorials</h3><div class="tutlist"><p class="note">Loading…</p></div>`);
  let list; try{ list=await tutLoad(); }catch(e){ list=null; }
  const box=document.querySelector('#modal .tutlist'); if(!box) return;
  if(!list){ box.innerHTML=`<p class="note">Tutorials stream from the site, so they need an internet connection. Try again when you're online.</p><div class="row"><button class="btn" data-act="closeModal">Close</button></div>`; return; }
  let grp=null; // a heading each time the group changes (the list is in order)
  box.innerHTML=(list.length?list.map(t=>{ const v=tutVideo(t);
    const h=t.group&&t.group!==grp?`<div class="tutgrp">${esc(grp=t.group)}</div>`:'';
    return h+`<button class="tutrow" data-act="tutPlay" data-v="${esc(t.id)}">${v.poster?`<img class="tutimg" src="${TUT_DIR+v.poster}" alt="">`:''}<span class="tutplay">▶</span><span><b>${esc(t.title)}</b><small>${esc(t.blurb||'')}</small></span><span class="tutlen">${tutTime(v.seconds)}</span></button>`; }).join('')
    :`<p class="note">No tutorials for ${esc(SPORT.name)} yet.</p>`)
    +`<div class="row"><button class="btn" data-act="closeModal">Close</button></div>`;
}
function tutPlay(id){
  const t=(tutList||[]).find(x=>x.id===id); if(!t) return;
  const v=tutVideo(t);
  openModal(`<h3>🎬 ${esc(t.title)}</h3>
    <video class="tutvid ${v.h>v.w?'tall':''}" src="${TUT_DIR+v.mp4}" controls playsinline autoplay preload="metadata"${v.poster?` poster="${TUT_DIR+v.poster}"`:''}><track kind="captions" srclang="en" label="English" src="${TUT_DIR+v.vtt}"></video>
    <p class="note">The words are on the video too, so it works with the sound off.</p>
    <div class="row"><button class="btn" data-act="tutorials">‹ All tutorials</button><button class="btn pri" data-act="closeModal">Done</button></div>`);
}
ACT.tutorials=()=>openTutorials();
ACT.tutPlay=(el)=>tutPlay(el&&el.dataset?el.dataset.v:el);

(()=>{ const st=document.createElement('style'); st.textContent=`.tutlist{display:flex;flex-direction:column;gap:8px;margin-top:6px}
.tutrow{display:flex;align-items:center;gap:12px;text-align:left;width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:#fff;cursor:pointer;font:inherit;color:inherit}
.tutgrp{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#64748b;margin:8px 2px 0}.tutgrp:first-child{margin-top:0}
.tutrow:hover{background:#f8fafc}.tutrow b{display:block}.tutrow small{display:block;color:#64748b;margin-top:2px}
.tutrow{position:relative}.tutimg{flex:none;width:96px;height:60px;object-fit:cover;object-position:top;border-radius:8px}.tutimg+.tutplay{position:absolute;left:41px;top:50%;transform:translateY(-50%);width:30px;height:30px;font-size:12px;opacity:.92}
.tutplay{flex:none;width:38px;height:38px;border-radius:50%;background:#c8102e;color:#fff;display:grid;place-items:center;font-size:15px}
.tutlen{margin-left:auto;color:#64748b;font-size:13px;font-variant-numeric:tabular-nums}
.mcard:has(.tutvid:not(.tall)){width:min(94vw,1000px);max-width:none}
@media (max-width:420px){.tutimg{width:64px;height:44px}.tutimg+.tutplay{left:27px;width:26px;height:26px}}
.tutvid{display:block;width:100%;max-height:70vh;border-radius:10px;background:#0b1f3a;margin:6px 0}.tutvid.tall{width:auto;margin:6px auto;max-height:66vh;max-width:100%}`;
  document.head.appendChild(st); })();
