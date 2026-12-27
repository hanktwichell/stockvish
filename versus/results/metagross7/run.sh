#!/bin/bash
# Metagross v0.2 (7c52c5f2) against Tyranitar v1.11 (61d36946) in sets of three with open team sheets, as on the best-of-three ladder: every ordered
# pairing of the 15 teams, 3 sets each, all three games of a set always played (2,025 games), in Showdown's simulator, each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W m02=<7c52c5f2 in full> t111=<61d3694 in full>. Metagross needs a processor with AMX (lscpu | grep amx_tile).
# Two games at a time, as each keeps two cores busy: one process for every other team of Tyranitar's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1
exec 9>/tmp/versus-metagross7.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/m02/engine B=$W/t111/engine A_KEY=metagross B_KEY=tyranitar TEAMS=../teams.txt OUT=${OUT:-.}
# Each set both have a new name, so their memories (mw's third number: a game the opponent lost counts for less) are of the set's earlier games only.
# Metagross's referee puts the natures on the sheets, as the ladder does.
# TYR_TRUST: what Tyranitar expects of a player, as on the best-of-three ladder
export ROUNDS=9 SETS=3 SPLIT=2 TYR_TRUST=0.3/0.05/0.5/0.95
export A_SPEC="eng:2000:ots:pv=8000:ad:path=$W/m02/metagross/target/release/metagross-engine"
export B_SPEC="eng:2000:ots:pv=7500:ad:mem=MEM:mw=0.9/4/0.35:own:op:tp=$W/book/book.json:path=$W/t111/tyranitar/ladder/target/release/tyranitar-engine"
# Nothing sets TYR_TURN: v1.11 needs it on the ladder only (tyranitar/docs/PLAYER.md).
unset TYR_TURN
# Metagross v0.2 keeps no memory of opponents; its settings are the ladder's (from the integrator).
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
