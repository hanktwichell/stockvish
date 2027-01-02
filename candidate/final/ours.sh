# ours.sh, sourced by setup.sh, play.sh and meet.sh: which build of ours the final test plays (bars 1, 3 and 4). Set once, at the freeze; until then CAND=g4 in front of a trial picks the other one. read.py knows the program files of each and takes one build only for a whole bar.
CAND=${CAND:-g3}
# g4t, g6t: g4 and g6 with the harness that doesn't try a refused move again (../told/README.md); the same program file, so the same folder (CDIR), and told apart by the harness's sum (../match/harness.txt)
case $CAND in g3) CAND_PATCH=garchomp.patch;; g4|g4t|g6|g6t) CAND_PATCH=$CAND.patch;; *) echo "no such build: $CAND" >&2; exit 1;; esac; CDIR=${CAND%t}
# g6 has a second opinion of our wide network (../docs/SECOND_OPINION.md): file, sum, branch; top SUM|FILE: its part of the settings
TOP=; [ $CDIR != g6 ] || TOP=wr1.bin:cb68851a:claude/garchomp-helper-8; top() { [ -z "$TOP" ] || echo ":top=$1:t8=1:tw=0.25"; }
[ "$FINAL_TEST" != 1 ] || [ "$CAND" = "$(sed -n 's/^CAND=${CAND:-\(.*\)}$/\1/p' "$(dirname "${BASH_SOURCE[0]}")/ours.sh")" ] || { echo "the final test plays the build written in ours.sh" >&2; exit 1; }
# runner play | meet: the sum of everything that plays bar 1, or bars 3 and 4; it stands in every unit's match.json, and since the freeze in runners.txt
runner() { local f=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd) m; m=$f/../match; [ $1 = play ] && set -- $m/pairs.js $f/play.sh || set -- $f/meet.js $f/meet.sh; cat "$@" $f/ours.sh $m/{netof.sh,new.sh,old.sh,warm.txt,clock.py,clock.js,died.py,hunt.py,harness.py,refused.js} | sha256sum | cut -c1-8; }
