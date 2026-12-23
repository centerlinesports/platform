# All-features page

`list.py` holds every feature by category. From it, `build.sh` writes:

- `/features/all/index.html`, the page with category tabs and search
- `/features/center-line-sports-features.pdf`, the same list to download
- the total in the "Want the whole list?" box on `/features/`

**When a feature goes live or changes:** edit `list.py`, run `tools/features/build.sh`, and commit what changed. The totals are counted from the list. Tag a feature `N` (Coming) while it isn't live, and the site leaves it out.

**Videos:** the `watch(...)` lines link a feature to a tutorial by its id. The build stops if a tutorial or feature name no longer exists.

Needs Python 3, Node with Playwright, and the Inter font.
