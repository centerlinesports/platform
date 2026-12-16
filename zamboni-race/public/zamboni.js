// 3D models for the rink and the Zambonis, built from simple shapes.
// World axes: three.js x = race x, three.js z = -race y, y is up.
import * as THREE from 'three';
import { RINK } from './race.js';

export const PX_PER_M = 20;

function roundedRectShape(halfL, halfW, r) {
  const s = new THREE.Shape();
  s.moveTo(-halfL + r, -halfW);
  s.lineTo(halfL - r, -halfW);
  s.absarc(halfL - r, -halfW + r, r, -Math.PI / 2, 0, false);
  s.lineTo(halfL, halfW - r);
  s.absarc(halfL - r, halfW - r, r, 0, Math.PI / 2, false);
  s.lineTo(-halfL + r, halfW);
  s.absarc(-halfL + r, halfW - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-halfL, -halfW + r);
  s.absarc(-halfL + r, -halfW + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

function roundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Race coordinates (meters) to ice-canvas pixels.
export function toPx(x, y) {
  return [(x + RINK.halfLength) * PX_PER_M, (RINK.halfWidth - y) * PX_PER_M];
}

// Rink markings drawn once per theme. Generic hockey lines, no league logos.
// An outdoor pond has no lines, just the start line and the cones' outline.
function drawMarkings(theme = 'arena') {
  const W = RINK.halfLength * 2 * PX_PER_M;
  const H = RINK.halfWidth * 2 * PX_PER_M;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const m = PX_PER_M;
  g.fillStyle = '#0b1f3a';
  g.fillRect(0, 0, W, H);
  roundedRectPath(g, 0, 0, W, H, RINK.cornerRadius * m);
  g.save();
  g.clip();
  const grad = g.createLinearGradient(0, 0, W, H);
  const pond = theme === 'pond';
  grad.addColorStop(0, pond ? '#dcefff' : '#f4fbff');
  grad.addColorStop(0.5, pond ? '#c4e2f7' : '#e6f3fc');
  grad.addColorStop(1, pond ? '#dcefff' : '#f4fbff');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  if (pond) {
    // Natural ice: darker patches and a few cracks instead of painted lines.
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(90, 140, 190, ${Math.random() * 0.12})`;
      g.beginPath();
      g.ellipse(Math.random() * W, Math.random() * H, 20 + Math.random() * 120, 10 + Math.random() * 60, Math.random() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 25; i++) {
      let x = Math.random() * W;
      let y = Math.random() * H;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 5; k++) g.lineTo((x += (Math.random() - 0.5) * 60), (y += (Math.random() - 0.5) * 60));
      g.stroke();
    }
  }

  const vline = (xm, color, width) => {
    g.fillStyle = color;
    g.fillRect(W / 2 + xm * m - (width * m) / 2, 0, width * m, H);
  };
  if (!pond) {
  vline(0, '#d62b3a', 0.35); // center line
  vline(-7.6, '#1d4fd8', 0.35); // blue lines
  vline(7.6, '#1d4fd8', 0.35);
  vline(-26.6, '#d62b3a', 0.08); // goal lines
  vline(26.6, '#d62b3a', 0.08);

  const circle = (xm, ym, r, color, fill) => {
    const [px, py] = toPx(xm, ym);
    g.beginPath();
    g.arc(px, py, r * m, 0, Math.PI * 2);
    if (fill) {
      g.fillStyle = color;
      g.fill();
    } else {
      g.strokeStyle = color;
      g.lineWidth = 0.1 * m;
      g.stroke();
    }
  };
  circle(0, 0, 4.5, '#1d4fd8');
  circle(0, 0, 0.3, '#1d4fd8', true);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      circle(sx * 20.5, sy * 6.7, 4.5, '#d62b3a');
      circle(sx * 20.5, sy * 6.7, 0.3, '#d62b3a', true);
      circle(sx * 6, sy * 6.7, 0.3, '#d62b3a', true);
    }
    // Goal creases.
    const [px, py] = toPx(sx * 26.6, 0);
    g.beginPath();
    g.arc(px, py, 1.8 * m, sx > 0 ? Math.PI / 2 : -Math.PI / 2, sx > 0 ? Math.PI * 1.5 : Math.PI / 2);
    g.fillStyle = 'rgba(80, 140, 230, 0.55)';
    g.fill();
  }
  }

  // Start/finish line on the south side, checkered.
  const sq = 0.5 * m;
  const [sx0] = toPx(0, 0);
  const yTop = toPx(0, -RINK.island.halfWidth)[1];
  const yBottom = toPx(0, -RINK.halfWidth)[1];
  for (let y = yTop, row = 0; y < yBottom; y += sq, row++) {
    for (let col = 0; col < 2; col++) {
      g.fillStyle = (row + col) % 2 ? '#111' : '#fff';
      g.fillRect(sx0 - sq + col * sq, y, sq, sq);
    }
  }

  // Painted outline of the cone island.
  const { halfLength: iL, halfWidth: iW } = RINK.island;
  const [ix, iy] = toPx(-iL, iW);
  g.setLineDash([0.8 * m, 0.6 * m]);
  g.strokeStyle = 'rgba(242, 119, 31, 0.8)';
  g.lineWidth = 0.15 * m;
  roundedRectPath(g, ix, iy, iL * 2 * m, iW * 2 * m, 0.5 * m);
  g.stroke();
  g.restore();
  return c;
}

// Scuffed ice that the Zambonis clean as they drive.
function makeFrost(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(214, 222, 230, 0.55)';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) {
    const a = Math.random() * 0.35;
    g.strokeStyle = `rgba(160, 170, 182, ${a})`;
    g.lineWidth = Math.random() * 2 + 0.5;
    const x = Math.random() * w;
    const y = Math.random() * h;
    const ang = Math.random() * Math.PI;
    const len = Math.random() * 30 + 4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  }
  return c;
}

export class Ice {
  constructor(theme = 'arena') {
    this.markings = drawMarkings(theme);
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.markings.width;
    this.canvas.height = this.markings.height;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.reset();
  }

  setTheme(theme) {
    this.markings = drawMarkings(theme);
    this.dirty = true;
  }

  reset() {
    this.frost = makeFrost(this.canvas.width, this.canvas.height);
    this.frostCtx = this.frost.getContext('2d');
    this.dirty = true;
  }

  // Clean a stripe of ice from (x1, y1) to (x2, y2), in race meters.
  resurface(x1, y1, x2, y2) {
    const g = this.frostCtx;
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.strokeStyle = 'rgba(0,0,0,0.9)';
    g.lineCap = 'round';
    g.lineWidth = 2.1 * PX_PER_M;
    g.beginPath();
    g.moveTo(...toPx(x1, y1));
    g.lineTo(...toPx(x2, y2));
    g.stroke();
    g.restore();
    this.dirty = true;
  }

  update() {
    if (!this.dirty) return;
    this.ctx.drawImage(this.markings, 0, 0);
    this.ctx.drawImage(this.frost, 0, 0);
    this.texture.needsUpdate = true;
    this.dirty = false;
  }
}

// Themes: how the big screen dresses the rink. The race itself is the same.
export const THEME_LOOK = {
  arena: { sky: 0x0a1220, fogNear: 70, fogFar: 140 },
  pond: { sky: 0x9fd0ee, fogNear: 90, fogFar: 220 },
  night: { sky: 0x020409, fogNear: 60, fogFar: 130 },
};

// Builds the arena for a theme into a group (removed and rebuilt to switch themes).
export function buildArena(scene, ice, theme = 'arena') {
  const root = new THREE.Group();
  root.name = 'arena';
  scene.add(root);
  const look = THEME_LOOK[theme] ?? THEME_LOOK.arena;
  scene.background = new THREE.Color(look.sky);
  scene.fog = new THREE.Fog(look.sky, look.fogNear, look.fogFar);
  const pond = theme === 'pond';
  const night = theme === 'night';
  const { halfLength: L, halfWidth: W, cornerRadius: R } = RINK;

  // Arena floor and seats.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(220, 160), new THREE.MeshStandardMaterial({ color: pond ? 0xf4f8fc : 0x141b26, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.05;
  root.add(floor);

  const iceMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(L * 2, W * 2),
    new THREE.MeshStandardMaterial({ map: ice.texture, roughness: 0.18, metalness: 0.0 }),
  );
  iceMesh.rotation.x = -Math.PI / 2;
  iceMesh.receiveShadow = true;
  root.add(iceMesh);

  // Boards: white wall with a yellow kick plate, and glass above.
  const t = 0.35;
  const ring = (inner, outer, height, y, material) => {
    const shape = roundedRectShape(L + outer, W + outer, R + outer);
    shape.holes.push(roundedRectShape(L + inner, W + inner, R + inner));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 24 });
    const mesh = new THREE.Mesh(geo, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    mesh.castShadow = true;
    root.add(mesh);
    return mesh;
  };
  if (pond) {
    // Low wooden boards and a snowbank around a backyard pond.
    ring(0, t, 0.7, 0, new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.9 }));
    ring(t, t + 2.5, 0.5, 0, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }));
  } else {
    ring(0, t, 0.25, 0, new THREE.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.6 }));
    ring(0, t, 0.85, 0.25, new THREE.MeshStandardMaterial({ color: 0xf7f9fc, roughness: 0.5 }));
    ring(t - 0.05, t + 0.12, 0.12, 1.1, new THREE.MeshStandardMaterial({ color: 0x2a6fdb, roughness: 0.5 }));
    ring(0.08, 0.14, 1.8, 1.22, new THREE.MeshPhysicalMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.18, roughness: 0.05 }));
  }

  if (pond) buildPondScenery(root);
  else {
  // Crowd: tiers of seats with people in random shirt colors.
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x24324a, roughness: 0.9 });
  const tiers = 7;
  const personGeo = new THREE.BoxGeometry(0.45, 0.7, 0.45);
  const personMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const people = [];
  for (let i = 0; i < tiers; i++) {
    const off = 2.2 + i * 1.3;
    const y = 0.4 + i * 0.75;
    const shape = roundedRectShape(L + off + 1.3, W + off + 1.3, R + off + 1.3);
    shape.holes.push(roundedRectShape(L + off, W + off, R + off));
    const step = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: y, bevelEnabled: false, curveSegments: 16 }), seatMat);
    step.rotation.x = -Math.PI / 2;
    root.add(step);
    // Seat people evenly around this tier's rounded rectangle.
    const r = R + off + 0.65;
    const a = L - R;
    const b = W - R;
    const perimeter = 4 * a + 4 * b + 2 * Math.PI * r;
    const count = Math.floor(perimeter / 0.75);
    for (let k = 0; k < count; k++) {
      if (Math.random() < 0.12) continue; // empty seats
      let d = (k / count) * perimeter;
      let px;
      let pz;
      const segs = [2 * a, (Math.PI * r) / 2, 2 * b, (Math.PI * r) / 2, 2 * a, (Math.PI * r) / 2, 2 * b, (Math.PI * r) / 2];
      let si = 0;
      while (si < 7 && d > segs[si]) d -= segs[si++];
      switch (si) {
        case 0: px = -a + d; pz = b + r; break;
        case 1: px = a + Math.sin(d / r) * r; pz = b + Math.cos(d / r) * r; break;
        case 2: px = a + r; pz = b - d; break;
        case 3: px = a + Math.cos(d / r) * r; pz = -b - Math.sin(d / r) * r; break;
        case 4: px = a - d; pz = -b - r; break;
        case 5: px = -a - Math.sin(d / r) * r; pz = -b - Math.cos(d / r) * r; break;
        case 6: px = -a - r; pz = -b + d; break;
        default: px = -a - Math.cos(d / r) * r; pz = b + Math.sin(d / r) * r;
      }
      people.push([px, y + 0.35, pz]);
    }
  }
  const crowd = new THREE.InstancedMesh(personGeo, personMat, people.length);
  const m4 = new THREE.Matrix4();
  const col = new THREE.Color();
  const shirts = [0xe63946, 0xffffff, 0x1d6fe0, 0xf4b400, 0x222222, 0x2a9d4b, 0xff8fa3, 0x8e44ad];
  people.forEach(([x, y, z], i) => {
    m4.makeTranslation(x, y, z);
    crowd.setMatrixAt(i, m4);
    crowd.setColorAt(i, col.setHex(shirts[Math.floor(Math.random() * shirts.length)]));
  });
  root.add(crowd);
  if (night) {
    // Phone lights twinkling in the stands.
    const lights = people.filter(() => Math.random() < 0.12);
    const glow = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), lights.length);
    lights.forEach(([x, y, z], i) => {
      m4.makeTranslation(x, y + 0.55, z);
      glow.setMatrixAt(i, m4);
    });
    root.add(glow);
  }
  }

  // Cones around the island in the middle.
  const coneGeo = new THREE.ConeGeometry(0.3, 0.8, 16);
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xf2771f, roughness: 0.5 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const { halfLength: iL, halfWidth: iW } = RINK.island;
  const addCone = (x, y) => {
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(x, 0.4, -y);
    cone.castShadow = true;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.12, 16), stripeMat);
    band.position.y = 0.05;
    cone.add(band);
    root.add(cone);
  };
  for (let x = -iL; x <= iL + 0.01; x += 2.125) {
    addCone(x, iW);
    addCone(x, -iW);
  }
  for (let y = -iW + 1.75; y < iW; y += 1.75) {
    addCone(-iL, y);
    addCone(iL, y);
  }

  // Lights.
  root.add(new THREE.HemisphereLight(pond ? 0xeaf6ff : 0xdfefff, pond ? 0x9aa8b8 : 0x1a2333, night ? 0.25 : pond ? 1.7 : 1.4));
  const sun = new THREE.DirectionalLight(night ? 0x9fb6ff : 0xffffff, night ? 0.35 : pond ? 2.6 : 2.2);
  sun.position.set(-12, 40, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 18, bottom: -18, near: 1, far: 90 });
  root.add(sun);
  if (night) {
    // Four warm spotlights on the ice, like a night game.
    for (const [x, z] of [[-18, 8], [18, 8], [-18, -8], [18, -8]]) {
      const spot = new THREE.SpotLight(0xfff0dc, 380, 60, Math.PI / 6, 0.6, 1.6);
      spot.position.set(x * 1.3, 28, z * 1.6);
      spot.target.position.set(x, 0, z);
      root.add(spot, spot.target);
    }
  }
  return root;
}

// Pine trees and a few people in winter coats around an outdoor pond.
function buildPondScenery(root) {
  const { halfLength: L, halfWidth: W } = RINK;
  const needles = new THREE.MeshStandardMaterial({ color: 0x1f5a3a, roughness: 0.9 });
  const snowCap = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const bark = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 1 });
  const cone = new THREE.ConeGeometry(1.6, 4.2, 10);
  const cap = new THREE.ConeGeometry(0.7, 1.4, 10);
  const trunk = new THREE.CylinderGeometry(0.25, 0.3, 1.2, 8);
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * Math.PI * 2;
    const rx = L + 8 + Math.random() * 30;
    const rz = W + 8 + Math.random() * 25;
    const x = Math.cos(a) * rx;
    const z = Math.sin(a) * rz;
    const s = 0.8 + Math.random() * 0.9;
    const tree = new THREE.Group();
    const c = new THREE.Mesh(cone, needles);
    c.position.y = 2.9;
    c.castShadow = true;
    const top = new THREE.Mesh(cap, snowCap);
    top.position.y = 4.6;
    const t = new THREE.Mesh(trunk, bark);
    t.position.y = 0.6;
    tree.add(c, top, t);
    tree.position.set(x, 0, z);
    tree.scale.setScalar(s);
    root.add(tree);
  }
  const coat = new THREE.BoxGeometry(0.5, 0.9, 0.5);
  const coats = [0xe63946, 0x1d6fe0, 0xf4b400, 0x2a9d4b, 0x8e44ad];
  for (let i = 0; i < 40; i++) {
    const side = Math.random() < 0.5 ? 1 : -1;
    const along = Math.random() < 0.7;
    const m = new THREE.Mesh(coat, new THREE.MeshStandardMaterial({ color: coats[i % coats.length] }));
    m.position.set(along ? (Math.random() - 0.5) * L * 1.6 : side * (L + 3 + Math.random()), 0.95, along ? side * (W + 2.2 + Math.random()) : (Math.random() - 0.5) * W);
    m.castShadow = true;
    root.add(m);
  }
}

function numberTexture(num, color, { circle = true } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (circle) {
    g.beginPath();
    g.arc(64, 64, 58, 0, Math.PI * 2);
    g.fillStyle = '#ffffff';
    g.fill();
    g.lineWidth = 10;
    g.strokeStyle = color;
    g.stroke();
  }
  g.fillStyle = circle ? '#0b1f3a' : '#ffffff';
  g.font = '900 84px -apple-system, system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(num), 64, 70);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// A Zamboni-style ice resurfacer facing +x. Original design from boxes.
export function buildZamboni(num, color) {
  const group = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf5f7fa, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1f27, roughness: 0.8 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa4b1, roughness: 0.35, metalness: 0.7 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fd4ff, roughness: 0.1, transparent: true, opacity: 0.5 });
  const box = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    group.add(m);
    return m;
  };

  // Chassis, then the tall snow tank in the middle, driver seat up front, conditioner at the back.
  box(4.2, 0.55, 2.1, body, 0, 0.55, 0);
  box(2.4, 1.25, 2.0, white, -0.35, 1.45, 0); // snow tank
  box(2.42, 0.18, 2.02, body, -0.35, 2.12, 0); // tank lid trim
  box(1.0, 0.45, 2.0, body, 1.5, 1.05, 0); // front cowl
  box(0.6, 0.7, 0.7, dark, 1.05, 1.25, 0.45); // seat back
  box(0.6, 0.15, 0.7, dark, 1.3, 0.95, 0.45); // seat
  const wheel = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 20);
  for (const [x, z] of [[1.3, 1.0], [1.3, -1.0], [-1.2, 1.0], [-1.2, -1.0]]) {
    const w = new THREE.Mesh(wheel, dark);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.42, z);
    group.add(w);
  }
  box(0.5, 0.45, 2.3, steel, -2.25, 0.35, 0); // conditioner
  box(0.12, 0.6, 2.3, body, -2.5, 0.5, 0); // towel bar
  // Canopy posts and roof over the driver.
  // These are hidden while we look through this driver's eyes.
  const cabin = [];
  for (const z of [0.95, -0.95]) cabin.push(box(0.08, 1.3, 0.08, steel, 1.85, 1.85, z));
  cabin.push(box(0.06, 0.75, 1.9, glass, 1.85, 1.6, 0)); // windshield
  cabin.push(box(1.1, 0.08, 2.1, body, 1.4, 2.5, 0)); // roof
  cabin.push(box(0.15, 0.15, 0.3, new THREE.MeshStandardMaterial({ color: 0xffcc33, emissive: 0xffaa00, emissiveIntensity: 1.5 }), 1.4, 2.62, 0)); // beacon

  // Big numbers: on the tank roof (for the top view) and both sides.
  const topNum = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: numberTexture(num, color), transparent: true }));
  topNum.rotation.x = -Math.PI / 2;
  topNum.rotation.z = -Math.PI / 2; // read with the front of the machine pointing up
  topNum.position.set(-0.35, 2.22, 0);
  group.add(topNum);
  for (const side of [1, -1]) {
    const n = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: numberTexture(num, color), transparent: true }));
    n.position.set(-0.35, 1.45, side * 1.01);
    if (side < 0) n.rotation.y = Math.PI;
    group.add(n);
  }

  // Floating tag so numbers read from far away on the jumbotron.
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: numberTexture(num, color), depthTest: false }));
  tag.scale.set(2.4, 2.4, 1);
  tag.position.set(0, 4.3, 0);
  tag.renderOrder = 10;
  group.add(tag);
  cabin.push(tag);
  group.userData.cabin = cabin;

  // Turbo flame out the back, shown while boosting.
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.6, 12),
    new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.85 }),
  );
  flame.rotation.z = Math.PI / 2;
  flame.position.set(-3.3, 0.6, 0);
  flame.visible = false;
  group.add(flame);
  group.userData.flame = flame;

  // Where the driver's eyes are, for the driver cam.
  group.userData.eye = new THREE.Vector3(1.35, 2.05, 0.45);
  return group;
}

// Power-ups and hazards on the ice (see ITEM_KINDS in race.js).
export function buildItem(kind) {
  const g = new THREE.Group();
  if (kind === 'turbo') {
    // A spinning gold bolt on a glowing pad.
    const pad = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.45 }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.03;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.7),
      new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffa400, emissiveIntensity: 1.2, roughness: 0.3 }),
    );
    gem.position.y = 1.1;
    gem.castShadow = true;
    g.add(pad, gem);
    g.userData.spin = gem;
  } else if (kind === 'puddle') {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(1.8, 28),
      new THREE.MeshStandardMaterial({ color: 0x3d8fe0, transparent: true, opacity: 0.55, roughness: 0.02, metalness: 0.2 }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.02;
    m.scale.set(1, 0.75, 1);
    g.add(m);
  } else if (kind === 'slush') {
    const mat = new THREE.MeshStandardMaterial({ color: 0xcfd8e0, roughness: 1 });
    for (let i = 0; i < 7; i++) {
      const lump = new THREE.Mesh(new THREE.SphereGeometry(0.5 + Math.random() * 0.4, 10, 8), mat);
      const a = (i / 7) * Math.PI * 2;
      const r = i ? 0.9 + Math.random() * 0.5 : 0;
      lump.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      lump.scale.y = 0.35;
      g.add(lump);
    }
  } else if (kind === 'puck') {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.25, 20), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 }));
    m.position.y = 0.13;
    m.castShadow = true;
    g.add(m);
    // A bright ring so the puck shows from the top view.
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 24), new THREE.MeshBasicMaterial({ color: 0xe63946 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    g.add(ring);
  }
  return g;
}
