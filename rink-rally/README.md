# Rink Rally

A party game for a big screen. Everyone else joins on their phone with a room code and steers a numbered ice resurfacer around an ice rink. The big screen shows a top view of the rink, a driver cam that cuts between the leaders, live standings, and the winner at the end.

It's a web app, so it runs in Safari on iPhone, iPad and Mac with nothing to install. The art is original and made from simple 3D shapes.

There are two ways to run it:

- **On an iPad, no Mac needed (web version).** The big screen's browser runs the race and phones connect straight to it. It's plain web pages, so it can live on GitHub Pages. See [Hosting from an iPad](#hosting-from-an-ipad-web-version).
- **On your Mac (server version).** A small Node server runs the race. See below.

---

## Contents

- [Running on your Mac](#running-on-your-mac)
  - [1. Make sure Node is ready](#1-make-sure-node-is-ready)
  - [2. Go to the game folder first](#2-go-to-the-game-folder-first)
  - [3. Start the game](#3-start-the-game)
  - [4. Open the big screen](#4-open-the-big-screen)
  - [5. Join from phones](#5-join-from-phones)
  - [6. Stop the game](#6-stop-the-game)
  - [Get updates](#get-updates)
- [Hosting from an iPad (web version)](#hosting-from-an-ipad-web-version)
  - [On the iPad](#on-the-ipad)
  - [On the phones](#on-the-phones)
  - [How phones find the iPad](#how-phones-find-the-ipad)
  - [Try it on a Mac first](#try-it-on-a-mac-first)
- [Controls](#controls)
- [Tilt steering](#tilt-steering)
- [Race car sound, pro rink, start over, movable view, side-view replay (v1.9)](#race-car-sound-pro-rink-start-over-movable-view-side-view-replay-v19)
- [Coach mode, QR poster and stats (v1.8)](#coach-mode-qr-poster-and-stats-v18)
- [Replay, photo finish, share cards and teams (v1.7)](#replay-photo-finish-share-cards-and-teams-v17)
- [Tracks and custom resurfacers (v1.6)](#tracks-and-custom-resurfacers-v16)
- [Game modes and scoring](#game-modes-and-scoring)
- [Power-ups, themes, sound and haptics](#power-ups-themes-sound-and-haptics)
- [Solo, CPU skill, kid assist and spectators](#solo-cpu-skill-kid-assist-and-spectators)
- [Install, offline and accessibility (v1.5)](#install-offline-and-accessibility-v15)
- [Version, Help and What's new](#version-help-and-whats-new)
- [Questions and answers](#questions-and-answers)
- [How it works](#how-it-works)
- [Test](#test)
- [Ideas for later](#ideas-for-later)

---

## Running on your Mac

### 1. Make sure Node is ready

You need Node 20 or later. Check it with `node -v`. If it isn't installed, get it from https://nodejs.org.

### 2. Go to the game folder first

npm only finds the game from inside its folder. If you run `npm start` from your home folder you get an `ENOENT ... package.json` error.

    cd ~/Developer/centerlinesports/platform/rink-rally

### 3. Start the game

The first time, and after any update, install its parts:

    npm install

Then start it:

    npm start

Leave this Terminal window open while you play. It prints the big screen address and the address phones use.

### 4. Open the big screen

On the Mac, open http://localhost:3000/host in Safari.

- Press **F** for full screen, or AirPlay the window to a TV.
- To leave full screen, press **Esc**. Close the tab when you're done.

### 5. Join from phones

Phones must be on the same Wi-Fi as the Mac.

- Scan the QR code on the big screen with the phone camera, or
- Open `http://<your Mac's Wi-Fi address>:3000/play` (the big screen shows the exact address under the QR code) and type the 4-letter room code.

Each player picks a resurfacer number, then press **Start race** on the big screen. Add CPU racers to fill the field or to try it alone. A person joining a full race takes over a CPU's spot.

### 6. Stop the game

Click into the Terminal window where the game is running and press **Control+C**. Closing that Terminal window also stops it. (`npm stop` does not stop it.)

### Get updates

    cd ~/Developer/centerlinesports/platform
    git pull
    cd rink-rally
    npm install

## Hosting from an iPad (web version)

**Play it:** https://centerlinesports.app/rink-rally/ (the big screen is https://centerlinesports.app/rink-rally/app/host.html).

The published copy is the built web version in `app/`, served by GitHub Pages with the rest of centerlinesports.app. Nothing runs on a Mac. After changing the game, rebuild it and commit `app/` with your change:

    npm run build:web app

The test workflow fails if `app/` doesn't match the source. (`npm run build:web` with no folder name builds into the git-ignored `site/` for trying things out.)

### On the iPad

1. Open https://centerlinesports.app/rink-rally/app/host.html in Safari.
2. Tap **Share**, then **Add to Home Screen**. Next time, open Rink Rally from the Home Screen icon. It opens full screen like an app.
3. To show it on a TV, use Screen Mirroring to an Apple TV, or a USB-C to HDMI adapter.

The page asks the iPad to keep its screen awake. If it still dims, set **Settings > Display & Brightness > Auto-Lock** to Never while you play. Keep Rink Rally in front during a race, because the race pauses if you switch apps.

### On the phones

Scan the QR code with the camera. Phones can be on any network, Wi-Fi or mobile data. Tilt steering works here because the site is https.

### How phones find the iPad

The iPad page registers its room code with PeerJS's free public matchmaking service. Phones look up the code there, then connect straight to the iPad over WebRTC, so the race itself never goes through a server.

Some strict networks, such as some office or school Wi-Fi, block those direct connections. PeerJS then relays them through its free relay. If a phone still can't join, it says so, and switching that phone to mobile data usually fixes it.

### Try it on a Mac first

    npm install
    npm run build:web
    npx http-server site -p 8080

Then open http://localhost:8080/host.html. The QR code points at the address the big screen is using, so for phones to join, use the published https site instead.

## Controls

- **Phone, buttons (the default):** ◀ ▶ steer, GAS goes, BRAKE / REVERSE backs out of the boards. Turn the phone sideways for the best layout.
- **Driving view:** under **⚙︎ Controls**, pick **Auto** (follows how you hold the phone), **Upright** or **Sideways**. iPhone Safari can't lock a web page's orientation, so Upright and Sideways turn the race screen 90° themselves when the phone is the other way. Sideways works even with Portrait Orientation Lock on: hold the phone with its top to the left. Saved on each phone with the other controls.
- **Phone, tilt:** tap **⚙︎ Controls** (in the lobby, or the gear during a race) and pick **Tilt the phone**. Lean the phone left or right to steer, tip it forward for gas and back to brake. See [Tilt steering](#tilt-steering).
- **Mac keyboard on the phone page:** arrow keys or W A S D.
- **Big screen:** V swaps the big view and the driver cam. F toggles full screen. On an iPad, use the **Swap views** button in the corner.

The race goes counter-clockwise around the cones in the middle. The first resurfacer past the checkered line after the last lap wins. Everyone else gets 20 seconds after the winner to finish.

## Tilt steering

Each phone picks **Buttons** or **Tilt the phone** under **⚙︎ Controls**. The choice is saved on that phone (localStorage `zr-controls`, which also holds the driving view), so it's still set next time. Tilt works in every driving view, including when Sideways has turned the screen.

- **Steer:** lean the phone so its right edge dips to turn right, left edge to turn left, like a steering wheel. Works in landscape or portrait.
- **Gas and brake:** tip the top edge away from you for gas, toward you to brake and reverse. The further you tip, the harder it goes. Turn off **Tilt for gas and brake too** to tilt only for steering and keep the GAS and BRAKE buttons.
- **Neutral:** however you're holding the phone when you turn tilt on, during every countdown, or when you tap **Recalibrate** counts as straight and coasting. A small dead zone stops shaky hands from drifting. **Sensitivity** (Low, Normal, High) changes how far you tilt for full lock.
- **Buttons and keys still work** in tilt mode. While one is held it wins over tilt.
- **On iPhone and iPad**, Safari asks for permission to use motion the first time you pick Tilt. If the page reloads, a **Tap to turn on tilt** button appears, because Safari only asks after a tap. If you tap Don't Allow, the game goes back to buttons. To be asked again, close the Safari tab and open the game again.
- **Mac or a device without a motion sensor:** picking Tilt says the device doesn't report tilt and stays on buttons.

Tilt needs an https page, so it works on https://centerlinesports.app/rink-rally/ but not on the Mac server's plain http address. To try tilt with the Mac server, put it behind an https tunnel (for example `cloudflared tunnel --url http://localhost:3000`) and start it with that address so the QR code points there:

    PUBLIC_URL=https://your-tunnel-address npm start

How it works: `public/tilt.js` turns Safari's `deviceorientation` angles (beta, gamma) and the screen rotation into the direction of "up" as seen from the screen. Steering is the right edge's lean, gas and brake are the top edge's rise, both measured from the neutral pose, then passed through a dead zone and scaled to -1..1. The race already accepted analog steering and throttle, so nothing changed on the big screen or the server. Tests are in `test/tilt.test.js`.

## Race car sound, pro rink, start over, movable view, side-view replay (v1.9)

- **Race car sounds (v1.10) were removed in v1.11:** the engine is the resurfacer hum only, and the Sound button is on/off.
- **Pro rink:** theme `pro` in `THEMES` (`src/rooms.js`). `drawProMarkings()` in `public/resurfacer.js` adds hash marks, L-marks, trapezoids, goal frames and the referee's crease; `buildBenches()` puts two benches (generic home blue and away red players, a coach each) on the north side and two penalty boxes plus a timekeeper on the south side, between the boards and the first row of seats. Looks only; the physics is the same.
- **Start over:** host message `{ t: 'lobby', force: true }`; `room.backToLobby(force)` drops a running race (no results, so no points). The big screen asks first during a race; Esc opens it, Esc or Enter confirms. In Chrome/Edge full screen, `navigator.keyboard.lock(['Escape'])` keeps Esc for the game (hold Esc to leave full screen).
- **Movable view:** `view = { zoom, x, z }` in `public/host.js`. `fitTopCam(cam, aspect, true)` fits the rink, then moves the look-at point by (x, z) and divides the camera's offset by zoom (1 to 5). Pointer drag pans along the camera's own right/up vectors projected on the ice; wheel, trackpad pinch (ctrlKey wheel) and two-finger pinch zoom; double-click, double tap, `0` or ⌖ Reset view resets. Only the big top view moves; the corner view stays whole.
- **Side-view replay:** `sideCam` (30° lens) sits up in the south stands on a rail, easing along with the winner and looking slightly ahead of it. The replay clock advances by `replaySpeed()`: 0.5× normally, 0.15× within 0.6 s of the finish. Floating number tags are hidden for this camera.

## Coach mode, QR poster and stats (v1.8)

- **Coach mode:** `public/host.js` keeps `{ locked, pin }` in localStorage `zr-coach`. While locked, a capture-phase click listener on `#lobby` stops clicks on the settings controls (laps, track, mode, theme, CPUs, teams, reset season) and CSS dims them. It's a screen lock, not security: the PIN lives on that device. **Close the race** sends the host-only message `closed`; `room.setClosed()` in `src/rooms.js` makes `join()` refuse new drivers while still letting a known driver rejoin. Tests: `test/coach.test.js`.
- **QR poster:** `public/poster.html?join=<url>&code=<code>` draws a print-ready letter page (QR from `/qr.svg` on the Mac server, or `vendor/qrcode.mjs` in the web version). The code is only valid while that big screen's session is open.
- **Stats:** `public/stats.js` sends one GoatCounter image request per page view and one event per race start (`race/<track>/<mode>[/teams]`). No script from GoatCounter, nothing stored on the device, nothing personal, skipped for Do Not Track, non-https pages, automated test browsers and the site-wide off switch (localStorage `centerlineStats` = `off`, from the Privacy page). `GOATCOUNTER_CODE` is `centerlinesports` (on since 1.13.1); after a change, `npm run build:web app`.

## Replay, photo finish, share cards and teams (v1.7)

- **Replay:** the big screen records every race state it receives (`tape` in `public/host.js`, one entry per server tick). ▶ Replay finish plays from 4 s before to 1.5 s after the first finish at half speed, interpolating between tape frames; nothing is sent over the network.
- **Photo finish:** when results arrive, the host puts every resurfacer where the tape says it was at the winner's finish time, renders the start line from above into a 960×540 `WebGLRenderTarget`, reads the pixels into a canvas and puts the meshes back. It's shown when the margin to second place is under 0.5 s. Lap races only.
- **Share cards:** `public/sharecard.js` draws 1080×1350 PNG cards on a 2D canvas (no three.js, so phones can use it too) and shares them with the Web Share API (`navigator.canShare({ files })`), or downloads a PNG.
- **Teams:** `TEAMS` and `teamOf(num)` in `src/race.js` (odd = frost, even = blaze). `room.teams` is set by the host message `teams`; `scoreTeams()` in `src/rooms.js` sums race points (or cleaned %) and counts `teamWins` (cleared by Reset season). Results carry `team`, and state and phone messages carry `teamScore`. Tests: `test/teams.test.js`.

## Tracks and custom resurfacers (v1.6)

- **Tracks** live in `src/tracks.js`. Each is the same rink with its own solid shapes (`rects`: cone islands, slalom gates and the half-rink's closed end with `wall: true`; `circles`: the figure-8's cone circles), a `start` line and, except the Oval, a `path`: the racing line sampled every 0.5 m from the start line in the racing direction.
- **Lap counting:** the Oval keeps its original angle math. On path tracks `angleOf()` in `src/race.js` finds the nearest path sample, searching only ±15 m from the car's last one, and turns its index into an angle (a lap is 2π), so the rest of the race code is unchanged. The local search is what stops figure-8 shortcuts: looping one circle never reaches the other half of the line.
- **CPUs and kid assist** aim 5.5 m (Slalom: 3 m) along the path, in their own lane scaled by the track's `lane` width. Pinned CPUs back out for a moment. A puddle's extra drag fades below 4 m/s, so a gentle throttle can always crawl out.
- **Clean the ice** works out the drivable cells per track (`drivableFor`), so percentages are of the ice you can actually reach.
- **Room and protocol:** host message `track` (between races), phone message `style` `{hat, decal}`; both appear in the lobby message (`track`, and `hat`/`decal` per player). The race snapshot carries `track` too.
- **Drawing:** `public/resurfacer.js` builds each track's cones, gates, divider and start line, and the driver (jacket, head and one of the `HATS` from `src/rooms.js`) under a tinted see-through roof, plus a name decal along both sides. Tests: `test/tracks.test.js`.

## Game modes and scoring

- **Resurfacing:** `src/race.js` `CleanGrid` splits the rink into 1 m cells (only cells inside the boards and outside the cone island count). Each tick, a resurfacer moving forward sweeps the cells under its conditioner, 2.25 m behind its center and 2.3 m wide; the first car over a cell owns it (`car.cleaned`). The race snapshot carries each car's share (`cl`, %) and the whole sheet's (`clean`). The host's frosty ice drawing is separate and only visual.
- **Clean the ice** (`mode: 'clean'`): the race ends at `timeLimit` (60/90/120/180 s) or at 97% clean, and standings sort by `cleaned`. CPUs weave between lanes to find scuffed ice.
- **Season:** `src/rooms.js` scores each finished race into `room.season` (keyed by player id, so changing numbers keeps points): `POINTS = [10, 8, 6, 5, 4, 3, 2, 1]`, 0 for a lap-race DNF, +2 for Cleanest sheet in lap races. The lobby message carries `mode`, `timeLimit`, `racesRun` and the `season` table. Host messages `mode`, `time` and `resetSeason` change them between races. Tests: `test/scoring.test.js`.

## Power-ups, themes, sound and haptics

- Power-ups and hazards start off (`room.items = false` in `src/rooms.js`); the host ticks them on per room.
- The big screen's lobby reserves space for the bottom button bar: `public/host.js` measures the bar into the CSS variable `--toolbar-space`, and `#lobby` pads by it so the lobby card scrolls above the bar (v1.8.2).

- **Items:** `src/race.js` `Items` places 3 turbos, 2 puddles, 2 slush patches and 3 pucks on random lane spots (not near the start). `touch(car)` returns physics mods for `stepCar(car, dt, mods)`: turbo raises top speed to 16 and doubles acceleration for 2.5 s; puddle caps speed at 6 with extra drag; slush caps at 7 and cuts steering to 45%; a puck halves speed and turns the car. Turbos and pucks respawn elsewhere. The room's `items` flag (lobby checkbox, host message `items`) turns them on or off. Tests: `test/items.test.js`.
- **Events:** each tick a race records `[carNum, kind]` for bump, wall, turbo, puck, puddle, slush and finish (bumps and walls rate-limited per car). `sendState` sends them once: all to the big screen (`ev`), each phone its own.
- **Themes:** `public/resurfacer.js` `buildArena(scene, ice, theme)` builds the arena into a group the host swaps when the room's `theme` changes (arena, pond, night). `Ice.setTheme` redraws the markings (the pond has none).
- **Sound:** `public/sound.js` synthesizes everything with Web Audio (no files): oscillators and filtered noise. It unlocks on the first tap or key press; on/off in localStorage `zr-sound`.
- **Haptics:** `public/haptics.js` uses `navigator.vibrate` (Android). iOS Safari has no vibrate, so it clicks a hidden `<input type=checkbox switch>`, which iOS 18+ answers with a light tap when Safari allows. On/off in localStorage `zr-haptics`.

## Solo, CPU skill, kid assist and spectators

- **Solo** (`host.html?solo`): the big screen also joins its own room as a player: in the web version through `p2p.js` `localPlayer()` (an in-page client, no network), with the Node server through a second WebSocket. It adds three CPUs the first time, drives from arrow keys/WASD or on-screen pads, and points the driver cam at you.
- **CPU skill:** `CPU_LEVELS` in `src/race.js` sets each CPU's throttle range, line spread and steering gain; the room's `cpuLevel` (host message `cpu`) applies at the start.
- **Kid assist:** `assistInput(car)` in `src/race.js` keeps throttle at least 0.8 unless braking, blends the driver's steering with lane-following steering (mostly lane-following when they let go) and caps speed at 9.5. Per person in the room (`assist` message from the phone, or from the big screen with a number); it updates a running race too.
- **Spectators** (`host.html?watch=CODE`): the `watch` message adds the screen to `room.spectators` (max 12), which get the same `lobby` and `state` messages as the big screen and control nothing. In the web version they connect like phones (`joinPeer`). On tall screens the top camera turns so the rink runs up the screen, and fog is pushed back with the camera.
- Tests: `test/play-modes.test.js`.

## Install, offline and accessibility (v1.5)

- **Install (PWA):** `public/manifest.webmanifest` (big screen, `id: host.html`, landscape) and `public/play.webmanifest` (controller). `public/pwa.js` registers the service worker (secure contexts only), keeps Chrome's `beforeinstallprompt` for the **📲 Install as an app** button, shows Safari's Add to Home Screen / Add to Dock steps otherwise, and calls `screen.orientation.lock('landscape')` after full screen where supported.
- **Offline shell:** `public/sw.js` is network-first with a cache fallback, so updates show at once and a dropped connection still opens the app. The cache is named `zr-<VERSION>` and old ones are deleted on activate; `test/version.test.js` fails if the name drifts from `VERSION` or a cached file isn't in the build. Cross-origin traffic (PeerJS broker, QR images) is never cached.
- **Accessibility:** `public/access.js` keeps `{colorblind, big, reduceMotion}` per device in localStorage `zr-access` (reduced motion defaults to `prefers-reduced-motion`). `colorFor(num)` returns the normal color or the Okabe-Ito colorblind-safe palette; host and phone use it everywhere a resurfacer's color is drawn, and rebuild meshes on change. Body classes `colorblind`, `big-ui` and `reduce-motion` drive the CSS. Reduced motion also keeps the driver cam on the leader with no cuts and stops the turbo spin.
- **Real-device checklist:** see "Testing on real devices" in `HOW-TO-USE.md`.

## Version, Help and What's new

- **Version:** `src/version.js` holds `VERSION` and `CHANGES` (newest first: version, date, title, items). `package.json` carries the same version; `test/version.test.js` fails if they drift.
- **Help:** `public/help.html` is the in-game guide. The big screen and phones open it in a full-screen frame over the game (`public/whatsnew.js` `openHelp`), so a phone stays connected to the race. `HOW-TO-USE.md` is the same guide for GitHub.
- **What's new:** `public/whatsnew.js` compares `VERSION` with localStorage `zr-seen-version` on each device and shows the unseen `CHANGES` once, then saves the version. A first visit sees just the newest entry.
- **Shipping a feature:** bump `VERSION` and `package.json`, add a `CHANGES` entry at the top, update `help.html`, `HOW-TO-USE.md` and this README, then `npm run build:web app`. The service worker cache name in `public/sw.js` must change with the version.

## Questions and answers

**I ran `npm start` and got an `ENOENT ... package.json` error.**
You ran it from your home folder. Move into the game folder first, then start it:

    cd ~/Developer/centerlinesports/platform/rink-rally
    npm start

**How do I stop the game? `npm stop` doesn't work.**
Click into the Terminal window where the game is running and press **Control+C**. Closing that Terminal window also stops it.

**Can the host be a web page on the internet, so players just scan the QR code from anywhere?**
Yes. Deploy the game server to a public host such as Render, Railway or Fly.io. The host page then gets a real web address, and the QR code sends phones there from any network, with no Mac running the game and no shared Wi-Fi needed. It also gives you https, which makes tilt steering work on iPhones. Hosting is free or a few dollars a month. This isn't set up yet.

**Can it run from a public GitHub repo instead?**
Yes. The web version is live at https://centerlinesports.app/rink-rally/. See [Hosting from an iPad](#hosting-from-an-ipad-web-version).

**Can I host from my iPad instead of my Mac?**
Yes, with the web version. Open the site on the iPad and add it to the Home Screen.

## How it works

- `server.js` serves the pages and runs every race over WebSockets. The server owns the race clock and the physics at 30 updates a second, so every screen agrees on who won.
- `src/protocol.js` is the message handling both versions share. In the web version `public/p2p.js` runs it inside the big screen's page, with PeerJS data channels in place of WebSockets. `public/transport.js` says which version a page is; the build switches it to `p2p`.
- `scripts/build-web.js` copies the pages, the shared game code and the libraries into `site/`.
- `src/tracks.js` has the track layouts. `src/race.js` has the driving physics, lap counting and the CPU drivers. The browser reuses it for the starting grid.
- `src/rooms.js` handles room codes, joining, numbers and results. A phone that reloads or drops Wi-Fi rejoins its own resurfacer.
- `public/host.js` and `public/resurfacer.js` draw the arena with three.js. The resurfacers clean the scuffed ice as they drive.
- `public/play.js` is the phone controller, and `public/tilt.js` is the tilt math it uses.
- `public/pwa.js`, `public/sw.js` and `public/access.js` are the installable app, the offline copy and the Display options.
- `public/appshome.js` is a copy of `shared/apps-home.js` (`test/appshome.test.js` checks they match; the web build copies it to `app/`): the ⌂ Home pill at the top left of the start screen, shown only when the game was opened from the Center Line Home Screen icon: Home back to the main page. The app folder (`/apps/`) holds only the sports apps, so coaches reach the game through **Full website**, which is why it says Home and not Apps. Edit the shared file, not the copy.
- `public/stats.js` is the GoatCounter counter, and `public/poster.html` is the printable QR poster.
- `src/version.js` and `public/whatsnew.js` are the version number, the What's new popup and the Help overlay. `public/help.html` is the in-game guide.

## Test

    npm test

## Ideas for later

- A native SwiftUI app only if you want it in the App Store.
