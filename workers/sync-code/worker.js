// Sync-code server for the Center Line Sports planners (Cloudflare Worker + Workers KV).
//
// A "box" is one app's encrypted sync file for one sync code. The apps derive the box id and the
// AES-GCM key from the code on the device (PBKDF2, shared/gist-sync.js gsCodeKeys), so this Worker
// only ever sees a random-looking 43-character id and ciphertext. It can't read plans, can't work
// out the code, and has no accounts, passwords or tokens to look after.
//
//   GET    /v1/box/<id>   the file, with an ETag (If-None-Match → 304 when unchanged), or 404
//   PUT    /v1/box/<id>   store the file (If-None-Match: * → 412 if it exists; If-Match → 412 if changed)
//   DELETE /v1/box/<id>   remove it ("Delete my synced data from the server")
//   GET    /              {"ok":true,"service":"sync-code","ready":true} once the KV binding is there
//
// Setup: workers/sync-code/README.md. Tests: node workers/sync-code/test.mjs (fake KV, no network).
const MAX_BYTES = 1_000_000;          // one sync file; a big hockey season is ~200 KB
const KEEP_DAYS = 400;                // a box nobody writes to for this long is deleted by KV
const WRITES_PER_MIN = 20;            // per address, best effort (per Worker instance)
const ID = /^[A-Za-z0-9_-]{43}$/;     // base64url of a SHA-256

const CORS = { 'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, If-None-Match, If-Match',
  'Access-Control-Expose-Headers': 'ETag', 'Access-Control-Max-Age': '86400' };
// ORIGINS (optional Worker variable): comma-separated sites allowed to call it; '*' when not set.
function cors(req, env) {
  const list = String(env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean), o = req.headers.get('Origin') || '';
  return { ...CORS, 'Access-Control-Allow-Origin': !list.length ? '*' : list.includes(o) ? o : list[0], Vary: 'Origin' };
}
const hits = new Map();
function limited(ip, env, now = Date.now()) {
  const t = (hits.get(ip) || []).filter(x => now - x < 60e3); t.push(now); hits.set(ip, t);
  if (hits.size > 5000) hits.clear();
  return t.length > (+env.WRITES_PER_MIN || WRITES_PER_MIN);
}
// Only the apps' sealed format is stored, so this can't be used as a free file host.
function sealed(text) {
  try { const f = JSON.parse(text); return f && f.format === 1 && typeof f.data === 'string' && typeof f.iv === 'string' && Object.keys(f).length <= 6; }
  catch (e) { return false; }
}
const etagOf = async text => '"' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('') + '"';

export async function handle(req, env) {
  const h = cors(req, env), url = new URL(req.url), json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { ...h, 'Content-Type': 'application/json', ...extra } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (url.pathname === '/' && req.method === 'GET') return json({ ok: true, service: 'sync-code', ready: !!env.BOXES });
  const m = url.pathname.match(/^\/v1\/box\/([^/]+)$/);
  if (!m || !ID.test(m[1])) return json({ error: 'not found' }, 404);
  if (!env.BOXES) return json({ error: 'KV binding BOXES is missing' }, 500);
  const key = 'box:' + m[1];
  if (req.method === 'GET') {
    const { value, metadata } = await env.BOXES.getWithMetadata(key);
    if (value == null) return json({ error: 'no box' }, 404);
    const etag = (metadata && metadata.etag) || await etagOf(value);
    if (req.headers.get('If-None-Match') === etag) return new Response(null, { status: 304, headers: { ...h, ETag: etag } });
    return new Response(value, { headers: { ...h, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ETag: etag } });
  }
  if (req.method === 'PUT' || req.method === 'DELETE') {
    if (limited(req.headers.get('CF-Connecting-IP') || '?', env)) return json({ error: 'slow down' }, 429, { 'Retry-After': '60' });
    if (req.method === 'DELETE') { await env.BOXES.delete(key); return json({ ok: true }); }
    const text = await req.text();
    if (text.length > MAX_BYTES) return json({ error: 'too big' }, 413);
    if (!sealed(text)) return json({ error: 'not a sync file' }, 400);
    const inm = req.headers.get('If-None-Match'), im = req.headers.get('If-Match');
    if (inm === '*' || im) {
      const cur = await env.BOXES.getWithMetadata(key);
      if (inm === '*' && cur.value != null) return json({ error: 'exists' }, 412);
      if (im && (cur.value == null || ((cur.metadata && cur.metadata.etag) || await etagOf(cur.value)) !== im)) return json({ error: 'changed' }, 412);
    }
    const etag = await etagOf(text);
    await env.BOXES.put(key, text, { metadata: { etag, t: Date.now() }, expirationTtl: KEEP_DAYS * 86400 });
    return json({ ok: true }, 200, { ETag: etag });
  }
  return json({ error: 'method' }, 405);
}
export default { fetch: (req, env) => handle(req, env) };
