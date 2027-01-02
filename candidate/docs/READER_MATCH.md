# The reader's deciding match, written before any score of `copy2` or `switcher2` was seen (Jan 1, 2027, 05:40 UTC)

Asked by the manager: how many games against one opponent, and what a pass would change on Jan 8. The reader is track 1's form `seen` (what an opponent replies to our six with theirs, learned from Showdown's log alone), ported onto `g4` in [`candidate/tracks/port/real/`](../tracks/port/real/).

**Bad news first**
- **For an opponent met for the first time a pass changes nothing.** The build then chooses every move as `g4` does (checked line by line, below). In the second and third game nearly nothing: it starts from the search's own move and leaves it only once leaving it has paid.
- So it does nothing for bar 1 and nothing for "better than Salamence on new teams". **For bar 2 it does matter**, for better or worse (section 5; the first version of this page said "nothing", which was wrong).
- Shown so far: +3.71 ± 1.80 in the simulator, against two engines that remember nothing. Alone against Metagross's search: +1.30 ± 2.25, not shown. Alone with closed sheets: +2.48 ± 2.62, not shown. A repeat of that size would land under +3 about one time in five.
- No person was among the opponents.

## 1. Length: 100 games in a row against one opponent, as in every stage
- **Why 100:** it was fixed on Dec 30 in track 1's first page, before any game, and every stage so far was played so. Another length now would be a new claim.
- **What I already know and didn't use:** the manager counted the gain check by stretches: games 1 to 25 +1.7, 26 to 50 +5.0, 51 to 100 +4.1. A longer run would flatter the reader, a short one would hide it. I keep the number that stood before.
- **The claim of a pass, word for word:** "On development teams, against an opponent who plays the same six against our same six 100 times in a row, and who remembers nothing, the reader wins more than `g4` with its own memory." (The teams were added on Jan 1, 21:01, before any score, at the manager's word.) Nothing about fewer games. The first 10, 25 and 50 games are printed beside it and decide nothing.
- **Size:** 160 runs a side (16,000 games a side), 80 against each of Dragonite v1.12 and Tyranitar v1.10, neither met before; 40 pairs of teams an engine, each from both sides; half open, half closed sheets; 2 s a move. Runs on the same teams count as one. **Pass:** the lower end of the 99% interval above 0, one look.
- **How sharp:** about ± 1.7 at 99%, from the scatter of the gain check. A true +3.7 passes nearly always, +2.5 about nine times in ten, +1 about once in seven.

## 2. What a pass would change on Jan 8 for an ordinary opponent on the ladder
Counted from the 22,457 recorded ladder games of all our bots, Dec 20 to 27 (`meetings.py`, prints no name): how many earlier games the same account had against the same opponent, *both with the same six*.

| Earlier games of this kind | 0 | at least 1 | at least 3 | at least 10 | at least 25 | at least 50 | at least 100 |
|---|---|---|---|---|---|---|---|
| All games | 16.9% | 83.1% | 66.9% | 41.7% | 24.3% | 11.7% | 4.2% |
| Opponent not marked as a bot (5,315 games) | 23.5% | 76.5% | 61.1% | 42.3% | 25.7% | 13.7% | 4.4% |
| The account Stockvish Bot alone (1,035 games) | 18.0% | 82.0% | 62.1% | 28.1% | 6.3% | 0.9% | 0.0% |

- **This surprised me.** Our ladder is small: over all accounts two games in five are the eleventh meeting or later, on Stockvish Bot's account more than one in four. Games against someone met at most twice before are a third of all.
- What the reader would be worth over such a ladder isn't said here: it would rest on stretches of games nobody tested.
- **Against that:** three games in four were against accounts marked as bots, 457 opponents in all, none of them our own accounts. What they remember isn't known; the measured ones remember nothing. Every new six of ours starts from nothing. Two thirds of these games come from one account that played day and night; the others alone: see the last line of `meetings.py`. What the reader is worth against people isn't known.

## 3. What else a pass would carry
- **Bar 3, returning opponents:** 200 games a side against each of six on one pair of teams. That is the one line of the final test where it could count. Beyond 100 games it was never measured; the program keeps the turns of the last 100.
- **`g4`'s strength test holds for the build with the reader on the manager's two conditions** (Jan 1, 05:41 UTC): (a) no pair of sixes comes back within one memory anywhere in that test, counted over its list of games before it starts; (b) the exact frozen program passes the check of first meetings again and plays 600 clean games with timing. If `g4` fails the test, the reader doesn't rescue it.
- **Condition (a) isn't met by itself.** As `pairs.js` draws (80 units, 50 pairs a memory), 77 of 8,000 pairs come back with 75 teams, 416 with 30. So the strength test draws without repeats inside a memory; that is in its rule now ([`STRENGTH_G4.md`](STRENGTH_G4.md)), and its list of 8,000 pairs was tried with the first try's teams: none comes back.

## 5. Bar 2 with the reader (asked by the manager, Jan 1, 05:41 UTC)
| Line | Does the reader play there? | Needed for a build with it |
|---|---|---|
| **E1, the copy** | **Hardly.** New teams every two games (`change:100`), and the reader files by both sixes. Counted from the seed: in 4 of the 2,000 games it has met this pair before (runs 1 and 4, once each, both sides) | No training again: `g3`, `g4` and a build with the reader play the same first meetings, so E1b's 24 hours count for it, which is shown by 240 games, alike in every move (Jan 1). Its copy must hold the reader too |
| **E2, the student** | **Yes, from game 2 on.** 200 games on one pair of teams; games 101 to 200 count | Nothing trained: the student learns inside its run. Its entry test was against Metagross v0.2 and stands. New is the victim's program: built, being tried |

- **What the reader does to E2's line isn't known.** The test against fooling with the student measures it before Jan 8, in the simulator at fixed steps.
- **A hole in the final test:** no line has a copy that holds the reader play it many games on the same teams. Only the other test against fooling does that. The manager adds no line, since that is the owner's to decide; if the reader makes the build, it goes to the owner with that test's result.
- **Hours:** bar 2 itself doesn't get longer. Before the freeze: about three hours of mine, and the two tests against fooling, which were due anyway.
- **It fits**, if `switcher2` is read tonight; the dates are in section 6.

## 6. Order and hours, if `copy2` (about 13:45 UTC on Jan 1) and `switcher2` (between 23:30 and 02:00) hold
| Step | Size | Hours on ten machines | Dropped if |
|---|---|---|---|
| Real test, real Showdown, against Metagross's search and Salamence's ([rule](../tracks/port/real/README.md)) | 4,000 games a side, 40 runs | about 3 | middle under +1 |
| Against fooling, the copy, simulator ([rule](../tracks/port/fool/README.md)) | 8,000 games a side | about 5 | more than 2 points more against the reader (middle) |
| Against fooling, the student, simulator | 16,000 games a side, 8,000 count | about 10 | the same |
| Deciding match | 16,000 games a side | about 12 | lower 99% end not above 0 |

- **The deciding match can start on Jan 3, about 06:00 to 10:00 UTC,** after both fooling tests (done about 20:00 to 24:00 on Jan 2) and `g4`'s strength test. The last start is Jan 4, so there is more than a day to spare.
- **The hours of the two tests against fooling are measured** (Jan 1, 07:45, track 4's machine): 47 seconds a game with four at once, the same for copy and student and for both arms. Our slowest machine needs about half as long again.
- **The real test goes first,** other than in track 1's paper: it costs a third as much and is likelier to end the road.
- **`g4`'s strength test comes before everything of the reader's from Jan 3 on** (manager, Jan 1, 05:56 UTC; rule: [`STRENGTH_G4.md`](STRENGTH_G4.md), about 6 hours on ten machines). If hours or machines collide, the reader waits; if that costs it Jan 4, it is out.
- **Faults and standstills** (Jan 1, 18:30): the deciding match is played by the real test's `series.js` and read under the same two rules, a fault of either side stops and hides the score until explained, and a game in which the machine stood still is void by `match/clock.py`'s record alone. A break of the program that plays the games is a fault too (19:25).
- **The last hours** (Jan 1, 23:40, with the measured 27 s a game: 12 hours on ten machines). The deciding match starts **by Jan 4, 24:00 UTC**, or not at all. It would then end about noon on Jan 5 and be read and recounted by 14:00; the check of first meetings with the frozen program and 600 clean games take about 4 hours more, so a build with the reader could stand on Jan 5 in the evening, two days before the last day for reading anything (Jan 7). `g4`'s strength test comes first on the same machines: 6 hours and about an hour and a half for reading, two recounts and the manager's go. So **it starts by Jan 4, 16:00 UTC** (15:00, see the correction below), or the reader is out. Those two days are there for a lost machine or a fault that has to be explained, not for a later start.
- **Corrected on Jan 2, 01:54, on the manager's word, before the real test's score:** `g4`'s strength test plays Salamence v1.6, which the tracks may not meet, so helpers 1 to 8 play it alone: 80 units of 43 minutes, **about 7.2 hours instead of 6.** With the hour and a half after it, **its last start is Jan 4, 15:00 UTC,** no longer 16:00. The deciding match's last start stays Jan 4, 24:00.
- **Do the two share machines? Yes, all eight helpers.** So the deciding match follows the strength test, it doesn't run beside it. Its opponents (Dragonite v1.12, Tyranitar v1.10) aren't among the fixed five, so tracks 2 to 6 may play it too: 13 machines instead of ten, at most seven pairs of 1.5 hours each, **about 10.5 hours instead of 12.** The tracks don't begin earlier: if `g4` fails, the reader is out with it.
- **When to give up:** if a deciding match can't start by Jan 4, or if anything above fails, `g4` without the reader is frozen on Jan 8. A reader that passes too late isn't squeezed in.

I still give the whole road about 15 in 100.

## 7. What the reader has to gain to be worth its loss (Jan 2, 00:34 UTC, asked by the manager; before any score of the real test)
**The loss** (`switcher2`, Jan 2): -0.56 ± 0.25 points over games 4 to 20 against somebody who changes their play after three games. Both win 92 in 100 there, and half a point near the top weighs more than in an even match. So here everything stands in odds, as the change of ln(p / (1 - p)), p the share of points:

| | twin, reader | change in odds | the same in an even match |
|---|---|---|---|
| who changes (`switcher2`) | 92.22, 91.66 | **-0.076** [-0.108, -0.043] | **-1.9 points** [-2.7, -1.1] |
| who copies people (`copy2`) | 92.56, 92.92 | +0.053 | +1.3 |
| engines that never change (gain check, mean of the two) | 61.1, 62.4 and 65.5, 71.6 | +0.17 | +4.3 |

**Does the deciding match settle it? No, not by itself.** Its two opponents never change, so the loss can't show there, and its line only asks that the gain isn't nothing.

**So one more condition, which can only make it harder** (accepted by the manager, 00:38): the reader goes into the build only if, in the deciding match, its gain in odds is **at least 0.076 in the middle**, as large as this loss. For each of the two engines ln(p / (1 - p)) of the reader's share less its twin's, then the mean of the two. This is for the build; the match's own verdict and its wording stay as written.
- **What that assumes:** that a returning opponent is as likely to change as not. Nobody has counted that. If fewer change, the line is stricter than needed, if more, too soft.
- **How often it bites:** rarely. With ± 1.7 points at 99%, a pass needs about 1.7 in the middle anyway, near 60 in 100 that is 0.071. It is there for a narrower interval than I expect.
- **What it leaves out:** the loss was measured over 17 games after one change, the gain over 100. After game 8 the loss was nearly gone (-0.13 ± 0.30, decides nothing), so a long row of games with one change costs less than this.

**A reader that lets go faster is a new reader.** It would need the gain check, the strangers, the real test, both tests against fooling and the deciding match again. It isn't built before Jan 8, and nothing in this one is changed.

## 8. Belief for the deciding match, written after `copy` and before `student` and `second1` (Jan 2, 14:34 UTC, asked by the manager)
- **The match:** the reader's gain over its twin +3.0 points (0 to +6), in odds +0.13. Odds that the lower 99% end is above 0 and the middle at least +0.076 in odds: 68%.
- **Why lower than the +3.7 and +4.6 already seen:** both are picked from what passed; the later half of the real test alone wasn't shown; against Metagross's search in the simulator it was +1.3; and both engines here are new to it.
- **The whole road into the build of Jan 8: about 16 in 100** (`student` 82, the strength test 42, this match 68, all in time 85; and, if `g6` plays, both fooling tests once more: `copy` came out near its line, so a repeat of it holds about 65 times in 100). Before: 15, with `copy` still to come.
