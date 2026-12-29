# Tyranitar: state

Updated: 2026-12-29 00:13 UTC
Branch: `claude/bold-fermat-k1jrsz` · Folder: `tyranitar/` · Session: "Tyranitar"

## In short
Tyranitar is the second engine, written from scratch; the owner's brief is strength through team-building stat-point spreads tuned to the
changing metagame, and to be stronger than Dragonite. v1.12.0 is in play on both ladders since 2026-12-27 14:30 UTC. The first v1.13 candidate
(`cand13`) **failed** and was not sent. Work on hidden-set guesses is dropped after a screen, and the new team `N2` failed its confirmation. Now: engine work for v1.13. Harness tests of why v1.12 loses to Salamence v1.5 are done: the loss comes in the turns after
team preview, and hidden information, Salamence's settings, thinking time and teams don't explain it. A turn-by-turn comparison picked the second candidate, `cand14`, whose match is queued.

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| v1.12.0 | in play, normal and best-of-three ladders, since 2026-12-27 14:30 UTC | `fb5280ef8`, merged to `main` as `c4cf797ed` | below | see [PLAYER.md](PLAYER.md), v1.12: gain on real ladder turns; 422-378 against v1.11 (not behind; lead within the error); Salamence -3.6 ± 4.1 (-2.9 ± 2.8 with a recheck), Dragonite +0.6 ± 4.0 |
| v1.11.0 | replaced by v1.12; still the baseline in the matches below | `61d36946a` | [PLAYER.md](PLAYER.md) | 888-712 (55.5% ± 2.4) against v1.10 |
| `cand13` | **failed and dropped**, not sent; the number v1.13 goes to the next engine version that passes | none (not pushed) | see [DECISIONS.md](DECISIONS.md) | 798-802 against v1.12 at 2 s a move |
| `cand14` | second v1.13 candidate; match queued, not started | none (in the repository only if it passes) | v1.12 with the move search's trust 0.5 -> 1.5 | screen only (below) |

v1.12 ladder settings (`FILE` is the memory file, `.../` the build folder):
- Normal ladder: `eng:2000:cts:pv=7500:ad:mem=FILE:mw=0.9/4:own:op:tp:path=.../tyranitar-engine`, env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95`
- Best of three (open sheets): `eng:2000:ots:pv=7500:ad:mem=FILE:mw=0.9/4/0.35:own:op:tp:path=.../tyranitar-engine`, env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95 TYR_LADDER=open`
- Teams (Integrator): normal ladder Team A-Volcarona first, then Team S; best of three Team S. v1.11's last round ended about 80-65 with Team A-Volcarona (Integrator's figure, approximate).

Network files in `tyranitar/data/` as of v1.12, start of each sha256 (the `dragonite`, `people`, `salamence` nets and picks are as in v1.11):
`judge.net` 0c12c9cc8949, `brief.net` 1bf971739ac8, `value.net` a3f7e6e1ea54, `ladder.net` 01dfa0f797fa,
`ladder.picks` 0a6907721090, `open.net` b02574c922f6, `open.picks` e33c50cdfb17.

## Running now
**1. `S/w14/leaks1.sh`** (since 22:59 UTC Dec 28; marker `leaks1.done`, due about 00:30 Dec 29; read `python3 S/w14/leaks_read.py leaks1.txt`): v1.12,
Salamence v1.5 and eight other settings of ours choose in the same positions of 700 games; each choice is played out 400 times by Salamence's policy, so
**it leans toward Salamence**. Tool is scratch only (`S/w14/root/salamence/panel/src/bin/leaks.rs`, binary `S/w14/tgt2/release/leaks`).
- At 2,194 of about 2,800 rows: `trust=1.5` +0.34 ± 0.29 a decision against v1.12 (even games +0.25 ± 0.43, odd +0.43 ± 0.40). It is the best of
  eight settings tried, so likely flattered. Earlier partial: Salamence gains on turns 2-3 (+1.1 ± 1.0).

**2. Queued: `S/w14/go14.sh`** (`cand14`). "Trust" is how many looks a cell's first estimate counts for against the deeper positions under it; changed in
`src/player.rs`, `choose_worlds` only (preview and replacements unchanged). Source `S/exp14/tyranitar`, also with the `a_long_game` test fix.
- Waits for `leaks1.done`, checks `trust=1.5` is ahead on even **and** odd games, builds `S/cand14` (target `S/tgt14`), then
  `bash S/v11/match.sh m14 cand14 te40 133000 134000 20`: 1,600 games against v1.12, 2 s, half open and half hidden, 100 tournament teams. About
  2.5 h, due about 03:15 UTC Dec 29. Read `python3 S/w14/match14.py`; markers `match14.start`, `match14.done`; `go14.stop` = did not run, and why.
- **Pass rule, fixed now:** part 1 at z >= 2.80 over 1,600 (else extended to 3,200, z >= 1.977) and not behind in open or hidden. Then part 2 (no worse
  against Salamence and Dragonite on the same games), then part 3 (tests, safety).

