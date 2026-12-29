#!/bin/bash
# slow.sh W MYBRANCH N LOTS SEED: machine N's (0 to 8) share of the check at the ladder machine's number of steps, in the simulator (rule: ../../docs/LADDER_MACHINE.md). Everything is counted in steps and preview searches, nothing by the clock, so a fast machine plays like the slow one.
# New: our build as it is (r8, 8 bits, c128 alone at preview), 1,822 steps, 30 searches. Old: Salamence v1.6 as on the ladder (c64, 16 bits, pvgrid=1), 1,623 steps, 45 searches. Program, networks and the way games are written down are eight.sh's, which has to have run here before (W/eight).
# LOTS lots of 100 pairs, lot i with seed SEED + 100 N + i; games go to swarm/eight/slow/N.i.games (read with final.py). Start it again after a stop: finished lots are skipped. The status never shows a score.
W=$1; ME=$2; N=$3; LOTS=$4; SEED=$5; H=$(cd "$(dirname "$0")" && pwd); SW=$H/../swarm; ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; L=${LOT:-100}; F=$W/eight; K=$W/keep/eight/${TAG:-slow}; R=$F/src/salamence; A=$F/target/release/arena; hub() { python3 $SW/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "slow: FAILED, $*"; exit 1; }
[ $SEED -ge 49000 ] && [ $LOTS -lt 100 ] || { echo "seed under 49000 or more than 99 lots"; exit 1; }; mkdir -p $K $F/slow $W/logs; exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit 1; }; rm -f $W/hub.index.lock; hub status "slow: getting ready"
grep -q avx512_vnni /proc/cpuinfo && grep -q amx_tile /proc/cpuinfo || die "another processor: no VNNI or no AMX"
[ "$(git -C $F/src rev-parse --short=9 HEAD)" = 240eefb29 ] && [ "$(git -C $F/src diff --name-only)" = salamence/src/arena.rs ] && cmp -s <(git -C $F/src diff | grep '^[+-][^+-]') <(grep '^[+-][^+-]' $H/each.patch) || die "the program was changed"
(cd $R && CARGO_TARGET_DIR=$F/target RUSTFLAGS="-C target-cpu=native" cargo build --release --bin arena > $W/logs/slow.build.txt 2>&1) || die "build: $(tail -2 $W/logs/slow.build.txt | tr '\n' ' ')"
for x in r8:dcc70495 c64:46a47ab6 c128:aff47bdc; do [ "$(sha256sum $W/nets/${x%:*}.bin 2>/dev/null | cut -c1-8)" = ${x#*:} ] || die "network ${x%:*} is missing or another one"; done
s=$(cd $R; $A sal:$W/nets/c64.bin:steps=48:w8=1 sal:$W/nets/c128.bin:steps=48:w8=1 20 4 7 teams/dev.txt same 2>&1 | grep -o ': [0-9.]*% .* turns'); [ "$s" = "$(cat $H/eight.reference.txt)" ] || die "plays differently: $s"
Q=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pv=60000:pvnet=$W/nets/c128.bin
NEW=sal:$W/nets/r8.bin:steps=1822:w8=1:$Q:pn=30; OLD=sal:$W/nets/c64.bin:steps=1623:$Q:pvgrid=1:pn=45
hub status "slow: starts, $LOTS lots of $L pairs, new steps=1822:pn=30:w8=1, old steps=1623:pn=45:pvgrid=1"
for i in $(seq $LOTS); do o=$K/$N.$i.games; [ -s $o ] && continue; x=$F/slow/$i; (cd $R; EACH=$x.games $A $NEW $OLD $L 4 $((SEED + 100 * N + i)) teams/dev.txt) > $x.txt 2>&1 9>&- && grep -q " over $((2 * L)) games" $x.txt && [ $(wc -l < $x.games) = $((2 * L)) ] || die "lot $i: $(tail -c 200 $x.txt)"
  cp $x.games $o; hub status "slow: $i of $LOTS lots"; done; hub status "slow: ALL DONE"
