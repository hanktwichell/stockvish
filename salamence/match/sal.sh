#!/bin/bash
# Salamence in real Showdown, closed sheets: sal.sh W OPPONENT PAIRS OUT PART PARTS, OPPONENT one of dragonite15 tyranitar12
# (their release settings, as ref.sh). W as in ref.sh. $BIN: salamence-engine; $SAL_NET, $SAL_SET: its network and settings.
# MS (2000): time a move; PV (8000): team preview; both sides' (Tyranitar's own preview setting is 7500 at most).
W=$1; N=$W/v15/engine/data/candidates; H=$(cd "$(dirname "$0")" && pwd); E=$(cd "$H/../../engine" && pwd); TP=$W/v15/engine/data/teams_md.json; MS=${MS:-2000}; PV=${PV:-8000}; PT=$((PV<7500?PV:7500))
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$E A_KEY=${KEY:-salamence} B_KEY=$2 TEAMS=${TEAMS:-$H/../teams/dev.txt} PAIRS=$3 OUT=$4 SEED=${SEED:-dev}
export A_SPEC="eng:$MS:cts:pv=$PV:ad:${SAL_SPEC:-}tp=$TP:path=$BIN"
case $2 in
dragonite15) export B=$W/v15/engine B_SPEC="eng:$MS:cts:pv=$PV:t1=0.6/0.8:mw=0.9/4:w=$N/vnet_v131.json:h=$N/human_policy_v131.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=$W/v15/engine/target/release/engine:op:hb:tp=$TP";;
tyranitar12) export B=$W/t12/engine B_SPEC="eng:$MS:cts:pv=$PT:ad:tp=$TP:path=$W/t12/tyranitar/ladder/target/release/tyranitar-engine";;
*) echo "unknown opponent $2" >&2; exit 2;;
esac
mkdir -p "$OUT"; echo "{\"a\":\"$A_KEY\",\"b\":\"$2\",\"net\":\"$(basename "$SAL_NET")\",\"set\":\"$SAL_SET\",\"ms\":$MS}" > "$OUT/match.json"
exec node "$H/match.js" "$5" "$6"
