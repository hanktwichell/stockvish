# Stockvish Zoroark: [Gen 9] Random Battle

A rebuilt engine for Showdown's `gen9randombattle` (singles). The owner's goal, Jan 1, 2027: 2800. It starts from a copy of Ditto singles 1.6
(`ditto/singles/`, at `data/m67.bin` the same network); what was tried there is in [`../ditto/singles/PLAN.md`](../ditto/singles/PLAN.md).
Every test's rule stands here before its games; ranges are 95%.

## Log

### Bet 0: how much is there to win? (Jan 1, 2027)
Nobody has measured how far above Ditto 1.6 any player could stand. `mind=P` (new, `arena` only): the player is told the foe's choice of this turn that often, and searches knowing it (worlds whose sets don't allow it are left out).
With `open=1` it also sees all of the foe's sets. Such a player cheats; it is an upper end for everything to be had from reading sets and foreseeing replies, by this search and network.
It does not bound better long-term judgement, and it is against Ditto itself, not against people.

`ceiling.sh`: 1.6's spec at 800 lines on both sides, one core and 3,000 s each, seeds 101 to 104: `mind=1`; `mind=0.25`; `open=1`; `mind=1:open=1`. Some 450 games each, +-4.5.
**What it decides, before any of its games** (a trial of 12 games was seen and is not counted):
1. 2800 is some 420 points above 1.6, a score of 92% against it. If even `mind=1:open=1` stays below 92% with its whole range, no reading of sets and replies gets there, and the owner is told so.
2. If `mind=0.25` is not above 50% with its whole range **and** `mind=1` is below 65%, foreseeing replies is no large lever: bet 1 is dropped before a model is built. Otherwise bet 1 goes on.

**Read (10:14 UTC, Jan 1)**, against 1.6, 800 lines each; rating points by the usual formula:

| The player is told | Score | Games | Points above 1.6 |
|---|---|---|---|
| the foe's reply, one turn in four | 62.7% +-5.1 | 260 | some 90 |
| the foe's reply, always | 79.3% +-4.4 | 300 | some 230 |
| all of the foe's sets | 71.4% +-4.8 | 290 | some 160 |
| both | 91.0% +-3.1 | 322 | some 400 |

1. Not ruled out by the rule (92% lies in the range), but only just: 2800 asks for about what this engine would reach if it knew the foe's whole team **and** its every choice beforehand. No honest player knows either. Better judgement of positions comes on top and is not bounded here.
2. `mind=0.25` is above 50% with its whole range and `mind=1` above 65%: bet 1 goes on. Even partly foreseeing replies is worth far more than any network so far. Caution: being told for certain one time in four is not the same as being a quarter surer every time.

### Bet 1: a real model of people
Trained on many more replays than Ditto had, seeing what the person saw (own sets; of the foe only what had been shown), what happened in the turns before, and the players' rating.
First question, cheap: how much better than Ditto's own policy (policy loss 1.505 on people's choices) can people be predicted? **Dropped if** the loss on held-out games is not at least 0.10 lower, or if, as the search's foe,
it does not choose better than 1.6 against people's real replies (`replies`) by 0.3 points a choice, three times what `own.5` brings.

How: `tools/fetch.py` (replays, newest first) -> `folk GAMES OUT NET THREADS` (`src/folk.rs`: each choice as the chooser saw it) -> `train/folk.py`. Ditto's policy (`h9`), averaged over four guesses of the foe's hidden sets, goes in as the starting point,
and is also the yardstick: the 0.10 is counted against it on the same held-out choices (games whose number % 20 is 0), sharpened as fits people best, since 1.505 was measured on other positions and with both hands open.
Our own accounts' choices are left out. First reading at some 7,000 games, for the shape of the curve only; the rule is read at 50,000 games or more.

**Does it choose better? (`against`, new; rule before its first run)** As Ditto's `replies`, but the search's foe answers at the root as the model of people says it would, looked at through the foe's eyes for each of the 32 guesses at its hand; only games the model has not learned from, both rated 1500 and above, 800 lines, judged by `h9`.
Players: 1.6; `own.5`; the model for 50%, 80% and all of the lines. Read: the best of the three, its range widened by 1.25 for the choice of three. +0.3 points a choice or more with the widened range above +0.1: bet 1 is held, and the model goes into play. Point below +0.3 and widened range not above nothing: dropped as the rule above says.
First run: seed 21, 75 minutes, `tools/against.sh`.
In between: again with a model from many more games. A model learned from the first 10,000 games is used; the same reading is repeated at 50,000 only in that middle case.

