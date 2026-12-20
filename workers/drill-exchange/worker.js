/* Center Line Sports · Drill exchange relay (a Cloudflare Worker)

   The practice planners are a static site, so a coach's phone can't write to the shared drill
   list by itself. This small Worker can: it holds a GitHub token (the Worker secret GITHUB_TOKEN,
   never in this file) and adds each shared drill to exchange/<sport>.json in
   centerlinesports/platform. GitHub Pages then serves the new list to every coach.

   POST /submit  {sport, d, ages, tags, by, team, own, hp}  → adds a drill, answers {ok, id}
   POST /report  {sport, id, why}                         → counts a report; 3 reports hide a drill
   GET  /        → {ok:true} (a quick "is it running" check)

   Safety: every drill is cleaned by cleanPacked (the same code the app uses, copied below between
   the BEGIN/END drillclean lines; a test checks the copy), text has no links, sizes are capped,
   and each address can share a few drills an hour. Nothing else in the repo can be changed.
   Setup: workers/drill-exchange/README.md. */

const REPO = 'centerlinesports/platform', BRANCH = 'main';
const SPORTS = ['hockey', 'soccer', 'football', 'basketball', 'lacrosse', 'volleyball', 'baseball'];
const AGES = ['U8', 'U10', 'U12', 'U14', 'U16+', 'Adult'];
const HIDE_AT = 3;            // reports that hide a drill until Kurt looks at it
const MAX_DRILLS = 2000;
const MAX_PACKED = 40000;     // characters of one drill's JSON
const PER_HOUR = 6;           // shares per address per hour (best effort, per Worker instance)

// BEGIN drillclean
const DC_HEX=/^#[0-9a-fA-F]{3,8}$/;
const dcNum=(v,lo,hi,dflt)=>{ const n=+v; return Number.isFinite(n)?Math.min(hi,Math.max(lo,Math.round(n*100)/100)):dflt; };
const dcStr=(v,max)=>String(v==null?'':v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f<>"'`\\]/g,'').replace(/&/g,'and').slice(0,max);
const dcWord=v=>typeof v==='string'&&/^[a-zA-Z][a-zA-Z0-9]{0,15}$/.test(v)?v:null;
export function cleanPacked(p){
  if(!p||typeof p!=='object'||Array.isArray(p)) return null;
  const d={n:dcStr(p.n,60).trim()||'Drill',m:dcNum(p.m,0,180,0),t:dcStr(p.t,1500),v:dcWord(p.v)||'full',k:p.k===0?0:1};
  if(p.cp&&typeof p.cp==='object'){ const cp={}; let c=0; for(const [k,v] of Object.entries(p.cp)){ const s=+k; if(s>=1&&s<=60&&Number.isInteger(s)&&c<40){ const t=dcStr(v,140).trim(); if(t){ cp[s]=t; c++; } } } if(c) d.cp=cp; }
  if(p.st&&typeof p.st==='object'&&[2,3,4].includes(+p.st.n)) d.st={n:+p.st.n,every:dcNum(p.st.every,1,60,5),names:Array.isArray(p.st.names)?p.st.names.slice(0,4).map(x=>dcStr(x,30)):[]};
  d.o=(Array.isArray(p.o)?p.o:[]).slice(0,150).map(o=>{
    if(!o||typeof o!=='object'||!dcWord(o.type)) return null;
    const q={};
    for(const [k,v] of Object.entries(o)){
      if(!/^[a-zA-Z]{1,16}$/.test(k)) continue;
      if(typeof v==='number'){ if(Number.isFinite(v)) q[k]=Math.round(v*100)/100; }
      else if(typeof v==='boolean') q[k]=v;
      else if(typeof v==='string'){ if(/color|fill|stroke/i.test(k)||v[0]==='#'){ if(DC_HEX.test(v)) q[k]=v; } else q[k]=dcStr(v,60); }
    }
    q.x=dcNum(o.x,-50,300,0); q.y=dcNum(o.y,-50,300,0); return q; }).filter(Boolean);
  // x: the sport's own drill keys (football: fieldSize), short words only; the app checks the values.
  if(p.x&&typeof p.x==='object'&&!Array.isArray(p.x)){ const x={}; let c=0; for(const [k,v] of Object.entries(p.x)) if(c<8&&/^[a-zA-Z]{1,16}$/.test(k)&&dcWord(v)){ x[k]=v; c++; } if(c) d.x=x; }
  const nObj=d.o.length;
  d.l=(Array.isArray(p.l)?p.l:[]).slice(0,250).map(l=>{
    if(!l||typeof l!=='object'||!dcWord(l.k)||!Array.isArray(l.p)) return null;
    const pts=l.p.slice(0,80).filter(a=>Array.isArray(a)&&a.length>=2).map(([x,y])=>[dcNum(x,-50,300,0),dcNum(y,-50,300,0)]);
    if(pts.length<2) return null;
    const q={k:l.k,c:DC_HEX.test(l.c)?l.c:'#111827',s:Math.round(dcNum(l.s,1,60,1)),p:pts};
    if(l.x) q.x=1; if(l.e==='pivot'||l.e==='screen') q.e=l.e;
    if(+l.dl) q.dl=dcNum(l.dl,0,10,0); if(l.sp!=null) q.sp=dcNum(l.sp,.4,2,1); if(l.w!=null) q.w=dcNum(l.w,.2,20,1);
    if(l.a!=null&&Number.isInteger(+l.a)&&+l.a>=0&&+l.a<nObj) q.a=+l.a;
    if(l.sn&&typeof l.sn==='object'){ const sn={}; for(const k of ['0','1']) if(l.sn[k]==='-'||dcWord(l.sn[k])) sn[k]=l.sn[k]; if(Object.keys(sn).length) q.sn=sn; } // 🔊 the line's own sound (sound.js)
    if(l.solid) q.solid=true; if(l.op!=null) q.op=dcNum(l.op,.1,.9,.5);
    return q; }).filter(Boolean);
  return d; }
// END drillclean

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', ...CORS } });
const fail = (status, error, say) => json({ ok: false, error, say }, status);
const LINK = /(https?:|www\.|\.(com|net|org|io|ru|cn|xyz|app|ly)\b|@[a-z0-9-]+\.)/i;
const short = (v, n) => dcStr(v, n).replace(/\s+/g, ' ').trim();
const newId = () => { const a = new Uint8Array(6); crypto.getRandomValues(a); return [...a].map(b => b.toString(36).padStart(2, '0')).join('').slice(0, 10); };
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };

