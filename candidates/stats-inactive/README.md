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
