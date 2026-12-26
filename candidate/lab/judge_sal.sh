#!/bin/bash
# judge_sal.sh W BIN: lever 2 for Salamence. Quick games of its own network played out from (srolls), then two judges taught by them. W: a folder for the results; BIN: where `srolls` and
# salamence's `tables` are built. Resumable; needs the whole machine for about an hour. The training teams (T) share no six with the development teams.
set -e; W=$1; BIN=$2; cd "$(dirname "$0")"; mkdir -p "$W"; D=w/mg/metagross/teams/dev.txt; T=${T:?the public teams}; N=w/mg/salamence/nets/salamence.bin
fit() { python3 train_judge.py "$@" --kind sal --tables "$W/tables.json"; }
[ -s "$W/tables.json" ] || "$BIN/tables" "$W/tables.json"
# 4,500 or so positions of development teams, played out 32 times: what every error is measured on
[ -s "$W/test.out" ] || { "$BIN/srolls" $N $D "$W/test.pos" 1300 4 21 32 3 > "$W/test.tmp"; mv "$W/test.tmp" "$W/test.out"; }
fit check $N "$W/test.pos" | tee "$W/check.out"
[ -s "$W/data.out" ] || { rm -f "$W"/*.log; "$BIN/srolls" $N "$T" "$W/data.pos" ${GAMES:-500000} 4 12 8 3 > "$W/data.tmp"; mv "$W/data.tmp" "$W/data.out"; }
cat "$W/data.out"; date -u +%H:%M
[ $(($(stat -c %s "$W/data.pos") / 1066)) = "$(sed 's/.* games, \([0-9]*\) positions.*/\1/' "$W/data.out")" ] || { echo "the data is not whole"; exit 1; }
# the rate: two short fits on a quarter of the data, the better error on the test positions goes on
for l in 2e-4 1e-3; do [ -s "$W/rate$l.bin" ] || fit fit "$W/rate$l.bin" "$W/data.pos" "$W/test.pos" --epochs 2 --limit 450000 --lr $l > "$W/rate$l.log"; echo "$l $(tail -1 "$W/rate$l.log")"; done
best=$(for l in 2e-4 1e-3; do echo "$(tail -1 "$W/rate$l.log" | sed 's/.*all \([0-9.]*\).*/\1/') $l"; done | sort -n | head -1 | cut -d' ' -f2); echo "rate $best"; date -u +%H:%M
for m in 0 0.5; do [ -s "$W/J$m.bin" ] || fit fit "$W/J$m.bin" "$W/data.pos" "$W/test.pos" --epochs 4 --lr $best --mix $m > "$W/J$m.log"; echo "J$m $(tail -1 "$W/J$m.log")"; date -u +%H:%M; done
sha256sum "$W"/J*.bin
# the mark, read once, on positions nothing was chosen by (a repaired teaching gets MARK=23)
s=${MARK:-22}; [ -s "$W/mark$s.done" ] || { "$BIN/srolls" $N $D "$W/mark$s.pos" 2600 4 $s 32 3 > "$W/mark$s.done.tmp"; mv "$W/mark$s.done.tmp" "$W/mark$s.done"; }
[ -s "$W/mark$s.out" ] || fit mark "$W/J0.bin,$W/J0.5.bin" "$W/mark$s.pos" 32 > "$W/mark$s.out"; cat "$W/mark$s.out"