**First model and first run read (11:59 UTC, Jan 1).** `p1`, 10,093 games, three passes: on 18,985 held-out choices loss 1.2416 against the policy's 1.3921 (sharpened to fit), -0.1505 +-0.0120; its first choice is the person's 53.8% of the time, the policy's 50.1%. The gain shrinks as people get stronger: -0.20 below 1300, -0.087 +-0.014 at 2100 and above.
Seen from play, with the person's hand guessed: 1.3304 against 1.4718 (-0.14 +-0.02).

`against`, 7,997 choices of 306 games, points a choice less 1.6's own:

| | all | 1500-1799 | 1800-2099 | 2100 and above |
|---|---|---|---|---|
| `own.5` | +0.04 +-0.11 | +0.03 | +0.13 | +0.00 |
| model, half the lines | +0.11 +-0.11 | +0.17 | +0.27 | -0.02 |
| model, 80% | **+0.17 +-0.12** | +0.15 | +0.37 | +0.08 +-0.20 |
| model, all | +0.11 +-0.12 | +0.14 | +0.34 | -0.05 |
| knowing the reply | +2.34 +-0.18 | | | |

By the rule: the best, 80%, is +0.17 with a widened range of +-0.15: below 0.3, above nothing. **The middle case: not held, not dropped**; once more with a model from 50,000 games or more, and if that is again below 0.3, bet 1 is dropped as a large lever (what it then is worth may still go into a version).
What it says so far: predicting people much better brought only a fourteenth of what knowing the reply would. And nothing shows at 2100 and above, where the engine plays. The split by rating was looked at afterwards, so it is a hint.

**`p2`, 29,203 games (12:48 UTC)**: `p1` trained on for two passes. On the 37,227 held-out choices of the newer files: 1.2053 against `p1`'s 1.2541 and the policy's 1.4252; at 2100 and above 1.084, 1.106, 1.238. Three times the games brought a third more over the policy; the curve has not ended. Not tried in the search, as the rule asks for 50,000.
`src/folk_net.rs` runs the model in the engine: 0 of 3,045 records off by more than 0.001 (worst 0.000001), 2.1 ms a look on one core.

**The deciding run, written before its model is trained** (`third.sh`, by itself): when 51,500 replays are in, `p3`: `p2` trained on for two passes over all of them; then `against` with seed 22, 2.5 hours, everything else as in the first run, read by the rule above: the best of the three, range widened by 1.25: +0.3 or more with the widened range above +0.1: held. Anything else: bet 1 is dropped as a large lever.
If it is then still above nothing with its widened range, it goes into a candidate version all the same, as a small gain, and bet 2 is the main work.

**The deciding run read (17:44 UTC, Jan 1): bet 1 is dropped as a large lever.** `p3`, 50,323 games: held-out loss 1.1809 against the policy's 1.4200; first choice right 56.5% against 48.9% (at 2100 and above 59.1% against 55.8%). `against`, 15,412 choices of 854 games, points a choice less 1.6's own:

| | all | 2200 and above (1,651 choices) |
|---|---|---|
| `own.5` | +0.14 +-0.08 | +0.05 +-0.16 |
| model, half the lines | +0.18 +-0.09 | +0.09 +-0.24 |
| model, 80% | +0.23 +-0.09 | +0.20 +-0.24 |
| model, all | **+0.26 +-0.10** | +0.06 +-0.27 |
| knowing the reply | +2.36 +-0.12 | |

The best, all of the lines, +0.256, widened range +-0.120: below the 0.3 asked for, above nothing. By the rule: no large lever; a small gain that goes into a candidate (`habit=1`), and bet 2 is the main work.
It is a ninth of what knowing the reply would bring, with five times the games of the first run. `own.5` got more than half of that here and still did not win its match in Ditto (49.2% +-2.1), so even the small gain is not yet shown in play.

### After bet 1: two matches (rules before their games, 17:45 UTC, Jan 1)
One core (seed 31) for the candidate, three (32 to 34) for the other, 5,400 s each, on the crate as of this commit.
1. **Does the candidate do harm?** 1.6 with `folk=data/p3.net:habit=1:rated=2300` against 1.6, 800 lines each. 1.6 is no person, so the model's gain cannot show here, only its cost. Whole range below 50%: not in this form (one more try with `habit=0.5`, new seed). Otherwise it stays in the candidate. That it gains can only be shown against people.
2. **What is more search worth?** 1.6 at 6,400 lines against 1.6 at 800. Needed for any honest word to the owner on more cores or longer moves. 64% (100 points) or more: search size is a large lever, and is put to the owner with its cost. Below 57% (50 points): it is not, and more cores are worth asking for only to train. Between: reported as it stands.

