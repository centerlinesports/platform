# Centerline Sports brand files

## Business card (`business-card/`)

<img src="business-card/business-card-front.png" width="350"> <img src="business-card/business-card-back.png" width="350">

| File | What it is |
|---|---|
| `card.html` | The source. Card details (name, title, phone, email, address, website) are in the `CARD` block near the top. Leave a value `""` to drop that line. |
| `build.mjs` | Renders `card.html` with Playwright/Chromium |
| `business-card.pdf` | Print-ready, 3.5 × 2 in, page 1 front, page 2 back |
| `business-card-bleed.pdf` | For a print shop: 3.75 × 2.25 in, ⅛ in bleed on every side (trims to 3.5 × 2), page 1 front, page 2 back |
| `business-card-avery-8371.pdf` | Print at home on Avery 8371 (Letter, 10 cards per sheet): page 1 fronts, page 2 backs. Print at 100% / Actual size, double-sided, flip on long edge |
| `business-card-front.png`, `business-card-back.png` | 2100 × 1200 (600 dpi) previews |
| `card.html` sport icons | Same SVGs as the homepage: hockey, the Hockey Officiating sweater, then the other sports |
| `logo.png`, `logo-white.png` | The site logo (`assets/center-line-sports-logo.png`) cropped, plus a white version for the navy back |

To rebuild after editing `card.html`:

```sh
NODE_PATH=$(npm root -g) node brand/business-card/build.mjs   # global Playwright
# or: cd hockey/tests && npm install, then run build.mjs with NODE_PATH=hockey/tests/node_modules
```

Colors match the site: navy `#0B1F3A`, center-line red `#C8102E`, ice blue `#4FA8D8`. Text is Inter (the site font).

The current card leaves phone and street address blank on purpose, so only name, title (Founder), email, and website print.

**Used on the site:** the About page ([`/about/`](https://centerlinesports.app/about/)) shows `business-card-front.png`, tilted. Rebuilding the card updates the About page too, so check it after a rebuild.

Note: everything in this repo is published on centerlinesports.app, so these files are public at `/brand/...` (Kurt OK'd this).

The card replaces the older "Center Line Ice" card that lived in `kurt-crockett/ai/centerlineice/`.
