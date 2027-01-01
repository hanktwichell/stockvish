# The reader's deciding match, written before any score of `copy2` or `switcher2` was seen (Jan 1, 2027, 05:45 UTC)

Asked by the manager: how many games against one opponent, and what a pass would change on Jan 8. The reader is track 1's form `seen` (what an opponent replies to our six with theirs, learned from Showdown's log alone), ported onto `g4` in [`candidate/tracks/port/real/`](../tracks/port/real/).

**Bad news first**
- **For an opponent met for the first time a pass changes nothing.** The build then chooses every move as `g4` does (checked line by line, below). In the second and third game nearly nothing: it starts from the search's own move and leaves it only once leaving it has paid.
- So it does nothing for bar 1, nothing for bar 2, and nothing for "better than Salamence on new teams".
- Shown so far: +3.71 ± 1.80 in the simulator, against two engines that remember nothing. Alone against Metagross's search: +1.30 ± 2.25, not shown. Alone with closed sheets: +2.48 ± 2.62, not shown. A repeat of that size would land under +3 about one time in five.
- No person was among the opponents.

## 1. Length: 100 games in a row against one opponent, as in every stage
- **Why 100:** it was fixed on Dec 30 in track 1's first page, before any game, and every stage so far was played so. Another length now would be a new claim.
- **What I already know and didn't use:** the manager counted the gain check by stretches: games 1 to 25 +1.7, 26 to 50 +5.0, 51 to 100 +4.1. A longer run would flatter the reader, a short one would hide it. I keep the number that stood before.
- **The claim of a pass, word for word:** "Against an opponent who plays the same six against our same six 100 times in a row, and who remembers nothing, the reader wins more than `g4` with its own memory." Nothing about fewer games. The first 10, 25 and 50 games are printed beside it and decide nothing.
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
- *If* the stretches above were true, which is not shown, the reader would be worth about 2.4 points on average over such a ladder: 1.7 in three games of four, 4 to 5 in the rest.
- **Against that:** three games in four were against accounts marked as bots, 457 opponents in all, none of them our own accounts. What they remember isn't known; the measured ones remember nothing. Every new six of ours starts from nothing. Two thirds of these games come from one account that played day and night; the others alone: see the last line of `meetings.py`. What the reader is worth against people isn't known.

## 3. What else a pass would carry
- **Bar 3, returning opponents:** 200 games a side against each of six on one pair of teams. That is the one line of the final test where it could count. Beyond 100 games it was never measured; the program keeps the turns of the last 100.
- **`g4`'s strength test needn't be repeated for the build with the reader.** There every pair has new teams, so there is never anything to read, and the two programs play alike. This rests on the check of first meetings. What is needed for the new build: 600 clean games with timing, and its own unit in the final test's rehearsal.

## 4. Order and hours, if `copy2` (about 13:00 UTC today) and `switcher2` (tonight) hold
| Step | Size | Hours on ten machines | Dropped if |
|---|---|---|---|
| Real test, real Showdown, against Metagross's search and Salamence's | 4,000 games a side, 40 runs | about 3 | middle under +1 |
| Two tests against fooling, simulator | 20,000 games a side each (proposal) | not known yet | more than 2 points more against the reader (middle) |
| Deciding match | 16,000 games a side | about 12 | lower 99% end not above 0 |

Last start of the deciding match: Jan 4. I still give the whole road about 15 in 100.
