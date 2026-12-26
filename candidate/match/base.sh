#!/bin/bash
# base.sh W A B PAIRS OUT: a paired full-time match in real Showdown between two releases, each with the settings of its own release. Resumable: run it again to go on.
# W is made by ../../versus/setup.sh plus `s13`, `s14` and `m02` (worktrees of the commits below, built with RUSTFLAGS="-C target-cpu=native").
# Players: s14 Salamence v1.4 a2f16218e, s13 Salamence v1.3 c281c1019, m02 Metagross v0.2 7c52c5f27, s12 Salamence v1.2 975289046, d18 Dragonite v1.8 47d7aeb9d.
# Environment: SHEETS (cts or ots), SEED, TEAMS (default Metagross's 100 development teams), BLOCK (pairs a memory lasts, both sides alike; default 50), MINUTES (start no new pair after that long).
# Each game keeps two cores busy and two games run at once: nothing else may run on a 4-core machine meanwhile.
SHEETS=${SHEETS:-cts}; W=$1; here=$(cd "$(dirname "$0")" && pwd); TP=$W/book/book.json
grep -q amx_tile /proc/cpuinfo || { echo "no AMX: Salamence and Metagross would play below strength" >&2; exit 3; }
mw=0.9/4 mw4=0.9/8@0.8; [ "$SHEETS" = ots ] && mw=0.9/4/0.35 mw4=0.9/8/0.35@0.8
closed() { [ "$SHEETS" = cts ] && echo "$1"; }
spec() {
  local N=$W/d18/engine/data/candidates
  case $1 in
  s13|s12) echo "$W/$1/engine|eng:2000:$SHEETS:pv=8000:ad:mem=MEM:mw=$mw:own:op:$(closed "bk:tp=$TP:")path=$W/$1/salamence/target/release/salamence-engine";;
  s14) echo "$W/s14/engine|eng:2000:$SHEETS:pv=8000:ad:mem=MEM:mw=$mw4:own:op:$(closed "bk:tp=$TP:")path=$W/s14/salamence/target/release/salamence-engine";;
  m02) echo "$W/m02/engine|eng:2000:$SHEETS:pv=8000:ad:tp=$TP:path=$W/m02/metagross/target/release/metagross-engine";;
  # the same engine with MG2_SET (default belief=1, that is without planning for an opponent who cannot see our sets)
  m02b) echo "$W/m02/engine|eng:2000:$SHEETS:pv=8000:ad:tp=$TP:path=$here/mg2.sh";;
  d18) echo "$W/d18/engine|eng:2000:$SHEETS:pv=8000:rc=6:rh=$N/human_policy_v14.json:mr=4/0.5/1:mw=$mw:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=$W/d18/engine/target/release/engine:op:hb:$(closed "tp=$TP:")own:rp=$N/reply_v17.json:ag=1";;
  *) echo "unknown player $1" >&2; exit 2;;
  esac
}
a=$(spec "$2") || exit 2; b=$(spec "$3") || exit 2
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=${a%%|*} A_SPEC=${a#*|} B=${b%%|*} B_SPEC=${b#*|} A_KEY=$2 B_KEY=$3 TEAMS=${TEAMS:-$here/../lab/w/mg/metagross/teams/dev.txt} PAIRS=$4 OUT=$5 SEED=${SEED:-base} BLOCK=${BLOCK:-50}
# the referee puts the natures on open sheets, as the ladder does
export REF=$W/m02/engine
export SAL_SET=floor=1:pfloor=1:learn=1; case "$2 $3" in *s13*|*s14*) SAL_SET=$SAL_SET:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5;; esac; case "$2 $3" in *s14*) SAL_SET=$SAL_SET:habit=ladder:wont=0.5:pgames=6:pmost=0.9;; esac
# Metagross reads its book of known teams from MG_BOOK only; without it it plays from the usage lists alone and says nothing
[ "$SHEETS" = cts ] && export MG_SET=belief=1:blind=0.3 MG_BOOK=$TP
export MG2_REAL=$W/m02/metagross/target/release/metagross-engine MG2_SET=${MG2_SET:-belief=1}
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
mkdir -p "$OUT"
echo "{\"a\":\"$2\",\"b\":\"$3\",\"sheets\":\"$SHEETS\",\"seed\":\"$SEED\",\"pairs\":$4,\"block\":$BLOCK,\"teams\":\"$(basename "$TEAMS")\",\"a_spec\":\"$A_SPEC\",\"b_spec\":\"$B_SPEC\",\"sal_set\":\"$SAL_SET\",\"mg_set\":\"${MG_SET:-}\",\"mg2_set\":\"$MG2_SET\",\"mg_book\":\"$(basename "${MG_BOOK:-}")\"}" | sed "s|$W|W|g" > "$OUT/match.json"
seq 0 1 | xargs -P 2 -I{} sh -c "node '$W/m02/metagross/match/match.js' {} 2 2>> '$OUT/err.{}.log'"
python3 "$W/m02/metagross/match/score.py" "$OUT"
