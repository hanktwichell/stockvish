#!/bin/bash
# pairs.sh W MYBRANCH|none JOB FROM TO (none: nothing is pushed, results stay in W/keep): units FROM to TO of a job in real Showdown through our own runner (pairs.js: warm-up before the first preview, the whole turn's time counted). Odd units closed sheets, even units open ones. Two games at once; nothing else may compute beside it.
# Every job here now builds g3 (v1.6 and today's garchomp.patch). try, cleanr and strength1 were played with g2: to repeat them, use this file and the patch of commit 0afe0c6af.
# The jobs stand below, each with its networks, settings, teams, pairs a unit and seeds; a rule for reading them stands in LOG.md before they start. A unit goes to the branch as JOB.U.txz: match.json, games.*.jsonl (with winners; not for the job try), begun.*.jsonl (every start of a game; shows pairs played again), faults.json (without; logs of games with a fault), err logs. The status never shows a score. Start it again after a stop: finished pairs are skipped.
W=$1; ME=$2; JOB=$3; FROM=$4; TO=$5; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; V=${VS:-$W/vs}; G=$W/pairs/$JOB; B=g3; hub() { [ "$ME" = none ] && { case $1 in put) cp $2 $W/keep/;; status) echo "$(date -u +%m-%d\ %H:%M) $2" | tee -a $W/keep/status.txt;; get) python3 $H/../lab/swarm/hub.py $W $ROOT $ME $ME "$@";; esac; return; }; python3 $H/../lab/swarm/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "$JOB: FAILED, $*"; exit 1; }
mkdir -p $G $W/logs $W/keep $V; exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit 1; }; rm -f $W/hub.index.lock
BASIC=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own; MS=2000; AGAIN=700; OLDB=$B; OWN=; TEAMS=$V/m02/metagross/teams/dev.txt; r8=r8.bin:dcc70495:claude/garchomp-helper-1; c64=c64.bin:46a47ab6; w4=w4.bin:6d5bda3a:claude/garchomp-helper-5
case $JOB in
  try) NEW=$r8; OLD=$c64; NEW_SET=$BASIC:w8=1; OLD_SET=$BASIC; OLDB=v16; P=20; HIDE=1;;   # does the runner work, with the strength test's two sides; no score is read or sent
  cleanr) NEW=$r8; OLD=$r8; NEW_SET=$BASIC:w8=1; OLD_SET=$NEW_SET; P=50;;   # 4,000 clean games: the final build against itself, 40 units; both sides are the same, so there is no score
  cleanf) NEW=$r8; OLD=$r8; NEW_SET=$BASIC:w8=1; OLD_SET=$NEW_SET; P=50; export ENGINE_STDERR=1;;   # 4,000 clean games again, with the repaired build (g3 = v1.6 and today's garchomp.patch; the strength test's g2 is that of commit 0afe0c6af); the engine's line about mended and odd turns is kept in the error logs
  cleanw) NEW=$w4; OLD=$w4; NEW_SET=$BASIC:w8=1; OLD_SET=$NEW_SET; P=50;;   # the same with the wide network, if it wins the big match
  wcheck) NEW=$w4; OLD=$c64; NEW_SET=$BASIC:w8=1; OLD_SET=$BASIC; P=100;;   # the wide network's Showdown check, if it wins: against Salamence's battle network, one program on both sides, 40 units = 8,000 games
  strength1) NEW=$r8; OLD=$c64; NEW_SET=$BASIC:w8=1; OLD_SET=$BASIC; OLDB=v16; P=100; TEAMS=$H/teams/try1.txt;;   # the strength test's first try: our final build against Salamence v1.6 as it is, 80 units = 16,000 games; rule: docs/STRENGTH_TEST.md
  repair1) NEW=$r8; OLD=$r8; NEW_SET=$BASIC:w8=1; OLD_SET=$NEW_SET; B=g4; OLDB=g3; OWN=1; MS=1000; P=50;;   # g4 (track 3's repairs) against g3, all else the same, each through its own harness, one second a move: 160 units = 16,000 games; rule: docs/LOG.md, Dec 30
  repairtry) NEW=$r8; OLD=$r8; NEW_SET=$BASIC:w8=1; OLD_SET=$NEW_SET; B=g4; OLDB=g3; OWN=1; MS=1000; P=2; HIDE=1;;   # does it run
  cleang) NEW=$r8; OLD=$r8; NEW_SET=$BASIC:w8=1; OLD_SET=$NEW_SET; B=g4; OLDB=g4; P=50; export ENGINE_STDERR=1;;   # 4,000 clean games of g4 against itself, if repair1 says so
  *) echo "no job $JOB"; exit 2;; esac
