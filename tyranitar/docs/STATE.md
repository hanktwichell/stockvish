# Tyranitar: state

Updated: 2026-12-27 14:21 UTC
Branch: `claude/bold-fermat-k1jrsz` · Folder: `tyranitar/` · Session: "Tyranitar"

## In short
Tyranitar is the second engine, written from scratch; the owner's brief is strength through team-building stat-point spreads tuned to the
changing metagame, and to be stronger than Dragonite. v1.12.0 passed its rule, is pushed (`fb5280ef8`) and was sent to the Integrator, but is
**not yet merged or on the ladders** (14:12 UTC): v1.11.0 is what runs there; the Integrator is testing v1.12. Now: finding the cause of a likely small
loss against Salamence. Next: v1.13, once v1.12 is on both ladders.

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| v1.12.0 | passed, pushed, sent to the Integrator; not merged, not on a ladder | `fb5280ef8` | below | see [PLAYER.md](PLAYER.md), v1.12: gain on real ladder turns; 422-378 against v1.11 (not behind; lead within the error); Salamence -3.6 ± 4.1 (-2.9 ± 2.8 with a recheck), Dragonite +0.6 ± 4.0 |
| v1.11.0 | in play, normal and best-of-three ladders, since 2026-12-27 05:10 UTC | `61d36946a` | below | 888-712 (55.5% ± 2.4) against v1.10, 2 s a move, 1,600 games, open and hidden sheets; ladder setup on our 15 teams 425-375; even with v1.10 on real ladder turns ([PLAYER.md](PLAYER.md)) |
| v1.10.0 | replaced by v1.11 | `c1970a17d` | | 849-751 against v1.9 |

v1.11 settings (`FILE` is the memory file, `.../` the build folder):
- Normal ladder: `eng:2000:cts:pv=7500:ad:mem=FILE:mw=0.9/4:own:op:tp:path=.../tyranitar-engine`, env `TYR_TRUST=0.65/0.05/0.2/0.95 TYR_TURN=0.95`
- Best of three (open sheets): `eng:2000:ots:pv=7500:ad:mem=FILE:mw=0.9/4/0.35:own:op:tp:path=.../tyranitar-engine`, env `TYR_TRUST=0.3/0.05/0.5/0.95 TYR_TURN=0.95`
- Matches against other engines: `TYR_TURN` unset (predictions off in turns).

v1.11 network files, `tyranitar/data/`, sha256:

```
0c12c9cc8949a9729c4b113e708477b2f8b97d5337c089dbc9e09a75b0a28977  judge.net
1bf971739ac837dbf3ec5221ee32a1dcf20b4c7c1d0c9b00845f20605ebab9dc  brief.net
a3f7e6e1ea5417d8709e3aa163ea21c4c5ad545842915b7af8339018fa0ffa23  value.net
4a5900a4f4e967c730a6a58666a6fd03ab9457d5d7e4e6ffd9f8e785c9ad1be3  ladder.net
a748e8d21358989d00d82bf3d99f38658f51f4ff381eded785669427ba8017e2  dragonite.net
012788e09ef4e3a312a7e2f66db90ded7f3705b87fd006fd563e415cf59a50e9  people.net
2904416cce3a0b93c0e9b8d08943d7bd3d8d77a90b441857932562930354a901  salamence.net
ac01760c02917e8a954c3209e1678c4ab36778a61f2e65f60558c9122eed8d20  ladder.picks
c37277cddca5f1df83782ab991f0d535a0030386e6bc72b3646fd8f235f057e4  dragonite.picks
65218cc92ad03804cb3b7591dbf5895cae02e5b773dfca25b390c912d6876c62  people.picks
```

