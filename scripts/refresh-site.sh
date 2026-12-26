#!/usr/bin/env bash
# Brings the site pages that are built from the ladder games up to date: the team ratings (/teams/), the Elo page
# (/versus/elo/) and the number of tournaments on /ladder/. The other pages read their data live. Takes about 5 seconds,
# commits nothing, and leaves a page alone if only its time stamp would change. If one page fails, the others are still
# done and the script exits with 1. Needs node and python3 with numpy.
#
#   scripts/refresh-site.sh
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
bad=0

teams() {
  node teambuilder/scripts/ladder-board.mjs --out "$T/ladder.json" >/dev/null && cp "$T/ladder.json" teambuilder/site/ladder.json &&
    node teambuilder/scripts/site.mjs >/dev/null
}
elo() {
  OPENBLAS_NUM_THREADS=2 python3 versus/elo.py ladder/games.json "$T/elo.json" >/dev/null &&
    python3 - "$T/elo.json" versus/elo/elo.json <<'P'
import json, shutil, sys
new, old = (json.load(open(f)) for f in sys.argv[1:])
if new['engines'] != old['engines']: shutil.copyfile(sys.argv[1], sys.argv[2])
P
}
events() {
  node --input-type=module - <<'N'
import fs from 'node:fs';
const { loadEvents } = await import(`${process.cwd()}/teambuilder/src/forecast.mjs`);
const f = 'ladder/index.html', s = fs.readFileSync(f, 'utf8'), re = /Archetypes come from \d+ Champions tournaments/;
if (!re.test(s)) throw Error(`${f}: the sentence with the number of tournaments is gone`);
const t = s.replace(re, `Archetypes come from ${loadEvents('teambuilder/meta/events').length} Champions tournaments`);
if (t !== s) fs.writeFileSync(f, t);
N
}
for page in teams elo events; do "$page" || { echo "refresh-site: $page failed" >&2; bad=1; }; done
exit $bad
