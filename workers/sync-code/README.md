# Sync-code server (Cloudflare Worker + KV)

Lets a coach sync plans between devices with a short **sync code** (like `7KQ2-M9XA-...`) instead of a
GitHub account. It's the 🟢 Simple → 🔢 Sync code option in Settings → 💾 Data & sync of every planner.

**Status: mockup.** The apps point at `SYNC_CODE_API` in `shared/planner/sync.js`, which is `'demo'`
(codes are kept in the browser's own storage) until this Worker is deployed. After deploying, put the
Worker's address there and rebuild the planners.

## How it keeps data private

- The code never leaves the device. PBKDF2-SHA-256 (210,000 rounds) turns it into two unrelated
  256-bit values: the AES-GCM key and a secret that, hashed with the app name, becomes the **box id**.
- The app encrypts (and compresses) the sync file on the device, then sends only the box id and the
  ciphertext. The Worker can't read plans, and can't work back from a box id to the code.
- One code works in every planner (each sport has its own box). A small marker box tells a joining
  device that a code really exists, so a typo says "no plans for that code".
- Merging is the same item-by-item, three-way merge as GitHub sync (`gsMergeList` in
  `shared/gist-sync.js`); only the place the file is stored differs.

## One-time setup (about 10 minutes, in the browser)

1. dash.cloudflare.com → **Storage & Databases → KV** → **Create** a namespace called `sync-boxes`.
2. **Workers & Pages** → Create → **Create Worker** (Hello World) → name it `sync-code` → Deploy.
   Then **Edit code**, replace it with all of [`worker.js`](worker.js), and **Deploy**.
3. In the Worker: **Settings → Bindings → Add → KV namespace**, variable name `BOXES`, namespace
   `sync-boxes` → Deploy.
4. Optional: **Settings → Variables** → `ORIGINS` = `https://centerlinesports.app` so only the site
   can call it.
5. Open `https://sync-code.<your-subdomain>.workers.dev`. It should show
   `{"ok":true,"service":"sync-code","ready":true}`. Send that address to Claude (or put it in
   `SYNC_CODE_API`).

## Limits and cost

- Workers free plan: 100,000 requests a day. **KV free plan: 1,000 writes a day** (and 100,000
  reads). Each sync that changes something is one write, so the apps wait 20 seconds after an edit
  before pushing, which makes a burst of edits one write. That's roughly 30 to 50 busy coaches a
  day on the free plan. Past that, Workers Paid ($5 a month) includes millions of KV writes, or the
  storage can move to D1 or a Durable Object with the same API.
- A file can be up to 1 MB. Boxes nobody writes to for 400 days are deleted automatically.
- 20 writes a minute per address (best effort).

## API

- `GET /v1/box/<id>`: the file with an `ETag`; `If-None-Match` gives 304 when unchanged; 404 if none.
- `PUT /v1/box/<id>`: store a sealed sync file (`{format:1, iv, data, ...}` only). `If-None-Match: *`
  only creates; `If-Match` only replaces that version (412 otherwise).
- `DELETE /v1/box/<id>`: Advanced → Sync server → **Delete my synced data from the server**.

## Test

`node workers/sync-code/test.mjs` (fake KV; no network).
