#!/bin/bash
# round 5: two ways on from f2, g5-8 held out whole; one after the other, four threads each
cd /home/user/cache/sin; T="/home/user/venv/bin/python -u /home/user/vgc-engine/ditto/singles/train/train.py"; H=$(($(stat -c %s sp/g5-8.bin)/1044)); X="--init sp/f2.pt --pair 32 --drop 0 --bs 2048 --lam 0.4 --threads 4 --hold $H"
G4=$(ls sp/g4-*.bin); G5=$(ls sp/g5-[1-7].bin)
$T sp/f3a.bin 3 $G4 $G5 sp/g5-8.bin $X --lr 1e-3 > sp/f3a.log 2>&1
$T sp/f3b.bin 2 sp/g2-*.bin sp/g3-*.bin $G4 $G5 sp/g5-8.bin $X --lr 1.5e-3 > sp/f3b.log 2>&1
for n in f3a f3b; do echo $n; sed -n '2p;$p' sp/$n.log; done
