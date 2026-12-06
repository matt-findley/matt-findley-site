# MFSITE-4: Replace case one's promo video with a before/after Bet Builder comparison

Issue: https://findley-labs.atlassian.net/browse/MFSITE-4
Preview Matt approved in chat (6 Dec 2026): two phones, captions, highlights, wording below.

## What changes

### Case one media (`site/index.html`, Selected work, first `.case`)
- Remove the `<video src="promo.mp4">` block.
- Add a `.duel` block in its place:
  - Left phone: "Before" with the label "Unibet Denmark · Kambi", playing `bb_old.mp4`.
  - Centre: a "VS" badge.
  - Right phone: "After" with the label "The new native app", playing `bb_new.mp4`.
  - Underneath: a pause/play button and a two-part progress bar, "Home screen" then "Match page".
- Phones keep their true proportions (432×938 frames), with nothing cropped.
- Captions and highlight boxes are timed to each clip:
  - Before: "Bet builders on the home page" (0–3.6 s), then "Match page opens on long market lists".
  - After: "Popular Bet Builders, front and centre on the home screen" (0–9 s), then "Ready-made combos at the top of the match page".
- Behaviour:
  - Both clips start together when the block scrolls into view, pause when it leaves, and loop together.
  - Playback follows the page's own `motion` switch: with motion off, nothing plays on its own and captions show without animation.
  - Light and dark use the existing colour variables.
- CSS is added next to the existing `.case` rules. JS is added next to the existing video observers and reuses `motion` and `$`.

### Case one text
Exact wording, from Matt:
- **Approach:** My team built a new native app for Unibet (Kindred Sportsbook). Popular Bet Builders put ready-made combos on the home screen and enhanced to the match page. PBB turnover spiked by 179%.
- **Outcome:** A native in-house app my team owns end to end, giving us the flexibility to ship features like Popular Bet Builder quickly and efficiently.

## Numbers (`content/facts.json`)
- Add a `must` entry: `"pbb_turnover": "PBB turnover spiked by 179%"`.
- Add to `never`:
  - `"live darts"`: retired from case one.
  - `"KSP"`: internal short name. It's not on the page and must never appear there.

## Media
| File | Source | Size | Privacy |
|---|---|---|---|
| `site/bb_new.mp4` | Matt's new-app recording, 5 Dec 2026 (home 0–9 s, match page 14–23 s) | ~0.3 MB, 18 s, 432×938 H.264 | Balance blurred in both headers, notification badge blurred, recording dot covered, Control Centre ending cut |
| `site/bb_old.mp4` | Matt's unibet.dk recording, 5 Dec 2026 (0–13.8 s, 14.8–19 s) | ~0.4 MB, 18 s | Logged out, so no balance. Recording dot covered, Control Centre ending cut |
| `site/bb_new.jpg`, `site/bb_old.jpg` | Posters taken at 1 s | ~60 KB each | Same as the clips |

- Delete `site/promo.mp4` and `site/promo.jpg`. The media check requires every file in `site/` to be used.

## Checks added
New file: `tests/compare.test.mjs`. Existing tests are not touched.
1. Case one contains `.duel`, with two `<video>` elements whose `src` values are `bb_old.mp4` and `bb_new.mp4`, and both reach `readyState >= 1`.
2. The labels read "Before" and "After".
3. At 390, 768 and 1440 px, the duel is no wider than the viewport, and each phone's aspect ratio is 432/938 (±1%).
4. With `reducedMotion: "reduce"`, both videos are paused after 1.5 s in view.
5. Case one's Approach and Outcome match the approved wording exactly.

The facts, privacy and media checks cover the rest, including 179%, the never list, budgets and unused files.

## Manual checks before the PR
- `npm test`.
- Screenshots at 390, 768 and 1440 px, in light and dark, with motion on and off.
- Frame grabs from both clips every 2 s, for the content checker.

## Not doing
- Case two, the Inside the app explorer, or any other section.
- Any change to existing tests.
- Any wording beyond case one's Approach and Outcome.
