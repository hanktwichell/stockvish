# Garchomp manager: state

Updated: 2027-01-02 20:20 UTC
Branch: `claude/garchomp-manager` · Folder: `garchomp-manager/` · Session: "Garchomp manager"

**Since then (Jan 2, 12:15 UTC):** running: `second1` (`g6` = `g4` with a second opinion, against `g4`, 16,000 games, to about 21:00-21:30) and the last two parts of `copy` (to about 13:00); the manager recounts both. If `g6` holds and is recounted in time it plays the one strength test, otherwise `g4`; old harness either way, because the repair for repeated refusals (told.patch) failed its sealing test on preview time. Whether the frozen build gets the repair has four conditions (LOG.md, Jan 2, about 12:10). Right after the draw on Jan 3: tell Salamence's session and the integrator.

Jan 2, 17:20 UTC: the ladder build of g6 (program 3c8e22cc) has 600 clean games, no fault, checked by me. second1 at 72 of 80 units at 20:17, end about 21:30 UTC. student ends Jan 3, 05:00 to 10:00 UTC. The strength test may start on helpers 2, 6, 8 first, after my go. It replaces g4 on the ladder only if second1 holds, I have recounted it and the integrator's timing check passes.

**Newest (Jan 2, 04:35 UTC):** the reader's real Showdown test holds: +4.62 ± 2.89 over 8,000 games against engines that repeat themselves (recounted); beside it `switcher2`'s real loss of 0.56 ± 0.25. Released now: the fooling test `copy` (to about 11:00), then `student` (to about 22:00). Jan 3: the draw and the manager's check, `g4`'s strength test (last start Jan 4, 15:00), the deciding match (last start Jan 4, 24:00). **New lever `g6`** = `g4` + our wide network's second opinion (Salamence's idea, +2.0 ± 0.7 in its simulator test): built and checked, its match against `g4` (16,000 games, tracks 2 to 5, lower end above 50) runs since 06:32, read about 21:00 to 23:00 on Jan 2; the strength test waits for it until Jan 4, 15:00. The harness tried refused moves again (Imprison): repaired in `told.patch`, goes into the strength test's build after its checks; bar 6 now counts such repeats as faults. Open with the owner: may the manager decide on repairs of the match program during the final test (until a yes, the owner decides).

## In short
This session builds nothing. It reviews the builder session "Stockvish Engine - Garchomp" (branch `claude/youthful-thompson-ap1qo2`, folder `candidate/`), which is to make the strongest Pokemon VGC doubles bot. The owner wants the best bot by Jan 8 to 14, 2027, and at the least better than the newest Salamence; the aim and the six bars are unchanged. Sixteen levers (ideas for more strength) are finished, one is kept: the network after eight rounds of self-play (`dcc70495`) beats the one it replaces, `c64` (`46a47ab6`), with 51.54 ± 0.65 in the simulator and 51.08 ± 0.98 in real Showdown. **Strength test passed on Dec 29: 50.78 ± 0.68 [50.09, 51.46] over 16,000 Showdown games on fresh teams against Salamence v1.6.** Not shown: closed sheets alone (50.46 ± 0.99), the ladder machine's number of steps (50.66 ± 0.69 over 16,200 simulator games), people. Bar 2 is not met and no way is known.
- Dec 31, 15:54: the copy's own 24-hour training found no better network than its start, so there is one exact copy, not two. Shown Dec 31, 18:20: g3 and g4 play the same 240 games in the simulator, so g4 needs no training of its own and E1a plays the copy's line.

## The job
- Keep the builder moving without the owner. At each milestone and at least every two hours ask: was the rule written first? new seeds? real Showdown at full time? at least 600 paired games? a reachable gain or perfect knowledge? strength and exploitability at the same settings? what is the likeliest reason it fails and the cheapest test of that?
- Recompute the builder's numbers from raw result files. Keep or drop with the builder by the rule written beforehand. "Not shown" is a result. Two failed levers (ideas for more strength) in a row no longer stop the work (owner, Dec 27); log them as failed.
- Don't interrupt a running test. Reports to the owner: short, plain words, bad news first, measured numbers with intervals.
- Helper sessions for this work are allowed where needed (owner, Dec 27); at most eight running at once until Dec 30, since then up to 16 (owner: "mega swarm development"; number set by the manager) (14 opened, because some machines lack the AMX unit). Only the owner can approve: public Showdown or any ladder, spending, renting hardware, pull requests, merging to main, the engine's name, changes to the brief's goals or its final test. Never tell the builder the owner approved something the owner did not write. What the owner has written is in [DECISIONS.md](DECISIONS.md).
- Limits: no edits to engine code or other folders; push only to `claude/garchomp-manager`; heavy matches run on the builder's machine; no names, chat or raw replays in the repository.

