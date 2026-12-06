# MFSITE-9: Show only the first four stats images in Inside the app

Issue: https://findley-labs.atlassian.net/browse/MFSITE-9

## What changes
- `site/index.html`, Inside the app script:
  - `const ST` drops `k_st5` and `k_st6`.
  - The slideshow, progress bar and preloading all use `ST.length`, so nothing else in the script changes.
- The "Stats & table" description stays as it is (Matt, 6 Dec 2026).
- Delete `site/k_st5.jpg` and `site/k_st6.jpg`. The media check requires every file in `site/` to be used.

## Numbers
- None.

## Checks added
New file: `tests/stats.test.mjs`. In Playwright, with Stats & table selected:
- the still cycles through exactly `k_st1` to `k_st4`
- no request is made for `k_st5` or `k_st6`

## Not doing
- Any other feature, image or section.
