#!/bin/bash
# 32 files of `quick` -> h6: h5 trained on, two passes over them, `around`'s 32 files and rounds 7 and 8 (files 01 to 39) at 1e-3 -> judged by the held-out games and by `truth` -> the match against 1.5, only if one of the two is better with its whole range and neither worse
cd /home/user/cache/sin; T=/home/user/vgc-engine/ditto/singles/train; S=$T/scripts; P=/home/user/venv/bin/python; date -u
[ "$(bash $S/gen_quick.sh 01 32 | tail -n 1)" = 32 ] || { echo "stopped: files missing"; exit 1; }; date -u
$P -u $T/big.py sp/h6.pt 2 $(ls sp/q1-*.bin) $(ls sp/a1-*.bin) $(ls sp/g7-[0-3][0-9].bin) $(ls sp/g8-[0-3][0-9].bin) sp/g8-40.bin --init sp/h5.pt --pair 32 --dim 96 --layers 2 --lr 1e-3 --hold $(($(stat -c %s sp/g8-40.bin)/1044)) > sp/h6.log 2>&1
tail -n 1 sp/h6.log; $P $S/judge5.py g8-40,g7-40,g6-24,g5-8 h5 32b h6 32b | tee sp/h6.out; $P $S/truth_net.py h5 h6 | tee -a sp/h6.out; date -u
$P - <<'X' || { echo "stopped: h6 fails the judge"; exit 0; }
import re, sys; t = open('sp/h6.out').read()
d = [[float(x) for x in re.search(p, t).groups()] for p in (r'h6 less h5 result (\S+) \+- ([\d.]+)', r'h6: .*less h5 (\S+) \+- ([\d.]+)')]
sys.exit(not (any(m + e < 0 for m, e in d) and not any(m - e > 0 for m, e in d)))
X
c=$($P $S/check_big.py sp/h6.pt sp/h6.bin sp/g8-40.bin 10000 32); echo "$c"; [[ $c == "0 bad of 10000"* ]] || { echo "stopped: the engine reads it otherwise"; exit 1; }
cp sp/h6.bin sp/h6.keep.bin; bash $S/mh6.sh; echo "stopped: all done"
