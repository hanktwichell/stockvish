#!/bin/bash
# Salamence v1.2 against Tyranitar v1.10 with closed team sheets, as on the normal ladder: every ordered pairing of the 15 teams, 10 games each, all of them
# played (2,250 games), with hidden teams in Showdown's simulator and each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W s12=975289046a0cd40dec4df01e518f55f2ff977da2 t110=c1970a17d1890a5bf64061f40e3d8431628a3ad0 t19=a47ea9f045a007ec1902784da81d9dc81350bfe3 (Salamence needs a processor with AMX: lscpu | grep amx_tile).
# Two games at a time, as each keeps two cores busy: one process for every other team of Tyranitar's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-salamence18.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/s12/engine B=$W/t19/engine A_KEY=salamence B_KEY=tyranitar TEAMS=../teams.txt OUT=${OUT:-.}
# Salamence's settings are those of its salamence/docs/HANDOFF.md, with its new memory of the opponent. Tyranitar's closed-ladder settings; TYR_TRUST is what it expects of a player it doesn't know (tyranitar/docs/PLAYER.md).
# Those that remember the opponent do so for the whole match, one memory for each half of the pairings
export ROUNDS=10 SPLIT=2 TYR_TRUST=0.65/0.05/0.2/0.95
export A_SPEC="eng:2000:cts:pv=8000:ad:mem=MEM:mw=0.9/4:own:op:bk:tp=$W/book/book.json:path=$W/s12/salamence/target/release/salamence-engine"
export B_SPEC="eng:2000:cts:pv=7500:ad:mem=MEM:mw=0.9/4:own:op:tp=$W/book/book.json:path=$W/t110/tyranitar/ladder/target/release/tyranitar-engine"
export SAL_SET=floor=1:pfloor=1:learn=1   # what v1.2 needs (salamence/docs/HANDOFF.md)
# Tyranitar v1.10's program plays through v1.9's harness (t19): only its judge.net is v1.10's own; the harness of its commit has Dragonite v1.9's changes.
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
