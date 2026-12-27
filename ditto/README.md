# Stockvish Ditto

A player for Showdown's **Random Doubles** (`gen9championsrandomdoublesbattle`), apart from the Reg M-D engines (Dragonite, Tyranitar,
Salamence): dealt teams, six a side, all six play, levels 45 to 60 by strength, no team preview, no sheets, the foes unknown until
they come out. The owner asked for it on Dec 24, for the Stockvish Bot account.

The simulator and the reading of a battle are `engine/`'s, used as a library, as `salamence/` does. What is Ditto's own is here: its name
and version (`src/lib.rs`, the one place either is written), its networks (`data/`), its search and their training. A frozen version is a commit of
this repository, so a later change to Dragonite doesn't reach it.

## Results
| Version | Test (in Showdown, fresh teams, sides swapped, hidden sets) | Result |
|---|---|---|
| **v1.1** | against v1.0, 2 s a move, three games at once | **119-81** (59.5% [52.6, 66.1]), 3,216 decisions, no fallback, slowest 2.02 s; 103 MB a process at most |
| **v1.2** | v1.1 with two mends (Last Resort, Struggle after a Choice lock); against v1.1 for faults only, 1 s a move, 200 games | 103-97, 3,350 decisions, no fallback, slowest 1.01 s; otherwise the same choices as v1.1, word for word |
| | round 2's network against v1.0, 1 s a move | 96-64 (60.0% [52.3, 67.3]) |
| **v1.0** | against the harness's heuristic player, 2 s, five games at once | 142-8, no fallback |
| | on Showdown's ladder, as of 04:05 UTC Dec 25 | 78-13, rated 1733 |

## How it plays (v1.1 and v1.2)
- **Their sets** come from Showdown's own team generator: a species at its level has three possible sets on average, and what it
  shows leaves the ones that fit. Pokémon not seen yet are drawn as whole teams the generator could deal
  (`engine/harness/random_sets.js`, table `engine/data/random_doubles.json`). A turn is searched over up to eight such guesses at once.
- **One network** (`data/net.bin`, 249,000 parameters, attention over the twelve Pokémon and the field, after Salamence's) gives the win chance
  and how likely each choice is, for both sides. It learned from people's ladder games, then from four rounds of playing itself (92,000 games).
- **Search** (`src/search.rs`): both sides choose at once; the tree grows where the choices are still in doubt, for as long as the time allows,
  and one mix of ours is played across all the guesses.
- **Who it is playing**: the other side may be a person (`data/people.bin`, the network trained on people alone), an engine, a strong player or
  one that answers perfectly. Each turn's choice moves how likely each is, and the search expects that mixture.

v1.0 was `engine/`'s search with Ditto's settings and Dragonite-style networks (`human.json`, `value.json`, `reply.json`): `DITTO_NET=` (set to
nothing) still plays that way.

## Running it
`cargo build --release` in this folder. Then the harness (`engine/harness/`) plays it, on a Showdown checkout whose generator is
the table's (`tableId()` in `random_sets.js`; the tests say when it isn't):

```bash
VGC_FORMAT=gen9championsrandomdoublesbattle node engine/harness/battle.js --p1 eng:1000:cts:ad:path=$PWD/ditto/target/release/ditto --p2 heuristic --games 40 --teams TEAMS
```

`ad` turns on the opponent's read, a game at a time. Everything else is a default of the program; `DITTO_NET`, `DITTO_PEOPLE` (files) and `DITTO_SET`
(`key=value:...`, `src/player.rs`) change it from outside. On the ladder: `engine/harness/ladder.js --format gen9championsrandomdoublesbattle`, no `--team`.

## Keeping it current
Showdown changes these sets often (Dec 15 to 24: 344 to 375 entries). After updating Showdown: `node engine/tools/random_sets.js`,
then `node --test engine/harness/test/random_sets.test.js` with an engine built (it sends every name the generator deals through
the engine), then `engine/tools/difftest.js` on fresh teams.

`docs/LOG.md`: what was tried and measured, failures included.

## Training the next network
`src/bin/gen.rs` plays the games, `train/train.py` learns from them, `src/bin/arena.rs` plays the new network against the last one (sets open). A
network is kept for its games against others, not for its held-out loss, and a version for its games in Showdown against the version before.
