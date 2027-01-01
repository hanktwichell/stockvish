#!/bin/bash
# the larger network with damage and speed facts: three passes over rounds 2 to 6 from scratch; g5-8 left out, g6-24 held out whole
cd /home/user/cache/sin; H=$(($(stat -c %s sp/g6-24.bin)/1044)); T=/home/user/vgc-engine/ditto/singles/train
/home/user/venv/bin/python -u $T/big.py sp/h1.pt 3 sp/g2-*.bin sp/g3-*.bin sp/g4-*.bin $(ls sp/g5-[1-7].bin) $(ls sp/g6-*.bin | grep -v g6-24) sp/g6-24.bin --pair 32 --hold $H > sp/h1.log 2>&1
tail -n 1 sp/h1.log; /home/user/venv/bin/python $T/scripts/judge5.py g5-8,g6-24 f2 32 f4 32 h1 32b
