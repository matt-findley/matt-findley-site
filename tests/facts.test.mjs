// Every career number on the page matches content/facts.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
const text = html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const facts = JSON.parse(readFileSync(new URL("../content/facts.json", import.meta.url), "utf8"));

for (const [key, value] of Object.entries(facts.must)) {
  test(`fact "${key}" appears: ${value}`, () => assert.ok(text.includes(value), `"${value}" is missing from the page`));
}
for (const value of facts.never) {
  test(`retired wording is gone: ${value}`, () => assert.ok(!text.includes(value), `"${value}" is back on the page`));
}
