#!/bin/bash
# clean6p.sh TREE W VS FROM TO: 600 clean games of g6 as on the ladder's machine (the portable build g6p, no matrix tiles, the ladder's book of teams): the job `cleanp` of ../match/pairs.sh with g6p and wr1 in g4p's place. Rule: ../docs/LOG.md, Jan 2, 2027, "clean6p".
# pairs.sh itself stays as it is, since the strength test is played with exactly its bytes: the one line is changed in TREE, a worktree of its own (made here), so the units' runner sum is another one. W: its own work folder; VS: where g6p, Showdown, m02 and the book stand. Nets r8.bin and wr1.bin must lie in W/nets.
set -e; T=${1:?}; W=${2:?}; V=${3:?}; F=${4:?}; E=${5:?}; cd "$(dirname "$0")"
[ -d "$T" ] || git worktree add -q --detach "$T" HEAD; P=$T/candidate/match/pairs.sh
python3 - "$P" <<'Y'
import sys
p = sys.argv[1]; t = open(p).read(); new = '  cleanp) NEW=$r8; OLD=$r8; TOP=$wr1; NEW_SET=$BASIC:w8=1:top=TOP:t8=1:tw=0.25; OLD_SET=$NEW_SET; P=50; B=g6p; OLDB=g6p;'; old = '  cleanp) NEW=$r8; OLD=$r8; NEW_SET=$BASIC:w8=1; OLD_SET=$NEW_SET; P=50; B=g4p; OLDB=g4p;'
assert (t.count(old), t.count(new)) in ((1, 0), (0, 1)); open(p, 'w').write(t.replace(old, new))
Y
for x in r8.bin:dcc70495 wr1.bin:cb68851a; do [ "$(sha256sum $W/nets/${x%:*} | cut -c1-8)" = ${x#*:} ] || { echo "$W/nets/${x%:*}"; exit 1; }; done
VS=$V exec bash $P $W none cleanp $F $E
