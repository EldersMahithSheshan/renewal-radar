# RenewalRadar release freeze

This document records the original freeze from `a8860cb6b6ae5d18e5e79379f094613d1dbe5f94`, the source verified by pilot CI. The later licensing release changes first-party license metadata and documentation only. Use the accompanying licensed archive manifest for the exact source commit and checksum of the owner-authorized package.

## Muse acceptance reconciliation

| Item | Freeze result |
| --- | --- |
| AC1 · Date math | Preserved. The frozen suite records 69 date cases covering month end, leap years, custom periods, DST and cancellation buffers. |
| AC2 · CSV and backup | Preserved. The 20-row fixture imported 15 rows and rejected five with exact line numbers. JSON export restored records after reset. Currency and rate preferences are stored in JSON backups, and earlier backups remain readable. |
| AC3 · Calendar | Preserved. ICS escaping, all-day dates and one-day alarms passed unit validation. Prior frozen-build Khal interoperability evidence recorded seven imported events and alarms. |
| AC4 · Currency totals | Independent per-currency totals still match the original fixture in **Original currencies**. **Spending currency** is an explicit, estimate-only exception to Muse’s original ban on conversion and cross-currency sums. Missing rates exclude affected amounts from the estimate and leave original payments visible. |
| AC5 · Offline, egress and accessibility | The clean freeze run passed offline reload, browser request inspection, keyboard-only Journey A and Axe with zero reported violations. Manual testing was pending at the freeze. See the later [owner-reported results](accessibility-validation.md). |
| AC6 · Responsive and performance | The fresh build passed checks at 360, 768 and 1280 px. It measured 88,928 gzipped JavaScript bytes, 1.220 s throttled mobile LCP and 0.000 CLS. |

`13e511b` added a locally saved currency filter and a dashboard add-form prefill. `a8860cb` replaced filtering with local conversion estimates and kept the original-currency view available. The owner explicitly requested conversion after reviewing the filter. On December 15, 2026, Mahith Sheshan approved the AC4 exception and required that the original per-currency totals be retained. At the original freeze, public release was pending. See [release readiness](release-readiness.md) for the current publication status.

## Exchange rates and privacy

The user supplies each source-to-target rate, for example the USD-to-LKR rate they intend to use. The app has no default, automatic rates, feed or API. It computes and displays estimates, preserves each recorded charge in its original currency, and retains all alerts. Rates are stored in the browser’s IndexedDB settings and are included in user-exported JSON backups. They can be edited or cleared in the dashboard. JSON backups contain private financial details and should be handled accordingly. The original-currency view keeps totals independent without a conversion rate. Neither commit changed the dependency manifests, CSP, manifest or worker infrastructure. The mixed-currency browser test and same-origin request audit passed. No paid APIs or additional runtime network dependencies were introduced.

## Frozen archive evidence

The table records the original pre-license freeze. The licensed release has its own SHA-256 and file manifest.

| Field | Value |
| --- | --- |
| Archive | `RenewalRadar-a8860cb.zip` |
| SHA-256 | `309e2b58eddae4b006bc852ca5be293650b2930aec48ac70cd4ce4a8bcd87934` |
| Build | Clean `git archive` of the full commit above, Node.js 24.22.3, npm 11.19.1, `npm ci --ignore-scripts`, `npm run build` |
| File manifest | `_headers`, `index.html`, `manifest.webmanifest`, `sw.js`, `icon.svg`, `icon-192.png`, `icon-512.png`, `assets/index-B5mwvPtv.css`, `assets/index-DrR0wXto.js`, `THIRD-PARTY-NOTICES.txt` |
| File audit | ZIP readback matched the nine unmodified build outputs. The tenth file contains upstream notices. The exact-path allowlist and archive secret scan passed. No records, browser profiles or storage, demo fixtures, source maps, screenshots, dependencies, repository metadata or development files were packaged. |
| Static checks | HTML and manifest assets resolved within the package. Icon sizes and worker precache contents matched. The Cloudflare header rules contain the restrictive CSP, anti-framing, no-sniff and no-referrer headers, permissions policy and worker revalidation. Hosted HTTPS behavior remains an owner-side verification. |

The CI result for the frozen source was independently verified by the product owner. The Cloud GitHub API returned HTTP 403 when queried, so the handoff records that explicit confirmation and links to its run. The trusted release workflow is still separate. [Pilot CI run](https://github.com/EldersMahithSheshan/renewal-radar/actions/runs/49467984234)

## Owner actions listed at the freeze

1. Complete and record the [screen-reader checklist](screen-reader-checklist.md), and resolve any blocking findings.
2. Retain the approved MIT license and third-party notices. [Licensing review](licensing-review.md)
3. Verify effective zero-overage GitHub Actions controls before a push or PR. Review the PR and branch protections, and run trusted validation on private `main` after any separately approved merge.
4. Confirm Cloudflare Pages Free availability, quota and billing terms in the owner account. Approve public deployment explicitly, then verify HTTPS headers, offline reload and PWA installation before any announcement. [Deployment guide](deployment-guide.md)
