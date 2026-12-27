#!/bin/bash
# The opening tests behind the team guides: every way to bring and lead, played by Dragonite v1.9 against the 16 common
# tournament teams of guides/meta (whose four are drawn from the human preview model).
#   scripts/guide-games.sh DIR ROUNDS TEAM.txt...      DIR: build and results (DIR/out/TEAM.tsv, one line a game; reruns resume)
#   CONFIRM=1: instead plays each opponent's best openings of the first pass again on fresh dice (DIR/out/TEAM.confirm.tsv)
set -euo pipefail
cd "$(dirname "$0")/.."; HERE=$PWD; D=$(mkdir -p "$1" && cd "$1" && pwd); R=$2; shift 2
V=58bfe059edca3d16431cf332b0f6b298728c924a; W=$D/v19; export CARGO_TARGET_DIR=$D/target; mkdir -p "$D/out"
if [ ! -x "$D/target/release/leadtest" ]; then
  git cat-file -e $V^{commit} 2>/dev/null || git fetch -q origin $V
  [ -d "$W" ] || git worktree add -q --detach "$W" $V
  cp results/leads/leadtest.rs "$W/engine/src/bin/"
  (cd "$W/engine" && cargo build --release --bin leadtest 2>&1 | tail -2)
fi
export VGC_EVAL_WEIGHTS=data/candidates/vnet_v16.json VGC_HUMAN=data/candidates/human_policy_v16.json
B=search:50:hp=0.9:mr=4/0.5/1:rp=data/candidates/reply_v17.json:ag=1:te=5:st=greedy
P=(player=$B:p=240 opp=$B:pv=h threads=4)
one() { echo "=== [gen9championsvgc2026regmd] $1 ==="; echo; grep -v '^#' "$2"; echo; }
for f in guides/meta/*.txt; do one "$(basename "$f" .txt)" "$f"; done > "$D/meta.txt"
for f; do
  t=$(basename "$f" .txt); one "$t" "$HERE/$f" > "$D/$t.txt"
  if [ -z "${CONFIRM:-}" ]; then
    (cd "$W/engine" && "$D/target/release/leadtest" "$D/$t.txt" "$D/meta.txt" "$D/out/$t.tsv" rounds=$R seed=77 "${P[@]}" 2>/dev/null)
  else
    for m in guides/meta/*.txt; do
      id=$(basename "$m" .txt); one "$id" "$m" > "$D/one.txt"
      (cd "$W/engine" && "$D/target/release/leadtest" "$D/$t.txt" "$D/one.txt" "$D/out/$t.confirm.tsv" rounds=$R seed=78 only=$(node "$HERE/scripts/guide-picks.mjs" "$D/out/$t.tsv" --best 4 --opponent "$id"),auto "${P[@]}" 2>/dev/null)
    done
  fi
  echo "$t: $(cat "$D/out/$t"*.tsv | wc -l) games"
done
