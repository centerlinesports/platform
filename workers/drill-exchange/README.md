# Drill exchange relay (Cloudflare Worker)

The practice planners are a static GitHub Pages site, so a coach's app can't write to the shared
drill list itself. This Worker does it: it keeps a GitHub token as a **Worker secret** and adds each
shared drill to `exchange/<sport>.json` in this repo, then GitHub Pages serves the new list.
Drills go live right away (Kurt's choice, 2026-12-19); three reports hide a drill until Kurt looks.

Free: Cloudflare's free Workers plan allows 100,000 requests a day.

---

## Contents

- [One-time setup (about 10 minutes, all in the browser)](#one-time-setup-about-10-minutes-all-in-the-browser)
- [What it accepts](#what-it-accepts)
- [Test](#test)

---

## One-time setup (about 10 minutes, all in the browser)

1. **GitHub token.** github.com → your picture → Settings → Developer settings → Personal access
   tokens → **Fine-grained tokens** → Generate new token.
   - Name: `drill-exchange`. Expiration: 1 year (set a reminder to renew it).
   - Resource owner: **centerlinesports**. Repository access: **Only select repositories** → `platform`.
   - Permissions → Repository permissions → **Contents: Read and write**. Nothing else.
   - Generate, and copy the token (it starts `github_pat_`). Don't paste it anywhere but step 3.
2. **Worker.** dash.cloudflare.com → **Workers & Pages** → Create → **Create Worker** (Hello World)
   → name it `drill-exchange` → Deploy. Then **Edit code**, delete what's there, paste all of
   [`worker.js`](worker.js) and click **Deploy**.
3. **Secret.** In the Worker: **Settings → Variables and Secrets → Add** → Type **Secret**,
   name `GITHUB_TOKEN`, value the token → Deploy.
4. Open the Worker's address (`https://drill-exchange.<your-subdomain>.workers.dev`). It should
   show `{"ok":true,"service":"drill-exchange","ready":true}`.
5. Put that address in the `"api"` field of every `exchange/<sport>.json` (hockey, basketball,
   lacrosse, volleyball and baseball today; or send it to Claude). The apps read it from there, so
   no app release is needed to change it.

**Updating the Worker:** paste the new `worker.js` in Edit code → Deploy. The secret stays. Do this whenever a sport is added to `SPORTS` in `worker.js` (the live Worker
refuses shares for a sport it doesn't know yet).

## What it accepts

- `POST /submit` `{sport, d, ages, tags, by, team, own, hp}`: `d` is a packed drill (the same short
  form as drill links). It is cleaned by `cleanPacked` (a copy of `shared/planner/drillclean.js`
  between the BEGIN/END lines; `test.mjs` fails if they differ), text with web links or emails is
  refused, a drill must be under 40,000 characters, the same drawing twice is not added again, and
  one address can share 6 drills an hour. `hp` is a hidden box only bots fill in.
- `POST /report` `{sport, id, why}`: adds a report; at 3 the drill gets `hidden: true` (unless Kurt
  marked it `kept`). Kurt unlists or keeps it from the app's Exchange admin.
- Commits go to `main` as the token's owner, one per shared drill, under `exchange/` only (no CI
  runs for that folder).

## Test

`node workers/drill-exchange/test.mjs` (fake GitHub; no network).
