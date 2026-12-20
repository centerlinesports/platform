# Claude skill: Centerline drill links

Lets a coach make a drill or a whole practice in the Claude app (on their own Claude plan, no API
key, no server) and get a link that opens it, drawn and animated, in the planner.

- `centerline-drill-links/SKILL.md`: the skill. Claude writes drill JSON in the same shape as the
  planner's in-app AI (`aiSystem` in shared/planner/ai.js), then runs the embedded `make_link.py`.
- `make_link.py`: JSON → `#drill=` / `#plan=` link. Mirrors `aiBuildDrill` (ai.js) and
  `packDrill`/`linkCode` (share.js): deflate-raw + base64url, so links work on the live site today.
- `build.mjs`: regenerates both from the sport packs (field guides, line kinds, roles).
  Run `node tools/claude-skill/build.mjs` after a pack changes.
- `test.mjs`: for each `samples/*.json`, checks the Python link holds exactly what the planner's own
  AI import would build, and that the link opens the shared preview.
- `centerline-drill-links.zip`: the download coaches upload to Claude (Plugins → Add → Upload plugin, or Customize → Skills → Upload a skill). Served at https://centerlinesports.app/tools/claude-skill/centerline-drill-links.zip.
- `mockup/chat.html`: a sample conversation with working links.

Coach setup steps are in each planner's HOW-TO-USE.md, section 18, "Make drills right in the Claude app".
