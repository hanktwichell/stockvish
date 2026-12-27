#!/usr/bin/env bash
# How current is each project's handoff file? Reads the table in docs/HANDOFF.md and looks at each branch on origin.
# Works in a temporary repository, so it never touches your checkout or its history.
#   scripts/handoff-status.sh
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
url=$(git remote get-url origin)
rows=$(sed -nE 's/^\| ([^|]+) \| [^|]+ \| `([^`]+)` \| `([^`]+STATE\.md)` \|$/\1|\2|\3/p' docs/HANDOFF.md)
[ -n "$rows" ] || { echo "No projects found in docs/HANDOFF.md" >&2; exit 1; }

tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
git init -q --bare "$tmp"
g() { git -C "$tmp" "$@"; }
g remote add origin "$url"
heads=$(git ls-remote --heads origin)
refs=()
while IFS='|' read -r _ b _; do
  if grep -q "refs/heads/$b\$" <<<"$heads"; then refs+=("+refs/heads/$b:refs/heads/$b"); fi
done <<<"$rows"
g fetch -q --depth 1 --filter=blob:none origin "${refs[@]}"

now=$(date +%s)
printf '%-17s %-22s %-10s %s\n' PROJECT "STATE UPDATED (UTC)" AGE "NEWEST COMMIT ON ITS BRANCH"
while IFS='|' read -r name b f; do
  tip=$(g log -1 --format=%ct "$b" 2>/dev/null) || { printf '%-17s %s\n' "$name" "branch $b is gone"; continue; }
  tipage="$(( (now - tip) / 60 )) min ago"
  up=$(g show "$b:$f" 2>/dev/null | sed -nE 's/^Updated: ([0-9-]+ [0-9:]+).*/\1/p' | head -1) || true
  if [ -z "$up" ]; then printf '%-17s %-22s %-10s %s\n' "$name" "none yet" "-" "$tipage"; continue; fi
  t=$(date -u -d "$up" +%s 2>/dev/null) || { printf '%-17s %s\n' "$name" "unreadable date: $up"; continue; }
  printf '%-17s %-22s %-10s %s\n' "$name" "$up" "$(( (now - t) / 60 )) min" "$tipage"
done <<<"$rows"
