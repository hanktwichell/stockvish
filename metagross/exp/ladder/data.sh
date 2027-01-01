#!/bin/bash
# The ladder's games as training records: from metagross/, exp/ladder/data.sh (about 20 minutes on four cores). Needs SHOWDOWN_DIR, engine/harness's packages, panel2 built.
set -e
cd "$(dirname "$0")/../../.."; D=metagross/data/ladder; mkdir -p $D
for i in 0 1 2 3; do node metagross/exp/ladder/fill.js $D/f$i.jsonl $i 4 > $D/f$i.txt 2>&1 & done; wait; cat $D/f?.txt
for i in 0 1 2 3; do (cd engine && node tools/logs/ingest.js ../$D/f$i.jsonl ../$D/t$i.jsonl | tail -1); done
python3 metagross/exp/ladder/split.py $D metagross/teams/final.txt
for s in train late new; do metagross/panel2/target/release/humanrec $D/$s.jsonl $D/$s.rec 1; done
