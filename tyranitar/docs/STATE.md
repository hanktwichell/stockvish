# Tyranitar: state

Updated: 2026-12-27 18:02 UTC
Branch: `claude/bold-fermat-k1jrsz` · Folder: `tyranitar/` · Session: "Tyranitar"

## In short
Tyranitar is the second engine, written from scratch; the owner's brief is strength through team-building stat-point spreads tuned to the
changing metagame, and to be stronger than Dragonite. v1.12.0 is in play on both ladders since 2026-12-27 14:30 UTC, and v1.13 has started.
Now: confirming on fresh games (`conf.sh`) a team-preview setting for open-sheet matches against engines.
Next: read it, then the rest of the v1.13 plan below.

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| v1.12.0 | in play, normal and best-of-three ladders, since 2026-12-27 14:30 UTC | `fb5280ef8`, merged to `main` as `c4cf797ed` | below | see [PLAYER.md](PLAYER.md), v1.12: gain on real ladder turns; 422-378 against v1.11 (not behind; lead within the error); Salamence -3.6 ± 4.1 (-2.9 ± 2.8 with a recheck), Dragonite +0.6 ± 4.0 |
| v1.11.0 | replaced by v1.12; still the baseline in the matches below | `61d36946a` | [PLAYER.md](PLAYER.md) | 888-712 (55.5% ± 2.4) against v1.10 |
| v1.13 | started; working copy `S/exp13/tyra`, **not pushed**; nothing to hand over yet | none | | |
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
**Confirmation run**, on the session's machine, outputs not pushed: `bash S/v12/conf.sh`, started about 18:01 UTC, about 80 min. Marker `S/v12/conf.done`.
- Open sheets against Salamence v1.0, 960 new games an arm: `F1` = v1.12 (`S/te40`), `J1` = the same with `VGC_PICK=max TYR_TRUST=0/0/0/0` (likeliest
  pick, no predictions at preview). Chunks 41-56 in `S/v9/sw`.
- Rule, fixed beforehand: `J1` goes into v1.13, for open-sheet matches against engines only, only if `J1` minus `F1` is above its 95% error. Read only
  when all are done. Hidden sheets stay as they are.
- **Count chunks 41-56 only**: `S/v9/sw` also holds `F1` and `J1` chunks 31-38 from the screen, and the scripts in `S/v12` pick up every chunk there.

**Preview screen** (done, `python3 S/v12/pick.py`): v1.12 against Salamence, chunks 31-38, 480 paired games a cell, change from `F1`/`F1h`:

| arm | open | hidden |
|---|---|---|
| `H1` likeliest pick | +5.0 ± 5.7 | -3.1 ± 5.6 |
| `I1` no predictions at preview | +5.6 ± 5.5 | -1.7 ± 5.7 |
| `J1` both | +8.1 ± 5.6 | -3.8 ± 5.7 (one error, Salamence's own) |

`J1` is the best of six comparisons and the baseline was unusually low in that set, hence the confirmation.

**Finished:** v1.12's pass checks ([PLAYER.md](PLAYER.md), "v1.12"), and a recheck and cause test of its open-sheet loss against Salamence
(-4.6 ± 4.0, no single culprit; [DECISIONS.md](DECISIONS.md)). Versus is running 2,000-game matches of v1.12.

**v1.11's final matches, from Versus** (over v1.10 on the same pairings; part may be the newer harness):

| against | open sheets | hidden | over v1.10, open / hidden |
|---|---|---|---|
| Dragonite v1.9 | 1,170-855 (57.8% ± 2.3) | 1,292-958 (57.4% ± 2.4) | +3.1 ± 2.9 / +5.7 ± 3.0 |
| Salamence v1.4 | 1,004-1,021 (49.6% ± 2.2) | 1,038-1,212 (46.1% ± 1.9) | +4.5 ± 2.8 / +6.1 ± 2.3 |
| Metagross v0.2 | 1,038-987 (51.3% ± 2.0) | 1,414-836 (62.8% ± 2.1) | +5.5 ± 2.5 / +5.9 ± 2.6 |

Elo 1934 ± 24 against 1888 ± 22 for v1.10. It is clearly behind only Salamence v1.4 with hidden sheets.

**Match settings** (Versus's, for v1.10 and v1.11): `TYR_TRUST=0.65/0.05/0.2/0.95`, `TYR_TURN` unset. Versus was asked to use exactly the same for v1.12,
with `TYR_LADDER` unset, not the ladder's new trust: with `TYR_TURN` unset the trust acts only at preview.

## Next steps: v1.13
The owner's authorisation: send v1.13 to the Integrator when it passes, both ladders when merged, then v1.14; nothing after that. Same pass rules
as before ([DECISIONS.md](DECISIONS.md)) unless others are announced before the first result.

1. Read the confirmation run. Take the size of the Salamence loss from Versus's v1.12 matches.
2. Refit all four ladder networks on the newest games: they go stale in days.
3. Individual opponents' habits in memory.
4. The likeliest pick at preview on best of three (the screen above was against an engine, not the ladder).
5. Open sheets against engines.

Also in v1.13, done in the working copy: `a_long_game` in `tests/player.rs` gets 3 s instead of 300 ms; its checks are unchanged.

Ideas for later: predictors for new match opponents; one shared memory of all our engines' games; why we use
Protect less than Salamence. What v1.12 changed and how it was measured: [PLAYER.md](PLAYER.md), "v1.12"; its networks learned from the games
those measures used, so scores on them no longer count.

## Open questions and known faults
- **Waits for the owner, via the Integrator:** whether to correct the live opponent memory files after an old memory bug. Don't touch them until then.
- v1.12 is probably a little weaker than v1.11 against Salamence with open sheets (-4.6 ± 4.0 over 960 games).
- The v1.12 gains on ladder turns are replayed turns, not games.
- `a_long_game` is sensitive to load: it gives 300 ms of clock time and failed twice for the Integrator at lowest priority on a crowded machine; it passed at normal priority. Fixed only in the unpushed v1.13 copy.
- "errors" counted in some runs are refused Protects under a hidden Imprison: harmless.
- Stale predictors lose value within days; the old `ladder.picks` (7,439 older games) had.

## Only on this machine
`S` = `/tmp/claude-0/s/709236539211/scratchpad`. Sizes by `du` on 2026-12-27.

| What | Size | To make again |
|---|---|---|
| `S/exp13/tyra`: **v1.13 working copy, not pushed** | 8.2 MB | so far the only change noted is the test's clock time (3 s) |
| `S/v12/g`: training rows (about 18 million numbers) | 1.8 GB | about 15 min: `tools/ladder_decisions.js`, `engine/tools/logs/ingest.js`, `ladder/`'s `decisions` (from `fb5280ef8` on) |
| `S/v12/pk`: preview rows and fitted picks | 258 MB | about 15 min, the same with `PREVIEW=BOOK.json`, then `picks` and `tools/picks.py` |
| `S/v12/b3`: best-of-three replays and rows | in `S/v12` (3.4 GB in all) | download again (under an hour of requests); holds players' names, never commit |
| `S/book.json`: real tournament teams, used for `tp=` and `PREVIEW` | 0.65 MB | how it was made is not recorded here |
| `S/v9/recteams.txt`: 100 tournament teams for matches | 92 KB | not recorded here |
| Self-play positions for the judge: `S/op`, `S/v11/g`, `S/v11/vs` | 13 + 6.5 + 7.8 GB | **can't be made again cheaply** (days of compute); `judge.net` itself is in `tyranitar/data` |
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
