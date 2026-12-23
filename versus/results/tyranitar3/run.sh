#!/bin/bash
# Dragonite v1.3.3 against Tyranitar v0.2: every ordered pairing of the 15 teams, 10 games each, all of them played, with
# hidden teams in Showdown's simulator and each side playing through its own harness.
# run.sh W, where W holds v133/ and t02/ (worktrees of the two versions, engines built, `npm ci` in engine/harness; t02 also
# with tyranitar/ladder built), sd/pokemon-showdown (6b6a5c7b, built) and book/book.json (as in ../v132/run.sh).
# Two blocks at a time, as each game keeps two cores busy. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates; TYR=${TYR:-t02}
exec 9>/tmp/versus-tyranitar3.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/v133/engine B=$W/$TYR/engine A_KEY=dragonite B_KEY=tyranitar TEAMS=../teams.txt OUT=${OUT:-.}
export A_SPEC="eng:2000:cts:pv=8000:rc=6:mw=0.9/4:w=$N/vnet_v133.json:h=$N/human_policy_v133.json:ad:mem=MEM:pick=max:style=greedy:te=5:mr=4/0.5/1:path=ENGINE:op:hb:own:tp=$W/book/book.json"
export B_SPEC="eng:2000:cts:pv=7500:ad:tp=$W/book/book.json:path=$W/$TYR/tyranitar/ladder/target/release/tyranitar-engine"
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
seq 0 9 | xargs -P 2 -n 1 node ../../ladder/match.js
