#!/bin/bash
# Metagross v0.3 against Tyranitar v1.12 in sets of three with open team sheets, as on the best-of-three ladder: every ordered pairing of the 15 teams, 3 sets each,
# all three games of a set always played (2,025 games), in Showdown's simulator, each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W m03=54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c t112=fb5280ef8c84b9f03cd882c9067837fdb8edb90e.
# Two games at a time, as each keeps two cores busy: one process for every other team of Tyranitar's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-metagross13.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/m03/engine B=$W/t112/engine A_KEY=metagross B_KEY=tyranitar TEAMS=../teams.txt OUT=${OUT:-.}
# Each set both have a new name, so their memories (mw's third number: a game the opponent lost counts for less) are of the set's earlier games only.
# Metagross's referee puts the natures on the sheets, as the ladder does.
# TYR_TRUST: what Tyranitar expects of a player it doesn't know (tyranitar/docs/PLAYER.md)
export ROUNDS=9 SETS=3 SPLIT=2 TYR_TRUST=0.3/0.05/0.5/0.95
# Nothing sets TYR_TURN: v1.12 needs it on the ladder only (tyranitar/docs/PLAYER.md).
unset TYR_TURN TYR_LADDER
export A_SPEC="eng:2000:ots:pv=8000:ad:path=$W/m03/metagross/target/release/metagross-engine"
export B_SPEC="eng:2000:ots:pv=7500:ad:mem=MEM:mw=0.9/4/0.35:own:op:tp=$W/book/book.json:path=$W/t112/tyranitar/ladder/target/release/tyranitar-engine"
# Metagross v0.3 (54f7c92e) has no memory with open sheets, and its default settings, as its project gave them.
# Without AMX, as the ladder's machine has none: these turn it off. Metagross's preview has the full 8 s.
export MG_NOTILES=1
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
