#!/bin/bash
# Dragonite v1.5 against v1.4: every ordered pairing of the 15 teams, 10 games each, under ladder conditions.
# run.sh W, where W holds v15/ and v14/ (worktrees at 059d7bc3 and d26eae8d, engines built, `npm ci` in
# engine/harness), sd/pokemon-showdown (6b6a5c7b, built) and book/book.json (`node tools/held_book.js teams.txt
# book.json`, from engine/ on Dragonite's branch: the real teams v1.5 guesses from, without our own).
# Two blocks at a time, as each game keeps two cores busy. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-v15.lock; flock -n 9 || { echo "already running"; exit 1; }
# the two keys are the versions' old numbers: they are in the saved games and in every game's seed
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/v15/engine B=$W/v14/engine A_KEY=v132 B_KEY=v131 TEAMS=../teams.txt OUT=${OUT:-.}
export A_SPEC="eng:2000:cts:pv=8000:t1=0.6/0.8:mw=0.9/4:w=$N/vnet_v131.json:h=$N/human_policy_v131.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:tp=$W/book/book.json"
export B_SPEC="eng:2000:cts:pv=2400:w=$N/vnet_v131.json:h=$N/human_policy_v131.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE"
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
seq 0 9 | xargs -P 2 -n 1 node ../../ladder/match.js
