# Where Metagross loses to Salamence

Swarm piece of Dec 26. Network n122 with `floor=1` against Salamence v1.1 (58886938b). Measuring only: nothing here is
trained or tuned on, and no Salamence code or weights enter Metagross. Tables are in `tables/`, records in
`/mnt/project-files/metagross/analysis/`.

**Short answer: there is no single place.** On every cut the two engines are twins. Two items have a sign, neither at
95%. The fixes tried did not gain.

## Material

| what | games | Metagross |
|---|---|---|
| Real Showdown, full time, open sheets (matches B and C, three seeds) | 1,200 | 47.7% [44.8, 50.5] |
| Simulator, 400 steps each, same fours (gap study, seeds 62 and 63) | 1,200 | 49.7% ± 2.4 |
| Simulator with both engines' previews, 200 steps (gap study) | 586 | 50.7% ± 3.5 |
| Simulator, 400 steps, every move recorded, 1,600-step referees (`rec`, seed 71) | 302 | 50.0% ± 4.5 |
| Simulator, 1,600 steps each, same fours (gap tool, seed 62; `tables/traj_x1600.txt`) | 600 | 49.5% ± 3.6 |
| Simulator, 1,600 steps, five variants on the same positions, 3,200-step referees (seed 81) | 84 | 46.4% |

The Showdown records hold only teams, winner, length and seat, so everything about moves and values comes from the
simulator, where the two are level. The 2.3 points missing in Showdown are inside its own interval.

## Ranked list

1. **Opponent moves our search never listed** (the best lead; not shown). Salamence's actual move was not among the
   14 choices our search gave it in 11.8% of turns (23% on turn 1, 15% on turns 2 to 6, 4% later); ours was missing
   from its 16 in 7.7%. On those turns we lost 3.0 ± 3.1 points of win chance (104 turns, by our referee's list of 20)
   and 4.7 ± 5.5 (66 turns, by the playing search's own list); Salamence lost nothing in the reverse case (+1.6 ± 4.9).
   `tables/offlist.txt`, table 8 of `tables/refs_r400_ref1600.txt`.
2. **Turn 1.** The win chance (mean of both engines' searched values) falls by 0.8 ± 0.7 points a game on turn 1 over
   the gap study's 1,200 games and by 1.2 ± 1.4 in the 302 recorded ones. Turns 2, 3, 4-5, 6-8 and 9+ are zero within
   ±1.4. In the 600 games at 1,600 steps turn 1 is +0.2 ± 1.0, so pooled it is about -0.5 ± 0.5. Turn 1 is also where the engines agree least (23% same choice) and where its move is most often off our list.
   `tables/traj_f1_400.txt`, `tables/after.txt`.
3. **Value.** Salamence's searched value is a little more accurate in every phase: log loss +0.004 (turn 1), +0.006
   (2-3), +0.004 (4-6), +0.016 ± 0.016 (7+) at 1,600 steps on the same 1,841 positions; +0.005 to +0.010 on the 1,200
   games. The mean of the two values is no better than Salamence's alone (0.4934 against 0.4940 on turns 4-6), so the
   two err together. Where the views differ by 15 points or more (93 of 1,841 positions) the result falls between
   them. No kind of position stands out: pieces left, HP balance, trick room, tailwind, weather, who has mega evolved,
   bench left (`tables/bias.txt`, intervals over games). An early reading that our value is too hopeful late in games
   came from 35 positions of a few long games and did not grow with more games.
4. **Move choice.** Put in the same seat with the same steps, the other engine picks the same choice 31% of the time
   (23% on turn 1, 41% from turn 7). Each engine repeats its own choice on a new seed only 45% of the time (both 45%).
   By a 1,600-step referee each engine's move is better than the other's by about 1 point when the referee is its own:
   Salamence's alternative in our seat is -1.1 ± 0.4 by our referee and +1.0 ± 0.4 by Salamence's; ours in its seat
   +1.2 ± 0.4 and -0.9 ± 0.4. Symmetric, so no verdict. Kinds of move are played equally often: protect 14.1% against
   13.8% in the same seat, switch 13.2 / 13.8, spread 12.3 / 11.5, fake out 3.7 / 4.2, status 10.3 / 10.7, mega 6.0 /
   5.8. What follows each kind of turn (protect, switch, double attack, mega, speed control) is the same for both
   within ±2 to ±4; the largest is switching, -1.4 ± 1.8 for us.
5. **Nothing found:** kind of team (100 teams, spread chi-square 84 on 100; 14 kinds such as trick room, tailwind,
   weather, redirection all within ±4 over 2,400 games, `tables/teams.txt`); seat (48.3 / 47.0); game length; previews
   (value after both previews -0.2 ± 0.6; the engines bring the same four 39% and the same leads 33% of the time, with
   no cost to either); hits on the own partner, which our lists leave out (0.5% of its choices).

## Fixes tried

| change | test | result |
|---|---|---|
| `theirs=24` (wider opponent list) | simulator, 400 steps, seeds 62 and 63, 1,200 games, paired with the baseline | 47.9% against 49.7%: **-1.8 ± 3.1, no gain** |
| five variants at 1,600 steps on the same 526 positions, by Salamence's 3,200-step referee (points a decision; our referee in brackets) | `rec ... var=` | `theirs=24` -0.22 ± 0.33 (+0.17); `mine=24:theirs=24` +0.32 ± 0.35 (+0.29 ± 0.27); `tiem=0.5` +0.03 ± 0.36 (+0.26); `tiep=0.5` +0.26 ± 0.39 (+0.36); twice the steps +0.12 ± 0.41 (+0.28) |
| `mine=24:theirs=24` at 1,600 steps (the screen's best) | simulator, seed 62, 600 games each on the same pairs | 48.3% against the baseline's 49.5% ± 3.6: **-1.2 ± 4.6, no gain** |

Twice the thinking time changes the choice in 45% of decisions, which is what a new seed alone does, and is worth
nothing measurable by either referee.

So: level with Salamence in the simulator at 400 and at 1,600 steps, no leak on any cut, and wider lists do not
help. `tiep=0.5` (+0.26 ± 0.39 in the screen) is the one variant not yet played as a match.

## What I changed outside this folder

`src/search.rs`: `Found` carries `prior` (the first guess of each of our choices) and `model` (each choice's win
chance against the opponent's first guesses), and `take_tie` picks among the leading choices by one of them.
`src/player.rs`: keys `tiep=B`, `tiem=B` and `Mg::pick`. All off by default; play is unchanged without the keys.

## Tools

- `src/bin/rec.rs`: `rec A B PAIRS THREADS SEED TEAMS OUT same [ref=R] [x=1] [var=K1;K2]`. Records every move decision
  in words with the position in short; with `ref=R` the other engine is asked in the same seat, each engine is asked
  again on a new seed, and two referees (ours with lists of 24 and 20, Salamence's) give the worth of each choice;
  with `var=` variants of Metagross are asked in its seat and judged by both referees. Resumable.
- `showdown.py` (match records by seat, length, team), `teams.py` (kinds of team), `traj.py` (win chance by turn,
  calibration, confident and wrong; reads the gap tool's records), `refs.py` (tables 1 to 8), `bias.py` (value error by
  kind of position), `after.py` (what follows each kind of move), `offlist.py`, `vars.py`.
- Speed on 4 cores: `rec` at 400 steps with `ref=1600` about 18 s a pair; with five variants at 1,600 steps about 48
  pairs an hour; a 600-game match at 1,600 steps about 55 minutes.
