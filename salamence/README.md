# Stockvish Salamence

A third engine beside Dragonite and Tyranitar. Its network, training, search, team preview and opponent model are its own; the
simulator, the reading of Showdown's state and the harness are `engine/`'s.

## Results
In real Showdown: closed sheets, 2 s a move, 8 s of preview, 600 paired games against each on 79 teams it was never trained or tuned
on, not prepared for the opponent. Intervals are 95%, over pairs.

| Opponent | v1.0 won-lost | Score | Interval | v1.2 won-lost | Score | Interval | v1.3 won-lost | Score | Interval | v1.4 won-lost | Score | Interval |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Dragonite v1.5 | 393-207 | **65.5%** | 61.9-69.1 | | | | | | | | | |
| Dragonite v1.6 | 370-230 | **61.7%** | 57.9-65.4 | | | | | | | | | |
| Dragonite v1.7 | 329-271 | **54.8%** | 51.1-58.5 | 359-241 | **59.8%** | 56.4-63.3 | 370-230 | **61.7%** | 57.7-65.7 | 370-230 | **61.7%** | 58.1-65.3 |
| Tyranitar v1.2 | 361-239 | **60.2%** | 56.8-63.5 | | | | | | | | | |
| Tyranitar v1.3 | 366-234 | **61.0%** | 57.5-64.5 | | | | | | | | | |
| Tyranitar v1.6 | 324-276 | **54.0%** | 50.2-57.8 | 360-240 | **60.0%** | 56.4-63.6 | 377-223 | **62.8%** | 59.3-66.3 | 374-226 | **62.3%** | 58.9-65.8 |

On 147 other locked teams, drawn afresh for v1.5, against newer versions:

| Opponent | v1.4 won-lost | Score | v1.5 won-lost | Score | Interval |
|---|---|---|---|---|---|
| Dragonite v1.9 | 362-238 | **60.3%** | 369-231 | **61.5%** | 57.8-65.2 |
| Tyranitar v1.10 | 353-247 | **58.8%** | 364-236 | **60.7%** | 57.0-64.3 |

On 110 more locked teams, drawn afresh for v1.6, against newer versions still, both without the processor's matrix tiles, as on the ladder machine:

| Opponent | v1.4 won-lost | Score | v1.6 won-lost | Score | Interval |
|---|---|---|---|---|---|
| Dragonite v1.12 | 360-240 | **60.0%** | 366-234 | **61.0%** | 57.5-64.5 |
| Tyranitar v1.12 | 319-281 | **53.2%** | 332-268 | **55.3%** | 51.6-59.0 |

On 210 more locked teams, drawn afresh for v1.7, against the newest versions of the day, without tiles; 1 s a move and 4 s of preview, this machine being
two to four times as fast as the ladder's:

| Opponent | v1.6 won-lost | Score | v1.7 won-lost | Score | Interval |
|---|---|---|---|---|---|
| Dragonite v1.15 | 713-487 | **59.4%** | 703-497 | **58.6%** | 55.9-61.3 |
| Tyranitar v1.13 | 626-574 | **52.2%** | 642-558 | **53.5%** | 50.9-56.1 |

It beat all it played, but **the target isn't met**: 65% against each of Dragonite v1.5 and v1.6 and Tyranitar v1.2 and v1.3, with the
interval above 60%, over 2,000 games. Only Dragonite v1.5 reaches 65%, and over 600 games; v1.2 and later haven't played those four. Preparing for
the opponent didn't help v1.0 (736 of 1,200 against 738 of the same games without). Dragonite v1.7 and Tyranitar v1.6 played their
ladder settings, with their memory of earlier games.

On 228 more locked teams, drawn afresh for v1.8, same conditions, 1,200 games each:

| Opponent | v1.7 won-lost | Score | v1.8 won-lost | Score | Interval |
|---|---|---|---|---|---|
| Dragonite v1.17 | 602-598 | 50.2% | 649-551 | **54.1%** | 51.4-56.8 |
| Tyranitar v1.14 | 625-575 | 52.1% | 637-563 | **53.1%** | 50.6-55.5 |

