# MFSITE-8: Keep the Under the hood GitHub figures live

Issue: https://findley-labs.atlassian.net/browse/MFSITE-8
Approach agreed with Matt in chat (6 Dec 2026): a Vercel server function reads GitHub; the page reads the function.

## What changes

### New: `api/github.mjs` (Vercel function, Node)
- Reads `matt-findley/lcfc-match-centre` with `process.env.GITHUB_TOKEN`, using the GitHub REST API. The token is read-only and covers this one repo.
- Makes three kinds of call:
  - All commits on the default branch (paged, 100 at a time)
  - All pull requests, any state (paged)
  - `/languages`
- A pure `summarise({commits, pulls, languages, now})` function builds the answer. It is exported so tests can run it without the network. The answer holds only these fields:
  - `asOf`: ISO time
  - `commits`
  - `days`: first commit to today, inclusive
  - `prs`, `merged`
  - `tickets`: distinct `LCFC-<n>` keys in merged PR titles. Titles are used to count only and are never returned.
  - `daily`: `{YYYY-MM-DD: n}`, dates in Sydney time
  - `busiest`: `{date, n}`
  - `langs`: `[[name, percent]]`, top 4, rounded
- Caching: `Cache-Control: s-maxage=3600, stale-while-revalidate=86400`, so GitHub is called at most about once an hour, at Vercel's edge.
- Errors:
  - No token, or GitHub fails: answer `503 {"error":"unavailable"}` with no detail.
  - The token never appears in any answer or log.
- No new npm dependencies: it uses the built-in `fetch`.

### `site/index.html`, Under the hood
- Keeps the current numbers as the built-in fallback, updated to today's figures: 175 commits, 54 merged PRs, 17 tickets. These are the fallback only; Matt can say if he'd rather keep the old ones.
- On first view of the panel, it fetches `/api/github` (same origin), then updates:
  - the commits figure and its "in N days" wording
  - the pull request figure
  - tickets shipped
  - the heatmap: the last 6 weeks up to today, Monday to Sunday, same colour scale
  - the busiest-day caption
  - the language bar
- Footnote:
  - When live: "Live from GitHub · updated 14:05" (the `asOf` time, Sydney).
  - On fallback: "Figures from the repository on 6 December 2026."
- If the fetch fails or the answer looks wrong, the page keeps the fallback silently, with no console error.
- The counters still animate with motion on and jump straight to the value with motion off, as they do now.
- Removes the unused `P` list of PR titles from the script.
- "5 weeks from first commit to live" is unchanged.

### `content/facts.json`
- Remove `"commits": "149"` from `must`. It changes on its own now.

### `CLAUDE.md`, Rules
- Change "The only outside requests are Google Fonts." to: "The only outside requests from the page are Google Fonts. The `api/github` function may read GitHub server side with a read-only token stored in Vercel; it returns only aggregate figures."

### `vercel.json`
- No change expected. Vercel picks up `api/` next to the `site` output. I'll confirm on the preview deployment: `/api/github` should answer 503 until the token is added.

## Checks added (new files only)
1. `tests/github.test.mjs` (unit, no network). Fixture commits, pulls and languages go into `summarise()`, and the test checks:
   - the exact counts
   - Sydney day bucketing across midnight UTC
   - the busiest day
   - language shares
   - that the answer has exactly the allowed keys and no title, email or author text
2. `tests/hood.test.mjs` (Playwright):
   - With `/api/github` routed to a fixture answer, the panel shows the fixture's commits, PRs, tickets, busiest-day caption and the "Live from GitHub" footnote.
   - With it routed to 503, the panel shows the fallback figures and date, with no page errors.

Existing tests are unchanged. The existing page check already ignores "Failed to load resource", which is how the local server's missing `/api/github` shows up.

## What Matt does (after merge, or before to test on the preview)
1. Go to GitHub → Settings → Developer settings → Fine-grained tokens → Generate new token.
   - Repository access: only `lcfc-match-centre`.
   - Permissions:
     - Contents: Read
     - Pull requests: Read
     - Metadata: Read (this one is automatic)
   - Expiry: up to a year. Note the date somewhere: the panel falls back quietly once the token expires.
2. In Vercel → matt-findley-site → Settings → Environment Variables, add `GITHUB_TOKEN` for **Production only** (every preview of this public repo would otherwise run with it). To try it on a preview first, add it to Preview briefly, then remove it.
3. Redeploy, or wait for the next deploy.

## Not doing
- Any other section, or a list of PR titles.
- Calling GitHub from the browser.
- Changing the LCFC repo.
- Case two (separate decision).
