#!/bin/bash
# Salamence v1.7 against Metagross v0.3 in sets of three with open team sheets, as on the best-of-three ladder: every ordered pairing of the 15 teams, 3 sets each,
# all three games of a set always played (2,025 games), in Showdown's simulator, each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W s17=a8775b4bbb6901786c6681964bb8af6df2a9ae80 m03=54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c.
# Two games at a time, as each keeps two cores busy: one process for every other team of Metagross's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-metagross22.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/s17/engine B=$W/m03/engine A_KEY=salamence B_KEY=metagross TEAMS=../teams.txt OUT=${OUT:-.}
# Each set both have a new name, so their memories (mw's third number: a game the opponent lost counts for less) are of the set's earlier games only.
# Salamence's referee puts the natures on the sheets, as the ladder does.
export ROUNDS=9 SETS=3 SPLIT=2
export A_SPEC="eng:2000:ots:pv=8000:ad:mem=MEM:mw=0.9/4/0.35:own:op:path=$W/s17/salamence/target/release/salamence-engine"
export B_SPEC="eng:2000:ots:pv=8000:ad:path=$W/m03/metagross/target/release/metagross-engine"
export SAL_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:w8=battle:pgames=6:pmost=0.9:pvnet=own:pvgrid=1:pn=35; unset SAL_NET   # what v1.7 needs: v1.6's with w8=battle
# Metagross v0.3 (54f7c92e) has no memory with open sheets, and its default settings, as its project gave them.
# Without AMX, as the ladder's machine has none: these turn it off. pn=35 stops a preview of Salamence's program at 35 searches, a little under what that machine usually manages. Metagross's preview has the full 8 s.
export SAL_NOTILES=1 MG_NOTILES=1
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
