#!/bin/bash
# h4: h3 trained on, two passes over rounds 7 and 8 at 5e-4; g5-8, g6-24, g7-40 and g8-40 left out (g8-40 held out whole)
cd /home/user/cache/sin; H=$(($(stat -c %s sp/g8-40.bin)/1044)); T=/home/user/vgc-engine/ditto/singles/train
/home/user/venv/bin/python -u $T/big.py sp/h4.pt 2 $(ls sp/g7-[0-3][0-9].bin) $(ls sp/g8-[0-3][0-9].bin) sp/g8-40.bin --init sp/h3.pt --pair 32 --dim 96 --layers 2 --lr 5e-4 --hold $H > sp/h4.log 2>&1
tail -n 1 sp/h4.log; /home/user/venv/bin/python $T/scripts/judge5.py g8-40,g7-40,g6-24,g5-8 h3 32b h4 32b; echo judged
