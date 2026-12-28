# Tyranitar: state

Updated: 2026-12-28 09:35 UTC
Branch: `claude/bold-fermat-k1jrsz` · Folder: `tyranitar/` · Session: "Tyranitar"

## In short
Tyranitar is the second engine, written from scratch; the owner's brief is strength through team-building stat-point spreads tuned to the
changing metagame, and to be stronger than Dragonite. v1.12.0 is in play on both ladders since 2026-12-27 14:30 UTC. The first v1.13 candidate
(`cand13`) **failed** and was not sent. Work on hidden-set guesses is dropped after a screen. Now: a confirmation run of a new team, `N2`, for the current ladder field (the owner's original brief).
If `N2` passes it is recorded as **v1.12 with a new team**, with no version bump: v1.13 is reserved for the next engine version that passes.

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| v1.12.0 | in play, normal and best-of-three ladders, since 2026-12-27 14:30 UTC | `fb5280ef8`, merged to `main` as `c4cf797ed` | below | see [PLAYER.md](PLAYER.md), v1.12: gain on real ladder turns; 422-378 against v1.11 (not behind; lead within the error); Salamence -3.6 ± 4.1 (-2.9 ± 2.8 with a recheck), Dragonite +0.6 ± 4.0 |
| v1.11.0 | replaced by v1.12; still the baseline in the matches below | `61d36946a` | [PLAYER.md](PLAYER.md) | 888-712 (55.5% ± 2.4) against v1.10 |
| `cand13` | **failed and dropped**, not sent; the number v1.13 goes to the next engine version that passes | none (not pushed) | see Running now | 798-802 against v1.12 at 2 s a move |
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
**Confirmation of team `N2`**, on the session's machine, outputs not pushed: from `S/w13`, `nohup setsid bash run3.sh`, started 09:16 UTC Dec 28,
about 2.5 to 3 hours. Finished parts are skipped on restart. Marker `S/w13/run3.done`, results `S/w13/r3/`; read `python3 S/w13/read3.py N2`.
- `N2` and Team S, 1,600 new games each, the same games for both, seeds 9101-9140; v1.12 (`S/te40`) at 0.5 s against Dragonite v1.7 with the test
  teams, hidden (`S/w13/tm.sh`).
- **Rule, set beforehand:** passes if `N2` is ahead of Team S by more than the 95% error, with no errors. Pass: add it to `tyranitar/teams/ours.txt` and the
  docs (**no version bump**), tests and a short safety run, push, send the Integrator commit, team file, spreads and result. Fail: send the
  Integrator the result; no ladder.
- On the ladder: the Integrator chooses teams for normal-ladder rounds (it says the owner left that to it); best of three with a new team needs the
  owner's yes first. Compare `N2`'s round with v1.12's Team S round (158-92): only the team differs.
- Caution: Milotic in Team S gained in the same kind of test and showed nothing on the ladder, so **the ladder has the last word**.

`N2` (from `S/w13/t/N2.txt`, all level 50, format `gen9championsvgc2026regmd`):

| Pokémon @ item | Ability | Nature | EVs: (stat points) | Moves |
|---|---|---|---|---|
| Sneasler @ Grassy Seed | Unburden | Adamant | 19 HP / 32 Atk / 10 Def / 5 Spe | Close Combat, Dire Claw, Acrobatics, Protect |
| Heatran @ Shuca Berry | Flash Fire | Modest | 25 HP / 32 SpA / 9 Spe | Heat Wave, Earth Power, Flash Cannon, Protect |
| Salamence @ Salamencite | Intimidate | Timid | 1 Def / 32 SpA / 1 SpD / 32 Spe | Hyper Voice, Draco Meteor, Tailwind, Protect |
| Basculegion @ Focus Sash | Adaptability | Adamant | 9 HP / 32 Atk / 17 SpD / 8 Spe | Liquidation, Last Respects, Aqua Jet, Protect |
| Rillaboom @ Assault Vest | Grassy Surge | Adamant | 22 HP / 31 Atk / 5 Def / 8 Spe | Wood Hammer, Grassy Glide, High Horsepower, Fake Out |
| Floette-Eternal @ Floettite | Flower Veil | Modest | 17 HP / 26 SpA / 23 Spe | Moonblast, Dazzling Gleam, Calm Mind, Protect |

**Screen** (done, `python3 S/w13/read2.py N1 N2 N3 N4 N5`): 480 games each, the same games, 0 errors. Team S 59.6%; difference from it: `N1`
+1.2 ± 6.2, **`N2` +8.5 ± 5.8**, `N3` +1.0 ± 5.9, `N4` +4.2 ± 6.1, `N5` -7.9 ± 6.3. `N2`'s lead is inflated by being picked as best of five; the
other four are dropped.

**Fields** (`S/w13/f/` is a `git archive` of `origin/main`; `tools/ladder_field.py` on the teams our bots met): `f/tune.txt` 400 teams, Dec 23 to Dec 27
06:00 UTC, for choosing and tuning; `f/test.txt` 400 teams from Dec 27 06:00 UTC, only for testing (`test_f.txt` has likely spreads filled in).

**Choosing** (quick games, `tyrcli rate` over 362 teams, best 30 again in `S/w13/rate2.txt`, which holds players' names: never commit): `N2` was
+4.1 ± 1.5 points over tuned Team S, and its spreads tuned on `tune.txt` gained +2.7 ± 0.5.

**Before this** (done): the set-guess screen (dropped: repair -0.8 ± 4.0, seeing their sheet +2.9 ± 4.0) and `cand13` (failed: 798-802 against
v1.12); both in [DECISIONS.md](DECISIONS.md).

**v1.12 on the ladder** (Integrator, Dec 28 09:34 UTC), opponent-adjusted differences:

| Round, 250 games | Result | Compared with |
|---|---|---|
| Team A-Volcarona | 130-120 | v1.11 -17 ± 75; v1.10 +23 ± 76 |
| Team S (our spreads), mean opponent 1953 | 158-92 | v1.9, same team (175-75, mean opponent 1914): -76 ± 96, not shown different |
| the same round | 158-92 | Salamence v1.4 with Team S Snow: **-156 ± 88, clearly behind** |
| Team A (run5 built-02), original spreads, since 09:33 UTC | running | v1.10 went 152-99 |

Over 500 games **v1.12 isn't shown ahead of v1.9 to v1.11 on the ladder**: the gains in self-play and simulation haven't been showing up there.

**v1.12 in Versus's matches** (v1.11's match settings): Dragonite 57.7% open / 56.7% hidden, Salamence v1.4 48.4% / 44.8% (no drop from v1.11
confirmed); Elo 1918 ± 25 (v1.11 1934 ± 24).

**Match settings** (Versus's): `TYR_TRUST=0.65/0.05/0.2/0.95`, `TYR_TURN` and `TYR_LADDER` unset, for v1.12 as for v1.10 and v1.11.

## Next steps
The owner's authorisation: send v1.13 to the Integrator when it passes, both ladders when merged. Same pass rules as before
([DECISIONS.md](DECISIONS.md)) unless others are announced before the first result.

1. Read the `N2` confirmation by its rule and act as above.
2. Next engine work (v1.13): **first find out why gains in our tests don't show on the ladder**, before training anything else.
3. Still open: the likeliest pick at preview on best of three on the ladder; open sheets against engines; refit the predictors with every version.

Longer thinking and memory of earlier games gain nothing measurable on ladder turns (`S/v13/head.txt`). Ideas: predictors for new match opponents; one shared memory of all our engines' games; why we use Protect less than Salamence. What v1.12 changed and how it was measured: [PLAYER.md](PLAYER.md), "v1.12"; its networks learned from the games
those measures used, so scores on them no longer count.

## Open questions and known faults
- **Waits for the owner, via the Integrator:** whether to correct the live opponent memory files after an old memory bug. Don't touch them until then.
- With hidden sheets v1.12 is behind Salamence v1.4 (44.8% ± 2.2). v1.12's suspected drop against Salamence from v1.11 is not confirmed.
- The v1.12 gains on ladder turns are replayed turns, not games; on the ladder v1.12 isn't shown ahead of earlier versions.
- `a_long_game` is sensitive to load: it gives 300 ms of clock time and failed twice for the Integrator at lowest priority on a crowded machine; it passed at normal priority. Fixed (3 s; checks unchanged) only in
  `S/exp13/tyra`: carry that into the next candidate.
- "errors" counted in some runs are refused Protects under a hidden Imprison: harmless.
- Stale predictors lose value within days; the old `ladder.picks` (7,439 older games) had.

## Only on this machine
`S` = `/tmp/claude-0/s/709236539211/scratchpad`. Sizes by `du` on 2026-12-27.

| What | Size | To make again |
|---|---|---|
| `S/exp13`: **not pushed**. `tyra`: the failed `cand13`'s source, networks and the `a_long_game` fix (build `S/cand13`); `head`: `replies_h` | 25 MB when last measured | source can't be, except by writing it again |
| `S/w13`: team fields, candidate teams and their spreads, screen scripts; `root/tyranitar` holds the dropped `mend.rs` | size not measured | scripts described under Running now; `mend.rs` only by writing it again |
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
