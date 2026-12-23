import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pose, shape, tiltInput, neutralFrom } from '../public/tilt.js';

const near = (a, b, eps = 1) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test('flat on a table is level', () => {
  const p = pose(0, 0, 0);
  near(p.roll, 0);
  near(p.pitch, 0);
});

test('portrait: tipping the right edge down rolls right, standing it up raises pitch', () => {
  near(pose(0, 20, 0).roll, 20);
  near(pose(45, 0, 0).pitch, 45);
});

test('landscape both ways: right edge down rolls right', () => {
  // Landscape, home side on the right (screen angle 90): device top points left.
  // Screen-right is the device bottom, which dips as beta (top edge up) grows.
  near(pose(20, 0, 90).roll, 20);
  near(pose(-20, 0, 270).roll, 20);
  near(pose(-20, 0, -90).roll, 20);
  // Held reclined at 40 degrees: in landscape that is gamma.
  near(pose(0, -40, 90).pitch, 40);
  near(pose(0, 40, 270).pitch, 40);
});

test('dead zone and full lock', () => {
  assert.equal(shape(3, 4, 25), 0);
  assert.equal(shape(-30, 4, 25), -1);
  near(shape(14.5, 4, 25), 0.5, 0.01);
});

test('tilt input: right roll steers right (negative), forward is gas, back is brake', () => {
  const neutral = { roll: 0, pitch: 40 };
  assert.equal(tiltInput({ roll: 30, pitch: 40 }, neutral).steer, -1);
  assert.equal(tiltInput({ roll: -30, pitch: 40 }, neutral).steer, 1);
  assert.equal(tiltInput({ roll: 0, pitch: 15 }, neutral).throttle, 1);
  assert.equal(tiltInput({ roll: 0, pitch: 65 }, neutral).throttle, -1);
  const still = tiltInput({ roll: 2, pitch: 42 }, neutral);
  assert.ok(still.steer === 0 && still.throttle === 0, 'inside the dead zone');
});

test('a crooked neutral is capped', () => {
  assert.equal(neutralFrom({ roll: 40, pitch: 30 }).roll, 15);
});
