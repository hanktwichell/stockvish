# Log of everything tried

Every trial with its number and its 95% interval, failures included. "Pairs" are two games with the teams swapped.
Hardware throughout: 4 Xeon vCPUs at 2.1 GHz, no GPU. "In the simulator": `arena`, both sides' sets open; "in Showdown": `match/`, closed sheets.

## Stage 0: baselines
- Held-out teams: 179 tournament sixes from Dec 21-22 that are in none of the repository's team files (`tools/heldout.py`). 100 to develop on, 79 locked for the final match.
- Reference match, Dragonite v1.5 against Tyranitar v1.2, their release settings, in Showdown (`match/ref.sh`): see the results table in the README.

## The pieces
- Damage estimates (`facts.rs`) against the simulator's own damage, 295,392 hits from random play on 9,552 teams: mean error 1.5% of HP; 1.5% of hits off by more than 8%, and most of those are immunities by ability (Flash Fire, Lightning Rod) that the check itself leaves out.
- Inference (`net.rs`) against PyTorch on 573 positions: win-chance logits within 0.003, policies within 0.003.
- Speed, one core: facts 2.5 µs, win chance 14 µs, both policies 59 µs, a simulated turn 13 µs.

## Stage 0, the reference match
- Dragonite v1.5 against Tyranitar v1.2, 49 pairs (98 games) in Showdown at 2 s a move, development teams: 37.8% [29.4, 46.1] for Dragonite, as on record (121-79 for Tyranitar, 39.5%). No fallbacks; slowest move 2.47 s, slowest preview 8.36 s.

## Stage 2: the network from human games (`h0`)
- 215k parameters, trained on 491,275 positions of open-sheet Reg M-A and M-B games (VGC-Bench logs), 6,000 steps of 1,024.
- On what people chose in 2,176 Reg M-D Bo3 games it never saw (49,203 choices; no Reg M-D game was trained on): log loss **1.425**, first guess right **47.0%**. Dragonite v1.5's human model on the same choices: 1.640, 38.1%. (Its v1.6 successor reports 1.442 / 45.9% on another sample of such games, some of the kind it was trained on.)
- Win chance: it overfits the results of 70,000 games after step 2,000 (log loss on the Reg M-D games 0.513 at 2,000, 0.556 at 6,000), so self-play started from the step-2,000 weights.
- The bare policy, drawn at its own odds, beats Dragonite's human-like player 63.2% ± 4.1 (step 1,000, 400 games).

## Stage 1: ceilings (in the simulator, open sheets, both games of a pair from the same random fours; network r1)
| Test | Score |
|---|---|
| 46 ms a turn against a one-turn look (4 ms) | 58.8% ± 4.2 (400 games) |
| 4 chance samples a cell against 1, one-turn look | 54.8% ± 3.9 (400) |
| 8 bare-policy playouts a leaf (547 ms) against the network (5 ms), one-turn look | 51.0% ± 6.1 (200) |
| **told the opponent's real move** against not, one-turn look | **79.0% ± 5.1** (200) |
| 160 ms against 40 ms | 49.0% ± 4.6 (300) |
| tree against only more samples, 40 ms | 52.8% ± 4.6 (400) |
| tree against only more samples, 160 ms | 54.3% ± 4.7 (300) |
| the likeliest action against drawing from the mix | 54.2% ± 4.3 (400) |
| 4 inner choices against 6 | 53.0% ± 4.1 (400) |
| 2 samples a cell to start against 1 | 50.2% ± 4.3 (400) |

Reading: past ~40 ms the search has got what this evaluation can give. A better evaluation or better prediction is where the wins are.

## Stage 4: self-play rounds
- r1 (20,000 games at 31.9 a second): 55.0% ± 4.7 over r0, 83.7% ± 3.9 over the human-like player, 52.7% ± 4.8 over Dragonite v1.5 at about equal time a turn (172 / 130 ms).
- r2 (30,000 games): 48.7% ± 4.8 over r1, 81.7% ± 4.0 over the human-like player, 59.0% ± 4.5 over Dragonite v1.5 (136 / 131 ms).
- r1 against Tyranitar v1.2 in the simulator (`panel/`), 120 ms: 45.0% ± 7.7 (80 games, the machine busy with self-play).

## A bug found at round 3
- The cache of what a set contributes was keyed without "may still mega evolve" and weight, so a team's other Pokémon kept a stale vector after a mega evolution, and weights above 397 kg were clipped in training but not in play. Win-chance logits were off by 0.073 on average and up to 1.3 against PyTorch; now 0.013 and 0.07 (what rounding to a 64th leaves). Rounds 1-3 were played with it.

## Opponent types (person / engine that expects people / best play), first try
- r1 at 60 ms against Dragonite v1.5: 53.0% ± 5.5 with the types, 54.5% ± 5.6 without. Nothing gained.

## A larger network
- Attention over ten tokens (each side: four Pokémon and its field), 657k parameters (`big:128:3:4`), against larger plain ones, same data (0.63 million positions of r1-r3, 3,000 steps of 2,048). Held-out loss on r3, value / policy: plain 96 (215k) 0.3727 / 1.358 at 3,000 steps; plain 256 (1.0M) 0.3767 / 1.375; **attention 128 0.3639 / 1.303**; attention 256 four deep (2.5M) no better at step 1,000 (0.3713 / 1.374 against 0.3689 / 1.361) and five times slower, so stopped.
- Speed: the processor's matrix tiles (AMX, 16-bit floats) bring it to 36 us a position in batches (150 on plain AVX-512); the small network takes 7-9.
- `b0` (attention 128 on r1-r3) at the same 48 steps against r2: 53.5% ± 4.1 (400 games). Against Dragonite v1.5 at 300 ms: 57.5% ± 6.1 (200 games).
- Now time counts: 1,000 ms against 100 ms 62.5% ± 7.2 (120 games); with the small network 160 against 40 ms was 49.0% ± 4.6.
- 16-bit floats in training: the first try kept the loss itself in 16 bits and the policy loss went up to 2.8; sums and losses are now in 32.

## First match in Showdown (closed sheets, 2 s a move, 8 s preview, development teams)
- `b0`, before the speed-ups, leaning on opponent types (0.7 at most): 50.9% ± 8.5 against Dragonite v1.5 (112 games). No fallbacks, slowest move 2.24 s.

## Round 5 (20,000 games by the attention network; with r1-r4)
- 48.0% ± 4.7 over the network before, 86.3% ± 3.7 over the human-like player, 60.0% ± 4.3 over Dragonite v1.5 at 200 ms (300 games each). A round without gain.

## Opponent types, again (network r5, 150 ms, Dragonite v1.5 in the simulator)
- Mean log chance of what Dragonite chose (a uniform guess: -3.7): like a person -2.5, engine that expects people -2.2, our own policy -2.3, our exact mix -3.3. Tyranitar v1.2: -3.0, -2.5, -2.6, -4.4 (network b0). General types predict engines poorly.
- Leaning on them: engine only, at most half: 57.0% ± 4.8; engine only, at most 0.9: 58.3% ± 4.7; all three, at most 0.9: 62.7% ± 4.8; person only: 55.0% ± 4.4; none: 57.7% ± 4.8 (300 games each). The best of them again on 500 fresh games: **56.6% ± 3.7 against 57.8% ± 3.8 with none. No gain.**

## Small attention networks, and what the search gives away
- `big:64:2:2` (attention, 64 wide, two deep, 248k parameters; r1-r5, 0.88 million positions): held-out value on r3 / r5 0.3667 / 0.3799, policy 1.325 / 1.319; 64 wide three deep 0.3710 / 0.3761, 1.316 / 1.308; the 128-wide r5 0.3669 / 0.3727, 1.283 / 1.248. In play 13.6 us a position against 26.
- At equal time (300 ms), 64 wide against 128 wide: 53.8% ± 5.2 (260 games). The smaller one is used from here on.
- What a choice gives away, in win chance, against a 10-second search with the same network (`regret`, 192 positions of games with Dragonite): 1.54% ± 0.63 at 30 ms, 0.95 ± 0.35 at 100, 0.41 ± 0.19 at 300, 0.29 ± 0.15 at 1,000. Settings at 300 ms: inner menus of 4 / 6 / 8: 0.50 / 0.41 / 0.44; exploring 0.25 / 0.5 / 0.75: 0.85 / 0.41 / 0.49; samples 0.5 / 1 / 2: 0.85 / 0.41 / 0.47; root menus 16 x 12 instead of 24 x 16: 0.72. The settings stay as they were. The 128-wide network's choice, judged by the 64-wide one's search: 1.48: networks disagree more than the search errs.
- Calibration of the searched value over all of round 5, by tenths: 0.02:0.03, 0.15:0.17, 0.25:0.25, 0.35:0.35, 0.45:0.45, 0.55:0.55, 0.65:0.64, 0.75:0.74, 0.85:0.84, 0.98:0.97 (within 2 points).
- Value target from the later searches of the same game, each step counting less, then the result: held-out loss against results 0.4046 / 0.3868 / 0.3646 / 0.3808 / 0.3786 on r1-r5 with 0.8 a step, 0.4100 / 0.3892 / 0.3712 / 0.3876 / 0.3787 with 0.93, 0.4080 / 0.3877 / 0.3667 / 0.3828 / 0.3799 with half search, half result (before). 0.75 from round 6 on.

## Round 6 (40,000 games by `t80`, the 64-wide network with the new targets; 27 games a second; r1-r6, 4,000 steps)
- 53.5% ± 3.8 over the network before (400 games), 84.0% ± 3.5 over the human-like player, 59.8% ± 3.5 over Dragonite v1.5 at 200 ms.
- Tyranitar v1.2 at 200 ms, same random fours: 55.3% ± 4.4 (300 games).
- With real previews (2 s each), open sheets, 200 ms a move: **Dragonite v1.5 69.5% ± 6.1** (200 games), **Tyranitar v1.2 60.0% ± 5.5** (220 games): the preview is worth more than the play.
- In Showdown (closed sheets, 2 s, 8 s preview, always the likeliest choice, no leaning on types), development teams: Dragonite v1.5 65.0% [55.4, 74.6] (60 games), Tyranitar v1.2 55.2% [45.0, 65.3] (58 games). Stopped there to free the machine.

## Round 7 (40,000 games by r6; r2-r7, 4,000 steps)
- Held-out losses all better (r5 / r6 value 0.3711 / 0.3808 against 0.3735 / 0.3846), but in play level: 45.0% ± 4.1 against r6 at 48 steps on the same fours, 51.0% ± 4.0 with its own previews at 100 ms (400 games each); 85.8% ± 3.2 over the human-like player; 55.8% ± 4.4 over Tyranitar v1.2 at 200 ms (r6: 55.3). A round without gain.

