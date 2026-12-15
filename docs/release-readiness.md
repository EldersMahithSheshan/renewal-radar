# Release readiness

**Publication status: the source repository is public on GitHub.** The product owner confirmed publication and successful standard CI on `main` at [`5d59ff0`](https://github.com/EldersMahithSheshan/renewal-radar/commit/5d59ff0a33b4d5470508e89665d973438afbc8f7). [Main validation workflow](https://github.com/EldersMahithSheshan/renewal-radar/actions/workflows/validate.yml?query=branch%3Amain)

On December 15, 2026, Mahith Sheshan confirmed ownership and redistribution rights, approved [MIT](../LICENSE), and approved optional manual conversion with independent original-currency totals retained. The owner-authorized archive is identified by its exact source commit in its accompanying file manifest. The [release freeze](release-freeze.md) preserves the earlier `a8860cb` evidence.

## Earlier pilot checks in Cloud

- Production build and PWA offline reload, IndexedDB edits, CSV partial import, byte-identical JSON restore and seven calendar alarms imported with Khal.
- 93 unit and integration tests, including 69 date cases, and 13 Chromium scenarios passed. Accessibility automation found zero Axe violations across nine states. Keyboard focus and the mobile accessibility tree were checked separately.
- Gzipped JavaScript was 88,928 bytes. The 360 px throttled runs recorded 1.236 s LCP and 0.000 CLS on the currency-conversion build. Chromium reported zero PWA installability errors on Cloud loopback in a fresh normal profile. Screenshots and responsive checks cover 360, 768 and 1280 px.
- Dependency audits and the project-file secret scan reported zero findings. The browser trace contained same-origin app-file requests only and no user data.

## Portfolio development closure

The open-source portfolio development phase is complete. Product owner Mahith Sheshan reported **7/7 manual accessibility scenarios passed**, with zero failures and zero blocked scenarios reported. The record captures the scope and unspecified environment details. Formal WCAG conformance assessment falls outside this scope. [Manual accessibility validation](accessibility-validation.md)

## Unverified and deferred items

- **Trusted release workflow** remains unverified. Its jobs require a private repository and are skipped on public `main`. The standard CI result is recorded separately.
- **Cloudflare deployment** is deferred. Any later deployment requires separate approval and verification of the no-cost plan, HTTPS, headers, offline reload and browser installation on the hosted origin.
- **LinkedIn publication** is deferred.

The [deployment guide](deployment-guide.md) covers host options and the live smoke test. The [portfolio brief](portfolio.md) contains the product description and screenshots for owner review. See the [test report](test-report.md), [Muse traceability](requirements-traceability.md) and [security report](security-report.md) for evidence.
