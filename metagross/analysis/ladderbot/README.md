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
| memory of what they showed and of turn orders (`mem=MEM:`, `recall=1`) against none, 400 steps (`memsets`) | 500 | **60.2% [57.2, 63.2]** | 59.2% ± 4.3 | 38.8% ± 4.3 |
| and of how they led and how our plans did (`mem=MEM:bk:own:`, `past=1:own=1:recall=1`) (`memall`) | 500 | **66.7% [63.8, 69.6]** | 64.6% ± 4.2 | 31.2% ± 4.1 |
| **`memall` at full time (2 s, 8 s preview), new pairs** (`memall_full`) | 300 | **67.0% [63.5, 70.5]** | 60.7% ± 5.5 | 26.7% ± 5.0 |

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
- Memory for plans adds +6.5 ± 4.2 over sets alone (same pairs). The gain is there from the first third of the match on (memall 64.4, 68.6, 67.2 by thirds).
- **Read with care**: the other side is ourselves without memory and with likeliest-move play, which repeats its plans; a ladder bot that
  varies or learns gives less to remember. Three teams only, chosen because hidden items hurt there, and a player met up to 125 times.
- **Confirmed at full time** (`memall_full`, 402-198, no timeouts): 65.5% ± 5.1 against the Metagross team, 68.4% ± 4.8 against the Charizard team; by thirds 63.5, 69.5, 68.0.
  Same opponent and same three teams as the quick match, so the cautions above still hold.
- **Ordinary teams, release engines, full time** (`results/memory/README.md`): Tyranitar v1.8 +7.1 [+1.7, +12.4], Dragonite v1.8 +1.1 [-4.4, +6.7].
- **Players never met** (`strangers`: dev teams, memory emptied every pair, 400 steps, 600 pairs): 51.2% [48.5, 53.8], no harm seen.
