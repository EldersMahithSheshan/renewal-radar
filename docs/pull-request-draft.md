# Draft PR — Apply approved MIT license and record the release gates

**Base branch** `main`

**Head branch** `codex/renewal-radar-pilot`

## Summary

- Deliver the reviewed RenewalRadar pilot for private review.
- Apply the owner-approved MIT license to first-party materials, copyright © 2026 Mahith Sheshan. Preserve third-party licenses and attribution.
- Record the December 15, 2026 approval of optional manual currency conversion and retention of original per-currency totals.
- Preserve application behavior, visual design, dependencies and workflow definitions.

## Verification

- The owner independently verified a passing GitHub Actions run for the frozen application source at `a8860cb`. [Pilot CI run](https://github.com/EldersMahithSheshan/renewal-radar/actions/runs/49467984234)
- Package the licensed revision from its exact source commit with the first-party license, upstream notices, file manifest and SHA-256.
- Verify the effective GitHub Actions zero-overage hard stop for the private repository before pushing the licensed revision or opening this PR.

## Outstanding gates

- A manual screen-reader smoke test remains open. [Owner checklist](screen-reader-checklist.md)
- Trusted validation on private `main` and any merge require separate approval.
- Public release and deployment require separate owner authorization.
