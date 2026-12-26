#!/bin/bash
# off.sh OUT MAX MS SETTING...: settings on people's random-format turns (what one player knew), judged by play-outs
cd /home/user/vgc-engine/engine; H=/home/user/cache/rand/hum; C=data/candidates
export VGC_TREE_END=5 VGC_HUMAN=${JH:-$H/hr1.json} VGC_EVAL_WEIGHTS=$C/vnet_v16.json
o=$1; m=$2; ms=$3; shift 3
${OFF:-/home/user/cache/rand/offeval1} ${REC:-$H/tec.rec} ${SIDES:-$H/sides.txt} "$@" --ms $ms --k ${K:-128} --threads 4 --max $m --judge ${J:-play:human} --save $o.save > $o.txt 2>&1
