#!/bin/bash
# 80 files of round 9 -> h7: h5 trained on, two passes over them (01 to 79), rounds 7 and 8 and `around` at 1e-3 -> judged as h6 was, and on g9-80 -> the match against 1.5
cd /home/user/cache/sin; T=/home/user/vgc-engine/ditto/singles/train; S=$T/scripts; P=/home/user/venv/bin/python; date -u
[ "$(bash $S/gen9.sh 01 80 | tail -n 1)" = 80 ] || { echo "stopped: files missing"; exit 1; }; date -u
$P -u $T/big.py sp/h7.pt 2 $(ls sp/g9-[0-7][0-9].bin) $(ls sp/a1-*.bin) $(ls sp/g7-[0-3][0-9].bin) $(ls sp/g8-[0-3][0-9].bin) sp/g9-80.bin --init sp/h5.pt --pair 32 --dim 96 --layers 2 --lr 1e-3 --hold $(($(stat -c %s sp/g9-80.bin)/1044)) > sp/h7.log 2>&1
tail -n 1 sp/h7.log; $P $S/judge5.py g9-80,g8-40,g7-40,g6-24,g5-8 h5 32b h7 32b | tee sp/h7.out; $P $S/truth_net.py h5 h7 | tee -a sp/h7.out; date -u
$P - <<'X' || { echo "stopped: h7 fails the judge"; exit 0; }
import re, sys; t = open('sp/h7.out').read()
d = [[float(x) for x in re.search(p, t).groups()] for p in (r'h7 less h5 result (\S+) \+- ([\d.]+)', r'h7: .*less h5 (\S+) \+- ([\d.]+)')]
sys.exit(not (any(m + e < 0 for m, e in d) and not any(m - e > 0 for m, e in d)))
X
c=$($P $S/check_big.py sp/h7.pt sp/h7.bin sp/g8-40.bin 10000 32); echo "$c"; [[ $c == "0 bad of 10000"* ]] || { echo "stopped: the engine reads it otherwise"; exit 1; }
cp sp/h7.bin sp/h7.keep.bin; bash $S/mh7.sh; echo "stopped: all done"
