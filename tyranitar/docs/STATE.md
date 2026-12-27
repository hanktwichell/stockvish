# Tyranitar: state

Updated: 2026-12-27 21:20 UTC
Branch: `claude/bold-fermat-k1jrsz` · Folder: `tyranitar/` · Session: "Tyranitar"

## In short
Tyranitar is the second engine, written from scratch; the owner's brief is strength through team-building stat-point spreads tuned to the
changing metagame, and to be stronger than Dragonite. v1.12.0 is in play on both ladders since 2026-12-27 14:30 UTC, and v1.13 has started.
The **v1.13 candidate is frozen** (a judge tuned on ladder results, refitted ladder networks) and its pass checks are running; it exists only
on the session's machine. Next: read the checks; if it passes, port it as 1.13.0 and send it to the Integrator.

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| v1.12.0 | in play, normal and best-of-three ladders, since 2026-12-27 14:30 UTC | `fb5280ef8`, merged to `main` as `c4cf797ed` | below | see [PLAYER.md](PLAYER.md), v1.12: gain on real ladder turns; 422-378 against v1.11 (not behind; lead within the error); Salamence -3.6 ± 4.1 (-2.9 ± 2.8 with a recheck), Dragonite +0.6 ± 4.0 |
| v1.11.0 | replaced by v1.12; still the baseline in the matches below | `61d36946a` | [PLAYER.md](PLAYER.md) | 888-712 (55.5% ± 2.4) against v1.10 |
| v1.13 | frozen candidate, pass checks running; no number until it passes; **not pushed** | none | v1.12's settings; below | replayed ladder turns only, not proven |
| v1.10.0 | replaced by v1.11 | `c1970a17d` | | 849-751 against v1.9 |

v1.12 ladder settings (`FILE` is the memory file, `.../` the build folder):
- Normal ladder: `eng:2000:cts:pv=7500:ad:mem=FILE:mw=0.9/4:own:op:tp:path=.../tyranitar-engine`, env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95`
- Best of three (open sheets): `eng:2000:ots:pv=7500:ad:mem=FILE:mw=0.9/4/0.35:own:op:tp:path=.../tyranitar-engine`, env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95 TYR_LADDER=open`
- Teams (Integrator): normal ladder Team A-Volcarona first, then Team S; best of three Team S. v1.11's last round ended about 80-65 with Team A-Volcarona (Integrator's figure, approximate).

Network files in `tyranitar/data/` as of v1.12, sha256 (`dragonite`, `people`, `salamence` nets and their picks are unchanged since v1.11):

```
0c12c9cc8949a9729c4b113e708477b2f8b97d5337c089dbc9e09a75b0a28977  judge.net
1bf971739ac837dbf3ec5221ee32a1dcf20b4c7c1d0c9b00845f20605ebab9dc  brief.net
a3f7e6e1ea5417d8709e3aa163ea21c4c5ad545842915b7af8339018fa0ffa23  value.net
01dfa0f797fae133dfd3f50f467a6efc46e88e884e77f08fed96deeed0d617dc  ladder.net
0a69077210905a48336b20280898951bdf0a8bfb0f538dc664f1e84b22d61e96  ladder.picks
b02574c922f605fbf77e59349ac2642d04a4d8875e06c755376f2c4b1f644771  open.net
e33c50cdfb1761dd8ffd2a50f500a5036631bca1e7fe4a908b0932b6bea9b5c6  open.picks
```

## Running now
On the session's machine: `bash S/v13/queue.sh`, started about 21:18 UTC, outputs not pushed. To restart: `nohup setsid bash S/v13/queue.sh`; finished
parts are skipped. Read a part only when its marker exists. In order:

| Part | Games | Marker |
|---|---|---|
| Ladder setup against v1.12 (`te40`) | 800, our 15 teams, half open half hidden, 2 s; `S/v13/own`, read with `S/v13/own.py` | `S/v13/own.done` |
| Salamence v1.0 | arms `P3`, `P3h` against `P2`, `P2h` (v1.12), in `S/v9/sw` | with the next |
| Dragonite v1.7 | `cand13_*` against `cand_*` (v1.12), 1,000, in `S/v10/d` | `S/v13/crit2.done` |
| Match against v1.12, 2 s a move | 1,600 (20 parts of 40 open, 20 hidden), `m13`, `m13h` in `S/v11/m` | `S/v13/match.done` |
| Safety | `S/gateR.sh`, 420 games, log `S/ready/gateR.log` | `S/ready/gateR.done` |

