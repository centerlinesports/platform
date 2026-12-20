# Golf Stats

**Live:** https://centerlinesports.app/golf/ · **Guide:** [HOW-TO-USE.md](HOW-TO-USE.md) (also built into `how-to.html`, opened from ⋯ → How to use)

A free, phone-first golf stat tracker. Pick your course from a shared course list (Near me and search) or add it by hand. Enter each hole in two quick steps (score and fairway, then putts), and the app works out greens in regulation, scrambling, sand saves and the rest. It has a full scorecard for each round (Classic, Hole by hole or Picture style), trends over time, a handicap estimate, export/import, optional sync between devices and a printable scorecard. Works on iPhone, iPad and Mac, online or offline.

---

## Contents

- [Files](#files)
- [Layout by screen size](#layout-by-screen-size)
- [Data](#data)
- [Shared course list](#shared-course-list)
  - [Online search (OpenGolfAPI)](#online-search-opengolfapi)
  - [Two nines as one round](#two-nines-as-one-round)
  - [Admin editor and publish](#admin-editor-and-publish)
- [Playing partners, skins and Nassau](#playing-partners-skins-and-nassau)
- [Sync between devices](#sync-between-devices)
- [⋯ menu](#-menu)
- [Course quick fill](#course-quick-fill)
- [Clubs and GPS distances](#clubs-and-gps-distances)
- [Share image](#share-image)
- [Strokes gained (estimate)](#strokes-gained-estimate)
- [Handicap estimate](#handicap-estimate)
- [Charts](#charts)
- [Tests](#tests)

---

## Files

| File | What it is |
|---|---|
| `index.html` | The page: markup and all CSS (soft greens, rounded cards, big tap targets) |
| `golf.js` | All app logic in one plain script (no build, no libraries); it loads `gistsync.js` with a dynamic `import()` |
| `courselist.js` | Shared course list logic with no page access (`window.GolfCourses`): scorecard paste with a row per tee, map-link coordinates, haversine miles, checks, diff, and the GitHub publish. Loaded before `golf.js` |
| `courses.json` | The shared course list players pick from. Edited in the app by the admin (see below), not by hand |
| `backups/` | Created by the first publish: `courses-YYYYMMDD-HHMMSS.json`, the list as it was before each publish (newest 20 kept) |
| `gistsync.js` | Copy of the shared sync engine `shared/gist-sync.js` (same one hockey and soccer use). Don't edit it here: edit the shared file, then run `node golf/build.mjs` |
| `helpchat.js` | Copy of the shared help chat `shared/help-chat.js` (⋯ → Ask a question, or the ? key): answers questions from `how-to.html` on the device. Don't edit it here: edit the shared file, then run `node golf/build.mjs` |
| `installguide.js` | Copy of the shared 📲 Add to Home Screen guide `shared/install-guide.js`: a blue bar on the start screen on phones and tablets in the browser, and ⋯ → Add to Home Screen. Android installs in one tap; iPhone and iPad get the taps for their iOS version. Don't edit it here: edit the shared file, then run `node golf/build.mjs`. It is in `APP_FILES` |
| `appshome.js` | Copy of the shared ⌂ Apps button `shared/apps-home.js`: when Golf was opened from the Center Line Home Screen icon, a round button at the left of the top bar goes back: Apps (four squares) to the folder `/apps/`, or Home (a house) to the main page. Don't edit it here: edit the shared file, then run `node golf/build.mjs`. It is in `APP_FILES` |
| `sw.js` | Service worker: caches the app so it opens with no signal on the course, and tells the page when a new version is saved. Only the app files (`index.html`, `golf.js`, `courselist.js`) count as a new version, and the page also checks that the saved `golf.js` has a different `VERSION`; the guide and `helpchat.js` update quietly, so opening 💬 Ask a question never shows the popup. The page shows an **Update ready** popup (`showUpdate()` in `golf.js`): **Update now** reloads and a toast confirms the version; **Not now** waits for the next open |
| `manifest.webmanifest`, `icon.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-maskable-512.png` | Home Screen app install (the 192 and maskable icons are for Android) |
| `HOW-TO-USE.md` → `how-to.html` | User guide. Edit the `.md`, then run `node golf/build.mjs` (uses `hockey/howto.mjs`) |
| `tests/smoke.mjs` | Playwright smoke tests at iPhone, iPad and Mac sizes (`ANDROID=1`: Chrome on two Android phones and an Android tablet) |

Unlike hockey and soccer there is no app build step: `index.html` and `golf.js` are edited directly. `build.mjs` only regenerates `how-to.html` and copies `shared/gist-sync.js` to `gistsync.js` and `shared/help-chat.js` to `helpchat.js` and `shared/install-guide.js` to `installguide.js` and `shared/apps-home.js` to `appshome.js`; CI runs `node golf/build.mjs --check`, which fails if any of them is out of date.

## Layout by screen size

- **iPhone (under 700 px):** one step at a time. Step 1 is score and fairway, step 2 is putts and extras. Bottom tab bar.
- **iPad (700 to 979 px):** steps 1 and 2 side by side, live round summary below. Top tabs.
- **Mac (980 px and up):** steps 1, 2 and the round summary as three cards side by side.

## Data

Stored in `localStorage` under one key, `clsGolf.v1` (small: about 2 KB per round). The app asks for persistent storage (`navigator.storage.persist()`).

```
{ v: 1, active: <round id or null>, lastBackup: <ms>,
  courses: [{ id, name, tees, rating, slope, holes: [{ par, yards, hcp }], updated, src? }],
  rounds:  [{ id, courseId, course: { name, tees, rating, slope, size }, date: "YYYY-MM-DD",
              holes: [{ n, par, yards, hcp, strokes, putts, fw, pen, sand, done, ps, tee, appr, shots }],
              players: [{ name, hcp }], hcp, games: { skins, skinAmt, nassau, nassauAmt, strokes },
              cur, finished, sample, updated }] }
```

- Each round keeps a **copy** of the course's name, rating, slope and hole pars, so editing or deleting a course never changes old scorecards.
- `fw` is `hit | left | right | short | null`; always `null` on par 3s.
- A hole counts toward stats only when `done` (set by **Next hole**, or when it's reopened and changed).
- **GIR is never stored**; it's derived: `strokes - putts <= par - 2`. Scrambling = missed GIR and par or better. Sand save = `sand` and par or better.
- **Export** writes `{ app: "centerline-golf", version, exported, courses, rounds }`. **Import** merges by `id`; on a clash the record with the newer `updated` wins.
- Another open tab's changes are picked up through the `storage` event.
- `players` are the other people in the group (up to 3, optional; older rounds simply have none). `h.ps` holds their scores in the same order; a missing value counts as par. Removing a player in **Players and games** drops their column and keeps the others' scores (matched by name).
- **Settings** (⋯ → Settings) live in a separate key, `clsGolf.settings`: `{ name, radius, art: 1-5, card: 'classic' | 'list' | 'picture', goals: { <key>: { on, t } }, sgBase: 'scratch' | 'bogey', bag: [clubs] }`. `card` is the scorecard style (`scorecard(r)` in `golf.js` draws all three; default classic). While a round is open (`!r.finished`) every style shows scores only; fairway, GIR and putts appear once the round is finished. `art` is the start-screen picture from the `ART` list in `golf.js` (default 5 = Scorecard). `goals` holds the targets for the `GOALS` list (score, putts, fw, gir, updn, three, pen; only putts < 32 is on by default). Goal results are computed, never stored: each round's stats are scaled to 18 holes and checked with `goalResults()`; rounds under 9 holes are skipped. They are per device and not part of Export/Import, so restoring a backup never changes someone's picture.

## Usage counts

`golf.js` sends GoatCounter image requests to `centerlinesports.goatcounter.com` (`STAT_CODE`): `/golf` when the app opens and `/golf/use/<name>` the first time in a visit that an action in `STAT_ACTS` is used (sessionStorage `clsGolf.counted`). Only on https://centerlinesports.app; off for `navigator.webdriver`, Do Not Track, `settings.stats === false` (⋯ → Settings) and localStorage `centerlineStats` = `off` (the site-wide Privacy page switch). `window.golfStats` exposes it for tests.

## Shared course list

`golf/courses.json` lists courses anyone can pick (**Courses → Find a course**, or from **Start a round**), so players don't type scorecards:

```
{ version: "2026-12-18T17:55Z", updated: "2026-12-18", customTees: ["Combo"],
  courses: [{ id: "aspen-meadows", name, city, state, lat, lon, holes: 18 | 9,
              par: [18], hcp: [18], tees: [{ name: "Blue", rating, slope, yards: [18] }] }] }
```

- **Loading:** the app fetches `courses.json?t=<now>` with `cache: 'no-store'` at start when its copy is over 6 hours old, when Find a course opens and the copy is over an hour old, and on **⋯ → Reload course list**. The copy lives in `localStorage` `clsGolf.v1.courseList` for offline use. The service worker skips this file. A fetched file with an older `version` than the copy is ignored (the website can serve the old file for a minute after a publish).
- **Near me:** the browser's location (`getCurrentPosition`, 5-minute cache) and the haversine distance to each course's `lat`/`lon` (the clubhouse). Courses within `settings.radius` miles (5/10/25/50/100, default 10), nearest first. Typing in search ignores the radius and matches every word against name, city and state (accents ignored).
- **Picking a course** copies one set of tees into the player's own courses with `GolfCourses.toLocal()`: id `cl-<course id>-<tee>` (the same on every device, so sync doesn't duplicate it) and `src: { id, tee }`. When a newer list loads, copies with `src` are refreshed (`useList()` in `golf.js`); rounds keep their own copy of the course, so old scorecards don't change. Saving a course in the course editor drops `src`: an edited copy is the player's own.
- **Tee names:** the standard list is `TEES` in `golf.js` (Black, Blue, Gold, Copper, White, Red, Silver, Bronze, Green). The admin's tee dropdown has **+ Custom tee…**: a new name waits in `clsGolf.v1.admin` `customTees` until the next publish, which writes every non-standard tee name (old `customTees`, new ones and any used by a course) to `courses.json` `customTees`. Every device then offers them (`allTees()`), in the admin editor and in the player's own course editor.
- **Not in the list?** Find a course can also search online (next section).
- **Course ids** never change once published (new ones come from the name, city and state, made unique), so players' copies keep following the right course.

### Online search (OpenGolfAPI)

`courselist.js` `ogl*` functions, shown by `oglPanel()` under the list in Find a course. [OpenGolfAPI](https://opengolfapi.org) is a free public database: no key, works from the browser (CORS `*`), and limits lookups per internet connection per day (500 when checked in December 2026; HTTP 429 after that). One search is 1 lookup (2 when a "name + state" search finds nothing and is retried as typed); opening a course is 2 (`/holes` and `/tees`).

- **Privacy:** requests go out only when the player taps the button. A name search sends the text; near me sends the location rounded to 0.01° (exact distances are computed on the device).
- **License:** the data is ODbL. The credit line (`oglCredit()`) must stay visible wherever its data shows: the results, the check box and the Courses list.
- **Mistakes are common,** so nothing is saved until the player has seen the course form. `oglDraft()` returns the notes shown above it: hole totals more than 10 yards off the listed tee total (over 3% says the holes may be wrong), yards that don't fit the par, missing pars, and what was left blank. A hole list that isn't exactly 9 or 18 is not used. Real example: the Ridge nine at Pole Creek (CO) carried the Meadow nine's holes.
- A course saved this way has `og: <id>` (only for the ADDED badge and the credit line) and no `src`; it is the player's own and doesn't follow anything.

### Two nines as one round

Picking **+ another nine** in Start a round makes a round with `courseId: "<first>+<second>"` and a course copy from `GolfCourses.joinNines()`: rating is the sum and slope the average (null unless both nines have them), hole handicaps are re-ranked to odd and even. Use `courseIdsOf(r)`, `playedOn(r, id)` and `holeCourse(r, h)` instead of `course(r.courseId)`.

### Admin editor and publish

Same idea as the old Mahjong card editor. **⋯ → Settings → Keep the shared course list** saves a fine-grained token (repository `centerlinesports/platform`, **Contents: Read and write**) in `localStorage` `clsGolf.v1.admin`, together with the unpublished changes (`changes: { id: course | null }`, `null` = delete; new courses use a temporary `new-…` id) and the last copy read from the API (`base`). The token is checked with one read, and is only ever sent to `api.github.com`.

- The **Course list** view (`#admin`, a top tab on iPad and Mac when a token is saved; ⋯ menu on any device) reads the file through the GitHub contents API, so it sees a publish at once instead of after the Pages rebuild. Two columns at 1000 px and up (list, editor); one screen at a time below that.
- **Par on the hole screen:** for a local course with `src` (picked from the list), **Edit par** is replaced by a 🔒 note. Players get **Fix this round**, which writes only `round.holes[i]` and never the course, so `useList()` can keep refreshing the copy. Admins get **Edit in course list** (`editInList()`), which opens `admOpen(src.id)` on the matching tee and focuses that hole's par. Courses without `src` keep the old behavior (round and course both updated).
- Every edit goes straight into `changes` (no Save button); a course edited back to the published version drops out of `changes`. `GolfCourses.check()` gives ✓/! lines; errors (`k: 'err'`) block publishing.
- **Publish** (`GolfCourses.publish()`): GET `contents/golf/courses.json` (sha + content; over 1 MB falls back to `git/blobs`), apply `changes` on top of that latest copy, PUT the old text to `golf/backups/courses-<UTC stamp>.json`, PUT the new file with the sha (`version` = publish time), then delete backups past the newest 20. A 409/422 (someone published in between) re-reads and tries once more, so changes are merged rather than overwritten. Commit message: `Golf course list: <note>`. Errors are turned into plain messages (401 token expired, 403 no write access, 404 repo not visible).
- After a publish the admin's own app uses the new list right away (`useList()`), and players get it within about a minute (Pages rebuild) on their next check or Reload.

## Playing partners, skins and Nassau

All computed from `players`, `h.ps` and `games`, never stored, so editing a hole re-scores everything. Only holes marked `done` count. Scores are gross unless `games.strokes` is on.

- `gameStrokes(r)`: null when off; `{ why }` when a handicap (`r.hcp`, `players[].hcp`, strokes over 18) or a hole handicap is missing, and the games stay gross; otherwise `{ give[], holes[player][hole] }`, off the lowest handicap (half the difference on 9 holes), placed by `allot()`. `gameScore(r)` returns the net or gross score that skins, Nassau and the leaderboard use.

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

World Handicap System formula: differential = (adjusted score − course rating) × 113 ÷ slope, for finished rounds with rating and slope. Index = average of the lowest differentials from the last 20 (WHS table: 3 rounds → lowest 1 − 2.0, 4 → lowest 1 − 1.0, 5 → lowest 1, 6 → lowest 2 − 1.0, … 20 → lowest 8), rounded to one decimal.

`handicapRun()` replays the rated rounds in date order, because each round's hole cap depends on the index at that time:

- **Hole cap** (`adjustedScore()`): net double bogey, par + 2 + strokes received (`courseHandicap()` spread by `allot()`); par + 5 while there is no index. Without hole handicaps every hole gets the rounded-up share.
- **9-hole rounds:** the nine's differential + `expectedNine(index)`, rounded. The USGA doesn't publish its expected-score table; `0.52 × index + 1.2` is a common approximation that matches its published examples. While there is no index, two nines are added together as one score (a lone one waits, and its `differential()` is null). One nine of an 18-hole course uses half the 18-hole rating and the same slope.
- **Sample rounds** are used only while there is no finished round of your own (`handicapIndex().sample`).

Not applied: the soft and hard caps, exceptional score reductions and playing conditions, so it is labeled an estimate.

## Charts

Hand-written inline SVG (no chart library): single-series bar charts from a zero baseline, and a two-series line chart (fairways `#2f7a50`, greens `#c77d14` dashed, checked for color-blind separation) with a legend and end labels. Every bar or point has a hover/tap tooltip. Charts use a narrower viewBox on phones so labels stay readable.

## Tests

```
cd golf/tests && npm install && npx playwright install chromium
node smoke.mjs                 # BROWSER=webkit for Safari's engine; ONLY=iPhone for one size
```

Covers the golf math (GIR, scrambling, sand saves, putts per GIR, WHS differential and index), adding a course, playing 18 holes, putt limits, par-3 fairways, editing from the scorecard, the three scorecard styles and the open-round card, My bag and the centered club picker, sample rounds and stats, export/import, print layout and no sideways scrolling. The shared course list part checks the scorecard paste with a row per tee, map links and miles, then (at 320 px and Mac sizes, with a made-up list and a stand-in for GitHub's contents API) Find a course with Near me, search and tees, Reload updating added courses, the Near me distance setting, and the admin editor: token check, new course from a paste and a map link, edit, delete, review, publish with a backup, and a publish that hits a conflict and retries. CI: `.github/workflows/golf-tests.yml` (Chromium and WebKit).
