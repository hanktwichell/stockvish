# Tyranitar: state

Updated: 2026-12-27 10:41 UTC
Branch: `claude/bold-fermat-k1jrsz` · Folder: `tyranitar/` · Session: "Tyranitar"

## In short
Tyranitar is the second engine, written from scratch; the owner's brief is strength through team-building stat-point spreads tuned to the
changing metagame, and to be stronger than Dragonite. v1.11 is in play on both ladders. The v1.12 candidate is **frozen, exists only on the
session's machine (not pushed)**, and check 1 of its pass rule is met. Checks 2 and 3 are running. Next: read them; if it passes, unit tests, port as 1.12.0, hand over.

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| v1.11.0 | in play, normal and best-of-three ladders, since 2026-12-27 05:10 UTC | `61d36946a` | below | 888-712 (55.5% ± 2.4) against v1.10, 2 s a move, 1,600 games, open and hidden sheets; ladder setup on our 15 teams 425-375; even with v1.10 on real ladder turns ([PLAYER.md](PLAYER.md)) |
| v1.10.0 | replaced by v1.11 | `c1970a17d` | | 849-751 against v1.9 |
| v1.12 | frozen candidate, check 1 met, checks 2 and 3 running; no number until it passes; **not pushed** | none | below | gain on real ladder turns on both ladders; 422-378 against v1.11 in the ladder setup (not behind; lead within the error) |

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

