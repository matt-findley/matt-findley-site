// The page loads cleanly at phone, tablet and laptop widths.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { serve } from "../scripts/serve.mjs";

let server, browser;
const PORT = 4174, URL_ = `http://127.0.0.1:${PORT}/`;
const FONTS = /fonts\.(googleapis|gstatic)\.com/;

before(async () => {
  server = await serve(PORT);
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
});
after(async () => { await browser?.close(); server?.close(); });

for (const [w, h] of [[390, 844], [768, 1024], [1440, 900]]) {
  for (const scheme of ["light", "dark"]) {
    test(`${w}px ${scheme}: no script errors, no sideways scroll`, async () => {
      const page = await browser.newPage({ viewport: { width: w, height: h }, colorScheme: scheme });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => { if (m.type() === "error" && !FONTS.test(m.text()) && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
      await page.route(FONTS, (r) => r.abort());
      await page.goto(URL_, { waitUntil: "load" });
      await page.waitForTimeout(600);
      assert.deepEqual(errors, []);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(sw <= w, `page is ${sw}px wide at a ${w}px viewport`);
      await page.close();
    });
  }
}

test("motion and theme switches work without errors", async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(FONTS, (r) => r.abort());
  await page.goto(URL_);
  await page.click("#motion");
  assert.equal(await page.getAttribute("#motion", "aria-pressed"), "false");
  await page.click("#theme");
  assert.ok(["light", "dark"].includes(await page.evaluate(() => document.documentElement.dataset.theme)));
  assert.deepEqual(errors, []);
  await page.close();
});

test("bet builder: picking a pre-pack and placing a bet shows a receipt", async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await page.route(FONTS, (r) => r.abort());
  await page.goto(URL_);
  await page.click('.pack[data-p="0"]');
  assert.match(await page.textContent("#place"), /Place bet · \d+\.\d\d/);
  await page.click("#place");
  assert.match(await page.textContent(".rcpt h3"), /Bet placed/);
  await page.close();
});
