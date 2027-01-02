#!/bin/bash
# Salamence v1.8 against Tyranitar v1.14 in sets of three with open team sheets, as on the best-of-three ladder: every ordered pairing of the 15 teams, 3 sets each,
# all three games of a set always played (2,025 games), in Showdown's simulator, each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W s18=1a6589c9813421bed2e62a8bb2466cf81ac30fce t114=fa6ba893b16a32d5bfe69de4699812d5dc7b65bd.
# Two games at a time, as each keeps two cores busy: one process for every other team of Tyranitar's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-tyranitar44.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/s18/engine B=$W/t114/engine A_KEY=salamence B_KEY=tyranitar TEAMS=../teams.txt OUT=${OUT:-.}
# Each set both have a new name, so their memories (mw's third number: a game the opponent lost counts for less) are of the set's earlier games only.
# Salamence's referee puts the natures on the sheets, as the ladder does.
# TYR_TRUST: what Tyranitar expects of a player it doesn't know (tyranitar/docs/PLAYER.md)
export ROUNDS=9 SETS=3 SPLIT=2 TYR_TRUST=0.3/0.05/0.5/0.95
# Nothing sets TYR_TURN: v1.14 needs it on the ladder only (tyranitar/docs/PLAYER.md).
unset TYR_TURN TYR_LADDER
export A_SPEC="eng:2000:ots:pv=8000:ad:mem=MEM:mw=0.9/4/0.35:own:op:path=$W/s18/salamence/target/release/salamence-engine"
export B_SPEC="eng:2000:ots:pv=7500:ad:mem=MEM:mw=0.9/4/0.35:own:op:tp=$W/book/book.json:path=$W/t114/tyranitar/ladder/target/release/tyranitar-engine"
export SAL_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:w8=battle:pgames=6:pmost=0.9:pvnet=own:pvgrid=1:pn=35:top=wide:t8=1:tw=0.25; unset SAL_NET   # what v1.8 needs: v1.7's with top=wide:t8=1:tw=0.25, which bring in the network salamence/nets/v18-wide.bin
# Without AMX, as in all our matches so far, so the scores compare (the ladder's machine has had AMX since December 31, 2026): these turn it off. pn=35 stops a preview of Salamence's program at 35 searches, a little under what that machine usually manages.
export SAL_NOTILES=1
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
