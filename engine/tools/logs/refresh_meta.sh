#!/bin/sh
# Refreshes the meta data from new open-sheet Bo3 replays, then the priors and the set pool built from them:
#
#   tools/logs/refresh_meta.sh CACHE_DIR [FORMAT]
#
# CACHE_DIR keeps the downloaded replays (replays.jsonl, hundreds of MB: keep it out of the repo); a later run
# fetches only what is new. Writes teams/ladder/regmd-bo3.txt.gz (players numbered), data/usage.json and
# teams/pool/pool_ladder.txt. Then recheck the recommended teams against the new ladder teams (docs/ENGINE.md).
set -e
C=$1
F=${2:-gen9championsvgc2026regmdbo3}
[ -n "$C" ] || { echo "usage: $0 CACHE_DIR [FORMAT]" >&2; exit 2; }
mkdir -p "$C"
cd "$(dirname "$0")/../.."
python3 -I tools/logs/fetch_replays.py "$F" "$C/replays.jsonl" --pages 2000 --no-bots --stop-known 3
node tools/logs/replay_teams.js "$C/replays.jsonl" "$C/ladder.txt" --anon
gzip -9 -c "$C/ladder.txt" > teams/ladder/regmd-bo3.txt.gz
python3 tools/blend_real.py --ladder teams/ladder/regmd-bo3.txt.gz
python3 tools/logs/fill_spreads.py "$C/ladder.txt" "$C/ladder_f.txt"
python3 tools/real_pool.py teams/pool/pool.txt teams/pool/pool_ladder.txt --ladder "$C/ladder_f.txt" --min-count 3
echo "refreshed: $(grep -c '^===' "$C/ladder.txt") ladder teams from $(wc -l < "$C/replays.jsonl") replays" >&2
