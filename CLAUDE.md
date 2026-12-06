# matt-findley.com

Matt Findley's personal career site: one static page (`site/index.html`) plus its images and videos in `site/`. No build step. Vercel serves `site/` from `main` at matt-findley.com. The repo is public, so everything in it is public.

Matt is the product owner and designer, and the only person who merges. Agents build and check; they never merge or deploy.

## How work flows (the agent loop)

1. Matt writes a Jira issue in the MFSITE project with acceptance criteria and a test expectation (skill `jira-issue`). If an issue has neither, say so in a comment and stop.
2. The builder (the main session) writes a plan to `plans/MFSITE-<n>.md` and waits for Matt's OK on the plan.
3. The builder implements on branch `MFSITE-<n>-short-slug`, with tests, following skill `story-playbook`, and opens ONE pull request.
4. CI must be green. After 3 failed attempts on the same failure, stop and report instead of trying again.
5. Run the checkers, each in its own context: `qa`, `reviewer`, `content`. Post their findings as one PR comment. Fix blockers in one push.
6. Matt checks the Vercel preview link on his phone, reviews and merges. Vercel deploys `main`.

## Commands

- `npm run serve`: serve `site/` at http://localhost:4173.
- `npm test`: all checks (facts, privacy, media, page). The page check needs Chromium: `npx playwright install chromium`, or set `CHROME_PATH`.
- `bash tests/hooks/hooks.test.sh`: checks the guardrail hooks.

## Rules

- Never merge, never push to `main`, never deploy, never run `vercel`. Hooks in `.claude/hooks` block these.
- Every career number on the page must match `content/facts.json`. The Under the hood repo figures are not career numbers: they come live from `api/github`, with dated built-in fallbacks. To change a number, change it there first, in the same PR, and only when the Jira issue says so. Retired figures go in its `never` list so they can't come back.
- Privacy: no phone number, home address, family details, account balances or internal employer systems (dashboards, project code names, Jira keys from work) anywhere in the repo, the page or its media. Blur balances in every recording.
- Media: H.264 MP4 under 8 MB, JPEG under 400 KB, phone screens in true proportions with no cropped edges. Every file in `site/` must be used by the page.
- No third-party scripts, trackers or analytics. The only outside requests from the page are Google Fonts. The one server-side exception is `api/github`: it may read commit, pull request and language data of `matt-findley/lcfc-match-centre` with a read-only token held only in Vercel Production, and it returns counts only, never titles, names, emails or the token.
- The page works at 390, 768 and 1440 px wide with no sideways scroll, in light and dark, with motion on and off.
- Never edit, weaken or delete an existing test to make a change pass. Add a new test; if an existing test is wrong, say so in the PR. Matt signs off by adding the `test-edit-approved` label; CI's `test-guard` check fails without it. Agents never add or remove that label.
- Small PRs: aim for under 400 changed lines in `site/index.html`, not counting `plans/`.
- Commit subject and PR title start with the Jira key, for example `MFSITE-3: Swap in the new app video`.

## When unsure

Ask in the Jira issue or the PR rather than guess. Wording, design and which numbers appear are Matt's calls.
