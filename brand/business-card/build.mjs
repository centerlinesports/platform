// Builds the business card from card.html:
//   business-card.pdf        print-ready, 3.5 x 2 in, page 1 front, page 2 back
//   business-card-front.png  2100 x 1200 (600 dpi)
//   business-card-back.png   2100 x 1200 (600 dpi)
// Run from anywhere:  node brand/business-card/build.mjs   (needs Playwright + Chromium)
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

// createRequire honours NODE_PATH, so a globally installed Playwright works too:
//   NODE_PATH=$(npm root -g) node brand/business-card/build.mjs
const { chromium } = createRequire(import.meta.url)("playwright");

const dir = path.dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(path.join(dir, "card.html")).href;

const browser = await chromium.launch();
try {
  // 3.5 x 2 in = 336 x 192 CSS px; scale 6.25 gives 600 dpi.
  const page = await browser.newPage({ viewport: { width: 336, height: 192 }, deviceScaleFactor: 6.25 });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await page.locator(".front").screenshot({ path: path.join(dir, "business-card-front.png") });
  await page.locator(".back").screenshot({ path: path.join(dir, "business-card-back.png") });
  await page.pdf({ path: path.join(dir, "business-card.pdf"), width: "3.5in", height: "2in", printBackground: true });
  console.log("Wrote business-card.pdf, business-card-front.png, business-card-back.png");
} finally {
  await browser.close();
}
