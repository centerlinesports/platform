// The version tag, the Help overlay and the once-per-version "What's new" popup,
// shared by the big screen and the phones. What a device has seen is kept in
// localStorage, so each Mac, iPad and iPhone gets the popup once.
import { VERSION, unseenChanges } from './version.js';

const SEEN_KEY = 'zr-seen-version';

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// Fill every [data-version] element with "v1.1.0".
export function showVersion() {
  for (const e of document.querySelectorAll('[data-version]')) e.textContent = `v${VERSION}`;
}

// Help opens over the game in a frame, so a phone stays connected to the race.
let helpLayer = null;
export function openHelp(section = '') {
  if (!helpLayer) {
    helpLayer = el('div', 'help-layer');
    helpLayer.setAttribute('role', 'dialog');
    helpLayer.setAttribute('aria-modal', 'true');
    helpLayer.setAttribute('aria-label', 'Help');
    const bar = el('div', 'help-bar');
    bar.append(el('strong', '', 'Zamboni Race Help'));
    const close = el('button', 'primary', 'Close');
    close.type = 'button';
    close.addEventListener('click', () => helpLayer.classList.add('hidden'));
    bar.append(close);
    const frame = el('iframe');
    frame.title = 'Help';
    helpLayer.append(bar, frame);
    document.body.append(helpLayer);
  }
  helpLayer.querySelector('iframe').src = `help.html?embedded=1${section ? `#${section}` : ''}`;
  helpLayer.classList.remove('hidden');
}

export function wireHelpButtons() {
  for (const b of document.querySelectorAll('[data-help]')) {
    b.addEventListener('click', (e) => {
      e.preventDefault();
      openHelp(b.dataset.help);
    });
  }
}

// Show the popup if this device hasn't seen this version yet. Returns true if shown.
export function maybeShowWhatsNew({ storage = localStorage } = {}) {
  let seen = null;
  try {
    seen = storage.getItem(SEEN_KEY);
  } catch {
    return false; // private mode with storage off: skip rather than nag every time
  }
  const changes = unseenChanges(seen);
  const markSeen = () => {
    try {
      storage.setItem(SEEN_KEY, VERSION);
    } catch {
      /* ignore */
    }
  };
  if (!changes.length) return markSeen(), false;

  const layer = el('div', 'whats-new');
  layer.setAttribute('role', 'dialog');
  layer.setAttribute('aria-modal', 'true');
  layer.setAttribute('aria-labelledby', 'whats-new-title');
  const card = el('div', 'whats-new-card');
  const h = el('h2', '', seen ? 'What’s new' : 'Welcome to Zamboni Race');
  h.id = 'whats-new-title';
  card.append(h, el('div', 'whats-new-version', `Version ${VERSION}`));
  const list = el('div', 'whats-new-list');
  for (const c of changes) {
    if (changes.length > 1) list.append(el('h3', '', `${c.version} · ${c.title}`));
    else list.append(el('h3', '', c.title));
    const ul = el('ul');
    for (const item of c.items) ul.append(el('li', '', item));
    list.append(ul);
  }
  card.append(list);
  const buttons = el('div', 'whats-new-buttons');
  const help = el('button', '', 'See all features');
  help.type = 'button';
  const ok = el('button', 'primary', 'Got it');
  ok.type = 'button';
  const close = () => {
    markSeen();
    layer.remove();
  };
  help.addEventListener('click', () => {
    close();
    openHelp();
  });
  ok.addEventListener('click', close);
  buttons.append(help, ok);
  card.append(buttons);
  layer.append(card);
  document.body.append(layer);
  ok.focus();
  return true;
}
