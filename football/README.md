# Football

**Football Playbook & Practice Planner** (short name **Football Playbook**): a web app for an (American) football playbook and practice plans. Draw plays by formation, flip them in one tap, print wristbands and call sheets, then build practices that rep the plays you'll call. All of it is drawn and animated on a full-size field. Works on Mac, iPad, and iPhone.

- **Open the app:** https://centerlinesports.app/football
- **User guide:** [HOW-TO-USE.md](HOW-TO-USE.md)

## Features

- **🏈 Playbook (first tab):** plays grouped by formation, each with a call (wristband number), tags (Run, Pass, RPO, 3rd down, Red zone…), search and a small picture. **＋ Play** starts from a formation (Shotgun Trips, Shotgun 2x2, I-Form, Singleback, Pistol, Empty, 4-3 defense, Punt) or one you saved with **💾 Save formation**. **⇄ Flip** makes the mirror play (Right ↔ Left) as a new play. **＋ Add to practice** puts plays into a practice as a team period (vs air, vs scout team or live, with reps) that follows the play when it changes. **🖨 Print** wristband cards (with or without pictures), a call sheet grouped by tag, or play sheets. Starts with sample plays
- **📋 Practice tab:** practice plans, as before. Settings → Look → Practice tab can hide it for coaches who only draw plays
- Full-size field: 120 × 53⅓ yards (100 yards plus two 10-yard end zones), with yard lines every 5 yards, numbers and direction arrows every 10, one-yard ticks on the sidelines and high school hash marks, the try mark, and goalposts on the end lines. Full, Half, and Red zone views for either end, and pinch to zoom
- Eight field styles (striped grass, stadium with team-colored end zones and team names, turf, whiteboard, scout card, chalkboard, coach depth grid with line of scrimmage and yards from the ball, blueprint), chosen by picture, plus a separate print style
- Custom midfield logo: a round crest with your team name, a shield with your initials (your own colors), or your own uploaded logo
- Players by position (QB, RB, FB, WR, TE, OL, C, DL, LB, CB, S, K, P) on two teams (Offense and Defense to start) with automatic numbering (WR1, WR2…), optional roster names and jersey numbers, plus coaches, footballs, bags of balls, cones, markers and poles
- Football play-diagram lines: route (solid), backpedal (dotted), ball carrier (thick), motion (zigzag), block (ends in a T), pass (dashed) and kick (double), with stop, pivot, or screen ends, in six colors; per-line start delay and speed for timed routes. Snaps and handoffs are short passes
- A grouped toolbar (People, Gear, Running, Pass & kick, Labels): each group is one button with a menu, and it keeps the last tool you used, so one tap gets it back
- Gear: tackling dummy, agility bag, two-man blocking sled, agility ladder and hurdle, plus a goalpost to place for kicking drills
- Text labels on the field, numbered markers (0–9), a Color tool to repaint any line or object with a tap, a Transform tool to move, rotate, scale, or change line width, and copy/paste for any item
- Double-click or double-tap a text box to edit it right on the drawing
- Step-by-step animation with play, pause, single step, speed control, loop, and a 〰 Lines button to hide the lines while it plays. The player who has the ball is highlighted while it plays (Glow, Ring and pass target, Pressure, Spotlight, or Off), and a setting shows all lines, only the current step's lines, or none during playback
- Camera views for playback: flat, long side (TV broadcast angle), or short side (from behind the end zone)
- Practice plans made of drills, each with its own minutes and notes, plus a start time that gives each drill its clock time
- **Run practice** mode for the sideline: drill countdown with an alarm, next drill, notes, attendance and groups, station rotation timer, and the screen kept awake
- **👥 Team:** roster with jersey numbers, names and positions (add one at a time or paste a list) and an attendance record per player
- **Video link** on any drill (YouTube or any https link), shown in the Plans panel and Run practice
- **👪 Parent & player link:** a read-only page for families with the ticked practices, drill pictures, notes, video links and drills that play; a snapshot link, or (with Sync) one team page link for the season that updates itself. Names only if the coach turns them on
- **Stations:** split the field (or just the half or end on screen) into 2–4 labeled stations, each with an optional coach and focus, plus a rotation chart (groups × rotations, with clock times). Run practice shows gold group tags at each station, warns 10 seconds before a rotation and shows a big Rotate card
- **Step captions** shown during playback and on snapshots, prints, and video
- **Plan templates** (built-in outlines and your own) and **version history** for each plan
- **📄 Practice as PDF:** the whole plan on one Letter page (diagrams, times, stations and rotations, notes, groups, absent), made in the app as a real PDF file, so iPhone and iPad go straight to the Share sheet
- Three print layouts: full plan, one-page practice sheet, and large-type bench card (each shows station rotations)
- **Drill library** with tags, search, and run history, to reuse drills in any plan
- **Share a whole plan by link** (⋯ → 🔗 Share → Share plan link): the practice opens in any browser with a preview of every drill, then ▶︎ Open and play, with Keep / Remove. No file, account or server: the plan rides in the link
- **Share a drill by link** (no file needed), and open links other coaches send
- **Video** of a drill's animation (MP4) to send to players
- **Sync between devices** through a secret GitHub Gist, encrypted on the device, with both versions kept when two devices edit the same plan
- **✨ Describe a drill (AI, optional):** type or say a drill in plain words and AI draws the players, lines, passes, steps and captions on the field as a draft to Keep, Change, Try again or Discard. Uses the coach's own Claude, ChatGPT (OpenAI) or Gemini key, set up in Settings → ✨ AI with 🔑 Get a key and 📋 Paste key
- **✨ More AI tools (optional, same key):** ✨ Change any drill by saying how, with one-tap − Easier, ＋ Harder and Age group (U8 to adults), and ↶ Put back; ✨ Plan a practice from a description or one-tap age-group presets (U8 to Adult) ("90 min, JV, inside run and tackling") into a new plan with every drill drawn; 📷 Photo of a whiteboard sketch or a screenshot of a drill turns into an animated drill with what it does written in the notes
- Automatic saving, undo/redo (kept per drill), and export/import to move plans between devices, with a reminder to back up and a clear choice when an imported plan is already on the device
- **Works offline** after the first visit, and shows an Update ready popup (Update now / Not now) when a new version is posted
- The app version shows at the right end of the animation bar where there is room (Mac, iPad held sideways) and in Settings → Data & sync; tap it for What's new (the list is `CHANGES` in `/shared/planner/menu.js`, shared by every sport; `SPORT.since` hides the entries from before football existed)
- Snapshot bar: download the drill as a PNG or PDF page (at any animation step), or erase the drawing
- Tidy top bar: **⚙︎ Settings** button (Mac and iPad), and a short **⋯** menu whose groups (AI tools, Download & print, Share, Backup & import, Help) open beside it on a Mac or in place on iPhone
- **Settings in six tabs:** Teams, Look (field style, field direction, Plans panel, center logo), Playback, Data & sync, AI key, Lock
- **Plans panel sections** fold up (remembered per device), plan actions in a ⋯ menu, drag ⋮⋮ to reorder drills, minutes − / ＋
- **Hide the Plans panel** on wide screens with the sidebar button or ⌘\\ for a bigger field, or set it to auto-hide and slide out from the left edge
- Optional password lock that opens the app in view-only mode
- **💬 Ask a question:** a help chat that answers from the How to use guide, on the device (no internet once opened, no AI service, nothing sent anywhere). **?** in the top bar on Mac and iPad, ⋯ → Ask a question on iPhone, or the **?** key

