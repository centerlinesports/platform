# Shared code

Code that more than one Center Line Sports app uses.

---

## Contents

- [planner/: the practice planner core](#planner-the-practice-planner-core)
- [vendor/three/: three.js for the 3D view](#vendorthree-threejs-for-the-3d-view)
- [gist-sync.js: sync between devices](#gist-syncjs-sync-between-devices)
- [help-chat.js: 💬 Ask a question](#help-chatjs--ask-a-question)
- [install-guide.js: 📲 Add to Home Screen](#install-guidejs--add-to-home-screen)
- [apps-home.js: ⌂ Apps / ⌂ Home button](#apps-homejs--apps---home-button)

---

## planner/: the practice planner core

Every practice planner (hockey, soccer, football, basketball, lacrosse, volleyball and
baseball) is this one core plus a small **sport pack**.
Fix or add something here once and every sport gets it.

| Core (`shared/planner/`) | Sport pack (`<sport>/src/`) |
|---|---|
| Drill editor, tools, undo, copy/paste, transform | `sport.js`: id, words (rink/field, puck/ball), line names and speeds, roles, colors, views, object names, gear, default settings |
| Animation, video, snapshots, print and PDF | `markup.js`: drawing the rink or field, players, gear, nets or goals, line styles |
| Plan list, drills, library, templates, version history | `ui.js`: sport-only controls (nets, resurfacer, goals), style and center pickers, logo, first help lines |
| Storage (IndexedDB), several windows, export/import, drill links | `samples.js`: sample plan, built-in templates, library tags |
| Run practice, roster, lines, attendance, parent links, settings, lock, sync | `app.html` (page, styles, colors), `main.js` (module order, startup), `dev.js` |
| Optional: `playbook.js` (Playbook tab, plays, formations, flip, add to practice, wristband and call sheet print) | `samples.js` exports `PLAYBOOK`, and `main.js`/`dev.js` import `playbook.js` after `actions.js` (football, hockey, basketball, lacrosse, volleyball and baseball do; soccer has no Playbook). `PLAYBOOK.first:false` keeps Plans as the first tab (hockey, basketball, lacrosse, volleyball and baseball; football opens on the Playbook); optional `sides` relabels the ＋ Play groups, `packFilters` sets the 📚 Play pack filter chips (football's defaults if unset; lacrosse, volleyball and baseball set their own) and `sheetHint` the call-sheet example tags |

**How the two meet.** Core modules import the pack as `sport/<file>.js`. In the
unbuilt source, `<sport>/src/app.html` has an import map (`"sport/": "./"`) that
points those imports at its own folder. The pack imports the core by relative path
(`../../shared/planner/...`). `buildPlanner()` in `planner/build.mjs` joins the core
and the pack, in the order the pack's `main.js` imports them, into one
`<sport>.html` with no imports, so the shipped app still works offline and from
`file://`. Each `<sport>/build.mjs` is a three-line call to it.

**The pack contract.** A pack must export the names the core imports from
`sport/...`; for example `SPORT`, `TERM`, `KIND`, `VIEWS`, `PLACE_TOOLS`, `TOOL_GROUPS`,
`SNAP_TYPES`, `AI_PACK`, `TEAM` (sport.js: roster positions and line sets, or `lineSets:null`), `rinkMarkup`, `objMarkup`, `lineMarkup`, `TH`,
`SURFACE_STYLES` (markup.js), `toolCtxH`, `objCtxTopH`, `objCtxEndH`, `placeObj`,
`PACK_ACT`, `migrateSettings`, `HELP_TOP`, `logoSVG` (ui.js) and `samplePlan`,
`BUILTIN_TPL`, `TAG_PRESETS` (samples.js). Copy `hockey/src/`, `soccer/src/`, `football/src/`, `basketball/src/`, `lacrosse/src/`, `volleyball/src/` or `baseball/src/`
as the starting point for a new sport. `TOOL_GROUPS` lists the toolbar's groups
(`{id,label,tools:[PLACE_TOOLS ids and KIND keys]}`); each becomes one button with a
flyout menu that remembers the last tool used (localStorage `<id>Planner.toolLast`). A tool
no group lists gets its own button, and a group of one is a plain button. `SPORT.since` (optional) hides What's new entries older than the sport's first release. `SPORT.viewNames` (optional, `{full, half, zone}`) renames the views in the drill library and the exchange (baseball: Full field, Infield, Plate), and `SPORT.noFlip` hides the Playbook's Flip button for a sport whose plays can't be mirrored (baseball's diamond). `SPORT.drillKeys` (optional, `{key: [allowed values]}`) names extra drill properties the core carries with a drill: undo, share links and the exchange (packed as `x`, cleaned by `cleanPacked`), linked team periods and saved formations (football: `fieldSize: ['eight','flag']`). `G.initBlank(d)` (optional, set by the pack) sets up a drill the coach starts from scratch (＋ Drill, a blank ＋ Play, the tour), through `blankDrill()` in `data.js`; a built-in formation may carry `drill: {…}` keys for plays started from it. A field style from `TH()` may set `live:true` when its drawing depends on where things are (football's Coach depth grid); the core then redraws the field on every refresh. `SPORT.id` names the saved data
(`<id>Planner` in IndexedDB and localStorage), so it never changes once a sport ships.
Each `KIND` entry is `{label, speed}`; add `move:true` for a line that moves a player like `skate`, `back` and `carry` do (football's Block and Motion, lacrosse's Ground ball and Pick), `ball:true` for a line that moves the player and carries the ball like `carry` (lacrosse's Dodge; `isCarry()` in constants.js), `still:true` for a marking that moves
nothing when animated and keeps only its two ends (hockey's Lane), `wide:true` for
a width handle and Fade/Solid shading (also the Lane), and `bend:true` for a two-part line whose
toolbar and legend icon should bend (One-timer, Rebound). A kind without `move` moves the ball (basketball's Handoff, beside Pass and Shot).

**Help chat (`planner/ask.js`).** ⋯ → 💬 Ask a question (and **?** in the top
bar on screens 600px and wider, or the **?** key) opens the shared help chat,
`help-chat.js` (below), in a modal, with planner words added to its synonyms.
It also passes `askAI` as `cfg.ai`, which turns on the **✨ AI answers** switch at every
level: the call goes through `ai.js` `aiCall` with `aiHelpKey` (the coach's key, or the
🟣 Claude app relay, which for questions is allowed below Pro too), and `askContext()`
adds the level (and which features it hides), the screen, the open plan and drill, and the
device. The switch is kept in localStorage (`<db>.askai.v1`); it starts on when a key is
saved. With no AI set up, the chat offers 🟣 Use my Claude app or 📋 Paste an AI key inline.

**✨ Describe a drill (`planner/ai.js`).** The optional AI drill builder: the coach's own
Claude, OpenAI or Gemini key (Settings → ✨ AI, kept only in localStorage), a prompt built from
the pack, a direct `fetch()` to the AI company, and `aiBuildDrill()`, which turns the model's
JSON into a checked, normal drill. Each pack exports `AI_PACK` from `sport.js`:
`{w, h, unit, guide}`, the surface size in drill units and a plain-English description of the
landmarks (lines, nets/goals, faceoff dots, corners) with their coordinates, plus an optional
`sketch` line (how coaches draw that sport, for 📷 Photo) and optional `examples` (`{drill, change, plan}`: worked JSON examples in this sport's words, used instead of hockey's; lacrosse and baseball have them) and optional `views` (how the full, half and zone views are described to the AI; baseball's half view is the infield). A new sport needs only that. The same
module also does ✨ Change this drill (with Easier, Harder, Age group), ✨ Plan a practice and 📷 Photo. The design and trade-offs are in section 8 of the private docs `README.md` (centerlinesports/docs-private).

**📅 Plan a season (`planner/season.js`).** AI plans 6 to 20 practices at once (no drill repeats), as normal plans tagged `p.season`, drawn on demand (`d.todo` holds an undrawn drill's setup), with ✨ Re-plan the rest using practice reviews (`G.review` or `plan.review`). Every pack imports it right after `actions.js`. Its actions start with `ai`, so 🟢 Rookie hides it with the other AI tools.

**☰ Plans panel (`planner/sidebar.js`).** One screen at a time: `plans` › `plan` › `drill`, and in the Playbook the play list (`plans`) › one play (`drill`). `#drawer[data-scr]` holds the screen and CSS shows its section, so every other module keeps filling its own box (`#planList`, `#drillList`, `#capBox`, `#stnBox`, `#teamBox`…) without knowing which screen is up. `sideGo(scr)` moves, `sideScreen()` asks, `G.sideUp()` goes back one (also Android's Back, `back.js`), and `sbAfter` lists the actions that end on another screen (a new drill opens its screen, a deleted plan goes to All plans). The markup is the same `<aside id="drawer">` in each pack's `app.html`. `G.planCal()` draws the 📅 calendar from the same plans as the list; the List / Calendar choice is `settings.plansView`, per device. Nothing is saved with a plan. Import it last, after `level.js` (hockey: after `officials.js`). Shared test: `planner/tests/side-panel.mjs`.

**▶️ Settings → Playback sections (`planner/menu.js`).** Each section is one line, closed at first, with its current choice on it. `foldH(id, name, html, feat)` draws one (a native `<details>`), `foldVal[id]` returns the text on its line, and `foldSync()` writes the lines again after a change; `sound.js` and `voice.js` add their own from `G.hooks.settings`. Sections left open are kept in `foldOpen` until a reload. Test: `planner/tests/playback-folds.mjs`, run by every sport. Pickers in `.mgrid` have `contain:paint`, because Safari counts a picker's longest choice as page width and Settings scrolled sideways.

**🔎 Long Plans list (`planner/planlist.js`).** Past `PL_LONG` (10) rows, `renderPlanList` hands over to `G.longPlans`: search, Upcoming, ★ Starred (`p.star`), Seasons, No date and Past practices by month. Every pack imports it right after `season.js`. A pack narrows the list with `G.planShow(p)` (hockey: the officials' page). Its test, `planner/tests/long-list.mjs`, runs in every sport's smoke test.

**🧊 3D view (`planner/view3d.js`).** Plays the drill on a 3D surface with three.js, which is
loaded on demand from `vendor/three/three.min.js` (see the README there). It reads the animation
frame the core already computes (`G.frame`) and uses the flat drawing as the ice or grass texture.
A pack opts in with three things: `import '../../shared/planner/view3d.js'` after `actions.js` in
`main.js`, a `data-v="3d"` button in `#camSeg` in `app.html`, and `SCENE3D` in `sport.js` (surface
size, corner radius, boards and glass height, goal size and where the goals stand), plus the
three.js file (and `vendor/models/athlete.glb`) in its `sw.js` list, and imports `rig3d.js` after `view3d.js` (the realistic players, their motion and the arena). Inside the 3D view: camera presets, 👁 a player's
eyes (tap a figure), ✨ highlight styles from `G.settings.hlStyle`, and 🎬 Video (it wraps `ACT.video`
and records the 3D canvas while 3D is open).

**🧍 Lifelike players for any sport (`planner/athlete3d.js`).** Football, basketball, soccer, lacrosse, volleyball and baseball use it. It loads a rigged
model (`vendor/models/athlete-<sport>.glb`), clones it per player, paints the uniform on a canvas texture
(`planner/uniform3d.js`: arched team name, numbers, last name, team colors, face) and poses the bones. Materials
are cached by uniform, so two players share one unless their number or face differs. A pack imports
`quality3d.js`, `uniform3d.js`, `game3d.js` and `athlete3d.js` in its `main.js` and gives `SCENE3D`:
`looks` (`['lifelike','simple']`; soccer and lacrosse add `'real'`, human bodies from `vendor/models/human/`, in their own `src/human3d.js`, and lacrosse adds `'plus'`, Lifelike with cloth folds), `load` (fetches the model; if that fails the pack falls back to Simple), `figure(o)`
(returns `v3AthFigure(o, spec)`), and optionally `face(o)` (which way a player starts) and `backward(track)`.
The `spec` holds the sport's own parts: `paint` (texture), `parts` (colors, gear on or off, body shape), `pose`
(the same pose function the Simple figures use) and `life` (hands on the ball through `v3AthReach`, a two-bone
inverse-kinematics reach). `quality3d.js` is the ⚙︎ Quality setting for every 3D sport.

**🟢 Rookie / 🔵 Coach / 🟣 Pro (`planner/level.js`).** How much of the app shows, per device (`G.settings.level`, plus
`showAll` for ⋯ → 👁 Show everything). A display setting only: nothing is locked or removed from saved data. `FEATURES` lists each
feature's lowest level and the CSS selectors of its buttons and sections; `applyLevel()` puts `data-level` on `<body>` and one
generated style sheet hides them. A pack opts in by importing it after `actions.js` (and after `view3d.js`/`playbook.js`), and can
list Pro-only toolbar tools in `SPORT.proTools`. Settings markup tags sections with `data-feat="roster|hl|looks"`. When you add a
feature, add its selectors to `FEATURES` (Coach or Pro) so Rookie stays short. A sport whose Playbook is not its main tab
(`PLAYBOOK.first:false`) lets Rookie hide the Playbook tabs.

**📖 How it works (`planner/guides.js`).** Picture guides for coaches in one window with tabs: sending a practice (link, team page, PDF, video), where plans live and backups, Sync, no signal at practice, AI choices, and what parents see. Inline SVG and text only, so it works offline; buttons on each card run the feature's own action. Opened by ACT `guide` (`data-v` = page id) and `sendHelp`; `sendHelpLink()` puts "How does sending work?" in the Share plan and Parent & player windows. Every pack imports it right after `menu.js` (before `share.js`/`actions.js` use it at load).

**🌐 Drill exchange (`planner/exchange.js`).** Coaches copy drills others shared and share their own, no account. The list is `/exchange/<sport>.json`; sharing posts to the list's `api`, a Cloudflare Worker (`/workers/drill-exchange/`) that commits to the repo. A pack opts in by importing it after `actions.js` in `main.js` (hockey, basketball and volleyball today; lacrosse and baseball have their list file and Worker entry but don't import it yet; soccer and football are in the Worker's `SPORTS` but have no list file or import yet), adding `exchange/<sport>.json` and its sport to the Worker's `SPORTS`. `planner/drillclean.js` cleans every drill from a link or the exchange before it is drawn; every pack imports it before `share.js`.

**🛟 Safety & terms (`planner/safety.js`).** Import it after `level.js` (every sport does). It sets `G.safetyOn`, which adds the row to the ⋯ menu and the line in Settings → Data; `SAFETY_ORGS` holds the governing bodies named for each sport, and a page with `G.officialPage` gets the officials wording.

**🎓 Tour, 🏟 bench mode, 📊 usage counts (`planner/tour.js`, `planner/bench.js`, `planner/stats.js`).** Opt-in like the others: import `tour.js` and `bench.js` after `actions.js`, and `stats.js` after `level.js` (every sport does). The tour lights up the `TOOL_GROUPS` group holding the `player` tool and the one holding the `pass` line, so a new sport needs both. Bench mode needs nothing from the pack. Usage counts send one GoatCounter image request per app open and per feature (the `STATS_TRACK` list of `ACT` names) in a visit, to `centerlinesports.goatcounter.com` (`GOATCOUNTER_CODE`); the site-wide off switch is localStorage `centerlineStats` = `off`, set from the Privacy page. Automatic backups live in `menu.js` (`backupDays()`, `autoBackup()`).

**Sideways scroll lines (`planner/menu.js`, `chromeCss`).** The toolbar (`.bar`), `#snapBar`, `#animBar` and the Playbook tag chips (`.pbchips`) scroll sideways with their scroll bar hidden. Under `@media (hover:hover) and (pointer:fine)` (a mouse or trackpad) `chromeCss` turns a thin gray `::-webkit-scrollbar` back on (always visible, even with macOS overlay scroll bars), with `scrollbar-width:thin` for Firefox. Selectors are `body :is(...)` so they outrank the older `scrollbar-width:none` rules whatever loads last. Touch screens keep the hidden bar. A new sideways row gets the line by joining that `:is()` list.

**＋ New plan as sections (`planner/planpick.js`).** `openPlanPick({key,sections,note,blank,at})` opens the window: titles that fold, a card with a color bar for each group, one row per plan (`settings.planFold[key]` remembers which). It knows nothing about a sport; the page passes its sections. The coach planners use it (`openNewPlan` in `history.js`: `NP_CARDS` maps a starter practice's `age` to its card and color; an age it doesn't know goes under More) and so does Hockey Officiating (`hockey/src/offpick.js`). To use it elsewhere, `main.js` imports it after `actions.js`.

**📱 Phone landscape (`planner/landscape.js`).** Import it after `bench.js` (every sport does). On a phone held sideways (`LAND_MQ` in `util.js`: landscape and at most 500px tall) it lays the planner out rink first: `#mainCol` becomes a grid with `#tools` as a two-across rail beside `#stage`, `#ctx` floats over the stage only when something is selected, `#snapBar` hides (menu.js lists Erase drawing under Download & print then), and ⤢ `#lsFocus` toggles `body.lsFocus` to hide the header and rail. `renderFly` opens tool flyouts beside the rail. A new bar inside `#mainCol` must get a `grid-row` there, or it lands in the next free row.

**📝 Practice review (`planner/review.js`).** After Run practice → Finish 🏁 (run.js calls `G.onFinish`), or from the plan ⋯ menu (`G.reviewMenuH`), the coach rates the practice and each drill. Saved as `plan.review` = `{at, edited, overall: great|ok|rough|'', drills: {[drillId]: {r: up|down|'', lvl: easy|hard|''}}, note, next}` (normalised by `normReview` in data.js; `dupPlan` drops it; share links never carry it). 👍/👎 also count on library entries (`up`, `down`, `rated` in `normLib`). `reviewNext()` makes the next plan without AI; ✨ Plan a practice shows a "Use my review" box (`G.reviewChipH`) and appends `G.reviewPrompt()` to the plan request. Other modules read reviews through `G.review.text(plan)` (also `G.reviewText`), `G.review.plans(n)` and `G.review.bad()` (drill names last rated 👎). A pack opts in by importing it after `bench.js` (every sport does).

**🔊 Drill sounds (`planner/sound.js`).** Whistles, passes, shots, saves and skates while a drill plays, made in code with the Web Audio API (no audio files). Off until the coach taps 🔇 Sound, which the module adds to the play bar. It follows the animation through `G.hooks.frame` (called by `anim.js` after each frame), holds step 1 back for the whistle through `G.hooks.lead`, and adds an audio track to 🎬 videos through `G.hooks.videoAudio`. A pack opts in by importing it after `actions.js` (before `level.js`) in `main.js` and `dev.js`; every sport does. Sounds come from `SOUND_PACKS[SPORT.id]` in the module: for each line kind, the sound at its start (`0`), end (`1`), bend (`mid`), a repeating touch (`every`) or skating strides (`stride`); a name starting with `@` is picked from the drill (`sndPick`). `turn` is a squeak on a sharp turn, and `SND_MORE[SPORT.id]` adds sounds that take a whole step to tell (a tackle, a block, safe or out). Words the device speaks (`SND_SAY`: football's hut, baseball's umpire) are never in videos, and a mid-drill call is left out while 🗣 Read aloud is talking. Indoor sounds go through `sndGym`, one shared echo. The shared test is `planner/tests/drill-sounds.mjs`. A sport with no entry uses `generic`. `demo` lists the Settings sound board. 🟣 Pro can set a line's own sound (`line.snd`), shown through `G.hooks.lineCtx`, which any module can use to add controls for a selected line.

**A pack's own lists.** A pack can keep more than plans on the device and still have them in backups and sync, as hockey does for its officials' answers and game log (`ofKeep` in `hockey/src/offprog.js`). `syncAdd(col, get, set)` in `planner/sync.js` adds a collection to the encrypted sync file (call it while the modules load, before `boot`). `G.hooks.backup` functions get the full-backup object to add to, `G.hooks.restore` functions get an imported file and return a few words for the message, and `G.hooks.edited` functions return when the list last changed, for the backup reminder. A device on an older version leaves the extra list out of the sync file; the next up-to-date device puts it back.

**🎲 Vary (`planner/vary.js`).** Lets a line a player moves along change a little on each run. The line saves `l.vary` (`'sub'` or `'lots'`) and, once a look is kept, `l.seed`; its points never change. `anim.js` asks `G.hooks.vary(l)` for each line's geometry and speed factor while it builds the timeline, and calls `G.hooks.newRun` when a run starts from the top (Play after the end, a ⟲ Loop lap, ⏭ past the last step) so the next run gets new paths. The path is the drawn curve pushed sideways along its normal by a sum of three sine terms that are zero at both ends, so the start and end never move. Controls are in the line's ⋯ More (`G.hooks.lineCtx`); the selected line's widest and narrowest bends are drawn through `G.hooks.ui`. Every planner imports it after `actions.js` (before `level.js`).

**🗣 Read aloud (`planner/voice.js`).** The device's own voice (Web Speech API `speechSynthesis`: offline, no key) reads the drill's name and `notes` when ▶︎ Play starts, then `captions[step]` as each step starts. Every sport imports it before `level.js`. It listens on `G.hooks.frame` after `sound.js`, so its first words are spoken inside the Play tap (iOS speaks only from a tap) and queue after the whistle or football's "Set… hut!". `anim.js` calls `G.hooks.stop('pause'|'reset')` from `animPause` and `animReset`, which pauses, resumes or cancels speech. Long notes are split into ~220-character pieces (Safari and Chrome can cut a long utterance short). ♀ / ♂ voice type is guessed from the voice's name (`voSex`), since the API has no gender. Only the voices in `VO_PICKS` are offered (Kurt's picks, 2026-12-22: Samantha, Karen, Moira, Tessa, Google UK English Female, Google US English; Daniel, Reed, Google UK English Male), matched by name and using the Enhanced or Premium copy when the device has one. Google voices are Chrome-only and online (`localService:false`); when `navigator.onLine` is false, the first offline voice of the same sex reads instead. If a device has no picked voice of one sex, its two best English voices of that sex are offered instead. Setting `voiceSay` (`VO_SAY`: label, labels, num, name, labelName, numName): `voPlayers()` swaps each drawn label with a digit (F1, D2) in the notes and captions for that player's roster number and/or first name (`rosterOf`, `innerLabel` from `state.js`), leaving labels two players share and players with no roster data as written. `/tools/voices/` is a stand-alone page that plays every voice on a device and copies the coach's ⭐ picks. 🎙 A coach's own recording per drill (`MediaRecorder`: mp4 audio on Safari, webm/opus on Chrome) is kept in its own IndexedDB `cls.voice.<sport>` keyed by drill id, played by one shared `<audio>` instead of speech, and is not in exports, links or sync. Settings: `voice`, `voiceWhat`, `voiceSex`, `voiceName`, `voiceRate`. `level.js` feature `voice` is 🔵 Coach.

**Player highlights (`planner/highlight.js`).** The look of the player with the puck or ball while a
drill plays: Settings `hlStyle` = `off`, `glow`, `ring`, `pressure` or `focus` (read it through
`hlStyle()`, which maps the older `hlPuck` true/false). Glow is drawn by the pack's `objMarkup`
(`hl:true`); the others come from `hlLayers(frame, A, rot)` as SVG under and over the players, plus
the ids to fade. `hlReceivers` and `hlPressers` find the pass target and the nearest opponent
(role `G` is left out). Every pack must import it before `render.js` in `main.js`.

**Old plans keep working (`planner/data.js`, `planner/files.js`, `planner/tests/`).** Plans live for years on devices, in export files and in texted links, so every way in (import, this device's IndexedDB, Gist sync, `#drill=`/`#plan=` links) runs through `normPlan`/`normDrill`, and those must accept anything any version wrote:
- **Adding** a field: give it a default in `normDrill`/`normPlan` (or read it with `??`). Unknown keys on plans, drills, objects and lines are kept as they are, so a newer file passing through an older app loses nothing.
- **Renaming** a line kind or object type: add the old name to the pack's `SPORT.renamed = {kinds:{old:'new'}, objects:{old:'new'}}`.
- **Removing** one: nothing to do. An unknown line kind draws as `skate` with the old kind in `line.was`; an unknown object type becomes a `text` label with its old name and `obj.was`. If the kind or type exists again later, `was` restores it.
- **Changing the file layout:** bump `FILE_VERSION` in `files.js` and add a step to `FILE_STEPS` (format n → n+1). Never edit an old step.
- **Tests:** `planner/tests/old-plans.mjs` imports every file in `planner/tests/old-plans/` into all seven planners: dated "Back up everything" files and `#plan=` links frozen by `make-old-plans.mjs` (every object type, line kind and option), plus hand-written `legacy/` files (format 1, a bare plan, removed features, a newer app). It checks nothing was dropped, every key survived, unknown kinds fell back, then reloads, draws every drill and re-imports the export. CI: `old-plans-tests.yml` (Chromium and WebKit, built and src). When the plan format changes, run `node make-old-plans.mjs <date>` to add a new snapshot; never regenerate an old one.
- **Link safety:** drill, plan and team links (`#drill=`, `#plan=`, `#team=`) are written by other people, so they are untrusted. `drillclean.js` `cleanPacked()` keeps only numbers, short labels with `< > " ' ` \` stripped, `#hex` colors and known words; plan names, team-page text and roster labels are passed through `esc()` wherever they are drawn; video links must be `https://`. `planner/tests/link-safety.mjs` opens booby-trapped links (HTML and script tricks in every field) in all seven planners, clicks through preview, add, open and play, library, Run practice and the family's team page, and fails if any trick runs or plants an `on…=` handler, `<script>`, `<iframe>` or `javascript:` link. Runs in `old-plans-tests.yml`. Any new text that arrives from a link or the exchange must go through `esc()` (or `textContent`) when drawn.

**After a change** to anything in `planner/`, rebuild every planner and commit the results:

```
node hockey/build.mjs && node soccer/build.mjs && node football/build.mjs && node basketball/build.mjs && node lacrosse/build.mjs && node volleyball/build.mjs && node baseball/build.mjs
```

**What CI runs.** Each sport's workflow (`hockey-tests.yml`, `soccer-tests.yml`, …) calls `planner-tests.yml`, which checks the build and the tutorial videos in under a minute, then runs only the tests the change can affect (`.github/scripts/affected.mjs`, tested by `affected.test.mjs`):

| What changed | What runs |
| --- | --- |
| Anything in `shared/` | All seven sports, and old plans |
| One sport's folder | That sport, and old plans for that sport |
| One sport's folder, plus its What's new entry with `only:'<sport>'` in `menu.js` and the other apps rebuilt | The same: that sport alone |
| Tutorial videos, README files | No browser tests (hockey runs if its list of videos changed) |
| The test setup (`.github/`) | One Chromium job per sport |
| Started by hand (Actions → the workflow → Run workflow) | Everything |

So a release for one sport should say `only:'<sport>'` in its What's new entry; without it, every sport is tested. On `main`, each run compares with the last commit where that workflow passed, so a change whose run was cancelled or failed is still tested by the next one.

`install-browser.sh` installs the test browser with a time limit (3 minutes, then 5, then 10), and tries again from Ubuntu's main server, because GitHub's own package mirror sometimes crawls. Hockey's Safari tests run as four jobs side by side: iPhone, iPad, Mac, and the tests that need only one screen size (`PART` in `hockey/tests/smoke.mjs`; run by hand with no `PART`, it does everything). Whole jobs stop after 45 minutes (hockey 90).

Both builds fail if two modules declare the same top-level name.

## vendor/three/: three.js for the 3D view

A minified subset of three.js r187 (MIT), loaded only when a coach taps 3D. How it was built and
how to add a class: `vendor/three/README.md`.

## vendor/models/: the Lifelike 3D player

`athlete.glb` is the rigged, skinned hockey player the 3D view falls back to if hockey's Game model can't load (about 180 KB).
It is our own model, generated in code by `make-athlete.mjs` (no outside art or license).
`athlete-hd.glb` is hockey's Game look, its only one; `athlete-football.glb` (564 KB), `athlete-basketball.glb` (402 KB),
`athlete-soccer.glb` (559 KB), `athlete-lacrosse.glb` (736 KB), `athlete-volleyball.glb` (487 KB) and
`athlete-baseball.glb` (994 KB, men's and women's builds plus all the gear) are the other planners' Lifelike players, each downloaded only by its own planner.
`human/` holds soccer's and lacrosse's Real players and hockey's officials (human bodies, skins, hair; public-domain data, see its README). How to
rebuild it: `vendor/models/README.md`.

## gist-sync.js: sync between devices

Keeps an app's records the same on a user's iPhone, iPad and Mac through one
secret GitHub Gist in their own account, or (planners) through a **sync code**
and the Center Line sync server (`workers/sync-code`), encrypted on the device
either way. Used by every planner and Golf (Golf: GitHub only).

**Sync codes:** `sync.setupCode(code, fresh)` starts (`fresh`, with `gsNewCode()`)
or joins a code; `cfg.codeApi()` gives the server address (`'demo'` keeps boxes in
this browser's localStorage for previews). `gsCodeKeys()` derives the AES key and
box id with PBKDF2; the server only sees the box id and ciphertext. Same merge,
same sealed file format as the gist. `sync.wipe()` deletes the box.

**Editing:** the planners import this file directly (through
`planner/sync.js`) and their builds inline it. Golf keeps a byte-for-byte copy,
`golf/gistsync.js`, which `node golf/build.mjs` writes (its `--check` fails if
the copy drifts). After a change, run
`node hockey/build.mjs && node soccer/build.mjs && node football/build.mjs && node basketball/build.mjs && node lacrosse/build.mjs && node volleyball/build.mjs && node baseball/build.mjs && node golf/build.mjs`.
Every top-level name starts with `gs`/`GS` so it can't clash with app code in one script.

**Using it in an app:** describe the collections and how to apply a merge;
see `planner/sync.js` for a full example.

```js
const sync = createGistSync({
  key: 'myApp.sync.v1', file: 'my-app-sync.json', desc: 'My App sync (encrypted)', app: 'MyApp',
  collections: [{ kind: 'r', name: 'rounds', time: r => r.updated, norm: normRound }],
  local: () => ({ rounds: db.rounds }),
  apply: (data) => { db.rounds = data.rounds; save(); render(); },
  status: msg => showNotice(msg), toast, render: () => renderSyncBox(),
});
sync.boot();            // on start: setup links, polling, sync on show/hide
sync.schedule();        // after each local save
```

Each record needs a stable `id` and a time field. `norm` must be idempotent
(it fills defaults), because the merge compares hashes of normalised records.
How it works is described under "Sync" in `hockey/README.md`.

## help-chat.js: 💬 Ask a question

The help chat every app uses (Hockey, Soccer, Golf). It answers questions from the
app's own guide, `how-to.html`, on the device: no server, no AI service, no key, and
nothing leaves the device. It works offline because each app's service worker keeps
`how-to.html`, and since it reads the guide at runtime a guide-only change never
changes the app file (so the planners' Update ready popup isn't triggered by it).

**How it ranks:** it parses `how-to.html` with `DOMParser` into pieces (paragraphs,
list items, table rows; a lead-in ending in “:” keeps its list), each tagged with its
section and anchor. The contents list and the guide's own “Ask a question” section are
skipped. Words are stemmed and filler words dropped; a synonym list (shared plus each
app's own) adds other words at 0.45 weight. Scoring is BM25 (k1 1.2, b 0.75), plus a
bonus when a word is in the section heading or a table row's first cell, a bonus for
question words in the same order, and a weight for how many question words a piece
holds. Up to two more answers show when they score within 55% of the best.

**✨ AI answers (optional, `cfg.ai`):** the app passes `{ready, call, setup, act, context,
via, store, defaultOn}` (see the comment at the top of the file). With the switch on, the
system text is `hcAiRules(app)` plus `hcGuideText(doc)`, the whole guide as compact text
with `{#id}` after each heading, identical for every question so a Claude key's prompt
cache keeps it (`aiCall` marks a system text over 8,000 characters with `cache_control`).
The user text is `cfg.ai.context()`, the last 3 questions and answers, and the question.
The model replies `{"answer","see":[ids]}`; `hcMd` renders a safe Markdown subset (escape
first, then bold, italic, code, lists), and the "In the guide" links are the `see` ids plus
the BM25 hits for the same question. A failed or stopped call shows the BM25 answer.
Without `cfg.ai` (Golf today) nothing changes and no network call is ever made.

**Using it in an app:** `const chat = createHelpChat({ guide, app, starters, synonyms })`,
then `chat.mount(el)` inside a flex-column element, and `chat.top(q)` for tests or the
console (`askTop('…')` in the built planners, `golf.askTop('…')` in Golf).

**Editing:** the planners import it through `planner/ask.js` and their builds inline
it. Golf keeps a byte-for-byte copy, `golf/helpchat.js`, which `node golf/build.mjs`
writes and loads with a dynamic `import()` the first time the chat opens. After a
change, run `node hockey/build.mjs && node soccer/build.mjs && node football/build.mjs && node basketball/build.mjs && node lacrosse/build.mjs && node volleyball/build.mjs && node baseball/build.mjs && node golf/build.mjs`.
Every top-level name starts with `hc`/`HC`.

## install-guide.js: 📲 Add to Home Screen

The **📲 Add to Home Screen** button in every planner and on the homepage. A web page can't add
itself to an iPhone or iPad Home Screen (Safari has no install API and no `beforeinstallprompt`),
so there it opens a picture guide with the taps for that device, and a bouncing arrow at the edge
of the screen pointing at the browser button to tap. Chrome and Edge (Android, Mac, PC) fire
`beforeinstallprompt`; the module keeps the event and the button calls `prompt()`, a one-tap install.

| Device | Steps shown | Arrow |
|---|---|---|
| iPhone, Safari 26+ | ⋯ → Share → Add to Home Screen (View More) → leave Open as Web App on → Add | bottom right |
| iPhone, Safari 18 and earlier | Share (bottom toolbar) → Add to Home Screen → Add | bottom middle |
| iPad | Share (top right; ⋯ first on iPadOS 26 if hidden) → Add to Home Screen → Add | top right |
| iPhone/iPad Chrome, Firefox, Edge | that browser's Share → Add to Home Screen | top or bottom right |
| In-app browser (Facebook, Instagram, Google app…) | Open in Safari/Chrome first, with a Copy link button | none |
| Android Chrome without a prompt, Samsung Internet | ⋮ → Install and create shortcut (older: Add to Home screen / Install app); ☰ → Add page to → Home screen | top / bottom right |
| Mac Safari / Chrome / Edge | File → Add to Dock / Install icon in the address bar | none / top right |

**iOS version:** it depends on the iOS version, not the iPhone model. From iOS 26, Safari's user
agent freezes the OS number at `18_6`, but its `Version/26.0` token is real, so `ahPlatform()` reads
`Version/NN` for Safari and `OS NN_` for other iOS browsers (which report the real OS). iPad Safari
says "Macintosh", so a Mac user agent with `maxTouchPoints > 1` counts as an iPad.

**Another device's steps, and ▶ Watch how:** when the caller passes `videos: {iphone, android, mac}`
(the planners do; golf and the homepage don't), the card gets iPhone / Android / Mac buttons and a
**▶ Watch how** button that plays that device's video in the same card. This device's own button keeps
its real browser and version, says iPad on an iPad and Computer on a PC, and only it has the arrow. The
video button shows only for the browser filmed: Safari, or Chrome on Android. On a computer where the
browser offers its install prompt, the card opens first with an **Install** button. The videos are the
shared `home-screen` tutorial in `hockey/tutorials/` (see `tools/tutorials/README.md`) and need a connection.
Tests: `planner/tests/install-guide.mjs`, run by every sport's smoke test.

**Exports:** `ahPlatform(ua)`, `ahSteps(platform, name)`, `ahInstalled()` (`navigator.standalone` or
`display-mode: standalone`), `ahCanPrompt()`, `ahAdd(opts)` (prompt or guide), `ahGuide(opts)`,
`ahChooser(apps)` (the homepage's sport list), `ahFromLink()` (an app opened with `#add-home`; it
takes the hash off so the Home Screen icon opens the plain app), `ahOnChange(f)`, `ahClose()`.
Every top-level name starts with `ah` so the planner build can join it with the other modules.

**In the planners** `planner/install.js` (imported after `actions.js`) adds a blue notice bar on
phones and tablets while the app runs in the browser (`G.addHomeNoticeH`, the least urgent notice
in `renderNotice`; **Not now** hides it for 30 days, localStorage `<db>.addHomeLater`), the
**⋯ → 💬 Help → 📲 Add to Home Screen** item while not installed, and opens the guide 2.5 s after
load when the app was opened from the homepage chooser. On iOS the guide adds a note that a Home
Screen app keeps its own plans apart from Safari's (WebKit bug 181849), so export first.
Test browsers (`navigator.webdriver`) get no notice unless `window.__addHome` is set.

## apps-home.js: ⌂ Apps / ⌂ Home button

A way back to the Center Line app folder (`/apps/`, see the main README section 6). When a coach adds centerlinesports.app to the Home Screen, it opens as that folder, and every app opened from it runs inside the same Home Screen app, which has no Safari back button.

- `appsHomeView()`: in Home Screen mode (`navigator.standalone`, or `display-mode: standalone` / `fullscreen`), the `localStorage` `cls.view` value, `"apps"` (set by every visit to `/apps/`) or `"site"` (set by **Full website** and by the homepage whenever it shows in Home Screen mode); otherwise `''`. `appsHomeOn()` is `!!appsHomeView()`. `window.__appsHome = true` (folder) or `'site'` forces it in tests.
- `appsHomeButton(cls)`: an `<a class="apps-home …">` to `/apps/` (four squares, Apps) or `/?site` (house, Home), or `null`.
- **Planners:** `planner/appshome.js` puts it first in the top bar as an `.hb` button, icon only under 600px wide. Each sport's `main.js` imports `../../shared/apps-home.js` then `planner/appshome.js`.
- **Golf:** `golf/appshome.js` (copy made by `golf/build.mjs`, in `APP_FILES`), a round `.iconbtn` before the brand.
- **Rink Rally:** `rink-rally/public/appshome.js` (copy; `test/appshome.test.js` checks it), a pill at the top left of the start screen.
- A planner added to the Home Screen on its own keeps its own storage on iOS, never sees `cls.view`, and shows no button.
