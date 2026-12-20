// Phone landscape layout ("rink first"). A phone turned sideways is only 320-430pt tall
// (320 with iPhone Display Zoom, less again under Safari's address bar). The normal
// stacked bars (top bar, toolbar, hint line, snapshot row, play bar) add up to about
// 260pt, which left the rink 10-80pt tall. On a short landscape screen this:
//   - turns the toolbar into a two-across rail down the left side, beside the rink,
//   - slims the top bar and the play bar (camera buttons show their pictures only),
//   - shows the selected-item bar over the top of the rink, and only when something is
//     selected (the "Tap an item..." hint is hidden),
//   - hides the Snapshot row (PNG, PDF and Video are in ⋯ → Download & print), and
//   - adds a ⤢ button on the rink that hides the top bar and the rail for the most rink.
// Every planner gets it. It is CSS only, apart from the ⤢ button and the toolbar flyout,
// which opens beside the rail instead of under it (render.js renderFly).
import { $ } from './util.js';

export const LAND_MQ = '(orientation:landscape) and (max-height:500px)';

(()=>{ const st=document.createElement('style'); st.id='landCss'; st.textContent=`
#lsFocus{display:none}
.fly.side::before{top:var(--ay,20px);left:-7px;border-top:0;border-bottom:1px solid #cbd5e1}
@media ${LAND_MQ}{
 body:not(.bench) #mainCol{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:repeat(5,auto) minmax(0,1fr) auto}
 body:not(.bench) #mainCol>*{grid-column:1/-1;min-width:0}
 body:not(.bench) header{grid-row:1;padding-top:calc(3px + env(safe-area-inset-top));padding-bottom:3px;gap:5px}
 body:not(.bench) #notice{grid-row:2}
 body:not(.bench) #aiDraft{grid-row:3}
 body:not(.bench) #seasonBar{grid-row:4}
 body:not(.bench) #runBar{grid-row:5;padding-top:3px;padding-bottom:3px}
 body:not(.bench) #tools{grid-row:6;grid-column:1}
 body:not(.bench) #stage{grid-row:6;grid-column:2;margin-right:env(safe-area-inset-right)}
 body:not(.bench) #ctx{grid-row:6;grid-column:2;align-self:start;z-index:6;min-height:0;margin:4px 6px 0;padding:3px 6px;border:1px solid var(--line);border-radius:10px;background:rgba(248,250,252,.94);box-shadow:0 2px 10px rgba(15,23,42,.15)}
 body:not(.bench) #ctx:has(>.hint:only-child),body:not(.bench) #ctx:empty{display:none}
 body:not(.bench) #snapBar{display:none}
 body:not(.bench) #animBar{grid-row:7;padding-top:3px;padding-bottom:calc(3px + env(safe-area-inset-bottom));gap:5px}
 header .hb{height:30px;width:34px;font-size:16px}
 #drillSel{height:30px;font-size:14px}
 #viewSeg button{height:26px}
 #tools{display:grid;grid-template-columns:1fr 1fr;align-content:start;overflow-x:hidden;overflow-y:auto;gap:2px;width:calc(112px + env(safe-area-inset-left));padding:4px 3px 4px calc(3px + env(safe-area-inset-left));border-bottom:0;border-right:1px solid var(--line)}
 #tools .tool{min-width:0;height:42px;font-size:9.5px;padding:1px 2px}
 #tools .tool svg{width:26px;height:19px}
 #tools .tool span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #tools .sep{grid-column:1/-1;height:1px;margin:2px 6px}
 #animBar .ab{height:32px}
 #animBar .camseg button{height:32px;min-width:44px;font-size:0;gap:0}
 #animBar .camseg button svg{width:32px;height:19px}
 #animBar #speedSel{height:32px}
 #lsFocus{display:block;position:absolute;left:6px;bottom:6px;z-index:5;width:36px;height:36px;border:1px solid #cbd5e1;border-radius:10px;background:rgba(255,255,255,.92);font-size:18px;line-height:1;color:#334155;box-shadow:0 2px 8px rgba(0,0,0,.15)}
 body.lsFocus header,body.lsFocus #tools,body.lsFocus #ctx{display:none!important}
 body.lsFocus #stage{margin-left:env(safe-area-inset-left)}
 body.bench #lsFocus{display:none}
}
@media print{#lsFocus{display:none!important}}`; document.head.append(st); })();

// ⤢ on the rink: hide the top bar and the tool rail (landscape phones only; the button is
// hidden elsewhere, and the class does nothing outside the media query).
(()=>{ const stage=$('#stage'); if(!stage) return;
  stage.insertAdjacentHTML('beforeend','<button id="lsFocus" type="button" aria-pressed="false" aria-label="Show more rink" title="Show more rink">⤢</button>');
  const b=$('#lsFocus');
  const set=on=>{ document.body.classList.toggle('lsFocus',on); b.setAttribute('aria-pressed',on); b.textContent=on?'⤡':'⤢';
    b.title=b.ariaLabel=on?'Show the tools':'Show more rink'; };
  b.addEventListener('click',()=>set(!document.body.classList.contains('lsFocus')));
  // Turning back to portrait brings the bars back, so the app never looks broken there.
  matchMedia(LAND_MQ).addEventListener('change',e=>{ if(!e.matches) set(false); });
})();
