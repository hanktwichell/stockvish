# Ditto's log

## Dec 24: from Dragonite's random mode to a program of its own
- **Simulator** (engine/): 18,000 of 18,000 random-choice games end as on Showdown (Dec 15's sets), 6,000 of 6,001 on Dec 24's, the one fixed
  (a flinch stays on a Pokémon that has already moved, so an Instruct then fails).
- **First version** (commit 37fb2d568, Dragonite v1.8's networks), 1 s a move: 60 of 64 against the heuristic player. The search's first pass
  took 2.5 s of a 1 s move; sized to the time it takes 1.05 s and won 70-50 (58.3% [49.4, 66.8]) against the build before.
- **Names**: the log writes trims, flower colours and creams (Furfrou-Dandy, Florges-Blue, Alcremie-Salted-Cream) the engine doesn't
  know: one game in ten fell back to the simple player. They are mapped to the generator's entry now, on both sides, and a test
  sends all 329 names through the engine.
- **People here aren't Reg M-D's.** On 372 held-out ladder games (13,467 choices), v1.6's human model scores 1.759 a choice and names the
  exact joint choice first 18.1% of the time; the same model adapted on 1,592 other games 1.603 and 21.3%. With 7,330 games
  and a looser hold to the old weights (`--l2 0.00005`): **1.530** (the best single guess right 43.4% of the time, from 37.5%). More games still help; looser than that
  adds nothing.
- **Who is winning**, on 21,548 turns of people's games: Dragonite's network 0.5716 (68.1% called), the linear one 0.6248, one trained from scratch
  on six-a-side self-play 0.5696 (68.5%).

## Dec 24-25: v1.0
- **Settings**, on 1,600 of people's turns as one player knew them, 1 s, each setting's choice judged by 128 games played out by the people model
  (`offeval`), points of win chance a turn: adapted people model +0.44 [0.06, 0.82] over Dragonite's; the further turns raced (`mr`) worth 1.3 more than none; Dragonite's
  second look at replies, one shared first pass, eight guesses instead of four, the six-a-side value network: nothing that shows (+0.40 to +0.62
  against the same baseline). What people did themselves: -3.7 [-4.3, -3.0].
- **Against the heuristic player** in Showdown, 2 s a move, five games at once on four cores: **142-8** (94.7% [89.8, 97.3]), 1,978 decisions, no fallback,
  1.97 s a decision, 22 MB a game.
- **Against the first version** (37fb2d568's settings and networks), 1 s a move: **83-67** (55.3% [47.3, 63.1]), 2,437 decisions, no fallback.

## Dec 24-25: a network of its own (for v1.1)
- Salamence's recipe made for six a side (`src/{facts,enc,big,net,rec,search}.rs`, `train/`): fourteen tokens, 249,000 parameters, both policies and
  the win chance in one pass; damage estimates by level. Rust against PyTorch on 975 positions: win-chance logits within 0.007, choices within 0.0013.
- Trained on people alone (7,330 ladder games, 900 steps; the win chance a tenth of the loss, or it learns the games by heart): held-out choices log loss
  **1.507**, first guess right **45.5%** (the adapted Dragonite model: 1.530, 43.4%).
- That network with its search, before any self-play, 1 s a move in Showdown: 32-40 against v1.0. Self-play rounds follow.
- **Value target**: round 1 was made with this search counting 0.75 and all that comes later 0.25, Salamence's setting read the wrong way round (its own: 0.2 to 0.25
  and 0.75 to 0.8). The records now keep the searched value itself, so `train.py --td` sets the target; 0.25, 0.5 and 0.8 are compared on round 1's games, by matches.
- **Round 1** (20,000 games from the people-only network, 24 steps a searched turn), 48 steps a turn, both sides' sets open: 61.5% ±4.4 against the network it started from; 95.9% ±1.4
  against Dragonite's bare people model.
- **How much what comes later counts** in the value target, trained on the same games, 2,000 games each against the 0.25 network: 0.5 54.4% ±2.0, **0.8 56.9% ±2.0**. Held-out win-chance log
  loss 0.492, 0.483, 0.468; on turn 1 0.719, 0.709, 0.695 (a coin toss: 0.693). 0.8 from here on; the 0.8 network is round 1's.
- **Round 2** (24,000 games): 57.5% ±4.5 against round 1's. **In Showdown against v1.0, 1 s a move, sets hidden, fresh teams, sides swapped: 96-64 (60.0% [52.3, 67.3])**, 2,648
  decisions, no fallback, 0.87 s a decision against v1.0's 0.95. People-only network before self-play: 32-40.
- v1.0 on the ladder: from 1000 to 1714 in its first 61 games (54 won), no missed decision.
- **Sleep in the guesses**: equal guesses are merged, and the comparison left out how long a sleep still lasts, so the length drawn since 2f5ff905d was lost once every set was known.
  Kept apart now: with a Pokémon one turn asleep and all sets known, two guesses instead of one (win chance 0.960, was 0.997).
- **Round 3** (24,000 games): 54.0% ±4.5 against round 2's; 96.5% ±1.9 against the people model. **Round 4** (24,000): 51.5% ±4.8 against round 3's, 97.0% ±1.6 against the people
  model. The rounds add less each time: 61.5, 57.5, 54.0, 51.5.
- **v1.1**, round 4's network, chosen before the match: in Showdown against v1.0, **2 s a move, three games at once, 200 fresh games, sides swapped, sets hidden: 119-81 (59.5% [52.6, 66.1])**.
  3,216 decisions, no fallback, 1.75 s a decision (v1.0: 1.91), slowest 2.02 s (2.08).
- v1.0 on the ladder at 04:05 UTC Dec 25: 78 won of 91, 1733. Against those under 1300 16 of 16, 1300 to 1500 41 of 47, 1500 to 1700 21 of 28.
- The program as built for v1.1 (the networks in `data/`, nothing set from outside), another 30 games the same way: 21-9 against v1.0, 444 decisions, no fallback, slowest 2.07 s, 103 MB of memory
  a process at most. The harness's tests with it: 18 of 18.

## Dec 25: towards v1.2
- **Damage estimates** (`src/facts.rs`), checked against the simulator by `bin/dmgcheck` on this format's own teams (6,000 random games, 1.2 million hits), as this pool has far more moves and abilities than Reg M-D.
  Salamence 1.1's four (Final Gambit, Supreme Overlord, Freeze-Dry on Water, Friend Guard), and new ones: Toxic Boost doubles (Champions), Farfetch'd's and Sirfetch'd's Leek
  (always a critical hit with Leaf Blade, Slash and the like, half the time with the rest), Weather Ball with an item for the weather's type and under Mega Sol, Aura Wheel's type when Hangry, Aura Guard, Punk Rock's
  user hit by sound, a target after its own Glaive Rush, Marvel Scale, Flare Boost, Defeatist, critical hits past stat changes, and the level term rounded down (up to 4% too much). Mean error 0.0205 to **0.0126** of the target's
  HP. Most of what is left is the check's own doing (it never rolls a critical hit, Protean before its change, Analytic counted as last).
- **People's network trained again** with these numbers: held-out log loss 1.511 against 1.509 for the old one on the same new numbers: the old one stays.
- **v1.1's network on people's games it never saw** (372 ladder games): win chance log loss 0.576, as good as the network trained on people's games (0.576), though it learned from self-play alone; on turn 1 0.683
  (a coin toss: 0.693). Dealt teams say little about who wins. Late in games it is too sure: 93% said, 83% won; 8% said, 14% won.
- **Does thinking longer still help?** Round 4's network against itself, sets open: 0.4 s a turn against 0.1 s 61.3% ±3.6 (600 games), 1.6 s against 0.4 s 56.0% ±6.1 (200). Yes, unlike in Reg M-D, where Salamence
  gained nothing past half a second: there is more to look at with six a side. With hidden sets the 2 s are shared by up to eight guesses.
- **A larger network** (`big:128:3:4`, 659,000 parameters, 1.6 times the time a turn), from scratch on rounds 1 to 4, 5,000 steps in 53 minutes. Held-out win chance log loss 0.433, 0.430, 0.412, 0.428 on rounds 1 to 4 (the
  smaller one's last: 0.441, 0.437, 0.417, 0.435), policy alike. Against round 4's at 0.25 s a turn each: 51.0% ±3.2 (800 games): no better yet at equal time. The next rounds are played with it, as self-play goes by
  search steps, not by time, and it has room to learn more; it is checked against v1.1's network at equal time after each.
- v1.0's ladder record when v1.1 took over (07:34 UTC): 119-21, last rating 1827, highest 1862.
- Dec 25, **the owner's goal: 2700 on random battles' ladder.** What stands in the way besides strength (the integrator's count from Showdown's public lists, 09:12 UTC): first place on this ladder is 1828 and Ditto, at about
  1860, already above it; its opponents average 1471, the best 1702. Holding 2700 against a pool of 1700 takes about 99.7% wins by the Elo formula. Ditto won 85% so far (131-23), so the aim in practice is as strong as possible:
  win rate at equal time against the version before, and fewer of the losses to people. Four of the 12 losses saved from v1.0 were read turn by turn: close games, no mistake in common.
- **Rounds 5 and 6 with the larger network** (24,000 games each), against round 4's, sets open, 0.25 s a turn each: 54.0% ±4.6 and 51.5% ±4.2 (400 games each). Together a small lead that does not show; more
  self-play alone adds next to nothing now. Round 7 was stopped for the settings below.
- **Where the time goes** (one thread, 0.25 s a turn): with round 4's network about half on the network and its facts, a quarter on the simulator, a tenth on the menus, the rest on solving; with the larger one the
  network takes 70%. Both are already written for the processor, so the next gain is sought in what the search looks at: menu sizes, share of exploring steps, samples of a turn's chance. These came from Salamence
  and were not tuned for six a side.
- **Settings of the search**, one at a time against the defaults, round 4's network, sets open, 0.25 s a turn, 400 games each: choices looked at inside the tree (6) 4 50.2%, 8 52.0%; exploring steps (0.5)
  0.25 49.8%, 0.75 48.5%; samples of a turn's chance (1) 0.5 50.5%, 2 53.0%; choices at the root (24 and 16) 12 and 8 48.2%, 40 and 28 49.2%. All within ±4.1 to 4.8: nothing shows. The best of them, twice the samples,
  is being played again on new teams, since the best of eight is likely lucky. **The larger network at 1 s a turn** (round 6's against round 4's): 50.3% ±5.1 (300 games). Dropped.
- **Eight of v1.1's losses read turn by turn**: again close games. In three a second Protect in a row failed (one in three works), each time in a position already going wrong.
- **Several cores** (`threads`; `go ... threads N`): the guesses at the hidden sets are trees of their own, so they grow side by side; with fewer guesses than cores several trees grow from one guess and pool what
  they find at its root. On four free cores 89,000 outcomes in 1.5 s against 26,000 on one (3.4 times), 30 MB of memory; on an overloaded machine as many as on one. On one core it plays exactly as before. Four times the
  time was worth 56% to 61% with sets open. A match of four cores against one follows when the machine is free; and how many guesses are best (4, 8, 16).
- The ladder's machine has 4 cores, shared by all our engines (load 1.5 to 3 as a rule), so four a game is out and two is the candidate. With two busy loops beside it on 4 cores, 2 s a move: 62,800 outcomes on two
  cores against 36,000 on one (1.75 times), 63,500 on four; slowest move 2.02 s in all three. What twice the search is worth is being measured over 1,000 games.

## Dec 25 (evening): playing against people, for the next version (all of it Random Doubles)
All arena scores: 32 search steps a turn unless said, sets open, against `hum`, an opponent that draws its choices from people's habits; "luck out" is `$LUCK`'s corrected score.
- **People's habits inside the tree** (`habit=1`, with the belief starting at 0.7 person and `cap` 0.95): 91.6% ±1.1 against 88.4% ±1.4 for v1.1's settings, luck out, 1,200 games each, **+3.2 ±1.6**. Ditto
  predicted with a network trained on one half of the replays and the opponent played from one trained on the other half. With 128 steps 93.0% against 91.0% (+2.0 ±1.7, 800 games each).
- The same belief settings without the habits: +0.9 ±1.7. The favourite's view of outcomes (`edge`, `keep`, `fade`), alone at the root or at every leaf: +0.6 and +0.5 ±1.6; on top of the habits -0.5 at 32 steps, +1.0 at
  128. Nothing that shows.
- Four times the search: about +3. Knowing every reply in advance: 97.8% ±1.1, the ceiling for prediction.
- **Ratings don't help the people network**: given both players' ratings it names choices no better on 640 held-out games (+0.004 ±0.007 log loss; players above 1500 +0.012 ±0.011, worse).
- **A leak found**: `ingest_random.js` gives a `rating` that mostly lacks the loser's, so a missing one tells who lost. `tools/rated.js` takes both from the log's player lines. Reported to the Dragonite session.
- Not done: play against other engines with these settings, sets hidden, equal time, a match against v1.1 in Showdown. No version comes of this before that.
- **What trusting people costs against engines** (32 steps, luck out; person 1,200 games, Ditto with v1.1's settings 1,000 games): v1.1's settings 88.4% and 50%; `habit=1` with v1.1's belief 89.2% and
  52.1%; belief from 0.5/0.15/0.15/0.2 with `cap` 0.85 90.6% and 47.3%; from 0.7/0.1/0.1/0.1 with `cap` 0.95 91.6% and 46.0% (all ±1.2 and ±2.3).
- **Rule for 1.2, set before its Showdown matches**: the last of these, since the ladder's opponents are people. It has to score more than v1.1 against the human-like player in Showdown with sets hidden
  ($DITTO_PERSON, 800 games each, 0.5 s a move). 200 games against v1.1 at 2 s a move are played too, and a small loss there is expected. (A first rule asked for no significant loss to v1.1; it was changed when the arena showed
  the trade above, before any Showdown game.)
- **The owner, late on Dec 25**: two engines under Ditto, random doubles and random singles (the main [Gen 9] Random Battle ladder), developed side by side; 1.2 for doubles is finished first.
- **1.2's first Showdown matches** (sets hidden, 0.5 s a move, 800 games each on the same teams, against the human-like player): 1.2 744-56 (93.0% ±1.8), v1.1 742-58 (92.8% ±1.8); game by game **+0.25 ±2.5**.
  Both within noise of each other: the arena's +3.2 with sets open does not show here. The rule asked only for a higher score, which two games more would meet and which proves nothing, so it is made stricter: 1,600
  more games each (seed 7003), and 1.2 ships only if the difference over all 2,400 is clearly above zero (its 95% interval).
- **1.2 against v1.1 in Showdown**, 2 s a move, three games at once, sets hidden, 200 games: **83-117 (41.5% ±6.8)**, a clear loss, larger than the arena's 46.0%. 2 fallbacks in 3,322 decisions (v1.1: none; cause not looked
  at), slowest move 2.02 s. So far this candidate has a proven cost against engines and no proven gain against the human-like player; the 1,600 further games each decide.
- **Dec 26: 1.2 is dropped.** The deciding 1,600 more games each against the human-like player (0.5 s, sets hidden, seed 7003), with the first 800: the 1.2 candidate 2,225 of 2,400, v1.1 2,205; difference by pairs of games
  **+0.83 ±1.47 points**. The rule set before these games asked for an interval clearly above zero. It is not, and the candidate lost to v1.1 83-117. v1.1 stays the version in play; the number 1.2 is still free.
  What this says: the gain seen in our own arena with sets open (+3.2 ±1.6) did not show with sets hidden in Showdown; a player that wins 92% leaves little room to measure one. Next measures of doubles need a stronger human-like
  opponent, or real ladder games.
- **Dec 26: why there were fallbacks.** Reproduced with the test opponent and taken down to the position: a Kangaskhan with Fake Out and Last Resort. Champions lets Last Resort be chosen only once every other move was used since coming
  in; our simulator knows the rule, but the state it is given does not say which moves were used. So its user had no move at all, planned as if so, and was sent "move 1", which Showdown refuses. Mended in `src/table.rs`: for our side
  from the request's own list, for theirs from the PP spent. On both saved positions the old program answers "move 1", the new one Last Resort. That was the cause of both cases traced; whether it is the only one is checked by the count of
  fallbacks in the next matches. It is rare (v1.1: 3 in 32,700 decisions) and costs next to nothing in strength. For the engine's own state builder: reported to the Dragonite session.
- **Is twice the thinking worth anything with hidden sets?** Played in a session of its own (four free cores, two games at once, load below 4), in Showdown: today's Ditto (v1.1's settings, with the Last Resort mend) at 1 s a move against v1.1
  at 0.5 s, 1,200 games: **638-562, 53.2% [50.3, 56.0]**. By the rule set before (the whole interval above 50%) it passes, by 0.3 points: the gain is real but small, a few points at most. Fallbacks: none in 20,214 decisions
  with the mend, 1 in 20,454 for v1.1 (again "move 1" for a Pokemon that could only choose move 2). Next, there: two cores against one at 2 s a move, 400 games. That is too few to show a gain of three points by itself; it checks the times
  and that nothing breaks.
- **Two cores against one, 2 s a move, sets hidden**, 400 games in Showdown, today's Ditto with two threads against v1.1: **199-201, 49.8% [44.9, 54.6]**. No gain shown, and one below 4.6 points would not have been. Slowest move 2.03 s. So nothing speaks for asking for a second core.
  One fallback in 6,681 decisions, not covered by the Last Resort mend: "move 1 1" for a Pokemon whose only move takes no target; the position was not kept. Next, there: 4 and 16 guesses against 8 at 1 s.
- **4 and 16 guesses against 8**, 1 s a move, sets hidden, 600 games each in Showdown: 4 guesses 295-305, 49.2% [45.2, 53.2]; 16 guesses 313-287, 52.2% [48.2, 56.1]. Neither passes the rule set before (the whole interval above 50%), so 8 stays; the confirming games were not played.
  No fallback in 40,505 decisions. Five answers of the 4-guess player (and one, "move 3 2", among them) gave a target to a move that takes none and were corrected by the harness; not traced.
- **Dec 26: the fallback "move 1 1" traced** (by the second session; 39 staged positions) **and mended.** A Choice item's user, locked into a move that is then disabled (Disable, Cursed Body), can only use Struggle, which the request lists as "move 1". In random formats the harness does not know our own item, so the lock was
  guessed from the last move, and forgotten once that was Struggle: the answer was then a move not offered. v1.1 has it too. Also found: Struggle's bare "move 1" was taken for Last Resort being allowed when that is the first move. Now both are read from what the request offers (`offered`, `locked` in `src/table.rs`);
  `tests/offered.rs` has the cases, all but one fail on the code before. The 39 positions: 0 legal answers before, 39 after. (A first move without a target, Earthquake, is written "move 1" as well: after Struggle the disabled move is taken as the lock.) No harm in 200 games in Showdown at 0.3 s against the code before (without the Earthquake case): 111-89, 55.5% [48.6, 62.2], no fallback, corrected answer or crash on either side; but its side never used Struggle there, so that the mend works rests on the positions and the tests.
- **Dec 27, the owner: new versions go on the ladder as they pass their tests**, singles and doubles, without asking each time.
- **1.2, a pure repair** (v1.1 with the Last Resort and Struggle mends, b5bc333fc, same settings): 400 games against v1.1 in Showdown, sets hidden, 1 s a move. Rule set before: it ships if it scores at least 47%, its 95% interval is not wholly below 50%, it has no fallback, refused choice, error or crash, and no move over 1.2 s.
- **Dec 27: v1.1's ladder games against its own win estimates** (`ladder/random-doubles-values.txt` on main: 423 games, 355-68, 5,490 choices). The estimates are honest, a little low between (0-9% won 7%, 90-100% won 98%; 40s 78%, 60s 85%). By the opponent's rating: 1300s 95%, 1400s 88%, 1500s 84%, 1600s 88%, **1700 and above 50% ±17** (32 games).
- **One opponent makes a quarter of the losses**: another developer's bot, 18-17 against it (all others 337-51). It went 11-3 for us on Dec 25 and 7-14 from the morning of Dec 26, so it was probably made stronger in between (or it is luck: 14 and 21 games). Our belief takes it for an engine, rightly. In the later games we lost the first Pokemon in
  15 of 21 (5 of 14 before). The first opponent we know of that is as strong as v1.1. Next: with `lab` and a long search on those positions, whether our choices or our judgement of positions lose to it.
- **The rival bot, looked into** (`lab`, 2 s a position with v1.1's settings, all 35 public replays, 915 positions). It does not choose better than we would: its real choices are worth 1.1 ±0.8 points a turn less than our search's in its place (later 21 games; judged by our own network against the reply really made), ours 0.3 ±0.7 less than a fresh search's.
  Luck after the choices: +0.5 ±1.0 a turn for us. But in those 21 games our network said 50 to 55% for us at every stage and 33% were won: 17 to 19 points too high, ±16 to 20. So if there is something, it is the network's judgement of positions in these games and not the choice of moves; with 21 games it may as well be chance. More games
  with it come by themselves; to be looked at again when there are 60 or so. (Before Dec 26 the same count was 16 to 23 points too low.) A judge that shares our network's blind spots cannot see them in the rival's choices either.
- **Dec 27: that match, and what was wrong with it.** b5bc333fc against v1.1, 400 games: **188-212, 47.0% [42.2, 51.9]**, no fault in 6,637 decisions, slowest 1,029 ms. On the letter of the rule it ships; it was not shipped, because a repair that rare should not cost a point. The cause: b5bc333fc was no pure repair. It still carried the
  corrected damage estimates of Dec 25 (`src/facts.rs`), which are part of what the network is shown, and v1.1's network was trained on the old ones. With the same seed and 300 steps b5bc333fc chose otherwise than v1.1 in 70 of 157 positions. Whether that costs strength is not proven (the interval holds 50%), but nothing showed that it helps.
- **1.2 is now v1.1's damage estimates with the two mends only.** Same seed, same steps: word for word the same output as v1.1 (moves, chances, values) in 157 of 157 positions from replays and 253 of 253 from games in the simulator with Showdown's lists of choices. Same speed. `tests/offered.rs` 5 of 5. So its strength is v1.1's except where v1.1 had no legal
  answer. That proof takes the place of the score in the rule; what is left to play is a run for faults, 200 games.
  The better damage estimates are in aea586db0 and come back only together with a network trained on them.
- **To be read with care because of this**: every match of Dec 25 and 26 between "today's Ditto" and v1.1 had the new estimates on one side only: habits and 1.2's first form (83-117; +0.83 ±1.47 against the human-like player), twice the thinking (53.2%), two cores (49.8%). If the estimates cost something, all of these were judged too low. The matches of today's Ditto
  against itself (4 and 16 guesses) are not touched.
- **Dec 27: 1.2 has passed.** 1c38369dd against v1.1, for faults only (1 s a move, sets hidden, 200 games, seed 7702): 3,350 decisions, no fallback, refused or corrected choice, error or crash, slowest move 1,014 ms; the 39 staged positions 39 of 39 legal. Score 103-97, 51.5% [44.6, 58.3], which decided nothing. Struggle came up twice and Last
  Resort three times on its side, without a fault. It is the version in play from here; a repair, no stronger than v1.1 otherwise.
- **Dec 27: round 5 with a deeper teacher: not passed.** (Helper session; program 1c38369dd.) 32,000 games of `data/net.bin` at 400 steps on 30% of the decisions, 606,000 records; trained on from `data/net.bin` on these games alone, `--td 0.8`. Held out (win chance, policy): 0.4396, 1.4313 before; 0.4327, 1.3914 after (`n2`: lr 5e-4, 1,000 steps; at 2e-3 it overfits after 250).
  Arena, sets open, 0.25 s a turn, against `data/net.bin`: **52.9% ±3.2** (800 games, [49.7, 56.0]). The rule asked for the whole interval above 50%, so no Showdown match and no added games. Two more training runs than planned were made after the first overfit, before any arena game; the choice went by held-out loss only.
- **Next, round 6** (rule set before): `n2` plays itself with the corrected damage estimates of aea586db0, about as many games, at 400 steps on 60% of the decisions; trained on from `n2` on those games. The estimates are part of the program, so the arena cannot hold both sides: judged in Showdown against 1.2, sets hidden, 0.5 s a move, 1,000 games; a new version only if the whole 95% interval is above 50% and there is no fault.
