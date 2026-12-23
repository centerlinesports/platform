/* Center Line Sports · Golf Stats
   © 2026 Center Line Sports. All rights reserved. Proprietary; see LICENSE.md.
   One plain script, no build step and no libraries. Data lives in this
   browser's localStorage under one key; Export/Import moves it between devices.

   Data model (saved as JSON):
     courses: [{ id, name, tees, rating, slope, holes: [{ par, yards, hcp }], updated, src? }]
              (src: { id, tee } when the course was picked from the shared course list, courses.json;
               og: the OpenGolfAPI id when it was filled in from the online search)
     rounds:  [{ id, courseId, course: { name, tees, rating, slope, size }, date,
                 holes: [{ n, par, yards, hcp, strokes, putts, fw, pen, sand, done, ps, tee, appr, shots }],
                 players: [{ name, hcp }], hcp, games: { skins, skinAmt, nassau, nassauAmt, strokes },
                 cur, finished, sample, updated }]
   A round on two nines has courseId "<first nine's id>+<second nine's id>".
   players are the (up to 3) other people in the group; h.ps holds their scores in the same order.
   fw is 'hit' | 'left' | 'right' | 'short' | null (null = not recorded, and always null on par 3s).
   Green in regulation is never stored: it is worked out as strokes - putts <= par - 2. */
