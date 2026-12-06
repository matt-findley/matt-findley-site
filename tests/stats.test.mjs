// MFSITE-9: Inside the app's Stats & table step shows the first four stills only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { serve } from "../scripts/serve.mjs";

let server, browser;
const PORT = 4177, URL_ = `http://127.0.0.1:${PORT}/`;
before(async () => {
  server = await serve(PORT);
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
});
after(async () => { await browser?.close(); server?.close(); });

test("Stats & table cycles k_st1 to k_st4, and never asks for k_st5 or k_st6", async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const asked = [];
  page.on("request", (r) => { const m = r.url().match(/k_st\d+\.jpg/); if (m) asked.push(m[0]); });
  await page.goto(URL_, { waitUntil: "load" });
  const btn = page.locator('#frlist button', { hasText: "Stats & table" });
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  const shown = new Set();
  for (let i = 0; i < 24; i++) {
    const src = await page.getAttribute("#fri", "src");
    if (src) shown.add(src.match(/k_st\d+/)?.[0]);
    await page.waitForTimeout(500);
  }
  assert.deepEqual([...shown].filter(Boolean).sort(), ["k_st1", "k_st2", "k_st3", "k_st4"]);
  assert.ok(!asked.some((u) => /k_st[56]\./.test(u)), `asked for ${asked.join(", ")}`);
  await page.close();
});
