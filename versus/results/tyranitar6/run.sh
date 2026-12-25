#!/bin/bash
# Dragonite v1.7 against Tyranitar v1.5: every ordered pairing of the 15 teams, 10 games each, all of them played, with
# hidden teams in Showdown's simulator and each side playing through its own harness.
# run.sh W, where W holds v17/ and t15/ (worktrees of the two versions, v17 at 6a9105eb and t15 at fcac2454, engines built, `npm ci` in engine/harness; t15 also
# with tyranitar/ladder built), sd/pokemon-showdown (6b6a5c7b, built) and book/book.json (as in ../v15/run.sh).
# Two games at a time, as each keeps two cores busy: one process for every other team of Tyranitar's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates; TYR=${TYR:-t15}
exec 9>/tmp/versus-tyranitar6.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/v17/engine B=$W/$TYR/engine A_KEY=dragonite B_KEY=tyranitar TEAMS=../teams.txt OUT=${OUT:-.}
# both remember the opponent and how their own plans did, so the memories last the whole match, one for each half of the pairings
export ROUNDS=10 SPLIT=2
export A_SPEC="eng:2000:cts:pv=8000:rc=6:rh=$N/human_policy_v14.json:mr=4/0.5/1:mw=0.9/4:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:tp=$W/book/book.json:own:rp=$N/reply_v17.json:ag=1"
export B_SPEC="eng:2000:cts:pv=7500:ad:mem=MEM:mw=0.9/4:own:op:tp=$W/book/book.json:path=$W/$TYR/tyranitar/ladder/target/release/tyranitar-engine"
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
