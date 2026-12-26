#!/bin/bash
# Self-play farm: farm.sh NAME SEEDBASE [CHUNK]. Runs on any machine that has this repository and the shared project folder mounted.
# Forever: read the newest network's name from $SHARE/nets/latest, play CHUNK self-play games with it on all cores (settings from
# $SHARE/nets/gen_args), and leave the games, gzipped, in $SHARE/data/NAME/NET-SEED.rec.gz for the trainer (train/live.py).
# If $SHARE/nets/commit names a commit other than the one checked out, it checks that commit out and rebuilds first, so the farms
# follow the main session without being told. Nothing is written to the repository. ROUNDS=N: stop after N chunks (one bounded command).
main() {
  cd "$(dirname "$0")/.." || exit 1
  NAME=$1; BASE=$2; CHUNK=${3:-2000}; SHARE=${SHARE:-/mnt/project-files/metagross}; T=${TEAMS:-$SHARE/train_teams.txt}
  mkdir -p "$SHARE/data/$NAME" /tmp/farm; i=$(ls "$SHARE/data/$NAME/" | wc -l)
  [ -x target/release/gen ] || cargo build --release 2>&1 | tail -1
  n=0
  while [ -z "$ROUNDS" ] || [ $n -lt "$ROUNDS" ]; do
    n=$((n+1))
    want=$(cat "$SHARE/nets/commit" 2>/dev/null)
    if [ -n "$want" ] && [ "$(git rev-parse HEAD)" != "$(git rev-parse "$want^{commit}" 2>/dev/null)" ]; then
      git fetch -q origin claude/project-thread-2b542r && git checkout -q --detach "$want" && cargo build --release 2>&1 | tail -1
      echo "$(date -u +%H:%M) now at $(git rev-parse --short HEAD)"
    fi
    net=$(cat "$SHARE/nets/latest" 2>/dev/null) || { sleep 30; continue; }
    [ -s /tmp/farm/$net.bin ] || cp "$SHARE/nets/$net.bin" /tmp/farm/$net.bin || { sleep 30; continue; }
    i=$((i+1)); seed=$((BASE+i)); out=/tmp/farm/$net-$seed.rec
    target/release/gen /tmp/farm/$net.bin "$T" $out $CHUNK $(nproc) $seed $(cat "$SHARE/nets/gen_args" 2>/dev/null || echo steps=16 full=0.5) > /tmp/farm/last.gen 2>/dev/null || { sleep 10; continue; }
    gzip -1 $out && cp $out.gz "$SHARE/data/$NAME/.$net-$seed.tmp" && mv "$SHARE/data/$NAME/.$net-$seed.tmp" "$SHARE/data/$NAME/$net-$seed.rec.gz"
    rm -f $out.gz; echo "$(date -u +%H:%M) $net seed $seed: $(cat /tmp/farm/last.gen)"
  done
}
main "$@"
