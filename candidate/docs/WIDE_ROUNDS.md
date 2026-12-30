# Practice games played by the taught wide network: plan and rule (Dec 29, 04:42 UTC; nothing started)

**The new thing:** so far every practice game was played by the small network. The wide one judges better, so its games should be better lessons. Rounds with the small one stay closed.

| | |
|---|---|
| Player `W` | the taught wide network (`w4`, if it passes its look), 16-bit weights, the same settings as our earlier rounds |
| Speed | **105,000 games an hour on one machine**, measured with `w1` (4,000 games; with 8 bits 101,000, so they bring nothing here). The small one: 142,000 with 16 bits, 194,000 with 8 (1,600 games each, rougher) |
| One round | 1.2 million new games: four machines, 3 hours. Then `W` learns 12,000 steps from them alone, 1.5 hours. Then 16,000 quick games against its parent (48 steps a move, ± 0.65). About 6 hours in all |
| Who learns | the wide one only. The small one joins as a pupil only if the teacher lever has passed |
| How much | **two rounds, not more** |
| Cost | about 30 machine-hours for both rounds, and 50 for the match at one second |
| When | on machines the strength test and its preparations don't need, so mostly after its first try. It can't enter the first try |

**Rule**
1. **After round 1:** its network goes on if it scores 50.5 or more against its parent. Below that the idea is closed.
2. **After round 2:** 16,000 new quick games against `W`, the start. **Lower end above 50.5, or closed.**
3. **Then the only test that counts:** 16,000 games at one second against the network that fights in our build, new seeds, one look, lower end above 50. Passed: it goes into the build, after a Showdown check, and is what a second try of the strength test would be about. Missed: closed.
4. No loss reading decides anything here: the games are of a new kind, so losses on old and new games can't be compared.

**What the numbers can see:** in step 1 a true gain of 1 point goes on 93 times in 100, a true zero 7 times. In step 2 a true gain of 2 points passes 99 times in 100, 1 point only a third of the time.

**Expected:** +0.5 quick points a round. **Odds:** a third that it reaches step 3, 1 in 7 that it passes there. My earlier "1 in 4 for more than one point" was for one or two weeks of rounds, not for two of them.

**Likeliest failure:** what the wide network could learn it has learned from the 4.8 million games it was taught with; Salamence's one round with a wide network showed nothing (+0.0002 ± 0.0025 in loss). And a gain that shows at 48 steps a move can vanish at one second.

**If `w4` fails its look and the big match,** this isn't started without a new reason.

## Seeds, shards and machines (Dec 29, 23:05 UTC; written before the first step, nothing started)

The rule above stays word for word. `w4` = `6d5bda3a` passed its look, so the condition is met. Script: [`../lab/rounds/wideround.sh`](../lab/rounds/wideround.sh), one look with [`wideround.py`](../lab/rounds/wideround.py).

| | Round 1 | Round 2 |
|---|---|---|
| Player, and start of the learning | `w4` (`6d5bda3a`) | round 1's network, only if it goes on |
| Games | shards 21001 to 21120 (15 a helper, 10,000 games each) | shards 22001 to 22120 |
| Learning | helper 1, 12,000 steps from these 120 shards alone, seed 21 | the same, seed 22 |
| Quick match, 16,000 games | against `w4`, seeds 56001 to 56008, 1,000 pairs a helper | against `w4`, seeds 57001 to 57008 |

Then, only if both are passed: 16,000 games at one second against `r8`; its seeds are written before it starts. Eight helpers play the games instead of four, so a round takes about half as long; games, steps and tests are the same. A shard's number is its seed, and none of these numbers was used before. Tried in miniature on machine 0 (two makers, 160 games, 4 steps, 12 match games, shards 21901 to 21904, seeds 56901 and 56902): runs through.
**Start:** after the 4,100 clean games of `g3`.

## Round 1: goes on (Dec 30, 05:13 UTC, read once)

**51.19 ± 0.64 [50.55, 51.82]** over 16,000 quick games against its parent `w4`; the rule asked for 50.5 or more. The eight machines: 50.7 to 51.5. New network: `cb68851a` (`wr1.bin` on helpers 1 and 8). Raw: `../results/phase1/wide1/`. Helper 8 learned in place of helper 1 (disk), from the same 120 shards, steps, seed and start.

**What it doesn't say:** 48 steps a move, against its own parent. `w4` had 50.35 ± 0.65 against `r8` at one second, so nothing here shows that it beats the network in our build.

**Round 2** as in the table above: shards 22001 to 22120, player and start `cb68851a`, learning on helper 8 (seed 22), then 16,000 quick games against `w4`, seeds 57001 to 57008. It goes on only if the lower end is above 50.5.

## Round 2: closed (Dec 30, 08:20 UTC, read once)

**50.52 ± 0.64 [49.89, 51.16]** over 16,000 quick games of `0edf09ba` against `w4`; needed a lower end above 50.5. The idea is closed: no match at one second, no third round, and round 1's network isn't sent in its place. Raw: `../results/phase1/wide2/`. `g3` with `r8` stays the build.