3. **Does the model help against strong players?** (rule before its run, 17:47 UTC.) They are who a 2800 player meets, and the runs so far had too few of them. `against` on the 43,122 replays older than all `p3` learned from (`ALL=1`, both rated 2100 and above, 15 choices a game, seed 41, 5,400 s), 1.6 and `habit=1` only, so no widening for a choice among several; `tools/strong.sh`, after the two matches.
Whole range above nothing: the candidate is worth showing on the ladder, if the owner agrees. Otherwise: no gain shown where it matters, and the model is not offered as strength.

**Both matches read (19:17 UTC, Jan 1).**
1. Candidate against 1.6: **46.6% +-4.4** (416 games, 227 against 144 ms a decision). 50% is just inside the range, so by the rule it stays in the candidate; the point is low, as a model of people may cost something against a player that is none.
2. 6,400 lines against 800: **51.7% +-4.5** (360 games, 1,077 against 142 ms), some 12 points, range -20 to +43. Below 57%: **more search is no large lever**, so neither more cores nor longer moves are asked for to play with.
   Caution: the three seeds gave 62.1, 48.3 and 44.0%, further apart than chance should allow (about 1 in 250), no cause known; the range may be too narrow. Ditto measured the same on people's replies by itself: eight times the lines bring at most +0.04 points a choice (10,956 choices). Both point the same way.

**What the three results say together.** Search has all but stopped paying: with these networks it settles on its answer by 800 lines, right or wrong. Foreseeing people brings a ninth of what there is. What is left is what the search believes: its judgement, and that it judges each guessed world as if both hands lay open.
**The ladder's top, Jan 1, 2027** (public list): first place 2451, tenth 2361, 50th 2261. 2800 is some 350 points above the best on the whole ladder.

**Strong players read (21:00 UTC, Jan 1): passed.** 12,874 choices of 2,429 games the model never saw, both players 2100 and above: `habit=1` **+0.176 +-0.090** points a choice over 1.6 (other choice in 27.7%); by halves, below and above 2200: +0.19 +-0.14 and +0.16 +-0.12. Knowing the reply: +2.17 +-0.10.
By the rule the candidate is worth showing on the ladder, if the owner agrees. Size: a twelfth of what knowing the reply brings, so some 15 to 20 rating points if that scales evenly, which nobody has shown. It is a judgement of single choices by `h9`, not games won; against 1.6 it scored 46.6% +-4.4.

**Ditto's match with the model (told by Ditto's session, 22:56 UTC, Jan 1): failed.** Ditto 1.7 (`p3`, `habit=1`, and `mates=1`) against 1.6 at 0.6 s a choice: **46.9% +-2.6** over 1,232 games; `mates=1` alone 49.2% +-1.4. Not released, not going to the ladder. With our 46.6% +-4.4 the cost against a player that is no person looks real.
So the request to the owner to show the candidate on the ladder is **withdrawn**: its gain against people is a judgement of single choices, its loss against 1.6 is games lost. Ditto is playing `habit=0.5`, read about 02:45 UTC, Jan 2; if that holds its own it may ask for a count on strong players' games.

