// MFSITE-10: the Agentic workflow section and its nav tab.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { serve } from "../scripts/serve.mjs";

let server, browser;
const PORT = 4178, URL_ = `http://127.0.0.1:${PORT}/`;
before(async () => {
  server = await serve(PORT);
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
});
after(async () => { await browser?.close(); server?.close(); });

async function open(w, h, opts = {}, hash = "") {
  const page = await browser.newPage({ viewport: { width: w, height: h }, ...opts });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(URL_ + hash, { waitUntil: "load" });
  return { page, errors };
}

for (const [w, h] of [[390, 844], [1440, 900]]) {
  test(`${w}px: the Agentic tab is visible and leads to the section`, async () => {
    const { page, errors } = await open(w, h);
    const tab = page.locator("nav a.agw-tab");
    assert.ok(await tab.isVisible(), "tab hidden");
    assert.match(await tab.innerText(), w <= 600 ? /^\s*Agentic\s*$/ : /Agentic workflow/);
    await tab.click();
    await page.waitForFunction(() => location.hash === "#agentic" && document.querySelector("#agentic").checkVisibility(), null, { timeout: 5000 });
    assert.equal(await page.locator("header.hero").isVisible(), false);
    assert.deepEqual(errors, []);
    await page.close();
  });
}

test("the section is its own view: hidden in the main flow, shown alone at #agentic", async () => {
  const { page, errors } = await open(1440, 900);
  assert.equal(await page.locator("#agentic").isVisible(), false, "visible in the main flow");
  assert.ok(await page.locator("#work").isVisible());
  await page.locator("nav a.agw-tab").click();
  await page.waitForFunction(() => location.hash === "#agentic");
  assert.ok(await page.locator("#agentic").isVisible());
  for (const id of ["#top", "#career", "#work", "#lead", "#personal", "#builder"]) assert.equal(await page.locator(id).isVisible(), false, `${id} still showing`);
  assert.equal(await page.getAttribute("nav a.agw-tab", "aria-current"), "page");
  await page.locator(".agw-back").click();
  await page.waitForFunction(() => !document.querySelector("#agentic").checkVisibility());
  assert.ok(await page.locator("#work").isVisible());
  await page.goto(URL_ + "#agentic", { waitUntil: "load" });
  assert.ok(await page.locator("#agentic").isVisible(), "direct link to #agentic");
  await page.evaluate(() => { location.hash = "#career"; });
  await page.waitForFunction(() => document.querySelector("#career").checkVisibility());
  assert.equal(await page.locator("#agentic").isVisible(), false);
  assert.deepEqual(errors, []);
  await page.close();
});

test("tapping a card flips it to With me", async () => {
  const { page } = await open(1440, 900, { reducedMotion: "reduce" }, "#agentic");
  const card = page.locator(".agw-sw").first();
  await card.scrollIntoViewIfNeeded();
  assert.equal(await card.getAttribute("aria-pressed"), "false");
  await card.click();
  assert.equal(await card.getAttribute("aria-pressed"), "true");
  assert.match(await card.locator(".agw-q i").innerText(), /with me/i);
  await page.close();
});

test("the right diagram shows at each width, with an accessible name", async () => {
  for (const [w, wide, tall] of [[1440, true, false], [390, false, true]]) {
    const { page } = await open(w, 900, {}, "#agentic");
    assert.equal(await page.locator(".agw-wide").isVisible(), wide, `${w}px wide`);
    assert.equal(await page.locator(".agw-tall").isVisible(), tall, `${w}px tall`);
    assert.match(await page.getAttribute("#agwflow", "aria-label"), /Define.*Build.*Verify.*Ship/s);
    assert.equal(await page.getAttribute("#agwflow", "role"), "img");
    await page.close();
  }
});

test("motion off: diagram paused, cards don't flip on their own", async () => {
  const { page } = await open(1440, 900, { reducedMotion: "reduce" }, "#agentic");
  await page.locator("#agwshift").scrollIntoViewIfNeeded();
  await page.waitForTimeout(3800);
  const pressed = await page.$$eval(".agw-sw", (bs) => bs.map((b) => b.getAttribute("aria-pressed")));
  assert.deepEqual(pressed, ["false", "false", "false", "false"]);
  await page.locator("#agwflow").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const paused = await page.$$eval(".agw-svg", (vs) => vs.map((v) => v.animationsPaused()));
  assert.deepEqual(paused, [true, true]);
  await page.close();
});

for (const [w, h] of [[390, 844], [768, 1024], [1440, 900]]) {
  test(`${w}px: no sideways scroll`, async () => {
    const { page } = await open(w, h, {}, "#agentic");
    await page.locator("#agwflow").scrollIntoViewIfNeeded();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "page scrolls sideways");
    await page.close();
  });
}

test("motion on: the diagram runs on screen, and the Motion switch pauses it", async () => {
  const { page } = await open(1440, 900, {}, "#agentic");
  await page.locator("#agwflow").scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  assert.deepEqual(await page.$$eval(".agw-svg", (vs) => vs.map((v) => v.animationsPaused())), [false, false]);
  await page.evaluate(() => document.querySelector("#motion").click());
  assert.deepEqual(await page.$$eval(".agw-svg", (vs) => vs.map((v) => v.animationsPaused())), [true, true]);
  await page.evaluate(() => { location.hash = "#top"; });
  await page.evaluate(() => document.querySelector("#motion").click());
  await page.waitForTimeout(400);
  assert.deepEqual(await page.$$eval(".agw-svg", (vs) => vs.map((v) => v.animationsPaused())), [true, true], "paused while off screen");
  await page.close();
});

test("a flipped card hides its Today text from screen readers", async () => {
  const { page } = await open(1440, 900, { reducedMotion: "reduce" }, "#agentic");
  const card = page.locator(".agw-sw").first();
  await card.click();
  assert.equal(await card.locator(".agw-b").getAttribute("aria-hidden"), "true");
  assert.equal(await card.locator(".agw-a").getAttribute("aria-hidden"), "false");
  await page.close();
});
