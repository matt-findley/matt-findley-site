# MFSITE-12: Live GitHub figures fail once the repo has more than 100 commits

Issue: https://findley-labs.atlassian.net/browse/MFSITE-12

## Cause
`api/github.mjs` only follows a next-page link if it starts with `https://api.github.com/repos/matt-findley/lcfc-match-centre/`. GitHub's next links use the repo's numeric address instead, for example `https://api.github.com/repositories/123456/commits?per_page=100&page=2`. With 175 commits, page 2 was refused and the whole answer became 503.

## Change (`api/github.mjs`, about 3 lines)
- Accept a next link when it starts with the owner/name address, or matches `^https://api\.github\.com/repositories/\d+/`.
- Links to any other host are still refused, so the token is only ever sent to api.github.com.

## Checks added
New file `tests/github-paging.test.mjs`, with GitHub mocked:
- GitHub returns a `/repositories/<id>/` next link. The function follows it and counts commits from both pages.
- A `/repositories/<id>/` link on another host is refused, and nothing is sent there.

Existing tests are unchanged.

## After merge
Vercel redeploys on merge. matt-findley.com/api/github should then show figures, and the page footnote should read "Live from GitHub".

## Not doing
- Any page or wording change.
