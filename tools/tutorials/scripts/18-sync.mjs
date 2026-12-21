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
  blurb: 'Keep plans the same on iPhone, iPad and Mac with a free GitHub gist.',
  sports: ['hockey'], shared: true, // app-wide: recorded in hockey, listed in every sport (publish.mjs)
  before: page => Promise.all([fakeGitHub(page), page.addInitScript(() => { if (navigator.clipboard) navigator.clipboard.writeText = async s => { window.__copied = s; }; })]),
  async run(t) {
    await skipSplash(t);
    await t.say('Plans save on each device. Sync keeps them the same on your iPhone, iPad and Mac.');
    await openSettings(t, 'data');
    await t.js(() => document.querySelector('#syncSec')?.scrollIntoView({ block: 'start' }));
    await t.wait(0.5);
    await t.say('Your plans are kept, encrypted, in a secret gist on your own free GitHub account. No Center Line account, no cost.');
    await t.say('On GitHub, make a token with only Gists, read and write. Paste it here.');
    await t.tap('#syTok', { after: 0.2 });
    await t.type('#syTok', 'github_pat_11DEMO0example0token');
    await t.say('Tap Turn on sync.');
    await t.tap('#modal [data-act=syncOn]', { after: 0.3 });
    await t.until(() => /Sync is on/.test(document.querySelector('#syncBox')?.textContent || ''), 10);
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
