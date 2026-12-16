// Phone buzzes. Android Chrome supports navigator.vibrate. iPhone Safari has
// no vibrate, but iOS 18 and later give a light tap when a switch-style checkbox
// is toggled, so we toggle a hidden one. Safari decides when that tap plays, so
// on iPhone it's a gentle best effort.
const KEY = 'zr-haptics';
let on = localStorage.getItem(KEY) !== 'off';
let iosSwitch = null;

export const hapticsOn = () => on;
export function setHaptics(value) {
  on = value;
  localStorage.setItem(KEY, on ? 'on' : 'off');
}

function iosTap() {
  if (!iosSwitch) {
    const label = document.createElement('label');
    label.setAttribute('aria-hidden', 'true');
    label.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.tabIndex = -1;
    label.append(input);
    document.body.append(label);
    iosSwitch = label;
  }
  iosSwitch.click();
}

const PATTERNS = {
  bump: [30],
  wall: [45],
  turbo: [20, 40, 20, 40, 60],
  puck: [80],
  puddle: [25, 30, 25],
  slush: [15, 20, 15, 20, 15],
  finish: [100, 60, 160],
  count: [15],
  go: [60],
};

export function buzz(kind) {
  if (!on) return;
  const pattern = PATTERNS[kind] ?? [30];
  if (typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern);
    return;
  }
  // iPhone: one tap per pulse in the pattern, up to three.
  const taps = Math.min(3, Math.ceil(pattern.length / 2));
  for (let i = 0; i < taps; i++) setTimeout(iosTap, i * 90);
}
