// MFSITE-8: the api/github summary turns GitHub responses into the panel's figures, and nothing more.
import { test } from "node:test";
import assert from "node:assert/strict";
import { summarise, ALLOWED_KEYS } from "../api/github.mjs";

const commit = (date) => ({ sha: "x", commit: { author: { name: "Someone Private", email: "private@example.com", date }, message: "LCFC-9: secret message" } });
const commits = [
  commit("2026-11-01T02:00:00Z"),
  commit("2026-11-01T13:30:00Z"), // 2 Nov 00:30 in Sydney
  commit("2026-11-01T14:00:00Z"), // 2 Nov in Sydney
  commit("2026-11-03T01:00:00Z"),
];
const pulls = [
  { title: "LCFC-1: First", merged_at: "2026-11-01T03:00:00Z", user: { login: "someone" } },
  { title: "LCFC-2: Second (also LCFC-1)", merged_at: "2026-11-02T03:00:00Z" },
  { title: "LCFC-3: Closed, not merged", merged_at: null },
  { title: "Tidy up", merged_at: "2026-11-03T03:00:00Z" },
];
const languages = { TypeScript: 660, JavaScript: 270, CSS: 60, Shell: 9, Dockerfile: 1 };
const now = new Date("2026-11-03T05:00:00Z");

test("counts commits, days, pull requests and tickets", () => {
  const g = summarise({ commits, pulls, languages, now });
  assert.equal(g.commits, 4);
  assert.equal(g.days, 3);
  assert.equal(g.prs, 4);
  assert.equal(g.merged, 3);
  assert.equal(g.tickets, 2);
});

test("buckets commits by Sydney day and finds the busiest", () => {
  const g = summarise({ commits, pulls, languages, now });
  assert.deepEqual(g.daily, { "2026-11-01": 1, "2026-11-02": 2, "2026-11-03": 1 });
  assert.deepEqual(g.busiest, { date: "2026-11-02", n: 2 });
});

test("language shares: top four, rounded", () => {
  const g = summarise({ commits, pulls, languages, now });
  assert.deepEqual(g.langs, [["TypeScript", 66], ["JavaScript", 27], ["CSS", 6], ["Shell", 1]]);
});

test("returns only the allowed fields, with no titles, names or emails", () => {
  const g = summarise({ commits, pulls, languages, now });
  assert.deepEqual(Object.keys(g).sort(), [...ALLOWED_KEYS].sort());
  const text = JSON.stringify(g);
  for (const leak of ["Someone", "private@", "secret", "First", "Second", "Tidy", "someone", "LCFC-"]) assert.ok(!text.includes(leak), `answer leaks "${leak}"`);
});

test("copes with an empty repo", () => {
  const g = summarise({ commits: [], pulls: [], languages: {}, now });
  assert.equal(g.commits, 0);
  assert.equal(g.days, 0);
  assert.equal(g.busiest, null);
  assert.deepEqual(g.langs, []);
});
