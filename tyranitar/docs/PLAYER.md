# The player

Tyranitar was built to tune spreads; the pilot that plays its tuning games looks one turn ahead. This is a separate player for real
games at full thinking time. The first match (`versus/results`), which the one-turn pilot played, was lost with 33%.

**Correction.** This page used to lead with a 303-147 win (67.3%) over Dragonite v1.3.1 "at its ladder settings". That wasn't quite
its ladder strength. In the open-team match program Dragonite's own networks reach its moves but not its team preview, which used
the repository's small default evaluation unless two environment variables were set, and they weren't. Every open-team score against
Dragonite below has this flaw, in Tyranitar's favour, by an amount not yet measured. The hidden-team matches in Showdown don't.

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
- **Predictions** (`src/foresee.rs`). Two small networks give the chance of each action of the other side, from how it does against
  likely, balanced and worst answers, what kind of action it is, and which moves they are. `data/people.net` learned what people
  chose in about 7,400 of our own ladder games; `data/dragonite.net` learned Dragonite's choices.
- **Who is it?** Before the first move the opponent is a person (0.4), Dragonite (0.4) or somebody else (0.2). Each action seen moves
  those chances, by how likely each kind was to take it. In the first game of the tree the other side plays the two predictions,
  mixed by those chances, with a share of at most 0.95, less the chance of somebody else; otherwise it plays its best answer.
- **Hidden sets** (`search_worlds`). `ladder/` gets guesses at the full sets from the harness, weighed as the first engine weighs them.
  The search runs in eight of them at once (six at preview). Ours is one mix for all of them, because we can't tell them apart; the
  opponent knows its sets, so it answers in each.

More time doesn't help it: 400 ms a move against 100 ms scored 47.9% ± 3.0 in self-play. The gain over the no-prediction player is
from expecting the right things, not from depth.

## Results with open teams

These are from the version before the people network and hidden sets (28d4b24f); see the correction at the top.

Every ± is one standard error; the 95% range is about twice as wide.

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

## Results with hidden sets

In Showdown itself, through the first engine's harness: neither side sees more than a ladder player would, both guess sets with the
same code, 2 s a move.

| Opponent | Score | 95% range |
|---|---|---|
| Dragonite v1.3.1, ladder settings, 2.4 s at preview; Tyranitar before the people network | 118-82, 59.0% | 52-66% |
| Dragonite v1.3.2, 8 s at preview for both; Tyranitar as it is now | 400 games, running | |

No move of 2,070 needed a fallback in the first. In the second both guess sets from the same file of real teams, with our own 15 taken
out, and Dragonite plays without its memory of earlier opponents.

## Predicting people

On the newest 1,006 of our ladder games (6,497 decisions, none of them used to train `people.net`), by how surprised each is on average (lower is better):

| | surprise |
|---|---|
| guessing evenly | 2.986 |
| Dragonite's model of people (`human_policy_v131`) | 2.549 |
| **`people.net`** | **2.127** (first guess right 35% of the time) |

Is it worth anything? `replies` takes ladder turns where the person's whole action was seen (1,622 of them), lets each player choose for
our side in 0.2 s, and plays the choice against what the person really did. The game is then played out by two copies of the first
engine's `human` player, a judge that belongs to neither engine's search. Change in win chance a turn, over Tyranitar without predictions:

| | change | 95% range |
|---|---|---|
| predicting people | +1.1 points | +0.5 to +1.6 |
| people and Dragonite mixed, as it starts a game | +0.7 | not worked out |
| predicting Dragonite | +1.4 | not worked out |
| Dragonite v1.3.1's search | +0.2 | -0.5 to +0.9 |

So predictions help against people, but the network trained on people isn't shown to be better in play than the one trained on
Dragonite, even though it predicts them better. Sets were as known in hindsight, for all.

## Limits

- **It hasn't played people.** The ladder results above are replayed turns, not games.
- **It has studied Dragonite.** Dragonite hasn't studied it back. The gains against others are smaller.
- Predictions are for each turn's first move only; deeper in the tree both sides play balanced.
- Team preview predicts nobody: it plays the balanced mix.
- It always Mega Evolves as soon as it can.

## Repeating it

`versus/` plays it with `player=1 ms=2000`. Set `VGC_EVAL_WEIGHTS` and `VGC_HUMAN` to Dragonite's networks as well as naming them in its
spec, or its previews use the default ones. After a change here that breaks the match program, `tools/versus.patch` is what it needs.

With hidden sets, in the harness:

```bash
cargo build --release --manifest-path tyranitar/ladder/Cargo.toml
```

and then `engine/harness/battle.js` with `--p1 eng:2000:cts:pv=8000:ad:path=../tyranitar/ladder/target/release/tyranitar-engine`. `ad` tells it what
the opponent did. `TYR_WORLDS` and `TYR_TRUST` are described in `ladder/src/main.rs`.

The people network: `tools/ladder_decisions.js` turns ladder games into decisions, `ladder/`'s `decisions` turns those into inputs, and
`tools/foresee.py` fits it. `replies` is the test above. `selfplay` writes training games, `foresee` does the same for games against
Dragonite, and `arena` plays two settings against each other.