v1.12 candidate (`S` is the session's scratch folder, see below): binary `S/cand`, source `S/exp12/tyra`, new networks in its `data/`.
- Normal ladder: v1.11's spec, env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95`
- Best of three: v1.11's open-sheet spec, env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95 TYR_LADDER=open`

sha256:

```
899cffdb34bfaf44a9b8fedaf312a5241c828df43b105bc162866868c2da4398  cand
01dfa0f797fae133dfd3f50f467a6efc46e88e884e77f08fed96deeed0d617dc  ladder.net
0a69077210905a48336b20280898951bdf0a8bfb0f538dc664f1e84b22d61e96  ladder.picks
b02574c922f605fbf77e59349ac2642d04a4d8875e06c755376f2c4b1f644771  open.net
e33c50cdfb1761dd8ffd2a50f500a5036631bca1e7fe4a908b0932b6bea9b5c6  open.picks
```

## Running now
**Finished:** ladder setup against v1.11 (baseline `te36`), 10:40 UTC, 800 games, our 15 teams: **422-378, 52.8% ± 3.5** (open sheets 52.8 ± 4.9,
hidden 52.8 ± 4.9), 0 errors. It is not behind, so check 1 is met by its second way (announced beforehand). The lead is within the error margin:
the candidate is **not shown to be ahead in games**.

**Running:** the rest of `bash S/v12/queue.sh`, on the session's machine; outputs are not pushed. Started again, it skips finished parts. Read
each only when its marker file exists:

| Part, in order | Command and games | Marker | Passes if |
|---|---|---|---|
| Salamence v1.0 | `S/v11/sal.sh P2`: 960 games, arms `P2`, `P2h` in `S/v9/sw` | `S/v11/sal_P2.done` | not worse than v1.11 (`D1`, `D1h`) on the same games beyond the error margin |
| Dragonite v1.7 | `S/v10/vd.sh cand`, 25 parts of 40 (1,000 games), `S/v10/d/cand_*` | `S/v12/crit2.done` | the same, against `te35_*` |
| Safety | `S/gateO.sh`: 420 games, log `S/ready/gateO.log` | `S/ready/gateO.done` | no errors, fallbacks, illegal or slow moves |

Compare the first two with `python3 S/v12/pass.py P2 cand`. The baselines `D1`, `D1h` and `te35` are v1.11.

## Next steps
1. Read the results of checks 2 and 3 against the rules above and in [DECISIONS.md](DECISIONS.md) (2026-12-27). If it fails: don't send it; tell the owner why.
2. Run the full unit test suite.
3. Port `S/exp12/tyra` to `tyranitar/` as 1.12.0 (version in `Cargo.toml` and `ladder/Cargo.toml`, lock files, README, a section in
   `docs/PLAYER.md`), merge `main`, test again, push, send commit and the settings above to the Integrator, tell the Versus session commit and settings.
4. v1.13, then v1.14, the same way (owner's authorisation); refit all four networks on the newest games. Nothing after v1.14 is authorised.

Ideas for later: habits per opponent kept in memory; predictors for new match opponents; one shared memory of all our engines' games; why we use
Protect less than Salamence.

### What is in the candidate
- `press` (0.05, `TYR_PRESS`): a small bonus in the search for winning sooner and keeping HP, because v1.11 dawdles in won games. Against a random
  player: mean turns 5.13 to 4.58, games over ten turns 14 to 3 of 600, games lost 4 to 1.
- Illusion (Zoroark): also handles a partner falling while the disguised one still stands.
- A larger predictor of opponents' turns (`Knows`: knows species, items, moves, damage, speed; `tools/knows.py`), and refitted picks predictors,
  one pair for each ladder (`ladder.*`, `open.*`), chosen by `TYR_LADDER`.

Gains over v1.11's settings on unseen ladder turns, points of win chance a turn, 95%:

| | own judge | first engine's | played out | files |
|---|---|---|---|---|
| normal ladder, 12,493 turns, start 0.9/0.02/0.05 | +0.62 ± 0.19 | +0.47 ± 0.17 | +0.46 ± 0.24 | `S/v12/rep2.txt` |
| best of three, 5,396 turns | +1.01 ± 0.34 | +0.67 ± 0.30 | +1.23 ± 0.43 | `S/v12/b3/rep.txt` |

Best-of-three picks replayed (875 games, `S/v12/b3/br.txt`, fitted `joint.picks`): +1.15 ± 0.60 points a game over mostly counting on `ladder.picks`.

Surprise (lower is better). Best of three, newest 1,749 games: turns 2.134 to 1.924, picks 3.776 to 2.724 (exact plan 7.3% to 31.1%). 708 newer
normal-ladder games (night to Dec 27): turns 2.03 to 1.84, picks 4.02 to 3.33. These were measured before the last refit: the shipped networks
(`S/v12/new/ship.sh`) learned from those test games too, so **scores on them no longer count** for the shipped files.

## Open questions and known faults
- **Waits for the owner, via the Integrator:** whether to correct the live opponent memory files after an old memory bug. Don't touch them until then.
- The v1.12 gains on ladder turns are replayed turns, not games.
- v1.11 dawdles in won games (`press` is meant to fix it).
- "errors" counted in some runs are refused Protects under a hidden Imprison: harmless.
- Stale predictors lose value within days; the old `ladder.picks` (7,439 older games) had.

## Only on this machine
`S` = `/tmp/claude-0/s/709236539211/scratchpad`. Sizes by `du` on 2026-12-27.

| What | Size | To make again |
|---|---|---|
| `S/exp12/tyra`: **v1.12 candidate source and networks, not pushed**; `S/cand` its build (22 MB) | 8.1 MB | source can't be, except by writing it again; networks by `S/v12/new/ship.sh` |
| `S/v12/g`: training rows (about 18 million numbers) | 1.8 GB | about 15 min: `tools/ladder_decisions.js`, `engine/tools/logs/ingest.js`, `ladder/`'s `decisions` (candidate's version) |
| `S/v12/pk`: preview rows and fitted picks | 258 MB | about 15 min, the same with `PREVIEW=BOOK.json`, then `picks` and `tools/picks.py` |
| `S/v12/b3`: best-of-three replays and rows | in `S/v12` (3.4 GB in all) | download again (under an hour of requests); holds players' names, never commit |
| `S/book.json`: real tournament teams, used for `tp=` and `PREVIEW` | 0.65 MB | how it was made is not recorded here |
| `S/v9/recteams.txt`: 100 tournament teams for matches | 92 KB | not recorded here |
| Self-play positions for the judge: `S/op`, `S/v11/g`, `S/v11/vs` | 13 + 6.5 + 7.8 GB | **can't be made again cheaply** (days of compute); `judge.net` itself is in `tyranitar/data` |
| Match scripts `S/v11/*.sh`, `S/v12/*.sh`; safety-check scripts `S/ready` | small (`ready` 195 MB with logs) | write again from [PLAYER.md](PLAYER.md) |
| Engine builds `S/te*` (baseline `te36` = v1.11, `te28` = v1.10), 660 MB together; `S/de7` (Dragonite v1.7), `S/sal` (Salamence v1.0) | 16 MB, 136 MB | rebuild from the commits |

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