**v1.8** asks the wide network for a second opinion on the position each step of the search expands (`top=wide:t8=1:tw=0.25`; the network is from Garchomp's side), and no
longer forgets the turn before a replacement. Against v1.7 on the same games +2.5 [-0.0, +4.9] points; in the simulator 52.0% +- 0.7. Head to head with open sheets, best of three, they are level: 1,013 of 2,000 sets, 50.6% +- 1.8.

**v1.7** has a stronger battle network, eight more rounds of self-play from ours, trained by Garchomp's builder; it runs in 8 bits (`w8=battle`), which gives
about an eighth more steps. In the simulator it beats v1.6's with 51.5% +- 0.65 (16,000 games). It also takes over Dragonite's repairs of the shared rules and of the
reading of Showdown's state, and Garchomp's of two rare illegal answers. In the 2,400 Showdown games above it won 1,345 and v1.6 1,339: +0.3 +- 2.6 points,
**level** against other engines. Head to head with open sheets, best of three,
it beats v1.6: 1,091 of 2,000 sets, **54.5% +- 1.9**. Neither version had a fault.

**v1.6** is v1.5 made to run on the ladder machine, whose processor has no matrix tiles, so that v1.5's preview hardly got to search there. With
`pvgrid=1` the wide network judges only the likeliest world and the battle network does the rest. At that machine's counted numbers of preview searches it beats v1.4 in the
simulator with 52.9% +- 1.5 (28 searches to 45) and 55.5% +- 1.4 (15 to 35), 3,600 games each. In the 1,200 Showdown games above it won 698 and v1.4 679:
+1.6 +- 3.7 points, no gain that shows by itself. **On a machine with tiles it is no stronger than v1.5**: `pvgrid=1` scored 49.3% +- 1.5 against it, so leave that setting out there.
It also no longer gives an illegal answer when what it remembers of locked or sealed moves disagrees with Showdown's request.

**v1.5** has two new networks from 900,000 more games against itself: one for battles, and a wider one that judges better but slower, for team preview.
It won 733 of those 1,200 games and v1.4 715: +1.5 [-2.0, +5.0] points, no gain that shows by itself; in the simulator it beats v1.4 with 53.4% +- 1.5
(3,600 games). Once in the 1,200 games it answered with an illegal move, which takes a Zoroark of its own disguised as the Pokémon beside it.

**v1.4** expects at team preview what ladder opponents bring, from a small model of their picks and from their earlier games, also those against our
other engines (one memory for all). It too is made for the ladder. On the same 1,200 games it won 744 and v1.3 747: -0.2 [-3.8, +3.3] points, so **level
with v1.3 against engines**; against v1.2's 719 it is +2.1 [-1.5, +5.7].

**v1.3** no longer expects only best play from the opponent: it leans, up to half, on a network of what ladder opponents choose, trained on
17,446 public ladder games. It is made for the ladder, not for engines. On the same 1,200 games it won 747 and v1.2 719: +2.3 [-1.3, +6.0]
points, so not worse, and **not shown to be stronger**. In the simulator it did better against a player built from games between people (70.2% against 64.2%, 1,200 games each).

**v1.2** remembers its opponents too: sets, leads and picks, first turns, and how its own plans did. It also mends the harness's guesses of
hidden sets, shares what a preview search teaches between similar plans, and corrects more damage estimates. On the same 1,200 games it
won 719 and v1.1 660: +4.9 [+1.3, +8.5] points. v1.1 played those without memory; on the development games memory made about half of the gain, so
expect less of it against someone met for the first time. Where the same two teams met 60 times, v1.2 won 153 of 240 games and v1.1 112.

**v1.1** corrected how long sleep lasts and four damage estimates: 331-269 against Dragonite v1.7 and 329-271 against Tyranitar v1.6,
660 of the 1,200 against v1.0's 653, no gain that shows.

## How it plays
- **What it sees** (`src/facts.rs`, `src/enc.rs`): up to eight Pokémon, with what each can do to each worked out beforehand: damage,
  knock-out chances, who moves first. The network is left to judge, not to do arithmetic.
- **Network** (`src/net.rs`, `src/big.rs`): attention over ten tokens (each side's four Pokémon and its field), 248,000 parameters. One
  pass gives the win chance and both sides' policies; swapping the sides swaps the answers exactly. By hand in Rust: 14 µs a position
  in batches with the processor's matrix tiles (AMX), several times that without.
- **Search** (`src/search.rs`): both sides choose at once, so every node is a matrix game over the likeliest joint choices, solved by
  regret matching. The tree grows where the current strategies go, with a share for the alternatives. The opponent's hidden sets and
  back Pokémon are several worlds: one strategy of ours across all of them, one of theirs in each.
- **Team preview** (`src/preview.rs`): the 90 x 90 game on the network's win chance after the leads come in, then the likeliest pairs
  again by search until the time is up; with `learn=1`, what a search changes also moves the plans like it. What it makes of their
  options is kept, to guess who they have in the back.
- **Earlier games** (`src/past.rs`): what this opponent led and brought before counts beside the game's own answer, more with every game
  and never more than three quarters (v1.4: nine tenths); plans of ours that did well or badly against them gain or lose a little; on turn 1 it leans
  toward what they opened with. It also reweighs the guessed sets until they agree with how common each item and move is.
- **What people bring** (`src/habit.rs`, `habit=ladder`): how ladder opponents pick their four and their leads, fitted to 17,446 public games
  (`train/habit.py`, `nets/habit.json`). The preview counts on it by half (`wont=0.5`), more with every earlier game.
- **Opponent model** (`people=NET`): how likely the opponent plays like the people of NET, like an engine that expects people, or like our
  own policy, from what it does. v1.3 and later play with `people=ladder` (`nets/ladder.bin`, what ladder opponents chose), at most half
  (`cap=0.5`). A network fitted to one opponent goes in the same place.

## Running it
Build with the machine's own instructions, or it is several times slower: `RUSTFLAGS="-C target-cpu=native" cargo build --release`.
`target/release/salamence-engine` speaks the command protocol of `engine/docs/ARCHITECTURE.md`, so the harness plays it with
`eng:2000:cts:pv=8000:ad:mem=FILE:by=salamence:mw=0.9/8@0.8:own:op:bk:tp=TEAMS:path=.../salamence-engine` and
`SAL_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own` (v1.5, v1.6 on a machine with AMX; v1.6 without AMX adds `:pvgrid=1`; v1.7 adds `:pvgrid=1:w8=battle`; v1.8 adds `:pvgrid=1:w8=battle:top=wide:t8=1:tw=0.25`). `$SAL_NET`: another network than `nets/v17-battle.bin`; `$SAL_SET`:
settings as `key=value:key=value` (`src/player.rs`; also `worlds=`, `pworlds=`). It uses one core.
`mem=FILE:by=salamence:mw=0.9/8@0.8:own:op:bk` is the memory of opponents, one file for all of them, kept by the harness and shared with our other engines; `past=0` and `mend=0` in `$SAL_SET`
turn off the engine's use of it and the mending of guesses. On the ladder the file holds names: never in the repository.

## Training it (`train/`)
1. `bin/human` turns games between people into records; `train.py` fits the first network on them.
2. `loop.sh`: a round of self-play (`bin/gen`: every position searched, open sheets, teams from the ladder and the generator), then
   training on the last rounds: the policy on the search's mix, the win chance on the later searches of the same game and its result.
   Then matches against the round before and fixed opponents.
Dragonite and Tyranitar never play in training: they are the test.

## Measuring it
- `bin/arena A B PAIRS THREADS SEED TEAMS [same]`: matches in the simulator, open sheets, teams swapped in the second game of a pair;
  `same`: both games start from the same random fours. `panel/`: the same with Tyranitar as a player.
- `match/sal.sh`: matches in Showdown under ladder conditions against either version of each engine. `match/score.py`: the score, with
  its interval over pairs.
- `match/compare.py A B`: two results on the same games, pair by pair.
- `bin/regret`: what settings give away against a long search. `bin/types`: how well the opponent types say what someone chose.
- `train/check.py` with `bin/netcheck`: this program's numbers against PyTorch's. `bin/dmgcheck`: damage estimates against the simulator.
- `teams/dev.txt`: 100 tournament teams to develop on. `teams/final.txt`: 79 more, kept for the final match.
- `docs/LOG.md`: everything tried, failures included.
