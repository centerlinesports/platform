# three.js (vendored)

`three.min.js` is [three.js](https://threejs.org) **r187** (npm `three@0.187.0`, MIT License, see
`LICENSE`), cut down to the parts the planners' **🧊 3D view** uses (`shared/planner/view3d.js`)
and minified: about 586 KB, about 147 KB gzipped as GitHub Pages serves it.

It is a plain ES module with no imports. The app loads it with `import()` only when a coach
taps **3D**, so the planner itself stays one file and opens just as fast. Each planner's
service worker keeps a copy, so the 3D view also works offline.

Nothing in the repo needs Node packages to build. This file was made once, by hand:

```
mkdir /tmp/tb && cd /tmp/tb && npm init -y && npm i esbuild@0.25 three@0.187.0
cat > entry.js <<'EOF'
export { WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, HemisphereLight, DirectionalLight, AmbientLight, Group, Mesh, MeshLambertMaterial, MeshPhongMaterial, MeshStandardMaterial, MeshBasicMaterial, PlaneGeometry, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry, RingGeometry, CircleGeometry, Shape, Path, ShapeGeometry, ExtrudeGeometry, CanvasTexture, Sprite, SpriteMaterial, Vector3, SRGBColorSpace, DoubleSide, MathUtils, BufferGeometry, Float32BufferAttribute, REVISION } from 'three';
EOF
npx esbuild entry.js --bundle --minify --format=esm --target=es2019 --legal-comments=none --outfile=three.min.js
```

then add the one-line comment at the top. To use another three.js class in `view3d.js`, add it
to the export list and rebuild the same way.
