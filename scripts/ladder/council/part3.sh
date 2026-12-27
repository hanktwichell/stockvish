# Tyranitar v1.12 on part 2's positions, alone and in the blend; then the two judges
SP=/tmp/claude-0/s/101101452924/scratchpad; S=$SP/ladder; export SHOWDOWN_DIR=$S/ps; echo 5 > /proc/self/autogroup; cd $SP/council; date -u +%T
for i in 0 1; do FROM=2000 node ask3.js turns.jsonl games.jsonl c$i.jsonl $i 2 500 99999 > runc$i.log 2>&1 & done; wait; cat runc?.log
node rows3.js turns.jsonl rowsc.jsonl b0.jsonl b1.jsonl c0.jsonl c1.jsonl; date -u +%T
cd /home/user/vgc-engine; VGC_EVAL_WEIGHTS=$S/v1.9/engine/data/candidates/vnet_v16.json $SP/council/asked $SP/council/rowsc.jsonl ms=20 threads=2 out=$SP/council/judgedc.txt | tail -3
python3 $SP/council/score3.py $SP/council/judgedc.txt; date -u +%T; echo PART3DONE
