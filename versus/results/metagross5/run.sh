#!/bin/bash
# Salamence v1.4 against Metagross v0.2 with closed team sheets, as on the normal ladder: every ordered pairing of the 15 teams, 10 games each, all of them
# played (2,250 games), with hidden teams in Showdown's simulator and each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W s14=a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e m02=7c52c5f27a45ffd695d1154cf33d42232298de5c (Both need a processor with AMX: lscpu | grep amx_tile).
# Two games at a time, as each keeps two cores busy: one process for every other team of Metagross's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-metagross5.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/s14/engine B=$W/m02/engine A_KEY=salamence B_KEY=metagross TEAMS=../teams.txt OUT=${OUT:-.}
# Salamence's settings are those of its salamence/docs/HANDOFF.md, with its new memory of the opponent.
# Those that remember the opponent do so for the whole match, one memory for each half of the pairings
export ROUNDS=10 SPLIT=2
export A_SPEC="eng:2000:cts:pv=8000:ad:mem=MEM:mw=0.9/8@0.8:own:op:bk:tp=$W/book/book.json:path=$W/s14/salamence/target/release/salamence-engine"
export B_SPEC="eng:2000:cts:pv=8000:ad:tp=$W/book/book.json:path=$W/metagross.sh"
export SAL_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9   # what v1.4 needs (salamence/docs/HANDOFF.md)
# Metagross v0.2 keeps no memory of opponents; its settings are the ladder's (from the integrator).
# Metagross takes its settings from the environment: a wrapper gives them to its program alone. Its book is the match's, without our 15 teams.
printf '#!/bin/bash\nexport MG_SET=belief=1:blind=0.3 MG_BOOK=%s\nexec %s "$@"\n' "$W/book/book.json" "$W/m02/metagross/target/release/metagross-engine" > "$W/metagross.sh"; chmod +x "$W/metagross.sh"
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
