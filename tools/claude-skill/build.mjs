// Builds the "centerline-drill-links" Claude skill from the sport packs, so the skill's
// field guides, line kinds and roles always match the planners.
//   node tools/claude-skill/build.mjs        (needs Playwright, like the planner tests)
// It serves the repo, opens each built planner (<sport>/<sport>.html), and reads the same
// prompt the in-app AI uses (aiSystem) plus the pack's tables. Writes:
//   tools/claude-skill/centerline-drill-links/SKILL.md   the skill (make_link.py embedded)
//   tools/claude-skill/make_link.py                       the same script, for tests
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { crc32 } from 'node:zlib';

const here = dirname(fileURLToPath(import.meta.url)), repo = resolve(here, '..', '..');
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const SPORTS = ['hockey', 'soccer', 'football', 'basketball', 'lacrosse', 'baseball', 'volleyball'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };

const server = createServer((q, r) => {
  try { const f = join(repo, decodeURIComponent(q.url.split(/[?#]/)[0])), body = readFileSync(f); r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(body); }
  catch { r.writeHead(404); r.end(); }
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch();
const page = await browser.newPage();
const data = {}, guide = {};
for (const s of SPORTS) {
  await page.goto(`http://localhost:${port}/${s}/${s}.html`);
  await page.waitForFunction(() => typeof aiSystem === 'function' && typeof AI_PACK === 'object');
  const x = await page.evaluate(() => ({
    sys: aiSystem(), name: SPORT.title || SPORT.name + ' Plans', url: LIVE_URL, w: AI_PACK.w, h: Math.round(AI_PACK.h * 100) / 100,
    types: Object.keys(OBJ_NAMES).filter(k => k !== 'gear' && !(AI_PACK.skip || []).includes(k)),
    roles: ROLES, colors: COLORS, views: Object.keys(VIEWS),
    movers: Object.keys(OBJ_NAMES).filter(k => isMover({ type: k })),
    kinds: Object.fromEntries(Object.entries(KIND).map(([k, v]) => [k, [v.speed, isSkate(k), isCarry(k)]])),
  }));
  const sys = x.sys, cut = (re, what) => { const m = re.exec(sys); if (!m) throw new Error(`${s}: ${what} not found in aiSystem()`); return m[1].trim(); };
  guide[s] = {
    name: x.name, url: x.url,
    surface: cut(/\nTHE [A-Z]+\n([\s\S]*?)\n\nOBJECTS/, 'surface'),
    objects: cut(/\n\n(OBJECTS you can place[\s\S]*?)\n\nLINES/, 'objects'),
    kinds: cut(/LINES \(field "kind"\): (.*)\n/, 'line kinds').replace(/\.$/, ""),
    view: cut(/DRILL fields: "name" \(short, like "[^"]*"\), "minutes" \(typical length, 5-20\), "view" \(([\s\S]*?)\), "notes" \(2-4 short/, 'view'),
    sketch: cut(/Read it as a drill diagram: ([\s\S]*?) Work out which part/, 'sketch'),
    example: cut(/in exactly this shape:\n(\{[\s\S]*?\})\nIf the coach/, 'example'),
  };
  delete x.sys; delete x.name; data[s] = x;
}
// The shared rules (identical for every sport): taken from hockey's prompt, worded for any sport.
const hs = (await (async () => { await page.goto(`http://localhost:${port}/hockey/hockey.html`); return page.evaluate(() => aiSystem()); })());
const rules = /\n(Each line has "kind"[\s\S]*?)\n\nDRILL fields/.exec(hs)[1].replace(/skates\/runs/g, 'moves').replace(/skate\/run/g, 'move');
const ages = await page.evaluate(() => AI_AGE_GUIDE.replace(/rink/g, 'surface').replace(/puck/g, 'puck or ball'));
await browser.close(); server.close();

const py = readFileSync(join(here, 'make_link.tpl.py'), 'utf8').replace('__SPORTS__', JSON.stringify(data, null, 0).replace(/true/g, 'True').replace(/false/g, 'False').replace(/null/g, 'None'));
writeFileSync(join(here, 'make_link.py'), py);

const sportList = SPORTS.map(s => `\`${s}\``).join(', ');
const md = `---
name: centerline-drill-links
description: Make a hockey, soccer, football, basketball, lacrosse, baseball or volleyball drill or full practice plan for the Centerline Sports planner (centerlinesports.app), drawn and animated, and give the coach a link that opens it there.
---
# Centerline Sports drill links

Use this when a coach asks for a drill, a play or a practice plan (in words, or as a photo of a whiteboard
or paper diagram) and wants it in the Centerline Sports planner at centerlinesports.app.

You design the drill as JSON, run the script below to turn it into a link, and give the coach the link.
The whole drill rides inside the link (after the #), so there is no server, account or API key. Opening it
shows a preview in the planner with buttons to add it to a plan, play it, change it and save it.

## Steps

1. Work out the sport (${sportList}). If the coach did not say and it is not clear, ask.
2. For a single drill, write one drill object. For a practice, write a plan object
   \`{"name":"U12 breakouts, 60 min","drills":[drill, drill, …]}\` with every drill fully drawn.
3. Save the script in the last section as \`make_link.py\` (once per conversation), save the JSON to a
   file, and run \`python3 make_link.py <sport> <file.json>\`. It prints the link, a summary, the link
   length, and \`CHECK:\` lines for anything it had to drop or fix. Fix the JSON and run it again until no
   CHECK lines are left.
4. Reply with the result (see "How to reply").

This needs the code tool (Settings → Capabilities → Code execution and file creation). If you cannot run
code, say so and ask the coach to turn it on. Never type a link code by hand: it is compressed, and a
made-up code opens as "That link is damaged or incomplete".

## How to reply

- One drill: its name and minutes, 2 to 4 short lines on what happens, then the link as
  \`[▶ Open “<name>” in the <Planner>](<link>)\`. Add the coaching points from the notes.
- A plan: a short table (#, drill, minutes, focus), the total, then one link for the whole plan:
  \`[▶ Open the whole practice in the <Planner>](<link>)\`. Do not also give a link per drill unless asked.
- One line under the link: "On iPhone or iPad with the planner on your Home Screen, links open in
  Safari. To open it in the app, copy the link, then in the planner tap ⋯ → 🔗 Share → 📥 Open a shared link…".
- Do not show the JSON unless the coach asks. If the coach asks for a change, change the JSON (keep the
  ids of anything that stays), run the script again and give the new link.

## Designing a drill

Coordinates are in the sport's surface units below, x left to right, y top to bottom, as seen from above.
Every drill is one JSON object in exactly this shape:

\`\`\`json
${guide.hockey.example}
\`\`\`

Drill fields: "name" (short, a name coaches know, like "2-on-0 rush"), "minutes" (typical length, 5-20),
"view" (see each sport), "notes" (2-4 short coaching points, one per line, separated by \\n), "captions"
(an object mapping each step number to a short caption, such as {"1":"F1 carries up the wall"}),
"objects" and "lines".

Objects: give every object a short unique "id" such as "F1", "F2", "G1", "puck1", "cone1". Players need
"role" (from the sport's roles), "team" ("A" = the players doing the drill, "B" = opponents, defenders
and goalies) and "num" (1, 2, 3… counted separately for each team and role, so the app shows F1, F2, D1,
G1). A "text" object needs "text"; a "number" object needs "n" (0-9). A "line" of waiting players (a
queue) is 3 players of that line standing close together (about 3 apart) at that spot. Only the first
player in each line moves unless the coach says otherwise. Put a puck/ball object (type "puck" in every
sport) about 2.5 in front of each player who starts with it. A pile ("pucks") can sit near a line.

Lines:
${rules}

Ages: ${ages}

Practice plans: start with a warm-up and finish with a cooldown, a fun competitive game or a small-area
game, unless the coach says otherwise. The drills' minutes add up to the practice length (60 if not
given). Most drills run 6 to 15 minutes; plan 4 to 8 drills, from simple to game-like, most of them on the
focus the coach asked for (name the focus in the plan name). Use the number of players and the space the
coach gives.

A photo or screenshot of a drill diagram: read it as a drill diagram (each sport says how), work out
which part of the surface is drawn (it may be rotated or lopsided) and map it onto the coordinates. The
notes first say what the drill does in 2 to 4 plain sentences, then a blank line, then 2 to 4 coaching
points.

${SPORTS.map(s => { const g = guide[s], d = data[s]; return `## ${s[0].toUpperCase() + s.slice(1)} (\`${s}\`, ${g.name})

${g.surface}

${g.objects.replace(/\n(Players need|A "line" of waiting|Put a ")[\s\S]*/, '').trim()}
Roles: ${d.roles.join(', ')}.

Line kinds ("kind"): ${g.kinds}.

View: ${g.view}.

Reading a sketch: ${g.sketch}`; }).join('\n\n')}

## make_link.py

\`\`\`python
${py.trim()}
\`\`\`
`;
mkdirSync(join(here, 'centerline-drill-links'), { recursive: true });
writeFileSync(join(here, 'centerline-drill-links', 'SKILL.md'), md);
writeFileSync(join(here, 'centerline-drill-links.zip'), zip([['centerline-drill-links/SKILL.md', Buffer.from(md)]]));
console.log(`SKILL.md ${md.length.toLocaleString()} chars, make_link.py ${py.length.toLocaleString()} chars`);

// A plain (stored, uncompressed) zip with a fixed date, so a rebuild with no changes gives the
// same bytes. The Claude app takes a skill as a zip of its folder (folder name = skill name).
function zip(files) {
  const parts = [], central = []; let off = 0;
  for (const [name, data] of files) {
    const n = Buffer.from(name), crc = crc32(data), h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(0, 8);
    h.writeUInt16LE(0, 10); h.writeUInt16LE(0x5994, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18);
    h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26); h.writeUInt16LE(0, 28);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(0, 10);
    c.writeUInt16LE(0, 12); c.writeUInt16LE(0x5994, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(data.length, 24);
    c.writeUInt16LE(n.length, 28); c.writeUInt32LE(0, 30); c.writeUInt32LE(0, 34); c.writeUInt32LE(0, 38); c.writeUInt32LE(off, 42);
    parts.push(h, n, data); central.push(c, n); off += 30 + n.length + data.length;
  }
  const cd = Buffer.concat(central), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10);
  e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, e]);
}
