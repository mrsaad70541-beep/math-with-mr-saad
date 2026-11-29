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
- lesson_done is not wired. The app has no lesson-completion event. The owner must define "completed".
- inp and lcp/cls are lab Chrome buckets, not field data. The inp test used a synthetic 260 ms click handler.
- Bundled quizzes have no CMS id, so they send nothing.
- Retention in the worker is 396 days with a plain delete (no monthly merge).

## Running the tests from a fresh clone (portability and dependencies)
Required, none of it in this repo: a local copy of the worker source with a local wrangler dev setup (the worker source is not published here), puppeteer-core with a Chrome binary, and Node 20+.
1. Create a local D1 and load fixtures/synthetic-d1.sql (wrangler d1 execute DB --local --persist-to ./.state --file fixtures/synthetic-d1.sql).
2. Start the dev worker with --persist-to ./.state, vars STATS_ENABLED=1, APP_ORIGIN=https://app.test, SESSION_SECRET (any 16+ chars) and OWNER_LOGIN=owner. Export LOCAL_DEV_SECRET with the same SESSION_SECRET for the tests that mint sessions.
3. Copy the app files from the repo into ./app-copy and apply app-hooks.patch to app.js (tests t3, t4q and t5v load that copy; the real index.html is never modified).
4. Reset between runs: DELETE FROM stats_daily; DELETE FROM stat_rl (counts add up across runs and the rate limit is 60 per minute).

Which test needs what
- t.mjs (client on a stub page), t2.mjs (server, admin stats, cleanup), t3/t4q/t5v (real app): need the live-equivalent worker only (the shipped v8e15 behavior, stats flag on).
- t2.mjs: its exact-count checks need an empty stats_daily.
- t79.mjs: a PROTOTYPE. It needs a worker with an extra local-only teacher role policy that is NOT part of the live worker and is NOT in this repo, so t79 cannot run from this repo alone. Treat it as a record of the policy checks, not a runnable test. The role is deny-by-default and has no real login.
- The dashboard wording shown in screenshots (event counts, not people) is also a local worker change, not deployed.
