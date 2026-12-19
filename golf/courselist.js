/* Center Line Sports · Golf Stats · shared course list
   Plain functions (no page access) behind the shared course list:
   - golf/courses.json holds every course anyone can pick (see README "Shared course list").
   - Players load it, search it and see the courses near them.
   - The admin edits it in the app and publishes it to GitHub with a token.
   - Courses that aren't in it can be looked up in OpenGolfAPI, a free online database.
   golf.js uses these through window.GolfCourses; the tests call them directly. */
(function (root) {
  'use strict';

  const REPO = { owner: 'centerlinesports', repo: 'platform', branch: 'main', path: 'golf/courses.json', backups: 'golf/backups' };
  const KEEP_BACKUPS = 20;
  const TEE_NAMES = ['Black', 'Blue', 'Gold', 'Copper', 'White', 'Red', 'Silver', 'Bronze', 'Green', 'Yellow', 'Orange', 'Purple', 'Tips', 'Championship', 'Back', 'Middle', 'Forward'];

  const slug = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  const num = v => { const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/[^\d.\-]/g, '')); return isFinite(n) ? n : null; };
  const clone = o => JSON.parse(JSON.stringify(o));
  const sum = a => (a || []).reduce((x, y) => x + (+y || 0), 0);

  /* ---------- Distance ---------- */
  // Straight-line ("as the crow flies") distance in miles: the haversine formula.
  function miles(a, b) {
    if (!a || !b || a.lat == null || b.lat == null) return null;
    const R = 3958.8, rad = x => x * Math.PI / 180;
    const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  const okLatLon = (lat, lon) => isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0);

  // Coordinates from a Google or Apple Maps link, or plain "39.95, -104.84".
  function parseLatLon(text) {
    const t = String(text || '').trim();
    if (!t) return null;
    const N = '(-?\\d{1,3}(?:\\.\\d+)?)';
    const tries = [
      new RegExp('!3d' + N + '!4d' + N),                       // Google place link: the pin itself
      new RegExp('[?&](?:ll|q|query|daddr|coordinate|center|sll)=' + N + '(?:,|%2C)\\s*' + N, 'i'), // Apple Maps, Google ?q=
      new RegExp('@' + N + ',' + N),                            // Google map view
      new RegExp('^' + N + '\\s*[,; ]\\s*' + N + '$'),          // plain "lat, lon"
    ];
    for (const re of tries) {
      const m = re.exec(t);
      if (m) { const lat = +m[1], lon = +m[2]; if (okLatLon(lat, lon)) return { lat: Math.round(lat * 1e5) / 1e5, lon: Math.round(lon * 1e5) / 1e5 }; }
    }
    return null;
  }

  /* ---------- Scorecard paste, one row per tee ---------- */
  // Reads rows like "Blue 402 365 158 …", "Par 4 4 3 …", "Handicap 7 1 15 …" and
  // "Blue rating 71.2 slope 128" (or "Blue 71.2/128 402 365 …"). Front and back nine
  // on separate rows are joined, and totals (Out, In, Total) are skipped.
  function teeOf(label) {
    const words = label.split(/\s+/).filter(Boolean);
    for (const w of words) { const n = TEE_NAMES.find(x => x.toLowerCase() === w); if (n) return n; }
    const w = words.find(x => !/^(yards?|yds|tees?|men'?s?|women'?s?|ladies|out|in|total|tot|front|rating|slope|cr|sr)$/.test(x));
    return w ? w[0].toUpperCase() + w.slice(1) : null;
  }
  function parseCard(text) {
    const out = { par: [], hcp: [], tees: [] };
    const tee = name => { let t = out.tees.find(x => x.name === name); if (!t) { t = { name, rating: null, slope: null, yards: [] }; out.tees.push(t); } return t; };
    const loose = { rating: null, slope: null };
    String(text || '').split(/\r?\n/).forEach(raw => {
      let line = raw.replace(/\t/g, ' ');
      const label = line.replace(/[\d.,|/\-:()]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
      if (/^(hole|holes|#)\b/.test(label)) return;
      // "71.2/128" next to a tee name
      const rs = /(\d{2}\.\d)\s*\/\s*(\d{2,3})\b/.exec(line);
      const rm = /(?:rating|\bcr\b)\D{0,12}(\d{2}(?:\.\d)?)/i.exec(line), sm = /(?:slope|\bsr\b)\D{0,12}(\d{2,3})/i.exec(line);
      if (rs || rm || sm) {
        const r = rs ? +rs[1] : rm ? +rm[1] : null, s = rs ? +rs[2] : sm ? +sm[1] : null;
        const name = teeOf(label.replace(/\b(rating|slope|cr|sr|course)\b/g, ' ').trim());
        if (name) { const t = tee(name); if (r) t.rating = r; if (s) t.slope = s; }
        else { if (r) loose.rating = r; if (s) loose.slope = s; }
        if (rs) line = line.replace(rs[0], ' '); else if (rm || sm) return;
      }
      const nums = (line.match(/\d+/g) || []).map(Number);
      if (!nums.length) return;
      if (/\bpar\b/.test(label)) out.par.push(...nums.filter(n => n >= 3 && n <= 6));
      else if (/hcp|handicap|hdcp|\bsi\b|stroke|index|\bhc\b/.test(label)) out.hcp.push(...nums.filter(n => n >= 1 && n <= 18));
      else if (label) { const y = nums.filter(n => n >= 50 && n <= 700); if (y.length) { const name = teeOf(label); if (name) tee(name).yards.push(...y); } }
      else { const p = nums.filter(n => n >= 3 && n <= 6); if (!out.par.length && p.length >= 9 && p.length >= nums.length - 1) out.par.push(...p); }
    });
    out.par = out.par.slice(0, 18); out.hcp = out.hcp.slice(0, 18);
    out.tees = out.tees.filter(t => t.yards.length || t.rating || t.slope).map(t => ({ ...t, yards: t.yards.slice(0, 18) }));
    if ((loose.rating || loose.slope) && out.tees.length) { const t = out.tees.find(x => !x.rating && !x.slope) || out.tees[0]; if (!t.rating) t.rating = loose.rating; if (!t.slope) t.slope = loose.slope; }
    out.holes = Math.max(out.par.length, out.hcp.length, ...out.tees.map(t => t.yards.length), 0) > 9 ? 18 : (out.par.length || out.hcp.length || out.tees.some(t => t.yards.length)) ? 9 : 0;
    return out;
  }
  // Put what the paste found into a course: only the parts it found change.
  function fillFromCard(c, pc) {
    const n = pc.holes === 18 || c.holes === 18 ? 18 : 9;
    resize(c, n);
    pc.par.forEach((p, i) => { if (i < n) c.par[i] = p; });
    pc.hcp.forEach((h, i) => { if (i < n) c.hcp[i] = h; });
    // The blank course's placeholder tee goes away when the paste brings real tees.
    if (pc.tees.length && c.tees.every(t => !t.yards.some(Boolean) && !t.rating && !t.slope)) c.tees = [];
    pc.tees.forEach(pt => {
      let t = c.tees.find(x => x.name.toLowerCase() === pt.name.toLowerCase());
      if (!t) { t = { name: pt.name, rating: null, slope: null, yards: Array(n).fill(null) }; c.tees.push(t); }
      pt.yards.forEach((y, i) => { if (i < n) t.yards[i] = y; });
      if (pt.rating) t.rating = pt.rating; if (pt.slope) t.slope = pt.slope;
    });
    c.tees = c.tees.filter(t => t.name && (t.yards.some(Boolean) || t.rating || t.slope || c.tees.length === 1));
    return c;
  }

  /* ---------- One course ---------- */
  const STD_PARS = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5];
  function blankCourse(id) {
    return { id, name: '', city: '', state: '', lat: null, lon: null, holes: 18, par: STD_PARS.slice(), hcp: Array(18).fill(null), tees: [{ name: 'White', rating: null, slope: null, yards: Array(18).fill(null) }] };
  }
  function resize(c, n) {
    const fit = (a, fill) => { a = (a || []).slice(0, n); while (a.length < n) a.push(typeof fill === 'function' ? fill(a.length) : fill); return a; };
    c.holes = n; c.par = fit(c.par, i => STD_PARS[i]); c.hcp = fit(c.hcp, null);
    c.tees = (c.tees || []).map(t => ({ ...t, yards: fit(t.yards, null) }));
    return c;
  }
  // Tidy a course for the file: numbers as numbers, nothing extra.
  function clean(c) {
    const n = c.holes === 9 ? 9 : 18;
    const o = { id: c.id, name: String(c.name || '').trim(), city: String(c.city || '').trim(), state: String(c.state || '').trim().toUpperCase(),
      lat: num(c.lat), lon: num(c.lon), holes: n,
      par: (c.par || []).slice(0, n).map(v => num(v)), hcp: (c.hcp || []).slice(0, n).map(v => num(v)),
      tees: (c.tees || []).filter(t => String(t.name || '').trim()).map(t => ({ name: String(t.name).trim(), rating: num(t.rating), slope: num(t.slope), yards: (t.yards || []).slice(0, n).map(v => num(v)) })) };
    if (o.lat != null) o.lat = Math.round(o.lat * 1e5) / 1e5;
    if (o.lon != null) o.lon = Math.round(o.lon * 1e5) / 1e5;
    return o;
  }
  // Problems with a course. 'err' blocks publishing; 'warn' is only shown.
  function check(c) {
    const p = [], n = c.holes;
    if (!c.name) p.push({ k: 'err', m: 'Give the course a name' });
    if (c.lat == null || c.lon == null || !okLatLon(c.lat, c.lon)) p.push({ k: 'warn', m: 'No location yet, so it won\'t show in Near me', fix: true });
    const parOk = c.par.length === n && c.par.every(v => v >= 3 && v <= 6);
    p.push(parOk ? { k: 'ok', m: `${n} pars, par ${sum(c.par)}` } : { k: 'err', m: 'Every hole needs a par from 3 to 6' });
    const hs = c.hcp.filter(v => v != null);
    if (!hs.length) p.push({ k: 'warn', m: 'No handicap (stroke index) numbers' });
    else { const want = n === 9 ? 9 : 18, uniq = new Set(hs);
      const good = hs.length === n && uniq.size === n && hs.every(v => v >= 1 && v <= 18) && (n === 18 ? hs.every(v => v <= want) : true);
      p.push(good ? { k: 'ok', m: n === 18 ? 'Handicaps 1 to 18, each once' : 'Handicaps set, each once' } : { k: 'err', m: hs.length < n ? `Handicap missing on ${n - hs.length} hole${n - hs.length === 1 ? '' : 's'}` : 'A handicap number is used twice' }); }
    if (!c.tees.length) p.push({ k: 'err', m: 'Add at least one tee' });
    const short = c.tees.filter(t => t.yards.filter(Boolean).length < n);
    if (c.tees.length) p.push(short.length ? { k: 'warn', m: `Yards missing for ${short.map(t => t.name).join(', ')}` } : { k: 'ok', m: `Every tee has ${n} yardages` });
    const nr = c.tees.filter(t => !t.rating || !t.slope);
    if (nr.length) p.push({ k: 'warn', m: `${nr.map(t => t.name).join(', ')}: rating or slope missing (optional)` });
    if (new Set(c.tees.map(t => t.name.toLowerCase())).size !== c.tees.length) p.push({ k: 'err', m: 'Two tees have the same name' });
    c.tees.forEach(t => { if (t.rating && (t.rating < 50 || t.rating > 85)) p.push({ k: 'err', m: `${t.name} rating looks wrong (${t.rating})` }); if (t.slope && (t.slope < 55 || t.slope > 155)) p.push({ k: 'err', m: `${t.name} slope must be 55 to 155` }); });
    return p;
  }
  const hasErrors = c => check(c).some(x => x.k === 'err');
  const needsFix = c => check(c).some(x => x.k === 'err' || x.fix);

  // A course from the list turned into the app's own course (one set of tees).
  function toLocal(sc, teeName) {
    const t = sc.tees.find(x => x.name === teeName) || sc.tees[0] || { name: '', yards: [] };
    return { id: 'cl-' + sc.id + '-' + slug(t.name || 'tees'), name: sc.name, tees: t.name, rating: t.rating || null, slope: t.slope || null,
      holes: sc.par.map((p, i) => ({ par: p, yards: (t.yards || [])[i] || null, hcp: sc.hcp[i] || null })), src: { id: sc.id, tee: t.name } };
  }
  // Same as toLocal but only the parts that matter for "has it changed?".
  const localKey = c => JSON.stringify([c.name, c.tees, c.rating, c.slope, c.holes]);

  /* ---------- The whole list ---------- */
  function validList(d) { return d && typeof d === 'object' && Array.isArray(d.courses); }
  function byName(a, b) { return a.name.localeCompare(b.name) || (a.state || '').localeCompare(b.state || ''); }
  // Apply the admin's changes ({ id: course | null }) to a list; new courses get a readable id.
  function applyChanges(courses, changes) {
    const list = courses.map(clone), ids = new Set(list.map(c => c.id)), map = {};
    Object.keys(changes).forEach(id => {
      const ch = changes[id], i = list.findIndex(c => c.id === id);
      if (ch === null) { if (i >= 0) list.splice(i, 1); return; }
      let c = clean(ch);
      if (i >= 0) { list[i] = c; return; }
      if (/^new-/.test(id)) { let base = slug([c.name, c.city, c.state].filter(Boolean).join(' ')) || 'course', nid = base, k = 2; while (ids.has(nid)) nid = base + '-' + k++; c.id = nid; map[id] = nid; }
      ids.add(c.id); list.push(c);
    });
    return { courses: list.sort(byName), ids: map };
  }
  // Plain-language list of what changed in one course.
  function diff(a, b) {
    if (!a) return [`${[b.city, b.state].filter(Boolean).join(', ') || 'No town yet'} · ${b.holes} holes · par ${sum(b.par)}`, `${b.tees.length} tee${b.tees.length === 1 ? '' : 's'}: ${b.tees.map(t => t.name).join(', ')}`];
    const out = [], f = v => v == null || v === '' ? '–' : v;
    [['name', 'Name'], ['city', 'City'], ['state', 'State']].forEach(([k, l]) => { if ((a[k] || '') !== (b[k] || '')) out.push(`${l}: ${f(a[k])} → ${f(b[k])}`); });
    if (a.lat !== b.lat || a.lon !== b.lon) out.push(a.lat == null ? 'Location added' : 'Location moved');
    if (a.holes !== b.holes) out.push(`Holes: ${a.holes} → ${b.holes}`);
    b.par.forEach((p, i) => { if (a.par[i] !== p) out.push(`Hole ${i + 1} par: ${f(a.par[i])} → ${f(p)}`); });
    b.hcp.forEach((h, i) => { if (a.hcp[i] !== h) out.push(`Hole ${i + 1} handicap: ${f(a.hcp[i])} → ${f(h)}`); });
    b.tees.forEach(t => {
      const o = a.tees.find(x => x.name === t.name);
      if (!o) { out.push(`${t.name} tees added`); return; }
      if (o.rating !== t.rating) out.push(`${t.name} rating: ${f(o.rating)} → ${f(t.rating)}`);
      if (o.slope !== t.slope) out.push(`${t.name} slope: ${f(o.slope)} → ${f(t.slope)}`);
      t.yards.forEach((y, i) => { if (o.yards[i] !== y) out.push(`${t.name} tees, hole ${i + 1}: ${f(o.yards[i])} → ${f(y)} yds`); });
    });
    a.tees.forEach(t => { if (!b.tees.find(x => x.name === t.name)) out.push(`${t.name} tees removed`); });
    return out;
  }
  const same = (a, b) => JSON.stringify(clean(a)) === JSON.stringify(clean(b));

  /* ---------- GitHub (admin only) ---------- */
  const enc = s => { const b = new TextEncoder().encode(s); let bin = ''; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(bin); };
  const dec = b64 => { const bin = atob(String(b64 || '').replace(/\s/g, '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); };
  function ghError(status, body) {
    const m = (body && body.message) || '';
    const e = new Error(
      status === 401 ? 'GitHub turned down the token. It may have expired: make a new one and paste it in Settings.' :
      status === 403 && /rate limit/i.test(m) ? 'GitHub says too many requests. Wait a minute and try again.' :
      status === 403 ? 'The token can\'t write to centerlinesports/platform. It needs Contents: Read and write on that repository.' :
      status === 404 ? 'GitHub can\'t see centerlinesports/platform with this token. Check the token\'s repository access.' :
      status === 409 || status === 422 ? 'The course list changed on GitHub while publishing. Try again.' :
      `GitHub error ${status}${m ? ': ' + m : ''}`);
    e.status = status; return e;
  }
  function github(token, fetchFn) {
    const f = fetchFn || root.fetch.bind(root), base = `https://api.github.com/repos/${REPO.owner}/${REPO.repo}`;
    async function call(method, path, body) {
      const res = await f(base + path, { method, cache: 'no-store', headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
      const data = res.status === 204 ? null : await res.json().catch(() => null);
      if (!res.ok) { if (res.status === 404 && method === 'GET') return null; throw ghError(res.status, data); }
      return data;
    }
    return {
      // The file and its sha (sha is null when the file doesn't exist yet).
      async read(path = REPO.path) {
        const d = await call('GET', `/contents/${path}?ref=${REPO.branch}&t=${Date.now()}`);
        if (!d) return { sha: null, text: null };
        let text = d.content ? dec(d.content) : null;
        if (text == null && d.sha) { const blob = await call('GET', `/git/blobs/${d.sha}`); text = dec(blob.content); } // over 1 MB
        return { sha: d.sha, text };
      },
      write: (path, text, sha, message) => call('PUT', `/contents/${path}`, { message, content: enc(text), branch: REPO.branch, ...(sha ? { sha } : {}) }),
      list: async path => (await call('GET', `/contents/${path}?ref=${REPO.branch}&t=${Date.now()}`)) || [],
      remove: (path, sha, message) => call('DELETE', `/contents/${path}`, { message, sha, branch: REPO.branch }),
    };
  }
  const stamp = d => d.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const fileText = d => JSON.stringify(d, null, 1).replace(/\[\s+([\d.,\s\-null]+?)\s+\]/g, (m, inner) => '[' + inner.replace(/\s+/g, '') + ']') + '\n';
  // Publish: read the latest file, apply the changes to it, back up the old copy, write
  // the new one (with the sha, so a change made in between is never overwritten), and
  // keep only the newest backups. Tries once more if the file changed in between.
  async function publish({ token, changes, customTees, note, fetchFn, now, progress }) {
    const gh = github(token, fetchFn), say = progress || (() => {});
    for (let attempt = 0; ; attempt++) {
      try {
        say('Reading the list on GitHub…');
        const cur = await gh.read();
        const old = cur.text ? JSON.parse(cur.text) : { courses: [] };
        if (!validList(old)) throw new Error('golf/courses.json on GitHub isn\'t a course list. Fix it on GitHub first.');
        const { courses, ids } = applyChanges(old.courses, changes);
        const when = now ? now() : new Date();
        // Custom tee names (not in the standard list) used anywhere or added by the admin, so every device offers them.
        const std = ['Black', 'Blue', 'Gold', 'Copper', 'White', 'Red', 'Silver', 'Bronze', 'Green'], custom = [];
        [...(old.customTees || []), ...(customTees || []), ...courses.flatMap(c => c.tees.map(t => t.name))].forEach(n => {
          n = String(n || '').trim(); if (n && !std.some(x => x.toLowerCase() === n.toLowerCase()) && !custom.some(x => x.toLowerCase() === n.toLowerCase())) custom.push(n); });
        const data = { version: when.toISOString().slice(0, 16) + 'Z', updated: when.toISOString().slice(0, 10), customTees: custom.sort(), courses };
        const n = Object.keys(changes).length;
        const msg = `Golf course list: ${note ? note.trim() : n + ' change' + (n === 1 ? '' : 's')}`;
        let backup = null;
        if (cur.sha) { say('Saving a backup…'); backup = `${REPO.backups}/courses-${stamp(when)}${attempt ? '-' + (attempt + 1) : ''}.json`; await gh.write(backup, cur.text, null, 'Golf course list: backup before publish'); }
        say('Publishing…');
        const res = await gh.write(REPO.path, fileText(data), cur.sha, msg);
        let pruned = 0;
        try {
          const files = (await gh.list(REPO.backups)).filter(x => /^courses-.*\.json$/.test(x.name)).sort((a, b) => b.name.localeCompare(a.name));
          for (const x of files.slice(KEEP_BACKUPS)) { await gh.remove(x.path, x.sha, 'Golf course list: remove old backup'); pruned++; }
        } catch (e) { /* old backups stay; not worth failing the publish */ }
        return { data, ids, sha: res && res.content && res.content.sha, backup, pruned };
      } catch (e) {
        if ((e.status === 409 || e.status === 422) && attempt === 0) continue;
        throw e;
      }
    }
  }

  /* ---------- Online course search (OpenGolfAPI) ----------
     A free public course database (api.opengolfapi.org, no key, 500 lookups a day per
     connection, open data under the ODbL: the credit line must stay visible). Its details
     have gaps and mistakes, so oglDraft() returns notes to check and golf.js always opens
     the course form before anything is saved. */
  const OGL = { base: 'https://api.opengolfapi.org/api/v1/courses', site: 'https://opengolfapi.org/attribution', credit: '© OpenStreetMap contributors (ODbL) via OpenGolfAPI' };
  const US = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
  async function oglGet(path, fetchFn) {
    const f = fetchFn || root.fetch.bind(root), ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
    try {
      const res = await f(OGL.base + path, { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (res.status === 429) throw Object.assign(new Error('limit'), { limit: true });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally { clearTimeout(t); }
  }
  // "Meadow Golf Course At Pole Creek Golf Club" → "Pole Creek Golf Club: Meadow"
  function oglName(s) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    const m = /^(.+?)(?: Golf)? Course At (.+)$/i.exec(s);
    return m ? `${m[2]}: ${m[1]}` : s;
  }
  const oglRow = c => ({ id: String(c.id), name: oglName(c.course_name || c.name), city: c.city || '', state: c.state || '', holes: c.holes || null, par: c.par || null,
    lat: num(c.lat != null ? c.lat : c.latitude), lon: num(c.lng != null ? c.lng : c.longitude) });
  // By name ("pole creek" or "pole creek co"), or near a spot. The location is rounded to
  // 0.01 degrees (under a mile) before it is sent; exact distances are worked out here.
  async function oglSearch({ q, pos, radius }, fetchFn) {
    let rows;
    if (q) {
      const ask = async (name, st) => (await oglGet('/search?limit=30&q=' + encodeURIComponent(name) + (st ? '&state=' + st : ''), fetchFn)).courses || [];
      const m = /^(.*\S)[\s,]+([a-z]{2})$/i.exec(q.trim()), st = m && m[2].toUpperCase();
      rows = m && US.includes(st) ? await ask(m[1].replace(/,$/, ''), st) : [];
      if (!rows.length) rows = await ask(q.trim());
    } else {
      const r2 = v => Math.round(v * 100) / 100;
      rows = (await oglGet(`/search?limit=60&lat=${r2(pos.lat)}&lng=${r2(pos.lon)}&radius_mi=${radius + 1}`, fetchFn)).courses || [];
    }
    rows = rows.filter(c => c && c.id).map(oglRow).map(c => ({ ...c, d: pos ? miles(pos, c) : null }));
    if (!q) rows = rows.filter(c => c.d != null && c.d <= radius);
    return rows.sort((a, b) => (a.d == null ? 1e9 : a.d) - (b.d == null ? 1e9 : b.d) || a.name.localeCompare(b.name));
  }
  async function oglDetails(row, fetchFn) {
    const p = '/' + encodeURIComponent(row.id);
    const [h, t] = await Promise.all([oglGet(p + '/holes', fetchFn), oglGet(p + '/tees', fetchFn)]);
    return oglCourse(row, h.holes || [], t.tees || []);
  }
  // Their holes and tees in our shape. Yardages are keyed by tee color; "web" is a copy of another tee.
  function oglCourse(row, holes, tees) {
    const hs = holes.slice().sort((a, b) => a.number - b.number), whole = v => { const n = num(v); return n > 0 ? Math.round(n) : null; };
    const good = (hs.length === 9 || hs.length === 18) && hs.every((h, i) => h.number === i + 1);
    const n = good ? hs.length : row.holes === 9 ? 9 : 18;
    const yardsFor = keys => Array.from({ length: n }, (_, i) => { const y = good && hs[i].yardages; if (!y) return null; const k = keys.find(x => x && y[x]); return k ? whole(y[k]) : null; });
    const cap = s => s.replace(/\b[a-z]/g, c => c.toUpperCase());
    let out = tees.filter(t => t && (t.tee_name || t.tee_color)).map(t => {
      const women = /^f/i.test(t.gender || ''), nm = String(t.tee_name || cap(t.tee_color)).trim();
      const r = num(t.course_rating), s = num(t.slope);
      return { name: nm, women, total: whole(t.yardage), yards: yardsFor([nm.toLowerCase(), String(t.tee_color || '').toLowerCase()]),
        rating: r && (n === 9 ? r >= 25 && r <= 45 : r >= 50 && r <= 85) ? r : null, slope: s >= 55 && s <= 155 ? s : null };
    });
    if (!out.length && good) {
      const keys = [...new Set(hs.flatMap(h => Object.keys(h.yardages || {})))], real = keys.filter(k => k !== 'web');
      out = (real.length ? real : keys).map(k => ({ name: /^(web|yards)$/.test(k) ? '' : cap(k), women: false, total: null, yards: yardsFor([k]), rating: null, slope: null }));
    }
    if (!out.length) out = [{ name: '', women: false, total: null, yards: Array(n).fill(null), rating: null, slope: null }];
    return { id: row.id, name: row.name, holes: n, listed: hs.length, good,
      par: good ? hs.map(h => (h.par >= 3 && h.par <= 6 ? h.par : null)) : Array(n).fill(null),
      hcp: good ? hs.map(h => (h.handicap_index >= 1 && h.handicap_index <= 18 ? h.handicap_index : null)) : Array(n).fill(null), tees: out };
  }
  // One set of tees as a course to check in the form, with notes: { k: 'warn' | 'info', m }.
  function oglDraft(x, tee) {
    const notes = [], warn = m => notes.push({ k: 'warn', m }), info = m => notes.push({ k: 'info', m });
    const list = a => a.length === 1 ? 'hole ' + a[0] : 'holes ' + a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
    const missing = [];
    if (!x.good) warn(x.listed ? `The database lists ${x.listed} holes for this course, so its hole details were left out. Par below is a standard layout: set each hole from the scorecard.` : 'The database has no hole details for this course. Par below is a standard layout: set each hole from the scorecard.');
    else {
      const np = x.par.map((p, i) => p ? 0 : i + 1).filter(Boolean);
      if (np.length) warn(`Par is missing for ${list(np)}. They are set to par 4 for now.`);
      const ys = tee.yards, got = ys.filter(Boolean).length, total = sum(ys);
      if (!got) missing.push('yards');
      else if (got < x.holes) warn(`Yards are missing for ${list(ys.map((y, i) => y ? 0 : i + 1).filter(Boolean))}.`);
      else if (tee.total && Math.abs(total - tee.total) > 10) {
        const t = `The holes add up to ${total.toLocaleString('en-US')} yards, but the listed total is ${tee.total.toLocaleString('en-US')}.`;
        warn(Math.abs(total - tee.total) > tee.total * 0.03 ? `${t} These may be the wrong holes. Check every hole against the scorecard.` : `${t} Some yardages may be out of date.`);
      }
      const odd = ys.map((y, i) => y && x.par[i] && (x.par[i] === 3 ? y > 290 : x.par[i] === 4 ? y < 180 || y > 550 : y < 300) ? i + 1 : 0).filter(Boolean);
      if (odd.length) warn(`The yards don't fit the par on ${list(odd)}.`);
      const hs = x.hcp.filter(Boolean);
      if (!hs.length) missing.push('hole handicaps');
      else if (hs.length < x.holes || new Set(hs).size < hs.length) warn('Some hole handicaps are missing or used twice.');
    }
    if (!tee.rating) missing.push('course rating');
    if (!tee.slope) missing.push('slope');
    if (missing.length) info(`Not in the database, so left blank: ${missing.join(', ')}.`);
    return { notes, course: { id: null, name: x.name, tees: tee.name, rating: tee.rating, slope: tee.slope, og: x.id,
      holes: x.par.map((p, i) => ({ par: p || (x.good ? 4 : STD_PARS[i]), yards: tee.yards[i] || null, hcp: x.hcp[i] || null })) } };
  }

  /* ---------- Two nines as one 18 ---------- */
  // Handicaps: the first nine gets the odd numbers and the second the even ones, each in its own
  // order. Rating adds up and slope averages (the WHS way), when both nines have them.
  function joinNines(a, b) {
    const rank = (c, even) => { const v = c.holes.map(h => h.hcp); if (v.some(x => !x) || new Set(v).size < 9) return null; const s = v.slice().sort((p, q) => p - q); return v.map(x => s.indexOf(x) * 2 + (even ? 2 : 1)); };
    const ra = rank(a, false), rb = rank(b, true), both = ra && rb;
    const hole = (h, i, r, off) => ({ n: i + 1 + off, par: h.par, yards: h.yards, hcp: both ? r[i] : null });
    const pa = a.name.split(': '), pb = b.name.split(': ');
    const name = a.name === b.name ? a.name + ' (twice)' : pa.length > 1 && pb.length > 1 && pa[0] === pb[0] ? `${a.name} / ${pb.slice(1).join(': ')}` : `${a.name} / ${b.name}`;
    const nine = c => c.rating && c.rating < 50;
    return { name, tees: a.tees === b.tees ? a.tees : [a.tees, b.tees].filter(Boolean).join(' / '),
      rating: nine(a) && nine(b) ? Math.round((a.rating + b.rating) * 10) / 10 : null, slope: a.slope && b.slope ? Math.round((a.slope + b.slope) / 2) : null,
      holes: a.holes.map((h, i) => hole(h, i, ra, 0)).concat(b.holes.map((h, i) => hole(h, i, rb, 9))) };
  }

  root.GolfCourses = { OGL, oglName, oglSearch, oglDetails, oglCourse, oglDraft, joinNines, REPO, KEEP_BACKUPS, TEE_NAMES, slug, miles, parseLatLon, parseCard, fillFromCard, blankCourse, resize, clean, check, hasErrors, needsFix,
    toLocal, localKey, validList, applyChanges, diff, same, github, publish, fileText, enc, dec };
})(typeof window !== 'undefined' ? window : globalThis);