**Half strength (`tools/half.sh`; Ditto's rule, sent 02:40 UTC, Jan 2, before the run).** Ditto's session reports `habit=0.5` against 1.6: 49.3% +-2.5 over 1,256 games, which passed its bar there. Its last step, run here as Ditto asked: as the strong-player run above, with `habit=0.5` and seed 42 for fresh choices (the same unseen games, both players 2100 and above; 800 lines, 5,400 s).
Rule: `habit=0.5` less 1.6, whole printed 95% range above nothing: passed; anything else: the model stays out of Ditto in every strength. One run, no extension.
**Read (05:01 UTC, Jan 2): passed.** 13,065 choices of 2,428 games: `habit=0.5` **+0.112 +-0.079** points a choice over 1.6 (range 0.03 to 0.19; other choice in 22.4%); ratings 2000 to 2200 +0.08 +-0.11, 2200 and above +0.14 +-0.11. Knowing the reply: +2.18 +-0.11.
Small: a twentieth of what knowing the reply brings, by the same scaling as before some 10 rating points, unproven. The games are those of the `habit=1` run, so the two runs are not independent. Ditto decides what to do with it.

### Before bet 2: how much is there to win by judging moves better? (`room`; rule before its run, 20:40 UTC, Jan 1)
Bet 2, like every network before it, aims at better judgement. Ditto's later networks judge *positions* better and play no better, and nobody has measured how wrong the engine is about *moves* by games between searching players.
`room`: games of a quick 1.6 (60 lines, 16 worlds) against itself; at one choice in 20, 1.6 at 800 lines chooses, and its first choice and up to two others it gave 2% of its lines are each played out 32 times: the foe's sets drawn as the chooser may guess them, the foe knowing its own, sets hidden to the end, both sides searching. Guess, reply and luck are shared by the choices.
The two halves of 16 games agree beyond the engine's own figures only through what it gets wrong, so luck drops out (`train/room.py`, tried on made-up data with known answers). Result: points a choice a player with the same three choices and no error at all would gain.
Yardstick: knowing every reply is +2.36 points a choice and won 79% (230 points), so 100 points ask for some +1.15 a choice. Rough: the two were measured against different foes.
**What it decides** (seed 51, four cores, six hours, some 1,500 choices):
1. Whole range below 1.15: even faultless judgement among the moves the engine considers is worth less than 100 points. Bet 2 is dropped unbuilt, and the owner is told that no 100-point lever is known.
2. Whole range above 2.3 (a learner that gets half of it would bring 100): bet 2 is built, and learns from such played-out choices.
3. Otherwise: no build on this alone; the owner gets the figure and what learning it would cost.
Weakness: the games played on are a quick player's, so what only a strong player can use is missed; choices the engine gave under 2% are not tried. First a check on other seeds: rebuilt games with the true sets must win as often as the games themselves (range holding zero), else the run does not start.

**(Void: see "Blind players".)** **Read (03:17 UTC, Jan 2): above 2.3.** The check had passed (682 positions, rebuilt 50.8%, the games themselves 50.3%, difference +0.48 +-3.04). 1,629 choices of 500 games, 2,299 other choices played out 32 times each, none broke off:
a player with the same choices and no error would gain **+3.03 points a choice, range 2.50 to 3.47**. The engine's error about the difference between two moves is some 7.4 points (variance 55, 41 to 69); a point of difference in its own figures is worth 0.38 (0.15 to 0.59).
With no model at all, 16 games a move choosing and the other 16 judging: **+1.21 (0.78 to 1.68)** by the program's figure, which gives those games a quarter of the weight; about what 100 rating points ask for by the yardstick above.
By the rule (case 2) bet 2 is to be built on played-out choices.

**A trap, found in Ditto's record after the run.** Ditto's `deeds` (moves played out by the bare policy) promised +0.31 a choice as well, and the player made from it lost: 40.4% +-3.3. Played-out games may reward what works only against the player they are played with.
Here both sides search and sets stay hidden, which may cure it, but the foe's habits are still the quick player's. So one step comes before days of learning: a match. This is stricter than the rule above, not looser.

### Played out: does the gain win games? (`deep`, `tools/deep.sh`; rule before its games, 03:25 UTC, Jan 2)
1.6 at 800 lines; between turns its first choice and up to two others with 2% of its lines are played out 16 times each, as in `room`, and the choice is made by a quarter of their result and three quarters of `room`'s fit of its own figures. Foe: 1.6 at 800 lines. No clock: some 25 s of one core a choice, so this is a test of the idea, not a version.
Two parts of four hours on four cores (seeds 61, 62), some 200 games in all; the second only if the first is not below 50%; read together, no games added.
1. Whole range above 50%: the gain is real in games. Bet 2 learns from such choices, and the owner is told what that costs in machine time.
2. Anything else: played-out choices are not shown to win; nothing is learnt from them on this alone, and the owner is told so. (100 points would be 64%, and the range some +-7.)
Weakness: the foe is the player whose games were played on, at more lines; people are a further test. Teams with Illusion are left out.
Cost if it passes, rough: 27 s of a core a choice; 100,000 choices to learn from are some 8 days on these four cores.

**(Void: see "Blind players".)** **Read (09:32 UTC, Jan 2): failed.** **35.1% +-11.3** over 74 games (part 1; slower than reckoned), 32.4% of 2,729 choices made otherwise, 22 s a choice. Below 50%: part 2 is not played, and by the rule nothing is learnt from played-out choices on this alone.
So `room`'s +3.03 (and the +1.21 taken by 16 games a move) does not hold in games: it is a figure from inside the measurement's own world. It is not to be quoted as what better judgement would bring. Ditto's `roll` fell into the same hole.

### Why it lost (`why`, `tools/why.sh`; rule before its run, 09:40 UTC, Jan 2)
Two measurements contradict each other by more than chance. Until the cause is known, no measure of choices by played-out games can be trusted, and neither can a network taught by them.
Where the played-out choice differs from 1.6's first, both are played on, 16 games each, under five conditions: a) as the chooser believed: the foe's sets guessed, the quick player replying and playing on; b) the true game instead of guesses; c) guesses, 1.6 at 800 lines replying; d) the true game and 1.6 replying; e) as d, 1.6 playing on to the end (8 games). Seed 71, five hours, four cores.
(A trial of two minutes at other settings, 24 changed choices, was seen: a +14, b -3, c +7, d -15, e 0, all very rough; not counted.)
Reading, by the 95% ranges:
1. a above nothing and b less a below nothing: the guesses are the cause (they are wrong in a way the chooser counts on). Then how sets are guessed is looked at: that touches every line Ditto searches, too.
2. a above nothing and c less a below nothing: the quick foe's replies are the cause. Then the playing on may be repaired cheaply (1.6 replies), and that gets a match of its own, rule first.
3. e above nothing: the program of the match is suspect, and is searched for a fault.
4. a not above nothing: `room`'s figure itself does not repeat, and is searched for a fault.
5. None of these: no cause found; choices by played-out games are given up.

