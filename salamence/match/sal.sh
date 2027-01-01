#!/bin/bash
# Salamence in real Showdown, closed sheets: sal.sh W OPPONENT PAIRS OUT PART PARTS, OPPONENT one of dragonite15 dragonite16 dragonite17 dragonite19 dragonite112 tyranitar12 tyranitar13 tyranitar16 tyranitar110 tyranitar112, dragonite115 tyranitar113
# (their release settings: ref.sh, and versus/results/tyranitar3/run.sh for dragonite17 and tyranitar16, versus/results/salamence17 and 18 for dragonite19 and tyranitar110). W as in ref.sh. $BIN: salamence-engine; $SAL_NET, $SAL_SET: its network and settings.
# From dragonite17 and tyranitar16 on they play as on the ladder and remember Salamence for the whole match, one memory for each PART.
# TP: the book of teams all of them know (Dragonite v1.5's). dragonite115's preview is Salamence v1.6's with two patches of its own, built as W/s16e (versus/results/salamence31).
# ENG: the engine folder whose harness Salamence plays through (default: this checkout).
# SHEETS (cts): cts closed, ots open team sheets. MS (2000): time a move; PV (8000): team preview; both sides' (Tyranitar's own preview setting is 7500 at most).
SHEETS=${SHEETS:-cts}; W=$1; N=$W/v15/engine/data/candidates; H=$(cd "$(dirname "$0")" && pwd); E=${ENG:-$(cd "$H/../../engine" && pwd)}; TP=${TP:-$W/v15/engine/data/teams_md.json}; MS=${MS:-2000}; PV=${PV:-8000}; PT=$((PV<7500?PV:7500))
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$E A_KEY=${KEY:-salamence} B_KEY=$2 TEAMS=${TEAMS:-$H/../teams/dev.txt} PAIRS=$3 OUT=$4 SEED=${SEED:-dev}
export A_SPEC="eng:$MS:$SHEETS:pv=$PV:ad:${SAL_SPEC:-}tp=$TP:path=$BIN"
case $2 in
dragonite15) export B=$W/v15/engine B_SPEC="eng:$MS:$SHEETS:pv=$PV:t1=0.6/0.8:mw=0.9/4:w=$N/vnet_v131.json:h=$N/human_policy_v131.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=$W/v15/engine/target/release/engine:op:hb:tp=$TP";;
tyranitar12) export B=$W/t12/engine B_SPEC="eng:$MS:$SHEETS:pv=$PT:ad:tp=$TP:path=$W/t12/tyranitar/ladder/target/release/tyranitar-engine";;
dragonite16) N=$W/v16/engine/data/candidates; export B=$W/v16/engine B_SPEC="eng:$MS:$SHEETS:pv=$PV:rc=6:rh=$N/human_policy_v14.json:mr=4/0.5/1:mw=0.9/4:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=$W/v16/engine/target/release/engine:op:hb:tp=$TP:own";;
tyranitar13) export B=$W/t13/engine B_SPEC="eng:$MS:$SHEETS:pv=$PT:ad:tp=$TP:path=$W/t13/tyranitar/ladder/target/release/tyranitar-engine";;
dragonite17) N=$W/v17/engine/data/candidates; export BLOCK=100000 B=$W/v17/engine B_SPEC="eng:$MS:$SHEETS:pv=$PV:rc=6:rh=$N/human_policy_v14.json:mr=4/0.5/1:mw=0.9/4:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=$W/v17/engine/target/release/engine:op:hb:tp=$TP:own:rp=$N/reply_v17.json:ag=1";;
tyranitar16) export TYR_TRUST=0.65/0.05/0.2/0.95 BLOCK=100000 B=$W/t16/engine B_SPEC="eng:$MS:$SHEETS:pv=$PT:ad:mem=MEM:mw=0.9/4:own:op:tp=$TP:path=$W/t16/tyranitar/ladder/target/release/tyranitar-engine";;
dragonite19) N=$W/d19/engine/data/candidates; export BLOCK=100000 B=$W/d19/engine B_SPEC="eng:$MS:$SHEETS:pv=$PV:rc=6:rh=$N/human_policy_v14.json:mr=4/0.5/1:mw=0.9/4:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=$W/d19/engine/target/release/engine:op:hb:tp=$TP:own:rp=$N/reply_v17.json:ag=1";;
tyranitar110) export TYR_TRUST=0.65/0.05/0.2/0.95 BLOCK=100000 B=$W/t19/engine B_SPEC="eng:$MS:$SHEETS:pv=$PT:ad:mem=MEM:mw=0.9/4:own:op:tp=$TP:path=$W/t110/tyranitar/ladder/target/release/tyranitar-engine";;
dragonite112) N=$W/d112/engine/data/candidates; export BLOCK=100000 B=$W/d112/engine B_SPEC="eng:$MS:$SHEETS:pv=$PV:rc=3:pm=0,0,1@$N/salamence_net.bin:lk=0.3/$N/look_v111.bin:um:mr=4/0.5/1:mw=0.9/4:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=$W/d112/engine/target/release/engine:op:hb:tp=$TP:own:rp=$N/reply_v17.json:ag=1";;
tyranitar112) unset TYR_TURN TYR_LADDER; export TYR_TRUST=0.65/0.05/0.2/0.95 BLOCK=100000 B=$W/t112/engine B_SPEC="eng:$MS:$SHEETS:pv=$PT:ad:mem=MEM:mw=0.9/4:own:op:tp=$TP:path=$W/t112/tyranitar/ladder/target/release/tyranitar-engine";;
dragonite115) N=$W/d115/engine/data/candidates; export BLOCK=100000 B=$W/d115/engine B_SPEC="eng:$MS:$SHEETS:pv=$PV:rc=3:pm=0,0,1@$N/salamence_net.bin:lk=0.3/$N/look_v111.bin:mr=4/0.5/1:mw=0.9/4:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=cautious:te=5:path=$W/d115/engine/target/release/engine:op:hb:bk:tp=$TP:own:rp=$N/reply_v17.json:ag=1:um:mo:mv=$W/s16e/salamence/target/release/salamence-engine:ms=floor=1,pfloor=1,learn=1,people=ladder,ph=0.6,pe=0,ps=0,cap=0.5,habit=ladder,wont=0.5,pgames=6,pmost=0.9,pvnet=own,pvgrid=1,pn=35,look=$N/look_v114.bin,lshare=0.3";;
tyranitar113) unset TYR_TURN TYR_LADDER; export TYR_TRUST=0.65/0.05/0.2/0.95 BLOCK=100000 B=$W/t113/engine B_SPEC="eng:$MS:$SHEETS:pv=$PT:ad:mem=MEM:mw=0.9/4:own:op:tp=$TP:path=$W/t113/tyranitar/ladder/target/release/tyranitar-engine";;
*) echo "unknown opponent $2" >&2; exit 2;;
esac
mkdir -p "$OUT"; echo "{\"a\":\"$A_KEY\",\"b\":\"$2\",\"net\":\"$(basename "$SAL_NET")\",\"set\":\"$SAL_SET\",\"ms\":$MS}" > "$OUT/match.json"
exec node "$H/match.js" "$5" "$6"
