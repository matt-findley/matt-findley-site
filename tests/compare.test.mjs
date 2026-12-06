// MFSITE-4: case one shows the before/after Bet Builder comparison.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { serve } from "../scripts/serve.mjs";

let server, browser;
const PORT = 4175, URL_ = `http://127.0.0.1:${PORT}/`;
const FONTS = /fonts\.(googleapis|gstatic)\.com/;

before(async () => {
  server = await serve(PORT);
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
});
after(async () => { await browser?.close(); server?.close(); });

async function open(opts = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...opts });
  await page.route(FONTS, (r) => r.abort());
  await page.goto(URL_, { waitUntil: "load" });
  return page;
}

test("case one holds the comparison, with both clips loading", async () => {
  const page = await open();
  const srcs = await page.$$eval(".case:first-of-type .duel video", (vs) => vs.map((v) => v.getAttribute("src")));
  assert.deepEqual(srcs, ["bb_old.mp4", "bb_new.mp4"]);
  for (const src of srcs) {
    const res = await page.request.get(URL_ + src);
    assert.equal(res.status(), 200, `${src} did not load`);
    assert.ok((await res.body()).length > 100000, `${src} looks empty`);
  }
  // Playwright's own Chromium can't decode H.264; only wait for metadata where the browser can.
  const h264 = await page.evaluate(() => document.createElement("video").canPlayType('video/mp4; codecs="avc1.42E01E"'));
  if (h264) {
    await page.locator("#duel").scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.querySelectorAll("#duel video")].every((v) => v.readyState >= 1), null, { timeout: 10000 });
  }
  await page.close();
});

test("labels read Before and After", async () => {
  const page = await open();
  const tags = await page.$$eval("#duel .tag span", (s) => s.map((x) => x.textContent.trim()));
  assert.deepEqual(tags, ["Before", "After"]);
  await page.close();
});

for (const [w, h] of [[390, 844], [768, 1024], [1440, 900]]) {
  test(`${w}px: comparison fits and phones keep true proportions`, async () => {
    const page = await open({ viewport: { width: w, height: h } });
    await page.locator("#duel").scrollIntoViewIfNeeded();
    const box = await page.locator("#duel").boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= w, `comparison spans ${box.x}–${box.x + box.width}px at ${w}px`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= w, "page scrolls sideways");
    const ratios = await page.$$eval("#duel .dph", (ps) => ps.map((p) => p.clientWidth / p.clientHeight));
    assert.equal(ratios.length, 2);
    for (const r of ratios) assert.ok(Math.abs(r / (432 / 938) - 1) < 0.01, `phone ratio ${r.toFixed(4)}`);
    await page.close();
  });
}

test("motion off: neither clip plays on its own", async () => {
  const page = await open({ reducedMotion: "reduce" });
  await page.locator("#duel").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  const paused = await page.$$eval("#duel video", (vs) => vs.map((v) => v.paused));
  assert.deepEqual(paused, [true, true]);
  await page.close();
});

test("case one wording matches what Matt approved", async () => {
  const page = await open();
  const text = await page.$$eval(".case:first-of-type .pso > div", (ds) => ds.map((d) => d.textContent.replace(/\s+/g, " ").trim()));
  assert.ok(text.some((t) => t.endsWith("My team built a new native app for Unibet (Kindred Sportsbook). Popular Bet Builders put ready-made combos on the home screen and enhanced to the match page. PBB turnover spiked by 179%.")));
  assert.ok(text.some((t) => t.endsWith("A native in-house app my team owns end to end, giving us the flexibility to ship features like Popular Bet Builder quickly and efficiently.")));
  await page.close();
});
