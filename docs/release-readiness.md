# Release readiness

Review the private pilot branch. Keep release gated while independent manual screen-reader and trusted GitHub validation remain open.

## Verified locally

- Production build, offline reload, IndexedDB editing and deletion, backup restoration and calendar import.
- 92 unit and integration cases and 11 browser scenarios.
- Zero observed Axe violations, keyboard-only trial creation and export, and responsive checks at all three required widths.
- Zero high or critical findings from the dependency audit and project-file secret scan.

## Outstanding release checks

- Run a manual screen-reader smoke test through the first-run trial workflow, alert navigation and file instructions.
- Confirm branch protections and required reviewer settings. Run trusted validation after review and integration into private `main`.
- Before any hosted pilot, verify access control, headers and PWA installation on the intended private HTTPS origin.
- Obtain owner approval for public distribution and confirm a product license.

The optional encrypted backup feature is outside this pilot.
