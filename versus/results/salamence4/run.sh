#!/bin/bash
# Salamence v1.0 (c25e1e54) against Tyranitar v1.8 (dd989051) in sets of three with open team sheets, as on the best-of-three ladder: every ordered
# pairing of the 15 teams, 3 sets each, all three games of a set always played (2,025 games), in Showdown's simulator, each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W s1=<c25e1e54 in full> t18=<dd98905 in full>. Salamence needs a processor with AMX (lscpu | grep amx_tile).
# Two games at a time, as each keeps two cores busy: one process for every other team of Tyranitar's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1
exec 9>/tmp/versus-salamence4.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/s1/engine B=$W/t18/engine REF=$W/t18/engine A_KEY=salamence B_KEY=tyranitar TEAMS=../teams.txt OUT=${OUT:-.}
# Each set both have a new name, so Tyranitar's memory (mw's third number: a game the opponent lost counts for less) is of the set's earlier games only.
# Salamence keeps nothing between games. Tyranitar's referee puts the natures on the sheets, as the ladder does; Salamence v1.0 doesn't read them.
# TYR_TRUST: what Tyranitar expects of a player, as on the best-of-three ladder
export ROUNDS=9 SETS=3 SPLIT=2 TYR_TRUST=0.3/0.05/0.5/0.95
export A_SPEC="eng:2000:ots:pv=8000:ad:path=$W/s1/salamence/target/release/salamence-engine"
export B_SPEC="eng:2000:ots:pv=7500:ad:mem=MEM:mw=0.9/4/0.35:own:op:tp=$W/book/book.json:path=$W/t18/tyranitar/ladder/target/release/tyranitar-engine"
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
