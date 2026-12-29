# Expecting people's choices, not only best play (Dec 29)

**Question:** the search expects an opponent who answers us as well as it can. Ladder opponents don't. Salamence's log measured that on 500 ladder games
and went on to lean on a network of their choices (its v1.3). Does Metagross gain from the same idea with its **own** human network?

**Option** (off by default): `people=NET:plean=S:pown=O`. A share S of the opponent is expected to choose as NET says, mixed half and half (O=0.5) with our own
network's first guesses; the rest still answers us as well as it can. Only at the root of the search. NET is `panel2/nets/human.bin` (public Reg M-D
best-of-three replays, bots' battles left out). Nothing of Salamence's is used inside Metagross.

**Match 1**, simulator, open sets, same fours, 100 steps a move, likeliest move, development teams, 1,000 games an arm against each member of `panel.txt`,
the same games with S = 0, 0.2 and 0.4 (`run.sh`, seed 601):
- *loose*: `ladder-search` (a small search on Salamence's network of ladder opponents' choices; only a sparring partner) and Dragonite's search with the v1.4 networks (a human model in it);
- *strict*: Salamence and Metagross itself, 100 steps.

**Rule, written before any result.** The S with the larger gain on the loose group is the candidate. It goes on only if
1. the whole 95% range of its gain on the loose group is above 0, and
2. its change on the strict group is not worse than -2 points.

Then the candidate alone is played again on new games (seed 602, 1,000 pairs a member), because the better of two is flattered; the same two conditions decide.
After that Showdown at full time, closed sheets with memory, where it has to do no harm against engines; what it is worth on the ladder only the ladder tells.

## Result (Dec 29, 20:53 UTC): fails the rule, stays off
Points a game over the same 500 pairs an arm and member (1,000 games), against S = 0:

| Opponent | S = 0 scores | S = 0.2 | S = 0.4 |
|---|---|---|---|
| ladder-search | 59.6% | +0.8 ± 3.3 | -1.3 ± 3.3 |
| Dragonite, v1.4 networks | 59.8% | +2.5 ± 3.3 | +0.2 ± 3.2 |
| Salamence | 51.2% | -0.4 ± 3.4 | -1.6 ± 3.6 |
| Metagross | 51.4% | +1.5 ± 3.3 | -2.9 ± 3.2 |
| **loose group** | | **+1.6 ± 2.3** | **-0.6 ± 2.3** |
| **strict group** | | +0.6 ± 2.4 | -2.2 ± 2.4 |

S = 0.2 was the candidate; the range of its loose-group gain includes 0, so condition 1 fails. No second match, by the rule.
This rules out a gain of more than about 4 points against these two stand-ins. They are not people: what the option is worth on the ladder is not measured.