**(The guesses were not the cause: see "Blind players".)** **Read (14:42 UTC, Jan 2): case 1, the guesses.** 747 choices of 136 games, 300 made otherwise. Points a changed choice: a) as believed **+2.96** (1.44 to 4.55); b) the true game **-2.04** (-4.04 to -0.09); c) guesses, 1.6 replies +0.95 (-0.61 to 2.48); d) true game, 1.6 replies -0.88 (-2.59 to 0.84); e) 1.6 to the end -0.08 (-2.64 to 2.54).
b less a **-5.00** (-7.26 to -2.60): what is gained in guessed games is lost in the true one. The quick foe's replies may take some as well: c less a -2.01 (-4.07 to +0.01), just not told from nothing.

**What is wrong with the guesses** (`calib`, 516 games, 10,831 positions; a look, no rule):
- What they say of moves, items, abilities and Tera types comes true nearly as often as they say; a little too sure (said 56, true 53). 1.6's reading of the foe's turns (`read=0.3:again=1`), **left out in `room`, `deep` and `why`**, makes them clearly sharper: loss for moves not shown 0.623 to 0.582, for items 0.603 to 0.490. (The foe here is the very network that reads it, so people are read less well.)
- **A fault in rebuilding, in Ditto as well**: a foe's benched Pokemon with Regenerator stood at the HP it had when it left; it has a third more. With the true sets, the network's win chance less that of the game itself: +0.23 points on average, rms 1.77; mended (`rested` in `src/world.rs`) +0.06 and 1.23. What is left is mostly sleep turns, which nobody can know. Ditto's session has been told.
Neither looks large enough for five points a choice; that is why it is measured again and not assumed.

### Once more, with 1.6's whole guessing (`why2`, `tools/why2.sh`; rule before its run, 15:00 UTC, Jan 2)
As `why`, the chooser now reading the foe's turns as 1.6 does and Regenerator mended. Three conditions, the quick player replying and playing on: a) guessed sets; r) the true sets in a game rebuilt as for a guess; b) the true game. 16 games each, seed 72, four hours. (A trial of a minute was seen, too small to say anything.)
1. b wholly above nothing: the gain is real now. `deep` is played again with both, against 1.6 with the same reading and mending, rule first.
2. Else, b less r wholly below nothing: rebuilding still misleads, and the fault is looked for.
3. Else, r less a wholly below nothing: the guesses still mislead. How much a better guesser could bring is put beside its cost before anything is built.
4. Else: no cause to work on. Choices by played-out games are given up, and the owner gets the overall advice.

**Read (18:58 UTC, Jan 2): case 2, rebuilding.** 1,045 choices, 409 made otherwise, of 199 games. a) guessed sets **+1.83** (0.38 to 3.35); r) true sets, rebuilt **+2.57** (0.91 to 4.27); b) the true game **-1.21** (-2.64 to +0.11). r less a +0.73 (-1.09 to 2.57); b less r **-3.77** (-5.88 to -1.73).

