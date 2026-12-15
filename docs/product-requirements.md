# RenewalRadar pilot requirements

The pilot helps a person manually review subscriptions and trials, forecast the next month of charges, and see when to cancel. It uses the browser as its storage boundary. Templates supply common names, categories and billing cycles. Users supply the amount and next charge date.

| Requirement | Expected behavior |
| --- | --- |
| FR1 Records | Add, edit, archive, unarchive and delete subscriptions and trials. Maintain billing, deadline, usage and status fields. |
| FR2 Calculations | Compute recurrence and cancel-by dates on the device. Estimate monthly and annual costs per currency, with optional dashboard conversion using manually supplied rates. |
| FR3 Overview | Show charges in the next 30 calendar days, urgent deadlines, subscriptions unused for over 60 days and repeated active categories. |
| FR4 Transfer | Map CSV columns, preview row errors and import valid rows. Export all subscription records in CSV and create a restorable JSON backup including settings. |
| FR5 Reminders | Show deadlines due within 7 days and overdue dates. Export all-day calendar events with one-day alarms. |
| FR6 Templates | Prefill names, categories and billing periods. Receive amounts and dates from the user. |
| FR7 Find | Search by name, filter by category and status, and sort by charge date, deadline or annualized cost within currencies. |
| Local control | Install the static PWA, use the app offline after the shell is cached, and erase local records and settings from Data. |

The interface targets WCAG 2.2 AA, visible keyboard focus, 44 px targets and layouts without horizontal overflow at 360, 768 and 1280 px. Performance targets are a 250 KB gzipped JavaScript budget and LCP below 2.5 seconds on a throttled mobile profile. The acceptance tests are mapped in [requirements traceability](requirements-traceability.md).

Version 0.1 scope excludes bank and email integrations, accounts, synchronization, analytics, automated cancellations, payment processing, push/email reminder delivery and financial advice. Potential savings and product adoption remain unverified hypotheses.
