# Tyranitar: state

Updated: 2026-12-29 23:53 UTC
Branch: `claude/bold-fermat-k1jrsz` · Folder: `tyranitar/` · Session: "Tyranitar" · GitHub says the repository moved to `hanktwichell/stockvish` (old address still pushes)

## In short
Tyranitar is the second engine, written from scratch; the owner's brief is strength through team-building stat-point spreads tuned to the
changing metagame, and to be stronger than Dragonite. v1.12.0 is in play on both ladders since 2026-12-27 14:30 UTC. The first v1.13 candidate
(`cand13`) **failed** and was not sent. Work on hidden-set guesses is dropped after a screen, and the new team `N2` failed its confirmation. Now: engine work for v1.13. Simulator swap tests say: not team preview, not the judge; the gap to Salamence v1.5 at 2 s is **which moves are considered**. So **v1.13 = our own
move-choosing network**, trained (`p1`) and screened; the candidate
`cand15` **met part 1 of the pass rule** (54.1% ± 2.4 against v1.12); the other checks are running. The second candidate, `cand14`, **failed**.

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| v1.12.0 | in play, normal and best-of-three ladders, since 2026-12-27 14:30 UTC | `fb5280ef8`, merged to `main` as `c4cf797ed` | below | see [PLAYER.md](PLAYER.md), v1.12: gain on real ladder turns; 422-378 against v1.11 (not behind; lead within the error); Salamence -3.6 ± 4.1 (-2.9 ± 2.8 with a recheck), Dragonite +0.6 ± 4.0 |
| v1.11.0 | replaced by v1.12; still the baseline in the matches below | `61d36946a` | [PLAYER.md](PLAYER.md) | 888-712 (55.5% ± 2.4) against v1.10 |
| `cand13` | **failed and dropped**, not sent; the number v1.13 goes to the next engine version that passes | none (not pushed) | see [DECISIONS.md](DECISIONS.md) | 798-802 against v1.12 at 2 s a move |
| `cand14` | second v1.13 candidate, **failed and dropped** (03:13 Dec 29), not sent | none (not pushed) | v1.12 with the move search's trust 0.5 -> 1.5 | 763-837 (47.7% ± 2.4) against v1.12 at 2 s |
| `cand15` | **third v1.13 candidate**; part 1 passed Dec 29 23:52, parts 2 and 3 to do; not handed over | not pushed (the switched-off code is `c9c32516a`) | v1.12 with `moves.net` embedded, `see=6`, `first=24` | 865-735 (54.1% ± 2.4, z 3.25) against v1.12 at 2 s |

v1.12 ladder settings (`FILE` is the memory file, `.../` the build folder):
- Normal ladder: `eng:2000:cts:pv=7500:ad:mem=FILE:mw=0.9/4:own:op:tp:path=.../tyranitar-engine`, env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95`
- Best of three (open sheets): `eng:2000:ots:pv=7500:ad:mem=FILE:mw=0.9/4/0.35:own:op:tp:path=.../tyranitar-engine`, env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95 TYR_LADDER=open`
- Teams (Integrator): normal ladder Team A-Volcarona first, then Team S; best of three Team S. v1.11's last round ended about 80-65 with Team A-Volcarona (Integrator's figure, approximate).

Network files in `tyranitar/data/` as of v1.12, start of each sha256 (the `dragonite`, `people`, `salamence` nets and picks are as in v1.11):
`judge.net` 0c12c9cc8949, `brief.net` 1bf971739ac8, `value.net` a3f7e6e1ea54, `ladder.net` 01dfa0f797fa,
`ladder.picks` 0a6907721090, `open.net` b02574c922f6, `open.picks` e33c50cdfb17.

## Running now
**`S/v13/q15.sh`, running** detached since 23:53 UTC Dec 29: `cand15` against Salamence v1.0, open and hidden (`sal.sh C15`, 960 games), then against
Dragonite v1.7, hidden (1,000 games). Marker `S/v13/crit15.done`; read `python3 S/v13/pass.py C15 cand15` (same games as v1.12; **rule: no worse within
the error**).
- **Part 1, done 23:52** (`python3 S/v13/match15.py`): 865-735 over 1,600 fresh Showdown games at 2 s, **54.1% ± 2.4, z 3.25** (rule 2.80); open 53.1 ±
  3.5, hidden 55.0 ± 3.4. One logged choice error: a Protect refused under the opponent's Imprison (shown only when tried; earlier versions too), harmless.
- **Then:** release build as v1.13.0 on the branch (embed `data/moves.net`, `see: 6, first: 24`), unit tests, safety run `gateR.sh`, timing without AMX
  through the Integrator, hand over.
