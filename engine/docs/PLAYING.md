# Playing with the engine

Nothing connects the engine to Pokémon Champions on the Switch: you play, and the engine advises you turn by turn
from what you type in. The same works for a Showdown game in a browser.

## 1. Pick a team

The recommended teams are in `docs/TEAMS.md`. For the ladder play team S, a Snow team the engine found among 8,981
Reg M-D ladder teams and scored above all of its own builds; A, B and A-Volcarona were built by the engine against
the real Reg M-D tournament teams and the ladder's usage, then checked in Showdown. Each is a Showdown paste: in Champions, build the same Pokémon with the
same moves, item, ability, nature and stat points (the paste's "EVs" are Champions' stat points, 0-32 a stat, 66 in
all).

Before the ladder, read the team's game plan (`docs/plans/team-s.md` for team S, the ladder pick; `team-a.md` for team A): for each real tournament team, which four to bring,
who leads, and how often the engine wins that matchup. Make it for any team with

```bash
./target/release/teamplan TEAMS.txt <(cat teams/real/*.txt) team=0 games=40 ms=1500 > plan.md
```

## 2. During a game

```bash
cargo build --release
python3 tools/advise.py --team MY_TEAM.txt --opp "Sneasler, Kingambit, Rillaboom, Incineroar, Froslass, Garchomp"
```

Add `--opp-sheet THEIR_TEAM.txt` when the opponent's sheet is open (their moves, items and spreads); without it the
engine guesses their sets from usage and the tournament teams, and narrows the guess as you report what you see.

A turn:

1. `preview`: which four to bring and who leads. Bring them in the game. It also shows what the opponent will
   likely lead and bring, from 95,000 human team previews against teams like yours.
2. `bring A B C D` (yours, leads first), `lead X Y` (theirs, once you see them).
3. Press Enter (or `go`): the engine's choice for both your Pokémon, with how often it would play each option.
   Where it gives a mix (for example Protect 60%, attack 40%), roll for it: the mix is what keeps a good opponent
   from reading you.
4. After the turn, report what happened: `hp NAME PCT` for HP (the game shows percentages), `faint NAME`,
   `sw b1 NAME` for a switch, `move NAME MOVE` / `item NAME ITEM` / `ability NAME ABILITY` for what the opponent
   revealed, `boost`, `status`, `mega opp`, and the field (`tw`, `tr`, `screens`, `weather`, `terrain`). Then
   `turn` and Enter for the next advice. `state` shows what the engine believes, `undo` takes a line back.

The win chance is against a typical ladder player: the engine expects the opponent to play like the human games
it learned from most of the time (`VGC_HUMAN_WEIGHT`, default 0.9; 0 gives the chance against best play, which is
lower, often by 10-20 points early in a game). Its advice leans the same way: it punishes the usual habits.

More time gives better advice (`go 5000` for 5 s); 2-3 s a turn is enough to keep up with Champions' turn timer.

## 3. After a game: review it

The engine replays a finished game turn by turn and says, for each player's turn, the win chance before it, what was
played, the engine's best choice, and how many points of win chance the choice cost:

```bash
cargo build --release
python3 tools/review.py https://replay.pokemonshowdown.com/gen9championsvgc2026regmdbo3-2726911472 --out review.md
python3 tools/review.py MY_SAVED_LOG.html --side 1 --ms 3000
```

It takes a replay's URL or ID, its JSON, or a log saved from the browser. The game needs both team sheets (the Bo3
formats show them), so the engine values each choice with full information, as an open-sheet game. The cost is
graded like a chess engine's: 15 points or more a blunder, 7 a mistake, 3 an inaccuracy. `--side` reviews one
player; `--ms` is the thinking time a turn (more is steadier; 1.5 s is the default). The same review runs in a browser
with no install (`web/`: the engine compiled to WebAssembly, the game read and valued on the page; nothing is sent
anywhere).

How far to trust it (370 held-out ladder games, `docs/BENCHMARKS.md`): its win chances are calibrated (of positions
it put at 60-70%, 68% were won), and winners make fewer costly choices than losers. A single verdict can still be
wrong where a plan spans several turns: stalling out the opponent's weather with Protect is one the engine undervalued
(Dec 20; the value network now sees how many turns the weather and terrain have left). When a verdict surprises
you, `examples/probe.rs` plays the position out many times from each choice and settles it by games.

## How strong is it

Measured in Showdown's own simulator (`gen9championsvgc2026regmd`), in paired games (each side plays both teams of
a pair) with the 61 real tournament teams, against agent 2's heuristic bot (damage calculator, Fake Out, Protect
when threatened, speed control, matchup switching), 300 ms a turn:

| Engine mode | Result | Score |
|---|---|---|
| Open team sheets | 46-14 | 77% (about +200 Elo) |
| Closed team sheets | 44-16, then 136-64 over 200 games | 73%, 68% (about +130 Elo) |
| Open sheets, with the human-habits prior and the value network (Dec 17) | 333-27 over 360 games | 92.5% |
| Closed sheets, the same (Dec 17) | 172-28 over 200 games (139-61 without them) | 86% |

The engine has not played people yet. The full log of results is at the end of `docs/ENGINE.md`.
