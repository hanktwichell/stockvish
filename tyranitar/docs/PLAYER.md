# The player

Tyranitar was built to tune spreads; the pilot that plays its tuning games looks one turn ahead. This is a separate player for real
games at full thinking time. The first match (`versus/results`), which the one-turn pilot played, was lost with 33%.

**Correction.** This page used to lead with a 303-147 win (67.3%) over Dragonite v1.3.1 "at its ladder settings". That wasn't quite
its ladder strength. In the open-team match program Dragonite's own networks reach its moves but not its team preview, which used
the repository's small default evaluation unless two environment variables were set, and they weren't. Every score against Dragonite
below has this flaw, in Tyranitar's favour, by an amount not yet measured. Every ± is one standard error.

```rust
let mind = Mind::standard();                                              // the networks, once
let mut p = Player::new(&mind, side, full_teams, Duration::from_secs(2), seed);
let four = p.preview();  p.start(&both_fours);
let joint = p.choose(&battle);  p.saw(&battle, &what_they_did);  p.replace(&battle, open_slots);
```

## How it plays

- **Search** (`src/search.rs`). A tree of matrix games. Each new position gets the game between both sides' likely actions, one turn
  ahead with middle rolls; walks down the tree roll real dice, add a position, and solve the games again on the way back.
- **Values** (`src/net.rs`, `data/value.net`). A small network trained on self-play. A larger one (`src/value.rs`, `tools/train.py`)
  judges held-out positions better (loss 0.375 against 0.388) and is four times slower: 52.0% ± 2.0 with the same number of positions,
  45.0% ± 2.4 with the same time, so it isn't used.
- **Predictions** (`src/foresee.rs`, `data/foresee.net`). A small network gives the chance of each action of the other side, from how it
  does against likely, balanced and worst answers and what kind of action it is. It learned from 7,421 decisions of Dragonite in fast
  games. On games it hadn't seen its first guess is right 29% of the time, against 24% for balanced play; Dragonite itself repeats
  its choice only about half the time.
- **Trust.** In the first game of the tree the other side plays the prediction with this share, and otherwise its best answer. It
  starts at 0.76 and moves with each action seen, by how much likelier the prediction made it than a sensible stranger would, between
  about 0 and 0.93.

More time doesn't help it: 400 ms a move against 100 ms scored 47.9% ± 3.0 in self-play. The gain over the no-prediction player is
from expecting the right things, not from depth.

## Results

Dragonite is `search:2000:hp=0.9:p=2400:max:ad:te=5` with the v1.3.1 networks (but not at preview); 2 s a move each, the 15 teams of the first match with the same
spreads on both sides, `engine/`'s simulator as referee. No action had to be replaced and no rule was read differently.
The games are in `results/`.

| Tyranitar, 2 s a move | Score |
|---|---|
| no prediction | 44.4% ± 3.3 (225 games) |
| prediction, trust fixed at 0.95 | 58.2% ± 2.3 (450) |
| **prediction, trust that adjusts** (what `Player` does) | **67.3% ± 2.4** (450) |

The no-prediction row used the larger network; an earlier 100 games with the small one gave 48% ± 5. The two prediction rows differ by more than fast games say
they should (there, fixed trust was as good), so part of the gap is probably luck; together they are 62.8% ± 1.6.

Fast games, 100 ms a move, Dragonite's search at 60 ms (about 0.14 s a move):

| Opponent | no prediction | adjusting trust | difference, same pairings |
|---|---|---|---|
| Dragonite, ladder settings | 47% | 65% | +17.7 ± 2.5 (675 games) |
| Dragonite without its human model | 57% | 70% | +13.1 ± 2.7 (450) |
| `human`, a model of ladder players | 91% | 96% | +4.4 ± 1.5 (450) |
| `sh`, simple rules | 87% | 94% | +6.7 ± 1.7 (450) |
| this player without prediction | | 53.2% ± 0.9 over 2,800 games at four starting trusts (51-55%) | |

Trust fixed at 0.93 throughout did as well against the first four, so the adjusting is a safeguard that hasn't been needed yet.

## Limits

- **Everything is known.** Both sides see both full teams, spreads and picks. On the ladder they don't, and this player has no way
  yet to guess hidden sets. Nothing here says how it would do there.
- **It has studied Dragonite.** Dragonite hasn't studied it back. The gains against others are smaller.
- **The opponent was v1.3.1.** v1.3.2 picks moves with the same networks but previews longer and guesses sets; it wasn't played.
- Predictions are for each turn's first move only; deeper in the tree both sides play balanced.
- It always Mega Evolves as soon as it can.

## Repeating it

`tools/versus.patch` adds this player to the match program (`player=1 ms=2000`), along with `rec=` to record decisions:

```bash
git apply tyranitar/tools/versus.patch
```

`selfplay` writes training games, `foresee` turns recorded decisions into inputs for `tools/foresee.py`, and `arena` plays two
settings against each other.
