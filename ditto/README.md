# Stockvish Ditto

A player for Showdown's **Random Doubles** (`gen9championsrandomdoublesbattle`), apart from the Reg M-D engines (Dragonite, Tyranitar,
Salamence): dealt teams, six a side, all six play, levels 45 to 60 by strength, no team preview, no sheets, the foes unknown until
they come out. The owner asked for it on Dec 24, for the Stockvish Bot account.

The simulator, the reading of a battle and the search are `engine/`'s, used as a library, as `salamence/` does. What is Ditto's own is
here: its name and version (`src/lib.rs`, the one place either is written), its settings and its networks (`data/`). A frozen version is a commit of this
repository, so a later change to Dragonite doesn't reach it.

## Results
v1.0, in Showdown on fresh generated teams: 142-8 against the harness's heuristic player at 2 s a move with five games at once (1,978 decisions, no fallback,
1.97 s a decision, 22 MB of memory a game), 83-67 against the first version at 1 s. Not yet played against people.

## How it plays (v1.0)
- **Their sets** come from Showdown's own team generator: a species at its level has three possible sets on average, and what it
  shows leaves the ones that fit. Pokémon not seen yet are drawn as whole teams the generator could deal
  (`engine/harness/random_sets.js`, table `engine/data/random_doubles.json`).
- **People's habits** (`data/human.json`): how likely each choice is from a person, Dragonite's model adapted to this format on
  replays of its ladder. The search expects such a player, as far as the opponent's play looks like one.
- **Search**: both sides choose at once. Each move is a table of our choices against theirs over several guesses at the hidden
  sets, looked at two turns deep, then the best few raced over the same further turns; with five or fewer Pokémon left, a tree to the
  end. With four on the bench a side has some 95 joint choices: the likeliest of theirs and the best of ours are kept, as many as the time allows.
- **Who is winning** (`data/value.json`): a network on what each Pokémon can do to each other.

## Running it
`cargo build --release` in this folder. Then the harness (`engine/harness/`) plays it, on a Showdown checkout whose generator is
the table's (`tableId()` in `random_sets.js`; the tests say when it isn't):

```bash
VGC_FORMAT=gen9championsrandomdoublesbattle node engine/harness/battle.js --p1 eng:1000:cts:ad:path=$PWD/ditto/target/release/ditto --p2 heuristic --games 40 --teams TEAMS
```

`ad` turns on the opponent's read, a game at a time. Everything else is a default of the program (`SETTINGS` in `src/lib.rs`); a variable set from
outside wins. On the ladder: `engine/harness/ladder.js --format gen9championsrandomdoublesbattle`, no `--team`.

## Keeping it current
Showdown changes these sets often (Dec 15 to 24: 344 to 375 entries). After updating Showdown: `node engine/tools/random_sets.js`,
then `node --test engine/harness/test/random_sets.test.js` with an engine built (it sends every name the generator deals through
the engine), then `engine/tools/difftest.js` on fresh teams.

`docs/LOG.md`: what was tried and measured, failures included.

## The next version's network
`src/table.rs` plays by a network of Ditto's own (after Salamence's; `DITTO_NET=FILE`), trained by `train/` on people's games and self-play. It replaces the
search above once it beats it.
