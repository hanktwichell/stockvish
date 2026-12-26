# The strong ladder bot, and what it shows about closed sheets (Dec 26)

v0.2 went 147-103 in its first ladder round, 6-29 of it against one bot (opponent `3be1e8a8c6` in `ladder/games.json` on main, rated about 2,250).
- **Not all engine.** Dragonite v1.9's 55-44 against it was with another team (its own Regidrago). On the same Team S, Salamence v1.2 and v1.3
  went 35-58 (38%) against our 6-29 (17%); Fisher one-sided p = 0.02, chosen after seeing it.
- **What it does** (319 logs): it nearly always leads or brings a Regidrago whose Dragon Energy comes first: 454 of 458 exchanges, before
  Sneasler, Charizard and all of Team S. A Choice Scarf, which no log ever shows by name.
- `teams.txt`: Team S, then its two commonest teams rebuilt from the logs. Items and most moves are seen; stat points, natures and some
  moves and items are guesses.

`run.sh [NAME...]` plays Team S against those two (`FIRST=1` in `match/match.js`), `side.py DIR` splits the score by who holds Team S. Records in `records/`.

| match | pairs | A over both seats | Team S held by A | by B |
|---|---|---|---|---|
| told their items against not told, n122 mirror, 400 steps (`items`) | 500 | **57.1% [54.1, 60.1]** | 59.4% ± 4.3 | 45.2% ± 4.4 |
| against Dragonite v1.8, full time, its memory emptied every pair (`d18`) | 150 | 48.7% [43.6, 53.7] | **26.0% ± 7.0** | **28.7% ± 7.3** |

- **The matchup is the larger part**: Team S wins about 27% of it at full time in either engine's hands (against 17% of 35 on the ladder).
- Metagross shows no edge over Dragonite here (its closed-sheet score on the dev teams is about 57%).
- Hidden items cost more here than on the dev teams (57.1% told, against 54.3%). In `items` the told side knows them in both seats.

**The Scarf comes as a surprise in every game.** Chance given to it before each turn (80 mirror games, 100 steps, Team S's view):

| | turn 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Charizard team, the harness / our belief | 0.06 / 0.01 | 0.21 / 0.19 | 0.28 / 0.25 | 0.29 / 0.26 | 0.31 / 0.28 |
| Metagross team | 0.03 / 0.00 | 0.05 / 0.00 | 0.22 / 0.19 | 0.29 / 0.27 | 0.35 / 0.33 |

(Games where Regidrago has not yet moved out of turn are in these means; once it has, the chance goes to 0.8 or more in most games looked at.)

**Opponents return.** In 261 of v0.2's 262 ladder games one of our bots had met the same player with the same six at least three times
before, in 231 Metagross itself. v0.2 keeps no memory, so it starts at 0.01 every time. The harness's memory keeps the turn orders of earlier
games as evidence. `memsets` (sets only) and `memall` (plans too) measure it on this matchup.
