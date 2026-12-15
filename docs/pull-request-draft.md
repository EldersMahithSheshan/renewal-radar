# Draft PR: RenewalRadar pilot freeze and release handoff

**Proposed base:** `main`. **Head:** `codex/renewal-radar-pilot`. Submit after owner approval. The deployable source is pinned to `a8860cb6b6ae5d18e5e79379f094613d1dbe5f94`; the subsequent commit contains release and portfolio documentation only.

## Summary

- Deliver local subscription and trial tracking, cancellation deadlines, per-currency costs, PWA offline access and local CSV, JSON and ICS handling.
- Preserve original billing amounts. Allow optional estimates in LKR or another spending currency using rates entered by the user.
- Document the Muse AC4 follow-up, dependency notices, screen-reader checklist, release checklist and static deployment instructions.

## Validation

- 93 unit/integration tests and 13 Chromium scenarios passed at the frozen source. Offline, egress, CSP, keyboard, responsive and automated accessibility checks passed. The 360 px cold run reported 1.220 s LCP and 0.000 CLS.
- The owner independently verified the passing private pilot CI run for the frozen source. [Pilot CI run](https://github.com/EldersMahithSheshan/renewal-radar/actions/runs/49467984234)
- The deployment archive passed static content and notices validation. [Freeze evidence](release-freeze.md)

## Review gates

- Confirm the manual screen-reader results, product license and ownership, manual-conversion exception and branch protections.
- Review before merging. The trusted workflow on private `main`, public release authorization and hosting verification remain separate gates.
