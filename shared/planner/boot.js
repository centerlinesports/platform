// Startup every sport shares: check settings, load plans, draw, then the extras.
import { G } from './g.js';
import { SURFACE_STYLES } from 'sport/markup.js';
import { applyPanel, autoBackup, justUpdated, renderNotice, verTagH } from './menu.js';
import { renderAll } from './render.js';
import { runResume } from './run.js';
import { checkHashDrill } from './share.js';
import { SPORT } from 'sport/sport.js';
import { loadDB, store } from './storage.js';
import { bootSync } from './sync.js';
import { migrateSettings } from 'sport/ui.js';
import { $ } from './util.js';

/* ================= startup ================= */
export function startPlanner(){
  G.settings.center={type:'none',text:'',initials:'',image:null,...(G.settings.center||{})};
  // The version, at the right end of the bottom bar. It shows only where the bar has room
  // for it (Mac, iPad landscape), so it never pushes the play controls off screen.
  const bar=$('#animBar'); bar.insertAdjacentHTML('beforeend',verTagH()); const ver=bar.lastElementChild;
  const fitVer=()=>{ ver.hidden=false; ver.hidden=bar.scrollWidth>bar.clientWidth+1; };
  // Measured on the next frame, not inside the observer: fitVer briefly shows the tag, which resizes
  // the observed play controls, and doing that inside the callback made WebKit report a ResizeObserver loop.
  let fitQ=0; const ro=new ResizeObserver(()=>{ if(!fitQ) fitQ=requestAnimationFrame(()=>{ fitQ=0; fitVer(); }); }); for(const el of [bar,...bar.children]) if(el!==ver) ro.observe(el); // the step label grows once a drill loads
  migrateSettings(); // the sport pack's fixes for settings saved by older versions (ui.js)
  const sk=SPORT.styleKey; if(!SURFACE_STYLES[G.settings[sk]]) G.settings[sk]=SPORT.styleDefault;
  if(G.settings.printStyle!=='same'&&!SURFACE_STYLES[G.settings.printStyle]) G.settings.printStyle='same';
  applyPanel(); // plans panel: shown, hidden or auto-hide (menu.js)
  boot();
  // Console and test hooks: window.plan, window.drill, etc. read and write the shared state.
  for (const k of Object.keys(G)) Object.defineProperty(window, k, { get: () => G[k], set: v => { G[k] = v; }, configurable: true });
}
async function boot(){
  G.db=await loadDB();
  G.plan=G.db.plans.find(p=>p.id===G.db.cur)||G.db.plans[0];
  G.drill=G.plan.drills.find(d=>d.id===G.db.curDrill)||G.plan.drills[0];
  if(store.down){ G.editMode=false; G.histDrill=G.drill; renderAll(); renderNotice(); bootExtras(); return; } // saved plans didn't open: view only, no sync (storage.js)
  G.histDrill=G.drill; renderAll(); renderNotice(); justUpdated(); bootExtras(); runResume(); checkHashDrill(); bootSync(); setTimeout(autoBackup,4000);
  try{ if(navigator.storage&&navigator.storage.persisted){ store.persisted=await navigator.storage.persisted(); if(!store.persisted&&navigator.storage.persist) store.persisted=await navigator.storage.persist(); } }catch(e){}
}
function bootExtras(){
  // No offline worker for the unbuilt modules in src/ (see build.mjs): it would serve stale code while you edit.
  if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&!/\/src\/app\.html$/.test(location.pathname)){
    navigator.serviceWorker.addEventListener('message',e=>{ if(e.data&&e.data.type==='update-ready'){ G.updateReady=true; renderNotice(); } });
    navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{ const c=navigator.serviceWorker.controller; if(c) c.postMessage('hello'); }).catch(()=>{});
  }
}
