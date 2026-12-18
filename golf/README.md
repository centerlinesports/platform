# Golf Stats

**Live:** https://centerlinesports.app/golf/ · **Guide:** [HOW-TO-USE.md](HOW-TO-USE.md) (also built into `how-to.html`, opened from ⋯ → How to use)

A free, phone-first golf stat tracker. Enter each hole in two quick steps (score and fairway, then putts), and the app works out greens in regulation, scrambling, sand saves and the rest. It has a full scorecard for each round (Classic, Hole by hole or Picture style), trends over time, a handicap estimate, export/import, optional sync between devices and a printable scorecard. Works on iPhone, iPad and Mac, online or offline.

## Files

| File | What it is |
|---|---|
| `index.html` | The page: markup and all CSS (soft greens, rounded cards, big tap targets) |
| `golf.js` | All app logic in one plain script (no build, no libraries); it loads `gistsync.js` with a dynamic `import()` |
| `gistsync.js` | Copy of the shared sync engine `shared/gist-sync.js` (same one hockey and soccer use). Don't edit it here: edit the shared file, then run `node golf/build.mjs` |
| `helpchat.js` | Copy of the shared help chat `shared/help-chat.js` (⋯ → Ask a question, or the ? key): answers questions from `how-to.html` on the device. Don't edit it here: edit the shared file, then run `node golf/build.mjs` |
| `sw.js` | Service worker: caches the app so it opens with no signal on the course, and tells the page when a new version is saved. The page shows an **Update ready** popup (`showUpdate()` in `golf.js`): **Update now** reloads and a toast confirms the version; **Not now** waits for the next open |
| `manifest.webmanifest`, `icon.png`, `apple-touch-icon.png` | Home Screen app install |
| `HOW-TO-USE.md` → `how-to.html` | User guide. Edit the `.md`, then run `node golf/build.mjs` (uses `hockey/howto.mjs`) |
| `tests/smoke.mjs` | Playwright smoke tests at iPhone, iPad and Mac sizes |

Unlike hockey and soccer there is no app build step: `index.html` and `golf.js` are edited directly. `build.mjs` only regenerates `how-to.html` and copies `shared/gist-sync.js` to `gistsync.js` and `shared/help-chat.js` to `helpchat.js`; CI runs `node golf/build.mjs --check`, which fails if any of them is out of date.

## Layout by screen size

- **iPhone (under 700 px):** one step at a time. Step 1 is score and fairway, step 2 is putts and extras. Bottom tab bar.
- **iPad (700 to 979 px):** steps 1 and 2 side by side, live round summary below. Top tabs.
- **Mac (980 px and up):** steps 1, 2 and the round summary as three cards side by side.

## Data

Stored in `localStorage` under one key, `clsGolf.v1` (small: about 2 KB per round). The app asks for persistent storage (`navigator.storage.persist()`).

```
{ v: 1, active: <round id or null>, lastBackup: <ms>,
  courses: [{ id, name, tees, rating, slope, holes: [{ par, yards, hcp }], updated }],
  rounds:  [{ id, courseId, course: { name, tees, rating, slope, size }, date: "YYYY-MM-DD",
              holes: [{ n, par, yards, hcp, strokes, putts, fw, pen, sand, done, ps, tee, appr, shots }],
              players: [{ name }], games: { skins, skinAmt, nassau, nassauAmt },
              cur, finished, sample, updated }] }
```

