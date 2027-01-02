# The strength test of `g4` against Salamence v1.6: rule (Jan 1, 2027, before its teams are drawn and before any game)

**Why again.** The first test was won by `0afe0c6af` (50.78 ± 0.68) and carried over to `g3`. `g4` is `g3` with six repairs of what the search believes. They did no harm in 16,000 games (50.29 ± 0.69), and no gain is shown. `g4` takes `g3`'s place as the candidate only if it wins this test. It is the second try against Salamence v1.6, so it counts **at 99%**.

**Who plays it, added on Jan 2 before the draw, before any game of `g6` and before any score of it** (the manager, 04:39 UTC): there is only one draw of fresh teams and only one test. **If `g6`** (`g4` with the second opinion, [`SECOND_OPINION.md`](SECOND_OPINION.md)) **has won its match against `g4` and been recounted in time for a start by Jan 4, 15:00 UTC, `g6` plays this test in `g4`'s place,** with everything else in this page unchanged: 16,000 games, 99%, Salamence v1.6, the same teams, the same seeds. **If `g6` is dropped, late, or stopped by a fault, `g4` plays it as written.** The test waits for that result; the draw doesn't (Jan 3, just after 00:00). Whichever plays, no second test follows with the other one. If `g6` plays and misses, `g3` stays the candidate as below.

**Bad news first:** if `g4` is as strong as the first test says of `g3`, it passes only about 4 times in 10. Missing it wouldn't show that `g4` is worse; it would only keep `g3` the candidate.

| | |
|---|---|
| **Games** | 16,000 in real Showdown, 80 units of 100 pairs: odd units closed sheets, even units open |
| **Pairs** | two games with the teams swapped; a memory lasts 50 pairs |
| **No two teams meet twice within a memory** | new here (`ONCE=1` in `pairs.js`): a pair that came before is drawn again. Counted over the whole list before the first game (`LIST=1`), and by the reader once more. Without it 72 of 8,000 pairs would have come back with the first try's 75 teams. It is the manager's condition for letting the result count for a build with the reader of returning opponents: without a second meeting that build plays as `g4` |
| **Time** | 2 s a move, 6.8 s for the preview, 0.7 s after a refusal, both sides alike |
| **Ours** | build `g4` (`PATCH=g4.patch`), networks `r8` and `aff47bdc`, settings `$BASIC:w8=1`, through its own harness |
| **Salamence** | v1.6, `8b0896f8a` without any change, network `c64`, settings `$BASIC`, through the harness it had in the first test (v1.6's with the 0.7 s, which `g3` also has). `g4`'s repairs of the harness are ours alone |
| **Teams** | fresh ones from tournaments since the draw of Dec 29: counted and drawn once on Jan 3 (`lab/fresh.py`). Out are the 100 locked teams, the first try's 75, Salamence's 210 of its version 1.7, and every team in any store. **30 or more: only those. Fewer: the first try's 75 with these new seeds, and the result's sentence says so** |
| **Seeds** | `strength2` + unit number (played by `g6`: job `strength2b`, seeds `strength2b` + unit number; written Jan 2, before the draw) |
| **Machines** | those with AMX and VNNI; about 57 machine-hours, 6 hours on ten |

- **The draw, fixed with the manager on Jan 2, 01:54 UTC, before any count:** "any store" means the stores of the **newest main at the draw**, the training pools, the ladder's games and both files of the first draw. One draw means one: if `lab/draw2.sh` breaks halfway, it goes on with the same commit of main and the lists already fetched, never with a newer main. The commit in its record `draw2.json` is the one that counts.
- **Verdict:** all 16,000 games, by pairs, 99% interval. **Passed: lower end above 50.** One look, `python3 match/pairs.py DIR strength2 80`, when all 80 units are on the branches and committed. It refuses anything that isn't this rule. Sheets apart, memories and machines are described only.
- **If the lower end by memories is at or below 50** while the one by pairs is above, both stand in the same sentence.
- **Fault:** it doesn't stop the match; it is reported with the result and mended, and the clean games start again. **Added on Jan 1, 18:30, before the draw and before any game** (the manager's two holes in the real test, the same here): a crash, timeout, restart or stand-in move of *either* side, a move over 3 s or a preview over 8 s is listed with unit, pair and side, and `pairs.py` shows **no score until all of them are explained in writing** (`EXPLAINED=` the page). Then the games stay in as played, and a pass must also hold without the pairs in which Salamence had such a fault; if the two disagree, it isn't passed. Ours stay in as played.
- **A machine that stands still:** [`clock.py`](../match/clock.py) runs beside the match and knows no score. A pair of games with a gap of more than one second in it is void by that record alone, whoever won, and is played again with the memories it had before; the void pair and the record stay in the unit's file. Nothing else makes a pair void. New too: a pair cut off by a restart is begun again with the memories from before it, not with what its first game had added.
- **The program that plays the games breaks by itself** (added 19:25, still before the draw): an error in a player or in `pairs.js` ends it, and the pair is played again. Every such break is a fault like the others: no score until it is explained, and the second score leaves that pair out, whoever's player threw. A pair stopped from outside (machine restarted, all killed) is listed and stops nothing.
- **No third try, no more games, no other opponent near the line.**
- **What a pass shows:** `g4` beats Salamence **v1.6** on these teams, at 2 s, on machines with AMX. It says nothing about v1.7, which is the same engine as `g4` but for the rounding of two networks.
- **If it fails:** `g3` stays the candidate for Jan 8, and the reader, which is built on `g4`, is out with it.
- **Expected:** 50.8 (50.0 to 51.6), interval ± 0.9; 40% that it passes.

**It starts on Jan 3,** before everything of the reader's (manager, Jan 1, 05:56 UTC), when these are there:
- [ ] teams counted and drawn once; their sha256 in `pairs.py` (`lab/draw2.sh`, tried on Jan 2 with a date that has no event: nothing counted)
- [x] who plays what, every command: [`STRENGTH_G4_WHO.md`](STRENGTH_G4_WHO.md)
- [ ] the list of all 8,000 pairs: none comes back within a memory
- [ ] a trial on every machine (`strength2try`, development teams, no score)
- [x] every machine's `g4` program among those of the clean games: `pairs.sh` asks before every unit's first game (`../final/programs.txt`; Jan 1, 23:22)
- [ ] the manager's go, with the commit
