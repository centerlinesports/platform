import { skipSplash, openSettings, closeModal } from './_common.mjs';
// GitHub is answered here by a tiny pretend gist store, so the video needs no real account or token.
function fakeGitHub(page) {
  const gists = new Map(); let n = 0;
  return page.route('https://api.github.com/**', async r => {
    const u = new URL(r.request().url()), m = r.request().method(), cors = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'etag' };
    const send = (body, status = 200) => r.fulfill({ status, contentType: 'application/json', headers: { ...cors, etag: '"' + n + '"' }, body: JSON.stringify(body) });
    if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...cors, 'access-control-allow-methods': 'GET,POST,PATCH', 'access-control-allow-headers': 'authorization,content-type,if-none-match' } });
    if (u.pathname === '/gists' && m === 'GET') return send([...gists.entries()].map(([id, files]) => ({ id, files })));
    if (u.pathname === '/gists' && m === 'POST') { const b = JSON.parse(r.request().postData()); const id = 'g' + (++n); gists.set(id, b.files); return send({ id, files: b.files }, 201); }
    const id = u.pathname.split('/')[2], g = gists.get(id); if (!g) return send({ message: 'Not Found' }, 404);
    if (m === 'PATCH') { const b = JSON.parse(r.request().postData()); n++; for (const [k, v] of Object.entries(b.files)) g[k] = v; return send({ id, files: g }); }
    return send({ id, files: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, { filename: k, content: v.content, truncated: false }])) });
  });
}
export default {
  id: 'sync', order: 18, group: 'Your plans',
  title: 'Sync between your devices',
  blurb: 'Keep plans the same on iPhone, iPad and Mac: iCloud Drive, or GitHub by itself.',
  sports: ['hockey'], shared: true, // app-wide: recorded in hockey, listed in every sport (publish.mjs)
  before: page => Promise.all([fakeGitHub(page), page.addInitScript(() => { if (navigator.clipboard) navigator.clipboard.writeText = async s => { window.__copied = s; }; })]),
  async run(t) {
    await skipSplash(t);
    await t.say('Plans save on each device. In Settings, Data and sync, you can keep them the same on your iPhone, iPad and Mac.');
    await openSettings(t, 'data');
    await t.js(() => document.querySelector('#syncSec')?.scrollIntoView({ block: 'start' }));
    await t.wait(0.5);
    await t.say('The easy way is under Simple. Save to iCloud Drive puts all your plans in one file. On your other device, tap Open from iCloud Drive.');
    { const p = await t.at('#modal [data-act=swCloudSave]'); await t.glide(p.x, p.y); await t.hold(3); const q = await t.at('#modal .swCard:has([data-act=swCloudSave]) [data-act=importPlans]'); await t.glide(q.x, q.y); }
    await t.say('Want it to sync by itself? Tap Advanced. Your plans are kept, encrypted, in a secret gist on your own free GitHub account.');
    await t.tap('#modal [data-act=swTab][data-v=adv]', { after: 1 });
    await t.say('On GitHub, make a token with only Gists, read and write. Paste it here.');
    await t.tap('#syTok', { after: 0.2 });
    await t.type('#syTok', 'github_pat_11DEMO0example0token');
    await t.say('Tap Turn on sync.');
    await t.tap('#modal [data-act=syncOn]', { after: 0.3 });
    await t.until(() => /sync is on/i.test(document.querySelector('#syncBox')?.textContent || ''), 10);
    await t.js(() => document.querySelector('#syncSec')?.scrollIntoView({ block: 'start' }));
    await t.hold(1);
    await t.say('Now add your other devices. Tap Copy setup link, and send it to yourself with AirDrop, Notes or Messages.');
    await t.tap('#modal [data-act=syncLink]', { after: 0.3 });
    await t.js(() => document.querySelector('#syExtra textarea')?.scrollIntoView({ block: 'center' }));
    await t.wait(0.8);
    await t.say('On the other device, open Settings, Data and sync, paste the link under Setup link, and tap Use setup link.');
    await t.say('From then on plans sync by themselves: when the app opens, after a change, and every two minutes. Keep the link private: it holds your key.');
    await closeModal(t);
  },
};
