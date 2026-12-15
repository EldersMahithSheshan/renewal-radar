# Threat model

| Scenario | Control | Residual exposure |
| --- | --- | --- |
| Malformed input or stored markup | Typed field validation, strict backup schema, React text rendering, CSP, no HTML rendering sink | Trusted script updates and other scripts on the origin can access local data. |
| Unsafe cancel URL | HTTPS-only, rejects embedded credentials and control characters, opens on explicit action with no opener or referrer | A valid HTTPS destination can still be untrustworthy. |
| CSV formula execution | Export escapes potentially executable spreadsheet prefixes and quotes each cell | Spreadsheet behavior may vary across products and import settings. |
| Oversized or ambiguous imports | 32 MB file limit, 2,000 records, 100 columns, explicit mapping and transactional commits | A file near the maximum may take time on a low-powered device. |
| Worker cache poisoning | Cache only the same-origin build manifest. Require same-origin credentials and reject precache redirects. Scope cache namespace to the app path. | Compromise of the app origin or its delivery pipeline can change assets. |
| Unintended network transmission | Local processing, self-only connections, no third-party dependencies at runtime, no user data in requests | Explicit calendar syncing and navigation are outside the app’s storage boundary. |
| File or device disclosure | Export warnings and local deletion controls | Anyone with sufficient access to the profile or an exported file can read it. |
| Supply chain or CI abuse | Frozen application lockfile, allowed-license gate, npm audit, secret scanning, pinned Actions, read-only job tokens | Security and registry information can change. Branch protection and release review require owner-side configuration. |