## Bars the engine must meet (all with the same settings)
1. Beat the frozen latest Dragonite, Tyranitar, Salamence and Metagross with open and closed team sheets, at least 2,000 games each, lower end above 50% in all eight, goal 60%, never trained or tuned against those exact versions.
2. At most 55% for an exploiter holding an exact copy, and for one that adapts.
3. Beat its non-adapting twin against returning opponents and players with habits; lose nothing against strangers.
4. At least as good as our best engine against human-like and simple players.
5. Real ladder: beat our best engine, at least 500 games each, best of three too.
6. No faults, moves in 1 to 3 s, team preview under 8 s.

## Versions
| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Garchomp | build `0afe0c6af` passed the strength test on Dec 29: 50.78 ± 0.68 against v1.6; the repaired build `g3` (`ffbab97ce`) keeps that result (ruled after the score, exception in the log) | builder's branch, `candidate/build/build.sh` | settings: job `strength1` in `candidate/match/pairs.sh`; battle network `dcc70495` with 8 bits, preview `aff47bdc` | [LOG.md](../LOG.md), Dec 28 20:30 and Dec 29 01:27 |
| Base and opponent: Salamence v1.6 | newest; v1.7 failed its tests | `8b0896f8a` | on our machines v1.5's play plus repairs | `salamence/docs/LOG.md` on `claude/determined-brown-qly6k4` |

## Running now
This machine runs only a sleep timer (about 2 hours) as a fallback wake-up: nothing to resume. Scheduled tasks are off for this account. A helper's status: `gh api "repos/hanktwichell/stockvish/contents/swarm/status.txt?ref=claude/garchomp-helper-N" -H "Accept: application/vnd.github.raw"` (a fetch can weigh over 100 MB). Exact commands, seeds and rules: builder's `candidate/docs/STATE.md` and `LOG.md`.

| Test | Where | Read | Rule |
|---|---|---|---|
| Six tracks of the mega swarm | six new helper sessions | ceilings by Dec 31, evening | half page of each track, written before its first game |
| 16,000 more clean games of `g3` | eight helpers, ordered 08:25 Dec 30 | once | every fault reported with its cause |

## Next steps
Calendar: strength test as soon as its conditions are met, perhaps on the night of Dec 29, by Jan 7 at the latest; candidate frozen about Jan 8, final test 3.5 to 4.6 days on three machines, reserve to Jan 14.

