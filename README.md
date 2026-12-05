# matt-findley.com

My personal site, and a working example of how I like product to be built.

**Live:** [matt-findley.com](https://matt-findley.com)

I'm Matt Findley, Head of Product & Delivery for a sportsbook. This repo is a single page, but every change to it goes through the same agent loop I use on my side projects: an issue with acceptance criteria, an approved plan, one small pull request, automated checks, independent checker agents, and a human merge.

## How a change gets made

1. **Issue.** I write a Jira issue (project MFSITE) with acceptance criteria and a test expectation. No issue, no build.
2. **Plan.** A Claude Code agent writes `plans/MFSITE-<n>.md` and waits for my OK.
3. **Build.** It works on a branch, adds checks for every acceptance criterion, and opens one pull request.
4. **Gate.** CI must pass: facts, privacy, media and page checks at phone, tablet and laptop widths (`.github/workflows/ci.yml`), plus `test-guard`, which blocks any edit to an existing test without my sign-off.
5. **Checkers.** Three agents review in fresh contexts: `qa` (does it meet the acceptance criteria, at every width), `reviewer` (bugs, layout and scope) and `content` (every number matches `content/facts.json`; nothing private on screen).
6. **Merge.** I check the Vercel preview on my phone and merge. Agents never merge or deploy; hooks in `.claude/hooks` enforce it.

## Why the facts file

Every career number on the page (team size, turnover, margin uplift) lives in `content/facts.json`. A check fails if the page disagrees with it, or if a retired figure creeps back in. Numbers on a CV-style site should never drift between sections.

## Run it

```
npm install
npm run serve      # http://localhost:4173
npm test           # needs Chromium: npx playwright install chromium
```

## Layout

| Path | What it is |
|---|---|
| `site/` | The page and its media; Vercel serves this folder |
| `content/facts.json` | The career numbers the page must match |
| `tests/` | Facts, privacy, media and page checks |
| `.claude/` | Agent rules: checkers, skills and guardrail hooks |
| `plans/` | One plan per issue, approved before building |
| `CLAUDE.md` | The rules every agent follows |
