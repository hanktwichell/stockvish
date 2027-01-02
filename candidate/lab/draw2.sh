#!/bin/bash
# draw2.sh DIR DRAWN...: the one count and draw of fresh teams for g4's strength test (rule: ../docs/STRENGTH_G4.md; Jan 3, 2027, once). DIR: an empty folder outside the repository; DRAWN: the files of the first draw (the locked teams and the first try's), read by fresh.py for their sixes only, shown to nobody.
# Known, so not fresh: every six in the stores of the newest main (the list of salamence/tools/heldout.py: all engines' team files, books and held-out sets, Salamence's final4 among them; the training pools; the ladder's games) and in DRAWN. Counted: tournaments of 16 players or more dated Dec 29, 2026 or later. Teams in an order set by a hash, those Showdown accepts.
# 30 or more: DIR/out/rest.txt is the match's list. Fewer: the first try's 75, and the result's sentence says so. Prints counts and sums only. Writes DIR/draw2.json, the record with which `fresh.py ... same:draw2.json` repeats the draw (STORES: a checkout of its main).
# Needs SHOWDOWN_DIR (built). FROM=2027-02-01: a rehearsal without any event, for the tools and stores alone.
set -e; D=${1:?}; shift; [ $# -ge 1 ]; H=$(cd "$(dirname "$0")" && pwd); [ ! -e $D ] || { echo "$D is there already: one draw"; exit 1; }; mkdir -p $D; D=$(cd $D && pwd); [ -d "$SHOWDOWN_DIR" ]; M=$D/main; F=${FROM:-2026-12-29}
git clone -q --depth 1 --filter=blob:none --no-checkout --branch main "$(git -C $H remote get-url origin)" $M 2> >(grep -v moved >&2); git -C $M config core.sparseCheckout true
printf '%s\n' /engine/data/ '!/engine/data/candidates/' /engine/teams/ /engine/harness/ /engine/tools/validate_teams.js /engine/tools/logs/ /tyranitar/data/teams.txt '/teams/**/*.txt' '/teambuilder/meta/**/*.txt' /salamence/teams/ /salamence/tools/heldout.py /salamence/train/pool/ /ladder/games.json > $M/.git/info/sparse-checkout; git -C $M checkout -q main 2> >(grep -v moved >&2); [ -s $M/salamence/teams/final4.txt ]
python3 $H/fresh.py $M $D/cache $F draw:$D/out:0 $(for f in "$@"; do echo "drawn:$f"; done) | sed 's/^reserved 0 .*//' | grep .
python3 - $D $F $(git -C $M rev-parse HEAD) $(git -C $H log -1 --format=%H -- $H/fresh.py) <<'P'
import sys, glob, hashlib, json, os, re
d, f, main, tool = sys.argv[1:]; b = open(f'{d}/out/rest.txt', 'rb').read(); n = len(re.findall(rb'^=== ', b, re.M)); h = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
json.dump({'what': "the draw for g4's strength test", 'fresh.py': tool, 'main': main, 'from': f, 'rest': [hashlib.sha256(b).hexdigest(), n], 'events': {os.path.basename(p)[:-5]: h(p) for p in sorted(glob.glob(f'{d}/cache/*.json'))}}, open(f'{d}/draw2.json', 'w'), indent=1)
print(n, 'fresh teams:', 'these are the list, DIR/out/rest.txt' if n >= 30 else "fewer than 30, so the first try's 75 with the new seeds")
P
