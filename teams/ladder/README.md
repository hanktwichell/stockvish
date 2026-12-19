# Reg M-D ladder teams

`regmd-bo3-2026-12.txt.gz`: the 8,981 distinct teams in 18,423 public `gen9championsvgc2026regmdbo3` replays on
replay.pokemonshowdown.com (open team sheets, so each side's `|showteam|` gives its six sets), fetched Dec 19, 2026,
with battles between bots left out. Players are numbered, not named; the number in brackets is the player's ladder
rating when the replay has one (most battles are unrated). The sheets carry no stat points: run
`tools/logs/fill_spreads.py` to give each set its species' commonest spread from the priors.

Remake:

```bash
python3 -I tools/logs/fetch_replays.py gen9championsvgc2026regmdbo3 mdbo3.jsonl --pages 800 --no-bots
node tools/logs/replay_teams.js mdbo3.jsonl ladder.txt          # --min-rating R for rated teams only
python3 tools/logs/fill_spreads.py ladder.txt ladder_f.txt
python3 tools/real_pool.py teams/pool/pool.txt teams/pool/pool_ladder.txt --ladder ladder_f.txt --min-count 3
```

`teams/pool/pool_ladder.txt` is the last line's output: the generated pool, the 103 tournament teams' sets and the
1,914 ladder sets played on at least three teams.
