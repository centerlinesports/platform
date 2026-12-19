# Hockey

**Hockey Practice Planner:** a web app for drawing, saving, and animating hockey practice plans on an NHL rink. Works on Mac, iPad, and iPhone.

- **Open the app:** https://centerlinesports.app/hockey
- **User guide:** [HOW-TO-USE.md](HOW-TO-USE.md)

## Features

- NHL rink drawn to official measurements, with Full, Half, and Zone views for either end, and pinch to zoom
- Six rink styles (Classic, Arena ice, Arena + benches, Arena + detailed benches, Whiteboard, Light gray), chosen by picture, plus a separate print style. The bench styles use your team names and colors.
- Custom center ice: round crest, shield, star badge, or sticks & ribbon with your team name or initials and your own colors (color palette or full color picker), or your own uploaded logo
- Players (F, C, LW, RW, W, D, LD, RD, G) on two team colors with automatic numbering (F1, F2…), optional roster names and jersey numbers, plus coaches, pucks, puck piles, cones, and nets (the ice resurfacer left the toolbar in 2026.12.19.6; drills that already have one still show and animate it)
- Standard line symbols: skate, backward, with puck, pass, board pass, shot, one-timer, rebound, with stop, pivot, or screen ends, plus shaded shooting and passing lanes (drag the ends and a width handle; fade or solid, three strengths), in six colors; per-line start delay and speed for timed routes
- A grouped toolbar (People, Gear, Skating, Pass & shoot, Labels): each group is one button with a menu, and it keeps the last tool you used, so one tap gets it back
- Gear: tires, sticks, and bumpers
- Referee (striped, orange armband) and Linesman (striped, L) markers that can skate along lines and show in 3D
- Text labels on the rink, numbered markers (0–9), a Color tool to repaint any line or object with a tap, and a Transform tool to move, rotate, scale, or change line width, and copy/paste for any item
- Nets facing up, down, left, or right, plus mini nets
- Double-click or double-tap a text box to edit it right on the drawing
- Step-by-step animation with play, pause, single step, speed control, loop, and a 〰 Lines button to hide the lines while it plays. The player who has the puck is highlighted while it plays (Glow, Ring and pass target, Pressure, Spotlight, or Off), and a setting shows all lines, only the current step's lines, or none during playback
- Camera views for playback: flat, long side (TV broadcast angle), short side (from behind the net), or **🧊 3D**: the drill plays on a 3D rink with boards, glass, nets and simple player figures in team colors. Drag to turn, pinch or scroll to zoom, with TV, End (behind the net), Goalie (eye level in the crease) and Top camera buttons; 👁 tap any player to see the drill through their eyes; ✨ highlight styles in 3D (Glow, Ring, Pressure, Spotlight, Off); 🎬 Video records the 3D view (MP4)
- Practice plans made of drills, each with its own minutes and notes, plus a start time that gives each drill its clock time
- **Run practice** mode for the bench: drill countdown with an alarm, next drill, notes, attendance and groups, station rotation timer, and the screen kept awake
- **Stations:** split the ice into 2–4 labeled stations with rotations
- **Step captions** shown during playback and on snapshots, prints, and video
- **Plan templates** (built-in outlines and your own) and **version history** for each plan
- Three print layouts: full plan, one-page practice sheet, and large-type bench card
- **Drill library** with tags, search, and run history, to reuse drills in any plan
- **Share a drill by link** (no file needed), and open links other coaches send
- **Video** of a drill's animation (MP4) to send to players
- **Sync between devices** through a secret GitHub Gist, encrypted on the device, with both versions kept when two devices edit the same plan
- Automatic saving, undo/redo (kept per drill), and export/import to move plans between devices, with a reminder to back up and a clear choice when an imported plan is already on the device
- **Works offline** after the first visit, and shows an Update ready popup (Update now / Not now) when a new version is posted
- The app version shows at the right end of the animation bar where there is room (Mac, iPad held sideways) and in Settings → Data & sync; tap it for What's new (the list is `CHANGES` in `/shared/planner/menu.js`, shared by every sport)
- Print or save a PDF of the whole plan
- Tidy top bar: **⚙︎ Settings** button (Mac and iPad), and a short **⋯** menu whose groups (AI tools, Download & print, Share a drill, Backup & import, Help) open beside it on a Mac or in place on iPhone
- **Settings in six tabs:** Teams, Look (rink style, rink direction, Plans panel, center logo), Playback, Data & sync, AI key, Lock
- **Plans panel sections** fold up (remembered per device), plan actions in a ⋯ menu, drag ⋮⋮ to reorder drills, minutes − / ＋
- **Hide the Plans panel** on wide screens with the sidebar button or ⌘\\ for a bigger rink, or set it to auto-hide and slide out from the left edge
- **✨ Describe a drill (AI, optional):** type or say a drill in plain words and AI draws the players, lines, passes, steps and captions on the rink as a draft to Keep, Change, Try again or Discard. Uses the coach's own Claude, ChatGPT (OpenAI) or Gemini key, set up in Settings → ✨ AI with 🔑 Get a key and 📋 Paste key
- **✨ More AI tools (optional, same key):** ✨ Change any drill by saying how, with one-tap − Easier, ＋ Harder and Age group (U8 to adults), and ↶ Put back; ✨ Plan a practice from a description ("60 min, U12, breakouts") into a new plan with every drill drawn; 📷 Photo of a whiteboard sketch or a screenshot of a drill turns into an animated drill with what it does written in the notes
- Snapshot bar: download the drill as a PNG or PDF page with the Center Line Sports logo (at any animation step), or erase the drawing
- Center Line Sports intro screen
- Optional password lock that opens the app in view-only mode
- **💬 Ask a question:** a help chat that answers from the How to use guide, on the device (no internet once opened, no AI service, nothing sent anywhere). **?** in the top bar on Mac and iPad, ⋯ → Ask a question on iPhone, or the **?** key

