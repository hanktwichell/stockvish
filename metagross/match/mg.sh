#!/bin/bash
# A paired match in real Showdown between two of: mg (this folder's build), d18 (Dragonite v1.8), t18 (Tyranitar v1.8), s11 (Salamence v1.1),
# the last three from their release commits with the settings of versus/results/*/run.sh.
#   mg.sh W A B PAIRS OUT [PARTS]     W: made by versus/setup.sh W d18=47d7aeb9d6e9f3bd6d0701ad46b700f07f3ea6a4 t18=dd98905115b9f663da342480fec3a6573dbe7c02 s11=58886938b
# Environment: SHEETS (cts | ots), MS (2000) and PV (8000) for both sides, TEAMS (teams/dev.txt), SEED (dev), BLOCK (pairs a memory lasts; default: the whole match),
# SETS=3: sets of three with open sheets through bo3.js, as on the best-of-three ladder (PAIRS is then pairs of sets, six games each; STOP=1 ends a set at two wins).
# MG_SPEC (extra harness options of mg, e.g. "mem=MEM:"), MG_SET / MG_NET (the engine's settings and network), MG_BIN (another build), MG_SHEETS (mg's own sheet mode), MG_CHEAT (ceiling tests, see match.js), UNTIL.
# With A2_... the same for a second mg on side B when B is mg2 (MG2_BIN, MG2_SET, MG2_NET, MG2_SPEC): two builds of ours against each other.
# MG_MS / MG_PV: Metagross's own time for a move and a preview where it differs from the opponent's (MS, PV).
# Never run anything else heavy while a timed match plays: each game keeps two cores busy, and PARTS (default 2) games run at once.
SHEETS=${SHEETS:-cts}; W=$1; H=$(cd "$(dirname "$0")" && pwd); E=$(cd "$H/../../engine" && pwd); MS=${MS:-2000}; PV=${PV:-8000}; PT=$((PV<7500?PV:7500)); TP=$W/book/book.json
grep -q amx_tile /proc/cpuinfo || { echo "no AMX on this machine: Salamence and Metagross would play below strength" >&2; exit 3; }
spec() {  # name -> engine folder, harness spec, extra environment
  local N
  case $1 in
  mg)  echo "$E|eng:${MG_MS:-$MS}:${MG_SHEETS:-$SHEETS}:pv=${MG_PV:-$PV}:ad:${MG_SPEC:-}tp=$TP:path=${MG_BIN:-$H/../target/release/metagross-engine}";;
  mg2) echo "$E|eng:$MS:${MG2_SHEETS:-$SHEETS}:pv=$PV:ad:${MG2_SPEC:-}tp=$TP:path=${MG2_BIN:?}";;
  s11) echo "$W/s11/engine|eng:$MS:$SHEETS:pv=$PV:ad:$([ "$SHEETS" = cts ] && echo "tp=$TP:")path=$W/s11/salamence/target/release/salamence-engine";;
  s12|s13) echo "$W/$1/engine|eng:$MS:$SHEETS:pv=$PV:ad:mem=MEM:mw=$([ "$SHEETS" = ots ] && echo 0.9/4/0.35 || echo 0.9/4):own:op:$([ "$SHEETS" = cts ] && echo "bk:tp=$TP:")path=$W/$1/salamence/target/release/salamence-engine";;
  d18) N=$W/d18/engine/data/candidates; local mw=0.9/4; [ "$SHEETS" = ots ] && mw=0.9/4/0.35
       echo "$W/d18/engine|eng:$MS:$SHEETS:pv=$PV:rc=6:rh=$N/human_policy_v14.json:mr=4/0.5/1:mw=$mw:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=$W/d18/engine/target/release/engine:op:hb:$([ "$SHEETS" = cts ] && echo "tp=$TP:")own:rp=$N/reply_v17.json:ag=1";;
  t18) local mw=0.9/4; [ "$SHEETS" = ots ] && mw=0.9/4/0.35
       echo "$W/t18/engine|eng:$MS:$SHEETS:pv=$PT:ad:mem=MEM:mw=$mw:own:op:tp=$TP:path=$W/t18/tyranitar/ladder/target/release/tyranitar-engine";;
  *) echo "unknown player $1" >&2; exit 2;;
  esac
}
# Salamence v1.2 (s12=975289046) and v1.3 (s13=c281c1019), with a memory of their own: the settings of salamence/docs/HANDOFF.md
case " $2 $3 " in *" s12 "*) export SAL_SET=floor=1:pfloor=1:learn=1;; *" s13 "*) export SAL_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5;; esac
a=$(spec "$2") || exit 2; b=$(spec "$3") || exit 2
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=${a%%|*} A_SPEC=${a#*|} B=${b%%|*} B_SPEC=${b#*|} A_KEY=$2 B_KEY=$3 TEAMS=${TEAMS:-$H/../teams/dev.txt} PAIRS=$4 OUT=$5 SEED=${SEED:-dev} BLOCK=${BLOCK:-100000}
# what Tyranitar expects of a player it doesn't know: its closed-ladder and its best-of-three-ladder settings (versus/results/salamence6 and salamence4)
export TYR_TRUST=$([ "$SHEETS" = ots ] && echo 0.3/0.05/0.5/0.95 || echo 0.65/0.05/0.2/0.95)
# the referee: this checkout's, which puts the natures on the open sheets
export REF=$E; [ -n "$SETS" ] && [ "$SHEETS" != ots ] && { echo "SETS needs SHEETS=ots" >&2; exit 2; }
# each side's engine takes its own settings from the environment; a second build of ours reads MG2_* through its wrapper
PARTS=${6:-2}; mkdir -p "$OUT"
echo "{\"a\":\"$2\",\"b\":\"$3\",\"sheets\":\"$SHEETS\",\"ms\":$MS,\"pv\":$PV,\"teams\":\"$(basename "$TEAMS")\",\"seed\":\"$SEED\",\"pairs\":$4,\"sets\":${SETS:-0},\"stop\":\"${STOP:-}\",\"tyr_trust\":\"$TYR_TRUST\",\"a_spec\":\"$A_SPEC\",\"b_spec\":\"$B_SPEC\",\"mg_set\":\"${MG_SET:-}\",\"mg_net\":\"${MG_NET:-}\"}" > "$OUT/match.json"
JS=match.js; [ -n "$SETS" ] && JS=bo3.js
seq 0 $((PARTS-1)) | xargs -P "$PARTS" -I{} sh -c "node '$H/$JS' {} $PARTS 2>> '$OUT/err.{}.log'"
if [ -n "$SETS" ]; then python3 "$H/score3.py" "$OUT"; else python3 "$H/score.py" "$OUT"; fi
