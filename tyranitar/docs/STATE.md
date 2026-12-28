# Tyranitar: state

Updated: 2026-12-28 18:13 UTC
Branch: `claude/bold-fermat-k1jrsz` · Folder: `tyranitar/` · Session: "Tyranitar"

## In short
Tyranitar is the second engine, written from scratch; the owner's brief is strength through team-building stat-point spreads tuned to the
changing metagame, and to be stronger than Dragonite. v1.12.0 is in play on both ladders since 2026-12-27 14:30 UTC. The first v1.13 candidate
(`cand13`) **failed** and was not sent. Work on hidden-set guesses is dropped after a screen, and the new team `N2` failed its confirmation. Now: engine work for v1.13, a test through the harness
of why v1.12 loses to Salamence v1.5 (`hn_all.sh`): the simulator diagnostics point to the harness side, not to teams, moves or thinking time. Judges compared directly: ours doesn't look like most of the gap.

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| v1.12.0 | in play, normal and best-of-three ladders, since 2026-12-27 14:30 UTC | `fb5280ef8`, merged to `main` as `c4cf797ed` | below | see [PLAYER.md](PLAYER.md), v1.12: gain on real ladder turns; 422-378 against v1.11 (not behind; lead within the error); Salamence -3.6 ± 4.1 (-2.9 ± 2.8 with a recheck), Dragonite +0.6 ± 4.0 |
| v1.11.0 | replaced by v1.12; still the baseline in the matches below | `61d36946a` | [PLAYER.md](PLAYER.md) | 888-712 (55.5% ± 2.4) against v1.10 |
| `cand13` | **failed and dropped**, not sent; the number v1.13 goes to the next engine version that passes | none (not pushed) | see [DECISIONS.md](DECISIONS.md) | 798-802 against v1.12 at 2 s a move |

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
**Harness test against Salamence v1.5**, on the session's machine, outputs not pushed: `S/w14/hn_all.sh`, running since 18:10 UTC Dec 28, expected 3.5 to
4 hours. Marker `S/w14/hn.done`; finished parts (`S/w14/hn/`) are skipped if started again; read `python3 S/w14/hn_read.py`.
- v1.12 (`S/te40`) through the harness, open sheets, no memory, Versus's 15 teams (`S/w14/vteams.txt`), 0.5 s a move, 1.5 s previews,
  `TYR_TRUST=0.3/0.05/0.5/0.95`; the same 800 games an arm (20 parts of 40, seeds 8801-8820), two games at a time (`S/w14/hn.sh`).
- Arms: `open_w8` (as released, 8 guesses), `open_w1`, `open_w3` (1 and 3 guesses, `TYR_WORLDS`), `truth_w1` (both engines told the true stat points,
  1 guess; `TRUTH=1`, a patch in `S/w14/root/engine/harness/battle.js`).
- **Rule, set beforehand:** `truth_w1` near 48% or more with `open_w8` near 44%: the loss is from guessing. `truth_w1` also near 44%: a fault in how
  positions reach the engine. `w1` or `w3` ahead of `w8` is only a pick from a screen: confirm on new games at 2 s, open and hidden, by v1.13's pass rule.

**A hypothesis, not a finding:** behind the harness the engine searches 8 guesses of the opponent's hidden sets (`TYR_WORLDS`), a separate tree each,
so each gets about an eighth of the time, and equal guesses aren't merged (Salamence uses 6 and merges them). Four guesses instead of eight was tried
once, before v1.10 (54.0% ± 3.5 at 0.5 s against v1.9, [PLAYER.md](PLAYER.md)). Salamence also mends the harness's guesses to its odds; we tried that
repair with hidden sheets only (-0.8 ± 4.0, dropped).

**The simulator diagnostics** (done, `S/w14/split*.sh`, v1.12's score in Salamence's arena, open sheets, no memory):
- on Versus's 15 teams (18:08 UTC): **48.9% ± 2.3** over 1,600 games (0.5 s, previews 1.5 s, its wide preview network), against 43.8% ± 2.3 in Versus's
  open match on the same teams. By the reading set beforehand **the teams are not the main cause**; look at the harness side. Caveat: Versus played
  at 2 s with memory and other trust settings.
- before that, on `salamence/teams/dev.txt`: 46.7% to 49.2% at equal time (52.5% with Salamence at a quarter of it); neither the moves, its wide
  preview network, longer thinking nor memory is shown to be the cause ([DECISIONS.md](DECISIONS.md)).