## Install on iPhone / iPad

Open the app link in Safari, tap **Share → Add to Home Screen**. It appears as **Hockey Plans** with a rink-whiteboard icon. After the first visit it opens without internet, which helps at rinks with poor signal.

If you added it before the new icon, delete the old icon and add it again to see the new one. Your plans are kept.

## Files

| File | Purpose |
|---|---|
| `index.html` | Short link: sends `centerlinesports.app/hockey/` to `hockey.html` (keeps any `?` or `#drill=` part) |
| `hockey.html` | The whole app in one file, built from the shared planner core and `src/` (don't edit it by hand) |
| `src/` | The hockey pack: `app.html` (page and styles), `sport.js` (rink size, words, lines, roles, gear), `markup.js` (drawing the rink), `ui.js` (nets, resurfacer, rink and center ice pickers, logo), `samples.js` (sample plan, templates, tags), `main.js` (module order, startup, intro screen). The rest of the app is `/shared/planner/` |
| `build.mjs` | Builds `hockey.html` from `/shared/planner/` and `src/`, and `how-to.html` from `HOW-TO-USE.md` (`node hockey/build.mjs`) |
| `howto.mjs` | Small Markdown-to-HTML converter used for `how-to.html` (no dependencies) |
| `how-to.html` | The full guide as a web page; **⋯ → How to use** opens it in a new tab, and **💬 Ask a question** (the help chat, `shared/planner/ask.js`) searches it to answer questions. Built, don't edit |
| `sw.js` | Service worker: keeps a copy of the app (and three.js for the 3D view, from `/shared/vendor/three/`) for offline use and spots new versions |
| `manifest.webmanifest` | App name, icons, and colors for installing to the Home Screen |
| `tests/` | Playwright smoke tests (see below) |
| `HOW-TO-USE.md` | User guide: features, animation, rink styles, center ice, printing, and more (edit this; `how-to.html` is built from it) |
| `apple-touch-icon.png` | Home Screen icon (180 × 180) |
| `icon.png` | App icon with rounded corners (512 × 512) |

## How it works (technical)

- **Source in modules, shipped as one file.** The code is ES modules: the planner core every sport shares in `/shared/planner/`, and the hockey pack in `src/`. `build.mjs` (Node, no dependencies) calls `buildPlanner()` in `/shared/planner/build.mjs`, which joins them in the order `main.js` imports them, drops the `import`/`export` lines and inlines them into `hockey.html`. The shipped app stays one file, so it works offline, on GitHub Pages, and when opened straight from a folder. The rink is SVG in a 200 × 85 ft coordinate space.
- **Shared core plus a hockey pack.** Hockey and soccer run the same core (editor, animation, storage, run mode, library, links, video, printing, settings, sync). `src/` holds only what is hockey: rink size, views, words and line names (`sport.js`; a `KIND` with `still:true`, the Lane, moves nothing when animated and keeps only its two ends, `wide:true` adds the width handle (`line.width`) and the Shade options (`line.solid`, `line.op`), and `bend:true` gets a bent toolbar icon), the rink styles, nets, resurfacer, gear and center ice (`markup.js`, `ui.js`), and the sample plan, templates and tags (`samples.js`). A fix in the core reaches both apps; see `/shared/README.md` for how a pack plugs in.
- **Editing.** Change files in `src/` or `/shared/planner/`, then run `node hockey/build.mjs` (and `node soccer/build.mjs` after a core change) and commit the results. To try the modules without building, serve the repo (for example `python3 -m http.server` in the repo folder) and open `/hockey/src/app.html` (browsers won't load modules from a `file://` page). Its import map sends the core's `sport/...` imports to `src/`. CI fails if `hockey.html` doesn't match the source.
- **Modules.** Core (`/shared/planner/`): `constants` (tables, storage names), `util`, `data` (plan/drill shapes), `storage` (IndexedDB), `state` (DOM handles, undo), `geometry`, `draw` (whole-drill SVG, icons), `render`, `edit`, `input` (pointer and pinch), `anim`, `files` (import/export, print), `video`, `run`, `people` (roster, attendance), `history` (versions, templates), `library`, `share`, `menu` (⋯ menu, Update ready popup, What's new), `ai` (✨ Describe a drill), `sync` (the planners' side of `/shared/gist-sync.js`), `ask` (💬 Ask a question, the planners' side of `/shared/help-chat.js`), `actions`, `boot` (startup). `view3d` (🧊 3D view, loaded by packs that opt in). Hockey pack (`src/`): `sport`, `markup`, `ui`, `samples`, `main`. Values that change while the app runs (current plan, drill, tool, selection…) live on one shared object, `G` in `g.js`, because ES module imports are read-only. `window.plan`, `window.drill` and friends point at it for the console and tests.
- **Storage.** Plans live in IndexedDB (`hockeyPlanner` database, `kv` store): one record per plan (`plan:<id>`), plus `meta` and `library`. Each save writes only the plans whose JSON changed. Settings and the roster stay in localStorage. Older versions kept everything in one localStorage key (`hockeyPlanner.v1`); the app moves it into IndexedDB on first start and leaves the old key untouched as a fallback copy. If IndexedDB is not available, the app falls back to localStorage.
- **Several windows.** Every plan record carries a revision number. A write checks the stored revision inside the same transaction; if another window saved the plan first, both versions are kept. Windows tell each other about saves with a `BroadcastChannel`, so an open window refreshes instead of overwriting.
- **✨ Describe a drill (AI).** `/shared/planner/ai.js`, shared by every sport. The coach's own API key (Claude, OpenAI or Gemini) is kept in localStorage (`hockeyPlanner.ai.v1`), never exported, synced or put in links. The page calls the AI company directly with `fetch()`; the prompt is built from the pack's `AI_PACK` (surface size and landmarks), `KIND`, `OBJ_NAMES` and `ROLES`. The model returns compact JSON, and `aiBuildDrill()` validates it, clamps it to the rink, links lines to players, snaps line starts and pass targets, and hands it to `normDrill()`. The draft bar (`#aiDraft`) offers Keep, Change…, Try again and Discard (↶ Put back for a change to an existing drill, which is applied in place with `pushUndo()` and a saved copy in `G.aiDraft.orig`). Easier/Harder/Age group are canned change instructions (`aiQuick`). Plan a practice (`aiPlanGo`) makes one planning call (`aiPlanSystem`) and then draws each drill with the normal drill call, three at a time, into a new plan held as a draft (`G.aiPlanDraft`). 📷 Photo shrinks the image on the device (`aiShrink`, 1568 px JPEG) and sends it in the same call as an image block; the prompt asks for a written description in the notes and uses the pack's `AI_PACK.sketch` (how coaches draw this sport). 🎤 uses the Web Speech API where the browser has it. Design and trade-offs: section 8 of the site README.
- **Sync.** The engine is `/shared/gist-sync.js`, which every Center Line Sports app can share. `/shared/planner/sync.js` is the planners' side: what to sync (plans, library, templates), how to apply a merge to the open editor, and Settings → Sync. Data goes to one secret GitHub Gist (`hockey-planner-sync.json`) through a fine-grained token with only Gists: Read and write. The payload is deflate-raw compressed and encrypted with AES-GCM (Web Crypto) under a random 256-bit sync key that stays on the user's devices, apart from the setup link (`#sync=…`, which the user can paste into Settings → Sync, so it works in an iOS Home Screen app whose storage is separate from Safari's). The merge is three-way per item: each device remembers the hash of every item at its last sync and decides by hashes who changed what, so device clocks don't matter; timestamps only pick the winner when both changed an item, and the other copy is kept as "(other device)". An edit beats a deletion. Deletions are tombstones (pruned after 180 days) kept both in the gist and on each device, so a deletion survives two devices writing at once (gist writes are last-writer-wins). Reads use ETag/If-None-Match, so polling costs a 304; writes happen only when the merged content differs; a pending change is pushed when the app is hidden. Rate limits (403/429 with rate headers) are retried quietly, not reported as a bad token. Settings, roster and version history stay local. The token and sync state live in localStorage (`hockeyPlanner.sync.v1`).
- **Keeping data.** The app asks for persistent storage (`navigator.storage.persist()`) and reminds you to export a backup after 14 days. Settings → Data & sync shows the status.
- **Offline and updates.** `sw.js` serves the cached app at once and checks the network in the background. When `hockey.html` changes, it stores the new copy and the page shows an **Update ready** popup (`renderUpdate()` in `shared/planner/menu.js`, hidden by CSS while a practice runs). **Update now** saves, sets a sessionStorage flag and reloads, and the reloaded page toasts the new version; **Not now** hides it for this session, since the next open already loads the new copy. Only a change to `hockey.html` counts as a new version: other cached pages (`how-to.html`, `index.html`) update quietly, and an app update re-fetches them too, so opening the guide right after updating never brings the popup back.
- **File format.** Exports are JSON with `version: 2` (plans, plus library and roster in "Export all"). Import reads version 1 files too, and warns about files from a newer version.
- **Drill links.** The drill is packed into short JSON, compressed with `CompressionStream('deflate-raw')`, and base64url-encoded after `#drill=` in the address, so it never reaches a server. Roster names are left out.
- **🧊 3D view.** `/shared/planner/view3d.js` draws the drill with [three.js](https://threejs.org) (WebGL). three.js is not inlined: `/shared/vendor/three/three.min.js` (r187, a minified subset, about 147 KB gzipped; how it was made is in the README beside it) is loaded with `import()` the first time a coach taps **3D**, and `sw.js` precaches it, so the app stays one file, opens as fast as before, and 3D works offline. Nothing new is computed for 3D: the animation fills `G.frame` exactly as for the flat view (`anim.js`), and each animation frame the module moves the 3D figures to those positions, turns each one toward its direction of travel (reversed for Backward lines), swings the legs, lifts shot pucks, and shows the puck-carrier ring from `G.frame.hl`. The ice is the flat drawing itself: `rinkMarkup()` + stations + the current lines layer + text and numbers, rendered to a canvas and used as the ice texture, so rink styles, center ice and the Lines setting carry over; it is redrawn only when the rink or the lines layer changes (MutationObserver). Rink shape, boards, glass and net sizes come from `SCENE3D` in `src/sport.js`. The figures are plain three.js shapes (no model files). The camera is a small orbit control (target, distance, two angles) with presets and eased moves. It renders only when something changed, and stops when another camera view, Run practice or a hidden tab takes over. Editing stays in Flat (the 3D canvas covers the board). **👁 Player's eye:** a tap (pointer up within 8 px and 450 ms of down, one pointer) projects each figure's waist and head to the screen and picks the nearest within 38 px; the camera then sits at that figure's eye height (72° FOV instead of 40°) and looks along its eased heading (the same heading the figure turns to), plus a drag offset (`V3.povYaw`/`povPitch`); the figure itself is hidden. **✨ Highlights** read `G.settings.hlStyle` (`off`/`glow`/`ring`/`pressure`/`focus`; unset falls back to `hlPuck`) and are rebuilt each frame in one `V3.hlG` group from `G.frame.hl` (carriers), the pass receivers (this step's pass, else next step's) and the nearest defender within 40 units: flat rings, arcs and dashed lanes on the ice (`RingGeometry`/`PlaneGeometry` with shared cached geometries and materials), and for Spotlight two `SpotLight`s with the hemisphere and sun lights dimmed. **🎬 3D video:** `ACT.video` is wrapped; in 3D it drives `G.A` from the wall clock with the same holds and gaps as the flat video, raises the renderer's pixel ratio so the frame is 1280 px wide (720 in portrait), and after each `render()` copies the WebGL canvas into a 2D canvas with the title bar and captions, recorded by `MediaRecorder` (`videoMime()` prefers MP4/H.264). The 3D button is `data-v="3d"` in `#camSeg`; `ACT.cam` is wrapped so the core needs no other change.
- **Video.** Each frame is drawn to a canvas (the rink and lines are drawn once per step) and recorded with `MediaRecorder`: MP4 (H.264) in Safari and recent Chrome, WebM in browsers that can't record MP4.
- **Run mode** uses the Screen Wake Lock API where the browser has it.
- **Version history** lives in IndexedDB records `hist:<planId>`: a snapshot is added in the same transaction as a plan write, at most every 10 minutes (or on demand), skipping identical content, capped at 30.
- **Templates** live in the `templates` record; built-in outlines are in the code.
- **CI:** `.github/workflows/hockey-tests.yml` runs the smoke tests in Chromium and WebKit on every PR that touches `hockey/` or `shared/`.

## Tests

Smoke tests drive the real app at iPhone, iPad, and Mac sizes: drawing, animation, the 3D view, saving, export and import, drill links, run mode, library, roster, captions, timing, stations, print layouts, attendance, templates, version history, pinch zoom, two windows at once, sync between two devices, offline, and video. GitHub Actions runs them in Chromium and WebKit (Safari's engine) on every pull request, against both the built `hockey.html` and the modules in `src/`. Set `BROWSER=webkit` to run WebKit locally, and `SOURCE=1` to test the modules instead of the built file.

```
cd hockey/tests
npm install
npx playwright install chromium
npm test
```

Screenshots and test files go to `hockey/tests/out/`.