**Pass rule**, announced to the user before any result (the same as v1.12's):
1. Either beats v1.12 at 2 s a move (1,600 games at z >= 2.80, 3,200 at z >= 1.977, not behind in open or hidden), or gains on ladder turns played
   after its training data (after 19:21 UTC Dec 27) by more than the error with no judge clearly against, and isn't behind v1.12 in the 800
   ladder-setup games.
2. No worse than v1.12 against Salamence and Dragonite on the same games.
3. Unit tests and ladder safety.

**The candidate:** build `S/cand13`, source `S/exp13/tyra`. From v1.12 it differs in `data/judge.net`, `ladder.net`, `ladder.picks`, `open.net`,
`open.picks` and `a_long_game`'s 3 s; no search code changed. Same ladder settings as v1.12. sha256:

```
919bbd99e9728e445c1f21a5798556b9b3d61ce0be58909c2ea514ac3fe7ca94  cand13
1b6223209da1d7867126beee0e363e1efc795416ea7ccee2e03bb144111cbaa9  judge.net
ba28317c8a4384f68beb4f6b8b6cdc3779cb25d0721e05cde4eb031e1002177b  ladder.net
65fd426fc0eb57878f21e38b854db19f1558075346aedeb41d65ae7558da6cf5  ladder.picks
c7c9e216e433631118aa054106bc670cbb1e2e800331871f3a297ee195ac1b47  open.net
3708a303f65305496978f1c54b3e91404932aad222619c74dcac1e99179fdee1  open.picks
```

- **Judge** (`jS.net`): `tools/train.py --teach judge.net --init judge.net --share 0.5 --lr 0.0002 --epochs 3` on `lad.pos`, `recent.pos` twice,
  `b3.pos` (6,994 best-of-three games), `n5.pos` three times. The same without `n5` (`jG`) scored 0.4157 on `n5` against 0.4192 for v1.12's judge.
- **Predictors:** all four refitted on rows recomputed with the new judge, with `n5` and 1,787 newer best-of-three games (`S/v13/rows/ship.sh`).
- **Why this kind of judge** (`S/v13/jrep.txt`, 9,228 unseen turns of 1,633 games, over v1.12's settings; the trial judges, not `jS` itself): `jE`
  +0.11 ± 0.15 points a turn (first engine's judge), +0.16 ± 0.23 (played out); `jD` -0.08, -0.07.

**Where there is room** (`S/v13/head.txt`): longer thinking and memory of earlier games gain nothing measurable; knowing the opponent's exact action
would be worth +7.0 to +8.5 points a turn, which can't be reached.

**Elsewhere:** Versus is running 2,000-game matches of v1.12. v1.11's final matches: ahead of Dragonite v1.9 and Metagross v0.2, about even with
Salamence v1.4 with open sheets (49.6%), behind it with hidden ones (46.1%).

**Match settings** (Versus's): `TYR_TRUST=0.65/0.05/0.2/0.95`, `TYR_TURN` and `TYR_LADDER` unset, for v1.12 as for v1.10 and v1.11.

## Next steps: v1.13
The owner's authorisation: send v1.13 to the Integrator when it passes, both ladders when merged, then v1.14; nothing after that. Same pass rules
as before ([DECISIONS.md](DECISIONS.md)) unless others are announced before the first result.

1. Read the queue's results against the pass rule. Run the unit tests. If it fails: don't send it; tell the owner why.
2. If it passes: port `S/exp13/tyra` to `tyranitar/` as 1.13.0, merge `main`, test, push, send commit and settings to the Integrator.
3. Then v1.14, the same way: teams and spreads are next after the judge. Nothing after v1.14 is authorised.
4. Still open: the likeliest pick at preview on best of three on the ladder; open sheets against engines; refit the predictors with every version.

Also in v1.13, done in the working copy: `a_long_game` in `tests/player.rs` gets 3 s instead of 300 ms; its checks are unchanged.

Ideas for later: predictors for new match opponents; one shared memory of all our engines' games; why we use
Protect less than Salamence. What v1.12 changed and how it was measured: [PLAYER.md](PLAYER.md), "v1.12"; its networks learned from the games
those measures used, so scores on them no longer count.

## Open questions and known faults
- **Waits for the owner, via the Integrator:** whether to correct the live opponent memory files after an old memory bug. Don't touch them until then.
- v1.12 may be a little weaker than v1.11 against Salamence with open sheets (-4.6 ± 4.0 over 960 games). Less certain than it looked: sets of
  games swing a lot. Versus's matches decide.
- The v1.12 gains on ladder turns are replayed turns, not games.
- `a_long_game` is sensitive to load: it gives 300 ms of clock time and failed twice for the Integrator at lowest priority on a crowded machine; it passed at normal priority. Fixed only in the unpushed v1.13 copy.
- "errors" counted in some runs are refused Protects under a hidden Imprison: harmless.
- Stale predictors lose value within days; the old `ladder.picks` (7,439 older games) had.

## Only on this machine
`S` = `/tmp/claude-0/s/709236539211/scratchpad`. Sizes by `du` on 2026-12-27.

| What | Size | To make again |
|---|---|---|
| `S/exp13`: **v1.13 candidate source and networks, not pushed** (`tyra`; `head` for `replies_h`); `S/cand13` its build (23 MB) | 25 MB when last measured | source can't be, except by writing it again; networks as above |
| `S/v13`: newest games' rows (`new`, `rows`), judge positions, judges `j*.net`, match scripts | over 665 MB | games from public ladder logs; time to remake not recorded |
| `S/lad`, `S/lad2`: ladder games as training rows | 1.4 GB, 744 MB | as for `S/v12/g`; time not recorded |
| `S/v12/g`: training rows (about 18 million numbers) | 1.8 GB | about 15 min: `tools/ladder_decisions.js`, `engine/tools/logs/ingest.js`, `ladder/`'s `decisions` (from `fb5280ef8` on) |
| `S/v12/pk`: preview rows and fitted picks | 258 MB | about 15 min, the same with `PREVIEW=BOOK.json`, then `picks` and `tools/picks.py` |
| `S/v12/b3`: best-of-three replays and rows | in `S/v12` (3.4 GB in all) | download again (under an hour of requests); holds players' names, never commit |
| `S/book.json`: real tournament teams, used for `tp=` and `PREVIEW` | 0.65 MB | how it was made is not recorded here |
| `S/v9/recteams.txt`: 100 tournament teams for matches | 92 KB | not recorded here |
| Self-play positions for the judge: `S/v11/g`, `S/v11/vs` (`S/op/tr*.pos` were deleted on Dec 27 for disk space) | 6.5 + 7.8 GB | **can't be made again cheaply** (days of compute); `judge.net` itself is in `tyranitar/data` |
| Match scripts `S/v11/*.sh`, `S/v12/*.sh`; safety-check scripts `S/ready` | small (`ready` 195 MB with logs) | write again from [PLAYER.md](PLAYER.md) |
| Engine builds `S/te*` (`te40` = v1.12 merged build, `te36` = v1.11, `te28` = v1.10), 660 MB together; `S/de7` (Dragonite v1.7), `S/sal` (Salamence v1.0) | 16 MB, 136 MB | rebuild from the commits |

## How to work on it
Machine used: 4 cores, 15 GB. Timed matches need it alone, 4 games at a time. Showdown checkout: `/home/user/smogon/pokemon-showdown`.

```bash
cargo build --release --manifest-path tyranitar/Cargo.toml
cargo build --release --manifest-path tyranitar/ladder/Cargo.toml
cargo test --release --manifest-path tyranitar/Cargo.toml
```

A ladder-setup match between two builds, from `engine/` (A = new, B = baseline, each `path=` a script that exports `TYR_TURN=0.95` and runs its build):

```bash
SHOWDOWN_DIR=... TYR_TRUST=0.9/0.02/0.05/0.95 node harness/battle.js \
  --p1 'eng:2000:cts:pv=7500:ad:mw=0.9/4:own:op:tp:mem=A.mem:path=A.sh' --p2 'eng:2000:cts:pv=7500:ad:mw=0.9/4:own:op:tp:mem=B.mem:path=B.sh' \
  --teams ../versus/results/teams.txt --games 50 --seed 98501 --jobs 1 --json --logs LOGS > out.json
```

For open sheets use `ots`, `mw=0.9/4/0.35`, `TYR_LADDER=open` (v1.12 on), and seeds 98001 up. `ownall.sh` runs 8 such chunks of 50 for each, 4 at once.

## What to read
- [PLAYER.md](PLAYER.md): every version of the player, with evidence and what was tried and left out.
- [../README.md](../README.md): what Tyranitar is, the spread optimizer and its commands.
- [METHOD.md](METHOD.md), [RESULTS.md](RESULTS.md): how the spread tuning works and its results.
- `tyranitar/ladder/src/main.rs`, top comment: the protocol and the `TYR_*` variables.
- [DECISIONS.md](DECISIONS.md): what was decided and why.
- `ladder/versions.json` on `main`: what ran on the ladder and when.
- Branch `session-notes/tyranitar-v1.4-to-v1.6`, `docs/sessions/`: an older session's summary (2026-12-24, partly overtaken).
