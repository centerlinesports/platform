// Tests for the sync-code Worker: node workers/sync-code/test.mjs (fake KV; no network).
import assert from 'assert/strict';
import { handle } from './worker.js';
const store = new Map();
const BOXES = { async getWithMetadata(k) { const v = store.get(k); return v ? { value: v.value, metadata: v.metadata } : { value: null, metadata: null }; },
  async put(k, value, o) { store.set(k, { value, metadata: o.metadata }); }, async delete(k) { store.delete(k); } };
const env = { BOXES, WRITES_PER_MIN: 50 };
const id = 'A'.repeat(43), url = 'https://w.example/v1/box/' + id;
const call = (method, headers = {}, body) => handle(new Request(url, { method, headers: { 'CF-Connecting-IP': '1.1.1.1', ...headers }, body }), env);
const file = n => JSON.stringify({ app: 'HockeyPracticePlanner', format: 1, z: 1, iv: 'iv' + n, data: 'ct' + n });

assert.equal((await (await handle(new Request('https://w.example/'), env)).json()).ready, true);
assert.equal((await call('GET')).status, 404);
assert.equal((await handle(new Request('https://w.example/v1/box/short'), env)).status, 404);           // bad id
assert.equal((await call('PUT', {}, '{"hello":"world"}')).status, 400);                                // not a sealed file
assert.equal((await call('PUT', {}, JSON.stringify({ format: 1, iv: 'x', data: 'y'.repeat(1_000_001) }))).status, 413);
let r = await call('PUT', { 'If-None-Match': '*' }, file(1)); assert.equal(r.status, 200); const e1 = r.headers.get('ETag'); assert.ok(e1);
assert.equal((await call('PUT', { 'If-None-Match': '*' }, file(2))).status, 412);                     // create only once
r = await call('GET'); assert.equal(await r.text(), file(1)); assert.equal(r.headers.get('ETag'), e1);
assert.equal(r.headers.get('Access-Control-Expose-Headers'), 'ETag');
assert.equal((await call('GET', { 'If-None-Match': e1 })).status, 304);
r = await call('PUT', {}, file(2)); const e2 = r.headers.get('ETag'); assert.notEqual(e2, e1);
assert.equal((await call('PUT', { 'If-Match': e1 }, file(3))).status, 412);                           // changed since e1
assert.equal((await call('PUT', { 'If-Match': e2 }, file(3))).status, 200);
assert.equal((await call('OPTIONS')).status, 204);
assert.equal((await call('DELETE')).status, 200); assert.equal((await call('GET')).status, 404);
// rate limit
const env2 = { BOXES, WRITES_PER_MIN: 2 }, put = () => handle(new Request(url, { method: 'PUT', headers: { 'CF-Connecting-IP': '9.9.9.9' }, body: file(4) }), env2);
assert.equal((await put()).status, 200); assert.equal((await put()).status, 200); assert.equal((await put()).status, 429);
// ORIGINS
const o = await handle(new Request('https://w.example/', { headers: { Origin: 'https://centerlinesports.app' } }), { BOXES, ORIGINS: 'https://centerlinesports.app' });
assert.equal(o.headers.get('Access-Control-Allow-Origin'), 'https://centerlinesports.app');
console.log('sync-code worker: all tests passed');
