# MFSITE-1: Set up the repo, the agent loop and the checks

## What changes and why
- `site/`: the current page and its media, moved out of the Claude artifact so Vercel can serve it from `main` at matt-findley.com.
- `content/facts.json`: the career numbers the page must show, and retired wording it must not (1.1%, "Unibet UK", "50+ people", "Tournament mode").
- `tests/`: facts, privacy, media and page checks; `tests/hooks/hooks.test.sh` for the guardrails.
- `.claude/`: settings, guardrail hooks, the `qa`, `reviewer` and `content` checkers, and the `jira-issue`, `story-playbook` and `review-checklist` skills, adapted from LCFC Match Centre.
- `.github/workflows/`: `ci` and `test-guard`, required by branch protection on `main`.
- `vercel.json`: serve `site/` with clean URLs and two security headers.

## Checks added
- Every fact in `content/facts.json` appears on the page; no retired wording does.
- No mobile numbers in the repo; no third-party scripts on the page.
- Every media file exists, is used and is within budget (MP4 8 MB, JPEG 400 KB).
- The page loads with no script errors and no sideways scroll at 390, 768 and 1440 px, light and dark; motion and theme switches work; the bet builder places a bet.

## Out of scope
- Any change to the page's design or wording.
- Connecting Vercel and the domain, and branch protection: Matt does these in their dashboards.
