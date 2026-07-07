#!/usr/bin/env bash
# Scaffold a target project from the AI Dev Playbook templates.
# Usage:  ./bootstrap.sh /path/to/new-project [--force]
set -euo pipefail

if [ "$#" -lt 1 ]; then
  echo "usage: bootstrap.sh <target-dir> [--force]" >&2
  exit 2
fi

target="$1"
force="${2:-}"
kit="$(cd "$(dirname "$0")" && pwd)"
src="$kit/templates"

mkdir -p "$target"

# Copy templates recursively, preserving the .claude/ tree, without clobbering
# existing files unless --force is given.
while IFS= read -r -d '' f; do
  rel="${f#"$src"/}"
  dest="$target/$rel"
  mkdir -p "$(dirname "$dest")"
  if [ -e "$dest" ] && [ "$force" != "--force" ]; then
    echo "skip (exists): $rel   [use --force to overwrite]"
    continue
  fi
  cp "$f" "$dest"
  echo "copied: $rel"
done < <(find "$src" -type f -print0)

# Keep the hook executable.
[ -f "$target/.claude/hooks/filter-test-output.sh" ] && chmod +x "$target/.claude/hooks/filter-test-output.sh"

cat <<EOF

Done. Next:
  1. Fill in the TODOs in $target/AGENTS.md (routing map + scoped commands).
  2. Adjust permissions.deny in $target/.claude/settings.json for this repo.
  3. Open the project in your agent and say: "Read AGENTS.md and apply the dev playbook."
  4. For non-Claude agents, wire the adapter (see adapters/README.md).
EOF