(function () {
  'use strict';

  const KEY = 'clsGolf.v1';
  const VERSION = '1.23';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const pct = (a, b) => b ? Math.round(100 * a / b) : null;
  const sgn = n => n === 0 ? 'E' : (n > 0 ? '+' + n : String(n));
  const sgn1 = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(1);
  const fmtDate = s => { try { return new Date(s + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); } catch (e) { return s; } };
  const TEES = ['Black', 'Blue', 'Gold', 'Copper', 'White', 'Red', 'Silver', 'Bronze', 'Green'];
  const STD_PARS = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5];
  const STD_HCP = [7, 1, 15, 11, 3, 13, 17, 5, 9, 8, 2, 16, 12, 4, 14, 18, 6, 10];

  /* ---------- Storage ---------- */
  let db = load();
  function blank() { return { v: 1, courses: [], rounds: [], active: null, lastBackup: null }; }
  function load() {
    try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.rounds)) return Object.assign(blank(), d); } catch (e) {}
    return blank();
  }
  let persistAsked = false;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); }
    catch (e) { toast('Could not save on this device (storage full or private mode).'); }
    if (!persistAsked && navigator.storage && navigator.storage.persist) { persistAsked = true; navigator.storage.persist().catch(() => {}); }
    if (sync && !sync.applying) sync.schedule();                  // sync a few seconds after the last change
  }
  const course = id => db.courses.find(c => c.id === id);
  const round = id => db.rounds.find(r => r.id === id);
  // Two nines played as one round: courseId is "first+second". These find the course behind a round or a hole.
  const courseIdsOf = r => String(r.courseId || '').split('+');
  const playedOn = (r, id) => courseIdsOf(r).includes(id);
  function holeCourse(r, h) {
    const ids = courseIdsOf(r), two = ids.length === 2, c = course(ids[two && h.n > 9 ? 1 : 0]);
    return { c, i: two ? (h.n - 1) % 9 : h.n - 1, two };
  }
  const activeRound = () => { const r = round(db.active); return r && !r.finished ? r : null; };

  /* ---------- Golf math ---------- */
  const girOf = h => h.strokes - h.putts <= h.par - 2;
  function holeName(d) {
    return d <= -3 ? 'Albatross' : d === -2 ? 'Eagle' : d === -1 ? 'Birdie' : d === 0 ? 'Par' : d === 1 ? 'Bogey' : d === 2 ? 'Double bogey' : d === 3 ? 'Triple bogey' : '+' + d;
  }
  function svClass(d) { return d <= -2 ? 'eagle' : d === -1 ? 'birdie' : d === 0 ? '' : d === 1 ? 'bogey' : 'dbl'; }

  // All the per-round numbers, from the holes that have been entered.
  function stats(holes) {
    const s = { n: 0, strokes: 0, par: 0, putts: 0, fwHit: 0, fwN: 0, fwL: 0, fwR: 0, fwS: 0, gir: 0, puttsGir: 0,
      scrN: 0, scrY: 0, sandN: 0, sandY: 0, pen: 0, three: 0, one: 0,
      dist: { eagle: 0, birdie: 0, par: 0, bogey: 0, dbl: 0 }, byPar: { 3: [0, 0], 4: [0, 0], 5: [0, 0] } };
    holes.forEach(h => {
      if (!h.done) return;
      const d = h.strokes - h.par, g = girOf(h);
      s.n++; s.strokes += h.strokes; s.par += h.par; s.putts += h.putts; s.pen += h.pen || 0;
      if (h.putts >= 3) s.three++;
      if (h.putts === 1) s.one++;
      if (h.par >= 4 && h.fw) { s.fwN++; if (h.fw === 'hit') s.fwHit++; else if (h.fw === 'left') s.fwL++; else if (h.fw === 'right') s.fwR++; else s.fwS++; }
      if (g) { s.gir++; s.puttsGir += h.putts; } else { s.scrN++; if (d <= 0) s.scrY++; }
      if (h.sand) { s.sandN++; if (d <= 0) s.sandY++; }
      s.dist[d <= -2 ? 'eagle' : d === -1 ? 'birdie' : d === 0 ? 'par' : d === 1 ? 'bogey' : 'dbl']++;
      const bp = s.byPar[Math.min(5, Math.max(3, h.par))]; bp[0]++; bp[1] += d;
    });
    s.toPar = s.strokes - s.par;
    return s;
  }
  // Handicap strokes per hole for n strokes over these holes: one each on the hardest holes first (lowest hole
  // handicap), then a second time around. A plus player (n < 0) gives strokes back, starting on the easiest hole.
  // null when a hole has no handicap number, because then nobody knows where the strokes go.
  function allot(holes, n) {
    if (!holes.length || holes.some(h => !h.hcp)) return n ? null : holes.map(() => 0);
    const N = holes.length, full = Math.floor(Math.abs(n) / N), rest = Math.abs(n) % N;
    const order = holes.map((_, i) => i).sort((a, b) => holes[a].hcp - holes[b].hcp || a - b);
    if (n < 0) order.reverse();
    const out = Array(N).fill(0);
    order.forEach((i, rank) => { const k = full + (rank < rest ? 1 : 0); out[i] = n < 0 && k ? -k : k; });
    return out;
  }
  const round1 = v => Math.round(v * 10 + 1e-9) / 10;
  // Course rating for the holes played. A course of 18 only has its 18-hole rating, so one nine of it uses half.
  function ratingFor(r) {
    const c = r.course;
    return r.holes.length === 9 && (c.size === 18 || c.rating >= 50) ? c.rating / 2 : c.rating;
  }
  // Strokes a handicap index gets on the holes of this round (the World Handicap System course handicap).
  function courseHandicap(index, r) {
    const par = r.holes.reduce((a, h) => a + h.par, 0), idx = r.holes.length === 9 ? round1(index / 2) : index;
    return Math.round(idx * r.course.slope / 113 + (ratingFor(r) - par));
  }
  // The score that counts for the handicap: each hole stops at net double bogey (par + 2 + the strokes you get there),
  // or at par + 5 until there is an index. Without hole handicaps every hole gets the rounded-up share of strokes.
  function adjustedScore(r, index) {
    const ch = index == null ? 0 : courseHandicap(index, r);
    const get = index == null ? null : allot(r.holes, ch) || r.holes.map(() => Math.ceil(ch / r.holes.length));
    return r.holes.reduce((a, h, i) => a + Math.min(h.strokes, h.par + (get ? 2 + get[i] : 5)), 0);
  }
  const rated = r => r.finished && (r.holes.length === 18 || r.holes.length === 9) && r.course.rating > 0 && r.course.slope > 0 && r.holes.every(h => h.done);
  const rawDiff = (r, index) => (adjustedScore(r, index) - ratingFor(r)) * 113 / r.course.slope;
  // What a player with this index is expected to add on the nine holes they didn't play. The official table is not
  // published; this line matches the examples the USGA gives (14.0 → 8.5, 15.0 → 9.0).
  const expectedNine = index => 0.52 * index + 1.2;
  // World Handicap System index from a list of differentials, oldest first: the best 8 of the last 20, fewer with fewer rounds.
  function indexOf(list) {
    const diffs = list.slice(-20), n = diffs.length;
    if (n < 3) return null;
    const table = { 3: [1, -2], 4: [1, -1], 5: [1, 0], 6: [2, -1], 7: [2, 0], 8: [2, 0], 9: [3, 0], 10: [3, 0], 11: [3, 0], 12: [4, 0], 13: [4, 0], 14: [4, 0], 15: [5, 0], 16: [5, 0], 17: [6, 0], 18: [6, 0], 19: [7, 0], 20: [8, 0] };
    const [use, adj] = table[n], best = diffs.sort((a, b) => a - b).slice(0, use);
    return Math.max(-10, Math.min(54, round1(best.reduce((a, b) => a + b, 0) / use + adj)));
  }
  // Goes through the rated rounds in the order they were played, because the hole limit depends on the index at the time.
  // A 9-hole round counts as nine played plus nine expected; before there is an index, two of them make one 18.
  // Sample rounds only count while there are no finished rounds of your own.
  function handicapRun() {
    const sample = !db.rounds.some(r => r.finished && !r.sample);
    const list = [], diff = new Map();
    let wait = null;
    db.rounds.filter(r => !!r.sample === sample && rated(r))
      .sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)))
      .forEach(r => {
        const index = indexOf(list), raw = rawDiff(r, index);
        let d;
        if (r.holes.length === 18) d = round1(raw);
        else if (index != null) d = round1(raw + expectedNine(index));
        else if (wait) { d = round1(wait.raw + raw); diff.set(wait.id, d); wait = null; }
        else { wait = { id: r.id, raw }; return; }
        list.push(d); diff.set(r.id, d);
        // A nine still waiting for a partner can use the index as soon as there is one.
        const now = wait && indexOf(list);
        if (now != null && wait) { const w = round1(wait.raw + expectedNine(now)); list.push(w); diff.set(wait.id, w); wait = null; }
      });
    return { list, diff, sample };
  }
  // Score differential of one round (null when it isn't finished, isn't rated or is a nine waiting for another).
  function differential(r) {
    if (!rated(r)) return null;
    const run = handicapRun();
    if (run.diff.has(r.id)) return run.diff.get(r.id);
    return r.holes.length === 18 ? round1(rawDiff(r, null)) : null;
  }
  // Handicap index estimate: { n: scores used, value, sample: true when it comes from the sample rounds }.
  function handicapIndex() {
    const { list, sample } = handicapRun();
    return { n: Math.min(20, list.length), value: indexOf(list), sample: sample && list.length > 0 };
  }

  /* ---------- Navigation ---------- */
  let view = 'play', viewRound = null;
  function go(v, opts) {
    view = v;
    if (v !== 'play') gpsStop();
    if (opts && opts.round) viewRound = opts.round;
    $$('.view').forEach(s => s.classList.toggle('on', s.id === v));
    $$('[data-go]').forEach(b => b.setAttribute('aria-current', b.dataset.go === v ? 'page' : 'false'));
    render();
    window.scrollTo(0, 0);
  }
  /* ---------- 📲 Add to Home Screen (installguide.js, a copy of shared/install-guide.js) ---------- */
  // Loaded at once so Chrome's install prompt (beforeinstallprompt) is caught. A bar on the start
  // screen on phones and tablets in the browser (Not now = 30 days), ⋯ → Add to Home Screen, and
  // #add-home from the homepage's chooser opens the guide straight away.
  let ah = null;
  const ADDHOME_NOTE = 'Rounds already in Safari? The new icon keeps its own copy. Export them here first (⋯ → Export backup), then Import backup in the app.';
  function addHomeOffer() {
    if (!ah || ah.ahInstalled()) return false;
    if (!ah.ahPlatform().mobile && !ah.ahCanPrompt()) return false;
    if (navigator.webdriver && !window.__addHome) return false;
    let later = 0; try { later = +localStorage.getItem(KEY + '.addHomeLater') || 0; } catch (e) {}
    return Date.now() - later > 30 * 864e5;
  }
  function addHome() { closeSheet(); if (ah) ah.ahAdd({ name: 'Golf Stats', note: ADDHOME_NOTE }).then(() => render()); }
  import('./installguide.js').then(m => {
    ah = m; m.ahOnChange(() => render());
    if (m.ahFromLink()) setTimeout(() => { if (!m.ahInstalled()) addHome(); }, 600);
    render();
  }, () => {});

  /* ---------- ⌂ Apps (appshome.js, a copy of shared/apps-home.js) ---------- */
  // Opened from the Center Line Home Screen icon (the app folder /apps/ or the main page)? Put an
  // Apps or Home button at the left of the top bar to get back; a Home Screen app has no Safari back button.
  import('./appshome.js').then(m => {
    const b = m.appsHomeButton('iconbtn'), top = document.querySelector('header.top');
    if (b && top) top.insertBefore(b, top.firstChild);
  }, () => {});

  function render() {
    if (view === 'play') renderPlay();
    else if (view === 'summary') renderSummary();
    else if (view === 'stats') renderStats();
    else if (view === 'rounds') renderRounds();
    else if (view === 'courses') renderCourses();
    else if (view === 'admin') renderAdmin();
  }

  /* ---------- Play ---------- */
  let step = 1;
  function holeSoFar(h) {
    const parts = [`${h.strokes} stroke${h.strokes === 1 ? '' : 's'}`];
    if (h.par >= 4) parts.push(h.fw ? (h.fw === 'hit' ? 'Fairway hit' : 'Missed ' + h.fw) : 'Fairway not set');
    const g = girOf(h);
    const clubs = [h.tee && h.tee + ' off the tee', h.par >= 4 && h.appr && h.appr + ' in', (h.shots || []).length && h.shots.map(x => x.yds + ' yds').join(', ')].filter(Boolean);
    return `<p>${parts.join(' · ')}</p><p>GIR ${g ? 'hit' : 'missed'} · ${h.putts} putt${h.putts === 1 ? '' : 's'}${h.pen ? ' · ' + h.pen + ' penalt' + (h.pen === 1 ? 'y' : 'ies') : ''}${h.sand ? ' · bunker' : ''}</p>${clubs.length ? `<p>${clubs.join(' · ')}</p>` : ''}`;
  }
  function renderPlay() {
    const el = $('#play');
    const r = activeRound();
    if (!r) { gpsStop(); el.innerHTML = startScreen(); return; }
    const prevClubs = clubScroll(el);
    const h = r.holes[r.cur];
    const st = stats(r.holes);
    const last = r.cur === r.holes.length - 1;
    const maxPutts = Math.max(0, h.strokes - 1);
    const nextLabel = last ? 'Finish ✓' : '<span class="long">Next hole</span><span class="short">Next</span> →';
    const phoneBack = step === 2 ? 'step1' : r.cur > 0 ? 'prev' : '';
    el.dataset.step = step;
    pinTop(); gpsStart();
    el.innerHTML = `
      <div class="pinned">
        <div class="roundnav">
          ${phoneBack ? `<button class="btn back onlyphone" data-act="${phoneBack}" aria-label="${phoneBack === 'step1' ? 'Back to score' : 'Previous hole'}">‹</button>` : ''}
          ${r.cur > 0 ? `<button class="btn back onlywide" data-act="prev" aria-label="Previous hole">‹</button>` : ''}
          <div class="mid"><b>Hole ${h.n} <span class="par">· Par ${h.par}</span></b><span><i class="tp" aria-label="Score to par">${st.n ? sgn(st.toPar) : 'E'}</i> Thru ${st.n}</span></div>
          ${step === 1 ? `<button class="btn pri onlyphone" data-act="step2"><span class="long">Next: putts</span><span class="short">Putts</span> →</button>` : `<button class="btn pri onlyphone" data-act="next">${nextLabel}</button>`}
          <button class="btn pri onlywide" data-act="next">${nextLabel}</button>
        </div>
        <div class="holedots" role="group" aria-label="Jump to hole">${r.holes.map((x, i) =>
          `<button data-act="hole" data-i="${i}" class="${i === r.cur ? 'cur' : x.done ? 'done' : ''}" aria-label="Hole ${x.n}${x.done ? ', ' + x.strokes : ''}">${x.n}</button>`).join('')}</div>
      </div>
      <div class="grid3">
        <div class="card holecard s1">
          <div class="meta"><span class="cname">${esc(r.course.name)}${r.course.tees ? ' · ' + esc(r.course.tees) : ''}</span>
            <span>${[h.yards && h.yards + ' yds', h.hcp && 'Handicap ' + h.hcp].filter(Boolean).join(' · ')}</span>
            ${holeEditBtn(r)}</div>
          <span class="label" id="lblScore">Your score</span>
          <div class="stepper" role="group" aria-labelledby="lblScore">
            <button data-act="strokes" data-d="-1" aria-label="One less stroke">−</button>
            <output aria-live="polite">${h.strokes}<small>${holeName(h.strokes - h.par)}</small></output>
            <button data-act="strokes" data-d="1" aria-label="One more stroke">+</button>
          </div>
          ${partnerSteppers(r, h)}
          <span class="label">Fairway</span>
          ${h.par >= 4 ? `<div class="choices" role="group" aria-label="Fairway">
            ${['left', 'hit', 'right', 'short'].map(f => `<button data-act="fw" data-v="${f}" aria-pressed="${h.fw === f}"><i aria-hidden="true">${{ left: '←', hit: '✓', right: '→', short: '↓' }[f]}</i>${{ left: 'Left', hit: 'Hit', right: 'Right', short: 'Short' }[f]}</button>`).join('')}
          </div>` : `<div class="par3note">Par 3: no fairway to hit. Your tee shot counts toward the green.</div>`}
          <span class="label">Club off the tee${h.par === 3 ? ' (into the green)' : ''} <small class="opt">optional</small></span>
          ${clubChips('teeClub', h.tee, 'Club off the tee', h.par === 3 ? 'appr' : 'tee', h.par === 3 ? h.yards : null)}
          ${shotPanel(r, h)}
        </div>
        <div class="card s2">
          <div class="eyebrow">Finishing hole ${h.n}</div>
          <h1>Add your putts</h1>
          <p class="sub">How many times did you putt?</p>
          <div class="putts" role="group" aria-label="Putts">
            ${[0, 1, 2, 3].map(n => `<button data-act="putts" data-v="${n}" aria-pressed="${h.putts === n}" ${n > maxPutts ? 'disabled style="opacity:.35"' : ''}>${n}</button>`).join('')}
            <button data-act="putts" data-v="4+" aria-pressed="${h.putts >= 4}" ${maxPutts < 4 ? 'disabled style="opacity:.35"' : ''} aria-label="Four or more putts${h.putts >= 4 ? ', now ' + h.putts : ''}">${h.putts >= 4 ? h.putts : '4+'}</button>
          </div>
          <div class="gir ${girOf(h) ? 'yes' : ''}"><i class="dot"></i><div>Green in regulation: ${girOf(h) ? 'Yes' : 'No'}<small>${h.strokes - h.putts} shot${h.strokes - h.putts === 1 ? '' : 's'} to the green, par ${h.par} allows ${h.par - 2}</small></div></div>
          ${h.par >= 4 ? `<span class="label">Club into the green <small class="opt">optional</small></span>${clubChips('apprClub', h.appr, 'Club into the green', 'appr', apprYards(h))}` : ''}
          <details class="more" ${h.pen || h.sand ? 'open' : ''}>
            <summary>Penalties and bunkers</summary>
            <span class="label" id="lblPen">Penalty strokes</span>
            <div class="stepper sm" role="group" aria-labelledby="lblPen">
              <button data-act="pen" data-d="-1" aria-label="One less penalty">−</button>
              <output>${h.pen || 0}</output>
              <button data-act="pen" data-d="1" aria-label="One more penalty">+</button>
            </div>
            <span class="label">Greenside bunker</span>
            <div class="choices two" role="group" aria-label="Were you in a greenside bunker?">
              <button data-act="sand" data-v="0" aria-pressed="${!h.sand}">No</button>
              <button data-act="sand" data-v="1" aria-pressed="${!!h.sand}">Yes</button>
            </div>
            <p class="note">Sand saves and up-and-downs are worked out for you from your score.</p>
          </details>
          <div class="sofar"><div class="eyebrow">Hole ${h.n} so far</div>${holeSoFar(h)}</div>
        </div>
        <div class="card s3">${summaryCard(r, true)}</div>
      </div>`;
    // Keep the hole you're on in view in the scrolling strip of hole numbers.
    const strip = $('.holedots', el), cur = strip && $('.cur', strip);
    if (cur) { const a = strip.getBoundingClientRect(), b = cur.getBoundingClientRect(); strip.scrollLeft += (b.left - a.left) - (a.width - b.width) / 2; }

    el.dataset.hole = r.id + ':' + r.cur;
    centerClubs(el, prevClubs._h === el.dataset.hole ? prevClubs : {});
  }
  // Club pickers scroll sideways. Keep the picked club (or the suggested one, before you pick) in the
  // middle of the row. The row is redrawn on every tap, so it starts from where it was and glides over.
  function clubScroll(el) { const m = { _h: el.dataset.hole }; $$('.clubs.pick', el).forEach(row => { m[row.getAttribute('aria-label')] = row.scrollLeft; }); return m; }
  function centerClubs(el, prev) {
    $$('.clubs.pick', el).forEach(row => {
      const b = $('[data-mid]', row); if (!b) return;
      const was = prev[row.getAttribute('aria-label')];
      const to = b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2;
      if (was == null) { row.scrollLeft = to; return; }
      row.scrollLeft = was;
      if (Math.abs(was - to) > 1) row.scrollTo({ left: to, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }
  // The round bar sticks just under the app header; its height changes with the safe area and screen size.
  function pinTop() { const t = $('.top'); if (t) document.documentElement.style.setProperty('--toph', t.offsetHeight + 'px'); }
  addEventListener('resize', pinTop);
  function startScreen() {
    const fin = db.rounds.filter(r => r.finished).length;
    return `${addHomeOffer() ? `<div class="addhome" role="note"><span>📲 <b>Put Golf Stats on your Home Screen.</b> One tap opens it full screen, like an app, even with no signal on the course.</span><button class="btn pri" data-act="addHome">${ah.ahCanPrompt() ? 'Install' : '📲 Add to Home Screen'}</button><button class="btn" data-act="addHomeLater">Not now</button></div>` : ''}<div class="grid3">
      <div class="card">
        <div class="eyebrow">Golf, made simple</div>
        <h1>Track every hole</h1>
        <p class="sub">Score, fairways, greens in regulation and putts, one tap at a time. Everything saves on this device.</p>
        ${startArt()}
        <button class="btn pri wide" data-act="newRound">Start a round →</button>
        ${db.courses.length ? '' : `<p class="note" style="margin-top:14px">First time? Starting a round walks you through adding your course. Or <a href="#" data-act="sample">load sample rounds</a> to look around.</p>`}
      </div>
      <div class="card">
        <div class="eyebrow">What you get</div>
        <h2>Every stat that matters</h2>
        <ul style="padding-left:1.2em;margin:0;line-height:1.9">
          <li>Fairways hit, and which way you miss</li>
          <li>Greens in regulation, worked out for you</li>
          <li>Putts, putts per green, three-putts</li>
          <li>Scrambling and sand saves</li>
          <li>Scoring on par 3s, 4s and 5s</li>
          <li>Trends over time and a handicap estimate</li>
        </ul>
      </div>
      <div class="card">
        <div class="eyebrow">Your game</div>
        <h2>${fin ? fin + ' round' + (fin === 1 ? '' : 's') + ' saved' : 'No rounds yet'}</h2>
        <p class="sub">${fin ? 'See your trends on the Stats tab.' : 'Your scorecards and trends show up here after your first round.'}</p>
        <div class="row">${fin ? `<button class="btn" data-go="stats">See stats</button><button class="btn" data-go="rounds">All rounds</button>` : `<button class="btn" data-go="courses">Add a course</button>`}</div>
        <p class="note" style="margin-top:18px">Free, no ads, no account. Back up with ⋯ → Export.</p>
      </div>
    </div>`;
  }
  // Start-screen pictures. Each person picks one in ⋯ → Settings (saved on this device only).
  const ART = [
    // 1. Fairway: the winding fairway and green (the original)
    () => `<svg viewBox="0 0 320 140" class="startart" role="img" aria-label="A winding fairway to the green">
      <rect width="320" height="140" rx="18" fill="#e3eee5"/>
      <path d="M26 112 C90 40 150 40 190 78 S 270 116 296 58" fill="none" stroke="#86ad8b" stroke-width="22" stroke-linecap="round"/>
      <circle cx="296" cy="58" r="18" fill="#a9cbab"/><circle cx="296" cy="58" r="9" fill="none" stroke="#24603f" stroke-width="4"/></svg>`,
    // 2. Flagstick: the green, the cup, a ball rolling in
    () => `<svg viewBox="0 0 320 140" class="startart" role="img" aria-label="A ball rolling toward the cup and flag">
      <rect width="320" height="140" rx="18" fill="#e3eee5"/>
      <ellipse cx="170" cy="112" rx="150" ry="26" fill="#a9cbab"/><ellipse cx="170" cy="112" rx="110" ry="17" fill="#bcd8be"/>
      <ellipse cx="196" cy="110" rx="9" ry="3.5" fill="#183d2b"/>
      <path d="M196 110 V22" stroke="#183d2b" stroke-width="4" stroke-linecap="round"/>
      <path d="M199 23 L250 38 L199 54 Z" fill="#c8102e"/>
      <path d="M70 118 Q130 122 182 112" fill="none" stroke="#24603f" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round"/>
      <circle cx="64" cy="117" r="9" fill="#fff" stroke="#9fb3a6" stroke-width="1.5"/></svg>`,
    // 3. Ball on a tee, with the flag far down the hole
    () => `<svg viewBox="0 0 320 140" class="startart" role="img" aria-label="A golf ball on a tee, flag in the distance">
      <defs><clipPath id="ballc"><circle cx="110" cy="62" r="34"/></clipPath></defs>
      <rect width="320" height="140" rx="18" fill="#e3eee5"/>
      <path d="M0 108 Q160 86 320 100 V122 Q320 140 302 140 H18 Q0 140 0 122 Z" fill="#86ad8b"/>
      <path d="M170 100 Q240 80 320 88 V100 Q240 96 170 104 Z" fill="#a9cbab"/>
      <path d="M262 84 V44" stroke="#183d2b" stroke-width="2.5"/><path d="M263 45 L284 51 L263 57Z" fill="#c8102e"/>
      <path d="M100 96 H120 L113 104 V128 L110 132 L107 128 V104 Z" fill="#f3ead2" stroke="#c9b98f" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="110" cy="62" r="34" fill="#fff" stroke="#c9d6cc" stroke-width="2"/>
      <g clip-path="url(#ballc)" fill="#dfe8e1">${[...Array(42)].map((_, i) => { const x = 80 + (i % 7) * 10 + (Math.floor(i / 7) % 2) * 5, y = 34 + Math.floor(i / 7) * 10; return `<circle cx="${x}" cy="${y}" r="2.6"/>`; }).join('')}</g>
      <circle cx="98" cy="50" r="9" fill="#fff" opacity=".7"/></svg>`,
    // 4. Hole map: tee box, fairway, bunkers, water, green, with the shot line
    () => `<svg viewBox="0 0 320 140" class="startart" role="img" aria-label="Map of a golf hole with bunkers and water">
      <rect width="320" height="140" rx="18" fill="#a9cbab"/>
      <path d="M40 104 C100 104 120 46 190 46 S 270 70 282 60" fill="none" stroke="#86ad8b" stroke-width="38" stroke-linecap="round"/>
      <ellipse cx="150" cy="96" rx="26" ry="14" fill="#9cc6d9"/>
      <ellipse cx="214" cy="20" rx="20" ry="8" fill="#eadfbf"/><ellipse cx="292" cy="88" rx="14" ry="7" fill="#eadfbf"/>
      <circle cx="280" cy="58" r="22" fill="#c4e0c2"/>
      <rect x="22" y="94" width="26" height="20" rx="4" fill="#c4e0c2"/>
      <path d="M36 104 Q110 70 168 50 T 280 58" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round"/>
      <circle cx="168" cy="50" r="4" fill="#fff"/>
      <path d="M280 58 V26" stroke="#183d2b" stroke-width="2.5"/><path d="M281 27 L300 33 L281 39Z" fill="#c8102e"/></svg>`,
    // 5. Scorecard and pencil
    () => `<svg viewBox="0 0 320 140" class="startart" role="img" aria-label="A golf scorecard with a pencil and ball">
      <rect width="320" height="140" rx="18" fill="#e3eee5"/>
      <g transform="rotate(-6 150 70)"><rect x="46" y="22" width="210" height="96" rx="8" fill="#fff" stroke="#c9d6cc" stroke-width="2"/>
      <rect x="46" y="22" width="210" height="20" rx="8" fill="#24603f"/><rect x="46" y="34" width="210" height="8" fill="#24603f"/>
      ${[...Array(9)].map((_, i) => `<text x="${70 + i * 21}" y="36" font-size="10" fill="#fff" text-anchor="middle" font-family="sans-serif" font-weight="700">${i + 1}</text>`).join('')}
      ${[0, 1, 2].map(r => `<line x1="52" x2="250" y1="${66 + r * 22}" y2="${66 + r * 22}" stroke="#e3eee5" stroke-width="1.5"/>`).join('')}
      ${[4, 5, 3, 4, 4, 3, 5, 4, 4].map((v, i) => `<text x="${70 + i * 21}" y="60" font-size="12" fill="#5b7264" text-anchor="middle" font-family="sans-serif">${v}</text>`).join('')}
      ${[4, 6, 2, 4, 5, 3, 5, 4, 3].map((v, i) => `<text x="${70 + i * 21}" y="82" font-size="13" fill="#183d2b" text-anchor="middle" font-family="sans-serif" font-weight="700">${v}</text>`).join('')}
      <circle cx="112" cy="78" r="8" fill="none" stroke="#c8102e" stroke-width="1.6"/><circle cx="238" cy="78" r="8" fill="none" stroke="#c8102e" stroke-width="1.6"/>
      <rect x="83" y="70" width="16" height="16" fill="none" stroke="#2c5f8a" stroke-width="1.6"/></g>
      <g transform="rotate(32 250 90)"><rect x="196" y="84" width="100" height="11" rx="2" fill="#f2c14e"/><path d="M296 84 L312 89.5 L296 95Z" fill="#f3ead2"/><path d="M306 87.5 L312 89.5 L306 91.5Z" fill="#183d2b"/><rect x="186" y="84" width="12" height="11" rx="2" fill="#e59a9a"/></g>
      <circle cx="276" cy="112" r="13" fill="#fff" stroke="#c9d6cc" stroke-width="2"/></svg>`,
  ];
  const ART_NAMES = ['Fairway', 'Flagstick', 'Ball on a tee', 'Hole map', 'Scorecard'];
  // Settings live under their own key, so importing a backup from another device never changes them.
  const SKEY = 'clsGolf.settings';
  const settings = (() => { let v = {}; try { v = JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) {} return Object.assign({ art: 5, goals: {} }, v); })();
  const saveSettings = () => { try { localStorage.setItem(SKEY, JSON.stringify(settings)); } catch (e) {} };
  /* ---------- Usage counts (GoatCounter, centerlinesports.goatcounter.com) ----------
     One image request when the app opens (/golf) and the first time in a visit that a feature
     in STAT_ACTS is used (/golf/use/<name>). Only the feature's name: never rounds, courses,
     names or anything typed. No cookies. Off for http/localhost, test browsers, Do Not Track,
     Settings → "Count which features are used", and the site-wide switch on the Privacy page. */
  const STAT_CODE = 'centerlinesports';
  const STAT_ACTS = { newRound: 'round-start', finish: 'round-finish', findCourse: 'find-course', findNear: 'near-me', oglSearch: 'online-search', newCourse: 'new-course', share: 'share-card', print: 'print', markBall: 'gps-mark', bag: 'bag', editPlayers: 'playing-partners', settings: 'settings', syncOn: 'sync-on', sample: 'sample-rounds', ask: 'help-chat', howto: 'how-to', goAdmin: 'admin' };
  const statsOn = () => {
    try { if (localStorage.getItem('centerlineStats') === 'off') return false; } catch (e) {}
    return !!STAT_CODE && location.protocol === 'https:' && /(^|\.)centerlinesports\.app$/.test(location.hostname)
      && !navigator.webdriver && navigator.doNotTrack !== '1' && window.doNotTrack !== '1' && settings.stats !== false;
  };
  const statCount = (path, title, event) => { if (!statsOn()) return false;
    const q = new URLSearchParams({ p: '/golf' + (path ? '/' + path : ''), t: title || '', rnd: Math.random().toString(36).slice(2, 8) });
    if (event) q.set('e', 'true'); else { if (document.referrer) q.set('r', document.referrer); q.set('s', screen.width + ',' + screen.height + ',' + (devicePixelRatio || 1)); }
    try { new Image().src = `https://${STAT_CODE}.goatcounter.com/count?${q}`; } catch (e) { return false; } return true; };
  const statOnce = name => { let seen = []; try { seen = JSON.parse(sessionStorage.getItem('clsGolf.counted') || '[]'); } catch (e) {}
    if (seen.includes(name) || !statCount('use/' + name, name, true)) return; seen.push(name); try { sessionStorage.setItem('clsGolf.counted', JSON.stringify(seen)); } catch (e) {} };
  setTimeout(() => statCount('', document.title), 1200);
  window.golfStats = { statsOn, statCount, STAT_ACTS };
  const artIndex = () => (settings.art >= 1 && settings.art <= ART.length ? settings.art : 5);
  const startArt = () => ART[artIndex() - 1]();
  const cardPicker = () => `<div class="chips cardpick" role="radiogroup" aria-label="Scorecard style">${CARD_STYLES.map(([k, n]) => `<button role="radio" data-act="setCard" data-v="${k}" aria-checked="${cardStyle() === k}">${n}</button>`).join('')}</div>`;
  function settingsSheet() {
    sheet(`<h2>Settings</h2>
      <label class="field"><span>Your name (for playing partners)</span><input data-setting="name" maxlength="20" autocomplete="off" placeholder="You" value="${esc(settings.name || '')}"></label>
      <span class="label">My bag</span>
      <button class="btn wide" data-act="bag" style="justify-content:space-between">${bagSet() ? bag().length + ' clubs · ' + bag().slice(0, 4).join(', ') + (bag().length > 4 ? '…' : '') : 'Set up my bag'} ›</button>
      <span class="label">Scorecard style</span>
      ${cardPicker()}
      <span class="label">Start screen picture</span>
      <div class="artpick" role="radiogroup" aria-label="Start screen picture">${ART.map((f, i) => `<button role="radio" data-act="setArt" data-v="${i + 1}" aria-checked="${artIndex() === i + 1}">${f()}<span>${ART_NAMES[i]}</span></button>`).join('')}</div>
      <span class="label">Near me distance</span>
      <div class="chips" role="radiogroup" aria-label="Near me distance">${RADII.map(r => `<button role="radio" data-act="radius" data-v="${r}" aria-checked="${radius() === r}" aria-pressed="${radius() === r}">${r} mi</button>`).join('')}</div>
      <p class="note" style="margin-top:6px">Find a course lists the courses this close to you first.</p>
      ${goalsForm()}
      ${adminSettings()}
      <span class="label">Usage counts</span>
      <label class="field" style="display:flex;gap:10px;align-items:center"><input type="checkbox" data-setting="stats"${settings.stats === false ? '' : ' checked'} style="width:22px;height:22px"><span>Count which features are used</span></label>
      <p class="note" style="margin-top:2px">With GoatCounter: only a feature's name (like “start round”), never your rounds, courses or names. No cookies; Do Not Track is respected. <a href="/privacy/#counts" target="_blank" rel="noopener">Privacy</a></p>
      <p class="note">Settings are saved on this device only, so each person can set up their own.</p>
      <div class="row end"><button class="btn pri" data-act="closeSettings">Done</button></div>`);
  }
  const golfBallArt = () => `<svg viewBox="0 0 320 110" class="holepic" style="height:110px" aria-hidden="true"><path d="M20 92 C90 30 150 30 190 64 S 270 96 300 46" fill="none" stroke="#86ad8b" stroke-width="20" stroke-linecap="round"/><circle cx="300" cy="46" r="16" fill="#a9cbab"/><circle cx="300" cy="46" r="8" fill="none" stroke="#24603f" stroke-width="4"/></svg>`;

  function setHole(fn) {
    const r = activeRound(); if (!r) return;
    const h = r.holes[r.cur];
    fn(h, r);
    if (h.putts > h.strokes - 1) h.putts = Math.max(0, h.strokes - 1);
    r.updated = Date.now(); save(); renderPlay();
  }
  function moveTo(r, i) {
    const to = Math.max(0, Math.min(r.holes.length - 1, i));
    if (to !== r.cur) r.gpsFrom = null; // a new hole starts a new chain of shots
    r.cur = to;
    step = 1; r.updated = Date.now(); save(); renderPlay(); window.scrollTo(0, 0);
  }


  /* ---------- Goals ---------- */
  // Each goal compares a round, scaled to 18 holes, with a target. Settings keep { on, t } per goal on this device.
  const GOALS = [
    { k: 'score', def: 90, step: 1, label: t => `Score under ${t}`, val: s => s.strokes / s.n * 18, ok: (v, t) => v < t, show: v => Math.round(v) },
    { k: 'putts', def: 32, step: 1, on: true, label: t => `Under ${t} putts`, val: s => s.putts / s.n * 18, ok: (v, t) => v < t, show: v => Math.round(v) },
    { k: 'fw', def: 50, step: 5, label: t => `Fairways ${t}%+`, val: s => s.fwN ? 100 * s.fwHit / s.fwN : null, ok: (v, t) => v >= t, show: v => Math.round(v) + '%' },
    { k: 'gir', def: 50, step: 5, label: t => `GIR ${t}%+`, val: s => 100 * s.gir / s.n, ok: (v, t) => v >= t, show: v => Math.round(v) + '%' },
    { k: 'updn', def: 40, step: 5, label: t => `Up & down ${t}%+`, val: s => s.scrN ? 100 * s.scrY / s.scrN : null, ok: (v, t) => v >= t, show: v => Math.round(v) + '%' },
    { k: 'three', def: 1, step: 1, label: t => `${t} or fewer 3-putts`, val: s => s.three / s.n * 18, ok: (v, t) => v <= t, show: v => Math.round(v) },
    { k: 'pen', def: 1, step: 1, label: t => `${t} or fewer penalties`, val: s => s.pen / s.n * 18, ok: (v, t) => v <= t, show: v => Math.round(v) },
  ];
  const goalCfg = g => { const c = settings.goals[g.k] || {}; return { on: c.on != null ? c.on : !!g.on, t: c.t != null ? c.t : g.def }; };
  // Results for a round's stats: [{ g, label, met, shown }] for each goal that is on. Needs at least 9 holes.
  function goalResults(st) {
    if (st.n < 9) return [];
    return GOALS.map(g => ({ g, c: goalCfg(g) })).filter(x => x.c.on).map(({ g, c }) => {
      const v = g.val(st);
      return { g, label: g.label(c.t), met: v != null && g.ok(v, c.t), shown: v == null ? '–' : g.show(v) };
    });
  }
  const goalChips = st => { const gr = goalResults(st); return gr.length ? `<span class="goals">${gr.map(x => `<span class="goal ${x.met ? 'met' : 'miss'}">${x.met ? '✓' : '✗'} ${esc(x.label)}</span>`).join('')}</span>` : ''; };
  function goalsCard(st) {
    const gr = goalResults(st);
    return `<div class="card"><div class="eyebrow">Your goals</div><h2>${gr.length ? gr.filter(x => x.met).length + ' of ' + gr.length + ' met' : 'Goals'}</h2>
      ${gr.length ? gr.map(x => `<div class="statline">${x.met ? '✓' : '✗'} ${esc(x.label)} <b>${x.shown}</b></div>`).join('') : `<p class="muted">${st.n < 9 ? 'Goals are checked once 9 holes are in.' : 'No goals turned on.'}</p>`}
      <p class="note">Counts are scaled to 18 holes. Change your goals in ⋯ → Settings.</p></div>`;
  }
  function goalsForm() {
    return `<span class="label">Goals</span><p class="note" style="margin-top:-4px">Turn on the goals you want. Each round card and scorecard shows ✓ or ✗.</p>
      <div class="goalform">${GOALS.map(g => { const c = goalCfg(g); return `<div class="goalrow">
        <label><input type="checkbox" data-goal="${g.k}" ${c.on ? 'checked' : ''}> <span>${esc(g.label(c.t))}</span></label>
        <div class="stepper sm"><button data-act="goalT" data-k="${g.k}" data-d="-${g.step}" aria-label="Lower target">−</button><output>${c.t}</output><button data-act="goalT" data-k="${g.k}" data-d="${g.step}" aria-label="Raise target">+</button></div></div>`; }).join('')}</div>`;
  }


  /* ---------- Strokes gained (simple estimate) ---------- */
  // Real strokes gained needs every shot's distance. This estimate uses the stats you enter on each hole and
  // compares them with a typical scratch or bogey golfer. The four parts always add up to the total.
  const SG_BASE = {
    scratch: { name: 'Scratch golfer', over: 0, fw: 0.60, gir: 0.67, ppg: 1.80, pngir: 1.50, pen: 0.3 },
    bogey: { name: 'Bogey golfer', over: 1, fw: 0.45, gir: 0.22, ppg: 2.05, pngir: 1.80, pen: 1.2 },
  };
  const SG_FW = 0.8;   // strokes a fairway is worth versus a miss
  const SG_GIR = 1.0;  // strokes a green in regulation is worth versus a miss (the extra chip)
  // Strokes gained per 18 holes for a set of holes: { total, tee, approach, short, putting, n }
  function strokesGained(holes, baseKey) {
    const B = SG_BASE[baseKey] || SG_BASE.scratch, s = stats(holes);
    if (!s.n) return null;
    const k = 18 / s.n;
    const total = (s.par + B.over * s.n) - s.strokes;
    const putting = (s.gir * B.ppg + (s.n - s.gir) * B.pngir) - s.putts;
    const tee = (s.fwN ? SG_FW * (s.fwHit - B.fw * s.fwN) : 0) + (B.pen * s.n / 18 - s.pen);
    const approach = SG_GIR * (s.gir - B.gir * s.n);
    const short = total - putting - tee - approach;
    const f = v => Math.round(v * k * 10) / 10;
    return { total: f(total), tee: f(tee), approach: f(approach), short: f(short), putting: f(putting), n: s.n };
  }
  const sgBase = () => (SG_BASE[settings.sgBase] ? settings.sgBase : 'scratch');
  function sgCard(holes, sub) {
    const g = strokesGained(holes, sgBase());
    if (!g || g.n < 9) return `<div class="card"><div class="eyebrow">Strokes gained</div><h2>Where your strokes go</h2><p class="muted">Shows once 9 holes are in.</p></div>`;
    const parts = [['Off the tee', g.tee], ['Approach', g.approach], ['Short game', g.short], ['Putting', g.putting]];
    const max = Math.max(1, ...parts.map(p => Math.abs(p[1])), Math.abs(g.total) / 2);
    const worst = parts.slice().sort((a, b) => a[1] - b[1])[0], best = parts.slice().sort((a, b) => b[1] - a[1])[0];
    const row = (name, v, cls) => `<div class="sgrow ${cls || ''}"><span>${name}</span><div class="sgbar"><i class="${v >= 0 ? 'pos' : 'neg'}" style="${v >= 0 ? 'left:50%' : 'right:50%'};width:${Math.min(50, 50 * Math.abs(v) / max)}%"></i></div><b class="${v >= 0 ? 'pos' : 'neg'}">${sgn1(v)}</b></div>`;
    return `<div class="card"><div class="eyebrow">Strokes gained · estimate</div><h2>Where your strokes go</h2>
      <div class="chips" role="group" aria-label="Compare with" style="margin-bottom:8px">${Object.keys(SG_BASE).map(k => `<button data-act="sgBase" data-v="${k}" aria-pressed="${sgBase() === k}">vs ${SG_BASE[k].name.replace(' golfer', '')}</button>`).join('')}</div>
      ${parts.map(p => row(p[0], p[1])).join('')}${row('Total', g.total, 'tot')}
      <p class="sgsum">${worst[1] < 0 ? `<b>${worst[0]}</b> costs you the most (${sgn1(worst[1])}).` : 'You beat the baseline everywhere.'}${best[1] > 0 ? ` <b>${best[0]}</b> is your strength (${sgn1(best[1])}).` : ''}</p>
      <p class="note">Per 18 holes${sub ? ', ' + sub : ''}, compared with a ${SG_BASE[sgBase()].name.toLowerCase()}. + means strokes gained, − strokes lost. It's an estimate from fairways, greens, putts and penalties, since the app doesn't track shot distances.</p></div>`;
  }

  /* ---------- Playing partners, skins and Nassau ---------- */
  // A round can have up to 3 other players: r.players = [{ name, hcp }], and each hole keeps their scores in
  // h.ps (same order). Games live in r.games = { skins, skinAmt, nassau, nassauAmt, strokes }.
  // With games.strokes on, r.hcp (you) and players[].hcp are strokes over 18 holes and the games use net scores.
  const MAX_OTHERS = 3;
  const myName = () => (settings.name || '').trim() || 'You';
  const others = r => (r.players || []).filter(p => p && p.name);
  const hasGroup = r => others(r).length > 0;
  const groupNames = r => [myName(), ...others(r).map(p => p.name)];
  const scoreOf = (h, p) => p === 0 ? h.strokes : ((h.ps && h.ps[p - 1]) || h.par);
  // Handicap strokes for the games. The lowest handicap plays at scratch and everyone else gets the difference (half of it
  // for a 9-hole round), on the hardest holes first. Returns null when strokes are off, { why } when something is missing
  // (the games then use gross scores), or { give: strokes per player, holes: [player][hole index] }.
  function gameStrokes(r) {
    if (!(r.games && r.games.strokes) || !hasGroup(r)) return null;
    const names = groupNames(r), hcps = [r.hcp, ...others(r).map(p => p.hcp)];
    const miss = names.filter((_, p) => !Number.isFinite(hcps[p]));
    if (miss.length) return { why: `No handicap for ${miss.join(', ')} yet. Add it with Players and games` };
    const low = Math.min(...hcps), give = hcps.map(v => r.holes.length > 9 ? v - low : Math.round((v - low) / 2));
    const holes = give.map(n => allot(r.holes, n));
    if (holes.some(x => !x)) return { why: 'This round has no hole handicaps, so the app can\u2019t tell which holes get a stroke. Add them with Edit par on the hole screen' };
    return { give, holes };
  }
  // The score the games use: gross, or net when strokes are on.
  function gameScore(r) {
    const gs = gameStrokes(r), at = new Map(r.holes.map((h, i) => [h, i]));
    return (h, p) => scoreOf(h, p) - (gs && gs.holes ? gs.holes[p][at.get(h)] : 0);
  }
  // Skins: the lowest score on a hole wins a skin, but only if nobody ties it. A tie carries the skin to the next hole.
  function skins(r) {
    const N = groupNames(r).length, won = Array(N).fill(0), log = [], score = gameScore(r);
    let carry = 1;
    r.holes.forEach(h => {
      if (!h.done) return;
      const sc = Array.from({ length: N }, (_, p) => score(h, p)), lo = Math.min(...sc), at = sc.map((s, p) => s === lo ? p : -1).filter(p => p >= 0);
      if (at.length === 1) { won[at[0]] += carry; log.push({ n: h.n, p: at[0], v: carry }); carry = 1; }
      else { log.push({ n: h.n, p: -1, v: 0 }); carry++; }
    });
    return { won, log, carry: carry - 1 };
  }
  // Nassau: three bets, front 9, back 9 and the full 18 (one bet for a 9-hole round). Lowest total wins; a tie pushes.
  function nassau(r) {
    const N = groupNames(r).length, score = gameScore(r);
    const segs = r.holes.length > 9 ? [['Front 9', r.holes.slice(0, 9)], ['Back 9', r.holes.slice(9)], ['Overall', r.holes]] : [['Match', r.holes]];
    return segs.map(([name, hs]) => {
      const tot = Array.from({ length: N }, (_, p) => hs.filter(h => h.done).reduce((a, h) => a + score(h, p), 0));
      const played = hs.filter(h => h.done).length, over = played === hs.length;
      const lo = Math.min(...tot), at = tot.map((t, p) => t === lo ? p : -1).filter(p => p >= 0);
      return { name, tot, played, size: hs.length, over, winner: played && at.length === 1 ? at[0] : -1 };
    });
  }
  // Money: each skin, and each Nassau bet that is over, is paid to the winner by every other player.
  function settle(r) {
    const N = groupNames(r).length, net = Array(N).fill(0), g = r.games || {};
    const pay = (w, amt) => net.forEach((_, p) => { net[p] += p === w ? amt * (N - 1) : -amt; });
    if (g.skins && g.skinAmt) skins(r).log.forEach(x => { if (x.p >= 0) pay(x.p, x.v * g.skinAmt); });
    if (g.nassau && g.nassauAmt) nassau(r).forEach(s => { if (s.over && s.winner >= 0) pay(s.winner, g.nassauAmt); });
    return net.map(v => Math.round(v * 100) / 100);
  }
  const money = v => (v < 0 ? '−' : v > 0 ? '+' : '') + '$' + (Math.abs(v) % 1 ? Math.abs(v).toFixed(2) : Math.abs(v));
  function gamesCard(r) {
    if (!hasGroup(r)) return '';
    const names = groupNames(r), g = r.games || {};
    const done = r.holes.filter(h => h.done);
    const tot = names.map((_, p) => done.reduce((a, h) => a + scoreOf(h, p), 0));
    const par = done.reduce((a, h) => a + h.par, 0);
    const gs = gameStrokes(r), on = !!(gs && gs.holes), score = gameScore(r);
    const net = names.map((_, p) => done.reduce((a, h) => a + score(h, p), 0)), rank = on ? net : tot;
    const order = names.map((_, p) => p).sort((a, b) => rank[a] - rank[b]);
    let html = `<div class="card gamescard"><div class="eyebrow">Your group</div><h2>Leaderboard</h2>
      ${order.map((p, i) => `<div class="statline"><span>${i === 0 || rank[p] !== rank[order[i - 1]] ? i + 1 : '='}. ${esc(names[p])}</span><b>${!par ? '–' : on ? net[p] + ' net <small>· ' + tot[p] + ' gross</small>' : tot[p] + ' <small>· ' + sgn(tot[p] - par) + '</small>'}</b></div>`).join('')}`;
    if (gs && gs.why) html += `<p class="note warnnote">${esc(gs.why)}. Until then the games use gross scores.</p>`;
    if (on) {
      const where = p => { const by = {}; gs.holes[p].forEach((k, i) => { if (k) (by[k] = by[k] || []).push(r.holes[i].n); });
        return Object.keys(by).sort((a, b) => b - a).map(k => (by[k].length === r.holes.length ? 'every hole' : 'holes ' + by[k].join(', ')) + (+k > 1 ? ` (${k} each)` : '')).join('; '); };
      html += `<h3>Handicap strokes</h3>${names.map((nm, p) => `<div class="statline"><span>${esc(nm)}</span><b>${gs.give[p] || 'none'}</b></div>${gs.give[p] ? `<p class="note strokeholes">${where(p)}</p>` : ''}`).join('')}`;
    }
    if (g.skins) {
      const s = skins(r);
      html += `<h3>Skins${g.skinAmt ? ` <small class="muted">· ${money(g.skinAmt).replace('+', '')} a skin</small>` : ''}</h3>
        ${s.log.length ? `<div class="skinstrip" role="list" aria-label="Skins by hole">${s.log.map(x => `<span role="listitem" class="${x.p < 0 ? 'tie' : x.p === 0 ? 'me' : ''}" aria-label="Hole ${x.n}: ${x.p < 0 ? 'tied, carries over' : esc(names[x.p]) + ' wins ' + x.v}">${x.n}<b>${x.p < 0 ? '–' : esc(names[x.p].slice(0, 3))}</b>${x.v > 1 ? `<i>×${x.v}</i>` : ''}</span>`).join('')}</div>` : ''}
        ${names.map((nm, p) => `<div class="statline"><span>${esc(nm)}</span><b>${s.won[p]} skin${s.won[p] === 1 ? '' : 's'}</b></div>`).join('')}
        ${s.carry ? `<p class="note">${s.carry} skin${s.carry === 1 ? '' : 's'} carrying over${r.holes.every(h => h.done) ? ' with nobody left to win ' + (s.carry === 1 ? 'it' : 'them') : ''}.</p>` : ''}`;
    }
    if (g.nassau) {
      html += `<h3>Nassau${g.nassauAmt ? ` <small class="muted">· ${money(g.nassauAmt).replace('+', '')} a bet</small>` : ''}</h3>
        ${nassau(r).map(s => `<div class="statline"><span>${s.name}</span><b>${!s.played ? '<small>not started</small>' : s.winner < 0 ? (s.over ? 'Push (tie)' : 'All square <small>· thru ' + s.played + '</small>') : esc(names[s.winner]) + (s.over ? ' wins' : ' leads') + ` <small>· ${s.tot[s.winner]}${s.over ? '' : ' thru ' + s.played}</small>`}</b></div>`).join('')}`;
    }
    if ((g.skins && g.skinAmt) || (g.nassau && g.nassauAmt)) {
      const owed = settle(r);
      html += `<h3>Money</h3>${names.map((nm, p) => `<div class="statline"><span>${esc(nm)}</span><b class="${owed[p] > 0 ? 'pos' : owed[p] < 0 ? 'neg' : ''}">${money(owed[p])}</b></div>`).join('')}
        <p class="note">The winner of each skin and each finished Nassau bet is paid by every other player. ${on ? 'Skins and Nassau use net scores: gross minus handicap strokes.' : 'Scores are gross (no handicap strokes).'}</p>`;
    }
    return html + '</div>';
  }
  // The form used in Start a round and in Players and games.
  function playersForm(r) {
    const ps = r ? others(r) : [], g = (r && r.games) || {};
    const hv = v => Number.isFinite(v) ? (v < 0 ? '+' + -v : v) : '';
    const hin = (i, v, who) => `<input class="hin" data-phcp="${i}" inputmode="tel" maxlength="3" autocomplete="off" placeholder="Hcp" aria-label="${who} handicap" value="${hv(v)}">`;
    const past = [...new Set(db.rounds.flatMap(x => others(x).map(p => p.name)))].slice(0, 40);
    return `<span class="label">Playing with <small style="text-transform:none;letter-spacing:0">(optional, up to 3)</small></span>
      <datalist id="pastPlayers">${past.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <div class="pnames">${[0, 1, 2].map(i => `<div class="pnrow"><input data-pname="${i}" list="pastPlayers" maxlength="20" autocomplete="off" placeholder="Player ${i + 2}" aria-label="Player ${i + 2} name" value="${esc(ps[i] ? ps[i].name : '')}">${hin(i + 1, ps[i] && ps[i].hcp, 'Player ' + (i + 2))}</div>`).join('')}</div>
      <span class="label">Games</span>
      <div class="gamerow"><label><input type="checkbox" data-game="skins" ${g.skins ? 'checked' : ''}> Skins</label><label class="amt">$ <input data-amt="skinAmt" inputmode="decimal" placeholder="0" value="${g.skinAmt || ''}" aria-label="Dollars per skin"> a skin</label></div>
      <div class="gamerow"><label><input type="checkbox" data-game="nassau" ${g.nassau ? 'checked' : ''}> Nassau</label><label class="amt">$ <input data-amt="nassauAmt" inputmode="decimal" placeholder="0" value="${g.nassauAmt || ''}" aria-label="Dollars per Nassau bet"> a bet</label></div>
      <div class="gamerow"><label><input type="checkbox" data-game="strokes" ${g.strokes ? 'checked' : ''}> Use handicap strokes</label></div>
      <div class="hcpbox" ${g.strokes ? '' : 'hidden'}><label class="pnrow"><span>${esc(myName())}</span>${hin(0, r ? r.hcp : null, 'Your')}</label>
        <p class="note">Type each player's handicap as strokes over 18 holes (+2 for a plus player). The lowest plays at scratch and the others get the difference, on the hardest holes.<span class="hcphint"></span></p></div>
      <p class="note">Games count when you play with at least one other person. Leave $ empty to play for fun.</p>`;
  }
  // "12" is 12 strokes, "+2" (or "-2") is a plus player. null when empty or not a number.
  function parseHcp(t) {
    const m = /^([+\-−]?)\s*(\d{1,2})$/.exec(String(t).trim());
    return m ? Math.max(-10, Math.min(54, m[1] ? 0 - +m[2] : +m[2])) : null;
  }
  // Your strokes over 18 holes on this course, from your own handicap estimate.
  function myStrokes(c) {
    const hi = handicapIndex();
    if (hi.value == null || hi.sample || !c) return null;
    const nine = c.holes.length === 9, par = c.holes.reduce((a, h) => a + h.par, 0) * (nine ? 2 : 1);
    if (!(c.rating > 0 && c.slope > 0)) return Math.max(-10, Math.min(54, Math.round(hi.value)));
    const rating = nine && c.rating < 50 ? c.rating * 2 : c.rating;
    return Math.max(-10, Math.min(54, Math.round(hi.value * c.slope / 113 + rating - par)));
  }
  // Wires the handicap boxes: they show with the checkbox, your own box starts at your estimate for the course,
  // and a name you've played with before brings back the handicap it had last time.
  function wirePlayersForm(courseNow) {
    const box = $('[data-game=strokes]'), mine = $('[data-phcp="0"]'), form = $('.pnames');
    let auto = mine.value === '';
    const show = () => {
      $('.hcpbox').hidden = !box.checked; form.classList.toggle('withhcp', box.checked);
      const v = box.checked ? myStrokes(courseNow()) : null;
      if (auto && box.checked) mine.value = v == null ? '' : v < 0 ? '+' + -v : v;
      $('.hcphint').textContent = v == null ? '' : ` Your handicap estimate gives you ${v < 0 ? '+' + -v : v} here.`;
    };
    box.addEventListener('change', show); mine.addEventListener('input', () => { auto = false; });
    $$('[data-pname]').forEach((el, i) => el.addEventListener('change', () => {
      const h = $(`[data-phcp="${i + 1}"]`), name = el.value.trim().toLowerCase();
      if (h.value || !name) return;
      const seen = db.rounds.slice().sort((a, b) => b.updated - a.updated).flatMap(others).find(p => p.name.toLowerCase() === name && Number.isFinite(p.hcp));
      if (seen) h.value = seen.hcp < 0 ? '+' + -seen.hcp : seen.hcp;
    }));
    show(); return show;
  }
  function readPlayersForm(r) {
    const seen = new Set(), hcpAt = i => { const el = $(`[data-phcp="${i}"]`); return el ? parseHcp(el.value) : null; };
    const list = $$('[data-pname]').map((el, i) => ({ name: el.value.trim(), hcp: hcpAt(i + 1) })).filter(p => p.name && !seen.has(p.name.toLowerCase()) && seen.add(p.name.toLowerCase())).slice(0, MAX_OTHERS);
    const names = list.map(p => p.name);
    const old = others(r);
    // Keep each player's scores when their name stays; new names start at par.
    const keep = names.map(n => old.findIndex(p => p.name === n));
    r.holes.forEach(h => { const prev = h.ps || []; h.ps = names.map((_, i) => keep[i] >= 0 && prev[keep[i]] ? prev[keep[i]] : h.par); });
    r.players = list.map(p => p.hcp == null ? { name: p.name } : p);
    r.hcp = hcpAt(0);
    const amt = k => { const el = $(`[data-amt="${k}"]`), v = el ? parseFloat(el.value) : NaN; return isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : null; };
    const chk = k => { const el = $(`[data-game="${k}"]`); return !!(el && el.checked); };
    r.games = { skins: chk('skins'), skinAmt: amt('skinAmt'), nassau: chk('nassau'), nassauAmt: amt('nassauAmt'), strokes: chk('strokes') };
  }
  function playersSheet(r) {
    sheet(`<h2>Players and games</h2><p class="sub">${esc(r.course.name)}, ${fmtDate(r.date)}. You show up as “${esc(myName())}”; change it in ⋯ → Settings.</p>
      ${playersForm(r)}
      <div class="row end"><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="savePlayers" data-r="${r.id}">Save</button></div>`);
    wirePlayersForm(() => ({ ...r.course, holes: r.course.size === 18 && r.holes.length === 9 ? [...r.holes, ...r.holes] : r.holes }));
  }
  // Partner score steppers on the hole card.
  function partnerSteppers(r, h) {
    if (!hasGroup(r)) return '';
    const gs = gameStrokes(r), at = r.holes.indexOf(h);
    const gets = gs && gs.holes ? groupNames(r).map((nm, p) => [nm, gs.holes[p][at]]).filter(x => x[1]) : null;
    const line = !gets ? '' : `<p class="note holestrokes">${gets.length ? 'Strokes here: ' + gets.map(([nm, k]) => `<b>${esc(nm)}</b> ${k}`).join(', ') : 'No handicap strokes on this hole'}</p>`;
    return `<span class="label">Your group</span>${line}<div class="pscores">${others(r).map((p, i) => { const v = scoreOf(h, i + 1); return `<div class="prow">
      <span class="pn">${esc(p.name)}</span>
      <div class="stepper sm" role="group" aria-label="${esc(p.name)} score">
        <button data-act="pstroke" data-p="${i}" data-d="-1" aria-label="One less for ${esc(p.name)}">−</button>
        <output>${v}<small>${holeName(v - h.par)}</small></output>
        <button data-act="pstroke" data-p="${i}" data-d="1" aria-label="One more for ${esc(p.name)}">+</button>
      </div></div>`; }).join('')}</div>`;
  }

  /* ---------- Clubs and GPS shot distances ---------- */
  // Per hole: h.tee = club off the tee, h.appr = club into the green (par 4/5; on a par 3 the tee shot is the approach).
  // h.shots = [{ club, yds, from: {lat, lng}, to: {lat, lng}, t }] measured with "Mark ball". All optional.
  // Every club you can put in your bag, longest to shortest. 'Hybrid' is the old generic hybrid from
  // before numbered hybrids; it stays so rounds saved with it still show up in the Clubs card.
  const CLUB_GROUPS = [
    ['Woods', ['Driver', '2W', '3W', '4W', '5W', '7W', '9W']],
    ['Hybrids', ['2H', '3H', '4H', '5H', '6H', '7H']],
    ['Irons', ['1i', '2i', '3i', '4i', '5i', '6i', '7i', '8i', '9i']],
    ['Wedges', ['PW', 'GW', 'AW', 'SW', 'LW']],
    ['Wedges by loft', ['46°', '48°', '50°', '52°', '54°', '56°', '58°', '60°', '62°', '64°', '69°']],
  ];
  const CLUBS = CLUB_GROUPS.flatMap(g => g[1]);
  CLUBS.splice(CLUBS.indexOf('7H') + 1, 0, 'Hybrid');
  const DEFAULT_BAG = ['Driver', '3W', '5W', '4H', '5i', '6i', '7i', '8i', '9i', 'PW', 'GW', 'SW', 'LW'];
  const bagSet = () => Array.isArray(settings.bag) && settings.bag.length > 0;
  const bag = () => { const b = bagSet() ? settings.bag : DEFAULT_BAG; return CLUBS.filter(c => b.includes(c)); };
  // The club to put in the middle of a picker when none is picked yet: Driver off a par 4/5 tee,
  // otherwise the bag club whose measured average is closest to the yards left (or a mid iron).
  function suggestClub(list, kind, yards) {
    if (!list.length) return null;
    if (kind === 'tee') return list.includes('Driver') ? 'Driver' : list[0];
    let best = null, gap = Infinity;
    if (yards > 0) clubStats(db.rounds.flatMap(r => r.holes)).forEach(s => { if (s.avg && list.includes(s.club) && Math.abs(s.avg - yards) < gap) { gap = Math.abs(s.avg - yards); best = s.club; } });
    return best || (list.includes('7i') ? '7i' : list[Math.floor(list.length / 2)]);
  }
  // Yards left for the approach on a par 4, when the tee shot was measured with Mark ball.
  const apprYards = h => h.par === 4 && h.yards && h.shots && h.shots[0] ? h.yards - h.shots[0].yds : null;
  function clubChips(act, cur, label, kind, yards) {
    const inBag = bag(), list = CLUBS.filter(c => inBag.includes(c) || c === cur);
    const mid = cur || suggestClub(list, kind, yards);
    return `<div class="clubs pick" role="group" aria-label="${label}">${list.map(c => `<button data-act="${act}" data-v="${c}" aria-pressed="${cur === c}"${c === mid ? ' data-mid="1"' : ''}>${c}</button>`).join('')}</div>
      <button class="bagedit" data-act="bag">${bagSet() ? `My bag · ${inBag.length} club${inBag.length === 1 ? '' : 's'}` : 'Set up my bag'} ›</button>`;
  }
  // Redraw the bag sheet where it was scrolled, and the hole screen behind it so its pickers match.
  let bagFrom = null;
  function bagChanged() {
    const p = $('#sheet .panel'), top = p ? p.scrollTop : 0;
    bagSheet(); const q = $('#sheet .panel'); if (q) q.scrollTop = top;
    if (view === 'play') renderPlay();
  }
  // My bag: pick the clubs you carry; only these show in the club pickers on the hole screen.
  function bagSheet() {
    const b = bag(), n = b.length;
    sheet(`<h2>My bag</h2>
      <p class="sub">Tap the clubs you carry. Only these show when you pick your club off the tee and into the green.</p>
      <p class="bagcount ${n > 14 ? 'over' : ''}" aria-live="polite"><b>${n}</b> club${n === 1 ? '' : 's'} in your bag${n > 14 ? ' · the rules allow 14 (plus a putter is not counted here)' : ''}</p>
      ${CLUB_GROUPS.map(([g, cs]) => `<span class="label">${g}</span>
      <div class="clubs wrap" role="group" aria-label="${g}">${cs.map(c => `<button data-act="bagClub" data-v="${c}" aria-pressed="${b.includes(c)}">${c}</button>`).join('')}</div>`).join('')}
      ${b.includes('Hybrid') ? `<span class="label">Older</span><div class="clubs wrap"><button data-act="bagClub" data-v="Hybrid" aria-pressed="true">Hybrid</button></div>` : ''}
      <p class="note">Your bag is saved on this device. Putter isn't listed: putts are counted on their own.</p>
      <div class="row end"><button class="btn" data-act="bagReset">Use the standard set</button><button class="btn pri" data-act="closeBag">Done</button></div>`);
  }
  // Great-circle distance in yards (haversine). Good to a few yards at golf distances.
  function yardsBetween(a, b) {
    const R = 6371008.8, rad = x => x * Math.PI / 180;
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h)) * 1.0936133;
  }
  // GPS: watch only while a round is on screen. Keep the last few good fixes (accuracy ≤ GPS_OK m) and average them.
  const GPS_OK = 12;
  let gpsWatch = null, gpsFixes = [], gpsLast = null, gpsErr = '';
  function gpsStart() {
    if (gpsWatch != null || !navigator.geolocation) return;
    gpsErr = '';
    gpsWatch = navigator.geolocation.watchPosition(p => {
      gpsLast = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, t: Date.now() };
      if (gpsLast.acc <= GPS_OK) { gpsFixes.push(gpsLast); gpsFixes = gpsFixes.filter(f => Date.now() - f.t < 8000).slice(-4); }
      updateGpsUI();
    }, e => { gpsErr = e.code === 1 ? 'Location is off for this site. Allow it in Settings → Safari → Location (or your browser settings).' : 'Waiting for GPS…'; updateGpsUI(); },
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
  }
  function gpsStop() { if (gpsWatch != null && navigator.geolocation) navigator.geolocation.clearWatch(gpsWatch); gpsWatch = null; gpsFixes = []; gpsLast = null; }
  function gpsFix() {
    const last = gpsFixes[gpsFixes.length - 1];
    if (!last || Date.now() - last.t > 8000) return null;
    // Average only the recent fixes that agree with the latest one (within 6 m), so walking doesn't smear the spot.
    const fs = gpsFixes.filter(f => Date.now() - f.t < 8000 && yardsBetween(f, last) < 6.6);
    return { lat: fs.reduce((a, f) => a + f.lat, 0) / fs.length, lng: fs.reduce((a, f) => a + f.lng, 0) / fs.length, acc: Math.min(...fs.map(f => f.acc)) };
  }
  function gpsStatus() {
    if (!navigator.geolocation) return 'GPS isn’t available in this browser.';
    if (gpsErr && !gpsLast) return gpsErr;
    if (!gpsLast) return 'Finding GPS…';
    return gpsLast.acc <= GPS_OK ? `GPS ready (±${Math.round(gpsLast.acc * 1.09)} yds)` : `Waiting for a better GPS signal (±${Math.round(gpsLast.acc * 1.09)} yds)`;
  }
  // The club a new shot belongs to: the first shot on a hole is the tee club, the next is the approach club.
  const shotClub = h => (!h.shots || !h.shots.length) ? (h.tee || null) : (h.par >= 4 ? h.appr || null : null);
  function shotPanel(r, h) {
    const shots = h.shots || [];
    return `<div class="shotpanel" id="shotPanel">
      <div class="shotrow"><span class="label" style="margin:0">Shot distance</span><span class="gps">${esc(gpsStatus())}</span></div>
      ${shots.length ? `<div class="shotlist">${shots.map((s, i) => `<span class="shot"><b>${s.yds}</b> yds${s.club ? ' · ' + esc(s.club) : ''}<button data-act="delShot" data-i="${i}" aria-label="Remove ${s.yds} yard shot">×</button></span>`).join('')}</div>` : ''}
      <button class="btn wide markball${r.gpsFrom ? ' pri' : ''}" data-act="markBall">${r.gpsFrom ? '📍 At your ball: tap to measure' : '📍 Mark where you hit from'}</button>
      ${r.gpsFrom ? `<button class="linkbtn" data-act="cancelMark">Cancel</button>` : `<p class="note" style="margin:6px 0 0">Tap where you hit from, walk to your ball, tap again. Each measured shot starts the next one.</p>`}
    </div>`;
  }
  function updateGpsUI() { const g = $('#shotPanel .gps'); if (g) g.textContent = gpsStatus(); }
  function markBall() {
    const r = activeRound(); if (!r) return;
    const f = gpsFix();
    if (!f) { toast(gpsLast ? 'GPS isn’t accurate enough yet. Hold on a few seconds and try again.' : gpsStatus()); return; }
    const h = r.holes[r.cur];
    if (!r.gpsFrom) { r.gpsFrom = { lat: f.lat, lng: f.lng }; r.updated = Date.now(); save(); renderPlay(); toast('Start marked. Tap again at your ball.'); return; }
    const yds = Math.round(yardsBetween(r.gpsFrom, f));
    if (yds < 5) { toast('That’s only a few yards. Walk to your ball, then tap.'); return; }
    if (yds > 450) { toast(`That reads ${yds} yds, which looks wrong. Tap Cancel and mark again.`); return; }
    h.shots = h.shots || [];
    h.shots.push({ club: shotClub(h), yds, from: r.gpsFrom, to: { lat: f.lat, lng: f.lng }, t: Date.now() });
    r.gpsFrom = { lat: f.lat, lng: f.lng };
    r.updated = Date.now(); save(); renderPlay(); toast(`${yds} yds${h.shots[h.shots.length - 1].club ? ' with ' + h.shots[h.shots.length - 1].club : ''}.`);
  }
  // Per-club numbers over a set of holes: tee clubs (fairways), approach clubs (greens), measured distances.
  function clubStats(holes) {
    const m = {};
    const get = c => (m[c] = m[c] || { club: c, tee: 0, fwN: 0, fwHit: 0, fwL: 0, fwR: 0, appr: 0, gir: 0, yds: [] });
    holes.forEach(h => {
      if (!h.done) return;
      if (h.tee) { const s = get(h.tee); s.tee++; if (h.par >= 4 && h.fw) { s.fwN++; if (h.fw === 'hit') s.fwHit++; else if (h.fw === 'left') s.fwL++; else if (h.fw === 'right') s.fwR++; } if (h.par === 3) { s.appr++; if (girOf(h)) s.gir++; } }
      if (h.appr && h.par >= 4) { const s = get(h.appr); s.appr++; if (girOf(h)) s.gir++; }
      (h.shots || []).forEach(sh => { if (sh.club) get(sh.club).yds.push(sh.yds); });
    });
    return CLUBS.map(c => m[c]).filter(Boolean).map(s => {
      const y = s.yds.slice().sort((a, b) => a - b), n = y.length;
      const avg = n ? Math.round(y.reduce((a, b) => a + b, 0) / n) : null;
      const lo = n >= 4 ? y[Math.floor(n * 0.25)] : null, hi = n >= 4 ? y[Math.ceil(n * 0.75) - 1] : null;
      const miss = s.fwN - s.fwHit ? (s.fwL > s.fwR ? 'left' : s.fwR > s.fwL ? 'right' : 'both ways') : null;
      return { ...s, n, avg, long: n ? y[n - 1] : null, lo, hi, miss };
    });
  }
  function clubsCard(holes, sub) {
    const cs = clubStats(holes);
    if (!cs.length) return '';
    return `<div class="card clubscard"><div class="eyebrow">Clubs${sub ? ' · ' + sub : ''}</div><h2>Your bag</h2>
      <table class="ctable"><thead><tr><th>Club</th><th>Avg yds</th><th>Long</th><th>Result</th></tr></thead><tbody>
      ${cs.map(s => `<tr><td><b>${esc(s.club)}</b></td>
        <td>${s.avg != null ? s.avg : '–'}${s.lo != null ? `<small class="muted"><br>${s.lo}–${s.hi}</small>` : ''}</td>
        <td>${s.long != null ? s.long : '–'}</td>
        <td>${[s.fwN && `${pct(s.fwHit, s.fwN)}% fairways<small class="muted"><br>${s.fwN} tee shot${s.fwN === 1 ? '' : 's'}${s.miss ? ', misses ' + s.miss : ''}</small>`, s.appr && `${pct(s.gir, s.appr)}% greens<small class="muted"><br>${s.appr} approach${s.appr === 1 ? '' : 'es'}</small>`].filter(Boolean).join('<br>') || '–'}</td></tr>`).join('')}
      </tbody></table>
      <p class="note">Avg and Long come from shots you measured with Mark ball (the range under Avg is your middle half once you have 4 or more). Fairway and green percentages come from the clubs you picked.</p></div>`;
  }

  /* ---------- Share card ---------- */
  // Draws a 1080×1350 round summary on a canvas, for texting to friends.
  function shareCanvas(r) {
    const st = stats(r.holes), W = 1080, H = 1350, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d'), F = (w, px) => `${w} ${px}px -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif`;
    const rr = (X, Y, w, h, rad, fill) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, rad) : x.rect(X, Y, w, h); x.fillStyle = fill; x.fill(); };
    x.fillStyle = '#183d2b'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#24603f'; x.beginPath(); x.ellipse(W - 80, 120, 360, 260, 0, 0, Math.PI * 2); x.fill();
    x.textBaseline = 'alphabetic'; x.fillStyle = '#a9cbab'; x.font = F(800, 30);
    x.fillText('CENTER  |  LINE  SPORTS', 72, 104); x.fillStyle = '#fff'; x.font = F(700, 40); x.fillText('Golf Stats', 72, 152);
    // course and date
    x.font = F(700, 56); let name = r.course.name; while (x.measureText(name).width > 640 && name.length > 4) name = name.slice(0, -2);
    if (name !== r.course.name) name = name.trim() + '…';
    x.fillText(name, 72, 270);
    x.font = F(500, 38); x.fillStyle = '#cfe2d2'; x.textAlign = 'right'; x.fillText(numDate(r.date), W - 72, 270); x.textAlign = 'left';
    if (r.course.tees) x.fillText(r.course.tees + ' tees', 72, 322);
    // score
    x.fillStyle = '#fff'; x.font = F(800, 250); const sc = String(st.n ? st.strokes : '–'); x.fillText(sc, 64, 580);
    const sx = 64 + x.measureText(sc).width + 40;
    x.font = F(800, 54); const tp = st.n ? sgn(st.toPar) : ''; const tw = x.measureText(tp).width + 36;
    rr(sx, 380, tw, 76, 14, st.toPar < 0 ? '#c8102e' : '#fff'); x.fillStyle = st.toPar < 0 ? '#fff' : '#183d2b'; x.fillText(tp, sx + 18, 438);
    x.fillStyle = '#cfe2d2'; x.font = F(700, 42); x.fillText(st.n === r.holes.length ? r.holes.length + ' holes' : 'Thru ' + st.n, sx, 520);
    const bird = st.dist.birdie + st.dist.eagle;
    if (bird) { x.fillText(bird + ' birdie' + (bird === 1 ? '' : 's') + (st.dist.eagle ? ' or better' : ''), sx, 576); }
    // tiles
    const tiles = [[st.fwN ? pct(st.fwHit, st.fwN) + '%' : '–', 'FWY'], [st.n ? pct(st.gir, st.n) + '%' : '–', 'GIR'], [st.scrN ? pct(st.scrY, st.scrN) + '%' : '–', 'UP&DN'], [st.n ? String(st.putts) : '–', 'PUTTS']];
    const tW = (W - 144 - 3 * 24) / 4;
    tiles.forEach(([v, k], i) => { const X = 72 + i * (tW + 24); rr(X, 640, tW, 190, 24, '#24603f');
      x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = F(800, 72); x.fillText(v, X + tW / 2, 742); x.fillStyle = '#cfe2d2'; x.font = F(600, 32); x.fillText(k, X + tW / 2, 796); x.textAlign = 'left'; });
    // hole by hole
    const rows = r.holes.length > 9 ? [r.holes.slice(0, 9), r.holes.slice(9)] : [r.holes];
    const cw = (W - 144) / 9;
    rows.forEach((hs, ri) => { const Y = 900 + ri * 150;
      hs.forEach((h, i) => { const cx = 72 + cw * i + cw / 2; x.textAlign = 'center';
        x.fillStyle = '#a9cbab'; x.font = F(600, 26); x.fillText(String(h.n), cx, Y);
        if (!h.done) { x.fillStyle = '#5b7264'; x.font = F(700, 40); x.fillText('·', cx, Y + 70); return; }
        const d = h.strokes - h.par; x.strokeStyle = d < 0 ? '#ff9aa8' : '#a9cbab'; x.lineWidth = 4;
        if (d <= -1) { x.beginPath(); x.arc(cx, Y + 56, 30, 0, Math.PI * 2); x.stroke(); if (d <= -2) { x.beginPath(); x.arc(cx, Y + 56, 38, 0, Math.PI * 2); x.stroke(); } }
        if (d === 1) x.strokeRect(cx - 29, Y + 27, 58, 58);
        if (d >= 2) { x.fillStyle = '#2f7a50'; x.fillRect(cx - 29, Y + 27, 58, 58); }
        x.fillStyle = '#fff'; x.font = F(800, 40); x.fillText(String(h.strokes), cx, Y + 70); });
      x.textAlign = 'left'; });
    // goals and footer
    const gr = goalResults(st);
    if (gr.length) { let gx = 72; x.font = F(700, 30);
      gr.slice(0, 3).forEach(g => { const t = (g.met ? '✓ ' : '✗ ') + g.label, w = x.measureText(t).width + 40; if (gx + w > W - 72) return;
        rr(gx, 1188, w, 58, 29, g.met ? '#2f7a50' : '#3a5546'); x.fillStyle = '#fff'; x.fillText(t, gx + 20, 1228); gx += w + 14; }); }
    x.fillStyle = '#86ad8b'; x.font = F(600, 30); x.fillText('centerlinesports.app/golf', 72, H - 50);
    return c;
  }
  let shareFile = null;
  function shareSheet(r) {
    const c = shareCanvas(r), url = c.toDataURL('image/png');
    shareFile = null;
    c.toBlob(b => { if (b) shareFile = new File([b], `golf-${r.date}.png`, { type: 'image/png' }); }, 'image/png');
    const canShare = !!(navigator.share && navigator.canShare);
    sheet(`<h2>Share your round</h2>
      <img class="sharepreview" src="${url}" alt="Round summary image: ${esc(r.course.name)}, ${stats(r.holes).strokes}">
      <p class="note">On iPhone or iPad you can also press and hold the picture to save or share it.</p>
      <div class="row end"><button class="btn" data-act="close">Close</button>
      ${canShare ? '<button class="btn" data-act="saveShare">Save image</button><button class="btn pri" data-act="doShare">Share…</button>' : '<button class="btn pri" data-act="saveShare">Save image</button>'}</div>`);
    $('#sheet').dataset.url = url; $('#sheet').dataset.name = `golf-${r.date}.png`;
  }

  /* ---------- Round summary / scorecard ---------- */
  function summaryCard(r, live) {
    const st = stats(r.holes);
    const all = st.n === r.holes.length;
    const title = !st.n ? 'No holes yet' : all ? (r.finished ? 'Final · ' : '') + r.holes.length + ' holes' : 'Through ' + st.n + ' hole' + (st.n === 1 ? '' : 's');
    const fw = st.fwN ? st.fwHit / st.fwN : 0, gir = st.n ? st.gir / st.n : 0;
    const first9 = r.holes.slice(0, 9), back9 = r.holes.slice(9);
    const mini = hs => `<div class="minigrid">${hs.map(h => `<span class="n">${h.n}</span>`).join('')}${hs.map(h => h.done
      ? `<button data-act="openHole" data-r="${r.id}" data-i="${r.holes.indexOf(h)}" aria-label="Hole ${h.n}: ${h.strokes}"><span class="sv ${svClass(h.strokes - h.par)}" style="min-width:24px;height:24px">${h.strokes}</span></button>`
      : `<span class="muted">·</span>`).join('')}</div>`;
    return `<div class="eyebrow">Round summary</div>
      <h1>${title}</h1>
      <div class="scorebox"><div class="eyebrow">Your score</div><b>${st.n ? st.strokes : '–'}<small>${st.n ? '(' + sgn(st.toPar) + ')' : ''}</small></b></div>
      <div class="statline">Fairways hit <b>${st.fwHit} / ${st.fwN}${st.fwN ? ' <small>· ' + pct(st.fwHit, st.fwN) + '%</small>' : ''}</b></div><div class="bar"><i style="width:${fw * 100}%"></i></div>
      <div class="statline">GIR <b>${st.gir} / ${st.n}${st.n ? ' <small>· ' + pct(st.gir, st.n) + '%</small>' : ''}</b></div><div class="bar"><i style="width:${gir * 100}%"></i></div>
      <div class="statline">Putts <b>${st.putts} <small>· ${st.n ? (st.putts / st.n).toFixed(1) : '0.0'} / hole</small></b></div>
      ${live ? '' : `<div class="statline">Putts per GIR <b>${st.gir ? (st.puttsGir / st.gir).toFixed(2) : '–'}</b></div>
      <div class="statline">Scrambling <b>${st.scrN ? st.scrY + ' / ' + st.scrN + ' <small>· ' + pct(st.scrY, st.scrN) + '%</small>' : '–'}</b></div>
      <div class="statline">Sand saves <b>${st.sandN ? st.sandY + ' / ' + st.sandN : '–'}</b></div>
      <div class="statline">Penalties <b>${st.pen}</b></div>
      <div class="statline">3-putts <b>${st.three}</b></div>`}
      <div class="statline" style="margin-top:20px">Hole-by-hole</div>
      ${mini(first9)}${back9.length ? mini(back9) : ''}
      <p class="note">Tap any hole to review or edit it.</p>`;
  }
  /* ---------- Scorecard: three styles, picked in Settings (settings.card) ----------
     classic: a printed clubhouse card, nines across.  list: one row per hole, top to bottom.
     picture: a tile per hole with a little fairway, green and putt dots.
     While a round is open the card shows scores only; fairway, GIR and putts fill in once
     it is finished. */
  const CARD_STYLES = [['classic', 'Classic'], ['list', 'Hole by hole'], ['picture', 'Picture']];
  const cardStyle = () => (CARD_STYLES.some(s => s[0] === settings.card) ? settings.card : 'classic');
  const TEE_COLORS = { black: '#1d1d1d', blue: '#2c5f8a', gold: '#c9a227', copper: '#b87333', white: '#ffffff', red: '#b3261e', silver: '#b8bec4', bronze: '#8c6239', green: '#2f7a50', yellow: '#e2c541', orange: '#d9822b' };
  const teeColor = t => TEE_COLORS[String(t || '').trim().toLowerCase()] || '#c9cfc9';
  // A small fairway with a ball where the tee shot finished: center (hit), left, right or short.
  function fwIcon(f, s = 24) {
    const hit = f === 'hit', bx = { hit: 11, left: 3.2, right: 18.8, short: 11 }[f], by = { hit: 8, left: 9, right: 9, short: 19.5 }[f];
    return `<svg class="fwi" width="${s}" height="${s}" viewBox="0 0 22 22" role="img" aria-label="Fairway ${hit ? 'hit' : 'missed ' + f}"><path d="M7 21C6.5 14 7.5 7 8.5 1.5h5C14.5 7 15.5 14 15 21Z" fill="${hit ? '#9cc79f' : '#d7e6d8'}"/><circle cx="11" cy="3.4" r="1.6" fill="#24603f" opacity=".55"/><circle cx="${bx}" cy="${by}" r="2.6" fill="${hit ? '#fff' : '#c0392b'}" stroke="${hit ? '#24603f' : '#fff'}" stroke-width="1.2"/></svg>`;
  }
  // A green with a flag: filled when the green was hit in regulation.
  const greenIcon = (g, s = 16) => `<svg class="gri" width="${s}" height="${s}" viewBox="0 0 18 18" role="img" aria-label="Green in regulation: ${g ? 'yes' : 'no'}"><ellipse cx="9" cy="11" rx="7.5" ry="5.5" fill="${g ? '#2f7a50' : 'none'}" stroke="${g ? '#2f7a50' : '#c5d0c8'}" stroke-width="1.4"/><path d="M9 11V1.5l5 2.2-5 2.2" fill="${g ? '#b3261e' : 'none'}" stroke="${g ? '#183d2b' : '#c5d0c8'}" stroke-width="1.2"/></svg>`;
  function scorecard(r) {
    const fin = !!r.finished, style = cardStyle();
    const parts = r.holes.length > 9 ? [r.holes.slice(0, 9), r.holes.slice(9)] : [r.holes];
    const names = r.holes.length > 9 ? ['Out', 'In'] : [r.holes[0] && r.holes[0].n === 10 ? 'In' : 'Out'];
    const sum = (hs, f) => hs.reduce((a, h) => a + (f(h) || 0), 0);
    const doneSum = (hs, f) => hs.some(h => h.done) ? sum(hs.filter(h => h.done), f) : '';
    const fwTot = hs => { const s = stats(hs); return s.fwN ? s.fwHit + '/' + s.fwN : ''; };
    const girTot = hs => { const s = stats(hs); return s.n ? s.gir + '/' + s.n : ''; };
    const hasY = r.holes.some(h => h.yards), hasH = r.holes.some(h => h.hcp);
    const yds = sum(r.holes, h => h.yards), st = stats(r.holes), toPar = st.n ? sgn(st.strokes - st.par) : '';
    const mark = h => h.done ? `<span class="sv ${svClass(h.strokes - h.par)}">${h.strokes}</span>` : '<span class="sv none">–</span>';
    const tap = (h, inner) => `<button data-act="openHole" data-r="${r.id}" data-i="${r.holes.indexOf(h)}" aria-label="Hole ${h.n}${h.done ? ': ' + h.strokes + ', ' + holeName(h.strokes - h.par) : ', not played'}">${inner}</button>`;
    const tee = r.course.tees ? `<span class="teechip"><i style="background:${teeColor(r.course.tees)}"></i>${esc(r.course.tees)}</span>` : '';
    const sub = [fmtDate(r.date), yds && yds.toLocaleString() + ' yds', r.course.rating && 'Rating ' + r.course.rating, r.course.slope && 'Slope ' + r.course.slope].filter(Boolean).join(' · ');
    const pend = fin ? '' : '<div class="scpend noprint">Fairway, GIR and putts fill in when you tap <b>Finish round</b>.</div>';
    const totbar = `<div class="sctot"><div><b>${st.n ? st.strokes : '–'}</b><span>${fin || st.n === r.holes.length ? 'Total' : st.n ? 'Thru ' + st.n : 'Score'}</span></div><div><b>${toPar || '–'}</b><span>To par</span></div><div><b>${fin && st.fwN ? st.fwHit + '/' + st.fwN : '–'}</b><span>Fairways</span></div><div><b>${fin && st.n ? st.gir + '/' + st.n : '–'}</b><span>GIR</span></div><div><b>${fin && st.n ? st.putts : '–'}</b><span>Putts</span></div></div>`;
    const marks = '<span><span class="sv birdie">3</span>Birdie</span><span><span class="sv eagle">2</span>Eagle or better</span><span><span class="sv bogey">5</span>Bogey</span><span><span class="sv dbl">6</span>Double+</span>';
    const fwLegend = `<span class="ico">${fwIcon('hit', 18)}hit ${fwIcon('left', 18)}left ${fwIcon('right', 18)}right ${fwIcon('short', 18)}short</span>`;
    // Playing partners' scores, for the styles that have no room for extra rows.
    const partners = () => !hasGroup(r) ? '' : `<div class="scpart"><div class="nl">Group</div>${parts.map((hs, pi) => `<table class="sc scmini"><thead><tr><th>Hole</th>${hs.map(h => `<th>${h.n}</th>`).join('')}<th class="tot">${names[pi]}</th></tr></thead><tbody>
      <tr><td>${esc(myName())}</td>${hs.map(h => `<td>${h.done ? `<span class="sv ${svClass(h.strokes - h.par)}">${h.strokes}</span>` : ''}</td>`).join('')}<td class="tot">${doneSum(hs, h => h.strokes)}</td></tr>
      ${others(r).map((p, k) => `<tr class="pscrow"><td>${esc(p.name)}</td>${hs.map(h => `<td>${h.done ? `<span class="sv ${svClass(scoreOf(h, k + 1) - h.par)}">${scoreOf(h, k + 1)}</span>` : ''}</td>`).join('')}<td class="tot">${doneSum(hs, h => scoreOf(h, k + 1))}</td></tr>`).join('')}</tbody></table>`).join('')}</div>`;
    const head = `<div class="schead"><div style="min-width:0"><small>Scorecard</small><b>${esc(r.course.name)}</b><span>${sub}</span></div>${tee}</div>`;

    if (style === 'list') {
      const cols = `<tr><th>#</th><th>Par</th>${hasY ? '<th>Yds</th>' : ''}${hasH ? '<th>Hcp</th>' : ''}<th>Score</th><th>Fwy</th><th>GIR</th><th>Putts</th></tr>`;
      const blank = '<span class="wr"></span>';
      const rows = (hs, lab) => hs.map(h => `<tr><td class="n"><span>${h.n}</span></td><td class="p">${h.par}</td>${hasY ? `<td class="y">${h.yards || ''}</td>` : ''}${hasH ? `<td class="h">${h.hcp || ''}</td>` : ''}
        <td>${tap(h, mark(h))}</td>
        <td>${h.par < 4 ? '<span class="p3">par 3</span>' : fin && h.done ? (h.fw ? fwIcon(h.fw) : '<span class="muted">·</span>') : blank}</td>
        <td>${fin && h.done ? (girOf(h) ? '<span class="gd" aria-label="GIR yes"></span>' : '<span class="gn" aria-label="GIR no"></span>') : blank}</td>
        <td class="pu">${fin && h.done ? h.putts : blank}</td></tr>`).join('') +
        `<tr class="sub"><td>${lab}</td><td>${sum(hs, h => h.par)}</td>${hasY ? `<td class="y">${sum(hs, h => h.yards) || ''}</td>` : ''}${hasH ? '<td></td>' : ''}<td>${doneSum(hs, h => h.strokes)}</td><td class="sm">${fin ? fwTot(hs) : ''}</td><td class="sm">${fin ? girTot(hs) : ''}</td><td>${fin ? doneSum(hs, h => h.putts) : ''}</td></tr>`;
      const totRow = parts.length > 1 ? `<tr class="all"><td colspan="2">Total</td>${hasY ? `<td class="y">${yds || ''}</td>` : ''}${hasH ? '<td></td>' : ''}<td>${doneSum(r.holes, h => h.strokes)}</td><td class="sm">${fin ? fwTot(r.holes) : ''}</td><td class="sm">${fin ? girTot(r.holes) : ''}</td><td>${fin ? doneSum(r.holes, h => h.putts) : ''}</td></tr>` : '';
      return `<div class="scard scB">${head}${pend}<div class="scB-nines">${parts.map((hs, pi) => `<table class="scl">${cols}${rows(hs, names[pi])}${pi === parts.length - 1 ? totRow : ''}</table>`).join('')}</div>
        ${partners()}<div class="sclegend">${marks}${fwLegend}<span><span class="gd"></span>green in regulation</span></div></div>`;
    }

    if (style === 'picture') {
      return `<div class="scard scC">${head}${pend}${parts.map((hs, pi) => `<div class="nine"><div class="nl"><span>${r.holes.length > 9 ? (pi ? 'Back 9' : 'Front 9') : names[pi] === 'In' ? 'Back 9' : 'Front 9'}</span><span>Par ${sum(hs, h => h.par)}${hasY ? ' · ' + sum(hs, h => h.yards) + ' yds' : ''}</span></div>
        <div class="tiles">${hs.map(h => `<button class="tile ${h.done ? '' : 'empty'}" data-act="openHole" data-r="${r.id}" data-i="${r.holes.indexOf(h)}" aria-label="Hole ${h.n}${h.done ? ': ' + h.strokes + ', ' + holeName(h.strokes - h.par) : ', not played'}">
          <span class="hn">${h.n}</span><span class="py"><b>Par ${h.par}</b>${h.yards ? '<br>' + h.yards : ''}${h.hcp ? '<br>hcp ' + h.hcp : ''}</span><span class="scv">${mark(h)}</span>
          ${fin && h.done ? `${h.par >= 4 && h.fw ? fwIcon(h.fw) : '<span class="fwsp"></span>'}${greenIcon(girOf(h))}<span class="pt" aria-label="${h.putts} putt${h.putts === 1 ? '' : 's'}">${'<i></i>'.repeat(Math.min(h.putts, 5))}</span>` : ''}</button>`).join('')}</div>
        <div class="nt"><span>${names[pi]} <b>${doneSum(hs, h => h.strokes) || '–'}</b></span>${fin ? `<span>Fwy <b>${fwTot(hs) || '–'}</b> · GIR <b>${girTot(hs)}</b> · Putts <b>${doneSum(hs, h => h.putts)}</b></span>` : ''}</div></div>`).join('')}
        ${totbar}${partners()}<div class="sclegend"><span class="ico">Tee shot: ${fwIcon('hit', 18)}hit ${fwIcon('left', 18)}left ${fwIcon('right', 18)}right ${fwIcon('short', 18)}short</span><span class="ico">${greenIcon(true, 15)}green in regulation</span><span><span class="pt1"></span>one putt</span>${marks}</div></div>`;
    }

    // classic
    const row = (cls, lab, hs, pi, cell, tot, all) => `<tr class="${cls}"><td>${lab}</td>${hs.map(cell).join('')}<td class="tot">${tot}</td>${parts.length > 1 ? `<td class="tot all">${pi === parts.length - 1 ? all : ''}</td>` : ''}</tr>`;
    return `<div class="scard scA">${head}${parts.map((hs, pi) => { const last = pi === parts.length - 1 && parts.length > 1;
      return `<table class="sc scA-t ${last ? 'w2' : ''}"><thead><tr><th>Hole</th>${hs.map(h => `<th>${h.n}</th>`).join('')}<th class="tot">${names[pi]}</th>${parts.length > 1 ? `<th class="tot all">${last ? 'Tot' : ''}</th>` : ''}</tr></thead><tbody>
        ${hasY ? row('tee', `<i class="tsw" style="background:${teeColor(r.course.tees)}"></i>${r.course.tees ? esc(r.course.tees) : 'Yards'}`, hs, pi, h => `<td>${h.yards || ''}</td>`, sum(hs, h => h.yards) || '', yds || '') : ''}
        ${hasH ? row('hcp', 'Hcp', hs, pi, h => `<td>${h.hcp || ''}</td>`, '', '') : ''}
        ${row('par', 'Par', hs, pi, h => `<td>${h.par}</td>`, sum(hs, h => h.par), sum(r.holes, h => h.par))}
        ${row('score', hasGroup(r) ? esc(myName()) : 'Score', hs, pi, h => `<td>${tap(h, mark(h))}</td>`, doneSum(hs, h => h.strokes), doneSum(r.holes, h => h.strokes))}
        ${others(r).map((p, k) => row('pscrow', esc(p.name), hs, pi, h => `<td>${h.done ? `<span class="sv ${svClass(scoreOf(h, k + 1) - h.par)}">${scoreOf(h, k + 1)}</span>` : ''}</td>`, doneSum(hs, h => scoreOf(h, k + 1)), doneSum(r.holes, h => scoreOf(h, k + 1)))).join('')}
        ${row('ann', 'Fwy', hs, pi, h => `<td>${!fin || !h.done ? '' : h.par < 4 ? '<span class="na">–</span>' : !h.fw ? '<span class="muted">·</span>' : h.fw === 'hit' ? '<span class="fw hit" aria-label="fairway hit">✓</span>' : `<span class="fw miss" aria-label="missed ${h.fw}">${{ left: '←', right: '→', short: '↓' }[h.fw]}</span>`}</td>`, fin ? fwTot(hs) : '', fin ? fwTot(r.holes) : '')}
        ${row('ann', 'GIR', hs, pi, h => `<td>${fin && h.done ? (girOf(h) ? '<span class="gd" aria-label="yes"></span>' : '<span class="gn" aria-label="no"></span>') : ''}</td>`, fin ? girTot(hs).split('/')[0] : '', fin ? girTot(r.holes).split('/')[0] : '')}
        ${row('ann', 'Putts', hs, pi, h => `<td>${fin && h.done ? h.putts : ''}</td>`, fin ? doneSum(hs, h => h.putts) : '', fin ? doneSum(r.holes, h => h.putts) : '')}
      </tbody></table>`; }).join('<div class="gap"></div>')}
      ${totbar}${pend}<div class="sclegend">${marks}<span><b class="fw hit">✓</b> fairway hit · <b class="fw miss">← → ↓</b> missed left, right, short</span><span><span class="gd"></span>green in regulation</span></div>
      <div class="scsig"><span>Player: ${esc(myName() === 'You' ? '' : myName())}</span><span>Attest:</span></div></div>`;
  }
  function renderSummary() {
    const el = $('#summary');
    let r = round(viewRound) || activeRound() || db.rounds.slice().sort((a, b) => (b.date + b.updated).localeCompare(a.date + a.updated))[0];
    if (!r) { el.innerHTML = emptyState('No scorecards yet', 'Start a round and your scorecard shows up here.', '<button class="btn pri" data-act="newRound">Start a round</button>'); return; }
    viewRound = r.id;
    const st = stats(r.holes);
    const diff = differential(r);
    const isActive = db.active === r.id && !r.finished;
    el.innerHTML = `
      <div class="printonly"><b style="letter-spacing:.14em">CENTER | LINE SPORTS</b> · Golf Stats</div>
      <div class="row" style="margin-bottom:14px">
        <div style="min-width:0"><div class="eyebrow">${fmtDate(r.date)}${r.sample ? ' · <span class="tag">Sample</span>' : ''}</div>
        <h1 style="margin:0">${esc(r.course.name)}</h1>
        <div class="muted">${[r.course.tees && esc(r.course.tees) + ' tees', r.course.rating && 'Rating ' + r.course.rating, r.course.slope && 'Slope ' + r.course.slope, diff != null && 'Differential ' + diff].filter(Boolean).join(' · ')}</div></div>
        <span class="spacer"></span>
        <div class="row noprint">
          ${isActive ? `<button class="btn pri" data-go="play">Keep playing</button><button class="btn" data-act="finish">Finish round</button>` : ''}
          ${r.finished ? `<button class="btn" data-act="reopen">Edit holes</button>` : !isActive ? `<button class="btn pri" data-act="reopen">Resume round</button><button class="btn" data-act="finish">Finish round</button>` : ''}
          <button class="btn" data-act="editPlayers">${hasGroup(r) ? 'Players and games' : '+ Players'}</button>
          <button class="btn" data-act="share">Share image</button>
          <button class="btn" data-act="print">Print / PDF</button>
          <button class="btn danger" data-act="delRound">Delete</button>
        </div>
      </div>
      <div class="grid3" style="grid-template-columns:none">
        <div class="cardstyle noprint"><span class="muted">Card style</span>${cardPicker()}</div>
        <div class="card sccard">${scorecard(r)}</div>
      </div>
      <div class="grid3" style="margin-top:18px">
        <div class="card">${summaryCard(r, false)}</div>
        ${gamesCard(r)}
        <div class="card"><div class="eyebrow">Scoring</div><h2>By par</h2>
          ${[3, 4, 5].map(p => { const b = st.byPar[p]; return b[0] ? `<div class="statline">Par ${p}s <b>${(p + b[1] / b[0]).toFixed(2)} <small>· ${sgn1(b[1] / b[0])} · ${b[0]} hole${b[0] === 1 ? '' : 's'}</small></b></div>` : ''; }).join('') || '<p class="muted">No holes entered yet.</p>'}
          <h3>Score mix</h3>${mixBars(st)}</div>
        <div class="card"><div class="eyebrow">Tee shots</div><h2>Fairway misses</h2>${missBars(st)}
          <p class="note">Counted on par 4s and 5s where you picked a fairway result.</p></div>
        ${goalsCard(st)}
        ${sgCard(r.holes)}
        ${clubsCard(r.holes, 'this round')}
      </div>`;
  }
  function mixBars(st) {
    const rows = [['Eagle+', st.dist.eagle], ['Birdie', st.dist.birdie], ['Par', st.dist.par], ['Bogey', st.dist.bogey], ['Double+', st.dist.dbl]];
    return rows.map(([k, v]) => `<div class="hbar"><span>${k}</span><div class="bar"><i style="width:${st.n ? 100 * v / st.n : 0}%"></i></div><b>${v}</b></div>`).join('');
  }
  function missBars(st) {
    if (!st.fwN) return '<p class="muted">No fairways recorded yet.</p>';
    const rows = [['Hit', st.fwHit], ['Left', st.fwL], ['Right', st.fwR], ['Short', st.fwS]];
    return rows.map(([k, v]) => `<div class="hbar"><span>${k}</span><div class="bar"><i style="width:${100 * v / st.fwN}%"></i></div><b>${pct(v, st.fwN)}%</b></div>`).join('');
  }
  const emptyState = (t, s, btn) => `<div class="card empty">${golfBallArt()}<h2>${t}</h2><p class="sub">${s}</p>${btn || ''}</div>`;

  /* ---------- Stats over time ---------- */
  let statN = 10, statCourse = '';
  function renderStats() {
    const el = $('#stats');
    const pool = db.rounds.filter(r => r.finished && r.holes.some(h => h.done)).filter(r => !statCourse || r.courseId === statCourse)
      .sort((a, b) => (a.date + a.updated).localeCompare(b.date + b.updated));
    const rs = statN ? pool.slice(-statN) : pool;
    const courseIds = [...new Set(db.rounds.map(r => r.courseId))];
    const filters = `<div class="filters noprint">
      <div class="chips" role="group" aria-label="How many rounds">${[[5, 'Last 5'], [10, 'Last 10'], [20, 'Last 20'], [0, 'All']].map(([n, t]) => `<button data-act="statN" data-v="${n}" aria-pressed="${statN === n}">${t}</button>`).join('')}</div>
      <select data-act="statCourse" aria-label="Course"><option value="">All courses</option>${courseIds.map(id => { const r = db.rounds.find(x => x.courseId === id); return `<option value="${esc(id)}" ${statCourse === id ? 'selected' : ''}>${esc(r.course.name)}</option>`; }).join('')}</select>
    </div>`;
    if (!rs.length) { el.innerHTML = `<div class="eyebrow">Stats over time</div><h1>Your trends</h1>${filters}` + emptyState('No rounds to show', 'Finish a round (or load the sample rounds from the ⋯ menu) and your trends appear here. Rounds in progress are left out until you finish them.', '<button class="btn pri" data-act="newRound">Start a round</button>'); return; }
    const all = stats(rs.flatMap(r => r.holes));
    const per18 = v => all.n ? (v / all.n * 18) : 0;
    const full = rs.filter(r => r.holes.length === 18 && r.holes.every(h => h.done));
    const avg18 = full.length ? full.reduce((a, r) => a + stats(r.holes).strokes, 0) / full.length : null;
    const hi = handicapIndex();
    const tile = (k, v, d, hero) => `<div class="tile${hero ? ' hero' : ''}"><div class="k">${k}</div><div class="v">${v}</div><div class="d">${d || '&nbsp;'}</div></div>`;
    const per = rs.map(r => ({ r, s: stats(r.holes) }));
    el.innerHTML = `<div class="eyebrow">Stats over time</div><h1>Your trends</h1>
      <p class="sub">${rs.length} round${rs.length === 1 ? '' : 's'}, ${all.n} holes${rs.some(r => r.sample) ? ' (includes sample rounds)' : ''}</p>
      ${filters}
      <div class="tiles">
        ${tile('Scoring average', avg18 != null ? avg18.toFixed(1) : sgn1(per18(all.toPar)), avg18 != null ? `${full.length} full 18-hole round${full.length === 1 ? '' : 's'}` : 'to par, per 18 holes', true)}
        ${tile('Handicap estimate', hi.value != null ? hi.value.toFixed(1) : '–', hi.value == null ? 'needs 3 rated rounds (two 9s = one)' : hi.sample ? 'from the sample rounds' : `from ${hi.n} rated rounds`)}
        ${tile('Fairways hit', all.fwN ? pct(all.fwHit, all.fwN) + '%' : '–', `${all.fwHit} of ${all.fwN}`)}
        ${tile('GIR', pct(all.gir, all.n) + '%', `${(per18(all.gir)).toFixed(1)} per 18 holes`)}
        ${tile('Putts per round', per18(all.putts).toFixed(1), 'per 18 holes')}
        ${tile('Putts per GIR', all.gir ? (all.puttsGir / all.gir).toFixed(2) : '–', `3-putts: ${per18(all.three).toFixed(1)} per 18`)}
        ${tile('Scrambling', all.scrN ? pct(all.scrY, all.scrN) + '%' : '–', `par or better after missing the green`)}
        ${tile('Sand saves', all.sandN ? pct(all.sandY, all.sandN) + '%' : '–', `${all.sandY} of ${all.sandN} · penalties ${per18(all.pen).toFixed(1)}/18`)}
      </div>
      <div class="charts">
        <div class="card chart"><div class="eyebrow">By round</div><h2>Score to par</h2>${barChart(per.map(({ r, s }) => ({ v: s.toPar, tip: `${fmtDate(r.date)} · ${esc(r.course.name)}<br>${s.strokes} (${sgn(s.toPar)}) over ${s.n} holes`, lab: shortDate(r.date) })), v => sgn(v))}
          <p class="note">Lower is better. 9-hole rounds show their 9-hole score.</p></div>
        <div class="card chart"><div class="eyebrow">By round</div><h2>Putts per 18 holes</h2>${barChart(per.map(({ r, s }) => ({ v: Math.round(s.putts / s.n * 18 * 10) / 10, tip: `${fmtDate(r.date)}<br>${s.putts} putts over ${s.n} holes`, lab: shortDate(r.date) })), v => String(v))}</div>
        <div class="card chart"><div class="eyebrow">By round</div><h2>Fairways and greens hit</h2>${lineChart(per, [
          { name: 'Fairways', color: '#2f7a50', get: s => s.fwN ? 100 * s.fwHit / s.fwN : null },
          { name: 'Greens', color: '#c77d14', get: s => 100 * s.gir / s.n, dash: '6 4' }])}</div>
        <div class="card"><div class="eyebrow">Scoring</div><h2>By par</h2>
          ${[3, 4, 5].map(p => { const b = all.byPar[p]; return b[0] ? `<div class="statline">Par ${p}s <b>${(p + b[1] / b[0]).toFixed(2)} <small>· ${sgn1(b[1] / b[0])} per hole</small></b></div>` : ''; }).join('')}
          <h3>Score mix</h3>${mixBars(all)}</div>
        <div class="card"><div class="eyebrow">Tee shots</div><h2>Fairway misses</h2>${missBars(all)}</div>
        ${clubsCard(rs.flatMap(r => r.holes), 'these rounds')}
        ${sgCard(rs.flatMap(r => r.holes), 'averaged over these rounds')}
        ${goalsOverTime(per)}
        ${holeByHole(rs)}
      </div>`;
  }
  function goalsOverTime(per) {
    const on = GOALS.filter(g => goalCfg(g).on), rows = per.filter(p => p.s.n >= 9);
    if (!on.length || !rows.length) return '';
    return `<div class="card"><div class="eyebrow">Your goals</div><h2>How often you hit them</h2>${on.map(g => {
      const res = rows.map(p => goalResults(p.s).find(x => x.g === g)).filter(Boolean), met = res.filter(x => x.met).length;
      return `<div class="hbar"><span>${esc(g.label(goalCfg(g).t))}</span><div class="bar"><i style="width:${res.length ? 100 * met / res.length : 0}%"></i></div><b>${met}/${res.length}</b></div>`; }).join('')}
      <p class="note">Rounds in this selection with at least 9 holes.</p></div>`;
  }
  const shortDate = s => { try { return new Date(s + 'T12:00').toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' }); } catch (e) { return s; } };
  function holeByHole(rs) {
    const cid = statCourse || (new Set(rs.map(r => r.courseId)).size === 1 ? rs[0].courseId : '');
    if (!cid) return `<div class="card"><div class="eyebrow">Holes</div><h2>Best and worst holes</h2><p class="muted">Pick one course above to see how you play each hole.</p></div>`;
    const byN = {};
    rs.filter(r => r.courseId === cid).forEach(r => r.holes.forEach(h => { if (!h.done) return; (byN[h.n] = byN[h.n] || { n: h.n, par: h.par, c: 0, d: 0 }); byN[h.n].c++; byN[h.n].d += h.strokes - h.par; }));
    const list = Object.values(byN).map(x => ({ ...x, avg: x.d / x.c })).sort((a, b) => a.n - b.n);
    if (!list.length) return '';
    const sorted = list.slice().sort((a, b) => a.avg - b.avg);
    const best = sorted.slice(0, 3), worst = sorted.slice(-3).reverse();
    return `<div class="card chart" style="grid-column:1/-1"><div class="eyebrow">${esc(rs.find(r => r.courseId === cid).course.name)}</div><h2>Average to par, hole by hole</h2>
      ${barChart(list.map(x => ({ v: Math.round(x.avg * 100) / 100, lab: String(x.n), tip: `Hole ${x.n} · par ${x.par}<br>Average ${(x.par + x.avg).toFixed(2)} (${sgn1(x.avg)}) over ${x.c} round${x.c === 1 ? '' : 's'}` })), v => sgn1(v), 1100)}
      <div class="row" style="margin-top:10px;gap:24px"><span><b>Best:</b> ${best.map(x => `#${x.n} (${sgn1(x.avg)})`).join(', ')}</span><span><b>Toughest:</b> ${worst.map(x => `#${x.n} (${sgn1(x.avg)})`).join(', ')}</span></div></div>`;
  }
  function niceTicks(lo, hi, count) {
    const span = hi - lo || 1, raw = span / count, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw);
    const a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step, t = [];
    for (let v = a; v <= b + 1e-9; v += step) t.push(Math.round(v * 100) / 100);
    return t;
  }
  // One-series bar chart from a zero baseline; every bar has a hover/tap tooltip.
  function barChart(items, fmt, W) {
    W = innerWidth < 600 ? 380 : (W || 560);
    const H = 210, L = 34, R = 8, T = 10, B = 26;
    const vals = items.map(i => i.v);
    const ticks = niceTicks(Math.min(0, ...vals), Math.max(0, ...vals, 1), 4);
    const lo = ticks[0], hi = ticks[ticks.length - 1];
    const y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const bw = (W - L - R) / items.length, w = Math.max(2, Math.min(28, bw - 4));
    const every = Math.ceil(items.length / (W < 500 ? 7 : 12));
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart">
      ${ticks.map(t => `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text class="ax" x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${fmt(t)}</text>`).join('')}
      <line class="base" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>
      ${items.map((it, i) => { const x = L + i * bw + (bw - w) / 2, y0 = y(0), y1 = y(it.v), top = Math.min(y0, y1), h = Math.max(1, Math.abs(y1 - y0));
        const rr = Math.min(4, w / 2, h);
        const d = it.v >= 0 ? `M${x} ${y0}V${top + rr}Q${x} ${top} ${x + rr} ${top}H${x + w - rr}Q${x + w} ${top} ${x + w} ${top + rr}V${y0}Z` : `M${x} ${y0}V${top + h - rr}Q${x} ${top + h} ${x + rr} ${top + h}H${x + w - rr}Q${x + w} ${top + h} ${x + w} ${top + h - rr}V${y0}Z`;
        return `<g class="b" data-tip="${esc(it.tip)}"><rect x="${L + i * bw}" y="${T}" width="${bw}" height="${H - T - B}" fill="transparent"/><path d="${d}" fill="#2f7a50"/></g>${i % every === 0 ? `<text class="ax" x="${x + w / 2}" y="${H - 8}" text-anchor="middle">${esc(it.lab)}</text>` : ''}`; }).join('')}
    </svg>`;
  }
  // Two percentage series on one 0–100 axis, with a legend and labels at the line ends.
  function lineChart(per, series) {
    const W = innerWidth < 600 ? 400 : 560, H = 210, L = 34, R = 72, T = 12, B = 26;
    const n = per.length, x = i => n === 1 ? (L + W - R) / 2 : L + i * (W - L - R) / (n - 1), y = v => T + (H - T - B) * (1 - v / 100);
    const every = Math.ceil(n / (W < 500 ? 5 : 10));
    const ends = [];
    const out = series.map(s => {
      const pts = per.map((p, i) => [i, s.get(p.s)]).filter(p => p[1] != null);
      if (!pts.length) return '';
      const last = pts[pts.length - 1];
      ends.push({ y: y(last[1]), name: s.name, v: Math.round(last[1]), color: s.color });
      return `<path d="${pts.map((p, k) => (k ? 'L' : 'M') + x(p[0]) + ' ' + y(p[1])).join('')}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''}/>
        ${pts.map(p => `<circle cx="${x(p[0])}" cy="${y(p[1])}" r="4" fill="${s.color}" stroke="#fff" stroke-width="2"/>`).join('')}`;
    }).join('');
    ends.sort((a, b) => a.y - b.y);
    if (ends.length === 2 && ends[1].y - ends[0].y < 16) { const m = (ends[0].y + ends[1].y) / 2; ends[0].y = m - 8; ends[1].y = m + 8; }
    return `<div class="legend" style="margin:0 0 6px">${series.map(s => `<span><svg width="22" height="10" aria-hidden="true"><line x1="0" x2="22" y1="5" y2="5" stroke="${s.color}" stroke-width="2" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''}/></svg> ${s.name}</span>`).join('')}</div>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Fairways and greens hit per round, percent">
      ${[0, 25, 50, 75, 100].map(t => `<line class="${t ? 'gl' : 'base'}" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text class="ax" x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${t}%</text>`).join('')}
      ${per.map((p, i) => `<g class="b" data-tip="${esc(fmtDate(p.r.date))}<br>Fairways ${p.s.fwN ? p.s.fwHit + '/' + p.s.fwN : '–'} · Greens ${p.s.gir}/${p.s.n}"><rect x="${x(i) - (W - L - R) / Math.max(1, n - 1) / 2}" y="${T}" width="${(W - L - R) / Math.max(1, n - 1)}" height="${H - T - B}" fill="transparent"/></g>${i % every === 0 ? `<text class="ax" x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(shortDate(p.r.date))}</text>` : ''}`).join('')}
      ${out}
      ${ends.map(e => `<text x="${W - R + 8}" y="${e.y + 4}" font-size="12" fill="#183d2b" font-weight="600">${e.name} ${e.v}%</text>`).join('')}
    </svg>`;
  }

  /* ---------- Rounds list ---------- */
  function renderRounds() {
    const el = $('#rounds');
    const rs = db.rounds.slice().sort((a, b) => (b.date + b.updated).localeCompare(a.date + a.updated));
    el.innerHTML = `<div class="row"><div><div class="eyebrow">History</div><h1>Rounds</h1></div><span class="spacer"></span><button class="btn pri" data-act="newRound">+ New round</button></div>
      ${rs.length ? `<div class="list" style="margin-top:14px">${rs.map(roundCard).join('')}</div>`
        : emptyState('No rounds yet', 'Your rounds are listed here, newest first.', '')}`;
  }

  const PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  const numDate = d => { try { return new Date(d + 'T12:00').toLocaleDateString(undefined, { month: 'numeric', day: 'numeric', year: 'numeric' }); } catch (e) { return d; } };
  // One round in the Rounds list: course and date across the top, the score, then FW / GIR / Up & down / Putts.
  function roundCard(r) {
    const s = stats(r.holes), all = s.n === r.holes.length;
    const birdies = s.dist.birdie + s.dist.eagle;
    return `<button class="rcard" data-act="viewRound" data-r="${r.id}">
      <span class="rtop">${PIN}<b>${esc(r.course.name)}${r.course.tees ? ` <span class="muted" style="font-weight:600;font-size:15px">· ${esc(r.course.tees)}</span>` : ''}</b><span class="rdate">${numDate(r.date)}</span></span>
      <span class="rmid">
        <span class="rscore">${s.n ? s.strokes : '–'}</span>
        <span class="rmeta">${s.n ? `<span><span class="rpar${s.toPar < 0 ? ' under' : ''}">${sgn(s.toPar)}</span></span>` : ''}<span>${all ? r.holes.length + ' holes' : 'Thru ' + s.n + ' of ' + r.holes.length}</span></span>
        ${birdies ? `<span class="rmeta"><span style="color:var(--red);letter-spacing:2px">${'●'.repeat(Math.min(birdies, 6))}</span><span>${birdies} birdie${birdies === 1 ? '' : 's'} or better</span></span>` : ''}
        ${!r.finished ? '<span class="tag">In progress</span>' : r.sample ? '<span class="tag">Sample</span>' : ''}
      </span>
      <span class="rtiles">
        <span><b>${s.fwN ? pct(s.fwHit, s.fwN) + '%' : '–'}</b>FW</span>
        <span><b>${s.n ? pct(s.gir, s.n) + '%' : '–'}</b>GIR</span>
        <span><b>${s.scrN ? pct(s.scrY, s.scrN) + '%' : '–'}</b>Up&amp;Dn</span>
        <span><b>${s.n ? s.putts : '–'}</b>Putts</span>
      </span>${hasGroup(r) ? `<span class="rwith">With ${others(r).map(p => esc(p.name)).join(', ')}${(() => { const g = r.games || {}; const t = [g.skins && 'skins', g.nassau && 'Nassau'].filter(Boolean); return t.length ? ' · ' + t.join(' and ') + (g.strokes ? ', with strokes' : '') : ''; })()}</span>` : ''}${goalChips(s)}</button>`;
  }

  /* ---------- Courses ---------- */
  function renderCourses() {
    const el = $('#courses');
    el.innerHTML = `<div class="row"><div><div class="eyebrow">Saved on this device</div><h1>Courses</h1></div><span class="spacer"></span><button class="btn" data-act="newCourse">+ Add by hand</button><button class="btn pri" data-act="findCourse">Find a course</button></div>
      ${db.courses.length ? `<div class="list" style="margin-top:14px">${db.courses.map(c => { const par = c.holes.reduce((a, h) => a + h.par, 0), yd = c.holes.reduce((a, h) => a + (h.yards || 0), 0), n = db.rounds.filter(r => playedOn(r, c.id)).length; return `<button class="item" data-act="editCourse" data-c="${c.id}">
        <span class="big">${par}<small>par</small></span>
        <span class="t"><b>${esc(c.name)}</b><span>${[c.tees && esc(c.tees) + ' tees', c.holes.length + ' holes', yd && yd + ' yds', c.rating && c.slope && c.rating + ' / ' + c.slope, n + ' round' + (n === 1 ? '' : 's')].filter(Boolean).join(' · ')}</span>${c.src ? '<small class="fromlist">From the course list</small>' : ''}</span></button>`; }).join('')}</div>${db.courses.some(c => c.og) ? oglCredit() : ''}`
        : emptyState('No courses yet', 'Find your course by name or near you, or add it by hand: name, par for each hole, and (if you like) yardage, handicap, rating and slope.', '<div class="row" style="justify-content:center"><button class="btn" data-act="newCourse">Add by hand</button><button class="btn pri" data-act="findCourse">Find a course</button></div>')}`;
  }
  let draft = null, afterCourse = null, draftNotes = null;   // draftNotes: what to check on a course filled in from the online search
  function courseEditor(c, then) {
    afterCourse = then || null; draftNotes = null;
    draft = c ? JSON.parse(JSON.stringify(c)) : { id: null, name: '', tees: '', rating: null, slope: null, holes: STD_PARS.map((p, i) => ({ par: p, yards: null, hcp: STD_HCP[i] })) };
    sheet(`<h2>${c ? 'Edit course' : 'Add a course'}</h2><div id="courseForm"></div>`);
    drawCourseForm();
  }
  function drawCourseForm() {
    const c = draft, f = $('#courseForm'); if (!f) return;
    const par = c.holes.reduce((a, h) => a + h.par, 0);
    f.innerHTML = `${draftNotes ? checkNotes() : ''}
      <label class="field"><span>Course name</span><input data-k="name" value="${esc(c.name)}" placeholder="e.g. Pine Valley Muni" autocomplete="off"></label>
      <div class="fields2">
        <label class="field"><span>Tees</span><select data-k="tees">${(allTees().includes(c.tees) || !c.tees ? allTees() : [c.tees, ...allTees()]).map(t => `<option ${t === (c.tees || 'White') ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <label class="field"><span>Holes</span><select data-k="size"><option value="18" ${c.holes.length === 18 ? 'selected' : ''}>18</option><option value="9" ${c.holes.length === 9 ? 'selected' : ''}>9</option></select></label>
        <label class="field"><span>Course rating</span><input data-k="rating" inputmode="decimal" value="${c.rating ?? ''}" placeholder="71.2"></label>
        <label class="field"><span>Slope</span><input data-k="slope" inputmode="numeric" value="${c.slope ?? ''}" placeholder="125"></label>
      </div>
      <p class="note" style="margin-top:-4px">Rating and slope are on the scorecard. They are only needed for the handicap estimate.</p>
      <details class="more quick" ${c.id || draftNotes ? '' : 'open'}><summary>Quick fill</summary>
        <span class="label">Common layouts</span>
        <div class="chips" role="group" aria-label="Fill pars from a common layout">${Object.keys(LAYOUTS).map(k => `<button type="button" data-act="layout" data-v="${k}">${k}</button>`).join('')}</div>
        <span class="label">Or paste the scorecard</span>
        <textarea id="pasteCard" rows="4" placeholder="Copy the rows from the course website or type them, e.g.&#10;Par 4 4 3 5 4 4 3 4 5 36&#10;Yards 402 365 158 512 …&#10;Handicap 7 1 15 11 …"></textarea>
        <button type="button" class="btn small" data-act="pasteFill">Fill from text</button>
        <p class="note">Rows labeled Par, Yards (or a tee color) and Handicap are picked up, front and back nine on separate rows is fine, and totals are skipped. Rating and slope are read too.</p>
      </details>
      <h3>Holes · par ${par}</h3>
      <table class="holes-edit"><thead><tr><th>#</th><th>Par</th><th>Yards</th><th>Hcp</th></tr></thead><tbody>
      ${c.holes.map((h, i) => `<tr><td>${i + 1}</td><td><div class="parpick" role="group" aria-label="Hole ${i + 1} par">${[3, 4, 5].map(p => `<button type="button" data-act="cpar" data-i="${i}" data-v="${p}" aria-pressed="${h.par === p}">${p}</button>`).join('')}</div></td>
        <td><input data-h="${i}" data-f="yards" inputmode="numeric" value="${h.yards ?? ''}" aria-label="Hole ${i + 1} yards"></td>
        <td><input data-h="${i}" data-f="hcp" inputmode="numeric" value="${h.hcp ?? ''}" aria-label="Hole ${i + 1} handicap"></td></tr>`).join('')}
      </tbody></table>
      <div class="row" style="margin-top:18px">
        ${c.id ? '<button class="btn danger" data-act="delCourse">Delete</button>' : ''}
        <span class="spacer"></span><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="saveCourse">Save course</button>
      </div>`;
  }
  // Quick fill: common par layouts, and a forgiving parser for a pasted scorecard.
  const LAYOUTS = {
    'Par 72': STD_PARS,
    'Par 71': [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 4, 4, 4, 3, 4, 5],
    'Par 70': [4, 4, 3, 4, 4, 4, 3, 4, 5, 4, 4, 3, 4, 4, 4, 3, 4, 5],
    'Par 3 course': Array(18).fill(3),
    '9 holes, par 36': STD_PARS.slice(0, 9),
  };
  function parseScorecard(text) {
    const out = { par: [], yards: [], hcp: [], rating: null, slope: null };
    const m1 = /rating\D{0,12}(\d{2}(?:\.\d)?)/i.exec(text), m2 = /slope\D{0,12}(\d{2,3})/i.exec(text);
    if (m1) out.rating = parseFloat(m1[1]);
    if (m2) out.slope = parseInt(m2[1], 10);
    const unlabeled = [];
    text.split(/\r?\n/).forEach(line => {
      const label = line.replace(/[\d.,\s\t|/-]+/g, ' ').trim().toLowerCase();
      const nums = (line.match(/\d+/g) || []).map(Number);
      if (!nums.length || /rating|slope/.test(label)) return;
      if (/^(hole|holes|#)\b/.test(label)) return;
      if (/\bpar\b/.test(label)) out.par.push(...nums.filter(n => n >= 3 && n <= 6));
      else if (/hcp|handicap|hdcp|\bsi\b|stroke|index/.test(label)) out.hcp.push(...nums.filter(n => n >= 1 && n <= 18));
      else if (/yard|yds|black|blue|gold|copper|white|red|silver|bronze|green|tee|men|women|back|middle|forward/.test(label)) out.yards.push(...nums.filter(n => n >= 50 && n <= 700));
      else unlabeled.push(nums);
    });
    // A row with no label: 9 or 18 numbers between 3 and 6 is the par row.
    if (!out.par.length) unlabeled.forEach(nums => { const p = nums.filter(n => n >= 3 && n <= 6); if (p.length >= 9 && p.length >= nums.length - 3) out.par.push(...p); });
    if (!out.yards.length) unlabeled.forEach(nums => { const y = nums.filter(n => n >= 50 && n <= 700); if (y.length >= 9) out.yards.push(...y); });
    ['par', 'yards', 'hcp'].forEach(k => { out[k] = out[k].slice(0, 18); });
    return out;
  }
  function readCourseForm() {
    const f = $('#courseForm'); if (!f) return;
    $$('[data-k]', f).forEach(i => {
      const k = i.dataset.k;
      if (k === 'size') return;
      if (k === 'rating' || k === 'slope') { const v = parseFloat(i.value); draft[k] = isFinite(v) && v > 0 ? v : null; }
      else draft[k] = i.value.trim();
    });
    $$('[data-h]', f).forEach(i => { const v = parseInt(i.value, 10); draft.holes[+i.dataset.h][i.dataset.f] = isFinite(v) && v > 0 ? v : null; });
  }

  /* ---------- New round ---------- */
  function newRound(pick) {
    if (activeRound()) { confirmSheet('You have a round in progress', 'Finish it first, or start a new one and keep the current round as unfinished?', 'Start new round', () => { db.active = null; save(); newRound(); }); return; }
    if (!db.courses.length) {
      findSheet(id => newRound(id)); toast('First, find the course you are playing.');
      return;
    }
    const last = db.rounds.slice().sort((a, b) => b.updated - a.updated)[0];
    const lastIds = last ? courseIdsOf(last) : [];
    const pre = pick && course(pick) ? pick : course(lastIds[0]) ? lastIds[0] : db.courses[0].id;
    sheet(`<h2>Start a round</h2>
      <label class="field"><span>Course</span><select id="nrCourse">${db.courses.map(c => `<option value="${c.id}" ${c.id === pre ? 'selected' : ''}>${esc(c.name)}${c.tees ? ' · ' + esc(c.tees) : ''}</option>`).join('')}</select></label>
      <div class="fields2">
        <label class="field"><span>Date</span><input type="date" id="nrDate" value="${today()}"></label>
        <label class="field"><span>Holes</span><select id="nrHoles"></select></label>
      </div>
      <div class="row" style="margin:-2px 0 4px;gap:8px"><button class="btn small" data-act="findFromRound">Find a course</button><button class="btn small" data-act="newCourseFromRound">+ Add by hand</button></div>
      <details class="more" style="margin:8px 0 18px"><summary>Playing with others? Add players, skins and Nassau</summary>${playersForm(null)}</details>
      <div class="row end"><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="startRound" style="flex:1;max-width:260px">Tee off →</button></div>`);
    const fill = () => { const c = course($('#nrCourse').value); $('#nrHoles').innerHTML = c.holes.length === 18 ? '<option value="all">18 holes</option><option value="front">Front 9</option><option value="back">Back 9</option>' : nineOptions(c); };
    const redo = wirePlayersForm(() => course($('#nrCourse').value));
    $('#nrCourse').addEventListener('change', () => { fill(); redo(); }); fill();
    // Same pairing as last time, when the course wasn't just picked.
    if (!pick && lastIds.length === 2 && pre === lastIds[0] && course(lastIds[1])) $('#nrHoles').value = 'with:' + lastIds[1];
  }
  // A 9-hole course can be played alone or as an 18 with any other nine (nines at the same club and tees first), or twice.
  function nineOptions(c) {
    const club = x => x.name.split(': ')[0], near = x => (club(x) === club(c) ? 0 : 2) + (x.tees === c.tees ? 0 : 1);
    const others = db.courses.filter(x => x.id !== c.id && x.holes.length === 9).sort((a, b) => near(a) - near(b) || a.name.localeCompare(b.name));
    const label = x => (x.name.includes(': ') && club(x) === club(c) ? x.name.split(': ').slice(1).join(': ') : x.name) + (x.tees && x.tees !== c.tees ? ' · ' + x.tees : '');
    return `<option value="all">9 holes</option><optgroup label="18 holes: this nine, then">${others.map(x => `<option value="with:${esc(x.id)}">+ ${esc(label(x))}</option>`).join('')}<option value="with:${esc(c.id)}">+ this nine again</option></optgroup>`;
  }
  function startRound(cid, date, which) {
    const second = /^with:/.test(which) ? course(which.slice(5)) : null, first = course(cid);
    const c = second ? { ...GC.joinNines(first, second), id: first.id + '+' + second.id } : first;
    let hs = c.holes.map((h, i) => ({ n: i + 1, par: h.par, yards: h.yards, hcp: h.hcp }));
    if (which === 'front') hs = hs.slice(0, 9); else if (which === 'back') hs = hs.slice(9);
    const r = { id: uid(), courseId: c.id, course: { name: c.name, tees: c.tees, rating: c.rating, slope: c.slope, size: c.holes.length }, date: date || today(),
      holes: hs.map(h => ({ ...h, strokes: h.par, putts: 2, fw: null, pen: 0, sand: false, done: false })), cur: 0, finished: false, updated: Date.now() };
    readPlayersForm(r);
    db.rounds.push(r); db.active = r.id; step = 1; save(); closeSheet(); go('play');
  }
  function finishRound(r) {
    r.gpsFrom = null; r.finished = true; r.updated = Date.now(); if (db.active === r.id) db.active = null; save();
    viewRound = r.id; go('summary'); toast('Round saved. Nice playing!');
  }

  /* ---------- Shared course list (golf/courses.json) ----------
     One file on the website lists courses anyone can pick. The app keeps the last copy it
     loaded (so it works offline), checks for a new one now and then, and ⋯ → Reload course
     list fetches it right away. Courses picked from it are copied into your own list (one set
     of tees each) and follow later updates, until you edit them by hand. */
  const GC = window.GolfCourses;
  const LKEY = KEY + '.courseList';
  let shared = (() => { try { const d = JSON.parse(localStorage.getItem(LKEY)); if (GC.validList(d)) return d; } catch (e) {} return { version: null, updated: null, courses: [], fetched: 0 }; })();
  const saveShared = () => { try { localStorage.setItem(LKEY, JSON.stringify(shared)); } catch (e) {} };
  let listBusy = null;
  function loadList() {
    if (!/^https?:$/.test(location.protocol)) return Promise.reject(new Error('offline page'));
    if (listBusy) return listBusy;
    listBusy = fetch('courses.json?t=' + Date.now(), { cache: 'no-store' })
      .then(r => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))
      .then(d => {
        if (!GC.validList(d)) throw new Error('not a course list');
        // Right after a publish the website can still serve the older file for a minute: keep the newer one.
        if (shared.version && d.version && d.version < shared.version) { shared.fetched = Date.now(); saveShared(); return false; }
        const changed = d.version !== shared.version; useList(d); return changed;
      })
      .finally(() => { listBusy = null; });
    return listBusy;
  }
  function useList(d) {
    shared = { version: d.version || null, updated: d.updated || null, customTees: Array.isArray(d.customTees) ? d.customTees : [], courses: d.courses, fetched: Date.now() }; saveShared();
    let n = 0;
    db.courses.forEach((c, i) => {
      if (!c.src) return;
      const sc = shared.courses.find(x => x.id === c.src.id);
      if (!sc || !sc.tees.some(t => t.name === c.src.tee)) return;
      const nc = GC.toLocal(sc, c.src.tee);
      if (GC.localKey(nc) !== GC.localKey(c)) { db.courses[i] = { ...c, ...nc, id: c.id, updated: Date.now() }; n++; }
    });
    if (n) save();
    if (view === 'courses') renderCourses();
    return n;
  }
  const listLabel = () => shared.fetched ? `${shared.courses.length} course${shared.courses.length === 1 ? '' : 's'}${shared.updated ? ', updated ' + fmtDate(shared.updated) : ''}` : 'Not loaded yet';
  function reloadList() {
    toast('Checking for a new course list…');
    return loadList().then(ch => { toast(ch ? `Course list updated: ${listLabel()}.` : `Course list is up to date (${listLabel()}).`); if ($('#fcList')) drawFind(); },
      () => toast('Couldn\'t reach the course list. Using the copy saved on this device.'));
  }
  // Tee names: the standard ones, plus custom tees the admin added to the course list
  // (published in courses.json as customTees, so they show on every device), plus any
  // custom tee added on this admin device and not published yet.
  const sameName = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  function allTees() {
    const out = TEES.slice();
    const add = n => { n = String(n || '').trim(); if (n && !out.some(x => sameName(x, n))) out.push(n); };
    (shared.customTees || []).forEach(add);
    if (typeof adm !== 'undefined') { ((adm.base && adm.base.customTees) || []).forEach(add); (adm.customTees || []).forEach(add); }
    return out;
  }
  const RADII = [5, 10, 25, 50, 100];
  const radius = () => (RADII.includes(settings.radius) ? settings.radius : 10);
  // Each tee as a colored dot with its name, so a white tee doesn't look like an empty circle.
  const teeDots = tees => tees.length ? `<span class="teedots">${tees.map(t => `<em><i style="background:${teeColor(t.name)}" aria-hidden="true"></i>${esc(t.name || 'Tees')}</em>`).join('')}</span>` : '';
  const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const fmtMi = d => d == null ? '' : d < 10 ? d.toFixed(1) + ' mi' : Math.round(d) + ' mi';

  /* Find a course: search, and the courses near you (Settings → Near me distance). */
  // Courses that aren't in the list can be looked up online, only when the player taps the button.
  let ogl = { key: '', busy: false, err: '', rows: null }, oglOpen = null, oglBusy = null;
  const oglData = {};
  let findQ = '', findNear = true, findPos = null, findErr = null, findWait = false, findThen = null, findOpen = null;
  function findSheet(then) {
    findThen = then || null; findOpen = null; oglOpen = null;
    sheet(`<h2>Find a course</h2>
      <label class="search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="fcQ" type="search" placeholder="Search name, city or state" autocomplete="off" enterkeyhint="search" value="${esc(findQ)}" aria-label="Search courses"></label>
      <div class="chips findmode" role="group" aria-label="Which courses"><button data-act="findNear" data-v="1" aria-pressed="${findNear}">Near me · ${radius()} mi</button><button data-act="findNear" data-v="0" aria-pressed="${!findNear}">All courses</button></div>
      <div id="fcList" class="findlist"></div>
      <p class="note listinfo">Course list: <span id="fcInfo">${listLabel()}</span> · <button class="inlink" data-act="reloadCourses">Reload</button></p>
      <div class="row end"><button class="btn" data-act="newCourseFromFind">+ Add by hand</button><button class="btn pri" data-act="close">Done</button></div>`);
    $('#fcQ').addEventListener('input', e => { findQ = e.target.value; findOpen = null; oglOpen = null; drawFind(); });
    drawFind();
    if (findNear) locate();
    if (Date.now() - shared.fetched > 36e5) loadList().then(() => { if ($('#fcList')) drawFind(); }, () => {});
  }
  function locate() {
    if (findPos && Date.now() - findPos.t < 5 * 6e4) return;
    if (!navigator.geolocation) { findErr = 'This browser can\'t share your location, so here is every course.'; drawFind(); return; }
    findErr = null; findWait = true; drawFind();
    navigator.geolocation.getCurrentPosition(p => { findWait = false; findPos = { lat: p.coords.latitude, lon: p.coords.longitude, t: Date.now() }; drawFind(); },
      e => { findWait = false; findErr = e.code === 1 ? 'Location is off for this site, so here is every course. To turn it on: Settings → Privacy → Location Services → Safari Websites.' : 'Couldn\'t find where you are, so here is every course.'; drawFind(); },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 });
  }
  function findResults() {
    const words = fold(findQ).split(/\s+/).filter(Boolean);
    let rows = shared.courses.map(c => ({ c, d: findPos ? GC.miles(findPos, c) : null }));
    if (words.length) rows = rows.filter(({ c }) => { const h = fold([c.name, c.city, c.state].join(' ')); return words.every(w => h.includes(w)); });
    else if (findNear && findPos) rows = rows.filter(r => r.d != null && r.d <= radius());
    return rows.sort((a, b) => (a.d == null ? 1e9 : a.d) - (b.d == null ? 1e9 : b.d) || a.c.name.localeCompare(b.c.name));
  }
  function drawFind() {
    const el = $('#fcList'); if (!el) return;
    $('#fcInfo') && ($('#fcInfo').textContent = listLabel());
    const rows = findResults(), q = findQ.trim(), mine = new Set(db.courses.filter(c => c.src).map(c => c.src.id));
    let head = '';
    if (!q && findNear) head = findWait ? 'Finding where you are…' : findErr ? findErr : findPos ? `${rows.length} course${rows.length === 1 ? '' : 's'} within ${radius()} miles` : '';
    else if (q) head = `${rows.length} match${rows.length === 1 ? '' : 'es'}`;
    let body;
    if (!shared.courses.length) body = `<p class="sub">${shared.fetched ? 'The course list has no courses yet.' : 'The course list hasn\'t loaded yet.'} ${shared.fetched ? 'Look online below' : 'Tap Reload, look online below'}, or add your course by hand.</p>`;
    else if (!rows.length) body = `<p class="sub">${q ? `No course matches “${esc(q)}”.` : `No courses within ${radius()} miles.`} ${findNear && !q ? 'Search by name, tap All courses, or change the distance in ⋯ → Settings.' : 'Try fewer letters, or add it by hand.'}</p>`;
    else body = `<div class="list">${rows.slice(0, 60).map(({ c, d }) => `<div class="fitem${findOpen === c.id ? ' open' : ''}"><button class="item" data-act="findPick" data-c="${esc(c.id)}" aria-expanded="${findOpen === c.id}">
        <span class="t"><b>${esc(c.name)}</b><span>${esc([c.city, c.state].filter(Boolean).join(', '))}${c.city || c.state ? ' · ' : ''}${c.holes} holes · par ${c.par.reduce((a, b) => a + b, 0)}</span>${teeDots(c.tees)}</span>
        ${mine.has(c.id) ? '<span class="badge in">ADDED</span>' : ''}${d != null ? `<span class="dist">${fmtMi(d)}</span>` : ''}<span class="chev" aria-hidden="true">›</span></button>
        ${findOpen === c.id ? `<div class="teepick" role="group" aria-label="Which tees"><span class="label">Which tees do you play?</span>${c.tees.map(t => { const y = t.yards.reduce((a, b) => a + (b || 0), 0); return `<button data-act="findTee" data-c="${esc(c.id)}" data-t="${esc(t.name)}"><i style="background:${teeColor(t.name)}"></i><b>${esc(t.name)}</b><span>${[y && y.toLocaleString() + ' yds', t.rating && t.slope && t.rating + ' / ' + t.slope].filter(Boolean).join(' · ')}</span></button>`; }).join('')}</div>` : ''}</div>`).join('')}</div>${rows.length > 60 ? `<p class="note">Showing the first 60. Type more of the name to narrow it down.</p>` : ''}`;
    el.innerHTML = (head && shared.courses.length || findWait || (findErr && !q && findNear) ? `<p class="note findhead">${esc(head)}</p>` : '') + body + oglPanel();
  }
  /* Online search (OpenGolfAPI): the button, its results, and "check before you save". */
  const oglCredit = () => `<p class="note oglcredit"><a href="${GC.OGL.site}" target="_blank" rel="noopener">${GC.OGL.credit}</a></p>`;
  // What a tap on the button would look up now: the typed name, or the area around you. Null when there is nothing to send.
  function oglWant() {
    const q = findQ.trim();
    if (q) return q.length >= 3 ? { key: 'q:' + fold(q), q, pos: findPos, radius: radius() } : null;
    return findNear && findPos ? { key: `near:${findPos.t}:${radius()}`, pos: findPos, radius: radius() } : null;
  }
  function oglPanel() {
    const w = oglWant(), q = findQ.trim(), mine = new Set(db.courses.map(c => c.og).filter(Boolean));
    let h = '<div class="ogl"><span class="label">Search online</span>';
    if (!w) return h + `<p class="sub">${q ? 'Type at least 3 letters of the name.' : findNear && findWait ? 'Finding where you are…' : 'Type part of the course name above to look it up online.'}</p></div>`;
    if (ogl.key !== w.key || ogl.err) h += `<button class="btn wide" data-act="oglSearch" ${ogl.busy ? 'disabled' : ''}>${ogl.busy ? 'Looking…' : w.q ? `Search online for “${esc(w.q)}”` : `Look online near me · ${radius()} mi`}</button>
      ${ogl.err && ogl.key === w.key ? `<p class="warn">${esc(ogl.err)}</p>` : ''}
      <p class="note">Asks OpenGolfAPI, a free course database. ${w.q ? 'It gets what you typed, not your location.' : 'It gets your rough location (rounded to about a mile).'}</p>`;
    else {
      h += `<p class="note findhead">${ogl.rows.length} found online${w.q ? '' : ` within ${radius()} miles`}</p>`;
      if (!ogl.rows.length) h += `<p class="sub">${w.q ? 'Try fewer words or just the club\'s name.' : 'Search by name, or change the distance in ⋯ → Settings.'}</p>`;
      h += `<div class="list">${ogl.rows.map(c => { const open = oglOpen === c.id, x = oglData[c.id]; return `<div class="fitem${open ? ' open' : ''}"><button class="item" data-act="oglPick" data-c="${esc(c.id)}" aria-expanded="${open}">
        <span class="t"><b>${esc(c.name)}</b><span>${esc([[c.city, c.state].filter(Boolean).join(', '), c.holes && c.holes + ' holes', c.par && 'par ' + c.par].filter(Boolean).join(' · '))}</span></span>
        ${mine.has(c.id) ? '<span class="badge in">ADDED</span>' : ''}${c.d != null ? `<span class="dist">${fmtMi(c.d)}</span>` : ''}<span class="chev" aria-hidden="true">${oglBusy === c.id ? '…' : '›'}</span></button>
        ${open && x ? `<div class="teepick" role="group" aria-label="Which tees"><span class="label">Which tees do you play?</span>${x.tees.map((t, i) => `<button data-act="oglTee" data-c="${esc(c.id)}" data-i="${i}"><i style="background:${teeColor(t.name)}"></i><b>${esc(t.name || 'Tees')}${t.women ? ' (women)' : ''}</b><span>${[t.total && t.total.toLocaleString() + ' yds', t.rating && t.slope && t.rating + ' / ' + t.slope].filter(Boolean).join(' · ')}</span></button>`).join('')}</div>` : ''}</div>`; }).join('')}</div>${oglCredit()}`;
    }
    return h + '</div>';
  }
  const oglFail = e => e && e.limit ? 'Today\'s free lookups are used up on this connection. Try again tomorrow, or add the course by hand.' : 'Couldn\'t reach the online course database. Check your connection, or add the course by hand.';
  function oglRun() {
    const w = oglWant(); if (!w || ogl.busy) return;
    ogl = { key: '', busy: true, err: '', rows: null }; oglOpen = null; drawFind();
    GC.oglSearch(w).then(rows => { ogl = { key: w.key, busy: false, err: '', rows }; }, e => { ogl = { key: w.key, busy: false, err: oglFail(e), rows: null }; }).then(drawFind);
  }
  function oglPick(id) {
    const row = ogl.rows && ogl.rows.find(c => c.id === id); if (!row || oglBusy) return;
    if (oglOpen === id) { oglOpen = null; drawFind(); return; }
    const show = () => { const x = oglData[id]; if (x.tees.length === 1) oglReview(id, 0); else { oglOpen = id; drawFind(); } };
    if (oglData[id]) { show(); return; }
    oglBusy = id; drawFind();
    GC.oglDetails(row).then(x => { oglBusy = null; oglData[id] = x; if ($('#fcList')) show(); }, e => { oglBusy = null; drawFind(); toast(oglFail(e)); });
  }
  // The normal course form, filled in, with what to check at the top. Nothing is saved until Save course.
  function oglReview(id, i) {
    const x = oglData[id], d = GC.oglDraft(x, x.tees[i]), then = findThen; findThen = null;
    courseEditor(null, then ? c => then(c.id) : null);
    draft = d.course; draftNotes = d.notes;
    $('#sheet h2').textContent = 'Check the course';
    drawCourseForm();
  }
  function checkNotes() {
    return `<div class="checknotes" role="note"><b>Check this against the scorecard before you save.</b> Online details can be wrong.
      ${draftNotes.length ? `<ul>${draftNotes.map(n => `<li class="${n.k}">${esc(n.m)}</li>`).join('')}</ul>` : ''}${oglCredit()}</div>`;
  }
  function addFromList(id, tee) {
    const sc = shared.courses.find(c => c.id === id); if (!sc) return;
    const lc = GC.toLocal(sc, tee);
    if (!course(lc.id)) { db.courses.push({ ...lc, updated: Date.now() }); save(); }
    closeSheet();
    toast(`${sc.name}${lc.tees ? ' (' + lc.tees + ' tees)' : ''} is in your courses.`);
    const then = findThen; findThen = null;
    if (then) then(lc.id); else if (view === 'courses') renderCourses();
  }

  /* ---------- Course list admin ----------
     Whoever keeps the list edits it here and publishes it to GitHub, like the Mahjong card
     editor did: a fine-grained token (Contents: read and write on centerlinesports/platform)
     saved on this device only. Unpublished changes are kept on the device until published. */
  const AKEY = KEY + '.admin';
  let adm = (() => { const d = { token: '', changes: {}, base: null }; try { return Object.assign(d, JSON.parse(localStorage.getItem(AKEY)) || {}); } catch (e) { return d; } })();
  const saveAdm = () => { try { localStorage.setItem(AKEY, JSON.stringify(adm)); } catch (e) { toast('Could not save on this device.'); } };
  const isAdmin = () => !!adm.token;
  // A course picked from the shared list follows that list, so par is locked there:
  // players can fix it for this round only, admins jump to the course list editor.
  const fromList = r => { const { c } = holeCourse(r, r.holes[r.cur]); return c && c.src ? c : null; };
  function holeEditBtn(r) {
    if (!fromList(r)) return '<button class="btn small" data-act="editHole">Edit par</button>';
    return `<span class="lockpar" title="Par comes from the shared course list">🔒 From the course list</span>${isAdmin()
      ? '<button class="btn small" data-act="editInList">Edit in course list</button>'
      : '<button class="btn small" data-act="editHole">Fix this round</button>'}`;
  }
  function editInList(r) {
    const c = fromList(r); if (!c) return;
    admLeave(); admOpen(c.src.id);
    if (!admEd) { toast('That course isn\'t in the course list any more.'); return; }
    admTee = Math.max(0, admEd.tees.findIndex(t => sameName(t.name, c.src.tee)));
    const { i } = holeCourse(r, r.holes[r.cur]);
    go('admin');
    const f = $(`[data-hf="par"][data-i="${i}"]`);
    if (f) { f.scrollIntoView({ block: 'center' }); f.focus({ preventScroll: true }); f.select(); }
  }
  let admSel = null, admEd = null, admQ = '', admF = 'all', admTee = 0, admNote = '', admLoading = false, admErr = '';
  const admBase = () => (adm.base ? adm.base.courses : shared.courses);
  function admRows() {
    const base = admBase(), ch = adm.changes;
    const rows = base.filter(c => ch[c.id] !== null).map(c => ch[c.id] ? { c: ch[c.id], st: 'ed' } : { c, st: '' });
    Object.keys(ch).forEach(id => { if (ch[id] && !base.some(c => c.id === id)) rows.push({ c: ch[id], st: 'new' }); });
    return rows.sort((a, b) => (a.c.name ? 1 : 0) - (b.c.name ? 1 : 0) || a.c.name.localeCompare(b.c.name));
  }
  function admCounts() {
    const base = admBase(), ids = Object.keys(adm.changes);
    const del = ids.filter(id => adm.changes[id] === null).length, add = ids.filter(id => adm.changes[id] && !base.some(c => c.id === id)).length;
    return { n: ids.length, add, del, ed: ids.length - add - del };
  }
  function admRefresh() {
    if (!isAdmin() || admLoading) return;
    admLoading = true; admErr = '';
    GC.github(adm.token).read().then(f => {
      const d = f.text ? JSON.parse(f.text) : { courses: [] };
      if (!GC.validList(d)) throw new Error('golf/courses.json on GitHub isn\'t a course list.');
      adm.base = { sha: f.sha, version: d.version || null, customTees: Array.isArray(d.customTees) ? d.customTees : [], courses: d.courses, at: Date.now() };
      // Drop changes that now match GitHub (someone published the same thing).
      Object.keys(adm.changes).forEach(id => { const b = d.courses.find(c => c.id === id), ch = adm.changes[id]; if ((ch === null && !b && !/^new-/.test(id)) || (ch && b && GC.same(b, ch))) delete adm.changes[id]; });
      saveAdm();
    }).catch(e => { admErr = e.message || String(e); }).finally(() => { admLoading = false; if (view === 'admin') { drawAdmTop(); drawAdmList(); } });
  }
  function renderAdmin() {
    const el = $('#admin');
    if (!isAdmin()) { el.innerHTML = emptyState('Course list admin', 'To edit the course list everyone picks from, paste a GitHub token in ⋯ → Settings → Course list admin.', '<button class="btn pri" data-act="settings">Open Settings</button>'); return; }
    el.innerHTML = `<div id="admTop"></div><div class="adm${admSel ? ' editing' : ''}">
      <div class="admside"><div class="row admhead"><div><div class="eyebrow">Shared with every Golf Stats user</div><h1>Course list <span class="admtag">ADMIN</span></h1></div><span class="spacer"></span><button class="btn small pri" data-act="admNew">+ New course</button></div>
        <div id="admStatus"></div>
        <label class="search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="admQ" type="search" placeholder="Search name, city or state" autocomplete="off" value="${esc(admQ)}" aria-label="Search the course list"></label>
        <div id="admList"></div></div>
      <div class="admed" id="admEd"></div></div>`;
    $('#admQ').addEventListener('input', e => { admQ = e.target.value; drawAdmList(); });
    drawAdmTop(); drawAdmList(); drawAdmEd();
    if (!adm.base || Date.now() - (adm.base.at || 0) > 6e4) admRefresh();
  }
  function drawAdmTop() {
    const el = $('#admTop'); if (!el) return;
    const k = admCounts();
    const status = `<div class="admstatus"><span class="dot${admErr ? ' bad' : ''}"></span><span>${admErr ? esc(admErr) : admLoading ? 'Checking GitHub…' : adm.base ? `On GitHub: ${adm.base.courses.length} course${adm.base.courses.length === 1 ? '' : 's'}${adm.base.version ? ', published ' + fmtDate(adm.base.version.slice(0, 10)) : ''}` : 'Not read from GitHub yet'}</span><button class="inlink" data-act="admReload">Reload from GitHub</button></div>`;
    el.innerHTML = k.n ? `<div class="pubbar" role="region" aria-label="Unpublished changes"><div class="t"><b>${k.n} change${k.n === 1 ? '' : 's'}<span class="onlywide2"> not published</span></b><span>${[k.add && k.add + ' new', k.ed && k.ed + ' edited', k.del && k.del + ' deleted'].filter(Boolean).join(', ')}</span></div><button class="btn small ghost onlywide2" data-act="admDiscard">Discard</button><button class="btn small" data-act="admReview">Review &amp; publish</button></div>` : '';
    const st = $('#admStatus'); if (st) st.innerHTML = status;
  }
  function drawAdmList() {
    const el = $('#admList'); if (!el) return;
    const all = admRows(), words = fold(admQ).split(/\s+/).filter(Boolean);
    const fix = all.filter(r => GC.needsFix(GC.clean(r.c))), chg = all.filter(r => r.st);
    let rows = admF === 'changed' ? chg : admF === 'fix' ? fix : all;
    if (words.length) rows = rows.filter(({ c }) => { const h = fold([c.name, c.city, c.state].join(' ')); return words.every(w => h.includes(w)); });
    const del = Object.keys(adm.changes).filter(id => adm.changes[id] === null).map(id => admBase().find(c => c.id === id)).filter(Boolean);
    el.innerHTML = `<div class="chips admf" role="group" aria-label="Show"><button data-act="admF" data-v="all" aria-pressed="${admF === 'all'}">All ${all.length}</button><button data-act="admF" data-v="changed" aria-pressed="${admF === 'changed'}">Changed ${chg.length + del.length}</button><button data-act="admF" data-v="fix" aria-pressed="${admF === 'fix'}">Needs fixing ${fix.length}</button></div>
      <div class="list">${rows.map(({ c, st }) => { const p = GC.check(GC.clean(c)), err = p.some(x => x.k === 'err'), noLoc = p.some(x => x.fix);
        return `<button class="item${admSel === c.id ? ' sel' : ''}" data-act="admOpen" data-c="${esc(c.id)}"><span class="t"><b>${c.name ? esc(c.name) : '<i class="muted">New course</i>'}</b><span>${[c.city, c.state].filter(Boolean).length ? esc([c.city, c.state].filter(Boolean).join(', ')) + ' · ' : ''}${c.holes} holes</span>${teeDots(c.tees)}
          <span class="badges">${err ? '<span class="badge fix">FIX</span>' : noLoc ? '<span class="badge fix">NO LOCATION</span>' : ''}${st === 'new' ? '<span class="badge new">NEW</span>' : st === 'ed' ? '<span class="badge ed">EDITED</span>' : ''}</span></span><span class="chev" aria-hidden="true">›</span></button>`; }).join('')}
      ${admF !== 'fix' ? del.map(c => `<div class="item gone"><span class="t"><b>${esc(c.name)}</b><span>Will be deleted when you publish</span></span><button class="btn small" data-act="admUndel" data-c="${esc(c.id)}">Undo</button></div>`).join('') : ''}</div>
      ${!all.length && !del.length ? `<p class="sub" style="margin-top:12px">${admLoading ? 'Loading…' : 'No courses yet. Tap + New course, paste the scorecard, and publish.'}</p>` : !rows.length ? '<p class="sub" style="margin-top:12px">Nothing here.</p>' : ''}`;
  }
  function admOpen(id) {
    const row = admRows().find(r => r.c.id === id);
    if (!row) { admSel = null; admEd = null; return; }
    admSel = id; admEd = GC.resize(JSON.parse(JSON.stringify(row.c)), row.c.holes === 9 ? 9 : 18);
    if (!admEd.tees.length) admEd.tees.push({ name: 'White', rating: null, slope: null, yards: Array(admEd.holes).fill(null) });
    admTee = 0;
  }
  function admCommit() {
    if (!admEd) return;
    const b = admBase().find(c => c.id === admEd.id);
    if (b && GC.same(b, admEd)) delete adm.changes[admEd.id]; else adm.changes[admEd.id] = GC.clean(admEd);
    saveAdm(); drawAdmTop(); drawAdmList(); drawAdmChecks();
  }
  const ainp = (k, v, ph, extra = '') => `<input data-af="${k}" value="${esc(v == null ? '' : v)}" placeholder="${ph}" autocomplete="off" ${extra}>`;
  function drawAdmEd() {
    const el = $('#admEd'); if (!el) return;
    $('.adm') && $('.adm').classList.toggle('editing', !!admSel);
    if (!admEd) { el.innerHTML = `<div class="card admpick"><h2>Pick a course</h2><p class="sub">Choose one on the left to edit it, or tap <b>+ New course</b>. Paste the scorecard to fill it in fast.</p></div>`; return; }
    const c = admEd, n = c.holes, isNew = !admBase().some(x => x.id === c.id), t = c.tees[admTee] || c.tees[0];
    const loc = c.lat != null && c.lon != null;
    el.innerHTML = `<div class="admgrid">
      <div class="card"><div class="row" style="align-items:flex-start"><button class="btn small back onlynarrow" data-act="admBack" aria-label="Back to the list">‹ List</button><div style="min-width:0;flex:1"><div class="eyebrow">${isNew ? 'New course' : adm.changes[c.id] ? 'Edited, not published' : 'Published'}</div><h2 class="admname">${c.name ? esc(c.name) : 'New course'}</h2></div><button class="btn small pri" data-act="admDone">Done</button></div>
        <label class="field"><span>Course name</span>${ainp('name', c.name, 'e.g. Riverdale Dunes')}</label>
        <div class="fields3"><label class="field"><span>City</span>${ainp('city', c.city, 'Town')}</label><label class="field"><span>State</span>${ainp('state', c.state, 'CO', 'maxlength="3" autocapitalize="characters"')}</label>
          <label class="field"><span>Holes</span><select data-af="holes"><option ${n === 18 ? 'selected' : ''}>18</option><option ${n === 9 ? 'selected' : ''}>9</option></select></label></div>
        <span class="label">Clubhouse location (for Near me)</span>
        <div class="locbox"><div class="fields2"><label class="field"><span>Latitude</span>${ainp('lat', c.lat, '39.95000', 'inputmode="decimal"')}</label><label class="field"><span>Longitude</span>${ainp('lon', c.lon, '-104.84000', 'inputmode="decimal"')}</label></div>
          <div class="row"><button class="btn small" data-act="admHere">📍 Use my location</button><input id="admMap" class="maplink" placeholder="Or paste a map link" autocomplete="off" aria-label="Paste a Google or Apple Maps link"></div>
          <p class="note" id="admLocMsg">${loc ? `<a href="https://maps.apple.com/?ll=${c.lat},${c.lon}&q=${encodeURIComponent(c.name || 'Course')}" target="_blank" rel="noopener">Check it on a map</a>` : 'At the clubhouse? Tap Use my location. Or share the course from Google Maps or Apple Maps and paste the link.'}</p></div>
        <div class="row" style="margin-top:14px"><span class="label" style="margin:0;flex:1">Tees</span><button class="btn small" data-act="admAddTee">+ Add tee</button></div>
        <div class="teeedit">${c.tees.map((x, i) => { const names = allTees(); if (x.name && !names.some(n => sameName(n, x.name))) names.push(x.name);
          return `<div class="teerow${i === admTee ? ' on' : ''}"><i style="background:${teeColor(x.name)}"></i>
          <select class="tname" data-tf="name" data-ti="${i}" aria-label="Tee name">${x.name ? '' : '<option value="" selected>Pick tees</option>'}${names.map(n => `<option ${sameName(n, x.name) ? 'selected' : ''}>${esc(n)}</option>`).join('')}<option value="__custom">+ Custom tee…</option></select>
          <button class="x" data-act="admDelTee" data-ti="${i}" aria-label="Remove ${esc(x.name)} tees">×</button>
          <label class="tf r"><span>Rating</span><input data-tf="rating" data-ti="${i}" value="${x.rating ?? ''}" inputmode="decimal" placeholder="71.2" aria-label="${esc(x.name)} rating"></label>
          <label class="tf s"><span>Slope</span><input data-tf="slope" data-ti="${i}" value="${x.slope ?? ''}" inputmode="numeric" placeholder="128" aria-label="${esc(x.name)} slope"></label></div>`; }).join('')}</div>
      </div>
      <div class="card"><span class="label" style="margin-top:0">Paste the scorecard</span>
        <textarea id="admPaste" rows="6" placeholder="Copy the scorecard from the course website, or type it. One row per tee, e.g.&#10;Blue 402 365 158 512 …&#10;Par 4 4 3 5 …&#10;Handicap 7 1 15 11 …&#10;Blue rating 71.2 slope 128"></textarea>
        <button class="btn small" data-act="admPaste">Fill from text</button>
        <p class="note" id="admFound">Rows for each tee color, Par and Handicap are read. Front and back nine on separate rows is fine, and totals are skipped.</p>
      </div>
      <div class="card admholes"><div class="row"><span class="label" style="margin:0;flex:1">Holes · yards for</span><div class="chips teetabs" role="group" aria-label="Yards for which tees">${c.tees.map((x, i) => `<button data-act="admTee" data-ti="${i}" aria-pressed="${i === admTee}">${esc(x.name || 'Tee ' + (i + 1))}</button>`).join('')}</div></div>
        <div class="hgrid">${[0, 9].filter(s => s < n).map(s => `<table class="holes-edit"><thead><tr><th>#</th><th>Par</th><th>Hcp</th><th>${esc(t ? t.name : '')} yds</th></tr></thead><tbody>
          ${c.par.slice(s, s + 9).map((p, j) => { const i = s + j; return `<tr><td>${i + 1}</td><td><input data-hf="par" data-i="${i}" value="${p ?? ''}" inputmode="numeric" aria-label="Hole ${i + 1} par"></td><td><input data-hf="hcp" data-i="${i}" value="${c.hcp[i] ?? ''}" inputmode="numeric" aria-label="Hole ${i + 1} handicap"></td><td><input data-hf="yds" data-i="${i}" value="${t && t.yards[i] != null ? t.yards[i] : ''}" inputmode="numeric" aria-label="Hole ${i + 1} yards"></td></tr>`; }).join('')}
          <tr class="tot"><td></td><td>${c.par.slice(s, s + 9).reduce((a, b) => a + (b || 0), 0)}</td><td></td><td>${t ? t.yards.slice(s, s + 9).reduce((a, b) => a + (b || 0), 0) || '' : ''}</td></tr></tbody></table>`).join('')}</div>
        <div id="admChecks" class="checks"></div>
        <div class="row" style="margin-top:14px"><button class="btn danger" data-act="admDel">Delete course</button>${adm.changes[c.id] && !isNew ? '<button class="btn" data-act="admRevert">Undo my changes</button>' : ''}<span class="spacer"></span><button class="btn pri" data-act="admDone">Done</button></div>
      </div></div>`;
    $('#admMap').addEventListener('input', e => { const p = GC.parseLatLon(e.target.value); if (p) { admEd.lat = p.lat; admEd.lon = p.lon; admCommit(); drawAdmEd(); toast('Location set from the link.'); } else if (e.target.value.trim()) $('#admLocMsg').textContent = 'No coordinates in that link yet. In Google Maps, open the course and share it; in Apple Maps, tap Share → Copy Link.'; });
    drawAdmChecks();
  }
  function drawAdmChecks() {
    const el = $('#admChecks'); if (!el || !admEd) return;
    el.innerHTML = GC.check(GC.clean(admEd)).map(p => `<div class="${p.k}"><b>${p.k === 'ok' ? '✓' : '!'}</b> ${esc(p.m)}</div>`).join('');
    const h = $('.admname'); if (h) h.textContent = admEd.name || 'New course';
  }
  // Typing in the editor: keep the course up to date without redrawing (so the keyboard stays put).
  function admInput(t) {
    if (!admEd) return;
    const nv = v => { const x = parseFloat(v); return isFinite(x) ? x : null; };
    if (t.dataset.af) {
      const k = t.dataset.af;
      if (k === 'holes') { GC.resize(admEd, +t.value); admCommit(); drawAdmEd(); return; }
      admEd[k] = k === 'lat' || k === 'lon' ? nv(t.value) : t.value;
    } else if (t.dataset.tf) {
      const x = admEd.tees[+t.dataset.ti]; if (!x) return;
      if (t.dataset.tf === 'name' && t.value === '__custom') { t.value = x.name; customTeeSheet(+t.dataset.ti); return; }
      x[t.dataset.tf] = t.dataset.tf === 'name' ? t.value : nv(t.value);
      if (t.dataset.tf === 'name') { const dot = t.parentNode.querySelector('i'); if (dot) dot.style.background = teeColor(t.value); }
    } else if (t.dataset.hf) {
      const i = +t.dataset.i, v = nv(t.value), f = t.dataset.hf;
      if (f === 'par') admEd.par[i] = v; else if (f === 'hcp') admEd.hcp[i] = v; else if (admEd.tees[admTee]) admEd.tees[admTee].yards[i] = v;
    } else return;
    admCommit();
  }
  function admLeave() {
    if (admEd && /^new-/.test(admEd.id) && !admEd.name.trim() && !admEd.par.some((p, i) => p !== GC.blankCourse('').par[i]) && !admEd.tees.some(t => t.yards.some(Boolean))) delete adm.changes[admEd.id];
    saveAdm(); admSel = null; admEd = null;
  }
  function admReview() {
    const base = admBase(), ids = Object.keys(adm.changes);
    if (!ids.length) { toast('Nothing to publish.'); return; }
    const bad = ids.filter(id => adm.changes[id] && GC.hasErrors(GC.clean(adm.changes[id])));
    const items = ids.map(id => { const ch = adm.changes[id], b = base.find(c => c.id === id);
      if (ch === null) return `<div class="diff"><span class="k d">− Deleted</span> <b>${esc(b ? b.name : id)}</b></div>`;
      const lines = GC.diff(b ? GC.clean(b) : null, GC.clean(ch));
      return `<div class="diff"><span class="k ${b ? 'c' : 'a'}">${b ? '✎ Changed' : '+ Added'}</span> <b>${esc(ch.name || 'New course')}</b><ul>${lines.slice(0, 6).map(l => `<li>${esc(l)}</li>`).join('')}${lines.length > 6 ? `<li>and ${lines.length - 6} more</li>` : ''}</ul></div>`; }).join('');
    sheet(`<div class="eyebrow">Publish to GitHub</div><h2>Review ${ids.length} change${ids.length === 1 ? '' : 's'}</h2>${items}
      ${bad.length ? `<p class="warn">Fix ${bad.map(id => esc(adm.changes[id].name || 'the new course')).join(', ')} first: ${esc(GC.check(GC.clean(adm.changes[bad[0]])).find(x => x.k === 'err').m.toLowerCase())}.</p>` : ''}
      <label class="field" style="margin-top:12px"><span>Note for the history (optional)</span><input id="admNote" maxlength="80" value="${esc(admNote)}" placeholder="e.g. Added Wilderness Club"></label>
      <ul class="note admsteps"><li>The old file is saved to <b>golf/backups/</b> first (the newest ${GC.KEEP_BACKUPS} are kept).</li><li>The list gets a new version, so every app picks it up next time it checks, or right away with Reload.</li></ul>
      <p class="note" id="admProg" role="status"></p>
      <div class="row end"><button class="btn danger" data-act="admDiscard" style="margin-right:auto">Discard all</button><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="admPublish" ${bad.length ? 'disabled' : ''}>Publish to GitHub</button></div>
      <p class="note" style="text-align:center">Saves golf/courses.json in centerlinesports/platform. Live for everyone in about a minute.</p>`);
  }
  function admPublish(btn) {
    admNote = ($('#admNote') || {}).value || '';
    btn.disabled = true;
    const prog = s => { const p = $('#admProg'); if (p) { p.classList.remove('warn'); p.textContent = s; } };
    GC.publish({ token: adm.token, changes: adm.changes, customTees: adm.customTees || [], note: admNote, progress: prog }).then(res => {
      adm.base = { sha: res.sha, version: res.data.version, customTees: res.data.customTees || [], courses: res.data.courses, at: Date.now() };
      adm.changes = {}; adm.customTees = []; admNote = ''; admSel = null; admEd = null; saveAdm();
      useList(res.data); closeSheet(); renderAdmin();
      toast(`Published: ${res.data.courses.length} course${res.data.courses.length === 1 ? '' : 's'}. Live for everyone in about a minute.`);
    }).catch(e => { const p = $('#admProg'); if (p) { p.classList.add('warn'); p.textContent = e.message || String(e); } btn.disabled = false; });
  }
  function admHere() {
    if (!navigator.geolocation) { toast('This browser can\'t share your location.'); return; }
    toast('Finding where you are…');
    navigator.geolocation.getCurrentPosition(p => { if (!admEd) return; admEd.lat = Math.round(p.coords.latitude * 1e5) / 1e5; admEd.lon = Math.round(p.coords.longitude * 1e5) / 1e5; admCommit(); drawAdmEd(); toast(`Location set (within about ${Math.round(p.coords.accuracy * 1.094)} yards).`); },
      e => toast(e.code === 1 ? 'Location is off for this site. Allow it in your browser settings.' : 'Couldn\'t find where you are. Try again outside.'), { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  }
  // A tee name that isn't in the list: kept on this device until the next publish, then in
  // courses.json (customTees), so it's in the tee list on every device after that.
  function customTeeSheet(i) {
    sheet(`<h2>Add a custom tee</h2><p class="sub">For tees that aren't in the list, like Combo or Family. It's saved with the course list when you publish, so it shows in the tee list next time, on all your devices.</p>
      <label class="field"><span>Tee name</span><input id="ctName" maxlength="20" autocomplete="off" placeholder="e.g. Combo"></label>
      <p class="note" id="ctMsg" role="status"></p>
      <div class="row end"><button class="btn" data-act="admBackToEd">Cancel</button><button class="btn pri" data-act="ctAdd" data-ti="${i}">Add tee</button></div>`);
    setTimeout(() => { const f = $('#ctName'); if (f) f.focus(); }, 50);
  }
  function addCustomTee(i) {
    let n = ($('#ctName').value || '').trim().replace(/\s+/g, ' ');
    if (!n) { $('#ctMsg').textContent = 'Type a name first.'; return; }
    n = n[0].toUpperCase() + n.slice(1);
    const known = allTees().find(x => sameName(x, n));
    if (admEd && admEd.tees.some((t, j) => j !== i && sameName(t.name, known || n))) { $('#ctMsg').textContent = 'This course already has those tees.'; return; }
    if (!known) { adm.customTees = (adm.customTees || []).concat(n); }
    if (admEd && admEd.tees[i]) { admEd.tees[i].name = known || n; admTee = i; admCommit(); }
    saveAdm(); closeSheet(); drawAdmEd(); toast(known ? `${known} is already in the list.` : `${n} added to the tee list.`);
  }
  function adminSettings() {
    return `<span class="label">Course list admin</span>${isAdmin()
      ? `<p class="note" style="margin-top:0">This device can edit and publish the shared course list.</p><div class="row"><button class="btn small" data-act="goAdmin">Edit the course list</button><button class="btn small danger" data-act="admForget">Forget token</button></div>`
      : `<details class="quick"><summary>Keep the shared course list</summary><p class="note">Only for whoever looks after the course list everyone picks from. On GitHub, make a fine-grained token with access to <b>centerlinesports/platform</b> and <b>Contents: Read and write</b>, then paste it here. It stays on this device only.</p>
        <label class="field"><span>GitHub token</span><input id="admTok" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></label><button class="btn small" data-act="admSaveTok">Check and save</button><p class="note" id="admTokMsg" role="status"></p></details>`}`;
  }
  function admSaveTok() {
    const tok = ($('#admTok').value || '').trim(), msg = $('#admTokMsg');
    if (!tok) { msg.textContent = 'Paste the token first.'; return; }
    msg.textContent = 'Checking with GitHub…';
    GC.github(tok).read().then(() => { adm.token = tok; adm.base = null; saveAdm(); closeSheet(); updateAdminTab(); go('admin'); toast('Token saved on this device. You can edit the course list.'); },
      e => { msg.textContent = e.message || String(e); });
  }
  const updateAdminTab = () => $$('.admtab').forEach(b => b.classList.toggle('hidden', !isAdmin()));

  /* ---------- Export / import / sample ---------- */
  function exportAll() {
    const data = { app: 'centerline-golf', version: VERSION, exported: new Date().toISOString(), courses: db.courses, rounds: db.rounds };
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `golf-stats-${today()}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    db.lastBackup = Date.now(); save(); toast('Exported. On iPhone or iPad choose Save to Files.');
  }
  function importData(text) {
    let d;
    try { d = JSON.parse(text); } catch (e) { toast('That file is not a Golf Stats backup.'); return; }
    if (!d || d.app !== 'centerline-golf' || !Array.isArray(d.rounds)) { toast('That file is not a Golf Stats backup.'); return; }
    let nc = 0, nr = 0;
    const merge = (list, items, ok) => items.forEach(it => { if (!ok(it)) return; const i = list.findIndex(x => x.id === it.id);
      if (i < 0) { list.push(it); return 1; } if ((it.updated || 0) > (list[i].updated || 0)) list[i] = it; });
    (d.courses || []).forEach(c => { if (c && c.id && Array.isArray(c.holes)) { const had = course(c.id); merge(db.courses, [c], () => true); if (!had) nc++; } });
    d.rounds.forEach(r => { if (r && r.id && Array.isArray(r.holes) && r.course) { const had = round(r.id); merge(db.rounds, [r], () => true); if (!had) nr++; } });
    save(); render(); toast(`Imported ${nr} new round${nr === 1 ? '' : 's'} and ${nc} new course${nc === 1 ? '' : 's'}.`);
  }
  function loadSample() {
    if (db.rounds.some(r => r.sample)) { toast('Sample rounds are already loaded.'); return; }
    const c = { id: 'sample-course', name: 'Sample Links', tees: 'White', rating: 70.4, slope: 124, sample: true, updated: Date.now(),
      holes: STD_PARS.map((p, i) => ({ par: p, yards: p === 3 ? 150 + (i * 7) % 40 : p === 4 ? 340 + (i * 13) % 70 : 490 + (i * 11) % 50, hcp: STD_HCP[i] })) };
    if (!course(c.id)) db.courses.push(c);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 8; k++) {
      const d = new Date(); d.setDate(d.getDate() - (8 - k) * 9);
      const skill = 0.55 - k * 0.025;
      const holes = c.holes.map((h, i) => {
        const fwHit = rnd() > skill - 0.1, gir = rnd() > skill + 0.05;
        const putts = gir ? (rnd() < 0.18 ? 1 : rnd() < 0.85 ? 2 : 3) : (rnd() < 0.35 ? 1 : rnd() < 0.9 ? 2 : 3);
        const toGreen = gir ? h.par - 2 - (h.par === 5 && rnd() < 0.15 ? 1 : 0) : h.par - 1 + (rnd() < 0.35 ? 1 : 0);
        const pen = rnd() < 0.06 ? 1 : 0;
        const fw = h.par < 4 ? null : fwHit ? 'hit' : ['left', 'right', 'right', 'short'][Math.floor(rnd() * 4)];
        return { n: i + 1, par: h.par, yards: h.yards, hcp: h.hcp, strokes: toGreen + putts + pen, putts, fw, pen, sand: !gir && rnd() < 0.2, done: true };
      });
      db.rounds.push({ id: 'sample-' + k, courseId: c.id, course: { name: c.name, tees: c.tees, rating: c.rating, slope: c.slope, size: 18 }, date: new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), holes, cur: 17, finished: true, sample: true, updated: Date.now() + k });
    }
    // The latest sample round was played with a group, with skins and Nassau.
    const lastR = db.rounds.find(r => r.id === 'sample-7');
    if (lastR) {
      lastR.players = [{ name: 'Alex' }, { name: 'Sam' }, { name: 'Jordan' }];
      lastR.games = { skins: true, skinAmt: 2, nassau: true, nassauAmt: 5 };
      lastR.holes.forEach(h => { h.ps = [0.5, 0.35, 0.6].map(sk => { const x = rnd(); return h.par + (x < sk * 0.3 ? -1 : x < sk ? 0 : x < sk + 0.35 ? 1 : 2); }); });
    }
    // Clubs and measured distances on every sample hole, so the Clubs card has something to show.
    const IRON = [[200, 'Hybrid'], [185, '5i'], [172, '6i'], [160, '7i'], [148, '8i'], [136, '9i'], [122, 'PW'], [105, 'GW'], [0, 'SW']];
    const ironFor = y => IRON.find(([d]) => y >= d)[1];
    db.rounds.filter(r => r.sample).forEach(r => r.holes.forEach(h => {
      if (h.par === 3) { h.tee = ironFor(h.yards); h.shots = [{ club: h.tee, yds: Math.round(h.yards - 8 + rnd() * 16), t: 0 }]; return; }
      h.tee = h.par === 4 && h.yards < 360 && rnd() < 0.5 ? '3W' : 'Driver';
      const d = Math.round((h.tee === 'Driver' ? 228 : 205) + (rnd() - 0.5) * 50);
      const left = h.par === 5 ? Math.max(90, h.yards - d - 215) : Math.max(60, h.yards - d);
      h.appr = ironFor(left);
      h.shots = [{ club: h.tee, yds: d, t: 0 }];
      if (h.par === 5) h.shots.push({ club: '3W', yds: Math.round(200 + (rnd() - 0.5) * 30), t: 0 });
    }));
    save(); toast('Loaded 8 sample rounds. Remove them any time from the ⋯ menu.'); go('stats');
  }
  /* ---------- Sync between devices ---------- */
  // Courses and rounds stay the same on every device through one secret, encrypted gist in the
  // user's own GitHub account, using the engine the hockey and soccer planners share
  // (gistsync.js, a copy of shared/gist-sync.js). It merges item by item, so rounds played on
  // different devices all end up everywhere. Sample data, settings, which round is open and a
  // half-measured GPS shot stay on each device.
  let sync = null, syncMsg = '', gsParse = null;
  const syncOn = () => !!(sync && sync.on());
  function syncInit(m) {
    gsParse = m.gsParseSetup;
    sync = m.createGistSync({
      key: 'clsGolf.sync', file: 'golf-stats-sync.json', desc: 'Center Line Sports Golf Stats sync (encrypted)', app: 'centerline-golf',
      collections: [
        { kind: 'c', name: 'courses', time: x => +x.updated || 0 },
        { kind: 'r', name: 'rounds', time: x => +x.updated || 0 }],
      local: () => ({ courses: db.courses, rounds: db.rounds }),
      clean: x => { if (x.sample) return null; delete x.gpsFrom; return x; },
      apply: syncApply,
      status: m => { syncMsg = m; if (m) toast(m); renderSyncBox(); },
      done: ({ changedLocal, quiet }) => { if (!quiet) toast(changedLocal ? 'Synced: updated from your other devices.' : 'Synced.'); },
      toast,
      render: renderSyncBox,
    });
    sync.boot();
  }
  function syncApply(d) {
    const marks = new Map(db.rounds.filter(r => r.gpsFrom).map(r => [r.id, r.gpsFrom]));
    db.courses = d.courses.concat(db.courses.filter(c => c.sample));
    db.rounds = d.rounds.map(r => marks.has(r.id) ? { ...r, gpsFrom: marks.get(r.id) } : r).concat(db.rounds.filter(r => r.sample));
    if (db.active && !activeRound()) db.active = null;
    save(); render();
  }
  const syncAgo = t => { if (!t) return 'not yet'; const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : new Date(t).toLocaleDateString(); };
  function syncBoxHtml() {
    if (!sync) return `<p class="sub">Sync works when the app is opened from centerlinesports.app (not from a file on your computer).</p>`;
    if (!syncOn()) return `<p class="sub">Keep your courses and rounds the same on your iPhone, iPad and Mac. They are stored, encrypted, in a secret gist on your own free GitHub account. Settings and sample rounds stay on each device.</p>
      <div class="syh">Already syncing on another device?</div>
      <p class="note">There, open ⋯ → Sync and tap <b>Copy setup link</b>. Send it to yourself (AirDrop, Notes, Messages), copy it and paste it here. On iPhone and iPad this is the way to set up the Home Screen app, because it doesn't open links.</p>
      <label class="field"><span>Setup link</span><input id="syLink" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://…#sync=…"></label>
      <div class="row"><button class="btn pri" data-act="syncUseLink">Use setup link</button></div>
      <div class="syh">First device</div>
      <ol class="note"><li>On GitHub, create a token: Settings → Developer settings → Fine-grained tokens → <b>Generate new token</b>, with <b>Account permissions → Gists: Read and write</b> (nothing else). A classic token with only the <b>gist</b> scope works too.</li><li>Paste it below and tap <b>Turn on sync</b>.</li></ol>
      <label class="field"><span>GitHub token</span><input id="syTok" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></label>
      <label class="field" id="syKeyRow" hidden><span>Sync key (from your other device)</span><input id="syKey" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <div class="row"><button class="btn pri" data-act="syncOn">Turn on sync</button></div><p class="note" id="syMsg" role="status"></p>`;
    const s = sync.state();
    return `<p class="sub">✅ Sync is on. Last synced <b>${syncAgo(s.last)}</b>.</p>${syncMsg ? `<p class="mwarn" role="alert">${esc(syncMsg)}</p>` : ''}
      <div class="row wrap"><button class="btn pri" data-act="syncNow">Sync now</button><button class="btn" data-act="syncLink">Copy setup link</button></div>
      <input id="syLinkOut" class="linkout" readonly hidden aria-label="Setup link">
      <p class="note">To add a device, tap <b>Copy setup link</b>, send it to yourself, then on the other device open ⋯ → Sync and paste it under <b>Setup link</b>. The link holds your token and sync key, so keep it to yourself. Rounds sync when the app opens, a few seconds after a change, when you leave the app, and every 2 minutes while it's open.</p>
      <details class="quick"><summary>Change token</summary><p class="note">Use this when GitHub turns down the old one (tokens can expire).</p>
        <label class="field"><span>New GitHub token</span><input id="syNewTok" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <div class="row"><button class="btn" data-act="syncToken">Save token</button></div></details>
      <details class="quick"><summary>Show sync key</summary><p class="note">Only needed if you set up another device with a token instead of the setup link.</p><code class="synckey">${esc(s.k)}</code></details>
      <div class="row"><button class="btn danger" data-act="syncOff">Turn off on this device</button></div>`;
  }
  function renderSyncBox() { const b = $('#syncBox'); if (b) b.innerHTML = syncBoxHtml(); }
  function syncSheet() { sheet(`<h2>Sync between devices</h2><div id="syncBox">${syncBoxHtml()}</div><div class="row end"><button class="btn pri" data-act="close">Done</button></div>`); }
  async function syncStart(fn) {
    const msg = $('#syMsg'); if (msg) msg.textContent = 'Connecting to GitHub…';
    try { await fn(); toast('Sync is on.'); renderSyncBox(); }
    catch (e) {
      if (e.code === 'needkey') { const k = $('#syKeyRow'); if (k) k.hidden = false; }
      if (msg) msg.textContent = e.code === 'needkey' ? 'Sync is already set up on another device. Use its setup link above, or paste its sync key (⋯ → Sync → Show sync key there).'
        : e.code === 'auth' ? 'GitHub turned down that token. Check it has Gists: Read and write.'
        : e.code === 'key' ? 'That sync key does not match the one your other device uses.'
        : e.code === 'link' ? e.message : 'Could not turn on sync: ' + (e.message || e);
    }
  }
  function removeSample() {
    db.rounds = db.rounds.filter(r => !r.sample);
    db.courses = db.courses.filter(c => !c.sample || db.rounds.some(r => r.courseId === c.id));
    save(); render(); toast('Sample rounds removed.');
  }

  /* ---------- Sheets, toasts, tooltips ---------- */
  function sheet(html) {
    closeSheet();
    const s = document.createElement('div'); s.className = 'sheet'; s.id = 'sheet';
    s.innerHTML = `<div class="panel" role="dialog" aria-modal="true">${html}</div>`;
    s.addEventListener('click', e => { if (e.target === s) closeSheet(); });
    document.body.appendChild(s);
    const first = $('input,select,button', s); if (first && first.tagName !== 'BUTTON' && matchMedia('(pointer:fine)').matches) first.focus();
  }
  function closeSheet() { const s = $('#sheet'); if (s) s.remove(); }
  // ◀ Back (Android's back button or swipe, a browser's Back) closes an open sheet or the ⋯ menu
  // instead of leaving the app. While a sheet is open, one extra history entry (state.clsBack)
  // sits on top; Back pops it and closes the sheet. Closed another way (✕, a tap outside,
  // Escape), the entry comes off again so the next Back leaves as before. Same idea as the
  // planners' shared/planner/back.js.
  let backGuard = false, backSkip = 0;
  function backSync() {
    const open = !!$('#sheet');
    if (open && !backGuard) { try { history.pushState({ ...(history.state || {}), clsBack: 1 }, ''); backGuard = true; } catch (e) {} }
    else if (!open && backGuard) { backGuard = false; if (history.state && history.state.clsBack) { backSkip++; history.back(); } }
  }
  addEventListener('popstate', () => {
    if (backSkip) { backSkip--; queueMicrotask(backSync); return; }
    if (!backGuard) return;
    backGuard = false; closeSheet(); queueMicrotask(backSync);
  });
  new MutationObserver(() => queueMicrotask(backSync)).observe(document.body, { childList: true });
  // 💬 Ask a question: the help chat all the Center Line Sports apps share. It answers from
  // how-to.html, on the device (helpchat.js, a copy of shared/help-chat.js, explains how).
  // It loads as a module the first time, so a file:// page can't use it.
  let helpChat = null;
  const getHelpChat = () => helpChat || (helpChat = import('./helpchat.js').then(m => m.createHelpChat({
    guide: 'how-to.html', app: 'Golf Stats',
    starters: ['How do I add my course?', 'How is GIR worked out?', 'How do skins work?', 'How do I share my round?', 'How do I move rounds to my iPad?'],
    synonyms: [['fairway', 'fw', 'fairways'], ['gir', 'green', 'greens', 'regulation'], ['putt', 'putts', 'putting', 'putter'], ['handicap', 'index', 'differential'],
      ['tee', 'tees'], ['club', 'clubs', 'bag', 'driver', 'iron', 'wedge', 'hybrid', 'wood'], ['score', 'strokes', 'stroke'], ['skins', 'nassau', 'bet', 'game', 'games', 'wager', 'money'],
      ['partner', 'partners', 'friend', 'buddy', 'group'], ['scorecard', 'card'], ['gps', 'distance', 'yards', 'yardage'], ['picture', 'image', 'photo'], ['goal', 'goals', 'target']],
  })).catch(e => { helpChat = null; throw e; }));
  function askSheet() {
    sheet(`<div class="askp"><div class="askh"><h2>Ask a question<small>Answers come from the How to use guide</small></h2><button class="btn" data-act="close">Close</button></div><div id="askBody"></div></div>`);
    $('#sheet .panel').classList.add('askpanel');
    getHelpChat().then(c => { const el = $('#askBody'); if (el) c.mount(el); }, () => { closeSheet(); toast('Ask a question needs the app opened from the web. Try ⋯ → How to use.'); });
  }
  let confirmFn = null;
  function confirmSheet(title, text, yes, fn) {
    confirmFn = fn;
    sheet(`<h2>${title}</h2><p class="sub">${text}</p><div class="row end"><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="confirmYes">${yes}</button></div>`);
  }
  // New-version popup. The service worker has already saved the new copy, so
  // "Update now" just reloads (everything is saved as you tap); "Not now" leaves
  // it for the next time the app opens. After the reload a toast confirms it.
  const UPD_KEY = KEY + '.justUpdated';
  let updLater = false;
  function showUpdate() {
    if (updLater || $('#updPop')) return;
    const u = document.createElement('div'); u.id = 'updPop'; u.className = 'sheet updpop';
    u.innerHTML = `<div class="panel" role="alertdialog" aria-modal="true" aria-labelledby="updT" aria-describedby="updD">
      <div class="uic" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg></div>
      <h2 id="updT">Update ready</h2>
      <p id="updD" class="sub">A new version of Golf Stats is ready to use. Your rounds and courses are saved and won't change.</p>
      <span class="uver">You have version ${VERSION}</span>
      <div class="ubtns"><button class="btn" data-upd="later">Not now</button><button class="btn pri" data-upd="now">Update now</button></div>
      <p class="note">Not now? It updates by itself the next time you open the app.</p></div>`;
    u.addEventListener('click', e => {
      const b = e.target.closest('[data-upd]'); if (!b) return;
      if (b.dataset.upd === 'now') { try { save(); sessionStorage.setItem(UPD_KEY, '1'); } catch (err) {} location.reload(); }
      else { updLater = true; u.remove(); }
    });
    document.body.appendChild(u);
    setTimeout(() => { const b = $('[data-upd="now"]', u); if (b) b.focus(); }, 50);
  }
  // Show the popup only when the saved golf.js really has a different VERSION, so a
  // file that changed without a new version (or a slow web cache) never shows it.
  async function updateIfNewer() {
    try {
      const t = await (await fetch('golf.js')).text(), m = t.match(/const VERSION = '([^']+)'/);
      if (m && m[1] === VERSION) return;
    } catch (err) {}
    showUpdate();
  }
  function justUpdated() {
    try { if (!sessionStorage.getItem(UPD_KEY)) return; sessionStorage.removeItem(UPD_KEY); } catch (err) { return; }
    setTimeout(() => toast(`✓ Updated to version ${VERSION}`), 400);
  }
  let toastT;
  function toast(msg) {
    let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), 3200);
  }
  // ⋯ menu: grouped rows like iPhone Settings (This round, Your app, Backup, sample rounds).
  const MI = {
    share: '<path d="M12 15V4M7 9l5-5 5 5"/><path d="M5 13v7h14v-7"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="4" y="9" width="16" height="7" rx="2"/><path d="M7 14h10v7H7z"/>',
    people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5a3 3 0 0 1 0 6M21 20c0-2.6-1.6-4.8-4-5.6"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7"/><path d="M12 17h.01"/>',
    up: '<path d="M12 15V4M7 9l5-5 5 5"/><path d="M5 15v4h14v-4"/>',
    down: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 15v4h14v-4"/>',
    flag: '<path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/>',
    list: '<path d="M4 19c4-1 6-6 9-7s5 1 7-1"/><circle cx="18" cy="7" r="2"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9 10h.01M12 10h.01M15 10h.01"/>',
    sync: '<path d="M20 11a8 8 0 0 0-14.6-4.6L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.6 4.6L20 16"/><path d="M20 21v-5h-5"/>',
  };
  const mrow = (act, tone, icon, title, sub) => `<button class="mrow" data-act="${act}"><span class="mi ${tone}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${MI[icon]}</svg></span><span class="mt">${title}${sub ? `<small>${sub}</small>` : ''}</span><span class="chev" aria-hidden="true">›</span></button>`;
  function menu() {
    const r = round(viewRound) || activeRound();
    if (r) viewRound = r.id;
    const real = db.rounds.some(x => !x.sample);
    const stale = real && !syncOn() && (!db.lastBackup || Date.now() - db.lastBackup > 30 * 864e5);
    const syncSub = !syncOn() ? 'iPhone, iPad and Mac' : syncMsg ? '⚠︎ Needs attention' : 'On · last synced ' + syncAgo(sync.state().last);
    sheet(`<div class="mmenu"><h2>Golf Stats</h2><p class="msub">Free, no ads, no account · v${VERSION}</p>
      ${stale ? `<div class="mwarn" role="note">⚠︎ ${db.lastBackup ? 'Last backup was over a month ago.' : 'Not backed up yet.'} Export a copy so you don't lose your rounds.</div>` : ''}
      ${r ? `<div class="mgt">This round</div><div class="mgrp">
        ${mrow('share', 'g', 'share', 'Share image', esc(r.course.name) + ' · ' + fmtDate(r.date))}
        ${mrow('printFromMenu', 'g', 'print', 'Print or save PDF')}
        ${mrow('editPlayers', 'g', 'people', 'Players and games', hasGroup(r) ? 'With ' + others(r).map(p => esc(p.name)).join(', ') : 'Add the people you played with')}</div>` : ''}
      <div class="mgt">Your app</div><div class="mgrp">
        ${mrow('settings', 'b', 'gear', 'Settings', 'Name, clubs, scorecard, picture, goals')}
        ${mrow('sync', 'b', 'sync', 'Sync between devices', syncSub)}
        ${mrow('reloadCourses', 'b', 'list', 'Reload course list', listLabel())}
        ${mrow('ask', 'b', 'chat', 'Ask a question', 'Answers from the guide')}
        ${mrow('howto', 'b', 'help', 'How to use')}
        ${ah && !ah.ahInstalled() ? mrow('addHome', 'b', 'up', 'Add to Home Screen', 'Open it like an app, even offline') : ''}</div>
      ${isAdmin() ? `<div class="mgt">Course list admin</div><div class="mgrp">${mrow('goAdmin', 'a', 'edit', 'Edit the shared course list', (() => { const k = admCounts(); return k.n ? `${k.n} change${k.n === 1 ? '' : 's'} not published` : 'Add courses and publish them'; })())}</div>` : ''}
      <div class="mgt">Backup</div><div class="mgrp">
        ${mrow('export', 'a', 'up', 'Export backup', db.lastBackup ? 'Last backup ' + new Date(db.lastBackup).toLocaleDateString() : 'Never backed up')}
        ${mrow('import', 'a', 'down', 'Import backup', 'Merges with what is here')}</div>
      <div class="mgrp">${db.rounds.some(x => x.sample) ? mrow('unsample', 'm', 'flag', 'Remove sample rounds') : mrow('sample', 'm', 'flag', 'Load sample rounds', 'To try out the stats')}</div>
      <p class="msub" style="text-align:center;margin:10px 0 0">The handicap is an estimate, not an official Handicap Index. Not affiliated with the USGA or any golf course.</p>
      <p class="msub" style="text-align:center;margin:6px 0 0">© 2026 Center Line Sports. All rights reserved. · <a href="/terms/" target="_blank" rel="noopener" style="color:inherit">Terms</a> · <a href="/privacy/" target="_blank" rel="noopener" style="color:inherit">Privacy</a></p>
      <div class="mfoot"><span>${syncOn() ? 'Rounds sync between your devices through your own GitHub account.' : 'Rounds are saved on this device only. Export to back up, or turn on Sync.'}</span><button class="btn pri" data-act="close">Done</button></div></div>`);
  }

  // Tooltips for chart marks: hover on a Mac, tap on iPhone and iPad.
  const tip = document.createElement('div'); tip.className = 'tip hidden'; document.body.appendChild(tip);
  function showTip(g, x, y) {
    tip.innerHTML = g.dataset.tip; tip.classList.remove('hidden');
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px';
    tip.style.top = Math.max(8, y - h - 14) + 'px';
  }
  document.addEventListener('pointermove', e => { const g = e.target.closest && e.target.closest('[data-tip]'); if (g && e.pointerType === 'mouse') showTip(g, e.clientX, e.clientY); else if (e.pointerType === 'mouse') tip.classList.add('hidden'); });
  document.addEventListener('pointerdown', e => { const g = e.target.closest && e.target.closest('[data-tip]'); if (g) showTip(g, e.clientX, e.clientY); else tip.classList.add('hidden'); });
  addEventListener('scroll', () => tip.classList.add('hidden'), { passive: true });

  /* ---------- Events ---------- */
  document.addEventListener('click', e => {
    const goBtn = e.target.closest('[data-go]');
    if (goBtn) { closeSheet(); if (goBtn.dataset.go === 'summary' && activeRound()) viewRound = db.active; go(goBtn.dataset.go); return; }
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const a = b.dataset.act, r = activeRound();
    if (STAT_ACTS[a]) statOnce(STAT_ACTS[a]);
    if (b.tagName === 'A') e.preventDefault();
    switch (a) {
      case 'strokes': setHole(h => { h.strokes = Math.max(1, Math.min(15, h.strokes + +b.dataset.d)); }); break;
      case 'fw': setHole(h => { h.fw = h.fw === b.dataset.v ? null : b.dataset.v; }); break;
      case 'putts': setHole(h => { h.putts = b.dataset.v === '4+' ? (h.putts >= 4 ? (h.putts + 1 > h.strokes - 1 || h.putts >= 9 ? 4 : h.putts + 1) : 4) : +b.dataset.v; }); break;
      case 'pen': setHole(h => { h.pen = Math.max(0, Math.min(h.strokes - 1, (h.pen || 0) + +b.dataset.d)); }); break;
      case 'sand': setHole(h => { h.sand = b.dataset.v === '1'; }); break;
      case 'step2': step = 2; renderPlay(); window.scrollTo(0, 0); break;
      case 'step1': step = 1; renderPlay(); window.scrollTo(0, 0); break;
      case 'prev': if (r) moveTo(r, r.cur - 1); break;
      case 'hole': if (r) moveTo(r, +b.dataset.i); break;
      case 'next': if (!r) break;
        r.holes[r.cur].done = true;
        if (r.cur === r.holes.length - 1) { const left = r.holes.filter(h => !h.done).length;
          if (left) { confirmSheet('Finish the round?', `${left} hole${left === 1 ? ' has' : 's have'} no score yet. They will be left off your stats.`, 'Finish round', () => finishRound(r)); save(); renderPlay(); }
          else finishRound(r); }
        else { const nxt = r.holes.findIndex((h, i) => i > r.cur && !h.done); moveTo(r, nxt > 0 ? nxt : r.cur + 1); }
        break;
      case 'editHole': if (r) { const h = r.holes[r.cur];
        sheet(`<h2>Hole ${h.n}${fromList(r) ? ' · this round' : ''}</h2><span class="label">Par</span><div class="parpick" style="gap:10px">${[3, 4, 5].map(p => `<button data-act="setPar" data-v="${p}" aria-pressed="${h.par === p}" style="width:56px;height:56px;font-size:20px">${p}</button>`).join('')}</div>
          <div class="fields2" style="margin-top:14px"><label class="field"><span>Yards</span><input id="ehY" inputmode="numeric" value="${h.yards ?? ''}"></label><label class="field"><span>Handicap</span><input id="ehH" inputmode="numeric" value="${h.hcp ?? ''}"></label></div>
          <p class="note">${fromList(r) ? '🔒 This course comes from the shared course list. Your fix changes <b>this round only</b>, so the course keeps getting course list updates.' : holeCourse(r, h).two ? 'Par and yards are saved to this round and to the course. Handicap is for this round only.' : 'Changes are saved to this round and to the course.'}</p><div class="row end"><button class="btn pri" data-act="saveHole">Done</button></div>`); }
        break;
      case 'editInList': if (r) editInList(r); break;
      case 'setPar': $$('[data-act="setPar"]').forEach(x => x.setAttribute('aria-pressed', x === b)); break;
      case 'saveHole': if (r) { const h = r.holes[r.cur], p = $('[data-act="setPar"][aria-pressed="true"]'); const y = parseInt($('#ehY').value, 10), hc = parseInt($('#ehH').value, 10);
        const was = h.par; h.par = p ? +p.dataset.v : h.par; h.yards = y > 0 ? y : null; h.hcp = hc > 0 ? hc : null;
        if (!h.done && h.strokes === was) h.strokes = h.par;
        if (h.par < 4) h.fw = null;
        const { c, i, two } = holeCourse(r, h); if (c && !c.src && c.holes[i]) { Object.assign(c.holes[i], { par: h.par, yards: h.yards }, two ? {} : { hcp: h.hcp }); c.updated = Date.now(); }
        r.updated = Date.now(); save(); closeSheet(); renderPlay(); }
        break;
      case 'newRound': newRound(); break;
      case 'startRound': startRound($('#nrCourse').value, $('#nrDate').value, $('#nrHoles').value); break;
      case 'newCourseFromRound': courseEditor(null, c => newRound(c.id)); break;
      case 'findFromRound': findSheet(id => newRound(id)); break;
      case 'findCourse': findSheet(); break;
      case 'findNear': findNear = b.dataset.v === '1'; $$('[data-act="findNear"]').forEach(x => x.setAttribute('aria-pressed', x === b)); if (findNear) locate(); drawFind(); break;
      case 'oglSearch': oglRun(); break;
      case 'oglPick': oglPick(b.dataset.c); break;
      case 'oglTee': oglReview(b.dataset.c, +b.dataset.i); break;
      case 'findPick': { const sc = shared.courses.find(c => c.id === b.dataset.c); if (!sc) break;
        if (sc.tees.length <= 1) addFromList(sc.id, sc.tees[0] && sc.tees[0].name); else { findOpen = findOpen === sc.id ? null : sc.id; drawFind(); } break; }
      case 'findTee': addFromList(b.dataset.c, b.dataset.t); break;
      case 'newCourseFromFind': { const then = findThen; findThen = null; courseEditor(null, c => { if (then) then(c.id); else renderCourses(); }); break; }
      case 'reloadCourses': if (b.closest('.mmenu')) closeSheet(); reloadList(); break;
      case 'radius': settings.radius = +b.dataset.v; saveSettings(); $$('[data-act="radius"]').forEach(x => { x.setAttribute('aria-checked', x === b); x.setAttribute('aria-pressed', x === b); }); break;
      case 'goAdmin': closeSheet(); go('admin'); break;
      case 'admSaveTok': admSaveTok(); break;
      case 'admForget': confirmSheet('Forget the GitHub token on this device?', Object.keys(adm.changes).length ? 'Your unpublished course list changes on this device are dropped too.' : 'You can paste it again any time.', 'Forget token', () => { adm = { token: '', changes: {}, base: null }; admSel = null; admEd = null; saveAdm(); updateAdminTab(); if (view === 'admin') go('play'); toast('Token removed from this device.'); }); break;
      case 'admReload': adm.base = null; admRefresh(); drawAdmTop(); break;
      case 'admF': admF = b.dataset.v; drawAdmList(); break;
      case 'admNew': { admLeave(); const id = 'new-' + uid(); const c = GC.blankCourse(id); adm.changes[id] = GC.clean(c); saveAdm(); admOpen(id); drawAdmTop(); drawAdmList(); drawAdmEd(); window.scrollTo(0, 0); const f = $('[data-af="name"]'); if (f && matchMedia('(pointer:fine)').matches) f.focus(); break; }
      case 'admOpen': admLeave(); admOpen(b.dataset.c); drawAdmList(); drawAdmEd(); drawAdmTop(); window.scrollTo(0, 0); break;
      case 'admBack': case 'admDone': admLeave(); renderAdmin(); window.scrollTo(0, 0); break;
      case 'ctAdd': addCustomTee(+b.dataset.ti); break;
      case 'admBackToEd': closeSheet(); drawAdmEd(); break;
      case 'admTee': admTee = +b.dataset.ti; drawAdmEd(); break;
      case 'admAddTee': { const used = admEd.tees.map(t => t.name); const name = TEES.find(t => !used.some(u => sameName(u, t))) || ''; admEd.tees.push({ name, rating: null, slope: null, yards: Array(admEd.holes).fill(null) }); admTee = admEd.tees.length - 1; admCommit(); drawAdmEd(); break; }
      case 'admDelTee': if (admEd.tees.length <= 1) { toast('Keep at least one set of tees.'); break; } admEd.tees.splice(+b.dataset.ti, 1); admTee = 0; admCommit(); drawAdmEd(); break;
      case 'admPaste': { const pc = GC.parseCard($('#admPaste').value);
        if (!pc.par.length && !pc.hcp.length && !pc.tees.length) { $('#admFound').textContent = 'No Par, Handicap or tee rows found. Start each row with its label, e.g. "Par 4 4 3 …" or "Blue 402 365 …".'; break; }
        GC.fillFromCard(admEd, pc); admTee = 0; admCommit(); drawAdmEd();
        $('#admFound').innerHTML = '<b>Filled:</b> ' + esc([pc.par.length && `par for ${pc.par.length} holes`, pc.hcp.length && `handicap for ${pc.hcp.length}`, pc.tees.length && `yards for ${pc.tees.map(t => t.name + (t.rating ? ' (' + t.rating + (t.slope ? '/' + t.slope : '') + ')' : '')).join(', ')}`].filter(Boolean).join(', ')) + '. Check them below.';
        $('#admFound').classList.add('found'); break; }
      case 'admHere': admHere(); break;
      case 'admDel': { const c = admEd, isNew = !admBase().some(x => x.id === c.id);
        confirmSheet(`Delete ${esc(c.name || 'this course')}?`, isNew ? 'It hasn\'t been published, so it just goes away.' : 'It comes off the list for everyone when you publish. Players who already added it keep their copy.', 'Delete', () => {
          if (isNew) delete adm.changes[c.id]; else adm.changes[c.id] = null; admSel = null; admEd = null; saveAdm(); renderAdmin(); }); break; }
      case 'admRevert': delete adm.changes[admEd.id]; saveAdm(); admOpen(admEd.id); drawAdmTop(); drawAdmList(); drawAdmEd(); toast('Back to the published version.'); break;
      case 'admUndel': delete adm.changes[b.dataset.c]; saveAdm(); drawAdmTop(); drawAdmList(); break;
      case 'admDiscard': confirmSheet('Discard all unpublished changes?', 'The course list goes back to what is on GitHub.', 'Discard', () => { adm.changes = {}; admSel = null; admEd = null; saveAdm(); renderAdmin(); }); break;
      case 'admReview': admReview(); break;
      case 'admPublish': admPublish(b); break;
      case 'finish': { const rr = round(viewRound); if (rr) { const left = rr.holes.filter(h => !h.done).length;
        if (left) confirmSheet('Finish the round?', `${left} hole${left === 1 ? ' has' : 's have'} no score yet. They will be left off your stats.`, 'Finish round', () => finishRound(rr)); else finishRound(rr); } break; }
      case 'reopen': { const rr = round(viewRound); if (rr) { if (activeRound() && db.active !== rr.id) { toast('Finish your round in progress first.'); break; } rr.finished = false; db.active = rr.id; step = 1; save(); go('play'); } break; }
      case 'openHole': { const rr = round(b.dataset.r); if (!rr) break;
        if (rr.finished || db.active !== rr.id) { if (activeRound() && db.active !== rr.id) { toast('Finish your round in progress first.'); break; } rr.finished = false; db.active = rr.id; }
        rr.cur = +b.dataset.i; step = 1; save(); go('play'); break; }
      case 'viewRound': viewRound = b.dataset.r; go('summary'); break;
      case 'delRound': { const rr = round(viewRound); if (rr) confirmSheet('Delete this round?', `${esc(rr.course.name)}, ${fmtDate(rr.date)}. This can't be undone (unless it's in a backup you exported).`, 'Delete round', () => {
        db.rounds = db.rounds.filter(x => x.id !== rr.id); if (db.active === rr.id) db.active = null; viewRound = null; save(); closeSheet(); go('rounds'); }); break; }
      case 'print': case 'printFromMenu': closeSheet(); if (view !== 'summary') go('summary'); setTimeout(() => window.print(), 50); break;
      case 'statN': statN = +b.dataset.v; renderStats(); break;
      case 'newCourse': courseEditor(null); break;
      case 'editCourse': courseEditor(course(b.dataset.c)); break;
      case 'layout': { readCourseForm(); const ps = LAYOUTS[b.dataset.v];
        draft.holes = ps.map((p, i) => ({ par: p, yards: (draft.holes[i] || {}).yards || null, hcp: (draft.holes[i] || {}).hcp || STD_HCP[i] }));
        drawCourseForm(); toast(`Pars set for ${ps.length} holes (par ${ps.reduce((a, b2) => a + b2, 0)}).`); break; }
      case 'pasteFill': { const t = $('#pasteCard').value; readCourseForm(); const pc = parseScorecard(t);
        if (!pc.par.length && !pc.yards.length && !pc.hcp.length) { toast('No par, yards or handicap rows found. Label each row, e.g. "Par 4 4 3 …".'); break; }
        const n = pc.par.length >= 18 || pc.yards.length >= 18 || pc.hcp.length >= 18 ? 18 : pc.par.length > 9 || pc.yards.length > 9 ? 18 : 9;
        draft.holes = Array.from({ length: n }, (_, i) => { const o = draft.holes[i] || { par: STD_PARS[i], yards: null, hcp: null };
          return { par: pc.par[i] || o.par || STD_PARS[i], yards: pc.yards[i] || o.yards || null, hcp: pc.hcp[i] || o.hcp || null }; });
        if (pc.rating) draft.rating = pc.rating; if (pc.slope) draft.slope = pc.slope;
        drawCourseForm();
        toast([pc.par.length && `par for ${pc.par.length}`, pc.yards.length && `yards for ${pc.yards.length}`, pc.hcp.length && `handicap for ${pc.hcp.length}`, pc.rating && 'rating', pc.slope && 'slope'].filter(Boolean).join(', ').replace(/^/, 'Filled ') + '. Check them below.');
        break; }
      case 'cpar': readCourseForm(); draft.holes[+b.dataset.i].par = +b.dataset.v; drawCourseForm(); break;
      case 'saveCourse': { readCourseForm();
        if (!draft.name) { toast('Give the course a name.'); $('[data-k="name"]').focus(); break; }
        draft.updated = Date.now(); delete draft.src;   // edited by hand: it stops following the course list
        if (draft.id) { const i = db.courses.findIndex(c => c.id === draft.id); db.courses[i] = draft; } else { draft.id = uid(); db.courses.push(draft); }
        save(); closeSheet(); const then = afterCourse; afterCourse = null; if (then) then(draft); else renderCourses(); toast('Course saved.'); break; }
      case 'delCourse': { const id = draft.id, n = db.rounds.filter(r2 => playedOn(r2, id)).length;
        confirmSheet('Delete this course?', n ? `Your ${n} round${n === 1 ? '' : 's'} on it stay saved, with their scorecards.` : 'This removes it from your list.', 'Delete course', () => { db.courses = db.courses.filter(c => c.id !== id); save(); closeSheet(); renderCourses(); }); break; }
      case 'confirmYes': { const f = confirmFn; confirmFn = null; closeSheet(); if (f) f(); break; }
      case 'close': closeSheet(); break;
      case 'export': closeSheet(); exportAll(); break;
      case 'import': closeSheet(); $('#importFile').click(); break;
      case 'sample': closeSheet(); loadSample(); break;
      case 'sync': syncSheet(); break;
      case 'syncOn': syncStart(() => sync.setup($('#syTok').value, $('#syKey').value)); break;
      case 'syncUseLink': syncStart(() => { const v = gsParse($('#syLink').value); if (!v) { const e = new Error('That is not a setup link. Copy it again on your other device (⋯ → Sync → Copy setup link).'); e.code = 'link'; throw e; } return sync.setup(v.t, v.k); }); break;
      case 'syncNow': sync.now(false); break;
      case 'syncLink': { const link = sync.link(), out = $('#syLinkOut');
        if (out) { out.value = link; out.hidden = false; out.select(); }
        (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => toast('Setup link copied. Send it only to yourself.'), () => toast('Copy the link shown below.'));
        break; }
      case 'syncToken': sync.setToken($('#syNewTok').value).then(ok => { if (ok) { toast('Token saved. Sync is running again.'); renderSyncBox(); } }); break;
      case 'syncOff': confirmSheet('Turn off sync on this device?', 'Your rounds stay on this device and in the gist. Other devices keep syncing.', 'Turn off', () => { sync.off(); toast('Sync is off on this device.'); }); break;
      case 'unsample': closeSheet(); removeSample(); break;
      case 'settings': settingsSheet(); break;
      case 'goalT': { const g = GOALS.find(x => x.k === b.dataset.k), c = goalCfg(g); c.t = Math.max(0, c.t + +b.dataset.d); if (/fw|gir|updn/.test(g.k)) c.t = Math.min(100, c.t);
        settings.goals[g.k] = c; saveSettings(); const row = b.closest('.goalrow'); row.querySelector('output').textContent = c.t; row.querySelector('label span').textContent = g.label(c.t); break; }
      case 'pstroke': setHole(h => { const k = +b.dataset.p; h.ps = h.ps || []; h.ps[k] = Math.max(1, Math.min(15, (h.ps[k] || h.par) + +b.dataset.d)); }); break;
      case 'editPlayers': { const rr = round(viewRound); if (rr) playersSheet(rr); break; }
      case 'savePlayers': { const rr = round(b.dataset.r); if (rr) { readPlayersForm(rr); rr.updated = Date.now(); save(); closeSheet(); render(); } break; }
      case 'teeClub': setHole(h => { h.tee = h.tee === b.dataset.v ? null : b.dataset.v; if (h.shots && h.shots[0] && !h.shots[0].club) h.shots[0].club = h.tee; }); break;
      case 'apprClub': setHole(h => { h.appr = h.appr === b.dataset.v ? null : b.dataset.v; if (h.shots && h.shots[1] && !h.shots[1].club) h.shots[1].club = h.appr; }); break;
      case 'bagClub': { const cur = bag(); const v = b.dataset.v; if (cur.includes(v) && cur.length === 1) { toast('Keep at least one club in your bag.'); break; } settings.bag = cur.includes(v) ? cur.filter(c => c !== v) : [...cur, v]; saveSettings(); bagChanged(); break; }
      case 'bag': bagFrom = $('#sheet') && $('[data-act="closeSettings"]', $('#sheet')) ? 'settings' : null; bagSheet(); break;
      case 'bagReset': settings.bag = DEFAULT_BAG.slice(); saveSettings(); bagChanged(); break;
      case 'closeBag': if (bagFrom === 'settings') settingsSheet(); else closeSheet(); break;
      case 'markBall': markBall(); break;
      case 'cancelMark': if (r) { r.gpsFrom = null; save(); renderPlay(); } break;
      case 'delShot': setHole(h => { h.shots.splice(+b.dataset.i, 1); }); break;
      case 'setCard': settings.card = b.dataset.v; saveSettings(); $$('[data-act="setCard"]').forEach(x => x.setAttribute('aria-checked', x.dataset.v === settings.card)); if (view === 'summary') renderSummary(); break;
      case 'sgBase': settings.sgBase = b.dataset.v; saveSettings(); render(); break;
      case 'closeSettings': closeSheet(); render(); break;
      case 'share': { const rr = round(viewRound); if (rr) shareSheet(rr); break; }
      case 'doShare': if (shareFile && navigator.canShare && navigator.canShare({ files: [shareFile] })) navigator.share({ files: [shareFile], title: 'My round' }).catch(() => {}); else toast('Sharing isn\'t available here. Use Save image.'); break;
      case 'saveShare': { const a = document.createElement('a'); a.href = $('#sheet').dataset.url; a.download = $('#sheet').dataset.name; document.body.appendChild(a); a.click(); a.remove(); break; }
      case 'setArt': settings.art = +b.dataset.v; saveSettings(); $$('[data-act="setArt"]').forEach(x => x.setAttribute('aria-checked', x === b)); if (view === 'play') renderPlay(); break;
      case 'howto': closeSheet(); window.open('how-to.html', '_blank', 'noopener'); break;
      case 'ask': askSheet(); break;
      case 'addHome': addHome(); break;
      case 'addHomeLater': try { localStorage.setItem(KEY + '.addHomeLater', String(Date.now())); } catch (e) {} render(); break;
    }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset && t.dataset.setting === 'name') { settings.name = t.value.trim(); saveSettings(); }
    if (t.dataset && t.dataset.setting === 'stats') { settings.stats = t.checked; saveSettings(); }
    if (t.dataset && t.dataset.af === 'holes' && t.closest('#admEd')) admInput(t);
    if (t.dataset && t.dataset.act === 'statCourse') { statCourse = t.value; renderStats(); }
    if (t.dataset && t.dataset.goal) { const g = GOALS.find(x => x.k === t.dataset.goal), c = goalCfg(g); c.on = t.checked; settings.goals[g.k] = c; saveSettings(); }
    if (t.dataset && t.dataset.k === 'size') {
      readCourseForm();
      const n = +t.value;
      draft.holes = n === 9 ? draft.holes.slice(0, 9) : draft.holes.concat(STD_PARS.slice(draft.holes.length).map((p, i) => ({ par: p, yards: null, hcp: STD_HCP[draft.holes.length + i] })));
      drawCourseForm();
    }
  });
  document.addEventListener('input', e => { const t = e.target; if (t.closest && t.closest('#admEd') && t.dataset && (t.dataset.tf || t.dataset.hf || (t.dataset.af && t.dataset.af !== 'holes'))) admInput(t); });
  $('#menuBtn').addEventListener('click', menu);
  $('#importFile').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; f.text().then(importData); e.target.value = ''; });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeSheet(); return; }
    if (e.key === '?' && !$('#sheet') && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); askSheet(); return; }
    if (view !== 'play' || $('#sheet') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    const r = activeRound(); if (!r) return;
    if (e.key === 'ArrowRight') moveTo(r, r.cur + 1);
    else if (e.key === 'ArrowLeft') moveTo(r, r.cur - 1);
    else if (e.key === '+' || e.key === '=') setHole(h => { h.strokes = Math.min(15, h.strokes + 1); });
    else if (e.key === '-') setHole(h => { h.strokes = Math.max(1, h.strokes - 1); });
    else if (/^[0-4]$/.test(e.key)) setHole(h => { h.putts = +e.key; });
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) gpsStop(); else if (view === 'play' && activeRound()) gpsStart(); });
  // Another tab changed the data: reload it.
  addEventListener('storage', e => { if (e.key === KEY) { db = load(); render(); } });

  // Offline: a service worker keeps the app on the device after the first visit.
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'update-ready') updateIfNewer(); });
    // Say hello so a worker that found an update before this page listened can still tell it.
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { const c = navigator.serviceWorker.controller; if (c) c.postMessage('hello'); }).catch(() => {});
  }

  // Test and console hooks.
  window.golf = { get db() { return db; }, get sync() { return sync; }, settings, strokesGained, goalResults, yardsBetween, clubStats, parseScorecard, get shared() { return shared; }, get admin() { return adm; }, loadList, skins, nassau, settle, gameStrokes, allot, shareCanvas, stats, differential, handicapIndex, girOf, reset() { db = blank(); save(); render(); }, askTop: q => getHelpChat().then(c => c.top(q)) };

  // The sync engine is an ES module shared with the other apps; load it once the app is up.
  // (Browsers won't load modules from a file:// page, so there sync just stays unavailable.)
  if (/^https?:$/.test(location.protocol)) window.golfSyncReady = import('./gistsync.js').then(syncInit, e => console.warn('sync unavailable', e));

  updateAdminTab();
  // The shared course list: check for a new one a few times a day (⋯ → Reload course list any time).
  if (Date.now() - shared.fetched > 6 * 36e5) loadList().catch(() => {});
  go(activeRound() ? 'play' : 'play');
  justUpdated();
})();
