# Salamence's v1.7 candidate and our g4

**Added Dec 31, 13:30 UTC: the candidate is now Salamence v1.7** (`a8775b4bb`, unchanged). Its match, read once by its own rule ("at least as many wins, no fault"): 1,345 of 2,400 against v1.6's 1,339 on the same games, +0.25 [-2.4, +2.9] points; no fault. Showdown shows it level with v1.6; a gain of our size (0.8 ± 0.7) fits inside that interval, so the two results don't contradict each other. **Wording now in force:** "Garchomp's `0afe0c6af` beat Salamence v1.6 by 0.8 ± 0.7 points on fresh teams. Salamence v1.7 has taken over that gain: it and Garchomp's `g4` are the same engine but for the rounding of two networks. Garchomp isn't shown to be better than v1.7, and isn't expected to be."

**Two things that match touches in our final test.** (1) Its opponents were Dragonite v1.15 and Tyranitar v1.13, two of our five fixed ones: closed sheets, 1 s a move, 58.6% [55.9, 61.3] and 53.5% [50.9, 56.1], by an engine that is `g4` but for rounding. So a hint of two of bar 1's eight matches is known before the freeze. It isn't our result, and no choice of ours may rest on it. (2) Its 210 teams (`salamence/teams/final4.txt`) are no longer unseen for this engine; they don't count as new teams for `g4`'s strength test.

Written Dec 31, 08:40 UTC, for the manager's three questions of 08:19. No game was played for it. v1.7's candidate: `a8775b4bb`. Its match against v1.6 is due about 13:30 UTC; nothing here depends on how it ends.

**In short, bad news first: `g4` and v1.7's candidate are the same engine.** If v1.7 passes, we have nothing that is stronger than the newest Salamence, and nothing in hand that I expect to change that by January 7.

## 1. What still differs
Check it: `bash candidate/match/same17.sh DIR NETS` builds both from git and plays the turns again (eight minutes); input and output in [`../results/phase1/same17/`](../results/phase1/same17/). 86 of the 944 choices were forced, 858 searched.

Compared file by file (`a8775b4bb` against v1.6 with `build/g4.patch`), then tried: both programs answered the same 944 recorded choices at 300 steps, same seed, `r8` in both.

| | Choices that differ from `g4`'s |
|---|---|
| `g4` a second time | 0 of 944 |
| **v1.7's candidate, with our `w8=1`** | **0 of 944, every probability the same** |
| v1.7's candidate, with its own `w8=battle` | 218 of 944, position's value 0.007 apart on average |
| yardstick: `g4` with another seed | 366 of 944, value 0.029 apart |

| Part | g3 | g4 | v1.7's candidate | Measured worth |
|---|---|---|---|---|
| Battle network | `r8` | `r8` | `r8` | 51.54 ± 0.65 over v1.6's (simulator, 1 s) |
| Battle weights | 8 bits | 8 bits | 8 bits | a tenth more steps; 50.2 ± 1.3 in games (Salamence, ladder machine's steps) |
| Preview network | `c128` | `c128` | `c128` | same file |
| Preview and ladder network's weights | 8 bits | 8 bits | 16 bits | never measured alone. Previews with AMX get as many searches either way (24 previews each, 98 and 95 on average, with other work on the machine), so I expect about 0 |
| Repairs of what the search believes | no | yes | yes, the same code | g4 against g3: 50.29 ± 0.69, no gain shown |
| Repair of two illegal answers | yes | yes | yes, ours | faults only |
| Floor, learning, people's table, habits, trust, memory | v1.6's | v1.6's | v1.6's | same settings |
| `again=700` (time for a second asking) | yes | yes | no | clock only; keeps such a turn under 3 s |
| `look` (a second network at preview) | no | no | in the code, off | Dragonite uses it; nothing measured for us |

So `g3` differs from v1.7 by the repairs, `g4` by the rounding of two networks. On a machine without AMX both would add Salamence's `pvgrid=1`.

## 2. A match of g4 against v1.7: I advise against it
**Decided by the manager, Dec 31, 08:38 UTC: not played.** Until v1.7 has passed its match, the sentence below says "v1.7's candidate". Whether "better than Salamence" means v1.6 or always the newest is being asked of the owner.

- **Expected 50.0, honestly 49.8 to 50.2.** 16,000 games give ± 0.68. The rule "lower end above 50" would then be met about 3 times in 100 if they are equal, 8 in 100 if we are 0.2 ahead. So a pass would mostly be luck, and we know that beforehand.
- The table above is stronger evidence than any number of games: it says why neither can be shown ahead.
- **What we may say, without a match:** "Garchomp's `0afe0c6af` beat Salamence v1.6 by 0.8 ± 0.7 points on fresh teams. Salamence v1.7 has taken over that gain: it and Garchomp's `g4` are the same engine but for the rounding of two networks. Garchomp isn't shown to be better than v1.7, and isn't expected to be."
- **If the manager wants the games all the same:** rule ready, not started. `g4` (`w8=1`) against v1.7 as released (`w8=battle`), real Showdown, 2 s and 6.8 s of preview, development teams, 160 units of 100 games, half closed sheets, seeds `sal17` + unit, in place of units of the fault search. One look. Reported as "level within ± 0.68", "ahead" or "behind"; "ahead" only with the 99% lower end above 50 **and** the same again on 16,000 new games.

## 3. What could put us clearly above v1.7 by January 7
**Nothing in hand.** The two open tracks are all there is:
- **Track 1** (reads a returning opponent's replies): the likeliest. Its own odds of being kept, before its test: 8 in 100. If kept it helps against opponents who come back, not against strangers; against v1.7 only in a long row of games. Ceiling due today.
- **Track 6** (longer searches at preview): 1 in 20 by its own page. Ceiling due today.
- 14 other levers failed. More rounds of self-play gave 50.52 ± 0.64 for the wide network, not kept.
- Together about 1 in 10 for anything kept; for "clearly above v1.7 against strangers", about 1 in 30. These are my guesses, not measurements.
- Whatever is kept can be taken over by Salamence in a day, as `r8` was. That is good for the owner's bots, but "Garchomp better than the newest Salamence" can only hold until the next version. Whether the owner's minimum means v1.6, which we beat, or the newest, is the owner's to say.

## Track 4's program file
Same commit (`abc942b72`), same compiler (rustc 1.100.1, 20ddd0171) as machine 0. **The folder alone changes the file:** here the same source gives `aad78ad6` in one folder and `86a65fd8` in another, on one machine. So a third file in `/root/builder` is what one expects. That it plays the same is still shown by `samegame` before the look, on all three machines. The copy's own asking and answering is the same source and compiler there, but isn't played by `samegame`.
