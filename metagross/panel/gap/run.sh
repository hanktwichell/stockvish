#!/bin/bash
# The study's matches, one after another, each resumable (see README.md). Run from metagross/panel:
#   BUDGET=6600 bash gap/run.sh [QUEUE]     stops starting pairs after BUDGET seconds (a background command lives 2 hours here)
# QUEUE: lines of  name|A|B|same or pv , where MG and SAL stand for the two players without their time settings.
# $OUT: where the records go (default /mnt/project-files/metagross/gap, shared, so a new machine can go on).
cd "$(dirname "$0")/.."
Q=${1:-gap/queue.txt}; OUT=${OUT:-/mnt/project-files/metagross/gap}; NET=${NET:-/home/user/nets/n107.bin}
PAIRS=${PAIRS:-300}; SEED=${SEED:-20261225}; THREADS=${THREADS:-4}
MG="mg:$NET"; SAL="sal:../../salamence/nets/salamence.bin"
END=$(( $(date +%s) + ${BUDGET:-6600} ))
while IFS='|' read -r name a b mode; do
  [ -z "$name" ] || [ "${name:0:1}" = "#" ] && continue
  left=$(( END - $(date +%s) )); [ $left -le 0 ] && break
  a=${a//MG/$MG}; a=${a//SAL/$SAL}; b=${b//MG/$MG}; b=${b//SAL/$SAL}
  n=$(grep -c '"g":' "$OUT/$name.jsonl" 2>/dev/null); [ "${n:-0}" -ge "$PAIRS" ] && continue
  echo "== $name ($n done)"
  GAP_SECS=$left ./target/release/gap "$a" "$b" "$PAIRS" "$THREADS" "$SEED" ../teams/dev.txt "$OUT/$name.jsonl" $([ "$mode" = same ] && echo same)
done < "$Q"
echo "== queue pass ended"
