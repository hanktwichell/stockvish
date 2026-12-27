#!/bin/bash
# Salamence v1.4 (a2f16218) against Metagross v0.2 (7c52c5f2) in sets of three with open team sheets, as on the best-of-three ladder: every ordered
# pairing of the 15 teams, 3 sets each, all three games of a set always played (2,025 games), in Showdown's simulator, each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W s14=<a2f16218 in full> m02=<7c52c5f2 in full>. Both need a processor with AMX (lscpu | grep amx_tile).
# Two games at a time, as each keeps two cores busy: one process for every other team of Metagross's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1
exec 9>/tmp/versus-metagross2.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/s14/engine B=$W/m02/engine A_KEY=salamence B_KEY=metagross TEAMS=../teams.txt OUT=${OUT:-.}
# Each set both have a new name, so their memories (mw's third number: a game the opponent lost counts for less) are of the set's earlier games only.
# Salamence's referee puts the natures on the sheets, as the ladder does.
export ROUNDS=9 SETS=3 SPLIT=2
export A_SPEC="eng:2000:ots:pv=8000:ad:mem=MEM:mw=0.9/4/0.35:own:op:path=$W/s14/salamence/target/release/salamence-engine"
export B_SPEC="eng:2000:ots:pv=8000:ad:path=$W/m02/metagross/target/release/metagross-engine"
export SAL_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9   # what v1.4 needs (salamence/docs/HANDOFF.md)
# Metagross v0.2 keeps no memory of opponents; its settings are the ladder's (from the integrator).
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
