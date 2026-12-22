# Signal clips

One MP4 per signal in `src/signals.js` (H.264, 360 x 480, 24 fps, 3.2 s loop, no sound), 1.6 MB in all. `src/sigclips.js` plays
them and draws the arrows; the arrows are not in the clips.

The official is ours: the Real 3D official (MakeHuman CC0 body in our Classic uniform). Poses were matched by hand to the
Official Signals pages of the 2025-29 USA Hockey rulebook. The release signal follows the Basic Officials Manual (2025), page 37. The whistle is in the left hand and one-arm signals use the right. No rulebook picture is used.

## Making them again

`make/sig3d.js` has every pose (`SIG`), the arm and hand solver, camera and light. `make/film.mjs` writes the frames and
the arrow paths, `make/open.mjs` opens the page. It needs `human-official-m.glb` and two more copies of it with other hands,
built by `shared/vendor/models/human/make/build_official.py` with `make/hands.patch` applied and `HAND=fist` or `HAND=flat`,
saved as `sg/fist.glb` and `sg/flat.glb` beside the plain one, `sg/rel.glb`. Then, per signal:

```
ffmpeg -framerate 24 -i g/icing/%03d.jpg -vf scale=360:480:flags=lanczos -c:v libx264 -crf 25 -preset veryslow -pix_fmt yuv420p -movflags +faststart -an icing.mp4
```
