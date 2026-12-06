# MFSITE-10: Add the Agentic workflow section and nav tab

Issue: https://findley-labs.atlassian.net/browse/MFSITE-10
Source: the preview Matt approved in chat on 6 Dec 2026, "Preview: What I'd bring (agentic leadership)". Wording and design are taken from it as they stand.

## What changes (`site/index.html`)
- **Nav:** a new `a.ag` pill linking to `#agentic`. It sits after Work and has a pulsing dot and a "New" badge.
  - It stays visible at 600 px and below, where the other links hide, and shows "Agentic" there.
  - It uses the site's existing gradient variables.
- **New section:** `<section class="band" id="agentic">`, placed between `#work` and `#lead`. Contents:
  - The kicker, heading ("Forget the ~~title~~. Here's what changes.") and opening paragraph. The paragraph covers personal products plus bringing agentic workflows into the day job.
  - Four Today / With me cards (Ideas, Delivery, Decisions, People). They are real `<button aria-pressed>` elements.
  - The "Agentic workflow, applied" panel, holding:
    - the flow diagram as two inline SVGs, wide and tall
    - a single `role="img"` with a full text description
    - a legend
    - a link to https://github.com/matt-findley/matt-findley-site
  - "My first 90 days" and the closing line.
- **Band colours:** `#lead` and the sections after it currently alternate band colours. Inserting a section shifts that, so I'll keep the alternation correct. This is visual only.
- **Motion:** it follows the page's existing `motion` switch and the `still` class.
  - With motion off, the cards don't flip on their own, the diagram's SMIL animations are paused and its dots hidden, and the nav dot doesn't pulse.
  - The diagram also pauses when it is off screen.
- **Size:** CSS and JS are added next to the existing blocks. I expect about 200 to 260 changed lines, under the 400-line limit.

## Numbers
- None. `content/facts.json` is unchanged. There are no figures in the new copy.

## Media
- None added. The diagram is inline SVG.

## Checks added
New file `tests/agentic.test.mjs` (Playwright):
1. At 390 and 1440 px, the nav tab is visible, and clicking it brings `#agentic` into view.
2. `#agentic` comes after `#work` and before `#lead` in the page.
3. Clicking a card sets `aria-pressed="true"` and shows its With me text.
4. At 1440 px the wide diagram shows and the tall one is hidden; at 390 px it is the other way round. The diagram has an accessible name.
5. With motion off (`reducedMotion: "reduce"`), the diagram SVGs report `animationsPaused()` and no card has flipped on its own.
6. There is no sideways scroll at 390, 768 and 1440 px.

## Not doing
- Changing other sections, or adding numbers or media.

## Change after review (Matt, 6 Dec 2026)
Matt asked for the Agentic workflow to be a separate view, not part of the main flow.
- The section now sits outside the main flow, hidden by default. Clicking the tab, or opening `matt-findley.com/#agentic` directly, shows it on its own: the hero and every other section are hidden, and the tab is marked as the current page.
- A "← Back to the main site" link at the top goes to `#top`. Any other nav link also brings the main site back and scrolls to its section.
- The band colours on How I lead, Side project and Build a bet go back to how they were, because the main flow is unchanged.
- Tests: the "sits between Work and How I lead" check is replaced by a view check. It covers hidden by default, shown alone at `#agentic`, the back link, a direct link, and leaving via another nav link. The other checks now open the view first.