### Blind players: the fault, and all of it once more (19:30 UTC, Jan 2)
**The fault, mine**: rebuilt games are set up on a `base` battle that keeps no event log, and the log is how players learn what happens. So from the first move on both players of every rebuilt game chose from a frozen picture of it.
Found with `seek`: 31 points between the rebuilt and the true game's figure for the same position, where luck makes 11 to 18; the true state itself, put into such a battle, did the same (0 wins of 64 for 31 and 25). With the log on, six such positions agree (36, 42, 33, 32, 51, 30 of 64 for 28, 37, 37, 27, 59.5, 29.5).
**Void by it**: `room` (+3.03, +1.21 and its fit), `deep` (35.1%: its choices came from blind games), `why` and `why2` as far as the guesses are blamed. "The guesses are the cause" was wrong. Not touched: `calib`, the Regenerator fault, everything before `room`.
**Why it was missed**: `room`'s check compared averages over positions; blindness hurts both sides alike and cancels there. `seek` now compares position by position, and `tests/rebuilt.rs` fails if the log is off.
Also taken over from Ditto's session: seven faults in rebuilt positions (Future Sight's turn, crowned formes, Terapagos, Cud Chew, No Retreat, hit Substitutes, Light Clay). The chooser now reads the foe's turns (`read=0.3:again=1`) in `room` and in `deep`, there for both players.

**`tools/again.sh`; rule before its run, 20:00 UTC, Jan 2.** Four cores, one after the other, no games added:
1. `seek`, seed 81, 20 minutes: rebuilt with the true sets against the true game. Apart by more than 8 points a position, or the whole range above nothing: no run, the next fault is looked for.
2. `room`, seed 82, three hours: the figure and the fit anew; the games' weight is the share of the error in what they stray from the fit. If what half the games bring without a model is not wholly above nothing: the idea is dropped here.
3. `deep`, seeds 83 and 84, as before: 1.6 with played-out choices against 1.6, both mended and reading, four hours and, if not below 50%, four more. Whole range above 50%: the gain is real, and the owner is told what learning from it costs. Anything else: not shown; if the two parts are above 50% without being told from it, the owner gets that as it stands. Below 50%: dropped for good.
Started at 20:00, stopped after two minutes unread and started again at 20:10 with one more mend from Ditto's session: formes dealt at one level (Dugtrio's two, Ogerpon's masks and others, 3% of Pokemon) had shared their guesses (`unlike` in `src/guess.rs`).
Seen before the rule: a trial of a minute each (6 choices), too small to say anything.

**1, read (20:25 UTC, Jan 2): passed.** 129 positions of 51 games: beyond luck the rebuilt and the true game are apart by nothing that shows (-1.7 points a position, -6.6 to 5.9; before the mend some 16 to 26). On average the chooser wins 1.8 points less in rebuilt games (-3.5 to -0.2): small, just told from nothing, and the same for every choice compared, so it is noted and not chased.

### Bet 2: a network that learns to play from what a player knows
Value and policy from the player's own view with history, in place of 32 guessed worlds with open sets. Written in detail only when bets 0 and 1 are read.

**First look, cheap (`train/worth.py`; rule before its run, 12:55 UTC, Jan 1)**: who wins, from what a player knew with the game so far, against `h9`'s win chance averaged over four guesses. Both may use the two ratings (they say much and are no judgement of the position), so the yardstick is a fit of `h9`'s figure, the ratings' difference and the turn.
The model starts from `p2`'s weights and learns only a correction to that yardstick, one pass over the same 29,203 games; held-out games as always. Result loss, 95% over whole games. For scale: `h1` over `f4` was 0.010 and won 3 points at equal time, `h9` over 1.6 0.005 and won one at most.
0.020 or more: what a player knows holds much that guessed worlds lose, and bet 2 is built. 0.010 or less: not by this road. Between: a second look with more games. Weakness: people's games are few and one result each, so a small figure can also mean too few games; the learning curve is looked at for that.

**Read (13:12 UTC, Jan 1): no.** Yardstick 0.5522 on 60,000 held-out positions; the best of eight looks, after an eighth of the pass, -0.0023 +-0.0025; then steadily worse, +0.018 +-0.012 at the end, while the training loss fell: single games learnt by heart, as Ditto saw in rounds 4 and 5. By the rule (0.010 or less): not by this road, that is, not from people's results.
This does not say that a player's own view holds nothing more: 29,000 results are too few to tell. Only self-play with views and search figures as teachers could, some 100,000 games and more, which is days on four cores.
