# Architecture

React renders four responsive views. Domain modules in `src/core` handle validation, date arithmetic, reports, file formats and persistence. The Vite build is a self-contained set of static assets.

## Storage and calculations

- IndexedDB v1 has a `subscriptions` store keyed by record ID and a `settings` store with UI preferences. Upgrades go through the versioned migration function. CSV additions and backup replacement use atomic transactions. Cross-tab notifications carry a change signal only. The cap is 2,000 records.
- Calendar dates use ISO YYYY-MM-DD and UTC as an arithmetic representation of the calendar. Current-day selection uses the device’s local date. Billing dates remain anchored to the original charge day, including short months and leap years. The dashboard includes today and the following 29 days.
- A trial’s deadline is its end date minus its buffer. Active subscriptions with reminders use the next projected charge date. Trial conversion charges may appear in the dashboard, while aggregate recurring costs use active subscriptions only. A user updates expired trials manually.
- Monetary values are saved as integer minor units. Annual estimates use 52 weekly, 12 monthly, four quarterly, one annual, or 365 divided by the number of days in a custom cycle. Aggregate calculations use rational integer arithmetic and round after summing. The original view groups by billing currency. The optional dashboard conversion uses manually entered rates saved in settings and computes estimates in the selected currency. A missing rate excludes that currency from the estimated total and leaves the original payment visible.
- A JSON backup carries a format and schema version. CSV accepts mapped external fields and preserves its own escaped export format. Files are capped at 32 MB. The ICS writer emits all-day events with CRLF, UTF-8 line folding, stable IDs, a UTC stamp, and a display alarm.

## Offline

The build emits a service worker with a content-addressed asset manifest. It preloads same-origin app files, serves known assets from a scope-specific cache and removes previous caches when a new worker activates. It does not cache subscriptions or user-generated files. Close all app tabs and reopen to pick up a waiting update. Production service workers need HTTPS or loopback development.
