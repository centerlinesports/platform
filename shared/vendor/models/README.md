# Lifelike 3D player model

`athlete.glb` is the hockey player the planners' **🧊 3D view** draws in its **Lifelike** look
(`shared/planner/rig3d.js`). About 180 KB, 2,551 vertices, 4,324 triangles, 17 bones, one skinned
mesh (one draw call per player).

It is **our own model**, generated in code by `make-athlete.mjs`: no third-party art, so no outside
license to follow. The body is lathed from horizontal elliptical rings (jersey over shoulder pads,
breezers, socks over shin pads, gloves, neck, head, helmet with ear guards, visor, skates with
holder and steel), skinned with smooth weights that blend across each joint.

**The rig** (the same one the Detailed look builds from shapes): `root` → `hipL/R` → `kneeL/R` →
`ankleL/R`; `root` → `spine` → `chest` → `neck` → `head`; `chest` → `shL/R` → `elL/R` →
`handL/R`. Rest rotations are identity, the figure faces +X, up is +Y and its right (stick) side
is +Z; limbs hang straight down at rest. Thigh and shin are 1.3 ft, so the 3D view's knee solver
(`v3Leg`) and arm reach (`v3Reach`) work on the model's bones directly.

**Colors per team:** each vertex has a `_PART` number (jersey, pants, sock, skin, helmet, visor,
glove, boot, blade, dark, sleeve). The app turns it into vertex colors for each team's palette
and paints the jersey and sleeves (stripes, the number on the back, officials' stripes) on a canvas
texture; the jersey's UVs use u 0–0.875 (0.5 is the middle of the back) and v 0–0.6 for the body,
0.62–0.86 for the sleeves, and every other part samples the white corner at (0.95, 0.95).

**To change and rebuild it:**

```
mkdir /tmp/tb && cd /tmp/tb && npm init -y && npm i three@0.187.0
cp <repo>/shared/vendor/models/make-athlete.mjs .
node make-athlete.mjs <repo>/shared/vendor/models/athlete.glb
```

Keep the bone names and the rest pose: the app poses the bones by name.
