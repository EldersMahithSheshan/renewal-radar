![RenewalRadar. See what renews next and when to cancel.](docs/branding/hero.svg)

![React](docs/branding/react.svg) ![TypeScript](docs/branding/typescript.svg) ![Vite](docs/branding/vite.svg) ![Progressive Web App](docs/branding/pwa.svg) ![IndexedDB](docs/branding/indexeddb.svg)

[![Main CI passed at 5d59ff0](docs/branding/ci.svg)](https://github.com/EldersMahithSheshan/renewal-radar/actions/workflows/validate.yml?query=branch%3Amain) ![106 automated tests](docs/branding/tests.svg) ![Local-first](docs/branding/privacy.svg) ![Offline support](docs/branding/offline.svg) ![Responsive](docs/branding/responsive.svg) [![MIT license](docs/branding/license.svg)](LICENSE)

RenewalRadar is a local-first subscription and free-trial tracker. It helps people who manage recurring charges across providers see the next payment, check estimated spending, and calculate when to cancel. Enter records manually and keep them in the current browser. Export a backup to move them to another browser. The source is public on [GitHub](https://github.com/EldersMahithSheshan/renewal-radar).

[Product tour](#product-tour) · [Features](#features) · [Architecture](#architecture) · [Engineering evidence](#engineering-evidence) · [Run locally](#run-locally) · [Privacy](#privacy) · [Project notes](#project-notes) · [License](#license)

## Product tour

![Desktop dashboard aggregating synthetic monthly and annual costs by billing currency, with upcoming payments and trial deadlines](docs/screenshots/dashboard-1280.png)

| Workflow | Screens |
| --- | --- |
| Manage subscriptions | [Subscription list](docs/screenshots/subscriptions.png) · [Add](docs/screenshots/add-subscription.png) · [Edit](docs/screenshots/edit-subscription.png) |
| Review spending and deadlines | [LKR conversion](docs/screenshots/currency-lkr.png) · [Alerts](docs/screenshots/alerts.png) · [Calendar export](docs/screenshots/calendar-export.png) |
| Move or back up records | [CSV and JSON controls](docs/screenshots/data-tools.png) · [CSV import preview](docs/screenshots/csv-review.png) · [JSON restore confirmation](docs/screenshots/json-restore.png) |
| Responsive dashboard | [Mobile 360 px](docs/screenshots/dashboard-360.png) · [Tablet 768 px](docs/screenshots/dashboard-768.png) · [Desktop 1280 px](docs/screenshots/dashboard-1280.png) |

<details>
<summary>View the 8-second product tour</summary>

![Screen captures showing the dashboard, add form, LKR estimate, trial alerts, and calendar export dialog](docs/screenshots/pilot-tour.gif)

</details>

The screenshots and tour were captured from the running production build at the reviewed commit using synthetic subscriptions and example exchange rates.

## Features

| Feature | How it helps | Where to use it |
| --- | --- | --- |
| Subscription and trial records | Track renewal dates, usage, status, notes and optional cancellation links. | In **Subscriptions**, add or edit, use templates, search, filter and sort. Mark a record paused, cancelled or archived, or delete it. |
| Spending overview | Compare estimated monthly and annual costs by billing currency, see upcoming payments, and spot unused subscriptions or shared categories. | Open **Dashboard**. Choose **Original currencies** for separate totals or a reporting currency such as LKR and enter rates for conversions. |
| Trial and renewal alerts | See upcoming and overdue cancellation deadlines. | Open **Alerts** to review details. Download an ICS file for a calendar app and use the provider’s site for any cancellation. |
| CSV and backup tools | Check imports before saving and keep your own copy. | In **Data**, map CSV fields and review row errors, export CSV or JSON, restore a JSON backup, or reset browser data. |
| Offline use | Review and edit records after the app has loaded and cached its files. | Open the production app over HTTPS or localhost. Use your browser’s install command where available. |

## Architecture

```mermaid
flowchart LR
  UI["Dashboard, subscriptions, alerts and data tools"] --> App["React application"]
  App --> Core["Renewal dates, spending estimates and validation"]
  App --> Local["IndexedDB records and preferences"]
  App --> Transfer["CSV, JSON and ICS import or export"]
  Transfer --> Core
  Worker["Service worker"] --> Cache["Static app shell cache"]
  Cache --> UI
```

| Layer | Technology and layout |
| --- | --- |
| Interface | React, TypeScript, and responsive CSS in `src/ui/` and `src/styles.css` |
| Domain and storage | Date, currency, validation, import and persistence modules in `src/core/` |
| Static production build | Vite, app manifest and icons in `public/`, generated worker in `dist/` |
| Quality and release | Vitest and Playwright in `tests/`, local verification in `scripts/`, GitHub Actions and release documents |

## Engineering evidence

| Check | Release evidence |
| --- | --- |
| Automated tests | 93 unit and integration tests, including 69 date cases, and 13 Chromium browser scenarios passed. |
| Build and performance | 88,928 gzip bytes of initial JS. The clean rebuild of the `a8860cb` pilot measured 1.220 s LCP and 0.000 CLS at 360 px with CPU and network throttling. |
| Accessibility and responsive layout | Zero Axe violations across nine tested states. Keyboard-only first-run trial and ICS export passed. Layout checks passed at 360, 768 and 1280 px. The product owner reported 7/7 manual accessibility scenarios passed. [Manual validation record](docs/accessibility-validation.md) |
| Privacy and security | Offline reload and strict policy checks passed. Browser traffic checks observed same-origin static asset requests and zero user-data egress. Dependency audit and secret scanning reported zero findings. |
| GitHub Actions | The product owner confirmed that standard validation passed on public `main` at `5d59ff0`. The separate trusted release workflow remains unverified. [Main validation workflow](https://github.com/EldersMahithSheshan/renewal-radar/actions/workflows/validate.yml?query=branch%3Amain) |

See [test evidence](docs/test-report.md), [Muse traceability](docs/requirements-traceability.md) and [release gates](docs/release-readiness.md).

## Run locally

Use Node.js 24 and npm. Clone the public `main` branch.

```sh
git clone --branch main https://github.com/EldersMahithSheshan/renewal-radar.git
cd renewal-radar
npm ci --ignore-scripts
npm run dev
```

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run verify:bundle
npm run preview
```

Use the [browser-test setup](docs/test-report.md#reproduce-the-checks) for Playwright and the standalone accessibility tool. For an installable PWA, visit the production preview over localhost or an approved HTTPS origin, wait for the initial load, and use your browser’s install command if offered. The [deployment guide](docs/deployment-guide.md) covers Cloudflare Pages Direct Upload and the release gates.

## Privacy

Records and preferences stay in IndexedDB for the current browser profile and site origin. RenewalRadar uses your entered rates to produce dashboard estimates and preserves the original charges. It uses no bank connection, account, analytics or FX feed. CSV, JSON and ICS exports can disclose financial details if shared. Keep a JSON backup before clearing site data or moving to another origin. Review the [privacy assessment](docs/privacy-assessment.md) and [security controls](SECURITY.md).

## Project notes

Mahith Sheshan is the product owner. Development and documentation were AI-assisted. The implementation uses calendar-date arithmetic for month-end billing, exact decimal conversion from user-supplied rates, and an offline cache for the app shell. Changes were reviewed on a private pilot branch against unit, browser, privacy and accessibility checks.

The open-source portfolio development phase is complete. Cloudflare deployment and LinkedIn publication are deferred. The separate trusted release workflow remains unverified. Possible future work includes broader assistive-technology coverage and opt-in encrypted backups. See the [portfolio brief](docs/portfolio.md) and the [licensing review](docs/licensing-review.md).

## License

RenewalRadar’s first-party source, documentation and original project assets are licensed under MIT, copyright © 2026 Mahith Sheshan. Third-party material retains its upstream terms and notices. [MIT license](LICENSE) · [Third-party licensing review](docs/licensing-review.md)
