// ⌂ Apps / ⌂ Home: a way back to where a Home Screen launch started.
//
// A coach who adds centerlinesports.app to the Home Screen gets the app folder (apps/index.html),
// or the main page if they chose "Full website" there. Tapping an app opens it inside that same
// Home Screen app, which has no Safari back button, so each app shows this button to get back:
//   - Apps (four squares) → /apps/ when the folder was the last home view (cls.view = "apps"),
//   - Home (a house)      → /?site when it was the main page (cls.view = "site").
// It shows only when the page runs as a Home Screen app (navigator.standalone on iOS,
// display-mode elsewhere) and cls.view is set. /apps/ sets "apps" on every visit; "Full website"
// and any main-page visit from the Home Screen set "site". A planner added to the Home Screen on
// its own has its own storage on iOS, so it never sees cls.view and shows no button.
// Tests can force it with window.__appsHome = true (folder) or 'site' (main page).
//
// No dependencies. Used by the planners (shared/planner/appshome.js), Golf (golf/appshome.js,
// a copy made by golf/build.mjs) and Zamboni Race (zamboni-race/public/appshome.js, a copy its tests check).
// Top-level names start with appsHome: the planner build joins every module into one script.

// 'apps', 'site', or '' when there's no Home Screen home to go back to.
export function appsHomeView() {
  if (window.__appsHome) return window.__appsHome === 'site' ? 'site' : 'apps';
  try {
    const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
    const view = localStorage.getItem('cls.view');
    return standalone && (view === 'apps' || view === 'site') ? view : '';
  } catch (e) { return ''; }
}
export function appsHomeOn() { return !!appsHomeView(); }

const appsHomeIcons = {
  apps: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="2.2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2.2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2.2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2.2"/></svg>',
  site: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.2 2.6 11a1 1 0 0 0 1.3 1.5L5 11.6V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-8.4l1.1.9a1 1 0 0 0 1.3-1.5L12 3.2Z"/></svg>',
};

// A link back home with its icon and word (Apps or Home), or null when it shouldn't show.
// cls: the app's own button class, so it matches the bar it sits in.
export function appsHomeButton(cls) {
  const view = appsHomeView();
  if (!view) return null;
  const apps = view === 'apps';
  const a = document.createElement('a');
  a.href = apps ? '/apps/' : '/?site';
  a.className = 'apps-home' + (cls ? ' ' + cls : '');
  a.title = apps ? 'All apps' : 'Center Line home';
  a.setAttribute('aria-label', apps ? 'Apps: back to all Center Line apps' : 'Home: back to the Center Line home page');
  a.innerHTML = appsHomeIcons[view] + '<span>' + (apps ? 'Apps' : 'Home') + '</span>';
  return a;
}
