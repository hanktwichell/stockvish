#!/bin/bash
# Self-play farm: farm.sh NAME SEEDBASE [CHUNK]. Runs on any machine that has this folder built (cargo build --release) and the shared project
# folder mounted. Forever: read the newest network's name from $SHARE/nets/latest, play CHUNK self-play games with it on all cores, and leave
# the games, gzipped, in $SHARE/data/NAME/NET-SEED.rec.gz for the trainer (train/loop2.sh) to collect. Nothing is written to the repository.
cd "$(dirname "$0")/.." || exit 1
NAME=$1; BASE=$2; CHUNK=${3:-2000}; SHARE=${SHARE:-/mnt/project-files/metagross}; T=${TEAMS:-$SHARE/train_teams.txt}
mkdir -p "$SHARE/data/$NAME" /tmp/farm; i=$(ls "$SHARE/data/$NAME/" | wc -l)
while true; do
  net=$(cat "$SHARE/nets/latest" 2>/dev/null) || { sleep 30; continue; }
  [ -s /tmp/farm/$net.bin ] || cp "$SHARE/nets/$net.bin" /tmp/farm/$net.bin || { sleep 30; continue; }
  i=$((i+1)); seed=$((BASE+i)); out=/tmp/farm/$net-$seed.rec
  target/release/gen /tmp/farm/$net.bin "$T" $out $CHUNK $(nproc) $seed $(cat "$SHARE/nets/gen_args" 2>/dev/null || echo steps=16 full=0.5) > /tmp/farm/last.gen 2>/dev/null || { sleep 10; continue; }
  gzip -1 $out && cp $out.gz "$SHARE/data/$NAME/.$net-$seed.tmp" && mv "$SHARE/data/$NAME/.$net-$seed.tmp" "$SHARE/data/$NAME/$net-$seed.rec.gz"
  rm -f $out.gz; echo "$(date -u +%H:%M) $net seed $seed: $(cat /tmp/farm/last.gen)"
done