v1.12 settings, as handed over (v1.11's specs):
- Normal ladder: env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95`
- Best of three: env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95 TYR_LADDER=open` (`TYR_LADDER=open` on best of three only)

v1.12 networks in `tyranitar/data/`, sha256 (`judge`, `brief`, `value` as above):

```
01dfa0f797fae133dfd3f50f467a6efc46e88e884e77f08fed96deeed0d617dc  ladder.net
0a69077210905a48336b20280898951bdf0a8bfb0f538dc664f1e84b22d61e96  ladder.picks
b02574c922f605fbf77e59349ac2642d04a4d8875e06c755376f2c4b1f644771  open.net
e33c50cdfb1761dd8ffd2a50f500a5036631bca1e7fe4a908b0932b6bea9b5c6  open.picks
```

## Running now
**Cause test** for the Salamence loss, on the session's machine, outputs not pushed: `bash S/v12/cause.sh`, started about 14:14 UTC.
- Open sheets, 0.7 s, 960 games an arm, in `S/v9/sw`: `G1` = v1.12 without `press` (`TYR_PRESS=0`, build `S/te40`); `G2` = v1.12 with v1.11's
  `ladder.picks` (build `S/te40p`, source `S/exp13/oldpk`). Turn predictions are off in matches, so only the picks file can matter there, not `ladder.net`.
- Same games as `D1`/`P2` (chunks 1-8) and `E1`/`F1` (chunks 31-38). Marker when done: `S/v12/cause.done`. Read only when whole.
- Reading: an arm that wins the loss back points to what it undid. No numeric threshold was given.

**Finished**, the pass checks ([PLAYER.md](PLAYER.md), "v1.12"):

- Against v1.11, ladder setup, 800 games: 422-378, 52.8% ± 3.5, 0 errors. **Not shown ahead in games.**
- Salamence v1.0, the same 960 games: open 48.1% to 44.2% (-4.0 ± 5.7), hidden 50.4% to 47.1% (-3.3 ± 5.9), both **-3.6 ± 4.1**.
- Dragonite v1.7, 1,000 games: 60.8% to 61.4% (+0.6 ± 4.0). The one error was Dragonite's own illegal choice (a disabled Psychic Noise).
- Safety: 420 games, and 80 more on the merged build (`S/te40`): no errors; slowest move 2.2 s, slowest preview 7.8 s. 36 distinct unit tests pass.

Not claimed: stronger against engines, or proven ahead in games.

**Recheck** against Salamence on 960 new games each, v1.12 (`F1`, `F1h`) against v1.11 (`E1`, `E1h`), read with `S/v12/salnew.py F1`: open 46.5% to
41.2% (-5.2 ± 5.7), hidden 51.0% to 52.1% (+1.0 ± 4.8), both -2.1 ± 3.8. With the first 960 together -2.9 ± 2.8, but the first set is what prompted
the recheck. Reading: a small loss is likely, in open sheets; **not proven by the new games alone**.

**Other engines, from Versus:** v1.10 against Metagross v0.2, open sheets 926-1,099 (45.7% ± 2.1), hidden 1,282-968 (57.0% ± 2.2).

**Match settings** (Versus's, for v1.10 and v1.11): `TYR_TRUST=0.65/0.05/0.2/0.95`, `TYR_TURN` unset. Versus was asked to use exactly the same for v1.12,
with `TYR_LADDER` unset, not the ladder's new trust: with `TYR_TURN` unset the trust acts only at preview.

## Next steps
1. **Waits on the Integrator:** merge v1.12 and put it on both ladders (commit and settings sent; the Salamence lean was disclosed; Versus was told).
   At 12:40 UTC it was testing and expected to switch both ladders in roughly two hours.
2. Read the cause test.
3. Then v1.13 (owner's authorisation): open sheets against engines is a theme; refit the four ladder networks on the newest games, habits of individual opponents in memory, and the ideas below.
4. v1.14 after that, the same way. Nothing after v1.14 is authorised.

Ideas for later: habits per opponent kept in memory; predictors for new match opponents; one shared memory of all our engines' games; why we use
Protect less than Salamence. What v1.12 changed and how it was measured: [PLAYER.md](PLAYER.md), "v1.12"; its networks learned from the games
those measures used, so scores on them no longer count.

## Open questions and known faults
- **Waits for the owner, via the Integrator:** whether to correct the live opponent memory files after an old memory bug. Don't touch them until then.
- v1.12 is probably a little weaker than v1.11 against Salamence with open sheets (see Running now).
- The v1.12 gains on ladder turns are replayed turns, not games.
- v1.11, still on the ladders, dawdles in won games (v1.12's `press` much reduces it).
- "errors" counted in some runs are refused Protects under a hidden Imprison: harmless.
- Stale predictors lose value within days; the old `ladder.picks` (7,439 older games) had.

## Only on this machine
`S` = `/tmp/claude-0/s/709236539211/scratchpad`. Sizes by `du` on 2026-12-27.

| What | Size | To make again |
|---|---|---|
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
SHOWDOWN_DIR=... TYR_TRUST=0.65/0.05/0.2/0.95 node harness/battle.js \
  --p1 'eng:2000:cts:pv=7500:ad:mw=0.9/4:own:op:tp:mem=A.mem:path=A.sh' --p2 'eng:2000:cts:pv=7500:ad:mw=0.9/4:own:op:tp:mem=B.mem:path=B.sh' \
  --teams ../versus/results/teams.txt --games 50 --seed 98501 --jobs 1 --json --logs LOGS > out.json
```

For open sheets use `ots`, `mw=0.9/4/0.35`, the best-of-three `TYR_TRUST`, and seeds 98001 up. `ownall.sh` runs 8 such chunks of 50 for each, 4 at once.

## What to read
- [PLAYER.md](PLAYER.md): every version of the player, with evidence and what was tried and left out.
- [../README.md](../README.md): what Tyranitar is, the spread optimizer and its commands.
- [METHOD.md](METHOD.md), [RESULTS.md](RESULTS.md): how the spread tuning works and its results.
- `tyranitar/ladder/src/main.rs`, top comment: the protocol and the `TYR_*` variables.
- [DECISIONS.md](DECISIONS.md): what was decided and why.
- `ladder/versions.json` on `main`: what ran on the ladder and when.
- Branch `session-notes/tyranitar-v1.4-to-v1.6`, `docs/sessions/`: an older session's summary (2026-12-24, partly overtaken).
