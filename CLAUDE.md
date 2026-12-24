# Center Line Sports: guide for Claude and other developers

Static web apps for coaches, served from `main` by GitHub Pages at https://centerlinesports.app.
There is no main server, database or login. Each visitor's plans live in their own browser.
**A merge to `main` is a release**, usually live within minutes.

This file is public, and so is every other file here (Pages serves the whole repo). Never commit
keys, tokens, personal details, coaches' data or copyrighted rulebooks. Business, account and
product decisions are in the owner's private docs. If a change seems to depend on one, ask.
The code is proprietary: see `LICENSE.md`.

## Code map

| Path | What it is |
|---|---|
| `shared/planner/` | The practice planner core that all seven sports share |
| `hockey/` `soccer/` `football/` `basketball/` `lacrosse/` `volleyball/` `baseball/` | One sport pack each: `src/`, `tests/`, `tutorials/`, the guide, and the **built** `<sport>.html` and `how-to.html` |
| `hockey/src/off*.js`, `officials.js`, `quiz*.js` and neighbors | Hockey Officiating, a separate page at `hockey/hockey.html?officials` |
| `golf/` | Golf Stats. Plain `index.html` + `golf.js` + `courselist.js`, no app build |
| `rink-rally/` | Party game with its own npm project; `app/` is built. `zamboni-race/` only forwards old links: keep it |
| `shared/*.js` | Sync, help chat, install guide and Apps button, used beyond the planners |
| `shared/vendor/` | Trimmed three.js and the 3D models, each with a README on rebuilding it |
| `workers/` | Two Cloudflare Workers, deployed by hand. Merging does **not** deploy them |
| `exchange/`, `golf/courses.json` | Data written by the apps. Don't edit by hand |
| `index.html`, `apps/`, `features/`, `blog/`, `faq/`, ... | The website: plain HTML, no build |
| `tools/` | Launch switch, features list, tutorial recorder, device pictures, Claude skill |

**Read `shared/README.md` before changing a planner.** It describes each module and what a sport pack
must export. Then read that app's own `README.md`.

## Build

Node 20 or later (CI uses 22). The planners and Golf need no `npm install` to build.

```sh
# After any change in shared/, rebuild all of these and commit the results:
for s in hockey soccer football basketball lacrosse volleyball baseball golf; do node $s/build.mjs; done

node hockey/build.mjs            # after a change to one sport only
node hockey/build.mjs --check    # is the built file up to date? CI fails if not
cd rink-rally && npm ci && npm run build:web app    # Rink Rally; commit app/ too
```

Never edit these by hand; the next build overwrites them:

- `<sport>/<sport>.html`: edit `<sport>/src/` or `shared/planner/`.
- `<app>/how-to.html`: edit `HOW-TO-USE.md`.
- `golf/gistsync.js`, `helpchat.js`, `installguide.js`, `appshome.js`: edit the originals in `shared/`.
- `rink-rally/app/`: edit `src/` and `public/`.
- `features/all/` and its PDF: edit `tools/features/list.py`, then run `tools/features/build.sh`.

To preview, run `python3 -m http.server 8000` at the repo root. `/hockey/hockey.html` is the built app;
`/hockey/src/app.html` loads the modules directly. A service worker serves the saved copy first, so
after a rebuild reload twice or use a private window.

## Test

```sh
cd hockey/tests && npm install && npx playwright install chromium
node smoke.mjs                   # everything, at iPhone, iPad and Mac sizes
ONLY='Playbook' node smoke.mjs   # only the tests whose names match this regex
```

| Setting | Effect |
|---|---|
| `BROWSER=webkit` | Safari's engine. Install it first. Use it for layout, touch and audio work |
| `SOURCE=1` | Tests the modules in `src/` instead of the built file |
| `ANDROID=1` | Android phones and a tablet |
| `WEBGL=1` | Chromium: really runs the 3D checks. Use it for any 3D change |

- In `shared/planner/tests/`: `old-plans.mjs` (old saved plans still open) and `link-safety.mjs`
  (booby-trapped links run no code).
- Workers: `node workers/drill-exchange/test.mjs` and `node workers/sync-code/test.mjs`.
- Rink Rally: `npm test` in `rink-rally/`.
- CI picks tests by what changed ("What CI runs" in `shared/README.md`). A change in `shared/` runs
  every sport, so test at least hockey and one other sport locally.
- Don't run two suites from the same `tests/` folder at once: they share `out/` and fail falsely.
- Browser tests don't replace a real iPhone or iPad, especially for Home Screen, sharing and sound.

