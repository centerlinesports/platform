// Publish recorded videos: copy out/<sport>/<id>-<device>.{mp4,vtt,jpg} into <sport>/tutorials/
// and write the tutorials.json list the app's 🎬 window reads.
//   node publish.mjs --sport soccer,football     (default: every sport that has recordings in out/)
// Scripts marked `shared: true` are app-wide (levels, Home Screen, sync...): they are recorded once
// in hockey and every other sport's list points at hockey's files (../../hockey/tutorials/...),
// so the repo holds one copy.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..', '..');
export const SPORTS = ['hockey', 'soccer', 'football', 'basketball', 'lacrosse', 'baseball', 'volleyball'];
const HOME = 'hockey';

async function loadScripts() {
  const out = [];
  for (const f of fs.readdirSync(path.join(here, 'scripts')).filter(f => f.endsWith('.mjs') && !f.startsWith('_')).sort())
    out.push((await import(pathToFileURL(path.join(here, 'scripts', f)))).default);
  return out;
}
const probe = f => { const [w, h, d] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'csv=p=0:s=,', f]).toString().trim().split(/[,\n]/); return { w: +w, h: +h, seconds: Math.round(+d) }; };

export async function publish(sports) {
  const scripts = await loadScripts();
  const meta = (sport, id) => scripts.find(s => s.id === id && s.sports.includes(sport));
  for (const sport of sports) {
    const src = path.join(here, 'out', sport), dir = path.join(ROOT, sport, 'tutorials');
    const jf = path.join(dir, 'tutorials.json'), list = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf, 'utf8')) : { tutorials: [] };
    if (fs.existsSync(src)) for (const f of fs.readdirSync(src).filter(f => f.endsWith('.mp4'))) {
      const m = f.match(/^(.+)-(mac|iphone)\.mp4$/), s = m && meta(sport, m[1]); if (!s) continue;
      fs.mkdirSync(dir, { recursive: true });
      const base = `${m[1]}-${m[2]}`;
      for (const x of ['.mp4', '.vtt', '.jpg']) fs.copyFileSync(path.join(src, base + x), path.join(dir, base + x));
      let t = list.tutorials.find(t => t.id === s.id); if (!t) list.tutorials.push(t = { id: s.id });
      Object.assign(t, { title: s.title, blurb: s.blurb, order: s.order, group: s.group }); delete t.shared;
      (t.videos ||= {})[m[2]] = { mp4: base + '.mp4', vtt: base + '.vtt', poster: base + '.jpg', ...probe(path.join(dir, base + '.mp4')) };
    }
    // app-wide videos from hockey's list, unless this sport has its own
    if (sport !== HOME) {
      const home = JSON.parse(fs.readFileSync(path.join(ROOT, HOME, 'tutorials', 'tutorials.json'), 'utf8')).tutorials;
      for (const s of scripts.filter(s => s.shared)) {
        const h = home.find(t => t.id === s.id); if (!h) continue;
        let t = list.tutorials.find(t => t.id === s.id); if (t && !t.shared) continue;
        if (!t) list.tutorials.push(t = { id: s.id });
        const up = p => `../../${HOME}/tutorials/${p}`;
        Object.assign(t, { title: h.title, blurb: h.blurb, order: h.order, group: h.group, shared: HOME,
          videos: Object.fromEntries(Object.entries(h.videos).map(([d, v]) => [d, { ...v, mp4: up(v.mp4), vtt: up(v.vtt), poster: up(v.poster) }])) });
      }
    }
    if (!list.tutorials.length) continue;
    fs.mkdirSync(dir, { recursive: true });
    list.tutorials.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    list.recorded = new Date().toISOString().slice(0, 10);
    fs.writeFileSync(jf, JSON.stringify(list, null, 1) + '\n');
    console.log(`  → ${path.relative(ROOT, jf)} (${list.tutorials.length} tutorials)`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const i = process.argv.indexOf('--sport'), want = i > 0 ? process.argv[i + 1].split(',') : SPORTS.filter(s => fs.existsSync(path.join(here, 'out', s)));
  await publish(want);
}
