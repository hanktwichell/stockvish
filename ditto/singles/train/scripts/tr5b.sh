#!/bin/bash
# round 5, second try: as f3b, the search's own win chance weighing more than the result; both at once, two threads each
cd /home/user/cache/sin; T="/home/user/venv/bin/python -u /home/user/vgc-engine/ditto/singles/train/train.py"; H=$(($(stat -c %s sp/g5-8.bin)/1044)); X="--init sp/f2.pt --pair 32 --drop 0 --bs 2048 --lr 1.5e-3 --threads 2 --hold $H"
F="sp/g2-*.bin sp/g3-*.bin sp/g4-*.bin $(ls sp/g5-[1-7].bin) sp/g5-8.bin"
$T sp/f3c.bin 2 $F $X --lam 0.1 > sp/f3c.log 2>&1 & $T sp/f3d.bin 2 $F $X --lam 0 > sp/f3d.log 2>&1 & wait
/home/user/venv/bin/python /home/user/vgc-engine/ditto/singles/train/scripts/judge5.py g5-8 f2 32 f3b 32 f3c 32 f3d 32
