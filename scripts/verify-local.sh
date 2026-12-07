#!/bin/sh
# Local verification: run before every push. There is no hosted CI on purpose.
set -e
cd "$(dirname "$0")/.."
echo "1/4 library tests"
node --test test/*.test.js
echo "2/4 task board and issues"
node scripts/check-tasks.mjs
echo "3/4 checklists parse"
for f in checklists/*.json; do node -e "JSON.parse(require('fs').readFileSync('$f','utf8'))" && echo "  ok $f"; done
echo "4/4 site build"
node site/scripts/build.mjs
echo "All checks passed."
