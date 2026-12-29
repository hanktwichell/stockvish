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