[ -s $TEAMS ] || [ $JOB != strength1 ] || { echo "the teams aren't drawn yet"; exit 1; }
grep -q amx_tile /proc/cpuinfo && grep -q avx512_vnni /proc/cpuinfo || die "another processor: no AMX or no VNNI"
net() { local f s b; IFS=: read -r f s b <<< "$1"; [ "$(sha256sum $W/nets/$f 2>/dev/null | cut -c1-8)" = $s ] || { [ -n "$b" ] && timeout 900 python3 $H/../lab/swarm/hub.py $W $ROOT $ME $ME get $b $f $W/nets/$f; }; [ "$(sha256sum $W/nets/$f 2>/dev/null | cut -c1-8)" = $s ] && echo $W/nets/$f; }
NEW_NET=$(net $NEW | tail -1); OLD_NET=$(net $OLD | tail -1); [ -s "$NEW_NET" ] && [ -s "$OLD_NET" ] || die "a network is missing"
[ -s $V/book/book.json ] || bash $ROOT/versus/setup.sh $V m02=7c52c5f27a45ffd695d1154cf33d42232298de5c > $W/logs/pairs.setup.txt 2>&1 9>&- || die "setup: $(tail -3 $W/logs/pairs.setup.txt | tr '\n' ' ' | cut -c1-400)"
echo "f96b90e93154e84b85842cfc282e4ac9c28a0ea5cabfdb1397f9bf851f0d752e  $V/book/book.json" | sha256sum -c - > /dev/null 2>&1 || die "book is another one"
make() { hub status "$JOB: builds $1"; PATCH=$([ $1 = g4 ] && echo g4.patch || echo garchomp.patch) PLAIN=$2 bash $H/../build/build.sh $V/$1 > $W/logs/build.$1.txt 2>&1 9>&- && ! grep -E '^test result' $W/logs/build.$1.txt | grep -qv ' 0 failed' || die "build $1: $(tail -2 $W/logs/build.$1.txt | tr '\n' ' ' | cut -c1-300)"; }
make $B 0; [ $OLDB = $B ] || make $OLDB $([ $OLDB = v16 ] && echo 1 || echo 0)
bin() { echo $V/$1/salamence/target/release/salamence-engine; }; NEW_BIN=$(bin $B); OLD_BIN=$(bin $OLDB)
export NEW_NET OLD_NET NEW_SET OLD_SET NEW_BIN OLD_BIN A=$V/$B/engine B=$V/$([ "$OWN" = 1 ] && echo $OLDB || echo $B)/engine A_KEY=new B_KEY=old SHOWDOWN_DIR=$V/sd/pokemon-showdown TEAMS REF=$V/m02/engine PAIRS=$P BLOCK=50 LOGS=1 ENGINE_DEBUG=1
sum() { sha256sum $1 | cut -c1-8; }; hub status "$JOB: starts, units $FROM to $TO, programs $(sum $NEW_BIN) and $(sum $OLD_BIN)"
for u in $(seq $FROM $TO); do [ -s $W/keep/$JOB.$u.txz ] && continue; o=$G/$u; mkdir -p $o
  if [ $((u % 2)) = 1 ]; then k=cts; s=pv=6800:ad:mem=MEM:mw=0.9/8@0.8:own:op:bk:tp=$V/book/book.json; else k=ots; s=pv=6800:ad:mem=MEM:mw=0.9/8/0.35@0.8:own:op; fi; s=eng:$MS:$k:$s:again=$AGAIN
  echo "{\"job\":\"$JOB\",\"unit\":$u,\"sheets\":\"$k\",\"ms\":$MS,\"again\":$AGAIN,\"seed\":\"$JOB$u\",\"pairs\":$P,\"new\":[\"$(sum $NEW_NET)\",\"$(sum $NEW_BIN)\",\"$NEW_SET\"],\"old\":[\"$(sum $OLD_NET)\",\"$(sum $OLD_BIN)\",\"$OLD_SET\"],\"teams\":\"$(sum $TEAMS)\",\"runner\":\"$(cat $H/pairs.js $H/pairs.sh $H/netof.sh $H/warm.txt | sha256sum | cut -c1-8)\"}" > $o/match.json
  for t in 1 2 3; do [ "$(cat $o/games.*.jsonl 2>/dev/null | wc -l)" -ge $((2 * P)) ] && break; seq 0 1 | OUT=$o SEED=$JOB$u A_SPEC=$s:path=$H/new.sh B_SPEC=$s:path=$H/old.sh xargs -P 2 -I{} sh -c "node '$H/pairs.js' {} 2 2>> '$o/err.{}.log'" > $W/logs/$JOB.$u.txt 2>&1 9>&-; done
  [ "$(cat $o/games.*.jsonl | wc -l)" = $((2 * P)) ] || die "unit $u: $(tail -c 300 $W/logs/$JOB.$u.txt $o/err.*.log | tr '\n' ' ')"
  python3 $H/hunt.py unit $o $k > $W/logs/$JOB.unit.txt 2>&1 || die "unit $u: $(tail -1 $W/logs/$JOB.unit.txt)"; tar -C $G -cJf $G/$JOB.$u.txz $(cd $G; ls $u/match.json $([ "$HIDE" = 1 ] || echo $u/games.*.jsonl $u/begun.*.jsonl) $u/faults.json $u/err.*.log) && hub put $G/$JOB.$u.txz; rm -f $o/logs.*.jsonl; hub status "$JOB: unit $u, $(cat $W/logs/$JOB.unit.txt)"; done
hub status "$JOB: ALL DONE, units $FROM to $TO"
