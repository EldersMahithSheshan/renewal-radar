# Owner screen-reader acceptance checklist

Use Windows Narrator with Microsoft Edge, or another authorized screen reader and a supported browser. Use the private preview if the reader can access it, or serve the extracted reviewed ZIP on your local computer. Use a fresh browser profile and synthetic records.

On Windows, press **Win+Ctrl+Enter** to start Narrator. Use **Tab** and **Shift+Tab** for focus, **Enter** or **Space** to activate controls, and the arrow keys for selects. Record the Windows, browser and screen-reader versions, commit, origin, date and tester. The spoken wording can vary. Check that the information arrives at the right time and in a useful order.

| Step | Expected result |
| --- | --- |
| Start on an empty dashboard. Tab to **Skip to content** and activate it. Explore the nav. | Focus reaches the Dashboard heading. Dashboard, Subscriptions, Alerts and Data are named, and the active page is identifiable. |
| Open **Add your first subscription**. Tab around the dialog and then press Escape. | Narrator announces the dialog title and labelled inputs. Focus stays inside while open and returns to the opener when dismissed. |
| Create a synthetic USD free trial with a nonzero conversion charge and a renewal date within 30 days. Try saving with a required field missing, then correct it. | The error is associated with its field and focus moves to the first invalid input. The status, dates, save confirmation and dashboard destination are understandable. |
| Visit **Alerts**. Read a trial, open its details, then open the ICS export confirmation. | The trial end, cancellation deadline and urgency are distinguishable. The dialog title, privacy message and download action are discoverable. |
| Add one synthetic active USD subscription to exercise totals. Return to Dashboard. Select **LKR** under **Spending currency**. Enter zero in a rate field, submit, correct it to a synthetic positive value, and save. | The currency and rate controls are named. The error and save status are announced. Converted estimates and original payment amounts can be distinguished. **Original currencies** restores separate totals. |
| Use **Data**. Select a synthetic CSV with one valid and one invalid row, then open JSON restore with a test backup. | The file controls and mapping fields are named. Row numbers, validation messages and the valid/invalid counts can be read. The restore dialog explains replacement before confirmation. |
| Check at 200% zoom and with the keyboard. Reopen the app offline after a successful first visit. | Focus is visible and unobscured, labels and buttons remain reachable, and the cached app and saved synthetic data can be read offline. |

Record **Pass**, **Fail** or **Blocked** per row. For failures, include the control label, keystrokes, actual announcement, expected announcement, focus result and severity. The gate closes after the owner or authorized tester has recorded the smoke test and reviewed any blocking findings. [Microsoft Narrator guide](https://support.microsoft.com/windows/complete-guide-to-narrator-e4397a0d-ef4f-b386-d8ae-c172f109bdb1)