- Each round keeps a **copy** of the course's name, rating, slope and hole pars, so editing or deleting a course never changes old scorecards.
- `fw` is `hit | left | right | short | null`; always `null` on par 3s.
- A hole counts toward stats only when `done` (set by **Next hole**, or when it's reopened and changed).
- **GIR is never stored**; it's derived: `strokes - putts <= par - 2`. Scrambling = missed GIR and par or better. Sand save = `sand` and par or better.
- **Export** writes `{ app: "centerline-golf", version, exported, courses, rounds }`. **Import** merges by `id`; on a clash the record with the newer `updated` wins.
- Another open tab's changes are picked up through the `storage` event.
- `players` are the other people in the group (up to 3, optional; older rounds simply have none). `h.ps` holds their scores in the same order; a missing value counts as par. Removing a player in **Players and games** drops their column and keeps the others' scores (matched by name).
- **Settings** (⋯ → Settings) live in a separate key, `clsGolf.settings`: `{ name, art: 1-5, card: 'classic' | 'list' | 'picture', goals: { <key>: { on, t } }, sgBase: 'scratch' | 'bogey', bag: [clubs] }`. `card` is the scorecard style (`scorecard(r)` in `golf.js` draws all three; default classic). While a round is open (`!r.finished`) every style shows scores only; fairway, GIR and putts appear once the round is finished. `art` is the start-screen picture from the `ART` list in `golf.js` (default 5 = Scorecard). `goals` holds the targets for the `GOALS` list (score, putts, fw, gir, updn, three, pen; only putts < 32 is on by default). Goal results are computed, never stored: each round's stats are scaled to 18 holes and checked with `goalResults()`; rounds under 9 holes are skipped. They are per device and not part of Export/Import, so restoring a backup never changes someone's picture.

## Playing partners, skins and Nassau

All computed from `players`, `h.ps` and `games`, never stored, so editing a hole re-scores everything. Only holes marked `done` count. Scores are gross.

- `skins(r)`: per hole, a unique low score wins `carry` skins (carry starts at 1, +1 on each tie). Returns `{ won[], log[{ n, p, v }], carry }` (player 0 is you).
- `nassau(r)`: front 9, back 9 and overall for 18 holes, one `Match` for 9. Unique low total wins; a tie pushes; `over` is false until every hole of that segment is done (the card then says who leads).
- `settle(r)`: each skin and each finished Nassau bet pays the winner `amount` from every other player, so the net always sums to zero.


## Sync between devices

Optional, off by default (⋯ → Sync between devices). Same design as hockey and soccer: one **secret gist** in the user's own GitHub account holds `{ courses, rounds, deleted, saved }`, sealed with **AES-GCM** under a random 256-bit sync key that never leaves the user's devices (deflate-raw compressed first). The token, key and sync bookkeeping live in `localStorage` `clsGolf.sync`; `clsGolf.sync.copy` caches the last gist text.

- `golf.js` loads the engine with `import('./gistsync.js')` after start-up (browsers won't load modules on `file://`, so there sync just isn't offered) and calls `createGistSync()` with two collections: courses (`c`) and rounds (`r`), timed by `updated`.
- **Merge** is item by item and three-way (hash of each item at the last sync), so rounds from different devices all survive and a deletion on one device deletes everywhere; the timestamp only breaks a tie when both devices changed the same item (newer wins; there is no "both kept" copy for rounds, so stats never count a round twice). Deletions are remembered for 180 days.
- **Stays per device:** sample courses and rounds (`clean()` drops them, `syncApply()` puts them back), `active`, `lastBackup`, a half-measured GPS shot (`gpsFrom`), and all Settings.
- **When it runs:** on open, 6 s after the last `save()`, right away when the app is hidden (iOS may close it), when back online, every 2 min while visible, and on **Sync now**.
- **Adding a device:** **Copy setup link** makes `…/golf/#sync=<base64url {t: token, k: key}>`. Opening it offers to join; pasting it into **Setup link** does the same (the iPhone/iPad Home Screen app has its own storage and can't open links). The hash is removed from the address bar at once.
- A token GitHub refuses, a wrong key or a missing gist shows "⚠︎ Needs attention" on the menu row and a message in the Sync sheet; rate limits and offline just retry.

## ⋯ menu

`menu()` builds grouped rows (`.mgrp` / `.mrow`, icons from `MI` as inline SVG): This round (shown when a round is viewed or active; sets `viewRound` so Share and Players act on it), Your app (Settings, Sync, How to use), Backup, then load/remove samples. The backup reminder shows when there are non-sample rounds, sync is off, and `lastBackup` is empty or older than 30 days. Every row keeps its old `data-act`.

## Course quick fill

`LAYOUTS` holds common par sets (72, 71, 70, par-3, 9-hole 36). `parseScorecard(text)` reads pasted text line by line: the label (letters left after removing numbers) decides the row: `par` keeps values 3-6, `hcp|handicap|hdcp|si|stroke|index` keeps 1-18, `yards|yds|<tee color>|tee` keeps 50-700, so Out/In/Tot totals drop out by range. An unlabeled row of 9+ values in 3-6 counts as par. `Rating nn.n` and `Slope nnn` are matched anywhere. Results fill `draft` and redraw the form; nothing saves until **Save course**.

## Clubs and GPS distances

Per hole: `tee` (club off the tee; on par 3s also the club into the green), `appr` (club into the green on par 4/5) and `shots: [{ club, yds, from, to, t }]`. `settings.bag` picks which `CLUBS` show (default `DEFAULT_BAG` until the golfer sets it up).

- **My bag** (`bagSheet()`, opened from ⋯ → Settings or the "My bag ›" link under each picker): the full list in `CLUB_GROUPS` (woods Driver–9W, hybrids 2H–7H, irons 1i–9i, PW/GW/AW/SW/LW, and wedges by loft 46°–64° and 69°), shown as toggle chips with a live count that turns red over 14. At least one club must stay in. Toggling saves `settings.bag`, redraws the sheet at the same scroll position and redraws the hole screen behind it. The old generic `Hybrid` stays in `CLUBS` so older rounds still count in the Clubs card, and only shows in the sheet if it's in the bag.
- **Pickers** (`clubChips()`): only bag clubs (plus the club already saved on that hole, if it's no longer in the bag). The picked club, or before you pick a suggested one (`suggestClub()`: Driver off a par 4/5 tee; on par 3s and approaches the bag club whose measured average is closest to the yards left, else 7i), is marked `data-mid` and scrolled to the middle of the row by `centerClubs()` after each render. Because a tap redraws the hole screen, the row's old `scrollLeft` is restored first and then smooth-scrolled (instant with reduced motion), so the chip glides to the middle; a new hole snaps straight there. Spacer pseudo-elements at both ends (`calc(50% - 36px)`) let even the first and last club sit in the middle, and the edges fade to show the row scrolls.

- GPS: `navigator.geolocation.watchPosition` (high accuracy) runs only while the hole screen shows an active round, and stops on other screens and when the page is hidden. Fixes with accuracy > 12 m are ignored; `gpsFix()` averages recent fixes within 6 m of the latest one.
- **Mark ball**: the first tap stores `r.gpsFrom`; the next computes `yardsBetween()` (haversine, metres × 1.0936) and pushes a shot (club = `tee` for the first shot on a hole, then `appr`), then chains `gpsFrom` to the ball. Changing hole or finishing clears it. Shots under 5 or over 450 yds are refused as GPS errors.
- `clubStats(holes)` / `clubsCard()` compute per club: count, average, longest, middle range (4+ shots), fairway % and miss side for tee clubs, GIR % for approach clubs. Computed on render, never stored.

## Share image

`shareCanvas(r)` draws a 1080×1350 PNG on a `<canvas>` (no library). The sheet pre-builds a `File` from `toBlob` when it opens, so the **Share…** tap can call `navigator.share({ files })` immediately (iOS needs the call inside the tap). Without Web Share it falls back to a download link.

## Strokes gained (estimate)

`strokesGained(holes, 'scratch' | 'bogey')` returns `{ total, tee, approach, short, putting }` per 18 holes from the entered stats only (no shot distances):
- total = (par + over × holes) − strokes, with `over` 0 (scratch) or 1 (bogey);
- putting = (GIR × ppg + missed × pngir) − putts, from `SG_BASE`;
- tee = `SG_FW` (0.8) × (fairways hit − baseline rate × fairways) + (baseline penalties − penalties);
- approach = `SG_GIR` (1.0) × (GIR − baseline rate × holes);
- short = total − the other three (residual, so the parts always sum to the total).

Baselines (`SG_BASE`) are rough tour-data-style averages: scratch 60% FW, 67% GIR, 1.80 putts per GIR, 1.50 per missed green, 0.3 penalties; bogey 45%, 22%, 2.05, 1.80, 1.2. The chosen baseline is `settings.sgBase`.

## Handicap estimate

World Handicap System formula: differential = (gross score − course rating) × 113 ÷ slope, for finished 18-hole rounds on courses with rating and slope. Index = average of the lowest differentials from the last 20 (WHS table: 3 rounds → lowest 1 − 2.0, 4 → lowest 1 − 1.0, 5 → lowest 1, 6 → lowest 2 − 1.0, … 20 → lowest 8), truncated to one decimal. It does not apply net double bogey or the 9-hole rules, so it is labeled an estimate.

## Charts

Hand-written inline SVG (no chart library): single-series bar charts from a zero baseline, and a two-series line chart (fairways `#2f7a50`, greens `#c77d14` dashed, checked for color-blind separation) with a legend and end labels. Every bar or point has a hover/tap tooltip. Charts use a narrower viewBox on phones so labels stay readable.

## Tests

```
cd golf/tests && npm install && npx playwright install chromium
node smoke.mjs                 # BROWSER=webkit for Safari's engine; ONLY=iPhone for one size
```

Covers the golf math (GIR, scrambling, sand saves, putts per GIR, WHS differential and index), adding a course, playing 18 holes, putt limits, par-3 fairways, editing from the scorecard, the three scorecard styles and the open-round card, My bag and the centered club picker, sample rounds and stats, export/import, print layout and no sideways scrolling. CI: `.github/workflows/golf-tests.yml` (Chromium and WebKit).
