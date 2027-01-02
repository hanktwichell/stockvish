# Track 4: where things stand (Jan 2, 2027, 06:40 UTC)

**My own idea is finished: no.** No cause of points given away by the search reaches 1.0 a game (largest +0.42 ± 0.46), so nothing is built. Result in [`LOG.md`](LOG.md), plan below. Nothing of it is open; seeds 945000 up stay unused. Since then this machine plays jobs the builder sends. **No score of them is read here, ever; raw files are pushed unopened.**

## Now: the match `second1`, units 41 to 60
`g6` (`g4` and a second opinion of the wide network) against `g4`, both our own builds. Plan: `candidate/second/WHO.md`, step 2, rule `candidate/docs/SECOND_OPINION.md`, on `claude/youthful-thompson-ap1qo2`. The builder's word came Jan 2, 06:32 UTC (manager's go 06:28). **Nobody looks at who won.**
- Runs since 06:32 UTC from `/root/second` at e5ba9b92c, programs 28bbadaf and a8a2a077; about 45 minutes a unit, so until about 22:00. Nothing else may compute beside it.
- Command, the same after a restart (finished pairs are kept): `cd /root/second && setsid nohup bash candidate/match/pairs.sh /root/swarm none second1 41 60 >> /root/swarm/second1.txt 2>&1 < /dev/null &`
- Always one watcher waiting: `bash now/watch_match.sh DONE` (DONE = units finished). Every two hours and at the end `bash now/save.sh match` (files unopened to `raw/second1/`).
- Write to the builder at once for FAILED or a unit that isn't "0 with a fault", and at ALL DONE. A fault doesn't stop the match.
- **On a new machine:** worktree at e5ba9b92c, same command, FROM = the first unit missing in `raw/second1/`; tell the builder, since a unit cut off is played again from its start there.
- **Not for this machine:** `g4`'s strength test (`strength2`), because its opponent is Salamence v1.6.

## Paused: the fault search `cleanh`, on again after the match if the builder wants it
`g4` against itself in Showdown, units 2201 to 2400 of 100 games. **When this was written 53 units were done (2201 to 2253), 5,300 games, none with a fault; slowest move 2,288 ms (limit 3,000), slowest preview 6,913 ms (limit 8,000).** Status lines: `raw/status.txt`; files: `raw/cleanh/`.
- Stopped Jan 2, 06:28 UTC, before unit 2254. Runs detached from `/root/g4search` at 19d07a6ae; "programs a8a2a077 and a8a2a077" must stand in its start line. Output `/root/swarm/out.txt`. Nothing else may compute beside it. Pause: `touch /root/swarm/stop`, wait for STOPPED. **After a pause or a restart of this machine:** `bash now/start_search.sh` (removes the stop file, skips finished units). Keep the word `none` in the command: with a branch's name there the script would replace the whole branch.
- About every two hours `bash now/save.sh search`. Write to the builder only if a unit isn't "0 with a fault, 0 only ...", at FAILED or STOPPED (with the last 30 lines of `/root/swarm/out.txt`). A fault is no reason to stop; repair nothing.
- Ends when the builder says so, otherwise Jan 3, about 22:00 UTC: `touch /root/swarm/stop`, wait for STOPPED, save, report.

## Done: spare runs of `switcher2`, for slower machines
Plan: `candidate/tracks/port/SWITCHER2.md` and, for the last three, `candidate/docs/LOG.md` (Jan 1, 19:2x, 8eda3d959), on `claude/youthful-thompson-ap1qo2`.

| Runs | For | State |
|---|---|---|
| 4124 to 4247 | part 8, helper 8 | **sent**, e316d231d, `raw/spare/`; checked by the builder |
| 4564 to 4719 | part 9, track 6 | **sent** 19:50, a9cbaaaf6, `raw/spare/` |
| 3652 to 3695 | part 7, helper 7 | **sent** 20:43, 9c27fdf31, `raw/spare/` |
| 1740 to 1783 | part 3, helper 3 | **sent** 21:34, 29039188a, `raw/spare/` |
| 4076 to 4123 | part 8, helper 8 | **sent** 22:32, 0be28ae1c, `raw/spare/` |

