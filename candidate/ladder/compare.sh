#!/bin/bash
# compare.sh W MYBRANCH|none PAIRS: something to hold the ladder's counts against, counted in the same way: g3p as on the ladder (closed sheets, 2 s, no tiles, recorded) against the human-like player of metagross/panel2, in real Showdown with development teams; then reads.sh and reads.py.
# Each pair is one new opponent, met twice with different teams. Two games at once on four cores, nothing beside them. No score is printed.
set -e; W=$1; ME=$2; N=${3:-100}; H=$(cd "$(dirname "$0")" && pwd); ROOT=$(git -C "$H" rev-parse --show-toplevel); V=${VS:-$W/vs}; G=$W/ladderref; mkdir -p "$G/rec" "$G/play" "$W/logs" "$W/keep" "$W/nets"
exec 9> "$W/lock"; flock -w 30 9 || { echo "already running"; exit 1; }
hub() { [ "$ME" = none ] && { echo "$*"; return; }; python3 "$H/../lab/swarm/hub.py" "$W" "$ROOT" "$ME" "$ME" "$@"; }; trap 'hub status "ladder-ref: FAILED at line $LINENO"' ERR
[ "$(sha256sum "$W/nets/r8.bin" 2> /dev/null | cut -c1-8)" = dcc70495 ] || hub get claude/garchomp-helper-1 r8.bin "$W/nets/r8.bin"; [ "$(sha256sum "$W/nets/r8.bin" | cut -c1-8)" = dcc70495 ]
[ -s "$V/m02/metagross/teams/dev.txt" ] || bash "$ROOT/versus/setup.sh" "$V" m02=7c52c5f27a45ffd695d1154cf33d42232298de5c > "$W/logs/ladderref.setup.txt" 2>&1 9>&-
PORTABLE=1 bash "$H/../build/build.sh" "$V/g3p" > "$W/logs/build.g3p.txt" 2>&1 9>&-
(cd "$V/m02/metagross/panel2" && RUSTFLAGS="-C target-cpu=native -C target-feature=-prefer-256-bit" cargo build -q --release --bin hl_engine 9>&-)
export R8=$W/nets/r8.bin ENGINE=$V/g3p/salamence/target/release/salamence-engine REC=$G/rec HL_NET=$V/m02/metagross/panel2/nets/human.bin SHOWDOWN_DIR=$V/sd/pokemon-showdown REF=$V/m02/engine
export A=$V/g3p/engine B=$V/m02/engine A_KEY=new B_KEY=human TEAMS=$V/m02/metagross/teams/dev.txt PAIRS=$N SEED=ladderref BLOCK=1 WARM=no OUT=$G/play LOGS=1
export A_SPEC=eng:2000:cts:pv=6800:ad:mem=MEM:mw=0.9/8@0.8:own:op:bk:tp=$A/data/teams_md.json:again=700:path=$H/engine.sh B_SPEC=eng:2000:cts:pv=8000:path=$V/m02/metagross/panel2/target/release/hl_engine
hub status "ladder-ref: starts, $N pairs, program $(sha256sum "$ENGINE" | cut -c1-8)"
seq 0 1 | xargs -P 2 -I{} sh -c "node '$H/../match/pairs.js' {} 2 2>> $G/play/err.{}.log 9>&-"
[ "$(cat "$G"/play/games.*.jsonl | wc -l)" = $((2 * N)) ]; hub status "ladder-ref: games done, now reading them"
J=4 bash "$H/reads.sh" "$V/g3p" "$G/rec" "$G/read" 9>&-
python3 "$H/reads.py" "$G"/read/*.jsonl > "$G/reads.txt"
tar -C "$G" -cJf "$G/ladder-ref.txz" reads.txt $(cd "$G" && ls read/*.jsonl play/games.*.jsonl play/logs.*.jsonl); hub put "$G/ladder-ref.txz"; [ "$ME" = none ] && cat "$G/reads.txt"; hub status "ladder-ref: ALL DONE"
