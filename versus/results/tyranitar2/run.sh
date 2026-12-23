#!/bin/bash
# Dragonite v1.3.2 against Tyranitar's searching player: every ordered pairing of the 15 teams, 10 games each, open teams.
# run.sh W, where W is a checkout with engine/ at 059d7bc3, tyranitar/ at 28d4b24f and versus/ built with
# tyranitar/tools/versus.patch applied. MINUTES: stop after that long; run it again to carry on.
exec 9>/tmp/versus-match.lock; flock -n 9 || { echo "already running"; exit 1; }
R=${OUT:-$(cd "$(dirname "$0")" && pwd)}; T=$(cd "$(dirname "$0")/.." && pwd)/teams.txt; cd "$1/engine" || exit 1
# at 059d7bc3 the spec's m= and hm= don't reach team preview, which reads these
export VGC_EVAL_WEIGHTS=$PWD/data/candidates/vnet_v131.json VGC_HUMAN=$PWD/data/candidates/human_policy_v131.json
exec timeout ${MINUTES:-60}m ../versus/target/release/versus "$T" "$R/games.jsonl" games=10 threads=4 seed=2 player=1 ms=2000 \
  dragonite=search:2000:hp=0.9:p=8000:t1=0.6/0.8:max:ad:te=5:m=data/candidates/vnet_v131.json:hm=data/candidates/human_policy_v131.json
