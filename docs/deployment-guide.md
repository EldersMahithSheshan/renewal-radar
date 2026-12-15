# Static deployment guide

RenewalRadar produces a self-contained static site in `dist/`. Use Node.js 24 and build with the frozen application lockfile. Validate `dist/` locally before packaging it.

```sh
npm ci --ignore-scripts
npm run build
npm run verify:bundle
npm run preview
```

## Potential zero-cost hosts

| Option | Path | Limitations to check before approval |
| --- | --- | --- |
| **Cloudflare Pages Free, recommended** | Direct Upload the contents of `dist/` to a new Pages project. Use the supplied HTTPS `pages.dev` domain. Pages reads the included `_headers` file. | Check current free limits and choose a free plan without add-ons. The public production URL makes the compiled app publicly accessible. Direct Upload keeps the source checkout separate from the hosting project. [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Headers](https://developers.cloudflare.com/pages/configuration/headers/) · [Limits](https://developers.cloudflare.com/pages/platform/limits/) |
| **Netlify Free, alternative** | Confirm that manual deploy is available on the current free plan. Upload `dist/` and use the supplied HTTPS `netlify.app` domain. Netlify supports a publish-directory `_headers` file. | Check credits or usage limits and confirm the account cannot incur overages under the chosen settings. Availability of a free allowance depends on the account and plan. [Deploy](https://docs.netlify.com/deploy/create-deploys/) · [Headers](https://docs.netlify.com/manage/routing/headers/) · [Pricing](https://www.netlify.com/pricing/) |
| **GitHub Pages, conditional** | Consider it only if the existing plan supports Pages from a private source and the approved release configuration enforces the required headers. | Free Pages from a private repository and custom response headers cannot be assumed. The HTML meta policy does not supply `frame-ancestors`. Cloudflare Pages Direct Upload is the preferred fit. [Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages) |

This Cloud environment could not retrieve the provider pricing documentation. Verify live plan limits before choosing a provider. No hosting account, custom domain, paid add-on, hosted project, or public URL was created.

## Cloudflare Pages Free Direct Upload

Carry out these steps after the owner approves public deployment and has verified the account plan, quotas and billing terms. The production `pages.dev` hostname is public. Direct Upload publishes compiled files without granting Cloudflare access to the private GitHub repository.

1. Verify the deployment ZIP against its accompanying file manifest and SHA-256 file. In PowerShell use `Get-FileHash -Algorithm SHA256 <archive-path>`. On Linux use `sha256sum -c <checksum-file>` in the download directory. The [original freeze evidence](release-freeze.md#frozen-archive-evidence) applies to the older pilot package.
2. Choose **Workers & Pages** in the owner’s Cloudflare dashboard and create a Pages project using **Direct Upload**. Choose the free plan and the supplied `pages.dev` hostname. Confirm the terms and any billing or usage settings in the account before publishing.
3. Upload the tested ZIP or its extracted folder. Keep `index.html` and `_headers` at the root of the upload, and keep `LICENSE` and `THIRD-PARTY-NOTICES.txt` alongside them. Use a Pages project for the static upload; do not provision an additional worker, function, custom domain or paid service.
4. Before any announcement, run the HTTPS and offline smoke test below. In PowerShell use `curl.exe -I`; in Linux or macOS use `curl -I`. Check the root response and `/sw.js`. Test a fresh browser profile with synthetic records and confirm a reload works offline after the service worker controls the app.

[Cloudflare Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Response headers](https://developers.cloudflare.com/pages/configuration/headers/) · [Free-plan limits](https://developers.cloudflare.com/pages/platform/limits/)

## Deployment requirements and smoke test

1. Obtain explicit owner approval for public distribution and retain the approved product license and upstream notices. Upload only the built static contents. Keep the private repo and review workflow separate.
2. Prefer a dedicated HTTPS origin at its root. Serve `index.html`, the assets, manifest, icons and service worker from the same origin. Apply the included `_headers` rules or their exact equivalent. For a subpath, apply the worker cache rule to the actual path.
3. Check the actual HTTPS response for `Content-Security-Policy` with `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, no-referrer, and the worker’s `Cache-Control: no-cache`. Verify that each manifest asset resolves with the expected content type. Serve the app without injected scripts, analytics, or third-party fonts.
4. With synthetic data in a fresh browser profile, add a record, check the request log, export a backup, and reload offline after the worker controls the page. Check the install flow on target browsers. For later updates, verify that a new worker takes control after all tabs close and the app reopens.
5. Treat the hostname as a data boundary. Records in Cloud Desktop or on an earlier hostname remain in that browser’s storage. Move them deliberately with JSON export and restore. Availability, install prompts and storage retention depend on the browser and host.

The trusted GitHub workflow remains read-only and has no deployment job. Configure branch protection and the protected `pilot-release-review` environment before using the trusted workflow on an owner-approved private `main`. See [release readiness](release-readiness.md).
