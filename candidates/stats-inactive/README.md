# Inactive stats candidate (test-only, NOT loaded, NOT deployed)

Status: preparation only. Nothing here is referenced by index.html or the service worker. Stats collection on the live worker is OFF and this folder does not turn it on. Activation needs a separate owner approval.

Contents
- stats.js: dormant client sender. Inert unless window.SAAD_STATS is set to an https url. Sends only {m, k} as a simple text/plain POST, no cookies, no storage, no URL, no free text.
- app-hooks.patch: guarded one-line hooks for app.js (search, share attempts, visit, quiz_done, q_wrong, CMS video id). The hooks do nothing without the sender.
- tests/: local test scripts that need a local dev worker and a local D1 with synthetic rows. They use no real visitor data. Set LOCAL_DEV_SECRET to the local dev worker's SESSION_SECRET.

Proof so far (local, synthetic, lab Chrome): client 7/7, server 13/13, real-app events 12/12 (source, visit, search, share, js_error, perf lcp/cls/inp), CMS quiz 4/4, CMS lesson/challenge/video/book visits and shares 9/9, teacher role policy 19/19.

Limits, stated plainly
- Counts are events, not people. A minimum cell of 5 events does not mean 5 people and is not an anonymity guarantee.
- share counts a share ATTEMPT (the hook runs before the share dialog or copy, so a completed share is not verifiable).
- q_wrong is quiz-level (key = quiz item id). It does not give the hardest questions. A question-level metric would need new identifiers and a privacy design, so it is not built.
- visit for books uses the page item id of the requested book page. No book-level id exists.
- lesson_done is not wired. The app has no lesson-completion event. The owner must define "completed". This is a definition the owner has not given, separate from the hooks and test gaps above.
- inp and lcp/cls are lab Chrome buckets, not field data. The inp test used a synthetic 260 ms click handler.
- Bundled quizzes have no CMS id, so they send nothing.
- Retention in the worker is 396 days with a plain delete (no monthly merge).

## Running the tests from a fresh clone (portability and dependencies)
One command: `WORKER_DIR=... WRANGLER=... PUPPETEER_DIR=... ./run-local.sh` (see the header of run-local.sh). It builds a throwaway work folder, loads fixtures/synthetic-d1.sql into a local D1, applies app-hooks.patch to a COPY of the app (the real index.html and app.js are never modified), starts a local dev worker with STATS_ENABLED=1, resets stats_daily and stat_rl before each test file, and fails loudly if a test prints no results.
Still required, and not in this repo: a local folder with the worker source (worker.mjs) and a wrangler.toml with a D1 binding DB and vars APP_BASE, APP_ORIGIN=https://app.test, SESSION_SECRET, OWNER_LOGIN=owner (the worker source is not published here); wrangler; puppeteer-core with Chrome at /usr/bin/google-chrome; Node 20+.

Last run (2026-11-29, local, synthetic data, lab Chrome, worker = the deployed bytes bb8ebff5 plus the dashboard wording change below): t 7/7, t2 13/13, t3 12/12, t4q 4/4, t5v 8/8, t6dash 7/7. Earlier text in this file counted 9 for the CMS lesson/challenge/video/book group; the current t5v prints 8 checks.
- app-hooks.patch was regenerated on 2026-11-29: the earlier patch no longer applied to the current app.js (one hunk failed after the unrelated grade-route change). The new patch applies cleanly (git apply --check) and app.js still passes node --check with it.
- t6dash.mjs (new) opens the owner dashboard with a locally minted session and checks the wording. Against the deployed worker bytes it fails 6 of 7 checks (the deployed dashboard says values under the minimum are hidden "for privacy protection", does not say the numbers are events, labels shares as completed shares, and labels q_wrong as questions students got wrong). Against the corrected inactive worker it passes 7/7. The corrected worker file is NOT in this repo and is NOT deployed: deploying it is a worker change, left for the owner's decision.
- t79.mjs stays a prototype: it needs a worker with a local-only role policy that is not part of the live worker.
- t.mjs, t3, t4q and t5v use createRequire("./"), which current Node rejects; run-local.sh patches that line in its throwaway copy.

Which test needs what
- t.mjs (client on a stub page), t2.mjs (server, admin stats, cleanup), t3/t4q/t5v (real app), t6dash.mjs (dashboard wording): need the live-equivalent worker with the stats flag on.
- t2.mjs: its exact-count checks need an empty stats_daily (run-local.sh resets it).
