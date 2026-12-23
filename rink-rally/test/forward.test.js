// The game used to live at another address. Old links, QR codes and Home Screen icons go through the
// small forwarding pages there, and they must keep the room code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const old = new URL('../../zamboni-race/', import.meta.url);

for (const f of ['index.html', 'app/index.html', 'app/host.html', 'app/play.html', 'app/help.html', 'app/poster.html']) {
  test(`the old ${f} forwards to a page that exists, with the room code`, () => {
    const at = new URL(f, old);
    const [, to] = readFileSync(at, 'utf8').match(/location\.replace\('([^']+)' \+ location\.search \+ location\.hash\)/);
    assert.ok(existsSync(new URL(to, at)), to);
  });
}
