# Tyranitar: state

Updated: 2026-12-31 03:29 UTC
Branch: `claude/bold-fermat-k1jrsz` · Folder: `tyranitar/` · Session: "Tyranitar" · GitHub says the repository moved to `hanktwichell/stockvish` (old address still pushes)

## In short
Tyranitar is the second engine, written from scratch; the owner's brief is strength through team-building stat-point spreads tuned to the
changing metagame, and to be stronger than Dragonite. **v1.13.0 is on both ladders since 2026-12-30 02:18 UTC** (our own move-choosing network),
merged to `main`. **v1.14.0** (refitted ladder predictors) failed one condition of its tests; the owner said to send it anyway **if the final build
passes**, and that build's checks are running. **v1.13 stays on both ladders until then.**

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| v1.14.0 | **owner's exception, final checks running**; not sent yet | `8bed8831f` (with `origin/main` merged, `3c1138e65`); `S/te42` | v1.13's code with four refitted predictors | 391-409 (48.9% ± 3.5) against v1.13: failed condition 1; rivals within the error |
| v1.13.0 | **in play on both ladders** since 02:18 Dec 30; the baseline for v1.14 (`S/te41`) | `b259b8a74`, merged to `main` as `8c0ebfd11` | v1.12 with `data/moves.net` embedded, `see=6`, `first=24`; ladder settings as v1.12's | 865-735 (54.1% ± 2.4, z 3.25) against v1.12 at 2 s; more below |
| v1.12.0 | replaced on both ladders by v1.13 | `fb5280ef8` (`main`: `c4cf797ed`) | ladder settings below | [PLAYER.md](PLAYER.md), v1.12 |
| v1.11.0 | old; the baseline in part of the figures below | `61d36946a` | [PLAYER.md](PLAYER.md) | 888-712 (55.5% ± 2.4) against v1.10 |
| `cand13` | **failed and dropped**, not sent; the number v1.13 goes to the next engine version that passes | none (not pushed) | see [DECISIONS.md](DECISIONS.md) | 798-802 against v1.12 at 2 s a move |
| `cand14` | second v1.13 candidate, **failed and dropped** (03:13 Dec 29), not sent | none (not pushed) | v1.12 with the move search's trust 0.5 -> 1.5 | 763-837 (47.7% ± 2.4) against v1.12 at 2 s |

Ladder settings, v1.13 as v1.12 (`FILE` is the memory file, `.../` the build folder):
- Normal ladder: `eng:2000:cts:pv=7500:ad:mem=FILE:mw=0.9/4:own:op:tp:path=.../tyranitar-engine`, env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95`
- Best of three (open sheets): `eng:2000:ots:pv=7500:ad:mem=FILE:mw=0.9/4/0.35:own:op:tp:path=.../tyranitar-engine`, env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95 TYR_LADDER=open`
- Teams (Integrator), v1.13 normal ladder, 250 games each: Team S, then Mega Floette + Mega Garchomp-Z, Team A, Team A-Volcarona; best of three Team S.

Network files, start of each sha256. **The branch's `tyranitar/data/` now holds `cand17`'s four refitted predictors** (`376dcc5e9`, not released);
v1.13.0 is `b259b8a74`. v1.13.0: `judge.net` 0c12c9cc8949, `brief.net` 1bf971739ac8, `value.net` a3f7e6e1ea54, `ladder.net` 01dfa0f797fa,
`ladder.picks` 0a6907721090, `open.net` b02574c922f6, `open.picks` e33c50cdfb17, `moves.net` 2c72c70def1c. `cand17`: `ladder.net` 68a03ee7a761,
`ladder.picks` 6e12217a8683, `open.net` 63b2a643b9a5, `open.picks` d9a990dfc576, the rest as v1.13.0.

