// Renders scripts/og-image.html to assets/og-image.png (1200 x 630), the image shown in link previews.
// Needs Playwright: npm i -D playwright && npx playwright install chromium
const path = require("path");
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto("file://" + path.join(__dirname, "og-image.html"));
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(__dirname, "..", "assets", "og-image.png") });
  await b.close();
  console.log("assets/og-image.png written");
})();
