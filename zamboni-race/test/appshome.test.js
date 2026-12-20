// public/appshome.js (the ⌂ Apps button) is a copy of shared/apps-home.js, which the
// planners and Golf use too. Edit the shared file, then copy it here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('public/appshome.js matches shared/apps-home.js', () => {
  const shared = readFileSync(new URL('../../shared/apps-home.js', import.meta.url), 'utf8');
  const copy = readFileSync(new URL('../public/appshome.js', import.meta.url), 'utf8');
  assert.equal(copy, shared, 'Copy shared/apps-home.js to zamboni-race/public/appshome.js');
});
