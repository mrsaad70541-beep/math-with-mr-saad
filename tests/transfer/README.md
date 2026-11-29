# Progress transfer tests (local, synthetic)

Row 80 preparation, device-to-device only. `transfer.js` saves local progress to a file and restores it on another device with a merge. Nothing is sent anywhere. This is not account sync and not cloud sync, and does not close row 80.

- `transfer-merge.mjs`: 22 pure assertions (no browser). Round trip, per-group merge rules, idempotence, both directions, and hostile or malformed files (javascript: and quote-injection URLs, `__proto__` keys, wrong types and ranges, oversize, unknown groups, corrupt local storage). Run: `node tests/transfer/transfer-merge.mjs`.
- `transfer-app.mjs`: 11 assertions in the real app in headless Chrome (`APPDIR` = repo clone, `PUPPETEER_DIR` = a folder with puppeteer-core): export on device A, import on a fresh device B with its own data, merge results, escaped rendering, hostile file, no page errors, zero external requests. Service-worker registration errors from the harness are ignored.

Covered groups: saved, last watched, video positions, quiz best, achievements, plan, challenge history. Not covered by design: the mistakes bank (it holds rendered markup), error log, theme, book data.
Limits: one browser (Chrome headless), synthetic data, no physical device, no field use.