- **Screens** (simulator, everything known, 2 s, 800 games each, same random fours, against v1.12): `pol_b` (network below the root and at it)
  53.5% ± 3.1; `pol_a` (below only) 51.1% ± 3.2; difference 2.4 ± 4.3 (not shown). By the rule fixed beforehand `pol_b` goes on.
- **In the repository, switched off** (`c9c32516a`): `src/policy.rs`, `Limits::see` / `first` in `src/search.rs` (0 = v1.12's way), `data/moves.net` (= `p1`,
  loaded only through `TYR_POLICY`), `tools/policy.py` (trainer), `tools/salamence.patch` (measuring tools and row maker; header says how).

**Swap tests done** (`S/w14/swap.sh`, `swap2.sh`; simulator, everything known, Versus's 15 teams, outputs not pushed):
- `swap_pv`: Salamence v1.5's preview (8 s, wide network) with our moves (0.5 s) against our preview (7.5 s), same moves: **49.7% ± 2.4** for theirs over
  1,600 games. So **preview stays**. Limits: open information, moves at 0.5 s; a gap under about 2 points can't be excluded.
- `swap_mv`: Salamence v1.5's moves against ours, both 2 s, same random fours, 1,200 games, seed 7402: **Salamence 53.9% ± 2.5** (2234 against 2053 ms a
  turn), no errors. At 0.5 s the same comparison was even (ours 49.2 ± 2.9): the gap shows only with longer thinking.
- `swap_oj`: their search and move-choosing with **our judge** (`:other=1`) against our engine, same games: **55.1% ± 2.5**; full Salamence minus this
  -1.2 ± 3.5. By the rule fixed beforehand **our judge is fine**: rebuild the search, not the judge.
- `swap_om` (`swap3.sh`): their search with our judge **and our move-choosing** (`:other=2`; 3.4 s against 2 s, to equalise the number of looks):
  **49.6% ± 3.1** over 800 games; `swap_oj` on the same 800 had 55.9%, difference 6.2 ± 4.3. So **the gap is which moves are considered**; their
  simulator and the rest of their search give nothing measurable. `stray1` (their line-picking in our search) stopped at 29 of 800 to free the
  machine: no result, nothing tried and failed. Mean depth at 2 s is about the same (1.9 and 1.8).

**Last match, `m14`** (`cand14` against v1.12, 2 s): 763-837, **47.7% ± 2.4**; failed, not extended. Its screen was a 0.5 s gain that did not hold at
2 s: **read the `leaks` tool only at 2 s now**. Earlier diagnostics (turns after preview, hidden information, settings): [DECISIONS.md](DECISIONS.md).

**v1.12 on the ladder** (Integrator's figures), opponent-adjusted differences:

| Round, 250 games | Result | Compared with |
|---|---|---|
| Team A-Volcarona | 130-120 | v1.11 -17 ± 75; v1.10 +23 ± 76 |
| Team S (our spreads), mean opponent 1953 | 158-92 | v1.9, same team (175-75, mean opponent 1914): -76 ± 96, not shown different |
| the same round | 158-92 | Salamence v1.4 with Team S Snow: **-156 ± 88, clearly behind** |
| Team A (run5 built-02), original spreads; no fault | 155-95 | v1.10, same team (152-99): -114 ± 96 |
| the same round | 155-95 | the Team S round above (158-92): -105 ± 72 |

Over three rounds **none shows v1.12 ahead of v1.9 or v1.10, and the third points the other way**; gains in self-play and simulation haven't shown up
there (those gains were replayed turns, not games). A quick fit of this session's (one strength per opponent account, no error): -37 against v1.10 with Team A; only 15 and 17 different opponents
in those rounds. No sign that regulars learn to beat us since v1.11's always-likeliest move: won minus expected by times met (first, 2-4, 5-14, 15+)
is -8.0 ± 7.8, +0.6 ± 6.5, +0.6 ± 6.2, +3.8 ± 6.1 for v1.11-v1.12 (v1.8-v1.10: -2.8, 0.0, +0.4, +3.0). Round 4 (Mega Floette and Kingambit team, our spreads): **169-82**, performance
1970, high 2117. Round 5 (Mega Floette and Mega Garchomp-Z) began 19:45 UTC Dec 29.

**v1.12 in Versus's matches** (v1.11's match settings; the score is ours; Elo v1.12 1897 ± 23; at 1903 ± 23 it was **not measurably stronger than v1.11**, 1921 ± 22):

