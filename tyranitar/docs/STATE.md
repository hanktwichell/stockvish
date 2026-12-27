# Tyranitar: state

Updated: 2026-12-27 08:01 UTC
Branch: `claude/bold-fermat-k1jrsz` · Folder: `tyranitar/` · Session: "Tyranitar"

## In short
Tyranitar is the second engine, written from scratch; the owner's brief is strength through team-building stat-point spreads tuned to the
changing metagame, and to be stronger than Dragonite. v1.11 is in play on both ladders. v1.12 is a candidate that exists **only on the
session's machine (not pushed)**; its predictors are still being fitted and tested. Next: finish those, then gate the candidate against v1.11.

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| v1.11.0 | in play, normal and best-of-three ladders, since 2026-12-27 05:10 UTC | `61d36946a` | below | 888-712 (55.5% ± 2.4) against v1.10, 2 s a move, 1,600 games, open and hidden sheets; ladder setup on our 15 teams 425-375; even with v1.10 on real ladder turns ([PLAYER.md](PLAYER.md)) |
| v1.10.0 | replaced by v1.11 | `c1970a17d` | | 849-751 against v1.9 |
| v1.12 | candidate, no number until it passes; **not pushed** | none | new `ladder` predictors, `press` | partial, see Next steps |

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

## Running now
Both on the session's machine; `S` below is its scratch folder. Cut off, `replies` starts again from nothing.

- **Which starting trust goes with the new turn predictor.** `replies` on 12,493 unseen ladder turns.
  - In `S/v12`: `./replies_a S/lad2/g3.jsonl S/lad2/g3.rec ms=200 threads=4 every=1 play=8 'try=sharp=50,ladder=w1.net;sharp=50,ladder=w1.net,start=0.9/0.02/0.05/0.01'`
  - `replies_a` is built from the unpushed candidate. Started 07:48 UTC, about an hour. Output `S/v12/rep2.txt` (empty until the end), not pushed.
  - Rule: use the start `0.9/0.02/0.05` if it is better than or even with `0.65/0.05/0.2`; else keep `0.65/0.05/0.2`.
- **Data for a best-of-three predictor** (that ladder has open team sheets and no predictor learned from it; one regular is 46% of its matches).
  - `python3 get.py` in `S/v12/b3`: downloads our own public best-of-three replays slowly; 6,994 to get, about 5,300 done at 08:00 UTC. It skips what
    it already has, so it resumes. Then `prep.sh` there turns them into training rows.
  - Rule: if the fitted predictor isn't clearly better on the newest best-of-three games, it isn't used.

## Next steps
1. Fit the best-of-three predictor.
2. Refit both predictors (turns and picks) on all games including the newest, for shipping.
3. Build the candidate; ladder-setup games against v1.11 (`S/v12/ownall.sh`, 800 games, about 85 min); then Salamence v1.0 and Dragonite v1.7, unit
   tests and safety. The pass rule is in [DECISIONS.md](DECISIONS.md) (2026-12-27).
4. Only if it passes: port `S/exp12/tyra` to `tyranitar/` as 1.12.0 (version in `Cargo.toml` and `ladder/Cargo.toml`, lock files, README, a section
   in `docs/PLAYER.md`), merge `main`, push, send commit and settings to the Integrator, tell the Versus session commit and settings.
   If it fails: don't send it; tell the owner why.
5. v1.13, then v1.14, the same way (owner's authorisation). Nothing after v1.14 is authorised.

Ideas for later: habits per opponent kept in memory; predictors for new match opponents; one shared memory of all our engines' games; why we use
Protect less than Salamence.

### What is in the v1.12 candidate (not pushed)
Figures are the session's; "seen" means the handoff writer found them in a result file on the machine.
- `press` (0.05, `TYR_PRESS`): a small bonus in the search for winning sooner and keeping HP, because v1.11 dawdles in won games. Against a random
  player: mean turns 5.13 to 4.58, games over ten turns 14 to 3 of 600, games lost 4 to 1.
- Illusion (Zoroark): also handles a partner falling while the disguised one still stands.
- A larger predictor of opponents' turns (`Knows`: knows species, items, moves, damage, speed; `tools/knows.py`). On 2,201 newer ladder games not
  learned from: surprise 2.043 to 1.894, first guess right 38.1% to 41.8% (new figures seen).
  On 12,493 of those turns, win chance a turn over v1.11's predictor: +0.35 ± 0.18 (own judge), +0.27 ± 0.17 (first engine's), +0.35 ± 0.23 (played
  out) (seen, `rep1.txt`). That was the earlier fit `q2.net`; the one under test now is `w1.net`, fitted with the newest games weighted more.
- The picks predictor (`ladder.picks`) refitted on newer games: surprise 4.09 to 3.12 (even guessing 4.41), exact plan 10.6% to 23.4% (seen, `rw`
  fit). Our own picks: +0.85 ± 0.37 points a game over today's setup when counted on at 86% (start 0.9/0.02/0.05) (seen).
- The new network files are not yet in the candidate's `data/`, which still equals v1.11's; they lie in `S/v12` (`*.net`) and `S/v12/pk` (`*.picks`).

## Open questions and known faults
- **Waits for the owner, via the Integrator:** whether to correct the live opponent memory files after an old memory bug. Don't touch them until then.
- v1.11 dawdles in won games (`press` is meant to fix it).
- "errors" counted in some runs are refused Protects under a hidden Imprison: harmless.
- Stale predictors lose value within days; the old `ladder.picks` (7,439 older games) had.

## Only on this machine
`S` = `/tmp/claude-0/s/709236539211/scratchpad`. Sizes by `du` on 2026-12-27.

| What | Size | To make again |
|---|---|---|
| `S/exp12/tyra`: **v1.12 candidate source, not pushed** | 7.3 MB | can't be, except by writing it again |
| `S/v12/g`: training rows (about 18 million numbers) | 1.8 GB | about 15 min: `tools/ladder_decisions.js`, `engine/tools/logs/ingest.js`, `ladder/`'s `decisions` (candidate's version) |
| `S/v12/pk`: preview rows and fitted picks | 258 MB | about 15 min, the same with `PREVIEW=BOOK.json`, then `picks` and `tools/picks.py` |
| `S/v12/b3`: best-of-three replays and rows | 45 MB, growing | download again (under an hour of requests); holds players' names, never commit |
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
