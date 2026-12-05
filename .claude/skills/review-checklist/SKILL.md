---
name: review-checklist
description: The three review passes every MFSITE pull request gets (bugs and layout, content and privacy, spec and plan). Use by the reviewer and content agents, and by the builder before asking for review.
---

# Review checklist

Each pass runs in its own context. Report findings with file, line, scenario and severity (blocker / major / minor). Evidence over opinion.

## Pass 1: bugs and layout (reviewer)
- Script errors: every handler bound, nothing used before it is declared, one error can blank the whole page.
- Layout at 390, 768 and 1440 px: no sideways scroll, nothing overlapping, columns stack on phones.
- Light and dark both readable; motion off stops every animation, video and timer.
- Media: correct paths, posters set, videos muted and inline so they play on iPhone.
- Keyboard: every control reachable, visible focus, 44 px touch targets.

## Pass 2: content and privacy (content)
- Every career number matches `content/facts.json`, the same in every section; no retired figure from its `never` list.
- Claims match what Matt said in the issue; nothing invented, upgraded or reworded into a bigger claim.
- No phone number, home address, family details, balances, or internal employer systems (dashboards, code names, work Jira keys) in text, alt text, images or video frames.
- Credit and ownership wording for third-party footage is as Matt approved.
- Alt text on every image; captions read sensibly to a screen reader.
- No new third-party script, tracker or external request.

## Pass 3: spec and plan (reviewer)
- Every acceptance criterion in the Jira issue is met and has a check.
- The diff matches `plans/MFSITE-<n>.md`; anything extra is scope creep.
- PR title and commits start with the Jira key; the PR body links the issue.
- No existing test was edited or deleted.
