#!/bin/bash
# Matches at equal steps for the study of the 400-step gap (README.md, second part), resumable. From metagross/panel:
#   BUDGET=6600 bash gap/run2.sh QUEUE      QUEUE: lines of  name|A|B|seed  (MG, SAL: the two players without settings)
# Records in $OUT (default /mnt/project-files/metagross/gap2), same fours for both games of a pair.
cd "$(dirname "$0")/.."
Q=${1:?queue}; OUT=${OUT:-/mnt/project-files/metagross/gap2}; PAIRS=${PAIRS:-300}; THREADS=${THREADS:-4}
MG="mg:${NET:-../data/n122.bin}"; SAL="sal:../../salamence/nets/salamence.bin"
END=$(( $(date +%s) + ${BUDGET:-6600} ))
while IFS='|' read -r name a b seed; do
  [ -z "$name" ] || [ "${name:0:1}" = "#" ] && continue
  left=$(( END - $(date +%s) )); [ $left -le 0 ] && break
  a=${a//MG/$MG}; a=${a//SAL/$SAL}; b=${b//MG/$MG}; b=${b//SAL/$SAL}
  n=$(grep -c '"g":' "$OUT/$name.jsonl" 2>/dev/null); [ "${n:-0}" -ge "$PAIRS" ] && continue
  echo "== $name (${n:-0} done)"
  GAP_SECS=$left ${GAPBIN:-./target/release/gap} "$a" "$b" "$PAIRS" "$THREADS" "$seed" ../teams/dev.txt "$OUT/$name.jsonl" ${SAME-same}
done < "$Q"
echo "== queue pass ended"
