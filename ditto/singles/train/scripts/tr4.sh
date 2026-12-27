#!/bin/bash
cd /home/user/cache/sin; T="/home/user/venv/bin/python -u /home/user/vgc-engine/ditto/singles/train/train.py"; G4=$(ls sp/g4-*.bin); G3=$(ls sp/g3-*.bin)
G=$(ls sp/g4-[1-7].bin); $T sp/k1.bin 1 $G3 $G $G $G sp/g4-8.bin --init sp/r3.pt --lam 0.35 --lr 1.5e-3 --drop 0 --threads 4 > sp/k1.log 2>&1
$T sp/k2.bin 4 $G4 --init sp/r3.pt --lam 0.25 --lr 1e-3 --drop 0 --threads 4 > sp/k2.log 2>&1
