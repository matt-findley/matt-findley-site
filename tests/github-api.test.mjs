// MFSITE-8: api/github's request handling, with GitHub mocked (no network).
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

const realFetch = globalThis.fetch;
let seen;
const page = (body, next) => new Response(JSON.stringify(body), { status: 200, headers: next ? { link: `<${next}>; rel="next"` } : {} });
const fresh = async () => import(`../api/github.mjs?t=${Math.random()}`); // a new module each time: no warm cache carried over
const req = (q = "") => new Request(`https://matt-findley.com/api/github${q}`);
const B = "https://api.github.com/repos/matt-findley/lcfc-match-centre/";

beforeEach(() => { seen = []; process.env.GITHUB_TOKEN = "test-token"; });
afterEach(() => { globalThis.fetch = realFetch; delete process.env.GITHUB_TOKEN; });

test("a query string is redirected to the one cached address", async () => {
  const { GET } = await fresh();
  globalThis.fetch = async () => { throw new Error("should not call GitHub"); };
  const r = await GET(req("?bust=1"));
  assert.equal(r.status, 308);
  assert.equal(r.headers.get("location"), "/api/github");
});

test("no token: 503 with no detail and no caching", async () => {
  delete process.env.GITHUB_TOKEN;
  const { GET } = await fresh();
  const r = await GET(req());
  assert.equal(r.status, 503);
  assert.equal(r.headers.get("cache-control"), "no-store");
  assert.deepEqual(await r.json(), { error: "unavailable" });
});

test("follows GitHub's next links, then answers with figures cached for an hour", async () => {
  const { GET } = await fresh();
  const c = (d) => ({ commit: { author: { date: d } } });
  globalThis.fetch = async (url, opts) => {
    seen.push([url, opts.headers.Authorization]);
    if (url === `${B}commits?per_page=100`) return page([c("2026-11-01T01:00:00Z")], `${B}commits?per_page=100&page=2`);
    if (url === `${B}commits?per_page=100&page=2`) return page([c("2026-11-02T01:00:00Z")]);
    if (url.startsWith(`${B}pulls`)) return page([{ title: "LCFC-1: x", merged_at: "2026-11-02T00:00:00Z" }]);
    if (url.startsWith(`${B}languages`)) return page({ TypeScript: 1 });
    throw new Error("unexpected " + url);
  };
  const r = await GET(req());
  assert.equal(r.status, 200);
  assert.match(r.headers.get("cache-control"), /s-maxage=3600/);
  const g = await r.json();
  assert.equal(g.commits, 2);
  assert.equal(g.tickets, 1);
  assert.ok(seen.every(([, auth]) => auth === "Bearer test-token"));
  assert.ok(!JSON.stringify(g).includes("test-token"));
});

test("a next link to another host is refused: 503, token not sent there", async () => {
  const { GET } = await fresh();
  globalThis.fetch = async (url) => {
    seen.push(url);
    if (url.startsWith(`${B}commits`)) return page([], "https://evil.example/steal");
    return page(url.includes("languages") ? {} : []);
  };
  const r = await GET(req());
  assert.equal(r.status, 503);
  assert.ok(!seen.some((u) => u.startsWith("https://evil.example")));
});

test("GitHub failing: 503 with no detail", async () => {
  const { GET } = await fresh();
  globalThis.fetch = async () => new Response("rate limited", { status: 403 });
  const r = await GET(req());
  assert.equal(r.status, 503);
  assert.deepEqual(await r.json(), { error: "unavailable" });
});