## Rules that protect coaches' plans

1. **Old plans must always open:** saved plans, export files and links from any past version. Follow
   "Old plans keep working" in `shared/README.md`. Never edit an old `FILE_STEPS` step or regenerate a
   snapshot in `shared/planner/tests/old-plans/`; add a new dated one.
2. **Never change** `SPORT.id`, or database and localStorage names. They are how a device finds its
   plans. The same goes for the site's domain: browsers store data per address.
3. **Links and exchange drills are untrusted.** Draw text from them with `esc()` or `textContent`, and
   clean drills with `cleanPacked()` in `drillclean.js`. The drill-exchange Worker holds an exact copy
   of that cleaner: change both, then the owner must redeploy the Worker.
4. AI keys and sync tokens stay on the device. Never put them in exports, links, logs or sync files.
5. If a feature sends anything new off the device, update `privacy/index.html` in the same change.

## Traps in the planner code

- **One shared scope.** The build joins all modules into one script, so top-level names must be unique
  across the core and the pack. Use the module's prefix (`vo`, `snd`, `fb3`...). The build catches most
  clashes, but in `const A=1, B=2` it only checks `A`.
- **`G` keys.** `boot.js` puts every key of `G` on `window`. A key that matches a top-level function
  name throws at startup.
- **New module:** import it in `src/main.js` of every sport that needs it, and in `dev.js` so `SOURCE=1`
  tests can reach it. `main.js` order is build order. Write exactly `import './x.js';` with no comment
  after it.
- **Core imports from `sport/...`** must be exported by all seven packs, or the unbuilt page fails.
  Names a smoke test uses must be exported too.
- **Import cycles** work in the built file but can break `src/app.html`. Use a `G` hook, not an import
  back up the chain.
- **A crash in 3D looks like a device limit.** If a module is missing, the app says "can't show 3D" and
  goes back to the flat view. A pack with 3D
  needs `gear3d`, `mitts3d`, `pads3d`, `quality3d`, `uniform3d` and `game3d` imported, and three.js and
  its model listed in `sw.js`. The bundled three.js is a subset; add classes as its README describes.
- **New button or panel:** add its selectors to `FEATURES` in `level.js`, or it shows at every level. A
  new bar inside `#mainCol` needs a `grid-row` in `landscape.js`.
- **iOS:** speech, sharing and clipboard must start from a fresh tap. A Home Screen app keeps its own
  storage, apart from Safari's.
- **Screens:** check 320 points wide (an iPhone with Display Zoom), a phone held sideways, and iPad.
- Don't add a root file whose name differs only by case from a folder: it breaks Macs.

## Releasing a change

1. Branch from an up-to-date `main`. Never push to `main` directly.
2. Bump the version when an app changes. Coaches see **Update ready** only for a new version.
   - Planner: `APP_VERSION` in `<sport>/src/sport.js` (`year.month.day.n`, for every sport affected),
     plus an entry at the top of `CHANGES` in `shared/planner/menu.js`. For one sport, add
     `only:'<sport>'`; CI then tests just that sport if nothing else shared changed.
   - Golf: `VERSION` in `golf/golf.js` and the `CACHE` name in `golf/sw.js`. List new app files in
     `APP_FILES` and `FILES` there.
   - Rink Rally: `src/version.js`, `package.json` and the cache name in `public/sw.js`. Tests check them.
3. Update `HOW-TO-USE.md` (the in-app help answers from it) and the app's `README.md`. For a new
   feature, also `tools/features/list.py`. Tutorial videos may need recording again.
4. Rebuild, test, and commit the source and built files together.
5. Open a pull request. Merge only when the owner says so.
6. **Merge one at a time.** Wait until the "pages build and deployment" run for that merge succeeds
   before the next one. A new merge can cancel the publish still waiting, and the site stays old.

If two branches changed a planner, resolve conflicts in the source and rebuild. Don't hand-merge the
built HTML.

### Website pages

- Before launch the site is on hold: a coming-soon page, and `noindex` everywhere. After adding or
  moving a page run `node tools/launch/switch.mjs hold`; `check` shows the state. Run `live` only when
  the owner says to launch.
- A new page needs the same footer (Terms, Privacy, License) as the others.
- If you change `blog/blog.css`, raise `?v=N` on every page that links it.
- A new blog post also needs a card in `blog/index.html` and an item in `blog/feed.xml`.
- Describe only features that are live, and check claims and counts against the code.
