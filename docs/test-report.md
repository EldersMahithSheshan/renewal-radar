# Final pilot validation

Validated locally with Node.js 24, Chromium 156 and synthetic records. The production build completed. Vite reported that Lucide's client directives were ignored in this client-only build.

| Check | Observed result |
| --- | --- |
| Unit and integration | 93 passed across three files, including 69 date cases. Coverage includes month-end anchoring, leap years, DST boundaries, buffers, trial status, currency totals, CSV, backup validation and IndexedDB transactions. |
| Browser | 13 Playwright scenarios passed. Includes keyboard-only first run, trial cancellation site and status, archives, CRUD, templates, CSV/JSON restoration, responsive layouts, storage recovery, saved currency conversion, offline, egress, CSP, Axe and performance. |
| CSV and backup | The 20-row fixture returned 15 valid rows and five errors at lines 3, 6, 10, 16 and 20. IndexedDB reset and browser restore reproduced the JSON backup byte for byte. |
| Calendar interoperability | Khal 0.14.1 imported seven exported all-day events into a local calendar. Dates and all seven one-day-before alarms were present. |
| Accessibility | Axe-core 4.14.1 returned zero violations across six desktop states and three mobile views. Keyboard-only add, trial selection, date input, save and ICS download passed. Escape restored focus to the opener, and save moved focus to the page heading when the first-run button disappeared. A separate Chromium accessibility-tree check confirmed the mobile main landmark, onboarding actions and dialog name. |
| Responsive | 360, 768 and 1280 px passed horizontal overflow and navigation target checks. See [screenshots](screenshots/). |
| Performance | Initial JS was 88,928 gzip bytes against a 250,000-byte budget. With a 360 px viewport, 4× CPU slowdown, 1.6 Mbps download and 150 ms latency, LCP was 1.220 s in the clean freeze browser run, with 0.000 CLS. |
| PWA eligibility | A fresh non-incognito Chromium profile on Cloud loopback had a controlling service worker, a secure context, and zero reported installability errors. Hosted HTTPS and interactive installation on target devices remain unverified. |
| Static checks | Type checking, lint, vulnerability audit, license verification and Secretlint passed. |
| GitHub Actions | The product owner confirmed that standard CI passed on `main` at `5d59ff0`. Trusted release validation remains outstanding. [Main validation workflow](https://github.com/EldersMahithSheshan/renewal-radar/actions/workflows/validate.yml?query=branch%3Amain) · [Earlier pilot run](https://github.com/EldersMahithSheshan/renewal-radar/actions/runs/49467984234) |

## Manual screen-reader attempt

I checked for Orca, Speech Dispatcher and eSpeak NG in the Cloud runtime. None was installed, and the runtime had no authorized system-package installer. The manual screen-reader smoke test is unresolved. For the release check, use a supported browser and an actual screen reader to traverse the skip link and nav, add a trial, hear its validation and save announcements, then read the alert details and the CSV mapping dialog.

## Reproduce the checks

Run from the repository root with Node.js 24. Choose a writable directory outside the checkout for standalone QA tools.

```sh
npm ci --ignore-scripts
npm run build
npm run verify:bundle
npm audit --audit-level=high
npm run verify:licenses

qa_dir="$(mktemp -d)"
npm install --prefix "$qa_dir" --ignore-scripts --no-audit --no-fund --save-exact axe-core@4.14.1 secretlint@14.0.0
npx --no-install playwright install chromium
RENEWAL_AXE_PATH="$qa_dir/node_modules/axe-core/axe.min.js" npm run test:e2e
RENEWAL_SECRETLINT="$qa_dir/node_modules/.bin/secretlint" bash scripts/scan-secrets.sh
```

Set `RENEWAL_CHROMIUM` to a compatible installed Chromium to skip the browser download. Set `RENEWAL_SCREENSHOTS` to an output directory to capture responsive views. Set `RENEWAL_CALENDAR_FIXTURE` to a file path to save the synthetic ICS export.
