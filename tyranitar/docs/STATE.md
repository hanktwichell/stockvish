# Tyranitar: state

Updated: 2026-12-28 03:17 UTC
Branch: `claude/bold-fermat-k1jrsz` · Folder: `tyranitar/` · Session: "Tyranitar"

## In short
Tyranitar is the second engine, written from scratch; the owner's brief is strength through team-building stat-point spreads tuned to the
changing metagame, and to be stronger than Dragonite. v1.12.0 is in play on both ladders since 2026-12-27 14:30 UTC. The first v1.13 candidate
(`cand13`) **failed** and was not sent. Now: a screen on hidden team sheets (v1.12's clearest weakness is against Salamence), testing a repair
of the guessed sets and how much knowing the sheets would gain.

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| v1.12.0 | in play, normal and best-of-three ladders, since 2026-12-27 14:30 UTC | `fb5280ef8`, merged to `main` as `c4cf797ed` | below | see [PLAYER.md](PLAYER.md), v1.12: gain on real ladder turns; 422-378 against v1.11 (not behind; lead within the error); Salamence -3.6 ± 4.1 (-2.9 ± 2.8 with a recheck), Dragonite +0.6 ± 4.0 |
| v1.11.0 | replaced by v1.12; still the baseline in the matches below | `61d36946a` | [PLAYER.md](PLAYER.md) | 888-712 (55.5% ± 2.4) against v1.10 |
| `cand13` | **failed and dropped**, not sent; the number v1.13 goes to the next candidate that passes | none (not pushed) | see Running now | 798-802 against v1.12 at 2 s a move |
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
**Screen on set guesses**, since 03:10 UTC Dec 28, on the session's machine, outputs not pushed, about 2.5 hours. `S/w13/run1.sh` (detached;
restart with `nohup setsid bash S/w13/run1.sh`, finished parts are skipped). Marker `S/w13/run1.done`; read `python3 S/w13/read.py mend sheet`.
- Against Salamence v1.5 (from `main`, built in `S/sal/tgt15`), which never sees our sheet. 960 games an arm (16 parts of 60), the same games in
  every arm, 0.7 s a move, `TYR_TRUST=0.65/0.05/0.2/0.95`, `TYR_TURN` unset. Results in `S/w13/r`.
- `base`: v1.12, hidden sheets. `mend`: v1.12 plus Salamence's repair of the harness's guessed sets (`TYR_MEND=1`, new file `ladder/src/mend.rs`,
  **unpushed**). `sheet`: v1.12 seeing Salamence's team sheet; a ceiling on what better set guesses could gain, not a candidate.
- Match program and engines run from `S/w13/root` (`git archive` of `origin/main`, `node_modules` linked from the repo).
- **Reading, fixed beforehand:** a screen, not a pass check. `mend` goes to a fresh confirmation set (new seeds) only if it is ahead of `base`, and
  enters a candidate only if the confirmation also holds. If `sheet` is not clearly ahead of `base`, work on set guesses is dropped.

The `cand13` queue and its safety games were stopped earlier.

**`cand13` against v1.12** (new `judge.net` tuned on ladder results and refitted ladder networks; no search code changed):

| Test | Result |
|---|---|
| Direct match `m13`, 2 s a move, 1,600 games | **798-802, 49.9% ± 2.4** (open 50.0, hidden 49.8), z -0.10, 0 errors |
| Ladder setup, 800 games | 385-415, 48.1% ± 3.5 (open 51.2 ± 4.9, hidden 45.0 ± 4.9) |
| Salamence v1.0, the same games | open 45.4% against 44.2% (+1.2 ± 5.7), hidden 43.5% against 47.1% (-3.5 ± 5.4), both -1.1 ± 3.9 |
| Dragonite v1.7, the same games | 59.9% against 61.4% (-1.5 ± 3.9) |

Condition 2 of the pass rule was met, condition 1 was not. The refitted judge and predictors showed small gains on replayed ladder turns and
none in games.

**v1.12 elsewhere.** Versus, final, with v1.11's match settings:

| against | open sheets | hidden |
|---|---|---|
| Dragonite | 57.7% ± 2.1 | 56.7% ± 2.3 |
| Salamence v1.4 | 48.4% ± 2.2 (-1.1 ± 2.9 from v1.11) | 44.8% ± 2.2 (-1.3 ± 2.9) |

Elo 1918 ± 25 (v1.11 1934 ± 24). The feared drop against Salamence **is not confirmed**. Integrator, normal ladder: the round with Team A-Volcarona
ended 130-120 (52.0%); adjusted for opponents, v1.12 minus v1.11 = -17 ± 75, v1.12 minus v1.10 = +23 ± 76; performance over rating +305 ± 63
against +246 ± 66. Now 250 games with Team S.

**Match settings** (Versus's): `TYR_TRUST=0.65/0.05/0.2/0.95`, `TYR_TURN` and `TYR_LADDER` unset, for v1.12 as for v1.10 and v1.11.

## Next steps: v1.13
The owner's authorisation: send v1.13 to the Integrator when it passes, both ladders when merged, then v1.14; nothing after that. Same pass rules
as before ([DECISIONS.md](DECISIONS.md)) unless others are announced before the first result.

1. Read the screen on set guesses (see Running now) by its rule. Not another judge refit.
2. Then a new candidate from what that shows, judged by the pass rule; then v1.14. Nothing after v1.14 is authorised.
3. Still open: the likeliest pick at preview on best of three on the ladder; open sheets against engines; refit the predictors with every version.

Longer thinking and memory of earlier games gain nothing measurable on ladder turns (`S/v13/head.txt`). Ideas: predictors for new match opponents; one shared memory of all our engines' games; why we use Protect less than Salamence. What v1.12 changed and how it was measured: [PLAYER.md](PLAYER.md), "v1.12"; its networks learned from the games
those measures used, so scores on them no longer count.

## Open questions and known faults
- **Waits for the owner, via the Integrator:** whether to correct the live opponent memory files after an old memory bug. Don't touch them until then.
- With hidden sheets v1.12 is behind Salamence v1.4 (44.8% ± 2.2). v1.12's suspected drop against Salamence from v1.11 is not confirmed.
- The v1.12 gains on ladder turns are replayed turns, not games.
- `a_long_game` is sensitive to load: it gives 300 ms of clock time and failed twice for the Integrator at lowest priority on a crowded machine; it passed at normal priority. Fixed (3 s; checks unchanged) only in
  `S/exp13/tyra`: carry that into the next candidate.
- "errors" counted in some runs are refused Protects under a hidden Imprison: harmless.
- Stale predictors lose value within days; the old `ladder.picks` (7,439 older games) had.

## Only on this machine
`S` = `/tmp/claude-0/s/709236539211/scratchpad`. Sizes by `du` on 2026-12-27.

| What | Size | To make again |
|---|---|---|
| `S/exp13`: **not pushed**. `tyra`: the failed `cand13`'s source, networks and the `a_long_game` fix (build `S/cand13`); `head`: `replies_h` | 25 MB when last measured | source can't be, except by writing it again |
| `S/w13`: screen on set guesses; `root/tyranitar` holds `mend.rs` (**not pushed**) | size not measured | scripts described under Running now; `mend.rs` only by writing it again |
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
