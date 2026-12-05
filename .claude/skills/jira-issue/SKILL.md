---
name: jira-issue
description: Write an MFSITE Jira issue that is ready to build (acceptance criteria, scope, test expectation). Use when drafting or checking an issue in the MFSITE Jira project.
---

# Jira issue template

An issue is ready to build only when it has all of these. Agents may draft issues for Matt, but Matt owns the acceptance criteria and agents never change them after he has approved them; they comment instead.

```
Title: <verb> <thing>, e.g. "Swap in the new app video"

Why: what a recruiter or hiring manager should take away (1 to 3 sentences).

Acceptance criteria:
- Given <situation>, when <action>, then <observable result>.
- (one line per behaviour; each one must be checkable on the page)

Out of scope:
- what this issue deliberately does not do

Test expectation:
- which checks in tests/ prove it (new or existing), and what qa looks at by eye

Content and privacy:
- any number added or changed (it goes in content/facts.json), any new media and where it came from, any personal detail on screen

Definition of done:
- PR merged by Matt, CI green, qa READY, no open blocker from reviewer or content, preview checked on Matt's phone.
```