/* ---- GitHub: read and write exchange/<sport>.json ---- */
const b64enc = s => { const u = new TextEncoder().encode(s); let b = ''; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(b); };
const b64dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
function github(env, fetchFn) {
  const f = fetchFn || fetch, base = `https://api.github.com/repos/${REPO}`;
  const call = async (path, method = 'GET', body) => {
    const res = await f(base + path, { method, headers: { Authorization: 'Bearer ' + env.GITHUB_TOKEN, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'cls-drill-exchange', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error('GitHub ' + res.status); e.status = res.status; throw e; }
    return data;
  };
  return {
    async read(path) {
      const meta = await call(`/contents/${path}?ref=${BRANCH}`);
      const text = meta.content ? b64dec(meta.content) : b64dec((await call(`/git/blobs/${meta.sha}`)).content); // over 1 MB: by blob
      return { sha: meta.sha, list: JSON.parse(text) };
    },
    write: (path, list, sha, message) => call(`/contents/${path}`, 'PUT', { message, branch: BRANCH, sha, content: b64enc(JSON.stringify(list, null, 1) + '\n') }),
  };
}
// Read, change, write; if someone else wrote in between (409/422), start again.
async function update(env, sport, change, message, fetchFn) {
  const gh = github(env, fetchFn), path = `exchange/${sport}.json`;
  for (let i = 0; i < 4; i++) {
    const { sha, list } = await gh.read(path);
    if (!list || !Array.isArray(list.drills)) throw Object.assign(new Error('bad list'), { status: 500 });
    const out = change(list);
    if (out && out.stop) return out;
    list.updated = new Date().toISOString();
    try { await gh.write(path, list, sha, message(out)); return out; }
    catch (e) { if (e.status !== 409 && e.status !== 422) throw e; await new Promise(r => setTimeout(r, 300 + Math.random() * 700)); }
  }
  throw Object.assign(new Error('busy'), { status: 503 });
}

const recent = new Map(); // address → times of recent shares (this Worker instance only)
function limited(env, ip) {
  const now = Date.now(), t = (recent.get(ip) || []).filter(x => now - x < 36e5);
  if (t.length >= (+env.PER_HOUR || PER_HOUR)) return true;
  t.push(now); recent.set(ip, t); if (recent.size > 5000) recent.clear(); return false;
}

async function submit(req, env, fetchFn) {
  let b; try { b = await req.json(); } catch (e) { return fail(400, 'json', 'That was not a drill.'); }
  if (b.hp) return json({ ok: true, id: 'thanks' }); // the honeypot box: a bot filled it in
  const sport = String(b.sport || '');
  if (!SPORTS.includes(sport)) return fail(400, 'sport', 'Unknown sport.');
  if (JSON.stringify(b.d || '').length > MAX_PACKED) return fail(413, 'size', 'That drill is too big to share.');
  const d = cleanPacked(b.d);
  if (!d || (!d.o.length && !d.l.length)) return fail(400, 'empty', 'Draw the drill first, then share it.');
  if (!b.own) return fail(400, 'own', 'Please confirm the drill is yours to share.');
  const by = short(b.by, 40), team = short(b.team, 40);
  if ([d.n, d.t, by, team, ...Object.values(d.cp || {})].some(s => LINK.test(s))) return fail(400, 'link', 'Please take out web links and email addresses, then share again.');
  const ages = (Array.isArray(b.ages) ? b.ages : []).filter(a => AGES.includes(a));
  const tags = [...new Set((Array.isArray(b.tags) ? b.tags : []).map(t => short(t, 24)).filter(Boolean))].slice(0, 8);
  if (tags.some(t => LINK.test(t))) return fail(400, 'link', 'Please take out web links, then share again.');
  const ip = req.headers.get('CF-Connecting-IP') || 'x';
  if (env.LIMIT && typeof env.LIMIT.limit === 'function') { const { success } = await env.LIMIT.limit({ key: ip }); if (!success) return fail(429, 'slow', 'You have shared a lot of drills just now. Try again in an hour.'); }
  else if (limited(env, ip)) return fail(429, 'slow', 'You have shared a lot of drills just now. Try again in an hour.');
  const sig = hash(JSON.stringify([d.o, d.l]));
  const entry = { id: newId(), added: new Date().toISOString().slice(0, 10), ages, tags, by, team, sig, d };
  const out = await update(env, sport, list => {
    const same = list.drills.find(x => x.sig === sig);
    if (same) return { stop: true, ok: true, id: same.id, dup: true };
    if (list.drills.length >= MAX_DRILLS) return { stop: true, ok: false, full: true };
    list.drills.unshift(entry); return { ok: true, id: entry.id };
  }, () => `Drill exchange (${sport}): add “${d.n}”`, fetchFn);
  if (out.full) return fail(507, 'full', 'The exchange is full right now. Please try again later.');
  return json({ ok: true, id: out.id, dup: !!out.dup });
}

async function report(req, env, fetchFn) {
  let b; try { b = await req.json(); } catch (e) { return fail(400, 'json', 'Bad report.'); }
  const sport = String(b.sport || ''), id = String(b.id || ''), why = short(b.why, 80) || 'No reason given';
  if (!SPORTS.includes(sport) || !/^[a-z0-9]{4,16}$/.test(id)) return fail(400, 'bad', 'Bad report.');
  const ip = req.headers.get('CF-Connecting-IP') || 'x';
  if (limited(env, 'r:' + ip)) return fail(429, 'slow', 'Thanks, we have your reports.');
  const out = await update(env, sport, list => {
    const x = list.drills.find(e => e.id === id);
    if (!x) return { stop: true, ok: true };
    x.reports = (x.reports || 0) + 1; x.why = [...(x.why || []), why].slice(-5);
    if (x.reports >= HIDE_AT && !x.kept) x.hidden = true;
    return { ok: true, hidden: !!x.hidden, name: x.d.n };
  }, o => `Drill exchange (${sport}): report on “${o.name}”${o.hidden ? ' (hidden)' : ''}`, fetchFn);
  return json({ ok: true, hidden: !!out.hidden });
}

export async function handle(req, env, fetchFn) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const path = new URL(req.url).pathname.replace(/\/+$/, '') || '/';
  try {
    if (req.method === 'GET' && path === '/') return json({ ok: true, service: 'drill-exchange', ready: !!env.GITHUB_TOKEN });
    if (!env.GITHUB_TOKEN) return fail(503, 'setup', 'The drill exchange is not set up yet.');
    if (req.method === 'POST' && path === '/submit') return await submit(req, env, fetchFn);
    if (req.method === 'POST' && path === '/report') return await report(req, env, fetchFn);
    return fail(404, 'none', 'Not here.');
  } catch (e) {
    return fail(e.status === 401 || e.status === 403 ? 503 : 502, 'github', 'The exchange could not save just now. Please try again in a minute.');
  }
}

export default { fetch: (req, env) => handle(req, env) };
