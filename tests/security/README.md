# Security tests (local, synthetic)

- `iso-hostile-experiment.mjs`: loads the real app (clone at `APPDIR`) with a hostile imported experiment fed through the feed path, and checks the iframe sandbox and CSP isolation. Includes a negative control. Needs `PUPPETEER_DIR` (a folder with puppeteer-core) and Chrome.
- `student-gate.mjs`: tests the student-access gate against a local dev copy of the admin worker with a fresh synthetic database (`synthetic-d1.sql` in `tests/row25/`). Run once with `MODE=OFF` (worker without `STUDENT_ACCESS`) and once with `MODE=ON` (worker started with `--var STUDENT_ACCESS:1`). Env: `WORKER_DIR`, `D1_STATE`, `SESSION_SECRET`, `WRANGLER`. The worker source is not in this repo.

Scope: local, one browser (Chrome headless), synthetic data. Not a penetration test and not a field result.
