// ◀ Back button: Android's back button (or swipe), and a browser's Back, close what is open
// on top (a tool flyout, a window, the ⋯ menu, the plans drawer, bench mode) instead of
// leaving the app. Without this, a Home Screen app on Android closes on Back.
//
// How: while anything here is open, one extra history entry (state.clsBack) sits on top of
// the app's page. Back pops it, and popstate closes the topmost open thing. When it is closed
// some other way (✕, a tap outside, Escape), the extra entry is taken off again with
// history.back(), so the next Back still leaves the app as before. Run practice is left alone:
// Back there leaves the app and the practice resumes when it is opened again (run.js).
// A pack opts in by importing this module after bench.js.
import { G } from './g.js';
import { closeFly } from './render.js';
import { closeMenu, closeModal, menuIsOpen } from './menu.js';
import { closeDrawer } from './files.js';
import { benchExit, benchOn } from './bench.js';
import { menu, modal } from './state.js';
import { $ } from './util.js';

// Topmost first: a flyout or window can sit over the menu, the drawer or bench mode.
const BACK_LAYERS=[
  [()=>!!G.fly, closeFly],
  [()=>modal.classList.contains('show'), closeModal],
  [menuIsOpen, closeMenu],
  [()=>$('#drawer').classList.contains('open')&&!!G.sideUp&&G.sideUp(true), ()=>G.sideUp()], // a drill's screen goes back to its practice first
  [()=>{ const d=$('#drawer'); return !!d&&d.classList.contains('open'); }, closeDrawer],
  [benchOn, benchExit],
];
const backOpen=()=>BACK_LAYERS.some(([o])=>o());
let backGuard=false, backSkip=0, backQueued=false;
export function backSync(){
  backQueued=false;
  const open=backOpen();
  if(open&&!backGuard){ try{ history.pushState({...(history.state||{}),clsBack:1},''); backGuard=true; }catch(e){} }
  else if(!open&&backGuard){ backGuard=false; if(history.state&&history.state.clsBack){ backSkip++; history.back(); } }
}
const backLater=()=>{ if(!backQueued){ backQueued=true; queueMicrotask(backSync); } };
addEventListener('popstate',()=>{
  if(backSkip){ backSkip--; backLater(); return; }
  if(!backGuard) return;
  backGuard=false;
  const top=BACK_LAYERS.find(([o])=>o());
  if(top) top[1]();
  backLater(); // something else still open (the menu under a window): guard it again
});
// Watch the things that open and close. #toolFly is added to and taken off <body>.
const backObs=new MutationObserver(backLater);
for(const el of [modal, menu, $('#drawer'), document.body]) if(el) backObs.observe(el,{attributes:true,attributeFilter:['class']});
backObs.observe(document.body,{childList:true});
