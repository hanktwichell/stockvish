#!/bin/bash
# Dragonite v1.7 against Salamence (no version number yet; c25e1e54): every ordered pairing of the 15 teams, 10 games each, all of them played, with
# hidden teams in Showdown's simulator and each side playing through its own harness.
# run.sh W, where W holds v17/ and s1/ (worktrees of the two versions, v17 at 6a9105eb and s1 at c25e1e54, its engine built with
# RUSTFLAGS="-C target-cpu=native" from salamence/, `npm ci` in engine/harness), sd/pokemon-showdown (6b6a5c7b, built) and book/book.json (as in ../v15/run.sh).
# Two games at a time, as each keeps two cores busy: one process for every other team of Salamence's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-salamence1.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/v17/engine B=$W/s1/engine A_KEY=dragonite B_KEY=salamence TEAMS=../teams.txt OUT=${OUT:-.}
# Dragonite remembers the opponent and how its own plans did, so its memory lasts the whole match, one for each half of the pairings.
# Salamence keeps nothing between games; its settings are those of its salamence/docs/HANDOFF.md, not prepared for Dragonite
export ROUNDS=10 SPLIT=2
export A_SPEC="eng:2000:cts:pv=8000:rc=6:rh=$N/human_policy_v14.json:mr=4/0.5/1:mw=0.9/4:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:tp=$W/book/book.json:own:rp=$N/reply_v17.json:ag=1"
export B_SPEC="eng:2000:cts:pv=8000:ad:tp=$W/book/book.json:path=$W/s1/salamence/target/release/salamence-engine"
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
