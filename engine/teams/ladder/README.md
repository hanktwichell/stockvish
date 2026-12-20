# Reg M-D ladder teams

`regmd-bo3.txt.gz`: the distinct teams in the public `gen9championsvgc2026regmdbo3` replays on
replay.pokemonshowdown.com (open team sheets, so each side's `|showteam|` gives its six sets), with battles between
bots left out. Last refreshed Dec 20, 2026: 9,349 teams from 19,435 battles. Players are numbered, not named; the
number in brackets is the player's ladder rating when the replay has one (most battles are unrated). The sheets
carry no stat points: `tools/logs/fill_spreads.py` gives each set its species' commonest spread from the priors.

Refresh (fetches only the new replays, then rebuilds this file, `data/usage.json` and `teams/pool/pool_ladder.txt`):

```bash
tools/logs/refresh_meta.sh ~/cache/regmd       # the cache keeps the downloaded replays (hundreds of MB)
```

Its steps, one by one:

```bash
python3 -I tools/logs/fetch_replays.py gen9championsvgc2026regmdbo3 replays.jsonl --pages 2000 --no-bots --stop-known 3
node tools/logs/replay_teams.js replays.jsonl ladder.txt --anon      # --min-rating R for rated teams only
gzip -9 -c ladder.txt > teams/ladder/regmd-bo3.txt.gz
python3 tools/blend_real.py --ladder teams/ladder/regmd-bo3.txt.gz
python3 tools/logs/fill_spreads.py ladder.txt ladder_f.txt
python3 tools/real_pool.py teams/pool/pool.txt teams/pool/pool_ladder.txt --ladder ladder_f.txt --min-count 3
```

`teams/pool/pool_ladder.txt` is the generated pool, the 103 tournament teams' sets and the ladder sets played on at
least three teams.
