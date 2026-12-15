# Private deployment guide

Build with Node.js 24 using `npm ci --ignore-scripts` and `npm run build`. Validate the generated `dist/` with `npm run preview` and the browser suite. Keep production hosting private and authenticated, use HTTPS, and serve the build from its own origin when possible.

Serve the production security headers from `dist/_headers` using your hosting platform’s equivalent if needed. The HTML also sends a strict policy via a meta tag. Frame protection relies on the response headers. Serve `sw.js` with `Cache-Control: no-cache`. If serving under a base path, apply the worker rule to that path and verify installation and reload from the actual location.

Before authorizing a hosted pilot, configure repository branch protections and a protected `pilot-release-review` environment with owner review in GitHub. Use the manually dispatched trusted validation workflow on private `main` after approval. The workflow runs read-only validation and has no deployment job. Require the independent checks in [release readiness](release-readiness.md) before any release.
