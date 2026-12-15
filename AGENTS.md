# RenewalRadar agent guide

Use the existing checkout for isolated Codex Cloud tasks. Run commands from the repository root. Use Node.js 24 and install the lockfile with `npm ci --ignore-scripts`.

- Keep the application client-only. Store subscriptions and settings in IndexedDB. Run analytics, remote financial integrations, and paid services only if the product scope is explicitly changed.
- Place date and money rules in `src/core`. Preserve calendar dates and currency separation across calculations and data formats.
- Validate all data at import and form boundaries. Keep the PWA and CSP checks active. Use synthetic fixture data for tests, screenshots and reports.
- Run lint, type checking, unit tests, production build and the applicable browser suite. Refer to [test setup](docs/test-report.md) for standalone tools.
- Keep Git workflows read-only apart from explicitly authorized branch writes. Public deployment and publication require separate owner approval.
