// Checks that make_link.py builds the same drill the planner's own AI import does.
//   node tools/claude-skill/test.mjs
// For every samples/<sport>-*.json: runs make_link.py, opens the built planner, and compares
// the link's drill(s) with packDrill(aiBuildDrill(json)) made in the page. Then opens the
// link itself and checks the shared drill/plan preview appears.
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url)), repo = resolve(here, '..', '..');
const { chromium } = createRequire(import.meta.url)('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((q, r) => {
  try { const f = join(repo, decodeURIComponent(q.url.split(/[?#]/)[0])), body = readFileSync(f); r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(body); }
  catch { r.writeHead(404); r.end(); }
}).listen(0);
const local = `http://localhost:${server.address().port}`;
const browser = await chromium.launch();
let fails = 0;
for (const f of readdirSync(join(here, 'samples')).filter(f => f.endsWith('.json'))) {
  const sport = f.split('-')[0], json = JSON.parse(readFileSync(join(here, 'samples', f), 'utf8'));
  const out = execFileSync('python3', [join(here, 'make_link.py'), sport, join(here, 'samples', f)], { encoding: 'utf8' });
  const link = out.split('\n')[0], checks = out.split('\n').filter(l => l.startsWith('CHECK:'));
  const page = await browser.newPage();
  await page.goto(`${local}/${sport}/${sport}.html`);
  await page.waitForFunction(() => typeof aiBuildDrill === 'function' && G.db);
  const diff = await page.evaluate(async ({ json, link }) => {
    const norm = d => JSON.stringify(cleanPacked(JSON.parse(JSON.stringify(d))));
    const code = /(?:drill|plan)=([zj][A-Za-z0-9_-]+)/.exec(link)[1], got = await readLinkCode(code);
    const want = json.drills ? json.drills.map(j => packDrill(aiBuildDrill(j))) : [packDrill(aiBuildDrill(json))];
    const have = json.drills ? got.d : [got];
    if (json.drills && got.n !== json.name) return 'plan name differs';
    for (let i = 0; i < want.length; i++) if (norm(want[i]) !== norm(have[i])) return `drill ${i + 1}:\nwant ${norm(want[i])}\nhave ${norm(have[i])}`;
    return want.length === have.length ? '' : 'drill count differs';
  }, { json, link });
  // Open the link itself (served locally) and wait for the shared preview.
  await page.goto(link.replace('https://centerlinesports.app', local));
  const shown = await page.waitForSelector('#modal h3', { timeout: 5000 }).then(h => h.textContent()).catch(() => '(no preview)');
  const ok = !diff && /Shared/.test(shown);
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${f}: ${link.length} chars, preview "${shown}"${checks.length ? ', ' + checks.length + ' CHECK lines' : ''}${diff ? '\n' + diff : ''}`);
  await page.close();
}
await browser.close(); server.close();
process.exit(fails ? 1 : 0);
