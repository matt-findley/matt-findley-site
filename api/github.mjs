// MFSITE-8: live figures for the Under the hood panel.
// Runs on Vercel, server side. Reads the private LCFC repo with a read-only token kept in Vercel
// (GITHUB_TOKEN) and returns aggregate figures only: no titles, names, emails or token.

const REPO = "matt-findley/lcfc-match-centre";
const TZ = "Australia/Sydney";
const MAX_PAGES = 30; // 3,000 items; past that the figures would be wrong, so we fail instead
const TIMEOUT_MS = 8000;
const HOUR = 3600e3;
let memo = null; // warm-instance cache: GitHub is called at most once an hour per instance

export const ALLOWED_KEYS = ["asOf", "commits", "days", "prs", "merged", "tickets", "daily", "busiest", "langs"];

const DAY = new Intl.DateTimeFormat("en-AU", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const sydDay = (iso) => {
  const p = Object.fromEntries(DAY.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
};

// Pure: GitHub responses in, the panel's figures out. Exported for tests.
export function summarise({ commits, pulls, languages, now = new Date() }) {
  const daily = {};
  for (const c of commits) {
    const when = c?.commit?.author?.date || c?.commit?.committer?.date;
    if (!when) continue;
    const d = sydDay(when);
    daily[d] = (daily[d] || 0) + 1;
  }
  const dates = Object.keys(daily).sort();
  const first = dates[0];
  const today = sydDay(now.toISOString());
  const days = first ? Math.round((Date.parse(today) - Date.parse(first)) / 864e5) + 1 : 0;
  let busiest = null;
  for (const d of dates) if (!busiest || daily[d] > busiest.n) busiest = { date: d, n: daily[d] };

  const mergedPulls = pulls.filter((p) => p && p.merged_at);
  const keys = new Set();
  for (const p of mergedPulls) for (const k of String(p.title || "").match(/\bLCFC-\d+\b/g) || []) keys.add(k);

  const total = Object.values(languages || {}).reduce((a, b) => a + b, 0) || 1;
  const langs = Object.entries(languages || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, bytes]) => [String(name).slice(0, 24), Math.max(1, Math.round((bytes / total) * 100))]);

  return {
    asOf: now.toISOString(),
    commits: commits.length,
    days,
    prs: pulls.length,
    merged: mergedPulls.length,
    tickets: keys.size,
    daily,
    busiest,
    langs,
  };
}

async function getAll(path, token) {
  const out = [];
  let url = `https://api.github.com/repos/${REPO}/${path}${path.includes("?") ? "&" : "?"}per_page=100`;
  const base = `https://api.github.com/repos/${REPO}/`;
  for (let i = 0; url; i++) {
    if (i >= MAX_PAGES) throw new Error("too many pages");
    // GitHub's next links may use the repo's numeric address (/repositories/<id>/), so accept that too; never any other host.
    if (!url.startsWith(base) && !/^https:\/\/api\.github\.com\/repositories\/\d+\//.test(url)) throw new Error("unexpected next link");
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "matt-findley.com" }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`github ${res.status}`);
    const page = await res.json();
    if (Array.isArray(page)) out.push(...page); else return page;
    const next = (res.headers.get("link") || "").match(/<([^>]+)>;\s*rel="next"/);
    url = next ? next[1] : null;
  }
  return out;
}

const json = (body, status, cache) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": cache },
});

export async function GET(request) {
  // One cache entry only: any query string is redirected to the bare path, so it can't be used to skip the cache.
  const url = new URL(request.url);
  if (url.search) return new Response(null, { status: 308, headers: { Location: "/api/github", "Cache-Control": "public, s-maxage=86400" } });
  const token = process.env.GITHUB_TOKEN;
  if (!token) return json({ error: "unavailable" }, 503, "no-store");
  const cache = "public, s-maxage=3600, stale-while-revalidate=86400";
  if (memo && Date.now() - memo.at < HOUR) return json(memo.body, 200, cache);
  try {
    const [commits, pulls, languages] = await Promise.all([getAll("commits", token), getAll("pulls?state=all", token), getAll("languages", token)]);
    memo = { at: Date.now(), body: summarise({ commits, pulls, languages }) };
    return json(memo.body, 200, cache);
  } catch {
    if (memo) return json(memo.body, 200, "public, s-maxage=300");
    return json({ error: "unavailable" }, 503, "s-maxage=300");
  }
}