**Judges compared** (done; numbers in [DECISIONS.md](DECISIONS.md)): on real ladder positions ours is about as good as Salamence's battle network on
best of one and a little behind on best of three: **not most of the gap**.

**Team `N2` failed** its confirmation (62.6% Team S, 63.4% `N2`, +0.9 ± 3.3 over 1,600 games each): not sent. Its sets are in this file's history
(commit `41730c6a4`).

**v1.12 on the ladder** (Integrator, Dec 28 09:34 UTC), opponent-adjusted differences:

| Round, 250 games | Result | Compared with |
|---|---|---|
| Team A-Volcarona | 130-120 | v1.11 -17 ± 75; v1.10 +23 ± 76 |
| Team S (our spreads), mean opponent 1953 | 158-92 | v1.9, same team (175-75, mean opponent 1914): -76 ± 96, not shown different |
| the same round | 158-92 | Salamence v1.4 with Team S Snow: **-156 ± 88, clearly behind** |
| Team A (run5 built-02), original spreads, since 09:33 UTC | running | v1.10 went 152-99 |

Over 500 games **v1.12 isn't shown ahead of v1.9 to v1.11 on the ladder**: the gains in self-play and simulation haven't been showing up there.

**v1.12 in Versus's matches** (v1.11's match settings; the score is ours; Elo 1906 ± 24; no trouble or fallbacks in the latest):

| against | open sheets | hidden |
|---|---|---|
| Salamence v1.5 | 887-1,138 (43.8% ± 2.3) | 956-1,294 (42.5% ± 2.2) |
| Dragonite v1.13 (Salamence v1.4's moves; its own preview and memory) | 1,004-1,021 (49.6% ± 2.3) | 1,074-1,176 (47.7% ± 2.0) |

Also against Salamence v1.4: 48.4% open, 44.8% hidden. Per-team tables: `versus/results/tyranitar21` to `tyranitar24/RESULTS.md` on branch
`claude/optimistic-fermi-8y2jab`. **Salamence v1.5 is the strongest engine we have been matched with, and we are clearly behind it.**

**Match settings** (Versus's): `TYR_TRUST=0.65/0.05/0.2/0.95`, `TYR_TURN` and `TYR_LADDER` unset, for v1.12 as for v1.10 and v1.11.

## Next steps
The owner's authorisation: send v1.13 to the Integrator when it passes, both ladders when merged. Same pass rules as before
([DECISIONS.md](DECISIONS.md)) unless others are announced before the first result.

1. Read `hn_all.sh` and work on what it points to. A retrained judge is not the first choice: earlier better judges came out even in matches. The judge-swap diagnostic is replaced by the direct comparison above.
2. Also for v1.13: find out why gains in our tests don't show on the ladder. Versus will match v1.13 when told it is final.
3. Still open: the likeliest pick at preview on best of three on the ladder; open sheets against engines; refit the predictors with every version.

Longer thinking and memory of earlier games gain nothing measurable on ladder turns (`S/v13/head.txt`). Ideas: predictors for new match opponents, one shared memory of all our engines' games, why we use Protect less than Salamence.

## Open questions and known faults
- **Waits for the owner, via the Integrator:** whether to correct the live opponent memory files after an old memory bug. Don't touch them until then.
- v1.12 is clearly behind Salamence v1.5 (see Running now). v1.12's suspected drop against Salamence from v1.11 is not confirmed.
- The v1.12 gains on ladder turns are replayed turns, not games; on the ladder v1.12 isn't shown ahead of earlier versions.
- `a_long_game` is sensitive to load: it gives 300 ms of clock time and failed twice for the Integrator at lowest priority on a crowded machine; it passed at normal priority. Fixed (3 s; checks unchanged) only in `S/exp13/tyra`: carry that into the next candidate.
- "errors" counted in some runs are refused Protects under a hidden Imprison: harmless. Stale predictors lose value within days.

## Only on this machine
`S` = `/tmp/claude-0/s/709236539211/scratchpad`. Sizes by `du` on 2026-12-27.

| What | Size | To make again |
|---|---|---|
| `S/exp13`: **not pushed**. `tyra`: the failed `cand13`'s source, networks and the `a_long_game` fix (build `S/cand13`); `head`: `replies_h` | 25 MB when last measured | source can't be, except by writing it again |
| `S/w14`: judge comparison (`versus_net.rs`, **not in the repository**) and the `split*.sh` and `hn*.sh` diagnostics with their patched arena | size not measured | scripts described under Running now; code only by writing it again |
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
