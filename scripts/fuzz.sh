#!/usr/bin/env bash
# Случайные диалоги с другими зёрнами, по 3 процесса на зерно: bash scripts/fuzz.sh 1 2
for s in "${@:-7}"; do (SEED=$s node --test test/fuzz-*.test.js 2>&1 | grep -E "seed:|Error|диалог:|^ℹ (pass|fail)" | cut -c1-900) & done; wait