All five are sent; nothing of them runs. Folders, if more are ordered: `/root/t1` at f78fcbf9c (the program), `/root/hand` at bdad724950 (the script); `bash now/start_spare.sh "FIRST END" ...` starts them and the hourly copies (`raw/hourly/`, only for a lost machine; the ones there now are finished jobs'). When a job says ALL PLAYED: `bash now/save.sh spare FIRST-END`, send the builder the commit and both sha256. Pause the search first.

## Finished earlier on this machine
All reported and on this branch: `cleang` 1 to 20 (2,000 games, no fault), `cleann` 4 to 6 (300, no fault), `raw/copy` and `raw/judge` (not read here). Jan 1: speed of the fooling tests at da6f5c7f1, numbers in the log.

## What is only on this machine
- The unit of the search that isn't finished, and units since the last `save.sh search`. Nothing else that matters: worktrees, programs, networks and the bench are made again by the scripts.

**On a new machine** (4 processors with AMX and VNNI), from a checkout of this branch:
1. `git fetch origin claude/youthful-thompson-ap1qo2`, `git worktree add --detach /root/g4search 19d07a6ae`.
2. `bash now/start_search.sh N`, N the first unit missing in `raw/cleanh/`.
3. Keep one background command waiting (`now/watch_spare.sh DONE`, `now/watch_search.sh DONE 99`; DONE = jobs or units finished so far, in this machine's own files): a machine whose session is idle can go down. `save.sh` and `start_spare.sh` want `TRAIL`, the closing lines of a commit.

**Rules that bind here:** `candidate/tracks/README.md`, "Never". Push to this branch only, no pull request, no merge, no force; messages only to the builder's session.

---

# Track 4, half a page before the first game (Dec 30)

**Question.** How many points a game does `g3`'s move at 2 s give away against a far longer search with every legal move, and through which cause?

**What code and log say about the brief**
- *Cut moves:* true, a move left out at the root is never looked at again (`cut` in `Search::run`). Every earlier long search had the same lists.
- *Dice:* half true. The first throw of every cell of a node already has the same dice (`fill`); only the later ones differ (`grow_cell`). Four shared throws first (`base=4`) and two inside the set of three were tried: +0.06 ± 0.08 and -0.01 ± 0.09 points a turn, 50.24 ± 0.83 at one second. Four times the time gained 0.09 ± 0.08 and 0.02 ± 0.07 a turn. So little can be left here.
- *Inner lists:* Salamence found 4 / 6 / 8 alike (0.50 / 0.41 / 0.44 a turn at 300 ms), but judged by a search with lists of 6 itself.

**What changes** (`away.patch`: `src/search.rs`, `src/player.rs`, new `src/bin/away.rs`; all off by default, the same game as before then): long searches may solve the root less often, dice may be shared by all cells, a judge may look again at given moves.

**Ceiling test.** `run.sh D build`, `make`, `clock`, `long`; one look with `read.py D/clock.out D/long.out D/long.out`.
- **Positions:** 600 games of `g3` against itself, simulator, `r8`, 1,000 steps, own previews with 30 searches, development teams, seeds 940000 to 940599. Open sheets, the unseen Pokémon hidden (up to six worlds, as `g3` guesses). Of each game one whole turn of one seat, drawn evenly, counted times the number of turns a side: so the mean is points a game. Not in it: closed sheets, replacements.
- **At 2 s with a clock, two at once, nothing beside it** (seeds 941000 up): `g3` three times (B), with whole lists at the root twice (C), with the k-th throw of every cell alike twice (S).
- **Long, by steps** (seeds 942000 up): L the same lists, 120,000 steps; F whole lists for both sides, 120,000; W the same with inner lists of 12, 80,000 (5 or more standing); E the same with inner lists of 16 and depth 30, 40,000 (at most 4 standing). `g3` makes 4,000 to 5,000 steps in 2 s, so L and F are about 27 times as long, not the brief's hundred: a hundred doesn't fit before Dec 31, 18:00.
- **Judge:** one more search of the kind of W or E with its own dice (100,000 or 50,000 steps), then 30,000 or 20,000 on the moves the others chose, alike. A choice is worth what the judge says of it. So no search is judged by its own luck.

| Number | Points a game |
|---|---|
| ALL | W or E less B |
| 1 cut moves | F less L |
| 2 endgames | E less F, at most 4 standing |
| 3 dice (and time) | L less B |
| 4 inner lists | W less F, 5 or more standing |

**Rule.** A cause goes on only if its **middle is at least 1.0 and its lower end (95%) above 0**. If none does: stop, whatever else is in the table. If several do, only the one with the largest middle is built. C and S are for information and can't pass anything. Expected interval: ± 0.6.
**Limits:** same network as judge, so errors of the search only; against sound replies, so a choice an exploiter could punish counts as good; the judge has faults of its own.

**Real test, only then:** the cause's smallest version in `g3` against `g3`, simulator, equal time, one second a move, 16,000 games, seeds 945000 up, development teams, 95% **lower end above 50**. It only chooses; the builder's second match decides.

**I expect** ALL +0.8, cut moves +0.3, endgames +0.2, dice and time +0.3, inner lists 0. **Odds** that a cause passes the ceiling: 1 in 8; that something is kept in the end: 1 in 40.