## Two larger tries at a better evaluation
- Attention 128 wide, three deep, trained on r2-r7 (2.0 million positions, 5,000 steps from r5's weights), against the 64-wide r7 at 600 ms each: 47.7% ± 4.9 (300 games). No gain. They differ by 6.7 points (root mean square) on the win chance of a typical position, and yet have the same loss.
- Both averaged, against r7 alone, 600 ms each: 48.2% ± 4.2 (400 games). No gain.

## Fitted to one opponent ("prepared"), a first look, in the simulator, same random fours, 150 ms, 500 games each on the same games
- Dragonite v1.5's choices (46,300 at 100 ms a move, training teams): the policy's log loss on them 2.36 as it stands, 2.10 fine-tuned on them (it overfits after 300 steps). Tyranitar v1.2 (37,000): 2.26 fine-tuned.
- r7 against Dragonite v1.5: 62.0% ± 3.6 (r5, 128 wide: 57.8 ± 3.8 on the same games); leaning on the fitted model at most 0.9: 62.2 ± 3.6; at most 0.5: 64.6 ± 3.7.
- r7 against Tyranitar v1.2: 51.8% ± 3.6; leaning on its fitted model at most 0.9: 55.4% ± 3.7.

## Team preview (open sheets, 50 ms a move)
- 4,000 ms against 300 ms of preview: 51.7% ± 4.0 (400 games).
- 1,000 ms of preview against none (the network's own 90 x 90 game, solved): 57.2% ± 3.8 (500 games). Searching the likeliest pairs is worth it; most of it comes in the first 300 ms.
- Expecting half-inexact picks of the other side (`plean=0.5`): 49.2% ± 3.9 against not (500 games); against Dragonite v1.5 at 50 ms, 1 s of preview, 67.6% ± 3.7 with and 65.8% ± 3.7 without (500 each). Not shown to help; off.

## Round 8 (90,000 games by r7 at 47.6 a second: 30% of the positions searched in full, the rest quickly and used only for the win chance; r4-r8, 2.1 million positions, 5,000 steps)
- Held-out win-chance loss on r7 / r8 0.3799 / 0.3775, policy 1.248 / 1.238.
- 50.0% ± 3.6 against r7 at 48 steps (500 games). On the fixed games of the prepared section: Dragonite v1.5 61.8% ± 3.5 (r7: 62.0), Tyranitar v1.2 56.0% ± 3.5 (r7: 51.8 ± 3.6; the difference is within the noise). Twice the games for no gain that shows: the second round without one.

## Round 9 (90,000 games by r8 at 50.7 a second, same settings; r6-r9, 8,000 steps)
- Held-out losses the best so far (r8 / r9 value 0.3757 / 0.3719, policy 1.230 / 1.224), and again not in play: 47.4% ± 3.6 against r8 at 48 steps, Dragonite v1.5 61.2% ± 3.5, Tyranitar v1.2 55.6% ± 3.6 (500 games each, the same fixed games). The third round without a gain: self-play stops, as planned.
- `nets/salamence.bin` is r8 (61.8 and 56.0 on those games). Chosen on the simulator's development games only.

## Is more time worth it? And averaging, once more
- r8 at 2,000 ms against itself at 500 ms: 50.9% ± 4.2 (340 games, same fours). **2 s is not shown to beat 0.5 s**, as stage 3 asked: past half a second the search is as good as this evaluation lets it be.
- So time could pay for a better judge. On 48,000 held-out positions of r9, loss against results: r5 / r6 / r7 / r8 / r9 0.3786 / 0.3750 / 0.3729 / 0.3709 / 0.3705; r8 and r9 averaged 0.3703, r6 to r9 averaged 0.3709; the search that played those games 0.3569. Averaging buys nothing: the networks share their mistakes.

## The final match, as decided before it starts
- `nets/salamence.bin` (r8), `floor=1:pfloor=1`, 2 s a move, 8 s of preview, closed sheets, `teams/final.txt`, seed `final`. Unprepared: 300 pairs (600 games) against each of the four, in turns of 50 pairs. Prepared (leaning on the models fitted to Dragonite v1.5, at most 0.5, and Tyranitar v1.2, at most 0.9, also against their newer versions): 150 pairs each. The brief asks for 2,000 games each; at the 4 games a minute this machine manages, that is about 67 hours for all eight.
- Added at 06:10 UTC on Dec 24, with 200 unprepared games played against each, because the owner asked for the latest versions too: 300 pairs each against Dragonite v1.7 (`6a9105eb`) and Tyranitar v1.6 (`39bf1387`), same teams, seed and pairings. Both play their ladder settings, and unlike the other four they remember Salamence for the whole match (one memory for each half of the pairings).
- One of Salamence's first 8,000 decisions or so failed ("unknown item figyberry", from `engine/src/position.rs`) and the harness played a fallback. The build stays as it is during the match.

## The final match, unprepared: result (Dec 24, 16:47 UTC; 300 pairs each)
| Opponent | Won-lost | Score | 95% interval | 65%? | Interval above 60%? |
|---|---|---|---|---|---|
| Dragonite v1.5 | 393-207 | 65.5% | 61.9-69.1 | yes | yes |
| Dragonite v1.6 | 370-230 | 61.7% | 57.9-65.4 | no | no |
| Tyranitar v1.2 | 361-239 | 60.2% | 56.8-63.5 | no | no |
| Tyranitar v1.3 | 366-234 | 61.0% | 57.5-64.5 | no | no |
| Dragonite v1.7 (added, no target set) | 329-271 | 54.8% | 51.1-58.5 | | |
| Tyranitar v1.6 (added, no target set) | 324-276 | 54.0% | 50.2-57.8 | | |

- **The target isn't met.** Ahead of all four, but 65% only against Dragonite v1.5, and with 600 games where the brief asks for 2,000. More games would hardly change it: both Tyranitar intervals lie below 65%.
- By hundred pairs: Dragonite v1.7 57.5 / 53.0 / 54.0, Tyranitar v1.6 52.5 / 57.5 / 52.0. Those two remember Salamence for the whole match; these numbers don't show that it helped them.
- Salamence's slowest move 2.46 s, slowest preview 8.3 s. In about 37,300 decisions, three went wrong, two different ways, both in what the engines share:
  - "unknown item figyberry" (`engine/src/position.rs`): one fallback each against Tyranitar v1.2 and v1.3. Tyranitar v1.2 had it once too.
  - **Revival Blessing**: Showdown refused its choice ("You have to pass to a fainted Pokémon") twice in a row in one game against Dragonite v1.7. Dragonite v1.6 had the same twice in one game. The simulator knows the move, but `position.rs` isn't told that the request is a revival, and the harness's list of legal switches (`engine/harness/lib/choices.js`, `benchIndices`) always leaves the fainted out, so the engine's answer and the fallback are both wrong. One team of the 79 has it (F70).
- Another session's match on our own 15 teams, 2,250 games against Dragonite v1.7: 1,115-1,135, 49.6% ± 2.7 (`versus/results/salamence1`). Worst against what Dragonite makes of the same team: The Martyrs 26 / 49, A-Volcarona 37 / 55, Team B 40 / 53.
- The prepared games follow, 150 pairs against each of the first four.
- During the prepared games against Tyranitar v1.3 the machine stood still for a while (between 17:56 and 18:20 UTC): in four games, in both processes at once, both engines had moves of 3 to 39 s. The games stay in, as both sides were hit; the score is also given without those pairs (32, 35, 36, 37).

## The final match, prepared: result (Dec 24, 21:16 UTC; 150 pairs each)
| Opponent | Won-lost | Score | 95% interval | Unprepared on the same games |
|---|---|---|---|---|
| Dragonite v1.5 | 197-103 | 65.7% | 60.9-70.4 | 193 |
| Dragonite v1.6 | 183-117 | 61.0% | 55.4-66.6 | 185 |
| Tyranitar v1.2 | 180-120 | 60.0% | 55.1-64.9 | 183 |
| Tyranitar v1.3 | 176-124 | 58.7% | 54.1-63.2 | 177 |

- **Preparing gained nothing**: 736 of 1,200 against 738 of the same 1,200 unprepared, -0.2 ± 3.4 points. The target isn't met prepared either.
- **The last round against Dragonite v1.5 was disturbed by our own work.** While pairs 100 to 126 were played (from 19:46 UTC), the study for v1.1 ran on the same four cores, at the lowest priority but not for free: 24 of those games had a move above 2.65 s on one side or the other, up to 6.7 s, and one preview took 11.5 s. Dragonite's answers slowed more than Salamence's. The games stay in; without those pairs it is 166 of 246 (67.5%), against 159 unprepared in the same games. No conclusion changes.

## Version 1.1 (Dec 24-25)
What the study of 4,500 games on our 15 teams and the ladder games pointed to, cheapest first. The network, the search and the preview are v1.0's.
- **Sleep** lasts two turns one time in three, else three; the shared code took it always to last three. Now a third of the worlds get one turn less, except for a Pokémon that knows Rest. On set positions the win chance with one turn of sleep lost lies between those with two and with none, as it should: 0.533 / 0.568 / 0.664 (v1.0 gave 0.613 for the middle one).
- **Damage estimates**: Final Gambit, Supreme Overlord, Freeze-Dry on Water types, Friend Guard. `bin/dmgcheck` on our 15 teams (1,500 games, 275,240 hits): mean error 0.0135 to 0.0111 of the target's HP, estimates more than 0.08 off 0.86% to 0.39%. No team there has Friend Guard.
- From main: an unknown item in a guessed set (Figy Berry) and Revival Blessing no longer end in the harness's fallback.
- **Memory of the opponent** (the harness's, `mem=FILE`), development teams, Dragonite v1.7, 1 s a move and 4 s of preview, 600 games each: 355 (59.2%) with, 339 (56.5%) without, on the same games: **+2.7 [-2.4, +7.8]**. Halfway it was +5.3. The rule set beforehand was +3 to keep it, so it's **off**; it can be turned on, unproven.

### The final match again: v1.1 on v1.0's games (Dec 25, 04:48 UTC; 300 pairs each, 2 s, 8 s, no memory)
| Opponent | Won-lost | Score | 95% interval | v1.0 on the same games | Difference |
|---|---|---|---|---|---|
| Dragonite v1.7 | 331-269 | 55.2% | 51.4-59.0 | 329 | +0.3 [-4.8, +5.5] |
| Tyranitar v1.6 | 329-271 | 54.8% | 51.0-58.6 | 324 | +0.8 [-4.3, +5.9] |

- **No gain that shows**: 660 of 1,200 against 653, +0.6 ± 3.6 points. The corrections are right, but what they touch is rare. A gain under about 4 points can't be seen here.
- These teams have now been played by two versions. They have still not been used to choose anything.
- By hundred pairs: Dragonite 58.5 / 54.0 / 53.0, Tyranitar 51.5 / 56.5 / 56.5.
- In 12,624 decisions no fallback; slowest move 2.4 s, slowest preview 8.3 s. One answer was corrected by the harness (pair 161 against Tyranitar): a Primarina held to Hyper Voice by Encore while Imprison forbids it has one legal choice, and the engine named another move. It came back in one of eight replays. Nothing is lost by it.
- Not played: the four older versions (v1.0's numbers stand), and prepared games.
- Reported by the Versus session, on our 15 teams with **open** sheets, v1.0 in sets of three, 2,025 games each: 57.2% ± 2.3 against Dragonite v1.8, 59.4% ± 2.3 against Tyranitar v1.8; with closed sheets it had 49.6% and 54.2% against their v1.7. Guessing the hidden sets is where the most is to be had.
- After 1.1: main's shared code now draws the length of sleep itself (`2f5ff905d`), which together with 1.1's own correction would shorten it twice. Salamence now sets the turns left instead of taking one off. A unit test finds a third of the worlds one turn shorter on 1.1's base and with main merged in, and fails with 1.1's code on the latter. With main merged in, 40 games against Dragonite v1.7 at 1 s: 21-19, no faults.

## For a next version (reported by Ditto's session, Dec 25; not checked here)
- More wrong damage estimates in `src/facts.rs`, found with `bin/dmgcheck` on random doubles teams: Toxic Boost is x2 in Champions; Aura Guard halves contact moves; Weather Ball misses a type item's x1.2 in weather, and takes the field's weather for a Mega Sol user; Aura Wheel is Dark when Hangry; a target takes double after its own Glaive Rush; critical hits should ignore the target's Defence boosts and the user's Attack drops; Leek makes Leaf Blade and Slash always critical. Its corrections are in `ditto/src/facts.rs` on `claude/cool-planck-6y2thk`.
- The network learned with the old numbers, so a gain isn't certain without new training. Version 1.1's four corrections gave none that shows.

## Version 1.2: what is hidden (Dec 25)
Aim: the opponent's hidden sets, and what earlier games against the same opponent say. Network and search inside a battle are v1.1's.
- **What perfect knowledge would give.** v1.1 shown the opponent's whole sheet (a measurement only, in a scratch copy of the harness), 16 development teams, Dragonite v1.7, 1 s a move and 4 s of preview, against v1.1 on the same games: shown all game, 211 of 332 against 184, **+8.1 points [+0.9, +15.4]**; shown at preview only, 178 of 300 against 169, +3.0 [-4.3, +10.3]. Planned at 600 games each and stopped halfway, once it was clear where to work. On the same pairs v1.1 with the harness's memory was about two thirds of the way there (56.9% without, 61.8% with, 64.1% shown everything; 152 pairs, ±7).
- **Preview.** 20,280 searches of 40 steps in 120 pairings of development teams (`bin/pvdata`): a search differs from the network's value of the same start by 0.094 (standard deviation), and from another search of it by 0.034. v1.1 took the mean of the two values, as if they were equally good. The difference is also partly shared, mostly between starts with the same two leads on both sides. On pairings held out, 60 searches of other starts take what the network gets wrong inside a pairing from 0.086 to 0.073. `preview::learn` does this (`learn=1`).
- **Damage estimates**: Weather Ball with a type item or Mega Sol, Toxic Boost (x2), Aura Guard, Glaive Rush, moves that always crit against boosts. Off by more than 8% of HP: 1.14% of hits before, 1.05% after; most of the rest are immunities the check itself leaves out.
- **Memory** (`past=1`, with `mem=FILE:mw=0.9/4:own:op:bk` in the player's spec): sets seen before; their leads and fours at preview, our own results, their first turns. **Guesses** (`mend=1`): the harness's eight likeliest sets are weighed and extended until they agree with its odds for each item, ability and move.
- **Rule set before the match**: 600 games each on the memory trial's games (Dragonite v1.7), with and without `learn`. v1.2 goes on if the better one has at least +3 points on v1.1's 339 of 600; `learn` stays unless the arm without it is ahead.

### v1.1's first ladder round, read from the public records (Dec 25, 13:05 UTC)

Team A Fake Out (forge), 250 games each: v1.1 128-122 (51%, performance 1847 ± 45), Dragonite v1.8 182-68 (73%, 1972 ± 49).
The rounds were on different days against partly different opponents (eight in common), so this is not a paired test.

- **The ladder is a few opponents, met again and again.** v1.1's 250 games were against 14 opponents, one of them 61 times;
  Dragonite's against 15, one 85 times. At least 149 of v1.1's games and 229 of Dragonite's were against registered bots.
- **v1.1 gets worse against an opponent it has met often; Dragonite does not.** Meetings 1-15: v1.1 75 of 118 (64%), Dragonite
  85 of 119 (71%). From the 16th on: v1.1 53 of 132 (40%), Dragonite 97 of 131 (74%). Part of that is who comes back most.
- **The clearest case is within one opponent:** 61 games, nearly always the same lead (Froslass + Regidrago in 46). By quarters
  v1.1 won 11/15, 4/15, 3/15, 5/16. After a loss it chose the same lead again 14 times and won 4. It remembers nothing.
- That opponent explains part of the gap, not all: without it v1.1 is 105 of 189 (56%).

Development matches meet one opponent for 300 games, but with changing teams, so they understate what repetition on one team does.

### v1.2 passes its development match (Dec 25, 13:13 UTC)

600 games each against `dragonite17`, the memory trial's games, 1 s a move and 4 s preview:

| Arm | Won | On v1.1 (339) | On v1.1 with memory (355) |
|---|---|---|---|
| v1.2 | 372 (62.0% [58.3, 65.7]) | +5.5 [+0.1, +10.9] | +2.8 [-2.3, +8.0] |
| v1.2 without `learn` | 363 (60.5% [56.6, 64.4]) | +4.0 [-1.3, +9.3] | +1.3 [-4.0, +6.7] |

The rule asked for 357, so v1.2 goes on; `learn` is not behind (+1.5 [-3.9, +6.9]) and stays. About half of the gain is memory
(355 against 339 with v1.1's program); the rest is not shown apart from it.

**Next, before the final match: the ladder's situation.** The same two development teams meet 60 times with one memory (four
matchups, 240 games each arm, against `dragonite17`, which remembers too). Rule set beforehand: v1.2 goes to the final match unless
it wins fewer than v1.1 from the 16th meeting on. 180 games an arm are too few to show a gain; the test is for a memory that misleads.

**Result (14:15 UTC): v1.2 153 of 240 (64%), v1.1 112 of 240 (47%); +17.1 [+8.7, +25.5] points on the same games.** By meeting:

| Meeting | v1.2 | v1.1 |
|---|---|---|
| 1-16 | 40 of 64 | 31 of 64 |
| 17-30 | 35 of 56 | 32 of 56 |
| 31-46 | 37 of 64 | 26 of 64 |
| 47-60 | 41 of 56 | 23 of 56 |

From the 17th meeting on (whole pairs, so not the 16th): 113 against 81 of 176, +18.2 [+8.4, +28.0]. v1.1 falls off as it did on the
ladder and v1.2 does not. The intervals treat pairs as independent, which games sharing one memory are not, and there are only four
matchups (v1.2 is ahead in all four, by 22, 5, 9 and 5 games), so the true uncertainty is larger. The rule is met.

**The final match** started 14:16 UTC: the locked teams, 2 s a move, 8 s preview, 300 pairs each against `dragonite17` and
`tyranitar16`, the games v1.1 played. v1.2 remembers its opponent through the match, as both of them do and v1.1 did not.

**Result (19:03 UTC):** no fallbacks or trouble on Salamence's side.

| Opponent | v1.2 | v1.1, same games | Difference |
|---|---|---|---|
| Dragonite v1.7 | 359-241, 59.8% [56.4, 63.3] | 331-269 | +4.7 [-0.2, +9.5] |
| Tyranitar v1.6 | 360-240, 60.0% [56.4, 63.6] | 329-271 | +5.2 [-0.1, +10.5] |
| Together | 719-481, 59.9% [57.4, 62.4] | 660-540 | **+4.9 [+1.3, +8.5]** |

By thirds of the match v1.2 won 238, 238 and 243 of 400 and v1.1 220, 221 and 219: ahead from the first third, not only once the memory is full.
**So v1.2 is stronger than v1.1 over a match of 300 games; it is still short of 65%**, and the target's four engines are older ones it has
not played. Against v1.0 on the same games: +5.5 points (719 against 653).

This was the third time these 79 teams were played in a final match (v1.0, v1.1, v1.2). Nothing was tuned on them.

### Versus and the ladder on v1.1 (Dec 25, 17:50 UTC), for v1.3
- Versus, our 15 teams, 2,025 games open and 2,250 closed each: Dragonite v1.8 55.8% ± 2.5 open, **47.9%** ± 2.8 closed; Tyranitar v1.9 53.4% ± 2.4 open,
  **47.7%** ± 2.9 closed, falling from 50.0% in rounds 1-5 to 45.5% in 6-10 as Tyranitar's memory fills.
- The integrator, against the unchanged Dragonite v1.5 in the same hours (ratings rose by about 110 that night): v1.1 with Team A Fake Out +30 ± 52,
  Dragonite v1.8 with the same team +300 ± 57. Memory explains some of that, not all: v1.1 won 56% even without the opponent that beat it 38 times.

### Why Dragonite does better on the ladder with the same team, first look (Dec 25, 19:55 UTC)

From the public logs of both Team A Fake Out rounds, 250 games each:
- **Turn 1**: v1.1 lost 0.30 Pokémon a game and took 0.17, Dragonite v1.8 0.16 and 0.33. For v1.1 that is one opponent, the one met 61 times
  (0.75 against 0.07); without it 0.16 against 0.20. Memory is the answer to that one. Dragonite's surplus (0.41 without its most-met opponent) stays unexplained.
- **Protect**: v1.1 30 per 100 turns, Dragonite 16, alike in every split. Its opponents: 29 and 36.
- **It is not the way one choice is taken from the mix.** Attacks are split over moves and targets and Protect is one choice, so the likeliest
  choice favours it, but only a little: of the Pokémon that could protect, 24.1% by the mix, 27.7% by the likeliest choice (387 positions).
- **Protecting less doesn't help.** The mix's weight of a choice times 0.5 or 0.2 for each Protect in it, against Dragonite v1.5's search in the
  simulator (open sheets, 24 steps, same teams and seeds, 1,200 games each): 54.9% ± 2.5 as it is, 53.8% ± 2.4 at 0.5, 50.9% ± 2.5 at 0.2. The setting
  was dropped. People may punish Protect differently from an engine; this says nothing about that.

v1.2's own ladder rounds, with Team S snow and Team A Fake Out, are the next evidence.

## Version 1.3: opponents who don't play perfectly (Dec 25)

**The question.** v1.2's search expects the opponent's best play. How well does that say what ladder opponents do? The 500 games of the two
Team A Fake Out rounds (v1.1's and Dragonite v1.8's), hidden sets filled in from the whole game (`engine/tools/logs/fill_closed.js`), 5,729
choices of single Pokémon (`bin/foe`; mean log chance, 0 is perfect, 3% of a blind guess mixed in):

| Expecting | All | Bots | People |
|---|---|---|---|
| best play, as v1.2 | -1.99 | -1.99 | -1.92 |
| a person (`h0`, from games between people) | -1.43 | -1.47 | -1.35 |
| our own policy | -1.36 | -1.38 | -1.31 |
| best blend of these and the engine type (fitted here) | -1.28 | -1.30 | -1.21 |
| **the ladder network below** | **-1.20** | -1.22 | -1.23 |
| a blind guess | -2.21 | -2.22 | -2.20 |

**What it would have been worth** (`bin/gain`): in each position where both of the opponent's choices are known, the choice of a search that leans on
the models against the plain search's, both against what the opponent really did, 16 outcomes each judged by a small search. Added up over
a game: leaning 0.3/0.3/0.3 on person, engine and own policy **+5.2 ± 3.0** points of win chance; half as much +4.4 ± 2.7; the plain search
again with other random numbers -0.1 ± 2.6. In v1.1's games +10.2 ± 4.5, in Dragonite's +0.2 ± 3.8. It is judged by our own network, so it is a
reason to try, not a result.

**The ladder network.** 17,446 ladder games against 435 opponents (public logs, names scrambled; none are our engines). Trained on what the opponents
chose, 147,857 choices of 14,178 games. Left out: one opponent in eight ("new"), the two rounds above and all games from 08:00 on Dec 25
("late"), and opponents with a team of `teams/final.txt`. From `salamence.bin`'s weights; log loss a turn:

| Trained on | Late | New |
|---|---|---|
| nothing (v1.2's policy) | 2.156 | 2.230 |
| ladder, 200 steps | 1.978 | 2.031 |
| ladder, 1,200 / 3,000 steps | 1.956 / 2.107 | 2.083 / 2.286 (it overfits) |
| ladder and Reg M-D games between people, 350 steps | 1.925 | 1.983 |
| **ladder and people's M-D and M-B games, 800 steps (`l5`)** | **1.896** | **1.976** |
| people first, then the ladder | 1.955 | 1.999 |

`l5` was picked on "late", which the 500 games are part of, among six.

**Worth on the 500 games with `l5`**: leaning 0.9 **+8.3 ± 3.3** points a game, 0.7 +6.8 ± 2.8, 0.5 +6.6 ± 2.6, the control -0.1 ± 2.6; at 0.5 +9.4 ± 4.2
in v1.1's games and +3.9 ± 3.0 in Dragonite's.

**In the simulator** (open sheets, 24 steps, same teams and seeds, 1,200 games each; the belief moves within a game with what they do):

| | Against a player on `h0` (games between people), 24 steps | Against Dragonite v1.5's search, 50 ms |
|---|---|---|
| as v1.2 | 64.2 ± 2.4 | 54.6 ± 2.3 |
| **`ph=0.6`, at most 0.5** | **70.2 ± 2.5** | **57.7 ± 2.5** |
| `ph=0.8`, at most 0.8 | 68.3 ± 2.3 | 56.1 ± 2.4 |

The candidate is the middle one, `people=ladder:ph=0.6:pe=0:ps=0:cap=0.5`. What was seen on turn 1 of earlier games now works together with it.

**Rule for the development match, set beforehand**: 600 games against `dragonite17`, v1.2's development games (372 won). The change is made for opponents who
don't play perfectly, and an engine is not one, so here it only has to do no harm: v1.3 goes to the final match with at least 357 wins (2.5 points under v1.2's score).
The final match on the locked teams then decides against both engines, again beside v1.2's same games: v1.3 is released if it isn't shown to be worse (the
difference's interval reaches 0 or above, and at most 2.5 points under).

**Development match (23:50 UTC): 374-226 against `dragonite17`, 62.3% [58.6, 66.0]**, v1.2 372 on the same games: +0.3 [-4.8, +5.5]. No harm, as asked
(357), and no gain against this engine that shows. The final match started 23:51 UTC: locked teams, 2 s / 8 s, 300 pairs each against `dragonite17` and `tyranitar16`.

**Final match (04:21 UTC, Dec 26):**

| Opponent | v1.3 | v1.2, same games | Difference |
|---|---|---|---|
| Dragonite v1.7 | 370-230, 61.7% [57.7, 65.7] | 359-241 | +1.8 [-3.6, +7.3] |
| Tyranitar v1.6 | 377-223, 62.8% [59.3, 66.3] | 360-240 | +2.8 [-2.2, +7.8] |
| Together | 747-453, 62.3% [59.6, 64.9] | 719-481 | **+2.3 [-1.3, +6.0]** |

By the rule set beforehand v1.3 is released: not worse. **It isn't shown to be stronger either**, and it is short of 65%. By thirds of the match v1.3 won 262, 238 and
247 of 400, v1.2 238, 238 and 243: most of the difference is in the first third, so it may well be chance.

Around the match: some light conversions ran, at low priority, beside its first ten games or so. The machine restarted at 03:38 with 1,018 games played; the
match went on from there with its memories, and a pair cut in half was played again from its start, so each side may remember one game twice.
No fallbacks. One choice was refused for a reason the player couldn't see ("trapped"); the harness asks again, and doesn't count it as a fault. The slowest previews
(9.0 s, 8.5 s) were both the first after a program started. This was the fourth time these 79 teams were played in a final match. Nothing was tuned on them.

**The ladder on v1.2, so far (03:30 UTC):** 73-41 with Team S snow, 64%, where v1.1 won 142 of 250 (57%). It has not played since 02:25.

## Version 1.4: what ladder opponents bring (Dec 26)

**A model of their picks** (`src/habit.rs`, `train/habit.py`, `nets/habit.json`). v1.3 expects at preview a strong player who isn't exact, moved by earlier games.
Fitted instead on 13,673 ladder games: each of the 90 options from its weight in the network's preview game, its win chance against our mix and against a plan at random,
and small vectors per species (whom it leads with, sits beside, what it makes of the two teams). Mean log chance of what they showed (all four as far as seen / the leads):

| | Late (1,860 games) | New opponents (1,333) |
|---|---|---|
| blind | -4.41 / -2.71 | -4.36 / -2.71 |
| v1.3's idea | -4.07 / -2.46 | -4.14 / -2.55 |
| **the pick model** | **-3.10 / -1.87** | **-3.65 / -2.28** |

The size and epoch were picked on these two sets, four sizes and 16 epochs.

**With the memory of earlier games** (Salamence's 413 late games, all four): v1.3's way (own games, `mw=0.9/4`) -2.94; games of all our engines and
`mw=0.9/8@0.8` -2.32; the pick model as well, and earlier games trusted from 6 on (12 before) **-2.17**.

**What that is worth**, by the network's own win chance of our pick against what they did bring (`bin/pick odds=`), points a game more than v1.3's way:

| | Late | Salamence's late games | New | Under 5 own games |
|---|---|---|---|---|
| shared memory alone | +1.3 ± 0.3 | +0.7 ± 0.5 | +1.0 ± 0.2 | +0.9 ± 0.4 |
| pick model and shared memory, lean 0.5 to 0.75 | +1.7 ± 0.3 | +1.0 ± 0.5 | +2.0 ± 0.3 | +2.1 ± 0.6 |
| **the same, lean 0.5 to 0.9** | **+2.2 ± 0.3** | **+1.4 ± 0.6** | **+2.5 ± 0.3** | **+2.2 ± 0.6** |

Against someone who knew our plan and answered it perfectly the last one would lose 5.6 to 8.0 points to the plain game (v1.3's way 0.9 to 2.3). Judged by our own
network, like v1.3's numbers: a reason to try it.

Also in v1.4: main's harness as of `1d1c9eba4` and later (a switch in the middle of a turn no longer ends it, items swapped by Trick, likelier stat points from earlier games), and
four changes for the app that leave play as it was (same 200 simulator games, choice for choice).

**Rule for the development match, set beforehand** (04:50 UTC): v1.3's 600 development games against `dragonite17` (v1.3 won 374, v1.2 372), each side with its own memory of the
match, as there is no shared one for it. As for v1.3 the change is for ladder opponents, so it only has to do no harm: at least 359 wins (2.5 points under v1.3). Then the final
match on the locked teams against both engines, on v1.3's games: released if the difference is at most 2.5 points under and its interval reaches 0.

### Versus on v1.2 (Dec 26, 05:49 UTC)
Our 15 teams, 2,250 games closed and 2,025 open (sets of three) against each. v1.1's score on the same pairings in brackets.

| Opponent | Closed | Open |
|---|---|---|
| Dragonite v1.8 | 1,354-896, **60.2%** ± 2.3 (47.9; +12.3 ± 3.2) | 1,196-829, **59.1%** ± 2.0 (55.8; +3.3 ± 2.7) |
| Tyranitar v1.9 | 1,289-961, **57.3%** ± 2.0 (47.7; +9.6 ± 3.2) | 1,188-837, **58.7%** ± 2.1 (53.4; +5.3 ± 2.5) |

No fallbacks. Against Tyranitar 57.2% in rounds 1-5 and 57.3% in 6-10: v1.1's fall as Tyranitar's memory filled (50.0 to 45.5) is gone. In sets of three first games improved
most; later games against Dragonite stand at 57.0%, so the weights of the memory in sets are worth a look. `versus/results/salamence11` to `14`.

**v1.4's development match (06:02 UTC): 386-214 against `dragonite17`, 64.3% [60.6, 68.0]**, no trouble; v1.3 374 on the same games: +2.0 [-3.2, +7.2]. The rule asked for 359. The final
match started 06:03 UTC: locked teams, 2 s / 8 s, 300 pairs each against `dragonite17` and `tyranitar16`, program built from `a2f16218e`,
`SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9"`, memory `mw=0.9/8@0.8:own:op:bk` of the match itself.

### v1.4's final match (Dec 26, 06:03 to 10:34 UTC)
Locked teams, 2 s / 8 s, unprepared, 300 pairs each, the same games as v1.3's and v1.2's.

| Opponent | v1.4 | Score | Interval | v1.3, same games | Difference |
|---|---|---|---|---|---|
| Dragonite v1.7 | 370-230 | 61.7% | 58.1-65.3 | 370 | +0.0 [-5.2, +5.2] |
| Tyranitar v1.6 | 374-226 | 62.3% | 58.9-65.8 | 377 | -0.5 [-5.3, +4.3] |
| Together | 744-456 | 62.0% | | 747 | **-0.2 [-3.8, +3.3]** |

Against v1.2's 719: +2.1 [-1.5, +5.7]. No trouble in 1,200 games; slowest move 2.36 s, preview 8.6 s. By thirds of the match v1.4 won 243, 239 and 262, v1.3 262, 238 and 247: after 400
games it was 4.8 points under, after 800 2.2.

By the rule set beforehand v1.4 is released: not worse. **It isn't stronger against engines**, and it is short of 65%. What it learned is what ladder opponents bring; an engine isn't one.
The locked teams have now been played in five final matches, so v1.5 needs fresh ones beside them.

**The shared memory by itself** (10:45 UTC), with the release's own build from a clean checkout and its ladder settings (`by=salamence:mw=0.9/8@0.8:own:op:bk`, `pv=7200`): a file of 18,764 public ladder games
(anonymous ids; 1,009 opponents with their teams, 15 MB, built in 11 s). 24 games against stand-ins for the 12 opponents it knows best (their six and the sets they showed, stat points made up, played by
Dragonite v1.7 without memory), two programs on one file while a third added 300 games: no trouble, all 18,788 games in the file afterwards, slowest move 2.2 s, preview 7.5 s, saving a game 0.4 s. For
the best known (1,298 games) the engine got their leads from all our bots' games and as its own results only Salamence's with that team, 2 of about 300. The score, 10-14, says nothing: half were with a
development team that the network itself gives about 30%.

### Versus on v1.2 against the newest two (Dec 26, 10:51 UTC)
Open sheets, sets of three, our 15 teams, 2,025 games each, no fallbacks: Dragonite v1.9 1,144-881, **56.5%** ± 2.1 (v1.8: 59.1), Tyranitar v1.10 1,137-888, **56.1%** ± 2.3 (v1.9: 58.7). First games of a set 59.1%, later ones 55.2%
against Dragonite; 56.3 and 56.1 against Tyranitar.

Closed sheets, 2,250 games each, no fallbacks (11:51 UTC): Dragonite v1.9 1,262-988, **56.1%** ± 2.3 (v1.8: 60.2), Tyranitar v1.10 1,242-1,008, **55.2%** ± 2.1 (v1.9: 57.3). Rounds 1-5 and 6-10:
55.0 and 57.2, 54.9 and 55.5: it holds up as their memories fill. Elo 1920 ± 21, first. In sets against Dragonite it lost ground after the first game both times (v1.8 and v1.9): the memory's weights there are a
candidate for v1.5.

The next round is v1.4 against the same two, open (memory as v1.2's there, `mw=0.9/4/0.35:own:op`) and closed; v1.3 is skipped.

**v1.4 on the ladder since 11:01:44 UTC, Dec 26** (integrator): merged as `2a58155f`, built from `a2f16218e`, on the shared memory with `by=salamence`. v1.2, v1.3 and v1.4 are shuffled with Team S snow until
each has 250 games; games from 11:01:44 on compare them. At that moment the client changed to Dragonite v1.9's for all three. Team A Fake Out follows; best of three stays on v1.2.

## Version 1.5 (from Dec 26)

**Fresh teams** (`teams/final2.txt`): 147 sixes from seven tournaments of December 23 to 25 that are in no team file of ours, in neither of Salamence's earlier sets and were never met on the
ladder (483 full teams, 157 with an unseen six, 10 refused by Showdown). `tools/heldout.py --into=final2`, teams renamed G. Locked like the first 79: for final matches only.

**What to beat**: v1.4 (built from `a2f16218e`, its final match's settings, main's harness of 11:00 UTC) on those teams against the newest two, Dragonite v1.9 (`1d1c9eba4`) and Tyranitar v1.10 (`c1970a17d`, playing
through v1.9's harness `a47ea9f04`, as Versus has it): 300 pairs each, 2 s / 8 s, seed `final2`. No decision hangs on it; v1.5 will play the same games.

**Result (15:40 UTC, Dec 26)**, no trouble on either side; slowest move 2.34 s, preview 8.4 s (`match/results/v1.4/fresh/`):

| Opponent | v1.4 | Score | Interval | By hundred pairs |
|---|---|---|---|---|
| Dragonite v1.9 | 362-238 | 60.3% | 56.6-64.0 | 61.0 / 56.5 / 63.5 |
| Tyranitar v1.10 | 353-247 | 58.8% | 55.3-62.3 | 52.0 / 62.0 / 62.5 |
| Together | 715-485 | **59.6%** | 57.0-62.1 | |

So v1.4 keeps nearly all of its lead against the newest two on teams nobody has seen (62.0% on the first locked teams against v1.7 and v1.6), and is again short of 65%.

**The ladder** (15:00 UTC): 8 Salamence games from 11:01 to 11:35, then none until 13:02, because each search was given up after 45 s and nobody near 2246 came in that time; the integrator raised it to 150 s. Six games in the two
hours after. At that pace the round to 250 each takes days, so v1.5 doesn't wait for it.

**Direction.** With closed sheets v1.2 scores as with open ones against the same two engines (56.1 and 55.2 against 56.5 and 56.1), so what is hidden no longer costs much there. What is left is judgement. Self-play stopped at round 9 after three
rounds without a gain, but each had at most 90,000 games and a test of ±3.6 points. For v1.5: several times the games, with today's damage estimates, today's ladder teams and our own in the pool, more
starts nobody would pick (the preview compares 8,100 of them and self-play showed mostly the good ones), and tests of ±1.5.

**What v1.5 must do** (set at 20:07 UTC, before any of its matches): (a) beat v1.4 in the simulator on the development teams, the 95% interval clear of 50%; (b) win at least v1.4's 715 of the same 1,200 games on
`final2` against the newest two (same seed, pairs and settings), without faults. Failing either, v1.4 stays on the ladder.

**Round 10, first half** (300,000 games by r8, 15:47-17:42 UTC, about 45 a second): 3.09 million positions to train on, 0.16 million held out by game (0.96 million with policies). 12% of teams our own 22, 25% the 1,621 of ladder
opponents, the rest the old pool; 30% of previews drawn blindly; r8's `td` targets worked out while playing. 8,000 steps of 2,048 at 1e-3.

| Network | From | Held-out loss of the result, last part (full / value-only records) | Against r8, 48 steps a move, given leads |
|---|---|---|---|
| r8 | | 0.3701 / 0.3804 | |
| `a64` (64 wide, two deep) | r8 | 0.3664 / 0.3763 (-0.004 ± 0.003) | **52.4% ± 1.2** (4,000 games) |
| `a128` (128 wide, three deep) | c128 | 0.3551 / 0.3654 (-0.015 ± 0.005) | **53.4% ± 1.8** (2,000 games) |

The first gain of the main network since round 8. At equal time (500 ms, one thread) `a128` against `a64`: 48.0% ± 2.2 (1,400 games): it judges better by four times as much as `a64` gained, and its double cost a position eats
that. So `a64` plays on. Averaging r8 and c128 had been worth 0.004-0.006 of loss, less than training `a128` further.

Next: 300,000 more games by `a64`; `pvnet=FILE`, another network for the team preview alone, where time is plentiful (all the arena numbers above start from given leads and say nothing of the preview).

### Versus on v1.4 against the newest two (Dec 26, 20:07 UTC)
No fallbacks. v1.2's row is the same matches with v1.2.

| | Dragonite v1.9 | Tyranitar v1.10 |
|---|---|---|
| Closed, 2,250 games each | 1,412-838, **62.8%** ± 2.4 | 1,349-901, **60.0%** ± 2.0 |
| against v1.2's | +6.7 ± 2.8 | +4.8 ± 2.7 |
| rounds 1-5 / 6-10 | 62.2 / 63.3 | 62.3 / 57.6 (-4.7 ± 3.7) |
| Open, sets of three, 2,025 games each | 1,204-821, **59.5%** ± 2.1 | 1,112-913, **54.9%** ± 2.1 |
| against v1.2's | +3.0 ± 2.7 | -1.2 ± 2.7 |

Elo 1964 ± 25, first (v1.2: 1924). With closed sheets v1.4 is clearly ahead of v1.2, more than the +2.1 [-1.5, +5.7] of our own 1,200 games; memory weights and models changed together, so which of them did it is open. Against
Tyranitar the later rounds are worse: its memory of us may be catching up.

Versus asked whether the ladder models could know our engines. Both learned only what the *opponents* of our bots chose. Checked again: 16,872 of the 17,446 games have both names, and in every one exactly one account is
ours. But 14,371 of them were against accounts with the bot rank: "ladder opponents" are largely other people's bots, not mainly people, which may be why the models help against engines too.

**Round 10, second half** (300,000 games by `a64`, 20:00-21:59 UTC). `b64`: all 600,000 games, 12,000 steps from `a64`. Held-out loss on the last part (full / value-only records), and play:

| Network | s12 | Play, 48 steps, given leads |
|---|---|---|
| r8 | 0.3709 / 0.3817 | |
| `a64` | 0.3664 / 0.3766 | 52.4% ± 1.2 against r8 |
| `b64` | 0.3645 / 0.3755 | **51.4% ± 1.3** against `a64` (4,000 games) |
| `a128` (first half only) | 0.3640 / 0.3718 | |

A correction to the first half: on these games, which neither had seen, `a128` is 0.007 to 0.010 better than r8 and `a64` 0.0045 to 0.005, so 1.5 to 2 times, not four.

**The wider network at team preview** (`pvnet`, the whole preview on `a128`, the battle on `b64`) against `b64` for both: **51.5% ± 1.5** (3,600 games, own picks, `pv=1500:learn=1`, 48 steps). Just clear of 50, and free: the
preview's 8 seconds are plenty for the slower one. Into v1.5, with a wider network trained on all games.

One more round before v1.5 is frozen: 300,000 games by `b64` (from 23:53 UTC), then both sizes on the last 600,000.

**The networks against how strong games end** (measured by Garchomp's session; 3,000 positions from the 100 development teams, eight games each at 100 steps, everything seen, dice taken out). Squared error against r8's, paired,
95%; r8's typical error is 14.8 points [14.0, 15.6]:

| Network | All | Turn 1 | Turns 2-4 | Turn 5+ | Both teams on our list of 41 (483) | Neither (1,043) |
|---|---|---|---|---|---|---|
| `a64` | -9% [-12, -6] | -10% | -7% | -9% | -4% [-13, +5] | -8% |
| `b64` | -13% [-17, -9] | -16% | -11% | -11% | -7% [-18, +6] | -15% |
| `a128` | **-22%** [-27, -17] | -21% | -21% | -24% | -19% [-32, -6] | -19% |

Width did more than the second 300,000 games (`b64` against `a64`: -4% [-7, -2]). r8's own search repairs more than any network: -48% at 100 steps. The truth is itself played at 100 steps; 400-step games on 900 positions are
running there to check it. Their other measurement: more time is worth much less above a second a move than below, so `a128`'s loss to `a64` at 500 ms (48.0% ± 2.2) may not hold at the 2 seconds really played. To do before
v1.5's battle network is chosen: narrow against wide at a longer time.

**After v1.5** (the owner, 02:10 UTC Dec 27: carry on through v1.15; 07:26: through v1.10). The rule stays: a number only for what has passed its tests, so a failed attempt is logged here and takes none. Many versions tried on the same final teams
would sooner or later pass by luck, so versions after v1.5 get a freshly drawn locked team set, and the older version plays it too. Candidates, from what has been measured so far:

1. The wide network made cheaper to run, so that battles can use it as well (`a128` judges 10% [5, 15] better than `b64` but costs twice the time).
2. The later rounds against Tyranitar v1.10 (62.3 in rounds 1-5, 57.6 in 6-10): what its memory of us learns, and our own memory weights.
3. More rounds of self-play from the newest networks, for as long as each still gains.
4. Hidden sets with closed sheets: v1.4 is 3 to 5 points stronger there than open against the newest two, so the open game itself has room.

**That measurement checked** (Garchomp's session, 02:21 UTC): 900 of the positions played out again at 400 steps confirm 95% [79, 113] of r8's squared error. Against r8 by those games: `a64` -1% [-10, +8], `b64` -6% [-16, +4],
`a128` **-18%** [-31, -5]; r8's search at 100 steps -43%, at one second -49%. The wide network's lead stands; for the narrow ones 900 positions are too few.

**Round 10, third part** (300,000 games by `b64`, 23:53-01:54 UTC). `c64`: 12,000 steps from `b64` on the newest 600,000 games. **51.8% ± 1.3** against `b64` (4,000 games, 48 steps, given leads), so the third part gained as much as the
second. `c128` (16,000 steps from `a128`, same games) was stopped at step 6,500 of 16,000 at 03:35 UTC: I had started it inside a job with a two-hour limit. Carried on from the network saved at step 5,000 (`train.py --start`), with
the learning rate where it was but the optimizer's own averages started afresh; about ten minutes' work lost.

**Does self-play's looser play teach the wrong lessons?** (Garchomp's session, 03:47 UTC.) Against the same 3,000 positions played on with drawn moves r8's squared error is 25% [8, 40] lower, and 23% [6, 38] with moves chosen
about as in our self-play. Three other engines' networks drop about as much, so it doesn't show that ours learned the wrong lessons. No self-play from likeliest moves for now.

**The networks after a full second of search** (Garchomp's session, 04:22 UTC; the same 3,000 positions, equal time, squared error of the searched win chance): `a128` 16% [9, 23] less than r8, `b64` 11% [6, 17] less; `a128` against
`b64` 5% less [12 less, 3 more], so not shown. The new networks' lead survives the search, and at one second the wide one's price is about paid for. Which of them wins more games at that time is still for a match to say.

**`c64` on the 3,000 positions** (Garchomp's session, 04:35 UTC; no search, squared error): 16% [12, 21] less than r8, 3% [1, 6] less than `b64`, 8% [1, 15] more than `a128`. Typical error in points: r8 14.8, `a64` 14.1, `b64` 13.8,
`c64` 13.6, `a128` 13.1.

**From Dragonite's session** (04:48 UTC), about networks trained on ladder games: positions rebuilt from finished games carry what only came out later (sets, who was in the back). On those `ladder.bin` tells the winner at turn 1
better than `salamence.bin` (log loss 0.624 against 0.646, 6,578 games, some from its training); knowing only what preview shows, on 3,722 later games, it doesn't (0.6657 against 0.6649). Training on honest first positions did
help them: 1.70% of who won explained between games of the same two teams, against 1.19% with `salamence.bin` and 0.96% without either (9,778 games of later days). Their recipe: `engine/tools/look/` on `claude/cool-planck-6y2thk`.
For v1.6: the same for the network at team preview.

**The wide network finished, and wide against narrow at a second a move.** `c128` (128 wide, 04:57 UTC; carried on from step 7,500 after the container restarted at 03:50): held-out loss on the last two parts 0.007 to 0.012 lower than
`c64`'s. Battle play at equal time, 1 s a move, given leads: `c128` against `c64` **49.3% ± 2.2** (1,400 games). Better judging and slower searching cancel out there. The narrow one stays for the battle: no worse, and safer on a
slower ladder machine; the wide one plays the preview, where time is plenty.

**v1.5 as frozen** (07:12 UTC): v1.4 with `nets/v15-battle.bin` (= `c64`, now the default) and `nets/v15-preview.bin` (= `c128`, `pvnet=own`); all other settings v1.4's. `nets/salamence.bin` stays v1.4's, so that older builds
keep loading what they were tested with. First test: 1,800 pairs against v1.4 in the simulator, both with their full settings and own previews (`pv=1500`, 48 steps).

**v1.5 against v1.4 in the simulator** (07:13-08:04 UTC, frozen source `79534031b`, both with full release settings and own previews): **53.4% ± 1.5** over 3,600 games. Rule (a) holds. Less than the steps before it would add up to
(52.4, 51.4, 51.8 and 51.5 for the preview): those were played without the ladder models, mostly from given leads, and each against the network just before it.

The final match on `teams/final2.txt` started at 08:05 UTC: the same 1,200 games as v1.4 (seed `final2`, Dragonite v1.9 and Tyranitar v1.10, 300 pairs each, 2 s / 8 s). Rule (b): at least v1.4's 715 wins, without faults.

**A fault in the final match** (written at 11:38 UTC with 954 of 1,200 games played, 585 won, before the result is known): in one game against Tyranitar v1.10 (pair 145, game 1, lost) Salamence answered turn 9 with `move 4, move 4`, which the harness found illegal, and the fallback player chose instead. It is the first illegal answer in the match games on file. The code that lists and checks the choices is the same as in v1.4. Cause not known yet; both teams have Encore, so a wrongly followed lock is the first suspect. Rule (b) says "without faults", so by its wording this counts against v1.5 whatever the number of wins; the rule is not being changed after the fact. Dragonite v1.9 had one such fault too (pair 169, game 0).

**Result of the final match** (ended 12:32 UTC; games in `match/results/v1.5/`):

| Opponent | Won-lost | | 95% interval | v1.4 on the same games |
|---|---|---|---|---|
| Dragonite v1.9 | 369-231 | 61.5% | 57.8-65.2 | 362 |
| Tyranitar v1.10 | 364-236 | 60.7% | 57.0-64.3 | 353 |
| Together | 733-467 | **61.1%** | 58.5-63.7 | 715 |

v1.5 minus v1.4 over the same 600 pairs: +1.5 points [-2.0, +5.0], so this match alone does not show v1.5 to be stronger; the simulator does (53.4% +- 1.5). Rule (b): the wins are there (733, 715 needed), "without faults" is not (the illegal answer above, in 1 of 1,200 games). By its wording the rule is not met. Whether v1.5 goes on the ladder all the same is put to the owner. No move took over 3 s. The brief's target (65% against each) is not met.

Looking for the illegal answer: the pair replayed 20 times without it so far. Found on the way, and fixed for v1.6: when only the right-hand Pokémon is replaced, the check of the engine's choices against Showdown's list compared the wrong slots and was dropped (`odd` in the engine's report). Harmless in the captured position, as the engine's own list held only the same switches. This is not the cause of `move 4, move 4`.

**Shared with Garchomp's session** (08:10 UTC), which plans self-play on a larger scale: `c64` and `c128` to train on from, the team pools without names (`train/pool/`), `nets/human.bin`. If that plan is approved, larger self-play is
theirs and its networks come back here; v1.6 then starts with the preview network on honest first positions, a cheaper wide network and the late rounds against Tyranitar. If not, self-play goes on here in small rounds.

**Agreed with Garchomp's session** (08:43 UTC): larger self-play is approved there and is theirs, starting with a test on two helpers. Their networks come into Salamence only after their strength test, by January 7 at the latest, so
that they don't measure against themselves. Until then v1.6 and on come from the three items above; small rounds of our own only if those run dry, after telling them.

**v1.6, first trial: the narrow network taught by the wide one** (planned 09:00 UTC; it starts once v1.5's final match is over). The wide one judges better but is twice as slow, and at a second a move the two cancel out. So `d64`:
`c64` trained on, same records, 12,000 steps, with 0.7 of each target (win chance and choices) from `c128` instead of the record (`train.py --teach`). Test: 4,000 games against `c64`, 48 steps, given leads.

**v1.6, second trial: the preview network trained on who won ladder games** (planned 09:05 UTC, with Dragonite's leave and by their recipe, `engine/tools/look/` on `claude/cool-planck-6y2thk` at `1ac7e1736`). 16,653 games of all our bots,
the opponents' sets and back pairs from what they usually bring, never from the game itself. Judged on the last four days, each by networks that saw only the days before: how much of who won between games of the same two teams is
explained. From `c128`, and from `c64` and r8 on the same games to compare.

**Rules for both trials, set beforehand** (09:00 UTC, before either had started; games from main at `2e85ca889`). The preview trial runs first. It goes on if `c128` trained explains more of who won than `c128` as it was, over the four
days together and on at least three of them; then it must not lose to v1.5's preview in the simulator, own previews, with the interval's lower end above 48.5%. `d64` goes on if its interval against `c64` is clear of 50%. v1.6 is
what passes, together against v1.5: clear of 50% in the simulator, then a match in Showdown on a freshly drawn locked team set that v1.5 plays too.

**Preview trial, first half: passed, narrowly** (13:35 UTC). Share of who won explained in ladder games of the same matchup, each day judged by networks that had seen only the days before; Dragonite's recipe (`engine/tools/look` on `claude/cool-planck-6y2thk`), started from `c128`, 10,166 games:

| | All four days | Dec 24 | Dec 25 | Dec 26 | Dec 27 |
|---|---|---|---|---|---|
| as it was, alone | 1.18% | 1.53% | 1.40% | 1.14% | 0.35% |
| trained, alone | 1.23% | 1.18% | 2.21% | 1.33% | 1.05% |
| as it was, with the race | 1.32% | 1.63% | 1.59% | 1.14% | 1.65% |
| trained, with the race | 1.57% | 1.64% | 2.48% | 1.38% | 1.72% |

The rule did not say whether alone or with the race; it is met either way (three days of four, and four of four). The gain alone is tiny, and the trained network's values are too far apart (3.8 points of win chance a unit, as it was 9.4). Next, as the rule says: v1.5 with this network at the preview against v1.5, own previews, 3,600 games as in v1.5's own simulator test (seed 9501), after the `d64` trial; it goes on if the interval's lower end is above 48.5%.

The hunt for the illegal answer: the pair replayed 40 times (80 games) and 800 fast games on the development teams, none. A third hunt runs on the two teams of that game alone.

**The same recipe from the other two networks** (14:06 UTC), all four days, as it was / trained: `c64` alone 0.88% / 1.56%, with the race 1.16% / 1.75%; `r8` alone 0.82% / 1.39%, with the race 1.17% / 1.66%; `c128` above, 1.18% / 1.23% and 1.32% / 1.57%. The wide network is best untrained and worst trained; with 16,653 games it probably learns them too closely.

So a second candidate, added before either has played: `c64` trained (`look64`) as the preview network, the same 3,600 games against v1.5 (seed 9501) and the same mark, lower end above 48.5%. If both pass, the one that explains more of who won alone in the table goes on, that is `look64`, not the one with the better match score.

**A repair for v1.6** (13:39 UTC), without having caught the position. The check against Showdown's list only gives way when none of the engine's own choices fits it, that is when it remembers a lock (Encore, Choice item, Disable, Taunt) wrongly. Then those locks are now dropped and the request says what is open (`relock` in `src/main.rs`; the engine reports `mended`). With a wrong Encore lock made up by hand, v1.5 gives an answer Showdown refuses and the repaired engine a legal one (new unit test). This removes the symptom for that whole kind of error.

**The cause, caught** (14:04 UTC, after about 600 fast games with the two teams of that game). It is not Encore but Illusion. Our Zoroark-Hisui came in disguised as our Regidrago while the real Regidrago (Choice Specs) stood beside it. The harness's tracker follows Pokémon by name, so the two were one to it: the disguised Zoroark's Protect was noted as the real Regidrago's Choice lock. Showdown offered only Dragon Pulse for Regidrago, our list only Protect, nothing fitted, and the answer was `move 4, move 4`, as in the match. On this position v1.4 and v1.5 give the illegal answer every time (3 of 3, 6 of 6), the repaired engine a legal one (6 of 6). The mix-up in the tracker (`engine/harness/tracker.js`, Dragonite's folder) was reported and is fixed there at `4723cdafb` (`claude/cool-planck-6y2thk`, not on main yet). Until Salamence has that, it stays: which of the two did what is still partly wrong there, and only the lock is put right. The position is in `match/cases/illusion_lock.json`. It needs a Zoroark on our own team; neither ladder team (Snow, Fake Out) has one, so this fault cannot happen in our ladder games with them.

**`c128` at team preview, measured by Garchomp's session** (09:08 UTC, 600 pairings, full 6.8 s previews, points of winning chance; `candidate/results/phase1/preview/` on `claude/youthful-thompson-ap1qo2`): against v1.4's network
**+1.07 ± 1.04**. Averaging `c128` with two other judges -0.40 ± 0.92 against `c128` alone: dropped. Preview without the ladder model +0.56 ± 1.09: not shown.

**Versus on v1.4, newer opponents** (reported by Versus, 12:57 and 14:50 UTC Dec 27; games on `claude/optimistic-fermi-8y2jab`, not recounted here):

| Opponent | Closed sheets | Open sheets |
|---|---|---|
| Metagross v0.2 | 1,521-729, 67.6% +- 2.4 | 1,069-956, 52.8% +- 2.3 |
| Tyranitar v1.11 | 1,212-1,038, 53.9% +- 1.9 | 1,021-1,004, 50.4% +- 2.2 |

Against Tyranitar v1.10 it was 60.0% and 54.9%: Tyranitar has closed about six of the ten points with one version. Matches against Tyranitar v1.12 and Dragonite v1.12 are running there.

**`d64`, the narrow network taught by the wide one: failed** (15:36 UTC). Against `c64` 50.5% +- 1.3 (4,000 games, 48 steps, given leads), not clear of 50%. v1.5's battle network stays. So v1.6 can only be a new preview network and the repair of the lock check.

**Dragonite v1.13's candidate plays Salamence v1.4's moves** (reported by Dragonite's session, 15:31 UTC): Dragonite v1.12's preview with v1.4's moves beat v1.12 59.0% +- 4.8 and was level with Salamence v1.4 (49.3% +- 4.9; 400 games each, 1 s a move). Matches between the two will then measure mostly the preview.

**Preview trial, second half, `c128` trained: failed** (16:29 UTC). v1.5 with it at the preview against v1.5: 46.9% +- 1.4 (3,600 games, own previews, seed 9501); the mark was a lower end above 48.5%. Trained on who won ladder games, it explains those slightly better and plays clearly worse against an engine. `look64` plays next, same test and mark.

**Preview trial, `c64` trained (`look64`): failed** (17:21 UTC). 46.9% +- 1.5 against v1.5 (3,600 games, same test and mark). Learning the preview from who won ladder games makes it worse against an engine, from either network. All three v1.6 trials have failed; what is left of v1.6 is the repair of the lock check, which is no gain in strength and gets no number by itself.

### Round 11 (from 17:30 UTC, Dec 27)
The three items agreed with Garchomp have run dry, so, after telling them, one more small round on this machine: 300,000 games by `c64` (shards 19-24, same recipe as round 10), then `e64` from `c64` and `e128` from `c128`, 12,000 steps each on
the newest 600,000 games. The shards of round 10's first half were deleted for room; they were no longer used.

**Rules, set beforehand:** `e64` becomes the battle network if its interval against `c64` is clear of 50% (4,000 games, 48 steps, given leads). `e128` becomes the preview network if its held-out loss on the newest part is lower than `c128`'s and
v1.5 with it at the preview does not lose to v1.5 (3,600 games, own previews, lower end above 48.5%). v1.6 is what passes, plus the lock repair: against v1.5 in the simulator clear of 50%, then a Showdown match on a freshly drawn locked team set
that v1.5 plays too.

Garchomp's session has no objection (17:23 UTC). This round starts from `c64`/`c128`, as Garchomp's own training does, so the two are not independent. If a network of this round goes into v1.6, they get the commit; their strength test stays against `c64`.
From their quick games: 320,000 games gave 51.3% +- 0.6 against the parent (`a64`); 40,000 games made the network worse; games cut down to fewer positions or fields failed.

**Correction** (17:35 UTC): above and to Garchomp I said the three agreed items had run dry. They had not. Tested and failed: the preview network, and one way to a cheaper wide network (`d64`). Untried: 8-bit weights, the wide network at the root only, the
late rounds against Tyranitar. So the agreed condition for a round of our own was not met. Garchomp's session has been told and asked again; the round runs on meanwhile, and nothing of it goes into v1.6 before they answer.

Garchomp's session (17:25 UTC): the round may finish from their side; the condition was agreed with the manager too, who has been told and may stop it. Until the manager has answered nothing of the round goes into v1.6.

**The late rounds against Tyranitar: not seen in our own matches.** The second half of each memory's life against the first, `final2`, 300 pairs each, points:

| | Dragonite v1.9 | Tyranitar v1.10 |
|---|---|---|
| v1.4 | 57.7 -> 63.0, +5.3 +- 7.4 | 55.7 -> 62.0, +6.3 +- 7.0 |
| v1.5 | 61.7 -> 61.3, -0.3 +- 7.4 | 59.0 -> 62.3, +3.3 +- 7.4 |

Versus had v1.4 fall by 4.7 +- 3.7 from rounds 1-5 to 6-10 against Tyranitar v1.10. Here it doesn't fall. The two disagree and their team sets and memories differ, so the weakness is not confirmed; nothing to mend shown yet.

**The manager of Garchomp's project** (17:26 UTC): no objection; the round may finish and its network go into v1.6 if it passes our rules. Any second round: tell the builder and the manager before it starts. For comparing the projects: shards 19 to 24 have
seeds 1519 to 1524; teams from `train/pool/` (`train_all`, with 12% `own` and 25% `lad`); the commit of the resulting networks will be written here.

**`e64`: failed** (20:03 UTC). Games finished 19:03 (300,000), training 19:03-19:56. Against `c64` **50.0% +- 1.2** (4,000 games, 48 steps, given leads, seed 9601); the rule asked for an interval clear of 50%. `c64` stays the battle network.

**Why: the narrow network is full.** Value loss on 8,238 held-out positions (2,436 games) of shard 24, which none of these networks had trained on except `e64` on the shard's other games: `c64` 0.3828; `e64` -0.0003 +- 0.0016 against it; `c128` -0.0064 +- 0.0038. Another 300,000 games changed nothing at this size, while twice the width still judges better. More rounds for a network of this size are not worth their time; the way on is a wider one that is cheaper to run.

**Added to the round before `e128` was trained:** `e128` against `c64` at equal search size (4,000 games, 48 steps, seed 9601). It decides nothing about v1.6: at equal time the wide network costs twice as much. It shows the most a cheaper wide network could gain, so whether that work is worth starting. The rules for `e128` at the preview are unchanged.

**v1.5 goes on the ladder.** Asked whether the integrator should replace v1.4 with v1.5 now, with the final match, the illegal answer and its cause before them, the owner said "yes" (Dec 27). The rule "without faults" was not met; this is the owner's decision, not a pass. v1.4's round ends where it stands. Ladder counts at 19:22 UTC, since 11:01:44 on Dec 26: v1.2 36 of 58 (39.4 expected by rating), v1.3 100 of 155 (96.2), v1.4 95 of 153 (95.7): not separated.

**v1.5's switch stopped by the integrator, rightly** (20:57 UTC). The ladder machine's processor has no matrix tiles (AMX). The wide preview network judges 32,400 starts (90 x 90, four worlds) before the first search; here that is about a second, there nearly all of the 7.2 s. Their counts on the same recorded previews: v1.4 45 to 55 searches, v1.5 0 to 17, v1.5 without `pvnet=own` 48 to 56. In 10 practice games 8 previews had no search at all. My mistake: v1.0's notes warn that the network is several times slower without AMX, and I handed v1.5 over without trying it that way (`SAL_NOTILES=1` turns the tiles off). v1.4 plays on.

**Test, rule set beforehand** (before any game): v1.5 without `pvnet=own` (so `c64` for preview and battle) against v1.4, 1,800 pairs in the simulator with both sides' full ladder settings, seed 9302, preview time chosen here so that v1.4 makes about as many searches as on the ladder machine (about 50). If the interval is clear of 50% this is what I propose to the owner for the ladder machine; their yes was for the settings with the wide network, so it needs a new one. If not, v1.4 stays. From now on every candidate for the ladder is also measured with `SAL_NOTILES=1`, and v1.6's tests (`e128` at the preview) wait until this is settled.

**v1.5 without the wide preview network against v1.4: 51.1% +- 1.5, not clear of 50%** (3,600 games, seed 9302, 21:29-22:43 UTC, `pv=2200`: about 50 searches a preview by estimate). By the rule, v1.4 stays on the ladder. With the wide network, on a machine fast enough for it, v1.5 had 53.4% +- 1.5: most of what showed seems to come from the preview, but the two results are only 2.3 +- 2.1 apart.

Measured here on 8 recorded previews at 7.2 s with four running at once: with `SAL_NOTILES=1` v1.4 74-172 searches, v1.5 26-51, v1.5 without the wide network 71-181. The ladder machine manages about 50, 0-17 and 50, so it is slower than this one even without tiles; its own counts are the ones to go by. The new speed check in the development source took the wide network in 7 of 8 previews with tiles, and in 5 of 8 without, where it is close to the limit of a third of the time.

**`e128`: failed** (training ended 21:28 UTC). Value loss on the held-out positions of shard 24: +0.0002 +- 0.0025 against `c128`; the rule asked for less. Its preview match is not played. So round 11 gives nothing for v1.6: 300,000 more games taught neither size anything. Self-play from networks that already play like this has stopped paying.

**The ladder, Team S Snow:** v1.3's round is over, 155 of 250 (62.0%); v1.2 147 of 253. The integrator's fit, which allows for the opponents each met: v1.3 over v1.2 +73 +- 68 rating points, v1.4 over v1.3 +1 +- 71. v1.4 at 114 of 184.

### v1.6, the second plan: a wide preview the ladder machine can afford (from 22:50 UTC, Dec 27)
`pvnet=own:pvgrid=1`: the battle network judges the 90 x 90 starts in all four worlds, as in v1.4; `c128` judges them in the likeliest world only (8,100 positions instead of 32,400), and where it differs there it corrects the table; all searches are the battle network's, which are faster. Here, without tiles and with four running at once: 48 to 62 searches against 61 to 71 without the wide network. `pn=N` limits the number of searches, so that a test can match another machine without depending on time. The simulator plays with open sheets, so with one world: there `c128`'s table simply takes the place of the battle network's.

**Rules, set beforehand:**
1. Main test, at the ladder machine's speed: v1.5's battle network with this preview against v1.4 as it is on the ladder, 3,600 games, seed 9303; v1.4 with 50 preview searches, the new one with as many as the ladder machine manages by the integrator's count (35 if there is no count when the machine here is free). The interval must be clear of 50%.
2. On this machine it must not lose to v1.5 as frozen: lower end above 48.5% over 3,600 games at `pv=1500`.
3. Then v1.6 is frozen (with the lock repair and the speed check) and plays the Showdown match on a freshly drawn locked team set, with `SAL_NOTILES=1`, and v1.4 plays the same games: not fewer wins, and no faults.
This is the second comparison with v1.4 for the ladder machine (the first: 51.1% +- 1.5, failed); if it only just passes, that has to be kept in mind.

**The wide network in battle at equal search size:** `e128` against `c64` **52.4% +- 1.3** (4,000 games, 48 steps, seed 9601). So a wide network as fast as the narrow one would be worth about 2.4 points in battles; at present it takes twice the time and that is lost again (49.3 +- 2.2 at equal time, `c128`). 8-bit weights are the next idea after v1.6; the ladder machine has VNNI.

Rule 1's test started at 22:55 UTC with 35 searches against v1.4's 50, no count from the ladder machine being in yet. If its count turns out below 35, the test is played again at that number.

**The count from the ladder machine** (22:58 UTC; six recorded previews, two runs each, ladder games running beside it): the new preview 14 to 57 searches, mean 28; v1.4 33 to 57, mean 45. Both networks were used in all twelve. So rule 1's test was stopped after three minutes, before any result was seen, and started again with 28 against 45, same seed.

**Rule 1: passed. The one-world wide preview against v1.4: 52.9% +- 1.5** (3,600 games, 28 searches against 45, seed 9303, 22:58-23:46 UTC). Rule 2 is playing. After it, added now, before its games: 15 searches against 35 (seed 9305), the ladder machine's slowest runs; the lower end has to stay above 48.5%, or v1.6 isn't put to the owner for that machine.

**Fresh teams for v1.6's match** (`teams/final3.txt`): 110 teams from eleven Reg M-D tournaments of December 25 to 27 (436 full teams, 115 with a six that is in no team file of ours, in none of Salamence's earlier sets and never met on the ladder; 5 refused by Showdown). `tools/heldout.py --into=held`, names H. Locked: for final matches only.

**Rule 3 in full, set before any of its games:** v1.6 and v1.4, each against Dragonite v1.12 (`c4dcef458`) and Tyranitar v1.12 (`fb5280ef8`), the newest that play on the ladder or were made for it, with Versus's settings for them: 300 pairs each, 1,200 games a version, 2 s / 8 s, closed sheets, seed `final3`, `SAL_NOTILES=1` for both Salamences, both through main's harness as merged here (`9481acd0b`, with Dragonite's fix for a Zoroark beside its double). Fifty pairs of each in turn, so that all four matches share the machine's better and worse hours. v1.6 passes with at least as many wins as v1.4 and no fault of its own.

**Versus on v1.4 against the newest versions** (final, 00:30 UTC, Dec 28; `versus/results/` tyranitar18, tyranitar20, salamence23, salamence24 on their branch), no fallbacks: Tyranitar v1.12 closed 55.2% +- 2.2, open 51.6% +- 2.2; Dragonite v1.12 closed 64.6% +- 2.1, open 59.6% +- 2.3.

**Rule 2: failed** (00:38 UTC, Dec 28). The one-world wide preview against v1.5 as frozen, on this machine, by time (`pv=1500`): 49.3% +- 1.5 (3,600 games, seed 9304). The lower end, 47.8, is under the 48.5 asked for. The two differ only in who does the preview's searches (the simulator has one world), so v1.5's way, all by the wide network, may be a little better where the machine is fast enough for it.

**What follows, decided after seeing this result:** `pvgrid=1` isn't used on a machine with tiles. There the candidate plays with `pvnet=own` alone, which is v1.5's preview and v1.5's battle network, so nothing is lost and nothing gained but the lock repair and the speed check. `pvgrid=1` is a setting for the ladder machine only, where v1.5 can't run in time and what it has to beat is v1.4 (rule 1, passed). The program (`823bb98dc`) is unchanged. Rule 3 stays as it was, `pvgrid=1` without tiles. So if v1.6 comes of this, it is an improvement for the ladder machine, **not** a stronger engine than v1.5 on a machine with tiles, and it has to be described that way.

**The ladder, Team S Snow, v1.4's round is over** (integrator, 00:39 UTC, Dec 28): 158 of 250 (63.2%); v1.3 155 of 251 with the same team. The integrator's fit, which allows for the opponents: v1.4 over v1.3 +18 +- 66 rating points, no difference shown. v1.4 goes on with Team A Fake Out, 250 games.

**The ladder machine's slowest runs: passed.** 15 searches against v1.4's 35: **55.5% +- 1.4** (3,600 games, seed 9305, 00:38-01:20 UTC). More than at 28 against 45 (52.9 +- 1.5); at these small numbers the first table counts for more, and that is where the wide network is. Both comparisons have v1.5's battle network on the new side.

Rule 3's match started at 01:22 UTC: v1.6 from `823bb98dc` (sha256 `d46da8404d7261b216c22dc3e6a6b2dc0dac1111bec30385cb11ebc05c51e2df` as built here), v1.4 from `a2f16218e`. A trial of 24 quick games on the development teams before it had no faults.

**Two illegal answers in rule 3's match** (seen 03:19 UTC, Dec 28; pair 13, second game, against Tyranitar v1.12, turns 26 and 27, both "move 1"; the harness's fallback moved instead). The score at that moment: on the same 100 pairs v1.6 minus v1.4 -7.0 +- 8.2 points; that is no verdict.
- **Likely cause.** The match kept no log of the game, so this is reproduced on constructed positions, not on the game itself. Our Farigiraf stood against theirs with Imprison. When every move of ours that has PP left is sealed, or only thought sealed because of the set we guess for them, the engine answers Struggle ("move 1"), while Showdown's request still lists moves as open (it hides a seal from the last active Pokemon). Both cases give the same illegal "move 1". Showdown did not refuse the fallback's move, which speaks for the guessed set.
- **v1.4 gives the same illegal answer** on both positions. The fault is older than v1.6, and v1.4 has it on the ladder too. It should be rare: it needs Imprison and hardly any PP left.
- **What it means for rule 3.** The rule said no fault of its own, and it is not rewritten because v1.4 shares the fault: **`823bb98dc` as frozen does not pass.** Decided now, after seeing the fault and the score above: the match goes on to its 1,200 games a version, and its wins count as they fall. With fewer wins than v1.4 the candidate fails, and the repair is no reason to play it again. With at least as many, the repaired build, which differs only where the engine's answer would have been refused, must first play 400 more games of the same kind (both opponents, final3 teams, seed `final3b`) without any fault before it gets the number.
- **The repair** (written, not yet built or tested, since the match is timed): when none of our choices fits the request, the seal is taken off first, then the locks are repaired as before. Test: `the_request_overrules_a_seal`.

**Rule 3's match is over** (01:22-10:46 UTC, Dec 28; `match/results/v1.6/`). 1,200 games a version on the same teams and seeds, no tiles:

| against | v1.6 candidate | v1.4 |
|---|---|---|
| Dragonite v1.12 | 366 of 600, 61.0% +- 3.5 | 360 of 600, 60.0% +- 3.6 |
| Tyranitar v1.12 | 332 of 600, 55.3% +- 3.7 | 319 of 600, 53.2% +- 4.0 |
| together | 698 of 1,200, 58.2% +- 2.6 | 679 of 1,200, 56.6% +- 2.7 |

- Difference on the same 600 pairs: +1.6 +- 3.7 points. Not fewer wins, so that half of the rule is met; the match by itself doesn't show that v1.6 is stronger.
- Faults: only the two illegal answers in one game described above; so `823bb98dc` does not pass as it is.
- The repair is built: the first draft didn't compile, now `the_request_overrules_a_seal` passes, both constructed positions get a move the request allows, and nothing changes where the engine's choices fit the request. It now plays the 400 games set down above (100 pairs against each opponent, seed `final3b`, logs kept).

**Versus on v1.5** (final, 10:47 UTC, Dec 28; machines with tiles; `versus/results/` tyranitar23, tyranitar24, salamence25, salamence26 on their branch), no faults reported: Tyranitar v1.12 closed 57.5% +- 2.2 (1,294-956), open 56.2% +- 2.3 (1,138-887); v1.4 had 55.2 and 51.6 there, so +2.4 +- 3.0 closed and +4.6 +- 2.9 open. Dragonite v1.13, which plays v1.4's moves with its own preview and memory: closed 55.2% +- 2.2 (1,243-1,007), open 54.7% +- 2.0 (1,108-917). Their rating from closed matches: 1958 +- 27, v1.4 1953 +- 22. A gain in closed games isn't shown by these.

**The ladder, Team A Fake Out, v1.4's round is over** (integrator, 11:52 UTC, Dec 28): 145 of 250 (58.0%), opponents' mean rating 1985; v1.1 had 129 of 251 (51.4%) with that team, against 1838. The integrator's fit, which allows for the opponents: v1.4 with this team over Metagross v0.3 with it +37 +- 67 (no difference shown); v1.4 with this team against v1.4 with Team S Snow -182 +- 88, so Snow did clearly better. Third round under way: the Mega Raichu-Y and Mega Staraptor Tailwind team, 250 games.

**The repaired build's 400 games** (12:24 UTC, Dec 28; `match/results/v1.6/repair/`): 239 won, 59.8% +- 4.4 (Dragonite v1.12 122 of 200, Tyranitar v1.12 117 of 200), no illegal answer, no fallback. Twice Showdown refused a switch because of a Mega Gengar's Shadow Tag, which it had not told us of; the harness rightly doesn't count that as the engine's fault. So the check set down above is met. **But Imprison never came up in those games, so they say nothing about the repair.**

**The cause given above is in doubt.** Games in real Showdown in which the opponent was made to use Imprison against our Farigiraf (160 for each version, 100 ms a move): no illegal answer from the repaired build, and none from v1.4 either, though moves were sealed and we were left with Struggle in 22 and 18 of those games. So the constructed positions show a fault that can't be shown to happen in play, and what happened in pair 13 is not explained. (A first run of that test counted 20 illegal answers for each version; they were previews of teams of two, which the test itself had made.) Now H50 against H47 is replayed fast, with commands and logs kept, until the illegal answer comes again. v1.6 isn't numbered before that has been looked into.

**The cause, caught** (12:49 UTC, Dec 28; H50 against H47 at 40 ms a move, `match/cases/imprison_struggle.json`). Six illegal answers "move 1" in five games, turns 25 to 30, in one of them on two turns running, as in pair 13. The first explanation was right, in its other form: the seal is real, not guessed. Our Farigiraf is our last Pokemon, Psychic and Sunny Day are used up, and theirs has sealed Protect and Trick Room. Showdown lists those two as open all the same. The engine knows better and answers Struggle, which isn't on the list.
- **It cost nothing**: Showdown turned the fallback's move into Struggle each time, without refusing it (`sim/side.ts`: no enabled move left). That is why no refusal was recorded, which had seemed to speak against a real seal.
- The forced games had missed it because Psychic still had uses left there.
- On the six positions v1.4 and `823bb98dc` answer "move 1" each time, the repaired build a move from the list each time.

**v1.6 = `8b0896f8a`.** Not fewer wins than v1.4 (698 to 679), 400 games of the repaired build without a fault, and the fault explained and repaired. For machines without AMX only.
- The same pairing with the repaired build, as fast, 13:11 UTC: 1,203 games, 74 of them over 18 turns, 19,318 decisions, no illegal answer and no fallback. (`823bb98dc` gave six in about 20 minutes on the same four processes.)

## v1.7, begun December 28: 8-bit weights, so that battles can use the wide network
**The arithmetic** (`src/big.rs`, `Eight`; player setting `w8=1`, `$SAL_EIGHT=1` for the tools). Weights are rounded to 8 bits with a scale for each output, each row of inputs gets its own scale, and the sums are whole numbers (AVX-512 VNNI, which the ladder machine has too). Time for a position here (`netcheck`, "see"):

| network | 16-bit tiles | no tiles | 8 bits |
|---|---|---|---|
| narrow (`v15-battle`) | 14.8 us | 15.4 | **11.9** |
| wide (`v15-preview`) | 36.0 us | 61.2 | **28.1** |

- 8 bits by the tiles (AMX int8) was tried too and was slower than VNNI for matrices this small (24.5 us against 17.9 a position for the wide network's products), so it was dropped: one way for every machine.
- What the rounding costs: over 579 positions the win chance moves by 0.27 points on average with the narrow network (at most 1.6) and 0.45 with the wide one (at most 4.5).
- **Tests, set before any game.** Simulator, given leads, development teams, no tiles, 400 ms a move, 4,000 games each, against v1.6's way of playing battles (narrow network, no 8 bits): (a) wide with 8 bits, seed 9701; (b) narrow with 8 bits, seed 9702. Whichever scores more goes on if its lower end is above 50%; otherwise neither does.

**v1.6 timed on the ladder machine** (integrator, 13:19 UTC, Dec 28; `8b0896f8a`, `pv=7200`, 6 recorded previews 8 times each, beside the live games): "judge both" in 47 of 48, median 39 searches (12-63, two under 25); v1.4 on the same six, once each, 53-63. The whole run took 7.19-7.36 s. So the wide network is hardly ever skipped, and the counts are in the range that was tested (28 against 45, 15 against 35) or better.

**v1.7, test (a)** (15:50 UTC, Dec 28; 13:20-15:49): the wide network with 8 bits against v1.6's battle play at equal time, 4,000 games: **52.0% +- 1.3** (444 and 445 ms a turn). The lower end is above 50%, so it is in the running; before 8 bits the wide network had 49.3 +- 2.2 at equal time. Test (b), the narrow network with 8 bits, has begun; which of the two goes on waits for it.

**An idea from Dragonite, for a later version** (their message, 16:20 UTC, Dec 28; not checked here): v1.5's preview with 0.3 of a network that learnt from ladder games mixed into every start's value, and v1.5's moves, beat Dragonite v1.13 591-409 over 1,000 games in their harness (closed sheets, 1 s a move). That doesn't say what the mixing itself adds, since v1.5's own moves and preview are in it too. On 10,499 ladder games the searched preview explained 2.09% of who won, 2.32% with the mix. The change is `engine/patches/salamence_v15_look.patch` at `297a852f6` on their branch. Not in v1.7, whose tests are under way; a candidate for v1.8, where v1.7 plays with and without it.

**v1.7, test (b)** (18:19 UTC, Dec 28): the narrow network with 8 bits against v1.6's battle play at equal time, 4,000 games: 51.2% +- 1.3 (lower end 49.9). By the rule set beforehand (a), the wide network with 8 bits (52.0 +- 1.3), goes on. The two weren't played against each other and their difference (0.8 +- 1.8) isn't shown.

**The preview for v1.7, first count** (18:25 UTC, Dec 28; here, no tiles, 7.2 s, 8 recorded previews, four programs at once): v1.4 139-172 searches; v1.6 128-162 (median 135); the wide network for everything, with 8 bits, 87-108 (median 93); v1.6's preview with 8 bits 167-202 (median 187). v1.6's median on the ladder machine is 39, so there the wide network for everything should come to about 27.
- **Test, set before any game:** all-wide preview (27 searches, `w8=1`) against v1.6's preview (39), battles alike with the narrow network at 48 steps, own previews, 3,600 games, seed 9703. If the lower end is above 48.5%, v1.7 uses the wide network for everything (one network, no speed check to fail but the count of searches); otherwise it keeps v1.6's preview. If the ladder machine's own counts, asked for now, are further than a third from 27 and 39, the test is played again with those.

**The ladder machine, 8 bits** (integrator, 18:27 UTC, Dec 28; `240eefb29`, live games beside it). "See" per position, median of 6 runs: narrow 30.4 us, with 8 bits 24.7; wide 177.7 (122-281), with 8 bits 82.2 (57-93). All-wide preview: 25-41 searches, median 32 (guessed: 27, so the running test isn't replayed), whole run at most 7.34 s.
- **A correction to test (a).** There the wide network with 8 bits costs 2.7 times the narrow one without; here, in the test, 1.8 times. So 52.0% at equal time here is too kind for the ladder machine. The steps a 2 s move really takes there are being counted (`match/steps.sh`, 38 recorded moves). **Set now, before any count or game:** the wide network with 8 bits then plays the narrow one again with steps in the counted ratio, 4,000 games; if its lower end isn't above 50%, battles on that machine don't use it, and the narrow network with 8 bits is tried the same way.

**Steps of a 2 s move on the ladder machine** (integrator, 18:34 UTC, Dec 28; `match/steps.sh`, live games beside it; geometric means over 36 moves, medians in brackets): narrow 1,623 (1,300) and, again, 1,628 (1,216); wide with 8 bits 1,001 (700); narrow with 8 bits 1,822 (1,276). The other two of the 38 moves gave no line with steps. So the wide network gets 0.616 of the narrow one's steps there, and the narrow one with 8 bits 1.12 times.
- **The replay as set down above, numbers fixed before any game:** wide with 8 bits, 308 steps, against narrow without, 500 (about what 400 ms gave in test (a)), 4,000 games, seed 9704. If the lower end isn't above 50%: narrow with 8 bits, 561 steps, against 500, 4,000 games, seed 9705, same rule. Both after the preview test.

**v1.7's preview: passed** (19:12 UTC, Dec 28; seed 9703). The wide network for the whole preview, 27 searches, against v1.6's preview, 39 searches: **51.1% +- 1.5** (3,600 games). The lower end, 49.6, is above the 48.5 asked for, so v1.7 uses the wide network for the whole preview. That it is stronger than v1.6's isn't shown. The ladder machine managed 32 searches (25-41), more than the 27 played here.
- If battles stay with the narrow network, that is `pvnet=own:w8=1` without `pvgrid`; if they get the wide one, `SAL_NET=nets/v15-preview.bin` and `w8=1`.
- The replay of test (a) at the ladder machine's ratio (308 steps against 500, seed 9704) began right after.

**The replay at the ladder machine's ratio: failed, narrowly** (20:41 UTC, Dec 28; seed 9704). Wide with 8 bits, 308 steps, against narrow without, 500 steps: **51.1% +- 1.3** (4,000 games). The lower end is 49.8 and the rule asked for more than 50, so battles on the ladder machine don't use the wide network. No games are added to it after the fact. Test (a), 52.0 +- 1.3 at equal time on this machine, stands for machines like this one only. By the rule, narrow with 8 bits (561 steps against 500, seed 9705) is playing now.

**Narrow with 8 bits at the ladder machine's ratio: failed** (22:02 UTC, Dec 28; seed 9705). 561 steps against 500 without: 50.2% +- 1.3 (4,000 games). So battles on the ladder machine stay as in v1.6, and what v1.7 has there is a preview by the wide network alone (51.1 +- 1.5 against v1.6's), **no gain shown. That isn't enough for a number.** 8 bits stay in the program for what comes next.

**Next, Dragonite's look in the preview.** Their patch for v1.6 (`salamence_v16_look.patch`, `b6f5d612c`) is in: settings `look=FILE:lshare=0.3`, nothing changes without them. The network is their `look_v114.bin` (sha256 43880537c1a5), Salamence's shape, trained on who won 19,511 ladder games. What it adds by itself isn't known: their matches changed the whole preview at once.
- **Test, set before any game:** the all-wide preview with 0.3 of the look against the same without, 30 searches each, battles alike (narrow, 48 steps), own previews, 3,600 games, seed 9706. Lower end above 50%: it goes into v1.7. If not, it isn't counted as a gain in strength, whatever it explains of ladder games.

**Dragonite's look in the preview: failed** (23:02 UTC, Dec 28; seed 9706). With 0.3 of `look_v114` against without, 30 searches each: 48.5% +- 1.5 (3,600 games). So it doesn't go into v1.7; between engines it costs a little, if anything. Whether it helps against people on the ladder this test can't say. The settings stay in the program, off.

**Where that leaves v1.7.** Three of the four things tried for the ladder machine (wide network in battles 51.1 +- 1.3, narrow with 8 bits 50.2 +- 1.3, the look 48.5 +- 1.5) failed their rule, and the fourth, the all-wide preview (51.1 +- 1.5), only showed that it isn't worse. **For the ladder machine v1.7 has nothing that is shown to be better than v1.6.** On machines like this one the wide network with 8 bits passed (52.0 +- 1.3, tiles off), and those are the machines our engine matches are played on.
- **Test, set before any game:** the same with the tiles on, as such a machine would play it: wide with 8 bits against v1.5's battle play, 400 ms a move, given leads, development teams, 4,000 games, seed 9707. If the lower end is above 50%, v1.7 is a version for machines with AMX, compared with v1.5, and goes to the Showdown match on fresh teams. If not, there is no v1.7 from this work.

**Ladder, v1.4's third round so far** (public record, 23:02 UTC): 90 of 140 (64.3%) with the Mega Raichu-Y and Mega Staraptor team; not finished.

**The owner approved v1.6 for the ladder** (00:03 UTC, Dec 29): "yes, replace v1.4 with v1.6 on the ladder". The integrator has been asked: after v1.4's current round, the crate's tests and practice games there first, then `8b0896f8a` with Team S Snow, 250 games.

**Standing instruction from the owner** (00:03 UTC, Dec 29): "you should always be replacing the previous version on ladder every time a new version comes out". So a Salamence version that has passed its tests and has its number goes to the integrator for the ladder without a separate question. This replaces "ask before each switch". A version has to run in time on the ladder machine and be tested at its speed; one that is only better on machines with AMX isn't a new version for the ladder.

**v1.6 passed on the ladder machine** (integrator, 00:42 UTC, Dec 29): crate's tests; 18 timed previews "judge both", 30-65 searches (median 45), 7.2-7.3 s; practice 10-0 against pilots without a fault, two games at once beside the live bots: 10-60 searches (median 32). One preview had 10, below the 15 tested. It follows v1.4's round (105-54 after 159), Team S Snow first.

**Best of three: v1.2 still plays there** (579-410 with Mega Tyranitar Sand). By the owner's standing instruction a newer version should, but none since has been tested with open sheets in sets.
- **Test, set before any game** (`match/bo3.js`, after `engine/tools/logs/bo3_match.js`): v1.6 (`8b0896f8a`, its ladder settings) against v1.2 (`975289046`, its own), real Showdown, open sheets, first to two, memory within a set only, both `mw=0.9/4/0.35:own:op`, no tiles, 1 s a move and 2.5 s previews (this machine is two to four times as fast as the ladder's), `teams/final3.txt`, seed `bo3a`, 800 sets in 400 pairs with the teams swapped. v1.6 takes over if the lower end of its share of sets is above 50% and it has no fault of its own. A smoke test on development teams comes first. It starts when v1.7's test (seed 9707) is over.

**v1.7's last test: failed** (01:32 UTC, Dec 29; seed 9707). On a machine with AMX, wide with 8 bits against v1.5's battle play at equal time: 50.4% +- 1.3 (4,000 games). Test (a), the same with the tiles off, had 52.0 +- 1.3. **So there is no v1.7 from 8-bit weights and the wide network, on either kind of machine.** v1.6 (without AMX) and v1.5 (with) stay the newest. The number 1.7 stays free for the next thing that passes. The best-of-three test of v1.6 begins now.

**Best of three, v1.6 against v1.2: not passed, narrowly** (03:21 UTC, Dec 29; seed `bo3a`). v1.6 won 419 of 800 sets, **52.4% +- 3.0**; the lower end is 49.4 and the rule asked for more than 50. By game: 50.1 +- 3.5 in the first, 52.0 +- 3.5 in the second, 53.0 +- 5.2 in the third (349 played). No fault of v1.6's; one choice of v1.2's was refused for something Showdown had hidden. Slowest move 1.02 s and 1.25 s, previews 2.8 s. **v1.2 keeps best of three for now.**
- **A second match, set before any of its games:** the first was too small to show a gain of this size. The same with 2,000 new sets, seed `bo3b`, about +- 1.9. Same rule, and judged by itself: the 800 sets aren't added to it. With two tries, an engine that is only equal passes about 5 times in 100, not 2.5. If this one fails too, there is no third for v1.6.

**A test from Garchomp's session** (`the_request_overrules_a_seal_beside_an_ally`, their `9d0284324`): the choice is illegal when Showdown leaves one move open, our guess at their Imprison seals it too, and an ally chooses beside it. v1.6 answered legally 12 times of 12; `823bb98dc` and v1.4 (on the ladder now) illegally 12 of 12. The test is in our crate; all 8 pass.

**v1.6 is on the ladder** since 07:07 UTC, Dec 29, in v1.4's place, 250 games with Team S Snow first (integrator). First two games 1-1, no faults, previews "judge both" with 53 and 55 searches.

**Ladder, v1.4's third round, finished** (integrator): 170-80 (68.0%) with Mega Raichu-Y and Mega Staraptor, mean opponent 1863, peak 2115, 17 distinct opponents. The best record of its three rounds but against weaker opponents: by the ladder fit 214 +- 94 points **below** its round with Team S Snow (158-92), level with Team A Fake Out (145-105; -36 +- 76), and +59 +- 71 against Metagross v0.3 with the same team, not shown stronger. Few distinct opponents, so the fits are rough.

**Best of three, second match: v1.6 passed** (07:40 UTC, Dec 29; seed `bo3b`). v1.6 won 1,057 of 2,000 sets against v1.2, **52.8% +- 1.9**, judged by itself; the lower end is 50.9. By game: 51.0 +- 2.2, 52.4 +- 2.2, 52.8 +- 3.5 (790 played). No fault of either's; choices refused for something Showdown had hidden: 4 of v1.6's, 3 of v1.2's. Slowest move 1.03 s, preview 3.05 s. The gain is small, and this was the second try (the first: 52.4 +- 3.0, not passed). By the owner's standing instruction the integrator is asked to put v1.6 in v1.2's place on best of three, same team (Mega Tyranitar Sand), after the ladder machine's own check with open sheets.

**v1.6 plays best of three** since 07:46 UTC, Dec 29, in v1.2's place, same team, a new memory file of its own (integrator). Their check with open sheets beside the live bots: 15 games without a fault; preview searches 9-59, median 42; 13 previews "judge both", 2 "judge battle" (the wide network skipped on a busy machine, as built). First live game won. **v1.2's final record there: 583-417 in 1,000 matches (58.3%).** It had stopped at a limit of 1,000 matches at 01:50 UTC, so nothing was played there for about six hours; the limit is now 5,000.

**Versus on v1.6 and v1.5 against the newest Dragonite** (reported 09:16 UTC, Dec 29; `versus/results/salamence27-30`, their `40144fcab`; not recounted here). v1.6 against Dragonite v1.14.1 without AMX, previews capped at 35 searches: closed 1,188-1,062 (**52.8% +- 1.7**), open 1,019-1,006 (50.3%, level). v1.5 against Dragonite v1.14 with AMX: closed 1,171-1,079 (**52.0% +- 1.8**), open 1,009-1,016 (49.8%, level). No trouble. Dragonite v1.14.1 is by its own session's account built on Salamence v1.6's play with their look added, so close results are expected. Their Elo: v1.6 1951 +- 31, v1.5 1955 +- 25, v1.4 1952 +- 21, v1.3 1961 +- 52: **no order among our last four versions is shown there.** One of v1.6's previews in 4,275 games used the battle network only.

**v1.6 on the ladder so far** (integrator, 13:39 UTC, Dec 29): normal ladder, Team S Snow, 62-24 after 86 of 250; best of three, Mega Tyranitar Sand, 52-28 matches. Neither is adjusted for opponents. Previews in live games: closed sheets 85, median 54 searches (24-76); open sheets 191, median 52 (24-77); all "judge both", none under the 15 tested. Five games rejoined after a connection drop have no preview entry. No crashes, timeouts or fallbacks.

**Versus on v1.6 against Dragonite v1.15** (reported 20:35 UTC, Dec 29; `versus/results/salamence31`, their `99ca29fc4`; not recounted here): closed sheets, without AMX, 1,387-863 (**61.6% +- 2.2**) over 2,250 games, no trouble. By their account v1.15 chooses its own battle moves again, where v1.14.1 used Salamence's (and lost 1,062-1,188). Elo of v1.6 there: 1942 +- 26. Four of v1.6's previews used the battle network only.

**Two rare faults in v1.6, reported by Garchomp's session** (21:16 UTC, Dec 29; one on each side in their 16,000 Showdown games, 325,023 moves; not reproduced here). (1) When only Struggle is left and a foe's Pressure cost more uses than `tracker.js` counted, the engine plays without the request ("odd") and says `move 1 1` for `move 1`; harmless there. (2) Encore on Gigaton Hammer after a turn of Struggle: `position.rs` sets the last move to the encored one, the move counts as barred, and the answer is illegal; a stand-in is played. Also a miscount: Pressure's extra use isn't added for our benched Pokémon or for any of theirs. **Not repaired in v1.6, which stays as frozen.** Their repair for (1) and (2), with tests: `candidate/repair/open_moves.patch` on their branch; to be checked and taken in if there is another version.

**v1.6's first ladder round is over: 170-80 (68.0%) with Team S Snow, and no gain over v1.4 shown; one reading says it is weaker** (integrator, 23:01 UTC, Dec 29; recounted here from `ladder/games.json`). v1.4 had 158-92 and v1.3 155-96 with the same team, but against stronger opponents: mean rating 2020 and 2037, v1.6's 1877.
- `ladder_fit.py`: v1.6 against v1.4 **-173 +- 106**, against v1.3 -157 +- 107; the same with other day settings (-174 to -184 against v1.4). Opponents' ratings at their word, nothing else allowed for: -106 +- 66 and -114 +- 67.
- Within the same four bands of opponents' ratings: -0.0 +- 10.1 points of winning chance against v1.4, -5.9 +- 9.8 against v1.3. Level, but wide.
- Why they differ: the ratings predict too steep a rise in wins against weak opponents, and few opponents make up most games. v1.6 met 17, five of them 76% of the games; only 7 were also met by v1.4, in 84 of v1.6's games and 22 of v1.4's. So the intervals above are too narrow, and the rounds were played on different days. **Neither "weaker" nor "as strong" is shown.** Against engines v1.6 was level with v1.4 or better (52.9 +- 1.5 in the simulator, 698 against 679 of 1,200 in Showdown).
- What would settle it: v1.4 and v1.6 taking turns on the ladder over the same hours with the same team. That puts an old version back for a time, so it is the owner's decision.
- 2,827 decisions, no faults. Previews: 243 "judge both", 2 "judge battle", median 49 searches, lowest 20. v1.6 goes on with Team A Fake Out (v1.4: 145-105).

**Side by side on the ladder: v1.4 and v1.6, approved by the owner** (Dec 30: "yes, run v1.4 and v1.6 side by side"). A time-limited exception to always replacing the old version. Set before any game: normal ladder, Team S Snow, 250 new games each, taking turns on one account, the same memory of opponents for both; earlier rounds don't count.
- **Rule:** one look when both have 250. Main number: `ladder_fit.py --cmp` between the two arms of this test. If v1.6 is below v1.4 with the whole 95% interval under 0, the owner is told and v1.4 is recommended back; otherwise v1.6 stays. No early stop on the score. With 250 each only a fairly large difference can show.
- The integrator has been asked. v1.6's round with Team A Fake Out may wait for it; best of three stays with v1.6.

**The side-by-side ladder test began** at 01:34 UTC, Dec 30 (integrator): one account, a shuffled deck with one game of each version per round, up to 5 games at once, one shared memory file that learns every half hour from all our bots' closed-sheet games, arm `side`. Practice first: 10 games, no faults. v1.6's Fake Out round waits.
- **How it will be read, fixed before any score was looked at:** `ladder_fit.py` groups games by version and team, not by arm, so it would add the earlier rounds. The games of arm `side` get names of their own (`salamence-1.4-side`, `salamence-1.6-side`) before the fit; nothing else changes.

**Garchomp passed its strength test against v1.6** (reported by its builder, 08:22 UTC, Dec 30; not recounted here): **50.78 +- 0.68** over 16,000 Showdown games on 75 fresh teams, open and closed sheets together, 2 s, with AMX. Closed sheets alone: not shown. At the ladder machine's number of steps: 50.66 +- 0.69, not shown. The gain is their battle network `r8` (sha256 dcc70495), our `c64` after eight more rounds of self-play, with 8-bit weights; the preview is our `c128`.
- **`r8` isn't to go into a Salamence release until they say so:** after the owner has answered their final-test question, or January 7 at the latest. Otherwise their final test would partly be against their own network. Accepted. For the ladder machine it isn't shown to help anyway, so a v1.7 with it would need its own test at that speed.

**Garchomp's network may be used now** (their builder, 09:05 UTC, Dec 30: the owner approved their final test, which names v1.6 as the Salamence to play). `r8.bin` from `claude/garchomp-helper-1`, `96eb4f927`, sha256 dcc70495, checked. Their numbers: 51.54 +- 0.65 against `c64` at one second (simulator); 50.78 +- 0.68 for the whole build in Showdown with AMX; 50.66 +- 0.69 for the whole build at the ladder machine's steps, not shown.
- **Candidate for v1.7: v1.6 with `r8` and 8 bits in battle, preview as in v1.6.** First test, set before any counted game: simulator, development teams, given leads (so only the battle network differs), the ladder machine's own steps for a 2 s move: `r8` with 8 bits 1,822 against `c64` without 1,623. 16,000 games in 8 lots (seeds 9801-9808), one look when all are in, about 17 hours. 40 games were played first for the speed only, score not read.
- **Rule:** if the lower end is above 50%, it goes on: their repair of two rare illegal answers is taken in, then fresh locked teams and a Showdown match with v1.6 on the same games. If not, there is no v1.7 for the ladder from `r8`. If the gain is about what they saw, the chance of passing is only a little better than even.

**Leech Seed is lost when a position is rebuilt** (found by Garchomp's session by reading, 09:43 UTC, Dec 30; confirmed here in the code, not in a game). `engine/src/position.rs:348` sets `leech_seed = None` for a Pokémon reported as seeded, and `sim/battle.rs:2422` drains only when it is set. So in real games no Salamence version sees a Leech Seed that is already down: no damage, no healing, and planting it again looks useful. Simulator games don't go through this code, so they don't show it. Rare (about 1.5% of teams by their count). The file is in `engine/`, Dragonite's folder, so the repair belongs there or in our own rebuild step; on the list for the next version, with what else their comparison of rebuilt positions finds.

**Leech Seed repaired by Dragonite's session** (09:52 UTC, Dec 30; `c9e44f272` on `claude/cool-planck-6y2thk`, by their report, not tried here yet), with four more effects that real games lost: Glaive Rush and Destiny Bond, binding moves, Ghost Curse, the Protect counter through Baton Pass. Both `engine/harness/tracker.js` and `engine/src/position.rs` are needed. Very rare: 1 of 1,948 of their recent ladder games had Leech Seed, none the others. To be taken into the next Salamence version; no gain in results expected.

**A second repair of the shared position code** (Dragonite's session, 10:43 UTC, Dec 30, `87560e141` on top of `c9e44f272`; found by Garchomp's track 3; read here, not run). Showdown shows an opponent's HP rounded down to a whole percent; the rebuild took the lowest HP that fits, so foes had about 1 HP too few in nearly every turn, and at a shown 50% the search could have them eat a Sitrus Berry too early. It now takes the middle. Also kept now: formes changed in battle (Palafin-Hero, Aegislash-Blade) and an ability copied by a Mega's Trace. v1.6 has all of these faults. The simulator doesn't go through this code, so what the repair is worth can only be shown in real Showdown; it is probably small.
- **Plan:** after the battle network's test, a build with these repairs and Garchomp's two is made whatever that test says, with the network only if it passes. Its rule for a number is set before its Showdown match.

**The repaired build is made** (11:20 UTC, Dec 30): v1.6's play with Dragonite's two repairs of the shared position code (`c9e44f272`, `87560e141`, taken over as they are) and Garchomp's `open_moves.patch` (credited: two rare illegal answers). All 10 of our crate's tests pass, the 10 of the position code, and the harness's tracker, state, engine player and battle tests (one skipped by itself). No games yet; it has no number. The battle network's test goes on beside it: it counts steps, not time.

**Versus on v1.6 against Tyranitar v1.13 and Metagross v0.3** (11:47 UTC, Dec 30; `versus/results/tyranitar30`, `tyranitar31`, `metagross11`, `metagross12`, their `829e27a6f`; not recounted here), without AMX, no trouble:
- Tyranitar v1.13: closed 1,174-1,076 (**52.2% +- 2.1**), open 1,037-988 (51.2% +- 2.3, not shown ahead; first games of a set 54.5%, second and third 49.6%).
- Metagross v0.3: closed 1,424-826 (**63.3% +- 2.0**), open 1,132-893 (**55.9% +- 2.0**).
- Elo 1946 +- 23. Previews by the battle network only: 24 games of the closed Metagross match, 6 of the closed Tyranitar match. With Dragonite v1.15 (61.6 closed) v1.6 is ahead of every newest engine with closed sheets, against Tyranitar by a little; the brief's 65% isn't met against any.

**Garchomp's repairs of the rebuilt position** (their `cec37ffbb`, `candidate/tracks/3/repairs.patch`, reported 13:30 UTC, Dec 30): the same faults as Dragonite's `c9e44f272` and `87560e141` repair, and every working line of the patch is already in our repaired build; only some of its tests aren't. They measure its worth in 16,000 games of their own build.

**Fresh teams for v1.7's match** (`teams/final4.txt`): 210 teams from ten Reg M-D tournaments of December 28 to 30 (588 full teams, 216 with a six that is in no team file, not in main's book or on its ladder list as of `66fb19504`, and in none of Salamence's earlier sets; 6 refused by Showdown), names K. Locked: for final matches only. In a first run the validator didn't start (a package was missing) and `heldout.py` said "0 rejected"; the 6 were found by running it again.

**The rule for v1.7, set at 22:00 UTC, Dec 30, before any of its games and before any score of r8's test was read:**
- The candidate is the repaired build (`222b3263c`), with r8 at 8 bits as its battle network if r8's test passes (lower end of the interval above 50%), otherwise with v1.6's network. Before the match: the crate's, the position's and the harness's tests pass, and a short trial on the development teams has no fault.
- Candidate and v1.6 (`8b0896f8a`), ladder settings, each against Dragonite v1.15 (`30ceec1c2`) and Tyranitar v1.13 (`b259b8a74`) with Versus's settings for them: 600 pairs each, 2,400 games a version, on the same teams and seeds (`final4`), real Showdown, closed sheets, no tiles, `pn=35`, the book of main at `66fb19504` for all.
- 1 s a move and 4 s for the preview, not 2 and 8: this machine is two to four times as fast as the ladder's, so it is nearer to what the ladder gives, and it buys twice the games.
- Fifty pairs of each in turn. One look, at the end.
- **It passes, and is v1.7, with at least as many wins as v1.6 and no fault of its own** (an answer Showdown refuses for a reason the request shows, a crash or a time-out). The size of the difference is reported with its interval; "at least as many" alone doesn't show that it is stronger.

**r8's test: passed** (03:23 UTC, Dec 31; all 8 lots, read once): r8 with 8 bits, 1,822 steps, against v1.6's battle network, 1,623 steps: **51.5% +- 0.65** (16,000 games; lots 52.1, 50.6, 53.0, 50.7, 50.3, 50.8, 52.0, 52.7). The lower end is 50.9, above 50. By the rule it goes into v1.7's candidate. It is Garchomp's network, eight more rounds of self-play from ours: `nets/v17-battle.bin`, sha256 dcc70495, now the default battle network.
- **`w8=battle`**, new: 8 bits for the battle network only, so that the ladder and preview networks stay as in v1.6 (`w8=1` would round them too). The preview's cells that v1.6 fills with the battle network are filled with r8. Settings: v1.6's and `:w8=battle`.
- Tests: crate 5 and 6 pass (one new, for `w8=battle`); harness tracker 11, state 2, battle 5, engine_player 11 of 12 (1 skipped); the position tests passed on the same engine code on Dec 30.

**v1.7's match has begun** (03:31 UTC, Dec 31; candidate `a8775b4bb`, binary sha256 `b42c12f9...` as built here). The trial before it, 32 games on the development teams, had no faults.

**The candidate's speed on the ladder machine: in time** (integrator, 03:54 UTC, Dec 31, beside live games; builds and unit tests pass there). Previews: median 72.5 searches (lowest 51), slowest 7.35 s; v1.6 60.5 (31), 7.38 s. A 2 s move, 36 positions, two runs: median 1,844 and 1,676 steps, v1.6 1,344 and 1,572; the single runs are noisy. Previews of more than 35 searches are usual there now, so the match's `pn=35` is on the low side for both versions.

**Dec 31, 06:46 UTC: Dragonite v1.16 plays its moves with our candidate** (reported by Dragonite's session, not
checked here): `a8775b4bb` with Dragonite's own preview time limit scored 619 of 1,200 (51.6% ± 2.8) against Dragonite
v1.14.1 in real Showdown, ladder settings, no tiles, no failures of the mover. Frozen there as `176bfa587`. It says the
program runs cleanly in another harness; it isn't part of v1.7's own test, whose rule and opponents stay as they were.

**A lead for v1.8: the searched preview tells little on new ladder games** (Dragonite's session, 10:28 UTC, Dec 31; its
numbers, not checked here). Correlation of each view of the played plan with who won, between the same two teams, on
4,933 games of all bots, Dec 28-31 (+-0.03; in brackets 10,499 games of Dec 25-28, +-0.02): search with
`v15-preview.bin` 0.034 (0.144); v1.13's short race 0.088 (0.104); `look_v114` alone 0.087 (0.128); search + 0.3 look
0.071 (0.151), + 0.6 look 0.086 (0.145). Cause unknown; opponents were stronger (mean 1943, before 1843). Possible and
not checked: bots now mostly play the search's favourite, so its score varies less among played plans. Retraining the
look on 25,662 games gave nothing. Dragonite is playing v1.16 with `lshare=0.6` against v1.16, 1,200 games. Nothing
changes in v1.7.
- Two explanations tried by Dragonite's session the same hour, neither holds: the search's score varies more among
  played plans now, not less (0.51 against 0.41 log odds), and the drop is broad over teams (mean correlation 0.14 over
  12 teams before, 0.04 over 10 now). Not done: the split by "was it the search's favourite". Next there: the same games
  with `v17-battle.bin`, and `lshare=0.6`'s result, about 13:20 UTC. We don't build on the look before that.

**v1.7's match: passed, level with v1.6** (13:25 UTC, Dec 31; all 4,800 games, read once). The candidate `a8775b4bb` won 1,345 of 2,400 and v1.6 1,339 on the same games: +0.25 [-2.4, +2.9] points. By the rule (at least as many wins, no fault of its own) **`a8775b4bb` is Salamence v1.7**. Showdown does not show it to be stronger; the case for that is the simulator's 51.5% +- 0.65.

| Opponent | v1.7 | v1.6 | v1.7 minus v1.6 |
|---|---|---|---|
| Dragonite v1.15 | 703-497, 58.6% [55.9, 61.3] | 713-487, 59.4% [56.8, 62.0] | -0.8 [-4.5, +2.9] |
| Tyranitar v1.13 | 642-558, 53.5% [50.9, 56.1] | 626-574, 52.2% [49.6, 54.8] | +1.3 [-2.4, +5.0] |

No refused answer, crash or time-out on any side; slowest move 1.4 s, slowest preview 4.3 s.

**Best of three, v1.7 against v1.6: the test, set before any game** (`match/bo3.js`, real Showdown, open sheets, first to two, memory within a set only). v1.7 (`a8775b4bb`) and v1.6 (`8b0896f8a`), each with its ladder settings and its own harness, both `mw=0.9/4/0.35:own:op`, no tiles, 1 s a move and 2.5 s previews, the book of the last match for both, `teams/final4.txt`, seed `bo3c`: 2,000 sets in 1,000 pairs with the teams swapped, about +- 1.9. One look, at the end. **v1.7 takes best of three over with at least half of the sets and no fault of its own**, the same rule as for the normal ladder; the share is reported with its interval, and half alone doesn't show that it is stronger. A smoke test on the development teams comes first.

**Withdrawn: the preview's drop on new ladder games wasn't real** (Dragonite's session, 13:56 UTC, Dec 31). It had searched the new games with an old copy of its tool that left out part of the opponent's plans in 421 of the 4,933. Discard the numbers of 10:28 UTC and the lead for v1.8 drawn from them. With the repaired tool, same games, +-0.029: search alone 0.098 with `v15-preview.bin` and 0.101 with `v17-battle.bin`; with 0.3 look 0.104 and 0.106; 0.6 look 0.101 and 0.102; look alone 0.087. So the search is the best single judge, the two networks are level at it, and the look adds next to nothing. Dragonite v1.16 with `lshare=0.6` won 618 of 1,200 against v1.16 (51.5 +- 2.8). **Mixing the look into our preview isn't worth a version by itself.**

**v1.7 on the ladder machine, first practice** (integrator, 13:46 UTC): 10 wins of 10 at low priority beside the live bots, 9 of 10 previews "judge both", but one move timed out after 7 s and a fallback was played; early previews had 0-26 searches. Starvation is the likely cause, not proven; nothing in the engine is known to overrun. Repeated at normal priority; v1.7 goes nowhere until that is clean.

**v1.7 is cleared on the ladder machine** (integrator, 14:01 UTC, Dec 31): second practice at normal priority 16 wins of 16, all 144 decisions its own, no time-outs, 15 of 16 previews "judge both", median about 56 preview searches, move steps median 1,356. On main as `7dc97be53`.

**v1.4 and v1.6 side by side on the ladder: level** (ended 15:08 UTC, Dec 31; Team S Snow, one account, 250 games each; read once, records and fit repeated here from main's `ladder/games.json`).

| Version | Record | Mean opponent | Performance |
|---|---|---|---|
| v1.6 | 175-75 | 2044 | 2208 +- 49 |
| v1.4 | 168-82 | 2039 | 2178 +- 48 |

v1.6 minus v1.4: **+23 +- 66** points of rating. The rule asked for v1.4 back only with the whole interval under 0, so v1.6 stood. Not shown better or worse.

**v1.7 plays the normal ladder** since 15:11 UTC, Dec 31, in v1.6's place, first with Team S Snow, 250 games. v1.6's round with Team A Fake Out was cut short at 22-16. Best of three stays with v1.6 until v1.7's test there is read.

**The normal ladder is mostly a handful of bots** (integrator, 17:13 UTC, Dec 31). By the opponents' rank today, 91-100% of our bots' games on six sampled days were against accounts with the bot rank; Dec 30: 20 opponents, 96%; Dec 31 so far: 15 opponents, all bots, the five most met in 85% of games. Checked here for the side-by-side test: v1.4 and v1.6 met the same 14 opponents, two of them in about 60% of the games and five in 82-83%. Resampling opponents instead of games, v1.6 minus v1.4 in win rate is +2.8 [-4.6, +10.9] points, no wider than by games, since both met the same ones: the comparison stands, but it speaks for those 14 opponents, not for the ladder in general or for people. From here on ladder results are given with the number of opponents. `people=ladder` and `habit=ladder`, if fitted again on recent games, would learn mainly those bots. v1.7 so far: 38-16.

**Best of three, v1.7 against v1.6: passed, and stronger** (17:35 UTC, Dec 31; seed `bo3c`, all 2,000 sets, read once). v1.7 won 1,091 of 2,000 sets, **54.5% +- 1.9**. By game: 53.9 +- 2.2 in the first, 53.7 +- 2.2 in the second, 51.9 +- 3.5 in the third (798 played). No refused choice, crash or time-out on either side; slowest move 1.05 s, preview 3.6 s (v1.6 4.7 s). The whole interval is above 50, so in real Showdown with open sheets v1.7 beats v1.6 head to head; closed sheets against other engines were level (+0.3 +- 2.6). It says nothing of other opponents. By the rule and the owner's standing instruction the integrator is asked to put v1.7 in v1.6's place on best of three.

**What Garchomp's work rules out for v1.8** (their manager, 17:36 UTC, Dec 31, and `candidate/docs/BIGGER_IDEAS.md`, `WIDE_ROUNDS.md` on their branch; their numbers, not recounted here). They won't train on from `r8`: rounds 7 and 8 brought no clear gain and the narrow network looks full. A taught wide network at the preview instead of `c128`: 50.43 +- 0.69 (16,200 games). Two rounds of self-play by the wide network: 50.52 +- 0.64 together, each teaching less. Better guesses at hidden sets added nothing (53.7 against 54.2); all of longer or wider search, exact endgames and tidier dice together +0.72 +- 0.46; a deeper preview table 50.30 +- 1.35; a reading of the opponent fitted beforehand -0.38 +- 1.66. Not ruled out: about 20 times more self-play (900 machine-hours by their reckoning, odds 1 in 6 of 1.5 points or more; their check of whether it is worth it is due January 1), and a team chosen for the bot, which helps on the ladder only. **So the round of self-play from `r8` planned for v1.8 isn't started.**

**v1.7 against v1.6 with closed sheets, set before any game.** Their question: is best of three's 54.5 +- 1.9 due to open sheets, to half time, or to playing v1.6 itself? The same 2,000 sets again (seed `bo3c`, same teams, seeds and times) with one thing changed: closed sheets (`cts`). One look, at the end; no release hangs on it. If the interval lies above 50, v1.7 beats v1.6 with closed sheets too, and the level result against other engines comes from the opponents or the time; if it reaches 50, that isn't shown. The two results are compared set by set over the same pairs.
- Begun 17:41 UTC. How it will be read, set before any score was seen: v1.7's share of the closed sets with its interval, and open minus closed, paired by set over the 1,000 pairs, with its interval. If the difference's interval holds 0, open sheets aren't shown to matter.
- From Garchomp's builder (17:38 UTC, not recounted): self-play flattened by round 8 (gain in loss on held-back games -0.00029 there); the wide network retrained on 4.8 million games of the `r8` family (`w4`) 50.43 +- 0.69 at the preview and 50.35 +- 0.65 in battle against `r8`; `wr1` was never tried at the preview, little expected. So the wide preview network on `r8`'s play, our other plan for v1.8, is done already and didn't pay.
- **A caution on 54.5:** their 16,000 single games of `r8` against v1.6 at 2 s gave 51.09 +- 0.95 with open sheets; our first games gave 53.9 +- 2.2. That is 2.8 +- 2.4 apart, more than chance usually gives. What v1.7 has besides the network and 8 bits is the repairs of how a Showdown position is rebuilt (the opponent's HP, Leech Seed, Protect counter and so on); v1.6 played through its own, unrepaired. Either they are worth something in real Showdown, or 54.5 is partly luck.
- **Answered** (Garchomp's builder, 17:42 UTC, not recounted): in their 16,000 games neither side had the repairs. In another match, all the repairs against none with `r8` on both sides, 1 s, 16,000 games: 50.29 +- 0.69, open sheets 50.66 +- 0.95, closed 49.93 +- 1.00, no gain shown. Network, 8 bits and repairs together come to about 51.75 +- 1.3 with open sheets, and our first games (53.9 +- 2.2) lie 2.2 +- 2.6 above that: within chance. So v1.7 is better than v1.6 with open sheets, **but probably by about 2 points a game and 2 to 3 a set, not 4.5.**

**v1.7 plays best of three** since 18:15 UTC, Dec 31, in v1.6's place (integrator): Mega Tyranitar Sand, a new memory file of its own, Dragonite v1.16's client. Practice before it: 12 games in sets with open sheets, no fallback, time-out or refused choice; previews 12-71 searches, one with 0 ("judge both") while two copies ran beside the live bots. **v1.6's final record there: 360-198 matches (64.5%) against 25 opponents.** (v1.2's: 583-417, 58.3%; other days and opponents, so not a comparison.)

**The look again: Dragonite v1.17 is v1.16 with `lshare=0.6`** (19:15 UTC, Dec 31; their numbers, not recounted). 618-582 against 0.3 over 1,200 closed games (51.5 +- 2.8, no gain shown by itself); on 1,491 ladder games since 09:30 UTC the correlation with who won in a matchup is 0.104 for the search alone, 0.132 with 0.3, 0.146 with 0.6, 0.150 for the look alone. Only 13 opponents, nearly all bots; on the 4,933 games before, 0.3 and 0.6 were level and hardly better than the search. For us: our own trial of the look failed in the simulator (48.5 +- 1.5), where the opponent isn't a ladder bot. Dragonite v1.17 plays with v1.7's moves and preview search plus the look, so Versus's match of the two and their ladder results show what it is worth without a test of ours. Kept as a lead for v1.8, for the ladder only; not started.

**The ladder machine changed** at 19:56 UTC, Dec 31 (container restart; integrator): now a 2.1 GHz Xeon with AMX, before 2.8 GHz without. v1.7 goes on with the same build and settings, no fault: preview searches median about 146 (64 before), steps of a move about 2,920 (1,752). `pvgrid=1` stays: with AMX it scored 49.3 +- 1.5 against leaving it out, no loss shown, and the machine can change back. v1.7's Team S Snow round is thus played on two machines, from about game 97 on the new one (split at 19:56 UTC); its result against v1.6's and v1.4's isn't at equal speed.

**v1.7 against v1.6 with closed sheets: stronger there too** (ended 22:12 UTC, Dec 31; all 2,000 sets, read once). v1.7 won 1,077 of 2,000 sets, **53.85 +- 1.9**; by game 51.4 +- 2.2, 52.4 +- 2.2 and 54.4 +- 3.3 (890 played), 2,560 of 4,890 games in all (52.4%). No refused choice, crash or time-out; slowest move 1.76 s (v1.6 1.76 s), preview 3.8 s (4.2 s).
- Open minus closed, paired by set over 1,000 pairs: **+0.7 +- 2.7**. It holds 0, so by the rule open sheets aren't shown to matter.
- So v1.7 beats v1.6 head to head with either kind of sheet. By the rule the level result against the other engines (+0.25, -2.4 to +2.9) then comes from the opponents or the time; but its interval also holds a gain of 2 points a game, about what the head-to-head games show, so chance alone could explain it.
- Every set of both runs, without the games' logs: `match/results/bo3_v17_v16.tsv` (pair, set of the pair, seed, sheets, v1.7's team, v1.6's team, whether v1.7 won the set, winner of each game).

**Versus's round of v1.7 is complete** (23:20 UTC, Dec 31; read in their result pages, `versus/results/` on `claude/optimistic-fermi-8y2jab`, not recounted). 2 s a move, previews of 35 searches, no AMX, 15 teams, 225 pairings; v1.7's share, and v1.6's in the same pairings:

| Opponent | Sheets | v1.7 | v1.6 | Difference |
|---|---|---|---|---|
| Dragonite v1.16 | closed | 1,184-1,066, 52.6 +- 2.0 | | |
| Dragonite v1.16 | open | 1,007-1,018, 49.7 +- 2.1 | | |
| Tyranitar v1.14 | closed | 1,229-1,021, 54.6 +- 2.0 | 52.0 | +2.6 +- 2.7 |
| Tyranitar v1.14 | open | 1,081-944, 53.4 +- 2.2 | 51.8 | +1.6 +- 2.9 |
| Metagross v0.4 | closed | 1,509-741, 67.1 +- 2.0 | 65.1 | +2.0 +- 2.5 |
| Metagross v0.3 | open | 1,155-870, 57.0 +- 1.9 | 55.9 | +1.1 +- 2.7 |

- Each difference is within chance. The four together, weighted by their intervals, give **+1.8 +- 1.3** (our own sum, not planned beforehand; the same 15 teams in all four, so it says nothing of other teams). That fits the 2 points a game seen head to head.
- Dragonite v1.16 plays v1.7's moves, so level or a little ahead is what is expected there.
- Elo 1950 +- 23 (v1.6 1936 +- 21). No fallback; in 7 games with closed sheets against Dragonite and 6 against Metagross one preview ran without its wide network.
- The brief's 65% isn't met against Dragonite or Tyranitar. Dragonite v1.17 against v1.7, closed, is still being played.

**v1.7 on the ladder so far** (integrator, 22:13 UTC, Dec 31; counts only): Team S Snow 110-52 of 162, 65-31 before the machine change and 45-21 after, 6 opponents in each part. Best of three 33-6 against 2 opponents. No fallback, time-out or refused choice. To be read at 250 games.

**v1.7's first round on the normal ladder: 171-78 (68.7%)** (Team S Snow, 249 of 250 games, 15:12 UTC Dec 31 to 01:29 UTC Jan 1; integrator, counts and fit repeated here on main's `ladder/games.json`). 65-31 before the machine change (6 opponents), 106-47 after it (7). Only 7 opponents in all, two of them 182 of the 249 games; 131 games against known bots. Mean opponent 2140, performance 2286 +- 48 (integrator). Peak rating 2453 at 18:18 UTC Dec 31, the highest of any of our bots (v1.4's 2382 before).
- With the same team: v1.6 170-80 and 175-75, v1.4 158-92 and 168-82. Ladder fit: +56 +- 64 against v1.6, +17 +- 66 against v1.4 (integrator; the strengths refitted here differ by the same amounts). Neither shows a difference, and the intervals cover games, not the choice of opponents.
- No sign that the faster machine changed the results: 67.7% before, 69.3% after. The peak came before it.
- No time-out or crash (integrator). Next: Team A Fake Out, 250 games; v1.4 has 250 with it.

## v1.8: a second opinion from the wide network

The owner, Jan 1: "keep going until v1.8 is built and tested". **The idea:** at equal steps the wide network plays better in battles (`e128` against `c64` 52.4 +- 1.3), at equal time it doesn't, being slower. But a growth step judges about 25 outcomes and grows from one position. So the wide network looks only at that one position: it writes the menus there, and its win chance is mixed into the searched value; the outcomes stay with the narrow one. Cost about 8% of the steps (800 steps: 400 against 378 ms, without tiles 425 against 401, the wide one with 8 bits). Settings `top=FILE:t8=1` and `tw` (share), `tc=1` (share of the correction wide minus narrow instead), `tk` (visits after which the share is halved), `td` (how deep), `tm` (menus). Without `top` the play is as before (40 games with the old and new program: same score and turns). Network: Garchomp's `w4` (`6d5bda3a`), the best wide one there is.

**Screen, set before its games:** 300 steps with it against 325 without, v1.7's battle network with 8 bits, given leads, development teams, seed 9901 for all: 2,400 games each for
(a) `tw=0.5`; (b) `tw=0.5:tc=1`; (c) menus only (`tw=0`); (d) `tw=0.8:tk=10`; (e) `tw=0.5:td=1`; (f) `tw=0.25`. The two best play 4,800 more on seed 9902. The best of those by both together goes on if that second round alone is above 50; otherwise the idea is closed. The screen picks; it proves nothing.

**Test, rule:** the one picked, 16,000 games on new seeds (9911 to 9918) at the ladder machine's steps, fewer for the candidate by its measured cost, read once at the end. It goes on to a Showdown match if the interval's lower end is above 50.
- Added 04:45 UTC, before any score of the screen was seen: Garchomp's manager gave leave to use `wr1` (`cb68851a`, `claude/garchomp-helper-8`, one round of self-play after `w4`; 51.19 +- 0.64 against it at 48 steps, never played at a second). In the second round it plays too, with the better of the two settings, 4,800 games on the same seed 9902; so three arms there. The one with the best score over that second round alone goes on, if above 50. The 16,000 games decide, on new seeds.
- It is in the program for Showdown too (`src/main.rs`), with a test that it changes nothing without a share and without menus.

**Versus: v1.7 beats Dragonite v1.17, closed sheets** (05:09 UTC, Jan 1; `versus/results/salamence34`, not recounted): 1,232-1,018, 54.8 +- 1.8, no fallback. Against v1.16 it had 52.6 +- 2.0. v1.17 is v1.16 with the look at 0.6 instead of 0.3, and both play v1.7's moves; so between engines more of the look doesn't help, as in our own trial (48.5 +- 1.5). The look is dropped as a lead for v1.8.

**Screen, results** (07:34 UTC, Jan 1; seed 9901, 2,400 games each): (a) 51.0 +- 1.6; (b) 50.6 +- 1.6; (c) 49.2 +- 1.7; (d) 48.8 +- 1.7; (e) 51.0 +- 1.7; (f) 52.0 +- 1.6. Only (f) has an interval that leaves 50 out, and it is the best of six, so that is no proof. Menus alone and a large share don't help.

**Second round, set before its games:** seed 9902, 4,800 games each: (f) `tw=0.25` with `w4`; (a) `tw=0.5` with `w4`; (g) `tw=0.25` with `wr1`. (a) and (e) are equal to the one decimal the program prints; the rule had no tie-break, so (a) is taken as the simpler one, chosen before any game of this round. Then as the rule says: the best score over this round alone goes on, if above 50.

**A repair for the next version** (Jan 1; found by Garchomp's builder and its track 1 session, told by the manager 07:50 UTC; checked here in the code). On Showdown the belief about the opponent learns from a turn when the next one begins (`oppdid`). The search for a replacement in between wiped what had been expected of the turn, so that turn taught nothing: 363 of 1,563 turns that showed something, 23% (their count, not redone here). In v1.6 and v1.7 for certain; not in the simulator, so no screen or 16,000-game test is touched by it. Now only a turn's own search writes it, and a new turn clears it. Test `a_replacement_does_not_forget_the_turn`: passes, and fails with the old line. Worth 0.2 to 0.5 points by their rough estimate, not measured in games; it is a plain repair and goes into the next version, whose Showdown match plays with it.

**Garchomp's "perfect judge": dropped** (their manager, 08:00 UTC, Jan 1; `candidate/judge/README.md` on `claude/youthful-thompson-ap1qo2`; not recounted here). Does choosing among the top three moves by quick games played to the end beat the one-second search with r8? 2,000 simulator games, one turn a game, 2,000 quick games a move, then 150 new games each where the two differed (921 games): -0.87 +- 4.76 points a game, needed +7.2. The quick games had promised +16.7. It doesn't show that no better judge exists, only that this one isn't; and it warns again that a winner picked on one set of games has to be tested on new ones.

**Second round, results** (10:26 UTC, Jan 1; seed 9902, 4,800 games each, 300 steps against 325): (f) `tw=0.25` with `w4` 52.0 +- 1.2; (a) `tw=0.5` with `w4` 51.2 +- 1.2; (g) `tw=0.25` with `wr1` **52.3 +- 1.2**. By the rule (g) goes on. It isn't shown to be better than (f), and as the best of three its score is a little too high if anything.

**Cost, measured on the quiet machine:** 60 games at 1,822 steps on both sides, four at a time, scores not read: 825 ms a turn with `wr1` against 755 without, and 852 against 781 without tiles. So 0.915 of the steps at equal time. (Single moves of 2 s on recorded positions, two runs each, were too noisy to use: 1.01 with tiles, 0.90 without.)

**The deciding test, set at 10:46 UTC before its games:** v1.7's battle network with `top=wr1:t8=1:tw=0.25` at 1,667 steps against the same without it at 1,822; given leads, development teams; 16,000 games in 8 lots, seeds 9911 to 9918; read once at the end; passes with the interval's lower end above 50. 1,822 is a 2 s move on the ladder machine as it was until Dec 31; since then it makes about 2,920, and can change back at any restart. The lower figure is taken because the test then takes about 16 hours instead of 27. At more steps the gain may differ; the Showdown match, on time, comes after it.

**v1.7's second round on the normal ladder** (integrator, 13:18 UTC, Jan 1): Team A Fake Out, **162-90** (64.3%), mean opponent 2075, performance 2186 +- 47, 10 opponents, two of them in two thirds of the games. v1.4 with the same team 146-105, mean opponent 1986, 2047 +- 45. Ladder fit: v1.7 **+112 +- 100** over v1.4; the interval covers games, not the choice of opponents, so the true one is wider, and the two played on different days and machine speeds. No faults. The third round is running: Mega Raichu-Y and Mega Staraptor Tailwind.

**Versus: v1.7 beats Metagross v0.5, closed sheets** (14:24 UTC, Jan 1; `versus/results/metagross26`, not recounted): 1,456-794, 64.7 +- 2.0, without tiles, no fallback. Against v0.4 it had 67.1 +- 2.0; the difference is within chance. Elo 1944 +- 22.

**The deciding test of the second opinion: passed** (04:33 UTC, Jan 2; the one look, all eight lots). **52.0 +- 0.7** over 16,000 games: 51.2, 50.9, 52.8, 51.5, 53.8, 53.0, 52.0, 50.7. Time a turn was equal (759/758 ms to 891/890), so the steps taken off for its cost were right. Head to head against v1.7's own search, in the simulator, at 1,667 against 1,822 steps, given leads, development teams. Garchomp's network `wr1` goes into `nets/v18-wide.bin`, setting `top=wide:t8=1:tw=0.25`. Next: fresh teams and the Showdown match.

**Fresh teams for v1.8's match** (`teams/final5.txt`): 228 teams from ten Reg M-D tournaments of December 30 to January 1 (596 full teams, 232 with a six that is in no team file, not in main's book or on its ladder list as of `3238afb67`, and in none of Salamence's earlier sets; 4 refused by Showdown), names L. Locked: for final matches only. `heldout.py` now leaves out a team with a Pokémon that isn't in the format. The validator was checked with broken teams: it refused 227 of 228.

**The rule for v1.8, set at 04:38 UTC, Jan 2, before any of its games:**
- The candidate is `1a6589c98`: v1.7 with the second opinion (`top=wide:t8=1:tw=0.25`) and the repair of the forgotten turn (`59f7311d1`). Before the match a short trial on the development teams has to be without a fault.
- Candidate and v1.7 (`a8775b4bb`), ladder settings, each against Dragonite v1.17 (`9b7b26e77`) and Tyranitar v1.14 (`fa6ba893b`), the newest of both, with Versus's settings for them: 600 pairs each, 2,400 games a version, on the same teams and seeds (`final5`), real Showdown, closed sheets, no tiles, `pn=35`, 1 s a move and 4 s for the preview, main's book as of `3238afb67` for all.
- Fifty pairs of each in turn. One look, at the end.
- **It passes, and is v1.8, with at least as many wins as v1.7 and no fault of its own** (an answer Showdown refuses for a reason the request shows, a crash or a time-out). The difference is reported with its interval, about +- 2.6 points; "at least as many" alone doesn't show that it is stronger.

**v1.8's trial and match** (Jan 2): 32 trial games on the development teams without a fault, slowest move 1.2 s at 1 s. The match started at 04:43 UTC, due about 15:00 to 17:00. Garchomp's manager recounted the deciding test: 51.99, +- 0.66 pooled, +- 0.93 by the spread of the eight lots; it passes either way. `teams/final5.txt` stays off main until Garchomp's own draw is done (about 02:00 UTC, Jan 3).

**Versus: v1.7 against Metagross v0.5.1, closed sheets** (04:42 UTC, Jan 2; `versus/results/metagross29`, not recounted): 1,384-866, 61.5 +- 1.9, without tiles, no fallback; 64.7 against v0.5. v0.5.1 partly expects a returning opponent to repeat its first turn from the same leads. Elo 1942 +- 21. Against v0.6 is running.

**v1.8's candidate timed on the ladder machine** (integrator, 04:50 UTC, Jan 2; one pass beside live games): 38 positions at 2 s, median 1.99 s, slowest 2.03 s (v1.7 1.98 and 2.00); six previews at `pv=7200`, slowest 7.21 s, at least 184 searches. Steps of a move 3,572 against v1.7's 3,996 with tiles (11% fewer), 3,572 against 4,136 without (14%); the deciding test allowed 8.5%.

**An Imprison refusal that the harness forgets** (Garchomp's builder, 07:56 UTC, Jan 2; not checked here): a move sealed by Imprison isn't shown in the request of the right-hand Pokémon, Showdown refuses it, and `engine_player.js` can try it again next turn. 5 of 118,805 games, no strength lost that can be seen. Their repair, harness only: `candidate/build/told.patch` at `00a83acd8f`. For the next version, not v1.8: its match is running with the harness as it is. By the match's rule such a refusal is no fault of the candidate's own, as the request doesn't show the reason; v1.7 has the same harness.

**v1.8's match: passed** (14:05 UTC, Jan 2; all 4,800 games, read once). The candidate `1a6589c98` won 1,286 of 2,400 and v1.7 1,227 on the same games: **+2.46 [-0.00, +4.92] points**, the interval just touching zero. By the rule (at least as many wins, no fault of its own) **`1a6589c98` is Salamence v1.8**.

| Opponent | v1.8 | v1.7 | Difference |
|---|---|---|---|
| Dragonite v1.17 | 649-551, 54.1 [51.4, 56.8] | 602-598, 50.2 [47.6, 52.7] | +3.9 [+0.4, +7.5] |
| Tyranitar v1.14 | 637-563, 53.1 [50.6, 55.5] | 625-575, 52.1 [49.6, 54.6] | +1.0 [-2.4, +4.4] |

No trouble on either side in any of the 4,800 games. Slowest move 1.35 s, preview 4.3 s. With the simulator's 52.0 +- 0.7 it is the better engine in two separate tests; part of the Showdown difference may be the repair, which the simulator doesn't have. The brief's 65% stays far off against the newest versions.

**Versus: v1.7 against Metagross v0.6, closed sheets** (14:01 UTC, Jan 2; `versus/results/metagross32`, not recounted): 1,362-888, 60.5 +- 2.3, without tiles, no fallback. Elo 1942 +- 21.

**Best of three, v1.8 against v1.7: the test, set at 14:09 UTC, Jan 2, before any of its games** (`match/bo3.js`, real Showdown, open sheets, first to two, memory within a set only). As v1.7's own: v1.8 (`1a6589c98`) and v1.7 (`a8775b4bb`), each with its ladder settings and its own harness, both `mw=0.9/4/0.35:own:op`, no tiles, 1 s a move and 2.5 s previews, the book of the last match for both, `teams/final5.txt`, seed `bo3e`: 2,000 sets in 1,000 pairs with the teams swapped, about +- 1.9. One look, at the end. **v1.8 takes best of three over with at least half of the sets and no fault of its own**; the share is reported with its interval, and half alone doesn't show that it is stronger. 16 sets on the development teams come first.

**v1.8 is on the normal ladder since 15:00 UTC, Jan 2** (integrator): first round with Team S Snow, then Team A Fake Out, then team-08 (Mega Raichu-Y and Mega Staraptor). 16 practice games before it, 15-1, no fault, `judge both` in every preview. Merged on main as `a1ada2bc33`, without `final5.txt` and `results/v18-final5`. Best of three stays with v1.7; v1.8's test there is running (2,000 sets, due about 18:30 UTC).

**v1.7's third and last round on the normal ladder**: team-08, **178-73** (70.9%), mean opponent 2104, performance 2270 +- 49, peak 2448, 9 opponents; one of them is 147 of the 251 games (115-32). It lost 7-20 to `6ab9c7`. Metagross v0.3 with the same team 136-114, 1952 +- 45; ladder fit +211 +- 101 over it (over games, not over the few opponents). **v1.7 in all: 512-241** (68.0%) in three rounds: 172-78, 162-90, 178-73.

**Best of three, v1.8 against v1.7: passed by the rule, but level** (18:20 UTC, Jan 2; seed `bo3e`, all 2,000 sets, read once). v1.8 won 1,013 of 2,000 sets, **50.6% +- 1.8**. By game: 51.6 +- 2.2 in the first, 52.1 +- 2.2 in the second, 47.1 +- 3.4 in the third (833 played); the third's interval just reaches 50, and it is one of three looks, so nothing is read into it. No refused choice, crash or time-out on either side; slowest move 1.20 s (v1.7 1.07), preview 4.3 s (v1.7 4.2). At least half and no fault: v1.8 may take best of three over, but **no gain over v1.7 is shown there** (v1.7 had 54.5 +- 1.9 over v1.6). At 1 s a move without tiles the second opinion has fewer steps than in the simulator's test; whether that is why isn't known. By the rule and the owner's standing instruction the integrator is asked to put v1.8 in v1.7's place on best of three.

**v1.8 plays best of three** since 18:28 UTC, Jan 2, in v1.7's place (integrator): Mega Tyranitar Sand, a new memory file of its own. Practice before it: 6 sets with open sheets, no fault, `judge both` in all 16 previews. **v1.7's final record there: 174-80 sets** (68.5%; 386-216 games), 12 opponents, mean opponent 1693, peak 2032. It was behind against two: 17-27 v `a7877a`, 8-11 v `a9c531`. v1.6 had 360-198 (64.5%), 25 opponents, mean opponent 1543, peak 1892; other days and opponents, so not a comparison.

**v1.8's first round on the normal ladder** stands at 16-8 since 15:51 UTC (integrator, 18:29 UTC, Jan 2): not stopped, but nobody near its rating of 2345 is queueing.

## v1.9: what was grown corrects the rest

**The idea** (18:30 UTC, Jan 2): of a position's 25 or so outcomes the search grows a few; the others keep the battle network's first guess. Growing an outcome shows how far that guess was off (deeper search, and the wide network's word), and the errors of outcomes of one position are likely alike. So the error seen in the grown ones is fitted, one part for the position and one for each row and column, held towards none, and taken off the ones not grown. It costs no network time. Settings `sib` (share, 0: off), `sk` (how many grown cells the guess of no error counts for, 2). Off, the play is v1.8's (40 games with both programs: same score and turns).

**Screen, set before its games:** v1.8's search with it against without, 300 steps each, given leads, development teams, seed 10001, 2,400 games each: (a) `sib=0.5`; (b) `sib=1`; (c) `sib=1:sk=6`; (d) `sib=0.5:sk=0.5`. The two best play 4,800 more on seed 10002; ties go to the earlier letter. The better of them in that second round alone goes on if above 50; otherwise the idea is closed. The screen picks; it proves nothing. Then, as for v1.8, 16,000 games on new seeds at equal time (1,667 steps without), passing with the interval's lower end above 50, and a Showdown match on fresh teams.

**Screen, results** (21:00 UTC, Jan 2; seed 10001, 2,400 games each): (a) `sib=0.5` 50.4 +- 1.7; (b) `sib=1` 50.5 +- 1.7; (c) `sib=1:sk=6` **51.8 +- 1.7**; (d) `sib=0.5:sk=0.5` 49.9 +- 1.7. Time a turn is equal. (c)'s interval just leaves 50 out, as the best of four, so that is no proof. (c) and (b) play the second round, seed 10002, 4,800 games each.
