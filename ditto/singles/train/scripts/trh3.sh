#!/bin/bash
# h3: h1 trained on, two passes over rounds 6 and 7 at a third of h1's learning rate; g5-8, g6-24 and g7-40 left out (g7-40 held out whole)
cd /home/user/cache/sin; H=$(($(stat -c %s sp/g7-40.bin)/1044)); T=/home/user/vgc-engine/ditto/singles/train
/home/user/venv/bin/python -u $T/big.py sp/h3.pt 2 $(ls sp/g6-*.bin | grep -v g6-24) $(ls sp/g7-[0-3][0-9].bin) sp/g7-40.bin --init sp/h1.pt --pair 32 --dim 96 --layers 2 --lr 5e-4 --hold $H > sp/h3.log 2>&1
tail -n 1 sp/h3.log; /home/user/venv/bin/python $T/scripts/judge5.py g7-40,g6-24,g5-8 h1 32b h3 32b; echo judged
