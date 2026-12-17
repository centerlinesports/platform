# Shared code

Code that more than one Center Line Sports app uses.

## gist-sync.js: sync between devices

Keeps an app's records the same on a user's iPhone, iPad and Mac through one
secret GitHub Gist in their own account, encrypted on the device. No server,
no account with us. Used by Hockey and Soccer; Golf can adopt it the same way.

**Editing:** this file is the one to change. Hockey and soccer inline their
copies at `hockey/src/gistsync.js` and `soccer/src/gistsync.js` (their one-file
builds work offline and from `file://`, so they can't load it from here).
After a change:

```
cp shared/gist-sync.js hockey/src/gistsync.js
cp shared/gist-sync.js soccer/src/gistsync.js
node hockey/build.mjs && node soccer/build.mjs
```

The builds (and CI) fail if a copy differs from this file. Every top-level
name starts with `gs`/`GS` so it can't clash with app code in one script.

**Using it in an app:** describe the collections and how to apply a merge;
see `hockey/src/sync.js` for a full example.

```js
const sync = createGistSync({
  key: 'myApp.sync.v1', file: 'my-app-sync.json', desc: 'My App sync (encrypted)', app: 'MyApp',
  collections: [{ kind: 'r', name: 'rounds', time: r => r.updated, norm: normRound }],
  local: () => ({ rounds: db.rounds }),
  apply: (data) => { db.rounds = data.rounds; save(); render(); },
  status: msg => showNotice(msg), toast, render: () => renderSyncBox(),
});
sync.boot();            // on start: setup links, polling, sync on show/hide
sync.schedule();        // after each local save
```

Each record needs a stable `id` and a time field. `norm` must be idempotent
(it fills defaults), because the merge compares hashes of normalised records.
How it works is described under "Sync" in `hockey/README.md`.
