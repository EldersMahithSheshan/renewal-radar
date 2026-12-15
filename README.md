# RenewalRadar

RenewalRadar is a local-first web app for tracking subscriptions and free trials. It shows the next payments, estimated recurring costs by currency, and dates to cancel before a trial or renewal.

![RenewalRadar dashboard with synthetic subscriptions at desktop width](docs/screenshots/dashboard-1280.png)

[Tablet screenshot](docs/screenshots/dashboard-768.png) · [Mobile screenshot](docs/screenshots/dashboard-360.png)

## Run locally

Use Node.js 24 and npm from this checkout.

```sh
npm ci --ignore-scripts
npm run dev
```

For the installable app and offline behavior, run the production build on a secure origin. Localhost is supported for development.

```sh
npm run build
npm run preview
```

## Verify changes

```sh
npm run lint
npm run typecheck
npm test
npm audit --audit-level=high
npm run verify:licenses
npm run verify:bundle
```

The bundle check reads an existing production build. Browser and secret scanning setup is documented in the [test report](docs/test-report.md).

[User guide](docs/user-guide.md) · [Architecture](docs/architecture.md) · [Security](SECURITY.md) · [Release readiness](docs/release-readiness.md) · [Deployment guide](docs/deployment-guide.md) · [Portfolio brief](docs/portfolio.md)
