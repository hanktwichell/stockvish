#!/bin/bash
# tiles.sh W OUT [GAMES] [FROM]: seal.js at full time on a machine with matrix tiles (the manager's third condition, ../docs/DECISIONS.md, Jan 2, 07:29): our real program through the repaired harness, closed sheets, 2 s a move, against a player that seals in turn 1. 90 games from number FROM, two at once, about 16 minutes; nothing else may compute beside it.
# WRONG=1 (the default since Jan 2, 11:50): the sealing Pokémon has three moves that our book of teams doesn't know, and ours has them too. With WRONG= (empty) the book knows its set in every game, our program never picks a sealed move, and the test shows nothing (helper 7, 11:22).
# W: the folder of ../match/pairs.sh, after its job cleanu (the tree W/vs/g4 with told.patch, the networks, the wide pool). The same with BUILD=g6 and a program that has TOP (the second opinion).
# HOLDS only if the same move is never refused twice, nothing else is refused, no stand-in or illegal move, no crash or timeout, no answer over 3 s, no preview over 8 s. No winner is looked at.
set -e; W=${1:?}; O=${2:?}; N=${3:-90}; F=${4:-0}; export WRONG=${WRONG-1}; H=$(cd "$(dirname "$0")" && pwd); M=$H/../match; B=${BUILD:-g4}; V=${VS:-$W/vs}; mkdir -p $O; exec 9> $W/lock; flock -n 9 || { echo "already running"; exit 1; }
grep -q amx_tile /proc/cpuinfo || [ "$SAL_NOTILES" = 1 ] || { echo "no AMX here"; exit 1; }
python3 $M/harness.py is ${B%p}t $V/$B/engine; for x in r8.bin=dcc70495 $([ ${B%p} != g6 ] || echo wr1.bin=cb68851a); do [ "$(sha256sum $W/nets/${x%=*} | cut -c1-8)" = ${x#*=} ] || { echo "network ${x%=*}"; exit 1; }; done
python3 - $W/wide.txt $O/imp.txt <<'P'
import re, sys; open(sys.argv[2], 'w').write(''.join(x for x in re.split(r'(?m)^(?==== )', open(sys.argv[1]).read()) if '- Imprison' in x))
P
echo "2e8e5d659536ad8223ef7c81ef5b0abe56703bfb3fce497e03192d9a2473df94  $O/imp.txt" | sha256sum -c - > /dev/null || { echo "other teams"; exit 1; }
export SHOWDOWN_DIR=$V/sd/pokemon-showdown IMP=$O/imp.txt NEW_NET=$W/nets/r8.bin NEW_BIN=$V/$B/salamence/target/release/salamence-engine ENGINE_STDERR=1 NEW_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own:w8=1$([ ${B%p} != g6 ] || echo ":top=$W/nets/wr1.bin:t8=1:tw=0.25")
one() { SPEC=eng:${MS:-2000}:cts:pv=${PV:-6800}:ad:mem=$O/mem.$1.json:mw=0.9/8@0.8:own:op:bk:tp=$V/book/book.json:again=700:path=$M/new.sh node $H/seal.js $V/$B/engine/harness cts $1 $2 2> $O/err.$1.log > $O/out.$1.txt; }
rm -f $O/mem.*.json; one $F $((F + N / 2)) & a=$!; one $((F + N / 2)) $((F + N)) & b=$!; wait $a; wait $b
echo "$(date -u '+%d %H:%M') $B, program $(sha256sum $NEW_BIN | cut -c1-8), harness $(python3 $M/harness.py $V/$B/engine), games $F to $((F + N - 1)), WRONG=$WRONG" | tee $O/seal.txt; cat $O/out.*.txt | tee -a $O/seal.txt
python3 - $O/seal.txt $N <<'P'
import re, sys
L = [l for l in open(sys.argv[1]) if ' games, ' in l]; n = lambda k: [int(x) for l in L for x in re.findall(k + r' (\d+)', l)]
ok = len(L) == 2 and sum(int(l.split()[1]) for l in L) == int(sys.argv[2]) and sum(n('refused first')) > 0 and not any(sum(n(k)) for k in ('the same again', 'other', 'fallbacks', 'illegal', 'rejected', 'crashes', 'timeouts')) and max(n('slowest answer')) <= 3000 and max(n('preview')) <= 8000
print('SEAL HOLDS' if ok else 'SEAL: READ BY HAND', '| refused first', sum(n('refused first')), ', the same again', sum(n('the same again')), ', trap', sum(n('trap')))
P
