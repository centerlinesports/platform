import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { VERSION, CHANGES, compareVersions, unseenChanges } from '../src/version.js';

test('the version matches the newest change and package.json', async () => {
  assert.equal(CHANGES[0].version, VERSION);
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url)));
  assert.equal(pkg.version, VERSION);
});

test('changes are listed newest first, each with items', () => {
  for (let i = 1; i < CHANGES.length; i++) assert.equal(compareVersions(CHANGES[i - 1].version, CHANGES[i].version), 1);
  for (const c of CHANGES) assert.ok(c.items.length && c.title && /^\d{4}-\d\d-\d\d$/.test(c.date));
});

test('compareVersions compares numbers, not text', () => {
  assert.equal(compareVersions('1.10.0', '1.9.2'), 1);
  assert.equal(compareVersions('1.2', '1.2.0'), 0);
  assert.equal(compareVersions('0.9.9', '1.0.0'), -1);
});

test('What\'s new shows unseen versions once, and the newest on a first visit', () => {
  assert.deepEqual(unseenChanges(null).map((c) => c.version), [VERSION]);
  assert.deepEqual(unseenChanges(VERSION), []);
  assert.ok(unseenChanges('0.0.1').length === CHANGES.length);
});
