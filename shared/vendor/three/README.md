# three.js (vendored)

`three.min.js` is [three.js](https://threejs.org) **r187** (npm `three@0.187.0`, MIT License, see
`LICENSE`), cut down to the parts the planners' **🧊 3D view** uses (`shared/planner/view3d.js` and `rig3d.js`: the glTF loader for the Lifelike players, skinned-model cloning and the ice's mirror are in it too)
and minified: about 669 KB, about 170 KB gzipped as GitHub Pages serves it.

It is a plain ES module with no imports. The app loads it with `import()` only when a coach
taps **3D**, so the planner itself stays one file and opens just as fast. Each planner's
service worker keeps a copy, so the 3D view also works offline.

Nothing in the repo needs Node packages to build. This file was made once, by hand:

```
mkdir /tmp/tb && cd /tmp/tb && npm init -y && npm i esbuild@0.25 three@0.187.0
cat > entry.js <<'EOF'
export { WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, HemisphereLight, DirectionalLight, AmbientLight, SpotLight, PointLight, Group, Mesh, MeshLambertMaterial, MeshPhongMaterial, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry, RingGeometry, CircleGeometry, Shape, Path, ShapeGeometry, ExtrudeGeometry, CanvasTexture, Sprite, SpriteMaterial, Vector3, Matrix4, Quaternion, SRGBColorSpace, DoubleSide, MathUtils, BufferGeometry, BufferAttribute, Float32BufferAttribute, InstancedMesh, Object3D, REVISION } from 'three';
export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
export { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
export { Reflector } from 'three/examples/jsm/objects/Reflector.js';
EOF
npx esbuild entry.js --bundle --minify --format=esm --target=es2019 --legal-comments=none --outfile=three.min.js
```

then add the one-line comment at the top. To use another three.js class in `view3d.js`, add it
to the export list and rebuild the same way.
