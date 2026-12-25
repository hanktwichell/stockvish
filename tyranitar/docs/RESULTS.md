# What it's worth: held-out tests (Dec 22)

Tyranitar tunes with its own simulator and pilots, so it isn't the judge. The first engine's `teameval` is: another
simulator, checked against Showdown, with another player. The main judge is its `human` player, which draws moves from a model of
real ladder games: 6,000 games a team, the same opponents and seeds for every version of a team. Errors are standard
errors over teams. Repeat it all with `tools/holdout.sh`.

- **A, walk-forward.** 20 teams from the Las Vegas Regional (Dec 6, Reg M-C), tuned for the metagame expected on
  Dec 5 and judged against 29 other teams that were there. No Las Vegas team is in the pool, and the spread priors were
  rebuilt without them. (The pool's full sets are December ladder teams, reweighted to the usage expected on Dec 5.)
- **B, current.** 18 online Reg M-D teams tuned for the metagame of Dec 20, against 35 others, held out the same way.
  Most of these pastes leave one or two spreads out; those were filled with typical ones first, on both sides.

Change in score against the teams' own spreads, 60 s of tuning a team:

| Spreads | A: Las Vegas (20) | B: Reg M-D (18) | Both (38) |
|---|---|---|---|
| **Tyranitar** | **+0.9% ± 0.4** (14 up, 4 down) | **+1.6% ± 0.4** (15 up, 1 down) | **+1.2% ± 0.3** |
| Tyranitar, every proposal, confirmed or not | +0.8% ± 0.4 | +2.0% ± 0.4 | +1.4% ± 0.3 |
| `spreadopt`, the first engine's best 1v1 race | -0.5% ± 0.5 | +1.2% ± 0.5 | |
| each Pokémon's commonest spread | -0.7% ± 0.5 | -0.5% ± 0.5 | |

Head to head over all 38, Tyranitar beats `spreadopt` by 0.9% ± 0.3 and the commonest spreads by 1.8% ± 0.4. On B alone
the lead over `spreadopt` (0.4% ± 0.4) is within the noise.

**A second judge.** The first engine's `quick` player, 400 games a team, gives Tyranitar's spreads +1.4% ± 1.0 on A,
+3.5% ± 1.5 on B and +2.4% ± 0.9 over both (22 up, 12 down). It is noisier but agrees that they gain. The other spreads
were not run with it, and the search players were too slow for a useful sample.

## The second version: half as much again (Dec 22)

The tests above are of the first version. The second starts each tuning from what 80 other teams taught, has two more
features, and spends its games on the search and not on checking single changes (METHOD.md). Compared on 40 other
ladder teams (numbers 81-120 of METATEST.md), 27,720 search games each, 10,000 games a team with the `human` player:

| Against the starting spreads | 53 Reg M-D teams | 400 opponents from our later ladder games |
|---|---|---|
| first version | +1.56% ± 0.27 (34 up, 6 down) | +1.64% ± 0.24 (33 up, 6 down) |
| **second version** | **+2.41% ± 0.24** (40 up) | **+2.44% ± 0.26** (39 up, 1 down) |
| second, tuned for our earlier ladder opponents | +2.28% ± 0.23 | +2.29% ± 0.22 |

Second less first: +0.85% ± 0.21 and +0.80% ± 0.19. The three changes were not tested apart. Those starting spreads are typical
ones off the ladder; players' own are harder to beat, and the 38-team test against them was not rerun.

**Our own opponents.** Our bots met only 285 different sixes in 5,086 games rated 1400+, and 90% of the later games were against one
met earlier. Tuning for exactly those (`tools/ladder_field.py`, `opponents=FILE`, games before Dec 21 18:00) and judging on the later
games did not beat tuning for the metagame: -0.15% ± 0.19.

**Our own teams** (`teams/ours.txt`: the 11 of `teams/showdown-teams.txt` and the 4 of `teams/added`), 110,000 search games each:

| Tuned less original | Reg M-D teams | later ladder opponents |
|---|---|---|
| `human` player, 11 teams | +1.7% ± 0.5 (7 up, 2 down) | +1.6% ± 0.3 (11 up) |
| `human` player, 4 added teams | +2.3% ± 0.5 (4 up) | +1.6% ± 0.5 (4 up) |
| `quick` on both sides, all 15, 1,600 games | | +1.9% ± 1.0 (10 up, 4 down) |
| `quick` against `human` opponents, 11 teams | | +0.5% ± 0.4 (the teams win 90% either way) |

With `quick` on both sides Team A and Team A-Volcarona lost 4.6 and 5.8 points, so they were played again with new seeds, 3,000 games
each: Team A lost again (-2.0 on the ladder opponents, -1.1 on the M-D teams), A-Volcarona gained (+2.0, +1.3). The file keeps Team A's
original spreads and has tuned ones for the other 14.

The Martyrs' row values are from a first tuning; the one in the file also tried natures that lower a defence, and scored +4.2% and
+3.4% with the `human` player instead of +2.8% and +1.0%. None of this was measured on the real ladder.

**With Tyranitar itself playing.** `ladder/`'s `climb` is a simulated ladder: opponents have the teams of our newest 1,006 ladder games, and what they bring and do is drawn from
the networks trained on our ladder opponents, weighed with a 30 ms search. It is easier than the real one (Team S wins 85% there, 63% on the ladder), and over our 15 teams
its win rates correlate 0.4-0.5 with those on the real ladder, both of them noisy. 40 ms a move, the same opponents and seeds for each row:

| | Win rate | |
|---|---|---|
| Team S, original spreads, 1,600 games | 85.3% ± 1.7 | |
| **Team S, tuned** (`teams/ours.txt`) | 88.8% ± 1.5 | **+3.6 points ± 2.2** |

In Showdown the same two versions of Team S, played by Tyranitar at 0.5 s a move, met Dragonite v1.7 (0.5 s) with 200 of the ladder opponents' teams, 700 games each on the same pairings:
tuned 473-227 (67.6%), original 436-264 (62.3%), **+5.3 points ± 4.8**. The tuned spreads are on the ladder since Dec 24, 02:03 UTC.

And the best of `teams/ours.txt` against tuned Team S, 800 games each with new seeds: Salamence, Kingambit and Arcanine-Hisui +2.7 ± 2.9, Team A (original spreads) -0.8 ± 2.9,
A-Volcarona -0.9 ± 3.0, Floette with Kingambit -3.3 ± 3.1, Floette with Garchomp-Z -4.2 ± 3.2, Team B -8.6 ± 3.5. (± here are 95%.)

Team A was tuned four more times, twice for the metagame and twice for those ladder teams, and played 700 games each in `climb`: -2.3, +0.4, -0.3 and +1.1 points (± 3.2) against its original
spreads, which it keeps.

## Changing a team: Milotic for Glimmora in Team S (v1.8, taken back in v1.9)

`tyranitar change` tried 818 legal single changes of moves and items and 299 replacements on tuned Team S against the teams of 1,002 ladder games, and checked the best 24 of each on 1,001 others.
No move or item stood out (best +2.5 ± 2.3, one of 24). Of the 24 best replacements 23 scored higher than the team as it was, and 19 of those took Glimmora out, the member Tyranitar brings
second least on the ladder (164 of 454 games, 61% won; 63% overall). The best were then tuned and played by Tyranitar itself. Gains over tuned Team S in points, each on new games:

| For Glimmora | quick games, before tuning | `climb`, before tuning, 600 games | `climb`, tuned, 800 games, other opponents | Showdown against Dragonite v1.7, 700 games |
|---|---|---|---|---|
| **Milotic** (Leftovers; Muddy Water, Coil, Hypnosis, Protect) | +6.3 ± 2.4 | +1.8 ± 3.6 | +2.0 ± 3.1 | **+4.7 ± 4.7** (503 won, Team S 470) |
| Sneasler (White Herb) | +3.9 ± 2.5 | +2.6 ± 3.3 | +4.2 ± 2.9 | +2.4 ± 5.0 (487) |
| Garchomp (Choice Scarf) | +3.7 ± 2.5 | +3.2 ± 3.5 | +3.1 ± 3.0 | |
| Rillaboom (Assault Vest) | +3.6 ± 2.5 | +4.2 ± 3.3 | +1.4 ± 3.1 | |

Changing a second Pokémon as well added nothing clear. The rule, set before the Showdown games: the better one there is taken if it beats Team S there and is clear of the error together with the second `climb`.
Milotic: +2.8 ± 2.6. Milotic and Sneasler can't be told apart (Showdown -2.3 ± 4.8, the second `climb` the other way). With the new member the tuning also made Ninetales faster than Sneasler,
which half of the opponents have. The team is in `teams/ours.txt` of v1.8.

Best of three with open sheets, where opponents see Hypnosis coming, 180 matches each against Dragonite v1.7: 132 won with either team (0.0 ± 9.2), 67.3% and 65.2% of the games. Ladder checks with both
kinds of sheets: 3,726 decisions, no illegal move or fallback; slowest move 2.04 s, slowest preview 7.7 s. All of this is simulated; the real ladder will tell.

**The ladder's answer: no gain shown.** 250 games each on the normal ladder, both played by v1.8: tuned Team S 167-83, performance 1891 ± 47; with Milotic 154-96, 1855 ± 45, so 36 ± 65 behind.
That fits a small loss, no difference, or the small gain we had simulated. From v1.9 on Team S has Glimmora again, with the spreads it had in v1.7 (the first team in `teams/ours.txt`).

## Does following the metagame help? Not shown, in two tests

**C.** B's 18 teams tuned instead for the metagame of Dec 3, before Reg M-D brought Heatran, Regidrago, Regieleki and
others, and judged against the same 35 Reg M-D teams: +1.6% ± 0.4, the same as tuning for the right one (difference
0.0% ± 0.4).

**The larger test**, planned in writing before it ran ([plan and full result](METATEST.md)): 120 ladder teams tuned for the current
metagame and for the one of Dec 3, this time with only the old Pokémon and the old spread statistics.

| Current minus old | |
|---|---|
| against 53 Reg M-D teams (the measure that counts) | +0.24% ± 0.14, 95% interval -0.04% to +0.52%: not significant |
| against 49 Las Vegas teams (Reg M-C) | +0.26% ± 0.14 |
| the first less the second: fit to the metagame itself | -0.02% ± 0.12 |

The spreads tuned for today do no better against today's teams than against last regulation's, relative to the old ones. The gain
from tuning (+1.4% ± 0.2 here, over typical ladder spreads) comes from what works for the team in general.

What is shown: the metagame model predicts the next tournament much better than the alternatives (excess log loss
1.44, against 1.87 for the last event alone and 2.26 for all past events alike; 38 events predicted). What isn't:
that this turns into better spreads.

## Limits

- A gain of about 1% is one more win in a hundred games. Single changes carry errors near 1%, and some teams got worse
  (the Las Vegas winner's lost 3.0%).
- Confirming a change before making it did not raise the score here (first two rows). It keeps the number of changes down.
- Twelve other Las Vegas teams were used while Tyranitar was being made; they appear here only as opponents.
- `teambuilder/scripts/spread-search.mjs`, the team builder's own simulated spread search, was not compared.

## Fidelity

Random-choice games replayed in Showdown with every roll fixed (low, middle, high), 400 games each, games decided by the order
of a Speed tie left out: 97.5-99.0% identical for tournament teams, 92.4-94.2% for ladder teams (random choices
overuse rare moves). HP, status, stages, items, field and who is out are compared after each turn, for up to 12 turns.
