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

## Later jobs from the lead (stopped at 10:20 UTC on Dec 26, when development was stopped; partial where marked)

**`tiep=0.5` as a match.** 400 steps against Salamence on the baseline's 1,200 pairs: 50.7% against 49.7%, paired
+1.0 ± 3.1 (seed 62 +0.2 ± 4.0, seed 63 +1.8 ± 4.7). Under the +2 asked for; not played at 1,600 steps.

**Closed sheets: what knowing the opponent's sets is worth.** The simulator tools cannot hide sets (belief.rs reads the
harness's state, and nothing in the simulator tracks what a side has shown), so these are n122 against itself in the
real harness: `match/mg.sh`, mg against mg2 (the same build through `cts/mg2.sh`), `floor=1:steps=400`, 600 pairs,
SEED=cts1, dev teams. `cts/cts.sh` is the queue; records in `cts/`, tables `tables/cts.txt` and `tables/hidden.txt`.

| match | games | side A |
|---|---|---|
| A sees the sheets (items, moves, abilities, natures) against B closed with `belief=1:blind=0.3` | 1,200 | **58.0% [55.4, 60.6]** |
| A sees the sheets against B closed without beliefs | 1,200 | **56.3% [53.7, 58.9]** |
| beliefs against no beliefs, both closed (later on Dec 26, build with the Commander fix, `cts/fixed/belief_plain`; the 54 games of the stopped run are not counted) | 1,200 | **51.1% [48.4, 53.7]**, no trouble |
| beliefs plus their items told against beliefs (`cts/fixed/items_belief`) | 1,200 | **54.3% [51.7, 57.0]** |
| beliefs plus their moves told against beliefs (`cts/fixed/moves_belief`) | 1,200 | **53.8% [51.2, 56.3]** |
| beliefs plus their abilities told (`cts/fixed/abil_belief`) | 1,200 | 46.2% [43.7, 48.7], see below |
| the same on new pairs (SEED=cts2, `cts/fixed/abil_belief_cts2`) | 1,200 | 48.8% [46.3, 51.2] |
| honest chances (`MG_BELIEF=sharpen=1`) against the default `sharpen=2` (`cts/fixed/honest_belief`; match.json does not name the knob) | 1,200 | 49.6% [46.9, 52.3] |
| sixteen guessed worlds a move (`worlds=16`) against the default six (`cts/fixed/worlds16`) | 1,200 | 49.7% [47.0, 52.3] |
| beliefs without the blind opponent against the default `blind=0.3` (`cts/fixed/noblind`) | 1,200 | 50.7% [48.1, 53.2] |
| beliefs plus their back two told (`cts/fixed/backs_belief`) | 1,200 | 51.2% [48.6, 53.7] |
| beliefs plus their stat points and natures told (`cts/fixed/sp_belief`) | 1,200 | 51.3% [48.8, 53.9] |

- Knowing the sets is worth 6 to 8 points against a closed-sheet copy. The side with beliefs did no better against it
  than the side without (58.0 against 56.3 for the knowing side; the difference is -1.7 ± 3.7 for beliefs): in this
  test the beliefs recover nothing of it.
- When it shows (change of the mean of both engines' own values; the closed side's value does not know what it does
  not know, so this is when the edge becomes visible, not when it is earned): spread over the whole game, +0.6 on
  turn 1, +1.6 on turn 2, +2.2 over turns 6 to 8 against beliefs.
- Which hidden things cost (2,400 games of the two full matches, pair score regressed on what both teams hide, points
  per occurrence): a Choice Band or Specs +4.7 ± 3.0, an ability run by under 35% of its species +2.5 ± 2.2; nothing
  else beyond its interval (Focus Sash +1.4 ± 2.7, Choice Scarf -0.4 ± 3.0, Assault Vest -2.0 ± 2.8, rare items and
  rare moves about 0).
- The belief side had 2 illegal moves with fallbacks in 1,200 games (one game); the plain sides none.

- Beliefs against no beliefs, played directly: +1.1 points [-1.6, +3.7]. No gain shown, and at most about half of the 6 to 8 points.

- Told their abilities, the engine scored less than without. Checked on 2,748 decisions of 200 rule-of-thumb games: the belief already
  gives the true ability 0.907, and with it told the chances on the true item (0.665, 0.666), moveset (0.473, 0.474) and whole set (0.377,
  0.383) hardly move, so no fault was found there. New pairs gave 48.8% [46.3, 51.2], so the
  loss is not confirmed; the first run was looked into because it was odd, so the two are not pooled into a claim. No gain either way.
- The same check shows the default belief (`sharpen=2`) saying more than it knows: items it gives 0.98 are true 81% of the time, items at
  0.55 28%. Honest chances (`sharpen=1`) win no more games: 49.6%.
- `worlds16` had 5 timeouts with fallbacks (2 and 3 a side) in 4 games: the machine stalled once, in all four parts at the same time (about
  their 70th game, moves up to 17 s on both sides). Without those pairs 49.5% over 1,192 games. The 16-world side took 663 ms a move
  against 527 ms, and came within 0.3 s of the 2 s limit at least once in 37 games, so a few of its searches may have been cut short.

To resume: `versus/setup.sh /home/user/w` (fails at its last line without an engine argument: then run `npm ci` in
`engine/harness` and `node tools/held_book.js ../versus/results/teams.txt W/book/book.json` in `engine/`), build
`metagross/`, run `analysis/cts/cts.sh [NAME...]` (records in `cts/fixed/`; finished matches are skipped; a match resumes at
its pair). About 35 minutes a match on 4 cores. Then `cts.py DIR...` and `hidden.py`.

Changed outside this folder for these jobs, all off by default: `match/match.js` (MG_CHEAT tokens `items`, `moves`,
`abil`; `THINK=1`), `src/main.rs` (`steps=N` in MG_SET is honored as a step limit under the clock; it was zeroed
before), `panel/src/bin/gap.rs` (uses `Mg::pick` when `tiep` or `tiem` is set).
