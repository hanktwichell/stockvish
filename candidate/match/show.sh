#!/bin/bash
# show.sh W MYBRANCH K: machine K's (1 to 7) share of the Showdown check of the network after round 8 (rule: LOG.md, "The Showdown check of our network"): our build (../build/build.sh) with r8 against the same build with c64 in battle, everything else alike, real Showdown, 2 s a move, closed sheets, development teams.
# 40 units of 100 pairs, six a machine (machine 7: four): unit U has seed showU; two games at once, so a memory lasts 50 pairs. A unit goes to the branch as show.U.txz. W: as for the self-play helpers (nets/ there); everything for Showdown goes to W/vs.
# Start it again after a stop: finished pairs are skipped. Nothing else may compute beside it. The status never shows a score.
W=$1; ME=$2; K=$3; P=${PAIRS:-100}; MS=${MS:-2000}; UN=${UNITS:-6}; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; V=${VS:-$W/vs}; G=$W/show; hub() { python3 $H/../lab/swarm/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "show: FAILED, $*"; exit 1; }
[ "$K" -ge 1 ] && [ "$K" -le 7 ] || { echo "machine 1 to 7"; exit 2; }; mkdir -p $G $W/logs $W/keep $V; exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit; }; rm -f $W/hub.index.lock; hub status "show: getting ready"
grep -q amx_tile /proc/cpuinfo || die "no AMX here"
[ "$(sha256sum $W/nets/r8.bin 2>/dev/null | cut -c1-8)" = dcc70495 ] || timeout 900 python3 $H/../lab/swarm/hub.py $W $ROOT $ME $ME get claude/garchomp-helper-1 r8.bin $W/nets/r8.bin
[ "$(sha256sum $W/nets/r8.bin | cut -c1-8)" = dcc70495 ] && [ "$(sha256sum $W/nets/c64.bin | cut -c1-8)" = 46a47ab6 ] || die "not the two networks"
[ -s $V/book/book.json ] && [ -x $V/g0/salamence/target/release/salamence-engine ] || { bash $ROOT/versus/setup.sh $V m02=7c52c5f27a45ffd695d1154cf33d42232298de5c && bash $H/../build/build.sh $V/g0; } > $W/logs/show.setup.txt 2>&1 9>&- || die "setup: $(tail -3 $W/logs/show.setup.txt | tr '\n' ' ' | cut -c1-500)"
echo "f96b90e93154e84b85842cfc282e4ac9c28a0ea5cabfdb1397f9bf851f0d752e  $V/book/book.json" | sha256sum -c - > /dev/null 2>&1 || die "book is another one"
export NEW_NET=$W/nets/r8.bin OLD_NET=$W/nets/c64.bin OUR_BIN=$V/g0/salamence/target/release/salamence-engine OUR_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own
S=eng:$MS:cts:pv=6800:ad:mem=MEM:mw=0.9/8@0.8:own:op:bk:tp=$V/book/book.json:path=$H
export A=$V/g0/engine B=$V/g0/engine A_KEY=new B_KEY=old A_SPEC=$S/new.sh B_SPEC=$S/old.sh SHOWDOWN_DIR=$V/sd/pokemon-showdown TEAMS=$V/m02/metagross/teams/dev.txt REF=$V/m02/engine PAIRS=$P BLOCK=50
hub status "show: starts"; for i in $(seq $UN); do u=$((UN * (K - 1) + i)); [ $u -le 40 ] || continue; o=$G/$u; [ -s $W/keep/show.$u.txz ] && continue; mkdir -p $o
  echo "{\"a\":\"new\",\"b\":\"old\",\"unit\":$u,\"ms\":$MS,\"seed\":\"show$u\",\"pairs\":$P,\"new\":\"$(sha256sum $NEW_NET | cut -c1-16)\",\"old\":\"$(sha256sum $OLD_NET | cut -c1-16)\",\"build\":\"$(sha256sum $OUR_BIN | cut -c1-16)\",\"our_set\":\"$OUR_SET\"}" > $o/match.json
  for t in 1 2 3; do [ "$(cat $o/games.*.jsonl 2>/dev/null | wc -l)" -ge $((2 * P)) ] && break; seq 0 1 | OUT=$o SEED=show$u xargs -P 2 -I{} sh -c "node '$V/m02/metagross/match/match.js' {} 2 2>> '$o/err.{}.log'" > $W/logs/show.$u.txt 2>&1 9>&-; done
  [ "$(cat $o/games.*.jsonl | wc -l)" = $((2 * P)) ] || die "unit $u: $(tail -c 300 $W/logs/show.$u.txt $o/err.*.log | tr '\n' ' ')"
  tar -C $G -cJf $G/show.$u.txz $(cd $G; ls $u/match.json $u/games.*.jsonl) && hub put $G/show.$u.txz; hub status "show: $i of $UN units"; done; hub status "show: ALL DONE"
