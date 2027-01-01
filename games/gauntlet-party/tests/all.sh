#!/bin/bash
# Runs all the tests in four parts at the same time, which is much quicker:  bash tests/all.sh
cd "$(dirname "$0")" || exit 1
out=$(mktemp -d) bad=0 jobs=()
for n in 1 2 3 4; do node run.js $n/4 > "$out/$n" 2>&1 & jobs+=($!); done
for job in "${jobs[@]}"; do wait "$job" || bad=1; done
grep -h -v -e '^ok' -e '^All good' -e '^[0-9]* failed' "$out"/*
echo "$(cat "$out"/* | grep -c '^ok') tests passed, $(cat "$out"/* | grep -c '^FAIL') failed"
rm -r "$out"
exit $bad
