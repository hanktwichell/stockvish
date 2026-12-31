#!/bin/bash
# m67's match against 1.5, then h8: the larger network (128 wide, 3 layers) from h2's weights, three passes over rounds 6 to 9 and `around` -> judged beside m67 (1.6) -> its match (mh8.sh). If m67 passes its match it stops there, for the release.
cd /home/user/cache/sin; T=/home/user/vgc-engine/ditto/singles/train; S=$T/scripts; P=/home/user/venv/bin/python; date -u
if [ ! -e sp/m67.done ]; then bash $S/mm67.sh | tee sp/m67.out; touch sp/m67.done
  [ $(grep -c ' over ' sp/m67.out) = 2 ] && { echo "stopped: m67 played both runs, read them together"; exit 0; }; fi
$P -u $T/big.py sp/h8.pt 3 $(ls sp/g9-[0-7][0-9].bin) $(ls sp/a1-*.bin) $(ls sp/g7-[0-3][0-9].bin) $(ls sp/g8-[0-3][0-9].bin) $(ls sp/g6-*.bin | grep -v g6-24) sp/g9-80.bin --init sp/h2.pt --pair 32 --dim 128 --layers 3 --lr 1e-3 --hold $(($(stat -c %s sp/g9-80.bin)/1044)) > sp/h8.log 2>&1
tail -n 1 sp/h8.log
$P $S/judge5.py g9-80,g8-40,g7-40,g6-24,g5-8 m67 32b h8 32b > sp/h8.judge & $P $S/truth_net.py m67 h8 > sp/h8.truth & wait; cat sp/h8.judge sp/h8.truth | tee sp/h8.out; date -u
$P - <<'Y' || { echo "stopped: h8 fails the judge"; exit 0; }
import re, sys; t = open('sp/h8.out').read()
d = [[float(x) for x in re.search(p, t).groups()] for p in (r'h8 less m67 result (\S+) \+- ([\d.]+)', r'h8 less m67 .*policy (\S+) \+- ([\d.]+)', r'h8: .*less m67 (\S+) \+- ([\d.]+)')]
sys.exit(not (any(m + e < 0 for m, e in d[::2]) and not any(m - e > 0 for m, e in d)))
Y
c=$($P $S/check_big.py sp/h8.pt sp/h8.bin sp/g8-40.bin 10000 32); echo "$c"; [[ $c == "0 bad of 10000"* ]] || { echo "stopped: the engine reads it otherwise"; exit 1; }
cp sp/h8.bin sp/h8.keep.bin; bash $S/mh8.sh; echo "stopped: all done"
