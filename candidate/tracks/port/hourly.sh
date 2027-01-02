#!/bin/bash
# hourly.sh TO FILE...: every hour a packed copy of unfinished game files goes unread to this machine's own branch, so that a lost machine costs an hour of games at most. Runs beside a game program and never touches its files: it copies whole lines only, packs at the lowest priority (about a second of one core) and shows no score.
# TO: hub:HUBW (a helper; HUBW is its work folder, keep/ holds its branch) or track:N (a track, called inside its checkout). FILE: full paths, `*` allowed in quotes, looked up anew each time; files that don't exist yet are skipped.
# They go to swarm/hourly.NAME.xz or candidate/tracks/N/raw/hourly/NAME.xz, each time over the last copy; hourly.sums beside them: sha256 of the unpacked copy, lines, name. ONCE=1: one copy, then ends (fails if nothing was sent). EVERY: seconds between two copies (3600). `touch /root/hourly.stop` ends it.
# These copies are only for a lost machine: what is read in the end is the runner's own file, never one of these.
set -u; TO=${1:?}; shift; [ $# -ge 1 ] || { echo "which files?"; exit 1; }; renice -n 19 $$ > /dev/null; STOP=${STOP:-/root/hourly.stop}; EVERY=${EVERY:-3600}; RO=$(git rev-parse --show-toplevel) || exit 1; T=$(mktemp -d)
case $TO in hub:/*) V=${TO#hub:}; [ -s $V/keep/status.txt ] || { echo "$V/keep/status.txt isn't there: wrong folder"; exit 1; }; ME=${ME:?a helper sets ME, its own branch: ME=claude/garchomp-helper-K};; track:[1-6]) N=${TO#track:}; ME=claude/garchomp-track-$N; [ "$(git branch --show-current)" = $ME ] || { echo "this checkout stands on '$(git branch --show-current)', not on $ME"; exit 1; };; *) echo "TO is hub:HUBW or track:N"; exit 1;; esac
exec 7> "${LOCK:-/root/hourly.lock}"; flock -n 7 || { echo "already running here"; exit 1; }
pack() { python3 - "$T" "$@" <<'P'
import sys, os, glob, lzma, hashlib
t, *g = sys.argv[1:]; s = []
for f in sorted({f for p in g for f in glob.glob(p)}):
    b = open(f, 'rb').read(); b = b[:b.rfind(b'\n') + 1]
    if not b: continue
    n = os.path.basename(f); open(f'{t}/hourly.{n}.xz', 'wb').write(lzma.compress(b, preset=9)); s.append(f'{hashlib.sha256(b).hexdigest()} {b.count(10)} {n}\n')
open(f'{t}/hourly.sums', 'w').writelines(s); sys.exit(0 if s else 3)
P
}
send() { rm -f $T/*; pack "$@" || { echo "nothing to copy yet"; return 1; }; if [[ $TO = hub:* ]]; then python3 $RO/candidate/lab/swarm/hub.py $V $RO $ME $ME put $T/hourly.* || return 1; P=swarm
  else P=candidate/tracks/$N/raw/hourly; mkdir -p $RO/$P; cp $T/hourly.* $RO/$P/; git -C $RO add $P && { git -C $RO diff --cached --quiet -- $P || git -C $RO commit -qm "Garchomp track $N: hourly copy of unfinished games, unread${TRAIL:+

$TRAIL}" -- $P; } && git -C $RO push -q origin HEAD:refs/heads/$ME || return 1; fi
  git -C $RO fetch -q origin +refs/heads/$ME:refs/hourly/me || return 1; for f in $T/hourly.*; do [ "$(git -C $RO cat-file -p refs/hourly/me:$P/${f##*/} 2>/dev/null | sha256sum)" = "$(sha256sum < $f)" ] || { echo "differs on $ME: ${f##*/}"; return 1; }; done; }
while :; do ok=; for i in 1 2 3 4; do send "$@" 2>&1 | grep -v -e '^remote:' -e '^ *$'; [ ${PIPESTATUS[0]} = 0 ] && { ok=1; break; }; [ -n "${ONCE:-}" ] && [ ! -s $T/hourly.sums ] && break; sleep $((20 * i)); done
  [ -n "$ok" ] && echo "$(date -u '+%d %H:%M') on $ME: $(cut -d' ' -f2- $T/hourly.sums | tr '\n' ';')" || echo "$(date -u '+%d %H:%M') NOT SENT"; [ -z "${ONCE:-}" ] || { [ -n "$ok" ]; exit; }
  for ((s = 0; s < EVERY; s += 10)); do [ ! -e $STOP ] || { echo "stopped"; exit 0; }; sleep 10; done; done
