#!/usr/bin/env bash
set -euo pipefail

npm run lint & lint_pid=$!
npm run typecheck & typecheck_pid=$!
npm run check:contracts & contracts_pid=$!
npm test & tests_pid=$!

status=0
for pid in "$lint_pid" "$typecheck_pid" "$contracts_pid" "$tests_pid"; do
  wait "$pid" || status=1
done
exit "$status"
