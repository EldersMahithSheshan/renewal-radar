# Requirements traceability

| ID | Implementation and validation |
| --- | --- |
| FR1 | Editor, detail view, IndexedDB and archive filters. Browser verified create, edit, cancel, archive, unarchive and delete. |
| FR2 | Local date module and per-currency cost model. Unit tests verify recurrences and exact fixture totals. On December 15, 2026, Mahith Sheshan approved optional dashboard conversion using manually entered rates and required retention of the original per-currency view. See the [freeze reconciliation](release-freeze.md#muse-acceptance-reconciliation). |
| FR3 | Dashboard payment list, urgent trials, unused flags and category overlap. Unit and browser fixtures exercise the overview. |
| FR4 | CSV preview, partial import and row errors, CSV download, JSON backup, transactional replacement. Unit and browser round trips verified. |
| FR5 | Alerts and ICS export with one-day alarm. Unit tests and Khal verified format and calendar import. |
| FR6 | Quick-add templates. Browser test verifies amount and next charge date remain user inputs. |
| FR7 | Name search, category and status filters, charge/deadline sorting and annual-value sorting within currencies. Browser workflow exercises archive filters and search. |
| AC1 | Passed. 69 date cases include month-end, leap years, custom cycles and deadline boundaries. |
| AC2 | Passed. 15 valid rows imported, five errors reported with line numbers. Export, reset and restore matched byte for byte. |
| AC3 | Passed. Calendar unit tests and Khal import verified seven all-day events with alarms. |
| AC4 | Passed. Hand-calculated USD, EUR and JPY fixture totals matched in **Original currencies**. The optional estimate is an owner-approved exception to Muse’s original no-conversion rule. The approval covers conversion behavior. See [release readiness](release-readiness.md) for publication status and open release gates. |
| AC5 | Offline, network egress, Axe and keyboard checks passed. The owner reported all 7 manual accessibility scenarios passed, including screen-reader announcements, keyboard navigation and 200% zoom. These results cover the reported scenarios. [Manual validation record](accessibility-validation.md) |
| AC6 | Passed in the tested Chromium configuration. Responsive, bundle size and mobile LCP budgets were met. |

## Journey review

| Journey | Validation |
| --- | --- |
| A · First run | Keyboard-only trial entry, date input, save and ICS export from the dashboard passed. The dashboard shows both the cancel-by and trial-end dates. |
| B · Trial rescue | The alert showed a trial ending in three days with a deadline tomorrow. The browser opened a mocked cancellation destination after explicit activation, then marking the trial cancelled removed the alert. |
| C · Monthly review | The dashboard showed independent currency totals and an unused flag. Archive, reset, JSON export and backup restore were exercised through the browser suite. |

See the [test report](test-report.md) and [release readiness](release-readiness.md).
