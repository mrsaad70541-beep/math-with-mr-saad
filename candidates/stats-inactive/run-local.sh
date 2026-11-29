#!/bin/bash
# Reproducible LOCAL run of the inactive stats candidate tests. Synthetic data only. Collection stays OFF in production.
# Needs (none are in this repo): WORKER_DIR = a local folder with the worker source (worker.mjs) and a wrangler.toml with a D1 binding named DB
# and vars APP_BASE, APP_ORIGIN=https://app.test, SESSION_SECRET, OWNER_LOGIN=owner; WRANGLER = path to the wrangler binary;
# PUPPETEER_DIR = a folder whose node_modules has puppeteer-core; Chrome at /usr/bin/google-chrome; Node 20+.
# Usage: WORKER_DIR=... WRANGLER=... PUPPETEER_DIR=... ./run-local.sh [t t2 t3 t4q t5v]
set -u
: "${WORKER_DIR:?}"; : "${WRANGLER:?}"; : "${PUPPETEER_DIR:?}"
HERE="$(cd "$(dirname "$0")" && pwd)"; REPO="$(cd "$HERE/../.." && pwd)"
WORK="$(mktemp -d)"; export CI=1; export PATH="$(dirname "$WRANGLER"):$PATH"
cp "$WORKER_DIR"/worker.mjs "$WORKER_DIR"/wrangler.toml "$WORK"/; ln -s "$PUPPETEER_DIR/node_modules" "$WORK/node_modules"
mkdir "$WORK/app-copy"; (cd "$REPO" && cp -r app.js index.html sw.js *.js *.json *.css *.svg *.png *.webmanifest "$WORK/app-copy"/ 2>/dev/null; cp -r assets data fonts icons "$WORK/app-copy"/ 2>/dev/null)
patch -s -p1 -d "$WORK/app-copy" < "$HERE/app-hooks.patch" || { echo "HOOK PATCH FAILED"; exit 2; }
cp "$HERE"/tests/*.mjs "$HERE"/stats.js "$WORK"/; cd "$WORK"; sed -i "s#createRequire('./')#createRequire(process.cwd()+'/')#" *.mjs  # the shipped tests use createRequire("./"), which current Node rejects
SECRET=$(sed -n 's/^SESSION_SECRET *= *"\(.*\)"/\1/p' wrangler.toml); export LOCAL_DEV_SECRET="$SECRET"
reset() { wrangler d1 execute DB --local --persist-to ./.state --command "DELETE FROM stats_daily; DELETE FROM stat_rl;" >/dev/null 2>&1; }
wrangler d1 execute DB --local --persist-to ./.state --file "$HERE/fixtures/synthetic-d1.sql" >/dev/null 2>&1
wrangler dev --port 8788 --persist-to ./.state --var STATS_ENABLED:1 > dev.log 2>&1 & WP=$!
for i in $(seq 1 30); do curl -s -o /dev/null http://127.0.0.1:8788/ && break; sleep 1; done
TESTS="${*:-t t2 t3 t4q t5v t6dash}"; FAILS=0
for t in $TESTS; do reset; OUT=$(timeout 150 node $t.mjs 2>&1); echo "=== $t"; echo "$OUT" | grep -E "^(PASS|FAIL)" | sed 's/^\(.\{150\}\).*/\1/'; echo "$OUT" | grep -qE "^FAIL" && FAILS=$((FAILS+1)); echo "$OUT" | grep -qE "ALL PASS|^FAILS" && echo "$OUT" | grep -E "ALL PASS|^FAILS"; P=$(echo "$OUT"|grep -c "^PASS"); F=$(echo "$OUT"|grep -c "^FAIL"); echo "$t: $P pass, $F fail"; [ "$P" = 0 ] && { echo "NO RESULTS (crash?). Last output:"; echo "$OUT" | tail -8 | cut -c1-200; FAILS=$((FAILS+1)); }; done
pkill -P $$ -f "wrangler dev" 2>/dev/null; kill $WP 2>/dev/null; pkill -f "workerd" 2>/dev/null
echo "files with failures: $FAILS"; [ "$FAILS" = 0 ]
