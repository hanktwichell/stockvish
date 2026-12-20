#!/usr/bin/env bash
# Merge origin/main into your branch and keep your work inside your folder.
#
#   scripts/sync-main.sh engine|app|teambuilder
#
# Run it on your own branch with everything committed. It is safe to run again, for example after resolving a conflict.
#  1. Merges the commit on main that moved your project into its folder. Your edits since then follow the move.
#  2. Moves files you added in new places since then (git leaves those at the root) into your folder; files that
#     came from main are left alone, also ones main has since removed.
#  3. Merges origin/main.
set -euo pipefail
F="${1:-}"
case "$F" in engine|app|teambuilder) ;; *) echo "usage: $0 engine|app|teambuilder" >&2; exit 2;; esac
cd "$(git rev-parse --show-toplevel)"
if ! git diff --quiet || ! git diff --cached --quiet; then echo "Commit or stash your changes first." >&2; exit 1; fi

git fetch -q origin main
MOVE=$(git log origin/main --format=%H --grep="^Move .* into $F/\$" -n 1)
[ -n "$MOVE" ] || { echo "Can't find the commit on main that moved $F/." >&2; exit 1; }

# 1. the move
if ! git merge-base --is-ancestor "$MOVE" HEAD; then
  if ! git -c merge.directoryRenames=true merge --no-edit -m "Merge the move of this project into $F/" "$MOVE"; then
    echo "Resolve the conflicts and commit, then run $0 $F again." >&2; exit 1
  fi
fi

# 2. files left outside the folder
moved=0
while IFS= read -r p; do
  [ -n "$p" ] || continue
  if [ -e "$F/$p" ]; then echo "  both $p and $F/$p exist: merge them by hand" >&2; continue; fi
  mkdir -p "$(dirname "$F/$p")"; git mv -k "$p" "$F/$p"; echo "  moved $p -> $F/$p"; moved=1
  rmdir -p "$(dirname "$p")" 2>/dev/null || true
done < <(git diff --name-only --no-renames --diff-filter=A "$MOVE" HEAD -- . ":(exclude)$F" \
         | while IFS= read -r p; do
             git cat-file -e "origin/main:$p" 2>/dev/null && continue           # main has it there: not yours
             c=$(git log --diff-filter=A -1 --format=%H HEAD -- "$p")
             [ -n "$c" ] && git merge-base --is-ancestor "$c" origin/main && continue   # main added it (and since removed it)
             echo "$p"
           done)
if [ $moved = 1 ]; then git commit -q -m "Move files added since the monorepo merge into $F/"; fi

# 3. main
if ! git -c merge.directoryRenames=false merge --no-edit origin/main; then
  echo "Resolve the conflicts and commit, then run $0 $F again." >&2; exit 1
fi

stray=$(git diff --name-only origin/main HEAD -- . ":(exclude)$F")
if [ -n "$stray" ]; then echo "Changed outside $F/ (compared with main), check these:"; echo "$stray" | sed 's/^/  /'; fi
echo "Synced with main. Work from $F/ and rebuild there; target/, node_modules/ and cache/ left at the root can go."
