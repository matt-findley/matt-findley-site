// Nothing personal or internal in the public repo's site files and docs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SKIP = new Set([".git", "node_modules"]);
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(html|md|json|mjs|js|sh|yml|txt)$/.test(name) && name !== "package-lock.json") files.push(p);
  }
})(ROOT);

const PHONE = /(\+61|\(0\)|\b0)\s?4\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/;
test("no Australian mobile numbers in any text file", () => {
  const hits = files.filter((f) => PHONE.test(readFileSync(f, "utf8"))).map((f) => f.slice(ROOT.length));
  assert.deepEqual(hits, []);
});

test("no third-party scripts on the page", () => {
  const html = readFileSync(join(ROOT, "site/index.html"), "utf8");
  const external = [...html.matchAll(/<script[^>]+src="(https?:[^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(external, []);
});
