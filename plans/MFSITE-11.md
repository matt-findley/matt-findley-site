# MFSITE-11: Remove "Forget the title" from the Agentic page heading

Issue: https://findley-labs.atlassian.net/browse/MFSITE-11
Matt's choices (chat, 7 Dec 2026): the heading becomes "Here's what changes."; the closing line stays.

## What changes (`site/index.html`)
- The `#agentic` heading becomes `<h2 class="rv"><span class="gt">Here's what changes.</span></h2>`.
- The three `.agw-strike` CSS rules are removed, since nothing uses them now.
- The closing line and everything else stay the same.

## Checks added
New file `tests/agentic-heading.test.mjs`, which opens `/#agentic` and checks:
- the heading text is exactly "Here's what changes."
- the page doesn't contain "Forget the"

## Not doing
- Any other wording or design.
