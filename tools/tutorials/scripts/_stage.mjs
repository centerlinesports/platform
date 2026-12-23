// A drawn phone or Mac around the real app, for the Add to Home Screen video (03-home-screen.mjs).
//
// Plain language: the taps in that video happen in Safari's, Chrome's and the Mac's own menus, which a web
// page can't open or film. So the app itself is a real picture of the planner, and everything around it
// (address bar, menus, Home Screen) is drawn here to match, with plain stand-ins for other apps' icons.
//
// Technical: appShot() photographs the running planner at the size the browser leaves it, then stage() swaps
// the page for a plain HTML scene. CSS transitions don't follow the recorder's fake clock, so every movement
// (slide, cam) is set frame by frame. A real screen recording can replace any of these: see README.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const file64 = (f, type = 'image/png') => `data:${type};base64,${fs.readFileSync(path.join(ROOT, f)).toString('base64')}`;

// the planner as it looks at w × h: {src, and where `sel` is on it}
export async function appShot(t, w, h, sel) {
  await t.page.setViewportSize({ width: w, height: h }); await t.page.clock.runFor(1500);
  const box = sel ? await t.page.locator(sel).first().boundingBox() : null;
  const src = `data:image/jpeg;base64,${(await t.page.screenshot({ type: 'jpeg', quality: 92 })).toString('base64')}`;
  await t.page.setViewportSize(t.dev.viewport);
  return { src, box, w, h };
}
const CSS = `*{box-sizing:border-box;margin:0;padding:0}#frame{position:fixed;inset:0;overflow:clip}html,body{overflow:clip;height:100%;background:#0b1f3a;font-family:Inter,system-ui,sans-serif;color:#111;-webkit-font-smoothing:antialiased}
#stage{position:absolute;inset:0;transform-origin:0 0;overflow:clip}#stage>*{position:absolute}/* clip, not hidden: nothing may scroll it, or the camera is off */.off{visibility:hidden}svg{display:block}
.shot{display:block}.hit{position:absolute}.ln{height:1px;background:rgba(60,60,67,.18)}`;
export async function stage(t, html, css = '') {
  await t.page.goto('about:blank');
  await t.page.setContent(`<!doctype html><meta name="viewport" content="width=device-width"><style>${CSS}${css}</style><div id="frame"><div id="stage">${html}</div></div>`);
  t.cam = { x: 0, y: 0, s: 1 };
}
const ease = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
export async function anim(t, sec, fn, arg) {
  const n = Math.max(1, Math.round(sec * 30));
  for (let i = 1; i <= n; i++) { await t.page.evaluate(fn, [ease(i / n), arg]); await t.frame(); }
}
export const show = (t, ...sels) => t.js(l => l.forEach(s => document.querySelector(s).classList.remove('off')), sels);
export const hide = (t, ...sels) => t.js(l => l.forEach(s => document.querySelector(s).classList.add('off')), sels);
// a sheet slides up from below (or back down); a menu grows out of its corner (transform-origin in its css)
export const slideUp = async (t, sel, sec = .4) => { await show(t, sel); await anim(t, sec, ([k, s]) => { document.querySelector(s).style.transform = `translateY(${(1 - k) * 105}%)`; }, sel); };
export const slideDown = async (t, sel, sec = .3) => { await anim(t, sec, ([k, s]) => { document.querySelector(s).style.transform = `translateY(${k * 105}%)`; }, sel); await hide(t, sel); };
export const grow = async (t, sel, sec = .25) => { await show(t, sel); await anim(t, sec, ([k, s]) => { const e = document.querySelector(s); e.style.opacity = k; e.style.transform = `scale(${.4 + .6 * k})`; }, sel); };
export const fade = async (t, sel, sec = .35) => { await show(t, sel); await anim(t, sec, ([k, s]) => { document.querySelector(s).style.opacity = k; }, sel); };
// the camera: zoom so `sel` is in the middle at `s` times its size (never past the edges); cam(t) goes back to the whole screen
export async function cam(t, sel, s = 2, sec = .55) {
  const c = t.cam, { width: W, height: H } = t.dev.viewport; let to = { x: 0, y: 0, s: 1 };
  if (sel) { const b = await t.page.locator(sel).first().boundingBox(), cx = (b.x + b.width / 2 - c.x) / c.s, cy = (b.y + b.height / 2 - c.y) / c.s;
    to = { s, x: Math.min(0, Math.max(W - W * s, W / 2 - cx * s)), y: Math.min(0, Math.max(H - H * s, H / 2 - cy * s)) }; }
  await anim(t, sec, ([k, [a, b]]) => { const m = (p, q) => p + (q - p) * k; document.querySelector('#stage').style.transform = `translate(${m(a.x, b.x)}px,${m(a.y, b.y)}px) scale(${m(a.s, b.s)})`; }, [c, to]);
  t.cam = to;
}
// the app grows from its icon to the whole screen
export async function openFrom(t, icon, sel, sec = .45) {
  const { b, c } = await t.js(([i, s]) => { const e = document.querySelector(s); e.classList.remove('off'); e.style.transform = ''; const r = q => { const x = q.getBoundingClientRect(); return { x: x.x, y: x.y, w: x.width, h: x.height }; }; return { b: r(document.querySelector(i)), c: r(e) }; }, [icon, sel]);
  await anim(t, sec, ([k, [sel, b, c]]) => { const e = document.querySelector(sel), m = (p, q) => p + (q - p) * k; e.style.transformOrigin = '0 0'; e.style.opacity = Math.min(1, k * 3);
    e.style.transform = `translate(${m(b.x - c.x, 0)}px,${m(b.y - c.y, 0)}px) scale(${m(b.w / c.w, 1)},${m(b.h / c.h, 1)})`; }, [sel, b, c]);
}
export const noFinger = t => t.finger(t.fx, t.fy, { hide: true });
/* ---- line icons ---- */
const I = (d, s = 22, w = 1.8) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ic = {
  share: s => I('<path d="M8 9H6.5A1.5 1.5 0 0 0 5 10.5v9A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 17.5 9H16M12 14V3m-3.5 3.5L12 3l3.5 3.5"/>', s),
  add: s => I('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>', s),
  dots: s => I('<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></g>', s),
  vdots: s => I('<g fill="currentColor" stroke="none"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></g>', s),
  back: s => I('<path d="m15 5-7 7 7 7"/>', s), fwd: s => I('<path d="m9 5 7 7-7 7"/>', s), down: s => I('<path d="m5 9 7 7 7-7"/>', s),
  reload: s => I('<path d="M19 12a7 7 0 1 1-2-5l2 2m0-5v5h-5"/>', s), lock: s => I('<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>', s),
  book: s => I('<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>', s), mark: s => I('<path d="M7 4h10v16l-5-4-5 4z"/>', s),
  plus: s => I('<path d="M12 5v14M5 12h14"/>', s), copy: s => I('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', s),
  tabs: s => I('<rect x="4" y="8" width="12" height="12" rx="2"/><path d="M8 8V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-3"/>', s), find: s => I('<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>', s),
  star: s => I('<path d="m12 4 2.5 5.2 5.5.8-4 4 1 5.6-5-2.7-5 2.7 1-5.6-4-4 5.5-.8z"/>', s), clock: s => I('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', s),
  dl: s => I('<path d="M12 4v11m-4-4 4 4 4-4M5 20h14"/>', s), phone: s => I('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M12 7v6m-2.5-2.5L12 13l2.5-2.5"/>', s),
  print: s => I('<path d="M7 9V4h10v5M7 17H4v-8h16v8h-3M7 14h10v6H7z"/>', s), home: s => I('<path d="m4 11 8-7 8 7v9H4z"/>', s),
};
// Home Screen stand-ins: plain colored tiles, not other companies' icons
export const tiles = (n, cls) => ['#f59e0b', '#3b82f6', '#22c55e', '#ec4899', '#64748b', '#14b8a6', '#8b5cf6', '#ef4444', '#0ea5e9', '#a3a3a3', '#84cc16'].slice(0, n).map(c => `<div class="${cls}"><i style="background:linear-gradient(${c},color-mix(in srgb,${c} 78%,#000))"></i><u></u></div>`).join('');
