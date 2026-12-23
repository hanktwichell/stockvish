# How Tyranitar works

The question it answers: *given this team and the metagame expected this week, where should the 6 × 66 stat points go?*

## 1. The metagame, as of a day (`src/meta.rs`)

`tools/meta.py` compiles `data/`: every dated tournament (species and Mega Evolutions of each team), teams with full
sets, and the spreads players use per species. The expected usage on a day comes only from events before it, weighted by
age and by regulation. The weights aren't guessed: `tyranitar backtest` predicts each event from the ones before it and
takes the settings with the lowest log loss.

The field to tune against is drawn from teams with full sets, reweighted (maximum entropy) until its usage of every
Pokémon and Mega matches the expected one. Ladder teams show natures but no stat points; those are drawn from the
spreads seen on that species with that nature.

## 2. The simulator (`src/battle.rs`)

A doubles battle of four a side in a flat, copyable struct. Dice are **keyed by event**: a roll is a hash of the
game's seed, the turn, who acts on whom and what is rolled. Two games that differ in one stat point therefore roll the
same dice until that point changes something, and the difference between them measures the point.

`tools/diff.sh` replays random-choice games in Showdown with every roll fixed and compares HP, status, stages, items,
field and who is out after each turn.

Not modelled: PP, Transform, one-hit-KO moves, Illusion, and a tail of rarely used moves (they do nothing or act as
plain damage).

## 3. The pilots (`src/pilot.rs`, `src/bring.rs`)

Each turn both sides' likely joint actions are played one turn ahead against each other, scored by a linear evaluation
fitted on the pilots' own games (`fit`), and the matrix game is solved by regret matching; the action is drawn from the
mix with the game's own dice. Before the search, quick games with random picks fit how much each Pokémon is worth as a
lead or from the back in each matchup, and plans (which four, which two lead) are drawn from that. The plans don't
depend on the candidate spreads.

Both pilots see the whole board, spreads included. A spread is judged by what it does, not by surprise.

## 4. The search (`src/opt.rs`)

- **All six at once.** Each game gives every Pokémon brought one of its candidate spreads at random. Regression
  separates their effects, so every game is evidence about four spreads and not one. Games come in blocks that
  share opponent, plans and dice, and are compared within the block.
- **What a point is worth is learned.** Each spread has features: how much of the field it knocks out in one hit or
  two, survives once or twice, outspeeds, outspeeds in Tailwind. The regression fits how much each feature adds to
  winning *for this Pokémon on this team*, plus each candidate's own remainder. The first engine's `spreadopt`
  assumed that exchange rate (1v1 races), which favoured bulk, and its proposals gained nothing in games.
- **Candidates**: the original, spreads seen in the metagame, the usual shapes, then in each round new ones found by
  climbing along exchange rates drawn from the posterior (Thompson sampling). Each round drops the weaker ones.
- **What other teams taught.** The features' worth doesn't start from zero: `data/rates.json` holds its mean over 480
  Pokémon of 80 ladder teams and how much it differs between them (`tools/rates.py`), and that is the prior. On other teams this,
  two more features (damage dealt and taken) and no single-change checks raised the gain by half (docs/RESULTS.md).
- **Check**: the best spread of each member, all together, meets the original team in new games against another draw of the
  field, a fifth of the budget. If those games and the search together say nothing was gained, nothing changes. Errors are clustered by
  opponent. The gain printed for each single Pokémon is the search's own estimate. The search scores a game half by its
  result and half by its margin; the check counts wins only.
