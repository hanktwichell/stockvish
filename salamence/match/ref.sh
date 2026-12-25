#!/bin/bash
# The reference match: Dragonite v1.5 against Tyranitar v1.2, closed sheets, held-out development teams, one core a side.
# ref.sh W PAIRS OUT PART PARTS, where W holds v15/ (059d7bc3) and t12/ (c44e8f9f), built, with their harness's packages, and sd/pokemon-showdown
W=$1; N=$W/v15/engine/data/candidates; H=$(cd "$(dirname "$0")" && pwd)
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/v15/engine B=$W/t12/engine A_KEY=dragonite15 B_KEY=tyranitar12 TEAMS=${TEAMS:-$H/../teams/dev.txt} PAIRS=$2 OUT=$3 SEED=${SEED:-ref}
export A_SPEC="eng:2000:cts:pv=8000:t1=0.6/0.8:mw=0.9/4:w=$N/vnet_v131.json:h=$N/human_policy_v131.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=$W/v15/engine/target/release/engine:op:hb:tp=$W/v15/engine/data/teams_md.json"
export B_SPEC="eng:2000:cts:pv=7500:ad:tp=$W/v15/engine/data/teams_md.json:path=$W/t12/tyranitar/ladder/target/release/tyranitar-engine"
mkdir -p "$OUT"; echo '{"a":"dragonite15","b":"tyranitar12"}' > "$OUT/match.json"
exec node "$H/match.js" "$4" "$5"
