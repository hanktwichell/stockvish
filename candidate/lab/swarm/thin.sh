#!/bin/bash
# thin.sh W MYBRANCH: does the thin version of the games (one position with moves and two others a game, pack.py) teach as much? On `together`'s machine: thins shards 101 to 132, trains a64 on them exactly as `together` was (12,000 steps in one place), makes 60,000 new games nobody learns from (shards 161 to 172) and reads the share of together's gain on them.
# Rule: log, "Do eight times the games make a stronger player?". Finished steps are skipped.
W=$1; ME=$2; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; PY=$W/venv/bin/python; ST=${STEPS:-12000}; G=${GAMES:-5000}
exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit; }; hub() { python3 $H/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "thin: FAILED, $1: $(tail -2 ${2:-/dev/null} | tr '\n' ' ')"; exit 1; }
rm -f $W/hub.index.lock; hub status "thin: start"
for k in $(seq 101 132); do [ -s $W/sp/thin.$k.ok ] || { $PY $H/pack.py $W thin $W/sp/c64.$k $W/sp/thin.$k.pack && $PY $H/pack.py $W unpack $W/sp/thin.$k.pack $W/sp/thin.$k && echo ok > $W/sp/thin.$k.ok; } >> $W/logs/thin.pack.log 2>&1 || die "thinning" $W/logs/thin.pack.log; done; hub status "thin: $(du -cb $W/sp/thin.*.pack | tail -1 | cut -f1) bytes packed"
[ -s $W/nets/thin.pt ] || $PY $H/apart.py $W $W/nets/thin --init $W/nets/a64.bin --files thin.{} --shards 101:132 --parts 1 --mine 0 --procs 4 --local $ST --every ${EVERY:-500} --port ${PORT:-29534} >> $W/logs/thin.log 2>&1 || die "training" $W/logs/thin.log
cp $W/logs/thin.log $W/train.thin.log; hub put $W/nets/thin.bin $W/train.thin.log; hub status "thin: trained"
bash $H/gen.sh $W $W/nets/c64.bin 161 172 $G; [ $(ls $W/sp/c64.1[67][0-9].ok | wc -l) = 12 ] || die "self-play"
$PY $H/share.py $W c64.{} 1:0 161:172 $W/nets/a64.bin $W/nets/together.bin $W/nets/thin.bin > $W/share.thin.txt 2>&1 || die "reading" $W/share.thin.txt
hub put $W/share.thin.txt; hub status "thin: ALL DONE"
