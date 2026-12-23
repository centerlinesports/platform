// Video tutorial recorder for the Center Line Sports planners.
//
// Plain language: a tutorial is a short script ("say this, tap that, drag here"). This tool opens
// the real app in a hidden browser at Mac and iPhone sizes, acts the script out with a visible
// tap highlight, records every frame, reads the words aloud with an offline voice, puts the words
// on screen as captions, and joins it all into an MP4. Re-run it after a UI change and the videos
// match the app again; if a button moved or was renamed, the script fails like a test does.
//
// Technical: Playwright + a fake page clock (page.clock) so animations advance exactly one video
// frame per screenshot (deterministic, no dropped frames on a slow CI box). Frames are JPEGs joined
// with ffmpeg's concat demuxer (each with its own duration, so "hold" frames cost nothing). Narration
// is Piper TTS (neural, offline, runs from tools/tutorials/.cache via setup.sh) or macOS `say`.
// Captions are an ASS subtitle file burned into a strip under the app (libass wraps the lines),
// plus a WebVTT file for the in-app <video> player.
//
//   ./setup.sh                                   (once: downloads the Piper voice)
//   node record.mjs                              (every script, every sport it lists, Mac + iPhone)
//   node record.mjs --sport hockey --only create-drill --device iphone
//   node record.mjs --publish                    (also copies MP4/VTT + tutorials.json into <sport>/tutorials/)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const ONLY = arg('only'), SPORT = arg('sport'), DEVICE = arg('device'), PUBLISH = !!arg('publish');
const VOICE = process.env.VOICE || 'en-us-lessac-medium';
const FPS = 30;
const SITE = 'https://centerlinesports.app';
// DRY=1: no video, just one screenshot per step into out/dry/ (a fast storyboard while writing a script)
const DRY = !!process.env.DRY;

// Mac at 1× (1440×900) and an iPhone with Display Zoom (320 pt wide) at 2×. strip = caption bar height in video pixels.
export const DEVICES = {
  mac: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, strip: 132, font: 34, small: 20, finger: 34 },
  iphone: { viewport: { width: 320, height: 693 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, strip: 210, font: 34, small: 22, finger: 40 },
  // only for scripts that list it in `devices` (03-home-screen: installing is different on Android)
  android: { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, strip: 230, font: 37, small: 24, finger: 42 },
};

// ---------- a tiny static server for the repo (the planners are plain files) ----------
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.css': 'text/css', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0].split('#')[0]));
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, body) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(body);
  });
});

// Playwright's Chromium can't play H.264, so the signal clips are handed over as VP9 (kept in .cache/)
function vp9(f) {
  const out = path.join(here, '.cache', 'vp9', path.basename(f, '.mp4') + '-' + Math.round(fs.statSync(f).mtimeMs) + '.webm');
  if (!fs.existsSync(out)) { fs.mkdirSync(path.dirname(out), { recursive: true }); const tmp = out + '.' + process.pid + '.webm'; execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', f, '-c:v', 'libvpx-vp9', '-crf', '18', '-b:v', '0', '-g', '6', '-cpu-used', '5', '-an', tmp]); fs.renameSync(tmp, out); }
  return out;
}

// ---------- narration ----------
// what the voice should say for symbols the captions show
const sayable = text => text.replace(/[⋯⋮]/g, 'the three dots').replace(/\s*→\s*/g, ', then ').replace(/[＋+](?=\s*\w)/g, 'plus ').replace(/⌘/g, 'Command ')
  .replace(/\bPNG\b/g, 'P N G').replace(/\bPDF\b/g, 'P D F').replace(/\b3D\b/g, '3 D').replace(/\bAI\b/g, 'A I')
  .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}▶︎⏸⏮]/gu, '').replace(/\s+/g, ' ').trim();
function speak(text, wav) {
  text = sayable(text);
  const cache = path.join(here, '.cache');
  const piper = process.env.PIPER || path.join(cache, 'piper', 'piper');
  if (fs.existsSync(piper)) {
    const vdir = path.join(cache, 'voice-' + VOICE), model = fs.readdirSync(vdir).find(f => f.endsWith('.onnx'));
    execFileSync(piper, ['-m', path.join(vdir, model), '-f', wav, '--length_scale', process.env.PACE || '1.0', '--sentence_silence', '0.25'], { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
  } else if (process.platform === 'darwin') {   // Mac fallback: the system voice
    execFileSync('say', ['-o', wav, '--data-format=LEI16@22050', text]);
  } else throw new Error('No voice: run ./setup.sh (or set PIPER=)');
  // same format for every clip so they join cleanly
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, '-ar', '22050', '-ac', '1', wav + '.n.wav']); fs.renameSync(wav + '.n.wav', wav);
  return +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]).toString();
}

