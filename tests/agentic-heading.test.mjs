// MFSITE-11: the Agentic page heading leads with the value; "Forget the title" is gone.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { serve } from "../scripts/serve.mjs";

let server, browser;
const PORT = 4179;
before(async () => {
  server = await serve(PORT);
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
});
after(async () => { await browser?.close(); server?.close(); });

test("the Agentic heading reads only \"Here's what changes.\"", async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${PORT}/#agentic`, { waitUntil: "load" });
  assert.equal((await page.textContent("#agentic h2")).trim(), "Here's what changes.");
  assert.ok(!(await page.content()).includes("Forget the"), "Forget the title is still on the page");
  await page.close();
});