**Where the loss comes** (Versus's 4,275 games): after the leads come in, everything known, Salamence's battle network gives us 49.1% open / 47.6%
hidden (wide one 48.7 / 46.6, our judge 52.5 / 51.0); we won 43.8 / 42.5. So **team preview is not the main cause**: 4 to 5 points are lost in the
later turns, as Salamence's judge sees it. Both engines' win estimates have about the same log loss (±0.014, turns 1-5); ours starts 8 points high.

**Harness and simulator tests against Salamence v1.5** (done; 0.5 s, open sheets; `python3 S/w14/hn_read.py`, outputs not pushed):

| Arm (harness unless said) | Score | Against normal, same games |
|---|---|---|
| normal, 8 guesses (`open_w8`) | 44.2% ± 3.4 (800) | |
| told their stat points (`truth_w1`) | 46.4% ± 3.5 (800) | +2.1 ± 4.5 |
| told stat points and unseen back pair (`full_w1`) | 46.0% ± 3.5 (800) | +1.8 ± 4.7 |
| 1 guess (`open_w1`); 3 guesses (`open_w3`) | 43.8 and 44.0% ± 4.3 (520) | -0.6 and -0.4 ± 5.7 |
| simulator, Salamence's full match settings | 47.9% ± 2.3 (1,600) | without them 48.9 ± 2.3 |

So hidden information is at most a couple of points (unproven), and Salamence's people and habit settings don't explain the deficit either. The
simulator-harness gap (3.7 ± 4.1 against normal, 1.9 ± 4.2 against all shown) is within the error: no harness fault is shown or ruled out.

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

**Match settings** (Versus's): `TYR_TRUST=0.3/0.05/0.5/0.95` for open sheets (as `tyranitar23`), `0.65/0.05/0.2/0.95` for hidden; `TYR_TURN` and
`TYR_LADDER` unset, for v1.12 as for v1.10 and v1.11.

## Next steps
The owner's authorisation: send v1.13 to the Integrator when it passes; building through v1.14, nothing after that asked for.
**Ladders (owner, Dec 29):** every new version that passes and is merged replaces the previous one on **both** ladders at once, no waiting for a
250-game round and no separate yes; after v1.14 too. The Integrator confirmed (00:07): after our checks and its own (tests, timing without AMX,
practice games), once merged; it says the owner told Dragonite and Salamence the same. v1.12 is at about 180 of 250 with Team A. Same pass rules as before
([DECISIONS.md](DECISIONS.md)) unless others are announced before the first result.

1. Let `go14.sh` run and read it by the rule above; if `trust=1.5` is not ahead on both halves, look at early Mega Evolution turns. A retrained judge
   isn't first choice: better judges came out even in matches. Before calling a version ready, it is timed on the ladder machine (no AMX).
2. Also for v1.13: why gains in our tests don't show on the ladder. Versus will match v1.13 when told it is final.
3. Open: likeliest pick at preview (best of three); open sheets against engines; refit predictors every version. Longer thinking and memory gain
   nothing measurable on ladder turns (`S/v13/head.txt`). Ideas: predictors for new opponents, a shared memory, why we use Protect less.

## Open questions and known faults
- **Waits for the owner, via the Integrator:** whether to correct the live opponent memory files after an old memory bug. Don't touch them until then.
- v1.12 is clearly behind Salamence v1.5 (see Running now). v1.12's suspected drop against Salamence from v1.11 is not confirmed.
- The v1.12 gains on ladder turns are replayed turns, not games; on the ladder v1.12 isn't shown ahead of earlier versions.
- `a_long_game` is sensitive to load: it gives 300 ms of clock time and failed twice for the Integrator at lowest priority on a crowded machine; it passed at normal priority. Fixed (3 s; checks unchanged) in `S/exp13/tyra` and `S/exp14/tyranitar`, not in the repository.
- "errors" counted in some runs are refused Protects under a hidden Imprison: harmless. Stale predictors lose value within days.

## Only on this machine
`S` = `/tmp/claude-0/s/709236539211/scratchpad`. Sizes by `du` on 2026-12-27.

| What | Size | To make again |
|---|---|---|
| `S/exp13`: **not pushed**. `tyra`: the failed `cand13`'s source, networks and the `a_long_game` fix (build `S/cand13`); `head`: `replies_h` | 25 MB when last measured | source can't be, except by writing it again |
| `S/exp14/tyranitar`: **not pushed**, `cand14`'s source; `S/tgt14`, `S/cand14` once built | size not measured | one line in `choose_worlds`, described under Running now |
| `S/w14`: judge comparison (`versus_net.rs`, **not in the repository**) and the `split*.sh`, `hn*.sh`, `leaks*` diagnostics and `go14.sh`, `match14.py` with their patched arena | size not measured | scripts described under Running now; code only by writing it again |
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
- [../README.md](../README.md): what Tyranitar is, the spread optimizer and its commands. [METHOD.md](METHOD.md), [RESULTS.md](RESULTS.md): how the spread tuning works and its results.
- `tyranitar/ladder/src/main.rs`, top comment: the protocol and the `TYR_*` variables.
- [DECISIONS.md](DECISIONS.md): what was decided and why.
- `ladder/versions.json` on `main`: what ran on the ladder and when. Branch `session-notes/tyranitar-v1.4-to-v1.6`, `docs/sessions/`: an older session's summary (2026-12-24, partly overtaken).
