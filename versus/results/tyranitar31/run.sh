#!/bin/bash
# Salamence v1.6 against Tyranitar v1.13 with closed team sheets, as on the normal ladder: every ordered pairing of the 15 teams, 10 games each, all of them
# played (2,250 games), with hidden teams in Showdown's simulator and each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W s16=8b0896f8ad117529aa256e08ba48906280168b40 t113=b259b8a74de990c1cee66cba4e1f930a700ec943.
# Two games at a time, as each keeps two cores busy: one process for every other team of Tyranitar's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-tyranitar31.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/s16/engine B=$W/t113/engine A_KEY=salamence B_KEY=tyranitar TEAMS=../teams.txt OUT=${OUT:-.}
# Those that remember the opponent do so for the whole match, one memory for each half of the pairings
# TYR_TRUST: what Tyranitar expects of a player it doesn't know (tyranitar/docs/PLAYER.md)
export ROUNDS=10 SPLIT=2 TYR_TRUST=0.65/0.05/0.2/0.95
# Nothing sets TYR_TURN: v1.13 needs it on the ladder only (tyranitar/docs/PLAYER.md).
unset TYR_TURN TYR_LADDER
export A_SPEC="eng:2000:cts:pv=8000:ad:mem=MEM:mw=0.9/8@0.8:own:op:bk:tp=$W/book/book.json:path=$W/s16/salamence/target/release/salamence-engine"
export B_SPEC="eng:2000:cts:pv=7500:ad:mem=MEM:mw=0.9/4:own:op:tp=$W/book/book.json:path=$W/t113/tyranitar/ladder/target/release/tyranitar-engine"
export SAL_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own:pvgrid=1:pn=35; unset SAL_NET   # what v1.6 needs (salamence/docs/HANDOFF.md)
# Without AMX, as the ladder's machine has none: these turn it off. pn=35 stops a preview of Salamence's program at 35 searches, a little under what that machine usually manages.
export SAL_NOTILES=1
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
