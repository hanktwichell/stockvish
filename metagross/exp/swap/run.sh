#!/bin/bash
# run.sh [SECONDS=6600]: README.md's swap test, resumable. SW: a folder holding main's `engine` and `salamence` at 8b0896f8 and this `metagross`, its panel built.
SW=${SW:-/home/user/w/swap}; H=$(cd "$(dirname "$0")/../.." && pwd); O=${O:-$H/data/swap}; mkdir -p $O; cd $SW/metagross/panel || exit 1
END=$(( $(date +%s) + ${1:-6600} )); Z=../../salamence/nets/v15-battle.bin; export SALNET=$Z
for n in 200 400 600; do for p in mg hyss hysm hyms; do
  l=$(( END - $(date +%s) )); [ $l -gt 5 ] && GAP_SECS=$l target/release/gap $p:../nets/metagross.bin:floor=1:steps=400 sal:$Z:floor=1:steps=400 $n 4 701 ../teams/dev.txt $O/$p.jsonl same >/dev/null 2>&1
done; done; wc -l $O/*.jsonl
