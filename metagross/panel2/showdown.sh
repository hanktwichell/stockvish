#!/bin/bash
# Scores an engine against the panel in real Pokémon Showdown, at the engine's release settings:
#   showdown.sh W ENGINE PAIRS OUT [PARTS]
# W: the folder of versus/setup.sh (see metagross/match/mg.sh). ENGINE: mg, s11, d18 or t18, exactly as mg.sh plays them
# (its table of release settings is read from mg.sh, not copied, and MG_SET, MG_NET, MG_BIN, MG_SPEC work as there).
# Environment: SHEETS (cts | ots), MS (2000), PV (8000), TEAMS (teams/dev.txt), SEED (panel), MEMBERS (only these names,
# space-separated), PANEL (panel-showdown.txt), HL_NET (the human-like player's network), UNTIL.
# PAIRS pairs against every member; a stopped run carries on; the summary is OUT/summary.md.
# Never run anything else heavy while it plays: each game keeps two cores busy, and PARTS (default 2) games run at once.
SHEETS=${SHEETS:-cts}; W=$1; P=$(cd "$(dirname "$0")" && pwd); H=$P/../match; E=$(cd "$P/../../engine" && pwd); MS=${MS:-2000}; PV=${PV:-8000}; PT=$((PV<7500?PV:7500)); TP=$W/book/book.json
grep -q amx_tile /proc/cpuinfo || { echo "no AMX on this machine: Salamence and Metagross would play below strength" >&2; exit 3; }
eval "$(sed -n '/^spec() {/,/^}/p' "$H/mg.sh")"   # mg.sh's own table of the engines' release settings
a=$(spec "$2") || exit 2
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=${a%%|*} A_SPEC=${a#*|} A_KEY=$2 TEAMS=${TEAMS:-$P/../teams/dev.txt} PAIRS=$3 SEED=${SEED:-panel} TYR_TRUST=0.65/0.05/0.2/0.95
export HL_NET=${HL_NET:-$P/nets/human.bin}
case "$TEAMS" in *final.txt) [ -n "$FINAL_TEST" ] || { echo "teams/final.txt is for the one final test: set FINAL_TEST=1 if this is it" >&2; exit 4; };; esac
OUT=$4; PARTS=${5:-2}; HCTS=$([ "$SHEETS" = cts ] && echo -cts); mkdir -p "$OUT"
grep -v '^ *#' "${PANEL:-$P/panel-showdown.txt}" | while read -r name group dir bspec; do
  [ -z "$name" ] && continue
  [ -n "$MEMBERS" ] && ! echo " $MEMBERS " | grep -q " $name " && continue
  sub() { echo "$1" | W=$W E=$E P=$P MS=$MS PV=$PV PT=$PT SHEETS=$SHEETS TP=$TP HCTS=$HCTS envsubst '$W $E $P $MS $PV $PT $SHEETS $TP $HCTS'; }
  B=$(sub "$dir"); S=$(sub "$bspec")
  [ -d "$B/harness" ] || { echo "$name: $B is not built (see panel-showdown.txt); left out" >&2; continue; }
  mkdir -p "$OUT/$name"
  echo "{\"a\":\"$2\",\"b\":\"$name\",\"group\":\"$group\",\"sheets\":\"$SHEETS\",\"ms\":$MS,\"pv\":$PV,\"teams\":\"$(basename "$TEAMS")\",\"seed\":\"$SEED\",\"pairs\":$3,\"a_spec\":\"$A_SPEC\",\"b_spec\":\"$S\",\"mg_set\":\"${MG_SET:-}\",\"mg_net\":\"${MG_NET:-}\"}" > "$OUT/$name/match.json"
  seq 0 $((PARTS-1)) | B=$B B_SPEC=$S B_KEY=$name OUT=$OUT/$name xargs -P "$PARTS" -I{} node "$P/showdown.js" {} "$PARTS"
done
python3 "$P/summary.py" "$OUT"
