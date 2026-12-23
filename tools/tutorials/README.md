# Video tutorials

Short narrated videos that show a coach how to do one thing in a planner, like
"Create a drill and play it". They are **made by a script, not screen-recorded by hand**,
so they can be re-made for every sport, at Mac and iPhone sizes, any time the app changes.

## Plain language

1. A tutorial is a short list of steps: *say this, tap that, drag here, press Play*
   (see `scripts/create-drill.mjs`).
2. `record.mjs` opens the real app in a hidden browser, does those steps, and saves a picture
   of every frame. A red dot shows where the finger taps, with a ring when it presses.
3. An offline voice (Piper, no cloud service, no cost) reads each step aloud.
   The same words go in a caption bar under the app, so it works with the sound off.
4. ffmpeg joins the pictures, captions and voice into an MP4 (about 1.3 MB for 40 seconds).
5. With `--publish` the videos and a `tutorials.json` list go into `<sport>/tutorials/`.
   In the app, **⋯ → Help → 🎬 Video tutorials** reads that list, so new videos show up
   without any app change. The how-to page shows one with `@video tutorials/create-drill`.

If a button is renamed or moved so a step can't be done, the recording stops with an error,
just like a test, so a video can never quietly show an old screen.

## Technical

- **Deterministic frames.** `page.clock.install()` fakes the page's clock, `requestAnimationFrame`
  and timers. Each frame does `clock.runFor(33ms)` then a JPEG screenshot, so animations play at
  exactly 30 fps no matter how slow the machine is. "Hold" frames are one screenshot with a long
  duration in ffmpeg's concat list, so they cost nothing.
- **Scenes.** `t.say(text)` starts a scene and makes its narration WAV; the next `say()` first holds
  the picture until that WAV has finished (+0.45 s). Clips are placed with `adelay` and mixed, so
  voice and actions overlap naturally.
- **Actions** (`Take` class): `tap(selector|point)`, `drag(points, sec)`, `type(selector, text)`,
  `pickTool(id)` (taps the toolbar group, then the flyout item, the way a coach does),
  `board(fx, fy)` (a point as fractions of the drawing area, so it works with the rink turned on
  phones), `wait/hold(sec)`, `group(tool)` (the group's label from the app, so narration follows renames).
- **Captions.** An ASS file burned in with libass (`subtitles=`), in a navy strip padded under the
  app (`pad=`), plus a `.vtt` file for the `<video>` caption track.
- **Sizes.** Mac 1440×900 at 1× and iPhone with Display Zoom (320×693 pt) at 2×. Add more in `DEVICES`.
- **Voice.** `./setup.sh` downloads Piper and the `en-us-lessac-medium` voice from GitHub releases
  into `.cache/` (ignored by git). `VOICE=en-us-ryan-high ./setup.sh` gets a different voice; run with
  the same `VOICE=`. `PACE=1.1` speaks slower. On a Mac without Piper it falls back to `say`.

- **Which sports get which videos.** A script's `sports` list says where it is recorded. Hockey has its
  own scripts for lines and steps (`05-lines.mjs`, `06-steps.mjs`); the other sports use
  `05-lines-any.mjs` / `06-steps-any.mjs`, which place things from `scripts/_geo.mjs` and speak each
  sport's own line names (`KIND`). Scripts marked `shared: true` (levels, Home Screen, sync, backups,
  parent page) are app-wide: recorded once in hockey, and `publish.mjs` lists hockey's files in every
  other sport (`../../hockey/tutorials/...`), so the repo keeps one copy.
- **Hockey Officiating.** Scripts 22-30 (`_officials.mjs`) have `page: 'officials'`: they are recorded at
  `hockey.html?officials` and listed in `hockey/tutorials/officials.json`, which that page reads instead
  of `tutorials.json` (`G.tutFile`). `publish.mjs` adds the coach videos that apply to officials too.
  The call trainer shuffles its plays, so `keepOrder` holds the order while filming.
- **Moving pictures.** `<animate>` in an SVG and looping `<video>`s don't follow the fake clock, so
  `frame()` sets each one to the frame's own time.
- **Add to Home Screen (03).** Those taps are in Safari's, Chrome's and the Mac's own menus, which a web page
  can't open or film. `scripts/_stage.mjs` draws them around real pictures of the planner and has a camera
  that zooms to each tap. The script's `devices` list adds `android` (360×780); other scripts record Mac and
  iPhone only. To use a real screen recording instead, replace `hockey/tutorials/home-screen-<device>.mp4`,
  `.vtt` and `.jpg`, and correct the size and seconds in `tutorials.json`.
- **Publishing.** `node publish.mjs --sport soccer,football` copies what is in `out/<sport>/` into
  `<sport>/tutorials/` and rewrites `tutorials.json`; `record.mjs --publish` calls it after recording.

## Run it

```
cd tools/tutorials
./setup.sh                                              # once
node record.mjs --sport hockey --publish                # hockey, Mac + iPhone, into hockey/tutorials/
node record.mjs --sport soccer,basketball --device iphone
node record.mjs --only create-drill                     # every sport the script lists
```

Needs Node, Playwright's Chromium and ffmpeg with libx264 and libass. Output: `out/<sport>/`.

## Keeping them up to date (proposal)

- One script per task, written once with the shared tool ids (`player`, `skate`, `pass` are the same
  in all seven sports), so a script covers every sport; `words(sport)` swaps rink/field/court.
- A GitHub Actions job (`ci-example.yml`, not turned on) re-records when a planner's `src/`,
  `shared/planner/` or a script changes, and opens a PR with the new videos. Text-only changes to a
  script re-make only that video.
- The recording doubles as an end-to-end test of the steps it shows.
- Size: about 1.3 MB per video; 7 sports × 10 tutorials × 2 sizes ≈ 180 MB. That is fine for
  GitHub Pages at first; past that, keep the MP4s on a GitHub Release or a CDN and leave
  `tutorials.json` pointing there.
