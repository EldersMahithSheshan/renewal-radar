# RenewalRadar portfolio brief

## Product description

RenewalRadar is a local-first web app for tracking subscriptions and free trials. It shows what will renew over the next 30 days, estimates recurring costs separately by currency, and calculates the date to cancel by. Records are entered manually and stored in the browser. The production app can reopen offline after its files are cached.

## Feature summary

- **Track renewals.** Add, edit, pause, cancel, archive or delete records. Use billing cycles and templates to reduce data entry.
- **Review potential charges.** Compare monthly and annual estimates by currency or convert the dashboard using rates you provide. Spot unused subscriptions and repeated categories.
- **Manage deadlines.** See trial endings and cancellation buffers. Export all-day calendar reminders with a one-day alarm.
- **Keep control of records.** Map and validate CSV imports, export CSV or JSON, restore a backup and clear browser data.

## Engineering notes

The interface uses React and TypeScript. IndexedDB stores records and preferences, and a service worker caches the static PWA shell. Calendar calculations preserve month-end anchors and avoid DST shifts. File parsing validates records locally. The app does not use a backend, accounts, bank connections, live exchange-rate feeds, or analytics.

The app supports planning from the dates and amounts entered by the user. It does not perform cancellation, guarantee savings or deliver financial advice. Calendar notifications depend on the calendar client, and export files can contain financial details. Accessibility findings are described in the [test report](test-report.md).

## Portfolio assets

The screenshots use synthetic records. The source and portfolio assets are available in the [public GitHub repository](https://github.com/EldersMahithSheshan/renewal-radar). The open-source portfolio development phase is complete. Cloudflare deployment and LinkedIn publication are deferred.

[Mobile dashboard](screenshots/dashboard-360.png) · [Tablet dashboard](screenshots/dashboard-768.png) · [Desktop dashboard](screenshots/dashboard-1280.png)
