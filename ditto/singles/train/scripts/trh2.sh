#!/bin/bash
# h1's recipe with a larger network (128 wide, 3 layers): three passes over rounds 2 to 6 from scratch; g5-8 left out, g6-24 held out whole
cd /home/user/cache/sin; H=$(($(stat -c %s sp/g6-24.bin)/1044)); T=/home/user/vgc-engine/ditto/singles/train
/home/user/venv/bin/python -u $T/big.py sp/h2.pt 3 sp/g2-*.bin sp/g3-*.bin sp/g4-*.bin $(ls sp/g5-[1-7].bin) $(ls sp/g6-*.bin | grep -v g6-24) sp/g6-24.bin --pair 32 --dim 128 --layers 3 --hold $H > sp/h2.log 2>&1
tail -n 1 sp/h2.log; /home/user/venv/bin/python $T/scripts/judge5.py g5-8,g6-24 h1 32b h2 32b; echo judged
