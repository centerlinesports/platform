// ⌂ Apps: a way back to the Center Line app folder (/apps/).
//
// A coach who adds centerlinesports.app to the Home Screen gets the app folder (apps/index.html).
// Tapping an app there opens it inside that same Home Screen app, which has no Safari back
// button, so each app shows this button to get back to the folder. It shows only when:
//   - the page runs as a Home Screen app (navigator.standalone on iOS, display-mode elsewhere), and
//   - the folder was the last view chosen on this device (localStorage cls.view = "apps", which
//     /apps/ sets on every visit and "Full website" changes to "site").
// A planner added to the Home Screen on its own has its own storage on iOS, so it never sees
// cls.view and shows no button. Tests can force it with window.__appsHome = true.
//
// No dependencies. Used by the planners (shared/planner/appshome.js), Golf (golf/appshome.js,
// a copy made by golf/build.mjs) and Zamboni Race (zamboni-race/public/appshome.js, a copy its tests check).
// Top-level names start with appsHome: the planner build joins every module into one script.
export function appsHomeOn() {
  if (window.__appsHome) return true;
  try {
    const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
    return standalone && localStorage.getItem('cls.view') === 'apps';
  } catch (e) { return false; }
}

const appsHomeIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="2.2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2.2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2.2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2.2"/></svg>';

// A link to /apps/ with the 4-square icon and the word "Apps", or null when it shouldn't show.
// cls: the app's own button class, so it matches the bar it sits in.
export function appsHomeButton(cls) {
  if (!appsHomeOn()) return null;
  const a = document.createElement('a');
  a.href = '/apps/';
  a.className = 'apps-home' + (cls ? ' ' + cls : '');
  a.title = 'All apps';
  a.setAttribute('aria-label', 'Apps: back to all Center Line apps');
  a.innerHTML = appsHomeIcon + '<span>Apps</span>';
  return a;
}
