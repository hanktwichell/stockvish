#!/bin/bash
# real.sh W DIR ADD FOE PAIRS OUT: our build (DIR, from ../build/build.sh) against an older engine that is not in the final test, real Showdown, 2 s a move. ADD: settings on top of v1.5's (reply=1), or none.
# FOE: s13 Salamence v1.3, m02 Metagross v0.2, d18 Dragonite v1.8 (W and their settings: base.sh). Both arms (ADD and none) get the same SEED and so the same teams and sides: read their difference pair by pair (real.py).
# Environment as in base.sh: SHEETS (cts or ots), SEED, TEAMS, BLOCK, MINUTES; MS (2000) for trials. Resumable. Nothing else may run on a 4-core machine meanwhile.
W=$1; D=$2; ADD=$3; F=$4; N=$5; O=$6; SHEETS=${SHEETS:-cts}; MS=${MS:-2000}; here=$(cd "$(dirname "$0")" && pwd); TP=$W/book/book.json
grep -q amx_tile /proc/cpuinfo || { echo "no AMX here" >&2; exit 3; }
mw=0.9/4 mw4=0.9/8@0.8; [ $SHEETS = ots ] && mw=0.9/4/0.35 mw4=0.9/8/0.35@0.8; tp=; bk=; [ $SHEETS = cts ] && tp=tp=$TP: bk=bk:$tp
export OUR_BIN=$D/salamence/target/release/salamence-engine OUR_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own; [ "$ADD" = none ] || OUR_SET=$OUR_SET:$ADD
export A=$D/engine A_KEY=ours A_SPEC=eng:$MS:$SHEETS:pv=8000:ad:mem=MEM:mw=$mw4:own:op:${bk}path=$here/ours.sh
C=$W/d18/engine/data/candidates; case $F in
s13) B=$W/s13/engine B_SPEC=eng:$MS:$SHEETS:pv=8000:ad:mem=MEM:mw=$mw:own:op:${bk}path=$W/s13/salamence/target/release/salamence-engine; export SAL_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5;;
m02) B=$W/m02/engine B_SPEC=eng:$MS:$SHEETS:pv=8000:ad:tp=$TP:path=$W/m02/metagross/target/release/metagross-engine; [ $SHEETS = cts ] && export MG_SET=belief=1:blind=0.3 MG_BOOK=$TP;;
d18) B=$W/d18/engine B_SPEC=eng:$MS:$SHEETS:pv=8000:rc=6:rh=$C/human_policy_v14.json:mr=4/0.5/1:mw=$mw:w=$C/vnet_v16.json:h=$C/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=$W/d18/engine/target/release/engine:op:hb:${tp}own:rp=$C/reply_v17.json:ag=1;;
*) echo "unknown engine $F" >&2; exit 2;; esac
export B B_SPEC B_KEY=$F SHOWDOWN_DIR=$W/sd/pokemon-showdown TEAMS=${TEAMS:-$here/../lab/w/mg/metagross/teams/dev.txt} PAIRS=$N OUT=$O SEED=${SEED:?} BLOCK=${BLOCK:-50} REF=$W/m02/engine
[ -z "$MINUTES" ] || export UNTIL=$(($(date +%s) + MINUTES * 60)); mkdir -p $O
echo "{\"a\":\"ours\",\"b\":\"$F\",\"add\":\"$ADD\",\"sheets\":\"$SHEETS\",\"ms\":$MS,\"seed\":\"$SEED\",\"pairs\":$N,\"block\":$BLOCK,\"teams\":\"$(basename $TEAMS)\",\"build\":\"$(sha256sum $OUR_BIN | cut -c1-16)\",\"our_set\":\"$OUR_SET\"}" > $O/match.json
seq 0 1 | xargs -P 2 -I{} sh -c "node '$W/m02/metagross/match/match.js' {} 2 2>> '$O/err.{}.log'"
