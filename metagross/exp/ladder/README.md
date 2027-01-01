# Learning from the ladder's own games (Dec 30)

`../../ladder` holds about 20,000 games our engines played on the ladder (public logs and records), 447 opponents, most of them bots. Metagross met only 51 different opponents in
1,293 games, five of them in 859. So what "the opponent" does on the ladder can be learned, unlike in self-play. Salamence did it for its v1.3 (its log); here the
shared tools and our own networks are used, nothing of Salamence's inside Metagross.

- `data.sh`: `fill.js` writes both sheets into each log (ours from the team files, theirs inferred from the whole game), `engine/tools/logs/ingest.js` makes positions, `split.py` keeps only the
  opponents' choices and splits them, `humanrec` writes records. Output `data/ladder/`: not for the repository. Opponents appear as numbers; chat and names are dropped.
- Split: `late` = the last tenth of the games by date; `new` = one opponent in eight, never trained on; opponents seen with a team of `teams/final.txt` are left out.
- `train.py`: fits a network of our shape on them, from n122 or from `panel2/nets/human.bin`.

**Rule, written before any of these numbers.**
1. *Offline.* The network must foretell choices on both `late` and `new` better than n122's and `human.bin`'s first guesses, by 0.05 or more a slot against the better of them. Else: stop.
2. *Simulator.* `../people/`'s match with this network as `people=NET`, shares 0.2 and 0.4, new seed 611, 500 pairs a member and arm. Candidate = larger loose-group gain. Goes on if that gain's whole
   95% range is above 0 and the strict group loses no more than 2. Then the candidate alone on seed 612, 1,000 pairs, same two conditions. (`ladder-search` stands on Salamence's network of the same ladder: it plays like the ladder, not
   like an independent test of it.)
3. *Full time.* Showdown, closed sheets with memory, no harm: against Salamence v1.3, 300 pairs, the candidate against v0.3's settings on the same pairs, not worse than -3 points.
4. Then it is v0.4 for the normal ladder, by the owner's standing rule; the ladder says what it is worth.

## Step 1 (Dec 30, 08:48 UTC): passed
19,771 games used, 144,452 turns; 96% of what opponents did matched to an option. Choice loss a slot (the two training runs stop at the step best on these same two sets, a slight flattery):

| Network | Late (1,526 games) | New opponents (2,613 games) |
|---|---|---|
| n122 | 1.1764 | 1.2302 |
| `human.bin` | 1.2292 | 1.2858 |
| from `human.bin`, 1,500 steps | 0.9916 | 1.1279 |
| **from n122, 1,500 steps: `nets/ladder.bin`** | **0.9768** | **1.1371** |

`human.bin`, which `../people/` leaned on, foretells ladder opponents worse than our own first guesses do.
Step 2: `run.sh`, started 08:52 UTC.

## The other half: what they lead and bring (rule written 09:11 UTC, before any result but a two-game trial of the program)
`picks.py` fits a score for each of the opponent's 90 plans on the ladder's records (`nets/picks.json`: species names and numbers); same split. Mean log chance of what was seen, all / leads:
blind -4.43 / -2.71 on `late`, -4.36 / -2.71 on `new`; the model **-3.19 / -1.91** and **-4.06 / -2.55** (32 wide, best of eight settings on these two sets, so slightly flattered).
`src/picks.rs`; engine keys `picks=FILE:pk=S`: the preview expects the model's plans with share S; an opponent's own earlier previews (`past`) take over as they come.

*Worth* (`bin/pickval` on 500 games of each set, `pairs.js`): our plan with the lean against what they did bring, judged by our own network's 24-step search. Shares 0.3, 0.5, 0.7, 0.85.
The share with the largest mean gain of the two sets that gives up no more than 2 points against best play is taken, if its 95% range is above 0 on both sets. Else no lean.
It then joins the candidate at step 3 (full time, no harm); steps 1 and 2 judge the choice network alone, since `same` fours skip the preview.

**Result (09:33 UTC): share 0.5 taken.** Points of win chance more than without the lean, 95% range by opponent; judged by our own network, so a reason to try it, not a result.

| Share | `late` (500 games, 21 opponents) | `new` (500 games, 26 opponents) | Against best play (`late` / `new`) |
|---|---|---|---|
| 0.3 | +1.34 ± 0.61 | +0.85 ± 0.23 | -0.30 / -0.24 |
| **0.5** | **+2.21 ± 1.15** | **+1.44 ± 0.31** | -1.07 / -0.76 |
| 0.7 | +2.93 ± 0.99 | +2.00 ± 0.94 | -2.89 / -2.62: over the limit |
| 0.85 | +3.38 ± 1.09 | +2.48 ± 1.32 | -5.09 / -4.89: over the limit |

## Step 2, first match (10:00 UTC): both shares pass, 0.4 goes on
1,000 games an arm and member, seed 611, points against no lean on the same pairs:

| Opponent | Share 0.2 | Share 0.4 |
|---|---|---|
| ladder-search | +3.6 ± 3.2 | +4.2 ± 3.3 |
| Dragonite, v1.4 networks | +3.0 ± 3.2 | +3.3 ± 3.4 |
| Salamence | -0.2 ± 3.4 | +1.0 ± 3.4 |
| Metagross | +0.9 ± 3.3 | -2.0 ± 3.3 |
| **loose group** | +3.3 ± 2.3 | **+3.8 ± 2.4** |
| **strict group** | +0.3 ± 2.4 | **-0.5 ± 2.4** |

The repeat, 0.4 alone, seed 612, 1,000 pairs a member: `exp/ladder/run.sh 1000 612 0.4`, started 10:02 UTC.

## Step 2, the repeat (11:23 UTC): failed, the choice network stays out
Seed 612, share 0.4, 1,000 new pairs a member:

| Opponent | Change |
|---|---|
| ladder-search | +1.6 ± 2.4 |
| Dragonite, v1.4 networks | +2.5 ± 2.3 |
| Salamence | -2.9 ± 2.3 |
| Metagross | -2.9 ± 2.5 |
| **loose group** | **+2.1 ± 1.7** |
| **strict group** | **-2.9 ± 1.7** |

The gain against ladder-like play is real but smaller, and it costs more than the 2 points allowed against strong engines. Share 0.2 has no repeat of its own and is not put in its place.
By the rule below, step 3 tests `pk=0.5` alone (`run_full.sh`'s second arm changed before its first game).

## Step 3, fixed before it starts
`run_full.sh`: v0.3's settings against the candidate `people=ladder:plean=0.4:pk=0.5` added to them, Salamence v1.3, 2 s and 8 s, 300 pairs an arm on the 100 development teams, seed `v04`, our matrix tiles off as on the ladder's machine.
Passed if the candidate's difference on the same pairs is not worse than -3 points and no illegal, late or fallback move is counted. With about ±5 of noise this catches harm of 8 points or more, not of 3.
If step 2's repeat fails, only `pk=0.5` is tested.

**A slip (15:10 UTC):** `run_full.sh` prints games, not pairs; 500 and 460 were taken for finished arms and the scores were read at 250 and 230 pairs, against the rule. Nothing was changed after it and the match goes on to 300 pairs an arm; the rule is applied to the full match only.

**Result (16:03 UTC): passed.** +0.8 [-4.4, +6.1] on 300 pairs, no illegal, late or fallback move of the candidate: `../../results/ladder-model/README.md`. v0.4 is v0.3 with `pk=0.5` and the Imprison repair; `nets/ladder.bin` is not part of it.
