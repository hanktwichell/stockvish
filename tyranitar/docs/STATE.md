# Tyranitar: state

Updated: 2026-12-31 18:06 UTC
Branch: `claude/bold-fermat-k1jrsz` · Folder: `tyranitar/` · Session: "Tyranitar" · GitHub says the repository moved to `hanktwichell/stockvish` (old address still pushes)

## In short
Tyranitar is the second engine, written from scratch; the owner's brief is strength through team-building stat-point spreads tuned to the
changing metagame, and to be stronger than Dragonite. **v1.14.0 is on both ladders since 2026-12-31 04:07 UTC** (refitted ladder predictors, sent
by an owner's exception), merged to `main`. **v1.15 is authorised and started**
(owner, about 18:00 Dec 31: beating Salamence v1.7).

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| v1.14.0 | **live on both ladders** (best of three 04:07, normal 04:08 Dec 31); owner's exception. `S/te42` | `fa6ba893b`, merged to `main` as `7d2fe15bf` | v1.13's code with four refitted predictors; settings and memory files as v1.13 | 391-409 (48.9% ± 3.5) against v1.13: failed condition 1; rivals within the error |
| v1.13.0 | replaced by v1.14 on both ladders. `S/te41` | `b259b8a74` (`main`: `8c0ebfd11`) | v1.12 with `data/moves.net` embedded, `see=6`, `first=24` | 865-735 (54.1% ± 2.4, z 3.25) against v1.12 at 2 s |
| v1.12.0 | replaced on both ladders by v1.13 | `fb5280ef8` (`main`: `c4cf797ed`) | ladder settings below | [PLAYER.md](PLAYER.md), v1.12 |
| `cand13` | **failed and dropped**, not sent; the number v1.13 goes to the next engine version that passes | none (not pushed) | see [DECISIONS.md](DECISIONS.md) | 798-802 against v1.12 at 2 s a move |
| `cand14` | second v1.13 candidate, **failed and dropped** (03:13 Dec 29), not sent | none (not pushed) | v1.12 with the move search's trust 0.5 -> 1.5 | 763-837 (47.7% ± 2.4) against v1.12 at 2 s |

Ladder settings, v1.13 and v1.14 as v1.12 (`FILE` is the memory file, `.../` the build folder):
- Normal ladder: `eng:2000:cts:pv=7500:ad:mem=FILE:mw=0.9/4:own:op:tp:path=.../tyranitar-engine`, env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95`
- Best of three (open sheets): `eng:2000:ots:pv=7500:ad:mem=FILE:mw=0.9/4/0.35:own:op:tp:path=.../tyranitar-engine`, env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95 TYR_LADDER=open`
- Teams (Integrator), v1.14 normal ladder, 250 games each: Team S (`t-00`), then `t-garchompz-floette`, `team-01`, `t-03`.

Network files, start of each sha256. **The branch's `tyranitar/data/` now holds `cand17`'s four refitted predictors** (`376dcc5e9`, not released);
v1.13.0 is `b259b8a74`. v1.13.0: `judge.net` 0c12c9cc8949, `brief.net` 1bf971739ac8, `value.net` a3f7e6e1ea54, `ladder.net` 01dfa0f797fa,
`ladder.picks` 0a6907721090, `open.net` b02574c922f6, `open.picks` e33c50cdfb17, `moves.net` 2c72c70def1c. `cand17`: `ladder.net` 68a03ee7a761,
`ladder.picks` 6e12217a8683, `open.net` 63b2a643b9a5, `open.picks` d9a990dfc576, the rest as v1.13.0.

## Running now
**v1.15, goal: beat Salamence v1.7** (side goal: learn new ladder opponents faster). v1.7 = `a8775b4bb`: v1.6 with Garchomp's `r8` as battle network
(`salamence/nets/v17-battle.bin`, sha256 `dcc70495`; 51.5% ± 0.65 over v1.6's network in their simulator).
- `S/w18`: arena with v1.14's code and `r8` (`root/`, `tgt/release/salamence-panel`). **Step 1, running at 18:06:** log loss of our judge against Salamence's
  networks on new real positions (`S/w14/tgt/release/versus_net`, output to the terminal).
- **Step 2, next:** swap matches at 2 s, same random fours, everything known, `S/w14/vteams.txt`, fresh seed 7501, 800 games each on the same games:
  (a) Salamence with `r8` against v1.14's moves; (b) the same with our judge in their search (`other=1`).
- **Reading, fixed beforehand:** (a) clearly above 50%: the gap is in the turns; then (b) about as good as (a) means their move-choosing/search gains,
  (b) clearly lower means their judge does. (a) not above 50%: the gap is at preview, hidden information or the harness, not the turns.
- **Final build passed, 03:41 UTC Dec 31** (`S/w17/final.sh`, `S/te42`): all unit tests in both suites; 420 safety games, 0 errors, slowest move
  2,030 ms, slowest preview 7,680 ms, 144 resets.
- **Live** (Integrator's report): its checks without AMX passed (tests, hashes, practice 15-0 closed and 2-0 open, slowest preview 7.66 s, move 2.04 s,
  no fallback, timeout or crash; median 74,500 sims a move against v1.13's 85,000, few games). Sent to Versus too.
- **The Integrator will send figures at 250 games: relay them to the owner.** It suggests sending a predictor refit only when a 250-game round is near
  its end, since each switch cuts a round short: a suggestion, no schedule decided.
- **The owner (about 03:25 Dec 31),** told plainly that it scored 48.9% ± 3.5 against v1.13: "yes, send v1.14 if the final build passes". **An owner's
  exception to condition 1, not a pass.**
- **Done 23:38 UTC Dec 30, 800 ladder-setup games against v1.13:** 391-409, **48.9% ± 3.5** (open 48.8 ± 4.9, hidden 49.0 ± 4.9, no errors;
  `python3 S/w17/own.py`). The rule fixed beforehand was at least 50%, no margin. Within the error, so not shown weaker either. No extra games to turn
  it. The ladder evidence is unchanged: previews **+1.09 ± 0.39** points a game, turns within the error.
- **Done 01:15 UTC Dec 31, rival games on v1.13's games** (`python3 S/w17/pass.py C17 cand17`): Salamence v1.0 open (480) 54.8 against 55.4% (-0.6 ±
  5.6), hidden (480) 55.0 against 55.8 (-0.8 ± 5.7), both -0.7 ± 4.0; Dragonite v1.7 hidden (1,000) 62.8 against 63.7 (-0.9 ± 3.7), 1 logged error (Dragonite's own illegal move under Imprison, not ours).
  **Condition 2 (no worse within the error) met; condition 1 stays failed.** These and the 48.9% all lean about a point down, so a small loss against
  engines can't be ruled out.
- **Real-game check, done 21:05** (`real.sh`: `br.txt`, `rep.txt`; Dec 30 games, networks that never saw them): previews, 1,523 games, refitted
  against current picks, both at 86% with memory: **+1.09 points a game** (95% +0.70 to +1.48). Turns, 9,208 of 1,519 games, `m4` over `ladder.net`:
  own judge +0.13 (-0.05 to +0.31), the first engine's +0.09 (-0.08 to +0.27), played out +0.08 (-0.17 to +0.33) points a turn: all ahead, **none
  outside the error**. By the rule fixed beforehand (gain at preview or turns, no judge clearly against) the refit is the candidate.
- **Refits checked** (from games before Dec 30, on all of Dec 30's): moves `ladder.net` 2.172 -> `m4` **2.0685 ± 0.027**; picks `ladder.picks` 3.982 ->
  `p2` **2.977**. **Caution:** `cand13`'s refits gave small gains on replayed turns and none in games.
**Set aside in v1.14:** hidden sets (`TYR_EVEN` stays in the code, off), speeding up, and work on move choice (numbers in [DECISIONS.md](DECISIONS.md)): lessons from our own searches alone don't close
the gap; a one-turn look on the shortlist dropped; `see=8` 50.2% ± 3.2 against six, so six stays; late widening (off, `00caae275`) gave more nodes, no
better choices; the `regret` tool **fails its check** (a reference favours the arm that chooses as it does: not for comparing menus). Idea not built: a
menu joining the network's actions with a few from the glance (`brief.net`). Pass rule: as v1.13's, against v1.13 (`S/te41`).

**v1.14 on the ladder** (Integrator, 15:42 UTC Dec 31): first normal-ladder round, Team S, 250 games: **145-105**, mean opponent 2090, performance
**2151 ± 45**, peak 2309, no fault. Same team: v1.13 149-102 (opponents 1956, 2026 ± 45), v1.12 159-92 (1953, 2061 ± 47), v1.9 176-75 (1914, 2069 ±
48). The Integrator's `ladder_fit.py`, which also estimates each opponent's strength: v1.14 minus v1.13 **+24 ± 70**, minus v1.12 +10 ± 87. So a gain
is suggested by Showdown's ratings but **not shown by the fit**. Round 2 (Mega Floette + Mega Garchomp-Z) has started.
**v1.13 on the ladder** (final): Team S, then Floette + Garchomp-Z 66-46 (unfinished, stopped by the switch); no ladder gain shown over v1.12 or v1.9.

**Preview gain by opponent (Dec 31; replay of Dec 30, `S/w17`, in [PLAYER.md](PLAYER.md), v1.14).** Asked because the Integrator says 91-100% of our
normal-ladder games on sampled days are against bot-rank accounts, few a day: 1,523 games, only 19 opponents (five most-met: 1,186). Points a game, v1.14's
predictors over v1.13's, then over no prediction: 17 met before (977 games) +1.47 (+0.92 to +2.03), +4.89 (+4.22 to +5.55); 2 new (546) +0.35 (-0.19 to
+0.90), -0.12 (-0.92 to +0.68). So the predictors **mainly learn specific accounts**. Ranges treat games as separate, so are too narrow; two new opponents
are weak evidence about new ones in general.

**v1.13.0's own checks, all met** (timings, matches, safety): [PLAYER.md](PLAYER.md); code `c9c32516a`, final `b259b8a74`. A gain seen only at 0.5 s has not held at 2 s: read `leaks` at 2 s.
**v1.14 in Versus's matches** (reported 13:57 UTC Dec 31; no faults; our score, v1.13's in the same pairing in brackets):

| against | open (2,025 games) | hidden (2,250) |
|---|---|---|
| Salamence v1.6 | 48.2 (48.8) | 48.0 (47.8) |
| Dragonite v1.14.1 / v1.15 | v1.14.1: 49.5 (49.3) | v1.15: 55.6 (58.2) |
| Metagross v0.3 / v0.4 | v0.3: 54.1 (55.5) | v0.4: 59.6 (56.8) |

Each difference ± 2.6 to 2.9, mean -0.2: **v1.14 is level with v1.13 against engines**; the feared one-point loss didn't show. Elo 1909 ± 23 (v1.13
now 1910 ± 22). Tables: `versus/results/tyranitar34` to `38`, `metagross18`, `19`.
- **Dragonite v1.16, hidden** (16:53 UTC, final): 1,098-1,152, **48.8% ± 2.1** over 2,250 games, no faults (v1.14 against v1.15: 55.6). Versus says v1.16
  leaves every choice to Salamence v1.7's program, so in effect this measures us against Salamence v1.7. Still to come: Dragonite v1.16 open, Salamence
  v1.7 both formats.
**Match settings** (Versus's): `TYR_TRUST=0.3/0.05/0.5/0.95` for open sheets, `0.65/0.05/0.2/0.95` for hidden; `TYR_TURN` and `TYR_LADDER` unset.

## Next steps
The owner's authorisation: **v1.15** ("yes, start on v1.15 with beating Salamence v1.7"); sending it to the Integrator and laddering follow the standing rules.
**Ladders (owner, Dec 29):** every new version that passes and is merged replaces the previous one on **both** ladders at once, no waiting for a
250-game round and no separate yes; after v1.14 too. The Integrator confirmed: after our checks and its own. Same pass rules as before
([DECISIONS.md](DECISIONS.md)) unless others are announced before the first result.

1. v1.15: step 1, then the swap matches (Running now). Relay the first round's figures; then the next rounds and the rest of Versus's new matches.
   Side goal: learn a new opponent quickly (daily refits, stronger learning from earlier games against the same account). Report known and new opponents
   separately in every refit test. Also: measuring the best-of-three gain. Tell the owner that hidden sets were dropped, if not yet told.
2. Follow the ladder. Still wanted: why gains in our tests don't show there.
3. Open: likeliest pick at preview (best of three); open sheets against engines. Longer thinking and memory gain nothing measurable on ladder turns
   (`S/v13/head.txt`). Ideas: predictors for new opponents, a shared memory, why we use Protect less.

## Open questions and known faults
- **Waits for the owner, via the Integrator:** whether to correct the live opponent memory files after an old memory bug. Don't touch them until then.
- Against Salamence v1.6 (Versus) v1.14 scores 48.2% open and 48.0% hidden, about level with v1.13. v1.12's suspected drop against Salamence from v1.11 is not confirmed.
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
| Engine builds `S/te*` (`te42` = v1.14.0, `te41` = v1.13.0, `te40` = v1.12.0 merged build, `te36` = v1.11, `te28` = v1.10), 660 MB together; `S/de7` (Dragonite v1.7), `S/sal` (Salamence v1.0) | 16 MB, 136 MB | rebuild from the commits |

## How to work on it
**Disk nearly full (2.9 GB free, Dec 31). Never run a bare `git fetch` or `git fetch origin`** (whole history; an interrupted one left 2.9 GB); only
`git fetch origin main`.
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
- [../README.md](../README.md): what Tyranitar is, the spread optimizer and its commands. [METHOD.md](METHOD.md), [RESULTS.md](RESULTS.md): how the spread tuning works and its results. `tyranitar/ladder/src/main.rs`, top comment: the protocol and the `TYR_*` variables. [DECISIONS.md](DECISIONS.md): what was decided and why. `ladder/versions.json` on `main`: what ran on the ladder and when. Branch `session-notes/tyranitar-v1.4-to-v1.6`, `docs/sessions/`: an older session's summary (2026-12-24, partly overtaken).
