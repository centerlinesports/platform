// A tiny static server over the whole repo for the old-plans tests (no dependencies).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.glb': 'model/gltf-binary' };
export async function serve(root = repo) {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
    const f = path.join(root, p);
    if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
    fs.readFile(f, (err, body) => {
      if (err) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
      res.end(body);
    });
  });
  await new Promise(r => server.listen(0, r));
  return { server, base: `http://localhost:${server.address().port}/` };
}
// Every sport planner built on shared/planner.
export const SPORTS = ['hockey', 'soccer', 'football', 'basketball', 'lacrosse', 'baseball', 'volleyball'];
// Opens a sport's app (the built one-file app, or src/app.html with SOURCE=1) in a fresh page.
export async function openApp(ctx, url) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  page.on('dialog', d => d.accept());
  await page.goto(url);
  await page.waitForFunction(() => typeof db !== 'undefined' && db && db.plans.length > 0);
  await page.evaluate(() => { const s = document.querySelector('#splash'); if (s) s.remove(); });
  return page;
}
