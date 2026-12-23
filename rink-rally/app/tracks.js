// Track layouts on the same rink. Each track says where the solid things are
// (cone islands, slalom gates, a cross-ice divider), where the start line is,
// and the racing line that laps are measured along.
//
// The Oval is the original track and keeps its original math (see race.js).
// Every other track has a `path`: a closed racing line sampled every PATH_STEP
// meters, starting on the start line and running in the racing direction.
// Progress is the distance along that line, so a lap only counts when it's
// driven the right way round, including the crossing of the figure-8.

export const RINK = {
  halfLength: 30, // 60 m long
  halfWidth: 13, // 26 m wide
  cornerRadius: 8.5,
  // Cones down the middle that the resurfacers drive around (the Oval).
  island: { halfLength: 17, halfWidth: 3.5 },
};

export const PATH_STEP = 0.5;

// Resample a closed polyline every PATH_STEP meters.
function resample(points) {
  const out = [];
  let carry = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let t = carry;
    while (t < len) {
      out.push({ x: a.x + ((b.x - a.x) * t) / len, y: a.y + ((b.y - a.y) * t) / len });
      t += PATH_STEP;
    }
    carry = t - len;
  }
  // Heading of the line at each sample.
  for (let i = 0; i < out.length; i++) {
    const a = out[(i - 1 + out.length) % out.length];
    const b = out[(i + 1) % out.length];
    out[i].h = Math.atan2(b.y - a.y, b.x - a.x);
  }
  return out;
}

// Points along an arc around (cx, cy), from angle a0 to a1 (radians).
function arc(cx, cy, r, a0, a1, step = 0.05) {
  const pts = [];
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step));
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return pts;
}

// Start the closed line at the sample nearest (x, y).
function startAt(points, x, y) {
  let best = 0;
  let bestD = Infinity;
  points.forEach((p, i) => {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return [...points.slice(best), ...points.slice(0, best)];
}

// The oval's lane line, squarer than an ellipse to use the straights.
export function ovalLanePoint(angle, offset = 0) {
  const A = (RINK.halfLength + RINK.island.halfLength) / 2 + 0.5 + offset;
  const B = (RINK.halfWidth + RINK.island.halfWidth) / 2 + offset;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: A * Math.sign(c) * Math.abs(c) ** 0.5, y: B * Math.sign(s) * Math.abs(s) ** 0.5 };
}

function ovalLine(weave) {
  const pts = [];
  for (let a = -Math.PI / 2; a < (Math.PI * 3) / 2 - 1e-9; a += 0.01) {
    const p = ovalLanePoint(a);
    if (weave && p.y > 0 && Math.abs(p.x) <= 18) p.y = weave(p.x);
    pts.push(p);
  }
  return pts;
}

const ovalIsland = { x: 0, y: 0, hl: RINK.island.halfLength, hw: RINK.island.halfWidth };

// ---------- Slalom: gates of cones on the back straight ----------
// Four rows of cones stick out from the boards and from the island in turn,
// so the back straight is a weave. Racing direction there is right to left.
const SLALOM_X = [13.5, 4.5, -4.5, -13.5];
const LANE_IN = RINK.island.halfWidth; // 3.5
const LANE_OUT = RINK.halfWidth; // 13
const slalomGates = SLALOM_X.map((x, i) =>
  i % 2 === 0
    ? { x, y: (LANE_IN + 8) / 2, hl: 0.35, hw: (8 - LANE_IN) / 2 } // from the island: a 5 m gap by the boards
    : { x, y: (8.5 + LANE_OUT) / 2, hl: 0.35, hw: (LANE_OUT - 8.5) / 2 }, // from the boards: a 5 m gap by the island
);
const slalomWeave = (x) => 8.25 + 2.25 * Math.cos((Math.PI * (x - 13.5)) / 9);

// ---------- Figure-8: two cone circles, crossing at center ice ----------
const F8 = { cx: 14, r: 9, island: 4.5 };
function figure8Line() {
  const { cx, r } = F8;
  const d = Math.hypot(cx, 0);
  const t = Math.asin(r / d); // angle between the center line and a crossing line
  const tl = Math.sqrt(d * d - r * r); // crossing line length, center to tangent point
  const T = (sx, sy) => ({ x: sx * tl * Math.cos(t), y: sy * tl * Math.sin(t) });
  const line = (a, b) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.25);
    return Array.from({ length: n }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n }));
  };
  const pts = [];
  // Center to the right circle's lower tangent point, round it anticlockwise,
  // back through the center, round the left circle clockwise.
  pts.push(...line({ x: 0, y: 0 }, T(1, -1)));
  const aR = Math.atan2(T(1, -1).y, T(1, -1).x - cx);
  pts.push(...arc(cx, 0, r, aR, -aR));
  pts.push(...line(T(1, 1), T(-1, -1)));
  const aL = Math.atan2(T(-1, -1).y, T(-1, -1).x + cx);
  pts.push(...arc(-cx, 0, r, aL, -aL - Math.PI * 2));
  pts.push(...line(T(-1, 1), { x: 0, y: 0 }));
  return pts;
}

