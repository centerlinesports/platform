// Display settings for each device: colorblind-safe colors, bigger controls
// and text, and reduced motion. Saved in localStorage (zr-access).
import { COLORS } from './race.js';

// Okabe-Ito colors, which stay distinct for the common kinds of color blindness.
export const SAFE_COLORS = ['#D55E00', '#0072B2', '#F0E442', '#009E73', '#CC79A7', '#E69F00', '#56B4E9', '#8c8c8c'];

const KEY = 'zr-access';
const prefersReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const saved = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
})();
export const access = { colorblind: false, big: false, reduceMotion: prefersReduced, ...saved };
const listeners = new Set();

export const colorFor = (num) => (access.colorblind ? SAFE_COLORS : COLORS)[num - 1] ?? '#888';

export function onAccessChange(fn) {
  listeners.add(fn);
}

function apply() {
  const b = document.body.classList;
  b.toggle('colorblind', access.colorblind);
  b.toggle('big-ui', access.big);
  b.toggle('reduce-motion', access.reduceMotion);
}

export function setAccess(key, value) {
  access[key] = value;
  try {
    localStorage.setItem(KEY, JSON.stringify(access));
  } catch {
    /* private mode */
  }
  apply();
  for (const fn of listeners) fn(key);
}

// Three checkboxes, for the big screen's Display panel and the phone's Controls.
export function displayOptions() {
  const wrap = document.createElement('div');
  wrap.className = 'display-options';
  const rows = [
    ['colorblind', 'Colorblind-safe colors', 'Resurfacers and badges use colors that stay easy to tell apart.'],
    ['big', 'Bigger controls and text', 'Larger buttons, standings and numbers.'],
    ['reduceMotion', 'Reduce motion', 'Fewer camera cuts and no spinning or flashing effects.'],
  ];
  for (const [key, label, note] of rows) {
    const l = document.createElement('label');
    l.className = 'check';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = !!access[key];
    input.addEventListener('change', () => setAccess(key, input.checked));
    l.append(input, ` ${label}`);
    const n = document.createElement('div');
    n.className = 'settings-note';
    n.textContent = note;
    wrap.append(l, n);
  }
  return wrap;
}

apply();
