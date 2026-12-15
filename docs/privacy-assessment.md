# Privacy assessment

Subscription names, categories, amounts, currencies, dates, notes, cancellation URLs and preferences are stored in the browser’s IndexedDB. The app sends no records to a backend and has no accounts, trackers, remote assets, or analytics. It requests same-origin files for app loading and updates. Calendar alarm delivery belongs to the user’s calendar client.

CSV, JSON, and ICS files are plain text and can contain financial details. A cloud-synced downloads folder or calendar may copy those files outside the device. Opening a saved cancellation link deliberately visits a separate HTTPS site and suppresses the referrer. The browser or operating system may still apply its own history, syncing or backup behavior.

Data reset clears all records and restores default preferences for the current browser profile. It does not erase downloaded files, copies in calendar clients, data in other profiles, or the independently cached app shell. Clearing browser site data can remove all local records. Volume encryption and protection of the device and its profile depend on the platform. Passphrase-encrypted backups were optional and are outside this pilot.
