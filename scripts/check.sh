#!/bin/sh
# Все тесты по файлам одновременно: sh scripts/check.sh
d=$(mktemp -d); for f in test/*.test.js; do node --test "$f" > "$d/$(basename $f)" 2>&1 & done; wait
grep -hA9 "^✖ " "$d"/* | cut -c1-600; cat "$d"/* | awk '/^ℹ pass/{p+=$3} /^ℹ fail/{f+=$3} END{print "прошло",p,"упало",f}'; rm -r "$d"
