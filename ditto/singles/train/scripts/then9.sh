#!/bin/bash
# h9: h8 (128 wide, 3 layers) trained on with the policy's own games (`quick`), `around` and rounds 7 to 9, two passes at 1e-3; m89: the average of h8 and h9. Both judged beside m67 (1.6); the one with the lower result loss goes to the match (mh9.sh) if it meets the rule in PLAN.md
cd /home/user/cache/sin; T=/home/user/vgc-engine/ditto/singles/train; S=$T/scripts; P=/home/user/venv/bin/python; date -u
$P -u $T/big.py sp/h9.pt 2 $(ls sp/q1-*.bin) $(ls sp/a1-*.bin) $(ls sp/g7-[0-3][0-9].bin) $(ls sp/g8-[0-3][0-9].bin) $(ls sp/g9-[0-7][0-9].bin) sp/g9-80.bin --init sp/h8.pt --pair 32 --dim 128 --layers 3 --lr 1e-3 --hold $(($(stat -c %s sp/g9-80.bin)/1044)) > sp/h9.log 2>&1
tail -n 1 sp/h9.log; $P $S/mean.py m89 h8 h9
$P $S/judge5.py g9-80,g8-40,g7-40,g6-24,g5-8 m67 32b h8 32b h9 32b m89 32b > sp/h9.judge & $P $S/truth_net.py m67 h8 h9 m89 > sp/h9.truth & wait; cat sp/h9.judge sp/h9.truth | tee sp/h9.out; date -u
n=$($P - <<'Y'
import re; t = open('sp/h9.out').read(); f = lambda p: [float(x) for x in re.search(p, t).groups()]
n = min(('h9', 'm89'), key=lambda n: f(rf'{n}: result ([\d.]+)')[0])
d = [f(rf'{n} less m67 result (\S+) \+- ([\d.]+)'), f(rf'{n} less m67 .*policy (\S+) \+- ([\d.]+)'), f(rf'{n}: .*less m67 (\S+) \+- ([\d.]+)')]
print(n if any(m + e < 0 for m, e in d[::2]) and not any(m - e > 0 for m, e in d) else '')
Y
); [ -n "$n" ] || { echo "stopped: neither passes the judge"; exit 0; }; echo "goes on: $n"
c=$($P $S/check_big.py sp/$n.pt sp/$n.bin sp/g8-40.bin 10000 32); echo "$c"; [[ $c == "0 bad of 10000"* ]] || { echo "stopped: the engine reads it otherwise"; exit 1; }
cp sp/$n.bin sp/n17.keep.bin; bash $S/mh9.sh; echo "stopped: all done"
