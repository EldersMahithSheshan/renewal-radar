# Release readiness

**Recommendation: retain the frozen build for private review until the public release gates are met.** The verified artifact is built from `a8860cb`. The documentation-only follow-up is tracked separately. See the [release freeze and archive manifest](release-freeze.md).

## Verified in Cloud

- Production build and PWA offline reload, IndexedDB edits, CSV partial import, byte-identical JSON restore and seven calendar alarms imported with Khal.
- 93 unit and integration tests, including 69 date cases, and 13 Chromium scenarios passed. Accessibility automation found zero Axe violations across nine states. Keyboard focus and the mobile accessibility tree were checked separately.
- Gzipped JavaScript was 88,928 bytes. The 360 px throttled runs recorded 1.236 s LCP and 0.000 CLS on the currency-conversion build. Chromium reported zero PWA installability errors on Cloud loopback in a fresh normal profile. Screenshots and responsive checks cover 360, 768 and 1280 px.
- Dependency audits and the project-file secret scan reported zero findings. The browser trace contained same-origin app-file requests only and no user data.

## Open release gates

1. Complete the [owner screen-reader checklist](screen-reader-checklist.md). Orca and speech tooling were unavailable in this Cloud runtime. Keyboard and Axe results do not establish WCAG conformance.
2. The product owner independently verified that [pilot CI passed for `a8860cb`](https://github.com/EldersMahithSheshan/renewal-radar/actions/runs/49467984234). Repository protection and the trusted workflow on private `main` still require owner-approved review and integration.
3. Confirm the no-cost hosting plan and [product license and rights](licensing-review.md), approve the manual-conversion scope for public release, and obtain explicit public release approval. Before announcing a release, verify actual hosted HTTPS, headers, offline reload and browser installation on the approved origin.

The [deployment guide](deployment-guide.md) covers host options and the live smoke test. The [portfolio brief](portfolio.md) contains the product description and screenshots for owner review. See the [test report](test-report.md), [Muse traceability](requirements-traceability.md) and [security report](security-report.md) for evidence.