1. Each reading: recompute from the raw file, apply its rule, add to [LOG.md](../LOG.md), tell the owner.
2. Decided: `dcc70495` fights, 8 bits (the taught wide network had 50.35 ± 0.65 over 16,000 games, not shown).
3. Keep a refused turn under 3 s in all; fault check of at least 4,000 games on the final base; explain the slowest preview (7,765 ms of 8,000).
4. No lever is left before the strength test (the taught wide network at preview: 50.43 ± 0.69 over 16,200 games, not shown). Prepared, not started: practice games played by the taught wide network, only on spare machines (`candidate/docs/WIDE_ROUNDS.md`, approved, only after the strength test's first try, over by Jan 4). Also approved: a check at the ladder machine's speed (`candidate/docs/LADDER_MACHINE.md`, 16,000 simulator games, 3 hours): before the practice games if the strength test passes, after them if not.
5. Done: strength test passed; 4,100 clean games of `g3` without a fault. Builder makes the strong habit players (by Jan 5) and the student exploiter (by Jan 6), tried on older engines only.
6. **Final test approved by the owner on Dec 30** (words and scope in [DECISIONS.md](DECISIONS.md)), without the ladder part. Before the first game: rules commit read by the manager, clean games and student read, runners and readers tried in miniature, build frozen. Jan 8 at the latest.
7. Mega swarm: six tracks approved (`candidate/docs/MEGA_SWARM.md`), six new sessions; ceilings by Dec 31 evening, building until Jan 3, last deciding match starts Jan 4, everything read by Jan 7. Rules against luck in [DECISIONS.md](DECISIONS.md).
8. **g4** (g3 with track 3's repairs) passed "no harm" on Dec 30: 50.29 ± 0.69 against g3, 16,000 games. Its 4,000 clean games had no fault. Next: the 99% strength test against Salamence v1.6 on new teams (rule of Jan 3). Until both pass, g3 is the candidate. Tracks 2, 3, 4 and 5 are closed (3 left the repairs, g4); 1 and 6 are open.
9. **Early ladder test of g3** approved by the owner on Dec 31: the 600 clean games had no fault, page cbc8fc22c is with the integrator; timing check passed, starts by itself about 08:00 UTC on Dec 31. Before: a timing check on the ladder machine (integrator), then the integrator starts it on the approved account.
10. **The five changes to the final test** are approved and written in (f02419b4f, read by me). Opponents stay Tyranitar v1.13 and Metagross v0.3 though v1.14 and v0.4 are out, unless the owner says otherwise. Freeze with the build on Jan 8.

## Waiting on the owner (unanswered; don't nag)

- Ladder part of the final test (bar 5): not approved, needs a separate yes.
- (b) Whether wins using copies of our older engines count (treated as no).
- (c) Three strong players playing ten sets each against Salamence v1.4.
- Withdrawn on Dec 27, 08:01: whether Garchomp's machine should run test matches for Salamence. The match it was for has been played by Salamence itself. The four roads and their costs: builder's log, "Half page for the owner: which road next". None has been started.

## Only on this machine
- Scratch scripts that recompute the builder's intervals (`odds.py`, `c23chk.py`, `w23chk.py`, `c1chk.py`, `room.py`, `ev.py`). A few kB; rewrite in minutes from the rules in the builder's log.

## How to work on it
No build or matches here. To check a number (seconds; some scripts need numpy):
```
git fetch origin claude/youthful-thompson-ap1qo2
d=$(mktemp -d); git archive FETCH_HEAD candidate/lab candidate/results/phase1 | tar -x -C "$d"; cd "$d"
python3 -I candidate/lab/habits.py candidate/results/phase1/habits   # example; each script's head says what it takes
```
Then compute the mean and interval yourself, over **pairs** of games, not single games.

## What to read
- [DECISIONS.md](DECISIONS.md): what is still in force.
- [LOG.md](../LOG.md): every review, with numbers.
- Builder's branch, `git show FETCH_HEAD:<path>` after the fetch above: `candidate/docs/LOG.md` (all tests and rules), `CEILING.md`, `FINAL_TEST.md`, `PLAN.md`, `LADDER.md`, `EVIDENCE.md` in the same folder. The builder's own `candidate/docs/STATE.md` and `DECISIONS.md` hold its state; they were not on its branch at `4e38145bf`.
- The project-wide hand-over page: `docs/HANDOFF.md`.

## Salamence v1.7 (December 31, 08:55 UTC)

It is out since 13:25 UTC (`a8775b4bb`; level with v1.6 on Showdown, +0.25 [-2.4, +2.9]) and has our network r8 and our repairs. It is the same engine as g4 but for the rounding of two networks (`candidate/docs/SALAMENCE_17.md` on the builder's branch; source comparison repeated by the manager). No match between them will be played. Waiting on the owner: does "better than Salamence" mean v1.6 or always the newest version? The final test stays against v1.6. The builder owes a page on larger ideas by 18:00 UTC. Later that day v1.7 beat v1.6 in best of three at half time: open 54.55 ± 1.90, closed 53.85 ± 1.89 of 2,000 sets each (recounted; LOG, Dec 31 evening).

## Ladder round (g3)

Over at 17:11 UTC, December 31: 250 games, no fault, 2,914 of 2,914 decisions its own, slowest move 2,082 ms, slowest preview 7,377 ms. Score 165-85 against only 9 opponents, all with the bot rank: no strength claim, nothing about people. The one reading is done (LOG, Dec 31): nothing about people (9 first meetings); against returning bots 32% of moves and 48% of leads guessed right, no interval. On January 1 the owner put it back: `g3` plays Stockvish Bot without a game limit, and newer builds replace it after their checks (DECISIONS, January 1). Playing since 04:43 UTC, first game a win without a fault; on the Elo page at 1949 ± 63 (wide, 9 opponents). **`g4` took over at 05:15 UTC, January 1** (own entry and Elo row); `g3` ended at 169-86, no fault.

## Tracks (December 31, 12:30 UTC)

Tracks 2 to 6 are closed. Track 1 is open for one team throughout (+6.71 ± 2.88 at its ceiling); three habit players come next, a failure ends it. The perfect-judge check (`candidate/judge/`, bar 7.2) is dropped: -0.87 ± 4.76 points a game (January 1). The fault search found nothing in 8,000 games at its first look. Second look: 16,600 games, no fault. The three players: drawer held, +0.21 ± 0.32 over 80,000 games a side (recounted); copy of people expected about noon UTC Jan 1, switcher about 04:00 Jan 2; both to be played by a form that sees only what the Showdown log shows, and a new ceiling check of that form (middle under +3 ends the track; LOG, Jan 1); one look each, only with all 80,000 games a side saved. **January 1, 05:03 UTC:** the form that sees only the log passed its gain check narrowly, +3.71 ± 1.80 (needed +3); `copy2` runs, read about 13:00 UTC, then `switcher2`.