## Running now
**`S/w17/final.sh` running** detached (03:25 UTC Dec 31 on): builds `S/te42` (v1.14.0), both unit test suites (`S/exp15/tests2.log`, `tests3.log`), then
the 420-game safety run (`S/gateR.sh`; log `S/ready/gateR.log`, marker `S/ready/gateR.done`; files of those names from Dec 30 are v1.13's until rewritten).
- **Rule:** all unit tests pass; in 420 games no errors or illegal moves and no overlong decisions. **Passes:** message the Integrator (merge, no-AMX
  timing and its checks, replace v1.13 on both ladders with the same settings) and Versus. **Fails:** don't send, tell the owner.
- **The owner (about 03:25 Dec 31),** told plainly that it scored 48.9% ± 3.5 against v1.13: "yes, send v1.14 if the final build passes". **An owner's
  exception to condition 1, not a pass.**
- v1.14.0's version bump, [PLAYER.md](PLAYER.md) and README are committed. `cand17` below is its engine (`376dcc5e9`, `S/cand17`).
- **Done 23:38 UTC Dec 30, 800 ladder-setup games against v1.13:** 391-409, **48.9% ± 3.5** (open 48.8 ± 4.9, hidden 49.0 ± 4.9, no errors;
  `python3 S/w17/own.py`). The rule fixed beforehand was at least 50%, no margin. Within the error, so not shown weaker either. No extra games to turn
  it. The ladder evidence is unchanged: previews **+1.09 ± 0.39** points a game, turns within the error.
- **Done 01:15 UTC Dec 31, rival games on v1.13's games** (`python3 S/w17/pass.py C17 cand17`): Salamence v1.0 open (480) 54.8 against 55.4% (-0.6 ±
  5.6), hidden (480) 55.0 against 55.8 (-0.8 ± 5.7), both -0.7 ± 4.0; Dragonite v1.7 hidden (1,000) 62.8 against 63.7 (-0.9 ± 3.7), 1 logged error (Dragonite's own illegal move under Imprison, not ours).
  **Condition 2 (no worse within the error) met; condition 1 stays failed.** These and the 48.9% all lean about a point down, so a small loss against
  engines can't be ruled out.
- **Best-of-three pair checked** on its newest 1,867 games (15,699 decisions; learned from the 3,467 new ones before them and older): moves `open.net`
  2.131 (first guess 35.3%) -> **1.988 ± 0.022** (39.0%); picks `open.picks` 3.756 (19.3%) -> **2.496** (38.6%).
- **Real-game check, done 21:05** (`real.sh`: `br.txt`, `rep.txt`; Dec 30 games, networks that never saw them): previews, 1,523 games, refitted
  against current picks, both at 86% with memory: **+1.09 points a game** (95% +0.70 to +1.48). Turns, 9,208 of 1,519 games, `m4` over `ladder.net`:
  own judge +0.13 (-0.05 to +0.31), the first engine's +0.09 (-0.08 to +0.27), played out +0.08 (-0.17 to +0.33) points a turn: all ahead, **none
  outside the error**. By the rule fixed beforehand (gain at preview or turns, no judge clearly against) the refit is the candidate.
- **Refits checked** (from games before Dec 30, on all of Dec 30's): moves `ladder.net` 2.172 -> `m4` **2.0685 ± 0.027**; picks `ladder.picks` 3.982 ->
  `p2` **2.977**. **Caution:** `cand13`'s refits gave small gains on replayed turns and none in games.
- **Hidden sets, stopped for v1.14** (numbers in [DECISIONS.md](DECISIONS.md)): telling v1.13 the true sets gave 58.1% ± 4.4 (sets and four 60.2); no one
  part stood out; true stat points with open sheets 52.5% ± 3.5, under the 53% fixed beforehand; the fairer guesses 50.5% ± 3.5, dropped (`TYR_EVEN`
  stays, off). Speeding up is set aside too (`time4` 51.9% ± 3.3; the owner's rule).

**Earlier v1.14 work on move choice** (none became a candidate; numbers in [DECISIONS.md](DECISIONS.md)): lessons from our own searches alone don't close
the gap; a one-turn look on the shortlist dropped; `see=8` 50.2% ± 3.2 against six, so six stays; late widening (off, `00caae275`) gave more nodes, no
better choices; the `regret` tool **fails its check** (a reference favours the arm that chooses as it does: not for comparing menus). Idea not built: a
menu joining the network's actions with a few from the glance (`brief.net`). Pass rule: as v1.13's, against v1.13 (`S/te41`).

**v1.13 on the ladder** (Integrator): first normal-ladder round, Team S, done 21:32 Dec 30: **148-102** (mean opponent 1957, performance 2025, peak
2159), no crashes. Against v1.12 with the same team (159-92) -22 ± 90; v1.9 (176-75) -68 ± 95; Dragonite v1.14.1's unfinished round with Team S on its
own spreads (93-34) -123 ± 81. **No ladder gain shown**; the rounds were at different times. Round 2 (Floette + Garchomp-Z) has started.

**v1.13.0 on the ladder machine** (no AMX): moves median 2.01 s, max 2.02; previews max 7.65; playouts a move 69,279 (v1.12 114,950), nodes 2,188 (822).
**Its checks, all met:** open 53.1 ± 3.5, hidden 55.0 ± 3.4 against v1.12; same games as v1.12, Salamence v1.0 +10.0 ± 4.0 (55.4% open, 55.8%
hidden), Dragonite v1.7 63.7% (+2.3 ± 3.8); unit tests; safety 420 games, no errors. Code: `c9c32516a` (`src/policy.rs`, `tools/policy.py`,
`tools/salamence.patch` with the measuring tools and row maker), final `b259b8a74`.

**What led to v1.13** (swap tests against Salamence v1.5; [DECISIONS.md](DECISIONS.md)): the gap was **which moves are considered**. A gain seen only
at 0.5 s has not held at 2 s: read the `leaks` tool at 2 s.

**v1.12 on the ladder** (final): 130-120, 158-92, 155-95, 169-82, and 87-34 when v1.13 took over. No round showed it ahead of v1.9 or v1.10.

**v1.13 in Versus's matches** (final 11:47 UTC Dec 30; no AMX, all games clean; score ours). Elo 1928 ± 24 (v1.12 1899 ± 22).

| against | open (2,025 games) | hidden (2,250) | v1.12: open / hidden |
|---|---|---|---|
| Dragonite v1.15 | | 1,309-941 (**58.2% ± 2.1**, +3.8 ± 3.0) | / 54.4 |
| Dragonite v1.14.1 | 998-1,027 (49.3% ± 2.0, +3.1 ± 2.9) | | 46.2 / 45.9 |
| Salamence v1.6 | 988-1,037 (48.8% ± 2.3) | 1,076-1,174 (47.8% ± 2.1) | against v1.5: 43.8 / 42.5 |
| Metagross v0.3 | 1,124-901 (55.5% ± 2.1) | 1,365-885 (60.7% ± 2.1) | |

The Salamence figures are across its versions (v1.5 then, v1.6 now), so **not a measured gain**. Tables: `versus/results/tyranitar30` to `33`,
`metagross13` and `14` (`829e27a6f`), v1.12's in `tyranitar21` to `28`, on branch `claude/optimistic-fermi-8y2jab`.
**Match settings** (Versus's): `TYR_TRUST=0.3/0.05/0.5/0.95` for open sheets, `0.65/0.05/0.2/0.95` for hidden; `TYR_TURN` and `TYR_LADDER` unset.

## Next steps
The owner's authorisation: v1.14 is the last version asked for (nothing after it).
**Ladders (owner, Dec 29):** every new version that passes and is merged replaces the previous one on **both** ladders at once, no waiting for a
250-game round and no separate yes; after v1.14 too. The Integrator confirmed: after our checks and its own. Same pass rules as before
([DECISIONS.md](DECISIONS.md)) unless others are announced before the first result.

1. Read `final.sh`'s results by the rule above and act on it. Tell the owner that hidden sets are dropped.
2. Follow v1.13 on the ladder. Still wanted: why gains in our tests don't show there.
3. Open: likeliest pick at preview (best of three); open sheets against engines; refit predictors every version. Longer thinking and memory gain
   nothing measurable on ladder turns (`S/v13/head.txt`). Ideas: predictors for new opponents, a shared memory, why we use Protect less.

## Open questions and known faults
- **Waits for the owner, via the Integrator:** whether to correct the live opponent memory files after an old memory bug. Don't touch them until then.
- Against Salamence v1.6 (Versus) v1.13 is slightly behind hidden (47.8 ± 2.1) and within the error open (48.8 ± 2.3). v1.12's suspected drop against Salamence from v1.11 is not confirmed.
- `a_long_game` is sensitive to load: it gives 300 ms of clock time and failed twice for the Integrator at lowest priority on a crowded machine; it passed at normal priority. Fixed (3 s; checks unchanged); the repository's test now has the fix.
- "errors" in some runs are refused Protects under a hidden Imprison: harmless. Stale predictors lose value within days.

## Only on this machine
`S` = `/tmp/claude-0/s/709236539211/scratchpad`. Sizes by `du` on 2026-12-27.

| What | Size | To make again |
|---|---|---|
| `S/exp13`, `S/exp14`: **not pushed**, the failed `cand13`'s and `cand14`'s source and builds (`cand14`: `trust: 1.5` in `choose_worlds`); `exp13/head`: `replies_h` | 25 MB for `exp13` when last measured | source only by writing it again |
| `S/exp15/tyranitar`: `cand15`'s source (now on the branch); build `S/cand15`; `S/v11/go15.sh`, `S/v13/match15.py`, `q15.sh`, `pass.py`, `final.sh`; `S/te41` | size not measured | from `c9c32516a`: embed `moves.net`, `see: 6, first: 24` |
| `S/w17`: ladder rows for the refit check (made from public ladder games; may hold players' names, never commit) | size not measured | `go*.sh`, `fit*.sh`, `real.sh`, `ship.sh`, `queue.sh`, `own.sh`, `ship2.sh`, `final.sh`, `b3/` (replays, holds players' names) and the new networks, with `S/tgt12`'s `decisions` and `picks` |
| `S/w16`: private harness copy, `patch.py`, `p2.py`, `run*.sh`, `read.py`, `guess*.js`, `prior.js`, outputs `m/`; `S/tz1e` | size not measured | `patch.py` and small edits on a copy of `engine/harness`; `tz1e` from `804102837` |
| `S/w15`: lesson rows `s1.rows`, networks `b1.net`, `q1.net`, `big.py`, `gen.sh`, `ceil.sh`, copies of `moves` and `regret`, `r1.sh`, `r2.sh`, `m1.sh`, `m2.sh` and outputs; `S/exp16`: their build | about 0.4 GB | rows: about 1 h with `src/bin/moves.rs` (seed 101) |
| `S/w14`: judge comparison (`versus_net.rs`, **not in the repository**) and the `split*.sh`, `hn*.sh`, `leaks*` diagnostics and `go14.sh`, `match14.py`, `swap*.sh` with their patched arena (the `:other` and `stray` work; `panel15`, `panel16`, `pol/`) | size not measured | scripts described under Running now or in DECISIONS.md; code only by writing it again |
| `S/w13`: team fields, the dropped candidate teams, screen and confirmation scripts and results; `root/tyranitar` holds the dropped `mend.rs` | size not measured | `w13/tm.sh`, `run3.sh`, `read3.py`; `mend.rs` only by writing it again |
| `S/v13`: newest games' rows (`new`, `rows`), judge positions, judges `j*.net`, match scripts | over 665 MB | games from public ladder logs; time to remake not recorded |
| `S/lad`, `S/lad2`: ladder games as training rows | 1.4 GB, 744 MB | as for `S/v12/g`; time not recorded |
| `S/v12/g`: training rows (about 18 million numbers) | 1.8 GB | about 15 min: `tools/ladder_decisions.js`, `engine/tools/logs/ingest.js`, `ladder/`'s `decisions` (from `fb5280ef8` on) |
| `S/v12/pk`: preview rows and fitted picks | 258 MB | about 15 min, the same with `PREVIEW=BOOK.json`, then `picks` and `tools/picks.py` |
| `S/v12/b3`: best-of-three replays and rows | in `S/v12` (3.4 GB in all) | download again (under an hour of requests); holds players' names, never commit |
| `S/book.json`: real tournament teams, used for `tp=` and `PREVIEW` | 0.65 MB | how it was made is not recorded here |
| `S/v9/recteams.txt`: 100 tournament teams for matches | 92 KB | not recorded here |
| Self-play positions for the judge: `S/v11/g`, `S/v11/vs` (`S/op/tr*.pos` were deleted on Dec 27 for disk space) | 6.5 + 7.8 GB | **can't be made again cheaply** (days of compute); `judge.net` itself is in `tyranitar/data` |
| Match scripts `S/v11/*.sh`, `S/v12/*.sh`; safety-check scripts `S/ready` | small (`ready` 195 MB with logs) | write again from [PLAYER.md](PLAYER.md) |
| Engine builds `S/te*` (`te41` = v1.13.0, `te40` = v1.12.0 merged build, `te36` = v1.11, `te28` = v1.10), 660 MB together; `S/de7` (Dragonite v1.7), `S/sal` (Salamence v1.0) | 16 MB, 136 MB | rebuild from the commits |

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
- [../README.md](../README.md): what Tyranitar is, the spread optimizer and its commands. [METHOD.md](METHOD.md), [RESULTS.md](RESULTS.md): how the spread tuning works and its results. `tyranitar/ladder/src/main.rs`, top comment: the protocol and the `TYR_*` variables. [DECISIONS.md](DECISIONS.md): what was decided and why.
- `ladder/versions.json` on `main`: what ran on the ladder and when. Branch `session-notes/tyranitar-v1.4-to-v1.6`, `docs/sessions/`: an older session's summary (2026-12-24, partly overtaken).
