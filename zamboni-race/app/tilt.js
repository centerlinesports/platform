// Tilt controls: turns the phone's orientation into steer and throttle.
// Pure math, no DOM, so it runs under `node --test` too.
//
// Steering is how far the screen's right edge dips below level (like turning
// a steering wheel or rolling the phone). Gas and brake come from tipping the
// top edge away from you (forward = gas) or toward you (back = brake). Both are
// measured from a neutral pose taken when tilt is turned on, at each countdown
// and on Recalibrate, so any comfortable way of holding the phone works.

const DEG = 180 / Math.PI;

// Settings presets: [dead zone, angle for full lock] in degrees.
export const SENSITIVITY = {
  low: { steer: [5, 35], pedal: [8, 30] },
  normal: { steer: [4, 25], pedal: [6, 20] },
  high: { steer: [3, 16], pedal: [4, 14] },
};

// The direction of "up" in the screen's own axes, from a deviceorientation
// event (beta, gamma in degrees) and the screen rotation (0, 90, -90/270, 180).
// x points to the screen's right, y to its top, z out of the glass.
export function screenUp(beta, gamma, screenAngle = 0) {
  const b = (beta || 0) / DEG;
  const g = (gamma || 0) / DEG;
  // World up seen from the device frame (W3C Z-X'-Y'' Euler angles).
  const dx = -Math.sin(g) * Math.cos(b);
  const dy = Math.sin(b);
  const dz = Math.cos(g) * Math.cos(b);
  // Rotate from device axes into screen axes.
  const t = ((screenAngle || 0) * Math.PI) / 180;
  return {
    x: dx * Math.cos(t) - dy * Math.sin(t),
    y: dx * Math.sin(t) + dy * Math.cos(t),
    z: dz,
  };
}

// Two angles in degrees: roll (right edge down is positive) and pitch (how far
// the top edge is raised above level; tipping it away from you lowers it).
export function pose(beta, gamma, screenAngle) {
  const u = screenUp(beta, gamma, screenAngle);
  const clampUnit = (v) => Math.max(-1, Math.min(1, v));
  return { roll: Math.asin(clampUnit(-u.x)) * DEG, pitch: Math.asin(clampUnit(u.y)) * DEG };
}

// Map an angle past a dead zone onto -1..1.
export function shape(angle, dead, full) {
  const a = Math.abs(angle);
  if (a <= dead) return 0;
  return Math.sign(angle) * Math.min(1, (a - dead) / (full - dead));
}

// Steer and throttle from the current pose and the neutral pose.
// steer > 0 turns left (the game's convention); throttle > 0 is gas.
export function tiltInput(now, neutral, sensitivity = 'normal') {
  const s = SENSITIVITY[sensitivity] || SENSITIVITY.normal;
  const roll = shape(now.roll - neutral.roll, ...s.steer);
  const pitch = shape(neutral.pitch - now.pitch, ...s.pedal);
  return { steer: -roll, throttle: pitch };
}

// Keep the neutral steering lean small, so a phone held crooked at the start
// can't leave the car always turning.
export function neutralFrom(p) {
  return { roll: Math.max(-15, Math.min(15, p.roll)), pitch: p.pitch };
}
