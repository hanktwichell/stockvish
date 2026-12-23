#!/bin/bash
# The match of Dec 22, 2026, from a checkout with engine/ at d26eae8d (Dragonite v1.4) and tyranitar/ at 3b5b5abc:
# `run.sh ENGINE_DIR VERSUS_BINARY`. Stops after an hour; run it again to carry on.
R=$(cd "$(dirname "$0")" && pwd); N=$(cd "$R/../../engine/data/candidates" && pwd); cd "$1" && unset VGC_EVAL_WEIGHTS VGC_HUMAN
exec timeout 3600 "$2" "$R/teams.txt" "$R/games.jsonl" games=10 threads=4 seed=1 width=12:200:0 scout=5000 \
  dragonite=search:2000:hp=0.9:p=2400:max:ad:te=5:m=$N/vnet_v14.json:hm=$N/human_policy_v14.json
