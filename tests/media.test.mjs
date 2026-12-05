// Every media file is used, exists and is within budget.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, extname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = fileURLToPath(new URL("../site/", import.meta.url));
const html = readFileSync(join(SITE, "index.html"), "utf8");
const media = readdirSync(SITE).filter((f) => f !== "index.html");
const BUDGET = { ".mp4": 8 * 1024 * 1024, ".jpg": 400 * 1024, ".png": 400 * 1024 };

test("every file the page links to exists", () => {
  const refs = [...html.matchAll(/(?:src|poster|href)="([a-z0-9_-]+\.(?:jpg|png|mp4|svg))"/g)].map((m) => m[1]);
  assert.deepEqual(refs.filter((r) => !existsSync(join(SITE, r))), []);
});

test("every media file is used by the page", () => {
  assert.deepEqual(media.filter((f) => !html.includes(basename(f, extname(f)))), []);
});

for (const f of media) {
  const limit = BUDGET[extname(f)];
  test(`${f} is an allowed type within budget`, () => {
    assert.ok(limit, `${f}: only ${Object.keys(BUDGET).join(", ")} files belong in site/`);
    assert.ok(statSync(join(SITE, f)).size <= limit, `${f} is over ${limit / 1024 / 1024 >= 1 ? limit / 1024 / 1024 + " MB" : limit / 1024 + " KB"}`);
  });
}
