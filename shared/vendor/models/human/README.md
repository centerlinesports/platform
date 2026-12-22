# Real humans in the 3D view

Bodies, faces, skin, eyes and hair come from [MakeHuman](https://static.makehumancommunity.org/about/license.html), whose core
assets are CC0 (public domain): no payment, notice or credit is needed. The packed copy used here is the npm package
`ara3d-data` (CC0-1.0). No MakeHuman program code is used, and nobody's likeness: the bodies are averages.

Each sport's kit is ours, fitted around the bodies by a script in `make/`, which also puts them on the same skeleton as the
sport's Lifelike model, so both looks share every pose. `make/tex.py` makes the pictures and blanks the torso, which the kit covers.
To rebuild: unpack the npm package to `/tmp/mh/ara3d-data`, copy `make/*.py` to `/tmp/hu`, and run them there with Python, numpy
and Pillow; the results land in `/tmp/hu/out`.

## Soccer

`human-soccer-m.glb` and `human-soccer-w.glb` (shirt, shorts, socks, boots, gloves, track pants) come from `make/build.py`, on the skeleton of
`athlete-soccer.glb`. `soccer/src/human3d.js` draws them.

## Lacrosse

`human-lacrosse-m.glb` and `human-lacrosse-w.glb` come from `make/build-lacrosse.py` (`LAX` = the path of `../athlete-lacrosse.glb`):
the fingers are closed around a stick, the jersey, shorts, socks and shoes are fitted to the bodies, and the helmets, gloves, arm
pads, goggles, kilts and leg pads are taken from the Lifelike model. `lacrosse/src/human3d.js` draws them.

## Officials (hockey)

`human-official-m.glb` and `-w.glb`: the same bodies in our own Classic referee uniform, made by `make/build_official.py`. The
skates and the whistle come from our `athlete-official.glb`. Used by `shared/planner/official-real3d.js`.
