// Install as an app: registers the service worker, and gives the start page an
// Install button. Chrome and Edge (Android, Mac, PC) show their own install
// prompt; Safari has none, so the button explains Add to Home Screen instead.
export const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

let deferred = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e;
});

export function installHelp() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const mac = /Macintosh/.test(ua) && !ios;
  if (ios) return 'In Safari, tap the Share button, then Add to Home Screen. Open Zamboni Race from its icon and it runs full screen like an app.';
  if (mac && /Safari/.test(ua) && !/Chrome/.test(ua)) return 'In Safari on a Mac, choose File › Add to Dock.';
  return 'In Chrome or Edge, use the install icon at the right of the address bar, or the menu › Install Zamboni Race.';
}

// Wire a button: prompt where the browser can, otherwise show the steps in `note`.
export function wireInstallButton(button, note) {
  if (!button) return;
  if (installed) {
    button.classList.add('hidden');
    return;
  }
  button.addEventListener('click', async () => {
    if (deferred) {
      deferred.prompt();
      await deferred.userChoice.catch(() => {});
      deferred = null;
      return;
    }
    note.textContent = installHelp();
    note.classList.remove('hidden');
  });
}

// Landscape lock for the big screen. Only Android Chrome allows it, and only in
// full screen; everywhere else this quietly does nothing.
export function lockLandscape() {
  screen.orientation?.lock?.('landscape').catch(() => {});
}
