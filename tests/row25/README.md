# Row 25 tests: stages, grades, terms, units, skills

Local tests for the admin hierarchy (stage, grade, term, unit, skill) and for hiding a grade. They run only against a local dev copy of the admin worker with a fresh synthetic database. They do not touch the live site and contain no real content or learner data. The worker source is not in this repo.

## What is covered
- `t25-hierarchy-api.mjs`: create empty stage, grade, term and unit; invalid id refused; edit term order and hide; publish, archive and delete.
- `t25-grade-hide-feed.mjs`: a hidden, draft or archived custom grade removes its lesson, term and unit from the public feed. Republishing restores them. Bundled grade g1 lessons are unaffected.
- `t25-grade-hide-share-stats.mjs`: the same suppression for the share page and for stats event eligibility, a scheduled-future grade, and an explicit hidden g1 grade item. Needs `STATS_ENABLED=1` on the dev worker.
- `t25-real-app.mjs`: the real app (this repo at `APPDIR`) with the feed passed through from the dev worker: a published skill item shows on a bundled lesson and disappears when archived; a custom grade is listed and shows its lesson; a hidden grade is not listed.
- `t25-cold-deeplink.mjs`: opening `#/g/<custom grade id>` cold shows the lesson list when published and a short unavailable note when hidden.

## Run
Create a fresh local D1 from `synthetic-d1.sql`, start the dev worker with the same persist path, then run a test with these environment variables: `WORKER_DIR` (dev worker folder), `D1_STATE` (persist path), `SESSION_SECRET` (the dev worker's local secret), `WRANGLER` (path to wrangler), `PUPPETEER_DIR` (a folder where puppeteer-core is installed), `APPDIR` (a clone of this repo), `OUT_DIR` (screenshot folder).

## Limits
- Hiding a grade suppresses its child items in the feed, share page and stats eligibility. The raw admin export still contains them.
- A skill has no order of its own. A unit is hidden by its status and the admin refuses to hide a unit that still has lessons. These are documented limits, not features.
- Skill add, publish and archive was checked in the real app, not on a physical device.
- Everything here is local and synthetic. It is not a field result.