// ---------- the recorder each script drives ----------
class Take {
  constructor(page, dev, devName, sport, work) {
    Object.assign(this, { page, dev, devName, sport, work });
    this.phone = !!dev.isMobile; this.frames = []; this.scenes = []; this.n = 0;
    this.fx = dev.viewport.width / 2; this.fy = dev.viewport.height / 2;
  }
  // one video frame: advance the app's clock by 1/30 s, then screenshot
  async frame(ms = 1000 / FPS) {
    // moving pictures the fake clock can't reach (<animate> in an SVG, a looping <video>): put them at this frame's
    // time, before the app's own frame runs, so what it draws over them (the signals' arrows) matches. Each video starts from 0.
    this.media = (this.media || 0) + ms / 1000;
    await this.page.evaluate(async at => {
      for (const s of document.querySelectorAll('svg')) if (s.querySelector('animate,animateTransform,animateMotion')) { s.pauseAnimations(); s.setCurrentTime(at); }
      await Promise.all([...document.querySelectorAll('video')].map(v => new Promise(ok => {
        if (!v.duration) return ok(); v.pause(); v.vtT0 ??= at;
        v.addEventListener('seeked', ok, { once: true }); v.addEventListener('error', ok, { once: true }); v.currentTime = (at - v.vtT0) % v.duration;
      })));
    }, this.media);
    await this.page.clock.runFor(Math.round(ms));
    if (DRY) { this.frames.push({ dur: ms / 1000 }); return; }
    const file = path.join(this.work, `f${String(this.n++).padStart(5, '0')}.jpg`);
    await this.page.screenshot({ path: file, type: 'jpeg', quality: 82, animations: 'allow' });
    this.frames.push({ file, dur: ms / 1000 });
  }
  get t() { return this.frames.reduce((a, f) => a + f.dur, 0); }
  // keep the picture for a while (the app clock still runs; 5 shots a second is plenty for a still screen)
  async hold(sec) { for (let left = sec; left > 0.001; left -= 0.2) await this.frame(Math.min(0.2, left) * 1000); }
  // keep filming (10 shots a second) until fn() is true in the page, e.g. an AI answer has arrived
  async until(fn, maxSec = 20, arg) {
    for (let i = 0; i < maxSec * 10; i++) { if (await this.page.evaluate(fn, arg)) return true; await this.frame(100); await new Promise(r => setTimeout(r, 30)); }
    throw new Error('until: timed out: ' + fn);
  }
  async wait(sec) { for (let i = 0; i < Math.round(sec * FPS); i++) await this.frame(); }
  // ---- narration: say() starts a new scene; the previous one is held until its words finish ----
  async say(text) {
    await this.closeScene();
    const wav = path.join(this.work, `say${this.scenes.length}.wav`);
    this.scenes.push({ text, wav, dur: DRY ? 1 : speak(text, wav), start: this.t });
    await this.hold(0.25);
  }
  async closeScene() {
    const s = this.scenes[this.scenes.length - 1]; if (!s) return;
    const need = s.start + s.dur + 0.45 - this.t; if (need > 0) await this.hold(need);
    if (DRY) await this.page.screenshot({ path: path.join(here, 'out', 'dry', `${this.sport}-${this.id}-${this.devName}-${String(this.scenes.length).padStart(2, '0')}.png`) });
    s.end = this.t;
  }
  // ---- the tap highlight (a finger dot on phones, a smaller dot on Mac), drawn in the page ----
  async finger(x, y, state = {}) {
    await this.page.evaluate(([x, y, s, size]) => {
      let f = document.getElementById('vtF');
      if (!f) {
        f = document.createElement('div'); f.id = 'vtF';
        f.innerHTML = '<i></i>'; document.documentElement.appendChild(f);
        const st = document.createElement('style'); st.textContent = `#vtF{position:fixed;left:0;top:0;width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px;border-radius:50%;background:rgba(255,255,255,.45);border:3px solid #c8102e;box-shadow:0 2px 10px rgba(0,0,0,.35);z-index:2147483647;pointer-events:none;box-sizing:border-box}
#vtF i{position:absolute;left:50%;top:50%;border-radius:50%;border:3px solid #c8102e;transform:translate(-50%,-50%);width:0;height:0;opacity:0}`;
        document.documentElement.appendChild(st);
      }
      f.style.left = x + 'px'; f.style.top = y + 'px'; f.style.display = s.hide ? 'none' : '';
      f.style.transform = s.down ? 'scale(.78)' : ''; f.style.background = s.down ? 'rgba(200,16,46,.35)' : '';
      const r = f.firstChild; r.style.width = r.style.height = (s.ring || 0) + 'px'; r.style.opacity = s.ring ? Math.max(0, 1 - s.ring / (size * 2.2)) : 0;
    }, [x, y, state, this.dev.finger]);
    this.fx = x; this.fy = y;
  }
  async glide(x, y, sec = 0.45) {
    const n = Math.max(2, Math.round(sec * FPS)), x0 = this.fx, y0 = this.fy;
    for (let i = 1; i <= n; i++) { const k = i / n, e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; await this.finger(x0 + (x - x0) * e, y0 + (y - y0) * e); await this.frame(); }
  }
  async at(target) {
    if (typeof target !== 'string') return target;
    const loc = this.page.locator(target).first(); await loc.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {});
    const b = await loc.boundingBox(); if (!b) throw new Error('Not on screen: ' + target);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  }
  // glide to it, press (ring grows), really click it, show the result
  async tap(target, { after = 0.3 } = {}) {
    const p = await this.at(target);
    await this.glide(p.x, p.y);
    for (let i = 0; i < 3; i++) { await this.finger(p.x, p.y, { down: true }); await this.frame(); }
    await this.page.mouse.click(p.x, p.y);
    for (let i = 1; i <= 8; i++) { await this.finger(p.x, p.y, { ring: i * this.dev.finger * 0.28 }); await this.frame(); }
    await this.finger(p.x, p.y); await this.wait(after);
  }
  // press and drag through points (each {x,y}); sec = how long the drag takes on screen
  async drag(pts, sec = 1) {
    await this.glide(pts[0].x, pts[0].y);
    await this.page.mouse.move(pts[0].x, pts[0].y); await this.page.mouse.down();
    for (let i = 0; i < 3; i++) { await this.finger(pts[0].x, pts[0].y, { down: true }); await this.frame(); }
    const segs = pts.slice(1).map((p, i) => ({ a: pts[i], b: p, len: Math.hypot(p.x - pts[i].x, p.y - pts[i].y) })), total = segs.reduce((a, s) => a + s.len, 0);
    for (const s of segs) {
      const n = Math.max(2, Math.round(sec * FPS * s.len / total));
      for (let i = 1; i <= n; i++) { const x = s.a.x + (s.b.x - s.a.x) * i / n, y = s.a.y + (s.b.y - s.a.y) * i / n; await this.page.mouse.move(x, y); await this.finger(x, y, { down: true }); await this.frame(); }
    }
    const e = pts[pts.length - 1]; await this.page.mouse.up(); await this.finger(e.x, e.y); await this.wait(0.3);
  }
  // scroll whatever box holds it until it is in the middle
  async scrollTo(sel, sec = 1) {
    const n = Math.max(2, Math.round(sec * FPS));
    const [a, b] = await this.page.evaluate(sel => {
      const e = document.querySelector(sel); let p = e.parentElement;
      while (p && !(p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
      window.vtScroll = p = p || document.scrollingElement; const r = e.getBoundingClientRect(), q = p.getBoundingClientRect();
      return [p.scrollTop, Math.max(0, Math.min(p.scrollHeight - p.clientHeight, p.scrollTop + r.top - q.top - (p.clientHeight - r.height) / 2))];
    }, sel);
    for (let i = 1; i <= n; i++) { const k = i / n, e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; await this.page.evaluate(y => { window.vtScroll.scrollTop = y; }, a + (b - a) * e); await this.frame(); }
  }
  // tap a field and type into it, a letter at a time
  async type(target, text) {
    await this.tap(target, { after: 0.1 });
    await this.page.locator(target).first().fill('');
    for (const ch of text) { await this.page.keyboard.type(ch); await this.frame(); await this.frame(); }
    await this.wait(0.3);
  }
  // pick a drawing tool the way a coach does: tap its group, then the tool in the flyout if it isn't already chosen
  async pickTool(t) {
    if (await this.page.locator(`#tools [data-act=tool][data-v="${t}"]`).count()) return this.tap(`#tools [data-act=tool][data-v="${t}"]`, { after: 0.3 });
    const g = await this.page.evaluate(t => TOOL_GROUPS.find(g => g.tools.includes(t)).id, t);
    await this.tap(`#tools [data-act=toolGroup][data-v="${g}"]`, { after: 0.35 });
    // tap the tool in the flyout when it isn't chosen yet, or when the flyout stayed open over the bar
    if (await this.page.evaluate(t => window.tool !== t, t) || await this.page.locator('#toolFly:visible').count()) await this.tap(`#toolFly [data-v="${t}"]`, { after: 0.3 });
  }
  // ⋯ menu → a group (›) → an item, as a coach taps it
  async menu(sub, act) {
    await this.tap('#btnMore', { after: 0.3 });
    if (sub) await this.tap(`#menu [data-act=menuSub][data-v=${sub}]`, { after: 0.3 });
    if (act) await this.tap(`#menu [data-act=${act}]:visible, #menuFly [data-act=${act}]:visible`, { after: 0.5 });
  }
  // run code in the page (no frame)
  js(fn, arg) { return this.page.evaluate(fn, arg); }
  // a point on the drawing area, as fractions of #board (works whichever way the rink is turned)
  async board(fx, fy) { const b = await this.page.locator('#board').boundingBox(); return { x: b.x + b.width * fx, y: b.y + b.height * fy }; }
  // a drill point (feet/yards) → where it is on screen
  world(x, y) { return this.js(([x, y]) => { const w = document.querySelector('#world'), m = w.getScreenCTM(), p = w.ownerSVGElement.createSVGPoint(); p.x = x; p.y = y; const r = p.matrixTransform(m); return { x: r.x, y: r.y }; }, [x, y]); }
  // a spot on a drawn line (k = 0..1 along its points), on screen; which = index in drill.lines or a kind
  async onLine(which, k = 0.5) {
    const p = await this.js(([which, k]) => { const ls = drill.lines, l = typeof which === 'number' ? ls[which < 0 ? ls.length + which : which] : ls.find(l => l.kind === which);
      const pts = l.points, seg = (pts.length - 1) * k, i = Math.min(pts.length - 2, Math.floor(seg)), f = seg - i;
      return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f }; }, [which, k]);
    return this.world(p.x, p.y);
  }
  async objAt(pred) { const o = await this.js(pred); return this.world(o.x, o.y); }
  // show a picture over the app (e.g. the PDF the app just made), until hideImage()
  async showImage(file, label = '') {
    const b64 = fs.readFileSync(file).toString('base64');
    await this.js(([b64, label]) => {
      const d = document.createElement('div'); d.id = 'vtImg';
      d.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(11,31,58,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px';
      d.innerHTML = `<div style="color:#fff;font:700 15px Inter,system-ui">${label}</div><img src="data:image/png;base64,${b64}" style="max-width:100%;max-height:86%;border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,.5);background:#fff">`;
      document.documentElement.appendChild(d);
    }, [b64, label]);
  }
  hideImage() { return this.js(() => document.getElementById('vtImg')?.remove()); }
  // tap something that downloads a file; returns the saved path
  async download(target, sec = 2) {
    const ev = this.page.waitForEvent('download', { timeout: 60000 });
    await this.tap(target, { after: 0.2 });
    for (let i = 0; i < 40; i++) { await this.hold(sec / 10); if (await Promise.race([ev.then(() => true), new Promise(r => setTimeout(() => r(false), 50))])) break; }
    const d = await ev, f = path.join(this.work, d.suggestedFilename()); await d.saveAs(f); return f;
  }
  // open a link in this same window (a link from the live site is opened from the local copy instead)
  async goto(url) {
    await this.page.goto('about:blank'); await this.page.goto(url);
    for (let i = 0; i < 200 && !(await this.page.evaluate(() => typeof db !== 'undefined' && db && db.plans.length > 0)); i++) await this.page.clock.runFor(20);
    await this.js(() => document.querySelector('#splash')?.remove());
    await this.finger(this.fx, this.fy);
  }
  group(t) { return this.page.evaluate(t => TOOL_GROUPS.find(g => g.tools.includes(t)).label, t); }
}

// ---------- captions ----------
const ts = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = (s % 60).toFixed(3); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${x.padStart(6, '0')}`; };
const assT = s => { const c = Math.round(s * 100), h = Math.floor(c / 360000), m = Math.floor(c / 6000) % 60, x = Math.floor(c / 100) % 60, cc = c % 100; return `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}.${String(cc).padStart(2, '0')}`; };
function captions(scenes, W, H, dev, title, total) {
  const vtt = 'WEBVTT\n\n' + scenes.map((s, i) => `${i + 1}\n${ts(s.start)} --> ${ts(s.end)}\n${s.text}\n`).join('\n');
  const top = H - dev.strip;
  const ass = `[Script Info]