| against | open sheets | hidden |
|---|---|---|
| Salamence v1.5 | 887-1,138 (43.8% ± 2.3) | 956-1,294 (42.5% ± 2.2) |
| Dragonite v1.13 (Salamence v1.4's moves; its own preview and memory) | 1,004-1,021 (49.6% ± 2.3) | 1,074-1,176 (47.7% ± 2.0) |
| Dragonite v1.14 | 913-1,112 (45.1% ± 2.0) | 1,006-1,244 (44.7% ± 2.2) |
| Dragonite v1.14.1 (no AMX, previews capped at 35 searches) | 935-1,090 (46.2% ± 2.1) | 1,033-1,217 (45.9% ± 2.1) |
| Dragonite v1.15 (chooses its own moves again) | | **1,224-1,026 (54.4% ± 2.2)** |

Also against Salamence v1.4: 48.4% open, 44.8% hidden. Per-team tables: `versus/results/tyranitar21` to `tyranitar28/RESULTS.md` (25-28 in `40144fcab`) on branch
`claude/optimistic-fermi-8y2jab`. **Salamence v1.5 is the strongest engine we have been matched with, and we are clearly behind it.**
**Match settings** (Versus's): `TYR_TRUST=0.3/0.05/0.5/0.95` for open sheets (as `tyranitar23`), `0.65/0.05/0.2/0.95` for hidden; `TYR_TURN` and
`TYR_LADDER` unset, for v1.12 as for v1.10 and v1.11.

## Next steps
The owner's authorisation: send v1.13 to the Integrator when it passes; building through v1.14, nothing after that asked for.
**Ladders (owner, Dec 29):** every new version that passes and is merged replaces the previous one on **both** ladders at once, no waiting for a
250-game round and no separate yes; after v1.14 too. The Integrator confirmed (00:07): after our checks and its own (tests, timing without AMX,
practice games), once merged; it says the owner told Dragonite and Salamence the same. v1.12's Team A round is over (above). Same pass rules as before
([DECISIONS.md](DECISIONS.md)) unless others are announced before the first result.

1. Read `q15.sh`, then finish the steps under Running now. Before calling v1.13 ready, it is timed on the ladder machine (no AMX).
2. Also for v1.13: why gains in our tests don't show on the ladder. Versus will match v1.13 when told it is final.
3. Open: likeliest pick at preview (best of three); open sheets against engines; refit predictors every version. Longer thinking and memory gain
   nothing measurable on ladder turns (`S/v13/head.txt`). Ideas: predictors for new opponents, a shared memory, why we use Protect less.

## Open questions and known faults
- **Waits for the owner, via the Integrator:** whether to correct the live opponent memory files after an old memory bug. Don't touch them until then.
- v1.12 is clearly behind Salamence v1.5 (see the swap tests and Versus's table). v1.12's suspected drop against Salamence from v1.11 is not confirmed.
- `a_long_game` is sensitive to load: it gives 300 ms of clock time and failed twice for the Integrator at lowest priority on a crowded machine; it passed at normal priority. Fixed (3 s; checks unchanged) in `S/exp13/tyra` and `S/exp14/tyranitar`, not in the repository.
- "errors" in some runs are refused Protects under a hidden Imprison: harmless. Stale predictors lose value within days.

## Only on this machine
`S` = `/tmp/claude-0/s/709236539211/scratchpad`. Sizes by `du` on 2026-12-27.

| What | Size | To make again |
|---|---|---|
| `S/exp13`: **not pushed**. `tyra`: the failed `cand13`'s source, networks and the `a_long_game` fix (build `S/cand13`); `head`: `replies_h` | 25 MB when last measured | source can't be, except by writing it again |
| `S/exp14/tyranitar`: **not pushed**, the failed `cand14`'s source; `S/tgt14`, `S/cand14` (built) | size not measured | one line in `choose_worlds` (`src/player.rs`, `trust: 1.5`); also the `a_long_game` fix |
| `S/exp15/tyranitar`: **not pushed**, `cand15`'s source; build `S/cand15`; `S/v11/go15.sh`, `S/v13/match15.py`, `q15.sh`, `pass.py` | size not measured | from `c9c32516a`: embed `moves.net`, `see: 6, first: 24` |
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
- [../README.md](../README.md): what Tyranitar is, the spread optimizer and its commands. [METHOD.md](METHOD.md), [RESULTS.md](RESULTS.md): how the spread tuning works and its results. `tyranitar/ladder/src/main.rs`, top comment: the protocol and the `TYR_*` variables. [DECISIONS.md](DECISIONS.md): what was decided and why.
- `ladder/versions.json` on `main`: what ran on the ladder and when. Branch `session-notes/tyranitar-v1.4-to-v1.6`, `docs/sessions/`: an older session's summary (2026-12-24, partly overtaken).
