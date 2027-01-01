#!/bin/bash
# round 6: on from f3b with rounds 2 to 6; g5-8 left out, g6-24 held out whole
cd /home/user/cache/sin; H=$(($(stat -c %s sp/g6-24.bin)/1044))
/home/user/venv/bin/python -u /home/user/vgc-engine/ditto/singles/train/train.py sp/f4.bin 2 sp/g2-*.bin sp/g3-*.bin sp/g4-*.bin $(ls sp/g5-[1-7].bin) $(ls sp/g6-*.bin | grep -v g6-24) sp/g6-24.bin --init sp/f3b.pt --pair 32 --drop 0 --bs 2048 --lam 0.4 --lr 1.5e-3 --threads 4 --hold $H > sp/f4.log 2>&1
sed -n '2p;$p' sp/f4.log; /home/user/venv/bin/python /home/user/vgc-engine/ditto/singles/train/scripts/judge5.py g5-8,g6-24 f2 32 f3b 32 f4 32
