# Stockvish Tyranitar

A second engine, written from scratch, with one job: **put a team's stat points where they win the most games in the
metagame as it is this week.** (Champions shows stat points, 66 a Pokémon and 32 a stat, on the `EVs:` line of a paste.)

The first engine (`engine/`) plays games. It has a spread calculator, `spreadopt`, which picks spreads by 1v1 races;
its proposals didn't win more games. Tyranitar plays full 4v4 doubles games with every candidate instead, hundreds of
times faster than the first engine's search player, against a field built from dated tournament results.

In held-out tests judged by the first engine's simulator, its spreads won 1.2% ± 0.3 more games than the tournament
players' own over 38 teams, and 0.9% ± 0.3 more than `spreadopt`'s. That gain
comes from tuning as such: over 120 teams, tuning for the current metagame was not shown to beat tuning for the last
regulation's (+0.24% ± 0.14). Since those
tests it learns from other teams' tunings too, and gained half as much again on 40 teams it had not seen. [Results and limits](docs/RESULTS.md) · [How it works](docs/METHOD.md)

**It also plays.** A separate player searches several turns ahead, predicts the opponent, and plans against several guesses at
hidden sets at once. `ladder/` lets the Showdown harness run it like the first engine. With hidden teams it beat Dragonite
v1.5 121-79 (95% range 54-67%). v1.3 adds what people do and plays about as well. v1.4 remembers
earlier games with the same player: 326-74 against six returning teams, 267-133 without the memory. v1.5 also remembers
how their first turns and ours went, and is about even with v1.4 against Dragonite v1.7 (113-87, v1.4 109-91). v1.6 plays the same and keeps searching in
very long games; with it our ladder teams have Tyranitar's spreads. v1.7 is for best-of-three with open team
sheets: it remembers the match's earlier games and sees the opponent's natures. Over 2,250 games with both sides remembering, v1.4 lost to Dragonite v1.7 1,041-1,209 and beat
v1.6 1,200-1,050, so the 200-game results above flatter it. v1.8 put Milotic in Glimmora's place in Team S; the ladder showed no gain and v1.9 went back ([the numbers](docs/RESULTS.md)). v1.9 judges positions with a larger network, taught mostly by Salamence's: it beat the build before it 899-701 and Dragonite v1.7 570-430 at half a second a move, and is about even with Salamence v1.0 (232-248) with hidden sets; with open sheets Salamence is ahead (43.3% ± 4.4 for us). v1.10's judge learned from the results of quick games instead of Salamence's opinion: it beat v1.9 849-751 at two seconds a move and does about as well as v1.9 against the other engines. v1.11 plays its favourite action instead of drawing from its mix, has a larger judge, and counts on predictions in its turns only on the ladder: it beat v1.10 888-712 at two seconds a move, and on real ladder turns it is even with it. v1.12 knows the ladder's regulars better, with fresh predictors of moves and picks for each ladder: about half a point more win chance a turn on real ladder turns, 422-378 against v1.11 in the ladder's setup, and perhaps a little weaker against Salamence (-3.6 points ± 4.1). v1.13 has a network of its own that chooses which moves are worth searching: it beat v1.12 865-735 at two seconds a move and does 10 points ± 4 better than v1.12 against Salamence v1.0. v1.14 fits the ladder's predictors again: its previews gain about 1.1 points of win chance a game (± 0.4) on ladder games it never saw, though it scored 48.9% ± 3.5 against v1.13. [The player and its results](docs/PLAYER.md)

The team builder has a spread search too (`teambuilder/scripts/spread-search.mjs`): it tries the usual shapes one
Pokémon at a time against 17 fixed lists. Tyranitar searches any split of points on all six at once, against a field that follows
the events.

## Use

```bash
cargo build --release --manifest-path tyranitar/Cargo.toml
```

```bash
tyranitar/target/release/tyranitar optimize my-team.txt out=tuned.txt
```

`my-team.txt` is a Showdown paste, one or more teams. Each takes about two minutes on four cores. For every
Pokémon it prints the old and new spread, the win chance the change adds with its error, and what the change buys against
the field ("outspeeds Sneasler (40%)" means Sneasler is on 40% of the teams to expect). At the end
the whole tuned team meets the old one in new games; if it doesn't hold up, nothing changes.

| | |
|---|---|
| `optimize TEAMS` | tune spreads; `lock=A,B` leaves members alone, `only=A,B` tunes just those, `seconds=` sets the budget |
| `meta` | what to expect on teams now, and what is rising and falling (`asof=2026-12-05` for any day, `back=14`) |
| `field out=FILE` | opponents drawn from the expected metagame, as pastes for any other tool |
| `fill TEAMS` | likely spreads for open team sheets that show none |
| `change TEAMS opponents=FILE fresh=FILE` | which single change of a move, item, set or Pokémon would help a team most: a race in quick games, the best checked against fresh opponents |
| `rate TEAMS OPPONENTS` | how often whole teams win in quick games; over our 15 teams this agrees with the ladder at a correlation of 0.4 to 0.5 |
| `duel OLD NEW OPPONENTS` | two versions of the same teams in paired games; only stat points and natures may differ |
| `backtest` | how well past events predicted the next one, by setting |

## When the metagame moves

Add the new events under `teambuilder/meta/events` (and new teams under `engine/teams`), then:

```bash
python3 -I tyranitar/tools/meta.py
```

and run `optimize` again. Events lose half their weight every 7 days, and events of another regulation count a tenth;
these settings predicted each next event best (`backtest`).
