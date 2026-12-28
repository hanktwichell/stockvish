#!/bin/bash
# faults.sh W DIR TEAMS PAIRS OUT [MS]: our build (DIR, from build.sh) against itself in real Showdown, looking only for faults: fallbacks, rejected or illegal answers, errors, timeouts, crashes. W: from ../../versus/setup.sh. TEAMS for the disguise fault: teams with a Zoroark and a choice item. No score is printed. MS (300) a move; the times say nothing when the machine is busy.
W=$1; D=$2; T=$3; N=$4; O=$5; MS=${6:-300}; mkdir -p $O; P=eng:$MS:${SHEETS:-cts}:pv=${PV:-1500}:ad:mem=MEM:mw=0.9/8@0.8:own:op:bk:tp=$W/book/book.json:path=$D/salamence/target/release/salamence-engine
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$D/engine B=$D/engine A_SPEC=$P B_SPEC=$P A_KEY=a B_KEY=b TEAMS=$T PAIRS=$N OUT=$O SEED=${SEED:-faults} SAL_SET=${SAL_SET:-floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own}
seq 0 1 | xargs -P 2 -I{} sh -c "nice -n 19 node '$D/salamence/match/match.js' {} 2 2>> '$O/err.{}.log'"
python3 - $O <<'P'
import sys, json, glob, collections
r = [json.loads(l) for f in glob.glob(sys.argv[1] + '/games.*.jsonl') for l in open(f)]; c = collections.Counter(); m = collections.Counter()
for g in r:
    for s in g['trouble'].values(): c.update(s)
err = [l for f in glob.glob(sys.argv[1] + '/err.*.log') for l in open(f)]
print(len(r), 'games,', sum(sum(g['moves']) for g in r), 'moves; trouble:', dict(c) or 'none', '| slowest move', max(max(g['slow']) for g in r), 'ms, preview', max(max(g['slowPv']) for g in r), 'ms | answers mended', sum(' mended' in l for l in err), 'odd', sum(' odd' in l for l in err))
for g in r:
    if any(g['trouble'].values()) or g['why']: print(g['pair'], g['g'], g['trouble'], g['why'][:2])
P
