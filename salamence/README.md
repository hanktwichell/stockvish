# Stockvish Salamence

A third engine beside Dragonite and Tyranitar. Its network, training, search, team preview and opponent model are its own; the
simulator, the reading of Showdown's state and the harness are `engine/`'s.

## Results
Stockvish Salamence v1.0, unprepared, in real Showdown: closed sheets, 2 s a move, 8 s of preview, 600 paired games against each on 79
teams it was never trained or tuned on. Intervals are 95%, over pairs.

| Opponent | Won-lost | Score | Interval |
|---|---|---|---|
| Dragonite v1.5 | 393-207 | **65.5%** | 61.9-69.1 |
| Dragonite v1.6 | 370-230 | **61.7%** | 57.9-65.4 |
| Dragonite v1.7 | 329-271 | **54.8%** | 51.1-58.5 |
| Tyranitar v1.2 | 361-239 | **60.2%** | 56.8-63.5 |
| Tyranitar v1.3 | 366-234 | **61.0%** | 57.5-64.5 |
| Tyranitar v1.6 | 324-276 | **54.0%** | 50.2-57.8 |

It beat all six, but **the target isn't met**: 65% against each of v1.5, v1.6, v1.2 and v1.3, with the interval above 60%, over 2,000
games. Only Dragonite v1.5 reaches 65%, and over 600 games. Versions 1.7 and 1.6 played their ladder settings, with their memory of
earlier games. On our own 15 teams it is level with Dragonite v1.7 (1,115-1,135, `versus/results/salamence1`). Prepared, leaning
on a model of the opponent's choices, it did no better: 65.7, 61.0, 60.0 and 58.7% against the first four in the order of the target
(300 games each), 736 wins against 738 unprepared in the same games.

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
  again by search until the time is up. What it makes of their options is kept, to guess who they have in the back.
- **Opponent model** (off): how likely the opponent plays like a person, like an engine that expects people, or like our own policy,
  from what it does (`people=NET` turns it on). A network fitted to one opponent goes in the same place.

## Running it
Build with the machine's own instructions, or it is several times slower: `RUSTFLAGS="-C target-cpu=native" cargo build --release`.
`target/release/salamence-engine` speaks the command protocol of `engine/docs/ARCHITECTURE.md`, so the harness plays it with
`eng:2000:cts:pv=8000:ad:tp=TEAMS:path=.../salamence-engine`. `$SAL_NET`: another network than `nets/salamence.bin`; `$SAL_SET`:
settings as `key=value:key=value` (`src/player.rs`; also `worlds=`, `pworlds=`). It uses one core.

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
- `bin/regret`: what settings give away against a long search. `bin/types`: how well the opponent types say what someone chose.
- `train/check.py` with `bin/netcheck`: this program's numbers against PyTorch's. `bin/dmgcheck`: damage estimates against the simulator.
- `teams/dev.txt`: 100 tournament teams to develop on. `teams/final.txt`: 79 more, kept for the final match.
- `docs/LOG.md`: everything tried, failures included.
