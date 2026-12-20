// ⌂ Apps / ⌂ Home button at the left of the top bar: back to the app folder (/apps/) or the main
// page, whichever this planner was opened from on the Home Screen. See shared/apps-home.js.
import { appsHomeButton } from '../apps-home.js';

const appsHomeBtn = appsHomeButton('hb');
if (appsHomeBtn) {
  const bar = document.querySelector('#mainCol > header');
  if (bar) {
    const css = document.createElement('style');
    // Icon only on phones (the bar is full there); icon and word from 600px up.
    css.textContent = '.apps-home.hb{display:inline-flex;align-items:center;justify-content:center;gap:5px;text-decoration:none;-webkit-touch-callout:none}'
      + '.apps-home.hb span{display:none;font-size:14px;font-weight:600}'
      // The bar is already full on a 320-wide phone: let the view buttons (Full/Half/…) scroll
      // sideways instead of pushing ⋯ off the screen.
      + 'header.has-apps #viewSeg{min-width:0;flex-shrink:1;overflow-x:auto;scrollbar-width:none}header.has-apps #viewSeg::-webkit-scrollbar{display:none}header.has-apps #viewSeg>button{flex:0 0 auto}'
      + '@media (min-width:600px){.apps-home.hb{width:auto;padding:0 11px}.apps-home.hb span{display:inline}}';
    document.head.append(css);
    bar.classList.add('has-apps');
    bar.insertBefore(appsHomeBtn, bar.firstChild);
  }
}
