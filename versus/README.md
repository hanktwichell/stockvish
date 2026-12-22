# Versus: Dragonite against Tyranitar

Internal matches between the repository's two engines, for every pairing of our teams.

- **Referee:** `engine/`'s simulator, the one tested game by game against Showdown.
- **Dragonite:** the search player of `engine/` (`arena`'s player spec), with its ladder settings.
- **Tyranitar:** the pilot inside `tyranitar/` (`pilot::choose`, team preview from `bring::scout`). Tyranitar is a spread
  tuner; this pilot plays its test games and was never built to be a ladder player. `src/convert.rs` hands it each position.
- **Even terms:** both see both full teams, spreads and picks included; both play the same pastes; each pairing alternates who
  is player 1. Neither has an opponent memory. They don't think equally long: Dragonite takes about 2 s a move, Tyranitar
  about 1 ms.

Read a result with these in mind (the first three are from Dragonite's session):

- Dragonite searches with the simulator that referees, so any rule that simulator gets wrong favours Dragonite.
- `hp=0.9` makes Dragonite expect a human-like opponent, which is tuned for the ladder and costs it a little here; `ad`
  corrects for it during a game.
- Ten games say little about one pairing (about ±30 points). The total over all pairings is the result.
- Open teams and no memory of opponents aren't ladder conditions.

```bash
cd versus && cargo build --release && ./teams.sh > teams.txt
```

```bash
./target/release/versus teams.txt games.jsonl games=10 dragonite=search:2000:hp=0.9:p=2400:te=5:ad:max:m=../engine/data/candidates/vnet_v131.json:hm=../engine/data/candidates/human_policy_v131.json
```

```bash
python3 report.py games.jsonl > RESULTS.md
```

A stopped run carries on where it left off. `only=I,J log=1` plays one pairing (numbered from 0) and keeps every choice.

## Watching the games

The runner also saves each game's replay (the simulator's log and the full state after every step) next to the games file, as
`GAMES.replays.jsonl`, and Dragonite's estimate of its result each turn (`eval`). `viz/` turns them into a page: dozens of
games at once as evaluation bars with the record in the middle, and any game played back move by move.

```bash
python3 viz/export.py GAMES.jsonl OUTDIR --planned 2250
```

```bash
python3 -m http.server -d OUTDIR 8000
```

The bars are Dragonite's own opinion, not a neutral one. The sprites come from Pokémon Showdown and are not kept in the repository.
Recording changes nothing in the games: 225 games against `greedy` were identical with and without it.

## The match of December 22, 2026

`results/` holds it: `teams.txt` (the 15 teams on `main` that day), `run.sh` (the exact settings), `games.jsonl` (one line a game).
Dragonite is v1.3.1 (`d26eae8d`), Tyranitar `3b5b5abc` with the setting its own session measured as its best (`width=12:200:0`,
5,000 preview games). **Dragonite won 1,507-743 (67.0% ± 2.4)**; see `results/RESULTS.md`. 225 pairings, 10 games each, same spreads on both sides. Tyranitar is built to tune spreads; its pilot
looks one turn ahead and takes about 10 ms a move against Dragonite's 2 s, so this measures the two pilots, not Tyranitar's spreads.
