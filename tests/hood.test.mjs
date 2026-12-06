// MFSITE-8: Under the hood shows live figures from /api/github, and falls back quietly.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { serve } from "../scripts/serve.mjs";

let server, browser;
const PORT = 4176, URL_ = `http://127.0.0.1:${PORT}/`;
const FONTS = /fonts\.(googleapis|gstatic)\.com/;
before(async () => {
  server = await serve(PORT);
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
});
after(async () => { await browser?.close(); server?.close(); });

const LIVE = {
  asOf: "2026-12-20T03:05:00Z", commits: 321, days: 54, prs: 90, merged: 88, tickets: 33,
  daily: { "2026-12-18": 9, "2026-12-19": 31 }, busiest: { date: "2026-12-19", n: 31 },
  langs: [["TypeScript", 70], ["JavaScript", 22], ["CSS", 7], ["Shell", 1]],
};

async function open(api) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(FONTS, (r) => r.abort());
  const calls = [];
  page.on("request", (r) => { if (/github\.com/.test(r.url())) calls.push(r.url()); });
  await page.route("**/api/github", api);
  await page.goto(URL_, { waitUntil: "load" });
  await page.locator("#heat").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  return { page, errors, calls };
}

test("live: the panel shows the figures from /api/github", async () => {
  const { page, errors, calls } = await open((r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(LIVE) }));
  await page.waitForFunction(() => /^Live from GitHub/.test(document.querySelector("#ghn").textContent), null, { timeout: 5000 });
  assert.equal(await page.textContent("#ghc"), "321");
  assert.equal(await page.textContent("#ghcd"), "commits in 54 days");
  assert.equal(await page.textContent("#ghp"), "88");
  assert.equal(await page.textContent("#ght"), "33");
  assert.match(await page.textContent("#ghb"), /busiest: 31 on 19 Dec/);
  assert.match(await page.textContent("#ghn"), /^Live from GitHub · updated/);
  assert.match(await page.textContent("#lk"), /TypeScript 70%/);
  const cells = await page.$$eval("#heat i", (is) => is.map((i) => [i.title, i.className]));
  assert.equal(cells.length, 42, "six weeks of days");
  const busy = cells.find(([t]) => t.startsWith("2026-12-19:"));
  if (busy) assert.deepEqual(busy, ["2026-12-19: 31 commits", "l4"]);
  assert.ok(cells.filter(([, c]) => c === "x").length >= 1, "days before the first commit are hidden");
  assert.deepEqual(errors, []);
  assert.deepEqual(calls, [], "the browser must not call GitHub");
  await page.close();
});

test("fallback: a failing /api/github leaves the built-in figures, no errors", async () => {
  const { page, errors } = await open((r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
  await page.waitForTimeout(500);
  assert.equal(await page.textContent("#ghc"), "175");
  assert.equal(await page.textContent("#ghn"), "Figures from the repository on 6 December 2026.");
  assert.deepEqual(errors, []);
  await page.close();
});

test("fallback: a malformed answer is ignored", async () => {
  const { page, errors } = await open((r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"commits":"<img src=x onerror=alert(1)>"}' }));
  assert.equal(await page.textContent("#ghc"), "175");
  assert.deepEqual(errors, []);
  await page.close();
});