// ---------- Half rink: cross-ice, with a divider at center ice ----------
const HALF = { cx: -15, island: { hl: 5, hw: 3.5 } };
function halfLine() {
  const x0 = -25;
  const x1 = -5;
  const y0 = -8.25;
  const y1 = 8.25;
  const r = 5;
  return [
    ...arc(x1 - r, y0 + r, r, -Math.PI / 2, 0),
    ...arc(x1 - r, y1 - r, r, 0, Math.PI / 2),
    ...arc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI),
    ...arc(x0 + r, y0 + r, r, Math.PI, (Math.PI * 3) / 2),
  ];
}

function makeTrack(def) {
  const t = { lane: 1, circles: [], rects: [], divider: null, ...def };
  if (def.line) {
    t.path = startAt(resample(def.line()), t.start.x, (t.start.y1 + t.start.y2) / 2);
    t.length = t.path.length * PATH_STEP;
    delete t.line;
  } else t.path = null;
  return t;
}

export const TRACKS = {
  oval: makeTrack({
    id: 'oval',
    name: 'Oval',
    emoji: '⭕',
    blurb: 'Round the cones in the middle. The classic.',
    rects: [ovalIsland],
    start: { x: 0, y1: -RINK.halfWidth, y2: -RINK.island.halfWidth },
  }),
  slalom: makeTrack({
    id: 'slalom',
    name: 'Slalom',
    emoji: '🚧',
    blurb: 'Weave through cone gates on the back straight.',
    rects: [ovalIsland, ...slalomGates],
    gates: slalomGates,
    lane: 0.3,
    aim: 3,
    start: { x: 0, y1: -RINK.halfWidth, y2: -RINK.island.halfWidth },
    line: () => ovalLine(slalomWeave),
  }),
  figure8: makeTrack({
    id: 'figure8',
    name: 'Figure-8',
    emoji: '♾️',
    blurb: 'Two cone circles with a crossing at center ice. Watch out!',
    circles: [
      { x: F8.cx, y: 0, r: F8.island },
      { x: -F8.cx, y: 0, r: F8.island },
    ],
    lane: 0.5,
    grid: { first: 5, rowGap: 6.5, side: 2.4 },
    start: { x: F8.cx, y1: -RINK.halfWidth, y2: -F8.island },
    line: figure8Line,
  }),
  half: makeTrack({
    id: 'half',
    name: 'Half rink',
    emoji: '🥅',
    blurb: 'A short, tight track in one end, behind a center-ice divider.',
    rects: [
      { x: HALF.cx, y: 0, hl: HALF.island.hl, hw: HALF.island.hw },
      { x: 15.5, y: 0, hl: 15.5, hw: 14, wall: true }, // everything past the divider
    ],
    divider: { x: 0 },
    lane: 0.6,
    grid: { first: 3, rowGap: 8, stagger: 0, side: 2.5 },
    start: { x: -12, y1: -RINK.halfWidth, y2: -HALF.island.hw },
    line: halfLine,
  }),
};
export const TRACK_IDS = Object.keys(TRACKS);
export const trackById = (id) => TRACKS[id] ?? TRACKS.oval;

// Where a car is along a path track: the nearest sample to (x, y), searched
// only near the last one, so the figure-8 crossing can't jump to the other half.
export function nearestSample(track, x, y, from = null) {
  const n = track.path.length;
  let best = 0;
  let bestD = Infinity;
  const look = (i) => {
    const p = track.path[((i % n) + n) % n];
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = ((i % n) + n) % n;
    }
  };
  if (from == null) for (let i = 0; i < n; i++) look(i);
  else for (let k = -30; k <= 30; k++) look(from + k); // ±15 m
  return best;
}

// A point on the racing line `ahead` meters past sample i, moved `lane` meters to the left.
export function pathPoint(track, i, ahead = 0, lane = 0) {
  const n = track.path.length;
  const p = track.path[(((i + Math.round(ahead / PATH_STEP)) % n) + n) % n];
  return { x: p.x - Math.sin(p.h) * lane, y: p.y + Math.cos(p.h) * lane, heading: p.h };
}