Football is the newest planner (December 2026), and the first with a Playbook (`/shared/planner/playbook.js`, opt-in per sport). It was built from the football pack on the shared core, so it has every planner feature from day one.

## Install on iPhone / iPad

Open the app link in Safari, tap **Share → Add to Home Screen**. It appears as **Football Playbook**. After the first visit it opens without internet.

## Files

| File | Purpose |
|---|---|
| `index.html` | Short link: sends `centerlinesports.app/football/` to `football.html` (keeps any `?` or `#drill=` part) |
| `football.html` | The whole app in one file, built from the shared planner core and `src/` (don't edit it by hand) |
| `src/` | The football pack: `app.html` (page and styles), `sport.js` (field size, words, lines, positions, gear), `markup.js` (drawing the field, football, gear and line styles), `ui.js` (goalpost, field and midfield logo pickers, logo), `samples.js` (sample plan, templates, tags, and `PLAYBOOK`: formations, sample plays, play tags), `main.js` (module order, startup). The rest of the app is `/shared/planner/` |
| `build.mjs` | Builds `football.html` from `/shared/planner/` and `src/`, and `how-to.html` from `HOW-TO-USE.md` (`node football/build.mjs`) |
| `howto.mjs` | Small Markdown-to-HTML converter used for `how-to.html` (no dependencies) |
| `how-to.html` | The full guide as a web page; **⋯ → How to use** opens it in a new tab, and **💬 Ask a question** (the help chat, `shared/planner/ask.js`) searches it to answer questions. Built, don't edit |
| `sw.js` | Service worker: keeps a copy of the app for offline use and spots new versions (only a change to `football.html` shows Update ready; the guide and `index.html` update quietly) |
| `manifest.webmanifest` | App name, icons, and colors for installing to the Home Screen |
| `tests/` | Playwright smoke tests (see below) |
| `HOW-TO-USE.md` | User guide (edit this; `how-to.html` is built from it) |
| `apple-touch-icon.png`, `icon-rounded-512.png` | App icons |

## How it works (technical)

- **Shared core plus a football pack.** Hockey, football and football run the same code: the planner core in `/shared/planner/` (editor, animation, storage, run mode, library, links, video, printing, settings, sync). `src/` holds only what is football: field geometry and views, words, positions and line names (`sport.js`), field styles, goalposts, the football, gear and line drawing (`markup.js`), the football-only controls (`ui.js`), and the sample plan, templates and tags (`samples.js`). A fix in the core reaches every app; see `/shared/README.md` for the pack contract.
- **Two new line kinds.** The core's movement lines were Skate/Run, Backpedal and Carry. Football adds **Block** and **Motion** with `move:true` in `KIND`, which `isSkate()` in `shared/planner/constants.js` now honors, so they move a player rather than the ball. Block is drawn with a T at the end instead of an arrow. Line kind keys stay the core's (`skate` is Route, `carry` is Ball carrier, `shot` is Kick) so saved data, AI and animation code are unchanged.
- **Source in modules, shipped as one file.** `build.mjs` (Node, no dependencies) calls `buildPlanner()` in `/shared/planner/build.mjs`, which joins the core and pack modules in the order `main.js` imports them, drops the `import`/`export` lines, and inlines them into `football.html`. The shipped app stays one file, so it works offline, on GitHub Pages, and when opened straight from a folder. Edit `src/` or `/shared/planner/`, then run `node football/build.mjs` (and `node hockey/build.mjs` after a core change) and commit the results. To try the modules without building, serve the repo (for example `python3 -m http.server`) and open `/football/src/app.html`. Its import map sends the core's `sport/...` imports to `src/`. CI fails if `football.html` doesn't match the source.
- **Field.** SVG, 200 units long for 120 yards (`YD` = 200/120 = 1.667 units per yard), so the field is 200 × 88.9 units. Goal lines at x = 16.67 and 183.33, the 50 at x = 100, hash marks at y = 29.63 and 59.26. Players are drawn a little smaller than in football (radius 2.2 units) so linemen fit side by side (the samples space them 5 units, 3 yards, apart).
- **Playbook (technical).** `/shared/planner/playbook.js`, opt-in: a sport imports it after `actions.js` and exports `PLAYBOOK` from its `samples.js` (formations, sample plays, tags, flip words, `first`, `practiceLabel`). The playbook is **one plan with `book: true`**, and each play is a drill in it with `call`, `formation` and `tags`. So plays save (one IndexedDB record), sync, export, undo and keep version history like any plan, with no new storage code. The Practice tab's plan list leaves that plan out. `ensureBook()` keeps exactly one: two playbooks (two devices edited before syncing, or an import) are merged by play id, and a play changed on both is kept twice ("(other device)"). A team period is a practice drill with `plays: [play ids]`, `playIx` (the one shown) and a copy of that play's drawing, so run practice, print, video and links work unchanged. The copy is refreshed whenever the play's drawing hash (`playSig`) changes. Saved formations are `formations: [{id, name, objects}]` on the playbook plan. The core calls the playbook through three hook lists, `G.hooks.pre` (start of `renderAll`), `G.hooks.drawer` (after the Plans panel draws) and `G.hooks.settings` (after Settings opens). Settings: `practiceTab: 'show'|'hide'`. localStorage `footballPlanner.playbook` marks that a device has opened on the Playbook once.
- **Shared state.** Values that change while the app runs live on one object, `G` in `shared/planner/g.js`, because ES module imports are read-only. `window.plan`, `window.drill` and friends point at it for the console and tests.
- **Storage.** Plans live in IndexedDB (`footballPlanner` database, `kv` store): one record per plan (`plan:<id>`), plus `meta`, `library`, `templates`, and version history (`hist:<id>`). Settings stay in localStorage (`footballPlanner.settings.v1`). Like the other planners, it also reads plans from localStorage (`footballPlanner.v1`) and moves them into IndexedDB.
- **Several windows** stay in step with a per-plan revision number and a `BroadcastChannel`; if two windows edit the same plan, both versions are kept.
- **✨ Describe a drill (AI).** `/shared/planner/ai.js`, shared by every sport. The coach's own API key (Claude, OpenAI or Gemini) is kept in localStorage (`footballPlanner.ai.v1`), never exported, synced or put in links. The page calls the AI company directly with `fetch()`; the prompt is built from the pack's `AI_PACK` (surface size and landmarks), `KIND`, `OBJ_NAMES` and `ROLES`. The model returns compact JSON, and `aiBuildDrill()` validates it, clamps it to the field, links lines to players, snaps line starts and pass targets, and hands it to `normDrill()`. The draft bar (`#aiDraft`) offers Keep, Change…, Try again and Discard (↶ Put back for a change to an existing drill, which is applied in place with `pushUndo()` and a saved copy in `G.aiDraft.orig`). Easier/Harder/Age group are canned change instructions (`aiQuick`). Plan a practice (`aiPlanGo`) makes one planning call (`aiPlanSystem`) and then draws each drill with the normal drill call, three at a time, into a new plan held as a draft (`G.aiPlanDraft`). 📷 Photo shrinks the image on the device (`aiShrink`, 1568 px JPEG) and sends it in the same call as an image block; the prompt asks for a written description in the notes and uses the pack's `AI_PACK.sketch` (how coaches draw this sport). 🎤 uses the Web Speech API where the browser has it. Design and trade-offs: section 8 of the site README.
- **Sync.** The engine is `/shared/gist-sync.js`, which every Center Line Sports app can share. `/shared/planner/sync.js` is the planners' side: what to sync (plans, library, templates), how to apply a merge to the open editor, and Settings → Sync. Data goes to one secret GitHub Gist (`football-planner-sync.json`) through a fine-grained token with only Gists: Read and write. The payload is deflate-raw compressed and encrypted with AES-GCM (Web Crypto) under a random 256-bit sync key that stays on the user's devices, apart from the setup link (`#sync=…`, which the user can paste into Settings → Sync, so it works in an iOS Home Screen app whose storage is separate from Safari's). The merge is three-way per item: each device remembers the hash of every item at its last sync and decides by hashes who changed what, so device clocks don't matter; timestamps only pick the winner when both changed an item, and the other copy is kept as "(other device)". An edit beats a deletion. Deletions are tombstones (pruned after 180 days) kept both in the gist and on each device, so a deletion survives two devices writing at once (gist writes are last-writer-wins). Reads use ETag/If-None-Match, so polling costs a 304; writes happen only when the merged content differs; a pending change is pushed when the app is hidden. Rate limits (403/429 with rate headers) are retried quietly, not reported as a bad token. Settings, roster and version history stay local. The token and sync state live in localStorage (`footballPlanner.sync.v1`).
- **Team and lines.** `/shared/planner/people.js`. The roster stays in settings (localStorage, per device) as `{A:[{id,num,name,pos}],B:[…]}`; positions come from the pack's `TEAM.positions`. This sport has no line sets (`TEAM.lineSets` is null). A practice where attendance was taken is marked `p.att`; the Here column counts those dated today or earlier. "Export all" includes the roster.
- **Parent & player link.** `/shared/planner/parents.js`. The page data is the ticked plans (`p.parents`, synced with the plan, kept until a week after the date), each drill packed as in a drill link (`packDrill`), plus the video link, the team name and color, the coach's message, and (only if turned on) first names and numbers by object index. A snapshot is `#team=` + the same deflate-raw base64url code as plan links. A team page is `#teamg=<gist id>.<key>`: the coach's app writes the payload, AES-GCM encrypted (`gsSeal`), to a second secret gist (`football-team-page.json`) with the Sync token, and updates it quietly after each good sync if its content changed. The key is SHA-256 of the sync key, so every synced device makes the same key and finds the same gist by file name, and the sync key itself never leaves the coach's devices. Families' browsers read the gist with an anonymous `GET /gists/<id>` (GitHub allows that for secret gists, 60 an hour per network) and keep the last copy in localStorage for offline use. Viewing never writes to their plans: **Watch it move** borrows the editor with a plan that isn't saved, and `saveNow()` never records it as the current plan.
- **File format.** Exports are JSON with `app: "FootballPracticePlanner"` and `version: 2`. 
- **Drill links** pack the drill into compressed base64url after `#drill=`, so it never reaches a server. Roster names are left out.
- **CI:** `.github/workflows/football-tests.yml` runs the smoke tests in Chromium and WebKit, on the built file and the modules, on every PR that touches `football/`.

## Tests

Smoke tests drive the real app at iPhone, iPad, and Mac sizes: drawing, animation, saving, export and import, drill links, run mode, library, roster, captions, timing, stations, print layouts, attendance, templates, version history, goalposts, markers, football gear, field styles, opening plans saved in localStorage, pinch zoom, two windows at once, sync between two devices, offline, and video. Set `BROWSER=webkit` to run WebKit locally, and `SOURCE=1` to test the modules instead of the built file.

```
cd football/tests
npm install
npx playwright install chromium
npm test
```

Screenshots and test files go to `football/tests/out/`.
