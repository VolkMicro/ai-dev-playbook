#!/usr/bin/env bash
# filter-test-output.sh — run a noisy command but keep the context lean.
#
# Usage:  .claude/hooks/filter-test-output.sh <command> [args...]
# Example: .claude/hooks/filter-test-output.sh npm test
#
# Playbook rule (hard, non-negotiable): a filter must NEVER hide a failure to save
# tokens. This shows every FAIL/ERROR/warning line verbatim plus a short head/tail,
# and it always exits with the underlying command's real exit code.

set -o pipefail

if [ "$#" -eq 0 ]; then
  echo "usage: filter-test-output.sh <command> [args...]" >&2
  exit 2
fi

tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT

# Run the command, tee full output to a temp file, stream nothing raw.
"$@" >"$tmp" 2>&1
code=$?

total=$(wc -l < "$tmp")

if [ "$code" -eq 0 ]; then
  # Success: a short summary is enough.
  echo "PASS (exit 0) — $total lines suppressed. Tail:"
  tail -n 8 "$tmp"
else
  # Failure: surface everything that matters, verbatim.
  echo "FAIL (exit $code) — $total lines total. All FAIL/ERROR/WARN lines + tail below:"
  echo "----- matched -----"
  grep -nEi 'fail|error|assert|exception|traceback|✗|✘|not ok|panic|warn' "$tmp" || echo "(no keyword matches — showing tail)"
  echo "----- tail -----"
  tail -n 25 "$tmp"
fi

exit "$code"
