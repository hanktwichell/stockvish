#!/bin/bash
# Salamence (no version number yet; c25e1e54) against Tyranitar v1.7: every ordered pairing of the 15 teams, 10 games each, all of them played, with
# hidden teams in Showdown's simulator and each side playing through its own harness.
# run.sh W, where W holds s1/ and t17/ (worktrees of the two versions, s1 at c25e1e54, its engine built with RUSTFLAGS="-C target-cpu=native"
# from salamence/, and t17 at 9347bdc0 with tyranitar/ladder built, `npm ci` in engine/harness), sd/pokemon-showdown (6b6a5c7b, built) and
# book/book.json (as in ../v15/run.sh). ../../setup.sh makes all of it.
# Two games at a time, as each keeps two cores busy: one process for every other team of Tyranitar's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1
exec 9>/tmp/versus-salamence2.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/s1/engine B=$W/t17/engine A_KEY=salamence B_KEY=tyranitar TEAMS=../teams.txt OUT=${OUT:-.}
# Tyranitar remembers the opponent and how its own plans did, so its memory lasts the whole match, one for each half of the pairings.
# Salamence keeps nothing between games; its settings are those of its salamence/docs/HANDOFF.md, not prepared for Tyranitar.
# TYR_TRUST: what Tyranitar expects of a player it doesn't know, as on the ladder (tyranitar/docs/PLAYER.md)
export ROUNDS=10 SPLIT=2 TYR_TRUST=0.65/0.05/0.2/0.95
export A_SPEC="eng:2000:cts:pv=8000:ad:tp=$W/book/book.json:path=$W/s1/salamence/target/release/salamence-engine"
export B_SPEC="eng:2000:cts:pv=7500:ad:mem=MEM:mw=0.9/4:own:op:tp=$W/book/book.json:path=$W/t17/tyranitar/ladder/target/release/tyranitar-engine"
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
