# ours.sh, sourced by setup.sh, play.sh and meet.sh: which build of ours the final test plays (bars 1, 3 and 4). Set once, at the freeze; until then CAND=g4 in front of a trial picks the other one. read.py knows the program files of each and takes one build only for a whole bar.
CAND=${CAND:-g3}
case $CAND in g3) CAND_PATCH=garchomp.patch;; g4) CAND_PATCH=g4.patch;; *) echo "no such build: $CAND" >&2; exit 1;; esac
[ "$FINAL_TEST" != 1 ] || [ "$CAND" = "$(sed -n 's/^CAND=${CAND:-\(.*\)}$/\1/p' "$(dirname "${BASH_SOURCE[0]}")/ours.sh")" ] || { echo "the final test plays the build written in ours.sh" >&2; exit 1; }
