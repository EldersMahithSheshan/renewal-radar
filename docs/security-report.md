# Security validation

| Check | Observed result |
| --- | --- |
| Application dependency audit | `npm audit --audit-level=high` reported zero advisories. |
| Standalone QA dependency audit | Axe-core and Secretlint environment reported zero advisories. |
| Secretlint 14.0.0 | Zero findings on project files, including the final polish and deployment documentation. |
| Application dependency licenses | All 117 unique locked package versions declared MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause or ISC. See the [inventory](dependency-licenses.md). |
| Inputs and files | URL, CSV formula prefix, size cap, backup schema, invalid rows, duplicate IDs and atomic IndexedDB rollback checks passed. |
| Browser privacy and CSP | The browser run observed only GETs for the allowed same-origin app paths, with empty request bodies and no query strings or WebSocket connections. Chromium blocked an inline script probe and displayed markup-like input as text. A mock cancellation site verified explicit navigation with no opener or referrer. |
| Offline worker | Offline reload, local writes and calendar download passed from a production build. |

Axe-core (MPL-2.0) and Secretlint are separately installed QA tools. Khal is a separately installed calendar client used for interoperability testing. These tools are outside the application lockfile and production build. The product license is an owner decision before public distribution.

No critical or high findings arose from the checks above. An independent release review and validation against the deployment origin remain pending.