ScriptType: v4.00+
PlayResX: ${W}
PlayResY: ${H}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Say,Inter,${dev.font},&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,8,28,28,${top + dev.small + 26},1
Style: Head,Inter,${dev.small},&H00DCA74A,&H00DCA74A,&H00000000,&H00000000,-1,0,0,0,100,100,1,0,1,0,0,7,28,28,${top + 14},1
Style: Step,Inter,${dev.small},&H00B4A59B,&H00B4A59B,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,3,28,28,14,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,${assT(0)},${assT(total)},Head,,0,0,0,,${dev.isMobile && title.length > 26 ? '' : 'CENTER | LINE SPORTS  ·  '}${title.toUpperCase()}
${scenes.map((s, i) => `Dialogue: 0,${assT(s.start)},${assT(s.end)},Say,,0,0,0,,${s.text}\nDialogue: 0,${assT(s.start)},${assT(s.end)},Step,,0,0,0,,${i + 1} / ${scenes.length}`).join('\n')}
`;
  return { vtt, ass };
}

// ---------- one script × one sport × one device ----------
async function record(browser, script, sport, devName) {
  const dev = DEVICES[devName], id = `${script.id}-${devName}`;
  const outDir = path.join(here, 'out', sport), work = path.join(outDir, id + '.work');
  fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(work, { recursive: true });
  const { strip, font, small, finger, ...ctxOpts } = dev;
  const ctx = await browser.newContext({ ...ctxOpts, acceptDownloads: true, serviceWorkers: 'block', reducedMotion: 'no-preference', ...(script.context ? script.context(devName) : {}) });
  // The app runs at its real address (https://centerlinesports.app/...), answered from this repo,
  // so links it shows (share, parent page) look like the real ones. Nothing goes to the live site.
  await ctx.route(`${SITE}/**`, async route => {
    const f = path.join(ROOT, decodeURIComponent(new URL(route.request().url()).pathname));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
    if (/\/signals\/[\w-]+\.mp4$/.test(f)) return route.fulfill({ status: 200, contentType: 'video/mp4', body: fs.readFileSync(vp9(f)) });
    route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  const page = await ctx.newPage();
  await page.clock.install({ time: new Date('2026-12-21T16:00:00') });
  await page.clock.pauseAt(new Date('2026-12-21T16:00:01'));   // only runFor() moves it: otherwise real time leaks in and a slow machine films drills too fast
  page.on('pageerror', e => console.warn('  page error:', e.message));
  page.on('dialog', d => d.accept());
  if (script.before) await script.before(page, devName);   // e.g. addInitScript before the app loads
  await page.goto(`${SITE}/${sport}/${sport}.html${script.page ? '?' + script.page : ''}`);   // page: 'officials' records hockey.html?officials
  let boot = 0; for (; boot < 200 && !(await page.evaluate(() => typeof db !== 'undefined' && db && db.plans.length > 0)); boot++) await page.clock.runFor(20);
  if (process.env.DEBUG) console.log('  booted after', boot * 20, 'ms of app time');
  const take = new Take(page, dev, devName, sport, work);
  await take.finger(take.fx, take.fy, { hide: true });
  console.log(`● ${sport} / ${id}`);
  take.id = script.id; fs.mkdirSync(path.join(here, 'out', 'dry'), { recursive: true });
  if (script.setup) await script.setup(take);
  const t0 = await page.evaluate(() => Date.now());
  try { await script.run(take, script.words ? script.words(sport) : {}); }
  catch (e) { await page.screenshot({ path: path.join(here, 'out', 'dry', `${sport}-${script.id}-${devName}-ERROR.png`) }).catch(() => {}); await ctx.close(); throw e; }
  await take.closeScene(); await take.hold(0.6);
  if (process.env.DEBUG) console.log(`  app clock ${((await page.evaluate(() => Date.now())) - t0) / 1000} s, video ${take.t.toFixed(1)} s`);
  await take.shot?.();
  await ctx.close();
  if (DRY) { console.log(`  (dry) ${take.scenes.length} steps, ${take.t.toFixed(1)} s`); return null; }

  // join the frames, add the caption strip, lay the narration on top
  const vw = dev.viewport.width * dev.deviceScaleFactor, vh = dev.viewport.height * dev.deviceScaleFactor, W = vw, H = vh + strip, total = take.t;
  fs.writeFileSync(path.join(work, 'frames.txt'), take.frames.map(f => `file '${f.file}'\nduration ${f.dur.toFixed(4)}`).join('\n') + `\nfile '${take.frames.at(-1).file}'\n`);
  const { vtt, ass } = captions(take.scenes, W, H, dev, script.title, total);
  fs.writeFileSync(path.join(outDir, id + '.vtt'), vtt); fs.writeFileSync(path.join(work, 'cap.ass'), ass);
  // narration: each clip starts where its scene starts (adelay), all mixed into one track
  const ins = take.scenes.flatMap(s => ['-i', s.wav]);
  const mix = take.scenes.map((s, i) => `[${i + 1}:a]adelay=${Math.round(s.start * 1000)}:all=1[a${i}]`).join(';') + ';' + take.scenes.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${take.scenes.length}:normalize=0,apad=whole_dur=${total.toFixed(3)},atrim=0:${total.toFixed(3)}[aout]`;
  const mp4 = path.join(outDir, id + '.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(work, 'frames.txt'), ...ins,
    '-filter_complex', `[0:v]fps=${FPS},scale=${vw}:${vh},pad=${W}:${H}:0:0:color=0x0b1f3a,subtitles=${path.join(work, 'cap.ass')}[v];${mix}`,
    '-map', '[v]', '-map', '[aout]', '-c:v', 'libx264', '-preset', 'medium', '-crf', devName === 'mac' ? '26' : '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    '-c:a', 'aac', '-b:a', '96k', '-t', total.toFixed(3), mp4]);
  // poster: the moment the drill plays (the second-to-last scene), shown before the video starts
  const ps = take.scenes.at(-2) || take.scenes[0], poster = path.join(outDir, id + '.jpg');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', (ps.start + (ps.end - ps.start) * 0.7).toFixed(2), '-i', mp4, '-frames:v', '1', '-q:v', '4', poster]);
  if (!process.env.KEEP) fs.rmSync(work, { recursive: true, force: true });
  const kb = Math.round(fs.statSync(mp4).size / 1024);
  console.log(`  ✓ ${path.relative(ROOT, mp4)}  ${total.toFixed(1)} s, ${kb} KB, ${take.scenes.length} steps`);
  return { id: script.id, order: script.order, group: script.group, device: devName, title: script.title, blurb: script.blurb, seconds: Math.round(total), mp4: id + '.mp4', vtt: id + '.vtt', poster: id + '.jpg', w: W, h: H };
}

// ---------- main ----------
await new Promise(r => server.listen(0, r));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); // software WebGL for the 🧊 3D view
const scripts = [];
for (const f of fs.readdirSync(path.join(here, 'scripts')).filter(f => f.endsWith('.mjs') && !f.startsWith('_')).sort())
  scripts.push((await import(pathToFileURL(path.join(here, 'scripts', f)))).default);
const made = {};
try {
  for (const s of scripts) {
    if (ONLY && !String(ONLY).split(',').some(o => o === s.id || o === String(s.order))) continue;
    for (const sport of s.sports) {
      if (SPORT && !String(SPORT).split(',').includes(sport)) continue;
      for (const d of s.devices || ['mac', 'iphone']) {
        if (DEVICE && !String(DEVICE).split(',').includes(d)) continue;
        { const r = await record(browser, s, sport, d); if (r) (made[sport] ||= []).push(r); }
      }
    }
  }
} finally { await browser.close(); server.close(); }

// --publish: copy into <sport>/tutorials/ with the tutorials.json the app's 🎬 window reads (publish.mjs)
if (PUBLISH) await (await import('./publish.mjs')).publish(Object.keys(made));
