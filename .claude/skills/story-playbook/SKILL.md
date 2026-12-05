---
name: story-playbook
description: How the builder takes one Jira story from plan to pull request on matt-findley.com. Use whenever implementing an MFSITE Jira issue.
---

# Story playbook

1. **Ready check.** Read the Jira issue. It needs acceptance criteria, a bounded scope and a test expectation. If any is missing, comment on the issue saying what's missing and stop.
2. **Plan.** Read the parts of `site/index.html` the issue touches. Write `plans/MFSITE-<n>.md`:
   - what changes and why, section by section
   - any number that changes, and the matching `content/facts.json` edit
   - any media added or replaced: source, size, how balances and personal details are hidden
   - the checks you will add, one per acceptance criterion
   - what you will not do (out of scope)
   Then stop and ask Matt to approve the plan.
3. **Build.** Branch `MFSITE-<n>-short-slug` from `main`. Add the checks with the change. Keep it small.
4. **Check locally.** `npm test`, then look at the changed sections at 390, 768 and 1440 px, light and dark, motion on and off.
5. **Self-review.** Run the three passes in the `review-checklist` skill yourself and fix what they find.
6. **Open one pull request.** Title `MFSITE-<n>: <what it does>`. Body: link to the issue, a short summary, the plan file, checks added, and before and after screenshots at phone and laptop width.
7. **Checkers.** Run `qa`, `reviewer` and `content` as subagents. Post their findings as one PR comment. Fix blockers in one push, or explain why a finding doesn't apply.
8. **Hand over.** Tell Matt it's ready and give him the Vercel preview link. Never merge.

Stop and report, rather than keep going, after 3 failed attempts at the same failure.
