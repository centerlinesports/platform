# Real human players (soccer mockup)

Bodies, faces, skin, eyes and hair come from [MakeHuman](https://static.makehumancommunity.org/about/license.html), whose core
assets are CC0 (public domain): no payment, notice or credit is needed. The packed copy used here is the npm package
`ara3d-data` (CC0-1.0). No MakeHuman program code is used, and nobody's likeness: the bodies are averages.

The kit (shirt, shorts, socks, boots, gloves, track pants) is ours, fitted around the bodies by `make/build.py`, which also puts
them on the same skeleton as `athlete-soccer.glb`. `make/tex.py` makes the pictures and blanks the torso, which the kit covers.
These scripts read the unpacked package from `/tmp/mh/ara3d-data` and need Python with numpy and Pillow.

## Officials (hockey mockup)

`human-official-m.glb` and `-w.glb`: the same bodies in our own Classic referee uniform, made by `make/build_official.py`. The
skates and the whistle come from our `athlete-official.glb`. Used by `shared/planner/official-real3d.js`.
