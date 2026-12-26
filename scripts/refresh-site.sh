#!/usr/bin/env bash
# Brings the site pages that are built from the ladder games up to date: the team ratings (/teams/), the Elo page
# (/versus/elo/) and the number of tournaments on /ladder/. The other pages read their data live. Takes about 5 seconds,
# commits nothing, and leaves a page alone if only its time stamp would change. If one page fails, the others are still
# done and the script exits with 1. Games of an engine version that versus/elo.py doesn't know yet are left out of the Elo
# page, with a line on stderr. Needs node and python3 with numpy.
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
  python3 - ladder/games.json "$T/games.json" <<'P' &&
# elo.py stops at a version it has no name for: leave out the games of such versions, and say so
import ast, json, sys
keep = [n for n in ast.parse(open('versus/elo.py').read()).body if getattr(n, 'name', '') == 'who' or isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'NAMES']
elo = {}; exec(compile(ast.Module(keep, []), 'elo.py', 'exec'), elo)
known = lambda g: elo['who'](g) in {*elo['NAMES'], 'pilots'}
games = json.load(open(sys.argv[1]))['games']
for v in sorted({g['version'] for g in games if not known(g)}): print(f'refresh-site: SKIPPED {v}, not in versus/elo.py', file=sys.stderr)
json.dump({'games': [g for g in games if known(g)]}, open(sys.argv[2], 'w'))
P
  OPENBLAS_NUM_THREADS=2 python3 versus/elo.py "$T/games.json" "$T/elo.json" >/dev/null &&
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
