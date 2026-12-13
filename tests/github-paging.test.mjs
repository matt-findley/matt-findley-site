// MFSITE-12: api/github follows GitHub's numeric-address next links, and still refuses other hosts.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

const realFetch = globalThis.fetch;
const B = "https://api.github.com/repos/matt-findley/lcfc-match-centre/";
const NEXT = "https://api.github.com/repositories/123456/commits?per_page=100&page=2";
const page = (body, next) => new Response(JSON.stringify(body), { status: 200, headers: next ? { link: `<${next}>; rel="next"` } : {} });
const c = (d) => ({ commit: { author: { date: d } } });
const fresh = () => import(`../api/github.mjs?t=${Math.random()}`);
const req = () => new Request("https://matt-findley.com/api/github");

beforeEach(() => { process.env.GITHUB_TOKEN = "test-token"; });
afterEach(() => { globalThis.fetch = realFetch; delete process.env.GITHUB_TOKEN; });

test("follows a /repositories/<id>/ next link and counts both pages", async () => {
  const { GET } = await fresh();
  const seen = [];
  globalThis.fetch = async (url) => {
    seen.push(url);
    if (url === `${B}commits?per_page=100`) return page(Array.from({ length: 100 }, () => c("2026-11-01T01:00:00Z")), NEXT);
    if (url === NEXT) return page(Array.from({ length: 75 }, () => c("2026-11-02T01:00:00Z")));
    if (url.startsWith(`${B}pulls`)) return page([]);
    if (url.startsWith(`${B}languages`)) return page({ TypeScript: 1 });
    throw new Error("unexpected " + url);
  };
  const r = await GET(req());
  assert.equal(r.status, 200);
  assert.equal((await r.json()).commits, 175);
  assert.ok(seen.includes(NEXT));
});

test("a /repositories/<id>/ path on another host is still refused", async () => {
  const { GET } = await fresh();
  const seen = [];
  globalThis.fetch = async (url) => {
    seen.push(url);
    if (url.startsWith(`${B}commits`)) return page([], "https://evil.example/repositories/123456/commits?page=2");
    return page(url.includes("languages") ? {} : []);
  };
  const r = await GET(req());
  assert.equal(r.status, 503);
  assert.ok(!seen.some((u) => u.startsWith("https://evil.example")));
});

for (const bad of [
  "https://api.github.com.evil.example/repositories/1/commits?page=2",
  "https://api.github.com@evil.example/repositories/1/commits?page=2",
  "https://evil.example/?u=https://api.github.com/repositories/1/",
  "http://api.github.com/repositories/1/commits?page=2",
  "https://api.github.com/user/repos?page=2",
]) {
  test(`refuses a crafted next link: ${bad}`, async () => {
    const { GET } = await fresh();
    const seen = [];
    globalThis.fetch = async (url) => {
      seen.push(url);
      if (url.startsWith(`${B}commits`)) return page([], bad);
      return page(url.includes("languages") ? {} : []);
    };
    const r = await GET(req());
    assert.equal(r.status, 503);
    assert.ok(seen.every((u) => u.startsWith("https://api.github.com/repos/")), `followed ${seen.join(", ")}`);
  });
}
