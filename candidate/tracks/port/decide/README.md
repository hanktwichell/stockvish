# The reader's deciding match: runner and rule

Written Jan 1, 2027, 21:00 UTC, while `switcher2` plays and before any score of it, of the real test or of the tests against fooling. Why this size, and what a pass would be worth: [`../../../docs/READER_MATCH.md`](../../../docs/READER_MATCH.md). **Not ordered yet.** It is played only if `switcher2`, the real test ([`../real/`](../real/README.md)) and both tests against fooling ([`../fool/`](../fool/README.md)) hold, after `g4`'s strength test, and with the manager's go. Last start Jan 4.

## Rule
- **Who:** the reader (`g5` with `rd=`) and its twin (the same program without it), both with `g4`'s own memory, 2 s a move, 6.8 s at preview, in real Showdown.
- **If `g6` is kept** (the manager, Jan 2, 04:45; [`../../../docs/SECOND_OPINION.md`](../../../docs/SECOND_OPINION.md)): both arms have `g6`'s second opinion, `SECOND=1` on every machine and for the whole match; the program is then `build/g7.patch`, which is `g6` and the reader, a three-way merge without a conflict. Nothing else changes, the rule neither. `flow.sh` passes with the switch and without (Jan 2, 05:12). Before its first game `g7` has to play as `g6` without `rd=` and as `g5` without `top=` on recorded turns.
- **Without the repair of refused moves, in both arms** (the manager, Jan 2, 14:56, before any game): no `TOLD=1`, as in the strength test. Our side plays through harness `0deeb967` (that of `g5` and `g7`, [`../../../match/harness.txt`](../../../match/harness.txt)) **in both arms**: the twin is the same program through the same harness, only without `rd=`. `read_decide.py` holds that sum itself and is asked before every pair; another one is refused, by the look as well. If the frozen build is to have both the reader and the repair, those two together have played no counted game: then exactly that build needs 600 clean games with tiles of its own before the freeze, besides the trial against the four fixed opponents, and the final report says that this match was played without the repair.
- **Against:** Dragonite v1.12 (`c4dcef458`) and Tyranitar v1.10 (program `c1970a17d`, harness of v1.9 `a47ea9f04`, as in Versus). Named on Dec 30, 10:48 (`29d7ce971`), met in no match of ours. At their releases' settings **without a memory**: the claim is about an opponent who remembers nothing. So everything that works only with one is left out (`mem`, `mw`, `op`, `hb`, `bk`, `own`). Neither is one of the final test's versions.
- **How many:** 160 runs of 100 games in each arm, 80 against each engine, 32,000 games. One pair of development teams throughout a run, then an empty memory. Two runs have the same teams with the sides swapped and count as one: 80 pairs of teams. Half open, half closed sheets. Both arms of a run play at the same time on the same machine with the same teams, seats and seeds (940101 Dragonite, 940102 Tyranitar; nothing else uses them).
- **PASSED only if** the lower end of the **99%** interval of the reader's share of points less its twin's, both engines together, is above 0. Otherwise the reader is dropped. One look (`read_decide.py`), when all runs are gathered and the raw files committed. Nothing is added near the line, no engine and no kind of sheets is picked out.
- **Into the build only if** the gain is also at least 0.076 in odds in the middle, as large as the loss against somebody who changes their play (added Jan 2, before any score of the real test, accepted by the manager 00:38; [`../../../docs/READER_MATCH.md`](../../../docs/READER_MATCH.md), section 7). It can only make it harder; the verdict above stays as it is. `read_decide.py` prints it as a line of its own, FOR THE BUILD, with and without the faulty games.
- **Faults, breaks and standstills** as in the real test: a fault of either side or of the runner stops and hides the score until it is explained in writing, then the verdict must also hold without those games and their partners; a fault of ours stops the road until the manager has accepted its explanation; only a recorded gap of the clocks over one second makes a game void, and it is played again.
- **The wording of a pass:** "On development teams, against an opponent who plays the same six against our same six 100 times in a row, and who remembers nothing, the reader wins more than `g4` with its own memory." With it, always: what the single engines and kinds of sheets gave, that nobody who remembers was among them, and what the tests against fooling found.

## Play
    bash decide.sh WHO WORKDIR HUBW PAIRS...

`WHO` is `helper:K` or `track:N`, `HUBW` a helper's work folder (`-` on a track). Pairs 0 to 39 are Dragonite's, 40 to 79 Tyranitar's, even ones open, odd ones closed; a pair is two runs in both arms, 400 games. `VS=DIR` uses what the real test has already built. A slower machine gives a pair away with `touch WORKDIR/skip.P` before it has begun it; `touch WORKDIR/stop` stops before the next pair. Trial: `TRY=1`.

Who plays what is fixed in the log before the first game: [`WHO.md`](WHO.md), 13 machines, six or seven pairs each, half of them against either engine. Every hour a copy of the unfinished games goes to the machine's own branch ([`../hourly.sh`](../hourly.sh), files `WORKDIR/decide/*/*.jsonl`).

| File | Use |
|---|---|
| `decide.sh` | a machine's pairs; the games themselves are played by [`../real/series.js`](../real/series.js) |
| `gather.sh DIR WHO...` | the raw files from all branches, unopened; names what is short, missing or double |
| `read_decide.py DIR` | the one look |
| `madeup.py` | tries the one look on invented results: 48 cases, all right (Jan 2, 15:01; the last ones for the build's line, the harness and the program's sum) |
| `try.sh` | the trial with real games |
| `flow.sh DIR` | `decide.sh` and [`../real/real.sh`](../real/real.sh) from the first run to ALL DONE with a stand-in for the games and a GitHub in a folder: sending, void games, a break, a kill, the change of engine (Jan 1, 22:57: all as it must) |

## Still to do before it may start
- Done: the trial with real games on a machine with AMX (`try.sh`, track 3). First try, Jan 1, 22:42 to 22:51: ended by a fault of `decide.sh` after the first run without a void game; mended (784ff1cf00). Second, 23:15 to 23:31: 48 games, both games with a standstill void and played again, killed and gone on to ALL DONE, no fault of either side, our slowest move 2,323 ms, preview 6,940 ms (`candidate/tracks/3/raw/decide_trial.txz`, commit b01712c27). 27 s a game: about 120 machine-hours for the whole match, 12 hours on ten machines, 9 on fourteen.
- Done: the manager has tried `read_decide.py` on nine made-up results of its own, all right (Jan 1, 21:00; `garchomp-manager/checks/fake_decide.py` on its branch).
- The manager has fixed the rule (Jan 1, 20:59) and has given **no go yet**.
